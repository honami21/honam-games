// 스킬트리의 표. 마을 당산나무에 등불(점수)을 하나씩 건다. 누구나 찍는 줄기(trunk), 줄기 한가운데의 스킬(side, Q E R 에 놓인다), 주력 스킬마다 뻗은 가지 다섯(limbs)
// 가지 하나는 아래에서부터 주력(노랑) → 변형 셋 가운데 하나(파랑) → 가지 패시브(빨강) → 핵심 패시브(보라)이고, 끝까지 찍으면 35점이다. 점수가 가장 많은 가지가 별명이 된다(회오리 기사)
// 주력은 기다리는 시간 없이 용기만 쓴다. 한 번에 cost 를 쓰고 맞은 몬스터마다 back 을 돌려받아, 네 마리부터는 끊기지 않는다. 크게 몰수록 이득
// 직업마다 한 그루(TREES). 뼈대와 줄기, 오랏줄과 오방신은 함께 쓰고, 가지 다섯과 첫 스킬(Q), 우두머리 무기의 모양이 다르다. 지금 하는 직업의 것이 TREE 이고 life.js 가 저장을 읽으며 갈아 끼운다
'use strict';
const pct = v => (v < .1 ? Math.round(v * 1000) / 10 : Math.round(v * 100)) + '%', far1 = v => Math.round(v * 10) / 10 + 'm';
const TREES = {};
/* 모든 직업이 함께 쓰는 것 */
const ROOTS = {
  all: 58,                    // 레벨마다 하나(49), 승급 시험 넷, 이야기 다섯 장
  cost: 10, back: 2.5, bossBack: 7, calm: 50, fee: 40,                    // 주력이 쓰는 용기와 돌려받는 용기(우두머리에게서는 더), 싸우지 않을 때 머무는 용기, 다시 찍는 값(레벨마다)
  rows: [[1, 0], [10, 5], [20, 5], [30, 20]],                    // 주력, 변형, 가지, 핵심이 열리는 [레벨, 먼저 찍을 점수]. 변형과 가지는 주력에, 핵심은 그 가지 전체에 찍은 점수를 본다
  /* 창에 놓이는 자리. 모두 칸(3px)으로 잰다: 그림의 크기, 가지 다섯의 x, 줄마다의 y 와 등롱의 너비, 변형 사이, 줄기 마디 [양옆 묶음의 가운데까지, y, 사이, 너비], 스킬 [y, 사이, 너비], 가지가 줄기에서 주력까지 뻗는 길 [가운데에서 옆으로, y](가운데, 안쪽, 바깥 가지). 당산나무 그림(tools 의 tree.py)도 이 값을 읽는다 */
  map: { w: 310, h: 190, x: [31, 93, 155, 217, 279], y: [124, 88, 55, 22], size: [26, 16, 18, 22], fan: 19, cx: 155, root: [98, 165, 37, 18], side: [164, 29, 22], vines: [[[0, 176], [-1, 160], [1, 143]], [[3, 166], [16, 150], [35, 141], [50, 135]], [[6, 174], [30, 161], [62, 154.5], [92, 150], [113, 141]]] },
  hues: ['gold', 'blue', 'red', 'violet'],                    // 가지가 자란 만큼 짙어지는 주력의 빛깔
  trunk: {
    crit: { name: '치명타율', max: 5, per: 2, say: v => `+${v}%` }, cdmg: { name: '치명타 데미지', max: 5, per: 8, say: v => `+${v}%` }, hp: { name: '최대 HP', max: 5, per: 4, say: v => `+${v}%` }, ac: { name: '방어', max: 5, per: 1, say: v => `AC -${v}` },
    rage: { name: '용기 회복', max: 5, per: 8, say: v => `+${v}%` }, feast: { name: '처치 회복', max: 5, per: .3, say: v => `HP +${Math.round(v * 10) / 10}%` },
  },
  /* 주력 말고 Q E R 에 놓이는 스킬. 용기를 쓰지 않고 기다렸다 쓴다. 찍은 점수를 모두 더해 need 가 되면 열린다. 함수로 적은 것은 점수마다 자란다 */
  side: {
    rope: { name: '오랏줄', img: 'sk-rope', hue: 'blue', max: 5, need: 4, reach: n => 7.5 + .5 * n, mult: n => .4 + .1 * n, bind: n => 1 + .2 * n, most: 40, cd: n => 12.5 - .5 * n, say: n => `둘레 ${far1(7.5 + .5 * n)}에서 끌어모음 · ${Math.round((1 + .2 * n) * 10) / 10}초 묶음` },
    /* 오방신: 무기에 담은 도깨비불에 따라 다른 신수가 나온다. 세기(mult)는 점수마다 자라고, 신수마다의 몫은 forms. 몫의 합은 떼 하나를 치울 만큼(6 안팎), 백호만 하나를 노려 두 배 */
    gods: { name: '오방신', img: 'sk-gods', hue: 'violet', max: 5, need: 10, mult: n => 1 + .15 * (n - 1), cd: n => 33.5 - 1.5 * n, forms: {
      fire: { name: '주작', img: 'sk-jujak', reach: 14, wide: 3, mult: 4.8, burn: .35, long: 4, say: (f, m) => `앞으로 ${far1(f.reach)} · 데미지 ${pct(f.mult * m)}<br>불길 ${f.long}초 · 0.4초마다 ${pct(f.burn * m)}` },
      wood: { name: '청룡', img: 'sk-cheong', far: 9, r: 4.4, times: 6, mult: 1, bind: 3, heal: .03, say: (f, m) => `둘레 ${far1(f.r)} · 데미지 ${pct(f.mult * m)} 여섯 번<br>${f.bind}초 묶음 · HP ${pct(f.heal * f.times)}` },
      earth: { name: '황룡', img: 'sk-hwang', far: 9, r: 5.6, mult: 3, stun: 1.5, say: (f, m) => `둘레 ${far1(f.r)} · 데미지 ${pct(f.mult * m)} 두 번<br>기절 ${f.stun}초` },
      metal: { name: '백호', img: 'sk-baekho', far: 11, r: 2.9, mult: 4, side: 1.5, stun: 1, say: (f, m) => `하나에게 데미지 ${pct(f.mult * m)} 세 번<br>곁에는 ${pct(f.side * m)}` },
      water: { name: '현무', img: 'sk-hyeonmu', ahead: 3.2, r: 8, mult: 2.8, slow: 4, ward: .3, keep: 6, say: (f, m) => `둘레 ${far1(f.r)} · 데미지 ${pct(f.mult * m)} 두 번<br>끌어모음 · 방패 HP ${pct(f.ward)}` },
    }, say: () => '' },
  },
};
/** 직업의 나무를 뼈대에 접붙인다. quick 은 Q 에 놓이는 그 직업의 스킬 */
const graft = (cls, { limbs, lords, quick }) => { TREES[cls] = { ...ROOTS, cls, limbs, lords, side: { ...quick, ...ROOTS.side } }; };

