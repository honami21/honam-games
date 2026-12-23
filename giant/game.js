// 거인의 습격 · 게임 본체 (첫 미리보기: 성벽, 거인, 자동 공격, 금화, 뽑기)
import * as THREE from './three.module.min.js';

const $ = id => document.getElementById(id);
const TOUCH = matchMedia('(pointer:coarse)').matches;
const QS = new URLSearchParams(location.search);
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = (a, b) => a + Math.random() * (b - a);

// ───────── 수치 ─────────
const WALL_H = 10, WALL_LEN = 64, RAMP_W = 9;      // 성벽 높이, 길이, 위쪽 통로 너비
const SPAWN_Z = -170, WALL_Z = -4;                 // 거인이 나타나는 곳, 닿으면 지는 곳
const WALK_SEC = 30;                                // 거인이 성벽까지 걸어오는 시간
const TIERS = [
  { name: '나무', col: 0x9a6b3c, css: '#d9a066', mul: 1, price: 1, mat: 1 },
  { name: '강철', col: 0x9fb2c4, css: '#c5d6e6', mul: 3, price: 8, mat: 3 },
  { name: '용암', col: 0xe2572c, css: '#ff8a5c', mul: 9, price: 64, mat: 10 },
  { name: '천둥', col: 0x6fd6ff, css: '#8fe3ff', mul: 27, price: 512, mat: 30 },
];
const NAMES = ['새총', '투창대', '석궁', '투석기', '쇠뇌포', '화포', '연발 석궁', '쇠사슬 작살', '대포', '벼락 종', '용의 숨결', '수호 거인'];
const RATES = [1.6, 1.0, 1.2, 0.5, 0.8, 0.7, 3.0, 0.6, 0.5, 0.9, 2.0, 0.4];
const WEAPONS = NAMES.map((name, i) => ({ name, rate: RATES[i], dps: 4 * Math.pow(1.8, i), price: 15 * Math.pow(3.2, i) }));
const LV_MUL = 1.2;
const waveHP = w => 60 * Math.pow(1.12, w - 1);     // 웨이브 전체 체력
const waveGold = w => 18 * Math.pow(1.12, w - 1);   // 웨이브 전체 금화
const isBoss = w => w % 20 === 0;

function fmt(n) {
  if (n < 1000) return String(Math.floor(n));
  const u = ['K', 'M', 'B', 'T', 'Qa', 'Qi'];
  let i = -1;
  while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; }
  return (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : Math.floor(n)) + u[i];
}

// ───────── 저장 ─────────
const KEY = 'giant-save';
let S = { gold: 0, pile: 0, wave: 1, best: 0, own: { 0: { t: 0, lv: 1, m: 0 } }, offer: null };
try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && j.own) S = Object.assign(S, j); } catch (_) {}
if (QS.has('wave')) S.wave = Math.max(1, +QS.get('wave') | 0);
if (QS.has('gold')) S.gold = +QS.get('gold') || 0;
let saveT = 0;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) {} };

const wDps = i => { const o = S.own[i]; return o ? WEAPONS[i].dps * TIERS[o.t].mul * Math.pow(LV_MUL, o.lv - 1) : 0; };
const totalDps = () => WEAPONS.reduce((a, _, i) => a + wDps(i), 0);
const needMat = lv => 2 + lv;

// ───────── 장면 ─────────
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !TOUCH, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, TOUCH ? 1.5 : 2));
const scene = new THREE.Scene();
const SKY = 0xe9a36b;
scene.background = new THREE.Color(SKY);
scene.fog = new THREE.Fog(SKY, 90, 330);
const cam = new THREE.PerspectiveCamera(72, 1, 0.2, 600);
scene.add(new THREE.HemisphereLight(0xffe2c0, 0x4a3a30, 1.5));
const sun = new THREE.DirectionalLight(0xffd0a0, 1.9);
sun.position.set(50, 90, 110);
scene.add(sun);

const M = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c, flatShading: true }, o));
const BOX = new THREE.BoxGeometry(1, 1, 1);
function box(parent, mat, w, h, d, x, y, z) {
  const m = new THREE.Mesh(BOX, mat);
  m.scale.set(w, h, d); m.position.set(x, y, z);
  parent.add(m); return m;
}

