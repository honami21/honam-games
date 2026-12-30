# 거인의 습격: 거인 몸을 만드는 블렌더 스크립트(블렌더 5.2 이상). 거리 함수(SDF)로 근육을 녹여 붙여 한 덩어리 몸을 만든다. 앞 -Y, 위 +Z, 키 약 10
# python run_in_blender.py --empty tools/giant/build_titan.py -- giant/models/titan.bin
import bpy, sys, math, random, numpy as np, openvdb
from mathutils import Vector as V, Matrix
A = sys.argv[sys.argv.index('--') + 1:]
OUT = A[0]; RES = 1; PART = 'torso'
def nz(v): return np.array(v, float)
class Field:
    def __init__(s, lo, hi, h):
        s.lo, s.h = nz(lo), h; s.n = np.ceil((nz(hi) - s.lo) / h).astype(int) + 1; s.f = np.full(s.n, 9., np.float32); s.sub = None
    def box(s, lo, hi):
        a = np.clip(np.floor((lo - s.lo) / s.h).astype(int), 0, s.n); b = np.clip(np.ceil((hi - s.lo) / s.h).astype(int) + 1, 0, s.n); sl = tuple(slice(x, y) for x, y in zip(a, b))
        g = np.meshgrid(*[s.lo[i] + s.h * np.arange(a[i], b[i]) for i in range(3)], indexing='ij', sparse=True); return sl, g
    def op(s, d, lo, hi, k, cut=False):
        if s.sub is not None:
            q = s.sub.setdefault(PART, Field(s.lo, s.lo, s.h)); 
            if q.f.shape != s.f.shape: q.n = s.n; q.f = np.full(s.n, 9., np.float32)
            q.op(d, lo, hi, k, cut)
        m = k + s.h * 3; sl, g = s.box(nz(lo) - m, nz(hi) + m)
        if 0 in s.f[sl].shape: return
        x = d(*g).astype(np.float32); f = s.f[sl]
        if cut: x = -x; q = np.maximum(k - np.abs(f - x), 0) / k; s.f[sl] = np.maximum(f, x) + q * q * k * .25
        else: q = np.maximum(k - np.abs(f - x), 0) / k; s.f[sl] = np.minimum(f, x) - q * q * k * .25
    def ell(s, c, r, k=.2, R=None, cut=False):
        c, r = nz(c), nz(r); M = np.eye(3) if R is None else np.array(R); e = np.sqrt(((M * r) ** 2).sum(1))
        def d(x, y, z):
            x, y, z = x - c[0], y - c[1], z - c[2]; q = [M[0, i] * x + M[1, i] * y + M[2, i] * z for i in range(3)]
            a = np.sqrt(sum((q[i] / r[i]) ** 2 for i in range(3))); b = np.sqrt(sum((q[i] / r[i] ** 2) ** 2 for i in range(3))); return a * (a - 1) / np.maximum(b, 1e-6)
        s.op(d, c - e, c + e, k, cut)
    def cone(s, a, b, r1, r2, k=.2, cut=False):
        a, b = nz(a), nz(b); u = b - a; L = max(u @ u, 1e-9); R = max(r1, r2)
        def d(x, y, z):
            x, y, z = x - a[0], y - a[1], z - a[2]; t = np.clip((x * u[0] + y * u[1] + z * u[2]) / L, 0, 1); return np.sqrt((x - t * u[0]) ** 2 + (y - t * u[1]) ** 2 + (z - t * u[2]) ** 2) - (r1 + (r2 - r1) * t)
        s.op(d, np.minimum(a, b) - R, np.maximum(a, b) + R, k, cut)
    def path(s, P, r, k=.08, cut=False):
        for i in range(len(P) - 1): s.cone(P[i], P[i + 1], r[i], r[i + 1], k, cut)
    def mesh(s, name, col, mat, smooth=0):
        g = openvdb.FloatGrid(1.); g.copyFromArray(np.clip(s.f, -1, 1)); g.transform = openvdb.createLinearTransform(s.h); g.gridClass = openvdb.GridClass.LEVEL_SET
        p, t, q = g.convertToPolygons(0., 0.); p = p + s.lo; me = bpy.data.meshes.new(name); me.from_pydata(p.tolist(), [], [list(f) for f in t] + [list(f) for f in q]); me.update()
        import bmesh; b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()
        o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.shade_smooth(); P = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3); N = np.empty(P.size); me.vertices.foreach_get('normal', N); N = N.reshape(-1, 3)
        # 오목한 곳은 어둡게: 법선 쪽으로 조금 나간 곳의 거리가 덜 늘면 오목하다
        def smp(Q): i = np.clip(np.rint((Q - s.lo) / s.h).astype(int), 0, s.n - 1); return s.f[i[:, 0], i[:, 1], i[:, 2]]
        cav = np.zeros(len(P))
        for d in (3, 6, 10): cav += np.clip(1 - smp(P + N * d * s.h) / (d * s.h), 0, 1) / 3
        C = np.ones((len(P), 4), np.float32); cc = col(P, N, cav); C[:, :cc.shape[1]] = cc; at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', C.ravel()); me.materials.append(mat); return o
def lin(h): c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]; return np.array([((v + .055) / 1.055) ** 2.4 if v > .04045 else v / 12.92 for v in c])
def vmat(n, rough=.55, emit=None):
    m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = rough
    if emit is not None: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = 3.2; b.inputs['Base Color'].default_value = (0, 0, 0, 1)
    else: a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; nt.links.new(a.outputs['Color'], b.inputs['Base Color'])
    return m
