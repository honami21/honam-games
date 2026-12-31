# 도깨비전 3D 캐릭터 만들기 (Blender, 클라우드용)

원화(앞·옆·뒤 그림)의 윤곽을 재서 모형을 만들고, 그 그림을 모형에 입혀 `rpg3d/models/*.glb` 로 내보낸다.

준비
- `python3.11 -m venv /tmp/bl && /tmp/bl/bin/pip install bpy pillow numpy scipy scikit-image trimesh opencv-python-headless`
- 확인용 렌더(Workbench)에 `apt install libegl1 libgl1-mesa-dri libgles2` 필요
- 몸의 바탕: MakeHuman 기본 몸(CC0). `pip download anny==0.6.2 --no-deps` 를 풀어 `anny/data/mpfb2` 폴더만 `/tmp/pk/anny/anny/data/mpfb2/` 에 둔다. 같은 패키지의 다른 폴더는 사용 조건이 다르니 쓰지 않는다.
- 원화: 프로젝트 파일 `/mnt/project-files/rpg-3d/concept/`
