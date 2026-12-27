// Cross Stitch Studio: home and guided creator. The pattern engine, thread data and older tools live in index.html.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, dpr = Math.min(2, devicePixelRatio || 1);
  const el = (h, p = document.body) => { const t = document.createElement('template'); t.innerHTML = h.trim(); const n = t.content.firstChild; p.append(n); return n; };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const MOODS = [['Original', null], ['Sunset', GR[0].c], ['Ocean', GR[1].c], ['Berry', GR[4].c], ['Forest', GR[2].c], ['Autumn', GR[7].c], ['Rose gold', GR[6].c], ['Ink', ['#10131c', '#6f7687', '#f6f5f0']]];
  const SIZES = [['Small', 50], ['Medium', 80], ['Large', 130]];
  const home = el('<div id="sh" class="scr"></div>'), make = el(`<div id="sm" class="scr" hidden>
    <div class="top"><button id="bk">Close</button><b id="ti"></b><button id="ud">Undo</button></div>
    <div id="stg"><div id="fr"><canvas id="st" role="img"></canvas><canvas id="og" aria-hidden="true"></canvas><input id="cmp" type="range" min="0" max="100" value="0" aria-label="Compare with the original picture"><div id="bar"></div></div></div>
    <div id="fx"><div id="inf" role="status"></div><button id="cht" aria-pressed="false">Chart</button><button id="zm" aria-pressed="false">Zoom in</button></div>
    <div id="stp" role="tablist"></div><div id="pan" role="tabpanel"></div></div>`);
  document.body.prepend(home, make);

  // ---- drawing real-looking stitches: one small picture per thread, stamped across the cloth
  const stamps = new Map();
  function stamp(hex, z) {
    const key = hex + z; if (stamps.has(key)) return stamps.get(key);
    if (stamps.size > 500) stamps.clear();
    const c = document.createElement('canvas'); c.width = c.height = z; const x = c.getContext('2d'), a = hx(hex), e = z * .13;
    const tone = d => `rgb(${a.map(v => Math.max(0, Math.min(255, Math.round(v + d))))})`;
    x.lineCap = 'round';
    for (const [x1, y1, x2, y2, lift] of [[e, e, z - e, z - e, -14], [e, z - e, z - e, e, 0]]) {
      if (z < 6) { x.strokeStyle = tone(lift); x.lineWidth = z * .42; x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke(); continue; }
      for (const [w, d, o] of [[.46, -46, 0], [.38, lift, 0], [.07, 34, -.055], [.05, -24, .07]]) { x.strokeStyle = tone(d); x.lineWidth = z * w; x.beginPath(); x.moveTo(x1 + z * o, y1 + z * o * (y2 > y1 ? -1 : 1)); x.lineTo(x2 + z * o, y2 + z * o * (y2 > y1 ? -1 : 1)); x.stroke(); }
    }
    stamps.set(key, c); return c;
  }
  window.STUDIO_CELL = (x, p, X, Y, z, done, k) => {
    x.fillStyle = '#fbfbf8'; x.fillRect(X, Y, z, z); if (done) { x.drawImage(stamp(p.h, Math.max(2, Math.round(z * k))), X, Y, z, z); return; }
    x.globalAlpha = .38; x.fillStyle = p.h; x.fillRect(X, Y, z, z); x.globalAlpha = 1; if (z < 7) return;
    x.fillStyle = '#1b2745'; x.font = z * .66 + 'px sans-serif'; x.fillText(p.s, X + z / 2, Y + z / 2 + 1);
  };
  function cloth(x, w, h, z) {
    x.fillStyle = '#fbfbf8'; x.fillRect(0, 0, w * z, h * z); if (z < 5) return;
    x.fillStyle = '#cdd3dd'; const r = Math.max(1, Math.round(z * .11)); for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) x.fillRect(i * z - r / 2, j * z - r / 2, r, r);
  }
  // Draws the pattern. `upTo` limits it to the first threads, `only` fades every thread but one
  function paint(cv, pat, z, { upTo = 1e9, from = 0, only = -1, chart = false, more = false } = {}) {
    const { G, P, w, h } = pat, x = cv.getContext('2d');
    if (!more) { cv.width = w * z; cv.height = h * z; cloth(x, w, h, z); }
    for (let i = 0; i < G.length; i++) {
      const k = G[i]; if (k >= upTo || k < from || pat.del && pat.del[i]) continue; const X = i % w * z, Y = (i / w | 0) * z;
      x.globalAlpha = only >= 0 && k !== only ? .13 : 1;
      if (!chart) x.drawImage(stamp(P[k].h, z), X, Y);
      else { x.fillStyle = P[k].h; x.fillRect(X, Y, z, z); if (z >= 11) { const a = hx(P[k].h); x.fillStyle = a[0] * .3 + a[1] * .59 + a[2] * .11 > 140 ? '#111' : '#fff'; x.font = `${z * .72 | 0}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(P[k].s, X + z / 2, Y + z / 2 + 1); } }
    }
    x.globalAlpha = 1;
    if (chart) { for (let i = 0; i <= w; i++) { x.fillStyle = i % 10 ? '#0002' : '#000a'; if (z > 5 || i % 10 === 0) x.fillRect(i * z, 0, i % 10 ? 1 : 2, h * z); } for (let j = 0; j <= h; j++) { x.fillStyle = j % 10 ? '#0002' : '#000a'; if (z > 5 || j % 10 === 0) x.fillRect(0, j * z, w * z, j % 10 ? 1 : 2); } }
  }
  const now = () => ({ G, P, w: S.w, h: S.h, del: DEL });
  let run = 0;
  // Stitches appear thread by thread, most used first
  function sew(cv, pat, z, ms, done) {
    const id = ++run; if (calm || !ms) { paint(cv, pat, z); done && done(); return; }
    paint(cv, pat, z, { upTo: 0 }); let shown = 0; const t0 = performance.now();
    const tick = t => { if (id !== run) return; const n = Math.min(pat.P.length, Math.ceil((t - t0) / ms * pat.P.length)); if (n > shown) { paint(cv, pat, z, { from: shown, upTo: n, more: true }); shown = n; } if (shown < pat.P.length) requestAnimationFrame(tick); else done && done(); };
    requestAnimationFrame(tick);
  }

  // ---- creator state. Everything is rebuilt from these few choices, so Undo is always exact
  let C = null, past = [], step = 0, pick = -1, zoom = false, chart = false, title = '', edit = null, tool = 'draw', ink = '';
  const setup = () => {
    $('w').value = C.w; $('k').value = C.k; $('ct').value = 14; $('vm').value = 'sym'; S.ig = C.mood ? { t: 'grad', st: MOODS[C.mood][1].slice(), r: 0 } : null;
    rd(); OPS = []; UNDO = []; NEWPHOTO = 0; build();
    for (const [o, n] of C.swaps) { const op = { t: 'th', o, n }; OPS.push(op); applyOp(op); }
    for (const op of C.draw) { OPS.push(op); applyOp(op); } derive();
  };
  const cell = () => { const b = $('stg').getBoundingClientRect(), f = Math.min((b.width - 20) / S.w, (b.height - 20) / S.h); return Math.max(2, Math.floor(f * dpr * (zoom ? 3.2 : 1))); };
  function show(ms) {
    const z = cell(), cv = $('st'), o = $('og'); $('stg').classList.toggle('in', zoom);
    cv.style.width = S.w * z / dpr + 'px'; cv.style.height = S.h * z / dpr + 'px';
    if (chart || pick >= 0) { run++; paint(cv, now(), z, { chart, only: pick }); } else sew(cv, now(), z, ms);
    o.width = S.w * z; o.height = S.h * z; o.getContext('2d').drawImage(IM, 0, 0, o.width, o.height);
    cv.setAttribute('aria-label', `${title}, ${S.w} by ${S.h} stitches in ${P.length} threads`);
    let n = 0; for (let i = 0; i < G.length; i++) if (!DEL[i]) n++;
    const cm = v => (v / S.count * 2.54).toFixed(0); $('inf').innerHTML = `<b>${cm(S.w)} × ${cm(S.h)} cm, ${P.length} threads</b>${S.w} × ${S.h} stitches`;
    $('ud').disabled = !past.length;
  }
  const change = (fn, ms = 700) => { past.push(JSON.stringify(C)); if (past.length > 40) past.shift(); fn(); pick = -1; setup(); show(ms); panel(); };
  $('ud').onclick = () => { if (!past.length) return; C = JSON.parse(past.pop()); pick = -1; setup(); show(400); panel(); };

  // Each step of the flow
  const STEPS = ['Size', 'Threads', 'Mood', 'Draw', 'Finish'];
  function near8(p) { return DM.filter(d => !d.sp && d.c !== p.c && !P.some(q => q.c === d.c)).map(d => [ld(d.l, p.l), d]).sort((a, b) => a[0] - b[0]).slice(0, 12).map(a => a[1]); }
  function panel() {
    $('stp').innerHTML = STEPS.map((s, i) => `<button role="tab" data-s="${i}" aria-selected="${i === step}">${s}</button>`).join('');
    const p = $('pan'); p.scrollTop = 0; $('stg').classList.toggle('dr', step === 3 && tool !== 'move');
    if (step === 0) p.innerHTML = `<div class="three">${SIZES.map(([n, w]) => `<button class="pk" data-w="${w}" aria-pressed="${C.w === w}">${n}<small>${(w / 14 * 2.54).toFixed(0)} cm wide</small></button>`).join('')}</div><label class="r">Stitches across <b id="wo">${C.w}</b><input type="range" id="wr" min="30" max="180" value="${C.w}"></label>`;
    if (step === 1) p.innerHTML = `<div class="fl">${P.map((t, i) => `<button data-t="${i}" style="--c:${t.h}" aria-pressed="${i === pick}" aria-label="DMC ${t.c}, ${esc(t.n)}"></button>`).join('')}</div>` + (pick < 0
      ? `<label class="r">Most threads to use <b id="ko">${C.k}</b><input type="range" id="kr" min="4" max="40" value="${C.k}"></label><p class="hint" style="margin-top:4px">Tap a thread to see where it goes or swap it.</p>`
      : `<p class="hint" style="margin-top:10px"><b>DMC ${P[pick].c}</b> ${esc(P[pick].n)}. Swap it for:</p><div class="alt">${near8(P[pick]).map(d => `<button data-n="${d.c}" style="--c:${d.h}" aria-label="DMC ${d.c}, ${esc(d.n)}"><i></i>${d.c}</button>`).join('')}</div>`);
    if (step === 2) { p.innerHTML = `<div class="moo">${MOODS.map((m, i) => `<button data-m="${i}" aria-pressed="${i === C.mood}"><canvas width="84" height="92"></canvas>${m[0]}</button>`).join('')}</div>`; moods(p); }
    if (step === 3) { if (!P.some(t => t.c === ink)) ink = P[0].c;
      p.innerHTML = `<div class="three">${[['draw', 'Draw'], ['erase', 'Erase'], ['move', 'Move']].map(([k, n]) => `<button class="pk" data-k="${k}" aria-pressed="${k === tool}">${n}</button>`).join('')}</div><div class="fl" style="margin-top:12px${tool === 'draw' ? '' : ';opacity:.35'}">${P.map(t => `<button data-i="${t.c}" style="--c:${t.h}" aria-pressed="${t.c === ink}" aria-label="Draw with DMC ${t.c}, ${esc(t.n)}"></button>`).join('')}</div><p class="hint" style="margin-top:8px">${{ draw: 'Drag on the picture to add stitches.', erase: 'Drag on the picture to unpick stitches.', move: 'Drag to look around the picture.' }[tool]}</p>`; }
    if (step === 4) p.innerHTML = `<div class="end"><button id="go1">${edit ? 'Save changes' : 'Save and stitch'}</button><button id="go2" class="alt2">Download PDF</button></div><ul class="buy" aria-label="Threads to buy">${P.map(t => `<li><i style="--c:${t.h}"></i>DMC ${t.c}<span>${sk(t.q)} skein${sk(t.q) > 1 ? 's' : ''}</span></li>`).join('')}</ul>`;
  }
  function moods(p) {
    const keep = S.ig, s = Math.max(84 / IM.width, 92 / IM.height);
    [...p.querySelectorAll('canvas')].forEach((c, i) => { const x = c.getContext('2d'); x.drawImage(IM, (84 - IM.width * s) / 2, 0, IM.width * s, IM.height * s); if (MOODS[i][1]) { const d = x.getImageData(0, 0, 84, 92); S.ig = { t: 'grad', st: MOODS[i][1], r: 0 }; imgMap(d.data, 84 * 92); x.putImageData(d, 0, 0); } });
    S.ig = keep;
  }
  $('stp').onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; const was = step; step = +b.dataset.s; const had = pick >= 0; pick = -1; if (step === 3 && was !== 3) { tool = 'draw'; look(true); } else if (was === 3 && step !== 3) look(false); else if (had) show(0); panel(); $('stp').children[step].focus({ preventScroll: true }); };
  $('stp').onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) $('stp').children[(step + d + STEPS.length) % STEPS.length].click(); };
  $('pan').oninput = e => { if (e.target.id === 'wr') $('wo').textContent = e.target.value; if (e.target.id === 'kr') $('ko').textContent = e.target.value; };
  $('pan').onchange = e => { const v = +e.target.value; if (e.target.id === 'wr') change(() => C.w = v); if (e.target.id === 'kr') change(() => C.k = v); };
  $('pan').onclick = e => {
    const b = e.target.closest('button'), d = b && b.dataset; if (!b) return;
    if (d.w) change(() => C.w = +d.w);
    if (d.m) change(() => { C.mood = +d.m; C.swaps = []; C.draw = []; }, 900);
    if (d.t) { pick = pick === +d.t ? -1 : +d.t; show(0); panel(); }
    if (d.n) { const o = P[pick].c; change(() => C.swaps.push([o, d.n]), 0); }
    if (d.k) { tool = d.k; panel(); }
    if (d.i) { ink = d.i; tool = 'draw'; panel(); }
    if (b.id === 'go1' && edit) { // keep the stitches already done, moved to the new size if it changed
      D = Uint8Array.from(rs(edit.done, edit.w, S.w, S.h), (v, i) => DEL[i] ? 0 : v); S.st = C; S.base = null;
      if (ST.set('xs:' + title, snap())) openP(title); else $('inf').innerHTML = '<b>There’s no space left to save this</b>Delete an old project, then try again.'; return; }
    if (b.id === 'go1') { S.st = C; let n = title, i = 2; while (ST.get('xs:' + n)) n = title + ' ' + i++; S.name = n; $('nm').value = n; S.base = null; if (ST.set('xs:' + n, snap())) openP(n); else $('inf').innerHTML = '<b>There’s no space left to save this</b>Delete an old project, then try again.'; }
    if (b.id === 'go2') { const k = K; $('nm').value = title; $('pd').onclick(); K = k; }
  };
  $('cmp').oninput = e => $('fr').style.setProperty('--cut', e.target.value + '%');
  const look = on => { zoom = on; $('zm').setAttribute('aria-pressed', zoom); show(0); if (zoom) { $('stg').scrollLeft = ($('stg').scrollWidth - $('stg').clientWidth) / 2; $('stg').scrollTop = ($('stg').scrollHeight - $('stg').clientHeight) * .3; } };
  $('zm').onclick = () => look(!zoom);
  $('cht').onclick = () => { chart = !chart; $('cht').setAttribute('aria-pressed', chart); show(0); };
  $('bk').onclick = () => edit ? openP(title) : view('home');

  // Drawing single stitches: one stroke is one step for Undo
  let stroke = null;
  const at = e => { const b = $('st').getBoundingClientRect(), x = Math.floor((e.clientX - b.left) / b.width * S.w), y = Math.floor((e.clientY - b.top) / b.height * S.h); return x < 0 || y < 0 || x >= S.w || y >= S.h ? null : [x, y]; };
  const dab = (x, y) => { const i = y * S.w + x; if (stroke.set.has(i)) return; stroke.set.add(i); const c = $('st').getContext('2d'), z = $('st').width / S.w; c.fillStyle = '#fbfbf8'; c.fillRect(x * z, y * z, z, z); if (tool === 'draw') c.drawImage(stamp(DM.find(d => d.c === ink).h, Math.round(z)), x * z, y * z); };
  $('stg').addEventListener('pointerdown', e => { if (step !== 3 || tool === 'move' || !e.isPrimary) return; const p = at(e); if (!p) return; e.preventDefault(); run++; stroke = { set: new Set(), last: p }; $('stg').setPointerCapture(e.pointerId); dab(...p); });
  $('stg').addEventListener('pointermove', e => { if (!stroke) return; const p = at(e); if (!p) return; const [a, b] = stroke.last, n = Math.max(Math.abs(p[0] - a), Math.abs(p[1] - b), 1); for (let k = 1; k <= n; k++) dab(Math.round(a + (p[0] - a) * k / n), Math.round(b + (p[1] - b) * k / n)); stroke.last = p; });
  const lift = () => { if (!stroke) return; const i = [...stroke.set]; stroke = null; change(() => C.draw.push({ t: 'px', c: tool === 'draw' ? ink : null, W: S.w, H: S.h, i }), 0); };
  $('stg').addEventListener('pointerup', lift); $('stg').addEventListener('pointercancel', lift);

  function start(img, name) {
    $('nw').click(); const s = Math.min(1, 1400 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
    S.src = c.toDataURL('image/jpeg', .85); SRC = c; S.ed = defEd(); IM = renderEd(SRC, S.ed, 1400); S.img = thumb(IM);
    title = name; edit = null; S.st = null; open({ w: 80, k: 26, mood: 0, swaps: [], draw: [] }, 1500);
  }
  function open(choices, ms) {
    C = choices; past = []; step = 0; pick = -1; zoom = chart = false; for (const i of ['zm', 'cht']) $(i).setAttribute('aria-pressed', false);
    $('ti').textContent = title; $('cmp').value = 0; $('fr').style.setProperty('--cut', '0%');
    for (const x of document.querySelectorAll('.scr')) x.hidden = true; make.hidden = false; document.body.classList.add('making'); scrollTo(0, 0); setup(); panel(); show(ms);
  }
  // Editing a saved project opens the same creator, set to the choices it was made with
  const sn1 = snap; snap = () => sn1().slice(0, -1) + ',"st":' + JSON.stringify(S.st || null) + '}';
  const op1 = openP; openP = n => { let j = {}; try { j = JSON.parse(ST.get('xs:' + n)) || {}; } catch {} S.st = j.st || null; op1(n); };
  function editSaved() {
    edit = { done: D.slice(), w: S.w }; title = S.name;
    open(S.st ? JSON.parse(JSON.stringify(S.st)) : { w: S.cw || S.w, k: S.k, mood: 0, swaps: [], draw: [] }, 0);
  }
  const load = (url, name) => { const i = new Image(); i.onload = () => start(i, name); i.onerror = () => { $('hm').textContent = 'That picture couldn’t be opened. Try a JPG or PNG.'; }; i.src = url; };

  // ---- home
  const SAMPLES = window.STUDIO_SAMPLES || [];
  let hero = null;
  function drawHome() {
    const list = ST.keys().map(k => { let j = {}; try { j = JSON.parse(ST.get(k)) || {}; } catch {} const d = j.done || '', t = d.length || 1; return { n: k.slice(3), img: j.th || j.img || '', p: Math.round((d.split('1').length - 1) * 100 / t) }; });
    home.innerHTML = `<header><b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14" stroke="var(--gold)" stroke-width="6" stroke-linecap="round"/><path d="M19 5L5 19" stroke="var(--ac)" stroke-width="6" stroke-linecap="round"/></svg>Cross Stitch Studio</b><button class="s gear" data-go="set">Settings</button></header>
      <div class="hoop"><canvas id="hc" width="560" height="560" role="img" aria-label="A portrait being cross stitched in a wooden hoop"></canvas></div>
      <h1>Turn any picture into cross stitch</h1><label class="big1">Choose a picture<input type="file" id="hf" accept="image/*"></label><p id="hm" role="status" class="m" style="margin:6px 0 0;text-align:center"></p>
      ${SAMPLES.length ? `<p class="or">Or try one of these</p><div class="sam">${SAMPLES.map((s, i) => `<button data-x="${i}"><img src="${s.src}" alt="">${s.name}</button>`).join('')}</div>` : ''}
      ${list.length ? `<p class="or">Keep stitching</p>${list.map(p => `<button class="pj" data-o="${esc(p.n)}"><img src="${p.img}" alt=""><span><b>${esc(p.n)}</b>${p.p}% stitched<i style="--p:${p.p}%"></i></span></button>`).join('')}` : ''}
      <p class="or">Tools</p><div class="tl"><button data-go="lib">Thread library</button><button data-go="conv">Thread converter</button><button data-go="fab">Fabric calculator</button><button data-go="imp">Import a PDF</button><button data-go="prj">Manage projects</button><button data-go="bak">Backup</button></div>`;
    $('hf').onchange = e => { const f = e.target.files[0]; if (f) load(URL.createObjectURL(f), f.name.replace(/\.[^.]+$/, '').slice(0, 30) || 'My pattern'); };
    home.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) load(SAMPLES[b.dataset.x].src, SAMPLES[b.dataset.x].name); if (b.dataset.o) openP(b.dataset.o); };
    heroRun();
  }
  function heroRun() {
    const s = SAMPLES[0]; if (!s) return;
    const go = () => { const c = $('hc'); if (c) sew(c, hero, 8, 3200); };
    if (hero) { go(); return; }
    const i = new Image(); i.onload = () => { // the engine works on one picture at a time, so borrow it before anything is open
      if (cur !== 'home' || IM) return; const c = document.createElement('canvas'); c.width = c.height = 420; const f = s.focus || [0, 0, 1], q = i.width * f[2]; c.getContext('2d').drawImage(i, i.width * f[0], i.height * f[1], q, q, 0, 0, 420, 420);
      IM = c; $('w').value = 70; $('k').value = 26; rd(); build(); hero = { G: G.slice(), P: P.map(p => ({ ...p })), w: S.w, h: S.h }; IM = null; G = null; $('w').value = 80; $('k').value = 20; go(); };
    i.src = s.src;
  }
  const v1 = view;
  view = function (v) { if (v === 'make' && S.name && G) { editSaved(); return; } run++; make.hidden = true; document.body.classList.remove('making'); v1(v); home.hidden = v !== 'home'; if (v === 'home') { $('home').hidden = true; IM = null; drawHome(); } if (v === 'proj') projHead();
    if (v === 'work' && G) { $('pg').checked = true; rd(); $('z').value = 20; S.z = 20; draw(); let i = D.findIndex((d, k) => !d && !DEL[k]); if (i < 0) i = 0; const w = $('wrap'); w.scrollLeft = i % S.w * S.z - 60; w.scrollTop = Math.max(0, (i / S.w | 0) * S.z - 130); redraw(); }
  };
  // ---- project page: the picture and progress first, then the tools
  function projHead() {
    if (!G) return; let hd = $('ph1'); if (!hd) { hd = el('<div id="ph1"><canvas id="pcv" role="img"></canvas><i></i><button class="big1" data-go="work">Continue stitching</button></div>', $('proj')); $('pi').after(hd); }
    let t = 0, d = 0; for (let i = 0; i < G.length; i++) if (!DEL[i]) { t++; d += D[i] ? 1 : 0; }
    const pc = t ? d * 100 / t : 0, z = Math.max(4, Math.floor(620 / S.w)), cv = $('pcv'); hd.style.setProperty('--p', pc + '%'); cv.setAttribute('aria-label', S.name + ', ' + Math.round(pc) + '% stitched');
    paint(cv, now(), z); const x = cv.getContext('2d'); x.fillStyle = '#fbfbf8d9'; for (let i = 0; i < G.length; i++) if (!D[i]) x.fillRect(i % S.w * z, (i / S.w | 0) * z, z, z); // what is still to do stays faint
    hd.querySelector('button').textContent = pc ? 'Continue stitching' : 'Start stitching';
  }
  addEventListener('resize', () => { if (!make.hidden) show(0); });
  view('home');
})();
