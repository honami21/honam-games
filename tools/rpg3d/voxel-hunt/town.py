"""마을의 집(크기표에 없는 것). 크기는 레퍼런스 크기표와 배치도(tools/rpg3d/voxel-hunt/plan.py)를 따른다: 한 칸 2.5cm, 문 80칸, 주인공 72칸."""
from craft import *
from craft import hsh, nd, rgb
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
def heap(X, Z, a, b, rise, tie, rows, cx=0., cz=0., turn=False):
    """초가지붕 한 덩이의 높이와, 짚이 흐르는 길이. turn 이면 용마루가 앞뒤로 간다"""
    X, Z = X - cx, Z - cz; X, Z = (Z, X) if turn else (X, Z); ax, az = np.abs(X), np.abs(Z); k = rise / 81; plan = ((ax / a) ** 7 + (az / b) ** 7) ** (1 / 7); df, ds = b - az, a - ax; hz = np.interp(df / b, *FZ) * rise; hx = np.interp(ds / k, *FX) * rise; q = .20 / k; H = -np.logaddexp(-q * hx, -q * hz) / q + .69 / q * .9; H = np.minimum(H, np.minimum(hx, hz) + .5); side = hx < hz
    qz = np.linspace(0, 1, 400); Lz = np.concatenate([[0], np.cumsum(np.hypot(np.diff(qz) * b, np.diff(np.interp(qz, *FZ)) * rise))]); qx = np.linspace(0, 138 * k, 600); Lx = np.concatenate([[0], np.cumsum(np.hypot(np.diff(qx), np.diff(np.interp(qx / k, *FX)) * rise))])          # 비탈을 따라 잰 길이
    L = np.where(side, np.interp(H, np.interp(qx / k, *FX) * rise + np.arange(600) * 1e-6, Lx), np.interp(H, np.interp(qz, *FZ) * rise + np.arange(400) * 1e-6, Lz)); top = Lz[-1]; n = max(1, round((top - 20) / rows)); one = np.ones_like(H)
    return dict(H=np.where(plan < 1, H, -99), inside=plan < 1, along=np.where(side, Z, X) + side * 500., d=np.minimum(df, ds), L=L, top=one * top, n=one * n, X=X, az=az, rise=one * rise, cap=(ax < a - 30 * k) * 1., k=one * k)
