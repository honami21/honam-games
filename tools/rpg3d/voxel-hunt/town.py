"""마을의 집과 물건(그림에 없는 것). 크기는 레퍼런스 크기표와 배치도(village/town.py)를 따른다: 한 칸 2.5cm, 문 80칸, 주인공 72칸.
나무, 돌, 흙벽, 창호지의 빛깔과 결은 크기표의 초가집에서 가져와 같은 마을의 집으로 보이게 한다."""
import numpy as np
from vox import Vox, hsh, nd, rgb
from pic import pic, spread
from things import shade, lum, step, OAK, STRAW, LID, MOSS, ROCK, TOP
SLATE = [0x1b1d31, 0x252a43, 0x31385a, 0x3f476b, 0x525a7e, 0x6a7092, 0x868aa6, 0xa5a4b6]
TIMBER = [0x2b1d22, 0x3a2624, 0x4a2f29, 0x5a382d, 0x6c4432, 0x7f5138, 0x946140]
LIME = [0xcdb089, 0xd4b790, 0xdbbf98, 0xe1c79f, 0xe6cda6]; MUD = [0xa9642e, 0xb96f34, 0xc97835, 0xcb7c36, 0xd3873b]; ROOM = [0x8a6647, 0x906c4c, 0x967151, 0x9c7756]
END = [0x7c4a30, 0xa3653a, 0xc4824a, 0xdb9d5e, 0xeab678]
DARK = 0x241c22
pal = lambda cols: np.array([rgb(c) for c in cols], np.float32)
def pick(cols, t):
    C = pal(cols); return C[np.clip(np.floor(t * len(C)), 0, len(C) - 1).astype(int)]
def paint(v, m, C):
    """칸마다의 색 C(모형과 모양이 맞는 배열이나 한 색)를 m 자리에 칠한다"""
    v.on |= m; v.c[m] = np.broadcast_to(C, v.c.shape)[m]; v.kind[m] = 0; v.g[m] = 0; v.s[m] = 0; return v
def even(a): return (a - a.mean()) / (a.std() + 1e-9)
def wood(v, m, along, across, cols=TIMBER, id=0., lo=.12, hi=.86, **k):
    """나뭇결: 켜마다 다른 빛깔이 길게 이어지고, 군데군데 짧게 짙어진다"""
    c = np.floor(across[m]); a = along[m]; n = id[m] if isinstance(id, np.ndarray) else id; t = hsh(c, n, 1.) * .62 + hsh(np.floor(a / 13 + hsh(c, n, 2.) * 5), c, n) * .38; t = lo + (hi - lo) * t; C = pal(cols); v.on |= m; v.c[m] = C[np.clip(np.floor(t * len(C)), 0, len(C) - 1).astype(int)]; v.kind[m] = 0; v.g[m] = 0; v.s[m] = 0; return v
def planks(v, m, along, across, wide=10., cols=TIMBER, id=0., seam=True, **k):
    """널: 한 장마다 빛깔이 다르고 사이에 어두운 틈"""
    n = np.floor(across / wide); wood(v, m, along, across, cols, n + id, **k); q = m & ((across / wide) % 1 < 1.05 / wide); v.c[q] *= .42; e = m & ((across / wide) % 1 > 1 - 1.05 / wide); v.c[e] *= 1.10; return v
def plaster(v, m, cols=LIME, seed=0, big=9., amp=.17):
    """흙벽: 넓고 옅은 얼룩을 층지어. 위쪽(처마 그늘)과 기둥 곁은 조금 짙다"""
    t = even(nd.gaussian_filter(np.random.default_rng(seed).random(v.n, np.float32), (big, big * .5, big))); return shade(v, m, cols, .56 + t * amp, grain=0.)
def stones(v, m, u, y0=0., name='wall', flip=False):
    """크기표의 돌담 그림을 편다. u 는 옆으로 가는 자리"""
    A, on = pic(name); S = spread(A, on); w, h = S.shape[0] - 10, 30; i = np.floor(u[m]).astype(int); i = (i + 40 * w) % (2 * w); i = np.where(i >= w, 2 * w - 1 - i, i) + 5; j = np.floor(v.Y[m] - y0).astype(int) % (2 * h); j = np.where(j >= h, 2 * h - 1 - j, j); v.on |= m; v.c[m] = S[i, j]; v.kind[m] = 0; v.g[m] = 0; v.s[m] = 0; return v
IRON = [0x17161f, 0x24232e, 0x353440, 0x4b4a57, 0x6b6977]; BRASS = [0x6e4318, 0x9a6420, 0xc98c30, 0xeab64f, 0xffdf8e]
BOARD = [0x4c2f28, 0x5f3c2e, 0x734a35, 0x885a3d, 0x9c6a46]