// 땅, 길, 먼 산
{
  const g = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), M(0x6f7a45));
  g.rotation.x = -Math.PI / 2; scene.add(g);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(56, 420), M(0x8c7556));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.05, -205); scene.add(road);
  const mm = M(0x7c6a62), ms = M(0x5f7048);
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1, h = rnd(40, 110);
    const c = new THREE.Mesh(new THREE.ConeGeometry(h * 0.8, h, 5), i % 3 ? mm : ms);
    c.position.set(side * (95 + h * 0.6 + rnd(0, 170)), h / 2 - 2, rnd(-460, -20)); c.rotation.y = rnd(0, 3); scene.add(c);
  }
  const tm = M(0x3f5a34), tk = M(0x5a4030);
  for (let i = 0; i < 70; i++) {
    const side = i % 2 ? 1 : -1, x = side * rnd(34, 120), z = rnd(-300, 30), s = rnd(0.8, 1.6);
    const t = new THREE.Mesh(new THREE.ConeGeometry(2.6 * s, 8 * s, 6), tm); t.position.set(x, 5 * s + 1, z); scene.add(t);
    box(scene, tk, 0.8 * s, 2.4, 0.8 * s, x, 1.2, z);
  }
}
// 성벽
const wallG = new THREE.Group(); scene.add(wallG);
{
  const st = M(0xb7a58c), st2 = M(0x9c8a73), fl = M(0x8a7a66);
  box(wallG, st, WALL_LEN + 80, WALL_H, RAMP_W + 2, 0, WALL_H / 2, RAMP_W / 2 - 1);
  box(wallG, fl, WALL_LEN + 80, 0.2, RAMP_W, 0, WALL_H + 0.1, RAMP_W / 2);
  for (let x = -WALL_LEN / 2 - 38; x <= WALL_LEN / 2 + 38; x += 4) box(wallG, st2, 2, 1.3, 1.2, x, WALL_H + 0.65, -1.4);   // 앞쪽 톱니
  box(wallG, st2, WALL_LEN + 80, 0.5, 1.2, 0, WALL_H + 0.25, -1.4);
  box(wallG, st2, WALL_LEN + 80, 1.1, 0.8, 0, WALL_H + 0.55, RAMP_W + 0.2);                                                 // 뒤쪽 난간
  for (const sx of [-1, 1]) {                                                                                               // 양 끝 탑
    box(wallG, st2, 12, WALL_H + 9, 14, sx * (WALL_LEN / 2 + 8), (WALL_H + 9) / 2, RAMP_W / 2);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(10, 9, 4), M(0x8c4a3a)); roof.position.set(sx * (WALL_LEN / 2 + 8), WALL_H + 13.5, RAMP_W / 2); roof.rotation.y = Math.PI / 4; wallG.add(roof);
  }
}
// 뽑기 상자, 금화 더미
const BOX_POS = new THREE.Vector3(-14, WALL_H + 0.2, RAMP_W - 2.2);
const PILE_POS = new THREE.Vector3(14, WALL_H + 0.2, RAMP_W - 2.2);
const chest = new THREE.Group(); chest.position.copy(BOX_POS); scene.add(chest);
box(chest, M(0x7a4a22), 2.4, 1.3, 1.6, 0, 0.65, 0);
const lid = new THREE.Group(); lid.position.set(0, 1.3, -0.8); chest.add(lid);
box(lid, M(0x9a6030), 2.5, 0.5, 1.7, 0, 0.25, 0.8);
box(chest, M(0xffd85a), 0.4, 0.5, 0.1, 0, 1.1, 0.83);
const chestGlow = new THREE.PointLight(0xffd85a, 0, 12); chestGlow.position.set(0, 2.2, 0); chest.add(chestGlow);
const pile = new THREE.Group(); pile.position.copy(PILE_POS); scene.add(pile);
box(pile, M(0x5a4634), 3.2, 0.3, 3.2, 0, 0.15, 0);
const COIN_G = new THREE.CylinderGeometry(0.35, 0.35, 0.12, 10), COIN_M = M(0xffc830, { emissive: 0x6a4a00 });
const pileCoins = [];
for (let i = 0; i < 40; i++) {
  const c = new THREE.Mesh(COIN_G, COIN_M); const a = i * 2.4, r = 0.25 + (i % 7) * 0.18;
  c.position.set(Math.cos(a) * r, 0.36 + Math.floor(i / 7) * 0.13, Math.sin(a) * r); c.visible = false; pile.add(c); pileCoins.push(c);
}

