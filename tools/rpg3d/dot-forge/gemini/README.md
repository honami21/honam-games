# 제미나이로 시험 그림 뽑기

1. 이 폴더의 파일(field.txt, mobs.txt, things.txt, look-near.png, look-all.png, run.py)을 `%USERPROFILE%\ggaebi-rpg3d\dot\v2\gemini\orders` 에 받는다.
2. agy 가 깔린 자리를 PATH 에 넣은 채로 `%USERPROFILE%\ggaebi-rpg3d\dot\.venv\Scripts\python.exe run.py field` 를 먼저 해 본다(한 장).
   - sprite-gen 에 antigravity 방식이 없다고 나오면 `run.py field --direct` 로 한다. 이때 agy 가 도구를 못 쓰게 막혔다고 하면 거기서 멈추고 알린다.
3. 한 장이 잘 나오면 나머지를 차례로: `run.py mobs things cut-sw cut-se stand`
4. 그림은 `gemini\out`, 걸린 시간과 오류는 `gemini\log.txt`. 나온 그림을 열어 보고 주문과 크게 다른 것이 있으면 한 줄씩 적는다. 다시 뽑지는 않는다.
5. `gemini\out` 의 그림과 `log.txt` 를 `gemini\gemini-trial.zip` 하나로 묶고, 묶은 자리와 로그의 내용을 알린다.

## 시험 결과 (2027-01-01, 여섯 장)

- 밑그림(eight_ways.py ask 의 plan.png)을 함께 주면 몸의 윤곽을 99% 그대로 지킨다. 같은 방식의 ChatGPT 그림은 84~97%.
- 밑그림 없이 말로만 주문하면 칸 수를 어긴다(312 x 208 로 주문, 실제 240 x 160). 크기는 대부분 주문의 15% 안이지만 작은 것(먼지 꼬마)은 1.5배로 컸다. 크기가 중요하면 밑그림을 그려서 줄 것.
- "외곽선 없이"라고 적어도 물건과 몬스터에는 어두운 외곽선을 넣는다. `snap.py --key --soft .85` 가 안쪽 재질의 색으로 바꾼다.
- 나오는 크기: 3:2 는 1248 x 832, 16:9 는 1344 x 756. 투명 바탕이 안 되어 마젠타로 뽑는다.

움직임 그림을 읽는 순서: 그림을 ask.json 의 size 로 늘리고(LANCZOS) `eight_ways.py read --ask 주문폴더 --painting 그림 --stand hero/stand` → `tidy.py` → 고칠 목록을 `--repairs` 로 주어 다시 read → 모든 동작을 `join` → `sets.py` → `page.py pack`, `field.py pack build`.
물건과 몬스터: `snap.py 그림 나올파일 --cells 312 --key --soft .85` 로 줄이고 하나씩 오려 마을작업폴더의 `small/gm-*.png` 로 둔다. 들판에 놓아 보기는 `field.py ... pack build with=gemini/try.json` (rpg3d/dot/gemini.html).
