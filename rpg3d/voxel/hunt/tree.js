// 스킬트리의 표. 마을 당산나무에 등불(점수)을 하나씩 건다. 누구나 찍는 줄기(trunk), 줄기 한가운데의 스킬(side, Q E R 에 놓인다), 주력 스킬마다 뻗은 가지 다섯(limbs)
// 가지 하나는 아래에서부터 주력(노랑) → 변형 셋 가운데 하나(파랑) → 가지 패시브(빨강) → 핵심 패시브(보라)이고, 끝까지 찍으면 35점이다. 점수가 가장 많은 가지가 별명이 된다(회오리 기사)
// 주력은 기다리는 시간 없이 용기만 쓴다. 한 번에 cost 를 쓰고 맞은 몬스터마다 back 을 돌려받아, 네 마리부터는 끊기지 않는다. 크게 몰수록 이득
'use strict';
const pct = v => (v < .1 ? Math.round(v * 1000) / 10 : Math.round(v * 100)) + '%', far1 = v => Math.round(v * 10) / 10 + 'm';
const TREE = {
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
      turns: [{ name: '두 번 달리기', mult: n => .5 + .08 * n, say: n => `한 번 더 돌진 · 데미지 ${pct(.5 + .08 * n)}` }, { name: '도깨비불 길', mult: n => .16 + .03 * n, say: n => `2.4초 · 0.4초마다 ${pct(.16 + .03 * n)}` }, { name: '잔상', slip: n => .2 + .08 * n, say: n => `돌진과 그 뒤 ${Math.round((.2 + .08 * n) * 100) / 100}초 무적` }],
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
  /* 주력 말고 Q E R 에 놓이는 스킬. 용기를 쓰지 않고 기다렸다 쓴다. 찍은 점수를 모두 더해 need 가 되면 열린다. 함수로 적은 것은 점수마다 자란다 */
  side: {
    rush: { name: '몰이 돌진', img: 'sk-rush', hue: 'gold', max: 5, need: 1, reach: 5, call: n => 6 + .8 * n, cd: n => 6.4 - .4 * n, say: n => `앞으로 5m 돌진 · 둘레 ${far1(6 + .8 * n)}에서 부름` },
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
