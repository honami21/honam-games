# 제미나이로 시험 그림 뽑기

1. 이 폴더의 파일(field.txt, mobs.txt, things.txt, look-near.png, look-all.png, run.py)을 `%USERPROFILE%\ggaebi-rpg3d\dot\v2\gemini\orders` 에 받는다.
2. agy 가 깔린 자리를 PATH 에 넣은 채로 `%USERPROFILE%\ggaebi-rpg3d\dot\.venv\Scripts\python.exe run.py field` 를 먼저 해 본다(한 장).
   - sprite-gen 에 antigravity 방식이 없다고 나오면 `run.py field --direct` 로 한다. 이때 agy 가 도구를 못 쓰게 막혔다고 하면 거기서 멈추고 알린다.
3. 한 장이 잘 나오면 나머지를 차례로: `run.py mobs things cut-sw cut-se stand`
4. 그림은 `gemini\out`, 걸린 시간과 오류는 `gemini\log.txt`. 나온 그림을 열어 보고 주문과 크게 다른 것이 있으면 한 줄씩 적는다. 다시 뽑지는 않는다.
5. `gemini\out` 의 그림과 `log.txt` 를 `gemini\gemini-trial.zip` 하나로 묶고, 묶은 자리와 로그의 내용을 알린다.
