"""코드로 찍는 작은 그림: 푸른 도깨비불, 칼이 지나간 자리, 누른 자리와 고른 상대의 고리. 외곽선은 없다.

    python fx.py 나올폴더
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

FIRE = [(18, 52, 122), (32, 96, 190), (64, 160, 232), (142, 220, 250), (236, 252, 255)]
STEEL = [(70, 112, 160), (128, 178, 214), (202, 230, 244), (255, 255, 255)]


def save(folder: Path, name: str, cells: np.ndarray, colours: list) -> None:
    """cells: 0 = 없음, 1... = 색 번호"""
    picture = np.zeros((*cells.shape, 4), np.uint8)
    for k, colour in enumerate(colours, 1):
        picture[cells == k] = (*colour, 255)
    Image.fromarray(picture).save(folder / f"{name}.png")


def middle_of(cells: np.ndarray, wide: int, high: int) -> np.ndarray:
    """같은 동작의 그림은 크기가 모두 같아야 한다: 빈 칸을 둘러 가운데에 놓는다."""
    out = np.zeros((high, wide), int)
    y, x = (high - cells.shape[0]) // 2, (wide - cells.shape[1]) // 2
    out[y:y + cells.shape[0], x:x + cells.shape[1]] = cells
    return out


def fire(folder: Path, name: str, wide: int, high: int, frames: int = 6) -> None:
    """아래가 둥글고 위로 가늘게 흔들리는 불꽃. 칸 가운데가 밝다."""
    for k in range(frames):
        t = 2 * np.pi * k / frames
        cells = np.zeros((high, wide), int)
        for y in range(high):
            up = 1 - (y + .5) / high                                                     # 0 = 바닥, 1 = 끝
            body = np.sin(np.pi * min(1, (1 - up) * .62 + .02) ** .8) if up > .30 else np.sqrt(max(0, 1 - ((.30 - up) / .32) ** 2))
            half = wide * .46 * body * (1 - .16 * up * (1 + np.sin(t + up * 5)))
            middle = wide / 2 + up ** 1.5 * wide * .22 * np.sin(t - up * 5.2)
            for x in range(wide):
                near = 1 - abs(x + .5 - middle) / max(half, .01)
                if near <= 0:
                    continue
                heat = near * (1.12 - up * .92) + .10
                cells[y, x] = 1 + min(4, int(heat * 5.4))
        tongue = int((k * 2 + 1) % frames)                                               # 떨어져 나온 불티 하나
        yy, xx = max(0, high // 4 - tongue), int(wide / 2 + wide * .28 * np.cos(t * 2 + 1))
        if 0 <= xx < wide and cells[yy, xx] == 0:
            cells[yy, xx] = 3
        save(folder, f"{name}{k}", cells, FIRE)


def crescent(folder: Path) -> None:
    """칼이 지나간 자리. 방향마다(옆, 비스듬한 앞, 앞, 비스듬한 뒤, 뒤) 네 장, 오른쪽을 본다."""
    size, middle = 118, 59
    yy, xx = np.mgrid[:size, :size]
    # 방향: 칼이 지나가는 호의 가운데 각도(0 = 오른쪽, 90 = 아래)와 눕힌 정도
    for way, centre in {"side": 0, "front_side": 40, "front": 90, "back_side": -40, "back": -90}.items():
        dx, dy = (xx + .5 - middle), (yy + .5 - middle) / .62
        far, angle = np.hypot(dx, dy), np.degrees(np.arctan2(dy, dx))
        for k, (start, end, thick, outer) in enumerate([(-96, -20, 13, 51), (-90, 62, 17, 54), (-40, 88, 12, 56), (24, 98, 6, 57)]):
            turn = (angle - centre + 180) % 360 - 180
            part = (turn - start) / (end - start)                                        # 0 = 꼬리, 1 = 칼끝
            on = (part >= 0) & (part <= 1)
            width = thick * np.sin(np.pi * np.clip(part * .86 + .07, 0, 1)) ** .8
            depth = (outer - far) / np.maximum(width, .01)                                # 0 = 바깥 날, 1 = 안쪽
            cells = np.where(on & (depth >= 0) & (depth <= 1), np.clip(4 - (depth * 3.4 + (1 - part) * 1.5).astype(int), 0, 4), 0)
            save(folder, f"slash_{way}{k}", cells, STEEL)


def rings(folder: Path) -> None:
    """땅에 누운 고리: mark = 누른 자리(네 장, 줄어든다), ring = 고른 상대(두 장)."""
    for name, sizes, colours, gaps in (("mark", [(23, 12), (17, 9), (11, 6), (5, 3)], [(255, 240, 200)], 0), ("ring", [(47, 23), (45, 22)], [(222, 86, 52), (255, 168, 96)], 4)):
        for k, (wide, high) in enumerate(sizes):
            yy, xx = np.mgrid[:high, :wide]
            u, v = (xx + .5) / wide * 2 - 1, (yy + .5) / high * 2 - 1
            far, inner = np.hypot(u, v), np.hypot(u * wide / max(1, wide - 4), v * high / max(1, high - 3))
            on = (far <= 1) & (inner > 1)
            if gaps:
                on &= np.cos(np.arctan2(v, u) * gaps + np.pi) > -.35
            save(folder, f"{name}{k}", middle_of(np.where(on, 1 + (v > 0) * (len(colours) - 1), 0), *sizes[0]), colours)


def sparks(folder: Path) -> None:
    """맞는 순간의 별. 세 장."""
    for k, (long, short) in enumerate([(9, 3), (13, 2), (15, 1)]):
        size = long * 2 + 1
        yy, xx = np.mgrid[:size, :size] - long
        a, b = np.abs(xx), np.abs(yy)
        cross = (a / (long + .5) + b / (short + .5) < 1) | (b / (long * .7 + .5) + a / (short + .5) < 1) | ((a + b < long * .9) & (np.abs(a - b) < short * .8))
        core = a + b < long * .45
        save(folder, f"spark{k}", middle_of(np.where(cross, np.where(core & (k < 2), 4, 3), 0), 31, 31), STEEL)


if __name__ == "__main__":
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    fire(out, "fire", 13, 21)
    fire(out, "ember", 9, 13)
    crescent(out)
    rings(out)
    sparks(out)
    print(len(list(out.glob("*.png"))), "장")
