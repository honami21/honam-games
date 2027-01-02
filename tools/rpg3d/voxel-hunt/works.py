"""대숲마을의 집과 일터: 쇠부리 가마와 풀무, 죽세공방, 대통밥집, 왕대 어른 집, 다락 창고, 대에 뚫린 집, 대로 엮은 문과 울타리와 다리.
고갯마을보다 차고 젖은 빛깔로: 잿빛 흙벽, 바랜 이엉, 쪼갠 대로 이은 지붕, 이끼. 뼈대와 문, 창은 craft.py 와 town.py 의 것을 함께 써서 같은 나라의 집으로 보이게 한다."""
from craft import *
from craft import hsh, nd, rgb
from town import thatch, giwa, gable, neowa, gourds
from canes import stalk, culm, noise, bow, rope, paper, mossy, GREEN, OLDER, DRYCANE, BLOOM, MOSSY, FALLEN, SLAB, STRAW_, TIPS
from things import shade as shade_
def shade(v, m, cols, t=.5, **k): return shade_(v, m, cols, t if isinstance(t, np.ndarray) else np.broadcast_to(np.float32(t), v.n), **k)
GREYS = [0x262a2e, 0x353a3c, 0x464b4b, 0x575d5a, 0x696e69, 0x7c8079, 0x90938a, 0xa5a79c, 0xbabaae]; ROCK, TOP = GREYS[:5], GREYS[5:]
def grey(f):
    """craft.py 의 돌 일을 이 마을의 젖은 잿빛 돌로 한다"""
    def g(*a, **k):
        import craft; old = craft.STONE, craft.ROCK, craft.TOP, craft.EDGE; craft.STONE, craft.ROCK, craft.TOP, craft.EDGE = GREYS, ROCK, TOP, 0x868a82
        try: return f(*a, **k)
        finally: craft.STONE, craft.ROCK, craft.TOP, craft.EDGE = old
    return g
slab_top, rockfoot, footing, stones, stairs = map(grey, (slab_top, rockfoot, footing, stones, stairs))
def rubble(*a, **k):
    """craft.py 의 돌 쌓기를 이 마을의 젖은 잿빛 돌로"""
    import craft; old = craft.STONE; craft.STONE = GREYS
    try: return craft.rubble(*a, **k)
    finally: craft.STONE = old
TIM = [0x241d1e, 0x322827, 0x433631, 0x56463a, 0x6b5846, 0x836d54, 0x9c8668]; MUDG = [0x7a664e, 0x867158, 0x927c61, 0x9e876a, 0xa99274]; HOE = [0xa6a28d, 0xb3af99, 0xc0bca6, 0xcdc9b3, 0xdad6c1]; INNER = [0x4d4234, 0x574a3a, 0x615341, 0x6b5c48]
CORD = [0x6a5336, 0x8e7146, 0xb3935c, 0xd2b67c, 0xe8d3a0]; ROOFC = [0x2f2b20, 0x453e2a, 0x5e5437, 0x786c46, 0x928557, 0xada06d, 0xc8bc86]; PLANKC = [0x3a2e28, 0x4b3c32, 0x5d4b3d, 0x705b49, 0x836c56]
def weave(v, m, u, y, w=3.2, cols=DRYCANE, id=0., twill=2, lo=.26, hi=.82):
    """쪼갠 대를 엮은 면: 가로세로 살이 둘씩 넘나든다"""
    i, j = np.floor(u / w), np.floor(y / w); over = ((i + j) % (2 * twill)) < twill; f = (np.where(over, u, y) / w) % 1; n = np.where(over, i, j + 1000.); t = lo + (hi - lo) * (.62 * hsh(n, id + over * 3.) + .38 * hsh(i, j, id)); return shade(v, m, cols, t - .15 * (f < .34) + .07 * (f > .67), grain=.03)
def pole(v, a, b, r, seed=1, cols=OLDER, gap=15., dust=False, r1=None): stalk(v, [a, b], r, r1, seed, cols, gap, True, 0., dust)
def lash(v, x, y, z, r, axis='y', w=3.2, cols=CORD):
    """대를 묶은 새끼"""
    q = v.part(x - r - w - 3, x + r + w + 3, y - r - w - 3, y + r + w + 3, z - r - w - 3, z + r + w + 3); a = dict(x=q.X - x, y=q.Y - y, z=q.Z - z); s = a.pop(axis); d = np.hypot(*a.values()); m = (np.abs(s) < w) & (d < r + 1.15) & (d > r - 1.6); shade(q, m, cols[:4], .34 + .42 * ((s + 40) % 1.7 < .9), grain=.05)
def weather(v, dim=.80, moss=.30, seed=5, tint=(1.03, .95, .77), up=.94):
    """오래된 지붕: 누런빛이 바래 잿빛이 돌고 이끼가 앉는다. moss 이끼가 덮는 몫"""
    v.finish(); m = v.on; L = (v.c @ np.array([.3, .59, .11], np.float32))[..., None] * np.array(tint, np.float32) * up; v.c[m] = (v.c * (1 - dim) + L * dim)[m]; n1, n2 = noise(v, 7, seed), noise(v, 2, seed + 1); top = m & ~np.pad(v.on, ((0, 0), (0, 1), (0, 0)))[:, 1:]; w = nd.binary_dilation(top & (.8 * n1 + .45 * n2 > 1.35 - 2.6 * moss), structure=np.array([[[0, 0, 0], [0, 1, 0], [0, 0, 0]], [[0, 0, 0], [1, 1, 0], [0, 0, 0]], [[0, 0, 0], [0, 1, 0], [0, 0, 0]]], bool)) & m; old = v.c.copy(); shade(v, w, MOSSY, .40 + .15 * n2 + .05 * n1, grain=.18); v.c[w] = old[w] * .22 + v.c[w] * .78; return v
def canetile(v, a, b, y0, rise, inner=None, seed=1, pitch=8., sag=5., moss=.26, hold=(.30, .64), ridge=True, lift=4.):
    """쪼갠 대로 이은 지붕: 반으로 가른 대를 엎고 젖혀 기와처럼 번갈아 놓고, 가로 대로 누르고, 용마루에는 통대 셋을 묶어 얹는다"""
    r = np.random.default_rng(seed); X, Z = np.meshgrid(v.X[:, 0, 0], v.Z[0, 0], indexing='ij'); ax, az = np.abs(X), np.abs(Z); Y = v.Y; ex = lambda q: np.asarray(q)[:, None, :]; s = 1 - az / b; prof = lambda s, x: y0 + rise * s - sag * np.sin(np.pi * np.clip(s, 0, 1)) + lift * np.abs(x / a) ** 3 * np.clip(1 - s * .6, 0, 1); base = prof(s, X); Ls = np.hypot(b, rise); L = s * Ls; back = (Z < 0) * 1.
    i = np.floor(X / pitch); dx = X - (i + .5) * pitch; hump = (i % 2) == 0; half_ = pitch / 2; len_ = 24 + 10 * hsh(i, back, 1.); jag = (hsh(i, back, 2.) - .5) * 9; edge = Ls * .50 + jag; upper = L > edge; k = np.floor((L + hsh(i, back, 3.) * 30 + upper * 11) / len_); f = ((L + hsh(i, back, 3.) * 30 + upper * 11) / len_) % 1 * len_; node = f < 1.3; inside = (ax < a) & (L > -jag * .5 + 1) & (az < b)
    R = half_ + .7; T = np.floor(base) + .5 + np.round(np.where(hump, 1.6 + np.sqrt(np.maximum(0, R * R - dx * dx)) * .92, 1.) + upper * 1.5 + node * .5 * hump); n = i + upper * 300 + back * 1000; h1, h2 = hsh(n, 1.), hsh(n, 2.); tone = np.where(hump, .44 + .34 * (h1 - .5) + .17 * (-dx / R) + .10, .20 + .16 * (h1 - .5)) + node * .16 - (f > len_ - 1.4) * .12 - .30 * (np.abs(L - edge) < 1.6) * ~upper + .08 * (hsh(k, n, 5.) - .5) + even(nd.gaussian_filter(r.random(X.shape), 10)) * .035; C = pick(ROOFC, np.clip(tone, .02, .999)); g = (h2 < .20) & hump; C[g] = pick([0x33361f, 0x494f2b, 0x626b39, 0x7f8a4b, 0xa0aa62], np.clip(tone, .02, .999))[g]
    lo = base - 3.2; paint(v, ex(inside) & (Y < ex(T)) & (Y > ex(lo)), C[:, None, :]); near = inside & (L < 4 - jag * .5); e = np.hypot(ex(dx), (Y - ex(base + 1.6)) * 1.05); rim = ex(near & hump) & (Y < ex(T)) & (Y > ex(base - .2)); paint(v, rim & (e < R - 1.5), rgb(0x1d1a14)); shade(v, rim & (e >= R - 1.5), [0x8c7f55, 0xb3a673, 0xd8cd9a], .5 + .05 * (Y - ex(base)))
    un = ex(inside) & (Y <= ex(lo + 1)) & (Y > ex(lo - 1)); paint(v, un, pick(PLANKC, .2 + .5 * hsh(np.floor(X / 6), 3.))[:, None, :]); ka = np.floor(X / 20.) + .5; dr = X - ka * 20.; log = (np.abs(dr) < 3.1) & (L > 7) & (ax < a - 5); low = lo - .5 - np.sqrt(np.maximum(0, 3.1 ** 2 - dr * dr)) * 1.5; raf = ex(inside & log) & (Y <= ex(lo)) & (Y > ex(low)); paint(v, raf, pick(OLDER[:5], .22 + .35 * hsh(ka, np.floor(L / 15)) + .22 * ((L / 15) % 1 < .1))[:, None, :]); shade(v, raf & ex(L < 8.6), [0x6f6a44, 0xa9a26c, 0xd8d19c], .5 + 0 * Y)
    at = lambda s, x: float(prof(s, x))
    for sz in (-1, 1):
        for q in hold:
            p = [(x, at(q, x) + 7.6 + (q > .5) * 1.5, sz * b * (1 - q)) for x in np.linspace(-a + 5, a - 5, 9)]; stalk(v, p, 2.5, 2.5, seed * 7 + int(q * 50) + sz, OLDER, 17., True, 0., False); [lash(v, x, at(q, x) + 7.4 + (q > .5) * 1.5, sz * b * (1 - q), 2.6, 'x', 2.6) for x in np.arange(-a + 20, a - 12, 38)]
        for sx in (-1, 1): stalk(v, [(sx * (a - 3), at(q, a) + 3.6, sz * b * (1 - q)) for q in np.linspace(.02, 1, 7)], 3.9, 3.7, seed + sx + 3 * sz, OLDER, 19., True, 0., False)          # 박공의 통대
    if ridge:
        yr = y0 + rise + 5
        for z, y, c in ((-4.6, 0, 1), (4.6, 0, 2), (0, 7.4, 3)): stalk(v, [(-a - 7 + c, yr + y + lift, z), (-a * .5, yr + y, z), (a * .5, yr + y, z), (a + 7 - c, yr + y + lift, z)], 4.3, 4., seed * 3 + c, OLDER if c != 2 else DRYCANE, 21., True, 0., False)
        for x in np.linspace(-a + 16, a - 16, max(3, int(a / 24))):
            for z, y in ((0, 7.4),): lash(v, x, yr + 3 + lift * abs(x / a) ** 3, 0, 9.2, 'x', 3.4)
            for sz in (-1, 1): pole(v, (x - 1, yr + 15, -sz * 7), (x + 1, yr - 8, sz * 17), 2., seed + int(x), DRYCANE, 13.)          # 용마루를 타고 엇갈린 막대
    if inner: paint(v, ex((ax < inner[0]) & (az < inner[1])) & (Y < ex(lo + .5)) & (Y > y0 - 8) & ~v.on, rgb(DARK))
    v.T0, v.lo_, v.top_ = base, lo, T; return weather(v, 0., moss, seed + 2) if moss else v
def foot(v, S, W, D, h, skip=None, seed=3, size=(19., 11.), moss=.35):
    """벽 밑을 두른 돌. skip(k, U) 인 자리는 비운다"""
    for k in 'fbrl':
        L = W if k in 'fb' else D; q, U, N = span(v, S[k], -L - 3, L + 3, 0, h + 3, -7, 3); m = (np.abs(U) < L + 2.6) & (q.Y < h) & (N < 2.6) & (N > -6)
        if skip: m &= ~skip(k, U)
        rubble(q, m, U, q.Y, N, seed + ord(k), size, moss=moss)
def frame(v, S, W, D, H, posts, mid=None, r=5., y0=0, top=14):
    """기둥과 들보. posts: 벽마다 기둥의 자리, mid: 중방의 높이"""
    for k, us in posts.items():
        L = W if k in 'fb' else D; bar(v, S[k], -L, L, H - top, H - top + 9, 3.2, 5., cols=TIM, lo=.05, hi=.7)
        if mid and k != 'f': bar(v, S[k], -L, L, mid, mid + 4, 1.6, 6., cols=TIM)
        for u in us: bar(v, S[k], u - r, u + r, y0, H - top + 9, 2.9, u + ord(k), cols=TIM)
def hat(v, x, y, z, R, h, axis='z', seed=1, cols=DRYCANE):
    """삿갓. axis z 면 벽에 걸려 앞을 보고, y 면 위를 본다"""
    q = v.part(x - R - 2, x + R + 2, y - (R + 2 if axis == 'z' else 2), y + (R + 2 if axis == 'z' else h + 3), z - (2 if axis == 'z' else R + 2), z + (h + 3 if axis == 'z' else R + 2)); a, b, c = (q.X - x, q.Y - y, q.Z - z) if axis == 'z' else (q.X - x, q.Z - z, q.Y - y); d = np.hypot(a, b); t = h * np.clip(1 - d / R, 0, 1) ** .9; m = (d < R) & (c < t + .6) & (c > t - 1.7); th = np.arctan2(b, a); rib = ((th / 6.283 * 22 + 40) % 1) < .30; ring = (d % 3.4) < 1.; light = (-a * .45 + b * .4) / R; shade(q, m, cols, .56 + .22 * light - .20 * rib + .10 * ring - .25 * (d > R - 1.4), grain=.05)
def fan(v, x, y, z, R, turn=0., ink=0):
    """펼친 합죽선"""
    q = v.part(x - R - 2, x + R + 2, y - R * .5, y + R + 2, z - 1, z + 3); a, b = q.X - x, q.Y - y; d, th = np.hypot(a, b), np.arctan2(a, b) - turn; m = (d < R) & (np.abs(th) < 1.28) & (q.Z < z + 1.3) & (q.Z > z); fold = ((th * 9 + 40) % 1) < .5; shade(q, m, [0xbab49c, 0xd8d3bc, 0xefebd8, 0xfbf8ea], .56 + .22 * fold); shade(q, m & (d < R * .42), DRYCANE, .4 + .3 * fold); e = m & (np.abs(d - R * .72 - 2 * np.sin(th * 4 + ink)) < 1.1) & (np.abs(th - .1) < .8); shade(q, e, [(0x2c3a30, 0x4a6a4a), (0x5a1e1c, 0x8c3228), (0x1f2f4a, 0x38557e)][ink % 3], .5 + 0 * q.Y); shade(q, m & (np.abs(np.abs(th) - 1.24) < .07), TIM, .5 + 0 * q.Y)
def basket(v, x, y, z, R, h, seed=1, cols=DRYCANE, lid=False, flare=.72):
    """대바구니: 밑이 좁고 테를 둘렀다"""
    q = v.part(x - R - 3, x + R + 3, y - 1, y + h + 6, z - R - 3, z + R + 3); m = q.lathe([(y, R * flare, R * flare), (y + h * .5, R * (.5 + .5 * flare) * 1.04, R * (.5 + .5 * flare) * 1.04), (y + h, R, R)], c=(x, z)); a = np.arctan2(q.X - x, q.Z - z) * R; weave(q, m, a + 200, q.Y - y, 2.6, cols, seed); q.cut(q.lathe([(y + 2, R * flare - 2, R * flare - 2), (y + h + 1, R - 1.7, R - 1.7)], c=(x, z))); e = (np.abs(np.hypot(q.X - x, q.Z - z) - R + .2) < 1.5) & (np.abs(q.Y - y - h + .6) < 1.3); shade(q, e, cols, .66 + .2 * ((a + 90) % 5 < 1.4), grain=.05)
    if lid: k = q.ell((x, y + h, z), (R + .8, 4.4, R + .8)) & (q.Y > y + h - .6); weave(q, k, q.X + 200, q.Z + 200, 2.6, cols, seed + 3); q.put(q.ell((x, y + h + 4.4, z), (2., 1.8, 2.)), TIM[3:])
DYE = [[0x5a1c1e, 0x8a2f2a, 0xb4493a], [0x1e2c4c, 0x31487a, 0x4b6aa4], [0x8a6a1e, 0xb8902e, 0xdcb64a], [0x24503a, 0x3a7652, 0x5a9a6e]]
def dyebox(v, x, y, z, w, h, d, k=0):
    """채상: 물들인 대오리로 무늬를 놓아 엮은 상자"""
    q = v.part(x - w - 1, x + w + 1, y - 1, y + h + 1, z - d - 1, z + d + 1); m = (np.abs(q.X - x) < w) & (np.abs(q.Z - z) < d) & (q.Y > y) & (q.Y < y + h); u = np.where(np.abs(q.Z - z) > d - 1.1, q.X - x, q.Z - z); t = np.where(q.Y > y + h - 1.1, q.Z - z, q.Y - y - h / 2); u = np.where(q.Y > y + h - 1.1, q.X - x, u); g = np.floor((np.abs(u) + np.abs(t)) / 1.9) % 3; shade(q, m & (g == 0), DYE[k % 4], .7 + 0 * t); shade(q, m & (g == 1), DYE[(k + 1) % 4], .5 + 0 * t); shade(q, m & (g == 2), DRYCANE, .7 + 0 * t); e = m & ((np.abs(np.abs(q.X - x) - w + .5) < .9) & (np.abs(np.abs(q.Z - z) - d + .5) < .9) | (np.abs(q.Y - y - h * .66) < .8)); shade(q, e, TIM, .45 + 0 * t)
