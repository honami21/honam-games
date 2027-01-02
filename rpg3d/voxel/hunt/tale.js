// 1장 고갯마을의 이야기와 부탁, 몰이 의뢰. 대사와 수, 보상은 모두 여기에 있다(2장은 tale2.js). 규칙은 quest.js, 놓인 물건은 props.js, 몰이 의뢰는 drive.js
// table.js 뒤에 읽는다. 이야기: 고개를 지키던 금줄이 끊긴 날 당산나무의 다섯 불이 흩어졌다. 금줄은 저절로 끊어진 것이 아니라 누군가 칼로 벴다
'use strict';
/* 말 속의 {직업} 은 지금 하는 사람의 직업(기사, 궁수…)으로 바뀐다(life.js 의 called)
   일감 하나
   ch 장(없으면 1) · kind main 큰 줄기, ask 마을 부탁 · by 맡기는 사람, to 마치고 찾아갈 사람(없으면 맡긴 사람) · lv 받을 수 있는 레벨 · after 먼저 마쳐야 하는 일 · img 그림 · opens, ends 이 일로 열리고 끝나는 장
   ask 맡길 때의 말, still 아직일 때, done 마칠 때(who: 말 앞에 '이름:' 이 있으면 곁의 그 사람이 말한다)
   goals [할 일]: on 무엇을(slay 쓰러뜨림, take 주움, kindle 항아리에 켬, light 횃불에 붙임, bring 가져다줌, reap 벰, gong 징을 침, trial 승급 시험을 통과함, pull 뽑음), what 누구를·무엇을, ko 이름, hint 화면의 할 일에 이름 대신 보일 말, n 몇, map 어디서, from 어느 몬스터가 얼마의 확률로 떨어뜨리는지, then 앞의 할 일을 마쳐야 나타남
   time 때를 재는 일의 초, lost 때를 놓쳤을 때의 한마디 · gift 보상: exp, coin, pt 스킬 점수, bag [[물건, 몇 개]], acc 장신구(직업에 맞는 것: neck 목걸이, ring 반지) */
