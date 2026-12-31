"""땅과 배치. 미터 단위, x 동쪽, z 남쪽(+). 마을은 레퍼런스 그림의 배치 그대로 북쪽에, 사냥 들판은 대문 남쪽에 둔다."""
import numpy as np, json
from vox import hsh, nd
C = .08; X0, X1, Z0, Z1 = -40., 40., -34., 50.; NX, NZ = int((X1 - X0) / C), int((Z1 - Z0) / C); CX, CZ, RX, RZ = 0., 9., 22., 28.
S = {}                                              # 이름 → [x, z, 돌림, 크기]
def put(n, x, z, r=0., s=1.): S.setdefault(n, []).append([round(float(x), 2), round(float(z), 2), round(float(r), 2), round(float(s), 2)])
BOX, ROUND, LAMP = [], [], []
WARM = [[-2.2, 1.6, -13.4, 1.1, 1.], [0., 1.6, -13.2, 1.5, 1.15], [2.2, 1.6, -13.4, 1.1, 1.]]                         # 집 안의 불빛이 새어 나오는 자리
def pathx(z): return 1.5 * np.sin((z + 6) * .13) * np.clip((z + 4) / 8, 0, 1)
def village():
    put('house', 0, -16.4); BOX.append([-3.4, 3.4, -18.6, -14.4]); put('shed', -11, -14, .12); BOX.append([-12.9, -9.2, -15.4, -13.])
    put('pine_a', -6.4, -12.6, .4); put('maple_a', -14.8, -16.6, 1); put('maple_b', 8.8, -16.2, 2, 1.06); put('persimmon', 12.4, -12.2, .6); put('jars', 5.6, -13.2, -.08); BOX.append([4.2, 7., -13.9, -12.5])
    put('logs', -8.0, -11.6, .15); ROUND.append([-8., -11.6, .8]); put('jar_big', -7., -10.9); put('jar_small', -7.8, -10.4); ROUND.append([-7.3, -10.7, .75]); put('jar_open', -9.8, -9.9); ROUND.append([-9.8, -9.9, .3]); LAMP.append([-9.8, .55, -9.9, 1])
    put('mortar', -3.3, -12.7, .5); put('basket', -2., -13.3); put('bucket', 2.7, -13.4, .3); ROUND.extend([[-3.3, -12.7, .4], [-2., -13.3, .35], [2.7, -13.4, .35]]); LAMP.append([5.6, 1.17, -13.42, 1.4]); LAMP.append([6.0, .82, -12.9, 1.])
    for x, n in ((-11.75, 'wall_a'), (-7.15, 'wall_b'), (7.15, 'wall_a'), (11.75, 'wall_b')): put(n, x, -5.2)
    put('wall_b', -3.6 - .72, -5.2, 0, .45); put('wall_a', 4.32, -5.2, 0, .45); BOX.extend([[-14.1, -2.6, -5.5, -4.9], [2.6, 14.1, -5.5, -4.9]])
    for s in (-1, 1): put('post', s * 2.35, -4.7); BOX.append([s * 2.35 - .42, s * 2.35 + .42, -5.1, -4.3]); LAMP.append([s * 2.35, 2.42, -4.7, 1.2])
    put('angry', -3.9, -3.9, .22); put('gentle', 3.9, -3.9, -.22); put('sotdae', 13.6, -7.6, -1.2); put('pagoda', 10.6, -1.6, .2); LAMP.append([10.6, 1.36, -1.6, 1.5]); put('jar_open', 12.6, .2); LAMP.append([12.6, .55, .2, 1]); ROUND.extend([[-3.9, -3.9, .45], [3.9, -3.9, .45], [13.6, -7.6, .15], [10.6, -1.6, .85], [12.6, .2, .3]])
