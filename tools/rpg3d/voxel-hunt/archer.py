"""궁수(활). 기사(people.hero)와 같은 뼈마디에 어깨와 허리가 좁은 몸이고, 부위마다 관절이 원점이다.
지금 게임의 궁수에서 가져온 것: 둘로 틀어 올린 검은 머리와 붉은 댕기, 뾰족 귀와 송곳니, 흰 옥을 단 짙은 초록 망토, 노랑과 남색 치마, 흰 깃 화살, 붉은 신. 거기에 산짐승을 쫓는 사냥꾼의 털 깃과 가죽을 더했다
python build.py --archer → rpg3d/voxel/hunt/archer.bin (궁수로 놀 때만 읽는다). 몸은 archer.*, 활은 held.bow1 …(줌통)과 _u _d(위아래 고자까지의 몸채, 줌통에서 꺾인다), 나머지는 스킬에 나오는 것"""
import numpy as np
from vox import Vox, hsh, nd
from people import both, mirror, folds, out, SKIN, HAIR, U
IVORY = [0xa98a70, 0xd3bb9c, 0xf9e6c7, 0xfff4de]; RED = [0x701319, 0x9c1c20, 0xc62e2d, 0xdb4438]; HIDE = [0x2c1c1a, 0x432a22, 0x5c3a2a, 0x774d36, 0x93664a]; PLUME = [0xb9bfca, 0xdfe3ea, 0xfafbff]; JADE = [0xa9c8ba, 0xd6ece2, 0xf6fffb]; BRASS = [0x7a4a18, 0xb0762a, 0xdca548, 0xf7d684]; GREEN = [0x1d2517, 0x293321, 0x343f2a, 0x3e4b31, 0x4b5a3c]
MUST = [0xa85a16, 0xcc781f, 0xe38f22, 0xf3a627]; INDIGO = [0x181422, 0x211e2b, 0x28263d, 0x332f4c]; LEATH = [0x3b1513, 0x5e2819, 0x7f3920, 0x984a25]; BOOTS = [0x5c1018, 0x83161d, 0xb22326, 0xc8302e]
Q0, Q1 = np.array([4.8, -2.2, -9.7]), np.array([-8.4, 13.4, -9.9])          # 화살집의 밑과 아가리(가슴에서 잰 자리). 망토 위에 비스듬히 멘다

def capelet(v, d=0.):
    """두 어깨를 덮는 망토의 윗자락(원점: 땅에서 46.5칸)"""
    return v.lathe([(-7.0, 12.3 - d, 7.5 - d, -1.1), (-4.0, 12.1 - d, 7.3 - d, -1.0), (-1.6, 11.1 - d, 6.9 - d, -.9), (.3, 8.0 - d, 6.1 - d, -.8), (1.6, 6.3 - d, 5.5 - d, -.6), (2.6 - d * .5, 5.4 - d, 5.0 - d, -.5)], p=2.2)

def quiver(x, y, z, r=0.):
    """화살집을 따라 잰 자리: [밑에서부터의 길이, 옆, 앞뒤, 온 길이, 그 자리의 굵기]"""
    d = Q1 - Q0; L = np.linalg.norm(d); d = d / L; t = (x - Q0[0]) * d[0] + (y - Q0[1]) * d[1] + (z - Q0[2]) * d[2]; side = (x - Q0[0]) * d[1] - (y - Q0[1]) * d[0]; return t, side, z - Q0[2] - t * d[2], L, 2.5 + .55 * np.clip(t / L, 0, 1) + r

