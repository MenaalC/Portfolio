// The spacecraft, built from code. +x is forward, +y is up. Returns { group, glow(level), parts }.
window.buildShip = function (T, R) {
  const G = new T.Group(), rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
  const canvas = (w, h, bg) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, w, h); return x; };
  const tex = (x, srgb) => { const t = new T.CanvasTexture(x.canvas); t.flipY = false; t.anisotropy = R.capabilities.getMaxAnisotropy(); if (srgb) t.encoding = T.sRGBEncoding; return t; };

  /* ---- surface textures: colour and bump share the same panel layout ---- */
  const HW = 2048, HH = 1024, col = canvas(HW, HH, '#d6d9dc'), bmp = canvas(HW, HH, '#808080');
  const line = (x0, y0, x1, y1, c = '#565b61', w = 2) => { for (const [x, s, lw] of [[col, c, w], [bmp, '#1c1c1c', w + 1]]) { x.strokeStyle = s; x.lineWidth = lw; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); } };
  const cuts = [0, 90, 210, 330, 470, 610, 760, 900, 1040, 1190, 1330, 1480, 1620, 1760, 1900, HW], rows = [0, 58, 120, 190, 256, 322, 392, 454, 512];
  for (let i = 1; i < cuts.length; i++) for (let j = 1; j < rows.length; j++) {
    const x = cuts[i - 1], y = rows[j - 1], w = cuts[i] - x, h = rows[j] - y, v = 170 + rnd() * 26 | 0;
    col.fillStyle = `rgb(${v},${v + 3},${v + 6})`; col.fillRect(x, y, w, h);
    if (rnd() < .3) { const g = 128 + (rnd() - .5) * 26 | 0; bmp.fillStyle = `rgb(${g},${g},${g})`; bmp.fillRect(x, y, w, h); }
    if (rnd() < .5) line(x + w * (.3 + rnd() * .4), y, x + w * .5, y + h, '#7c8186', 1);
    if (rnd() < .22) { const a = x + w * .25, b = y + h * .28; for (const q of [col, bmp]) { q.strokeStyle = q === col ? '#5d6268' : '#303030'; q.lineWidth = 2; q.strokeRect(a, b, w * .4, h * .44); } }
    col.fillStyle = '#7d8287'; for (let k = 8; k < w; k += 13) { col.fillRect(x + k, y + 5, 1.6, 1.6); if (rnd() < .6) col.fillRect(x + k, y + h - 6, 1.6, 1.6); }
  }
  for (const c of cuts) line(c, 0, c, 512); for (const r of rows) line(0, r, HW, r);
  // heat shield tiles below the chine
  for (let y = 512, r = 0; y < HH; y += 22, r++) for (let x = -(r % 2) * 17; x < HW; x += 34) { const v = 25 + rnd() * 13 | 0; col.fillStyle = `rgb(${v},${v + 1},${v + 3})`; col.fillRect(x, y, 33, 21); bmp.fillStyle = '#909090'; bmp.fillRect(x, y, 32, 20); }
  col.fillStyle = '#1e2023'; col.fillRect(0, 0, 74, HH);                       // nose cap
  for (const y of [0, 496]) { col.fillStyle = '#1e2023'; col.fillRect(74, y, HW, 16); } // dark chine edge
  for (const y of [148, 350]) { col.fillStyle = '#c9a86a'; col.fillRect(690, y, 800, 5); }  // thin gold band
  const mark = (x, y, rot) => { col.save(); col.translate(x, y); col.rotate(rot); col.fillStyle = '#2a2d31'; col.textAlign = 'center'; col.textBaseline = 'middle'; col.font = '600 44px Sora, Arial, sans-serif'; col.fillText('CHAUDHRY', 0, 0); col.font = '500 20px Sora, Arial, sans-serif'; col.fillText('MC-01', 0, 36); col.restore(); };
  mark(980, 84, Math.PI); mark(980, 428, 0);
  // soft streaks from use
  for (let i = 0; i < 130; i++) { const x = rnd() * HW, y = rnd() * 512, l = 40 + rnd() * 200, g = col.createLinearGradient(x, 0, x + l, 0); g.addColorStop(0, 'rgba(70,72,76,.10)'); g.addColorStop(1, 'rgba(70,72,76,0)'); col.fillStyle = g; col.fillRect(x, y, l, 2 + rnd() * 5); }
  const hullM = new T.MeshPhysicalMaterial({ map: tex(col, 1), bumpMap: tex(bmp), bumpScale: .012, roughness: .42, metalness: .25, clearcoat: .25, clearcoatRoughness: .35 });
  const std = (c, r, m, o) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o });
  const white = std(0xa9aeb3, .4, .35), dark = std(0x1a1c1f, .5, .6), black = std(0x08090a, .75, .3), steel = std(0x8d949b, .28, 1), gun = std(0x3c4046, .34, .95), gold = std(0xc9a86a, .3, 1);

  /* ---- helpers ---- */
  const add = (geo, mat, x = 0, y = 0, z = 0, p = G) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  const box = (a, b, c, m, x, y, z, p) => add(new T.BoxGeometry(a, b, c), m, x, y, z, p);
  const rod = (a, b, r, m, p) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), o = add(new T.CylinderGeometry(r, r, A.distanceTo(B), 10), m, 0, 0, 0, p); o.position.copy(A).lerp(B, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return o; };
  const turn = (pts, m, seg = 56) => new T.Mesh(new T.LatheGeometry(pts.map(([x, r]) => new T.Vector2(r, x)), seg), m); // profile along its own axis
  const mix = (S, x) => { let i = 1; while (i < S.length - 1 && S[i][0] > x) i++; const a = S[i - 1], b = S[i], p = S[Math.max(0, i - 2)], n = S[Math.min(S.length - 1, i + 1)], t = (a[0] - x) / (a[0] - b[0]); return a.map((_, k) => k ? .5 * (2 * a[k] + (b[k] - p[k]) * t + (2 * p[k] - 5 * a[k] + 4 * b[k] - n[k]) * t * t + (3 * a[k] - p[k] - 3 * b[k] + n[k]) * t * t * t) : x); };
  function loft(S, rings, seg, exp) { // sections: [x, half width, top, bottom, centre y]
    const P = [], U = [], I = [], x0 = S[0][0], x1 = S[S.length - 1][0];
    for (let i = 0; i <= rings; i++) { const k = i / rings, x = x0 + (x1 - x0) * k, [, w, t, b, c] = mix(S, x);
      for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, C = Math.cos(a), N = Math.sin(a), e = 2 / exp; P.push(x, c + (N > 0 ? t : -b) * Math.pow(Math.abs(N), N > 0 ? e : e * .8), w * Math.sign(C) * Math.pow(Math.abs(C), e)); U.push(k, j / seg); } }
    for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  hullM.side = T.DoubleSide;

  /* ---- fuselage ---- */
  const HS = [[5.4, .03, .03, .03, -.12], [5.0, .2, .11, .1, -.1], [4.2, .42, .25, .19, -.05], [3.1, .66, .42, .28, 0], [1.6, .88, .56, .36, 0], [0, 1.0, .62, .42, 0], [-1.6, 1.04, .6, .44, 0], [-3.0, .98, .54, .42, 0], [-4.1, .82, .44, .36, .02], [-4.5, .74, .38, .32, .03]];
  const top = x => { const s = mix(HS, x); return s[4] + s[2]; };
  add(loft(HS, 120, 96, 2.25), hullM);
  const aft = add(new T.CircleGeometry(1, 48), dark, -4.49, .03, 0); aft.scale.set(.73, .35, 1); aft.rotation.y = -Math.PI / 2;
  for (let i = -2; i <= 2; i++) box(.1, .42, .05, gun, -4.52, .05, i * .22);
  /* canopy: dark glass in a slim frame */
  const glass = new T.MeshPhysicalMaterial({ color: 0x07090c, roughness: .04, metalness: .1, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1 });
  const CS = [[3.95, .02, .02, .1, .27], [3.6, .21, .15, .1, .33], [3.0, .33, .26, .1, .41], [2.3, .37, .27, .1, .49], [1.6, .3, .17, .1, .55], [1.1, .05, .02, .1, .57]];
  add(loft(CS, 48, 48, 2.1), glass);
  for (const x of [3.3, 2.65, 2.0]) { const s = mix(CS, x), pts = []; for (let a = 0; a <= 24; a++) { const t = a / 24 * Math.PI; pts.push(new T.Vector3(x, s[4] + s[2] * 1.015 * Math.sin(t), s[1] * 1.015 * Math.cos(t))); } add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 32, .014, 8), gun); }
  { const pts = []; for (let i = 0; i <= 24; i++) { const x = 3.9 - i / 24 * 2.75, s = mix(CS, x); pts.push(new T.Vector3(x, s[4] + s[2] * 1.02, 0)); } add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, .013, 8), gun); }

  /* ---- wings ---- */
  const WW = 1024, wc = canvas(WW, WW, '#d3d7da'), wb = canvas(WW, WW, '#808080'), WX = x => (1.4 - x) / 5.6 * WW, WZ = z => (z - .6) / 3.9 * WW;
  const wl = (a, b, c = '#565b61', w = 2.5) => { for (const [q, s, k] of [[wc, c, w], [wb, '#1c1c1c', w + 1]]) { q.strokeStyle = s; q.lineWidth = k; q.beginPath(); q.moveTo(WX(a[0]), WZ(a[1])); q.lineTo(WX(b[0]), WZ(b[1])); q.stroke(); } };
  for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const v = 170 + rnd() * 24 | 0; wc.fillStyle = `rgb(${v},${v + 3},${v + 6})`; wc.fillRect(i * 114, j * 114, 113, 113); }
  for (let i = 1; i < 9; i++) { wl([1.4 - i * .62, .6], [1.4 - i * .62 - .35, 4.5]); wl([1.4, .6 + i * .43], [-4.2, .6 + i * .43]); }
  wl([-3.3, 1.7], [-3.42, 3.8], '#33373b', 5); wl([-3.3, 1.7], [-4.2, 1.7], '#33373b', 5); wl([-3.36, 2.7], [-4.2, 2.7], '#33373b', 5); wl([-3.42, 3.8], [-4.2, 3.8], '#33373b', 5);
  wc.strokeStyle = '#1e2023'; wc.lineWidth = 62; wc.lineJoin = 'round'; wc.beginPath(); wc.moveTo(WX(1.4), WZ(.55)); wc.lineTo(WX(.1), WZ(1.45)); wc.lineTo(WX(-2.5), WZ(4.1)); wc.stroke();
  wc.strokeStyle = '#c9a86a'; wc.lineWidth = 6; wc.beginPath(); wc.moveTo(WX(.75), WZ(.6)); wc.lineTo(WX(-.35), WZ(1.4)); wc.lineTo(WX(-2.95), WZ(4.1)); wc.stroke();
  const wingM = new T.MeshPhysicalMaterial({ map: tex(wc, 1), bumpMap: tex(wb), bumpScale: .012, roughness: .42, metalness: .25, clearcoat: .25, clearcoatRoughness: .35 });
  const sh = new T.Shape(); [[1.3, .6], [.1, 1.45], [-2.5, 4.0], [-3.55, 4.1], [-3.85, 1.4], [-3.9, .6]].forEach(([x, z], i) => i ? sh.lineTo(x, z) : sh.moveTo(x, z));
  for (const s of [1, -1]) {
    const g = new T.ExtrudeGeometry(sh, { depth: .1, bevelEnabled: true, bevelThickness: .06, bevelSize: .07, bevelSegments: 5, curveSegments: 1 }), p = g.attributes.position, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getY(i), y = p.getZ(i) - .05, k = Math.max(0, (z - .6) / 3.5); p.setXYZ(i, x, y * (1.25 - k * .95) - .1 - k * .16, z * s); u.setXY(i, (1.4 - x) / 5.6, (z - .6) / 3.9); }
    if (s > 0) { const q = g.toNonIndexed ? g : g; for (let i = 0; i < q.attributes.position.count; i += 3) for (const a of [p, u]) { const n = a.itemSize; for (let k = 0; k < n; k++) { const t = a.array[(i + 1) * n + k]; a.array[(i + 1) * n + k] = a.array[(i + 2) * n + k]; a.array[(i + 2) * n + k] = t; } } }
    g.computeVertexNormals(); add(g, wingM);
    // tip pod, navigation light, actuator fairings
    const pod = add(new T.SphereGeometry(1, 24, 16), white, -3.05, -.25, 4.08 * s); pod.scale.set(.85, .07, .07);
    add(new T.SphereGeometry(.035, 12, 8), new T.MeshBasicMaterial({ color: s > 0 ? 0x7dffb0 : 0xff6a5c }), -2.25, -.25, 4.1 * s);
    for (const z of [1.95, 3.1]) { const f = add(new T.SphereGeometry(1, 20, 12), gun, -3.5, -.27, z * s); f.scale.set(.42, .055, .05); }

    /* ---- engine nacelle ---- */
    const n = new T.Group(); n.position.set(0, .1, 1.32 * s); G.add(n); const E = (pts, m) => { const o = turn(pts, m.clone()); o.material.side = T.DoubleSide; o.rotation.z = Math.PI / 2; o.rotation.y = 0; o.castShadow = o.receiveShadow = true; n.add(o); return o; };
    // after the turn a profile value of v sits at x = -v
    E([[.55, .3], [.5, .36], [.56, .42], [.8, .48], [1.5, .53], [2.6, .54], [3.4, .5], [3.75, .46]], white);
    E([[.55, .3], [.8, .27], [1.2, .2]], black); E([[.62, 0], [.8, .07], [1.05, .13], [1.3, .16]], steel);
    for (let i = 0; i < 18; i++) { const b = box(.02, .2, .035, gun, -1.0, 0, 0, n); b.position.set(-1.0, Math.cos(i / 18 * 6.283) * .18, Math.sin(i / 18 * 6.283) * .18); b.rotation.x = i / 18 * 6.283; }
    for (const [v, r] of [[1.0, .507], [1.9, .548], [2.75, .545], [3.35, .512]]) E([[v, r - .02], [v, r + .006], [v + .03, r + .006], [v + .03, r - .02]], gun);
    E([[2.05, .55], [2.05, .556], [2.09, .556], [2.09, .55]], gold);
    E([[3.72, .44], [3.8, .47], [4.0, .47], [4.05, .43]], dark);
    E([[4.0, .4], [4.2, .43], [4.55, .4], [4.85, .345], [4.87, .33], [4.6, .36], [4.3, .33], [4.15, .26]], gun);
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, b = box(.62, .012, .035, steel, 0, 0, 0, n); b.position.set(-4.45, Math.cos(a) * .412, Math.sin(a) * .412); b.rotation.x = a; b.rotateZ(.12); }
    for (let i = 0; i < 7; i++) box(.05, .03, .26, black, -2.3 - i * .1, .545, 0, n);
    box(1.6, .2, .3, white, -2.1, -.14, -.42 * s, n);
    rod([-1.2, .4, .34 * s], [-3.2, .39, .33 * s], .018, steel, n); rod([-1.2, .33, .41 * s], [-3.2, .32, .4 * s], .014, gold, n);
    // tail fin
    const fs = new T.Shape(); [[-2.6, 0], [-3.75, 1.35], [-4.35, 1.35], [-4.05, 0]].forEach(([x, y], i) => i ? fs.lineTo(x, y) : fs.moveTo(x, y));
    const fin = new T.Group(); fin.position.set(0, .5, .06 * s); fin.rotation.x = .36 * s; n.add(fin);
    add(new T.ExtrudeGeometry(fs, { depth: .03, bevelEnabled: true, bevelThickness: .025, bevelSize: .03, bevelSegments: 3 }), white, 0, 0, -.015, fin);
    rod([-3.72, .06, .045 * s], [-4.16, 1.3, .045 * s], .008, black, fin); rod([-2.72, .1, 0], [-3.77, 1.36, 0], .032, dark, fin); box(.5, .03, .072, gold, -3.92, 1.08, 0, fin);
    // manoeuvring thrusters
    for (const [x, y, z] of [[4.05, .06, .43], [-4.0, .16, .8]]) for (let i = 0; i < 3; i++) { const t = add(new T.CylinderGeometry(.035, .024, .06, 14), black, x - i * .1, y, z * s); t.rotation.x = Math.PI / 2; }
  }

  /* ---- data core: open bay on the spine ---- */
  const cool = new T.MeshBasicMaterial({ color: 0xbfe0ff });
  box(2.1, .1, .62, dark, -.95, top(-.95) - .01, 0); for (const z of [.33, -.33]) box(2.2, .14, .035, white, -.95, top(-.95) + .01, z);
  for (const x of [.13, -2.03]) box(.035, .14, .69, white, x, top(-.95) + .01, 0);
  for (let i = 0; i < 15; i++) { box(.045, .13, .5, i % 5 === 2 ? gold : gun, -.05 - i * .13, top(-.95) + .07, 0); if (i % 5 === 2) box(.012, .012, .42, cool, -.112 - i * .13, top(-.95) + .1, 0); }
  /* ---- communications: dish on a mast ---- */
  const cy = top(-3.05); add(new T.CylinderGeometry(.13, .18, .1, 28), gun, -3.05, cy + .03, 0); rod([-3.05, cy, 0], [-3.05, cy + .4, 0], .035, steel);
  const dish = new T.Group(); dish.position.set(-3.05, cy + .46, 0); dish.rotation.z = -.75; G.add(dish);
  const dp = []; for (let i = 0; i <= 14; i++) dp.push([Math.pow(i / 14, 2) * .15, i / 14 * .42]); const dm = turn(dp, std(0xb4b9be, .35, .4, { side: T.DoubleSide })); dm.castShadow = true; dish.add(dm);
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; rod([Math.cos(a) * .36, .11, Math.sin(a) * .36], [0, .36, 0], .009, steel, dish); } add(new T.CylinderGeometry(.035, .05, .08, 16), gold, 0, .36, 0, dish);
  rod([-3.6, top(-3.6) - .02, 0], [-3.72, top(-3.6) + .7, 0], .011, steel);
  /* ---- navigation: sensors at the nose ---- */
  rod([5.36, -.12, 0], [5.95, -.12, 0], .014, steel); add(new T.SphereGeometry(.022, 12, 8), gold, 5.95, -.12, 0);
  for (const z of [.2, 0, -.2]) { const s = add(new T.CylinderGeometry(.058, .058, .03, 24), glass, 4.5, top(4.5) - Math.abs(z) * .22 + .004, z); s.rotation.z = -.16; const r = add(new T.TorusGeometry(.06, .009, 8, 28), steel, 4.5, top(4.5) - Math.abs(z) * .22 + .018, z); r.rotation.x = Math.PI / 2; r.rotation.y = .16; }

  /* ---- engine light ---- */
  const gx = canvas(128, 128, '#000'); gx.clearRect(0, 0, 128, 128); const gg = gx.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [o, a] of [[0, 1], [.16, .75], [.36, .42], [.65, .12], [1, 0]]) gg.addColorStop(o, `rgba(${70 + a * 185 | 0},${140 + a * 115 | 0},255,${a})`); gx.fillStyle = gg; gx.fillRect(0, 0, 128, 128);
  const gt = tex(gx, 1), discs = [];
  for (const s of [1, -1]) { const d = add(new T.CircleGeometry(.31, 40), new T.MeshBasicMaterial({ map: gt, blending: T.AdditiveBlending, transparent: true, depthWrite: false }), -4.42, .1, 1.32 * s); d.rotation.y = -Math.PI / 2; d.castShadow = false; const k = add(new T.CircleGeometry(.33, 40), black, -4.38, .1, 1.32 * s); k.rotation.y = -Math.PI / 2;
    const f = new T.Sprite(new T.SpriteMaterial({ map: gt, blending: T.AdditiveBlending, transparent: true, depthWrite: false })); f.position.set(-4.95, .1, 1.32 * s); G.add(f); discs.push([d, f]); }
  /* ---- part highlight: each part is an elliptical tube along x, [centre], [half length, y radius, z radius] ---- */
  const zones = { engines: [[-2.7, .1, 1.32], [2.25, .6, .6]], nav: [[5.15, -.05, 0], [.95, .5, .6]], core: [[-.95, .72, 0], [1.13, .2, .4]], comms: [[-3.05, 1.08, 0], [.6, .56, .56]], deck: [[2.55, .56, 0], [1.5, .3, .42]] };
  const zk = Object.keys(zones), U = { zC: { value: zk.map(k => new T.Vector3(...zones[k][0])) }, zR: { value: zk.map(k => new T.Vector3(...zones[k][1])) }, zK: { value: zk.map(() => 0) }, uDark: { value: 0 } };
  const patch = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'varying vec3 vShip;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvShip = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = 'varying vec3 vShip; uniform vec3 zC[5]; uniform vec3 zR[5]; uniform float zK[5]; uniform float uDark;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
