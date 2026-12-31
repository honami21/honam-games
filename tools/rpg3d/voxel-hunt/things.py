"""마을과 들판의 물건. 키는 크기표를 따른다(도트 하나 = 2.5cm). 한 칸: 공들인 물건 5cm, 집과 나무 8cm, 풀 4cm"""
import numpy as np
from vox import Vox, hsh, nd
from people import ROPE, HORN, BLUE, folds
OAK = [0x59332a, 0x7a4833, 0x99603f, 0xba7c4f]; BEAM = [0x33201f, 0x472b27, 0x5a372e]; MUD = [0xb8742e, 0xcb8436, 0xd99440, 0xe6a850]; THATCH = [0xa8691f, 0xc98529, 0xe39f37, 0xf5b94c, 0xffcf6a]
SLATE = [0x55576f, 0x696a80, 0x7f7c8d, 0x97909c, 0xaea6ae]; MOSS = [0x6b6a2c, 0x85823a, 0x9c9646]; ROCK = [0x2f3557, 0x414a73, 0x58608a]; ROCKTOP = [0x716f8c, 0x8a86a0, 0xa19bb0]; JAR = [0x3d2020, 0x5a2f29, 0x764034, 0x935640, 0xb5714f]; LID = [0xb97a45, 0xd0935a, 0xe0a96c]; LEAF = [[0x8c2226, 0xa92c2b, 0xc43c30], [0xb03029, 0xd04a32, 0xe8623c], [0xc4402e, 0xe45f3a, 0xf98a50]]
PINE = [0x24382e, 0x32503a, 0x466641, 0x64804a, 0x8c9a54]; BARK = [0x4a2a28, 0x673c31, 0x855140, 0xa56c50]; ASH = [0x4a4348, 0x665c5e, 0x857872]; STRAW = [0xb87a2a, 0xd89a3c, 0xf0ba56, 0xffd27a]; PAPER = [0xf6dcae, 0xffecc6]

def stones(v, m, size, seed=0, cols=SLATE, gap=.62, flat=1.5, moss=.06):
    """돌을 쌓은 겉: 돌마다 한 색, 사이는 어둡고 한 칸 들어간다"""
    r = np.random.default_rng(seed); lo, hi = v.lo, v.lo + np.array(v.n); n = int(np.prod(np.array(v.n) / np.array([size * flat, size, size * flat])) * 1.3) + 4; p = lo + r.random((n, 3)) * (hi - lo); q = np.stack([v.X[m], v.Y[m] * flat, v.Z[m]], -1); p[:, 1] *= flat
    d = np.full((len(q), 2), 1e9); own = np.zeros(len(q), int)
    for i, c in enumerate(p): e = np.sqrt(((q - c) ** 2).sum(1)); a = e < d[:, 0]; d[:, 1] = np.where(a, d[:, 0], np.minimum(d[:, 1], e)); d[a, 0] = e[a]; own[a] = i
    tone = r.random(n)[own] * .7 + .25 * v.rough[m]; C = np.array([[(c >> 16) & 255, (c >> 8) & 255, c & 255] for c in cols], float); col = C[np.clip((tone * len(C)).astype(int), 0, len(C) - 1)]; crack = d[:, 1] - d[:, 0] < gap; col[crack] = [52, 47, 62]; v.on |= m; v.c[m] = col; v.g[m] = 0
    skin = m & ~nd.binary_erosion(v.on, border_value=0); full = np.zeros(v.n, bool); full[m] = crack; v.on &= ~(full & skin); top = v.on & ~np.roll(v.on, -1, 1); g = nd.gaussian_filter(np.random.default_rng(seed + 9).random(v.n), 2.4); v.tint(top & (g > np.quantile(g, 1 - moss)), MOSS); return v
def flame(v, c, h, r):
    a = v.rod(c[1], c[1] + h * .35, r * .7, r, c=(c[0], c[2])) | v.rod(c[1] + h * .35, c[1] + h, r, .3, c=(c[0], c[2])); v.put(a, [0x1f6fe8, 0x3a98ff], glow=1); v.tint(v.rod(c[1], c[1] + h * .6, r * .62, .4, c=(c[0], c[2])), [0xc8f2ff], glow=1)