def archer():
    """사용자가 고른 설계 그림(앞, 옆, 뒤. 72칸으로 줄인 도트)을 따라 빚는다. 넓은 면은 한 빛깔로 두고, 접힌 줄만 한두 층 어둡게 넣는다(기사와 같은 법)"""
    P = {}; flat = dict(blot=.04, grain=.02)
    # 골반 (원점: 땅에서 25칸). 남색 바지 위로 저고리 자락이 내려오고, 넓은 남색 띠를 둘렀다
    v = Vox((-12, -9, -10), (12, 15, 11), 5); v.clay(v.lathe([(-5, 2.6, 3.6), (-2, 4.4, 4.6), (1, 6.6, 5.2), (4.6, 6.6, 5.4)], p=2.4), INDIGO, bias=.04, **flat)
    m = v.lathe([(2.4, 7.9, 6.7), (6.4, 7.1, 6.2), (10, 6.3, 5.4)], p=2.5) & (v.Y > 3.9 - .9 * (np.abs(v.X - 1) < 2.2)); v.clay(m, MUST, bias=.14, **flat); v.nudge(m & (np.abs(v.X - 1.5) < .6) & (v.Z > 0), -2); v.nudge(m & (np.abs(np.abs(v.X) - 5.4) < .6) & (v.Y < 7), -1)
    v.clay(v.lathe([(9., 6.8, 5.9), (13., 6.4, 5.6)], p=2.5), INDIGO, bias=.16, **flat); P['hips'] = v
    # 가슴 (원점: 허리띠 위, 땅에서 34.5칸). 소매 없는 겨자빛 저고리, 남색 깃, 비스듬한 가죽끈, 등의 화살집
    v = Vox((-17, -7, -15), (13, 24, 11), 7); m = v.lathe([(-3, 5.9, 4.9), (1.5, 5.8, 5.0, .1), (7.5, 6.4, 5.5, .4), (10.6, 6.7, 5.1, .2), (13., 5.5, 4.5), (14.8, 3.6, 3.5)], p=2.5); v.clay(m, MUST, bias=.14, **flat); v.nudge(m & (np.abs(v.X) > 5.0) & (v.Z > 0) & (v.Y < 9), -1)
    v.clay(v.rod(11, 18, 2.5, 2.4, c=(0, .2)), SKIN, bias=-.2); v.clay(m & (v.Z > 1) & (v.Y > 12.2 + np.abs(v.X) * 1.3), SKIN, bias=-.10)
    A = lambda x0, y0, x1, y1, w: np.abs(((v.X - x0) * (y1 - y0) - (v.Y - y0) * (x1 - x0)) / np.hypot(x1 - x0, y1 - y0)) < w; skin = out(m) & (v.Z > .5)
    for s in (1, -1): v.clay(skin & A(s * 3.6, 15., s * .2, 10.2, 1.15) & (v.Y > 9.8) & (s * v.X > -.6), INDIGO, bias=.12, **flat)          # 깃
    v.clay(skin & A(-4.4, 13., 6.2, .9, 1.35) & (v.Y < 12.4) & (v.Y > .4), LEATH, bias=.06, **flat)
    t, a, b, L, r = quiver(v.X, v.Y, v.Z); q = np.hypot(a, b); tube = (t > 0) & (t < L) & (q < np.minimum(r, 1.4 + t * 1.1)); v.clay(tube, LEATH, bias=.10, **flat); rim = tube & (t > L - 2.6); v.clay(rim, LEATH[1:], bias=.22, **flat); v.nudge(tube & (np.abs(t - L + 3.1) < .55), -1); v.cut(rim & (t > L - 1.2) & (q < r - 1.1))
    for x, z, h in ((-2.0, .5, 5.6), (.1, 1.2, 8.2), (2.1, .2, 6.6), (.2, -1.7, 6.0)):          # 꽂힌 화살 넷. 깃은 얇은 네 장이라 저마다 따로 보인다
        x, z = x * (1 + .07 * np.maximum(0, t - L)), z * (1 + .07 * np.maximum(0, t - L)); i, j = np.abs(a - x), np.abs(b - z); v.clay((np.hypot(i, j) < .62) & (t > L - 3) & (t < L + h), LEATH, bias=.16); f = L + h - t; w = np.interp(f, [0, 1.2, 3.2, 4.4], [.9, 1.65, 1.65, .7]); m = (f > .2) & (f < 4.4) & ((i < w) & (j < .55) | (j < w) & (i < .55)); v.clay(m, IVORY, bias=.20, **flat); v.nudge(m & (np.abs(f - 2.1) < .5), -1)
    P['chest'] = v
    # 어깨에 두른 망토의 윗자락, 뒤로 젖힌 모자, 흰 옥 (원점: 땅에서 46.5칸)
    w = Vox((-15, -9, -13), (15, 7, 12), 9); th = np.abs(np.degrees(np.arctan2(w.X, w.Z))); back = np.maximum(0, np.cos(np.arctan2(w.X, -(w.Z + 1.)))); high = np.interp(w.Y, [-6, -3.6, -2.2, -.8, 1., 3], [104, 84, 62, 36, 17, 12]); low = -3.2 - 2.4 * back ** 2
    c = capelet(w) & ~capelet(w, 2.2) & (w.Y > low) & (th > high); c &= nd.uniform_filter(c * 1., 3) > .36; w.clay(c, GREEN, bias=.04, deep=.6, **flat); w.nudge(c & (np.abs((th + w.Y * 3) % 34 - 17) < 2.6) & (w.Y < .4), -1)
    hood = w.ell((0, -.9, -5.9), (6.6, 4.3, 3.1), 2.3) & (w.Z < -3.4); w.clay(hood, GREEN, bias=.10, deep=.7, **flat); w.nudge(hood & (np.abs(w.Y - .9 + .03 * w.X ** 2) < .55), -2); w.nudge(out(hood) & c & (w.Y < -2), -2)
    q = np.hypot(w.X / 1.05, w.Z + .7); col = (q < 5.5) & (q > 3.9) & (w.Y > .4) & (w.Y < 3.3 - .5 * (w.Z > 0)) & (th > 42); w.clay(col, GREEN, bias=.12, deep=.8, **flat)
    j = w.ell((0, -.5, 6.5), (1.55, 1.9, 1.15), 2.8); w.clay(j, IVORY[1:], bias=.30, deep=.5, **flat)
    t, a, b, L, r = quiver(w.X, w.Y + 12, w.Z, .5); w.cut((t > 0) & (t < L + 1) & (np.hypot(a, b) < r)); P['mantle'] = w
    near = nd.binary_dilation(capelet(w) & ~capelet(w, 3.2) & (th > high) & (w.Y > -5.5), iterations=1); hide = np.zeros(v.n, bool); o = (w.lo + [0, 12, 0]) - v.lo; I = [np.arange(k) + s for k, s in zip(w.n, o)]; ok = [(i >= 0) & (i < k) for i, k in zip(I, v.n)]; hide[np.ix_(*[i[g] for i, g in zip(I, ok)])] = near[np.ix_(*ok)]; t, a, b, L, r = quiver(v.X, v.Y, v.Z, .2); v.cut(hide & (np.hypot(v.X, v.Z) > 4.2) & ~((t > -1) & (np.hypot(a, b) < r + 1)))          # 망토에 덮인 자리의 옷은 비운다
    # 머리 (원점: 턱 아래, 땅에서 50칸)
    P['head'] = head()
    # 팔 (원점: 어깨 / 팔꿈치 -9 / 손목 -17.2). 맨팔에 가죽 팔싸개
    v = Vox((-6, -13, -6), (7, 6, 6), 4); v.clay(v.cap((0, -.2, 0), (0, -9.4, 0), 2.45, 1.95) | v.ell((.1, -.3, 0), (2.7, 3., 2.9)), SKIN, bias=.10, deep=.7, blot=.02, grain=0); both(P, 'arm', v)
    for n, s in (('armL', -.1), ('armR', .1)): q = P[n]; q.cut((q.Y > -3.2) & ~q.ell((s * 2., -3.2, -.1), (2.6, 3.0, 2.6)))
    v = Vox((-6, -11, -6), (6, 4, 6), 6); m = v.cap((0, -2.4, 0), (0, -8.0, 0), 2.0, 1.9); v.clay(m, SKIN, bias=.10, deep=.7, blot=.02, grain=0); m = v.lathe([(-8.3, 2.5, 2.6), (-4, 2.6, 2.75), (-.4, 2.65, 2.8)], p=2.5); v.clay(m, LEATH, bias=.10, **flat); v.nudge(m & (v.Y > -1.5), -1); v.nudge(m & (np.abs(v.Z + .6) < .6) & (v.X > 0), -1); both(P, 'fore', v)
    v = Vox((-5, -8, -5), (5, 3, 6), 8); v.clay(v.ell((0, -2.5, .2), (2.55, 3.05, 2.95), 2.7), SKIN, bias=.10, deep=.9, blot=.03, grain=0); v.clay(v.ell((-1.8, -1.9, 2.2), (1.2, 1.8, 1.35)), SKIN, bias=.16); v.nudge((v.Y < -3.2) & (np.abs((v.Z + 20.2) % 1.9 - .95) < .4), -1); both(P, 'hand', v)
    # 다리 (원점: 골반 옆 / 무릎 -11.6 / 발목 -9.6). 겨자빛과 남색 줄무늬 바지, 맨무릎, 붉은 가죽신
    v = Vox((-9, -15, -9), (10, 6, 9), 12); m = v.lathe([(-12.6, 4.1, 4.5, .1), (-11.2, 5.2, 5.6, .1), (-8.4, 5.6, 6.1, .1), (-3, 5.2, 5.8, .1), (1, 4.6, 5.4), (4.4, 3.2, 4.6)], c=(1.0, 0), p=2.35); k = v.Y + .018 * (v.X - 1.) ** 2; v.clay(m, INDIGO, bias=.08, **flat); v.clay(m & ((k > -8.9) & (k < -5.8) | (k > -2.8) & (k < .3)), MUST, bias=.14, **flat); v.nudge(m & (v.Y < -11.2), -1); v.nudge(m & (np.abs(v.X + 2.8) < .6) & (v.Z > 0), -1); both(P, 'thigh', v)
    v = Vox((-7, -14, -7), (7, 6, 8), 14); v.clay(v.cap((0, .6, 0), (0, -5.5, 0), 2.75, 2.35), SKIN, bias=.10, deep=.7, blot=.02, grain=0); m = v.lathe([(-10.6, 2.5, 2.8), (-7, 2.7, 3.0), (-4.2, 3.0, 3.3)], p=2.4); v.clay(m, BOOTS, bias=.08, **flat); v.nudge(m & (v.Y > -5.1), -1); both(P, 'shin', v)
    v = Vox((-8, -7, -8), (8, 5, 12), 15); ft = (v.cap((0, -1.6, -1.2), (1.1, -2.1, 3.8), 3.1, 2.75) | v.ell((.9, -2.4, 3.4), (3.2, 2.3, 3.5), 2.7) | v.rod(-1.8, .9, 3.1, 3.0, c=(.1, -.3), p=2.5)) & (v.Y > -3.8); v.clay(ft, BOOTS, bias=.10, **flat); v.put(ft & (v.Y < -2.8), 0x3b1216); both(P, 'foot', v)
    return P

