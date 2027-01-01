"""첫 사냥터 "마을 앞 들판": 자리를 정하고(미터, x 동쪽, z 남쪽) 땅을 구워 묶음에 담는다. python build.py --field 가 부른다.
남쪽 고개(0, 34)에서 시작해 북으로 길을 따라간다. 개울 위 돌다리를 건너면 서쪽은 억새밭과 빈집(먼지 꼬마), 동쪽은 추수한 논(들쥐), 북쪽 끝의 선돌 마당에는 먼지 대왕이 잔다."""
import numpy as np
import ground as paint
from plan import axis, melt, smooth, rad
from vox import nd
BASE = 2.; C, UP = .1, .05; BOUND = X0, X1, Z0, Z1 = -50., 50., -60., 48.; NX, NZ = round((X1 - X0) / C), round((Z1 - Z0) / C)
START = dict(x=0., z=33.4, dist=10.5, pitch=.20, fov=50); CENTER, RADIUS = (0., -3.5), (40., 44.5)
s3 = lambda v, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)); edge = lambda x, z: (np.abs((x - CENTER[0]) / RADIUS[0]) ** 3 + np.abs((z - CENTER[1]) / RADIUS[1]) ** 3) ** (1 / 3)
ROAD = {k: (w, [tuple(map(float, q)) for q in smooth(p, 4)]) for k, (w, p) in dict(
    main=(3.0, [(0, 52), (0, 40), (.3, 33), (-.9, 26), (.9, 18), (.5, 11), (0, 6.8), (0, -.8), (-.5, -5), (.1, -10), (1.4, -16), (2, -22), (2, -25)]),
    hut=(2.0, [(-.3, -8.4), (-6, -9.4), (-12, -11.6), (-17, -11.4), (-21.4, -10.8)]),
    barn=(2.1, [(-.2, -9.2), (5.6, -9.8), (10.6, -9.0), (12.4, -8.8)]),
    ford=(1.3, [(-21.2, -10.4), (-23.4, -5), (-23.9, -.6), (-23.4, 4.8), (-19.6, 11.2), (-11, 17.4), (-4, 20.6), (.3, 21.2)]),
    low=(1.6, [(.6, 19.6), (5, 19.4), (9.4, 18.8)]), plank=(1.3, [(21.2, -.4), (21.9, 3.8), (21.0, 9.8), (20.6, 11.4)])).items()}