def noise(P, f, seed=0):
    r = np.random.RandomState(seed); o = np.zeros(len(P))
    for i in range(7): w = r.normal(size=3); w /= np.linalg.norm(w); o += np.sin(P @ w * f * (1 + i * .37) + r.rand() * 6.28)
    return o / 7
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * t[:, None]
def frame(a, b, front):   # 뼈를 따라가는 축: x 옆, y 앞(-면 앞), z 뼈 방향(위에서 아래)
    z = (V(b) - V(a)).normalized(); f = V(front); f = (f - z * f.dot(z)).normalized(); x = f.cross(z).normalized(); return np.array(Matrix((x, f, z)).transposed())
KIND = {
 'brute': dict(skin='756a62', mu=1.0, limb=1.0, belly=0, head=1.0, eye='ff3a18', hair='mane', seed=1, arm=1.0, rib=.5),
 'fat':   dict(skin='6f695c', mu=.9, limb=1.14, belly=1, head=1.06, eye='ffa020', hair='bald', seed=2, arm=.98, rib=0),
 'gaunt': dict(skin='666c66', mu=.62, limb=.74, belly=-1, head=1.02, eye='fff0c0', hair='strands', seed=3, arm=1.16, rib=1),
}
POSE = {
 'brute': dict(chest=(0, -.45, 7.15), neck=(0, -.95, 8.45), head=(0, -1.55, 9.05), sh=1.95, sz=7.95, el=[(-3.25, -.55, 6.15), (3.1, -1.2, 6.5)], wr=[(-3.3, -1.55, 4.35), (2.9, -3.0, 6.1)], kn=[(-1.25, -.75, 2.6), (1.1, -.1, 2.55)], an=[(-1.35, -.45, .5), (1.35, 1.0, .5)], nod=8),
 'fat':   dict(chest=(0, -.3, 7.0), neck=(0, -.8, 8.3), head=(0, -1.35, 8.85), sh=2.0, sz=7.8, el=[(-3.35, -.5, 6.2), (3.25, -.1, 6.05)], wr=[(-3.2, -2.3, 5.6), (3.5, -1.2, 4.4)], kn=[(-1.25, .1, 2.5), (1.25, -.75, 2.6)], an=[(-1.45, .95, .5), (1.4, -.55, .5)], nod=10),
 'gaunt': dict(chest=(0, -.95, 7.0), neck=(0, -1.75, 8.05), head=(0, -2.45, 8.4), sh=1.6, sz=7.6, el=[(-2.9, -1.9, 5.9), (2.9, -.3, 6.1)], wr=[(-2.7, -3.9, 5.9), (3.0, -1.35, 3.95)], kn=[(-.95, -1.35, 2.85), (.95, .1, 2.6)], an=[(-1.0, -.7, .5), (1.1, 1.6, .75)], nod=14),
}
def build(kind, where):
    global PART, BODY
    K, Q = KIND[kind], POSE[kind]; mu, lb = K['mu'], K['limb']; made = []; rnd = random.Random(K['seed']); skin = lin(K['skin']); h = .045 / RES
    F = Field((-7.2, -3.6, -.05), (7.2, 2.4, 10.2), h); F.sub = {}; BODY = F; PART = 'torso'; ch, nk, hd = nz(Q['chest']), nz(Q['neck']), nz(Q['head']); pv = nz((0, .05, 4.95)); b = K['belly']
    # 몸통
    F.ell(pv, (1.15 * (1 + .18 * max(b, 0)), .85, .75)); mid = (pv + ch) / 2 + nz((0, -.02, 0)); R = frame(ch, pv, (0, -1, 0)); w = {1: 1.62, 0: 1.12, -1: .78}[b]
    F.ell(mid, (w, {1: 1.35, 0: .82, -1: .55}[b], 1.35), .5, R)
    if b > 0: F.ell(pv + nz((0, -.72, .55)), (1.55, 1.15, 1.12), .5); F.ell(pv + nz((0, -.8, -.05)), (1.35, .85, .6), .3)
    F.ell(ch, (1.52 * (.88 + .12 * mu), 1.02 * (.8 + .2 * mu), 1.35), .4, R); F.cone(ch + nz((0, .1, .7)), nk, .85, .52, .5); F.cone(nk, hd + nz((0, .35, -.25)), .52 * (.7 + .3 * lb), .5, .3)
    for s in (-1, 1):
        if b <= 0: F.ell(ch + R @ nz((s * -.68, .66 * (.8 + .2 * mu), -.22)), (.8, .36 * mu, .56), .3, R)       # 가슴은 밋밋한 판
        F.cone(nk + nz((s * .3, .15, .1)), (s * Q['sh'], Q['chest'][1] + .15, Q['sz'] + .2), .42 * mu + .08, .5 * mu, .35)   # 목덜미
        F.cone(nk + nz((s * .12, -.35, -.25)), (s * Q['sh'] * .92, Q['chest'][1] - .5, Q['sz'] + .1), .09, .1, .22)                # 빗장뼈
        F.cone(hd + nz((s * .5, .35, -.25)), nk + nz((s * .12, -.38, -.25)), .13, .1, .12)                                        # 목 힘줄
        F.cone(ch + nz((s * 1.15, .45, .3)), pv + nz((s * .7, .4, .9)), .62 * mu, .3, .35)                                       # 등
        F.ell(pv + nz((s * .55, .55, -.25)), (.66, .55, .62), .25)
        if b <= 0:
            for r in range(4): F.ell(mid + R @ nz((s * .3, .68 if b == 0 else .44, -.62 + r * .43)), (.34 - .02 * r, .2, .235), .09, R)
            for r in range(4): F.cone(mid + R @ nz((s * .98 * (.6 if b < 0 else 1), .5 if b == 0 else .3, -.75 + r * .32)), mid + R @ nz((s * .66 * (.7 if b < 0 else 1), .68 if b == 0 else .44, -.5 + r * .32)), .1, .06, .1)
        if K['rib']:
            for r in range(5):   # 갈비 사이 골
                P = [ch + R @ nz((s * -(1.6 * math.sin(a)), 1.12 * math.cos(a), -.1 + r * .3 + .25 * math.cos(a) ** 2)) for a in np.linspace(.75, 1.9, 7)]; F.path(P, [.02, .06, .075, .08, .075, .06, .02], .12, True)
    for i in range(7): t = i / 6; F.ell(pv * (1 - t) + ch * t + nz((0, (.95 if b <= 0 else 1.05) + .12 * math.sin(t * 3), .2 + .4 * t)), (.13, .16, .17), .12)   # 등뼈
    # 팔
    PART = 'arm'
    for i, s in enumerate((-1, 1)):
        PART = 'arm'; S = nz((s * Q['sh'], ch[1] + .15, Q['sz'])); E = S + (nz(Q['el'][i]) - S) * K['arm']; W = E + (nz(Q['wr'][i]) - nz(Q['el'][i])) * K['arm']; fr = nz((0, -1, .3)); R1 = frame(S, E, fr); L1 = np.linalg.norm(E - S); R2 = frame(E, W, (s * .3, -1, .8)); L2 = np.linalg.norm(W - E); p1 = lambda x, y, t: S + R1 @ nz((x, y, t * L1)); p2 = lambda x, y, t: E + R2 @ nz((x, y, t * L2))
        F.cone(S, E, .5 * lb, .36 * lb, .3); F.ell(p1(0, 0, .04), (.76 * mu, .74 * mu, .76), .1, R1); F.ell(p1(0, .3 * lb, .56), (.38 * mu, .36 * mu, .62), .07, R1); F.ell(p1(.05, -.3 * lb, .5), (.42 * mu, .34 * mu, .72), .07, R1); F.ell(p1(0, -.18, 1), (.24, .24, .26), .12, R1)
        F.cone(E, W, .38 * lb, .25 * lb, .2); F.ell(p2(.19, .06, .3), (.31 * mu, .38 * mu, .7), .06, R2); F.ell(p2(-.19, -.05, .28), (.29 * mu, .34 * mu, .62), .06, R2); F.ell(p2(.16, 0, .97), (.12, .12, .14), .08, R2)
        for x in (-.09, .04): F.path([p2(x, .2 * lb + .1, .45), p2(x, .24 * lb, .7), p2(x * .8, .2 * lb, .98)], [.03, .05, .04], .06)      # 힘줄
        D = nz(V(R2 @ nz((0, .25, 1))).normalized()); RH = frame(W, W + D, (0, 0, 1) if abs(D[2]) < .8 else (0, -1, 0)); ph = lambda x, y, z: W + RH @ nz((x, y, z)); hs = 1.25
        F.ell(ph(0, 0, .42 * hs), (.42 * hs, .19 * hs, .46 * hs), .18, RH)
        for f in range(5):
            if f < 4: a = (f - 1.5) * .26; B = ph(a * hs, 0, .72 * hs); sp = (f - 1.5) * .2; l = (.5 - .05 * abs(f - 1.4)) * hs; J = B + RH @ nz((sp * l, .1 * hs, l)); T = J + RH @ nz((sp * l * .4, -.3 * hs, l * .62)); r = .125 * hs
            else: sd = 1 if (RH @ nz((1, 0, 0)))[0] * -s > 0 else -1; B = ph(sd * .3 * hs, -.02, .25 * hs); J = B + RH @ nz((sd * .42 * hs, -.1 * hs, .3 * hs)); T = J + RH @ nz((sd * .08 * hs, -.22 * hs, .32 * hs)); r = .14 * hs
            F.cone(B, J, r, r * .86, .09); F.ell(J, (r * 1.02,) * 3, .05); F.cone(J, T, r * .84, r * .62, .05); d = (T - J) / np.linalg.norm(T - J); CL.append((T + d * .02, d + RH @ nz((0, -.35, 0)), r * .62, .34))
        # 다리
        PART = 'leg'
        H = nz((s * .68, .05, 4.75)); N, An = nz(Q['kn'][i]), nz(Q['an'][i]); R3 = frame(H, N, (0, -1, 0)); L3 = np.linalg.norm(N - H); R4 = frame(N, An, (0, -1, 0)); L4 = np.linalg.norm(An - N); p3 = lambda x, y, t: H + R3 @ nz((x, y, t * L3)); p4 = lambda x, y, t: N + R4 @ nz((x, y, t * L4)); o = -s if (R3 @ nz((1, 0, 0)))[0] < 0 else s
        F.cone(H, N, .68 * lb, .43 * lb, .3); F.ell(p3(o * .3, .28 * lb, .45), (.42 * mu, .46 * mu, .95), .07, R3); F.ell(p3(-o * .27, .28 * lb, .72), (.32 * mu, .36 * mu, .5), .07, R3); F.ell(p3(0, -.32 * lb, .5), (.48 * mu, .44 * mu, .9), .09, R3)
        F.ell(p3(0, .3 * lb + .05, 1), (.27, .2, .3), .05, R3); F.cone(N, An, .4 * lb, .27 * lb, .2); F.ell(p4(o * .19, -.28 * lb, .32), (.33 * mu, .42 * mu, .7), .07, R4); F.ell(p4(-o * .2, -.26 * lb, .3), (.31 * mu, .4 * mu, .62), .07, R4); F.cone(p4(0, .27 * lb, .1), p4(0, .2 * lb, .9), .1, .08, .12)
        lift = An[2] - .5; F.ell(An + nz((0, .28, -.22)), (.32, .36, .27), .15); F.cone(An, An + nz((s * .1, -.85, -.24 - lift * .7)), .3, .24, .22); F.ell(An + nz((s * .1, -.72, -.27 - lift * .6)), (.46, .6, .2), .15)
        for f in range(5): x = s * (-.3 + f * .165 + .1); B = An + nz((x, -1.12 + f * .05, -.3 - lift * .8)); T = B + nz((s * .03 * (f - 1), -.34 + f * .035, -.03)); r = .15 - f * .013; F.cone(B, T, r, r * .85, .07); CL.append((T + nz((0, -.06, .04)), nz((0, -1, -.25)), r * .6, .26))
    def col(P, N, cav):
        n = noise(P, 1.6, 4) * .5 + noise(P, 5, 5) * .35; c = skin[None] * (1 + n[:, None] * .5); c = mix(c, skin * nz((1.15, .72, .66)), sm(.1, .8, noise(P, 1.1, 9)) * .2); c = mix(c, lin('2a1a18'), np.clip(cav * 2.1 - .1, 0, .9)); c = mix(c, lin('3a2a26'), sm(1.2, .0, P[:, 2]) * .45)
        for q in CL: d = np.linalg.norm(P - nz(q[0]), axis=1); c = mix(c, lin('241614'), sm(.55, .1, d) * .6)
        return np.clip(K['paint'](P, N, cav, c) if 'paint' in K else c, 0, 1)
    if 'carve' in K: K['carve'](F)
    made.append(F.mesh(kind + '_body', col, SK))
    # 머리(기준 크기 1)
    hh = .02 / RES; G = Field((-1.4, -1.5, -1.6), (1.4, 1.5, 1.5), hh); jw = 1.08 if b > 0 else .92 if b < 0 else 1
    G.ell((0, .14, .3), (.82, .95, .78)); G.ell((0, -.22, -.2), (.66 * jw, .7, .72), .25); G.ell((0, -.36, -.8), (.56 * jw, .5, .36), .2); G.ell((0, -.72, -1.0), (.3 * jw, .2, .19), .15)
    for s in (-1, 1):
        G.ell((s * .56 * jw, .02, -.6), (.2, .36, .34), .2); G.ell((s * .47, -.6, -.16), (.2, .17, .1), .16); G.cone((s * .07, -.93, .22), (s * .6, -.56, .46), .17, .13, .16); G.cone((s * .09, -.99, .19), (s * .54, -.76, .36), .09, .06, .07)
        G.ell((s * .84, .12, -.02), (.09, .2, .28), .08); G.ell((s * .93, .06, -.02), (.06, .1, .15), .05, None, True)
        G.ell((s * .72, -.1, .28), (.16, .3, .2), .15, None, True)                                    # 관자놀이가 꺼짐
        G.ell((s * .56 * jw, -.5, -.42), (.12, .25, .15), .12, None, True)                               # 볼이 꺼짐
    G.cone((0, -.92, .22), (0, -1.03, -.1), .1, .12, .1); G.ell((0, -1.02, -.17), (.17, .12, .09), .06)
    SO = [((s * .33, -.92, .07), (.225, .24, .135), np.array(Matrix.Rotation(s * -.38, 3, 'Y'))) for s in (-1, 1)]
    for c, r, M in SO: G.ell(c, r, .05, M, True)
    for s in (-1, 1): G.ell((s * .075, -1.13, -.2), (.045, .08, .045), .03, None, True); G.path([(s * .19, -1.0, -.1), (s * .4, -.87, -.26), (s * .56, -.66, -.44)], [.012, .03, .012], .07, True); G.path([(s * .08, -1.12, .24), (s * .05, -1.06, .42), (s * .09, -.98, .56)], [.03, .028, .01], .04, True); G.path([(s * .18, -.9, -.12), (s * .36, -.82, -.15), (s * .52, -.7, -.08)], [.008, .02, .008], .05, True)
    for i in range(3): z = .5 + i * .13; G.path([(x, -.95 + abs(x) ** 2 * .55 + (z - .5) * .55, z + .07 * abs(x) - .03) for x in np.linspace(-.42, .42, 7)], [.01, .025, .03, .03, .03, .025, .01], .05, True)
    # 입: 입술 없이 찢어진 틈
    op = K.get('op', .25); mw = .6 * jw; mz = -.56; arc = lambda a, r=0: nz(((mw - .08 + r) * math.sin(a), -.4 - (.53 + r) * math.cos(a), mz + .13 * math.sin(a) ** 2))
    for a in np.linspace(-1.35, 1.35, 13): e = op * (1 - .45 * (a / 1.35) ** 2); G.ell(arc(a), (.17, .2, e), .04, None, True)
    for s in (-1, 1): G.path([arc(s * 1.3), (s * (mw + .09), -.28, mz + .24), (s * (mw + .13), -.12, mz + .36)], [.1, .06, .02], .04, True)
    MO = [(arc(a), 0) for a in np.linspace(-1.45, 1.45, 15)] + [((s * (mw + .1), -.26, mz + .26), 0) for s in (-1, 1)]
    def hcol(P, N, cav):
        n = noise(P, 5, 7) * .5 + noise(P, 14, 8) * .3; c = skin[None] * (1.02 + n[:, None] * .22); c = mix(c, lin('2a1a18'), np.clip(cav * 1.9 - .15, 0, .9))
        d = np.min([np.sqrt((((P - nz(q)) @ M / (nz(r) * 1.0)) ** 2).sum(1)) for q, r, M in SO], axis=0); c = mix(c, lin('140b0b'), sm(1.75, 1.1, d) * .85); c = mix(c, lin('010000'), sm(1.25, 1.02, d))
        d = np.min([np.linalg.norm((P - nz(q)) / nz((1, 1, op + .1)), axis=1) for q, _ in MO], axis=0); c = mix(c, lin('4a1a18'), sm(1.35, .95, d) * .75); inner = sm(-.02, .06, -(.0 + P[:, 1] * -1) + .74) * sm(1.0, .7, d); c = np.clip(mix(c, lin('140303'), inner), 0, 1); return np.clip(K['hpaint'](P, N, cav, c), 0, 1) if 'hpaint' in K else c
    if 'hcarve' in K: K['hcarve'](G)
    parts = [G.mesh(kind + '_head', hcol, SK)]
    U = Field((-1.1, -1.4, -1.3), (1.1, .4, .3), hh)   # 잇몸
    AN = np.linspace(-1.35, 1.35, 27); up = lambda a: arc(a, -.085) + nz((0, 0, op * (1 - .4 * (a / 1.35) ** 2) - .025)); dn = lambda a: arc(a, -.1) - nz((0, 0, op * (1 - .4 * (a / 1.35) ** 2) - .025))
    for g in (up, dn): U.path([g(a) for a in AN], [.036] * 27, .03)
    NT = 13; TE = []
    for g, dr, m in ((up, -1, NT), (dn, 1, NT - 1)):
        for j in range(m):
            a = -1.22 + 2.44 * (j + .5) / m + rnd.uniform(-.03, .03); q = abs(j - (m - 1) / 2); fang = 1.75 if (2.4 < q < 3.6 and dr < 0) or (1.4 < q < 2.6 and dr > 0) else 1; l = op * rnd.uniform(.72, 1.0) * (1.3 if fang > 1 else .9) * (1 - .4 * (a / 1.35) ** 2) + .03; p = g(a) + nz((math.sin(a) * .012, -math.cos(a) * (.03 if dr < 0 else -.005), 0)) + nz((math.sin(a), -math.cos(a), 0)) * (.015 if fang > 1 else 0); U.ell(p + nz((0, 0, dr * .035)) + nz((math.sin(a) * .02, -math.cos(a) * .02, 0)), ((.076, .07, .075) if fang > 1 else (.056, .05, .065)), .02); TE.append((p, nz((math.sin(a) * .1 + rnd.uniform(-.1, .1), -math.cos(a) * (.2 if fang > 1 else .06), dr)), rnd.uniform(.05, .062) * (1.12 if fang > 1 else 1), l))
    parts.append(U.mesh(kind + '_gum', lambda P, N, cav: mix(np.repeat(lin('3c1c1a')[None], len(P), 0), lin('2a0808'), np.clip(cav * 1.6, 0, .9)), GUM))
    def spike(p, d, r, l, name, base, tip, m, bend=.12):
        d = V(d).normalized(); R = d.to_track_quat('Z', 'Y').to_matrix(); vs, fs, cs = [], [], []; n, k = 9, 7
        for i in range(k + 1):
            t = i / k; rr = r * (1 - t ** 1.7) + .004; of = V((0, -bend * l * t * t, 0))
            for j in range(n): a = 6.2832 * j / n; vs.append(tuple(V(p) + R @ (V((rr * math.cos(a), rr * math.sin(a) * .85, l * t)) + of))); cs += [*(lin(base) * (1 - t) + lin(tip) * t), 1]
        for i in range(k):
            for j in range(n): fs.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
        fs.append(tuple(range(k * n, k * n + n))); me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); me.shade_smooth(); at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', cs); me.materials.append(m); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
    for p, d, r, l in TE: parts.append(spike(p, d, r, l, 'tooth', '8a6a42', 'e0d4b4', TOOTH, 0))
    for s in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.034, location=(s * .31, -.78, .06), segments=16, ring_count=8); o = bpy.context.object; o.scale = (1.25, .7, .8); o.data.shade_smooth(); o.data.materials.append(vmat('eye' + kind, emit=lin(K['eye']))); parts.append(o)
    # 머리카락: 떡진 가닥
    if K['hair'] != 'bald':
        X = Field((-1.7, -1.5, -2.3), (1.7, 2.1, 1.7), hh * 1.3); mane = K['hair'] == 'mane'; nst = K.get('nst', 150 if mane else 34)
        if mane: X.ell((0, .24, .38), (.84, .92, .78), .1); X.ell((0, -.85, -.12), (.8, .75, .8), .06, None, True)
        for i in range(nst):
            az = rnd.uniform(-2.25, 2.25); el = rnd.uniform(.12, 1.35); d = nz((math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el))); p = nz((0, .14, .3)) + d * nz((.84, .97, .8)); L = (rnd.uniform(.5, 1.0) if mane else rnd.uniform(.9, 1.9)) * K.get('hl', 1); P = [p]; v = d * nz((.9, .9, .5)) * (1 if mane else .45) + nz((0, .35 if mane else .15, .0))
            for j in range(6): v = v + nz((0, 0, -.42 if mane else -.7)); v = v / np.linalg.norm(v); P.append(P[-1] + v * L / 6)
            r = rnd.uniform(.07, .12) if mane else rnd.uniform(.035, .06); X.path(P, [r, r, r * .95, r * .8, r * .6, r * .45, .024], .035)
        parts.append(X.mesh(kind + '_hair', lambda P, N, cav: mix(np.repeat(lin(K.get('hc', '2b2320' if mane else '3a3632'))[None], len(P), 0), lin('070505'), np.clip(cav * 1.7, 0, .9)), HAIR))
    global HEADM
    M = HEADM = Matrix.Translation(V(hd)) @ Matrix.Rotation(math.radians(Q['nod']), 4, 'X') @ Matrix.Scale(K['head'] * 1.06, 4)
    for o in parts: o.matrix_world = M @ o.matrix_world
    made += parts
    for p, d, r, l in CL: made.append(spike(p, d, r, l, 'claw', '3a2a22', '120c0a', TOOTH, .2))
    CL.clear()
    # 허리 천: 찢어진 가죽
    w0 = 1.24 * (1 + .3 * max(b, 0)) * (1 if b >= 0 else .95); d0 = 1.02 + (.62 if b > 0 else 0); vs, cs, fs = [], [], []; n, k = 72, 9; tear = [rnd.uniform(-.55, .3) for _ in range(n)]
    for i in range(k + 1):
        for j in range(n):
            a = 6.2832 * j / n; t = i / k; fr = max(0, -math.cos(a)) ** 1.5; bk = max(0, math.cos(a)) ** 2; ln = .75 + 1.05 * fr + .7 * bk + tear[j] * .6 * t; f = 1 + .12 * t + .03 * math.sin(j * 1.26) * t * 2; vs.append((w0 * f * math.sin(a), d0 * f * math.cos(a) * 1.0 + .02 - (.16 if b > 0 else 0), 5.1 - (.2 if b > 0 else 0) - ln * t)); s = (1 - .45 * t) * (.8 + .3 * abs(math.sin(j * .63))); cs += [*(lin('5a3d28') * s), 1]
    for i in range(k):
        for j in range(n): fs.append((i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n))
    me = bpy.data.meshes.new('cloth'); me.from_pydata(vs, [], fs); me.shade_smooth(); at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', cs); me.materials.append(CLOTH); o = bpy.data.objects.new('cloth', me); bpy.context.collection.objects.link(o); mo = o.modifiers.new('s', 'SOLIDIFY'); mo.thickness = .07; made.append(o)
    B = Field((-2.4, -2.4, 4.4), (2.4, 2.4, 5.5), .04); z = 5.02 - (.2 if b > 0 else 0)
    for q in (.05, -.07): B.path([(w0 * 1.02 * math.sin(a), d0 * 1.02 * math.cos(a) + .02 - (.16 if b > 0 else 0), z + q + .05 * math.sin(a * 7 + q * 40)) for a in np.linspace(0, 6.2832, 49)], [.085] * 49, .02)
    made.append(B.mesh('rope', lambda P, N, cav: mix(np.repeat(lin('8a6c42')[None], len(P), 0), lin('1e130a'), np.clip(cav * 1.6, 0, .9)), CLOTH))
    e = bpy.data.objects.new(kind, None); bpy.context.collection.objects.link(e)
    for o in made: mw_ = o.matrix_world.copy(); o.parent = e; o.matrix_world = mw_
    e.location = where; e.rotation_euler = (0, 0, math.radians(TURN.get(kind, 0))); return V(hd)