def head():
    """검은 머리를 양옆에 두 층으로 틀어 올리고 붉은 댕기로 묶었다. 앞머리는 눈썹 위에서 곧게 잘랐다. 댕기의 꼬리는 흔들리는 천이라 bowman.js 가 단다"""
    v = Vox((-17, -4, -14), (17, 25, 13), 3); v.clay(v.ell((0, 6.4, .2), (5.6, 6.9, 7.), 3.6) & (np.abs(v.X) < 3.0 + np.maximum(0, v.Y) * 1.05), SKIN, bias=.22, deep=.38, blot=.03, grain=0, lift=True)
    for s in (1, -1): v.clay(v.line([(s * 5.2, 4.9, 1.5), (s * 7.4, 5.7, .9), (s * 9.8, 7.5, -.8)], 1.85, .55) & (np.abs(v.Z - 1.3 + .46 * np.maximum(0, np.abs(v.X) - 5.5)) < 1.3), SKIN, bias=.14); v.nudge(v.line([(s * 6.6, 4.9, 2.3), (s * 8.5, 6.3, 2.0)], .9, .6), -2)
    hair = v.ell((0, 10.3, -1.2), (7.1, 7.8, 8.3), 2.5) | v.ell((0, 4.4, -3.4), (5.9, 4.7, 4.8), 2.3); bang = v.ell((0, 12.4, 1.6), (6.7, 5.8, 7.4), 3.0) & (v.Y > 9.9); hair = hair & ~((v.Z > .4) & (v.Y < 9.9) & (np.abs(v.X) < 7.4)) | bang
    for s in (1, -1):
        hair |= v.line([(s * 6.0, 11.5, 4.0), (s * 6.1, 7.0, 4.3), (s * 5.7, 3.6, 4.1)], 1.35, .7) | v.line([(s * 6.4, 8, -1.6), (s * 6.8, 4.6, -2.2), (s * 5.4, 1.6, -2.)], 2.2, 1.3)          # 귀 앞뒤로 내린 머리
    hair &= ~((np.abs(np.abs(v.X) - 3.5) < .6) & (v.Y < 10.9) & (v.Z > 2)); hair &= ~((v.Z > .4) & (np.abs(v.X) < 5.) & (v.Y < 9.9))
    for s in (1, -1): hair &= ~((v.line([(s * 6.4, 5.2, 1.4), (s * 8.2, 6.2, .9), (s * 12.5, 9.4, -1.6)], 2.3, 1.7)) & (v.Z > -2.2) & (s * v.X > 6.9))          # 귀가 나올 자리
    v.clay(hair, HAIR, bias=.02, deep=.95, blot=.03, grain=.01); v.nudge(hair & (np.abs(v.Y - 13.7) < 1.7) & (np.abs(v.X) < 5.6), 1); v.nudge(hair & (v.Z > 2) & (v.Y < 11.6) & (v.Y > 9.5), -1); v.nudge(hair & (v.Z > 4) & (v.Y < 13) & ((np.abs(v.X + 1.5) < .6) | (np.abs(v.X - 1.5) < .6) | (np.abs(np.abs(v.X) - 4.5) < .6)), -1)
    back = hair & (v.Z < -3); v.nudge(back & (np.abs(v.Y - 11.5) < 3.2) & (np.abs(np.abs(v.X) - 3.) < 1.6), 1); v.nudge(back & (np.abs(v.X) < .6) & (v.Y > 2.5), -2)
    for s in (1, -1):
        up, low = (s * 7.1, 18.2, -3.5), (s * 8.5, 11.1, -5.9); b = v.ell(up, (4.1, 3.95, 4.1)); q = v.ell(low, (3.8, 3.75, 3.8)) & ~b; v.clay(b, HAIR, bias=.04, deep=1., blot=.03, grain=.01); v.clay(q, HAIR, bias=.20, deep=.8, blot=.03, grain=.01); hair |= b | q
        v.clay(v.ell((s * 7.7, 14.8, -4.4), (4.3, 1.35, 4.3), 2.6), RED, bias=.10, blot=.03, grain=0); c = np.array([s * 11.5, 15.0, -3.2])
        for k in (1, -1): e = c + [-s * .5, .5, k * 3.3]; v.clay(v.cap(tuple(c), tuple(e), .8, 1.6), RED, bias=.14, blot=.03, grain=0); v.nudge(v.ell((e[0] + s * .9, e[1], e[2]), (.9, .8, .9)), -1)          # 나비 매듭의 두 고리
        v.clay(v.ell(tuple(c), (1.3, 1.4, 1.2), 2.6), RED, bias=-.06, blot=.03, grain=0)
    v.g[hair & (v.kind > 2) & (v.Y > 9.5) & (v.g == 0)] = 2 / 15
    EYE, LASH, BROW = 0x17111b, 0x1d1219, 0x2c1d22
    dots = [(x, y, EYE) for x in (-4, -3, 2, 3) for y in (4, 5, 6)] + [(x, y, 0xfff2e2) for x in (-5, 4) for y in (4, 5)] + [(-5, 6, LASH), (4, 6, LASH)] + [(0, 3, 0xf0945c), (-1, 2, 0xc2533c), (0, 2, 0xc2533c)] + [(-5, 9, BROW), (-4, 8, BROW), (-3, 8, BROW), (4, 9, BROW), (3, 8, BROW), (2, 8, BROW)]
    for x, y, c in dots: v.front(x + .5, y + .5, c, glow=1 / 15)
    v.finish(light=(-.42, .82, .30)); return v

