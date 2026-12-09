// 깨비샘의 도깨비 대모험 · 게임 데이터 (디자인 문서: 전투 수치·장비·몬스터·드롭률)
'use strict';
const CELL = 56;   // 한 칸 크기 (월드 픽셀)

// 무기: 캐릭터마다 자기 무기 하나만 써요 (깨비샘 = 검). 무기는 바꿀 수 없고 강화만 해요.
// 나머지는 예전 저장 호환용으로만 남겨 둬요.
const WEAPONS = {
  dagger1: { name: '대나무 칼',     dmg: 3,  spd: 0.4, type: 'dagger', tier: 1 },
  sword1:  { name: '나무 대검',     dmg: 5,  spd: 0.6, type: 'sword',  tier: 1, two: true, price: 100 },   // 검사는 양손검이라 방패를 못 들어요
  staff1:  { name: '나무 지팡이',   dmg: 4,  spd: 0.9,  type: 'staff', tier: 1, range: 4, two: true, price: 100 },   // 마법사: 궁수 사거리의 절반, 4칸 안 몬스터 머리 위로 번개 (장애물 상관없음)
  axe1:    { name: '나무 손도끼',   dmg: 4,  spd: 0.65, type: 'axe',  tier: 1, price: 100 },   // 전사: 한손 도끼라 방패를 함께 들어요 (2026-12-06)
  bow1:    { name: '나무 활',       dmg: 4,  spd: 0.75, type: 'bow',  tier: 1, range: 8, two: true, price: 100 },   // 8칸 떨어져서 쏴요
  club1:   { name: '나무 방망이',   dmg: 8,  spd: 0.9, type: 'club',   tier: 1, two: true },
  dagger2: { name: '무쇠 단도',     dmg: 5,  spd: 0.4, type: 'dagger', tier: 2 },
  sword2:  { name: '무쇠 검',       dmg: 8,  spd: 0.6, type: 'sword',  tier: 2, two: true },
  club2:   { name: '무쇠 방망이',   dmg: 12, spd: 0.9, type: 'club',   tier: 2, two: true },
  sword3:  { name: '저승 대검',     dmg: 11, spd: 0.6, type: 'sword',  tier: 3, two: true },   // 안개 늪: 저승사자 꼭, 일반 몬스터 2% (방어구와 같음)
  bow3:    { name: '망령 활',       dmg: 7,  spd: 0.75, type: 'bow',   tier: 3, range: 8, two: true },
  axe3:    { name: '저승 손도끼',   dmg: 9,  spd: 0.65, type: 'axe',   tier: 3 },
  staff3:  { name: '망령 지팡이',   dmg: 7,  spd: 0.9,  type: 'staff', tier: 3, range: 4, two: true },   // 안개 늪·뿔바위 던전 (2026-12-01 사용자)
};
const WTYPE = { axe: '손도끼', staff: '지팡이', bow: '활', dagger: '단검', sword: '양손검', club: '방망이(양손)' };