# =====================================================================
#  게임용: 팔을 벌린 자세로 빚고, 면을 줄이고, 뼈 무게를 매긴 뒤 팔을 내려서 titan.bin 으로 저장한다
# =====================================================================
import json, struct
from mathutils.kdtree import KDTree
from mathutils.bvhtree import BVHTree
CL = []; TURN = {}; SPREAD, REST = .85, .1; ARM = 1; BELLY = 1
def setup():
    global SK, GUM, TOOTH, HAIR, CLOTH
    bpy.ops.wm.read_factory_settings(use_empty=True); SK, GUM, TOOTH, HAIR, CLOTH = vmat('skin'), vmat('gum'), vmat('tooth'), vmat('hair'), vmat('cloth')
d_ = lambda s: nz((s * math.sin(SPREAD), 0, -math.cos(SPREAD)))
SX, SZ, SY = 2.0, 7.8, -.15
POSE['fat'] = dict(chest=(0, -.3, 7.0), neck=(0, -.75, 8.35), head=(0, -1.2, 8.95), sh=SX, sz=SZ, nod=4,
    el=[tuple(nz((s * SX, SY, SZ)) + d_(s) * 2.3 + nz((0, .1, 0))) for s in (-1, 1)], wr=[tuple(nz((s * SX, SY, SZ)) + d_(s) * 4.3 + nz((0, -.2, 0))) for s in (-1, 1)],
    kn=[(-1.0, -.12, 2.6), (1.0, -.12, 2.6)], an=[(-1.05, .12, .5), (1.05, .12, .5)])