# ---- 기와지붕
def giwa(v, a, b, y0, rise, g=None, over=9., lift=9., flare=4., inner=None, seed=1, ends=True):
    """기와지붕. a, b 처마까지의 반폭과 반깊이, y0 가운데 처마의 높이(기왓골 바닥), rise 용마루까지의 높이, g 합각이 서는 반폭(없으면 맞배, 0 이면 모지붕), inner 벽의 반폭과 반깊이.
    앞에서 보면 처마가 가운데서 낮고 양 끝에서 들리며, 물매는 처마 쪽이 완만하고 용마루 쪽이 가파르다"""
    r = np.random.default_rng(seed); X, Z = np.meshgrid(v.X[:, 0, 0], v.Z[0, 0], indexing='ij'); ax, az = np.abs(X), np.abs(Z); Y = v.Y; ex = lambda q: np.asarray(q)[:, None, :]; wide = lambda q: np.broadcast_to(ex(q), v.n)
    hip = g is not None; gx = g if hip else a; prof = lambda t: rise * (.58 * t + .42 * np.maximum(t, 0) ** 2); cx, cz = np.clip(ax / a, 0, 1.1), np.clip(az / b, 0, 1.1)
    up = lift * (cx * cz) ** 3.4 if hip else lift * cx ** 3.4 * (.35 + .65 * cz ** 2)
    df = b + flare * cx ** 4 - az; ds = a + flare * cz ** 4 - ax if hip else a - ax                                   # 앞뒤 처마와 옆 처마에서 들어온 거리
    F = y0 + prof(1 - az / b); S = y0 + prof((a - ax) / b) if hip else F + 1e3; front = (ax <= gx) | (F <= S) if gx else F <= S; base = np.where(front, F, S) + up; inside = (df > 0) & (ds > 0); along, d, t = np.where(front, X, Z), np.where(front, df, ds), np.where(front, 1 - az / b, (a - ax) / b)
    q = np.linspace(-.3, 1.2, 600); arc = np.concatenate([[0], np.cumsum(np.hypot(np.diff(q) * b, np.diff(prof(q))))]); L = np.interp(t, q, arc) - np.interp(0, q, arc); long = np.interp(1, q, arc) - np.interp(0, q, arc)
    # 수키와(둥근 줄)와 암키와(그 사이의 골). 한 장씩 겹친 자리마다 턱과 그늘
    P, R = 11., 3.15; k = np.round(along / P); du = along - k * P; tube = np.abs(du) < R; round_ = np.sqrt(np.maximum(0, R * R - du * du)) * 1.12; kk = np.floor(along / P); u1 = L / 13. + hsh(k, front * 1., 3.) * .35; u2 = L / 8.5 + (kk % 2) * .5; j1, f1, j2, f2 = np.floor(u1), u1 % 1, np.floor(u2), u2 % 1
    T0 = base; T = base + np.where(tube, round_ + (1 - f1) * .9, (1 - f2) * 1.5 - .9); old = even(nd.gaussian_filter(r.random(X.shape), 9)); sun = np.where(front, -du / R, du / R * np.sign(X))
    tone = np.where(tube, .50 + .20 * np.sqrt(np.maximum(0, 1 - (du / R) ** 2)) + sun * .09 - (f1 < .10) * .20 + (f1 > .86) * .07 + (hsh(k, j1, 7. + front) - .5) * .17, .22 + .10 * (1 - f2) + (f2 < .14) * .13 - (f2 > .88) * .08 + (hsh(kk, j2, 5. + front) - .5) * .12) + old * .035
    C2 = pick(SLATE, np.clip(tone, 0, .999)); moss = (nd.gaussian_filter(r.random(X.shape), 3.2) > .565) & ~tube & (L < long * .5); C2[moss] = pal([0x4c4c3c, 0x5f5a3e, 0x746a42])[(r.random(int(moss.sum())) * 3).astype(int)]
    lo = T0 - 6.5; paint(v, ex(inside) & (Y < ex(T)) & (Y > ex(lo)), C2[:, None, :])
    # 처마 밑: 널과 서까래. 서까래 끝은 처마에서 다섯 칸 들어간다
    ka = np.floor(along / 12.) + .5; dr = along - ka * 12.; log = (np.abs(dr) < 2.9) & (d > 5); low = lo - 1.5 - np.where(log, 2.2 + np.sqrt(np.maximum(0, 2.9 ** 2 - dr * dr)), 0); under = ex(inside & (d > 2.2)) & (Y <= ex(lo)) & (Y > ex(low)); raf = under & (Y < ex(lo - 1.5))
    paint(v, under & ~raf, pick([0x8a6446, 0xa27a55, 0xb58b62], .3 + .5 * hsh(np.floor(along / 7), 2.))[:, None, :]); paint(v, raf, pick(TIMBER, .32 + hsh(np.floor(dr), ka, 9.) * .30 + hsh(np.floor(L / 9), np.floor(dr), ka) * .16)[:, None, :])
    tip = raf & ex(d < 6.2); rr = np.hypot(wide(dr), Y - ex(lo - 3.7)); shade(v, tip, END, np.where(rr < 1.2, .45, np.where(rr < 2.2, .82, .5)))
    m = ex((d > 1.) & (d < 4.2) & inside) & (Y <= ex(lo + 1.)) & (Y > ex(lo - 2.4)); paint(v, m, rgb(0x5d3226)); paint(v, m & (Y > ex(lo)), rgb(0x7b4531))                                     # 평고대
    if hip:                                                                                                          # 추녀: 모서리로 뻗는 굵은 나무
        dd, far = (df - ds) / 1.414, np.minimum(df, ds); q = ex((np.abs(dd) < 3.6) & (ax > gx - 20) & (far > 4)) & (Y <= ex(lo)) & (Y > ex(lo - 9.5)); paint(v, q, pick(TIMBER, .3 + .3 * hsh(np.floor(dd), 4.))[:, None, :]); shade(v, q & ex(far < 5.6), END, wide(.55 + 0 * X))
    # 막새: 수키와 끝의 둥근 마구리와 그 사이의 내림새
    near = ex(inside & (d < 2.4)); rr = np.hypot(wide(du), Y - ex(T0 + .3)); disc = near & (rr < 4.2); drop = near & ex(np.abs(du) > 3.2) & (Y < ex(T0 + .5)) & (Y > ex(T0 - 6.4 + ((P / 2 - np.abs(du)) / 2.4) ** 2)) & ~disc
    shade(v, drop, SLATE, .36 + .22 * (Y > ex(T0 - 1.2)) + .12 * (Y < ex(T0 - 4.2))); shade(v, disc, SLATE, np.where(rr < 1.1, .74, np.where(rr < 2.5, .42, np.where(rr < 3.3, .86, .55))))
    # 마루: 적새를 켜켜이 쌓은 띠
    def band(m, h, hi, run): shade(v, m, SLATE, np.where(h > hi - 2.6, .72, np.where(np.floor(h) % 3 == 0, .20, .46)) + (hsh(np.floor(run / 9), np.floor(h / 3)) - .5) * .12, grain=0.)
    top = y0 + prof(1.); end = gx + over if hip else a
    if gx:                                                                                                           # 용마루와 양 끝의 망와
        h = Y - ex(top - 3 + 6.5 * np.minimum(1.1, ax / end) ** 6); w = 4.6 - .9 * (np.floor(np.maximum(h, 0)) % 3 == 0) - 1.2 * (h > 11.3); band(ex(ax < end + 1) & (np.abs(v.Z) < w) & (h > -3) & (h < 12.5), np.maximum(h, 0), 12.5, wide(X))
        for s in (-1, 1): e = np.hypot(v.Z, Y - top - 10); shade(v, (np.abs(v.X - s * (end + .4)) < 2.2) & ((v.Z / 6.4) ** 2 + ((Y - top - 8.5) / 9.5) ** 2 < 1), SLATE, .62 - .34 * (e < 2.6) + .2 * (e < 1.2))
    if hip and gx:                                                                                                   # 팔작: 옆으로 내민 윗지붕, 박공널, 합각벽, 내림마루
        yg = y0 + prof((a - gx) / b); o = (ax > gx) & (ax <= gx + over) & (F > S + 1); paint(v, ex(o) & (Y < ex(F + up + np.where(tube, round_, 0))) & (Y > ex(F + up - 5)), pick(SLATE, np.where(tube, .5, .25))[:, None, :])
        paint(v, ex(o & (ax > gx + over - 3.4) & (F - S > 6)) & (Y < ex(F + up - 3.5)) & (Y > ex(F + up - 13)), pick(TIMBER, .45 + .25 * hsh(np.floor(Z / 5), 3.))[:, None, :])
        wall = ex((ax <= gx) & (ax > gx - 4)) & (Y < ex(F - 3)) & (Y > yg - 8); shade(v, wall, LIME, .56 + even(nd.gaussian_filter(v.rough, 3)) * .12); d3 = np.hypot(v.Z, Y - yg - (top - yg) * .42); shade(v, wall & ((np.abs(d3 - 8.6) < 1.1) | (np.abs(d3 - 4.4) < 1.1) | (np.abs(Y - yg - 3) < 1.4)), SLATE, wide(.44 + 0 * X))
        paint(v, ex(ax < gx - 3.9) & (Y < ex(T0 - 6.5)) & (Y > y0 - 8) & ~v.on, rgb(DARK)); h = Y - ex(F + up); band(ex(o & (ax > gx + over - 7.4) & (az > 3)) & (h > -2) & (h < 7.2), np.maximum(h, 0), 7.2, wide(Z))
    if hip:                                                                                                          # 추녀마루: 모서리로 내려오며 끝이 들린다
        hh = 7.6 + 3.2 * np.clip(1 - far / 16, 0, 1); h = Y - ex(np.minimum(F, S) + up); q = (np.abs(dd) < 3.7) & (ax > gx - 2); band(ex(q & (far > 5)) & (h > -2) & (h < ex(hh)), np.maximum(h, 0), ex(hh), wide(X)); shade(v, ex((np.abs(dd) < 4.4) & (far > 4) & (far < 6.6)) & (h > -1) & (h < 11.5), SLATE, .60 - .3 * (np.abs(h - 6.5) < 1.6))
    else:                                                                                                            # 맞배: 양 끝의 내림마루와 박공널
        h = Y - ex(F + up); q = ax > a - 7.4; band(ex(q & (az > 3) & (df > 3) & inside) & (h > -2) & (h < 6.6), np.maximum(h, 0), 6.6, wide(Z)); shade(v, ex(q & (df > 1) & (df < 4.4) & inside) & (h > -1) & (h < 9.5), SLATE, .6 - .3 * (np.abs(h - 5) < 1.6)); paint(v, ex((ax > a - 3.6) & (ax < a - .2) & (df > 3)) & (Y < ex(lo + 2)) & (Y > ex(lo - 9)), pick(TIMBER, .40 + .28 * hsh(np.floor(Z / 6), 2.))[:, None, :])
    if inner: paint(v, ex((ax < inner[0]) & (az < inner[1])) & (Y < ex(T0 - 5.5)) & (Y > y0 - 10) & ~v.on, rgb(DARK))
    v.T0, v.lo_ = T0, lo; return v

# ---- 창고: 돌 위에 올린 널벽 기와집
def footing(v, W, D, h, out=8, seed=3):
    """건물 밑의 돌단: 앞면은 크기표의 돌담, 윗면은 넓적한 돌"""
    m = (np.abs(v.X) < W + out) & (np.abs(v.Z) < D + out) & (v.Y < h); u = np.where(np.abs(v.Z) > D + out - 3, v.X, v.Z); stones(v, m, u); r = nd.gaussian_filter(np.random.default_rng(seed).random(v.n[::2]), 1.); top = m & (v.Y > h - 1.1)
    cell = np.floor(v.X / 23 + .3 * np.floor(v.Z / 15)) * 7 + np.floor(v.Z / 15); edge = ((v.X / 23 + .3 * np.floor(v.Z / 15)) % 1 < .06) | ((v.Z / 15) % 1 < .09); shade(v, top, TOP, .45 + (hsh(cell, 3.) - .5) * .4 + even(r)[:, None, :] * .08 - edge * .9, grain=0.); lip = m & (v.Y > h - 3.2) & (v.Y < h - 1); v.c[lip] = v.c[lip] * .4 + rgb(0x8c8290) * .6; return m