def solid(name, x, z, s=1.): ROUND.append([round(x, 2), round(z, 2), round({'maple': .38, 'pine_': .42, 'persi': .36, 'rock_': .95}[name[:5]] * s * (.75 if name == 'rock_b' else 1), 2)])
def edge(x, z): return (np.abs((x - CX) / RX) ** 3 + np.abs((z - CZ - (-3 if False else 0)) / RZ) ** 3) ** (1 / 3)
def field():
    r = np.random.default_rng(21); near = lambda x, z, d, L: all(np.hypot(x - a, z - b) > d for a, b in L)
    trees = [(a[0], a[1]) for n in ('pine_a', 'maple_a', 'maple_b', 'persimmon') for a in S[n]]
    for n, x, z in (('pine_b', -8., .4), ('maple_b', -13.6, 1.6), ('persimmon', 7.2, 1.8), ('maple_a', 15.6, 3.4), ('maple_a', -9.5, 14), ('pine_a', 11, 15.5), ('persimmon', -13, 24), ('maple_b', 7.5, 27.5), ('pine_b', -4.5, 31)): put(n, x, z, r.random() * 6, .94 + r.random() * .16); trees.append((x, z))
    for n, x, z in (('rock_a', -11.5, 5.4), ('rock_b', -6.2, 9.4), ('rock_a', 13.2, 9), ('rock_b', 5.8, 18.6), ('rock_a', -15, 18.5), ('rock_b', 14.4, 24.5), ('rock_a', 2.2, 34)): put(n, x, z, r.random() * 6, .95 + r.random() * .2); solid(n, x, z); trees.append((x, z))
    for n in ('pine_a', 'pine_b', 'maple_a', 'maple_b', 'persimmon'):
        for a in S[n]: solid(n, a[0], a[1], a[3])
    k = 0
    for i in range(4000):                           # 둘레의 숲
        a = r.random() * 6.283; e = 1.05 + r.random() * .42; x, z = CX + np.sin(a) * RX * e * 1.06, CZ + np.cos(a) * RZ * e * 1.06
        if z < -13 and abs(x) < 15 or not near(x, z, 3.1, trees) or edge(x, z) < 1.05: continue
        trees.append((x, z)); put(['maple_a', 'pine_a', 'maple_b', 'pine_b', 'maple_a'][k % 5], x, z, r.random() * 6, .92 + r.random() * .34); k += 1
        if k > 72: break
    n = 30                                          # 둘레의 벼랑
    for i in range(n):
        a = i / n * 6.283; x, z = CX + np.sin(a) * (RX + 9.5), CZ + np.cos(a) * (RZ + 9.5)
        if z < -14: z = -25.4 + (i % 2) * .8
        put(('cliff_a', 'cliff_b', 'cliff_c')[i % 3], x, z, np.arctan2(CX - x, CZ - z if z > -14 else 40) + (r.random() - .5) * .2, 1.05 + r.random() * .45 * (1.3 if z < -14 else 1))
    for i in range(9): a = i / 9 * 6.283 + .2; put(('hill_a', 'hill_b')[i % 2], np.sin(a) * 105, 8 + np.cos(a) * 105, a + 3.1416, .8 + r.random() * .5)
    used = [(a[0], a[1]) for n in S for a in S[n] if n not in ('hill_a', 'hill_b')]; clump = nd.gaussian_filter(r.random((90, 90)), 2.2); clump = (clump - clump.min()) / np.ptp(clump); cl = lambda x, z: clump[int(np.clip((x + 45), 0, 89)), int(np.clip((z + 36), 0, 89))]
    def free(x, z, d): return abs(x - pathx(z)) > 1.7 + .3 * np.sin(z) if z > -5 else not (abs(z + 9.4) < 2.4 or (abs(x) < 9 and z > -14.6 and z < -7))
    def boxed(x, z): return any(a - .3 < x < b + .3 and c - .3 < z < d + .3 for a, b, c, d in BOX) or any(np.hypot(x - a, z - b) < q + .1 for a, b, q in ROUND)
    for kind, want, e0, gate in ((('grass_a', 'grass_b'), 1500, 1.3, 0), (('reed_a', 'reed_b'), 330, 1.28, .5), (('daisy',), 170, 1.05, .3), (('bush',), 85, 1.28, .52), (('pebbles',), 60, 1.15, 0)):
        k = 0
        for i in range(60000):
            x, z = X0 + r.random() * (X1 - X0), Z0 + r.random() * (Z1 - Z0); e = edge(x, z)
            if e > e0 or cl(x, z) + r.random() * .25 < gate or not free(x, z, 0) or boxed(x, z): continue
            if kind[0] == 'reed_a' and e < .8 and r.random() < .72: continue
            put(kind[k % len(kind)], x, z, r.random() * 6.283, .8 + r.random() * .5); k += 1
            if k >= want: break
