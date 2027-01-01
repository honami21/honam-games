"""마을 땅: 배치도(plan.py)를 높이, 길, 그늘, 부딪히는 자리로 구워 묶음에 담는다. python build.py --village 가 부른다."""
import numpy as np
import ground as paint, plan as T
from vox import nd
BASE = 2.                                           # 땅 그림은 0 아래를 담지 못하므로 통째로 2m 올려 담는다
C, UP = .1, .05; X0, X1, Z0, Z1 = T.BOUND; NX, NZ = round((X1 - X0) / C), round((Z1 - Z0) / C)
S = {}                                              # 이름 → [x, z, 돌림(라디안), 크기, 높이(적지 않으면 땅 위)]
def put(n, x, z, a=0., s=1., y=None): S.setdefault(n, []).append([round(float(x), 3), round(float(z), 3), round(float(np.radians(a)), 3), round(float(s), 3)] + ([] if y is None else [round(BASE + float(y), 3)]))
MODEL = dict(farm='house', shed='shed')             # 이미 빚어 둔 집
FREE = dict(arch=1.24, plank=1.1, ford=.74)         # 다리 위에서 걸을 수 있는 반너비

def ground():
    """[높이(m), 걷는 높이, 바탕(길까지의 거리, 낙엽, 밝기, 바퀴 자국), 벽까지의 거리(m)] 와 땅에 심을 때 쓸 것들"""
    r = np.random.default_rng(2); x = X0 + (np.arange(NX) + .5) * C; z = Z0 + (np.arange(NZ) + .5) * C; X, Z = np.meshgrid(x, z, indexing='ij'); g = lambda s: (lambda a: (a - a.mean()) / a.std())(nd.gaussian_filter(r.random((NX, NZ)), s / C)); n1, n2, n4 = g(2.1), g(.8), g(4.8)
    d = T.way(X, Z, n2); w, _ = T.water(X, Z); e = (np.abs((X - T.CENTER[0]) / T.RADIUS[0]) ** 3 + np.abs((Z - T.CENTER[1]) / T.RADIUS[1]) ** 3) ** (1 / 3); off = np.clip(d / 1.5, 0, 1); h = T.height(X, Z, (n1 * .018 + n4 * .06) * off * np.clip(w / 1.5, 0, 1) + np.clip(e - .97, 0, 1) * 9 * (1 - np.clip(1 - d / 3, 0, 1)) * (Z > -40))
    for a, b, p, q, f in T.BOX:                     # 집과 큰 물건 밑은 판판하게
        fr, t = T.axis(f); u, v = (X - a) * t[0] + (Z - b) * t[1], (X - a) * fr[0] + (Z - b) * fr[1]; m = (np.abs(u) < p + .25) & (np.abs(v) < q + .25) & (T.inside(X, Z) == T.inside(np.array(a), np.array(b))); m &= ~((np.abs(X - T.STAIR['x']) < 2.2) & (Z < -16.6) & (Z > -21.2)) & ~((np.abs(X - T.WHEEL['x']) < 1.2) & (np.abs(Z - T.WHEEL['z']) < 2.2)); h[m] = np.median(h[m]) if m.any() else 0
    # 걸어갈 수 없는 바깥 언덕은 20cm 네모와 20cm 턱으로 거칠게(면의 수가 크게 준다)
    many = lambda a: a.reshape(NX // 2, 2, NZ // 2, 2).mean((1, 3)).repeat(2, 0).repeat(2, 1); out = (many(e) > 1.03) & (many(d) > .5) & (many(w) > 1.); h = np.where(out, np.round(many(h) / .2) * .2, h)
    house = np.full(X.shape, 9.)
    for o in T.HOUSE.values(): fr, t = T.axis(o['face']); u, v = np.abs((X - o['x']) * t[0] + (Z - o['z']) * t[1]) - o['body'][0] / 2, np.abs((X - o['x']) * fr[0] + (Z - o['z']) * fr[1]) - o['body'][1] / 2; house = np.minimum(house, np.hypot(np.maximum(u, 0), np.maximum(v, 0)))
    tree = np.hypot(X - T.TREE['x'], Z - T.TREE['z']); field = np.minimum.reduce([X - 13.6, 21.2 - X, Z + 4.5, 3.2 - Z])
    leaf = n4 * .45 + n1 * .40 + n2 * .25 + (e - .80) * 2.6 + np.clip((-24 - Z) / 8, 0, 1) * .8 - .75 + 1.5 * np.clip(1 - np.abs(tree - 3.6) / 2.6, 0, 1) - np.clip(1 - d / .8, 0, 1) * .9 * (tree > 6.4) - 2. * np.clip(1 - w / 1.6, 0, 1) - 2.5 * np.clip(field / .4 + .5, 0, 1)
    s = 1 + n1 * .045 + n4 * .05; s = np.minimum(s, 1 - np.clip(1 - house / .6, 0, 1) ** 1.4 * .45); s = np.where(w < .25, .62 + .38 * np.clip(w / .25, 0, 1), s)
    for p, q, k in T.ROUND: s = np.minimum(s, 1 - np.clip(1 - (np.hypot(X - p, Z - q) - k) / .5, 0, 1) ** 1.4 * .4)
    s = np.where(field > 0, s * (.70 + .16 * np.cos((X - 14.4) / 1.25 * 6.2832)), s)          # 밭고랑은 짙게
    rut = np.zeros(X.shape)
    for k in ('south', 'west', 'east'): a, _ = T.along(X, Z, T.ROAD[k][1]); rut = np.maximum(rut, np.clip(1 - np.abs(np.abs(a + n2 * .04) - .58) / .5, 0, 1) * np.clip(1.4 - np.maximum(0, 9.5 - np.hypot(X - T.PLAZA['x'], Z - T.PLAZA['z'])) / 2, 0, 1))
    rut *= np.clip(-d / .16, 0, 1); rut -= .18 * np.clip(-n1 - 1.2, 0, 1)
    # 걷는 높이와 막힌 자리. 다리 위는 다리의 높이
    deck = T.deck(X, Z); walk = np.maximum(h, deck); solid = e > 1; wet = w < .12
    for k, b in T.BRIDGE.items(): f, t = T.axis(b['turn']); u, v = (X - b['x']) * f[0] + (Z - b['z']) * f[1], (X - b['x']) * t[0] + (Z - b['z']) * t[1]; on = (np.abs(u) < b['long'] / 2 + .5); wet &= ~(on & (np.abs(v) < FREE[k])); solid |= on & (np.abs(np.abs(v) - FREE[k] - .10) < .10) & (np.abs(u) < b['long'] / 2 - .1)
    for ax in (0, 1): j = np.abs(np.roll(walk, -1, ax) - np.roll(walk, 1, ax)) > .36; solid |= j & (np.hypot(X - T.STAIR['x'], (Z + 18.9)) > .1) & ~((np.abs(X - T.STAIR['x']) < 1.5) & (Z < -16.5) & (Z > -21.3))
    solid |= wet
    for a, b, p, q, f in T.BOX: fr, t = T.axis(f); solid |= (np.abs((X - a) * t[0] + (Z - b) * t[1]) < p) & (np.abs((X - a) * fr[0] + (Z - b) * fr[1]) < q)
    for a, b, k in T.ROUND: solid |= np.hypot(X - a, Z - b) < k
    for a, b, f in T.WING: solid |= (np.abs(X - a) < .35) & (np.abs(Z - b) < 1.05)
    wall = (nd.distance_transform_edt(~solid) - nd.distance_transform_edt(solid)) * C; wall -= np.sign(wall) * C / 2
    return X, Z, h, walk, np.stack([128 + d * 80, 128 + leaf * 60, s * 128, rut * 255]), wall, d, w, house, e

def warm():
    """창에서 새어 나오는 따뜻한 빛"""
    out = []
    for k, side, up, r, q in (('shop', 0, 1.3, 1.3, .9), ('shop', -2.1, 1.5, 1., .6), ('smith', 1.4, .9, 1.7, 1.1), ('chief', 0, 2.3, 2.4, 1.), ('chief', -3.1, 2.3, 1., .5), ('chief', 3.1, 2.3, 1., .5), ('inn', 2.7, 1.3, 1.3, .8), ('inn', 1., .7, 1., .8), ('farm', 0, 1.4, 1.5, .9), ('mill', .8, 1.4, .7, .4), ('store', 0, 1.4, 1., .5)):
        x, z = T.before(k, .8, side); out.append([x, round(BASE + T.HOUSE[k].get('y', 0) + up, 2), z, r, q])
    return out
def paving(H):
    """당산나무 둘레와, 처음 서는 자리에서 돌계단까지 이어지는 디딤돌. 땅에 반쯤 묻는다"""
    r = np.random.default_rng(12); t = T.TREE; n = 0; at = lambda x, z: float(H[int((x - X0) / C), int((z - Z0) / C)])
    def lay(x, z, s):
        nonlocal n
        if any(np.hypot(x - a, z - b) < k + .35 for a, b, k in T.ROUND): return
        put('flag_' + 'abcd'[n % 4], x, z, r.random() * 360, s, at(x, z) - .052); n += 1
    for ring, k in ((2.95, 19), (3.85, 25)):
        for i in range(k):
            a = i / k * 6.283 + ring
            if r.random() < .92: lay(t['x'] + np.cos(a) * ring, t['z'] + np.sin(a) * ring, .9 + r.random() * .22)
    P = T.smooth([(.2, 4.6), (.1, 1), (.4, -2.4), (1.9, -6), (3.3, -9.6), (4.2, -13), (4.6, -16.2)], 24); K = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(P, axis=0).T))])
    for s in np.arange(0, K[-1], .82):
        x, z = np.interp(s, K, P[:, 0]), np.interp(s, K, P[:, 1]); a = np.interp(s + .3, K, P[:, 0]) - x, np.interp(s + .3, K, P[:, 1]) - z; q = np.hypot(*a) or 1
        for side in (-.94, 0, .94): o = side + (r.random() - .5) * .16; lay(x - a[1] / q * o + (r.random() - .5) * .1, z + a[0] / q * o, .88 + r.random() * .24)
