// 얼음기지 방어전 · 화면과 조작
// 전투 계산은 sim.js 가 해요. 여기서는 그 결과를 3D로 그리고, 누른 것을 명령으로 바꿔 넣어요.
import * as THREE from './three.module.min.js';
import * as S from './sim.js';
import { loadKit, loadFlat } from './kit.js';
import * as B3 from './blend.js';
import * as WD from './worlds.js';
import { makeFx } from './fx.js';
import { saveScore, loadRanks, scoreOf } from './rank.js';

// 예전 3D 모형 묶음(Kenney Tower Defense Kit, CC0). 블렌더 모형을 못 받았을 때 쓰고, 이것도 못 받으면 도형으로 만든 예비 모형을 써요.
const KIT_NAMES = ['snow-tile', 'snow-tile-straight', 'snow-tile-corner-square', 'snow-tile-end', 'snow-tile-spawn', 'snow-tile-tree', 'snow-tile-tree-double', 'snow-tile-tree-quad', 'snow-tile-rock', 'snow-tile-crystal', 'snow-tile-hill',
  'snow-detail-rocks-large', 'snow-detail-rocks', 'snow-detail-crystal', 'snow-detail-crystal-large', 'snow-detail-tree-large', 'spawn-round',
  'tile', 'tile-straight', 'tile-corner-square', 'tile-end', 'tile-spawn', 'tile-tree', 'tile-tree-double', 'tile-tree-quad', 'tile-rock', 'tile-crystal', 'tile-hill', 'tile-crossing', 'detail-rocks-large', 'detail-rocks', 'detail-crystal-large', 'enemy-ufo-b-weapon', 'tile-split', 'tile-river-straight', 'tile-river-bridge', 'enemy-ufo-d',
  'tower-round-bottom-a', 'tower-round-middle-a', 'tower-round-middle-b', 'tower-round-middle-c', 'tower-round-top-a', 'tower-round-top-c', 'tower-round-roof-a', 'tower-round-crystals',
  'tower-square-bottom-a', 'tower-square-bottom-b', 'tower-square-middle-a', 'tower-square-middle-b', 'tower-square-middle-c', 'tower-square-top-a', 'tower-square-top-b', 'tower-square-roof-a',
  'weapon-turret', 'weapon-cannon', 'weapon-ballista', 'enemy-ufo-a', 'enemy-ufo-a-weapon', 'enemy-ufo-b', 'enemy-ufo-c', 'enemy-ufo-c-weapon', 'enemy-ufo-d-weapon', 'enemy-ufo-beam'];
const QS = new URLSearchParams(location.search), LIMIT = (ms, p) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
// 블렌더로 만든 모형(models/blend). 포탑·비행선과 첫 맵을 먼저 받고, 나머지 맵은 첫 화면이 뜬 뒤에 받아요. 주소에 ?old 를 붙이면 예전 모형
let BL = null;
if (!QS.has('old') && !QS.has('nokit')) { try { await LIMIT(40000, Promise.all([B3.loadPack('units'), B3.loadPack('ice')])); BL = B3; } catch (e) { console.warn('블렌더 모형을 불러오지 못해 예전 모형을 씁니다', e); } }
let KIT = null;
if (!BL && !QS.has('nokit')) { try { KIT = await LIMIT(15000, loadKit(KIT_NAMES, 'models/')); } catch (e) { KIT = null; console.warn('모형을 불러오지 못해 예비 모형을 씁니다', e); } }

// 색으로 칠한 묶음: 사막(Nature Kit), 우주(Space Kit)
const NAT_NAMES = ['ground_grass', 'ground_pathStraight', 'ground_pathCorner', 'ground_pathEnd', 'ground_pathSplit', 'ground_pathCross', 'cactus_tall', 'cactus_short', 'tree_palmShort', 'tree_palmTall', 'rock_largeA', 'rock_largeB', 'rock_tallA', 'rock_tallB', 'statue_obelisk', 'statue_column'];
const SPC_NAMES = ['terrain', 'terrain_roadStraight', 'terrain_roadCorner', 'terrain_roadSplit', 'terrain_roadCross', 'terrain_roadEnd', 'crater', 'craterLarge', 'meteor', 'meteor_detailed', 'rock_crystals', 'rock_crystalsLargeA', 'rock_largeA', 'rocks_smallA', 'craft_speederA', 'craft_speederB', 'craft_speederC', 'craft_speederD', 'craft_cargoA', 'craft_cargoB', 'craft_miner', 'craft_racer', 'hangar_roundGlass', 'satelliteDish_large'];
let NAT = null, SPC = null;
if (KIT) { try { [NAT, SPC] = await LIMIT(15000, Promise.all([loadFlat(NAT_NAMES, 'models/nature/'), loadFlat(SPC_NAMES, 'models/space/', true)])); } catch (e) { NAT = SPC = null; console.warn('추가 모형을 불러오지 못했습니다', e); } }
const $ = id => document.getElementById(id);
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
// 미리보기 주소에서만: 맵·단계·포탑·외형을 모두 열어 두고 돈도 넉넉히 줘요. 기록은 따로 저장하고 랭킹에는 올리지 않아요. 정식 주소는 그대로예요
const PREVIEW = /\.honam-games\.pages\.dev$/.test(location.hostname) || (LOCAL && QS.has('preview')), SAVE_KEY = PREVIEW ? 'defense-save-preview' : 'defense-save';
const SERVER = QS.get('server') || (LOCAL ? 'ws://localhost:8787' : 'wss://honam-defense.honami21.workers.dev');
const store = (k, v) => { try { if (v !== undefined) localStorage.setItem(k, v); return localStorage.getItem(k); } catch (e) { return null; } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const PHONE = matchMedia('(pointer:coarse)').matches;

// ── 저장(이 기기) ── 부품, 별, 최고 웨이브
const SAVE = (() => { let d = null; try { d = JSON.parse(store(SAVE_KEY) || 'null'); } catch (e) {} return Object.assign({ parts: 0, stars: {}, best: {}, paid: {}, name: '', snd: 1, shop: null }, d || {}); })();
if (!SAVE.shop || !Array.isArray(SAVE.shop.cap) || !Array.isArray(SAVE.shop.own) || !Array.isArray(SAVE.shop.res)) SAVE.shop = { cap: [3, 3, 3, 3], own: [0, 0, 0], res: [0, 0, 0] };
// 상점에서 연 것을 글자 10개로 (sim.js 의 load 명령)
const loadStr = () => [0, 1, 2, 3].map(i => clamp(SAVE.shop.cap[i] | 0, 3, 5)).join('') + [0, 1, 2].map(i => SAVE.shop.own[i] ? 1 : 0).join('') + [0, 1, 2].map(i => clamp(SAVE.shop.res[i] | 0, 0, 3)).join('');
// 포탑 외형: 0 기본, 1·2 일반, 3 희귀, 4 전설(뽑기), 5 황금(어려움을 처음 깨면 받음). d = 색조를 돌리는 각도, fix = 색조 통일
const SKINS = [{ n: '기본' }, { n: '물결', d: 50, r: 0 }, { n: '노을', d: 310, r: 0 }, { n: '오로라', d: 150, r: 1 }, { n: '수정', d: 200, light: 1.3, r: 2 }, { n: '황금', fix: 45, light: 1.12, r: 3 }];
const RARE = ['일반', '희귀', '전설', '황금'], RARE_COL = ['#cfe0f5', '#6fe3ff', '#ffc93c', '#ffc93c'], PULL_COST = 20, PULL_ODDS = [70, 25, 5], PITY = 20, DUP = [5, 10, 30];
if (!SAVE.skins || typeof SAVE.skins !== 'object') SAVE.skins = {};          // 종류 → 가진 외형 번호들
if (!SAVE.skin || typeof SAVE.skin !== 'object') SAVE.skin = {};            // 종류 → 쓰는 외형 번호
const skinStr = () => S.ALL_IDS.map(k => clamp(SAVE.skin[k] | 0, 0, 5)).join('');
const skinHue = (sk, base) => { const K = SKINS[sk] || SKINS[0]; return K.fix != null ? 1000 + K.fix : ((base || 0) + (K.d || 0)) % 360; };
const SHOP = { lv4: 60, lv5: 150, tower: { aa: 100, bolt: 150, sup: 200 }, res: [
  { n: '시작 자금', icon: 'icon-money.png', cost: [30, 60, 100], d: l => '판을 시작할 때 돈 +' + S.RES_MONEY * l },
  { n: '판매 환급', icon: 'icon-money.png', cost: [30, 60, 100], d: l => '팔 때 ' + (60 + S.RES_SELL * l) + '% 돌려받음' },
  { n: '기지 보강', icon: 'icon-base.png', cost: [40, 80, 120], d: l => '기지 체력 ' + (S.BASE_HP + S.RES_HP * l) }] };
const saveNow = () => store(SAVE_KEY, JSON.stringify(SAVE));
if (PREVIEW) { SAVE.shop = { cap: [5, 5, 5, 5], own: [1, 1, 1], res: [0, 0, 0] }; SAVE.parts = Math.max(SAVE.parts, 9999); for (const k of S.ALL_IDS) SAVE.skins[k] = [1, 2, 3, 4, 5]; for (const m of S.MAP_IDS) for (const d of ['easy', 'normal', 'hard']) SAVE.stars[m + '|' + d] = SAVE.stars[m + '|' + d] || 1; }
const starKey = (map, diff) => map + '|' + diff;
const mapOpen = m => { const i = S.MAP_IDS.indexOf(m); return i <= 0 || !!SAVE.stars[starKey(S.MAP_IDS[i - 1], 'easy')]; };      // 앞 맵 쉬움을 깨면 다음 맵이 열려요
const routeOf = e => (e.r && PI.alt ? PI.alt : PI);
const openLevel = (m = 'ice') => (!mapOpen(m) ? -1 : SAVE.stars[starKey(m, 'normal')] ? 2 : SAVE.stars[starKey(m, 'easy')] ? 1 : 0);
const BOSS = {}; for (const k in S.ENEMIES) if (S.ENEMIES[k].boss) BOSS[k] = 1;
const DIFF_IDS = ['easy', 'normal', 'hard'];
const PARTS = { easy: 10, normal: 25, hard: 60 }, PARTS_MORE = { easy: 2, normal: 4, hard: 8 }, CREW_BONUS = [0, 1, 1.1, 1.2, 1.3];

const TCOL = { pulse: 0xffc93c, arc: 0xb98cff, rail: 0xff6a5e, ice: 0x6fe3ff, aa: 0x7ddc7a, bolt: 0xfff06a, sup: 0xff9ad5 };
const ECOL = BL ? { N: 0xe5533f, S: 0x2fb7a6, R: 0x7a5ce0, P: 0xff8a3d, F: 0x3f8fe8, B: 0x7a5ce0, D: 0xff8a3d, Q: 0xe0559f, M: 0x7dff9a, C: 0xebcb8b, W: 0xff8a3d, T: 0xff8a3d, Z: 0x6ff0ff, X: 0x7a5ce0 } : KIT ? { N: 0xf2654a, S: 0x4fc97a, R: 0x9a6bff, P: 0x8f8fb5, F: 0x4fa8ff, B: 0xffc93c, D: 0xffa24a, Q: 0xff6fb0, M: 0x7dff9a, C: 0xe8b86a, W: 0xff8a3c, T: 0xff8a3c, Z: 0x4fd6ff, X: 0xc04fff } : { N: 0x8fa9d0, S: 0x5fd1c0, R: 0xffb347, P: 0x6f7c92, F: 0xc79bff, B: 0xe0503f, D: 0xffa24a, Q: 0xff6fb0, M: 0x7dff9a, C: 0xe8b86a, W: 0xff8a3c, T: 0xff8a3c, Z: 0x4fd6ff, X: 0xc04fff };
const PCOL = [0x5fb0ff, 0xff8fb1, 0x7ddc7a, 0xffb347];
const hex = c => '#' + c.toString(16).padStart(6, '0');
const ROLE = { pulse: '한 기씩 빠르게', arc: '여럿을 한 번에 · 고공선 못 맞힘', rail: '장갑 무시 · 긴 사거리', ice: '적을 느리게', aa: '고공선만 노림 · 빠르고 멀리', bolt: '번개가 옆의 적으로 옮겨 감', sup: '주변 포탑을 더 빠르고 멀리 쏘게 함' };

// =====================================================================
//  소리 (모두 만들어 내는 소리)
// =====================================================================
let AC = null, sndOn = SAVE.snd !== 0; const lastSnd = {};
function audioInit() { if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }
function blip(name, f0, f1, dur, vol, type, gap) {
  if (!AC || !sndOn) return; const now = AC.currentTime;
  if (now - (lastSnd[name] || 0) < (gap || 0.05)) return; lastSnd[name] = now;
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine';
  o.frequency.setValueAtTime(f0, now); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
  g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur); o.connect(g).connect(AC.destination); o.start(); o.stop(now + dur);
}
const SND = {
  pulse: () => blip('pulse', 880, 520, 0.06, 0.035, 'square', 0.07),
  arc: () => blip('arc', 240, 90, 0.28, 0.09, 'sine', 0.1),
  rail: () => blip('rail', 1500, 160, 0.22, 0.07, 'sawtooth', 0.1),
  ice: () => blip('ice', 1900, 2600, 0.12, 0.03, 'sine', 0.12),
  aa: () => blip('aa', 1200, 900, 0.05, 0.03, 'square', 0.08),
  bolt: () => blip('bolt', 2400, 300, 0.16, 0.05, 'sawtooth', 0.1),
  kill: () => blip('kill', 300, 120, 0.1, 0.05, 'triangle', 0.06),
  leak: () => { blip('leak', 150, 60, 0.45, 0.22, 'sawtooth', 0.2); },
  place: () => blip('place', 420, 640, 0.12, 0.09, 'triangle'),
  up: () => { blip('up', 520, 1040, 0.18, 0.09, 'triangle'); },
  sell: () => blip('sell', 600, 300, 0.14, 0.07, 'triangle'),
  no: () => blip('no', 200, 150, 0.12, 0.07, 'square'),
  wave: () => { blip('wave', 392, 392, 0.14, 0.08, 'triangle'); setTimeout(() => blip('wave2', 587, 587, 0.22, 0.08, 'triangle'), 150); },
  boss: () => { blip('boss', 110, 55, 0.9, 0.2, 'sawtooth'); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip('w' + i, f, f, 0.25, 0.1, 'triangle'), i * 140)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => blip('l' + i, f, f * 0.97, 0.3, 0.1, 'triangle'), i * 180))
};
function sndIcon() { $('sndWave').style.display = sndOn ? '' : 'none'; $('sndBtn').style.opacity = sndOn ? 1 : 0.55; }
$('sndBtn').addEventListener('click', () => { sndOn = !sndOn; SAVE.snd = sndOn ? 1 : 0; saveNow(); audioInit(); sndIcon(); $('sndBtn').blur(); });
sndIcon();
// 배경음악: 메뉴·대기실은 lobby(작게), 판 안은 play, 모선이 나온 웨이브는 boss. 깨비샘 공용 음악은 쓰지 않음.
const SVG_MUSIC = '<svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>';
let musicOk = false, musicKey = '';
try {
  KBGM.init({ key: 'defense', tracks: { lobby: 'audio/bgm-lobby.mp3', play: 'audio/bgm-play.mp3', boss: 'audio/bgm-boss.mp3' }, start: 'lobby' });
  const b = KBGM.button({ parent: $('topRight'), icon: SVG_MUSIC }); b.title = '음악'; $('topRight').insertBefore(b, $('fs-btn'));
  KBGM.calm(); musicOk = true;
} catch (e) {}
function music() {
  if (!musicOk) return;
  const st = GS.st, over = !!st && (st.phase === 'clear' || st.phase === 'lost');
  const boss = !!st && st.phase === 'wave' && (st.en.some(e => BOSS[e.k]) || st.q.some(q => BOSS[q[1]]));
  const t = !st ? 'lobby' : boss ? 'boss' : 'play', k = t + (!st || over ? '-calm' : '');
  if (k === musicKey) return; musicKey = k;
  KBGM.track(t); if (k.endsWith('-calm')) KBGM.calm(); else KBGM.full();
}
setInterval(music, 250);
addEventListener('pointerdown', audioInit, { once: true });

