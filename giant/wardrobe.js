// 거인의 습격 · 꾸미기 (성벽 수비대 옷장)
// 물건 목록과 구매 기록은 재난에서 살아남기, 폭탄돌리기와 함께 써요(../closet/items.js). 보석과 입은 모습은 이 게임 것(giant-save)
// 몸은 ../closet/newbody.js 를 이 게임 비율(shape: 'B')로 옮긴 것이에요.
// 새 몸을 못 불러오거나 주소에 ?oldbody 를 붙이면 예전 각진 모형(figure.js + 이 파일의 hat·body·back)이 나와요. 예전 모형에는 없는 꾸미기도 있어요.
import * as THREE from '../closet/three.module.min.js';
import { SHOP, shopFor, OWN, DANCES, danceKey, danceOf, ALL, CATS as SK, CATS2, fromGiant } from '../closet/items.js?v=2';
import { makeFigure, femFigure, KIT, COVX, bx, matOf, softGeo, coneGeo, cylGeo, ballGeo, GOLD, GOLDB, GOLDL, STEEL, HCOLS, HKEYS, HAIRFIX } from './figure.js?v=13';

export const WSHOP = shopFor('gem');
export const CATS = [...ALL, 'dance'], CAT_NAME = { dance: '춤', hat: '모자', body: '옷', back: '등', fx: '발자국', face: '얼굴', hair: '머리', pet: '펫', aura: '오라' };
export { HCOLS, HKEYS, HAIRFIX, OWN, DANCES, danceKey, danceOf };
const has = (on, c) => (on[c] && SHOP[c][on[c]] ? on[c] : '');
export const skinStr = (on, hc, gen) => SK.map(c => has(on, c)).join(',') + ',' + (hc || '') + ',' + CATS2.map(c => has(on, c)).join(',') + (gen === 'f' ? ',f' : '');   // 10번째 칸: 여자 체형이면 f
// 예전 기록을 지금 목록에 맞춰요: 이 게임에서만 모양이 달랐던 것(사냥개, 검은 고양이 등)의 이름을 한 번 바꾸고, 안 산 것은 벗어요
export function fixWear(w) {
  if (w.v !== 2) { for (const c of ALL) if (w.on[c]) w.on[c] = fromGiant(c + ':' + w.on[c]).slice(c.length + 1); w.v = 2; }
  OWN.strip(w.on);
}

// 머리를 덮는 투구(머리카락 윗부분을 얇게)
for (const k of ['bandana', 'leather', 'archer', 'hood', 'helm', 'chain', 'plume', 'viking', 'great', 'skull', 'ghelm', 'lava', 'thunder']) COVX.add(k);

const LM = (c, e) => new THREE.MeshLambertMaterial({ color: c, emissive: e || 0, flatShading: true });
const DSTEEL = new THREE.MeshPhongMaterial({ color: 0x6a7482, specular: 0xcccccc, shininess: 60, flatShading: true }), BONE = LM(0xe8e0cc), LEATH = LM(0x7a5230), LEATH2 = LM(0x5a3a1c), WOODM = LM(0x9a6b3c), WOOD2 = LM(0x7a5028);
const ROCK = LM(0x2a2220), LAVA = new THREE.MeshBasicMaterial({ color: 0xff7a20 }), NAVY = new THREE.MeshPhongMaterial({ color: 0x1c2a52, specular: 0x8899cc, shininess: 60, flatShading: true }), ZAP = new THREE.MeshBasicMaterial({ color: 0xfff060 }), GLOW = new THREE.MeshBasicMaterial({ color: 0xffe9a0 });
const SG = softGeo(0.3), SG2 = softGeo(0.42);

