"""복셀 빚기: 덩어리(타원, 막대, 상자)를 칸에 채우고 색을 칠한 뒤, 겉면만 골라 그늘과 모서리 표시를 붙여 낸다.
좌표는 칸 단위. x 캐릭터의 왼쪽, y 위, z 앞. 칸의 가운데는 정수+0.5.

색을 칠하는 방법은 둘이다.
  put   얼룩과 흩뿌림으로 고르는 색 (짚, 돌, 나무처럼 결이 있는 것)
  clay  빛을 받는 쪽은 밝고 돌아선 쪽은 어둡게, 도트 그림처럼 층을 지어 칠하는 색 (사람의 살, 옷, 머리카락)
clay 의 색은 모양이 다 만들어진 뒤 finish() 에서 정해진다."""
import numpy as np
from scipy import ndimage as nd

def rgb(h): return np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255], float)
def hsh(*a):
    s = np.zeros(np.broadcast(*a).shape)
    for v, k in zip(a, (127.1, 311.7, 74.7, 53.3)): s = s + v * k
    s = np.sin(s) * 43758.5453
    return s - np.floor(s)

class Vox:
    def __init__(s, lo, hi, seed=1):
        s.lo = np.array(lo); n = np.array(hi) - s.lo; s.n = tuple(int(v) for v in n); s.seed = seed
        s.shut = s.more = None; s.on = np.zeros(s.n, bool); s.c = np.zeros(s.n + (3,), np.float32); s.g = np.zeros(s.n, np.float32); s.s = np.zeros(s.n, np.float32)          # 채움, 색, 빛, 반들거림
        s.kind = np.zeros(s.n, np.int16); s.clays = []                                                            # clay 로 칠한 칸이 어느 색 묶음인지
        s.X, s.Y, s.Z = np.meshgrid(*[(np.arange(a, b) + .5).astype(np.float32) for a, b in zip(lo, hi)], indexing='ij')
        r = np.random.default_rng(int(seed)); w = r.random(s.n, np.float32)
        s.soft = nd.gaussian_filter(w, 1.6, mode='wrap'); s.soft = (s.soft - s.soft.min()) / (np.ptp(s.soft) + 1e-9); s.rough = w
    def part(s, x0, x1, y0, y1, z0, z1):
        """모형의 한 토막. 같은 칸을 가리키므로 여기에 빚으면 큰 모형에 그대로 담긴다(작은 물건을 큰 모형에 놓을 때 빠르다)"""
        q = object.__new__(Vox); n = np.array(s.n); a = np.clip(np.floor(np.array([x0, y0, z0], float) - s.lo).astype(int), 0, n); b = np.clip(np.ceil(np.array([x1, y1, z1], float) - s.lo).astype(int), a, n); k = tuple(slice(i, j) for i, j in zip(a, b))
        q.lo = s.lo + a; q.n = tuple(int(i) for i in b - a); q.seed, q.clays, q.shut, q.more = s.seed, s.clays, None, None
        if not hasattr(s, 'off'): s.off = np.zeros(s.n, np.float32)
        for t in ('on', 'c', 'g', 's', 'kind', 'X', 'Y', 'Z', 'soft', 'rough', 'off'): setattr(q, t, getattr(s, t)[k])
        return q
    # ---- 모양
    def ell(s, c, r, p=2.): return (np.abs((s.X - c[0]) / r[0]) ** p + np.abs((s.Y - c[1]) / r[1]) ** p + np.abs((s.Z - c[2]) / r[2]) ** p) < 1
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
    def lathe(s, pts, c=(0, 0), p=2.):
        """높이마다 [높이, 좌우 반지름, 앞뒤 반지름, 앞뒤로 민 거리]를 이어 만든 몸통"""
        P = np.array([list(q) + [0] * (4 - len(q)) for q in pts], float); y = P[:, 0]; f = lambda k: np.interp(s.Y, y, P[:, k])
        return (s.Y > y[0]) & (s.Y < y[-1]) & (np.abs((s.X - c[0]) / np.maximum(.01, f(1))) ** p + np.abs((s.Z - c[1] - f(3)) / np.maximum(.01, f(2))) ** p < 1)
    # ---- 칠하기
    def put(s, m, cols, grain=.35, up=0., glow=0, gloss=0):
        """cols: 어두운 색에서 밝은 색으로. 부드러운 얼룩에 낱칸의 흩뿌림(grain)을 섞고, up 이면 위로 갈수록 밝다"""
        if isinstance(cols, int): cols = [cols]
        C = np.array([rgb(c) for c in cols]); i = s.soft[m] * (1 - grain) + s.rough[m] * grain
        if up and m.any(): y = s.Y[m]; i = i * (1 - up) + up * (y - y.min()) / (np.ptp(y) + 1e-9)
        s.on |= m; s.c[m] = C[np.clip((i * len(C)).astype(int), 0, len(C) - 1)]; s.g[m] = glow; s.s[m] = gloss; s.kind[m] = 0; return s
    def tint(s, m, cols, **k): return s.put(m & s.on, cols, **k)
    def clay(s, m, cols, bias=0., deep=1., blot=.10, grain=.05, gloss=0, only=False, lift=False):
        """빛 받는 쪽부터 밝게 층을 지어 칠한다. bias 전체를 밝게/어둡게, deep 층의 뚜렷함, blot 얼룩, lift 그늘 속에서도 조금 밝게(얼굴)"""
        if only: m = m & s.on
        s.clays.append((np.array([rgb(c) for c in cols]), bias, deep, blot, grain)); s.on |= m; s.kind[m] = len(s.clays); s.g[m] = 1 / 15 if lift else 0; s.s[m] = gloss; return s
    def nudge(s, m, d):
        """clay 로 칠한 칸을 d 층만큼 밝게(+) 또는 어둡게(-)"""
        if not hasattr(s, 'off'): s.off = np.zeros(s.n, np.float32)
        s.off[m] += d; return s
    def finish(s, light=(-.42, .74, .52), blur=1.7):
        if s.clays and not getattr(s, 'done', False):
            P = 5; f = nd.gaussian_filter(np.pad(s.on if s.more is None else s.on | s.more, P).astype(np.float32), getattr(s, 'blur', blur)); G = -np.stack(np.gradient(f), -1)[P:-P, P:-P, P:-P]; G /= np.linalg.norm(G, axis=-1, keepdims=True) + 1e-6; L = np.array(light) / np.linalg.norm(light); key = G @ L
            for i, (C, bias, deep, blot, grain) in enumerate(s.clays, 1):
                m = s.kind == i; t = .5 + bias + .46 * deep * key[m] + (s.soft[m] - .5) * blot + (s.rough[m] - .5) * grain; k = np.clip(np.floor(t * len(C)) + (np.round(s.off[m]) if hasattr(s, 'off') else 0), 0, len(C) - 1).astype(int); s.c[m] = C[k]
            s.done = True
        return s
    def cut(s, m): s.on &= ~m; return s
    def shell(s, m=None):
        """겉칸만"""
        m = s.on if m is None else m; return m & ~nd.binary_erosion(m)
    def dot(s, x, y, z, c, w=1, h=1, d=1, glow=0): return s.put(s.box(x, x + w, y, y + h, z, z + d), c, glow=glow)
    def front(s, x, y, c, push=False, glow=0, gloss=0):
        """앞(+z)에서 보이는 칸 하나를 칠한다. push 면 한 칸 내민다"""
        i, j = int(np.floor(x - s.lo[0])), int(np.floor(y - s.lo[1])); k = np.nonzero(s.on[i, j])[0]
        if len(k): k = k.max() + (1 if push else 0); s.on[i, j, k] = True; s.c[i, j, k] = rgb(c); s.kind[i, j, k] = 0; s.g[i, j, k] = glow; s.s[i, j, k] = gloss
        return s
    def proj(s, m, A, x0, k=1, side=False, flip=None, y0=0, shade=1.):
        """그림 A[x, y] 를 앞뒤로 비춰 칠한다. x0 그림 왼쪽 끝의 자리, k 한 칸이 그림의 몇 칸인지, side 면 옆(x 축 쪽)에서 비춘다. flip 인 칸은 좌우를 뒤집는다"""
        q = (s.Z if side else s.X)[m]; y = s.Y[m]; i = np.floor((q - x0) * k).astype(int); i = np.where(flip[m], A.shape[0] - 1 - i, i) if flip is not None else i; j = np.floor((y - y0) * k).astype(int)
        s.on |= m; s.c[m] = A[np.clip(i, 0, A.shape[0] - 1), np.clip(j, 0, A.shape[1] - 1)] * shade; s.kind[m] = 0; s.g[m] = 0; s.s[m] = 0; return s
    def half(s):
        """반으로 줄인 멀리용 모형: 여덟 칸 가운데 셋 이상이 차 있으면 채운다"""
        s.finish(); lo = np.floor(s.lo / 2).astype(int); pad = s.lo - lo * 2; n = np.ceil((np.array(s.n) + pad) / 2).astype(int); v = Vox(lo, lo + n, s.seed); full = nd.binary_fill_holes(s.on)
        on = np.zeros(n * 2, bool); w = np.zeros(n * 2); sl = tuple(slice(p, p + q) for p, q in zip(pad, s.n)); on[sl] = full; w[sl] = s.on & ~nd.binary_erosion(full)
        f = lambda a: a.reshape(n[0], 2, n[1], 2, n[2], 2, *a.shape[3:]).sum((1, 3, 5)); big = lambda a: (lambda b: (b.__setitem__(sl, a), b)[1])(np.zeros(tuple(n * 2) + a.shape[3:])); k, e = f(on * 1.), f(w); E = np.maximum(e, 1)
        v.on = k >= 3; v.c = f(big(s.c) * w[..., None]) / E[..., None]; v.g = f(big(s.g) * w) / E; v.s = f(big(s.s) * w) / E; v.on &= (e > 0) | (k >= 8); v.on = nd.binary_fill_holes(v.on); v.shut = f(big(s.shut * 1.)) >= 5 if s.shut is not None else None; v.more = f(big(s.more * 1.)) >= 4 if s.more is not None else None
        bare = v.on & (e <= 0)          # 앞 칸이 비면서 드러난 속 칸은 색이 없다: 가장 가까운 겉칸의 색을 입힌다
        if bare.any(): i = tuple(nd.distance_transform_edt(e <= 0, return_distances=False, return_indices=True)[:, bare]); v.c[bare] = v.c[i]; v.g[bare] = v.g[i]; v.s[bare] = v.s[i]
        return v
    def calm(s, fill=4, peel=1):
        """멀리서 그릴 모형: 한 칸씩 패이거나 튀어나온 자리를 골라 면의 수를 줄인다"""
        k = np.zeros((3, 3, 3)); k[1, 1, [0, 2]] = k[1, [0, 2], 1] = k[[0, 2], 1, 1] = 1; n = nd.convolve(s.on.astype(np.int8), k.astype(np.int8), mode='constant'); add = ~s.on & (n >= fill); c = nd.convolve(s.on.astype(float), k, mode='constant')
        for q in (s.c[..., 0], s.c[..., 1], s.c[..., 2], s.g, s.s): q[add] = (nd.convolve(q * s.on, k, mode='constant') / np.maximum(c, 1))[add]
        s.on |= add; s.on &= ~(s.on & ~add & (n <= peel)); return s