# ---- 죽세공방: 대바구니와 삿갓, 부채, 채상을 내다 파는 집. 마을의 가게
def weaver():
    W, D, H, F = 124, 80, 106, 15; v = Vox((-152, 0, -92), (152, H + 2, 152), 4); X, Y, Z = v.X, v.Y, v.Z; ax, az = np.abs(X), np.abs(Z); S = sides(W, D); room = (ax < W) & (az < D) & (Y < H); plaster(v, room, MUDG, 7); x0, x1 = -113, 20; u = np.where(az > D - 5, X, Z + 500); low = room & ((ax > W - 5) | (az > D - 5)) & (Y < 50); weave(v, low, u + 900, Y, 4.2, DRYCANE, 3.)
    foot(v, S, W, D, 13, lambda k, U: (k == 'f') & (np.abs(U - 73) < 31)); hole = (X > x0) & (X < x1) & (Y > F) & (Y < 88) & (Z > -14) & (Z < D + 5); v.cut(hole); back = nd.binary_dilation(hole) & v.on & (Y > F) & (Z < D - 4); weave(v, back, np.where(Z < -12, X, Z) + 700, Y, 5.2, [0x4a3f2a, 0x5f5236, 0x766845, 0x8d7e56], 8.); fl = (X > x0 - 2) & (X < x1 + 2) & (Y > F - 3) & (Y < F + .5) & (Z > -16) & (Z < D + 11); planks(v, fl, X, Z + 90, 8.6, PLANKC, 4.); beam(v, x0 - 4, x1 + 4, F - 9, F - 2, D + 8, D + 12, TIM, 3.)
    for x in (x0 + 4, -46, x1 - 4): rockfoot(v, x, D + 9, 6, 7)
    # 안쪽 선반 두 단: 채상, 바구니, 대나무 통
    for n, y in enumerate((F + 24, F + 47)):
        beam(v, x0, x1, y - 2.6, y, -14, 5, TIM, y * 1.); r = np.random.default_rng(31 + n); x = x0 + 12
        while x < x1 - 9:
            k = int(r.integers(0, 4))
            if k == 0: dyebox(v, x + 1, y, -4, 7, 8, 6, int(r.integers(0, 4))); dyebox(v, x + 1, y + 8, -4, 5, 6, 4.6, int(r.integers(0, 4))); x += 17
            elif k == 1: basket(v, x, y, -4, 7.4, 10, int(x), lid=True); x += 17
            elif k == 2: [pole(v, (x - 4 + j * 5, y, -5 + (j % 2) * 4), (x - 4 + j * 5, y + 12 + j * 2, -5 + (j % 2) * 4), 2.3, j, GREEN if j % 2 else OLDER, 9.) for j in range(3)]; x += 14
            else: [basket(v, x, y + j * 4.6, -4, 7.8 - j * .5, 5, int(x) + j, flare=.8) for j in range(3)]; x += 18
    # 마루에 내놓은 것: 큰 광주리에 꽂은 부채, 삿갓 더미, 포갠 바구니
    basket(v, -94, F, 52, 13, 15, 5); [pole(v, (-94 + 6 * np.sin(t), F + 4, 52 + 6 * np.cos(t)), (-94 + 10 * np.sin(t), F + 34 + 5 * np.cos(t * 3), 52 + 10 * np.cos(t)), 1.5, int(t * 9), OLDER if int(t) % 2 else GREEN, 11.) for t in np.arange(0, 6.2, .8)]
    for j in range(5): hat(v, -58 + j % 2, F + j * 4.2, 56, 15.5, 9, 'y', j)
    for j in range(4): basket(v, -20, F + j * 6, 54 + j % 2, 13 - j, 7, 20 + j, flare=.84)
    dyebox(v, 6, F, 60, 9, 11, 7.5, 0); dyebox(v, 6, F + 11, 60, 7, 8, 6, 1); dyebox(v, 6, F + 19, 60, 5, 6, 4.4, 2)
    for x, k in ((-96, 0), (-66, 1), (-36, 2), (-7, 0)): fan(v, x, 63, -12.6, 13, .0, k)
    # 지붕 밑으로 내민 대발 차양과 그것을 받친 대 기둥
    t = (Z - D) / 56; yy = 100 - 21 * t; m = (X > x0 - 9) & (X < x1 + 9) & (t > -.04) & (t < 1.02) & (np.abs(Y - yy) < 1.5); i = np.floor((X + 200) / 4.); shade(v, m, ROOFC[1:], .34 + .40 * hsh(i, 2.) + .16 * ((X + 200) % 4 < 1.2) - .25 * ((X + 200) % 4 > 3.) + .14 * (((Z + hsh(i) * 20) % 21) < 1.2), grain=.03)
    for z, y in ((D + 9, 93.6), (D + 31, 85.6), (D + 53, 77.4)): pole(v, (x0 - 11, y, z), (x1 + 11, y, z), 2.3, int(z), OLDER, 19.)
    for x in (x0 - 5, x1 + 5): pole(v, (x, 0, D + 53), (x, 80, D + 53), 3.4, int(x) + 200, GREEN, 17., True); lash(v, x, 77.4, D + 53, 3.4, 'x'); rockfoot(v, x, D + 53, 6.4, 5)
    # 문 달린 칸과 벽에 건 삿갓, 키
    leaf(v, S['f'], 73, 1, 'door', 56); bar(v, S['f'], 42, 104, 82, 87, 3., cols=TIM); bar(v, S['f'], x0 - 4, x1 + 4, 88, 94, 3.2, 2., cols=TIM); hat(v, 113, 62, D + 2, 10.5, 6, 'z', 7); hat(v, 113, 38, D + 2, 9., 5, 'z', 9)
    frame(v, S, W, D, H, dict(f=(-W + 5, 27, 43, 103, W - 4), b=(-W + 5, -62, 0, 62, W - 5), l=(-D + 5, 0, D - 5), r=(-D + 5, 0, D - 5)), 50)
    leaf(v, S['b'], -31, 58, 'window'); leaf(v, S['b'], 31, 58, 'window'); leaf(v, S['r'], 40, 58, 'window'); leaf(v, S['l'], -40, 58, 'window'); q = v.part(W, W + 12, 52, 84, -60, 60)          # 옆벽에 걸어 말리는 대오리 다발
    for z in (-52, -40, -28): [shade(v, (np.abs(X - W - 5 - j % 2) < 1.) & (np.abs(Z - z - j * 2.2 + 4) < 1.) & (Y > 34 + 7 * hsh(z + j)) & (Y < 92), DRYCANE, .45 + .1 * j) for j in range(4)]; lash(v, W + 5.5, 88, z, 4.4, 'y', 2.)
    v.shut = (Y > H - 1) & (ax < W) & (az < D); return v
def weaver_roof(): v = Vox((-166, 74, -124), (166, 200, 124), 4); canetile(v, 154, 112, 99, 70, inner=(124, 80), seed=5); gable(v, 124, 76, 99, 70, 106, MUDG); return v
# ---- 쇠부리 가마: 돌로 막은 둑 한가운데에 진흙 굴뚝이 선다. 마을의 심장
SOOT = [0x15120f, 0x241c18, 0x362923, 0x4b382e, 0x634a3b, 0x7c604b, 0x967760]; BRICK = [0x3a211b, 0x572c20, 0x753a26, 0x8f4b30, 0xa8623f]
def kiln():
    W, D, H = 100, 50, 104; v = Vox((-112, 0, -66), (112, 196, 78), 6); X, Y, Z = v.X, v.Y, v.Z; ax, az = np.abs(X), np.abs(Z); slant = (H - Y) * .075; n = noise(v, 4, 2); m = (ax < W) & (az < D + slant) & (Y < H + n * .7); shade(v, m, [0x4f4436, 0x605341, 0x72634d, 0x85745a], .45 + .18 * n, grain=.1)
    for sz in (-1, 1): q = v.part(-W - 1, W + 1, 0, H, 20 if sz > 0 else -66, 78 if sz > 0 else -20); out = np.abs(q.Z) - D - (H - q.Y) * .075; k = (np.abs(q.X) < W) & (q.Y < H - 3) & (out < 2) & (out > -6) & (np.sign(q.Z) == sz) & ~((sz > 0) & (np.abs(q.X) < 30) & (q.Y < 30 + np.sqrt(np.maximum(0, 900 - q.X ** 2)) * 1.05)); rubble(q, k, q.X, q.Y, out, 40 + sz, (25., 15.), moss=.30, lo=.05, hi=.74)
        # 아궁이: 둥근 홍예돌, 안쪽의 진흙 벽과 초롱구멍
    a = np.arctan2(X, Y - 30); e = np.where(Y < 30, ax, np.hypot(X, (Y - 30) / 1.05)); arch_ = (e < 24) & (Z > 16); v.cut(arch_ & (Z > 24)); ring = (e < 32.5) & (e > 23.5) & (Z > 24) & (Z < D + 5.5 + slant) & (Y < 64); i = np.where(Y < 30, np.floor(Y / 10.) + 50 * np.sign(X), np.floor(a / .30)); f = np.where(Y < 30, (Y / 10.) % 1, (a / .30) % 1); shade(v, ring, SOOT[2:], .36 + .34 * hsh(i, 2.) - .5 * (f < .10) + .16 * (e > 30) - .25 * (e < 25), grain=.05); back = v.on & (e < 25) & (Z > 20) & (Z < 27); shade(v, back, BRICK, .40 + .22 * n - .006 * Y, grain=.08); tap = (np.hypot(X, Y - 15) < 6.5) & (Z > 12) & (Z < 32); v.cut(tap & (np.hypot(X, Y - 15) < 4.6)); shade(v, tap & v.on, SOOT, .14 + 0 * Y); fl = (e < 24) & (Y < 2.4) & (Z > 22) & (Z < D + 6); shade(v, fl, SOOT[1:], .42 + .2 * n, grain=.2)
    r = np.random.default_rng(3); [v.clay(v.ell((x, 2, z), (R, R * .7, R)), SOOT[:5], bias=-.06, blot=.1) for x, z, R in ((r.uniform(-20, 20), r.uniform(26, 50), r.uniform(1.8, 3.6)) for _ in range(24)) if abs(x) > 5]
    s = (e < 52) & (Y > 26) & (Z > 30) & v.on; w = np.clip(1 - (e - 24) / 34, 0, 1) * np.clip((Y - 20) / 40, 0, 1) * (.8 + .25 * n); v.c[s] = (v.c * (1 - .66 * np.clip(w, 0, 1))[..., None])[s]          # 아궁이 위로 그을린 자국
    # 둑을 받친 통나무와 가로대
    for x in (-91, -43, 43, 91):
        for sz in (-1, 1): stalkwood(v, [(x, 0, sz * (D + 11)), (x, H + 7, sz * (D + 3.4))], 5.4, x + sz * 7.)
    for y in (38, 84):
        for sz in (-1, 1):
            for p, q in (((-W, -36), (36, W)) if y == 38 and sz > 0 else ((-W, W),)): stalkwood(v, [(p, y, sz * (D + 10 + (H - y) * .075)), (q, y, sz * (D + 10 + (H - y) * .075))], 3.7, y + sz)
        for x in (-91, -43, 43, 91): [lash(v, x, y, sz * (D + 8 + (H - y) * .075), 5.6, 'y', 4.) for sz in (-1, 1)]
    # 진흙 굴뚝: 쇠테 셋, 그을린 아가리
    t = np.clip((Y - H) / 84, 0, 1); rx, rz = 46 - 14 * t ** .8, 39 - 11.5 * t ** .8; d = np.hypot(X / rx, Z / rz); body = (d < 1 + n * .012) & (Y > H - 4) & (Y < H + 84); v.clay(body, CLAYPOT, bias=-.03, deep=.95, blot=.20, grain=.05); v.finish(); k = body & v.on; dark = np.clip((Y - H - 34) / 50, 0, 1) ** 1.5 * (.75 + .14 * n); v.c[k] = (v.c * (1 - .62 * np.clip(dark, 0, 1))[..., None])[k]; seam = body & (((Y - H) % 15.5) < 1.) ; v.c[seam] *= .72
    for y in (H + 14, H + 46, H + 76): shade(v, (d < 1.045) & (d > .9) & (np.abs(Y - y) < 2.3), IRON, .40 + .26 * (-X / 60) + .20 * (Y > y + .6) - .1 * (Y < y - 1.)); [shade(v, v.ell((np.sin(q) * (46 - 14 * ((y - H) / 84) ** .8) * 1.05, y, np.cos(q) * (39 - 11.5 * ((y - H) / 84) ** .8) * 1.05), (1.6, 1.6, 1.6)), IRON, .9 + 0 * Y) for q in np.arange(0, 6.28, .628)]
    v.cut((d < .60) & (Y > H + 40)); k = nd.binary_dilation((d < .60) & (Y > H + 40)) & v.on; shade(v, k, SOOT, .10 + .28 * np.clip((Y - H - 50) / 34, 0, 1)); lip = (d < 1.04) & (d > .60) & (Y > H + 80.4) & (Y < H + 86); shade(v, lip, SOOT[1:], .34 + .2 * n + .2 * (d > .9), grain=.1)
    f = lambda t: (np.sin(t * 6.283) * 42.6, H + 32 + 1.5 * np.sin(t * 18.85), np.cos(t * 6.283) * 36.); rope(v, f, 44, 2.5)          # 굴뚝에 두른 금줄
    for i in range(8): x, y, z = f((i + .5) / 8); paper(v, x * 1.07, y - 2, z * 1.08, (i + .5) / 8 * 6.283, 3, 3.)
    w = noise(v, 3, 9); top = v.on & ~np.pad(v.on, ((0, 0), (0, 1), (0, 0)))[:, 1:] & (Y > H - 3) & (d > 1.1) & (Y < H + 4); shade(v, top & (w > .5), MOSSY, .4 + .1 * w, grain=.2); return v
def stalkwood(v, pts, r, id=0.):
    """껍질 벗긴 통나무"""
    a, b = (np.array(p, float) for p in pts); q = v.part(min(a[0], b[0]) - r - 2, max(a[0], b[0]) + r + 2, min(a[1], b[1]) - r - 2, max(a[1], b[1]) + r + 2, min(a[2], b[2]) - r - 2, max(a[2], b[2]) + r + 2); d = b - a; L = np.sqrt(d @ d); u = d / L; t = (q.X - a[0]) * u[0] + (q.Y - a[1]) * u[1] + (q.Z - a[2]) * u[2]; ex, ey, ez = q.X - a[0] - t * u[0], q.Y - a[1] - t * u[1], q.Z - a[2] - t * u[2]; e = np.sqrt(ex * ex + ey * ey + ez * ez); m = (e < r) & (t > 0) & (t < L); th = np.arctan2(ez, ex + ey) * r; wood(q, m, t, th + 60, TIM, id, lo=.14, hi=.84); key = (-ex * .45 + ey * .6 + ez * .45) / r; q.c[m] = (q.c * (1 + .20 * key)[..., None])[m]; end = m & ((t < 1.2) | (t > L - 1.2)); shade(q, end, END, np.where(e < r * .3, .3, np.where(e < r * .7, .7, .45)))
def kiln_side():
    """가마 둑의 날개: 밖으로 갈수록 낮아진다. x=0 이 가마에 닿는 쪽"""
    L, D, H = 156, 50, 104; v = Vox((-4, 0, -66), (168, 116, 66), 6); X, Y, Z = v.X, v.Y, v.Z; az = np.abs(Z); h = H - 84 * np.clip((X - 22) / (L - 30), 0, 1) ** 1.05; slant = (H - Y) * .075; n = noise(v, 4, 7); end = L - (Y * .22); m = (X > -2) & (X < end) & (az < D + slant) & (Y < h + n * .8); shade(v, m, [0x4f4436, 0x605341, 0x72634d, 0x85745a], .45 + .18 * n, grain=.1)
    for sz in (-1, 1): q = v.part(-4, 168, 0, 110, 20 if sz > 0 else -66, 66 if sz > 0 else -20); out = np.abs(q.Z) - D - (H - q.Y) * .075; hh = H - 84 * np.clip((q.X - 22) / (L - 30), 0, 1) ** 1.05; k = (q.X > -2) & (q.X < L - q.Y * .22) & (q.Y < hh - 2) & (out < 2) & (out > -6) & (np.sign(q.Z) == sz); rubble(q, k, q.X, q.Y, out, 50 + sz, (25., 15.), moss=.42, lo=.05, hi=.74)
    q = v.part(110, 168, 0, 60, -60, 60); out = q.X - L + q.Y * .22; k = (np.abs(q.Z) < D + 6) & (q.Y < 20) & (out < 2) & (out > -7); rubble(q, k, q.Z, q.Y, out, 61, (24., 13.), moss=.5, lo=.05, hi=.74)
    top = v.on & ~np.pad(v.on, ((0, 0), (0, 1), (0, 0)))[:, 1:]; w = noise(v, 5, 9); shade(v, top & (az > 20 + 5 * w), MOSSY, .42 + .14 * w, grain=.2)
    for i in range(7): x = 34 + i * 17; y = float(H - 84 * np.clip((x - 22) / (L - 30), 0, 1) ** 1.05); stalkwood(v, [(x, y + 1, -19), (x, y + 1, 19)], 3.2, i * 3.)          # 오르내리는 통나무 디딤
    return v
