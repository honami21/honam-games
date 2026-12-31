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

장비
- `python gear.py [벌 이름]` 이 부위(투구 `helm`, 갑옷 `armor`, 망토 `cloak`, 장갑 `glove`, 신발 `boots`, 무기 `weapon`)마다 모형을 만들어 `rpg3d/models/gear-<벌>.glb` 로 내보낸다. 뼈는 몸과 같다. 입고 벗는 쪽은 `rpg3d/gear.js`(기본 조각 숨기기, 투구 안으로 들어가는 머리카락 누르기).

동작
- `cd tools/rpg3d && /tmp/bl/bin/python motion.py` (약 5초) 가 Mixamo 대검 팩(프로젝트 파일 `rpg-3d/mixamo/great-sword-pack.zip`)과 고지전 병사의 걸음(`sniper/soldier-rig.bin`)을 우리 뼈대로 옮겨 `rpg3d/models/motion.bin` 을 만든다. 기본 자세와 몸 두께를 GLB 에서 읽으므로 **모형을 새로 만들면 이것도 다시 돌린다.**
- 어떤 팩 동작을 어디에 쓰는지, 자르는 자리, 맞는 순간(`hit`)은 `build()` 에 있다. 손가락은 담지 않고 `hero.js` 가 쥔 정도로 굽힌다. 왼손은 실행 중에 손잡이에 붙인다.
- 실행하는 쪽: `rpg3d/motion.js`(읽고 섞기), `rpg3d/actor.js`(걷기·평타·스킬·맞기·쓰러지기), `rpg3d/fx.js`(칼 지나간 자리, 불티, 땅의 고리). 게임에서도 이 파일들을 그대로 쓴다.

보는 곳: `/rpg3d/showroom/` (자세와 천 흔들림은 `rpg3d/hero.js`, `rpg3d/cloth.js`, 무대는 `rpg3d/stage.js`)