// =====================================================================
//  3D 장면
// =====================================================================
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, PHONE ? 1.75 : 2));
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbcd9f2);
scene.fog = new THREE.Fog(0xbcd9f2, 140, 330);
const camera = new THREE.PerspectiveCamera(32, 1, 1, 400);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8fb0de, 1.35); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xf4f8ff, 1.7); sun.position.set(0, 42, -10); sun.target.position.set(16, 0, 10); scene.add(sun, sun.target);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
sun.castShadow = true; sun.shadow.mapSize.set(PHONE ? 1024 : 2048, PHONE ? 1024 : 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
{ const c = sun.shadow.camera; c.left = -34; c.right = 34; c.top = 30; c.bottom = -30; c.near = 5; c.far = 90; c.updateProjectionMatrix(); }
const shade = g => { g.traverse(m => { if (m.isMesh && !m.material.isMeshBasicMaterial) { m.castShadow = true; m.receiveShadow = true; } }); return g; };

const mats = {};
const M = (c, o) => { const k = c + '|' + (o || 1); return mats[k] || (mats[k] = new THREE.MeshLambertMaterial({ color: c, flatShading: true, transparent: !!o && o < 1, opacity: o || 1 })); };
const geos = {};
const LIGHT = (hs, hg, hi, sc, si, x, y, z) => { hemi.color.setHex(hs); hemi.groundColor.setHex(hg); hemi.intensity = hi; sun.color.setHex(sc); sun.intensity = si; sun.position.set(x, y, z); };
const G = (k, f) => geos[k] || (geos[k] = f());
function box(w, h, d, c, x, y, z, o) { const m = new THREE.Mesh(G('b', () => new THREE.BoxGeometry(1, 1, 1)), M(c, o)); m.scale.set(w, h, d); m.position.set(x || 0, y || 0, z || 0); return m; }
function cyl(rt, rb, h, seg, c, x, y, z, o) { const m = new THREE.Mesh(G('c' + rt + '_' + rb + '_' + seg, () => new THREE.CylinderGeometry(rt, rb, 1, seg)), M(c, o)); m.scale.y = h; m.position.set(x || 0, y || 0, z || 0); return m; }
function ball(r, c, x, y, z, o, det) { const m = new THREE.Mesh(G('s' + (det || 0), () => new THREE.IcosahedronGeometry(1, det || 0)), M(c, o)); m.scale.setScalar(r); m.position.set(x || 0, y || 0, z || 0); return m; }
function cone(r, h, seg, c, x, y, z, o) { const m = new THREE.Mesh(G('k' + seg, () => new THREE.ConeGeometry(1, 1, seg)), M(c, o)); m.scale.set(r, h, r); m.position.set(x || 0, y || 0, z || 0); return m; }
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// 맵마다 지형을 한 번 만들어 두고, 고른 맵만 보여요
const THEME = {
  ice:   { pre: 'snow-', bg: 0xbcd9f2, far: 0xeeeef6, road: 0x8fb0d8, arrow: 0xd8ecff, hill: [0xdcdcec, 0xcfd0e6], cap: 0xffffff, snow: true, dot: 0x2f8fe6 },
  grass: { pre: '', bg: 0xbfe8f7, far: 0x54c489, road: 0, arrow: 0xfff3d6, hill: [0x5db57f, 0x4da570], cap: 0x8ad9a2, snow: false, dot: 0xffffff },
  // flat = 색으로 칠한 묶음(nat·spc). pal = 재질 이름별 색, t = 타일 이름, deco = 막힌 칸에 놓는 것 [이름, 크기]
  desert: { pre: '', flat: 'nat', bg: 0xf3dcae, far: 0xe9cf93, road: 0, arrow: 0xfff3d6, hill: [0xd9a868, 0xc99558], cap: 0xe9c489, snow: false, dot: 0x2f6fd6,
    pal: { grass: 0xedd59a, dirt: 0xc58e56, dirtDark: 0xa87444, leafsGreen: 0x4fae6e, woodBark: 0x9a6a3f, stone: 0xd8c3a0, stoneDark: 0xb89f7c },
    t: { tile: 'ground_grass', straight: 'ground_pathStraight', corner: 'ground_pathCorner', end: 'ground_pathEnd', split: 'ground_pathSplit', cross: 'ground_pathCross' },
    deco: [['cactus_tall', 2.6], ['cactus_short', 2.6], ['tree_palmShort', 1.7], ['rock_largeA', 1.8], ['rock_tallA', 1.7], ['rock_tallB', 1.7]] },
  space: { pre: '', flat: 'spc', bg: 0x0d1230, far: 0x5a5f86, road: 0x4a4f7c, arrow: 0xe6ecff, hill: [0x4b5078, 0x3f4468], cap: 0x7d83ad, snow: false, stars: true, dot: 0x7fe0ff,
    pal: { rock: 0x767ba6, rockTrack: 0x9aa0c8, rockDark: 0x52577d, crystal: 0x5ff0c8 },
    t: { tile: 'terrain', straight: 'terrain_roadStraight', corner: 'terrain_roadCorner', end: 'terrain_roadEnd', split: 'terrain_roadSplit', cross: 'terrain_roadCross' },
    rot: { terrain_roadCorner: Math.PI, terrain_roadEnd: Math.PI },          // 이 묶음의 모서리·끝 타일은 반대쪽이 열려 있어요
    deco: [['crater', 2], ['meteor', 1.8], ['rock_crystals', 1.9], ['rock_largeA', 1.9], ['craterLarge', 2.1], ['meteor_detailed', 1.8], ['rock_crystalsLargeA', 1.9]] },
  river: { pre: '', bg: 0xcdeaf5, far: 0x54c489, road: 0, arrow: 0xfff3d6, hill: [0x6aa98a, 0x5b9a7c], cap: 0xdff3ea, snow: false, dot: 0xffffff }
};
let MAP_ID = '', MAP = null, PI = null, TH = null, world = null;
const worlds = {};
const padG = new THREE.Group(), towerG = new THREE.Group(), enemyG = new THREE.Group(), fxG = new THREE.Group(), barG = new THREE.Group();
scene.add(padG, towerG, enemyG, fxG, barG);
const FX = BL && BL.has('fx_missile') ? (() => { const m = BL.get('fx_missile').children[0]; return makeFx(m.geometry, m.material); })() : null; if (FX) scene.add(FX.root);
const padMesh = {};          // 받침대 id → { g, top, x, z }

// 모형 묶음으로 만드는 맵: 2m 칸마다 눈 타일을 깔고, 길 칸에는 얼음 길 타일을 방향 맞춰 놓아요
const CS = 2, TILE_Y = -0.2, PAD_Y = 0.2;
function buildKitWorld() {
  const R = rng(11), M4 = (x, y, z, ry, sc) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(sc, sc, sc));
  const road = new Map(), key = (x, z) => x + ',' + z, link = (x, z, dx, dz) => { const k = key(x, z); if (!road.has(k)) road.set(k, { x, z, d: [] }); road.get(k).d.push(dx + ',' + dz); };
  const PATHS = MAP.path2 ? [MAP.path, MAP.path2] : [MAP.path], P = MAP.path, pre = TH.pre;
  for (const Q of PATHS) for (let i = 0; i < Q.length - 1; i++) {
    const [ax, az] = Q[i], [bx, bz] = Q[i + 1], dx = Math.sign(bx - ax), dz = Math.sign(bz - az), n = (Math.abs(bx - ax) + Math.abs(bz - az)) / CS;
    for (let k = 0; k < n; k++) { link(ax + dx * CS * k, az + dz * CS * k, dx, dz); link(ax + dx * CS * (k + 1), az + dz * CS * (k + 1), -dx, -dz); }
  }
  const lists = {}, put = (name, x, z, ry) => (lists[name] || (lists[name] = [])).push(M4(x, TILE_Y, z, ry, CS * 1.002));
  const ROT = { '0,1': 0, '1,0': Math.PI / 2, '0,-1': Math.PI, '-1,0': -Math.PI / 2 };        // 타일의 +z 쪽 열린 곳을 이 방향으로
  const [sx, sz] = P[0], [ex, ez] = P[P.length - 1], CELLS = S.cellsOf(MAP_ID), starts = new Set(PATHS.map(Q => key(Q[0][0], Q[0][1])));
  for (const c of road.values()) {
    const d = [...new Set(c.d)];
    if (CELLS.water.has(key(c.x, c.z))) put(pre + 'tile-river-bridge', c.x, c.z, 0);            // 강을 건너는 다리(길은 가로)
    else if (starts.has(key(c.x, c.z))) put(pre + 'tile-spawn', c.x, c.z, ROT[d[0]]);
    else if (d.length === 4) put(pre + 'tile-crossing', c.x, c.z, 0);
    else if (d.length === 3) { for (const k in ROT) if (!d.includes(k)) { const [a, b2] = k.split(',').map(Number); put(pre + 'tile-split', c.x, c.z, ROT[(-a) + ',' + (-b2)]); } }   // 세 갈래: 막힌 쪽이 -z
    else if (d.length === 1) put(pre + 'tile-end', c.x, c.z, ROT[d[0]]);
    else if (d.includes('1,0') && d.includes('-1,0')) put(pre + 'tile-straight', c.x, c.z, Math.PI / 2);
    else if (d.includes('0,1') && d.includes('0,-1')) put(pre + 'tile-straight', c.x, c.z, 0);
    else { for (const k in ROT) { const [a, b2] = k.split(',').map(Number), right = b2 + ',' + (-a); if (d.includes(k) && d.includes(right)) put(pre + 'tile-corner-square', c.x, c.z, ROT[k]); } }   // 모서리: +z 와 +x 가 열림
  }
  const ends = new Set(PATHS.map(Q => key(Q[0][0] - CS, Q[0][1])));
  for (const Q of PATHS) put(pre + 'tile-end', Q[0][0] - CS, Q[0][1], Math.PI / 2);
  for (let x = S.FIELD.x0; x <= S.FIELD.x1; x += CS) for (let z = S.FIELD.z0; z <= S.FIELD.z1; z += CS) {
    if (road.has(key(x, z)) || ends.has(key(x, z))) continue;
    if (CELLS.water.has(key(x, z))) { put(pre + 'tile-river-straight', x, z, 0); continue; }
    const d = CELLS.deco.get(S.cellId(x, z));
    put(d ? pre + 'tile-' + S.DECO[d[0]] : pre + 'tile', x, z, d ? d[1] * Math.PI / 2 : 0);
  }
  for (const n in lists) world.add(KIT.many(n, lists[n], n !== pre + 'tile' && n !== pre + 'tile-straight' && n !== pre + 'tile-river-straight'));
  worldExtras();
}
// 색 묶음(사막·우주)으로 만드는 맵: 평평한 타일 + 막힌 칸의 선인장·바위
function buildFlatWorld(KF) {
  const M4 = (x, y, z, ry, sc) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(sc, sc, sc));
  const road = new Map(), key = (x, z) => x + ',' + z, link = (x, z, dx, dz) => { const k = key(x, z); if (!road.has(k)) road.set(k, { x, z, d: [] }); road.get(k).d.push(dx + ',' + dz); };
  const PATHS = MAP.path2 ? [MAP.path, MAP.path2] : [MAP.path], T = TH.t, CELLS = S.cellsOf(MAP_ID);
  for (const Q of PATHS) for (let i = 0; i < Q.length - 1; i++) {
    const [ax, az] = Q[i], [bx, bz] = Q[i + 1], dx = Math.sign(bx - ax), dz = Math.sign(bz - az), n = (Math.abs(bx - ax) + Math.abs(bz - az)) / CS;
    for (let k = 0; k < n; k++) { link(ax + dx * CS * k, az + dz * CS * k, dx, dz); link(ax + dx * CS * (k + 1), az + dz * CS * (k + 1), -dx, -dz); }
  }
  for (const Q of PATHS) link(Q[0][0], Q[0][1], -1, 0);            // 입구는 화면 밖(왼쪽)에서 이어져 들어와요
  const lists = {}, off = TH.off || {}, put = (name, x, z, ry) => { ry += (TH.rot && TH.rot[name]) || 0; const o = off[name] || [0, 0], c = Math.cos(ry), sn = Math.sin(ry); (lists[name] || (lists[name] = [])).push(M4(x + (o[0] * c + o[1] * sn) * CS, PAD_Y, z + (-o[0] * sn + o[1] * c) * CS, ry, CS * 1.001)); };
  const ROT = { '0,1': 0, '1,0': Math.PI / 2, '0,-1': Math.PI, '-1,0': -Math.PI / 2 };        // 타일의 +z 쪽을 이 방향으로 돌리는 각도
  for (const c of road.values()) {
    const d = [...new Set(c.d)];
    if (d.length === 4) put(T.cross, c.x, c.z, 0);
    else if (d.length === 3) { for (const k in ROT) if (!d.includes(k)) { const [a, b2] = k.split(',').map(Number); put(T.split, c.x, c.z, ROT[(-a) + ',' + (-b2)]); } }      // 세 갈래: 막힌 쪽이 -z
    else if (d.length === 1) put(T.end, c.x, c.z, ROT[d[0]]);                                       // 끝: +z 가 열림
    else if (d.includes('1,0') && d.includes('-1,0')) put(T.straight, c.x, c.z, Math.PI / 2);
    else if (d.includes('0,1') && d.includes('0,-1')) put(T.straight, c.x, c.z, 0);
    else { for (const k in ROT) { const [a, b2] = k.split(',').map(Number), right = b2 + ',' + (-a); if (d.includes(k) && d.includes(right)) put(T.corner, c.x, c.z, ROT[k]); } }   // 모서리: +z 와 +x 가 열림
  }
  for (const Q of PATHS) for (let x = Q[0][0] - CS; x >= S.FIELD.x0; x -= CS) { put(T.straight, x, Q[0][1], Math.PI / 2); road.set(key(x, Q[0][1]), 1); }
  const decos = {};
  for (let x = S.FIELD.x0; x <= S.FIELD.x1; x += CS) for (let z = S.FIELD.z0; z <= S.FIELD.z1; z += CS) {
    if (road.has(key(x, z))) continue;
    put(T.tile, x, z, 0);
    const d = CELLS.deco.get(S.cellId(x, z)); if (!d) continue;
    const [n, sc] = TH.deco[d[0] % TH.deco.length], jx = ((x * 7 + z * 13) % 5 - 2) * 0.08, jz = ((x * 11 + z * 5) % 5 - 2) * 0.08;
    (decos[n] || (decos[n] = [])).push(M4(x + jx, PAD_Y, z + jz, d[1] * Math.PI / 2 + (x + z) * 0.37, sc * (0.9 + ((x * 3 + z * 7) % 4) * 0.07)));
  }
  for (const n in lists) world.add(KF.many(n, lists[n], TH.pal, MAP_ID, false));
  for (const n in decos) world.add(KF.many(n, decos[n], TH.pal, MAP_ID, true));
  worldExtras();
}
// 맵 공통: 먼 바닥, 길 화살표, 입구 바위, 기지, 둘레 산
function worldExtras() {
  const R = rng(11), PATHS = MAP.path2 ? [MAP.path, MAP.path2] : [MAP.path], P = MAP.path, pre = TH.pre, [sx, sz] = P[0], [ex, ez] = P[P.length - 1];
  const far = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshLambertMaterial({ color: TH.far })); far.rotation.x = -Math.PI / 2; far.position.set(16, TILE_Y + 0.04, 10); far.userData.flat = 1; world.add(far);
  // 길 바닥: 눈밭과 구별되게 얼음빛으로
  if (TH.road) for (const Q of PATHS) { const E = [[Q[0][0] - CS * (TH.flat ? 9 : 1.4), Q[0][1]], ...Q]; for (let i = 0; i < E.length - 1; i++) { const [ax, az] = E[i], [bx, bz] = E[i + 1], hx = Math.abs(bx - ax) > 0.01, L = Math.abs(bx - ax) + Math.abs(bz - az) + 1.5;
    const r = box(hx ? L : 1.5, 0.06, hx ? 1.5 : L, TH.road, (ax + bx) / 2, TH.flat ? PAD_Y - 0.01 : 0.0, (az + bz) / 2); r.userData.flat = 1; r.receiveShadow = true; world.add(r); } }
  pathArrows(PATHS);
  worldRest(R, PATHS, pre, sx, sz, ex, ez);
}
// 방향 화살표
function pathArrows(PATHS) {
  const arrowAt = new Set();
  for (const Q of PATHS) for (let i = 0; i < Q.length - 1; i++) {
    const [ax, az] = Q[i], [bx, bz] = Q[i + 1], L = Math.abs(bx - ax) + Math.abs(bz - az), n = Math.floor(L / 4), dx = Math.sign(bx - ax), dz = Math.sign(bz - az);
    for (let k = 1; k <= n; k++) { const t = (k - 0.5) / n, ak = (ax + (bx - ax) * t).toFixed(1) + ',' + (az + (bz - az) * t).toFixed(1); if (arrowAt.has(ak)) continue; arrowAt.add(ak); const ch = cone(0.3, 0.6, 3, TH.arrow, ax + (bx - ax) * t, TH.road ? (TH.flat ? PAD_Y + 0.03 : 0.04) : 0.01, az + (bz - az) * t, 0.8); ch.scale.y = 0.02; ch.rotation.y = Math.atan2(dx, dz); ch.scale.z = 0.5; ch.userData.flat = 1; world.add(ch); }
  }
}
function worldRest(R, PATHS, pre, sx, sz, ex, ez) {
  // 입구 둘레 바위, 수정
  const deco = (n, x, z, sc, ry) => { const g = KIT.get(n); g.position.set(x, PAD_Y, z); g.scale.setScalar(sc); g.rotation.y = ry || 0; world.add(g); return g; };
  if (!TH.flat) for (const Q of PATHS) { const sx = Q[0][0], sz = Q[0][1];
    deco(pre + 'detail-rocks-large', sx - 3.2, sz - 2.6, 3.4, 0.4); deco(pre + 'detail-rocks-large', sx - 3.4, sz + 2.8, 3.2, 2.2); deco(pre + 'detail-rocks', sx - 5.5, sz, 3.6, 1); deco(pre + 'detail-crystal-large', sx - 1.2, sz + 3.2, 2.2, 0);
  }
  // 기지: 큰 탑 + 안테나 불빛
  const base = new THREE.Group(); base.position.set(ex + 2.4, PAD_Y - 0.1, ez);
  let y = 0; for (const n of ['tower-square-bottom-b', 'tower-square-middle-a', 'tower-square-top-b', 'tower-square-roof-a']) { const g = KIT.get(n, n.includes('roof') ? 135 : 290, 1, n.includes('roof') ? 1 : 0.9); g.position.y = y; base.add(g); y += KIT.box(n).max.y * (n.includes('top') ? 0.62 : 1); }
  base.scale.setScalar(3.6);
  beacon = ball(0.09, 0xff5544, 0, y + 0.2, 0); beacon.material = new THREE.MeshBasicMaterial({ color: 0xff5544 }); base.add(beacon);
  world.add(base); baseG = base;
  // 별
  if (TH.stars) { const n = 500, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, r = 150 + R() * 120; pos[i * 3] = 16 + Math.cos(a) * r; pos[i * 3 + 1] = 8 + R() * 150; pos[i * 3 + 2] = 10 + Math.sin(a) * r; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const sp = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, fog: false })); sp.frustumCulled = false; world.add(sp); }
  // 둘레 산
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2 + R() * 0.2, r = 52 + R() * 26, h = 12 + R() * 16;
    const m = cone(9 + R() * 8, h, 5 + (i % 3), TH.hill[i % 2], 16 + Math.cos(a) * r * 1.25, h / 2 - 0.5, 10 + Math.sin(a) * r); m.rotation.y = R() * 3; world.add(m);
    world.add(cone(3 + R() * 2.5, h * 0.3, 5, TH.cap, m.position.x, h * 0.86, m.position.z));
  }
}
function buildWorld() {
  const KF = TH.flat === 'nat' ? NAT : TH.flat === 'spc' ? SPC : null;
  if (KIT && KF) return buildFlatWorld(KF);
  if (KIT) return buildKitWorld();
  // 눈밭
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshLambertMaterial({ color: 0xf0f6ff }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(16, -0.02, 10); world.add(ground); ground.userData.flat = 1;
  // 길: 구간마다 얼음 길 + 방향 줄무늬
  const P = MAP.path, ext = [[P[0][0] - 9, P[0][1]], ...P, [P[P.length - 1][0] + 2.2, P[P.length - 1][1]]];
  for (let i = 0; i < ext.length - 1; i++) {
    const [ax, az] = ext[i], [bx, bz] = ext[i + 1], hx = Math.abs(bx - ax) > 0.01, L = Math.abs(bx - ax) + Math.abs(bz - az) + 2.6;
    world.add(box(hx ? L : 2.6, 0.1, hx ? 2.6 : L, 0x5f7fa6, (ax + bx) / 2, 0.03, (az + bz) / 2));
    world.add(box(hx ? L - 0.5 : 2.1, 0.1, hx ? 2.1 : L - 0.5, 0x86a5c8, (ax + bx) / 2, 0.06, (az + bz) / 2));
    const n = Math.floor((L - 2.6) / 2.4), dx = Math.sign(bx - ax), dz = Math.sign(bz - az);
    for (let k = 1; k <= n; k++) {
      const t = k / (n + 1), ch = cone(0.38, 0.7, 3, 0x6b8cb3, ax + (bx - ax) * t, 0.115, az + (bz - az) * t);
      ch.scale.y = 0.02; ch.rotation.y = Math.atan2(dx, dz); ch.scale.z = 0.55; world.add(ch);
    }
  }
  // 입구: 얼음 굴
  const [sx, sz] = P[0];
  const gate = new THREE.Group(); gate.position.set(sx - 4.2, 0, sz);
  gate.add(cone(6.5, 8, 6, 0xd6e6f6, -4.5, 4, 0), cone(4.4, 5.2, 5, 0xc2d8ee, -1.5, 2.6, 4.4), cone(4.2, 5.6, 5, 0xcadef2, -1.8, 2.8, -4.2));
  gate.add(box(2.4, 3, 3.2, 0x1c2a44, 0.3, 1.4, 0), box(2.8, 0.5, 4.2, 0x7fa0c4, 0.5, 3.1, 0), box(0.5, 3.2, 0.5, 0x7fa0c4, 1.3, 1.6, 1.9), box(0.5, 3.2, 0.5, 0x7fa0c4, 1.3, 1.6, -1.9));
  world.add(gate);
  // 기지: 통신 중계소
  const [ex, ez] = P[P.length - 1];
  const base = new THREE.Group(); base.position.set(ex + 3.6, 0, ez);
  base.add(cyl(3.2, 3.6, 0.5, 8, 0x8aa2c0, 0, 0.25, 0), box(3.6, 2.2, 3.6, 0x3d5a86, 0, 1.5, 0), box(3.9, 0.35, 3.9, 0xeaf4ff, 0, 2.75, 0),
    box(1.2, 1.3, 0.2, 0x16233a, -1.82, 1.05, 0), box(0.9, 0.5, 0.12, 0x6fe3ff, -1.83, 2.0, 1.0), box(0.9, 0.5, 0.12, 0x6fe3ff, -1.83, 2.0, -1.0),
    cyl(0.16, 0.22, 4.2, 6, 0xdfe9f5, 0.6, 5, 0.4));
  const dish = cone(1.5, 0.7, 10, 0xffc93c, 0.6, 6.3, 0.4); dish.rotation.z = Math.PI * 0.72; base.add(dish);
  beacon = ball(0.32, 0xff5544, 0.6, 7.35, 0.4); beacon.material = new THREE.MeshBasicMaterial({ color: 0xff5544 }); base.add(beacon);
  world.add(base); baseG = base;
  // 둘레 산과 꾸밈
  const R = rng(7), free = (x, z, r) => {
    for (const s of PI.seg) { const cx = clamp(x, Math.min(s.ax, s.bx), Math.max(s.ax, s.bx)), cz = clamp(z, Math.min(s.az, s.bz), Math.max(s.az, s.bz)); if (Math.hypot(x - cx, z - cz) < r + 1.6) return false; }
    if (x > S.BUILD.x0 - 1.5 && x < S.BUILD.x1 + 1.5 && z > S.BUILD.z0 - 1.5 && z < S.BUILD.z1 + 1.5) return false;      // 설치 칸 안쪽은 아래에서 따로
    if (x < 2 && Math.abs(z) < 7) return false; if (x > 29 && Math.abs(z - 10) < 6) return false;
    return true;
  };
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2 + R() * 0.2, r = 46 + R() * 26, h = 12 + R() * 16;
    const m = cone(9 + R() * 8, h, 5 + (i % 3), i % 2 ? 0xd3e3f4 : 0xc3d7ee, 16 + Math.cos(a) * r * 1.25, h / 2 - 0.5, 10 + Math.sin(a) * r); m.rotation.y = R() * 3; world.add(m);
    world.add(cone(3 + R() * 2.5, h * 0.3, 5, 0xffffff, m.position.x, h * 0.86, m.position.z));
  }
  for (let i = 0; i < 110; i++) {
    const x = -12 + R() * 58, z = -14 + R() * 50, t = R();
    if (!free(x, z, 1)) continue;
    if (t < 0.4) { const h = 0.8 + R() * 2.2, c = cone(0.35 + R() * 0.45, h, 4, R() < 0.5 ? 0x9fd8ff : 0x86c5f5, x, h / 2, z, 0.9); c.rotation.set((R() - 0.5) * 0.5, R() * 3, (R() - 0.5) * 0.5); world.add(c); }
    else if (t < 0.75) { const m = ball(0.5 + R() * 0.8, 0xffffff, x, 0, z, 1, 1); m.scale.y *= 0.4; world.add(m); }
    else if (free(x, z, 1.6)) { const s = 0.8 + R() * 0.6; world.add(cyl(0.14 * s, 0.18 * s, 0.7 * s, 5, 0x6b4a32, x, 0.35 * s, z), cone(0.95 * s, 1.5 * s, 6, 0x2f6b55, x, 1.35 * s, z), cone(0.7 * s, 1.2 * s, 6, 0x3a7d62, x, 2.15 * s, z), cone(0.4 * s, 0.7 * s, 6, 0xf4faff, x, 2.85 * s, z)); }
  }
}
let beacon = null, baseG = null;
// 날리는 것: 맵마다 눈, 꽃씨, 모래 먼지, 별가루. v = [옆, 아래, 흔들림]
const SNOW_N = PHONE ? 260 : 520, snowPos = new Float32Array(SNOW_N * 3), AIR0 = { c: 0xffffff, s: 0.28, o: 0.85, n: 1, v: [0.8, 2.2, 0.5] };
for (let i = 0; i < SNOW_N; i++) { snowPos[i * 3] = -14 + Math.random() * 62; snowPos[i * 3 + 1] = Math.random() * 22; snowPos[i * 3 + 2] = -14 + Math.random() * 50; }
const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.28, transparent: true, opacity: 0.85, depthWrite: false })); snow.frustumCulled = false; scene.add(snow);
if (BL) snow.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_particle_fragment>', 'if (length(gl_PointCoord - 0.5) > 0.5) discard;'); };      // 눈송이를 네모 대신 동그랗게
let air = AIR0;
function setAir(a) { air = a; snow.visible = !!a; if (!a) return; const m = snow.material; m.color.setHex(a.c); m.size = a.s; m.opacity = a.o; snowGeo.setDrawRange(0, Math.round(SNOW_N * a.n)); }
function updateSnow(dt, time) {
  if (!air) return; const [vx, vy, w] = air.v;
  for (let i = 0; i < SNOW_N; i++) {
    const k = i * 3; snowPos[k + 1] -= dt * (vy + (i % 5) * 0.18 * vy); snowPos[k] += dt * (vx + Math.sin(time + i) * w);
    if (snowPos[k + 1] < 0) { snowPos[k + 1] = 22; snowPos[k] = -14 + Math.random() * 62; } else if (snowPos[k + 1] > 22) snowPos[k + 1] = 0;
    if (snowPos[k] > 50) snowPos[k] = -16; else if (snowPos[k] < -16) snowPos[k] = 50;
  }
  snowGeo.attributes.position.needsUpdate = true;
}

