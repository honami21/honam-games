"""땅과 배치. 미터 단위, x 동쪽, z 남쪽(+). 마을은 레퍼런스 그림에서 잰 자리 그대로 북쪽에, 사냥 들판은 대문 남쪽에 둔다."""
import numpy as np
from vox import nd
import ground as paint
C, UP = .1, .05; X0, X1, Z0, Z1 = -40., 40., -34., 50.; NX, NZ = round((X1 - X0) / C), round((Z1 - Z0) / C); CX, CZ, RX, RZ = 0., 9., 22., 28.          # 땅 한 칸 10cm, 턱 하나 5cm
S = {}                                              # 이름 → [x, z, 돌림, 크기]
def put(n, x, z, r=0., s=1.): S.setdefault(n, []).append([round(float(x), 3), round(float(z), 3), round(float(r), 2), round(float(s), 2)])
BOX, ROUND, LAMP = [], [], []
WARM = [[-2.2, 1.5, -13.4, 1.2, 1.], [0., 1.5, -12.9, 1.8, 1.3], [2.2, 1.5, -13.4, 1.2, 1.]]                         # 집 안의 불빛이 새어 나오는 자리
def pathx(z): return 1.5 * np.sin((z + 6) * .13) * np.clip((z + 1) / 9, 0, 1)
def lane(x): return -9.1 - 1.0 * np.exp(-((x + 8.5) / 4.5) ** 2) * 0 - .55 * np.sin(x * .19 + .5) + np.maximum(0, x - 4.4) ** 1.35 * .34 - np.maximum(0, x - 11) ** 1.35 * .34
def village():
    put('house', 0, -16.4); BOX.append([-3.15, 3.15, -18.5, -14.3]); put('shed', -8.5, -13.9); BOX.append([-9.9, -7.1, -14.9, -12.95])
    put('pine', -4.55, -12.7); put('maple', -10.7, -15.2, .5, 1.02); put('maple', 5.9, -14.9, 0, 1.04); put('persimmon', 8.4, -11.6); put('jars', 3.85, -12.7, 0); BOX.append([2.35, 5.35, -13.2, -12.2])
    put('logs', -6.15, -13.4, .1); put('jar_big', -5.35, -12.35); put('jar_small', -5.95, -12.0); ROUND.extend([[-6.15, -13.4, .72], [-5.35, -12.35, .45], [-5.95, -12.0, .35]]); put('jar_open', -7., -11.); ROUND.append([-7., -11., .28]); LAMP.append([-7., .54, -11., 1])
    put('mortar', -2.45, -12.35, .5); put('basket', -1.6, -13.35); put('bucket', 1.72, -13.35, .3); ROUND.extend([[-2.45, -12.35, .33], [-1.6, -13.35, .33], [1.72, -13.35, .28]]); LAMP.append([3.89, 1.2, -12.87, 1.3]); LAMP.append([4.22, .77, -12.42, 1.])
    for s, a, b in ((-1, 'wall_b', 'wall_a'), (1, 'wall_a', 'wall_b')): put(a, s * 3.28, -5.3); put(b, s * 6.28, -5.3); put('wall_end', s * 8.38, -5.3, 0 if s > 0 else np.pi); BOX.append(sorted([s * 1.75, s * 9.02]) + [-5.56, -5.04])
    for s in (-1, 1): put('post', s * 1.74, -1.5); BOX.append([s * 1.74 - .34, s * 1.74 + .34, -2.07, -.93]); LAMP.append([s * 1.74, 1.57, -1.15, 1.05]); LAMP.append([s * 1.74, 1.57, -1.85, 1.05])
    put('angry', -2.8, -.7, .04); put('gentle', 2.88, -.7, -.04); put('sotdae', 10.2, .1); put('pagoda', 8.3, -.2); LAMP.append([8.3, 1.36, -.2, 1.35]); put('jar_open', 9.6, .9); LAMP.append([9.6, .54, .9, 1]); ROUND.extend([[-2.8, -.7, .42], [2.88, -.7, .4], [10.2, .1, .15], [8.3, -.2, .8], [9.6, .9, .28]])
    put('rock_a', 10.7, -13.1, .4); put('rock_a', -8.7, 1.9, 0, .95); put('rock_a', -11.2, -1.8, 1.7, 1.2); put('pine', -6.4, 9.6); put('maple', -9.6, 6.2, .3); put('persimmon', 6.4, 9.6, .15); put('maple', 10.9, 9.8, 1.2); put('rock_b', 8.7, 6.4, .3, 1.3)
