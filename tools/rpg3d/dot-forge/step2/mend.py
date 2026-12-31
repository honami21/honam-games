"""뽑은 그림에 남은 작은 흠을 점으로 고친다.  python mend.py 주문폴더 읽은것폴더 나올폴더
고르기까지 끝낸 뒤 눈으로 보고 찾은 흠만 여기 적는다. 새로 그리지 않고, 같은 그림의 옆 장이나 같은 재질의 색을 빌린다."""
import json
import shutil
import sys
from pathlib import Path

import numpy as np
from scipy import ndimage

ASKS, READ, OUT = (Path(word) for word in sys.argv[1:4])
COLOUR = {'navy': [(39, 35, 50), (48, 45, 66), (56, 52, 76)], 'cape': [(67, 40, 62), (83, 50, 77), (93, 55, 86)], 'boots': [(86, 48, 45), (107, 60, 53), (127, 71, 56)],
          'steel': [(112, 100, 102), (164, 138, 136), (199, 183, 182)], 'blue': [(57, 146, 206), (68, 161, 217), (65, 197, 246)], 'yellow': [(238, 151, 63), (245, 164, 67), (249, 186, 76)],
          'white': [(191, 156, 140), (208, 174, 150), (221, 189, 165), (233, 199, 169), (242, 213, 180), (246, 220, 188), (249, 225, 196), (250, 230, 200)], 'skin': [(199, 105, 57), (232, 135, 79), (249, 159, 100), (252, 174, 114)]}


class Sheet:
    def __init__(self, name: str):
        self.name, self.data, plans = name, dict(np.load(READ / name / 'drawings.npz')), np.load(ASKS / name / 'plans.npz')
        self.rgba, self.part, self.plan, self.parts = self.data['rgba'], plans['part'].astype(int), plans['rgba'], json.loads((ASKS / name / 'ask.json').read_text(encoding='utf-8'))['parts']

    def on(self, k: int, *names) -> np.ndarray:
        return np.isin(self.part[k], [self.parts.index(n) for n in names]) & (self.plan[k][..., 3] > 0)

    def of(self, k: int, *kinds) -> np.ndarray:
        return (self.rgba[k][..., None, :3] == np.array([c for kind in kinds for c in COLOUR[kind]])).all(-1).any(-1) & (self.rgba[k][..., 3] > 0)

    def save(self) -> None:
        shutil.copytree(READ / self.name, OUT / self.name, symlinks=False)
        np.savez_compressed(OUT / self.name / 'drawings.npz', **self.data)


def cape_hole(sheet: Sheet, k: int, source: int) -> int:
    """밑그림에서 엉덩이가 망토를 뚫고 나온 자리를 옆 장의 망토 주름으로 덮는다."""
    cape = sheet.on(k, 'cape shoulders', 'torn cape')
    label, count = ndimage.label((sheet.plan[k][..., 3] > 0) & ~cape)
    stain = np.zeros(cape.shape, bool)
    for n in range(1, count + 1):
        own = label == n
        if cape[ndimage.binary_dilation(own) & ~own].mean() > .9:
            stain |= own
    stain = ndimage.binary_dilation(stain, iterations=2) & (stain | ~sheet.of(k, 'cape')) & (sheet.rgba[k][..., 3] > 0)
    ring, best = ndimage.binary_dilation(stain, iterations=4) & ~stain & sheet.of(k, 'cape'), None
    there = sheet.of(source, 'cape')
    ys, xs = np.nonzero(ring)
    sy, sx = np.nonzero(stain)
    for dy in range(-6, 7):
        for dx in range(-6, 7):
            if not there[sy + dy, sx + dx].mean() > .97:
                continue
            score = (sheet.rgba[source][ys + dy, xs + dx, :3] == sheet.rgba[k][ys, xs, :3]).all(-1).mean()
            if best is None or score > best[0]:
                best = (score, dy, dx)
    _, dy, dx = best
    sheet.rgba[k][sy, sx] = np.where(there[sy + dy, sx + dx][:, None], sheet.rgba[source][sy + dy, sx + dx], np.array([*COLOUR['cape'][1], 255]))
    return len(sy)


