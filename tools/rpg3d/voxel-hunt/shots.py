"""로딩 화면의 그림: 게임 안에서 크게 찍은 것(check/poster.js 의 PNG)을 쪽에 거는 크기로 줄인다.

    python3 shots.py <찍은 것이 있는 폴더> [맵 …]        폴더 안의 s-<맵>_0.png 를 읽는다

rpg3d/voxel/hunt/load/<맵>.webp 는 세로 1080, <맵>-s.webp 는 세로 27칸짜리(쪽에 글자로 박혀 첫 장부터 보이는 큰 칸).
가로는 27칸의 몇 배로 꼭 맞춰 잘라, 큰 칸이 작은 칸으로 갈라질 때 자리가 어긋나지 않는다."""
import os, sys
from PIL import Image

OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', 'rpg3d', 'voxel', 'hunt', 'load'))


def main(src, *maps):
    os.makedirs(OUT, exist_ok=True)
    for k in maps or ('title', 'village', 'field', 'paddy', 'trial'):
        im = Image.open(os.path.join(src, f's-{k}_0.png')).convert('RGB')
        cols = int(im.width / im.height * 27 + .01)
        w = round(im.height * cols / 27)
        x = (im.width - w) // 2
        im = im.crop((x, 0, x + w, im.height)).resize((cols * 40, 1080), Image.LANCZOS)
        im.save(os.path.join(OUT, k + '.webp'), quality=80, method=6)
        im.resize((cols, 27), Image.BOX).quantize(64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB').save(os.path.join(OUT, k + '-s.webp'), lossless=True, quality=100, method=6)          # 칸마다 빛깔이 번지지 않게 그대로
        print(k, im.size, (cols, 27), *(os.path.getsize(os.path.join(OUT, k + e)) for e in ('.webp', '-s.webp')))


if __name__ == '__main__':
    main(*sys.argv[1:])
