"""2장의 첫 사냥터 "대나무 골": 자리를 정하고(미터, x 동쪽, z 남쪽) 땅을 구워 묶음에 담는다. python build.py --bamboo 가 부른다.
서쪽 길로 들어온다. 길 위쪽은 죽순밭, 징검다리를 건너면 북쪽에 무너진 숯막 터, 가운데는 볕이 드는 이끼 터, 동쪽은 대나무 굴과 바위 골이다.
물은 북쪽 폭포에서 떨어져 서남쪽으로 빠진다. 남쪽 끝의 너른 마당은 놀이패가 버리고 간 산대놀이 터로, 둔갑 너구리가 산다.
열린 땅(ROOM, ROAD)만 정하면 나머지는 모두 대숲이 메운다. 대숲 속 2.4m 부터는 사람도 요괴도 들어가지 못한다."""
import numpy as np
import ground as paint
from plan import axis, melt, smooth, rad
from vox import nd
BASE = 2.; C, UP = .1, .05; BOUND = X0, X1, Z0, Z1 = -50., 50., -46., 64.; NX, NZ = round((X1 - X0) / C), round((Z1 - Z0) / C)
START = dict(x=-32.6, z=-20.7, dist=10.5, pitch=.20, fov=50); CENTER, RADIUS = (0., 6.), (41., 48.)
s3 = lambda v, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)); edge = lambda x, z: (np.abs((x - CENTER[0]) / RADIUS[0]) ** 3 + np.abs((z - CENTER[1]) / RADIUS[1]) ** 3) ** (1 / 3)
# ---- 길: 이름 → (너비, 지나는 자리)
ROAD = {k: (w, [tuple(map(float, q)) for q in smooth(p, 4)]) for k, (w, p) in dict(
    main=(2.6, [(-58, -22.6), (-46, -21.8), (-40, -21.0), (-33, -20.7), (-26, -18.8), (-18, -17.4), (-10, -18.8), (-3.2, -20.2), (4, -20.6), (11, -20.8), (17.6, -18.0), (21.4, -12), (22.2, -4.4), (20.4, 3.4), (14.8, 9.6), (8, 13.8), (3.4, 18.8), (1.2, 24.4), (.3, 29.4), (0, 34)]),
    west=(1.9, [(-17.2, -17.4), (-19.4, -12.5), (-21.6, -6.5), (-21.7, -1), (-21.4, 3.8), (-20.9, 8.6), (-17.4, 14.2), (-10.6, 18.4), (-3.4, 20), (2.4, 20.4)]),
    mid=(1.6, [(4.4, -20.6), (6.2, -13), (7.4, -5), (8.6, 3.5), (11.6, 11.4)]),
    loop=(1.8, [(19.8, -15.4), (25.4, -12.4), (30.6, -8.6), (31.4, .5), (27.0, 5.0), (19.6, 4.4)]),
    coal=(1.7, [(7.4, -20.8), (10.2, -23.4), (13.0, -25.8)]),
    low=(1.7, [(-17.4, 14.2), (-22.4, 19), (-26.6, 25.2), (-22.4, 30.4), (-15.4, 31), (-9.8, 30.3), (-4.8, 28.0), (1.0, 25.6)]),
    dell=(1.6, [(2.4, 21.4), (8, 23.4), (13.6, 24), (19.6, 23.6)])).items()}
# ---- 열린 땅: [x z 너비 깊이], 그리고 그 안에 남은 대숲
ROOM = dict(gate=(-31.5, -20.4, 6.6, 4.6), shoots=(-20.4, -26.6, 10., 6.6), nook=(-24.4, -9.4, 6.4, 6.2), ford=(-3.0, -20.4, 6.6, 5.4), coal=(12.4, -26.4, 8.2, 6.4), glen=(31.4, -4.4, 5.4, 10.6), glade=(7.6, -5.4, 6.4, 8.2), cut=(-16.8, 13.6, 8.6, 6.2), fallen=(-27.0, 25.4, 7.6, 6.8), south=(3.6, 17.2, 6.6, 5.4), dell=(20.0, 23.6, 7.2, 6.2))
COURT = dict(x=0., z=41.6, r=11.6, y=-.05); GROVE = [(-9.9, -28.4, 2.6, 4.6), (-12.4, -8.4, 3.4, 5.0), (.7, -9.6, 1.5, 4.8), (15.3, -6.4, 1.9, 6.0), (-6.6, 10.4, 4.6, 3.7), (-10.8, 25.4, 4.4, 3.2), (26.0, -3.6, .9, 4.6)]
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
    return np.minimum(d, np.hypot(X - COURT['x'], Z - COURT['z']) - COURT['r'])
# ---- 땅의 높낮이: 자리마다 정한 높이를 부드럽게 잇는다. 동쪽 바위 골이 높고 서남쪽으로 낮아진다
LEVEL = np.array([(-37, -21, .2), (-20, -27, .55), (-25, -9, .1), (-3, -21, .35), (-4, -38, 1.5), (12.5, -27, .95), (22, -14, 1.1), (31, -5, 1.9), (7.5, -5, .6), (20, 3, 1.0), (-17, 13, -.35), (-27, 26, -.15), (3.6, 17, .25), (20, 24, .8), (0, 30, .1), (0, 42, -.05), (-45, 12, -1.1), (46, -5, 2.6), (40, 40, 1.2), (-40, 46, .4)])
def hill(X, Z):
    a = b = 1e-12
    for x, z, y in LEVEL: w = np.exp(-((X - x) ** 2 + (Z - z) ** 2) / 150.) + 1e-7 / (1 + (X - x) ** 2 + (Z - z) ** 2); a = a + w * y; b = b + w
    return a / b
