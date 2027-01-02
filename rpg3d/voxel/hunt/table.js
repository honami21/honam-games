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
// 우두머리가 들고 싸우던 것을 빼앗아 든다. 들고 있으면 주력 스킬의 모양이 바뀐다(tree.js 의 TREE.lords). rate 의 확률로 떨어지고, sure 번째에는 꼭 떨어진다
const PRIZE = { rate: .12, sure: 8 };
Object.assign(WEAPONS, { totem: { name: '먼지 대왕의 장승', dmg: 7, spd: .6, type: 'sword', tier: 2, two: true, lord: 'kdust' }, scythe: { name: '왕 허수아비의 낫', dmg: 9, spd: .6, type: 'sword', tier: 2, two: true, lord: 'kscare' } });
// 활로 만든 것도 둘. 궁수가 들면 다발 화살, 화살비 같은 궁수의 주력이 달라진다
Object.assign(WEAPONS, { bowtotem: { name: '먼지 대왕의 장승 활', dmg: 5, spd: .65, type: 'bow', tier: 2, range: 8, two: true, lord: 'kdust' }, bowsickle: { name: '왕 허수아비의 낫날 활', dmg: 6, spd: .65, type: 'bow', tier: 2, range: 8, two: true, lord: 'kscare' } });
// 지팡이로 만든 것도 둘
Object.assign(WEAPONS, { stafftotem: { name: '먼지 대왕의 장승 지팡이', dmg: 7, spd: .75, type: 'staff', tier: 2, range: 4, two: true, lord: 'kdust' }, staffsickle: { name: '왕 허수아비의 낫 지팡이', dmg: 8, spd: .75, type: 'staff', tier: 2, range: 4, two: true, lord: 'kscare' } });
// 한손검으로 만든 것도 둘
Object.assign(WEAPONS, { bladetotem: { name: '먼지 대왕의 장승칼', dmg: 7, spd: .6, type: 'blade', tier: 2, lord: 'kdust' }, bladesickle: { name: '왕 허수아비의 낫칼', dmg: 8, spd: .6, type: 'blade', tier: 2, lord: 'kscare' } });
// 지금 할 수 있는 직업: 쓰는 무기, 처음 드는 것과 입는 것, 천 방어구를 입는지, 그냥 치기가 닿는 거리(m), 방패를 드는 직업이면 처음 드는 방패와 최대 HP 의 곱. 새 직업을 만들면 여기에 더한다(tree.js 의 나무, 몸 모형과 함께)
const CLASSES = {
  sword: { type: 'sword', first: 'sword1', robe: 'armor1', reach: 2.35, hop: { name: '구르기', img: 'sk-roll', say: '구르는 동안 맞지 않음', cd: 3, far: 4.8, long: .52, slip: .50 } },
  bow: { type: 'bow', first: 'bow1', robe: 'robe1', cloth: true, reach: 9, hop: { name: '바람걸음', img: 'sk-dart', say: '스쳐 가는 동안 맞지 않음', cd: 3, far: 5.2, long: .30, slip: .42 } },
  mage: { type: 'staff', first: 'staff1', robe: 'robe1', cloth: true, reach: 7.5, hop: { name: '순간이동', img: 'sk-warp', say: '사라진 동안 맞지 않음', cd: 3, far: 5, long: .28, slip: .42 } },
  tank: { type: 'blade', kit: '한손검과 방패', first: 'blade1', robe: 'armor1', shield: 'shield1', hp: 1.3, reach: 2.2, hop: { name: '방패빵', img: 'sk-charge', say: '밀고 나가는 동안 맞지 않음', cd: 3, far: 4.8, long: .36, slip: .48, mult: .6, stun: .5 } },
};
WTYPE.blade = '한손검'; CLS_NAME.sword = '기사'; BOUNTY.reward = ['sword3', 'bow3', 'staff3', 'blade3']; delete ITEMS.rename;

