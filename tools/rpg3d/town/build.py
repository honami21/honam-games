"""새 마을의 크기 모형을 한 파일로 묶는다.
VOXEL_HUNT=복셀 몰이사냥 연장 폴더(tools/rpg3d/voxel-hunt) VOXEL_PACK=그 pack.bin python build.py [이름들] 나올파일
주인공, 나무, 바위, 돌담처럼 이미 있는 모형은 pack.bin 에서 그대로 가져오고, 새 건물만 빚는다. 땅은 land.py 와 같은 모양으로 담는다."""
import gzip, hashlib, io, json, os, pickle, struct, sys, tempfile, time
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
from multiprocessing import Pool
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); HUNT = os.environ.get('VOXEL_HUNT', os.path.join(HERE, '../voxel-hunt')); OLD = os.environ.get('VOXEL_PACK', os.path.join(HERE, '../../../rpg3d/voxel/hunt/pack.bin')); sys.path[:0] = [HERE, HUNT]
from vox import Pack, mesh, nd
import town as T
BASE = 2.                                           # 땅 그림은 0 아래를 담지 못하므로 통째로 2m 올려 담는다
C, UP = .1, .05; X0, X1, Z0, Z1 = T.BOUND; NX, NZ = round((X1 - X0) / C), round((Z1 - Z0) / C)

def shape(n):
    """고치지 않은 모형은 지난번에 빚어 둔 것을 쓴다"""
    src = b''.join(open(os.path.join(HERE, f), 'rb').read() for f in ('shapes.py', 'masses.py')) + json.dumps([T.HOUSE, T.TREE, T.BRIDGE, T.STAIR, T.FOLK, T.FALL], sort_keys=True).encode(); import re
    body = re.search(rb'^def ' + n.split('_')[0].encode() + rb'\(.*?(?=^def |^# ----|\Z)', open(os.path.join(HERE, 'masses.py'), 'rb').read(), re.S | re.M); src = open(os.path.join(HERE, 'shapes.py'), 'rb').read() + (body.group(0) if body else src) + json.dumps([T.HOUSE.get(n), T.TREE if n in ('tree', 'crown', 'seat') else 0, T.BRIDGE.get(n), T.STAIR, T.FALL], sort_keys=True).encode()
    at = os.path.join(tempfile.gettempdir(), 'town-masses'); os.makedirs(at, exist_ok=True); keep = os.path.join(at, f'{n}-{hashlib.sha1(src).hexdigest()[:12]}.pkl')
    if os.path.exists(keep): return pickle.load(open(keep, 'rb'))
    import masses as M; v = M.ALL[n](); u = M.UNIT.get(n, .05); look = dict(floor=True, ease=M.EASE.get(n, 0)); out = [(n, mesh(v, **look), u)]
    if n in M.FAR: out.append((n + '_far', mesh(v.half(), **look), u * 2))
    pickle.dump(out, open(keep + '.part', 'wb')); os.replace(keep + '.part', keep); return out

def old(K, names):
    """pack.bin 의 모형을 그대로 옮겨 담는다"""
    b = open(OLD, 'rb').read(); b = gzip.decompress(b) if b[:2] == b'\x1f\x8b' else b; n = struct.unpack('<I', b[:4])[0]; h = json.loads(b[4:4 + n]); at = 4 + n; c = h['cells']; cells = np.frombuffer(b, np.uint8, c['bytes'], at + c['at']).reshape(-1, c['count']); rect = np.dtype([('p', '<i2', 3), ('k', 'u1'), ('w', 'u1'), ('h', 'u1'), ('_', 'u1')])
    for k, e in h.items():
        if k in ('land', 'cells') or not names(k): continue
        if 'n' in e: K.add(k, (np.frombuffer(b, rect, e['n'], at + e['at']).copy(), cells[:, e['base']:e['base'] + e['cells']].T.copy()), e['u'])
        else: K.raw(k, np.frombuffer(b, np.uint8, e['bytes'], at + e['at']), **{q: w for q, w in e.items() if q not in ('at', 'bytes')})