# ---- 개울: 북쪽 폭포에서 떨어져 층층이 내려간다
STREAM = [(-4.1, -40.4), (-4.0, -37), (-3.2, -33), (-4.4, -27), (-3.2, -20.2), (-4.6, -13), (-3.6, -6), (-7.2, 0), (-14, 2.8), (-21.4, 3.8), (-29, 5.6), (-37, 8.6), (-46, 10.4), (-62, 12)]; WET = 1.25; STEPS = [6.5, 14.0, 26.5, 37.5, 47., 62.]
def brook():
    """개울의 물 높이. 몇 걸음마다 여울진 턱에서 떨어지고 그 사이는 잔잔하다: [x z y] 와 떨어지는 자리 [x z 위 아래 흐르는 쪽]"""
    p = np.array(smooth(STREAM, 6), float); q = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; a = np.arange(0, q[-1], .3); x, z = np.interp(a, q, p[:, 0]), np.interp(a, q, p[:, 1]); low = np.minimum.accumulate(hill(x, z) - .58); y = np.zeros(len(a)); cut = [0, *STEPS, q[-1] + 1]
    for u, w in zip(cut, cut[1:]): k = (a >= u) & (a < w); end = low[k][-1]; y[k] = end + (w - a[k]) * .010
    falls = []
    for d in STEPS:
        i = int(np.searchsorted(a, d)); dx, dz = x[i + 1] - x[i - 1], z[i + 1] - z[i - 1]; n = np.hypot(dx, dz)
        if y[i - 1] - y[i] > .10: falls.append([round(float(v), 3) for v in (x[i], z[i], y[i - 1], y[i], dx / n, dz / n)])
    return [(float(u), float(v), float(w)) for u, v, w in zip(x, z, y)], falls
FLOW, FALLS = brook(); RIVER = [p[:2] for p in FLOW]; DEEP = [p[2] for p in FLOW]
def wet_at(x, z): return DEEP[int(np.argmin([np.hypot(a - x, b - z) for a, b in RIVER]))]
BRIDGE = dict(gcross=dict(x=-3.2, z=-20.2, long=5.0, wide=1.5, turn=91, y=wet_at(-3.2, -20.2) + .15, rise=0.), bbridge=dict(x=-21.4, z=3.8, long=5.2, wide=1.8, turn=3, y=wet_at(-21.4, 3.8) + .58, rise=.40)); FREE = dict(gcross=.62, bbridge=.70)
def water(X, Z):
    """[물가까지의 거리(물속은 음수), 물 높이]"""
    d, y = along(X, Z, RIVER, DEEP, 7.); return d - WET, y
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
    """맨흙까지의 거리(안쪽은 음수): 길과 놀이마당, 숯막 앞"""
    c = COURT; d = np.hypot(X - c['x'], Z - c['z']) - 8.6 - .55 * wob
    for w, pts in ROAD.values(): d = melt(d, along(X, Z, pts)[0] - w / 2 - .18 * wob, 1.1)
    for q in ((12.6, -26.6, 4.6, 3.2), (-16.6, 13.0, 3.6, 2.4)): d = melt(d, oval(X, Z, q) - .25 * wob, .9)
    return d
MOUND = [(-14.5, -31.5, 4, 3, .5), (-27.5, -28.5, 3.4, 3, .5), (-28.4, -6.8, 3.2, 3, .4), (35.0, -10.5, 2.6, 3.4, .8), (34.6, 4.0, 3, 2.6, .7), (4.6, -2.4, 2.6, 2.6, .35), (11.2, -9.4, 2.4, 2.6, .35), (-30.6, 22.4, 3, 3, .4), (24.6, 26.6, 3, 2.6, .5), (16.0, 20.4, 2.4, 2, .3)]
def height(X, Z, noise=0.):
    base = hill(X, Z); h = base
    for x, z, a, b, k in MOUND: h = h + k * np.exp(-((X - x) / a) ** 2 - ((Z - z) / b) ** 2)
    q = room(X, Z); h = h + 1.7 * s3(q, .2, 6.5) + np.clip(q - 6.5, 0, 22) * .13; near = roads(X, Z); k = s3(near, .25, 2.1); h = base + (h + noise - base) * k; c = COURT; r = np.hypot(X - c['x'], Z - c['z']); gap = 1 - s3(np.abs(X - c['x']), 1.5, 2.6) * 1. if np.size(X) else 0; gap = np.where(Z < c['z'], gap, 0.); k = 1 - s3(r, c['r'] - .3, c['r'] + 3.4); flat = c['y'] + noise * .04 + (1 - gap) * 1.15 * s3(r, c['r'], c['r'] + 1.3); h = h * (1 - k) + flat * k
    d, y = water(X, Z); bank = y + .02 + np.clip(d, 0, 9) * 1.3; bed = y - .44 * np.clip(-d / .6, .25, 1); return np.where(d < 0, np.minimum(h, bed), np.minimum(h, np.maximum(bank, y + .07)))
def deck(X, Z):
    h = np.full(np.shape(X), -99.)
    for b in BRIDGE.values(): d, t = axis(b['turn']); u = (X - b['x']) * d[0] + (Z - b['z']) * d[1]; v = (X - b['x']) * t[0] + (Z - b['z']) * t[1]; k = np.clip(np.abs(u) / (b['long'] / 2), 0, 1); h = np.where((np.abs(u) < b['long'] / 2 + .05) & (np.abs(v) < b['wide'] / 2), np.maximum(h, b['y'] + b['rise'] * (1 - k ** 2)), h)
    return h