// ── 포탑 모형 ──
// 모형 묶음 포탑: 받침·중간·꼭대기를 쌓고 맨 위에 무기를 얹어요. 단계가 오르면 한 층씩 높아져요.
const TK = {
  pulse: { hue: 135, parts: ['tower-square-bottom-a', 'tower-square-middle-a', 'tower-square-middle-b', 'tower-square-top-a'], head: 'weapon-turret', headB: 'weapon-cannon', hh: 35, hs: [1.1, 1.25, 1.45] },
  arc:   { hue: 0,   parts: ['tower-square-bottom-b', 'tower-square-middle-c', 'tower-square-middle-a', 'tower-square-top-b'], head: 'tower-round-crystals', headB: 'tower-round-crystals', hh: 0, hs: [0.85, 1.0, 1.15], spin: 1 },
  rail:  { hue: 0,   parts: ['tower-round-bottom-a', 'tower-round-middle-a', 'tower-round-middle-b', 'tower-round-top-a'], head: 'weapon-cannon', headB: 'weapon-ballista', hh: 0, hs: [1.2, 1.4, 1.65] },
  ice:   { hue: 180, parts: ['tower-round-bottom-a', 'tower-round-middle-c', 'tower-round-middle-a', 'tower-round-top-c'], head: 'snow-detail-crystal', headB: 'snow-detail-crystal-large', hh: 270, hs: [1.5, 1.8, 2.1], spin: 1 },
  aa:    { hue: 250, parts: ['tower-square-bottom-b', 'tower-square-middle-b', 'tower-square-middle-c', 'tower-square-top-a'], head: 'weapon-ballista', headB: 'weapon-ballista', hh: 250, hs: [1.25, 1.45, 1.65] },
  bolt:  { hue: 60,  parts: ['tower-round-bottom-a', 'tower-round-middle-b', 'tower-round-middle-c', 'tower-round-top-c'], head: 'tower-round-crystals', headB: 'tower-round-crystals', hh: 145, hs: [0.9, 1.05, 1.2], spin: 1 },
  sup:   { hue: 300, parts: ['tower-square-bottom-a', 'tower-square-middle-c', 'tower-square-middle-b', 'tower-square-top-b'], head: 'tower-square-roof-a', headB: 'tower-square-roof-a', hh: 300, hs: [0.8, 0.9, 1.0], spin: 1 }
};
const SPIN = BL ? { arc: 0.8, ice: 0.5 } : { arc: 1.6, ice: 0.7, bolt: 1.6, sup: 0.5 }, FACE = BL ? { bolt: 1, sup: 1 } : {};      // FACE: 머리의 표시가 늘 카메라를 보는 포탑
const TOWER_S = 1.9;
function mkTowerKit(k, lv, br, ghost, sk) {
  const T = TK[k], SL = (SKINS[sk] || SKINS[0]).light || 0, op = ghost ? 0.55 : 1, g = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); g.add(body); body.add(head);
  body.scale.setScalar(TOWER_S); body.position.y = PAD_Y;
  const names = [T.parts[0]]; if (lv >= 2) names.push(T.parts[1]); if (lv >= 3) names.push(T.parts[2]); if (lv >= 4) names.push(T.parts[1]); names.push(T.parts[3]);
  let y = 0;
  names.forEach((n, i) => { const m = KIT.get(n, skinHue(sk, T.hue), op, SL || undefined); m.position.y = y; body.add(m); const h = KIT.box(n).max.y; y += i === names.length - 1 ? h * 0.55 : h; });
  const b = lv >= 3 && br === 'b', hm = KIT.get(b ? T.headB : T.head, skinHue(sk, T.hh), op, SL || (k === 'ice' ? 1.15 : 1)), hs = T.hs[Math.min(lv, 3) - 1] * (b && k === 'arc' ? 1.3 : 1) * (lv === 5 ? 1.22 : lv === 4 ? 1.1 : 1);
  head.add(hm); head.position.y = y; head.userData.s = hs; head.scale.setScalar(hs);
  if (lv === 5 && !ghost) { const r = new THREE.Mesh(G('halo', () => new THREE.TorusGeometry(0.46, 0.05, 6, 24)), new THREE.MeshBasicMaterial({ color: 0xffd95a })); r.rotation.x = Math.PI / 2; r.position.y = y - 0.06; body.add(r); }
  g.userData.head = head; g.userData.my = (PAD_Y) + (y + 0.3 * hs) * TOWER_S; g.userData.len = 0.5 * hs * TOWER_S;
  return g;
}
function mkTower(k, lv, br, ghost, sk) {
  if (BL) return BL.tower(k, lv, br, ghost ? 0.55 : 1, BL.towerLook(k, sk, SKINS), PAD_Y);
  if (KIT) return mkTowerKit(k, lv, br, ghost, sk);
  const o = ghost ? 0.5 : 1, c = TCOL[k], dark = 0x2c3d5c, steel = 0x8ea3bf;
  const g = new THREE.Group(), head = new THREE.Group(); g.add(head); g.userData.head = head;
  g.add(cyl(0.72, 0.86, 0.5, 8, dark, 0, 0.62, 0, o));
  const top = lv >= 3;
  if (k === 'aa') {
    head.position.y = 1.25; head.add(box(0.8, 0.5, 0.8, c, 0, 0, 0, o));
    for (const x of [-0.22, 0.22]) { const b = box(0.14, 0.14, 1.0 + lv * 0.15, steel, x, 0.35, 0.45, o); b.rotation.x = -0.55; head.add(b); }
  } else if (k === 'bolt') {
    head.position.y = 0.9; head.add(cyl(0.2, 0.3, 1.4, 6, steel, 0, 0.7, 0, o), ball(0.3 + lv * 0.06, c, 0, 1.65, 0, o, 1));
  } else if (k === 'sup') {
    head.position.y = 0.9; head.add(cyl(0.25, 0.35, 1.0, 6, steel, 0, 0.5, 0, o));
    for (let i = 0; i < lv; i++) { const t = new THREE.Mesh(G('tor', () => new THREE.TorusGeometry(1, 0.16, 5, 10)), M(c, o)); t.rotation.x = Math.PI / 2; t.scale.setScalar(0.7 - i * 0.12); t.position.y = 1.1 + i * 0.3; head.add(t); }
  } else if (k === 'pulse') {
    head.position.y = 1.25;
    head.add(box(0.9, 0.62, 1.0, c, 0, 0, 0, o), box(0.5, 0.3, 0.5, steel, 0, 0.42, -0.1, o));
    const long = top && br === 'b';
    const barrels = long ? [0] : lv === 1 ? [0] : lv === 2 ? [-0.2, 0.2] : [-0.26, 0, 0.26];
    for (const x of barrels) head.add(box(long ? 0.26 : 0.16, long ? 0.26 : 0.16, long ? 1.7 : 0.9, long ? 0xfff0b0 : steel, x, 0.02, long ? 1.2 : 0.85, o));
    if (top) head.add(box(1.06, 0.16, 0.5, 0xffffff, 0, -0.1, -0.2, o));
  } else if (k === 'arc') {
    head.position.y = 0.9;
    head.add(cyl(0.22, 0.3, 1.3, 6, steel, 0, 0.6, 0, o));
    const wide = top && br === 'b', n = lv;
    for (let i = 0; i < n; i++) { const t = new THREE.Mesh(G('tor', () => new THREE.TorusGeometry(1, 0.16, 5, 10)), M(c, o)); t.rotation.x = Math.PI / 2; t.scale.setScalar((wide ? 0.72 : 0.56) - i * 0.1); t.position.y = 0.55 + i * 0.36; head.add(t); }
    head.add(ball(top ? 0.36 : 0.28, top ? 0xffffff : 0xe7d6ff, 0, 1.45 + (n - 1) * 0.12, 0, o, 1));
  } else if (k === 'rail') {
    head.position.y = 1.2;
    const L = 1.5 + lv * 0.35;
    head.add(box(0.8, 0.7, 1.1, dark, 0, 0.05, -0.1, o), box(0.84, 0.2, 0.6, c, 0, 0.45, -0.2, o));
    head.add(box(0.14, 0.34, L, c, -0.2, 0.05, L / 2 + 0.2, o), box(0.14, 0.34, L, c, 0.2, 0.05, L / 2 + 0.2, o), box(0.12, 0.12, L - 0.2, 0xffe2dc, 0, 0.05, L / 2 + 0.2, o));
    if (top && br === 'b') head.add(box(0.7, 0.12, 0.2, 0xffffff, 0, 0.05, L + 0.1, o), box(0.12, 0.7, 0.2, 0xffffff, 0, 0.05, L + 0.1, o));
    else if (top) head.add(box(0.5, 0.5, 0.36, 0xffffff, 0, 0.05, L + 0.25, o));
  } else {
    head.position.y = 1.0;
    head.add(cyl(0.3, 0.42, 0.5, 6, steel, 0, 0.2, 0, o));
    const cr = (r, h, x, y, z) => { const m = new THREE.Mesh(G('oct', () => new THREE.OctahedronGeometry(1, 0)), M(c, ghost ? 0.5 : 0.92)); m.scale.set(r, h, r); m.position.set(x, y, z); return m; };
    head.add(cr(0.42 + lv * 0.05, 0.75 + lv * 0.1, 0, 1.25, 0));
    if (lv >= 2) head.add(cr(0.2, 0.36, 0.6, 0.85, 0), cr(0.2, 0.36, -0.6, 0.85, 0));
    if (top) { head.add(cr(0.2, 0.36, 0, 0.85, 0.6), cr(0.2, 0.36, 0, 0.85, -0.6)); if (br === 'b') { const t = new THREE.Mesh(G('tor', () => new THREE.TorusGeometry(1, 0.16, 5, 10)), M(0xffffff, o)); t.rotation.x = Math.PI / 2; t.scale.setScalar(0.85); t.position.y = 0.6; head.add(t); } }
  }
  return ghost ? g : shade(g);
}
// ── 적 모형 ── 앞은 +z
const EK = { N: ['enemy-ufo-a', 0, 1.5, 0.3], S: ['enemy-ufo-b', 0, 1.05, 0.25], R: ['enemy-ufo-c', 0, 1.3, 0.3], P: ['enemy-ufo-d-weapon', 0, 2.0, 0.3], F: ['enemy-ufo-a-weapon', 205, 1.5, 3.0], B: ['enemy-ufo-c-weapon', 130, 4.4, 0.9], D: ['enemy-ufo-b-weapon', 40, 1.9, 0.3], M: ['enemy-ufo-d', 100, 1.7, 0.3], C: ['enemy-ufo-c', 60, 1.3, 0.3], W: ['enemy-ufo-d-weapon', 30, 4.4, 0.9], Q: ['enemy-ufo-a-weapon', 300, 4.6, 0.9],
  // 우주선 묶음: [이름, 색(metalRed 자리), 크기, 높이, 'spc', 몸통 색]
  T: ['craft_cargoA', 0xff8a3c, 0.85, 0.45, 'spc'], Z: ['craft_speederA', 0x4fd6ff, 0.7, 0.45, 'spc'], X: ['craft_miner', 0xc04fff, 2.3, 0.9, 'spc', 0x565b7a] };
