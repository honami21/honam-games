# -*- coding: utf-8 -*-
"""맵 다섯 곳이 같이 쓰는 것: 길 자리 읽기, 땅 만들기, 둘레에 흩어 놓기, 자연물 몇 가지.

- 길은 defense/sim.js 의 MAPS 에서 읽는다(따로 적지 않는다). 길 윗면은 y = 0, 설치하는 땅은 y = .19.
- 설치 칸(x -4..36, z -6..26) 안의 나무·바위는 규칙(sim.js 의 cellsOf)이 정하므로 게임이 놓는다. 여기서는 그 바깥만 놓는다.
"""
import json, re
from parts import *
import parts
SIM = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'defense', 'sim.js'), encoding='utf8').read()
BX0, BX1, BZ0, BZ1, TOP = -5., 37., -7., 27., .19

class Land:
    def __init__(s, m, ahead=4., into=2.4):
        b = SIM[SIM.index('\n  %s: {' % m, SIM.index('export const MAPS')):]; b = b[:b.index('waves')]; s.m = m
        s.raw = [[tuple(p) for p in json.loads(q)] for q in re.findall(r'path2?: (\[\[.*?\]\])', b)]; s.P = [[(q[0][0] - ahead, q[0][1])] + q + [(q[-1][0] + into, q[-1][1])] for q in s.raw]
        w = re.search(r'water: (\d+)', b); s.water = float(w[1]) if w else None; s.end = s.raw[0][-1]; s.starts = [q[0] for q in s.raw]
        s.seg = [(min(a, c), max(a, c), min(b_, d), max(b_, d)) for q in s.P for (a, b_), (c, d) in zip(q, q[1:])]; s.circles = []; s.flats = []; s.put = parts.PUTS.setdefault(m, {}); s.T = None
    def d(s, x, z): return min(max(abs(x - clamp(x, a, b)), abs(z - clamp(z, c, d))) for a, b, c, d in s.seg)      # 길 가운데 줄까지의 거리(네모꼴)
    def far(s, x, z): return max(0., BX0 - 1.5 - x, x - BX1 - 1.5, BZ0 - 1.5 - z, z - BZ1 - 1.5)                    # 설치하는 땅에서 바깥으로 나간 거리
    def lines(s, k, lo, hi, out, offs):
        L = {round(p[k] + e * d, 3) for q in s.P for p in q for e in (-1, 1) for d in offs}
        if k == 0 and s.water is not None: L |= {round(s.water + e * d, 3) for e in (-1, 1) for d in (.90, 1.02, 1.2, 1.5)}
        L = {v for v in L if lo < v < hi}; L = {v for v in L if v == min(u for u in L if abs(u - v) < .05)}
        for i in range(int(lo) | 1, int(hi) + 1, 2):                          # 2m 칸의 경계마다 한 줄
            if all(abs(i - v) > .3 for v in L): L.add(float(i))
        q = 0
        for i in range(1, 40):
            q += 1.6 if q < 6 else 3. if q < 34 else 16.
            if q > out: break
            L |= {lo - q, hi + q}
        return sorted(L)
    def ground(s, colour, height, lo=(-10, -11), hi=(42, 32), out=64., prof_=None, jitter=.05, seed=3, skip=None, offs=(.74, .84, .98, 1.16), warp=None):
        """땅 한 장. colour(x, z, d, w, far, y) → 색, height(x, z, far, w) → 바깥 땅의 높이"""
        g = Geo(); X, Z = s.lines(0, lo[0], hi[0], out, offs), s.lines(1, lo[1], hi[1], out, offs); rr = random.Random(seed); V, C = [], []
        pr = prof_ or (lambda d: -.25 if d < .78 else .115 if d < .9 else .235 if d < 1.05 else TOP)
        for z0 in Z:
            for x0 in X:
                x, z = warp(x0, z0) if warp else (x0, z0); d = s.d(x, z); w = clamp(wave(x, z) / 5.2 + .5); f = s.far(x, z); y = pr(d); jx = jz = 0.
                if .8 < d < 1.3: jx, jz = rr.uniform(-jitter, jitter), rr.uniform(-jitter, jitter)
                if s.water is not None:
                    e = abs(x - s.water); q = -.35 if e < .96 else -.02 if e < 1.1 else .15 if e < 1.3 else TOP
                    if q < y or d < .9 and e < 1.1: y = min(y, q); jx += rr.uniform(-.09, .09) if 1. < e < 1.4 else 0
                if f:
                    h = height(x, z, f, w)
                    for a, b, r, q in s.flats: h = lerp(q, h, smooth((math.hypot(x - a, z - b) - r) / 4.))      # 연못·집터는 평평하게
                    y += h
                V.append((x + jx, y, z + jz)); C.append(colour(x, z, d, w, f, y))
        n = len(X); F = [[j * n + i, (j + 1) * n + i, (j + 1) * n + i + 1, j * n + i + 1] for j in range(len(Z) - 1) for i in range(n - 1)]
        if skip: F = [q for q in F if not skip(sum(V[i][0] for i in q) / 4, sum(V[i][2] for i in q) / 4)]
        g.add(V, F, 'white', C); s.T = BVHTree.FromPolygons([Vector(v) for v in V], F); s.g = g; return g
    def y(s, x, z):
        h = s.T.ray_cast(Vector((x, 80, z)), Vector((0, -1, 0))) if s.T else None; return h[0].y if h and h[0] else TOP
    def flat(s, x, z, r, h=0.): s.flats.append((x, z, r, h))
    # ---------- 놓기 ----------
    def keep(s, x, z, r): s.circles.append((x, z, r))
    def at(s, name, x, z, a=0., k=1., dy=0., r=None, y=None):
        """이름의 모형을 (x, z) 에. r 을 주면 둘레를 비워 둔다"""
        s.put.setdefault(s.m + '_' + name, []).append([round(x, 2), round((s.y(x, z) if y is None else y) + dy, 3), round(z, 2), round(a % TAU, 2), round(k, 2)])
        if r: s.keep(x, z, r)
    def scatter(s, names, n, seed, box, gap=2.6, k=(.9, 1.25), test=None, tries=30, dy=-.03):
        """names: [(이름, 비중)…]. 설치 칸 안, 입구, 비워 둔 자리는 피한다"""
        rr = random.Random(seed); W = [w for _, w in names]; done = 0
        for _ in range(n * tries):
            if done >= n: break
            x, z = rr.uniform(box[0], box[1]), rr.uniform(box[2], box[3])
            if BX0 - 1. < x < BX1 + 1. and BZ0 - 1. < z < BZ1 + 1.: continue
            if any(math.hypot(x - a, z - b) < r + .8 for a, b, r in s.circles) or test and not test(x, z): continue
            if any(x < a + .6 and abs(z - b) < 5.2 for a, b in s.starts): continue
            q = rr.choices(names, W)[0][0]; s.at(q, x, z, rr.uniform(0, TAU), rr.uniform(*k), dy); s.circles.append((x, z, gap - .8)); done += 1
        return done
    def nooks(s, names, p, seed, k=(.8, 1.2)):
        """설치 칸 네 개가 만나는 모서리마다 p 의 확률로 작은 것(반지름 .25 아래)을 놓는다. 포탑과 겹치지 않는 자리"""
        rr = random.Random(seed); W = [w for _, w in names]
        for x in range(-5, 38, 2):
            for z in range(-7, 28, 2):
                if s.d(x, z) < 1.3 or s.water is not None and abs(x - s.water) < 1.6 or rr.random() > p or any(math.hypot(x - a, z - b) < r for a, b, r in s.circles): continue
                s.at(rr.choices(names, W)[0][0], x + rr.uniform(-.16, .16), z + rr.uniform(-.16, .16), rr.uniform(0, TAU), rr.uniform(*k), -.01)
    def verge(s, names, step, p, seed, off=1.0, k=(.7, 1.2), y=None):
        """길 가장자리를 따라 작은 것 놓기"""
        rr = random.Random(seed); W = [w for _, w in names]
        for ax, az, bx, bz, nx, nz in s.edges(off):
            n = int((abs(bx - ax) + abs(bz - az)) / step)
            for i in range(n):
                t = (i + rr.uniform(.2, .8)) / n; x, z = lerp(ax, bx, t) + nx * rr.uniform(-.05, .07), lerp(az, bz, t) + nz * rr.uniform(-.05, .07)
                if rr.random() > p or x < s.starts[0][0] - 2.4 or x > s.end[0] - .4 and abs(z - s.end[1]) < 2 or s.water is not None and abs(x - s.water) < 1.7: continue
                s.at(rr.choices(names, W)[0][0], x, z, rr.uniform(0, TAU), rr.uniform(*k), -.02, y=y)
    # ---------- 길 가장자리 ----------
    def cells(s):
        R = set()
        for q in s.P:
            for (a, b), (c, d) in zip(q, q[1:]):
                n = int(round((abs(c - a) + abs(d - b)) / 2))
                for i in range(n + 1): R.add((round(a + (c - a) * i / max(1, n)), round(b + (d - b) * i / max(1, n))))
        return R
    def edges(s, off):
        """길 테두리 줄들 [(ax, az, bx, bz, nx, nz)…]. off = 길 가운데에서의 거리. 모퉁이까지 딱 맞고, 이어지는 칸은 한 줄로 합친다"""
        R = s.cells(); out = []
        for nx, nz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            tx, tz = -nz, nx; done = set()
            for c in sorted(R):
                if c in done or (c[0] + 2 * nx, c[1] + 2 * nz) in R: continue
                bd = lambda q: q in R and (q[0] + 2 * nx, q[1] + 2 * nz) not in R; a = b = c
                while bd((a[0] - 2 * tx, a[1] - 2 * tz)): a = (a[0] - 2 * tx, a[1] - 2 * tz)
                while bd((b[0] + 2 * tx, b[1] + 2 * tz)): b = (b[0] + 2 * tx, b[1] + 2 * tz)
                q = a
                while True:
                    done.add(q)
                    if q == b: break
                    q = (q[0] + 2 * tx, q[1] + 2 * tz)
                e0 = 2 - off if (a[0] - 2 * tx, a[1] - 2 * tz) in R else off; e1 = 2 - off if (b[0] + 2 * tx, b[1] + 2 * tz) in R else off
                out.append((a[0] + nx * off - tx * e0, a[1] + nz * off - tz * e0, b[0] + nx * off + tx * e1, b[1] + nz * off + tz * e1, nx, nz))
        return out