# ---- 다락 창고: 쥐와 물을 피해 기둥 위에 올린 곳간
def loft():
    W, D, F, H = 88, 66, 58, 136; v = Vox((-112, 0, -84), (112, H + 2, 146), 4); X, Y, Z = v.X, v.Y, v.Z; ax, az = np.abs(X), np.abs(Z); S = sides(W, D); room = (ax < W) & (az < D) & (Y > F) & (Y < H); u = np.where(az > D - 5, X, Z + 500); planks(v, room, Y, u + 700, 11., PLANKC, 3.)
    for k, L in (('f', W), ('b', W), ('l', D), ('r', D)):          # 대로 엮은 벽판
        for a, b in (((-W + 9, -33), (33, W - 9)) if k == 'f' else ((-L + 9, -4), (4, L - 9))): q, U, N = span(v, S[k], a, b, F + 10, H - 20, -3, 2); m = (U > a) & (U < b) & (q.Y > F + 10) & (q.Y < H - 20) & (N < 1.) & (N > -3); weave(q, m, U + 900, q.Y, 4.6, DRYCANE, ord(k) + a); bar(v, S[k], a - 1, b + 1, F + 10, F + 13, 2.2, 1., cols=OLDER[:4]); bar(v, S[k], a - 1, b + 1, H - 24, H - 21, 2.2, 2., cols=OLDER[:4])
    for x in (-74, 0, 74):
        for z in (-54, 54): rockfoot(v, x, z, 11, 8, 3); pillar(v, x, z, 5, F - 6, 6.4, TIM, x + z * .3); q = v.part(x - 16, x + 16, F - 17, F - 10, z - 16, z + 16); d = np.hypot(q.X - x, q.Z - z); planks(q, (d < 13.5) & (q.Y > F - 15) & (q.Y < F - 12), q.X, q.Z + 90, 8., PLANKC, x + z)          # 쥐가 오르지 못하게 끼운 둥근 널
    m = (ax < W + 6) & (Z > -D - 5) & (Z < D + 42) & (Y > F - 4) & (Y < F + 1); planks(v, m, Z, X + 300, 9., PLANKC, 2.); [beam(v, -W - 4, W + 4, F - 11, F - 4, z - 4, z + 4, TIM, z * 1.) for z in (-54, 54, D + 36)]
    for x in (-W + 2, 0, W - 2): pillar(v, x, D + 36, 5, F - 8, 4.4, TIM, x * 1.); rockfoot(v, x, D + 36, 8, 6, 5)
    # 툇마루의 난간, 널문, 사다리
    for a, b in ((-W - 3, 20), (58, W + 3)):
        for y in (F + 12, F + 26): pole(v, (a, y, D + 39), (b, y, D + 39), 2.1, int(a + y) + 300, OLDER, 15.)
        for x in np.arange(a + 2, b, 17.): pole(v, (x, F, D + 39), (x, F + 29, D + 39), 2.3, int(x) + 200, GREEN if int(x) % 3 else OLDER, 13.)
    for sx in (-1, 1): [pole(v, (sx * (W + 3), y, D + 3), (sx * (W + 3), y, D + 39), 2.1, int(y) + sx, OLDER, 15.) for y in (F + 12, F + 26)]
    m = (ax < 27) & (Y > F + 1) & (Y < H - 21) & (Z > D - 2) & (Z < D + 2.6); planks(v, m, Y, X + 460.5, 10.8, [0x3d2c26, 0x4e382f, 0x604639, 0x735644], 7.); v.cut((np.abs(X) < .6) & (Z > D + .6) & (Y > F + 2) & (Y < H - 22)); fr = (ax < 32) & (Y < H - 15) & (Y > F) & ~((ax < 27) & (Y < H - 21)) & (Z > D - 2) & (Z < D + 5); wood(v, fr, np.where(Y > H - 21, X, Y), np.where(Y > H - 21, Y, X), TIM, 3., lo=.05, hi=.65)
    for y in (F + 14, F + 42): q = (ax < 25) & (ax > 2) & (np.abs(Y - y) < 2.6) & (Z > D) & (Z < D + 3.6); shade(v, q, IRON, .42 + .25 * (Y > y + 1.2)); q = (((ax - 7) % 8.) < 2.) & (np.abs(Y - y) < 1.1) & (Z > D + 2.6) & (Z < D + 4.6) & (ax > 6) & (ax < 24); shade(v, q, IRON, .95)
    shade(v, (ax < 9) & (np.abs(Y - F - 28) < 2.2) & (Z > D + 2.4) & (Z < D + 5.4), BRASS, .5 + .1 * (Y - F - 28))
    for sx in (-1, 1): pole(v, (39 + sx * 9.5, 0, D + 72), (39 + sx * 9.5, F + 24, D + 33), 2.9, 77 + sx, OLDER, 16.)
    for i in range(7): t = (i + .7) / 8.6; y = (F + 24) * t; z = D + 72 - 39 * t; pole(v, (26, y, z), (52, y, z), 2.1, 60 + i, DRYCANE, 17.); [lash(v, 39 + sx * 9.5, y, z, 2.9, 'x', 2.) for sx in (-1, 1)]
    frame(v, S, W, D, H, dict(f=(-W + 4, W - 4), b=(-W + 4, 0, W - 4), l=(-D + 4, 0, D - 4), r=(-D + 4, 0, D - 4)), None, 4.4, F)
    # 마루 밑에 넣어 둔 것: 항아리와 대 묶음
    for x, z, R in ((-44, 8, 15), (-48, -24, 13), (-20, -6, 12)): q = v.part(x - R - 3, x + R + 3, 0, 46, z - R - 3, z + R + 3); q.clay(q.lathe([(0, R * .55, R * .55), (R * .9, R, R), (R * 1.7, R * .86, R * .86), (R * 2., R * .6, R * .6)], c=(x, z)), [0x1f1714, 0x36251e, 0x523829, 0x704e38, 0x8d6a4d], bias=.0, blot=.08, gloss=.5); q.clay(q.ell((x, R * 2., z), (R * .74, 3.4, R * .74)), LID, bias=.05, gloss=.2)
    for j in range(3): [pole(v, (28 + i * 7 + j * 3.5, 4 + j * 6, -44), (28 + i * 7 + j * 3.5, 4 + j * 6, 46), 3.2, i * 7 + j * 31, (GREEN, OLDER, DRYCANE)[(i + j) % 3], 16.) for i in range(5 - j)]
    v.shut = (Y > H - 1) & (ax < W) & (az < D); return v
def loft_roof(): v = Vox((-132, 106, -112), (132, 226, 112), 4); thatch(v, 124, 104, 132, 76, inner=(88, 66), seed=15); weather(v, .74, .30, 15); return v
# ---- 대통밥집: 대통에 밥을 쪄 파는 집. 묵어 가는 방도 있다
def steamer(v, x, y, z, r, n=3, seed=1):
    """솥 위에 얹은 대나무 찜통. n 단"""
    for i in range(n): q = v.part(x - r - 2, x + r + 2, y, y + n * 8 + 6, z - r - 2, z + r + 2); d = np.hypot(q.X - x, q.Z - z); a = np.arctan2(q.X - x, q.Z - z) * r; m = (d < r - (i % 2) * .6) & (q.Y > y + i * 8) & (q.Y < y + i * 8 + 7.4); shade(q, m, DRYCANE, .44 + .3 * hsh(np.floor(a / 3), i, seed) + .16 * ((q.Y - y) % 8 > 5.8) - .2 * ((q.Y - y) % 8 < 1.2), grain=.04)
    q = v.part(x - r - 2, x + r + 2, y + n * 8 - 2, y + n * 8 + 8, z - r - 2, z + r + 2); k = q.ell((x, y + n * 8 - 1, z), (r - .4, 5.6, r - .4)) & (q.Y > y + n * 8 - 1); weave(q, k, q.X + 200, q.Z + 200, 3., DRYCANE, seed); q.put(q.ell((x, y + n * 8 + 5, z), (2.4, 2., 2.4)), TIM[3:])
def ricetube(v, x, y, z, r=3.4, h=9., seed=1, rice=True):
    """대통밥: 밥과 대추를 담은 대통"""
    q = v.part(x - r - 2, x + r + 2, y, y + h + 3, z - r - 2, z + r + 2); d = np.hypot(q.X - x, q.Z - z); m = (d < r) & (q.Y > y) & (q.Y < y + h); shade(q, m, GREEN, .44 + .28 * ((-q.X + x) * .5 + (q.Z - z) * .5) / r + .25 * (np.abs(q.Y - y - 1.4) < .8)); shade(q, m & (q.Y > y + h - 1.2) & (d > r - 1.2), [0xc4b47a, 0xe2d49a], .6)
    if rice: shade(q, (d < r - .9) & (q.Y > y + h - 2) & (q.Y < y + h + .6), [0xd8d0ba, 0xf2ecd8, 0xfffaf0], .5 + .5 * (q.rough - .5)); q.put(q.ell((x + .6, y + h + .6, z), (1.1, .9, 1.1)), [0x8a2a1e])
def bapjip():
    W, D, H = 140, 70, 102; v = Vox((-152, 0, -80), (152, H + 2, 122), 4); X, Y, Z = v.X, v.Y, v.Z; ax, az = np.abs(X), np.abs(Z); S = sides(W, D); room = (ax < W) & (az < D) & (Y < H); plaster(v, room, MUDG, 17); foot(v, S, W, D, 16, lambda k, U: (k == 'f') & (U < 6), 23); x0, x1 = -131, -4
    hole = (X > x0) & (X < x1) & (Y > 2.5) & (Y < 84) & (Z > -46) & (Z < D + 5); v.cut(hole); back = nd.binary_dilation(hole) & v.on & (Y > 3) & (Z < D - 4); plaster(v, back, INNER, 5); fl = (X > x0 - 2) & (X < x1 + 2) & (Y < 3) & (Z > -48) & (Z < D + 2); v.on |= fl; shade(v, fl, [0x473a2e, 0x554638, 0x635243, 0x71604e], .5 + even(nd.gaussian_filter(v.rough, 3.)) * .12)
    # 부뚜막: 솥 둘, 찜통, 아궁이의 불
    q = v.part(x0 - 2, x1 + 2, 0, 34, -48, 4); m = (q.X > x0) & (q.X < -22) & (q.Y < 29) & (q.Z > -46) & (q.Z < -4 + 1.4 * np.sin(q.X * .3)); q.clay(m, CLAYPOT, bias=-.05, deep=.8, blot=.2); r = np.random.default_rng(8)
    for xc, n in ((-103, 4), (-57, 3)):
        cauldron(v, xc, 31, -25, 16.5); steamer(v, xc, 36, -25, 15, n, xc); q = v.part(xc - 14, xc + 14, 2, 25, -18, 6); mo = (np.abs(q.X - xc) < 10) & (q.Y > 3) & (q.Y < 12 + np.sqrt(np.maximum(0, 100 - (q.X - xc) ** 2)) * .7) & (q.Z > -18); q.cut(mo); hot = nd.binary_dilation(mo) & q.on; shade(q, hot, EMBER[:3], .25 + .4 * q.soft, glow=.5)
        for i in range(12): x, z = xc + (r.random() - .5) * 15, -15 + r.random() * 12; q.put(q.ell((x, 5 + r.random() * 2, z), (2.4, 1.9, 2.4)), EMBER[2:] if i % 3 else [0x3a1d18], glow=.9 if i % 3 else .1)
        for k in (-1, 0, 1): t = (q.Y - 6) / (11 - 3 * abs(k)); q2 = (np.hypot(q.X - xc - k * 4.4, q.Z + 9) < 3. * (1 - np.clip(t, 0, 1)) ** .8) & (t > 0) & (t < 1); shade(q, q2, EMBER[1:], .4 + .5 * (1 - t), glow=1)
    # 벽 선반의 대통, 앞 좌판의 대통밥과 주전자
    for y in (58, 73): beam(v, x0 + 2, x1 - 2, y - 2.4, y, -46, -35, TIM, y * 1.); [ricetube(v, x0 + 9 + i * 9.6, y, -40.5, 3.5, 8 + 2 * (i % 3), i, False) for i in range(12)]
    m = (X > x0 - 2) & (X < -26) & (Y > 28) & (Y < 31.5) & (Z > D - 20) & (Z < D + 6); planks(v, m, X, Z + 90, 8.6, PLANKC, 6.); [beam(v, x - 2.4, x + 2.4, 2, 28, z - 2.4, z + 2.4, TIM, x + z) for x in (x0 + 4, -78, -32) for z in (D - 16, D + 2)]; [ricetube(v, x0 + 10 + i * 10 + (j % 2) * 4, 31.5, D - 13 + j * 8, 3.7, 8.5, i) for i in range(7) for j in range(2)]
    q = v.part(-52, -28, 30, 54, D - 20, D + 6); q.clay(q.lathe([(31.5, 6, 6), (36, 8.6, 8.6), (42, 7.4, 7.4), (46, 3.6, 3.6), (48, 4.4, 4.4)], c=(-40, D - 7)), [0x6e4318, 0x9a6420, 0xc98c30, 0xeab64f], bias=.06, gloss=.6); q.clay(q.line([(-33, 38, D - 7), (-29, 43, D - 7), (-28.4, 46, D - 7)], 1.5, 1.), [0x9a6420, 0xc98c30, 0xeab64f], gloss=.6)
    # 방과 툇마루
    F = 20; m = (X > 2) & (X < W + 1) & (Z > D - 3) & (Z < D + 30) & (Y > F - 4) & (Y < F); planks(v, m, X, Z, 7.6, PLANKC[1:], 9.); beam(v, 2, W + 1, F - 8, F - 1, D + 28, D + 31.4, TIM, 2.); q, m = block(v, 3, W, 2, F - 4, D - 1, D + 1); paint(q, m, rgb(0x231b1c)); [(rockfoot(v, x, D + 27, 6, 6), beam(v, x - 2.6, x + 2.6, 4, F - 3, D + 24, D + 29, TIM, x * 1.)) for x in (8, 72, W - 4)]
    for u in (38, 104): leaf(v, S['f'], u, F - 2, 'door', 50); bar(v, S['f'], u - 30, u + 30, F + 78, F + 81.5, 3., cols=TIM); bar(v, S['f'], u - 30, u + 30, F - 2, F + 1, 3., cols=TIM)
    frame(v, S, W, D, H, dict(f=(-W + 5, 3, 71, W - 5), b=(-W + 5, -70, 0, 70, W - 5), r=(-D + 5, 0, D - 5), l=(-D + 5, 0, D - 5)), 52); pillar(v, -66, D - 5, 3, H - 10, 5., TIM, 2.); rockfoot(v, -66, D - 5, 8, 6); bar(v, S['f'], x0 - 4, x1 + 4, 84, 89, 3.2, 2., cols=TIM)
    leaf(v, S['b'], -35, 56, 'window'); leaf(v, S['b'], 35, 56, 'window'); leaf(v, S['r'], 36, 56, 'window'); [string(v, x, 84, D + 5, 6, n) for x, n in ((-118, 1), (-108, 0), (-20, 2))]
    # 처마에 매단 큰 대통(간판)과 등
    q = v.part(-64, -14, 46, 92, D + 8, D + 34); stalk(q, [(-58, 72, D + 21), (-20, 72, D + 21)], 9.4, 9.4, 5, GREEN, 30., True, 8., True); d = np.hypot(q.Y - 72, q.Z - D - 21); e = (q.X > -21.6) & (q.X < -18) & (d < 9.6); shade(q, e, [0xc4b47a, 0xe2d49a, 0xf6edc4], .5); q.cut((q.X > -24) & (d < 7.4)); shade(q, (q.X > -25.5) & (q.X < -23.4) & (d < 7.8), [0xd8d0ba, 0xf2ecd8, 0xfffaf0], .5 + .6 * (q.rough - .5)); [q.put(q.cap((x, 100, D + 21), (x, 80, D + 21), .8), CORD[2:]) for x in (-50, -28)]; [lash(v, x, 72, D + 21, 9.4, 'x', 2.) for x in (-50, -28)]
    for x in (12, W - 8): q = v.part(x - 9, x + 9, 52, H, D + 10, D + 28); tube_lamp(q, x, 84, D + 19); q.put(q.cap((x, 96, D + 19), (x, 84, D + 19), .7), CORD[2:])
    v.shut = (Y > H - 1) & (ax < W) & (az < D); return v
def tube_lamp(v, x, y, z, r=5.4, h=22.):
    """대통등: 구멍을 뚫은 대통에서 불빛이 새어 나온다. y 가 윗면"""
    d = np.hypot(v.X - x, v.Z - z); a = np.arctan2(v.X - x, v.Z - z); t = y - v.Y; m = (d < r + .6 * ((np.abs(t - 2) < 1.2) | (np.abs(t - h + 2) < 1.2))) & (t > 0) & (t < h); shade(v, m, GREEN, .46 + .26 * ((-v.X + x) * .5 + (v.Z - z) * .5) / r + .2 * (np.abs(t - 2) < 1.2)); win = m & (t > 4.5) & (t < h - 4.5) & ((np.abs(((a / 6.283 * 6 + 6) % 1) - .5) < .30)) & (((t - 4.5) % 6.5) < 5.); shade(v, win, [0xffc65c, 0xffdc8c, 0xfff0c0], .5 + .1 * np.cos(t), glow=.95); shade(v, (d < r - 1) & (t > -1.4) & (t < .4), TIM, .4)
def bapjip_roof():
    v = Vox((-184, 72, -116), (184, 200, 116), 4); thatch(v, 174, 106, 97, 78, inner=(140, 70), seed=16); weather(v, .66, .22, 6)
    for z0 in (-1, 1): pts = [(x, v.top_[int(np.clip(x - v.lo[0], 0, v.n[0] - 1)), int(z0 * 46 - v.lo[2])] + 2, z0 * 46) for x in np.linspace(-128, 128, 9)]; stalk(v, pts, 2.6, 2.6, 30 + z0, OLDER, 19., True, 0., False); [lash(v, x, y, z, 2.7, 'x', 2.8) for x, y, z in pts[::2]]
    return v
# ---- 왕대 어른 집: 이끼 앉은 기와, 한쪽 끝을 높인 누마루에 발을 드리웠다
def blind(v, x0, x1, y0, y1, z, t=1.3, side=False, id=0.):
    """대발: 가는 살을 옆으로 엮고 가장자리에 남색 천을 둘렀다. 아래 끝은 말려 있다"""
    q = v.part(*((x0 - 2, x1 + 2, y0 - 6, y1 + 1, z - 6, z + 6) if not side else (z - 6, z + 6, y0 - 6, y1 + 1, x0 - 2, x1 + 2))); u, o = (q.Z, q.X) if side else (q.X, q.Z); m = (u > x0) & (u < x1) & (q.Y > y0) & (q.Y < y1) & (np.abs(o - z) < t); shade(q, m, DRYCANE, .30 + .36 * ((q.Y + 40) % 2 < 1) + .14 * (hsh(np.floor(q.Y / 2), id) - .5) - .10 * (((u - x0) % 14) < 1.2), grain=.03); shade(q, m & ((u < x0 + 3.4) | (u > x1 - 3.4) | (q.Y > y1 - 4)), [0x1d2438, 0x2a3550, 0x3b4a6c], .5); d = np.hypot(q.Y - y0, o - z); shade(q, (d < 3.9) & (u > x0 - 1) & (u < x1 + 1), DRYCANE, .40 + .32 * ((d * 1.3) % 1.6 < .8) + .1 * (q.Y > y0))
