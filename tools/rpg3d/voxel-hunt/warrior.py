"""전사(한손검과 방패). 기사(people.hero)와 같은 뼈마디에 어깨가 넓고 팔다리가 굵은 몸이고, 부위마다 관절이 원점이다.
붉은 머리에 크게 휜 황소 뿔, 아래턱의 두 어금니. 범 가죽을 어깨에 두르고 흰 털 깃을 앞에서 여몄다. 등의 가죽과 꼬리는 흔들리는 것이라 hunt/soldier.js 가 단다
python build.py --warrior → rpg3d/voxel/hunt/warrior.bin (전사로 놀 때와 직업을 고를 때만 읽는다). 몸은 warrior.*, 검은 held.blade1 …(쥔 자리가 원점, 날끝이 +y, 날이 +z), 방패는 held.shield1 …(한가운데가 원점, 겉이 +z), 나머지는 스킬에 나오는 것"""
import numpy as np
from vox import Vox, hsh, nd
from people import both, out, SKIN, U
MANE = [0x3f1418, 0x571d1f, 0x6c2425, 0x852b2a, 0x9a3431]; FUR = [0xb7875f, 0xd2a277, 0xecc894, 0xf8d6a5, 0xfde6c0]; HORN = [0xb98b63, 0xd6a87c, 0xf0cc9a, 0xfadfb9, 0xfff0d4]
TIGER = [0xb4581c, 0xcc6a22, 0xe07c26, 0xec8d2e, 0xf7a142]; STRIPE = [0x331818, 0x412221, 0x52302a]; OLIVE = [0x332819, 0x443421, 0x544429, 0x645432, 0x73633d]; LEATH = [0x3c1b17, 0x54281f, 0x6f3626, 0x85442e, 0x9a5438]; BAGGY = [0x271212, 0x351a1a, 0x452323, 0x572e2e, 0x673a39]; BRASS = [0x9c5a1c, 0xcf7f2a, 0xf09f42, 0xfdb95e, 0xffd68c]

def stripes(v, m, d, step, wide=.42, off=0., seed=1.):
    """범 무늬: d 쪽으로 step 칸마다 한 줄. 줄은 가운데가 굵고 끝이 가늘며 조금씩 물결친다"""
    w = d + .55 * np.sin(v.X * .55 + seed) + .45 * np.sin(v.Z * .6 + seed * 2.3) + off; k = np.abs((w + 400 * step) % step - step / 2); v.clay(m & (k < wide * step / 2), STRIPE, bias=.05, deep=.5, blot=.03, grain=0)

