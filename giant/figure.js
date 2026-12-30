// 재난에서 살아남기(/disaster/)의 사람 모형과 꾸미기 코드를 그대로 옮긴 것.
// disaster/game.js 의 "사람 모형"~"꾸미기" 부분을 기계적으로 복사했어요(그쪽이 바뀌면 다시 복사).
// 꾸미기 기록은 재난에서 살아남기와 같은 저장(disaster-save)을 읽기만 해요.
import * as THREE from './three.module.min.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash2 = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const HP = Math.PI / 2;
let scene = null, groundY = 0;
const S = { mode: '' }, RD = null, solo = true, tdNow = () => 0, waterAt = () => -99, terr = () => groundY;
const puff = () => {}, fxPuff = () => {};
export const setGround = y => { groundY = y; };
const FXG = (() => {
  const mk = draw => { const sh = new THREE.Shape(); draw(sh); const g = new THREE.ShapeGeometry(sh, 5); g.center(); return g; };
  const starP = (sh, n, r1, r2) => { for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = Math.PI / 2 + i * Math.PI / n; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } };
  const G = {
    leaf: mk(sh => { sh.moveTo(0, -0.5); sh.quadraticCurveTo(0.42, -0.05, 0, 0.5); sh.quadraticCurveTo(-0.42, -0.05, 0, -0.5); }),
    drop: mk(sh => { sh.moveTo(0, 0.5); sh.quadraticCurveTo(0.08, 0.2, 0.3, -0.1); sh.absarc(0, -0.15, 0.3, 0.15, Math.PI - 0.15, true); sh.quadraticCurveTo(-0.08, 0.2, 0, 0.5); }),
    flame: mk(sh => { sh.moveTo(0, 0.55); sh.quadraticCurveTo(0.12, 0.25, 0.3, 0.05); sh.quadraticCurveTo(0.42, -0.4, 0, -0.45); sh.quadraticCurveTo(-0.42, -0.4, -0.3, 0.05); sh.quadraticCurveTo(-0.2, 0.2, -0.12, 0.32); sh.quadraticCurveTo(-0.05, 0.2, 0, 0.55); }),
    petal: mk(sh => { sh.moveTo(0, -0.5); sh.bezierCurveTo(0.45, -0.25, 0.4, 0.35, 0.14, 0.5); sh.lineTo(0, 0.38); sh.lineTo(-0.14, 0.5); sh.bezierCurveTo(-0.4, 0.35, -0.45, -0.25, 0, -0.5); }),
    heart: mk(sh => { sh.moveTo(0, -0.45); sh.bezierCurveTo(0.5, -0.05, 0.5, 0.45, 0, 0.22); sh.bezierCurveTo(-0.5, 0.45, -0.5, -0.05, 0, -0.45); }),
    sparkle: mk(sh => { sh.moveTo(0, 0.55); sh.quadraticCurveTo(0.06, 0.06, 0.55, 0); sh.quadraticCurveTo(0.06, -0.06, 0, -0.55); sh.quadraticCurveTo(-0.06, -0.06, -0.55, 0); sh.quadraticCurveTo(-0.06, 0.06, 0, 0.55); }),
    star5: mk(sh => starP(sh, 5, 0.5, 0.21)),
    flake: mk(sh => starP(sh, 6, 0.5, 0.12)),
    ring: (() => { const sh = new THREE.Shape(); sh.absarc(0, 0, 0.5, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absarc(0.04, 0.04, 0.36, 0, Math.PI * 2, true); sh.holes.push(h); return new THREE.ShapeGeometry(sh, 10); })(),
    puff: (() => { const sh = []; for (const [x, y, r] of [[-0.2, -0.1, 0.24], [0.2, -0.1, 0.24], [0, 0.12, 0.3]]) { const c = new THREE.Shape(); c.absarc(x, y, r, 0, Math.PI * 2, false); sh.push(c); } return new THREE.ShapeGeometry(sh, 8); })(),
    rock: mk(sh => { const P = [[0, 0.48], [0.32, 0.34], [0.46, 0.02], [0.3, -0.38], [-0.08, -0.46], [-0.4, -0.24], [-0.44, 0.16], [-0.2, 0.4]]; sh.moveTo(P[0][0], P[0][1]); for (const [x, y] of P.slice(1)) sh.lineTo(x, y); }),
    planet: (() => { const b = new THREE.Shape(); b.absarc(0, 0, 0.27, 0, Math.PI * 2, false); const r = new THREE.Shape(); r.absellipse(0, 0, 0.55, 0.17, 0, Math.PI * 2, false, 0.35); const h = new THREE.Path(); h.absellipse(0, 0, 0.44, 0.1, 0, Math.PI * 2, true, 0.35); r.holes.push(h); return new THREE.ShapeGeometry([b, r], 10); })(),
    coin: (() => { const sh = new THREE.Shape(); sh.absarc(0, 0, 0.5, 0, Math.PI * 2, false); const h = new THREE.Path(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.12 : 0.29, a = Math.PI / 2 - i * Math.PI / 5; i ? h.lineTo(Math.cos(a) * r, Math.sin(a) * r) : h.moveTo(Math.cos(a) * r, Math.sin(a) * r); } sh.holes.push(h); return new THREE.ShapeGeometry(sh, 12); })(),
    zap: mk(sh => { const P = [[0.12, 0.6], [-0.3, -0.06], [-0.04, -0.06], [-0.16, -0.6], [0.3, 0.12], [0.03, 0.12], [0.26, 0.6]]; sh.moveTo(P[0][0], P[0][1]); for (const [x, y] of P.slice(1)) sh.lineTo(x, y); }),
  };
  return G;
})();
// 효과: [모양들, 색들, 움직임(올라감·중력·흔들림), 크기]
const FXK = {
  leaf: [['leaf'], ['#7fae5a', '#a3c45a', '#5e8f45'], 1.2, 1.2, 2.2, 0.29],
  water: [['drop'], ['#bfe6f5', '#8fd0f5', '#e6f7ff'], 1.6, 4.5, 0, 0.23],
  spark: [['sparkle'], ['#fff3b0', '#ffffff', '#ffe27a'], 1.5, 1.2, 0, 0.25],
  ember: [['flame'], ['#ff7a2a', '#ffc93c', '#ff4d2a'], 1.6, -0.6, 1.2, 0.25],
  petal: [['petal'], ['#ffc2d9', '#ffe0ec', '#ff9ec4'], 1.3, 1.0, 2.5, 0.26],
  heart: [['heart'], ['#ff5d8f', '#ff8fb3', '#ff3d6e'], 1.6, -0.3, 1.0, 0.26],
  snow: [['flake'], ['#ffffff', '#dff3ff'], 1.4, 0.8, 1.8, 0.26],
  bubble: [['ring'], ['#d9ccff', '#bfe6ff', '#ffd6f0'], 1.0, -0.7, 1.5, 0.25],
  star: [['star5'], ['#ffe14d', '#fff3b0', '#ffc93c'], 1.8, 1.6, 0, 0.26],
  dust: [['puff'], ['#c8643a', '#e08a5a', '#a9522e'], 0.9, -0.5, 1.4, 0.3],
  alien: [['ring', 'sparkle'], ['#9bff6a', '#5fffc0', '#d4ff8a'], 1.5, -0.2, 1.2, 0.25],
  meteor: [['rock', 'flame'], ['#ff7a2a', '#8a4a2e', '#ffc93c', '#5e3322'], 1.7, 2.2, 0.4, 0.25],
  planet: [['planet'], ['#ff9f43', '#9b6bd6', '#4fb3ff', '#6fdc7a', '#ff6a9a'], 1.4, 0.6, 0.6, 0.3],
  rainbow: [['star5', 'heart', 'sparkle', 'ring'], ['#ff5a5a', '#ff9f43', '#ffd23c', '#6fdc7a', '#4fb3ff', '#9b6bd6'], 1.7, 1.2, 0.8, 0.26],
  // 비싼 효과는 마지막 값(한 번에 나오는 개수)을 두어 더 풍성해요
  coin: [['coin', 'coin', 'sparkle'], ['#ffc93c', '#ffe27a', '#f2a81e'], 2.6, 5, 0, 0.27, 2],
  bolt: [['zap', 'zap', 'sparkle'], ['#ffe14d', '#8fe0ff', '#ffffff'], 1.6, 0.6, 0.4, 0.34, 2],
  galaxy: [['sparkle', 'star5', 'planet', 'sparkle'], ['#b48cff', '#6fd8ff', '#ff8fe0', '#ffffff', '#7a6bff'], 1.5, -0.4, 1.8, 0.27, 3],
};
const figGeo = new THREE.BoxGeometry(1, 1, 1);
const SKIN = new THREE.MeshLambertMaterial({ color: 0xe8c9a0 }), PANTS = new THREE.MeshLambertMaterial({ color: 0x3a4660 });
const colorOf = i => new THREE.Color().setHSL((i * 0.618034 + 0.03) % 1, 0.68, 0.55);
// 여자 체형용 모양: 높이별 너비(-0.5 아래 ~ 0.5 위)
const femW = t => { const P = [[-0.5, 0.95], [-0.25, 0.7], [0.02, 0.84], [0.28, 1], [0.5, 1]]; for (let i = 1; i < P.length; i++) if (t <= P[i][0]) { const k = (t - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k; } return 1; };
const shaped = (seg, fx, fz) => { const ge = new THREE.BoxGeometry(1, 1, 1, 1, seg, 1), p = ge.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * fx(y)); p.setZ(i, p.getZ(i) * (fz ? fz(y, p.getZ(i)) : 1)); } ge.computeVertexNormals(); return ge; };
const FEM_TORSO = shaped(8, femW, y => 0.9 + (femW(y) - 0.7) * 0.33);
const FEM_ARM = shaped(4, y => 0.54 + (y + 0.5) * 0.22, y => 0.58 + (y + 0.5) * 0.2);   // 어깨 0.76 → 손목 0.54
const FEM_LEG = shaped(6, y => y > 0 ? 0.74 + y * 0.32 : 0.74 + y * 0.28 + (y > -0.3 ? 0 : 0), y => 0.72 + (y + 0.5) * 0.2);   // 허벅지 0.9 → 무릎 0.74 → 발목 0.6
const FEM_HEAD = shaped(6, y => y > -0.05 ? 1 : 1 - Math.pow((-0.05 - y) / 0.45, 1.5) * 0.5, (y, z) => z < 0 && y < -0.05 ? 1 - (-0.05 - y) / 0.45 * 0.12 : 1);   // 광대 아래부터 턱으로 좁아짐(앞면은 평평하게 둬서 얼굴 그림이 그대로 붙음)
function makeFigure(col, name, skin, parent) {
  const g = new THREE.Group(), body = new THREE.Group(), look = bodyLook(String(skin || '').split(',')[1], col), mat = look.t, arm = look.a, PANTS = look.p;
  const part = (m, sx, sy, sz, x, y, z, py) => { const pv = new THREE.Group(); pv.position.set(x, y, z); const b = new THREE.Mesh(figGeo, m); b.scale.set(sx, sy, sz); b.position.y = py; b.castShadow = true; pv.add(b); body.add(pv); return pv; };
  const f = { g, b: body, torso: part(mat, 0.52, 0.62, 0.3, 0, 0.74, 0, 0.31), head: part(SKIN, 0.34, 0.34, 0.34, 0, 1.38, 0, 0.17),
    lL: part(PANTS, 0.22, 0.74, 0.24, -0.14, 0.74, 0, -0.37), lR: part(PANTS, 0.22, 0.74, 0.24, 0.14, 0.74, 0, -0.37),
    aL: part(arm, 0.16, 0.56, 0.18, -0.35, 1.32, 0, -0.28), aR: part(arm, 0.16, 0.56, 0.18, 0.35, 1.32, 0, -0.28), ph: 0, fall: 0 };
  g.add(body); dressFigure(f, skin);
  if (name) f.label = figLabel(g, name);
  (parent || scene).add(g); return f;
}
// 머리 위 이름표
function figLabel(g, name) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
    x.font = '40px "Do Hyeon", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 7; x.strokeStyle = 'rgba(15,20,30,.85)'; x.strokeText(name, 128, 34); x.fillStyle = '#fff'; x.fillText(name, 128, 34);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true })); sp.scale.set(2.6, 0.65, 1); sp.position.y = 2.15; sp.renderOrder = 5; g.add(sp); return sp;
}
function femFigure(f) {
  // 여자 체형(사용자 2026-12-24: 크기는 남자와 같게, 얼굴은 턱이 갸름하게, 몸은 허리가 들어가게). 가슴 굴곡은 넣지 않아요(학생용).
    f.head.children[0].geometry = FEM_HEAD; f.torso.children[0].geometry = FEM_TORSO;
    // 팔다리: 가늘고 끝으로 갈수록 좁아지게(길이는 그대로). 팔에 붙은 토시·장화 같은 조각도 같이 가늘게.
    for (const [pv, s] of [[f.aL, -1], [f.aR, 1]]) { pv.position.x = s * 0.318; pv.children[0].geometry = FEM_ARM; for (let k = 1; k < pv.children.length; k++) { const m = pv.children[k]; if (m.isMesh) { const w = m.position.y > -0.12 ? 0.88 : 0.66; m.scale.x *= w; m.scale.z *= w; } } }
    for (const [pv, s] of [[f.lL, -1], [f.lR, 1]]) { pv.position.x = s * 0.118; pv.children[0].geometry = FEM_LEG; for (let k = 1; k < pv.children.length; k++) { const m = pv.children[k]; if (m.isMesh) { const t = Math.max(0, Math.min(1, -m.position.y / 0.74)), w = 0.9 - t * 0.22; m.scale.x *= w; m.scale.z *= w; } } }
    for (let k = 1; k < f.torso.children.length; k++) { const m = f.torso.children[k]; if (!m.isMesh || Math.abs(m.position.x) > 0.08 || m.scale.x < 0.4) continue; const y = Math.max(0, Math.min(0.62, m.position.y)), w = femW(y / 0.62 - 0.5); if (m.scale.y < 0.3) m.scale.x *= w; else m.scale.x *= Math.max(w, 0.9); }   // 허리띠·옷 띠도 허리선에 맞춤
}
function poseFigure(f, moving, air, dead, dt, push, dance) {
  if (f.danced) { f.danced = false; f.b.position.set(0, 0, 0); f.b.rotation.set(0, 0, 0); for (const p of [f.head, f.torso, f.aL, f.aR, f.lL, f.lR]) p.rotation.set(0, 0, 0); f.aL.position.z = 0; f.aL.scale.y = 1; }
  f.fall = clamp(f.fall + (dead ? dt * 3 : -dt * 6), 0, 1);
  if (moving && !air) f.ph += dt * 11;
  const s = moving && !air ? Math.sin(f.ph) * 0.8 : 0, a = air ? 1 : 0;
  const lk = f.legK || 1; f.lL.rotation.x = (s - a * 0.5) * lk; f.lR.rotation.x = (-s + a * 0.3) * lk; f.aL.rotation.x = -s * 0.8 - a * 2.4; f.aR.rotation.x = s * 0.8 - a * 2.4;
  if (push > 0) { f.aL.rotation.x = f.aR.rotation.x = -1.6; }
  f.g.rotation.x = -f.fall * 1.45; if (f.label) f.label.visible = !dead; if (f.pet) f.pet.g.visible = !dead; if (f.aura) f.aura.visible = !dead;
  if (dance && !dead && !moving && !air) { if (f.dance !== dance) { f.dance = dance; f.danceT = 0; } f.danced = true; f.danceT = (f.danceT || 0) + dt; poseDance(f, dance, f.danceT); } else f.danceT = 0;   // dance: 춤 id
  if (f.nb) f.nbPose(f, dt, moving, air);   // 새 몸이면 팔이 머리와 몸을 뚫지 않게 다듬어요
}
function dropFigure(f) { if (f.g.parent) f.g.parent.remove(f.g); if (f.label) { f.label.material.map.dispose(); f.label.material.dispose(); } }

// =====================================================================
//  코인과 꾸미기 (이 기기에 저장). 꾸미기는 모양만 바꾸고 게임에는 영향이 없어요.
// =====================================================================
// 값: [이름, 값]. 순서가 상점에 보이는 순서예요.
const SHOP = {
  hat: { band: ['머리띠', 200], cap: ['야구 모자', 300], beanie: ['비니', 400], hard: ['안전모', 500], shark: ['상어 지느러미', 800], tophat: ['신사 모자', 1200], prop: ['프로펠러 모자', 1500], crown: ['왕관', 2000], halo: ['천사 고리', 2500], ribbon: ['리본', 300], flower: ['꽃 머리핀', 400], straw: ['밀짚모자', 600], catear: ['고양이 귀', 700], bunny: ['토끼 귀', 800], tiara: ['티아라', 1500],
    beret: ['베레모', 400], headph: ['헤드폰', 500], goggle: ['물안경', 500], wreath: ['꽃관', 700], santa: ['산타 모자', 900], pirate: ['해적 모자', 1000], wizard: ['마법사 모자', 1300], dino: ['공룡 모자', 1400],
    antenna: ['외계인 더듬이', 600], lamp: ['탐사 헤드램프', 700], planet: ['행성 머리띠', 900], mhelm: ['우주 헬멧', 1600], ufo: ['꼬마 UFO', 1800],
    horn: ['용의 뿔', 3500], icec: ['얼음 왕관', 4500], flamec: ['불꽃 왕관', 6000], orbit: ['태양계 고리', 9000] },
  body: { stripe: ['줄무늬 옷', 400], fire: ['소방관', 600], rescue: ['구조대', 600], neon: ['형광 조끼', 800], suit: ['정장', 1000], space: ['우주복', 1500], gold: ['황금 옷', 3000], sailor: ['세일러복', 700], dress: ['원피스', 800], ballet: ['발레복', 900], hanbok: ['한복', 1200], gown: ['공주 드레스', 2000],
    hoodie: ['후드티', 500], overall: ['멜빵바지', 500], soccer: ['축구 옷', 700], cheer: ['치어리더', 900], ninja: ['닌자', 1200], robe: ['마법사 망토옷', 1500], rainbow: ['무지개 옷', 1800], knight: ['기사 갑옷', 2200],
    astro: ['우주선 조종복', 900], alien: ['외계인 옷', 1200], robot: ['로봇 옷', 1400], mars: ['화성 탐사복', 1700],
    cryst: ['수정 갑옷', 6000], drag: ['용 비늘 갑옷', 8000], galaxy: ['은하수 옷', 12000] },
  back: { pack: ['배낭', 300], tube: ['튜브', 500], tank: ['산소통', 700], balloon: ['풍선', 900], cape: ['망토', 1200], jet: ['제트팩', 1800], wings: ['날개', 2500], bow: ['큰 리본', 500], bear: ['곰 가방', 600], hballoon: ['하트 풍선', 1000], fairy: ['요정 날개', 1500],
    turtle: ['거북 등딱지', 800], guitar: ['기타', 900], fox: ['여우 꼬리', 1000], dtail: ['공룡 꼬리', 1100], umbrella: ['우산', 1200], bat: ['박쥐 날개', 1300],
    dish: ['안테나 배낭', 800], drone: ['꼬마 드론', 1300], solar: ['태양판 날개', 1600], rocket: ['로켓 배낭', 2000],
    butter: ['나비 날개', 4000], drag: ['용 날개', 7000], phx: ['불사조 날개', 12000] },
  fx: { leaf: ['나뭇잎 발자국', 800], water: ['물방울 발자국', 800], spark: ['반짝이 발자국', 1500], ember: ['불꽃 발자국', 2000], petal: ['꽃잎 발자국', 1000], heart: ['하트빛 발자국', 1200],
    snow: ['눈송이 발자국', 900], bubble: ['비눗방울 발자국', 1000], star: ['별빛 발자국', 1300], rainbow: ['무지개 발자국', 2500],
    dust: ['붉은 먼지 발자국', 800], alien: ['외계 빛 발자국', 1200], meteor: ['운석 발자국', 1500], planet: ['행성 발자국', 1800],
    coin: ['금화 발자국', 4000], bolt: ['번개 발자국', 5000], galaxy: ['은하수 발자국', 8000] },
  // 거인의 습격: 얼굴과 머리는 중세 성벽 수비대 분위기로(사용자 2026-12-24). 재난 쪽 목록과 다름.
  face: { stern: ['굳은 얼굴', 300], smile: ['웃는 얼굴', 300], smirk: ['여유로운 미소', 400], glare: ['매서운 눈', 400], tired: ['밤샘 보초', 400], freckle: ['주근깨 소년병', 400], angry: ['화난 얼굴', 500], grit: ['이를 악문 얼굴', 500], soot: ['그을린 얼굴', 500],
    scar: ['흉터', 600], wrap: ['붕대 감은 눈', 600], patch: ['안대', 700], mustache: ['콧수염', 700], goatee: ['턱수염', 700], paint: ['전투 물감', 700], cuts: ['상처투성이', 800], monocle: ['외알 안경', 800], beard: ['덥수룩한 수염', 900], elder: ['노병', 900], rune: ['룬 문신', 1200],
    ice: ['서리 눈', 3000], thunder: ['천둥 눈', 4000], flame: ['불꽃 눈', 4500] },
  hair: { short: ['짧은 머리', 200], buzz: ['까까머리', 200], bowl: ['바가지 머리', 300], part: ['가르마 머리', 300], crop: ['짧게 친 머리', 300], neat: ['단정한 머리', 300], sidep: ['옆 가르마', 400], slick: ['빗어 넘긴 머리', 400], quiff: ['올린 앞머리', 500], under: ['옆을 민 머리', 500], bob: ['단발머리', 300], shaggy: ['더벅머리', 400], tonsure: ['수도사 머리', 400], long: ['긴 머리', 400], curl: ['곱슬머리', 500], pony: ['묶은 머리', 500],
    topknot: ['틀어 묶은 머리', 600], topbun: ['올림 머리', 600], wave: ['물결 머리', 700], half: ['반묶음 머리', 700], braid: ['땋은 머리', 700], twinb: ['양갈래 땋은 머리', 800], mohawk: ['전사의 볏', 800], crownb: ['땋아 올린 머리', 900], warrior: ['전사 머리', 900],
    frost: ['서리 머리', 5000], flame: ['불꽃 머리', 6000] },
  pet: { chick: ['병아리', 2000], dog: ['강아지', 3000], cat: ['고양이', 3000], pengu: ['펭귄', 4000], sheep: ['구름 양', 5000], robo: ['꼬마 로봇', 7000], uni: ['아기 유니콘', 10000], dragon: ['아기 용', 15000], raven: ['까마귀', 1], owl: ['부엉이', 1], falcon: ['사냥매', 1], wolf: ['새끼 늑대', 1], pony: ['조랑말', 1], pup: ['강아지', 1], shep: ['양치기 개', 1], tabby: ['줄무늬 고양이', 1], kit: ['아기 고양이', 1] },
  aura: { ring: ['빛 고리', 3000], petal: ['벚꽃 바람', 4000], snow: ['눈꽃 바람', 4000], bolt: ['번개 오라', 6000], fire: ['불꽃 오라', 8000], rainb: ['무지개 고리', 10000], galaxy: ['은하 오라', 15000] },
  dance: { yay: ['만세 춤', 2000], duck: ['오리 춤', 3000], robot: ['로봇 춤', 4500], horse: ['말춤', 5000], spin: ['발레 회전', 6000], floss: ['플로스 춤', 7000], disco: ['디스코', 8000], ldance: ['L 춤', 9000], flip: ['공중제비', 12000], headspin: ['헤드스핀', 15000] }
};
const HAIRFIX = ['rainb', 'flame', 'galaxy', 'frost'];   // 색이 정해진 머리(머리 색을 못 바꿔요)
// 머리 색(무료): 7번째 칸에 글자 하나(a~m). 비우면 머리 모양마다 정한 기본 색
const HCOLS = [0x1f2229, 0x3b2a20, 0x6b4226, 0x9a6a3a, 0xe9c46a, 0xf3e6c0, 0xc0392b, 0xe8833a, 0xff8fc0, 0x9b6bd6, 0x4a7bd0, 0x5fcfb8, 0xc9ced8], HKEYS = 'abcdefghijklm';
const HAIRD = { short: 0x3b2a20, spiky: 0x23262e, bob: 0x23262e, long: 0x6b4226, pink: 0xff8fc0, curl: 0x8a5a2b, pony: 0x6b4226, twin: 0x23262e, bun: 0x3b2a20, braid: 0xe9c46a, part: 0x3b2a20, crop: 0x23262e, neat: 0x3b2a20, sidep: 0x23262e, slick: 0x23262e, quiff: 0x6b4226, under: 0x23262e, shaggy: 0x6b4226, pixie: 0x8a5a2b, hime: 0x1f2229, side: 0x3b2a20, topbun: 0x23262e, wave: 0x9a6a3a, half: 0x6b4226, twinb: 0xe9c46a, mohawk: 0x23262e };
const hairColor = (hair, k) => k && k.length === 1 && HKEYS.includes(k) ? HCOLS[HKEYS.indexOf(k)] : (HAIRD[hair] || 0x3b2a20);
const CATS = ['hat', 'body', 'back', 'fx', 'face', 'hair'], CATS2 = ['pet', 'aura'];   // 꾸미기 문자열의 칸 순서: CATS, 머리 색, CATS2 (새 카테고리는 CATS2 뒤에만 덧붙일 것)
// 춤은 입지 않고, 산 것을 1~0 키로 바로 춰요. 이 순서가 곧 키 번호이고 서로에게 보내는 번호예요(최대 10가지)
const DANCES = Object.keys(SHOP.dance), danceKey = id => (DANCES.indexOf(id) + 1) % 10, ownDance = id => SAVE.own.includes('dance:' + id);
const SAVE = (() => { let s = null; try { s = JSON.parse(localStorage.getItem('disaster-save')); } catch (e) {} s = s && typeof s === 'object' ? s : {}; return { coins: Math.max(0, s.coins | 0), own: Array.isArray(s.own) ? s.own.filter(k => typeof k === 'string') : [], on: Object.assign({ hat: '', body: '', back: '', fx: '', face: '', hair: '', pet: '', aura: '', dance: '' }, s.on || {}), paid: s.paid || '', paid2: s.paid2 || '', hc: typeof s.hc === 'string' && s.hc.length === 1 && HKEYS.includes(s.hc) ? s.hc : '' }; })();
// 미리보기 주소에서는 새 꾸미기를 바로 입어 볼 수 있게 코인을 넉넉히 줘요(정식 사이트는 그대로)
if (/\.honam-games\.pages\.dev$/.test(location.hostname)) SAVE.coins = Math.max(SAVE.coins, 500000);
for (const c of [...CATS, ...CATS2]) if (SAVE.on[c] && !(SHOP[c][SAVE.on[c]] && SAVE.own.includes(c + ':' + SAVE.on[c]))) SAVE.on[c] = '';
if (!ownDance(SAVE.on.dance)) SAVE.on.dance = DANCES.find(ownDance) || '';   // 마지막에 춘 춤(상점 미리 보기)
const saveNow = () => { try { localStorage.setItem('disaster-save', JSON.stringify(SAVE)); } catch (e) {} };
const skinStr = (on, hc) => CATS.map(c => (on || SAVE.on)[c] || '').join(',') + ',' + (hc == null ? SAVE.hc : hc) + ',' + CATS2.map(c => (on || SAVE.on)[c] || '').join(',');
const coinTxt = n => n.toLocaleString('ko-KR');