// 방어구: 칸, 방어도(AC를 낮춤)
const ARMORS = {
  armor1:  { name: '무명 저고리',     slot: 'armor',  ac: 3, tier: 1, price: 60 },
  helm1:   { name: '짚 삿갓',         slot: 'helm',   ac: 1, tier: 1, price: 30 },
  cloak1:  { name: '낡은 천 망토',    slot: 'cloak',  ac: 1, tier: 1, price: 30 },
  glove1:  { name: '무명 장갑',       slot: 'glove',  ac: 1, tier: 1, price: 30 },
  boots1:  { name: '낡은 고무신',     slot: 'boots',  ac: 1, tier: 1, price: 30 },
  shield1: { name: '나무 방패',       slot: 'shield', ac: 1, tier: 1, price: 40, blk: 10 },   // blk: 전사가 들면 공격을 막을 확률(%)
  armor2:  { name: '대나무 갑옷',     slot: 'armor',  ac: 4, tier: 2 },
  helm2:   { name: '가죽 투구',       slot: 'helm',   ac: 2, tier: 2 },
  cloak2:  { name: '대나무 무늬 망토', slot: 'cloak', ac: 1, tier: 2 },
  glove2:  { name: '가죽 장갑',       slot: 'glove',  ac: 1, tier: 2 },
  boots2:  { name: '남색 고무신',     slot: 'boots',  ac: 1, tier: 2 },
  shield2: { name: '대나무 방패',     slot: 'shield', ac: 2, tier: 2, blk: 15 },
  helm3:   { name: '해골 투구',       slot: 'helm',   ac: 3, tier: 3, set: 'jeo' },   // 저승 세트 (안개 늪)
  armor3:  { name: '해골 갑옷',       slot: 'armor',  ac: 6, tier: 3, set: 'jeo' },
  cloak3:  { name: '저승 망토',       slot: 'cloak',  ac: 2, tier: 3, set: 'jeo' },
  glove3:  { name: '뼈마디 장갑',     slot: 'glove',  ac: 2, tier: 3, set: 'jeo' },
  boots3:  { name: '저승 짚신',       slot: 'boots',  ac: 2, tier: 3, set: 'jeo' },
  shield3: { name: '해골 방패',       slot: 'shield', ac: 3, tier: 3, blk: 20 },   // 세트에는 안 들어가요
  // 천 방어구(두건·로브·신발): 궁수·마법사 전용 (근접 방어구는 못 입어요). 방어도는 같은 칸 근접 장비의 절반, 0.5는 버림 (2026-12-02 사용자)
  hood1:  { name: '무명 두건',       slot: 'helm',  ac: 0, tier: 1, cloth: 1, price: 30 },
  robe1:  { name: '무명 로브',       slot: 'armor', ac: 1, tier: 1, cloth: 1, price: 60 },
  shoe1:  { name: '헝겊 신',         slot: 'boots', ac: 0, tier: 1, cloth: 1, price: 30 },
  hood2:  { name: '비단 두건',       slot: 'helm',  ac: 1, tier: 2, cloth: 1 },
  robe2:  { name: '비단 로브',       slot: 'armor', ac: 2, tier: 2, cloth: 1 },
  shoe2:  { name: '비단 신',         slot: 'boots', ac: 0, tier: 2, cloth: 1 },
  hood3:  { name: '저승 두건',       slot: 'helm',  ac: 1, tier: 3, cloth: 1, set: 'jeo' },
  robe3:  { name: '저승 로브',       slot: 'armor', ac: 3, tier: 3, cloth: 1, set: 'jeo' },
  shoe3:  { name: '저승 꽃신',       slot: 'boots', ac: 1, tier: 3, cloth: 1, set: 'jeo' },
};
// 근접 방어구 → 같은 단계 천 방어구 (궁수·마법사가 입고 있던 것을 한 번 바꿔 줘요)
const CLOTH_OF = { helm: 'hood', armor: 'robe', boots: 'shoe' };
// 망토·장갑은 모든 직업이 같은 것을 써요 (2026-12-02 사용자). 예전 천 망토·장갑은 같은 단계 망토·장갑으로 바뀌어요
const ANY_SLOT = { cloak: 1, glove: 1 };
const OLD_CLOTH = { shawl1: 'cloak1', shawl2: 'cloak2', shawl3: 'cloak3', mitt1: 'glove1', mitt2: 'glove2', mitt3: 'glove3' };
const CLOTH_SLOT_NAME = { helm: '두건', armor: '로브' };
// 장신구: 직업마다 목걸이·반지 하나씩 (모두 8개). 강화할 수 없고, 어느 우두머리든 적은 확률로 떨어뜨려요 (창고로 다른 캐릭터에게 줄 수 있어요)
// 능력: str·dex·con, hit(명중 %), crit(치명타 %), dmg(데미지 +), regen(회복 +), ac(방어도)
const ACCS = {
  neck_sword: { name: '용맹의 목걸이',   slot: 'neck', cls: 'sword', tier: 2, str: 1, dmg: 1 },
  ring_sword: { name: '매서운 반지',     slot: 'ring', cls: 'sword', tier: 2, crit: 4, hit: 3 },
  neck_bow:   { name: '매눈 목걸이',     slot: 'neck', cls: 'bow',   tier: 2, hit: 8 },
  ring_bow:   { name: '날렵한 반지',     slot: 'ring', cls: 'bow',   tier: 2, dex: 1, crit: 3 },
  neck_mage:  { name: '별빛 목걸이',     slot: 'neck', cls: 'mage',  tier: 2, dmg: 2 },
  ring_mage:  { name: '지혜의 반지',     slot: 'ring', cls: 'mage',  tier: 2, hit: 5, regen: 2 },
  neck_tank:  { name: '든든 목걸이',     slot: 'neck', cls: 'tank',  tier: 2, ac: 2 },
  ring_tank:  { name: '분노의 반지',     slot: 'ring', cls: 'tank',  tier: 2, con: 1, regen: 3 },
  // 뿔바위 대왕만 떨어뜨려요 (하나씩 5%)
  neck_horn:  { name: '뿔바위 대왕의 목걸이', slot: 'neck', tier: 3, dmg: 3, hit: 5, guard: 10, boss: 'hornking' },
  ring_horn:  { name: '용암 심장 반지',   slot: 'ring', tier: 3, crit: 10, aspd: 10, boss: 'hornking' },
  ear_horn:   { name: '대왕의 뿔 귀걸이', slot: 'ear',  tier: 3, ac: 5, cdr: 1, boss: 'hornking' },
};
const CLS_NAME = { sword: '검사', bow: '궁수', mage: '마법사', tank: '전사' };
// 검사 스킬 (용기 사용, 레벨이 되면 하나씩 열려요). 용기: 때리면 +5, 치명타 +10, 맞으면 +3, 싸움이 끝나면 1초에 3씩 줄어요
const COURAGE = { max: 100, hit: 5, crit: 10, hurt: 3, decay: 3 };
const SKILLS = { sword: [
  { k: 'q', name: '힘껏 베기', img: 'sk-sword-1', lv: 10, cost: 20, cd: 3, mult: 2, front: 1, txt: '휘두르는 쪽 앞 한 칸의 몬스터를 모두 세게 베어요 (데미지 2배)' },   // 2026-12-05 사용자: 한 마리 → 앞 한 칸 모두
  { k: 'w', name: '돌려 베기', img: 'sk-sword-2', lv: 20, cost: 40, cd: 5, mult: 1.2, area: 2, txt: '둘레 2칸의 몬스터를 모두 베어요 (데미지 1.2배)' },   // 2026-12-05 사용자: 1칸 → 2칸
  { k: 'e', name: '기합', img: 'sk-sword-3', lv: 30, cost: 10, cd: 30, rush: 15, drain: .1, txt: '15초 동안 공격이 빨라지고, 준 데미지의 10%만큼 HP가 차요' },   // 2026-12-05 사용자: 10초 → 15초, 용기 30 → 10
  { k: 'r', name: '용기 폭발', img: 'sk-sword-4', lv: 40, cost: 80, cd: 20, mult: 4, txt: '용기 80을 모아 큰 한 방 (데미지 4배)' },   // 2026-12-05 사용자: 용기 100 → 80
],
  bow: [
  { k: 'q', name: '바람 화살', img: 'sk-bow-1', lv: 10, cost: 20, cd: 3, mult: 1.5, push: 1, txt: '세찬 바람 화살로 몬스터를 4칸 밀어내요 (데미지 1.5배, 우두머리는 안 밀려요)' },
  { k: 'w', name: '화살비', img: 'sk-bow-2', lv: 20, cost: 40, cd: 3, mult: 1.5, rain: 2, txt: '누른 곳 둘레 2칸의 몬스터 모두에게 하늘에서 화살이 쏟아져요 (데미지 1.5배)' },   // 2026-12-05 사용자: 3마리 → 고른 몬스터 둘레 2칸
  { k: 'e', name: '매의 눈', img: 'sk-bow-3', lv: 30, cost: 10, cd: 30, hawk: 15, crit: 40, drain: .15, txt: '15초 동안 치명타 확률 +40%, 준 데미지의 15%만큼 HP가 차요' },
  { k: 'r', name: '천둥 화살', img: 'sk-bow-4', lv: 40, cost: 80, cd: 20, mult: 4, splash: 1, txt: '집중 80을 모은 천둥 화살 (데미지 4배), 맞은 몬스터 둘레 한 칸도 절반 피해' },
],
  mage: [
  { k: 'q', name: '낙뢰', img: 'sk-mage-1', lv: 10, cost: 20, cd: 3, mult: 1, around: 2, txt: '누른 곳 둘레 2칸 모든 몬스터에게 번개가 내리꽂혀요 (데미지 1배)' },
  { k: 'w', name: '빙결', img: 'sk-mage-2', lv: 20, cost: 40, cd: 3, mult: 1.3, around: 2, txt: '누른 곳 둘레 2칸 모든 몬스터 발밑에서 얼음 기둥이 솟아요 (데미지 1.3배)' },
  { k: 'e', name: '불바다', img: 'sk-mage-3', lv: 30, cost: 30, cd: 10, lava: 6, range: 8, mult: .4, drain: .3, txt: '누른 곳(8칸 안)에 둘레 2칸 용암이 6초 동안 깔려요 (1초마다 데미지 0.4배, 준 데미지의 30%만큼 HP 회복)' },
  { k: 'r', name: '유성 낙하', img: 'sk-mage-4', lv: 40, cost: 80, cd: 15, mult: 4, splash: 2, side: 1, txt: '누른 곳의 몬스터에게 커다란 유성이 떨어져요 (데미지 4배), 둘레 2칸은 1배' },
],
  // 전사 스킬 (분노 사용). 분노: 맞으면 +5, 막으면 +10, 때리면 +3 (2026-12-06)
  tank: [
  { k: 'q', name: '도발', img: 'sk-tank-1', lv: 10, cost: 10, cd: 3, taunt: 6, mult: .5, txt: '둘레 6칸 몬스터를 모두 끌어오면서 함성으로 때려요 (데미지 절반)' },   // 2026-12-06 사용자: 받는 피해 -20% → 타격, 쿨 8→5초·4→6칸
  { k: 'w', name: '도끼 회오리', img: 'sk-tank-2', lv: 20, cost: 30, cd: 4, mult: 1.5, area: 2, txt: '둘레 2칸의 몬스터를 모두 베어요 (데미지 1.5배)' },
  { k: 'e', name: '철벽', img: 'sk-tank-3', lv: 30, cost: 10, cd: 30, wall: 15, blk: 25, drain: .1, txt: '15초 동안 방패 막기 +25%, 준 데미지의 10%만큼 HP가 차요' },
  { k: 'r', name: '방패 강타', img: 'sk-tank-4', lv: 40, cost: 80, cd: 20, mult: 3, area: 2, stun: 2, txt: '분노 80을 모아 둘레 2칸을 방패로 내리쳐요 (데미지 3배, 2초 기절)' },
] };
// 전사: 분노 쌓이는 양, 체력 메리트(체력 1점당 HP 1.5배, 10 넘는 1점마다 막기 +1% 최대 15%), 어그로(때린 몬스터 둘레 2칸도 덤벼요)
const RAGE = { hit: 3, crit: 6, hurt: 5, block: 10 };
const TANK = { hpMul: 1.5, blkPer: 1, blkMax: 15, pull: 2 };
// 궁수 집중: 맞히면 +5, 치명타 +10, 가만히 서서 쏘면 두 배. 싸움이 끝나면 천천히 줄어요
const FOCUS = { hit: 5, crit: 10, still: 2 };
// 세트 효과: 같은 세트 방어구를 많이 입을수록 효과가 늘어요 (무기는 빼고 5개)
const SETS = { jeo: { name: '저승 세트', n: 5, fx: [[2, 'AC 2 좋아짐'], [3, '치명타 확률 +3%'], [4, '명중 +10%'], [5, '언데드 몬스터에게 데미지 +20%']] } };
const BLESS = { rate: .01, mul: 1.2 };   // 장비가 떨어질 때 그중 1%는 축복받은 장비: 숨은 능력치까지 모두 1.2배 (2026-12-01 사용자)
const ACC_DROP = 0.1, HORN_ACC_DROP = .05;   // 우두머리를 잡으면 10% 확률로 8개 중 하나
const SLOTS = ['weapon', 'helm', 'armor', 'cloak', 'glove', 'boots', 'shield', 'neck', 'ring', 'ear'];
const SLOT_NAME = { weapon: '무기', helm: '투구', armor: '갑옷', cloak: '망토', glove: '장갑', boots: '신발', shield: '방패', neck: '목걸이', ring: '반지', ear: '귀걸이' };

