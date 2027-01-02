"""2장의 둘째 사냥터 "깊은 대숲": 자리를 정하고(미터, x 동쪽, z 남쪽) 땅을 구워 묶음에 담는다. python build.py --deep 이 부른다.
남쪽 어귀로 들어온다. 서쪽은 무덤을 지키던 군사들의 옛 진터, 동쪽은 대 두 그루가 선 못과 버려진 사당, 서북쪽은 이름 없는 무덤들이 엎드린 골이다.
가운데의 홍살문을 지나면 박석을 깐 길 양쪽에 돌짐승과 돌사람이 서 있고, 그 끝의 금줄이 끊긴 자리 너머가 대나무 장군이 지키는 무덤 마당이다.
열린 땅(ROOM, ROAD)만 정하면 나머지는 모두 대숲이 메운다(bamboo.py 와 같다)."""
import numpy as np
import ground as paint
from plan import axis, melt, smooth, rad
from vox import nd
BASE = 2.; C, UP = .1, .05; BOUND = X0, X1, Z0, Z1 = -50., 50., -72., 58.; NX, NZ = round((X1 - X0) / C), round((Z1 - Z0) / C)
START = dict(x=-6.0, z=45.4, dist=10.5, pitch=.20, fov=50); CENTER, RADIUS = (0., -6.), (42., 59.5)
s3 = lambda v, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)); edge = lambda x, z: (np.abs((x - CENTER[0]) / RADIUS[0]) ** 3 + np.abs((z - CENTER[1]) / RADIUS[1]) ** 3) ** (1 / 3)
# ---- 길: 이름 → (너비, 지나는 자리)
ROAD = {k: (w, [tuple(map(float, q)) for q in smooth(p, 4)]) for k, (w, p) in dict(
    main=(2.4, [(-6.4, 66), (-6.2, 54), (-6.0, 46), (-5.4, 38), (-4.4, 30), (-4.6, 22), (-3.6, 14.4), (-1.4, 7.4), (0, 1.6)]),
    god=(3.3, [(0, 2.4), (0, -6), (0, -14), (0, -23)]),
    camp=(2.0, [(-4.8, 30.6), (-10.6, 29.4), (-16.4, 25.6), (-22.0, 20.0), (-25.0, 12.6), (-25.4, 4.4), (-25.2, -4.0), (-23.6, -11.0), (-17.4, -15.6), (-9.0, -15.2), (-1.0, -13.6)]),
    pool=(1.8, [(-4.6, 27.6), (2.6, 29.4), (9.4, 31.4), (15.0, 35.4), (22.6, 37.0)]),
    shore=(1.8, [(13.6, 34.0), (14.4, 27.6), (16.2, 21.2), (20.4, 17.6), (23.4, 12.0), (24.0, 5.0)]),
    shrine=(1.8, [(23.0, 1.6), (18.6, -5.4), (12.6, -9.8), (6.6, -11.4), (1.0, -12.0)]),
    cross=(1.7, [(-4.0, 13.6), (3.6, 14.0), (10.4, 11.4), (16.0, 6.6), (22.0, 3.4)]),
    west=(1.7, [(-4.2, 14.4), (-11.4, 13.6), (-18.0, 13.6), (-23.8, 14.6)])).items()}
# ---- 열린 땅: [x z 너비 깊이], 그리고 그 안에 남은 대숲
ROOM = dict(gate=(-5.8, 44.0, 6.6, 5.4), fork=(-3.0, 28.8, 6.2, 5.2), camp=(-24.4, 17.4, 12.4, 9.8), mid=(-2.6, 12.4, 8.4, 5.6), pool=(23.6, 27.4, 11.0, 10.4), shrine=(24.6, .4, 9.8, 8.6), graves=(-24.0, -10.4, 9.6, 8.4), god=(0, -10.4, 7.0, 13.0), arrow=(0, 1.0, 5.4, 4.6))
COURT = dict(x=0., z=-34.6, r=12.6, y=1.55); TOMB = (0., -53.0); GROVE = [(-13.6, 20.6, 2.2, 3.4), (8.6, 21.8, 2.6, 4.0), (-13.4, 1.2, 4.0, 6.6), (11.4, .8, 2.2, 3.2), (-31.0, 3.6, 2.6, 3.2), (-16.0, -9.4, 1.8, 2.4)]
POND = dict(x=24.4, z=27.6, rx=6.9, rz=5.7, y=-.74); ISLE = (25.6, 27.4, 2.15)
_seen = {}
def along(X, Z, pts, vals=None, reach=9.):
    """꺾은줄까지의 거리와, 가장 가까운 자리의 값"""
    big = np.shape(X) == (NX, NZ); key = (id(pts), id(vals), np.shape(X))
    if big and key in _seen: return _seen[key]
    best = np.full(np.shape(X), 99.); val = np.zeros(np.shape(X)); val[:] = vals[0] if vals else 0
    for i, ((ax, az), (bx, bz)) in enumerate(zip(pts, pts[1:])):
        q = np.s_[max(0, int((min(ax, bx) - reach - X0) / C)):max(0, int((max(ax, bx) + reach - X0) / C)), max(0, int((min(az, bz) - reach - Z0) / C)):max(0, int((max(az, bz) + reach - Z0) / C))] if big else np.s_[...]
        x, z = X[q], Z[q]; dx, dz = bx - ax, bz - az; k = np.clip(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz + 1e-9), 0, 1); d = np.hypot(x - ax - k * dx, z - az - k * dz); m = d < best[q]; best[q] = np.where(m, d, best[q])
        if vals is not None: val[q] = np.where(m, vals[i] + (vals[i + 1] - vals[i]) * k, val[q])
    if big: _seen[key] = best, val
    return best, val
oval = lambda X, Z, q: (np.hypot((X - q[0]) / q[2], (Z - q[1]) / q[3]) - 1) * min(q[2], q[3])
def roads(X, Z): return np.minimum.reduce([along(X, Z, p)[0] - w / 2 for w, p in ROAD.values()])
def room(X, Z):
    """열린 땅까지의 거리(안쪽은 음수). 길은 양옆으로 한 걸음 반을 더 열어 둔다"""
    d = np.full(np.shape(X), 99.)
    for w, p in ROAD.values(): d = np.minimum(d, along(X, Z, p)[0] - w / 2 - 1.35)
    for q in ROOM.values(): d = melt(d, oval(X, Z, q), 1.6)
    for q in GROVE: d = np.maximum(d, -oval(X, Z, q))
    return np.minimum(np.minimum(d, np.hypot(X - COURT['x'], Z - COURT['z']) - COURT['r']), np.hypot(X - TOMB[0], Z - TOMB[1]) - 10.6)