def thatch(v, a, b, y0, rise, inner=None, seed=1, tie=34., rows=33., thick=12., more=()):
    """초가지붕: 크기표의 초가집과 같은 꼴과 빛깔을 아무 크기로. a, b 처마의 반폭과 반깊이, y0 처마 끝의 높이, rise 용마루까지. 새끼줄을 그물로 매고 용마루에는 엮은 용마름을 덮는다. more: 이어지는 날개채 지붕 [cx, cz, a, b, rise, 용마루가 앞뒤로 가는지]"""
    r = np.random.default_rng(seed); X, Z = np.meshgrid(v.X[:, 0, 0], v.Z[0, 0], indexing='ij'); Y = v.Y; ex = lambda q: np.asarray(q)[:, None, :]; wide = lambda q: np.broadcast_to(ex(q), v.n); M = heap(X, Z, a, b, rise, tie, rows)
    for cx, cz, a2, b2, r2, turn in more: N = heap(X, Z, a2, b2, r2, tie, rows, cx, cz, turn); w = N['H'] > M['H']; d = np.maximum(np.where(M['inside'], M['d'], -9), np.where(N['inside'], N['d'], -9)); M = {k: np.where(w, N[k], M[k]) for k in M}; M['d'] = d; M['inside'] = M['H'] > -50
    H, inside, along, d, L, top, n, k = (M[q] for q in ('H', 'inside', 'along', 'd', 'L', 'top', 'n', 'k')); soft = even(nd.gaussian_filter(r.random(X.shape), 11)); base = y0 + H + soft * .55
    gap = (top - 6) / n; at = L / gap; row = np.floor(at + .02); f = at + .02 - row; tier = np.round(at); q = L - tier * gap; tied = (tier > 0) & (tier <= n); rope = (np.abs(q) < 2.1) & tied; lean = 1 - .20 * np.clip(L / top, 0, 1); uu = along / (tie * lean); du = (uu - np.round(uu)) * tie * lean; cord = (np.abs(du) < 1.7) & (L > 6); knot = (np.hypot(du, q) < 4.7) & tied
    # 짚 가닥: 줄마다 빛깔이 다르고, 매인 줄 바로 위는 짙고 가운데는 밝다
    c = np.floor(along / 1.25 + np.where(L > gap, .5, 0) + soft * 1.2); g1, g2 = hsh(c, row, 1.), hsh(c, np.floor(L / 9 + hsh(c, 4.) * 6), 2.); g3 = hsh(np.floor(c / 3), np.floor(L / 15 + hsh(np.floor(c / 3), 7.) * 4), 3.); body = np.interp(f, [0, .10, .34, .62, .88, 1], [.20, .30, .55, .72, .66, .42]); tone = body + (g1 - .5) * .30 + (g2 - .5) * .26 + (g3 - .5) * .24 + soft * .03
    C = pick(THATCH, np.clip(tone, .02, .999)); C[(np.abs(q) < 3.4) & tied & (q < 0) & ~rope] = rgb(THATCH[0]); C[(np.abs(du) < 2.8) & (L > 6) & ~cord] = rgb(THATCH[1])
    C[cord] = np.where((np.floor((L + du * 1.7) / 2.6) % 2 == 0)[..., None], rgb(0xfbc56b), rgb(0xdc9140))[cord]; C[rope] = np.where((q > .6)[..., None], rgb(0xfbc56b), np.where((q > -.9)[..., None], rgb(0xf0a446), rgb(0xb06a34)))[rope]; C[knot] = np.where(((np.floor(du / 1.7) + np.floor(q / 1.7)) % 2 == 0)[..., None], rgb(0xfbc56b), rgb(0xd98f42))[knot]
    T = base + (cord | rope) * 1.3 + knot * 1.2 + (hsh(np.floor(c / 3), np.floor(L / 21), 8.) - .5) * 1.5 * ~(cord | rope | knot)
    az, side = M['az'], np.sign(Z); w = 11 * np.minimum(1, k); m = (az < w + 1.5 * hsh(np.floor(M['X'] / 2), 5.)) & (H > M['rise'] * .80) & (M['cap'] > 0); ch = (M['X'] + az * .9) / 5.2; C = np.where(m[..., None], pick(THATCH, .50 + .34 * np.sin(ch * 6.283) + .20 * (hsh(np.floor(ch), side, 3.) - .5) - .28 * (az > w - 1.6) + .10 * (az < 2)), C); T = np.where(m, base + 2.6 - .10 * az + .5 * np.sin(ch * 6.283), T)          # 용마름: 용마루를 따라 짚을 엮어 덮은 띠
    hang = thick + 4.5 * hsh(c, 5.) * (d < 9) + 3. * hsh(np.floor(c / 4), 6.) * (d < 9); lo = np.where(d < 9, y0 + rise * .10 - hang + .16 * d, base - thick - 1); lo = np.minimum(lo, T - 4); m = ex(inside) & (Y < ex(T)) & (Y > ex(lo)); paint(v, m, C[:, None, :])
    fr = m & ex(d < 9) & (Y < y0 + rise * .10 + 3); g = np.clip((Y - ex(lo)) / 15, 0, 1); tt = .16 + .50 * g + wide((g1 - .5) * .42 + (g3 - .5) * .2); shade(v, fr, THATCH, np.clip(tt, .02, .92), grain=0.); un = m & ex(d >= 7) & (Y < ex(lo + 2.2)); paint(v, un, pick(THATCH[:4], .1 + .75 * hsh(c, np.floor(L / 12)))[:, None, :])
    # 처마 밑의 서까래: 다듬지 않은 통나무
    ka = np.floor(along / 17.) + .5; dr = along - ka * 17. - 1.2 * (hsh(ka, 1.) - .5); R = 3.1; log = (np.abs(dr) < R) & (d > 7); lw = lo + 1 - np.where(log, 2. + np.sqrt(np.maximum(0, R * R - dr * dr)), 0); m = ex(inside & log) & (Y <= ex(lo + 1)) & (Y > ex(lw)); paint(v, m, pick(TIMBER, .3 + .4 * hsh(np.floor(dr), ka))[:, None, :]); e = m & ex(d < 8.4); shade(v, e, END, .55 + 0 * Y)
    for x0, x1, z0, z1 in (() if not inner else inner if isinstance(inner[0], tuple) else [(-inner[0], inner[0], -inner[1], inner[1])]): paint(v, ex((X > x0) & (X < x1) & (Z > z0) & (Z < z1)) & (Y < ex(base - 4)) & (Y > y0 - 6) & ~v.on, rgb(DARK))
    v.T0, v.lo_, v.top_ = base, lo, T; return v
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
def shop():
    W, D, H = 128, 84, 112; v = Vox((-140, 0, -92), (140, H + 2, 152), 4); X, Y, Z = v.X, v.Y, v.Z; ax, az = np.abs(X), np.abs(Z); S = sides(W, D); room = (ax < W) & (az < D) & (Y < H); plaster(v, room, MUD, 7)
    base = (ax < W + 2.5) & (az < D + 2.5) & (Y < 14) & ~((np.abs(X - 4) < 30) & (Z > 0)); stones(v, base & ((ax > W - 6) | (az > D - 6)), np.where(az > D - 6, X, Z)); lip = base & (Y > 12.4); v.c[lip] = v.c[lip] * .5 + rgb(0x9a8c94) * .5
    # 트인 가게: 안쪽 벽의 선반 세 단
    x0, x1, sill, head = -118, -36, 32, 92; hole = (X > x0) & (X < x1) & (Y > sill) & (Y < head) & (Z > -8) & (Z < D + 4); v.cut(hole); back = nd.binary_dilation(hole) & v.on; plaster(v, back & (Z < D - 3), ROOM, 3); q = (X > x0) & (X < x1) & (Y > sill - 1.4) & (Y < sill + .5) & (Z > -8) & (Z < D); planks(v, q, X, Z + 90, 9., BOARD, 4.)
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
    leaf(v, S['f'], 4, 1, 'door', 56); leaf(v, S['f'], 79, 50, 'window'); bar(v, S['f'], -28, 36, 82, 87, 3.); bar(v, S['f'], 38, W - 6, 42, 46, 1.8, 4.); bar(v, S['f'], x0 - 4, x1 + 4, head, head + 6, 3.4, 2.); bar(v, S['f'], x0 - 4, x1 + 4, sill - 6, sill, 4.4, 3.); panel(v, S['f'], x0, x1, 14, sill - 6, 1., 11., BOARD, 1.)
    for k, us in (('f', (-W + 5, -31, 38, W - 5)), ('b', (-W + 5, -62, 0, 62, W - 5)), ('l', (-D + 5, 0, D - 5)), ('r', (-D + 5, 0, D - 5))):
        L = W if k in 'fb' else D; bar(v, S[k], -L, L, H - 14, H - 5, 3.4, 5., lo=.05, hi=.65)
        for u in us: bar(v, S[k], u - 5, u + 5, 12 if k != 'f' or abs(u - 4) > 40 else 0, H - 5, 3., u)
        if k != 'f': bar(v, S[k], -L, L, 50, 54, 1.6, 6.)
    leaf(v, S['b'], -31, 58, 'window'); leaf(v, S['b'], 31, 58, 'window'); leaf(v, S['r'], 40, 58, 'window'); leaf(v, S['l'], -40, 58, 'window')
    # 감빛 줄무늬 차양: 벽에서 앞으로 내려오며 가운데가 조금 처진다
    t = (Z - D) / 58; cx = (X - (x0 + x1) / 2) / 47; yy = 104 - 22 * t - 2.6 * np.sin(np.clip(t, 0, 1) * 3.14) + 1.2 * cx ** 2; m = (np.abs(cx) < 1) & (t > 0) & (t < 1.02) & (np.abs(Y - yy) < 1.1); stripe = np.floor((X - x0 + 6) / 13.43) % 2 == 0; tone = .62 + .16 * np.sin(np.clip(t, 0, 1) * 3.4) + .05 * np.sin(X * .8); shade(v, m & stripe, PLUM, tone, grain=.03); shade(v, m & ~stripe, CREAM, tone, grain=.03)
    fr = (np.abs(cx) < 1) & (np.abs(Z - D - 58) < 1.1) & (Y < 82.6 + 1.2 * cx ** 2) & (Y > 76.6 + 1.2 * cx ** 2 + 2.6 * np.abs(np.sin((X - x0 + 6) / 13.43 * 3.14159)) ** .5 * -1 + 2.6); shade(v, fr & stripe, PLUM, .5 + 0 * Y); shade(v, fr & ~stripe, CREAM, .5 + 0 * Y)
    for x in (x0 - 3, x1 + 3): pillar(v, x, D + 56, 0, 84, 2.6, OAK, x * 1.); rockfoot(v, x, D + 56, 6, 5)
    beam(v, x0 - 3, x1 + 3, 78, 81.4, D + 53.7, D + 57.3, OAK, 3.)
    for x in (44, 52, 59): little_gourd(v, x, 102, D + 13 + (x % 3), .8 + .1 * (x % 3))
    for x, n in ((100, 0), (108, 1), (116, 0)): string(v, x, 101, D + 13, 7, n)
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
# ---- 너와지붕: 나무 널을 비늘처럼 덮고 긴 나무와 돌로 누른다
SHAKE = [0x33282d, 0x453434, 0x59433c, 0x6d5346, 0x816352, 0x957560, 0xa98a72, 0xbb9f86]
def neowa(v, a, b, y0, rise, inner=None, seed=1, row=25., hold=(1.35, 2.75), rocks=9, thick=3.4, ridge=True):
    r = np.random.default_rng(seed); X, Z = np.meshgrid(v.X[:, 0, 0], v.Z[0, 0], indexing='ij'); ax, az = np.abs(X), np.abs(Z); Y = v.Y; ex = lambda q: np.asarray(q)[:, None, :]; Ls = np.hypot(b, rise); L = (1 - az / b) * Ls; back = Z < 0; jag = (hsh(np.floor(X / 12.5 + back * 40), 3.) - .5) * 5; j = np.floor((L + jag) / row); f = (L + jag) / row - j; base = y0 + rise * (1 - az / b); n = np.zeros(X.shape); near = np.full(X.shape, 9.)
    for s in (0, 1):
        for k in range(-1, int(Ls / row) + 2):
            m = (back == s) & (j == k)
            if m.any(): e = -a - 6 + np.cumsum(r.uniform(9, 18, int(a / 4.5) + 4)); i = np.clip(np.searchsorted(e, X[m]), 1, len(e) - 1); n[m] = i + k * 60 + s * 3000; near[m] = np.minimum(np.abs(X[m] - e[i]), np.abs(X[m] - e[i - 1]))
    seam = near < .75; h1, h2 = hsh(n, 1.), hsh(n, 2.); inside = (ax < a - 1.5 * h2) & (az < b); T = base + (1 - f) * thick + h2 * 1.3 - seam * 1.6; fib = hsh(np.floor(X), n, 4.); tone = .20 + .52 * h1 + (fib - .5) * .26 + (hsh(np.floor(X), np.floor(L / 8 + fib * 3), 5.) - .5) * .14 - .22 * (f > .84) + .16 * (f < .10); C = pick(SHAKE, np.clip(tone, .02, .999)); C[seam] = rgb(0x241c22); mo = (even(nd.gaussian_filter(r.random(X.shape), 5)) > 1.35) & ~seam; C[mo] = pal([0x55583a, 0x6a6c40, 0x82804a])[(r.random(int(mo.sum())) * 3).astype(int)]
    lo = base - 3.6; paint(v, ex(inside) & (Y < ex(T)) & (Y > ex(lo)), C[:, None, :]); ka = np.floor(X / 17.) + .5; dr = X - ka * 17.; R = 3.; log = (np.abs(dr) < R) & (L > 5) & (ax < a - 5); lw = lo - 1.5 - np.sqrt(np.maximum(0, R * R - dr * dr)); m = ex(inside & log) & (Y <= ex(lo)) & (Y > ex(lw)); paint(v, m, pick(TIMBER, .3 + .4 * hsh(np.floor(dr), ka))[:, None, :]); shade(v, m & ex(L < 6.4), END, .55 + 0 * Y)
    paint(v, ex((ax > a - 7) & (ax < a - 3) & (az < b - 2)) & (Y <= ex(lo + 1)) & (Y > ex(lo - 8)), pick(TIMBER, .4 + .3 * hsh(np.floor(Z / 6), 2.))[:, None, :]); up = np.array([rise, b]) / Ls          # 박공널
    for s in (-1, 1):
        for q in hold:          # 눌림대와 돌
            c = q * row; zc, yc = s * b * (1 - c / Ls) + s * up[0] * 5.6, y0 + rise * c / Ls + up[1] * 5.6; d = np.hypot(v.Z - zc, Y - yc - .8 * np.sin(v.X * .035 + q)); m = (d < 2.7) & (np.abs(v.X) < a - 9 - 4 * (q > 2)); wood(v, m, v.X, np.arctan2(v.Z - zc, Y - yc) * 2.7 + 50, OAK[:5], q + s)
        for i in range(rocks):
            q = hold[i % len(hold)]; c = q * row + 8.5; x = -a + 22 + (i + .5 + (r.random() - .5) * .5) * (2 * a - 44) / rocks; R = 5.6 + r.random() * 3.4; zc, yc = s * b * (1 - c / Ls), y0 + rise * c / Ls + 3.; q = v.part(x - R - 4, x + R + 4, yc - 4, yc + R * 2, zc - R - 4, zc + R + 4); q.clay(q.ell((x, yc + R * .52, zc), (R * (1 + .3 * r.random()), R * .74, R), 2.5) & ~q.on, STONE[1:8], bias=.02 + (r.random() - .5) * .16, deep=1., blot=.12, grain=.03)
    if ridge: m = (np.abs(v.X) < a + 1) & (np.abs(v.Z) < 11) & (Y > y0 + rise - 4) & (Y < y0 + rise + 6.4 - .72 * np.abs(v.Z)); planks(v, m, np.abs(v.Z) + 40, v.X + 300, 15., SHAKE[2:], 9.); d = np.hypot(v.Z, Y - y0 - rise - 7.6); wood(v, (d < 3.3) & (np.abs(v.X) < a - 5), v.X, np.arctan2(v.Z, Y - y0 - rise - 7.6) * 3.3 + 50, OAK[:5], 7.)
    if inner: paint(v, ex((ax < inner[0]) & (az < inner[1])) & (Y < ex(lo + .5)) & (Y > y0 - 8) & ~v.on, rgb(DARK))
    v.T0, v.lo_, v.top_ = base, lo, T; return v
