"""칼이 지나간 자리의 빛을 자세 밑그림에서 그대로 셈해 그린다: 방향마다 칼끝이 실제로 움직인 길을 따라간다.

    python trail.py 스킬폴더 나올폴더          cutlight(베기, 쇠빛) heavylight(힘껏 베기, 노랑) whirllight(돌려 베기의 강타, 파랑) smashlight(용기 폭발, 보라) x 여덟 방향 x 네 장, 그리고 자리를 적은 trail.json
힘껏 베기와 용기 폭발은 칼이 실제로 지난 길을 따르고, 베기는 땅에 비스듬히 누운 초승달을 칼이 도는 쪽(그의 오른쪽에서 왼쪽)으로 돌린다.
칼은 늘 오른손에 있으므로 왼쪽을 볼 때도 뒤집지 않고 따로 그린다. 기준점은 힘껏 베기와 용기 폭발은 주인공의 발밑, 베기는 초승달의 가운데."""
import copy
import json
import math
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

HERE, SKILLS, OUT = Path(__file__).resolve().parent, Path(sys.argv[1]), Path(sys.argv[2])
sys.path[:0] = [str(SKILLS / 'generate2dsprite' / 'scripts'), str(HERE)]
import bodies                                                                                      # noqa: E402
import eight_ways as ew                                                                            # noqa: E402
from fx import BLUE, GOLD, STEEL, VIOLET, crescent                                                                 # noqa: E402

WAYS = {'s': 'front', 'se': 'front_side', 'e': 'side', 'ne': 'back_side', 'n': 'back', 'sw': 'front_side_left', 'w': 'side_left', 'nw': 'back_side_left'}
AIM = {'s': (0, 1), 'se': (.707, .707), 'e': (1, 0), 'ne': (.707, -.707), 'n': (0, -1), 'nw': (-.707, -.707), 'w': (-1, 0), 'sw': (-.707, .707)}
BLADE = np.array([-.515, -.474, -.721]) / np.linalg.norm([.515, .474, .721])                       # 서 있을 때 칼끝이 가리키는 쪽
# 네 장마다 꼬리와 머리가 어느 자세 사이에 있는지, 날에서 안쪽으로 얼마나 넓은지. lunge 와 lift 는 hunt.js 의 것(그 자세에서 몸이 나가 있는 점과 떠 있는 높이)
# off: 칼이 지난 면을 옆에서 보게 되어 빛이 한 줄로 눌리는 방향에서는 그만큼 돌려 본 모습을 쓴다. via: 다음 자세로 갈 때 거치는 쪽(인물 기준 왼쪽, 앞, 위)
KINDS = {
    'heavylight': dict(move='heavy', colours=GOLD, frames=[(1.0, 2.45, .8), (1.4, 3.0, 1.), (1.85, 3.0, .55), (2.25, 3.0, .2)], lunge=[-2, -4, 6, 13, 13, 5], lift=[0] * 6, hit=3, via={}, off={'s': 38, 'sw': 14, 'n': 16}),
    'smashlight': dict(move='smash', colours=VIOLET, frames=[(2.0, 2.6, .8), (2.12, 3.0, 1.), (2.35, 3.0, .55), (2.55, 3.0, .2)], lunge=[-3, 2, 9, 15, 15, 6], lift=[0, 10, 20, 0, 0, 0], hit=3, via={2: (0, .5, .86)}, off={'s': 42, 'n': -30, 'se': -12, 'sw': 12, 'ne': -26, 'nw': -26})}
KINDS['whirllight'] = {**KINDS['heavylight'], 'colours': BLUE}
GROUND, BIG = .22, 6


def poses(kind: str, side: str) -> list:
    """그 방향에서 쓰는 자세들(관절마다 돌린 각도)."""
    body = bodies.hero()
    if kind == 'cut':
        body = copy.deepcopy(body)
        for number, (arm, hand, weapon) in bodies.BY_SIDE.get(('hero', 'cut', side), {}).items():
            body['moves']['cut']['poses'][number].update({'right arm': arm, 'right hand': hand, 'right sword': weapon})
    else:
        body['moves'][kind] = json.loads((HERE / 'step2' / 'poses.json').read_text(encoding='utf-8'))[kind][side]
    with tempfile.TemporaryDirectory() as box:
        file = Path(box) / 'hero.json'
        file.write_text(json.dumps(body), encoding='utf-8')
        made = ew.Body(file)
    return [ew.placed(made, pose)['right sword'] for pose in ew.poses_of(made, kind)]


def between(a: np.ndarray, b: np.ndarray, k: float) -> np.ndarray:
    """두 방향 사이를 가장 짧은 호로 돈다."""
    angle = math.acos(float(np.clip(a @ b, -1, 1)))
    return a if angle < 1e-3 else (math.sin((1 - k) * angle) * a + math.sin(k * angle) * b) / math.sin(angle)