/* ---- 기사(양손검): 몰고 다니거나, 꿰거나, 한가운데 서서 벤다 */
graft('sword', {
  quick: { rush: { name: '몰이 돌진', img: 'sk-rush', hue: 'gold', max: 5, need: 1, reach: 5, call: n => 6 + .8 * n, cd: n => 6.4 - .4 * n, say: n => `앞으로 5m 돌진 · 둘레 ${far1(6 + .8 * n)}에서 부름` } },
  /* mult 데미지 배수, grow 한 점마다 세지는 몫, beat 한 번 쓰는 데 걸리는 초, reach 닿는 거리(m) */
  limbs: {
    whirl: { name: '회오리', skill: '회오리 베기', mult: .54, grow: .07, beat: .42, reach: 2.6, say: m => `둘레 ${far1(m.reach)} · 데미지 ${pct(m.mult)}`,
      turns: [{ name: '빨아들이는 바람', pull: n => 3.6 + .5 * n, say: n => `둘레 ${far1(3.6 + .5 * n)}에서 끌어당김` }, { name: '몰아치는 바람', fast: n => .09 * n, say: n => `빠르기 +${pct(.09 * n)}` }, { name: '흩날리는 칼날', mult: n => .26 + .05 * n, many: 3, say: n => `칼날 셋 · 데미지 ${pct(.26 + .05 * n)}` }],
      leaf: { name: '넓은 바람', wide: n => .03 * n, say: n => `베는 넓이 +${pct(.03 * n)}` }, top: { name: '태풍의 눈', per: n => .007 * n, most: 15, boss: 8, say: n => `한 마리마다 데미지 +${pct(.007 * n)} · 우두머리는 여덟 몫` } },
    quake: { name: '태산', skill: '태산 내려찍기', mult: 1.85, grow: .07, beat: .84, reach: 2.7, say: m => `앞쪽 둘레 ${far1(m.reach)} · 데미지 ${pct(m.mult)}`,
      turns: [{ name: '갈라지는 땅', mult: n => .5 + .07 * n, long: n => 5 + .5 * n, say: n => `앞으로 ${far1(5 + .5 * n)} · 데미지 ${pct(.5 + .07 * n)}` }, { name: '짓누르기', stun: n => .6 + .18 * n, say: n => `기절 ${Math.round((.6 + .18 * n) * 10) / 10}초` }, { name: '여진', mult: n => .35 + .07 * n, say: n => `한 번 더 · 데미지 ${pct(.35 + .07 * n)}` }],
      leaf: { name: '급소 부수기', cdmg: n => 6 * n, say: n => `치명타 데미지 +${6 * n}%` }, top: { name: '산울림', echo: n => .16 * n, say: n => `한 방에 잡으면 둘레에 ${pct(.16 * n)}` } },
    gust: { name: '검풍', skill: '칼바람 날리기', mult: .96, grow: .07, beat: .48, reach: 10, wide: 1, say: m => `앞으로 ${far1(m.reach)} 꿰뚫음 · 데미지 ${pct(m.mult)}`,
      turns: [{ name: '세 갈래 바람', mult: n => .35 + .07 * n, say: n => `양옆 데미지 ${pct(.35 + .07 * n)}` }, { name: '되돌아오는 바람', mult: n => .45 + .08 * n, say: n => `돌아올 때 데미지 ${pct(.45 + .08 * n)}` }, { name: '밀어내는 바람', push: n => 1 + .35 * n, say: n => `${far1(1 + .35 * n)} 밀어냄` }],
      leaf: { name: '빠른 손', aspd: n => 2.5 * n, say: n => `공격 속도 +${2.5 * n}%` }, top: { name: '먼 바람', per: n => .01 * n, say: n => `1m 멀 때마다 데미지 +${n}%` } },
    dash: { name: '질풍', skill: '돌진 베기', mult: 1.55, grow: .07, beat: .52, reach: 5.6, wide: 1.6, end: 2.2, last: .5, back: 5, say: m => `앞으로 ${far1(m.reach)} 돌진 · 데미지 ${pct(m.mult)}`, more: '멈출 때 둘레에 50%',
      turns: [{ name: '두 번 달리기', mult: n => .3 + .05 * n, say: n => `한 번 더 돌진 · 데미지 ${pct(.3 + .05 * n)}` }, { name: '도깨비불 길', mult: n => .16 + .03 * n, say: n => `2.4초 · 0.4초마다 ${pct(.16 + .03 * n)}` }, { name: '잔상', slip: n => .2 + .08 * n, say: n => `돌진과 그 뒤 ${Math.round((.2 + .08 * n) * 100) / 100}초 무적` }],
      leaf: { name: '가벼운 발', run: n => .015 * n, say: n => `이동 속도 +${pct(.015 * n)}` }, top: { name: '멎지 않는 바람', per: n => .012 * n, most: 8, say: n => `이어 쓸 때마다 데미지 +${pct(.012 * n)}, 8번까지` } },
    gore: { name: '혈검', skill: '피의 검', mult: 1.4, grow: .07, beat: .58, reach: 3.1, pay: .03, suck: .008, say: m => `앞쪽 ${far1(m.reach)} · 데미지 ${pct(m.mult)}`, more: 'HP 3% 씀 · 한 마리마다 0.8% 흡수',
      turns: [{ name: '출혈', mult: n => .1 + .02 * n, say: n => `0.5초마다 ${pct(.1 + .02 * n)} · 네 번` }, { name: '피 터뜨리기', mult: n => .35 + .09 * n, say: n => `쓰러지며 둘레에 ${pct(.35 + .09 * n)}` }, { name: '피 방패', ward: n => .1 + .04 * n, say: n => `넘친 회복이 방패로, HP의 ${pct(.1 + .04 * n)}까지` }],
      leaf: { name: '흡혈', drain: n => .003 * n, say: n => `데미지의 ${pct(.003 * n)} 흡수` }, top: { name: '배수진', low: n => .16 * n, say: n => `HP가 낮을수록 데미지 최대 +${pct(.16 * n)}` } },
  },
  /* 우두머리 무기(table.js 의 WEAPONS 에서 lord)를 들면 주력마다 달라지는 모양. mult 는 그 주력 데미지의 몫.
     many 몇 개, r 하나가 닿는 거리, out 주력이 닿는 거리보다 얼마나 바깥을 도는지, again 같은 몬스터를 다시 치는 사이(초), spin 한 번 도는 빠르기(라디안/초), gap every 사이(초), step 몇 m 마다, far 날아가는 거리 */
  lords: {
    kdust: {
      whirl: { many: 3, mult: .6, at: .64, sway: .30, r: .8, again: .6, spin: 4.6, say: m => `돌덩이 셋이 함께 돎 · 데미지 ${pct(m.mult)}` }, quake: { times: 2, mult: .45, gap: .55, r: 3.4, say: m => `장승이 솟아 두 번 더 울림 · 데미지 ${pct(m.mult)}` }, gust: { step: 1.5, mult: .55, r: 1.7, say: m => `지나간 땅에서 돌기둥 · 데미지 ${pct(m.mult)}` },
      dash: { many: 8, mult: .75, far: 4.4, r: .55, say: m => `멈출 때 돌 여덟이 튐 · 데미지 ${pct(m.mult)}` }, gore: { most: 6, mult: .38, r: 1.6, stun: .5, say: m => `여섯 마리까지 돌로 굳었다 깨짐 · 둘레에 ${pct(m.mult)}` },
    },
    kscare: {
      whirl: { many: 6, mult: .55, at: .76, sway: .26, r: .65, again: .6, spin: 3.4, say: m => `까마귀 여섯이 함께 돎 · 데미지 ${pct(m.mult)}` }, quake: { many: 5, mult: .5, r: 2.1, far: 1.9, say: m => `앞땅에서 낫 다섯이 솟음 · 데미지 ${pct(m.mult)}` }, gust: { times: 3, every: .24, mult: .42, r: 1.7, say: m => `낫이 날아가 떼에서 세 번 더 돎 · 데미지 ${pct(m.mult)}` },
      dash: { many: 3, mult: .6, r: 2.3, say: m => `멈출 때 짚 분신 셋이 함께 벰 · 데미지 ${pct(m.mult)}` }, gore: { mult: .22, r: 3.9, say: m => `커다란 낫이 둘레를 한 바퀴 · 데미지 ${pct(m.mult)}` },
    },
  },
});