KIND['fat'].update(arm=1.0, skin='9a9184')
HEADS = [dict(hair='bald', op=.25, seed=2), dict(hair='mane', op=.27, seed=5), dict(hair='strands', op=.3, seed=8)]
NECK, HIP = nz((0, -.7, 8.3)), lambda s: nz((s * .8, .05, 4.75))
BONES = [('torso', (0, 0, 0)), ('belly', (0, -.75, 5.7)), ('head', NECK)] + [(n + 'LR'[i], p) for i, s in enumerate((-1, 1)) for n, p in (('a', (s * SX, SY, SZ)), ('e', None), ('l', HIP(s)), ('k', POSE['fat']['kn'][i]))]
IX = {n: i for i, (n, _) in enumerate(BONES)}
def raw(o):
    me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles(); M = np.array(o.matrix_world); n = len(me.vertices)
    P = np.empty(n * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; N = np.empty(n * 3); me.vertices.foreach_get('normal', N); N = N.reshape(-1, 3) @ M[:3, :3].T; N /= np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]
    T = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('vertices', T); C = np.ones(n * 4, np.float32); me.color_attributes['Col'].data.foreach_get('color', C); return P, N, C.reshape(-1, 4), T.reshape(-1, 3)
def low(o, tris):
    P, N, C, T = raw(o)
    if len(T) <= tris: return P, N, C, T
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / len(T); bpy.context.view_layer.update(); p, _, _, t = raw(o); o.modifiers.remove(m); kd = KDTree(len(P)); [kd.insert(v, i) for i, v in enumerate(P)]; kd.balance(); n, c = [], []
    for v in p: near = kd.find_n(v, 6); ii = [q[1] for q in near]; a = N[ii].sum(0); n.append(a / max(np.linalg.norm(a), 1e-9)); c.append(C[ii].mean(0))
    return p, np.array(n), np.array(c), t