def wangdae():
    W, D, B, H = 156, 84, 20, 136; v = Vox((-184, 0, -112), (184, H + 2, 158), 4); X, Y, Z = v.X, v.Y, v.Z; ax, az = np.abs(X), np.abs(Z); S = sides(W, D)
    for k, L, o in (('f', W + 20, D + 22), ('b', W + 20, D + 22), ('l', D + 22, W + 20), ('r', D + 22, W + 20)): q, U, N = span(v, sides(W + 20, D + 22)[k], -L, L, 0, B, -7, 3); rubble(q, (np.abs(U) < L + 1.6) & (q.Y < B - 3) & (N < 1.8) & (N > -6), U, q.Y, N, 70 + ord(k), (27., 9.), moss=.4)
    m = (ax < W + 18) & (az < D + 20) & (Y < B - 1); v.on |= m; cap_ = (ax < W + 23) & (az < D + 25) & (Y > B - 4) & (Y < B); slab_top(v, cap_, B, 5, (31., 19.)); v.c[cap_] *= .86
    F = B + 15; x1 = 72; F2 = B + 30; room = (X > -W) & (X < x1) & (az < D) & (Y > B) & (Y < H); plaster(v, room, HOE, 7); hall = (X > -22) & (X < x1 - 4) & (Z > -D + 7) & (Z < D + 1) & (Y > F) & (Y < H - 13); v.cut(hall); w = nd.binary_dilation(hall) & v.on & (Y > F) & (Y < H - 12); plaster(v, w, [0x8c8671, 0x969079, 0xa09a82, 0xaaa48b], 8)
    m = (X > -W - 1) & (X < x1 + 2) & (Z < D + 7) & (Z > -D + 2) & (Y > F - 5) & (Y < F + .5) & ((X > -24) | (Z > D - 3)); planks(v, m, X, Z, 9., PLANKC, 9.); beam(v, -W - 1, x1 + 2, F - 8, F - 1, D + 5, D + 8.4, TIM, 2.); q, m = block(v, -W, x1, B, F - 7, D - 8, D + 1); paint(q, m, rgb(0x211a1b)); [pillar(v, x, D + 4, B, F - 5, 3.2, TIM, x * 1.) for x in range(-150, 73, 32)]
    # 누마루: 돌기둥 위의 마루방, 세 면이 트이고 난간을 둘렀다
    m = (X > x1 - 4) & (X < W + 6) & (Z > -D - 4) & (Z < D + 18) & (Y > F2 - 5) & (Y < F2 + .5); planks(v, m, Z, X + 200, 9., PLANKC, 4.); e = m & ((X > W + 2) | (Z > D + 14) | (Z < -D)); wood(v, e, np.where(X > W + 2, Z, X), Y, TIM, 5.)
    for x in (x1, 114, W - 2):
        for z in (-D + 4, 0, D + 12):
            if x == 114 and z == 0: continue
            q = v.part(x - 9, x + 9, B - 2, F2 - 4, z - 9, z + 9); w = 7.4 - .10 * (q.Y - B); k = (np.maximum(np.abs(q.X - x), np.abs(q.Z - z)) < w) & (q.Y > B - 1); shade(q, k, ROCK + TOP, .42 + .20 * ((q.Z - z) > w - 1.2) + .05 * even(nd.gaussian_filter(q.rough, 2.)), grain=.03); pillar(v, x, z, F2, H, 5., TIM, x + z * .3)
    dark = (X > x1 - 2) & (X < W - 8) & (Z > -D + 8) & (Z < D + 6) & (Y > B) & (Y < F2 - 5); paint(v, dark & (Z < -D + 14), rgb(0x1d1718))
    for y, t in ((F2 + 10, 0.), (F2 + 25, 1.2)):
        beam(v, x1 + 6, W + 4 + t, y, y + 3.4, D + 14 - t, D + 17 + t, TIM, y); beam(v, x1 + 6, W + 4 + t, y, y + 3.4, -D - 3 - t, -D + t, TIM, y + 1); beam(v, W + 1 - t, W + 4 + t, y, y + 3.4, -D - 2, D + 16, TIM, y + 2)
    for x in np.arange(x1 + 12, W + 2, 12.): beam(v, x - 1.3, x + 1.3, F2, F2 + 26, D + 14.4, D + 16.6, TIM, x); beam(v, x - 1.3, x + 1.3, F2, F2 + 26, -D - 2.6, -D - .4, TIM, x)
    for z in np.arange(-D + 2, D + 12, 12.): beam(v, W + 1.4, W + 3.6, F2, F2 + 26, z - 1.3, z + 1.3, TIM, z)
    for a, b, lo in ((x1 + 7, 110, 44), (118, W - 8, 30)): blind(v, a, b, H - lo, H - 13, D + 13, id=a)
    blind(v, -D + 12, -4, H - 32, H - 13, W - 1, side=True, id=3.); blind(v, 6, D + 4, H - 48, H - 13, W - 1, side=True, id=4.); blind(v, x1 + 7, W - 8, H - 60, H - 13, -D + 4, id=7.)
    # 누마루 안의 서안과 차, 대금
    beam(v, 96, 128, F2 + 10, F2 + 12.6, -6, 12, RED, 4.); [beam(v, x - 1.4, x + 1.4, F2, F2 + 10, z - 1.4, z + 1.4, RED, 5.) for x in (99, 125) for z in (-3, 9)]; scroll(v, 106, F2 + 12.6, 3, 7.4, CREAM, 0x2d5a9a); pole(v, (116, F2 + 14, -2), (116, F2 + 14, 10), 1.2, 4, DRYCANE, 6.); q = v.part(76, 96, F2, F2 + 8, 20, 50); q.put(q.ell((86, F2 + .5, 36), (9, 4, 9), 3) & (q.Y > F2), [0x2a3550, 0x3b4a6c])
    # 대청: 대를 친 병풍과 꽃병
    fold = 5. * np.abs(((X + 60) / 17) % 2 - 1); z = -D + 20 + fold; m = (X > -14) & (X < x1 - 10) & (np.abs(Z - z) < 1.6) & (Y > F) & (Y < F + 54); shade(v, m, CREAM, .72 - .1 * (((X + 60) % 17) < 1.4)); cx = (np.floor((X + 60) / 17) + .5) * 17 - 60; h1 = hsh(np.floor((X + 60) / 17), 3.); stem = m & (np.abs(X - cx - 3 * (h1 - .5) * (Y - F) / 20) < .9) & (Y < F + 46) & (Y > F + 5) & ((Y - F + 7 * h1) % 11 > 1); paint(v, stem, rgb(0x2f4038)); lf = m & (((np.abs((X - cx) * .5 + (Y - F - 34 - 9 * h1)) < 1.1) & (np.abs(X - cx) < 6)) | ((np.abs((X - cx) * -.7 + (Y - F - 27 - 11 * h1)) < 1.1) & (np.abs(X - cx - 2) < 5))); paint(v, lf, rgb(0x3c5346)); edge = m & ((Y > F + 51) | (Y < F + 3.4) | (((X + 60) % 17) < 1.1)); paint(v, edge, rgb(0x2a3550))
    q = v.part(-16, 8, F, F + 60, 10, 40); q.clay(q.lathe([(F, 5, 5), (F + 7, 8, 8), (F + 15, 6.6, 6.6), (F + 19, 3.6, 3.6), (F + 22, 4.6, 4.6)], c=(-8, 24)), [0x5f8378, 0x7fa294, 0xa0bfae, 0xc2dacb], bias=.08, gloss=.6); [stalk(q, [(-8, F + 20, 24), (-8 + a * 5, F + 36, 24 + b * 3), (-8 + a * 10, F + 47, 24 + b * 8)], .9, .8, i, GREEN, 8., True, 0., False) for i, (a, b) in enumerate(((-.6, .3), (.5, .6), (.1, -.5)))]
    # 방 두 칸의 문과 창, 기둥과 들보
    for u in (-121, -56): leaf(v, S['f'], u, F, 'door', 50); bar(v, S['f'], u - 30, u + 30, F - 1, F + 3, 3., cols=TIM); bar(v, S['f'], u - 30, u + 30, F + 80, F + 84, 3., cols=TIM)
    leaf(v, S['l'], 34, F + 26, 'window'); leaf(v, S['l'], -34, F + 26, 'window'); leaf(v, S['b'], 120, F + 26, 'window'); leaf(v, S['b'], 56, F + 26, 'window'); leaf(v, S['b'], -24, F + 26, 'window')
    for k, us in (('f', (-W + 4, -88, -24, x1)), ('b', (-x1, 24, 88, W - 4)), ('l', (-D + 4, 0, D - 4))):
        a, b = dict(f=(-W, x1), b=(-x1, W), l=(-D, D))[k]; bar(v, S[k], a, b, H - 13, H - 4, 3.4, 7., cols=TIM, lo=.05, hi=.7); bar(v, S[k], a, b, B, B + 7, 2., 1., cols=TIM) if k != 'f' else None; bar(v, S[k], a, b, F + 22, F + 26, 1.6, 3., cols=TIM) if k != 'f' else None
        for u in us: zc = {'f': (u, D), 'b': (-u, -D), 'l': (-W, u)}[k]; pillar(v, *zc, B + 1, H, 5.6, TIM, u); q, m = block(v, zc[0] - 8, zc[0] + 8, B - 1, B + 4, zc[1] - 8, zc[1] + 8); shade(q, m, TOP, .5 + .3 * (q.Y > B + 3))
    for a, b, zc in ((x1, W + 3, D + 12), (x1, W + 3, -D + 4)): beam(v, a, b, H - 13, H - 4, zc - 4, zc + 4, TIM, zc * 1.)
    beam(v, W - 6, W + 2, H - 13, H - 4, -D, D + 16, TIM, 9.); stairs(v, 24, D + 24, 84, ((15, 14), (10, 14), (5, 14))); q, m = block(v, 0, 48, B, B + 8, D + 8, D + 22); shade(q, m, ROCK + TOP, .46 + .3 * (q.Y > B + 6.6), grain=.05); v.shut = (Y > H - 1) & (X > -W) & (X < W) & (az < D); return v
def wangdae_roof(): v = Vox((-206, 112, -142), (206, 246, 142), 4); giwa(v, 196, 130, 137, 84, 110, inner=(156, 84), lift=14, flare=6, seed=26); return weather(v, .30, .30, 26, (.96, 1.0, .96), .94)
# ---- 대에 뚫린 집: 쇠붙이가 무뎌져 대를 베지 못하자, 방바닥에서 솟은 대가 지붕을 뚫었다
def pierced():
    W, D, H = 94, 62, 94; v = Vox((-110, 0, -76), (110, H + 2, 104), 4); X, Y, Z = v.X, v.Y, v.Z; ax, az = np.abs(X), np.abs(Z); S = sides(W, D); n = noise(v, 5, 3); n2 = noise(v, 2, 8); room = (ax < W) & (az < D) & (Y < H); plaster(v, room, MUDG, 19); foot(v, S, W, D, 17, lambda k, U: (k == 'f') & (np.abs(U + 40) < 30), 33, moss=.6)
    frame(v, S, W, D, H, dict(f=(-W + 5, -10, W - 5), b=(-W + 5, 0, W - 5), l=(-D + 5, D - 5), r=(-D + 5, D - 5)), 50, 4.6)
    hole = (np.hypot((X - 44) / 34, (Y - 44) / 27) < 1 + .16 * n) & (Z > D - 8); inner = (X > -4) & (X < W - 7) & (Y > 3) & (Y < H - 15) & (Z > -D + 8) & (Z < D - 5); v.cut(inner); v.cut(hole & (Z > D - 9)); w = nd.binary_dilation(inner) & v.on & ~hole; paint(v, w, rgb(0x2a231d)); rim = nd.binary_dilation(hole, iterations=3) & v.on & (Z > D - 6) & ~hole; shade(v, rim, [0x4a3c2c, 0x5f4d39, 0x766248], .45 + .2 * n2, grain=.2)
    for y in np.arange(20, 72, 7.): shade(v, (np.abs(Y - y) < 1.) & (Z > D - 5) & (Z < D - 3) & hole & (hsh(np.floor(X / 9), y) < .62), DRYCANE[:4], .4 + .2 * n2)          # 무너진 벽 속의 외
    for x in np.arange(12, 78, 9.): shade(v, (np.abs(X - x) < 1.) & (Z > D - 6) & (Z < D - 4) & hole & (hsh(x, np.floor(Y / 11)) < .66), OLDER[:4], .4 + .2 * n2)
    leaf(v, S['f'], -40, 1, 'door', 50, .0); k = (np.abs(X + 40) < 27) & (Y < 82) & (Z > D - 6) & v.on; v.c[k] *= np.array([.52, .55, .56], np.float32); bar(v, S['f'], -70, -10, 82, 86, 3., cols=TIM)
    for a, b in (((-66, 24), (-14, 46)), ((-64, 62), (-16, 40))): q = v.part(-72, -8, 15, 72, D, D + 9); t = np.clip((q.X - a[0]) / (b[0] - a[0]), 0, 1); yy = a[1] + (b[1] - a[1]) * t; planks(q, (q.X > a[0]) & (q.X < b[0]) & (np.abs(q.Y - yy) < 4.4) & (q.Z > D + 1) & (q.Z < D + 4.4 + (a[1] > 50) * 2.4), q.X, q.Y - yy + 60, 12., PLANKC, a[1])          # 못질한 널
    for i, (x, z, R) in enumerate(((60, D + 12, 9), (44, D + 20, 6), (72, D + 22, 7), (30, D + 13, 5), (54, D + 27, 4), (82, D + 10, 6))): q = v.part(x - R - 3, x + R + 3, 0, R + 3, z - R - 3, z + R + 3); shade(q, q.ell((x, R * .2, z), (R * 1.2, R * .8, R), 2.5), MUDG, .30 + .3 * (q.Y / R) + .1 * (hsh(i) - .5), grain=.1)          # 무너져 내린 흙덩이
    leaf(v, S['l'], 0, 52, 'window', None, .0); leaf(v, S['b'], -44, 52, 'window', None, .0); low = v.on & (Y < 30 + 9 * n) & ((ax > W - 3) | (az > D - 3)) & (Y > 16); v.c[low] = v.c[low] * .55 + rgb(0x3d4a2c) * .45          # 벽 아래로 오른 이끼물
    return v
HOLE = (34, -6, 30)          # 지붕에 뚫린 구멍 [x, z, 반지름]
def pierced_roof():
    v = Vox((-138, 62, -108), (138, 180, 108), 4); thatch(v, 128, 98, 89, 74, inner=(94, 62), seed=18); weather(v, .86, .52, 18, (1., .96, .80), .84); x, z, R = HOLE; n = noise(v, 5, 4); a = np.arctan2(v.X - x, v.Z - z); d = np.hypot(v.X - x, v.Z - z) / (R * (1 + .18 * np.sin(a * 5 + 1) + .10 * np.sin(a * 11)) + n * 1.5); cut = d < 1; v.cut(cut & (v.Y > 80)); rim = v.on & (d < 1.16); v.c[rim] *= .62
    for i in range(7): xx = x - 36 + i * 12; h = lambda q: 89 + 74 * np.clip(1 - abs(q) / 98, 0, 1) * .93 - 9; [pole(v, (xx, h(zz), zz), (xx + 2 * np.sin(i * 2), h(zz) + 74 * 24 / 98 * .9, zz * .35), 2.6, i * 5 + int(zz), TIM, 30.) for zz in ((-44, 40) if i % 3 else (38,))]          # 드러난 서까래
    return v
# ---- 일꾼 집
def hut():
    W, D, H = 80, 56, 88; v = Vox((-94, 0, -68), (94, H + 2, 84), 4); X, Y, Z = v.X, v.Y, v.Z; ax, az = np.abs(X), np.abs(Z); S = sides(W, D); room = (ax < W) & (az < D) & (Y < H); plaster(v, room, MUDG, 27); foot(v, S, W, D, 15, lambda k, U: (k == 'f') & (np.abs(U + 30) < 30), 53); q = v.part(8, W, 15, 48, D - 4, D + 3); weave(q, (q.X > 8) & (q.X < W - 8) & (q.Y > 17) & (q.Y < 46) & (q.Z < D + 1) & (q.Z > D - 3), q.X + 300, q.Y, 4.4, DRYCANE, 6.)
    leaf(v, S['f'], -30, 1, 'door', 50); leaf(v, S['f'], 42, 50, 'window'); bar(v, S['f'], -60, 0, 82 - 4, 82, 3., cols=TIM); frame(v, S, W, D, H, dict(f=(-W + 5, 4, W - 5), b=(-W + 5, 0, W - 5), l=(-D + 5, D - 5), r=(-D + 5, D - 5)), 47, 4.4); leaf(v, S['r'], 0, 50, 'window'); leaf(v, S['b'], 40, 50, 'window')
    for j in range(4):          # 벽 앞에 쌓은 대 장작
        for i in range(8 - j): x = 16 + i * 7. + j * 3.5; y = 3.4 + j * 6.; pole(v, (x, y, D + 3), (x, y, D + 20 - (i * 5 + j * 3) % 4), 3.3, i + j * 9, (DRYCANE, OLDER, DRYCANE)[(i + j) % 3], 12.)
    for x, n in ((62, 1), (70, 0)): string(v, x, 80, D + 5, 5, n)
    hat(v, -66, 54, D + 1, 9, 5, 'z', 4); v.shut = (Y > H - 1) & (ax < W) & (az < D); return v
def hut_roof(): v = Vox((-122, 60, -100), (122, 168, 100), 4); thatch(v, 112, 90, 84, 68, inner=(80, 56), seed=28, tie=30.); return weather(v, .80, .34, 28, (1.02, .95, .78), .92)
# ---- 무쇠 할머니의 대장간: 돌벽에 너와를 이고, 연기가 빠지는 솟을지붕을 얹었다
def tongs(v, x, y, z, L=46., cols=IRON):
    """간판으로 매단 큰 집게"""
    q = v.part(x - L * .7, x + L * .7, y - 14, y + 14, z - 4, z + 4)
    for s in (-1, 1): q.clay(q.line([(x - L * .62, y + s * 8, z), (x - L * .1, y + s * 2.5, z), (x + L * .06, y - s * 1.5, z), (x + L * .24, y - s * 8, z), (x + L * .44, y - s * 7, z), (x + L * .56, y - s * 1.4, z)], 2.1, 1.7), cols, bias=.10 + .05 * s, blot=.05, gloss=.5)
    shade(q, (np.hypot(q.X - x, q.Y - y) < 3.4) & (np.abs(q.Z - z) < 3.4), BRASS, .6)
