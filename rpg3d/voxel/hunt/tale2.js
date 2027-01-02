// 2장 대숲마을의 이야기와 부탁, 몰이 의뢰. 칸의 뜻은 tale.js 와 같고 그 뒤에 읽는다. 일감마다 ch: 2, 사람마다 사는 마을은 TALE.homes
// 이야기: 쇠의 불이 사라져 가마가 식고 칼날이 무뎌지자 대숲이 마을을 삼킨다. 금줄을 벤 칼은 이 마을의 것이었고, 칼을 산 길손은 그림자가 없었다
'use strict';
Object.assign(TALE.folk, { headman: '왕대 어른', forgegran: '무쇠 할머니', combwife: '참빗 아주머니', boltman: '빗장 아재', ricecook: '대통밥집 주인', piper: '가락이', collier: '숯장이', digger: '죽순 캐는 이', stilts: '마디', rider: '두리', basketman: '소쿠리 장수' });
for (const k of ['headman', 'forgegran', 'combwife', 'boltman', 'ricecook', 'piper', 'collier', 'digger', 'stilts', 'rider', 'basketman']) TALE.homes[k] = 'daesup';
Object.assign(TALE.quests, {
  n1: {
    ch: 2, kind: 'main', ko: '마을을 삼키는 대숲', by: 'headman', lv: 10, after: ['m6'], img: 'q-root', opens: 'daesup',
    ask: ['고갯마을에서 왔다고? 마침 잘 왔네.', '가마의 불이 꺼진 뒤로 날이 다 무뎌져, 대숲이 마을을 삼키고 있다네.', '대나무 골에 어미 뿌리가 셋 박혀 있지. 그것부터 끊어 주게.'], still: ['어미 뿌리는 건드리면 죽순을 떼로 부른다네.'],
    goals: [{ on: 'slay', what: 'root', ko: '어미 뿌리', n: 3, map: 'bamboo' }],
    done: ['밤마다 마룻장을 밀어 올리던 소리가 멎었군.', '길손을 쫓는다고? 무쇠 할머니가 뭘 좀 아는 눈치더군.'], gift: { exp: 2500, coin: 500, bag: [['wscroll', 3]] },
  },
  n2: {
    ch: 2, kind: 'main', ko: '줄 하나 벨 칼', by: 'forgegran', lv: 11, after: ['n1'], img: 'q-trace',
    ask: ['그 금줄 토막, 이리 내 봐라.', '…이 자국은 내 칼이다.', '가을에 길손 하나가 와서 그러더구나. 줄 하나 벨 칼이면 된다고.', '놈은 대나무 골로 들어갔다. 자취를 찾아라.'], still: ['보따리장수 차림이었다. 흘린 게 있을 게야.'],
    goals: [{ on: 'take', what: 'trace', ko: '길손의 자취', n: 3, map: 'bamboo' }],
    done: ['짚신은 사람 것인데, 곁의 발자국은 네 발이구나.', '네가 쫓던 놈은 길손이 아니다. 길손의 탈을 쓴 너구리지.'], gift: { exp: 3000, coin: 500, bag: [['ascroll', 3]] },
  },
  n3: {
    ch: 2, kind: 'main', ko: '길손의 탈', by: 'forgegran', lv: 13, after: ['n2'], img: 'q-mask',
    ask: ['대나무 골 끝에 버려진 산대놀이 마당이 있다.', '놈은 거기서 사람 탈을 바꿔 쓰며 논다더구나.', '탈을 벗겨라. 진짜 길손의 것도 거기 있을 게다.'], still: ['탈이 바뀌면 재주도 바뀐다. 잘 봐라.'],
    goals: [{ on: 'slay', what: 'tanuki2', ko: '둔갑 너구리', n: 1, map: 'bamboo' }, { on: 'take', what: 'botjim', ko: '길손의 봇짐', n: 1, map: 'bamboo', then: true }],
    done: ['봇짐에 벤 금줄이 두 토막, 빈 매듭이 셋…', '금줄 다섯을 다 벨 셈이구나.', '두 번째 토막은 장군 무덤의 줄이다. 그래서 장군이 깨어난 게야.'], gift: { exp: 4000, coin: 800, bag: [['wscroll', 3], ['ascroll', 3]] },
  },
  shoots: {
    ch: 2, kind: 'ask', ko: '방바닥의 죽순', by: 'digger', lv: 10, img: 'q-shoot', time: 45, lost: '죽순이 다 자라 버렸어요',
    ask: ['밤새 죽순이 마을 안까지 올라왔어.', '그냥 두면 방바닥을 뚫고 대들보까지 민다니까.', '금방 크니까, 보이는 대로 뽑아 줘!'], still: ['저기 또 올라온다!'], late: ['에이, 다 커 버렸네. 다시 해 보자.'],
    goals: [{ on: 'pull', what: 'shoot', ko: '죽순', n: 12, map: 'daesup' }], done: ['손이 빠르네! 오늘 밤은 마음 놓고 자겠어.'], gift: { exp: 900, coin: 200, bag: [['haste', 3]] },
  },
  baskets: {
    ch: 2, kind: 'ask', ko: '둔갑한 소쿠리', by: 'basketman', lv: 11, img: 'q-basket', ask: ['대나무 골에 소쿠리 다섯 개를 말려 두었소.', '그런데 세어 보니 여덟 개더란 말이오.', '셋은 내 것이 아니오. 진짜만 골라 와 주시오.'], still: ['내 소쿠리에는 꼬리가 없소.'],
    goals: [{ on: 'take', what: 'sokuri', ko: '소쿠리', n: 5, map: 'bamboo' }], done: ['다섯 개, 맞소. 발 달린 것도 없고.'], gift: { exp: 1400, coin: 300, acc: 'ring' },
  },
  tubes: {
    ch: 2, kind: 'ask', ko: '대통밥', by: 'ricecook', lv: 10, img: 'q-tube', ask: ['밥은 다 지었는데 담을 대통이 떨어졌어.', '죽순 요괴 속이 꼭 대통이거든. 서른 개만 구해 줘.'], still: ['밥 다 식겠다.'],
    goals: [{ on: 'take', what: 'tube', ko: '대통', n: 30, map: 'bamboo', from: { shoot: .5 } }], done: ['이 향 좀 봐! 한 그릇 먹고 가.'], gift: { exp: 1000, coin: 200, bag: [['potion', 20]] },
  },
});
/* 이어지는 장면의 말(acts2.js) */
TALE.acts = { guise: ['고개 하나만 넘으면 되는데… 해가 지네.', '봇짐에 뭐가 들었는지는 비밀이오.', '…비밀이라 했을 텐데.'] };
Object.assign(TALE.drives, {
  bamboo: { ch: 2, ko: '대나무 골', sec: 60, many: [58, 34], medal: [110, 180, 260], coin: .8, exp: 5, prize: [[['ascroll', 2]], [['ascroll', 3], ['wscroll', 3]], [['ascroll', 6], ['wscroll', 6]]] },
});
