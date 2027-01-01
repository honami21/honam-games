"""둘째 사냥터 "허수아비 논밭": 자리를 정하고(미터, x 동쪽, z 남쪽) 땅을 구워 묶음에 담는다. python build.py --paddy 가 부른다.
북쪽 고개(0, -33)에서 시작해 남으로 내려간다. 서쪽과 가운데는 추수를 못 한 황금 다랑논(허수아비), 개울 건너 동쪽은 참나무 숲(도토리 요괴),
남쪽 끝의 타작마당에는 왕 허수아비가 여느 허수아비처럼 매달려 잔다."""
import numpy as np
import ground as paint
from plan import axis, melt, smooth, rad
from vox import nd
BASE = 2.; C, UP = .1, .05; BOUND = X0, X1, Z0, Z1 = -50., 50., -48., 60.; NX, NZ = round((X1 - X0) / C), round((Z1 - Z0) / C)
START = dict(x=.2, z=-33., dist=10.5, pitch=.20, fov=50); CENTER, RADIUS = (0., 4.), (41., 46.)
s3 = lambda v, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)); edge = lambda x, z: (np.abs((x - CENTER[0]) / RADIUS[0]) ** 3 + np.abs((z - CENTER[1]) / RADIUS[1]) ** 3) ** (1 / 3)

# ---- 비탈: 등고선을 따라 여덟 턱으로 내려간다. s 는 비탈을 따라 잰 자리(굽이를 편 z)
bend = lambda x: 1.8 * np.sin(x * .11 + .6) + .9 * np.sin(x * .23 + 2.); tilt = lambda x: 1.8 * .11 * np.cos(x * .11 + .6) + .9 * .23 * np.cos(x * .23 + 2.)
EDGE = [-27, -20.5, -14, -7.5, -1, 5.5, 12, 18.5]; LEVEL = np.array([4.6, 4.0, 3.4, 2.8, 2.2, 1.6, 1.0, .5, 0.]); MID = [-44, -36, -31, -23.75, -17.25, -10.75, -4.25, 2.25, 8.75, 15.25, 22]; SLOPE = [5.7, 4.9, *LEVEL]
hill = lambda X, Z: np.interp(Z + bend(X), MID, SLOPE)
DIKES = {1: (-29.5, -18.5, -8.6), 2: (-31, -21.5, -11.2), 3: (-27.6, -17.4, -7.4), 4: (-32, -15.6, -8.8), 5: (-26, -16, -9.4), 6: (-30, -20.6, -11.8), 7: (-22, -12.6, -4.8)}          # 가로 논둑(x). 큰길과 개울도 논을 가른다
KIND = {1: 'rrmrr', 2: 'srrrr', 3: 'rmrrr', 4: 'rrsrr', 5: 'rsmrr', 6: 'wrrrm', 7: 'rmrsr'}          # 배미마다 심은 것(서쪽부터, 마지막은 큰길 동쪽). r 벼, m 메밀, s 벤 자리, w 물 댄 논
ROAD = {k: (w, [tuple(map(float, q)) for q in smooth(p, 4)]) for k, (w, p) in dict(
    main=(2.9, [(0, -56), (0, -40), (.3, -33), (2.2, -26), (3.1, -18), (.4, -10.5), (-3.4, -2.5), (-2.6, 5.5), (1.0, 12.5), (.7, 19.5), (-.7, 24.6), (-1, 30)]),
    hut=(1.7, [(-.8, -8.6), (-7, -9.8), (-14, -8.9), (-21, -7.6), (-27, -2.4), (-29.8, 5.2), (-26.4, 12.4), (-18, 17.6), (-9, 20.2), (.3, 21.2)]),
    ford=(1.6, [(1.7, -27.6), (8, -28.9), (13.6, -28.6), (18.4, -27.2), (23, -23.4), (26.4, -17), (27.4, -11)]),
    glade=(1.6, [(27.4, -5), (26.2, 1), (23.2, 6.6), (18.8, 10.4), (13.8, 11.9), (7, 12.8), (1.2, 13.2)]),
    seop=(1.8, [(24.6, -8.6), (20, -9.8), (13.5, -11.1), (7.4, -12.4), (1.6, -13.6)])).items()}
# ---- 개울: 북동쪽 폭포에서 떨어져 논과 숲 사이를 층층이 내려간다
STREAM = [(27.6, -43.2), (26.4, -39.4), (22.6, -35.2), (18.2, -31.6), (15.6, -27.8), (14.4, -21), (13.5, -14), (13.6, -7), (12.7, 0), (13.4, 7), (13.9, 13), (16, 19), (21.4, 23.6), (29, 25.8), (38, 27.4), (48, 28.8), (62, 30.4)]; WET = 1.35
def brook():
    """개울의 물 높이. 비탈을 따라 흐르되, 몇 걸음마다 여울진 턱에서 떨어지고 그 사이는 잔잔하다: [x z y] 와 떨어지는 자리 [x z 위 아래 흐르는 쪽]"""
    p = np.array(smooth(STREAM, 6), float); q = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; a = np.arange(0, q[-1], .3); x, z = np.interp(a, q, p[:, 0]), np.interp(a, q, p[:, 1]); far = np.interp(a, [0, q[-1] * .62, q[-1]], [0, 0, 1]); low = np.minimum.accumulate(hill(x, z) - .62 - far * 1.1)
    drops = [d for d in STEPS]; y = np.zeros(len(a)); cut = [0, *drops, q[-1] + 1]
    for u, w in zip(cut, cut[1:]): k = (a >= u) & (a < w); end = low[k][-1]; y[k] = end + (w - a[k]) * .012
    falls = []
    for d in drops: i = int(np.searchsorted(a, d)); dx, dz = x[i + 1] - x[i - 1], z[i + 1] - z[i - 1]; n = np.hypot(dx, dz); falls.append([round(float(v), 3) for v in (x[i], z[i], y[i - 1], y[i], dx / n, dz / n)])
    return [(float(u), float(v), float(w)) for u, v, w in zip(x, z, y)], falls
