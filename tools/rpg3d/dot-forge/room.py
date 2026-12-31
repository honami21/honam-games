"""검사의 모든 동작을 여덟 방향으로 한눈에 보는 페이지를 만든다.

    python room.py 세트폴더 빛폴더 고리폴더 땅그림 나올파일
세트폴더: eight_ways.py join 의 결과. 빛폴더: trail.py 의 결과. 고리폴더: fx.py 의 결과(whirl_back, whirl_front). 땅그림: 풀밭 한 자락(880 x 500, 마을 작업폴더의 grass.png)."""
import base64
import io
import json
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
SET, LIGHT, RING, GROUND, OUT = (Path(word) for word in sys.argv[1:6])
SIDES = ('s', 'se', 'e', 'ne', 'n', 'nw', 'w', 'sw')
WAYS = {'s': 'front', 'se': 'front_side', 'e': 'side', 'ne': 'back_side', 'n': 'back', 'sw': 'front_side_left', 'w': 'side_left', 'nw': 'back_side_left'}
NAMES = {'stand': '서기', 'run': '달리기', 'cut': '베기', 'heavy': '힘껏 베기', 'whirl': '돌려 베기', 'shout': '기합', 'smash': '용기 폭발', 'hurt': '맞기', 'fall': '쓰러지기'}
LIGHTS, SAME = {'cut': 'cutlight', 'heavy': 'heavylight', 'whirl': 'whirllight', 'smash': 'smashlight'}, {'whirl': 'heavy'}      # 돌려 베기는 힘껏 베는 몸짓 그대로, 빛만 다르다
# 빛이 바뀌는 때와 사라지는 때, 맞기 몇 박자 전에 시작하는지(hunt.js 와 같게)
MORE = {'cut': dict(shine=[2.5, 5, 7.5, 10], early=1, aim=True), 'heavy': dict(shine=[1, 5, 9, 13], early=1), 'whirl': dict(shine=[1, 5, 9, 13], early=1), 'smash': dict(shine=[2, 6, 10, 14], early=2)}


def of_game() -> dict:
    """몸이 나가는 점과 박자는 놀이 코드(hunt.js)에 적힌 것을 그대로 읽는다."""
    text, out = (HERE / 'hunt.js').read_text(encoding='utf-8'), {}
    for name, inside in re.findall(r'(CUT|HEAVY|SMASH|SHOUT|HURT|FALL) = \{ (ticks: [^}]*?) \}', text):
        out[name.lower()] = json.loads('{' + re.sub(r'(\w+):', r'"\1":', inside) + '}')
    return out


def packed(pictures: list, wide: int = 1024):
    """그림들을 높이 순서로 줄지어 한 장에. 돌려주는 것: 큰 그림과 자리(x, y, 너비, 높이)."""
    order, places, x, y, tall = sorted(range(len(pictures)), key=lambda i: -pictures[i].height), {}, 0, 0, 0
    for i in order:
        w, h = pictures[i].size
        if x + w > wide:
            x, y, tall = 0, y + tall + 1, 0
        places[i] = (x, y, w, h)
        x, tall = x + w + 1, max(tall, h)
    page = Image.new('RGBA', (wide, y + tall))
    for i, (x, y, _, _) in places.items():
        page.paste(pictures[i], (x, y))
    return page, places


def uri(picture: Image.Image, colours: int = 0) -> str:
    held = io.BytesIO()
    if colours:                                                                                    # 투명한 칸 하나를 뺀 팔레트 그림으로 줄인다. 색이 모두 들어갈 때만
        cells = np.asarray(picture.convert('RGBA'))
        kinds, number = np.unique(cells.reshape(-1, 4), axis=0, return_inverse=True)
        if len(kinds) <= 256:
            small = Image.fromarray(number.reshape(cells.shape[:2]).astype(np.uint8), 'P')
            small.putpalette(kinds[:, :3].tobytes())
            small.save(held, 'PNG', optimize=True, transparency=bytes(kinds[:, 3].tolist()))
            return 'data:image/png;base64,' + base64.b64encode(held.getvalue()).decode()
    picture.save(held, 'PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(held.getvalue()).decode()


def main() -> None:
    made, own, feet = json.loads((SET / 'set.json').read_text(encoding='utf-8')), of_game(), json.loads((LIGHT / 'trail.json').read_text(encoding='utf-8'))
    pictures, spots, moves, drawn = [], [], [], {}

    def add(file: Path, foot) -> int:
        picture = Image.open(file).convert('RGBA')
        box = picture.getbbox() or (0, 0, 1, 1)
        pictures.append(picture.crop(box))
        spots.append((box[0] - foot[0], box[1] - foot[1]))
        return len(pictures) - 1
    for name, words in NAMES.items():
        own_name = SAME.get(name, name)
        entry, sides = made['moves'][own_name], drawn.setdefault(own_name, {})
        for side in SIDES:
            files = [SET / 'frames' / f'{own_name}_{side}_{k}.png' for k in range(entry['columns'])]
            if files[0].exists() and own_name == name:
                sides[side] = [add(file, made['anchor']) for file in files]
        move = {'name': words, 'ticks': entry['ticks'], 'loop': bool(entry['loop']), 'hit': 0, 'rest': 46, 'sides': sides, **own.get(own_name, {})}
        if name == 'whirl':                                                                        # 둘레를 도는 빛은 한 방향을 크게 볼 때만
            move.update(rest=60, ring={half: [add(RING / f'whirl_{half}{k}.png', foot) for k in range(6)] for half, foot in (('back', (122, 128)), ('front', (122, 26)))})
        if name == 'fall':
            move.update(rest=100, hold=True)
        if name in LIGHTS:
            move.update(MORE[name], light={side: [add(LIGHT / f'{LIGHTS[name]}_{WAYS[side]}{k}.png', feet[LIGHTS[name]][WAYS[side]]) for k in range(4)] for side in SIDES})
        moves.append(move)
    page, places = packed(pictures)
    for move in moves:
        for key in ('sides', 'light', 'ring'):
            if key in move:
                move[key] = {side: [[*places[i], *spots[i]] for i in numbers] for side, numbers in move[key].items()}
    ground = Image.open(GROUND).convert('RGB').quantize(48, dither=Image.Dither.NONE).convert('RGB')
    data = {'sheet': uri(page, 256), 'ground': uri(ground, 256), 'moves': moves}
    text = (HERE / 'room.html').read_text(encoding='utf-8')
    assert text.count('/*DATA*/null') == 1
    OUT.write_text(text.replace('/*DATA*/null', json.dumps(data, ensure_ascii=False, separators=(',', ':'))), encoding='utf-8')
    print(len(pictures), '장', page.size, OUT.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