def warrior():
    """사용자가 고른 설계 그림(앞, 옆, 뒤. 72칸으로 줄인 도트)을 따라 빚는다. 넓은 면은 한 빛깔로 두고, 접힌 줄만 한두 층 어둡게 넣는다(기사와 같은 법)"""
    P = {}; flat = dict(blot=.04, grain=.02, deep=.8)
    # 골반 (원점: 땅에서 25칸). 부푼 바지, 넓은 가죽 띠와 네모난 놋쇠 고리, 그 아래로 나온 조끼 자락 둘
    v = Vox((-15, -9, -12), (15, 15, 13), 5); m = v.lathe([(-7, 6.4, 6.2), (-3, 9.4, 7.8), (2, 9.9, 8.3), (7, 9.5, 7.9)], p=2.5); v.clay(m, BAGGY, bias=.04, **flat); v.nudge(m & (np.abs(np.abs(v.X) - 4.6) < .6) & (v.Y < 4), -1)
    w = v.lathe([(-1.6, 10.9, 9.3, .1), (6.2, 10.3, 8.7, .1)], p=2.5) & ~v.lathe([(-2.6, 9.3, 7.7, .1), (7, 8.7, 7.1, .1)], p=2.5) & (np.abs(v.X) > 2.0 + .10 * (6 - v.Y)) & (v.Z > -1.5) & (v.Y > -1.0 + .5 * (np.abs(v.X) > 9)); v.clay(w, OLIVE, bias=.10, **flat); v.nudge(w & (v.Y < 0), -1); v.nudge(w & (v.Y > 4.6), -1)
    b = v.lathe([(5.6, 10.5, 8.9), (10.9, 10.2, 8.6)], p=2.5); v.clay(b, LEATH, bias=.06, **flat); v.nudge(b & ((v.Y < 6.5) | (v.Y > 10.1)), -1); v.nudge(b & (np.abs(np.abs(v.X) - 7.5) < .55) & (v.Z > 0), -1)
    k = v.box(-3.05, 3.05, 5., 11.05, 7.6, 10.4); v.clay(k, BRASS, bias=.10, gloss=.5, **flat); v.nudge(k & ((v.Y > 10) | (v.X < -2)), 1); v.clay(v.box(-1.05, 1.05, 7, 9.05, 7.6, 10.4) & ~v.box(-1.05, 1.05, 7, 9.05, 9.4, 10.4), LEATH, bias=-.12); v.cut(v.box(-1.05, 1.05, 7, 9.05, 9.4, 10.6)); P['hips'] = v
    # 가슴 (원점: 허리띠 위, 땅에서 34.5칸). 올리브빛 가죽 조끼 위에서 흰 털 깃을 오른쪽 아래로 여몄다
    v = Vox((-15, -4, -12), (15, 20, 14), 7); m = v.lathe([(-2.5, 7.9, 6.0), (1.2, 8.5, 6.5, .1), (3.4, 9.1, 7.0, .2), (5, 9.8, 8.0, .3), (8, 10.5, 8.5, .4), (11.4, 10.7, 7.9, .2), (14., 8.4, 6.4), (16.2, 5.6, 5.2)], p=2.5); v.clay(m, OLIVE, bias=.10, **flat); v.nudge(m & (v.Y < 1.6), -1); v.nudge(m & (np.abs(np.abs(v.X) - 8.4) < .6) & (v.Z > 2) & (v.Y < 9), -1)
    v.clay(v.rod(11, 19, 4.5, 4.3, c=(0, .6)), SKIN, bias=-.2); v.clay(m & (v.Z > 1) & (v.Y > 12.4 + np.abs(v.X) * 1.15), SKIN, bias=-.10)
    A = lambda x0, y0, x1, y1, w: np.abs(((v.X - x0) * (y1 - y0) - (v.Y - y0) * (x1 - x0)) / np.hypot(x1 - x0, y1 - y0)) < w; skin = out(m, 2) & (v.Z > .5)
    side = skin & A(-6.4, 17., 1.4, 9.4, 2.0) & (v.Y > 9.); over = skin & A(6.6, 17.2, -7.6, 2.0, 2.05) & (v.Y > 2.6 + .5 * np.sin(v.X * 1.3))
    v.clay(side, FUR, bias=.06, **flat); v.clay(over, FUR, bias=.16, **flat); v.nudge(out(over) & side, -1); v.nudge(over & (v.Y < 4.2), -1); v.nudge((over | side) & (np.sin((v.X - v.Y) * 1.05) > .86), -1); P['chest'] = v
    # 어깨와 등을 덮은 범 가죽의 윗자락과 목을 두른 흰 털 (원점: 땅에서 46.5칸)
    w = Vox((-17, -9, -15), (17, 11, 13), 9); th = np.abs(np.degrees(np.arctan2(w.X, w.Z))); shape = lambda d: w.lathe([(-7, 12.8 - d, 10.0 - d, -1.3), (-2, 12.7 - d, 9.9 - d, -1.3), (1.2, 11.4 - d, 9.2 - d, -1.1), (3.4, 9.0 - d, 8.0 - d, -.8), (5.2 - d * .4, 6.8 - d, 6.9 - d, -.5)], p=2.3)
    high = np.interp(w.Y, [-6, -2, 1, 2.6, 5], [100, 80, 62, 66, 70]); pelt = shape(0) & ~shape(2.2) & (th > high) & (w.Y > -3.2 - 1.6 * (w.Z > -3)); w.clay(pelt, TIGER, bias=.06, **flat); stripes(w, pelt, w.Y - .045 * np.minimum(np.abs(w.X), 12) ** 2 * (w.Z < 1), 4.8, .46, .8)
    c = np.hypot(w.X / 1.06, w.Z + .2); ring = (((c - 6.2) / 2.3) ** 2 + ((w.Y - 4.4 - .9 * (w.Z < 0) * np.clip(-w.Z / 6, 0, 1)) / 2.5) ** 2 < 1) & ((w.Z < 4.2 - (w.Y - 3) * .3)); w.clay(ring, FUR, bias=.10, **flat); w.nudge(ring & (w.Y < 3.0), -1); w.nudge(ring & (np.sin(np.arctan2(w.X, w.Z) * 11 + w.Y * .8) > .88), -1); P['mantle'] = w
    near = nd.binary_dilation(shape(0) & ~shape(3.4) & (th > high) & (w.Y > -5.5), iterations=1); hide = np.zeros(v.n, bool); o = (w.lo + [0, 12, 0]) - v.lo; I = [np.arange(k) + s for k, s in zip(w.n, o)]; ok = [(i >= 0) & (i < k) for i, k in zip(I, v.n)]; hide[np.ix_(*[i[g] for i, g in zip(I, ok)])] = near[np.ix_(*ok)]; v.cut(hide & (np.hypot(v.X, v.Z) > 6.4))          # 가죽에 덮인 자리의 조끼는 비운다
    P['head'] = head()
    # 팔 (원점: 어깨 / 팔꿈치 -9 / 손목 -17.2). 굵은 맨팔, 어깨를 덮은 범 가죽은 팔과 함께 움직인다. 팔뚝에는 가죽 팔싸개
    v = Vox((-9, -14, -11), (11, 9, 10), 4); arm = v.cap((.9, -1, 0), (.5, -9.4, 0), 4.3, 3.9) | v.ell((.9, -4.4, .3), (4.5, 4.2, 4.6)); v.clay(arm, SKIN, bias=.10, deep=.7, blot=.02, grain=0); v.nudge(arm & (np.abs(v.Y + 7.6 - .12 * v.X ** 2 * .6) < .55) & (v.Z > 1), -1)
    edge = -2.9 + .9 * np.sin(np.arctan2(v.X, v.Z) * 5 + .6); cap = v.ell((.6, -.6, -.4), (6.3, 5.9, 7.2), 2.3) & ~v.ell((.6, -1.6, -.4), (4.6, 4.6, 5.3), 2.3) & (v.Y > edge); hem = cap & (v.Y < edge + 2.7); v.clay(cap, TIGER, bias=.08, **flat); stripes(v, cap & ~hem, v.Y * .5 - v.X * .72 + .16 * v.Z, 4.2, .46, 1.7); v.clay(hem, FUR, bias=.10, **flat); v.nudge(hem & (v.Y < edge + .9), -1); both(P, 'arm', v)
    v = Vox((-8, -13, -8), (9, 6, 9), 6); v.clay(v.cap((.4, .8, 0), (.2, -8.4, 0), 3.9, 3.2), SKIN, bias=.10, deep=.7, blot=.02, grain=0); m = v.lathe([(-9.2, 4.2, 4.3), (-4.6, 4.6, 4.8), (-.6, 4.7, 5.0), (.6, 4.5, 4.7)], c=(.3, 0), p=2.5); v.clay(m, LEATH, bias=.10, **flat); v.nudge(m & ((v.Y > -.5) | (v.Y < -8.2)), -1); v.nudge(m & (np.abs(v.X - .3) < .6) & (v.Z < 0), -2); v.clay(m & out(v.lathe([(-9.2, 4.0, 4.1), (1, 4.3, 4.5)], c=(.3, 0), p=2.5) & ~m) & (np.abs(v.Y + 4.4) < .7), BRASS, bias=-.1); both(P, 'fore', v)
    v = Vox((-6, -9, -6), (6, 4, 7), 8); v.clay(v.ell((.1, -2.9, .3), (4.1, 3.8, 4.2), 2.7), SKIN, bias=.10, deep=.9, blot=.03, grain=0); v.clay(v.ell((-2.8, -2.2, 3.1), (1.5, 2.3, 1.7)), SKIN, bias=.16); v.nudge((v.Y < -3.6) & (np.abs((v.Z + 20.2) % 2.3 - 1.15) < .45), -1); both(P, 'hand', v)
    # 다리 (원점: 골반 옆 / 무릎 -11.6 / 발목 -9.6). 크게 부푼 바지, 흰 털을 두른 가죽 장화
    v = Vox((-10, -18, -11), (12, 7, 11), 12); m = v.lathe([(-15.0, 5.2, 6.0), (-12.4, 6.7, 7.4, .1), (-7, 7.3, 8.3, .1), (-1, 7.0, 8.3, .1), (4.4, 5.2, 7.0)], c=(.9, 0), p=2.4); v.clay(m, BAGGY, bias=.08, **flat); v.nudge(m & (np.abs(v.X + 2.6 - .16 * v.Y) < .6) & (v.Z > 0), -1); v.nudge(m & (np.abs(v.X - 4.8 - .10 * v.Y) < .55) & (v.Z > 0) & (v.Y < -4), -1); v.nudge(m & (np.abs(v.X - 1.6 + .1 * v.Y) < .6) & (v.Z < 0), -1); both(P, 'thigh', v)
    v = Vox((-9, -14, -10), (10, 8, 11), 14); v.clay(v.lathe([(-10.6, 4.3, 4.7), (-5, 4.4, 4.9)], c=(.2, 0), p=2.5), LEATH, bias=.06, **flat); m = v.ell((.5, 1.2, .1), (6.8, 5.0, 7.5), 2.5) & (v.Y > -2.8); v.clay(m, BAGGY, bias=.04, **flat); v.nudge(m & (v.Y < -1.6), -1)
    f = v.lathe([(-6.2, 4.9, 5.4), (-5.2, 5.6, 6.1), (-3.2, 5.6, 6.1), (-2.2, 4.8, 5.3)], c=(.2, 0), p=2.5) & (v.Y > -5.9 + .5 * np.sin(np.arctan2(v.X, v.Z) * 7)); v.clay(f, FUR, bias=.12, **flat); v.nudge(f & (v.Y < -4.9), -1); both(P, 'shin', v)
    v = Vox((-9, -7, -9), (10, 5, 13), 15); ft = (v.ell((.7, -1.9, 2.0), (5.2, 3.3, 7.0), 2.6) | v.rod(-1.8, 1.2, 4.5, 4.2, c=(.2, -.3), p=2.5)) & (v.Y > -3.8); v.clay(ft, LEATH, bias=.10, **flat); v.put(ft & (v.Y < -2.2), [0x2c1613, 0x341a16]); v.nudge(ft & (np.abs(v.Z - 3.4) < .6) & (v.Y > -2), -1); both(P, 'foot', v)
    return P