/* ---- 궁수(활): 멀리서 떼의 자리를 골라 쏜다. far 는 겨눌 수 있는 거리(m), reach 는 화살이 퍼지거나 날아가는 거리 */
graft('bow', {
  quick: { call: { name: '우는살', img: 'sk-call', hue: 'gold', max: 5, need: 1, reach: 13, call: n => 7 + .8 * n, long: 2.6, cd: n => 7.4 - .4 * n, say: n => `소리 난 곳으로 둘레 ${far1(7 + .8 * n)}에서 몰려옴` } },
  limbs: {
    rain: { name: '소나기', skill: '화살비', mult: 1.16, grow: .07, beat: .62, reach: 2.5, far: 11, say: m => `겨눈 곳 둘레 ${far1(m.reach)} · 데미지 ${pct(m.mult)}`,
      turns: [{ name: '머무는 먹구름', long: n => 1 + .2 * n, every: .3, mult: n => .08 + .016 * n, say: n => `${Math.round((1 + .2 * n) * 10) / 10}초 더 내림 · 0.3초마다 ${pct(.08 + .016 * n)}` }, { name: '못 박는 비', root: n => .5 + .15 * n, say: n => `${Math.round((.5 + .15 * n) * 100) / 100}초 발 묶임` }, { name: '갈라지는 구름', mult: n => .25 + .05 * n, say: n => `곁의 떼에도 내림 · 데미지 ${pct(.25 + .05 * n)}` }],
      leaf: { name: '넓은 비', wide: n => .03 * n, say: n => `쏟아지는 넓이 +${pct(.03 * n)}` }, top: { name: '장대비', per: n => .012 * n, most: 8, near: 2.6, say: n => `같은 자리에 이을 때마다 데미지 +${pct(.012 * n)}, 8번까지` } },
    pierce: { name: '관통', skill: '꿰뚫는 화살', mult: 1.95, grow: .07, beat: .64, reach: 13, wide: .95, say: m => `앞으로 ${far1(m.reach)} 꿰뚫음 · 데미지 ${pct(m.mult)}`,
      turns: [{ name: '꼬치 꿰기', drag: n => 2 + .5 * n, say: n => `꿴 몬스터를 ${far1(2 + .5 * n)} 끌고 감` }, { name: '되튀는 화살', mult: n => .4 + .08 * n, say: n => `끝에서 되튐 · 데미지 ${pct(.4 + .08 * n)}` }, { name: '갈라지는 살촉', mult: n => .22 + .04 * n, say: n => `꿸 때마다 조각 둘 · 데미지 ${pct(.22 + .04 * n)}` }],
      leaf: { name: '급소 꿰기', cdmg: n => 6 * n, say: n => `치명타 데미지 +${6 * n}%` }, top: { name: '줄줄이', per: n => .016 * n, most: 12, say: n => `한 마리 꿸 때마다 데미지 +${pct(.016 * n)}, 12마리까지` } },
    fan: { name: '부채', skill: '다발 화살', mult: 1.74, grow: .07, beat: .54, reach: 6.6, many: 9, open: 80, most: 2, say: m => `화살 아홉 · 데미지 ${pct(m.mult)}`, more: '한 마리에 두 대까지',
      turns: [{ name: '물러서며 쏘기', hop: n => 1.6 + .16 * n, slip: .35, say: n => `뒤로 ${far1(1.6 + .16 * n)} 뛰며 무적` }, { name: '사방 쏘기', mult: n => .5 + .08 * n, every: 3, many: 14, say: n => `세 번째마다 둘레로 · 데미지 ${pct(.5 + .08 * n)}` }, { name: '튕기는 살', mult: n => .25 + .045 * n, far: 3.6, say: n => `맞고 옆으로 튕김 · 데미지 ${pct(.25 + .045 * n)}` }],
      leaf: { name: '빠른 손', aspd: n => 2.5 * n, say: n => `공격 속도 +${2.5 * n}%` }, top: { name: '코앞', close: 2.6, near: n => .08 * n, say: n => `2.6m 안 데미지 +${pct(.08 * n)}` } },
    trap: { name: '덫', skill: '도깨비 덫', mult: 1.9, grow: .07, beat: .46, reach: 2.4, far: 8, near: .9, arm: .26, most: 6, long: 15, say: m => `밟으면 둘레 ${far1(m.reach)} · 데미지 ${pct(m.mult)}`, more: '여섯까지 · 15초',
      turns: [{ name: '빨아들이는 덫', pull: n => 2.4 + .2 * n, say: n => `터지며 둘레 ${far1(2.4 + .2 * n)}에서 끌어당김` }, { name: '연달아 덫', per: n => .15 + .04 * n, far: 3.4, say: n => `곁의 덫도 함께 터짐 · 하나마다 데미지 +${pct(.15 + .04 * n)}` }, { name: '도깨비불 덫', mult: n => .18 + .034 * n, say: n => `2.4초 불길 · 0.4초마다 ${pct(.18 + .034 * n)}` }],
      leaf: { name: '가벼운 발', run: n => .015 * n, say: n => `이동 속도 +${pct(.015 * n)}` }, top: { name: '묵은 덫', per: n => .02 * n, most: 8, say: n => `1초 묵을 때마다 데미지 +${pct(.02 * n)}, 8초까지` } },
    hawk: { name: '매부리', skill: '매 부리기', mult: .56, grow: .07, beat: .66, reach: 1.35, far: 12, every: .86, long: 6, most: 3, say: m => `6초 동안 둘레 ${far1(m.reach)} 낚아챔 · 데미지 ${pct(m.mult)}`, more: '매 셋까지',
      turns: [{ name: '낚아채기', pull: n => 2 + .3 * n, say: n => `내리꽂으며 둘레 ${far1(2 + .3 * n)}에서 모음` }, { name: '매 한 쌍', more: 1, long: n => .5 * n, say: n => `매 하나 더 · ${Math.round(5 * n) / 10}초 더` }, { name: '사냥감 표시', mark: n => .08 + .024 * n, long: 4, say: n => `맞은 몬스터가 받는 데미지 +${pct(.08 + .024 * n)}` }],
      leaf: { name: '매의 눈', crit: n => n, say: n => `치명타율 +${n}%` }, top: { name: '사냥 본능', per: n => .01 * n, most: 10, long: 6, say: n => `매가 잡을 때마다 매 데미지 +${pct(.01 * n)}, 10번까지` } },
  },
  lords: {
    kdust: {
      rain: { many: 3, mult: .4, r: 1.5, say: m => `돌덩이 셋이 함께 떨어짐 · 데미지 ${pct(m.mult)}` }, pierce: { step: 1.6, mult: .45, r: 1.6, say: m => `지나간 땅에서 돌기둥 · 데미지 ${pct(m.mult)}` }, fan: { many: 3, mult: .55, far: 6, r: .6, say: m => `돌덩이 셋이 함께 구름 · 데미지 ${pct(m.mult)}` },
      trap: { times: 2, mult: .3, gap: .5, r: 2.7, say: m => `장승이 솟아 두 번 더 울림 · 데미지 ${pct(m.mult)}` }, hawk: { every: 3, mult: 1.3, r: 1.9, say: m => `세 번째마다 돌덩이를 떨굼 · 데미지 ${pct(m.mult)}` },
    },
    kscare: {
      rain: { times: 3, every: .24, mult: .22, r: 2.7, say: m => `낫이 내려와 세 번 벰 · 데미지 ${pct(m.mult)}` }, pierce: { times: 3, every: .22, mult: .34, r: 1.7, say: m => `낫이 따라가 떼에서 세 번 돎 · 데미지 ${pct(m.mult)}` }, fan: { many: 2, mult: .34, far: 5.5, say: m => `짚 분신 둘이 함께 쏨 · 데미지 ${pct(m.mult)}` },
      trap: { many: 4, mult: .3, far: 5, r: .8, say: m => `까마귀 넷이 튀어나옴 · 데미지 ${pct(m.mult)}` }, hawk: { many: 2, mult: .35, r: 1.3, say: m => `까마귀 둘이 매를 따름 · 데미지 ${pct(m.mult)}` },
    },
  },
});