const MATS = new Map();
const matOf = (c, basic) => { const k = c + (basic ? 'b' : ''); let m = MATS.get(k); if (!m) { m = basic ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshLambertMaterial({ color: c, flatShading: true }); MATS.set(k, m); } return m; };
const FAIRY = new THREE.MeshBasicMaterial({ color: 0xbff3e6, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
const GOLD = new THREE.MeshLambertMaterial({ color: 0xffc93c, emissive: 0x6b4a00, flatShading: true });
// 둥근 상자: 모서리를 r 만큼 둥글게 깎은 크기 1 상자. taper 가 +면 아래로 갈수록 좁고, -면 넓어져요(머리카락 덩어리용)
const SOFT = new Map();
function softGeo(r, taper) {
  const k = r + ':' + (taper || 0); let g = SOFT.get(k); if (g) return g;
  g = new THREE.BoxGeometry(1, 1, 1, 4, 5, 4); const p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(), h = 0.5 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); c.set(clamp(v.x, -h, h), clamp(v.y, -h, h), clamp(v.z, -h, h)); v.sub(c); if (v.lengthSq() > 1e-9) v.setLength(r); v.add(c);
    if (taper) { const sc = 1 - taper * (0.5 - v.y); v.x *= sc; v.z *= sc; } p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); SOFT.set(k, g); return g;
}
const coneGeo = new THREE.ConeGeometry(0.5, 1, 8);
const torusGeo = new THREE.TorusGeometry(1, 0.28, 6, 14).rotateX(Math.PI / 2), haloGeo = new THREE.TorusGeometry(1, 0.14, 6, 16).rotateX(Math.PI / 2), ballGeo = new THREE.IcosahedronGeometry(1, 1);
// 상자 하나 붙이기: 색(또는 재질), 크기, 자리, (돌리기)
// 황금 옷: 빛을 받으면 번쩍이는 금속 느낌 + 밝은 금·어두운 금 장식 + 반짝이
const GOLDB = new THREE.MeshPhongMaterial({ color: 0xf2b21e, specular: 0xfff3b8, shininess: 70, emissive: 0x6a4300, flatShading: true });
const GOLDL = new THREE.MeshPhongMaterial({ color: 0xffe27a, specular: 0xffffff, shininess: 110, emissive: 0x8a6a10, flatShading: true });
const TWK = new THREE.MeshBasicMaterial({ color: 0xfffbe0 });
const HELMG = new THREE.MeshPhongMaterial({ color: 0xd6f2ff, specular: 0xffffff, shininess: 120, transparent: true, opacity: 0.34, depthWrite: false });   // 우주 헬멧 유리
const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
const STEEL = new THREE.MeshPhongMaterial({ color: 0xaab4c4, specular: 0xffffff, shininess: 80, flatShading: true });
// 머리 가닥 밝기 바꾸기(k < 0 어둡게, k > 0 밝게)와, 가닥들을 재질별로 한 덩어리로 합치기(그리는 횟수 줄이기)
const SHADEC = new Map();
function shadeHex(c, k) { if (!k) return c; const key = c + ':' + k; let v = SHADEC.get(key); if (v == null) { const t = k < 0 ? 0 : 255, a = Math.abs(k), f = sh => Math.round(((c >> sh) & 255) * (1 - a) + t * a); v = (f(16) << 16) | (f(8) << 8) | f(0); SHADEC.set(key, v); } return v; }
function bakeHair(G) {
  const by = new Map();
  for (const m of G.children) { m.updateMatrix(); let g = m.geometry.clone(); if (g.index) { const n = g.toNonIndexed(); g.dispose(); g = n; } g.applyMatrix4(m.matrix); let a = by.get(m.material); if (!a) by.set(m.material, a = []); a.push(g); }
  G.clear();
  for (const [mat, gs] of by) { let n = 0; for (const g of gs) n += g.attributes.position.count; const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0; for (const g of gs) { P.set(g.attributes.position.array, o); N.set(g.attributes.normal.array, o); if (g.attributes.uv) U.set(g.attributes.uv.array, o / 3 * 2); o += g.attributes.position.count * 3; g.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(U, 2)); const me = new THREE.Mesh(geo, mat); me.castShadow = true; G.add(me); }
}
function bx(pv, m, sx, sy, sz, x, y, z, rx, ry, rz, geo) {
  const b = new THREE.Mesh(geo || figGeo, typeof m === 'number' ? matOf(m) : m); b.scale.set(sx, sy, sz); b.position.set(x, y, z); if (rx || ry || rz) b.rotation.set(rx || 0, ry || 0, rz || 0); b.castShadow = true; pv.add(b); return b;
}
// 날개: 실루엣을 그린 판(Shape)을 얇게 뽑아 겹쳐요. 오른쪽 날개를 그리고 왼쪽은 거울로 뒤집어요.
const WINGS = new Map();
const glowMat = c => { const k = 'g' + c; let m = MATS.get(k); if (!m) { m = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }); MATS.set(k, m); } return m; };   // 스스로 빛나는 불투명 날개
const wingMat = (c, o) => { const k = 'w' + c + (o || ''); let m = MATS.get(k); if (!m) { m = o ? new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false }) : new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide, flatShading: true, emissive: c > 0xd00000 ? 0x4a4f58 : 0 }); MATS.set(k, m); } return m; };
function wingGeo(k) {
  let g = WINGS.get(k); if (g) return g;
  const sh = new THREE.Shape(), X = { depth: 0.018, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1, curveSegments: 6 };
  // 깃털 끝을 따라 오목하게 파인 아래쪽 가장자리
  const feathers = (tips, pull) => { for (let i = 1; i < tips.length; i++) { const [ax, ay] = tips[i - 1], [bx2, by] = tips[i]; sh.quadraticCurveTo((ax + bx2) / 2 * pull, (ay + by) / 2 * pull + 0.02, bx2, by); } };
  if (k === 'angel' || k === 'angel2' || k === 'angel3') {
    const sc = k === 'angel' ? 1 : k === 'angel2' ? 0.68 : 0.4;
    const T = [[0.66, 0.34], [0.62, 0.12], [0.52, -0.06], [0.4, -0.2], [0.27, -0.3], [0.14, -0.32], [0.03, -0.22]].map(([x, y]) => [x * sc, y * sc + (1 - sc) * 0.12]);
    sh.moveTo(0, 0.05); sh.bezierCurveTo(0.08 * sc, 0.3 * sc, 0.38 * sc, 0.46 * sc, T[0][0], T[0][1]); feathers(T, 0.86); sh.lineTo(0, 0.05);
  } else if (k === 'bat') {
    const T = [[0.6, 0.26], [0.52, -0.12], [0.34, -0.22], [0.17, -0.18], [0.02, -0.08]];
    sh.moveTo(0, 0.06); sh.quadraticCurveTo(0.22, 0.3, T[0][0], T[0][1]); feathers(T, 0.62); sh.lineTo(0, 0.06); X.depth = 0.008; X.bevelEnabled = false;
  } else if (k === 'dwing') {
    const T = [[1.0, 0.42], [0.94, -0.06], [0.7, -0.3], [0.43, -0.36], [0.2, -0.3], [0.02, -0.12]];
    sh.moveTo(0, 0.08); sh.quadraticCurveTo(0.2, 0.42, 0.42, 0.5); sh.quadraticCurveTo(0.75, 0.56, T[0][0], T[0][1]); feathers(T, 0.74); sh.lineTo(0, 0.08); X.depth = 0.01; X.bevelEnabled = false;
  } else if (k === 'butA') { sh.moveTo(0, 0.02); sh.bezierCurveTo(0.1, 0.42, 0.48, 0.72, 0.74, 0.58); sh.bezierCurveTo(0.9, 0.46, 0.72, 0.1, 0.5, 0.02); sh.bezierCurveTo(0.32, -0.05, 0.1, -0.03, 0, 0.02); X.depth = 0.004; X.bevelEnabled = false;
  } else if (k === 'butB') { sh.moveTo(0, 0.02); sh.bezierCurveTo(0.2, 0.04, 0.5, 0.0, 0.52, -0.2); sh.bezierCurveTo(0.54, -0.36, 0.42, -0.4, 0.36, -0.5); sh.bezierCurveTo(0.3, -0.6, 0.24, -0.46, 0.2, -0.36); sh.bezierCurveTo(0.12, -0.24, 0.03, -0.1, 0, 0.02); X.depth = 0.004; X.bevelEnabled = false;
  } else if (k === 'plume') { sh.moveTo(0, 0); sh.bezierCurveTo(0.12, -0.2, 0.1, -0.5, 0, -0.72); sh.bezierCurveTo(-0.1, -0.5, -0.12, -0.2, 0, 0); X.depth = 0.006; X.bevelEnabled = false;
  } else if (k === 'fairyA' || k === 'fairyB') {
    const [cx, cy, rx, ry, rot] = k === 'fairyA' ? [0.24, 0.17, 0.25, 0.14, 0.45] : [0.15, -0.1, 0.15, 0.09, -0.5];
    sh.absellipse(cx, cy, rx, ry, 0, Math.PI * 2, false, rot); X.depth = 0.004; X.bevelEnabled = false;
  }
  g = new THREE.ExtrudeGeometry(sh, X); WINGS.set(k, g); return g;
}
function addWings(f, T, kind) {
  f.wings = [];
  for (const sx of [-1, 1]) {
    const G = new THREE.Group(); G.position.set(sx * 0.07, 0.46, -0.19); G.rotation.y = sx * 0.55; G.userData.base = sx * 0.55; G.userData.sx = sx; T.add(G); f.wings.push(G);
    const W = new THREE.Group(); W.scale.x = sx; G.add(W);
    const add = (k, m, z, x, y) => { const me = new THREE.Mesh(wingGeo(k), m); me.position.set(x || 0, y || 0, z); me.castShadow = true; W.add(me); return me; };
    if (kind === 'drag') {
      add('dwing', wingMat(0xc8281e), 0);
      const bone = (x1, y1, x2, y2, w) => { const b = new THREE.Mesh(figGeo, wingMat(0x4a0f14)); const dx = x2 - x1, dy = y2 - y1; b.scale.set(Math.hypot(dx, dy) + w * 0.5, w, 0.04); b.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0.005); b.rotation.z = Math.atan2(dy, dx); W.add(b); };
      bone(0, 0.08, 0.2, 0.36, 0.06); bone(0.2, 0.36, 0.42, 0.5, 0.05); bone(0.42, 0.5, 0.75, 0.52, 0.04); bone(0.75, 0.52, 1.0, 0.42, 0.03);
      for (const [x, y] of [[0.94, -0.06], [0.7, -0.3], [0.43, -0.36], [0.2, -0.3]]) bone(0.42, 0.5, x, y, 0.022);
      const cl = new THREE.Mesh(coneGeo, GOLDL); cl.scale.set(0.07, 0.16, 0.07); cl.position.set(0.42, 0.59, 0.005); W.add(cl);
    } else if (kind === 'phx') {
      // 깃털을 앞뒤 양쪽에 겹쳐 뒤에서 봐도 층이 보여요 (깃털 판 두께 0.026)
      add('angel', glowMat(0xd8301a), -0.005).scale.set(1.45, 1.5, 1);
      for (const sd of [-1, 1]) for (const [k, c, y, sx2, sy, q] of [['angel', 0xff7a1e, 0.04, 1.14, 1.16, 1], ['angel', 0xffc02e, 0.09, 0.8, 0.8, 2], ['angel3', 0xfff3a8, 0.12, 1.1, 1.1, 3]]) add(k, glowMat(c), -0.005 + sd * q * 0.014, 0, y).scale.set(sx2, sy, 1);
      for (const [r, c, k] of [[0.55, 0xd8301a, 1], [0.3, 0xff7a1e, 1.12], [0.3, 0xffc02e, 0.7]]) { const p = add('plume', glowMat(c), k < 1 ? -0.04 : -0.03 - r * 0.01, 0.03, -0.16); p.rotation.z = r; p.scale.set(k, k, 1); }
    } else if (kind === 'butter') {
      for (const [k, zz] of [['butB', -0.006], ['butA', 0]]) { add(k, wingMat(0x1b2350), zz); const cx = k === 'butA' ? 0.05 : 0.04, cy = k === 'butA' ? 0.035 : -0.025; for (const sd of [1, -1]) { add(k, glowMat(0x2f8df5), zz + sd * 0.006, cx, cy).scale.set(0.84, 0.84, 1); add(k, glowMat(0x7fe3ff), zz + sd * 0.012, cx * 1.6, cy * 1.7).scale.set(0.56, 0.56, 1); } }
      for (const [x, y, r] of [[0.7, 0.53, 0.035], [0.76, 0.42, 0.028], [0.72, 0.3, 0.022], [0.44, -0.3, 0.025], [0.47, -0.2, 0.02]]) { const d = new THREE.Mesh(ballGeo, glowMat(0xffffff)); d.scale.set(r, r, 0.024); d.position.set(x, y, 0.002); W.add(d); }
    } else if (kind === 'angel') { add('angel', wingMat(0xe9edf2), -0.012); add('angel2', wingMat(0xf7f9fb), 0.012, 0.0, 0.08); add('angel3', wingMat(0xffffff), 0.034, 0.0, 0.16); }
    else if (kind === 'bat') {
      add('bat', wingMat(0x3a2b4d), 0);
      const bone = (x1, y1, x2, y2, w) => { const b = new THREE.Mesh(figGeo, wingMat(0x1f1629)); const dx = x2 - x1, dy = y2 - y1; b.scale.set(Math.hypot(dx, dy), w, 0.03); b.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0.012); b.rotation.z = Math.atan2(dy, dx); W.add(b); };
      bone(0, 0.06, 0.24, 0.24, 0.035); bone(0.24, 0.24, 0.6, 0.26, 0.025); for (const [x, y] of [[0.52, -0.12], [0.34, -0.22], [0.17, -0.18]]) bone(0.24, 0.24, x, y, 0.018);
      const cl = new THREE.Mesh(figGeo, wingMat(0x1f1629)); cl.scale.set(0.03, 0.05, 0.03); cl.position.set(0.6, 0.29, 0.01); cl.rotation.z = -0.4; W.add(cl);
    } else { add('fairyA', wingMat(0xbff3e6, 0.6), 0); add('fairyB', wingMat(0xffd6f0, 0.6), 0.004); add('fairyA', wingMat(0xffffff, 0.35), 0.01).scale.setScalar(0.62); }
  }
}
// ---- 비싼 꾸미기 재료 ----
// 은하수 천: 보랏빛 성운과 별을 그린 그림이 천천히 흘러요
const GALT = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), r = mulberry(77);
  x.fillStyle = '#1a1147'; x.fillRect(0, 0, 128, 128);
  for (const [cx, cy, R, c] of [[30, 34, 46, '#6a35c8'], [98, 88, 50, '#2d5fd6'], [92, 22, 34, '#c043b8'], [26, 104, 36, '#1f8fc4']]) for (const ox of [-128, 0, 128]) for (const oy of [-128, 0, 128]) { const g = x.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, R); g.addColorStop(0, c); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
  for (let i = 0; i < 70; i++) { x.fillStyle = ['#ffffff', '#cfe6ff', '#ffe9b0'][i % 3]; const s = i % 9 ? 1.5 : 3; x.beginPath(); x.arc(3 + r() * 122, 3 + r() * 122, s * 0.7, 0, 6.283); x.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
})();
const GALM = new THREE.MeshLambertMaterial({ map: GALT, emissive: 0xffffff, emissiveMap: GALT, emissiveIntensity: 0.55 });
const CRYS = new THREE.MeshPhongMaterial({ color: 0x7fd8ff, specular: 0xffffff, shininess: 120, emissive: 0x1a5a9a, flatShading: true });
const ICE = new THREE.MeshPhongMaterial({ color: 0xc9f1ff, specular: 0xffffff, shininess: 130, emissive: 0x3a86b8, flatShading: true, transparent: true, opacity: 0.88 });
const octGeo = new THREE.OctahedronGeometry(0.5);
const VCOL = new THREE.MeshLambertMaterial({ vertexColors: true }), VCOLP = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0xffffff, shininess: 60 }), VGLOW = new THREE.MeshBasicMaterial({ vertexColors: true });
// 조각 여러 개를 색까지 합쳐 한 덩어리로 만들어요(그리는 횟수를 줄여 여럿이 모여도 가벼워요). 조각: [색, 크기3, 자리3, 돌리기3, 모양]
const MERGED = new Map();
function mergeGeo(key, list) {
  let g = MERGED.get(key); if (g) return g;
  const pos = [], nor = [], col = [], C = new THREE.Color(), O = new THREE.Object3D();
  for (const [c, sx, sy, sz, x, y, z, rx, ry, rz, geo] of list) {
    O.position.set(x, y, z); O.rotation.set(rx || 0, ry || 0, rz || 0); O.scale.set(sx, sy, sz); O.updateMatrix(); C.set(c);
    const q = (geo || softGeo(0.4)).clone(), a = (q.index ? q.toNonIndexed() : q).applyMatrix4(O.matrix), P = a.attributes.position, N = a.attributes.normal;
    for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); col.push(C.r, C.g, C.b); }
  }
  g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); MERGED.set(key, g); return g;
}
function addMerged(pv, key, list, mat, shadow) { const m = new THREE.Mesh(mergeGeo(key, list), mat || VCOL); m.castShadow = shadow !== false; pv.add(m); return m; }
const addAnim = (f, fn) => { (f.anim = f.anim || []).push(fn); };
const starGeo = mergeGeo('twk', [[0xffffff, 0.17, 0.03, 0.02, 0, 0, 0, 0, 0, 0, octGeo], [0xffffff, 0.03, 0.17, 0.02, 0, 0, 0, 0, 0, 0, octGeo]]);
function addTwinks(f, pv, pts, mat, k) {
  const L = pts.map((q, i) => { const m = new THREE.Mesh(starGeo, mat); m.position.set(q[0], q[1], q[2]); pv.add(m); return [m, i * 1.7]; });
  addAnim(f, t => { for (const [m, p] of L) { const s = Math.max(0, Math.sin(t * 2.1 + p)) ** 4; m.scale.setScalar(s * k * 1.3 + 0.001); m.rotation.z = t * 1.5 + p; } });
}
// 타오르는 불꽃 하나(겉·속 세 겹). 아래가 (0,0,0)
function flameAt(pv) { return addMerged(pv, 'flame', [[0xf0401a, 0.17, 0.3, 0.17, 0, 0.13, 0, 0, 0, 0, coneGeo], [0xff8a1e, 0.12, 0.23, 0.12, 0.035, 0.09, 0.045, 0.1, 0, -0.2, coneGeo], [0xffd23c, 0.09, 0.17, 0.09, -0.03, 0.06, 0.06, 0.15, 0, 0.2, coneGeo]], VGLOW, false); }
// 옷: 몸통·팔·바지 색
function bodyLook(id, col) {
  const base = new THREE.MeshLambertMaterial({ color: colorOf(col) });
  switch (id) {
    case 'stripe': return { t: matOf(0x26365e), a: matOf(0x26365e), p: PANTS };
    case 'fire': return { t: matOf(0xd23a2e), a: matOf(0xd23a2e), p: matOf(0x2a2a30) };
    case 'rescue': return { t: matOf(0xff8a3d), a: matOf(0xff8a3d), p: matOf(0x1e2f4a) };
    case 'neon': return { t: matOf(0xc8ff3a), a: matOf(0x3a4660), p: PANTS };
    case 'suit': return { t: matOf(0x1d2029), a: matOf(0x1d2029), p: matOf(0x1d2029) };
    case 'space': return { t: matOf(0xeef2f6), a: matOf(0xeef2f6), p: matOf(0xd5dbe3) };
    case 'mars': return { t: matOf(0xeceef2), a: matOf(0xd9562b), p: matOf(0xd9562b) };
    case 'alien': return { t: matOf(0x6fcf5a), a: matOf(0x6fcf5a), p: matOf(0x3f8a3a) };
    case 'astro': return { t: matOf(0x2a3a66), a: matOf(0x2a3a66), p: matOf(0x2a3a66) };
    case 'robot': return { t: STEEL, a: STEEL, p: matOf(0x6b7480) };
    case 'gold': return { t: GOLDB, a: GOLDB, p: GOLDB };
    case 'sailor': return { t: matOf(0xf4f6fa), a: matOf(0xf4f6fa), p: SKIN };
    case 'dress': return { t: matOf(0xff8fb3), a: matOf(0xff8fb3), p: SKIN };
    case 'ballet': return { t: matOf(0xffb7d0), a: SKIN, p: matOf(0xfbeff3) };
    case 'hanbok': return { t: matOf(0xffe27a), a: matOf(0xffe27a), p: matOf(0xf4f6fa) };
    case 'gown': return { t: matOf(0x8fd0ff), a: matOf(0x8fd0ff), p: SKIN };
    case 'hoodie': return { t: matOf(0x7c95c4), a: matOf(0x7c95c4), p: matOf(0x2f3442) };
    case 'overall': return { t: matOf(0xffd23c), a: matOf(0xffd23c), p: matOf(0x4a6fa5) };
    case 'soccer': return { t: matOf(0x2f7de0), a: matOf(0x2f7de0), p: matOf(0xf4f6fa) };
    case 'cheer': return { t: matOf(0xff4d6d), a: SKIN, p: SKIN };
    case 'ninja': return { t: matOf(0x2b2f3a), a: matOf(0x2b2f3a), p: matOf(0x2b2f3a) };
    case 'robe': return { t: matOf(0x4b3a8c), a: matOf(0x4b3a8c), p: matOf(0x4b3a8c) };
    case 'rainbow': return { t: matOf(0xff5a5a), a: matOf(0x8fd0ff), p: matOf(0x6b5bd6) };
    case 'cryst': return { t: CRYS, a: CRYS, p: matOf(0x2a4f8f) };
    case 'drag': return { t: matOf(0x7a1420), a: matOf(0x7a1420), p: matOf(0x2a1418) };
    case 'galaxy': return { t: GALM, a: GALM, p: GALM };
    case 'knight': return { t: STEEL, a: STEEL, p: matOf(0x6a7385) };
  }
  return { t: base, a: base, p: PANTS };
}
// 얼굴: 머리 앞면에 붙이는 그림. 기본 눈코입은 모두에게 있고, 표정은 상점에서 사요.
const faceGeo = new THREE.PlaneGeometry(0.34, 0.34), FACES = new Map();
function faceMat(id, fem) {
  const key = id + (fem ? '|f' : ''); let m = FACES.get(key); if (m) return m;
  const cv = document.createElement('canvas'); cv.width = cv.height = 96; const x = cv.getContext('2d'); x.scale(1.5, 1.5);
  const INK = '#2b211c'; x.fillStyle = INK; x.strokeStyle = INK; x.lineWidth = 3.5; x.lineCap = 'round'; x.lineJoin = 'round';
  const dot = (cx, cy, r) => { x.beginPath(); x.arc(cx, cy, r, 0, 6.283); x.fill(); };
  const line = (...p) => { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); };
  const arc = (cx, cy, r, a, b) => { x.beginPath(); x.arc(cx, cy, r, a, b); x.stroke(); };
  const eyes = () => { dot(21, 27, 4); dot(43, 27, 4); };
  const nose = () => { x.save(); x.strokeStyle = 'rgba(120,80,50,.75)'; x.lineWidth = 3; line(32, 33, 30, 39, 33.5, 39); x.restore(); };
  // 거인의 습격 얼굴용: 눈썹(k: 찌푸린 정도), 다문 입, 악문 이, 수염, 빛나는 눈
  const HAIRINK = '#3a2a20';
  const brow = (k, w) => { x.save(); x.lineWidth = w; line(13, 20 - k, 28, 20 + k * 0.6); line(51, 20 - k, 36, 20 + k * 0.6); x.restore(); };
  const mouth = () => line(26, 47, 38, 47);
  const teeth = () => { x.save(); x.fillStyle = '#f4efe6'; x.beginPath(); x.roundRect(22, 42, 20, 9, 2); x.fill(); x.lineWidth = 2.2; x.stroke(); x.lineWidth = 1.5; line(27, 42, 27, 51); line(32, 42, 32, 51); line(37, 42, 37, 51); line(22, 46.5, 42, 46.5); x.restore(); };
  const bush = col => { x.save(); x.fillStyle = col; x.beginPath(); x.moveTo(3, 33); x.lineTo(3, 64); x.lineTo(61, 64); x.lineTo(61, 33); x.quadraticCurveTo(55, 44, 44, 41); x.quadraticCurveTo(32, 36, 20, 41); x.quadraticCurveTo(9, 44, 3, 33); x.fill(); x.fillStyle = '#1a1210'; x.beginPath(); x.roundRect(27, 46.5, 10, 3.5, 1.5); x.fill(); x.restore(); };
  const glow = (rgb, core) => { for (const cx of [21, 43]) { const gr = x.createRadialGradient(cx, 27, 0, cx, 27, 11); gr.addColorStop(0, rgb + '.95)'); gr.addColorStop(0.45, rgb + '.5)'); gr.addColorStop(1, rgb + '0)'); x.fillStyle = gr; dot(cx, 27, 11); x.fillStyle = core; dot(cx, 27, 3.6); } x.fillStyle = INK; };
  const smile = () => arc(32, 44, 8, 0.15 * Math.PI, 0.85 * Math.PI), frown = () => arc(32, 54, 8, 1.2 * Math.PI, 1.8 * Math.PI);
  if (!['cool', 'alien', 'robot', 'neon'].includes(id)) nose();
  switch (id) {
    case 'smile': eyes(); brow(0, 2.6); smile(); break;
    case 'stern': eyes(); brow(1, 4); mouth(); break;
    case 'smirk': eyes(); brow(-1, 2.8); x.beginPath(); x.moveTo(25, 46); x.quadraticCurveTo(33, 50, 40, 43); x.stroke(); break;
    case 'glare': for (const cx of [21, 43]) { x.beginPath(); x.arc(cx, 25.5, 4.8, 0, Math.PI); x.fill(); } brow(3, 4.5); line(27, 48, 37, 47); break;
    case 'tired': eyes(); x.save(); x.strokeStyle = 'rgba(70,45,80,.6)'; x.lineWidth = 2.4; arc(21, 29, 6.5, 0.1 * Math.PI, 0.9 * Math.PI); arc(43, 29, 6.5, 0.1 * Math.PI, 0.9 * Math.PI); x.restore(); x.lineWidth = 3; line(15, 23.5, 27, 23.5); line(37, 23.5, 49, 23.5); x.lineWidth = 3.5; mouth(); break;
    case 'grit': eyes(); brow(3, 4.2); teeth(); break;
    case 'soot': eyes(); brow(1, 4); mouth(); x.fillStyle = 'rgba(38,32,28,.5)'; for (const [cx, cy, r] of [[12, 40, 6.5], [50, 36, 5], [46, 51, 5], [20, 13, 5.5], [56, 48, 4], [30, 57, 4]]) dot(cx, cy, r); break;
    case 'scar': eyes(); brow(1, 4); mouth(); x.strokeStyle = '#b4544a'; x.lineWidth = 3; line(47, 13, 41, 41); x.lineWidth = 1.8; line(41, 19, 50, 20.5); line(40, 26, 48, 27.5); line(39, 33, 46, 34.5); break;
    case 'wrap': dot(21, 28, 4); x.fillStyle = '#e9dfcb'; x.beginPath(); x.moveTo(0, 5); x.lineTo(64, 21); x.lineTo(64, 34); x.lineTo(0, 17); x.closePath(); x.fill(); x.save(); x.strokeStyle = '#b9a988'; x.lineWidth = 1.5; line(0, 9, 64, 25.5); line(0, 13, 64, 30); x.restore(); mouth(); break;
    case 'patch': dot(21, 27, 4); x.lineWidth = 4; line(14, 20, 28, 21); x.lineWidth = 3; line(35, 23, 0, 13); line(51, 23, 64, 17); x.beginPath(); x.moveTo(34, 21); x.lineTo(52, 21); x.lineTo(50, 33); x.quadraticCurveTo(43, 38, 36, 33); x.closePath(); x.fill(); x.lineWidth = 3.5; mouth(); break;
    case 'goatee': eyes(); brow(1, 3.6); line(27, 45, 37, 45); x.fillStyle = HAIRINK; x.beginPath(); x.moveTo(24, 49); x.quadraticCurveTo(32, 46, 40, 49); x.lineTo(36, 60); x.quadraticCurveTo(32, 64, 28, 60); x.closePath(); x.fill(); break;
    case 'paint': x.fillStyle = 'rgba(150,32,30,.88)'; x.fillRect(3, 20, 58, 13); for (const s of [-1, 1]) { x.fillRect(32 + s * 20 - 2, 37, 4, 13); x.fillRect(32 + s * 14 - 2, 37, 4, 9); } x.fillStyle = INK; eyes(); brow(2, 3.5); mouth(); break;
    case 'cuts': eyes(); brow(2, 4); mouth(); x.strokeStyle = '#b4544a'; x.lineWidth = 2.6; line(8, 36, 19, 43); line(25, 9, 37, 13); line(46, 38, 56, 45); line(48, 46, 55, 38); x.fillStyle = 'rgba(110,60,120,.4)'; dot(13, 46, 4.5); break;
    case 'monocle': eyes(); brow(-1, 2.8); x.beginPath(); x.moveTo(26, 46); x.quadraticCurveTo(33, 49, 39, 44); x.stroke(); x.fillStyle = 'rgba(200,230,255,.28)'; dot(43, 27, 8.5); x.strokeStyle = '#c9a13a'; x.lineWidth = 2.6; arc(43, 27, 8.5, 0, 6.283); x.lineWidth = 1.5; x.beginPath(); x.moveTo(50, 33); x.quadraticCurveTo(60, 44, 57, 63); x.stroke(); break;
    case 'beard': eyes(); brow(1, 4); bush(HAIRINK); break;
    case 'elder': eyes(); x.save(); x.strokeStyle = 'rgba(43,33,28,.45)'; x.lineWidth = 1.6; line(22, 10, 42, 10); line(25, 14.5, 39, 14.5); line(11, 31, 15, 34); line(53, 31, 49, 34); x.restore(); x.strokeStyle = '#dcd8d0'; brow(1, 5.5); bush('#dcd8d0'); break;
    case 'rune': eyes(); brow(1, 3.6); mouth(); x.strokeStyle = '#5fd0ff'; x.lineWidth = 2.2; line(15, 34, 15, 45); line(15, 36, 20, 39); line(15, 40, 20, 43); line(49, 34, 49, 45); line(45, 38, 53, 38); x.beginPath(); x.moveTo(32, 5); x.lineTo(37, 11); x.lineTo(32, 17); x.lineTo(27, 11); x.closePath(); x.stroke(); break;
    case 'ice': glow('rgba(120,210,255,', '#f0ffff'); brow(1, 3.8); mouth(); break;
    case 'thunder': glow('rgba(255,210,70,', '#fffbe0'); x.strokeStyle = '#ffd84a'; x.lineWidth = 2; line(12, 24, 6, 20, 9, 26, 3, 23); line(52, 24, 58, 20, 55, 26, 61, 23); x.strokeStyle = INK; brow(2, 3.8); mouth(); break;
    case 'wink': dot(21, 27, 4); arc(43, 29, 4.5, 1.1 * Math.PI, 1.9 * Math.PI); smile(); break;
    case 'sleepy': line(16, 28, 26, 28); line(38, 28, 48, 28); line(27, 48, 37, 48); break;
    case 'angry': eyes(); x.lineWidth = 4; line(14, 18, 27, 22); line(50, 18, 37, 22); x.lineWidth = 3.5; frown(); break;
    case 'wow': x.fillStyle = '#fff'; dot(21, 26, 6.5); dot(43, 26, 6.5); x.fillStyle = INK; dot(21, 26, 3.2); dot(43, 26, 3.2); arc(21, 26, 6.5, 0, 6.283); arc(43, 26, 6.5, 0, 6.283); dot(32, 49, 4.5); break;
    case 'cry': arc(21, 29, 4.5, 1.1 * Math.PI, 1.9 * Math.PI); arc(43, 29, 4.5, 1.1 * Math.PI, 1.9 * Math.PI); x.fillStyle = '#5fb8f0'; x.fillRect(18.5, 31, 5, 13); x.fillRect(40.5, 31, 5, 13); frown(); break;
    case 'tongue': eyes(); x.fillStyle = INK; x.beginPath(); x.arc(32, 44, 8, 0, Math.PI); x.fill(); x.fillStyle = '#ff7f8e'; x.fillRect(28.5, 46, 7, 9); break;
    case 'cat': eyes(); arc(28, 44, 4, 0, Math.PI); arc(36, 44, 4, 0, Math.PI); x.lineWidth = 2; line(6, 40, 16, 42); line(6, 47, 16, 46); line(58, 40, 48, 42); line(58, 47, 48, 46); break;
    case 'cool': x.fillRect(11, 21, 19, 12); x.fillRect(34, 21, 19, 12); x.fillRect(8, 22, 48, 3.5); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(14, 23, 5, 3); x.fillRect(37, 23, 5, 3); arc(34, 42, 8, 0.2 * Math.PI, 0.7 * Math.PI); break;
    case 'heart': x.fillStyle = '#ff4d6d'; for (const cx of [21, 43]) { x.beginPath(); x.moveTo(cx, 33); x.lineTo(cx - 7, 25); x.lineTo(cx - 3.5, 20.5); x.lineTo(cx, 24); x.lineTo(cx + 3.5, 20.5); x.lineTo(cx + 7, 25); x.closePath(); x.fill(); } smile(); break;
    case 'blush': eyes(); x.fillStyle = 'rgba(255,120,150,.6)'; dot(13, 38, 5.5); dot(51, 38, 5.5); arc(32, 44, 5, 0.15 * Math.PI, 0.85 * Math.PI); break;
    case 'lash': eyes(); x.lineWidth = 2.5; line(17, 23, 13, 19); line(21, 22, 21, 17); line(25, 23, 29, 19); line(39, 23, 35, 19); line(43, 22, 43, 17); line(47, 23, 51, 19); x.lineWidth = 3.5; smile(); break;
    case 'shine': dot(21, 27, 7); dot(43, 27, 7); x.fillStyle = '#fff'; dot(18.5, 24.5, 2.6); dot(40.5, 24.5, 2.6); dot(24, 30, 1.4); dot(46, 30, 1.4); smile(); break;
    case 'grin': arc(21, 30, 4.5, 1.1 * Math.PI, 1.9 * Math.PI); arc(43, 30, 4.5, 1.1 * Math.PI, 1.9 * Math.PI); x.beginPath(); x.moveTo(22, 42); x.lineTo(42, 42); x.arc(32, 42, 10, 0, Math.PI); x.fill(); x.fillStyle = '#fff'; x.fillRect(24, 42.5, 16, 3.5); x.fillStyle = '#ff7f8e'; x.beginPath(); x.arc(32, 49, 4.5, Math.PI, 0); x.fill(); break;
    case 'freckle': eyes(); smile(); x.fillStyle = 'rgba(150,90,50,.75)'; for (const [cx, cy] of [[12, 36], [17, 39], [14, 41], [52, 36], [47, 39], [50, 41]]) dot(cx, cy, 1.4); break;
    case 'bandage': eyes(); smile(); x.save(); x.translate(48, 39); x.rotate(-0.5); x.fillStyle = '#f3d9b8'; x.fillRect(-9, -3.5, 18, 7); x.fillStyle = '#e0bd93'; x.fillRect(-3, -3.5, 6, 7); x.fillStyle = '#b8936b'; dot(-6, -1, 0.8); dot(-6, 1.5, 0.8); dot(6, -1, 0.8); dot(6, 1.5, 0.8); x.restore(); break;
    case 'glasses': eyes(); x.lineWidth = 2.6; arc(21, 27, 8, 0, 6.283); arc(43, 27, 8, 0, 6.283); line(29, 26, 35, 26); line(13, 26, 6, 24); line(51, 26, 58, 24); x.lineWidth = 3.5; smile(); break;
    case 'mustache': eyes(); for (const s of [-1, 1]) { x.beginPath(); x.moveTo(32, 41); x.quadraticCurveTo(32 + s * 8, 37, 32 + s * 15, 43); x.quadraticCurveTo(32 + s * 8, 41.5, 32, 45); x.closePath(); x.fill(); } break;
    case 'star': x.fillStyle = '#ffc93c'; x.strokeStyle = INK; x.lineWidth = 1.6; for (const cx of [21, 43]) { x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 3.4 : 8, a = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(cx + Math.cos(a) * r, 27 + Math.sin(a) * r); } x.closePath(); x.fill(); x.stroke(); } x.strokeStyle = INK; x.lineWidth = 3.5; smile(); break;
    case 'alien': for (const s of [-1, 1]) { x.save(); x.translate(32 + s * 12, 27); x.rotate(s * 0.45); x.beginPath(); x.ellipse(0, 0, 10, 6, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(-s * 3, -2, 2, 0, 6.283); x.fill(); x.restore(); } x.lineWidth = 2.5; arc(32, 44, 4, 0.2 * Math.PI, 0.8 * Math.PI); break;
    case 'robot': x.fillStyle = '#2b2f3a'; x.fillRect(11, 19, 42, 15); x.fillStyle = '#5fe6ff'; x.fillRect(15, 23, 12, 7); x.fillRect(37, 23, 12, 7); x.fillStyle = '#2b2f3a'; x.fillRect(20, 41, 24, 9); x.fillStyle = '#c9ced8'; for (let i = 0; i < 4; i++) x.fillRect(22 + i * 5.5, 43, 3.5, 5); break;
    case 'neon': { const g = x.createLinearGradient(6, 0, 58, 0); g.addColorStop(0, '#22e6ff'); g.addColorStop(0.5, '#7a6bff'); g.addColorStop(1, '#ff4fd8'); x.fillStyle = '#12141f'; x.beginPath(); x.roundRect(3, 15, 58, 21, 8); x.fill(); x.fillStyle = g; x.beginPath(); x.roundRect(6, 18, 52, 15, 6); x.fill(); x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.moveTo(14, 20); x.lineTo(23, 20); x.lineTo(17, 31); x.lineTo(8, 31); x.fill(); x.fillStyle = 'rgba(255,255,255,.4)'; x.beginPath(); x.moveTo(27, 20); x.lineTo(30, 20); x.lineTo(24, 31); x.lineTo(21, 31); x.fill(); arc(33, 43, 8, 0.15 * Math.PI, 0.7 * Math.PI); break; }
    case 'gem': for (const cx of [20, 44]) { const P = [[-9, -3], [-5, -9], [5, -9], [9, -3], [0, 10]], F = (c, ...q) => { x.fillStyle = c; x.beginPath(); q.forEach(([a, b], i) => i ? x.lineTo(cx + a, 27 + b) : x.moveTo(cx + a, 27 + b)); x.closePath(); x.fill(); }; F('#2f9df0', ...P); F('#8fe6ff', [-9, -3], [-5, -9], [-3, -3]); F('#d8f8ff', [-5, -9], [5, -9], [3, -3], [-3, -3]); F('#5cc8ff', [5, -9], [9, -3], [3, -3]); F('#6fd8ff', [-9, -3], [-3, -3], [0, 10]); F('#1f7fd8', [9, -3], [3, -3], [0, 10]); x.lineWidth = 1.8; x.beginPath(); P.forEach(([a, b], i) => i ? x.lineTo(cx + a, 27 + b) : x.moveTo(cx + a, 27 + b)); x.closePath(); x.stroke(); x.fillStyle = '#fff'; dot(cx - 3, 22, 1.5); } x.lineWidth = 3.5; smile(); break;
    case 'flame': for (const cx of [20, 44]) for (const [c, k] of [['#e8321a', 1], ['#ff9a2a', 0.7], ['#fff08a', 0.38]]) { x.fillStyle = c; x.save(); x.translate(cx, 34); x.scale(k, k); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-11, 0, -11, -9, -6, -14); x.quadraticCurveTo(-5, -10, -3, -10); x.quadraticCurveTo(-3, -18, 3, -23); x.quadraticCurveTo(2, -15, 6, -12); x.bezierCurveTo(11, -7, 9, 0, 0, 0); x.fill(); x.restore(); } x.lineWidth = 4.4; line(10, 6, 26, 15); line(54, 6, 38, 15); x.lineWidth = 3.8; line(25, 47, 39, 47); break;   /* 사용자 2026-12-26: 웃는 입이 안 어울림 → 찌푸린 눈썹·일자 입 */
    default: eyes(); line(26, 48, 38, 48);
  }
  // 여자 체형(꾸미기 문자열 10번째 칸 'f'): 속눈썹과 옅은 입술. 수염 얼굴과 눈을 가린 쪽은 빼요.
  if (fem && !['beard', 'elder', 'goatee', 'mustache'].includes(id)) { x.strokeStyle = INK; x.lineWidth = 2; if (id !== 'ice' && id !== 'thunder' && id !== 'flame') { line(16.5, 24.5, 13, 21); line(19, 23, 17.5, 19.5); if (id !== 'wrap' && id !== 'patch') { line(47.5, 24.5, 51, 21); line(45, 23, 46.5, 19.5); } } x.fillStyle = 'rgba(196,84,84,.5)'; x.beginPath(); x.ellipse(32, 49.5, 4.2, 1.7, 0, 0, 6.283); x.fill(); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); FACES.set(key, m); return m;
}
const COVX = new Set();
function dressFigure(f, skin) {
  const [hat, body, back, fx, face, hair, hcl, pet, aura, gen] = String(skin || '').split(','), H = f.head, T = f.torso;
  { const fm = new THREE.Mesh(faceGeo, faceMat(SHOP.face[face] ? face : '', gen === 'f')); fm.position.set(0, 0.17, 0.1715); H.add(fm); }
  f.fx = SHOP.fx[fx] ? fx : ''; f.jet = back === 'jet' || back === 'rocket'; f.props = null; f.fxT = 0; f.spin = null; f.twk = null; f.anim = null; f.emb = back === 'phx'; f.pet = SHOP.pet[pet] ? makePet(f, pet) : null; f.aura = null; if (SHOP.aura[aura]) makeAura(f, aura); f.legK = body === 'hanbok' || body === 'gown' || body === 'robe' ? 0.3 : 1;
  // 머리 모양: 둥근 덩어리로 윗머리(정수리)·앞머리·옆머리·뒷머리를 만들어요. 색은 7번째 칸(무료)
  const cov = ['cap', 'beanie', 'hard', 'shark', 'tophat', 'prop', 'crown', 'straw', 'beret', 'santa', 'pirate', 'wizard', 'dino', 'icec', 'flamec'].includes(hat) || COVX.has(hat);   // COVX: 거인의 습격 전용 모자(wardrobe.js)
  const hasHair = !!SHOP.hair[hair], sg = softGeo; let c = hair === 'rainb' ? 0xff5f8f : hair === 'flame' ? 0xe8421a : hair === 'frost' ? 0xd8ecf8 : hair === 'galaxy' ? GALM : hairColor(hair, hcl);
  // 거인의 습격: 머리 모양을 가닥 단위로 다시 만들었어요(재난 쪽 figure 와 다른 부분). 가닥마다 밝기를 조금씩 달리해 결이 보이고, 끝나면 재질별로 합쳐요.
  const HG = new THREE.Group(); H.add(HG);
  const TN = [0, -0.15, 0.13, -0.07], tone = i => typeof c === 'number' ? shadeHex(c, TN[((i % 4) + 4) % 4]) : c, TOP = 0.35;
  const hp = (sx, sy, sz, x, y, z, rx, ry, rz, g) => bx(HG, c, sx, sy, sz, x, y, z, rx, ry, rz, g || sg(0.32));
  const st = (i, sx, sy, sz, x, y, z, rx, ry, rz, g) => bx(HG, tone(i), sx, sy, sz, x, y, z, rx, ry, rz, g || sg(0.42, 0.45));
  // 정수리: 둥근 두 겹 + 앞뒤로 흐르는 결
  const dome = flat => {
    if (cov) { hp(0.41, 0.13, 0.41, 0, 0.29, -0.005); return; }
    hp(0.43, 0.15, 0.43, 0, 0.3, -0.01, 0, 0, 0, sg(0.3)); hp(0.4, 0.1, 0.41, 0, 0.375, -0.015, 0, 0, 0, sg(0.45));
    if (!flat) for (let i = 0; i < 6; i++) { const u = (i - 2.5) / 2.5; st(i, 0.09, 0.05, 0.385, u * 0.15, 0.402 - u * u * 0.035, -0.015, 0, 0, -u * 0.35, sg(0.45)); }
  };
  // 앞머리: 일곱 가닥
  const fringe = kind => {
    hp(0.38, 0.045, 0.05, 0, TOP - 0.012, 0.176, 0, 0, 0, sg(0.4));
    for (let i = 0; i < 7; i++) { const u = (i - 3) / 3; let len = 0.1, rz = 0;
      if (kind === 'blunt') len = 0.112 + (i % 2) * 0.006;
      else if (kind === 'short') { len = 0.06 + (i % 2) * 0.022; rz = -u * 0.18; }
      else if (kind === 'part') { const d = u - 0.25; len = 0.065 + Math.abs(d) * 0.085; rz = (d > 0 ? -1 : 1) * 0.5; }
      else if (kind === 'messy') { len = 0.085 + ((i * 5) % 3) * 0.032; rz = ((i * 7) % 5 - 2) * 0.15; }
      else { const s = kind === 'sweptR' ? -1 : 1; len = 0.075 + (s * u + 1) * 0.042; rz = s * 0.5; }
      st(i, 0.078, len, 0.055, u * 0.158, TOP + 0.012 - len / 2, 0.183, 0, 0, rz, sg(0.42, 0.55)); }
  };
  // 뒷머리: 세로 가닥을 나란히(yb 까지 내려옴)
  const rear = (yb, o = {}) => { const n = o.n || 7, w = o.w || 0.42;
    hp(w - 0.05, TOP - yb - 0.04, 0.1, 0, (TOP + yb + 0.04) / 2, -0.15, 0, 0, 0, sg(0.3));
    for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) / ((n - 1) / 2), len = TOP - yb + (i % 2 ? 0.022 : 0) - u * u * (o.round || 0); st(i + 1, w / n + 0.028, len, 0.09, u * (w / 2 - 0.035), TOP - len / 2, -0.186 - (i % 2) * 0.012 + u * u * 0.035, 0, 0, u * (o.flare || 0), sg(0.42, o.tip == null ? 0.4 : o.tip)); } };
  // 옆머리: 한쪽에 세 가닥(front: 맨 앞 가닥을 그만큼 짧게)
  const side = (yb, o = {}) => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const len = Math.max(0.05, TOP - yb - (i === 0 ? (o.front || 0) : 0) + (i % 2 ? 0.016 : 0)); st(i + (s > 0 ? 2 : 0), 0.07, len, 0.118, s * 0.2, TOP - len / 2, 0.1 - i * 0.108, 0, 0, s * (o.flare || 0), sg(0.42, o.tip == null ? 0.4 : o.tip)); } };
  const locks = yb => { for (const s of [-1, 1]) for (let i = 0; i < 2; i++) st(i + 1, 0.07 - i * 0.008, 0.24 - yb, 0.07, s * (0.17 + i * 0.06), (0.24 + yb) / 2, 0.128 - i * 0.02, -0.26, 0, s * 0.03, sg(0.42, 0.4)); };
  // 묶은 머리·땋은 머리: 마디를 이어 붙임(br: 땋은 결)
  const tail = (x, y, z, n, r, dx, dy, dz, br) => { for (let i = 0; i < n; i++) { const k = 1 - i / n * (br ? 0.3 : 0.6); st(i, r * k, r * 1.3, r * k * 0.9, x + dx * i + (br ? (i % 2 ? 0.014 : -0.014) : 0), y + dy * i, z + dz * i, 0, 0, (i % 2 ? 1 : -1) * (br ? 0.4 : 0.14), sg(0.45, i === n - 1 && !br ? 0.6 : 0)); } };
  const bunAt = (x, y, z, r) => { hp(r, r, r, x, y, z, 0, 0, 0, ballGeo); for (let i = 0; i < 5; i++) { const a = i * 1.257; st(i, r * 0.5, r * 0.5, r * 0.5, x + Math.cos(a) * r * 0.62, y + Math.sin(a * 2) * r * 0.2, z + Math.sin(a) * r * 0.62, 0, 0, 0, ballGeo); } };
  const wavy = (s, y0, n, x0, z0, dz) => { for (let i = 0; i < n; i++) st(i, 0.13 - i * 0.006, 0.16, 0.1, x0 + s * (i % 2 ? 0.022 : 0), y0 - i * 0.085, z0 + i * dz, 0, 0, (i % 2 ? -1 : 1) * 0.2, sg(0.42)); };
  const tips = (yb, n) => { for (let i = 0; i < n; i++) st(i, 0.44 / n + 0.04, 0.12, 0.13, -0.22 + 0.44 / n * (i + 0.5), yb + (i % 2 ? 0.015 : -0.005), -0.155, 0, 0, (i % 2 ? 0.2 : -0.2), sg(0.45, 0.3)); };
  const tie = (x, y, z, col) => bx(HG, col || 0x6a4a2a, 0.07, 0.07, 0.07, x, y, z, 0, 0, 0, sg(0.4));
  // 짧고 단정한 머리(사용자 2026-12-26: 다들 더벅머리 같다): 옆·뒤는 머리에 딱 붙는 얇은 판, 이마를 드러내고 위쪽만 모양을 냄
  const fade = (sy = 0.15, by = 0.2) => { hp(0.4, 0.07, 0.4, 0, 0.325, -0.005, 0, 0, 0, sg(0.3)); bx(HG, tone(1), 0.37, by, 0.03, 0, 0.355 - by / 2, -0.186, 0, 0, 0, sg(0.3)); for (const s of [-1, 1]) bx(HG, tone(1), 0.03, sy, 0.3, s * 0.186, 0.355 - sy / 2, -0.03, 0, 0, 0, sg(0.3)); };
  const topRows = (y, h, rx) => { for (let i = 0; i < 6; i++) { const u = (i - 2.5) / 2.5; st(i, 0.078, h, 0.39, u * 0.155, y - u * u * 0.028, -0.012, rx || 0, 0, -u * 0.32, sg(0.45)); } };
  if (hasHair) switch (hair) {
    case 'crop': fade(0.13, 0.18); if (cov) break; hp(0.385, 0.06, 0.385, 0, 0.372, -0.008, 0, 0, 0, sg(0.4)); topRows(0.398, 0.035); st(1, 0.34, 0.05, 0.045, 0, 0.385, 0.17, -0.25, 0, 0, sg(0.45)); break;
    case 'neat': fade(0.15, 0.2); if (cov) break; hp(0.39, 0.07, 0.39, 0, 0.375, -0.008, 0, 0, 0, sg(0.4)); topRows(0.405, 0.045); for (let i = 0; i < 7; i++) { const u = (i - 3) / 3; st(i, 0.064, 0.05 - Math.abs(u) * 0.012, 0.05, u * 0.15, TOP - 0.012, 0.182, 0, 0, 0, sg(0.42, 0.4)); } break;
    case 'sidep': fade(0.15, 0.2); if (cov) break; hp(0.395, 0.075, 0.395, 0, 0.375, -0.008, 0, 0, 0, sg(0.4)); for (let i = 0; i < 6; i++) st(i, 0.31, 0.05, 0.078, 0.035, 0.412 - Math.abs(i - 2.5) * 0.008, 0.155 - i * 0.066, 0, 0, -0.13, sg(0.45)); st(2, 0.07, 0.04, 0.36, -0.165, 0.385, -0.01, 0, 0, 0.5, sg(0.45)); bx(HG, shadeHex(typeof c === 'number' ? c : 0x3b2a20, -0.3), 0.014, 0.02, 0.33, -0.125, 0.418, 0); st(1, 0.27, 0.07, 0.06, 0.05, 0.385, 0.178, -0.15, 0, -0.2, sg(0.45, 0.3)); break;
    case 'slick': fade(0.17, 0.24); if (cov) break; hp(0.39, 0.07, 0.39, 0, 0.375, -0.008, 0, 0, 0, sg(0.4)); topRows(0.412, 0.05, 0.1); hp(0.35, 0.07, 0.08, 0, 0.405, 0.15, -0.2, 0, 0, sg(0.45)); st(2, 0.32, 0.09, 0.06, 0, 0.3, -0.2, 0.2, 0, 0, sg(0.45)); break;
    case 'quiff': fade(0.14, 0.2); if (cov) break; hp(0.39, 0.07, 0.39, 0, 0.375, -0.008, 0, 0, 0, sg(0.4)); topRows(0.4, 0.04); for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const u = (i - 1.5) / 1.5; st(i + r, 0.088, 0.14 - r * 0.035, 0.1, u * 0.12, 0.44 - r * 0.02 - u * u * 0.02, 0.135 - r * 0.085, -0.4 + r * 0.1, 0, -u * 0.25, sg(0.4, 0.35)); } break;
    case 'under': fade(0.08, 0.11); if (cov) break; hp(0.42, 0.085, 0.42, 0, 0.385, -0.008, 0, 0, 0, sg(0.42)); topRows(0.42, 0.05); for (let i = 0; i < 6; i++) { const u = (i - 2.5) / 2.5; st(i, 0.075, 0.07 + (u + 1) * 0.02, 0.055, u * 0.155, TOP + 0.03 - (u + 1) * 0.01, 0.2, 0, 0, 0.35, sg(0.42, 0.5)); } break;
    case 'short': dome(); fringe('short'); rear(0.15); side(0.2); break;
    case 'part': dome(); fringe('part'); rear(0.13); side(0.17); if (!cov) bx(HG, tone(1), 0.014, 0.02, 0.3, 0.04, 0.428, 0.02); break;
    case 'shaggy': dome(); fringe('messy'); rear(0.04, { flare: 0.3, tip: 0.7 }); side(0.09, { flare: 0.18, tip: 0.7 }); if (!cov) for (const [x, z, rz] of [[-0.1, 0.05, 0.5], [0.12, -0.04, -0.6], [0.02, -0.12, 0.2]]) st(2, 0.06, 0.09, 0.06, x, 0.45, z, Math.PI, 0, rz, sg(0.3, 0.8)); break;
    case 'spiky': dome(1); fringe('short'); rear(0.15); side(0.2); if (!cov) for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - (r % 2); i++) { const x = (i - (3 - (r % 2)) / 2) * 0.105; st(i + r, 0.1, 0.17 + (r === 1 ? 0.03 : 0), 0.1, x, 0.455, 0.11 - r * 0.115, Math.PI + 0.35 - r * 0.32, 0, -x * 2.2, sg(0.2, 0.85)); } break;
    case 'mohawk': bx(HG, tone(1), 0.375, 0.05, 0.375, 0, 0.335, 0, 0, 0, 0, sg(0.3)); for (const sd of [-1, 1]) bx(HG, tone(1), 0.02, 0.14, 0.3, sd * 0.185, 0.27, -0.03, 0, 0, 0, sg(0.3)); bx(HG, tone(1), 0.36, 0.16, 0.02, 0, 0.27, -0.185, 0, 0, 0, sg(0.3)); if (!cov) for (let i = 0; i < 9; i++) st(i, 0.1, 0.27 - Math.abs(i - 3.5) * 0.022, 0.1, 0, 0.46, 0.17 - i * 0.045, Math.PI + 0.45 - i * 0.11, 0, 0, sg(0.25, 0.8)); else rear(0.2, { w: 0.2, n: 3 }); break;
    case 'pixie': dome(); fringe('sweptR'); rear(0.12, { tip: 0.65 }); side(0.13, { tip: 0.65, front: -0.03 }); break;
    case 'bob': dome(); fringe('blunt'); rear(0.02, { tip: 0, w: 0.45 }); side(0.03, { tip: 0 }); hp(0.44, 0.07, 0.11, 0, 0.045, -0.165, 0.25, 0, 0, sg(0.45)); for (const s of [-1, 1]) hp(0.08, 0.07, 0.3, s * 0.185, 0.05, -0.02, 0, 0, s * 0.25, sg(0.45)); break;
    case 'hime': dome(); fringe('blunt'); rear(-0.4, { tip: 0.08, w: 0.44 }); side(0.0, { tip: 0.05, front: 0.07 }); for (const s of [-1, 1]) st(3, 0.075, 0.3, 0.09, s * 0.205, 0.19, 0.125, 0, 0, 0, sg(0.3)); break;
    case 'long': dome(); fringe('swept'); rear(-0.36, { tip: 0.5, w: 0.44 }); side(0.0, { tip: 0.2 }); locks(-0.22); break;
    case 'wave': dome(); fringe('sweptR'); rear(-0.22, { tip: 0.2, w: 0.45 }); tips(-0.3, 5); side(0.02, { tip: 0.2 }); for (const s of [-1, 1]) { wavy(s, 0.17, 2, s * 0.215, 0.08, 0.02); wavy(s, -0.03, 2, s * 0.18, 0.18, 0); wavy(s, 0.12, 5, s * 0.24, -0.12, -0.008); } break;
    case 'pink': dome(); fringe('swept'); rear(-0.46, { tip: 0.2, w: 0.47 }); tips(-0.54, 6); side(0.0, { tip: 0.2 }); for (const s of [-1, 1]) { wavy(s, 0.17, 2, s * 0.215, 0.08, 0.02); wavy(s, -0.03, 4, s * 0.18, 0.18, 0); wavy(s, 0.12, 8, s * 0.25, -0.13, -0.01); } for (const [x, y] of [[0.15, 0.34], [0.19, 0.29]]) bx(HG, 0xfff3b0, 0.05, 0.05, 0.05, x, y, 0.13, 0, 0, Math.PI / 4); break;
    case 'half': dome(); fringe('swept'); rear(-0.3, { tip: 0.45, w: 0.44 }); side(0.02, { tip: 0.2 }); locks(-0.14); bunAt(0, 0.33, -0.24, 0.075); bx(HG, 0x6a4a2a, 0.2, 0.09, 0.05, 0, 0.26, -0.235, 0, 0, 0, sg(0.4)); bx(HG, 0xe84a80, 0.06, 0.06, 0.06, 0, 0.26, -0.245); break;
    case 'curl': dome(1); for (let i = 0; i < 26; i++) { const a = i * 2.4, v = 0.12 + (i / 26) * 1.5, r = 0.085 + (i % 3) * 0.012, R = 0.215, y = 0.22 + Math.cos(v) * R * 1.05, x = Math.sin(v) * Math.cos(a) * R, z = Math.sin(v) * Math.sin(a) * R - 0.02; if (z > 0.1 && y < 0.3) continue; if (!cov || y < 0.31) st(i, r, r, r, x, y, z, 0, 0, 0, ballGeo); } for (let i = 0; i < 5; i++) st(i, 0.06, 0.06, 0.05, -0.14 + i * 0.07, 0.31 - (i % 2) * 0.012, 0.185, 0, 0, 0, ballGeo); break;
    case 'pony': dome(); fringe('short'); rear(0.14); side(0.2); tie(0, 0.29, -0.235); tail(0, 0.25, -0.27, 7, 0.15, 0, -0.072, -0.012); break;
    case 'side': dome(); fringe('swept'); rear(0.13); side(0.17); tie(0.225, 0.22, -0.02); tail(0.25, 0.17, 0.0, 7, 0.14, 0.004, -0.07, 0.022); break;
    case 'twin': dome(); fringe('blunt'); rear(0.12); side(0.2); for (const s of [-1, 1]) { tie(s * 0.225, 0.27, -0.05); tail(s * 0.26, 0.22, -0.06, 7, 0.145, s * 0.012, -0.07, 0); } break;
    case 'twinb': dome(); fringe('blunt'); rear(0.12); side(0.2); for (const s of [-1, 1]) { tie(s * 0.21, 0.2, 0.0); tail(s * 0.215, 0.14, 0.03, 7, 0.115, s * 0.003, -0.066, 0.024, 1); tie(s * 0.235, -0.33, 0.2); } break;
    case 'bun': dome(); fringe('blunt'); rear(0.13); side(0.16); if (!cov) for (const sx of [-1, 1]) { bunAt(sx * 0.15, 0.45, -0.04, 0.085); tie(sx * 0.15, 0.4, -0.04); } break;
    case 'topbun': dome(); fringe('short'); rear(0.14, { w: 0.41 }); side(0.18); if (!cov) { bunAt(0, 0.485, -0.05, 0.1); bx(HG, 0x6a4a2a, 0.13, 0.03, 0.13, 0, 0.425, -0.05, 0, 0, 0, sg(0.45)); } break;
    case 'rainb': { dome(1); fringe('swept'); const RC = [0xff5a5a, 0xff9f43, 0xffd23c, 0x6fdc7a, 0x4fb3ff, 0x9b6bd6]; rear(-0.1, { w: 0.42 });
      for (let i = 0; i < 6; i++) { c = RC[i]; const x = -0.19 + i * 0.076, e = Math.abs(i - 2.5) * 0.03; for (let j = 0; j < 4; j++) hp(0.1, 0.24, 0.11, x + (j % 2 ? 0.014 : -0.014), 0.2 - j * 0.17 + (j === 3 ? e : 0), -0.2 - j * 0.012, 0, 0, j % 2 ? 0.12 : -0.12, sg(0.42, j === 3 ? 0.55 : 0)); }
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { c = RC[s < 0 ? i : 5 - i]; hp(0.115 - i * 0.008, 0.15, 0.1, s * (0.215 - i * 0.004 + (i % 2 ? 0.02 : 0)), 0.2 - i * 0.095, 0.06 + i * 0.022, 0, 0, (i % 2 ? -1 : 1) * 0.2, sg(0.42)); } break; }
    case 'flame': { dome(1); fringe('messy'); rear(0.05, { tip: 0.7, flare: 0.2 }); side(0.1, { tip: 0.7 }); const FL = [];
      // [x, y, z, 크기, 앞뒤 기울기, 좌우 기울기]
      const P = cov ? [[-0.15, 0.2, -0.2, 0.8, -1.2, 0.3], [0, 0.22, -0.22, 1, -1.2, 0], [0.15, 0.2, -0.2, 0.8, -1.2, -0.3]] : [[0, 0.4, 0.08, 0.95, 0.1, 0], [-0.12, 0.38, 0.03, 0.8, 0, 0.35], [0.12, 0.38, 0.03, 0.8, 0, -0.35], [0, 0.42, -0.06, 1.25, -0.2, 0], [-0.13, 0.35, -0.12, 0.95, -0.5, 0.45], [0.13, 0.35, -0.12, 0.95, -0.5, -0.45], [0, 0.32, -0.18, 1.1, -0.8, 0]];
      P.forEach(([x, y, z, k, rx, rz], i) => { const G = new THREE.Group(); G.position.set(x, y, z); G.rotation.set(rx, 0, rz); H.add(G); FL.push([G, k, i * 1.9]); flameAt(G); });
      addAnim(f, t => { for (const [G, k, p] of FL) { G.scale.set(k, k * (1 + 0.16 * Math.sin(t * 9 + p) + 0.08 * Math.sin(t * 17 + p * 2)), k); } }); break; }
    case 'galaxy': dome(1); fringe('swept'); rear(-0.42, { tip: 0.2, w: 0.46 }); tips(-0.5, 6); side(0.0, { tip: 0.2 }); for (const s of [-1, 1]) { wavy(s, 0.17, 2, s * 0.215, 0.08, 0.02); wavy(s, -0.03, 4, s * 0.18, 0.18, 0); wavy(s, 0.12, 7, s * 0.25, -0.13, -0.01); }
      addTwinks(f, H, [[0.2, 0.36, 0.14], [-0.22, 0.2, 0.14], [0.1, 0.05, -0.26], [-0.14, -0.2, -0.27], [0.24, -0.22, 0.18], [-0.08, 0.38, -0.2]], TWK, 0.8); break;
    case 'buzz': if (cov) break; hp(0.405, 0.09, 0.405, 0, 0.318, -0.005, 0, 0, 0, sg(0.3)); hp(0.37, 0.19, 0.03, 0, 0.26, -0.186, 0, 0, 0, sg(0.3)); for (const s of [-1, 1]) hp(0.03, 0.13, 0.3, s * 0.186, 0.29, -0.03, 0, 0, 0, sg(0.3)); for (let i = 0; i < 5; i++) st(i, 0.07, 0.02, 0.36, (i - 2) * 0.075, 0.366, -0.01, 0, 0, 0, sg(0.4)); break;
    case 'bowl': dome(); fringe('blunt'); rear(0.13, { tip: 0, w: 0.45 }); side(0.13, { tip: 0 }); hp(0.45, 0.07, 0.11, 0, 0.15, -0.165, 0.2, 0, 0, sg(0.45)); for (const s of [-1, 1]) hp(0.085, 0.07, 0.3, s * 0.188, 0.15, -0.02, 0, 0, -s * 0.15, sg(0.45)); break;
    case 'tonsure': rear(0.12, { w: 0.42 }); side(0.15); hp(0.38, 0.045, 0.05, 0, 0.32, 0.178, 0, 0, 0, sg(0.4)); if (cov) hp(0.41, 0.1, 0.41, 0, 0.29, -0.005); break;
    case 'topknot': dome(); fringe('short'); rear(0.15); side(0.2); if (!cov) { bunAt(0, 0.45, -0.1, 0.08); tie(0, 0.4, -0.1); } break;
    case 'crownb': dome(); fringe('swept'); rear(0.13); side(0.17); if (!cov) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; st(i, 0.085, 0.075, 0.085, Math.sin(a) * 0.185, 0.4, Math.cos(a) * 0.185 - 0.012, 0, a, i % 2 ? 0.4 : -0.4, sg(0.45)); } break;
    case 'warrior': dome(); fringe('messy'); rear(-0.2, { tip: 0.55, flare: 0.12, w: 0.44 }); side(0.02, { tip: 0.4 }); for (const s of [-1, 1]) { tail(s * 0.218, 0.16, 0.13, 6, 0.075, s * 0.002, -0.062, 0.006, 1); tie(s * 0.224, -0.2, 0.166); } break;
    case 'frost': dome(1); fringe('messy'); rear(-0.22, { tip: 0.8, flare: 0.16, w: 0.44 }); side(0.02, { tip: 0.8, flare: 0.1 }); if (!cov) for (const [x, z, rx, rz, h] of [[0, 0.02, 0, 0, 0.2], [-0.11, -0.02, 0, 0.45, 0.15], [0.11, -0.02, 0, -0.45, 0.15], [0, -0.12, -0.5, 0, 0.16], [-0.07, 0.1, 0.35, 0.3, 0.11], [0.07, 0.1, 0.35, -0.3, 0.11]]) bx(HG, 0xf4fbff, 0.075, h, 0.075, x, 0.42 + h * 0.3, z, rx, 0, rz, coneGeo); break;
    case 'braid': dome(); fringe('swept'); rear(0.12); side(0.18); tail(0, 0.1, -0.245, 7, 0.12, 0, -0.07, 0, 1); tie(0, -0.37, -0.245); break;
  }
  bakeHair(HG);
  // 모자는 한 묶음(HT): 머리숱이 있으면 조금 크게·위로 올려 머리카락을 덮어요
  const HT = new THREE.Group(); H.add(HT); f.HT = HT; if (hasHair && hair !== 'mohawk') { HT.scale.set(1.17, 1, 1.17); HT.position.y = cov ? 0 : 0.035; }
  switch (hat) {
    case 'band': bx(HT, 0xff6a5e, 0.37, 0.07, 0.37, 0, 0.27, 0); break;
    case 'cap': bx(HT, 0xd23a2e, 0.38, 0.1, 0.38, 0, 0.39, 0); bx(HT, 0xd23a2e, 0.3, 0.04, 0.2, 0, 0.36, 0.27); break;
    case 'beanie': bx(HT, 0x4a7bd0, 0.37, 0.15, 0.37, 0, 0.41, 0); bx(HT, 0xf2f2ea, 0.39, 0.06, 0.39, 0, 0.34, 0); bx(HT, 0xf2f2ea, 0.1, 0.1, 0.1, 0, 0.53, 0); break;
    case 'hard': bx(HT, 0xffc93c, 0.4, 0.14, 0.4, 0, 0.41, 0); bx(HT, 0xffc93c, 0.46, 0.04, 0.5, 0, 0.345, 0.03); bx(HT, 0xe0a800, 0.08, 0.05, 0.36, 0, 0.49, 0); break;
    case 'shark': bx(HT, 0x6f8799, 0.36, 0.06, 0.36, 0, 0.37, 0); bx(HT, 0x6f8799, 0.06, 0.28, 0.2, 0, 0.5, -0.02, -0.45); break;
    case 'tophat': bx(HT, 0x22262e, 0.5, 0.03, 0.5, 0, 0.355, 0); bx(HT, 0x22262e, 0.3, 0.3, 0.3, 0, 0.52, 0); bx(HT, 0xd23a2e, 0.31, 0.06, 0.31, 0, 0.4, 0); break;
    case 'prop': { bx(HT, 0x3fa7ff, 0.38, 0.1, 0.38, 0, 0.39, 0); bx(HT, 0xd23a2e, 0.3, 0.04, 0.2, 0, 0.36, 0.27); bx(HT, 0xf2f2ea, 0.04, 0.1, 0.04, 0, 0.49, 0); const s = new THREE.Group(); s.position.y = 0.55; bx(s, 0xffc93c, 0.52, 0.02, 0.08, 0, 0, 0); HT.add(s); f.spin = s; break; }
    case 'crown': bx(HT, GOLD, 0.38, 0.09, 0.38, 0, 0.385, 0); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]]) bx(HT, GOLD, 0.07, 0.1, 0.07, x * 0.155, 0.47, z * 0.155); bx(HT, 0xd23a2e, 0.07, 0.06, 0.02, 0, 0.385, 0.195); break;
    case 'ribbon': bx(HT, 0xff6a9a, 0.2, 0.14, 0.06, -0.11, 0.42, 0.02, 0, 0, 0.35); bx(HT, 0xff6a9a, 0.2, 0.14, 0.06, 0.11, 0.42, 0.02, 0, 0, -0.35); bx(HT, 0xe84a80, 0.08, 0.09, 0.08, 0, 0.4, 0.02); break;
    case 'flower': for (const [x, y] of [[0.07, 0], [-0.07, 0], [0, 0.07], [0, -0.07]]) bx(HT, 0xff9ec4, 0.07, 0.07, 0.03, 0.12 + x, 0.3 + y, 0.18); bx(HT, 0xffd23c, 0.06, 0.06, 0.04, 0.12, 0.3, 0.185); break;
    case 'straw': bx(HT, 0xe6c88a, 0.62, 0.03, 0.62, 0, 0.355, 0); bx(HT, 0xe6c88a, 0.36, 0.12, 0.36, 0, 0.42, 0); bx(HT, 0xd23a2e, 0.37, 0.04, 0.37, 0, 0.385, 0); break;
    case 'catear': for (const sx of [-1, 1]) { bx(HT, 0x3a3f4d, 0.11, 0.11, 0.05, sx * 0.11, 0.37, 0, 0, 0, Math.PI / 4); bx(HT, 0xff9ec4, 0.06, 0.06, 0.055, sx * 0.11, 0.365, 0, 0, 0, Math.PI / 4); } bx(HT, 0x3a3f4d, 0.36, 0.03, 0.04, 0, 0.345, 0); break;
    case 'bunny': for (const sx of [-1, 1]) { bx(HT, 0xf7f7f2, 0.08, 0.3, 0.05, sx * 0.09, 0.5, 0, 0, 0, -sx * 0.14); bx(HT, 0xff9ec4, 0.04, 0.22, 0.055, sx * 0.09, 0.5, 0, 0, 0, -sx * 0.14); } bx(HT, 0xf7f7f2, 0.36, 0.03, 0.04, 0, 0.345, 0); break;
    case 'tiara': bx(HT, 0xdfe6ee, 0.37, 0.035, 0.37, 0, 0.345, 0); bx(HT, 0xdfe6ee, 0.2, 0.07, 0.03, 0, 0.39, 0.17); bx(HT, 0xdfe6ee, 0.08, 0.07, 0.03, 0, 0.45, 0.17); bx(HT, 0xff6a9a, 0.045, 0.045, 0.035, 0, 0.4, 0.175); for (const sx of [-1, 1]) bx(HT, 0x8fd0ff, 0.035, 0.035, 0.035, sx * 0.07, 0.385, 0.175); break;
    case 'beret': bx(HT, 0xd23a2e, 0.42, 0.08, 0.41, -0.03, 0.38, -0.01, 0, 0, 0.14, softGeo(0.45)); bx(HT, 0xd23a2e, 0.03, 0.05, 0.03, -0.02, 0.43, 0); break;
    case 'headph': bx(HT, 0x2b2f3a, 0.38, 0.05, 0.08, 0, 0.38, 0, 0, 0, 0, softGeo(0.4)); for (const sx of [-1, 1]) { bx(HT, 0x2b2f3a, 0.04, 0.16, 0.07, sx * 0.205, 0.29, 0); bx(HT, 0xff6a5e, 0.07, 0.15, 0.15, sx * 0.22, 0.17, 0, 0, 0, 0, softGeo(0.45)); bx(HT, 0x2b2f3a, 0.02, 0.1, 0.1, sx * 0.258, 0.17, 0); } break;
    case 'goggle': bx(HT, 0x2b2f3a, 0.39, 0.045, 0.39, 0, 0.3, 0); for (const sx of [-1, 1]) { bx(HT, 0xffc93c, 0.13, 0.1, 0.05, sx * 0.075, 0.31, 0.19, 0, 0, 0, softGeo(0.4)); bx(HT, matOf(0x8fe0ff, true), 0.09, 0.065, 0.02, sx * 0.075, 0.31, 0.213); } break;
    case 'wreath': bx(HT, 0x5f9e4f, 0.4, 0.035, 0.4, 0, 0.34, 0); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, x = Math.sin(a) * 0.2, z = Math.cos(a) * 0.2; bx(HT, [0xff9ec4, 0xffffff, 0xffd23c][i % 3], 0.075, 0.075, 0.075, x, 0.36, z, 0, a, Math.PI / 4); } break;
    case 'santa': bx(HT, 0xd23a2e, 0.38, 0.36, 0.38, 0, 0.53, -0.04, -0.35, 0, 0, coneGeo); bx(HT, 0xf7f7f2, 0.41, 0.07, 0.41, 0, 0.37, 0, 0, 0, 0, softGeo(0.45)); bx(HT, 0xf7f7f2, 0.1, 0.1, 0.1, 0, 0.66, -0.17, 0, 0, 0, ballGeo); break;
    case 'pirate': bx(HT, 0x22262e, 0.52, 0.04, 0.4, 0, 0.36, 0); bx(HT, 0x22262e, 0.38, 0.13, 0.33, 0, 0.44, 0, 0, 0, 0, softGeo(0.3)); for (const sx of [-1, 1]) bx(HT, 0x22262e, 0.2, 0.12, 0.04, sx * 0.18, 0.41, 0.17, 0, -sx * 0.5, -sx * 0.3); bx(HT, 0xffc93c, 0.39, 0.03, 0.34, 0, 0.39, 0); bx(HT, 0xf7f7f2, 0.07, 0.07, 0.02, 0, 0.45, 0.17, 0, 0, Math.PI / 4); break;
    case 'wizard': bx(HT, 0x3b3f9a, 0.56, 0.03, 0.56, 0, 0.36, 0); bx(HT, 0x3b3f9a, 0.36, 0.5, 0.36, 0, 0.62, -0.03, -0.18, 0, 0, coneGeo); bx(HT, 0xffc93c, 0.37, 0.05, 0.37, 0, 0.4, 0); for (const [x, y, z] of [[0.08, 0.55, 0.13], [-0.06, 0.7, 0.06], [0.1, 0.48, -0.15]]) bx(HT, 0xffe27a, 0.05, 0.05, 0.02, x, y, z, 0, 0, Math.PI / 4); break;
    case 'dino': bx(HT, 0x5fae5a, 0.44, 0.2, 0.44, 0, 0.36, -0.01, 0, 0, 0, softGeo(0.35)); bx(HT, 0x5fae5a, 0.44, 0.26, 0.08, 0, 0.22, -0.2, 0, 0, 0, softGeo(0.4)); for (let i = 0; i < 4; i++) bx(HT, 0xffc93c, 0.03, 0.09, 0.1, 0, 0.48 - i * 0.04, 0.1 - i * 0.11, 0, 0, 0); for (const sx of [-1, 1]) { bx(HT, 0xffffff, 0.06, 0.03, 0.02, sx * 0.1, 0.33, 0.205, 0, 0, 0); bx(HT, 0xf7f7f2, 0.03, 0.04, 0.02, sx * 0.06, 0.255, 0.215); } break;
    case 'halo': bx(HT, matOf(0xfff2a0, true), 0.19, 0.19, 0.19, 0, 0.54, 0, 0, 0, 0, haloGeo); break;
    case 'antenna': bx(HT, 0x3f8a3a, 0.37, 0.05, 0.37, 0, 0.33, 0); for (const sx of [-1, 1]) { bx(HT, 0x3f8a3a, 0.025, 0.24, 0.025, sx * 0.1, 0.46, 0, 0, 0, -sx * 0.35); bx(HT, matOf(0x9bff6a, true), 0.06, 0.06, 0.06, sx * 0.145, 0.58, 0, 0, 0, 0, ballGeo); } break;
    case 'lamp': bx(HT, 0x2b2f3a, 0.37, 0.06, 0.37, 0, 0.29, 0); bx(HT, 0x2b2f3a, 0.06, 0.04, 0.37, 0, 0.36, 0); bx(HT, 0xd9562b, 0.13, 0.1, 0.07, 0, 0.3, 0.2, 0, 0, 0, softGeo(0.3)); bx(HT, matOf(0xfff6c0, true), 0.08, 0.06, 0.02, 0, 0.3, 0.237); break;
    case 'planet': bx(HT, 0x3b3f9a, 0.37, 0.045, 0.37, 0, 0.33, 0); bx(HT, 0x3b3f9a, 0.02, 0.09, 0.02, 0, 0.39, 0.05); bx(HT, 0xff9f43, 0.1, 0.1, 0.1, 0, 0.5, 0.05, 0, 0, 0, ballGeo); bx(HT, matOf(0xffe27a, true), 0.17, 0.17, 0.17, 0, 0.5, 0.05, 0.4, 0, 0.3, haloGeo); break;
    case 'mhelm': { const g = bx(HT, HELMG, 0.33, 0.33, 0.33, 0, 0.18, 0, 0, 0, 0, ballGeo); g.castShadow = false; g.renderOrder = 3; bx(HT, 0xeceef2, 0.25, 0.25, 0.25, 0, 0.0, 0, 0, 0, 0, torusGeo); bx(HT, 0xd9562b, 0.27, 0.06, 0.27, 0, 0.005, 0, 0, 0, 0, torusGeo); bx(HT, 0xeceef2, 0.02, 0.12, 0.02, 0.16, 0.48, -0.08); bx(HT, matOf(0xff4a3a, true), 0.04, 0.04, 0.04, 0.16, 0.55, -0.08, 0, 0, 0, ballGeo); break; }
    case 'ufo': { const u = new THREE.Group(); u.position.y = 0.62; HT.add(u); bx(u, STEEL, 0.44, 0.06, 0.44, 0, 0, 0, 0, 0, 0, cylGeo); bx(u, STEEL, 0.3, 0.05, 0.3, 0, -0.045, 0, 0, 0, 0, cylGeo); const d = bx(u, HELMG, 0.13, 0.11, 0.13, 0, 0.05, 0, 0, 0, 0, ballGeo); d.castShadow = false; bx(u, 0x6fcf5a, 0.06, 0.06, 0.06, 0, 0.05, 0, 0, 0, 0, ballGeo);
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; bx(u, matOf([0xffe14d, 0x5fe6ff, 0xff6a9a][i % 3], true), 0.04, 0.03, 0.04, Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2); } bx(u, matOf(0x9bffd8, true), 0.012, 0.16, 0.012, 0, -0.12, 0); f.spin = u; break; }
  }
  switch (body) {
    case 'stripe': bx(T, 0xf2f2ea, 0.53, 0.09, 0.31, 0, 0.2, 0); bx(T, 0xf2f2ea, 0.53, 0.09, 0.31, 0, 0.42, 0); break;
    case 'fire': bx(T, 0xffc93c, 0.53, 0.07, 0.31, 0, 0.16, 0); bx(T, 0xffc93c, 0.53, 0.07, 0.31, 0, 0.4, 0); break;
    case 'rescue': bx(T, 0xf2f2ea, 0.53, 0.09, 0.31, 0, 0.3, 0); break;
    case 'neon': bx(T, 0x9aa3b3, 0.53, 0.06, 0.31, 0, 0.18, 0); bx(T, 0x9aa3b3, 0.53, 0.06, 0.31, 0, 0.4, 0); break;
    case 'suit': bx(T, 0xf2f2ea, 0.14, 0.5, 0.02, 0, 0.35, 0.15); bx(T, 0xd23a2e, 0.05, 0.3, 0.02, 0, 0.4, 0.165); break;
    case 'sailor': bx(T, 0x26365e, 0.53, 0.1, 0.31, 0, 0.57, 0); bx(T, 0xd23a2e, 0.07, 0.16, 0.02, 0, 0.44, 0.16); bx(T, 0x26365e, 0.6, 0.24, 0.4, 0, -0.08, 0); bx(T, 0xf4f6fa, 0.61, 0.03, 0.41, 0, -0.15, 0); break;
    case 'dress': bx(T, 0xff8fb3, 0.6, 0.26, 0.4, 0, -0.09, 0); bx(T, 0xf4f6fa, 0.53, 0.05, 0.31, 0, 0.06, 0); bx(T, 0xf4f6fa, 0.2, 0.06, 0.02, 0, 0.56, 0.155); break;
    case 'ballet': bx(T, 0xffd0e0, 0.86, 0.05, 0.66, 0, 0.03, 0); bx(T, 0xffb7d0, 0.7, 0.05, 0.52, 0, 0.07, 0); break;
    case 'hanbok': bx(T, 0xd23a5e, 0.64, 0.82, 0.46, 0, -0.17, 0); bx(T, 0xf4f6fa, 0.1, 0.24, 0.02, 0.04, 0.46, 0.16, 0, 0, -0.3); bx(T, 0xd23a5e, 0.06, 0.28, 0.025, -0.05, 0.3, 0.235); break;
    case 'gown': bx(T, 0x8fd0ff, 0.66, 0.6, 0.48, 0, -0.27, 0); bx(T, 0xc9e8ff, 0.7, 0.14, 0.52, 0, -0.5, 0); bx(T, 0xf4f6fa, 0.53, 0.05, 0.31, 0, 0.06, 0); bx(T, 0xffd23c, 0.06, 0.06, 0.02, 0, 0.5, 0.155); break;
    case 'gold': {
      for (const sx of [-1, 1]) { bx(T, GOLDL, 0.2, 0.08, 0.36, sx * 0.3, 0.61, 0); }
      bx(T, GOLDL, 0.3, 0.05, 0.33, 0, 0.6, 0); bx(T, 0x8a5c00, 0.55, 0.08, 0.33, 0, 0.08, 0); bx(T, GOLDL, 0.12, 0.1, 0.03, 0, 0.08, 0.165);
      for (const sx of [-1, 1]) bx(T, 0x8a5c00, 0.05, 0.36, 0.02, sx * 0.085, 0.4, 0.157, 0, 0, -sx * 0.5);      // 가슴의 V 무늬
      bx(T, 0x2f7de0, 0.08, 0.08, 0.03, 0, 0.47, 0.168, 0, 0, Math.PI / 4);
      f.twk = [[0.31, 0.66, 0.12], [-0.3, 0.2, 0.17], [0.22, 0.3, -0.18], [-0.27, 0.62, -0.12], [0.2, 0.22, 0.2]].map((q, i) => { const g = new THREE.Group(); g.position.set(q[0], q[1], q[2]); for (const rz of [0, Math.PI / 2]) { const b = new THREE.Mesh(figGeo, TWK); b.scale.set(0.16, 0.025, 0.025); b.rotation.z = rz; g.add(b); } g.userData.ph = i * 1.7; T.add(g); return g; });
      break;
    }
    case 'hoodie': bx(T, 0x6a82b0, 0.42, 0.16, 0.14, 0, 0.56, -0.17, 0, 0, 0, softGeo(0.4)); bx(T, 0x6a82b0, 0.32, 0.12, 0.02, 0, 0.16, 0.155); for (const sx of [-1, 1]) bx(T, 0xf4f6fa, 0.02, 0.14, 0.02, sx * 0.05, 0.5, 0.16); break;
    case 'overall': bx(T, 0x4a6fa5, 0.32, 0.26, 0.02, 0, 0.2, 0.155); bx(T, 0x4a6fa5, 0.53, 0.12, 0.31, 0, 0.06, 0); for (const sx of [-1, 1]) { bx(T, 0x4a6fa5, 0.06, 0.32, 0.02, sx * 0.13, 0.44, 0.155); bx(T, 0x4a6fa5, 0.06, 0.5, 0.02, sx * 0.13, 0.35, -0.155); bx(T, 0xffc93c, 0.04, 0.04, 0.02, sx * 0.13, 0.33, 0.17); } break;
    case 'soccer': bx(T, 0xf4f6fa, 0.2, 0.05, 0.31, 0, 0.6, 0.01); for (const sx of [-1, 1]) bx(T, 0xf4f6fa, 0.04, 0.6, 0.31, sx * 0.25, 0.3, 0); bx(T, 0xf4f6fa, 0.04, 0.16, 0.02, -0.06, 0.38, 0.155); bx(T, 0xf4f6fa, 0.1, 0.16, 0.02, 0.06, 0.38, 0.155); bx(T, 0x2f7de0, 0.04, 0.1, 0.022, 0.06, 0.38, 0.157); break;
    case 'cheer': bx(T, 0xf4f6fa, 0.53, 0.06, 0.31, 0, 0.56, 0); bx(T, 0xf4f6fa, 0.06, 0.2, 0.02, -0.05, 0.42, 0.155, 0, 0, 0.5); bx(T, 0xf4f6fa, 0.06, 0.2, 0.02, 0.05, 0.42, 0.155, 0, 0, -0.5); bx(T, 0xff4d6d, 0.64, 0.2, 0.42, 0, -0.06, 0, 0, 0, 0, softGeo(0.2, -0.3)); bx(T, 0xf4f6fa, 0.65, 0.04, 0.43, 0, -0.12, 0); break;
    case 'ninja': bx(T, 0xd23a2e, 0.54, 0.07, 0.32, 0, 0.1, 0); bx(T, 0xd23a2e, 0.12, 0.2, 0.03, 0.18, -0.03, 0.16, 0, 0, 0.3); bx(T, 0x3a4050, 0.2, 0.36, 0.02, 0, 0.4, 0.155, 0, 0, 0.4); break;
    case 'robe': bx(T, 0x4b3a8c, 0.64, 0.82, 0.46, 0, -0.17, 0, 0, 0, 0, softGeo(0.15, -0.25)); bx(T, 0xffc93c, 0.56, 0.06, 0.33, 0, 0.58, 0); bx(T, 0xffc93c, 0.06, 0.9, 0.02, 0, 0.05, 0.235); for (const [x, y] of [[0.18, 0.3], [-0.2, -0.05], [0.15, -0.35], [-0.12, 0.42]]) bx(T, 0xffe27a, 0.05, 0.05, 0.02, x, y, 0.2 + (y < 0.1 ? 0.04 : -0.04), 0, 0, Math.PI / 4); break;
    case 'rainbow': [0xff5a5a, 0xff9f43, 0xffd23c, 0x6fdc7a, 0x4fb3ff, 0x9b6bd6].forEach((cl, i) => bx(T, cl, 0.535, 0.1, 0.315, 0, 0.56 - i * 0.1, 0)); break;
    case 'knight': for (const sx of [-1, 1]) bx(T, STEEL, 0.22, 0.1, 0.36, sx * 0.3, 0.6, 0, 0, 0, -sx * 0.2, softGeo(0.4)); bx(T, 0x2f5fb0, 0.3, 0.66, 0.02, 0, 0.26, 0.157); bx(T, 0xffc93c, 0.31, 0.03, 0.022, 0, -0.06, 0.158); bx(T, 0xffc93c, 0.1, 0.1, 0.025, 0, 0.38, 0.16, 0, 0, Math.PI / 4); bx(T, 0x5a3b22, 0.55, 0.07, 0.33, 0, 0.06, 0); break;
    case 'space': bx(T, 0x3fa7ff, 0.2, 0.14, 0.02, 0, 0.42, 0.155); bx(T, 0xff8a3d, 0.53, 0.06, 0.31, 0, 0.08, 0); break;
    case 'mars': for (const sx of [-1, 1]) bx(T, 0xd9562b, 0.2, 0.09, 0.34, sx * 0.29, 0.6, 0, 0, 0, -sx * 0.15, softGeo(0.4)); bx(T, 0x2b2f3a, 0.22, 0.15, 0.03, 0, 0.38, 0.16); for (const [x, c] of [[-0.06, 0xff4a3a], [0, 0x6fdc7a], [0.06, 0xffd23c]]) bx(T, matOf(c, true), 0.035, 0.035, 0.02, x, 0.4, 0.178); bx(T, 0x5fe6ff, 0.16, 0.025, 0.02, 0, 0.345, 0.178);
      bx(T, 0x7a8290, 0.55, 0.07, 0.33, 0, 0.06, 0); bx(T, 0xd9562b, 0.53, 0.05, 0.31, 0, 0.2, 0); bx(T, 0x9aa3b3, 0.05, 0.05, 0.25, 0.21, 0.38, 0.06, 0.4, 0, 0); break;
    case 'alien': bx(T, 0x2b2f3a, 0.53, 0.07, 0.31, 0, 0.58, 0); bx(T, matOf(0xc8ff6a, true), 0.13, 0.13, 0.02, 0, 0.38, 0.16, 0, 0, Math.PI / 4); bx(T, 0x3f8a3a, 0.55, 0.07, 0.33, 0, 0.06, 0); for (const sx of [-1, 0, 1]) bx(T, matOf(0xc8ff6a, true), 0.04, 0.04, 0.02, sx * 0.13, 0.06, 0.17); break;
    case 'astro': bx(T, 0xf4f6fa, 0.025, 0.5, 0.02, 0, 0.32, 0.157); bx(T, 0xff8a3d, 0.1, 0.1, 0.02, -0.14, 0.45, 0.157, 0, 0, 0, softGeo(0.45)); bx(T, 0xffd23c, 0.05, 0.05, 0.022, -0.14, 0.45, 0.158, 0, 0, Math.PI / 4); bx(T, 0xf4f6fa, 0.12, 0.04, 0.02, 0.13, 0.48, 0.157); for (const sx of [-1, 1]) bx(T, 0xd23a2e, 0.06, 0.16, 0.32, sx * 0.27, 0.5, 0); bx(T, 0x1a2444, 0.55, 0.07, 0.33, 0, 0.06, 0); break;
    case 'robot': bx(T, 0x2b2f3a, 0.3, 0.24, 0.02, 0, 0.36, 0.155); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) bx(T, matOf([0x5fe6ff, 0xff4a3a, 0x6fdc7a][(i + j) % 3], true), 0.05, 0.05, 0.02, -0.08 + i * 0.08, 0.41 - j * 0.09, 0.168); for (const [x, y] of [[-0.22, 0.56], [0.22, 0.56], [-0.22, 0.1], [0.22, 0.1]]) bx(T, 0x6b7480, 0.04, 0.04, 0.02, x, y, 0.156); bx(T, 0x6b7480, 0.55, 0.06, 0.33, 0, 0.04, 0); break;
  }
  switch (back) {
    case 'pack': bx(T, 0x4a8f5c, 0.36, 0.4, 0.16, 0, 0.34, -0.23); bx(T, 0x356b43, 0.37, 0.1, 0.17, 0, 0.52, -0.23); break;
    case 'tube': bx(T, 0xffc93c, 0.34, 0.34, 0.34, 0, 0.12, 0, 0, 0, 0, torusGeo); break;
    case 'tank': bx(T, 0x8a93a3, 0.12, 0.42, 0.12, -0.08, 0.34, -0.22); bx(T, 0x8a93a3, 0.12, 0.42, 0.12, 0.08, 0.34, -0.22); bx(T, 0x22303f, 0.3, 0.05, 0.13, 0, 0.58, -0.22); break;
    case 'balloon': bx(T, 0xf2f2ea, 0.012, 0.95, 0.012, 0.42, 0.9, -0.1); bx(T, 0xd23a2e, 0.2, 0.23, 0.2, 0.42, 1.55, -0.1, 0, 0, 0, ballGeo); break;
    case 'cape': bx(T, 0xd23a2e, 0.5, 0.74, 0.04, 0, 0.25, -0.22, 0.16); bx(T, 0xd23a2e, 0.54, 0.07, 0.34, 0, 0.6, 0); break;
    case 'jet': bx(T, 0xcfd6df, 0.14, 0.4, 0.14, -0.1, 0.36, -0.23); bx(T, 0xcfd6df, 0.14, 0.4, 0.14, 0.1, 0.36, -0.23); bx(T, 0xff8a3d, 0.1, 0.08, 0.1, -0.1, 0.12, -0.23); bx(T, 0xff8a3d, 0.1, 0.08, 0.1, 0.1, 0.12, -0.23); break;
    case 'bow': bx(T, 0xff6a9a, 0.26, 0.2, 0.06, -0.15, 0.2, -0.19, 0, 0, 0.3); bx(T, 0xff6a9a, 0.26, 0.2, 0.06, 0.15, 0.2, -0.19, 0, 0, -0.3); bx(T, 0xe84a80, 0.09, 0.1, 0.08, 0, 0.2, -0.19); bx(T, 0xff6a9a, 0.08, 0.24, 0.04, -0.07, 0.02, -0.19, 0, 0, -0.2); bx(T, 0xff6a9a, 0.08, 0.24, 0.04, 0.07, 0.02, -0.19, 0, 0, 0.2); break;
    case 'bear': bx(T, 0xa9744a, 0.34, 0.34, 0.16, 0, 0.34, -0.23); bx(T, 0xa9744a, 0.1, 0.1, 0.08, -0.13, 0.54, -0.23); bx(T, 0xa9744a, 0.1, 0.1, 0.08, 0.13, 0.54, -0.23); bx(T, 0xe9cfa8, 0.14, 0.11, 0.03, 0, 0.3, -0.315); bx(T, 0x2b211c, 0.04, 0.04, 0.03, -0.07, 0.42, -0.315); bx(T, 0x2b211c, 0.04, 0.04, 0.03, 0.07, 0.42, -0.315); bx(T, 0x2b211c, 0.05, 0.035, 0.035, 0, 0.32, -0.33); break;
    case 'hballoon': bx(T, 0xf2f2ea, 0.012, 0.95, 0.012, 0.42, 0.9, -0.1); bx(T, 0xff6a9a, 0.16, 0.18, 0.14, 0.34, 1.6, -0.1, 0, 0, 0, ballGeo); bx(T, 0xff6a9a, 0.16, 0.18, 0.14, 0.5, 1.6, -0.1, 0, 0, 0, ballGeo); bx(T, 0xff6a9a, 0.2, 0.2, 0.13, 0.42, 1.48, -0.1, 0, 0, Math.PI / 4); break;
    case 'fairy': addWings(f, T, 'fairy'); break;
    case 'turtle': bx(T, 0x4f9a4a, 0.46, 0.52, 0.18, 0, 0.32, -0.2, 0, 0, 0, softGeo(0.45)); for (const [x, y] of [[0, 0.32], [-0.12, 0.47], [0.12, 0.47], [-0.12, 0.17], [0.12, 0.17]]) bx(T, 0x7cc06a, 0.11, 0.11, 0.04, x, y, -0.29, 0, 0, Math.PI / 4); bx(T, 0xd9c48a, 0.48, 0.05, 0.2, 0, 0.06, -0.2); break;
    case 'guitar': { const gp = new THREE.Group(); gp.position.set(0, 0.3, -0.21); gp.rotation.z = 0.6; T.add(gp); bx(gp, 0xc8813a, 0.3, 0.26, 0.09, 0, -0.12, 0, 0, 0, 0, softGeo(0.45)); bx(gp, 0xc8813a, 0.24, 0.2, 0.09, 0, 0.08, 0, 0, 0, 0, softGeo(0.45)); bx(gp, 0x3a2416, 0.08, 0.08, 0.02, 0, -0.04, -0.045, 0, 0, Math.PI / 4); bx(gp, 0x5a3b22, 0.05, 0.42, 0.05, 0, 0.36, 0); bx(gp, 0x2b211c, 0.08, 0.1, 0.06, 0, 0.6, 0); bx(T, 0x5a3b22, 0.04, 0.7, 0.03, -0.05, 0.3, 0.16, 0, 0, 0.6); break; }
    case 'fox': { const tp = new THREE.Group(); tp.position.set(0, 0.08, -0.15); tp.rotation.x = -0.85; T.add(tp); bx(tp, 0xf08a3a, 0.22, 0.6, 0.22, 0, 0.27, 0, 0, 0, 0, softGeo(0.48)); bx(tp, 0xf7f7f2, 0.15, 0.2, 0.15, 0, 0.55, 0, 0, 0, 0, softGeo(0.48)); f.tail = tp; break; }
    case 'dtail': { const tp = new THREE.Group(); tp.position.set(0, 0.1, -0.15); tp.rotation.x = -1.8; T.add(tp); bx(tp, 0x5fae5a, 0.22, 0.6, 0.2, 0, 0.28, 0, 0, 0, 0, softGeo(0.35, 0.85)); for (let i = 0; i < 3; i++) bx(tp, 0xffc93c, 0.03, 0.08, 0.08, 0, 0.12 + i * 0.15, 0.1 - i * 0.025, 0, 0, 0); f.tail = tp; break; }
    case 'umbrella': bx(T, 0x5a3b22, 0.025, 1.05, 0.025, 0.24, 0.9, -0.16); bx(T, 0x4fb3ff, 1.0, 0.24, 1.0, 0.24, 1.48, -0.16, 0, 0, 0, coneGeo); bx(T, 0xffd23c, 1.0, 0.03, 1.0, 0.24, 1.37, -0.16, 0, Math.PI / 8, 0, new THREE.CylinderGeometry(0.5, 0.5, 1, 8)); bx(T, 0x5a3b22, 0.04, 0.06, 0.04, 0.24, 1.62, -0.16); break;
    case 'bat': addWings(f, T, 'bat'); break;
    case 'dish': bx(T, 0xeceef2, 0.34, 0.38, 0.16, 0, 0.33, -0.23); bx(T, 0xd9562b, 0.35, 0.06, 0.17, 0, 0.42, -0.23); bx(T, 0x9aa3b3, 0.03, 0.4, 0.03, 0.12, 0.7, -0.26); bx(T, 0xf4f6fa, 0.3, 0.08, 0.3, 0.12, 0.92, -0.27, 0.9, 0, 0.2, new THREE.CylinderGeometry(0.5, 0.12, 1, 12)); bx(T, matOf(0xff4a3a, true), 0.04, 0.04, 0.04, 0.12, 0.95, -0.17, 0, 0, 0, ballGeo); break;
    case 'rocket': bx(T, 0xeceef2, 0.27, 0.62, 0.27, 0, 0.38, -0.3, 0, 0, 0, cylGeo); bx(T, 0xd9562b, 0.27, 0.26, 0.27, 0, 0.82, -0.3, 0, 0, 0, coneGeo); bx(T, 0xd9562b, 0.275, 0.06, 0.275, 0, 0.3, -0.3, 0, 0, 0, cylGeo); bx(T, 0x5fe6ff, 0.1, 0.1, 0.02, 0, 0.52, -0.435, HP, 0, 0, cylGeo); bx(T, 0x2b2f3a, 0.17, 0.1, 0.17, 0, 0.03, -0.3, 0, 0, 0, cylGeo);
      for (const sx of [-1, 1]) bx(T, 0xd9562b, 0.025, 0.22, 0.15, sx * 0.15, 0.14, -0.3, 0, 0, sx * 0.35); bx(T, 0xd9562b, 0.15, 0.22, 0.025, 0, 0.14, -0.44, -0.35, 0, 0); bx(T, 0x7a8290, 0.4, 0.05, 0.05, 0, 0.4, -0.17); break;
    case 'solar': { bx(T, 0x9aa3b3, 0.2, 0.26, 0.1, 0, 0.36, -0.2); f.wings = [];
      for (const sx of [-1, 1]) { const G = new THREE.Group(); G.position.set(sx * 0.1, 0.42, -0.22); G.rotation.y = sx * 0.35; G.userData.base = sx * 0.35; G.userData.sx = sx; T.add(G); f.wings.push(G);
        bx(G, 0x9aa3b3, 0.12, 0.03, 0.03, sx * 0.06, 0, 0); for (let i = 0; i < 2; i++) { bx(G, 0xc9ced8, 0.3, 0.26, 0.02, sx * (0.27 + i * 0.31), 0.02, 0); bx(G, 0x25407a, 0.27, 0.23, 0.025, sx * (0.27 + i * 0.31), 0.02, 0); bx(G, 0x5f8fd8, 0.27, 0.012, 0.03, sx * (0.27 + i * 0.31), 0.02, 0); bx(G, 0x5f8fd8, 0.012, 0.23, 0.03, sx * (0.27 + i * 0.31), 0.02, 0); } }
      break; }
    case 'drone': { const d = new THREE.Group(); d.position.set(0.48, 0.95, -0.12); T.add(d); bx(d, 0xeceef2, 0.18, 0.07, 0.18, 0, 0, 0, 0, 0, 0, softGeo(0.35)); bx(d, matOf(0x5fe6ff, true), 0.05, 0.03, 0.02, 0, -0.01, 0.09); f.props = [];
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { bx(d, 0x7a8290, 0.2, 0.025, 0.025, x * 0.08, 0.01, z * 0.08, 0, x * z * Math.PI / 4, 0); const r = new THREE.Group(); r.position.set(x * 0.15, 0.05, z * 0.15); d.add(r); bx(r, 0x2b2f3a, 0.16, 0.01, 0.03, 0, 0, 0); f.props.push(r); }
      d.userData.y0 = 0.95; f.drone = d; break; }
    case 'wings': addWings(f, T, 'angel'); break;
  }
  dressLux(f, HT, T, hat, body, back);
}
// 비싼 모자·옷·등 꾸미기 (스스로 빛나고 움직여요)
function dressLux(f, HT, T, hat, body, back) {
  switch (hat) {
    case 'horn': for (const s of [-1, 1]) { const L = []; let x = 0.13, y = 0.31, z = -0.02, a = 0.75; for (let i = 0; i < 6; i++) { const w = 0.115 - i * 0.017; L.push([i === 5 ? 0xffe27a : i % 2 ? 0x3a2024 : 0x54282c, w, 0.105, w, s * x, y, z, -0.25 - i * 0.08, 0, -s * a, i === 5 ? coneGeo : cylGeo]); x += Math.sin(a) * 0.075; y += Math.cos(a) * 0.075; z -= 0.022; a -= 0.24; } addMerged(HT, 'horn' + s, L, VCOLP); } bx(HT, GOLDB, 0.37, 0.045, 0.37, 0, 0.3, 0); bx(HT, matOf(0xff3a2a, true), 0.07, 0.09, 0.04, 0, 0.31, 0.19, 0, 0, 0, octGeo); break;
    case 'icec': bx(HT, ICE, 0.4, 0.08, 0.4, 0, 0.38, 0); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, h = i === 0 ? 0.36 : i % 2 ? 0.24 : 0.17; bx(HT, ICE, 0.09, h, 0.09, Math.sin(a) * 0.18, 0.4 + h * 0.36, Math.cos(a) * 0.18, Math.cos(a) * 0.18, 0, -Math.sin(a) * 0.18, octGeo); } bx(HT, matOf(0x3fb0ff, true), 0.08, 0.1, 0.05, 0, 0.385, 0.205, 0, 0, 0, octGeo); addTwinks(f, HT, [[0.2, 0.58, 0.1], [-0.18, 0.5, 0.16], [0, 0.68, 0.18], [-0.1, 0.55, -0.18]], TWK, 1); break;
    case 'flamec': { bx(HT, GOLDB, 0.4, 0.08, 0.4, 0, 0.375, 0); bx(HT, GOLDL, 0.42, 0.025, 0.42, 0, 0.345, 0); bx(HT, matOf(0xff3a2a, true), 0.08, 0.09, 0.05, 0, 0.38, 0.205, 0, 0, 0, octGeo); const FL = [];
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, G = new THREE.Group(); G.position.set(Math.sin(a) * 0.16, 0.41, Math.cos(a) * 0.16); G.rotation.set(Math.cos(a) * 0.2, 0, -Math.sin(a) * 0.2); HT.add(G); flameAt(G); FL.push([G, i % 2 ? 0.8 : 1.1, i * 2.3]); }
      addAnim(f, t => { for (const [G, k, p] of FL) G.scale.set(k * 0.85, k * (1 + 0.2 * Math.sin(t * 9 + p) + 0.1 * Math.sin(t * 16 + p * 2)), k * 0.85); }); break; }
    case 'orbit': { const C = new THREE.Group(); C.position.y = 0.68; C.rotation.z = 0.16; HT.add(C); const sun = bx(C, matOf(0xffc93c, true), 0.11, 0.11, 0.11, 0, 0, 0, 0, 0, 0, ballGeo); sun.castShadow = false; const L = [];
      [[0.24, 0.035, 0xc9b8a0], [0.35, 0.052, 0x4fb3ff], [0.46, 0.044, 0xff6a4a], [0.58, 0.075, 0xf0b070]].forEach(([r, s, c], i) => { const o = new THREE.Mesh(orbitGeo(r), matOf(0x8fa3e8, true)); C.add(o); const G = new THREE.Group(); C.add(G); bx(G, c, s, s, s, r, 0, 0, 0, 0, 0, ballGeo); if (i === 3) bx(G, matOf(0xffe9b0, true), 0.12, 0.12, 0.12, r, 0, 0, 0.45, 0, 0.2, haloGeo); L.push([G, 2.4 / (i + 1), i * 2]); });
      addAnim(f, t => { for (const [G, v, p] of L) G.rotation.y = t * v + p; const k = 0.11 * (1 + 0.06 * Math.sin(t * 5)); sun.scale.set(k, k, k); }); break; }
  }
  switch (body) {
    case 'cryst': { const L = [], IC = [0x4fb6f5, 0x8fdcff, 0x2f8fe0, 0xb8ecff, 0x6fc8ff]; for (const zs of [1, -1]) for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - j % 2; i++) L.push([IC[(i * 2 + j * 3) % 5], 0.19, 0.24, 0.07, (i - (3 - j % 2) / 2) * 0.135, 0.52 - j * 0.12, zs * 0.15, 0, 0, 0, octGeo]); addMerged(T, 'cryst', L, VCOLP);
      for (const q of [f.aL, f.aR]) { bx(q, ICE, 0.22, 0.2, 0.24, 0, -0.44, 0, 0, 0, 0, octGeo); bx(q, ICE, 0.2, 0.18, 0.22, 0, -0.24, 0, 0, 0, 0, octGeo); } }
      for (const s of [-1, 1]) for (const [x, y, z, h, a] of [[0.3, 0.66, 0, 0.34, 0.35], [0.38, 0.6, 0.09, 0.24, 0.7], [0.37, 0.6, -0.1, 0.26, 0.75]]) bx(T, ICE, 0.12, h, 0.12, s * x, y, z, 0, 0, -s * a, octGeo);
      for (const [x, y, w, h, a] of [[-0.12, 0.42, 0.15, 0.3, 0.5], [0.12, 0.42, 0.15, 0.3, -0.5], [0, 0.24, 0.14, 0.26, 0]]) bx(T, ICE, w, h, 0.12, x, y, 0.18, 0, 0, a, octGeo); bx(T, matOf(0xffffff, true), 0.1, 0.13, 0.08, 0, 0.42, 0.23, 0, 0, 0, octGeo);
      bx(T, 0x2a4f8f, 0.55, 0.07, 0.33, 0, 0.05, 0); addTwinks(f, T, [[0.34, 0.78, 0.08], [-0.33, 0.8, -0.04], [-0.14, 0.5, 0.22], [0.16, 0.22, 0.2], [0.1, 0.4, -0.2]], TWK, 1); break;
    case 'drag': { const L = []; for (const zs of [1, -1]) for (let j = 0; j < 5; j++) for (let i = 0; i < 5 - j % 2; i++) L.push([(i + j) % 3 ? 0xb8202a : 0xd83a30, 0.13, 0.15, 0.05, (i - (4 - j % 2) / 2) * 0.108, 0.55 - j * 0.1, zs * (0.158 - j * 0.004), zs * 0.25, 0, 0, octGeo]);
      for (const s of [-1, 1]) { L.push([0x8a1620, 0.24, 0.12, 0.38, s * 0.31, 0.6, 0, 0, 0, -s * 0.25]); for (const z of [-0.11, 0, 0.11]) L.push([0xffd76a, 0.07, 0.2 - Math.abs(z), 0.07, s * 0.37, 0.72, z, 0, 0, -s * 0.5, coneGeo]); }
      L.push([0xd9a02a, 0.56, 0.08, 0.34, 0, 0.05, 0, 0, 0, 0, figGeo], [0xd9a02a, 0.3, 0.06, 0.34, 0, 0.61, 0, 0, 0, 0, figGeo]); addMerged(T, 'dragb', L, VCOLP); bx(T, matOf(0x5fffb0, true), 0.12, 0.12, 0.06, 0, 0.05, 0.185, 0, 0, 0, octGeo);
      for (const [q, s] of [[f.aL, -1], [f.aR, 1]]) bx(q, GOLDB, 0.18, 0.12, 0.2, 0, -0.44, 0); break; }
    case 'galaxy': bx(T, STEEL, 0.32, 0.05, 0.33, 0, 0.6, 0); bx(T, STEEL, 0.55, 0.045, 0.33, 0, 0.05, 0); { const s = addMerged(T, 'gstar', [[0xfff3b0, 0.24, 0.05, 0.03, 0, 0, 0, 0, 0, 0, octGeo], [0xfff3b0, 0.05, 0.24, 0.03, 0, 0, 0, 0, 0, 0, octGeo], [0xffffff, 0.09, 0.09, 0.04, 0, 0, 0, 0, 0, 0, octGeo]], VGLOW, false); s.position.set(0, 0.38, 0.165); addAnim(f, t => { s.scale.setScalar(1 + 0.18 * Math.sin(t * 3)); }); }
      for (const [q, s] of [[f.aL, -1], [f.aR, 1]]) bx(q, STEEL, 0.175, 0.04, 0.195, 0, -0.5, 0);
      addTwinks(f, T, [[0.31, 0.6, 0.12], [-0.28, 0.2, 0.18], [0.2, 0.18, 0.18], [-0.24, 0.58, -0.17], [0.16, 0.3, -0.18], [-0.12, -0.2, 0.16]], TWK, 1.1); break;
  }
  if (back === 'butter' || back === 'drag' || back === 'phx') addWings(f, T, back);
}
const ORBG = new Map();
const orbitGeo = r => { let g = ORBG.get(r); if (!g) { g = new THREE.TorusGeometry(r, 0.004, 4, 40).rotateX(Math.PI / 2); ORBG.set(r, g); } return g; };