# ---- 땅의 높낮이: 어귀와 못이 낮고, 북쪽의 무덤으로 갈수록 높아진다
LEVEL = np.array([(-6, 45, .05), (-4, 29, .15), (-24, 18, .75), (-2, 12, .45), (24, 27, -.42), (24, 38, -.25), (25, 1, 1.05), (-24, -10, 1.15), (0, 0, .70), (0, -12, 1.10), (0, -24, 1.50), (0, -35, 1.55), (0, -53, 1.75), (-40, 30, .9), (42, 20, .7), (42, 0, 1.9), (-42, -8, 2.1), (20, -30, 2.6), (-20, -32, 2.7), (0, -68, 3.6), (14, 50, -.5), (-20, 48, .6)])
def hill(X, Z):
    a = b = 1e-12
    for x, z, y in LEVEL: w = np.exp(-((X - x) ** 2 + (Z - z) ** 2) / 120.) + 1e-7 / (1 + (X - x) ** 2 + (Z - z) ** 2); a = a + w * y; b = b + w
    return a / b
# ---- 개울: 동쪽에서 흘러들어 못에 고였다가 남쪽으로 빠진다
STREAM = [(56, 8.6), (47, 12.4), (40.6, 16.4), (35.4, 20.6), (30.6, 24.2), (24.4, 27.6), (26.8, 32.6), (29.6, 37.2), (31.4, 43.4), (32.4, 50), (33, 62)]; WET = 1.1; STEPS = [9.5, 17.5, 25.0, 50.5]
def brook():
    """개울의 물 높이: 못에서는 잔잔하고, 그 앞뒤로 여울진 턱에서 떨어진다. [x z y] 와 떨어지는 자리 [x z 위 아래 흐르는 쪽]"""
    p = np.array(smooth(STREAM, 6), float); q = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; a = np.arange(0, q[-1], .3); x, z = np.interp(a, q, p[:, 0]), np.interp(a, q, p[:, 1]); pond = np.hypot((x - POND['x']) / POND['rx'], (z - POND['z']) / POND['rz']) < 1; i0, i1 = np.where(pond)[0][[0, -1]]; low = np.minimum.accumulate(hill(x, z) - .60); y = np.zeros(len(a)); cut = sorted([0, *STEPS, a[i0] - .6, a[i1] + .6, q[-1] + 1])
    for u, w in zip(cut, cut[1:]): k = (a >= u) & (a < w); y[k] = low[k][-1] + (w - a[k]) * .010
    y[:i0] = np.maximum(y[:i0], POND['y'] + .03); y[i0:i1 + 1] = POND['y']; y[i1 + 1:] = np.minimum(y[i1 + 1:], POND['y'] - .03); falls = []
    for d in STEPS:
        i = int(np.searchsorted(a, d)); dx, dz = x[i + 1] - x[i - 1], z[i + 1] - z[i - 1]; n = np.hypot(dx, dz)
        if y[i - 1] - y[i] > .10: falls.append([round(float(v), 3) for v in (x[i], z[i], y[i - 1], y[i], dx / n, dz / n)])
    return [(float(u), float(v), float(w)) for u, v, w in zip(x, z, y)], falls
FLOW, FALLS = brook(); RIVER = [p[:2] for p in FLOW]; DEEP = [p[2] for p in FLOW]
BRIDGE = dict(gcross=dict(x=20.9, z=27.4, long=5.0, wide=1.5, turn=90, y=POND['y'] + .15, rise=0.)); FREE = dict(gcross=.62)          # 못 서쪽에서 섬으로 건너는 징검돌
def water(X, Z):
    """[물가까지의 거리(물속은 음수), 물 높이]. 못 가운데의 섬은 물 밖이다"""
    d, y = along(X, Z, RIVER, DEEP, 7.); p = (np.hypot((X - POND['x']) / POND['rx'], (Z - POND['z']) / POND['rz']) - 1) * POND['rz']; d = d - WET; y = np.where(p < np.maximum(d, .0) + .6, POND['y'], y); d = np.minimum(d, p); return np.maximum(d, ISLE[2] - np.hypot(X - ISLE[0], Z - ISLE[1])), y
S, BOX, ROUND, LAMP, WARM = {}, [], [], [], []
_grid = {}
def quick(f):
    """물건을 놓을 때 수만 번 묻는 거리: 25cm 칸에 미리 재어 두고 꺼내 쓴다"""
    if f not in _grid: x, z = X0 + np.arange(round((X1 - X0) * 4)) / 4, Z0 + np.arange(round((Z1 - Z0) * 4)) / 4; a = f(*np.meshgrid(x, z, indexing='ij')); _grid[f] = a[0] if isinstance(a, tuple) else a
    a = _grid[f]; n, m = a.shape; return lambda x, z: float(a[min(max(int(round((x - X0) * 4)), 0), n - 1), min(max(int(round((z - Z0) * 4)), 0), m - 1)])
def put(n, x, z, a=0., s=1., y=None): S.setdefault(n, []).append([round(float(x), 3), round(float(z), 3), round(float(rad(a)), 3), round(float(s), 3)] + ([] if y is None else [round(BASE + float(y), 3)]))
def solid(x, z, r): ROUND.append([round(float(x), 2), round(float(z), 2), round(float(r), 2)])
def block(x, z, w, d, face=0.): BOX.append([round(float(x), 3), round(float(z), 3), round(w / 2, 3), round(d / 2, 3), face])
def way(X, Z, wob=0.):
    """박석까지의 거리(안쪽은 음수): 홍살문에서 무덤까지의 길과, 마당 한가운데의 네모난 바닥, 상석 앞"""
    c = COURT; d = np.where(Z < -22., 9., np.abs(X) - 1.62); d = np.maximum(d, Z - 1.9); d = np.minimum(d, np.maximum(np.abs(X) - 1.62, np.maximum(-22.2 - Z, Z - 1.9))); yard = np.hypot(np.abs(X - c['x']), np.abs(Z - c['z'])) - 7.4; d = np.minimum(np.minimum(d, yard), np.maximum(np.abs(X) - 1.62, np.maximum(-45.6 - Z, Z + 21.)))
    return d + .22 * wob          # 가장자리의 돌은 들쭉날쭉 빠졌다