def plants(d, w, house, e, h):
    r = np.random.default_rng(31); clump = nd.gaussian_filter(r.random((120, 120)), 2.2); clump = (clump - clump.min()) / np.ptp(clump); idx = lambda x, z: (int((x - X0) / C), int((z - Z0) / C)); tuft = nd.gaussian_filter(r.random((240, 240)), 1.8); tuft = (tuft - tuft.min()) / np.ptp(tuft)
    def boxed(x, z): return any(abs((x - a) * np.cos(np.radians(f)) - (z - b) * np.sin(np.radians(f))) < p + .2 and abs((x - a) * np.sin(np.radians(f)) + (z - b) * np.cos(np.radians(f))) < q + .2 for a, b, p, q, f in T.BOX) or any(np.hypot(x - a, z - b) < k + .1 for a, b, k in T.ROUND)
    for kind, want, gate, wet in ((('grass_a', 'grass_b', 'grass_c'), 1700, .20, 0), (('reed_a', 'reed_b', 'reed_c'), 330, .35, 1), (('daisy_a', 'daisy_b'), 260, .42, 0), (('bush_a', 'bush_b'), 200, .45, 0), (('pebbles',), 46, 0, 0)):
        k = 0
        for i in range(90000):
            x, z = X0 + 4 + r.random() * (X1 - X0 - 8), Z0 + 12 + r.random() * (Z1 - Z0 - 16); i, j = idx(x, z)
            if d[i, j] < .18 or w[i, j] < .12 or house[i, j] < .3 or e[i, j] > 1.1: continue
            if wet and not (w[i, j] < 1.8 or e[i, j] > .82): continue
            if 13.4 < x < 21.4 and -4.8 < z < 3.5: continue
            c = clump[int((x - X0) / (X1 - X0) * 119), int((z - Z0) / (Z1 - Z0) * 119)]
            if c + r.random() * .3 < gate or abs(h[min(i + 3, NX - 1), j] - h[max(i - 3, 0), j]) > .5 or boxed(x, z): continue
            if kind[0] == 'grass_a' and tuft[int((x - X0) / (X1 - X0) * 239), int((z - Z0) / (Z1 - Z0) * 239)] + r.random() * .3 < .55: continue          # 풀은 무리 지어 난다
            put(kind[k % len(kind)], x, z, r.random() * 360, .85 + r.random() * .4); k += 1
            if k >= want: break
