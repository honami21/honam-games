# 폭탄돌리기 확인 도구

컨테이너(클라우드 작업 환경)에 깔린 playwright 로 돌립니다. 저장소 폴더에서:

1. `python3 -m http.server 8000` (모든 도구가 http://localhost:8000/bomb/ 을 엽니다)
2. 접속 시험(`rooms.js`, `net.js`, `bump-net.js`, `chase.js`)은 방 서버도 켭니다: `cd bomb-server && npx wrangler@4 dev --port 8787 --local`

| 파일 | 하는 일 |
| --- | --- |
| `map.js h` / `p` / `l` | 보이는 높이와 발 높이가 같은지 / 꺼지는 칸이 규칙과 같은지 / 맵을 여러 번 바꿔도 쌓이지 않는지 |
| `fall.js` | `?oldmap`, 모형을 못 받음, 깨짐, 늦게 받음 |
| `play.js` | 맵이 6초마다 바뀌는 연습 방에서 실제 화면으로 놀기 |
| `rooms.js` | 세 명 접속, 모든 화면의 맵이 같은지, 1:1 대결에서 라운드마다 바뀌는지 |
| `bump.js`, `bump-net.js` | 캐릭터끼리 겹치지 않고 비켜 가는지 (혼자 연습, 두 명 접속) |
| `reach.js`, `reach-touch.js` | 팔 뻗어 넘기기(F): 거리, 빗나감, 기둥 너머, 방금 준 사람 / 휴대폰 크기에서 손 단추 자리 |
| `chase.js <한쪽 지연 ms> <old, touch, f>` | 방 서버로 두 명. 달아나는 사람을 쫓아가 닿았을 때(또는 F) 넘어가기까지 걸린 시간 (`lag.js` 가 인터넷 지연을 흉내) |
| `shop.js`, `sizes.js`, `misc.js`, `net.js` | 꾸미기 상점, 화면 크기 일곱 가지, 예외와 기록 합치기, 접속해서 꾸미기와 킬 코인 |
| `view.js <폴더> <-, oldmap> 장면,장면` | 정해 둔 자리에서 맵 사진 (전후 비교용) |
| `cam.js <앞글자> hi` | 실제 카메라로 마루 밑, 기둥 뒤 사진 |
| `perf.js [oldmap]` | 휴대폰 크기에서 그리기 횟수와 삼각형 |
| `sheet.js ../../../bomb/models/map.json <png> 이름,이름` | 모형 견본 |

사진은 `OUT` 폴더(없으면 /tmp/bomb-check)에 저장합니다.