def smith():
    W, D, H = 126, 88, 110; v = Vox((-136, 0, -96), (136, H + 2, 120), 4); X, Y, Z = v.X, v.Y, v.Z; ax, az = np.abs(X), np.abs(Z); S = sides(W, D); room = (ax < W) & (az < D) & (Y < H); u = np.where(az > D - 5, X, Z + 500); planks(v, room, Y, u + 700, 12., BOARD[:4], 3.); x0, x1 = -117, 9
    for k in 'fbrl': L = W if k in 'fb' else D; q, U, N = span(v, S[k], -L - 3, L + 3, 0, 30, -8, 3); m = (np.abs(U) < L + 2.6) & (q.Y < 28) & (N < 2.6) & (N > -7) & ~((k == 'f') & ((U < x1 + 6) | (np.abs(U - 50) < 31))); rubble(q, m, U, q.Y, N, 11 + ord(k), (21., 13.), moss=.12)
    hole = (X > x0) & (X < x1) & (Y > 2.5) & (Y < 91) & (Z > -D + 9) & (Z < D + 5); v.cut(hole); fl = (X > x0 - 3) & (X < x1 + 3) & (Y < 3) & (Z > -D + 7) & (Z < D + 2); v.on |= fl; slab_top(v, fl, 3, 8, (19., 17.)); v.c[fl] *= .62; back = nd.binary_dilation(hole) & v.on & (Y > 3) & (Z < D - 4); planks(v, back, Y, np.where(Z < -D + 11, X, Z) + 500, 11., [0x3e2a28, 0x4c332d, 0x5b3e34, 0x6a4a3c], 5.)
    # 흙 화덕: 돌을 쌓고 흙을 바른 배, 불이 이글거리는 아궁이, 지붕으로 나가는 굴뚝
    fx, fz = -78, -42; q = v.part(fx - 40, fx + 40, 0, H, fz - 40, fz + 56); w = np.interp(q.Y, [0, 22, 50, 66, 92, 112], [33, 33, 30, 21, 18, 17]); m = (((np.abs(q.X - fx) / w) ** 4 + (np.abs(q.Z - fz) / (w * .92)) ** 4) < 1) & (q.Y < H); a = np.arctan2(q.X - fx, q.Z - fz) * 30; rad = ((np.abs(q.X - fx) / w) ** 4 + (np.abs(q.Z - fz) / (w * .92)) ** 4) ** .25; low = m & (q.Y < 26); q.clay(m, CLAYPOT, bias=-.04, deep=.9, blot=.22, grain=.05); rubble(q, low & (rad > .82), a, q.Y, (rad - 1) * w * .9 + 1.6, 5, (17., 11.), lo=.05, hi=.62)
    m = (np.abs(q.X - fx) < 23) & (q.Z > fz + 14) & (q.Z < fz + 45) & (q.Y < 21); rubble(q, m, np.where(q.Z > fz + 42, q.X, q.Z + 90), q.Y, None, 6, (16., 11.), lo=.05, hi=.66); slab_top(q, m & (q.Y > 19.8), 20, 4, (15., 11.))
    mouth = (np.abs(q.X - fx) < 13) & (q.Y > 21) & (q.Y < 34 + np.sqrt(np.maximum(0, 169 - (q.X - fx) ** 2)) * .9) & (q.Z > fz - 6); q.cut(mouth & (q.Z < fz + 46)); hot = nd.binary_dilation(mouth & (q.Z < fz + 30), iterations=1) & q.on & (q.Z < fz + 28); shade(q, hot, EMBER[:3], .30 + .5 * q.soft, glow=.55); r = np.random.default_rng(4)
    for i in range(26): x, z, R = fx + (r.random() - .5) * 22, fz + 6 + r.random() * 26, 2. + r.random() * 1.8; q.put(q.ell((x, 21.5 + r.random() * 3, z), (R, R * .8, R)), EMBER[2:] if r.random() < .62 else [0x3a1d18, 0x5a2a1c], glow=.9 if r.random() < .7 else .15)
    for sx in (-1, 0, 1): t = (q.Y - 24) / (17 - 4 * abs(sx)); m = (np.hypot(q.X - fx - sx * 6.5 - 1.6 * np.sin(q.Y * .3 + sx), q.Z - fz - 12) < 4.2 * (1 - t) ** .8) & (t > 0) & (t < 1); shade(q, m, EMBER[1:], .25 + .75 * (1 - np.abs(q.X - fx - sx * 6.5) / 4.5) * (1 - t * .5), glow=1)
    # 풀무, 담금질 통, 작업대와 연장
    beam(v, -36, -10, 6, 30, -66, -40, BOARD, 3.); beam(v, -38, -8, 30, 33.5, -68, -38, OAK, 4.); beam(v, -25, -21, 33, 52, -55, -51, OAK, 5.); beam(v, -33, -13, 51, 55, -55, -51, OAK, 6.); beam(v, -48, -36, 14, 20, -56, -50, IRON[1:], 6.)
    q = v.part(-22, 12, 0, 34, -16, 20); m = q.rod(2.5, 28, 13.5, 14.6, c=(-6, 2)); a = np.arctan2(q.X + 6, q.Z - 2) * 14; planks(q, m, q.Y, a + 60, 6.2, OAK[:5], 8.); shade(q, m & ((np.abs(q.Y - 8) < 1.3) | (np.abs(q.Y - 22) < 1.3)), IRON, .6 + 0 * q.Y); q.cut(q.rod(23, 30, 12, 12.4, c=(-6, 2))); m = q.rod(21, 24, 12.4, 12.4, c=(-6, 2)); shade(q, m, [0x24475a, 0x35627a, 0x4f86a0], .5 + (q.soft - .5) * .8, gloss=1)
    beam(v, -56, 8, 74, 77.4, -D + 9, -D + 13, OAK, 9.); q = v.part(-60, 9, 34, 78, -D + 8, -D + 18); z = -D + 13.4
    for x, k in ((-50, 't'), (-40, 'h'), (-30, 't')):
        q.put(q.cap((x, 71, z), (x, 48, z), 1.05), IRON[1:4] if k == 't' else OAK[1:4])
        if k == 't': q.put(q.line([(x + 2.6, 70, z), (x + 1.6, 56, z), (x - 2.6, 47, z), (x - .5, 40, z)], 1.), IRON[1:4]); q.put(q.line([(x, 52, z), (x + 3.2, 47, z), (x + .8, 40, z)], 1.), IRON[1:4])
        else: q.put(q.box(x - 5, x + 5, 43, 49.5, z - 2.4, z + 2.4), IRON[1:])
    for i, x in enumerate((-19, -8, 3)): hilt(q, x, 64.5, z, -1, 0, 22, 2. + .5 * (i % 2), None)
    # 문 달린 한 칸, 기둥과 들보
    leaf(v, S['f'], 50, 1, 'door', 56); bar(v, S['f'], 19, 82, 82, 87, 3.); bar(v, S['f'], x0 - 4, x1 + 6, 91, 96, 3., 2.); bar(v, S['f'], 82, W - 6, 60, 64, 1.8, 6.)
    for k, us in (('f', (-W + 5, 15, 84, W - 5)), ('b', (-W + 5, -42, 42, W - 5)), ('l', (-D + 5, 0, D - 5)), ('r', (-D + 5, 0, D - 5))):
        L = W if k in 'fb' else D; bar(v, S[k], -L, L, H - 14, H - 5, 3.4, 5., lo=.05, hi=.65)
        for u in us: bar(v, S[k], u - 5.5, u + 5.5, 0, H - 5, 3.2, u)
        if k != 'f': bar(v, S[k], -L, L, 60, 64, 1.8, 6.)
    pillar(v, -54, D - 5, 3, H - 6, 5.6, TIMBER, 2.); rockfoot(v, -54, D - 5, 9, 7); leaf(v, S['r'], 0, 52, 'window'); leaf(v, S['b'], 80, 52, 'window')
    for sx in (-1, 1): q = v.part(-54 - 26, -54 + 26, 74, 97, D - 8, D - 2); m = (np.abs((q.X + 54) * sx - (q.Y - 76)) < 2.6) & (q.X * sx > -54 * sx) & (q.Y > 76) & (q.Y < 95) & (np.abs(q.Z - D + 5) < 2.4); wood(q, m, q.Y, q.X, TIMBER, 5. + sx)          # 보를 받치는 버팀
    # 처마에 매단 큰 칼(간판). 가로로 누워 칼끝이 왼쪽을 본다
    q = v.part(-104, 4, 70, 104, D + 12, D + 28); z, x = D + 19, -26
    for k in (-84, -34): q.put(q.cap((k, 102, z), (k, 90, z), .8), [0xb87632, 0xdb9a45]); q.put((np.hypot(q.Y - 86, (q.Z - z) * 1.6) < 9.6) & (np.hypot(q.Y - 86, (q.Z - z) * 1.6) > 7.6) & (np.abs(q.X - k) < 1.2), [0xb87632, 0xdb9a45])
    a = q.Y - 86; b = x - q.X; m = (np.abs(q.Z - z) < 1.9 - .10 * np.abs(a)) & (b > 0) & (b < 68) & (np.abs(a) < np.minimum(7.4 + .8 * np.sin(b * .06), (68 - b) * .8 + .6)); shade(q, m, EDGE_, .40 + .20 * (a > 0) + .32 * (np.abs(a) > np.minimum(7.4, (68 - b) * .8) - 1.7) - .25 * (np.abs(a) < .9)); m = (np.abs(b + 2) < 2.4) & (np.abs(a) < 12.5 - .3 * np.abs(b + 2)) & (np.abs(q.Z - z) < 3); shade(q, m, BRASS, .5 + .2 * (a > 4)); m = (np.abs(a) < 2.3) & (b < -4) & (b > -17) & (np.abs(q.Z - z) < 2.3); shade(q, m, [0x4a1a1a, 0x7a2a22, 0xa03a2c], .35 + .5 * ((b + a * .5) % 3 < 1.5)); shade(q, q.ell((x + 19.5, 86, z), (3., 3.4, 3.4)), BRASS, .6 + 0 * q.Y); q.put((np.abs(b + 20) < 1.3) & (np.abs(q.Z - z) < 1.) & (a < -2) & (a > -15), [0x9c2c24, 0xc2402f])
    v.shut = (Y > H - 1) & (ax < W) & (az < D); return flip(v)
