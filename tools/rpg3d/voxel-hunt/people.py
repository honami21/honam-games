"""주인공(도깨비불 떠돌이)과 푸른 도깨비. 크기표(sizes.png)의 도트 하나 = 0.83칸, 한 칸 = 3cm.
부위마다 관절이 원점이고 팔다리는 아래(-y)로 늘어뜨린 모습. 왼쪽을 빚고 뒤집어 오른쪽을 얻는다."""
import numpy as np
from vox import Vox, hsh, nd
NAVY = [0x1f2140, 0x2a2d52, 0x353a66, 0x424a7c]; GOLD = [0xc47e22, 0xe39a30, 0xf6b645, 0xffcc62]; SKIN = [0xe39460, 0xf8ae78, 0xffc794]; WRAP = [0xc9b09c, 0xe8d6c4, 0xfcf0e2]
HAIR = [0x12111c, 0x1b1a2b, 0x28283f, 0x383a5c]; BOOT = [0x45261f, 0x5c342a, 0x774636]; SOLE = [0x2f1a18, 0x3b2220]; BLUE = [0x3fa6f0, 0x6fd0ff]; HORN = [0xe8cfae, 0xfbeed6, 0xfffaf0]
TEAL = [0x2f6c78, 0x3f8a90, 0x53a3a2, 0x74bdb2]; HEMP = [0xb08a62, 0xcaa67a, 0xdfbf92]; ROPE = [0xb87f30, 0xd89e44, 0xf0c069]; BRISTLE = [0x17120f, 0x241c19, 0x352a26]; CLUB = [0x4f2219, 0x6d3123, 0x86412e, 0xa0563b]; PATCH = [0x23253c, 0x303450]

def mirror(v):
    m = Vox((-(v.lo[0] + v.n[0]), v.lo[1], v.lo[2]), (-v.lo[0], v.lo[1] + v.n[1], v.lo[2] + v.n[2]), v.seed); m.on = v.on[::-1].copy(); m.c = v.c[::-1].copy(); m.g = v.g[::-1].copy(); return m
def both(P, name, v): P[name + 'L'] = v; P[name + 'R'] = mirror(v)
def folds(v, m, cols, dirx=.9, step=4.2, amp=1.):
    """천의 접힌 결"""
    w = np.sin((v.Y * .55 + np.abs(v.X) * dirx + v.soft * 7) * 6.283 / step); v.tint(m & (w > .72), cols[-1:]); v.tint(m & (w < -.74), cols[:1])

