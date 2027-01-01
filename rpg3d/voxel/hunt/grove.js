// 스킬트리 창 속: 밤의 당산나무 가지마다 건 등롱. 누르면 점수가 걸려 등이 켜지고, 불빛이 줄기에서 가지를 타고 올라온다
// 등롱이 놓이는 자리는 tree.js 의 TREE.map(칸), 점수의 셈은 life.js. 뒤의 나무는 tools 의 tree.py, 등롱은 frames.py 의 lamp 가 빚는다. 칸 하나는 화면에서 3px
import * as L from './life.js';
const { map: M, limbs: LIMB, trunk: TRUNK, side: SIDE } = TREE, LIMBS = Object.keys(LIMB), ROOTS = Object.keys(TRUNK), SIDES = Object.keys(SIDE), U = 3, big = d => d.side ? M.side[2] : d.row < 0 ? M.root[3] : M.size[d.row], TAIL = { 0: '', 2: '-l', 3: '-t' };
/* 등롱의 불빛(frames.py 의 HUE 와 같다): 번지는 빛, 가장자리, 가운데, 가장 밝은 곳 */
const HUE = { gold: ['#9a5f16', '#e8a530', '#ffd36a', '#fff3c4'], blue: ['#1f57ac', '#4c9cff', '#8fc4ff', '#e6f4ff'], red: ['#a11e28', '#ff5646', '#ff9a86', '#ffe2d8'], violet: ['#6430bc', '#a873ff', '#cda8ff', '#f3e8ff'] }, hue = d => d.side ? d.of.hue : d.row < 0 ? 'gold' : TREE.hues[d.row], some = (a, b) => a + Math.random() * (b - a);
export const nodeImg = id => { const d = L.NODES[id]; return d.side ? L.craft(id).img : d.row < 0 ? 'tr-' + id : 'sk-' + d.limb + (d.row === 1 ? '-' + d.turn : TAIL[d.row]); };
/** 점들을 지나는 매끈한 줄이 밟는 칸들 */
function steps(P) { const Q = [[2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]], ...P, [2 * P.at(-1)[0] - P.at(-2)[0], 2 * P.at(-1)[1] - P.at(-2)[1]]], out = []; for (let i = 1; i < Q.length - 2; i++) { const [a, b, c, d] = Q.slice(i - 1, i + 3), n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) * 2); for (let j = 0; j < n; j++) { const t = j / n, f = k => Math.floor(.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)), x = f(0), y = f(1), l = out.at(-1); if (!l || l[0] !== x || l[1] !== y) out.push([x, y]); } } return out; }