/* ---- 마법사(지팡이): 떼를 세워 놓고 친다. 몬스터에서 몬스터로 튀기거나, 얼려 깨뜨리거나, 불을 깔고 끌고 다니거나, 모았다 떨어뜨리거나, 쓰러진 것을 내 편으로 일으킨다 */
graft('mage', {
  quick: { blink: { name: '축지', img: 'sk-blink', hue: 'gold', max: 5, need: 1, reach: 6, call: n => 7 + .8 * n, long: 2.6, cd: n => 7.6 - .4 * n, say: n => `6m 건너뜀 · 남은 제웅이 둘레 ${far1(7 + .8 * n)}에서 불러들임` } },
  limbs: {
    bolt: { name: '벼락', skill: '번개 사슬', mult: 1, grow: .07, beat: .6, reach: 3.1, far: 10, many: 6, lone: .8, say: m => `여섯 마리까지 옮겨 튐 · 데미지 ${pct(m.mult)}`, more: '많이 모여 있을수록 멀리',
      turns: [{ name: '갈라지는 벼락', more: n => 1 + n, say: n => `두 갈래로 갈라져 ${1 + n}마리 더` }, { name: '되돌아오는 벼락', mult: n => .35 + .07 * n, say: n => `끝에서 되돌아옴 · 데미지 ${pct(.35 + .07 * n)}` }, { name: '당기는 벼락', pull: n => 1.2 + .25 * n, say: n => `맞은 몬스터를 ${far1(1.2 + .25 * n)} 끌어모음` }],
      leaf: { name: '멀리 튀는 벼락', wide: n => .03 * n, say: n => `튀는 거리 +${pct(.03 * n)}` }, top: { name: '천둥', per: n => .012 * n, most: 12, say: n => `한 마리 건널 때마다 데미지 +${pct(.012 * n)}, 12마리까지` } },
    ice: { name: '서리', skill: '얼음 기둥', mult: 1.35, grow: .07, beat: .55, reach: 2.6, far: 10, hold: 1, crack: 2, say: m => `겨눈 곳 둘레 ${far1(m.reach)} · 데미지 ${pct(m.mult)}`, more: '1초 얼림 · 언 몬스터는 깨지며 두 배',
      turns: [{ name: '깊은 얼음', hold: n => .4 + .16 * n, far: 1.5, say: n => `${Math.round((.4 + .16 * n) * 100) / 100}초 더 얼고 곁으로 번짐` }, { name: '튀는 얼음 조각', mult: n => .22 + .045 * n, r: 1.8, most: 3, say: n => `깨지며 조각이 튐 · 데미지 ${pct(.22 + .045 * n)}` }, { name: '서릿발 고리', mult: n => .4 + .08 * n, r: 2.6, say: n => `내 둘레에도 솟음 · 데미지 ${pct(.4 + .08 * n)}` }],
      leaf: { name: '날 선 얼음', crit: n => n, say: n => `치명타율 +${n}%` }, top: { name: '한겨울', per: n => .012 * n, most: 12, say: n => `언 몬스터 하나마다 데미지 +${pct(.012 * n)}, 12마리까지` } },
    fire: { name: '불바다', skill: '불바다', mult: .6, grow: .07, beat: .6, reach: 2.4, far: 9, tick: .55, every: .4, long: 3, most: 4, heat: 3, hot: .4, say: m => `겨눈 곳 둘레 ${far1(m.reach)} · 데미지 ${pct(m.mult)}<br>3초 불길 · 0.4초마다 ${pct(m.mult * .55)}`, more: '같은 자리에 이으면 세 번까지 더 뜨겁게',
      turns: [{ name: '번지는 불', mult: n => .2 + .04 * n, long: 2.2, say: n => `쓰러진 자리에도 불길 · 0.4초마다 ${pct(.2 + .04 * n)}` }, { name: '불기둥', mult: n => .5 + .1 * n, every: 1.2, r: 1.4, say: n => `1.2초마다 불기둥 · 데미지 ${pct(.5 + .1 * n)}` }, { name: '발자국 불', mult: n => .2 + .04 * n, keep: 3, long: 2.2, say: n => `지나간 자리에 불길 · 0.4초마다 ${pct(.2 + .04 * n)}` }],
      leaf: { name: '가벼운 도포', run: n => .015 * n, say: n => `이동 속도 +${pct(.015 * n)}` }, top: { name: '온 땅이 불', per: n => .01 * n, most: 12, say: n => `타는 몬스터 하나마다 데미지 +${pct(.01 * n)}, 12마리까지` } },
    star: { name: '별똥', skill: '별똥별', mult: 3.3, grow: .07, beat: 1, reach: 3.45, far: 11, charge: .86, least: [.22, .45], say: m => `다 모으면 둘레 ${far1(m.reach)} · 데미지 ${pct(m.mult)}`, more: '누르고 있는 만큼 커짐',
      turns: [{ name: '뒤따르는 별', many: 3, mult: n => .5 + .1 * n, r: 1.5, say: n => `작은 별 셋이 뒤따름 · 데미지 ${pct(.5 + .1 * n)}` }, { name: '달아오른 구덩이', mult: n => .3 + .06 * n, long: 2.4, say: n => `2.4초 불길 · 0.4초마다 ${pct(.3 + .06 * n)}` }, { name: '끌어당기는 별', pull: n => 3.2 + .25 * n, say: n => `모으는 동안 둘레 ${far1(3.2 + .25 * n)}에서 끌어당김` }],
      leaf: { name: '별빛 눈', cdmg: n => 6 * n, say: n => `치명타 데미지 +${6 * n}%` }, top: { name: '칠성', per: n => .08 * n, say: n => `일곱 별을 다 모으면 데미지 +${pct(.08 * n)}` } },
    soul: { name: '강령', skill: '혼 부리기', mult: .6, grow: .07, beat: .6, reach: 1.2, far: 11, many: 3, most: 6, long: 9, bite: .5, every: .8, say: m => `혼 셋 · 둘레 ${far1(m.reach)} · 데미지 ${pct(m.mult)}`, more: '쓰러진 요괴가 여섯까지 내 편으로 일어남',
      turns: [{ name: '더 큰 떼', more: n => 1 + Math.ceil(.6 * n), long: n => n, say: n => `되살린 요괴 ${1 + Math.ceil(.6 * n)}마리 더 · ${n}초 더` }, { name: '터지는 혼', mult: n => .8 + .14 * n, r: 1.7, say: n => `되살린 요괴가 사라지며 터짐 · 데미지 ${pct(.8 + .14 * n)}` }, { name: '돌아오는 혼', heal: n => .002 + .0008 * n, say: n => `되살린 요괴가 때릴 때마다 HP +${pct(.002 + .0008 * n)}` }],
      leaf: { name: '빠른 주문', aspd: n => 2.5 * n, say: n => `공격 속도 +${2.5 * n}%` }, top: { name: '백귀야행', per: n => .012 * n, most: 10, say: n => `되살린 요괴 하나마다 데미지 +${pct(.012 * n)}, 10마리까지` } },
  },
  lords: {
    kdust: {
      bolt: { every: 3, mult: .5, r: 1.5, say: m => `세 마리마다 돌덩이가 떨어짐 · 데미지 ${pct(m.mult)}` }, ice: { times: 2, mult: .3, gap: .5, r: 2.7, say: m => `장승이 솟아 두 번 더 울림 · 데미지 ${pct(m.mult)}` }, fire: { many: 4, mult: .9, far: 5, r: .6, say: m => `돌덩이 넷이 튀어 구름 · 데미지 ${pct(m.mult)}` },
      star: { many: 8, mult: .16, r: 1.2, say: m => `둘레로 돌기둥 여덟 · 데미지 ${pct(m.mult)}` }, soul: { times: 1, mult: .7, gap: .5, r: 2.4, every: 3, say: m => `세 번째마다 장승이 솟아 울림 · 데미지 ${pct(m.mult)}` },
    },
    kscare: {
      bolt: { many: 2, mult: .4, far: 5, r: .8, say: m => `까마귀 둘이 튀어나옴 · 데미지 ${pct(m.mult)}` }, ice: { many: 4, mult: .35, far: 1.7, r: 1.3, say: m => `낫 넷이 함께 솟아 벰 · 데미지 ${pct(m.mult)}` }, fire: { call: 6, mult: 1, say: m => `허수아비가 서서 둘레 ${far1(m.call)}에서 불러들임` },
      star: { many: 4, mult: .15, r: 1.5, say: m => `까마귀 넷이 내리꽂힘 · 데미지 ${pct(m.mult)}` }, soul: { many: 2, mult: .5, r: 1, say: m => `까마귀 혼 둘이 함께 낢 · 데미지 ${pct(m.mult)}` },
    },
  },
});

