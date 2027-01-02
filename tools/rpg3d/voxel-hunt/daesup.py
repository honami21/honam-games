"""2장의 마을 "대숲마을": 자리를 정하고(미터, x 동쪽, z 남쪽) 땅을 구워 묶음에 담는다. python build.py --daesup 가 부른다.
남쪽 대나무 굴길에서 내려와 대문을 지나면 마당이다. 마당 북쪽은 이끼 낀 축대로 받친 높은 터로, 한가운데에 쇠부리 가마, 서쪽에 왕대 어른 집, 동쪽에 당산대가 있다.
물은 북서쪽 담 밑의 물구멍으로 들어와 물 위의 정자를 지나 축대에서 떨어지고, 대통밥집 앞 못을 거쳐 대다리 밑으로 빠진다. 동쪽은 대에 먹힌 집과 일꾼들의 마당, 북동쪽은 망루와 목책 문이다."""
import numpy as np
import ground as paint
from plan import axis, melt, smooth, rad
from vox import nd
BASE = 2.; C, UP = .1, .05; BOUND = X0, X1, Z0, Z1 = -48., 48., -52., 42.; NX, NZ = round((X1 - X0) / C), round((Z1 - Z0) / C)
START = dict(x=0., z=1., dist=10.5, pitch=.20, fov=50); CENTER, RADIUS = (0., -5.), (35., 34.); TOP = 2.
s3 = lambda v, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)); edge = lambda x, z: (np.abs((x - CENTER[0]) / RADIUS[0]) ** 3 + np.abs((z - CENTER[1]) / RADIUS[1]) ** 3) ** (1 / 3)
# ---- 길: 이름 → (너비, 지나는 자리)
ROAD = {k: (w, [tuple(map(float, q)) for q in smooth(p, 4)]) for k, (w, p) in dict(
    south=(2.7, [(1.9, 46), (1.8, 38), (2.1, 31), (1.7, 25), (.6, 19), (0, 12.8), (0, 7), (.1, 1)]),
    east=(2.4, [(7.5, -4.8), (13, -3.8), (18.5, -3.2), (24.5, -3.7), (31, -4.3), (40, -4.6), (52, -4.8)]),
    north=(2.0, [(15.8, -3.8), (16.3, -8), (16.4, -13), (17.8, -18.6), (21.4, -23.6), (24.0, -29.6), (27.0, -36.6), (29.6, -46), (31, -56)]),
    west=(2.2, [(-7.5, -4.8), (-13.0, -4.9), (-15.6, -2.4), (-15.6, 2.6), (-17.8, 6.8), (-22.2, 9.8), (-26.2, 9.4), (-29.8, 3.4), (-34.4, .4), (-42, -.6), (-54, -1.)]),
    inn=(1.7, [(-13.4, -4.9), (-18, -4.9), (-22.8, -5.2), (-25.0, -7.4)]),
    high=(1.9, [(18.0, -17.4), (13.2, -18.0), (8.2, -17.9), (3.2, -18.0), (-2.5, -17.4), (-8, -17.2), (-13.4, -16.0), (-19.2, -15.7), (-24.6, -17.4)]),
    kiln=(1.6, [(3.2, -18.0), (5.2, -20.6), (4.8, -24.4), (1.4, -26.6), (-3, -27.4)]),
    yard=(1.6, [(19.6, -3.0), (20.4, .8), (23.2, 3.0), (27.0, 2.2), (28.8, -.8), (27.6, -3.6)])).items()}
PLAZA = dict(x=0., z=-5.8, rx=9.4, rz=7.0)
STAIR = dict(x=3.2, z0=-13.7, z1=-17.7, wide=3., n=10)
# ---- 물: 북서쪽에서 들어와 축대에서 한 번 떨어지고, 못을 거쳐 남서쪽으로 나간다
WET = 1.25; FALLZ = -13.65
UPPER = [(-33.4, -60), (-31.6, -50), (-30.2, -41.5), (-29.6, -34), (-28.8, -27), (-28.2, -20.6), (-28.0, -14.0)]
LOWER = [(-28.05, -13.2), (-28.6, -9.4), (-27.4, -5.2), (-24.4, -2.2), (-21.6, -.2), (-21.6, 2.0), (-24.4, 5.0), (-28.2, 6.6), (-33, 9.2), (-40, 11.8), (-54, 14)]
POND = dict(x=-20.9, z=-.7, rx=4.1, rz=2.5, y=-.52)
def brook():
    """개울의 [x z 물 높이]와 떨어지는 자리 [x z 위 아래 흐르는 쪽]"""
    def run(p, y0, y1): p = np.array(smooth(p, 6), float); q = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; a = np.arange(0, q[-1], .35); return np.interp(a, q, p[:, 0]), np.interp(a, q, p[:, 1]), np.interp(a, [0, q[-1]], [y0, y1])
    a, b = run(UPPER, TOP - .10, TOP - .42), run(LOWER, -.50, -.62); up = [(float(x), float(z), float(y)) for x, z, y in zip(*a)]; low = [(float(x), float(z), float(y)) for x, z, y in zip(*b)]; return up + low, [[round(up[-1][0], 3), FALLZ, round(up[-1][2], 3), round(low[0][2], 3), 0., 1.]]
FLOW, FALLS = brook(); RIVER = [p[:2] for p in FLOW]; DEEP = [p[2] for p in FLOW]
BRIDGE = dict(bbridge=dict(x=-28.1, z=6.5, long=5.2, wide=1.8, turn=31, y=.02, rise=.42)); FREE = dict(bbridge=.70)
# ---- 집: 앞 벽 한가운데가 아니라 몸채의 가운데. body 벽의 너비와 깊이, roof 지붕의 너비와 깊이
def H(ko, x, z, face, body, roof, eave, ridge, **more): return dict(ko=ko, x=x, z=z, face=face, body=body, roof=roof, eave=eave, ridge=ridge, **more)
HOUSE = dict(
    weaver=H('죽세공방', -9.3, -10.3, 42, (6.2, 4.0), (7.9, 5.6), 2.35, 4.7, role='shop'), forge=H('무쇠 할머니 대장간', 10.0, -10.3, -40, (6.7, 4.3), (7.9, 5.7), 2.55, 5.6, role='smith'),
    loft=H('다락 창고', -10.7, 1.7, 80, (4.4, 3.3), (6.2, 5.2), 3.2, 5.2, role='store'), bapjip=H('대통밥집', -19.5, -8.9, 6, (7.0, 3.6), (8.7, 5.3), 2.3, 4.4, role='rest'),
    wangdae=H('왕대 어른 집', -16.2, -20.7, 15, (8.96, 5.46), (10.1, 6.9), 3.3, 5.9, y=TOP, role='chief'), pierced=H('대에 먹힌 집', 21.4, -9.6, -12, (4.7, 3.2), (6.4, 4.9), 2.1, 4.1),
    hut=H('일꾼 집', 28.6, -9.8, -9, (4.1, 2.9), (5.6, 4.5), 2.0, 3.8), waterhouse=H('물 위의 정자', -28.2, -20.8, 42, (4.1, 4.1), (5.2, 5.2), 3.0, 5.1, y=TOP), tower=H('망루', 26.4, -18.6, -24, (3.7, 3.7), (3.8, 3.8), 5.6, 7.2),
    portal=H('순간이동 문', 11.0, .3, -78, (5., 2.6), (5., 2.6), 3., 3.6), board=H('게시판', 3.9, 8.5, -94, (3.4, .6), (3.4, 1.4), 2.2, 3.1))
