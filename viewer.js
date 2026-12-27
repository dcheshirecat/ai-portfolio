// Live 3D viewer for Tiella. The model draws as wireframe, clay or painted, and a
// scan line sweeps up the body when the view changes.
import * as THREE from 'three';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { MeshoptDecoder } from './vendor/meshopt_decoder.module.js';

const VIEWS = { mesh: 0, clay: 1, paint: 2 };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

export async function start(stage, onReady) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Tiella, a 3D character with black curls, a pale blue dress and an orange sash. Drag to turn.');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  scene.add(new THREE.HemisphereLight('#fff6f0', '#8a4a63', 1.35));
  const key = new THREE.DirectionalLight('#ffffff', 2); key.position.set(3, 6, 6);
  const rim = new THREE.DirectionalLight('#ff7a3c', 3); rim.position.set(-5, 4, -5);
  scene.add(key, rim);
  // Real shadows: recalculated every frame, so they move with her
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  key.castShadow = true; key.target.position.set(0, 3.2, 0); key.position.set(3, 9.2, 6); scene.add(key.target); key.shadow.mapSize.setScalar(innerWidth < 700 ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4.5, bottom: -4.5, near: 1, far: 18 });
  key.shadow.normalBias = .05; key.shadow.bias = -.0006; key.shadow.radius = 3; key.shadow.intensity = .75;

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [gltf, map] = await Promise.all([loader.loadAsync('tiella.glb'), new THREE.TextureLoader().loadAsync('tiella.webp')]);
  map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;

  const u = {
    uFrom: { value: 0 }, uTo: { value: 0 }, uScan: { value: calm ? 9 : 0 }, uBuild: { value: calm ? 1 : 0 }, uSwing: { value: 0 }, uTime: { value: 0 }, uRing: { value: Array.from({ length: 5 }, () => new THREE.Vector3()) }, uLeg: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) }, uHip: { value: new THREE.Vector3() },
    uLine: { value: new THREE.Color('#b5e6f2') }, uHot: { value: new THREE.Color('#ff6a1f') },
  };
  let head = null, body = null; const legs = []; const rest = new THREE.Quaternion();
  gltf.scene.traverse(o => {
    if (o.isBone && o.name === 'head') { head = o; rest.copy(o.quaternion); }
    if (!o.isSkinnedMesh) return;
    o.frustumCulled = false; body = o;
    const bone = n => o.skeleton.bones.find(b => b.name === n || b.name === n.replace('.', ''));
    for (const s of ['.L', '.R']) legs.push(bone('upperLeg' + s), bone('lowerLeg' + s), bone('foot' + s));
    legs.push(bone('hips'));
    findRings(o.geometry, u.uRing.value);
    o.geometry = explode(o.geometry, o);
    o.material = material(map, u); o.castShadow = o.receiveShadow = true;
    o.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
    o.customDepthMaterial.onBeforeCompile = s => { Object.assign(s.uniforms, u); moveCloth(s); };
  });
  const turn = new THREE.Group(); turn.add(gltf.scene); scene.add(turn);

  // Soft shadow under the feet
  const c2 = document.createElement('canvas'); c2.width = c2.height = 128; const x2 = c2.getContext('2d'), g2 = x2.createRadialGradient(64, 64, 0, 64, 64, 64);
  g2.addColorStop(0, '#0c0409d0'); g2.addColorStop(.45, '#0c040966'); g2.addColorStop(1, '#0c040900'); x2.fillStyle = g2; x2.fillRect(0, 0, 128, 128);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(5, 4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c2), transparent: true, depthWrite: false }));
  shade.rotation.x = -Math.PI / 2; shade.position.y = -.01; scene.add(shade);

  // Floor rings, one unit apart
  for (let r = 1; r < 5; r++) {
    const pts = new THREE.EllipseCurve(0, 0, r, r).getPoints(120).map(p => new THREE.Vector3(p.x, 0, p.y));
    scene.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: '#b5e6f2', transparent: true, opacity: .42 / r })));
  }

  const mixer = new THREE.AnimationMixer(gltf.scene);
  const clips = Object.fromEntries(gltf.animations.map(a => [a.name, mixer.clipAction(a)]));
  let now = clips.idle; now.play();

  // Size: the whole figure always fits, with room for a raised arm
  const fit = () => {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    // When the buttons stack in two rows (phones), she stands above them instead of behind them
    const ctl = stage.querySelector('.ctl'), pad = ctl && ctl.offsetHeight > 70 ? ctl.offsetHeight : 0, room = h - pad;
    renderer.setSize(w, h, false); camera.aspect = w / room; camera.setViewOffset(w, room, 0, 0, w, h);
    const half = Math.tan(THREE.MathUtils.degToRad(13)), d = Math.max((pad ? 3.9 : 4.45) / half, 2.9 / (half * camera.aspect));
    camera.position.set(0, 3.6, d); camera.lookAt(0, 3.05, 0); camera.updateProjectionMatrix(); draw(0);
  };

  let swing = 0, speed = 0, time = 0, yaw = -.25, aim = -.25, look = { x: 0, y: 0 }, soft = { x: 0, y: 0 }, held = null, lastX = 0;
  canvas.addEventListener('pointerdown', e => { held = e.pointerId; lastX = e.clientX; canvas.setPointerCapture(held); });
  canvas.addEventListener('pointermove', e => { if (e.pointerId !== held) return; aim += (e.clientX - lastX) * .011; lastX = e.clientX; if (calm) { yaw = aim; draw(0); } });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { held = null; });
  if (!calm) addEventListener('pointermove', e => {
    const b = canvas.getBoundingClientRect();
    look.x = THREE.MathUtils.clamp((e.clientX - b.left - b.width / 2) / innerWidth, -.6, .6);
    look.y = THREE.MathUtils.clamp((e.clientY - b.top - b.height * .25) / innerHeight, -.4, .5);
  }, { passive: true });

  function draw(dt) {
    if (head) head.quaternion.copy(rest); // undo last frame's look before the clip moves the bones
    mixer.update(dt);
    if (head) rest.copy(head.quaternion);
    const k = 1 - Math.exp(-dt * 7);
    const was = yaw; yaw += (aim - yaw) * k; soft.x += (look.x - soft.x) * k; soft.y += (look.y - soft.y) * k;
    turn.rotation.y = yaw;
    if (dt) { // hair and skirt lag behind a turn, then settle like a spring
      time += dt; u.uTime.value = time; speed += (-(yaw - was) / dt * 9 - swing * 60 - speed * 7) * dt; swing = THREE.MathUtils.clamp(swing + speed * dt, -.45, .45);
      u.uSwing.value = swing + (now === clips.walk ? .035 : .012) * Math.sin(time * (now === clips.walk ? 6 : 1.6));
    }
    if (head) { // the head follows the pointer while the body faces the visitor
      const front = Math.max(0, Math.cos(yaw));
      head.rotateY(soft.x * .9 * front); head.rotateX(soft.y * .45 * front);
    }
    if (u.uBuild.value < 1) u.uBuild.value = Math.min(1, u.uBuild.value + dt / 1.9);
    else if (u.uScan.value < 8) u.uScan.value += dt * 4.6;
    // Tell the skirt where the legs are, so the cloth is pushed out and never cut through
    turn.updateMatrixWorld(true);
    legs.forEach((b, i) => body.worldToLocal(b.getWorldPosition(i < 6 ? u.uLeg.value[i] : u.uHip.value)));
    renderer.render(scene, camera);
  }

  // Runs only while the stage is on screen and the tab is visible
  let seen = false, raf = 0, last = 0;
  const tick = t => { raf = requestAnimationFrame(tick); draw(Math.min(.05, (t - last) / 1000)); last = t; };
  const run = () => { cancelAnimationFrame(raf); if (seen && !document.hidden && !calm) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  new IntersectionObserver(l => { seen = l[l.length - 1].isIntersecting; run(); }).observe(stage);
  document.addEventListener('visibilitychange', run);

  stage.prepend(canvas);
  const sizes = new ResizeObserver(fit); sizes.observe(stage);
  if (stage.querySelector('.ctl')) sizes.observe(stage.querySelector('.ctl'));
  fit();

  const api = {
    view(name) { u.uFrom.value = u.uTo.value; u.uTo.value = VIEWS[name]; u.uScan.value = calm ? 9 : -.3; if (calm) draw(0); },
    move(name) {
      const next = clips[name]; if (!next || next === now) return;
      next.reset().play(); if (calm) { now.stop(); now = next; mixer.update(.6); draw(0); return; }
      now.crossFadeTo(next, .35, false); now = next; aim = name === 'walk' ? .75 : -.25;
    },
  };
  onReady(api);
}