def land(K):
    import land as L; from masses import FAR as M_FAR; L.NX, L.NZ = NX, NZ
    r = np.random.default_rng(2); x = X0 + (np.arange(NX) + .5) * C; z = Z0 + (np.arange(NZ) + .5) * C; X, Z = np.meshgrid(x, z, indexing='ij'); g = lambda s: (lambda a: (a - a.mean()) / a.std())(nd.gaussian_filter(r.random((NX, NZ)), s / C)); n1, n2, n4 = g(2.1), g(.8), g(4.8)
    d = T.way(X, Z, n2); w, _ = T.water(X, Z); e = (np.abs((X - T.CENTER[0]) / T.RADIUS[0]) ** 3 + np.abs((Z - T.CENTER[1]) / T.RADIUS[1]) ** 3) ** (1 / 3); off = np.clip(d / 1.5, 0, 1); h = T.height(X, Z, (n1 * .05 + n4 * .07) * off * np.clip(w / 1.5, 0, 1) + np.clip(e - .97, 0, 1) * 9 * (1 - np.clip(1 - d / 3, 0, 1)) * (Z > -40))
    for a, b, p, q, f in T.BOX: fr, t = T.axis(f); u, v = (X - a) * t[0] + (Z - b) * t[1], (X - a) * fr[0] + (Z - b) * fr[1]; m = (np.abs(u) < p + .25) & (np.abs(v) < q + .25); k = m & (T.inside(X, Z) == T.inside(np.array(a), np.array(b))); h[k] = np.median(h[k]) if k.any() else h[k]
    house = np.full(X.shape, 9.)
    for o in T.HOUSE.values(): fr, t = T.axis(o['face']); u, v = np.abs((X - o['x']) * t[0] + (Z - o['z']) * t[1]) - o['body'][0] / 2, np.abs((X - o['x']) * fr[0] + (Z - o['z']) * fr[1]) - o['body'][1] / 2; house = np.minimum(house, np.hypot(np.maximum(u, 0), np.maximum(v, 0)))
    tree = np.hypot(X - T.TREE['x'], Z - T.TREE['z']); leaf = n4 * .45 + n1 * .40 + n2 * .25 + (e - .80) * 2.6 + np.clip((-24 - Z) / 8, 0, 1) * .8 - .75 + 1.5 * np.clip(1 - np.abs(tree - 3.6) / 2.6, 0, 1) - np.clip(1 - d / .8, 0, 1) * .9 * (tree > 6.4) - 2. * np.clip(1 - w / 1.6, 0, 1)
    s = 1 + n1 * .045 + n4 * .05; s = np.minimum(s, 1 - np.clip(1 - house / .6, 0, 1) ** 1.4 * .45); s = np.where(w < .25, .62, s)
    for p, q, k in T.ROUND: s = np.minimum(s, 1 - np.clip(1 - (np.hypot(X - p, Z - q) - k) / .5, 0, 1) ** 1.4 * .4)
    byte = lambda a: np.clip(np.round(a), 0, 255).astype(np.uint8); H = byte((h + BASE) / UP); field = np.stack([byte(128 + d * 80), byte(128 + leaf * 60), byte(s * 128), byte(np.zeros_like(d))])
    q, blocks = L.quads(H); print('땅', q.shape); K.raw('ground.quads', q); K.raw('ground.h', H.T.copy()); K.raw('ground.field', field.transpose(0, 2, 1).copy())
    S = {k: [list(p) for p in v] for k, v in T.PUT.items()}; seat = T.TREE; put = lambda n, x, z, a=0., s=1., y=None: S.setdefault(n, []).append([round(float(x), 3), round(float(z), 3), round(float(np.radians(a)), 3), s] + ([] if y is None else [round(BASE + y, 3)]))          # y 를 적지 않으면 땅 위에 놓는다
    for k, o in T.HOUSE.items(): put({'farm': 'house', 'shed': 'shed'}.get(k, k), o['x'], o['z'], o['face'])
    for n in ('tree', 'crown', 'seat'): put(n, seat['x'], seat['z'], 20)
    b = T.STAIR; put('stairs', b['x'], (b['z0'] + b['z1']) / 2, y=0); [put('rampart_' + 'ab'[i % 2], p, q, a, 1., 0) for i, (p, q, a, w) in enumerate(T.RAMPART)]; [put(k, o['x'], o['z'], o['turn'], 1., o['y']) for k, o in T.BRIDGE.items()]; [put('npc_' + k, o['x'], o['z'], o['face']) for k, o in T.FOLK.items()]; f = T.FALL; put('fall', f['x'], f['z'], f['face'], 1., T.POOL['y'] - .4); o = T.WHEEL; put('wheel', o['x'], o['z'], 0, 1., o['y'])
    plants(S, X, Z, d, w, house, e, h); paving(put)
    K.head['land'] = dict(cell=C, up=UP, x=X0, z=Z0, nx=NX, nz=NZ, center=T.CENTER, radius=T.RADIUS, put=S, box=[], round=T.ROUND, slant=T.BOX, lamp=[[a, round(b + BASE, 3), c, *q] for a, b, c, *q in T.LAMP], warm=warm(), blocks=blocks, base=BASE,
        hut={k: [o['roof'][0] / 2, o['roof'][1] / 2, o['eave'], o['ridge']] for k, o in T.HOUSE.items() if k not in ('farm', 'shed', 'portal', 'board')}, veil=dict({k: [max(o['roof']) / 2, 0, max(o['roof']) / 2] for k, o in T.HOUSE.items() if k not in ('farm', 'shed')}, tree=[1.1, 4., 2.], crown=[0, seat['low'], seat['crown']]), near={k: [24, 99] for k in M_FAR})
