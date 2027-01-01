"""승급 시험장 "장승고개": 마을 북쪽 등성이의 둥근 맨땅. 다섯 방위 장승이 금줄로 이어져 둘러섰다. python build.py --trial 이 부른다.
장승 사이마다 솟대 둘을 세우고 금줄을 둥글게 둘렀다. 남쪽 산길(0, 30)로 올라와, 금줄이 비어 있는 두 솟대 사이로 들어선다. 북쪽은 골짜기로 떨어져 달과 먼 산이 보인다: 마지막에 큰 어둠이 그 골짜기에서 몸을 일으킨다.
마당에는 박석을 두 겹 동그라미로 깔고 그 위에 오행의 고리를 새겨 두었다(새긴 줄은 hunt/trial.js 가 그린다). 고리를 따라 불빛이 기어가며 다음 장승에 닿을 때마다 그 장승이 눈을 뜬다."""
import numpy as np
import ground as paint
from plan import axis, melt, smooth, rad
from vox import nd
BASE = 3.; C, UP = .1, .05; X0, X1, Z0, Z1 = -40., 40., -40., 40.; NX, NZ = round((X1 - X0) / C), round((Z1 - Z0) / C)
CENTER, RADIUS = (0., 4.), (20., 26.); COURT = 17.2; RING = 15.63; WHEEL = 10.96          # 맨땅의 반지름, 장승과 솟대가 선 금줄의 반지름, 마당에 새긴 고리의 반지름(hunt/trial.js 의 RING)
POSTS = [('wood', 72), ('fire', 144), ('earth', 216), ('metal', 288), ('water', 0)]          # 눈 뜨는 차례(상생: 나무, 불, 흙, 쇠, 물)와 북쪽에서 시계 방향으로 잰 각
PATH = [tuple(map(float, q)) for q in smooth([(0, 44), (.6, 37), (-.5, 30), (.3, 24), (0, 18), (0, 12)], 5)]
s3 = lambda v, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)); edge = lambda x, z: (np.abs((x - CENTER[0]) / RADIUS[0]) ** 3 + np.abs((z - CENTER[1]) / RADIUS[1]) ** 3) ** (1 / 3)
S, ROUND, LAMP, GUARD = {}, [], [], []
def put(n, x, z, a=0., s=1., y=None): S.setdefault(n, []).append([round(float(x), 3), round(float(z), 3), round(float(rad(a)), 3), round(float(s), 3)] + ([] if y is None else [round(BASE + float(y), 3)]))
def solid(x, z, r): ROUND.append([round(float(x), 2), round(float(z), 2), round(float(r), 2)])
def along(X, Z, pts=PATH):
    best = np.full(np.shape(X), 99.)
    for (ax, az), (bx, bz) in zip(pts, pts[1:]): dx, dz = bx - ax, bz - az; k = np.clip(((X - ax) * dx + (Z - az) * dz) / (dx * dx + dz * dz), 0, 1); best = np.minimum(best, np.hypot(X - ax - k * dx, Z - az - k * dz))
    return best
def round_(X, Z):
    """마당 가장자리의 반지름: 조금 일그러진 동그라미"""
    a = np.arctan2(X, -Z); return COURT + .5 * np.sin(a * 3 + .7) + .35 * np.sin(a * 5 + 2.1) + .2 * np.sin(a * 11)
def height(X, Z, noise=0.):
    r = np.hypot(X, Z); a = np.arctan2(X, -Z); R = round_(X, Z); out = r - R; north = s3(-Z / np.maximum(r, .1), .45, .92)          # 북쪽일수록 1
    bank = 1.5 * s3(out, .2, 3.4) + 1.7 * s3(out, 3., 11.); fall = -2.9 * s3(out, 3.5, 11.); h = np.where(out > 0, bank * (1 - north) + (.45 * s3(out, .2, 2.) + fall) * north, 0.) + noise * s3(out, -2., 2.) + noise * .18
    far = np.maximum(np.abs(X), np.abs(Z)); h = h - 2.6 * s3(far, 33.5, 39.5) * (1 - north); p = along(X, Z); base = -np.clip(Z - 15, 0, 30) * .085; k = (1 - s3(p, 1.5, 4.2)) * s3(Z, 12, 15.5); return h * (1 - k) + (base + noise * .2) * k