def store():
    W, D, B, H = 104, 80, 14, 128; v = Vox((-126, 0, -100), (126, H + 4, 122), 4); X, Y, Z = v.X, v.Y, v.Z; ax, az = np.abs(X), np.abs(Z); footing(v, W, D, B); U = np.where(az > D - 7, X, Z)
    wall = (ax < W) & (az < D) & (Y > B) & (Y < H); planks(v, wall, U, Y - B, 11., BOARD, np.where(az > D - 7, np.sign(Z), 2 + np.sign(X)) * 31.)
    post = np.zeros(v.n, bool)
    for x in (-W + 1, -48, 48, W - 1):
        for z in (-D, D): post |= (np.abs(X - x) < 5.5) & (np.abs(Z - z) < 5.5 if abs(x) < 60 else np.abs(Z - z * .985) < 5.5) & (Y > B - 1) & (Y < H)
    for x in (-W, W):
        for z in (-26, 26): post |= (np.abs(X - x) < 4.5) & (np.abs(Z - z) < 5.) & (Y > B - 1) & (Y < H)
    wood(v, post, Y, U + 200, TIMBER, np.floor(X / 40) + np.floor(Z / 40) * 5)
    for y0, y1, o in ((B, B + 9, 3.), (H - 14, H - 5, 3.6)): m = (ax < W + o) & (az < D + o) & ((ax > W - 3) | (az > D - 3)) & (Y > y0) & (Y < y1) & ~post; wood(v, m, U, Y, TIMBER, y0 * 1. + np.sign(X + Z), lo=.05, hi=.7)
    m = ((ax < W + 1.8) & (az < D + 1.8) & ((ax > W - 3) | (az > D - 3))) & (np.abs(Y - 82) < 3.5) & ~post & ~((ax < 48) & (Z > 0)); wood(v, m, U, Y, TIMBER, 5., lo=.1, hi=.75)
    vent = (np.abs(Y - 99) < 9.5) & ((ax > W - 6) & (np.abs(az - 0) < 20) | (az > D - 6) & (np.abs(ax - 76) < 15)) & (ax < W + 2) & (az < D + 2); v.cut(vent & ((ax > W - 4) | (az > D - 4))); paint(v, vent & v.on, rgb(0x15121b)); bar = vent & ((U + 400) % 6 < 2.4) & ((ax > W - 3.6) | (az > D - 3.6)) & (ax < W + .5) & (az < D + .5); wood(v, bar, Y, U, TIMBER, 8., lo=.4, hi=.95)          # 살창
    # 두 짝 문: 쇠띠, 못머리, 고리, 물고기 자물쇠
    dw, y1 = 46, B + 84; m = (ax < dw) & (Y > B + 3) & (Y < y1) & (Z > D - 2) & (Z < D + 2.6); planks(v, m, Y, X + 460.5, 11.5, [0x5a3529, 0x6d4230, 0x825039, 0x986143, 0xad734f], 77.); v.cut((np.abs(X) < .6) & (Z > D + .6) & (Y > B + 3) & (Y < y1)); fr = (ax < dw + 6) & (Y < y1 + 7) & (Y > B) & ~((ax < dw) & (Y < y1) & (Y > B + 3)) & (Z > D - 2) & (Z < D + 5); wood(v, fr, np.where(Y > y1, X, Y), np.where(Y > y1, Y, X), TIMBER, 3., lo=.05, hi=.65)
    for y in (B + 14, B + 46, B + 74): q = (ax < dw - 1) & (ax > 2) & (np.abs(Y - y) < 3.1) & (Z > D) & (Z < D + 3.8); shade(v, q, IRON, .42 + .25 * (Y > y + 1.6) - .2 * (Y < y - 1.8)); n = q & (((ax - 7) % 9.5) < 2.1) & (np.abs(Y - y) < 1.1) & (Z > D + 2.8); shade(v, n, IRON, .95 + 0 * Y); v.on |= (((ax - 7) % 9.5) < 2.1) & (np.abs(Y - y) < 1.1) & (Z > D) & (Z < D + 4.8) & (ax < dw - 3) & (ax > 6); q = (Z > D + 3.8) & (Z < D + 4.8) & (((ax - 7) % 9.5) < 2.1) & (np.abs(Y - y) < 1.1) & (ax < dw - 3) & (ax > 6); shade(v, q, IRON, .95 + 0 * Y)
    c = B + 58
    for sx in (-1, 1): e = np.hypot(X - sx * 6, Y - c); shade(v, (e < 4.2) & (e > 2.3) & (Z > D + 2.4) & (Z < D + 4.6), IRON, .5 + .3 * (Y > c)); shade(v, (np.hypot(X - sx * 6, Y - c - 4) < 2.2) & (Z > D + 2) & (Z < D + 4.2), BRASS, .5 + .2 * (Y > c + 4))
    y = c - 8.5; fish = ((X / 8.4) ** 2 + ((Y - y) / 4.4) ** 2 < 1) | (X > 6) & (X < 11.4) & (np.abs(Y - y) < (X - 5.2) * .85) | (np.abs(Y - y - 7.5) < 1.1) & (ax < 7.6) | (np.abs(ax - 6.6) < 1.1) & (Y > y) & (Y < y + 8); q = fish & (Z > D + 2.4) & (Z < D + 6.6 - .12 * np.abs(Y - y) ** 1.4 * (np.abs(Y - y) < 5)); shade(v, q, BRASS, .52 + .08 * (Y - y) - .20 * (((X + Y + 100) % 4 < 1.1) & (X > -3) & (X < 6)) + .12 * (Z > D + 5.4)); shade(v, q & (np.hypot(X + 5., Y - y - 1.) < 1.1), IRON, .1 + 0 * Y)          # 물고기 모양 자물쇠
    # 디딤돌
    for w, z0, z1, h, sd in ((38, D + 8, D + 24, 9.5, 2), (44, D + 24, D + 39, 4.6, 5)): m = v.ell((0, h - 40, (z0 + z1) / 2), (w, 40, (z1 - z0) / 2 + 1.), 6) & (Y > 0); shade(v, m, ROCK + TOP, .30 + .02 * Y + .46 * (Y > h - 1.4) + even(nd.gaussian_filter(v.rough, 2.5)) * .05, grain=.02)
    v.shut = (Y > H - 1) & (ax < W) & (az < D); return v
def store_roof(): v = Vox((-138, 108, -116), (138, 214, 116), 4); giwa(v, 128, 106, 128, 66, inner=(104, 80), seed=2); gable(v, 104, 78, 128, 66, 106); return v
def gable(v, W, D, y0, rise, b, cols=LIME):
    """맞배지붕의 옆벽: 흙벽에 가로 들보와 짧은 기둥"""
    ax, az, Y = np.abs(v.X), np.abs(v.Z), v.Y; roof = (v.lo_)[:, None, :]; m = (ax < W) & (ax > W - 6) & (az < D) & (Y < roof - 1) & (Y > y0 - 12); plaster(v, m, cols, 3); w = (ax < W + 2.4) & (ax > W - 5) & (az < D) & (Y < roof) & (Y > y0 - 12); beam = w & ((np.abs(Y - y0 - 6) < 3.6) | (Y > roof - 4)); wood(v, beam, v.Z, Y, TIMBER, 4., lo=.1, hi=.75); post = w & ((az < 4) | (np.abs(az - 34) < 3.4) & (Y < y0 + 6)); wood(v, post, Y, v.Z + 100, TIMBER, 6., lo=.15, hi=.85); return v

# ---- 벽을 짜는 데 함께 쓰는 것
def sides(W, D): return {k: (k, W, D) for k in 'fbrl'}          # 앞, 뒤, 오른쪽, 왼쪽 벽
def span(v, s, u0, u1, y0, y1, n0, n1):
    """벽의 한 토막: [토막, 옆으로 가는 자리(밖에서 보아 오른쪽이 +), 벽 앞면에서 밖으로 나온 만큼]"""
    k, W, D = s; x, z = dict(f=((u0, u1), (D + n0, D + n1)), b=((-u1, -u0), (-D - n1, -D - n0)), r=((W + n0, W + n1), (-u1, -u0)), l=((-W - n1, -W - n0), (u0, u1)))[k]; q = v.part(x[0] - 1, x[1] + 1, y0 - 1, y1 + 1, z[0] - 1, z[1] + 1); return (q, *dict(f=(q.X, q.Z - D), b=(-q.X, -q.Z - D), r=(-q.Z, q.X - W), l=(q.Z, -q.X - W))[k])
def leaf(v, s, u, y, kind='door', wide=None, glow=.46):
    """크기표 초가집의 띠살문이나 창을 벽에 끼운다. u 가운데 자리, y 밑의 높이. 종이는 한 칸 들어가고 살과 틀은 나온다"""
    A, on = pic('house'); A = spread(A, on); x0, x1, y0, y1 = dict(door=(113, 164, 0, 81), window=(53, 90, 41, 78), half=(113, 139, 0, 81))[kind]; A = A[x0:x1, y0:y1]; w, h = A.shape[:2]; k = 1 if wide is None else wide / w; q, U, N = span(v, s, u - w * k / 2, u + w * k / 2, y, y + h, -5, 7)
    i, j = np.floor((U - u) / k + w / 2).astype(int), np.floor(q.Y - y).astype(int); L = lum(A); paper = L > 190; rel = np.where(paper, -.9, np.where(nd.binary_dilation(paper, iterations=2), .1, 1.6)); ok = (i >= 0) & (i < w) & (j >= 0) & (j < h); i, j = np.clip(i, 0, w - 1), np.clip(j, 0, h - 1); m = ok & (N > -4) & (N < rel[i, j]); q.cut(ok & (N > -.9) & (N < 6)); paint(q, m, A[i, j]); q.g[m] = np.where(paper[i, j][m], glow, 0)
def bar(v, s, u0, u1, y0, y1, out=2.4, id=0., up=None, cols=TIMBER, back=4., **k):
    """벽 앞으로 나온 나무: 기둥이나 들보. 긴 쪽으로 결이 간다"""
    q, U, N = span(v, s, u0, u1, y0, y1, -back, out); m = (U > u0) & (U < u1) & (q.Y > y0) & (q.Y < y1) & (N < out) & (N > -back); up = (y1 - y0) > (u1 - u0) if up is None else up; wood(q, m, q.Y if up else U, U + 300 if up else q.Y, cols, id + u0 * .37 + y0 * .11, **k)