def head():
    """붉은 머리를 짧게 뻗쳐 올렸고, 관자놀이에서 황소 뿔이 옆으로 나와 위로 휜다. 넓은 턱, 굵은 눈썹, 아래턱에서 솟은 두 어금니"""
    v = Vox((-20, -3, -14), (20, 25, 16), 3); v.clay(v.ell((0, 8.2, .6), (5.9, 7.0, 7.9), 3.6) & (np.abs(v.X) < 4.3 + np.maximum(0, v.Y - 1.6) * 1.1), SKIN, bias=.22, deep=.38, blot=.03, grain=0, lift=True)
    for s in (1, -1): v.clay((v.line([(s * 5.4, 6.9, .8), (s * 7.8, 7.8, .2), (s * 10.6, 9.6, -1.6)], 2.2, .6)) & (np.abs(v.Z - .9 + .5 * np.maximum(0, np.abs(v.X) - 5.5)) < 1.4), SKIN, bias=.12); v.nudge(v.line([(s * 7.0, 7.0, 1.8), (s * 9.2, 8.5, .8)], 1.1, .6) & (v.Z > .8 - .5 * np.maximum(0, np.abs(v.X) - 5.5)), -2)
    hair = v.ell((0, 12.6, -1.0), (8.3, 7.1, 8.6), 2.4) | v.ell((0, 7.4, -3.6), (7.3, 5.2, 5.0), 2.3)
    for x, y, z, dx, dy, dz, a, b in ((-4.6, 15.4, 6.4, -1.4, -2.8, 3.0, 2.9, .6), (-1.6, 16.6, 6.8, -.6, -3.2, 3.6, 3.0, .6), (1.8, 16.8, 6.8, 1.0, -3.0, 3.6, 3.0, .6), (4.8, 15.6, 6.2, 1.8, -2.8, 2.8, 2.8, .6), (-3.4, 17.6, 2.4, -.6, 3.2, 1.0, 2.6, .5), (2.6, 17.8, 2.6, .5, 3.0, 1.6, 2.6, .5), (.2, 18.2, -2.2, -1.2, 2.4, -1.4, 2.8, .6), (-6.6, 15.6, -1.4, -2.4, 1.8, -.6, 2.6, .6), (6.6, 15.8, -1.4, 2.6, 1.4, -1.0, 2.6, .6)): hair |= v.cap((x, y, z), (x + dx, y + dy, z + dz), a, b)          # 이마로 쏟아진 앞머리와 정수리의 뻗친 머리
    lock, tone = [], np.zeros(v.n, np.float32)
    for y, A, rx, rz, L, r in ((5.0, (-1.45, -.72, .02, .76, 1.45), 6.9, 6.2, 4.6, 2.9), (8.8, (-1.15, -.38, .40, 1.15), 7.6, 7.2, 5.0, 3.2), (12.6, (-1.5, -.78, .0, .8, 1.5), 7.6, 7.4, 5.0, 3.2), (16.0, (-1.0, -.30, .46, 1.2), 5.4, 5.6, 4.8, 3.0)):          # 뒤로 뻗친 머리 덩이: 아래층부터 엇갈려 덮는다
        for i, a in enumerate(A): p = np.array([np.sin(a) * rx, y + (i % 2) * .8, -np.cos(a) * rz - 1.]); d = np.array([np.sin(a + .16) * .50, -.80, -np.cos(a + .16) * .50]); lock.append((tuple(p), tuple(p + d * (L + .7 * (i % 2))), r, .8))
    for q in lock: one = v.cap(*q); hair |= one; tone[nd.binary_dilation(one, iterations=1)] = -2; tone[one] = 0; tone[one & (v.Y > q[0][1] - 1.6) & v.cap(q[0], q[1], q[2] - .9, .4)] = 0
    hair = nd.gaussian_filter(hair.astype(np.float32), .5) > .5; tone[v.Z > 1.5] = 0
    for s in (1, -1): hair |= v.line([(s * 6.8, 12., 2.6), (s * 6.9, 8.6, 3.2), (s * 6.2, 5.4, 3.2)], 1.5, .6) | v.line([(s * 8.0, 9.4, -2.6), (s * 10.0, 7.6, -2.8), (s * 11.3, 8.2, -3.2)], 2.3, .6) | v.line([(s * 7.6, 6, -3), (s * 8.6, 3.8, -3), (s * 8.4, 2.6, -3)], 2.2, .9)
    brow = np.interp(v.X, [-9, -6, -5, -4.1, -3.9, -2.1, -1.9, .1, .3, 1.9, 2.1, 4.1, 4.3, 5.2, 6.2, 9], [9, 9.4, 11.0, 11.0, 12.4, 12.4, 11.4, 11.4, 12.6, 12.6, 11.4, 11.4, 12.2, 11.0, 9.4, 9]); hair &= ~((v.Z > .6) & (v.Y < brow) & (np.abs(v.X) < 5.9)); hair &= ~((v.Z > 3.4) & (v.Y < 9.4) & (np.abs(v.X) < 7))
    for s in (1, -1): hair &= ~(v.line([(s * 6.2, 6.8, .8), (s * 8.4, 7.9, .4), (s * 12.5, 10.4, -2.6)], 2.9, 1.5) & (s * v.X > 6.8) & (v.Z > -3.4))          # 귀가 나올 자리
    v.clay(hair, MANE, bias=.10, deep=1.15, blot=.03, grain=0); v.nudge(hair & (v.Z > 3) & (v.Y < brow + 1.4) & (np.abs(v.X) < 5.5), -1); v.nudge(hair & (tone < 0), -1)
    for s in (1, -1):          # 황소 뿔: 옆으로 나와 위로 휘고 끝이 안으로 굽는다
        T = [(6.4, 14.2, -1.2, 2.9), (9.4, 14.0, -1.2, 2.75), (12.2, 15.0, -1., 2.45), (13.5, 17.4, -.8, 2.0), (13.2, 19.8, -.6, 1.45), (11.9, 21.9, -.4, .8)]; horn = np.any([v.cap((s * p[0], *p[1:3]), (s * q[0], *q[1:3]), p[3], q[3]) for p, q in zip(T, T[1:])], 0); v.clay(horn, HORN, bias=.14, deep=.9, blot=.03, grain=0); v.nudge(horn & (v.Y < 14.0), -1); v.nudge(horn & (np.abs(np.abs(v.X) - 8.6) < .55) & (v.Y < 17), -1)
    EYE, BROW = 0x1a0f12, 0x571d1f
    for x, y, c in [(x, y, EYE) for x in (-3, -4, 2, 3) for y in (6, 7)] + [(x, y, 0xfff2e2) for x in (-5, 4) for y in (6, 7)] + [(x, y, BROW) for x in (-5, -4, -3, -2, 1, 2, 3, 4) for y in (8, 9) if not (abs(x + .5) < 2 and y == 9)] + [(0, 5, 0xe8874f)] + [(x, 3, 0xb9603c) for x in (-2, -1, 0, 1)] + [(-3, 3, 0xfff0d4), (-3, 4, 0xfff0d4), (2, 3, 0xfff0d4), (2, 4, 0xfff0d4)]: v.front(x + .5, y + .5, c, glow=1 / 15)
    v.finish(light=(-.42, .82, .20)); return v

