// 얼음기지 방어전 · 전투 계산 (화면 없이도 돌아가요)
// 같은 명령을 같은 틱에 넣으면 어느 기기에서나 똑같은 결과가 나와요. 협동은 이 성질로 맞춰요.
// 돈은 1/12 단위 정수(m12)로 들고 있어요. 1~4명이 똑같이 나눠도 소수가 안 생겨요.

export const TICK = 0.05;
export const U = 12;                       // 돈 1 = 12 단위
const T = s => Math.round(s / TICK);       // 초 → 틱

// ── 포탑 ── lv: 1~3단계. br: 3단계 갈래(a = 기본, b = 다른 길)
export const TOWERS = {
  pulse: { name: '펄스탑', mode: 'first', lv: [
      { cost: 90, dmg: 8, per: T(0.9), rng: 6 },
      { cost: 100, dmg: 13, per: T(0.8), rng: 7 },
      { cost: 185, dmg: 19, per: T(0.75), rng: 8 }],
    br: { a: { name: '연사형', d: '빠르게 쏩니다' },
          b: { name: '철갑형', d: '느리지만 장갑을 뚫습니다', cost: 185, dmg: 27, per: T(1.2), rng: 9, pierce: true } } },
  arc: { name: '파동탑', mode: 'first', splash: 3.2, max: 4, ground: true, lv: [
      { cost: 150, dmg: 13, per: T(2), rng: 7 },
      { cost: 145, dmg: 21, per: T(1.8), rng: 7.5 },
      { cost: 220, dmg: 30, per: T(1.65), rng: 8 }],
    br: { a: { name: '강타형', d: '4기까지 세게 때립니다' },
          b: { name: '확산형', d: '약하지만 8기까지 넓게 때립니다', cost: 220, dmg: 20, per: T(1.65), rng: 8, splash: 4.6, max: 8 } } },
  rail: { name: '관통탑', mode: 'strong', pierce: true, lv: [
      { cost: 210, dmg: 30, per: T(2), rng: 10 },
      { cost: 175, dmg: 48, per: T(1.9), rng: 11 },
      { cost: 270, dmg: 72, per: T(1.8), rng: 12 }],
    br: { a: { name: '중포형', d: '한 기를 아주 세게 때립니다' },
          b: { name: '꿰뚫기형', d: '가까운 적 3기를 함께 뚫습니다', cost: 270, dmg: 46, per: T(1.8), rng: 11, splash: 3, max: 3 } } },
  ice: { name: '서리탑', mode: 'first', slowDur: T(1.5), lv: [
      { cost: 120, dmg: 2, per: T(1.15), rng: 6, slow: 0.25 },
      { cost: 100, dmg: 3, per: T(1.05), rng: 7, slow: 0.35 },
      { cost: 160, dmg: 4, per: T(1), rng: 7, slow: 0.45 }],
    br: { a: { name: '혹한형', d: '한 기를 크게 늦춥니다' },
          b: { name: '눈보라형', d: '주변 6기를 함께 늦춥니다', cost: 160, dmg: 4, per: T(1), rng: 7, slow: 0.3, splash: 3.2, max: 6 } } }
};
export const TOWER_IDS = ['pulse', 'arc', 'rail', 'ice'];

// ── 적 ──
export const ENEMIES = {
  N: { name: '정찰선', hp: 28, spd: 2.6, arm: 0, pay: 4, leak: 1 },
  S: { name: '소형선', hp: 12, spd: 3, arm: 0, pay: 2, leak: 1 },
  R: { name: '쾌속선', hp: 20, spd: 4.6, arm: 0, pay: 4, leak: 1 },
  P: { name: '장갑선', hp: 105, spd: 2.15, arm: 5, pay: 9, leak: 3 },
  F: { name: '고공선', hp: 34, spd: 3.3, arm: 0, pay: 5, leak: 2, fly: true },   // 파동탑이 못 맞혀요
  B: { name: '모선', hp: 1550, spd: 1.65, arm: 4, pay: 0, leak: 20, slowMul: 0.5, boss: true }
};