def hero():
    P = {}; r = np.random.default_rng(5)
    # 골반: 저고리 자락과 바지 허리 (원점: 골반, 땅에서 21칸)
    v = Vox((-12, -8, -9), (12, 10, 10)); m = v.ell((0, 0, 0), (7.4, 5.2, 5.6), 2.6); v.put(m, NAVY); folds(v, m, NAVY)
    m = v.rod(4, 9, 7.2, 6.8, p=2.6, rz=.78); v.put(m, GOLD, grain=.2); v.tint(m & (np.abs(v.Y - 6.5) < .6), GOLD[:1]); v.put(v.ell((1.2, 6.2, 5.6), (2.4, 2.2, 1.6)), GOLD[1:]); P['hips'] = v
    # 가슴 (원점: 허리, 땅에서 29칸)
    v = Vox((-13, -3, -9), (13, 15, 10)); m = v.rod(-1.5, 8, 6.2, 7.6, p=2.5, rz=.72) | v.ell((0, 7.4, 0), (8., 4.6, 5.4), 2.5); v.put(m, NAVY); folds(v, m, NAVY, .6, 5.4)
    out = m & ~nd.binary_erosion(m); vneck = (v.Y > 8.4 + np.abs(v.X + .4) * 1.05) & (v.Z > 0) & m; v.tint(vneck, SKIN)
    band = (v.Z > 0) & out & (np.abs((v.Y - 7.6) - (v.X + .6) * 1.05) < 1.25) & (v.X > -7.5) & (v.X < 5.2); band |= (v.Z > 0) & out & (np.abs((v.Y - 7.6) + (v.X - .2) * 1.05) < 1.25) & (v.X < 1.) & (v.X > -5.2); v.tint(band, WRAP[1:], grain=.6)
    v.put(v.rod(10.5, 15, 3.4, 3.0, c=(0, .2)), SKIN[:2]); v.put(v.rod(10.4, 12.2, 5., 4.2, c=(0, -.6)) & (v.Z < 1.4), WRAP[1:]); P['chest'] = v
    # 어깨에 두른 망토 깃: 가슴과 함께 움직이고, 아래의 천은 따로 흔들린다
    v = Vox((-14, -2, -12), (14, 9, 10)); a = v.ell((0, 0, -1.6), (10.6, 4.4, 7.4), 2.3) & ~v.ell((0, -1.2, -.6), (8.6, 3.6, 5.9), 2.3) & (v.Y > -1.6 + np.maximum(0, v.Z + 1) * .8) & (v.Z < 4.8 - np.abs(v.X) * .12) & ~((np.abs(v.X) < 3.4) & (v.Z > 2)) & ~v.rod(2, 9, 4.8, 4.6, c=(0, -.2)); v.put(a, CAPE); folds(v, a, CAPE, .8, 4.6)
    h = v.ell((0, 1.4, -6.6), (5.6, 2.4, 2.6)) & ~v.ell((0, 3.2, -5), (4., 2., 2.2)); v.put(h, CAPE, up=.4); P['mantle'] = v
    # 머리 (원점: 목, 땅에서 40.5칸)
    v = Vox((-14, -2, -13), (14, 23, 13)); f = v.ell((0, 6.4, .6), (5.8, 6.4, 5.7), 2.7); v.put(f, SKIN[1:], grain=.15); v.tint(v.Y < 1.6, SKIN[:1])
    for s in (1, -1): v.put(v.line([(s * 5, 5.4, -.4), (s * 7.6, 6.2, -.9), (s * 10.6, 7.8, -1.8)], 1.9, .7), SKIN[1:]); v.tint(v.line([(s * 7, 6, .7), (s * 8.6, 6.8, .2)], .8, .6), SKIN[:1])
    hair = v.ell((0, 10.2, -1.2), (7.7, 6.5, 7.6), 2.2) | v.ell((0, 5.2, -4.4), (6.2, 4.6, 4.2)); fringe = 9.2 + 1.2 * np.sin(v.X * 1.45 + 1.) + .1 * np.abs(v.X); face = (v.Z > .6) & (np.abs(v.X) < 6.4) & (v.Y < fringe); hair &= ~face; v.put(hair, HAIR, up=.35)
    for i in range(150):                                                                 # 곱슬 덩이
        t = r.random() * 6.283; y = r.random() ** .8 * 15.5 + 1.2; k = np.sqrt(max(0, 1 - ((y - 9.4) / 8.2) ** 2)); x, z = np.sin(t) * 7.9 * k, np.cos(t) * 7.7 * k - 1.2
        if z > -.5 and y < 11: continue
        if abs(x) > 4.6 and z > -4.5 and y < 10.6: continue
        R = 1.5 + r.random() * .9; b = v.ell((x, y, z), (R, R, R)) & ~(face & (v.Z > 1)); lit = np.clip((y + 1) / 18 + (r.random() - .5) * .4, 0, .99); k = int(lit * 3); v.put(b, HAIR[k:k + 2], up=.7)
    for x, y in ((-5., 8.6), (-2.6, 8.2), (.2, 9.), (2.8, 8.2), (5.2, 8.8)): v.put(v.line([(x, y + 3.4, 5.6), (x + .4, y + 1.2, 6.6), (x - .3, y, 6.3)], 1.5, .7), HAIR[1:3], up=.5)
    for s in (1, -1):
        v.put(v.line([(s * 6.2, 9, 2.6), (s * 6.4, 6.4, 2.8), (s * 6., 4.8, 3.)], 1.1, .6), HAIR[:2])
        v.put(v.line([(s * 4.6, 14.6, 3), (s * 5.6, 17.4, 3.2), (s * 5.4, 20.6, 3.8), (s * 4.8, 22., 4.2)], 1.9, .7), HORN, up=.9)
    skinfront = v.on & ~hair; z0 = 5.9                                                    # 얼굴: 앞쪽 겉칸에 바로 그린다
    def draw(x0, x1, y0, y1, c, push=False):
        for x in np.arange(x0, x1) + .5:
            for y in np.arange(y0, y1) + .5:
                i, j = int(x - v.lo[0]), int(y - v.lo[1]); k = np.nonzero(v.on[i, j])[0]
                if len(k): k = k.max() + (1 if push else 0); v.on[i, j, k] = True; v.c[i, j, k] = [(c >> 16) & 255, (c >> 8) & 255, c & 255]
    for s in (1, -1):
        a = lambda p, q: (min(s * p, s * q), max(s * p, s * q))
        draw(*a(2, 5), 4, 7, 0xfff4e4); draw(*a(2, 4), 4, 7, 0x1b1626); draw(*a(2, 3), 5, 6, 0xf0a63a); draw(*a(2, 6), 8, 9, 0x1b1626)
    draw(-1, 1, 3, 4, 0xd07a4c, True); draw(-2, 2, 1, 2, 0x9a4a3a); draw(1, 2, 1, 2, 0xfff8ee); draw(-5, -4, 2, 4, 0xf58e68); draw(4, 5, 2, 4, 0xf58e68); P['head'] = v
    # 팔 (원점: 어깨, 팔꿈치 -7.5)
    v = Vox((-5, -11, -5), (6, 5, 5)); m = v.cap((0, 0, 0), (0, -7.6, 0), 2.9, 2.3); v.put(m, SKIN); v.put(v.ell((-.6, .8, 0), (3.4, 2.7, 3.3)), NAVY[1:])
    for x, y, z in ((2, -2, 0), (2, -3, 1), (2, -3, 0), (2, -4, -1), (2, -4, 0), (2, -5, 0), (2, -5, -1), (1, -3, 2), (1, -4, 1), (2, -2, -1), (2, -6, 0), (1, -5, -2), (1, -4, -2)):
        e = v.on & (np.abs(v.Y - y - .5) < .6) & (np.abs(v.Z - z - .5) < .6) & (v.X > 0); e &= ~np.roll(v.on, -1, 0); v.put(e, BLUE, glow=.75)
    both(P, 'arm', v)
    v = Vox((-5, -9, -5), (5, 4, 5)); m = v.cap((0, 0, 0), (0, -6.4, 0), 2.5, 2.2); v.put(m, WRAP); v.tint((v.Y + v.X * .3).astype(int) % 3 == 0, WRAP[:1]); v.tint(v.Y > .6, SKIN); both(P, 'fore', v)
    v = Vox((-4, -6, -4), (4, 2, 4)); m = v.ell((0, -1.8, 0), (1.9, 2.6, 2.3), 2.6); v.put(m, SKIN); v.put(v.ell((-1.4, -1.4, 1.6), (1., 1.4, 1.1)), SKIN[1:]); v.tint((np.abs(v.Z - .5) < .5) & (v.Y < -2.4), SKIN[:1]); both(P, 'hand', v)
    # 다리 (원점: 골반 옆, 무릎 -9.5)
    v = Vox((-8, -14, -8), (8, 5, 8)); m = v.cap((0, 0, 0), (.4, -8, .2), 4.2, 5.0); v.put(m, NAVY); folds(v, m, NAVY, .5, 5.); both(P, 'thigh', v)
    v = Vox((-8, -13, -8), (8, 5, 9)); m = v.ell((.2, -.6, 0), (4.9, 3.6, 4.9), 2.3); v.put(m, NAVY, up=.4); folds(v, m, NAVY, .7, 3.6); m = v.rod(-9, -2.6, 2.5, 3.1); v.put(m & ~v.ell((.2, -.6, 0), (4.9, 3.6, 4.9), 2.3), WRAP); v.tint((v.Y < -3.4) & ((v.Y - v.X * .3).astype(int) % 2 == 0), WRAP[:2])
    foot = (v.ell((0, -9.6, 1.2), (3.2, 2.5, 4.6), 2.6) | v.rod(-9.5, -7, 3.2, 3.1)) & (v.Y > -11.5); v.put(foot, BOOT, up=.6); v.tint(v.Y < -10.5, SOLE); both(P, 'shin', v)
    # 대검: 손잡이가 원점, 칼끝이 위(+y). 날은 앞(+z)
    v = Vox((-4, -9, -7), (4, 45, 9)); v.put(v.rod(-7, 5, 1.2, 1.25), WRAP, up=.2); v.tint((v.Y < 5) & ((v.Y + v.Z * .5).astype(int) % 3 == 0), [0x8d6f58]); v.put(v.ell((0, -7.4, 0), (1.9, 1.6, 1.9)), BOOT)
    back = lambda y: -2.6 - .02 * y; tip = 41; e = np.where(v.Y < 29, 4.6, 4.6 - (np.maximum(v.Y - 29, 0) / 12) ** 1.7 * 7.4)
    blade = (np.abs(v.X) < 1.1) & (v.Y > 7) & (v.Y < tip) & (v.Z > back(v.Y)) & (v.Z < e); v.put(blade, [0xa79dac, 0xc9c0cc, 0xe6dfe6], grain=.4); v.tint(blade & (v.Z > e - 1.2), [0xffffff, 0xf4eef6]); v.cut(blade & (v.Z > e - 1.) & (hsh(np.floor(v.Y), 3.) > .86))
    w = (np.abs(v.X) < 1.9) & (v.Y > 6) & (v.Y < 36) & (v.Z > back(v.Y) - 1.2) & (v.Z < 1.2 + .7 * np.sin(v.Y * .5) - np.maximum(0, v.Y - 30) * .5); v.put(w, [0x4a2723, 0x5e332b, 0x744237], grain=.25); v.tint(w & ((v.Z * 1.3 + np.sin(v.Y * .3)).astype(int) % 2 == 0), [0x3f211f])
    for y in (12, 18, 24, 30): v.tint(w & (np.abs(v.Y - y) + np.abs(v.Z + .6) * 1.5 < 2.1), BLUE, glow=1)
    v.put(v.box(-2.4, 2.4, 5, 8, -4.6, 5.6), NAVY[:2]); 
    for y in (9.5, 21): v.put((np.abs(v.X) < 2.6) & (np.abs(v.Y - y - v.Z * .35) < .9) & (v.Z > back(v.Y) - 2) & (v.Z < 4.9), ROPE)
    P['sword'] = v; return P