# ---- 활 (원점: 쥔 자리, 위 고자가 +y, 화살이 나가는 쪽이 +z, 시위는 -z). 줌통과 위아래 몸채를 따로 내어, 시위를 당기면 몸채가 휜다
WOODY = [0x3f251d, 0x62402c, 0x895c3a, 0xae7e4d, 0xd0a268, 0xe8c48c]; HORNY = [0x1d1618, 0x322528, 0x4a393a, 0x6a5450]; IRONS = [0x343747, 0x4a4e62, 0x686e84, 0x8d94a8, 0xb9c0cf, 0xe4e9f2]; GUARD = [0x1a1b25, 0x282a37, 0x3a3d4e, 0x535768, 0x7c8294]; GRIPS = [0x4c1116, 0x741a1c, 0x9f2c28, 0xc34a3c]; GILT = [0x7a4a14, 0xa86e1e, 0xd59a2c, 0xf3c24a, 0xffe28a]
BONES = [0x6f5d47, 0x988263, 0xbfa984, 0xdccaa6, 0xf3e9d2]; SOUL = [0x12909c, 0x22c0c2, 0x54e4dc, 0xb4fff2]; SHROUD = [0x1c1230, 0x2f1e4e, 0x472e74, 0x63449a]; BARK = [0x24160f, 0x3a2418, 0x553723, 0x734d30, 0x936640, 0xb38455]; HEMP = [0x4a3a22, 0x6e5833, 0x95794a, 0xbb9c66, 0xdcc492]; RUSTY = [0x2a1613, 0x46231a, 0x6a3522, 0x8f4b2a, 0xb36a3a]; AMBER = [0xffab22, 0xffd872]; LEAF = [0x2f9a4a, 0x6fe06a, 0xd8ffc0]; STONY = [0x3a3440, 0x544c56, 0x70666c, 0x8e8480, 0xaea496]
class Stave:
    """활의 몸채: 높이마다의 앞뒤 자리 P 를 부드럽게 잇는다. a 는 줌통에서 잰 높이, f 는 몸채의 가운데에서 앞으로 잰 거리"""
    def __init__(s, P, half=34, seed=3, wide=5, deep=14, low=None):
        from scipy.interpolate import PchipInterpolator as curve
        v = s.v = Vox((-wide, -half, -deep), (wide, half, deep), seed); s.a = np.abs(v.Y); y, z = np.array(P, float).T; c = curve(y, z, extrapolate=True); q = np.clip(s.a, 0, y[-1]); s.z = c(q); s.end = y[-1]; s.slope = np.sqrt(1 + c.derivative()(q) ** 2); s.f = (v.Z - s.z) / s.slope; s.tip = (y[-1], z[-1]); s.at = lambda h: float(c(h))
    def limb(s, w, t, a0=0, a1=99):
        """w, t: [높이, 너비의 반, 두께의 반] 을 이은 몸채"""
        f = lambda T: np.interp(s.a, *np.array(T, float).T); return (np.abs(s.v.X) < f(w)) & (np.abs(s.f) < f(t)) & (s.a >= a0) & (s.a < min(a1, s.end))
    def ring(s, h, tall, w, t): return (np.abs(s.a - h) < tall / 2) & (np.abs(s.v.X) < w) & (np.abs(s.f) < t)
def wrap(v, m, cols, step=2.4, bias=.06, **k): v.clay(m, cols, bias=bias, **k); v.nudge(m & (np.abs((v.Y + v.Z * .5 + v.X * .3 + 60) % step - step / 2) < .5), -1)
def piece(v, which, up, down):
    """활을 줌통(g), 위(u), 아래(d)로 나눈다. 위아래는 꺾이는 자리가 원점이고, 이음매는 줌통 쪽의 감개가 덮는다"""
    v.finish(); lo, hi = dict(g=(-down - 1, up + 1), u=(up - 2, 99), d=(-99, -down + 2))[which]; off = dict(g=0, u=up, d=-down)[which]; j = (v.Y[0, :, 0] > lo) & (v.Y[0, :, 0] < hi); k = np.flatnonzero(j); q = Vox((v.lo[0], int(v.lo[1] + k[0] - off), v.lo[2]), (v.lo[0] + v.n[0], int(v.lo[1] + k[-1] + 1 - off), v.lo[2] + v.n[2]), v.seed)
    for n in ('on', 'c', 'g', 's', 'kind'): setattr(q, n, getattr(v, n)[:, j].copy())
    q.done = True; q.clays = []; return q
def bow1():
    """나무 활: 벚나무 껍질을 감은 몸채에 붉은 줌통, 뿔로 깎은 고자"""
    b = Stave([(0, -.9), (4, .5), (9, 1.), (14, -1.1), (18.5, -4.6), (21.8, -6.9), (24.5, -6.8), (27.4, -4.4)]); v = b.v; m = b.limb([(0, 1.7), (8, 1.75), (18, 1.45), (23, 1.15), (28, 1.)], [(0, 1.6), (8, 1.35), (18, 1.25), (24, 1.15), (28, .9)]); v.clay(m, WOODY, bias=.06, blot=.14, grain=.08); v.clay(m & (b.f > .35) & (b.a > 6), HORNY, bias=.10, blot=.1); v.nudge(m & (b.f < .2) & (np.abs((b.a + 40) % 3.3 - 1.6) < .4), -1)
    v.clay(m & (b.a > 22.6), BONES[1:], bias=.06, blot=.06); v.cut((np.abs(b.a - 25.6) < .6) & (b.f < -.2)); wrap(v, (b.a < 4.8) & (np.abs(v.X) < 1.9) & (np.abs(b.f) < 1.9), HIDE)
    for h, tall in ((6.2, 2.9), (15.4, 1.6), (21.9, 1.8)): wrap(v, b.ring(h, tall, 2.15 if h < 9 else 1.8, 2. if h < 9 else 1.7), RED, 1.9, bias=.10)
    return v