# ---- 한손검 (원점: 쥔 자리, 날끝이 +y, 날이 +z). 등이 두껍고 끝이 뒤로 조금 휜 외날
WOODY = [0x3f251d, 0x62402c, 0x895c3a, 0xae7e4d, 0xd0a268, 0xe8c48c]; PALE = [0xd9b07a, 0xeccf9c, 0xfbe8c0]; IRONS = [0x343747, 0x4a4e62, 0x686e84, 0x8d94a8, 0xb9c0cf, 0xe4e9f2]; GUARD = [0x1a1b25, 0x282a37, 0x3a3d4e, 0x535768, 0x7c8294]; GRIPS = [0x4c1116, 0x741a1c, 0x9f2c28, 0xc34a3c]; GILT = [0x7a4a14, 0xa86e1e, 0xd59a2c, 0xf3c24a, 0xffe28a]
NIGHT = [0x141c30, 0x1e2a46, 0x2b3c62, 0x3e5686, 0x5a7ab0]; BONES = [0x6f5d47, 0x988263, 0xbfa984, 0xdccaa6, 0xf3e9d2]; SOUL = [0x12909c, 0x22c0c2, 0x54e4dc, 0xb4fff2]; SHROUD = [0x1c1230, 0x2f1e4e, 0x472e74, 0x63449a]; BARK = [0x24160f, 0x3a2418, 0x553723, 0x734d30, 0x936640, 0xb38455]; HEMP = [0x4a3a22, 0x6e5833, 0x95794a, 0xbb9c66, 0xdcc492]
RUSTY = [0x2a1613, 0x46231a, 0x6a3522, 0x8f4b2a, 0xb36a3a]; AMBER = [0xffab22, 0xffd872]; LEAF = [0x2f9a4a, 0x6fe06a, 0xd8ffc0]; STONY = [0x3a3440, 0x544c56, 0x70666c, 0x8e8480, 0xaea496]
def wrap(v, m, cols, step=2.4, bias=.06, **k): v.clay(m, cols, bias=bias, **k); v.nudge(m & (np.abs((v.Y + v.Z * .5 + v.X * .3 + 60) % step - step / 2) < .5), -1)
class Saber:
    """외날: y0 에서 y1 까지. w 날 쪽, b 등 쪽의 너비, bow 끝이 뒤로 휜 거리. f 는 가운데에서 날 쪽으로 잰 거리, e 는 날끝의 줄"""
    def __init__(s, v, y0, y1, w, b, bow, thick, tip=8.):
        t = np.clip((v.Y - y0) / (y1 - y0), 0, 1); s.t = t; s.f = v.Z + bow * t ** 2; k = np.clip((y1 - v.Y) / tip, 0, 1); s.e = (w + .9 * np.sin(np.pi * np.clip(t * 1.25 - .1, 0, 1)) + b) * np.sqrt(np.maximum(0, 1 - (1 - k) ** 2)) - b; s.b = -b; s.m = (v.Y > y0) & (v.Y < y1) & (s.f > -b) & (s.f < s.e) & (np.abs(v.X) < np.where(s.f < s.e - 1.7, thick, .95))
def ringed(v, y, r, cols, **k):
    """고리 자루끝(환두)"""
    m = (np.abs(np.hypot(v.Y - y, v.Z) - r) < 1.05) & (np.abs(v.X) < 1.35); v.clay(m, cols, **{**dict(bias=.06, blot=.05), **k}); return m
def blade1():
    """나무 검: 한 토막을 깎은 휜 외날. 새끼줄을 감은 자루와 고리 자루끝"""
    v = Vox((-6, -14, -10), (6, 34, 8), 31); b = Saber(v, 6, 31.5, 3.1, 2.9, 2.6, 1.55, 10.); v.clay(b.m, WOODY[1:], bias=.10, deep=.8, blot=.12, grain=.05); v.nudge(b.m & (np.abs(b.f + .7 - .35 * np.sin(v.Y * .5)) < .5), -1); v.clay(b.m & (b.f > b.e - 1.9), PALE, bias=.16, blot=.05); v.nudge(b.m & (b.f < -1.9), -1)
    g = v.ell((0, 5.2, 0), (3.1, 1.55, 5.2), 3); v.clay(g, WOODY[:5], bias=.04, blot=.08); v.nudge(g & (v.Y > 5.8), 1); wrap(v, v.rod(-5.6, 4.2, 1.55, 1.55), HEMP, 2.2, .08); ringed(v, -8.4, 2.6, WOODY[1:]); return v
