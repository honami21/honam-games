"""대숲마을과 대나무 골, 깊은 대숲의 풀과 나무: 키 13m 왕대, 굴길, 당산대, 죽순, 그루터기, 조릿대, 고사리, 망태버섯, 이끼 낀 바위와 벼랑, 먼 대숲.
왕대의 아랫도리(6.4m 까지)는 2.5cm, 그 위의 잎은 5cm 로 빚어 따로 놓는다(아래를 볼 때 머리 위의 잎까지 그리지 않게)."""
from craft import *
from craft import hsh, nd, rgb
from things import leaves, boulders, both_sizes, Sprig, CLIFF
GREEN = [0x1c3a2c, 0x2a5238, 0x3b6c44, 0x53894f, 0x78a75d, 0xa9cb78]; OLDER = [0x3c4322, 0x565e2b, 0x747a36, 0x979846, 0xbcb85e, 0xddd684]; BLOOM = [0x4a6a58, 0x6f8f78, 0x9ab49a, 0xc6d8bc]; DRYCANE = [0x5e4a30, 0x7f6740, 0xa38851, 0xc4aa69, 0xe0cb8c, 0xf3e6b4]
FROND = [0x153029, 0x1d4431, 0x295839, 0x3a6f41, 0x528a4a, 0x73a556, 0x9cc069, 0xc8da8e]
def noise(v, k, seed): return even(nd.gaussian_filter(np.random.default_rng(seed).random(v.n, np.float32), k))
def knots(seed, h, first=9., gap=(12.5, 17.5)):
    """마디의 높이: 밑동은 촘촘하고 위로 갈수록 벌어진다"""
    r = np.random.default_rng(seed); y = [first * (.6 + .5 * r.random())]; g = gap[0] * .72
    while y[-1] < h: g = min(g + 1.1, gap[1]); y.append(y[-1] + g * r.uniform(.94, 1.06))
    return np.array(y)
def culm(v, at, r0, r1, h, seed, cols=GREEN, y0=0., ring=104., k=1., raw=True):
    """대 한 줄기. at(y) 가운데 자리, r0 밑동과 r1 끝의 반지름, ring 이 높이까지만 마디가 도드라진다(그 위는 빛깔로만). k 칸 하나의 크기(2.5cm 의 몇 배)"""
    lo, hi = v.lo[1] * k, (v.lo[1] + v.n[1]) * k; ys = np.linspace(max(lo, y0), min(hi, h), 30); P = np.array([at(y) for y in ys]) / k; m = r0 / k + 3; q = v.part(P[:, 0].min() - m, P[:, 0].max() + m, max(lo, y0) / k, min(hi, h) / k, P[:, 1].min() - m, P[:, 1].max() + m)
    Y = q.Y * k; y = Y[0, :, 0]; c = np.array([at(t) for t in y]); rnd = np.floor(c / k) + .5 * (round(r0 / k * 2) % 2); X, Z = q.X - rnd[None, :, None, 0], q.Z - rnd[None, :, None, 1]; R = (r0 + (r1 - r0) * np.clip(Y / h, 0, 1)) / k; R = np.maximum(np.round(R * 2) / 2, .75); d = np.hypot(X, Z)
    N = knots(seed, h); i = np.searchsorted(N, Y) - 1; dy = Y - N[np.clip(i, 0, len(N) - 1)]; up = N[np.clip(i + 1, 0, len(N) - 1)] - Y; node = dy < 1.05 * k; lip = (Y < ring) & node; on = (d < R + .55 * lip) & (Y < h) & (Y > y0)
    key = (-X * .50 + Z * .46) / np.maximum(R, 1); tone = .44 + .30 * key + .17 * (hsh(i, seed * 1.) - .5) + .05 * (q.soft - .5); tone = np.where(node, tone + .26, np.where((up < 1.3 * k), tone - .26, tone)); shade(q, on, cols, tone, grain=.03)
    if raw: w = on & (up < 4.6 * k) & (up > 1.2 * k) & (hsh(i, seed * 3.) < .62); shade(q, w, BLOOM, .46 + .34 * key, grain=.05)          # 마디 밑의 흰 가루
    return on
def bow(x, z, lx, lz, h, tip=(0., 0.)): return lambda y: (x + lx * y + tip[0] * np.clip(y / h - .30, 0, 1) ** 2.1 * 1.6, z + lz * y + tip[1] * np.clip(y / h - .30, 0, 1) ** 2.1 * 1.6)
def grove(seed, many, wide=58., tall=(440, 540), thick=(2.4, 3.4), lean=.022):
    """한 무더기의 줄기들: [자리 함수, 밑동 굵기, 키, 씨앗, 빛깔]"""
    r = np.random.default_rng(seed); P = []; out = []
    for i in range(4000):
        x, z = r.uniform(-1, 1, 2) * wide
        if np.hypot(x, z) < wide and all(np.hypot(x - a, z - b) > wide * 2 / many ** .5 * .80 for a, b in P): P.append((x, z))
        if len(P) == many: break
    for i, (x, z) in enumerate(P): a = np.arctan2(z, x) + r.uniform(-.7, .7); h = r.uniform(*tall) * (1 if i else 1.04); t = r.uniform(24, 58); out.append((bow(x, z, r.normal() * lean * .6 + np.cos(a) * lean * .5, r.normal() * lean * .6 + np.sin(a) * lean * .5, h, (np.cos(a) * t, np.sin(a) * t)), r.uniform(*thick), h, seed * 40 + i, OLDER if r.random() < .22 else GREEN))
    return out
GROVE = dict(a=(3, 7), b=(11, 6), c=(23, 8), d=(31, 5, 20., (430, 520), (2.8, 3.8), .010)); HIGHCUT = 256          # 2.5cm 로 빚는 높이(칸)
def cane(k):
    """왕대 한 무더기의 아랫도리"""
    v = Vox((-74, 0, -74), (74, HIGHCUT, 74), 7)
    for at, r, h, s, cols in grove(*GROVE[k]): culm(v, at, r, 1.1, h, s, cols)
    for at, r, h, s, cols in grove(*GROVE[k]):          # 밑동을 감싼 마른 껍질
        x, z = at(0); q = v.part(x - 8, x + 8, 0, 12, z - 8, z + 8); d = np.hypot(q.X - x, q.Z - z); m = (d < r + 1.2) & (d > r - .6) & (q.Y < 5 + 4 * hsh(np.floor(np.arctan2(q.X - x, q.Z - z) * 1.6), s * 1.)) & (hsh(s * 1.) < .6); shade(q, m, DRYCANE[:4], .35 + .05 * q.Y)
    return v