def wave(x, z): return math.sin(x * .31 + z * .17 + 1) + math.sin(x * -.13 + z * .37 + 2.2) + .6 * math.sin(x * .71 - z * .53)
mix3 = lambda a, b, t: [lerp(p, q, t) for p, q in zip(a, b)]

# ---------- 자연물 ----------
def fir(g, x, z, s, a, seed, tiers=4, n=7, cols=('bark', 'fir2', 'snow')):
    """전나무. 아래에서 올려다볼 일이 없어 밑면은 만들지 않는다"""
    rr = random.Random(seed); i0 = len(g.v); lathe(g, [(.13, -.05), (.10, .5)], 5, cols[0], False); H_ = 2.02; T = [(.72, .28, .78), (.57, .70, .70), (.42, 1.08, .64), (.26, 1.44, .58)] if tiers == 4 else [(.72, .28, .92), (.52, .84, .84), (.31, 1.36, .66)]
    for i, (r, y, h) in enumerate(T):
        k = [rr.uniform(.92, 1.08) for _ in range(n)]
        A = [((r * (1.10 * k[j // 2] if j % 2 else .80)) * math.sin(PI * j / n), y - (.08 if j % 2 else 0), (r * (1.10 * k[j // 2] if j % 2 else .80)) * math.cos(PI * j / n)) for j in range(2 * n)]
        B = [(p[0] * .46, y + h * .46, p[2] * .46) for p in A]; g.strip(A, B, [(cols[2] if (j // 2 + i) % 3 else cols[1]) for j in range(2 * n)] if cols[2] != cols[1] else cols[1]); g.add(B + [(0, y + h, 0)], [[j, (j + 1) % (2 * n), 2 * n] for j in range(2 * n)], cols[2])
    f = ry(a); xf(g, i0, lambda X, Y, Z: (lambda p: (x + p[0], p[1], z + p[2]))(f(X * s, Y * s, Z * s)))
def leafy(g, x, z, s, seed, dark, light, f=3, h=1.15, trunk=('8C5F42', 'B98A60'), wide=1., lean=(0, 0)):
    """잎이 둥근 나무"""
    rr = random.Random(seed); stem(g, x, z, h * s, .12 * s, .075 * s, *trunk, 6, (lean[0] * s, lean[1] * s)); cx, cz = x + lean[0] * s, z + lean[1] * s; cy = (h + .42) * s; r = .46 * s
    B = [((cx, cy + .16 * s, cz), r * 1.05)] + [((cx + wide * .42 * s * math.sin(a), cy + rr.uniform(-.14, .10) * s, cz + wide * .42 * s * math.cos(a)), r * rr.uniform(.72, .92)) for a in (TAU * k / 5 + rr.uniform(-.3, .3) for k in range(5))]
    canopy(g, B, (cx, cy, cz), f, cy - .50 * s, cy + .62 * s, hexf(dark), hexf(light), 15. / s)
def bush(g, x, z, r, h, seed, dark, light, f=3, n=5, y0=0.):
    rr = random.Random(seed); B = [((x, y0 + h * .45, z), h * .62)] + [((x + r * .55 * math.sin(a), y0 + h * rr.uniform(.22, .40), z + r * .55 * math.cos(a)), r * rr.uniform(.42, .58)) for a in (TAU * k / n + rr.uniform(-.3, .3) for k in range(n))]
    canopy(g, B, (x, y0 + h * .35, z), f, y0, y0 + h, hexf(dark), hexf(light), 14.); return B
def field_top(B, x, z, k):
    """덩어리들(B)의 겉면이 (x, z) 에서 얼마나 높은지"""
    y = 7.
    for _ in range(120):
        s = field(B, Vector((x, y, z)), k)[0]; y -= s * .6
        if abs(s) < 1e-3 or y < -1: break
    return y
def drop(g, x, z, a, s=1., y=0.):
    """지금까지 g 에 넣은 것 전부를 돌리고 키워 옮긴다"""
    xf(g, 0, tf((x, y, z), ry=a, s=s))
def mouth(g, W, H_, x0, x1, th, outer, face, inner='deep', k=6, y0=-.25):
    """+x 를 보는 아치 입구. 안쪽 너비 2W, 높이 H_. 돌려주는 값은 앞 테두리의 점들"""
    A = [(W, 0)] + [(W * math.cos(t), H_ - W * .92 + W * .92 * math.sin(t)) for t in (PI * i / k for i in range(k + 1))] + [(-W, 0)]; n = len(A)
    def off(d): return [(z + (d if z > .01 else -d if z < -.01 else 0) * (1 if i in (0, n - 1) else abs(math.cos(PI * (i - 1) / k))), y + (0 if i in (0, n - 1) else d * math.sin(PI * (i - 1) / k))) for i, (z, y) in enumerate(A)]
    R = lambda P, x: [(x, y + (y0 if y == 0 else 0), z) for z, y in P]; o, q = off(th), A; a, b, c, d = R(o, x0), R(o, x1), R(q, x1), R(q, x0)
    g.strip(b, a, outer, False); g.strip(c, b, face, False); g.strip(d, c, inner, False); g.poly(d[::-1], inner); return b
def pond(g, r, seed, cols=('CFE7F5', '6EC1EE', '4FA6DE'), y=.03, n=22, sx=1.3):
    """얼어붙은 못이나 물웅덩이"""
    rr = random.Random(seed); K = [rr.uniform(.86, 1.12) for _ in range(n)]; R = lambda q, y_: [(r * q * sx * (K[i] + K[i - 1] + K[(i + 1) % n]) / 3 * math.sin(TAU * i / n), y_, r * q * (K[i] + K[i - 1] + K[(i + 1) % n]) / 3 * math.cos(TAU * i / n)) for i in range(n)]
    a, b, c = (hexf(h) for h in cols); g.add(R(1., y) + R(.90, y + .01) + R(.5, y + .01) + [(0, y + .01, 0)], [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in (0, 1) for i in range(n)] + [[2 * n + i, 2 * n + (i + 1) % n, 3 * n] for i in range(n)], 'lit', [a] * n + [b] * n + [c] * (n + 1))
def rim(g, r, seed, m, h=.16, w=.5, n=22, sx=1.3):
    """못 둘레의 둔덕 (pond 와 같은 seed)"""
    rr = random.Random(seed); K = [rr.uniform(.86, 1.12) for _ in range(n)]; R = lambda q, y_: [((r + q) * sx * (K[i] + K[i - 1] + K[(i + 1) % n]) / 3 * math.sin(TAU * i / n), y_, (r + q) * (K[i] + K[i - 1] + K[(i + 1) % n]) / 3 * math.cos(TAU * i / n)) for i in range(n)]
    g.strip(R(w, -.08), R(w * .45, h), m); g.strip(R(w * .45, h), R(-.12, .02), m)