def warm():
    """창에서 새어 나오는 따뜻한 빛"""
    out = []
    for k, side, up, r, q in (('shop', 0, 1.3, 1.3, .9), ('shop', -2.1, 1.5, 1., .6), ('smith', -1.7, .9, 1.7, 1.1), ('chief', 0, 2.3, 2.4, 1.), ('chief', -3.1, 2.3, 1., .5), ('chief', 3.1, 2.3, 1., .5), ('inn', 2.7, 1.3, 1.3, .8), ('inn', 1., .7, 1., .8), ('farm', 0, 1.4, 1.5, .9), ('mill', .8, 1.4, .7, .4)):
        x, z = T.before(k, .8, side); out.append([x, round(BASE + T.HOUSE[k].get('y', 0) + up, 2), z, r, q])
    return out
def paving(put):
    """당산나무 둘레와, 처음 서는 자리에서 돌계단까지 이어지는 디딤돌"""
    r = np.random.default_rng(12); t = T.TREE; n = 0
    for ring, k in ((3.0, 20), (3.85, 26)):
        for i in range(k):
            a = i / k * 6.283 + ring; x, z = t['x'] + np.cos(a) * ring, t['z'] + np.sin(a) * ring
            if r.random() < .9: put(('slab', 'slab_b', 'slab_c')[n % 3], x, z, r.random() * 360, .9 + r.random() * .25); n += 1
    P = T.smooth([(.2, 4.6), (.1, 1), (.4, -2.4), (1.9, -6), (3.3, -9.6), (4.2, -13), (4.6, -16.2)], 24); L = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(P, axis=0).T))])
    for s in np.arange(0, L[-1], .78):
        x, z = np.interp(s, L, P[:, 0]), np.interp(s, L, P[:, 1]); a = np.interp(s + .3, L, P[:, 0]) - x, np.interp(s + .3, L, P[:, 1]) - z; q = np.hypot(*a) or 1
        for side in (-.82, 0, .82): o = side + (r.random() - .5) * .18; put(('slab', 'slab_b', 'slab_c')[n % 3], x - a[1] / q * o, z + a[0] / q * o, r.random() * 360, .85 + r.random() * .3); n += 1
def plants(S, X, Z, d, w, house, e, h):
    r = np.random.default_rng(31); clump = nd.gaussian_filter(r.random((120, 120)), 2.2); clump = (clump - clump.min()) / np.ptp(clump); idx = lambda x, z: (int((x - X0) / C), int((z - Z0) / C)); used = []
    def boxed(x, z): return any(abs((x - a) * np.cos(np.radians(f)) - (z - b) * np.sin(np.radians(f))) < p + .2 and abs((x - a) * np.sin(np.radians(f)) + (z - b) * np.cos(np.radians(f))) < q + .2 for a, b, p, q, f in T.BOX) or any(np.hypot(x - a, z - b) < k + .1 for a, b, k in T.ROUND)
    for kind, want, gate, wet in ((('grass_a', 'grass_b', 'grass_c'), 1500, .20, 0), (('reed_a', 'reed_b', 'reed_c'), 300, .35, 1), (('daisy_a', 'daisy_b'), 240, .42, 0), (('bush_a', 'bush_b'), 190, .45, 0), (('pebbles',), 46, 0, 0)):
        k = 0
        for i in range(90000):
            x, z = X0 + 4 + r.random() * (X1 - X0 - 8), Z0 + 12 + r.random() * (Z1 - Z0 - 16); i, j = idx(x, z)
            if d[i, j] < .18 or w[i, j] < .12 or house[i, j] < .3 or e[i, j] > 1.1: continue
            if wet and not (w[i, j] < 1.8 or e[i, j] > .82): continue
            if 13.6 < x < 21.4 and -4.6 < z < 3.4: continue
            c = clump[int((x - X0) / (X1 - X0) * 119), int((z - Z0) / (Z1 - Z0) * 119)]
            if c + r.random() * .3 < gate or abs(h[min(i + 3, NX - 1), j] - h[max(i - 3, 0), j]) > .5 or boxed(x, z): continue
            S.setdefault(kind[k % len(kind)], []).append([round(x, 3), round(z, 3), round(r.random() * 6.28, 2), round(.85 + r.random() * .4, 2)]); k += 1
            if k >= want: break

if __name__ == '__main__':
    t = time.time(); args = sys.argv[1:]; out = args.pop() if args and args[-1].endswith('.bin') else '/tmp/town.bin'; import masses as M; names = [a for a in args if a in M.ALL] or list(M.ALL); K = Pack()
    if len(names) == len(M.ALL): old(K, lambda k: not k.startswith(('goblin', 'ground.quads', 'ground.h', 'ground.field')))
    with Pool(4) as pool:
        for n, parts in zip(names, pool.imap(shape, names)): print(n, *(K.add(*p) for p in parts), end=' | ', flush=True)
    if len(names) == len(M.ALL): land(K)
    print('\n', round(K.save(out) / 1e6, 1), 'MB', round(os.path.getsize(out) / 1e6, 2), 'MB packed', round(time.time() - t), 's')