// The centre of each of the five bangles, which float and tilt around the arm on their own
function findRings(g, out) {
  const p = g.attributes.position, id = g.attributes._ring; if (!id) return;
  const box = out.map(() => new THREE.Box3()), at = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { const k = Math.round(id.getX(i) * 8); if (k) box[k - 1].expandByPoint(at.fromBufferAttribute(p, i)); }
  box.forEach((b, i) => b.getCenter(out[i]));
}

// Separate every triangle, so each one can fly in and carry its own edge lines
function explode(src, mesh) {
  const bones = mesh.skeleton.bones, at = new THREE.Vector3(), hang = new Float32Array(src.attributes.position.count);
  mesh.updateWorldMatrix(true, true); mesh.skeleton.update();
  for (let i = 0; i < hang.length; i++) hang[i] = mesh.getVertexPosition(i, at).y; // rest height
  // How freely each point swings: the hem of the skirt and the ends of the curls move most
  const p = src.attributes.position, si = src.attributes.skinIndex, sw = src.attributes.skinWeight, soft = new Float32Array(p.count);
  src.computeBoundingBox(); const { min, max } = src.boundingBox, tall = 6.75 / (max.y - min.y);
  for (let i = 0; i < p.count; i++) {
    const y = (p.getY(i) - min.y) * tall; let hips = 0, skull = 0;
    for (let j = 0; j < 4; j++) { const b = bones[si.getComponent(i, j)].name, w = sw.getComponent(i, j); if (b === 'hips' || b.startsWith('upperLeg')) hips += w; if (b === 'head') skull += w; }
    soft[i] = hips > .9 && y < 3.1 ? Math.min(1, (3.1 - y) / 1.8) * .8 : skull > .9 && y < 5.6 && Math.abs(p.getX(i) - (min.x + max.x) / 2) * tall > .62 ? Math.min(1, (5.6 - y) / .8) * -.7 : 0; // hair is stored as negative
  }
  src.setAttribute('aHang', new THREE.BufferAttribute(hang, 1)); src.setAttribute('aSoft', new THREE.BufferAttribute(soft, 1));
  const g = src.toNonIndexed(), n = g.attributes.position.count, bary = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) { bary[i * 3 + i % 3] = 1; if (i % 3 === 0) seed[i] = seed[i + 1] = seed[i + 2] = Math.random(); }
  g.setAttribute('aBary', new THREE.BufferAttribute(bary, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  return g;
}

// Moves the skirt, hair and flying triangles. The shadow pass uses it too, so shadows match the figure
function moveCloth(s) {
  s.vertexShader = s.vertexShader
    .replace('#include <common>', `#include <common>
      attribute float _ring; uniform vec3 uRing[5]; uniform float uTime; varying vec3 vBind; varying vec4 vRing;
      vec3 spin(vec3 p, float k) { // tilts a bangle like a slowly wobbling coin
        float turn = uTime * (.75 + k * .09) + k * 1.9, tilt = .3; vec3 ax = vec3(0., cos(turn), sin(turn));
        return p * cos(tilt) + cross(ax, p) * sin(tilt) + ax * dot(ax, p) * (1. - cos(tilt)); }
      attribute vec3 aBary; attribute float aSeed, aSoft, aHang; uniform float uBuild, uSwing; uniform vec3 uLeg[6], uHip; varying vec3 vBary; varying float vH, vFly;`)
    .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      if (_ring > .06) objectNormal = spin(objectNormal, floor(_ring * 8. + .5));`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vBind = position; vRing = vec4(0.);
      if (_ring > .06) {
        float k = floor(_ring * 8. + .5); vec3 c = uRing[int(k) - 1], off = position - c;
        vRing = vec4(k, off.y, off.z, 1.);
        transformed = c + spin(off, k); transformed.x += .005 * sin(uTime * 1.1 + k * 1.3);
      }`)
    .replace('#include <project_vertex>', `
      if (aSoft > 0.) transformed.y = mix(transformed.y, aHang, min(1., aSoft * 1.6) * .85); // the hem keeps hanging when the hips tilt
      if (aSoft > 0.) for (int i = 0; i < 6; i += 3) {
        vec3 a = uLeg[i], b = uLeg[i + 1], c = uLeg[i + 2]; float y = transformed.y;
        vec3 at = y > b.y ? mix(b, a, clamp((y - b.y) / max(a.y - b.y, .01), 0., 1.)) : mix(c, b, clamp((y - c.y) / max(b.y - c.y, .01), 0., 1.));
        vec2 leg = at.xz - uHip.xz, v = transformed.xz - uHip.xz; float r = max(length(v), .001); vec2 n = v / r;
        float side = dot(leg, vec2(-n.y, n.x)), out_ = dot(leg, n) + .5 - side * side * .9;
        transformed.xz += n * max(0., out_ - r) * smoothstep(0., .25, aSoft);
      }
      float sway = uSwing * abs(aSoft), cs = cos(sway), sn = sin(sway); transformed.xz = mat2(cs, -sn, sn, cs) * transformed.xz;
      vBary = aBary; vH = (modelMatrix * vec4(transformed, 1.)).y;
      float late = clamp(vH / 6.5, 0., 1.) * .55 + aSeed * .2;
      float fly = 1. - smoothstep(late, late + .25, uBuild); vFly = fly;
      float a = aSeed * 43. + fly * 5.;
      transformed += vec3(cos(a), .7 + aSeed * 1.6, sin(a)) * fly * fly * (1.2 + aSeed * 2.4);
      #include <project_vertex>`);
}