STREAM = [(-58, -7), (-46, -5), (-36, -1.5), (-29, .9), (-21, 2.3), (-12, 2.4), (-5, 2.8), (0, 3), (5, 3.2), (12, 4.6), (18, 6.2), (24, 7.4), (32, 10), (40, 13.6), (58, 19)]; LEVEL = [-.35, -.45, -.6, -.7, -.8, -.9, -.95, -1., -1.02, -1.06, -1.1, -1.12, -1.2, -1.3, -1.5]; WET = 1.7
FLOW = smooth(np.column_stack([STREAM, LEVEL])); RIVER = [tuple(p[:2]) for p in FLOW]; DEEP = [p[2] for p in FLOW]
BRIDGE = dict(arch=dict(x=0, z=3.0, long=6.4, wide=2.9, turn=0, y=.0, rise=.85), ford=dict(x=-23.75, z=1.85, long=5.4, wide=1.2, turn=-9, y=.02, rise=.05), plank=dict(x=21.6, z=6.95, long=5.2, wide=2.6, turn=-11, y=-.02, rise=.12)); FREE = dict(arch=1.24, plank=1.1, ford=.74)
COURT = dict(x=2., z=-35.2, r=11., y=1.35); GAP = 3.2, 5.4                 # 대왕의 마당, 그 뒤로 먼 산이 보이는 벼랑 사이의 틈(가운데 x, 반폭)
# 논: 덩이마다 [가운데 x z, 돌림] 과 그 안의 배미 [u, v, 너비, 깊이, 바닥 높이]. 배미 사이는 논둑
PADDY = [((23.4, -12.6, 6.), [(u, v, 11.2, 7., y) for v, y in ((-7.7, .16), (0, .04), (7.7, -.08)) for u in (-5.95, 5.95)]), ((20.4, 19.6, -7.), [(u, v, 10.4, 7.1, y) for v, y in ((-3.9, -.12), (3.9, -.01)) for u in (-5.5, 5.5)])]
MOUND = [(-14, -21, 7.5, 5.5, .95), (-32, -25, 8, 7, 1.6), (-31, 13, 8, 7, 1.5), (-13.5, 12.5, 7, 4.5, .8), (-24, 25, 8, 6, 1.3), (-35, -7, 5, 4, .9), (-8.5, -29, 5, 5, .8), (10.5, 30, 5, 4, .9), (17, -28, 7, 4, .9)]
SILVER = [(-13.5, -20.5, 7.4, 5.0), (-31.5, -24, 6.8, 6.4), (-14, 12.6, 6.8, 4.4), (-32, 12.6, 6.4, 7.), (-25, 25.4, 7.6, 4.8), (-8.4, -28.6, 4.4, 4.4), (-34.6, -5.6, 3.6, 3.4), (12.5, 30.4, 5.4, 3.2), (16.6, -28.6, 6.6, 2.8)]          # 억새 무리
NEST = [(-15.4, -14.6), (-27.4, -9.4), (-18.8, -19.8), (-29.6, -19.6), (-10.4, -14.2), (-28.6, 7.6), (-17.4, 8.0), (-9.4, 14.6), (-24.8, 18.6), (-34.4, 2.6), (-5.4, -21.4), (-14.8, 27.6), (-5.4, 23.9), (5.0, 15.5)]          # 먼지 더미: 먼지 꼬마가 여기서 다시 뭉친다
S, BOX, ROUND, LAMP, HOUSE = {}, [], [], [], dict(house=dict(x=-24.4, z=-15.0, face=26, body=(6.2, 4.2), roof=(6.9, 5.4), eave=2.4, ridge=4.4), lookout=dict(x=9.6, z=-3.6, face=-38, body=(2.55, 2.55), roof=(3.5, 3.5), eave=2.95, ridge=4.45))
def put(n, x, z, a=0., s=1., y=None): S.setdefault(n, []).append([round(float(x), 3), round(float(z), 3), round(float(rad(a)), 3), round(float(s), 3)] + ([] if y is None else [round(BASE + float(y), 3)]))
def solid(x, z, r): ROUND.append([round(float(x), 2), round(float(z), 2), round(float(r), 2)])
def block(x, z, w, d, face=0.): BOX.append([round(float(x), 3), round(float(z), 3), round(w / 2, 3), round(d / 2, 3), face])
def frame(b, u, v): (cx, cz, f) = b; d, t = axis(f); return cx + t[0] * u + d[0] * v, cz + t[1] * u + d[1] * v
def inframe(b, X, Z): (cx, cz, f) = b; d, t = axis(f); return (X - cx) * t[0] + (Z - cz) * t[1], (X - cx) * d[0] + (Z - cz) * d[1]
_seen = {}
def along(X, Z, pts, vals=None, reach=9.):
    """꺾은줄까지의 거리와, 가장 가까운 자리의 값. 땅 전체를 잴 때는 줄에서 reach 안쪽만 재고(밖은 99) 한 번 잰 것은 다시 쓴다"""
    big = np.size(X) > 1e5; key = (id(pts), id(vals))
    if big and key in _seen: return _seen[key]
    best = np.full(np.shape(X), 99.); val = np.zeros(np.shape(X)); val[:] = vals[0] if vals else 0
    for i, ((ax, az), (bx, bz)) in enumerate(zip(pts, pts[1:])):
        q = np.s_[max(0, int((min(ax, bx) - reach - X0) / C)):max(0, int((max(ax, bx) + reach - X0) / C)), max(0, int((min(az, bz) - reach - Z0) / C)):max(0, int((max(az, bz) + reach - Z0) / C))] if big else np.s_[...]
        x, z = X[q], Z[q]; dx, dz = bx - ax, bz - az; k = np.clip(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); d = np.hypot(x - ax - k * dx, z - az - k * dz); m = d < best[q]; best[q] = np.where(m, d, best[q])
        if vals is not None: val[q] = np.where(m, vals[i] + (vals[i + 1] - vals[i]) * k, val[q])
    if big: _seen[key] = best, val
    return best, val
def water(X, Z): d, y = along(X, Z, RIVER, DEEP); return d - WET, y
def way(X, Z, wob=0.):
    """길까지의 거리(안쪽은 음수). 빈집 마당과 대왕의 마당도 길처럼 맨흙이다"""
    d = np.full(np.shape(X), 99.)
    for w, pts in ROAD.values(): d = melt(d, along(X, Z, pts)[0] - w / 2 - .14 * wob, 1.2)
    return melt(d, (np.hypot((X + 22.6) / 4.0, (Z + 11.0) / 2.4) - 1) * 2.4 - .2 * wob, 1.)
def paddy(X, Z):
    """논바닥까지의 거리(안쪽은 음수), 그 바닥 높이, 둘레 논둑 꼭대기의 높이"""
    d = np.full(np.shape(X), 99.); y = np.zeros(np.shape(X)); top = np.full(np.shape(X), -99.)
    for b, L_ in PADDY:
        U, V = inframe(b, X, Z)
        for u, v, w, q, f in L_: a, e = np.abs(U - u) - w / 2, np.abs(V - v) - q / 2; k = np.where((a > 0) & (e > 0), np.hypot(a, e), np.maximum(a, e)); y = np.where(k < d, f, y); d = np.minimum(d, k); top = np.where(k < .62, np.maximum(top, f + .20), top)
    return d, y, top
