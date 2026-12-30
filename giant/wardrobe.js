// 거인의 습격 · 꾸미기 (성벽 수비대 옷장)
// 사람 모형은 재난에서 살아남기의 새 몸(newbody.js, models/player.glb)이고, 이 게임의 투구·갑옷·등에 메는 것·얼굴·머리는 medieval.js 에 있어요.
// 새 몸을 못 불러오거나 주소에 ?oldbody 를 붙이면 예전 각진 모형(figure.js + 이 파일의 hat·body·back)이 나와요.
// 꾸미기 문자열 칸 순서는 figure.js 와 같아요: 모자, 옷, 등, 발자국, 얼굴, 머리, 머리 색, 펫, 오라
import * as THREE from './three.module.min.js';
import { makeFigure, femFigure, SHOP as BASE, COVX, bx, matOf, softGeo, coneGeo, cylGeo, ballGeo, GOLD, GOLDB, GOLDL, STEEL, HCOLS, HKEYS, HAIRFIX, bodyKit } from './figure.js?v=11';

// [이름, 보석 값]. 순서가 상점에 보이는 순서예요. figure.js 에 같은 id 가 있는 것(왕관, 망토, 날개 등)은 그쪽 모형을 써요.
export const WSHOP = {
  hat: { bandana: ['붉은 두건', 15], leather: ['가죽 두건', 20], archer: ['궁수 모자', 30], hood: ['정찰병 두건', 30], helm: ['병사 투구', 40], chain: ['사슬 두건', 50], wreath: ['꽃관', 50], plume: ['깃털 투구', 70], viking: ['뿔 투구', 80], wizard: ['마법사 모자', 90], great: ['기사 투구', 110], laurel: ['월계관', 120], tiara: ['티아라', 130], skull: ['뼈 투구', 150], crown: ['왕관', 180], halo: ['천사 고리', 220],
    ghelm: ['황금 투구', 350], horn: ['용의 뿔', 400], lava: ['용암 투구', 500], icec: ['얼음 왕관', 550], thunder: ['천둥 투구', 650], flamec: ['불꽃 왕관', 800] },
  body: { tunic: ['수비대 옷', 20], scout: ['정찰병 옷', 30], archer: ['궁수 옷', 40], smith: ['대장장이 앞치마', 40], leather: ['가죽 갑옷', 50], herald: ['전령 옷', 60], wood: ['나무 갑옷', 70], chainm: ['사슬 갑옷', 80], ninja: ['그림자 옷', 100], robe: ['마법사 옷', 120], plate: ['강철 갑옷', 140], knight: ['기사 갑옷', 170], royal: ['왕실 근위대', 200], bone: ['뼈 갑옷', 240],
    gold: ['황금 갑옷', 400], lavaa: ['용암 갑옷', 500], cryst: ['수정 갑옷', 600], thund: ['천둥 갑옷', 700], drag: ['용 비늘 갑옷', 900] },
  back: { pack: ['배낭', 15], quiver: ['화살통', 25], lantern: ['등불', 35], shield: ['둥근 방패', 40], spear: ['창', 50], sword: ['등에 멘 검', 60], axe: ['도끼', 60], bowb: ['큰 활', 70], barrel: ['화약통', 80], hammer: ['전투 망치', 90], cape: ['망토', 100], banner: ['깃발', 120], bat: ['박쥐 날개', 180], fairy: ['요정 날개', 200], wings: ['날개', 260],
    drag: ['용 날개', 700], phx: ['불사조 날개', 1000] },
  fx: { dust: ['흙먼지', 40], leaf: ['나뭇잎', 50], snow: ['눈송이', 60], spark: ['반짝이', 90], star: ['별빛', 110], ember: ['불꽃', 140], steam: ['거인의 김', 180], coin: ['금화', 300], lava: ['용암', 400], bolt: ['번개', 500] },
  face: {}, hair: {}, dance: {},
  pet: { kit: ['아기 고양이', 150], tabby: ['줄무늬 고양이', 200], cat: ['검은 고양이', 250], pup: ['강아지', 150], shep: ['양치기 개', 250], dog: ['사냥개', 350], raven: ['까마귀', 300], owl: ['부엉이', 400], falcon: ['사냥매', 500], wolf: ['새끼 늑대', 600], pony: ['조랑말', 800], dragon: ['아기 용', 1200] },   // 사용자 2026-12-26: 펫도 중세 분위기로(병아리·구름 양·아기 유니콘은 없애고 값은 돌려줌)
  aura: { ring: ['빛 고리', 300], snow: ['눈꽃 바람', 400], bolt: ['번개 오라', 600], fire: ['불꽃 오라', 800], rainb: ['무지개 고리', 1000] },
};
// 얼굴과 머리는 figure.js 의 중세 목록, 값만 보석으로
for (const k in BASE.face) WSHOP.face[k] = [BASE.face[k][0], Math.max(10, Math.round(BASE.face[k][1] / 100) * 5)];
for (const k in BASE.hair) WSHOP.hair[k] = [BASE.hair[k][0], Math.max(10, Math.round(BASE.hair[k][1] / 100) * 5)];
// 춤은 재난에서 살아남기와 같은 열 가지. 입는 것이 아니라 산 것을 1~0 키로 춰요. 이 순서가 키 번호이고 서로에게 보내는 번호예요.
for (const k in BASE.dance) WSHOP.dance[k] = [BASE.dance[k][0], Math.max(60, Math.round(BASE.dance[k][1] / 100) * 5)];
// 없앤 얼굴·머리(재난 게임 분위기였던 것)와 그때 값: 갖고 있던 사람에게 보석으로 돌려줘요
export const GONE = { 'face:wink': 20, 'face:sleepy': 20, 'face:wow': 25, 'face:cry': 25, 'face:tongue': 30, 'face:cat': 35, 'face:cool': 40, 'face:heart': 60, 'face:blush': 20, 'face:lash': 25, 'face:shine': 40, 'face:grin': 15, 'face:bandage': 25, 'face:glasses': 30, 'face:star': 45, 'face:gem': 175,
  'pet:chick': 150, 'pet:sheep': 400, 'pet:uni': 800, 'hair:spiky': 15, 'hair:twin': 30, 'hair:bun': 30, 'hair:pink': 50, 'hair:pixie': 20, 'hair:hime': 30, 'hair:side': 30, 'hair:rainb': 200, 'hair:galaxy': 400 };