AXES = [((1, 0, 0), (0, 1, 0), (0, 0, 1)), ((-1, 0, 0), (0, 0, 1), (0, 1, 0)), ((0, 1, 0), (0, 0, 1), (1, 0, 0)), ((0, -1, 0), (1, 0, 0), (0, 0, 1)), ((0, 0, 1), (1, 0, 0), (0, 1, 0)), ((0, 0, -1), (0, 1, 0), (1, 0, 0))]
RAYS = [v / np.linalg.norm(v) for v in np.random.default_rng(3).normal(size=(56, 3))]
RECT = np.dtype([('p', '<i2', 3), ('k', 'u1'), ('w', 'u1'), ('h', 'u1'), ('_', 'u1')])

def merge(mask):
    """한 층의 겉면을 네모로 크게 묶는다: [i, j, 너비, 높이]"""
    out = []; s = mask.copy(); rows = np.flatnonzero(s.any(1))
    for i in rows:
        while True:
            q = np.flatnonzero(s[i])
            if not len(q): break
            j = q[0]; stop = np.flatnonzero(~s[i, j:]); w = min(stop[0] if len(stop) else s.shape[1] - j, 255); h = 1
            while i + h < s.shape[0] and h < 255 and s[i + h, j:j + w].all(): h += 1
            s[i:i + h, j:j + w] = False; out.append((i, j, h, w))
    return out