def panel(v, s, u0, u1, y0, y1, out, wide, cols=BOARD, id=0., up=True):
    """벽에 댄 널"""
    q, U, N = span(v, s, u0, u1, y0, y1, -4, out); m = (U > u0) & (U < u1) & (q.Y > y0) & (q.Y < y1) & (N < out) & (N > -4); planks(q, m, q.Y if up else U, U + 300 if up else q.Y, wide, cols, id)
RED = [0x3e1416, 0x5a1c1b, 0x7a2720, 0x963226, 0xae402d, 0xc65539]          # 석간주를 칠한 기둥
def pillar(v, x, z, y0, y1, r=5., cols=TIMBER, id=0., sq=False, **k):
    """둥근 기둥(sq 면 네모 기둥)"""
    v = v.part(x - r - 1, x + r + 1, y0 - 1, y1 + 1, z - r - 1, z + r + 1); d = np.maximum(np.abs(v.X - x), np.abs(v.Z - z)) if sq else np.hypot(v.X - x, v.Z - z); a = np.arctan2(v.X - x, v.Z - z) * r; m = (d < r) & (v.Y > y0) & (v.Y < y1); wood(v, m, v.Y, a + 60, cols, id + x * .7 + z * .3, **k)
def block(v, x0, x1, y0, y1, z0, z1): q = v.part(x0, x1, y0, y1, z0, z1); return q, (q.X > x0) & (q.X < x1) & (q.Y > y0) & (q.Y < y1) & (q.Z > z0) & (q.Z < z1)
def beam(v, x0, x1, y0, y1, z0, z1, cols=TIMBER, id=0., **k):
    """네모난 나무. 가장 긴 쪽으로 결이 간다"""
    q, m = block(v, x0, x1, y0, y1, z0, z1); e = (x1 - x0, y1 - y0, z1 - z0); g = int(np.argmax(e)); a = (q.X, q.Y, q.Z)[g]; b = q.Y + q.Z * 0 if g == 0 else q.X + q.Z if g == 1 else q.X + q.Y; b = np.where(np.abs(q.Z - (z0 + z1) / 2) > (z1 - z0) / 2 - 1, b, b + q.Z) if g == 0 else b; wood(q, m, a, b + 300, cols, id + x0 * .3 + z0 * .7 + y0 * .13, **k)
def rockfoot(v, x, z, r, h, seed=0):
    """기둥을 받치는 둥근 주춧돌"""
    v = v.part(x - r - 2, x + r + 2, 0, h + 2, z - r - 2, z + r + 2); m = v.ell((x, 0, z), (r, h, r), 2.6) & (v.Y > 0) & ~v.on; shade(v, m, ROCK + TOP, .40 + .34 * (v.Y > h * .72) + even(nd.gaussian_filter(v.rough, 1.6)) * .05, grain=.02)
def slab_top(v, m, h, seed=3, cell=(23., 15.)):
    """넓적한 돌을 깐 윗면"""
    n = np.floor(v.Z / cell[1]); q = v.X / cell[0] + .37 * n; edge = (q % 1 < 1.4 / cell[0]) | ((v.Z / cell[1]) % 1 < 1.4 / cell[1]); soft = even(nd.gaussian_filter(np.random.default_rng(seed).random((v.n[0], v.n[2])), 1.6)); shade(v, m, TOP, .46 + (hsh(np.floor(q) * 7 + n, 3.) - .5) * .42 + soft[:, None, :] * .07 - edge * .9, grain=0.); return m
def stairs(v, x, z0, wide, steps, seed=5):
    """댓돌: [높이, 깊이] 를 앞에서부터. z0 은 건물 쪽 끝"""
    z = z0
    for n, (h, deep) in enumerate(steps): m = (np.abs(v.X - x) < wide / 2 - n * 0) & (v.Z > z0 - 2) & (v.Z < z + deep) & (v.Y < h); z += deep; mott = even(nd.gaussian_filter(v.rough, 2.4)); q = m & ~v.on; shade(v, q, ROCK, .55 + mott * .10 + (hsh(np.floor((v.X - x) / 27 + n * .5), n * 1.) - .5) * .3 - .5 * (((v.X - x) / 27 + n * .5) % 1 < .05), grain=.02); slab_top(v, q & (v.Y > h - 1.2), h, seed + n, (27., deep)); e = q & (v.Y > h - 2.4) & (v.Y < h - 1.1); v.c[e] = v.c[e] * .5 + rgb(0x8c8290) * .5
def chief():
    W, D, B, H = 158, 100, 26, 140; v = Vox((-192, 0, -136), (192, H + 2, 178), 4); X, Y, Z = v.X, v.Y, v.Z; ax, az = np.abs(X), np.abs(Z); m = (ax < W + 22) & (az < D + 26) & (Y < B); stones(v, m, np.where(az > D + 23, X, Z)); slab_top(v, m & (Y > B - 1.2), B); e = m & (Y > B - 3.4) & (Y < B - 1.1); v.c[e] = v.c[e] * .4 + rgb(0x8c8290) * .6
    S = sides(W, D); xs = (-W, -95, -32, 32, 95, W); F = B + 14          # 마루의 높이
    room = (ax < W) & (az < D) & (Y > B) & (Y < H); plaster(v, room, LIME, 7); hall = (ax < 93) & (Z > -D + 6) & (Z < D + 1) & (Y > F) & (Y < H - 12); v.cut(hall)
    inside = nd.binary_dilation(hall, iterations=1) & v.on; w = inside & (Y > F) & (Y < H - 12); plaster(v, w, ROOM, 8); fl = (ax < W + 1) & (Z < D + 6) & (Z > -D + 2) & (Y > F - 5) & (Y < F + .5) & ((ax < 95) | (Z > D - 3)); planks(v, fl, X, Z, 9., BOARD, 9.)          # 대청마루
    lip = (ax < W + 1) & (Z > D + 2) & (Z < D + 6.6) & (Y > F - 7) & (Y < F - 1); wood(v, lip, X, Y, TIMBER, 2.); dark = (ax < W) & (Z > D - 8) & (Z < D + 1) & (Y > B) & (Y < F - 7); paint(v, dark, rgb(0x231a1f)); 
    for x in range(-150, 151, 25): pillar(v, x, D - .5, B, F - 5, 3.4, TIMBER, x * 1.)
    # 대청 뒷벽의 널문 세 짝과 앞의 병풍, 찻상
    for x in (-62, 0, 62):
        beam(v, x - 27, x - 24, F, F + 76, -D + 4, -D + 9.4, TIMBER, x * .3); beam(v, x + 24, x + 27, F, F + 76, -D + 4, -D + 9.4, TIMBER, x * .4); beam(v, x - 24, x + 24, F + 72, F + 76, -D + 4, -D + 9.4, TIMBER, x * .5); q, m = block(v, x - 24, x + 24, F, F + 72, -D + 4, -D + 8.4); planks(q, m, q.Y, q.X - x + 400, 12., BOARD, x * 1.)
    for x in (-95, -32, 32, 95): beam(v, x - 4.5, x + 4.5, F, H - 10, -D + 3, -D + 10, TIMBER, x * .5)
    fold = 6. * np.abs(((X + 60) / 20) % 2 - 1); z = -D + 22 + fold; q = (ax < 60) & (np.abs(Z - z) < 1.6) & (Y > F) & (Y < F + 48); ridge = F + 16 + 9 * np.sin(X * .10) + 5 * np.sin(X * .23 + 1); ridge2 = F + 26 + 7 * np.sin(X * .07 + 2) + 3 * np.sin(X * .31); C = np.where((Y < ridge)[..., None], rgb(0x55706e), np.where((Y < ridge2)[..., None], rgb(0x8fa39a), rgb(0xe9d6b0))); C = np.where((np.hypot(X - 34, Y - F - 37) < 4.6)[..., None], rgb(0xc4553a), C); edge = (((X + 60) % 20 < 1.6) | (Y > F + 45.4) | (Y < F + 3.4)); C = np.where(edge[..., None], rgb(0x6d2a26), C); paint(v, q, C)
    q = (ax < 17) & (np.abs(Z + D - 52) < 10) & (Y > F + 9) & (Y < F + 12); wood(v, q, X, Z + 200, RED, 4.); 
    for x in (-14, 14):
        for zz in (-8, 8): beam(v, x - 1.6, x + 1.6, F, F + 9.2, -D + 50.4 + zz, -D + 53.6 + zz, RED, 5.)
    q = v.part(-12, 12, F + 10, F + 22, -D + 44, -D + 60); shade(q, q.ell((-5, F + 15, -D + 52), (3.4, 3.6, 3.4)) & (q.Y > F + 11.9), [0x8a8f98, 0xb8bcc0, 0xe2e2dc], .5 + (q.Y - F - 14) * .12 - (q.X + 5) * .06); shade(q, q.rod(F + 11.9, F + 14, 1.4, 2.2, c=(6, -D + 53)), [0x8a8f98, 0xb8bcc0, 0xe2e2dc], .7 + 0 * q.Y)
    # 양쪽 방: 문과 창, 아래의 머름
    for sx in (-1, 1): leaf(v, S['f'], sx * 126.5, F, 'door'); bar(v, S['f'], sx * 126.5 - 30, sx * 126.5 + 30, F - 1, F + 3, 3.2); bar(v, S['f'], sx * 126.5 - 30, sx * 126.5 + 30, F + 81, F + 86, 3.2)
    for k in 'lr':
        for u in (-66.5, 66.5): leaf(v, S[k], u, F + 34, 'window')
    for u in (-126, 126): leaf(v, S['b'], u, F + 34, 'window')
    for k, us in (('f', xs), ('b', xs), ('l', (-D, -33, 33, D)), ('r', (-D, -33, 33, D))):
        L = W if k in 'fb' else D
        if k != 'f': bar(v, S[k], -L, L, B, B + 8, 2.2, 1.); bar(v, S[k], -L, L, F + 26, F + 30, 1.8, 3., lo=.2, hi=.8); panel(v, S[k], -L, L, B + 8, F + 26, .4, 12., BOARD, 3.)          # 아래는 널
        else:
            for a, b in ((-W, -95), (95, W)): bar(v, S[k], a, b, B, B + 8, 2.2, 1.)
        bar(v, S[k], -L, L, H - 13, H - 4, 3.6, 7., lo=.05, hi=.7); bar(v, S[k], -L, L, H - 20, H - 16, 1.8, 9.)
        for u in us: zc = {'f': (u, D), 'b': (-u, -D), 'l': (-W, u), 'r': (W, -u)}[k]; pillar(v, *zc, B + 1, H, 6., TIMBER, u); q, m = block(v, zc[0] - 8.4, zc[0] + 8.4, B - 1, B + 4, zc[1] - 8.4, zc[1] + 8.4); shade(q, m, TOP, .55 + .3 * (q.Y > B + 3))
    stairs(v, 0, D + 26, 104, ((19, 15), (12.5, 15), (6, 15))); v.shut = (Y > H - 1) & (ax < W) & (az < D); return v