def place(h):
    for k, v in T.PUT.items(): S[k] = [list(p) for p in v]
    for k, o in T.HOUSE.items(): put(MODEL.get(k, k), o['x'], o['z'], o['face'])
    t = T.TREE; [put(n, t['x'], t['z'], 20) for n in ('tree', 'seat')]; b = T.STAIR; put('steps', b['x'], (b['z0'] + b['z1']) / 2, y=0)
    for i, (p, q, a, w) in enumerate(T.RAMPART): put('rampart_' + 'ab'[i % 2], p, q, a, 1., 0)
    for i, (p, q, a) in enumerate(T.WING): put('rampart_' + 'ab'[i], p, q, a, 1., 0)
    for k, o in T.BRIDGE.items(): put(k, o['x'], o['z'], o['turn'], 1., o['y'])
    for x, z in T.FLUME: put('flume', x, z, 0, 1., T.FLUME_Y)
    # 폭포가 나오는 바위굴: 물이 넘는 턱, 양옆과 위의 바위, 떨어진 자리의 바위 (앞으로 나온 거리, 옆, 모형, 돌림, 크기, 높이)
    F = T.FALL; f, t = T.axis(F['face'])
    for out, side, n, a, s, y in ((-.95, .05, 'rock_c', 4, 1.75, F['top'] - 1.24), (-.05, -2.5, 'rock_a', 14, 1.85, F['top'] - 1.15), (-.1, 2.45, 'rock_a', 196, 1.75, F['top'] - 1.0), (-.35, -.2, 'rock_c', -6, 2.7, F['top'] + .62), (.7, -2.75, 'rock_a', 60, 1.45, None), (.95, 2.6, 'rock_b', 20, 2.1, None), (1.9, 3.1, 'rock_a', 130, 1.0, None), (2.2, -3.25, 'rock_b', 80, 1.4, None)): put(n, F['x'] + f[0] * out + t[0] * side, F['z'] + f[1] * out + t[1] * side, F['face'] + a, s, y)