def before(k, out=1., side=0.):
    """집 앞 벽에서 밖으로 out, 오른쪽으로 side 만큼 간 자리"""
    o = HOUSE[k]; f, t = axis(o['face']); d = o['body'][1] / 2 + out; return o['x'] + f[0] * d + t[0] * side, o['z'] + f[1] * d + t[1] * side
def local(k, x, z):
    """집 모형 안의 자리(칸) → 마당의 자리"""
    o = HOUSE[k]; f, t = axis(o['face']); return o['x'] + (t[0] * x + f[0] * z) * .025, o['z'] + (t[1] * x + f[1] * z) * .025
# ---- 사람: 누가 어디에 서서 어디를 보는지
FOLK = {}
"""room 몸과 바닥에 놓은 물건이 막는 자리: [옆, 앞, 반지름(m)]. 옆과 앞은 그 사람 모형의 칸"""
def folk(id, ko, at, face, tall, y=0., **more): FOLK[id] = dict(ko=ko, x=round(float(at[0]), 3), z=round(float(at[1]), 3), y=y, face=face, tall=tall, **more)
folk('headman', '왕대 어른', (5.9, -11.9), -14, 2.0); folk('forgegran', '무쇠 할머니', before('forge', 1.05, -.4), -40, 1.7, role='smith', room=[[0, 0, .30], [0, 24, .30]]); folk('combwife', '참빗 아주머니', before('weaver', 1.15, .9), 42, 1.22, role='shop', room=[[0, 1, .44], [21, 4, .20], [-22, 1, .20]])
folk('boltman', '빗장 아재', before('loft', 1.5, 1.1), 74, 1.95, role='store'); folk('ricecook', '대통밥집 주인', before('bapjip', 1.35, .3), 14, 1.68); folk('piper', '가락이', (-16.6, .6), -60, 1.35, room=[[0, 1, .44]])
folk('collier', '숯장이', (21.9, 1.5), -60, 1.85, room=[[0, 0, .26], [0, 33, .32], [-15, 33, .14], [15, 34, .16]]); folk('digger', '죽순 캐는 이', (-7.2, 9.3), 150, 1.2, room=[[0, 2, .34], [0, 22, .22], [18, 9, .22]]); folk('stilts', '마디', (5.2, -2.4), -50, 1.48); folk('rider', '두리', (4.3, -4.0), -20, 1.35); folk('basketman', '소쿠리 장수', (-3.5, 9.6), 120, 1.75, room=[[0, 0, .28], [0, -20, .36]])
S, BOX, ROUND, LAMP, WARM, WING = {}, [], [], [], [], []
def put(n, x, z, a=0., s=1., y=None): S.setdefault(n, []).append([round(float(x), 3), round(float(z), 3), round(float(rad(a)), 3), round(float(s), 3)] + ([] if y is None else [round(BASE + float(y), 3)]))
def solid(x, z, r): ROUND.append([round(float(x), 2), round(float(z), 2), round(float(r), 2)])
def block(x, z, w, d, face=0.): BOX.append([round(float(x), 3), round(float(z), 3), round(w / 2, 3), round(d / 2, 3), face])
_seen = {}
def along(X, Z, pts, vals=None, reach=9.):
    """꺾은줄까지의 거리와, 가장 가까운 자리의 값"""
    big = np.size(X) > 1e5; key = (id(pts), id(vals))
    if big and key in _seen: return _seen[key]
    best = np.full(np.shape(X), 99.); val = np.zeros(np.shape(X)); val[:] = vals[0] if vals else 0
    for i, ((ax, az), (bx, bz)) in enumerate(zip(pts, pts[1:])):
        q = np.s_[max(0, int((min(ax, bx) - reach - X0) / C)):max(0, int((max(ax, bx) + reach - X0) / C)), max(0, int((min(az, bz) - reach - Z0) / C)):max(0, int((max(az, bz) + reach - Z0) / C))] if big else np.s_[...]
        x, z = X[q], Z[q]; dx, dz = bx - ax, bz - az; k = np.clip(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz + 1e-9), 0, 1); d = np.hypot(x - ax - k * dx, z - az - k * dz); m = d < best[q]; best[q] = np.where(m, d, best[q])
        if vals is not None: val[q] = np.where(m, vals[i] + (vals[i + 1] - vals[i]) * k, val[q])
    if big: _seen[key] = best, val
    return best, val
# ---- 높은 터: 앞은 축대로 똑 떨어지고, 동쪽 끝은 비탈로 내려간다
JOG = -12.; EASTEND = 12.9; CUT = -29.6
front = lambda x: np.where(x < JOG, FALLZ, -15.5)
slope = lambda x: 1 - s3(x, EASTEND, 21.)
def inside(X, Z): return front(X) - Z
def terrace(X, Z):
    i = inside(X, Z); wall = (i > 0) * 1.; bank = s3(i, -1.5, .9); west = s3(i, -2.4, .6); return TOP * np.where(X > EASTEND, slope(X) * bank, np.where(X < CUT, west, wall))
POOLS = lambda X, Z: (np.hypot((X - POND['x']) / POND['rx'], (Z - POND['z']) / POND['rz']) - 1) * POND['rz']
def water(X, Z):
    """[물가까지의 거리(물속은 음수), 물 높이]"""
    u, yu = along(X, Z, UP_, UPY, 7.); v, yv = along(X, Z, LOW_, LOWY, 7.); u = np.where(Z > FALLZ + .05, 99., u); v = np.where(Z < FALLZ - .05, 99., v); d = np.minimum(u, v) - WET; y = np.where(u < v, yu, yv); p = POOLS(X, Z); return np.minimum(d, p), np.where(p < d, POND['y'], y)
_n = sum(z < FALLZ for _, z, _ in FLOW); UP_, LOW_ = RIVER[:_n] + [(RIVER[_n - 1][0], FALLZ)], [(RIVER[_n][0], FALLZ)] + RIVER[_n:]; UPY, LOWY = DEEP[:_n] + [DEEP[_n - 1]], [DEEP[_n]] + DEEP[_n:]
def roads(X, Z): return np.minimum.reduce([along(X, Z, p)[0] - w / 2 for w, p in ROAD.values()])
YARDS = [(before('weaver', 1.9), 3.3, 1.9, 42), (before('forge', 1.6), 3.6, 1.9, -40), (before('loft', 1.8), 2.2, 1.9, 80), (before('bapjip', 1.9), 4.0, 1.5, 6), (before('wangdae', 2.2), 3.8, 1.3, 15), ((24.0, .2), 5.4, 3.1, 0), (before('portal', 1.6), 2.0, 1.8, -78), ((-2.5, -19.0), 3.4, 1.7, 0), ((8.9, -18.7), 3.0, 2.2, 0)]
def way(X, Z, wob=0.):
    """맨흙까지의 거리(안쪽은 음수): 길, 마당, 집 앞"""
    p = PLAZA; d = (np.hypot((X - p['x']) / p['rx'], (Z - p['z']) / p['rz']) - 1) * p['rz'] - .30 * wob
    for w, pts in ROAD.values(): d = melt(d, along(X, Z, pts)[0] - w / 2 - .15 * wob, 1.1)
    for (x, z), a, b, f in YARDS: fr, t = axis(f); u, v = ((X - x) * t[0] + (Z - z) * t[1]) / a, ((X - x) * fr[0] + (Z - z) * fr[1]) / b; d = melt(d, (np.hypot(u, v) - 1) * min(a, b) - .22 * wob, .9)
    return d