// 쌓이는 아이템
const ITEMS = {
  potion:  { name: '빨간 물약',       img: 'i-potion',  price: 15, sell: 3, heal: 40 },
  haste:   { name: '초록 물약',       img: 'i-haste',   price: 40, sell: 8, sec: 300 },   // 5분 동안 걷기·공격이 빨라져요
  ret:     { name: '마을 귀환 주문서', img: 'i-return',  price: 12, sell: 2 },              // 읽으면 마을로 돌아가요 (단축키 3)
  tele:    { name: '순간이동 주문서', img: 'i-teleport', price: 8, sell: 1 },
  rename:  { name: '새 이름표',       img: 'i-rename', price: 500, sell: 100 },              // 쓰면 아이디를 바꿔요 (꽃분 할머니)              // 지금 있는 사냥터 안 아무 곳으로 (단축키 4)
  wscroll: { name: '무기 강화 부적',   img: 'i-wscroll', sell: 20 },
  ascroll: { name: '방어구 강화 부적', img: 'i-ascroll', sell: 15 },
};

// 강화 규칙: 무기 안전 +6·최대 +10, 방어구 안전 +4·최대 +7. 안전선을 넘으면 단계마다 성공 확률이 달라요(2026-11-28), 실패하면 사라짐
// rates[n] = +n으로 올라갈 확률. 무기 명중은 hit[강화 단계] (합계)
// 무기 강화 명중(합계): +1~+6은 1%씩, +7은 3%, +8은 5%, +9는 10%, +10은 20% 더 (2026-11-30)
// 안전선을 넘으면 [성공, 아무 일 없음, 한 단계 내려감, 깨짐] % (2026-12-01 사용자)
// 임시(2026-12-09): 무기 강화 모두 100% 성공. 되돌릴 때 원래 값:
//   odds: { 7: [35, 30, 30, 5], 8: [20, 35, 40, 5], 9: [10, 45, 40, 5], 10: [5, 45, 45, 5] }
const ENCH = { w: { safe: 6, max: 10, odds: { 7: [100, 0, 0, 0], 8: [100, 0, 0, 0], 9: [100, 0, 0, 0], 10: [100, 0, 0, 0] }, hit: [0, 1, 2, 3, 4, 5, 6, 9, 14, 24, 44] },
  a: { safe: 4, max: 7, odds: { 5: [40, 30, 25, 5], 6: [25, 35, 35, 5], 7: [15, 40, 40, 5] } } };
