# 거인의 습격: 무기에 붙는 살아 있는 덩어리(용 머리와 몸, 수호 거인)를 빚는 블렌더 스크립트. 나머지 무기는 giant/wkit.js 가 조립한다
# python run_in_blender.py --empty tools/giant/build_weapon.py -- giant/models/weapon.bin
# 앞 -Y, 위 +Z 로 빚고 게임 좌표(앞 -z, 위 +y)로 저장. 색 값 하나 c: 0 은 구석, .55 는 보통, 1 은 튀어나와 닳은 곳
import bpy, bmesh, sys, os, math, json, struct, numpy as np
from mathutils import Vector as V, noise as mnoise
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_titan as T
nz, sm, Field = T.nz, T.sm, T.Field
OUT = sys.argv[sys.argv.index('--') + 1]
BIN, META, PARTS = bytearray(), {}, {}
def shade(P, N, cav): c = np.clip(.62 - cav * .95, .02, 1); return np.repeat(c[:, None], 3, 1)
def add(name, P, N, C, F): PARTS.setdefault(name, []).append((nz(P), nz(N), nz(C), np.array(F, int)))
def sdf(name, lo, hi, h, fn, tris):
    F = Field(lo, hi, h); fn(F); o = F.mesh('k', shade, T.SK); p, n, c, t = T.low(o, tris); bpy.data.objects.remove(o); add(name, p, n, c[:, 0], t)
def tube(name, pts, rad, n=8, m=14, flat=1., ring=0):
    pts = [V(p) for p in pts]; S = []
    for i in range(m + 1):
        u = i / m * (len(pts) - 1); j = min(int(u), len(pts) - 2); f = u - j; a, b, c, d = pts[max(j - 1, 0)], pts[j], pts[j + 1], pts[min(j + 2, len(pts) - 1)]; S.append(.5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3))
    up = V((.3, .2, 1)).normalized(); P, N, C = [], [], []
    for i, p in enumerate(S):
        z = (S[min(i + 1, m)] - S[max(i - 1, 0)]).normalized(); x = up.cross(z).normalized(); y = z.cross(x); up = y; t = i / m; r = np.interp(t, np.linspace(0, 1, len(rad)), rad) * (1 + ring * (i % 2))
        for j in range(n): a = 6.2832 * j / n; q = x * math.cos(a) + y * math.sin(a) * flat; P.append(p + q * r); N.append(q.normalized()); C.append(.3 + .55 * t if not ring else .35 + .4 * (i % 2) + .2 * t)
    F = [t for i in range(m) for j in range(n) for t in ((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n), (i * n + j, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))] + [(m * n, m * n + j, m * n + j + 1) for j in range(1, n - 1)]
    add(name, P, N, C, F)
def spike(name, p, d, l, r, bend=(0, 0, 0), n=6, m=4): p, d = nz(p), nz(d) / np.linalg.norm(d); tube(name, [p - d * r * .5, p + d * l * .5 + nz(bend) * .3, p + d * l + nz(bend)], [r, r * .62, .006], n, m)
def ball(name, c, r, n=10):
    m = n // 2 + 1; r = nz(r) * nz((1, 1, 1)); Q = nz([(math.sin(math.pi * i / m) * math.cos(6.2832 * j / n), math.sin(math.pi * i / m) * math.sin(6.2832 * j / n), math.cos(math.pi * i / m)) for i in range(m + 1) for j in range(n)]); F = [t for i in range(m) for j in range(n) for t in ((i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n), (i * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n))]; add(name, Q * r + nz(c), Q, np.full(len(Q), .6), F)