// ---- 펫: 옆에서 따라다녀요 (모양뿐, 부딪히지 않아요) ----
// 부위마다 조각을 합쳐 두고, 부위: [이름, 자리(붙는 곳), 조각들, 빛나는지]. 이름 l0·l1 은 다리, w0·w1 은 날개, t 는 꼬리, h 는 머리, b 는 몸
const eyeP = (y, z, dx, r) => [-1, 1].flatMap(s => [[0x1f1a1c, r, r * 1.15, r * 0.6, s * dx, y, z, 0, 0, 0, ballGeo], [0xffffff, r * 0.36, r * 0.36, r * 0.3, s * dx + r * 0.3, y + r * 0.4, z + r * 0.5, 0, 0, 0, ballGeo]]);
const legs = (c, foot, x, z, h, w) => [0, 1].map(k => ['l' + k, [0, h, 0], [-1, 1].flatMap(s => { const zz = (k ? -s : s) * z; return [[c, w, h, w, s * x, -h / 2, zz], [foot, w * 1.08, w * 0.6, w * 1.25, s * x, -h + w * 0.3, zz + w * 0.1]]; })]);
const eyeY = (y, z, dx, r, col) => [-1, 1].flatMap(s => [[col, r, r, r * 0.5, s * dx, y, z, 0, 0, 0, ballGeo], [0x151214, r * 0.5, r * 0.78, r * 0.4, s * dx, y, z + r * 0.25, 0, 0, 0, ballGeo]]);
// 거인의 습격 전용(사용자 2026-12-26: 펫도 중세 분위기로): dog = 사냥개, cat = 성 고양이로 색을 바꿨고 까마귀·부엉이·사냥매·새끼 늑대·조랑말을 더함
const PETS = {
  chick: { mv: 'hop', P: () => [
    ['b', [0, 0.05, 0], [[0xffdf4d, 0.34, 0.32, 0.36, 0, 0.17, 0, 0, 0, 0, softGeo(0.5)], [0xffdf4d, 0.12, 0.14, 0.14, 0, 0.2, -0.18, 0.7], [0xff9a2e, 0.03, 0.08, 0.03, -0.07, 0, 0], [0xff9a2e, 0.03, 0.08, 0.03, 0.07, 0, 0], [0xff9a2e, 0.08, 0.025, 0.1, -0.07, -0.04, 0.02], [0xff9a2e, 0.08, 0.025, 0.1, 0.07, -0.04, 0.02]]],
    ['h', [0, 0.32, 0.06], [[0xffe566, 0.27, 0.26, 0.26, 0, 0.09, 0, 0, 0, 0, softGeo(0.5)], [0xff9a2e, 0.09, 0.1, 0.06, 0, 0.07, 0.16, HP, 0, 0, coneGeo], [0xffdf4d, 0.03, 0.09, 0.03, -0.02, 0.24, 0, 0, 0, 0.3], [0xffdf4d, 0.03, 0.09, 0.03, 0.02, 0.24, 0, 0, 0, -0.3], ...eyeP(0.12, 0.115, 0.075, 0.026), [0xffa98a, 0.05, 0.03, 0.02, -0.1, 0.06, 0.105], [0xffa98a, 0.05, 0.03, 0.02, 0.1, 0.06, 0.105]]],
    ['w0', [-0.16, 0.27, 0], [[0xf5c832, 0.05, 0.16, 0.2, -0.01, -0.06, -0.01, 0, 0, -0.15]]], ['w1', [0.16, 0.27, 0], [[0xf5c832, 0.05, 0.16, 0.2, 0.01, -0.06, -0.01, 0, 0, 0.15]]]] },
  dog: { mv: 'walk', P: () => { const B = 0x3b2f2a, T = 0xa8733e, D = 0x241c19, I = 0xb8bcc4; return [   /* 사냥개: 다부진 몸, 긴 주둥이, 선 귀, 징 박힌 목줄(사용자 2026-12-26: 더 용맹하게) */
    ['b', [0, 0.3, 0], [[B, 0.25, 0.23, 0.5, 0, 0.1, -0.02], [B, 0.29, 0.27, 0.22, 0, 0.12, 0.16], [T, 0.2, 0.16, 0.08, 0, 0.07, 0.25], [T, 0.17, 0.06, 0.3, 0, -0.02, -0.04], [B, 0.17, 0.22, 0.17, 0, 0.25, 0.22, 0.6], [0x2a1e16, 0.2, 0.055, 0.2, 0, 0.3, 0.25, 0.6], ...[-1, 0, 1].map(k => [I, 0.035, 0.06, 0.035, k * 0.075, 0.3 + (k ? 0 : 0.0), 0.25 + (k ? 0.03 : 0.1), k ? 0.6 : HP + 0.6, 0, k * -1.2, coneGeo])]],
    ['h', [0, 0.66, 0.3], [[B, 0.25, 0.22, 0.24, 0, 0.04, 0], [T, 0.15, 0.12, 0.2, 0, -0.02, 0.17], [D, 0.16, 0.035, 0.2, 0, -0.085, 0.16], [0x151214, 0.07, 0.05, 0.05, 0, 0.03, 0.275], [0xf4f1ea, 0.02, 0.035, 0.02, -0.055, -0.075, 0.24, Math.PI, 0, 0, coneGeo], [0xf4f1ea, 0.02, 0.035, 0.02, 0.055, -0.075, 0.24, Math.PI, 0, 0, coneGeo], [T, 0.05, 0.04, 0.03, -0.07, 0.115, 0.115], [T, 0.05, 0.04, 0.03, 0.07, 0.115, 0.115], ...eyeY(0.075, 0.122, 0.07, 0.022, 0xd9a13a), [D, 0.1, 0.025, 0.03, -0.065, 0.11, 0.128, 0, 0, -0.35], [D, 0.1, 0.025, 0.03, 0.065, 0.11, 0.128, 0, 0, 0.35], ...[-1, 1].flatMap(s => [[B, 0.085, 0.17, 0.05, s * 0.09, 0.22, -0.05, 0, 0, -s * 0.1, coneGeo], [D, 0.045, 0.1, 0.03, s * 0.09, 0.2, -0.033, 0, 0, -s * 0.1, coneGeo]])]],
    ['t', [0, 0.5, -0.27], [[B, 0.06, 0.24, 0.06, 0, 0.03, -0.09, -1.1], [D, 0.045, 0.08, 0.045, 0, 0.1, -0.22, -1.1]]], ...legs(B, T, 0.09, 0.17, 0.32, 0.08)]; } },
  cat: { mv: 'walk', P: () => [
    ['b', [0, 0.16, 0], [[0x2a282e, 0.2, 0.2, 0.4, 0, 0.1, 0], [0x3d3a42, 0.14, 0.14, 0.12, 0, 0.09, 0.15], ...[-0.1, 0, 0.1].map(z => [0x1c1a20, 0.205, 0.1, 0.035, 0, 0.16, z - 0.04]), [0x2a282e, 0.18, 0.04, 0.14, 0, 0.19, 0.15, 0.4]]],
    ['h', [0, 0.38, 0.18], [[0x2a282e, 0.29, 0.24, 0.23, 0, 0.05, 0], [0x3d3a42, 0.15, 0.09, 0.07, 0, 0, 0.1], [0x6a5058, 0.03, 0.022, 0.02, 0, 0.035, 0.14], ...eyeY(0.075, 0.108, 0.08, 0.03, 0xa6d84a), ...[-1, 1].flatMap(s => [[0x2a282e, 0.11, 0.13, 0.07, s * 0.095, 0.2, 0, 0, 0, -s * 0.15, coneGeo], [0x5a4a50, 0.06, 0.08, 0.05, s * 0.095, 0.19, 0.017, 0, 0, -s * 0.15, coneGeo], [0xffffff, 0.1, 0.006, 0.006, s * 0.15, 0.02, 0.1, 0, 0, s * 0.12, figGeo], [0xffffff, 0.1, 0.006, 0.006, s * 0.15, -0.005, 0.1, 0, 0, -s * 0.1, figGeo]]), [0x1c1a20, 0.03, 0.07, 0.03, 0, 0.16, 0.06], [0x1c1a20, 0.025, 0.05, 0.03, -0.045, 0.16, 0.06], [0x1c1a20, 0.025, 0.05, 0.03, 0.045, 0.16, 0.06]]],
    ['t', [0, 0.32, -0.18], [[0x2a282e, 0.055, 0.18, 0.055, 0, 0.06, -0.05, -0.7], [0x2a282e, 0.053, 0.16, 0.053, 0, 0.18, -0.095, -0.1], [0x1c1a20, 0.052, 0.12, 0.052, 0, 0.29, -0.08, 0.45]]], ...legs(0x2a282e, 0x3d3a42, 0.065, 0.13, 0.18, 0.062)] },
  pengu: { mv: 'waddle', P: () => [
    ['b', [0, 0.05, 0], [[0x26365e, 0.34, 0.42, 0.32, 0, 0.2, 0, 0, 0, 0, softGeo(0.48)], [0xf7f9fb, 0.26, 0.34, 0.1, 0, 0.18, 0.125, 0, 0, 0, softGeo(0.48)], [0xff9a2e, 0.12, 0.04, 0.16, -0.08, -0.02, 0.05], [0xff9a2e, 0.12, 0.04, 0.16, 0.08, -0.02, 0.05], [0x26365e, 0.1, 0.05, 0.12, 0, 0.05, -0.18, 0.4]]],
    ['h', [0, 0.42, 0], [[0x26365e, 0.31, 0.28, 0.29, 0, 0.08, 0, 0, 0, 0, softGeo(0.5)], [0xf7f9fb, 0.13, 0.15, 0.06, -0.06, 0.07, 0.125, 0, 0, 0, softGeo(0.5)], [0xf7f9fb, 0.13, 0.15, 0.06, 0.06, 0.07, 0.125, 0, 0, 0, softGeo(0.5)], [0xff9a2e, 0.09, 0.1, 0.06, 0, 0.05, 0.19, HP, 0, 0, coneGeo], ...eyeP(0.1, 0.15, 0.065, 0.024), [0xd23a2e, 0.32, 0.07, 0.3, 0, -0.05, 0], [0xd23a2e, 0.08, 0.17, 0.04, 0.09, -0.13, 0.155, 0, 0, 0.1]]],
    ['w0', [-0.16, 0.38, 0], [[0x1c2a4c, 0.05, 0.26, 0.15, -0.02, -0.11, 0, 0, 0, -0.2]]], ['w1', [0.16, 0.38, 0], [[0x1c2a4c, 0.05, 0.26, 0.15, 0.02, -0.11, 0, 0, 0, 0.2]]]] },
  sheep: { mv: 'float', P: () => [
    ['b', [0, 0.2, 0], [[0xffffff, 0.17, 0.16, 0.2, 0, 0.12, 0, 0, 0, 0, ballGeo], ...[[-0.12, 0.1, 0.1], [0.12, 0.1, 0.1], [-0.13, 0.12, -0.07], [0.13, 0.12, -0.07], [0, 0.22, 0.05], [0, 0.21, -0.1], [-0.08, 0.2, -0.02], [0.08, 0.2, -0.02], [0, 0.08, -0.17], [-0.06, 0.02, 0.02], [0.06, 0.02, -0.05]].map(([x, y, z], i) => [i % 2 ? 0xf2f7ff : 0xffffff, 0.105, 0.1, 0.105, x, y, z, i, i, 0, ballGeo]), ...[[-0.08, 0.1], [0.08, 0.1], [-0.08, -0.1], [0.08, -0.1]].map(([x, z]) => [0x4a4558, 0.055, 0.12, 0.055, x, -0.09, z])]],
    ['h', [0, 0.38, 0.2], [[0x5a5468, 0.19, 0.2, 0.17, 0, 0.01, 0.02], [0xffffff, 0.12, 0.08, 0.1, 0, 0.11, 0, 0, 0, 0, ballGeo], ...eyeP(0.02, 0.105, 0.05, 0.022), [0xffb0c4, 0.04, 0.025, 0.02, 0, -0.045, 0.105], [0x5a5468, 0.12, 0.05, 0.07, -0.14, 0.03, 0, 0, 0, 0.35], [0x5a5468, 0.12, 0.05, 0.07, 0.14, 0.03, 0, 0, 0, -0.35]]],
    ['g', [0, 0.02, 0], [[0xbfe6ff, 0.16, 0.05, 0.16, 0, 0, 0, 0, 0, 0, ballGeo], [0xdff3ff, 0.11, 0.045, 0.1, -0.13, 0.01, 0.03, 0, 0, 0, ballGeo], [0xdff3ff, 0.11, 0.045, 0.1, 0.13, 0.01, -0.03, 0, 0, 0, ballGeo]]]] },
  robo: { mv: 'fly', P: () => [
    ['b', [0, 0.55, 0], [[0xf4f6fa, 0.32, 0.28, 0.3, 0, 0.12, 0, 0, 0, 0, softGeo(0.45)], [0x1a2030, 0.25, 0.17, 0.06, 0, 0.13, 0.135, 0, 0, 0, softGeo(0.4)], [0xff8a3d, 0.33, 0.03, 0.31, 0, 0.0, 0, 0, 0, 0, softGeo(0.45)], [0x9aa3b3, 0.18, 0.08, 0.18, 0, -0.05, 0, 0, 0, 0, cylGeo], [0x9aa3b3, 0.02, 0.12, 0.02, 0, 0.31, 0], [0xff8a3d, 0.06, 0.13, 0.13, -0.17, 0.13, 0], [0xff8a3d, 0.06, 0.13, 0.13, 0.17, 0.13, 0]]],
    ['e', [0, 0.68, 0.17], [[0x5fe6ff, 0.045, 0.075, 0.02, -0.055, 0.01, 0], [0x5fe6ff, 0.045, 0.075, 0.02, 0.055, 0.01, 0], [0x5fe6ff, 0.06, 0.014, 0.02, 0, -0.045, 0]], 1],
    ['g', [0, 0.45, 0], [[0xffe14d, 0.04, 0.04, 0.04, 0, 0.48, 0, 0, 0, 0, ballGeo], [0x5fe6ff, 0.12, 0.05, 0.12, 0, 0, 0, 0, 0, 0, cylGeo], [0x9bf2ff, 0.12, 0.12, 0.12, 0, -0.07, 0, 0, 0, 0, haloGeo], [0x9bf2ff, 0.08, 0.08, 0.08, 0, -0.13, 0, 0, 0, 0, haloGeo]], 1],
    ['w0', [-0.2, 0.6, 0], [[0x9aa3b3, 0.05, 0.16, 0.05, -0.03, -0.06, 0, 0, 0, -0.3], [0xff8a3d, 0.042, 0.042, 0.042, -0.06, -0.15, 0, 0, 0, 0, ballGeo]]], ['w1', [0.2, 0.6, 0], [[0x9aa3b3, 0.05, 0.16, 0.05, 0.03, -0.06, 0, 0, 0, 0.3], [0xff8a3d, 0.042, 0.042, 0.042, 0.06, -0.15, 0, 0, 0, 0, ballGeo]]]] },
  uni: { mv: 'walk', P: () => { const RC = [0xff7fae, 0xffb35c, 0xffe27a, 0x8fe39a, 0x7fc8ff, 0xb69cff]; return [
    ['b', [0, 0.26, 0], [[0xffffff, 0.24, 0.23, 0.44, 0, 0.11, 0], [0xffffff, 0.15, 0.3, 0.17, 0, 0.27, 0.19, 0.45], ...RC.slice(0, 5).map((c, i) => [c, 0.07, 0.11, 0.1, i % 2 ? 0.02 : -0.02, 0.41 - i * 0.065, 0.16 - i * 0.03, 0.5]), [0xffc93c, 0.1, 0.1, 0.02, 0.118, 0.13, -0.1, 0, HP, 0, octGeo], [0xffc93c, 0.1, 0.1, 0.02, -0.118, 0.13, -0.1, 0, HP, 0, octGeo]]],
    ['h', [0, 0.66, 0.26], [[0xffffff, 0.2, 0.2, 0.22, 0, 0.03, 0], [0xffe6ee, 0.14, 0.12, 0.14, 0, -0.03, 0.12], [0xe0a0b4, 0.018, 0.018, 0.012, -0.03, -0.02, 0.19], [0xe0a0b4, 0.018, 0.018, 0.012, 0.03, -0.02, 0.19], ...eyeP(0.05, 0.075, 0.09, 0.028), [0xffffff, 0.06, 0.11, 0.04, -0.075, 0.15, -0.03, 0, 0, 0.2, coneGeo], [0xffffff, 0.06, 0.11, 0.04, 0.075, 0.15, -0.03, 0, 0, -0.2, coneGeo], [RC[0], 0.07, 0.09, 0.09, -0.03, 0.13, 0.05, 0.4], [RC[1], 0.07, 0.09, 0.09, 0.035, 0.13, 0.04, 0.4], [RC[5], 0.08, 0.1, 0.09, 0, 0.13, -0.06]]],
    ['e', [0, 0.8, 0.33], [[0xffd23c, 0.06, 0.24, 0.06, 0, 0.09, 0.04, 0.4, 0, 0, coneGeo], [0xfff3b0, 0.052, 0.02, 0.052, 0, 0.05, 0.022, 0.4, 0, 0.2, cylGeo], [0xfff3b0, 0.038, 0.018, 0.038, 0, 0.1, 0.043, 0.4, 0, 0.2, cylGeo]], 1],
    ['t', [0, 0.42, -0.22], RC.map((c, i) => [c, 0.06, 0.26 - Math.abs(i - 2.5) * 0.02, 0.06, (i - 2.5) * 0.026, -0.08, -0.07 - (i % 2) * 0.02, 0.45, 0, (i - 2.5) * 0.07])], ...legs(0xffffff, 0xffc93c, 0.08, 0.15, 0.3, 0.075)]; } },
  pup: { mv: 'walk', sc: 0.85, P: () => [
    ['b', [0, 0.16, 0], [[0xd9964f, 0.24, 0.22, 0.42, 0, 0.1, 0], [0xfff3e0, 0.17, 0.16, 0.14, 0, 0.09, 0.16], [0x8a2a22, 0.21, 0.05, 0.17, 0, 0.2, 0.15, 0.5], [0xd9b25a, 0.03, 0.03, 0.02, 0, 0.13, 0.24, 0, 0, 0, ballGeo]]],
    ['h', [0, 0.38, 0.19], [[0xd9964f, 0.28, 0.25, 0.25, 0, 0.06, 0], [0xfff3e0, 0.16, 0.12, 0.14, 0, 0.01, 0.13], [0xfff3e0, 0.06, 0.14, 0.03, 0, 0.12, 0.115], [0x2b211c, 0.06, 0.045, 0.04, 0, 0.045, 0.2], [0xff7f8e, 0.05, 0.06, 0.02, 0, -0.05, 0.19, 0.3], ...eyeP(0.09, 0.118, 0.08, 0.026), [0x9a5f2c, 0.06, 0.19, 0.13, -0.15, 0.05, -0.01, 0, 0, -0.18], [0x9a5f2c, 0.06, 0.19, 0.13, 0.15, 0.05, -0.01, 0, 0, 0.18]]],
    ['t', [0, 0.33, -0.19], [[0xd9964f, 0.07, 0.2, 0.07, 0, 0.08, -0.04, -0.4], [0xfff3e0, 0.06, 0.07, 0.06, 0, 0.17, -0.08, -0.4]]], ...legs(0xd9964f, 0xfff3e0, 0.075, 0.13, 0.19, 0.075)] },
  shep: { mv: 'walk', sc: 1.08, P: () => [
    ['b', [0, 0.16, 0], [[0xe9e6df, 0.24, 0.22, 0.42, 0, 0.1, 0], [0xffffff, 0.17, 0.16, 0.14, 0, 0.09, 0.16], [0x3a2a1e, 0.21, 0.05, 0.17, 0, 0.2, 0.15, 0.5], [0xb8bcc4, 0.03, 0.03, 0.02, 0, 0.13, 0.24, 0, 0, 0, ballGeo]]],
    ['h', [0, 0.38, 0.19], [[0xe9e6df, 0.28, 0.25, 0.25, 0, 0.06, 0], [0xffffff, 0.16, 0.12, 0.14, 0, 0.01, 0.13], [0xffffff, 0.06, 0.14, 0.03, 0, 0.12, 0.115], [0x2b211c, 0.06, 0.045, 0.04, 0, 0.045, 0.2], [0xff7f8e, 0.05, 0.06, 0.02, 0, -0.05, 0.19, 0.3], ...eyeP(0.09, 0.118, 0.08, 0.026), ...[-1, 0, 1].map(u => [0xe9e6df, 0.09, 0.1, 0.05, u * 0.08, 0.15 - (u ? 0.01 : 0), 0.125, 0.25, 0, u * -0.3]), [0xe9e6df, 0.3, 0.1, 0.1, 0, -0.04, 0.02], [0x8a8f98, 0.06, 0.19, 0.13, -0.15, 0.05, -0.01, 0, 0, -0.18], [0x8a8f98, 0.06, 0.19, 0.13, 0.15, 0.05, -0.01, 0, 0, 0.18]]],
    ['t', [0, 0.33, -0.19], [[0xe9e6df, 0.07, 0.2, 0.07, 0, 0.08, -0.04, -0.4], [0xffffff, 0.06, 0.07, 0.06, 0, 0.17, -0.08, -0.4]]], ...legs(0xe9e6df, 0xffffff, 0.075, 0.13, 0.19, 0.075)] },
  tabby: { mv: 'walk', P: () => [
    ['b', [0, 0.16, 0], [[0x9aa3b8, 0.2, 0.2, 0.4, 0, 0.1, 0], [0xf4f6fa, 0.14, 0.14, 0.12, 0, 0.09, 0.15], ...[-0.1, 0, 0.1].map(z => [0x6b7590, 0.205, 0.1, 0.035, 0, 0.16, z - 0.04]), [0x9aa3b8, 0.18, 0.04, 0.14, 0, 0.19, 0.15, 0.4]]],
    ['h', [0, 0.38, 0.18], [[0x9aa3b8, 0.29, 0.24, 0.23, 0, 0.05, 0], [0xf4f6fa, 0.15, 0.09, 0.07, 0, 0, 0.1], [0xff8fa8, 0.03, 0.022, 0.02, 0, 0.035, 0.14], ...eyeP(0.075, 0.108, 0.08, 0.028), ...[-1, 1].flatMap(s => [[0x9aa3b8, 0.11, 0.13, 0.07, s * 0.095, 0.2, 0, 0, 0, -s * 0.15, coneGeo], [0xffb0c4, 0.06, 0.08, 0.05, s * 0.095, 0.19, 0.017, 0, 0, -s * 0.15, coneGeo], [0xffffff, 0.1, 0.006, 0.006, s * 0.15, 0.02, 0.1, 0, 0, s * 0.12, figGeo], [0xffffff, 0.1, 0.006, 0.006, s * 0.15, -0.005, 0.1, 0, 0, -s * 0.1, figGeo]]), [0x6b7590, 0.03, 0.07, 0.03, 0, 0.16, 0.06], [0x6b7590, 0.025, 0.05, 0.03, -0.045, 0.16, 0.06], [0x6b7590, 0.025, 0.05, 0.03, 0.045, 0.16, 0.06]]],
    ['t', [0, 0.32, -0.18], [[0x9aa3b8, 0.055, 0.18, 0.055, 0, 0.06, -0.05, -0.7], [0x9aa3b8, 0.053, 0.16, 0.053, 0, 0.18, -0.095, -0.1], [0x6b7590, 0.052, 0.12, 0.052, 0, 0.29, -0.08, 0.45]]], ...legs(0x9aa3b8, 0xf4f6fa, 0.065, 0.13, 0.18, 0.062)] },
  kit: { mv: 'walk', sc: 0.72, P: () => [
    ['b', [0, 0.16, 0], [[0xe8964a, 0.2, 0.2, 0.4, 0, 0.1, 0], [0xf4f6fa, 0.14, 0.14, 0.12, 0, 0.09, 0.15], ...[-0.1, 0, 0.1].map(z => [0xc46f2a, 0.205, 0.1, 0.035, 0, 0.16, z - 0.04]), [0xe8964a, 0.18, 0.04, 0.14, 0, 0.19, 0.15, 0.4]]],
    ['h', [0, 0.38, 0.18], [[0xe8964a, 0.29, 0.24, 0.23, 0, 0.05, 0], [0xf4f6fa, 0.15, 0.09, 0.07, 0, 0, 0.1], [0xff8fa8, 0.03, 0.022, 0.02, 0, 0.035, 0.14], ...eyeP(0.07, 0.108, 0.08, 0.036), ...[-1, 1].flatMap(s => [[0xe8964a, 0.11, 0.13, 0.07, s * 0.095, 0.2, 0, 0, 0, -s * 0.15, coneGeo], [0xffb0c4, 0.06, 0.08, 0.05, s * 0.095, 0.19, 0.017, 0, 0, -s * 0.15, coneGeo], [0xffffff, 0.1, 0.006, 0.006, s * 0.15, 0.02, 0.1, 0, 0, s * 0.12, figGeo], [0xffffff, 0.1, 0.006, 0.006, s * 0.15, -0.005, 0.1, 0, 0, -s * 0.1, figGeo]]), [0xc46f2a, 0.03, 0.07, 0.03, 0, 0.16, 0.06], [0xc46f2a, 0.025, 0.05, 0.03, -0.045, 0.16, 0.06], [0xc46f2a, 0.025, 0.05, 0.03, 0.045, 0.16, 0.06]]],
    ['t', [0, 0.32, -0.18], [[0xe8964a, 0.055, 0.18, 0.055, 0, 0.06, -0.05, -0.7], [0xe8964a, 0.053, 0.16, 0.053, 0, 0.18, -0.095, -0.1], [0xc46f2a, 0.052, 0.12, 0.052, 0, 0.29, -0.08, 0.45]]], ...legs(0xe8964a, 0xf4f6fa, 0.065, 0.13, 0.18, 0.062)] },
  raven: { mv: 'fly', flap: 9, P: () => { const C = 0x1c1d24, D = 0x121318; return [
    ['b', [0, 0.6, 0], [[C, 0.2, 0.2, 0.34, 0, 0.1, 0, 0.25, 0, 0, softGeo(0.5)], [D, 0.14, 0.03, 0.22, 0, 0.07, -0.25, -0.2], [D, 0.09, 0.025, 0.2, 0, 0.065, -0.3, -0.2], [0x3a3a40, 0.02, 0.07, 0.02, -0.05, -0.02, 0.02], [0x3a3a40, 0.02, 0.07, 0.02, 0.05, -0.02, 0.02]]],
    ['h', [0, 0.78, 0.14], [[C, 0.17, 0.16, 0.18, 0, 0.03, 0, 0, 0, 0, softGeo(0.5)], [0x2e2f36, 0.065, 0.15, 0.07, 0, 0.02, 0.14, HP, 0, 0, coneGeo], [0x34363f, 0.1, 0.05, 0.08, 0, 0.1, -0.02, -0.3], ...eyeY(0.05, 0.075, 0.062, 0.02, 0xcfd6e6)]],
    ['w0', [-0.09, 0.73, 0], [[D, 0.3, 0.03, 0.21, -0.15, 0, -0.02], [0x262730, 0.16, 0.025, 0.15, -0.34, 0, -0.05], [0x262730, 0.1, 0.02, 0.09, -0.44, 0, -0.07]]], ['w1', [0.09, 0.73, 0], [[D, 0.3, 0.03, 0.21, 0.15, 0, -0.02], [0x262730, 0.16, 0.025, 0.15, 0.34, 0, -0.05], [0x262730, 0.1, 0.02, 0.09, 0.44, 0, -0.07]]]]; } },
  owl: { mv: 'fly', flap: 5, P: () => { const C = 0x8a6a48, D = 0x5e452c, L = 0xe9dcc0; return [
    ['b', [0, 0.58, 0], [[C, 0.3, 0.32, 0.28, 0, 0.1, 0, 0, 0, 0, softGeo(0.5)], [L, 0.2, 0.22, 0.08, 0, 0.07, 0.11, 0, 0, 0, softGeo(0.5)], ...[0, 1, 2].map(i => [D, 0.13 - i * 0.02, 0.018, 0.02, 0, 0.13 - i * 0.055, 0.152]), [D, 0.16, 0.03, 0.14, 0, -0.03, -0.16, -0.5], [0xd9a13a, 0.035, 0.05, 0.06, -0.06, -0.07, 0.05], [0xd9a13a, 0.035, 0.05, 0.06, 0.06, -0.07, 0.05]]],
    ['h', [0, 0.84, 0.01], [[C, 0.32, 0.25, 0.28, 0, 0.05, 0, 0, 0, 0, softGeo(0.5)], ...[-1, 1].flatMap(s => [[L, 0.095, 0.095, 0.035, s * 0.07, 0.055, 0.128, 0, 0, 0, ballGeo], [D, 0.07, 0.13, 0.05, s * 0.12, 0.2, -0.01, 0, 0, -s * 0.35, coneGeo]]), ...eyeY(0.06, 0.15, 0.07, 0.04, 0xf2c230), [0xd9a13a, 0.045, 0.07, 0.045, 0, 0.0, 0.155, Math.PI, 0, 0, coneGeo]]],
    ['w0', [-0.14, 0.76, 0], [[D, 0.22, 0.04, 0.22, -0.11, 0, 0], [C, 0.13, 0.035, 0.17, -0.25, 0, -0.01]]], ['w1', [0.14, 0.76, 0], [[D, 0.22, 0.04, 0.22, 0.11, 0, 0], [C, 0.13, 0.035, 0.17, 0.25, 0, -0.01]]]]; } },
  falcon: { mv: 'fly', flap: 10, P: () => { const C = 0x6e5236, D = 0x4a3520, L = 0xe9dcc0; return [
    ['b', [0, 0.62, 0], [[C, 0.19, 0.2, 0.36, 0, 0.1, 0, 0.3, 0, 0, softGeo(0.5)], [L, 0.14, 0.15, 0.2, 0, 0.07, 0.07, 0.3, 0, 0, softGeo(0.5)], ...[[-0.035, 0.1], [0.035, 0.07], [0, 0.03], [-0.03, 0.0], [0.04, 0.12]].map(([x, y]) => [D, 0.022, 0.022, 0.02, x, y + 0.03, 0.16 + y * 0.25, 0, 0, 0, ballGeo]), [D, 0.13, 0.025, 0.26, 0, 0.05, -0.27, -0.2], [L, 0.135, 0.027, 0.04, 0, 0.035, -0.37, -0.2], [0xe8b83a, 0.025, 0.07, 0.025, -0.045, -0.03, 0.03], [0xe8b83a, 0.025, 0.07, 0.025, 0.045, -0.03, 0.03], [0x3a2a1e, 0.012, 0.16, 0.012, 0.045, -0.13, 0.02, 0, 0, 0.15]]],
    ['h', [0, 0.82, 0.15], [[C, 0.16, 0.15, 0.17, 0, 0.03, 0, 0, 0, 0, softGeo(0.5)], [L, 0.13, 0.07, 0.1, 0, -0.01, 0.045, 0, 0, 0, softGeo(0.5)], [D, 0.03, 0.08, 0.03, -0.06, -0.01, 0.07], [D, 0.03, 0.08, 0.03, 0.06, -0.01, 0.07], [0xe8b83a, 0.06, 0.05, 0.06, 0, 0.02, 0.09], [0x2b2622, 0.045, 0.08, 0.045, 0, 0.0, 0.125, 2.3, 0, 0, coneGeo], ...eyeY(0.055, 0.07, 0.06, 0.022, 0xf2c230)]],
    ['w0', [-0.085, 0.75, 0], [[D, 0.28, 0.03, 0.2, -0.14, 0, -0.02], [C, 0.2, 0.025, 0.13, -0.36, 0, -0.07], [D, 0.14, 0.02, 0.07, -0.5, 0, -0.12]]], ['w1', [0.085, 0.75, 0], [[D, 0.28, 0.03, 0.2, 0.14, 0, -0.02], [C, 0.2, 0.025, 0.13, 0.36, 0, -0.07], [D, 0.14, 0.02, 0.07, 0.5, 0, -0.12]]]]; } },
  wolf: { mv: 'walk', P: () => { const G = 0x7d8590, D = 0x555c66, L = 0xd9dde3; return [
    ['b', [0, 0.18, 0], [[G, 0.24, 0.23, 0.46, 0, 0.1, 0], [L, 0.18, 0.08, 0.38, 0, 0.0, 0], [D, 0.16, 0.05, 0.4, 0, 0.215, -0.01], [0x9aa2ad, 0.28, 0.21, 0.14, 0, 0.13, 0.17]]],
    ['h', [0, 0.42, 0.22], [[G, 0.27, 0.23, 0.23, 0, 0.05, 0], [L, 0.13, 0.1, 0.17, 0, 0.0, 0.15], [L, 0.1, 0.09, 0.05, -0.1, 0.0, 0.09], [L, 0.1, 0.09, 0.05, 0.1, 0.0, 0.09], [0x1f1a1c, 0.05, 0.04, 0.04, 0, 0.035, 0.235], ...eyeY(0.09, 0.118, 0.075, 0.026, 0xe8c23a), ...[-1, 1].flatMap(s => [[G, 0.1, 0.16, 0.06, s * 0.09, 0.22, -0.02, 0, 0, -s * 0.12, coneGeo], [D, 0.055, 0.1, 0.04, s * 0.09, 0.21, -0.003, 0, 0, -s * 0.12, coneGeo]])]],
    ['t', [0, 0.33, -0.22], [[G, 0.1, 0.26, 0.1, 0, -0.03, -0.1, -1.25], [L, 0.085, 0.1, 0.085, 0, -0.085, -0.25, -1.25]]], ...legs(G, D, 0.08, 0.14, 0.2, 0.075)]; } },
  pony: { mv: 'walk', P: () => { const B = 0x8a5a36, M = 0x2e2018, L = 0xc9a37a; return [
    ['b', [0, 0.26, 0], [[B, 0.24, 0.23, 0.44, 0, 0.11, 0], [B, 0.15, 0.3, 0.17, 0, 0.27, 0.19, 0.45], ...[0, 1, 2, 3, 4].map(i => [M, 0.06, 0.11, 0.09, 0, 0.41 - i * 0.065, 0.15 - i * 0.03, 0.5]), [0x7a1f1f, 0.26, 0.03, 0.22, 0, 0.235, -0.03], [0xd9b25a, 0.265, 0.012, 0.03, 0, 0.235, 0.07], [0xd9b25a, 0.265, 0.012, 0.03, 0, 0.235, -0.13], [0x4a2f1e, 0.2, 0.05, 0.17, 0, 0.265, -0.03], [0x4a2f1e, 0.2, 0.06, 0.03, 0, 0.285, -0.11], [0x3a2a1e, 0.25, 0.24, 0.03, 0, 0.11, -0.03]]],
    ['h', [0, 0.66, 0.26], [[B, 0.2, 0.2, 0.22, 0, 0.03, 0], [L, 0.14, 0.12, 0.14, 0, -0.03, 0.12], [0x4a3626, 0.018, 0.018, 0.012, -0.03, -0.02, 0.19], [0x4a3626, 0.018, 0.018, 0.012, 0.03, -0.02, 0.19], ...eyeP(0.05, 0.075, 0.09, 0.028), [B, 0.06, 0.11, 0.04, -0.075, 0.15, -0.03, 0, 0, 0.2, coneGeo], [B, 0.06, 0.11, 0.04, 0.075, 0.15, -0.03, 0, 0, -0.2, coneGeo], [M, 0.1, 0.09, 0.1, 0, 0.13, 0.04, 0.4], [M, 0.08, 0.1, 0.09, 0, 0.13, -0.06], [0x3a2a1e, 0.205, 0.025, 0.225, 0, 0.0, 0], [0x3a2a1e, 0.145, 0.025, 0.145, 0, -0.02, 0.12]]],
    ['t', [0, 0.42, -0.22], [0, 1, 2, 3].map(i => [M, 0.06, 0.26 - Math.abs(i - 1.5) * 0.03, 0.06, (i - 1.5) * 0.03, -0.08, -0.07 - (i % 2) * 0.02, 0.45, 0, (i - 1.5) * 0.08])], ...legs(B, 0x2b211c, 0.08, 0.15, 0.3, 0.075)]; } },
  dragon: { mv: 'fly', fire: true, P: () => [
    ['b', [0, 0.55, 0], [[0xd8362c, 0.28, 0.32, 0.27, 0, 0.1, 0, 0, 0, 0, softGeo(0.48)], ...[0, 1, 2, 3].map(i => [i % 2 ? 0xffd98a : 0xffe6ae, 0.19 - Math.abs(i - 1.5) * 0.02, 0.07, 0.07, 0, 0.21 - i * 0.065, 0.115 - Math.abs(i - 1.5) * 0.008]), [0xd8362c, 0.09, 0.14, 0.12, -0.09, -0.08, 0.04, -0.5], [0xd8362c, 0.09, 0.14, 0.12, 0.09, -0.08, 0.04, -0.5], [0xd8362c, 0.05, 0.13, 0.05, -0.13, 0.14, 0.09, -0.9], [0xd8362c, 0.05, 0.13, 0.05, 0.13, 0.14, 0.09, -0.9], ...[0, 1, 2].map(i => [0xffc93c, 0.03, 0.09, 0.08, 0, 0.24 - i * 0.1, -0.15, -1.2, 0, 0, coneGeo])]],
    ['h', [0, 0.84, 0.05], [[0xe0453a, 0.29, 0.25, 0.26, 0, 0.06, 0, 0, 0, 0, softGeo(0.46)], [0xe0453a, 0.19, 0.12, 0.14, 0, 0.0, 0.15], [0x5a1216, 0.02, 0.02, 0.015, -0.04, 0.035, 0.215], [0x5a1216, 0.02, 0.02, 0.015, 0.04, 0.035, 0.215], ...eyeP(0.1, 0.115, 0.08, 0.034), ...[-1, 1].flatMap(s => [[0xffc93c, 0.055, 0.17, 0.055, s * 0.085, 0.22, -0.05, -0.45, 0, -s * 0.2, coneGeo], [0xffc93c, 0.05, 0.1, 0.03, s * 0.16, 0.05, -0.05, -0.4, 0, -s * 1.2, coneGeo], [0xffffff, 0.022, 0.035, 0.022, s * 0.055, -0.06, 0.19, Math.PI, 0, 0, coneGeo]])]],
    ['t', [0, 0.52, -0.12], [[0xd8362c, 0.12, 0.2, 0.12, 0, -0.06, -0.07, 0.9], [0xd8362c, 0.08, 0.18, 0.08, 0, -0.12, -0.2, 1.4], [0xffc93c, 0.13, 0.14, 0.04, 0, -0.11, -0.32, -1.6, 0, 0, coneGeo]]],
    ['w0', [-0.08, 0.72, -0.12], null], ['w1', [0.08, 0.72, -0.12], null]] }
};
function makePet(f, k) {
  const D = PETS[k], g = new THREE.Group(), J = {};
  for (const [n, at, parts, glow] of D.P()) {
    const G = new THREE.Group(); G.position.set(at[0], at[1], at[2]); g.add(G); J[n] = G;
    if (parts) addMerged(G, 'pet-' + k + n, parts, glow ? VGLOW : VCOL, !glow);
    else { const s = n === 'w0' ? -1 : 1, W = new THREE.Group(); W.scale.set(s * 0.42, 0.42, 0.42); G.add(W); W.add(new THREE.Mesh(wingGeo('dwing'), wingMat(0xffa23c))); const b = new THREE.Mesh(figGeo, wingMat(0x8a1a1a)); b.scale.set(0.62, 0.05, 0.05); b.position.set(0.21, 0.3, 0); b.rotation.z = 0.78; W.add(b); }
  }
  g.scale.setScalar(1.15 * (D.sc || 1)); f.g.add(g); return { g, J, D, x: null, ph: Math.random() * 6, go: 0, ft: 2 };
}
const PETX = 0.8, PETZ = -0.25;
function movePet(f, dt, still) {
  const p = f.pet, g = p.g, J = p.J, mv = p.D.mv, t = performance.now() / 1000 + p.ph, F = f.g.position, px = f.petX || PETX;   // f.petX: 새 몸에서 펫이 서는 자리(춤출 때는 한 걸음 비켜요)
  if (still) { g.position.set(px, 0, f.petS || 0.1); g.rotation.y = 0; p.go = 0; }
  else {
    // 주인 옆자리를 조금 늦게 따라가요. 사람 모형의 자식이라 화면 자리를 모형 기준으로 되돌려 놓아요.
    const yaw = f.g.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw), tx = F.x + px * c + PETZ * s, tz = F.z - px * s + PETZ * c;
    if (p.x === null || Math.hypot(tx - p.x, tz - p.z) > 5) { p.x = tx; p.z = tz; p.y = F.y; p.r = yaw; }
    const k = Math.min(1, dt * 6), ox = p.x, oz = p.z; p.x = lerp(p.x, tx, k); p.z = lerp(p.z, tz, k);
    let gy = F.y; const hg = terr(p.x, p.z); if (F.y - terr(F.x, F.z) < 0.25 || hg > gy) gy = hg;   // 땅 위에서는 비탈을 따라가요
    const td = tdNow(); if (S.mode === 'play' || S.mode === 'lobby') gy = Math.max(gy, waterAt(RD, p.x, p.z, td) - 0.2); if (gy < F.y - 3) gy = F.y;
    p.y = lerp(p.y, gy, Math.min(1, dt * 10));
    const v = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, 0.001); p.go = lerp(p.go, v > 0.6 ? 1 : 0, Math.min(1, dt * 10));
    let d = (v > 0.6 ? Math.atan2(p.x - ox, p.z - oz) : yaw) - p.r; d = Math.atan2(Math.sin(d), Math.cos(d)); p.r += d * Math.min(1, dt * 8);
    const dx = p.x - F.x, dz = p.z - F.z; g.position.set(dx * c - dz * s, p.y - F.y, dx * s + dz * c); g.rotation.y = p.r - yaw;
  }
  const go = p.go, w = t * 12; g.rotation.z = 0;
  if (mv === 'walk') { if (J.l0) { J.l0.rotation.x = Math.sin(w) * 0.6 * go; J.l1.rotation.x = -Math.sin(w) * 0.6 * go; } g.position.y += Math.abs(Math.sin(w)) * 0.03 * go; }
  else if (mv === 'hop') g.position.y += Math.abs(Math.sin(t * (go > 0.5 ? 9 : 2.5))) * (0.03 + 0.12 * go);
  else if (mv === 'waddle') g.rotation.z = Math.sin(t * (go > 0.5 ? 10 : 2)) * (0.05 + 0.13 * go);
  else g.position.y += Math.sin(t * 2.2) * 0.05 + (mv === 'float' ? 0.06 : 0);
  if (J.h) { J.h.rotation.z = Math.sin(t * 1.3) * 0.08; J.h.rotation.y = Math.sin(t * 0.7) * 0.25 * (1 - go); if (J.e && mv === 'walk') { J.h.rotation.y = J.h.rotation.z = 0; } }
  if (J.t) J.t.rotation.y = Math.sin(t * (mv === 'walk' ? 9 : 3)) * 0.35;
  if (J.w0) { const a = p.D.fire ? 0.25 + Math.sin(t * 11) * 0.55 : p.D.flap ? Math.sin(t * p.D.flap) * 0.55 : mv === 'fly' ? Math.sin(t * 2) * 0.2 : 0.12 + Math.abs(Math.sin(t * (go > 0.5 ? 14 : 2))) * (0.15 + 0.5 * go); if (p.D.fire) { J.w0.rotation.set(0, a, 0); J.w1.rotation.set(0, -a, 0); } else { J.w0.rotation.z = -a; J.w1.rotation.z = a; } }
  if (p.D.fire && !still) { p.ft -= dt; if (p.ft < 0) { p.ft = p.ft < -0.5 ? 3 + Math.random() * 3 : p.ft; puff(p.x + Math.sin(p.r) * 0.45, p.y + 0.95, p.z + Math.cos(p.r) * 0.45, 1, 'ember', 0.4, 0.2, 0.09, 0); } }
}
// ---- 오라: 몸 둘레를 늘 도는 빛 (모양뿐) ----
const VGLOW2 = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
const ringGeo = (r, w) => { const k = 'r' + r + ':' + w; let g = ORBG.get(k); if (!g) { g = new THREE.TorusGeometry(r, w, 5, 36).rotateX(HP); ORBG.set(k, g); } return g; };
// 몸을 감아 오르는 나선에 조각 n 개를 놓아요
const helix = (n, turns, r, sh, cols, sz, off) => Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n, a = u * turns * 6.283 + off, s = sz * (0.75 + 0.5 * hash2(i, 7)); return [cols[i % cols.length], s, s, s, Math.sin(a) * r, 0.12 + u * 1.75, Math.cos(a) * r, hash2(i, 1) * 1.2 - 0.6, a, hash2(i, 2) * 6, FXG[sh]]; });
function makeAura(f, k) {
  const A = new THREE.Group(); f.g.add(A); f.aura = A;
  const put = (n, list) => { const G = new THREE.Group(); A.add(G); addMerged(G, 'aura-' + k + n, list, VGLOW2, false); return G; };
  if (k === 'ring') {
    const L = [0, 1, 2].map(i => put(i, [[[0xffd84a, 0xfff3b0, 0xffb52e][i], 1, 1, 1, 0, 0, 0, 0, 0, 0, ringGeo(0.62, 0.02)], ...Array.from({ length: 6 }, (_, j) => { const a = j / 6 * 6.283; return [0xffffff, 0.1, 0.1, 0.1, Math.sin(a) * 0.62, 0, Math.cos(a) * 0.62, 0, a, 0, FXG.sparkle]; })]));
    addAnim(f, t => L.forEach((G, i) => { const u = (t * 0.32 + i / 3) % 1, s = Math.min(1, u * 5, (1 - u) * 5); G.position.y = 0.06 + u * 1.85; G.scale.set(s, 1, s); G.rotation.y = t * (i % 2 ? -1.2 : 1.2); }));
  } else if (k === 'petal' || k === 'snow') {
    const P = k === 'petal', c = P ? [0xffb3d0, 0xffd9e8, 0xff8fb8] : [0xffffff, 0xbfe9ff, 0xe4f7ff], sh = P ? 'petal' : 'flake';
    const a = put(0, helix(16, 1.5, 0.68, sh, c, P ? 0.17 : 0.16, 0)), b = put(1, helix(12, 1.2, 0.52, sh, c, 0.12, 2)), g = put(2, P ? [[0xffd9e8, 1, 1, 1, 0, 0, 0, 0, 0, 0, ringGeo(0.6, 0.012)], [0xff8fb8, 1, 1, 1, 0, 0.02, 0, 0, 0, 0, ringGeo(0.7, 0.01)]] : [[0xbfe9ff, 1, 1, 1, 0, 0, 0, 0, 0, 0, ringGeo(0.62, 0.016)], ...Array.from({ length: 6 }, (_, j) => [0xe4f7ff, 0.02, 0.02, 1.0, 0, 0, 0, 0, j / 6 * 3.1416, 0, figGeo])]);
    g.position.y = 0.05; addAnim(f, t => { a.rotation.y = t * 1.5; a.position.y = Math.sin(t * 1.3) * 0.08; b.rotation.y = -t * 1.1; b.position.y = Math.cos(t * 1.1) * 0.08; g.rotation.y = t * 0.5; });
  } else if (k === 'bolt') {
    const Z = (n, r, off, s) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + off; return [i % 2 ? 0x8fe6ff : 0xffe14d, 0.34 * s, 0.62 * s, 1, Math.sin(a) * r, 0.45 + 0.8 * hash2(i, 3 + n), Math.cos(a) * r, 0, a, (i % 2 ? 0.3 : -0.3), FXG.zap]; });
    const a = put(0, Z(5, 0.72, 0, 1)), b = put(1, Z(4, 0.6, 0.6, 0.75)), g = put(2, [[0x8fe6ff, 1, 1, 1, 0, 0, 0, 0, 0, 0, ringGeo(0.66, 0.018)], [0xffe14d, 1, 1, 1, 0, 0.03, 0, 0, 0, 0, ringGeo(0.54, 0.012)]]);
    g.position.y = 0.05; addAnim(f, t => { a.rotation.y = t * 1.8; b.rotation.y = -t * 2.3; a.scale.y = 1 + 0.12 * Math.sin(t * 6); b.scale.y = 1 + 0.12 * Math.cos(t * 5); const s = 1 + 0.06 * Math.sin(t * 5); g.scale.set(s, 1, s); });
  } else if (k === 'fire') {
    const Fl = (n, r, off, s) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + off, x = Math.sin(a) * r, z = Math.cos(a) * r, h = s * (0.8 + 0.5 * hash2(i, n)); return [[0xf0401a, 0.2, h, 0.2, x, h / 2, z, 0, 0, 0, coneGeo], [0xff8a1e, 0.15, h * 0.72, 0.15, x * 1.08, h * 0.36, z * 1.08, 0, 0, 0, coneGeo], [0xffd23c, 0.1, h * 0.46, 0.1, x * 1.15, h * 0.23, z * 1.15, 0, 0, 0, coneGeo]]; }).flat();
    const a = put(0, Fl(7, 0.6, 0, 0.5)), b = put(1, Fl(7, 0.62, 0.45, 0.36)), c = put(2, helix(14, 2, 0.62, 'flame', [0xff7a2a, 0xffc93c, 0xff4d2a], 0.15, 0));
    addAnim(f, t => { a.scale.y = 1 + 0.18 * Math.sin(t * 8); b.scale.y = 1 + 0.22 * Math.sin(t * 9.5 + 2); a.rotation.y = t * 0.6; b.rotation.y = t * 0.6; c.rotation.y = -t * 1.6; });
  } else if (k === 'rainb') {
    const RC = [0xff5a5a, 0xff9f43, 0xffe14d, 0x6fdc7a, 0x4fb3ff, 0xa57bff], a = put(0, RC.map((c, i) => [c, 1, 1, 1, 0, 0, 0, 0, 0, 0, ringGeo(0.98 - i * 0.052, 0.024)])), b = put(1, helix(12, 1, 0.8, 'sparkle', [0xffffff, 0xfff3b0], 0.13, 0));
    a.position.y = 0.95; a.rotation.order = 'YXZ'; addAnim(f, t => { a.rotation.set(0.32 + 0.08 * Math.sin(t * 1.4), t * 0.9, 0); b.rotation.y = -t; });
  } else if (k === 'galaxy') {
    const L = []; for (let i = 0; i < 64; i++) { const u = (i >> 1) / 32, a = (i & 1) * 3.1416 + u * 4.6, r = 0.16 + u * 0.86 + (hash2(i, 5) - 0.5) * 0.1, s = 0.24 - u * 0.06 + 0.06 * hash2(i, 6); L.push([[0xfff3d0, 0xffa8ec, 0xb48cff, 0x6f9dff, 0x7fe3ff][Math.min(4, Math.floor(u * 5))], s, s, s, Math.sin(a) * r, (hash2(i, 8) - 0.5) * 0.05, Math.cos(a) * r, -HP, 0, hash2(i, 9) * 6, i % 4 ? FXG.sparkle : FXG.star5]); }
    const a = put(0, L), b = put(1, helix(14, 1.6, 0.66, 'sparkle', [0xffffff, 0xb48cff, 0x7fe3ff], 0.13, 0)), P = [[0.86, 0.075, 0xffb070, 1.1, 0.5], [0.74, 0.055, 0x6fd8ff, -1.5, 1.35]].map(([r, s, c, v, y], i) => { const G = put(2 + i, [[c, s, s, s, r, 0, 0, 0, 0, 0, ballGeo], ...(i ? [] : [[0xffe9b0, 0.12, 0.12, 0.12, r, 0, 0, 0.45, 0, 0.2, haloGeo]])]); G.position.y = y; return [G, v]; });
    a.position.y = 0.09; addAnim(f, t => { a.rotation.y = t * 0.9; b.rotation.y = t * 0.6; for (const [G, v] of P) G.rotation.y = t * v; });
  }
}