def smith_roof():
    v = Vox((-160, 82, -122), (160, 240, 122), 4); neowa(v, 152, 114, 100, 74, inner=(126, 88), seed=3); gable(v, 122, 84, 100, 74, 114, MUD); q = v.part(-104, -50, 110, 240, -68, -16); cx, cz = -78, -42; w = np.interp(q.Y, [110, 200, 221, 222, 229, 230], [19, 16.5, 15.5, 18.6, 18.6, 16.8]); a = np.maximum(np.abs(q.X - cx), np.abs(q.Z - cz)); m = (a < w) & (q.Y < 230) & (((np.abs(q.X - cx) / w) ** 6 + (np.abs(q.Z - cz) / w) ** 6) < 1.4); u = np.where(np.abs(q.Z - cz) > np.abs(q.X - cx), q.X, q.Z + 70); rubble(q, m, u, q.Y, a - w + 1.4, 8, (15., 10.), moss=.1); lip = m & (q.Y > 221); q.clay(lip, CLAYPOT, bias=.05, blot=.1); q.cut((a < 9.5) & (q.Y > 206)); q.put((a < 11) & (q.Y > 200) & (q.Y < 208) & ~q.on | (a < 9.5) & (np.abs(q.Y - 206) < 1), [0x2a1614, 0x5a2018, 0x8a2c18], glow=.35); shade(q, q.on & (a > 9) & (a < 11.5) & (q.Y > 212), IRON, .1 + 0 * q.Y); return flip(v)