def pot(v, x, z, y, h, r, lid=True):
    t = np.clip((v.Y - y) / h, 0, 1); k = r * (.62 + .9 * t - .02 - 1.02 * np.maximum(0, t - .42) ** 1.5 * 1.5); m = (v.Y > y) & (v.Y < y + h) & (np.hypot(v.X - x, v.Z - z) < k); v.put(m, JAR[1:4], up=.55); v.tint(m & (np.abs(t - .62) < .035), JAR[1:2]); v.tint(m & (np.abs(t - .55) < .03), JAR[3:]); rim = v.rod(y + h, y + h + 1.2, r * .62, r * .66, c=(x, z)); v.put(rim, JAR[1:3])
    if lid: v.put(v.rod(y + h + .5, y + h + 2.2, r * .78, r * .74, c=(x, z)), LID, up=.5)
    else: v.put(v.rod(y + h + .2, y + h + 1.3, r * .42, r * .42, c=(x, z)), [0x1a0f14])

def roof(v, W, D, y0, H, over=4):
    X, Z = np.abs(v.X), np.abs(v.Z); q = np.maximum((X / W) ** 2.9, (Z / D) ** 1.75); top = y0 + H * (1 - q); lay = ((top - y0) / 8.5) % 1; top = top + lay * 1.1 - .3; hem = 1.6 * hsh(np.floor(v.X / 1.), np.floor(v.Z / 1.), 4); m = (v.Y < top) & (v.Y > top - 6.5) & (X < W) & (Z < D) & (v.Y > y0 - 3.2 + hem)
    v.put(m, THATCH); side = (X / W) ** 2.9 > (Z / D) ** 1.75; a = np.where(side, v.Z, v.X); streak = hsh(np.floor(a), np.floor(v.Y / 5 + hsh(np.floor(a), 7) * 3)); i = np.clip(((streak * .62 + lay * .5) * 4.4), 0, 4).astype(int); C = np.array([[(c >> 16) & 255, (c >> 8) & 255, c & 255] for c in THATCH], float); v.c[m] = C[i][m]
    skin = m & ~np.roll(m, -1, 1); rise = nd.binary_dilation(skin, iterations=1) & (v.Y >= top - .2); lines = np.abs((np.where(side, v.Z, v.X * (1.0 + .1 * (v.Y - y0) / H)) + 600) % 13 - 6.5) < .8
    for f in (.93, .52): lines |= (np.abs(top - y0 - H * f) < 1.1)
    v.put(nd.binary_dilation(m & lines & ~nd.binary_erosion(m), iterations=1) & lines & (v.Y > y0 - 1), [0xd69234, 0xeeb04a, 0xffcd72]); return m

def house():
    v = Vox((-50, 0, -36), (50, 62, 36), 4); W, D = 40, 24; stones(v, v.box(-W, W, 0, 5, -D, D) & ~v.box(-W + 4, W - 4, 0, 5, -D + 4, D - 4), 5, 1); v.put(v.box(-W + 1, W - 1, 4, 32, -D + 1, D - 1), MUD, grain=.12)
    for x in (-W, -27, -12.5, 9.5, 24, W - 3):
        for z in (-D, D - 3): v.put(v.box(x, x + 3, 4, 32, z, z + 3), BEAM)
    for z in (-9, 6): v.put(v.box(-W, -W + 3, 4, 32, z, z + 3) | v.box(W - 3, W, 4, 32, z, z + 3), BEAM)
    v.put((v.box(-W - 2, W + 2, 29, 32, -D - 1, D + 1)) & ~v.box(-W + 3, W - 3, 0, 40, -D + 3, D - 3), BEAM)
    for x in range(-38, 40, 12): v.put(v.box(x, x + 3, 28, 31, D, D + 4), OAK)
    def paper(x0, x1, y0, y1, z, door=0):
        v.put(v.box(x0 - 1, x1 + 1, y0 - 1, y1 + 1, z, z + 1), OAK[:2]); w = v.box(x0, x1, y0, y1, z, z + 1); bar = (np.floor(v.X - x0) % 3 == 2) | (np.floor(v.Y - y0) % 5 == 4); v.put(w & bar, OAK[1:3]); v.put(w & ~bar, PAPER, glow=.45); v.cut(v.box(x0, x1, y0, y1, z + 1, z + 2) & False)
    paper(-24, -13, 14, 25, D - 1); paper(13, 24, 14, 25, D - 1); v.put(v.box(-9.5, 9.5, 1, 29, D - 2, D), OAK[:2]); paper(-8, -1, 9, 27, D - 1); paper(1, 8, 9, 27, D - 1); v.put(v.box(-8, -1, 2, 7, D, D + 1) | v.box(1, 8, 2, 7, D, D + 1), OAK[1:3]); v.put(v.box(-10, 10, 0, 2, D, D + 4), SLATE[1:4])
    for i in range(4): v.put(v.ell((-34, 24 - i * 3, D + 1.6), (1.5, 1.4, 1.5)), [0xb5622a, 0xd07b38])
    for i in (-1, 1): v.put(v.cap((-30 + i, 27, D + 1.4), (-30 + i * 1.9, 20, D + 1.6), 1., 1.3), STRAW[1:])
    fill = v.box(-W + 1, W - 1, 30, 58, -D + 1, D - 1); roof(v, 48, 33, 31, 26); q = np.maximum((np.abs(v.X) / 48) ** 2.9, (np.abs(v.Z) / 33) ** 1.75); v.put(fill & (v.Y < 31 + 26 * (1 - q) - 5) & ~v.on, BEAM[:1]); return v