// ───────── 성벽 무기 ─────────
const slots = [];
function buildWeapon(i) {
  const o = S.own[i], g = new THREE.Group(), tm = M(TIERS[o.t].col, o.t >= 2 ? { emissive: TIERS[o.t].col, emissiveIntensity: 0.35 } : {}), dk = M(0x3a3028);
  const s = 0.8 + i * 0.07, head = new THREE.Group(); head.position.y = 1.1 * s; g.add(head);
  box(g, dk, 1.6 * s, 0.5 * s, 1.6 * s, 0, 0.25 * s, 0); box(g, dk, 0.5 * s, 0.9 * s, 0.5 * s, 0, 0.7 * s, 0);
  if (i === 0) { box(head, tm, 0.15, 1.0, 0.15, -0.35, 0.5, 0); box(head, tm, 0.15, 1.0, 0.15, 0.35, 0.5, 0); box(head, tm, 0.85, 0.15, 0.15, 0, 0, 0); }
  else if (i === 1 || i === 7) { box(head, tm, 0.5 * s, 0.5 * s, 1.4 * s, 0, 0.2, 0); box(head, M(0xdddddd), 0.12, 0.12, 2.8 * s, 0, 0.3, -1.0 * s); }
  else if (i === 2 || i === 4 || i === 6) { box(head, tm, 0.4 * s, 0.35 * s, 2.2 * s, 0, 0.2, -0.3); box(head, tm, 2.4 * s, 0.2 * s, 0.25 * s, 0, 0.25, -1.1 * s); if (i === 6) box(head, dk, 0.7 * s, 0.7 * s, 0.9 * s, 0, 0.75, 0); }
  else if (i === 3) { box(head, tm, 1.4 * s, 0.3, 2.2 * s, 0, 0, 0); const arm = box(head, tm, 0.25, 0.25, 2.6 * s, 0, 0.9, 0.2); arm.rotation.x = 0.7; box(head, dk, 0.7, 0.5, 0.7, 0, 1.75, 1.2); }
  else if (i === 9) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.4 * s, 0.9 * s, 1.4 * s, 8), tm); b.position.y = 1.0; head.add(b); box(head, dk, 0.2, 2.6, 0.2, -1.1 * s, 0.9, 0); box(head, dk, 0.2, 2.6, 0.2, 1.1 * s, 0.9, 0); box(head, dk, 2.4 * s, 0.2, 0.2, 0, 2.2, 0); }
  else if (i === 10) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.8 * s, 2.6 * s, 5), tm); c.rotation.x = -Math.PI / 2; c.position.set(0, 0.5, -0.8); head.add(c); box(head, M(0xffd85a), 0.2, 0.2, 0.2, -0.4, 0.9, 0.1); box(head, M(0xffd85a), 0.2, 0.2, 0.2, 0.4, 0.9, 0.1); }
  else if (i === 11) { box(head, tm, 1.6, 2.4, 1.0, 0, 1.6, 0); box(head, tm, 1.0, 1.0, 1.0, 0, 3.4, 0); box(head, tm, 0.5, 2.2, 0.5, -1.1, 1.6, 0); box(head, tm, 0.5, 2.2, 0.5, 1.1, 1.6, 0); box(head, tm, 0.6, 1.6, 0.6, -0.45, -0.3, 0); box(head, tm, 0.6, 1.6, 0.6, 0.45, -0.3, 0); }
  else { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.3 * s, 0.42 * s, 2.6 * s, 8), tm); c.rotation.x = Math.PI / 2; c.position.set(0, 0.3, -0.9 * s); head.add(c); box(head, dk, 0.9 * s, 0.7 * s, 1.0 * s, 0, 0.2, 0.3); }
  g.userData.head = head; return g;
}
function placeWeapons() {
  for (const s of slots) scene.remove(s.g);
  slots.length = 0;
  const ids = Object.keys(S.own).map(Number).sort((a, b) => a - b), n = ids.length;
  ids.forEach((i, k) => {
    const g = buildWeapon(i); g.position.set((k - (n - 1) / 2) * Math.min(5, (WALL_LEN - 8) / Math.max(1, n - 1)), WALL_H + 0.2, 0.6);
    scene.add(g); slots.push({ i, g, cd: Math.random() });
  });
  $('hDps').textContent = fmt(totalDps());
}