function mkEnemyKit(k) {
  const [n, hue, sc, y, src, body] = EK[k], g = new THREE.Group(), flat = src === 'spc' && SPC;
  if (src === 'spc' && !SPC) return mkEnemyKit(k === 'X' ? 'B' : k === 'T' ? 'P' : 'N');
  const b = flat ? SPC.get(n, body ? { metalRed: hue, metal: body } : { metalRed: hue }, 'e' + k) : KIT.get(n, hue); b.scale.setScalar(sc); b.position.y = y; if (flat) b.rotation.y = Math.PI; g.add(b);
  g.userData.kit = b; g.userData.y = y; g.userData.spin = !flat && !n.includes('weapon');
  if (S.ENEMIES[k].cap || (flat && S.ENEMIES[k].cloak)) {          // 방패: 옅은 공 모양
    const bub = new THREE.Mesh(G('s2', () => new THREE.IcosahedronGeometry(1, 2)), new THREE.MeshBasicMaterial({ color: 0x7fe0ff, transparent: true, opacity: 0.28, depthWrite: false }));
    const bx = SPC.box(n), r = Math.max(bx.max.x - bx.min.x, bx.max.z - bx.min.z) * sc * 0.62; bub.scale.setScalar(r); bub.position.y = y + r * 0.45; g.add(bub); g.userData.bub = bub; bub.visible = !!S.ENEMIES[k].cap;
  }
  if (BOSS[k]) { const beam = KIT.get('enemy-ufo-beam', 0, 0.55); beam.scale.set(1.6, 1.0, 1.6); beam.position.y = 0; g.add(beam); g.userData.beam = { material: KIT.mat(0, 0.55) }; }
  return g;
}
function mkEnemy(k) {
  if (BL) return BL.ship(k, S.ENEMIES[k]);
  if (KIT) return mkEnemyKit(k);
  const g = new THREE.Group(), c = ECOL[k], dark = 0x27344d; k = k === 'D' || k === 'M' || k === 'Z' ? 'N' : k === 'C' ? 'R' : k === 'T' ? 'P' : k === 'Q' || k === 'W' || k === 'X' ? 'B' : k;
  if (k === 'N') { g.add(box(0.8, 0.55, 1.0, c, 0, 0.55, 0), box(0.96, 0.3, 1.1, dark, 0, 0.2, 0), box(0.5, 0.3, 0.3, 0xffe9a8, 0, 0.72, 0.42), cyl(0.05, 0.05, 0.5, 4, dark, 0.25, 1.05, -0.3)); }
  else if (k === 'S') { g.add(ball(0.36, c, 0, 0.42, 0, 1, 1), box(0.22, 0.14, 0.1, 0x10202e, 0, 0.48, 0.32), box(0.7, 0.08, 0.2, dark, 0, 0.12, 0)); }
  else if (k === 'R') { const w = cone(0.42, 1.5, 4, c, 0, 0.42, 0.1); w.rotation.x = Math.PI / 2; w.scale.z = 0.3; g.add(w, box(0.9, 0.16, 0.3, dark, 0, 0.18, -0.4), box(0.2, 0.3, 0.5, 0xfff0c9, 0, 0.62, -0.25)); }
  else if (k === 'P') { g.add(box(1.25, 0.8, 1.5, c, 0, 0.7, 0), box(1.45, 0.4, 1.6, dark, 0, 0.25, 0), box(1.4, 0.95, 0.22, 0xaab8cc, 0, 0.75, 0.82), box(0.3, 0.9, 1.3, 0xaab8cc, 0.72, 0.75, 0), box(0.3, 0.9, 1.3, 0xaab8cc, -0.72, 0.75, 0), box(0.5, 0.2, 0.12, 0xff6a5e, 0, 0.95, 0.95)); }
  else if (k === 'F') {
    const b = new THREE.Group(); b.position.y = 2.5; g.add(b); g.userData.body = b;
    b.add(cyl(0.55, 0.75, 0.22, 8, c, 0, 0, 0), ball(0.32, 0xf0e4ff, 0, 0.16, 0, 1, 1), box(1.7, 0.05, 0.16, dark, 0, 0.36, 0), box(0.16, 0.05, 1.7, dark, 0, 0.36, 0));
    g.userData.rotor = b.children[2]; g.userData.rotor2 = b.children[3];
    const sh = new THREE.Mesh(G('disc', () => new THREE.CircleGeometry(1, 12)), new THREE.MeshBasicMaterial({ color: 0x23344f, transparent: true, opacity: 0.25 })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.13; sh.scale.setScalar(0.6); g.add(sh);
  } else {
    g.add(box(2.4, 1.5, 3.0, c, 0, 1.25, -0.2), box(2.7, 0.7, 3.2, dark, 0, 0.4, -0.2), box(1.6, 0.9, 1.3, 0xffc93c, 0, 2.35, -0.8), box(1.2, 0.4, 0.1, 0x16233a, 0, 2.45, -0.12));
    const drill = new THREE.Group(); drill.position.set(0, 1.15, 1.35); const dc = cone(1.2, 2.3, 7, 0xcfd9e6, 0, 0, 1.1); dc.rotation.x = Math.PI / 2; drill.add(dc, cyl(1.2, 1.2, 0.3, 7, dark, 0, 0, 0)); drill.children[1].rotation.x = Math.PI / 2; g.add(drill); g.userData.drill = drill;
  }
  g.scale.setScalar(BOSS[k] ? 1.1 : 1.3);
  return shade(g);
}
const ofShip = i => Object.fromEntries(Object.entries(B3.SHIPS).map(([k, v]) => [k, v[i]]));
const E_TOP = BL ? ofShip(2) : KIT ? { N: 1.5, S: 1.1, R: 1.3, P: 2.0, F: 4.3, B: 4.6, D: 1.8, Q: 4.8, M: 1.7, C: 1.3, W: 4.6, T: 1.7, Z: 1.9, X: 3.6 } : { N: 1.9, S: 1.4, R: 1.5, P: 2.4, F: 4.3, B: 4.0, D: 1.9, Q: 4.0, M: 1.9, C: 1.5, W: 4.0, T: 2.4, Z: 1.9, X: 4.0 }, E_MID = BL ? ofShip(3) : KIT ? { N: 0.7, S: 0.5, R: 0.6, P: 0.9, F: 3.4, B: 2.2, D: 0.8, Q: 2.2, M: 0.8, C: 0.6, W: 2.2, T: 0.8, Z: 0.8, X: 1.8 } : { N: 0.8, S: 0.5, R: 0.5, P: 1.0, F: 3.2, B: 1.5, D: 0.8, Q: 1.5, M: 0.8, C: 0.5, W: 1.5, T: 1.0, Z: 0.8, X: 1.5 };

// 사거리 원과 미리 보기
const rangeRing = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false }));
const rangeDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.13, depthWrite: false }));
rangeRing.rotation.x = rangeDisc.rotation.x = -Math.PI / 2; rangeRing.position.y = BL ? 0.27 : 0.16; rangeDisc.position.y = BL ? 0.25 : 0.14; rangeRing.visible = rangeDisc.visible = false; scene.add(rangeRing, rangeDisc);
let ghost = null, ghostSig = '', mouseAt = null, hovKind = '';

// ── 카메라 ── 비스듬히 내려다봄. 세로 화면이면 맵을 세로로 돌려요.
const cam = { tx: 16, tz: 10, zoom: 1, dist: 60, yaw: 0, pitch: 0.96 };
function fitCamera() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  cam.yaw = w < h * 0.85 ? Math.PI / 2 : 0;
  const pts = [[-5, -4], [36.5, -4], [36.5, 24], [-5, 24]], v = new THREE.Vector3();
  const topPad = (PHONE ? 60 : 70) / h, botPad = (cam.yaw ? 190 : PHONE ? 84 : 96) / h;
  cam.tx = 16.5; cam.tz = 10; cam.zoom = 1;
  for (let d = 24; d < 200; d += 2) {
    cam.dist = d; placeCamera();
    let ok = true;
    for (const [x, z] of pts) { v.set(x, 0, z).project(camera); if (Math.abs(v.x) > 0.97 || v.y > 1 - topPad * 2 || v.y < -1 + botPad * 2) { ok = false; break; } }
    if (ok) break;
  }
}
function placeCamera() {
  const d = cam.dist * cam.zoom, cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  camera.position.set(cam.tx + Math.sin(cam.yaw) * cp * d, sp * d, cam.tz + Math.cos(cam.yaw) * cp * d);
  camera.lookAt(cam.tx, 0, cam.tz); camera.updateMatrixWorld();
}
addEventListener('resize', fitCamera); fitCamera();

// =====================================================================
//  판 상태
// =====================================================================
// GS.st = sim.js 의 상태. solo 는 내 시계로, net 은 서버 시계로 틱을 돌려요.
const GS = { st: null, mode: '', me: 0, names: ['나'], acc: 0, speed: 1, paused: false, id: '',
  log: [], li: 0, snaps: [], t0: 0, off: 0, rtt: 999, shown: '', sel: null, kind: '', hover: null, prev: new Map() };
const DELAY = 3;          // 협동: 서버 시계보다 이만큼(틱) 늦게 계산해서 명령이 제때 도착하게 해요
const SNAP_EVERY = 40, SNAP_KEEP = 45;
let events = [];

function startMatch(mode, diff, crew, me, names, id, map) {
  setMap(map || 'ice');
  GS.st = S.newMatch({ diff, crew, map: MAP_ID }); if (mode === 'solo') { S.command(GS.st, { t: 'load', p: me, l: loadStr(), s: skinStr() }); if (PREVIEW) GS.st.pl[me].m += 5000 * S.U; }
  GS.mode = mode; GS.me = me; GS.names = names; GS.id = id;
  GS.acc = 0; GS.speed = 1; GS.paused = false; GS.log = []; GS.li = 0; GS.snaps = []; GS.shown = ''; GS.sel = null; GS.kind = ''; GS.prev = new Map();
  GS.banWave = 0; GS.placed = false; nextSig = ''; panelSig = ''; dockSig = '';
  clearObjects();
  for (const id in padMesh) padMesh[id].g.visible = id in GS.st.pads;
  $('startScreen').classList.add('hidden'); $('lobby').classList.add('hidden'); $('resultModal').classList.add('hidden');
  $('hud').classList.remove('hidden'); $('dock').classList.remove('hidden'); $('next').classList.remove('hidden'); $('setBtn').classList.remove('hidden');
  $('mates').classList.toggle('hidden', crew < 2);
  GS.mode = mode; GS.me = me; buildDock(); fitCamera();
  banner('준비', '포탑을 세우세요', 2600);
}
window.KCODE?.(() => GS.st && GS.mode === 'net' ? NET.code : '');   // 화면 위 방 번호 (/roomcode.js)
function endMatch() {
  { const cp = document.getElementById('cancelPill'); if (cp) cp.classList.add('hidden'); }
  GS.st = null; GS.mode = ''; GS.sel = null; GS.kind = '';
  clearObjects(); for (const id in padMesh) { padMesh[id].g.visible = true; padMesh[id].ring.visible = false; }
  rangeRing.visible = rangeDisc.visible = false; if (ghost) { scene.remove(ghost); ghost = null; ghostSig = ''; }
  for (const id of ['hud', 'dock', 'next', 'mates', 'panel', 'setBtn', 'resultModal', 'setModal']) $(id).classList.add('hidden');
}
// 내 명령: 혼자면 바로, 협동이면 서버에 보내고 돌아오는 것을 넣어요
function act(c) {
  if (!GS.st) return;
  c.p = GS.me;
  if (GS.mode === 'solo') { const ok = S.command(GS.st, c, events); if (!ok) SND.no(); return ok; }
  if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'cmd', c }));
  return true;
}
// 협동: 틱 k 의 명령은 st.tick === k 일 때(그 틱을 계산하기 직전) 넣어요
function advance(target, ev) {
  const st = GS.st;
  while (st.tick < target) {
    while (GS.li < GS.log.length && GS.log[GS.li][0] <= st.tick) { S.command(st, GS.log[GS.li][1], ev); GS.li++; }
    if (st.tick % SNAP_EVERY === 0) { GS.snaps.push({ tick: st.tick, li: GS.li, s: JSON.stringify(st) }); if (GS.snaps.length > SNAP_KEEP) GS.snaps.shift(); }
    S.step(st, PI, ev);
  }
}
// 늦게 온 명령: 그 전 저장 지점으로 되돌아가 다시 계산
function rollback(tick) {
  const now = GS.st.tick; let sn = null;
  while (GS.snaps.length && GS.snaps[GS.snaps.length - 1].tick > tick) GS.snaps.pop();
  if (GS.snaps.length) sn = GS.snaps.pop();
  if (sn) { GS.st = JSON.parse(sn.s); GS.li = sn.li; }
  else { GS.st = S.newMatch({ diff: GS.st.diff, crew: GS.st.crew0, map: GS.st.map }); GS.li = 0; }
  advance(now, null);
}
function netTick() { return Math.floor((Date.now() + GS.off - GS.t0) / 50) - DELAY; }