def trodden(X, Z): return np.minimum.reduce([along(X, Z, p)[0] - w / 2 for k, (w, p) in ROAD.items() if k != 'god'])
# ---- 이름 없는 작은 무덤들: [x z 반지름 높이]
GRAVES = [(-29.6, -14.6, 2.0, 1.25), (-24.2, -16.4, 1.7, 1.05), (-30.6, -8.2, 1.8, 1.15), (-18.4, -5.4, 1.5, .9), (-27.6, -2.4, 1.6, 1.0)]
MOUND = [(-33.0, 24.0, 3.4, 3, .5), (-15.4, 9.6, 2.6, 2.4, .4), (33.6, 6.0, 3, 3, .6), (33.4, -6.4, 3, 3, .6), (-12.4, 46.8, 3, 2.6, .5), (1.6, 41.0, 2.6, 2.6, .4), (34.0, 34.4, 3, 3, .5)]
def height(X, Z, noise=0.):
    base = hill(X, Z); h = base; c = COURT
    for x, z, a, b, k in MOUND: h = h + k * np.exp(-((X - x) / a) ** 2 - ((Z - z) / b) ** 2)
    q = room(X, Z); h = h + 1.7 * s3(q, .2, 6.5) + np.clip(q - 6.5, 0, 22) * .15; near = roads(X, Z); k = s3(near, .25, 2.1); h = base + (h + noise - base) * k
    for x, z, r, t in GRAVES: d = np.hypot(X - x, Z - z) / r; h = np.where(d < 1, np.maximum(h, hill(x, z) + t * np.sqrt(np.clip(1 - d ** 2.3, 0, 1)) + .05), h)
    r = np.hypot(X - c['x'], Z - c['z']); gap = (1 - s3(np.abs(X - c['x']), 2.0, 3.2)) * (Z > c['z']); back = np.where(Z < c['z'] - 6, 1 - s3(np.abs(X - c['x']), 8.4, 10.4), 0.); k = 1 - s3(r, c['r'] - .3, c['r'] + 3.4); flat = c['y'] + noise * .04 + (1 - np.maximum(gap, back)) * 1.15 * s3(r, c['r'], c['r'] + 1.3); h = h * (1 - k) + flat * k
    t = np.hypot(X - TOMB[0], Z - TOMB[1]); k = 1 - s3(t, 9.0, 11.6); h = h * (1 - k) + (1.6 + noise * .1) * k; h = np.where(t < 4.42, 2.2 + 2.55 * np.sqrt(np.clip(1 - (t / 4.7) ** 2.2, 0, 1)) + noise * .3, h)          # 봉분
    d, y = water(X, Z); bank = y + .02 + np.clip(d, 0, 9) * 1.3; bed = y - .46 * np.clip(-d / .7, .25, 1); h = np.where(d < 0, np.minimum(h, bed), np.minimum(h, np.maximum(bank, y + .07))); e = np.hypot(X - ISLE[0], Z - ISLE[1]); return np.where(e < ISLE[2], np.maximum(POND['y'] + .10 + .34 * np.sqrt(np.clip(1 - (e / ISLE[2]) ** 2, 0, 1)), np.where(d < 0, bed, POND['y'] + .07)), h)
def deck(X, Z):
    h = np.full(np.shape(X), -99.)
    for b in BRIDGE.values(): d, t = axis(b['turn']); u = (X - b['x']) * d[0] + (Z - b['z']) * d[1]; v = (X - b['x']) * t[0] + (Z - b['z']) * t[1]; k = np.clip(np.abs(u) / (b['long'] / 2), 0, 1); h = np.where((np.abs(u) < b['long'] / 2 + .05) & (np.abs(v) < b['wide'] / 2), np.maximum(h, b['y'] + b['rise'] * (1 - k ** 2)), h)
    return h