def shed():
    v = Vox((-28, 0, -20), (28, 46, 20), 6)
    for x in (-21, 18):
        for z in (-14, 11): v.put(v.box(x, x + 3, 0, 27, z, z + 3), OAK); v.put(v.box(x - .5, x + 3.5, 19, 22, z - .5, z + 3.5), ROPE)
    b = v.box(-19, 19, 1, 26, -14, -12); v.put(b, BEAM); v.tint(b & ((np.floor(v.X / 3) + np.floor(v.Y / 2)) % 2 == 0), OAK[:2]); v.put(v.box(-22, 22, 24, 27, 11, 14) | v.box(-22, 22, 24, 27, -14, -11), OAK[:3]); v.put(v.box(-21, -18, 24, 27, -14, 14) | v.box(18, 21, 24, 27, -14, 14), OAK[:3])
    for x, z, h in ((-13, -7, 17), (-2, -8, 18), (9, -7, 17), (-9, 5, 13), (2, 6, 14)):
        t = np.clip(v.Y / h, 0, 1); k = 4.6 - 9 * t * (1 - t) + (t > .5) * (t - .5) * 5; m = (v.Y < h - 2 * hsh(np.floor(v.X), np.floor(v.Z))) & (np.hypot(v.X - x, v.Z - z) < k); v.put(m, STRAW, grain=.7); v.put(v.rod(h * .46, h * .46 + 2, 4.1, 4.1, c=(x, z)), ROPE)
    v.put(v.cap((13, 0, 8), (15, 19, 3), .9) | v.cap((18, 0, 8), (16, 19, 3), .9) | v.box(13, 18, 6, 7, 5, 7) | v.box(14, 18, 11, 12, 4, 6), OAK[1:]); roof(v, 26, 18, 27, 16); return v

def wall(n, seed):
    v = Vox((-n, 0, -6), (n, 20, 6), seed); stones(v, v.box(-n, n, 0, 16, -4.4, 4.4), 5.4, seed); stones(v, v.box(-n, n, 16, 19, -5.4, 5.4), 5., seed + 3, SLATE[2:], flat=2.2, moss=.14); return v
def post():
    v = Vox((-9, 0, -9), (9, 62, 9), 3); stones(v, v.box(-8, 8, 0, 38, -8, 8), 5.6, 5); pot(v, 0, 0, 38, 11, 5.4, lid=False); return v
def fire():
    v = Vox((-5, 0, -5), (5, 15, 5)); flame(v, (0, 0, 0), 13, 3.1); return v
def pagoda():
    v = Vox((-17, 0, -15), (17, 29, 15), 7); stones(v, (np.abs(v.X) ** 2.6 + np.abs(v.Z * 1.1) ** 2.6) ** (1 / 2.6) < 15.6 - v.Y * .42, 6.4, 11, moss=.12); v.cut(v.Y > 27); return v
def jars():
    v = Vox((-28, 0, -13), (28, 34, 13), 2); stones(v, v.box(-27, 27, 0, 6, -12, 12), 5, 8, moss=.12)
    for x, z, h, r, l in ((-17, -4, 19, 8.6, 1), (0, -5, 16, 6.6, 0), (15, -4, 17, 7.6, 1), (-15, 6, 9, 4.6, 1), (-4, 5, 12, 5.8, 1), (8, 6, 9, 4.6, 0), (19, 5, 11, 5.6, 1)): pot(v, x, z, 6, h, r, bool(l))
    return v
def jar(h, r, lid, seed): v = Vox((-11, 0, -11), (11, h + 4, 11), seed); pot(v, 0, 0, 0, h, r, lid); return v

