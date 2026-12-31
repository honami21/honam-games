'use strict';
/* 몰이사냥 시험: 지금 게임(rpg/game.js, rpg/data.js)의 규칙과 수를 새 도트 그림 위로 옮겨, 도깨비 수십 마리가 한꺼번에 덤빌 때를 본다.
   규칙은 칸으로만 셈하고(한 칸에 한 명), 그림은 한 칸을 가로 48점, 세로 40점으로 놓는다. top_down.py 의 World 와 Draw 위에 얹는다. */
const Game = (() => {
  const G = { events: [], part: 1 }, page = document.body, DT = 1 / 60, rnd = World.rnd, some = (a, b) => a + rnd() * (b - a), whole = (a, b) => a + Math.floor(rnd() * (b - a + 1)), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const mix = (a, b, k) => typeof a === 'number' ? a + (b - a) * k : a.map((v, i) => mix(v, b[i], k));

  /* ---- 지금 게임의 수: 레벨 20 검사와 허수아비 논밭의 허수아비 */
  const [CW, CH] = [48, 40];
  const ME = { step: .36 / 1.2, gap: .6 / 1.2, wind: .1, dmg: [18, 22], crit: .07, hp: 226, regen: 6, potion: 40, potions: 20, down: 156, safe: 180 }, FOE = { hp: 55, step: .5 * 1.35, every: 1.3, dmg: [4, 7], see: 4, lose: 12, hits: .6 };
  const COURAGE = { max: 100, hit: 5, crit: 10, hurt: 3, decay: 3 };
  const SKILLS = [{ k: 'q', name: '힘껏 베기', cost: 20, cd: 3, mult: 2 }, { k: 'w', name: '돌려 베기', cost: 40, cd: 5, mult: 1.2, area: 2 }, { k: 'e', name: '기합', cost: 10, cd: 30, rush: 15 }, { k: 'r', name: '용기 폭발', cost: 80, cd: 20, mult: 4 }];

  /* ---- 동작: 그림 한 장이 보이는 시간(1/60초), 맞는 순간의 그림, 그때 몸이 나가는 점 */
  const CUT = { ticks: [2, 3, 1, 3, 8, 7], hit: 3, lunge: [-1, -3, 3, 9, 9, 3] }, SWING = { ticks: [5, 6, 3, 9, 7], hit: 2, lunge: [-2, -4, 3, 6, 2] }, HURT = { ticks: [6, 5] }, FALL = { ticks: [7, 8, 8, 10, 14] };
  /* 스킬마다 제 몸짓이 있다: 힘껏 베기와 돌려 베기는 heavy, 용기 폭발은 smash(뛰어올라 내리꽂는다), 기합은 shout(정면만 그렸으므로 앞을 보고 외친다) */
  const HEAVY = { ticks: [4, 5, 1, 3, 9, 8], hit: 3, lunge: [-2, -4, 6, 13, 13, 5] }, SMASH = { ticks: [5, 5, 6, 2, 12, 9], hit: 3, lunge: [-3, 2, 9, 15, 15, 6], leap: 27 }, SHOUT = { ticks: [5, 7, 3, 6, 10, 6], hit: 3, lunge: [0, 0, 0, 0, 0, 0] };
  const MOVE = { cut: CUT, heavy: HEAVY, smash: SMASH, shout: SHOUT }, DRAWN = { cut: 'herocut', heavy: 'heroheavy', smash: 'herosmash', shout: 'heroshout' };
  const SIDE = ['side', 'front_side', 'front', 'front_side', 'side', 'back_side', 'back', 'back_side'], LEFT = [0, 0, 0, 1, 1, 1, 0, 0], STRIDE = { hero: 8, goblin: 5 };

  const TONES = [null, [.62, .78, .52, .13], [.42, .52, .82, .13], null, [.86, .70, .58, .11], [.30, .40, .48, .15]];
  let first = true, W, H, wall, occ, flow, queue, me, foes = [], all = [], number = 0, tick = 0, freeze = 0, want = 50, foot = [0, 0], eye = null, cam = null, drew = false;
  let target = null, later = [], goal = null, goalAt = null, goalKey = '', tries = 0, plan = 0, press = null, courage = 100, calm = 9, cool = {}, rush = 0, gap = 0, dash = 0, dashWait = 0, sore = 0, hp = ME.hp, potions = ME.potions, rest = 0;
  let pain = 0, painAt = 0, marks = [], stars = [], notes = [], wisps = [], fx = [], loud = {}, night = 0, nightTo = 0, day = {}, dark = {}, fires = [];
  const at = (x, y) => y * W + x, inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H, cheb = (ax, ay, bx, by) => Math.max(Math.abs(ax - bx), Math.abs(ay - by)), blocked = (x, y) => !inside(x, y) || wall[at(x, y)] === 1, X = u => u.px * CW + (u.aside ? u.aside[0] : 0), Y = u => u.py * CH + (u.aside ? u.aside[1] : 0), apart = (a, b) => cheb(a.x, a.y, b.x, b.y);

  /* ---- 소리는 모두 코드로. 한꺼번에 여럿이 맞아도 같은 소리는 잠깐에 한 번만 */
  const Ear = (() => {
    let ctx = null, out, noise, on = true;
    function wake() { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } out = ctx.createGain(); out.gain.value = .5; const press = ctx.createDynamicsCompressor(); out.connect(press).connect(ctx.destination); noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ctx.state === 'suspended') ctx.resume(); }
    function hiss(type, from, to, long, loud, q = 1, late = 0, side = 0) { const t = ctx.currentTime + late, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + long * .22); g.gain.exponentialRampToValueAtTime(.0001, t + long); p.pan.value = side; s.connect(f).connect(g).connect(p).connect(out); s.start(t, Math.random() * .8); s.stop(t + long + .02); }
    function tone(type, from, to, long, loud, late = 0, side = 0) { const t = ctx.currentTime + late, o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(.0001, t + long); p.pan.value = side; o.connect(g).connect(p).connect(out); o.start(t); o.stop(t + long + .02); }
    const PLAY = {
      grass: s => { hiss('bandpass', 2600, 1500, .07, .09, .8, 0, s); hiss('lowpass', 260, 120, .06, .14, 1, 0, s); }, earth: s => { hiss('lowpass', 420, 150, .065, .22, 1, 0, s); hiss('bandpass', 1500, 900, .035, .04, 1, 0, s); }, stone: s => hiss('bandpass', 1900, 900, .05, .14, 1.4, 0, s),
      cut: s => { hiss('bandpass', 700, 3600, .15, .36, 1.1, 0, s); hiss('highpass', 3200, 6000, .1, .06, 1, .04, s); }, hit: s => { hiss('lowpass', 1500, 180, .12, .5, 1, 0, s); tone('triangle', 190, 62, .13, .34, 0, s); }, many: () => { hiss('lowpass', 2200, 160, .2, .8); tone('triangle', 170, 48, .22, .5); hiss('lowpass', 1300, 140, .16, .5, 1, .05); }, thud: s => { tone('sine', 120, 50, .13, .3, 0, s); hiss('lowpass', 700, 140, .09, .22, 1, 0, s); },
      whirl: () => { for (let i = 0; i < 3; i++) hiss('bandpass', 500, 3000, .17, .4, 1, i * .085, i % 2 ? .4 : -.4); }, heavy: s => { hiss('bandpass', 420, 2600, .24, .6, .9, 0, s); tone('sawtooth', 210, 70, .16, .12, .04, s); }, shout: () => { [196, 294, 392].forEach((f, i) => tone('sawtooth', f, f * 1.5, .4, .07, i * .05)); hiss('bandpass', 600, 2600, .5, .22, .7); }, burst: () => { tone('sine', 220, 32, .7, .8, .1); hiss('lowpass', 4200, 120, .7, .8, 1, .1); tone('triangle', 1320, 2640, .3, .08); }, dash: s => hiss('bandpass', 900, 300, .13, .14, .8, 0, s),
      fire: s => { tone('sine', 520, 1240, .3, .07, 0, s); hiss('bandpass', 900, 2600, .34, .05, .7, 0, s); }, soul: () => tone('sine', 760, 1140, .16, .035), drink: () => { tone('sine', 400, 900, .25, .22); hiss('bandpass', 1500, 3000, .2, .1, 3); }, fall: () => { [392, 330, 262, 196].forEach((f, i) => tone('triangle', f, f * .97, .34, .13, i * .15)); hiss('lowpass', 500, 120, .3, .4, 1, .3); }, wake: () => [262, 392, 523].forEach((f, i) => tone('triangle', f, f * 1.01, .4, .1, i * .08)), no: () => tone('triangle', 200, 170, .12, .12), call: () => { tone('square', 330, 330, .16, .05); tone('square', 440, 440, .3, .05, .17); }, light: () => [392, 523, 659].forEach((f, i) => tone('triangle', f, f * 1.004, .55, .09, i * .09)), dark: () => [330, 262, 196].forEach((f, i) => tone('triangle', f, f * .996, .6, .09, i * .1)), tick: () => tone('triangle', 660, 640, .05, .08),
    }, REST = { hit: 3, thud: 7, fire: 6, soul: 5, cut: 3 };
    function play(name, x = null) { if (!ctx || !on || ctx.state !== 'running' || tick - (loud[name] ?? -99) < (REST[name] || 1)) return; loud[name] = tick; PLAY[name]?.(x === null || !cam ? 0 : clamp((x - cam.x) / 320, -.7, .7)); }
    return { wake, play, get on() { return on; }, set on(v) { on = v; } };
  })();

  /* ---- 칸. 나무 밑동과 바위에 걸리는 칸, 걸어서 닿지 못하는 칸은 막힌 칸이다 */
  function grid() {
    const [w, h] = World.map.size; W = Math.floor(w / CW); H = Math.floor(h / CH); wall = new Uint8Array(W * H); occ = new Int32Array(W * H); flow = new Int16Array(W * H); queue = new Int32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = (x + .5) * CW, b = (y + .5) * CH; if (![[0, 0], [-13, 0], [13, 0], [0, -9], [0, 9]].every(([i, j]) => World.stand(a + i, b + j))) wall[at(x, y)] = 1; }
    spread(Math.floor(World.map.start[0] / CW), Math.floor(World.map.start[1] / CH)); for (let i = 0; i < wall.length; i++) if (flow[i] < 0) wall[i] = 1;
  }
  /* 모든 도깨비가 함께 보는 지도: 주인공까지 몇 칸인지 */
  function spread(x, y) {
    flow.fill(-1); let a = 0, b = 0; queue[b++] = at(x, y); flow[at(x, y)] = 0;
    while (a < b) { const i = queue[a++], cx = i % W, cy = (i - cx) / W, d = flow[i] + 1; for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const nx = cx + k, ny = cy + j; if ((!j && !k) || blocked(nx, ny) || flow[at(nx, ny)] >= 0 || (j && k && (blocked(nx, cy) || blocked(cx, ny)))) continue; flow[at(nx, ny)] = d; queue[b++] = at(nx, ny); } }
  }
  function unit(more) { const u = { id: ++number, x: 0, y: 0, face: 2, gone: 0, going: false, rest: rnd() * 60 | 0, line: null, step: null, ...more }; u.px = u.x + .5; u.py = u.y + .5; u.ox = u.px; u.oy = u.py; occ[at(u.x, u.y)] = u.id; return u; }
  function turn(u, dx, dy, now) { if (!dx && !dy) return; const a = Math.atan2(dy, dx) / (Math.PI / 4), to = Math.round(a) & 7; if (to === u.face) return; let off = Math.abs(a - u.face) % 8; if (off > 4) off = 8 - off; if (now || off > .68) u.face = to; }

  /* ---- 주인공의 길: 지금 게임의 findPath, losClear, planGlide */
  const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  function findPath(u, tx, ty, near) {
    const ok = near ? (x, y) => near(x, y) && !(x === tx && y === ty) : (x, y) => x === tx && y === ty; if (ok(u.x, u.y)) return [];
    const begin = at(u.x, u.y), cost = new Map([[begin, 0]]), from = new Map(), done = new Set(), open = [[0, begin]]; let best = begin, least = 1e9;
    while (open.length) {
      let m = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i; const c = open[m][1]; open[m] = open[open.length - 1]; open.pop(); if (done.has(c)) continue; done.add(c); const cx = c % W, cy = (c - cx) / W; if (ok(cx, cy)) { best = c; break; } const h = cheb(cx, cy, tx, ty); if (h < least) { least = h; best = c; }
      for (const [dx, dy] of WAYS) { const nx = cx + dx, ny = cy + dy; if (blocked(nx, ny) || (dx && dy && (blocked(nx, cy) || blocked(cx, ny)))) continue; const o = occ[at(nx, ny)]; if (o && o !== u.id && cheb(nx, ny, u.x, u.y) <= 2 && !(nx === tx && ny === ty && !near)) continue; const i = at(nx, ny), g = cost.get(c) + (dx && dy ? 1.42 : 1) + (o && o !== u.id ? 3 : 0); if (g < (cost.get(i) ?? 1e9)) { cost.set(i, g); from.set(i, c); open.push([g + cheb(nx, ny, tx, ty) * 1.01, i]); } }
    }
    if (best === begin) return null; const way = []; for (let c = best; c !== begin; c = from.get(c)) way.push([c % W, Math.floor(c / W)]); return way.reverse();
  }
  function clear(u, ax, ay, bx, by) {
    const L = Math.hypot(bx - ax, by - ay); if (L < .02) return true; const n = Math.ceil(L / .34), ox = -(by - ay) / L, oy = (bx - ax) / L;
    for (let i = 1; i <= n; i++) for (const o of [-.26, 0, .26]) { const cx = Math.floor(ax + (bx - ax) * i / n + ox * o), cy = Math.floor(ay + (by - ay) * i / n + oy * o); if (blocked(cx, cy)) return false; const c = occ[at(cx, cy)]; if (c && c !== u.id && cheb(cx, cy, u.x, u.y) <= 3) return false; } return true;
  }
  function head(u, tx, ty, near, point) {
    const end = point || [tx + .5, ty + .5]; if (!near && clear(u, u.px, u.py, ...end)) { u.line = [end]; return true; }
    const way = findPath(u, tx, ty, near); if (!way || !way.length) { u.line = null; return false; } const pts = way.map(([x, y]) => [x + .5, y + .5]); if (!near && point) { const [lx, ly] = way[way.length - 1]; if (lx === tx && ly === ty) pts[pts.length - 1] = point; }
    const out = []; let cx = u.px, cy = u.py, i = 0; if (!clear(u, cx, cy, ...pts[0])) { cx = u.x + .5; cy = u.y + .5; out.push([cx, cy]); }
    while (i < pts.length) { let j = Math.min(pts.length - 1, i + 30); while (j > i && !clear(u, cx, cy, ...pts[j])) j--; out.push(pts[j]); [cx, cy] = pts[j]; i = j + 1; } u.line = out; return true;
  }
  /* 곧은 줄을 따라 미끄러지듯 걷는다. 남의 칸에는 못 들어가되, 대쉬로 뚫을 때는 지나간다 */
  function glide(u, pace) {
    const through = u === me && me.pass && me.line === me.pass; if (u === me && me.kept != null && !through) { if (me.kept !== at(me.x, me.y) && occ[me.kept] === me.id) occ[me.kept] = 0; me.kept = null; me.pass = null; if (Math.floor(me.px) !== me.x || Math.floor(me.py) !== me.y) { me.px = me.x + .5; me.py = me.y + .5; } }
    if (!u.line || !u.line.length) { u.going = false; return; } let left = pace * DT;
    while (left > 0 && u.line && u.line.length) {
      const [tx, ty] = u.line[0], dx = tx - u.px, dy = ty - u.py, d = Math.hypot(dx, dy); if (d < .008) { u.line.shift(); continue; } const s = Math.min(d, left), nx = u.px + dx / d * s, ny = u.py + dy / d * s, cx = Math.floor(nx), cy = Math.floor(ny);
      if (cx !== u.x || cy !== u.y) {
        const c = inside(cx, cy) ? occ[at(cx, cy)] : 1, ok = !blocked(cx, cy) && !(c && c !== u.id);
        if (!ok && through && !blocked(cx, cy)) { walk(u, nx, ny, s); left -= s; if (s >= d) u.line.shift(); continue; }
        if (!ok) { if (Math.floor(u.px) !== u.x || Math.floor(u.py) !== u.y) { u.px = clamp(u.px, u.x + .04, u.x + .96); u.py = clamp(u.py, u.y + .04, u.y + .96); } u.line = null; if (u === me) plan = .04; else u.plan = 0; break; }
        occ[at(u.x, u.y)] = 0; occ[at(cx, cy)] = u.id; u.x = cx; u.y = cy;
      }
      walk(u, nx, ny, s); left -= s; if (s >= d) u.line.shift();
    }
    u.going = !!(u.line && u.line.length);
  }
  function walk(u, nx, ny, s) { turn(u, nx - u.px, ny - u.py); u.gone += Math.hypot((nx - u.px) * CW, (ny - u.py) * CH * 1.2); u.px = nx; u.py = ny; }

  /* ---- 도깨비 */
  function free(far) { for (let n = 0; n < 400; n++) { const x = whole(1, W - 2), y = whole(3, H - 2); if (!blocked(x, y) && !occ[at(x, y)] && cheb(x, y, me.x, me.y) >= far && [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => blocked(x + a, y + b)).length < 2) return [x, y]; } return null; }
  function appear(f, far = 7) { const c = free(far); if (!c) { f.state = 'gone'; f.t = 0; f.back = 1; return; } Object.assign(f, { x: c[0], y: c[1], px: c[0] + .5, py: c[1] + .5, ox: c[0] + .5, oy: c[1] + .5, home: c, hp: FOE.hp, state: 'rise', t: 0, angry: false, called: false, line: null, step: null, going: false, plan: 0, wait: some(.2, 1), idle: some(0, 3), flash: 0, push: 0, show: 0, face: whole(0, 7) }); occ[at(...c)] = f.id; }
  function foe() { const n = ++number, f = { id: n, foe: true, gone: 0, rest: rnd() * 60 | 0, lit: 96 + n % 30, aside: [some(-10, 10), some(-8, 8)], tone: TONES[n % TONES.length] }; appear(f, first ? 6 : 3); return f; }
  function many(n) {
    want = n; while (foes.length > n) { const f = foes.pop(); if (f.state !== 'gone' && f.state !== 'fall') occ[at(f.x, f.y)] = 0; if (f.step) occ[at(f.x, f.y)] = 0; if (target === f) target = null; later = later.filter(q => q !== f); } while (foes.length < n) foes.push(foe()); all = [me, ...foes];
  }
  const alive = f => f && f.state !== 'gone' && f.state !== 'fall' && f.state !== 'rise', shown = f => f.state !== 'gone';
  /* 다음 칸으로: 주인공에게 가까워지는 빈칸, 없으면 옆으로 비켜 빈틈이 있는 쪽으로. 그 칸을 미리 맡아 두므로 서로 겹치지 않는다 */
  function forward(f) {
    const here = flow[at(f.x, f.y)]; if (here < 0) return false; let best = null, least = 1e9;
    for (const [dx, dy] of WAYS) {
      const nx = f.x + dx, ny = f.y + dy; if (blocked(nx, ny) || occ[at(nx, ny)] || (dx && dy && (blocked(nx, f.y) || blocked(f.x, ny)))) continue; const d = flow[at(nx, ny)]; if (d < 1 || d > here) continue;
      let worth = d * 4 + Math.hypot(nx + .5 - me.px, ny + .5 - me.py) * .5 + rnd() * .3; if (d === here) { if (here < 2 || !WAYS.some(([a, b]) => { const x = nx + a, y = ny + b; return !blocked(x, y) && !occ[at(x, y)] && flow[at(x, y)] < here && flow[at(x, y)] > 0; })) continue; worth += 2; } if (worth < least) { least = worth; best = [nx, ny, dx && dy ? 1.3 : 1]; }
    }
    if (!best) return false; occ[at(f.x, f.y)] = 0; f.x = best[0]; f.y = best[1]; occ[at(f.x, f.y)] = f.id; f.step = { x: f.px, y: f.py, t: 0, long: FOE.step * best[2] * Math.max(.6, Math.hypot(f.x + .5 - f.px, f.y + .5 - f.py) / (best[2] > 1 ? 1.414 : 1)) }; f.line = null; return true;
  }
  function away(f) {
    const here = cheb(f.x, f.y, me.x, me.y); let best = null, most = -1e9; for (const [dx, dy] of WAYS) { const nx = f.x + dx, ny = f.y + dy; if (blocked(nx, ny) || occ[at(nx, ny)] || cheb(nx, ny, me.x, me.y) <= here || (dx && dy && (blocked(nx, f.y) || blocked(f.x, ny)))) continue; const worth = Math.hypot(nx - me.x, ny - me.y) + rnd() * .5; if (worth > most) { most = worth; best = [nx, ny, dx && dy ? 1.3 : 1]; } }
    if (!best) return false; occ[at(f.x, f.y)] = 0; f.x = best[0]; f.y = best[1]; occ[at(f.x, f.y)] = f.id; f.step = { x: f.px, y: f.py, t: 0, long: FOE.step * .8 * best[2] }; f.line = null; return true;
  }
  function stepFoe(f) {
    f.t++; f.rest++; if (f.boast) f.boast--; if (f.flash) f.flash--; if (f.show) f.show--; f.push *= .82; f.wait -= DT; f.plan -= DT;
    if (f.state === 'gone') { if (f.t > f.back) { f.t = 0; appear(f); } return; } if (f.state === 'rise') { if (f.t > 34) { f.state = 'idle'; f.t = 0; } return; } if (f.state === 'fall') { if (f.t % 5 === 0) burst(f, 1); if (f.t >= 33) { f.state = 'gone'; f.t = 0; f.back = some(5, 9) * 60; wisps.push({ x: X(f), y: Y(f), z: 34, t: 0, vx: some(-.6, .6), vy: some(-.4, .4) }); } return; }
    if (f.step) { const q = f.step, k = Math.min(1, (q.t += DT) / q.long); walk(f, q.x + (f.x + .5 - q.x) * k, q.y + (f.y + .5 - q.y) * k, 0); f.going = true; if (k < 1) return; f.step = null; f.going = false; }
    const d = apart(f, me); if (!f.angry && d <= FOE.see && !me.down && !me.safe) f.angry = true; if (d <= FOE.see) f.called = false; if (f.angry && d > FOE.lose && !f.called) { f.angry = false; f.line = null; }
    if (f.state === 'swing') { if (f.t === SWING.at) { if (d <= 2 && rnd() < FOE.hits) hurt(whole(...FOE.dmg)); else Ear.play('grass', X(f)); } if (f.t < SWING.long) return; f.state = 'idle'; f.t = 0; }
    if (f.back2 && me.down) { f.wait = whole(1, 2); if (away(f)) { f.back2--; return; } f.back2 = 0; } if (!f.angry) {
      if (me.down && d <= 4) { turn(f, me.px - f.px, me.py - f.py); if (!f.boast && rnd() < .03) f.boast = whole(44, 80); f.going = false; f.line = null; return; }
      if (f.line) { glide(f, 1 / FOE.step); return; } f.going = false; if ((f.idle -= DT) > 0) return; f.idle = some(1.5, 5); const lost = apart(f, { x: f.home[0], y: f.home[1] }) > 5, a = rnd() * 6.283, r = some(1, 3.5), tx = lost ? f.home[0] + .5 : f.px + Math.cos(a) * r, ty = lost ? f.home[1] + .5 : f.py + Math.sin(a) * r;
      if ((lost || cheb(Math.floor(tx), Math.floor(ty), ...f.home) <= 5) && clear(f, f.px, f.py, tx, ty)) f.line = [[tx, ty]]; return;
    }
    if (d <= 1) {
      if (Math.hypot(f.x + .5 - f.px, f.y + .5 - f.py) > .03) { f.line = [[f.x + .5, f.y + .5]]; glide(f, 1 / FOE.step); return; } f.line = null; f.going = false; turn(f, me.px - f.px, me.py - f.py); if (f.wait <= 0) { f.wait = FOE.every; f.state = 'swing'; f.t = 0; turn(f, me.px - f.px, me.py - f.py, true); } return;
    }
    if (d > 3 && (f.plan <= 0 || !f.line)) { f.plan = some(.35, .55); f.line = clear(f, f.px, f.py, me.px, me.py) ? [[me.px, me.py]] : null; } if (d > 3 && f.line) { glide(f, 1 / FOE.step); return; }
    f.line = null; if (f.rest < (f.hold || 0) || !forward(f)) { if (f.rest >= (f.hold || 0)) f.hold = f.rest + whole(8, 20); f.going = false; turn(f, me.px - f.px, me.py - f.py); if (!f.boast && rnd() < .004) f.boast = 44; if (Math.hypot(f.x + .5 - f.px, f.y + .5 - f.py) > .03) { f.line = [[f.x + .5, f.y + .5]]; glide(f, 1 / FOE.step); f.line = null; } }
  }

  /* ---- 때리고 맞기 */
  let many_ = 0;                                                                                            /* 한꺼번에 몇이 맞는지: 여럿이면 덜 번쩍인다 */
  function strike(f, mult = 1, colour = '#fff0b8') {
    if (!alive(f)) return; const crit = rnd() < ME.crit, hard = Math.max(1, Math.floor(whole(...ME.dmg) * mult * (crit ? 1.5 : 1))); if (mult === 1) gain(crit ? COURAGE.crit : COURAGE.hit); f.hp -= hard; f.flash = 6; f.pale = low(f) ? .4 : many_ > 3 ? .5 : .8; f.show = 240; f.angry = true; f.push = (f.px < me.px ? -1 : 1) * 6;
    note(f, hard, crit || mult > 1 ? '#ffd45e' : colour, crit || mult >= 2 ? 3 : 2, many_ > 3 ? Math.hypot(f.px - me.px, f.py - me.py) * 4 | 0 : 0); if (stars.length < 26) stars.push({ x: X(f) + (me.px - f.px) * 9, y: Y(f) + 3, z: 40, t: 0 }); freeze = Math.max(freeze, f.hp <= 0 ? 8 : crit ? 6 : 4);
    if (f.hp <= 0) { f.hp = 0; f.state = 'fall'; f.t = 0; f.line = f.step = null; f.going = false; occ[at(f.x, f.y)] = 0; G.fell = (G.fell || 0) + 1; Ear.play('fire', X(f)); }
  }
  /* 맞는 몸짓은 가만히 서 있을 때만: 달리거나 칼을 휘두르는 중에는 붉게 번쩍이기만 한다(지금 게임과 같음) */
  function hurt(n) { if (me.down || me.safe) return; gain(COURAGE.hurt); calm = 0; pain += n; hp = Math.max(0, hp - n); if (!sore) { sore = 40; if (!me.act && !me.going && !target) me.flinch = HURT.long; } Ear.play('thud', X(me)); if (!hp) die(); }
  function drink() { if (me.down || !potions || hp >= ME.hp) { if (!me.down) { Ear.play('no'); shy(-1); } return; } potions--; const n = Math.min(ME.potion, ME.hp - hp); hp += n; note(me, '+' + n, '#8ff09a', 2); Ear.play('drink'); for (let i = 0; i < 9; i++) World.puff({ x: X(me) + rnd() * 30 - 15, y: Y(me) + 1, z: 6 + rnd() * 46, r: 2.2, c: rnd() < .5 ? [.95, .42, .42] : [1, .78, .72], a: .75, life: 30, vz: .7, grow: -.05, light: true }); }
  /* 쓰러지기: 칼을 짚고 무릎을 꿇었다가 도깨비불로 흩어지고, 2.6초 뒤 처음 자리에서 도깨비불이 다시 몸이 된다 */
  function die() {
    if (me.kept != null) { if (me.kept !== at(me.x, me.y) && occ[me.kept] === me.id) occ[me.kept] = 0; me.kept = null; me.pass = null; me.px = me.x + .5; me.py = me.y + .5; }
    hp = 0; me.down = 1; me.act = me.line = null; me.going = false; me.flinch = 0; me.face = me.face > 2 && me.face < 7 ? 3 : 1; target = goal = press = null; later = []; marks = []; rush = 0; freeze = 10; Ear.play('fall'); fallen.classList.add('on'); G.lost = (G.lost || 0) + 1;
    for (const f of foes) { f.angry = f.called = false; f.line = null; if (alive(f) && apart(f, me) <= 2) f.back2 = 2; }                       /* 둘러섰던 도깨비는 두 걸음 물러나 만세를 부른다 */
  }
  function lying() {
    const t = me.down++, d = t - FALL.long; if (d >= 0 && d < 34 && d % 4 === 0) burst(me, 2); if (t === ME.down - 24) veil.classList.add('on'); if (t < ME.down) return;
    const sx = World.map.start[0] / CW | 0, sy = World.map.start[1] / CH | 0; let best = null, least = 1e9; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.hypot(x - sx, y - sy); if (d < least && !blocked(x, y) && (!occ[at(x, y)] || occ[at(x, y)] === me.id)) { least = d; best = [x, y]; } }
    occ[at(me.x, me.y)] = 0; [me.x, me.y] = best; occ[at(...best)] = me.id; me.px = me.ox = me.x + .5; me.py = me.oy = me.y + .5; me.down = 0; me.safe = ME.safe; me.face = 2; hp = ME.hp; potions = ME.potions; courage = COURAGE.max; pain = 0; notes = []; gap = .4; cam.x = cam.ox = X(me); cam.y = cam.oy = Y(me) - 22; looked(); cam.ox = cam.x; cam.oy = cam.y; spread(me.x, me.y); foot = [me.x, me.y]; veil.classList.remove('on'); fallen.classList.remove('on'); Ear.play('wake');
  }
  /* 싸움이 끝나고 4초가 지나면 2초마다 조금씩 낫고, 가만히 서 있으면 세 배로 낫는다 */
  function mend() { if (me.down || hp >= ME.hp || calm < 4) { rest = 0; return; } rest += DT; if (rest >= 2) { rest = 0; hp = Math.min(ME.hp, hp + ME.regen * (me.going ? 1 : 3)); } }
  function gain(n) { courage = Math.min(COURAGE.max, courage + n); }
  function act(kind, dir) { me.act = { kind, t: 0, k: 0, dir }; me.hidden = false; }
  function aimAt(f) { const dx = f.px - me.px, dy = f.py - me.py, d = Math.hypot(dx, dy) || 1; turn(me, dx, dy, true); return [dx / d, dy / d]; }
  function swing(f) { gap = ME.gap * (rush > 0 ? .7 : 1); act('cut', aimAt(f)); me.act.f = f; }

  /* 스킬. 돌려 베기도 몸은 돌지 않는다: 강타하는 몸짓에 둘레를 도는 빛만 나간다(2027-01-01 사용자). 가까이 있는 도깨비를 고르지 않았으면 가장 가까운 도깨비에게 쓴다 */
  function near(r) { if (alive(target) && apart(target, me) <= r) return target; let best = null, least = 1e9; for (const f of foes) if (alive(f) && apart(f, me) <= r) { const d = Math.hypot(f.px - me.px, f.py - me.py); if (d < least) { least = d; best = f; } } return best; }
  function skill(i) {
    const s = SKILLS[i], f = s.area || s.rush ? null : near(2); if (me.down || cool[s.k] > 0 || me.act?.busy) return; if (courage < s.cost || (!f && !s.area && !s.rush) || (s.area && !near(s.area))) { Ear.play('no'); shy(i); return; }
    courage -= s.cost; cool[s.k] = s.cd; calm = 0; gap = Math.max(gap, .3); const x = X(me), y = Y(me);
    if (s.rush) { rush = s.rush; me.face = 2; act('shout', [0, 0]); me.act.busy = true; return; }
    const dir = aimAt(f || near(s.area)); act(s.k === 'r' ? 'smash' : 'heavy', dir); Object.assign(me.act, { busy: true, f, s }); Ear.play(s.k === 'r' ? 'dash' : 'heavy', x);
  }
  function land(a) {
    if (a.s?.area) { const hit = foes.filter(q => alive(q) && apart(q, me) <= a.s.area); many_ = hit.length; for (const q of hit) strike(q, a.s.mult); many_ = 0; Ear.play(hit.length > 2 ? 'many' : 'hit', X(me)); return; }
    if (a.kind === 'cut') { if (alive(a.f) && apart(a.f, me) <= 2) { strike(a.f); Ear.play('hit', X(a.f)); } return; }
    const f = a.f, s = a.s; if (!f) return; const sx = Math.sign(f.x - me.x), sy = Math.sign(f.y - me.y); if (s.k === 'r') { fx.push({ k: 'burst', x: X(f), y: Y(f) + 2, t: 5, long: 35 }); freeze = 12; }
    strike(f, s.mult); if (s.k === 'q') for (const q of foes) if (q !== f && alive(q) && apart(q, me) <= 1 && Math.sign(q.x - me.x) * sx + Math.sign(q.y - me.y) * sy > 0) strike(q, s.mult); Ear.play('many');
  }
  function stepAct() {
    const a = me.act; if (!a) return; a.t++; const move = MOVE[a.kind], fast = a.kind === 'cut' && rush > 0 ? 1.4 : 1, k = pose(move, a.t * fast); if (k < 0) { me.act = null; return; } a.k = k;
    if (a.kind === 'shout') { if (k >= move.hit && !a.done) { a.done = true; Ear.play('shout'); const x = X(me), y = Y(me); for (let n = 0; n < 10; n++) fx.push({ k: 'red', x: x + Math.cos(n * .628) * 30, y: y + Math.sin(n * .628) * 17 + 1, t: -(n % 5) * 2, long: 30, rise: 26 }); } return; }
    if (a.kind === 'smash' && k === 1 && !a.up) { a.up = true; dust(me, 6); } if (a.kind === 'smash' && k === move.hit && !a.down) { a.down = true; dust(me, 8); Ear.play('burst'); }
    if (k >= move.hit - 1 && !a.cut) { a.cut = true; if (a.s?.area) { fx.push({ k: 'whirl', x: X(me), y: Y(me), t: 0, long: 24 }); Ear.play('whirl'); } if (a.kind === 'cut') { fx.push({ k: 'slash', x: X(me) + a.dir[0] * 6, y: Y(me) + (me.face > 4 ? -4 : 5), up: me.face > 4 ? 32 : 38, face: me.face, t: 0, long: 10, hot: rush > 0 }); Ear.play('cut', X(me)); } }
    if (a.kind !== 'cut' && !a.light && a.t >= move.at - (a.kind === 'smash' ? 2 : 1)) { a.light = true; const go = move.lunge[move.hit]; fx.push({ k: 'light', s: a.kind === 'smash' ? 'fxsmash' : a.s?.area ? 'fxblue' : 'fxheavy', x: X(me) + a.dir[0] * go, y: Y(me) + a.dir[1] * go * .7, face: me.face, t: 0, long: a.kind === 'smash' ? 14 : 13 }); } if (k >= move.hit && !a.done) { a.done = true; land(a); }
  }

  /* ---- 주인공이 할 일: 지금 게임의 playerThink */
  function settle() { if (Math.hypot(me.x + .5 - me.px, me.y + .5 - me.py) > .02) { me.line = [[me.x + .5, me.y + .5]]; return false; } me.line = null; return true; }
  function dashThrough(f) {
    let best = null, least = 1e9; for (let y = me.y - 2; y <= me.y + 2; y++) for (let x = me.x - 2; x <= me.x + 2; x++) { if (blocked(x, y) || occ[at(x, y)] || cheb(x, y, f.x, f.y) > 1) continue; const d = Math.hypot(x - me.x, y - me.y); if (d < least) { least = d; best = [x, y]; } } if (!best) return false;
    const n = cheb(...best, me.x, me.y); for (let k = 1; k < n; k++) if (blocked(Math.round(me.x + (best[0] - me.x) * k / n), Math.round(me.y + (best[1] - me.y) * k / n))) return false; me.kept = at(...best); occ[me.kept] = me.id; me.line = me.pass = [[best[0] + .5, best[1] + .5]]; return true;
  }
  function think() {
    plan -= DT; if (target && !alive(target)) { later = later.filter(alive); target = later.shift() || null; }
    if (target) {
      const f = target, by = (x, y) => cheb(x, y, f.x, f.y) <= 1, d = apart(f, me); if (d <= 1) { if (settle() && gap <= 0 && !me.act) swing(f); return; }
      if (dashWait <= 0 && dash <= 0 && d === 2 && !me.act?.busy) { const how = head(me, f.x, f.y, by) ? 1 : dashThrough(f) ? 2 : 0; dashWait = .3; if (how) { dash = how === 2 ? .35 : .2; plan = .25; Ear.play('dash', X(me)); dust(me, 5); return; } }
      if (me.pass && me.line === me.pass) return; if (plan <= 0 || !me.going) { plan = .25; head(me, f.x, f.y, by); } return;
    }
    if (goal) {
      const key = goal + '|' + goalAt; if (key !== goalKey && plan <= 0) { goalKey = key; tries = 0; plan = .1; if (!head(me, ...goal, null, goalAt) && !press) goal = null; return; }
      if (!me.going && key === goalKey) { const end = goalAt || [goal[0] + .5, goal[1] + .5]; if (Math.hypot(end[0] - me.px, end[1] - me.py) < .06 || (me.x === goal[0] && me.y === goal[1] && !goalAt)) { if (!press) goal = null; return; } if (plan <= 0) { plan = .3; if ((++tries > 3 || !head(me, ...goal, null, goalAt)) && !press) goal = null; } }
    } else if (me.going) { me.line = null; me.going = false; }
  }
  function toGround(x, y) { const cx = clamp(Math.floor(x / CW), 0, W - 1), cy = clamp(Math.floor(y / CH), 0, H - 1); goal = [cx, cy]; goalAt = blocked(cx, cy) ? null : [x / CW, y / CH]; if (blocked(cx, cy)) { let best = null, least = 1e9; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (!blocked(cx + i, cy + j)) { const d = Math.hypot((cx + i + .5) * CW - x, (cy + j + .5) * CH - y); if (d < least) { least = d; best = [cx + i, cy + j]; } } if (best) goal = best; } }

  /* ---- 작은 것들 */
  for (const move of [CUT, SWING, HEAVY, SMASH, SHOUT, HURT, FALL]) { move.at = move.ticks.slice(0, move.hit).reduce((a, b) => a + b, 0); move.long = move.ticks.reduce((a, b) => a + b, 0); }
  function pose(move, t) { for (let k = 0, all = 0; k < move.ticks.length; k++) { all += move.ticks[k]; if (t < all) return k; } return -1; }
  function burst(u, n) { for (let i = 0; i < n; i++) World.puff({ x: X(u) + rnd() * 34 - 17, y: Y(u) + rnd() * 6 - 1, z: 6 + rnd() * 54, r: 2 + rnd() * 3, c: rnd() < .5 ? [.38, .76, .98] : [.16, .44, .86], a: .7, life: 34, vz: .5 + rnd() * .6, grow: -.03, light: true }); }
  function dust(u, n) { const x = X(u), y = Y(u), g = World.under(x, y); for (let i = 0; i < n; i++) World.puff({ x: x + rnd() * 22 - 11, y: y + rnd() * 8 - 4, z: 1, r: 2, c: g.dust || [.7, .56, .4], a: .4, life: 26, vx: rnd() * .5 - .25, vz: .2, grow: .1 }); }
  const low = u => u !== me && Math.abs(u.px - me.px) < .6 && u.py - me.py > .4 && u.py - me.py < 1.6 ? 42 : 0;   // 주인공 바로 앞에 선 도깨비의 숫자와 체력은 아래로 내리고 덜 번쩍이게 해 주인공을 가리지 않는다
  function note(u, n, colour, big, late = 0) { if (notes.length > 60) notes.shift(); notes.push({ x: X(u) + (rnd() * 14 - 7), y: Y(u), z: (u === me ? 96 : 84) + rnd() * 5 + (big > 2 ? 4 : 0) - low(u) * 1.45, n: String(n), colour, big, t: -late }); }
  function shy(i) { const b = i < 0 ? flask : slots[i]; b.classList.remove('shy'); void b.offsetWidth; b.classList.add('shy'); }

  /* ---- 누르기 */
  function place(e) { const r = document.getElementById('picture').getBoundingClientRect(), [vw, vh] = Draw.view; return [eye.x + ((e.clientX - r.left) / r.width - .5) * vw, eye.y + ((e.clientY - r.top) / r.height - .5) * vh]; }
  function under(x, y, wide = 1) {
    let best = null; for (const f of foes) if (alive(f) && Math.abs(x - X(f)) < 21 * wide && y < Y(f) + 6 && y > Y(f) - 70 && (!best || f.py > best.py)) best = f; if (best) return best;
    let least = 34 * wide; for (const f of foes) if (alive(f)) { const d = Math.hypot(x - X(f), y - Y(f) + 32); if (d < least) { least = d; best = f; } } return best;
  }
  addEventListener('pointerdown', e => {
    Ear.wake(); const b = e.target.closest?.('button'); e.stopImmediatePropagation(); if (b) { if (b.parentNode.id === 'skills') { e.preventDefault(); begun(); if (b === flask) drink(); else skill(+b.value); } return; } if (!eye || me.down) return; if (page.classList.contains('held')) { Main.pause(false); return; }
    begun(); const [x, y] = place(e), f = under(x, y, e.pointerType === 'mouse' ? 1 : 1.5); if (e.button === 2 || (e.shiftKey && f && target && f !== target)) { if (f && target && f !== target) { later = later.includes(f) ? later.filter(q => q !== f) : [...later, f]; Ear.play('tick'); } return; } if (e.button) return;
    later = []; if (f) { target = f; goal = null; press = null; f.show = 240; Ear.play('tick'); } else { target = null; toGround(x, y); marks = [{ x, y, t: 0 }]; press = { id: e.pointerId, e, t: 0 }; Ear.play('tick'); }
  }, true);
  addEventListener('pointermove', e => { if (press?.id === e.pointerId) press.e = e; else if (e.pointerType === 'mouse' && eye) document.getElementById('picture').style.cursor = under(...place(e)) ? 'pointer' : 'default'; }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (press?.id === e.pointerId) press = null; const b = n === 'pointerup' && e.target.closest?.('#bar button'); if (b) choose(b); e.stopImmediatePropagation(); }, true);
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const i = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'Digit1', 'Numpad1'].indexOf(e.code); if (i < 0) { if (/^(Key[ASDZJXK]|Arrow|Space|Enter|Shift)/.test(e.code)) e.stopImmediatePropagation(); return; } e.stopImmediatePropagation(); e.preventDefault(); if (e.repeat || !me) return; Ear.wake(); if (page.classList.contains('held')) { Main.pause(false); return; } begun(); if (i > 3) drink(); else skill(i); }, true);
  function begun() { page.classList.add('begun'); }

  /* ---- 위쪽 단추와 아래쪽 스킬 */
  function choose(b) {
    const what = b.parentNode.dataset.what; Ear.play('tick'); if (what === 'ear') { Ear.on = !Ear.on; b.classList.toggle('on', Ear.on); return; } if (what === 'call') { for (const f of foes) if (alive(f)) { f.angry = f.called = true; f.line = null; } Ear.play('call'); begun(); return; }
    if (what === 'many') many(+b.value); if (what === 'time') { nightTo = b.value === 'night' ? 1 : 0; Ear.play(nightTo ? 'dark' : 'light'); } for (const o of b.parentNode.children) o.classList.toggle('on', o === b);
  }
  const bar = document.createElement('nav'), tip = document.createElement('p'), speed = document.createElement('p'), dock = document.createElement('div'), veil = document.createElement('div'), fallen = document.createElement('p'); bar.id = 'bar'; tip.id = 'tip'; speed.id = 'speed'; dock.id = 'dock'; veil.id = 'veil'; fallen.id = 'fallen'; fallen.textContent = '쓰러졌어요';
  bar.innerHTML = [['many', [['20', '20마리'], ['50', '50마리'], ['100', '100마리']], '50'], ['call', [['call', '모두 부르기']], ''], ['time', [['day', '낮'], ['night', '밤']], 'day'], ['ear', [['on', '소리']], 'on']].map(([what, list, on]) => `<span data-what="${what}">${list.map(([v, text]) => `<button type="button" value="${v}"${v === on ? ' class="on"' : ''}>${text}</button>`).join('')}</span>`).join('');
  dock.innerHTML = `<div id="health" title="체력"><i></i><b></b></div><div id="courage" title="용기"><i></i></div><div id="skills"><button type="button" value="-1" title="빨간 물약" class="potion"><i></i><u></u><b>1</b></button>${SKILLS.map((s, i) => `<button type="button" value="${i}" title="${s.name}" class="${s.k}"><i></i><s></s><u></u><b>${s.k.toUpperCase()}</b></button>`).join('')}</div>`; tip.textContent = '땅을 누르면 달리고, 도깨비를 누르면 싸웁니다'; page.append(veil, fallen, bar, dock, tip, speed);
  const [flask, ...slots] = dock.querySelectorAll('button'), gauge = dock.querySelector('#courage i'), blood = dock.querySelector('#health'); let shownDock = '';
  function face() { const now = SKILLS.map(s => Math.ceil((cool[s.k] || 0) * 10) + (courage < s.cost ? 'x' : '')).join() + Math.round(courage) + (rush > 0 ? 'r' + Math.ceil(rush) : '') + '/' + hp + '/' + potions; if (now === shownDock) return; shownDock = now; gauge.style.width = courage + '%'; blood.children[0].style.width = hp / ME.hp * 100 + '%'; blood.children[1].textContent = `${hp} / ${ME.hp}`; blood.classList.toggle('thin', hp > 0 && hp < ME.hp * .3); flask.children[1].textContent = potions; flask.classList.toggle('low', !potions); flask.classList.toggle('call', potions > 0 && hp > 0 && hp < ME.hp * .35); SKILLS.forEach((s, i) => { const c = cool[s.k] || 0, b = slots[i]; b.classList.toggle('low', courage < s.cost); b.children[1].style.height = c / s.cd * 100 + '%'; b.children[2].textContent = c > 0 ? (c > 1 ? Math.ceil(c) : c.toFixed(1)) : ''; b.classList.toggle('lit', !!s.rush && rush > 0); }); }
  /* 1초에 그린 그림의 수 */
  let frames = 0, since = 0; function count(now) { requestAnimationFrame(count); frames++; if (!since) since = now; if (now - since >= 700) { const n = Math.round(frames * 1000 / (now - since)); G.speed = n; speed.textContent = `1초에 ${n}장`; frames = 0; since = now; } }

  /* ---- 낮과 밤 */
  function light() { if (night !== nightTo) night = nightTo > night ? Math.min(1, night + 1 / 110) : Math.max(0, night - 1 / 110); const k = night * night * (3 - 2 * night), L = World.map.light; for (const n in dark) L[n] = mix(day[n], dark[n], k); for (const l of World.map.lamps) l.power = l.full * Math.max(.08, k * 1.25 - .25); }
  /* 화면에 보일 칸의 수: 세로 432점이 되게(2026-12-31 사용자가 고른 크기), 늘 정수 배로 */
  function cells(wide, high, dev, tall) { if (tall) { let k = Math.max(1, Math.round(wide * dev / 330)); while (high - World.map.size[1] * k / dev > 64) k++; return wide * dev / k; } const h = Math.min(high, wide / 1.25) * dev, ask = h / 432; let k = Math.max(1, Math.floor(ask)); if (ask / k > Math.sqrt((k + 1) / k)) k++; return h / k; }
  function looked() { const [w, h] = World.map.size, [vw, vh] = Draw.view; cam.x = w > vw ? clamp(cam.x, vw / 2, w - vw / 2) : w / 2; cam.y = h > vh ? clamp(cam.y, vh / 2, h - vh / 2) : h / 2; }

  function begin() {
    const map = World.enter(Main.files.maps.first), own = map.game; dark = own.night; for (const n in dark) day[n] = structuredClone(map.light[n]); for (const l of map.lamps) l.full = l.power ?? 1; fires = own.fires || []; grid(); me = unit({ x: Math.floor(map.start[0] / CW), y: Math.floor(map.start[1] / CH), act: null });
    World.hero.hidden = true; cam = { x: X(me), y: Y(me) - 22, ox: X(me), oy: Y(me) - 22 }; many(want); first = false; for (const f of foes) { f.state = 'idle'; f.t = 0; } if (/[#&]night/.test(location.hash)) { night = nightTo = 1; for (const o of bar.querySelectorAll('[data-what=time] button')) o.classList.toggle('on', o.value === 'night'); } light(); face(); if (!G.counting) { G.counting = true; requestAnimationFrame(count); }
  }
  function step() {
    for (const u of all) { u.ox = u.px; u.oy = u.py; } cam.ox = cam.x; cam.oy = cam.y; tick++; for (const s of stars) s.t++; if (freeze) { freeze--; return; }                     /* 맞는 순간 아주 잠깐 멈춘다 */
    if (press && ++press.t % 8 === 0 && press.t > 12) toGround(...place(press.e)); if (sore) sore--; if (me.safe) me.safe--; if (me.flinch) me.flinch--; mend(); gap -= DT; dash -= DT; dashWait -= DT; calm += DT; if (rush > 0 && (rush -= DT) <= 0) rush = 0; for (const k in cool) cool[k] = Math.max(0, cool[k] - DT); if (target || me.act) calm = 0; if (calm >= 4) courage = Math.max(0, courage - COURAGE.decay * DT);
    if (tick % 9 === 0 || me.x !== foot[0] || me.y !== foot[1]) { foot = [me.x, me.y]; spread(me.x, me.y); } for (const f of foes) stepFoe(f);
    if (me.down) lying(); stepAct(); const before = me.gone, free = !me.act?.busy && !me.down; if (free) glide(me, (dash > 0 ? 3 : 1) / ME.step); else me.going = false; if (free) think(); if (me.going) me.flinch = 0; me.rest++; if (me.act?.kind === 'cut' && me.going && me.act.done) me.act = null; if (Math.floor(me.gone / 32) !== Math.floor(before / 32)) { Ear.play(World.under(X(me), Y(me)).step || 'earth', X(me)); dust(me, 1); }
    if (rush > 0 && tick % 7 === 0) World.puff({ x: X(me) + rnd() * 26 - 13, y: Y(me) + 1, z: 4 + rnd() * 40, r: 2.4, c: rnd() < .5 ? [1, .46, .16] : [.9, .22, .12], a: .75, life: 26, vz: .7, grow: -.05, light: true });
    const [tx, ty] = [X(me), Y(me) - 22], k = 1 - Math.exp(-6.5 * DT); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; looked(); World.hero.x = X(me); World.hero.y = Y(me); World.hero.going = false; G.events = World.step({ held: true }); World.cam.x = cam.x; World.cam.y = cam.y;
    World.feet = [[X(me), Y(me), 1, 1], ...foes.filter(f => f.going && Math.abs(f.px - me.px) < 7).slice(0, 14).map(f => [X(f), Y(f), 1, 1])];
    for (const m of marks) m.t++; marks = marks.filter(m => m.t < 20); stars = stars.filter(s => s.t < 12); if (pain && tick - painAt > 40) { note(me, pain, '#ff8f78', 2); pain = 0; painAt = tick; } for (const n of notes) n.t++; notes = notes.filter(n => n.t < 40); for (const f of fx) f.t++; fx = fx.filter(f => f.t < f.long);
    for (const w of wisps) { w.t++; const hx = X(me), hy = Y(me), far = Math.hypot(hx - w.x, hy - w.y) || 1, pull = clamp((w.t - 26) / 50, 0, 1); w.vx = w.vx * .92 + (hx - w.x) / far * .5 * pull; w.vy = w.vy * .92 + (hy - w.y) / far * .5 * pull; w.x += w.vx; w.y += w.vy; w.z += (40 + Math.sin(w.t * .1) * 5 - w.z) * .06; if (w.t > 34 && far < 14) { w.end = true; for (let i = 0; i < 3; i++) World.puff({ x: hx + rnd() * 20 - 10, y: hy + 1, z: 20 + rnd() * 40, r: 2.4, c: [.45, .8, 1], a: .7, life: 22, vz: .5, grow: -.05, light: true }); Ear.play('soul'); } } wisps = wisps.filter(w => !w.end && w.t < 400); light(); face();
  }

  /* ---- 보이는 것 */
  function look(figure, set, u, k, x, y, more) { const own = Main.files.maps.figures[figure][set], left = LEFT[u.face], side = SIDE[u.face], drawn = left && own[side + '_left']; return { s: `${figure}.${set}_${drawn ? side + '_left' : side}.${k}`, x, y, flip: !!left && !drawn, wet: true, bend: 0, extra: 0, ...more }; }
  const breath = [34, 39, 69, 74], still = t => breath.findIndex(q => t % 74 < q);
  function view() {
    const part = G.part, between = (a, b) => a + (b - a) * part, [vw, vh] = Draw.view, hx = between(me.ox, me.px) * CW, hy = between(me.oy, me.py) * CH, cx = between(cam.ox, cam.x), cy = between(cam.oy, cam.y), v = World.view(), t = [], w2 = vw / 2 + 70, h2 = vh / 2 + 30; v.x = cx; v.y = cy; if (me.going) { v.x += Math.round(hx) - hx; v.y += Math.round(hy) - hy; }
    /* 주인공 */
    const a = me.act, risen = ME.safe - me.safe, more = { id: 2, ...(sore > 35 ? { tint: [1, .52, .42, .34] } : me.safe && risen < 34 ? { tint: [.42, .78, 1, 1 - risen / 35] } : rush > 0 ? { tint: [1, .42, .16, .13 + .07 * Math.sin(tick * .2)] } : {}) };
    if (me.down) { const k = pose(FALL, me.down), d = me.down - FALL.long; if (d > 0) { more.tint = [.42, .78, 1, Math.min(.8, d / 20)]; more.up = Math.max(0, d - 12) * .5; } if (d < 36 && !(d > 16 && me.down % 4 > 17 - d * .5)) t.push(look('herofall', 'walk', me, k < 0 ? 4 : k, hx, hy, more)); if (d > 14) { const z = 22 + Math.min(12, (d - 14) * .6) + 3 * Math.sin(me.down * .11); t.push({ s: `fxfire.stand_front.${(me.down / 6 | 0) % 6}`, x: hx, y: hy + 1, up: z, noshade: true }); } }
    else if (a) { const move = MOVE[a.kind], [from, to] = [move.ticks[0], move.at], now = a.t + part, fly = move.leap && now > from && now < to ? (now - from) / (to - from) : 0, go = fly ? move.lunge[0] + (move.lunge[move.hit] - move.lunge[0]) * fly : move.lunge[a.k]; if (fly) more.up = move.leap * 4 * fly * (1 - fly); t.push(look(DRAWN[a.kind], 'walk', me, a.k, hx + a.dir[0] * go, hy + a.dir[1] * go * .7, more)); }
    else if (me.flinch) t.push(look('herohurt', 'walk', me, me.flinch > HURT.ticks[1] ? 0 : 1, hx, hy, more)); else if (!(me.safe && risen < 18 && risen % 3 === 0)) t.push(look('hero', me.going ? 'walk' : 'stand', me, me.going ? (me.gone / STRIDE.hero | 0) % 8 : still(me.rest), hx, hy, more)); v.ghost = 0;
    /* 도깨비 */
    for (const f of foes) {
      if (!shown(f)) continue; const x = between(f.ox, f.px) * CW + f.push + f.aside[0], y = between(f.oy, f.py) * CH + f.aside[1]; if (Math.abs(x - cx) > w2 || y < cy - h2 || y > cy + h2 + 70) continue; const q = { id: f.lit }; if (f.tone) q.tint = f.tone; if (f.flash) q.tint = [1, .97, .88, f.pale * f.flash / 6];
      if (f.state === 'fall') { q.tint = [.42, .78, 1, Math.min(.92, f.t / 18)]; q.up = Math.max(0, f.t - 14) * .8; if (f.t > 18 && (f.t + f.id) % 4 > 18 - f.t * .5) continue; } if (f.state === 'rise') { q.tint = [.42, .78, 1, 1 - f.t / 35]; if (f.t < 18 && f.t % 3 === 0) continue; }
      if (f.state === 'swing') { const k = Math.max(0, pose(SWING, f.t)), dx = me.px - f.px, dy = me.py - f.py, d = Math.hypot(dx, dy) || 1, go = SWING.lunge[k]; t.push(look('goblincut', 'walk', f, k, x + dx / d * go, y + dy / d * go * .7, q)); } else if (f.boast && !f.going) t.push(look('goblincut', 'walk', f, f.boast > 38 || f.boast < 7 ? 0 : 1, x, y, q)); else t.push(look('goblin', f.going ? 'walk' : 'stand', f, f.going ? (f.gone / STRIDE.goblin | 0) % 8 : still(f.rest), x, y, q));
    }
    /* 고리, 별, 기술 */
    for (const m of marks) t.push({ s: `fxmark.stand_front.${Math.min(3, m.t / 5 | 0)}`, x: m.x, y: m.y, noshade: true }); for (const f of target ? [target, ...later] : later) if (alive(f)) t.push({ s: `fxring.stand_front.${(tick >> 4) & 1}`, x: between(f.ox, f.px) * CW + f.aside[0], y: between(f.oy, f.py) * CH + f.aside[1] + 3, noshade: true }); for (const s of stars) t.push({ s: `fxspark.stand_front.${s.t / 4 | 0}`, x: s.x, y: s.y + 6, up: s.z, noshade: true });
    for (const f of fx) {
      if (f.t < 0) continue; if (f.k === 'slash') t.push(look('fxslash', 'walk', f, Math.min(3, f.t / 2.5 | 0), f.x, f.y, { up: f.up, noshade: true, wet: false, ...(f.hot ? { tint: [1, .42, .12, .55] } : {}) }));
      if (f.k === 'light') { const k = f.s === 'fxsmash' ? [2, 6, 10] : [1, 5, 9], near = f.face > 4 ? -3 : 42; t.push(look(f.s, 'walk', f, k.filter(n => f.t >= n).length, f.x, f.y + near, { up: near, noshade: true, wet: false })); }
      if (f.k === 'whirl') { const k = Math.min(5, f.t >> 2); t.push({ s: `fxwhirl.walk_back.${k}`, x: f.x, y: f.y - 1, up: 25, noshade: true }, { s: `fxwhirl.walk_front.${k}`, x: f.x, y: f.y + 102, up: 26, noshade: true }); } if (f.k === 'burst') t.push({ s: `fxburst.stand_front.${Math.min(6, f.t / 5 | 0)}`, x: f.x, y: f.y + 42, up: 42, noshade: true }); if (f.k === 'red') t.push({ s: `fxred.stand_front.${(f.t >> 2) % 6}`, x: f.x, y: f.y, up: f.t / f.long * f.rise, noshade: true });
    }
    /* 불빛 */
    const lit = Math.max(0, night * 1.4 - .4); fires.forEach(([x, y, z, big, day], i) => { if (day || lit > .02 + (i % 5) * .16) t.push({ s: `${big ? 'fxfire' : 'fxember'}.stand_front.${((tick / 7 | 0) + i * 2) % 6}`, x, y, up: z, noshade: true }); }); if (night > .02) v.lamps.unshift({ x: hx, y: hy + 6, z: 40, r: 170, c: rush > 0 ? [1, .62, .38] : [.62, .80, 1], k: .72 * night }); if (me.down > FALL.long) v.lamps.unshift({ x: hx, y: hy + 4, z: 34, r: 130, c: [.35, .7, 1], k: (.3 + .6 * night) * Math.min(1, (me.down - FALL.long) / 20) });
    for (const f of fx) if (f.k === 'whirl' || f.k === 'burst') v.lamps.unshift({ x: f.x, y: f.y, z: 30, r: 170, c: f.k === 'burst' ? [.7, .4, 1] : [.4, .7, 1], k: (.35 + .6 * night) * (1 - f.t / f.long) }); wisps.forEach((w, i) => { t.push({ s: `fxfire.stand_front.${((tick / 6 | 0) + i) % 6}`, x: w.x, y: w.y, up: w.z, noshade: true }); if (i < 10) v.lamps.unshift({ x: w.x, y: w.y, z: w.z, r: 80, c: [.35, .7, 1], k: .25 + .7 * night }); });
    v.things = t; const k = Draw.gl.canvas.height / vh; if (Math.abs(k - Math.round(k)) < .02) { v.x = Math.round((v.x - vw / 2) * k) / k + vw / 2; v.y = Math.round((v.y - vh / 2) * k) / k + vh / 2; } eye = { x: v.x, y: v.y }; const f = over(v, between); if (f !== undefined) v.face = f; return v;
  }
  /* 숫자와 남은 힘 */
  const DIGITS = ['0110100110011001100110010110', '0010011000100010001000100111', '0110100100010010010010001111', '1110000100010110000100011110', '1001100110011111000100010001', '1111100010001110000100011110', '0110100010001110100110010110', '1111000100010010001001000100', '0110100110010110100110010110', '0110100110010111000100010110', '0000001001110010000000000000'], paper = document.createElement('canvas'), pen = paper.getContext('2d');
  function digits(text, x, y, colour, big) { let left = Math.round(x - text.length * 5 * big / 2); for (const c of text) { const bits = DIGITS[c === '+' ? 10 : +c]; for (const [ox, oy, tone] of [[1, 1, '#1a1420d0'], [0, 0, colour]]) { pen.fillStyle = tone; for (let i = 0; i < 28; i++) if (bits[i] === '1') pen.fillRect(left + ((i & 3) + ox) * big, Math.round(y) + ((i >> 2) + oy) * big, big, big); } left += 5 * big; } }
  function over(v, between) {
    const bars = foes.filter(f => alive(f) && (f === target || (f.show && f.hp < FOE.hp))), own = !me.down && hp < ME.hp && (calm < 4 || hp < ME.hp * .5); if (!bars.length && !notes.length && !own) { if (!drew) return undefined; drew = false; return null; } const [vw, vh] = Draw.view, sx = x => x - v.x + vw / 2, sy = y => y - v.y + vh / 2; if (paper.width !== vw || paper.height !== vh) { paper.width = vw; paper.height = vh; } else pen.clearRect(0, 0, vw, vh); drew = true;
    for (const f of bars) { const x = Math.round(sx(between(f.ox, f.px) * CW + f.aside[0])), y = Math.round(sy(between(f.oy, f.py) * CH + f.aside[1])) + low(f), half = f === target ? 15 : 11; pen.fillStyle = '#1a1420c8'; pen.fillRect(x - half, y - 78, half * 2, 4); const n = Math.ceil((half * 2 - 2) * f.hp / FOE.hp); pen.fillStyle = f === target ? '#ff8a4c' : '#c85038'; pen.fillRect(x - half + 1, y - 77, n, 2); }
    if (own) { const x = Math.round(sx(between(me.ox, me.px) * CW)), y = Math.round(sy(between(me.oy, me.py) * CH)); pen.fillStyle = '#1a1420e0'; pen.fillRect(x - 18, y - 88, 36, 5); pen.fillStyle = hp < ME.hp * .3 ? '#ff6a4c' : '#7ed36a'; pen.fillRect(x - 17, y - 87, Math.ceil(34 * hp / ME.hp), 3); }
    for (const n of notes) { if (n.t < 0) continue; const k = n.t / 40, up = 20 * (1 - (1 - k) ** 3); pen.globalAlpha = Math.min(1, (1 - k) * 3); digits(n.n, sx(n.x), sy(n.y) - n.z - up, n.colour, n.big); pen.globalAlpha = 1; } return paper;
  }
  return { G, begin, step, view, cells, buttons: [], hint: false, many, skill, get leaving() { return false; }, set part(v) { G.part = v; }, get me() { return me; }, get foes() { return foes; }, get cam() { return cam; }, get state() { return { target: target && foes.indexOf(target), goal, courage, cool, rush, hp, potions, down: me.down || 0, safe: me.safe || 0, lost: G.lost || 0, act: me.act?.kind, tick, freeze, night, speed: G.speed, fell: G.fell || 0 }; }, set courage(v) { courage = v; }, set hp(v) { hp = v; }, hurt, drink, set time(v) { nightTo = v; }, aim(i) { if (me.down) return; target = foes[i]; goal = null; }, go(x, y) { if (me.down) return; target = null; toGround(x * CW, y * CH); }, call() { for (const f of foes) if (alive(f)) f.angry = f.called = true; }, get grid() { return { W, H, wall, occ, flow }; } };
})();