def mesh(v, ao=.85, floor=False, reach=9, ease=0):
    """겉면. 네모로 묶은 면의 목록(자리, 방향, 가로 세로 칸 수)과, 칸마다 색, 모서리와 빛, 구석 그늘 넷, 부드러운 방향과 매끈함.
    비스듬하거나 둥근 면은 한 칸짜리 턱이 줄줄이 이어져 골진 천처럼 보인다. 그런 자리를 찾아(sleek) 낱칸의 각 대신 큰 면의 방향으로 빛과 그늘을 받게 한다.
    more: 이어지는 다른 부위가 있는 자리(팔뚝 위의 위팔). 겉면은 내지 않고 면의 방향을 셈할 때만 채워진 것으로 본다. 마디마다 윗면이 밝아 구슬을 꿴 것처럼 보이지 않게.
    ease: 0 집과 돌담처럼 돋을새김을 살릴 것, 1 사람과 나무처럼 둥근 것, 2 바위처럼 낮은 비탈까지 매끈해야 하는 것"""
    v.finish(); body = nd.binary_fill_holes(v.on); P = reach + 3; own = np.pad(body, P); n = np.array(own.shape); field = nd.gaussian_filter((own if v.more is None else own | np.pad(v.more, P)).astype(np.float32), 2.2); G = np.stack(np.gradient(field), -1); occ = own.copy(); rects = []; cells = []
    if floor: occ[:, :max(0, P - v.lo[1]), :] = True                    # 땅에 닿는 물건: 땅도 빛을 가린다
    if v.shut is not None: occ |= np.pad(v.shut, P)                      # 다른 모형에 묻힌 자리: 그쪽 면은 내지 않는다
    at = lambda q: occ[tuple(np.clip(q, 0, n - 1).T)]; faces = []; many, steps = np.zeros(own.shape, np.float32), np.zeros(own.shape, np.float32)
    for nn, a, b in AXES:
        nn, a, b = map(np.array, (nn, a, b)); face = own & ~np.roll(occ, tuple(-nn), (0, 1, 2)); idx = np.argwhere(face); one = np.zeros(len(idx), bool); faces.append((nn, a, b, face, idx, one))
        if len(idx):
            for d in (-a, a, -b, b): side, over = at(idx + d), at(idx + d + nn); one |= (~side & ~over & at(idx + d - nn)) | (over & ~at(idx + d + 2 * nn))
            t = tuple(idx.T); many[t] += 1; steps[t] += one
    slope = nd.gaussian_filter(steps, 1.8) / np.maximum(nd.gaussian_filter(many, 1.8), 1e-3); smooth = lambda x, p, q: (lambda t: t * t * (3 - 2 * t))(np.clip((x - p) / (q - p), 0, 1))
    for k, (nn, a, b, face, idx, one) in enumerate(faces):
        if not len(idx): continue
        bits = np.zeros(len(idx), int); stair = bits.copy(); pocket = np.zeros((len(idx), 4)); g = -G[tuple(idx.T)]; g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-6
        w = smooth(slope[tuple(idx.T)], .15, .5) * (1 if ease > 1 else smooth(g @ nn, .02, .34)); w = np.round((np.maximum(w, one) if ease > 1 else w) * 3) / 3; h = nn * (1 - w[:, None]) + g * w[:, None]; h /= np.linalg.norm(h, axis=1, keepdims=True) + 1e-6
        for i, d in enumerate((-a, a, -b, b)): lip = (~at(idx + d)) & (~at(idx + d + nn)); bits |= lip.astype(int) << i; stair |= (lip & at(idx + d - nn)).astype(int) << i          # stair: 한 칸짜리 턱. 모서리 빛을 옅게 한다
        for j, (s, t) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))):
            q = idx + nn; A, B, D = at(q + a * s), at(q + b * t), at(q + a * s + b * t); near = np.where(A & B, 3, A * 1 + B * 1 + D * 1) / 3; q = q + nn; A, B, D = A & at(q + a * s), B & at(q + b * t), D & at(q + a * s + b * t); near = near * (1 - w) + w * np.where(A & B, 3, A * 1 + B * 1 + D * 1) / 3
            start = idx + .5 + nn * (.55 + .75 * (ease > 0) * (1 - w[:, None])) + (a * s + b * t) * .45 + h * w[:, None] * 1.5; hit = np.zeros(len(idx)); tot = np.zeros(len(idx))
            for r in RAYS:
                c = h @ r; m = np.flatnonzero((c > .08) & (r @ nn > -.35))
                if not len(m): continue
                p0 = start[m]; blocked = np.zeros(len(m), bool); far = np.full(len(m), 1.)
                for q in range(1, reach + 1): x = at(np.floor(p0 + r * q).astype(int)) & ~blocked; far[x] = (q - 1) / reach; blocked |= x
                hit[m] += c[m] * (1 - far) * blocked; tot[m] += c[m]
            pocket[:, j] = np.clip((1 - hit / np.maximum(tot, 1e-6)) ** 1.15 * (1 - near * (.10 if ease else .16)), 0, 1)
        u, w2 = idx @ np.abs(a), idx @ np.abs(b); z0 = idx @ np.abs(nn); big = np.array([n[int(np.argmax(np.abs(q)))] + 1 for q in (nn, a, b)]); key = np.stack([(z0 * big[1] + u + i) * big[2] + w2 + j for i, j in ((0, 0), (1, 0), (1, 1), (0, 1))], 1).ravel(); uk, inv = np.unique(key, return_inverse=True); pocket = (np.bincount(inv, pocket.ravel()) / np.bincount(inv))[inv].reshape(-1, 4)          # 같은 층에서 모서리를 나눠 쓰는 칸끼리 그늘을 고르게: 칸 사이가 끊겨 보이지 않고 파일도 작아진다
        src = tuple((idx - P).T)
        col = np.clip(np.round(v.c[src]), 0, 255); sh = np.round((1 - ao + ao * pocket) * 32) / 32; g = np.round(g * 8) / 8; cell = np.zeros((len(idx), 12), np.uint8)
        cell[:, :3] = col; cell[:, 3] = bits | (np.round(np.clip(v.g[src], 0, 1) * 15).astype(int) << 4); cell[:, 4:8] = np.round(sh * 255); cell[:, 8:11] = np.round((g * .5 + .5) * 255); cell[:, 11] = stair | (np.round(w * 3).astype(int) << 4) | (np.round(np.clip(v.s[src], 0, 1) * 3).astype(int) << 6)
        # 같은 층의 면을 네모로 묶는다. 칸의 차례: 가로(A 쪽) 먼저
        ax, ia, ib = (int(np.argmax(np.abs(d))) for d in (nn, a, b)); num = np.full(own.shape, -1); num[tuple(idx.T)] = np.arange(len(idx)); F = np.moveaxis(face, (ax, ib, ia), (0, 1, 2)); N = np.moveaxis(num, (ax, ib, ia), (0, 1, 2))
        for z in np.flatnonzero(F.any((1, 2))):
            for i, j, h, w in merge(F[z]):
                p = [0, 0, 0]; p[ax] = z; p[ib] = i; p[ia] = j; p = np.array(p) - P + v.lo; r = np.zeros(1, RECT); r['p'] = p; r['k'] = k; r['w'] = w; r['h'] = h; rects.append(r); cells.append(cell[N[z, i:i + h, j:j + w].ravel()])
    return np.concatenate(rects), np.concatenate(cells)