def jangseung(angry):
    H = 53 if angry else 47; v = Vox((-15, 0, -12), (15, H + 2, 13), 5 if angry else 9); R = 7.4; m = v.rod(0, H - (6 if angry else 0), R + .6, R); v.put(m, OAK, grain=.2); a = np.arctan2(v.X, v.Z); v.tint(m & (hsh(np.floor(a * 4.6), 2.) > .7) & (hsh(np.floor(a * 4.6), np.floor(v.Y / 9)) > .3), OAK[:2]); v.tint(m & (hsh(np.floor(a * 5.2), 8.) > .84), OAK[-1:])
    face = 0xb0724a
    if angry:
        v.put(v.rod(H - 6, H, 6.2, 6.4), OAK[1:]); v.put(v.box(-13, 13, H - 9, H - 5, -3.4, 9), OAK[1:], up=.5); rings(v, H, 6.2); y = 30
        v.put((v.Z > 3) & v.rod(24, 43, R + 1, R + .8), [0x8a5438, 0x9f6442])
        for s in (1, -1):
            v.put(v.line([(s * .8, 39, 9), (s * 6, 42, 6.6)], 1.5, 1.2), OAK[:1]); v.put(v.ell((s * 3.6, 36.6, 6.8), (2.5, 2.1, 2.2)), 0xfff2d8); v.put(v.box(min(s * 3, s * 5) - .5, max(s * 3, s * 5) - .5, 36, 38, 7.6, 9.6), 0x1c1418)
        v.put(v.ell((0, 33.4, 8.4), (2.6, 2.4, 2.6)), OAK[2:], up=.6); v.put(v.box(-6, 6, 25, 31, 6, 8.8), OAK[2:]); v.put(v.box(-5, 5, 26, 30, 7, 9), 0x2b1417); v.put(v.box(-5, 5, 29, 30, 7, 9.4) | v.box(-5, 5, 26, 27, 7, 9.4), HORN[:2]); v.put(v.box(-5, -4, 26, 30, 7, 9.4) | v.box(4, 5, 26, 30, 7, 9.4), HORN[1:])
        rope(v, 22, R)
        for i, x in enumerate((-3, 0, 3)): v.put(v.cap((x, 19.4, 9), (x + .6, 14.6 + (i % 2), 9.4), 1.2, .5), [0xb42a22, 0xd83a2c])
        for s in (1, -1): v.put(v.ell((s * 7, 19, 6), (2.6, 2.4, 2.4)) & (v.rough > .3), PINE[1:4])
    else:
        rings(v, H, R); y = 26; v.put((v.Z > 3) & v.ell((0, 31, 2.4), (6.6, 9.4, 6.8)), [0xc68a54, 0xd69a62]); hair = (v.Y > 37.6 - np.abs(v.X) * .75) & v.rod(24, 43, R + 1., R + .8); v.put(hair & (v.Y < 43), [0x38221e, 0x4a2e26])
        for s in (1, -1): v.put(v.line([(s * 1.6, 32.6, 9.2), (s * 3.2, 33.2, 8.8), (s * 5, 32.4, 7.4)], .8), 0x3a211c); v.put(v.ell((s * 4.6, 28.6, 7.2), (1.5, 1.3, 1.6)), [0xcf4a3a])
        v.put(v.line([(0, 34, 8.6), (0, 29.6, 9.6)], .9, 1.3), OAK[3:]); v.put(v.line([(-2.4, 27, 8.6), (0, 26, 9), (2.4, 27, 8.6)], .7), 0x9c3428); rope(v, 18, R)
    return v
def rings(v, H, R): t = v.on & (v.Y > H - 1); d = np.hypot(v.X, v.Z); v.tint(t, [0xd9a45e, 0xe9b970]); v.tint(t & ((d + .4).astype(int) % 3 == 0), [0xb67c42])
def rope(v, y, R):
    a = np.arctan2(v.X, v.Z); m = (np.abs(np.hypot(v.X, v.Z) - R - 1.2) < 1.7) & (np.abs(v.Y - y) < 1.6); v.put(m, ROPE); v.tint(m & (((a * 7 + v.Y * .9) % 2.1) < .7), ROPE[:1])