const TALE = {
  /* after: 이 일을 마치면 열린다. zones 그 장의 사냥터. map 이 없는 장은 아직 짓는 중 */
  chapters: [{ id: 'gogae', no: 1, ko: '고갯마을', map: 'village' }, { id: 'daesup', no: 2, ko: '대숲마을', map: 'daesup', after: 'm6', zones: ['bamboo', 'deep'] }, { id: 'naru', no: 3, ko: '나루마을' }],
  /* 여는 장면(prologue.js)의 다섯 마디 */
  opening: ['고개 너머에, 도깨비불 다섯을 모시는 마을이 있었다.', '늦가을 어느 밤, 고개를 지키던 금줄이 끊어졌다.', '다섯 불은 뿔뿔이 흩어졌고,', '그 불을 삼킨 것들이 눈을 떴다.', '사흘 뒤, {직업} 하나가 마을로 들어섰다.'],
  /* 사냥터에는 마을 사람의 묶음이 없으므로 이름만 따로 적어 둔다(village/folk.bin 과 같게) */
  folk: { elder: '촌장', farmer: '농부', smithy: '쇠돌 아저씨', kid_a: '달래', host: '주모', miller: '방앗간 아이', washer: '빨래하는 이', granny: '꽃분 할머니', keeper: '복덩 할아버지' },
  homes: {},          /* 사람마다 사는 마을. 없으면 고갯마을 */
  quests: {
    m1: {
      kind: 'main', ko: '끊어진 금줄', by: 'elder', lv: 1, img: 'q-rope', opens: 'gogae',
      ask: ['고개를 지키던 금줄이 끊어졌네.', '그날부터 들판의 것들이 눈에 불을 켜고 사람을 문다네.', '끊어진 토막이 들판 어딘가에 있을 걸세. 찾아다 주게.'], still: ['금줄은 찾았는가?'],
      goals: [{ on: 'take', what: 'rope', ko: '금줄 토막', n: 3, map: 'field' }],
      done: ['이건 끊어진 게 아닐세. 칼로 벤 자국이야.', '누군가 일부러 고개를 열었다는 말이지…', '금줄은 다시 매어 두겠네.'], gift: { exp: 80, coin: 100, bag: [['ret', 3]] },
    },
    m2: {
      kind: 'main', ko: '먼지 대왕', by: 'elder', lv: 3, after: ['m1'], img: 'n-earth',
      ask: ['금줄이 끊긴 날, 당산나무의 불 다섯이 흩어졌다네.', '흙의 불은 들판의 먼지 대왕이 삼켰지.', '놈을 쓰러뜨리고 불을 항아리로 데려와 주게.'], still: ['먼지 대왕은 들판 북쪽 돌 마당에 잠들어 있다네.'],
      goals: [{ on: 'slay', what: 'kdust', ko: '먼지 대왕', n: 1, map: 'field', flame: 'earth' }, { on: 'kindle', what: 'earth', ko: '흙의 항아리', n: 1, map: 'village', then: true }],
      done: ['흙의 불이 돌아왔군. 마당에 국화가 다시 피었어.', '남쪽 논밭에서도 밤마다 이상한 일이 벌어진다네. 농부에게 들어 보게.'], gift: { exp: 300, coin: 200, bag: [['ascroll', 3]] },
    },
    m3: {
      kind: 'main', ko: '걸어 다니는 허수아비', by: 'farmer', lv: 5, after: ['m2'], img: 'q-torch',
      ask: ['밤만 되면 논에서 허수아비가 걸어 나온다니까.', '논둑 횃불이 꺼지고부터야.', '불씨를 줄 테니 횃불 네 개에 불 좀 붙여 주게.'], still: ['횃불 곁에서 떨어지면 불이 안 붙어.'],
      goals: [{ on: 'light', what: 'torch', ko: '논둑 횃불', n: 4, map: 'paddy' }],
      done: ['논둑이 훤하군! 이제야 발 뻗고 자겠어.', '그런데 불빛에 보니, 유난히 큰 놈이 하나 있더군.'], gift: { exp: 600, coin: 300, bag: [['wscroll', 2], ['haste', 3]] },
    },
    m4: {
      kind: 'main', ko: '왕 허수아비', by: 'farmer', to: 'elder', lv: 8, after: ['m3'], img: 'n-wood',
      ask: ['논 끝 볏단 사이에, 머리 하나 더 큰 놈이 서 있네.', '가슴에서 초록불이 타더라니까. 나무의 불이 틀림없어.', '그 불은 촌장님께 가져가게.'], still: ['논 끝이야. 낫을 든 놈이니 조심하게.'],
      goals: [{ on: 'slay', what: 'kscare', ko: '왕 허수아비', n: 1, map: 'paddy', flame: 'wood' }, { on: 'kindle', what: 'wood', ko: '나무의 항아리', n: 1, map: 'village', then: true }],
      done: ['나무의 불까지… 당산나무가 숨을 쉬는군.', '불이 둘이나 돌아왔으니, 이제 당산제를 올릴 수 있겠네.'], gift: { exp: 1200, coin: 500, bag: [['wscroll', 3], ['ascroll', 3]] },
    },
    m5: {
      kind: 'main', ko: '당산제', by: 'elder', lv: 9, after: ['m4'], img: 'm-quest', rite: true, go: '당산제 올리기',
      ask: ['오늘 밤 마을 사람을 모두 모으겠네.', '불을 데려온 건 자네이니, 맨 앞에 서 주게.'], goals: [],
      pray: ['당산님, 고개를 굽어살피소서.', '돌아온 불로 길을 밝히고, 금줄로 담을 세웠나이다.', '흩어진 불이 다 모일 때까지 이 마을을 지켜 주소서.'], tail: ['막둥이', '길손 아저씨가 없어졌어.'], done: [], gift: { exp: 1500, coin: 500 },
    },
    m6: {
      kind: 'main', ko: '장승고개', by: 'elder', lv: 10, after: ['m5'], img: 'q-trial', ends: 'gogae',
      ask: ['길손은 고개 너머 사람이라네. 제 발로 갔든 끌려갔든, 길은 하나뿐이야.', '장승고개일세. 장승 다섯이 눈을 감은 뒤로, 밤에 그 고개를 넘은 사람은 없네.', '하룻밤만 버텨 주게. 어둠을 이긴 자 앞에서만 장승은 눈을 뜬다네.'], still: ['어둠은 무서워할수록 커진다네. 맞서게.'],
      goals: [{ on: 'trial', what: 'trial', ko: '승급 시험', n: 1, map: 'trial' }],
      done: ['장승이 눈을 떴군. 이제 고개가 열렸네.', '자네는 이제 이 고개가 인정한 {직업}일세.', '길손의 발자국은 대숲마을로 나 있더군. 왕대 어른을 찾아가게.'], gift: { exp: 2000, coin: 1000, pt: 1 },
    },
    iron: {
      kind: 'ask', ko: '쥐가 물어 간 쇠', by: 'smithy', lv: 2, img: 'q-iron', ask: ['둔갑쥐 놈들이 쇠란 쇠는 다 물어 갔어.', '무쇠 조각 열 개만 되찾아 와라.'], still: ['쇠가 있어야 두드리지.'],
      goals: [{ on: 'take', what: 'iron', ko: '무쇠 조각', n: 10, map: 'field', from: { rat: .5 } }], done: ['이만하면 됐다. 자, 부적이다.'], gift: { exp: 150, coin: 50, bag: [['wscroll', 3]] },
    },
    doll: {
      kind: 'ask', ko: '막둥이의 인형', by: 'kid_a', lv: 2, img: 'q-doll', ask: ['둔갑쥐가 막둥이 인형을 물고 갔어!', '엄청 빨라. 잡아 줄 수 있어?'], still: ['인형 아직이야?'],
      goals: [{ on: 'take', what: 'doll', ko: '짚인형', hint: '인형 문 둔갑쥐', n: 1, map: 'field' }], done: ['찾았다! 막둥아, 이것 봐!', '이거 냇가에서 주운 반지야. 너 가져.'], gift: { exp: 120, acc: 'ring' },
    },
    soup: {
      kind: 'ask', ko: '국밥 배달', by: 'host', lv: 1, img: 'q-bowl', time: 24, lost: '국밥이 다 식었어요', ask: ['국밥 세 그릇이 다 식게 생겼어요!', '대장간, 방앗간, 배추밭. 식기 전에 좀 부탁해요!'], still: ['어서요, 식겠어요!'], late: ['에구, 다 식었네. 다시 담아 줄게요.'],
      goals: [{ on: 'bring', what: 'smithy', ko: '대장간', n: 1, map: 'village', say: '크, 이 맛이지!' }, { on: 'bring', what: 'miller', ko: '방앗간', n: 1, map: 'village', say: '와, 국밥이다!' }, { on: 'bring', what: 'farmer', ko: '배추밭', n: 1, map: 'village', say: '마침 배가 고팠는데 잘됐네.' }],
      done: ['세 그릇 다 뜨끈하게 갔네요. 고마워요!'], gift: { exp: 30, coin: 60, bag: [['potion', 10]] },
    },
    rice: {
      kind: 'ask', ko: '벼 베기', by: 'miller', lv: 5, img: 'q-rice', ask: ['요괴 때문에 아무도 벼를 못 베.', '이러다 방아가 놀겠어. 네가 좀 베어 줘!'], still: ['벼는 아직이야?'],
      goals: [{ on: 'reap', what: 'rice', ko: '벼', n: 1000, map: 'paddy', unit: '포기' }], done: ['이제 방아를 찧을 수 있어!'], gift: { exp: 500, coin: 300, bag: [['haste', 3]] },
    },
    wash: {
      kind: 'ask', ko: '날아간 빨래', by: 'washer', lv: 1, img: 'q-wash', ask: ['회오리가 빨래를 몽땅 들고 날아갔지 뭐야.', '들판 어딘가에 걸려 있을 거야. 모두 네 벌이야.'], still: ['바람이 들판 쪽으로 불었어.'],
      goals: [{ on: 'take', what: 'wash', ko: '빨래', n: 4, map: 'field' }], done: ['가시에 긁혔어도 이만하면 다행이지. 고마워.'], gift: { exp: 80, coin: 80, bag: [['tele', 5]] },
    },
    acorn: {
      kind: 'ask', ko: '도토리묵', by: 'granny', lv: 5, img: 'q-acorn', ask: ['겨울 날 도토리가 하나도 없구나.', '도토리 요괴가 다 주워 갔단다. 열다섯 개만 찾아 주렴.'], still: ['서두르지 말고 다치지나 말거라.'],
      goals: [{ on: 'take', what: 'nut', ko: '도토리', n: 15, map: 'paddy', from: { acorn: .5 } }], done: ['이걸로 묵을 쑤면 한겨울은 나겠구나.'], gift: { exp: 500, coin: 100, bag: [['ascroll', 3]] },
    },
    gong: {
      kind: 'ask', ko: '징 소리', by: 'keeper', lv: 3, img: 'q-gong', ask: ['창고에 있던 징을 들판에 두고 왔지 뭔가.', '그걸 치면 요괴가 다 몰려온다네.', '자네 칼솜씨를 한번 보여 주게.'], still: ['징은 들판 남서쪽에 있네.'],
      goals: [{ on: 'gong', what: 'field', ko: '몰이 의뢰', n: 1, map: 'field' }], done: ['허, 살아서 돌아왔구먼!', '이건 내 창고에서 제일 아끼던 걸세.'], gift: { exp: 200, coin: 100, acc: 'neck' },
    },
  },
  /* 몰이 의뢰: 징을 치면 sec 초 동안 떼가 몰려온다. medal 동, 은, 금의 처치 수, many 한꺼번에 깨어 있는 수(휴대폰), coin 과 exp 는 한 마리에(잡을 때는 아무것도 안 나오고 끝나고 한꺼번에), prize 메달을 처음 딸 때 */
  drives: {
    field: { ko: '마을 앞 들판', sec: 60, many: [64, 38], medal: [150, 250, 400], coin: .4, exp: 1.5, prize: [[['ascroll', 1]], [['ascroll', 2], ['wscroll', 1]], [['ascroll', 3], ['wscroll', 3]]] },
    paddy: { ko: '허수아비 논밭', sec: 60, many: [60, 36], medal: [120, 200, 300], coin: .5, exp: 3, prize: [[['wscroll', 1]], [['ascroll', 3], ['wscroll', 2]], [['ascroll', 5], ['wscroll', 5]]] },
  },
  medals: ['동', '은', '금'],
};