def chief_roof(): v = Vox((-204, 118, -152), (204, 252, 152), 4); return giwa(v, 196, 144, 139, 92, 106, inner=(158, 100), lift=13, flare=6, seed=6)
def gate():
    H = 136; v = Vox((-112, 0, -30), (112, H + 2, 30), 4); X, Y, Z = v.X, v.Y, v.Z; ax, az = np.abs(X), np.abs(Z)
    for sx in (-1, 1):
        for x in (57, 80): pillar(v, sx * x, 0, 8, H, 6.2 if x == 57 else 5.2, RED, sx * x, lo=.2, hi=.9); q = v.part(sx * x - 11, sx * x + 11, 0, 11, -11, 11); shade(q, (np.hypot(q.X - sx * x, q.Z) < 9.6 - .12 * q.Y) & (q.Y < 10) & ~q.on, ROCK + TOP, .42 + .3 * (q.Y > 8.6) + even(nd.gaussian_filter(q.rough, 2.)) * .06)
        wall = (np.abs(X - sx * 68.5) < 7) & (az < 4) & (Y < 113) & (Y > 8); planks(v, wall, Y, X + 200, 7., RED, sx * 1., lo=.1, hi=.7); q = wall & (np.abs(Y - 58) < 3.2) | (np.abs(X - sx * 68.5) < 7) & (az < 5) & (np.abs(Y - 58) < 3.2); wood(v, q, X, Y, RED, 7., lo=.0, hi=.5)
        d = (X * sx > 58) & (X * sx < 108) & (Z < -9.5) & (Z > -13.5) & (Y > 5) & (Y < 110); planks(v, d, Y, X * sx - 58, 10., [0x5a3529, 0x6d4230, 0x825039, 0x986143], sx * 3.)          # 안쪽으로 활짝 젖힌 문짝
        for y in (22, 56, 92): q = (X * sx > 59) & (X * sx < 106) & (Z < -9) & (Z > -14.6) & (np.abs(Y - y) < 2.6); shade(v, q, IRON, .45 + .25 * (Y > y + 1.2)); q = q & (Z < -13.6) & (((X * sx - 64) % 9.) < 2.1) & (np.abs(Y - y) < 1.1); shade(v, q, IRON, .95 + 0 * Y)
        e = np.hypot(X - sx * 99, Y - 64); shade(v, (e < 4.4) & (e > 2.4) & (Z < -13.4) & (Z > -15.6), IRON, .6 + .2 * (Y > 64))
    beam = (ax < 90) & (az < 5.4) & (Y > 112) & (Y < 122); wood(v, beam, X, Y, RED, 2., lo=.15, hi=.8); beam = (ax < 86) & (az < 4.4) & (Y > 126) & (Y < H); wood(v, beam, X, Y, RED, 3., lo=.15, hi=.8); mid = (ax < 84) & (az < 2.4) & (Y > 121) & (Y < 127); bars = mid & ((X + 200) % 9 < 4); wood(v, bars, Y, X, RED, 4.)
    for x in (-57, -20, 20, 57): m = (np.abs(X - x) < 5.5) & (az < 9.6 - .5 * np.abs(Y - 131)) & (Y > 121) & (Y < H); shade(v, m, [0x1f4a4c, 0x2c6562, 0x43857a, 0x6aa896], .5 + .2 * (np.abs(X - x) > 3.4) - .2 * (Y < 126))          # 청록 공포
    # 가운데 매단 청사초롱 둘
    v.shut = Y > H - 1; v.shut &= (ax < 84) & (az < 10); return v
def gate_roof(): v = Vox((-116, 114, -60), (116, 192, 60), 4); giwa(v, 105, 51, 136, 37, inner=(84, 6), lift=8, seed=9); return v
def board():
    H = 92; v = Vox((-70, 0, -20), (70, H + 2, 20), 4); X, Y, Z = v.X, v.Y, v.Z; ax = np.abs(X)
    for sx in (-1, 1): pillar(v, sx * 55, 0, 0, H, 5., TIMBER, sx * 3., sq=True); rockfoot(v, sx * 55, 0, 11, 8)
    m = (ax < 50) & (np.abs(Z) < 2.4) & (Y > 26) & (Y < 78); planks(v, m, X, Y - 26, 8.7, [0x8a5c38, 0xa06c42, 0xb57f50, 0xc79161], 2.)
    for y0, y1 in ((21, 27), (77, 84)): wood(v, (ax < 60) & (np.abs(Z) < 4.6) & (Y > y0) & (Y < y1), X, Y, TIMBER, y0 * 1.)
    paper = [0xc9ad84, 0xdec69c, 0xeedcb8, 0xf8ecd0]
    for n, (x, y, w, h, tilt) in enumerate(((-34, 51, 11, 15, .04), (-11, 54, 10, 13, -.05), (11, 49, 11, 16, .03), (34, 53, 10, 14, -.03))):          # 글자 없이 우두머리의 얼굴만 그린 방
        a = (X - x) + tilt * (Y - y); b = (Y - y) - tilt * (X - x); m = (np.abs(a) < w) & (np.abs(b) < h) & (Z > 0) & (Z < 3.5); shade(v, m, paper, .72 - .02 * np.abs(b) + .2 * (hsh(np.floor(a / 3), np.floor(b / 3), n) - .5), grain=.02); v.c[m & ((np.abs(a) > w - 1.1) | (np.abs(b) > h - 1.1))] *= .86; f = MONS[n]; h2, w2 = len(f), len(f[0]); i, j = np.floor(a + w2 / 2).astype(int), np.floor(h2 / 2 - b + 1).astype(int); ok = m & (i >= 0) & (i < w2) & (j >= 0) & (j < h2)
        T = np.array([[MARK[c] for c in row] for row in f], np.float32); C = T[np.clip(j, 0, h2 - 1), np.clip(i, 0, w2 - 1)]; k = ok & (C[..., 0] >= 0); v.c[k] = C[k]; q = m & (np.abs(a) < 1.3) & (np.abs(b - h + 2.4) < 1.3); v.on |= (np.abs(a) < 1.3) & (np.abs(b - h + 2.4) < 1.3) & (Z > 0) & (Z < 4.6); q = (np.abs(a) < 1.3) & (np.abs(b - h + 2.4) < 1.3) & (Z > 3.4) & (Z < 4.6); shade(v, q, [0xb23a2c, 0xe0604a], .6 + 0 * Y)
    v.shut = (Y > H - 1) & (ax < 60) & (np.abs(Z) < 5); return v
MARK = {'.': (-1, 0, 0), 'k': (52, 38, 40), 'r': (178, 64, 48), 'g': (130, 126, 150), 'w': (246, 236, 214), 'y': (226, 164, 60), 'b': (92, 116, 88), 'o': (196, 122, 62)}
MONS = [['..y.y.y..', '..yyyyy..', '..yryry..', '.ggggggg.', 'ggggggggg', 'gkkgggkkg', 'gkwgggkwg', 'ggggggggg', 'gggkkkggg', '.gkwwwkg.', '..ggggg..'], ['....k....', '...ooo...', '.ooooooo.', 'ooooooooo', '.kkkkkkk.', '.wkwwwkw.', '.wwwwwww.', '.wkkkkkw.', '..wwwww..', '.o.ooo.o.', 'o...o...o'], ['.....b...', 'o....b..o', 'oo...bboo', 'ooooooooo', 'okkoookko', 'kwkkokkwk', 'ookkkkkoo', '.oowwwoo.', '..owkwo..', '...ooo...', '.........'], ['kkkkkkkkk', '.kkkkkkk.', '..kkkkk..', '..wwwww..', '..krwrk..', '..wwwww..', '..wwkww..', '..kwwwk..', '.kkkkkkk.', 'kkkkkkkkk', 'kk.kkk.kk']]
def board_roof(): v = Vox((-78, 70, -34), (78, 124, 34), 4); giwa(v, 66, 26, 93, 19, inner=(50, 5), lift=4, flare=1.5, seed=11); return v