def sotdae():
    v = Vox((-9, 0, -14), (9, 66, 12), 3); v.put(v.line([(0, 0, 0), (1, 14, .6), (-.6, 28, -.4), (.8, 42, .4), (0, 55, 0)], 2.3, 1.6), OAK, grain=.6); v.put(v.ell((0, 57.6, -1.4), (3.2, 2.9, 6.4), 2.2), OAK[2:], up=.5); v.put(v.cap((0, 58, 4), (0, 62, 5), 1.7), OAK[2:]); v.put(v.ell((0, 62.4, 6), (2., 1.9, 2.4)), OAK[2:]); v.put(v.box(-1, 1, 61, 62.5, 8, 12), OAK[1:]); v.put(v.cap((0, 58, -7), (0, 61, -12), 1.7, .7), OAK[2:]); return v

def crown(v, blobs, cols, thin=.42, seed=0, flat=1.):
    n = nd.gaussian_filter(np.random.default_rng(seed).random(v.n), 1.1); n = (n - n.mean()) / n.std()
    for i, (x, y, z, r, h) in enumerate(blobs):
        d = ((v.X - x) / r) ** 2 + ((v.Y - y) / h) ** 2 + ((v.Z - z) / r) ** 2; m = d + n * thin * .55 < .82; m &= ~((v.Y < y - h * .3) & (n < .2)); C = cols[i % len(cols)] if isinstance(cols[0], list) else cols
        t = np.clip((v.Y - y + h) / (2 * h) + n * .12, 0, .999); Q = np.array([[(c >> 16) & 255, (c >> 8) & 255, c & 255] for c in C], float); v.on |= m; v.c[m] = Q[(t * len(Q)).astype(int)][m]; v.g[m] = 0
def maple(seed):
    r = np.random.default_rng(seed); v = Vox((-27, 0, -27), (27, 66, 27), seed); tr = [(0, 0, 0), (1, 12, 0), (-.5, 24, 1), (1, 36, 0), (0, 50, 0)]; v.put(v.line(tr, 3.6, 1.4), BARK, grain=.5)
    for i in range(5): a = i * 1.257 + .3; v.put(v.cap((np.sin(a) * 5, 0, np.cos(a) * 5), (0, 6, 0), 1.2, 2.6), BARK)
    B = [(0, 56, 0, 13, 6.4), (5, 51, 4, 11, 5)]
    for i in range(8): a = i * 2.4 + r.random(); y = 31 + i * 2.6 + r.random() * 2; d = 17 - i * .8; x, z = np.sin(a) * d, np.cos(a) * d; v.put(v.line([(0, y - 9, 0), (x * .5, y - 4, z * .5), (x, y - 1, z)], 1.5, .8), BARK); B.append((x, y, z, 8.8 + r.random() * 2.4, 4.2 + r.random()))
    crown(v, B, LEAF, seed=seed); return v
def pine(seed):
    r = np.random.default_rng(seed); v = Vox((-30, 0, -28), (30, 72, 28), seed); s = 1 if seed % 2 else -1; T = [(0, 0, 0), (4 * s, 11, 1), (-3 * s, 24, 2), (2 * s, 36, -1), (6 * s, 47, 0), (1 * s, 58, 1)]; v.put(v.line(T, 4.4, 1.7), BARK, grain=.55)
    for i in range(5): a = i * 1.257; v.put(v.cap((np.sin(a) * 6, 0, np.cos(a) * 6), (0, 6, 0), 1.2, 3), BARK)
    B = [(0, 63, 0, 14, 4.6), (4 * s, 60, 5, 13, 4.)]
    for i, (y, d) in enumerate(((36, 17), (42, 18), (47, 17), (52, 16), (55, 12))): a = i * 2.3 + r.random() * .8 + (0 if s > 0 else 2); x, z = np.sin(a) * d, np.cos(a) * d; k = int(np.clip(y / 12, 0, 4)); b = T[k]; v.put(v.line([(b[0], y - 7, b[2]), (x * .55, y - 5, z * .55), (x, y - 1, z)], 1.7, .9), BARK); B.append((x, y, z, 10 + r.random() * 3, 3.6))
    crown(v, B, PINE, thin=.34, seed=seed); return v