// ── 맵 ── pads: 인원수에 따라 앞에서부터 8 / 10 / 12 / 14곳을 써요
export const MAPS = {
  ice: {
    name: '얼음 기지',
    path: [[0, 0], [16, 0], [16, 10], [4, 10], [4, 20], [24, 20], [24, 10], [32, 10]],
    // 받침대는 2m 타일 칸 한가운데(짝수 좌표). padsRef 는 브리핑 원본 좌표로, 검증(난이도 ref)에서만 써요
    pads: [['A', 6, 4], ['B', 12, 4], ['C', 12, 8], ['D', 8, 14], ['E', 12, 18], ['F', 20, 16], ['G', 26, 14], ['H', 28, 8],
           ['J', 18, 4], ['M', 22, 14], ['K', 2, 16], ['L', 14, 22], ['I', 10, -2], ['N', 30, 12]],
    padsRef: [['A', 6, 3], ['B', 12, 4], ['C', 12, 7], ['D', 7, 13], ['E', 10, 17], ['F', 20, 16], ['G', 26, 13], ['H', 28, 7]],
    waves: [
      { bonus: 44, g: [['N', 6, 1.8]] },
      { bonus: 48, g: [['N', 9, 1.35]] },
      { bonus: 50, g: [['S', 14, 0.45], ['N', 4, 1.2]] },
      { bonus: 52, g: [['R', 8, 1.05], ['N', 6, 0.9]] },
      { bonus: 54, g: [['S', 22, 0.35], ['R', 6, 0.9]], x: [['F', 4, 1.2]] },
      { bonus: 56, g: [['P', 3, 2.4], ['N', 10, 0.8]] },
      { bonus: 58, g: [['R', 14, 0.65], ['S', 15, 0.35]], x: [['F', 6, 1.0]] },
      { bonus: 60, g: [['P', 5, 1.7], ['S', 24, 0.3]] },
      { bonus: 62, g: [['R', 15, 0.55], ['P', 5, 1.5]], x: [['F', 8, 0.8]] },
      { bonus: 64, g: [['S', 36, 0.24], ['P', 7, 1.35]] },
      { bonus: 66, g: [['P', 9, 1.1], ['R', 18, 0.55]], x: [['F', 10, 0.7]] },
      { bonus: 0, g: [['B', 1, 1], ['S', 24, 0.27], ['P', 6, 1.1]], x: [['F', 8, 0.8]] }
    ]
  }
};
export const PAD_COUNT = [0, 8, 10, 12, 14];
export const TOWER_CAP = [0, 8, 5, 4, 4];      // 한 사람이 세울 수 있는 포탑 수

// ── 난이도 ── hp·spd·cnt 는 적에게 곱하는 값, fly 는 비행기 무리(x)를 넣을지
export const DIFFS = {
  ref:    { name: '기준',   hp: 1,    spd: 1,    cnt: 1,   boss: 1,    start: 210, fly: false },   // 브리핑 원본 수치(검증용)
  easy:   { name: '쉬움',   hp: 0.85, spd: 1,    cnt: 1,   boss: 0.6,  start: 230, fly: false },
  normal: { name: '보통',   hp: 1,    spd: 1,    cnt: 1,   boss: 1,    start: 210, fly: true },
  hard:   { name: '어려움', hp: 1.15, spd: 1.05, cnt: 1.1, boss: 1.2, start: 210, fly: true }
};
// ── 인원 ── 적의 수(cnt)와 체력(hp)을 같이 늘려요. 둘을 곱한 값(f)이 전체 양이고, 돈도 그만큼 늘어요.
const crewOf = (cnt, hp, n, boss) => ({ cnt, hp, f: cnt * hp, boss, start: cnt * hp / n });
export const CREW = [null, crewOf(1, 1, 1, 1), crewOf(1.3, 1.2, 2, 1.5), crewOf(1.5, 1.3, 3, 1.5), crewOf(1.7, 1.4, 4, 1.3)];
export const PREP_TICKS = T(10), GROUP_GAP = 2, SELL = 0.6, SLOW_FLOOR = 1, CLEAR_WAVE = 12, BASE_HP = 20;

// 길 정보: 구간 길이와 누적 거리
export function pathInfo(path) {
  const seg = []; let len = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, az] = path[i], [bx, bz] = path[i + 1], l = Math.abs(bx - ax) + Math.abs(bz - az);   // 길은 가로·세로뿐
    seg.push({ ax, az, bx, bz, l, at: len }); len += l;
  }
  return { seg, len };
}
export function posAt(pi, d, out) {
  const s = pi.seg; let i = 0;
  if (d <= 0) { out[0] = s[0].ax; out[1] = s[0].az; out[2] = 0; return out; }
  while (i < s.length - 1 && d > s[i].at + s[i].l) i++;
  const g = s[i], f = Math.min(1, (d - g.at) / g.l);
  out[0] = g.ax + (g.bx - g.ax) * f; out[1] = g.az + (g.bz - g.az) * f; out[2] = i; return out;
}