def bow2():
    """무쇠 활: 쇠 비늘을 물린 몸채, 앞으로 벼린 날, 금고리, 붉은 줌통"""
    b = Stave([(0, -.7), (5, 1.1), (10, 1.5), (15, -.9), (20, -5.1), (23.6, -7.7), (26.4, -7.3), (29.4, -4.0)], seed=5); v = b.v; m = b.limb([(0, 1.9), (7, 2.1), (18, 1.7), (24, 1.35), (30, 1.1)], [(0, 1.7), (8, 1.7), (18, 1.5), (25, 1.3), (30, .9)]); v.clay(m, GUARD, bias=.14, blot=.1, gloss=.45); k = b.a % 3.; v.clay(m & (b.a > 7) & (np.abs(v.X) > .0) & (k < 2.1), IRONS, bias=.02, deep=.9, blot=.08, gloss=.7); v.nudge(m & (b.a > 7) & (k < .9), 1)
    e = np.interp(b.a, [7.5, 9.5, 12, 15, 18, 20], [1.4, 3.6, 4.4, 4.2, 3.0, 1.2]); blade = (b.a > 7.5) & (b.a < 20) & (b.f > .8) & (b.f < e) & (np.abs(v.X) < np.where(b.f < e - 1.2, 1.05, .6)); v.clay(blade, IRONS, bias=.16, blot=.06, gloss=.8); v.nudge(blade & (b.f > e - 1.2), 2); v.cut(blade & (b.f > e - .9) & ((np.abs(b.a - 11.5) < .5) & (v.Y > 0) | (np.abs(b.a - 15.5) < .6) & (v.Y < 0)))          # 앞날과 이 빠진 자리
    v.clay(b.ring(27.6, 3.4, 1.5, 1.4) & m, IRONS[2:], bias=.1, gloss=.7); wrap(v, (b.a < 4.8) & (np.abs(v.X) < 2.) & (np.abs(b.f) < 2.), GRIPS)
    for h, tall, w in ((6.2, 2.6, 2.6), (21.2, 1.6, 2.1), (25.2, 1.2, 1.8)): v.clay(b.ring(h, tall, w, w * .95), GILT[1:], bias=.02, blot=.05, gloss=.5)
    return v
def bow3():
    """저승 활: 휜 갈비뼈 둘 속으로 청록 넋이 흐르고, 줌통 위에서 해골이 과녁을 본다"""
    b = Stave([(0, -.5), (5, 1.5), (10, 2.0), (15, -.4), (20, -4.9), (24., -8.0), (27.2, -7.5), (31., -3.1)], seed=9); v = b.v; w = .25 * np.sin(b.a * .9 + 1); m = (np.abs(v.X) < np.interp(b.a, [0, 8, 18, 26, 31], [1.9, 2.2, 1.9, 1.5, .8]) + w) & (np.abs(b.f) < np.interp(b.a, [0, 8, 18, 26, 31], [1.8, 2.0, 1.8, 1.4, .7]) + w) & (b.a < b.end); v.clay(m, BONES, bias=.10, deep=.9, blot=.14, grain=.08, gloss=.12); v.nudge(m & (np.abs((b.a + b.f + 60) % 5.2 - 2.6) < .5), -1)
    for h, L in ((9.5, 4.6), (13.5, 4.9), (17.5, 4.0)): z = b.at(h); [v.clay(v.cap((0, s * h, z + .6), (0, s * (h + 1.8), z + L), 1.25, .4), BONES[1:], bias=.14) for s in (1, -1)]          # 앞으로 돋은 가시
    vein = m & (b.a > 7) & (b.a < 27) & (np.abs(b.f - .9 * np.sin(b.a * .8)) < .62); v.put(vein & (v.shell(m)), SOUL[1:], grain=.5, glow=.85); wrap(v, (b.a < 4.6) & (np.abs(v.X) < 2.1) & (np.abs(b.f) < 2.1), SHROUD)
    v.clay(b.ring(6.2, 2.8, 2.7, 2.6), BONES[:4], bias=.04); z = b.at(7.4) + 2.2; v.clay(v.ell((0, 8.2, z), (3.2, 3.1, 3.1), 2.3), BONES, bias=.14, blot=.05); v.clay(v.box(-1.9, 1.9, 4.2, 6.2, z - 1, z + 2.3), BONES[:4], bias=.10)
    for s in (1, -1): hole = v.box(s * 1.6 - 1., s * 1.6 + 1., 7.4, 9.4, z + .6, z + 4); v.cut(hole & (v.Z > z + 1.8)); v.put(v.on & hole, [0x120d16]); v.put(v.on & hole & (v.Y < 8.4) & (np.abs(v.X - s * 1.5) < .6), SOUL[2:], glow=1)
    v.nudge(v.box(-.6, .6, 4.2, 5.4, z, z + 3), -2); return v
def bowtotem():
    """먼지 대왕의 장승 활: 뿌리째 뽑힌 장승을 휘어 만들었다. 줌통 위의 얼굴이 과녁을 노려보고, 고자에는 돌이 묶였다"""
    b = Stave([(0, -.8), (6, .6), (12, 1.), (18, -1.), (23, -5.), (27, -7.6), (30, -7.4), (33., -5.)], half=38, seed=5, wide=7, deep=14); v = b.v; r = np.interp(b.a, [0, 6, 16, 26, 33], [2.1, 2.7, 2.5, 1.9, 1.2]); m = (np.hypot(v.X / 1.05, b.f) < r) & (b.a < b.end); ang = np.arctan2(v.X, b.f); v.clay(m, BARK, bias=.08, blot=.14, grain=.08); v.nudge(m & (np.abs((ang * 2.4 + .3 * np.sin(v.Y * .3) + 40) % 1.25 - .6) < .17), -1)
    z = b.at(11.5) + .8; f = v.ell((0, 11.8, z), (4.5, 7.6, 4.4), 2.5); v.clay(f, BARK, bias=.10, blot=.12, grain=.06); hat = v.ell((0, 18.4, z - .2), (5.4, 1.5, 5.2), 2.4) | v.ell((0, 19.6, z - .6), (3.7, 2.6, 3.6)); v.clay(hat & ~((v.X > 2.4) & (v.Y > 19)), [0x120e15, 0x1f1920, 0x32282f, 0x4a3c41], bias=.06)
    for s in (1, -1): v.clay(v.ell((s * 2.1, 14., z + 3.4), (1.9, 1.8, 1.3)), BARK[2:], bias=.16); v.put(v.on & v.box(s * 2. - 1., s * 2. + 1., 13., 15., z + 2.2, z + 6), AMBER, grain=.6, glow=1); v.clay(v.cap((s * .6, 15.4, z + 4.3), (s * 4., 17.2, z + 2.6), 1.1, .8), BARK[:3], bias=0)
    v.clay(v.cap((0, 14.2, z + 4.0), (0, 11.2, z + 4.9), .9, 1.4), BARK[1:], bias=.18); maw = (np.abs(v.X) < 3.6) & (np.abs(v.Y - 8.4 + .10 * v.X ** 2) < 1.7) & (v.Z > z + 1.5); v.cut(maw & (v.Z > z + 3.3)); v.put(v.on & maw, [0x140605, 0x2c0e0b]); v.put(v.on & maw & (v.Z > z + 2.2) & (np.abs(v.Y - 8.1 + .10 * v.X ** 2) < .6) & (np.abs(v.X) < 2.6), [0xe2720f, 0xffab22], grain=.6, glow=.9)
    for x, h in ((-2.5, 2.2), (-.5, 1.1), (.5, 1.1), (2.5, 2.2)): y = 9.7 - .10 * x * x; v.clay(v.cap((x, y, z + 3.6), (x, y - h, z + 4.1), .75, .3), BONES[2:], bias=.14)
    wrap(v, (b.a < 4.6) & (np.hypot(v.X, b.f) < 2.5), HEMP, 2.2); wrap(v, (np.abs(v.Y + 6.6) < 1.7) & (np.hypot(v.X, b.f) < 3.2), HEMP, 2.); wrap(v, (np.abs(v.Y - 21.6) < 1.4) & (np.hypot(v.X, b.f) < 3.1), HEMP, 2.)
    for s in (1, -1): h = 27.4; c = (0, s * h, b.at(h) + .4); rock = v.ell(c, (2.9, 3.0, 2.9), 2.8); v.clay(rock, STONY, bias=.06, blot=.2, grain=.1); v.clay(rock & (np.abs(v.Y - c[1] - .4 * v.X) < .7), HEMP, bias=.06); v.put(v.shell(rock) & (np.abs(v.X * .8 + v.Z - c[2] - .8) < .55) & (v.Y * s > h - 1), AMBER, glow=.8)
    for i in range(5): t = i * 1.3; v.clay(v.cap((0, -30, b.at(30)), (np.sin(t) * 2.8, -35.4 + i % 2, b.at(33) + np.cos(t) * 2.6), .95, .4), BARK[:4], bias=.04)
    return v