def persimmon():
    r = np.random.default_rng(4); v = Vox((-26, 0, -26), (26, 62, 26), 4); ends = []
    def grow(p, d, L, w, k):
        q = p + d * L; v.put(v.line([tuple(p), tuple((p + q) / 2 + r.normal(size=3) * L * .10), tuple(q)], w, w * .74), ASH, grain=.6); ends.append(q)
        if k: 
            for i in range(3 if k > 2 else 2): e = d + r.normal(size=3) * .75; e[1] = abs(e[1]) * .5 + .12; grow(q, e / np.linalg.norm(e), L * .72, max(.62, w * .66), k - 1)
    v.put(v.line([(0, 0, 0), (-2, 8, 0), (1.5, 18, 1), (0, 27, 0)], 3.6, 2.3), ASH, grain=.6)
    for i in range(4): a = i * 1.57 + .4; d = np.array([np.sin(a), .62, np.cos(a)]); grow(np.array([0, 25. + i, 0]), d / np.linalg.norm(d), 13, 1.7, 3)
    for q in ends[4::2]: v.put(v.ell((q[0], q[1] - 1.6, q[2]), (1.7, 1.5, 1.7)), [0xe05a24, 0xf6783a, 0xff9a58], up=.7)
    return v

def rock(n, seed, h, moss=.5):
    r = np.random.default_rng(seed); v = Vox((-n - 2, 0, -n - 2), (n + 2, h + 3, n + 2), seed); d = np.full(v.n, -1e9); own = np.zeros(v.n, int); P = []
    for i in range(16): a = r.random() * 6.283; e = r.random() * .75; P.append((np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)]), n * (.72 + r.random() * .2)))
    P.append((np.array([.12, .99, .1]), h * .82)); P.append((np.array([-.3, .95, .1]), h * .86))
    for i, (u, k) in enumerate(P): e = v.X * u[0] + (v.Y * (n / h if i < 16 else 1)) * u[1] + v.Z * u[2] - k; a = e > d; own[a] = i; d[a] = e[a]
    m = d < 0; tone = np.array([(u[0] * -.5 + u[1] * .9 + u[2] * .35) * .5 + .32 for u, _ in P])[own]; band = np.sin((v.Y * .8 + v.X * .5 + v.soft * 5) * .9); Q = ROCK + ROCKTOP; C = np.array([[(c >> 16) & 255, (c >> 8) & 255, c & 255] for c in Q], float); i = np.clip((tone + band * .06) * 6, 0, 5).astype(int); v.on |= m; v.c[m] = C[i][m]; top = m & ~np.roll(m, -1, 1); g = nd.gaussian_filter(r.random(v.n), 2.); v.tint(top & (g > np.quantile(g, 1 - moss * .5)) & (v.Y > h * .5), MOSS); return v
