"""스킬에 나오는 물건: 땅을 뚫고 솟는 바위 셋.
python build.py --arms → rpg3d/voxel/hunt/arms.bin (스킬을 쓰는 곳마다 함께 읽는다). 빛으로 된 것(칼바람, 초승달)은 rpg3d/voxel/hunt/blades.js 가 그 자리에서 만든다"""
import numpy as np
from craft import *
from craft import even, nd
from things import shade
from vox import Vox
SOIL = [0x4a2f28, 0x6b4436, 0x8d5a45, 0xa56d50, 0xc08a66]          # 바위에 묻어 올라온 흙

def spike(h, r, seed, n=6, lean=.0):
    """각진 송곳 바위. 옆면 n 개가 저마다 다른 기울기로 모이고, 밑동에는 흙이 묻는다"""
    R = int(r * 1.5) + 4; v = Vox((-R, -4, -R), (R, h + 3, R), seed); g = np.random.default_rng(seed); X, Y, Z = v.X, v.Y, v.Z - lean * v.Y; best = np.full(v.n, -1e9, np.float32); a0 = g.random() * 6.283
    for i in range(n): a = a0 + (i + (g.random() - .5) * .5) * 6.283 / n; tip = h * (.86 + .30 * g.random()); far = r * (.84 + .26 * g.random()); d = np.sin(a) * X + np.cos(a) * Z - far * (1 - Y / tip); best = np.maximum(best, d)
    for i in range(2): a = g.random() * 6.283; best = np.maximum(best, (np.sin(a) * X + np.cos(a) * Z) * .8 + Y * .62 - h * (.60 + .07 * i))          # 끝을 비스듬히 깨뜨린 자리
    m = (best < (even(nd.gaussian_filter(v.rough, 1.6))) * .5) & (Y > -4); v.on |= m; crag(v, m, seed, STONE[1:], deep=1.25, tone=.03); foot = m & (Y < h * .20 + even(nd.gaussian_filter(v.rough, 2.2)) * 2.4); shade(v, foot, SOIL, .46 + .5 * (v.soft - .5) + .05 * Y, grain=.3)
    for i in range(7): a = g.random() * 6.283; q = r * (1.02 + .2 * g.random()); s = 1.4 + 2.2 * g.random(); v.clay(v.ell((np.sin(a) * q, s * .3, np.cos(a) * q), (s * 1.2, s, s)) & ~v.on, SOIL if i % 2 else STONE[2:8], bias=.06, blot=.1, grain=.1)
    return v
ALL = {'spike_a': (lambda: spike(46, 11, 3), .025), 'spike_b': (lambda: spike(37, 12.5, 11, 5), .025), 'spike_c': (lambda: spike(30, 9.5, 23, 6), .025)}; TINT = {}; EASE = {}; SHADY = {}; FAR = {}