// 캐릭터 명중 = 75 + 몬스터 AC×2 + (내 레벨 - 몬스터 레벨)×3 + 명중 보너스 (10~95%)
const HITF = { base: 75, ac: 2, lv: 3, min: 10 };
const enchOdds = (kind, en) => ENCH[kind].odds[en + 1] || [100, 0, 0, 0];
const enchRate = (kind, en) => enchOdds(kind, en)[0] / 100;

// 몬스터 (디자인 문서 4장 표). h=화면 키, aggro=먼저 덤비는지, step=한 칸 걷는 시간
const MONS = {
  dust:    { name: '먼지 꼬마',     lv: 1,  hp: 15,   ac: 10, dmg: [1, 3],   exp: 3,    h: 20,  aggro: 0, step: .5 },
  rat:     { name: '들쥐',          lv: 3,  hp: 25,   ac: 8,  dmg: [2, 4],   exp: 5,    h: 22,  aggro: 0, step: .42 },
  acorn:   { name: '도토리 요정',   lv: 5,  hp: 35,   ac: 6,  dmg: [3, 5],   exp: 7,    h: 29,  aggro: 0, step: .45 },
  scare:   { name: '허수아비',      lv: 8,  hp: 55,   ac: 4,  dmg: [4, 7],   exp: 10,   h: 42,  aggro: 1, step: .5 },
  kscare:  { name: '왕 허수아비',   lv: 12, hp: 700,  ac: 0,  dmg: [8, 12],  exp: 300,  h: 70, aggro: 1, step: .55, boss: 1 },
  shoot:   { name: '죽순 꼬마',     lv: 10, hp: 70,   ac: 2,  dmg: [5, 8],   exp: 14,   h: 27,  aggro: 0, step: .48 },
  tanuki:  { name: '너구리',        lv: 13, hp: 90,   ac: 0,  dmg: [6, 10],  exp: 18,   h: 30,  aggro: 1, step: .42 },
  bghost:  { name: '대나무 귀신',   lv: 16, hp: 120,  ac: -2, dmg: [8, 12],  exp: 24,   h: 39,  aggro: 1, step: .5 },
  broom:   { name: '몽당빗자루',    lv: 19, hp: 150,  ac: -4, dmg: [9, 14],  exp: 30,   h: 37,  aggro: 1, step: .45 },
  kdust:   { name: '먼지 대왕',     lv: 6,  hp: 500,  ac: 6,  dmg: [4, 7],   exp: 120,  h: 58, aggro: 1, step: .5, boss: 1 },
  tanuki2: { name: '둔갑 너구리',   lv: 17, hp: 1200, ac: -3, dmg: [11, 16], exp: 750,  h: 68, aggro: 1, step: .5, boss: 1 },
  bonepup: { name: '뼈다귀 강아지', lv: 20, hp: 170,  ac: -4, dmg: [10, 15], exp: 34,   h: 30,  aggro: 1, undead: 1, step: .4 },
  mongdal: { name: '몽달귀신',      lv: 22, hp: 200,  ac: -5, dmg: [11, 17], exp: 40,   h: 42,  aggro: 1, undead: 1, step: .5 },
  skel:    { name: '해골 병사',     lv: 24, hp: 240,  ac: -7, dmg: [13, 19], exp: 48,   h: 42,  aggro: 1, undead: 1, step: .5 },
  reaper:  { name: '저승사자',      lv: 28, hp: 1800, ac: -9, dmg: [20, 28], exp: 2500, h: 80, aggro: 1, step: .55, boss: 1, undead: 1 },
  // 뿔바위 던전 (2026-12-01): 1층 박쥐·바위 도깨비·독버섯, 2층 골렘·그림자 늑대·주술 도깨비
  cbat:    { name: '동굴 박쥐',     lv: 26, hp: 300,  ac: -6,  dmg: [16, 22], exp: 60,  h: 40, aggro: 1, step: .32 },
  rockgob: { name: '바위 도깨비',   lv: 27, hp: 450,  ac: -12, dmg: [20, 26], exp: 85,  h: 48, aggro: 1, step: .62 },
  shroom:  { name: '독버섯 정령',   lv: 26, hp: 350,  ac: -7,  dmg: [18, 24], exp: 70,  h: 40, aggro: 1, step: .5, pool: 1 },    // 죽으면 독 웅덩이
  golem:   { name: '뿔바위 골렘',   lv: 29, hp: 650,  ac: -10, dmg: [28, 38], exp: 120, h: 66, aggro: 1, step: .68, slowHit: 1 }, // 느리지만 한 방이 셈
  swolf:   { name: '그림자 늑대',   lv: 28, hp: 450,  ac: -8,  dmg: [22, 30], exp: 85,  h: 42, aggro: 1, step: .34, pack: 1 },   // 한 마리가 덤비면 둘레 늑대도 같이
  shaman:  { name: '주술 도깨비',   lv: 30, hp: 400,  ac: -7,  dmg: [24, 32], exp: 90,  h: 48, aggro: 1, step: .5, cast: 4, heal: 1 }, // 4칸 밖에서 불꽃, 동료 고치기
  hornking:{ name: '뿔바위 대왕',   lv: 35, hp: 25000, ac: -14, dmg: [30, 42], exp: 12000, h: 135, aggro: 1, step: .55, boss: 1 },
  general: { name: '대나무 장군',   lv: 22, hp: 1500, ac: -6, dmg: [15, 22], exp: 1500, h: 73, aggro: 1, step: .55, boss: 1 },
};

