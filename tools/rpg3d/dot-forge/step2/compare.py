"""같은 동작을 두 도구가 그린 그림을 들판 위에 나란히 놓는다(완성된 도트, 세 배 크기).
    python compare.py 나올그림 땅그림 글꼴 동작 방향,방향 장,장 이름=읽은것폴더 이름=읽은것폴더"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

OUT, GROUND, FONT, MOVE, SIDES, KEYS, *TOOLS = sys.argv[1:]
SIDES, KEYS, SCALE, CELL, TOP, GAP = SIDES.split(','), [int(k) for k in KEYS.split(',')], 3, (92, 96), 15, 12


def main() -> None:
    wide, high = CELL[0] * len(KEYS), CELL[1] * len(SIDES)
    ground = Image.open(GROUND).convert('RGB')
    page = Image.new('RGB', (wide * len(TOOLS) + GAP * (len(TOOLS) + 1), high + TOP + GAP), (23, 19, 31))
    for t, pair in enumerate(TOOLS):
        _, folder = pair.split('=')
        own = Image.new('RGB', (wide, high))
        for y in range(0, high, ground.height):
            for x in range(0, wide, ground.width):
                own.paste(ground, (x, y))
        for row, side in enumerate(SIDES):
            place = Path(folder) / f'{MOVE}-{side}'
            record, rgba = json.loads((place / 'drawings.json').read_text(encoding='utf-8')), np.load(place / 'drawings.npz')['rgba']
            for column, k in enumerate(KEYS):
                picture, x, y = Image.fromarray(rgba[k]), column * CELL[0] + CELL[0] // 2, row * CELL[1] + CELL[1] - 9
                pen = ImageDraw.Draw(own, 'RGBA')
                pen.ellipse((x - 17, y - 4, x + 17, y + 4), fill=(58, 31, 42, 90))
                box = picture.getbbox()
                own.paste(picture.crop(box), (x - record['foot'][0] + box[0], y - record['foot'][1] + box[1]), picture.crop(box))
        page.paste(own, (GAP + t * (wide + GAP), TOP))
    page = page.resize((page.width * SCALE, page.height * SCALE), Image.Resampling.NEAREST)
    pen, font = ImageDraw.Draw(page), ImageFont.truetype(FONT, 26)
    for t, pair in enumerate(TOOLS):
        pen.text(((GAP + t * (wide + GAP) + wide / 2) * SCALE, TOP * SCALE / 2 + 1), pair.split('=')[0], font=font, fill=(240, 230, 214), anchor='mm')
    page.save(OUT)
    print(page.size)


if __name__ == '__main__':
    main()