// =====================================================================
//  그리기: 상태 → 모형
// =====================================================================
const towers = {};            // 받침대 id → { g, sig }
const enemies = new Map();    // 적 id → { g, k, bar, fg, x, z, y }
const fx = [];
function clearObjects() {
  for (const id in towers) { towerG.remove(towers[id].g); delete towers[id]; }
  for (const e of enemies.values()) { enemyG.remove(e.g); barG.remove(e.bar); } enemies.clear();
  for (const f of fx) fxG.remove(f.m); fx.length = 0; if (FX) FX.clear();
}
function syncTowers() {
  const st = GS.st;
  for (const id of new Set([...Object.keys(towers), ...(st ? Object.keys(st.pads) : [])])) {
    const sk = tw0 => +((st.pl[tw0.o] || {}).s || '')[S.ALL_IDS.indexOf(tw0.k)] || 0;
    const tw = st && st.pads[id], sig = tw ? tw.k + tw.lv + tw.br + tw.o + sk(tw) : '', cur = towers[id];
    if ((cur ? cur.sig : '') === sig) continue;
    if (cur) { towerG.remove(cur.g); delete towers[id]; }
    if (tw) {
      const g = mkTower(tw.k, tw.lv, tw.br, false, sk(tw)); g.position.set(tw.x, 0, tw.z);
      if (st.crew0 > 1) { const r = new THREE.Mesh(G('ring', () => new THREE.TorusGeometry(1.22, 0.09, 5, 20)), new THREE.MeshBasicMaterial({ color: PCOL[tw.o] })); r.rotation.x = Math.PI / 2; r.scale.setScalar(BL ? 0.94 : 0.82); r.position.y = BL ? 0.24 : 0.42; g.add(r); }
      g.scale.setScalar(0.01); g.userData.pop = 0;
      towerG.add(g); towers[id] = { g, sig, k: tw.k, yaw: cam.yaw ? -Math.PI / 2 : 0 };
    }
  }
}
// 설치할 자리를 고르는 동안에는 세워진 포탑을 비치게 해서 뒤에 가려진 칸이 보이게 해요
const seeMats = new Map();
function seeThrough(g, on) {
  if (!!g.userData.see === on) return; g.userData.see = on;
  g.traverse(m => {
    if (!m.isMesh) return;
    if (!on) { if (m.userData.mat) { m.material = m.userData.mat; m.userData.mat = null; } return; }
    let c = seeMats.get(m.material); if (!c) { c = m.material.clone(); c.onBeforeCompile = m.material.onBeforeCompile; c.customProgramCacheKey = m.material.customProgramCacheKey; c.transparent = true; c.opacity = 0.2; c.depthWrite = false; seeMats.set(m.material, c); }
    m.userData.mat = m.material; m.material = c;
  });
}
const _v = [0, 0, 0], _q = new THREE.Quaternion();
function syncEnemies(alpha, dt, time) {
  const st = GS.st, seen = new Set();
  if (st) for (const e of st.en) {
    seen.add(e.id);
    let o = enemies.get(e.id);
    if (!o) {
      const g = mkEnemy(e.k), bar = new THREE.Group();
      const bg = new THREE.Mesh(G('pl', () => new THREE.PlaneGeometry(1, 1)), new THREE.MeshBasicMaterial({ color: 0x101a2c, depthTest: false })), fg = new THREE.Mesh(G('pl'), new THREE.MeshBasicMaterial({ color: BOSS[e.k] ? 0xff6a5e : 0x7ddc7a, depthTest: false }));
      const w = BOSS[e.k] ? 3.4 : e.k === 'P' || e.k === 'D' ? 1.5 : 1.0; bg.scale.set(w + 0.12, 0.22, 1); fg.scale.set(w, 0.12, 1); fg.position.z = 0.01; bar.add(bg, fg); bar.renderOrder = 5; bg.renderOrder = 5; fg.renderOrder = 6; bar.userData.w = w;
      enemyG.add(g); barG.add(bar); o = { g, k: e.k, bar, fg, x: 0, z: 0 }; enemies.set(e.id, o);
    }
    const pd = GS.prev.has(e.id) ? GS.prev.get(e.id) : e.d, d = pd + (e.d - pd) * alpha;
    const RP = routeOf(e); S.posAt(RP, d, _v); o.x = _v[0]; o.z = _v[1];
    const sg = RP.seg[_v[2]], want = Math.atan2(sg.bx - sg.ax, sg.bz - sg.az);
    let dy = want - o.g.rotation.y; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    o.g.rotation.y += dy * Math.min(1, dt * 10);
    o.g.position.set(o.x, !KIT && !BL && e.k === 'S' ? Math.abs(Math.sin(time * 9 + e.id)) * 0.12 : 0, o.z);
    const u = o.g.userData;
    if (u.rotor) { u.rotor.rotation.y = time * 30; u.rotor2.rotation.y = time * 30; u.body.position.y = 2.5 + Math.sin(time * 3 + e.id) * 0.15; }
    if (u.drill) u.drill.rotation.z = time * 9;
    if (u.kit) { u.kit.position.y = u.y + Math.sin(time * 3 + e.id) * 0.08; if (u.spin) u.kit.rotation.y = time * 2 + e.id; u.kit.rotation.x = u.spin ? 0 : 0.08; if (u.beam) u.beam.material.opacity = 0.4 + 0.2 * Math.sin(time * 8); }
    o.slow = e.st > 0; if (FX && o.slow && !e.hd && Math.random() < dt * 5) FX.frost(o.x, E_MID[e.k], o.z);
    if (u.bub && S.ENEMIES[e.k].cloak) u.bub.visible = !!e.hd;
    else if (u.hump) { u.sink = clamp((u.sink || 0) + (e.hd ? dt : -dt) * 4, 0, 1); u.kit.position.y = u.kit.position.y * (1 - u.sink) - u.sink * 0.5; u.kit.visible = u.sink < 0.97; u.hump.visible = u.sink > 0.4; u.hump.scale.set(0.95, 0.34 * u.sink, 1.15); }
    else if (u.kit && S.ENEMIES[e.k].cloak) { const sc = EK[e.k][2], t = e.hd ? 0.1 : 1; u.kit.scale.y += (sc * t - u.kit.scale.y) * Math.min(1, dt * 12); if (e.hd) u.kit.position.y = 0.25; }
    const f = clamp(e.hp / e.mhp, 0, 1), show = (f < 1 || !!BOSS[e.k]) && !e.hd;
    o.bar.visible = show;
    if (show) { o.bar.position.set(o.x, E_TOP[e.k] + 0.35, o.z); o.bar.quaternion.copy(camera.quaternion); o.fg.scale.x = Math.max(0.001, o.bar.userData.w * f); o.fg.position.x = -o.bar.userData.w * (1 - f) / 2; o.fg.material.color.setHex(e.st > 0 ? 0x6fe3ff : BOSS[e.k] ? 0xff6a5e : 0x7ddc7a); }
  }
  for (const [id, o] of enemies) if (!seen.has(id)) { enemyG.remove(o.g); barG.remove(o.bar); enemies.delete(id); }
}
// 효과
function addFx(m, life, kind, a) { fxG.add(m); fx.push({ m, t: 0, life, kind, a }); }
function beam(x0, y0, z0, x1, y1, z1, color, w, life) {
  const m = new THREE.Mesh(G('b', () => new THREE.BoxGeometry(1, 1, 1)), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 }));
  const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dy, dz) || 0.01;
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.scale.set(w, w, L); m.lookAt(x1, y1, z1); addFx(m, life, 'fade');
}
function ringFx(x, y, z, r, color, life) {
  const m = new THREE.Mesh(G('rf', () => new THREE.RingGeometry(0.8, 1, 28)), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); addFx(m, life, 'ring', r);
}
function puff(x, y, z, color, r) {
  const m = new THREE.Mesh(G('s0', () => new THREE.IcosahedronGeometry(1, 0)), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 }));
  m.position.set(x, y, z); addFx(m, 0.28, 'puff', r);
}
function bits(x, y, z, color, n, sp) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(G('b', () => new THREE.BoxGeometry(1, 1, 1)), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 }));
    m.scale.setScalar(0.12 + Math.random() * 0.16); m.position.set(x, y, z);
    const a = Math.random() * 6.28, v = sp * (0.5 + Math.random());
    addFx(m, 0.55 + Math.random() * 0.25, 'bit', { vx: Math.cos(a) * v, vy: 3 + Math.random() * 4, vz: Math.sin(a) * v });
  }
}
function showEvents() {
  for (const e of events) {
    if (e.e === 'shot') {
      const tw = towers[e.pad]; if (!tw) continue; const pm = tw.g.position;
      const tgt = enemies.get(e.ids[0]), ty = tgt ? E_MID[tgt.k] : 0.5, tx = e.x, tz = e.z;
      if (tw) { tw.yaw = Math.atan2(tx - pm.x, tz - pm.z); tw.kick = 1; }
      const my = tw && tw.g.userData.my ? tw.g.userData.my : e.k === 'arc' ? 2.8 : e.k === 'ice' ? 2.6 : 1.6;
      if (FX) {
        const a = Math.atan2(tx - pm.x, tz - pm.z), g = tw.g.userData, L = e.k === 'pulse' || e.k === 'rail' || e.k === 'aa' ? g.len : 0;
        FX.shot(e.k, e.br, [pm.x + Math.sin(a) * L, my, pm.z + Math.cos(a) * L], [tx, ty, tz], g.tint, e.k === 'bolt' ? e.ids.map(id => enemies.get(id)).filter(Boolean).map(o => [o.x, E_MID[o.k], o.z]) : null); SND[e.k](); continue;
      }
      if (e.k === 'pulse' || e.k === 'rail') { const a = Math.atan2(tx - pm.x, tz - pm.z), L = tw && tw.g.userData.len ? tw.g.userData.len : e.k === 'rail' ? 2.6 : 1.5; puff(pm.x + Math.sin(a) * L, my, pm.z + Math.cos(a) * L, e.k === 'rail' ? 0xffb1a6 : 0xfff0a8, e.k === 'rail' ? 0.7 : 0.4); }
      if (e.k === 'pulse') { beam(pm.x, my, pm.z, tx, ty, tz, e.br === 'b' ? 0xfff6c9 : 0xffe17a, e.br === 'b' ? 0.14 : 0.08, 0.09); SND.pulse(); }
      else if (e.k === 'rail') { beam(pm.x, my, pm.z, tx, ty, tz, 0xffd9d3, 0.2, 0.26); beam(pm.x, my, pm.z, tx, ty, tz, 0xff5544, 0.34, 0.16); if (e.br === 'b') ringFx(tx, 0.2, tz, 3, 0xff8a7e, 0.3); SND.rail(); }
      else if (e.k === 'arc') { beam(pm.x, my, pm.z, tx, ty, tz, 0xd9c2ff, 0.1, 0.12); ringFx(tx, 0.2, tz, e.br === 'b' ? 4.6 : 3.2, 0xb98cff, 0.38); SND.arc(); }
      else if (e.k === 'aa') { beam(pm.x, my, pm.z, tx, ty, tz, 0xb8ffb0, 0.09, 0.08); puff(tx, ty, tz, 0xd8ffd0, 0.5); SND.aa(); }
      else if (e.k === 'bolt') {
        let px = pm.x, py = my, pz = pm.z;
        e.ids.forEach((id, i) => { const o = enemies.get(id); if (!o) return; const y = E_MID[o.k]; beam(px, py, pz, o.x, y, o.z, i ? 0xfff27a : 0xffffff, i ? 0.1 : 0.16, 0.16); puff(o.x, y, o.z, 0xfff6a8, 0.6); px = o.x; py = y; pz = o.z; });
        SND.bolt();
      }
      else { beam(pm.x, my, pm.z, tx, ty, tz, 0xc9f5ff, 0.09, 0.14); ringFx(tx, 0.2, tz, e.br === 'b' ? 3.2 : 0.9, 0x6fe3ff, 0.4); SND.ice(); }
    } else if (FX && e.e === 'kill') { S.posAt(routeOf(e), e.d, _v); FX.kill(_v[0], E_MID[e.k], _v[1], ECOL[e.k], BOSS[e.k] ? 2 : 'PDCT'.includes(e.k) ? 1 : 0); SND.kill(); if (BOSS[e.k]) SND.boss(); }
    else if (e.e === 'kill') {
      S.posAt(routeOf(e), e.d, _v); puff(_v[0], E_MID[e.k], _v[1], BOSS[e.k] ? 0xffc93c : 0xffffff, BOSS[e.k] ? 5 : e.k === 'P' ? 1.6 : 0.9); bits(_v[0], E_MID[e.k], _v[1], ECOL[e.k], BOSS[e.k] ? 26 : e.k === 'P' ? 9 : 5, BOSS[e.k] ? 7 : 3.5); SND.kill();
      if (BOSS[e.k]) { for (let i = 0; i < 6; i++) setTimeout(() => puff(_v[0] + (Math.random() - 0.5) * 4, 1 + Math.random() * 2, _v[1] + (Math.random() - 0.5) * 4, 0xff8a3c, 2.2), i * 90); SND.boss(); }
    } else if (e.e === 'leak') { hurt(); SND.leak(); if (FX) { const q = MAP.path[MAP.path.length - 1]; FX.leak(q[0] + 2.6, q[1]); } }
    else if (e.e === 'heal') { const o = enemies.get(e.id); if (o) FX ? FX.heal(o.x, o.z) : ringFx(o.x, 0.3, o.z, 3.5, 0x7dff9a, 0.5); }
    else if (e.e === 'wave') {
      const bq = GS.st && GS.st.q.find(q => BOSS[q[1]]), boss = !!bq;
      banner(boss ? '보스' : '웨이브', boss ? S.ENEMIES[bq[1]].name + '이 옵니다' : e.n + (e.n <= S.CLEAR_WAVE ? ' / ' + S.CLEAR_WAVE : ''), 1700); boss ? SND.boss() : SND.wave();
    }
    else if (e.e === 'place' || e.e === 'up' || e.e === 'sell') { SND[e.e](); const q = FX && S.cellXY(MAP_ID, e.pad); if (q) e.e === 'place' ? FX.place(q[0], q[1], BL.SKIRT[MAP_ID][0]) : FX[e.e](q[0], q[1]); }
    else if (e.e === 'give' && e.to === GS.me) toast(GS.names[e.p] + '에게서 ' + e.a + ' 받음');
    else if (e.e === 'leave') toast(GS.names[e.p] + ' 나감');
  }
  events.length = 0;
}
let hurtT = 0;
function hurt() { hurtT = 1; }
function updateFx(dt) {
  if (FX) FX.update(dt);
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i]; f.t += dt; const u = f.t / f.life;
    if (u >= 1) { fxG.remove(f.m); f.m.material.dispose(); fx.splice(i, 1); continue; }
    if (f.kind === 'ring') { f.m.scale.setScalar(0.3 + (f.a - 0.3) * (1 - (1 - u) * (1 - u))); f.m.material.opacity = 0.9 * (1 - u); }
    else if (f.kind === 'bit') { f.a.vy -= 14 * dt; f.m.position.x += f.a.vx * dt; f.m.position.y = Math.max(0.1, f.m.position.y + f.a.vy * dt); f.m.position.z += f.a.vz * dt; f.m.rotation.x += dt * 8; f.m.rotation.y += dt * 6; f.m.material.opacity = Math.min(1, (1 - u) * 2.5); }
    else if (f.kind === 'puff') { f.m.scale.setScalar(0.2 + f.a * u); f.m.material.opacity = 0.9 * (1 - u); }
    else f.m.material.opacity = 1 - u;
  }
  if (hurtT > 0) { hurtT = Math.max(0, hurtT - dt * 2.2); $('hurt').style.opacity = hurtT; }
}

// =====================================================================
//  화면 글자: 위쪽 숫자, 다음 웨이브, 아래 카드, 고른 포탑 창
// =====================================================================
const txt = {};
function setTxt(id, v) { if (txt[id] !== v) { txt[id] = v; $(id).textContent = v; } }
let banT = 0, toastT = 0;
function banner(a, b, ms) { $('banA').textContent = a; $('banB').textContent = b; $('banner').classList.add('on'); clearTimeout(banT); banT = setTimeout(() => $('banner').classList.remove('on'), ms || 1800); }
function toast(s) { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 1500); }
const STAR = on => '<svg viewBox="0 0 24 24"' + (on ? ' class="on"' : '') + '><path d="M12 2.5l2.9 6.2 6.6.8-4.9 4.6 1.3 6.6L12 17.4l-5.9 3.3 1.3-6.6L2.5 9.5l6.6-.8z"/></svg>';
const stars = n => STAR(n >= 1) + STAR(n >= 2) + STAR(n >= 3);

let dockSig = '', nextSig = '', panelSig = '';
function buildDock() {
  const me = GS.st.pl[GS.me]; GS.dockL = me.l; GS.kinds = S.ALL_IDS.filter(k => S.owns(me, k));
  let h = '<div id="cards"' + (GS.kinds.length > 4 ? ' class="many"' : '') + '>';
  GS.kinds.forEach((k, i) => { h += '<button class="tcard" data-k="' + k + '" type="button"><kbd>' + (i + 1) + '</kbd><span class="dot" style="background-image:url(icon-' + k + '.png)"></span><span class="n">' + S.TOWERS[k].name + '</span><span class="c">' + S.TOWERS[k].lv[0].cost + '</span></button>'; });
  h += '</div>'; document.body.classList.toggle('dock2', GS.kinds.length > 4);
  if (GS.mode === 'solo') h += '<button id="speedBtn" type="button">x1</button>';
  h += '<button id="readyBtn" type="button"></button>';
  $('dock').innerHTML = h;
}
$('dock').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !GS.st) return;
  if (b.dataset.k) pickKind(b.dataset.k);
  else if (b.id === 'speedBtn') { GS.speed = GS.speed === 1 ? 2 : 1; }
  else if (b.id === 'readyBtn') ready();
  b.blur();
});
$('dock').addEventListener('pointerover', e => { const b = e.target.closest('.tcard'); if (b && e.pointerType === 'mouse') GS.tip = b.dataset.k; });
$('dock').addEventListener('pointerout', e => { const b = e.target.closest('.tcard'); if (b && !b.contains(e.relatedTarget)) GS.tip = ''; });
function pickKind(k) {
  GS.kind = GS.kind === k ? '' : k;
  if (GS.sel && GS.st.pads[GS.sel]) GS.sel = null;      // 세워진 포탑을 보고 있었으면 닫고 설치 모드로
}
function ready() { const st = GS.st; if (st && st.phase === 'prep' && !st.pl[GS.me].ready && !st.pl[GS.me].gone) { act({ t: 'ready' }); } }

