// 폭탄 돌리기 · 서버와 화면이 같이 쓰는 값 (광장·경기장 자리, 맵 모양, 꺼지는 바닥 계산)
// 이 파일은 bomb-server 가 그대로 가져다 써요. 고치면 서버도 다시 올라가요.

export const MAX_PLAYERS = 25;
export const BOMB_MS = 10000;        // 폭탄 시간
export const LOCK_MS = 300;          // 넘겨받은 직후 아무에게도 못 넘기는 짧은 시간
export const BACK_MS = 1500;         // 방금 나에게 준 사람에게 되돌려 주지 못하는 시간
export const SAFE_MS = 2000;         // 개인전에 막 들어온 사람이 폭탄을 안 받는 시간
export const DOWN_MS = 3000;         // 터진 뒤 쓰러져 있는 시간
export const MAP_MS = 180000;        // 맵이 바뀌는 간격 (개인전, 단체전 모두 3분)
export const WIN_SCORE = 5;          // 팀 대결: 먼저 5점
export const TOUCH_R = 1.3;          // 닿았다고 보는 거리 (화면)
export const TOUCH_SRV = 3.2;        // 서버가 받아 주는 거리 (지연 여유)

// 개인전 인원에 따른 폭탄 수
export const bombsFor = n => n < 2 ? 0 : n <= 5 ? 1 : n <= 11 ? 2 : n <= 17 ? 3 : 4;

export const PLAZA = { x0: -13, x1: 13, z0: -36, z1: 36 };
export const FFA = { x0: -20, x1: 20, z0: -76, z1: -36, door: 7 };
export const FFA_MAPS = ['lava', 'deck', 'pillar', 'ice'];
export const ARENA_MAPS = ['pillar', 'lava', 'deck', 'ice'];
export const MAP_NAME = { lava: '용암 바닥', deck: '이층 나무 마당', pillar: '기둥 마당', ice: '얼음판' };
// 팀 대결 경기장 여섯 곳(양옆 세 곳씩). n = 한 팀 발판 수(최대 인원). 1:1, 2:2, 3:3 처럼 양쪽 인원이 같으면 시작해요
export const ARENAS = [
  { id: 0, n: 3, x0: -33, x1: -13, z0: -34, z1: -14, map: 'pillar' },
  { id: 1, n: 3, x0: -33, x1: -13, z0: -10, z1: 10, map: 'lava' },
  { id: 2, n: 3, x0: -33, x1: -13, z0: 14, z1: 34, map: 'deck' },
  { id: 3, n: 3, x0: 13, x1: 33, z0: -34, z1: -14, map: 'lava' },
  { id: 4, n: 3, x0: 13, x1: 33, z0: -10, z1: 10, map: 'deck' },
  { id: 5, n: 3, x0: 13, x1: 33, z0: 14, z1: 34, map: 'pillar' }
];
export const inRect = (r, x, z, pad) => { pad = pad || 0; return x > r.x0 + pad && x < r.x1 - pad && z > r.z0 + pad && z < r.z1 - pad; };

// 발판 자리: 팀 0 은 북쪽, 팀 1 은 남쪽
export function padOf(a, team, i) {
  const side = a.x0 < 0 ? -1 : 1, zc = (a.z0 + a.z1) / 2;
  return { x: side * 10.6, z: zc + (team ? 1 : -1) * (2.3 + i * 2.9) };
}
// 경기장 안 시작 자리
export function spawnOf(a, team, i) {
  const xc = (a.x0 + a.x1) / 2, n = a.n;
  return { x: xc + (i - (n - 1) / 2) * 4, z: team ? a.z1 - 1.6 : a.z0 + 1.6, r: team ? Math.PI : 0 };
}
// 경기가 끝난 뒤 광장으로 나오는 자리 (발판을 피해서)
export function exitOf(a, team, i) {
  const side = a.x0 < 0 ? -1 : 1, zc = (a.z0 + a.z1) / 2;
  return { x: side * 5.5, z: zc + (team ? 1 : -1) * (2 + i * 2.4), r: side < 0 ? -Math.PI / 2 : Math.PI / 2 };
}
// 개인전: 문은 닫혀 있고, 문 앞에서 입장 버튼을 누르면 안쪽 자리로 옮겨 가요. 탈락하면 문 앞에서 다시 시작해요
export const ffaFront = k => ({ x: ((k * 3) % 7 - 3) * 1.6, z: PLAZA.z0 + 3.2 + ((k * 5) % 3) * 1.3, r: Math.PI });
export const ffaEntry = k => ({ x: ((k * 5) % 9 - 4) * 1.5, z: FFA.z1 - 1.7, r: Math.PI });
export const nearGate = (x, z) => Math.abs(x) < FFA.door + 1 && z > PLAZA.z0 && z < PLAZA.z0 + 6;
export const nearExit = (x, z) => Math.abs(x) < FFA.door + 1 && z < FFA.z1 && z > FFA.z1 - 3.4;
export const plazaSpawn = k => ({ x: ((k * 7) % 9 - 4) * 2.1, z: 20 + ((k * 5) % 4) * 2.6, r: Math.PI });