def pavilion():
    W, F, H = 68, 34, 124; v = Vox((-90, 0, -90), (90, H + 2, 124), 4); X, Y, Z = v.X, v.Y, v.Z; ax, az = np.abs(X), np.abs(Z); q = np.maximum(ax, az); u = np.where(ax > az, Z, X)
    for x in (-64, 0, 64):
        for z in (-64, 0, 64):
            if x or z: rockfoot(v, x, z, 10, 8); pillar(v, x, z, 6, F - 3 if x * z == 0 else H, 6. if x * z else 4.6, RED if x * z else TIMBER, x + z * .3, lo=.2, hi=.9)
    m = (q < 80) & (Y > F - 7) & (Y < F); planks(v, m, X, Z + 200, 9.4, BOARD[1:], 2.); wood(v, (q < 81.5) & (q > 77) & (Y > F - 9) & (Y < F - 1), u, Y, TIMBER, 3.); m = (q < 74) & (q > 70) & (Y > F - 13) & (Y < F - 7); wood(v, m, u, Y, TIMBER, 5.)
    gap = (ax < 27) & (Z > 0); rail = (q < 77) & (q > 73.6) & ~gap                                                    # 난간: 구름 모양 구멍이 난 널과 두른 대
    m = rail & (Y > F) & (Y < F + 13); planks(v, m, Y, u + 200, 24., BOARD[:4], 6.); hole = rail & (((u + 200) % 24 - 12) ** 2 / 36 + (Y - F - 7) ** 2 / 9 < 1); v.cut(hole)
    for y0, y1, t in ((F + 12, F + 15, 0), (F + 23, F + 27, 1.4)): m = (q < 77.4 + t) & (q > 73.2 - t) & ~gap & (Y > y0) & (Y < y1); wood(v, m, u, Y, RED, y0 * 1., lo=.25, hi=.95)
    m = rail & (Y > F + 14) & (Y < F + 24) & ((u + 200) % 12 < 3.2); wood(v, m, Y, u, DAN, 3., lo=.1, hi=.9)
    for x in (-29, 29): beam(v, x - 2.6, x + 2.6, F, F + 30, 73, 78, RED, x * 1.); q2 = v.part(x - 5, x + 5, F + 28, F + 38, 70, 81); q2.clay(q2.ell((x, F + 32, 75.5), (3.4, 3.4, 3.4)), RED, bias=.1, blot=0)
    m = (q < 70) & (q > 57) & (np.abs(q - 64) < 5) & (Y > H - 14) & (Y < H - 3); wood(v, m, u, Y, RED, 4., lo=.2, hi=.8); m = (np.abs(q - 64) < 6.4) & (Y > H - 6) & (Y < H - 1); shade(v, m, DAN, .3 + .5 * ((u + 200) % 16 < 8)); m = (np.abs(q - 64) < 5.6) & (np.abs(Y - H + 10) < 1.3); shade(v, m, [0xd8a040, 0xf0c060], .5 + 0 * Y)
    for x in (-64, 64):          # 기둥 머리의 연꽃잎 받침
        for z in (-64, 64): r = np.maximum(np.abs(X - x), np.abs(Z - z)); m = (r < 6 + .5 * np.maximum(0, Y - H + 24)) & (Y > H - 24) & (Y < H - 14) & ((np.abs(X - x) < 3.2) | (np.abs(Z - z) < 3.2)); shade(v, m, DAN, .35 + .3 * (Y > H - 17))
    beam(v, -15, 15, F + 9, F + 12, -10, 10, RED, 4.); [beam(v, x - 1.5, x + 1.5, F, F + 9.4, z - 1.5, z + 1.5, RED, 5.) for x in (-12, 12) for z in (-7, 7)]          # 바둑판
    m = (ax < 11) & (az < 8.6) & (Y > F + 11) & (Y < F + 13.2); shade(v, m, [0xc08a48, 0xd8a45c, 0xe8bc74], .5 + 0 * Y); shade(v, m & (((X + 22) % 4 < 1) | ((Z + 22) % 4 < 1)), [0x7a4a2a], 0 * Y); r = np.random.default_rng(3)
    for i in range(14): x, z = (r.integers(0, 5) - 2) * 4 + .5, (r.integers(0, 4) - 2) * 4 + 2.5; q2 = v.part(x - 2, x + 2, F + 12, F + 16, z - 2, z + 2); q2.put(q2.ell((x, F + 13.6, z), (1.4, 1.1, 1.4)), [0xf4ead8] if i % 2 else [0x2a2630])
    for x, z in ((-30, 2), (30, -2)): q2 = v.part(x - 12, x + 12, F, F + 6, z - 12, z + 12); m = q2.ell((x, F + .5, z), (10, 4.2, 10), 3); shade(q2, m & (q2.Y > F), [0x3a2c58, 0x51407a, 0x6c589a] if x < 0 else [0x7a2430, 0x9c3440, 0xbc4c52], .5 + .3 * (np.hypot(q2.X - x, q2.Z - z) < 3) - .3 * (np.hypot(q2.X - x, q2.Z - z) > 8.6))
    q2 = v.part(-12, 12, H - 44, H, -12, 12); lantern(q2, 0, H - 16, 0); q2.put(q2.cap((0, H, 0), (0, H - 15, 0), .8), [0x4a2f29])
    stairs(v, 0, 78, 52, ((27, 13), (20, 11), (13, 11), (6.5, 11)), 7); v.shut = (Y > H - 1) & (q < 66); return v
def pavilion_roof():
    v = Vox((-112, 100, -112), (112, 222, 112), 4); giwa(v, 102, 102, 124, 60, 0, inner=(68, 68), lift=16, flare=5, seed=13); y = 182; r = np.hypot(v.X, v.Z)
    for y0, y1, a, b in ((y, y + 5, 12, 11), (y + 5, y + 8, 7, 7), (y + 8, y + 18, 9.5, 9.5), (y + 18, y + 20, 5, 5), (y + 20, y + 27, 6.4, 6.4), (y + 27, y + 33, 2.6, .9)): t = (v.Y - y0) / (y1 - y0); w = a + (b - a) * t if y1 - y0 < 6 or a < 3 else a * np.sqrt(np.maximum(0, 1 - (2 * t - 1) ** 2 * .82)); m = (r < w) & (v.Y >= y0) & (v.Y < y1); shade(v, m, SLATE[1:], .40 + .30 * t - .12 * (v.X * .7 - v.Z * .5) / 9)          # 절병통
    return v