function updateHud() {
  const st = GS.st, me = st.pl[GS.me], m = S.money(st, GS.me);
  if (GS.dockL !== me.l) { buildDock(); dockSig = ''; cancelSig = ''; }
  setTxt('hpTxt', String(st.hp)); $('hpTag').classList.toggle('low', st.hp <= 6);
  setTxt('moneyTxt', String(m));
  setTxt('waveTxt', (st.wave || 1) + (st.endless || st.wave > S.CLEAR_WAVE ? '' : ' / ' + S.CLEAR_WAVE));
  // 아래 카드
  const sig = m + '|' + GS.kind + '|' + st.phase + '|' + (st.prep > 0 ? Math.ceil(st.prep / 20) : st.prep) + '|' + me.ready + '|' + GS.speed + '|' + me.n + '|' + me.gone;
  if (sig !== dockSig) {
    dockSig = sig;
    const full = me.n >= S.TOWER_CAP[st.crew0];
    for (const b of $('dock').querySelectorAll('.tcard')) { const k = b.dataset.k; b.classList.toggle('sel', GS.kind === k); b.classList.toggle('poor', full || m < S.TOWERS[k].lv[0].cost || me.gone); }
    const sb = $('speedBtn'); if (sb) { sb.textContent = 'x' + GS.speed; sb.classList.toggle('on', GS.speed > 1); }
    const rb = $('readyBtn');
    if (st.phase === 'prep' && !me.ready && !me.gone) { rb.className = ''; rb.innerHTML = (st.wave === 0 ? '시작' : '준비 완료') + (st.prep > 0 ? '<b>' + Math.ceil(st.prep / 20) + '초</b>' : ''); }
    else { rb.className = 'wait'; rb.innerHTML = st.phase === 'prep' ? '기다리는 중' : st.phase === 'wave' ? '전투 중' : ''; }
  }
  // 다음 웨이브 미리 보기
  const nw = st.phase === 'wave' ? st.wave + 1 : st.wave + 1, ns = nw + '|' + st.crew + '|' + st.phase + '|' + st.endless;
  if (ns !== nextSig) {
    nextSig = ns; let h = '';
    if ((nw <= S.CLEAR_WAVE || st.endless) && st.phase !== 'lost' && st.phase !== 'clear') {
      const cnt = {}; for (const q of S.schedule(st, nw)) cnt[q[1]] = (cnt[q[1]] || 0) + 1;
      h = '<span class="pill lab">' + (st.phase === 'wave' ? '다음' : '이번') + '</span>';
      for (const k of S.ENEMY_IDS) if (cnt[k]) h += '<span class="pill"><i style="background-image:url(icon-enemy-' + k.toLowerCase() + '.png)"></i>' + S.ENEMIES[k].name + '<b>' + cnt[k] + '</b></span>';
    }
    $('next').innerHTML = h;
  }
  // 같이 하는 친구
  if (st.crew0 > 1) {
    let h = '';
    st.pl.forEach((p, i) => { if (i === GS.me) return; h += '<span class="pill' + (p.gone ? ' gone' : p.ready && st.phase === 'prep' ? ' rdy' : '') + '"><i style="background:' + hex(PCOL[i]) + '"></i>' + GS.names[i] + '<b>' + Math.floor(p.m / S.U) + '</b>' + (!p.gone && !me.gone && m >= 50 ? '<button data-give="' + i + '" type="button">50 보내기</button>' : '') + '</span>'; });
    if (txt.mates !== h) { txt.mates = h; $('mates').innerHTML = h; }
  }
}
$('mates').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.give) act({ t: 'give', to: +b.dataset.give, a: 50 }); });

const sec = t => (t * S.TICK).toFixed(2).replace(/0$/, '');
const pctOf = v => Math.round((1 - v) * 100);
const statLine = (s) => s.aura ? '주변 포탑 간격 <b>-' + pctOf(s.spd) + '%</b> · 사거리 <b>+' + s.add + '</b> · 범위 <b>' + s.rng + '</b>'
  : '공격 <b>' + (s.chain ? s.chain.join(' · ') : s.dmg) + '</b> · 간격 <b>' + sec(s.per) + '초</b> · 사거리 <b>' + s.rng + '</b>' + (s.slow ? ' · 감속 <b>' + Math.round(s.slow * 100) + '%</b>' : '') + (s.max ? ' · 최대 <b>' + s.max + '기</b>' : '') + (s.fx ? ' · <em>' + s.fx + '</em>' : '');
function diffLine(a, b) {
  const out = [];
  if (b.aura) { out.push('간격 -' + pctOf(a.spd) + ' → <em>-' + pctOf(b.spd) + '%</em>', '사거리 +' + a.add + ' → <em>+' + b.add + '</em>', '범위 ' + a.rng + ' → <em>' + b.rng + '</em>'); return out.join(' · '); }
  if (b.dmg !== a.dmg) out.push('공격 ' + a.dmg + ' → <em>' + b.dmg + '</em>');
  if (b.chain && b.chain.length !== a.chain.length) out.push('연쇄 ' + a.chain.length + ' → <em>' + b.chain.length + '기</em>');
  if (b.per !== a.per) out.push('간격 ' + (a.per * S.TICK).toFixed(2) + ' → <em>' + (b.per * S.TICK).toFixed(2) + '</em>');
  if (b.rng !== a.rng) out.push('사거리 ' + a.rng + ' → <em>' + b.rng + '</em>');
  if ((b.slow || 0) !== (a.slow || 0)) out.push('감속 ' + Math.round((a.slow || 0) * 100) + ' → <em>' + Math.round(b.slow * 100) + '%</em>');
  if ((b.max || 1) !== (a.max || 1)) out.push('대상 ' + (a.max || 1) + ' → <em>' + b.max + '기</em>');
  if (b.fx && b.fx !== a.fx) out.push('<em>' + b.fx + '</em>'); else if (b.pierce && !a.pierce) out.push('<em>장갑 무시</em>');
  return out.join(' · ');
}
// 포탑을 고른 동안: 그 카드 바로 위에 작은 취소 단추 (설명 창이 떠 있으면 숨김)
const cancelPill = document.createElement('button'); cancelPill.id = 'cancelPill'; cancelPill.type = 'button'; cancelPill.className = 'hidden'; cancelPill.textContent = '취소'; document.body.appendChild(cancelPill);
cancelPill.addEventListener('click', () => { GS.kind = ''; GS.sel = null; cancelPill.blur(); });
let cancelSig = '';
function updateCancel(busy) {
  const on = !!GS.st && !!GS.kind && !busy, sig = on ? GS.kind + innerWidth + 'x' + innerHeight : '';
  cancelPill.classList.toggle('hidden', !on);
  if (sig === cancelSig || !on) return; cancelSig = sig;
  const r = $('dock').querySelector('.tcard[data-k="' + GS.kind + '"]').getBoundingClientRect();
  cancelPill.style.left = (r.left + r.width / 2) + 'px'; cancelPill.style.bottom = (innerHeight - r.top + 6) + 'px';
}
function updatePanel() {
  const st = GS.st, id = GS.sel, el = $('panel');
  const tw = id ? st.pads[id] : null, m = S.money(st, GS.me), me = st.pl[GS.me], kind = PHONE ? (GS.kind && id && !st.pads[id] && S.cellXY(st.map, id) ? GS.kind : '') : GS.tip;
  updateCancel(!!tw || !!kind);
  if (!tw && !kind) { if (panelSig) { panelSig = ''; el.classList.add('hidden'); } return; }
  const canPut = !tw && !!GS.kind && !!id && !!S.cellXY(st.map, id);
  const buff = tw && !S.TOWERS[tw.k].aura ? S.buffOf(st, tw) : null;
  const sig = id + '|' + (tw ? tw.k + tw.lv + tw.br + tw.o + tw.mode + (buff ? buff.spd : '') + st.pl[tw.o].l : kind + canPut + GS.kind + innerWidth) + '|' + m + '|' + me.n + '|' + me.gone;
  if (sig === panelSig) return; panelSig = sig;
  let h = '';
  if (!tw) {
    const d = S.TOWERS[kind], s = Object.assign({}, d, d.lv[0]), full = me.n >= S.TOWER_CAP[st.crew0];
    h = '<h3>' + d.name + '</h3><div class="own">' + ROLE[kind] + '</div><div class="st">' + statLine(s) + '</div>' + (GS.kind && PHONE ? '<div class="acts">' + (canPut && PHONE ?
      '<button class="pbtn main" data-act="place" ' + (m < s.cost || full || me.gone ? 'disabled' : '') + '>' + (full ? '포탑 수가 가득 찼어요' : '설치<b>' + s.cost + '</b>') + '</button>' : '') +
      '<button class="pbtn" data-act="cancel">취소' + (PHONE ? '' : '<small>마우스 오른쪽 단추 · Esc</small>') + '</button></div>' : '');
  } else {
    const d = S.TOWERS[tw.k], s = S.statOf(tw), mine = tw.o === GS.me || st.pl[tw.o].gone;
    const who = st.crew0 > 1 ? (tw.o === GS.me ? '내 포탑' : GS.names[tw.o] + '의 포탑') : ROLE[tw.k];
    h = '<h3>' + d.name + ' ' + tw.lv + '단계' + (tw.br ? ' · ' + d.br[tw.br].name : '') + '</h3><div class="own">' + who + (buff ? ' · 지원 받는 중' : '') + '</div><div class="st">' + statLine(s) + '</div>';
    if (mine && !me.gone) {
      h += '<div class="acts">';
      if (tw.lv === 2 && d.br) for (const br of ['a', 'b']) { const n = br === 'a' ? Object.assign({}, d, d.lv[2]) : Object.assign({}, d, d.br.b); h += '<button class="pbtn main" data-act="up" data-br="' + br + '" ' + (m < n.cost ? 'disabled' : '') + '>' + d.br[br].name + '<b>' + n.cost + '</b><small>' + d.br[br].d + '</small></button>'; }
      else if (tw.lv < d.lv.length) {
        const cost = S.upCost(tw, tw.br, S.capOf(st.pl[tw.o], tw.k));
        if (cost >= 0) h += '<button class="pbtn main" data-act="up" ' + (m < cost ? 'disabled' : '') + '>강화<b>' + cost + '</b><small>' + diffLine(s, S.statOf({ k: tw.k, lv: tw.lv + 1, br: tw.br })) + '</small></button>';
        else h += '<button class="pbtn" disabled>' + (tw.lv + 1) + '단계<small>상점에서 열 수 있어요</small></button>';
      }
      h += '<div class="pbtn row2">' + (d.aura ? '' : '<button class="pbtn" data-act="mode">' + (tw.mode === 'strong' ? '체력 많은 적' : '맨 앞 적') + '<small>노리는 적</small></button>') + '<button class="pbtn" data-act="sell">판매<b>+' + S.sellValue(tw, S.resOf(me, 1)) + '</b></button></div></div>';
    }
  }
  el.innerHTML = h; el.classList.remove('hidden');
  // 컴퓨터: 포탑 설명은 그 카드 바로 위에
  const card = !tw && !PHONE ? $('dock').querySelector('.tcard[data-k="' + kind + '"]') : null;
  el.classList.toggle('tip', !!card);
  if (card) { const r = card.getBoundingClientRect(); el.style.left = clamp(r.left + r.width / 2, 140, innerWidth - 140) + 'px'; el.style.bottom = (innerHeight - r.top + 10) + 'px'; }
  else { el.style.left = ''; el.style.bottom = ''; }
}
$('panel').addEventListener('click', e => {
  const b = e.target.closest('button[data-act]'); if (!b || !GS.st || b.disabled) return;
  const a = b.dataset.act, id = GS.sel;
  if (a === 'place') place(id);
  else if (a === 'cancel') { GS.kind = ''; GS.sel = null; }
  else if (a === 'up') act({ t: 'up', pad: id, br: b.dataset.br || 'a' });
  else if (a === 'sell') { act({ t: 'sell', pad: id }); GS.sel = null; }
  else if (a === 'mode') act({ t: 'mode', pad: id, m: GS.st.pads[id].mode === 'strong' ? 'first' : 'strong' });
});
function place(id) {
  const st = GS.st; if (!GS.kind || st.pads[id]) return;
  if (!S.cellXY(st.map, id)) { toast('여기는 세울 수 없어요'); SND.no(); return; }
  if (S.money(st, GS.me) < S.TOWERS[GS.kind].lv[0].cost) { toast('돈이 모자라요'); SND.no(); return; }
  if (st.pl[GS.me].n >= S.TOWER_CAP[st.crew0]) { toast('포탑은 ' + S.TOWER_CAP[st.crew0] + '개까지'); SND.no(); return; }
  act({ t: 'place', pad: id, k: GS.kind }); GS.placed = true;
  if (!PHONE || true) { GS.sel = null; }
}
// 받침대 표시: 고른 곳·설치할 수 있는 곳, 사거리 원, 미리 보기 모형
const selRing = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.09, 5, 24), new THREE.MeshBasicMaterial({ color: 0xffc93c, transparent: true, depthTest: false })); selRing.rotation.x = Math.PI / 2; selRing.position.y = 0.5; selRing.renderOrder = 4; selRing.visible = false; scene.add(selRing);
const cellMark = new THREE.Mesh(new THREE.PlaneGeometry(CS * 0.94, CS * 0.94), new THREE.MeshBasicMaterial({ color: 0x7dff9a, transparent: true, opacity: 0.55, depthWrite: false })); cellMark.rotation.x = -Math.PI / 2; cellMark.position.y = 0.23; cellMark.visible = false; scene.add(cellMark);
// 설치할 수 있는 칸에 옅은 점 (포탑을 골랐을 때만)
let FREE = [], dotSig = null;
const dots = new THREE.InstancedMesh(new THREE.PlaneGeometry(CS * 0.86, CS * 0.86), new THREE.MeshBasicMaterial({ color: 0x2f8fe6, transparent: true, opacity: 0.2, depthWrite: false }), 400);
dots.frustumCulled = false; dots.visible = false; dots.count = 0; scene.add(dots);
let waiting = '';            // 아직 받는 중인 맵 (다 받으면 바뀜)
function setMap(id) {
  if (!S.MAPS[id]) id = 'ice';
  if (id === MAP_ID) return;
  MAP_ID = id; MAP = S.MAPS[id]; PI = S.pathsOf(id); TH = THEME[id];
  FREE = [...S.cellsOf(id).free].map(c => { const i = c.indexOf(','); return [c, +c.slice(0, i), +c.slice(i + 1)]; });
  dots.count = FREE.length; dotSig = null;
  if (!BL) return showWorld(id);
  BL.setSkirt(id); waiting = '';
  if (worlds[id] || BL.ready(id)) return showWorld(id);
  waiting = id;
  const go = n => BL.loadPack(id).then(() => { if (MAP_ID === id) { waiting = ''; showWorld(id); } }, e => { if (MAP_ID !== id) return; if (n) return setTimeout(() => go(n - 1), 1200); console.warn('맵을 불러오지 못했습니다', e); waiting = ''; showWorld(id); });
  go(3);
}
function showWorld(id) {
  if (!worlds[id]) {
    world = new THREE.Group(); scene.add(world); let live = null;
    if (BL && BL.ready(id)) {
      live = WD.buildWorld(id, S, MAP, PAD_Y); world.add(live.g); baseG = live.base; const t = WD.LOOK[id].top; beacon = ball(0.16, 0xff5544, t[0], t[1], t[2]); beacon.material = new THREE.MeshBasicMaterial({ color: 0xff5544 }); baseG.add(beacon);
    } else {
      buildWorld();
      if (!KIT) for (const [cid, d] of S.cellsOf(id).deco) {      // 도형 모형일 때: 막힌 칸에 나무·얼음 기둥
        const i = cid.indexOf(','), x = +cid.slice(0, i), z = +cid.slice(i + 1); if (x < S.BUILD.x0 || x > S.BUILD.x1 || z < S.BUILD.z0 || z > S.BUILD.z1) continue;
        if (d[0] < 3) world.add(cone(0.8, 2.2, 6, 0x3a7d62, x, 1.2, z), cone(0.5, 1, 6, 0xf4faff, x, 2.3, z)); else world.add(cone(0.7, 1.6 + d[0] * 0.2, 4, 0x9fd8ff, x, 0.8, z, 0.9));
      }
      shade(world); world.traverse(m => { if (m.userData.flat) m.castShadow = false; });
    }
    worlds[id] = { g: world, beacon, live };
  }
  for (const k in worlds) worlds[k].g.visible = k === id;
  world = worlds[id].g; beacon = worlds[id].beacon;
  const L = worlds[id].live && WD.LOOK[id], bg = L ? L.bg : TH.bg;
  if (L) LIGHT(...L.light); else LIGHT(0xffffff, 0x8fb0de, 1.35, 0xf4f8ff, 1.7, 0, 42, -10);
  scene.background.setHex(bg); scene.fog.color.setHex(bg); dots.material.color.setHex(L ? L.dot : TH.dot); setAir(L ? L.air : TH.snow ? AIR0 : null);
}
setMap('ice');
function updateMarks(time) {
  const st = GS.st, _m = new THREE.Matrix4(), _q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  dots.visible = !!st && !!GS.kind;
  if (dots.visible) {
    const sig = Object.keys(st.pads).join(';');
    if (sig !== dotSig) { dotSig = sig; FREE.forEach((c, i) => { const s = st.pads[c[0]] ? 0 : 1; _m.compose(new THREE.Vector3(c[1], 0.215, c[2]), _q, new THREE.Vector3(s, s, s)); dots.setMatrixAt(i, _m); }); dots.instanceMatrix.needsUpdate = true; }
    dots.material.opacity = (TH.snow ? 0.2 : 0.26) + 0.06 * Math.sin(time * 4);
  }
  // 설치 모드가 바뀌면 마우스가 가리키는 칸을 다시 계산
  if (st && !!GS.kind !== !!hovKind) { hovKind = GS.kind; if (mouseAt && GS.hover) GS.hover = padAt(mouseAt[0], mouseAt[1]); }
  let r = 0, at = null, col = 0xffffff, gsig = '';
  const selTw = st && GS.sel ? st.pads[GS.sel] : null, hovTw = st && !PHONE && GS.hover ? st.pads[GS.hover] : null;
  const ringTw = selTw || (GS.kind ? null : hovTw);
  selRing.visible = !!ringTw; if (ringTw) { selRing.position.set(ringTw.x, 0.5, ringTw.z); selRing.material.opacity = selTw ? 1 : 0.6; }
  cellMark.visible = false;
  if (selTw || (hovTw && !GS.kind)) { const tw = selTw || hovTw, bf = S.TOWERS[tw.k].aura ? null : S.buffOf(st, tw); r = S.statOf(tw).rng + (bf ? bf.add : 0); col = TCOL[tw.k]; at = tw; }
  else if (st && GS.kind) {
    const id = PHONE ? GS.sel : (GS.hover || GS.sel), xy = id ? S.cellXY(st.map, id) : null, raw = id ? id.split(',').map(Number) : null;
    if (raw && raw.length === 2 && !st.pads[id]) {
      cellMark.visible = true; cellMark.position.x = raw[0]; cellMark.position.z = raw[1]; cellMark.material.color.setHex(xy ? 0x7dff9a : 0xff5a4a);
      if (xy) { r = S.TOWERS[GS.kind].lv[0].rng; col = TCOL[GS.kind]; at = { x: xy[0], z: xy[1] }; gsig = id + GS.kind; }
    }
  }
  rangeRing.visible = rangeDisc.visible = !!at;
  if (at) { rangeRing.position.x = rangeDisc.position.x = at.x; rangeRing.position.z = rangeDisc.position.z = at.z; rangeRing.scale.setScalar(r); rangeDisc.scale.setScalar(r); rangeRing.material.color.setHex(col); rangeDisc.material.color.setHex(col); }
  if (gsig !== ghostSig) {
    ghostSig = gsig; if (ghost) { scene.remove(ghost); ghost = null; }
    if (gsig) { ghost = mkTower(GS.kind, 1, '', true, SAVE.skin[GS.kind] | 0); ghost.scale.setScalar(KIT || BL ? 1 : 1.2); ghost.position.set(at.x, 0, at.z); scene.add(ghost); }
  }
}