def fin(name, pts, th=.018):   # 두께 있는 얇은 막(앞뒤 두 장). pts 는 뿌리 줄과 끝 줄
    A, B = [nz(q) for q in pts]; n = len(A); P = np.concatenate([A, B]); d = np.cross(A[-1] - A[0], B[n // 2] - A[n // 2]); d /= np.linalg.norm(d)
    F = [t for i in range(n - 1) for t in ((i, i + 1, n + i + 1), (i, n + i + 1, n + i))]
    for s in (1, -1): f = np.array(F) if s > 0 else np.array(F)[:, ::-1]; a, b, c = P[f[0]]; m = np.cross(b - a, c - a); sg = np.sign(m @ (d * s)) or 1; f = f if sg > 0 else f[:, ::-1]; add(name, P + d * s * th, np.repeat((d * s)[None], len(P), 0), [.35] * n + [.8 if i % 2 else .5 for i in range(n)], f)
LR = (-1, 1)
def rbox(F, c, r, k, R=None, rd=.05, cut=False):   # 모서리가 둥근 상자
    c, r = nz(c), nz(r); M = np.eye(3) if R is None else np.array(R); e = np.abs(M) @ r + rd
    def d(x, y, z):
        x, y, z = x - c[0], y - c[1], z - c[2]; q = [np.abs(M[0, i] * x + M[1, i] * y + M[2, i] * z) - r[i] + rd for i in range(3)]; return np.sqrt(sum(np.maximum(a, 0) ** 2 for a in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - rd
    F.op(d, c - e, c + e, k, cut)
def rough(F, amp, f, seed):   # 겉을 울퉁불퉁하게
    g = np.meshgrid(*[F.lo[i] + F.h * np.arange(F.n[i]) for i in range(3)], indexing='ij'); m = np.abs(F.f) < .25; P = np.stack([a[m] for a in g], 1); F.f[m] += (T.noise(P, f, seed) * amp + T.noise(P, f * 2.7, seed + 1) * amp * .5).astype(np.float32)

# ───────── 용 머리 ───────── 뒤통수 가운데가 (0,0,0)
def head(F):
    F.ell((0, .02, .1), (.32, .44, .29), .1); F.cone((0, .1, .02), (0, .62, -.06), .31, .30, .12)
    F.ell((0, -.55, .07), (.25, .62, .155), .12); F.ell((0, -1.02, .1), (.19, .2, .13), .1); F.cone((0, -.3, .24), (0, -1.0, .2), .07, .05, .1)
    for s in LR:
        F.cone((s * .13, -.52, .25), (s * .33, -.02, .37), .075, .06, .06); F.ell((s * .27, .1, -.1), (.13, .28, .2), .1); F.cone((s * .22, -.2, .0), (s * .17, -.95, -.0), .07, .06, .07)
        F.ell((s * .1, -1.14, .19), (.07, .09, .06), .05); F.ell((s * .115, -1.22, .17), (.032, .05, .03), .03, None, True); F.ell((s * .29, -.27, .19), (.1, .13, .075), .04, None, True)
    for i in range(5): y = -.42 - i * .12; F.cone((-.12, y, .245 - i * .008), (.12, y, .245 - i * .008), .026, .026, .03)
    F.ell((0, -.62, -.16), (.17, .55, .1), .05, None, True)                       # 입천장
    F.path([(0, .2, -.22), (0, -.3, -.42), (0, -.78, -.66)], [.19, .16, .1], .08); F.ell((0, -.36, -.45), (.2, .5, .1), .1, np.array(V((0, 1, .5)).to_track_quat('Y', 'Z').to_matrix())); F.ell((0, -.8, -.7), (.14, .14, .1), .08)
    F.ell((0, -.42, -.36), (.13, .42, .09), .04, np.array(V((0, 1, .5)).to_track_quat('Y', 'Z').to_matrix()), True)
def dragon_head():
    sdf('dhbody', (-.7, -1.4, -1.0), (.7, .85, .7), .02, head, 2300)
    J = lambda s, t: nz((s * (.155 - .05 * t), -.18 - .62 * t, -.31 - .3 * t))
    for s in LR:
        for i in range(6): t = i / 5; L = (.24 if i == 5 else .2 if i == 0 else .11 + .03 * (i % 2)); spike('dhbone', (s * (.2 - .045 * t), -.42 - .68 * t, -.02), (s * .1, -.05, -1), L, .036 if L < .19 else .05, (0, .03, 0), 5, 2)
        for i in range(5): t = i / 4; spike('dhbone', J(s, t), (s * .08, -.2, 1), .2 if i == 4 else .11, .04 if i == 4 else .032, (0, .02, 0), 5, 2)
        tube('dhbone', [(s * .2, .18, .32), (s * .36, .52, .55), (s * .44, .98, .62), (s * .36, 1.42, .9), (s * .3, 1.6, 1.12)], [.105, .1, .075, .045, .005], 8, 18, ring=.14)
        tube('dhbone', [(s * .34, .2, .0), (s * .56, .45, .02), (s * .66, .8, .16)], [.06, .045, .005], 6, 8, ring=.1); tube('dhbone', [(s * .3, .2, -.2), (s * .46, .42, -.3), (s * .54, .7, -.3)], [.05, .036, .005], 6, 7, ring=.1)
        n = 7; R0 = [(s * .32, .16 + .05 * i, .16 - i * .085) for i in range(n)]; R1 = [(s * (.62 + .18 * math.sin(3.14 * i / 6)) * (1 if i % 2 == 0 else .8), .52 + (.24 if i % 2 == 0 else .06) + .05 * i, .5 - i * .2) for i in range(n)]; fin('dhtrim', (R0, R1), .012)
        tube('dhtrim', [(s * .15, -1.15, .08), (s * .42, -1.2, -.08), (s * .62, -.85, -.3), (s * .8, -.6, -.12), (s * 1.0, -.35, -.2)], [.034, .028, .022, .015, .004], 5, 14)
        spike('dhtrim', (s * .09, -.86, -.74), (s * .3, -.2, -1), .22, .035, (0, .08, 0), 5, 3); ball('dheye', (s * .275, -.275, .185), (.062, .085, .062), 10)
    for i in range(6): t = i / 5; spike('dhtrim', (0, -.28 + .17 * i, .3 + .1 * math.sin(2.2 * t) - .05 * t), (0, .75, 1), .16 + .2 * math.sin(3.14 * (t * .8 + .1)), .055, (0, .1, 0), 5, 3)
    spike('dhtrim', (0, -.84, -.74), (0, -.25, -1), .27, .04, (0, .1, 0), 5, 3)
    tube('dhmouth', [(0, .15, -.24), (0, -.35, -.3), (0, -.7, -.46), (0, -.95, -.42)], [.11, .1, .075, .01], 7, 9, .45)
# ───────── 용 몸(목, 앞발, 꼬리) ─────────
NECK = [(0, .55, .1), (0, .86, .62), (0, .72, 1.2), (0, .3, 1.62), (0, -.12, 1.9)]; NR = [.5, .43, .36, .31, .29]
def cr(P, m):
    P = [V(p) for p in P]; o = []
    for i in range(m + 1): u = i / m * (len(P) - 1); j = min(int(u), len(P) - 2); f = u - j; a, b, c, d = P[max(j - 1, 0)], P[j], P[j + 1], P[min(j + 2, len(P) - 1)]; o.append(nz(.5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)))
    return o
NP = cr(NECK, 20); NRr = np.interp(np.linspace(0, 1, 21), np.linspace(0, 1, 5), NR)
def fr(i): t = NP[min(i + 1, 20)] - NP[max(i - 1, 0)]; t /= np.linalg.norm(t); f = np.cross((1, 0, 0), t); f = f if f[1] < 0 or f[2] < -.5 else -f; return t, f
TAIL = [(.5 * 0 + 1.02 * math.cos(a), 1.02 * math.sin(a), .17 - .02 * i) for i, a in enumerate(np.linspace(1.9, 5.9, 9))]; TAIL = [(0, .75, .32)] + TAIL
def body(F):
    F.path(NP, NRr, .1); F.ell((0, .42, .3), (.62, .66, .42), .15)
    for s in LR: F.path([(s * .42, .3, .52), (s * .86, .42, .5), (s * .82, -.28, .2)], [.24, .17, .12], .1); F.ell((s * .8, -.42, .12), (.15, .2, .1), .08); [F.path([(s * .8 + x, -.45, .13), (s * .8 + x * 2.1, -.68, .13), (s * .8 + x * 2.3, -.84, .05)], [.06, .055, .045], .04) for x in (-.09, 0, .09)]
    tp = cr(TAIL, 40); F.path(tp, np.linspace(.3, .05, 41), .08)
def dragon_body():
    sdf('drbody', (-1.5, -1.5, -.12), (1.5, 1.6, 2.4), .032, body, 2600)
    for i in range(1, 20):   # 배 비늘판
        t, f = fr(i); r = NRr[i]; w = r * .62; c = NP[i] + f * r * .8; x = nz((1, 0, 0)); Q = [c + x * w * u + f * (r * .27 * (1 - (abs(u) ** 2) * 1.35)) + t * v for v in (-.045, .062) for u in np.linspace(-1, 1, 7)]; Q = nz(Q); Q[7:] += f * .035; n = 7
        L = [c + x * w * u + t * .062 - f * .05 for u in np.linspace(-1, 1, 7)]; Fc = [q for k in range(6) for q in ((k, k + 1, 8 + k), (k, 8 + k, 7 + k))]; fl = np.cross(Q[1] - Q[0], Q[8] - Q[0]) @ f; Fc = Fc if fl > 0 else [q[::-1] for q in Fc]
        nn = nz([f * .85 + x * u * .55 for _ in (0, 1) for u in np.linspace(-1, 1, 7)]); add('drtrim', Q, nn / np.linalg.norm(nn, axis=1)[:, None], [.22] * 7 + [.72] * 7, Fc)
        R = nz(list(Q[7:]) + L); Fr = [q for k in range(6) for q in ((k, k + 1, 8 + k), (k, 8 + k, 7 + k))]; fl = np.cross(R[1] - R[0], R[8] - R[0]) @ t; Fr = Fr if fl > 0 else [q[::-1] for q in Fr]; add('drtrim', R, np.repeat(t[None], 14, 0), [.7] * 7 + [.2] * 7, Fr)
    for i in range(1, 20, 2): t, f = fr(i); r = NRr[i]; spike('drtrim', NP[i] - f * r * .93, -f + t * .55, .3 * (1 - abs(i - 10) * .03), .075, t * .08, 5, 3)
    tp = cr(TAIL, 40)
    for i in range(6, 40, 3): spike('drtrim', tp[i] + nz((0, 0, np.linspace(.3, .05, 41)[i] * .9)), (tp[i][0] * .4, tp[i][1] * .4, 1), .2 * (1 - i / 60), .05, (0, 0, 0), 5, 2)
    for s in LR:
        for x in (-.09, 0, .09): spike('drbone', (s * .8 + x * 2.3, -.86, .06), (x, -1, -.35), .17, .042, (0, 0, -.05), 5, 3)
        spike('drbone', (s * .92, .5, .56), (s * .5, 1, .3), .3, .06, (0, .03, .1), 5, 3)
# ───────── 수호 거인(돌 파수꾼) ─────────
def rot(ax, a): return np.array(__import__('mathutils').Matrix.Rotation(a, 3, ax))
def golem(F):
    k = .025; B = lambda c, r, R=None, rd=.05: rbox(F, c, r, k, R, rd)
    B((0, .02, .32), (.5, .34, .22)); B((0, 0, .72), (.42, .32, .2)); B((0, -.02, 1.32), (.82, .5, .42), None, .1); B((0, -.1, 1.72), (.95, .44, .2), None, .09); B((0, .32, 1.5), (.6, .3, .42), None, .1)
    for s in LR: B((s * .4, -.46, 1.42), (.34, .12, .27), rot('Z', s * .16), .07); B((s * .62, -.02, .22), (.3, .42, .2), rot('Z', s * .2), .06); B((s * 1.14, 0, 1.78), (.36, .42, .3), rot('Y', s * .28), .1); B((s * 1.2, 0, 2.06), (.26, .32, .09), rot('Y', s * .28), .05); B((s * .2, -.36, .98 - .02), (.17, .1, .1), None, .04); B((s * .18, -.34, .72), (.15, .08, .1), None, .04)
    B((0, -.4, 2.3), (.37, .36, .36), None, .09); B((0, -.6, 2.57), (.45, .32, .1), rot('X', .14), .05); B((0, -.68, 2.02), (.31, .24, .13), None, .05); B((0, -.76, 2.31), (.08, .08, .15), None, .03); B((0, -.3, 2.74), (.12, .4, .12), rot('X', -.1), .04)
    for s in LR: F.ell((s * .2, -.79, 2.36), (.125, .1, .07), .02, None, True); B((s * .44, -.34, 2.32), (.09, .2, .24), None, .04)
    F.cone((-.2, -.92, 2.07), (.2, -.92, 2.07), .026, .026, .02, True)
    # 왼팔은 받침을 짚고 오른팔은 바위를 듦(게임에서는 좌우가 뒤집힘)
    B((1.32, -.02, 1.32), (.2, .22, .3), rot('Y', -.12), .07); B((1.42, -.3, .72), (.3, .3, .38), rot('X', -.35), .09); B((1.42, -.42, .56), (.34, .34, .07), rot('X', -.35), .03); B((1.4, -.55, .22), (.27, .3, .2), None, .08)
    for i in range(4): B((1.22 + i * .125, -.84, .16), (.055, .08, .14), None, .04)
    B((-1.42, .04, 2.2), (.2, .22, .34), rot('Y', -.3), .07); B((-1.42, -.02, 2.84), (.28, .3, .4), rot('Y', .16), .09); B((-1.45, -.02, 2.66), (.32, .34, .06), rot('Y', .16), .03); B((-1.3, -.05, 3.34), (.3, .3, .14), None, .07)
    for x, y in ((-1.62, -.2), (-1.62, .14), (-1.0, -.2), (-1.0, .14), (-1.3, -.38), (-1.3, .3)): B((x, y, 3.52), (.075, .075, .17), None, .04)
    rough(F, .02, 5.5, 3)
    for a, b in (((-.75, -.6, 1.75), (-.4, -.62, 1.15)), ((.8, -.5, 1.9), (.55, -.62, 1.35)), ((-.2, -.4, .6), (.25, -.42, .35)), ((1.55, -.62, 1.0), (1.3, -.62, .6)), ((-1.6, -.32, 3.1), (-1.35, -.34, 2.6)), ((.2, -.8, 2.65), (.38, -.72, 2.15))):
        p = cr([a, (nz(a) + nz(b)) / 2 + nz((.09, 0, .04)), b], 6); F.path(p, [.004, .02, .026, .03, .024, .018, .004], .012, True)
def guardian():
    sdf('gobody', (-2.0, -1.1, -.05), (1.95, .85, 3.85), .03, golem, 4200)
    def boulder(F): F.ell((-1.3, -.03, 4.0), (.56, .52, .5), .1); F.ell((-1.5, .1, 4.2), (.35, .35, .3), .1); F.ell((-1.05, -.15, 3.9), (.36, .36, .34), .1); rough(F, .055, 4.2, 9)
    sdf('gorock', (-2.1, -.8, 3.3), (-.5, .8, 4.75), .035, boulder, 520)
    def moss(F): [F.ell(c, r, .06) for c, r in (((.95, .1, 1.98), (.42, .34, .1)), ((1.15, -.1, 2.12), (.3, .3, .08)), ((-.5, .2, 1.92), (.42, .28, .09)), ((.15, -.1, 2.78), (.2, .34, .07)), ((.6, -.1, .43), (.28, .32, .06)), ((1.45, -.35, 1.08), (.2, .2, .06)))]; rough(F, .03, 9, 5)
    sdf('gomoss', (-1.2, -.7, .3), (1.8, .8, 2.8), .035, moss, 520)
    for s in LR: ball('gorune', (s * .2, -.755, 2.36), (.1, .06, .052), 8)
    def core(F):
        F.ell((0, -.6, 1.42), (.13, .09, .17), .02)
        for s in LR: F.path([(s * .13, -.6, 1.62), (s * .24, -.59, 1.5), (s * .24, -.59, 1.32), (s * .13, -.6, 1.2)], [.024] * 4, .01); F.path([(s * .62, -.6, 1.62), (s * .54, -.6, 1.42), (s * .62, -.6, 1.26)], [.02] * 3, .01)
        F.path([(1.3, -.61, .95), (1.42, -.64, .84), (1.54, -.61, .95)], [.022] * 3, .01); F.path([(-1.55, -.33, 2.95), (-1.43, -.34, 2.83), (-1.31, -.33, 2.95)], [.022] * 3, .01)
    sdf('gorune', (-1.8, -.85, .6), (1.8, -.2, 3.2), .02, core, 620)
def save():
    for name, L in PARTS.items():
        P, N, C, F, o = [], [], [], [], 0
        for p, n, c, f in L: P.append(p); N.append(n); C.append(np.ravel(c)); F.append(f + o); o += len(p)
        P, N, C, F = [np.concatenate(q) for q in (P, N, C, F)]; G = lambda v: np.stack([-v[:, 0], v[:, 2], v[:, 1]], 1); P, N = G(P), G(N); s = float(np.abs(P).max()) * 1.001
        n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); fl = (n * (N[F[:, 0]] + N[F[:, 1]] + N[F[:, 2]])).sum(1) < 0; F[fl] = F[fl][:, ::-1]; at = dict(s=s)
        for key, a in (('p', np.rint(P / s * 32767).astype('<i2')), ('n', np.rint(np.clip(N, -1, 1) * 127).astype('i1')), ('c', np.rint(np.clip(C, 0, 1) * 255).astype('u1')), ('i', F.astype('<u2'))):
            while len(BIN) % 4: BIN.append(0)
            at[key] = [len(BIN), a.size]; BIN.extend(a.tobytes())
        META[name] = at; print('PART', name, len(P), len(F))
    j = json.dumps(META, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(OUT, 'wb').write(struct.pack('<I', len(j)) + j + BIN); print('WEAPON', len(j) + 4 + len(BIN))
T.setup(); dragon_head(); dragon_body(); guardian(); save()