DIPPER = [(-62, 9), (-41, 15), (-20, 14), (2, 7), (10, -8), (36, -9), (40, 8)]          # 덮개돌 앞면의 북두칠성(가로, 가운데에서의 높이)
def portal():
    v = Vox((-104, 0, -60), (104, 150, 64), 9); X, Y, Z = v.X, v.Y, v.Z; r = np.random.default_rng(9); n, n2 = (even(nd.gaussian_filter(r.random(v.n, np.float32), k)) for k in (9., 4.)); wob = n * .045 + n2 * .022
    for sx in (-1, 1): cx = sx * (66 - .05 * Y); w = np.interp(Y, [0, 14, 60, 104], [25, 23, 21, 20]); d = np.interp(Y, [0, 14, 60, 104], [36, 33, 31, 29]); v.on |= ((np.abs((X - cx) / w) ** 4.5 + np.abs(Z / d) ** 4.5) < (1 + wob) ** 4.5) & (Y < 104)
    top = 120 + .045 * X; cap = (np.abs(X / 91) ** 3.6 + np.abs((Y - top) / (22.5 + 2 * np.cos(X * .04))) ** 3. + np.abs(Z / 53) ** 3.6) < (1 + wob * 1.25) ** 3.6; v.on |= cap
    for i in range(16): a = i * .3927 + .1; x, z, R = np.sin(a) * (88 + 8 * r.random()), np.cos(a) * (42 + 8 * r.random()), 6 + r.random() * 5; q = v.part(x - R * 1.6, x + R * 1.6, 0, R * 1.3, z - R * 1.5, z + R * 1.5); q.on |= q.ell((x, R * .15, z), (R * 1.35, R * .8, R), 2.6) & (np.abs(q.X) > 44)          # 밑동에 괴어 둔 돌
    m = v.on.copy(); crag(v, m, 10, moss=.34); face = np.where(m.any(2), m.shape[2] - 1 - np.argmax(m[:, :, ::-1], 2), -1)[..., None]; dep = face - np.arange(v.n[2])[None, None]          # 앞면에서 들어간 깊이
    pts = [(x, 120 + .045 * x + y) for x, y in DIPPER]; line = np.zeros(v.n, bool)
    for (xa, ya), (xb, yb) in zip(pts, pts[1:]): t = np.clip(((X - xa) * (xb - xa) + (Y - ya) * (yb - ya)) / ((xb - xa) ** 2 + (yb - ya) ** 2), 0, 1); line |= np.hypot(X - xa - t * (xb - xa), Y - ya - t * (yb - ya)) < .75
    line &= m & (dep >= 0) & (dep < 1); v.c[line] = rgb(0x5aa4ea); v.g[line] = .55
    for i, (x, y) in enumerate(pts): R = 4.6 if i in (0, 3, 6) else 3.9; e = np.hypot(X - x, Y - y); v.cut(m & (e < R) & (dep < 3)); q = m & (e < R + 1.2) & (dep >= 3) & (dep < 5) | m & (e >= R) & (e < R + 1.05) & (dep < 1); shade(v, q, GLOW, np.where(e < R * .55, .95, np.where(e < R, .7, .1)), glow=1)
    for sx in (-1, 1):          # 선돌에 새긴 도깨비불 무늬
        for cy, R in ((70, 11), (40, 8)): x, y = X - sx * 64, Y - cy; e = np.hypot(x, y); a = np.arctan2(y, x * sx); sp = np.abs((e / (R * .30) - a / 6.283 + 40) % 1 - .5) > .32; tail = (np.abs(x * sx - 2 * np.sin(y * .25)) < 1.1) & (y > R) & (y < R + 9 - np.abs(x)); q = m & (dep >= 0) & (dep < 1) & ((e < R) & sp | tail); v.c[q] = pal(GLOW)[1 if cy > 50 else 0]; v.g[q] = .85
    for s0, s1 in ((-1, 1),):          # 금줄과 흰 종이
        for i in range(60): t = i / 59 * 2 - 1; x = t * 47; y = 90 - 8 * (1 - t * t); q = v.part(x - 3, x + 3, y - 3, y + 3, 28, 36); mm = np.hypot(q.Y - y, q.Z - 32) < 1.9; shade(q, mm & (np.abs(q.X - x) < 1), [0x9a6a2e, 0xc48e40, 0xe8bc64], .5 + .4 * np.sin((q.X + q.Y * 1.2) * 1.5))
        for x in (-31, -11, 11, 31): y = 90 - 8 * (1 - (x / 47) ** 2); q = v.part(x - 5, x + 5, y - 21, y, 29, 37); k = np.floor((y - q.Y) / 5.5); mm = (np.abs(q.X - x - (k % 2 * 2 - 1) * 1.6) < 2.6) & (np.abs(q.Z - 33) < .8) & (q.Y < y - 1) & (q.Y > y - 19); shade(q, mm, [0xd8ccb8, 0xf0e8d8, 0xfffaf0], .5 + .3 * (k % 2))
    return v
def inn():
    W, D, H = 144, 72, 104; v = Vox((-154, 0, -80), (154, H + 2, 212), 4); X, Y, Z = v.X, v.Y, v.Z; S = sides(W, D); wx, wz, WW, WD = -78, 136, 66, 64; T = sides(WW, WD, wx, wz); main = (np.abs(X) < W) & (np.abs(Z) < D) & (Y < H); wing = (np.abs(X - wx) < WW) & (np.abs(Z - wz) < WD + 1) & (Y < H); plaster(v, main | wing, MUD, 7)
    for s, ks in ((S, 'brl'), (T, 'fl')):
        for k in ks: L = s[k][1] if k in 'fb' else s[k][2]; q, U, N = span(v, s[k], -L - 3, L + 3, 0, 17, -6, 3); m = (np.abs(U) < L + 2.4) & (q.Y < 15) & (N < 2.4) & (N > -5); rubble(q, m, U, q.Y, N, 21 + ord(k), (17., 10.), moss=.15)
    q, U, N = span(v, S['f'], -12, W + 3, 0, 14, -6, 2); rubble(q, (U > -12) & (U < W + 2) & (q.Y < 12) & (N < 1), U, q.Y, None, 22, (17., 10.))
    # 부엌: 부뚜막에 건 가마솥 둘, 아궁이의 불, 그릇 선반
    hole = (X > -116) & (X < -8) & (Y > 2) & (Y < 82) & (Z > 86) & (Z < 188); v.cut(hole); back = nd.binary_dilation(hole) & v.on & (Y > 3) & (X < -14); plaster(v, back, [0x6a4a38, 0x74523e, 0x7e5a44, 0x88644c], 5); fl = (X > -119) & (X < -10) & (Y < 2.6) & (Z > 83) & (Z < 191); v.on |= fl; shade(v, fl, [0x5a4238, 0x684c3e, 0x765846, 0x84644f], .5 + even(nd.gaussian_filter(v.rough, 3.)) * .12)
    q = v.part(-118, -66, 0, 32, 92, 184); m = (q.X > -118) & (q.X < -72 + 1.5 * np.sin(q.Z * .3)) & (q.Y < 28) & (q.Z > 94) & (q.Z < 182); q.clay(m, CLAYPOT, bias=.02, deep=.8, blot=.2); shade(q, m & (q.Y > 26.6), CLAYPOT, .70 + even(nd.gaussian_filter(q.rough, 2.5)) * .08); r = np.random.default_rng(8)
    for zc in (116, 160):
        cauldron(v, -95, 30, zc, 15.5); q = v.part(-96, -68, 2, 24, zc - 13, zc + 13); mo = (np.abs(q.Z - zc) < 9.5) & (q.Y > 3) & (q.Y < 12 + np.sqrt(np.maximum(0, 90 - (q.Z - zc) ** 2)) * .7); q.cut(mo); hot = nd.binary_dilation(mo) & q.on; shade(q, hot, EMBER[:3], .25 + .4 * q.soft, glow=.5)
        for i in range(12): x, z = -90 + r.random() * 16, zc + (r.random() - .5) * 13; q.put(q.ell((x, 5 + r.random() * 2, z), (2.4, 1.9, 2.4)), EMBER[2:] if i % 3 else [0x3a1d18], glow=.9 if i % 3 else .1)
        for k in (-1, 0, 1): t = (q.Y - 6) / (11 - 3 * abs(k)); q2 = (np.hypot(q.Z - zc - k * 4.4, q.X + 80) < 3. * (1 - t) ** .8) & (t > 0) & (t < 1); shade(q, q2, EMBER[1:], .4 + .5 * (1 - t), glow=1)
        for i in range(3): beam(v, -70 + i * 1.5, -50, 2.5 + i * 2.2, 5 + i * 2.2, zc - 6 + i * 3.4, zc - 3 + i * 3.4, OAK, i * 2.)
    for y in (50, 66): beam(v, -118, -108, y - 2.2, y, 90, 186, OAK, y * 1.)
    for i in range(9): bowl(v, -112, 50, 96 + i * 10.4, 3.8); bowl(v, -112, 53.4, 96 + i * 10.4, 3.8) if i % 2 else None
    for i in range(6): q = v.part(-120, -104, 65, 84, 90 + i * 16, 106 + i * 16); z = 98 + i * 16; q.clay(q.ell((-112, 72, z), (5, 6.4, 5)), [0x3f2218, 0x5e3522, 0x84502f, 0xa86c40], bias=.05, gloss=.4); q.put(q.rod(77.4, 79.6, 3.6, 3.4, c=(-112, z)), LID[2:])
    q = v.part(-40, -14, 0, 20, 90, 116)          # 부엌 어귀의 물동이
    q.clay(q.lathe([(2, 7, 7), (9, 10.6, 10.6), (15, 9.6, 9.6), (18, 7.4, 7.4)], c=(-27, 102)), [0x3f2218, 0x5e3522, 0x84502f, 0xa86c40], bias=.05, gloss=.4); q.cut(q.rod(14, 20, 6, 6, c=(-27, 102))); q.put(q.rod(12, 15, 6.4, 6.4, c=(-27, 102)), [0x35627a, 0x4f86a0], gloss=1)
    # 툇마루와 방문 둘
    F = 19; m = (X > -11) & (X < W + 1) & (Z > D - 3) & (Z < D + 27) & (Y > F - 4) & (Y < F); planks(v, m, X, Z, 7.4, BOARD[1:], 9.); beam(v, -11, W + 1, F - 8, F - 1, D + 25, D + 28.4, TIMBER, 2.); q, m = block(v, -10, W, 2, F - 4, D - 1, D + 1); paint(q, m, rgb(0x2a1d20))
    for x in (-6, 65, 139): beam(v, x - 2.6, x + 2.6, 0, F - 3, D + 21, D + 26, TIMBER, x * 1.)
    for u in (29, 103): leaf(v, S['f'], u, F - 9, 'door', 50); bar(v, S['f'], u - 30, u + 30, F + 71, F + 75, 3.); bar(v, S['f'], u - 30, u + 30, F - 1, F + 2, 3.)
    for x, z in ((20, D + 16), (28, D + 16)): q = v.part(x - 4, x + 4, F - 1, F + 6, z - 8, z + 8); q.clay(q.ell((x, F + 1, z), (3., 2.4, 6.2)) & (q.Y > F), [0x8a5426, 0xb87632, 0xdb9a45, 0xf2b765], bias=.05); q.put(q.ell((x, F + 2.6, z - 1), (1.7, 1.4, 3.4)), [0x3a2624])
    for s, k, us in ((S, 'f', (-7, 66, W - 5)), (S, 'b', (-W + 5, -70, 0, 70, W - 5)), (S, 'r', (-D + 5, 0, D - 5)), (S, 'l', (-D + 5, 0)), (T, 'f', (-WW + 5, 0, WW - 5)), (T, 'l', (0, WD - 5)), (T, 'r', (-WD + 9, WD - 5))):
        L = s[k][1] if k in 'fb' else s[k][2]; bar(v, s[k], -L if (k != 'f' or s is T) else -12, L, H - 16, H - 7, 3.4, 5., lo=.05, hi=.65)
        for u in us: bar(v, s[k], u - 5, u + 5, 0 if k == 'r' and s is T else 11, H - 7, 3., u + ord(k))
        if k != 'f' and not (k == 'r' and s is T): bar(v, s[k], -L, L, 46, 50, 1.6, 6.)
    leaf(v, S['b'], -35, 51, 'window'); leaf(v, S['b'], 35, 51, 'window'); leaf(v, S['r'], 36, 51, 'window'); leaf(v, T['l'], -28, 51, 'window'); leaf(v, T['f'], -33, 48, 'window'); bar(v, T['f'], 0, WW, 46, 50, 1.6, 6.)
    for x, n in ((-62, 2), (-52, 1), (-42, 0), (-32, 2)): string(v, x, 90, 212 - 5, 6, n)
    # 앞벽에 기대 쌓은 장작
    for j in range(4):
        for i in range(8 - j): x = -72 + i * 7.2 + j * 3.6; y = 3.4 + j * 6.1; q = v.part(x - 5, x + 5, y - 5, y + 5, 199, 212); d = np.hypot(q.X - x, q.Y - y); m = (d < 3.5) & (q.Z > 200) & (q.Z < 211.5 - (i * 7 + j * 3) % 3); wood(q, m, q.Z, np.arctan2(q.X - x, q.Y - y) * 3.5 + 40, OAK[:5], i + j * 9.); e = m & (q.Z > 210.4 - (i * 7 + j * 3) % 3); shade(q, e, END, np.where(d < 1, .3, np.where(d < 2.2, .85, .55)))
    for x, z, s in ((-10 + 21, D + 19, .9), (W - 5, D + 19, .9)): q = v.part(x - 9, x + 9, 58, H, z - 9, z + 9); lantern(q, x, 82, z, s); q.put(q.cap((x, 94, z), (x, 82, z), .7), [0xb87632])
    v.shut = (Y > H - 1) & (main | wing); return v