function hat(f, id) {
  const H = f.HT, dome = (m, w = 0.43, h = 0.22, y = 0.33) => bx(H, m, w, h, w, 0, y, 0, 0, 0, 0, SG), rim = (m, w = 0.45, y = 0.24, h = 0.045) => bx(H, m, w, h, w, 0, y, 0);
  switch (id) {
    case 'bandana': dome(0xc23a2e, 0.42, 0.18, 0.33); rim(0xa02c22, 0.43, 0.26, 0.05); bx(H, 0xc23a2e, 0.1, 0.07, 0.06, 0.1, 0.25, -0.23, 0, 0, 0.5); bx(H, 0xc23a2e, 0.06, 0.16, 0.04, 0.14, 0.17, -0.24, 0.2, 0, 0.3); for (const x of [-0.1, 0.02, 0.13]) bx(H, 0xffffff, 0.035, 0.035, 0.01, x, 0.33, 0.214); break;
    case 'leather': dome(LEATH, 0.43, 0.22, 0.33); for (const s of [-1, 1]) bx(H, LEATH2, 0.05, 0.22, 0.2, s * 0.2, 0.15, -0.01, 0, 0, 0, SG2); bx(H, LEATH2, 0.44, 0.04, 0.44, 0, 0.3, 0); bx(H, 0xd8b060, 0.05, 0.05, 0.02, 0, 0.3, 0.223); break;
    case 'archer': bx(H, 0x3f7a3a, 0.46, 0.06, 0.5, 0, 0.3, 0.02); bx(H, 0x3f7a3a, 0.36, 0.16, 0.4, 0, 0.39, -0.02, -0.12, 0, 0, SG); bx(H, 0x35682f, 0.2, 0.05, 0.2, 0, 0.3, 0.26, 0, Math.PI / 4, 0); bx(H, 0xd23a2e, 0.03, 0.28, 0.07, 0.19, 0.48, -0.06, -0.5, 0, -0.2); bx(H, 0xffffff, 0.02, 0.1, 0.05, 0.2, 0.6, -0.14, -0.5, 0, -0.2); break;
    case 'hood': dome(0x2f4a38, 0.46, 0.26, 0.31); bx(H, 0x2f4a38, 0.44, 0.34, 0.1, 0, 0.16, -0.2, 0, 0, 0, SG); for (const s of [-1, 1]) bx(H, 0x2f4a38, 0.06, 0.3, 0.3, s * 0.21, 0.16, -0.04, 0, 0, 0, SG2); bx(H, 0x2f4a38, 0.16, 0.2, 0.16, 0, 0.42, -0.2, -0.9, 0, 0, coneGeo); bx(H, 0x24382a, 0.46, 0.04, 0.05, 0, 0.3, 0.215); break;
    case 'helm': dome(STEEL); rim(DSTEEL); bx(H, DSTEEL, 0.05, 0.2, 0.03, 0, 0.19, 0.215); bx(H, DSTEEL, 0.06, 0.22, 0.44, 0, 0.36, 0, 0, 0, 0, SG2); break;
    case 'chain': dome(0x8a929c, 0.43, 0.2, 0.33); bx(H, 0x8a929c, 0.44, 0.38, 0.1, 0, 0.14, -0.19, 0, 0, 0, SG); for (const s of [-1, 1]) bx(H, 0x8a929c, 0.06, 0.34, 0.28, s * 0.205, 0.14, -0.04, 0, 0, 0, SG2); bx(H, 0x767e88, 0.44, 0.07, 0.07, 0, -0.01, 0.16, 0, 0, 0, SG2); rim(DSTEEL, 0.44, 0.3, 0.03); break;
    case 'plume': dome(STEEL); rim(DSTEEL); bx(H, DSTEEL, 0.05, 0.2, 0.03, 0, 0.19, 0.215); for (let i = 0; i < 6; i++) bx(H, 0xd23a2e, 0.07, 0.14 + Math.sin(i / 5 * Math.PI) * 0.1, 0.09, 0, 0.5 + Math.sin(i / 5 * Math.PI) * 0.03, 0.17 - i * 0.075, 0, 0, 0, SG2); break;
    case 'viking': dome(DSTEEL); rim(0x5a4634, 0.45, 0.25, 0.06); bx(H, 0x5a4634, 0.06, 0.2, 0.44, 0, 0.36, 0, 0, 0, 0, SG2); for (const s of [-1, 1]) { bx(H, BONE, 0.1, 0.16, 0.1, s * 0.25, 0.36, 0, 0, 0, s * -1.2, cylGeo); bx(H, BONE, 0.09, 0.2, 0.09, s * 0.33, 0.47, 0, 0, 0, s * -0.3, coneGeo); } break;
    case 'great': bx(H, STEEL, 0.44, 0.46, 0.44, 0, 0.2, 0, 0, 0, 0, softGeo(0.18)); bx(H, 0x14161a, 0.3, 0.035, 0.02, 0, 0.21, 0.222); bx(H, DSTEEL, 0.04, 0.34, 0.03, 0, 0.17, 0.224); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) bx(H, 0x14161a, 0.02, 0.05, 0.02, s * (0.07 + k * 0.035), 0.1, 0.222); bx(H, GOLD, 0.46, 0.03, 0.46, 0, 0.42, 0); bx(H, 0x2f6fb0, 0.06, 0.22, 0.2, 0, 0.53, -0.06, -0.3, 0, 0, SG2); break;
    case 'laurel': for (let i = 0; i < 12; i++) { const a = -2.5 + i / 11 * 5, s = i < 6 ? 1 : -1; bx(H, GOLDL, 0.035, 0.1, 0.06, Math.sin(a) * 0.2, 0.33 + Math.abs(i - 5.5) * 0.004, -Math.cos(a) * 0.2, 0.5, -a, s * 0.4); } break;
    case 'skull': dome(BONE, 0.45, 0.25, 0.33); for (const s of [-1, 1]) { bx(H, 0x1a1614, 0.09, 0.08, 0.02, s * 0.09, 0.37, 0.215, 0, 0, s * 0.2); bx(H, BONE, 0.06, 0.2, 0.12, s * 0.21, 0.16, 0.06); bx(H, BONE, 0.07, 0.2, 0.07, s * 0.2, 0.5, -0.05, -0.3, 0, s * -0.5, coneGeo); } for (let k = 0; k < 5; k++) bx(H, BONE, 0.045, 0.07, 0.03, -0.12 + k * 0.06, 0.25, 0.21); bx(H, 0x1a1614, 0.04, 0.05, 0.02, 0, 0.3, 0.216); break;
    case 'ghelm': dome(GOLDB); rim(GOLDL); bx(H, GOLDL, 0.05, 0.2, 0.03, 0, 0.19, 0.215); bx(H, GOLDL, 0.06, 0.24, 0.44, 0, 0.36, 0, 0, 0, 0, SG2); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) bx(H, 0xffffff, 0.02, 0.2 - k * 0.04, 0.09, s * 0.235, 0.4 + k * 0.03, -0.04 - k * 0.07, -0.7 - k * 0.2, 0, 0); bx(H, 0xd23a2e, 0.06, 0.06, 0.03, 0, 0.36, 0.215, 0, 0, Math.PI / 4); break;
    case 'lava': dome(ROCK, 0.45, 0.25, 0.33); for (const [x, y, z, r] of [[0.1, 0.36, 0.224, 0.5], [-0.08, 0.32, 0.224, -0.7], [0.226, 0.36, 0.02, 0.3], [-0.226, 0.34, -0.06, -0.4], [0, 0.34, -0.226, 0.6]]) bx(H, LAVA, Math.abs(x) > 0.2 ? 0.015 : 0.14, 0.025, Math.abs(x) > 0.2 ? 0.14 : 0.015, x, y, z, 0, 0, r); for (const [x, z, h] of [[0, 0, 0.2], [0.1, -0.08, 0.13], [-0.1, 0.06, 0.12], [0.02, 0.12, 0.1]]) bx(H, LAVA, 0.09, h, 0.09, x, 0.45 + h / 2, z, 0, 0, 0, coneGeo); for (const s of [-1, 1]) bx(H, ROCK, 0.09, 0.2, 0.09, s * 0.23, 0.44, -0.02, 0, 0, s * -0.5, coneGeo); break;
    case 'thunder': dome(NAVY, 0.45, 0.24, 0.33); rim(GOLDL, 0.46, 0.24, 0.04); for (const s of [-1, 1]) { bx(H, ZAP, 0.03, 0.16, 0.08, s * 0.24, 0.45, 0, 0, 0, s * -0.5); bx(H, ZAP, 0.03, 0.14, 0.07, s * 0.3, 0.56, -0.04, 0, 0, s * 0.3); bx(H, ZAP, 0.03, 0.1, 0.05, s * 0.3, 0.66, 0, 0, 0, s * -0.4); } bx(H, ZAP, 0.05, 0.1, 0.02, 0.02, 0.38, 0.226, 0, 0, 0.5); bx(H, ZAP, 0.05, 0.1, 0.02, -0.02, 0.3, 0.226, 0, 0, 0.5); break;
  }
}

