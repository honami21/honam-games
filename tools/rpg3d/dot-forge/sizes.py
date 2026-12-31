"""크기 기준표: 인물과 물건을 같은 배율로 한 줄에 세우고, 주인공 키만큼 옅은 띠를 깐다.

    python sizes.py 작업폴더 나올.html      (작업폴더: things/ small/ figures/. 폭 2562 로 찍으면 한 칸이 3점)
"""
import base64
import io
import sys
from pathlib import Path

from PIL import Image

WORK, OUT, WIDE, ZOOM = Path(sys.argv[1]), Path(sys.argv[2]), 854, 3
SIDE, GAP, TOP, LABEL = 22, 9, 22, 34                                                             # 칸: 양옆 여백, 한 인물의 앞뒤 사이, 줄 위 여백, 이름 자리
ROWS = [
    [("헛간", ["shed"]), ("초가집", ["farm"]), ("소나무", ["pine"]), ("단풍나무", ["maple"]), ("감나무", ["persimmon"])],
    [("주인공", ["hero:s", "hero:e", "hero:n"]), ("도깨비", ["goblin:s", "goblin:e", "goblin:n"]), ("장승", ["guardian"]), ("장승", ["lady"]), ("솟대", ["duckpole"]), ("문기둥", ["gatepost"]), ("돌담", ["wall"]), ("돌탑", ["cairn"])],
    [("장독대", ["jangdok"]), ("큰 독", ["jar"]), ("작은 독", ["jarmid"]), ("항아리", ["pot"]), ("장작", ["firewood"]), ("절구", ["mortar"]), ("감", ["basket"]), ("물통", ["bucket"]), ("짚신", ["shoes"]),
     ("바위", ["boulder"]), ("잔돌", ["stones"]), ("억새", ["plume0"]), ("덤불", ["bush1"]), ("들국화", ["aster0"]), ("풀", ["tuft0"])],
]


def picture(name: str) -> Image.Image:
    if ":" in name:
        who, side = name.split(":")
        path = WORK / "figures" / who / "frames" / f"stand_{side}_0.png"
    else:
        path = next(p for p in (WORK / "small" / f"{name}.png", WORK / "things" / f"{name}.png") if p.exists())
    with Image.open(path) as opened:
        drawn = opened.convert("RGBA")
    return drawn.crop(drawn.getbbox())


def source(drawn: Image.Image) -> str:
    out = io.BytesIO()
    drawn.save(out, "PNG")
    return "data:image/png;base64," + base64.b64encode(out.getvalue()).decode()


hero, parts, y = picture("hero:s").height, [], 0
for row in ROWS:
    groups = [(name, [picture(n) for n in names]) for name, names in row]
    wides = [sum(p.width for p in ps) + GAP * (len(ps) - 1) for _, ps in groups]
    room = (WIDE - 2 * SIDE - sum(wides)) / (len(groups) - 1)
    if room < 6:
        raise SystemExit(f"한 줄에 너무 많다: 사이가 {room:.1f}칸")
    high = max(hero, *(p.height for _, ps in groups for p in ps))
    base, x = y + TOP + high, float(SIDE)
    parts.append(f'<i class="band" style="top:{(base - hero) * ZOOM}px;height:{hero * ZOOM}px"></i><i class="floor" style="top:{base * ZOOM}px"></i>')
    for (name, ps), wide in zip(groups, wides):
        at = round(x)
        for p in ps:
            parts.append(f'<img src="{source(p)}" style="left:{at * ZOOM}px;top:{(base - p.height) * ZOOM}px;width:{p.width * ZOOM}px;height:{p.height * ZOOM}px">')
            at += p.width + GAP
        parts.append(f'<p style="left:{(x + wide / 2) * ZOOM:.0f}px;top:{(base + 5) * ZOOM}px">{name}<b>{ps[0].height}</b></p>')
        x += wide + room
    y = base + LABEL
OUT.write_text(f"""<!DOCTYPE html><html lang="ko"><meta charset="utf-8"><title>크기 기준표</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@600;800&display=swap" rel="stylesheet"><style>
body {{ margin: 0; position: relative; width: {WIDE * ZOOM}px; height: {(y + 32) * ZOOM}px; background: #dccfb9; overflow: hidden; }}
img, p, i {{ position: absolute; margin: 0; }} img {{ image-rendering: pixelated; }}
.band {{ left: 0; width: 100%; background: #d0bfa3; }} .floor {{ left: 0; width: 100%; height: {ZOOM}px; background: #a68f73; }}
p {{ transform: translateX(-50%); text-align: center; white-space: nowrap; font: 600 30px/1.25 "Noto Sans KR", sans-serif; color: #4b3a30; }} b {{ display: block; font-weight: 800; color: #a2452a; }}
.note {{ left: 50%; bottom: 42px; top: auto; font-size: 30px; }}</style><body>{''.join(parts)}<p class="note">숫자는 도트로 센 키, 짙은 띠는 주인공 키</p></body></html>""", encoding="utf-8")
print("크기", WIDE * ZOOM, (y + 32) * ZOOM)