def inn_roof():
    v = Vox((-180, 74, -106), (180, 196, 234), 4); thatch(v, 172, 98, 93, 84, inner=((-144, 144, -72, 72), (-144, -12, 60, 200)), seed=6, more=((-78, 118, 104, 88, 78, True),)); return v
# ---- 물레방앗간: 폭포에서 홈통으로 끌어온 물이 큰 물레를 돌린다
def mill():
    W, D, H = 66, 72, 100; v = Vox((-78, 0, -82), (96, H + 2, 96), 4); X, Y, Z = v.X, v.Y, v.Z; ax, az = np.abs(X), np.abs(Z); S = sides(W, D); room = (ax < W) & (az < D) & (Y < H); u = np.where(az > D - 5, X, Z + 300); plaster(v, room, MUD, 9); planks(v, room & (Y < 54) & ((ax > W - 5) | (az > D - 5)), Y, u + 500, 11., BOARD[:4], 2.)
    for k in 'fbrl': L = W if k in 'fb' else D; q, U, N = span(v, S[k], -L - 3, L + 3, 0, 24, -8, 3); m = (np.abs(U) < L + 2.6) & (q.Y < 21) & (N < 2.6) & (N > -7) & ~((k == 'f') & (np.abs(U + 14) < 29)); rubble(q, m, U, q.Y, N, 31 + ord(k), (19., 11.), moss=.4)
    hole = (X > -40) & (X < 12) & (Y > 2) & (Y < 76) & (Z > 8) & (Z < D + 4); v.cut(hole); back = nd.binary_dilation(hole) & v.on & (Y > 2) & (Z < D - 4); planks(v, back, Y, np.where(Z < 11, X, Z) + 300, 11., [0x3e2a28, 0x4c332d, 0x5b3e34, 0x6a4a3c], 5.); fl = (X > -43) & (X < 15) & (Y < 2.2) & (Z > 5) & (Z < D + 1); v.on |= fl; shade(v, fl, [0x5a4238, 0x684c3e, 0x765846], .5 + (v.soft - .5) * .6)
    # 확과 공이, 쌀 가마니
    q = v.part(-34, 2, 0, 18, 22, 58); m = q.rod(0, 13, 15, 13.5, c=(-16, 40)); crag(q, m, 4); q.cut(q.rod(8, 16, 9.5, 11, c=(-16, 40))); q.put(q.rod(6, 10, 10, 10, c=(-16, 40)), [0xd8c8a8, 0xf0e6cc]); pillar(v, -16, 40, 10, 58, 4.2, OAK, 3.); beam(v, -20, -12, 52, 60, 10, 58, OAK, 4.)
    q = v.part(-6, 14, 0, 36, 10, 36); [q.clay(q.ell((4, 7 + i * 11, 22), (8, 6.6, 11), 3), [0x8a5a2e, 0xa86c33, 0xc98435, 0xe29a3e, 0xf0b45c], bias=.02, blot=.2) for i in range(3)]
    d = (X > 15) & (X < 19) & (Y > 3) & (Y < 76) & (Z > D - 2) & (Z < D + 25); planks(v, d, Y, Z + 100, 9., [0x5a3529, 0x6d4230, 0x825039, 0x986143], 3.)          # 밖으로 열린 문짝
    for y in (16, 60): m = (X > 14.4) & (X < 20) & (np.abs(Y - y) < 2) & (Z > D - 1) & (Z < D + 23); shade(v, m, IRON, .5 + .2 * (Y > y))
    bar(v, S['f'], -46, 18, 76, 82, 3.4, 2.)
    for k, us in (('f', (-W + 5, -45, 20, W - 5)), ('b', (-W + 5, 0, W - 5)), ('l', (-D + 5, 0, D - 5)), ('r', (-D + 5, -20, 20, D - 5))):
        L = W if k in 'fb' else D; bar(v, S[k], -L, L, H - 14, H - 5, 3.4, 5., lo=.05, hi=.65)
        if k != 'f': bar(v, S[k], -L, L, 53, 57, 1.8, 6.)
        else: bar(v, S[k], 20, L, 53, 57, 1.8, 6.)
        for u in us: bar(v, S[k], u - 4.6, u + 4.6, 0, H - 5, 3.1, u + ord(k))
    leaf(v, S['f'], 42, 58, 'window', 30); leaf(v, S['l'], -34, 58, 'window'); leaf(v, S['b'], 33, 58, 'window')
    # 물레의 굴대가 나오는 자리(동쪽 벽)
    beam(v, W - 2, W + 8, 40, 68, -14, 14, TIMBER, 7.); q = v.part(W, 96, 44, 66, -10, 12); d = np.hypot(q.Y - 54, q.Z); m = (d < 5.5) & (q.X > W + 4) & (q.X < 94); wood(q, m, q.X, np.arctan2(q.Z, q.Y - 54) * 5.5 + 30, OAK[:4], 1.); shade(q, m & ((np.abs(q.X - W - 10) < 1.6)), IRON, .6 + 0 * q.Y)
    v.shut = (Y > H - 1) & (ax < W) & (az < D); return v