STEPS = [9.5, 19.5, 31., 41., 52., 64., 76.]; FLOW, FALLS = brook(); RIVER = [p[:2] for p in FLOW]; DEEP = [p[2] for p in FLOW]
BRIDGE = dict(seop=dict(x=13.5, z=-11.1, long=5.2, wide=1.9, turn=103, y=2.62, rise=.10), plank=dict(x=13.85, z=11.95, long=5.2, wide=2.6, turn=98, y=.66, rise=.12), ford=dict(x=15.95, z=-28.1, long=5.4, wide=1.2, turn=78, y=4.30, rise=.05)); FREE = dict(seop=.92, plank=1.1, ford=.74)
COURT = dict(x=-1., z=37., r=12., y=0.); GAP = 4.2, 5.2; GLADE = dict(x=27., z=-8., r=5.6)          # 대왕의 타작마당, 그 뒤 벼랑의 틈(가운데 x, 반폭), 늙은 참나무의 빈터
HOUSE = dict(lookout=dict(x=-23.6, z=-3.6, face=150, body=(2.55, 2.55), roof=(3.5, 3.5), eave=2.95, ridge=4.45)); OLD = dict(x=32.4, z=-9.6, face=-74)
S, BOX, ROUND, LAMP, RICE, FLOOD, STAND = {}, [], [], [], [], [], []
def put(n, x, z, a=0., s=1., y=None): S.setdefault(n, []).append([round(float(x), 3), round(float(z), 3), round(float(rad(a)), 3), round(float(s), 3)] + ([] if y is None else [round(BASE + float(y), 3)]))
def solid(x, z, r): ROUND.append([round(float(x), 2), round(float(z), 2), round(float(r), 2)])
def block(x, z, w, d, face=0.): BOX.append([round(float(x), 3), round(float(z), 3), round(w / 2, 3), round(d / 2, 3), face])
_seen = {}
def along(X, Z, pts, vals=None, reach=9.):
    """꺾은줄까지의 거리와, 가장 가까운 자리의 값(meadow.py 와 같다)"""
    big = np.size(X) > 1e5; key = (id(pts), id(vals))
    if big and key in _seen: return _seen[key]
    best = np.full(np.shape(X), 99.); val = np.zeros(np.shape(X)); val[:] = vals[0] if vals else 0
    for i, ((ax, az), (bx, bz)) in enumerate(zip(pts, pts[1:])):
        q = np.s_[max(0, int((min(ax, bx) - reach - X0) / C)):max(0, int((max(ax, bx) + reach - X0) / C)), max(0, int((min(az, bz) - reach - Z0) / C)):max(0, int((max(az, bz) + reach - Z0) / C))] if big else np.s_[...]
        x, z = X[q], Z[q]; dx, dz = bx - ax, bz - az; k = np.clip(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); d = np.hypot(x - ax - k * dx, z - az - k * dz); m = d < best[q]; best[q] = np.where(m, d, best[q])
        if vals is not None: val[q] = np.where(m, vals[i] + (vals[i + 1] - vals[i]) * k, val[q])
    if big: _seen[key] = best, val
    return best, val
def water(X, Z): d, y = along(X, Z, RIVER, DEEP, 7.); return d - WET, y
def roads(X, Z): return np.minimum.reduce([along(X, Z, p)[0] - w / 2 for w, p in ROAD.values()])
def way(X, Z, wob=0.):
    """길까지의 거리(안쪽은 음수). 원두막 앞, 숲속 빈터도 맨흙이다"""
    d = np.full(np.shape(X), 99.)
    for w, pts in ROAD.values(): d = melt(d, along(X, Z, pts)[0] - w / 2 - .14 * wob, 1.2)
    d = melt(d, (np.hypot((X + 22.4) / 2.9, (Z + 6.2) / 1.9) - 1) * 1.9 - .2 * wob, 1.); return melt(d, np.hypot(X - GLADE['x'], Z - GLADE['z']) - 3.7 - .35 * wob, 1.)
def inside(X, Z):
    """논이 들어설 자리의 안쪽으로 들어온 거리. 길, 개울, 숲 쪽 끝, 원두막에서 잰다"""
    o = HOUSE['lookout']; w = water(X, Z)[0]; return np.minimum.reduce([roads(X, Z) - 1.0, w - 1.7, X + 38.2, 30. - X, np.hypot(X - o['x'], Z - o['z']) - 3.3, np.where(X > along_x(Z), -1., 9.)])
DEEP_Z, DEEP_X = map(np.array, zip(*[(z, x) for x, z in RIVER if z < 19])); EAST_X, EAST_Z = map(np.array, zip(*[(x, z) for x, z in RIVER if z > 12])); along_x = lambda Z: np.interp(Z, DEEP_Z, DEEP_X)
across = lambda X, Z: np.where(Z < 18.9, X > along_x(Z), (X > 15.6) & (Z < np.interp(X, EAST_X, EAST_Z)))          # 개울 건너 숲 쪽인가
def terrace(X, Z):
    """다랑논: [턱 번호, 위 논둑 밑에서 잰 거리, 아래 논둑까지의 거리, 가로 논둑까지의 거리, 안쪽 거리, 배미 번호]"""
    s = Z + bend(X); b = np.searchsorted(EDGE, s); E = np.array([-99, *EDGE, 99.]); lo, hi = s - E[b], E[b + 1] - s; cross = np.full(np.shape(X), 9.); nth = np.zeros(np.shape(X), int); mx = np.interp(Z, [p[1] for p in ROAD['main'][1]], [p[0] for p in ROAD['main'][1]])
    for k, xs in DIKES.items():
        m = b == k
        for x in xs: cross = np.where(m, np.minimum(cross, np.abs(X - x)), cross); nth += m & (X > x)
        nth = np.where(m & (X > mx), len(xs) + 1, nth)
    return b, lo, hi, cross, inside(X, Z), nth
BANK, RIDGE = .75, .44
def kind(b, nth):
    K = np.full((9, 6), ' ');
    for k, t in KIND.items(): K[k, :len(t)] = list(t)
    return K[b, np.clip(nth, 0, 5)]
def height(X, Z, noise=0.):
    h = hill(X, Z); rise = 5.5 * np.clip((np.abs(X) - 38) / 11, 0, 1) ** 1.4; h = h + np.where(X < 0, rise, rise * 1.15)
    south = np.interp(Z, [48, 52, 56, 60], [0, 1.9, 4.6, 6.6]); k = np.exp(-((X - GAP[0]) / GAP[1]) ** 4); h = h + south * (1 - k) - np.clip(Z - 50, 0, 9) * .22 * k; r = along(X, Z, ROAD['main'][1])[0]; h = h + s3(-Z, 33.5, 38.5) * np.clip(r - 3.6, 0, 5.2) * .85 + np.clip(-36 - Z, 0, 10) * .18 * s3(r, 3.5, 7)
    for x, z, a, b, k in MOUND: h = h + k * np.exp(-((X - x) / a) ** 2 - ((Z - z) / b) ** 2)
    near = roads(X, Z); k = 1 - s3(near, .3, 2.2); base = hill(X, Z); h = h + noise; h = h * (1 - k) + base * k
    b, lo, hi, cross, inn, _ = terrace(X, Z); top = LEVEL[np.maximum(b - 1, 0)] + .20; y = LEVEL[b]; t = s3(lo, 0, BANK); step = np.where(b > 0, top + (y - top) * t, y + 99 * 0)
    ridge = ((hi < RIDGE) | (cross < RIDGE / 2) & (lo > BANK * .8) | (inn < RIDGE)) & (b > 0) & (b < 8); sunk = np.select([kind(b, _) == 'w'], [.20], .04); flat = np.where(ridge, np.maximum(step, y + .20), np.where(lo > BANK, y - sunk, step)); grow = s3(inn, -1.0, 0.) * np.where((b > 0) & (b < 8), 1., 0.); flat = np.where(b == 8, step, flat); grow = np.where((b == 8) & (lo < BANK), s3(inn, -1., 0.), grow); h = h * (1 - grow) + flat * grow
    o = HOUSE['lookout']; k = 1 - s3(np.hypot(X - o['x'], Z - o['z']), 2.5, 3.6); h = h * (1 - k) + 2.42 * k; k = 1 - s3(np.hypot(X - GLADE['x'], Z - GLADE['z']), GLADE['r'], GLADE['r'] + 3.2); h = h * (1 - k) + (2.35 + noise * .2) * k
    c = COURT; r = np.hypot(X - c['x'], Z - c['z']); k = 1 - s3(r, c['r'] - .4, c['r'] + 3.2); h = h * (1 - k) + (c['y'] + noise * .05) * k
    d, y = water(X, Z); bank = y - .02 + np.clip(d, 0, 9) * 1.25; bed = y - .42 * np.clip(-d / .6, .25, 1); return np.where(d < 0, np.minimum(h, bed), np.minimum(h, np.maximum(bank, y + .06)))
