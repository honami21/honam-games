# 검사 완성(2번): 새 동작 그림 뽑기

사용자 컴퓨터에서 하는 일. 사용자는 자고 있어 수락 창을 누를 수 없다. 수락이 필요한 일이 나오면 그 일만 건너뛰고 나머지를 한다. 새로 까는 것, 키, 유료 초과 사용은 없다.

## 1. 받을 것

이 커밋의 `tools/rpg3d/dot-forge/` 에서 아래를 `%USERPROFILE%\ggaebi-rpg3d\dot\v2\step2\orders\` 에 **폴더 모양 그대로** 받는다.

- `bodies.py`, `soft.py`
- `step2/README.md`, `step2/run.py`, `step2/sheets.py`, `step2/judge.py`, `step2/poses.json`

곧 `orders\bodies.py`, `orders\soft.py`, `orders\step2\run.py` 처럼 된다. 이미 있는 `v2\bodies.py`, `v2\soft.py`, `v2\hero` 는 바꾸지 않는다(`v2\hero\stand` 와 `v2\tidy.py` 는 읽기만 한다).

## 2. 뽑기

파이썬은 `%USERPROFILE%\ggaebi-rpg3d\dot\.venv\Scripts\python.exe`, `agy.exe` 가 있는 자리를 PATH 에 넣고, `orders\step2` 에서.

1. `python run.py all` : 주문서 스물한 장을 만들고 뽑는다. 베기 동작(heavy, smash) 열여섯 장은 제미나이, 나머지(shout, hurt, fall) 다섯 장은 챗지피티. 한 장마다 그림, 읽기, 재기까지 끝내고 한 줄을 남긴다. 10분쯤. 명령 하나가 너무 길면 `run.py all heavy-s heavy-se ...` 처럼 나눠도 되고, 끊겨도 다시 부르면 빠진 것만 뽑는다.
2. 한도에 걸리면(`한도에 걸림`) 그 도구로는 더 하지 않는다. **한 동작은 한 도구로만** 한다. 그 동작에 아직 못 뽑은 장이 있으면 `python run.py move heavy codex` 처럼 동작 전체를 다른 도구로 뽑는다. 두 쪽 다 걸리면 거기서 묶고 알린다.

## 3. 눈으로 보고 거르기

`step2\takes\이름-번호\read\look.png` 를 한 장씩 열어 본다. 왼쪽이 밑그림, 오른쪽이 읽은 그림이다. 원본은 같은 자리의 `painting.png`. 흠은 이런 것이다.

- 칼이 없거나, 두 자루거나, 오른손에 이어지지 않는다. 칼은 한쪽이 나무(갈색), 한쪽이 쇠(밝은 회색)인 넓은 칼이다.
- 팔이나 다리가 셋이거나 하나가 없다. 주먹이 살덩이로 뭉개졌다.
- 옷 색이 다르다: 남색 저고리와 바지, 흰 깃, 노란 띠, 자주색 찢어진 망토, 흰 붕대, 갈색 신.
- 여섯 장 가운데 두 장이 같은 자세다.
- 그림 둘레에 까만 외곽선이 뚜렷하다(테두리 숫자가 .45 를 넘으면 의심).
- fall 의 3, 4, 5번째는 고개를 숙인 머리도 그린 그대로 쓰므로 머리카락, 뿔, 얼굴이 어울리는지 더 자세히 본다. shout 의 4, 5번째도 그린 얼굴을 쓴다.

흠이 있으면 흠을 영어로 적어 다시 뽑는다: `python run.py again heavy-ne "drawing 4: the sword is missing, it must be held in the right hand"`. 한 장에 많아야 세 번. 세 번에도 안 되면 가장 나은 것을 고르고, 그 동작의 여러 장이 그러면 `run.py move` 로 동작 전체를 다른 도구로 한 번 뽑는다. 컴퓨터가 고른 것(`run.py table` 의 별표)과 눈으로 본 것이 다르면 `python run.py pick 이름 번호`.

작은 흠(점 몇 개, 색이 조금 다른 것)은 그대로 둔다. 가져와서 고친다. 모두 해서 마흔 장은 넘기지 않는다.

## 4. 묶고 알리기

1. `python run.py pack` : `step2\step2-1.zip`, `step2-2.zip` ... 으로 나뉘어 묶인다.
2. 알릴 것: 묶음의 자리와 크기, `run.py table` 의 줄, 다시 뽑은 장과 까닭, 눈으로 보고 아직 의심스러운 장, 한도에 걸렸는지.
3. **컴퓨터가 잠들지 않게**: 묶은 뒤에 이 연결이 끊기고, 다른 쪽에서 묶음을 가져가야 한다. 그래서 절전을 막는 것은 **스스로 끝나는 방식**으로 남긴다. `powercfg` 로 바꾼 값이 있으면 먼저 원래 값으로 되돌리고, 대신 세 시간 뒤 스스로 끝나는 숨은 파워셸 창 하나를 띄워 둔다(이 창은 연결이 끊겨도 남아야 하고, 끝나면 절전이 저절로 원래대로 된다).

```powershell
Start-Process powershell -WindowStyle Hidden -ArgumentList '-NoProfile','-Command',"Add-Type -Name P -Namespace W -MemberDefinition '[DllImport(\"kernel32.dll\")] public static extern uint SetThreadExecutionState(uint f);'; [W.P]::SetThreadExecutionState([uint32]'0x80000001') | Out-Null; Start-Sleep -Seconds 10800"
```

   이것이 막히면 억지로 하지 말고 절전 값을 어떻게 두었는지 그대로 알린다.
4. 알린 뒤에는 기다린다. 더 뽑거나 다른 파일을 만지지 않는다. `C:\Users\honam\ggaebi-sprites` 와 다른 연결은 건드리지 않는다.

## 5. 가져온 뒤(클라우드에서)

2027-01-01 에 한 차례 끝낸 일이다. 재료는 `/mnt/project-files/rpg-3d/dot/step2/` 에 있다(뽑은 원본은 공개 저장소에 넣지 않는다).

1. 묶음을 새 폴더에 풀고, `state.json` 이 고른 번호의 `takes/이름-번호/read` 를 `읽은것/이름` 으로 잇는다.
2. `python mend.py asks 읽은것 고친것` : 눈으로 보고 찾은 작은 흠을 점으로 고친다(고칠 곳은 mend.py 안에 적혀 있다).
3. 제미나이 그림이 섞이면 `python soften.py 서있는폴더 달리기폴더 나올자리 읽은것 ...` 으로 테두리를 처음 세트에 맞춘다. 제미나이는 밑그림의 어두운 줄을 그대로 옮겨 옅은 외곽선이 생긴다.
4. `eight_ways.py join --drawings 서기 달리기-* 베기-* 고친것/* --output-dir 세트`, 이어서 `sets.py 세트 인물폴더 hero=stand,run herocut=cut heroheavy=heavy herosmash=smash heroshout=shout herohurt=hurt herofall=fall`.
5. `python unity.py 세트 그림.png` : 동작마다 테두리, 잔무늬, 외톨이 점을 처음 세트와 견준다. 테두리 평균이 .35 를 넘는 동작이 있으면 외곽선이 생긴 것이다.
6. `trail.py 스킬폴더 빛폴더` 의 칼빛과 `trail.json` 을 마을작업폴더의 `fx/` 에 넣고, `field.py ... pack build` 로 시험판(`rpg3d/dot/hunt.html`)을, `room.py 세트 빛폴더 고리폴더 땅그림 나올파일` 로 동작 보기(`rpg3d/dot/hero.html`)를 만든다.
7. 두 도구를 견주는 그림은 `compare.py`.

### 알게 된 것

- 제미나이 한도는 다섯 시간에 열두 장쯤이다. 한 동작 여덟 방향을 한 도구로 맞추려면 많은 장은 챗지피티로 뽑는 편이 낫다.
- 챗지피티는 스물한 장을 한 번씩 뽑아 열 장에 흠이 있었고(망토 구멍, 빠진 허리띠, 칼 색), 흠을 적어 다시 뽑으면 모두 나아졌다.
- 밑그림에서 몸이 망토를 뚫고 나온 자리는 그림에도 얼룩으로 남는다(smash 의 다섯째 자세, 뒤쪽 세 방향). 다음에는 자세를 만들 때 망토를 더 띄울 것.