// ---- 춤: 대기실·판 중에는 1~0 키나 춤 단추로 (움직이면 멈춰요) ----
function poseDance(f, id, t) {
  const b = f.b, { aL, aR, lL, lR, head: H, torso: T } = f, S1 = Math.sin, arms = (l, r) => { aL.rotation.z = -l; aR.rotation.z = r; };
  aL.rotation.x = aR.rotation.x = lL.rotation.x = lR.rotation.x = 0; aL.position.z = 0; aL.scale.y = 1;
  if (id === 'yay') { const h = Math.abs(S1(t * 6)); b.position.y = h * 0.2; const a = 2.55 + 0.3 * S1(t * 12); arms(a, a); lL.rotation.z = -0.22 * h; lR.rotation.z = 0.22 * h; H.rotation.z = S1(t * 6) * 0.12; }
  else if (id === 'duck') { const s = S1(t * 5.5), a = 0.75 + 0.45 * S1(t * 11); arms(a, a); b.rotation.z = s * 0.2; b.position.y = Math.abs(s) * 0.05; lL.rotation.x = Math.max(0, s) * -0.6; lR.rotation.x = Math.max(0, -s) * -0.6; H.rotation.x = 0.12 + 0.15 * S1(t * 11); H.rotation.z = -s * 0.2; }
  else if (id === 'robot') {
    // [몸 방향, 왼팔 앞, 왼팔 옆, 오른팔 앞, 오른팔 옆, 머리]. 한 자세에서 다음 자세로 뚝뚝 끊어 움직여요
    const P = [[0.5, -1.57, 0, 0, 0.3, -0.5], [0.5, -2.9, 0, -1.57, 0, 0.5], [-0.5, 0, 0.3, -1.57, 0, 0.5], [-0.5, -1.57, 0, -2.9, 0, -0.5], [0, 0, 1.57, 0, 1.57, 0], [0, 0, 2.7, 0, 0.5, 0.6], [0, 0, 0.5, 0, 2.7, -0.6]];
    const u = t * 2.3, i = Math.floor(u), k = sm((u - i) * 4), q = P[i % 7], o = P[(i + 6) % 7], v = q.map((c, j) => lerp(o[j], c, k)); b.rotation.y = v[0]; aL.rotation.x = v[1]; aR.rotation.x = v[3]; arms(v[2], v[4]); H.rotation.y = v[5]; b.position.y = -0.0 + 0.03 * S1(Math.min(1, (u - i) * 4) * Math.PI); }
  else if (id === 'spin') { b.rotation.y = t * 7; b.position.y = 0.05 + 0.05 * S1(t * 3); const a = 2.75 + 0.15 * S1(t * 3); arms(a, a); lR.rotation.x = 0.75 + 0.15 * S1(t * 3); lR.rotation.z = 0.25; }
  else if (id === 'disco') { const s = S1(t * 5), up = Math.floor(t * 5 / 6.283 / 2) % 2; b.rotation.z = s * 0.1; b.rotation.y = s * 0.3; T.rotation.y = s * 0.25; b.position.y = Math.abs(S1(t * 5)) * 0.05; const hi = 2.35 + 0.25 * s, lo = 0.7 + 0.15 * s; if (up) { arms(hi, lo); aR.rotation.x = -0.5; } else { arms(lo, hi); aL.rotation.x = -0.5; } lL.rotation.z = -0.18; lR.rotation.z = 0.18; lL.rotation.x = Math.max(0, s) * -0.5; lR.rotation.x = Math.max(0, -s) * -0.5; H.rotation.z = (up ? 1 : -1) * 0.18; }
  else if (id === 'ldance') {
    // 오른손을 이마에 대고(손가락은 안 그림) 왼손은 몸 앞 아래쪽에 모은 채, 통통 뛰며 다리를 좌우로 번갈아 차요
    const s = S1(t * 7.5), k = Math.sign(s) * Math.sqrt(Math.abs(s)), l = Math.max(0, -k), r = Math.max(0, k);
    b.position.set(-k * 0.07, Math.abs(s) * 0.13, 0); b.rotation.z = k * 0.13; b.rotation.y = -k * 0.12;
    lL.rotation.set(-0.45 * l, 0, -0.85 * l); lR.rotation.set(-0.45 * r, 0, 0.85 * r);
    aR.rotation.set(-2.19, 0, -0.456); aL.position.z = 0.14; aL.scale.y = 1.3; aL.rotation.set(-0.2, 0, 0.53 + 0.04 * k); H.rotation.z = -k * 0.1; }
  else if (id === 'horse') {
    // 두 손을 모아 고삐를 잡고 다리를 번갈아 들며 뛰어요. 네 박자마다 오른팔을 머리 위로 돌려요
    const w = t * 7, s = S1(w), l = Math.max(0, s), q = Math.max(0, -s), up = Math.floor(w / 6.283 / 2) % 2, h = Math.abs(S1(w));
    b.position.y = h * 0.12; b.rotation.y = s * 0.12; b.rotation.z = s * 0.06; H.rotation.x = 0.1 * S1(w * 2);
    lL.rotation.set(-0.95 * l, 0, -0.16); lR.rotation.set(-0.95 * q, 0, 0.16);
    const y = -1.2 + 0.18 * S1(w * 2); aL.rotation.set(y, 0, 0.32); if (up) aR.rotation.set(-2.85 + 0.35 * Math.cos(w * 2), 0, 0.35 * S1(w * 2)); else aR.rotation.set(y, 0, -0.32); }
  else if (id === 'floss') {
    // 곧게 편 두 팔을 같은 쪽으로 흔들고 엉덩이는 반대로 가요. 팔은 몸 앞과 뒤를 번갈아 지나요
    const w = t * 8, c = S1(w), k = Math.sign(c) * Math.pow(Math.abs(c), 0.6), side = v => { const u = v / 6.283, n = Math.floor(u), p = u - n, d = n % 2 ? 0.6 : -0.6; return p < 0.5 ? d : lerp(d, -d, sm((p - 0.5) * 2)); };   // 팔이 몸 바깥에 있을 때만 앞뒤를 바꿔서 몸을 뚫지 않아요
    aL.rotation.set(side(w), 0, k * 0.95); aR.rotation.set(side(w + 3.1416), 0, k * 0.95);
    b.position.x = -k * 0.09; b.rotation.z = k * 0.09; T.rotation.z = -k * 0.05; H.rotation.z = -k * 0.09; lL.rotation.z = lR.rotation.z = -k * 0.13; }
  else if (id === 'headspin') {
    // 몸을 뒤집어 머리로 서서 팽이처럼 돌아요
    const k = sm(Math.min(1, t / 0.5)), r = k * Math.PI, v = Math.max(0, t - 0.4);
    b.rotation.set(r, v * 9, 0); b.position.set(0, 0.95 * (1 - Math.cos(r)), -0.95 * S1(r));
    const o = 0.55 + 0.3 * S1(t * 3); lL.rotation.set(-0.35 * k, 0, -o * k); lR.rotation.set(0.35 * k, 0, o * k); arms(1.15 * k, 1.15 * k); }
  else if (id === 'flip') {
    const u = (t % 1.9) / 1.9; let y = 0, r = 0, a = 0.3;
    if (u < 0.18) { const k = S1(u / 0.18 * Math.PI); y = 0; lL.rotation.x = lR.rotation.x = 0; a = 0.3 + k * 0.3; aL.rotation.x = aR.rotation.x = k * 0.9; b.rotation.x = 0; }
    else if (u < 0.62) { const k = (u - 0.18) / 0.44; y = 1.15 * 4 * k * (1 - k); r = -sm(k) * 6.283; const tuck = S1(k * Math.PI); lL.rotation.x = lR.rotation.x = -1.5 * tuck; aL.rotation.x = aR.rotation.x = -2.4 * (1 - tuck) - 1.2 * tuck; a = 0.2; }
    else { const k = Math.min(1, (u - 0.62) / 0.1); a = lerp(0.2, 2.5, k) + 0.12 * S1(t * 14) * k; H.rotation.z = 0.12 * S1(t * 7) * k; }
    // 몸 가운데(높이 0.95)를 축으로 돌아요
    b.rotation.x = r; b.position.set(0, y + 0.95 * (1 - Math.cos(r)), -0.95 * S1(r)); arms(a, a); }
}
// 꾸미기 움직임(날개·꼬리·반짝이·펫). still 은 상점 미리 보기
function figAnim(f, moving, air, dt, still) {
  if (f.anim) { const t = performance.now() / 1000; for (const a of f.anim) a(t, moving, air); }
  if (f.pet) movePet(f, dt, still);
  if (f.spin) f.spin.rotation.y += dt * (moving || air ? 22 : 7);
  if (f.wings) { f.wingT = (f.wingT || 0) + dt * (air ? 14 : moving ? 6 : 2.5); const a = Math.sin(f.wingT) * (air ? 0.45 : 0.15); for (const G of f.wings) G.rotation.y = G.userData.base + G.userData.sx * a; }
  if (f.props) { for (const r of f.props) r.rotation.y += dt * 40; f.drone.position.y = f.drone.userData.y0 + Math.sin(performance.now() / 400) * 0.05; }
  if (f.tail) { f.tailT = (f.tailT || 0) + dt * (moving ? 9 : 3); f.tail.rotation.z = Math.sin(f.tailT) * 0.3; }
  if (f.twk) { const t = performance.now() / 1000; GOLDB.emissiveIntensity = 1 + 0.6 * Math.sin(t * 2.4); for (const g of f.twk) { const k = Math.max(0, Math.sin(t * 2.1 + g.userData.ph)) ** 6; g.scale.setScalar(k * 1.3 + 0.001); g.rotation.z = t * 1.5 + g.userData.ph; } }
}
function figFx(f, x, y, z, moving, air, dt) {
  figAnim(f, moving, air, dt);
  if (!f.fx && !f.jet && !f.emb) return;
  f.fxT -= dt; if (f.fxT > 0) return; f.fxT = 0.11;
  if (f.emb && (moving || Math.random() < 0.4)) puff(x, y + 1.1, z, 1, 'ember', 0.7, 0.4, 0.1, 0.6);
  if (f.jet && air) puff(x, y + 0.75, z, 1, 'ember', 0.5, -2.5, 0.14, 2);
  if (f.fx && moving && !air) for (let i = FXK[f.fx][6] || 1; i > 0; i--) fxPuff(f.fx, x, y + 0.1, z);
}
// 판이 끝났을 때 코인: 생존 100, 헬기로 생존 200 (혼자 하기는 절반)
function payCoins(m, heliWin) {
  const key = (S.code || 'solo') + ':' + m.round + ':' + m.seed; if (SAVE.paid === key) return 0;
  const n = (heliWin ? 200 : 100) * (solo ? 0.5 : 1);
  SAVE.coins += n; SAVE.paid = key; saveNow(); return n;
}

