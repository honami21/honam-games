// 얼음기지 방어전 · 전투 계산 (화면 없이도 돌아가요)
// 같은 명령을 같은 틱에 넣으면 어느 기기에서나 똑같은 결과가 나와요. 협동은 이 성질로 맞춰요.
// 돈은 1/12 단위 정수(m12)로 들고 있어요. 1~4명이 똑같이 나눠도 소수가 안 생겨요.

export const TICK = 0.05;
export const U = 12;                       // 돈 1 = 12 단위
const T = s => Math.round(s / TICK);       // 초 → 틱

// ── 포탑 ── lv: 1~5단계(4·5단계는 부품 상점에서 연 사람만). br: 3단계 갈래(a = 기본, b = 다른 길, up = 갈래 b 의 4·5단계)
export const TOWERS = {
  pulse: { name: '펄스탑', mode: 'first', lv: [
      { cost: 90, dmg: 8, per: T(0.9), rng: 6 },
      { cost: 100, dmg: 13, per: T(0.8), rng: 7 },
      { cost: 185, dmg: 19, per: T(0.75), rng: 8 },
      { cost: 260, dmg: 26, per: T(0.65), rng: 8.5 },
      { cost: 400, dmg: 34, per: T(0.55), rng: 9, pierce: true, fx: '장갑 무시' }],
    br: { a: { name: '연사형', d: '빠르게 쏩니다' },
          b: { name: '철갑형', d: '느리지만 장갑을 뚫습니다', cost: 185, dmg: 27, per: T(1.2), rng: 9, pierce: true,
            up: [{ cost: 260, dmg: 40, per: T(1.1), rng: 9.5 }, { cost: 400, dmg: 58, per: T(1), rng: 10, splash: 2.6, max: 2, fx: '2기 관통' }] } } },
  arc: { name: '파동탑', mode: 'first', splash: 3.2, max: 4, ground: true, lv: [
      { cost: 150, dmg: 13, per: T(2), rng: 7 },
      { cost: 145, dmg: 21, per: T(1.8), rng: 7.5 },
      { cost: 220, dmg: 30, per: T(1.65), rng: 8 },
      { cost: 300, dmg: 44, per: T(1.55), rng: 8.5, max: 5 },
      { cost: 460, dmg: 60, per: T(1.4), rng: 9, max: 6, ground: false, fx: '고공선도 맞힘' }],
    br: { a: { name: '강타형', d: '4기까지 세게 때립니다' },
          b: { name: '확산형', d: '약하지만 8기까지 넓게 때립니다', cost: 220, dmg: 20, per: T(1.65), rng: 8, splash: 4.6, max: 8,
            up: [{ cost: 300, dmg: 29, per: T(1.55), rng: 8.5, splash: 5, max: 10 }, { cost: 460, dmg: 38, per: T(1.4), rng: 9, splash: 5.4, max: 12, ground: false, fx: '고공선도 맞힘' }] } } },
  rail: { name: '관통탑', mode: 'strong', pierce: true, lv: [
      { cost: 210, dmg: 30, per: T(2), rng: 10 },
      { cost: 175, dmg: 48, per: T(1.9), rng: 11 },
      { cost: 270, dmg: 72, per: T(1.8), rng: 12 },
      { cost: 360, dmg: 105, per: T(1.7), rng: 13 },
      { cost: 540, dmg: 150, per: T(1.55), rng: 14, bossMul: 1.5, fx: '모선에게 1.5배' }],
    br: { a: { name: '중포형', d: '한 기를 아주 세게 때립니다' },
          b: { name: '꿰뚫기형', d: '가까운 적 3기를 함께 뚫습니다', cost: 270, dmg: 46, per: T(1.8), rng: 11, splash: 3, max: 3,
            up: [{ cost: 360, dmg: 66, per: T(1.7), rng: 12, splash: 3.3, max: 4 }, { cost: 540, dmg: 92, per: T(1.55), rng: 13, splash: 3.6, max: 5, bossMul: 1.5, fx: '모선에게 1.5배' }] } } },
  ice: { name: '서리탑', mode: 'first', slowDur: T(1.5), lv: [
      { cost: 120, dmg: 2, per: T(1.15), rng: 6, slow: 0.25 },
      { cost: 100, dmg: 3, per: T(1.05), rng: 7, slow: 0.35 },
      { cost: 160, dmg: 4, per: T(1), rng: 7, slow: 0.45 },
      { cost: 220, dmg: 6, per: T(0.9), rng: 7.5, slow: 0.52 },
      { cost: 340, dmg: 8, per: T(0.8), rng: 8, slow: 0.6, hard: true, fx: '모선도 그대로 늦춤' }],
    br: { a: { name: '혹한형', d: '한 기를 크게 늦춥니다' },
          b: { name: '눈보라형', d: '주변 6기를 함께 늦춥니다', cost: 160, dmg: 4, per: T(1), rng: 7, slow: 0.3, splash: 3.2, max: 6,
            up: [{ cost: 220, dmg: 6, per: T(0.9), rng: 7.5, slow: 0.36, splash: 3.6, max: 8 }, { cost: 340, dmg: 8, per: T(0.8), rng: 8, slow: 0.42, splash: 4, max: 10, slowDur: T(2.5), fx: '오래 늦춤' }] } } },
  // 부품 상점에서 여는 포탑 (3단계까지, 갈래 없음)
  aa: { name: '대공탑', mode: 'first', air: true, lv: [
      { cost: 110, dmg: 16, per: T(0.5), rng: 9 },
      { cost: 110, dmg: 24, per: T(0.45), rng: 10 },
      { cost: 180, dmg: 34, per: T(0.4), rng: 11 }] },
  bolt: { name: '번개탑', mode: 'first', jump: 3.5, lv: [
      { cost: 170, dmg: 14, per: T(1.2), rng: 7, chain: [14, 10, 7] },
      { cost: 130, dmg: 22, per: T(1.1), rng: 7.5, chain: [22, 16, 11, 8] },
      { cost: 230, dmg: 32, per: T(1), rng: 8, chain: [32, 24, 18, 13, 10] }] },
  sup: { name: '지원탑', mode: 'first', aura: true, lv: [
      { cost: 200, rng: 5, spd: 0.88, add: 0.5 },
      { cost: 160, rng: 6, spd: 0.8, add: 1 },
      { cost: 260, rng: 7, spd: 0.72, add: 1.5 }] }
};
export const TOWER_IDS = ['pulse', 'arc', 'rail', 'ice'], NEW_IDS = ['aa', 'bolt', 'sup'], ALL_IDS = TOWER_IDS.concat(NEW_IDS);
// ── 부품 상점에서 가져오는 것(한 사람마다) ── 글자 10개: 포탑 4종의 최고 단계(3~5) + 새 포탑 3종(0/1) + 연구 3가지(0~3: 시작 돈, 판매 환급, 기지 체력)
export const LOAD0 = '3333000000', RES_MONEY = 10, RES_SELL = 5, RES_HP = 1;
export const capOf = (P, k) => { const i = TOWER_IDS.indexOf(k); return i < 0 || !P ? 3 : +P.l[i]; };
export const owns = (P, k) => { const i = NEW_IDS.indexOf(k); return i < 0 ? TOWER_IDS.includes(k) : P.l[4 + i] === '1'; };
export const resOf = (P, i) => +P.l[7 + i];