def cliff(seed, W=46, H=44, D=18):
    """깎아지른 벼랑: 기둥처럼 갈라진 바위"""
    r = np.random.default_rng(seed); v = Vox((-W // 2 - 3, 0, -D - 3), (W // 2 + 3, H + 4, D + 3), seed); n = 46; p = np.stack([(r.random(n) - .5) * W * 1.05, (r.random(n) - .5) * D * 1.7], 1); jx = v.X + np.sin(v.Y * .13 + seed) * 1.6 + v.Y * .06; jz = v.Z + v.Y * .20; d1 = np.full(v.n, 1e9); d2 = d1.copy(); own = np.zeros(v.n, int)
    for i, (a, b) in enumerate(p): e = np.hypot(jx - a, (jz - b) * .9); c = e < d1; d2 = np.where(c, d1, np.minimum(d2, e)); d1 = np.where(c, e, d1); own[c] = i
    ht = H * np.clip(.42 + .5 * (1 - (p[:, 1] / D + .75) * .42) + (r.random(n) - .5) * .34 - (np.abs(p[:, 0]) / W) ** 3 * 1.4, .12, 1); tx, tz = r.normal(size=n) * .35, r.random(n) * .55; cut = ht[own] - (jx - p[own, 0]) * tx[own] - (jz - p[own, 1]) * tz[own]
    m = (v.Y < cut) & (np.abs(v.X) < W / 2 + 2) & (d1 < 7.4); lean = r.random(n)[own]; t = np.clip(.12 + lean * .42 + (cut - v.Y < 2.2) * .42 + np.sin(v.Y * .7 + v.soft * 8 + own) * .05 - (d2 - d1 < 1.) * .22, 0, .99); Q = [0x2a2f4e] + ROCK + ROCKTOP; C = np.array([[(c >> 16) & 255, (c >> 8) & 255, c & 255] for c in Q], float); v.on |= m; v.c[m] = C[(t * 7).astype(int)][m]; return v

def logs():
    v = Vox((-17, 0, -10), (17, 18, 10), 3)
    for j, n in enumerate((4, 3, 2)):
        for i in range(n): x = (i - (n - 1) / 2) * 7; y = 3.2 + j * 5; m = (np.hypot(v.X - x, v.Y - y) < 3.4) & (np.abs(v.Z) < 9 - (i + j) % 2); v.put(m, OAK[1:], grain=.3); e = m & (np.abs(v.Z) > 7.2 - (i + j) % 2); v.tint(e, [0xd8a066, 0xe9b67c]); v.tint(e & (np.abs(np.hypot(v.X - x, v.Y - y) - 1.8) < .5), [0xb87c48])
    return v
def mortar():
    v = Vox((-8, 0, -8), (12, 24, 8), 3); t = v.Y / 13; m = (v.Y < 13) & (np.hypot(v.X, v.Z) < 5.6 - 5 * t * (1 - t)); v.put(m, OAK, grain=.6); v.cut((np.hypot(v.X, v.Z) < 3.8) & (v.Y > 7)); v.put(v.cap((0, 8, 0), (5, 19, 0), 1.3, 1.2) | v.cap((4.4, 18, 0), (6.4, 22, 0), 2.1), OAK[2:]); return v
def basket():
    v = Vox((-10, 0, -10), (10, 12, 10), 3); t = v.Y / 6; m = (v.Y < 6) & (np.hypot(v.X, v.Z) < 5 + 2.6 * t); v.put(m, STRAW); v.tint(m & ((np.floor(np.arctan2(v.X, v.Z) * 4) + np.floor(v.Y)) % 2 == 0), STRAW[:2]); v.cut((v.Y > 3) & (np.hypot(v.X, v.Z) < 6))
    for x, y, z in ((-3, 5.6, 1), (2.4, 5.6, 3), (3, 5.6, -2.4), (-1.4, 5.6, -3.4), (0, 8, .4)): v.put(v.ell((x, y, z), (2.6, 2.1, 2.6)), [0xe05a24, 0xf6783a, 0xff9a58], up=.6); v.put(v.box(x - 1, x + 1, y + 1.4, y + 2.6, z - 1, z + 1), 0x5f6b32)
    return v
def bucket():
    v = Vox((-8, 0, -8), (8, 16, 8), 3); m = (v.Y < 8) & (np.hypot(v.X, v.Z) < 5 + v.Y * .1); v.put(m, OAK[1:]); v.tint(m & (np.abs(v.Y - 2.5) < .6) | m & (np.abs(v.Y - 6.5) < .6), BEAM); v.cut((v.Y > 5) & (np.hypot(v.X, v.Z) < 4.2)); v.tint((np.abs(v.Y - 4.5) < .6) & (np.hypot(v.X, v.Z) < 4.2), [0x6f9ac0, 0x8ab6d6]); v.put(v.box(-6, -4, 6, 13, -1, 1) | v.box(4, 6, 6, 13, -1, 1) | v.box(-6, 6, 12, 14, -1, 1), OAK[:3]); return v

def grass(seed, cols=[0xa86a34, 0xcf9440, 0xeebb5c]):
    r = np.random.default_rng(seed); v = Vox((-7, 0, -7), (7, 11, 7), seed)
    for i in range(11): a = r.random() * 6.283; k = r.random(); L = 4 + r.random() * 5; b = (np.sin(a) * k * 2, 0, np.cos(a) * k * 2); e = (np.sin(a) * (k * 2 + L * .5), L, np.cos(a) * (k * 2 + L * .5)); v.put(v.cap(b, e, .62, .5), cols, up=.85, grain=.1)
    return v
def reed(seed):
    r = np.random.default_rng(seed); v = Vox((-12, 0, -12), (13, 27, 13), seed)
    for i in range(14): a = r.random() * 6.283; L = 6 + r.random() * 8; v.put(v.line([(0, 0, 0), (np.sin(a) * L * .3, L * .7, np.cos(a) * L * .3), (np.sin(a) * L * .7, L, np.cos(a) * L * .7)], .7, .5), [0x7a5430, 0xa87a3c, 0xc99a4c], up=.8)
    for i in range(6): a = i * 1.05 + r.random() * .6; L = 15 + r.random() * 6; k = .2 + r.random() * .2; p = np.array([np.sin(a) * L * k, L, np.cos(a) * L * k]); v.put(v.cap((0, 0, 0), tuple(p), .55), [0xb08a50]); q = p + np.array([np.sin(a) * 2.6, 3.6, np.cos(a) * 2.6]); v.put(v.cap(tuple(p - [0, 1, 0]), tuple(q), 1.35, .7), [0xe9cbb4, 0xfbe6d2, 0xfff6ea], up=.8)
    return v
def bush(seed):
    v = Vox((-9, 0, -9), (9, 14, 9), seed); v.put(v.cap((0, 0, 0), (0, 8, 0), .7), BARK); r = np.random.default_rng(seed); crown(v, [(np.sin(i * 1.9) * 3.6, 3.6 + i * 1.3, np.cos(i * 1.9) * 3.6, 4.2, 1.9) for i in range(6)], [[0x8e2030, 0xb0303a], [0xc43a3e, 0xe05048]], thin=.8, seed=seed); return v
def daisy(seed):
    r = np.random.default_rng(seed); v = Vox((-6, 0, -6), (6, 9, 6), seed)
    for i in range(5): a = i * 1.257 + r.random(); h = 3 + r.random() * 3.6; x, z = np.sin(a) * 2.8, np.cos(a) * 2.8; v.put(v.cap((x * .3, 0, z * .3), (x, h, z), .5), [0x6f6a34, 0x8a8240]); v.put(v.ell((x, h + .6, z), (1.7, .8, 1.7)), [0xfff4e6, 0xffffff]); v.put(v.ell((x, h + 1.2, z), (.7, .9, .7)), [0xf0b83c])
    return v
def pebbles(seed):
    v = Vox((-10, 0, -8), (10, 9, 8), seed); r = np.random.default_rng(seed)
    for x, z, k in ((-5, 1, 3.4), (1, -1, 5), (6, 2, 3)): v.put((np.abs(v.X - x) + np.abs(v.Z - z) * 1.1 < k * 1.35) & (v.Y < k * 1.1 - np.abs(v.X - x) * .3) & v.ell((x, 0, z), (k, k * 1.4, k), 3), ROCK[1:] + ROCKTOP[:2], up=.7)
    return v
def far_mountain(seed):
    v = Vox((-60, 0, -10), (60, 34, 10), seed); r = np.random.default_rng(seed); x = v.X; h = 14 + 9 * np.sin(x * .07 + seed) + 6 * np.sin(x * .17 + seed * 2) + 3 * np.sin(x * .41 + seed); h *= np.clip(1.25 - (np.abs(x) / 60) ** 2, 0, 1); m = v.Y < h - np.abs(v.Z) * 1.1; v.put(m, [0x4a4f78, 0x5c6190, 0x7479a4], up=.5, grain=.2); return v

ALL = dict(house=(house, .08), shed=(shed, .08), wall_a=(lambda: wall(46, 2), .05), wall_b=(lambda: wall(46, 6), .05), post=(post, .05), fire=(fire, .035), pagoda=(pagoda, .05), jars=(jars, .05), jar_big=(lambda: jar(16, 8, True, 1), .05), jar_small=(lambda: jar(11, 6, True, 2), .05), jar_open=(lambda: jar(10, 5, False, 3), .05), angry=(lambda: jangseung(True), .05), gentle=(lambda: jangseung(False), .05), sotdae=(sotdae, .05),
    maple_a=(lambda: maple(1), .08), maple_b=(lambda: maple(6), .08), pine_a=(lambda: pine(1), .08), pine_b=(lambda: pine(4), .08), persimmon=(persimmon, .08), rock_a=(lambda: rock(20, 3, 24), .055), rock_b=(lambda: rock(14, 8, 15), .055), cliff_a=(lambda: cliff(1), .16), cliff_b=(lambda: cliff(5), .16), cliff_c=(lambda: cliff(9, 40, 30), .16), logs=(logs, .05), mortar=(mortar, .05), basket=(basket, .035), bucket=(bucket, .045),
    grass_a=(lambda: grass(1), .035), grass_b=(lambda: grass(7), .035), reed_a=(lambda: reed(2), .036), reed_b=(lambda: reed(5), .036), bush=(lambda: bush(3), .045), daisy=(lambda: daisy(2), .034), pebbles=(lambda: pebbles(2), .045), hill_a=(lambda: far_mountain(1), 1.), hill_b=(lambda: far_mountain(4), 1.))
HALF = ('maple_a', 'maple_b', 'pine_a', 'pine_b', 'persimmon', 'house', 'shed', 'cliff_a', 'cliff_b', 'cliff_c', 'jars', 'reed_a', 'reed_b')
def add(K):
    for n, (f, u) in ALL.items():
        v = f(); c = K.add(n, v, u, floor=True); far = K.add(n + '_far', v.half(), u * 2, floor=True) if n in HALF else 0; print(f'{n} {c} {far}', end=' | ')
    print()