// 12웨이브 뒤(무한)의 웨이브: 앞 웨이브를 돌려 쓰면서 점점 세져요
function endlessWave(map, n) {
  const k = n - CLEAR_WAVE, bossWave = k % 5 === 0, base = map.waves[bossWave ? 11 : 6 + ((k - 1) % 5)];
  return { bonus: 70 + k * 2, g: base.g, x: base.x, grow: Math.pow(1.11, k), more: 1 + k * 0.04 };
}
export function waveOf(st, n) {
  const map = MAPS[st.map];
  return n <= CLEAR_WAVE ? map.waves[n - 1] : endlessWave(map, n);
}
// 이번 웨이브의 생성 순서표: [틱, 종류, 체력]
export function schedule(st, n) {
  const w = waveOf(st, n), D = DIFFS[st.diff], C = CREW[st.crew], q = [];
  const cm = D.cnt * C.cnt * (w.more || 1), grow = w.grow || 1;
  let t0 = 0;
  const add = (g, start) => {
    const [k, c, iv] = g, E = ENEMIES[k];
    const count = E.boss ? c : Math.max(1, Math.round(c * cm)), gap = E.boss ? iv : iv / (cm > 1 ? Math.sqrt(cm) : 1);
    const hp = Math.max(1, Math.round(E.hp * grow * (E.boss ? D.boss * C.boss : D.hp * C.hp)));
    for (let i = 0; i < count; i++) q.push([Math.ceil((start + i * gap) / TICK - 1e-9), k, hp]);
    return start + (count - 1) * gap;
  };
  for (const g of w.g) t0 = add(g, t0) + GROUP_GAP;
  if (D.fly && w.x) for (const g of w.x) add(g, 3);
  q.sort((a, b) => a[0] - b[0]);
  return q;
}

// 새 판. players: 사람 수(1~4)
export function newMatch(opt) {
  const crew = Math.max(1, Math.min(4, opt.crew || 1)), D = DIFFS[opt.diff] || DIFFS.easy, mapId = opt.map || 'ice';
  const st = {
    map: mapId, diff: opt.diff in DIFFS ? opt.diff : 'easy', crew, crew0: crew,
    tick: 0, phase: 'prep', wave: 0, prep: -1, hp: BASE_HP, nextId: 1, wt: 0,
    pl: [], pads: {}, en: [], q: [], qi: 0, bonus: 0,
    kills: 0, leaks: 0, cleared: 0, clearHp: 0, endless: false, speedMul: D.spd
  };
  const start = Math.round(D.start * CREW[crew].start) * U;
  for (let i = 0; i < crew; i++) st.pl.push({ m: start, ready: false, gone: false, n: 0 });
  return st;
}
export const padList = st => MAPS[st.map].pads.slice(0, PAD_COUNT[st.crew0]);