# ---- 초가지붕
THATCH = [0x553029, 0x663c2c, 0x8b5330, 0xa46232, 0xb86e34, 0xc47935, 0xcf8238, 0xde9442, 0xf0a446, 0xf8b14c, 0xfbc56b]
FZ = ([0, .02, .065, .167, .30, .444, .583, .722, .861, 1], [0, .06, .086, .193, .333, .479, .611, .753, .877, 1]); FX = ([0, .5, 2.5, 5.5, 10, 13, 16, 20, 24, 28, 33, 38.5, 47, 60, 138], [0, .11, .185, .26, .333, .407, .48, .556, .63, .70, .778, .85, .926, .963, 1])
def thatch(v, a, b, y0, rise, inner=None, seed=1, tie=34., rows=33., thick=12., cap=True, u0=0.):
    """초가지붕: 크기표의 초가집과 같은 꼴과 빛깔을 아무 크기로. a, b 처마의 반폭과 반깊이, y0 처마 끝의 높이, rise 용마루까지. 새끼줄을 그물로 매고 용마루에는 엮은 용마름을 덮는다"""
    r = np.random.default_rng(seed); X, Z = np.meshgrid(v.X[:, 0, 0], v.Z[0, 0], indexing='ij'); ax, az = np.abs(X), np.abs(Z); Y = v.Y; ex = lambda q: np.asarray(q)[:, None, :]; wide = lambda q: np.broadcast_to(ex(q), v.n); k = rise / 81
    wob = nd.gaussian_filter1d(r.random(v.n[0]), 5)[:, None] * 0; plan = ((ax / a) ** 7 + (az / b) ** 7) ** (1 / 7); df, ds = b - az, a - ax; hz = np.interp(df / b, *FZ) * rise; hx = np.interp(ds / k, *FX) * rise; q = .20 / k; H = -np.logaddexp(-q * hx, -q * hz) / q + .69 / q * .9; H = np.minimum(H, np.minimum(hx, hz) + .5); side = hx < hz; along = np.where(side, Z, X); d = np.minimum(df, ds)
    inside = plan < 1; soft = even(nd.gaussian_filter(r.random(X.shape), 11)); base = y0 + H + soft * .55
    # 비탈을 따라 잰 길이: 높이와 처마에서 들어온 거리로 어림한다
    qz = np.linspace(0, 1, 400); Lz = np.concatenate([[0], np.cumsum(np.hypot(np.diff(qz) * b, np.diff(np.interp(qz, *FZ)) * rise))]); qx = np.linspace(0, 138 * k, 600); Lx = np.concatenate([[0], np.cumsum(np.hypot(np.diff(qx), np.diff(np.interp(qx / k, *FX)) * rise))]); hh = np.linspace(0, 1, 300) * rise
    toL = lambda h, q, L, f: np.interp(h, f, L); L = np.where(side, np.interp(H, np.interp(qx / k, *FX) * rise + np.arange(600) * 1e-6, Lx), np.interp(H, np.interp(qz, *FZ) * rise + np.arange(400) * 1e-6, Lz)); top = Lz[-1]
    n = max(1, round((top - 20) / rows)); gap = (top - 6) / n; at = L / gap; row = np.floor(at + .02); f = at + .02 - row; rope = (np.abs(L - np.round(at) * gap) < 2.1) & (np.round(at) > 0) & (np.round(at) < n + 1); lean = 1 - .20 * np.clip(L / top, 0, 1); uu = (along + u0) / (tie * lean); du = (uu - np.round(uu)) * tie * lean; cord = (np.abs(du) < 1.7) & (L > 6); knot = (np.hypot(du, L - np.round(at) * gap) < 4.7) & (np.round(at) > 0) & (np.round(at) <= n)
    # 짚 가닥: 줄마다 빛깔이 다르고, 매인 줄 바로 위는 짙고 가운데는 밝다
    c = np.floor(along / 1.25 + np.where(L > gap, .5, 0) + soft * 1.2); g1, g2 = hsh(c, row, 1.), hsh(c, np.floor(L / 9 + hsh(c, 4.) * 6), 2.); g3 = hsh(np.floor(c / 3), np.floor(L / 15 + hsh(np.floor(c / 3), 7.) * 4), 3.); body = np.interp(f, [0, .10, .34, .62, .88, 1], [.20, .30, .55, .72, .66, .42]); tone = body + (g1 - .5) * .30 + (g2 - .5) * .26 + (g3 - .5) * .24 + soft * .03
    C = pick(THATCH, np.clip(tone, .02, .999)); near = (np.abs(L - np.round(at) * gap) < 3.4) & (np.round(at) > 0) & (np.round(at) <= n) & (L < np.round(at) * gap); C[near & ~rope] = rgb(THATCH[0]); C[(np.abs(du) < 2.8) & (L > 6) & ~cord] = rgb(THATCH[1])
    C[cord] = pick(THATCH[6:], .18 + .75 * hsh(np.floor((L + du * 1.6) / 3.2) % 2, 1.) * 1.)[cord] if False else np.where((np.floor((L + du * 1.7) / 2.6) % 2 == 0)[..., None], rgb(0xfbc56b), rgb(0xdc9140))[cord]; q = L - np.round(at) * gap; C[rope] = np.where((q > .6)[..., None], rgb(0xfbc56b), np.where((q > -.9)[..., None], rgb(0xf0a446), rgb(0xb06a34)))[rope]; C[knot] = np.where(((np.floor(du / 1.7) + np.floor(q / 1.7)) % 2 == 0)[..., None], rgb(0xfbc56b), rgb(0xd98f42))[knot]
    T = base + (cord | rope) * 1.3 + knot * 1.2 + (hsh(np.floor(c / 3), np.floor(L / 21), 8.) - .5) * 1.5 * ~(cord | rope | knot)
    if cap:          # 용마름: 용마루를 따라 짚을 엮어 덮은 띠
        w = 11 * min(1, k); m = (az < w + 1.5 * hsh(np.floor(X / 2), 5.)) & (base > y0 + rise * .80) & (ax < a - 30 * k); ch = (X + az * .9) / 5.2; C = np.where(m[..., None], pick(THATCH, .50 + .34 * np.sin(ch * 6.283) + .20 * (hsh(np.floor(ch), np.sign(Z), 3.) - .5) - .28 * (az > w - 1.6) + .10 * (az < 2)), C); T = np.where(m, base + 2.6 - .10 * az + .5 * np.sin(ch * 6.283), T)
    hang = thick + 4.5 * hsh(c, 5.) * (d < 9) + 3. * hsh(np.floor(c / 4), 6.) * (d < 9); lo = np.where(d < 9, y0 + rise * .10 - hang + .16 * d, base - thick - 1); lo = np.minimum(lo, T - 4); m = ex(inside) & (Y < ex(T)) & (Y > ex(lo)); paint(v, m, C[:, None, :])
    fr = m & ex(d < 9) & (Y < y0 + rise * .10 + 3); g = np.clip((Y - ex(lo)) / 15, 0, 1); tt = .16 + .50 * g + wide((g1 - .5) * .42 + (g3 - .5) * .2); shade(v, fr, THATCH, np.clip(tt, .02, .92), grain=0.); un = m & ex(d >= 7) & (Y < ex(lo + 2.2)); paint(v, un, pick(THATCH[:4], .1 + .75 * hsh(c, np.floor(L / 12)))[:, None, :])
    # 처마 밑의 서까래: 다듬지 않은 통나무
    ka = np.floor(along / 17.) + .5; dr = along - ka * 17. - 1.2 * (hsh(ka, 1.) - .5); R = 3.1; log = (np.abs(dr) < R) & (d > 7); lw = lo + 1 - np.where(log, 2. + np.sqrt(np.maximum(0, R * R - dr * dr)), 0); m = ex(inside & log) & (Y <= ex(lo + 1)) & (Y > ex(lw)); paint(v, m, pick(TIMBER, .3 + .4 * hsh(np.floor(dr), ka))[:, None, :]); e = m & ex(d < 8.4); shade(v, e, END, .55 + 0 * Y)
    if inner: paint(v, ex((ax < inner[0]) & (az < inner[1])) & (Y < ex(base - 4)) & (Y > y0 - 6) & ~v.on, rgb(DARK))
    v.T0, v.lo_, v.top_ = base, lo, T; return v