def mill_roof(): v = Vox((-100, 70, -104), (100, 172, 104), 4); return thatch(v, 92, 96, 89, 68, inner=(66, 72), seed=9, tie=30.)
def wheel():
    """물레: 지름 2.7m, 굴대는 x 축. 바퀴 둘 사이에 물받이 열여섯"""
    v = Vox((-22, -58, -58), (22, 58, 58), 5); X, Y, Z = v.X, v.Y, v.Z; r = np.hypot(Y, Z); a = np.arctan2(Y, Z); ax = np.abs(X); arc = a * 48; rim = (ax > 13) & (ax < 17) & (r > 43) & (r < 53); wood(v, rim, arc + 200, r, WET, np.floor(arc / 38) + np.sign(X) * 20); v.c[rim & ((arc + 200) % 37.7 < 1.4)] *= .5; hoop = (ax > 12.4) & (ax < 17.6) & (np.abs(r - 45) < 1.2); shade(v, hoop, IRON, .5 + .2 * (Y > 0))
    m = (ax < 13) & (r > 41) & (r < 43.6); wood(v, m, X, arc + 200, WET, 5.)
    for i in range(16): t = i * np.pi / 8 + .1; u, w = Z * np.cos(t) + Y * np.sin(t), -Z * np.sin(t) + Y * np.cos(t); m = (ax < 13.4) & (u > 41) & (u < 55) & (np.abs(w + (u - 48) * .55) < 1.7); wood(v, m, X, u, OAK[:5], i * 3.); m = (ax < 13) & (u > 49) & (np.abs(w + (u - 48) * .55 + 2.6) < 1.1) & (r < 54); 
    for i in range(8):
        t = i * np.pi / 4; u, w = Z * np.cos(t) + Y * np.sin(t), -Z * np.sin(t) + Y * np.cos(t); m = (ax > 13.4) & (ax < 16.6) & (u > 4) & (u < 46) & (np.abs(w) < 3.2); wood(v, m, u, w + 20, WET[1:], i * 2.)
    m = (r < 10) & (ax < 19); wood(v, m, X, a * 10 + 40, WET, 3.); shade(v, (r < 10.8) & (r > 6) & ((np.abs(ax - 17) < 1.4) | (ax < 1.4)), IRON, .5 + .02 * Y); shade(v, (r < 5.4) & (ax < 21), OAK, .5 + 0 * Y); g = (v.soft > .60) & (r > 40) & v.on; v.c[g] = v.c[g] * .45 + rgb(0x5d7040) * .55; return v
def flume():
    """물을 나르는 나무 홈통 한 토막(3.5m)과 받침. 원점은 홈통 바닥의 가운데"""
    v = Vox((-22, -170, -72), (22, 16, 72), 6); X, Y, Z = v.X, v.Y, v.Z; ax = np.abs(X); m = (ax < 12) & (Y > -4) & (Y < 9) & (np.abs(Z) < 71.5) & ~((ax < 8.5) & (Y > -.5)); planks(v, m, Z, np.where(ax > 8.5, Y + 40, X + 80), 7., OAK[:5], 3.); w = (ax < 8.5) & (Y > -1) & (Y < 5) & (np.abs(Z) < 71.5); shade(v, w, [0x3f7e9c, 0x5a9cba, 0x82bfd6, 0xb8e2ee], .42 + .30 * np.sin(Z * .22 + X * .5 + 3 * v.soft) + (v.soft - .5) * .5, gloss=1)
    for z in (-54, 0, 54): m = (ax < 14.4) & (np.abs(Z - z) < 2.4) & (Y > -7) & (Y < 11) & ~((ax < 8.5) & (Y > -.5) & (Y < 8)); wood(v, m, np.where(ax > 12, Y, X), Z + 90, TIMBER, z * 1.)
    for sx in (-1, 1): lean = sx * (12 - Y * .045); m = (np.abs(X - lean) < 3.) & (np.abs(Z - 18) < 3.) & (Y < 2); wood(v, m, Y, X + Z + 100, TIMBER, sx * 2.)
    for y in (-40, -100): m = (ax < 16 - y * .045) & (np.abs(Y - y) < 2.4) & (np.abs(Z - 18) < 2.2); wood(v, m, X, Y, TIMBER, y * 1.)
    return v
HIGH = {'store_roof', 'chief_roof', 'gate_roof', 'board_roof', 'shop_roof', 'smith_roof', 'pavilion_roof', 'inn_roof', 'mill_roof', 'wheel', 'flume'}          # 땅에 닿지 않는 것
ALL = {n: (globals()[n], .025) for n in ('store', 'store_roof', 'chief', 'chief_roof', 'gate', 'gate_roof', 'board', 'board_roof', 'shop', 'shop_roof', 'stand', 'smith', 'smith_roof', 'pavilion', 'pavilion_roof', 'portal', 'inn', 'inn_roof', 'mill', 'mill_roof', 'wheel', 'flume')}
FAR = dict(pavilion=2, pavilion_roof=2, portal=2, inn=2, inn_roof=2, mill=2, mill_roof=2, wheel=1, flume=1, smith=2, smith_roof=2, shop=2, shop_roof=2, stand=1, store=2, store_roof=2, chief=2, chief_roof=2, gate=2, gate_roof=2, board=1, board_roof=1); EASE = dict(pavilion_roof=1, portal=2, inn_roof=1, mill_roof=1, wheel=1, smith_roof=1, shop_roof=1, stand=1, store_roof=1, chief_roof=1, gate_roof=1, board_roof=1); TINT = {}; SHADY = {}
COVER = dict(store=[(0, 0, 108, 84)], chief=[(0, 0, 158, 100)], shop=[(0, 0, 128, 84)], smith=[(0, 0, 126, 88)], inn=[(0, 0, 144, 72), (-78, 136, 66, 64)], mill=[(0, 0, 66, 72)])          # 벽의 네모 [가운데 x, z, 반너비, 반깊이]
def cover(v, n):
    """지붕과 벽이 맞닿아 아무 데서도 안 보이는 자리(지붕 속, 벽의 윗면)를 닫아 면을 내지 않는다. 지붕 속은 위와 앞뒤 양옆이 모두 지붕으로 막힌 빈칸만"""
    k = n.removesuffix('_roof')
    if k not in COVER: return
    foot = np.zeros(v.n, bool); to = lambda m, ax: np.flip(np.logical_or.accumulate(np.flip(m, ax), ax), ax); by = np.logical_or.accumulate
    for x, z, a, b in COVER[k]: foot |= (np.abs(v.X - x) < a - 9) & (np.abs(v.Z - z) < b - 9)
    if n != k: v.shut = foot & ~v.on & to(v.on, 1) & to(v.on, 0) & by(v.on, 0) & to(v.on, 2) & by(v.on, 2)
    else: up = np.where(v.on.any(1), v.n[1] - np.argmax(np.flip(v.on, 1), 1), 0); top = int(up[foot.any(1)].max()); v.shut = foot & ~v.on & (np.arange(v.n[1])[None, :, None] >= up[:, None, :]) & (up[:, None, :] > top - 4)