def ground():
    x = X0 + (np.arange(NX) + .5) * C; z = Z0 + (np.arange(NZ) + .5) * C; X, Z = np.meshgrid(x, z, indexing='ij'); r = np.random.default_rng(2); g = lambda s, sx=1, sz=1: (lambda a: (a - a.mean()) / a.std())(nd.gaussian_filter(r.random((NX, NZ)), (s * sx, s * sz)))
    n1, n2, n3, n4 = g(26), g(9, 1.9, .7), g(4, 2.4, .6), g(60); fine = r.random((NX, NZ)); e = edge(X, Z)
    rgb = lambda h: np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255], float); lay = lambda cols, i: np.array([rgb(c) for c in cols])[np.clip(i, 0, len(cols) - 1).astype(int)]
    c = lay([0x74483c, 0x80503f, 0x8d5a45, 0x99634b, 0xa56d50], 2.1 + n1 * .55 + n2 * .55 + (fine - .5) * 1.1); pat = n2 * .6 + n3 * .8 + (fine - .5) * .5 > 1.15; c[pat] = lay([0xb77c55, 0xc68a5d, 0xd29a68], fine * 3)[pat]
    lit = (n4 * .5 + n3 * .55 + n2 * .5 + (e - .86) * 2.6 + (fine - .5) * .8 > 1.3) & (e > .55); c[lit] = lay([0x7c332f, 0x933b32, 0xa84738], fine * 3)[lit]                       # 떨어진 단풍잎
    d = np.where(Z > -5.5, np.abs(X - pathx(Z)) - 1.45 - .12 * n2, 99.); y = np.abs(Z + 9.2 + .9 * np.sin(X * .16) + np.maximum(0, X - 7) * -.16) - 2.1 - .2 * n2; d = np.minimum(d, np.where((X > -24) & (X < 24), y, 99)); d = np.minimum(d, np.maximum(np.abs(X) - 1.45, np.abs(Z + 6) - 3)); d = np.minimum(d, np.hypot(X / 1.7, Z + 12.2) - 2.6 - .2 * n2)
    way = d < 0; soft = (d < .22) & ~way; c[soft] = lay([0xa86c4e, 0xb47856], fine * 2)[soft]; c[way] = lay([0xc48762, 0xcd906a, 0xd59a73, 0xdda47c], 1.6 + n2 * .5 + n1 * .3 + (fine - .5) * .9)[way]
    along = np.where((Z > -5.5) & (np.abs(X - pathx(Z)) < 1.6) | (np.abs(X) < 1.45) & (Z > -8), X - pathx(Z), (Z + 9.2 + .9 * np.sin(X * .16) + np.maximum(0, X - 7) * -.16) * 1.) + .10 * n1; rut = way & (np.abs((np.abs(along) + .2) % .74 - .37) < .065) & (n3 > -1.1) & (d < -.15); c[rut] = lay([0xae7050, 0xb87a58], fine * 2)[rut]
    h = np.zeros((NX, NZ)); inner = np.clip((1.08 - e) / .25, 0, 1); h += np.where(way, 0, np.clip(np.round((n1 * .55 + n4 * .7 + .35) * np.clip(d / 1.2, 0, 1)), 0, 2)); up = np.clip(e - 1.04, 0, None); h += np.round(up * 34 + np.where(up > 0, np.maximum(0, n1 * 1.4 + n4 * 1.2), 0)); h = np.clip(h, 0, 60)
    vill = (Z < -5.6) & (np.abs(X) < 15) & (Z > -19.5); h[vill] = 0
    for a, b, q, w in BOX: h[(X > a - .3) & (X < b + .3) & (Z > q - .3) & (Z < w + .3)] = 0
    for a, b, q in ROUND: h[np.hypot(X - a, Z - b) < q + .5] = np.median(h[np.hypot(X - a, Z - b) < q + .5])
    hi = np.maximum.reduce([np.roll(h, 1, 0), np.roll(h, -1, 0), np.roll(h, 1, 1), np.roll(h, -1, 1)]); low = np.minimum.reduce([np.roll(h, 1, 0), np.roll(h, -1, 0), np.roll(h, 1, 1), np.roll(h, -1, 1)]); c *= np.where(hi > h, .78, 1)[..., None] * np.where(low < h, 1.10, 1)[..., None]
    a = np.zeros((NX, NZ))                                                                       # 물건 둘레의 그늘
    for p, q, k in ROUND: a = np.maximum(a, np.clip(1 - (np.hypot(X - p, Z - q) - k) / .55, 0, 1) * .55)
    for p, q, u, w in BOX: a = np.maximum(a, np.clip(1 - np.hypot(np.maximum(0, np.maximum(p - X, X - q)), np.maximum(0, np.maximum(u - Z, Z - w))) / .6, 0, 1) * .55)
    sh = 1 - a[..., None] * np.array([.55, .68, .62]); c = np.clip(c * sh, 0, 255); return h.astype(np.uint8), c.astype(np.uint8)