// =====================================================================
//  누르기·끌기
// =====================================================================
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), groundPl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
function groundAt(x, y) { ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(groundPl, hit) ? hit : null; }
// 누른 곳에 보이는 포탑들(앞에 있는 것부터). 바닥이 아니라 모형 자체로 찾아서, 키 큰 포탑의 몸통을 눌러도 그 포탑이 잡혀요
function towersAt(x, y) {
  ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const out = [];
  for (const id in towers) { if (!GS.st.pads[id]) continue; const h = ray.intersectObject(towers[id].g, true)[0]; if (h) out.push([id, h.distance]); }
  return out.sort((a, b) => a[1] - b[1]).map(o => o[0]);
}
// 살짝 빗나갔을 때: 화면에서 포탑 몸통(밑동~꼭대기 선)에 가장 가까운 것. 거리가 비슷하면 내 포탑 먼저
const _s = new THREE.Vector3();
function scrAt(x, y, z) { _s.set(x, y, z).project(camera); return [(_s.x + 1) / 2 * innerWidth, (1 - _s.y) / 2 * innerHeight]; }
function towerNear(x, y) {
  let best = null, bd = 1;
  for (const id in towers) {
    const p = GS.st.pads[id]; if (!p) continue;
    const a = scrAt(p.x, 0.2, p.z), b = scrAt(p.x, towers[id].g.userData.my || 2, p.z), c = cam.yaw ? scrAt(p.x, 0.2, p.z - 1) : scrAt(p.x + 1, 0.2, p.z);
    const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    const unit = Math.hypot(c[0] - a[0], c[1] - a[1]), lim = PHONE ? Math.max(20, unit * 1.5) : unit * 1.15;
    const d = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) / lim; if (d >= 1) continue;
    const sc = d - (p.o === GS.me ? 0.15 : 0); if (sc < bd) { bd = sc; best = id; }
  }
  return best;
}
// 누른 곳의 칸 이름. 설치할 때는 바닥 칸 그대로, 아니면 눈에 보이는 포탑의 칸
function padAt(x, y) {
  if (!GS.st) return null;
  if (!GS.kind) { const id = towersAt(x, y)[0] || towerNear(x, y); if (id) return id; }
  const g = groundAt(x, y); if (!g) return null;
  const cx = Math.round(g.x / CS) * CS, cz = Math.round(g.z / CS) * CS;
  if (cx < S.FIELD.x0 || cx > S.FIELD.x1 || cz < S.FIELD.z0 || cz > S.FIELD.z1) return null;
  return S.cellId(cx, cz);
}
const ptrs = new Map(); let dragging = false, pinch = 0, downX = 0, downY = 0, leftDown = true;
const cancelPick = () => { GS.kind = ''; GS.sel = null; };
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  // 짓기·고르기는 왼쪽 단추만. 윈도우는 contextmenu 가 단추를 뗀 뒤에 와서, 오른쪽 단추는 누르는 순간 취소해요
  leftDown = e.button === 0; if (e.button === 2 && GS.st) cancelPick();
  if (ptrs.size === 1) { dragging = false; downX = e.clientX; downY = e.clientY; }
  else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); dragging = true; }
});
canvas.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId);
  if (!p) { if (GS.st && e.pointerType === 'mouse') { GS.hover = padAt(e.clientX, e.clientY); mouseAt = [e.clientX, e.clientY]; } canvas.style.cursor = GS.hover && GS.st && (GS.st.pads[GS.hover] || GS.kind) ? 'pointer' : ''; return; }
  if (ptrs.size === 1) {
    if (!dragging && Math.hypot(e.clientX - downX, e.clientY - downY) > 9) dragging = true;
    if (dragging && GS.st) {
      const a = groundAt(p.x, p.y), ax = a ? a.x : 0, az = a ? a.z : 0, b = groundAt(e.clientX, e.clientY);
      if (a && b) { cam.tx = clamp(cam.tx - (b.x - ax), -2, 34); cam.tz = clamp(cam.tz - (b.z - az), -4, 24); placeCamera(); }
    }
  } else if (ptrs.size === 2) {
    p.x = e.clientX; p.y = e.clientY;
    const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch > 0 && d > 0) { cam.zoom = clamp(cam.zoom * pinch / d, 0.45, 1.15); pinch = d; }
  }
  p.x = e.clientX; p.y = e.clientY;
});
const pointerEnd = e => {
  if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId);
  if (e.type === 'pointerup' && leftDown && !dragging && !ptrs.size && GS.st) tap(e.clientX, e.clientY);
  if (!ptrs.size) dragging = false;
};
canvas.addEventListener('pointerup', pointerEnd); canvas.addEventListener('pointercancel', pointerEnd);
canvas.addEventListener('wheel', e => { e.preventDefault(); cam.zoom = clamp(cam.zoom * (e.deltaY > 0 ? 1.1 : 0.9), 0.45, 1.15); }, { passive: false });
function tap(x, y) {
  const id = padAt(x, y), st = GS.st;
  if (id && st.pads[id]) {
    // 겹친 자리를 다시 누르면 그 뒤에 가려진 포탑으로 넘어가고, 더 없으면 닫아요
    const all = GS.kind ? [] : towersAt(x, y), i = all.indexOf(GS.sel);
    GS.sel = i >= 0 ? all[i + 1] || null : GS.sel === id ? null : id; GS.kind = ''; return;
  }
  if (!GS.kind) { GS.sel = null; return; }
  if (!id || !S.cellXY(st.map, id)) { GS.sel = null; toast('여기는 세울 수 없어요'); SND.no(); return; }
  if (!PHONE || GS.sel === id) { place(id); return; }      // 컴퓨터는 한 번에, 휴대폰은 같은 칸을 한 번 더
  GS.sel = id;
}
addEventListener('contextmenu', e => { if (!GS.st || e.target.closest('input')) return; e.preventDefault(); cancelPick(); });
addEventListener('keydown', e => {
  if (!GS.st || e.repeat) return;
  if (document.querySelector('.modal:not(.hidden)')) { if (e.key === 'Escape' && !$('setModal').classList.contains('hidden')) closeSet(); return; }
  if (e.key >= '1' && e.key <= '7') { if (GS.kinds[+e.key - 1]) pickKind(GS.kinds[+e.key - 1]); }
  else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (GS.kind && GS.sel && !GS.st.pads[GS.sel]) place(GS.sel); else ready(); }
  else if (e.key === 'Escape') { if (GS.sel || GS.kind) { GS.sel = null; GS.kind = ''; } else openSet(); }
});

// =====================================================================
//  결과와 보상
// =====================================================================
function checkPhase() {
  const st = GS.st, key = st.phase === 'clear' ? 'clear' : st.phase === 'lost' ? 'lost' : '';
  if (key === GS.shown) return;
  GS.shown = key;
  if (!key) { $('resultModal').classList.add('hidden'); return; }
  showResult(key);
}
function showResult(kind) {
  const st = GS.st, d = st.diff, key = starKey(st.map, d), mult = CREW_BONUS[st.crew0] * (S.MAPS[st.map].reward || 1), had = SAVE.stars[key] || 0;
  let parts = 0, body = '', st3 = 0, gold = '';
  const bk = key + '|' + st.crew0; SAVE.best[bk] = Math.max(SAVE.best[bk] || 0, st.cleared);
  if (kind === 'clear') {
    st3 = S.starsOf(st.clearHp);
    if (!SAVE.paid[GS.id + 'c']) {
      parts = Math.round((PARTS[d] + (had ? 0 : PARTS[d]) + (st3 === 3 && had < 3 ? PARTS[d] / 2 : 0)) * mult);
      SAVE.paid[GS.id + 'c'] = 1; SAVE.stars[key] = Math.max(had, st3);
    }
    if (d === 'hard') { const gk = S.ALL_IDS[S.MAP_IDS.indexOf(st.map) % S.ALL_IDS.length], own = SAVE.skins[gk] || (SAVE.skins[gk] = []); if (!own.includes(5)) { own.push(5); gold = '<br>황금 ' + S.TOWERS[gk].name + ' 외형을 얻었어요'; } }
    body = '남은 기지 체력 <b>' + st.clearHp + '</b> / ' + st.hpMax + (had ? '' : '<br>첫 클리어 보상 2배') + gold;
    SND.win();
  } else {
    if (!SAVE.paid[GS.id + 'e']) {
      if (st.endless) parts = Math.round((st.cleared - S.CLEAR_WAVE) * PARTS_MORE[d] * mult);
      else if (st.cleared >= 3) parts = Math.floor(st.cleared * PARTS[d] / 24 * mult);
      SAVE.paid[GS.id + 'e'] = 1;
    }
    body = '<b>' + st.cleared + '</b>웨이브까지 막음' + (st.endless ? ' · 최고 <b>' + SAVE.best[bk] + '</b>' : '');
    SND.lose();
  }
  const keys = Object.keys(SAVE.paid); if (keys.length > 12) for (const k of keys.slice(0, keys.length - 12)) delete SAVE.paid[k];
  SAVE.parts += parts; saveNow();
  $('resTitle').textContent = kind === 'clear' ? '기지를 지켰어요' : st.endless ? '무한 웨이브 끝' : '기지가 무너졌어요';
  $('resTitle').className = kind === 'clear' || st.endless ? 'win' : 'lose';
  $('resStars').innerHTML = kind === 'clear' ? stars(st3) : ''; $('resStars').classList.toggle('hidden', kind !== 'clear');
  $('resBody').innerHTML = S.DIFFS[d].name + (st.crew0 > 1 ? ' · ' + st.crew0 + '명' : '') + '<br>' + body;
  $('resParts').innerHTML = '<i class="pi"></i>부품<b>+' + parts + '</b><span style="color:#9fb6d6">보유 ' + SAVE.parts + '</span>';
  $('resEndless').classList.toggle('hidden', kind !== 'clear');
  const host = GS.mode === 'solo' || (ROOM && ROOM.players.some(p => p.id === NET.you && p.host));
  $('resAgain').textContent = GS.mode === 'solo' ? '다시 하기' : '대기실로'; $('resAgain').classList.toggle('hidden', !host);
  GS.sel = null; GS.kind = '';
  // 랭킹: 한 웨이브라도 막았으면 올릴 수 있어요 (인원별 순위)
  GS.rec = !PREVIEW && st.cleared >= 1 ? { score: Math.round(scoreOf(st.cleared, d, st.cleared >= S.CLEAR_WAVE ? st.clearHp : 0) * (1 + 0.3 * Math.max(0, S.MAP_IDS.indexOf(st.map)))), wave: st.cleared, hp: st.cleared >= S.CLEAR_WAVE ? Math.min(S.BASE_HP, st.clearHp) : 0, diff: d, crew: st.crew0, map: st.map } : null;
  $('resRank').classList.toggle('hidden', !GS.rec); $('rkSave').disabled = false; $('rkMsg').textContent = ''; $('rkMsg').className = 'msg';
  if (GS.rec) { try { if (!$('rkSchool').value) $('rkSchool').value = localStorage.getItem('lastSchool') || ''; } catch (e) {} if (!$('rkName').value) $('rkName').value = SAVE.name || ''; }
  $('resultModal').classList.remove('hidden');
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let rankMe = '';
$('rkSave').addEventListener('click', async () => {
  const school = $('rkSchool').value.trim(), name = $('rkName').value.trim(), r = GS.rec, msg = (t, err) => { $('rkMsg').textContent = t; $('rkMsg').className = 'msg' + (err ? ' err' : ''); };
  if (!r) return;
  if (!school || !name) { msg('학교 이름과 내 이름을 모두 써 주세요', true); return; }
  $('rkSave').disabled = true; msg('올리는 중');
  try {
    const out = await saveScore(Object.assign({ school, name }, r)); rankMe = out.id;
    try { localStorage.setItem('lastSchool', school); } catch (e) {}
    msg(out.kept ? '예전 최고 기록 ' + out.best.toLocaleString() + '점이 그대로 남아요' : out.renew ? '최고 기록을 새로 썼어요 · ' + r.score.toLocaleString() + '점' : '올렸어요 · ' + r.score.toLocaleString() + '점');
  } catch (e) { console.error(e); $('rkSave').disabled = false; msg('올리지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요', true); }
});
async function showRanks(crew) {
  for (const b of $('rankTabs').children) b.classList.toggle('on', +b.dataset.c === crew);
  const list = $('rankList'); list.innerHTML = '<div class="rempty">불러오는 중</div>';
  try {
    const rows = await loadRanks(crew);
    if (!$('rankTabs').querySelector('.on') || +$('rankTabs').querySelector('.on').dataset.c !== crew) return;
    list.innerHTML = rows.length ? rows.map((d, i) => '<div class="rrow' + (d.id === rankMe ? ' me' : '') + '"><span class="no">' + (i + 1) + '</span><span class="nm">' + esc(d.name || '이름 없음') + '<small>' + esc(d.school || '') + '</small></span><span class="sc">' + (d.score || 0).toLocaleString() + '<small>' + (d.wave || 0) + '웨이브 · ' + ((S.DIFFS[d.diff] || {}).name || '') + (d.map && d.map !== 'ice' && S.MAPS[d.map] ? ' · ' + S.MAPS[d.map].name : '') + '</small></span></div>').join('') : '<div class="rempty">아직 기록이 없어요</div>';
    const me = list.querySelector('.me'); if (me) me.scrollIntoView({ block: 'center' });
  } catch (e) { console.error(e); list.innerHTML = '<div class="rempty">랭킹을 불러오지 못했어요</div>'; }
}
$('rankBtn').addEventListener('click', () => { $('rankModal').classList.remove('hidden'); showRanks(1); });
$('rankTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) showRanks(+b.dataset.c); });
$('rankClose').addEventListener('click', () => $('rankModal').classList.add('hidden'));
$('resEndless').addEventListener('click', () => { act({ t: 'endless' }); });
$('resLeave').addEventListener('click', leave);
$('resAgain').addEventListener('click', () => {
  if (GS.mode === 'solo') { const d = GS.st.diff; if (!payPoint()) { leave(); return; } startMatch('solo', d, 1, 0, ['나'], 's' + Date.now(), MAP_ID); }
  else if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'lobby' }));
});