def bowsickle():
    """왕 허수아비의 낫날 활: 논을 베던 큰 낫 둘을 등지게 묶었다. 앞이 날이고, 이 빠진 자리에서 초록 불이 샌다"""
    b = Stave([(0, -1.), (6, .4), (12, .4), (18, -2.2), (24, -6.6), (28.6, -8.8), (32., -7.8), (35., -4.6)], half=40, seed=11, wide=5, deep=15); v = b.v; back = -np.interp(b.a, [0, 6, 20, 30, 35], [1.6, 1.8, 1.4, 1.0, .5]); e = np.interp(b.a, [5, 8, 13, 19, 26, 31, 35], [1.4, 4.2, 5.4, 4.9, 3.5, 2.0, .4]); blade = (b.a > 5) & (b.a < b.end) & (b.f > back) & (b.f < e) & (np.abs(v.X) < np.where(b.f < .8, 1.25, np.where(b.f < e - 1.3, .95, .55)))
    v.clay(blade, RUSTY, bias=.06, blot=.26, grain=.12, gloss=.2); v.nudge(blade & (b.f < .2), -1); v.clay(blade & (b.f > e - 1.3), IRONS[1:], bias=.14, blot=.1, gloss=.6); nick = ((np.abs(v.Y - 11.4) < .9) | (np.abs(v.Y - 20.6) < 1.1) | (np.abs(v.Y + 14.6) < 1.) | (np.abs(v.Y + 23.4) < .8)); v.cut(blade & nick & (b.f > e - 1.6)); v.put(v.on & blade & nick & (b.f > e - 2.8), LEAF, grain=.5, glow=.95); v.put(blade & v.on & (np.abs(b.f - .9) < .5) & (b.a > 8) & (b.a < 28) & ((b.a + 40) % 4.4 < 2.2), LEAF[:2], grain=.5, glow=.55)
    core = (b.a < 9.5) & (np.hypot(v.X, b.f) < np.interp(b.a, [0, 6, 9.5], [1.9, 2.3, 1.6])); v.clay(core, BARK, bias=.08, blot=.12); wrap(v, (b.a < 4.6) & (np.hypot(v.X, b.f) < 2.3), HEMP, 2.2)
    for h in (6.4, 8.6): wrap(v, (np.abs(b.a - h) < 1.) & (np.hypot(v.X / 1.1, b.f - .4) < 3.), HEMP, 1.8)
    for i in range(9): t = i * 2.2; s = 1 if i % 2 else -1; h = 7.4 + (i % 3); v.clay(v.cap((np.sin(t) * 1.4, s * h, b.at(h) + np.cos(t) * 1.4), (np.sin(t) * 4.2, s * (h - 3.4 - i % 3), b.at(h) - 1.4 + np.cos(t) * 2.6), .7, .3), [0x8a6a30, 0xb58e44, 0xdcb765], bias=.1)          # 풀어진 짚
    return v
BOWS = dict(bow1=(bow1, 6, 6), bow2=(bow2, 6, 6), bow3=(bow3, 6, 6), bowtotem=(bowtotem, 21, 7), bowsickle=(bowsickle, 8, 8))

# ---- 화살 (원점: 오늬, 촉이 +z)
SHAFT = [0x6e4a33, 0x94683f, 0xb88a56, 0xd8ae78]; QUILL = [0xa9b0be, 0xd3d9e2, 0xf4f6fb]
def shaft(L, r, head, vane, plume=QUILL, tip=IRONS, band=RED, seed=4):
    """L 대의 길이, r 굵기, head [촉의 길이, 너비, 두께], vane [깃이 시작하는 자리, 길이, 높이]"""
    R = int(max(head[1], vane[2] + r)) + 2; v = Vox((-R, -R, -1), (R, R, int(L + head[0]) + 2), seed); q = np.hypot(v.X, v.Y); m = (q < r) & (v.Z > 0) & (v.Z < L); v.clay(m, SHAFT, bias=.06, blot=.1); v.nudge(m & (np.abs((v.Z + 40) % 7 - 3.5) < .4), -1)
    t = np.clip((v.Z - L) / head[0], 0, 1); w = np.where(t < .3, t / .3, (1 - t) / .7) ** .8; h = (v.Z > L - .5) & (v.Z < L + head[0]) & (np.abs(v.X) / (head[1] * w + .55) + np.abs(v.Y) / (head[2] * w + .55) < 1); v.clay(h, tip, bias=.14, gloss=.7); v.nudge(h & (np.abs(v.X) > head[1] * w - .6), 1); v.clay((q < r + .7) & (np.abs(v.Z - L + .8) < 1.1), band, bias=.1); v.clay((q < r + .6) & ((np.abs(v.Z - vane[0]) < .8) | (np.abs(v.Z - vane[0] - vane[1]) < .8)), band, bias=.06)
    for i in range(3):
        a = 1.5708 + i * 2.0944; u, side = v.X * np.cos(a) + v.Y * np.sin(a), v.X * np.sin(a) - v.Y * np.cos(a); k = (v.Z - vane[0]) / vane[1]; top = r + vane[2] * np.clip(np.where(k < .22, .55 + k * 2, 1 - (k - .22) * .95), 0, 1); f = (k > 0) & (k < 1) & (u > r - .5) & (u < top) & (np.abs(side) < .62); v.clay(f, plume, bias=.12, deep=.7); v.nudge(f & (np.abs((v.Z + u + 40) % 2.6 - 1.3) < .35), -1)
    v.clay((q < r + .25) & (v.Z < 1.4) & (v.Z > -.5) & (np.abs(v.X) > .4), BONES[1:], bias=.08); return v