// 다음 레벨까지의 경험치. 떼로 몰아 잡으면 지금 게임보다 예닐곱 배 빨리 잡으므로 그만큼 늘렸다(지금 게임은 레벨의 세제곱). 1장(Lv 10)을 마치는 데 저절로 하는 손으로 20분, 사람으로 50분쯤
const NEED = lv => Math.round(lv ** 2.5 * 1.2) * 10;
MONS.kdust.exp = 250; MONS.kscare.exp = 700; MONS.tanuki2.exp = 2000; MONS.general.exp = 4500;

// 승급 시험(장승고개, trial.js): 레벨 10, 20, 30, 40 에 한 번씩 밤을 버틴다. beat 초마다 장승 하나가 눈을 뜨고, 그때마다 HP 를 heal 만큼 돌려준다. 통과하면 스킬 점수 하나와 나무의 다음 줄
// many 마디마다 한꺼번에 깨어 있는 수(휴대폰), big 그 가운데 큰 어둑시니, grow 그냥 두면 다 자라는 데 걸리는 초. at 차례마다의 레벨과 체력, 데미지의 곱, 방어도에 더하는 몫, 그때쯤 사람의 방어도(armor)
Object.assign(MONS, { gloom: { name: '어둑시니', lv: 12, hp: 60, ac: 3, dmg: [9, 13], exp: 0, aggro: 1 }, shade: { name: '큰 어둑시니', lv: 14, hp: 560, ac: 1, dmg: [14, 20], exp: 0, aggro: 1 } });
const TRIAL = { sec: 180, beat: 36, heal: .2, many: [[10, 8], [15, 11], [20, 15], [25, 18], [30, 22]], big: [0, 0, 1, 2, 2], grow: 18, bite: 3.2, at: [{ lv: 10, hp: 1, dmg: 1, ac: 0, armor: -13 }, { lv: 20, hp: 2.6, dmg: 1.9, ac: 3, armor: -19 }, { lv: 30, hp: 5.5, dmg: 3, ac: 6, armor: -25 }, { lv: 40, hp: 10, dmg: 4.4, ac: 9, armor: -31 }] };

// 걸어 들어갈 수 있는 사냥터. 나머지는 마을 길과 게시판, 순간이동 문에 '준비 중'으로 보인다. 새 사냥터를 여는 날 여기에 더한다
const UNLOCKED = ['near', 'paddy', 'bamboo', 'deep'];
// 허수아비 논밭: 새 맵에는 새 몬스터만(들쥐는 빠짐). 왕 허수아비는 내 직업의 무쇠 무기를 꼭 떨어뜨린다
{ const z = ZONES.find(z => z.id === 'paddy'); z.mons = [['acorn', 6], ['scare', 4]]; Object.assign(z.drop, { bossWpn: 1, wpnTier: 2, gear: .013, fine: .2 }); }
// 대나무 골: 2장의 첫 사냥터. 무쇠가 흔해지고 둔갑 너구리는 무쇠 무기를 꼭 떨어뜨린다
{ const z = ZONES.find(z => z.id === 'bamboo'); Object.assign(z.drop, { bossWpn: 1, wpnTier: 2, gear: .013, fine: .3 }); }
// 깊은 대숲: 무쇠 가운데서도 글이 많이 붙은 것이 나온다
{ const z = ZONES.find(z => z.id === 'deep'); Object.assign(z.drop, { bossWpn: 1, wpnTier: 2, gear: .014, fine: .36 }); }
// 장비가 떨어질 확률. 떼로 몰아 잡으므로 1분에 하나쯤이 되게 한다(fine: 한 단계 높은 것이 나올 몫)
ZONES.find(z => z.id === 'near').drop.gear = .011;

