// A small live comparison of four search algorithms on a random road map.
function routeDemo(root, still) {
  root.innerHTML = '<canvas role="img"></canvas><div class="algos" role="group" aria-label="Search algorithm"></div><p class="hint">Pick an algorithm to watch it search, or click the map to move the goal. <button class="tx" type="button">New map</button></p>';
  const cv = root.querySelector('canvas'), c = cv.getContext('2d'), bar = root.querySelector('.algos'), H = 300;
  const RULES = { 'A*': (g, h) => g + h, 'Uniform cost': g => g, 'Greedy': (g, h) => h, 'Breadth-first': (g, h, d) => d };
  let W, N, E, S, G, runs, pick = 'A*', raf = 0, at = [0, 0];
  const dist = (a, b) => Math.hypot(N[a].x - N[b].x, N[a].y - N[b].y);

  function build() {
    W = Math.max(260, root.clientWidth); N = []; E = [];
    for (let i = 0; i < 9000 && N.length < W * H / 720; i++) {
      const p = { x: 12 + Math.random() * (W - 24), y: 12 + Math.random() * (H - 24), to: [] };
      if (N.every(q => Math.hypot(p.x - q.x, p.y - q.y) > 19)) N.push(p);
    }
    N.forEach((p, i) => N.map((_, j) => j).filter(j => j !== i).sort((a, b) => dist(i, a) - dist(i, b)).slice(0, 4).forEach(j => {
      if (p.to.some(r => r.j === j)) return;
      const shut = Math.random() < .1, w = dist(i, j) * (1 + Math.random() * .8); // traffic only ever adds cost
      E.push([i, j, shut]); if (!shut) { p.to.push({ j, w }); N[j].to.push({ j: i, w }); }
    }));
    const near = (x, y) => N.reduce((b, p, i) => Math.hypot(p.x - x, p.y - y) < Math.hypot(N[b].x - x, N[b].y - y) ? i : b, 0);
    S = near(W * .3, H * .6); G = near(W * .88, H * .2);
    if (!solve()) build();
  }
  function search(rule) {
    const open = [{ i: S, g: 0, d: 0, h: dist(S, G), from: -1 }], best = { [S]: 0 }, from = {}, seen = [], done = new Set();
    while (open.length) {
      let k = 0; for (let i = 1; i < open.length; i++) { const f = rule(open[i].g, open[i].h, open[i].d) - rule(open[k].g, open[k].h, open[k].d); if (f < 0) k = i; }
      const n = open.splice(k, 1)[0]; if (done.has(n.i)) continue;
      done.add(n.i); seen.push(n.i); from[n.i] = n.from;
      if (n.i === G) { const path = []; for (let i = G; i >= 0; i = from[i]) path.unshift(i); return { seen, path, cost: n.g }; }
      for (const r of N[n.i].to) if (!done.has(r.j)) open.push({ i: r.j, g: n.g + r.w, d: n.d + 1, h: dist(r.j, G), from: n.i });
    }
    return null;
  }
  function solve() {
    const out = {}; for (const k in RULES) if (!(out[k] = search(RULES[k]))) return false;
    runs = out; const top = Math.max(...Object.values(runs).map(r => r.seen.length)), low = runs['A*'].cost;
    bar.innerHTML = Object.keys(RULES).map(k => { const r = runs[k], x = Math.round((r.cost / low - 1) * 100); return `<button type="button" data-k="${k}" aria-pressed="${k === pick}"><b>${k}</b><i><u style="width:${r.seen.length / top * 100}%"></u></i><span>${r.seen.length} explored</span><span>${x ? '+' + x + '% cost' : 'best route'}</span></button>`; }).join('');
    return true;
  }
  function draw(n, p) {
    const r = runs[pick], st = getComputedStyle(root), V = k => st.getPropertyValue(k).trim(); at = [n, p]; c.setTransform(cv.width / W, 0, 0, cv.width / W, 0, 0); c.clearRect(0, 0, W, H); c.lineCap = c.lineJoin = 'round';
    c.lineWidth = 1; c.strokeStyle = V('--line2'); c.beginPath(); for (const [a, b, shut] of E) if (!shut) { c.moveTo(N[a].x, N[a].y); c.lineTo(N[b].x, N[b].y); } c.stroke();
    c.fillStyle = V('--dot'); N.forEach(q => { c.beginPath(); c.arc(q.x, q.y, 1.8, 0, 7); c.fill(); });
    r.seen.slice(0, n).forEach((i, k) => { c.fillStyle = k > n - 7 && n < r.seen.length ? V('--new') : V('--seen'); c.beginPath(); c.arc(N[i].x, N[i].y, 3.4, 0, 7); c.fill(); });
    if (p > 0) { c.strokeStyle = V('--gold'); c.lineWidth = 3; c.beginPath(); const L = (r.path.length - 1) * p; r.path.forEach((i, k) => { if (k <= L) c.lineTo(N[i].x, N[i].y); else if (k - 1 < L) { const a = N[r.path[k - 1]], f = L - k + 1; c.lineTo(a.x + (N[i].x - a.x) * f, a.y + (N[i].y - a.y) * f); } }); c.stroke(); }
    for (const [i, t] of [[S, 'Start'], [G, 'Goal']]) { const q = N[i], up = q.y > 30; c.fillStyle = V('--gold'); c.beginPath(); c.arc(q.x, q.y, 6, 0, 7); c.fill(); c.font = '600 13px Sora, sans-serif'; c.textAlign = q.x > W - 40 ? 'right' : 'center'; c.lineWidth = 5; c.strokeStyle = V('--bg'); c.strokeText(t, q.x, q.y + (up ? -13 : 23)); c.fillStyle = V('--ink'); c.fillText(t, q.x, q.y + (up ? -13 : 23)); }
  }
  function play() {
    cancelAnimationFrame(raf); const r = runs[pick], n = r.seen.length; let t0;
    [...bar.children].forEach(b => b.setAttribute('aria-pressed', b.dataset.k === pick));
    cv.setAttribute('aria-label', `Road map. ${pick} explored ${n} intersections to reach the goal.`);
    if (still) return draw(n, 1);
    const step = t => { t0 = t0 || t; const s = (t - t0) / 1000, k = s * 75; draw(Math.min(n, Math.ceil(k)), Math.min(1, Math.max(0, (k - n) / 55))); if (k < n + 55) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  }
  function fit() { const d = Math.min(devicePixelRatio || 1, 2); cv.width = W * d; cv.height = H * d; cv.style.aspectRatio = W + '/' + H; }
  bar.onclick = e => { const b = e.target.closest('button'); if (b) { pick = b.dataset.k; play(); } };
  root.querySelector('.tx').onclick = () => { build(); fit(); play(); };
  cv.onclick = e => {
    const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) * W / b.width, y = (e.clientY - b.top) * H / b.height, old = G;
    for (const i of N.map((_, i) => i).sort((p, q) => Math.hypot(N[p].x - x, N[p].y - y) - Math.hypot(N[q].x - x, N[q].y - y)).slice(0, 12)) { if (i === S) continue; G = i; if (solve()) return play(); }
    G = old; solve();
  };
  build(); fit(); return { play, redraw: () => draw(...at) };
}