def plume(v, L, cols, seed, p=2, t=(6, 13), edge=.12, wob=.16, base=.06, rise=.80, bend=1.1, side=.16, mess=.10, bare=0., tips=.5):
    """아래로 늘어진 댓잎: 세로로 긴 잎 띠(가로세로 p 칸, 길이 t 칸)를 가로 눈금에 맞춰 세운다. 눈금이 맞으므로 이웃한 띠의 옆면이 한 네모로 묶여 면의 수가 적다. 띠마다 한 빛깔이고, 밑이 비면 끝을 뾰족하게 깎는다.
    L: 납작한 공 [x y z, 긴 반지름, 짧은 비율, 긴 쪽 각도, 위로 두께, 아래로 두께, 밝기]"""
    r = np.random.default_rng(seed); nx, ny, nz = v.n; A, B = nx // p, nz // p; K = ny // t[0] + 2; len_ = r.integers(t[0], t[1] + 1, (A, B, K)); top = ny + r.integers(0, t[1], (A, B, 1)) - np.cumsum(len_, 2) + len_; bot = top - len_; mid = (top + bot) / 2 + v.lo[1]; X = (np.arange(A) + .5)[:, None, None] * p + v.lo[0] + r.uniform(-.5, .5, (A, B, K)) * p; Z = (np.arange(B) + .5)[None, :, None] * p + v.lo[2] + r.uniform(-.5, .5, (A, B, K)) * p
    best = np.full(X.shape, 9.); tone = np.zeros(X.shape); rough = r.uniform(-edge, edge, X.shape)
    for x, y, z, R, sq, az, hu, hd, up in L:
        m0 = R * 1.5 + 2; i0, i1, j0, j1 = (int(np.clip(q, 0, m)) for q, m in (((x - m0 - v.lo[0]) / p, A), ((x + m0 - v.lo[0]) / p + 1, A), ((z - m0 - v.lo[2]) / p, B), ((z + m0 - v.lo[2]) / p + 1, B))); s = np.s_[i0:i1, j0:j1]
        ca, sa = np.cos(az), np.sin(az); dx, dy, dz = X[s] - x, mid[s] - y, Z[s] - z; a, b = (dx * ca + dz * sa) / R, (dz * ca - dx * sa) / (R * sq); th = np.arctan2(b, a); f = r.random(2) * 6.283
        q = np.hypot(a, b) / (1 + wob * np.sin(th * 3 + f[0]) + wob * .7 * np.sin(th * 5 + f[1])); e = dy / np.where(dy > 0, hu, hd); d = np.hypot(q, e) + rough[s]; m = d < best[s]; best[s] = np.where(m, d, best[s]); tone[s] = np.where(m, base + rise * np.clip((dy + hd) / (hu + hd), 0, 1.1) ** bend - side * dx / R + .10 * dz / R + up, tone[s])
    tone += r.uniform(-mess, mess, X.shape); keep = (best < 1) & (r.random(X.shape) > bare); T = np.full((A, B, ny), -9., np.float32); J = np.arange(ny)
    for k in range(K): m = keep[..., k, None] & (J >= bot[..., k, None]) & (J < top[..., k, None]); T = np.where(m, tone[..., k, None] - .10 * (J < bot[..., k, None] + 2), T)
    T = T.repeat(p, 0).repeat(p, 1); F = np.full((nx, nz, ny), -9., np.float32); F[:A * p, :B * p] = T; on = F > -5; low = on & ~np.concatenate([np.zeros_like(on[..., :1]), on[..., :-1]], 2); w = r.random((nx, nz)); w = w[::p, ::p].repeat(p, 0).repeat(p, 1)[:nx, :nz]; side = np.where(w % .02 < .01, np.arange(nx)[:, None] % p, np.arange(nz)[None] % p); F[low & ((side == 0) ^ (w % .04 < .02))[..., None] & (w < tips)[..., None]] = -9          # 밑이 빈 띠는 끝의 반을 한 칸 걷어 뾰족하게
    F = F.transpose(0, 2, 1); shade(v, F > -5, cols, np.clip(F, 0, .999), grain=.0); return v
def clumps(at, h, r, lo=.42, k=2., big=1., n=10):
    """줄기 하나의 잎: 마디마다 돌아가며 뻗은 가지가 활처럼 휘어 끝이 처진다. 가지마다 안쪽, 가운데, 처진 끝의 세 뭉치. 사이로 줄기가 비친다"""
    L = []; t = r.random() * 6.28
    for i in range(n):
        u = (i + .3) / n; y = h * (lo + (1 - lo) * u ** .92); x, z = at(y); long = (60 * (1 - u) ** .6 * (.55 + .45 * min(1, u / .22)) + 12) * r.uniform(.84, 1.16) * big; t += 2.39996 + r.uniform(-.3, .3); c, s = np.cos(t), np.sin(t); up = -.12 + .26 * u + r.uniform(-.05, .05)
        for d, R, dy, hu, hd, q in ((.30, .34, 8, 8, 12, .03), (.68, .32, 5, 8, 17, .03), (.98, .20, -7, 7, 19, -.05)): L.append(((x + c * long * d) / k, (y + dy) / k, (z + s * long * d) / k, (long * R + 3) / k, .62, t, hu / k, hd * (.6 + .5 * (1 - u)) / k, up + q))
    x, z = at(h); L.append((x / k, (h - 8) / k, z / k, 8 / k, .8, 0, 9 / k, 20 / k, .14)); return L
def crown(k, lo=.58, p=2, q=2):
    """왕대의 우듬지(5cm): 높은 줄기와, 깃털처럼 처진 댓잎. q 칸 하나의 크기(2.5cm 의 몇 배). 멀리서 보는 것은 줄이지 않고 10cm 로 새로 빚는다"""
    G = grove(*GROVE[k]); f = 2 / q; v = Vox((int(-72 * f), int(88 * f), int(-72 * f)), (int(72 * f), int(284 * f), int(72 * f)), 5); r = np.random.default_rng(GROVE[k][0] + 1); L = [u for at, _, h, *_ in G for u in clumps(at, h, r, lo, float(q), n=8)]; plume(v, L, FROND, 7, p=p, t=(6, 13) if q == 2 else (3, 7), mess=.10 if q == 2 else .045, edge=.12 if q == 2 else .08)
    for at, rr, h, s, cols in G: keep = v.on.copy(); c = v.c.copy(); culm(v, at, rr, 1.1, h, s, cols, y0=HIGHCUT - 1, ring=0, k=float(q), raw=False); v.c[keep] = c[keep]
    if q == 2: f = v.far = crown(k, lo, p, 4); f.far = f.half(); f.far.far = dim(k, lo)
    return v