MOUND = [(-7.6, 9.6, 5, 4, .35), (9.4, 9.0, 5.4, 4.4, .55), (-22.6, 15.4, 7, 5, .9), (17.4, 9.6, 7, 5, .9), (27.5, 8.6, 6, 5, .8), (-33, -8, 5, 7, .9), (30.6, -14.6, 4, 4, .5)]
def height(X, Z, noise=0.):
    south = 2.7 * s3(Z, 9.5, 28) + np.clip(Z - 28, 0, 20) * .07; h = np.zeros(np.shape(X)) + south
    for x, z, a, b, k in MOUND: h = h + k * np.exp(-((X - x) / a) ** 2 - ((Z - z) / b) ** 2)
    near = roads(X, Z); k = s3(near, .2, 2.0); flat = south + 0 * X; h = flat + (h - flat) * k + noise; t = terrace(X, Z); north = np.clip(-29 - Z, 0, 24) * .09; h = np.maximum(h * (1 - t / TOP), 0) + t + north * s3(near, .5, 4.)
    d, y = water(X, Z); steep = np.where(Z < FALLZ, 3.2, 1.35); bank = y + .04 + np.clip(d, 0, 9) * steep; bed = y - .46 * np.clip(-d / .6, .25, 1); h = np.where(d < 0, np.minimum(h, bed), np.minimum(h, np.maximum(bank, y + .08)))
    b = STAIR; on = (np.abs(X - b['x']) < b['wide'] / 2 + .05) & (Z < b['z0']) & (Z > b['z1']); return np.where(on, np.minimum(TOP, (np.floor((b['z0'] - Z) / .4 + 1e-6) + 1) * .2), h)
def deck(X, Z):
    h = np.full(np.shape(X), -99.)
    for b in BRIDGE.values(): d, t = axis(b['turn']); u = (X - b['x']) * d[0] + (Z - b['z']) * d[1]; v = (X - b['x']) * t[0] + (Z - b['z']) * t[1]; k = np.clip(np.abs(u) / (b['long'] / 2), 0, 1); h = np.where((np.abs(u) < b['long'] / 2 + .05) & (np.abs(v) < b['wide'] / 2), np.maximum(h, b['y'] + b['rise'] * (1 - k ** 2)), h)
    return h