def weights(P, F):
    W = np.zeros((len(P), len(BONES)))
    if F is None: W[:, IX['torso']] = 1; return W
    i = np.clip(np.rint((P - F.lo) / F.h).astype(int), 0, F.n - 1); g = lambda k: np.minimum(F.sub[k].f[i[:, 0], i[:, 1], i[:, 2]], 3); dt, da, dl = g('torso'), g('arm'), g('leg'); wa = sm(-.55, .5, dt - da) * (P[:, 2] > 3.2) * (da < 1.2) ; wl = sm(-.55, .5, dt - dl) * (dl < 1.2) * (P[:, 2] < 6)
    claw = (dt > 2.9) & (da > 2.9) & (dl > 2.9); wa = np.where(claw, P[:, 2] > 2, wa); wl = np.where(claw, P[:, 2] <= 2, wl); wl = wl * (1 - wa); s = (P[:, 0] > 0).astype(int)
    for k, S in enumerate('LR'):
        me_ = s == k; A0 = nz(BONES[IX['a' + S]][1]); t = (P - A0) @ d_((-1, 1)[k]); e = sm(1.95 * ARM, 2.65 * ARM, t); kn = sm(3.0, 2.2, P[:, 2]); W[:, IX['a' + S]] += me_ * wa * (1 - e); W[:, IX['e' + S]] += me_ * wa * e; side = sm(-.28, .28, P[:, 0] * (-1, 1)[k]); W[:, IX['l' + S]] += side * wl * (1 - kn); W[:, IX['k' + S]] += side * wl * kn
    r = 1 - W.sum(1); hd = sm(8.15, 8.65, P[:, 2]) * (P[:, 1] < .3); b = np.exp(-((P[:, 2] - 5.55) / .85) ** 2) * sm(.1, -.9, P[:, 1]) * BELLY; W[:, IX['head']] = r * hd; W[:, IX['belly']] = r * (1 - hd) * b; W[:, IX['torso']] = r * (1 - hd) * (1 - b); return W