// ───────── 거인 ─────────
const SKIN = [0xd9a58a, 0xcf9a80, 0xe0b49a, 0xc48e76], HAIR = [0x3a2a20, 0x5a4030, 0x2a2420, 0x8a6a40];
const giants = [];
const HPB_G = new THREE.PlaneGeometry(1, 1), HPB_BG = new THREE.MeshBasicMaterial({ color: 0x1a1410, fog: false }), HPB_FG = new THREE.MeshBasicMaterial({ color: 0xe2574c, fog: false });
function makeGiant(h, hp, gold, boss) {
  const g = new THREE.Group(), u = h / 10, sk = M(boss ? 0xb0584a : SKIN[Math.random() * 4 | 0]), hr = M(HAIR[Math.random() * 4 | 0]), mo = M(0x3a1814), ey = M(boss ? 0xffe040 : 0xf4f0e8, boss ? { emissive: 0xffa000 } : {});
  const body = new THREE.Group(); g.add(body);
  const leg = sx => { const p = new THREE.Group(); p.position.set(sx * 0.95 * u, 4.6 * u, 0); body.add(p); box(p, sk, 1.25 * u, 4.6 * u, 1.3 * u, 0, -2.3 * u, 0); box(p, sk, 1.3 * u, 0.6 * u, 2.0 * u, 0, -4.4 * u, -0.4 * u); return p; };
  const arm = sx => { const p = new THREE.Group(); p.position.set(sx * 2.2 * u, 8.0 * u, 0); body.add(p); box(p, sk, 1.0 * u, 4.4 * u, 1.0 * u, 0, -2.0 * u, 0); box(p, sk, 1.2 * u, 1.1 * u, 1.2 * u, 0, -4.5 * u, 0); return p; };
  const lL = leg(-1), lR = leg(1), aL = arm(-1), aR = arm(1);
  box(body, sk, 3.4 * u, 3.9 * u, 1.9 * u, 0, 6.5 * u, 0);
  box(body, sk, 2.6 * u, 0.8 * u, 1.6 * u, 0, 4.5 * u, 0);
  const head = new THREE.Group(); head.position.set(0, 9.3 * u, -0.2 * u); body.add(head);
  box(head, sk, 2.0 * u, 2.1 * u, 2.0 * u, 0, 0, 0);
  box(head, hr, 2.15 * u, 0.7 * u, 2.15 * u, 0, 0.9 * u, 0.05 * u);
  box(head, ey, 0.42 * u, 0.3 * u, 0.1 * u, -0.5 * u, 0.2 * u, -1.02 * u); box(head, ey, 0.42 * u, 0.3 * u, 0.1 * u, 0.5 * u, 0.2 * u, -1.02 * u);
  box(head, mo, 1.3 * u, 0.42 * u, 0.1 * u, 0, -0.55 * u, -1.02 * u);                     // 크게 벌린 입
  box(head, M(0xf0ead8), 1.1 * u, 0.14 * u, 0.12 * u, 0, -0.4 * u, -1.03 * u);
  const bar = new THREE.Group(); bar.position.y = h * 1.14; g.add(bar);
  const bw = Math.max(5, h * 0.42); const bg = new THREE.Mesh(HPB_G, HPB_BG); bg.scale.set(bw + 0.4, 1.0, 1); bar.add(bg);
  const fg = new THREE.Mesh(HPB_G, HPB_FG); fg.scale.set(bw, 0.6, 1); fg.position.z = 0.02; bar.add(fg);
  g.rotation.y = Math.PI;                                                                   // 성벽(+z)을 보게
  scene.add(g);
  return { g, body, lL, lR, aL, aR, head, bar, fg, bw, h, hp, max: hp, gold, boss, ph: Math.random() * 6, dead: 0, stepAt: 0, spd: 0 };
}