def arrow(): return shaft(30, .98, (6, 2.0, 1.1), (2.4, 8.4, 2.6))
def arrow_big():
    """육량전: 여섯 냥 무게의 쇠촉을 박은 큰 화살. 꿰뚫는 화살에 쓴다"""
    return shaft(44, 1.6, (15, 5.2, 1.7), (3.4, 13, 4.2), tip=IRONS, band=GILT[1:])
def arrow_cry():
    """우는살: 속을 비우고 구멍을 낸 뼈 촉이 바람을 먹고 운다"""
    v = shaft(30, .98, (5, 1.6, 1.1), (2.4, 8.4, 2.6)); w = Vox((-5, -5, -1), (5, 5, 40), 4)
    for n in ('on', 'c', 'g', 's'): a = getattr(w, n); b = getattr(v.finish(), n); o = 5 + v.lo[0]; a[o:o + v.n[0], o:o + v.n[1], :min(41, v.n[2])] = b[:, :, :min(41, v.n[2])]
    b = w.ell((0, 0, 28.5), (3.3, 3.3, 4.4), 2.2); w.clay(b, BONES, bias=.12, blot=.1); w.nudge(b & (np.abs(w.Z - 26) < .5), -2)
    for i in range(4): a = i * 1.5708 + .785; w.put(w.on & w.ell((np.cos(a) * 3, np.sin(a) * 3, 30.2), (1.05, 1.05, 1.3)), [0x1a1210])
    return w
# ---- 도깨비 덫 (원점: 땅 위의 한가운데. 아가리 둘은 x 축을 경첩 삼아 닫힌다)
TRAPS = [0x1c1a24, 0x2c2a38, 0x434152, 0x5f5f72, 0x85879a, 0xb6bac8]; FLAME = [0x1fa8b4, 0x46dcd2, 0xb6fff0]
def trap():
    """귀면 기와처럼 부릅뜬 도깨비 얼굴이 하늘을 보고 누웠다. 밟으면 입이 닫힌다"""
    v = Vox((-16, -3, -16), (16, 10, 16), 6); q = np.hypot(v.X, v.Z); v.clay((q < 14.4) & (q > 11.2) & (v.Y < 2.2) & (v.Y > -2), TRAPS, bias=.06, blot=.1, gloss=.5); v.nudge((q < 14.4) & (q > 13.3) & (v.Y > .6) & (v.Y < 2.2), 1); d = v.ell((0, -.6, 0), (10.6, 4.6, 10.6), 2.4) & (v.Y > -2); v.clay(d, TRAPS[:5], bias=.0, blot=.12, gloss=.3)
    for s in (1, -1):
        v.clay(v.ell((s * 4.2, 3.4, -2.6), (3.1, 1.7, 2.7)), TRAPS[1:], bias=.12, gloss=.4); v.put(v.ell((s * 4., 4.6, -2.3), (1.9, 1.3, 1.5)), FLAME[1:], grain=.5, glow=1); v.put(v.on & v.ell((s * 3.6, 5.5, -2.0), (.8, .9, .9)), [0x0c1418]); v.clay(v.cap((s * 1.4, 4.9, -4.0), (s * 7.4, 4.4, -6.6), 1.3, .9), TRAPS[:4], bias=.0); v.clay(v.line([(s * 6.4, 3.0, -7.2), (s * 8.6, 5.4, -9.4), (s * 8.2, 8.4, -10.6)], 1.7, .6), BONES, bias=.10)          # 부릅뜬 눈, 눈썹, 뿔
        v.clay(v.cap((s * 3.1, 4.0, 4.6), (s * 3.3, 6.6, 7.4), 1.15, .45), BONES[1:], bias=.14); v.clay(v.box(s * 15.2 - 1.6, s * 15.2 + 1.6, -2, 2.6, -2.2, 2.2), TRAPS[1:], bias=.1, gloss=.5)          # 어금니, 경첩
    v.clay(v.ell((0, 4.0, .8), (1.9, 1.7, 1.7)), TRAPS[1:], bias=.14, gloss=.4); maw = v.on & (np.abs(v.X) < 5.2 - .10 * (v.Z - 5) ** 2) & (np.abs(v.Z - 5.2 - .06 * v.X ** 2) < 1.9); v.cut(maw & (v.Y > 2.6)); v.put(v.on & maw & (v.Y > 1.4), FLAME[:2], grain=.6, glow=.8)
    for x in (-1.5, .5): v.clay(v.cap((x + .5, 2.6, 4.2), (x + .5, 4.4, 5.0), .8, .35), BONES[1:], bias=.14)
    return v
def trap_jaw():
    """덫의 아가리 하나: 땅에 누우면 이빨이 위를 보고, 세우면 맞은편 아가리와 맞물린다"""
    v = Vox((-17, -2, -3), (17, 8, 17), 7); q = np.hypot(v.X, v.Z); m = (np.abs(q - 13.4) < 1.5) & (np.abs(v.Y - .6) < 1.5) & (v.Z > -.6); v.clay(m, TRAPS[1:], bias=.10, blot=.08, gloss=.6); v.nudge(m & (q > 14.1), 1)
    for i in range(9): a = (i + .5) / 9 * np.pi; x, z = np.cos(a) * 13.2, np.sin(a) * 13.2; v.clay(v.cap((x, 1.6, z), (x * .97, 5.4 + (i % 2) * 1.2, z * .97), 1.5, .35), TRAPS[3:], bias=.14, gloss=.7)
    return v