export const DANCES = Object.keys(BASE.dance);
export const CATS = ['hat', 'body', 'back', 'fx', 'face', 'hair', 'pet', 'aura', 'dance'], CAT_NAME = { dance: '춤', hat: '투구', body: '옷', back: '등', fx: '발자국', face: '얼굴', hair: '머리', pet: '펫', aura: '오라' };
export { HCOLS, HKEYS, HAIRFIX };
export const skinStr = (on, hc, gen) => ['hat', 'body', 'back', 'fx', 'face', 'hair'].map(c => (on[c] && WSHOP[c][on[c]] ? on[c] : '')).join(',') + ',' + (hc || '') + ',' + ['pet', 'aura'].map(c => (on[c] && WSHOP[c][on[c]] ? on[c] : '')).join(',') + (gen === 'f' ? ',f' : '');   // 10번째 칸: 여자 체형이면 f
// 발자국 색: [색들, 위로 뜨는 빠르기, 크기]
export const FXC = { dust: [[0xc8b090, 0xa89070], 0.6, 0.16], leaf: [[0x5a9a40, 0x8ab040, 0xc89030], 1.2, 0.1], snow: [[0xffffff, 0xdff2ff], 0.5, 0.09], spark: [[0xfff2a0, 0xffffff], 1.6, 0.08], star: [[0xbfd8ff, 0xfff0c0], 1.8, 0.09], ember: [[0xff7a20, 0xffd040, 0xff3a10], 2.2, 0.1], steam: [[0xffffff, 0xf0f0f0], 1.5, 0.22], coin: [[0xffc830, 0xffe27a], 2.0, 0.09], lava: [[0xff4a10, 0xffa020, 0x3a2018], 1.0, 0.14], bolt: [[0x9fe8ff, 0xffffff, 0xfff060], 3.0, 0.08] };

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
  try { const M = await import('./newbody.js?v=1'), A = await import('./medieval.js?v=2'); A.add(M.tools); NB.api = await M.load(Object.assign(bodyKit(), { SHOP: Object.assign({}, WSHOP, { hair: Object.assign({}, WSHOP.hair, { basic: ['기본 머리', 0], basicf: ['기본 머리', 0] }) }), fail: nbFail })); refig(); } catch (e) { nbFail(e); }
  clearTimeout(late);
})();

// 사람 모형 만들기
// 머리를 고르지 않았으면 기본 머리(medieval.js 의 basic, basicf: 상점에서 팔지 않는 것)를 씌움
const withHair = skin => { const p = String(skin || '').split(','); if (WSHOP.hair[p[5]]) return p.join(','); while (p.length < 7) p.push(''); p[5] = p[9] === 'f' ? 'basicf' : 'basic'; p[6] = ''; return p.join(','); };
export function makeFig(col, name, skin, parent) {
  if (NB.api) try { const f = NB.api.figure(col, name, withHair(skin), parent), id = String(skin || '').split(',')[3]; f.nbPose = NB.api.pose; f.gfx = FXC[id] ? id : ''; return f; } catch (e) { nbFail(e); }
  if (NB.wait) { NB.wait = false; const f = makeFig(col, name, '', parent); NB.wait = true; for (const c of f.g.children) if (c !== f.label) c.visible = false; return f; }   // 받는 동안은 이름표만
  const f = makeFigure(col, name, skin, parent), p = String(skin || '').split(',');
  if (WSHOP.hat[p[0]] && !BASE.hat[p[0]]) hat(f, p[0]);
  if (WSHOP.body[p[1]] && !BASE.body[p[1]]) body(f, p[1]);
  if (WSHOP.back[p[2]] && !BASE.back[p[2]]) back(f, p[2]);
  f.gfx = FXC[p[3]] ? p[3] : '';
  if (p[9] === 'f') femFigure(f);   // 옷을 다 입힌 뒤에 체형을 맞춤
  f.g.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return f;
}