def tint(sheet: Sheet, k: int, where: np.ndarray, kind: str, shades: tuple = (0, 1)) -> int:
    """정한 자리를 재질의 색으로. 안쪽은 밝게, 가장자리는 어둡게."""
    inner = ndimage.binary_erosion(where)
    sheet.rgba[k][where & ~inner, :3] = COLOUR[kind][shades[0]]
    sheet.rgba[k][inner, :3] = COLOUR[kind][shades[1]]
    return int(where.sum())


def hands(sheet: Sheet, k: int) -> int:
    """머리카락에 묻힌 두 주먹을 밑그림의 명암으로 되살린다."""
    where = sheet.on(k, 'fists') & (sheet.rgba[k][..., 3] > 0)
    grey = sheet.plan[k][..., :3] @ np.array([.299, .587, .114])
    rank = np.searchsorted(np.quantile(grey[where], [.12, .35, .7]), grey[where])
    sheet.rgba[k][where, :3] = np.array(COLOUR['skin'])[rank]
    return int(where.sum())


def edge(sheet: Sheet, k: int) -> int:
    """나무 쪽만 보이는 칼에 아래쪽 쇠날 한 줄을 넣는다(다른 장과 같게)."""
    blade, n = sheet.on(k, 'blade, wooden half', 'blade, steel half') & (sheet.rgba[k][..., 3] > 0), 0
    xs = np.nonzero(blade.any(0))[0]
    for x in xs[len(xs) // 5:]:
        y = np.nonzero(blade[:, x])[0].max()
        sheet.rgba[k][y, x, :3] = COLOUR['steel'][2]
        n += 1
    return n


def cape_specks(sheet: Sheet, k: int) -> int:
    where = sheet.of(k, 'blue') & sheet.on(k, 'cape shoulders', 'torn cape')
    where &= ndimage.uniform_filter(sheet.of(k, 'cape').astype(float), 3) > .4
    return tint(sheet, k, where, 'cape', (1, 1))


def main() -> None:
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)
    done = []
    for folder in sorted(READ.iterdir()):
        name, sheet = folder.name, Sheet(folder.name)
        tell = lambda k, what, n: done.append(f'{name}:{k} {what} {n}점')
        if name in ('smash-n', 'smash-ne', 'smash-nw'):
            tell(4, '망토 구멍', cape_hole(sheet, 4, 3))
        if name == 'heavy-n':
            for k in (0, 1, 2):
                near = ndimage.binary_dilation(sheet.on(k, 'jacket', 'navy belt'), iterations=1) & ~sheet.on(k, 'bare arms', 'arm bandages', 'fists', 'blue flame marks')
                tell(k, '허리의 흰 조각', tint(sheet, k, sheet.of(k, 'white') & near & (np.indices(near.shape)[0] > 48), 'navy'))
        if name == 'smash-s':
            tell(0, '오른발', tint(sheet, 0, ndimage.binary_dilation(sheet.on(0, 'boots')) & sheet.of(0, 'cape'), 'boots'))
            tell(2, '주먹', hands(sheet, 2))
        if name == 'smash-sw':
            tell(2, '주먹', hands(sheet, 2))
        if name == 'shout-s':
            blade = sheet.on(5, 'blade, wooden half', 'blade, steel half', 'blue sparks')
            tell(5, '칼의 파란 얼룩', tint(sheet, 5, sheet.of(5, 'blue') & ndimage.binary_dilation(blade), 'steel', (2, 2)))
        if name == 'heavy-e':
            for k in (3, 4):
                tell(k, '쇠날', edge(sheet, k))
        for k in range(len(sheet.rgba)):
            n = cape_specks(sheet, k)
            if n:
                tell(k, '망토의 파란 점', n)
        sheet.save()
    print('\n'.join(done))


if __name__ == '__main__':
    main()