TILE, BLOCK = 25, 4                                 # 네모는 2m 를 넘지 않게 자르고, 8m 조각마다 모아 안 보이는 조각은 그리지 않는다
def tops(h, i0, j0):
    """한 타일의 윗면: 같은 높이끼리 네모로 묶는다"""
    out = []; open_ = {}
    for i in range(h.shape[0]):
        row = h[i]; cut = np.flatnonzero(np.diff(row)) + 1; s = np.concatenate([[0], cut]); e = np.concatenate([cut, [len(row)]]); now = {}
        for a, b in zip(s, e): now[(a, b, row[a])] = open_.pop((a, b, row[a]), i)
        out += [(i0 + k, j0 + a, i - k, b - a, y, 0, 0) for (a, b, y), k in open_.items()]; open_ = now
    return out + [(i0 + k, j0 + a, h.shape[0] - k, b - a, y, 0, 0) for (a, b, y), k in open_.items()]
def steps(h, ax, i0, j0):
    """턱마다 세우는 옆면. ax 0: x 가 바뀌는 자리, 1: z 가 바뀌는 자리"""
    out = []; H = h if ax == 0 else h.T
    for i in range(H.shape[0] - 1):
        row = np.stack([H[i], H[i + 1]], 1)
        if (row[:, 0] == row[:, 1]).all(): continue
        ch = np.flatnonzero(np.any(np.diff(row, axis=0), 1)) + 1
        for a, b in zip(np.concatenate([[0], ch]), np.concatenate([ch, [len(row)]])):
            p, q = row[a]
            if p != q: out.append(((i0 if ax == 0 else j0) + i + 1, (j0 if ax == 0 else i0) + a, b - a, abs(q - p), min(p, q), 1 + ax, int(p > q)))
    return out
def quads(h):
    out = []; blocks = []; h = h.astype(int); B = TILE * BLOCK
    for bi in range(0, NX, B):
        for bj in range(0, NZ, B):
            start = len(out)
            for i in range(bi, min(NX, bi + B), TILE):
                for j in range(bj, min(NZ, bj + B), TILE):
                    out += tops(h[i:i + TILE, j:j + TILE], i, j); out += steps(h[i:i + TILE + 1, j:j + TILE], 0, i, j); out += steps(h[i:i + TILE, j:j + TILE + 1], 1, i, j)
            blocks.append([start, len(out) - start])
    return np.array(out, '<u2'), blocks
def add(K):
    village(); field(); h, c = ground(); q, blocks = quads(h); print('\n땅', q.shape, 'props', sum(map(len, S.values())))
    import io; from PIL import Image; b = io.BytesIO(); Image.fromarray(c.transpose(1, 0, 2)).quantize(200, dither=0).save(b, 'PNG', optimize=True); K.raw('ground.png', np.frombuffer(b.getvalue(), np.uint8)); K.raw('ground.quads', q); K.raw('ground.h', h.T.copy())
    K.head['land'] = dict(cell=C, x=X0, z=Z0, nx=NX, nz=NZ, center=[CX, CZ], radius=[RX, RZ], put=S, box=BOX, round=ROUND, lamp=LAMP, warm=WARM, blocks=blocks)