TREES = ('pine', 'maple')
def ground():
    r = np.random.default_rng(6); x = X0 + (np.arange(NX) + .5) * C; z = Z0 + (np.arange(NZ) + .5) * C; X, Z = np.meshgrid(x, z, indexing='ij'); g = lambda s: (lambda a: (a - a.mean()) / a.std())(nd.gaussian_filter(r.random((NX, NZ)), s / C)); n1, n2, n4 = g(2.1), g(.8), g(4.8); q = np.hypot(X, Z); e = edge(X, Z); p = along(X, Z)
    d = melt(q - 13.4 - .5 * n1 - .25 * n2, p - 1.35 - .16 * n2, 1.4); h = height(X, Z, n1 * .05 + n4 * .07); many = lambda a: a.reshape(NX // 2, 2, NZ // 2, 2).mean((1, 3)).repeat(2, 0).repeat(2, 1); out = (many(q) > COURT + 4.5) & (many(p) > 3.); h = np.where(out, np.round(many(h) / .2) * .2, h)
    tree = np.full(X.shape, 9.)
    for k in TREES:
        for a in S.get(k, ()): i0, i1, j0, j1 = [int(np.clip(v, 0, NX)) for v in ((a[0] - 4.5 - X0) / C, (a[0] + 4.5 - X0) / C, (a[1] - 4.5 - Z0) / C, (a[1] + 4.5 - Z0) / C)]; u = np.s_[i0:i1, j0:j1]; tree[u] = np.minimum(tree[u], np.hypot(X[u] - a[0], Z[u] - a[1]))
    leaf = n4 * .40 + n1 * .42 + n2 * .28 - .55 + .9 * s3(q, 17, 24) + 1.9 * np.clip(1 - tree / 2.6, 0, 1) - np.clip(1 - d / .8, 0, 1) * .8; leaf = np.clip(leaf, -.75, 2)
    s = 1 + n1 * .05 + n4 * .06; s *= 1 - .16 * s3(q, 15, 21)
    for a, b, k in ROUND: s = np.minimum(s, 1 - np.clip(1 - (np.hypot(X - a, Z - b) - k) / .6, 0, 1) ** 1.4 * .45)
    # 박석을 깐 자리: 한가운데와 고리. 가장자리의 돌은 더러 빠졌다
    bed = np.minimum(np.abs(q - WHEEL) - 1.05, q - 3.45) + .10 * n2 + .05 * n1; rut = np.zeros(X.shape); road, loose = np.where(bed < 0, np.clip(-bed * 4, .12, 1), np.minimum(d, 0) * np.clip(bed * 5, 0, 1) + np.maximum(d, 0)), np.where(bed < .05, -2.1, leaf)
    walk = h.copy(); stop = (q > RING - .55) & ~((np.abs(X) < 2.75) & (Z > 12) & (Z < 16.6)) & ~((p < 1.5) & (Z > 15)); stop |= (e > 1.02)
    for a, b, k in ROUND: stop |= np.hypot(X - a, Z - b) < k
    wall = (nd.distance_transform_edt(~stop) - nd.distance_transform_edt(stop)) * C; wall -= np.sign(wall) * C / 2
    return X, Z, h, walk, np.stack([128 + road * 80, 128 + loose * 60, s * 128, rut * 255]), wall, d, p, q, e, tree
def props():
    r = np.random.default_rng(4); one = lambda x, z: float(height(np.array([x]), np.array([z]))[0])
    for i, (k, a) in enumerate(POSTS):          # 장승: 모두 마당 한가운데를 본다. 양옆에 화톳불
        x, z = RING * np.sin(rad(a)), -RING * np.cos(rad(a)); yaw = np.degrees(np.arctan2(-x, -z)); put(f'guard_{i}', x, z, yaw); solid(x, z, .78); f, t = axis(yaw); pots = []
        for s in (-1, 1): u, v = x + t[0] * s * 1.75 + f[0] * .15, z + t[1] * s * 1.75 + f[1] * .15; put('brazier', u, v, yaw + 40 * s, 1.); solid(u, v, .40); pots.append([round(u, 2), round(v, 2)])
        GUARD.append([k, round(x, 2), round(z, 2), round(float(rad(yaw)), 3), pots])
        for n, (b, name, turn) in enumerate(((12, 'taut_a', 0), (36, 'taut_b', 0), (60, 'taut_a', 180))):          # 금줄: 장승에서 솟대로, 솟대에서 솟대로, 솟대에서 다음 장승으로. 남쪽의 가운데 도막은 비워 둔다
            m = rad(a + b); c = RING * np.cos(rad(12))
            if (a + b) % 360 != 180: put(name, c * np.sin(m), -c * np.cos(m), -(a + b) + turn)
            if n: w = rad(a + n * 24); u, v = RING * np.sin(w), -RING * np.cos(w); put('pole', u, v, 180 + 24 * np.sin(a + n * 2.), .96 + .08 * ((i + n) % 3)); solid(u, v, .16)
    for n, x, z, a, s, q in (('heap_a', 4.5, 19.9, 20, 1.05, 1.2), ('heap_b', -4.2, 20.6, 200, 1.1, .95), ('heap_b', 16.4, -9.4, 60, .95, .85), ('sotdae', 3.0, 24.6, 200, 1.15, .2), ('sotdae', -3.3, 25.2, 160, 1.05, .2), ('sotdae', -2.7, 27.4, 188, .95, .2)): put(n, x, z, a, s); solid(x, z, q * s)
    T = []; near = lambda x, z, d: all(np.hypot(x - a, z - b) > d for a, b in T)
    def plant(n, x, z, s): put(n, x, z, r.random() * 360, s); T.append((x, z)); solid(x, z, dict(maple=.30, pine=.38, rock_a=.92, rock_b=.56, rock_c=.95)[n] * s)
    k = 0
    for i in range(9000):          # 마당을 둘러싼 검은 솔숲. 북쪽은 골짜기라 낮은 바위만
        a = r.random() * 6.283; q = 19.4 + 16. * r.random() ** 1.3; x, z = np.sin(a) * q, -np.cos(a) * q; n = np.cos(a); gap = along(np.array([x]), np.array([z]))[0]
        if max(abs(x), abs(z)) > 37.5 or gap < 3.3 or not near(x, z, 2.7 if q > 23 else 3.3) or n > .80: continue
        if n > .62 and q < 26: continue
        plant('pine' if k % 9 else 'maple', x, z, .95 + r.random() * .55); k += 1
        if k > 120: break
    for i in range(44):          # 가장자리의 바위
        a = i / 44 * 6.283 + .04 * r.normal(); q = 18.5 + .9 * r.random(); x, z = np.sin(a) * q, -np.cos(a) * q
        if along(np.array([x]), np.array([z]))[0] < 2.9: continue
        n = ('rock_b', 'rock_a', 'rock_b', 'rock_c')[i % 4]; s = .62 + .46 * r.random(); put(n, x, z, r.random() * 360, s, one(x, z) - .12); solid(x, z, .6 * s)
    for i in range(9):          # 골짜기로 떨어지는 북쪽 벼랑
        a = -52 + i * 13 + 3 * r.normal(); x, z = np.sin(rad(a)) * 21.4, -np.cos(rad(a)) * 21.4; put(('cliff_a', 'cliff_b')[i % 2], x, z, -a, .95 + .3 * r.random(), one(x, z) - 1.9)
    for i in range(12): a = i / 12 * 6.283 + .18; put(('hill_a', 'hill_b')[i % 2], np.sin(a) * 104, np.cos(a) * 104, np.degrees(a) + 180, .8 + r.random() * .45)
def plants(X, Z, d, p, q, e, h, tree):
    r = np.random.default_rng(31); cloud = lambda n, s: (lambda a: (a - a.min()) / np.ptp(a))(nd.gaussian_filter(r.random((n, n)), s)); clump, tuft = cloud(100, 2.2), cloud(200, 1.9); pick = lambda a, x, z: a[int((x - X0) / (X1 - X0) * (len(a) - 1)), int((z - Z0) / (Z1 - Z0) * (len(a) - 1))]; SR = np.array(ROUND)
    for kind, want in ((('reed_a', 'reed_b', 'reed_c'), 210), (('hay_a', 'hay_b', 'hay_c'), 260), (('grass_a', 'grass_b', 'grass_c'), 620), (('bush_a', 'bush_b'), 90), (('pebbles',), 34)):
        k = 0; n = kind[0].split('_')[0]
        for i in range(90000):
            x, z = X0 + 3 + r.random() * (X1 - X0 - 6), Z0 + 3 + r.random() * (Z1 - Z0 - 6); i, j = int((x - X0) / C), int((z - Z0) / C); w = q[i, j]
            if (d[i, j] < .25 and n != 'pebbles') or w > 31 or abs(h[min(i + 3, NX - 1), j] - h[max(i - 3, 0), j]) > .62 or np.any(np.hypot(SR[:, 0] - x, SR[:, 1] - z) < SR[:, 2] + .1): continue
            if n == 'pebbles' and (not 16.6 < w < 24 or p[i, j] < 2.6): continue
            if n == 'reed' and not (15.2 < w < 19.6 and pick(clump, x, z) + .2 * r.random() > .55): continue
            if n in ('hay', 'grass') and pick(tuft, x, z) + r.random() * .28 < .55: continue
            if n == 'bush' and (w < 18.5 or pick(clump, x, z) + r.random() * .3 < .5): continue
            put(kind[k % len(kind)], x, z, r.random() * 360, .85 + r.random() * .45); k += 1
            if k >= want: break
def place(): [q.clear() for q in (S, ROUND, LAMP, GUARD)]; props()
def add(K):
    place(); X, Z, h, walk, field, wall, d, p, q, e, tree = ground(); byte = lambda a: np.clip(np.round(a), 0, 255).astype(np.uint8); H = byte((h + BASE) / UP)
    paint.pictures(K, ('dirt', 'litter', 'road', 'slab')); K.raw('ground.h', H.T.copy()); K.raw('ground.walk', byte((walk + BASE) / UP).T.copy()); K.raw('ground.wall', byte(128 + wall * 50).T.copy()); K.raw('ground.field', byte(field).transpose(0, 2, 1).copy()); plants(X, Z, d, p, q, e, h, tree); print('\n물건', sum(map(len, S.values())), {k: len(v) for k, v in S.items() if len(v) > 20})
    G = [f'guard_{i}' for i in range(5)]
    K.head['land'] = dict(cell=C, up=UP, x=X0, z=Z0, nx=NX, nz=NZ, base=BASE, center=CENTER, radius=RADIUS, put=S, box=[], round=[], slant=[], lamp=LAMP, warm=[], parts={}, hut={}, shade={},
        veil=dict(**{g: [.75, 0, .9] for g in G}, heap_a=[1., 0, 1.], sotdae=[.3, 2., 1.2], pole=[.3, 0, .5], taut_a=[3.25, 1.4, 3.3], taut_b=[3.25, 1.3, 2.2]), near=dict(**{g: [26, 99] for g in G}, heap_a=[13, 40], heap_b=[13, 40], sotdae=[13, 99], pole=[14, 99], taut_a=[14, 99], taut_b=[14, 99], brazier=[13, 40]), small=dict(pebbles=34), plant=dict(grass=[12, 32], reed=[13, 60], hay=[11, 40]),
        sway={}, tree=[], bare=[], air=[0x6a5a4c, 0x4c4258, 0x8a6a4a], start=[0., 17.4, float(round(np.pi, 4))], view=[10.5, .22, 50], exit=dict(s=dict(ko='고갯마을', x=-.3, z=28.6)), haze=[.92, .60],
        guard=GUARD, ring=RING, rope=dict(taut_a=3.25, taut_b=3.25), gap=[0, round(float(RING * np.cos(rad(12))), 3), 0], court=[0, 0, COURT], lair=[0, -27, 0], perch=[[x, z] for x, z, *_ in S.get('sotdae', [])], sun=dict(at=[-4.5, 10.5, -8.5], dome=[-.5, .34, -.8]))
def names(): place(); return set(S) | {f'lit_{i}' for i in range(5)} | {k + t for k in ('hay_',) for t in 'abc'}