def forge():
    W, D, H = 134, 86, 116; v = Vox((-146, 0, -96), (146, H + 2, 126), 4); X, Y, Z = v.X, v.Y, v.Z; ax, az = np.abs(X), np.abs(Z); S = sides(W, D); room = (ax < W) & (az < D) & (Y < H); u = np.where(az > D - 5, X, Z + 500); planks(v, room, Y, u + 700, 11.4, PLANKC[:4], 3.); x0, x1 = -125, 58
    for k in 'fbrl': L = W if k in 'fb' else D; h = 62 if k != 'f' else 24; q, U, N = span(v, S[k], -L - 3, L + 3, 0, h + 3, -8, 3); m = (np.abs(U) < L + 2.6) & (q.Y < h) & (N < 2.6) & (N > -7) & ~((k == 'f') & ((U < x1 + 7) | (np.abs(U - 97) < 24))); rubble(q, m, U, q.Y, N, 81 + ord(k), (23., 14.), moss=.34)
    hole = (X > x0) & (X < x1) & (Y > 2.5) & (Y < 96) & (Z > -D + 10) & (Z < D + 5); v.cut(hole); fl = (X > x0 - 3) & (X < x1 + 3) & (Y < 3) & (Z > -D + 8) & (Z < D + 2); v.on |= fl; slab_top(v, fl, 3, 8, (21., 17.)); v.c[fl] *= .50; back = nd.binary_dilation(hole) & v.on & (Y > 3) & (Z < D - 4); rubble(v, back, np.where(Z < -D + 12, X, Z) + 500, Y, None, 15, (20., 12.), lo=.0, hi=.46)
    # 진흙 화덕: 배가 부르고 쇠테를 둘렀다. 위는 좁아져 솟을지붕으로 연기를 낸다
    fx, fz = -72, -36; q = v.part(fx - 46, fx + 46, 0, H, fz - 42, fz + 62); w = np.interp(q.Y, [0, 20, 46, 66, 88, 116], [38, 40, 37, 27, 21, 19]); d = np.hypot((q.X - fx) / w, (q.Z - fz) / (w * .94)); m = (d < 1) & (q.Y < H); q.clay(m, CLAYPOT, bias=-.10, deep=.95, blot=.22, grain=.05); [shade(q, (np.abs(q.Y - y) < 2.2) & (d < 1.05) & (d > .9), IRON, .42 + .2 * (q.Y > y + .6)) for y in (22, 56, 80)]
    m = (np.abs(q.X - fx) < 25) & (q.Z > fz + 20) & (q.Z < fz + 54) & (q.Y < 22); rubble(q, m, np.where(q.Z > fz + 51, q.X, q.Z + 90), q.Y, None, 6, (17., 11.), lo=.03, hi=.5); slab_top(q, m & (q.Y > 20.6), 20, 4, (16., 12.)); q.c[m & (q.Y > 20.6)] *= .7
    mouth = (np.abs(q.X - fx) < 15) & (q.Y > 22) & (q.Y < 38 + np.sqrt(np.maximum(0, 225 - (q.X - fx) ** 2)) * .9) & (q.Z > fz - 8); q.cut(mouth & (q.Z < fz + 54)); hot = nd.binary_dilation(mouth & (q.Z < fz + 38)) & q.on & (q.Z < fz + 38); shade(q, hot, EMBER[:3], .26 + .5 * q.soft, glow=.55); r = np.random.default_rng(4)
    for i in range(32): x, z, R = fx + (r.random() - .5) * 25, fz + 6 + r.random() * 32, 2. + r.random() * 2.; q.put(q.ell((x, 22.5 + r.random() * 3, z), (R, R * .8, R)), EMBER[2:] if r.random() < .6 else [0x3a1d18, 0x5a2a1c], glow=.9 if r.random() < .7 else .15)
    for sx in (-1, 0, 1): t = (q.Y - 25) / (20 - 5 * abs(sx)); m = (np.hypot(q.X - fx - sx * 7.5 - 1.8 * np.sin(q.Y * .3 + sx), q.Z - fz - 16) < 4.8 * (1 - np.clip(t, 0, 1)) ** .8) & (t > 0) & (t < 1); shade(q, m, EMBER[1:], .25 + .75 * (1 - np.abs(q.X - fx - sx * 7.5) / 5.) * (1 - t * .5), glow=1)
    # 발로 밟는 작은 풀무, 돌 구유의 담금질 물, 숫돌바퀴
    beam(v, -20, 20, 5, 32, -66, -38, PLANKC, 3.); beam(v, -23, 23, 32, 36, -68, -36, TIM, 4.); pole(v, (-2, 36, -52), (-2, 66, -52), 2.2, 4, OLDER, 13.); pole(v, (-20, 58, -52), (16, 68, -52), 2.2, 5, OLDER, 13.); beam(v, -36, -20, 16, 22, -54, -48, IRON[1:], 6.)
    q = v.part(12, 56, 0, 30, -28, 40); m = (np.abs(q.X - 34) < 15) & (np.abs(q.Z - 4) < 30) & (q.Y < 23); mossy(q, m & ~((np.abs(q.X - 34) < 10.6) & (np.abs(q.Z - 4) < 25.6) & (q.Y > 8)), 44, .3); shade(q, (np.abs(q.X - 34) < 11) & (np.abs(q.Z - 4) < 26) & (q.Y > 15) & (q.Y < 18), [0x1f3f4c, 0x2f5c6a, 0x4a8290, 0x7ab4ba], .45 + .3 * np.sin(q.Z * .35 + q.X * .2) + .4 * (q.soft - .5), gloss=1); stalk(v, [(x1 + 4, 52, -20), (34, 40, -18)], 3., 3., 9, GREEN, 15., True, 0., False); q = v.part(28, 40, 17, 42, -24, -12); shade(q, (np.hypot(q.X - 33, q.Z + 18) < 1.5) & (q.Y < 40), [0x7ab4ba, 0xb4dede], .5 + .5 * ((q.Y * .5) % 1 < .5), gloss=1)
    q = v.part(-26, 6, 0, 36, 30, 66); [beam(v, x - 1.8, x + 1.8, 2, 22, z - 1.8, z + 1.8, TIM, x + z) for x in (-19, -1) for z in (40, 56)]; [beam(v, x - 1.8, x + 1.8, 18, 22, 36, 60, TIM, x) for x in (-19, -1)]; d = np.hypot(q.Y - 21, q.Z - 48); shade(q, (d < 13) & (np.abs(q.X + 10) < 4.6), [0x6a6a66, 0x83837c, 0x9c9b92, 0xb5b3a7], .40 + .22 * (d > 11.6) + .3 * (q.soft - .5), grain=.08); shade(q, (d < 1.8) & (np.abs(q.X + 10) < 15), IRON, .5)
    beam(v, -38, 50, 76, 79.4, -D + 10, -D + 14, TIM, 9.); q = v.part(-44, 54, 30, 80, -D + 9, -D + 19); z = -D + 14.4
    for x, k in ((-32, 't'), (-22, 'h'), (-12, 't')):
        q.put(q.cap((x, 73, z), (x, 48, z), 1.05), IRON[1:4] if k == 't' else TIM[2:5])
        if k == 't': q.put(q.line([(x + 2.6, 72, z), (x + 1.6, 56, z), (x - 2.6, 47, z), (x - .5, 40, z)], 1.), IRON[1:4]); q.put(q.line([(x, 52, z), (x + 3.2, 47, z), (x + .8, 40, z)], 1.), IRON[1:4])
        else: q.put(q.box(x - 5.4, x + 5.4, 42, 49.5, z - 2.6, z + 2.6), IRON[1:])
    for i, x in enumerate((2, 14, 26, 38)): hilt(q, x, 67, z, -1, 0, 25, 2. + .6 * (i % 2), None)
    # 무기를 넣어 두는 문 달린 한 칸
    m = (X > 74) & (X < 120) & (Y > 2) & (Y < 84) & (Z > D - 2) & (Z < D + 2.6); planks(v, m, Y, X + 460, 11.5, [0x3d2c26, 0x4e382f, 0x604639, 0x735644], 7.); [shade(v, (X > 75) & (X < 119) & (np.abs(Y - y) < 3.) & (Z > D) & (Z < D + 3.8), IRON, .42 + .25 * (Y > y + 1.4)) for y in (16, 46, 74)]; [shade(v, v.ell((x, y, D + 4), (1.3, 1.3, 1.3)), IRON, .95) for x in range(79, 118, 9) for y in (16, 46, 74)]; bar(v, S['f'], 68, 126, 84, 89, 3.2, cols=TIM); bar(v, S['f'], x0 - 4, x1 + 6, 96, 102, 3.2, 2., cols=TIM); shade(v, v.ell((112, 40, D + 5), (2.2, 3., 2.2)), BRASS, .6)
    frame(v, S, W, D, H, dict(f=(-W + 5, 66, W - 5), b=(-W + 5, -44, 44, W - 5), l=(-D + 5, 0, D - 5), r=(-D + 5, 0, D - 5)), 64, 5.4)
    for x in (-36,): pillar(v, x, D - 5, 3, H - 6, 6., TIM, 2.); rockfoot(v, x, D - 5, 10, 8)
    for sx in (-1, 1): q = v.part(-36 - 28, -36 + 28, 76, 102, D - 8, D - 2); m = (np.abs((q.X + 36) * sx - (q.Y - 79)) < 2.8) & (q.X * sx > -36 * sx) & (q.Y > 79) & (q.Y < 101) & (np.abs(q.Z - D + 5) < 2.6); wood(q, m, q.Y, q.X, TIM, 5. + sx)
    tongs(v, 96, 95.5, D + 6, 42); v.shut = (Y > H - 1) & (ax < W) & (az < D); return v
def forge_roof():
    v = Vox((-168, 84, -124), (168, 244, 124), 4); neowa(v, 158, 114, 106, 74, inner=(134, 86), seed=33, rocks=8); gable(v, 130, 82, 106, 74, 116, MUDG); q = v.part(-56, 56, 150, 202, -28, 28); w = (np.abs(q.X) < 48) & (np.abs(q.Z) < 22) & (q.Y < 198) & (q.Y > 158); planks(q, w, q.Y, np.where(np.abs(q.Z) > 19, q.X, q.Z) + 300, 9., PLANKC[:4], 3.); slit = w & (q.Y > 180) & (q.Y < 194) & ((np.abs(q.X) < 42) & (np.abs(q.Z) > 17) | (np.abs(q.Z) < 15) & (np.abs(q.X) > 43)); paint(q, slit, rgb(0x17120f)); louver = slit & ((q.Y % 5) < 2.4); wood(q, louver, q.X + q.Z, q.Y, TIM, 4.); top = v.top_; neowa(v, 62, 38, 196, 26, seed=34, rocks=3, hold=(1.1,)); v.top_ = top; return weather(v, .46, .26, 34, (.98, .97, .90), .96)
# ---- 대로 엮은 문과 울타리, 망루
def spear(v, x, z, r, h, seed, cols=GREEN, y0=0, a=0.):
    """끝을 비스듬히 벤 대 한 대"""
    stalk(v, [(x, y0, z), (x, h + r * 2, z)], r, r, seed, cols, 15., True, 0., True); q = v.part(x - r - 2, x + r + 2, h - r * 2.4, h + r * 2 + 2, z - r - 2, z + r + 2); t = q.Y - h - ((q.X - x) * np.cos(a) + (q.Z - z) * np.sin(a)) * 1.7; d = np.hypot(q.X - x, q.Z - z); q.cut((t > 0) & (d < r + 2)); shade(q, q.on & (t > -2.2) & (d < r + 1), [0xb9ab74, 0xdccf98, 0xf4ecc6], .5); q.cut((d < r - 1.3) & (t > -2.4)); shade(q, q.on & (d < r - 1.1) & (t > -5) & (t < -2), TIM, .15)
def bgate():
    """마을 어귀의 대문: 굵은 대를 묶은 두 기둥, 휘어 걸친 대 들보, 부챗살처럼 펼친 대 지붕"""
    v = Vox((-128, 0, -26), (128, 208, 30), 4); X, Y, Z = v.X, v.Y, v.Z
    for sx in (-1, 1):
        for i, (dx, dz, h) in enumerate(((0, 0, 158), (-10, 3, 146), (10, 3, 150), (-5, -9, 140), (6, -9, 152), (1, 10, 134))): stalk(v, [(sx * (86 + dx), 0, dz), (sx * (84 + dx * .8), h * .5, dz), (sx * (78 + dx * .6), h, dz)], 5.2, 4.6, 11 + i + sx * 7, GREEN if i % 3 else OLDER, 21., True, 0., True)
        for y in (20, 72, 122): q = v.part(sx * 84 - 24, sx * 84 + 24, y - 6, y + 6, -18, 20); cx = sx * (86 - 8 * y / 158); d = np.hypot((q.X - cx) / 17.5, (q.Z - 1) / 15.5); shade(q, (d < 1.02) & (d > .78) & (np.abs(q.Y - y) < 4.6), CORD, .36 + .4 * ((q.Y + 40) % 1.9 < 1.))
        for i, t in enumerate(np.linspace(0, 6.2, 9)): x, z, R = sx * 86 + np.sin(t) * 20, 1 + np.cos(t) * 17, 5.5 + 2 * hsh(i, sx); q = v.part(x - 12, x + 12, 0, 12, z - 12, z + 12); k = q.ell((x, 0, z), (R * 1.25, R, R), 2.6); mossy(q, k & ~q.on, 90 + i, .5)
    bow_ = lambda x, y, k: y + k * (1 - (x / 112) ** 2)
    for y, z, r, k in ((134, 12, 4.6, 9), (134, -11, 4.4, 9), (150, 1, 5.4, 13)): stalk(v, [(x, bow_(x, y, k), z) for x in np.linspace(-112, 112, 13)], r, r, int(y + z), OLDER if z else GREEN, 20., True, 0., False)
    for i in range(23):          # 부챗살 지붕: 쪼갠 대가 들보에서 비스듬히 펼쳐진다
        u = (i - 11) / 11; x = u * 92; a = u * .62; y = bow_(x, 146, 12); L = 46 - 9 * abs(u); c = (OLDER, DRYCANE, GREEN, DRYCANE)[i % 4]; stalk(v, [(x, y, 8), (x + np.sin(a) * L, y + np.cos(a) * L, -6)], 2.7, 2.2, 60 + i, c, 14., True, 0., False); stalk(v, [(x, y, -6), (x + np.sin(a) * L * .96, y + np.cos(a) * L * .9, 8)], 2.3, 1.9, 90 + i, (DRYCANE, OLDER)[i % 2], 14., True, 0., False)
    stalk(v, [(x * 1.16, bow_(x, 173, 14), 1) for x in np.linspace(-92, 92, 11)], 2.6, 2.6, 7, OLDER, 17., True, 0., False); [lash(v, x * 1.16, float(bow_(x, 173, 14)), 1, 3., 'x', 2.4) for x in np.linspace(-84, 84, 9)]
    for x in (-60, -30, 30, 60): lash(v, x, float(bow_(x, 134, 9)) + 8, 1, 13., 'x', 3.)
    q = v.part(-42, 42, 104, 145, 12, 24); d = np.abs(q.Y - 124.5); m = (np.abs(q.X) < 38) & (d < 13.2) & (q.Z > 15) & (q.Z < 19); planks(q, m, q.X, q.Y, 9., [0x241d1a, 0x302622, 0x3d312b], 3.); e = m & ((np.abs(q.X) > 35) | (d > 10.6)); shade(q, e, OLDER, .5); q.put((np.abs(np.abs(q.X) - 36.5) < 1.4) & (np.abs(d - 12) < 1.4) & (q.Z > 15) & (q.Z < 20), IRON)
    from guard import glyph          # 마을 이름을 새긴 현판. 글자와 테두리 사이는 사방 네 칸
    for n, ch in enumerate('대숲마을'):
        for r, c in zip(*np.nonzero(glyph(ch))): x, y = n * 16 - 32 + c, 131 - r; p = v.part(x + .01, x + .99, y + .01, y + .99, 16, 21); p.put((p.Z > 18) & (p.Z < 20), [0xcfc4a0, 0xe6dcba, 0xf6efd6], grain=.2)
    [q.put(q.cap((x, 144, 16), (x, 135, 17), 1.), CORD[2:]) for x in (-30, 30)]
    for x in (-52, 52): q = v.part(x - 9, x + 9, 88, 140, 6, 24); tube_lamp(q, x, 116, 14, 6., 25.); q.put(q.cap((x, 136, 14), (x, 116, 14), .8), CORD[2:])
    return v
def palis(seed=3, L=60):
    """끝을 벤 대를 촘촘히 세운 높은 울타리 한 칸(3m)"""
    v = Vox((-L - 4, 0, -10), (L + 4, 128, 12), seed); r = np.random.default_rng(seed); x = -L + 3.6
    while x < L - 1: k = r.uniform(3.2, 4.1); spear(v, x, r.uniform(-1.4, 1.4), k, r.uniform(88, 112), int(x * 7) + seed * 100, (GREEN, GREEN, OLDER, DRYCANE)[r.integers(0, 4)], a=r.random() * 6.28); x += k * 2 + .3
    for y in (26, 66): pole(v, (-L, y, 7), (L, y + r.uniform(-2, 2), 7), 2.9, int(y) + seed, OLDER, 18.); [lash(v, x, y, 4, 6.4, 'y', 2.6) for x in np.arange(-L + 12, L, 24)]
    return v
