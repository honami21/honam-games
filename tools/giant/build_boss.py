# 거인의 습격: 보스 열 종류를 만드는 블렌더 스크립트. 몸과 얼굴은 build_titan.py 의 build() 를 쓰고, 여기서 뿔·바위·갑옷·얼음을 붙인다
# python run_in_blender.py --empty tools/giant/build_boss.py -- giant/models 1,2,3      -> giant/models/boss1.bin ...
# 색의 넷째 값(1 - 빛)은 스스로 빛나는 정도: 용암 틈, 혼불, 번개
import bpy, bmesh, sys, os, math, random, json, struct, numpy as np
from mathutils import Vector as V, Matrix, noise as mnoise
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_titan as T
nz, sm, lin, mix, Field = T.nz, T.sm, T.lin, T.mix, T.Field
DIR = sys.argv[sys.argv.index('--') + 1]; ONLY = [int(v) for v in sys.argv[sys.argv.index('--') + 2].split(',')]
SX, SY, SZ = T.SX, T.SY, T.SZ
def hx(h, glow=0): return np.array([*lin(h), 1 - glow])
def unit(v): v = nz(v); return v / max(np.linalg.norm(v), 1e-9)
# 팔 자리: t 어깨에서 손 쪽, o 바깥쪽, y 뒤쪽 / Ad 는 방향만
def Ad(s, t, o, y=0): return T.d_(s) * t + nz((s * math.cos(T.SPREAD), 0, math.sin(T.SPREAD))) * o + nz((0, y, 0))
def A(s, t, o, y=0): return nz((s * SX, SY, SZ)) + Ad(s, t, o, y)
def AR(s): return np.stack([Ad(s, 0, 1), nz((0, 1, 0)), Ad(s, 1, 0)], 1)
def Hp(p): return nz(T.HEADM @ V(p))
def Hd(v): return nz(T.HEADM.to_3x3() @ V(v))
BN = lambda s, n: n + ('R' if s > 0 else 'L')
AB = lambda s, t: BN(s, 'a' if t < 2.3 * T.ARM else 'e')
class Kit:
    def __init__(k): k.L = []
    def add(k, P, N, C, F, bone):
        P = nz(P); w = bone(P) if callable(bone) else np.eye(len(T.BONES))[np.full(len(P), T.IX[bone])]; k.L.append((P, nz(N), np.array(C, float), w, np.array(F, int)))
    def flat(k, P, F, bone, col):   # 각진 것: 면마다 점을 따로. col(점들, 법선들)
        P = nz(P); q, n, c = [], [], []
        for f in F: a = P[list(f)]; m = unit(np.cross(a[1] - a[0], a[2] - a[0])); q += [*a]; n += [m] * 3
        q, n = nz(q), nz(n); k.add(q, n, col(q, n), np.arange(len(q)).reshape(-1, 3), bone)
    def tube(k, pts, rad, c0, c1, bone, n=9, m=16, ring=0, tw=1.2):   # 휘고 가늘어지는 뿔. ring 마디 수
        pts = [V(p) for p in pts]; S = []
        for i in range(m + 1):
            u = i / m * (len(pts) - 1); j = min(int(u), len(pts) - 2); f = u - j; a, b, c, d = pts[max(j - 1, 0)], pts[j], pts[j + 1], pts[min(j + 2, len(pts) - 1)]; S.append(.5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3))
        up = V((.3, .2, 1)).normalized(); P, N, C = [], [], []
        for i, p in enumerate(S):
            z = (S[min(i + 1, m)] - S[max(i - 1, 0)]).normalized(); x = up.cross(z).normalized() if up.cross(z).length > .05 else V((1, 0, 0)); y = z.cross(x); up = y if i else y; t = i / m; r = np.interp(t, np.linspace(0, 1, len(rad)), rad) * (1 + (.09 if ring and i % 2 else 0)); cc = c0 + (c1 - c0) * t ** tw; cc = cc.copy(); cc[:3] *= .72 if ring and not i % 2 else 1
            for j in range(n): a = 6.2832 * j / n; q = x * math.cos(a) + y * math.sin(a); P.append(p + q * r); N.append(q); C.append(cc)
        F = [t for i in range(m) for j in range(n) for t in ((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n), (i * n + j, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))]; F += [(m * n, m * n + j, m * n + j + 1) for j in range(1, n - 1)]
        k.add(P, N, C, F, bone)
    def spike(k, p, d, l, r, c0, c1, bone, bend=(0, 0, 0), n=8, m=5): p, d = nz(p), unit(d); k.tube([p - d * r * .5, p + d * l * .5 + nz(bend) * .25, p + d * l + nz(bend)], [r, r * .62, .012], c0, c1, bone, n, m)
    def rock(k, c, r, bone, col, seed, n=15, moss=0, up=(0, 0, 1)):
        rnd = np.random.RandomState(seed); q = rnd.normal(size=(n, 3)); q /= np.linalg.norm(q, axis=1)[:, None]; q = q * nz(r) * rnd.uniform(.82, 1.12, (n, 1)); b = bmesh.new(); [b.verts.new(v) for v in q]; bmesh.ops.convex_hull(b, input=b.verts); bmesh.ops.triangulate(b, faces=b.faces); [b.verts.remove(v) for v in [v for v in b.verts if not v.link_faces]]; bmesh.ops.recalc_face_normals(b, faces=b.faces); b.verts.index_update(); P = nz([v.co for v in b.verts]) + nz(c); F = [[v.index for v in f.verts] for f in b.faces]; b.free(); sd = np.random.RandomState(seed + 9)
        def cl(P, N): j = np.repeat(sd.uniform(.72, 1.12, len(P) // 3), 3); o = np.repeat(col[None], len(P), 0); o[:, :3] *= (j * (.72 + .3 * N @ unit(up)))[:, None]; g = (N @ unit(up) > .72) & moss; o[g] = hx('4f5a34'); return o
        k.flat(P, F, bone, cl)
    def crystal(k, p, d, l, r, bone, c0, c1, seed=0, n=6):
        rnd = random.Random(seed); d = V(unit(d)); R = d.to_track_quat('Z', 'Y').to_matrix(); a0 = rnd.random() * 6; j = [rnd.uniform(.75, 1.2) for _ in range(n)]; P = [nz(p) + nz(R @ V((r * f * j[i] * math.cos(a0 + 6.2832 * i / n), r * f * j[i] * math.sin(a0 + 6.2832 * i / n) * .75, z * l))) for f, z in ((.6, 0), (1, .3), (.72, .72)) for i in range(n)] + [nz(p) + nz(d) * l]
        F = [t for i in range(2) for a in range(n) for t in ((i * n + a, i * n + (a + 1) % n, (i + 1) * n + (a + 1) % n), (i * n + a, (i + 1) * n + (a + 1) % n, (i + 1) * n + a))] + [(2 * n + a, 2 * n + (a + 1) % n, 3 * n) for a in range(n)]
        def cl(P, N): t = np.clip((P - nz(p)) @ nz(d) / l, 0, 1)[:, None]; o = c0 + (c1 - c0) * t; o[:, :3] *= np.repeat(np.random.RandomState(seed).uniform(.7, 1.15, len(P) // 3), 3)[:, None]; return o
        k.flat(P, F, bone, cl)
    def ball(k, c, r, col, bone, n=12):
        r = nz(r) * nz((1, 1, 1)); m = n // 2 + 1; P = [(math.sin(math.pi * i / m) * math.cos(6.2832 * j / n), math.sin(math.pi * i / m) * math.sin(6.2832 * j / n), math.cos(math.pi * i / m)) for i in range(m + 1) for j in range(n)]; P = nz(P); F = [t for i in range(m) for j in range(n) for t in ((i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n), (i * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n))]; N = P / r; N /= np.linalg.norm(N, axis=1)[:, None]; k.add(P * r + nz(c), N, np.repeat(col[None], len(P), 0), F, bone)
    def sdf(k, lo, hi, h, fn, col, tris, bone):
        F = Field(lo, hi, h); fn(F); o = F.mesh('kit', col, T.SK); p, n, c, t = T.low(o, tris); bpy.data.objects.remove(o); k.add(p, n, c, t, bone)
def cut(F, p, n):   # 평면 뒤쪽을 잘라냄
    g = np.meshgrid(*[F.lo[i] + F.h * np.arange(F.n[i]) for i in range(3)], indexing='ij', sparse=True); p, n = nz(p), unit(n); F.f = np.maximum(F.f, -sum((g[i] - p[i]) * n[i] for i in range(3))).astype(np.float32)
def metal(a, b, seam=None, edge=None):   # 쇠: 긁힌 자국, 오목한 곳은 검게
    def f(P, N, cav):
        n = T.noise(P, 9, 3) * .5 + T.noise(P * nz((1, 1, .25)), 26, 4) * .4; c = np.repeat(lin(a)[None], len(P), 0) * (1 + n[:, None] * .55); c = mix(c, lin(b), np.clip(sm(.0, 1, N[:, 2]) * .4 + sm(.12, .5, n) * .75, 0, 1)); c = mix(c, lin('0a0808'), np.clip(cav * 1.9 - .1, 0, .92)); return np.concatenate([np.clip(c, 0, 1), np.ones((len(P), 1))], 1)
    return f
# 갈라진 틈: 씨앗 점들의 경계(보로노이)
def cracks(seed, n, w, box=((-7, -2.5, 0), (7, 2.5, 10))):
    rs = np.random.RandomState(seed); S = rs.uniform(*box, (n, 3))
    def e(P):
        o = np.empty(len(P)); Q = P + np.stack([T.noise(P, 2.3, seed + i) for i in range(3)], 1) * .38
        for i in range(0, len(P), 20000): d = np.sqrt(((Q[i:i + 20000, None] - S[None]) ** 2).sum(2)); d.partition(1, axis=1); o[i:i + 20000] = d[:, 1] - d[:, 0]
        return o / w
    return e
def groove(F, e, depth):
    I = np.argwhere(np.abs(F.f) < depth + F.h * 2); P = F.lo + I * F.h; F.f[tuple(I.T)] += (depth * sm(1.1, .1, e(P))).astype(np.float32)
def g4(c, glow=None, col=None, a=1.):   # 색 + 빛
    o = np.concatenate([c, np.ones((len(c), 1))], 1)
    if glow is not None: o[:, :3] = mix(c, col, glow) if np.ndim(col) == 1 else c * (1 - glow[:, None]) + col * glow[:, None]; o[:, 3] = 1 - glow * a
    return o
hot = lambda P, a, b, seed=1: lin(a) + (lin(b) - lin(a)) * np.clip(.5 + T.noise(P, 2, seed) * 1.1, 0, 1)[:, None]
BONE, BONE2, HORN, HTIP = hx('8f7c5c'), hx('e6dabc'), hx('1c1412'), hx('6d5a48')
LRs = (-1, 1)
def spine(k, c0, c1, l=1.1, r=.24, n=8, y=1.0, back=.55):
    for i in range(n): t = i / (n - 1); q = math.sin(math.pi * (.15 + .75 * t)); k.spike((0, y - .25 + .25 * math.sin(t * 3), 5.3 + t * 2.9), (0, 1, back), l * q, r * (.6 + .4 * q), c0, c1, 'torso', (0, 0, .25 * q))
def horns(k, pts, r, c0=HORN, c1=HTIP, m=26, bone='head', head=True):
    for s in LRs: k.tube([Hp((s * x, y, z)) if head else nz((s * x, y, z)) for x, y, z in pts], [r, r * .92, r * .72, r * .45, .02], c0, c1, bone, 11, m, 1)
def tusks(k, x=.36, l=.62, r=.085, up=1, out=.12): [k.tube([Hp((s * x, -.9, -.78)), Hp((s * (x + out * .8), -1.12, -.6)), Hp((s * (x + out), -1.13, -.78 + l * up))], [r, r * .85, .012], BONE, BONE2, 'head', 8, 7) for s in LRs]
def armspikes(k, c0, c1, ts=(2.75, 3.3, 3.85), l=.8, r=.15): [k.spike(A(s, t * T.ARM, .3), Ad(s, -.35, 1), l * (1 - .13 * i), r, c0, c1, BN(s, 'e')) for s in LRs for i, t in enumerate(ts)]
def shoulders(k, c0, c1, n=3, l=1.3, r=.26): [k.spike(A(s, -.45 + i * .38, .45 + i * .14, .05), Ad(s, -1.1 + i * .55, .8 + i * .1), l * (1 - .2 * i), r * (1 - .12 * i), c0, c1, BN(s, 'a')) for s in LRs for i in range(n)]
def fur(k, seed, n, zc, col, dk, L=(.7, 1.2), rx=1.25, ry=.85, down=.55, r=.1, tris=2600, bone='torso', front=1):
    rnd = random.Random(seed)
    def fn(X):
        for i in range(n):
            a = rnd.uniform(-math.pi, math.pi); t = rnd.random(); f = 1 + t * .28; 
            if not front and abs(a) > 2.1: continue
            p = nz((rx * f * math.sin(a), .1 + ry * f * math.cos(a), zc - t * .55 + .25 * math.cos(a))); v = unit((math.sin(a), math.cos(a), .15)); l = rnd.uniform(*L); P = [p - v * .15]
            for j in range(4): v = unit(v + nz((0, 0, -down))); P.append(P[-1] + v * l / 4)
            X.path(P, [r, r * 1.05, r * .8, r * .45, .02], .05)
    k.sdf((-3, -2.6, 5.6), (3, 2.8, 9.6), .042, fn, lambda P, N, cav: mix(np.repeat(lin(col)[None], len(P), 0) * (1 + T.noise(P, 7, 2)[:, None] * .5), lin(dk), np.clip(cav * 1.7, 0, .92)), tris, bone)
def skull_paint(c1='b9ab8c'):
    def f(P, N, cav, c): q = lin(c1) * (1 + T.noise(P, 4, 3)[:, None] * .3); q = mix(q, lin('1a1410'), np.clip(cav * 2.1 - .1, 0, .95)); d = np.min([np.linalg.norm((P - nz(a)) / nz(b), axis=1) for a, b in (((-.34, -.88, .07), (.29, .34, .25)), ((.34, -.88, .07), (.29, .34, .25)), ((0, -1.0, -.12), (.17, .26, .19)))], axis=0); q = mix(q, lin('020202'), sm(1.12, .9, d)); m = np.linalg.norm((P - nz((0, -.55, -.56))) / nz((.62, .5, .3)), axis=1); return mix(q, lin('120806'), sm(1.05, .85, m))
    return f
def armor(k, a, b, seam, parts, rivet=None):   # 덩치에 덧댄 갑옷. seam 은 틈으로 새는 빛
    M = metal(a, b); sg = seam
    if 'chest' in parts:
        def f(F): F.ell((0, -.3, 6.95), (1.86, 1.52, 1.5), .1); F.cone((0, -1.72, 7.9), (0, -1.72, 6.1), .12, .1, .16); [F.ell((s * 2.1, -.2, 7.75), (.72, 1.6, 1.0), .06, None, True) for s in LRs]; F.ell((0, -.75, 8.6), (1.05, 1.1, .85), .06, None, True); cut(F, (0, 0, 6.0), (0, 0, 1))
        k.sdf((-2.2, -2.3, 5.6), (2.2, 1.6, 8.6), .045, f, M, 1500, 'torso'); RM = hx(b) * nz((.8, .8, .8, 1)); [k.tube([(s * .95, -1.12, 8.12), (s * 1.3, -1.42, 7.5), (s * 1.42, -1.3, 6.85), (s * 1.5, -1.0, 6.2)], [.075] * 3, RM, RM, 'torso', 6, 14) for s in LRs]; k.tube([(1.62 * math.sin(v), -.3 - 1.36 * math.cos(v), 6.06) for v in np.linspace(-1.4, 1.4, 11)], [.08] * 3, RM, RM, 'torso', 6, 18)
        if sg is not None: k.ball((0, -1.86, 7.1), (.17, .1, .42), sg, 'torso', 10); [k.tube([(s * .3, -1.9, 7.55), (s * .62, -1.86, 7.2), (s * .5, -1.8, 6.7)], [.035, .055, .02], sg, sg, 'torso', 5, 6) for s in LRs]
        for i in range(3):
            z = 5.98 - i * .34; k.sdf((-2, -1.8, z - .5), (2, 1.6, z + .5), .045, lambda F: (F.ell((0, -.24, z), (1.62 - i * .03, 1.3 - i * .02, .5)), cut(F, (0, 0, z - .2), (0, 0, 1)), cut(F, (0, 0, z + .19), (0, 0, -1))), M, 330, 'torso')
            if sg is not None: k.sdf((-2, -1.8, z - .5), (2, 1.6, z + .3), .045, lambda F: (F.ell((0, -.24, z - .17), (1.52, 1.19, .3)), cut(F, (0, 0, z - .24), (0, 0, 1)), cut(F, (0, 0, z - .1), (0, 0, -1))), lambda P, N, c: np.repeat(sg[None], len(P), 0), 120, 'torso')
    for s in LRs:
        R = AR(s)
        if 'pauld' in parts:
            for i, (t, q) in enumerate(((.5, .9), (.22, 1.0), (-.08, 1.08))):
                c = A(s, t - .3, .18 + i * .06, .02); k.sdf(c - 1.7, c + 1.7, .05, lambda F: (F.ell(c, (.98 * q, 1.06 * q, .86 * q), .1, R), cut(F, c + Ad(s, .36, 0), Ad(s, -1, .25)), cut(F, c + Ad(s, 0, -.42), Ad(s, 0, 1))), M, 420, BN(s, 'a')); k.tube([c + Ad(s, .33, .97 * q * math.cos(v), 1.05 * q * math.sin(v)) for v in np.linspace(-.5, 3.64, 13)], [.07] * 3, hx(b) * nz((.8, .8, .8, 1)), hx(b) * nz((.8, .8, .8, 1)), BN(s, 'a'), 6, 18)
        if 'brace' in parts:
            p, q = A(s, 2.62 * T.ARM, 0, -.06), A(s, 3.92 * T.ARM, 0, -.2); k.sdf(np.minimum(p, q) - 1, np.maximum(p, q) + 1, .042, lambda F: (F.cone(p, q, .62, .44, .1), F.cone(p + Ad(s, .05, .3), q + Ad(s, 0, .28), .22, .16, .1), cut(F, p, q - p), cut(F, q, p - q), F.cone(p, p + (q - p) * .06, .7, .7, .03), F.cone(q - (q - p) * .06, q, .53, .53, .03)), M, 520, BN(s, 'e'))
        if 'greave' in parts:
            p, q = nz((s * 1.0, -.14, 2.45)), nz((s * 1.05, .06, .82)); k.sdf((s * 1.03 - 1, -1.2, .3), (s * 1.03 + 1, 1.2, 3.4), .042, lambda F: (F.cone(p, q, .66, .5, .1), F.cone(p + nz((0, -.42, 0)), q + nz((0, -.38, 0)), .2, .14, .1), cut(F, p, (0, 0, -1)), cut(F, q, (0, 0, 1)), F.ell(p + nz((0, -.34, .16)), (.42, .4, .46), .05), F.cone(q + nz((0, 0, .06)), q + nz((0, 0, .1)), .58, .58, .03)), M, 560, BN(s, 'k'))
            k.spike((s * 1.0, -.86, 2.6), (0, -1, .35), .6, .15, hx(a), hx(b), BN(s, 'k'))
        if 'thigh' in parts: p, q = nz((s * .86, -.02, 4.2)), nz((s * .98, -.1, 3.05)); k.sdf((s * .92 - 1.2, -1.4, 2.6), (s * .92 + 1.2, 1.4, 4.7), .046, lambda F: (F.cone(p, q, .86, .62, .1), cut(F, p, (0, 0, -1)), cut(F, q, (0, 0, 1))), M, 260, BN(s, 'l'))
        if sg is not None:
            for t0, t1, bn in ((2.75, 3.75, 'e'),): k.tube([A(s, t0 * T.ARM, -.12, -.72), A(s, t1 * T.ARM, -.1, -.66)], [.07, .05], sg, sg, BN(s, bn), 5, 2)
def cape(k, c0, c1, z0=8.35, z1=1.1, y0=.95, y1=2.5, w0=1.75, w1=2.6):
    n, m = 26, 18; rnd = random.Random(4); tear = [rnd.uniform(0, 1.3) for _ in range(n + 1)]; P, C = [], []
    for i in range(m + 1):
        for j in range(n + 1): u = j / n * 2 - 1; t = i / m; z = z0 + (z1 + tear[j] - z0) * t; fold = math.sin(u * 13 + t * 1.5) * .16 * (t + .15); P.append((u * (w0 + (w1 - w0) * t), y0 + (y1 - y0) * t ** .8 - abs(u) ** 3 * (.95 - .4 * t) + fold, z - abs(u) ** 2 * .35 * (1 - t))); C.append(c0 + (c1 - c0) * min(1, max(0, .75 * t + .5 * math.sin(u * 13 + t * 1.5 + 1.2) * .5)))
    F = [t for i in range(m) for j in range(n) for t in ((i * (n + 1) + j, (i + 1) * (n + 1) + j, (i + 1) * (n + 1) + j + 1), (i * (n + 1) + j, (i + 1) * (n + 1) + j + 1, i * (n + 1) + j + 1))]; P = nz(P); N = np.zeros_like(P); F = np.array(F)
    f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); [np.add.at(N, F[:, q], f) for q in range(3)]; N /= np.linalg.norm(N, axis=1)[:, None]; C = nz(C)
    def w(P): o = np.zeros((len(P), len(T.BONES))); q = sm(4.6, 1.2, P[:, 2]) * .3; r = sm(-.8, .8, P[:, 0]); o[:, T.IX['lR']] = q * r; o[:, T.IX['lL']] = q * (1 - r); o[:, T.IX['torso']] = 1 - q; return o
    if N[len(N) // 2][1] < 0: F, N = F[:, ::-1], -N
    k.add(P, N, C, F, w); D = C.copy(); D[:, :3] *= .45; k.add(P - N * .03, -N, D, F[:, ::-1], w)
def crown(k, c0, c1, gem, z=.78, n=11, h=(.6, 1.15), r=.92, lean=.22):
    k.sdf(Hp((0, .1, z)) - 1.5, Hp((0, .1, z)) + 1.5, .035, lambda F: [F.path([Hp((r * math.sin(a), .12 + r * 1.08 * -math.cos(a), z + q)) for a in np.linspace(0, 6.2832, 33)], [w] * 33, .02) for q, w in ((-.13, .055), (0, .085), (.13, .055))], metal(c0, c1), 900, 'head')
    for i in range(n):
        a = 6.2832 * i / n; big = i % 2 == 0; d = nz((math.sin(a) * lean, -math.cos(a) * lean, 1)); k.crystal(Hp((r * math.sin(a), .12 - r * 1.08 * math.cos(a), z)), Hd(d), h[big], .15 if big else .1, 'head', hx(c0), hx(c1), i, 4)
        if big and gem is not None: k.ball(Hp((r * 1.09 * math.sin(a), .12 - r * 1.18 * math.cos(a), z)), .085, gem, 'head', 8)
def core(k, col0, col1, c=(0, -1.0, 7.0), r=(.42, .3, .46)): k.ball(c, r, hx(col0, 1), 'torso', 18)
hole = lambda F, c=(0, -1.5, 7.0), r=(.5, .5, .56): F.ell(c, r, .16, None, True)
nearhole = lambda P, c=(0, -1.35, 7.0), w=1.: np.linalg.norm((P - nz(c)) / nz((1, .8, 1.05)), axis=1) / w

# ───────── 보스마다 ─────────
def b1(k):   # 붉은 거인: 가죽을 뚫고 나온 뼈
    horns(k, [(.5, -.35, .85), (.72, -.62, 1.15), (.78, -.72, 1.6)], .15, BONE * .6 + hx('2a1410') * .4, BONE2, 12); spine(k, BONE * .7, BONE2, 1.25, .24); shoulders(k, BONE * .7, BONE2, 3, 1.25, .24); armspikes(k, BONE * .7, BONE2, l=.6)
def p1(P, N, cav, c):
    for a, b in (((-.9, -1.4, 7.9), (.5, -1.4, 6.5)), ((-.55, -1.4, 8.0), (.85, -1.4, 6.6)), ((-.2, -1.4, 7.9), (1.1, -1.4, 6.8))): a, b = nz(a), nz(b); u = b - a; t = np.clip((P - a) @ u / (u @ u), 0, 1); d = np.linalg.norm((P - a - t[:, None] * u) * nz((1, .3, 1)), axis=1) / (.13 * np.sin(np.clip(t, .04, .96) * 3.14) + .02); c = mix(c, lin('2a0604'), sm(1.3, .5, d) * .9)
    return c
def c1(F):
    for a, b in (((-.9, -1.36, 7.9), (.5, -1.36, 6.5)), ((-.55, -1.36, 8.0), (.85, -1.36, 6.6)), ((-.2, -1.36, 7.9), (1.1, -1.36, 6.8))): F.path([nz(a) * (1 - t) + nz(b) * t + nz((0, -.1 + .1 * abs(t - .5), 0)) for t in np.linspace(0, 1, 6)], [.02, .08, .1, .1, .08, .02], .06, True)
def b2(k):   # 바위 거인
    R1, R2, R3 = hx('6f675c'), hx('544d46'), hx('857b6c'); rnd = random.Random(3); cs = [R1, R2, R3]
    for s in LRs:
        for i, (t, o, y, r) in enumerate(((-.25, .55, 0, 1.05), (-.75, .15, .35, .8), (-.6, .3, -.5, .66), (.45, .62, .1, .72), (1.2, .4, .2, .5))): k.rock(A(s, t, o, y), nz((r, r * .92, r * .85)), BN(s, 'a'), cs[i % 3], 10 + i + s, 16, i < 2, Ad(s, -1, .1))
        for i, (t, o, y, r) in enumerate(((2.55, .3, .1, .55), (3.0, .3, -.25, .62), (3.5, .28, .1, .62), (3.25, -.25, -.25, .5), (3.95, .15, -.1, .5))): k.rock(A(s, t, o, y), (r, r * .95, r), BN(s, 'e'), cs[i % 3], 30 + i + s, 14, 0, Ad(s, -1, .1))
        for i, (x, y, z, r) in enumerate(((1.0, -.42, 2.62, .46), (1.18, -.2, 1.75, .55), (.85, -.3, 1.3, .42), (1.25, .2, 1.1, .4))): k.rock((s * x, y, z), (r, r, r * 1.2), BN(s, 'k'), cs[i % 3], 50 + i + s, 13)
        for i, (x, y, z, r) in enumerate(((1.3, -.35, 3.9, .5), (1.2, .2, 3.4, .45))): k.rock((s * x, y, z), (r, r, r * 1.2), BN(s, 'l'), cs[i % 3], 60 + i + s, 13)
        for i, (x, y, z, r) in enumerate(((.75, -1.32, 7.35, .62), (1.15, -1.0, 6.5, .45), (.45, -1.25, 6.2, .36), (.62, -1.18, 5.62, .36))): k.rock((s * x, y, z), (r, r * .42, r * .72), 'torso', cs[i % 3], 70 + i + s, 15)
        for i, (x, y, z, r) in enumerate(((.72, .1, .75, .42), (.42, -.72, .52, .3), (.8, .3, .2, .3), (.42, -.4, -1.1, .22))): k.rock(Hp((s * x, y, z)), (r, r, r * .8), 'head', cs[i % 3], 80 + i + s, 13, i == 0)
    for i in range(9): t = i / 8; k.rock((rnd.uniform(-.45, .45), 1.0 + .25 * math.sin(t * 3), 5.3 + t * 3.2), (.75 - .2 * abs(t - .6), .7, .62), 'torso', cs[i % 3], 90 + i, 16, i > 5)
    for i, (x, y, z, r) in enumerate(((0, .2, 1.05, .62), (-.3, .6, .95, .5), (.35, -.2, 1.15, .36))): k.rock(Hp((x, y, z)), (r, r, r * .8), 'head', cs[i % 3], 110 + i, 16, i < 2)
ck2 = cracks(2, 420, .07)
def b3(k):   # 뿔 거인
    horns(k, [(.6, -.05, .72), (1.35, .1, 1.0), (2.15, .0, .85), (2.6, -.6, .7), (2.55, -1.3, 1.15), (2.3, -1.6, 1.85)], .37, m=44); horns(k, [(.42, -.55, .72), (.55, -.85, 1.1), (.55, -.95, 1.55)], .14, m=10); tusks(k, .38, .95, .11); fur(k, 3, 420, 8.35, '3a2320', '0a0505', (.8, 1.5), 1.45, 1.2, .5, .12, 3400); spine(k, HORN, HTIP, 1.7, .3); armspikes(k, HORN, HTIP, l=.95, r=.18); shoulders(k, HORN, HTIP, 3, 1.2, .25)
    for s in LRs: k.spike((s * 1.0, -.5, 2.65), (0, -1, .7), .8, .2, HORN, HTIP, BN(s, 'k'))
ck4 = cracks(4, 300, .085)
def heat(P): return np.clip(1.25 - nearhole(P, w=5.5) + T.noise(P, 1.2, 6) * .6, .25, 1)
def p4(P, N, cav, c): g = sm(1.0, .3, ck4(P)) * heat(P); g = np.maximum(g, sm(1.0, .55, nearhole(P, w=.72))); return g4(c, g, hot(P, 'ff3a08', 'ffb030'), 1)
def ph4(P, N, cav, c): g = sm(1.0, .3, ck4(P * 1.7)) * .9 * (np.abs(P[:, 1] + .9) + np.abs(P[:, 2] + .5) > .62); return g4(c, g, hot(P, 'ff3a08', 'ffb030'), 1)
def b4(k):   # 용암 거인
    core(k, 'ffc040', 'ff5a10'); CH, LV = hx('1c1412'), hx('ff5a10', 1); rnd = random.Random(8)
    for s in LRs:
        for i, (t, o, y, r) in enumerate(((-.3, .5, 0, .95), (-.7, .1, .35, .7), (.4, .55, .1, .62))): k.rock(A(s, t, o, y), (r, r, r * .85), BN(s, 'a'), CH, 10 + i + s, 15, 0, Ad(s, -1, .1))
        for i in range(3): k.spike(A(s, -.7 + i * .35, .75 + i * .1, .1), Ad(s, -1 + i * .4, .6), 1.1 - i * .2, .24, CH, LV, BN(s, 'a'))
        for i, (t, o, r) in enumerate(((2.8, .3, .5), (3.4, .3, .52))): k.rock(A(s, t, o, 0), (r, r, r), BN(s, 'e'), CH, 30 + i + s, 14, 0, Ad(s, -1, .1))
        k.rock((s * 1.0, -.42, 2.6), (.42, .4, .5), BN(s, 'k'), CH, 40 + s, 13)
    for i in range(7): t = i / 6; k.tube([(math.sin(i * 2.4) * .5, .8, 5.6 + t * 2.7), (math.sin(i * 2.4) * .6, 1.5, 6.1 + t * 2.8), (math.sin(i * 2.4) * .65, 1.9, 6.7 + t * 2.9)], [.42, .3, .2], CH, LV, 'torso', 7, 5, 0, 3)
    for i in range(13): a = 6.2832 * i / 13; l = .9 + .8 * (i * 7 % 5) / 4; q = nz((math.sin(a) * .72, .12 - .8 * math.cos(a), .72)); k.tube([Hp(q), Hp(q * nz((1.25, 1.25, 1)) + nz((0, 0, l * .5))), Hp(q * nz((1.5 + .5 * (i % 3 == 0), 1.4, 1)) + nz((0, .1, l)))], [.24, .16, .015], CH, hx('ff7a1c', 1), 'head', 6, 6, 0, 2.6)
def c5(F): F.ell((0, -.95, 5.95), (.72, .72, .85), .15, None, True)
def p5(P, N, cav, c):
    d = np.maximum(sm(3.0, 3.6, (P - nz((np.sign(P[:, 0]) * SX)[:, None] * nz((1, 0, 0)) + nz((0, SY, SZ)))) @ nz((0, 0, 0)) + np.abs(P[:, 0])), sm(2.4, 1.6, P[:, 2])); b = lin('a89a7c') * (1 + T.noise(P, 4, 3)[:, None] * .3); b = mix(b, lin('140f0c'), np.clip(cav * 2 - .1, 0, .95)); c = c * (1 - d[:, None]) + b * d[:, None]; g = sm(1.35, .9, np.linalg.norm((P - nz((0, -.75, 5.95))) / nz((.8, .75, .92)), axis=1)) * sm(-1.5, -.6, P[:, 1]); return g4(c, g * .7, lin('2cff8a') * .45, .9)
def b5(k):   # 해골 대왕
    k.ball((0, -.72, 5.95), (.36, .32, .48), hx('8dffc4', 1), 'torso', 14); B0, B1 = hx('7c6d52'), hx('d8ccae')
    for i in range(6): t = i / 5; k.tube([(math.sin(i * 2.6) * .16, -.72, 6.1 + t * .1), (math.sin(i * 2.6) * .3, -.95, 6.55 + t * .15), (math.sin(i * 3.1) * .2, -.85, 7.0 + t * .2)], [.1, .07, .01], hx('5dffa8', 1), hx('1f8f58', 1), 'torso', 5, 4)
    for r in range(6):
        z = 7.95 - r * .36; q = 1 - .045 * r
        for s in LRs: k.tube([(s * 1.52 * q * math.sin(a), -.22 - 1.16 * q * math.cos(a), z - .42 * math.cos(a) ** 2 * (1 if r < 4 else .3) + .1) for a in (np.linspace(.1 if r < 4 else .75, 2.75, 9))], [.1, .125, .125, .12, .08], B1, B0, 'torso', 7, 16)
    k.tube([(0, -1.42, 8.0), (0, -1.46, 7.2), (0, -1.36, 6.45)], [.2, .17, .08], B1, B0, 'torso', 8, 8, 1); spine(k, B0, B1, 1.8, .3); crown(k, '8a7a5c', 'e2d6b8', hx('5dffa8', 1), .7, 13, (.8, 1.6), .9, .3); armspikes(k, B0, B1, l=.8)
    for s in LRs:   # 어깨 해골: 자기 머리를 줄여 붙임
        for P, N, C, _, F in HEADLOW:
            M = np.linalg.inv(np.array(T.HEADM)); p = P @ M[:3, :3].T + M[:3, 3]; a = s * .5; Ry = nz([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]); a2 = s * -(T.SPREAD - T.REST); Rb = nz([[math.cos(a2), 0, math.sin(a2)], [0, 1, 0], [-math.sin(a2), 0, math.cos(a2)]]); Q = Rb @ Ry; k.add(p * .86 @ Q.T + A(s, -.62, .42, -.1), N @ Q.T, C, F, BN(s, 'a'))
        for x in (-.16, .16): k.tube([A(s, 2.45, x, -.34), A(s, 3.1, x * 1.3, -.42), A(s, 3.9, x, -.36)], [.12, .08, .12], B0, B1, BN(s, 'e'), 7, 8)
        k.tube([(s * 1.0, -.45, 2.5), (s * 1.03, -.42, 1.6), (s * 1.05, -.3, .7)], [.18, .11, .15], B1, B0, BN(s, 'k'), 8, 8)
def b6(k):   # 철갑 거인
    EM = hx('ff5a18', 1); armor(k, '333236', '8f8b88', EM, ('chest', 'pauld', 'brace', 'greave', 'thigh')); I0, I1 = hx('2a292c'), hx('9a958e')
    for s in LRs:
        for i in range(3): k.spike(A(s, -1.1 + i * .42, .55 + i * .28, 0), Ad(s, -1.1 + i * .5, .6 + i * .25), 1.25 - i * .22, .24, I0, I1, BN(s, 'a'))
        for i in range(5): k.ball((s * (.38 + i * .27), -1.72 + i * i * .035, 6.22 + i * .02), .075, I1, 'torso', 6); k.ball((s * (.3 + i * .2), -1.72 + i * i * .03, 7.95 - i * .02), .07, I1, 'torso', 6)
        for i in range(4): k.spike(A(s, 4.15, -.24 + i * .2, -.42), Ad(s, .6, 0, -1), .5, .1, I0, I1, BN(s, 'e'))
    def helm(F):
        F.ell(Hp((0, .1, .3)), nz((1.02, 1.16, 1.02)) * HS, .05); F.cone(Hp((0, .1, -.2)), Hp((0, .3, -.9)), 1.0 * HS, .95 * HS, .2); F.cone(Hp((0, -1.02, .5)), Hp((0, .9, 1.25)), .1, .16, .08); F.cone(Hp((0, -1.06, .5)), Hp((0, -1.16, -.18)), .1, .07, .06); [F.cone(Hp((s * .75, -.86, .44)), Hp((0, -1.14, .3)), .12, .12, .06) for s in LRs]
        for s in LRs: F.ell(Hp((s * .42, -1.0, .02)), nz((.33, .6, .22)) * HS, .04, None, True)
        F.ell(Hp((0, -1.0, -.75)), nz((.72, .85, .6)) * HS, .06, None, True); F.ell(Hp((0, -.35, -.9)), nz((.72, .85, .9)) * HS, .05, None, True)
    k.sdf(Hp((0, 0, 0)) - 1.75, Hp((0, 0, 0)) + 1.75, .032, helm, metal('333236', '8f8b88'), 2400, 'head')
    for i in range(6): t = i / 5; k.spike(Hp((0, -.75 + t * 1.6, 1.0 + .28 * math.sin(t * 3.1))), Hd((0, -.35 + t * .9, 1)), .75 - abs(t - .4) * .5, .15, I0, I1, 'head')
    horns(k, [(.92, -.05, .45), (1.4, -.2, .5), (1.65, -.5, .9)], .17, I0, I1, 10); spine(k, I0, I1, 1.0, .24)
def b7(k):   # 서리 여왕
    I0, I1, I2 = hx('3c7aa8', .15), hx('d8f4ff', .45), hx('8fc4e6', .2); rnd = random.Random(7)
    for i in range(11): a = (i - 5) / 5 * 1.75; k.crystal(Hp((.86 * math.sin(a), .05 - .92 * math.cos(a), .62)), Hd((math.sin(a) * .32, -math.cos(a) * .18, 1)), 1.95 - abs(i - 5) * .22 - (.45 if i % 2 else 0), .16, 'head', I0, I1, i, 5)
    for s in LRs:
        for i in range(9): q = i / 8; k.crystal((s * (.5 + q * .4), 1.0, 7.9 - q * 2.2), (s * (.42 + q * 1.1), .45, 1.25 - q * 1.15), 5.0 - q * 2.3 - (.8 if i % 2 else 0), .3 - q * .08, 'torso', I0, I1, 20 + i, 5)
        for i in range(5): k.crystal(A(s, -.5 + i * .3, .4 + i * .05, (i % 3 - 1) * .3), Ad(s, -1.1 + i * .35, .75, (i % 3 - 1) * .3), 1.35 - i * .16, .2, BN(s, 'a'), I0, I1, 40 + i, 5)
        for i in range(4): k.crystal(A(s, (2.7 + i * .35) * T.ARM, .2, 0), Ad(s, -.6, 1), .9 - i * .12, .12, BN(s, 'e'), I0, I1, 50 + i, 5)
        for i in range(3): k.crystal((s * (1.0 + (i - 1) * .16), -.3, 2.5 - i * .1), (s * (i - 1) * .3, -.6, 1), .8, .13, BN(s, 'k'), I0, I1, 60 + i, 5)
    def sk(P): o = np.zeros((len(P), len(T.BONES))); q = sm(4.6, 2.6, P[:, 2]) * .55; r = sm(-.5, .5, P[:, 0]); o[:, T.IX['lR']] = q * r; o[:, T.IX['lL']] = q * (1 - r); o[:, T.IX['torso']] = 1 - q; return o
    for j, (n, R, l) in enumerate(((22, 1.12, 3.2), (17, 1.28, 2.2))):
        for i in range(n): a = 6.2832 * (i + j * .5) / n; k.crystal((R * math.sin(a), .02 + R * .86 * math.cos(a), 5.15), (math.sin(a) * .34, math.cos(a) * .3, -1), l + rnd.uniform(-.5, .5), .27, sk, I2, I1 if i % 2 else I0, 70 + i + j * 30, 5)
    k.sdf((-2, -2, 4.6), (2, 2, 5.7), .04, lambda F: F.path([(1.22 * math.sin(a), .02 + 1.04 * math.cos(a), 5.15 + .05 * math.sin(a * 6)) for a in np.linspace(0, 6.2832, 33)], [.17] * 33, .02), lambda P, N, c: mix(np.repeat(lin('9cc6de')[None], len(P), 0), lin('244a66'), np.clip(c * 1.5, 0, .9)), 420, 'torso')
    for i in range(9): a = (i - 4) / 4 * 1.5; k.crystal((1.05 * math.sin(a), -.45 - .75 * math.cos(a), 7.95 + .12 * abs(i - 4) / 4), (math.sin(a) * .5, -.55 * math.cos(a) - .1, -1), .75 - .06 * abs(i - 4), .13, 'torso', I0, I1, 120 + i, 5)
    k.ball((0, -1.18, 7.75), (.17, .12, .22), hx('d8f6ff', 1), 'torso', 10)
def b8(k):   # 네 팔 거인
    horns(k, [(.55, -.2, .8), (.95, -.1, 1.15), (1.15, .3, 1.7), (.95, .85, 2.0)], .24, m=22); horns(k, [(.3, -.7, .72), (.42, -1.0, 1.0), (.4, -1.05, 1.4)], .12, m=10); tusks(k, .4, 1.05, .12); spine(k, HORN, HTIP, 1.35, .27); shoulders(k, BONE * .7, BONE2, 2, 1.0, .22)
    k.ball(Hp((0, -.86, .62)), .17, hx('0a0304'), 'head', 12); k.ball(Hp((0, -1.0, .62)), (.07, .05, .1), hx('ff2038', 1), 'head', 10)
    for s in LRs:
        for i in range(3): k.sdf(A(s, 3.1 + i * .36, 0) - 1, A(s, 3.1 + i * .36, 0) + 1, .035, lambda F: F.path([A(s, 3.1 + i * .36, .46 * math.cos(a), -.08 - .06 * i + .46 * math.sin(a)) for a in np.linspace(0, 6.2832, 17)], [.1] * 17, .01), lambda P, N, c: mix(np.repeat(lin('b9a87e')[None], len(P), 0), lin('2a1c10'), np.clip(c * 1.6, 0, .9)), 200, BN(s, 'e'))
    for i in range(9): a = (i - 4) / 4 * 1.35; k.ball((1.05 * math.sin(a), -.5 - .85 * math.cos(a), 7.75 + .3 * abs(i - 4) / 4), (.2, .18, .24), hx('b3a27c'), 'torso', 8); k.ball((1.05 * math.sin(a) - .07, -.66 - .87 * math.cos(a), 7.79 + .3 * abs(i - 4) / 4), (.05, .05, .06), hx('0a0604'), 'torso', 5); k.ball((1.05 * math.sin(a) + .07, -.66 - .87 * math.cos(a), 7.79 + .3 * abs(i - 4) / 4), (.05, .05, .06), hx('0a0604'), 'torso', 5)
def second_arms(k, body_col):   # 둘째 팔: 만든 팔을 옆구리에 한 벌 더
    S_ = T.BODY.sub['arm']; o = S_.mesh('sub', body_col, T.SK); p, n, c, t = T.low(o, 5200); L = [(p, n, c, t, None)] + CLAWS
    for j, s in enumerate(LRs):
        S = nz((s * SX, SY, SZ)); a = s * (T.SPREAD - 1.12); R = nz([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]); B0 = nz((s * 1.35, .42, 6.55)); mv = lambda q: (q - S) * .9 @ R.T + B0
        T.BONES[T.IX[BN(s, 'b')]] = (BN(s, 'b'), tuple(B0)); T.BONES[T.IX[BN(s, 'f')]] = (BN(s, 'f'), tuple(mv(S + T.d_(s) * 2.3 * T.ARM)))
        for p, n, c, t, claw in L:
            kp = (p[t].mean(1)[:, 0] * s > 0); 
            if claw and (p.mean(0)[2] < 2.2): continue
            t2 = t[kp]
            if not len(t2): continue
            u, inv = np.unique(t2, return_inverse=True); q = p[u]; e = sm(1.95 * T.ARM, 2.65 * T.ARM, (q - S) @ T.d_(s)) if not claw else np.ones(len(q)); w = np.zeros((len(q), len(T.BONES))); w[:, T.IX[BN(s, 'b')]] = 1 - e; w[:, T.IX[BN(s, 'f')]] = e; k.L.append((mv(q), n[u] @ R.T, c[u], w, inv.reshape(-1, 3)))
BOLTS = []
def bolts(F, seed=9, n=26):   # 살 위를 달리는 번개 자국
    rnd = random.Random(seed); BOLTS.clear()
    def f(p): i = np.clip(np.rint((p - F.lo) / F.h).astype(int), 1, F.n - 2); return F.f[tuple(i)], unit([F.f[i[0] + 1, i[1], i[2]] - F.f[i[0] - 1, i[1], i[2]], F.f[i[0], i[1] + 1, i[2]] - F.f[i[0], i[1] - 1, i[2]], F.f[i[0], i[1], i[2] + 1] - F.f[i[0], i[1], i[2] - 1]])
    def drop(p):
        for _ in range(12): v, g = f(p); p = p - g * min(v, .3)
        return p
    def walk(p, d, m, w):
        P = [p]
        for i in range(m): _, g = f(p); d = unit(d + nz([rnd.uniform(-1, 1) for _ in range(3)]) * 1.05); d = unit(d - g * (d @ g)); p = drop(p + d * rnd.uniform(.22, .42)); P.append(p); (w > .05 and rnd.random() < .2) and walk(p, unit(np.cross(d, g) * rnd.choice((-1, 1)) + d * .4), 3, w * .7)
        BOLTS.append((P, w))
    st = [((s * .35, -1.7, 7.3), (s, -.1, rnd.uniform(-1, 1))) for s in LRs for _ in range(2)] + [((s * .3, -1.6, 6.6), (s * .3, 0, -1)) for s in LRs for _ in range(2)] + [(tuple(A(s, .7, 0, y)), tuple(Ad(s, 1, 0))) for s in LRs for y in (-.6, .6)] + [(tuple(A(s, 2.6, o, -.6)), tuple(Ad(s, 1, 0))) for s in LRs for o in (-.1, .3)] + [((s * .9, y, 4.2), (0, 0, -1)) for s in LRs for y in (-.9, .9)] + [((s * 1.0, y, 2.2), (0, 0, -1)) for s in LRs for y in (-.6, .6)] + [((s * .5, 1.0, 7.8), (s * .2, 0, -1)) for s in LRs for _ in range(2)]
    for p, d in st: walk(drop(nz(p)), nz(d), 8, .085)
    for P, w in BOLTS: F.path(P, [w * (1 - .75 * i / len(P)) for i in range(len(P))], .03, True)
def dbolt(P):
    o = np.full(len(P), 9.)
    for Q, w in BOLTS:
        for i in range(len(Q) - 1): a, u = Q[i], Q[i + 1] - Q[i]; m = np.where(np.linalg.norm(P - a, axis=1) < 1.0)[0]; q = P[m] - a; t = np.clip(q @ u / (u @ u), 0, 1); o[m] = np.minimum(o[m], np.linalg.norm(q - t[:, None] * u, axis=1) / (w * (1 - .75 * i / len(Q))))
    return o
def p9(P, N, cav, c): d = dbolt(P); c = mix(c, lin('4a6cff') * .35, sm(4, 1, d) * .4); g = np.maximum(sm(1.35, .75, d), sm(1.0, .6, nearhole(P, w=.72))); return g4(c, g, hot(P, 'ffb41e', 'ffe88a'), .62)
def b9(k):   # 벼락 거인
    core(k, 'ffe27a', 'ffd23c'); B0, B1 = hx('ffb41e', .8), hx('ffee9c', .8); rnd = random.Random(9)
    def cl(X):
        for i in range(60): a = rnd.uniform(-math.pi, math.pi); q = rnd.random(); r = rnd.uniform(.3, .62); X.ell((1.75 * math.sin(a) * (1 + q * .3), .1 + 1.4 * math.cos(a), 8.1 + q * .3 + .4 * math.cos(a)), (r, r * .9, r * .75), .12)
        X.ell((0, -1.3, 8.95), (.95, 1.35, 1.1), .1, None, True)
    k.sdf((-3.6, -2.8, 6.4), (3.6, 2.9, 10), .05, cl, lambda P, N, cav: mix(mix(np.repeat(lin('2a3040')[None], len(P), 0), lin('8a94a8'), sm(-.2, 1, N[:, 2]) * .6), lin('07090f'), np.clip(cav * 1.6, 0, .9)), 2600, 'torso')
    def zig(p, d, l, r, bone, seed): rs = random.Random(seed); d = unit(d); x = unit(np.cross(d, (0, 1, .1))); m = 5; Q = [nz(p) + d * l * i / m + x * (0 if i in (0, m) else (.2 if i % 2 else -.2) * l * .28 * rs.uniform(.7, 1.3)) for i in range(m + 1)]; [k.tube([Q[i], Q[i + 1]], [r * (1 - i / m), r * (1 - (i + 1) / m) + .008], B0, B1, bone, 5, 1) for i in range(m)]
    for i in range(7): q = (i - 3) / 3; zig((q * 1.3, 1.1, 7.9 - abs(q) * .5), (q * .9, .5, 1.1), 3.6 - abs(q) * 1.1, .17, 'torso', i)
    for i in range(12): a = 6.2832 * i / 12; zig(Hp((.62 * math.sin(a), .12 - .7 * math.cos(a), .82)), Hd((math.sin(a) * .7, -math.cos(a) * .6, 1)), 1.0 + .7 * (i * 5 % 4) / 3, .1, 'head', 20 + i)
    for s in LRs:
        for i in range(3): zig(A(s, -.6 + i * .4, .5, 0), Ad(s, -1 + i * .4, .7), 1.7 - i * .3, .11, BN(s, 'a'), 40 + i)
        zig(A(s, 2.6, .3, .1), Ad(s, -.5, 1), 1.2, .09, BN(s, 'e'), 50); zig(A(s, 3.3, .3, .1), Ad(s, -.4, 1), .9, .08, BN(s, 'e'), 51)
ck10 = cracks(10, 200, .06)
def p10(P, N, cav, c): g = sm(1.0, .3, ck10(P)) * np.clip(1.15 - nearhole(P, w=4.2) + T.noise(P, 1.3, 6) * .7, 0, 1); g = np.maximum(g, sm(1.0, .6, nearhole(P, w=.74))); return g4(c, g, hot(P, 'ff0a20', 'ff4a40'), 1)
def b10(k):   # 거인의 왕
    core(k, 'ff5058', 'ff0a20'); G0, G1 = hx('5c3c10'), hx('e8b850'); armor(k, '7a5218', 'e6b44e', None, ('pauld', 'brace', 'greave')); cape(k, hx('5a0a10'), hx('1c0306')); crown(k, '7a5218', 'f0c25a', hx('ff2038', 1), .74, 12, (.75, 1.75), .94, .2)
    horns(k, [(.72, .0, .45), (1.5, .15, .55), (2.4, .1, .3), (3.1, -.45, .45), (3.3, -1.1, 1.15), (3.05, -1.4, 2.1)], .4, hx('0c080a'), hx('b01828', .5), 48); tusks(k, .38, .8, .1); fur(k, 5, 300, 8.45, '2a0a0c', '060102', (.5, .8), 1.45, 1.2, .5, .11)
    for s in LRs:
        for i in range(3): k.spike(A(s, -1.05 + i * .42, .55 + i * .28, 0), Ad(s, -1.1 + i * .5, .6 + i * .25), 1.5 - i * .25, .25, G0, G1, BN(s, 'a'))
        k.ball(A(s, -.1, .55, -.95), (.2, .13, .2), hx('ff2038', 1), BN(s, 'a'), 10)
        for r in range(4): z = 7.75 - r * .42; k.tube([(s * 1.62 * math.sin(a), -.22 - 1.3 * math.cos(a), z - .3 * math.cos(a) ** 2 + .1) for a in np.linspace(.42 - .02 * r, 1.75, 7)], [.05, .12, .13, .1], G1, G0, 'torso', 7, 10)
    k.sdf((-1.2, -2.1, 6.0), (1.2, -.8, 8.0), .035, lambda F: F.path([(.62 * math.sin(a), -1.5 + .1 * abs(math.sin(a)), 7.0 + .7 * math.cos(a)) for a in np.linspace(0, 6.2832, 29)], [.12] * 29, .02), metal('7a5218', 'e6b44e'), 420, 'torso')
    k.sdf((-2.2, -2, 4.4), (2.2, 2, 5.8), .045, lambda F: (F.path([(1.36 * math.sin(a), .02 + 1.12 * math.cos(a), 5.1) for a in np.linspace(0, 6.2832, 33)], [.2] * 33, .02), F.ell((0, -1.2, 5.05), (.42, .22, .42), .05)), metal('7a5218', 'e6b44e'), 700, 'torso'); k.ball((0, -1.4, 5.05), (.2, .12, .22), hx('ff2038', 1), 'torso', 10)
    spine(k, hx('0c080a'), hx('b01828', .5), 1.4, .28)

B = {
 1: dict(fn=b1, skin='8e3426', mu=1.22, limb=1.12, hair='mane', hc='1c0c0a', op=.3, head=.98, carve=c1, paint=p1, tris=8000),
 2: dict(fn=b2, skin='7c7264', mu=1.25, limb=1.28, hair='bald', op=.27, head=.98, carve=lambda F: groove(F, ck2, .055), paint=lambda P, N, cav, c: mix(c, lin('17120f'), sm(1.1, .2, ck2(P)) * .9), tris=12000),
 3: dict(fn=b3, skin='5e2830', mu=1.28, limb=1.16, hair='bald', op=.31, head=.98, arm=1.08, tris=8000, cloth='2a1a16'),
 4: dict(fn=b4, skin='2a2120', mu=1.24, limb=1.2, hair='bald', op=.32, head=.96, carve=lambda F: (groove(F, ck4, .07), hole(F)), paint=p4, hpaint=ph4, tris=15000, cloth='20120e'),
 5: dict(fn=b5, skin='39453a', mu=.72, limb=.84, belly=-1, hair='bald', op=.33, head=1.0, arm=1.08, carve=c5, paint=p5, hpaint=skull_paint(), hcarve=lambda G: (G.ell((0, -1.05, -.12), (.15, .22, .17), .05, None, True), [G.ell((s * .34, -.95, .07), (.27, .3, .22), .05, None, True) for s in LRs]), tris=9000, cloth='1c2420'),
 6: dict(fn=b6, skin='5a4a42', mu=1.2, limb=1.2, hair='bald', op=.28, head=.94, tris=6500, cloth='1d1512'),
 7: dict(fn=b7, skin='7fa6c4', mu=.8, limb=.86, hair='strands', hc='e6f0f8', nst=130, hl=1.7, op=.27, head=.92, arm=1.06, tris=7500, cloth=None),
 8: dict(fn=b8, skin='54406a', mu=1.24, limb=1.12, hair='bald', op=.32, head=.96, tris=8000, cloth='2c2030'),
 9: dict(fn=b9, skin='2c3654', mu=1.22, limb=1.14, hair='bald', op=.29, head=.94, carve=lambda F: (bolts(F), hole(F)), paint=p9, tris=21000, cloth='1a1e2c'),
 10: dict(fn=b10, skin='38262f', mu=1.32, limb=1.24, hair='bald', op=.32, head=.94, arm=1.08, carve=lambda F: (groove(F, ck10, .05), hole(F)), paint=p10, tris=11000, cloth='2a0a0e'),
}
T.HEADS = []; BASE = list(T.BONES) + [('bL', (0, 0, 0)), ('fL', (0, 0, 0)), ('bR', (0, 0, 0)), ('fR', (0, 0, 0))]
for no in ONLY:
    o = B[no]; T.BELLY = 0; T.ARM = o.get('arm', 1); T.OUTB = T.OUTB.__class__(); T.META = dict(bones=[], parts={}); T.BONES = list(BASE) if no == 8 else list(BASE[:-4]); T.IX = {n: i for i, (n, _) in enumerate(T.BONES)}
    T.POSE['boss'] = dict(T.POSE['fat'], chest=(0, -.3, 7.0), neck=(0, -.95, 8.3), head=(0, -1.45, 8.85), nod=7); K = dict(rib=0, belly=0, eye='ff3a18', arm=1, seed=no + 20); K.update({a: b for a, b in o.items() if a not in ('fn', 'tris', 'cloth')}); T.KIND['boss'] = K; HS = K['head'] * 1.06
    T.setup(); T.CL.clear(); T.build('boss', (0, 0, 0)); bpy.context.view_layer.update(); F = T.BODY; n_ = len(T.BONES); L = []; ob = T.ob
    HW = lambda p: np.eye(n_)[np.full(len(p), T.IX['head'])]
    for key, cnt in (('boss_head', 5200), ('boss_gum', 900), ('boss_hair', 2600)):
        for q in ob(key): p, n, c, t = T.low(q, cnt); L.append((p, n, c, HW(p), t))
    for q in ob('tooth'): p, n, c, t = T.low(q, 40); L.append((p, n, c, HW(p), t))
    HEADLOW = []
    if no == 5:
        for key, cnt in (('boss_head', 1100), ('boss_gum', 200)): p, n, c, t = T.low(ob(key)[0], cnt); HEADLOW.append((p, n, c, None, t))
        for q in ob('tooth')[::2]: p, n, c, t = T.low(q, 10); HEADLOW.append((p, n, c, None, t))
    p, n, c, t = T.low(ob('boss_body')[0], o['tris']); w = T.weights(p, F); p, n = T.lower(p, n, w); L.append((p, n, c, w, t)); CLAWS = []
    CC = {4: ('2a1a14', 'ff8020'), 7: ('6aa8d0', 'e4f8ff'), 9: ('3a3420', 'fff0a0'), 10: ('0a0608', '7a1420')}.get(no)
    for q in ob('claw'):
        p, n, c, t = T.low(q, 26); q2 = nz(q.data.vertices[0].co) if False else p.mean(0)
        if no in (3, 5, 7, 8, 10): P0 = p[np.argmax([np.linalg.norm(v - p.mean(0)) for v in p])]; ax = unit(P0 - p.mean(0)); u = (p - P0) @ ax; u -= u.min(); p = p + np.outer(u, ax) * .75   # 손발톱을 길게
        if CC: k0, k1 = lin(CC[0]), lin(CC[1]); u = np.clip((c[:, 0].max() - c[:, 0]) / max(np.ptp(c[:, 0]), 1e-6), 0, 1); c = c.copy(); c[:, :3] = k0 + (k1 - k0) * u[:, None]
        elif no in (3, 5, 8): c = c.copy(); c[:, :3] = c[:, :3] * .3 + lin('b8a888') * .7
        w = T.weights(np.repeat(p.mean(0)[None], len(p), 0), F); CLAWS.append((p, n, c, t, 1)); a, b = T.lower(p, n, w); L.append((a, b, c, w, t))
    if o.get('cloth', '') is not None:
        for key, cnt in (('cloth', 900), ('rope', 600)):
            if no == 10 and key == 'rope': continue
            for q in ob(key):
                p, n, c, t = T.low(q, cnt); c = c.copy(); p = p.copy(); g = .9 + .22 * K['limb'] / 1.1; p[:, 0] *= g; bk = p[:, 1] > 0; p[:, 1] *= np.where(bk, 1.38 * g if K['limb'] > 1 else 1.3, g)
                if o.get('cloth') and key == 'cloth': c[:, :3] *= lin(o['cloth']) / lin('5a3d28')
                L.append((p, n, c, T.clothw(p, key), t))
    k = Kit(); o['fn'](k)
    if no == 8:
        me = ob('boss_body')[0]; HP_, _, HC_, _ = T.raw(me); kd = T.KDTree(len(HP_)); [kd.insert(v, i) for i, v in enumerate(HP_)]; kd.balance(); second_arms(k, lambda P, N, cav: np.array([HC_[kd.find(v)[1]] for v in P]))
    for p, n, c, w, t in k.L: c = c if c.shape[1] == 4 else np.concatenate([c, np.ones((len(c), 1))], 1); p, n = T.lower(p, n, w); L.append((p, n, c, w, t))
    T.put('body', *T.pack(L), 4)
    for nme, pt in T.BONES:
        s = 1 if nme.endswith('R') else -1
        if nme[0] == 'e': pt = T.unpt(nz((s * SX, SY, SZ)) + (nz(T.POSE['boss']['el'][0 if s < 0 else 1]) - nz((s * SX, SY, SZ))) * T.ARM, s)
        T.META['bones'].append([nme, [-float(pt[0]), float(pt[2]), float(pt[1])]])
    E_ = [q for q in bpy.data.objects if q.type == 'MESH' and any('eye' in (m.name if m else '') for m in q.data.materials)]; T.META['eyes'] = [[-float(q.matrix_world.translation.x), float(q.matrix_world.translation.z), float(q.matrix_world.translation.y)] for q in E_]
    j = json.dumps(T.META, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(os.path.join(DIR, 'boss%d.bin' % no), 'wb').write(struct.pack('<I', len(j)) + j + T.OUTB); print('BOSS', no, (len(j) + len(T.OUTB)) // 1024, 'KB', flush=True)
print('@@JSON@@' + json.dumps(dict(ok=True)))