// ───────── 웨이브 ─────────
let waveHpAll = 1, waveLeft = 0, waveState = 'rest', restT = 1.2, stuck = 0;
function startWave() {
  const w = S.wave, boss = isBoss(w), n = boss ? 1 : Math.min(9, 3 + Math.floor(w / 5));
  const all = waveHP(w) * (boss ? 4 : 1), gold = waveGold(w) * (boss ? 4 : 1);
  waveHpAll = all; waveLeft = all;
  for (let k = 0; k < n; k++) {
    const h = boss ? 46 : rnd(13, 19) + Math.min(8, w * 0.05);
    const t = makeGiant(h, all / n, gold / n, boss);
    t.g.position.set(boss ? 0 : (k - (n - 1) / 2) * (44 / Math.max(1, n - 1)) + rnd(-1.5, 1.5), 0, SPAWN_Z - (boss ? 0 : rnd(0, 26)));
    t.spd = (WALL_Z - SPAWN_Z) / WALK_SEC * (boss ? 0.8 : rnd(0.95, 1.05));
    giants.push(t);
  }
  waveState = 'fight';
  $('hWave').textContent = w;
  say(boss ? '보스 거인 등장' : '웨이브 ' + w);
}
function clearGiants() { for (const t of giants) scene.remove(t.g); giants.length = 0; }
function endWave(win) {
  if (win) { S.best = Math.max(S.best, S.wave); S.wave++; stuck = 0; }
  else { clearGiants(); S.wave = Math.max(1, S.wave - 1); stuck++; shake = 1.6; boom(60, 0.9); say('성벽이 뚫렸습니다'); }
  $('hBest').textContent = S.best; waveState = 'rest'; restT = win ? 1.6 : 3; save();
}

// ───────── 투사체, 금화 ─────────
const shots = [], SHOT_G = new THREE.SphereGeometry(0.35, 6, 5);
const SHOT_M = TIERS.map(t => new THREE.MeshBasicMaterial({ color: t.col === 0x9a6b3c ? 0xfff0c0 : t.col, fog: false }));
function fire(slot, t, dmg) {
  const m = new THREE.Mesh(SHOT_G, SHOT_M[S.own[slot.i].t]); const sc = 0.7 + slot.i * 0.12; m.scale.setScalar(sc);
  m.position.copy(slot.g.position); m.position.y += 1.6; scene.add(m);
  shots.push({ m, t, dmg, a: m.position.clone(), k: 0, dur: clamp(m.position.distanceTo(t.g.position) / 150, 0.12, 0.9) });
  const h = slot.g.userData.head; h.position.z = 0.35;
}
const coins = [];
function dropGold(t) {
  const n = t.boss ? 14 : 3;
  for (let k = 0; k < n; k++) {
    const m = new THREE.Mesh(COIN_G, COIN_M); m.scale.setScalar(t.boss ? 3 : 2);
    m.position.set(t.g.position.x + rnd(-3, 3), t.h * 0.5, t.g.position.z + rnd(-3, 3)); scene.add(m);
    coins.push({ m, a: m.position.clone(), k: -k * 0.06, v: t.gold / n });
  }
}

// ───────── 소리 (모두 합성) ─────────
let AC = null;
function boom(f, vol) {
  if (!AC) return;
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
  o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.4, t + 0.35);
  g.gain.setValueAtTime(vol * 0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + 0.5);
}
function ping(f) {
  if (!AC) return;
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
  o.type = 'triangle'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + 0.3);
}

