"""제미나이가 그린 그림의 테두리를 처음 세트의 화풍("외곽선 없는 도트")에 맞춘다.
    python soften.py 서있는폴더 달리기폴더 나올자리 읽은것폴더 [읽은것폴더 ...]
챗지피티가 그린 서기와 달리기는 빛을 받는 위쪽, 왼쪽 가장자리에 어두운 줄이 거의 없고 아래쪽, 오른쪽에만 그늘이 있다.
제미나이는 밑그림의 어두운 줄을 그대로 옮겨 온몸에 옅은 외곽선이 생긴다. 그래서 같은 재질 안에서 바깥 한 줄만 어두운 점을
바로 안쪽 색으로 바꾸되, 쪽마다 처음 세트에 있던 만큼은 남긴다(그늘이 짙은 곳부터 남는다). 머리는 서 있는 그림의 것이라 그대로 둔다."""
import json
import shutil
import sys
from pathlib import Path

import numpy as np

GREY, STEP = np.array([.299, .587, .114]), 14
OUT = {'위': (-1, 0), '아래': (1, 0), '왼쪽': (0, -1), '오른쪽': (0, 1)}


def edges(rgba, part, head):
    """쪽마다: 바깥이 빈 점들, 그 가운데 같은 재질의 안쪽 점보다 뚜렷이 어두운 점들, 안쪽 점의 자리."""
    there, grey, high, wide = rgba[..., 3] > 0, rgba[..., :3].astype(float) @ GREY, *rgba.shape[:2]
    ys, xs = np.nonzero(there & ~head)
    for name, (dy, dx) in OUT.items():
        oy, ox, iy, ix = ys + dy, xs + dx, ys - dy, xs - dx
        inside = (iy >= 0) & (iy < high) & (ix >= 0) & (ix < wide)
        open_ = np.array([not (0 <= a < high and 0 <= b < wide) or not there[a, b] for a, b in zip(oy, ox)], bool) & inside
        y, x, a, b = ys[open_], xs[open_], iy[open_], ix[open_]
        dark = there[a, b] & (part[y, x] == part[a, b]) & (grey[a, b] - grey[y, x] > STEP)
        yield name, (y, x), dark, (a, b), grey[a, b] - grey[y, x]


def shares(folders) -> dict:
    count = {name: [0, 0] for name in OUT}
    for folder in folders:
        data = np.load(folder / 'drawings.npz')
        for rgba, part, head in zip(data['rgba'], data['part'].astype(int), data['head']):
            for name, (y, _), dark, _, _ in edges(rgba, part, head):
                count[name][0] += dark.sum()
                count[name][1] += len(y)
    return {name: a / max(1, b) for name, (a, b) in count.items()}


def soften(source: Path, target: Path, limit: dict) -> None:
    if target.exists():
        shutil.rmtree(target)
    shutil.copytree(source, target)
    data = dict(np.load(source / 'drawings.npz'))
    changed = 0
    for rgba, part, head in zip(data['rgba'], data['part'].astype(int), data['head']):
        fixed = rgba.copy()
        for name, (y, x), dark, (a, b), depth in edges(rgba, part, head):
            order = [i for i in np.argsort(depth, kind='stable') if dark[i]]                    # 옅은 줄부터 지우고, 짙은 그늘은 남긴다
            for i in order[:max(0, int(round(len(order) - limit[name] * len(y))))]:
                fixed[y[i], x[i]] = rgba[a[i], b[i]]
                changed += 1
        rgba[:] = fixed
    np.savez_compressed(target / 'drawings.npz', **data)
    print(f'{source.name}: {changed}점')


if __name__ == '__main__':
    stand, run, out, *folders = (Path(word) for word in sys.argv[1:])
    base = shares([stand, *(f for f in sorted(run.parent.glob(run.name + '-*')) if (f / 'drawings.npz').exists())])
    print('처음 세트  ', {k: round(v, 3) for k, v in base.items()})
    print('바꾸기 전  ', {k: round(v, 3) for k, v in shares(folders).items()})
    out.mkdir(parents=True, exist_ok=True)
    for folder in folders:
        soften(folder, out / (folder.parent.name if folder.name == 'read' else folder.name), base)
    print('바꾼 뒤    ', {k: round(v, 3) for k, v in shares([out / (f.parent.name if f.name == 'read' else f.name) for f in folders]).items()})