// ── 적 ──
export const ENEMIES = {
  N: { name: '정찰선', hp: 28, spd: 2.6, arm: 0, pay: 4, leak: 1 },
  S: { name: '소형선', hp: 12, spd: 3, arm: 0, pay: 2, leak: 1 },
  R: { name: '쾌속선', hp: 20, spd: 4.6, arm: 0, pay: 4, leak: 1 },
  P: { name: '장갑선', hp: 105, spd: 2.15, arm: 5, pay: 9, leak: 3 },
  F: { name: '고공선', hp: 34, spd: 3.3, arm: 0, pay: 5, leak: 2, fly: true },   // 파동탑이 못 맞혀요
  B: { name: '모선', hp: 1550, spd: 1.65, arm: 4, pay: 0, leak: 20, slowMul: 0.5, boss: true },
  // 2번 맵부터
  D: { name: '분열선', hp: 64, spd: 2.4, arm: 0, pay: 5, leak: 2, split: ['S', 2] },                 // 터지면 소형선 둘로 갈라져요
  Q: { name: '여왕선', hp: 1900, spd: 1.5, arm: 5, pay: 0, leak: 20, slowMul: 0.5, boss: true, spawn: ['S', 2, T(4)] }   // 가는 동안 소형선을 계속 내보내요
  // 3번 맵부터
  ,M: { name: '수리선', hp: 70, spd: 2.5, arm: 1, pay: 6, leak: 2, heal: [6, 3.5, T(1)] }      // 1초마다 가까운 적을 고쳐요
  // 4번 맵부터
  ,C: { name: '잠복선', hp: 40, spd: 3.2, arm: 0, pay: 5, leak: 1, cloak: [T(2), T(1.5)] }        // 2초 보였다가 1.5초 모래 속에 숨어요(숨은 동안은 못 노림, 범위 공격은 맞음)
  ,W: { name: '폭풍선', hp: 2000, spd: 1.5, arm: 4, pay: 0, leak: 20, slowMul: 0.5, boss: true, rage: [0.5, 1.4] }   // 체력이 절반 아래면 빨라져요
  // 5번 맵부터
  ,T: { name: '수송선', hp: 110, spd: 2.0, arm: 2, pay: 7, leak: 3, split: ['R', 3] }                 // 터지면 쾌속선 셋이 나와요
  ,Z: { name: '방패선', hp: 80, spd: 2.5, arm: 0, pay: 6, leak: 2, cap: 14 }                           // 한 번에 14 넘는 피해는 방패가 막아요
  ,X: { name: '사령선', hp: 2400, spd: 1.5, arm: 5, pay: 0, leak: 20, slowMul: 0.5, boss: true, spawn: ['R', 2, T(4)], cloak: [T(6), T(2)] }   // 쾌속선을 내보내고, 가끔 보호막을 켜요(그동안 못 노림)
};
export const ENEMY_IDS = ['N', 'S', 'R', 'C', 'D', 'Z', 'M', 'T', 'P', 'F', 'B', 'Q', 'W', 'X'];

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
  },
  // 2번 맵: 길이 한 번 엇갈려요(20,12). 분열선과 여왕선이 나와요
  grass: {
    name: '초원 기지', reward: 1.5, hp: 1.25, boss: 1.4,          // 이 맵의 적은 체력이 더 많아요
    path: [[0, 20], [20, 20], [20, 4], [8, 4], [8, 12], [28, 12], [28, 0], [32, 0]],
    waves: [
      { bonus: 44, g: [['N', 8, 1.5]] },
      { bonus: 48, g: [['N', 6, 1.2], ['S', 10, 0.5]] },
      { bonus: 50, g: [['R', 8, 0.9], ['N', 6, 1]] },
      { bonus: 52, g: [['D', 3, 2.2], ['S', 12, 0.4]] },
      { bonus: 54, g: [['R', 12, 0.7], ['D', 3, 1.8]], x: [['F', 5, 1.1]] },
      { bonus: 56, g: [['P', 4, 2], ['N', 12, 0.7]] },
      { bonus: 58, g: [['D', 6, 1.4], ['R', 12, 0.6]], x: [['F', 7, 0.9]] },
      { bonus: 60, g: [['P', 6, 1.5], ['S', 28, 0.28]] },
      { bonus: 62, g: [['D', 8, 1.1], ['P', 5, 1.4]], x: [['F', 9, 0.8]] },
      { bonus: 64, g: [['S', 40, 0.22], ['P', 8, 1.2]] },
      { bonus: 66, g: [['P', 10, 1], ['D', 8, 1], ['R', 14, 0.5]], x: [['F', 11, 0.7]] },
      { bonus: 0, g: [['Q', 1, 1], ['D', 6, 1.2], ['P', 7, 1]], x: [['F', 9, 0.8]] }
    ]
  },
  // 3번 맵: 입구가 두 곳(path, path2). 적이 번갈아 나와서 (26,12)에서 합쳐져요. 강(x = 14)에는 포탑을 못 세워요
  river: {
    name: '강가 기지', reward: 2, hp: 0.65, boss: 0.7, water: 14,
    path: [[0, 2], [8, 2], [8, 8], [20, 8], [20, 2], [26, 2], [26, 12], [32, 12]],
    path2: [[0, 22], [8, 22], [8, 16], [20, 16], [20, 22], [26, 22], [26, 12], [32, 12]],
    waves: [
      { bonus: 44, g: [['N', 10, 1.2]] },
      { bonus: 48, g: [['N', 8, 1], ['S', 12, 0.45]] },
      { bonus: 50, g: [['R', 10, 0.8], ['N', 8, 0.9]] },
      { bonus: 52, g: [['P', 4, 2], ['S', 14, 0.4]] },
      { bonus: 54, g: [['M', 2, 3], ['N', 14, 0.7]], x: [['F', 6, 1.1]] },
      { bonus: 56, g: [['D', 6, 1.5], ['R', 12, 0.6]] },
      { bonus: 58, g: [['P', 6, 1.5], ['M', 2, 2.5], ['S', 20, 0.3]], x: [['F', 8, 0.9]] },
      { bonus: 60, g: [['D', 8, 1.2], ['P', 6, 1.4]] },
      { bonus: 62, g: [['R', 18, 0.5], ['M', 4, 2], ['P', 6, 1.3]], x: [['F', 10, 0.8]] },
      { bonus: 64, g: [['S', 44, 0.2], ['D', 8, 1]] },
      { bonus: 66, g: [['P', 12, 0.9], ['M', 4, 1.5], ['D', 8, 1]], x: [['F', 12, 0.7]] },
      { bonus: 0, g: [['B', 2, 1], ['M', 4, 2], ['P', 8, 1], ['S', 24, 0.25]], x: [['F', 10, 0.8]] }
    ]
  },
  // 4번 맵: 길이 소용돌이처럼 돌아 가운데 기지로 들어와요. 잠복선과 폭풍선이 나와요
  desert: {
    name: '사막 협곡', reward: 2.5, hp: 0.8, boss: 0.85,
    path: [[0, 22], [34, 22], [34, 0], [4, 0], [4, 12], [18, 12]],
    waves: [
      { bonus: 44, g: [['N', 8, 1.4]] },
      { bonus: 48, g: [['S', 14, 0.45], ['N', 6, 1]] },
      { bonus: 50, g: [['R', 10, 0.8], ['N', 8, 0.8]] },
      { bonus: 52, g: [['C', 5, 1.4], ['S', 12, 0.4]] },
      { bonus: 54, g: [['R', 12, 0.7], ['C', 6, 1.2]], x: [['F', 5, 1.1]] },
      { bonus: 56, g: [['P', 4, 2], ['N', 12, 0.7]] },
      { bonus: 58, g: [['C', 10, 0.9], ['D', 5, 1.5]], x: [['F', 7, 0.9]] },
      { bonus: 60, g: [['P', 6, 1.5], ['M', 2, 2.5], ['S', 20, 0.3]] },
      { bonus: 62, g: [['R', 18, 0.5], ['C', 10, 0.8], ['P', 5, 1.4]], x: [['F', 9, 0.8]] },
      { bonus: 64, g: [['S', 44, 0.2], ['D', 8, 1]] },
      { bonus: 66, g: [['P', 10, 1], ['C', 12, 0.7], ['M', 3, 1.5]], x: [['F', 11, 0.7]] },
      { bonus: 0, g: [['W', 1, 1], ['C', 10, 0.8], ['P', 7, 1], ['M', 3, 2]], x: [['F', 9, 0.8]] }
    ]
  },
  // 5번 맵: 입구 두 곳이 일찍 합쳐지고(8,14), 길이 한 번 엇갈려요(16,14). 수송선·방패선·사령선이 나와요
  space: {
    name: '우주 기지', reward: 3, hp: 1.15, boss: 0.9,
    path: [[0, 4], [8, 4], [8, 14], [26, 14], [26, 4], [16, 4], [16, 22], [32, 22]],
    path2: [[0, 22], [8, 22], [8, 14], [26, 14], [26, 4], [16, 4], [16, 22], [32, 22]],
    waves: [
      { bonus: 44, g: [['N', 8, 1.4]] },
      { bonus: 48, g: [['R', 8, 0.9], ['N', 6, 1]] },
      { bonus: 50, g: [['Z', 4, 1.8], ['S', 12, 0.45]] },
      { bonus: 52, g: [['C', 6, 1.2], ['N', 10, 0.8]] },
      { bonus: 54, g: [['T', 3, 2.5], ['Z', 5, 1.4]], x: [['F', 5, 1.1]] },
      { bonus: 56, g: [['P', 4, 2], ['R', 14, 0.6]] },
      { bonus: 58, g: [['Z', 10, 0.9], ['C', 8, 0.9], ['M', 2, 2.5]], x: [['F', 7, 0.9]] },
      { bonus: 60, g: [['T', 6, 1.6], ['P', 5, 1.5]] },
      { bonus: 62, g: [['D', 8, 1.1], ['Z', 10, 0.8], ['M', 3, 2]], x: [['F', 9, 0.8]] },
      { bonus: 64, g: [['S', 44, 0.2], ['T', 6, 1.4]] },
      { bonus: 66, g: [['P', 10, 1], ['Z', 12, 0.7], ['C', 10, 0.8], ['M', 3, 1.5]], x: [['F', 11, 0.7]] },
      { bonus: 0, g: [['X', 1, 1], ['T', 5, 1.6], ['Z', 10, 0.9], ['P', 6, 1.2]], x: [['F', 9, 0.8]] }
    ]
  }
};
export const MAP_IDS = ['ice', 'grass', 'river', 'desert', 'space'];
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