def dim(k, lo):
    """40m 너머 안개 속의 우듬지(20cm): 잎 띠를 두 배로 넓혀 면을 반보다 적게 한다"""
    G = grove(*GROVE[k]); v = Vox((-18, 22, -18), (18, 71, 18), 5); r = np.random.default_rng(GROVE[k][0] + 1); L = [u for at, _, h, *_ in G for u in clumps(at, h, r, lo, 8., n=8)]; plume(v, L, FROND, 7, p=2, t=(2, 4), mess=.03, edge=.06)
    for at, rr, h, s, cols in G: keep = v.on.copy(); c = v.c.copy(); culm(v, at, rr, 1.1, h, s, cols, y0=HIGHCUT - 1, ring=0, k=8., raw=False); v.c[keep] = c[keep]
    v.step = 1; return v
# ---- 여러 쪽으로 휘는 대: 굴길의 휜 대, 집과 다리에 쓰는 통대
def stalk(v, pts, r0, r1=None, seed=1, cols=GREEN, gap=14., ring=True, s0=0., dust=True):
    """점들을 잇는 대 한 줄기. 마디는 길이를 따라 gap 칸마다"""
    r1 = r0 if r1 is None else r1; P = np.array(pts, float); d = np.diff(P, axis=0); long = np.r_[0, np.cumsum(np.linalg.norm(d, axis=1))]; all_ = long[-1]; off = hsh(seed * 7.3) * gap
    for i in range(len(d)):
        a, b = P[i], P[i + 1]; m = max(r0, r1) + 2.2; q = v.part(min(a[0], b[0]) - m, max(a[0], b[0]) + m, min(a[1], b[1]) - m, max(a[1], b[1]) + m, min(a[2], b[2]) - m, max(a[2], b[2]) + m)
        if 0 in q.n: continue
        L2 = max(1e-9, d[i] @ d[i]); t = ((q.X - a[0]) * d[i][0] + (q.Y - a[1]) * d[i][1] + (q.Z - a[2]) * d[i][2]) / L2; lo, hi = (-9 if i else 0), (9 if i < len(d) - 1 else 1); k = np.clip(t, 0, 1); ex, ey, ez = q.X - a[0] - k * d[i][0], q.Y - a[1] - k * d[i][1], q.Z - a[2] - k * d[i][2]; e = np.sqrt(ex * ex + ey * ey + ez * ez); s = long[i] + k * (long[i + 1] - long[i]) + s0; R = r0 + (r1 - r0) * s / max(all_, 1); w = (s + off) % gap; n = np.floor((s + off) / gap); node = w < 1.1; on = (e < R + .55 * node * ring) & (t >= lo) & (t <= hi); on &= ~q.on | (e < R - .4)
        key = (-ex * .42 + ey * .62 + ez * .40) / np.maximum(R, 1); tone = .46 + .28 * key + .16 * (hsh(n, seed * 1.) - .5) + .05 * (q.soft - .5); tone = np.where(node, tone + .24, np.where(gap - w < 1.3, tone - .24, tone)); shade(q, on, cols, tone, grain=.03)
        if dust: shade(q, on & (gap - w < 4.) & (gap - w > 1.2) & (hsh(n, seed * 3.) < .5), BLOOM if cols is GREEN else cols[2:], .5 + .3 * key, grain=.05)
def along(f, n=22): return [f(i / n) for i in range(n + 1)]
def vault(seed, Z=66, many=6, half=70., H=214):
    """대숲 굴길 한 토막(길이 3.3m, 안너비 3.4m, 높이 5m): 길 양쪽의 대가 머리 위에서 엇갈려 휜다"""
    r = np.random.default_rng(seed); out = []
    for side in (-1, 1):
        for i in range(many):
            z = (-1 + (2 * i + 1) / many) * Z + r.uniform(-5, 5); x0 = half + r.uniform(0, 30) * (i % 2) + r.uniform(0, 8); h = H * r.uniform(.92, 1.08) + (x0 - half) * .5; over = r.uniform(8, 44); dz = r.uniform(-14, 14)
            out.append((side, lambda t, x0=x0, h=h, z=z, over=over, dz=dz, side=side: (side * (x0 - (x0 + over) * t ** 2.5), h * (1 - (1 - t) ** 1.55) + 3 * np.sin(t * 3.14), z + dz * t * t), r.uniform(2.3, 3.2), seed * 50 + i + (side > 0) * 20, OLDER if r.random() < .25 else GREEN))
    return out
def arch(k):
    v = Vox((-112, 0, -84), (112, 236, 84), 9)
    for _, f, r0, s, cols in vault(*dict(a=(4,), b=(9,))[k]): stalk(v, along(f), r0, 1.2, s, cols, 15., True)
    return v
def arch_leaf(k):
    """굴길 위를 덮는 잎(5cm). 길 쪽으로는 처진 끝이 들쭉날쭉 내려온다"""
    v = Vox((-64, 46, -46), (64, 134, 46), 5); r = np.random.default_rng(dict(a=4, b=9)[k]); L = []
    for side, f, *_ in vault(*dict(a=(4,), b=(9,))[k]):
        for t in np.linspace(.46, 1.04, 7): x, y, z = f(min(t, 1)); R = r.uniform(26, 40) * (1.1 - .35 * t); q = r.random() * 6.28; L.append(((x + side * 10 + np.sin(q) * 8) / 2, (y + 12 + r.uniform(-5, 7)) / 2, (z + np.cos(q) * 12) / 2, R / 2, .72, q, r.uniform(8, 13) / 2, r.uniform(13, 24) / 2, -.10 + .18 * t))
    return plume(v, L, FROND, 7)
