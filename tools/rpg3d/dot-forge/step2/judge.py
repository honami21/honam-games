"""뽑은 그림을 밑그림과 서 있는 검사에 견주어 어긋난 곳을 찾는다.  python judge.py 스킬폴더 서있는폴더 주문폴더=그림 [...]
밑그림이 "여기는 칼의 쇠, 여기는 망토"라고 정한 자리마다 실제로 칠해진 색을 서 있는 그림의 같은 재질 색과 견준다.
칼이 사라졌거나, 팔이 망토에 묻혔거나, 온몸에 검은 외곽선이 생기면 여기에 걸린다. 얼굴과 무늬는 눈으로 본다."""
import json
import sys
from pathlib import Path

import numpy as np

SAME = {'neck': 'skin', 'bare arms': 'skin', 'fists': 'skin', 'cape shoulders': 'cape', 'torn cape': 'cape', 'jacket': 'navy', 'navy belt': 'navy', 'trousers': 'navy', 'yellow belt': 'yellow', 'belt ends': 'yellow',
        'shin bandages': 'white', 'arm bandages': 'white', 'crossed collar': 'white', 'boots': 'boots', 'blade, wooden half': 'wood', 'blade, steel half': 'steel', 'black curly hair': 'hair'}
KOREAN = {'skin': '살', 'cape': '망토', 'navy': '남색 옷', 'yellow': '노란 띠', 'white': '흰 천', 'boots': '신', 'wood': '칼의 나무', 'steel': '칼의 쇠', 'hair': '머리'}


def of_stand(stand: Path) -> dict:
    record, data, own = json.loads((stand / 'drawings.json').read_text(encoding='utf-8')), np.load(stand / 'drawings.npz'), {}
    for rgba, part in zip(data['rgba'], data['part'].astype(int)):
        for number, name in enumerate(record['parts']):
            here = (part == number) & (rgba[..., 3] > 0)
            if name in SAME and here.any():
                own.setdefault(SAME[name], []).append(rgba[here][:, :3].astype(float))
    return {key: np.unique(np.concatenate(value), axis=0) for key, value in own.items()}


def judge(ask: Path, painting: Path, stand: Path) -> list:
    """그림마다 (이름, 밑그림과 겹치는 비율, [어긋난 재질], 어두운 테두리 비율)."""
    import eight_ways as ew
    record, own, out = json.loads((ask / 'ask.json').read_text(encoding='utf-8')), of_stand(stand), []
    pixels, plans, size = ew.pm.load_painting(painting, record['size'], record['key']), np.load(ask / 'plans.npz'), list(reversed(record['frame']))
    for number, place in enumerate(record['places']):
        plan, part = plans['rgba'][number], plans['part'][number].astype(int)
        rgba, share = ew.sf.painted_view(pixels, {'at': place, 'size': size[::-1]}, record['cell'], record['key'], plan)
        there, wrong = rgba[..., 3] > 0, []
        for key in sorted(set(SAME.values())):
            here = np.isin(part, [n for n, name in enumerate(record['parts']) if SAME.get(name) == key]) & (plan[..., 3] > 0)
            if here.sum() < 20:
                continue
            got, others = rgba[here & there][:, :3].astype(float), [k for k in own if k != key]
            far = lambda kind: np.sqrt(((got[:, None] - own[kind][None]) ** 2).sum(-1)).min(1)     # 그 재질에서 가장 가까운 색까지
            mine = far(key)
            lost = ((mine > 30) & (mine > np.min([far(k) for k in others], 0) + 12)).sum() + (here & ~there).sum()
            if lost / here.sum() > .4:
                wrong.append(f'{KOREAN[key]} {lost / here.sum():.0%}')
        grey, pad = rgba[..., :3] @ np.array([.299, .587, .114]), np.pad(there, 1)
        rim = there & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
        out.append((f"{record['move']}_{record['sides'][number // record['each']]}_{number % record['each']}", round(float(share), 3), wrong, round(float((grey[rim] < 30).mean()), 2)))
    return out


if __name__ == '__main__':
    sys.path.insert(0, str(Path(sys.argv[1]) / 'generate2dsprite' / 'scripts'))
    for pair in sys.argv[3:]:
        ask, painting = pair.split('=')
        for name, cover, wrong, dark in judge(Path(ask), Path(painting), Path(sys.argv[2])):
            print(f'{name:12s} {cover:.3f} 테두리 {dark:.2f}  {", ".join(wrong)}')
