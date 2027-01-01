"""첫 화면의 제목: 지금 게임의 제목 그림(rpg/img/logo.png, 사용자가 만든 것)을 칸칸이 빚는다.
글자는 금테를 두르고 속을 판 붉은 상감으로, 도깨비 얼굴과 무기는 그 뒤의 돋을새김으로, 푸른 불길은 빛나는 칸으로.
python build.py --title → rpg3d/voxel/village/title.bin (마을만 읽는다). 첫 화면의 움직임은 rpg3d/voxel/hunt/intro.js"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from vox import Vox, rgb

HERE = os.path.dirname(os.path.abspath(__file__)); PX = 4.1          # 그림의 몇 점이 한 칸인지
GOLD = [0x5a2c0c, 0x9a5a18, 0xd0902e, 0xf4c452, 0xffe898]; FIRE = [0xffb83a, 0xff8a24, 0xf2541c, 0xd22e16, 0xa81a12]          # 글자 속: 위에서 아래로
BLUE = [0x0c6f7c, 0x17b4b4, 0x52ecdc, 0xc8fff4]

def split():
    """그림을 나눈다: 글자, 푸른 불길, 나머지. [칸의 색, 글자, 불길, 그림이 있는 자리, 밝기] 를 칸 수로 줄여 돌려준다. y 는 위가 처음"""
    a = np.array(Image.open(os.path.join(HERE, '../../../rpg/img/logo.png')).convert('RGBA')).astype(float); H, W = a.shape[:2]; R, G, B = (a[..., i] for i in range(3)); on = a[..., 3] > 128; hi, lo = a[..., :3].max(-1), a[..., :3].min(-1); d = np.maximum(hi - lo, 1); sat = d / np.maximum(hi, 1)
    hue = np.where(hi == R, ((G - B) / d) % 6, np.where(hi == G, (B - R) / d + 2, (R - G) / d + 4)) * 60; Y, X = np.mgrid[:H, :W]
    warm = on & (hi > 95) & ((hue < 62) | (hue > 350)) & (sat > .18) & ~((X < 147 - (Y - 325) * .41) & (Y > 290) & (Y < 396)); lab, n = nd.label(warm); red = on & (sat > .72) & (hue < 30) & (hi > 140); size, reds = np.bincount(lab.ravel()), np.bincount(lab.ravel(), weights=red.ravel())
    letter = np.isin(lab, [i for i in range(1, n + 1) if size[i] > 4000 and reds[i] / size[i] > .36]); letter = nd.binary_closing(letter, iterations=3); blue = nd.binary_opening(on & (hue > 150) & (hue < 195) & (sat > .42) & (hi > 60), iterations=1)
    w, h = int(W / PX), int(H / PX); I, J = (np.floor(Y / PX).astype(int), np.floor(X / PX).astype(int)); ok = (I < h) & (J < w); key = (I * w + J)[ok]; f = lambda v: np.bincount(key, weights=v[ok].astype(float), minlength=w * h).reshape(h, w); n = np.maximum(f(on), 1e-6)
    C = np.stack([f(a[..., i] * on) / n for i in range(3)], -1); full = f(np.ones_like(hi)); return C, f(letter) / full > .5, (f(blue) / full > .38) & ~(f(letter) / full > .3), f(on) / full > .5, f(hi * on) / n / 255

def few(C, m, n, seed=2):
    """색을 n 가지로 줄인다(가까운 것끼리 묶기)"""
    p = C[m]; g = np.random.default_rng(seed); k = p[g.choice(len(p), n, replace=False)]
    for _ in range(18): i = ((p[:, None] - k[None]) ** 2 * (.30, .59, .11)).sum(-1).argmin(1); k = np.array([p[i == j].mean(0) if (i == j).any() else k[j] for j in range(n)])
    return k, i

def logo():
    C, word, blue, on, val = split(); h, w = on.shape; v = Vox((-w // 2, 0, 0), (-w // 2 + w, h, 24), 3); flip = lambda a: np.swapaxes(a[::-1], 0, 1); C, word, blue, on, val = (flip(a) for a in (C, word, blue, on, val)); put = lambda m2, z0, z1: m2[:, :, None] & (v.Z > z0) & (v.Z < np.broadcast_to(z1, m2.shape)[:, :, None])
    def lay(m, z, col, glow=0, back=0):
        m3 = put(m, back, z); v.on |= m3; v.c[m3] = np.broadcast_to(col[:, :, None], v.n + (3,))[m3]; v.g[m3] = glow; v.s[m3] = 0; v.kind[m3] = 0
    rest = on & ~word; k, i = few(C, rest, 30); R = C.copy(); R[rest] = k[i]; lum = nd.gaussian_filter(np.where(rest, val, 0), .8) / np.maximum(nd.gaussian_filter(rest * 1., .8), .2)
    dark = rest & (val < .30); hill = nd.gaussian_filter(np.minimum(nd.distance_transform_edt(on), 26) / 26, 2); far = nd.distance_transform_edt(rest & ~dark & ~blue)
    z = 2 + 5 * hill + np.where(dark, 0, 2 + 3.0 * np.clip((lum - .30) / .6, 0, 1) + np.minimum(far, 4) * .5); lay(rest & ~blue, np.round(z), R * 1.06)          # 얼굴과 무기: 밝은 데가 나오고 먹선은 패인다
    b = nd.gaussian_filter(val, .6); B = np.array([rgb(c) for c in BLUE])[np.clip(((b - .35) / .55 * 4).astype(int), 0, 3)]; lay(blue, 3, B, glow=.9)
    d = nd.distance_transform_edt(word); y = np.arange(h)[None, :] + .5; top, low = h - 190 / PX, h - 405 / PX; t = np.clip((top - y) / (top - low), 0, .999) * np.ones((w, 1)); grain = nd.gaussian_filter(np.random.default_rng(5).random((w, h)), .7); grain = (grain - grain.mean()) / grain.std()
    F = np.array([rgb(c) for c in FIRE])[np.clip(t * 5 + grain * .22, 0, 4.99).astype(int)]; A = np.array([rgb(c) for c in GOLD]); gx, gy = np.gradient(nd.gaussian_filter(word * 1., 1.1)); up = np.clip(.62 + (-gy * .9 + gx * .35) * 2.6, 0, .999); E = A[np.clip((up * 5).astype(int), 0, 4)]
    rim = word & (d <= 1.5); lay(nd.binary_dilation(word, iterations=1) & on, 15, np.full((w, h, 3), rgb(0x1c0d10))); lay(word, 17, F); lay(word & (d > 3.2), 18, F); lay(rim, 20, E); return v

ALL = {'logo': (logo, .025)}; TINT, FAR, SHADY, EASE, HIGH = {}, {}, {'logo': .8}, {}, ('logo',)
