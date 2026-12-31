"""복셀 빚기: 덩어리(타원, 막대, 상자)를 칸에 채우고 색을 칠한 뒤, 겉면만 골라 그늘과 모서리 표시를 붙여 낸다.
좌표는 칸 단위. x 캐릭터의 왼쪽, y 위, z 앞. 칸의 가운데는 정수+0.5."""
import numpy as np, struct, json, gzip
from scipy import ndimage as nd

def rgb(h): return np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255], float)
def hsh(*a):
    s = np.zeros(np.broadcast(*a).shape)
    for v, k in zip(a, (127.1, 311.7, 74.7, 53.3)): s = s + v * k
    s = np.sin(s) * 43758.5453
    return s - np.floor(s)

class Vox:
    def __init__(s, lo, hi, seed=1):
        s.lo = np.array(lo); n = np.array(hi) - s.lo; s.n = tuple(n); s.seed = seed
        s.on = np.zeros(s.n, bool); s.c = np.zeros(s.n + (3,)); s.g = np.zeros(s.n)
        s.X, s.Y, s.Z = np.meshgrid(*[np.arange(a, b) + .5 for a, b in zip(lo, hi)], indexing='ij')
        r = np.random.default_rng(seed); w = r.random(s.n)
        s.soft = nd.gaussian_filter(w, 1.6, mode='wrap'); s.soft = (s.soft - s.soft.min()) / (np.ptp(s.soft) + 1e-9); s.rough = w
    # ---- 모양
    def ell(s, c, r, p=2., tilt=0): return (np.abs((s.X - c[0]) / r[0]) ** p + np.abs((s.Y - c[1]) / r[1]) ** p + np.abs((s.Z - c[2]) / r[2]) ** p) < 1
    def box(s, x0, x1, y0, y1, z0, z1): return (s.X > x0) & (s.X < x1) & (s.Y > y0) & (s.Y < y1) & (s.Z > z0) & (s.Z < z1)
    def cap(s, a, b, ra, rb=None, flat=1.):
        a, b = np.array(a, float), np.array(b, float); rb = ra if rb is None else rb; d = b - a; L = max(1e-9, d @ d)
        t = np.clip(((s.X - a[0]) * d[0] + (s.Y - a[1]) * d[1] + (s.Z - a[2]) * d[2]) / L, 0, 1)
        q = np.sqrt((s.X - a[0] - t * d[0]) ** 2 + (s.Y - a[1] - t * d[1]) ** 2 + ((s.Z - a[2] - t * d[2]) / flat) ** 2); return q < ra + (rb - ra) * t
    def line(s, pts, ra, rb=None):
        rb = ra if rb is None else rb
        m = np.zeros(s.n, bool); n = len(pts) - 1
        for i in range(n): m |= s.cap(pts[i], pts[i + 1], ra + (rb - ra) * i / n, ra + (rb - ra) * (i + 1) / n)
        return m
    def rod(s, y0, y1, r0, r1, c=(0, 0), p=2., rz=None):
        """세운 기둥: 높이마다 굵기가 r0 에서 r1 로. rz 는 앞뒤 비율"""
        t = np.clip((s.Y - y0) / (y1 - y0), 0, 1); r = r0 + (r1 - r0) * t; k = rz or 1.
        return (s.Y > y0) & (s.Y < y1) & (np.abs((s.X - c[0]) / r) ** p + np.abs((s.Z - c[1]) / (r * k)) ** p < 1)
    # ---- 칠하기
    def put(s, m, cols, grain=.35, up=0., glow=0):
        """cols: 어두운 색에서 밝은 색으로. 부드러운 얼룩에 낱칸의 흩뿌림(grain)을 섞고, up 이면 위로 갈수록 밝다"""
        if isinstance(cols, int): cols = [cols]
        C = np.array([rgb(c) for c in cols]); i = s.soft[m] * (1 - grain) + s.rough[m] * grain
        if up and m.any(): y = s.Y[m]; i = i * (1 - up) + up * (y - y.min()) / (np.ptp(y) + 1e-9)
        s.on |= m; s.c[m] = C[np.clip((i * len(C)).astype(int), 0, len(C) - 1)]; s.g[m] = glow; return s
    def tint(s, m, cols, **k): return s.put(m & s.on, cols, **k)
    def cut(s, m): s.on &= ~m; return s
    def skin(s, m):
        """겉칸만"""
        return m & ~nd.binary_erosion(m)
    def dot(s, x, y, z, c, w=1, h=1, d=1, glow=0): return s.put(s.box(x, x + w, y, y + h, z, z + d), c, glow=glow)
    def half(s):
        """반으로 줄인 멀리용 모형: 여덟 칸 가운데 셋 이상이 차 있으면 채운다"""
        lo = np.floor(s.lo / 2).astype(int); pad = s.lo - lo * 2; n = np.ceil((np.array(s.n) + pad) / 2).astype(int); v = Vox(lo, lo + n, s.seed)
        on = np.zeros(n * 2, bool); c = np.zeros(tuple(n * 2) + (3,)); g = np.zeros(n * 2); sl = tuple(slice(p, p + q) for p, q in zip(pad, s.n)); edge = s.on & ~nd.binary_erosion(s.on, iterations=1); on[sl] = s.on; w = np.zeros(n * 2); w[sl] = edge; c[sl] = s.c; g[sl] = s.g
        f = lambda a: a.reshape(n[0], 2, n[1], 2, n[2], 2, *a.shape[3:]).sum((1, 3, 5)); k = f(on * 1.); e = f(w); v.on = k >= 3; v.c = f(c * w[..., None]) / np.maximum(e, 1)[..., None]; v.g = f(g * w) / np.maximum(e, 1); v.on &= e > 0; full = nd.binary_fill_holes(v.on); v.on = full; return v