// 부품 상점: 포탑 4·5단계 열기, 새 포탑, 연구. 값이 싼 것부터 보여 줘요
let shopTab = 'up', shopAsk = '';
function shopItems(tab) {
  const sh = SAVE.shop, out = [];
  if (tab === 'up') S.TOWER_IDS.forEach((k, i) => {
    const d = S.TOWERS[k], fa = d.lv[4].fx, fb = d.br.b.up[1].fx;
    out.push({ id: 'c4' + i, icon: 'icon-' + k + '.png', n: d.name + ' 4단계', d: '3단계보다 더 세고 빠르게', cost: SHOP.lv4, have: sh.cap[i] >= 4, buy: () => { sh.cap[i] = 4; } });
    out.push({ id: 'c5' + i, icon: 'icon-' + k + '.png', n: d.name + ' 5단계', d: fa === fb ? fa : d.br.a.name + ' ' + fa + ' · ' + d.br.b.name + ' ' + fb, cost: SHOP.lv5, have: sh.cap[i] >= 5, lock: sh.cap[i] < 4 ? '4단계 먼저' : '', buy: () => { sh.cap[i] = 5; } });
  });
  else if (tab === 'new') S.NEW_IDS.forEach((k, i) => out.push({ id: 'n' + i, icon: 'icon-' + k + '.png', n: S.TOWERS[k].name, d: ROLE[k], cost: SHOP.tower[k], have: !!sh.own[i], buy: () => { sh.own[i] = 1; } }));
  else SHOP.res.forEach((r, i) => { const l = sh.res[i] | 0, max = l >= 3; out.push({ id: 'r' + i, icon: r.icon, n: r.n + ' <em>' + l + ' / 3</em>', d: r.d(max ? 3 : l + 1), cost: r.cost[Math.min(l, 2)], have: max, buy: () => { sh.res[i] = l + 1; } }); });
  return out.map((o, i) => [o, i]).sort((a, b) => a[0].cost - b[0].cost || a[1] - b[1]).map(a => a[0]);
}
let pullMsg = '';
const skinDot = (k, i) => { const K = SKINS[i], c = new THREE.Color(TCOL[k]), h = {}; c.getHSL(h); if (K.fix != null) c.setHSL(K.fix / 360, 0.95, 0.6); else c.setHSL((h.h + (K.d || 0) / 360) % 1, h.s, Math.min(0.85, h.l * (K.light || 1))); return '#' + c.getHexString(); };
function drawSkins() {
  let h = '<div class="pull"><button type="button" class="pbtn main" id="pullBtn" ' + (SAVE.parts < PULL_COST ? 'disabled' : '') + '>외형 뽑기<i class="pi"></i>' + PULL_COST + '</button><small>일반 ' + PULL_ODDS[0] + '% · 희귀 ' + PULL_ODDS[1] + '% · 전설 ' + PULL_ODDS[2] + '% · ' + (PITY - (SAVE.pity | 0)) + '번 안에 전설 확정<br>이미 가진 외형이 나오면 부품으로 돌려받아요 · 황금은 어려움을 깨면 받아요</small><div class="got">' + pullMsg + '</div></div>';
  for (const k of S.ALL_IDS) {
    const own = SAVE.skins[k] || [], cur = SAVE.skin[k] | 0;
    h += '<div class="srow sk"><img src="icon-' + k + '.png" alt=""><span class="nm">' + S.TOWERS[k].name + '<small>' + SKINS[cur].n + '</small></span><span class="sw">' + SKINS.map((K, i) => '<button type="button" data-k="' + k + '" data-i="' + i + '" class="' + (i === cur ? 'on' : '') + (K.r >= 2 ? ' gl' : '') + '" title="' + K.n + '" style="background:' + skinDot(k, i) + '" ' + (i === 0 || own.includes(i) ? '' : 'disabled') + '></button>').join('') + '</span></div>';
  }
  $('shopList').innerHTML = h;
}
function pull() {
  if (SAVE.parts < PULL_COST) return;
  SAVE.parts -= PULL_COST; SAVE.pity = (SAVE.pity | 0) + 1;
  let r = Math.random() * 100, rar = r < PULL_ODDS[2] ? 2 : r < PULL_ODDS[2] + PULL_ODDS[1] ? 1 : 0;
  if (SAVE.pity >= PITY) rar = 2; if (rar === 2) SAVE.pity = 0;
  const pool = SKINS.map((K, i) => i).filter(i => SKINS[i].r === rar), i = pool[Math.floor(Math.random() * pool.length)], k = S.ALL_IDS[Math.floor(Math.random() * S.ALL_IDS.length)];
  const own = SAVE.skins[k] || (SAVE.skins[k] = []), dup = own.includes(i);
  if (dup) SAVE.parts += DUP[rar]; else own.push(i);
  pullMsg = '<b style="color:' + RARE_COL[rar] + '">' + RARE[rar] + '</b> ' + S.TOWERS[k].name + ' · ' + SKINS[i].n + (dup ? ' <span>이미 있어서 부품 +' + DUP[rar] + '</span>' : '');
  saveNow(); audioInit(); rar ? SND.win() : SND.up(); drawShop(); menuInfo();
}
function drawShop() {
  for (const b of $('shopTabs').children) b.classList.toggle('on', b.dataset.t === shopTab);
  $('shopParts').innerHTML = '<i class="pi"></i>부품<b>' + SAVE.parts + '</b>';
  if (shopTab === 'skin') return drawSkins();
  $('shopList').innerHTML = shopItems(shopTab).map(o => '<div class="srow"><img src="' + o.icon + '" alt=""><span class="nm">' + o.n + '<small>' + o.d + '</small></span>' +
    (o.have ? '<span class="have">' + (shopTab === 'res' ? '끝' : '열림') + '</span>' : '<button type="button" class="pbtn main" data-buy="' + o.id + '" ' + (o.lock || SAVE.parts < o.cost ? 'disabled' : '') + '>' + (shopAsk === o.id ? '한 번 더' : o.lock ? o.lock : '<i class="pi"></i>' + o.cost) + '</button>') + '</div>').join('');
}
$('shopBtn').addEventListener('click', () => { shopAsk = ''; pullMsg = ''; drawShop(); $('shopModal').classList.remove('hidden'); });
$('shopTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { shopTab = b.dataset.t; shopAsk = ''; drawShop(); } });
$('shopList').addEventListener('click', e => {
  const pb = e.target.closest('#pullBtn'); if (pb && !pb.disabled) { pull(); return; }
  const sb = e.target.closest('.sw button'); if (sb && !sb.disabled) { SAVE.skin[sb.dataset.k] = +sb.dataset.i; saveNow(); drawShop(); return; }
  const b = e.target.closest('button[data-buy]'); if (!b || b.disabled) return;
  const o = shopItems(shopTab).find(x => x.id === b.dataset.buy); if (!o || o.have || o.lock || SAVE.parts < o.cost) return;
  if (shopAsk !== o.id) { shopAsk = o.id; drawShop(); return; }          // 한 번 더 눌러야 삼
  SAVE.parts -= o.cost; o.buy(); saveNow(); shopAsk = ''; audioInit(); SND.up(); drawShop(); menuInfo();
});
$('shopClose').addEventListener('click', () => $('shopModal').classList.add('hidden'));

// 설정
function openSet() { if (!GS.st) return; $('setModal').classList.remove('hidden'); if (GS.mode === 'solo') GS.paused = true; }
function closeSet() { $('setModal').classList.add('hidden'); GS.paused = false; }
$('setBtn').addEventListener('click', () => { openSet(); $('setBtn').blur(); });
$('setResume').addEventListener('click', closeSet);
$('setLeave').addEventListener('click', leave);
$('setHelp').addEventListener('click', () => $('helpModal').classList.remove('hidden'));
$('helpBtn').addEventListener('click', () => $('helpModal').classList.remove('hidden'));
$('helpClose').addEventListener('click', () => $('helpModal').classList.add('hidden'));

// =====================================================================
//  첫 화면·대기실·방 연결
// =====================================================================
const canPay = () => true;      // 포인트를 쓰지 않는 게임이에요(사용자 결정)
const payPoint = () => true;
const NO_POINT = '';
function menuInfo() { $('partsTag').innerHTML = '<i class="pi"></i>부품<b>' + SAVE.parts + '</b>'; }
let ws = null, ROOM = null, soloDiff = 'easy', soloMap = 'ice';
const NET = { you: '', pid: '', code: '', retry: 0, name: '' };
$('nameInput').value = SAVE.name || '';
function nameOk() {
  const n = $('nameInput').value.replace(/[<>&"'`\\]/g, '').trim().slice(0, 8);
  if (!n) { $('startMsg').textContent = '이름을 적어 주세요'; $('nameInput').focus(); return false; }
  if (!canPay()) { $('startMsg').textContent = NO_POINT; return false; }
  NET.name = n; SAVE.name = n; saveNow(); $('startMsg').textContent = ''; return true;
}
function showMenu(msg) { endMatch(); ROOM = null; $('lobby').classList.add('hidden'); $('startScreen').classList.remove('hidden'); $('startMsg').textContent = msg || ''; menuInfo(); }
function leave() {
  if (ws) { const s = ws; ws = null; try { s.close(); } catch (e) {} }
  showMenu('');
}
function drawLobby() {
  const solo = !ROOM, map = solo ? soloMap : (S.MAPS[ROOM.map] ? ROOM.map : 'ice'), open = openLevel(map);
  if (!GS.st) setMap(map);
  $('lobby').classList.toggle('solo', solo); $('codeRow').classList.toggle('hidden', solo); $('kCount').classList.toggle('hidden', solo); $('chips').classList.toggle('hidden', solo);
  let host = true, diff = soloDiff;
  if (!solo) {
    $('codeTxt').textContent = ROOM.code; diff = ROOM.diff;
    host = ROOM.players.some(p => p.id === NET.you && p.host);
    $('chips').innerHTML = ROOM.players.map((p, i) => '<span data-kid="' + p.id + '" class="chip' + (p.host ? ' host' : '') + (p.away ? ' away' : '') + '"><i style="background:' + hex(PCOL[i % 4]) + '"></i>' + p.name + (p.host ? ' · 방장' : '') + '</span>').join('');
    KROOM.count($('kCount'), ROOM.players.length, 4); KROOM.deco($('chips'), { host, me: NET.you, kick: id => ws && ws.readyState === 1 && ws.send(JSON.stringify({ t: 'kick', id })) });
  }
  $('maps').innerHTML = S.MAP_IDS.map(m => '<button type="button" data-m="' + m + '" class="' + (m === map ? 'on' : '') + '" ' + (!host || !mapOpen(m) ? 'disabled' : '') + '>' + S.MAPS[m].name + '</button>').join('');
  $('diffs').innerHTML = DIFF_IDS.map((d, i) => '<button type="button" data-d="' + d + '" class="' + (d === diff ? 'on' : '') + '" ' + (!host || i > open ? 'disabled' : '') + '>' + S.DIFFS[d].name + '<span class="stars">' + stars(SAVE.stars[starKey(map, d)] || 0) + '</span></button>').join('');
  $('startBtn').classList.toggle('hidden', !host);
  $('lobbyHint').textContent = !host ? '방장이 시작하면 시작돼요' : open < 2 ? (open ? '보통을 깨면 어려움이 열려요' : S.MAP_IDS.indexOf(map) < S.MAP_IDS.length - 1 ? '쉬움을 깨면 보통과 다음 맵이 열려요' : '쉬움을 깨면 보통이 열려요') : '';
  $('startScreen').classList.add('hidden'); $('lobby').classList.remove('hidden');
}
$('diffs').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (!ROOM) { soloDiff = b.dataset.d; drawLobby(); } else if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'diff', diff: b.dataset.d }));
});
$('maps').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (!ROOM) { soloMap = b.dataset.m; if (DIFF_IDS.indexOf(soloDiff) > openLevel(soloMap)) soloDiff = 'easy'; drawLobby(); } else if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'map', map: b.dataset.m }));
});
$('soloBtn').addEventListener('click', () => { if (!canPay()) { $('startMsg').textContent = NO_POINT; return; } ROOM = null; if (!mapOpen(soloMap)) soloMap = 'ice'; if (DIFF_IDS.indexOf(soloDiff) > openLevel(soloMap)) soloDiff = 'easy'; drawLobby(); });
$('leaveBtn').addEventListener('click', leave);
$('startBtn').addEventListener('click', () => {
  if (!ROOM) { if (!payPoint()) { showMenu(NO_POINT); return; } startMatch('solo', soloDiff, 1, 0, ['나'], 's' + Date.now(), soloMap); }
  else if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'start' }));
});
$('createBtn').addEventListener('click', () => { if (!nameOk()) return; NET.code = String(1000 + Math.floor(Math.random() * 9000)); NET.pid = ''; connect(true); });
$('joinBtn').addEventListener('click', () => {
  const c = $('codeInput').value.replace(/\D/g, '');
  if (c.length !== 4) { $('startMsg').textContent = '방 코드 네 자리를 적어 주세요'; return; }
  if (!nameOk()) return; NET.code = c; NET.pid = ''; connect(false);
});
$('codeInput').addEventListener('keydown', e => { if (e.key === 'Enter') $('joinBtn').click(); });

function connect(create) {
  NET.pid = NET.pid || sessionStorage.getItem('defense-pid-' + NET.code) || '';
  try { ws = new WebSocket(SERVER + '/defense/' + NET.code); } catch (e) { $('startMsg').textContent = '서버에 연결하지 못했어요'; return; }
  const sock = ws;
  ws.onopen = () => { NET.retry = 0; GS.rtt = 999; sock.send(JSON.stringify({ t: 'hello', name: NET.name, pid: NET.pid, create, open: openLevel(), dev: KROOM.dev() })); ping(); setTimeout(ping, 300); setTimeout(ping, 900); };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (er) { return; } if (ws === sock) onMsg(m); };
  ws.onclose = ev => {
    if (ws !== sock) return;
    if (ev.code === 4001) { ws = null; return; }
    if (NET.retry++ < 6) setTimeout(() => { if (ws === sock) connect(false); }, 700 + NET.retry * 600);
    else { ws = null; showMenu('연결이 끊겼어요'); }
  };
}
function ping() { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'ping', k: Date.now() })); }
setInterval(ping, 4000);
const ERR = { kicked: '방장이 방에서 내보냈어요', banned: '이 방에는 다시 들어갈 수 없어요', taken: '이미 있는 방이에요. 다시 눌러 주세요', none: '그런 방이 없어요', full: '방이 가득 찼어요 (4명)', playing: '이미 시작한 방이에요' };
function onMsg(m) {
  switch (m.t) {
    case 'err': ws = null; showMenu(ERR[m.why] || '들어가지 못했어요'); break;
    case 'welcome': NET.you = m.you; NET.pid = m.you; try { sessionStorage.setItem('defense-pid-' + NET.code, m.you); } catch (e) {} break;
    case 'pong': { const rtt = Date.now() - m.k; if (rtt < GS.rtt + 30) { GS.rtt = Math.min(GS.rtt, rtt); GS.off = m.now + rtt / 2 - Date.now(); } break; }
    case 'room':
      ROOM = m; if (GS.rtt > 900) GS.off = m.now - Date.now();
      if (m.phase === 'lobby') { if (GS.st) endMatch(); drawLobby(); }
      break;
    case 'game': {
      const me = m.order.indexOf(NET.you); if (me < 0) { leave(); break; }
      const id = 'n' + NET.code + m.t0;
      if (sessionStorage.getItem('defense-paid') !== id) { if (!payPoint()) { leave(); $('startMsg').textContent = NO_POINT; break; } try { sessionStorage.setItem('defense-paid', id); } catch (e) {} }
      const names = m.order.map(pid => { const p = ROOM && ROOM.players.find(q => q.id === pid); return p ? p.name : '친구'; });
      startMatch('net', m.diff, m.order.length, me, names, id, m.map);
      GS.t0 = m.t0; GS.log = m.log.slice(); if (GS.rtt > 900) GS.off = m.now - Date.now();
      const t = netTick(); if (t > 0) advance(t, null);
      if (!m.log.some(e => e[1].t === 'load' && e[1].p === me)) ws.send(JSON.stringify({ t: 'cmd', c: { t: 'load', l: loadStr(), s: skinStr() } }));
      break;
    }
    case 'cmd':
      if (!GS.st || GS.mode !== 'net') break;
      GS.log.push(m.e);
      if (m.e[0] < GS.st.tick) rollback(m.e[0]);
      break;
  }
}

// =====================================================================
//  매 프레임
// =====================================================================
let lastT = performance.now(), time = 0, first = true;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now; time += dt;
  let alpha = 1;
  if (GS.st) {
    if (GS.mode === 'solo') {
      if (!GS.paused && !waiting) {
        GS.acc += dt * GS.speed; let n = Math.min(12, Math.floor(GS.acc / S.TICK)); GS.acc -= n * S.TICK; if (GS.acc > S.TICK) GS.acc = 0;
        while (n-- > 0) { if (n === 0) GS.prev = new Map(GS.st.en.map(e => [e.id, e.d])); S.step(GS.st, PI, events); }
      }
      alpha = GS.acc / S.TICK;
    } else {
      const ft = (Date.now() + GS.off - GS.t0) / 50 - DELAY, target = Math.floor(ft);
      if (target - GS.st.tick > 60) advance(target - 1, null);
      while (GS.st.tick < target) { if (GS.st.tick === target - 1) GS.prev = new Map(GS.st.en.map(e => [e.id, e.d])); advance(GS.st.tick + 1, events); }
      alpha = clamp(ft - target, 0, 1);
    }
    syncTowers(); syncEnemies(alpha, dt, time); showEvents(); updateHud(); updatePanel(); checkPhase();
  }
  updateMarks(time);
  for (const id in towers) {
    const t = towers[id], g = t.g, h = g.userData.head; seeThrough(g, !!(GS.st && GS.kind));
    if (g.userData.pop < 1) { g.userData.pop = Math.min(1, g.userData.pop + dt * 6); const s = g.userData.pop; g.scale.setScalar(s * (2 - s) * (KIT || BL ? 1 : 1.2)); }
    if (FACE[t.k]) h.rotation.y = cam.yaw;
    else if (SPIN[t.k]) h.rotation.y += dt * SPIN[t.k];
    else { let d = (t.yaw || 0) - h.rotation.y; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; h.rotation.y += d * Math.min(1, dt * 18); }
    if (t.kick > 0) { t.kick = Math.max(0, t.kick - dt * 7); if (g.userData.bar) g.userData.bar.position.z = -t.kick * 0.32; else h.scale.setScalar((h.userData.s || 1) * (1 + t.kick * 0.14)); }
  }
  if (ghost && !(BL && FACE[GS.kind])) ghost.rotation.y = time * 1.2;
  if (beacon) beacon.material.color.setHex(Math.sin(time * 4) > 0 ? 0xff5544 : 0x7a2a22);
  updateFx(dt); updateSnow(dt, time);
  if (BL) { BL.uTime.value = time; const w = worlds[MAP_ID]; if (w && w.live) w.live.update(dt); $('fade').classList.toggle('off', !(waiting && GS.st)); }
  placeCamera();
  renderer.render(scene, camera);
  if (first) { first = false; $('fade').classList.add('off'); if (BL) (async () => { for (const m of S.MAP_IDS) try { await BL.loadPack(m); } catch (e) {} })(); }      // 나머지 맵도 미리 받아 둬요
}
menuInfo();
requestAnimationFrame(frame);
if (LOCAL || QS.has('debug')) window.__td = { KIT, NAT, SPC, BL, FX, worlds, THREE, GS, S, SAVE, act, saveNow, loadStr, menuInfo, setMap, scene, barG, enemies, cam, padMesh, camera, renderer, mkTower, mkEnemy, scr: (x, z) => { const v = new THREE.Vector3(x, 0.2, z).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; } };
