# 도깨비전 3D 캐릭터 만들기 (Blender, 클라우드용)

원화(앞·옆·뒤 그림)의 윤곽을 재서 부위마다 모형을 만들고, 그 그림을 모형에 비춰 입힌 뒤 뼈대를 넣어 `rpg3d/models/*.glb` 로 내보낸다.

준비
- `python3 -m venv /tmp/bl && /tmp/bl/bin/pip3 install bpy pillow numpy scipy scikit-image trimesh opencv-python-headless`
- 확인용 렌더(Workbench)에 `apt install libegl1 libgl1-mesa-dri libgles2` 필요
- 몸의 바탕: MakeHuman 기본 몸(CC0). `pip download anny==0.6.2 --no-deps` 를 풀어 `anny/data/mpfb2` 폴더만 `/tmp/pk/anny/anny/data/mpfb2/` 에 둔다. 같은 패키지의 다른 폴더는 사용 조건이 다르니 쓰지 않는다.
- 참고 그림 12장: 프로젝트 파일 `/mnt/project-files/rpg-3d/concept/ref/` 를 `/tmp/work/r/` 로 복사한다.

만들기
- `cd tools/rpg3d && /tmp/bl/bin/python build.py` (약 20초, `--draft` 는 구석 그늘을 거칠게). 여섯 단계를 나란히 돌리고, 고친 파일과 관련된 단계만 다시 만든다(`/tmp/work/cache_*`).

파일
- `head headtex headgear hair hairtex`: 얼굴, 눈·귀·뿔·송곳니, 머리카락
- `herobody arms`: 몸 비율과 팔·손, `outfit garment cape`: 옷·신발·망토, `sword`: 대검
- `tex tex2`: 그림 입히기, `export view kit paint`: 내보내기와 도구
- 좌표: 미터, 위가 +Z, 앞이 -Y. 원화 1픽셀 = 1.93/960 m

보는 곳: `/rpg3d/showroom/` (자세와 천 흔들림은 `rpg3d/hero.js`, `rpg3d/cloth.js`, 무대는 `rpg3d/stage.js`)