def pgate():
    """깊은 대숲으로 나가는 목책의 문: 통나무 기둥에 대창을 엮은 문짝 둘이 안으로 열려 있다"""
    v = Vox((-112, 0, -66), (112, 176, 26), 4)
    for sx in (-1, 1):
        stalkwood(v, [(sx * 62, 0, 0), (sx * 62, 160, 0)], 8.2, sx * 5.); stalkwood(v, [(sx * 96, 0, 2), (sx * 64, 92, 2)], 5., sx * 7.)
        for i in range(5): spear(v, sx * (74 + i * 7.4), 0, 3.5, 92 + 9 * hsh(i, sx), 300 + i + sx * 20, (GREEN, OLDER)[i % 2], a=i * 1.3)
        for i in range(7): z = -8 - i * 7.4; spear(v, sx * (55 - i * .9), z, 3.3, 94 + 7 * hsh(i, sx, 2.), 340 + i + sx * 20, (GREEN, GREEN, OLDER)[i % 3], 8, i * 2.1)          # 열린 문짝
        for y in (30, 74): stalkwood(v, [(sx * 51, y, -6), (sx * 45, y, -58)], 2.8, y + sx); lash(v, sx * 60, y, -3, 8.6, 'y', 3.4)
        q = v.part(sx * 62 - 12, sx * 62 + 12, 100, 170, -12, 12); d = np.hypot(q.X - sx * 62, q.Z); q.cut((q.Y > 156 + (q.X - sx * 62) * sx * -.9) & (d < 12)); [shade(q, (d < 9.2) & (d > 6) & (np.abs(q.Y - y) < 2.2), IRON, .45 + .2 * (q.Y > y + .6)) for y in (118, 153)]
        for i in range(4): spear(v, sx * (12 + i * 12.4), -7, 2.6, 176 + 6 * hsh(i, sx), 380 + i + sx * 9, OLDER if i % 2 else DRYCANE, 148, i * 1.7)          # 들보 위로 세운 대창
    for y, z in ((132, 7), (146, -7)): stalkwood(v, [(-92, y, z), (92, y, z)], 5.2, y * 1.)
    f = lambda t: (-58 + 116 * t, 122 - 12 * np.sin(t * 3.14159), 11); rope(v, f, 30, 2.4, CORD); [paper(v, f(t)[0], f(t)[1] - 2, 12, 0., 3, 3.) for t in (.2, .4, .6, .8)]
    return v
def tower():
    """북을 매단 망루: 비스듬한 대 다리 넷 위의 마루"""
    F = 156; v = Vox((-86, 0, -86), (86, F + 92, 104), 4); X, Y, Z = v.X, v.Y, v.Z; ax, az = np.abs(X), np.abs(Z); at = lambda y: 62 - 20 * y / F
    for sx in (-1, 1):
        for sz in (-1, 1): stalkwood(v, [(sx * 62, 0, sz * 62), (sx * 41, F + 2, sz * 41)], 6.6, sx * 3. + sz); pole(v, (sx * 40, F, sz * 40), (sx * 40, F + 82, sz * 40), 4.2, 9 + sx + 3 * sz, GREEN, 17., True); q = v.part(sx * 62 - 14, sx * 62 + 14, 0, 12, sz * 62 - 14, sz * 62 + 14); mossy(q, q.ell((sx * 62, 0, sz * 62), (11, 8, 11), 2.6) & ~q.on, 30 + sx + sz * 3, .5)
    for y in (44, 98):
        a = at(y)
        for k in (-1, 1): stalkwood(v, [(-a - 5, y, k * a), (a + 5, y, k * a)], 3.5, y + k); stalkwood(v, [(k * a, y + 7, -a - 5), (k * a, y + 7, a + 5)], 3.5, y + k + 9)
    for k in (-1, 1): pole(v, (-at(48), 48, k * at(48)), (at(98), 98, k * at(98)), 2.5, 40 + k, OLDER, 16.); pole(v, (k * at(48), 50, -at(48)), (k * at(98), 100, at(98)), 2.5, 44 + k, OLDER, 16.)
    m = (ax < 54) & (az < 54) & (Y > F - 3) & (Y < F + 1.5); planks(v, m, X, Z + 100, 8., PLANKC, 3.); [stalkwood(v, [(-56, F - 7, z), (56, F - 7, z)], 3.6, z * 1.) for z in (-44, 0, 44)]
    for y in (F + 14, F + 28):
        [pole(v, (a, y, k), (b, y, k), 2.3, int(y) + int(a) + 99, OLDER, 15.) for a, b, k in ((-52, 52, -50), (-52, 8, 50), (36, 52, 50))]
        for k in (-1, 1): pole(v, (k * 50, y, -52), (k * 50, y, 52), 2.3, int(y) + k + 7, OLDER, 15.)
    # 북
    q = v.part(-30, 30, F + 14, F + 76, -30, 30); d = np.hypot(q.X + 2, q.Y - F - 42); R = 20 + 3.2 * (1 - (q.Z / 15) ** 2); m = (d < R) & (np.abs(q.Z) < 15); a = np.arctan2(q.X + 2, q.Y - F - 42) * 22; planks(q, m, q.Z, a + 300, 6.5, [0x4a1a18, 0x6a2620, 0x863428, 0xa04634], 4.); skin = m & (np.abs(q.Z) > 13); shade(q, skin, [0xa8926c, 0xc4b088, 0xdccba4, 0xeee2c4], .55 + .2 * (q.soft - .5) - .25 * (d > 17)); sw = skin & (d < 9); th = np.arctan2(q.X + 2, q.Y - F - 42) / 6.283 * 3; shade(q, sw, [0x31487a, 0xb4493a, 0xdcb64a], (np.floor((th + d * .06) % 1 * 3) + .5) / 3, grain=0.); [shade(q, q.ell((-2 + np.sin(t) * 19.6, F + 42 + np.cos(t) * 19.6, k * 13.6), (1.2, 1.2, 1.6)), BRASS, .7) for t in np.arange(0, 6.28, .42) for k in (-1, 1)]; [q.put(q.cap((x, F + 76, 0), (x * .8, F + 60, 0), 1.1), CORD[1:]) for x in (-20, 16)]
    for sx in (-1, 1): pole(v, (22 + sx * 8.5, 0, 98), (22 + sx * 8.5, F + 22, 54), 2.8, 55 + sx, OLDER, 16.)
    for i in range(15): t = (i + .7) / 16.4; pole(v, (11, (F + 22) * t, 98 - 44 * t), (33, (F + 22) * t, 98 - 44 * t), 2., 70 + i, DRYCANE, 17.)
    return v
def tower_roof():
    v = Vox((-82, 196, -82), (82, 292, 82), 4); thatch(v, 76, 76, 232, 54, inner=(44, 44), seed=41, tie=26., rows=26.); return weather(v, .84, .36, 41, (1., .95, .79), .90)
def waterhouse():
    """물 위의 초정: 연못에 돌기둥을 딛고 선 정자"""
    W, F, H = 70, 36, 128; v = Vox((-92, -44, -92), (92, H + 2, 122), 4); X, Y, Z = v.X, v.Y, v.Z; ax, az = np.abs(X), np.abs(Z); q0 = np.maximum(ax, az); u = np.where(ax > az, Z, X)
    for x in (-62, 0, 62):
        for z in (-62, 0, 62):
            if not (x or z): continue
            q = v.part(x - 12, x + 12, -44, F - 2, z - 12, z + 12); w = 8.4 - .03 * (q.Y + 44); k = (np.maximum(np.abs(q.X - x), np.abs(q.Z - z)) < w) & (q.Y < F - 4); mossy(q, k, 200 + x + z, .30); wetline = k & (q.Y < 4); q.c[wetline] *= .6; pillar(v, x, z, F - 4, H if x * z else F, 5.4 if x * z else 4.4, TIM, x + z * .3)
    m = (q0 < 82) & (Y > F - 6) & (Y < F); planks(v, m, X, Z + 200, 9.4, PLANKC, 2.); wood(v, (q0 < 83.5) & (q0 > 79) & (Y > F - 8) & (Y < F - .5), u, Y, TIM, 3.); m = (q0 < 74) & (q0 > 69) & (Y > F - 12) & (Y < F - 6); wood(v, m, u, Y, TIM, 5.)
    gap = (ax < 26) & (Z > 0)
    for y0, y1, t in ((F + 11, F + 14, 0), (F + 24, F + 28, 1.4)): m = (q0 < 79.4 + t) & (q0 > 75.2 - t) & ~gap & (Y > y0) & (Y < y1); wood(v, m, u, Y, TIM, y0 * 1.)
    m = (q0 < 79) & (q0 > 76) & ~gap & (Y > F) & (Y < F + 25); i = (u + 200) % 24; wood(v, m & ((i < 2.6) | (np.abs(Y - F - 12 - (i - 13) * .95) < 1.2) & (Y < F + 24)), Y, u, TIM, 3.)
    for a, b, lo in ((-W + 12, -6, 40), (6, W - 12, 26)): blind(v, a, b, H - lo, H - 12, -64, id=a)
    blind(v, -W + 12, W - 12, H - 30, H - 12, -64, side=True, id=5.)
    m = (q0 < 69) & (q0 > 56) & (np.abs(q0 - 62) < 4.6) & (Y > H - 12) & (Y < H - 3); wood(v, m, u, Y, TIM, 4.); m = (np.abs(q0 - 62) < 6) & (Y > H - 4) & (Y < H); wood(v, m, u, Y, TIM, 6.)
    q = v.part(-26, 26, F, F + 14, -30, 6); beam(q, -18, 18, F + 8, F + 10.6, -24, -6, TIM, 4.); [beam(q, x - 1.4, x + 1.4, F, F + 8, z - 1.4, z + 1.4, TIM, 5.) for x in (-15, 15) for z in (-21, -9)]; scroll(q, 2, F + 10.6, -15, 7, CREAM, 0x2d5a9a)
    stairs(v, 0, 80, 50, ((29, 13), (21, 11), (13, 11), (6, 11)), 7); v.shut = (Y > H - 1) & (q0 < 64); return v
def waterhouse_roof(): v = Vox((-112, 98, -112), (112, 214, 112), 4); thatch(v, 104, 104, 126, 66, inner=(68, 68), seed=52, tie=30., rows=30.); weather(v, .84, .40, 52, (1., .95, .79), .90); stalk(v, [(0, 186, 0), (0, 206, 0)], 3.4, 2.6, 4, GREEN, 9., True, 0., False); return v
# ---- 다리, 담, 울타리, 등
def bbridge(half=104, wide=36, up=17.):
    """대다리(길이 5.2m, 너비 1.8m): 가운데가 솟은 통대 들보 위에 대를 가로로 깔았다. 길은 z 축"""
    v = Vox((-52, -34, -116), (52, 64, 116), 3); arc = lambda z: up * (1 - (z / half) ** 2)
    for x in (-30, -15, 0, 15, 30): stalk(v, [(x, arc(z) - 7.5, z) for z in np.linspace(-half, half, 13)], 4., 4., x + 50, GREEN if x % 30 else OLDER, 21., True, 0., False)
    for i, z in enumerate(np.arange(-half + 2, half, 5.05)): w = wide + 2.5 * (hsh(i, 2.) - .5); pole(v, (-w, arc(z) - 1.2, z), (w, arc(z) - 1.2, z), 2.45, 200 + i, (OLDER, DRYCANE, OLDER, GREEN)[int(hsh(i) * 4)], 19. + 5 * hsh(i, 3.))
    for sx in (-1, 1):
        for z in (-98, -50, 0, 50, 98): y = arc(z); pole(v, (sx * 38, y - 30 if abs(z) > 90 else y - 9, z), (sx * 38, y + 35, z), 3., 30 + z + sx, GREEN, 15., True); lash(v, sx * 38, y + 31, z, 3.1, 'y', 2.6)
        for h, r in ((31, 2.7), (16, 2.)): stalk(v, [(sx * 38, arc(z) + h, z) for z in np.linspace(-half + 1, half - 1, 11)], r, r, int(h + sx), OLDER, 18., True, 0., False)
        for z0, z1 in ((-98, -50), (-50, 0), (0, 50), (50, 98)): pole(v, (sx * 39.5, arc(z0) + 2, z0), (sx * 39.5, arc(z1) + 29, z1), 1.5, 90 + z0 + sx, DRYCANE, 15.)
    return v
TILE = [0x20242c, 0x2c323c, 0x3a424c, 0x4c555e, 0x626c72, 0x7d878a]
def tilecap(v, x0, x1, y, zc, half=15., seed=1, moss=.34):
    """담 위의 기와 머리: 암키와와 수키와, 이끼"""
    q = v.part(x0, x1, y - 4, y + 16, zc - half - 3, zc + half + 3); az = np.abs(q.Z - zc); k = np.floor(q.X / 8.); dx = q.X - (k + .5) * 8.; tube = np.abs(dx) < 2.6; T = y + 9.5 - az * .52 + np.where(tube, np.sqrt(np.maximum(0, 7.3 - dx * dx)) * .9, 0) + 1.1 * (((az + 40) % 7.5) < 1.2); m = (az < half) & (q.Y < T) & (q.Y > y + 3.4 - az * .16); tone = np.where(tube, .56 + .2 * hsh(k, np.floor(az / 7.5), np.sign(q.Z - zc)) - .1 * dx / 2.6, .22 + .12 * hsh(k, np.floor(az / 7.5))) - .16 * (((az + 40) % 7.5) > 6.4); shade(q, m, TILE, tone, grain=.03); end = m & (az > half - 1.3); shade(q, end & tube, TILE, .78); d = np.hypot(q.Y - y - 10.6, q.Z - zc); shade(q, (d < 3.9) & (q.X > x0) & (q.X < x1), TILE, .50 + .2 * hsh(np.floor(q.X / 13)) - .25 * ((q.X % 13) < 1.1)); n = noise(v, 5, seed)[tuple(slice(i, i + j) for i, j in zip((q.lo - v.lo), q.n))]; top = q.on & ~np.pad(q.on, ((0, 0), (0, 1), (0, 0)))[:, 1:]; shade(q, top & (n > 1.25 - 1.7 * moss), MOSSY, .42 + .1 * n, grain=.2)
def mudwall(L=60, seed=4, H=50):
    """돌과 흙을 켜켜이 쌓고 기와를 얹은 담 한 칸(3m)"""
    v = Vox((-L - 1, 0, -20), (L + 1, H + 22, 20), seed); X, Y, Z = v.X, v.Y, v.Z; az = np.abs(Z); ax = np.abs(X); m = (ax < L) & (az < 9) & (Y < H); plaster(v, m, MUDG, seed); q = m & ((az > 6) | (ax > L - 3)); u = np.where(az > 6, X, Z) + 300; r = ((Y - 3) % 12) > 2.4; rubble(v, q & r, u + 9 * (np.floor((Y - 3) / 12) % 2), Y + 2.6, None, seed, (17., 12.), moss=.36, lo=.12, hi=.72); tilecap(v, -L, L, H, 0., 15., seed); return v
def wallhole(L=104, H=74):
    """물이 드나드는 담: 돌기둥 셋 위에 긴 돌을 걸치고 그 위에 담을 쌓았다. 밑으로 개울이 흐른다"""
    v = Vox((-L - 1, -40, -22), (L + 1, H + 22, 22), 6); X, Y, Z = v.X, v.Y, v.Z; az, ax = np.abs(Z), np.abs(X); m = (ax < L) & (az < 9) & (Y > 24) & (Y < H); plaster(v, m, MUDG, 3); q = m & ((az > 6) | (ax > L - 3)); u = np.where(az > 6, X, Z) + 300; rubble(v, q & (((Y - 27) % 12) > 2.4), u + 9 * (np.floor((Y - 27) / 12) % 2), Y + 2.6, None, 12, (17., 12.), moss=.36, lo=.12, hi=.72)
    beam_ = (ax < 76) & (az < 12) & (Y > 15) & (Y < 25); mossy(v, beam_, 8, .5); w = (ax > 62) & (ax < L) & (az < 9.5) & (Y < 25); rubble(v, w, np.where(az > 7, X, Z) + 300, Y, None, 14, (19., 12.), moss=.5, lo=.08, hi=.66)
    for x in (-20, 20):
        for i in range(5): h = 11.; y = -40 + i * h; k = v.ell((x + 2 * np.sin(i * 2.1 + x), y + h / 2, 0), (12 - i * .3, h * .62, 11), 3.2); mossy(v, k & (Y < 16), 20 + i + int(x), .35)
    tilecap(v, -L, L, H, 0., 15., 9, .42); return v
def wicker(L=48, H=47, seed=3):
    """바자울 한 칸(2.4m): 쪼갠 대를 엮어 세웠다"""
    v = Vox((-L - 4, 0, -7), (L + 4, H + 12, 8), seed); r = np.random.default_rng(seed); X, Y = v.X, v.Y; i = np.floor((X + 200) / 3.6); top = H - 5 + 8 * hsh(i, seed); m = (np.abs(X) < L) & (Y < top) & (np.abs(v.Z + .5 - .9 * (((i + np.floor(Y / 11)) % 2) * 2 - 1)) < 1.2); shade(v, m, DRYCANE, .24 + .42 * hsh(i, 1., seed) + .12 * (hsh(i, np.floor(Y / 13 + hsh(i) * 3)) - .5) - .16 * (((X + 200) % 3.6) < 1.) + .14 * (((Y + 30 * hsh(i, 5.)) % 13) < 1.1), grain=.04); g = m & (hsh(i, 9., seed) < .16); shade(v, g, OLDER, .3 + .3 * hsh(i, 2.)); low = m & (Y < 9 + 4 * hsh(i, 3.)); v.c[low] = v.c[low] * .55 + rgb(0x3d4a2c) * .45
    for y in (13, 31): pole(v, (-L - 2, y, 2.6), (L + 2, y + r.uniform(-1, 1), 2.6), 1.9, int(y) + seed, OLDER, 16.); [lash(v, x, y, 1, 3.4, 'y', 1.8) for x in np.arange(-L + 9, L, 19)]
    for x in (-L, L): pole(v, (x, 0, 0), (x, H + 7, 0), 3., 7 + x, GREEN, 15., True)
    return v
def lattice(L=46, H=26):
    """낮은 엇갈림 울타리: 꽃밭과 길을 나눈다"""
    v = Vox((-L - 4, 0, -7), (L + 4, H + 6, 8), 4)
    for x in np.arange(-L - 8, L, 15.5): a, b = max(x, -L), min(x + 20, L); pole(v, (a, max(0, (a - x) * 1.25), 1.4), (b, (b - x) * 1.25, 1.4), 1.6, int(x) + 100, DRYCANE, 13.); pole(v, (a, 25 - max(0, (a - x) * 1.25), -1.4), (b, 25 - (b - x) * 1.25, -1.4), 1.6, int(x) + 150, OLDER, 13.)
    pole(v, (-L - 2, 20, 0), (L + 2, 20, 0), 2., 3, OLDER, 17.); [pole(v, (x, 0, 0), (x, H, 0), 2.5, 9 + x, GREEN, 13., True) for x in (-L, 0, L)]; return v