CANES = ('cane_a', 'cane_b', 'cane_c', 'cane_d', 'thicket_a', 'thicket_b')
def ground():
    r = np.random.default_rng(28); x = X0 + (np.arange(NX) + .5) * C; z = Z0 + (np.arange(NZ) + .5) * C; X, Z = np.meshgrid(x, z, indexing='ij'); g = lambda s: (lambda a: (a - a.mean()) / a.std())(nd.gaussian_filter(r.random((NX, NZ)), s / C)); n1, n2, n4 = g(2.1), g(.8), g(4.8); n0 = g(.28); d = way(X, Z, n0); foot = trodden(X, Z); w, _ = water(X, Z); e = edge(X, Z); q = room(X, Z); cr = np.hypot(X - COURT['x'], Z - COURT['z']); tr = np.hypot(X - TOMB[0], Z - TOMB[1])
    h = height(X, Z, (n1 * .035 + n4 * .09) * np.clip(w / 1.5, 0, 1))
    for a, c, p, o, f in BOX:                       # 큰 물건 밑은 판판하게
        fr, t = axis(f); u, v = (X - a) * t[0] + (Z - c) * t[1], (X - a) * fr[0] + (Z - c) * fr[1]; m = (np.abs(u) < p + .2) & (np.abs(v) < o + .2) & (w > .1)
        if m.any() and p * o > .8 and np.hypot(a - TOMB[0], c - TOMB[1]) > 7: h[m] = np.median(h[m])
    h = np.round(h / UP) * UP          # 걷는 데는 10cm 칸, 대숲 속은 20cm 칸에 10cm 턱, 더 깊은 데는 40cm 칸에 20cm 턱
    for n, step, out in ((2, .10, .5), (4, .20, 3.2)): many = lambda a, n=n: a.reshape(NX // n, n, NZ // n, n).mean((1, 3)).repeat(n, 0).repeat(n, 1); h = np.where((many(q) > out) & (many(np.minimum(d, foot)) > .5) & (many(w) > (.6 if n == 2 else 1.4)), np.round(many(h) / step) * step, h)
    cane = np.full(X.shape, 9.)
    for k in CANES:
        for a in S.get(k, ()): i0, i1, j0, j1 = [int(np.clip(v, 0, m)) for v, m in (((a[0] - 5.5 - X0) / C, NX), ((a[0] + 5.5 - X0) / C, NX), ((a[1] - 5.5 - Z0) / C, NZ), ((a[1] + 5.5 - Z0) / C, NZ))]; o = np.s_[i0:i1, j0:j1]; cane[o] = np.minimum(cane[o], np.hypot(X[o] - a[0], Z[o] - a[1]) / (1.6 if 'thick' in k else 1.))
    # 낙엽 값: 대 밑은 댓잎, 무덤과 못가와 사당 둘레는 이끼(-1.2 아래), 밟힌 길은 맨흙
    grave = np.minimum.reduce([np.hypot(X - a, Z - b) / c for a, b, c, _ in GRAVES]); dry = 1.9 * np.clip(1.25 - cane / 3.4, 0, 1.1) + n4 * .30 + n1 * .30 + n2 * .22 - .36 + np.clip(q, 0, 3) * .5; green = np.maximum.reduce([np.clip(1 - w / 3.2, 0, 1) * 1.6, 1.9 * np.clip(1.5 - tr / 10.5, 0, 1), 1.25 * np.exp(-((cr - 11.) / 2.4) ** 2), 1.7 * np.clip(1.7 - grave, 0, 1), 1.0 * np.exp(-((X - 27) / 6) ** 2 - ((Z - 2) / 6) ** 2), 1.15 * np.exp(-((np.abs(X) - 3.6) / 1.5) ** 2) * (Z > -24) * (Z < 3), .62 * s3(q, .3, 2.4)]) + n1 * .34 + n4 * .30 + n2 * .16
    leaf = np.where(green > .62, np.minimum(dry, -.9 - 1.9 * (green - .62)), dry); bare_ = np.clip(1 - (foot + .24 * n2) / .55, 0, 1); leaf = leaf * (1 - bare_) + (-.52 + .16 * n2) * bare_; leaf = np.clip(leaf, -2, 2); camp = np.clip(1.15 - np.hypot((X + 24.4) / 11, (Z - 17.4) / 8.4) + n2 * .10, 0, 1); leaf = np.where((leaf > 0) & (camp > .2), leaf * (1 - .8 * s3(camp, .2, .6)), leaf)          # 진터의 마당은 댓잎이 성기다
    s = 1 + n1 * .045 + n4 * .06; s = np.where(w < .25, .58 + .42 * np.clip(w / .25, 0, 1), s); s = s * (1 - .17 * np.clip(1 - cane / 2.2, 0, 1)) * (1 - .07 * np.clip(q, 0, 2)) * (1 - .12 * bare_)
    for p, o, k in ROUND: s = np.minimum(s, 1 - np.clip(1 - (np.hypot(X - p, Z - o) - k) / .5, 0, 1) ** 1.4 * .4)
    a = along(X, Z, ROAD['main'][1])[0]; rut = np.zeros(X.shape)
    over = deck(X, Z); walk = np.maximum(h, over); stop = (e > 1) | (q > 2.4); wet = w < .12
    for k, b in BRIDGE.items(): f, t = axis(b['turn']); u, v = (X - b['x']) * f[0] + (Z - b['z']) * f[1], (X - b['x']) * t[0] + (Z - b['z']) * t[1]; on = np.abs(u) < b['long'] / 2 + .5; wet &= ~(on & (np.abs(v) < FREE[k])); stop |= on & (np.abs(np.abs(v) - FREE[k] - .10) < .10) & (np.abs(u) < b['long'] / 2 - .1)
    for ax in (0, 1): stop |= np.abs(np.roll(walk, -1, ax) - np.roll(walk, 1, ax)) > .36
    stop |= wet | (cr > COURT['r'] + .35) & (cr < COURT['r'] + 1.7) & ~((Z > COURT['z']) & (np.abs(X) < 2.9)) | (tr < 7.6) | (Z < -46.4) | (grave < 1.06)
    for a, c, p, o, f in BOX: fr, t = axis(f); stop |= (np.abs((X - a) * t[0] + (Z - c) * t[1]) < p) & (np.abs((X - a) * fr[0] + (Z - c) * fr[1]) < o)
    for a, c, k in ROUND: stop |= np.hypot(X - a, Z - c) < k
    wall = (nd.distance_transform_edt(~stop) - nd.distance_transform_edt(stop)) * C; wall -= np.sign(wall) * C / 2
    return X, Z, h, walk, np.stack([128 + d * 80, 128 + leaf * 60, s * 128, rut * 255]), wall, np.minimum(d, foot), w, q, e, cane, leaf

# ---- 놓기
at = lambda x, z: float(height(np.array([x]), np.array([z]))[0])
SIZE = dict(mokchaek_a=(2.7, .7), mokchaek_b=(2.7, .8), geoma=(2.5, 1.5), changga=(2.5, 1.1), gunmak=(4.6, 3.2), sadang=(5.1, 3.8), sangseok=(2.7, 1.6), gokjang_a=(3.2, .6), gokjang_b=(3.2, .6), bibak=(1.9, 2.5), fallcane_a=(4.9, 1.7), fallcane_b=(4.9, 1.7), mosslog=(3.2, .7), signpost_b=(2.5, .4))
RIM = dict(muin_a=.66, muin_b=.66, munin_a=.6, munin_b=.6, seokho=.66, seokyang=.64, mangju_a=.46, mangju_b=.5, jangmyeong=.6, doltap_a=.52, doltap_b=.44, gapju_a=.72, gapju_b=.7, leafheap_a=.95, leafheap_b=.55, brooms=.82, gunki_a=.22, gunki_b=.22, gunki_c=.22)
def set_(n, x, z, a=0., s=1., r=None, y=None):
    """물건을 놓고, 몸이 걸리는 자리를 적는다"""
    put(n, x, z, a, s, y); r = r or RIM.get(n, 0) * s
    if r: solid(x, z, r)
    elif n in SIZE: block(x, z, SIZE[n][0] * s, SIZE[n][1] * s, a)
def torch(x, z, a=0.):
    """장명등: 속의 흰 도깨비불이 둘레를 비춘다"""
    set_('jangmyeong', x, z, a); LAMP.append([round(float(x), 2), round(BASE + at(x, z) + 1.5, 3), round(float(z), 2), 1.1, 1.2, .62, 0xd6e6ff])
# 줄지어 선 댓잎 병사들: [x z 보는 쪽(도. 0 남쪽, 90 동쪽) 가로 몇 명 세로 몇 줄]. 가까이 가면 한 부대가 한꺼번에 깬다
SQUAD = [(-2.95, -7.72, 90, 6, 1), (2.95, -7.72, -90, 6, 1), (-2.95, -16.8, 90, 6, 1), (2.95, -16.8, -90, 6, 1), (-27.6, 12.6, 20, 4, 2), (-19.4, 21.6, -60, 4, 2), (-6.6, 10.0, 34, 4, 2), (-21.0, -11.4, 42, 4, 2), (-29.3, 21.1, 78, 4, 2), (2.2, 17.4, -20, 4, 2), (-25.8, -6.6, 86, 4, 2), (-22.6, 16.4, 4, 4, 2), (-3.4, 31.4, 8, 4, 1)]
# 몽당빗자루 도깨비: [x z 너비 마리 수]
NEST = [(20.6, 4.2, 2.8, 8), (28.0, 6.0, 2.8, 7), (18.8, -2.6, 2.6, 6), (17.0, 31.6, 2.8, 6), (21.0, 19.8, 2.6, 6), (29.6, 35.0, 2.6, 5), (9.4, 13.0, 2.4, 5), (-20.0, -14.6, 2.2, 4), (9.4, -10.6, 2.2, 3)]
def ranks():
    """부대마다 선 자리: [x z 보는 쪽(라디안) 부대 번호]"""
    out = []
    for k, (x, z, a, n, m) in enumerate(SQUAD):
        f, t = axis(a)
        for j in range(m):
            for i in range(n): u, v = (i - (n - 1) / 2) * (.95 if n == 6 else 1.18), -j * 1.35; out.append((round(float(x + t[0] * u + f[0] * v), 2), round(float(z + t[1] * u + f[1] * v), 2), round(float(rad(a)), 3), k))
    return out
def props():
    c = COURT; X, Z = c['x'], c['z']; tx, tz = TOMB
    # 무덤: 봉분을 두른 호석과 난간석, 뒤를 감싼 곡장, 앞의 상석
    for i in range(12):
        a = i * 30 + 15; x, z = tx + np.sin(rad(a)) * 4.60, tz + np.cos(rad(a)) * 4.60; put('hoseok_' + ('c' if i in (4, 9) else 'ab'[i % 2]), x, z, a, 1., 1.55); x, z = tx + np.sin(rad(a)) * 6.3, tz + np.cos(rad(a)) * 6.3; i in (0, 11) or put('nangan_' + ('b' if i in (2, 6, 9) else 'a'), x, z, a, 1., 1.55)
    for i in range(15): a = 180 + (i - 7) * 17.2; x, z = tx + np.sin(rad(a)) * 10.0, tz + np.cos(rad(a)) * 10.0; put('gokjang_' + ('b' if i in (2, 9, 12) else 'a'), x, z, a + 180, 1., 1.50)
    set_('sangseok', X, -45.0, 0, 1., y=1.52); torch(X - 3.3, -45.9); torch(X + 3.3, -45.9)
    for n, x, z, a in (('muin_a', 6.2, 9.6, 30), ('munin_a', 8.6, 7.4, 46), ('seokho', 10.6, 4.4, 64), ('seokyang', 11.5, .6, 86), ('mangju_a', 9.0, 9.9, 20)):
        for s in (-1, 1): m = {('muin_a', 1): 'muin_b', ('munin_a', -1): 'munin_b', ('mangju_a', 1): 'mangju_b'}.get((n, s), n); set_(m, X + s * x, Z - z, -s * a)
    for s in (-1, 1): torch(X + s * 10.6, Z + 5.6); set_('doltap_a', X + s * 8.0, Z + 9.6, 40 * s)
    put('geumcut', X, -21.5, 0); [solid(X + s * 2.3, -21.5, .42) for s in (-1, 1)]
    for x, z, a, k in ((-9.4, -36, 70, 0), (9.8, -31.0, -60, 1)): set_('gapju_' + 'ab'[k], x, z + 7.4 if k else z + 9.0, a)
    # 박석 길: 홍살문, 돌짐승과 돌사람이 두 줄로 마주 선다
    put('hongsal', 0, .6, 0); [solid(s * 2.05, .6, .34) for s in (-1, 1)]; set_('bibak', -7.2, 3.4, 24)
    for z, n, m in ((-2.6, 'seokyang', 'seokyang'), (-11.2, 'seokho', 'seokho'), (-13.0, 'munin_a', 'munin_a'), (-20.7, 'muin_a', 'muin_b')): set_(n, -3.5, z, 90); set_(m, 3.5, z, -90)
    torch(-3.3, -4.1); torch(3.3, -4.1); set_('mangju_a', -3.2, 2.6); set_('mangju_b', 3.2, 2.6, -40); torch(-4.2, -23.4); torch(4.2, -23.4)
    # 옛 진터: 목책으로 두른 마당, 무너진 군막, 창가, 군기
    for x, z, a, k in ((-34.8, 21.6, 72, 0), (-35.4, 18.6, 86, 1), (-35.0, 15.4, 100, 0), (-33.2, 12.2, 122, 1), (-31.0, 25.2, 42, 0), (-28.4, 27.0, 24, 1), (-20.8, 27.0, -16, 0), (-17.4, 8.6, 190, 0), (-20.2, 8.0, 186, 1), (-29.4, 8.8, 146, 0)): set_('mokchaek_' + 'ab'[k], x, z, a)
    set_('gunmak', -25.0, 23.8, 190); set_('changga', -32.6, 15.2, 96); set_('changga', -17.0, 16.6, -84); set_('geoma', -16.0, 23.6, 50); set_('geoma', -14.6, 11.2, -70); set_('geoma', -28.6, 5.6, 20); set_('gapju_a', -32.9, 23.4, 30); set_('gapju_b', -21.2, 11.6, -50); set_('gapju_b', -19.8, 24.4, 80)
    for x, z, a, k in ((-29.4, 14.4, 30, 0), (-25.0, 14.0, 24, 1), (-18.0, 19.4, -40, 2), (-31.2, 18.2, 90, 1), (-22.6, 19.0, 10, 0), (-9.0, 12.4, 40, 2), (4.6, 19.0, -24, 0), (-7.4, 32.6, 14, 1)): set_('gunki_' + 'abc'[k], x, z, a)
    # 못: 섬의 대 두 그루, 둘레의 돌탑과 등
    for b in BRIDGE: put(b, BRIDGE[b]['x'], BRIDGE[b]['z'], BRIDGE[b]['turn'], 1., BRIDGE[b]['y'])
    put('geobuk', ISLE[0] + .15, ISLE[1], -90); [put(n, ISLE[0] + .30, ISLE[1], 0, 1., POND['y'] + .98) for n in ('twin_a', 'twin_b')]; [solid(ISLE[0] + u, ISLE[1], r) for u, r in ((.45, .98), (-.45, .8), (-1.15, .34))];          # 낮에는 둘, 밤에는 하나
    set_('doltap_a', 15.4, 25.0); set_('doltap_b', 16.5, 24.0); set_('doltap_b', 19.2, 35.4); torch(17.2, 34.0); set_('jangmyeong', 30.4, 19.4, 20)
    # 사당: 마당에 쓸어 모은 댓잎과 내다 버린 빗자루
    set_('sadang', 27.2, -4.2, -24); set_('brooms', 22.0, -2.6, 30); set_('brooms', 31.4, 1.6, 140); set_('leafheap_a', 24.0, 5.6, 0); set_('leafheap_a', 17.4, 2.0, 80); set_('leafheap_b', 19.0, 7.4); set_('leafheap_b', 28.0, 3.2, 60); set_('leafheap_a', 30.6, 7.4, 140); set_('leafheap_b', 20.8, -6.0, 20); set_('leafheap_b', 12.0, 13.6, 20); set_('leafheap_b', 15.0, 33.0, 20); torch(21.4, .8); set_('doltap_b', 32.8, -2.6)
    # 이름 없는 무덤들
    set_('munin_b', -26.4, -13.0, 40); set_('mangju_b', -21.6, -17.0, 60); set_('sangseok', -27.0, -11.6, 62, .62); set_('gapju_a', -19.0, -9.0, 20); set_('gapju_b', -31.0, -11.2, 70); set_('doltap_b', -16.2, -13.0); set_('muin_b', -17.6, -17.4, 20); torch(-22.4, -4.2)
    # 어귀와 길목
    set_('signpost_b', -10.2, 41.0, 64); set_('doltap_a', -2.4, 41.4); set_('doltap_b', -9.2, 47.4); set_('doltap_a', 1.2, 32.4); torch(-8.8, 36.8); set_('mosslog', 1.8, 24.6, 60); set_('mosslog', 12.8, 24.2, 100)
    for k, x, z, a in (('a', -10.8, 26.2, 60), ('b', 5.6, 33.8, 96), ('a', 20.0, 12.4, 30), ('b', -12.6, -17.0, 10), ('a', 13.6, -6.2, -40)): set_('fallcane_' + k, x, z, a)
RULE = dict(cane_a=1.25, cane_b=1.25, cane_c=1.25, cane_d=.5, maple=.30, rock_d=.95, rock_e=.58, rock_f=.95)
def woods():
    r = np.random.default_rng(67); T = []; open_, trail, shore = quick(room), quick(roads), quick(water); R = ranks()
    def plant(n, x, z, s=1., a=None, y=None):
        a = r.random() * 360 if a is None else a; put(n, x, z, a, s, y); T.append((x, z, 1.7 if n.startswith('cane') else .9 * s)); solid(x, z, RULE[n] * s)
        if n.startswith('cane'): put(n.replace('cane', 'crown'), x, z, a, s, y)
    for n, x, z, s in (('maple', 31.8, 30.4, 1.2), ('maple', 16.8, 14.6, 1.1), ('maple', 33.0, -7.6, 1.15), ('maple', -33.4, -5.0, 1.15), ('maple', -12.0, 38.6, 1.1), ('maple', -8.2, 19.0, 1.05), ('maple', 11.6, -14.6, 1.1)): plant(n, x, z, s)
    for n, x, z, s in (('rock_d', 32.6, 22.4, 1.3), ('rock_e', 30.8, 33.0, 1.), ('rock_f', 17.0, 29.4 - 6.0, 1.), ('rock_e', 20.4, 34.8, 1.), ('rock_d', 27.0, 36.6, 1.2), ('rock_f', 37.0, 17.0, 1.3), ('rock_d', 36.4, 21.0, 1.2), ('rock_e', 12.0, 28.4, 1.), ('rock_d', -12.4, 32.2, 1.1), ('rock_f', 3.4, 9.4, 1.), ('rock_e', -10.0, 7.6, 1.1), ('rock_d', 15.4, -12.4, 1.2), ('rock_f', -13.0, -12.0, 1.1), ('rock_d', -31.8, -18.0, 1.4), ('rock_e', -33.6, -11.4, 1.1), ('rock_f', 33.6, 4.2, 1.2), ('rock_d', -36.0, 9.0, 1.3), ('rock_e', 2.6, 46.8, 1.), ('rock_d', -13.0, 43.6, 1.2), ('rock_f', 6.4, 5.0, .9)): plant(n, x, z, s)
    for x, z, s, n in ((-1.9, -54.0, 1.05, 'cane_d'), (1.5, -52.2, .96, 'cane_d'), (.3, -55.4, 1.1, 'cane_d'), (2.7, -54.6, .9, 'cane_d'), (-3.0, -51.9, .9, 'cane_d')): plant(n, x, z, s)          # 봉분을 뚫고 솟은 대
    near = lambda x, z, d: all(np.hypot(x - a, z - b) > d + g for a, b, g in T); k = 0
    free = lambda x, z, wide: trail(x, z) > wide and shore(x, z) > 1.5 and np.hypot(x - COURT['x'], z - COURT['z']) > COURT['r'] + 1.9 and np.hypot(x - TOMB[0], z - TOMB[1]) > 11.6 and all(abs(x - b[0]) > max(b[2], b[3]) * .8 + 1.0 or abs(z - b[1]) > max(b[2], b[3]) * .8 + 1.0 for b in BOX) and all(np.hypot(x - a, z - b) > 2.2 for a, b, *_ in R)
    for lo, hi, gap, most in ((.9, 2.3, 1.75, 190), (2.3, 4.6, 1.95, 140)):          # 대숲: 열린 땅의 가장자리를 두 겹으로 두르고, 그 뒤는 먼 대숲이 메운다
        n = 0
        for i in range(30000):
            x, z = X0 + 3 + r.random() * (X1 - X0 - 6), Z0 + 4 + r.random() * (Z1 - Z0 - 9); q = open_(x, z)
            if not lo < q < hi or not near(x, z, gap) or not free(x, z, 2.2): continue
            plant('cane_' + 'abc'[k % 3], x, z, 1.02 + r.random() * .24); k += 1; n += 1
            if n >= most: break
    far = 0
    for i in range(11000):
        x, z = X0 + r.random() * (X1 - X0), Z0 + 1 + r.random() * (Z1 - Z0 - 1); q = open_(x, z)
        if not 6.4 < q < 15 or min(trail(x, z), shore(x, z)) < 5 or not all(np.hypot(x - a, z - b) > 6.0 for n in ('thicket_a', 'thicket_b') for a, b, *_ in S.get(n, ())): continue
        put('thicket_' + 'ab'[far % 2], x, z, np.degrees(np.arctan2(CENTER[0] - x, CENTER[1] - z)) + r.normal() * 14, 1.05 + r.random() * .3, at(x, z) - .4); far += 1
    for i in range(12): a = i / 12 * 6.283 + .2; put(('hill_c', 'hill_d')[i % 2], np.sin(a) * 124, -6 + np.cos(a) * 124, np.degrees(a) + 180, .85 + r.random() * .5)
def plants(X, Z, d, w, q, e, h, cane, leaf):
    r = np.random.default_rng(79); cloud = lambda n, s: (lambda a: (a - a.min()) / np.ptp(a))(nd.gaussian_filter(r.random((n, n)), s)); clump, tuft = cloud(130, 2.2), cloud(280, 1.9); pick = lambda a, x, z: a[int((x - X0) / (X1 - X0) * (len(a) - 1)), int((z - Z0) / (Z1 - Z0) * (len(a) - 1))]; SR = np.array(ROUND); cr, tr = np.hypot(X - COURT['x'], Z - COURT['z']), np.hypot(X - TOMB[0], Z - TOMB[1]); R = np.array([p[:2] for p in ranks()]); grave = np.minimum.reduce([np.hypot(X - a, Z - b) / c for a, b, c, _ in GRAVES])
    def boxed(x, z): return any(abs((x - a) * np.cos(rad(f)) - (z - b) * np.sin(rad(f))) < p + .2 and abs((x - a) * np.sin(rad(f)) + (z - b) * np.cos(rad(f))) < o + .2 for a, b, p, o, f in BOX) or np.any(np.hypot(SR[:, 0] - x, SR[:, 1] - z) < SR[:, 2] * .8 + .06)
    for kinds, want in ((('sasa_a', 'sasa_b', 'sasa_c'), 470), (('fern_a', 'fern_b'), 340), (('shoot_a', 'shoot_b', 'shoot_c'), 46), (('stubs_a', 'stubs_b'), 70), (('rush_a', 'rush_b', 'rush_c'), 150), (('mgrass_a', 'mgrass_b', 'mgrass_c'), 1500), (('veil_c', 'veil_d'), 24), (('gpebbles',), 40)):
        k = 0; n = kinds[0].split('_')[0]; spots = []
        for i in range(130000):
            x, z = X0 + 3 + r.random() * (X1 - X0 - 6), Z0 + 4 + r.random() * (Z1 - Z0 - 7); i, j = int((x - X0) / C), int((z - Z0) / C); o = q[i, j]; c = cane[i, j]; moss = leaf[i, j] < -1.1; tomb = tr[i, j] < 4.3; low = grave[i, j] < 1.
            if d[i, j] < .22 or w[i, j] < .14 or o > 4.2 or cr[i, j] < 9.6 or 4.3 < tr[i, j] < 7.: continue
            if abs(h[min(i + 3, NX - 1), j] - h[max(i - 3, 0), j]) > (1.1 if tomb or low else .62): continue
            if n == 'sasa' and not (tomb and r.random() < .5 or c < 3.2 and r.random() < .7 or pick(clump, x, z) > .72): continue
            if n == 'fern' and not (moss and not tomb and r.random() < .6 or w[i, j] < 2. and r.random() < .7 or 1.4 < c < 2.6 and r.random() < .35): continue
            if n == 'shoot' and not 1.5 < c < 3.: continue
            if n == 'stubs' and not 1.5 < c < 3.6: continue
            if n == 'rush' and w[i, j] > 1.1: continue
            if n != 'mgrass' and np.hypot(x - ISLE[0], z - ISLE[1]) < ISLE[2] + .3: continue
            if n == 'mgrass' and pick(tuft, x, z) + r.random() * .30 + .14 * (d[i, j] < 1.) + .12 * moss + .4 * tomb + .3 * low < .60: continue
            if n == 'veil' and not (c < 2.8 and leaf[i, j] > 0): continue
            if boxed(x, z) or np.any(np.hypot(R[:, 0] - x, R[:, 1] - z) < .5) or any(abs(x - a) < g and abs(z - b) < g for g in (dict(mgrass=0., shoot=.72, veil=4., gpebbles=2.).get(n, .5),) if g for a, b in spots[-500:]): continue
            spots.append((x, z)); put(kinds[k % len(kinds)], x, z, r.random() * 360, (.85 + r.random() * (.5 if n in ('sasa', 'shoot') else .35)) * (.62 if n == 'veil' else 1.)); k += 1
            if k >= want: break
def place(): [q.clear() for q in (S, BOX, ROUND, LAMP, WARM)]; props(); woods()
SHAFT = [(23.4, 24.0, 5.4, 5), (-24.6, 16.0, 6.0, 4), (.3, -43.8, .4, 1), (-7.2, -35.4, 2.4, 2), (7.6, -32.6, 2.4, 2), (22.0, 3.0, 4.6, 3), (-3.0, 12.0, 4.0, 2), (-23.0, -10.0, 5.0, 3)]          # 안개를 뚫고 내려오는 빛줄기: [x z 퍼진 너비, 몇 줄기]
WISP = [(-30.0, -12.0), (-20.4, -7.4), (21.6, 30.8), (28.6, 24.0), (-10.0, 4.4), (7.0, -4.0), (-7.6, -30.0), (7.8, -37.2), (-27.0, 21.0), (26.4, 2.2)]          # 떠도는 흰 도깨비불
DAY = dict(top=0x486671, mid=0x8fa8a2, low=0xb6c6b8, fog=0x8aa39c, sun=0xe6eeea, sunK=2.45, sky=0xb8d0ce, earth=0x5f6c4f, hemi=1.34, glow=.20, lift=.28, shade=0x2c403b, fogA=10, fogB=57, rim=0xdcecdf, rimK=.36)          # 대나무 골보다 차고 짙은 안개 속의 한낮
def add(K):
    place(); X, Z, h, walk, field, wall, d, w, q, e, cane, leaf = ground(); byte = lambda a: np.clip(np.round(a), 0, 255).astype(np.uint8); H = byte((h + BASE) / UP); stand = ranks(); bad = [p for p in stand if wall[int((p[0] - X0) / C), int((p[1] - Z0) / C)] < .45]; bad and print('\n병사가 막힌 자리에 섬', bad)
    paint.pictures(K, ('humus', 'bamfall', 'baksok', 'moss')); K.raw('ground.h', H.T.copy()); K.raw('ground.walk', byte((walk + BASE) / UP).T.copy()); K.raw('ground.wall', byte(128 + wall * 50).T.copy()); K.raw('ground.field', byte(field).transpose(0, 2, 1).copy()); plants(X, Z, d, w, q, e, h, cane, leaf)
    print('\n물건', sum(map(len, S.values())), {k: len(v) for k, v in S.items() if len(v) > 24}, '병사', len(stand), '빗자루', sum(n[3] for n in NEST), '떨어지는 물', [round(a[2] - a[3], 2) for a in FALLS]); line = [[round(float(v), 2) for v in p] for p in FLOW]; c = COURT; P = POND; rows = []
    for x in np.arange(P['x'] - P['rx'] - .3, P['x'] + P['rx'] + .35, .4): u = 1 - ((x - P['x']) / (P['rx'] + .35)) ** 2; u > 0 and rows.append([round(float(x), 2), round(float(P['z'] - (P['rz'] + .35) * u ** .5), 2), round(float(P['z'] + (P['rz'] + .35) * u ** .5), 2)])
    K.head['land'] = dict(cell=C, up=UP, x=X0, z=Z0, nx=NX, nz=NZ, base=BASE, center=CENTER, radius=RADIUS, put=S, box=[], round=[], slant=BOX, lamp=LAMP, warm=WARM, parts={}, hut={}, shade={}, shafts=SHAFT, wisp=WISP,
        veil=dict(sadang=[2.9, 2.3, 4.2], gunmak=[2.1, 0, 2.2], hongsal=[2.3, 0, 2.4], bibak=[1.0, 0, 1.2], jangmyeong=[.5, 0, .6], muin_a=[.55, 0, .6], muin_b=[.55, 0, .6], munin_a=[.5, 0, .55], munin_b=[.5, 0, .55], mangju_a=[.35, 0, .4], changga=[1.3, 0, 1.3], gunki_a=[.3, 2., 1.2], gunki_b=[.3, 2., 1.2], gunki_c=[.3, 2., 1.2], mokchaek_a=[1.3, 0, 1.3], mokchaek_b=[1.3, 0, 1.3], geoma=[1.2, 0, 1.2], geumcut=[2.7, 0, 2.7], signpost_b=[1.3, 0, 1.3], maple=[.36, 2.3, 1.6], twin_a=[.5, 3., 1.5], twin_b=[.4, 3., 1.5], **{f'cane_{k}': [1.45 if k != 'd' else .6, 0, 1.45 if k != 'd' else .6] for k in 'abcd'}, **{f'crown_{k}': [0, 4.4, 3.2] for k in 'abcd'}),
        near={'gpebbles': [10, 99], 'sadang': [13, 34], 'gunmak': [10, 26], 'hongsal': [14, 36], 'bibak': [10, 28], 'muin_a': [8, 22], 'muin_b': [8, 22], 'munin_a': [8, 22], 'munin_b': [8, 22], 'seokho': [8, 99], 'seokyang': [8, 99], 'mangju_a': [10, 99], 'mangju_b': [10, 99], 'jangmyeong': [8, 22], 'sangseok': [12, 99], 'hoseok_a': [12, 30], 'hoseok_b': [12, 30], 'hoseok_c': [12, 30], 'nangan_a': [12, 30], 'nangan_b': [12, 30], 'gokjang_a': [10, 26], 'gokjang_b': [10, 26], 'doltap_a': [9, 99], 'doltap_b': [9, 99], 'mokchaek_a': [8, 22], 'mokchaek_b': [8, 22], 'geoma': [8, 22], 'changga': [8, 22], 'gunki_a': [13, 32], 'gunki_b': [13, 32], 'gunki_c': [13, 32], 'gapju_a': [8, 99], 'gapju_b': [8, 99], 'leafheap_a': [8, 99], 'leafheap_b': [8, 99], 'brooms': [8, 99], 'geumcut': [10, 26], 'signpost_b': [14, 99], 'gcross': [13, 99], 'fallcane_a': [9, 24], 'fallcane_b': [9, 24], 'rock_d': [9, 26], 'rock_e': [9, 26], 'rock_f': [9, 26], 'thicket_a': [24, 999], 'thicket_b': [24, 999], 'maple': [10, 28], 'twin_a': [14, 34], 'twin_b': [14, 34], 'geobuk': [9, 99], **{f'cane_{k}': [10, 26] for k in 'abcd'}, **{f'crown_{k}': [7.5, 18, 32] for k in 'abcd'}},
        small=dict(stubs_a=34, stubs_b=34, veil_c=40, veil_d=40, shoot_a=46, shoot_b=46, shoot_c=46, gpebbles=34), plant=dict(sasa=[10, 42], fern=[9, 32], mgrass=[11, 30], rush=[13, 48]), sway=dict(sasa='grass', fern='grass', mgrass='grass', rush='grass'), tree=[f'crown_{k}' for k in 'abcd'] + ['maple'], bare=['fern', 'mgrass', 'veil', 'gcross'], moss=1,
        start=[START['x'], START['z'], round(np.pi, 4)], plain=7., view=[START['dist'], START['pitch'], START['fov']], exit=dict(s=dict(ko='대숲마을', x=-6.2, z=51.6)), haze=[1., 1.], stream=dict(half=WET, line=line, falls=FALLS), flood=[dict(y=round(BASE + P['y'] + .005, 3), rows=rows)], pond=[P['x'], P['z'], P['rx'], P['rz']],
        hours=dict(twin_a='day', twin_b='night'), court=[c['x'], c['z'], c['r']], lair=[c['x'], -41.4, 0], stand=stand, nest=NEST, roost=['gunki_a', 'gunki_b', 'gunki_c', 'hongsal', 'mangju_a', 'signpost_b'], perch=[[-20.4, 14.4], [-9.0, 29.6], [14.4, 30.0], [20.4, 8.4], [-22.6, -13.6], [8.6, 15.6]], air=[0xc9c4a0, 0x93a570, 0xdcdcc4, 0xbfd0cc], day=DAY)
def names():
    """이 사냥터에 나오는 모형들"""
    place(); out = set(S); S.clear(); return out | {f'{k}_{t}' for k, n in (('sasa', 3), ('fern', 2), ('shoot', 3), ('stubs', 2), ('rush', 3), ('mgrass', 3), ('veil', 0)) for t in 'abcd'[:n]} | {'veil_c', 'veil_d'} | {'topple', 'stakes', 'crow', 'crow_wing', 'pebbles', 'gpebbles', 'maple_leaf', *(f'fire_{a}{i}' for a in 'ab' for i in range(4))}