#if defined( USE_MAP ) && defined( STANDARD )
    if (uDark > .5) { // black paint: panels go near black, seams and lettering turn light, gold trim stays
      float l = dot(diffuseColor.rgb, vec3(.3, .6, .1)), hue = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
      float seam = smoothstep(.0205, .025, l) * (1. - smoothstep(.13, .24, l));
      diffuseColor.rgb = mix(vec3(.011, .012, .014) + l * .012 + seam * .15, diffuseColor.rgb, smoothstep(.14, .22, hue));
    }
#endif`).replace('#include <tonemapping_fragment>', `{
      float hit = 0., all = 0.;
      for (int i = 0; i < 5; i++) { vec3 d = vec3(vShip.xy, abs(vShip.z)) - zC[i]; float m = (1. - smoothstep(-.03, .03, abs(d.x) - zR[i].x)) * (1. - smoothstep(.95, 1.04, length(d.yz / zR[i].yz))); hit += m * zK[i]; all += zK[i]; }
      hit = min(hit, 1.); all = min(all, 1.);
      float lum = dot(gl_FragColor.rgb, vec3(.3, .6, .1));
      gl_FragColor.rgb = mix(gl_FragColor.rgb * (1. - .55 * all), gl_FragColor.rgb * .35 + vec3(1., .66, .24) * (.04 + lum * .85 + uDark * .2), hit);
    }\n#include <tonemapping_fragment>`);
  };
  G.traverse(o => { if (o.isMesh) o.material.onBeforeCompile = patch; });
  const meshes = []; G.traverse(o => { if (o.isMesh) meshes.push(o); });
  const zoneAt = p => { let b = null, bd = 1.12; for (const k of zk) { const [c, r] = zones[k]; if (Math.abs(p.x - c[0]) > r[0] + .06) continue; const d = Math.hypot((p.y - c[1]) / r[1], (Math.abs(p.z) - c[2]) / r[2]); if (d < bd) { bd = d; b = k; } } return b; };
  // black livery for the light theme
  const paint = on => { U.uDark.value = on ? 1 : 0; meshes.forEach(({ material: m }) => { if (!m.isMeshStandardMaterial || m.map) return; const c = m.userData.c0 = m.userData.c0 || m.color.clone(); m.color.copy(c); if (on && m.metalness < .9 && c.g > .4) m.color.setRGB(.017, .018, .021); }); };
  return { group: G, paint, meshes, zoneAt, light(k, f) { zk.forEach((n, i) => { U.zK.value[i] += ((n === k ? 1 : 0) - U.zK.value[i]) * f; }); }, glow(v) { for (const [d, f] of discs) { d.material.opacity = Math.min(1, .55 + v * .5); f.material.opacity = .12 + v * .4; f.scale.setScalar(.9 + v * .7); } },
    parts: { engines: [-4.3, .35, 1.6], core: [-.95, .78, 0], comms: [-3.05, 1.15, 0], deck: [2.6, .72, .1], nav: [4.75, .02, .1] } };
};