# ---- 매 (원점: 몸 한가운데, 부리가 +z). 날개는 어깨가 원점이고 왼쪽(+x)으로 편 것을 뒤집어 쓴다. 해동청(흰 송골매): 흰 깃에 먹빛 점과 줄, 눈에서 흘러내린 먹줄
PLUMES = [0xaebbce, 0xcfd9e5, 0xe9eef4, 0xfcfdfe]; SLATE = [0x1d2331, 0x333d52, 0x4f5d78]; TALON = [0xa5661a, 0xe09a2a, 0xffc955]
def hawk():
    v = Vox((-9, -10, -22), (9, 10, 20), 5); b = v.ell((0, 0, 0), (4.6, 4.4, 9.2), 2.2) | v.cap((0, .6, 5), (0, 2.9, 10.), 3.7, 2.9); v.clay(b, PLUMES, bias=.06, blot=.10, grain=.04); row = np.floor((v.Z * .9 + np.abs(v.X) * .7 + 60) / 2.6); v.clay(b & (v.Y > .6) & (v.Z < 6.5) & (np.abs((v.Z * .9 + np.abs(v.X) * .7 + 60) % 2.6 - 1.3) < .62) & ((np.floor((v.X + 60) / 1.5) + row) % 2 == 0), SLATE[1:], bias=.10); v.nudge(b & (v.Y < -.6) & (np.abs((v.Z + .5 * np.abs(v.X) + 60) % 3.2 - 1.6) < .5), -1)
    t = (v.Z < -6) & (v.Z > -20.5) & (np.abs(v.X) < 1.6 + (-v.Z - 6) * .34) & (np.abs(v.Y + .4 - (-v.Z - 6) * .03) < .9); v.clay(t, PLUMES, bias=.06, blot=.06); v.clay(t & (np.abs((v.Z + 60) % 4.2 - 2.1) < .75) & (v.Z > -19), SLATE[1:], bias=.05)          # 줄무늬 꽁지
    # 머리: 납작한 정수리, 눈을 덮은 눈두덩, 크게 굽은 부리
    h = v.ell((0, 3.7, 10.6), (3.2, 2.9, 4.4), 2.3); v.clay(h, PLUMES[1:], bias=.10, blot=.06); [v.clay(v.cap((s * .9, 5.6, 8.4), (s * 1.5, 6.9, 5.0), .9, .3), SLATE, bias=.05) for s in (1, -1)]
    v.clay(v.ell((0, 3.5, 14.4), (1.5, 1.35, 1.3)), TALON, bias=.10); v.clay(v.line([(0, 3.5, 15.1), (0, 3.2, 16.9), (0, 1.5, 17.9), (0, .5, 17.5)], 1.35, .45), HORNY, bias=.16, gloss=.5)
    for s in (1, -1):
        v.clay(v.cap((s * 2.95, 3.5, 12.6), (s * 3.3, 3.2, 7.8), .85, .6) | v.cap((s * 2.9, 3.1, 12.6), (s * 2.9, .6, 11.4), .8, .5), SLATE[:2], bias=0); v.put(v.on & v.ell((s * 2.85, 3.75, 12.9), (.95, .62, 1.05)), [0xff9c1c], glow=.9); v.put(v.on & v.ell((s * 3.2, 3.75, 13.1), (.6, .5, .5)), [0x120c0c]); v.clay(v.cap((s * 1.0, 4.35, 14.5), (s * 3.15, 5.3, 10.2), .72, .62), SLATE[:2], bias=0)
        v.clay(v.ell((s * 2., -3.3, 1.6), (1.7, 2.1, 2.5)), PLUMES, bias=.06, blot=.1); v.clay(v.line([(s * 2.1, -4.6, 3.0), (s * 2.4, -5.5, 5.4)], 1.05, .9), TALON, bias=.06)          # 움켜쥐려고 앞으로 내민 발
        for k in (-1.5, 0., 1.5): v.clay(v.line([(s * 2.4, -5.5, 5.4), (s * 2.4 + k, -5.2, 7.6)], .8, .7), TALON, bias=.06); v.clay(v.line([(s * 2.4 + k, -5.2, 8.0), (s * 2.4 + k * 1.15, -6.0, 9.4), (s * 2.4 + k * 1.15, -7.4, 9.7)], .68, .3), HORNY, bias=.10)
        v.clay(v.line([(s * 2.4, -5.8, 4.8), (s * 2.4, -7.2, 4.0)], .7, .32), HORNY, bias=.10)
    v.clay(v.ell((0, 1.6, -9.6), (1.5, 1.1, 2.2)), BONES[2:], bias=.14); v.clay(v.line([(0, 1.8, -11), (.8, 2.2, -14), (.2, 2.8, -17.4)], .95, .7), RED, bias=.10); return v          # 시치미: 꽁지에 단 이름표와 붉은 술
def hawk_wing():
    v = Vox((-2, -5, -18), (34, 6, 9), 7); x = v.X; lead = np.interp(x, [0, 9, 17, 26, 32], [3.6, 6.2, 5.6, 1.6, -4.]); trail = np.interp(x, [0, 6, 14, 22, 29, 32], [-7.5, -9.6, -9.0, -10.4, -11.4, -9.]); y0 = .016 * x * (18 - x) * .35; m = (x > -1) & (x < 32) & (v.Z < lead) & (v.Z > trail) & (np.abs(v.Y - y0) < np.where(v.Z > lead - 3.4, 1.55, .8)); gap = (x > 19) & (np.abs(((v.Z * .55 + x * .52) + 60) % 3.4 - 1.7) < .42) & (v.Z < lead - 3.6 - .1 * (26 - x)); m &= ~gap
    v.clay(m, PLUMES, bias=.06, blot=.08, grain=.04); k = lead - v.Z; end = v.Z - trail; v.clay(m & ((x > 27.4 + .25 * end) | (end < 1.1 + .05 * x) & (x > 12)), SLATE, bias=.08, blot=.06); v.clay(m & (k > 3.2) & (x < 26) & (np.abs((k + 60) % 3.3 - 1.65) < .5) & (np.floor((x + .5 * k + 60) / 1.7) % 2 == 0), SLATE[1:], bias=.10); v.nudge(m & (np.abs(k - 3.0) < .5), -1); return v

ALL = {'held.' + n + t: ((lambda f=f, k=k, u=u, d=d: piece(f(), k, u, d)), U) for n, (f, u, d) in BOWS.items() for t, k in (('', 'g'), ('_u', 'u'), ('_d', 'd'))}
ALL |= {f.__name__: (f, U) for f in (arrow, arrow_big, arrow_cry, trap, trap_jaw, hawk, hawk_wing)}
FAR = {}; EASE = {n: 1 for n in ALL}; TINT = {}; SHADY = {}; HIGH = tuple(ALL)
