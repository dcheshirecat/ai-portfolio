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
    uFrom: { value: 0 }, uTo: { value: 0 }, uScan: { value: calm ? 9 : 0 }, uBuild: { value: calm ? 1 : 0 }, uSwing: { value: 0 }, uLeg: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) }, uHip: { value: new THREE.Vector3() },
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
      time += dt; speed += (-(yaw - was) / dt * 9 - swing * 60 - speed * 7) * dt; swing = THREE.MathUtils.clamp(swing + speed * dt, -.45, .45);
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
      attribute vec3 aBary; attribute float aSeed, aSoft, aHang; uniform float uBuild, uSwing; uniform vec3 uLeg[6], uHip; varying vec3 vBary; varying float vH, vFly;`)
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
        uniform float uFrom, uTo, uScan; uniform vec3 uLine, uHot; varying vec3 vBary; varying float vH, vFly;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float mode = vH < uScan ? uTo : uFrom;
        if (mode < 1.5) diffuseColor.rgb = vec3(.62, .47, .43);`)
      // Baked soft shadows, warm in the creases instead of grey
      .replace('#include <color_fragment>', `
        diffuseColor.rgb *= mix(vec3(.36, .17, .22), vec3(1.), smoothstep(.02, .72, vColor.r));`)
      // Hair and eyes catch the light, skin and cloth stay soft
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        if (mode > 1.5) {
          vec3 t = texture2D(map, vMapUv).rgb; float hi = max(t.r, max(t.g, t.b)), lo = min(t.r, min(t.g, t.b));
          if (hi < .16) { roughnessFactor = .38; diffuseColor.rgb *= .62; }
          if (t.b > t.r * 4.) roughnessFactor = .12;
        }`)
      .replace('#include <opaque_fragment>', `
        float glow = exp(-abs(vH - uScan) * 9.) * step(uScan, 7.) * step(.001, abs(uTo - uFrom));
        diffuseColor.a = 1.;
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
