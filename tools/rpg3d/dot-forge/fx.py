"""코드로 찍는 작은 그림: 푸른 도깨비불, 칼이 지나간 자리, 누른 자리와 고른 상대의 고리. 외곽선은 없다.

    python fx.py 나올폴더
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

FIRE = [(18, 52, 122), (32, 96, 190), (64, 160, 232), (142, 220, 250), (236, 252, 255)]
STEEL = [(70, 112, 160), (128, 178, 214), (202, 230, 244), (255, 255, 255)]
GOLD = [(168, 78, 22), (232, 148, 38), (255, 210, 92), (255, 250, 214)]                        # 스킬 색은 지금 게임 그대로: 힘껏 베기 노랑, 돌려 베기 파랑, 기합 빨강, 용기 폭발 보라
BLUE = [(26, 78, 176), (58, 146, 236), (146, 214, 252), (255, 255, 255)]
RED = [(110, 22, 26), (184, 42, 32), (240, 98, 44), (255, 178, 84), (255, 244, 206)]
VIOLET = [(66, 26, 118), (132, 58, 208), (204, 134, 250), (255, 238, 255)]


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


def fire(folder: Path, name: str, wide: int, high: int, frames: int = 6, colours: list = FIRE) -> None:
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
        save(folder, f"{name}{k}", cells, colours)


def crescent(folder: Path, name: str = "slash", size: int = 118, arcs=((-96, -20, 13, 51), (-90, 62, 17, 54), (-40, 88, 12, 56), (24, 98, 6, 57)), colours: list = STEEL, turn: int = 1, ways: dict | None = None) -> None:
    """칼이 지나간 자리. 방향마다(옆, 비스듬한 앞, 앞, 비스듬한 뒤, 뒤) 네 장, 오른쪽을 본다. turn = 도는 쪽(1 = 화면에서 시계 방향)."""
    middle = size // 2
    yy, xx = np.mgrid[:size, :size]
    # 방향: 칼이 지나가는 호의 가운데 각도(0 = 오른쪽, 90 = 아래)와 눕힌 정도
    for way, centre in (ways or {"side": 0, "front_side": 40, "front": 90, "back_side": -40, "back": -90}).items():
        dx, dy = (xx + .5 - middle), (yy + .5 - middle) / .62
        far, angle = np.hypot(dx, dy), np.degrees(np.arctan2(dy, dx))
        for k, (start, end, thick, outer) in enumerate(arcs):
            off = ((angle - centre + 180) % 360 - 180) * turn
            part = (off - start) / (end - start)                                        # 0 = 꼬리, 1 = 칼끝
            on = (part >= 0) & (part <= 1)
            width = thick * np.sin(np.pi * np.clip(part * .86 + .07, 0, 1)) ** .8
            depth = (outer - far) / np.maximum(width, .01)                                # 0 = 바깥 날, 1 = 안쪽
            cells = np.where(on & (depth >= 0) & (depth <= 1), np.clip(4 - (depth * 3.4 + (1 - part) * 1.5).astype(int), 0, 4), 0)
            save(folder, f"{name}_{way}{k}", cells, colours)


def whirl(folder: Path, wide: int = 244, high: int = 204) -> None:
    """돌려 베기: 둘레 두 칸(5 x 5칸)을 한 바퀴 도는 칼바람. 뒤쪽 절반(back)과 앞쪽 절반(front)을 나누어 사이에 도깨비가 서게 한다."""
    yy, xx = np.mgrid[:high, :wide]
    dx, dy = (xx + .5 - wide / 2) / (wide / 2), (yy + .5 - high / 2) / (high / 2)
    far, angle = np.hypot(dx, dy), np.degrees(np.arctan2(dy, dx))
    for k, (head, long, outer, thick) in enumerate([(-60, 90, .62, .16), (30, 165, .80, .22), (125, 185, .93, .22), (215, 180, .99, .17), (290, 150, 1., .10), (345, 100, 1., .05)]):
        cells = np.zeros((high, wide), int)
        for turn in (0, 180):
            behind = (head + turn - angle) % 360                                          # 칼끝에서 뒤로 몇 도
            part = 1 - behind / long
            width = thick * np.sin(np.pi * np.clip(part * .88 + .06, 0, 1)) ** .7
            depth = (outer - far + .035 * np.sin(np.radians(angle * 3 + k * 50))) / np.maximum(width, .001)
            on = (part > 0) & (depth >= 0) & (depth <= 1)
            cells = np.maximum(cells, np.where(on, np.clip(4 - (depth * 2.9 + (1 - part) * 2.1).astype(int), 1, 4), 0))
        for half, rows in (("back", slice(0, high // 2)), ("front", slice(high // 2, high))):
            save(folder, f"whirl_{half}{k}", cells[rows], BLUE)


def burst(folder: Path, size: int = 168) -> None:
    """용기 폭발: 내리꽂힌 빛줄기가 터져 퍼진다. 일곱 장, 땅은 그림의 아래에서 40줄 위."""
    rng, foot, middle = np.random.default_rng(4), size - 40, size / 2
    yy, xx = np.mgrid[:size, :size]
    dx, dy = xx + .5 - middle, yy + .5 - foot
    spikes = [(a + rng.normal() * 5, rng.uniform(.62, 1.), rng.uniform(3.2, 6.5)) for a in np.arange(0, 360, 20)]
    bits = [(rng.uniform(0, 360), rng.uniform(.5, 1.), rng.integers(2, 5)) for _ in range(26)]
    centre = foot - 26
    for k in range(7):
        cells = np.zeros((size, size), int)
        if k < 3:                                                                         # 빛줄기
            half = (3, 8, 5)[k]
            beam = 1 - np.abs(dx) / half
            on = (beam > 0) & (dy < 4)
            cells = np.where(on, np.clip(2 + (beam * 2.6).astype(int), 2, 4), cells)
        if k >= 1:                                                                        # 땅에 퍼지는 고리
            ring, thick = (0, 26, 48, 64, 76, 82, 84)[k], (0, .5, .40, .30, .18, .10, .05)[k]
            far = np.hypot(dx / ring, dy / (ring * .5))
            on = (far <= 1) & (far > 1 - thick)
            cells = np.where(on, np.maximum(cells, np.where(far > 1 - thick * .45, 3, 2)), cells)
        if 1 <= k <= 5:                                                                   # 사방으로 뻗는 빛살
            u, v = dx, (yy + .5 - centre) / .86
            far, angle = np.hypot(u, v), np.degrees(np.arctan2(v, u)) % 360
            long, inner = (0, 40, 70, 80, 82, 80)[k], (0, 0, 0, 26, 50, 66)[k]
            for a, reach, wide in spikes:
                off = np.abs((angle - a + 180) % 360 - 180)
                tip = long * reach
                near = 1 - far / max(1, tip)
                on = (off < 60) & (far > inner) & (near > 0) & (far * np.sin(np.radians(off)) < wide * np.maximum(near, 0) ** .8 * (1.25 if k < 4 else .7))
                cells = np.where(on, np.maximum(cells, np.where(near > .62, 4, np.where(near > .3, 3, 2))), cells)
            if k < 4:
                core = np.hypot(u, v) / (15, 15, 25, 16)[k]
                cells = np.where(core < 1, np.maximum(cells, np.where(core < .72, 4, 3)), cells)
        if k >= 3:                                                                        # 튀는 조각
            for a, reach, big in bits:
                r = reach * (0, 0, 0, 52, 66, 76, 82)[k]
                x, y = middle + np.cos(np.radians(a)) * r, centre + np.sin(np.radians(a)) * r * .86 + (k - 3) ** 2 * 1.6
                left = max(1, big - (k - 3))
                on = np.abs(xx - x) + np.abs(yy - y) < left
                cells = np.where(on, np.maximum(cells, 3 if k < 6 else 2), cells)
        save(folder, f"burst{k}", cells, VIOLET)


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
    crescent(out, "heavy", 190, ((-104, -26, 24, 82), (-98, 70, 31, 88), (-44, 96, 22, 91), (30, 104, 10, 93)), GOLD)
    whirl(out)
    burst(out)
    fire(out, "red", 13, 21, colours=RED)
    rings(out)
    sparks(out)
    print(len(list(out.glob("*.png"))), "장")