/* ---- 전사(한손검과 방패): 떼의 한가운데에 서서 받아 낸다. 맞으며 돌려주거나, 방패를 튕기거나, 밀어붙이거나, 밟아 울리거나, 깃발로 불러 모은다 */
graft('tank', {
  quick: { roar: { name: '호통', img: 'sk-roar', hue: 'gold', max: 5, need: 1, call: n => 8 + .8 * n, long: 3, ward: n => .2 + .03 * n, cd: n => 7.4 - .4 * n, say: n => `둘레 ${far1(8 + .8 * n)}에서 부름 · 3초 받는 데미지 -${pct(.2 + .03 * n)}` } },
  /* hard 그 스킬을 쓰는 동안 덜 아픈 몫, rebound 때린 몬스터가 되받는 몫 */
  limbs: {
    thorn: { name: '가시', skill: '가시 방패', mult: 1.1, grow: .07, beat: .56, reach: 3, hard: .35, rebound: 1.5, say: m => `둘레 ${far1(m.reach)} · 데미지 ${pct(m.mult)}<br>때린 몬스터에게 ${pct(m.mult * 1.5)}`, more: '쓰는 동안 받는 데미지 -35%',
      turns: [{ name: '피어나는 가시', mult: n => .5 + .1 * n, r: 1.5, say: n => `맞을 때마다 그 둘레에 가시가 솟음 · 데미지 ${pct(.5 + .1 * n)}` }, { name: '쏘아 내는 가시', mult: n => .4 + .08 * n, many: 8, far: 6.4, say: n => `가시 여덟이 날아가 박힘 · 데미지 ${pct(.4 + .08 * n)}` }, { name: '가시덩굴', pull: n => 3.6 + .4 * n, say: n => `둘레 ${far1(3.6 + .4 * n)}에서 끌어당김` }],
      leaf: { name: '질긴 가죽', hard: n => .02 * n, say: n => `받는 데미지 -${pct(.02 * n)}` }, top: { name: '고슴도치', per: n => .012 * n, most: 10, long: 3, say: n => `맞을 때마다 데미지 +${pct(.012 * n)}, 10번까지` } },
    disc: { name: '원반', skill: '방패 던지기', mult: .95, grow: .07, beat: .6, reach: 5, far: 11, many: 6, lone: .8, say: m => `여섯 마리까지 튕김 · 데미지 ${pct(m.mult)}`, more: '떨어져 있어도 5m까지 튕김',
      turns: [{ name: '둘로 갈라지는 방패', mult: n => .5 + .08 * n, say: n => `맞으며 둘로 갈라짐 · 둘째 데미지 ${pct(.5 + .08 * n)}` }, { name: '맴도는 방패', mult: n => .26 + .05 * n, times: 3, every: .2, r: 1.8, say: n => `끝에서 맴돌며 세 번 벰 · 데미지 ${pct(.26 + .05 * n)}` }, { name: '돌아와 울리는 방패', mult: n => .5 + .1 * n, r: 2.5, say: n => `돌아온 방패가 내 둘레를 울림 · 데미지 ${pct(.5 + .1 * n)}` }],
      leaf: { name: '멀리 튕기기', wide: n => .03 * n, say: n => `튕기는 거리 +${pct(.03 * n)}` }, top: { name: '먼 길', per: n => .006 * n, most: 15, say: n => `1m 날 때마다 데미지 +${pct(.006 * n)}, 15m까지` } },
    ram: { name: '황소', skill: '들이받기', mult: 1.45, grow: .07, beat: .78, reach: 5.2, wide: 1.7, end: 2.5, last: 1, wall: 1.6, boss: 1.2, stun: .8, back: 4, say: m => `앞으로 ${far1(m.reach)} 떼를 밀고 감 · 데미지 ${pct(m.mult)}<br>끝에서 들이받음 · 데미지 ${pct(m.mult)}`, more: '벽에 박으면 1.6배와 기절',
      turns: [{ name: '떠받기', mult: n => .5 + .1 * n, high: 2, stun: .7, say: n => `들이받은 떼가 떠올랐다 떨어짐 · 데미지 ${pct(.5 + .1 * n)}` }, { name: '갈라지는 길', mult: n => .4 + .08 * n, step: 1.3, r: 1.3, say: n => `지나온 길에서 바위가 솟음 · 데미지 ${pct(.4 + .08 * n)}` }, { name: '돌담', more: n => .07 * n, say: n => `멈추는 곳에 돌담이 솟아 늘 박음 · 데미지 +${pct(.07 * n)}` }],
      leaf: { name: '황소걸음', run: n => .015 * n, say: n => `이동 속도 +${pct(.015 * n)}` }, top: { name: '밀어붙이기', per: n => .012 * n, most: 12, say: n => `민 몬스터 하나마다 데미지 +${pct(.012 * n)}, 12마리까지` } },
    stomp: { name: '땅울림', skill: '발 구르기', mult: 1.15, grow: .07, beat: .58, reach: 3, stun: .5, say: m => `둘레 ${far1(m.reach)} · 데미지 ${pct(m.mult)}`, more: '0.5초 기절',
      turns: [{ name: '겹물결', mult: n => .4 + .08 * n, out: 2.2, say: n => `바깥으로 한 번 더 번짐 · 데미지 ${pct(.4 + .08 * n)}` }, { name: '솟는 바위', mult: n => .4 + .08 * n, many: 5, r: 1.2, say: n => `몬스터 다섯의 발밑에서 바위가 솟음 · 데미지 ${pct(.4 + .08 * n)}` }, { name: '얼얼한 땅', stun: n => .1 + .1 * n, more: n => .08 * n, say: n => `${Math.round((.1 + .1 * n) * 10) / 10}초 더 기절 · 기절한 몬스터에게 데미지 +${pct(.08 * n)}` }],
      leaf: { name: '넓은 울림', wide: n => .03 * n, say: n => `울리는 넓이 +${pct(.03 * n)}` }, top: { name: '지신밟기', every: 4, mult: n => .3 * n, wide: 1.35, say: n => `네 번째마다 크게 울림 · 데미지 +${pct(.3 * n)}` } },
    flag: { name: '깃발', skill: '깃발 꽂기', mult: .8, grow: .07, beat: .62, reach: 2.5, far: 9, tick: .5, every: .7, long: 6, most: 3, call: 7, say: m => `겨눈 곳 둘레 ${far1(m.reach)} · 데미지 ${pct(m.mult)}<br>6초 동안 0.7초마다 ${pct(m.mult * .5)}`, more: '둘레 7m의 떼를 불러 모음 · 셋까지',
      turns: [{ name: '휘몰아치는 깃발', pull: n => 3 + .4 * n, say: n => `꽂을 때 둘레 ${far1(3 + .4 * n)}에서 끌어모음` }, { name: '깃발 사이 불줄', mult: n => .2 + .04 * n, say: n => `깃발과 깃발 사이가 탐 · 0.4초마다 ${pct(.2 + .04 * n)}` }, { name: '승리의 깃발', heal: n => .003 + .001 * n, ward: n => .05 + .02 * n, r: 5, say: n => `깃발 곁에서 0.7초마다 HP +${pct(.003 + .001 * n)} · 받는 데미지 -${pct(.05 + .02 * n)}` }],
      leaf: { name: '드높은 사기', aspd: n => 2.5 * n, say: n => `공격 속도 +${2.5 * n}%` }, top: { name: '군기', per: n => .01 * n, most: 12, say: n => `깃발 곁의 몬스터 하나마다 데미지 +${pct(.01 * n)}, 12마리까지` } },
  },
  lords: {
    kdust: {
      thorn: { many: 8, mult: .3, r: 1.2, say: m => `둘레로 돌기둥 여덟 · 데미지 ${pct(m.mult)}` }, disc: { every: 3, mult: .5, r: 1.5, say: m => `세 마리마다 돌덩이가 떨어짐 · 데미지 ${pct(m.mult)}` }, ram: { many: 7, mult: .55, far: 5, r: .6, say: m => `멈출 때 돌 일곱이 앞으로 튐 · 데미지 ${pct(m.mult)}` },
      stomp: { times: 1, mult: .5, gap: .42, r: 3, say: m => `장승이 솟아 한 번 더 울림 · 데미지 ${pct(m.mult)}` }, flag: { times: 2, mult: .35, gap: .5, r: 2.7, say: m => `깃발 곁에 장승이 솟아 두 번 울림 · 데미지 ${pct(m.mult)}` },
    },
    kscare: {
      thorn: { many: 3, mult: .35, far: 4.6, r: .8, say: m => `까마귀 셋이 튀어나옴 · 데미지 ${pct(m.mult)}` }, disc: { many: 2, mult: .4, far: 5, r: .8, say: m => `까마귀 둘이 방패를 따름 · 데미지 ${pct(m.mult)}` }, ram: { many: 3, mult: .55, r: 2.3, say: m => `멈출 때 짚 분신 셋이 함께 벰 · 데미지 ${pct(m.mult)}` },
      stomp: { many: 4, mult: .35, far: 1.7, r: 1.3, say: m => `낫 넷이 함께 솟아 벰 · 데미지 ${pct(m.mult)}` }, flag: { times: 3, every: .24, mult: .22, r: 2.6, say: m => `낫이 내려와 깃발 둘레를 세 번 벰 · 데미지 ${pct(m.mult)}` },
    },
  },
});

/** 지금 하는 직업의 나무와, 모든 직업의 가지(장비의 글에는 다른 직업의 가지도 적혀 있다) */
let TREE = TREES.sword; const BRANCH = Object.assign({}, ...Object.values(TREES).map(t => t.limbs));