def path(kind: dict, side: str, steps: int = 40):
    """칼날 위의 세 점(손잡이 쪽, 가운데, 끝)이 화면에서 지나는 길. 자세 사이는 주먹은 곧게, 칼은 가장 짧은 호로 돈다."""
    joints, angle_of, (dx, dy) = poses(kind['move'], side), lambda off: ew.sf.turned_about_z(math.radians(45 * ew.SIDES.index(side) + off)), AIM[side]
    turn, true = angle_of(kind['off'].get(side, 0)), angle_of(0)
    fists, ways, at, out = [place for _, place in joints], [t @ BLADE for t, _ in joints], [], []
    home = kind['lunge'][kind['hit']]
    for number in range(len(joints) - 1):
        a, b = ways[number], ways[number + 1]
        for step in range(steps):
            k = step / steps
            way = between(a, b, k)
            if number in kind['via']:
                mid = np.array(kind['via'][number], float) * (1, -1, 1)
                mid /= np.linalg.norm(mid)
                way = between(a, mid, k * 2) if k < .5 else between(mid, b, k * 2 - 1)
            fist = fists[number] * (1 - k) + fists[number + 1] * k
            go, up = (np.interp(number + k, range(6), kind[key]) for key in ('lunge', 'lift'))
            points = []
            for far in (5., 20., 35.):
                x, y, z = turn @ (fist + way * far)
                points.append((x + dx * (go - home), -(z + GROUND * y) - up + dy * .7 * (go - home)))
            at.append(number + k)
            out.append(points)
    at, out = np.array(at + [len(joints) - 1.]), np.array(out + [out[-1]])
    if kind['off'].get(side):                                                                      # 돌려 본 길을 맞는 순간의 진짜 칼끝에 맞춰 옮긴다
        x, y, z = true @ (fists[kind['hit']] + ways[kind['hit']] * 35.)
        out += np.array([x, -(z + GROUND * y)]) - out[np.abs(at - kind['hit']).argmin(), 2]
    return at, out


def ribbon(at: np.ndarray, points: np.ndarray, tail: float, head: float, wide: float, box) -> np.ndarray:
    """꼬리에서 머리까지의 띠. 바깥 날과 머리 쪽이 밝고, 꼬리와 안쪽은 어둡고 가늘다. 값은 색 번호(0 = 없음)."""
    left, top, right, bottom = box
    page = Image.new('L', ((right - left) * BIG, (bottom - top) * BIG), 0)
    pen, tones = ImageDraw.Draw(page), 7
    inside = np.nonzero((at >= tail) & (at <= head))[0]
    put = lambda p: ((p[0] - left) * BIG, (p[1] - top) * BIG)                                      # noqa: E731
    for layer in range(tones):                                                                     # 안쪽부터 바깥으로 겹쳐 칠한다
        for i, j in zip(inside[:-1], inside[1:]):
            quad = []
            for n, outer in ((i, True), (j, True), (j, False), (i, False)):
                part = (at[n] - tail) / (head - tail)                                              # 0 = 꼬리, 1 = 머리
                thick = wide * math.sin(math.pi * min(1, part * .8 + .06)) ** .75 if part < .7 else wide * (math.sin(math.pi * .62) ** .75) * (1 - (part - .7) * .5)
                depth = 0 if outer else thick * (1 - layer / tones)
                base, tip = points[n, 0], points[n, 2]
                quad.append(put(tip + (base - tip) * depth))
            part = (at[i] - tail) / (head - tail)
            pen.polygon(quad, fill=int(np.clip(1.55 + layer / tones * 3.1 - (1 - part) * 1.5, 1, 4)))
    cells = np.asarray(page).reshape(bottom - top, BIG, right - left, BIG).swapaxes(1, 2).reshape(bottom - top, right - left, -1)
    there = (cells > 0).mean(-1) > .5
    return np.where(there, np.array([np.bincount(row, minlength=5)[1:].argmax() + 1 for row in cells.reshape(-1, BIG * BIG)]).reshape(there.shape), 0)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    told = {}
    for name, kind in KINDS.items():
        for side, way in WAYS.items():
            at, points = path(kind, side)
            seen = points[(at >= kind['frames'][0][0]) & (at <= 4)]
            box = [math.floor(seen[..., 0].min()) - 2, math.floor(seen[..., 1].min()) - 2, math.ceil(seen[..., 0].max()) + 2, math.ceil(seen[..., 1].max()) + 2]
            for number, (tail, head, wide) in enumerate(kind['frames']):
                cells = ribbon(at, points, tail, head, wide, box)
                picture = np.zeros((*cells.shape, 4), np.uint8)
                for tone, colour in enumerate(kind['colours'], 1):
                    picture[cells == tone] = (*colour, 255)
                Image.fromarray(picture).save(OUT / f'{name}_{way}{number}.png')
            told.setdefault(name, {})[way] = [-box[0], -box[1]]
    crescent(OUT, 'cutlight', 118, colours=STEEL, turn=-1, ways={**{way: angle for way, angle in zip(('side', 'front_side', 'front', 'back_side', 'back'), (0, 40, 90, -40, -90))}, 'side_left': 180, 'front_side_left': 140, 'back_side_left': 220})
    told['cutlight'] = {way: [59, 59] for way in WAYS.values()}
    (OUT / 'trail.json').write_text(json.dumps(told), encoding='utf-8')
    print({name: len(ways) * 4 for name, ways in told.items()})


if __name__ == '__main__':
    main()