/** box: 창 안의 자리. g: small() 좁은 화면인지, pic(그림 이름) */
export function grove(box, g) {
  const lamps = {}, cv = document.createElement('canvas'), c = cv.getContext('2d'), still = document.createElement('canvas'), s = still.getContext('2d'); let shape = null, at = {}, routes = [], sparks = [], flies = [], pick = null, on = 0, last = 0; box.append(cv);
  for (const id in L.NODES) { const d = L.NODES[id], name = d.row < 1 ? d.of.name : '', e = document.createElement('button'); e.type = 'button'; e.className = 'nd'; e.dataset.at = 'nd:' + id; e.setAttribute('aria-label', d.row === 0 ? d.of.skill : d.of.name); e.innerHTML = `<img src="${g.pic(nodeImg(id))}" alt=""><b></b>${name ? `<em>${name}</em>` : ''}${d.row === 0 || d.side ? `<kbd data-wield="${d.limb || id}"${d.side ? ' class="num"' : ''}></kbd>` : ''}`; box.append(lamps[id] = e); }
  /* ---- 놓는 자리. 넓은 화면은 나무 한 그루, 좁은 화면은 고른 가지 하나(왼쪽에서 오른쪽으로 자란다)와 줄기 */
  function spot(id, kind) {
    const d = L.NODES[id], k = d.side ? SIDES.indexOf(id) : d.row < 0 ? ROOTS.indexOf(id) : LIMBS.indexOf(d.limb), w = big(d), mid = k - (SIDES.length - 1) / 2; if (!kind) return d.side ? [M.cx + mid * M.side[1], M.side[0], w] : d.row < 0 ? [M.cx + (k < 3 ? -M.root[0] + (k - 1) * M.root[2] : M.root[0] + (k - 4) * M.root[2]), M.root[1], w] : [M.x[k] + (d.row === 1 ? (d.turn - 1) * M.fan : 0), M.y[d.row], w];
    /* 좁은 화면: 가로로는 윗줄에 스킬, 아랫줄에 줄기 여섯. 세로로는 스킬 아래로 줄기 셋씩 */ if (d.row < 0) return kind === 'wide' ? [d.side ? 193 + mid * 36 : 133 + k * 24, d.side ? 20 : 58, w] : [59 + (d.side ? mid : k % 3 - 1) * 36, d.side ? 101 : k < 3 ? 138 : 173, w];
    return d.limb !== pick ? null : [[20, 52, 79, 103][d.row], d.row === 1 ? 14 + d.turn * 25 : 39, w];
  }
  function lay() {
    const kind = !g.small() ? '' : innerWidth > innerHeight ? 'wide' : 'tall', key = kind + (kind && pick); if (key === shape) return; shape = key; box.classList.toggle('small', !!kind); const [w, h] = !kind ? [M.w, M.h] : kind === 'wide' ? [266, 80] : [118, 192]; box.style.width = w * U + 'px'; box.style.height = h * U + 'px'; for (const q of [cv, still]) { q.width = w; q.height = h; } at = {}; flies = [];
    for (const id in lamps) { const e = lamps[id], p = spot(id, kind); e.hidden = !p; if (!p) continue; const [x, y, n] = at[id] = p; Object.assign(e.style, { left: (x - n / 2 - 1) * U + 'px', top: (y - n / 2 - 4) * U + 'px', width: (n + 2) * U + 'px', height: (n + 5) * U + 'px' }); e.dataset.w = n; }
  }
  /* ---- 불빛이 흐르는 길: 줄기에서 주력으로, 주력에서 변형 셋과 가지 패시브로, 가지 패시브에서 핵심으로 */
  function road(k) {
    const m = at[k + '.m']; if (!m) return; const [x, y, w] = m, add = (id, P, more = 1) => { const n = L.pt(id), d = L.NODES[id]; routes.push({ pts: steps(P), lit: n > 0, hue: hue(d), more: n ? more : 1 }); };
    if (shape) { const r = x + w / 2 + 1; for (let i = 0; i < 3; i++) { const [a, b, n] = at[k + '.' + i], l = a - n / 2; add(k + '.' + i, i === 1 ? [[r, y], [l, b]] : [[r, y], [r + 3, y + (i - 1) * 6], [r + 4, b - (i - 1) * 5], [l, b]]); } const [a, b, n] = at[k + '.l'], [p, , q] = at[k + '.t']; add(k + '.l', [[r, y], [a - n / 2, b]]); add(k + '.t', [[a + n / 2, b], [p - q / 2, b]]); return; }
    const side = Math.sign(x - M.cx), vine = M.vines[side ? Math.abs(x - M.cx) > 90 ? 2 : 1 : 0]; add(k + '.m', [...vine.map(([a, b]) => [M.cx + (side || 1) * a, b]), [x, y + 8]], 1 + L.pt(k + '.m') / 15); const t = y - w / 2 - 4;
    for (let i = 0; i < 3; i++) { const [a, b, n] = at[k + '.' + i], f = b + n / 2 + 1; add(k + '.' + i, i === 1 ? [[x, t], [x, f]] : [[x + (i - 1) * 3, t], [x + (a - x) * .7, t - 3], [a, f]]); } const l = at[k + '.l'], p = at[k + '.t']; add(k + '.l', [[x, t], [x, l[1] + l[2] / 2]]); add(k + '.t', [[x, l[1] - l[2] / 2 - 3], [x, p[1] + p[2] / 2]]);
  }
  const dab = (q, x, y, col, a) => { q.globalAlpha = a; q.fillStyle = col; q.fillRect(x, y, 1, 1); };
  function paint() {
    const { width: w, height: h } = still; s.globalAlpha = 1; s.clearRect(0, 0, w, h); routes = []; for (const k of LIMBS) road(k); routes.sort((a, b) => a.lit - b.lit);
    for (const r of routes) { const H = HUE[r.hue]; if (!r.lit) { for (const [x, y] of r.pts) { dab(s, x, y, '#0c0a14', .55); dab(s, x - 1, y, '#a08a72', .30); } continue; } const R = Math.round(1 + r.more), seen = new Map(); for (const [x, y] of r.pts) for (let i = -R - 2; i <= R + 2; i++) for (let j = -R - 2; j <= R + 2; j++) { const d = Math.hypot(i, j), key = (x + i) + ',' + (y + j); if (d < (seen.get(key) ?? 9)) seen.set(key, d); } for (const [key, d] of seen) { const [x, y] = key.split(',').map(Number); d < .6 ? dab(s, x, y, H[3], .95) : d < r.more + .1 ? dab(s, x, y, H[2], .85) : d < r.more + 1.1 ? dab(s, x, y, H[1], .5) : d < r.more + 2.3 && dab(s, x, y, H[0], .30); } }
    for (const id in at) { if (!L.pt(id)) continue; const [x, y, n] = at[id], H = HUE[hue(L.NODES[id])], full = L.pt(id) >= L.NODES[id].max, R = full ? 9 : 7; for (let i = Math.floor(x - n / 2 - R); i < x + n / 2 + R; i++) for (let j = Math.floor(y - n / 2 - R - 2); j < y + n / 2 + R; j++) { const d = Math.hypot(Math.max(0, Math.abs(i + .5 - x) - n / 2 + 1), Math.max(0, Math.abs(j + .5 - y + 1) - n / 2)); if (d < R) dab(s, i, j, H[d < 2.2 ? 1 : 0], [.50, .34, .20, .10][Math.min(3, Math.floor(d / R * 4))] * (full ? 1.15 : 1)); } }
    s.globalAlpha = 1;
  }
  /* ---- 한 순간: 흐르는 빛, 튀는 불티, 나무 둘레를 떠도는 도깨비불(되찾은 것마다 둘씩) */
  function step(t) {
    if (t - last < 40) return; const dt = Math.min(.1, (t - last) / 1000), w = cv.width, h = cv.height; last = t; c.globalAlpha = 1; c.clearRect(0, 0, w, h); c.drawImage(still, 0, 0);
    for (const r of routes) { if (!r.lit) continue; const H = HUE[r.hue], n = r.pts.length, gap = 34; for (let i = 0; i < n; i++) { const k = ((i - t * .026) % gap + gap) % gap; if (k > 7) continue; const [x, y] = r.pts[i], a = k / 7; dab(c, x, y, '#ffffff', .25 + .7 * a); if (k > 3) { dab(c, x - 1, y, H[3], .6 * a); dab(c, x + 1, y, H[3], .6 * a); } } }
    const own = L.owned(); if (!shape && own.length && flies.length !== own.length * 2) flies = own.flatMap(k => [0, 1].map(() => ({ k, x: some(12, w - 12), y: some(30, h - 30), a: some(0, 6.28), v: some(4, 8), p: some(0, 6.28) })));
    for (const f of flies) { f.a += some(-1, 1) * dt * 3.4; f.x += Math.cos(f.a) * f.v * dt; f.y += Math.sin(f.a) * f.v * dt * .7; if (f.x < 6 || f.x > w - 6) f.a = Math.PI - f.a; if (f.y < 8 || f.y > h - 20) f.a = -f.a; f.x = Math.max(6, Math.min(w - 6, f.x)); f.y = Math.max(8, Math.min(h - 20, f.y)); const col = FLAMES[f.k].ink, x = Math.floor(f.x), y = Math.floor(f.y), b = .55 + .45 * Math.sin(t * .003 + f.p); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const d = Math.hypot(i, j); d < .5 ? dab(c, x, y, '#ffffff', .95 * b) : d < 1.1 ? dab(c, x + i, y + j, col, .8 * b) : d < 2.3 && dab(c, x + i, y + j, col, .25 * b); } }
    sparks = sparks.filter(q => (q.t += dt) < q.long); for (const q of sparks) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 46 * dt; q.vx *= 1 - 2.2 * dt; const a = 1 - q.t / q.long; dab(c, Math.round(q.x), Math.round(q.y), q.col, a); q.big && dab(c, Math.round(q.x) + 1, Math.round(q.y), q.col, a * .7); } c.globalAlpha = 1;
  }
  const beat = t => { if (!on) return; step(t); on = requestAnimationFrame(beat); };
  return {
    el: box, get pick() { return pick; }, set pick(k) { pick = k; },
    /** 창이 열려 있는 동안에만 불빛이 움직인다 */
    run(go) { if (!go) { cancelAnimationFrame(on); on = 0; } else if (!on) on = requestAnimationFrame(beat); },
    /** 바뀐 점수대로 다시 켠다 */
    draw() {
      pick ||= L.main() || LIMBS[0]; lay(); const main = L.main(), left = L.left(), belt = L.belt();
      for (const id in lamps) { const e = lamps[id], d = L.NODES[id], n = L.pt(id), why = L.bar(id), lock = why && /^(rank|need|sum)$/.test(why.why), cls = `nd r${d.side ? 's' : d.row < 0 ? 'x' : d.row} ${n ? 'on' : lock ? 'shut' : left ? 'can' : 'off'}${n >= d.max ? ' full' : ''}`; if (e.kind !== cls) e.className = e.kind = cls; e.dataset.lamp = `${big(d)}-${n ? hue(d) : 'off'}`; const up = n ? L.boost(id) : 0, text = !n && why?.why === 'rank' ? 'Lv ' + why.n : n + up + '/' + d.max; e.classList.toggle('up', up > 0); if (e.children[1].textContent !== text) e.children[1].textContent = text; if (d.row === 0) { const q = e.lastElementChild; q.hidden = !n; q.classList.toggle('now', main === d.limb); } else if (d.side) { if (d.of.forms) { const im = e.firstChild, src = g.pic(nodeImg(id)); if (im.getAttribute('src') !== src) im.setAttribute('src', src); } const q = e.lastElementChild, i = belt.indexOf(id); q.hidden = i < 0; q.textContent = 'QER'[i]; } }
      paint();
    },
    /** 마디 id 에서 불티가 튄다 */
    spark(id, n = 16) { const p = at[id]; if (!p) return; const H = HUE[hue(L.NODES[id])]; for (let i = 0; i < n; i++) { const a = some(0, 6.28), v = some(16, 46); sparks.push({ x: p[0] + Math.cos(a) * p[2] * .45, y: p[1] + Math.sin(a) * p[2] * .45, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 14, t: 0, long: some(.35, .8), col: H[1 + Math.floor(Math.random() * 3)], big: Math.random() < .5 }); } },
  };
}