def lower(P, N, W):   # 벌렸던 팔을 내린다(무게만큼 돌려서 어깨가 꺼지지 않게)
    P, N = P.copy(), N.copy()
    for i, s in enumerate((-1, 1)):
        w = W[:, IX['a' + 'LR'[i]]] + W[:, IX['e' + 'LR'[i]]]; a = s * (SPREAD - REST) * w; c, q = np.cos(a), np.sin(a); x, z = P[:, 0] - s * SX, P[:, 2] - SZ; P[:, 0], P[:, 2] = s * SX + x * c + z * q, SZ - x * q + z * c; x, z = N[:, 0].copy(), N[:, 2].copy(); N[:, 0], N[:, 2] = x * c + z * q, -x * q + z * c
    return P, N
# lower: 팔 방향 (s sin, -cos) 가 (s sin REST, -cos REST) 로 간다
def unpt(p, s): v = nz(p)[None]; w = np.zeros((1, len(BONES))); w[0, IX['a' + ('R' if s > 0 else 'L')]] = 1; return lower(v, v * 0 + 1, w)[0][0]
def pack(L):
    P, N, C, W, T, o = [], [], [], [], [], 0
    for p, n, c, w, t in L: P.append(p); N.append(n); C.append(c); W.append(w); T.append(t + o); o += len(p)
    return [np.concatenate(q) for q in (P, N, C, W, T)]