// 다섯 도깨비불 (2027-01-01 사용자가 고름). 우두머리가 삼킨 불을 되찾아 하나를 무기에 담는다. 맞는 상대(beats)에게는 데미지 FIT 배, 맞지 않아도 손해는 없다
// 불은 쇠를 녹이고, 쇠는 나무를 베고, 나무는 흙을 뚫고, 흙은 물을 막고, 물은 불을 끈다. 적힌 차례가 곧 이기는 차례
// hue 불꽃의 [테, 속, 심지], light 둘레를 비추는 빛, ink 숫자의 빛깔, bits 튀는 조각의 빛깔, boss 그 불을 삼킨 우두머리, tag 별명 앞에 붙는 말(불꽃 회오리 기사). 나머지는 불마다의 성질
const FIT = 1.5, FLAMES = {
  fire: { name: '불', tag: '불꽃', beats: 'metal', boss: 'hornking', hue: [0xa81c10, 0xff6a24, 0xfff0b0], light: 0xffa050, ink: '#ffa05a', bits: [0xffd060, 0xff7a24, 0xfff0a8], burn: .12, times: 3, every: .8, reach: 1.7, many: 2, about: '몬스터가 불타고 옆으로 번짐' },
  metal: { name: '쇠', tag: '강철', beats: 'wood', boss: 'general', hue: [0x7c8cb0, 0xd7e2f6, 0xffffff], light: 0xe4ecff, ink: '#eef4ff', bits: [0xffffff, 0xc8d6f0], crit: 15, about: '치명타 확률 +15%' },
  wood: { name: '나무', tag: '가시', beats: 'earth', boss: 'kscare', hue: [0x0f6b2c, 0x4fd35a, 0xe9ffd0], light: 0x5fe070, ink: '#9dff86', bits: [0x6fe06a, 0x3fae4c, 0xb8f08a], heal: .02, about: '때릴 때마다 HP 2% 회복' },
  earth: { name: '흙', tag: '바위', beats: 'water', boss: 'kdust', hue: [0x8a5208, 0xe9a21c, 0xfff0b0], light: 0xffb838, ink: '#ffcf52', bits: [0xb9803a, 0x8a5a2a, 0xe0b060], echo: .3, reach: 1.8, about: '둘레 몬스터에게도 데미지 30%' },
  water: { name: '물', tag: '안개', beats: 'fire', boss: 'reaper', hue: [0x123a9c, 0x3f9cff, 0xdff4ff], light: 0x4aa4ff, ink: '#8fd0ff', bits: [0x5fb4ff, 0x2f86f0, 0x9fdcff], slow: .6, long: 2.2, about: '몬스터가 40% 느려짐' },
};
// 몬스터의 속성은 생김새를 따른다: 먼지와 돌은 흙, 짚과 도토리는 나무, 갑옷을 입으면 쇠, 젖어 있으면 물, 타고 있으면 불
const NATURE = { dust: 'earth', rat: 'earth', kdust: 'earth', acorn: 'wood', scare: 'wood', kscare: 'wood', shoot: 'metal', tanuki: 'metal', tanuki2: 'metal', bghost: 'metal', broom: 'metal', general: 'metal' };          // 대숲의 것은 쇠: 흩어진 쇠의 불이 깃들어 눈과 입에서 흰빛이 샌다

/* ---- 장비에 붙는 글. 몬스터가 떨어뜨리거나 상으로 받은 장비에 한 줄에서 세 줄까지 붙고, 가게의 것에는 없다. 물건에는 w: [[글, 값], …] 으로 적힌다
   v: 장비의 단계(나무, 무쇠, 저승)마다 [적어도, 많아도], step 값의 눈금. 주력과 곁의 스킬을 올리는 글은 tree.js 의 가지에서 저절로 생긴다(life.js 의 WORD) */