// ---- 상점 창 ----
const shop = { open: false, cat: 'hair', sel: '', r: null, scene: null, cam: null, fig: null, look: '' };
// 새 몸(newbody.js)에 넘겨주는 것: 색, 재질, 모양, 움직이는 장식
export const bodyKit = () => ({ isFem: s => String(s || '').split(',')[9] === 'f', colorOf: c => c && c.isColor ? c.clone() : colorOf(c || 0), hairColor, matOf, MATS, figGeo, softGeo, coneGeo, ballGeo, torusGeo, haloGeo, cylGeo, octGeo, starGeo, GOLD, GOLDB, GOLDL, STEEL, CRYS, ICE, GALM, HELMG, FAIRY, TWK,
  VCOL, VCOLP, VGLOW, VGLOW2, VLAVA: new THREE.MeshBasicMaterial({ color: 0xff7a20 }), wingGeo, wingMat, glowMat, addWings, addAnim, addTwinks, flameAt, orbitGeo, makePet, makeAura, figLabel, scene });
export { makeFigure, femFigure, poseFigure, figAnim, dropFigure, skinStr, SAVE, SHOP, COVX, bx, matOf, softGeo, coneGeo, cylGeo, ballGeo, GOLD, GOLDB, GOLDL, STEEL, HCOLS, HKEYS, HAIRFIX };