// 옷: 몸통·팔·다리 색을 바꾸고 장식을 붙여요
function body(f, id) {
  const T = f.torso, set = (t, a, p) => { const m = x => typeof x === 'number' ? matOf(x) : x; f.torso.children[0].material = m(t); f.aL.children[0].material = f.aR.children[0].material = m(a); if (p != null) f.lL.children[0].material = f.lR.children[0].material = m(p); };
  const belt = (c, buckle) => { bx(T, c, 0.545, 0.07, 0.33, 0, 0.06, 0);   /* 띠는 다른 조각보다 살짝 두껍게: 같은 면에 겹치면 깜빡여요 */ if (buckle) bx(T, buckle, 0.09, 0.08, 0.02, 0, 0.06, 0.165); };
  const pauld = (m, s = 0.24) => { for (const k of [f.aL, f.aR]) bx(k, m, s, 0.13, s + 0.03, 0, -0.03, 0, 0, 0, 0, SG); };
  const bracer = m => { for (const k of [f.aL, f.aR]) bx(k, m, 0.18, 0.16, 0.2, 0, -0.42, 0); };
  const boots = m => { for (const k of [f.lL, f.lR]) bx(k, m, 0.24, 0.24, 0.27, 0, -0.63, 0.01); };
  switch (id) {
    case 'tunic': set(0x2f5f9a, 0x2f5f9a, 0x4a4038); bx(T, 0xf0ead8, 0.1, 0.5, 0.31, 0, 0.33, 0); bx(T, 0xf0ead8, 0.36, 0.1, 0.31, 0, 0.42, 0); belt(LEATH2, 0xd8b060); boots(LEATH2); break;
    case 'scout': set(0x35543c, 0x35543c, 0x4a4038); bx(T, 0x8a3a2a, 0.56, 0.12, 0.36, 0, 0.58, 0, 0, 0, 0, SG2); bx(T, 0x8a3a2a, 0.1, 0.3, 0.04, 0.14, 0.42, 0.16, 0, 0, -0.15); belt(LEATH); boots(LEATH2); bx(T, LEATH, 0.1, 0.12, 0.06, -0.18, 0.08, 0.17); break;
    case 'archer': set(0x4f7a40, 0xe0d2b0, 0x5a4634); bx(T, LEATH2, 0.07, 0.72, 0.32, 0, 0.32, 0, 0, 0, 0.75); belt(LEATH, 0xd8b060); bracer(LEATH); boots(LEATH2); bx(T, 0x3f6a34, 0.545, 0.1, 0.33, 0, 0.59, 0); break;
    case 'smith': set(0xe0d2b0, 0xe0d2b0, 0x4a4038); bx(T, LEATH2, 0.4, 0.56, 0.03, 0, 0.26, 0.16); bx(T, LEATH2, 0.05, 0.14, 0.32, -0.14, 0.58, 0); bx(T, LEATH2, 0.05, 0.14, 0.32, 0.14, 0.58, 0); bx(T, LEATH, 0.14, 0.12, 0.03, 0, 0.14, 0.18); bracer(0x3a3028); bx(f.lL, LEATH2, 0.4, 0.3, 0.03, 0.14, -0.14, 0.13); boots(0x3a3028); break;
    case 'leather': set(LEATH, 0xd8c8a8, 0x4a4038); pauld(LEATH2, 0.22); for (const s of [-1, 1]) bx(T, LEATH2, 0.07, 0.6, 0.32, s * 0.14, 0.33, 0); belt(LEATH2, 0xb0b8c4); bracer(LEATH2); boots(LEATH2); for (let k = 0; k < 3; k++) bx(T, 0xb0b8c4, 0.03, 0.03, 0.02, 0, 0.2 + k * 0.14, 0.165); break;
    case 'herald': set(0xd9a520, 0xd9a520, 0x8a2a24); bx(T, 0xb03a30, 0.26, 0.62, 0.31, 0.13, 0.31, 0); f.aR.children[0].material = matOf(0xb03a30); belt(0x2a2420, GOLD); bx(T, 0xffffff, 0.56, 0.08, 0.34, 0, 0.6, 0); bx(T, GOLD, 0.1, 0.1, 0.02, -0.13, 0.4, 0.165, 0, 0, Math.PI / 4); boots(0x2a2420); break;
    case 'wood': set(WOODM, 0x6a5a48, 0x4a4038); for (let k = 0; k < 4; k++) { bx(T, k % 2 ? WOOD2 : WOODM, 0.13, 0.5, 0.03, -0.195 + k * 0.13, 0.34, 0.165); bx(T, k % 2 ? WOODM : WOOD2, 0.13, 0.5, 0.03, -0.195 + k * 0.13, 0.34, -0.165); } for (const y of [0.2, 0.48]) bx(T, 0xd8c8a0, 0.55, 0.035, 0.36, 0, y, 0); pauld(WOOD2, 0.22); belt(LEATH2); boots(LEATH2); break;
    case 'chainm': set(0x8a929c, 0x8a929c, 0x5a5a60); bx(T, 0xb03a30, 0.34, 0.66, 0.315, 0, 0.3, 0); bx(T, GOLD, 0.12, 0.12, 0.02, 0, 0.4, 0.165, 0, 0, Math.PI / 4); belt(LEATH2, 0xb0b8c4); bx(T, 0x8a929c, 0.54, 0.14, 0.32, 0, -0.06, 0); bracer(LEATH2); boots(LEATH2); break;
    case 'plate': set(STEEL, STEEL, DSTEEL); bx(T, DSTEEL, 0.04, 0.5, 0.02, 0, 0.36, 0.165); bx(T, STEEL, 0.44, 0.28, 0.06, 0, 0.44, 0.14, 0, 0, 0, SG); pauld(STEEL, 0.26); pauld(DSTEEL, 0.2); belt(DSTEEL, GOLD); bx(T, STEEL, 0.54, 0.16, 0.32, 0, -0.07, 0); for (const k of [f.lL, f.lR]) bx(k, STEEL, 0.24, 0.12, 0.27, 0, -0.36, 0.01, 0, 0, 0, SG); boots(DSTEEL); bracer(DSTEEL); break;
    case 'royal': set(0xa82a2a, 0xa82a2a, 0xf0ead8); bx(T, GOLD, 0.06, 0.62, 0.32, 0, 0.31, 0); for (let k = 0; k < 4; k++) bx(T, GOLD, 0.22, 0.03, 0.02, 0, 0.16 + k * 0.12, 0.165); pauld(GOLDB, 0.25); for (const k of [f.aL, f.aR]) bx(k, GOLD, 0.18, 0.05, 0.2, 0, -0.48, 0); belt(0x2a2420, GOLDL); boots(0x2a2420); bx(T, 0x2f5f9a, 0.08, 0.72, 0.34, 0, 0.32, 0, 0, 0, -0.75); break;
    case 'bone': set(0x2a2624, 0x2a2624, 0x2a2624); for (let k = 0; k < 4; k++) bx(T, BONE, 0.36 - k * 0.04, 0.045, 0.03, 0, 0.5 - k * 0.1, 0.165, 0, 0, 0, SG2); bx(T, BONE, 0.05, 0.44, 0.03, 0, 0.36, 0.17); for (const k of [f.aL, f.aR]) { bx(k, BONE, 0.24, 0.12, 0.26, 0, -0.03, 0, 0, 0, 0, SG); bx(k, BONE, 0.08, 0.16, 0.08, 0, 0.1, 0, 0, 0, 0, coneGeo); bx(k, BONE, 0.06, 0.4, 0.03, 0, -0.26, 0.095); } for (const k of [f.lL, f.lR]) bx(k, BONE, 0.07, 0.5, 0.03, 0, -0.34, 0.125); belt(0x4a3a30, BONE); break;
    case 'lavaa': set(ROCK, ROCK, ROCK); for (const [x, y, w, r] of [[0, 0.44, 0.3, 0.3], [-0.08, 0.3, 0.26, -0.5], [0.1, 0.2, 0.2, 0.7], [0.02, 0.1, 0.24, -0.2]]) { bx(T, LAVA, w, 0.03, 0.02, x, y, 0.165, 0, 0, r); bx(T, LAVA, w, 0.03, 0.02, -x, y, -0.165, 0, 0, -r); } pauld(ROCK, 0.27); for (const k of [f.aL, f.aR]) { bx(k, LAVA, 0.1, 0.03, 0.02, 0, -0.2, 0.095, 0, 0, 0.6); bx(k, LAVA, 0.1, 0.14, 0.1, 0, 0.08, 0, 0, 0, 0, coneGeo); } for (const k of [f.lL, f.lR]) bx(k, LAVA, 0.14, 0.03, 0.02, 0, -0.3, 0.125, 0, 0, -0.5); bx(T, LAVA, 0.12, 0.12, 0.02, 0, 0.36, 0.17, 0, 0, Math.PI / 4); break;
    case 'thund': set(NAVY, NAVY, 0x141c38); bx(T, ZAP, 0.07, 0.2, 0.02, 0.04, 0.46, 0.165, 0, 0, 0.5); bx(T, ZAP, 0.07, 0.2, 0.02, -0.02, 0.32, 0.165, 0, 0, 0.5); bx(T, ZAP, 0.05, 0.14, 0.02, 0.03, 0.19, 0.165, 0, 0, 0.5); pauld(GOLDL, 0.26); for (const k of [f.aL, f.aR]) { bx(k, ZAP, 0.04, 0.16, 0.07, 0, 0.08, 0, 0, 0, 0.4); bx(k, GOLDL, 0.18, 0.05, 0.2, 0, -0.46, 0); } belt(GOLDL, ZAP); boots(GOLDL); bx(T, GOLDL, 0.545, 0.05, 0.33, 0, 0.6, 0); break;
  }
}