# ---- 당산대: 마을이 생기기 전부터 있었다는 굵은 왕대 세 그루. 금줄을 둘렀다
KING = [(0, -6, 10.5, 640, (.004, .006), (18, -30)), (-30, 16, 8.6, 590, (-.010, .012), (-56, 24)), (28, 20, 7.8, 560, (.014, .010), (60, 30))]
STRAW_ = [0x8a5426, 0xb87632, 0xdb9a45, 0xf2b765, 0xffd28a]
def rope(v, f, n, R, cols=STRAW_):
    """굵은 새끼: f(t) 를 따라 꼬인 결"""
    P = np.array([f(i / n) for i in range(n + 1)]); d = np.diff(P, axis=0); long = np.r_[0, np.cumsum(np.linalg.norm(d, axis=1))]
    for i in range(n):
        a, b = P[i], P[i + 1]; m = R + 1.5; q = v.part(min(a[0], b[0]) - m, max(a[0], b[0]) + m, min(a[1], b[1]) - m, max(a[1], b[1]) + m, min(a[2], b[2]) - m, max(a[2], b[2]) + m); t = np.clip(((q.X - a[0]) * d[i][0] + (q.Y - a[1]) * d[i][1] + (q.Z - a[2]) * d[i][2]) / max(1e-9, d[i] @ d[i]), 0, 1); e = np.sqrt((q.X - a[0] - t * d[i][0]) ** 2 + (q.Y - a[1] - t * d[i][1]) ** 2 + (q.Z - a[2] - t * d[i][2]) ** 2); s = long[i] + t * (long[i + 1] - long[i]); shade(q, e < R, cols, .52 + .38 * np.sin(s * 1.15 + (q.Y - a[1]) * 1.1), grain=.03)
def paper(v, x, y, z, a, n=4, w=3.2):
    """금줄에 끼운 흰 종이(지그재그로 접어 내린다)"""
    p = v.part(x - 9, x + 9, y - n * 6.5, y + 2, z - 9, z + 9); u, o = (p.X - x) * np.cos(a) - (p.Z - z) * np.sin(a), (p.X - x) * np.sin(a) + (p.Z - z) * np.cos(a); k = np.floor((y - p.Y) / 6.2); m = (np.abs(u - (k % 2 * 2 - 1) * 1.9) < w) & (np.abs(o - .4 * k) < .9) & (p.Y < y) & (p.Y > y - n * 6.2); shade(p, m, [0xc4ccc8, 0xe4e8e2, 0xfbfcf6], .5 + .35 * (k % 2))
def oldcane():
    v = Vox((-66, 0, -60), (66, HIGHCUT, 66), 12); X, Y, Z = v.X, v.Y, v.Z; q = np.hypot(X, Z - 8); n = noise(v, 4, 3); m = (q < 52 + n * 2) & (Y < 8 + n * 1.2 - (q / 52) ** 4 * 4); shade(v, m, [0x2e3a26, 0x40522e, 0x566c38, 0x748a46, 0x98a85a], .45 + .18 * n, grain=.2)
    for i in range(13):
        t = i * .4833; R = 50 + 3 * np.sin(i * 2.3); x, z = np.sin(t) * R, 8 + np.cos(t) * R; w = v.part(x - 16, x + 16, 0, 16, z - 16, z + 16); k = w.ell((x, 0, z), (11 + 2 * np.sin(i * 1.7), 11 + 2 * np.sin(i * 3.1), 10), 2.7); w.on |= k; mossy(w, k, 30 + i)
    for i, (x, z, r0, h, (lx, lz), tip) in enumerate(KING): culm(v, bow(x, z, lx, lz, h, tip), r0, r0 * .42, h, 900 + i, GREEN if i else OLDER, ring=HIGHCUT)
    at = [(bow(x, z, lx, lz, h, t), r0) for x, z, r0, h, (lx, lz), t in KING]
    for y, R in ((58, 2.9), (64, 2.1)):          # 세 그루를 함께 두른 금줄
        C = np.array([at[i][0](y) for i in (0, 2, 1)]); M = C.mean(0); rad = lambda a: max((C[i] - M) @ np.array([np.sin(a), np.cos(a)]) + KING[j][2] + 2.2 for i, j in zip(range(3), (0, 2, 1))); rope(v, lambda t: (M[0] + np.sin(t * 6.283) * rad(t * 6.283), y + 1.6 * np.sin(t * 12.57 + 1), M[1] + np.cos(t * 6.283) * rad(t * 6.283)), 40, R)
    for i in range(9): a = i * .698 + .2; C = np.array([at[j][0](58) for j in (0, 2, 1)]); M = C.mean(0); R = max((C[n] - M) @ np.array([np.sin(a), np.cos(a)]) + KING[j][2] + 2.2 for n, j in zip(range(3), (0, 2, 1))) + 3; paper(v, M[0] + np.sin(a) * R, 56, M[1] + np.cos(a) * R, a)
    return v
def oldcane_crown():
    v = Vox((-100, 88, -96), (100, 336, 96), 5); r = np.random.default_rng(6); L = []
    for x, z, r0, h, (lx, lz), tip in KING: L += clumps(bow(x, z, lx, lz, h, tip), h, r, .38, big=1.75, n=13)
    plume(v, L, FROND, 7)
    for i, (x, z, r0, h, (lx, lz), tip) in enumerate(KING): keep = v.on.copy(); c = v.c.copy(); culm(v, bow(x, z, lx, lz, h, tip), r0, r0 * .42, h, 900 + i, GREEN if i else OLDER, y0=HIGHCUT - 1, ring=0, k=2., raw=False); v.c[keep] = c[keep]
    return v
# ---- 바닥의 것들
SHOOT = [0x2e1d1e, 0x49302a, 0x684636, 0x8a6246, 0xae845a, 0xd2ad78]; TIPS = [0x3a5a2c, 0x5a7e38, 0x86a84c, 0xb6cc6c]
def sprout(v, x, z, R, h, seed, lean=(0., 0.), n=9):
    """죽순 하나: 뾰족한 껍질이 좌우로 번갈아 겹친다. 바깥 껍질일수록 아래에 있고, 끝마다 작은 초록 잎이 달린다"""
    q = v.part(x - R - 9, x + R + 9, 0, h + 6, z - R - 9, z + R + 9); y = q.Y; X, Z = q.X - x - lean[0] * y, q.Z - z - lean[1] * y; a = np.arctan2(X, Z); d = np.hypot(X, Z); u = y / h; rr = R * np.interp(u, [0, .10, .28, .55, .80, 1, 1.03], [.84, .97, 1., .74, .42, .07, 0]); which = np.full(y.shape, n); tip = np.zeros(y.shape); mid = np.zeros(y.shape); up = np.zeros(y.shape)
    for i in range(n - 1, -1, -1):          # 안쪽(위) 껍질부터 바깥 껍질로 덮어 간다
        y0 = h * (.90 * (i / n) ** .92 - .06); L = h * (.30 - .10 * i / n); off = np.abs(np.angle(np.exp(1j * (a - seed - i * 2.75)))) / np.pi; e = y0 + L * (1 - .92 * off ** .85) - y; m = (e > 0) & (y > y0 - h * .1); which = np.where(m, i, which); tip = np.where(m, e, tip); mid = np.where(m, off, mid); up = np.where(m, (y - y0) / L, up)
    on = (d < rr + .5 * (tip < 2.4)) & (y < h + .5) & (which < n); light = (-X * .46 + Z * .50) / np.maximum(rr, 1.2); t = .34 + .22 * light + .16 * up + .14 * (hsh(which, seed) - .5) + .10 * (hsh(np.floor(a * 9 / 6.283 * 4), which, 2.) - .5) - .14 * mid; shade(q, on, SHOOT, t, grain=.05); shade(q, on & (tip < 1.3), SHOOT, t + .30, grain=.04); shade(q, on & (tip > 3.2) & (tip < 4.6), SHOOT, t - .14, grain=.04); shade(q, on & (tip < 3.4) & (mid < .17), TIPS, .40 + .16 * tip, grain=.05)
    for i in range(n):          # 껍질 끝의 작은 잎
        y0 = h * (.90 * (i / n) ** .92 - .06) + h * (.30 - .10 * i / n); b = seed + i * 2.75; p = R * np.interp(y0 / h, [0, .10, .28, .55, .80, 1], [.84, .97, 1., .74, .42, .07]); c = np.array([x + lean[0] * y0 + np.sin(b) * p, y0 - 1, z + lean[1] * y0 + np.cos(b) * p]); k = R / 7.; q.put(q.line([c, c + [np.sin(b) * 1.6 * k, 2.6 * k, np.cos(b) * 1.6 * k], c + [np.sin(b) * 3.6 * k, 4. * k, np.cos(b) * 3.6 * k]], .85) & ~q.on, TIPS)