ROOFED = ('shop', 'smith', 'store', 'board', 'chief', 'pavilion', 'inn', 'mill', 'gate', 'house')
def add(K):
    X, Z, h, walk, field, wall, d, w, house, e = ground(); byte = lambda a: np.clip(np.round(a), 0, 255).astype(np.uint8); H = byte((h + BASE) / UP); b = T.STAIR
    low = H.copy(); low[(np.abs(X - b['x']) < 1.9) & (Z < b['z0']) & (Z > b['z1'] - .2)] = byte(BASE / UP)          # 돌계단 밑의 흙은 돌 속으로 낮춘다. 계단 모양 그대로 두면 단의 앞면에서 돌과 흙이 번갈아 보여 깜빡인다. 걷는 높이는 그대로
    paint.pictures(K); K.raw('ground.h', low.T.copy()); K.raw('ground.walk', byte((walk + BASE) / UP).T.copy()); K.raw('ground.wall', byte(128 + wall * 50).T.copy()); K.raw('ground.field', byte(field).transpose(0, 2, 1).copy())
    place(h); plants(d, w, house, e, h); paving(H * UP - BASE); print('\n물건', sum(map(len, S.values())))
    hut = {}
    for k, o in T.HOUSE.items():                    # 지붕: [가운데 x z, 반너비, 반깊이, 처마, 용마루]. 집을 등지고 섰을 때 비쳐 보이게 하는 데 쓴다
        if k in ('portal', 'board'): continue
        hut[MODEL.get(k, k)] = [[0, 0, o['roof'][0] / 2, o['roof'][1] / 2, o['eave'], o.get('top', o['ridge'])]]
    hut['inn'].append([-1.95, 3.4, 2.1, 2.1, 2.4, 4.3]); shade = {MODEL.get(k, k) + '_roof': [round(o['body'][0] / o['roof'][0] * 1.03, 3), round(o['body'][1] / o['roof'][1] * 1.03, 3)] for k, o in T.HOUSE.items() if k not in ('gate', 'pavilion', 'portal', 'shed')}
    F = T.FALL; line = [[round(float(v), 2) for v in p] for p in T.FLOW]
    K.head['land'] = dict(cell=C, up=UP, x=X0, z=Z0, nx=NX, nz=NZ, base=BASE, center=T.CENTER, radius=T.RADIUS, put=S, box=[], round=[], slant=T.BOX, lamp=[[a, round(b + BASE, 3), c, *q] for a, b, c, *q in T.LAMP], warm=warm(),
        parts={**{k: [k, k + '_roof'] for k in ROOFED}, 'tree': ['tree', 'tree_crown']}, hut=hut, shade=shade,
        veil=dict({k: [max(o['roof']) / 2, 0, max(o['roof']) / 2] for k, o in T.HOUSE.items() if k not in ('farm', 'shed')}, tree=[1.1, 5.2, 6., 5.], well=[.9, 0, 1.], polelamp=[.3, 0, .3], pole=[.2, 0, .3], jarlamp=[.35, 0, .4], dry=[1.2, 0, 1.2], cart=[1., 0, 1.], rack=[.9, 0, .9]),
        near={**{k: [15, 36] for k in ROOFED}, 'chief': [17, 38], 'tree': [22, 46], 'seat': [15, 99], 'portal': [14, 34], 'arch': [14, 34], 'plank': [13, 99], 'steps': [24, 99], 'cabbage': [9, 99], 'radish': [9, 99]}, small=dict(cabbage=46, radish=46, flag_a=60, flag_b=60, flag_c=60, flag_d=60, slab=50, basket=44, mortar=44, bucket=44, pebbles=34),
        start=[T.START['x'], T.START['z'], round(np.pi, 4)], view=[T.START['dist'], T.START['pitch'], T.START['fov']], exit=T.EXIT, house={k: dict(x=o['x'], z=o['z'], face=o['face'], body=o['body'], role=o.get('role'), y=o.get('y', 0)) for k, o in T.HOUSE.items()},
        haze=[.60, .82], stream=dict(half=T.WET, line=line), pool=T.POOL, fall=F, wheel=T.WHEEL, flume=[T.FLUME, T.FLUME_Y])
def names():
    """이 마을에 나오는 모형들"""
    place(None); S.update({k: [] for k in ('grass_a', 'grass_b', 'grass_c', 'reed_a', 'reed_b', 'reed_c', 'daisy_a', 'daisy_b', 'bush_a', 'bush_b', 'pebbles', 'flag_a', 'flag_b', 'flag_c', 'flag_d', 'wheel')}); out = set(S); S.clear()
    return out | {k + '_roof' for k in ROOFED if k in out} | {'tree_crown', 'maple_leaf', 'pine_leaf', *(f'fire_{a}{i}' for a in 'ab' for i in range(4))}