def blade2():
    """무쇠 검: 어깨가 넓은 쇠날, 금빛 코등이, 붉은 자루, 쇠고리"""
    v = Vox((-6, -14, -11), (6, 36, 8), 32); b = Saber(v, 6, 33.5, 3.4, 3.1, 2.9, 1.7, 11.); v.clay(b.m, IRONS, bias=.08, deep=.75, blot=.08, grain=.05, gloss=.7); v.nudge(b.m & (np.abs(b.f + .4) < .55) & (v.Y < 27), -2); v.nudge(b.m & (b.f > b.e - 1.7), 2); v.nudge(b.m & (b.f < -2.1), -1); v.cut(b.m & (b.f > b.e - 1.) & ((np.abs(v.Y - 14.5) < .6) | (np.abs(v.Y - 22.5) < 1.1)))
    v.clay(v.box(-2., 2., 5.6, 8.2, -3.3, 4.1), GILT[1:], bias=.02, gloss=.5, blot=.04); g = v.ell((0, 5.2, 0), (3.3, 1.5, 5.6), 3.4); v.clay(g, GILT, bias=.06, gloss=.5, blot=.05); v.nudge(g & (v.Y > 5.8), 1); wrap(v, v.rod(-5.6, 4.2, 1.55, 1.55), GRIPS, 2.2); ringed(v, -8.6, 2.7, IRONS[1:], gloss=.6); return v
def blade3():
    """저승 검: 검푸른 날의 가장자리가 넋의 불로 타오른다. 뼈 코등이와 해골 자루끝"""
    v = Vox((-6, -17, -13), (6, 38, 9), 34); b = Saber(v, 6, 34., 3.4, 3.2, 3.0, 1.7, 11.); v.clay(b.m, NIGHT, bias=.08, deep=.8, blot=.08, grain=.05, gloss=.4); v.nudge(b.m & (np.abs((v.Y + 60) % 5.2 - 2.6) < .5) & (b.f < b.e - 2), -1); lit = b.m & (b.f > b.e - 1.5 - .5 * np.sin(v.Y * 1.1)); v.put(lit, SOUL[1:], grain=.5, glow=.9)
    for y, h in ((13, 4.2), (20, 5.2), (27, 4.6)): z = -3.0 - 3.9 * ((y - 6) / 28) ** 2; m = v.line([(0, y, z + 1), (0, y + 1.6, z - 1.5), (0, y + h, z - 2.5)], 1.15, .4); v.put(m & ~b.m, SOUL[:3], grain=.5, glow=.85)          # 등에서 새는 불
    v.clay(v.cap((0, 5.0, -4.6), (0, 5.0, 4.6), 1.7), BONES[:4], bias=.04, blot=.08)
    for s in (1, -1): v.clay(v.ell((0, 6.2, s * 5.2), (1.7, 1.7, 1.7)) | v.ell((0, 3.9, s * 5.3), (1.6, 1.5, 1.6)), BONES, bias=.08, blot=.06)
    wrap(v, v.rod(-5.6, 4.0, 1.55, 1.55), SHROUD, 2.2); v.clay(v.ell((0, -9.2, 0), (2.8, 2.9, 3.6), 2.4), BONES, bias=.10, blot=.05); v.clay(v.box(-1.8, 1.8, -13., -10.8, -1.9, 1.9), BONES[:4], bias=.06, blot=.05)
    for s in (1, -1):          # 해골은 칼의 두 넓은 면을 본다
        for z in (1, -1): v.put(v.box(s * 2.5 - 1.2, s * 2.5 + 1.2, -10., -8., z * 1.8 - 1., z * 1.8 + 1.), [0x120d16]); v.put(v.on & v.box(s * 2. - .7, s * 2. + .7, -10., -9., z * 1.4 - .5, z * 1.4 + .5), SOUL[2:], glow=.9)
    return v
def bladetotem():
    """먼지 대왕의 장승칼: 부러진 장승을 쪼개어 칼로 깎았다. 칼등에는 부릅뜬 얼굴이 남았고, 날에는 차돌을 박았다"""
    v = Vox((-8, -15, -11), (8, 41, 12), 5); w = np.interp(v.Y, [6, 10, 20, 30, 37.5], [3.0, 4.3, 4.9, 4.6, 2.2]); back = -np.interp(v.Y, [6, 10, 30, 37.5], [2.6, 3.4, 3.4, 2.6]); m = (v.Y > 5.5) & (v.Y < 37.4 - .35 * np.abs(v.Z - 1)) & (v.Z > back) & (v.Z < w) & (np.abs(v.X) < 2.5 - .12 * np.maximum(0, v.Z)); v.clay(m, BARK, bias=.08, blot=.14, grain=.07); v.nudge(m & (np.abs((v.Z * 1.3 + .5 * np.sin(v.Y * .3) + 40) % 2.7 - 1.35) < .4), -1)
    for i, y in enumerate((11., 15.4, 19.9, 24.4, 28.8, 33.0)): z = float(np.interp(y, [6, 10, 20, 30, 37.5], [3.0, 4.3, 4.9, 4.6, 2.2])); k = (np.abs(v.Y - y - (i % 2) * .3) < 2.3 - .62 * np.maximum(0, v.Z - z)) & (v.Z > z - 1.4) & (v.Z < z + 2.6 + .5 * (i % 2)) & (np.abs(v.X) < 1.5 - .28 * np.maximum(0, v.Z - z)); v.clay(k, IRONS[1:] if i % 3 == 1 else STONY, bias=.10, blot=.14, gloss=.2)          # 박아 넣은 차돌 날
    for s in (1, -1):          # 두 넓은 면에 새긴 얼굴
        x = s * 2.3; v.clay(v.ell((x, 27.6, .6), (1.3, 1.9, 2.0)), BARK[2:], bias=.14); v.put(v.on & v.ell((s * 3.0, 27.6, .8), (1.3, 1.1, 1.2)), AMBER, grain=.6, glow=1); v.clay(v.cap((s * 2.6, 30.2, -1.6), (s * 2.9, 29.6, 2.8), .95), BARK[:3], bias=0); v.clay(v.cap((s * 2.6, 27.0, 2.9), (s * 3.2, 23.8, 3.2), .7, 1.1), BARK[1:], bias=.16)
        maw = (np.abs(v.Y - 21.0 + .10 * (v.Z - .8) ** 2) < 1.5) & (np.abs(v.Z - .8) < 3.0) & (s * v.X > 1.3); v.cut(maw & (s * v.X > 2.3)); v.put(v.on & maw, [0xe2720f, 0xffab22], grain=.6, glow=.85)
        for z, h in ((-1.4, 1.5), (.4, 1.0), (2.2, 1.5)): v.clay(v.cap((x, 22.4 - .1 * (z - .8) ** 2, z), (x, 22.4 - h - .1 * (z - .8) ** 2, z), .6, .3), BONES[2:], bias=.12)
    for y0, y1, r in ((5.6, 8.6, 3.9), (14.6, 17.0, 5.4)): k = (np.abs(v.X) < 3.1) & (v.Z > -4.1) & (v.Z < r) & (v.Y > y0 + .15 * v.Z) & (v.Y < y1 + .15 * v.Z); wrap(v, k & nd.binary_dilation(m, iterations=1), HEMP, 1.9, .08)
    v.clay(v.cap((0, 4.9, -4.4), (0, 4.9, 4.8), 1.6, 1.4), BARK[1:], bias=.02); wrap(v, v.rod(-5.8, 4.0, 1.6, 1.6), HEMP, 2.2, .06)
    for i in range(5): t = i * 1.3; v.clay(v.cap((np.sin(t) * .6, -5.4, np.cos(t) * .6), (np.sin(t) * 2.9, -10.6 - i % 3, np.cos(t) * 2.9), 1.1, .4), BARK[:4], bias=.04)          # 뜯긴 뿌리
    return v