MOUND = [(33, -26, 7, 6, 1.1), (37, 4, 5, 8, 1.2), (21, -15.5, 3.4, 3, .5), (20, 1, 3.4, 4.4, .55), (30, 13.5, 6, 4.4, .9), (20.4, 16.4, 3, 2.4, .4), (-36, 26, 7, 6, 1.2), (-20, 29, 7, 5, .9), (19, 34, 8, 6, 1.1), (-8, -37, 4, 4, .8)]
def deck(X, Z):
    h = np.full(np.shape(X), -99.)
    for b in BRIDGE.values(): d, t = axis(b['turn']); u = (X - b['x']) * d[0] + (Z - b['z']) * d[1]; v = (X - b['x']) * t[0] + (Z - b['z']) * t[1]; k = np.clip(np.abs(u) / (b['long'] / 2), 0, 1); h = np.where((np.abs(u) < b['long'] / 2 + .05) & (np.abs(v) < b['wide'] / 2), np.maximum(h, b['y'] + b['rise'] * (1 - k ** 2)), h)
    return h
TREES = ('maple', 'pine', 'oak', 'oakb', 'bamboo')
def ground():
    r = np.random.default_rng(6); x = X0 + (np.arange(NX) + .5) * C; z = Z0 + (np.arange(NZ) + .5) * C; X, Z = np.meshgrid(x, z, indexing='ij'); g = lambda s: (lambda a: (a - a.mean()) / a.std())(nd.gaussian_filter(r.random((NX, NZ)), s / C)); n1, n2, n4 = g(2.1), g(.8), g(4.8); d = way(X, Z, n2); w, _ = water(X, Z); e = edge(X, Z); court = np.hypot(X - COURT['x'], Z - COURT['z'])
    b, lo, hi, cross, inn, nth = terrace(X, Z); plot = np.minimum.reduce([lo - BANK, hi - RIDGE, cross - RIDGE / 2, inn - RIDGE]); plot = np.where((b > 0) & (b < 8), plot, -9.); what = kind(b, nth)
    h = height(X, Z, (n1 * .020 + n4 * .07) * np.clip(d / 1.5, 0, 1) * np.clip(w / 1.5, 0, 1) + np.clip(e - .97, 0, 1) * 9 * (1 - np.clip(1 - d / 3, 0, 1)))
    for a, c, p, q, f in BOX: fr, t = axis(f); u, v = (X - a) * t[0] + (Z - c) * t[1], (X - a) * fr[0] + (Z - c) * fr[1]; m = (np.abs(u) < p + .25) & (np.abs(v) < q + .25); h[m] = np.median(h[m]) if m.any() else 0
    many = lambda a: a.reshape(NX // 2, 2, NZ // 2, 2).mean((1, 3)).repeat(2, 0).repeat(2, 1); out = (many(e) > 1.03) & (many(d) > .5) & (many(w) > 1.); h = np.where(out, np.round(many(h) / .2) * .2, h)
    house = np.full(X.shape, 9.)
    for o in HOUSE.values(): fr, t = axis(o['face']); u, v = np.abs((X - o['x']) * t[0] + (Z - o['z']) * t[1]) - o['body'][0] / 2, np.abs((X - o['x']) * fr[0] + (Z - o['z']) * fr[1]) - o['body'][1] / 2; house = np.minimum(house, np.hypot(np.maximum(u, 0), np.maximum(v, 0)))
    tree = np.full(X.shape, 9.)
    for k in TREES:
        for a in S.get(k, ()): i0, i1, j0, j1 = [int(np.clip(v, 0, m)) for v, m in (((a[0] - 4.5 - X0) / C, NX), ((a[0] + 4.5 - X0) / C, NX), ((a[1] - 4.5 - Z0) / C, NZ), ((a[1] + 4.5 - Z0) / C, NZ))]; q = np.s_[i0:i1, j0:j1]; tree[q] = np.minimum(tree[q], np.hypot(X[q] - a[0], Z[q] - a[1]) / (1.4 if 'oak' in k else 1.))
    wood = s3(w, .3, 2.6) * across(X, Z)          # 개울 건너 숲
    leaf = n4 * .40 + n1 * .40 + n2 * .25 + (e - .95) * 4 - 1.2 + 2.3 * np.clip(1 - tree / 2.5, 0, 1) + 1.15 * wood - np.clip(1 - d / .8, 0, 1) * .9 - 2. * np.clip(1 - w / 1.4, 0, 1); leaf = np.clip(leaf, -.75, 2); leaf = np.where((plot > -1.2), np.minimum(leaf, -.45), leaf); leaf = np.where(plot > -.03, -2., leaf)          # 낙엽 값이 -1 아래면 논흙
    s = 1 + n1 * .05 + n4 * .06; s = np.minimum(s, 1 - np.clip(1 - house / .6, 0, 1) ** 1.4 * .45); s = np.where(w < .25, .62 + .38 * np.clip(w / .25, 0, 1), s); tall = np.isin(what, ['r', 'm']); s = np.where(plot > 0, s * np.where(tall, .66, .92) * (1 - .10 * np.clip(1 - plot / .4, 0, 1)), s); foot = (b > 0) & (b < 9) & (inn > -.4); s = np.where(foot, s * (1 - .20 * np.clip(1 - np.abs(lo - BANK) / .35, 0, 1)) * (1 + .07 * np.clip(1 - np.abs(hi - .2) / .3, 0, 1)), s)
    for p, q, k in ROUND: s = np.minimum(s, 1 - np.clip(1 - (np.hypot(X - p, Z - q) - k) / .5, 0, 1) ** 1.4 * .4)
    rut = np.clip(1 - np.abs(np.abs(along(X, Z, ROAD['main'][1])[0] + n2 * .04) - .58) / .5, 0, 1) * np.clip((26 - Z) / 3, 0, 1); rut *= np.clip(-d / .16, 0, 1); rut -= .18 * np.clip(-n1 - 1.2, 0, 1); ring = np.maximum.reduce([np.clip((.10 - np.abs((court + .12 * n2 + .2 * n4) - a)) / .05, 0, 1) for a in (3.0, 3.5, 5.2, 5.6, 7.3)]) * (n1 * .8 + n2 * .5 > -.35) * (court < 8); rut = np.maximum(rut, ring); d = np.minimum(d, np.maximum(court - 9.6 - n1 * .5 - n2 * .22, -2)); d = np.where(plot > -1.0, np.maximum(d, .5), d)          # 타작마당은 밟아 다져진 맨흙
    over = deck(X, Z); walk = np.maximum(h, over); stop = (e > 1) & ~((np.abs(X) < 2.6) & (Z < -32) & (Z > -41.8)); wet = w < .10
    for k, q in BRIDGE.items(): f, t = axis(q['turn']); u, v = (X - q['x']) * f[0] + (Z - q['z']) * f[1], (X - q['x']) * t[0] + (Z - q['z']) * t[1]; on = np.abs(u) < q['long'] / 2 + .5; wet &= ~(on & (np.abs(v) < FREE[k])); stop |= on & (np.abs(np.abs(v) - FREE[k] - .10) < .10) & (np.abs(u) < q['long'] / 2 - .1)
    for ax in (0, 1): stop |= np.abs(np.roll(walk, -1, ax) - np.roll(walk, 1, ax)) > .46
    stop |= wet
    for a, c, p, q, f in BOX: fr, t = axis(f); stop |= (np.abs((X - a) * t[0] + (Z - c) * t[1]) < p) & (np.abs((X - a) * fr[0] + (Z - c) * fr[1]) < q)
    for a, c, k in ROUND: stop |= np.hypot(X - a, Z - c) < k
    wall = (nd.distance_transform_edt(~stop) - nd.distance_transform_edt(stop)) * C; wall -= np.sign(wall) * C / 2
    return X, Z, h, walk, np.stack([128 + d * 80, 128 + leaf * 60, s * 128, rut * 255]), wall, d, w, house, e, plot, what, tree

def lamps():
    hgt = lambda x, z: float(height(np.array([x]), np.array([z]))[0])
    def jar(x, z, s=1.): y = hgt(x, z); put('jarlamp', x, z, (x * 37 + z * 11) % 360, s); solid(x, z, .3); LAMP.append([round(x, 2), round(BASE + y + .74 * s, 3), round(z, 2), 1.15 * s, .75, 1])
    def pole(x, z, a): y = hgt(x, z); put('polelamp', x, z, a); solid(x, z, .14); d, t = axis(a); LAMP.append([round(float(x + t[0] * .62), 2), round(BASE + y + 2.04, 3), round(float(z + t[1] * .62), 2), 1.0, 1.1, 1])
    for x, z in ((-2.0, -30.2), (2.6, -30.6), (16.4, -9.0), (11.2, 10.0), (-.9, -15.2), (23.6, -4.2), (23.0, -12.2), (29.6, -4.4)): jar(x, z)
    for a in (160, -160, 76, -76, 128, -128, 28, -28): jar(COURT['x'] + np.sin(rad(a)) * 11.5, COURT['z'] + np.cos(rad(a)) * 11.5)
    for x, z, a in ((4.9, -25.2, 200), (-5.6, -5.0, 20), (-20.4, -9.2, 200), (-28.0, 9.0, 60), (2.4, 11.0, 200), (20.4, -25.2, 200), (-11.0, 21.6, 0), (20.6, 7.4, 210)): pole(x, z, a)
def props():
    o = HOUSE['lookout']; block(o['x'], o['z'], *o['body'], o['face']); put('lookout', o['x'], o['z'], o['face']); f, t = axis(o['face']); block(o['x'] + f[0] * 1.65, o['z'] + f[1] * 1.65, .95, 1.0, o['face'])
    for k, b in BRIDGE.items(): put(k, b['x'], b['z'], b['turn'], 1., b['y'])
    # 어귀: 농기 한 쌍, 길손을 맞는 허수아비, 지게와 볏섬
    for x, z, a, s in ((3.5, -35.3, 200, 1.), (-3.5, -35.6, 168, 1.)): put('nonggi', x, z, a, s); solid(x, z, .25)
    put('dummy', -3.4, -28.6, 24); solid(-3.4, -28.6, .25); put('sacks', 4.9, -31.2, -30); solid(4.9, -31.2, .6); put('jige', 4.4, -29.0, -60); solid(4.4, -29.0, .5); put('scareline', -4.9, -31.6, 62); put('basket', 3.6, -30.4, 0); solid(3.6, -30.4, .33)
    # 원두막 둘레: 호박밭, 달구지, 장작
    for i, (x, z) in enumerate(((-26.6, -5.0), (-26.2, -2.0), (-25.4, -.2), (-20.6, -2.4), (-20.9, -4.4), (-22.3, -.6))): put('pumpkin_' + 'ab'[i % 2], x, z, i * 67, .92 + .1 * (i % 3)); solid(x, z, .42)
    put('cart', -17.2, -6.9, 74); block(-17.2, -6.9, 1.3, 2.3, 74); put('logs', -25.9, -6.8, 40); solid(-25.9, -6.8, .7)
    # 물을 다루는 것: 용두레는 개울가, 물꼬는 논둑에
    put('yongdure', 11.3, -3.4, 78); solid(11.3, -3.4, .75); put('yongdure', 11.5, 4.6, 100, .95); solid(11.5, 4.6, .72)
    for b, x in ((6, -33.6), (5, -20.6), (3, -12.8), (2, -26.4)): z = EDGE[b] - .22 - bend(x); put('mulkko', x, z, np.degrees(np.arctan(tilt(x))), 1., LEVEL[b] - .05); solid(x, z, .4)
    # 새 쫓는 줄: 아래 논둑을 따라
    for b, x in ((1, -14.6), (1, -11.5), (2, -5.6), (3, -22.6), (3, -19.5), (4, 7.2), (5, -12.8), (5, -6.0), (6, -24.6), (6, 6.0), (7, -18.0), (7, -9.0), (2, 8.0)): put('scareline', x, EDGE[b] - .22 - bend(x), np.degrees(np.arctan(tilt(x))), 1., LEVEL[b] + .19)
    # 비탈에 박힌 축대 돌
    k = 0
    for b, runs in {0: ((-37, -31), (-15, -9), (5, 11)), 1: ((-28, -22), (-8, -2)), 2: ((-36, -30), (-18, -12), (6, 10)), 3: ((-25, -23), (-14, -6)), 4: ((-36, -33), (-20, -12), (2, 10)), 5: ((-24, -16), (-8, -5)), 6: ((-36, -32), (-16, -8), (4, 10)), 7: ((-34, -28), (-20, -14), (4, 10))}.items():
        for x0, x1 in runs:
            for x in np.arange(x0 + 1, x1, 1.94):
                z = EDGE[b] + .46 - bend(x)
                if inside(np.array([x]), np.array([z]))[0] > .5: put('bank_' + 'ab'[k % 2], x, z, np.degrees(np.arctan(tilt(x))), 1.02, LEVEL[b + 1] - .02); k += 1
    # 숲: 늙은 참나무와 도토리 더미
    put('oldoak', OLD['x'], OLD['z'], OLD['face']); solid(OLD['x'], OLD['z'], 1.75)
    for a in range(8): t = rad(OLD['face']) + a * .785 + .39; x, z = OLD['x'] + np.sin(t) * 1.75, OLD['z'] + np.cos(t) * 1.75; solid(x, z, .5)
    f, t = axis(OLD['face']); LAMP.append([round(float(OLD['x'] + f[0] * 1.7), 2), BASE + 2.35 + .75, round(float(OLD['z'] + f[1] * 1.7), 2), 1.7, 1.3, 0, 0x58e046])          # 찢어진 밑동에서 새는 나무의 불
    for n, x, z, a, s, q in (('nutheap', 28.9, -5.3, 20, 1., .6), ('nutheap', 24.0, -6.6, 80, .9, .55), ('nutheap', 22.0, -21.2, 10, .95, .58), ('nutheap', 25.2, 8.0, 50, 1., .6), ('stump', 25.4, -11.9, 0, 1., .55), ('stump', 22.8, -2.0, 120, 1.05, .58), ('stump', 20.4, -18.6, 60, .95, .52), ('stump', 31.2, 4.4, 200, 1., .55), ('mosslog', 29.2, -14.6, 28, 1., 0), ('mosslog', 20.9, 4.0, 64, .95, 0), ('mosslog', 33.0, 9.4, -30, 1., 0)):
        put(n, x, z, a, s); solid(x, z, q) if q else block(x, z, 2.5 * s, .55, a)
    for i, (x, z) in enumerate(((27.0, -12.6), (30.4, -12.4), (23.4, -9.4), (21.8, -2.9), (19.4, -18.0), (24.6, -20.4), (19.6, -23.0), (30.3, 3.6), (26.9, 5.0), (21.6, 9.0), (28.0, -14.0), (34.0, -4.4), (31.0, 10.0), (21.0, 5.2), (25.6, 2.0), (34.6, -14.0), (29.6, -18.6))): put('shroom_' + 'aab'[i % 3], x, z, i * 77, .9 + .14 * (i % 4))
    # 타작마당
    c = COURT; at = lambda a, r: (c['x'] + np.sin(rad(a)) * r, c['z'] + np.cos(rad(a)) * r)
    x, z = at(180, 12.3); put('sheafgate', x, z, 180); [solid(x + s * 2.56, z, .42) for s in (-1, 1)]
    for i, a in enumerate((42, -42, 66, -66, 92, -92, 116, -116, 141, -141)): x, z = at(a, 10.6); put('dummy', x, z, a + 180 + (i % 3 - 1) * 7, 1. + .05 * (i % 3)); solid(x, z, .25)
    for a, r, s, n in ((54, 13.2, 1.05, 'strawheap'), (-54, 13.2, 1., 'strawheap'), (104, 13.0, .95, 'strawheap'), (-104, 13.0, 1.05, 'strawheap')): x, z = at(a, r); put(n, x, z, a, s); block(x, z, 3.2 * s, 1.8 * s, a)
    for a, r, s in ((22, 12.6, 1.05), (-22, 12.6, 1.), (78, 13.4, .95), (-78, 13.4, .98), (33, 14.6, .9), (-33, 14.4, .92)): x, z = at(a, r); put('stack', x, z, a * 7, s); solid(x, z, 1.12 * s)
    x, z = at(-152, 9.6); put('drum', x, z, -152 + 180); block(x, z, 1.95, 1.2, 28); x, z = at(150, 9.4); put('holtae', x, z, 320); solid(x, z, .72); x, z = at(129, 9.6); put('sacks', x, z, 240); solid(x, z, .6)
    for a, r in ((16, 9.4), (-16, 9.4)): x, z = at(a, r); put('nonggi', x, z, 180 + (0 if a > 0 else 180) * 0 + a, 1.06); solid(x, z, .25)
    for x, z, a in ((-10.3, 32.4, 64), (8.4, 32.0, -62), (9.0, 42.0, 48)): put('nalgari', x, z, a)
    lamps()
def sow():
    """논에 심는다: 벼와 메밀은 이랑을 따라 60cm 네모로, 벤 자리는 그루터기와 볏단, 물 댄 논은 물낯"""
    r = np.random.default_rng(12); xs = np.arange(-38.4, 12., .575); R = ((a, b, c) for a, b, c in ROUND); solids = np.array([q for q in ROUND]); hut = HOUSE['lookout']; k = 0; stubs = []
    for b in range(1, 8):
        rows = np.arange(EDGE[b - 1] + BANK + .34, EDGE[b] - RIDGE - .26, .575)
        for s in rows:
            z = s - bend(xs); t = terrace(xs, z); ok = np.minimum.reduce([t[1] - BANK, t[2] - RIDGE, t[3] - RIDGE / 2, t[4] - RIDGE]) > .24; what = kind(t[0], t[5])
            for x, zz, w, n in zip(xs[ok], z[ok], what[ok], t[5][ok]):
                if np.any(np.hypot(solids[:, 0] - x, solids[:, 1] - zz) < solids[:, 2] + .22): continue
                a = float(np.degrees(np.arctan(tilt(x)))) + 90 * int(r.integers(4)); j = .97 + .1 * r.random()
                if w == 'r': put('rice_' + 'abc'[k % 3], x, zz, a, j); k += 1
                elif w == 'm': put('memil_' + 'ab'[k % 2], x, zz, a, j); k += 1
    # 벤 자리: 그루터기 깔개(1.2m)와 볏가리, 맞세운 볏단
    for b in range(1, 8):
        for s in np.arange(EDGE[b - 1] + BANK + .75, EDGE[b] - RIDGE - .5, 1.17):
            for i, x in enumerate(np.arange(-38., 12., 1.17)):
                z = s - bend(x); t = terrace(np.array([x]), np.array([z])); q = min(t[1][0] - BANK, t[2][0] - RIDGE, t[3][0] - RIDGE / 2, t[4][0] - RIDGE); w = kind(t[0], t[5])[0]
                if w == 's' and q > .5 and not np.any(np.hypot(solids[:, 0] - x, solids[:, 1] - z) < solids[:, 2] + .5): put('stub_' + 'ab'[i % 2], x, z, float(np.degrees(np.arctan(tilt(x)))) + 90 * int(r.integers(4)), 1.)
    # 물 댄 논: 물낯의 가장자리를 x 를 따라 재어 준다
    for b, t in KIND.items():
        for n, w in enumerate(t):
            if w != 'w': continue
            X = np.arange(-38.6, 12, .5); rows = []
            for x in X:
                s = np.arange(EDGE[b - 1] + BANK * .6, EDGE[b] - .1, .1); z = s - bend(x); q = terrace(np.full(len(s), x), z); ok = (q[5] == n) & (q[4] > .1) & (q[3] > .05)
                if ok.sum() > 8: rows.append([round(float(x), 2), round(float(z[ok][0]), 2), round(float(z[ok][-1]), 2)])
            if len(rows) > 3: FLOOD.append(dict(y=round(float(BASE + LEVEL[b] - .045), 3), rows=rows))
def reap():
    """벤 배미마다 볏가리와 볏단을 세운다(벼를 심기 전에 자리를 막아 둔다). 허수아비가 설 자리도 정한다"""
    spot = lambda b, x, s: (x, EDGE[b - 1] + BANK + s - bend(x))
    for b, x, s, n, q in ((2, -36.0, 2.6, 'stack', .95), (2, -33.4, 1.2, 'shock', 1.), (2, -33.6, 3.8, 'shock', .96), (4, -13.9, 1.4, 'shock', 1.), (4, -11.6, 1.5, 'shock', .95), (4, -10.2, 3.9, 'stack', .9), (4, -14.2, 4.0, 'shock', 1.), (5, -24.0, 2.6, 'stack', .92), (5, -21.6, 1.3, 'shock', 1.), (5, -18.9, 1.4, 'shock', .95), (5, -17.6, 4.0, 'shock', 1.), (5, -21.2, 4.1, 'shock', .94), (7, -11.2, 1.4, 'shock', 1.), (7, -8.9, 1.4, 'shock', .96), (7, -6.7, 2.6, 'stack', .9), (7, -11.0, 3.9, 'shock', .94)): x, z = spot(b, x, s); put(n, x, z, x * 53 % 360, q); solid(x, z, (1.12 if n == 'stack' else .62) * q)
def woods():
    r = np.random.default_rng(19); T = []; one = lambda f, x, z: f(np.array([x]), np.array([z]))
    def plant(n, x, z, s=1.): put(n, x, z, r.random() * 360, s); T.append((x, z)); solid(x, z, dict(maple=.30, pine=.38, oak=.44, oakb=.44, bamboo=.62, rock_a=.92, rock_b=.56, rock_c=.95)[n] * s)
    east = lambda x, z: bool(across(np.float64(x), np.float64(z)))
    for n, x, z, s in (('oak', 18.6, -21.6, 1.05), ('oakb', 23.0, -27.6, 1.1), ('oak', 29.8, -22.4, 1.15), ('oak', 20.6, -13.4, 1.0), ('oakb', 31.8, -16.8, 1.1), ('oakb', 18.2, -5.2, 1.05), ('oak', 22.2, 1.6, 1.1), ('oak', 30.2, .4, 1.1), ('oakb', 29.6, 7.8, 1.05), ('oak', 24.2, 11.8, 1.1), ('oakb', 18.0, 6.2, .95), ('oak', 35.6, -3.0, 1.2), ('oak', 36.0, 8.0, 1.15), ('oakb', 19.0, 14.6, 1.05), ('oak', 27.2, 16.6, 1.15), ('oak', 24.8, -16.2, .95),
                       ('pine', 6.4, -34.2, 1.15), ('pine', -6.6, -34.4, 1.2), ('maple', -8.8, -31.0, 1.1), ('maple', 9.4, -32.6, 1.05), ('maple', -5.8, 9.4, 1.05), ('maple', 4.9, 22.4, 1.1), ('pine', -6.6, 23.6, 1.15), ('maple', -33.4, 21.4, 1.1), ('pine', 9.9, 20.2, 1.1), ('oak', 15.8, 27.6, 1.1), ('pine', -15.4, 27.8, 1.2), ('maple', 18.4, 38.6, 1.1), ('maple', -20.6, 36.0, 1.15),
                       ('rock_b', 6.0, -27.0, .9), ('rock_a', 17.6, -24.2, .8), ('rock_c', 19.2, .6, .75), ('rock_b', 26.2, -25.4, 1.), ('rock_a', 33.6, 13.0, .9), ('rock_b', -30.6, 20.0, .9), ('rock_a', -12.8, 24.6, .85), ('rock_b', 11.0, 24.0, .95), ('rock_b', 15.4, 33.4, 1.)): plant(n, x, z, s)
    near = lambda x, z, d: all(np.hypot(x - a, z - b) > d for a, b in T); k = 0
    for i in range(14000):
        x, z = X0 + 2 + r.random() * (X1 - X0 - 4), Z0 + 4 + r.random() * (Z1 - Z0 - 7); q = edge(x, z); wild = east(x, z); side = x < -30
        if side: continue
        if (q < (.66 if wild else .88)) or q > 1.17 or not near(x, z, 3.6 if q > .96 else 4.6) or one(roads, x, z)[0] < 1.9 or one(way, x, z)[0] < 2. or one(water, x, z)[0][0] < 1.6 or np.hypot(x - COURT['x'], z - COURT['z']) < 15.2 or np.hypot(x - OLD['x'], z - OLD['z']) < 5.6 or (not wild and z < 23 and z > -30) or abs(x - GAP[0]) < GAP[1] + .6 and z > 46: continue
        plant(['oak', 'oakb', 'oak', 'oak', 'oakb', 'rock_b'][k % 6] if wild else ['pine', 'maple', 'pine', 'oakb'][k % 4], x, z, .95 + r.random() * .3); k += 1
        if k > 92: break
    # 서쪽은 대숲: 바깥으로 갈수록 빽빽하다
    k = 0; B = []
    for i in range(9000):
        x, z = -47.5 + r.random() * 10.4, -33 + r.random() * 62; deep = -x - 38.4 - 1.3 * np.sin(z * .31) - .8 * np.sin(z * .83)
        if deep < 0 or any(np.hypot(x - a, z - b) < (1.75 if deep > 1.6 else 2.2) for a, b in B) or not near(x, z, 2.2): continue
        B.append((x, z)); put('bamboo', x, z, r.random() * 360, .92 + .26 * r.random()); deep < 4.2 and solid(x, z, .62); k += 1
        if k > 118: break
    def cliff(n, x, z, a, s, y=None):
        d, t = axis(a); P = [(x + d[0] * 1.5 * s + t[0] * u * 3.5 * s, z + d[1] * 1.5 * s + t[1] * u * 3.5 * s) for u in (-1, 0, 1)]; low = float(height(np.array([p[0] for p in P]), np.array([p[1] for p in P])).min()); put(n, x, z, a, s * 1.06, min(low - .7, 99 if y is None else y))
    c = 0
    for x, z, a, s in ((-9.6, -38.4, 62, 1.3), (-8.0, -43.6, 86, 1.35), (9.4, -38.2, -58, 1.35), (8.2, -43.4, -88, 1.3), (-16.6, -40.6, 18, 1.25), (16.2, -40.8, -14, 1.25), (-24.4, -41.4, 4, 1.15), (-32.4, -40.2, -12, 1.2), (-40.0, -36.6, 38, 1.2), (20.2, -43.4, -6, 1.3), (35.2, -42.4, -14, 1.3), (42.2, -37.6, -44, 1.2)): cliff(('cliff_a', 'cliff_b')[c % 2], x, z, a, s); c += 1
    for i in range(28):                                         # 남쪽을 막는 벼랑. 마당 뒤의 틈으로 먼 산이 보인다
        x = -46 + i * 3.4; z = 53.6 + 1.1 * np.sin(i * 1.7) - .0030 * x * x; a, s = 180 + (r.random() - .5) * 18, 1.3 + r.random() * .5; side = x - GAP[0]; c += 1
        if abs(side) < GAP[1] + 1.: continue
        edge_ = abs(side) < GAP[1] + 4.4; cliff(('cliff_a', 'cliff_b')[c % 2], x, z, a + (26 * np.sign(side) if edge_ else 0), s * (1.1 if edge_ else 1), .4 if edge_ else None)
    for i in range(15): z = -32 + i * 5.7; cliff(('cliff_b', 'cliff_a')[i % 2], 46.6 + 1.2 * np.sin(i * 2.2), z, -90 + (r.random() - .5) * 22, 1. + r.random() * .4) if abs(z - 28.4) > 3.6 else None
    for i in range(4): z = 33 + i * 5.6; cliff(('cliff_a', 'cliff_b')[i % 2], -46.4 + 1.2 * np.sin(i * 2.2), z, 90 + (r.random() - .5) * 22, 1. + r.random() * .4)
    for x, z, s in ((23.2, -41.6, 1.5), (31.4, -40.8, 1.5), (24.0, -38.6, 1.), (29.6, -38.0, 1.1), (25.4, -43.6, 1.3), (30.0, -43.4, 1.4)): put(('rock_a', 'rock_c')[int(x * 7) % 2], x, z, r.random() * 360, s); solid(x, z, .9 * s)
    for x, z, y0, y1, dx, dz in FALLS:                          # 여울마다 양옆의 바위
        for s in (-1, 1):
            for j in range(2): u, v = s * (1.25 + .5 * j), .25 - .6 * j; px, pz = x - dz * u + dx * v, z + dx * u + dz * v; put(('rock_b', 'rock_a', 'rock_b')[int(abs(px * 9 + j)) % 3], px, pz, r.random() * 360, .62 + .3 * r.random(), y0 - .38 - .1 * j); solid(px, pz, .5)
        put('rock_b', x + dx * 1.3 - dz * .3, z + dz * 1.3 + dx * .3, r.random() * 360, .42, y1 - .26)
    for i in range(11): a = i / 11 * 6.283 + .3; i == 0 or put(('hill_a', 'hill_b')[i % 2], np.sin(a) * 116, 6 + np.cos(a) * 116, np.degrees(a) + 180, .85 + r.random() * .5)
    put('hill_a', GAP[0] - 9, 124, 172, 1.0); put('hill_b', GAP[0] + 13, 128, 190, 1.15)
def plants(X, Z, d, w, house, e, h, plot, tree):
    r = np.random.default_rng(31); cloud = lambda n, s: (lambda a: (a - a.min()) / np.ptp(a))(nd.gaussian_filter(r.random((n, n)), s)); clump, tuft = cloud(120, 2.2), cloud(260, 1.9); pick = lambda a, x, z: a[int((x - X0) / (X1 - X0) * (len(a) - 1)), int((z - Z0) / (Z1 - Z0) * (len(a) - 1))]; SR = np.array(ROUND)
    def boxed(x, z): return any(abs((x - a) * np.cos(rad(f)) - (z - b) * np.sin(rad(f))) < p + .2 and abs((x - a) * np.sin(rad(f)) + (z - b) * np.cos(rad(f))) < q + .2 for a, b, p, q, f in BOX) or np.any(np.hypot(SR[:, 0] - x, SR[:, 1] - z) < SR[:, 2] + .1)
    spots = []; wood = across(X, Z)
    for kind_, want in ((('cosmos_a', 'cosmos_b', 'cosmos_c'), 250), (('susu_a', 'susu_b'), 74), (('reed_a', 'reed_b', 'reed_c'), 210), (('hay_a', 'hay_b', 'hay_c'), 420), (('grass_a', 'grass_b', 'grass_c'), 1150), (('daisy_a', 'daisy_b'), 190), (('bush_a', 'bush_b'), 150), (('pebbles',), 60)):
        k = 0; n = kind_[0].split('_')[0]
        for i in range(160000):
            x, z = X0 + 3 + r.random() * (X1 - X0 - 6), Z0 + 4 + r.random() * (Z1 - Z0 - 7); i, j = int((x - X0) / C), int((z - Z0) / C); q = e[i, j]; forest = wood[i, j]; gap = plot[i, j]
            if d[i, j] < .2 or w[i, j] < .14 or house[i, j] < .3 or q > 1.08 or gap > -.10 or abs(h[min(i + 3, NX - 1), j] - h[max(i - 3, 0), j]) > .62 or np.hypot(x - COURT['x'], z - COURT['z']) < 9.8: continue
            if n == 'cosmos' and not (d[i, j] < 1.3 and pick(clump, x, z) + .25 * r.random() > .56 and not (forest and r.random() < .7)): continue
            if n == 'susu' and not (-.44 < gap < -.14 and not forest and pick(clump, z, x) > .52): continue
            if n == 'reed' and not (w[i, j] < 1.2 and r.random() < .5 or z > 24 and w[i, j] < 2.4): continue
            if n == 'hay' and (gap > -1.4 or pick(tuft, x, z) + r.random() * .22 < .60 or forest and r.random() < .55): continue
            if n == 'grass' and pick(tuft, x, z) + r.random() * .30 + .12 * (-1.2 < gap) < .52: continue
            if n in ('daisy', 'bush') and pick(clump, x, z) + r.random() * .3 < (.60 if n == 'daisy' else .55) or n == 'bush' and (not forest and q < .86 or gap > -1.2): continue
            if n in ('cosmos', 'susu', 'reed') and any(abs(x - a) < .40 and abs(z - b) < .40 for a, b in spots[-500:]) or boxed(x, z): continue
            if n in ('cosmos', 'susu', 'reed'): spots.append((x, z))
            put(kind_[k % len(kind_)], x, z, r.random() * 360, (.92 + r.random() * .30) if n in ('reed', 'susu', 'cosmos') else .85 + r.random() * .4); k += 1
            if k >= want: break
SORGHUM = [(-23.0, 34.0, 5.6, 7.6, 12), (19.4, 41.2, 5.0, 5.6, -24), (-35.4, 31.0, 3.2, 5.0, 30)]          # 수수밭: [가운데 x z, 반지름 둘, 이랑의 방향]
def sorghum():
    r = np.random.default_rng(23); k = 0; SR = np.array(ROUND)
    for cx, cz, a, b, f in SORGHUM:
        d, t = axis(f)
        for i in range(-16, 17):
            for j in range(-16, 17):
                u, v = i * .62 + r.normal() * .05, j * .78 + r.normal() * .05; x, z = cx + d[0] * v + t[0] * u, cz + d[1] * v + t[1] * u
                if (u / a) ** 2 + (v / b) ** 2 > 1 - .16 * r.random() or np.any(np.hypot(SR[:, 0] - x, SR[:, 1] - z) < SR[:, 2] + .35) or edge(x, z) > 1.06 or np.hypot(x - COURT['x'], z - COURT['z']) < 15.4 or any(np.hypot(x - q[0], z - q[1]) < 1.4 for n in TREES for q in S.get(n, ())): continue
                put('susu_' + 'ab'[k % 2], x, z, r.random() * 360, .90 + .22 * r.random()); k += 1
def stands():
    """허수아비가 서는 자리: 배미마다 널찍한 곳 한둘. 길에서 서너 걸음은 떨어진다"""
    r = np.random.default_rng(5); out = []; X = r.uniform(-37, 11, 9000); s = r.uniform(EDGE[0], EDGE[7], 9000); Z = s - bend(X); t = terrace(X, Z); q = np.minimum.reduce([t[1] - BANK, t[2] - RIDGE, t[3] - .22, t[4] - RIDGE]); far = roads(X, Z); SR = np.array(ROUND)
    for x, z, a, d in zip(X, Z, q, far):
        if a < 1.15 or d < 2.6 or any(np.hypot(x - u, z - v) < 4.4 for u, v in out) or np.any(np.hypot(SR[:, 0] - x, SR[:, 1] - z) < SR[:, 2] + .8): continue
        out.append((round(float(x), 2), round(float(z), 2)))
    P = np.array([q for _, pts in ROAD.values() for q in pts]); return [(x, z, round(float(np.arctan2(*(P[np.argmin(np.hypot(P[:, 0] - x, P[:, 1] - z))] - (x, z)))), 2)) for x, z in out]
def place(): [q.clear() for q in (S, BOX, ROUND, LAMP, FLOOD)]; props(); reap(); woods(); sow(); sorghum()
FAIRY = [(21.6, -23.4, 3.2, 8), (30.6, -19.4, 2.8, 6), (26.6, -8.0, 4.0, 11), (21.4, -4.4, 2.2, 5), (26.8, 4.4, 3.2, 8), (33.2, 6.6, 2.6, 5), (22.0, 12.6, 2.4, 5), (-24.6, -1.2, 2.6, 4), (-30.6, 15.8, 2.8, 4)]          # 도토리 요괴이 노는 자리: [x z 너비, 몇]
def add(K):
    place(); X, Z, h, walk, field, wall, d, w, house, e, plot, what, tree = ground(); byte = lambda a: np.clip(np.round(a), 0, 255).astype(np.uint8); H = byte((h + BASE) / UP)
    paint.pictures(K, ('sod', 'oakfall', 'road', 'soil')); K.raw('ground.h', H.T.copy()); K.raw('ground.walk', byte((walk + BASE) / UP).T.copy()); K.raw('ground.wall', byte(128 + wall * 50).T.copy()); K.raw('ground.field', byte(field).transpose(0, 2, 1).copy()); stand = stands(); plants(X, Z, d, w, house, e, h, plot, tree); print('\n물건', sum(map(len, S.values())), {k: len(v) for k, v in S.items() if len(v) > 40}, '허수아비 자리', len(stand))
    roof = ('lookout',); hut = {k: [[0, 0, HOUSE[k]['roof'][0] / 2, HOUSE[k]['roof'][1] / 2, HOUSE[k]['eave'], HOUSE[k]['ridge']]] for k in roof}; line = [[round(float(v), 2) for v in p] for p in FLOW]; c = COURT
    K.head['land'] = dict(cell=C, up=UP, x=X0, z=Z0, nx=NX, nz=NZ, base=BASE, center=CENTER, radius=RADIUS, put=S, box=[], round=[], slant=BOX, lamp=LAMP, warm=[],
        parts=dict(lookout=['lookout', 'lookout_roof'], oak=['oak', 'oak_leaf'], oakb=['oak', 'oakb_leaf'], oldoak=['oldoak', 'oldoak_crown'], bamboo=['bamboo', 'bamboo_leaf']), hut=hut, shade=dict(lookout_roof=[round(2.55 / 3.5 * 1.03, 3)] * 2),
        veil=dict(lookout=[1.9, 0, 1.9], polelamp=[.3, 0, .3], jarlamp=[.35, 0, .4], cart=[1., 0, 1.], stack=[1.15, 0, 1.1], shock=[.6, 0, .6], dummy=[.3, 0, .6], oak=[.45, 3.1, 2.2], oakb=[.45, 3.1, 2.2], oldoak=[1.6, 5., 5.6], bamboo=[.9, 2., 1.7], strawheap=[1.7, 0, 1.6], sheafgate=[2.9, 0, 2.8], drum=[1., 0, 1.], nonggi=[.3, 2., 1.5], yongdure=[.8, 0, .7], susu=[.3, 0, .5], jige=[.5, 0, .5]),
        near=dict(lookout=[15, 36], seop=[13, 99], plank=[13, 99], stack=[12, 32], shock=[10, 99], oak=[10, 30], oakb=[10, 30], oldoak=[17, 42], bamboo=[9, 26], strawheap=[12, 34], sheafgate=[13, 36], drum=[12, 32], nonggi=[13, 99], yongdure=[12, 99], dummy=[11, 99], scareline=[11, 99], jige=[11, 99], mulkko=[10, 99], holtae=[11, 99], nalgari=[11, 99], nutheap=[11, 99], stump=[11, 99], mosslog=[11, 99], bank_a=[9, 99], bank_b=[9, 99], pumpkin_a=[11, 99], pumpkin_b=[11, 99]),
        small=dict(pebbles=34, basket=40, nutheap=60, shroom_a=34, shroom_b=34, mulkko=60, nalgari=70, pumpkin_a=70, pumpkin_b=70), plant=dict(rice=[8, 999, 20], memil=[8, 999, 20], cut=[9, 44], cosmos=[12, 60, 99], susu=[11, 90, 20], stub=[9, 44], hay=[11, 40], grass=[12, 32], reed=[13, 60]),
        sway=dict(rice='crop', memil='crop', cosmos='grass', susu='tall'), tree=['oak', 'oakb', 'oldoak', 'bamboo'], bare=['rice', 'memil', 'cut', 'cosmos', 'shroom', 'nalga'], reap=dict(of=['rice', 'memil'], cut='cut'), air=[0xd9a441, 0xc07a30, 0xe6c46a, 0xa8642e],
        start=[START['x'], START['z'], 0.], view=[START['dist'], START['pitch'], START['fov']], exit=dict(n=dict(ko='고갯마을', x=.05, z=-40.0)), haze=[.80, 1.0], hang=HANG, stream=dict(half=WET, line=line, falls=FALLS, source=dict(x=27.9, z=-44.2, face=12, top=9.4, wide=2.2, y=line[0][2] if line else 0)), flood=FLOOD, court=[c['x'], c['z'], c['r']], lair=[c['x'], round(c['z'] + 4.4, 2), 180], stand=stand, camp=FAIRY,
        perch=[[x, z] for x, z, _ in stand[::2]], day=DAY, sun=dict(at=[-8.5, 11, -5.5], dome=[-.86, .34, -.36]))
DAY = dict(top=0x4f86d2, mid=0xbcd6ea, low=0xf9e9bf, fog=0xe9dcb4, sun=0xfff0cf, sunK=3.35, sky=0xdcecff, earth=0xb59a5e, hemi=1.55, glow=.22, lift=.30, shade=0x6b5448, rim=0xffe2a4, rimK=.30)          # 갠 가을 한낮: 파란 하늘, 금빛 아지랑이
HANG = f'normalize(vec2(-sign(vWorld.x) * smoothstep(37., 45., abs(vWorld.x)) + .0001, mix(1., -1., smoothstep(44., 48., vWorld.z)))) * (vWorld.y - {BASE:.2f}) * 2.'          # 비탈의 무늬는 내리막으로 흐른다: 다랑논은 남쪽, 양옆은 안쪽, 마당 뒤 벼랑은 북쪽
def names():
    """이 사냥터에 나오는 모형들"""
    place(); out = set(S); return out | {'crow', 'sheaf', 'crow_wing', 'lookout_roof', 'oak', 'oak_leaf', 'oakb_leaf', 'oldoak', 'oldoak_crown', 'bamboo', 'bamboo_leaf'} | {k + t for k in ('hay_', 'stub_') for t in 'abc'[:2 if k == 'stub_' else 3]} | {f'{k}_{t}' for k, n in (('cut', 2), ('cosmos', 3), ('susu', 2), ('rice', 3), ('memil', 2)) for t in 'abc'[:n]}