// ── 설치 칸 ── 눈 타일(2m 칸, 짝수 좌표) 한 칸에 포탑 하나. 길·나무·바위·수정·기지 자리는 안 돼요.
// 꾸밈(나무 등)도 여기서 정해요. 모든 기기가 같은 칸을 막아야 하니까 정수 난수만 써요.
export const CS = 2, FIELD = { x0: -16, x1: 48, z0: -16, z1: 36 }, BUILD = { x0: -4, x1: 36, z0: -6, z1: 26 };
export const DECO = ['tree', 'tree-double', 'tree-quad', 'rock', 'crystal', 'hill'];
export const cellId = (x, z) => x + ',' + z;
const _cells = {};
export function cellsOf(mapId) {
  if (_cells[mapId]) return _cells[mapId];
  const P = MAPS[mapId].path, road = new Set(), deco = new Map(), keep = new Set();
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = Math.sign(bx - ax), dz = Math.sign(bz - az), n = (Math.abs(bx - ax) + Math.abs(bz - az)) / CS;
    for (let k = 0; k <= n; k++) road.add(cellId(ax + dx * CS * k, az + dz * CS * k));
  }
  const [sx, sz] = P[0], [ex, ez] = P[P.length - 1];
  road.add(cellId(sx - CS, sz));
  for (let x = sx - 4 * CS; x <= sx - CS; x += CS) for (let z = sz - 2 * CS; z <= sz + 2 * CS; z += CS) keep.add(cellId(x, z));     // 입구 둘레
  for (let x = ex; x <= ex + 3 * CS; x += CS) for (let z = ez - 2 * CS; z <= ez + 2 * CS; z += CS) keep.add(cellId(x, z));         // 기지 둘레
  let seed = 20261213 + mapId.length * 7919;
  const rnd = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed % 1000; };
  for (let x = FIELD.x0; x <= FIELD.x1; x += CS) for (let z = FIELD.z0; z <= FIELD.z1; z += CS) {
    const t = rnd(), ry = rnd() % 4, id = cellId(x, z);
    if (road.has(id) || keep.has(id)) continue;
    const inside = x >= BUILD.x0 && x <= BUILD.x1 && z >= BUILD.z0 && z <= BUILD.z1, q = inside ? 80 : 300;
    if (t >= q) continue;
    const u = t * 100 / q;
    deco.set(id, [u < 30 ? 0 : u < 50 ? 1 : u < 62 ? 2 : u < 76 ? 3 : u < 88 ? 4 : 5, ry]);
  }
  const free = new Set();
  for (let x = BUILD.x0; x <= BUILD.x1; x += CS) for (let z = BUILD.z0; z <= BUILD.z1; z += CS) { const id = cellId(x, z); if (!road.has(id) && !keep.has(id) && !deco.has(id)) free.add(id); }
  return (_cells[mapId] = { road, deco, keep, free });
}
// 칸 이름 → [x, z]. 설치할 수 없는 칸이면 null
export function cellXY(mapId, id) {
  if (typeof id !== 'string' || !cellsOf(mapId).free.has(id)) return null;
  const i = id.indexOf(','); return [+id.slice(0, i), +id.slice(i + 1)];
}
// 길을 많이 덮는 칸부터 n개 (봇·안내용). r = 사거리
export function bestCells(mapId, n, r) {
  const pi = pathInfo(MAPS[mapId].path), out = [], v = [0, 0], r2 = (r || 6) * (r || 6);
  for (const id of cellsOf(mapId).free) {
    const [x, z] = cellXY(mapId, id); let c = 0;
    for (let d = 0; d <= pi.len; d += 0.5) { posAt(pi, d, v); if ((v[0] - x) * (v[0] - x) + (v[1] - z) * (v[1] - z) <= r2) c++; }
    out.push([id, x, z, c]);
  }
  out.sort((a, b) => b[3] - a[3] || (a[0] < b[0] ? -1 : 1));
  return out.slice(0, n);
}
export const money = (st, p) => Math.floor(st.pl[p].m / U);
// 포탑의 지금 능력치
export function statOf(tw) {
  const d = TOWERS[tw.k];
  if (tw.lv === 3 && tw.br === 'b') return Object.assign({}, d, d.br.b);
  return Object.assign({}, d, d.lv[tw.lv - 1]);
}
export function upCost(tw, br) {
  const d = TOWERS[tw.k];
  if (tw.lv >= 3) return -1;
  return tw.lv === 2 && br === 'b' ? d.br.b.cost : d.lv[tw.lv].cost;
}
export const sellValue = tw => Math.floor(tw.spent * SELL);
const active = st => st.pl.reduce((n, p) => n + (p.gone ? 0 : 1), 0);
function pay(st, amount) {          // 팀이 번 돈을 남아 있는 사람끼리 똑같이
  const n = active(st); if (!n) return;
  const each = Math.round(amount * U / n);
  for (const p of st.pl) if (!p.gone) p.m += each;
}