def solid(name, x, z, s=1.): ROUND.append([round(x, 2), round(z, 2), round({'maple': .30, 'pine': .38, 'persimmon': .32, 'rock_a': .92, 'rock_b': .56}[name] * s, 2)])
def edge(x, z): return (np.abs((x - CX) / RX) ** 3 + np.abs((z - CZ) / RZ) ** 3) ** (1 / 3)
WOOD = ('pine', 'maple', 'persimmon', 'rock_a', 'rock_b')
def field():
    r = np.random.default_rng(21); near = lambda x, z, d, L: all(np.hypot(x - a, z - b) > d for a, b in L)
    for n, x, z in (('maple', 16.2, 3.4), ('maple', -12.5, 14.5), ('pine', 13.4, 17.5), ('persimmon', -13, 24), ('maple', 7.5, 27.5), ('pine', -4.5, 31), ('pine', 14.5, 32), ('rock_b', -4.4, 14.4), ('rock_b', 5.8, 18.6), ('rock_a', -15, 18.5), ('rock_b', 14.4, 24.5), ('rock_a', 2.2, 34)): put(n, x, z, r.random() * 6, .94 + r.random() * .16)
    for n in WOOD:
        for a in S[n]: solid(n, a[0], a[1], a[3])
    trees = [(a[0], a[1]) for n in WOOD for a in S[n]]; k = 0
    for i in range(4000):                           # 둘레의 숲
        a = r.random() * 6.283; e = 1.05 + r.random() * .42; x, z = CX + np.sin(a) * RX * e * 1.06, CZ + np.cos(a) * RZ * e * 1.06
        if z < -13 and abs(x) < 13 or not near(x, z, 3.1, trees) or edge(x, z) < 1.05: continue
        trees.append((x, z)); put(['maple', 'pine', 'maple', 'pine', 'persimmon', 'maple'][k % 6], x, z, r.random() * 6, .92 + r.random() * .34); k += 1
        if k > 72: break
    n = 30                                          # 둘레의 벼랑
    for i in range(n):
        a = i / n * 6.283; x, z = CX + np.sin(a) * (RX + 9.5), CZ + np.cos(a) * (RZ + 9.5)
        if z < -14: z = -24.6 + (i % 2) * .8
        put(('cliff_a', 'cliff_b', 'cliff_c')[i % 3], x, z, np.arctan2(CX - x, CZ - z if z > -14 else 40) + (r.random() - .5) * .2, 1.05 + r.random() * .45 * (1.3 if z < -14 else 1))
    for i in range(9): a = i / 9 * 6.283 + .2; put(('hill_a', 'hill_b')[i % 2], np.sin(a) * 105, 8 + np.cos(a) * 105, a + 3.1416, .8 + r.random() * .5)
    clump = nd.gaussian_filter(r.random((90, 90)), 2.2); clump = (clump - clump.min()) / np.ptp(clump); cl = lambda x, z: clump[int(np.clip((x + 45), 0, 89)), int(np.clip((z + 36), 0, 89))]
    def free(x, z): return way(np.array([x]), np.array([z]), 0)[0] > .22
    def boxed(x, z): return any(a - .16 < x < b + .16 and c - .16 < z < d + .16 for a, b, c, d in BOX) or any(np.hypot(x - a, z - b) < q + .1 for a, b, q in ROUND)
    REED = [(-5.4, -17.6, 1.5, 9), (-3.6, -20.4, 1.6, 12), (4.7, -17.4, 1.3, 14), (4.4, -19.4, 1.4, 14), (3.4, -21.2, 1.6, 10), (9.4, -16.6, 1.1, 6), (11.4, -16.2, 1.2, 6), (-6.7, -15.9, .9, 7), (-7.6, -16.8, 1., 6), (-6.4, -14.6, .6, 3), (-3.7, -14.2, .4, 2), (1.4, -6.1, .5, 3), (-4., -4.5, .4, 2), (3.7, -3.2, .3, 2), (4.7, -3.4, .4, 2), (5.2, -4.5, .4, 2), (-8.5, 3.6, .8, 6), (-9.4, .6, .8, 4), (-5.6, 1.4, .5, 2), (6.3, 4.4, .7, 3), (10.4, 5.6, .9, 5), (10.9, -15.6, 1., 5), (-11.6, -7.2, 1.2, 8), (12.8, -8.4, 1.4, 9)]             # 그림에서 억새가 선 자리
    for x, z, R, n in REED:
        for i in range(n): t = i * 2.4 + r.random(); d = R * np.sqrt((i + .3) / n); a, b = x + np.sin(t) * d, z + np.cos(t) * d * .8; (free(a, b) and not boxed(a, b)) and put('reed_ab'[:5] + 'ab'[i % 2], a, b, r.random() * 6.283, 1.05 + r.random() * .55)
    for kind, want, e0, gate in ((('grass_a', 'grass_b'), 1700, 1.3, 0), (('reed_a', 'reed_b'), 300, 1.28, .5), (('daisy',), 170, 1.05, .3), (('bush',), 85, 1.28, .52), (('pebbles',), 60, 1.15, 0)):
        k = 0
        for i in range(60000):
            x, z = X0 + r.random() * (X1 - X0), Z0 + r.random() * (Z1 - Z0); e = edge(x, z)
            if e > e0 or cl(x, z) + r.random() * .25 < gate or not free(x, z) or boxed(x, z): continue
            if kind[0] == 'reed_a' and e < .8 and r.random() < .72: continue
            put(kind[k % len(kind)], x, z, r.random() * 6.283, (.95 if 'reed' in kind[0] else .85) + r.random() * .5); k += 1
            if k >= want: break