CANES = ('cane_a', 'cane_b', 'cane_c', 'cane_d', 'thicket_a', 'thicket_b')
def ground():
    r = np.random.default_rng(18); x = X0 + (np.arange(NX) + .5) * C; z = Z0 + (np.arange(NZ) + .5) * C; X, Z = np.meshgrid(x, z, indexing='ij'); g = lambda s: (lambda a: (a - a.mean()) / a.std())(nd.gaussian_filter(r.random((NX, NZ)), s / C)); n1, n2, n4 = g(2.1), g(.8), g(4.8); d = way(X, Z, n2); w, _ = water(X, Z); e = edge(X, Z); q = room(X, Z); cr = np.hypot(X - COURT['x'], Z - COURT['z'])
    h = height(X, Z, (n1 * .035 + n4 * .09) * np.clip(w / 1.5, 0, 1))
    for a, c, p, o, f in BOX:                       # 큰 물건 밑은 판판하게
        fr, t = axis(f); u, v = (X - a) * t[0] + (Z - c) * t[1], (X - a) * fr[0] + (Z - c) * fr[1]; m = (np.abs(u) < p + .2) & (np.abs(v) < o + .2) & (w > .1)
        if m.any() and p * o > .8: h[m] = np.median(h[m])
    h = np.round(h / UP) * UP          # 걷는 데는 10cm 칸, 대숲 속은 20cm 칸에 10cm 턱, 더 깊은 데는 40cm 칸에 20cm 턱
    for n, step, out in ((2, .10, .5), (4, .20, 3.2)): many = lambda a, n=n: a.reshape(NX // n, n, NZ // n, n).mean((1, 3)).repeat(n, 0).repeat(n, 1); h = np.where((many(q) > out) & (many(d) > .5) & (many(w) > (.6 if n == 2 else 1.4)), np.round(many(h) / step) * step, h)
    cane = np.full(X.shape, 9.)
    for k in CANES:
        for a in S.get(k, ()): i0, i1, j0, j1 = [int(np.clip(v, 0, m)) for v, m in (((a[0] - 5.5 - X0) / C, NX), ((a[0] + 5.5 - X0) / C, NX), ((a[1] - 5.5 - Z0) / C, NZ), ((a[1] + 5.5 - Z0) / C, NZ))]; o = np.s_[i0:i1, j0:j1]; cane[o] = np.minimum(cane[o], np.hypot(X[o] - a[0], Z[o] - a[1]) / (1.6 if 'thick' in k else 1.))
    # 낙엽 값: 대 밑은 댓잎, 물가와 볕 드는 터와 마당 가장자리는 이끼(-1.2 아래)
    G = ROOM['glade']; dry = 1.9 * np.clip(1.25 - cane / 3.4, 0, 1.1) + n4 * .30 + n1 * .30 + n2 * .22 - .42 + np.clip(q, 0, 3) * .5; green = np.maximum.reduce([np.clip(1 - w / 2.8, 0, 1) * 1.5, 1.45 * np.exp(-((X - G[0]) / 5.4) ** 2 - ((Z - G[1]) / 6.8) ** 2), 1.15 * np.exp(-((cr - 10.6) / 1.9) ** 2), 1.1 * np.exp(-((X - 33) / 3.6) ** 2 - ((Z + 3) / 8) ** 2), .95 * np.exp(-((X + 27.4) / 4.6) ** 2 - ((Z - 25) / 4.4) ** 2), .9 * np.exp(-((X - 21.6) / 4) ** 2 - ((Z - 25) / 3.6) ** 2)]) + n1 * .34 + n4 * .22 + n2 * .16
    leaf = np.where(green > .62, np.minimum(dry, -.9 - 1.9 * (green - .62)), dry); leaf = np.clip(leaf - np.clip(1 - d / .7, 0, 1) * .6 * (leaf > 0), -2, 2); coal = np.clip(1.25 - np.hypot((X - 13.4) / 5.2, (Z + 28.) / 3.8) + n2 * .12, 0, 1)
    s = 1 + n1 * .045 + n4 * .06; s = np.where(w < .25, .58 + .42 * np.clip(w / .25, 0, 1), s); s = s * (1 - .17 * np.clip(1 - cane / 2.2, 0, 1)) * (1 - .07 * np.clip(q, 0, 2)) * (1 - .50 * s3(coal, .1, .9))          # 숯막 둘레의 흙은 숯가루로 검다
    for p, o, k in ROUND: s = np.minimum(s, 1 - np.clip(1 - (np.hypot(X - p, Z - o) - k) / .5, 0, 1) ** 1.4 * .4)
    a = along(X, Z, ROAD['main'][1])[0]; rut = np.clip(1 - np.abs(np.abs(a + n2 * .04) - .52) / .46, 0, 1) * np.clip((cr - 9.5) / 2, 0, 1) * np.clip(-d / .16, 0, 1) * .7; rut -= .18 * np.clip(-n1 - 1.2, 0, 1); rut = np.where(cr < 9., np.maximum(rut, .34 * np.clip(1 - np.abs(cr - 6.4 + n2 * .3) / 1.3, 0, 1)), rut)          # 마당을 맴돈 발자국
    over = deck(X, Z); walk = np.maximum(h, over); stop = (e > 1) | (q > 2.4); wet = w < .12
    for k, b in BRIDGE.items(): f, t = axis(b['turn']); u, v = (X - b['x']) * f[0] + (Z - b['z']) * f[1], (X - b['x']) * t[0] + (Z - b['z']) * t[1]; on = np.abs(u) < b['long'] / 2 + .5; wet &= ~(on & (np.abs(v) < FREE[k])); stop |= on & (np.abs(np.abs(v) - FREE[k] - .10) < .10) & (np.abs(u) < b['long'] / 2 - .1)
    for ax in (0, 1): stop |= np.abs(np.roll(walk, -1, ax) - np.roll(walk, 1, ax)) > .36
    stop |= wet | (cr > COURT['r'] + .35) & (cr < COURT['r'] + 1.7) & ~((Z < COURT['z']) & (np.abs(X) < 2.5))
    for a, c, p, o, f in BOX: fr, t = axis(f); stop |= (np.abs((X - a) * t[0] + (Z - c) * t[1]) < p) & (np.abs((X - a) * fr[0] + (Z - c) * fr[1]) < o)
    for a, c, k in ROUND: stop |= np.hypot(X - a, Z - c) < k
    wall = (nd.distance_transform_edt(~stop) - nd.distance_transform_edt(stop)) * C; wall -= np.sign(wall) * C / 2
    return X, Z, h, walk, np.stack([128 + d * 80, 128 + leaf * 60, s * 128, rut * 255]), wall, d, w, q, e, cane, leaf

# ---- 놓기
at = lambda x, z: float(height(np.array([x]), np.array([z]))[0])
SIZE = dict(logs=(2.2, .9), jars=(3.1, 1.1), bundle=(3.8, .9), bundle_b=(3.2, .9), cart=(1.3, 2.3), lean=(2.9, 1.3), sandae=(7.0, 2.8), sutgama=(4.1, 3.9), umak=(3.3, 2.7), maskline=(4.7, .4), fallcane_a=(4.9, 1.7), fallcane_b=(4.9, 1.7), talgwe=(1.5, .9), olddrum=(1.5, 1.1), signpost=(2.5, .4), mosslog=(3.2, .7))
def set_(n, x, z, a=0., s=1., r=None, y=None):
    """물건을 놓고, 몸이 걸리는 자리를 적는다"""
    put(n, x, z, a, s, y)
    if r: solid(x, z, r)
    elif n in SIZE: block(x, z, SIZE[n][0] * s, SIZE[n][1] * s, a)
# 너구리 떼: [x z 마리 수 둔갑(0 항아리, 1 바위, 2 통나무)]. 곁에 진짜 물건을 둔다
PACK = [(16.6, -24.0, 4, 2), (9.0, -28.6, 3, 0), (31.6, -10.2, 4, 1), (32.6, -2.0, 4, 1), (30.0, 3.4, 3, 1), (4.8, -9.6, 3, 1), (-15.0, 15.8, 4, 2), (-20.6, 11.4, 3, 0), (5.6, 15.2, 3, 1), (22.6, 21.4, 3, 1), (-27.4, 21.2, 2, 2)]
NEST = [(-24.6, -28.6, 3.6, 9), (-17.2, -28.0, 3.6, 9), (-20.6, -23.6, 3.0, 6), (-27.0, -9.6, 3.0, 6), (-22.0, -11.6, 2.4, 4), (-7.0, -23.0, 1.8, 3), (9.6, -2.6, 3.0, 6), (4.6, .2, 2.2, 4), (1.8, 15.6, 2.6, 5), (-29.6, 23.6, 3.0, 6), (-24.4, 28.6, 2.6, 5), (17.6, 26.2, 2.8, 6), (1.6, -23.8, 2.2, 3)]
def props():
    c = COURT; X, Z = c['x'], c['z']
    # 놀이마당: 남쪽에 산대, 가운데에 도래멍석, 둘레에 깃대와 초롱, 탈을 건 줄과 장대
    set_('sandae', X, Z + 12.3, 180, 1., y=at(X, Z + 10.6)); put('daemat', X, Z + .6, 24, 1., c['y'] + .01)
    for s, k in ((-1, 'a'), (1, 'b')): set_('maskpole_' + k, X + s * 3.5, Z - 10.9, 180 if s < 0 else 180, 1., .26)
    for x, z, a in ((-9.4, -5.6, 62), (9.5, -4.6, -66), (-10.6, 4.4, 104)): set_('maskline', X + x, Z + z, a)
    for i, (x, z) in enumerate(((-7.2, 8.6), (7.3, 8.5), (-5.2, -10.2), (10.9, 2.6))): set_('banner_' + 'abcb'[i], X + x, Z + z, (160, 200, 20, 250)[i], 1., .2)
    set_('chail', X - 8.3, Z + 1.0, 96, 1., None, c['y']); [solid(X - 8.3 + u, Z + 1.0 + v, .16) for u, v in ((-1.3, -2.3), (1.6, -2.1), (-1.6, 2.1), (1.3, 2.35))]
    set_('olddrum', X + 8.2, Z + 5.2, -128); set_('talgwe', X - 5.0, Z + 7.6, 158); set_('jars', X + 9.6, Z + .2, 84)
    for a in (-122, -62, -24, 28, 66, 118): x, z = X + np.sin(rad(a)) * 10.7, Z - np.cos(rad(a)) * 10.7; put('chorong', x, z, -a + 90, 1.); solid(x, z, .2); f, t = axis(-a + 90); LAMP.append([round(float(x + t[0] * .78), 2), round(BASE + at(x, z) + 2.1, 3), round(float(z + t[1] * .78), 2), 1.0, 1.15, .62, 0xc4d8ff])
    # 숯막 터
    set_('sutgama', 15.0, -30.8, -16, 1.); set_('umak', 7.4, -29.6, 62, 1.); set_('jars', 10.9, -32.2, -8); set_('logs', 18.8, -26.6, 74); set_('logs', 19.6, -23.4, 20); set_('bundle_b', 8.2, -24.4, 128); set_('jar_big', 11.4, -29.2, 30, 1., .34)
    # 대 벤 자리
    set_('bundle', -20.4, 15.8, 28); set_('bundle_b', -12.6, 11.0, 104); set_('logs', -12.0, 16.4, 64); set_('logs', -17.4, 18.0, -14); set_('cart', -22.4, 12.4, 40); set_('lean', -16.8, 9.0, 6); set_('jar_big', -22.2, 9.2, 10, 1., .34)
    # 쓰러진 대, 이끼 낀 통나무
    for k, x, z, a in (('a', -30.4, 27.6, 24), ('b', -24.0, 22.6, 96), ('a', -14.2, -24.0, 70), ('b', 24.2, 24.6, 60), ('a', 12.6, 20.2, 8), ('b', -32.6, -16.6, 14)): set_('fallcane_' + k, x, z, a)
    for x, z, a in ((3.2, -1.2, 62), (11.4, -12.0, -30), (-26.4, -4.6, 12), (28.2, 27.0, -40)): set_('mosslog', x, z, a)
    set_('signpost', -29.2, -23.9, -74); set_('maskline', -12.4, -21.4, 30); set_('maskpole_a', -5.3, 25.5, 150, 1., .26); set_('maskpole_b', 24.8, -16.4, -120, 1., .26); set_('chorong', -6.6, -17.6, 20, 1., .2); set_('chorong', 3.6, 26.6, 200, 1., .2)
    for x, z, a in ((-6.6, -17.6, 20), (3.6, 26.6, 200)): f, t = axis(a); LAMP.append([round(float(x + t[0] * .78), 2), round(BASE + at(x, z) + 2.1, 3), round(float(z + t[1] * .78), 2), .8, .95, .62, 0xc4d8ff])
    for b in BRIDGE: put(b, BRIDGE[b]['x'], BRIDGE[b]['z'], BRIDGE[b]['turn'], 1., BRIDGE[b]['y'])
RULE = dict(cane_a=1.25, cane_b=1.25, cane_c=1.25, cane_d=.5, maple=.30, rock_d=.95, rock_e=.58, rock_f=.95)
ARCH = [(22.05, -9.0), (22.3, -5.9), (21.95, -2.8), (21.1, .2)]          # 대나무 굴
def woods():
    r = np.random.default_rng(61); T = []; open_, trail, shore = quick(room), quick(roads), quick(water)
    def plant(n, x, z, s=1., a=None, y=None):
        a = r.random() * 360 if a is None else a; put(n, x, z, a, s, y); T.append((x, z, 1.7 if n.startswith('cane') else .9 * s)); solid(x, z, RULE[n] * s)
        if n.startswith('cane'): put(n.replace('cane', 'crown'), x, z, a, s, y)
    for n, x, z, s in (('maple', 5.2, -4.0, 1.25), ('maple', 11.0, -6.8, 1.1), ('maple', -7.4, -16.0 + 1.0, 1.1), ('maple', 33.8, .6, 1.15), ('maple', 24.6, 20.0, 1.1), ('maple', -1.6, 14.0, 1.05), ('maple', -24.0, 18.6 + .6, 1.1), ('maple', 18.6, -21.4, 1.), ('maple', 7.6, 32.0, 1.15), ('maple', -28.6, -14.6, 1.1)): plant(n, x, z, s)
    for n, x, z, s in (('rock_d', 27.4, -11.6, 1.3), ('rock_f', 35.6, -8.6, 1.5), ('rock_d', 36.0, -4.6, 1.8), ('rock_e', 28.0, -7.2, 1.25), ('rock_f', 26.3, -3.0, 1.1), ('rock_d', 26.0, .9, 1.25), ('rock_e', 34.9, -.9, 1.3), ('rock_d', 34.4, 5.2, 1.5), ('rock_f', 29.0, 7.0, 1.2), ('rock_e', 29.9, -13.0, 1.2), ('rock_d', -6.8, -25.4, 1.1), ('rock_f', -.4, -26.2, 1.1), ('rock_e', -6.2, -28.6, 1.1), ('rock_d', -1.0, -31.0, 1.4), ('rock_f', -7.2, -33.6, 1.5), ('rock_d', -.6, -36.6, 1.7), ('rock_f', -7.8, -38.0, 1.7), ('rock_e', .1, -16.2, 1.), ('rock_d', -7.4, -12.0, 1.1), ('rock_e', -6.6, -3.4, 1.), ('rock_f', -3.2, 1.6, 1.), ('rock_d', -12.0, 5.6, 1.), ('rock_e', -17.8, .8, 1.1), ('rock_f', -25.2, 1.8, 1.05), ('rock_d', -26.0, 7.6, 1.1),
        ('rock_f', 17.4, 13.4, 1.1), ('rock_e', 8.8, 18.4, 1.), ('rock_d', 26.0, 22.6, 1.2), ('rock_e', 15.0, 27.2, 1.1), ('rock_d', -33.8, 24.0, 1.3), ('rock_e', -19.6, 27.4, 1.), ('rock_f', -32.4, -24.2, 1.1), ('rock_e', -28.0, -23.2 + 6.4, 1.), ('rock_d', -14.2, -20.6 - 1.8 + 6.9, 1.), ('rock_e', 5.6, 28.0, 1.)): plant(n, x, z, s)
    for x, z, n, g in PACK:          # 진짜 항아리와 바위와 통나무
        for j in range(2):
            a = j * 2.9 + x; u, v = x + np.sin(a) * 2.9, z + np.cos(a) * 2.9
            if open_(u, v) > -.5 or trail(u, v) < .5 or shore(u, v) < .6 or any(np.hypot(u - p, v - q) < o + .8 for p, q, o in T) or any(np.hypot(u - b[0], v - b[1]) < max(b[2:4]) + .8 for b in BOX): continue
            if g == 1: plant('rock_e', u, v, 1.)
            elif g == 0: set_('jar_big', u, v, a * 57, 1., .34); T.append((u, v, .5))
            else: set_('logs', u, v, a * 57); T.append((u, v, 1.2))
    for i, (x, z) in enumerate(ARCH):
        j = ARCH[min(i + 1, len(ARCH) - 1)], ARCH[max(i - 1, 0)]; t = float(np.degrees(np.arctan2(j[1][0] - j[0][0], j[1][1] - j[0][1]))); n = 'ab'[i % 2]; y = at(x, z) - .12; put('arch_' + n, x, z, t, 1.06, y); put('arch_leaf_' + n, x, z, t, 1.06, y); f, u = axis(t)
        for sd in (-1, 1): block(x + u[0] * sd * 2.1, z + u[1] * sd * 2.1, .9, 3.2, t); T.append((x + u[0] * sd * 2.3, z + u[1] * sd * 2.3, 1.1))
    near = lambda x, z, d: all(np.hypot(x - a, z - b) > d + g for a, b, g in T); k = 0
    free = lambda x, z, wide: trail(x, z) > wide and shore(x, z) > 1.5 and np.hypot(x - COURT['x'], z - COURT['z']) > COURT['r'] + 1.9 and all(abs(x - b[0]) > max(b[2], b[3]) * .8 + 1.0 or abs(z - b[1]) > max(b[2], b[3]) * .8 + 1.0 for b in BOX)
    # 대숲: 열린 땅의 가장자리를 두 겹으로 두르고, 그 뒤는 먼 대숲이 메운다
    for lo, hi, gap, most in ((.9, 2.3, 1.75, 170), (2.3, 4.6, 1.95, 130)):
        n = 0
        for i in range(26000):
            x, z = X0 + 3 + r.random() * (X1 - X0 - 6), Z0 + 4 + r.random() * (Z1 - Z0 - 9); q = open_(x, z)
            if not lo < q < hi or not near(x, z, gap) or not free(x, z, 2.2): continue
            plant('cane_' + 'abc'[k % 3], x, z, .94 + r.random() * .22); k += 1; n += 1
            if n >= most: break
    def cliff(n, x, z, a, s, y=None):
        d, t = axis(a); P = [(x + d[0] * 1.6 * s + t[0] * u * 3.9 * s, z + d[1] * 1.6 * s + t[1] * u * 3.9 * s) for u in (-1, 0, 1)]; low = float(height(np.array([p[0] for p in P]), np.array([p[1] for p in P])).min()); put(n, x, z, a, s, min(low - .7, 99 if y is None else y))
    for i, (x, z, a, s) in enumerate(((-12.6, -43.0, 10, 1.3), (-4.2, -44.0, 2, 1.45), (4.4, -43.0, -10, 1.3), (40.6, -12.6, -84, 1.35), (41.2, -3.6, -92, 1.45), (40.0, 5.6, -102, 1.3))): cliff('cliff_' + 'cd'[i % 2], x, z, a, s)
    far = 0
    for i in range(9000):
        x, z = X0 + r.random() * (X1 - X0), Z0 + 1 + r.random() * (Z1 - Z0 - 1); q = open_(x, z)
        if not 6.4 < q < 15 or min(trail(x, z), shore(x, z)) < 5 or not all(np.hypot(x - a, z - b) > 6.0 for n in ('thicket_a', 'thicket_b') for a, b, *_ in S.get(n, ())) or any(np.hypot(x - a, z - b) < 5.2 for n in ('cliff_c', 'cliff_d') for a, b, *_ in S.get(n, ())): continue
        put('thicket_' + 'ab'[far % 2], x, z, np.degrees(np.arctan2(CENTER[0] - x, CENTER[1] - z)) + r.normal() * 14, 1.0 + r.random() * .3, at(x, z) - .4); far += 1
    for i in range(11): a = i / 11 * 6.283 + .3; put(('hill_c', 'hill_d')[i % 2], np.sin(a) * 118, 6 + np.cos(a) * 118, np.degrees(a) + 180, .85 + r.random() * .45)
def plants(X, Z, d, w, q, e, h, cane, leaf):
    r = np.random.default_rng(73); cloud = lambda n, s: (lambda a: (a - a.min()) / np.ptp(a))(nd.gaussian_filter(r.random((n, n)), s)); clump, tuft = cloud(130, 2.2), cloud(280, 1.9); pick = lambda a, x, z: a[int((x - X0) / (X1 - X0) * (len(a) - 1)), int((z - Z0) / (Z1 - Z0) * (len(a) - 1))]; SR = np.array(ROUND); cr = np.hypot(X - COURT['x'], Z - COURT['z'])
    def boxed(x, z): return any(abs((x - a) * np.cos(rad(f)) - (z - b) * np.sin(rad(f))) < p + .2 and abs((x - a) * np.sin(rad(f)) + (z - b) * np.cos(rad(f))) < o + .2 for a, b, p, o, f in BOX) or np.any(np.hypot(SR[:, 0] - x, SR[:, 1] - z) < SR[:, 2] * .8 + .06)
    patch = lambda x, z: any(np.hypot(x - a, z - b) < c + 1.6 for a, b, c, _ in NEST)
    for kinds, want in ((('sasa_a', 'sasa_b', 'sasa_c'), 430), (('fern_a', 'fern_b'), 320), (('shoot_a', 'shoot_b', 'shoot_c'), 130), (('stubs_a', 'stubs_b'), 90), (('rush_a', 'rush_b', 'rush_c'), 90), (('mgrass_a', 'mgrass_b', 'mgrass_c'), 1250), (('veil_a', 'veil_b'), 22), (('gpebbles',), 44)):
        k = 0; n = kinds[0].split('_')[0]; spots = []
        for i in range(120000):
            x, z = X0 + 3 + r.random() * (X1 - X0 - 6), Z0 + 4 + r.random() * (Z1 - Z0 - 7); i, j = int((x - X0) / C), int((z - Z0) / C); o = q[i, j]; c = cane[i, j]; moss = leaf[i, j] < -1.1; cut = np.hypot((x + 16.8) / 8, (z - 13.6) / 5.8) < 1
            if d[i, j] < .25 or w[i, j] < .14 or o > 4.2 or abs(h[min(i + 3, NX - 1), j] - h[max(i - 3, 0), j]) > .62 or cr[i, j] < 9.4: continue
            if n == 'sasa' and not (c < 3.2 and r.random() < .7 or pick(clump, x, z) > .70): continue
            if n == 'fern' and not (moss and r.random() < .6 or w[i, j] < 2. and r.random() < .7 or 1.4 < c < 2.6 and r.random() < .35): continue
            if n == 'shoot' and not (patch(x, z) and r.random() < .55 or 1.5 < c < 3. and r.random() < .05): continue
            if n == 'stubs' and not (cut and r.random() < .7 or 1.5 < c < 3.6 and r.random() < .2): continue
            if n == 'rush' and w[i, j] > 1.1: continue
            if n == 'mgrass' and pick(tuft, x, z) + r.random() * .30 + .14 * (d[i, j] < 1.) + .12 * moss < .60: continue
            if n == 'veil' and not (c < 2.8 and leaf[i, j] > 0): continue
            if boxed(x, z) or any(abs(x - a) < g and abs(z - b) < g for g in (dict(mgrass=0., shoot=.72, veil=4., gpebbles=2.).get(n, .5),) if g for a, b in spots[-500:]): continue
            spots.append((x, z)); put(kinds[k % len(kinds)], x, z, r.random() * 360, (.85 + r.random() * (.5 if n in ('sasa', 'shoot') else .35)) * (.62 if n == 'veil' else 1.)); k += 1
            if k >= want: break
def stands():
    """너구리가 시치미 떼고 앉는 자리: 떼마다 가운데에서 한두 걸음. 서로, 그리고 진짜 물건과 겹치지 않게"""
    r = np.random.default_rng(9); out = []; SR = np.array(ROUND); open_, shore = quick(room), quick(water)
    for x, z, n, g in PACK:
        k = 0
        for i in range(4000):
            a, l = r.random() * 6.283, .5 + 1.9 * r.random() ** .5; u, v = x + np.sin(a) * l, z + np.cos(a) * l
            if any(np.hypot(u - p, v - q) < 1.25 for p, q, *_ in out) or np.any(np.hypot(SR[:, 0] - u, SR[:, 1] - v) < SR[:, 2] + .75) or any(abs((u - a_) * np.cos(rad(f)) - (v - b) * np.sin(rad(f))) < p + .7 and abs((u - a_) * np.sin(rad(f)) + (v - b) * np.cos(rad(f))) < o + .7 for a_, b, p, o, f in BOX) or open_(u, v) > -.2 or shore(u, v) < .5: continue
            out.append((round(float(u), 2), round(float(v), 2), round(float(r.random() * 6.283), 2), g)); k += 1
            if k == n: break
        if k < n: print('너구리 자리가 모자람', x, z, k, n)
    return out
def place(): [q.clear() for q in (S, BOX, ROUND, LAMP, WARM)]; props(); woods()
SHAFT = [(7.2, -5.6, 5.2, 7), (-4.0, -24.0, 3.4, 4), (-21.0, -26.0, 6.4, 5), (31.6, -3.0, 3.6, 4), (-16.6, 13.6, 5.0, 4), (-27.0, 25.4, 4.2, 3), (3.4, 17.4, 4.2, 3), (20.4, 23.8, 4.2, 3), (0., 41.6, 7.5, 6)]          # 댓잎 사이로 내려오는 빛줄기: [x z 퍼진 너비, 몇 줄기]
DAY = dict(top=0x5f8f9e, mid=0xb6cfb6, low=0xdfe8c6, fog=0xabc4a6, sun=0xfff0cc, sunK=3.05, sky=0xcfe6da, earth=0x74804f, hemi=1.44, glow=.24, lift=.29, shade=0x354c3e, fogA=14, fogB=68, rim=0xe6f4c8, rimK=.34)          # 마을보다 짙고 깊은 대숲의 한낮
def add(K):
    place(); X, Z, h, walk, field, wall, d, w, q, e, cane, leaf = ground(); byte = lambda a: np.clip(np.round(a), 0, 255).astype(np.uint8); H = byte((h + BASE) / UP); stand = stands()
    paint.pictures(K, ('humus', 'bamfall', 'clay', 'moss')); K.raw('ground.h', H.T.copy()); K.raw('ground.walk', byte((walk + BASE) / UP).T.copy()); K.raw('ground.wall', byte(128 + wall * 50).T.copy()); K.raw('ground.field', byte(field).transpose(0, 2, 1).copy()); plants(X, Z, d, w, q, e, h, cane, leaf)
    print('\n물건', sum(map(len, S.values())), {k: len(v) for k, v in S.items() if len(v) > 24}, '너구리 자리', len(stand), '죽순 자리', sum(n[3] for n in NEST), '떨어지는 물', [round(a[2] - a[3], 2) for a in FALLS]); line = [[round(float(v), 2) for v in p] for p in FLOW]; c = COURT
    K.head['land'] = dict(cell=C, up=UP, x=X0, z=Z0, nx=NX, nz=NZ, base=BASE, center=CENTER, radius=RADIUS, put=S, box=[], round=[], slant=BOX, lamp=LAMP, warm=WARM, parts={}, hut={}, shade={}, shafts=SHAFT,
        veil=dict(sandae=[3.6, 0, 3.7], sutgama=[2.2, 0, 2.3], umak=[1.9, 0, 2.], chail=[2.4, 0, 2.5], maskpole_a=[.3, 0, .9], maskpole_b=[.3, 0, .9], maskline=[2.3, 0, 2.3], banner_a=[.3, 2., .9], banner_b=[.3, 2., .9], banner_c=[.3, 2., .9], chorong=[.3, 0, .8], olddrum=[.9, 0, 1.], lean=[1.4, 0, 1.4], cart=[1., 0, 1.], signpost=[1.3, 0, 1.3], jar_big=[.5, 0, .5], maple=[.36, 2.3, 1.6], **{f'cane_{k}': [1.45 if k != 'd' else .6, 0, 1.45 if k != 'd' else .6] for k in 'abcd'}, **{f'crown_{k}': [0, 4.4, 3.2] for k in 'abcd'}, arch_a=[2.5, 0, 2.5], arch_b=[2.5, 0, 2.5], arch_leaf_a=[0, 2.8, 3.1], arch_leaf_b=[0, 2.8, 3.1]),
        near={'gpebbles': [10, 99], 'sandae': [13, 34], 'sutgama': [9, 24], 'umak': [9, 24], 'chail': [9, 24], 'maskpole_a': [12, 30], 'maskpole_b': [12, 30], 'maskline': [12, 30], 'banner_a': [13, 32], 'banner_b': [13, 32], 'banner_c': [13, 32], 'fallcane_a': [9, 24], 'fallcane_b': [9, 24], 'chorong': [12, 99], 'olddrum': [12, 99], 'talgwe': [12, 99], 'signpost': [14, 99], 'daemat': [60, 99], 'gcross': [13, 99], 'bbridge': [13, 34], 'rock_d': [9, 26], 'rock_e': [9, 26], 'rock_f': [9, 26], 'cliff_c': [14, 36], 'cliff_d': [14, 36], 'thicket_a': [24, 999], 'thicket_b': [24, 999], 'arch_a': [8, 22], 'arch_b': [8, 22], 'arch_leaf_a': [9, 22], 'arch_leaf_b': [9, 22], 'maple': [10, 28], **{f'cane_{k}': [10, 26] for k in 'abcd'}, **{f'crown_{k}': [7.5, 18, 32] for k in 'abcd'}},
        small=dict(stubs_a=34, stubs_b=34, veil_a=40, veil_b=40, shoot_a=46, shoot_b=46, shoot_c=46, gpebbles=34, talgwe=60), plant=dict(sasa=[10, 42], fern=[9, 32], mgrass=[11, 30], rush=[13, 48]), sway=dict(sasa='grass', fern='grass', mgrass='grass', rush='grass'), tree=[f'crown_{k}' for k in 'abcd'] + ['arch_leaf_a', 'arch_leaf_b', 'maple'], bare=['fern', 'mgrass', 'veil', 'daemat'], moss=1,
        start=[START['x'], START['z'], round(np.pi / 2, 4)], plain=7., view=[START['dist'], START['pitch'], START['fov']], exit=dict(w=dict(ko='대숲마을', x=-38.0, z=-21.0)), haze=[1., 1.], stream=dict(half=WET, line=line, falls=FALLS, source=dict(x=-4.15, z=-41.3, face=2, top=7.4, wide=1.9, y=line[0][2])),
        court=[c['x'], c['z'], c['r']], lair=[c['x'], round(c['z'] + 3.4, 2), 180], stand=stand, nest=NEST, roost=['maskpole_a', 'maskpole_b', 'banner_a', 'banner_b', 'banner_c', 'logs', 'signpost'], perch=[[-27, -23.6], [-14.2, -25.4], [-26.4, -7.4], [9.6, -2.2], [16.2, -23.6], [-12.2, 15.6], [-28.6, 27.2], [16.4, 21.2], [5.2, 14.4]], air=[0xd9c98e, 0xa9b25a, 0xe8dca8, 0x7f9a4a], day=DAY)
def names():
    """이 사냥터에 나오는 모형들"""
    place(); out = set(S); S.clear(); return out | {f'{k}_{t}' for k, n in (('sasa', 3), ('fern', 2), ('shoot', 3), ('stubs', 2), ('rush', 3), ('mgrass', 3), ('veil', 2)) for t in 'abcd'[:n]} | {'crow', 'crow_wing', 'pebbles', 'gpebbles', 'maple_leaf', *(f'fire_{a}{i}' for a in 'ab' for i in range(4))}