OUTB, META = bytearray(), dict(bones=[], parts={})
def put(name, P, N, C, W, T, ch=3):
    C = C[:, :ch]
    G = lambda v: np.stack([-v[:, 0], v[:, 2], v[:, 1]], 1)   # 게임 좌표: 앞 -z, 위 +y
    P, N = G(P), G(N); n = len(P); assert n < 65536; k = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, k, 1); w /= w.sum(1)[:, None]; wq = np.rint(w * 255).astype(int); wq[:, 0] += 255 - wq.sum(1); at = {}
    for key, a in (('p', np.rint(np.clip(P / 12, -1, 1) * 32767).astype('<i2')), ('n', np.rint(N * 127).astype('i1')), ('c', np.rint(np.clip(C, 0, 1) ** (1 / 2.2) * 255).astype('u1')), ('j', k.astype('u1')), ('w', wq.astype('u1')), ('i', T.astype('<u2'))):
        while len(OUTB) % 4: OUTB.append(0)
        at[key] = [len(OUTB), a.size]; OUTB.extend(a.tobytes())
    META['parts'][name] = at; print(name, n, len(T))
def clothw(p, key):
    w = np.zeros((len(p), len(BONES))); z = sm(4.7, 3.3, p[:, 2]) * .5 * (key == 'cloth'); s = sm(-.45, .45, p[:, 0]); w[:, IX['lR']] = z * s; w[:, IX['lL']] = z * (1 - s); b = np.exp(-((p[:, 2] - 5.55) / .85) ** 2) * sm(.1, -.9, p[:, 1]) * BELLY; w[:, IX['belly']] = (1 - z) * b; w[:, IX['torso']] = (1 - z) * (1 - b); return w
