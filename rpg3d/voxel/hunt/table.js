// 복셀판에서만 달라진 표. 지금 게임의 표(rpg/data.js) 바로 뒤에 읽는다
'use strict';
// 무기는 직업마다 세 자루(나무, 무쇠, 저승): 기사 양손검, 궁수 활, 마법사 지팡이, 전사 한손검과 방패 (2027-01-01 사용자). 아무도 쓰지 않는 단검, 방망이와 전사의 손도끼는 뺀다
for (const k of ['dagger1', 'dagger2', 'club1', 'club2', 'axe1', 'axe3']) delete WEAPONS[k];
Object.assign(WEAPONS, {
  bow2: { name: '무쇠 활', dmg: 5, spd: .65, type: 'bow', tier: 2, range: 8, two: true }, staff2: { name: '무쇠 지팡이', dmg: 7, spd: .75, type: 'staff', tier: 2, range: 4, two: true },
  blade1: { name: '나무 검', dmg: 5, spd: .65, type: 'blade', tier: 1, price: 100 }, blade2: { name: '무쇠 검', dmg: 7, spd: .65, type: 'blade', tier: 2 }, blade3: { name: '저승 검', dmg: 10, spd: .65, type: 'blade', tier: 3 },
});
WEAPONS.sword2.name = '무쇠 대검'; WEAPONS.bow3.name = '저승 활'; WEAPONS.staff3.name = '저승 지팡이';
for (const t of ['sword', 'bow', 'staff', 'blade']) for (const n of [1, 2, 3]) { const d = WEAPONS[t + n]; delete WEAPONS[t + n]; WEAPONS[t + n] = d; }          // 창고와 정렬에서 직업끼리 모이게
WTYPE.blade = '한손검'; CLS_NAME.sword = '기사'; BOUNTY.reward = ['sword3', 'bow3', 'staff3', 'blade3']; delete ITEMS.rename;