AXES = [((1, 0, 0), (0, 1, 0), (0, 0, 1)), ((-1, 0, 0), (0, 0, 1), (0, 1, 0)), ((0, 1, 0), (0, 0, 1), (1, 0, 0)), ((0, -1, 0), (1, 0, 0), (0, 0, 1)), ((0, 0, 1), (1, 0, 0), (0, 1, 0)), ((0, 0, -1), (0, 1, 0), (1, 0, 0))]
RAYS = [v / np.linalg.norm(v) for v in np.random.default_rng(3).normal(size=(56, 3))]

def mesh(v, ao=.85, floor=False, reach=9, shade=(1., .80, .74)):
    """겉면 목록. 한 면에 19바이트: 자리(int16 셋), 방향, 바깥 모서리 넷, 색 셋, 구석 그늘 넷, 빛, 부드러운 방향 셋"""
    v.on = nd.binary_fill_holes(v.on); P = reach + 2; on = np.pad(v.on, P); n = np.array(on.shape); field = nd.gaussian_filter(on.astype(float), 2.2); G = np.stack(np.gradient(field), -1); out = []
    if floor: on[:, :max(0, P - v.lo[1]), :] |= True                    # 땅에 닿는 물건: 땅도 빛을 가린다
    occ = on
    for k, (nn, a, b) in enumerate(AXES):
        nn, a, b = map(np.array, (nn, a, b)); own = np.pad(v.on, P); front = np.roll(occ, tuple(-nn), (0, 1, 2)); idx = np.argwhere(own & ~front)
        if not len(idx): continue
        at = lambda q: occ[tuple(np.clip(q, 0, n - 1).T)]
        bits = np.zeros(len(idx), int); pocket = np.zeros((len(idx), 4))
        for i, d in enumerate((-a, a, -b, b)): bits |= ((~at(idx + d)) & (~at(idx + d + nn))).astype(int) << i
        for j, (s, t) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))):
            q = idx + nn; A, B, D = at(q + a * s), at(q + b * t), at(q + a * s + b * t); near = np.where(A & B, 3, A * 1 + B * 1 + D * 1) / 3
            start = idx + .5 + nn * .55 + (a * s + b * t) * .45; hit = np.zeros(len(idx)); tot = 0
            for r in RAYS:
                c = r @ nn
                if c < .08: continue
                blocked = np.zeros(len(idx), bool); far = np.full(len(idx), 1.)
                for q in range(1, reach + 1):
                    h = at(np.floor(start + r * q).astype(int)) & ~blocked; far[h] = (q - 1) / reach; blocked |= h
                hit += c * (1 - far ** 1.) * blocked; tot += c
            pocket[:, j] = np.clip((1 - hit / tot) ** 1.15 * (1 - near * .16), 0, 1)
        g = -G[tuple(idx.T)]; g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-6; src = tuple((idx - P).T)
        pos = (idx - P + v.lo).astype('<i2'); col = np.clip(v.c[src] * (1 + (hsh(*(idx.T * 1.)) - .5)[:, None] * .05), 0, 255); sh = 1 - ao + ao * pocket
        rec = np.zeros(len(idx), dtype=[('p', '<i2', 3), ('k', 'u1'), ('b', 'u1'), ('c', 'u1', 3), ('o', 'u1', 4), ('g', 'u1'), ('s', 'i1', 3)])
        rec['p'] = pos; rec['k'] = k; rec['b'] = bits; rec['c'] = col; rec['o'] = np.round(sh * 255); rec['g'] = np.round(np.clip(v.g[src], 0, 1) * 255); rec['s'] = np.round(g * 127); out.append(rec)
    return np.concatenate(out)

class Pack:
    def __init__(s): s.head = {}; s.body = []; s.at = 0
    def add(s, name, v, u, **k):
        r = mesh(v, **k); s.head[name] = dict(u=u, n=len(r), at=s.at); b = r.tobytes(); b += b'\0' * (-len(b) % 4); s.body.append(b); s.at += len(b); return len(r)
    def raw(s, name, arr, **more): b = arr.tobytes(); s.head[name] = dict(at=s.at, bytes=len(b), **more); b += b'\0' * (-len(b) % 4); s.body.append(b); s.at += len(b)
    def save(s, path):
        j = json.dumps(s.head, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4); data = struct.pack('<I', len(j)) + j + b''.join(s.body)
        open(path, 'wb').write(gzip.compress(data, 9, mtime=0)); return len(data)