ob = lambda *n: [o for o in bpy.data.objects if o.type == 'MESH' and o.name.split('.')[0] in n]
def main():
    for hi, hv in enumerate(HEADS):
        setup(); CL.clear(); KIND['fat'].update(hv); build('fat', (0, 0, 0)); F = BODY; bpy.context.view_layer.update()
        HW = lambda p: np.eye(len(BONES))[np.full(len(p), IX['head'])]
        for o in ob('tooth', 'claw'): pass
        for name, nh, ng, nr, nt in (('head', 3400, 700, 1500, 1), ('lhead', 420, 0, 160, .3)):
            L = []
            for key, cnt in (('fat_head', nh), ('fat_gum', ng), ('fat_hair', nr)):
                for o in ob(key):
                    if cnt: p, n, c, t = low(o, cnt); L.append((p, n, c, HW(p), t))
            for i, o in enumerate(ob('tooth')):
                if nt < 1 and i % 2: continue
                p, n, c, t = low(o, 22 if nt == 1 else 8); L.append((p, n, c, HW(p), t))
            put(name + str(hi), *pack(L))
        ey = [raw(o) for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith('Sphere')] if False else []
        if hi == 0:
            L = []; LT = []
            p, n, c, t = low(ob('fat_body')[0], 4200); w = weights(p, F); q, m = lower(p, n, w); L.append((q, m, c, w, t))
            for o in ob('claw'):
                p, n, c, t = low(o, 14); w = weights(np.repeat(p.mean(0)[None], len(p), 0), F); q, m = lower(p, n, w); L.append((q, m, c, w, t))
            for key, cnt in (('cloth', 620), ('rope', 420)):
                for o in ob(key):
                    p, n, c, t = low(o, cnt); w = clothw(p, key); L.append((p, n, c, w, t)); LT.append(low(o, 90 if key == 'cloth' else 60))
            put('body', *pack(L))
            # 떼로 몰려오는 작은 거인: 몸통, 팔, 다리를 따로(휘지 않고 통째로 돎)
            kd = KDTree(len(ob('fat_body')[0].data.vertices)); HP_, HN_, HC_, _ = raw(ob('fat_body')[0]); [kd.insert(v, i) for i, v in enumerate(HP_)]; kd.balance()
            one = lambda p: np.eye(len(BONES))[np.zeros(len(p), int)]
            for key, cnt in (('torso', 700), ('arm', 900), ('leg', 800)):
                S_ = F.sub[key]; o = S_.mesh('sub_' + key, lambda P, N, cav: np.array([HC_[kd.find(v)[1]] for v in P]), SK); p, n, c, t = low(o, cnt); n = raw(o)[1][[0]].repeat(len(p), 0) if False else n
                if key == 'torso': LL = [(p, n, c, one(p), t)] + [(a, b, c_, one(a), d) for a, b, c_, d in LT]; put('ltorso', *pack(LL)); continue
                keep = p[t].mean(1)[:, 0] > 0; t = t[keep]; u, inv = np.unique(t, return_inverse=True); p, n, c, t = p[u], n[u], c[u], inv.reshape(-1, 3); w = np.zeros((len(p), len(BONES))); w[:, IX['aR' if key == 'arm' else 'lR']] = 1
                if key == 'arm': p, n = lower(p, n, w)
                put('l' + key, p, n, c, w, t)
            for nme, pt in BONES:
                s = 1 if nme.endswith('R') else -1
                if pt is None: pt = unpt(POSE['fat']['el'][0 if s < 0 else 1], s)
                META['bones'].append([nme, [-float(pt[0]), float(pt[2]), float(pt[1])]])
            E_ = [o for o in bpy.data.objects if o.type == 'MESH' and any('eye' in (m.name if m else '') for m in o.data.materials)]; META['eyes'] = [[-float(o.matrix_world.translation.x), float(o.matrix_world.translation.z), float(o.matrix_world.translation.y)] for o in E_]
    j = json.dumps(META, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(OUT, 'wb').write(struct.pack('<I', len(j)) + j + OUTB); print('@@JSON@@' + json.dumps(dict(ok=True, kb=(len(j) + len(OUTB)) // 1024, bones=META['bones'], eyes=META['eyes'])))
if __name__ == '__main__': main()