def height(X, Z, noise=0.):
    h = np.interp(Z, [-60, -54, -49, -42, -30, -22, 48], [9.5, 6.2, 3.2, 1.5, .5, 0, 0]); k = np.exp(-((X - GAP[0]) / GAP[1]) ** 4) * (Z < -40); h = h * (1 - k) + np.interp(Z, [-60, -52, -46, -42], [2.6, 2.9, 2.0, 1.5]) * k; h = h + 5.5 * np.clip((np.abs(X) - 37) / 11, 0, 1) ** 1.4
    for x, z, a, b, k in MOUND: h = h + k * np.exp(-((X - x) / a) ** 2 - ((Z - z) / b) ** 2)
    r = along(X, Z, ROAD['main'][1])[0]; h = h + s3(Z, 33, 38) * np.clip(r - 3.7, 0, 5.6) * 1.0 + noise
    near = np.minimum.reduce([along(X, Z, p)[0] - w / 2 for w, p in ROAD.values()]); k = (1 - s3(near, .3, 2.4)) * (Z > -26); h = h * (1 - k) + np.interp(Z, [-26, -20, 48], [.9, 0, 0]) * k
    o = HOUSE['house']; k = 1 - s3(np.hypot((X - o['x']) / 1.25, Z - o['z'] - .8), 3.6, 6.2); h = h * (1 - k) + .10 * k
    c = COURT; r = np.hypot(X - c['x'], Z - c['z']); k = 1 - s3(r, c['r'], c['r'] + 4.4); h = h * (1 - k) + (c['y'] + noise * .06) * k
    d, y, top = paddy(X, Z); rim = np.where(top > -9, top, 0.); far = np.clip(d - .62, 0, 9); k = d < 4; dike = np.where(d < .62, rim, .18 - far * .5); h = np.where(d <= 0, y, np.where(k, np.where(d < .62, dike, np.maximum(h, dike)), h))
    d, y = water(X, Z); bank = y - .02 + np.clip(d, 0, 9) * 1.35; bed = y - .5 * np.clip(-d / .7, .25, 1); return np.where(d < 0, np.minimum(h, bed), np.minimum(h, np.maximum(bank, y + .06)))
def deck(X, Z):
    h = np.full(np.shape(X), -99.)
    for b in BRIDGE.values(): d, t = axis(b['turn']); u = (X - b['x']) * d[0] + (Z - b['z']) * d[1]; v = (X - b['x']) * t[0] + (Z - b['z']) * t[1]; k = np.clip(np.abs(u) / (b['long'] / 2), 0, 1); h = np.where((np.abs(u) < b['long'] / 2 + .05) & (np.abs(v) < b['wide'] / 2), np.maximum(h, b['y'] + b['rise'] * (1 - k ** 2)), h)
    return h