def bladesickle():
    """왕 허수아비의 낫칼: 벼를 베던 큰 낫을 자루째 곧추세워 칼로 쓴다. 휜 안쪽이 날이고, 이 빠진 자리에서 초록 불이 샌다"""
    v = Vox((-7, -14, -12), (7, 41, 17), 11); d1, d2 = np.hypot(v.Z - 3.6, v.Y - 25.5) - 13.0, np.hypot(v.Z - 9.3, v.Y - 25.) - 11.9; hook = (d1 < 0) & (d2 > 0) & (v.Y > 17.); stem = (v.Y > 5.6) & (v.Y < 19) & (v.Z > np.interp(v.Y, [5, 12, 19], [-2.6, -4.2, -7.6])) & (v.Z < np.interp(v.Y, [5, 12, 19], [2.6, 1.0, -2.0])); m = hook | stem; deep = np.minimum(-d1, d2); m &= np.abs(v.X) < np.where(hook, np.where(d2 < 1.6, .95, 1.55), 1.55)
    v.clay(m, RUSTY, bias=.10, blot=.24, grain=.10, gloss=.2); v.clay(hook & m & (d2 < 2.0), IRONS[1:], bias=.14, blot=.08, gloss=.7); an = np.arctan2(v.Z - 9.3, v.Y - 25.); nick = (np.abs(an + 1.75) < .05) | (np.abs(an + 1.2) < .05) | (np.abs(an + .62) < .05); v.cut(hook & nick & (d2 < 1.7)); v.put(v.on & hook & nick & (d2 < 3.4), LEAF, grain=.5, glow=.95); v.put(v.on & hook & (np.abs(deep - 2.5) < .5) & ((an * 9 + 60) % 2 < .9), LEAF[:2], grain=.5, glow=.55); v.nudge(stem & (v.Z > np.interp(v.Y, [5, 12, 19], [2.6, 1.0, -2.0]) - 1.3), 1)
    for y, z, r in ((7.2, -.3, 3.3), (14.6, -3.2, 3.2)): wrap(v, (np.abs(v.X) < 2.3) & (np.abs(v.Z - z) < r) & (np.abs(v.Y - y) < 1.5), HEMP, 1.9, .08)
    for i in range(12): t = i * 2.2; v.clay(v.cap((np.sin(t) * 1.8, 8.4 - i % 3, np.cos(t) * 2.6 - .6), (np.sin(t) * (3.6 + i % 2), 2.6 - i % 4, np.cos(t) * (4.2 + i % 2) - .6), .75, .3), [0x8a6a30, 0xb58e44, 0xdcb765], bias=.1)          # 동여맨 짚
    wrap(v, v.rod(-6.6, 4.6, 1.6, 1.6), HEMP, 2.2, .06); v.clay(v.ell((0, -8.0, 0), (2.3, 2.0, 2.3)), BARK[1:], bias=.06); return v

# ---- 방패 (원점: 한가운데, 겉이 +z). 등 뒤에서도 보이므로 안쪽의 널과 끈도 빚는다
def dome(v, k=.014, z=1.8): return v.Z - z + k * (v.X ** 2 + v.Y ** 2)
def straps(v, cols=LEATH):
    """안쪽: 팔을 꿰는 가죽 끈과 주먹으로 쥐는 막대"""
    for y in (4.2, -4.2): m = (np.abs(v.Y - y) < 1.25) & (np.abs(v.X) < 8.4) & (np.abs(dome(v) + 2.9) < .8); v.clay(m, cols, bias=.10, blot=.04)
    v.clay(v.box(-1.3, 1.3, -6., 6., -3.9, -2.2), cols[:4], bias=.02, blot=.04)
def shield1():
    """나무 방패: 널빤지 여섯 장을 대고 둥근 테를 둘러 쇠못 넷으로 물렸다"""
    v = Vox((-15, -15, -6), (15, 15, 6), 71); d, q = np.hypot(v.X, v.Y), dome(v); m = (d < 11.8) & (np.abs(q) < 1.35); n = np.floor((v.X + 42) / 4.); v.clay(m, WOODY, bias=.08, blot=.16, grain=.04); v.nudge(m & (n % 2 == 0), -1); v.nudge(m & (np.abs((v.X + 42) % 4 - .5) < .5), -2); v.nudge(m & (np.abs((v.Y * 1. + n * 3.7 + 40) % 9 - 4.5) < .5) & (v.rough > .35), -1); v.nudge(m & (q < 0), -1)
    rim = (d > 11.) & (d < 13.6) & (np.abs(q) < 1.95); v.clay(rim, WOODY[:5], bias=-.02, blot=.10); a = np.arctan2(v.X, v.Y); v.nudge(rim & (np.abs((a / .7854 + 40.5) % 1 - .5) < .05), -2); straps(v)
    for i in range(4): t = i * 1.5708 + .7854; v.clay(v.ell((np.sin(t) * 8.3, np.cos(t) * 8.3, 1.6), (1.7, 1.7, 1.6), 2.6), IRONS[1:], bias=.12, blot=0, gloss=.5)
    return v