def way(X, Z, n):
    """길까지의 거리(안쪽은 음수): 마을을 가로지르는 길, 대문으로 내려가는 길, 집 앞마당"""
    down = np.maximum(np.abs(X - pathx(Z)) - 1.42 - .10 * n, -Z - 9.); across = np.abs(Z - lane(X)) - 1.75 - .18 * n; yard = (np.hypot(X / 1.55, (Z + 12.3) * 1.) - 2.5 - .2 * n) * .8; k = 1.6
    a = np.minimum(down, across); h = np.clip(.5 + .5 * (across - down) / k, 0, 1); a = across * (1 - h) + down * h - k * h * (1 - h) * .6; return np.minimum(a, yard)
def ground():
    """[높이(턱 수), 바탕: 길까지의 거리, 낙엽이 덮인 정도, 밝기, 바퀴 자국]"""
    r = np.random.default_rng(2); x = X0 + (np.arange(NX) + .5) * C; z = Z0 + (np.arange(NZ) + .5) * C; X, Z = np.meshgrid(x, z, indexing='ij'); g = lambda s: (lambda a: (a - a.mean()) / a.std())(nd.gaussian_filter(r.random((NX, NZ)), s / C)); n1, n2, n4 = g(2.1), g(.8), g(4.8); e = edge(X, Z); d = way(X, Z, n2)
    leaf = (n4 * .5 + n1 * .35 + n2 * .22 + (e - .90) * 3.0 + np.where(Z < -18.2, 1.1, 0) + np.where((np.abs(X) > 8.5) & (Z < -13), .7, 0) - 1.0) - np.clip(1 - d / .8, 0, 1) * 1.2
    turn = np.abs(X - pathx(Z)) < 1.6; along = np.where((Z > lane(X) + 1.2) & turn, X - pathx(Z), Z - lane(X)) + .07 * n1; rut = np.clip(1 - np.abs((np.abs(along) + .23) % .80 - .40) / .075, 0, 1) * np.clip(-d / .3, 0, 1) * np.clip(.75 + n2 * .5, 0, 1)
    inner = np.clip(d / 1.2, 0, 1); h = np.clip(np.round((n1 * .8 + n4 * 1.1 + .5) * inner), 0, 3); up = np.clip(e - 1.04, 0, None); h += np.round(up * 54 + np.where(up > 0, np.maximum(0, n1 * 2.2 + n4 * 1.9), 0)); h = np.clip(h, 0, 96)
    vill = np.maximum.reduce([np.abs(X) - 12, -19.6 - Z, Z + 4.4]); h = np.where(vill < 0, 0, np.minimum(h, np.maximum(0, np.floor(vill * 6))))
    for a, b, q, w in BOX: h[(X > a - .3) & (X < b + .3) & (Z > q - .3) & (Z < w + .3)] = 0
    for a, b, q in ROUND: m = np.hypot(X - a, Z - b) < q + .5; h[m] = np.median(h[m])
    s = 1 + n1 * .045 + n4 * .05                                                                  # 넓은 얼룩과 물건 둘레의 그늘
    for p, q, k in ROUND: s = np.minimum(s, 1 - np.clip(1 - (np.hypot(X - p, Z - q) - k) / .5, 0, 1) ** 1.4 * .5)
    for p, q, u, w in BOX: s = np.minimum(s, 1 - np.clip(1 - np.hypot(np.maximum(0, np.maximum(p - X, X - q)), np.maximum(0, np.maximum(u - Z, Z - w))) / .55, 0, 1) ** 1.4 * .5)
    byte = lambda a: np.clip(np.round(a), 0, 255).astype(np.uint8); return h.astype(np.uint8), np.stack([byte(128 + d * 80), byte(128 + leaf * 60), byte(s * 128), byte(rut * 255)])
TILE, BLOCK = 20, 4                                 # 네모는 2m 를 넘지 않게 자르고, 8m 조각마다 모아 안 보이는 조각은 그리지 않는다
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
    village(); field(); h, f = ground(); q, blocks = quads(h); print('\n땅', q.shape, '물건', sum(map(len, S.values())))
    import io; from PIL import Image; T = paint.tiles(); b = io.BytesIO(); Image.fromarray(np.concatenate(T[..., :3], 0).transpose(1, 0, 2)).quantize(128, dither=0).save(b, 'PNG', optimize=True); K.raw('ground.png', np.frombuffer(b.getvalue(), np.uint8), size=paint.N, many=len(T)); K.raw('ground.quads', q); K.raw('ground.h', h.T.copy()); K.raw('ground.field', f.transpose(0, 2, 1).copy())
    K.head['land'] = dict(cell=C, up=UP, x=X0, z=Z0, nx=NX, nz=NZ, center=[CX, CZ], radius=[RX, RZ], put=S, box=[[round(float(v), 3) for v in b] for b in BOX], round=ROUND, lamp=LAMP, warm=WARM, blocks=blocks)