def lampb():
    """길가의 대통등: 휜 대 끝에 등을 매달았다"""
    v = Vox((-12, 0, -12), (34, 112, 12), 4); stalk(v, [(0, 0, 0), (0, 70, 0), (3, 92, 0), (11, 103, 0), (20, 105, 0), (26, 102, 0)], 3.2, 1.7, 5, OLDER, 15., True, 0., False); tube_lamp(v, 24, 88, 0, 5.6, 23.); v.put(v.cap((24, 103, 0), (24, 88, 0), .8), CORD[2:]); [mossy(v, v.ell((x, 0, z), (R, R * .8, R), 2.6) & ~v.on, 7 + i, .5) for i, (x, z, R) in enumerate(((6, 3, 5.5), (-5, 5, 5), (-4, -6, 5.5), (5, -6, 4.5)))]; return v
def stonelamp():
    """이끼 앉은 돌등"""
    v = Vox((-20, 0, -20), (20, 76, 20), 5); X, Y, Z = v.X, v.Y, v.Z; d8 = np.maximum(np.maximum(np.abs(X), np.abs(Z)), (np.abs(X) + np.abs(Z)) * .72); w = np.interp(Y, [0, 7, 7.1, 11, 11.1, 34, 34.1, 38, 42, 42.1, 56, 56.1, 58, 66, 69, 72, 75], [14, 13.4, 10, 9, 5.4, 4.8, 7, 11, 11.4, 8.4, 8.4, 16, 15.6, 7, 4, 4.4, 1.5]); m = d8 < w; mossy(v, m, 9, .36, deep=.9); win = (Y > 44.5) & (Y < 53.5) & ((np.abs(X) < 4.2) | (np.abs(Z) < 4.2)); v.cut(win & (d8 > 4.6)); shade(v, win & (d8 <= 5.4) & (d8 > 3.4), [0xffc65c, 0xffdc8c, 0xfff0c0], .6, glow=.95); return v
# ---- 대를 다루는 일터
def bundle(seed=3, L=74, n=9):
    """베어 묶은 대 한 단"""
    v = Vox((-L - 6, 0, -22), (L + 6, 32, 22), seed); r = np.random.default_rng(seed); P = [(-12, 4), (-4, 4), (4, 4), (12, 4), (-8, 11), (0, 11), (8, 11), (-4, 18), (4, 18)][:n]; c = (GREEN, OLDER, GREEN, DRYCANE)
    for i, (z, y) in enumerate(P): a, b = r.uniform(-7, 2), r.uniform(-2, 7); pole(v, (-L + a + 5, y, z), (L + b - 5, y, z), 3.7, seed * 30 + i, c[r.integers(0, 4)], r.uniform(14, 18), True, 2.9)
    for x in (-L * .5, L * .5): q = v.part(x - 4, x + 4, 0, 30, -22, 22); e = np.maximum(np.abs(q.Z) - 16.5 + np.maximum(0, q.Y - 6) * .55, q.Y - 22.4); shade(q, (e < .9) & (e > -1.2) & (np.abs(q.X - x) < 2.9), CORD, .36 + .4 * ((q.X + 40) % 1.9 < 1.))
    return v
def lean():
    """기대어 말리는 대: 가로대에 비스듬히 세웠다"""
    v = Vox((-66, 0, -14), (66, 172, 46), 4); r = np.random.default_rng(5)
    for sx in (-1, 1): stalkwood(v, [(sx * 52, 0, 12), (sx * 47, 104, 0)], 3.6, sx * 3.); stalkwood(v, [(sx * 52, 0, -12), (sx * 47, 104, 0)], 3.6, sx * 5.); lash(v, sx * 47, 99, 0, 5.4, 'y', 3.)
    stalkwood(v, [(-58, 98, 0), (58, 98, 0)], 3.8, 2.)
    for i in range(12): x = -42 + i * 7.6 + r.uniform(-1.5, 1.5); h = r.uniform(138, 166); pole(v, (x + r.uniform(-4, 4), 0, 37), (x, h, 4 - (h - 98) * .36), 3.2, 50 + i, (GREEN, OLDER, GREEN, DRYCANE)[r.integers(0, 4)], r.uniform(15, 20), True, 2.)
    return v
def strips():
    """쪼갠 대오리를 널어 말리는 줄"""
    v = Vox((-58, 0, -12), (58, 86, 12), 4); r = np.random.default_rng(6); [pole(v, (x, 0, 0), (x, 82, 0), 3.2, 5 + x, GREEN, 16., True) for x in (-50, 50)]; pole(v, (-56, 74, 0), (56, 74, 0), 2.6, 8, OLDER, 18.); [lash(v, x, 74, 0, 3.4, 'x', 2.6) for x in (-50, 50)]
    for i in range(26): x = -44 + i * 3.5; L = r.uniform(34, 52); t = .34 + .5 * r.random(); g = r.random() < .2; w = 1.1 + .5 * (i % 3 == 0); [shade(v, (np.abs(v.X - x - .8 * np.sin(v.Y * .07 + i)) < w) & (np.abs(v.Z - s * (2.6 + .9 * np.sin((76 - v.Y) * .05))) < .9) & (v.Y < 77) & (v.Y > 76 - L * (1 if s > 0 else .8)), (OLDER[2:] if g else DRYCANE[2:]), t, grain=.06) for s in (-1, 1)]
    return v
def heap():
    """갓 엮은 바구니 더미"""
    v = Vox((-44, 0, -32), (44, 56, 36), 4); basket(v, -18, 0, 0, 20, 20, 1); basket(v, 18, 0, -6, 17, 25, 2, lid=True); basket(v, 8, 0, 20, 12, 12, 3); basket(v, -18, 18, 0, 15, 14, 4, flare=.8); hat(v, 30, 0, 18, 13, 8, 'y', 5); hat(v, 30, 5, 18, 13, 8, 'y', 6); return v
def hatrack():
    """삿갓과 키를 거는 대 선반"""
    v = Vox((-52, 0, -14), (52, 92, 18), 4); [pole(v, (x, 0, 0), (x, 86, 0), 3., 5 + x, GREEN, 16., True) for x in (-44, 44)]; [pole(v, (-50, y, 0), (50, y, 0), 2.3, int(y), OLDER, 17.) for y in (26, 54, 80)]; [lash(v, x, y, 0, 3.2, 'x', 2.4) for x in (-44, 44) for y in (26, 54, 80)]
    for i, (x, y, R) in enumerate(((-27, 66, 12.5), (0, 68, 11), (26, 65, 13), (-24, 38, 11.5), (4, 39, 13), (29, 38, 10.5))): hat(v, x, y, 2.6, R, R * .55, 'z', i)
    return v
def workmat():
    """멍석 위의 일자리: 쪼개다 만 대, 엮다 만 바구니, 대칼"""
    v = Vox((-46, 0, -34), (46, 24, 34), 4); m = (np.abs(v.X) < 44) & (np.abs(v.Z) < 31) & (v.Y < 1.5); weave(v, m, v.X + 200, v.Z + 200, 4., DRYCANE, 5., lo=.2, hi=.62); shade(v, m & ((np.abs(v.X) > 41.6) | (np.abs(v.Z) > 28.6)), CORD, .3); basket(v, -20, 1, 8, 12, 8, 7); [pole(v, (-20 + np.sin(t) * 12, 8, 8 + np.cos(t) * 12), (-20 + np.sin(t) * 17, 19, 8 + np.cos(t) * 17), .8, int(t * 5), DRYCANE, 40.) for t in np.arange(0, 6.2, .52)]
    for i in range(6): pole(v, (-6 + i, 3 + (i % 2) * 3, -24 + i * 3.4), (40 - i, 3 + (i % 2) * 3, -22 + i * 3.4), 1.9 if i % 2 else 2.8, 20 + i, (DRYCANE, GREEN)[i % 2], 17.)
    shade(v, (np.abs(v.Z - 15) < 1.8) & (v.X > 14) & (v.X < 30) & (v.Y > 1) & (v.Y < 2.9), EDGE_, .6); shade(v, (np.abs(v.Z - 15) < 1.5) & (v.X > 30) & (v.X < 38) & (v.Y > 1) & (v.Y < 3.6), TIM, .5); return v
# ---- 쇠를 다루는 일터
def charcoal():
    """숯 더미와 숯가마니"""
    v = Vox((-46, 0, -32), (46, 42, 34), 5); r = np.random.default_rng(7); C = [0x121216, 0x1c1c22, 0x292930, 0x3a3a42, 0x51515a]
    for i in range(70): t = r.random() * 6.28; d = 27 * r.random() ** .6; y = max(3, 26 * (1 - d / 29) + r.uniform(-2, 1)); x, z = np.cos(t) * d - 12, np.sin(t) * d * .85; a, b = r.random() * 6.28, r.uniform(-.3, .3); L = r.uniform(6, 11); R = r.uniform(1.9, 3.); q = v.part(x - 14, x + 14, y - 8, y + 8, z - 14, z + 14); k = q.cap((x - np.cos(a) * L, y - b * L * .4, z - np.sin(a) * L), (x + np.cos(a) * L, y + b * L * .4, z + np.sin(a) * L), R) & (q.Y > 0); q.clay(k, C, bias=-.06 + .16 * r.random(), blot=.1, gloss=.25)
    [(basket(v, x, 0, z, 11, 15, 3 + i), [v.clay(v.ell((x + np.sin(t) * 5.5, 16, z + np.cos(t) * 5.5), (4.4, 2.8, 3.6)), C, bias=.02, gloss=.25) for t in np.arange(0, 6.2, 1.25)]) for i, (x, z) in enumerate(((31, 12), (28, -14)))]; return v
def ore():
    """쇳돌을 담은 나무 칸"""
    v = Vox((-42, 0, -32), (42, 36, 32), 5); r = np.random.default_rng(8); R_ = [0x2c1c1c, 0x45282a, 0x633635, 0x824a40, 0xa3644f, 0xc08468]
    for a, b, c, d in ((-40, 40, -30, -26), (-40, 40, 26, 30), (-40, -36, -26, 26), (36, 40, -26, 26)): q, m = block(v, a, b, 0, 20, c, d); planks(q, m, np.where(b - a > 20, q.X, q.Z), q.Y, 6.6, PLANKC, a + c)
    [stalkwood(v, [(x, 0, z), (x, 25, z)], 3., x + z) for x in (-38, 38) for z in (-28, 28)]
    for i in range(64): x, z = r.uniform(-33, 33), r.uniform(-23, 23); R = r.uniform(3.4, 6.4); y = 12 + 14 * (1 - (x / 38) ** 2) * (1 - (z / 28) ** 2) * r.uniform(.6, 1); q = v.part(x - 8, x + 8, y - 8, y + 8, z - 8, z + 8); q.clay(q.ell((x, y, z), (R * 1.15, R * .8, R), 2.8), R_ if r.random() < .75 else IRON, bias=(r.random() - .5) * .2, blot=.12, gloss=.1)
    return v
def ingots():
    """판장쇠: 가마에서 뽑아 식힌 쇠판을 우물 정자로 쌓았다"""
    v = Vox((-36, 0, -36), (36, 40, 36), 5); [stalkwood(v, [(-31, 3, z), (31, 3, z)], 3., z) for z in (-20, 20)]
    for j in range(5):
        for i in range(4): u = -24 + i * 16; y = 6 + j * 5.6; q = v.part(-32, 32, y, y + 6, -32, 32); a, b = (q.X, q.Z) if j % 2 else (q.Z, q.X); m = (np.abs(a) < 28 + (i * 7 + j * 3) % 4) & (np.abs(b - u) < 6.2 - .5 * (q.Y - y)) & (q.Y > y) & (q.Y < y + 5.2); q.clay(m, [0x23262e, 0x343843, 0x484d5a, 0x626875, 0x858b96], bias=.02 + .12 * (hsh(i, j) - .5), blot=.16, gloss=.5); rust = m & (q.soft > .70); q.nudge(rust, -1)
    return v
def slag():
    """쇠똥 무지: 가마에서 걷어 낸 검은 찌꺼기"""
    v = Vox((-34, 0, -28), (34, 24, 28), 5); r = np.random.default_rng(9); [(lambda x, z, R: v.clay(v.ell((x, R * .35 + 7 * max(0, 1 - np.hypot(x, z) / 24), z), (R * 1.2, R * .7, R), 2.4), [0x15171c, 0x22252c, 0x33363e, 0x4a4d55, 0x6a6c72] if r.random() < .8 else SOOT[1:], bias=(r.random() - .5) * .2, blot=.15, gloss=.45))(r.normal() * 11, r.normal() * 9, r.uniform(3.4, 6.2)) for _ in range(34)]; return v
def moulds(hot=False):
    """모래밭에 판 판장쇠 거푸집 다섯과 쇳물이 나뉘는 골"""
    v = Vox((-62, -4, -38), (62, 9, 38), 5); X, Y, Z = v.X, v.Y, v.Z; n, n2 = noise(v, 5, 3), noise(v, 1.6, 4); edge = ((np.abs(X) / 59) ** 6 + (np.abs(Z) / 35) ** 6) + n * .07; h = 5.4 + n * .5; bed = (edge < 1) & (Y < h); slot = (np.abs(((X + 55) % 22) - 11) < 6.) & (np.abs(X) < 55) & (Z > -12) & (Z < 28) | (np.abs(Z + 20) < 3.6) & (np.abs(X) < 50) | (np.abs(((X + 55) % 22) - 11) < 2.2) & (Z > -21) & (Z < -10) & (np.abs(X) < 55) | (np.abs(X) < 3.4) & (Z < -18)
    if hot: shade(v, slot & (edge < .97) & (Y > 0) & (Y < 3.6), EMBER, .46 + .34 * np.clip(-(Z - 4) / 40, -1, 1) + .10 * n2, glow=.9); return v
    shade(v, bed, [0x3a332b, 0x4b4238, 0x5d5346, 0x706555], .46 + .12 * n + .10 * n2, grain=.16); v.cut(slot & (Y > 1.5) & (edge < .97)); shade(v, slot & (Y > 0) & (Y < 2.2) & (edge < .97), SOOT, .34 + .12 * n2); shade(v, (np.abs(X + 22) < 5.2) & (Z > -11) & (Z < 27) & (Y > 1) & (Y < 5), [0x23262e, 0x343843, 0x484d5a], .5 + .1 * n2, gloss=.5)
    for i in range(18): t = i / 18 * 6.283; x, z = np.sign(np.sin(t)) * abs(np.sin(t)) ** .5 * 58, np.sign(np.cos(t)) * abs(np.cos(t)) ** .5 * 34; R = 4 + 2 * hsh(i); q = v.part(x - 8, x + 8, -3, 9, z - 8, z + 8); mossy(q, q.ell((x, 1, z), (R * 1.3, R, R), 2.6) & ((q.Z > -28) | (np.abs(q.X) > 9)), 50 + i, .3)
    return v
def chute(hot=False):
    """가마에서 거푸집으로 내려가는 쇳물 길(길이 2.6m, 높이차 2m): 돌을 괴고 진흙을 발랐다. 위쪽 끝이 z=0"""
    L, H = 104, 80; v = Vox((-20, -4, -4), (20, H + 14, L + 6), 5); X, Y, Z = v.X, v.Y, v.Z; base = H * (1 - np.clip(Z / L, 0, 1)) ** 1.0; n = noise(v, 3, 5)
    if hot: shade(v, (np.abs(X) < 4.4) & (Z > -2) & (Z < L + 5) & (Y > base + 2) & (Y < base + 6.4), EMBER, .62 + .16 * n + .14 * np.sin(Z * .25) - .1 * np.abs(X) / 4, glow=1); return v
    body = (np.abs(X) < 15 + (base - Y) * .06) & (Z > -2) & (Z < L + 4) & (Y < base + 2); rubble(v, body, np.where(np.abs(X) > 11, Z, X) + 100, Y, None, 7, (17., 11.), moss=.3, lo=.06, hi=.66); lip = (np.abs(X) < 11) & (Z > -2) & (Z < L + 5) & (Y > base - 2) & (Y < base + 9 + n * .6) & ~((np.abs(X) < 5.4) & (Y > base + 3)); shade(v, lip, CLAYPOT, .34 + .14 * n - .2 * (np.abs(X) < 5.6), grain=.08); shade(v, lip & (np.abs(X) < 5.8) & (Y > base + 1), SOOT, .22 + .1 * n); return v
def tipper():
    """통방아의 틀: 물이 차면 기울어 쏟고, 떨어지면서 쇳돌을 찧는다"""
    v = Vox((-26, 0, -70), (26, 62, 60), 5); [stalkwood(v, [(sx * 20, 0, 2), (sx * 15, 50, 0)], 4.2, sx * 3.) for sx in (-1, 1)]; [stalkwood(v, [(sx * 21, 0, -17), (sx * 15, 44, -1)], 3.2, sx * 5.) for sx in (-1, 1)]; stalkwood(v, [(-22, 40, 0), (22, 40, 0)], 3., 7.); q = v.part(-22, 22, 0, 18, -68, -28); mossy(q, q.rod(0, 14, 17, 15, c=(0, -48)), 9, .3); q.cut(q.rod(7, 18, 10, 12, c=(0, -48))); [q.clay(q.ell((np.sin(t) * 5, 9, -48 + np.cos(t) * 5), (3.4, 2.4, 3.)), [0x45282a, 0x633635, 0x824a40, 0xa3644f], blot=.1) for t in np.arange(0, 6.2, 1.1)]; q = v.part(-24, 24, 0, 9, 24, 60); mossy(q, (((q.X / 20) ** 4 + ((q.Z - 42) / 16) ** 4) < 1) & (q.Y < 6) & ~((((q.X / 15) ** 4 + ((q.Z - 42) / 11) ** 4) < 1) & (q.Y > 2)), 12, .5); shade(q, (((q.X / 15.5) ** 4 + ((q.Z - 42) / 11.5) ** 4) < 1) & (q.Y > 2) & (q.Y < 4), [0x24505c, 0x3a7480, 0x5fa0a8], .5 + .5 * (q.soft - .5), gloss=1); return v
