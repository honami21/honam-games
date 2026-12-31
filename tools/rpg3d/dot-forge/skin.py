"""도깨비의 살빛을 사람 살빛이 아닌 빛깔로 바꾼다. 방망이는 살과 어두운 색을 나눠 쓰므로 둘레를 보고 가른다.

    python skin.py 인물폴더(frames 가 든 곳) 빛깔이름
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

RAMP = ["572f26", "65362a", "733c2d", "7f4231", "8a4834", "934e38", "9c5439", "a5593d", "ab5e40", "b26243", "b86745", "c26f49", "cc774e", "d57e55"]
DARK = 3                                                                                          # 앞의 셋은 방망이에도 쓰인다
SKINS = {  # 어두운 끝, 가운데, 밝은 끝
    "teal": ["203845", "447a80", "93c4b4"], "slate": ["27344f", "54719a", "a9c0d6"], "moss": ["2c3b2c", "64834f", "b3c288"], "red": ["571d22", "a83a36", "e8805c"]}
rgb = lambda text: np.array([int(text[i:i + 2], 16) for i in (0, 2, 4)], float)


def ramp(name: str) -> np.ndarray:
    low, mid, high = (rgb(c) for c in SKINS[name])
    light = np.array([rgb(c).mean() for c in RAMP])
    t = (light - light[0]) / (light[-1] - light[0])
    return np.array([low + (mid - low) * k * 2 if k < .5 else mid + (high - mid) * (k * 2 - 1) for k in t]).round().astype(np.uint8)


def paint(picture: np.ndarray, new: np.ndarray) -> tuple[np.ndarray, int]:
    """-> 새 그림과, 방망이로 본 덩이의 넓이(0 = 못 찾음)"""
    colour, solid = picture[..., :3].astype(int), picture[..., 3] > 0
    which = np.full(solid.shape, -1)
    for k, code in enumerate(RAMP):
        which[solid & (colour == rgb(code).astype(int)).all(-1)] = k
    deep = solid & (colour == rgb("472420").astype(int)).all(-1)
    # 방망이: 어두운 색으로만 된 큰 덩이. 손과의 사이에는 노란 새끼줄이 있어 떨어져 있다
    lumps, count = ndimage.label(deep | ((which >= 0) & (which <= 4)))
    club, size = np.zeros(solid.shape, bool), 0
    for i in range(1, count + 1):
        lump = lumps == i
        rows, columns = np.nonzero(lump)
        full = lump.sum() / ((np.ptp(rows) + 1) * (np.ptp(columns) + 1))                          # 방망이는 둥글어서 네모를 거의 채운다
        if lump.sum() > max(size, 62) and (full > .5 and deep[lump].mean() > .02 or deep[lump].mean() > .14):
            club, size = lump, int(lump.sum())
    if size:
        club = (ndimage.binary_fill_holes(club) | ndimage.binary_dilation(club) & (which <= 7)) & ((which >= 0) | deep)      # 안쪽과 가장자리의 밝은 점까지
    skin = (which >= 0) & ~club
    crumbs, count = ndimage.label(skin | deep & ~club)
    for i in range(1, count + 1):                                                                  # 얼굴, 몸, 팔, 다리에 닿지 않는 어두운 점은 옷이나 신발의 그늘이다
        crumb = crumbs == i
        if (which[crumb & skin] >= DARK + 1).sum() < 3 or crumb.sum() < 9 and (ndimage.binary_dilation(crumb) & club).any():
            skin[crumb] = False
    out = picture.copy()
    out[..., :3][skin] = new[which[skin]]
    return out, size


if __name__ == "__main__":
    new, lost = ramp(sys.argv[2]), []
    for file in sorted((Path(sys.argv[1]) / "frames").glob("*.png")):
        with Image.open(file) as opened:
            picture, size = paint(np.array(opened.convert("RGBA")), new)
        Image.fromarray(picture).save(file)
        if not size:
            lost.append(file.stem)
    print("방망이를 못 찾은 그림:", lost or "없음")