PLUM = [0x7c2f22, 0x9c3f26, 0xbb532c, 0xd46a35, 0xe88848]; CREAM = [0xb99a72, 0xd2b68b, 0xe6cfa6, 0xf4e2be]; GREEN = [0x34462f, 0x47603a, 0x5f7a45, 0x7f9552, 0xa3ad62]; PALE = [0x9aa35c, 0xb9bd74, 0xd3d08d, 0xe8e2ab, 0xf4efc6]
def bottle(v, x, y, z, r, cols, tall=1.):
    """물약 병: 둥근 몸, 가는 목, 마개"""
    v = v.part(x - r - 2, x + r + 2, y - 1, y + r * 3.2 * tall + 1, z - r - 2, z + r + 2); v.clay(v.ell((x, y + r * .95, z), (r, r, r)), cols, bias=.1, deep=1.1, blot=0, grain=0, gloss=1); v.clay(v.rod(y + r * 1.6, y + r * 2.5 * tall, r * .36, r * .36, c=(x, z)), cols, bias=.2, blot=0, grain=0, gloss=1); v.put(v.rod(y + r * 2.4 * tall, y + r * 2.9 * tall, r * .46, r * .42, c=(x, z)), [0x8a5a34, 0xb07a46])
RUBY = [0x5e1018, 0x8c1a22, 0xc02a30, 0xe85046, 0xffa088]; JADE = [0x123c2a, 0x1c6040, 0x2f8f58, 0x5cc07a, 0xb0ecb0]; SKY = [0x14305e, 0x1f4c92, 0x3a78cc, 0x66aaf0, 0xb8e0ff]
def scroll(v, x, y, z, w, cols=CREAM, tie=0xb23a2c, along='x'):
    """말아 둔 두루마리"""
    v = v.part(x - w - 4, x + w + 4, y - 1, y + 7, z - w - 4, z + w + 4); a, b = (v.X - x, v.Z - z) if along == 'x' else (v.Z - z, v.X - x); d = np.hypot(b, v.Y - y - 2.4); m = (np.abs(a) < w) & (d < 2.6); shade(v, m, cols, .62 - b * .1 + (v.Y - y - 2.4) * .1); shade(v, m & (np.abs(a) > w - 1.1), cols, .3 + .5 * ((d % 1.6) < .8)); v.c[m & (np.abs(a) < 1.6)] = rgb(tie)
def crate(v, x, y, z, w, h, d, cols=BOARD, id=0.):
    """뚜껑 없는 나무 상자"""
    v = v.part(x - w - 1, x + w + 1, y - 1, y + h + 2, z - d - 1, z + d + 1); m = (np.abs(v.X - x) < w) & (np.abs(v.Z - z) < d) & (v.Y > y) & (v.Y < y + h); q = np.where(np.abs(v.Z - z) > d - 2, v.X, v.Z); planks(v, m, q, v.Y - y, 5.5, cols, id); v.cut((np.abs(v.X - x) < w - 1.6) & (np.abs(v.Z - z) < d - 1.6) & (v.Y > y + 2) & (v.Y < y + h + 1))
def cloth(v, x, y, z, w, r, cols, along='z'):
    """필로 만 옷감"""
    v = v.part(x - max(w, r) - 1, x + max(w, r) + 1, y - 1, y + 2 * r + 1, z - max(w, r) - 1, z + max(w, r) + 1); a, b = (v.Z - z, v.X - x) if along == 'z' else (v.X - x, v.Z - z); d = np.hypot(b, v.Y - y - r); m = (np.abs(a) < w) & (d < r); shade(v, m, cols, .6 + (v.Y - y - r) / r * .22 - b / r * .1); shade(v, m & (np.abs(a) > w - 1.1), cols, .25 + .6 * ((d % 2.) < 1.))
def basket_of(v, x, y, z, r, h, fill, n, cols, size=3.4, seed=1, weave=True):
    """소쿠리에 담은 것"""
    v = v.part(x - r - 3, x + r + 3, y - 1, y + h + size * 3 + 3, z - r - 3, z + r + 3); m = v.lathe([(y, r * .62, r * .62), (y + h * .4, r * .88, r * .88), (y + h, r, r)], c=(x, z)); a = np.arctan2(v.X - x, v.Z - z) * r; shade(v, m, [0x7a4a26, 0xa06a34, 0xc48a46, 0xe0ac60, 0xf2c67c], .34 + .34 * ((np.floor(a / 2.2) + np.floor((v.Y - y) / 1.8)) % 2) + .2 * (v.Y > y + h - 1.6)); v.cut(v.lathe([(y + h * .5, r * .78, r * .78), (y + h + 1, r * .88, r * .88)], c=(x, z))); g = np.random.default_rng(seed)
    for i in range(n):
        t = i * 2.4; q = r * .66 * np.sqrt((i + .3) / n); v.clay(v.ell((x + np.sin(t) * q, y + h * .72 + size * .5 + (1 - q / r) * size * .8, z + np.cos(t) * q), (size, size * .88, size)), cols, bias=.06 + (g.random() - .5) * .12, deep=1.1, blot=0, grain=0, gloss=.2)
        if fill == 'gam': v.put(v.ell((x + np.sin(t) * q, y + h * .72 + size * 1.28 + (1 - q / r) * size * .8, z + np.cos(t) * q), (size * .5, size * .25, size * .5)), [0x4a461e, 0x625e28])
GAM = [0x8a2c10, 0xa83e14, 0xc2521a, 0xd26624, 0xe88a48]
def gourds(v, spots, seed=3):
    """지붕에 얹힌 박과 넝쿨. spots: [x, z, 반지름]. 지붕 윗면(v.top_)에 앉힌다"""
    r = np.random.default_rng(seed); X0, Z0 = v.lo[0], v.lo[2]; at = lambda x, z: v.top_[int(np.clip(x - X0, 0, v.n[0] - 1)), int(np.clip(z - Z0, 0, v.n[2] - 1))]; path = []
    for (x0, z0, _), (x1, z1, _) in zip(spots, spots[1:]):
        for t in np.linspace(0, 1, 26): path.append((x0 + (x1 - x0) * t + 5 * np.sin(t * 9 + x0), z0 + (z1 - z0) * t + 4 * np.sin(t * 7 + z0)))
    P = [(x, at(x, z) + .8, z) for x, z in path]
    near = lambda x, y, z, k: v.part(x - k, x + k, y - k, y + k, z - k, z + k)
    for a, b in zip(P, P[1:]): q = near(*a, 8); q.put(q.cap(a, b, 1.05), [0x4a5a30, 0x5f7038])
    for i, (x, y, z) in enumerate(P[::3]):          # 넓은 잎
        t = r.random() * 6.283; cx, cz = x + np.sin(t) * 5, z + np.cos(t) * 5; cy = at(cx, cz) + 2.; q = near(cx, cy, cz, 11); dx, dz = q.X - cx, q.Z - cz; d = np.hypot(dx, dz); R = (5.4 + r.random() * 2.4) * (.80 + .20 * np.cos(5 * (np.arctan2(dz, dx) - t))); slope = (at(cx, cz + 3) - at(cx, cz - 3)) / 6; m = (d < R) & (np.abs(q.Y - cy - slope * dz + d * .12) < 1.); shade(q, m, GREEN, .42 + .3 * hsh(i, 1.) + .18 * (d < R * .5) - .2 * (np.abs(dx * np.sin(t) + dz * np.cos(t)) < .7))
    for x, z, R in spots:
        if R: y = at(x, z) + R * .62; q = near(x, y, z, R + 5); q.clay(q.ell((x, y, z), (R, R * .86, R)), PALE, bias=.05, deep=.95, blot=.05, grain=0, gloss=.2); q.put(q.cap((x, y + R * .8, z), (x + 1.5, y + R * .8 + 3, z), 1., .7), [0x5f6a34, 0x7a8440])
def little_gourd(v, x, y, z, s=1.):
    """처마에 매단 조롱박"""
    v = v.part(x - 6, x + 6, y - 24 * s, y + 1, z - 6, z + 6); v.put(v.cap((x, y, z), (x, y - 9 * s, z), .55), [0xb87632, 0xdb9a45]); v.clay(v.ell((x, y - 11.5 * s, z), (2.7 * s, 2.7 * s, 2.7 * s)) | v.ell((x, y - 17 * s, z), (4.1 * s, 4.1 * s, 4.1 * s)), [0x8a4f22, 0xb36f2c, 0xd0913f, 0xe6b05a, 0xf6cf82], bias=.08, blot=0, grain=0, gloss=.3)
