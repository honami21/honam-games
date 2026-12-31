"""그려진 물건으로 새 물건을 짜 맞춘다.
- pot: 장독대에서 떼어 낸, 뚜껑 없는 작은 항아리. 도깨비불을 담는 등불로 쓴다.
- wallleft, wallright: 돌담 조각을 이어 붙인 한 장(따로 놓으면 이음매마다 그늘이 생긴다).
- gatepost: 길 양쪽 돌담 끝에 항아리를 올린 것.

    python pieces.py things폴더 나올폴더
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

THINGS, OUT = Path(sys.argv[1]), Path(sys.argv[2])
# 줄마다 항아리가 차지하는 칸(왼쪽, 오른쪽). 장독대 그림(122x64)에서 눈으로 잰 것
ROWS = {30: (73, 78), 31: (71, 80), 32: (70, 81), 33: (70, 81), 34: (70, 81), 35: (71, 80), 36: (72, 80), 37: (69, 81), 38: (68, 82), 39: (67, 83), **{y: (67, 84) for y in range(40, 47)},
        47: (68, 84), 48: (68, 83), 49: (69, 82), 50: (70, 81), 51: (71, 80), 52: (73, 78)}


def load(name: str) -> np.ndarray:
    with Image.open(THINGS / f"{name}.png") as opened:
        return np.array(opened.convert("RGBA"))


def over(below: np.ndarray, above: np.ndarray, x: int, y: int) -> None:
    there = below[y:y + above.shape[0], x:x + above.shape[1]]
    on = above[..., 3] > 0
    there[on] = above[on]


def row(*pieces: np.ndarray) -> np.ndarray:
    """나란히 놓되 한 칸씩 겹친다."""
    out = np.zeros((max(p.shape[0] for p in pieces), sum(p.shape[1] - 1 for p in pieces) + 1, 4), np.uint8)
    x = 0
    for piece in pieces:
        over(out, piece, x, out.shape[0] - piece.shape[0])
        x += piece.shape[1] - 1
    dark = out[out[..., 3] > 0]
    dark = dark[dark[:, :3].sum(1).argmin()]                                                      # 이음매에 남은 빈 칸은 돌 틈의 색으로
    out[4:, 2:-2][out[4:, 2:-2, 3] == 0] = dark
    return out


jars = load("jangdok")
if jars.shape[:2] != (64, 122):
    raise SystemExit(f"장독대 그림의 크기가 다르다: {jars.shape[1::-1]}")
pot = np.zeros((23, 18, 4), np.uint8)
for y, (left, right) in ROWS.items():
    pot[y - 30, left - 67:right - 67 + 1] = jars[y, left:right + 1]
long, short, side = load("wall"), load("wallshort"), load("wallside")
post = side.copy()
for y, wide in ((29, 12), (30, 13), (31, 12), (32, 10)):                                            # 항아리 밑의 그늘
    part = post[y, 14 - wide // 2 + 2:14 + wide // 2 + 3, :3]
    part[:] = (part * .62).astype(np.uint8)
over(post, pot, 5, 9)
for name, picture in {"pot": pot, "gatepost": post, "wallleft": row(long, short, long), "wallright": row(short, long, short[:, ::-1])}.items():
    Image.fromarray(picture).save(OUT / f"{name}.png")
    print(name, picture.shape[1::-1])