def strew(v, R, seed, cols, many, y=0):
    """밑에 흩어진 마른 댓잎: 한 칸 두께로 납작하게"""
    r = np.random.default_rng(seed)
    for i in range(many): a, d, t, l = r.random() * 6.283, R * r.random() ** .7, r.random() * 3.14, r.uniform(3, 5.4); x, z = np.cos(a) * d, np.sin(a) * d; q = v.part(x - 7, x + 7, y, y + 1, z - 7, z + 7); u, w = (q.X - x) * np.cos(t) + (q.Z - z) * np.sin(t), (q.Z - z) * np.cos(t) - (q.X - x) * np.sin(t); q.put((np.abs(u) < l) & (np.abs(w) < 1.15 * (1 - np.abs(u) / l) + .28) & ~q.on, [cols[int(r.random() * len(cols))]])
    return v
def shoots(k):
    v = Vox((-24, 0, -24), (24, 46, 24), 3)
    for i, (x, z, R, h, l) in enumerate(dict(a=[(0, 0, 7.6, 40, (.05, .03))], b=[(-5, 3, 6.4, 27, (-.08, .05)), (8, -4, 5., 17, (.10, 0))], c=[(1, 1, 6.8, 33, (.0, .06)), (-11, -4, 4.8, 16, (-.1, 0)), (10, 7, 4.2, 12, (.1, .1))])[k]): sprout(v, x, z, R, h, i * 1.7 + ord(k), l)
    return strew(v, 20, ord(k), FALLEN[1:], 26)
FALLEN = [0x6e5d3e, 0x8f7b50, 0xb39d68, 0xd0bc84, 0xe8d9a6]; MOSSY = [0x2b3b26, 0x3c5230, 0x526c3a, 0x6f8a46, 0x93a95a]
def stubs(seed=2, many=6):
    """베어 낸 대의 그루터기: 속이 빈 통이 비스듬히 잘려 있다"""
    v = Vox((-26, 0, -26), (26, 26, 26), seed); r = np.random.default_rng(seed)
    for i in range(many): t = i * 2.39996; d = 0 if not i else 9 + 11 * (i / many) ** .5; x, z = np.sin(t) * d, np.cos(t) * d; R = r.uniform(2.9, 4.); h = r.uniform(5, 20); a = r.random() * 6.28; q = v.part(x - 7, x + 7, 0, 26, z - 7, z + 7); e = np.hypot(q.X - x, q.Z - z); top = h + ((q.X - x) * np.cos(a) + (q.Z - z) * np.sin(a)) * .75; c = OLDER if i % 3 == 1 else GREEN; culm(v, lambda y, x=x, z=z: (x, z), R, R, 25, seed * 9 + i, c, raw=False); q.cut((e < R + 2) & (q.Y > top)); rim = q.on & (e < R + 1) & (q.Y > top - 1.5); shade(q, rim, [0xc4b47a, 0xe2d49a, 0xf6edc4], .5 + 0 * q.Y); q.cut((e < R - 1.1) & (q.Y > top - 5)); shade(q, q.on & (e < R - .9) & (np.abs(q.Y - top + 5.6) < 1.2), [0x2a2a1c], .5 + 0 * q.Y)
    return v
SASA = [0x17352a, 0x1f4a33, 0x2c6239, 0x417c40, 0x62994a, 0x8fb45a, 0xc9cf8e]
def sasa(seed, n=15, high=21.):
    """조릿대: 넓적한 잎이 겹겹이 처지고, 잎 가장자리 한쪽이 누렇게 마른 키 작은 대"""
    def make(k):
        g = Sprig(24, 32, k, seed); r = g.r; m = n if k == 1 else 9
        for i in range(m):
            q = i / m; a = i * 2.39996 + r.random() * .6; c, s = np.cos(a), np.sin(a); h = high * (1.12 - .66 * q) * r.uniform(.85, 1.12); far = 2.5 + 9.5 * q ** .7; L = r.uniform(11., 15.5); top = np.array([c * far * .55, h, s * far * .55]); e = np.array([-s, 0, c])
            for t in np.linspace(0, 1, int(h * 1.6 / k) + 2): g.cell(top * [t ** 1.5, t, t ** 1.5] + [.5, 0, .5], 0x5a6a34)
            tone = r.uniform(-.7, .9) + 2.5 - 1.5 * q; dry = r.random() < .45
            for t in np.arange(0, 1, .5 * k / L):
                w = 3.4 * np.sin(min(1, t * 2.6 + .12) * 1.57) * (1 - t) ** .55; p = top + np.array([c * L * t, 3.4 * t - 8.6 * t * t, s * L * t]); j = np.arange(-w, w + .01, .7 * k) if w > .5 * k else [0.]
                for o in j: g.cell(p + e * o + [.5, -abs(o) * .30, .5], SASA[6 if dry and o > w - .8 and k == 1 and t > .25 else int(np.clip(tone + 1.5 * t - .25 * (o < -.6) + (abs(o) < .5) * .8, 0, 5))])
        return g.v
    return both_sizes(make)