// 등에 메는 것(몸통 뒤쪽은 -z)
function back(f, id) {
  const T = f.torso, Z = -0.2;
  switch (id) {
    case 'quiver': bx(T, LEATH, 0.14, 0.44, 0.14, 0.06, 0.36, Z - 0.03, 0, 0, -0.35, cylGeo); bx(T, LEATH2, 0.15, 0.05, 0.15, 0.13, 0.55, Z - 0.03, 0, 0, -0.35, cylGeo); for (const [x, c] of [[0.12, 0xd23a2e], [0.17, 0xffffff], [0.21, 0x3f7a3a]]) { bx(T, 0xd8c8a0, 0.02, 0.2, 0.02, x, 0.66, Z - 0.03, 0, 0, -0.35); bx(T, c, 0.06, 0.08, 0.02, x + 0.035, 0.74, Z - 0.03, 0, 0, -0.35); } bx(T, LEATH2, 0.05, 0.72, 0.325, 0, 0.32, 0, 0, 0, -0.75); break;
    case 'lantern': bx(T, WOOD2, 0.04, 0.9, 0.04, -0.16, 0.6, Z - 0.02); bx(T, WOOD2, 0.26, 0.04, 0.04, -0.05, 1.04, Z - 0.02); bx(T, 0x2a2420, 0.02, 0.1, 0.02, 0.06, 0.98, Z - 0.02); bx(T, 0x2a2420, 0.13, 0.03, 0.13, 0.06, 0.93, Z - 0.02); bx(T, GLOW, 0.1, 0.13, 0.1, 0.06, 0.85, Z - 0.02); bx(T, 0x2a2420, 0.13, 0.03, 0.13, 0.06, 0.77, Z - 0.02); break;
    case 'shield': bx(T, WOODM, 0.5, 0.05, 0.5, 0, 0.32, Z - 0.03, Math.PI / 2, 0, 0, cylGeo); bx(T, DSTEEL, 0.54, 0.035, 0.54, 0, 0.32, Z - 0.02, Math.PI / 2, 0, 0, cylGeo); bx(T, STEEL, 0.16, 0.08, 0.16, 0, 0.32, Z - 0.07, Math.PI / 2, 0, 0, cylGeo); for (let k = 0; k < 4; k++) bx(T, 0xb03a30, 0.05, 0.02, 0.22, Math.cos(k * 1.57 + 0.78) * 0.13, 0.32 + Math.sin(k * 1.57 + 0.78) * 0.13, Z - 0.06, Math.PI / 2, 0, k * 1.57 + 0.78); break;
    case 'spear': bx(T, WOOD2, 0.04, 1.5, 0.04, 0.12, 0.55, Z - 0.03, 0, 0, 0.18); bx(T, STEEL, 0.09, 0.24, 0.03, -0.02, 1.38, Z - 0.03, 0, 0, 0.18, coneGeo); bx(T, 0xd23a2e, 0.03, 0.2, 0.1, 0.02, 1.15, Z - 0.07, 0.3, 0, 0.18); break;
    case 'sword': bx(T, STEEL, 0.08, 0.7, 0.025, 0.02, 0.36, Z - 0.03, 0, 0, 0.6); bx(T, GOLD, 0.26, 0.05, 0.05, -0.2, 0.68, Z - 0.03, 0, 0, 0.6); bx(T, LEATH2, 0.05, 0.18, 0.05, -0.27, 0.78, Z - 0.03, 0, 0, 0.6); bx(T, GOLD, 0.07, 0.07, 0.07, -0.33, 0.87, Z - 0.03, 0, 0, 0.6, ballGeo).scale.setScalar(0.04); bx(T, LEATH2, 0.05, 0.72, 0.32, 0, 0.32, 0, 0, 0, 0.75); break;
    case 'axe': bx(T, WOOD2, 0.05, 0.9, 0.05, 0, 0.42, Z - 0.03, 0, 0, -0.5); bx(T, STEEL, 0.3, 0.26, 0.03, 0.26, 0.74, Z - 0.03, 0, 0, -0.5); bx(T, DSTEEL, 0.1, 0.14, 0.05, 0.2, 0.78, Z - 0.03, 0, 0, -0.5); bx(T, STEEL, 0.1, 0.34, 0.03, 0.36, 0.62, Z - 0.03, 0, 0, -0.5); break;
    case 'bowb': for (let k = 0; k < 7; k++) { const a = -1.05 + k * 0.35; bx(T, WOODM, 0.05, 0.19, 0.04, -0.12 + Math.cos(a) * 0.3 - 0.2, 0.35 + Math.sin(a) * 0.52, Z - 0.03, 0, 0, a); } bx(T, 0xf0ead8, 0.012, 0.92, 0.012, -0.17, 0.35, Z - 0.03); bx(T, LEATH2, 0.06, 0.12, 0.05, -0.02, 0.35, Z - 0.03); break;
    case 'barrel': bx(T, WOODM, 0.34, 0.46, 0.34, 0, 0.32, Z - 0.14, 0, 0, 0, cylGeo); for (const y of [0.14, 0.32, 0.5]) bx(T, DSTEEL, 0.36, 0.035, 0.36, 0, y, Z - 0.14, 0, 0, 0, cylGeo); bx(T, 0xd8c8a0, 0.02, 0.14, 0.02, 0.05, 0.62, Z - 0.14, 0, 0, 0.3); bx(T, LAVA, 0.04, 0.04, 0.04, 0.07, 0.7, Z - 0.14); for (const s of [-1, 1]) bx(T, LEATH2, 0.05, 0.6, 0.32, s * 0.15, 0.33, 0); break;
    case 'hammer': bx(T, WOOD2, 0.05, 1.0, 0.05, 0, 0.46, Z - 0.03, 0, 0, 0.45); bx(T, DSTEEL, 0.36, 0.22, 0.2, -0.2, 0.86, Z - 0.05, 0, 0, 0.45); bx(T, STEEL, 0.06, 0.26, 0.24, -0.36, 0.78, Z - 0.05, 0, 0, 0.45); bx(T, STEEL, 0.06, 0.26, 0.24, -0.04, 0.94, Z - 0.05, 0, 0, 0.45); break;
    case 'banner': bx(T, WOOD2, 0.04, 1.5, 0.04, 0, 0.75, Z - 0.03); bx(T, GOLD, 0.07, 0.1, 0.07, 0, 1.54, Z - 0.03, 0, 0, 0, coneGeo); { const fl = new THREE.Group(); fl.position.set(0.02, 1.2, Z - 0.03); T.add(fl); bx(fl, 0xb03a30, 0.46, 0.5, 0.02, 0.23, 0, 0); bx(fl, GOLD, 0.16, 0.16, 0.025, 0.23, 0.02, 0, 0, 0, Math.PI / 4); bx(fl, 0xb03a30, 0.14, 0.14, 0.02, 0.1, -0.3, 0, 0, 0, 0.3); bx(fl, 0xb03a30, 0.14, 0.14, 0.02, 0.36, -0.3, 0, 0, 0, -0.3); (f.anim || (f.anim = [])).push((t, mv) => { fl.rotation.y = Math.sin(t * (mv ? 9 : 2.5)) * (mv ? 0.35 : 0.12) + (mv ? 0.5 : 0); }); } break;
  }
}