CAPE = [0x37203f, 0x4a2b50, 0x5b3660, 0x6d4470]

def goblin():
    P = {}; r = np.random.default_rng(8)
    # 골반 (원점: 땅에서 19칸)
    v = Vox((-14, -9, -12), (14, 6, 12)); m = v.ell((0, -1.5, 0), (10., 5.2, 7.8), 2.5); v.put(m, HEMP); folds(v, m, HEMP, .4, 5); m = v.rod(1.6, 4.6, 11.4, 11.6, p=2.4, rz=.86); v.put(m, ROPE); v.tint(m & ((v.Y * 1. + np.arctan2(v.X, v.Z) * 7).astype(int) % 3 == 0), ROPE[:1])
    v.put(v.ell((6.4, -.6, 8.8), (2.6, 2.6, 2.2)) | v.ell((6.4, 2., 9), (1.3, 1.6, 1.3)), [0x9a6420, 0xb97f2b, 0xd39a3e]); v.put(v.ell((0, 2, -10), (2, 1.8, 1.4)) | v.cap((-1, 1, -10.4), (-2.4, -4, -10.6), 1., .9) | v.cap((1, 1, -10.4), (2.6, -3.4, -10.6), 1., .9), ROPE); P['hips'] = v
    # 몸통 (원점: 허리, 땅에서 22칸)
    v = Vox((-17, -3, -13), (17, 22, 15)); body = v.ell((0, 5., 2.4), (11.4, 8.4, 11.2), 2.1) | v.ell((0, 13.6, -.2), (12.8, 6.6, 8.8), 2.3) | v.rod(-1, 6, 10.6, 11.2, rz=.86); v.put(body, TEAL, grain=.18, up=.25); front = v.Z > 0; skin = body & ~nd.binary_erosion(body)
    v.tint(skin & front & (np.abs(v.Y - 11.2 - .05 * v.X ** 2 * .3) < .7) & (np.abs(v.X) < 7), TEAL[:1]); v.tint(skin & front & (np.abs(v.X) < .7) & (v.Y > 11.4) & (v.Y < 17), TEAL[:1]); v.tint(skin & front & (np.abs(v.X) < 1.2) & (np.abs(v.Y - 4.) < .9), TEAL[:1]); v.tint(skin & front & (np.hypot(np.abs(v.X) - 4.4, v.Y - 14.6) < 2.2), TEAL[2:]); v.tint(skin & front & (np.hypot(v.X + 2, v.Y - 8) < 3), TEAL[2:])
    shell = nd.binary_dilation(body) & ~body & (v.Y > -.5) & (v.Y < 20) & ~((v.Z > 1) & (np.abs(v.X) < 7.6 - .12 * v.Y)) & ~((np.abs(v.X) > 9.4) & (v.Y > 9.5) & (v.Y < 18) & (np.abs(v.Z) < 5)); v.put(shell, HEMP); folds(v, shell, HEMP, .35, 7)
    b = shell & (v.Z < 0); v.tint(b & (np.abs(v.X) < (v.Y - 8) * .55) & (v.Y < 19), HEMP[:1] + [0xa07c58]); v.tint(b & (np.abs(v.X + 5) < 2.6) & (np.abs(v.Y - 5) < 2.4), [0x7a5a44, 0x6a4c3a]); v.tint(shell & (v.Z > 0) & (np.abs(np.abs(v.X) - 8 + .12 * v.Y) < .8), HEMP[-1:]); P['chest'] = v
    # 머리 (원점: 목, 땅에서 37칸, 앞으로 내민다)
    v = Vox((-13, -4, -12), (13, 22, 15)); f = v.ell((0, 6.4, 1.), (7.4, 7., 7.2), 2.7); v.put(f, TEAL, grain=.15, up=.3)
    hr = (v.ell((0, 7.4, -1.4), (8.6, 8.2, 8.2), 2.4) & ~((v.Z > 1.5) & (np.abs(v.X) < 6.3) & (v.Y < 11.6))) | (v.ell((0, 2., 3.2), (7.4, 4.4, 6.6), 2.4) & ~((v.Y > 1.6) & (np.abs(v.X) < 5.6) & (v.Z > 1))); v.put(hr, BRISTLE); sp = nd.binary_dilation(hr) & (v.rough > .72) & ~((v.Z > 2) & (np.abs(v.X) < 5.6) & (v.Y > 1.) & (v.Y < 11.4)); v.put(sp, BRISTLE)
    for s in (1, -1):
        v.put(v.ell((s * 9, 6.4, -.4), (2, 2.7, 1.4)), TEAL[1:]); v.tint(v.ell((s * 9.6, 6.4, .6), (1, 1.5, .8)), TEAL[:1])
        x = lambda a, b: (min(s * a, s * b), max(s * a, s * b)); v.put(v.box(*x(1, 6), 6, 9, 7, 9), [0xfff0b8, 0xffe89a]); v.put(v.box(*x(2, 4), 6, 8, 8, 9), 0x16131a); v.put(v.line([(s * 1., 9.6, 8.6), (s * 3.6, 10.6, 8.4), (s * 6.4, 11.8, 7.2)], 1.15, 1.), BRISTLE[:2]); v.put(v.box(*x(3, 4), 1, 4, 7, 9.6), HORN)
    v.put(v.ell((0, 5.2, 8.6), (2.7, 2., 2.4)), TEAL[2:], up=.5); v.put(v.box(-5, 5, 1, 3, 6, 8.2), [0x32161c]); v.put(v.box(-5, 5, .4, 1.2, 6, 8.6), TEAL[:2]); v.put(v.box(-5, 5, 3, 4, 6, 8.6), TEAL[1:3])
    for s in (1, -1): v.put(v.box(min(s * 3, s * 4), max(s * 3, s * 4), 1, 4, 7, 9.6), HORN)
    v.put(v.ell((.6, 16.6, -2.6), (3.4, 2.7, 3.2)), BRISTLE); v.put(v.rod(13.6, 15.2, 3.4, 3.2, c=(.4, -2.6)), ROPE); v.put(v.line([(1.4, 15, 0), (4.6, 16.6, 1.6)], .9, .7) | v.line([(-.6, 15, .4), (-3.6, 16, 2)], .9, .7), ROPE[1:]); P['head'] = v
    # 팔 (원점: 어깨, 팔꿈치 -10)
    v = Vox((-8, -15, -8), (9, 7, 8)); v.put(v.ell((.2, -.6, 0), (5.6, 5.4, 5.6), 2.2) | v.ell((.8, -5.6, .6), (4.7, 5., 5.), 2.2) | v.cap((0, -4, 0), (.4, -10, 0), 3.9, 3.5), TEAL, grain=.18, up=.45); v.tint(np.hypot(v.Y + 1, v.Z - 1.6) < 2.8, TEAL[2:]); both(P, 'arm', v)
    v = Vox((-8, -17, -8), (8, 6, 8)); v.put(v.ell((.3, -2.6, 0), (4.9, 4.6, 4.9), 2.2) | v.cap((0, 0, 0), (0, -8, 0), 3.7, 3.2), TEAL, grain=.18, up=.45); v.put(v.ell((0, -11.4, .2), (4.2, 3.9, 4.4), 2.6), TEAL[1:], up=.4); v.tint((v.Y < -11.6) & (np.abs((v.Z + 40) % 2.6 - 1.3) < .5), TEAL[:1]); both(P, 'fore', v)
    # 다리 (원점: 골반 옆, 무릎 -7.5)
    v = Vox((-9, -13, -8), (9, 5, 8)); m = v.cap((0, 0, 0), (.6, -6.6, 0), 5.6, 5.2); v.put(m, HEMP); folds(v, m, HEMP, .4, 5); L = v; both(P, 'thigh', L)
    P['thighR'].tint((P['thighR'].Y < -3) & (P['thighR'].Y > -7.4), PATCH); q = P['thighL']; q.tint((np.abs(q.X - 1) < 2.2) & (np.abs(q.Y + 4) < 2) & (q.Z > 0), [0x7a5a44, 0x6a4c3a])
    v = Vox((-8, -13, -8), (8, 5, 10)); v.put(v.ell((.4, -.6, 0), (5.4, 3.4, 5.2), 2.4), HEMP[1:]); v.put(v.rod(-9.6, -2.6, 3.4, 3.8), TEAL[1:]); sh = v.ell((.2, -9.4, 1.4), (4, 2.3, 5.8), 2.6) & (v.Y > -11.4); v.put(sh, ROPE); v.tint(sh & ((v.Z + 20).astype(int) % 2 == 0), ROPE[:2]); v.tint(sh & (v.Y > -8.6) & (v.Z > 0), TEAL[1:3]); both(P, 'shin', v)
    # 방망이: 손잡이가 원점, 굵은 끝이 아래(-y)
    v = Vox((-9, -30, -9), (9, 8, 9)); v.put(v.rod(-10, 6, 1.9, 1.7), CLUB[:2]); v.put(v.rod(-4, 3, 2.3, 2.3), ROPE); v.tint((v.Y > -4) & (v.Y < 3) & (v.Y.astype(int) % 2 == 0), ROPE[:1]); m = v.cap((0, -11, 0), (0, -22, 0), 3.2, 5.6); v.put(m, CLUB, up=.3)
    for i in range(13): t = r.random() * 6.283; y = -12 - r.random() * 13; k = 3.4 + (-y - 11) * .2; v.put(v.ell((np.sin(t) * k, y, np.cos(t) * k), (1.9, 1.9, 1.9)), CLUB[1:], up=.8)
    P['club'] = v; return P

if __name__ == '__main__':
    for n, f in (('hero', hero), ('goblin', goblin)):
        from vox import Pack; k = Pack(); print(n, {a: k.add(a, b, .03) for a, b in f().items()})