// 맵의 길 정보. 입구가 두 곳이면 둘째 길이 .alt 에 들어 있어요
const _paths = {};
export function pathsOf(mapId) {
  if (_paths[mapId]) return _paths[mapId];
  const M = MAPS[mapId], pi = pathInfo(M.path);
  if (M.path2) pi.alt = pathInfo(M.path2);
  return (_paths[mapId] = pi);
}
const routeOf = (pi, e) => (e.r && pi.alt ? pi.alt : pi);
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
  const w = waveOf(st, n), D = DIFFS[st.diff], C = CREW[st.crew], MP = MAPS[st.map], q = [];
  const cm = D.cnt * C.cnt * (w.more || 1), grow = w.grow || 1;
  let t0 = 0;
  const add = (g, start) => {
    const [k, c, iv] = g, E = ENEMIES[k];
    const count = E.boss ? c : Math.max(1, Math.round(c * cm)), gap = E.boss ? iv : iv / (cm > 1 ? Math.sqrt(cm) : 1);
    const hp = Math.max(1, Math.round(E.hp * grow * (E.boss ? D.boss * C.boss * (MP.boss || 1) : D.hp * C.hp * (MP.hp || 1))));
    for (let i = 0; i < count; i++) q.push([Math.ceil((start + i * gap) / TICK - 1e-9), k, hp, MP.path2 ? i % 2 : 0]);       // 입구가 둘이면 번갈아
    return start + (count - 1) * gap;
  };
  for (const g of w.g) t0 = add(g, t0) + GROUP_GAP;
  if (D.fly && w.x) for (const g of w.x) add(g, 3);
  q.sort((a, b) => a[0] - b[0]);
  return q;
}

