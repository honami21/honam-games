"""1장 고갯마을의 퀘스트에 나오는 물건: 끊어진 금줄 토막, 고갯길 어귀의 금줄(끊어진 것, 다시 이은 것), 논둑 횃불, 몰이 의뢰의 징,
바람에 날아간 빨래와 빨랫줄, 짚인형, 국밥상, 당산제의 제상.
python build.py --errand → rpg3d/voxel/hunt/quest.bin (마을과 사냥터가 함께 읽는다). 놓는 자리와 움직임은 rpg3d/voxel/hunt/props.js"""
import numpy as np
from scipy.spatial import cKDTree
from craft import *
from craft import even, hsh, nd, rgb
from things import OAK, shade
from vox import Vox

ROPE = [0x4a3115, 0x7a5526, 0xa87c38, 0xd0a452, 0xeccb7c, 0xfbe6a6]; PAPER = [0xa99d84, 0xd2c7ab, 0xefe6cf, 0xfffaf0]; CUT = [0xf0d690, 0xfff0bc]

CHAR = [0x15100f, 0x241b18, 0x382a24, 0x4f3c31, 0x6a5240]; BRONZE = [0x3d220d, 0x62390f, 0x8c5616, 0xb57a24, 0xd9a23e, 0xf3cc6c, 0xffeeae]
SOIL = [0x3b2b20, 0x55402e, 0x70563d, 0x8c6d4e]; TWIG = [0x231914, 0x392a20, 0x54402f, 0x715842, 0x8f7257]

def curve(pts, step=.8):
    """점들을 지나는 매끈한 길(캣멀롬). [자리, 걸어온 길이]"""
    P = np.array(pts, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for a, b, c, d in zip(P, P[1:], P[2:], P[3:]):
        n = max(2, int(np.linalg.norm(c - b) / step)); t = (np.arange(n) / n)[:, None]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    Q = np.vstack(out + [P[-2][None]]); return Q, np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]