def shield2():
    """대나무 방패: 푸른 대오리를 엮고, 누런 대테를 끈으로 여덟 군데 묶었다"""
    v = Vox((-15, -15, -6), (15, 15, 6), 72); d, q = np.hypot(v.X, v.Y), dome(v); i, j = np.floor((v.X + 42) / 4).astype(int), np.floor((v.Y + 42) / 4).astype(int); gx, gy = (v.X + 42) % 4 > 1, (v.Y + 42) % 4 > 1; over = (i + j) % 2 == 0; base = (d < 11.6) & (np.abs(q) < .9); v.put(base, [0x1f2f14, 0x2a3f1a]); A = (d < 11.6) & gx & (np.abs(q) < 1.45) & (over | ~gy); B = (d < 11.6) & gy & (np.abs(q) < 1.45) & (~over | ~gx)
    v.clay(A, [0x3f6420, 0x5a8528, 0x78a836, 0x98c64a, 0xb6da68], bias=.14, blot=.06); v.clay(B & ~A, [0x38581d, 0x4f7725, 0x6c9a30, 0x8ab83e], bias=.08, blot=.06); CANE = [0x7a5c22, 0xa88232, 0xd2ab4a, 0xedcf70, 0xfbe89a]; v.clay((A & (i == 10)) | (B & (j == 10)), CANE[1:], bias=.10, blot=.05); v.nudge(v.on & (q < 0), -1); rim = (d > 11.) & (d < 13.6) & (np.abs(q) < 1.95); v.clay(rim, CANE, bias=.10, blot=.05); straps(v)
    for k in range(8): t = k * .7854 + .39; u = (np.abs(v.X * np.cos(t) - v.Y * np.sin(t)) < 1.3) & (np.sin(t) * v.X + np.cos(t) * v.Y > 0) & (d > 10.4) & (d < 14.3) & (np.abs(q) < 2.6); v.clay(u, LEATH[1:], bias=.10, blot=.04)
    return v
def shield3():
    """해골 방패: 검은 널에 뼈를 둘러 보랏빛 끈으로 묶고, 한가운데에 눈이 타는 해골을 박았다"""
    v = Vox((-16, -16, -6), (16, 16, 12), 73); d, q = np.hypot(v.X, v.Y), dome(v); m = (d < 11.) & (np.abs(q) < 1.35); v.clay(m, [0x1c1018, 0x2c1b26, 0x3f2836, 0x553748], bias=.06, blot=.14); v.nudge(m & (np.abs((v.X + 42) % 4 - .5) < .5), -2); v.nudge(m & (q < 0), -1); rim = (d > 10.4) & (d < 13.4) & (np.abs(q) < 2.); v.clay(rim, BONES, bias=.06, blot=.08); straps(v, SHROUD)
    for a in range(4):
        t = a * 1.5708 + .7854; u = (np.abs(v.X * np.cos(t) - v.Y * np.sin(t)) < 2.2) & (np.sin(t) * v.X + np.cos(t) * v.Y > 0) & (d > 9.8) & (d < 14.) & (np.abs(q) < 2.6); v.clay(u, SHROUD, bias=.12, blot=.04); t = a * 1.5708; c, s = np.cos(t), np.sin(t)
        for k in (-1, 1): v.clay(v.ell((c * 13. - s * k * 1.5, s * 13. + c * k * 1.5, -.4), (2., 2., 1.9)), BONES[1:], bias=.10, blot=.05)
    v.clay(v.ell((0, 1.4, 3.2), (6.0, 5.6, 4.6), 2.3), BONES, bias=.16, blot=.04); v.clay(v.box(-3.4, 3.4, -6.6, -2.4, 2., 6.6), BONES[:4], bias=.12, blot=.04)
    for s in (1, -1): hole = v.ell((s * 2.7, .6, 7.2), (1.75, 1.7, 2.6), 3); v.cut(hole & (v.Z > 6.2)); v.put(v.on & hole, [0x120d16]); v.put(v.on & hole & (np.abs(v.X - s * 2.5) < 1.) & (v.Y < 1.1), SOUL[2:], glow=1)
    v.put(v.on & v.box(-.8, .8, -2.6, -.6, 5, 9), [0x2a1e1a]); v.nudge(v.on & (v.Y < -3.2) & (v.Z > 4) & (np.abs(v.X) < 3.4) & (np.abs((v.X + 40) % 2 - .5) < .5), -2); return v

def banded(r0, r1, n, seed, tip=False):
    """꼬리 한 토막(원점: 위 끝, 아래 -y, 길이 4.4). 범 무늬 고리가 이어진다"""
    v = Vox((-5, -9, -5), (5, 4, 5), seed); t = np.clip(-v.Y / 4.4, 0, 1); r = r0 + (r1 - r0) * t; tube = np.hypot(v.X, v.Z) < r; m = tube & (v.Y < 1) & (v.Y > (-5.4 - 1.2 * (np.hypot(v.X, v.Z) < 1.3) if tip else -5.4)); v.more = tube & ~m & ((v.Y > 0) | (not tip)); v.clay(m, TIGER, bias=.06, deep=.8, blot=.03, grain=.01); v.clay(m & (((v.Y - n * 4.4 + 400) % 5.0 < 2.4) | tip & (v.Y < -1.6)), STRIPE, bias=.06, deep=.6, blot=.03, grain=0); return v

# ---- 스킬에 나오는 것
def spine():
    """가시 방패의 가시 하나(원점: 뿌리, 끝이 +z, 길이 1.1m). 뼈처럼 희게 빚고, 빛깔은 hunt/shields.js 가 가지가 자란 만큼 입힌다"""
    v = Vox((-7, -6, -3), (7, 9, 46), 81); t = np.clip(v.Z / 44, 0, 1); cy = 2.6 * t ** 2; r = 3.3 * (1 - t) ** .72 + .25; m = (np.abs(v.X) ** 1.5 + np.abs(v.Y - cy) ** 1.5 < r ** 1.5) & (v.Z > -2) & (v.Z < 44); P = [0x5c5148, 0x8d7f70, 0xbcae9c, 0xe2d7c6, 0xfffaf0]
    v.clay(m, P, bias=-.06, blot=.04, grain=.02)
    for z, s, l in ((9, 1, 5.0), (15, -1, 4.6), (22, 1, 3.8), (28, -1, 3.0)): u = (z / 44) ** 2 * 2.6; v.clay(v.cap((0, u, z), (s * (1.6 + l * .62), u + 1.2, z + l), 1.5, .35), P, bias=.08, blot=.03, grain=.02)          # 곁가시
    v.nudge(m & (v.Z > 30), 1); v.nudge(m & (v.Z < 5), -1); return v