// ---------------------------------------------------------------------
//  꺼지는 바닥: 씨앗과 시각만으로 정해져서 모든 화면이 똑같아요
// ---------------------------------------------------------------------
const hash = (a, b, c) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
export const PLATE_CYCLE = 13, PLATE_WARN = 0.9, PLATE_FADE = 2.5, PLATE_GONE = 5.8;
// 0 멀쩡, 1 남색 경고, 2 옅어지는 중(아직 밟힘), 3 사라짐. out.k = 옅어진 정도(0~1)
export function plateState(seed, i, tSec, out) {
  const off = hash(seed, i, 7) * PLATE_CYCLE, tt = tSec + off, c = Math.floor(tt / PLATE_CYCLE), u = tt - c * PLATE_CYCLE;
  if (out) out.k = 0;
  if (hash(seed, i, c + 11) > 0.55 || u >= PLATE_GONE) return 0;
  if (u < PLATE_WARN) return 1;
  if (u < PLATE_FADE) { if (out) out.k = (u - PLATE_WARN) / (PLATE_FADE - PLATE_WARN); return 2; }
  return 3;
}

// ---------------------------------------------------------------------
//  맵 모양: 상자(부딪히는 물체) 목록과 꺼지는 바닥 격자를 돌려줘요
//  상자 { x0,x1,y0,y1,z0,z1, c:색 이름 }
// ---------------------------------------------------------------------
export function buildMap(type, R) {
  const B = [], w = R.x1 - R.x0, d = R.z1 - R.z0, xc = (R.x0 + R.x1) / 2, zc = (R.z0 + R.z1) / 2;
  const box = (x0, x1, y0, y1, z0, z1, c) => B.push({ x0, x1, y0, y1, z0, z1, c });
  const M = { type, boxes: B, lava: null, jump: true };
  if (type === 'lava') {
    M.jump = false;
    const strip = 3.2;
    box(R.x0, R.x1, -0.5, 0, R.z0, R.z0 + strip, 'safe'); box(R.x0, R.x1, -0.5, 0, R.z1 - strip, R.z1, 'safe');
    const nx = Math.round(w / 4), nz = Math.round((d - strip * 2) / 4);
    M.lava = { x0: R.x0, x1: R.x1, z0: R.z0 + strip, z1: R.z1 - strip, nx, nz, cx: w / nx, cz: (d - strip * 2) / nz };
    // 안전 띠 위의 낮은 벽 (몸을 숨기는 곳)
    for (const s of [-1, 1]) for (const zz of [R.z0 + 1.5, R.z1 - 1.5]) box(xc + s * w * 0.27 - 1.4, xc + s * w * 0.27 + 1.4, 0, 1.1, zz - 0.3, zz + 0.3, 'wall');
  } else if (type === 'deck') {
    box(R.x0, R.x1, -0.5, 0, R.z0, R.z1, 'wood');
    const H = 2.4, T = 0.35, cw = w * 0.15, cd = d * 0.15, mw = Math.min(3.4, w * 0.15), ml = d * 0.3;
    box(xc - cw, xc + cw, H - T, H, zc - cd, zc + cd, 'plank');                                   // 가운데 높은 마루
    for (const s of [-1, 1]) {
      const mx = s < 0 ? R.x0 : R.x1 - mw;
      box(mx, mx + mw, H - T, H, zc - ml, zc + ml, 'plank');                                      // 양옆 높은 마루
      const bx0 = s < 0 ? R.x0 + mw : xc + cw, bx1 = s < 0 ? xc - cw : R.x1 - mw;
      box(bx0, bx1, H - T, H, zc - 0.9, zc + 0.9, 'plank2');                                      // 이어 주는 다리
      for (let k = 0; k < 6; k++) {                                                               // 가운데 마루 계단 (남·북)
        const y1 = H - (k + 1) * 0.4, z0 = zc + s * (cd + k * 0.75), z1 = zc + s * (cd + (k + 1) * 0.75);
        if (y1 > 0.01) box(xc - 1.5, xc + 1.5, 0, y1, Math.min(z0, z1), Math.max(z0, z1), 'step');
      }
      for (const e of [-1, 1]) for (let k = 0; k < 6; k++) {                                      // 옆 마루 계단 (양 끝)
        const y1 = H - (k + 1) * 0.4, z0 = zc + e * (ml + k * 0.75), z1 = zc + e * (ml + (k + 1) * 0.75);
        if (y1 > 0.01) box(mx, mx + mw, 0, y1, Math.min(z0, z1), Math.max(z0, z1), 'step');
      }
      // 뛰어오르는 상자
      box(xc + s * w * 0.27 - 0.9, xc + s * w * 0.27 + 0.9, 0, 1.0, zc + s * d * 0.3 - 0.9, zc + s * d * 0.3 + 0.9, 'crate');
      box(xc - s * w * 0.27 - 0.9, xc - s * w * 0.27 + 0.9, 0, 1.0, zc + s * d * 0.33 - 0.9, zc + s * d * 0.33 + 0.9, 'crate');
    }
  } else if (type === 'ice') {   // 가운데가 미끄러운 얼음판. 모서리에 ㄱ자 낮은 벽, 얼음 위에 안 미끄러운 섬
    M.jump = false;
    box(R.x0, R.x1, -0.5, 0, R.z0, R.z1, 'frost');
    const hw = w * 0.31, hd = d * 0.31, I = { x0: xc - hw, x1: xc + hw, z0: zc - hd, z1: zc + hd };
    box(I.x0, I.x1, 0, 0.02, I.z0, I.z1, 'ice');
    M.ice = I; M.grip = [];
    const isl = (x, z, a, b) => { box(x - a, x + a, 0, 0.05, z - b, z + b, 'grip'); M.grip.push({ x0: x - a, x1: x + a, z0: z - b, z1: z + b }); };
    isl(xc, zc + hd * 0.55, hw * 0.22, hd * 0.13); isl(xc - hw * 0.55, zc - hd * 0.25, hw * 0.17, hd * 0.12); isl(xc + hw * 0.55, zc - hd * 0.3, hw * 0.17, hd * 0.12); isl(xc - hw * 0.1, zc - hd * 0.6, hw * 0.14, hd * 0.1);
    const L = Math.min(hw, hd) * 0.42, T = 0.8;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const cx = xc + sx * (hw + T / 2), cz = zc + sz * (hd + T / 2);
      box(Math.min(cx, cx - sx * L) - T / 2, Math.max(cx, cx - sx * L) + T / 2, 0, 1.0, cz - T / 2, cz + T / 2, 'icewall');
      box(cx - T / 2, cx + T / 2, 0, 1.0, Math.min(cz, cz - sz * L) - T / 2, Math.max(cz, cz - sz * L) + T / 2, 'icewall');
    }
  } else {   // pillar: 평평한 바닥에 기둥과 낮은 벽
    M.jump = false;   // 1층짜리 맵은 점프 불가
    box(R.x0, R.x1, -0.5, 0, R.z0, R.z1, 'teal');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(xc + sx * w * 0.24 - 1.1, xc + sx * w * 0.24 + 1.1, 0, 4, zc + sz * d * 0.22 - 1.1, zc + sz * d * 0.22 + 1.1, 'pillar');
    box(xc - 2.2, xc + 2.2, 0, 1.1, zc - 0.35, zc + 0.35, 'wall');
    for (const s of [-1, 1]) box(xc + s * w * 0.36 - 0.35, xc + s * w * 0.36 + 0.35, 0, 1.1, zc - 1.8, zc + 1.8, 'wall');
  }
  return M;
}

// 바깥 벽 (부딪히기만 하는 상자). 광장과 개인전 사이 문만 열려 있어요.
export function buildWalls() {
  const B = [], H = 7, T = 0.6;
  const box = (x0, x1, z0, z1) => B.push({ x0, x1, y0: -1, y1: H, z0, z1 });
  const ring = (R, skip) => {
    if (!skip.includes('w')) box(R.x0 - T, R.x0, R.z0 - T, R.z1 + T); if (!skip.includes('e')) box(R.x1, R.x1 + T, R.z0 - T, R.z1 + T);
    if (!skip.includes('n')) box(R.x0 - T, R.x1 + T, R.z0 - T, R.z0); if (!skip.includes('s')) box(R.x0 - T, R.x1 + T, R.z1, R.z1 + T);
  };
  ring(PLAZA, ['n']); ring(FFA, ['s']);
  box(FFA.x0 - T, FFA.x1 + T, FFA.z1 - T / 2, FFA.z1 + T / 2);   // 문도 막혀 있어요 (입장 버튼으로만 들어감)
  for (const a of ARENAS) ring(a, [a.x0 < 0 ? 'e' : 'w']);
  return B;
}