// 명령. 틀린 명령은 조용히 무시해요(모든 기기가 똑같이 무시해야 하니까요). 돌려주는 값: 됐으면 true
export function command(st, c, ev) {
  const P = st.pl[c.p]; if (!P || P.gone) return false;
  if (st.phase === 'lost') return false;
  const map = MAPS[st.map];
  switch (c.t) {
    case 'place': {
      if (st.pads[c.pad] || !TOWERS[c.k]) return false;
      const ref = st.diff === 'ref' ? map.padsRef.find(p => p[0] === c.pad) : null;
      const xy = st.diff === 'ref' ? (ref ? [ref[1], ref[2]] : null) : cellXY(st.map, c.pad);
      if (!xy) return false;
      if (P.n >= TOWER_CAP[st.crew0]) return false;
      const cost = TOWERS[c.k].lv[0].cost;
      if (P.m < cost * U) return false;
      P.m -= cost * U; P.n++;
      st.pads[c.pad] = { k: c.k, lv: 1, br: '', o: c.p, spent: cost, cd: 0, mode: TOWERS[c.k].mode, aim: 0, x: xy[0], z: xy[1] };
      if (ev) ev.push({ e: 'place', pad: c.pad, p: c.p });
      return true;
    }
    case 'up': {
      const tw = st.pads[c.pad]; if (!tw || !mine(st, tw, c.p)) return false;
      const br = tw.lv === 2 ? (c.br === 'b' ? 'b' : 'a') : '', cost = upCost(tw, br);
      if (cost < 0 || P.m < cost * U) return false;
      P.m -= cost * U; tw.lv++; tw.br = br; tw.spent += cost;
      if (ev) ev.push({ e: 'up', pad: c.pad, p: c.p });
      return true;
    }
    case 'sell': {
      const tw = st.pads[c.pad]; if (!tw || !mine(st, tw, c.p)) return false;
      P.m += sellValue(tw) * U; if (st.pl[tw.o] && !st.pl[tw.o].gone) st.pl[tw.o].n--;
      delete st.pads[c.pad];
      if (ev) ev.push({ e: 'sell', pad: c.pad, p: c.p });
      return true;
    }
    case 'mode': {
      const tw = st.pads[c.pad]; if (!tw || !mine(st, tw, c.p)) return false;
      tw.mode = c.m === 'strong' ? 'strong' : 'first'; return true;
    }
    case 'give': {
      const to = st.pl[c.to], a = Math.floor(+c.a || 0);
      if (!to || to.gone || c.to === c.p || a <= 0 || P.m < a * U) return false;
      P.m -= a * U; to.m += a * U;
      if (ev) ev.push({ e: 'give', p: c.p, to: c.to, a });
      return true;
    }
    case 'ready': {
      if (st.phase !== 'prep') return false;
      P.ready = true; return true;
    }
    case 'endless': {
      if (st.phase !== 'clear') return false;
      st.endless = true; st.phase = 'prep'; st.prep = PREP_TICKS;
      for (const p of st.pl) p.ready = false;
      return true;
    }
    case 'leave': {
      P.gone = true;
      const rest = st.pl.filter(p => !p.gone);
      if (rest.length) { const each = Math.floor(P.m / rest.length); for (const p of rest) p.m += each; }
      P.m = 0;
      if (ev) ev.push({ e: 'leave', p: c.p });
      return true;
    }
  }
  return false;
}
// 내 포탑이거나, 주인이 나간 포탑
const mine = (st, tw, p) => tw.o === p || !st.pl[tw.o] || st.pl[tw.o].gone;

function startWave(st, ev) {
  st.wave++; st.phase = 'wave'; st.wt = 0;
  const n = active(st); if (n && n !== st.crew && st.crew0 > 1) st.crew = Math.max(1, n);   // 나간 사람만큼 다음 웨이브부터 줄어요
  st.q = schedule(st, st.wave); st.qi = 0; st.bonus = waveOf(st, st.wave).bonus;
  for (const id in st.pads) if (st.pads[id]) st.pads[id].cd = 0;
  for (const p of st.pl) p.ready = false;
  if (ev) ev.push({ e: 'wave', n: st.wave });
}