CLOTH = [0x4e0d14, 0x7a141b, 0xa51f22, 0xc8342b, 0xdf5138]
"""깃발의 귀면. 왼쪽 반만 그려 마주 접는다. # 금빛, o 타는 눈, w 이빨, . 짙은 바탕"""
FACE = ('#..........', '##.........', '##......#.#', '.##...#####', '.###.######', '..#########', '..##...####', '.#......###', '.#.ooo..###', '.##.ooo.###', '..##...####', '.#####.####', '####.######', '###...#####', '##.........', '##.w.ww.w.w', '##.........', '.###.w.w.w.', '..#########', '....###.###')
def pennon(n):
    """깃발 천의 세로 한 폭 n(0~3). 폭마다 너비 8칸이고 원점은 장대 쪽 가장자리, 깃대의 쥔 자리 높이. 끝은 불꽃처럼 갈라진다"""
    v = Vox((-4, 20, -2), (4, 58, 10), 83); z = v.Z + n * 8 + 1; m = (np.abs(v.X) < 1) & (z < 33) & (v.Y > 24) & (v.Y < 54); tail = np.clip((z - 24) / 9, 0, 1); k = np.abs((v.Y - 24) % 10 - 5) / 5; m &= k < 1.02 - tail * 1.05 + .5 * (tail <= 0); own = (v.Z > 0) & (v.Z < 8); v.more = m & ~own; m &= own; v.clay(m, CLOTH, bias=.06, deep=.5, blot=.05, grain=.02)
    rim = m & ((v.Y > 52) | (v.Y < 26) | (k > .80 - tail * 1.05) & (tail > 0)); v.clay(rim, GILT, bias=.14, deep=.5, blot=.05, grain=.02); v.clay(m & (tail > 0) & (k <= .46 - tail * .9), [0xa8501a, 0xd97a22, 0xf3a33a], bias=.06, deep=.5, blot=.04, grain=.02); v.clay(m & (np.abs(z - 2) < .6) & (np.floor(v.Y) % 6 < 2), GILT[1:], bias=.1, deep=.5)
    i = np.floor(z - 2.5).astype(int); j = np.floor(49 - v.Y).astype(int)
    for (r, row) in enumerate(FACE):
        full = row + row[::-1]
        for c, q in enumerate(full):
            at = m & (i == c) & (j == r)
            if q == '#': v.clay(at, GILT[1:], bias=.16, deep=.4, blot=.03, grain=.02)
            elif q == 'o': v.put(at, [0xfff2b0], glow=.9)
            elif q == 'w': v.clay(at, [0xd9c69a, 0xfbf0d0], bias=.2, deep=.3)
            elif (('#' in full[:c]) and ('#' in full[c:])): v.nudge(at, -2)
    return v
def banner():
    """귀면 깃발의 깃대: 옻칠한 장대에 금빛 세 갈래 창(삼지창)과 붉은 술. 천(pennon)은 따로 달려 펄럭인다"""
    v = Vox((-10, -27, -12), (10, 74, 12), 82); LAC = [0x1d0f10, 0x32191a, 0x4d2522, 0x6b352d, 0x8b4c3b]; v.clay(v.rod(-24, 57, 1.45, 1.35), LAC, bias=.06, blot=.05, grain=.03)
    for y in (-23.5, -6.5, 6.5, 22.5, 54.5): v.clay(v.rod(y, y + 2, 2.1, 2.1), BRASS, bias=.14, blot=.03, gloss=.4)
    wrap(v, v.rod(-5, 5.2, 1.85, 1.85), HEMP, 2.2, .06); v.clay(v.cap((0, -24, 0), (0, -26.6, 0), 1.3, .4), IRONS[1:], bias=.1, gloss=.4); v.clay(v.ell((0, 58, 0), (2.9, 2.0, 2.9)), BRASS, bias=.14, blot=.03, gloss=.4)
    v.clay(v.cap((0, 59, 0), (0, 72.6, 0), 1.7, .45), GILT, bias=.16, blot=.03, gloss=.5)
    for s in (1, -1): v.clay(v.cap((0, 60, 0), (0, 61.2, s * 3.4), 1.3) | v.cap((0, 61.2, s * 3.4), (0, 63.6, s * 5.4), 1.3, 1.2) | v.cap((0, 63.6, s * 5.4), (0, 70., s * 4.9), 1.2, .4), GILT, bias=.10, blot=.03, gloss=.5)
    for i in range(10): t = i * .628; v.clay(v.cap((np.sin(t) * 1.6, 57, np.cos(t) * 1.6), (np.sin(t) * 3.4, 50.5 - i % 3, np.cos(t) * 3.4 * (.5 if np.cos(t) > 0 else 1)), .9, .5), CLOTH, bias=.08, blot=.03)          # 붉은 술
    return v
def dam(n):
    """들이받기의 돌담 한 칸(원점: 바닥 한가운데, 너비 0.72m). 둥근 막돌을 진흙에 물려 쌓았다"""
    v = Vox((-17, -6, -12), (17, 52, 12), 84 + n); R = np.random.default_rng(90 + n); MUD = [0x3c2a20, 0x553b2c, 0x6d4d39, 0x85604a]; v.clay(v.box(-14.2, 14.2, -5, 40, -5.2, 5.2), MUD, bias=.02, blot=.12, grain=.06); y = -2.
    for r in range(7):
        x = -15. + (r % 2) * 2.5 + R.uniform(-1, 1); h = R.uniform(3.2, 3.9)
        while x < 13.5:
            w = R.uniform(3.4, 5.6); cx = x + w; x += 2 * w - .6
            if cx > 15 or r == 6 and R.random() < .4: continue
            v.clay(v.ell((cx, y + h + R.uniform(-.4, .4), R.uniform(-.5, .5)), (w, h + .2, R.uniform(7.2, 8.6)), 2.7), STONY if R.random() < .7 else [0x4a3d36, 0x66564b, 0x857263, 0xa48f7c, 0xc2ad98], bias=R.uniform(-.02, .14), blot=.08, grain=.03)
        y += 2 * h - .5
    return v
HELD = {f.__name__: f for f in (blade1, blade2, blade3, bladetotem, bladesickle, shield1, shield2, shield3)}
ALL = {**{'held.' + k: (f, U) for k, f in HELD.items()}, **{'brush_' + n: ((lambda a: lambda: banded(*a))(a), U) for n, a in dict(a=(2.1, 2.1, 0, 3), b=(2.1, 2.0, 1, 4), c=(2.0, 1.95, 2, 5), d=(1.95, 1.9, 3, 6), e=(1.9, 1.5, 4, 7, True)).items()},
       'spine': (spine, U), 'held.banner': (banner, U), **{'flag_' + 'abcd'[i]: ((lambda i: lambda: pennon(i))(i), U) for i in range(4)}, 'dam_a': (lambda: dam(0), U), 'dam_b': (lambda: dam(1), U)}
TINT, EASE, FAR, SHADY, HIGH = {}, {k: 1 for k in ALL}, {}, {}, tuple(ALL)
if __name__ == '__main__':
    import sys
    for n, v in warrior().items(): print(n, int(v.on.sum()), 'lo', v.lo, 'n', v.n)