// 새 몸 불러오기. ready: 다 불러왔거나 못 불러와서 모형을 다시 만들어야 할 때 불러요(game.js 가 정해요)
const NB = { api: null, wait: !new URLSearchParams(location.search).has('oldbody'), ready: null };
const refig = () => { NB.wait = false; if (NB.ready) NB.ready(); };
const nbFail = e => { console.warn('새 몸을 쓰지 못해 예전 모형을 씁니다', e); NB.api = null; setTimeout(refig, 0); };
export const onBody = fn => { NB.ready = fn; };
export const bodyLoaded = () => !!NB.api;
if (NB.wait) (async () => {
  const late = setTimeout(refig, 4000);   // 4초가 넘게 걸리면 우선 예전 모형을 보여 주고, 다 받으면 그때 바꿔요
  try { const M = await import('../closet/closet.js?v=2'); NB.api = await M.load(Object.assign(Object.create(KIT), { shape: 'B', SHOP: Object.assign({}, SHOP, { hair: Object.assign({}, SHOP.hair, { basic: ['기본 머리', 0], basicf: ['기본 머리', 0] }) }), fail: nbFail })); refig(); } catch (e) { nbFail(e); }
  clearTimeout(late);
})();

// 사람 모형 만들기
// 머리를 고르지 않았으면 기본 머리(medieval.js 의 basic, basicf: 상점에서 팔지 않는 것)를 씌움
const withHair = skin => { const p = String(skin || '').split(','); if (WSHOP.hair[p[5]]) return p.join(','); while (p.length < 7) p.push(''); p[5] = p[9] === 'f' ? 'basicf' : 'basic'; p[6] = ''; return p.join(','); };
export function makeFig(col, name, skin, parent) {
  if (NB.api) try { const f = NB.api.figure(col, name, withHair(skin), parent); f.nbPose = NB.api.pose; return f; } catch (e) { nbFail(e); }
  if (NB.wait) { NB.wait = false; const f = makeFig(col, name, '', parent); NB.wait = true; for (const c of f.g.children) if (c !== f.label) c.visible = false; return f; }   // 받는 동안은 이름표만
  const f = makeFigure(col, name, skin, parent), p = String(skin || '').split(',');
  hat(f, p[0]); body(f, p[1]); back(f, p[2]);   // 이 파일에 있는 것만 붙어요
  if (p[9] === 'f') femFigure(f);   // 옷을 다 입힌 뒤에 체형을 맞춤
  f.g.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return f;
}