const _p = [0, 0, 0];
// 한 틱. ev 를 주면 화면에 쓸 사건(발사·처치·통과)을 담아 줘요
export function step(st, pi, ev) {
  st.tick++;
  if (st.phase === 'lost' || st.phase === 'clear') return;
  if (st.phase === 'prep') {
    const act = st.pl.filter(p => !p.gone);
    if (!act.length) return;
    const all = act.every(p => p.ready);
    if (st.prep > 0) st.prep--;
    if (all || st.prep === 0) startWave(st, ev); else return;
  }
  // 1) 생성
  while (st.qi < st.q.length && st.q[st.qi][0] <= st.wt) {
    const [, k, hp] = st.q[st.qi++];
    st.en.push({ id: st.nextId++, k, hp, mhp: hp, d: 0, sf: 0, st: 0 });
  }
  // 2) 이동·통과
  const len = pi.len;
  for (let i = 0; i < st.en.length; i++) {
    const e = st.en[i], E = ENEMIES[e.k];
    let v = E.spd * st.speedMul;
    if (e.st > 0) { v *= 1 - e.sf * (E.slowMul || 1); e.st--; if (e.st === 0) e.sf = 0; }
    e.d += v * TICK;
    if (e.d >= len) {
      st.hp -= E.leak; st.leaks++; e.hp = 0; e.out = 1;
      if (ev) ev.push({ e: 'leak', k: e.k, dmg: E.leak });
    }
  }
  if (st.en.some(e => e.out)) st.en = st.en.filter(e => !e.out);
  if (st.hp <= 0) { st.hp = 0; st.phase = 'lost'; if (ev) ev.push({ e: 'lost' }); return; }
  // 3) 사격 (받침대 이름순)
  if (st.en.length) {
    const ids = Object.keys(st.pads).sort();
    for (const id of ids) {
      const tw = st.pads[id]; if (!tw) continue;
      if (tw.cd > 0) { tw.cd--; if (tw.cd > 0) continue; }
      const S = statOf(tw), r2 = S.rng * S.rng;
      let best = null, bx = 0, bz = 0;
      for (const e of st.en) {
        if (e.hp <= 0) continue;
        if (S.ground && ENEMIES[e.k].fly) continue;
        posAt(pi, e.d, _p);
        const dx = _p[0] - tw.x, dz = _p[1] - tw.z;
        if (dx * dx + dz * dz > r2 + 1e-9) continue;
        if (!best || (tw.mode === 'strong'
            ? (e.hp > best.hp || (e.hp === best.hp && (e.d > best.d || (e.d === best.d && e.id < best.id))))
            : (e.d > best.d || (e.d === best.d && e.id < best.id)))) { best = e; bx = _p[0]; bz = _p[1]; }
      }
      if (!best) continue;
      tw.cd = S.per; tw.aim = best.id;
      const hits = [best];
      if (S.splash) {
        const near = [];
        for (const e of st.en) {
          if (e === best || e.hp <= 0) continue;
          if (S.ground && ENEMIES[e.k].fly) continue;
          posAt(pi, e.d, _p);
          const dx = _p[0] - bx, dz = _p[1] - bz, dd = dx * dx + dz * dz;
          if (dd <= S.splash * S.splash + 1e-9) near.push([dd, e.id, e]);
        }
        near.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        for (let i = 0; i < near.length && hits.length < S.max; i++) hits.push(near[i][2]);
      }
      for (const e of hits) {
        const E = ENEMIES[e.k];
        const dmg = S.pierce ? S.dmg : Math.max(SLOW_FLOOR, S.dmg - E.arm);
        e.hp -= dmg;
        if (S.slow && S.slow >= e.sf) { e.sf = S.slow; e.st = TOWERS.ice.slowDur; }
        if (e.hp <= 0) { st.kills++; pay(st, E.pay * CREW[st.crew].hp); if (ev) ev.push({ e: 'kill', id: e.id, k: e.k, d: e.d }); }
      }
      if (ev) ev.push({ e: 'shot', pad: id, k: tw.k, br: tw.br, lv: tw.lv, ids: hits.map(e => e.id), x: bx, z: bz });
    }
    if (st.en.some(e => e.hp <= 0)) st.en = st.en.filter(e => e.hp > 0);
  }
  st.wt++;
  // 4) 끝났는지
  if (st.qi >= st.q.length && !st.en.length) {
    pay(st, st.bonus * CREW[st.crew].f);
    st.cleared = st.wave;
    if (ev) ev.push({ e: 'waveEnd', n: st.wave });
    if (st.wave === CLEAR_WAVE && !st.endless) { st.phase = 'clear'; st.clearHp = st.hp; if (ev) ev.push({ e: 'clear' }); }
    else { st.phase = 'prep'; st.prep = PREP_TICKS; }
  }
}
export const starsOf = hp => hp >= 18 ? 3 : hp >= 10 ? 2 : 1;
