# 복셀판 확인 도구

작업 폴더는 `/tmp/w` 로 고정되어 있다: `mkdir -p /tmp/w && cp check/* /tmp/w/ && cd /tmp/w`. 저장소는 `/home/user/honam-games` 에 있다고 본다(`shot.js` 의 `root`). 그림은 모두 `/tmp/w` 에 저장된다. 클라우드에서는 그래픽 카드가 없어 진짜 초당 장수는 잴 수 없다.

| 도구 | 하는 일 |
|---|---|
| `flick.js village\|field\|paddy 이름 '{"gap":8,"turn":2,"part":[0,3],"nudge":3}'` | 움직일 때 깜빡이는 곳 찾기: 맵을 돌아다니며 면마다 깊이를 아주 조금 밀어 두 번 그려, 똑같은 자리에 겹쳐 앞뒤가 뒤바뀌는 점을 센다. 어느 자리의 무엇 둘레인지와 그림(분홍 점)이 나온다. `part` 로 나누어 셋까지 함께 돌린다. 먼 데(30m 밖)의 몇십 점은 재는 법 때문에 생기는 것이라 괜찮다. `{"at":[[x,z,각도,기울기,거리]]}` 로 한 자리만 볼 수도 있다 |
| `keys.js`, `talkkey.js`, `flametip.js`, `wasd.js`, `wasd2.js`, `wasd3.js`, `keyless.js`, `pocket.js` (모두 `play.js` 로) | 진짜 자판으로: 단축키(1 2 3 4, Q E R, F, Tab), Tab 으로 바꾼 불의 풀이 / 스킬, 창, 강화, 가게, 맵을 옮긴 뒤에도 WASD 로 달려지는지 / 글쇠 이름이 비어 오는 기기 / 여덟 쪽 어디로도 못 나가는 자리 찾기 |
| `camcmp.js` (`PAGES=field,village`), `css.js` (`OUT=파일 PAGES=field,village`)와 `cssdiff.js 앞 뒤` | 모습을 바꾸지 않아야 하는 고침을 수로 견준다: 카메라와 걷기의 자리와 각 / 화면의 모든 요소의 계산된 모습. `ROOT=옛폴더` 로 옛 판에서도 돌려 견준다 |
| `poster.js <맵> [가로 세로 배율]` (`posters.json`) | 로딩 화면에 걸 그림을 게임 안에서 찍는다. 자리를 잡을 때는 `960 540 1` 로 작게 |
| `loadv.js '[["이름","field.html?go",가로,세로,배율,불러온만큼,"맵 이름","레벨"],…]'` | 로딩 화면만 세워 두고 본다(놀이 코드는 막는다) |
| `BUNDLE=1 node loadseq.js 이름 처음쪽 갈곳 가로 세로 초`, `python3 seqsheet.py 이름 열 장수` | 맵을 옮기는 동안 나가는 화면을 한 장도 빠짐없이 받아, 바뀌는 곳만 골라 시각과 함께 한 장에. 갈곳을 `-` 로 하면 처음 여는 모습, `js:…` 로 하면 그 코드를 부른 뒤. "크게 바뀐 때"에 37 같은 큰 수가 나오면 빈 화면이 낀 것이다 |
| `offload.js <낸 폴더>` | 인터넷 없이 여는 판의 로딩 화면 |
| `packsame.py 앞.bin 뒤.bin` | 두 묶음에서 이름이 같은 모형이 똑같은지 |
| `picuse.js`, `lone.py`, `soundsuse.mjs`, `eslint.config.mjs` | 안 쓰는 그림 / 안 쓰는 함수 / 안 쓰는 소리 / 안 쓰는 변수와 없는 이름(`npm i eslint@9 globals` 한 폴더에 `hunt/` 를 `src/` 로 옮겨 `npx eslint src`) |
| `progs.js`, `progt.js` (`PAGE=field L=가지 GS=불 KING=1`) | 스킬, 우두머리, 오방신을 쓰는 동안 그리는 법(셰이더)이 새로 만들어지지 않는지. 새로 만들어지면 그 순간 0.2초쯤 멈칫한다 |
| `cpub.js` (`PAGE=paddy L=whirl,gust W=sword2,totem`) | 한 장에 드는 계산 시간(그리기는 뺌)을 무기와 가지마다 |
| `wallt.js` | 스킬이 몬스터를 벽 속에 밀어 넣지 않는지 |
| `CLS=bow`, `CLS=mage`, `CLS=tank` 를 앞에 붙이면 | `shot.js` 를 거치는 모든 도구가 그 직업으로 연다(미리보기의 도움을 받는 캐릭터). `botlib.js` 는 궁수이면 `bowhand.js`(물러서며 쏘는 손), 마법사이면 `magehand.js`(축지로 빠져나와 제웅에 몰린 떼를 치는 손), 전사이면 `tankhand.js`(걸어서 떼를 달고, 호통과 오랏줄로 불러 한가운데에 서는 손)로 싸운다 |
| `CLS=tank node multi.js "갈래:변형 …" "씨앗 …" 초 레벨 '{"page":"paddy","en":4,"at":[25,-8],"num":{…}}'` | `builds.js` 와 같은 것을 한 쪽에서 이어서 잰다(쪽을 여는 시간이 한 번뿐이라 몇 배 빠르다). 기사를 뺀 직업에. 처음 선 자리에 떼가 적으면 걷는 시간을 재게 되니, 직업끼리 견줄 때는 `at` 을 같게 |
| `same.js` (`ROOT=옛 나무` 로 한 번, 그냥 한 번, `{"out":"old","shots":1}`) | 기사의 싸움이 앞 판과 똑같은지: 난수를 묶고 같은 누르기를 하며 0.25초마다 자리, HP, 용기를 적고 화면을 찍어 한 점씩 견준다. 옛 나무는 `git archive 커밋 rpg rpg3d icons closet/three.module.min.js \| tar -x -C 폴더` |
| `limbs.sh "갈래:변형 …" "씨앗 …" 초 레벨 '{더할 것}'` | 직업의 갈래마다 `builds.js` 를 여러 씨앗으로 돌린 평균. `"num":{"fan.mult":.8}` 로 표의 수를 그 판에서만 바꿔 본다 |
| `titleout.js` (`play.js` 로, `'{"at":[.25,.6,1,1.5,2.1],"name":"to"}'`) | 첫 화면에서 이어하기를 누른 뒤의 순간들: 주인공이 돌아서고 눈이 놀이의 시점으로 내려온다 |
| `classv.js`, `REAL=1 … newone.js '{"pick":1}'`, `winb.js` | 첫 화면의 직업 고르기 / 처음 온 사람이 직업을 골라 여는 장면을 보고 마을에 서기까지 / 창들을 그 직업으로 |
| `CLS=bow … bowmouse.js` | 궁수의 왼쪽 단추: 가까운 것, 먼 것, Shift, 달리면서 쏘기 |
| `godv.js` (`GOD=fire VIEW=game NAME=이름`), `ropev.js` (`LIMB=whirl`), `rollw.js`, `runv.js` | 오방신 / 오랏줄 / 구르기 / 달리기를 장면마다 잘라 한 장에 |
| `godtip.js`, `godkey.js`, `godleave.js`, `godphone.js` | 오방신: 풀이와 단축키의 그림 / 진짜 자판으로 R / 나와 있는 동안 쓰러지기, 순간이동, 귀환 / 휴대폰 |
| `gbal.sh` | 다섯 신이 몰이에서 맡는 몫을 같은 가지로 견준다 |
| `song.js` (`PAGE=field`), `lap.js` (`NAME=field\|town\|boss HERD=1`), `airt.js` (`PLACE=field MOOD=0`) | 곡이 떼와 우두머리를 따라 바뀌는지와 크기 / 곡의 이어 붙인 자리를 파일로 / 바람과 풀 소리를 파일로 |
| `show.js 쪽 이름 'js' 배율`, `p.js 쪽 '[[x,z,각도,기울기,거리,"이름","js"],…]' 가로 세로 배율` | 보여 드릴 그림 한 장 / 아무 맵이나 놀이 시점으로 여러 데 |
| `titlev.js` (`'{"at":[3,6]}'`, 여는 장면은 `'{"new":1,"name":"pr","at":[2,8,14]}'`), `titlek.js` (`'{"go":1}'`, `'{"skip":9}'`, `'{"nexts":1}'`), `knights.js` (모두 `play.js` 로) | 첫 화면과 여는 장면의 그림 / 이어하기, 건너뛰기, 한 컷씩 넘기기 / 기사 여럿, 지울지 묻기, 설정 |
| `REAL=1` 을 앞에 붙인 `coachv.js`, `coachf.js` (`play.js` 로, `'&phone'` 도) | 첫걸음 안내: 마을에서 가만히, 걷기, 할 일 / 들판에서 만남, 물약, 스킬 |
| `REAL=1 node play.js first.js 400 240 1 '' '{"limb":"whirl","seed":7,"max":2400}'` | **1장을 아무 도움 없이 처음부터 끝까지** 저절로 해 보며 몇 분에 무엇이 생기는지 적는다(6분쯤 걸린다). `REAL=1` 은 미리보기의 도움을 끄는 것으로 `shot.js`, `play.js` 에서 쓴다 |
| `loop.js 1`, `loop.js 2` | 한 바퀴를 두 토막으로(함께 돌리면 1분 반): 가게에서 물약 사기 → 순간이동 문의 창 → 들판 → 사냥 → 쓰러져 마을에서 깨어나기 → 고갯길 → 귀환 주문서 → 논밭 → 껐다 켜기. 살림과 시각이 이어지는지. 끝에 `모두 맞음` |
| `winv.js` | 창을 진짜 마우스와 글자판으로 눌러 보는 53가지(가방, 입기, 강화, 가게, 창고, 능력치, 창 옮기기, 설정, 저장) |
| `JS='{"1":"js"}' shots.js 이름 배율 가로 세로 village\|field\|paddy` | 진짜 화면 배율(1, 1.25, 1.75 …)로 창과 글자를 찍기. `TOUCH=1` 은 손가락 |
| `fade.js 이름` | 마을 사람이 주인공 앞을 가릴 때 얼마나 비치는지 네 장면 |
| `sizes.js` | 화면 크기 열두 가지에서 창이 체력 막대, 단추, 화면 끝을 침범하는지 |
| `miss.js village\|field\|paddy` | 없는 파일을 부르지 않는지(창을 모두 열어 봄), 물건 그림 몇 개를 미리 받는지 |
| `fuzzr.js field\|paddy\|village 씨앗 초 [touch]` | 아무렇게나 눌러 보기(창, 물건, 강화, 사고팔기, 퀘스트와 몰이 의뢰, 당산제, 주막에서 쉬기, 갑자기 바뀌는 시각까지). `bad` 가 비고 `inBox`, `under`, `foeWall`, `foeY` 가 0 이어야 한다 |
| `nightday.py 초 레벨 씨앗,씨앗 '가지 가지' ['{"page":"paddy","at":[0,-12]}']` | 같은 사냥을 낮과 밤에 시켜 견준다: 잡은 수, 잃은 HP, 번 경험치와 엽전. `{"only":3,"en":0}` 이면 주력에만 3점을 찍은 처음의 모습 |
| `nightv.js` (`PAGE=field HOUR=21`), `dusk.js` (`PAGE=field HOUR=19.99`), `nightdrive.js` (`PAGE=field`) | 밤에 저절로 덤비는지 / 사냥하다 밤이 되는 순간 / 몰이 의뢰를 하는 동안은 낮의 몬스터이고 끝나면 밤의 몬스터로 돌아오는지 (모두 `play.js` 로) |
| `restv.js` (`HOUR=21.5 AT=.7,2.6,3.9 SKIP=1`), `dialv.js` (`PAGE=village`), `loud2.js 소리,소리 초` | 주막에서 쉬는 장면 / 구석의 작은 하늘과 풀이 / 고른 소리의 크기와 길이 |
| `dayprog.js` (`PAGE=field`), `uploads.js` | 하루가 도는 동안 새로 만들어지는 셰이더가 없는지 / 그림자를 안 그리는 장에서도 움직인 것이 모두 그래픽카드로 가는지(장마다 수가 같아야 한다) |
| `setv.js`, `pads.js` (`'&phone'`) | 설정 창이 정가운데인지 / 휴대폰 열다섯 크기에서 아래쪽 단추끼리 겹치지 않는지 |
| `play.js 대본.js 가로 세로 배율 ['쿼리'] 값…` | 대본대로 돌리는 틀. 대본은 `module.exports = async T => {…}` 이고 `T.go(쪽, 쿼리)`, `T.ev(쪽 안의 함수)`, `T.shot(이름)`, `T.log` 를 쓴다. 쪽 안에서는 `D`(=DBG)와 `run(초, 멈출 때)`. 아래의 대본들이 이 틀을 쓴다 |
| `twice.sh a 옛폴더 v1 f1,f4 …`, `twice.sh b 새폴더 v1 f1,f4 …`, `twice.py v1 f1 f4` | 모습을 바꾸지 않아야 하는 고침을 견준다: 같은 순간 열다섯 장면(마을 v1~v6, 들판 f1~f4, 논밭 p1~p3)을 옛 코드와 새 코드로 찍어 화소마다 뺀다. `>2` 가 0.1% 아래면 같은 것(싸움 한가운데인 f2, p2 는 1% 까지) |
| `chapter.js` | 1장을 사람처럼 끝까지(화면의 할 일을 눌러 달려가고, 저절로 싸우고, 말풍선을 넘긴다). 7분쯤의 놀이를 3분에 |
| `gong.js 쪽 '[["whirl",레벨,점수,강화,체력 곱,씨앗],…]'` | 몰이 의뢰를 저절로 돌려 몇 마리를 잡는지. 메달의 수를 정할 때 |
| `torch.js`, `soup.js`, `asks.js`, `rite.js` | 횃불 지키기 / 국밥 배달 / 부탁 여섯의 보상과 가게 단추 / 당산제 |
| `paper.js 가로 세로 배율 ['&phone'] 이름` | 말풍선, 퀘스트 창, 몰이 의뢰의 물음과 막대, 성적표를 그 화면 크기로 다섯 장 |
| `steps.js field\|paddy` | 그냥 사냥과 몰이 의뢰의 한 걸음 계산 시간(가운뎃값 1ms 쯤이어야 한다) |
| `livq.js` | 진짜로 돌아가는 화면에서 진짜 마우스와 자판으로 퀘스트 받기(J, 스페이스, Esc, 건너뛰기). 끝에 `모두 맞음` |
| `builds.js 가지[:변형] 초 [체력 곱] [레벨] [씨앗] ['{"en":4,"page":"paddy","at":[0,-14]}']` | 키운 가지마다 저절로 몰이사냥을 시켜 1분에 잡은 수, 한 번에 맞힌 수, 용기가 모자란 몫, 잃은 HP 를 잰다 |
| `builds.sh 초 체력곱 레벨 씨앗`, `some.sh 초 체력곱 레벨 '씨앗들' '가지들'`, `early.sh 초 체력곱 레벨 씨앗 점수` | 위의 것을 넷씩 나란히: 열다섯 가지 모두, 고른 것만(평균), 주력에만 점수를 찍은 처음 |
| `treet.js`, `toucht.js 가로 세로 이름`, `hov.js 이름 마디,마디 'js' [가로 세로] [dpr]` | 스킬트리 창을 진짜 마우스와 자판으로, 손가락으로, 마디의 풀이만 |
| `artv.js 이름 가지 '{"turn":0,"at":[0.3],"n":14,"spec":{"whirl.m":5},"wpn":"totem","en":8,"flame":"fire","nonum":1}' ["&night"]`, `scenes.sh 목록 나올그림 너비` | 주력 스킬을 떼 속에서 쓰는 순간 찍기, 여러 장면을 한 장으로(목록은 한 줄에 `이름\|가지\|설정\|&night`) |
| `bot.js hunt\|boss\|dodge 씨앗 초 [시작 레벨]` | 저절로 싸워 보기: 몇 마리를 잡고 몇 레벨이 되는지, 무엇이 떨어지는지, 대왕을 몇 초에 잡는지 |
| `g.js field\|village\|hunt 가로 세로 'js @@이름 js @@이름' [touch] ["&night"]` | 아무 장면이나 만들어 찍기. js 안에서 `D`(=DBG), `L`(살림), `UI`(창), `run(초)`, `wait(ms)`, `$` 를 쓴다. `@@` 마다 그림 한 장이고, 마디끼리 변수는 이어지지 않는다 |
| `cine.js 쪽 이름 가로 세로 @장면.json ["&night"]` | 놀이 속 장면을 카메라를 아무 데나 놓고 찍기(창과 글자는 빠진다). 장면 한 줄이 `{"js":"…","cam":["b",0,1,4],"at":["b",0,1,0],"fov":40}`: 앞의 `b` 는 대왕, `me` 는 주인공, `V` 에 담은 이름도 된다. 요괴를 줄 세워 가까이 볼 때 |
| `face.js hero\|king\|kscare\|tanuki2\|general 나올파일 [방향 기울기 거리 높이 시야각 가로 세로]` | 창에 넣는 주인공과 우두머리의 그림(pic-hero.png, pic-kdust.png …) 뽑기. 먼지 대왕은 `20 5 8.4 1.42 26 760 640`, 둔갑 너구리 `20 4 5.6 2.0 26 700 760`, 대나무 장군 `16 2 6.6 3.05 26 760 760`. **새 우두머리를 열면 꼭 만든다(현상수배 게시판에 쓰임)** |
| `marchv.js 이름 '[["nap",0.6],["raise",0.8,"field"]]' 가로 세로 ['&hour=12'] ['{"a":0,"e":0.3,"d":9,"x":0,"z":5}']` | 대나무 장군의 기술을 정해진 때에 찍기. 셋째 값은 기술 이름(field, order, fell, heat, leap, shed, swipe)이나 js |
| `squadv.js` (`play.js` 로, `'{"at":[0,-3.2],"kind":"bghost","near":9,"sec":14,"want":["f.rouse>.25"]}'`) | 댓잎 병사와 빗자루가 깨고 찌르는 순간을 바라는 때에 찍기 |
| `dodgev.js 기술…` | 대나무 장군의 표시를 보고 비키는 손이 정말 피하는지 |
| `bb5.sh "씨앗 …" 나올파일` | 네 직업의 스무 갈래가 대나무 장군을 잡는 시간(셋씩 나란히, 약 5분. 뒤에서 돌릴 것) |
| `gatev.js` (`play.js` 로, `'[["daesup","n"],["deep","s"]]'`) | 길목으로 걸어 나가면 어느 맵이 열리는지 |
| `glerr.js`, `stept.js` (`play.js` 로) | 그래픽 장치에 길이가 넘는 것을 보내는지 / 한 걸음을 계산하는 시간(ms) |
| `pland.py 나올파일`, `join.py 나올파일 줄 그림…` | 깊은 대숲을 위에서 본 지도(막힌 자리의 병사는 빨강) / 그림 여러 장을 한 장으로 |
| `packcount.py 앞.bin 뒤.bin '^(dust\|rat)'` | 모형마다 면의 수를 앞뒤로 견주기 |
| `tribig.js 쪽 '[x,z,각도,기울기,거리]'` | 그 자리에서 무엇이 삼각형을 많이 쓰는지 |
| `loop2.js` | 논밭의 한 바퀴(55초): 마을 남쪽 길 → 논밭 → 왕 허수아비 → 나무의 불 → 북쪽 길 → 순간이동 문 → 귀환 주문서 → 쓰러져 마을에서 깨어나기. 끝에 `모두 맞음` |
| `gearv.js` | 장비에 붙는 글: 서른두 가지가 적힌 만큼 정말 달라지는지, 줄 수의 몫, 꼭 떨어지는 번째, 내 가지의 글이 나오는 몫, 한꺼번에 팔 때 남는 것. 줄마다 `ok`, 틀리면 `FAIL` |
| `arms.sh 초 체력곱 레벨 '씨앗들' '무기들' ['가지들'] ['{"page":"paddy","at":[0,-12]}']` | 무기마다(`sword2 totem scythe`, `sword2+7`) 다섯 가지의 1분 처치 수와, 우두머리 무기가 맡는 몫(`lShare`) |
| `lordarm.sh 쪽 레벨 '씨앗들' '무기들'` | 무기마다 우두머리를 몇 초에 잡는지 |
| `gearph.js` (`'&phone'`), `wide.js`, `progw.js` (`PAGE=field W=totem,scythe`) (모두 `play.js` 로) | 휴대폰에서 장비를 꾹 눌러 글 읽기 / 창의 너비마다 단추와 스킬 칸과 우두머리 체력이 겹치는지 / 우두머리 무기로 새로 만들어지는 셰이더가 없는지 |
| `oldsave.js` (`play.js` 로) | 예전 판에서 저장한 살림으로 열기: 본보기 장비가 한 번만 들어오고 나머지는 그대로인지 |
| `blaze.js` (`LIST='sword2:7:fire,totem:10:earth'`), `longarm.js` (`K=totem`), `fallside.js` (`K=totem`) (모두 `play.js` 로) | 달리는 동안의 +7~+10 불길 / 긴 무기를 든 채 평상에 앉기와 당산제 / 쓰러지기 |
| `gearwin.js`, `gearwin2.js`, `heap.js` (`TAG=이름`), `lorddrop.js` (`KIND=totem\|scythe`) (모두 `play.js` 로) | 가방의 빛깔과 나란히 견주는 풀이 / 가게, 창고, 스킬트리 / 한꺼번에 팔기 / 우두머리 무기가 떨어져 꽂히는 장면 |
| `lordb.js field\|paddy 가지[:변형] 씨앗 [레벨] ['{"tree":{"whirl.m":8},"en":1,"how":"stand"}']` | 우두머리와 저절로 싸우기: 깨어난 뒤 몇 초 만에 쓰러뜨리는지(`win`), 잃은 HP, 마신 물약, 우두머리가 쓴 기술. 땅의 표시를 보면 비킨다(`stand` 는 안 비킴) |
| `trk.sh 가지 초 체력곱 씨앗 '{"page":"paddy","at":[0,-14],"track":1}'` | `builds.js` 의 싸움을 1초마다 적어 보기: 어디에서 헛도는지 찾을 때 |
| `nan2.js 번` | 논밭을 여러 번 새로 열어 몬스터와 주인공의 자리가 늘 숫자인지 |
| `g.js` 로 돌리는 짧은 것: `dash1.js`(앞에 `const AT=[x,z];`), `underv.js`, `trig.js` | 질풍 한 번에 나아간 거리와 맞힌 수 / 돌진하며 논둑을 넘을 때 몸이 땅에 잠기는 깊이 / 맵의 어느 자리에서 삼각형을 가장 많이 그리는지. `node g.js paddy 320 200 "$(cat underv.js) @@u"` |
| `scarev.js 이름 scare\|acorn 장수 사이 가로 세로`, `lordv.js` | 논밭의 몬스터와 왕 허수아비의 싸움을 장면마다 |
| `grid.py 나올파일 줄 그림들` | 그림 여러 장을 한 장에(줄마다 몇 장인지) |
| `off.js 낸폴더`, `off1.js 낸폴더 trial.html`(한 쪽만) | 인터넷 없이 여는 판(`offline.py`)을 인터넷을 끊고 열어 보기: 그림, 글꼴, 음악이 모두 들어 있는지 |
| `four.py 나올파일 그림들` | 그림 여러 장을 한 장에 |
| `f.js "&night" '[[x,z,각도,기울기,거리,"이름","DBG… js"],…]' 가로 세로 배율` | 들판을 놀이 시점으로 아무 데나 찍기. 각도 0 은 북쪽을 봄 |
| `fieldw.js 씨앗` | 들판을 걸어 보기: 처음 자리에서 서른여섯 곳까지, 그리고 아무 데나 90번. `miss` 가 비고 `steep`, `sunk`, `cam` 이 0 이어야 한다 |
| `mousef.js`, `touchf.js 390 844 이름`, `livef.js 이름` | 들판에서 진짜 마우스로 / 손가락으로 / 진짜로 돌아가는 화면에서 |
| `kingv.js 이름 '[["wind",.7],…]' 가로 세로 "&night"`, `mobv.js 이름 dust\|rat 장수 사이 가로 세로` | 대왕의 몸짓, 먼지 요괴와 둔갑쥐의 싸움을 장면마다 |
| `beastv.js`, `crowv.js 이름`, `fieldplan.py`, `sheet1.py` | 몬스터만 세워 보기 / 까마귀를 가까이 / 들판을 위에서 본 그림 / 여러 장을 한 장에 |
| `town.js 씨앗` | 마을을 걸어 보기: 처음 자리에서 모든 사람, 집, 나가는 곳까지, 그리고 아무 데나 90번. `miss` 가 비고 `steep`, `sunk`, `cam` 이 0 이어야 한다 |
| `jarsv.js 이름 '{"wood":2,"earth":1}' "&night"` | 그 불만 가진 채 마을을 새로 열어, 들어섰을 때와 당산나무 앞에서 불이 켜진 뒤를 찍는다(1 품고 있음, 2 켜 둠) |
| `talk.js` | 마을 사람 열한 명에게 하나씩 말 걸기: 달려가고, 말풍선, 다시 눌러 다음 말, 딴 데를 눌러 그침. 모두 `ends:true` 여야 한다 |
| `meet.js "&night" '[["granny",각도,기울기,거리,"이름",초,1]]' 가로 세로 배율` | 그 사람 앞에 세워 말을 건 화면. 끝의 1 을 0 으로 하면 말을 걸지 않는다 |
| `around.js '["smithy",[[각도,기울기,거리,초]],높이]' 이름 가로 세로 "&night"` | 마을에서 일하는 모습을 가까이 |
| `fv.js 나올파일 '[["granny",x,z,도]]' '[[각도,기울기,거리,x,y,z,시야각]]' 가로 세로 줄 "&t=0.05,1.2&chat=granny"` | 사람만 따로 세워 보기. 먼저 `python3 build.py granny … /tmp/w/fk` 로 빚는다 |
| `tapv.js 390 844 이름`, `touchv.js 844 390 이름` | 마을에서 손가락으로 말 걸기 / 달리고 둘러보기 |
| `loud.js` | 소리마다의 크기를 견주기 |
| `t.js "쿼리" '[[x,z,각도,기울기,거리,"이름"],…]' 가로 세로 배율` | `v.js` 와 같은 것의 마을판. 각도 0 은 북쪽을 봄 |
| `look.js 나올파일 '[["shop+shop_roof",x,z,돌림,크기,높이]]' '[[방향,높이각,거리,x,y,z,시야각]]' 가로 세로 줄 "&pack=/rpg3d/voxel/village/pack.bin"` | 모형만 따로 세워 보기 |
| `trialflow.js`, `quest6.js`, `trialrun.js`, `trialv.js`, `mawrun.js` (모두 `play.js` 로, 쓰는 법은 파일 첫 줄) | 승급 시험: 묻는 창에서 통과와 쓰러짐까지 / 1장을 마친 기사로 촌장의 부탁부터 상까지(`REAL=1`) / 정한 때까지 돌려 찍기 / 시험장 둘러보기 / 마지막의 큰 어둠 |
| `REAL=1 node play.js trialbot.js 500 300 1 '' '{"who":"whirl","limb":"gust","seeds":[1,2]}'`, `tb5.sh '{더할 것}' 씨앗…` | 승급 시험의 세기: 1장을 마친 기사(`knight_whirl.json`, `first.js` 의 `dump` 로 만든다)로 저절로 치른다. 통과했는지, 물약, 가장 낮은 HP, 잡은 수 / 다섯 가지를 나란히 |
| `bosses.sh field\|paddy 레벨 '{"real":4,"en":3,"nogods":1}' 씨앗…` | 다섯 가지가 우두머리 하나를 잡는 시간을 나란히(`lordb.js`). `real` 은 주력에 찍은 점수(그 레벨의 진짜 나무), 안 적으면 나무를 다 찍은 것 |
| `heard.js` (`play.js` 로), `chroma.py 파일…` | 어떤 소리가 몇 번 불리는지와 없는 이름을 부르지 않는지 / 곡마다 어느 음이 많이 울리는지(효과음의 음을 고를 때) |
| `loadprof.js village '?still'`, `[ROOT=옛 나무] lag.js village '?still' 늦음(ms) Mbps` | 여는 동안 어디에 시간이 드는지와 메모리 / 집의 인터넷처럼 늦게 오게 해 놓고 여는 시간, 두 번 받는 파일이 없는지 |
| `play.js amid.js 1280 720 1 '&go' '{"map":"trial","at":[4,7,10]}'`, `play.js bossv.js 1280 720 1 '&go' '{"map":"field"}'` | 떼에 에워싸였을 때, 우두머리가 앞을 가렸을 때 주인공이 보이는지(놀 때의 카메라 그대로) |
| `node smoke.js 'village.html' 'trial.html?go' …` | 쪽마다 탈 없이 열리는지(`BUNDLE=1` 이면 올리는 묶음으로) |
| `play.js progtrial.js`, `play.js endtitle.js`, `play.js nearcam.js` | 시험 동안 셰이더가 새로 만들어지지 않는지 / 통과한 뒤의 글씨 / 첫 화면에서 카메라 앞을 가리는 것 |
| `pairs.sh 쪽 '쿼리' [x,z,각도,거리 …]` (`oldnew.js`) | 모습을 바꾸지 않아야 하는 고침을 점의 수로: `/tmp/w/old` 에 옛 나무를 풀어 두고(`git archive HEAD rpg3d/voxel rpg/data.js closet/three.module.min.js icons rpg/img \| tar x -C /tmp/w/old`) 같은 장면을 견준다 |
| `packstat.py 묶음` | 묶음 속 자료마다의 크기와, 빛이 거의 안 드는 칸이 얼마나 되는지 |
| `tris.js "" village` | 첫 화면에서 무엇이 삼각형을 많이 쓰는지 |
| `thing.js 나올파일 "pack=/w/pt/people.bin&n=pine%2Bpine_leaf&angs=0,.9&px=118"` , `plants.sh`, `trees.sh` | 물건만 따로 보기. `python3 build.py 이름들 /tmp/w/pt` 로 그 물건만 빚어 볼 수 있다 |
| `nearfar.sh 묶음 이름` | 억새의 가까운 모형과 먼 모형을 크게, 그리고 멀리 있는 크기로 나란히(이름 줄을 바꾸면 다른 풀도) |
| `pierce.js` | 동작이 넘어가는 70가지마다 칼과 팔이 망토와 머리를 뚫는 깊이 재기 |
| `pace.js 가로 세로 배율` | 느릴 때 한 단계씩 가벼워지고 되돌아오는지 |
