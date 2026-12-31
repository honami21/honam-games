"""완성된 도트끼리 화풍이 같은지 잰다.  python unity.py 세트폴더 [나올그림]
처음부터 있던 서기와 달리기를 기준으로, 새 동작의 그림마다 네 가지를 견준다.
  테두리: 바깥 줄이 바로 안쪽보다 뚜렷이 어두운 점의 비율(외곽선이 생기면 커진다)
  잔무늬: 이웃한 두 점의 색이 다른 비율(붓질이 거칠면 커지고, 밋밋하면 작아진다)
  외톨이: 이웃에 같은 색이 하나도 없는 점의 비율
  색 나눔: 색마다 차지하는 넓이가 같은 방향의 서기, 달리기와 겹치는 비율
기준에서 표준편차의 세 배 넘게 벗어난 그림을 적는다. 나올그림을 주면 동작마다 한 장씩 나란히 놓은 그림을 만든다."""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

SIDES = ('s', 'se', 'e', 'ne', 'n', 'nw', 'w', 'sw')
GREY = np.array([.299, .587, .114])


def measure(file: Path) -> dict:
    rgba = np.asarray(Image.open(file).convert('RGBA')).astype(int)
    there, code = rgba[..., 3] > 0, rgba[..., 0] << 16 | rgba[..., 1] << 8 | rgba[..., 2]
    grey, pad = rgba[..., :3] @ GREY, np.pad(there, 1)
    around = np.stack([pad[:-2, 1:-1], pad[2:, 1:-1], pad[1:-1, :-2], pad[1:-1, 2:]])
    core = there & around.all(0)
    held, inner = np.pad(np.where(core, grey, np.nan), 1, constant_values=np.nan), []
    for a, b in ((slice(None, -2), slice(1, -1)), (slice(2, None), slice(1, -1)), (slice(1, -1), slice(None, -2)), (slice(1, -1), slice(2, None))):
        inner.append(held[a, b])
    inner = np.stack(inner)
    rim = there & ~core & ~np.isnan(inner).all(0)
    dark = np.nanmax(np.where(np.isnan(inner), -1, inner), 0) - grey > 14
    same = [(there[:, 1:] & there[:, :-1], code[:, 1:] != code[:, :-1]), (there[1:] & there[:-1], code[1:] != code[:-1])]
    far = np.pad(np.where(there, code, -1), 1, constant_values=-1)
    lone = there & (np.stack([far[:-2, 1:-1], far[2:, 1:-1], far[1:-1, :-2], far[1:-1, 2:]]) != code).all(0)
    kinds, number = np.unique(code[there], return_counts=True)
    return {'테두리': (rim & dark).sum() / max(1, rim.sum()), '잔무늬': sum((a & b).sum() for a, b in same) / sum(a.sum() for a, _ in same), '외톨이': lone.sum() / there.sum(), 'colours': dict(zip(kinds.tolist(), (number / number.sum()).tolist()))}


def overlap(a: dict, b: dict) -> float:
    return sum(min(share, b.get(kind, 0)) for kind, share in a.items())


def main() -> None:
    folder = Path(sys.argv[1])
    moves, all_ = json.loads((folder / 'set.json').read_text(encoding='utf-8'))['moves'], {}
    for move, entry in moves.items():
        for side in SIDES:
            for k in range(entry['columns']):
                file = folder / 'frames' / f'{move}_{side}_{k}.png'
                if file.exists() and Image.open(file).convert('RGBA').getbbox():
                    all_[move, side, k] = measure(file)
    base = {side: [m for (move, s, _), m in all_.items() if s == side and move in ('stand', 'run')] for side in SIDES}
    for (move, side, k), m in all_.items():
        others = [q for q in base[side] if q is not m]
        m['색 나눔'] = max(overlap(m['colours'], q['colours']) for q in others)
    names, kept = ('테두리', '잔무늬', '외톨이', '색 나눔'), [m for (move, _, _), m in all_.items() if move in ('stand', 'run')]
    middle, spread = {n: np.mean([m[n] for m in kept]) for n in names}, {n: max(.02, np.std([m[n] for m in kept])) for n in names}
    print('동작    ' + ''.join(f'{n:>10s}' for n in names) + '   벗어난 그림')
    for move in moves:
        own = {key: m for key, m in all_.items() if key[0] == move}
        odd = [f"{side}{k} {n} {m[n]:.2f}" for (_, side, k), m in own.items() for n in names if (middle[n] - m[n] if n == '색 나눔' else m[n] - middle[n] if n == '테두리' else abs(m[n] - middle[n])) > 3 * spread[n]]
        print(f'{move:8s}' + ''.join(f'{np.mean([m[n] for m in own.values()]):13.3f}' for n in names) + f'   {len(odd)}: ' + ', '.join(odd[:14]))
    if len(sys.argv) > 2:
        pick = {'stand': 0, 'run': 2, 'cut': 3, 'heavy': 3, 'smash': 3, 'shout': 3, 'hurt': 0, 'fall': 4}
        rows = [[Image.open(folder / 'frames' / f'{move}_{side}_{k}.png').convert('RGBA') if (move, side, k) in all_ else None for move, k in pick.items() if move in moves] for side in SIDES]
        w, h = next(p.size for row in rows for p in row if p)
        page = Image.new('RGB', (w * len(rows[0]), h * 8), (185, 117, 79))
        for y, row in enumerate(rows):
            for x, picture in enumerate(row):
                if picture:
                    page.paste(picture, (x * w, y * h), picture)
        page.resize((page.width * 2, page.height * 2), Image.Resampling.NEAREST).save(sys.argv[2])


if __name__ == '__main__':
    main()