def ground():
    r = np.random.default_rng(6); x = X0 + (np.arange(NX) + .5) * C; z = Z0 + (np.arange(NZ) + .5) * C; X, Z = np.meshgrid(x, z, indexing='ij'); g = lambda s: (lambda a: (a - a.mean()) / a.std())(nd.gaussian_filter(r.random((NX, NZ)), s / C)); n1, n2, n4 = g(2.1), g(.8), g(4.8); d = way(X, Z, n2); w, _ = water(X, Z); e = edge(X, Z); rice, _, _ = paddy(X, Z); court = np.hypot(X - COURT['x'], Z - COURT['z'])
    h = height(X, Z, (n1 * .020 + n4 * .07) * np.clip(d / 1.5, 0, 1) * np.clip(w / 1.5, 0, 1) * np.clip(rice / 1.5, 0, 1) + np.clip(e - .97, 0, 1) * 9 * (1 - np.clip(1 - d / 3, 0, 1)))
    for a, b, p, q, f in BOX: fr, t = axis(f); u, v = (X - a) * t[0] + (Z - b) * t[1], (X - a) * fr[0] + (Z - b) * fr[1]; m = (np.abs(u) < p + .25) & (np.abs(v) < q + .25); h[m] = np.median(h[m]) if m.any() else 0
    many = lambda a: a.reshape(NX // 2, 2, NZ // 2, 2).mean((1, 3)).repeat(2, 0).repeat(2, 1); out = (many(e) > 1.03) & (many(d) > .5) & (many(w) > 1.); h = np.where(out, np.round(many(h) / .2) * .2, h)
    house = np.full(X.shape, 9.)
    for o in HOUSE.values(): fr, t = axis(o['face']); u, v = np.abs((X - o['x']) * t[0] + (Z - o['z']) * t[1]) - o['body'][0] / 2, np.abs((X - o['x']) * fr[0] + (Z - o['z']) * fr[1]) - o['body'][1] / 2; house = np.minimum(house, np.hypot(np.maximum(u, 0), np.maximum(v, 0)))
    tree = np.full(X.shape, 9.)
    for k in ('maple', 'pine', 'persimmon'):
        for a in S.get(k, ()): i0, i1, j0, j1 = [int(np.clip(v, 0, m)) for v, m in (((a[0] - 4 - X0) / C, NX), ((a[0] + 4 - X0) / C, NX), ((a[1] - 4 - Z0) / C, NZ), ((a[1] + 4 - Z0) / C, NZ))]; q = np.s_[i0:i1, j0:j1]; tree[q] = np.minimum(tree[q], np.hypot(X[q] - a[0], Z[q] - a[1]) / (1.25 if k == 'maple' else 1.))
    leaf = n4 * .40 + n1 * .40 + n2 * .25 + (e - .92) * 5 - 1.15 + 2.2 * np.clip(1 - tree / 2.3, 0, 1) + 1.0 * np.clip((-42 - Z) / 5, 0, 1) - np.clip(1 - d / .8, 0, 1) * .9 - 2. * np.clip(1 - w / 1.6, 0, 1); leaf = np.clip(leaf, -.75, 2); leaf = np.where(rice < .9, np.minimum(leaf, -.45), leaf); leaf = np.where(rice < .02, -2., leaf)          # 낙엽 값이 -1 아래면 논흙
    grove = np.max([np.exp(-(((X - a) / p) ** 2 + ((Z - b) / q) ** 2)) for a, b, p, q in SILVER], 0); s = 1 + n1 * .05 + n4 * .07 - .10 * grove; s = np.minimum(s, 1 - np.clip(1 - house / .6, 0, 1) ** 1.4 * .45); s = np.where(w < .25, .62 + .38 * np.clip(w / .25, 0, 1), s); s = np.where(rice < 0, s * (.90 - .12 * np.clip(1 + rice / .5, 0, 1)), s)
    for p, q, k in ROUND: s = np.minimum(s, 1 - np.clip(1 - (np.hypot(X - p, Z - q) - k) / .5, 0, 1) ** 1.4 * .4)
    dust = np.max([np.clip(1 - np.hypot(X - a, Z - b) / 2.6, 0, 1) for a, b in NEST] + [np.clip(1 - np.hypot(X - COURT['x'], Z - COURT['z'] + 2) / 6.5, 0, 1) * .8], 0); s = s * (1 - .16 * dust)
    rut = np.clip(1 - np.abs(np.abs(along(X, Z, ROAD['main'][1])[0] + n2 * .04) - .58) / .5, 0, 1) * np.clip((Z + 20) / 4, 0, 1); rut *= np.clip(-d / .16, 0, 1); rut -= .18 * np.clip(-n1 - 1.2, 0, 1); turn = np.arctan2(X - COURT['x'], Z - COURT['z']); q = (court / 1.7 + turn / 6.2832 * 2 + n4 * .05) % 1; sweep = np.maximum.reduce([np.clip((.092 - np.abs(q - a)) / .036, 0, 1) for a in (.12, .30, .48)]) * ((n1 * .8 + n2 * .5 + np.sin(turn * 5 + court * 1.9) * .7) > -.55) * np.clip((7.2 - court) / .8, 0, 1) * np.clip((court - .7) / .4, 0, 1); rut = np.maximum(rut, sweep); d = np.minimum(d, np.maximum(court - 7.6 - n1 * .5 - n2 * .22, -2)); d = np.where(rice < .7, np.maximum(d, .5), d)          # 마당은 밟아 다져진 맨흙
    over = deck(X, Z); walk = np.maximum(h, over); stop = (e > 1) & ~((np.abs(X) < 2.6) & (Z > 30) & (Z < 41.6)); wet = w < .12
    for k, b in BRIDGE.items(): f, t = axis(b['turn']); u, v = (X - b['x']) * f[0] + (Z - b['z']) * f[1], (X - b['x']) * t[0] + (Z - b['z']) * t[1]; on = np.abs(u) < b['long'] / 2 + .5; wet &= ~(on & (np.abs(v) < FREE[k])); stop |= on & (np.abs(np.abs(v) - FREE[k] - .10) < .10) & (np.abs(u) < b['long'] / 2 - .1)
    for ax in (0, 1): stop |= np.abs(np.roll(walk, -1, ax) - np.roll(walk, 1, ax)) > .42
    stop |= wet
    for a, b, p, q, f in BOX: fr, t = axis(f); stop |= (np.abs((X - a) * t[0] + (Z - b) * t[1]) < p) & (np.abs((X - a) * fr[0] + (Z - b) * fr[1]) < q)
    for a, b, k in ROUND: stop |= np.hypot(X - a, Z - b) < k
    wall = (nd.distance_transform_edt(~stop) - nd.distance_transform_edt(stop)) * C; wall -= np.sign(wall) * C / 2
    return X, Z, h, walk, np.stack([128 + d * 80, 128 + leaf * 60, s * 128, rut * 255]), wall, d, w, house, e, rice

def lamps():
    def jar(x, z, y=0., s=1.): put('jarlamp', x, z, (x * 37 + z * 11) % 360, s); solid(x, z, .3); LAMP.append([round(x, 2), round(BASE + y + .74 * s, 3), round(z, 2), 1.15 * s, .75, 1])
    def pole(x, z, a, y=0.): put('polelamp', x, z, a); solid(x, z, .14); d, t = axis(a); LAMP.append([round(float(x + t[0] * .62), 2), round(BASE + y + 2.04, 3), round(float(z + t[1] * .62), 2), 1.0, 1.1, 1])
    for x, z in ((-2.5, 31.4), (2.9, 31.2), (-2.0, 7.3), (2.1, 7.5), (-2.1, -1.3), (1.9, -1.5), (-2.3, -12.2)): jar(x, z)
    for a, r in ((16.5, 11.5), (-16.5, 11.5), (91, 11.3), (-89, 11.3), (163, 10.9), (-160, 10.9)): jar(COURT['x'] + np.sin(rad(a)) * r, COURT['z'] + np.cos(rad(a)) * r, COURT['y'])          # 대왕의 마당을 두른 도깨비불 단지
    for x, z, a in ((-18.9, -9.4, 200), (7.4, -7.5, 190), (-21.9, 6.6, 30), (23.9, 2.6, 190), (10.0, 20.9, 10), (-2.6, 19.6, 0)): pole(x, z, a)
def props():
    o = HOUSE['house']; block(o['x'], o['z'], *o['body'], o['face']); put('house', o['x'], o['z'], o['face']); o = HOUSE['lookout']; block(o['x'], o['z'], *o['body'], o['face']); put('lookout', o['x'], o['z'], o['face']); f, t = axis(o['face']); block(o['x'] + f[0] * 1.65, o['z'] + f[1] * 1.65, .95, 1.0, o['face'])
    for k, b in BRIDGE.items(): put(k, b['x'], b['z'], b['turn'], 1., b['y'])
    # 어귀: 장승과 솟대, 돌탑
    put('angry', -2.9, 28.9, 184); put('gentle', 3.0, 28.7, 176); solid(-2.9, 28.9, .42); solid(3.0, 28.7, .4)
    for x, z, a in ((4.7, 30.0, 190), (5.5, 29.2, 150), (-4.6, 30.2, 170)): put('sotdae', x, z, a); solid(x, z, .15)
    put('pagoda', -6.0, 28.6, 160); solid(-6.0, 28.6, .85); put('pagoda', -4.9, -23.6, 40, .9); solid(-4.9, -23.6, .78)
    # 빈집: 깨진 장독, 장독대, 무너진 돌담
    for x, z, a, s in ((-19.6, -14.6, -20, 1.), (-28.6, -12.0, 35, .9), (-16.4, -9.6, 60, .85)): put('jar_tip', x, z, a, s); solid(x, z, .62 * s)
    put('jars', -28.9, -16.4, 118); block(-28.9, -16.4, 1.05, 3.04, 28); put('mortar', -21.0, -13.2, 0); solid(-21.0, -13.2, .33); put('logs', -26.9, -11.9, 30); solid(-26.9, -11.9, .7); put('persimmon', -19.4, -17.6, 40, 1.1); solid(-19.4, -17.6, .35)
    for x, z, a, n in ((-18.2, -12.9, 68, 'wall_a'), (-17.2, -15.7, 72, 'wall_b'), (-29.9, -10.9, -28, 'wall_end'), (-31.5, -13.0, 118, 'wall_a')): put(n, x, z, a); block(x, z, 1.2 if n == 'wall_end' else 3.0, .5, a)
    for i, (x, z) in enumerate(NEST): k = 'abc'[i % 3]; s = .86 + .1 * (i % 4); put('drift_' + k, x, z, i * 71 % 360, s); solid(x, z, dict(a=.52, b=.80, c=.40)[k] * s)
    # 논: 그루터기, 볏가리, 맞세운 볏단, 논둑의 볏단 줄, 허수아비, 달구지
    A, B = PADDY[0][0], PADDY[1][0]; stacks = [(A, -9.7, -9.3), (A, 9.4, -9.5), (A, 2.0, -5.7), (A, -9.5, 6.3), (B, 3.0, 5.6), (B, -8.6, -5.3)]
    for i, (b, u, v) in enumerate(stacks): x, z = frame(b, u, v); put('stack', x, z, i * 83 % 360, .88 + .07 * (i % 3)); solid(x, z, 1.12)
    shocks = [(A, -9.4 + i * 1.75, -1.9) for i in range(4)] + [(A, 2.9 + i * 1.8, 2.1) for i in range(4)] + [(A, 3.4 + i * 1.75, 9.6) for i in range(4)] + [(A, -3.0, -10.1 + i * 1.7) for i in range(3)] + [(B, -9.4 + i * 1.8, 2.0) for i in range(4)] + [(B, 2.6 + i * 1.8, -5.7) for i in range(4)]
    for i, (b, u, v) in enumerate(shocks): x, z = frame(b, u + .12 * np.sin(i * 3.), v + .12 * np.sin(i * 5.)); put('shock', x, z, b[2] + (i * 37 % 30) - 15, .94 + .1 * (i % 3) / 2); solid(x, z, .62)
    for b, u0, u1, v in ((A, -11.0, -1.4, 3.85), (A, 1.4, 9.0, -3.85), (B, -10.2, -2.4, .0), (B, 4.2, 10.4, .0)):
        for i, u in enumerate(np.arange(u0, u1, .52)): x, z = frame(b, u, v); put('sheaf', x, z, b[2] + (i * 53 % 40) - 20, .9 + .14 * ((i * 7) % 5) / 5)
        m = frame(b, (u0 + u1) / 2, v); block(m[0], m[1], u1 - u0 + .3, .5, b[2])
    for b, u, v, a in ((A, -5.6, .9, 190), (B, 5.2, -2.4, -20), (A, 6.4, -7.4, 30)): x, z = frame(b, u, v); put('scare', x, z, b[2] + a); solid(x, z, .2)
    put('cart', 10.4, -12.3, 28); block(10.4, -12.3, 1.3, 2.3, 28); put('sacks', 12.0, -2.6, -20); solid(12.0, -2.6, .6); put('basket', 7.7, -2.0, 0); solid(7.7, -2.0, .33)
    full = [(a[0], a[1], 1.3 if n == 'stack' else .5) for n in ('stack', 'shock', 'scare') for a in S[n]]; k = 0
    for b, L_ in PADDY:
        for u, v, w, q, _ in L_:
            for i in range(int(w / 1.2)):
                for j in range(int(q / 1.2)):
                    x, z = frame(b, u + (i - (int(w / 1.2) - 1) / 2) * 1.2, v + (j - (int(q / 1.2) - 1) / 2) * 1.2)
                    if any(np.hypot(x - a, z - c) < r for a, c, r in full): continue
                    put('stub_' + 'ab'[k % 2], x, z, b[2] + 90 * (k * 7 % 4)); k += 1
    # 대왕의 마당: 둥글게 선 돌, 금줄 친 어귀, 고인돌, 걷어 온 빗자루
    c = COURT; at = lambda a, r: (c['x'] + np.sin(rad(a)) * r, c['z'] + np.cos(rad(a)) * r)
    for a, n, s, r in ((41, 'stone_b', 1.05, 10.4), (76, 'stone_c', .98, 10.7), (-40, 'stone_a', .96, 10.5), (-74, 'stone_d', 1.1, 10.6), (-103, 'stone_c', 1.04, 10.8), (-138, 'stone_b', 1.14, 10.9), (140, 'stone_a', 1.08, 10.8)): x, z = at(a, r); put(n, x, z, a + 180 + (a % 7) - 3, s); solid(x, z, .68 * s)
    x, z = at(108, 10.6); put('fallen', x, z, 30); block(x, z, 2.7, .95, 30); x, z = at(0, 10.3); put('ropegate', x, z, 0); [solid(x + s * 1.9, z, .46) for s in (-1, 1)]
    x, z = at(180, 8.6); put('throne', x, z, 0); block(x, z, 4.3, 1.75, 0); x, z = at(-142, 7.4); put('hoard', x, z, 28); block(x, z, 2.6, 1.4, 28)
    for a, r, n, s in ((150, 7.0, 'drift_b', .9), (116, 7.6, 'drift_a', 1.), (-112, 7.8, 'drift_c', 1.1), (64, 8.6, 'drift_c', .9), (-60, 8.8, 'drift_b', .8), (-166, 7.6, 'drift_a', .85), (22, 9.2, 'drift_a', .8)): x, z = at(a, r); put(n, x, z, a * 3, s); solid(x, z, dict(a=.52, b=.80, c=.40)[n[-1]] * s)
    lamps()
def woods():
    r = np.random.default_rng(17); T = []; one = lambda f, x, z: f(np.array([x]), np.array([z]))
    def plant(n, x, z, s=1.): put(n, x, z, r.random() * 360, s); T.append((x, z)); solid(x, z, dict(maple=.30, pine=.38, persimmon=.32, rock_a=.92, rock_b=.56, rock_c=.95)[n] * s)
    for n, x, z, s in (('maple', -8.8, 7.6, 1.1), ('pine', 7.0, 13.6, 1.1), ('maple', -5.4, -16.2, 1.05), ('pine', 9.6, -18.4, 1.15), ('persimmon', 6.2, 24.6, 1.05), ('maple', -33.0, -1.0, 1.1), ('pine', -13.4, -25.8, 1.2), ('pine', -20.6, 17.0, 1.15), ('maple', -8.6, 26.2, 1.05), ('maple', 33.6, 2.6, 1.1), ('pine', 31.2, 15.6, 1.1), ('persimmon', 13.2, 9.4, 1.),
                       ('rock_b', 3.6, -4.4, .9), ('rock_a', -5.2, 4.9, .8), ('rock_c', 8.8, 7.4, .8), ('rock_b', -11.4, -.6, .9), ('rock_a', -30.6, 4.4, .9), ('rock_b', 27.6, 10.9, .9), ('rock_b', -4.6, 12.4, .9), ('rock_a', 7.4, -24.2, 1.), ('rock_b', -7.6, -24.4, 1.)): plant(n, x, z, s)
    near = lambda x, z, d: all(np.hypot(x - a, z - b) > d for a, b in T); k = 0
    for i in range(9000):
        x, z = X0 + 2 + r.random() * (X1 - X0 - 4), Z0 + 5 + r.random() * (Z1 - Z0 - 8); q = edge(x, z)
        if q < .86 or q > 1.18 or r.random() > (q - .74) * 2.6 or not near(x, z, 3.0 if q > .96 else 3.8) or one(way, x, z)[0] < 1.8 or one(water, x, z)[0][0] < 1.4 or one(paddy, x, z)[0][0] < 1.6 or np.hypot(x - COURT['x'], z - COURT['z']) < 13.2 or any(np.hypot(x - o['x'], z - o['z']) < 5 for o in HOUSE.values()): continue
        plant(['maple', 'pine', 'pine', 'maple', 'persimmon', 'pine', 'maple', 'rock_a'][k % 8], x, z, .98 + r.random() * .36); k += 1
        if k > 104: break
    def cliff(n, x, z, a, s, y=None):
        """벼랑 밑동이 비탈 위로 떠 보이지 않게, 앞면 세 곳 가운데 가장 낮은 땅보다 더 깊이 묻는다"""
        d, t = axis(a); P = [(x + d[0] * 1.5 * s + t[0] * u * 3.5 * s, z + d[1] * 1.5 * s + t[1] * u * 3.5 * s) for u in (-1, 0, 1)]; low = float(height(np.array([p[0] for p in P]), np.array([p[1] for p in P])).min()); put(n, x, z, a, s * 1.06, min(low - .7, 99 if y is None else y))
    for i in range(30):                                         # 벼랑 밑에 굴러 내린 바위: 벼랑과 비탈이 만나는 곧은 줄을 끊는다
        x = -44 + i * 3.05 + r.random() * 1.6; z = -50.3 + r.random() * 1.9 + .0030 * x * x
        if abs(x - GAP[0]) > 2.4: put(('rock_a', 'rock_c', 'rock_a', 'rock_b')[i % 4], x, z, r.random() * 360, 1.5 + r.random() * 1.2)
    for s in (-1, 1):
        for i in range(15):
            z = -42 + i * 5.3 + r.random() * 2; put(('rock_c', 'rock_a', 'rock_b')[i % 3], s * (43.2 + r.random() * 1.4), z, r.random() * 360, 1.3 + r.random() * .9) if abs(z - (-5.5 if s < 0 else 15.2)) > 3.6 else None
    c = 0
    for i in range(28):                                         # 북쪽을 막는 벼랑과 양옆
        x = -46 + i * 3.4; z = -53.2 - 1.3 * np.sin(i * 1.7) + .0035 * x * x; a, s = (r.random() - .5) * 18, 1.35 + r.random() * .5; c += 1; side = x - GAP[0]
        if abs(side) < GAP[1] + 1.: continue
        cliff(('cliff_a', 'cliff_b')[c % 2], x, z, a - (26 * np.sign(side) if abs(side) < GAP[1] + 4.4 else 0), s * (1.12 if abs(side) < GAP[1] + 4.4 else 1), 1.6 if abs(side) < GAP[1] + 4.4 else None)
    for s in (-1, 1):
        for i in range(14): z = -44 + i * 5.8; cliff(('cliff_b', 'cliff_a')[i % 2], s * (46.4 + 1.3 * np.sin(i * 2.2)), z, -s * 90 + (r.random() - .5) * 22, 1. + r.random() * .4) if abs(z - (-5.5 if s < 0 else 15.2)) > 3.4 else None
    for x, z, a, s in ((-9.4, 41.8, 124, 1.35), (-8.2, 46.8, 96, 1.3), (9.6, 41.4, -126, 1.4), (8.4, 46.6, -94, 1.3), (-15.8, 43.2, 164, 1.25), (16.1, 43.2, -164, 1.3), (-23.5, 43.2, 180, 1.1), (23.8, 43.2, 180, 1.15), (-31.5, 41.6, 172, 1.15), (31.8, 41.4, -172, 1.1), (-39.5, 38.4, 142, 1.2), (39.6, 38.2, -142, 1.2)): cliff('cliff_a' if c % 2 else 'cliff_b', x, z, a, s, .4 if abs(x) < 10 else 3.4 if abs(x) < 17 else None); c += 1
    for i in range(11): a = i / 11 * 6.283 + .3; i == 5 or put(('hill_a', 'hill_b')[i % 2], np.sin(a) * 116, -6 + np.cos(a) * 116, np.degrees(a) + 180, .85 + r.random() * .5)
    put('hill_a', GAP[0] + 7, -109, 8, .95); put('hill_b', GAP[0] - 12, -112, -10, 1.1)          # 대왕의 마당 뒤 틈으로 보이는 먼 산
def plants(d, w, house, e, h, rice):
    r = np.random.default_rng(31); cloud = lambda n, s: (lambda a: (a - a.min()) / np.ptp(a))(nd.gaussian_filter(r.random((n, n)), s)); clump, tuft = cloud(120, 2.2), cloud(260, 1.9); pick = lambda a, x, z: a[int((x - X0) / (X1 - X0) * (len(a) - 1)), int((z - Z0) / (Z1 - Z0) * (len(a) - 1))]
    def boxed(x, z): return any(abs((x - a) * np.cos(rad(f)) - (z - b) * np.sin(rad(f))) < p + .2 and abs((x - a) * np.sin(rad(f)) + (z - b) * np.cos(rad(f))) < q + .2 for a, b, p, q, f in BOX) or any(np.hypot(x - a, z - b) < k + .1 for a, b, k in ROUND) or any(np.hypot(x - a, z - b) < 1.0 for a, b in NEST)
    grove = lambda x, z: max(1.25 - ((x - a) / p) ** 2 - ((z - b) / q) ** 2 for a, b, p, q in SILVER); spots = []
    for kind, want in ((('reed_a', 'reed_b', 'reed_c'), 760), (('hay_a', 'hay_b', 'hay_c'), 1000), (('grass_a', 'grass_b', 'grass_c'), 1150), (('daisy_a', 'daisy_b'), 230), (('bush_a', 'bush_b'), 170), (('pebbles',), 60)):
        k = 0; n = kind[0].split('_')[0]
        for i in range(160000):
            x, z = X0 + 3 + r.random() * (X1 - X0 - 6), Z0 + 5 + r.random() * (Z1 - Z0 - 8); i, j = int((x - X0) / C), int((z - Z0) / C); q = e[i, j]
            if d[i, j] < .2 or w[i, j] < .14 or house[i, j] < .3 or q > 1.08 or rice[i, j] < .3 + .5 * (n == 'reed') or abs(h[min(i + 3, NX - 1), j] - h[max(i - 3, 0), j]) > .5: continue
            g = grove(x, z)
            if n == 'reed' and not (r.random() < g * 1.1 or w[i, j] < 1.5 and r.random() < .30 or q > .94 and r.random() < .12): continue
            if n == 'hay' and pick(tuft, x, z) + r.random() * .22 + .30 * (0 < g < .55) < .60 or n == 'hay' and g > .7: continue
            if n == 'grass' and pick(tuft, x, z) + r.random() * .30 < .50: continue
            if n in ('daisy', 'bush') and pick(clump, x, z) + r.random() * .3 < (.62 if n == 'daisy' else .55) or n == 'bush' and q < .80 and r.random() < .8: continue
            if n == 'reed' and any(abs(x - a) < .42 and abs(z - b) < .42 for a, b in spots[-400:]) or boxed(x, z): continue
            if n == 'reed': spots.append((x, z))
            put(kind[k % len(kind)], x, z, r.random() * 360, (.92 + r.random() * .36) if n == 'reed' else .85 + r.random() * .4); k += 1
            if k >= want: break
def place(): [q.clear() for q in (S, BOX, ROUND, LAMP)]; props(); woods()
def add(K):
    place(); X, Z, h, walk, field, wall, d, w, house, e, rice = ground(); byte = lambda a: np.clip(np.round(a), 0, 255).astype(np.uint8); H = byte((h + BASE) / UP)
    paint.pictures(K, ('turf', 'litter', 'road', 'soil')); K.raw('ground.h', H.T.copy()); K.raw('ground.walk', byte((walk + BASE) / UP).T.copy()); K.raw('ground.wall', byte(128 + wall * 50).T.copy()); K.raw('ground.field', byte(field).transpose(0, 2, 1).copy()); plants(d, w, house, e, h, rice); print('\n물건', sum(map(len, S.values())), {k: len(v) for k, v in S.items() if len(v) > 40})
    hut = {k: [[0, 0, o['roof'][0] / 2, o['roof'][1] / 2, o['eave'], o['ridge']]] for k, o in HOUSE.items()}; line = [[round(float(v), 2) for v in p] for p in FLOW]; c = COURT
    K.head['land'] = dict(cell=C, up=UP, x=X0, z=Z0, nx=NX, nz=NZ, base=BASE, center=CENTER, radius=RADIUS, put=S, box=[], round=[], slant=BOX, lamp=LAMP, warm=[[-22.9, 3.4, -12.9, 1.5, .9]],
        parts={k: [k, k + '_roof'] for k in HOUSE}, hut=hut, shade={k + '_roof': [round(o['body'][0] / o['roof'][0] * 1.03, 3), round(o['body'][1] / o['roof'][1] * 1.03, 3)] for k, o in HOUSE.items()},
        veil=dict(lookout=[1.9, 0, 1.9], polelamp=[.3, 0, .3], jarlamp=[.35, 0, .4], cart=[1., 0, 1.], stack=[1.15, 0, 1.1], shock=[.6, 0, .6], scare=[.3, 0, .6], stone_a=[.7, 0, .6], stone_b=[.65, 0, .55], stone_c=[.75, 0, .65], stone_d=[.6, 0, .5], ropegate=[2.2, 0, 2.1], throne=[2.3, 0, 2.3], hoard=[1.4, 0, 1.3]),
        near={**{k: [15, 36] for k in HOUSE}, 'arch': [14, 34], 'plank': [13, 99], 'stack': [12, 32], 'throne': [16, 40], 'hoard': [13, 34], 'ropegate': [13, 34], 'stone_a': [12, 32], 'stone_b': [12, 32], 'stone_c': [12, 32], 'stone_d': [12, 99], 'fallen': [12, 99], 'sheaf': [8, 99], 'shock': [10, 99], 'drift_a': [10, 99], 'drift_b': [12, 30], 'drift_c': [9, 99], 'scare': [11, 99]},
        small=dict(pebbles=34, stub_a=44, stub_b=44, sheaf=75, basket=40, mortar=40), plant=dict(hay=[11, 40], reed=[13, 60], stub=[9, 44], grass=[12, 32]),
        start=[START['x'], START['z'], round(np.pi, 4)], view=[START['dist'], START['pitch'], START['fov']], exit=dict(s=dict(ko='고갯마을', x=.05, z=40.2)), haze=[.72, .90], hang=HANG, stream=dict(half=WET, line=line), court=[c['x'], c['z'], c['r']], nest=NEST, paddy=[[*b, [[*q] for q in L_]] for b, L_ in PADDY])
HANG = f'normalize(mix(normalize(vec2({CENTER[0]:.2f}, {CENTER[1]:.2f}) - vWorld.xz + vec2(0., .01)), vec2(-sign(vWorld.x), 0.), smoothstep(28., 34., vWorld.z) * (1. - smoothstep(8., 12., abs(vWorld.x))))) * (vWorld.y - {BASE:.2f}) * 2.'          # 비탈에서 무늬가 흘러내리는 쪽: 들판 한가운데로, 고개에서는 길 쪽으로
def names():
    """들판에 나오는 모형들. 첫 묶음(hunt/pack.bin)에 이미 있는 것은 빼고 낸다"""
    place(); out = set(S); return out | {'crow', 'crow_wing'} | {k + '_roof' for k in HOUSE} | {k + t for k in ('hay_', 'stub_', 'drift_') for t in 'abc'[:2 if k == 'stub_' else 3]}