// 도깨비섬 (C안): 큰 섬 하나 + 가운데 남북 산맥. 서쪽에 마을·들판·논밭, 산맥 북쪽 고갯길을 넘으면 동쪽 대나무 골·깊은 대숲·안개 늪
// 좌표는 0~1 비율 (가로 w, 세로 h 칸). 바닥은 초록 계열로 통일하고 지역은 장식으로 구분해요
const WORLD = { w: 360, h: 270, town: [.28, .42], map: 'world-map' };   // 섬 모양·강은 전체 지도 그림(world-map)에서 읽어요
// tile: 바닥 그림, mons: [몬스터, 비율], count: 몬스터 수, at: 리스폰 지점(비율), seeds: 지역 씨앗(비율)
const ZONES = [
  { id: 'town', name: '도깨비 마을', lv: '', tile: 'tile-town', town: true, color: '#c99b5e' },
  { id: 'near', name: '마을 앞 들판', lv: '1~5', tile: 'tile-field', tier: 1, at: [.3, .27], seeds: [[.26, .22], [.4, .26]], count: 300, boss: 'kdust',
    mons: [['dust', 5], ['rat', 4]], drop: { w: .002, a: .004, gear: .004, coin: [1, 2] } },
  { id: 'paddy', name: '허수아비 논밭', lv: '5~10', tile: 'tile-paddy', tier: 1, at: [.24, .6], seeds: [[.18, .6], [.38, .74], [.42, .52]], count: 495, boss: 'kscare',
    mons: [['rat', 3], ['acorn', 6], ['scare', 3]], drop: { w: .003, a: .006, gear: .006, coin: [2, 4] } },
  { id: 'bamboo', name: '대나무 골', lv: '10~15', tile: 'tile-bamboo', tier: 2, at: [.7, .3], seeds: [[.76, .26], [.6, .18]], count: 340, boss: 'tanuki2',
    mons: [['shoot', 7], ['tanuki', 2]], drop: { w: .004, a: .008, gear: .004, coin: [3, 6] } },
  { id: 'deep', name: '깊은 대숲', lv: '15~20', tile: 'tile-deep', tier: 2, at: [.78, .52], seeds: [[.8, .54], [.64, .44]], count: 265, boss: 'general',
    mons: [['tanuki', 1], ['bghost', 4], ['broom', 4]], drop: { w: .006, a: .012, gear: .006, coin: [5, 9] } },
  { id: 'marsh', name: '안개 늪', lv: '20~25', tile: 'tile-marsh', tier: 3, at: [.66, .8], seeds: [[.68, .82]], count: 240, boss: 'reaper',
    mons: [['bonepup', 4], ['mongdal', 4], ['skel', 3]], drop: { w: .015, a: .02, gear: .01, wpn: .005, bossWpn: 1, coin: [6, 11] } },   // 저승 방어구 1%·무기 0.5%, 저승사자는 둘 다 꼭 (2026-12-01 사용자)
  { id: 'mtn', name: '뿔바위 산맥', lv: '', tile: 'tile-rock', tier: 2 },
  { id: 'beach', name: '도깨비섬 바닷가', lv: '', tile: 'tile-sand', tier: 1 },
  { id: 'dun1', name: '뿔바위 던전 1층', lv: '25~30', tile: 'tile-cave', tier: 3, dun: 1, count: 210,
    mons: [['cbat', 4], ['rockgob', 3], ['shroom', 3]], drop: { w: .04, a: .05, gear: .01, wpn: .005, coin: [8, 13] } },   // 산맥 던전 입구로 들어가요 (섬 지도와 따로 있는 맵). 장비는 안개 늪과 같은 확률 (2026-12-01 사용자)
  { id: 'dun2', name: '뿔바위 던전 2층', lv: '30~', tile: 'tile-cave', tier: 3, dun: 2, count: 200,
    mons: [['golem', 3], ['swolf', 4], ['shaman', 3]], drop: { w: .05, a: .06, gear: .01, wpn: .005, coin: [10, 16] } },
  { id: 'dun3', name: '던전 쉼터', lv: '', tile: 'tile-cave', tier: 3, dun: 3 },   // 보스방 앞, 몬스터가 오지 않아요
  { id: 'dunboss', name: '뿔바위 대왕의 방', lv: '30~', tile: 'tile-cave', tier: 3, dun: 3, drop: { w: .02, a: .026, gear: .01, wpn: .005, bossWpn: 1, coin: [12, 18] } },
];
const ZONE = Object.fromEntries(ZONES.map(z => [z.id, z]));
// 산맥 등줄기, 고갯길, 던전 입구 (비율)
const ISLE = {
  ridge: [[.44, .08], [.46, .2], [.5, .3], [.52, .4], [.54, .5], [.555, .6], [.565, .72]],
  pass: [.5, .265],
  dungeon: [.5, .52],
};
// 마을 순간이동 문 목록 (아직 안 연 곳은 준비 중)
const REGIONS = [
  { id: 'town', name: '도깨비 마을', lv: '', open: true },
  { id: 'near', name: '마을 앞 들판', lv: '1~5', open: true },
  { id: 'paddy', name: '허수아비 논밭', lv: '5~10', open: true },
  { id: 'bamboo', name: '대나무 골', lv: '10~15', open: true },
  { id: 'deep', name: '깊은 대숲', lv: '15~20', open: true },
  { id: 'marsh', name: '안개 늪', lv: '20~25', open: true },
  { id: 'dun1', name: '뿔바위 던전', lv: '25~30', open: true },
  { id: 'ship', name: '배 타고 새 섬으로', lv: '30~' },
];
// 황금 몬스터: 일반 몬스터가 나올 때 1.5% 확률. HP 4배, 경험치 5배, 엽전 30배, 부적·방어구 확률 15배, 초록 물약 30%
const RARE = { chance: .015, hp: 4, exp: 5, coin: 30, drop: 15 };
const BOSS_FIRST = 180, BOSS_AGAIN = 300;
// 필드 보스 기술 (2026-12-07 사용자: HP만 크고 단순해서 다시 디자인. HP는 30% 줄이고 기술로 어렵게)
// sk: 쓰는 기술, cd: 기술 사이 초, sum: 부하 부르기(at: HP 비율, every: 다시 부르는 초, protect: 부하가 있으면 보스가 덜 아파요)
// clone: 분신술 HP 비율, guard: 방패 자세, drain: 이 HP 아래에서 부하의 혼을 거둬 HP 회복
const FBOSS = {
  kdust:   { sk: ['whirl', 'smash'], cd: 7, sum: { at: .5, type: 'dust', n: 4 } },
  kscare:  { sk: ['scythe', 'straw', 'smash'], cd: 6, sum: { at: .6, type: 'scare', n: 3, every: 30, protect: 1 } },
  tanuki2: { sk: ['leaf', 'scythe', 'smash'], cd: 6, clone: [.6, .3] },
  general: { sk: ['spear', 'smash'], cd: 6, sum: { at: .7, type: 'bghost', n: 3, every: 30, protect: 1 }, guard: { every: 14, d: 4 } },
  reaper:  { sk: ['mark', 'blink', 'smash'], cd: 5.5, sum: { at: .6, type: 'skel', n: 4, every: 25 }, drain: .3 },
};
// 필드 보스 HP (2026-12-07 사용자 확정): 먼지 대왕 500, 왕 허수아비 700, 둔갑 너구리 1200, 대나무 장군 1500, 저승사자 1800
const FB_RAGE = 180;   // 3분 넘게 싸우면 광폭화 (공격 2배)
// 오늘의 현상수배: 날마다 의뢰 3개(쉬움·보통·어려움), 모두 필드 보스. 3개 다 하면 저승 무기 하나를 골라 받아요 (2026-12-07 사용자)
const BOUNTY = { bosses: ['kdust', 'kscare', 'tanuki2', 'general', 'reaper'], over: 5, first: 60, reward: ['sword3', 'bow3', 'axe3', 'staff3'] };   // 사냥터에서 3분 뒤 첫 우두머리, 쓰러뜨리면 5분 뒤 다시
const HUNT_MS = 10 * 60 * 1000;              // 1포인트 = 사냥 10분