def shop():
    W, D, H = 128, 84, 112; v = Vox((-140, 0, -92), (140, H + 2, 152), 4); X, Y, Z = v.X, v.Y, v.Z; ax, az = np.abs(X), np.abs(Z); S = sides(W, D); room = (ax < W) & (az < D) & (Y < H); plaster(v, room, MUD, 7)
    base = (ax < W + 2.5) & (az < D + 2.5) & (Y < 14) & ~((np.abs(X - 60) < 30) & (Z > 0)); stones(v, base & ((ax > W - 6) | (az > D - 6)), np.where(az > D - 6, X, Z)); lip = base & (Y > 12.4); v.c[lip] = v.c[lip] * .5 + rgb(0x9a8c94) * .5
    # 트인 가게: 안쪽 벽의 선반 세 단
    x0, x1, sill, head = -118, -6, 32, 92; hole = (X > x0) & (X < x1) & (Y > sill) & (Y < head) & (Z > -8) & (Z < D + 4); v.cut(hole); back = nd.binary_dilation(hole) & v.on; plaster(v, back & (Z < D - 3), ROOM, 3); q = (X > x0) & (X < x1) & (Y > sill - 1.4) & (Y < sill + .5) & (Z > -8) & (Z < D); planks(v, q, X, Z + 90, 9., BOARD, 4.)
    for n, y in enumerate((sill + 2, sill + 21, sill + 40)):
        if n: beam(v, x0, x1, y - 2.5, y + .1, -8, 9, OAK, y * 1.)
        r = np.random.default_rng(20 + n); x = x0 + 8
        while x < x1 - 7:
            k = r.integers(0, 6); R = 3.6 + r.random() * 1.6; z = -1 + r.random() * 2
            if k < 3: bottle(v, x, y, z, R, (RUBY, JADE, SKY)[k], 1.); x += R * 2 + 1.5
            elif k == 3: q = v.part(x - 6, x + 6, y - 1, y + 13, z - 6, z + 6); q.clay(q.ell((x, y + 5, z), (5, 5.4, 5)), [0x3f2218, 0x5e3522, 0x84502f, 0xa86c40], bias=.05, gloss=.4); q.put(q.rod(y + 9.4, y + 11.4, 3.8, 3.6, c=(x, z)), LID[2:]); x += 11.5
            elif k == 4: [scroll(v, x + 1, y + j * 4.4, z, 5.4, CREAM, (0xb23a2c, 0x2d5a9a, 0x3f7a4a)[j % 3], 'z') for j in range(2)]; x += 8
            else: cloth(v, x + 1, y, z, 6.5, 4.6, [[0x6a2430, 0x943444, 0xc0505a, 0xde8080], [0x233c66, 0x345a92, 0x5480bc, 0x86aadc], [0x7a5a1c, 0xa9802c, 0xd4a844, 0xf0cc74]][r.integers(0, 3)]); x += 11
    # 문틀과 기둥, 문
    leaf(v, S['f'], 60, 1, 'door', 56); bar(v, S['f'], 28, 92, 82, 87, 3.); bar(v, S['f'], x0 - 4, x1 + 4, head, head + 6, 3.4, 2.); bar(v, S['f'], x0 - 4, x1 + 4, sill - 6, sill, 4.4, 3.); panel(v, S['f'], x0, x1, 14, sill - 6, 1., 11., BOARD, 1.)
    for k, us in (('f', (-W + 5, 1, 27, 93, W - 5)), ('b', (-W + 5, -62, 0, 62, W - 5)), ('l', (-D + 5, 0, D - 5)), ('r', (-D + 5, 0, D - 5))):
        L = W if k in 'fb' else D; bar(v, S[k], -L, L, H - 14, H - 5, 3.4, 5., lo=.05, hi=.65)
        for u in us: bar(v, S[k], u - 5, u + 5, 12 if k != 'f' or abs(u - 60) > 40 else 0, H - 5, 3., u)
        if k != 'f': bar(v, S[k], -L, L, 50, 54, 1.6, 6.)
    leaf(v, S['b'], -31, 58, 'window'); leaf(v, S['b'], 31, 58, 'window'); leaf(v, S['r'], 40, 58, 'window'); leaf(v, S['l'], -40, 58, 'window')
    # 감빛 줄무늬 차양: 벽에서 앞으로 내려오며 가운데가 조금 처진다
    t = (Z - D) / 58; cx = (X - (x0 + x1) / 2) / 62; yy = 104 - 22 * t - 2.6 * np.sin(np.clip(t, 0, 1) * 3.14) + 1.2 * cx ** 2; m = (np.abs(cx) < 1) & (t > 0) & (t < 1.02) & (np.abs(Y - yy) < 1.1); stripe = np.floor((X - x0 + 6) / 15.5) % 2 == 0; tone = .62 + .16 * np.sin(np.clip(t, 0, 1) * 3.4) + .05 * np.sin(X * .8); shade(v, m & stripe, PLUM, tone, grain=.03); shade(v, m & ~stripe, CREAM, tone, grain=.03)
    fr = (np.abs(cx) < 1) & (np.abs(Z - D - 58) < 1.1) & (Y < 82.6 + 1.2 * cx ** 2) & (Y > 76.6 + 1.2 * cx ** 2 + 2.6 * np.abs(np.sin((X - x0 + 6) / 15.5 * 3.14159)) ** .5 * -1 + 2.6); shade(v, fr & stripe, PLUM, .5 + 0 * Y); shade(v, fr & ~stripe, CREAM, .5 + 0 * Y)
    for x in (x0 - 3, x1 + 3): pillar(v, x, D + 56, 0, 84, 2.6, OAK, x * 1.); rockfoot(v, x, D + 56, 6, 5)
    beam(v, x0 - 3, x1 + 3, 78, 81.4, D + 53.7, D + 57.3, OAK, 3.)
    for x in (104, 111, 119): little_gourd(v, x, 104, D + 14 + (x % 3), .8 + .1 * (x % 3))
    v.shut = (Y > H - 1) & (ax < W) & (az < D); return v
def shop_roof(): v = Vox((-160, 84, -118), (160, 236, 118), 4); thatch(v, 154, 112, 101, 104, inner=(128, 84), seed=5); gourds(v, [(-96, 44, 0), (-70, 38, 11), (-42, 52, 9), (-20, 30, 0), (8, 40, 12.5), (34, 22, 8), (62, 34, 10), (84, 50, 0)]); return v
def stand():
    """잡화점의 좌판(너비 2.4m, 깊이 0.9m): 물약, 두루마리, 감 소쿠리, 짚신"""
    v = Vox((-50, 0, -20), (50, 52, 20), 5); X, Y, Z = v.X, v.Y, v.Z; ax, az = np.abs(X), np.abs(Z); T = 26; m = (ax < 48) & (az < 18) & (Y > T - 3) & (Y < T); planks(v, m, X, Z + 40, 6.2, OAK[1:], 2.)
    for x in (-43, 0, 43):
        for z in (-14, 14): wood(v, (np.abs(X - x) < 2.4) & (np.abs(Z - z) < 2.4) & (Y < T - 2), Y, X + 90, OAK[:4], x + z * 1.)
    wood(v, (ax < 46) & (np.abs(az - 14) < 1.5) & (np.abs(Y - 9) < 1.6), X, Y, OAK[:4], 6.); m = (ax < 47) & (Z > 15.6) & (Z < 18.8) & (Y < T + .5) & (Y > 9 + 1.6 * np.sin(X * .35)); shade(v, m, PLUM, .55 + .16 * np.sin(X * .35 + 1.2), grain=.03); shade(v, m & (Y > T - 4), CREAM, .6 + 0 * Y); shade(v, m & (np.hypot(X, Y - 17) < 4.6), CREAM, .66 + 0 * Y); shade(v, m & (np.hypot(X, Y - 17) < 2.6), PLUM, .75 + 0 * Y)
    for i, x in enumerate((-42, -34.5, -27)): bottle(v, x, T, 9, 3.6, (RUBY, SKY, JADE)[i]); bottle(v, x + 2, T, -1, 3.9, (SKY, JADE, RUBY)[i]); bottle(v, x, T, -11, 4.2, (JADE, RUBY, SKY)[i], 1.1)
    for j in range(3): scroll(v, -11, T + (j == 2) * 4.2, -5 + j * 5 - (j == 2) * 7.4, 7.4, CREAM, (0xb23a2c, 0x2d5a9a, 0x3f7a4a)[j])
    scroll(v, -10, T, 9, 7.4, CREAM, 0xb23a2c); basket_of(v, 12, T, 2, 11.5, 7.5, 'gam', 9, GAM, 4.1)
    for x, z in ((30, 9), (38, 9)): v.clay(v.ell((x, T + 1, z), (3., 2.4, 6.2)), [0x8a5426, 0xb87632, 0xdb9a45, 0xf2b765], bias=.05); v.put(v.ell((x, T + 2.6, z - 1), (1.7, 1.4, 3.4)), [0x3a2624, 0x4a2f29])          # 짚신 한 켤레
    v.clay(v.ell((34, T + 6, -7), (7.4, 6.6, 7.4)), [0x3f2218, 0x5e3522, 0x84502f, 0xa86c40], bias=.05, gloss=.4); v.put(v.rod(T + 11.4, T + 14, 6., 5.6, c=(34, -7)), LID[2:]); return v
HIGH = {'store_roof', 'chief_roof', 'gate_roof', 'board_roof', 'shop_roof'}          # 땅에 닿지 않는 것
ALL = {n: (globals()[n], .025) for n in ('store', 'store_roof', 'chief', 'chief_roof', 'gate', 'gate_roof', 'board', 'board_roof', 'shop', 'shop_roof', 'stand')}
FAR = dict(shop=2, shop_roof=2, stand=1, store=2, store_roof=2, chief=2, chief_roof=2, gate=2, gate_roof=2, board=1, board_roof=1); EASE = dict(shop_roof=1, stand=1, store_roof=1, chief_roof=1, gate_roof=1, board_roof=1); TINT = {}; SHADY = {}
