// 재난에서 살아남기의 새 몸과 꾸미기를 폭탄돌리기로 옮겨 와요. disaster/ 의 파일은 읽기만 해요.
// 쓰는 법: node tools/bomb/copy_body.mjs [disaster 폴더]     기본: 이 저장소의 disaster
//  - newbody.js, GLTFLoader.js, BufferGeometryUtils.js, models/player.glb 는 그대로 복사
//  - kit.js 는 disaster/game.js 에서 꾸미기에 필요한 부분(상점 목록, 재질, 날개, 펫, 오라, 발자국, 춤)만 기계적으로 떼어 만들어요
//  - 옮겨 오는 것은 모양과 값뿐이에요. 코인과 산 꾸미기는 게임마다 따로라서 재난의 기록(disaster-save)은 읽지도 쓰지도 않아요
// 재난 쪽 꾸미기가 늘거나 바뀌면 다시 돌리고 bomb/body.js 의 VER 를 올리면 돼요.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), SRC = path.resolve(process.argv[2] || path.join(ROOT, 'disaster')), OUT = path.join(ROOT, 'bomb');
fs.mkdirSync(path.join(OUT, 'models'), { recursive: true });
for (const f of ['newbody.js', 'GLTFLoader.js', 'BufferGeometryUtils.js', 'models/player.glb']) { const b = fs.readFileSync(path.join(SRC, f)); fs.writeFileSync(path.join(OUT, f), f.endsWith('.js') ? b.toString('utf8').replace(/\r/g, '') : b); }

const G = fs.readFileSync(path.join(SRC, 'game.js'), 'utf8').replace(/\r/g, '');
const cut = (a, b) => { const i = G.indexOf('\n' + a) + 1, j = G.indexOf('\n' + b, i) + 1; if (!i || !j) throw new Error('못 찾음: ' + (i ? b : a)); return G.slice(i, j).trimEnd(); };
const parts = [
  cut('const FXG = (() => {', '// ---- 비 ----'),
  cut('const figGeo = ', 'const SKIN = '), cut('const isFem = ', 'const colorOf = '),
  cut('const SHOP = {', 'const CATS = '), cut('const CATS = ', '// 춤은 입지 않고'),
  cut('const MATS = new Map();', '// 옷: 몸통·팔·바지 색'), cut('const ORBG = new Map();', '// ---- 춤:'), cut('function poseDance(', '// 꾸미기 움직임(날개'), cut('// 꾸미기 움직임(날개', '// 연속 생존 보너스'),
];
const body = parts.join('\n\n'); if (/localStorage|SAVE/.test(body)) throw new Error('재난의 기록을 읽거나 쓰는 코드가 섞였어요');
fs.writeFileSync(path.join(OUT, 'kit.js'), `// tools/bomb/copy_body.mjs 가 disaster/game.js 에서 떼어 만든 파일이에요. 직접 고치지 말고 그 스크립트를 다시 돌려 주세요.
// 재난에서 살아남기의 꾸미기 목록과 재질, 날개, 펫, 오라, 발자국 효과, 춤. 코인과 산 꾸미기 기록은 이 게임 것(game.js 의 bomb-save)을 따로 써요.
import * as THREE from './three.module.min.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
${cut('const mulberry = ', 'const ').trim()}
${G.match(/\nconst hash2 = .*/)[0].trim()}
const HP = Math.PI / 2, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), V2 = new THREE.Vector3();
// scene: 붙일 곳, terr(x, z): 땅 높이(펫이 서는 자리), puff: 불티, colorOf(번호): 옷 색, figLabel: 이름표
export function makeKit({ scene, terr, puff, colorOf, figLabel }) {
const S = { mode: '' }, RD = null, tdNow = () => 0, waterAt = () => -99;

${body}

return { SHOP, CATS, CATS2, HAIRFIX, HKEYS, FXG, FXK, isFem, colorOf, hairColor, matOf, MATS, figGeo, softGeo, coneGeo, ballGeo, torusGeo, haloGeo, cylGeo, octGeo, starGeo, GOLD, GOLDB, GOLDL, STEEL, CRYS, ICE, GALM, HELMG, FAIRY, TWK,
  VCOL, VCOLP, VGLOW, VGLOW2, wingGeo, wingMat, glowMat, addWings, addAnim, addTwinks, flameAt, orbitGeo, makePet, makeAura, figLabel, scene, figFx, figAnim, tickFx, poseDance };
}
`);
console.log('kit.js', fs.statSync(path.join(OUT, 'kit.js')).size);