def cord(v, pts, r=2.6, cols=ROPE, pitch=11., n=3, snip=False, fray=False, seed=1):
    """왼쪽으로 꼰 새끼줄. 가닥 n 이 길을 따라 돌고, 사이가 패인다. snip: 끝이 칼로 벤 듯 반듯하다, fray: 끝이 풀어졌다"""
    Q, L = curve(pts); q = v.part(*[f(Q[:, i]) + s * (r + 7) for i in range(3) for f, s in ((np.min, -1), (np.max, 1))]); S = np.stack([q.X, q.Y, q.Z], -1).reshape(-1, 3); d, i = cKDTree(Q).query(S, distance_upper_bound=r + 1.5); ok = np.isfinite(d); i = np.where(ok, i, 0)
    T = np.gradient(Q, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9; N = np.cross(T, [.13, .31, .94]); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; B = np.cross(T, N); D = S - Q[i]; a = np.arctan2((D * B[i]).sum(1), (D * N[i]).sum(1)); w = np.cos(a * n + L[i] * 6.283 * n / pitch / n * 1.); past = (D * T[i]).sum(1); ok &= ~(((i == 0) & (past < -.3)) | ((i == len(Q) - 1) & (past > .3)))
    m = (ok & (d < r * (.84 + .16 * w))).reshape(q.n); up = D @ np.array([-.3, .85, .42]) / r; t = (.50 + .30 * w + .26 * up + .22 * (hsh(np.floor(L[i] / 2.3), np.floor(a * 2), seed * 1.) - .5)).reshape(q.n); shade(q, m, cols, t, grain=.10)
    end = Q[-1]; dr = T[-1]
    if snip: k = ((S - end) @ dr).reshape(q.n); shade(q, m & (k > -1.1), CUT, .3 + .6 * (d / r).reshape(q.n))
    if fray:
        g = np.random.default_rng(seed)
        for _ in range(9): b = end + (g.random(3) - .5) * r; e = b + (dr + (g.random(3) - .5) * 1.3) * (4 + 4 * g.random()); v.put(v.cap(b, e, .8, .5), cols[2:5])
    return Q, L
def strip(v, x, y, z, a=0., h=18., w=3.6, seed=1, n=3):
    """금줄에 접어 매단 흰 종이. n 번 어긋나게 접혀 번개 모양으로 내려온다. a 바라보는 쪽"""
    c, s = np.cos(a), np.sin(a); q = v.part(x - 12, x + 12, y - h - 2, y + 3, z - 12, z + 12); u = (q.X - x) * c - (q.Z - z) * s; d = (q.X - x) * s + (q.Z - z) * c; t = y - q.Y; e = h / n; k = np.floor(t / e); f = t / e - k; side = np.where(k % 2 < 1, -1, 1) * w * .52
    m = (t > -1) & (t < h) & (np.abs(u - side) < w) & (np.abs(d - 1.2 - .05 * t) < 1.12); shade(q, m, PAPER, .80 - .42 * (f < .2) * (k > 0) - .10 * (k % 2) + .10 * (q.soft - .5))
def tassel(v, x, y, z, h=13., seed=1):
    """금줄에 늘어뜨린 짚 가닥"""
    g = np.random.default_rng(seed)
    for i in range(4): dx, dz = (g.random(2) - .5) * 6; v.put(v.cap((x, y, z), (x + dx, y - h * (.75 + .35 * g.random()), z + dz), 1., .6), ROPE[2:5])
def stump(v, x, z, h, r, lean=(0, 0), seed=1, cols=OAK[:5]):
    """박아 둔 말뚝. 끝이 부러져 삐죽하다"""
    q = v.part(x - r - 9, x + r + 9, 0, h + 4, z - r - 9, z + r + 9); cx, cz = q.X - x - lean[0] * q.Y / h, q.Z - z - lean[1] * q.Y / h; a = np.arctan2(cx, cz); m = (np.hypot(cx, cz) < r * (1.06 - .10 * q.Y / h) + .35 * np.sin(a * 5 + seed)) & (q.Y < h - 4.5 * hsh(np.floor(a * 1.9), seed * 1.) * (np.hypot(cx, cz) > .6) - 1.2 * np.abs(cx)); wood(q, m, q.Y, a * 3 + 40, cols, seed * 1.); shade(q, m & (q.Y < 4), SOIL, .5 + .6 * (q.soft - .5)); return m

# ---- 끊어진 금줄
def rope_a():
    """부러진 말뚝에 걸린 금줄 토막. 한쪽 끝이 칼로 벤 듯 반듯하다"""
    v = Vox((-40, 0, -24), (40, 48, 24), 5); stump(v, -2, -2, 40, 3.8, (4, -1), 3); stump(v, 23, 1, 24, 3.2, (-3, 2), 8)
    cord(v, [(-36, 3.2, 9), (-27, 3.4, 5), (-18, 14, 2.6), (-9, 30, 2), (0, 37, 1), (7, 29, 2.4), (14, 23, 3), (21, 25, 2.4), (27, 16, 3.6), (30, 5, 6), (37, 3.2, 11)], 2.9, snip=True, seed=2); cord(v, [(-4, 32, 3.6), (-6, 33, -2), (-2, 35, -6), (4, 33, -3), (4, 31, 2.6), (-1, 30.6, 4.6)], 1.9, seed=4)
    strip(v, -13.5, 20, 3.2, .1, 17, seed=2); strip(v, 11, 23, 4, -.1, 18, seed=5); tassel(v, 2, 31, 5, 14, 3); tassel(v, 28, 14, 4, 9, 6); return v
def rope_b():
    """땅에 떨어져 반쯤 묻힌 금줄 토막"""
    v = Vox((-38, 0, -26), (38, 30, 30), 6); g = noise(v, 5., 4); mound = (v.Y < 3.6 * (1 - (v.X / 31) ** 2 - (v.Z / 21) ** 2) + g * .5); shade(v, mound, SOIL, .5 + .16 * g + .05 * v.Y); stump(v, -15, -5, 19, 3.4, (-4, -2), 12)
    cord(v, [(-35, 2.4, 9), (-27, 5, 3), (-17, 20, 0), (-9, 12, 3), (-1, 6.4, 9), (8, 6.4, 9), (13, 6.4, 1), (7, 6.4, -7), (-3, 6.8, -6), (-4, 9.6, 2), (5, 10.4, 4), (16, 7, 3), (25, 4.4, 8), (33, 3, 16)], 2.9, snip=True, seed=7)
    v.clay(v.cap((-6, 2.6, 14), (4, 2.6, 17), .1), ROPE); strip(v, -23.4, 15, 2.4, .2, 12, 3.4, seed=1, n=2)
    for x, z, a in ((9, 15.6, .2), (23, 2, -.5)): c, s = np.cos(a), np.sin(a); u, w = (v.X - x) * c - (v.Z - z) * s, (v.X - x) * s + (v.Z - z) * c; k = np.floor((w + 9) / 6); side = np.where(k % 2 < 1, -1, 1) * 1.9; y = np.maximum(4.2 * (1 - (v.X / 31) ** 2 - (v.Z / 21) ** 2), .4) + .6; m = (np.abs(w) < 9) & (np.abs(u - side) < 3.6) & (np.abs(v.Y - y - .9) < 1.12); shade(v, m, PAPER, .84 - .3 * (((w + 9) / 6) % 1 < .18), glow=.12)          # 땅에 누운 종이
    for i in range(7): a = i * .9 + .4; r = 21 + 5 * hsh(i * 1., 2.); q = 1.6 + 1.6 * hsh(i * 1., 5.); v.clay(v.ell((np.sin(a) * r, q * .5, np.cos(a) * r * .75), (q * 1.3, q, q * 1.1)) & ~v.on, STONE[2:7], blot=.1)
    return v
def noise(v, k, seed): return even(nd.gaussian_filter(np.random.default_rng(seed).random(v.n, np.float32), k))

# ---- 고갯길 어귀: 돌탑 둘에 꽂은 솟대 사이에 금줄을 건다. 돌탑은 마을 묶음에 이미 있다(가운데에서 2.57m 씩)
HALF = 103
def duck(v, x, y, s):
    """솟대 위의 오리. 옆모습이 길에서 보인다"""
    k = 1.35; q = v.part(x - 24, x + 24, y - 2, y + 26, -9, 9); f = lambda a, b, c=0.: (x + a * k, y + b * k, c * k); body = q.ell(f(0, 4.6), (9. * k, 4. * k, 4. * k)) | q.cap(f(-7, 5.4), f(-13, 8.4), 2.6 * k, 1. * k) | q.cap(f(6, 6.4), f(8.6, 12), 2.1 * k, 1.9 * k) | q.ell(f(9.6, 13), (3.1 * k, 2.6 * k, 2.5 * k)) | q.cap(f(11, 12.6), f(15.4, 11.6), 1.5 * k, .9 * k); wood(q, body, q.X + 40, q.Y + q.Z * .6 + 40, OAK[1:6], 3. + s, lo=.2, hi=.95)
def poles(v):
    for s in (-1, 1):
        x = s * HALF; q = v.part(x - 8, x + 8, 20, 136, -8, 8); b = x + 1.5 * np.sin(q.Y * .045 + s); m = (np.hypot(q.X - b, q.Z) < 3.3 - .010 * q.Y + .25 * np.sin(q.Y * .35)) & (q.Y > 22) & (q.Y < 132); wood(q, m, q.Y, np.arctan2(q.X - b, q.Z) * 3 + 60, OAK[:6], s * 2., lo=.15, hi=.95); duck(v, x + 1.5 * np.sin(132 * .045 + s), 131, s)
        for y in (111, 114, 117): c = x + 1.5 * np.sin(y * .045 + s); shade(q, (np.hypot(q.X - c, q.Z) < 4.2) & (np.hypot(q.X - c, q.Z) > 1.5) & (np.abs(q.Y - y) < 1.3), ROPE, .5 + .36 * np.sin(np.arctan2(q.X - c, q.Z) * 5 + q.Y * 2))
def line_cut():
    """끊어진 금줄. 양쪽에 남은 토막이 솟대에서 늘어져 있고, 벤 자리가 반듯하다"""
    v = Vox((-128, 20, -20), (128, 160, 20), 8); poles(v)
    cord(v, [(-HALF + 3, 114, 2), (-95, 108, 5), (-89, 92, 7), (-87, 74, 6), (-88, 58, 7)], 3.7, snip=True, seed=3); cord(v, [(HALF - 3, 114, 2), (96, 109, 5), (91, 98, 7), (90, 82, 6)], 3.7, snip=True, seed=5)
    strip(v, -88.6, 92, 9, .2, 23, 4.4, seed=3); strip(v, 91, 97, 9, -.2, 23, 4.4, seed=6); tassel(v, -87, 74, 6, 14, 4); return v
def line_tied():
    """다시 이은 금줄. 이은 마디 셋이 굵고, 흰 종이를 새로 접어 달았다"""
    v = Vox((-128, 20, -20), (128, 160, 20), 8); poles(v); y = lambda x: 97 + 17 * (abs(x) / HALF) ** 1.8; cord(v, [(x, y(x), 2.4 * np.sin(x * .05)) for x in np.linspace(-HALF + 3, HALF - 3, 15)], 4., pitch=15., seed=3)
    for x in (-52, 2, 47):          # 이은 마디
        z = 2.4 * np.sin(x * .05)
        for dx in (-3.6, 0, 3.6): q = v.part(x - 9, x + 9, 80, 125, -12, 12); shade(q, (np.hypot(q.Y - y(x + dx), q.Z - z) < 5.7) & (np.abs(q.X - x - dx) < 1.6), ROPE[1:], .5 + .4 * np.sin(np.arctan2(q.Y - y(x), q.Z - z) * 3 + dx))
        for s in (-1, 1): v.put(v.cap((x + s * 3, y(x) - 2, z + 2), (x + s * 7.5, y(x) - 11, z + 4), 1.3, .7), ROPE[2:5])
    for i, x in enumerate((-84, -64, -34, -14, 18, 34, 64, 84)): z = 2.4 * np.sin(x * .05); strip(v, x, y(x) - 2, z + 1.5, .12 * (-1) ** i, 25, 4.6, seed=i)
    for i, x in enumerate((-74, -44, -24, -6, 9, 26, 55, 74)): z = 2.4 * np.sin(x * .05); tassel(v, x, y(x) - 2, z, 17, i + 2)
    return v

# ---- 논둑 횃불: 나무 셋을 엇걸어 세우고 쇠 바구니에 솔가지를 담았다. 꺼져서 까맣다
def torch():
    v = Vox((-26, 0, -26), (26, 76, 26), 9); X, Y, Z = v.X, v.Y, v.Z; top = 50
    for i in range(3): t = i * 2.094 + .5; a, b = (np.sin(t) * 20, 0, np.cos(t) * 20), (-np.sin(t) * 5.5, top + 9, -np.cos(t) * 5.5); m = v.cap(a, b, 2.7, 2.1); wood(v, m, Y, np.arctan2(X - a[0], Z - a[2]) * 3 + 60, OAK[:5], i * 3., lo=.1, hi=.8); v.nudge(m & (Y > 40), -1)
    for y in (37, 39.6, 42.2): r = np.hypot(X, Z); w = 7.6 + .05 * (y - 37); shade(v, (r < w) & (r > 2) & (np.abs(Y - y) < 1.4), ROPE, .42 + .36 * np.sin(np.arctan2(X, Z) * 7 + Y * 1.6))
    r = np.hypot(X, Z); a = np.arctan2(X, Z); w = np.interp(Y, [top, top + 4, top + 14], [7.4, 10.6, 12.8]); cage = (r < w) & (r > w - 2.3) & (Y > top) & (Y < top + 14); bars = np.abs(((a / 6.283 * 10) % 1) - .5) > .34; rings = (np.abs(Y - top - 13) < 1.3) | (np.abs(Y - top - 6) < 1.) | (Y < top + 1.6); shade(v, cage & (bars | rings), IRON, .42 + .3 * (Y - top) / 14 + .16 * np.sin(a - 2.4) + .2 * (v.soft - .5), gloss=.35); shade(v, (r < 7.2) & (np.abs(Y - top - .8) < 1), IRON, .3 + 0 * Y)
    g = np.random.default_rng(4)
    for i in range(17): t, q = g.random() * 6.283, 7.6 * np.sqrt(g.random()); b = np.array([np.sin(t) * q, top + 2, np.cos(t) * q]); e = b + np.array([np.sin(t) * (1 + 4 * g.random()), 11 + 9 * g.random(), np.cos(t) * (1 + 4 * g.random())]); v.clay(v.cap(b, e, 1.9, 1.3), CHAR, bias=.02 + .1 * g.random(), blot=.3)
    for i in range(5): t = i * 1.3 + .4; q = 15 + 3 * hsh(i * 1., 3.); s = 2.4 + 1.6 * hsh(i * 1., 7.); v.clay(v.ell((np.sin(t) * q, s * .4, np.cos(t) * q), (s * 1.3, s, s)) & ~v.on, STONE[2:7], blot=.1)
    return v

# ---- 징
def gong():
    """들판의 것들이 몰려오면 마을에 알리던 징 틀. 굵은 통나무를 새끼로 얽어 세웠고, 가운데에 귀신 얼굴 기와를 걸었다"""
    v = Vox((-56, 0, -30), (56, 104, 30), 4); X, Y, Z = v.X, v.Y, v.Z; BARK = [0x2a1c18, 0x3d2a22, 0x523a2c, 0x6b4d38, 0x846349, 0x9f7c5c]
    for s in (-1, 1):
        a, b = (s * 42, 0, 0), (s * 35, 92, 0); m = v.cap(a, b, 5.2, 4.2) & (Y > 0); wood(v, m, Y, np.arctan2(X - s * 39, Z) * 4 + 60, BARK, s * 2., lo=.12, hi=.95); shade(v, m & (Y > 93.6), END, .3 + .5 * ((np.hypot(X - s * 35, Z) % 2.) < 1.1))
        for z in (-1, 1): c = v.cap((s * 40, 54, 0), (s * 45, 0, z * 23), 3., 3.3) & (Y > 0); wood(v, c, Y, X + Z + 90, BARK, 7. + z + s, lo=.08, hi=.8)
        for y0, x0 in ((54, 38.4), (80, 36)):          # 새끼로 얽은 자리
            for y in (-4, -1, 2, 5): q = v.part(x0 * s - 12, x0 * s + 12, y0 + y - 4, y0 + y + 5, -12, 12); r = np.hypot(q.X - s * x0, q.Z); tilt = y0 + y + .18 * (q.X - s * x0) * s; shade(q, (r < 7.1) & (np.abs(q.Y - tilt) < 1.6), ROPE, .40 + .34 * np.sin(np.arctan2(q.X - s * x0, q.Z) * 7 + q.Y * 1.4))
        rag = [(s * 47, 82, 3), (s * 50, 76, 6), (s * 49, 66, 7), (s * 52, 57, 9)]; v.clay(v.line(rag, 2.2, 1.), [0x541820, 0x7a2429, 0xa23833, 0xc4533f], bias=.02, blot=.12)          # 붉은 천
    y = 82 + .9 * np.sin(X * .09); r = np.hypot(Y - y, Z); m = (np.abs(X) < 51) & (r < 4.7 + .35 * np.sin(X * .3)); wood(v, m, X, np.arctan2(Y - y, Z) * 4 + 80, BARK, 9., lo=.15, hi=.95); shade(v, m & (np.abs(X) > 49.6), END, .3 + .5 * ((r % 2.) < 1.1)); m = (np.abs(X) < 40) & (np.hypot(Y - 13, Z) < 2.9); wood(v, m, X, np.arctan2(Y - 13, Z) * 3 + 70, BARK, 3., lo=.1, hi=.8)
    # 가운데에 건 귀신 얼굴 기와(귀면와): 뿔, 부릅뜬 눈, 들창코, 드러난 이
    F = ('..##......##..', '.###......###.', '.####.##.####.', '##############', '#xx########xx#', '#xoox####xoox#', '##xxx#..#xxx##', '######..######', '#..########..#', '#.w.wwwwww.w.#', '##w........w##', '.##wwwwwwww##.', '..##########..', '....######....'); TILE = [0x262a33, 0x3a404d, 0x525a69, 0x6e7787, 0x8f98a6]
    for j, row in enumerate(F):
        for i, c in enumerate(row):
            if c == '.' and not 4 <= j <= 10: continue
            x, y = (i - 7) * 1.5, 96 - j * 1.5; q = v.part(x - 1, x + 3, y - 1, y + 3, 2, 12); out = {'#': 8.4 + (1.2 if j in (2, 3) else 0), 'x': 7.2, 'o': 8.2, '.': 6.4, 'w': 8.2}[c]; m = (q.X > x) & (q.X < x + 1.5) & (q.Y > y) & (q.Y < y + 1.5) & (q.Z > 2) & (q.Z < out); shade(q, m, {'#': TILE, 'x': TILE[:2], 'o': [0xe8862a, 0xffc45a], '.': [0x120e12], 'w': [0xb9ae98, 0xe6dcc4]}[c], .30 + .028 * (q.Y - 74) + .18 * (q.soft - .5), glow=.6 if c == 'o' else 0, gloss=.25 if c == '#' else 0)
    for s in (-1, 1): [v.put(v.cap((s * 11 + d * 1.6, 86.6, d * 2), (s * 11 + d * .3, 76.6, d * 1.), 1.), ROPE[2:5]) for d in (-1, 1)]; q = v.part(s * 11 - 4, s * 11 + 4, 74, 92, -8, 8); shade(q, (np.hypot(q.Y - 82, q.Z) < 6.1) & (np.hypot(q.Y - 82, q.Z) > 3.4) & (np.abs(q.X - s * 11) < 1.7), ROPE, .4 + .34 * np.sin(np.arctan2(q.Y - 82, q.Z) * 6 + q.X * 1.4))
    c = [(45, 66, 5.6), (47, 40, 7)]; wood(v, v.cap(*c, 1.6, 1.8), Y, X + 70, OAK[1:6], 3.); v.clay(v.ell((47.3, 35.6, 7), (4.6, 5.8, 4.6)), [0x5a1a1a, 0x7e2622, 0xa63a2e, 0xc85842], bias=.05, blot=.1); v.put((np.hypot(X - 47.2, Z - 7) < 4.9) & (np.abs(Y - 36) < 1.1), ROPE[2:5]); v.put(v.line([(45, 66, 5.6), (43, 70, 5), (39.6, 70, 4.6)], .9), ROPE[2:5])          # 징채
    strip(v, -27, 79, 3.6, .1, 17, 3.2, seed=3); strip(v, 26, 79, 3.6, -.1, 17, 3.2, seed=9); return v
def gong_disc():
    """징. 원점은 매단 들보 자리(틀의 y=82). 두들겨 편 자국이 둘레를 돌고 가운데가 불룩하다"""
    v = Vox((-26, -56, -9), (26, 2, 9), 6); X, Y, Z = v.X, v.Y + 32, v.Z; r = np.hypot(X, Y); a = np.arctan2(X, Y); R = 22.5; z = 2.4 * np.clip(1 - (r / 9) ** 2, 0, 1) + .9 * (r > 9) * np.clip(1 - np.abs(r - 15) / 4, 0, 1)
    plate = (r < R) & (Z < z + 1.3) & (Z > z - 1.4); rim = (r < R) & (r > R - 2.4) & (Z < 1.4) & (Z > -5.4); beat = hsh(np.floor(r / 2.2), np.floor(a * np.maximum(4, np.floor(r / 2.2) * 2.2) / 2.2), 2.)
    t = .50 + .22 * (-X * .5 + Y * .75) / R + .17 * (beat - .5) + .20 * (r < 6.5) - .20 * (np.abs(r - 9.4) < .8) - .16 * (np.abs(r - 18) < .7); shade(v, plate, BRONZE, t, grain=.05, gloss=.55); shade(v, rim, BRONZE[1:], .42 + .30 * (-X * .5 + Y * .75) / R + .2 * (Z > .2), gloss=.6)
    stain = plate & (noise(v, 2.6, 8) > 1.5) & (r > 7); shade(v, stain, [0x4a4a2a, 0x5f6440, 0x748058], .5 + .5 * (v.soft - .5), gloss=.2)          # 푸른 녹
    for s in (-1, 1): v.put(v.cap((s * 11, -.6, 0), (s * 10.4, -13.6, -1.4), 1.25), ROPE[2:5])
    return v

# ---- 바람에 날아간 빨래
WHITE = [0x8f8a92, 0xb5b0b2, 0xd6d1cb, 0xeeeae0, 0xfffdf6]; INDIGO = [0x1b2547, 0x283663, 0x384b84, 0x5068a6, 0x7288c2]; MADDER = [0x541820, 0x7a2429, 0xa23833, 0xc4533f, 0xdc7a5a]; PATCH = [[0x8c2f2b, 0xb5483a], [0x2f4a86, 0x4a6cb4], [0xb98a2c, 0xe0b24a], [0x3d6e4c, 0x5f9a68], [0xcfc6b2, 0xf3ecd9], [0x6d3a6a, 0x94588e], [0xc06a34, 0xe39350]]
def garment(v, kind, x, y, z, blow=0., seed=1, flip=1):
    """널린 옷 한 벌. (x, y, z) 는 줄이 지나는 자리, blow 바람에 밀린 만큼"""
    q = v.part(x - 30, x + 30, y - 44, y + 3, z - 16, z + 20); u, t, n = (q.X - x) * flip, y - q.Y, q.Z - z; wave = 1.5 * np.sin(u * .36 + seed) * np.clip(t / 16, 0, 1) + blow * np.clip(t / 30, 0, 1) ** 1.5 * 9; thin = np.abs(n - wave) < 1.05; f = lambda m, cols, bias=.06: (q.clay(m, cols, bias=bias, blot=.10, deep=.8), q.nudge(m & (np.sin(u * .36 + seed + .9) < -.72) & (t > 3), -1))
    over = np.hypot(t, n) < 1.9          # 줄에 걸친 자리
    if kind == 'a':          # 흰 저고리: 소매가 늘어지고 깃과 고름이 쪽빛
        w = np.abs(u); slope = .62 * (w - 8); arm = (w > 7) & (w < 27 - .25 * (t - slope)) & (t > slope - .6) & (t < slope + 10.5); body = (w < 9 + .10 * t) & (t > -.6) & (t < 20 + .02 * u * u); f((body | arm) & thin, WHITE, .10); f((w < 9) & over, WHITE, .16); k = body & (np.abs(n - wave - .7) < 1.5); q.clay(k & (np.abs(np.abs(u + .4 * t - 1) - 4.6 + .30 * t) < 1.25) & (t < 13), INDIGO, bias=.05, blot=.05); q.clay((np.abs(u - 3.4 - .9 * np.sin(t * .3)) < 1.) & (np.abs(n - wave - 1.4) < 1.1) & (t > 11) & (t < 27), INDIGO, bias=.12, blot=.05); q.clay((np.abs(u + .6 + .8 * np.sin(t * .34)) < 1.) & (np.abs(n - wave - 1.4) < 1.1) & (t > 11) & (t < 23), INDIGO, bias=.12, blot=.05); q.clay(arm & thin & (w > 23.4 - .25 * (t - slope)), INDIGO, bias=.05, blot=.05)
    if kind == 'b':          # 붉은 치마: 주름이 깊고 흰 말기를 달았다
        w = 12 + .34 * np.clip(t, 0, 40); m = (np.abs(u) < w) & (t > -.6) & (t < 38 + 1.2 * np.sin(u * .5)); pleat = np.sin(u / w * 21); f(m & (np.abs(n - wave - .9 * pleat * np.clip(t / 12, .2, 1)) < 1.15), MADDER, .04); q.nudge(m & (pleat < -.45), -1); f(m & (t < 5) & (np.abs(n - wave) < 1.5), WHITE, .12); f((np.abs(u) < 12) & over, WHITE, .16)
    if kind == 'c':          # 쪽빛 바지: 가랑이가 갈라지고 발목에 대님
        m = (t > -.6) & (t < 36) & (np.abs(u) < 11.5 + .05 * t) & ~((np.abs(u) < (t - 15) * .17) & (t > 15)); f(m & thin, INDIGO, .06); f(m & (t < 4.4) & (np.abs(n - wave) < 1.5), WHITE, .08); f((np.abs(u) < 11) & over, WHITE, .14); q.clay(m & (np.abs(n - wave) < 1.6) & (np.abs(t - 32) < 1.1), WHITE, bias=.1)
    if kind == 'd':          # 조각보
        m = (np.abs(u) < 17) & (t > -.6) & (t < 33); i, j = np.floor((u + 40.5) / 5.8 + .35 * np.floor((t + 1) / 6.8) % 1), np.floor((t + 1) / 6.8); k = (hsh(i, j, 4.) * 6.999).astype(int)
        for c, cols in enumerate(PATCH): f(m & thin & (k == c), cols, .0)
        seam = (((u + 40.5) / 5.8 + .35 * np.floor((t + 1) / 6.8) % 1) % 1 < .17) | (((t + 1) / 6.8) % 1 < .15); q.clay(m & thin & (seam | (np.abs(u) > 15.9) | (t > 31.9)), WHITE, bias=.02, blot=.05); f((np.abs(u) < 17) & over, WHITE, .10)
def bramble(v, seed, tops, n=7, H=34):
    """마른 가시덤불. 가지 끝이 tops(빨래가 걸린 자리)를 지나게 뻗는다"""
    g = np.random.default_rng(seed)
    for x, y, z in tops: v.clay(v.line([(x * .25, 0, -7), (x * .6 + 2, y * .55, -9), (x, y - 1, -2.6), (x * 1.1, y + 3, .6), (x * 1.16, y + 7, 1.6)], 2., .8), TWIG, blot=.3)
    for i in range(n):
        t = i * 6.283 / n + g.random() * .6; h = H * (.45 + .5 * g.random()); r = 8 + 13 * g.random(); c = min(np.cos(t), .15) * 1.1; b = np.array([np.sin(t) * 2.5, 0, c * 2.5 - 7]); k = np.array([np.sin(t) * r * .8, h * .6, c * r * .4 - 8]); e = np.array([np.sin(t) * r * 1.5, h, c * r * .8 - 8]); v.clay(v.line([b, k, e], 1.6, .7), TWIG, blot=.3)
        for j in range(3): w = k + (e - k) * (.1 + .35 * j); d = np.array([g.random() - .5, .7 * g.random() + .1, -.5 * g.random()]) * 13; v.clay(v.cap(w, w + d, .9, .55), TWIG[1:], blot=.3)
def snag(kind):
    """덤불에 걸린 빨래"""
    i = 'abcd'.index(kind); v = Vox((-34, 0, -28), (34, 60, 30), 11 + i); y = (37, 45, 43, 41)[i]; bramble(v, 21 + i, [(-7, y, 0), (7, y - .4, 0)], 9, 32); garment(v, kind, 0, y, 0, .55, 3 + i); return v
def washline():
    """빨랫줄: 바지랑대 둘에 삼줄. 널린 것은 hung_a~d 를 같은 자리에 겹쳐 그린다"""
    v = Vox((-92, 0, -22), (92, 92, 22), 7)
    for s in (-1, 1):
        x = s * 80; m = v.cap((x + s * 3, 0, 0), (x, 80, 0), 2.7, 2.); wood(v, m, v.Y, v.X + v.Z + 200, OAK[:5], s * 2., lo=.12, hi=.85)
        for d in (-1, 1): wood(v, v.cap((x, 78, 0), (x + d * 5, 88, 0), 1.7, 1.2), v.Y, v.X + 200, OAK[1:6], s * 3.)
        wood(v, v.cap((x + s * 9, 0, -14), (x + s * .5, 56, -1), 1.9, 1.5), v.Y, v.X + 200, OAK[:5], s * 5., lo=.1, hi=.8); rockfoot(v, x + s * 3, 0, 6.5, 4)
    cord(v, [(x, LINE(x), 0) for x in np.linspace(-81, 81, 11)], 1.15, [0x6b5a42, 0x94805e, 0xbba880, 0xdccba2], 5., 2); return v
def LINE(x): return 72 + 10 * (abs(x) / 80) ** 2
HANG = dict(a=-54, b=-12, c=24, d=59)
def hung(kind): i = 'abcd'.index(kind); v = Vox((-92, 20, -22), (92, 92, 22), 15 + i); garment(v, kind, HANG[kind], LINE(HANG[kind]) + .4, 0, (.10, .22, .14, .26)[i], 2 + i * 1.7); return v

# ---- 짚인형, 국밥상, 제상
def toy():
    """달래의 짚인형: 붉은 댕기를 땋고 색동 띠를 둘렀다"""
    v = Vox((-15, 0, -9), (15, 33, 10), 5); S = ROPE[1:]; X, Y, Z = v.X, v.Y, v.Z; r = np.hypot(X, Z * 1.15); a = np.arctan2(X, Z); straw = .42 + .5 * (hsh(np.floor(a * 7), 3.) - .5) + .03 * (X * -.6 + Z * .5)
    hem = 1.5 + 2.2 * hsh(np.floor(a * 6), 8.); shade(v, (r < np.interp(Y, [0, 12, 15], [9.4, 4.2, 3.8])) & (Y > hem) & (Y < 15), S, straw + .012 * (Y - 6)); arm = (np.hypot(Y - 17.4 - .02 * X * X * .5, Z) < 2.3 - .03 * np.abs(X)) & (np.abs(X) < 11.5 + 1.5 * hsh(np.floor(Y), np.floor(Z))); shade(v, arm, S, .46 + .5 * (hsh(np.floor(Y), np.floor(Z), 5.) - .5) + .05 * (Y - 17)); shade(v, (r < 4.2) & (Y > 13) & (Y < 20), S, straw)
    head = v.ell((0, 24.6, 0), (5.6, 5.8, 5.2)); shade(v, head, S, .50 + .32 * (hsh(np.floor(a * 7), 9.) - .5) + .035 * (Y - 24) - .03 * X); shade(v, (r < 4.4) & (np.abs(Y - 19.3) < 1.1), ROPE[:3], .6 + .4 * np.sin(a * 6)); [shade(v, (np.abs(np.abs(X) - 9.4) < .9) & (np.hypot(Y - 18.4, Z) < 2.7), [0xb02a2a, 0xd8483c], .6 + 0 * X) for _ in (0,)]
    for y, c in ((13.6, [0xb02a2a, 0xd8483c]), (12.1, [0xcf9a34, 0xf0c85a]), (10.6, [0x2f5cb8, 0x4a82dc])): shade(v, (r < np.interp(Y, [0, 12, 15], [9.4, 4.2, 3.8]) + 1.) & (np.abs(Y - y) < .9) & (Y > 9.6), c, .5 + .05 * (Z - X))
    for s in (-1, 1): v.front(s * 2.2, 24.5, 0x24160f); v.front(s * 2.2, 25.5, 0x24160f); v.front(s * 3.4, 22.5, 0xc86a4a)
    [v.front(x, 22.5, 0x7a2a1c) for x in (-.5, .5)]; RB = [0x8a1f22, 0xb02a2a, 0xd8483c, 0xf07058]; v.clay(v.line([(0, 30, -1), (5.4, 27.4, -2.6), (7.2, 21, -3.4), (6.4, 14, -3)], 1.7, 1.1), RB, bias=.05, blot=.05); v.clay(v.ell((6.4, 12.8, -3), (2.4, 1.9, 1.4)), RB, bias=.12, blot=.05); v.clay(v.ell((0, 30.2, -.6), (2.6, 1.3, 1.6)), RB, bias=.12, blot=.05); return v
def dish(v, x, y, z, r, h, cols, fill): q = v.part(x - r - 2, x + r + 2, y - 1, y + h + 3, z - r - 2, z + r + 2); d = np.hypot(q.X - x, q.Z - z); w = r * (.58 + .42 * np.clip((q.Y - y) / h, 0, 1) ** .6); shade(q, (d < w) & (q.Y > y) & (q.Y < y + h), cols, .46 - .05 * (q.X - x) + .03 * (q.Z - z) + .2 * (q.Y > y + h - 1.1), gloss=.4); shade(q, (d < r - 1.3) & (q.Y > y + h - 1.6) & (q.Y < y + h + .2), fill, .3 + .6 * q.soft)
def soup():
    """소반에 차린 국밥: 뚝배기에서 김이 오른다(김은 props.js)"""
    v = Vox((-20, 0, -20), (20, 26, 20), 3); X, Y, Z = v.X, v.Y, v.Z; oct_ = np.maximum(np.maximum(np.abs(X), np.abs(Z)), (np.abs(X) + np.abs(Z)) * .7071); top = (oct_ < 17) & (Y > 11) & (Y < 13); wood(v, top, X, Z + 60, [0x3a1c16, 0x5a2a1c, 0x7a3c26, 0x985234], 2., lo=.3, hi=.95); shade(v, (oct_ < 17) & (oct_ > 15.4) & (Y > 11) & (Y < 14.6), [0x3a1c16, 0x5a2a1c, 0x7a3c26, 0x985234], .55 + .1 * v.soft)
    for sx in (-1, 1):
        for sz in (-1, 1): wood(v, v.line([(sx * 10.5, 11.4, sz * 10.5), (sx * 12.5, 6, sz * 12.5), (sx * 9.5, .6, sz * 9.5)], 1.9, 1.5), Y, X + 60, [0x3a1c16, 0x5a2a1c, 0x7a3c26], sx * 2. + sz)
    dish(v, -3.5, 13, -1, 7.4, 6.4, [0x2a1d1b, 0x43302b, 0x5f453b, 0x7e5f50], [0xb05a24, 0xd07c38, 0xe8a45c, 0x7c9a4a]); dish(v, 9, 13, -6, 3.9, 3., WHITE, [0xa83222, 0xd0523a, 0xe88060]); dish(v, 9.4, 13, 4, 3.6, 3., WHITE, [0x3f5f34, 0x5f8a48]); v.put(v.cap((-8, 13.9, 10.4), (6, 13.9, 11.2), .8), BRASS[2:]); v.put(v.ell((-9.4, 14, 10.3), (2.6, .9, 1.9)), BRASS[2:]); return v
def altar():
    """당산제의 제상: 흰 상보를 덮고 시루떡, 과일, 북어, 술을 올렸다. 촛불 둘"""
    v = Vox((-50, 0, -22), (50, 62, 24), 9); X, Y, Z = v.X, v.Y, v.Z; top = 26
    for sx in (-1, 1):
        for sz in (-1, 1): pillar(v, sx * 41, sz * 13, 0, top, 2.8, TIMBER, sx + sz * 2., sq=True)
    beam(v, -46, 46, top - 3, top, -17, 17, TIMBER, 3.); hem = top - 13 + 1.6 * np.sin(X * .22) + 1.1 * np.sin(Z * .4 + X * .1); drape = (((np.abs(X) < 47.4) & (np.abs(Z) < 18.4)) & ~((np.abs(X) < 46) & (np.abs(Z) < 17)) & (Y > hem) & (Y < top + 1.2)) | ((np.abs(X) < 47.4) & (np.abs(Z) < 18.4) & (Y > top) & (Y < top + 1.2)); v.clay(drape, WHITE, bias=.08, blot=.08); v.nudge(drape & (Y < top) & (np.sin(np.where(np.abs(Z) > 17, X, Z) * .55) < -.7), -1); v.clay(drape & (Y < hem + 2.2), MADDER, bias=.05)
    y = top + 1.2
    def tower(x, z, r, h, cols, leafy=None):          # 굽이 높은 접시에 쌓아 올린 과일
        v.clay(v.rod(y, y + 4, 2.2, 3.4, c=(x, z)) | v.rod(y + 4, y + 5.4, r * 1.25, r * 1.35, c=(x, z)), BRASS, bias=.05, gloss=.5, blot=.05); k = 0
        for j, (n, q) in enumerate(((6, r * .78), (4, r * .5), (1, 0))):
            for i in range(n): a = i * 6.283 / max(n, 1) + j * .5; c = (x + np.sin(a) * q, y + 7.4 + j * h, z + np.cos(a) * q); v.clay(v.ell(c, (2.9, 2.7, 2.9)), cols, bias=.08 * ((k % 3) - 1), blot=.05, gloss=.35); v.put(v.ell((c[0], c[1] + 2.4, c[2]), (.9, .8, .9)), leafy or [0x4a3a1e]); k += 1
    tower(-36, 2, 5.6, 4.2, [0x7c1a1c, 0xa82a24, 0xcc4432, 0xe87254]); tower(36, 2, 5.6, 4.2, [0xa8701e, 0xcf9a34, 0xe8bf58, 0xf8e096]); tower(-20, 6, 5.2, 4.2, [0x8a3410, 0xb04e14, 0xd66e1e, 0xf09440], [0x5a6a26])
    for k in range(3): q = (np.abs(X - 1) < 12.4) & (np.abs(Z + 2) < 8.6) & (Y > y + 3 + k * 5) & (Y < y + 8 + k * 5); shade(v, q, [0xd9cbb0, 0xf2e8d4, 0xfffaf0], .5 + .5 * (v.soft - .5)); shade(v, q & (Y > y + 6.4 + k * 5), [0x5a2420, 0x7c3630, 0x984a40], .5 + .9 * (v.rough - .5))          # 시루떡
    v.clay((np.abs(X - 1) < 14) & (np.abs(Z + 2) < 10) & (Y > y) & (Y < y + 3), BRASS, bias=.02, blot=.05, gloss=.4); fish = v.cap((15, y + 2.2, 7), (29, y + 2.6, 9), 2.3, 1.2) | v.cap((29, y + 2.6, 9), (33, y + 2.6, 9.6), 1., 2.4, flat=.7); v.clay(fish, [0x6a5238, 0x8f7350, 0xb39a70, 0xd6c196], blot=.25); v.clay(v.lathe([(y, 3.6, 3.6), (y + 2, 5.2, 5.2), (y + 7, 5., 5.), (y + 11, 2., 2.), (y + 15, 1.9, 1.9), (y + 17, 3., 3.)], c=(22, -6)), [0x7f95ad, 0xa9bdd0, 0xd2e0ea, 0xf4fafc], bias=.05, blot=.04, gloss=.6); [dish(v, x, y, 12, 2.7, 2.6, BRASS[1:], [0xe8e2c8, 0xfaf6e6]) for x in (-4, 2, 8)]
    for s in (-1, 1): x = s * 27; v.clay(v.rod(y, y + 2, 4., 3.6, c=(x, -9)) | v.rod(y + 2, y + 12, 1.3, 1.3, c=(x, -9)) | v.rod(y + 12, y + 13.4, 3.2, 3.4, c=(x, -9)), BRASS, bias=.05, blot=.05, gloss=.5); v.clay(v.rod(y + 13.4, y + 23, 1.9, 1.8, c=(x, -9)), [0xa82a24, 0xcc4432, 0xe87254], bias=.1); v.put(v.ell((x, y + 25, -9), (1.1, 2.3, 1.1)), [0xffc040, 0xfff0b0], glow=1)
    return v

# ---- 머리 위의 표시: 맡길 일이 있으면 느낌표, 다 마쳤으면 물음표. 금빛 쇠붙이에 짙은 테를 둘렀고, 밤에도 보이게 조금 빛난다
MARK = [0x8a4a10, 0xc27a1a, 0xeaa42a, 0xffcb4e, 0xffe894, 0xfffbe0]
def sign(rows):
    """글자 그림 한 칸을 3칸으로 키워 빚는다"""
    k = 3; w, h = len(rows[0]) * k, len(rows) * k; v = Vox((-w / 2 - 4, -4, -7), (w / 2 + 4, h + 4, 7), 7); X, Y, Z = v.X, v.Y, v.Z; on = np.zeros(v.n, bool)
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch == 'o': on |= (np.abs(X + w / 2 - (i + .5) * k) < k / 2 + .01) & (np.abs(Y - h + (j + .5) * k) < k / 2 + .01)
    wide = nd.distance_transform_edt(on); body = on & (np.abs(Z) < 2.1 + np.minimum(wide, 2.2) * .55); rim = nd.binary_dilation(on, iterations=2) & (np.abs(Z) < 1.6); shade(v, rim, [0x2a160c, 0x472410, 0x5f3414], .5 + .04 * Y / h); shade(v, body, MARK, .34 + .42 * Y / h - .03 * X + .10 * (wide > 1.4), gloss=.6, glow=.34); return v
SIGN1 = ('.oo.', 'oooo', 'oooo', 'oooo', '.oo.', '.oo.', '....', '.oo.', '.oo.'); SIGN2 = ('.oooo.', 'oooooo', 'oo..oo', '...ooo', '..ooo.', '..oo..', '......', '..oo..', '..oo..')
def sign_new(): return sign(SIGN1)
def sign_end(): return sign(SIGN2)

def seal(f):
    """종이와 새끼 사이에 갇힌 빈 칸은 채워지면서 까맣게 비친다. 가장 가까운 칸의 빛깔을 입힌다"""
    def make():
        v = f(); v.finish(); gap = nd.binary_fill_holes(v.on) & ~v.on
        if gap.any(): i = tuple(nd.distance_transform_edt(~v.on, return_distances=False, return_indices=True)[:, gap]); v.c[gap] = v.c[i]; v.on |= gap
        return v
    return make
ALL = dict(rope_a=(rope_a, .025), rope_b=(rope_b, .025), line_cut=(line_cut, .025), line_tied=(line_tied, .025), torch=(torch, .025), gong=(gong, .025), gong_disc=(gong_disc, .025), washline=(washline, .025), toy=(toy, .025), soup=(soup, .025), altar=(altar, .025), sign_new=(sign_new, .025), sign_end=(sign_end, .025),
           **{f'wash_{k}': ((lambda k=k: snag(k)), .025) for k in 'abcd'}, **{f'hung_{k}': ((lambda k=k: hung(k)), .025) for k in 'abcd'})
ALL = {k: (seal(f), u) for k, (f, u) in ALL.items()}; HIGH = {'sign_new', 'sign_end', 'gong_disc', 'line_cut', 'line_tied', *(f'hung_{k}' for k in 'abcd')}; TINT = {}; SHADY = {}; EASE = dict(sign_new=0, sign_end=0, rope_a=1, rope_b=1, torch=1, gong=0, gong_disc=1, line_cut=1, line_tied=1, toy=1, soup=1, altar=1, washline=1, **{f'wash_{k}': 1 for k in 'abcd'}, **{f'hung_{k}': 1 for k in 'abcd'}); FAR = {}