// ───────── 조작 ─────────
const me = { x: 0, z: RAMP_W - 3, yaw: 0, pitch: 0.05 };
const keys = {};
let started = false, shake = 0, modal = false;
const locked = () => document.pointerLockElement === canvas;
const lockNow = () => { if (TOUCH || locked() || modal || !started) return; try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (_) {} };
addEventListener('keydown', e => { keys[e.code] = 1; if (e.code === 'KeyE' && started && !modal) interact(); });
addEventListener('keyup', e => { keys[e.code] = 0; });
canvas.addEventListener('click', lockNow);
document.addEventListener('mousemove', e => { if (!locked()) return; me.yaw -= e.movementX * 0.0023; me.pitch = clamp(me.pitch - e.movementY * 0.0023, -1.2, 1.3); });
const joy = { id: -1, x: 0, y: 0, cx: 0, cy: 0 }, look = { id: -1, x: 0, y: 0 };
if (TOUCH) {
  const J = $('joy'), K = $('joyKnob');
  J.addEventListener('touchstart', e => { const t = e.changedTouches[0], r = J.getBoundingClientRect(); joy.id = t.identifier; joy.cx = r.left + r.width / 2; joy.cy = r.top + r.height / 2; e.preventDefault(); }, { passive: false });
  addEventListener('touchmove', e => {
    for (const t of e.changedTouches) {
      if (t.identifier === joy.id) { joy.x = clamp((t.clientX - joy.cx) / 50, -1, 1); joy.y = clamp((t.clientY - joy.cy) / 50, -1, 1); K.style.transform = `translate(${joy.x * 36}px,${joy.y * 36}px)`; }
      else if (t.identifier === look.id) { me.yaw -= (t.clientX - look.x) * 0.005; me.pitch = clamp(me.pitch - (t.clientY - look.y) * 0.005, -1.2, 1.3); look.x = t.clientX; look.y = t.clientY; }
    }
  }, { passive: false });
  canvas.addEventListener('touchstart', e => { const t = e.changedTouches[0]; if (look.id < 0) { look.id = t.identifier; look.x = t.clientX; look.y = t.clientY; } e.preventDefault(); }, { passive: false });
  addEventListener('touchend', e => { for (const t of e.changedTouches) { if (t.identifier === joy.id) { joy.id = -1; joy.x = joy.y = 0; K.style.transform = ''; } if (t.identifier === look.id) look.id = -1; } });
}

// ───────── 뽑기 ─────────
function roll() {
  const r = Math.min(0.75, 0.25 * (1 + 0.025 * S.best));
  let sum = 0; const ws = WEAPONS.map((_, i) => { const v = Math.pow(r, i); sum += v; return v; });
  let x = Math.random() * sum, i = 0; while (i < ws.length - 1 && (x -= ws[i]) > 0) i++;
  if (Object.keys(S.own).length === 1 && i === 0) i = 1;                               // 첫 뽑기는 새 무기
  let t = 0; const o = S.own[i];
  if (o) { const top = Math.min(3, o.t + 1); let s2 = 0; const ts = []; for (let k = 0; k <= top; k++) { ts.push(Math.pow(0.22, k)); s2 += ts[k]; } let y = Math.random() * s2; while (t < top && (y -= ts[t]) > 0) t++; }
  return { i, t };
}
function showOffer() {
  const f = S.offer, W = WEAPONS[f.i], T = TIERS[f.t], o = S.own[f.i], price = W.price * T.price;
  $('oName').innerHTML = (o ? W.name : '???') + (o ? '' : '<span class="new">신규</span>');
  $('oTier').textContent = T.name + ' 단계'; $('oTier').style.color = T.css;
  const dps = W.dps * T.mul;
  $('oRows').innerHTML = o
    ? (f.t > o.t ? `${TIERS[o.t].name}에서 ${T.name}(으)로 올라갑니다` : `레벨 재료 ${T.mat}개 (지금 레벨 ${o.lv}, ${o.m}/${needMat(o.lv)})`)
    : `공격력 ${fmt(dps)}<br>1초에 ${W.rate}번 공격`;
  $('oPrice').textContent = '금화 ' + fmt(price);
  const ok = S.gold >= price; $('oBuy').disabled = !ok;
  $('oNeed').textContent = ok ? '' : `모은 금화 ${Math.floor(S.gold / price * 100)}%`;
  modal = true; $('offer').classList.add('on'); if (locked()) document.exitPointerLock();
}
function closeOffer() { modal = false; $('offer').classList.remove('on'); lockNow(); }
$('oBuy').addEventListener('click', () => {
  const f = S.offer, price = WEAPONS[f.i].price * TIERS[f.t].price; if (!f || S.gold < price) return;
  S.gold -= price; let o = S.own[f.i];
  if (!o) { S.own[f.i] = { t: f.t, lv: 1, m: 0 }; say(WEAPONS[f.i].name + ' 획득'); }
  else if (f.t > o.t) { o.t = f.t; say(TIERS[f.t].name + ' ' + WEAPONS[f.i].name); }
  else { o.m += TIERS[f.t].mat; while (o.m >= needMat(o.lv)) { o.m -= needMat(o.lv); o.lv++; } say(WEAPONS[f.i].name + ' 레벨 ' + o.lv); }
  S.offer = null; ping(880); placeWeapons(); save(); closeOffer();
});
$('oSkip').addEventListener('click', () => { S.offer = null; save(); closeOffer(); });
$('oKeep').addEventListener('click', closeOffer);
let near = '';
function interact() {
  if (near === 'box') { if (!S.offer) { S.offer = roll(); lidOpen = 1; ping(660); save(); } showOffer(); }
}
$('hintBtn').addEventListener('click', interact);