// 장식물: 그림, 화면 너비, 막는 칸(밑동 기준 가로×세로)
const PROPS = {
  't-house1': { w: 210, fw: 4, fh: 2 }, 't-house2': { w: 220, fw: 4, fh: 2 }, 't-stall': { w: 150, fw: 3, fh: 1 },
  't-well': { w: 80, fw: 2, fh: 1 }, 't-jars': { w: 52, fw: 1, fh: 1 }, 't-fence': { w: 96, fw: 2, fh: 1 },
  't-jangseung': { w: 96, fw: 2, fh: 1, sx: 0.7 }, 't-portal': { w: 120, fw: 2, fh: 1 },
  't-board': { w: 110, fw: 2, fh: 1 }, 't-forge': { w: 170, fw: 3, fh: 1 },
  't-shop': { w: 165, fw: 3, fh: 1 }, 't-storage': { w: 165, fw: 3, fh: 1 }, 't-well-f': { w: 86, fw: 2, fh: 1 }, 't-jars-f': { w: 72, fw: 2, fh: 1 },
  'f-tree1': { w: 170, fw: 2, fh: 1, sx: 0.82 }, 'f-tree2': { w: 110, fw: 1, fh: 1, sx: 0.82 }, 'f-bush': { w: 50, fw: 1, fh: 1 },
  'f-rock1': { w: 80, fw: 2, fh: 1 }, 'f-rocks': { w: 48, fw: 1, fh: 1 }, 'f-hay': { w: 46, fw: 1, fh: 1 },
  'f-sign': { w: 42, fw: 1, fh: 1 }, 'f-flowers': { w: 54, fw: 0, fh: 0, flat: 1 },
  'b-bamboo1': { w: 120, fw: 2, fh: 1, sx: 0.65 }, 'b-bamboo2': { w: 92, fw: 1, fh: 1, sx: 0.65 }, 'b-rock': { w: 80, fw: 2, fh: 1 },
  'b-fallen': { w: 84, fw: 2, fh: 1 }, 'b-tower': { w: 56, fw: 1, fh: 1 }, 'b-sasa': { w: 56, fw: 1, fh: 1 },
  'b-pond': { w: 150, fw: 3, fh: 2 }, 'b-lantern': { w: 44, fw: 1, fh: 1 },
  // 바닷가·섬 안쪽 (flat: 땅에 붙은 그림이라 캐릭터가 위로 지나가요)
  'c-pine': { w: 150, fw: 1, fh: 1, sx: 0.82 }, 'c-rock': { w: 90, fw: 2, fh: 1 }, 'c-shells': { w: 46, fw: 0, fh: 0, flat: 1 },
  'c-dock': { w: 190, fw: 0, fh: 0, flat: 1 }, 'c-boat': { w: 150, fw: 2, fh: 1 }, 'c-lighthouse': { w: 130, fw: 2, fh: 1 },
  'c-cave': { w: 190, fw: 3, fh: 1 }, 'c-drift': { w: 72, fw: 2, fh: 1 },
  'l-bridge': { w: 250, fw: 0, fh: 0, flat: 1 }, 'l-bridge2': { w: 300, fw: 0, fh: 0, flat: 1 }, 'mt-peak1': { w: 300, fw: 4, fh: 2 }, 'mt-peak2': { w: 300, fw: 4, fh: 1 }, 'mt-cliff': { w: 250, fw: 4, fh: 1 }, 'mt-pass': { w: 330, fw: 0, fh: 0 }, 'mt-dungeon': { w: 250, fw: 4, fh: 2 }, 'l-cliff': { w: 170, fw: 3, fh: 1 }, 'l-wall': { w: 84, fw: 2, fh: 1 },
  'l-sign': { w: 44, fw: 1, fh: 1 }, 'l-stones': { w: 215, fw: 0, fh: 0, flat: 1 }, 'l-pine': { w: 170, fw: 2, fh: 1, sx: 0.82 },
  'cave-wall-1': { w: 210, fw: 0, fh: 0 }, 'cave-wall-2': { w: 118, fw: 0, fh: 0 }, 'cave-deco': { w: 96, fw: 2, fh: 1 }, 'cave-stairs': { w: 210, fw: 0, fh: 0 },   // 던전
  'l-pavilion': { w: 200, fw: 3, fh: 2 }, 'l-reed': { w: 58, fw: 1, fh: 1, sx: 0.7 },
};

// 레벨업에 필요한 경험치 (레벨³, 처음 두 단계는 10)
const needExp = lv => Math.max(10, lv * lv * lv);
const MAX_LV = 50;