GROVES = ('cane_a', 'cane_b', 'cane_c', 'cane_d', 'oldcane', 'thicket_a', 'thicket_b')
def ground():
    r = np.random.default_rng(8); x = X0 + (np.arange(NX) + .5) * C; z = Z0 + (np.arange(NZ) + .5) * C; X, Z = np.meshgrid(x, z, indexing='ij'); g = lambda s: (lambda a: (a - a.mean()) / a.std())(nd.gaussian_filter(r.random((NX, NZ)), s / C)); n1, n2, n4 = g(2.1), g(.8), g(4.8); d = way(X, Z, n2); w, _ = water(X, Z); e = edge(X, Z)
    h = height(X, Z, (n1 * .020 + n4 * .06) * np.clip(d / 1.5, 0, 1) * np.clip(w / 1.5, 0, 1) + np.clip(e - .97, 0, 1) * 9 * (1 - np.clip(1 - d / 3, 0, 1)) * np.clip(w / 4, 0, 1)); st = STAIR
    for a, c, p, q, f in BOX:                       # 집과 큰 물건 밑은 판판하게
        fr, t = axis(f); u, v = (X - a) * t[0] + (Z - c) * t[1], (X - a) * fr[0] + (Z - c) * fr[1]; m = (np.abs(u) < p + .25) & (np.abs(v) < q + .25) & ((inside(X, Z) > 0) == (inside(np.array(a), np.array(c)) > 0)) & (w > .1) & ~((np.abs(X - st['x']) < 2.2) & (Z < st['z0'] + .2) & (Z > st['z1'] - .2)); h[m] = np.median(h[m]) if m.any() else 0
    many = lambda a: a.reshape(NX // 2, 2, NZ // 2, 2).mean((1, 3)).repeat(2, 0).repeat(2, 1); out = (many(e) > 1.03) & (many(d) > .5) & (many(w) > 1.); h = np.where(out, np.round(many(h) / .2) * .2, h)
    house = np.full(X.shape, 9.)
    for k, o in HOUSE.items():
        if k in ('waterhouse', 'tower', 'portal', 'board'): continue
        fr, t = axis(o['face']); u, v = np.abs((X - o['x']) * t[0] + (Z - o['z']) * t[1]) - o['body'][0] / 2, np.abs((X - o['x']) * fr[0] + (Z - o['z']) * fr[1]) - o['body'][1] / 2; house = np.minimum(house, np.hypot(np.maximum(u, 0), np.maximum(v, 0)))
    cane = np.full(X.shape, 9.)
    for k in GROVES:
        for a in S.get(k, ()): i0, i1, j0, j1 = [int(np.clip(v, 0, m)) for v, m in (((a[0] - 5.5 - X0) / C, NX), ((a[0] + 5.5 - X0) / C, NX), ((a[1] - 5.5 - Z0) / C, NZ), ((a[1] + 5.5 - Z0) / C, NZ))]; q = np.s_[i0:i1, j0:j1]; cane[q] = np.minimum(cane[q], np.hypot(X[q] - a[0], Z[q] - a[1]) / (1.6 if 'thick' in k else 1.))
    # 낙엽 값: 대 밑은 댓잎, 물가와 축대 위의 뜰은 이끼(-1.2 아래)
    dry = 1.9 * np.clip(1.25 - cane / 3.4, 0, 1.1) + n4 * .30 + n1 * .30 + n2 * .22 - .55 + (e - .9) * 2.; green = np.maximum.reduce([np.clip(1 - w / 2.6, 0, 1) * 1.5, 1.35 * np.exp(-((X + 13) / 9) ** 2 - ((Z + 22) / 5) ** 2), 1.2 * np.exp(-((X - 9) / 5.5) ** 2 - ((Z + 21.5) / 4) ** 2), 1.1 * np.exp(-((X + 7.6) / 4.6) ** 2 - ((Z - 9.4) / 3.4) ** 2), .9 * np.exp(-((X - 9) / 4.8) ** 2 - ((Z - 8.6) / 3.6) ** 2)]) + n1 * .34 + n4 * .22 + n2 * .16
    leaf = np.where(green > .62, np.minimum(dry, -.9 - 1.9 * (green - .62)), dry); leaf = np.clip(leaf - np.clip(1 - d / .7, 0, 1) * .6 * (leaf > 0), -2, 2)
    s = 1 + n1 * .045 + n4 * .06; s = np.minimum(s, 1 - np.clip(1 - house / .7, 0, 1) ** 1.4 * .45); s = np.where(w < .25, .60 + .40 * np.clip(w / .25, 0, 1), s); s = s * (1 - .16 * np.clip(1 - cane / 2.2, 0, 1))
    for p, q, k in ROUND: s = np.minimum(s, 1 - np.clip(1 - (np.hypot(X - p, Z - q) - k) / .5, 0, 1) ** 1.4 * .4)
    i = inside(X, Z); s = np.where((X < EASTEND) & (X > CUT) & (i < 0) & (i > -1.1) & (w > .1), s * (1 - .34 * (1 + i / 1.1) ** 1.3), s)          # 축대 밑의 그늘
    rut = np.zeros(X.shape)
    for k in ('south', 'east', 'west'): a, _ = along(X, Z, ROAD[k][1]); rut = np.maximum(rut, np.clip(1 - np.abs(np.abs(a + n2 * .04) - .56) / .5, 0, 1) * np.clip(1.3 - np.maximum(0, 9.5 - np.hypot(X - PLAZA['x'], Z - PLAZA['z'])) / 2, 0, 1))
    rut *= np.clip(-d / .16, 0, 1) * .8; rut -= .18 * np.clip(-n1 - 1.2, 0, 1)
    over = deck(X, Z); walk = np.maximum(h, over); stop = e > 1; wet = w < .12
    for k, q in BRIDGE.items(): f, t = axis(q['turn']); u, v = (X - q['x']) * f[0] + (Z - q['z']) * f[1], (X - q['x']) * t[0] + (Z - q['z']) * t[1]; on = np.abs(u) < q['long'] / 2 + .5; wet &= ~(on & (np.abs(v) < FREE[k])); stop |= on & (np.abs(np.abs(v) - FREE[k] - .10) < .10) & (np.abs(u) < q['long'] / 2 - .1)
    steps = (np.abs(X - st['x']) < 1.5) & (Z < st['z0'] + .1) & (Z > st['z1'] - .15)
    for ax in (0, 1): stop |= (np.abs(np.roll(walk, -1, ax) - np.roll(walk, 1, ax)) > .36) & ~steps
    stop |= wet
    for a, c, p, q, f in BOX: fr, t = axis(f); stop |= (np.abs((X - a) * t[0] + (Z - c) * t[1]) < p) & (np.abs((X - a) * fr[0] + (Z - c) * fr[1]) < q)
    for a, c, k in ROUND: stop |= np.hypot(X - a, Z - c) < k
    for a, c, f in WING: stop |= (np.abs(X - a) < .35) & (np.abs(Z - c) < 1.1)
    wall = (nd.distance_transform_edt(~stop) - nd.distance_transform_edt(stop)) * C; wall -= np.sign(wall) * C / 2
    return X, Z, h, walk, np.stack([128 + d * 80, 128 + leaf * 60, s * 128, rut * 255]), wall, d, w, house, e, cane, leaf

# ---- 놓기
at = lambda x, z: float(height(np.array([x]), np.array([z]))[0])
def lamps():
    def post(x, z, a, s=1.): y = at(x, z); put('lampb', x, z, a, s); solid(x, z, .2); d, t = axis(a); WARM.append([round(float(x + t[0] * .6 * s), 2), round(BASE + y + 1.9 * s, 2), round(float(z + t[1] * .6 * s), 2), 1.5, .8])
    def stone(x, z, a=0., s=1.): y = at(x, z); put('stonelamp', x, z, a, s); solid(x, z, .36 * s); LAMP.append([round(float(x), 2), round(BASE + y + 1.12 * s, 3), round(float(z), 2), 1.0, .8, .62 * s])
    for x, z, a in ((3.0, 5.4, 200), (-2.8, 5.4, 20), (8.4, -4.9, 250), (-13.4, -7.0, 20), (14.6, -6.2, 200), (-13.9, 3.6, 70), (17.8, -14.6, 200), (29.8, -2.0, 160), (-19.8, 8.6, 30), (-24.4, -15.6, 200), (6.4, -16.9, 160), (20.2, 2.6, 30), (.3, 20.6, 30), (3.8, 26.4, 200)): post(x, z, a)
    for x, z, s in ((1.0, -12.9, 1.), (5.5, -12.9, 1.), (-11.2, -16.9, .95), (6.6, -19.6, 1.), (12.0, -19.8, 1.), (-16.6, -4.1 + 1.0, .9), (-24.9, 2.6, .95), (-5.0, 8.2, .9), (19.0, -21.2, .95), (24.6, -25.0, .95)): stone(x, z, x * 31 % 360, s)
def props():
    for k in ('weaver', 'forge', 'loft', 'bapjip', 'wangdae', 'pierced', 'hut'): o = HOUSE[k]; put(k, o['x'], o['z'], o['face'], 1., o.get('y')); block(o['x'], o['z'], *o['body'], o['face'])
    for k in ('tower', 'portal', 'board', 'waterhouse'): o = HOUSE[k]; put(k, o['x'], o['z'], o['face'], 1., o.get('y'))
    # 집마다 밖으로 나온 것
    def jut(k, x0, x1, z0, z1): (a, b), (c, d) = local(k, (x0 + x1) / 2, (z0 + z1) / 2), (x1 - x0, z1 - z0); block(a, b, c * .025, d * .025, HOUSE[k]['face'])
    jut('weaver', -124, 46, 80, 134); [solid(*local('weaver', x, 133), .14) for x in (-118, 118)]; jut('bapjip', -2, 142, 70, 102); jut('bapjip', -142, -30, 70, 84); jut('wangdae', 4, 44, 106, 148)
    for x in (-84, 84): jut('loft', x - 8, x + 8, 66, 108)
    jut('loft', 26, 52, 66, 138); o = HOUSE['tower']; [solid(*local('tower', x, z), .28) for x in (-62, 62) for z in (-62, 62)]; jut('tower', 8, 36, 62, 100); o = HOUSE['board']; block(o['x'], o['z'], 3.4, .5, o['face']); o = HOUSE['portal']; [solid(*local('portal', x, 0), .95) for x in (-70, 70)]; block(o['x'], o['z'], 2.6, .3, o['face'])
    # 쇠부리 가마: 높은 터 한가운데. 쇳물은 도랑을 타고 축대의 미끄럼돌로 내려와 마당의 거푸집에 고인다
    K = -2.5, -21.0; put('kiln', *K, 0, 1., TOP); put('kiln_side', K[0] + 2.45, K[1], 0, 1., TOP); put('kiln_side', K[0] - 2.45, K[1], 180, 1., TOP); block(K[0], K[1], 12.7, 3.0); put('gutter', K[0], -17.45, 0, 1., TOP); put('chute', K[0], -15.78, 0, 1., 0); put('moulds', K[0], -12.05, 0, 1., 0); block(K[0], -14.5, 1.3, 2.6); block(K[0], -12.05, 3.1, 1.9)
    put('bellows', K[0], -24.7, 180, 1., TOP); block(K[0], -24.7, 4.6, 2.5); put('hoist', 7.4, -24.6, 24, 1.); solid(7.4, -24.6, 1.0)
    for n, x, z, a, r in (('ore', -8.2, -24.3, 20, .95), ('charcoal', 3.2, -24.9, -14, 1.), ('ore', -10.4, -23.2, 80, .9), ('ingots', .9, -12.0, 12, .72), ('slag', -5.0, -12.9, 30, .6), ('ingots', 5.0, -22.6, 40, .72)): put(n, x, z, a); solid(x, z, r)
    # 당산대와 그 앞의 제단
    put('oldcane', 9.4, -21.6, 0, 1.); solid(9.4, -21.4, 1.55); put('jedan', 9.1, -18.9, 0, 1.); block(9.1, -18.9, 1.5, .8)
    # 축대: 2m 짜리 돌벽. 계단과 미끄럼돌, 폭포 자리는 비운다
    k = 0; b = STAIR
    def wall(x0, x1, z):
        nonlocal k
        n = max(1, round((x1 - x0) / 2.)); w = (x1 - x0) / n
        for i in range(n): put('ledge_' + 'ab'[k % 2], x0 + w * (i + .5), z, 0, w / 2. * 1.003, TOP - 2.0 * w / 2. + .02); k += 1
    wall(JOG, b['x'] - 1.92, -15.5); wall(b['x'] + 1.92, EASTEND + .6, -15.5); wall(-26.7, JOG + .3, FALLZ); put('ledge_a', JOG + .05, -14.6, 90, .98, .02)
    for s in (-1, 1): x = b['x'] + s * 1.93; put('ledge_' + 'ab'[s > 0], x, -16.6, -90 * s, 1., 0.); WING.append([round(x, 2), -16.6, 0])
    put('bsteps', b['x'], (b['z0'] + b['z1']) / 2, 0, 1., 0)
    for x in np.arange(-10.7, .2, 2.44): (abs(x + 2.5) > 1.7) and (put('lattice', x, -15.72, 0, 1., TOP + .16), block(x, -15.72, 2.4, .25))
    for x in (6.6, 9.04, 11.48): put('lattice', x, -15.72, 0, 1., TOP + .16); block(x, -15.72, 2.4, .25)
    for x in np.arange(-25.2, -12.6, 2.44): put('lattice', x, FALLZ - .2, 0, 1., TOP + .16); block(x, FALLZ - .2, 2.4, .25)
    # 대문과 담
    put('bgate', 0, 12.8, 0); [solid(s * 2.15, 12.8, .42) for s in (-1, 1)]; [block(s * 2.65, 12.8, .7, .4) for s in (-1, 1)]
    for s in (-1, 1):
        for i, (x, z, a) in enumerate(((4.4, 12.9, 3), (7.35, 13.3, 12), (10.2, 14.2, 22))): put('mudwall' + ('' if i % 2 else '_b'), s * x, z, -s * a); block(s * x, z, 3.1, .5, -s * a)
    # 물구멍 담: 개울이 담 밑을 지난다
    x, z = -29.6, -33.4; put('wallhole', x, z, 6, 1., TOP - .1); block(x - 2.0, z, 1.3, .6, 6); block(x + 2.0, z, 1.3, .6, 6)
    for i, (dx, dz, a) in enumerate(((-4.1, .2, 2), (-7.0, -.2, -8), (4.1, -.3, 6), (7.0, -.9, 14), (9.8, -1.8, 20))): put('mudwall' + ('' if i % 2 else '_b'), x + dx, z + dz, a, 1., None); block(x + dx, z + dz, 3.1, .5, a)
    for b in BRIDGE: put(b, BRIDGE[b]['x'], BRIDGE[b]['z'], BRIDGE[b]['turn'], 1., BRIDGE[b]['y'])
    # 물을 나르는 대홈통과 통방아
    put('runnel', -26.5, -12.5, 23, 1., 1.32); put('tipper', -25.45, -9.75, -162); block(-25.3, -9.3, 1.4, 3.1, -162)
    # 목책과 목책 문
    G = 21.5, -24.2; f, t = axis(-24); put('pgate', *G, -24); [solid(G[0] + t[0] * s * 2.1, G[1] + t[1] * s * 2.1, .7) for s in (-1, 1)]
    for i, u in enumerate((-10.4, -7.3, -4.2, 4.2, 7.3, 10.4)): x, z = G[0] + t[0] * u, G[1] + t[1] * u; put('palis' + ('' if i % 2 else '_b'), x, z, -24); block(x, z, 3.1, .5, -24)
    # 대에 먹힌 집: 지붕을 뚫고 선 대 (works.HOLE)
    x, z = local('pierced', 34, -6); put('cane_d', x, z, 20, 1., 0); put('crown_d', x, z, 20, 1., 0)
    # 마당과 길가의 살림
    for n, x, z, a, r in (('strips', -5.0, -10.9, 40, 0), ('hatrack', -13.0, -11.6, 62, 0), ('workmat', -6.2, -6.9, 42, .55), ('bundle_b', -11.9, -6.6, 108, 0), ('bundle', 17.9, .6, 74, 0), ('bundle_b', 18.8, 1.5, 70, 0), ('heap', 26.4, .6, 20, .8), ('lean', 30.6, -7.2, -20, 0), ('charcoal', 23.6, 1.6, 10, 1.05), ('heap', 24.9, -5.9, 200, .8), ('bundle', 24.2, -11.6, 12, 0), ('strips', 30.6, .4, -40, 0), ('workmat', 21.6, .2, 30, .55),
        ('bench', -16.6, -5.9 + .4, 4, 0), ('bench', -20.0, -5.4, -6, 0), ('bench', -22.4, -5.6, 8, 0), ('jars', -14.4, -7.6, 82, 0), ('sacks', -8.4, 4.2, 30, .55), ('crates', -7.9, -.3, 74, .5), ('bundle_b', -12.6, 4.9, 170, 0), ('cart', 14.4, 2.2, 32, 0), ('bench', 7.0, 5.4, -20, 0)):
        put(n, x, z, a); size = dict(strips=(2.8, .35), hatrack=(2.5, .4), bundle=(3.8, .9), bundle_b=(3.2, .9), lean=(2.9, 1.3), bench=(1.8, 1.1), jars=(3.1, 1.1), cart=(1.3, 2.3))
        solid(x, z, r) if r else block(x, z, *size[n], a)
    for x, z, a in ((-10.7, 7.4, 4), (-8.1, 7.6, -6), (-5.5, 7.2, -12), (-12.6, 9.0, 74)): put('wicker' + ('' if x < -8 else '_b'), x, z, a); block(x, z, 2.5, .25, a)          # 죽순밭 울타리
    lamps()
RULE = dict(cane_a=1.25, cane_b=1.25, cane_c=1.25, cane_d=.5, maple=.30, persimmon=.34, rock_d=.95, rock_e=.58, rock_f=.95)
def woods():
    r = np.random.default_rng(29); T = []; one = lambda f, x, z: f(np.array([x]), np.array([z]))
    def plant(n, x, z, s=1., a=None):
        a = r.random() * 360 if a is None else a; put(n, x, z, a, s); T.append((x, z, 1.7 if n.startswith('cane') else .9)); solid(x, z, RULE[n] * s)
        if n.startswith('cane'): put(n.replace('cane', 'crown'), x, z, a, s)
    # 손으로 놓은 것: 마을 안의 대무리, 붉은 단풍과 감나무, 바위
    for n, x, z, s in (('cane_a', -14.6, -12.0 + .2, .96), ('cane_b', 14.4, -12.9, 1.), ('cane_c', 17.6 + 1.2, -12.6, .98), ('cane_b', 24.8, -13.2, 1.02), ('cane_a', 21.4, -13.8, 1.04), ('cane_c', 6.2, 10.6, 1.), ('cane_a', 10.6, 11.2, 1.05), ('cane_b', -6.2 - .4, 11.4, .98), ('cane_c', -11.8, 11.6, 1.03), ('cane_b', -16.4, 10.6, 1.), ('cane_a', 14.8, 6.8, 1.), ('cane_c', -22.6, -13.0 + .9, .9), ('cane_b', 14.2, -22.4, 1.), ('cane_c', -24.0, -24.8, 1.02), ('cane_a', -10.2, -28.6, 1.04), ('cane_b', 12.6, -26.2, 1.02), ('cane_c', 32.6, -11.6, 1.), ('cane_b', -31.6, -11.2, 1.05), ('cane_a', -32.2, -4.4, 1.), ('cane_c', 31.2, 2.8, 1.03)): plant(n, x, z, s)
    for n, x, z, s in (('persimmon', 9.6, 5.9, 1.12), ('persimmon', -24.9, -14.9 - 2.2, 1.1), ('maple', -13.6, -19.4 + .4, 1.0), ('maple', 13.4, -6.9 - .5, .92), ('maple', -18.6, 4.4, 1.05), ('maple', 27.6, 5.0, 1.1), ('maple', -4.6, -28.0, 1.1)): plant(n, x, z, s)
    for n, x, z, s in (('rock_d', -24.9, 1.2, .9), ('rock_e', -16.0, -.4, 1.), ('rock_f', -17.5, 2.6, .9), ('rock_d', -26.2, -3.0, .8), ('rock_e', -25.6, -6.6, .9), ('rock_d', -30.1, -12.6, 1.5), ('rock_f', -25.9, -12.5 + .2, 1.1), ('rock_d', -31.4, -14.6, 1.7), ('rock_e', 14.2, -15.4, 1.5), ('rock_d', 15.0, -16.2, 1.1), ('rock_f', 14.6, -14.6, .8), ('rock_d', 12.6, 7.4, .9), ('rock_e', 5.9, 6.6, .9), ('rock_f', 20.2, 5.8, 1.), ('rock_d', 33.0, -7.2, 1.1), ('rock_e', 18.6, -23.2, 1.), ('rock_d', -6.9, 17.0, 1.), ('rock_e', 5.9, 18.2, 1.1), ('rock_d', -33.0, -2.2, 1.1), ('rock_f', -31.6, 1.0, 1.), ('rock_d', -21.6, -25.4, 1.)): plant(n, x, z, s)
    # 대나무 굴길: 길을 따라 양쪽의 대가 맞닿아 휘었다
    P = np.array(ROAD['south'][1]); q = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; z_at = lambda v: np.interp(-v, -P[::1, 1], q); k = 0
    for z in np.arange(17.2, 41.5, 2.75):
        s = float(z_at(z)); x = np.interp(s, q, P[:, 0]); a = np.interp(s + .5, q, P[:, 0]) - np.interp(s - .5, q, P[:, 0]); b = np.interp(s + .5, q, P[:, 1]) - np.interp(s - .5, q, P[:, 1]); t = float(np.degrees(np.arctan2(-a, -b))); n = 'ab'[k % 2]; y = at(x, z) - .12; put('arch_' + n, x, z, t, 1.04, y); put('arch_leaf_' + n, x, z, t, 1.04, y); f, u = axis(t); k += 1
        for sd in (-1, 1): block(x + u[0] * sd * 2.05, z + u[1] * sd * 2.05, .9, 2.9, t)
    near = lambda x, z, d: all(np.hypot(x - a, z - b) > d + g for a, b, g in T); k = 0; houses = [(o['x'], o['z'], max(o['roof']) / 2) for o in HOUSE.values()]; A = np.array(ROUND)
    def free(x, z, wide): return one(way, x, z)[0] > wide and one(water, x, z)[0][0] > 1.1 + wide * .4 and all(np.hypot(x - a, z - b) > c + 1.7 for a, b, c in houses) and not (abs(x - STAIR['x']) < 3.6 and -19 < z < -11) and not (abs(z - front(np.array(x))) < 1.7 and -31 < x < 14) and np.hypot(x + 2.5, z + 21) > 8. and np.hypot(x - 9.4, z + 21.4) > 3.6
    for ring, gap, most in (((.80, 1.02), 1.95, 78), ((1.0, 1.24), 1.75, 110)):
        n = 0
        for i in range(30000):
            x, z = X0 + 1 + r.random() * (X1 - X0 - 2), Z0 + 1 + r.random() * (Z1 - Z0 - 2); e = edge(x, z)
            if not ring[0] < e < ring[1] or not near(x, z, gap) or not free(x, z, 2.3 if e < 1 else 2.6): continue
            plant('cane_' + 'abc'[k % 3], x, z, .94 + r.random() * .20); k += 1; n += 1
            if n >= most: break
    n = 0
    for i in range(6000):          # 서쪽 길과 개울이 나란히 나가는 둔덕에도
        x, z = -46 + r.random() * 10, -14 + r.random() * 28
        if n < 16 and near(x, z, 1.55) and free(x, z, 1.5): plant('cane_' + 'abc'[k % 3], x, z, .94 + r.random() * .20); k += 1; n += 1
    # 벼랑과 먼 대숲
    def cliff(n, x, z, a, s, y=None):
        d, t = axis(a); P = [(x + d[0] * 1.6 * s + t[0] * u * 3.9 * s, z + d[1] * 1.6 * s + t[1] * u * 3.9 * s) for u in (-1, 0, 1)]; low = float(height(np.array([p[0] for p in P]), np.array([p[1] for p in P])).min()); put(n, x, z, a, s, min(low - .7, 99 if y is None else y))
    c = 0
    for x, z, a, s in ((-20.5, -41.5, 6, 1.35), (-12.2, -43.4, -4, 1.5), (-3.4, -42.4, 8, 1.35), (5.6, -44.0, -6, 1.55), (14.4, -42.2, 4, 1.4), (-40.4, -41.0, 34, 1.5), (39.0, -40.4, -36, 1.5), (-43.6, -24.0, 82, 1.4), (-43.0, -14.6, 96, 1.5), (43.4, -22.0, -84, 1.45), (43.0, -13.6, -92, 1.35), (44.0, 7.4, -96, 1.5), (43.2, 16.6, -84, 1.4), (-44.2, 24.0, 92, 1.45), (40.4, 29.6, -130, 1.5), (-40.6, 33.6, 130, 1.5)): cliff('cliff_' + 'cd'[c % 2], x, z, a, s); c += 1
    def far(n, x, z, a, s): put(n, x, z, a, s, at(min(max(x, X0 + 1), X1 - 1), min(max(z, Z0 + 1), Z1 - 1)) - .4)
    for i in range(38):          # 둘레를 막는 먼 대숲. 길과 물이 나가는 쪽은 터 준다
        a = i / 38 * 6.283 + .08; x, z = np.sin(a) * 45.5 + r.normal() * .9, -5 + np.cos(a) * 44.5 + r.normal() * .9
        if min(one(roads, x, z)[0], one(water, x, z)[0][0]) < 4.2: continue
        far('thicket_' + 'ab'[i % 2], x, z, np.degrees(a) + 180 + r.normal() * 10, 1.05 + r.random() * .3)
    for i in range(11): a = i / 11 * 6.283 + .3; put(('hill_c', 'hill_d')[i % 2], np.sin(a) * 118, -5 + np.cos(a) * 118, np.degrees(a) + 180, .85 + r.random() * .45)
def paving(H):
    """마당의 박석과 길섶의 디딤돌. 땅에 반쯤 묻는다"""
    r = np.random.default_rng(12); n = 0; y = lambda x, z: float(H[int((x - X0) / C), int((z - Z0) / C)])
    def lay(x, z, s):
        nonlocal n
        if any(np.hypot(x - a, z - b) < k + .35 for a, b, k in ROUND) or any(abs((x - a) * np.cos(rad(f)) - (z - b) * np.sin(rad(f))) < p + .3 and abs((x - a) * np.sin(rad(f)) + (z - b) * np.cos(rad(f))) < q + .3 for a, b, p, q, f in BOX): return
        put('gflag_' + 'abcd'[n % 4], x, z, r.random() * 360, s, y(x, z) - .052); n += 1
    def line(pts, sides, gap=.80, skip=0.):
        P = np.array(smooth(pts, 24)); K = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
        for s in np.arange(0, K[-1], gap):
            x, z = np.interp(s, K, P[:, 0]), np.interp(s, K, P[:, 1]); a = np.interp(s + .3, K, P[:, 0]) - x, np.interp(s + .3, K, P[:, 1]) - z; q = np.hypot(*a) or 1
            for o in sides:
                if r.random() < skip: continue
                o += (r.random() - .5) * .16; lay(x - a[1] / q * o + (r.random() - .5) * .1, z + a[0] / q * o, .88 + r.random() * .24)
    line([(0, 13.4), (0, 9), (.1, 4.8), (.1, 1), (.6, -3), (1.9, -7), (2.9, -10.4), (3.2, -13.4)], (-.92, 0, .92)); line([(3.2, -18.1), (5.6, -18.2), (8.8, -18.0)], (0,), .86); line([(3.0, -18.2), (-1, -17.9)], (0,), .86); line([(-4.2, -17.6), (-8.6, -17.2), (-12.6, -16.3), (-14.6, -16.0)], (0,), .86)
    for ring, k in ((3.0, 20), (3.9, 25)):
        for i in range(k): a = i / k * 6.283 + ring; r.random() < .86 and lay(PLAZA['x'] - 3.4 + np.cos(a) * ring, PLAZA['z'] + .4 + np.sin(a) * ring, .9 + r.random() * .2)
def plants(X, Z, d, w, house, e, h, cane, leaf):
    r = np.random.default_rng(37); cloud = lambda n, s: (lambda a: (a - a.min()) / np.ptp(a))(nd.gaussian_filter(r.random((n, n)), s)); clump, tuft = cloud(120, 2.2), cloud(260, 1.9); pick = lambda a, x, z: a[int((x - X0) / (X1 - X0) * (len(a) - 1)), int((z - Z0) / (Z1 - Z0) * (len(a) - 1))]; SR = np.array(ROUND)
    def boxed(x, z): return any(abs((x - a) * np.cos(rad(f)) - (z - b) * np.sin(rad(f))) < p + .2 and abs((x - a) * np.sin(rad(f)) + (z - b) * np.cos(rad(f))) < q + .2 for a, b, p, q, f in BOX) or np.any(np.hypot(SR[:, 0] - x, SR[:, 1] - z) < SR[:, 2] * .8 + .06)
    for kinds, want in ((('sasa_a', 'sasa_b', 'sasa_c'), 420), (('fern_a', 'fern_b'), 300), (('shoot_a', 'shoot_b', 'shoot_c'), 84), (('stubs_a', 'stubs_b'), 70), (('rush_a', 'rush_b', 'rush_c'), 90), (('mgrass_a', 'mgrass_b', 'mgrass_c'), 1250), (('veil_a', 'veil_b'), 16), (('gpebbles',), 40)):
        k = 0; n = kinds[0].split('_')[0]; spots = []
        for i in range(120000):
            x, z = X0 + 3 + r.random() * (X1 - X0 - 6), Z0 + 4 + r.random() * (Z1 - Z0 - 7); i, j = int((x - X0) / C), int((z - Z0) / C); q = e[i, j]; c = cane[i, j]; moss = leaf[i, j] < -1.1; garden = -12 < x < -4.6 and 7.9 < z < 10.8
            if d[i, j] < .25 or w[i, j] < .14 or house[i, j] < .35 or q > 1.06 or abs(h[min(i + 3, NX - 1), j] - h[max(i - 3, 0), j]) > .62: continue
            if n == 'sasa' and not (c < 3.2 and r.random() < .7 or pick(clump, x, z) > .66): continue
            if n == 'fern' and not (moss and r.random() < .6 or w[i, j] < 2. and r.random() < .7 or 1.4 < c < 2.6 and r.random() < .35): continue
            if n == 'shoot' and not (garden and r.random() < .9 or 1.5 < c < 3. and r.random() < .05): continue
            if n == 'stubs' and not (1.5 < c < 3.6 and r.random() < .3): continue
            if n == 'rush' and w[i, j] > 1.1: continue
            if n == 'mgrass' and pick(tuft, x, z) + r.random() * .30 + .14 * (d[i, j] < 1.) + .10 * moss < .60: continue
            if n == 'veil' and not (c < 2.8 and leaf[i, j] > 0): continue
            if garden and n in ('sasa', 'rush', 'veil') or boxed(x, z) or any(abs(x - a) < g and abs(z - b) < g for g in (dict(mgrass=0., shoot=.62, veil=4., gpebbles=2.).get(n, .5),) if g for a, b in spots[-500:]): continue
            spots.append((x, z)); put(kinds[k % len(kinds)], x, z, r.random() * 360, (.85 + r.random() * (.5 if n == 'sasa' else .35)) * (.62 if n == 'veil' else 1.)); k += 1
            if k >= want: break
def place(): [q.clear() for q in (S, BOX, ROUND, LAMP, WARM, WING)]; props(); woods()
def warm():
    out = list(WARM)
    for k, side, out_, up, r, q in (('weaver', -.6, 1.0, 1.4, 1.5, 1.), ('weaver', 1.8, .6, 1.3, 1., .6), ('forge', -.9, .2, 1.2, 2.2, 1.3), ('bapjip', 1.7, 1.0, 1.3, 1.5, .9), ('bapjip', -1.8, .7, 1.1, 1.2, .9), ('wangdae', .2, 1.2, 1.9, 2.2, 1.), ('wangdae', 2.9, 1.0, 1.8, 1.1, .6), ('loft', 0, 1.2, 1.5, 1.1, .6), ('hut', 0, .8, 1.3, 1.3, .8), ('tower', 0, -1.4, 4.9, 1.2, .7), ('waterhouse', 0, -1.2, 2.2, 1.2, .6)): x, z = before(k, out_, side); out.append([round(x, 2), round(BASE + HOUSE[k].get('y', 0) + up, 2), round(z, 2), r, q])
    for s in (-1, 1): out.append([s * 1.3, round(BASE + at(s * 1.3, 13.1) + 2.5, 2), 13.2, 1.7, .9])
    out.append([0, round(BASE + at(0, 13.8) + 3.1, 2), 13.9, 1.5, .8])          # 현판을 비추는 불빛
    return out
ROOFED = ('weaver', 'forge', 'loft', 'bapjip', 'wangdae', 'pierced', 'hut', 'tower', 'waterhouse', 'board', 'bellows')
DAY = dict(top=0x6f9cc4, mid=0xc9dccb, low=0xe9eed6, fog=0xbfd2bd, sun=0xfff3d6, sunK=3.15, sky=0xd6eae0, earth=0x7f8658, hemi=1.52, glow=.26, lift=.30, shade=0x3f5548, fogA=17, fogB=82, rim=0xe6f4c8, rimK=.34)          # 안개 낀 대숲의 한낮
def add(K):
    place(); X, Z, h, walk, field, wall, d, w, house, e, cane, leaf = ground(); byte = lambda a: np.clip(np.round(a), 0, 255).astype(np.uint8); H = byte((h + BASE) / UP); b = STAIR; low = H.copy(); low[(np.abs(X - b['x']) < 1.9) & (Z < b['z0']) & (Z > b['z1'] - .2)] = byte(BASE / UP)          # 돌계단 밑의 흙은 돌 속으로 낮춘다(겹친 면이 깜빡이지 않게)
    paint.pictures(K, ('humus', 'bamfall', 'clay', 'moss')); K.raw('ground.h', low.T.copy()); K.raw('ground.walk', byte((walk + BASE) / UP).T.copy()); K.raw('ground.wall', byte(128 + wall * 50).T.copy()); K.raw('ground.field', byte(field).transpose(0, 2, 1).copy()); plants(X, Z, d, w, house, e, h, cane, leaf); paving(H * UP - BASE)
    print('\n물건', sum(map(len, S.values())), {k: len(v) for k, v in S.items() if len(v) > 24}); line = [[round(float(v), 2) for v in p] for p in FLOW]; P = POND; rows = []
    for x in np.arange(P['x'] - P['rx'] - .3, P['x'] + P['rx'] + .35, .4): u = 1 - ((x - P['x']) / (P['rx'] + .35)) ** 2; u > 0 and rows.append([round(float(x), 2), round(float(P['z'] - (P['rz'] + .35) * u ** .5), 2), round(float(P['z'] + (P['rz'] + .35) * u ** .5), 2)])
    hut = {k: [[0, 0, o['roof'][0] / 2, o['roof'][1] / 2, o['eave'], o['ridge']]] for k, o in HOUSE.items() if k not in ('portal', 'board', 'tower')}; shade = {k + '_roof': [round(min(1., HOUSE[k]['body'][0] / HOUSE[k]['roof'][0] * 1.03), 3), round(min(1., HOUSE[k]['body'][1] / HOUSE[k]['roof'][1] * 1.03), 3)] for k in ROOFED if k in HOUSE and k not in ('tower', 'waterhouse', 'wangdae')}
    # 저절로 움직이는 것(water.js): 연기와 김 [x y z 크기 뭉치의 수 김인지 (불이 돌아온 뒤의 수)], 통방아의 굴대
    def up(k, x, y, z): a, b = local(k, x, z); return [round(float(a), 2), round(BASE + HOUSE[k].get('y', 0) + y * .025, 2), round(float(b), 2)]
    smoke = [[*up('forge', 0, 212, 0), .85, 9, 0], [*up('bapjip', -103, 72, -25), .42, 5, 1], [*up('bapjip', -57, 66, -25), .42, 5, 1], [-2.5, round(BASE + TOP + 4.8, 2), -21.0, 1.25, 0, 0, 12]]
    a, b, f = S['tipper'][0][:3]; tip = [a, round(BASE + at(a, b) + 1.0, 3), b, f]
    K.head['people'], K.head['folk'] = {}, {}
    K.head['land'] = dict(smoke=smoke, tipper=tip, cell=C, up=UP, x=X0, z=Z0, nx=NX, nz=NZ, base=BASE, center=CENTER, radius=RADIUS, put=S, box=[], round=[], slant=BOX, lamp=[[a, b_, c, *q] for a, b_, c, *q in LAMP] + [[-2.5, BASE + TOP + .6, -18.9, 0., 2.6, 0, 0xff8a3c], [-2.5, BASE + .3, -12.2, 0., 1.6, 0, 0xff8a3c]], warm=warm(),
        parts={k: [k, k + '_roof'] for k in ROOFED}, hut=hut, shade=shade,
        veil=dict({k: [max(o['roof']) / 2, 0, max(o['roof']) / 2] for k, o in HOUSE.items() if k not in ('tower',)}, tower=[1.9, 0, 2.], bgate=[2.9, 0, 2.9], pgate=[2.7, 0, 2.7], oldcane=[1.5, 0, 1.5], oldcane_crown=[0, 4.6, 4.2], kiln=[2.5, 0, 2.5], bellows=[2.6, 0, 2.7], hoist=[1.4, 0, 1.4], lampb=[.3, 0, .4], stonelamp=[.4, 0, .45], lean=[1.4, 0, 1.4], cart=[1., 0, 1.], maple=[.36, 2.3, 1.6], persimmon=[.34, 2.2, 1.4], palis=[1.5, 0, 1.5], palis_b=[1.5, 0, 1.5], **{f'cane_{k}': [1.45 if k != 'd' else .6, 0, 1.45 if k != 'd' else .6] for k in 'abcd'}, **{f'crown_{k}': [0, 4.4, 3.2] for k in 'abcd'}, arch_a=[2.5, 0, 2.5], arch_b=[2.5, 0, 2.5], arch_leaf_a=[0, 2.8, 3.1], arch_leaf_b=[0, 2.8, 3.1]),
        near={**{k: [14, 34] for k in ROOFED}, 'gpebbles': [10, 99], 'wangdae': [15, 36], 'bgate': [13, 32], 'kiln': [13, 34], 'kiln_side': [13, 34], 'portal': [14, 34], 'oldcane': [14, 34], 'oldcane_crown': [13, 32], 'bbridge': [13, 34], 'wallhole': [13, 34], 'mudwall': [10, 28], 'mudwall_b': [10, 28], 'ledge_a': [10, 28], 'ledge_b': [10, 28], 'bsteps': [24, 99], 'rock_d': [9, 26], 'rock_e': [9, 26], 'rock_f': [9, 26], 'cliff_c': [14, 36], 'cliff_d': [14, 36], 'thicket_a': [22, 999], 'thicket_b': [22, 999], 'arch_a': [8, 22], 'arch_b': [8, 22], 'arch_leaf_a': [9, 22], 'arch_leaf_b': [9, 22], 'maple': [10, 28], 'persimmon': [11, 28], **{f'cane_{k}': [10, 26] for k in 'abcd'}, **{f'crown_{k}': [9.5, 24, 38] for k in 'abcd'}},
        small=dict(stubs_a=34, stubs_b=34, veil_a=40, veil_b=40, shoot_a=46, shoot_b=46, shoot_c=46, gpebbles=34, gflag_a=52, gflag_b=52, gflag_c=52, gflag_d=52, strips=60, hatrack=60, workmat=50, ingots=50, slag=44),
        plant=dict(sasa=[10, 42], fern=[9, 32], mgrass=[11, 30], rush=[13, 48]), sway=dict(sasa='grass', fern='grass', mgrass='grass', rush='grass'), tree=[f'crown_{k}' for k in 'abcd'] + ['arch_leaf_a', 'arch_leaf_b', 'oldcane_crown', 'maple'], bare=['fern', 'mgrass', 'gflag', 'veil'], moss=1,
        start=[START['x'], START['z'], round(np.pi, 4)], view=[START['dist'], START['pitch'], START['fov']], exit=dict(s=dict(ko='고갯마을', x=1.7, z=27.0), e=dict(ko='대나무 골', x=33.4, z=-4.4), n=dict(ko='깊은 대숲', x=25.8, z=-33.6), w=dict(ko='나루마을', x=-34.0, z=.5)), house={k: dict(x=o['x'], z=o['z'], face=o['face'], body=o['body'], role=o.get('role'), y=o.get('y', 0)) for k, o in HOUSE.items()},
        haze=[1., 1.], stream=dict(half=WET, line=line, falls=FALLS), flood=[dict(y=round(BASE + P['y'] + .005, 3), rows=rows)], pond=[P['x'], P['z'], P['rx'], P['rz']], air=[0xd9c98e, 0xa9b25a, 0xe8dca8, 0x7f9a4a], day=DAY)
def names():
    """이 마을에 나오는 모형들"""
    place(); out = set(S); S.clear(); return out | {k + '_roof' for k in ROOFED if k in out} | {f'{k}_{t}' for k, n in (('sasa', 3), ('fern', 2), ('shoot', 3), ('stubs', 2), ('rush', 3), ('mgrass', 3), ('veil', 2), ('gflag', 4)) for t in 'abcd'[:n]} | {'pebbles', 'gpebbles', 'maple_leaf', 'tipper_arm', 'kilnfire', 'gutterhot', 'meltrun', 'castiron', *(f'fire_{a}{i}' for a in 'ab' for i in range(4))}