let msgT = 0;
function say(s) { const m = $('msg'); m.textContent = s; m.classList.add('on'); msgT = 1.8; }

// ───────── 한 프레임 ─────────
let lidOpen = 0, last = performance.now();
const v3 = new THREE.Vector3();
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

function step(dt) {
  // 움직임 (성벽 위 통로 안에서만)
  let fx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x, fz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + joy.y;
  if (modal) fx = fz = 0;
  const l = Math.hypot(fx, fz); if (l > 1) { fx /= l; fz /= l; }
  const sp = 9 * dt, c = Math.cos(me.yaw), s = Math.sin(me.yaw);
  me.x = clamp(me.x + (fx * c + fz * s) * sp, -WALL_LEN / 2 + 1, WALL_LEN / 2 - 1);
  me.z = clamp(me.z + (-fx * s + fz * c) * sp, -0.2, RAMP_W - 0.8);

  // 웨이브
  if (waveState === 'rest') { restT -= dt; if (restT <= 0) startWave(); }
  let nearest = null, alive = 0, minD = 999;
  for (const t of giants) {
    if (t.dead) { t.dead += dt; t.body.rotation.x = -Math.min(1.5, t.dead * 1.6); t.g.position.y = -Math.max(0, t.dead - 1.2) * t.h * 0.5; continue; }
    alive++;
    t.g.position.z += t.spd * dt; t.ph += dt * (t.boss ? 1.5 : 2.6) * (15 / t.h + 0.5);
    const sw = Math.sin(t.ph) * 0.55;
    t.lL.rotation.x = sw; t.lR.rotation.x = -sw; t.aL.rotation.x = -sw * 0.7; t.aR.rotation.x = sw * 0.7;
    t.body.position.y = Math.abs(Math.cos(t.ph)) * t.h * 0.012; t.body.rotation.z = Math.sin(t.ph) * 0.04; t.body.rotation.x = 0.07;
    const d = WALL_Z - t.g.position.z; if (d < minD) { minD = d; nearest = t; }
    const stp = Math.floor(t.ph / Math.PI);
    if (stp !== t.stepAt) { t.stepAt = stp; const k = clamp(1 - d / 200, 0, 1) * (t.boss ? 1 : 0.4); if (k > 0.03) { shake = Math.max(shake, k * 0.55); boom(t.boss ? 42 : 70, k * 0.8); } }
    t.bar.quaternion.copy(cam.quaternion); t.bar.rotation.y -= Math.PI;                      // 몸이 180도 돌아 있어 되돌림
    if (d <= 0) { endWave(false); return; }
  }
  for (let k = giants.length - 1; k >= 0; k--) if (giants[k].dead > 3) { scene.remove(giants[k].g); giants.splice(k, 1); }
  if (waveState === 'fight' && alive === 0) endWave(true);

  // 무기
  for (const sl of slots) {
    const h = sl.g.userData.head; h.position.z *= 0.85;
    if (!nearest) continue;
    const W = WEAPONS[sl.i]; sl.cd -= dt;
    v3.copy(nearest.g.position).sub(sl.g.position); h.rotation.y = Math.atan2(-v3.x, -v3.z);
    if (sl.cd <= 0) { sl.cd += 1 / W.rate; let tg = nearest; if (slots.length > 2 && Math.random() < 0.35) { const liv = giants.filter(g => !g.dead); tg = liv[Math.random() * liv.length | 0]; } fire(sl, tg, wDps(sl.i) / W.rate); }
  }
  for (let k = shots.length - 1; k >= 0; k--) {
    const sh = shots[k]; sh.k += dt / sh.dur;
    v3.copy(sh.t.g.position); v3.y += sh.t.h * 0.7;
    sh.m.position.lerpVectors(sh.a, v3, Math.min(1, sh.k)); sh.m.position.y += Math.sin(Math.min(1, sh.k) * Math.PI) * 4;
    if (sh.k >= 1) {
      scene.remove(sh.m); shots.splice(k, 1); const t = sh.t;
      if (!t.dead) { const d = Math.min(t.hp, sh.dmg); t.hp -= d; waveLeft -= d; t.fg.scale.x = Math.max(0.001, t.bw * t.hp / t.max); t.fg.position.x = -(t.bw - t.fg.scale.x) / 2;
        if (t.hp <= 0) { t.dead = 0.001; t.bar.visible = false; dropGold(t); boom(50, 0.5); } }
    }
  }
  $('waveFill').style.width = clamp(waveLeft / waveHpAll, 0, 1) * 100 + '%';

  // 금화가 더미로 날아옴
  for (let k = coins.length - 1; k >= 0; k--) {
    const cn = coins[k]; cn.k += dt * 0.7; cn.m.rotation.x += dt * 6;
    if (cn.k < 0) continue;
    cn.m.position.lerpVectors(cn.a, PILE_POS, cn.k); cn.m.position.y += Math.sin(cn.k * Math.PI) * 26;
    if (cn.k >= 1) { scene.remove(cn.m); coins.splice(k, 1); S.pile += cn.v; }
  }
  const show = S.pile > 0 ? clamp(3 + Math.log10(1 + S.pile) * 5 | 0, 3, 40) : 0;
  for (let k = 0; k < 40; k++) pileCoins[k].visible = k < show;

  // 가까이 가면 줍기, 상자 열기
  const dp = Math.hypot(me.x - PILE_POS.x, me.z - PILE_POS.z), db = Math.hypot(me.x - BOX_POS.x, me.z - BOX_POS.z);
  if (dp < 3.2 && S.pile > 0) { S.gold += S.pile; S.pile = 0; ping(1040); }
  near = db < 3.6 ? 'box' : '';
  const hint = $('hint');
  if (near && !modal) { hint.style.display = 'block'; $('hintBtn').textContent = (S.offer ? '남겨 둔 무기 보기' : '상자 열기') + (TOUCH ? '' : ' (E)'); } else hint.style.display = 'none';
  lidOpen = Math.max(0, lidOpen - dt * 0.6); lid.rotation.x = -(S.offer ? 1.1 : lidOpen * 1.1);
  chestGlow.intensity = S.offer ? 0 : 1.2 + Math.sin(performance.now() / 300) * 0.5;
  $('hGold').textContent = fmt(S.gold) + (S.pile > 0 ? ' (+' + fmt(S.pile) + ')' : '');

  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('msg').classList.remove('on'); }
  saveT += dt; if (saveT > 5) { saveT = 0; save(); }
}
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (started) step(dt);
  shake *= Math.pow(0.02, dt);
  cam.position.set(me.x + rnd(-1, 1) * shake * 0.25, WALL_H + 1.9 + rnd(-1, 1) * shake * 0.25, me.z);
  cam.rotation.set(me.pitch, me.yaw, 0, 'YXZ');
  renderer.render(scene, cam);
  requestAnimationFrame(frame);
}
placeWeapons();
$('hBest').textContent = S.best; $('hWave').textContent = S.wave; $('hGold').textContent = fmt(S.gold);
$('startBtn').addEventListener('click', () => {
  $('start').style.display = 'none'; started = true;
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) {}
  lockNow();
});
addEventListener('beforeunload', save);
if (LOCAL || QS.has('debug')) window.__gt = { S, giants, slots, me, step, startWave, WEAPONS, roll, placeWeapons, get state() { return waveState; } };
requestAnimationFrame(frame);