def tipper_arm():
    """통방아의 팔: 한쪽은 공이, 한쪽은 물을 받는 통. 굴대가 원점"""
    v = Vox((-12, -32, -66), (12, 16, 60), 5); stalkwood(v, [(0, 2, -60), (0, 2, 56)], 5.6, 3.); m = (np.abs(v.X) < 9.5) & (v.Z > 18) & (v.Z < 56) & (v.Y > -4) & (v.Y < 9); wood(v, m, v.Z, v.X + v.Y + 40, TIM, 5.); v.cut((np.abs(v.X) < 7) & (v.Z > 21) & (v.Z < 58) & (v.Y > -1)); shade(v, (np.abs(v.X) < 7.2) & (v.Z > 20) & (v.Z < 53) & (v.Y > -2) & (v.Y < 2), [0x24505c, 0x3a7480, 0x5fa0a8], .5 + .5 * (v.soft - .5), gloss=1); stalkwood(v, [(0, 0, -49), (0, -30, -49)], 4.4, 9.); shade(v, v.rod(-31, -24, 5., 5., c=(0, -49)), IRON, .5); return v
def runnel():
    """물을 나르는 대홈통 한 토막(3.4m)과 갈래 받침. 물길은 z 축, 원점은 홈통 바닥의 가운데"""
    v = Vox((-14, -150, -70), (14, 10, 70), 6); X, Y, Z = v.X, v.Y, v.Z; d = np.hypot(X, Y - 3); m = (d < 7.4) & (Y < 4.5) & (np.abs(Z) < 69.5) & ~((d < 5.2) & (Y > -1.2)); i = np.floor((Z + 200) / 23); shade(v, m, GREEN, .44 + .22 * (-X * .5) / 7 + .14 * (hsh(i) - .5) + .26 * (((Z + 200) % 23) < 1.3) + .2 * (Y > 3.4)); shade(v, m & (((Z + 200) % 23) > 18.5) & (((Z + 200) % 23) < 22), BLOOM, .45); w = (d < 5.4) & (Y > -2) & (Y < 1.4) & (np.abs(Z) < 69.5); shade(v, w, [0x3f7e86, 0x5a9ca0, 0x82bfbe, 0xb8e2dc], .42 + .30 * np.sin(Z * .22 + X * .5 + 3 * v.soft) + (v.soft - .5) * .5, gloss=1)
    for sx in (-1, 1): stalk(v, [(sx * 15 - sx * 4, -150, 22), (-sx * 7.5, 6, 22)], 2.4, 2.2, 4 + sx, OLDER, 17., True, 0., False)
    lash(v, 0, -14, 22, 3.6, 'y', 3.); return v
def bellows():
    """불매: 널다리를 여럿이 밟아 바람을 내는 큰 풀무와 그것을 덮은 지붕의 기둥"""
    v = Vox((-96, 0, -50), (96, 118, 52), 5); q, m = block(v, -78, 78, 0, 30, -18, 18); planks(q, m, q.X, q.Y + q.Z * 0, 10., PLANKC, 3.); [beam(v, x - 3, x + 3, 0, 33, -21, 21, TIM, x) for x in (-76, -26, 26, 76)]; t = .13; m = (np.abs(v.X) < 74) & (np.abs(v.Z) < 15.5) & (np.abs(v.Y - 37 - v.X * t) < 2.2); planks(v, m, v.X, v.Z + 90, 7.8, TIM[2:], 5.); stalkwood(v, [(0, 33, -22), (0, 33, 22)], 4., 5.); pole(v, (0, 12, 17), (0, 14, 50), 5.2, 3, GREEN, 20., True)
    [stalkwood(v, [(sx * 84, 0, sz * 40), (sx * 84, 106, sz * 40)], 4.6, sx * 3. + sz) for sx in (-1, 1) for sz in (-1, 1)]; [stalkwood(v, [(-90, 104, sz * 40), (90, 104, sz * 40)], 4., sz * 7.) for sz in (-1, 1)]; pole(v, (-88, 84, 0), (88, 84, 0), 2.8, 8, OLDER, 18.); [stalkwood(v, [(sx * 84, 84, -40), (sx * 84, 84, 40)], 3.2, sx * 9.) for sx in (-1, 1)]; [v.put(v.cap((x, 84, 0), (x, 58 + x * t, 0), .9), CORD[1:]) for x in (-56, -36, -14, 14, 36, 56)]; return v
def bellows_roof(): v = Vox((-116, 88, -76), (116, 168, 76), 4); return canetile(v, 106, 66, 104, 40, seed=61, moss=.30, hold=(.5,))
def hoist():
    """가마 위로 숯을 올리는 두레: 긴 대 셋을 세우고 바구니를 매달았다"""
    v = Vox((-70, 0, -60), (70, 236, 60), 5); [stalk(v, [(x, 0, z), (x * .1, 214, z * .1)], 4.6, 3.6, 3 + i, c, 20., True, 0., True) for i, (x, z, c) in enumerate(((-58, 30, GREEN), (58, 30, OLDER), (0, -52, GREEN)))]; [lash(v, 0, y, 0, 8.6 - i, 'y', 3.) for i, y in enumerate((206, 200))]; pole(v, (-24, 200, 20), (30, 224, -16), 3., 9, OLDER, 17.); v.put(v.cap((0, 200, 0), (0, 152, 0), 1.), CORD[1:]); basket(v, 0, 130, 0, 12, 14, 9); C = [0x121216, 0x1c1c22, 0x292930, 0x3a3a42, 0x51515a]; [v.clay(v.ell((np.sin(t) * 6, 144, np.cos(t) * 6), (4.6, 3., 4.)), C, gloss=.25) for t in np.arange(0, 6.2, 1.25)]; [v.put(v.line([(0, 154, 0), (np.sin(t) * 11, 143, np.cos(t) * 11)], .9), CORD[1:]) for t in (0, 2.1, 4.2)]; return v
def kilnfire():
    """쇠의 불이 돌아온 가마: 아궁이의 쇳물과 불길, 굴뚝 아가리의 불빛. kiln 과 같은 자리에 놓는다"""
    v = Vox((-44, 0, -36), (44, 224, 66), 6); X, Y, Z = v.X, v.Y, v.Z; n = noise(v, 2.2, 4); e = np.where(Y < 30, np.abs(X), np.hypot(X, (Y - 30) / 1.05)); pool = (np.abs(X) < 12 + 6 * np.clip((40 - Z) / 20, 0, 1)) & (Y > 1.6) & (Y < 4.4) & (Z > 26) & (Z < 66); shade(v, pool, EMBER, .58 + .16 * n, glow=1); shade(v, (np.hypot(X, Y - 15) < 4.4) & (Z > 20) & (Z < 28), EMBER[2:], .7, glow=1); m = (np.abs(X) < 4.6) & (Y > 2) & (Y < 16 - (Z - 26) * 1.1) & (Z > 25) & (Z < 38); shade(v, m, EMBER[1:], .5 + .2 * n, glow=1)
    for sx in (-2, -1, 0, 1, 2): t = np.clip((Y - 3) / (30 - 6 * abs(sx)), 0, 1); w = 4.8 * (1 - t) ** .8; m = (np.hypot(X - sx * 7.6 - 1.8 * np.sin(Y * .26 + sx * 2), Z - 32 - abs(sx)) < w) & (Y > 3) & (t < 1) & (e < 23); shade(v, m, EMBER[1:], .25 + .75 * (1 - np.abs(X - sx * 7.6) / 5.) * (1 - t * .5), glow=1)
    H = 104; d = np.hypot(X / 32, Z / 27.5); shade(v, (d < .60) & (Y > H + 60) & (Y < H + 64), EMBER, .45 + .2 * n, glow=.95)
    for i, (x, z, h) in enumerate(((0, 0, 34), (-9, 4, 24), (9, -3, 27), (3, 8, 20), (-4, -8, 22))): t = np.clip((Y - H - 62) / h, 0, 1); m = (np.hypot(X - x - 2.4 * np.sin(Y * .2 + i * 2), Z - z - 1.6 * np.cos(Y * .23 + i)) < 7. * (1 - t) ** .75) & (Y > H + 62) & (t < 1); shade(v, m, EMBER[1:], .22 + .6 * (1 - t) + .12 * n, glow=1)
    return v
# ---- 터를 받치는 돌벽과 돌계단: 고갯마을의 것을 이 마을의 젖은 잿빛 돌로 쌓고 이끼를 앉힌다
def greyed(make, *a):
    import craft, yard; old = craft.STONE, yard.STONE; craft.STONE = yard.STONE = GREYS
    try: return getattr(yard, make)(*a)
    finally: craft.STONE, yard.STONE = old
def ledge(k):
    """돌벽 한 칸(너비 2m, 높이 2m): 위에서 이끼가 흘러내리고 틈에서 고사리가 자란다"""
    v = greyed('rampart', k); X, Y, Z = v.X, v.Y, v.Z; n, f = noise(v, 5, 40 + k), noise(v, 2, 50 + k); out = v.on & ~np.pad(v.on, ((0, 0), (0, 0), (0, 1)))[:, :, 1:]; top = v.on & ~np.pad(v.on, ((0, 0), (0, 1), (0, 0)))[:, 1:]; hang = (Y > 84 - 16 * np.clip(n + .5, 0, 2.4)) & out; old = v.c.copy(); m = (hang | top & (n + .4 * f > -.75)) & v.on; shade(v, m, MOSSY, .42 + .16 * f + .04 * n - .006 * (84 - Y), grain=.16); v.c[top & ~m] *= .66; wet = out & ~m & (np.abs(noise(v, 7, 60 + k)) < .28) & (Y < 78); v.c[wet] *= .80; return v
ledge_a = lambda: ledge(0); ledge_b = lambda: ledge(1)
def bsteps():
    v = greyed('steps'); n, f = noise(v, 6, 43), noise(v, 2, 44); top = v.on & ~np.pad(v.on, ((0, 0), (0, 1), (0, 0)))[:, 1:]; m = top & (np.abs(v.X) > 40 - 6 * n) & (n + .5 * f > -.1); shade(v, m, MOSSY, .42 + .16 * f, grain=.16); return v
def gutter(hot=False):
    """가마 아궁이에서 미끄럼돌까지 쇳물이 흐르는 도랑(3.5m). 땅에 낮게 앉혀 넘어 다닌다"""
    L = 70; v = Vox((-20, -3, -L - 3), (20, 10, L + 3), 5); X, Y, Z = v.X, v.Y, v.Z; ax = np.abs(X); n, n2 = noise(v, 3, 15), noise(v, 1.5, 16)
    if hot: shade(v, (ax < 4. + .5 * n) & (np.abs(Z) < L) & (Y > .6) & (Y < 2.9), EMBER, .58 + .14 * n + .12 * np.sin(Z * .22) - .1 * ax / 4, glow=1); return v
    i = np.floor((Z + 200) / 17 + .5 * (X > 0)); f = ((Z + 200) / 17 + .5 * (X > 0)) % 1; h = 4.2 + 1.6 * hsh(i, np.sign(X)); stone_ = (ax > 6.4) & (ax < 15 + 1.5 * n) & (np.abs(Z) < L + 1.5) & (Y < h - .05 * (ax - 11) ** 2) & (f > .05) & (f < .95); mossy(v, stone_, 71, .18); bed = (ax < 7) & (np.abs(Z) < L) & (Y < 1.1); shade(v, bed, SOOT, .30 + .12 * n2, grain=.08); clay = (ax > 4.6 + .4 * n2) & (ax < 7.4) & (np.abs(Z) < L) & (Y < 3.3); shade(v, clay, CLAYPOT, .28 + .12 * n); r = np.random.default_rng(4)
    [v.clay(v.ell((x, 1.4, z), (q, q * .7, q)), SOOT[:5], bias=-.05, blot=.1) for x, z, q in ((r.uniform(-4, 4), r.uniform(-L, L), r.uniform(.9, 1.7)) for _ in range(16))]; return v
gutterhot = lambda: gutter(True)
def jedan():
    """당산대 앞의 돌 제단: 넓적한 돌을 두 돌이 받치고, 정화수와 향, 떡시루, 촛불"""
    v = Vox((-36, 0, -24), (36, 48, 24), 4); X, Y, Z = v.X, v.Y, v.Z; ax, az = np.abs(X), np.abs(Z); n, n2 = noise(v, 4, 5), noise(v, 1.6, 6)
    for sx in (-1, 1): mossy(v, (np.abs(X - sx * 19) < 8 + .6 * n) & (az < 13 + .6 * n) & (Y < 17), 81 + sx, .4)
    top = (ax < 32 + n) & (az < 18.5 + n) & (Y > 15.5) & (Y < 21.5); mossy(v, top, 85, .34); mossy(v, (ax < 15 + n) & (az < 20 + n) & (Y < 4.) & (Z > 8), 86, .5); T = 21.5
    bowl(v, 0, T, 6, 4.2, (0x8f9698, 0xc4c8c4, 0xe9ebe2), 0x9fc6cc); q = v.part(-26, -10, T, T + 16, -10, 8); d = np.hypot(q.X + 18, q.Z + 1); shade(q, (d < 6.4) & (q.Y < T + 9), CLAYPOT[:4], .42 + .10 * (-(q.X + 18) / 6) + .05 * (q.soft - .5)); shade(q, (d < 7.1) & (q.Y > T + 8) & (q.Y < T + 10.4), CLAYPOT[1:], .6 + 0 * q.Y); q.put((d < 5.6) & (q.Y > T + 9) & (q.Y < T + 11), [0xefe6d2, 0xe2d4ba])
    q = v.part(12, 26, T, T + 16, -8, 8); d = np.hypot(q.X - 18, q.Z); shade(q, (d < 4.6 * (.7 + .3 * np.clip((q.Y - T) / 5, 0, 1))) & (q.Y < T + 6), BRASS[:4], .5 + .25 * (-(q.X - 18) / 5)); [shade(q, (np.hypot(q.X - 18 - dx, q.Z - dz) < .62) & (q.Y > T + 5) & (q.Y < T + 14), [0x5c4030, 0x7c5a40], .5 + 0 * q.Y) for dx, dz in ((-1.4, 0), (1.2, .8), (0, -1.4))]; [q.put((np.hypot(q.X - 18 - dx, q.Z - dz) < .8) & (q.Y > T + 13) & (q.Y < T + 14.4), [0xff8a4a]) for dx, dz in ((-1.4, 0), (1.2, .8), (0, -1.4))]
    for x in (-8.5, 8.5): q = v.part(x - 4, x + 4, T, T + 16, -12, -4); d = np.hypot(q.X - x, q.Z + 8); shade(q, (d < 3.) & (q.Y < T + 1.6), BRASS[:3], .6 + 0 * q.Y); shade(q, (d < 1.6) & (q.Y < T + 9), [0xcfc4a8, 0xe8dec4, 0xf6efdc], .5 + .1 * (x - q.X)); k = (np.hypot(q.X - x, q.Z + 8) < 1.1 * np.clip((T + 14 - q.Y) / 4, 0, 1)) & (q.Y > T + 9) & (q.Y < T + 14); shade(q, k, EMBER[2:], .6 + 0 * q.Y, glow=.9)
    return v
PROPS = ('bbridge', 'mudwall', 'wallhole', 'wicker', 'lattice', 'lampb', 'stonelamp', 'bundle', 'lean', 'strips', 'heap', 'hatrack', 'workmat', 'charcoal', 'ore', 'ingots', 'slag', 'moulds', 'chute', 'tipper', 'tipper_arm', 'runnel', 'bellows', 'bellows_roof', 'hoist', 'kilnfire', 'ledge_a', 'ledge_b', 'bsteps', 'gutter', 'gutterhot', 'jedan', 'gflag_a', 'gflag_b', 'gflag_c', 'gflag_d')
def gflag(i): v = greyed('flag', 41 + i, *((20, 15), (17, 14), (21, 13), (16, 15))[i]); n, f = noise(v, 4, 90 + i), noise(v, 1.6, 95 + i); m = v.on & (n + .5 * f > .55); shade(v, m, MOSSY, .42 + .14 * f, grain=.16); return v
gflag_a, gflag_b, gflag_c, gflag_d = ((lambda i=i: gflag(i)) for i in range(4))
bundle_b = lambda: bundle(9, 62, 7); palis_b = lambda: palis(8); wicker_b = lambda: wicker(48, 50, 12); mudwall_b = lambda: mudwall(60, 11); castiron = lambda: moulds(True); meltrun = lambda: chute(True)
NAMES = ('weaver', 'weaver_roof', 'kiln', 'kiln_side', 'loft', 'loft_roof', 'bapjip', 'bapjip_roof', 'wangdae', 'wangdae_roof', 'pierced', 'pierced_roof', 'hut', 'hut_roof', 'forge', 'forge_roof', 'bgate', 'palis', 'palis_b', 'pgate', 'tower', 'tower_roof', 'waterhouse', 'waterhouse_roof', *PROPS, 'bundle_b', 'wicker_b', 'mudwall_b', 'castiron', 'meltrun')
ALL = {n: (globals()[n], .025) for n in NAMES}
HIGH = {n for n in NAMES if n.endswith('_roof')} | {'waterhouse', 'wallhole', 'bbridge', 'tipper_arm', 'runnel', 'kilnfire', 'castiron', 'meltrun', 'moulds', 'chute', 'gutter', 'gutterhot'}; TINT = {}; SHADY = {}
FAR = {n: 0 if n.startswith('gflag') else 2 if n in NAMES[:24] or n in ('bbridge', 'mudwall', 'mudwall_b', 'wallhole', 'bellows_roof', 'bsteps', 'ledge_a', 'ledge_b') else 1 for n in ALL}; EASE = {n: 1 for n in NAMES if n.endswith('_roof')}
COVER = dict(weaver=[(0, 0, 124, 80)], bapjip=[(0, 0, 140, 70)], wangdae=[(0, 0, 156, 84)], hut=[(0, 0, 80, 56)], forge=[(0, 0, 134, 86)])
def cover(v, n):
    """지붕과 몸채가 닿아 보이지 않는 면을 뺀다(town.py 와 같음)"""
    import town; town.COVER.update(COVER); town.cover(v, n)