def fern(seed, n=9, high=19.):
    """고사리: 활처럼 휜 잎줄기 양쪽에 잔잎이 빗살처럼"""
    def make(k):
        g = Sprig(30, 28, k, seed); r = g.r; m = n if k == 1 else 7; F = [0x1e3d28, 0x2c5a30, 0x447c3a, 0x659c48, 0x93bd5a, 0xc2da78]
        for i in range(m):
            a = i * 2.39996 + r.random() * .5; c, s = np.cos(a), np.sin(a); far = r.uniform(16, 24) * (1 - .3 * (i < 3)); h = high * r.uniform(.72, 1.05) * (1.2 if i < 3 else 1); at = lambda t: np.array([c * far * t, h * (1.95 * t - 1.35 * t * t), s * far * t]); tone = r.uniform(1.4, 3.0); N = int(38 / k)
            for j, t in enumerate(np.linspace(.02, 1, N)):
                p = at(t) + [.5, 0, .5]; g.cell(p, F[int(np.clip(tone - .8, 0, 5))]); w = 7.6 * np.sin(min(1, (t + .06) * 1.9) * 1.57) * (1 - t) ** .75
                if j % 3 != 2 or k > 1:
                    for o in np.arange(.7, w, .7 * k): [g.cell(p + np.array([-s * o * q + c * o * .45, -.16 * o, c * o * q + s * o * .45]), F[int(np.clip(tone + .4 + o * .28 - .5 * (j % 3 == 1), 0, 5))]) for q in (-1, 1)]
        return g.v
    return both_sizes(make)
VEIL = [0xc07a10, 0xe8a41c, 0xffc838, 0xffe67a]
def veil(seed, L):
    """노랑망태버섯: 까만 갓 밑으로 노란 그물치마가 퍼진다. 도깨비불에 취해 철을 잊고 피어 밤에는 은은히 빛난다"""
    v = Vox((-26, 0, -26), (26, 34, 26), seed)
    for i, (x, z, h) in enumerate(L):
        k = h / 24; q = v.part(x - 13 * k - 2, x + 13 * k + 2, 0, h + 4, z - 13 * k - 2, z + 13 * k + 2); X, Z = q.X - x, q.Z - z; d, a = np.hypot(X, Z), np.arctan2(X, Z); y = q.Y / k; shade(q, (d < 2.1 * k) & (y < 20), [0xcfc8b4, 0xe9e4d2, 0xfbf8ec], .5 + .2 * (-X + Z) / 3, glow=.15); R = np.interp(y, [2, 6, 12, 17, 20], [11.2, 10.2, 7.6, 5., 3.4]) * k * (1 + .05 * np.sin(a * 6 + i)); skirt = (np.abs(d - R) < .95) & (y > 2.4 + 1.1 * np.sin(a * 5 + i)) & (y < 20.4); n = np.round(np.interp(y, [2, 20], [13, 13])); hole = (((a / 6.283 * n + .5 * (np.floor(y / 3.1) % 2)) % 1) < .52) & ((y / 3.1) % 1 > .30) & (y < 18.6); shade(q, skirt & ~hole, VEIL, .30 + .035 * y + .12 * (-X + Z) / 8, glow=.42)
        cap_ = q.ell((x, 20.5 * k, z), (4.6 * k, 5.4 * k, 4.6 * k)) & (y > 19); shade(q, cap_, [0x1c1f16, 0x2e3322, 0x474c30, 0x6a6c44], .35 + .08 * (y - 20) + .25 * (-X + Z) / 5); shade(q, cap_ & (y > 24.2), [0xd8d2b8, 0xf4f0da], .6 + 0 * y)
    return v
# ---- 이끼 낀 바위와 벼랑
SLAB = [0x23292b, 0x2e3637, 0x3c4644, 0x4d5852, 0x616b62, 0x7a8276, 0x979c8c, 0xb4b6a4]
def mossy(v, m, seed, much=.45, cols=SLAB, deep=1.):
    """젖은 잿빛 바위에 이끼가 윗면부터 덮인다"""
    r = np.random.default_rng(seed); a, b = (even(nd.gaussian_filter(r.random(v.n, np.float32), k)) for k in (5., 1.8)); f = nd.gaussian_filter(np.pad(v.on | m, 6).astype(np.float32), 2.2); G = -np.stack(np.gradient(f), -1)[6:-6, 6:-6, 6:-6]; G /= np.linalg.norm(G, axis=-1, keepdims=True) + 1e-6; L = np.array([-.42, .74, .52]); key = G @ (L / np.linalg.norm(L)); t = .42 + .30 * deep * key + .09 * a + .06 * b; crack = np.abs(a - .3 + .25 * b) < .05; shade(v, m, cols, np.where(crack, t - .26, t), grain=.05); w = m & (G[..., 1] + .30 * a + .16 * b > 1.12 - much); shade(v, w, MOSSY, .44 + .16 * b + .24 * key, grain=.18); return G
def rocks(k):
    """이끼 바위: a 사람 허리만 한 것, b 작은 것, c 넓적한 것"""
    from things import rock
    v = dict(a=lambda: rock(1.), b=lambda: rock(.62, True, .9, seed=4), c=lambda: rock(1., False, .66, True, 6))[k](); c = v.c.copy(); lum_ = (c @ np.array([.3, .59, .11], np.float32)); mossy(v, v.on.copy(), 5 + ord(k), .55); w = np.clip(lum_ / max(1, np.median(lum_[v.on])), .62, 1.35)[..., None] ** .55; v.c *= w; return v