function material(map, u) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: .74, vertexColors: true, side: THREE.DoubleSide, alphaToCoverage: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    moveCloth(s);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vBind; varying vec4 vRing; uniform vec3 uRing[5]; uniform float uTime;
        // Position on the sculpt itself, in its own units, so detail stays put while she moves
        vec3 spot() { return vBind * 3.415 + vec3(.055, 3.21, -.35); }
        // Cloth and hair relief: folds in the skirt, gathers above the sash, wraps in the sash, strands in the hair
        float relief(vec3 p, float blue, float sash, float hair) {
          float a = atan(p.x - .05, p.z + .42), h = 0.;
          float low = smoothstep(3.45, 1.5, p.y), w = a + .10 * sin(p.y * 1.3 + a * 2.);
          if (p.y < 3.95) h += blue * low * (.030 * sin(w * 9.) + .013 * sin(w * 17. + 1.3));
          else h += blue * (.011 * smoothstep(4.65, 4.1, p.y) * sin(a * 24. + sin(a * 5.) * 1.5) + .006 * smoothstep(4.75, 5.05, p.y) * sin((p.y + .32 * (p.x - .05) * (p.x - .05)) * 62.));
          h += sash * .008 * sin(p.y * 27. + sin(a * 2.) * 1.6 + a * 2.);
          h += hair * .0035 * (sin(a * 58. + p.y * 5. + sin(p.y * 7.) * 1.5) + .6 * sin(a * 97. - p.y * 9.));
          return h;
        }
        uniform float uFrom, uTo, uScan; uniform vec3 uLine, uHot; varying vec3 vBary; varying float vH, vFly;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float mode = vH < uScan ? uTo : uFrom;
        if (mode < 1.5) diffuseColor.rgb = vec3(.62, .47, .43);
        else if (vRing.w > .5) diffuseColor.rgb = vec3(.03, .012, .02);
        vec3 pt = spot(), ink = mode > 1.5 ? diffuseColor.rgb : texture2D(map, vMapUv).rgb;
        float isBlue = smoothstep(1.15, 1.5, ink.b / max(ink.r, .001)) * step(.25, ink.b) * step(pt.y, 5.35) * (1. - vRing.w);
        float isSash = smoothstep(4., 8., ink.r / max(ink.b, .001)) * step(pt.y, 4.6) * (1. - vRing.w);
        float isHair = (1. - smoothstep(.03, .09, max(ink.r, ink.g))) * step(5., pt.y) * step(ink.b, ink.r * 2.) * (1. - vRing.w);
        float isSkin = smoothstep(1.12, 1.35, ink.r / max(ink.b, .001)) * step(.35, ink.b) * (1. - vRing.w);
        float fold = relief(pt, isBlue, isSash, isHair);
        if (mode > 1.5) {
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.86, .93, 1.02), isBlue * smoothstep(0., -.035, fold)); // colder in the folds
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.030, .016, .018), isHair * .8);
          float u = abs(pt.x - .055);
          if (pt.z > -.42 && pt.y > 5.4) { // makeup: blush, a warm nose tip and lash lines
            vec2 ck = vec2(u - .20, pt.y - 5.79) / vec2(.085, .065), ns = vec2(u, pt.y - 5.745) / vec2(.05, .035);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .30, .25), isSkin * (.30 * exp(-dot(ck, ck)) + .16 * exp(-dot(ns, ns))));
            float du = (u - .155) / .088, lid = 5.932 + .040 * (1. - du * du) + max(0., du) * .012;
            float lash = smoothstep(.0085, .003, abs(pt.y - lid)) * smoothstep(1.08, .85, abs(du));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.035, .014, .016), lash * .9);
          }
        }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), rx = cross(sy, normal), ry = cross(normal, sx); float dt = dot(sx, rx);
          float calmEdge = 1. - smoothstep(.02, .12, fwidth(isBlue) + fwidth(isSash) + fwidth(isHair)); // no relief across a colour border
          vec3 gr = calmEdge * sign(dt) * (dFdx(fold) * rx + dFdy(fold) * ry); normal = normalize(abs(dt) * normal - gr); }`)
      // Baked soft shadows, warm in the creases instead of grey
      .replace('#include <color_fragment>', `
        diffuseColor.rgb *= mix(vec3(.36, .17, .22), vec3(1.), smoothstep(.02, .72, vColor.r));`)
      // Hair and eyes catch the light, skin and cloth stay soft
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        if (mode > 1.5) {
          vec3 t = texture2D(map, vMapUv).rgb; float hi = max(t.r, max(t.g, t.b)), lo = min(t.r, min(t.g, t.b));
          if (hi < .16) roughnessFactor = .36;
          roughnessFactor = mix(roughnessFactor, .56, isSkin);
          if (t.b > t.r * 4.) roughnessFactor = .12;
        }`)
      .replace('#include <opaque_fragment>', `
        float glow = exp(-abs(vH - uScan) * 9.) * step(uScan, 7.) * step(.001, abs(uTo - uFrom));
        diffuseColor.a = 1.;
        float edge = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.);
        if (mode > 1.5) {
          outgoingLight += isSkin * edge * vec3(.30, .09, .06) + isBlue * edge * vec3(.10, .16, .20); // light through skin, sheen on cloth // enchanted bangles: embers run around each one and light the arm beneath
          if (vRing.w > .5) {
            float run = cos(atan(vRing.z, vRing.y) - uTime * 1.3 - vRing.x * 1.7) * .5 + .5;
            outgoingLight += uHot * (.22 + 1.5 * pow(run, 5.)) + vec3(1., .75, .4) * pow(run, 24.) * .8;
          } else if (vBind.x > .45 && vBind.x < .8 && vBind.y > .38) {
            float near = 0.; for (int i = 0; i < 5; i++) { float q = (vBind.x - uRing[i].x) / .013; near += exp(-q * q); }
            outgoingLight += uHot * near * .13;
          }
        }
        if (mode < .5) {
          vec3 w = fwidth(vBary), e = smoothstep(vec3(0.), w * 1.15, vBary);
          float line = 1. - min(e.x, min(e.y, e.z));
          float facing = gl_FrontFacing ? 1. : .25;
          float lit = clamp(dot(outgoingLight, vec3(.45)), .12, 1.);
          outgoingLight = mix(uLine * lit * .34 * facing, uLine * (.35 + lit * .75) * facing, line);
          outgoingLight = mix(outgoingLight, uHot, vFly);
        }
        outgoingLight = mix(outgoingLight, uHot, clamp(glow, 0., 1.));
        #include <opaque_fragment>`);
  };
  return m;
}