// 새 판. players: 사람 수(1~4)
export function newMatch(opt) {
  const crew = Math.max(1, Math.min(4, opt.crew || 1)), D = DIFFS[opt.diff] || DIFFS.easy, mapId = MAPS[opt.map] ? opt.map : 'ice';
  const st = {
    map: mapId, diff: opt.diff in DIFFS ? opt.diff : 'easy', crew, crew0: crew,
    tick: 0, phase: 'prep', wave: 0, prep: -1, hp: BASE_HP, hpMax: BASE_HP, nextId: 1, wt: 0, hf: 1,
    pl: [], pads: {}, en: [], q: [], qi: 0, bonus: 0,
    kills: 0, leaks: 0, cleared: 0, clearHp: 0, endless: false, speedMul: D.spd
  };
  const start = Math.round(D.start * CREW[crew].start) * U;
  for (let i = 0; i < crew; i++) st.pl.push({ m: start, ready: false, gone: false, n: 0, l: LOAD0, ld: 0, s: '0000000' });          // s = 포탑 7종의 외형 번호(보이는 것만 바뀜)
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
  const MP = MAPS[mapId], road = new Set(), deco = new Map(), keep = new Set(), water = new Set();
  for (const P of MP.path2 ? [MP.path, MP.path2] : [MP.path]) {
    for (let i = 0; i < P.length - 1; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = Math.sign(bx - ax), dz = Math.sign(bz - az), n = (Math.abs(bx - ax) + Math.abs(bz - az)) / CS;
      for (let k = 0; k <= n; k++) road.add(cellId(ax + dx * CS * k, az + dz * CS * k));
    }
    const [sx, sz] = P[0], [ex, ez] = P[P.length - 1];
    road.add(cellId(sx - CS, sz));
    for (let x = sx - 4 * CS; x <= sx - CS; x += CS) for (let z = sz - 2 * CS; z <= sz + 2 * CS; z += CS) keep.add(cellId(x, z));     // 입구 둘레
    for (let x = ex; x <= ex + 3 * CS; x += CS) for (let z = ez - 2 * CS; z <= ez + 2 * CS; z += CS) keep.add(cellId(x, z));         // 기지 둘레
  }
  if (MP.water != null) for (let z = FIELD.z0; z <= FIELD.z1; z += CS) water.add(cellId(MP.water, z));
  let seed = 20261213 + mapId.length * 7919;
  const rnd = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed % 1000; };
  for (let x = FIELD.x0; x <= FIELD.x1; x += CS) for (let z = FIELD.z0; z <= FIELD.z1; z += CS) {
    const t = rnd(), ry = rnd() % 4, id = cellId(x, z);
    if (road.has(id) || keep.has(id) || water.has(id)) continue;
    const inside = x >= BUILD.x0 && x <= BUILD.x1 && z >= BUILD.z0 && z <= BUILD.z1, q = inside ? 80 : 300;
    if (t >= q) continue;
    const u = t * 100 / q;
    deco.set(id, [u < 30 ? 0 : u < 50 ? 1 : u < 62 ? 2 : u < 76 ? 3 : u < 88 ? 4 : 5, ry]);
  }
  const free = new Set();
  for (let x = BUILD.x0; x <= BUILD.x1; x += CS) for (let z = BUILD.z0; z <= BUILD.z1; z += CS) { const id = cellId(x, z); if (!road.has(id) && !keep.has(id) && !deco.has(id) && !water.has(id)) free.add(id); }
  return (_cells[mapId] = { road, deco, keep, free, water });
}
// 칸 이름 → [x, z]. 설치할 수 없는 칸이면 null
export function cellXY(mapId, id) {
  if (typeof id !== 'string' || !cellsOf(mapId).free.has(id)) return null;
  const i = id.indexOf(','); return [+id.slice(0, i), +id.slice(i + 1)];
}
// 길을 많이 덮는 칸부터 n개 (봇·안내용). r = 사거리
export function bestCells(mapId, n, r) {
  const p0 = pathsOf(mapId), out = [], v = [0, 0], r2 = (r || 6) * (r || 6);
  for (const id of cellsOf(mapId).free) {
    const [x, z] = cellXY(mapId, id); let c = 0;
    for (const pi of p0.alt ? [p0, p0.alt] : [p0]) for (let d = 0; d <= pi.len; d += 0.5) { posAt(pi, d, v); if ((v[0] - x) * (v[0] - x) + (v[1] - z) * (v[1] - z) <= r2) c++; }
    out.push([id, x, z, c]);
  }
  out.sort((a, b) => b[3] - a[3] || (a[0] < b[0] ? -1 : 1));
  return out.slice(0, n);
}
export const money = (st, p) => Math.floor(st.pl[p].m / U);
// 포탑의 지금 능력치
export function statOf(tw) {
  const d = TOWERS[tw.k];
  if (tw.lv >= 3 && tw.br === 'b') return Object.assign({}, d, d.br.b, tw.lv > 3 ? d.br.b.up[tw.lv - 4] : null);
  return Object.assign({}, d, d.lv[tw.lv - 1]);
}
// 다음 단계 값. cap = 그 포탑 주인이 연 최고 단계(없으면 3). 더 못 올리면 -1
export function upCost(tw, br, cap) {
  const d = TOWERS[tw.k];
  if (tw.lv >= Math.min(d.lv.length, cap || 3)) return -1;
  if (tw.lv === 2 && br === 'b' && d.br) return d.br.b.cost;
  if (tw.lv >= 3 && tw.br === 'b') return d.br.b.up[tw.lv - 3].cost;
  return d.lv[tw.lv].cost;
}
export const sellValue = (tw, res) => res ? Math.floor(tw.spent * (60 + RES_SELL * res) / 100) : Math.floor(tw.spent * SELL);
// 가까운 지원탑이 주는 도움: { spd: 쏘는 간격에 곱함, add: 사거리에 더함 }. 여러 개면 가장 좋은 것 하나만
export function buffOf(st, tw) {
  let spd = 1, add = 0;
  for (const id in st.pads) {
    const s = st.pads[id]; if (!s || s === tw || !TOWERS[s.k].aura) continue;
    const A = TOWERS[s.k].lv[s.lv - 1], dx = s.x - tw.x, dz = s.z - tw.z;
    if (dx * dx + dz * dz <= A.rng * A.rng + 1e-9) { if (A.spd < spd) spd = A.spd; if (A.add > add) add = A.add; }
  }
  return spd < 1 ? { spd, add } : null;
}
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
      if (st.pads[c.pad] || !TOWERS[c.k] || !owns(P, c.k)) return false;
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
      const br = tw.lv === 2 && TOWERS[tw.k].br ? (c.br === 'b' ? 'b' : 'a') : tw.br, cost = upCost(tw, br, capOf(st.pl[tw.o], tw.k));
      if (cost < 0 || P.m < cost * U) return false;
      P.m -= cost * U; tw.lv++; tw.br = br; tw.spent += cost;
      if (ev) ev.push({ e: 'up', pad: c.pad, p: c.p });
      return true;
    }
    case 'sell': {
      const tw = st.pads[c.pad]; if (!tw || !mine(st, tw, c.p)) return false;
      P.m += sellValue(tw, resOf(P, 1)) * U; if (st.pl[tw.o] && !st.pl[tw.o].gone) st.pl[tw.o].n--;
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
    case 'load': {          // 판을 시작하자마자 한 번: 내가 상점에서 연 것
      const l = String(c.l || '');
      if (P.ld || st.wave !== 0 || st.phase !== 'prep' || st.diff === 'ref' || !/^[3-5]{4}[01]{3}[0-3]{3}$/.test(l)) return false;
      P.ld = 1; P.l = l; P.m += resOf(P, 0) * RES_MONEY * U;
      if (/^[0-5]{7}$/.test(String(c.s || ''))) P.s = String(c.s);
      let h = 0; for (const p of st.pl) h = Math.max(h, resOf(p, 2));
      st.hpMax = BASE_HP + h * RES_HP; st.hp = st.hpMax;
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
  st.hf = (waveOf(st, st.wave).grow || 1) * DIFFS[st.diff].hp * CREW[st.crew].hp * (MAPS[st.map].hp || 1);          // 이번 웨이브 보통 적의 체력 배수(갈라져 나오는 적에 씀)
  for (const id in st.pads) if (st.pads[id]) st.pads[id].cd = 0;
  for (const p of st.pl) p.ready = false;
  if (ev) ev.push({ e: 'wave', n: st.wave });
}

const _p = [0, 0, 0];
// 갈라지거나 내보낸 적: e 바로 뒤에 n기
function spawnKids(st, e, k, n, back) {
  const hp = Math.max(1, Math.round(ENEMIES[k].hp * st.hf));
  for (let i = 0; i < n; i++) st.en.push({ id: st.nextId++, k, hp, mhp: hp, d: Math.max(0, e.d - back - i * 0.7), sf: 0, st: 0, r: e.r | 0 });
}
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
    const [, k, hp, r] = st.q[st.qi++];
    st.en.push({ id: st.nextId++, k, hp, mhp: hp, d: 0, sf: 0, st: 0, r: r | 0 });
  }
  // 2) 이동·통과
  const off = pi.alt ? pi.len - pi.alt.len : 0;          // 둘째 길의 적을 '기지까지 남은 거리'로 견주려고
  for (let i = 0; i < st.en.length; i++) {
    const e = st.en[i], E = ENEMIES[e.k], len = routeOf(pi, e).len;
    let v = E.spd * st.speedMul;
    if (E.rage && e.hp <= e.mhp * E.rage[0]) v *= E.rage[1];
    if (E.cloak) { e.ag = (e.ag || 0) + 1; e.hd = e.ag % (E.cloak[0] + E.cloak[1]) >= E.cloak[0] ? 1 : 0; }
    if (e.st > 0) { v *= 1 - e.sf * (e.sh ? 1 : (E.slowMul || 1)); e.st--; if (e.st === 0) e.sf = 0; }
    e.d += v * TICK;
    if (E.spawn && e.d < len) { e.sc = (e.sc || 0) + 1; if (e.sc >= E.spawn[2]) { e.sc = 0; spawnKids(st, e, E.spawn[0], E.spawn[1], 1.2); if (ev) ev.push({ e: 'spawn', id: e.id }); } }
    if (E.heal && e.d < len) {
      e.hc = (e.hc || 0) + 1;
      if (e.hc >= E.heal[2]) {
        e.hc = 0; const amt = Math.max(1, Math.round(E.heal[0] * st.hf)); let any = false;
        posAt(routeOf(pi, e), e.d, _p); const hx = _p[0], hz = _p[1];
        for (const o of st.en) {
          if (o === e || o.hp <= 0 || o.hp >= o.mhp || o.out) continue;
          posAt(routeOf(pi, o), o.d, _p); const dx = _p[0] - hx, dz = _p[1] - hz;
          if (dx * dx + dz * dz <= E.heal[1] * E.heal[1] + 1e-9) { o.hp = Math.min(o.mhp, o.hp + amt); any = true; }
        }
        if (any && ev) ev.push({ e: 'heal', id: e.id });
      }
    }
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
      const tw = st.pads[id]; if (!tw || TOWERS[tw.k].aura) continue;
      if (tw.cd > 0) { tw.cd--; if (tw.cd > 0) continue; }
      const S = statOf(tw), buff = buffOf(st, tw), rr = S.rng + (buff ? buff.add : 0), r2 = rr * rr;
      let best = null, bk = 0, bx = 0, bz = 0;
      for (const e of st.en) {
        if (e.hp <= 0 || e.hd) continue;
        if (S.ground && ENEMIES[e.k].fly) continue;
        if (S.air && !ENEMIES[e.k].fly) continue;
        posAt(routeOf(pi, e), e.d, _p);
        const dx = _p[0] - tw.x, dz = _p[1] - tw.z;
        if (dx * dx + dz * dz > r2 + 1e-9) continue;
        const ek = e.r ? e.d + off : e.d;
        if (!best || (tw.mode === 'strong'
            ? (e.hp > best.hp || (e.hp === best.hp && (ek > bk || (ek === bk && e.id < best.id))))
            : (ek > bk || (ek === bk && e.id < best.id)))) { best = e; bk = ek; bx = _p[0]; bz = _p[1]; }
      }
      if (!best) continue;
      tw.cd = buff ? Math.max(2, Math.round(S.per * buff.spd)) : S.per; tw.aim = best.id;
      const hits = [best];
      if (S.chain) {          // 번개: 맞은 적에서 가장 가까운 다음 적으로 옮겨 감
        let cx = bx, cz = bz;
        for (let i = 1; i < S.chain.length; i++) {
          let nx = null, nd = 0, px = 0, pz = 0;
          for (const e of st.en) {
            if (e.hp <= 0 || hits.includes(e)) continue;
            posAt(routeOf(pi, e), e.d, _p);
            const dx = _p[0] - cx, dz = _p[1] - cz, dd = dx * dx + dz * dz;
            if (dd > S.jump * S.jump + 1e-9) continue;
            if (!nx || dd < nd || (dd === nd && e.id < nx.id)) { nx = e; nd = dd; px = _p[0]; pz = _p[1]; }
          }
          if (!nx) break;
          hits.push(nx); cx = px; cz = pz;
        }
      } else if (S.splash) {
        const near = [];
        for (const e of st.en) {
          if (e === best || e.hp <= 0) continue;
          if (S.ground && ENEMIES[e.k].fly) continue;
          posAt(routeOf(pi, e), e.d, _p);
          const dx = _p[0] - bx, dz = _p[1] - bz, dd = dx * dx + dz * dz;
          if (dd <= S.splash * S.splash + 1e-9) near.push([dd, e.id, e]);
        }
        near.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        for (let i = 0; i < near.length && hits.length < S.max; i++) hits.push(near[i][2]);
      }
      for (let h = 0; h < hits.length; h++) {
        const e = hits[h], E = ENEMIES[e.k];
        let base = S.chain ? S.chain[h] : S.dmg; if (S.bossMul && E.boss) base = Math.round(base * S.bossMul);
        let dmg = S.pierce ? base : Math.max(SLOW_FLOOR, base - E.arm); if (E.cap && dmg > E.cap) dmg = E.cap;
        e.hp -= dmg;
        if (S.slow && S.slow >= e.sf) { e.sf = S.slow; e.st = S.slowDur; e.sh = S.hard ? 1 : 0; }
        if (e.hp <= 0) { st.kills++; if (E.split) spawnKids(st, e, E.split[0], E.split[1], 0.1); pay(st, E.pay * CREW[st.crew].hp); if (ev) ev.push({ e: 'kill', id: e.id, k: e.k, d: e.d, r: e.r | 0 }); }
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