def bluff(seed):
    """이끼 낀 벼랑(5cm): 대숲 뒤를 막는 잿빛 바위. 틈마다 이끼와 고사리"""
    W, H, D = 148, 132, 56; r = np.random.default_rng(seed); v = Vox((-W // 2 - 8, 0, -D // 2 - 8), (W // 2 + 16, H + 8, D // 2 + 9), seed); L = []
    for row, (z, n, lo, hi, R) in enumerate(((.42, 5, .08, .26, 13.), (.22, 5, .20, .50, 16.), (0., 4, .44, .74, 19.), (-.28, 4, .78, 1., 22.))):
        for i in range(n): x, q, k, h = (i - (n - 1) / 2) * W / n * 1.02 + (r.random() - .5) * 9 + (row % 2) * 7, z * D + (r.random() - .5) * 6, R * (.84 + r.random() * .36), H * (lo + (hi - lo) * r.random()); L.append((x, q, k, h, -.1 - r.random() * .7, 1.1 + .6 * r.random(), .02 + .06 * r.random(), .03 + .05 * r.random())); row and r.random() < .7 and L.append((x + (r.random() - .5) * k * 1.5, q + k * .6, k * (.5 + .25 * r.random()), h * (.4 + r.random() * .4), -.1 - r.random() * .7, 1.3 + .7 * r.random(), .04, .04))
    on, t, top = boulders(v, L, 1.4, 1.1); t = t + (v.soft - .5) * .10 - np.clip(1 - v.Y / 44, 0, 1) * np.where(top, .18, .10); shade(v, on, SLAB[:7], t * .92, grain=.03); n1, n2 = noise(v, 5, seed + 3), noise(v, 1.8, seed + 4); g = top | (on & ~np.roll(on, -1, 1)); w = on & (top * 1.0 + .34 * n1 + .22 * n2 > .62); shade(v, w, MOSSY, .46 + .16 * n2 + .20 * (t - .5), grain=.16); drip_ = on & ~top & (n1 * .7 + n2 * .5 > 1.25); shade(v, drip_, MOSSY, .28 + .14 * n2, grain=.16); return v
def thicket(seed, f=1, W=148, D=44, LOW=158, TOP=190):
    """뒤를 막는 대밭 한 폭(5cm 칸, 너비 7.4m, 키 9m): 곧은 네모 줄기 세 줄과 그 뒤의 어둠, 위에서 늘어진 잎 장막 다섯 겹.
    면은 크게 두고 마디와 잎은 칸마다 칠해 그리므로, 면이 아주 적으면서 가까이서도 대밭으로 보인다. f=2 는 멀리서 쓰는 10cm 칸"""
    w, d, low, top = W // f, D // f, LOW // f, TOP // f; v = Vox((-w // 2 - 1, 0, -d // 2 - 1), (w // 2 + 1, top + 2, d // 2 + 2), seed); r = np.random.default_rng(seed); nx, ny, nz = v.n; x0, z0 = v.lo[0], v.lo[2]; y = np.arange(ny)
    def line(wide, base, gap, i): t = np.zeros((wide, ny)); n = np.floor((y + gap * hsh(i * 1., seed * 3.)) / gap); u = (y + gap * hsh(i * 1., seed * 3.)) % gap; t += base + .13 * (hsh(n, i * 1.) - .5) + np.where(u < 1, .22, np.where(u >= gap - 1, -.13, 0.)); t += (np.linspace(.09, -.12, wide) if wide > 1 else np.zeros(1))[:, None]; return t
    def paint(x, wide, z, deep, t, cols, h):          # 줄기 하나: 조금씩 기울어 몇 도막마다 한 칸 옮겨 선다
        slant = r.normal() * .013; off = np.round(slant * (y - h / 2)).astype(int)
        for o in np.unique(off):
            a = x + o; k = (off == o) & (y < h)
            if not k.any() or a < 0 or a >= nx: continue
            q = np.zeros(v.n, bool); q[max(0, a):a + wide, k.nonzero()[0].min():k.nonzero()[0].max() + 1, z:z + deep] = True; T = np.zeros(v.n, np.float32); m = min(wide, nx - a); T[a:a + m] = t[:m, :, None]; shade(v, q, cols, np.clip(T - .07 * (v.Z < z0 + z + deep - 1), 0, .99))
    hole = np.full((nx, ny), .10); x = 0          # 속의 어둠: 뒤판에 먼 줄기를 그려 둔다
    while x < nx: g = r.integers(0, 3); wide = int(r.integers(1, 3)) if f == 1 else 1; x += g; m = min(wide, nx - x); m > 0 and hole.__setitem__(np.s_[x:x + m], line(wide, r.uniform(.20, .42), r.integers(7, 11) / f + 1, x + 500)[:m]); x += wide
    q = np.zeros(v.n, bool); mid = int(.40 * nz); q[6 // f:-6 // f, :low, mid:mid + 2 // f + (f == 2)] = True; T = np.broadcast_to((hole + .05 * y / low)[:, :, None], v.n); shade(v, q, [0x14261f, 0x1c3427, 0x264832, 0x335c3b, 0x447544], np.clip(T, 0, .99).astype(np.float32))
    for row, (z, many, t) in enumerate(((.54, 16, .19), (.68, 14, .31), (.84, 12, .42), (.24, 13, .22), (.08, 12, .36))):
        for i in range(many): wide = (3 if r.random() < .5 and row % 3 else 2) if f == 1 else (2 if r.random() < .3 * (row % 3) else 1); x = int((i + .5 + r.uniform(-.38, .38)) / many * (nx - 6)) + 2; paint(x, wide, int(z * nz) + int(r.integers(-3 // f, 4 // f)), wide, line(wide, t + r.uniform(-.06, .08), r.integers(7, 10) / f + 1, row * 50 + i), OLDER if r.random() < .2 else GREEN, int(low * (1, .96, .90, 1, .88)[row]))
    p = 2; A = nx // p; lump = lambda s: (lambda a: (a - a.mean()) / (a.std() + 1e-6))(nd.gaussian_filter1d(r.random(A), s, mode='wrap'))          # 잎 장막: 뒤에서 앞으로. 뒤의 것이 더 높고 더 처져, 앞 장막의 위아래로 비친다
    for k in range(5):
        u = k / 4; zz = int((.12 + .20 * k) * nz); bot = (84 + 34 * u + 9 * lump(5) + 5 * lump(1.2) + r.uniform(-5, 5, A)) / f; up = (188 - 34 * u ** 1.4 + 6 * lump(6) + 4 * lump(1.4)) / f; bot, up = np.round(bot / 2).astype(int) * 2, np.minimum(np.round(up / 2).astype(int) * 2, ny - 1); big = lump(4); T = np.full((A, ny), -9., np.float32)
        for a in range(A):
            b = up[a]
            while b > bot[a]: n = int(r.integers(6, 14) // f); c = max(bot[a], b - n); h = (b + c) / 2; T[a, c:b] = .06 + .11 * u + .44 * np.clip((h - bot[a]) / max(1, up[a] - bot[a]), 0, 1) ** 1.2 + .055 * big[a] + r.uniform(-.10, .11); T[a, c:min(c + 2 // f + 1, b)] -= .07; b = c
        T = T.repeat(p, 0)[:nx]; q = np.zeros(v.n, bool); q[:T.shape[0], :, 1:zz + 2] = (T > -5)[:, :, None]; full = np.zeros(v.n, np.float32); full[:T.shape[0]] = T[:, :, None]; old = v.on & (v.Z < z0 + zz - 1); shade(v, q & ~(old & (v.Y > 96 / f) & (k > 0)), FROND, np.clip(full, 0, .99))
    if f == 1: v.far = thicket(seed, 2)
    return v
def bamboo_hill(seed):
    """멀리 대숲으로 덮인 언덕(1m)"""
    v = Vox((-60, 0, -10), (60, 40, 10), seed); x = v.X; h = 17 + 8 * np.sin(x * .06 + seed) + 5 * np.sin(x * .15 + seed * 2) + 2.2 * np.sin(x * .47 + seed); h *= np.clip(1.25 - (np.abs(x) / 60) ** 2, 0, 1); col = hsh(np.floor(x), np.floor(v.Z)); m = v.Y < h - np.abs(v.Z) * 1.1 + 2.2 * (col - .5); shade(v, m, [0x1f4440, 0x28564a, 0x356a52, 0x47805a, 0x659a64], .20 + .55 * v.Y / 32 + .30 * (col - .5) + .12 * (v.soft - .5)); return v
plain = dict(cane_a=lambda: cane('a'), cane_b=lambda: cane('b'), cane_c=lambda: cane('c'), cane_d=lambda: cane('d'), arch_a=lambda: arch('a'), arch_b=lambda: arch('b'), oldcane=oldcane, **{f'shoot_{k}': (lambda k=k: shoots(k)) for k in 'abc'}, stubs_a=lambda: stubs(2), stubs_b=lambda: stubs(7, 4), sasa_a=lambda: sasa(3), sasa_b=lambda: sasa(8, 12, 17.), sasa_c=lambda: sasa(15, 18, 25.), fern_a=lambda: fern(4), fern_b=lambda: fern(11, 7, 12.), veil_a=lambda: veil(3, [(-3, 2, 30), (11, -6, 20), (-13, -9, 16)]), veil_b=lambda: veil(5, [(2, 0, 23), (-11, 7, 15)]),
    **{f'rock_{b}': (lambda a=a: rocks(a)) for a, b in zip('abc', 'def')})
def damp(make, ramp, *a):
    """고갯마을의 가을 풀을 이 마을의 젖은 빛깔로(멀리서 보는 것까지). ramp: 어두운 데서 밝은 데로"""
    import things; v = getattr(things, make)(*a); far = getattr(v, 'far', None); tinge(v, ramp); far is not None and tinge(far, ramp); return v
WET = [0x24402a, 0x35572f, 0x4b7038, 0x668a42, 0x86a550, 0xabc266]; RUSH = [0x24402a, 0x3a5c32, 0x5c7c40, 0x93a062, 0xc9c295, 0xe9e4cc]; GRIT = [0x2b3233, 0x414a48, 0x5c655e, 0x7c8376, 0xa0a392]
def tinge(v, ramp):
    v.finish(); m = v.on; L = (v.c @ np.array([.3, .59, .11], np.float32)); lo, hi = np.percentile(L[m], [3, 97]); t = np.clip((L - lo) / (hi - lo + 1e-6), 0, .999); G = np.array([rgb(c) for c in ramp], np.float32); q = t * (len(G) - 1); i = np.floor(q).astype(int); f = (q - i)[..., None]; C = G[i] * (1 - f) + G[np.minimum(i + 1, len(G) - 1)] * f; v.c[m] = C[m] * (255. if C.max() <= 1.5 else 1.); return v
plain.update(mgrass_a=lambda: damp('tuft', WET, 3), mgrass_b=lambda: damp('tuft', WET, 8, .8, 12), mgrass_c=lambda: damp('tuft', WET, 21, .3, 15), rush_a=lambda: damp('reed', RUSH, 5), rush_b=lambda: damp('reed', RUSH, 9, 5, .3), rush_c=lambda: damp('reed', RUSH, 14, 7), gpebbles=lambda: damp('pebbles', GRIT))
ALL = dict(**{n: (f, .025) for n, f in plain.items()}, **{f'crown_{k}': (lambda k=k: crown(k, *(.42,) if k == 'd' else ()), .05) for k in 'abcd'}, arch_leaf_a=(lambda: arch_leaf('a'), .05), arch_leaf_b=(lambda: arch_leaf('b'), .05), oldcane_crown=(oldcane_crown, .05), cliff_c=(lambda: bluff(3), .05), cliff_d=(lambda: bluff(8), .05), thicket_a=(lambda: thicket(3), .05), thicket_b=(lambda: thicket(8), .05), hill_c=(lambda: bamboo_hill(1), 1.), hill_d=(lambda: bamboo_hill(4), 1.))
HIGH = {'crown_a', 'crown_b', 'crown_c', 'crown_d', 'arch_leaf_a', 'arch_leaf_b', 'oldcane_crown'}; TINT = {}
FAR = dict(**{k: 3 for k in ('crown_a', 'crown_b', 'crown_c', 'crown_d')}, **{k: 2 for k in ('cane_a', 'cane_b', 'cane_c', 'cane_d', 'arch_a', 'arch_b', 'arch_leaf_a', 'arch_leaf_b', 'oldcane', 'oldcane_crown', 'rock_d', 'rock_e', 'rock_f', 'cliff_c', 'cliff_d')}, **{k: 1 for k in ('thicket_a', 'thicket_b', 'shoot_a', 'shoot_b', 'shoot_c', 'stubs_a', 'stubs_b', 'sasa_a', 'sasa_b', 'sasa_c', 'fern_a', 'fern_b', 'veil_a', 'veil_b', 'mgrass_a', 'mgrass_b', 'mgrass_c', 'rush_a', 'rush_b', 'rush_c', 'gpebbles')})
EASE = dict(crown_a=2, crown_b=2, crown_c=2, crown_d=2, arch_leaf_a=2, arch_leaf_b=2, oldcane_crown=2, shoot_a=1, shoot_b=1, shoot_c=1, veil_a=1, veil_b=1, rock_d=2, rock_e=2, rock_f=2, cliff_c=2, cliff_d=2, thicket_a=2, thicket_b=2, oldcane=1)
SHADY = dict(**{k: .6 for k in ('crown_a', 'crown_b', 'crown_c', 'crown_d', 'arch_leaf_a', 'arch_leaf_b', 'oldcane_crown', 'thicket_a', 'thicket_b')}, **{k: .5 for k in ('sasa_a', 'sasa_b', 'sasa_c', 'fern_a', 'fern_b', 'mgrass_a', 'mgrass_b', 'mgrass_c')}, cliff_c=.4, cliff_d=.4)