const plus = (ko, unit = '%') => n => `${ko} +${n}${unit}`, minus = (ko, unit = '%') => n => `${ko} -${n}${unit}`;
const WORDS = {
  dmg: { say: plus('데미지'), v: [[3, 5], [5, 8], [8, 12]] }, cdmg: { say: plus('치명타 데미지'), v: [[12, 18], [20, 32], [32, 48]] }, crit: { say: plus('치명타율'), v: [[2, 3], [3, 5], [5, 7]] }, aspd: { say: plus('공격 속도'), v: [[3, 4], [4, 7], [7, 10]] },
  lord: { say: plus('우두머리 데미지'), v: [[10, 15], [16, 25], [25, 38]] }, fit: { say: plus('상성 데미지'), v: [[6, 9], [9, 14], [14, 20]] }, night: { say: plus('밤에 데미지'), v: [[9, 14], [14, 22], [22, 32]] }, crowd: { say: plus('다섯 마리부터 데미지'), v: [[5, 7], [7, 11], [11, 16]] },
  hp: { say: plus('최대 HP'), v: [[3, 5], [5, 8], [8, 12]] }, ac: { say: plus('방어도', ''), v: [[1, 1], [1, 2], [2, 3]] }, ward: { say: minus('받는 데미지'), v: [[2, 3], [3, 5], [5, 7]] }, regen: { say: plus('HP 회복', ''), v: [[1, 2], [2, 4], [4, 7]] }, feast: { say: plus('처치 회복 HP'), v: [[.2, .4], [.4, .7], [.7, 1]], step: .1 },
  rage: { say: plus('용기 회복'), v: [[6, 9], [9, 14], [14, 20]] }, cdr: { say: minus('스킬 다시 쓰기', '초'), v: [[.2, .3], [.3, .5], [.5, .8]], step: .1 }, run: { say: plus('이동 속도'), v: [[3, 4], [4, 6], [6, 9]] },
  coin: { say: plus('엽전'), v: [[10, 15], [15, 25], [25, 40]] }, exp: { say: plus('경험치'), v: [[3, 5], [5, 8], [8, 12]] }, luck: { say: plus('장비 발견'), v: [[5, 8], [8, 14], [14, 20]] },
};
// 칸마다 붙을 수 있는 글. main 주력 +n, wide 주력의 넓이, side 곁의 스킬 +n. 두 번 적힌 것은 두 배로 잘 붙는다
const POOL = {
  weapon: ['main', 'main', 'wide', 'dmg', 'cdmg', 'rage', 'lord'], helm: ['main', 'hp', 'crit', 'cdr', 'lord', 'exp'], armor: ['hp', 'ac', 'ward', 'regen', 'feast'], cloak: ['side', 'side', 'crowd', 'night', 'fit', 'ward'], glove: ['wide', 'crit', 'cdmg', 'aspd', 'rage'], boots: ['run', 'hp', 'ac', 'regen', 'luck'], shield: ['hp', 'ac', 'ward', 'regen', 'feast'],
  neck: ['main', 'rage', 'feast', 'cdr', 'coin', 'exp'], ring: ['crit', 'aspd', 'fit', 'regen', 'coin', 'luck'], ear: ['side', 'hp', 'cdr', 'ward', 'luck'],
};
// 몇 줄이 붙는지(한 줄, 두 줄, 세 줄의 몫)와, 갈래의 글이 내가 키우는 가지의 것으로 정해질 확률(나머지는 다섯 가운데 아무거나). LINE 은 줄 수마다의 빛깔(파랑, 노랑, 주황)
const LINES = { mob: [60, 32, 8], gold: [0, 65, 35], boss: [0, 60, 40] }, MINE = .35, LINE = ['', '#86bbff', '#ffdf5a', '#ffa04a'];
// 글의 수치: 주력 +n 은 무기에 더 크게 붙는다. wide 의 둘째 줄은 길이를 늘이는 가지(검풍, 질풍)의 것
const LEVELS = { weapon: [[1, 2], [2, 3], [3, 4]], other: [[1, 1], [1, 2], [2, 2]] }, WIDTH = [[[4, 6], [6, 9], [9, 12]], [[6, 8], [8, 13], [13, 17]]];
