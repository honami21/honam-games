# -*- coding: utf-8 -*-
"""재난에서 살아남기: 맵 모형을 만드는 스크립트들(build_island.py, build_city.py, build_mars.py)이 같이 쓰는 도구.

- 좌표는 게임과 같게 쓴다: x 오른쪽, y 위, z 앞(미터). 블렌더로 넘길 때만 (x, -z, y)로 바꾼다.
- 면은 바깥에서 볼 때 반시계 방향이다.
"""
import array, base64, bpy, bmesh, json, math, os, random, sys
from mathutils import Vector

ARGV = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default=None): return ARGV[ARGV.index(name) + 1] if name in ARGV else default
PI, HP = math.pi, math.pi / 2
lerp = lambda a, b, t: a + (b - a) * t
clamp = lambda v, a=0., b=1.: max(a, min(b, v))
smooth = lambda t: (lambda k: k * k * (3 - 2 * k))(clamp(t))

COL = dict(tint='FFFFFF', tint_dark='DDDDDD', cream='FFF2DC', stone='CDC5B6', roof='DCD5C8', glass='5F94B4', shine='93C3DA', wood='8F6242', wood_dark='6E4A34',
           brass='F2C14E', metal='D5DCE0', metal_dark='7D8A94', dark='3B4A57', leaf='86BF6A', trunk='8A6248', white='FFFFFF', orange='FF8A3D')
def lin(h): return [((c + .055) / 1.055) ** 2.4 if c > .04045 else c / 12.92 for c in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))]
MATS = {}
def mat(name):
    if name not in MATS:
        m = bpy.data.materials.new(name); c = lin(COL[name]) + [1]
        b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = .8
        m.diffuse_color = c; MATS[name] = m
    return MATS[name]


class Geo:
    """점과 면을 모으는 통. 면마다 재질 이름을 붙인다. 면은 바깥에서 볼 때 반시계 방향."""
    def __init__(s): s.v, s.f, s.m, s.c, s.n = [], [], [], {}, {}
    def add(s, pts, faces, m, col=None, nor=None):
        o = len(s.v); s.v += [tuple(p) for p in pts]
        for k, f in enumerate(faces): s.f.append([o + i for i in f]); s.m.append(m[k] if isinstance(m, list) else m)
        if col: s.c.update({o + i: c for i, c in enumerate(col)})
        if nor: s.n.update({o + i: c for i, c in enumerate(nor)})
        return s
    def poly(s, pts, m): return s.add(pts, [list(range(len(pts)))], m)
    def strip(s, A, B, m, closed=True):
        """줄 A 에서 줄 B 로 이어지는 띠. A 를 따라가는 방향 x (B - A) 가 바깥."""
        n = len(A); return s.add(list(A) + list(B), [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n if closed else n - 1)], m)
    def tris(s): return sum(len(f) - 2 for f in s.f)


# ---------- 모양 도구 ----------
def cbox(g, c, size, b, m, skip=''):
    """모서리를 깎은 상자. skip 에 적은 면(x X y Y z Z: 소문자는 -쪽)은 만들지 않고, 그쪽 모서리도 깎지 않는다."""
    h = [k / 2 for k in size]; NAME = 'xX', 'yY', 'zZ'
    out = lambda a, sg: NAME[a][sg > 0] in skip
    P, F, idx = [], [], {}
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                S = (sx, sy, sz)
                for a in range(3):
                    if out(a, S[a]): continue
                    idx[S, a] = len(P); P.append(tuple(c[k] + S[k] * (h[k] - (0 if k == a or out(k, S[k]) else b)) for k in range(3)))
    def face(q, want):
        A, B, C = (Vector(P[i]) for i in q[:3])
        F.append(q if (B - A).cross(C - A).dot(Vector(want)) > 0 else q[::-1])
    for a in range(3):
        u, w = [k for k in range(3) if k != a]
        for sg in (-1, 1):
            if out(a, sg): continue
            q = []
            for su, sw in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                S = [0, 0, 0]; S[a], S[u], S[w] = sg, su, sw; q.append(idx[tuple(S), a])
            n = [0, 0, 0]; n[a] = sg; face(q, n)
        for su in (-1, 1):                                       # a 방향으로 뻗은 모서리
            for sw in (-1, 1):
                if out(u, su) or out(w, sw) or b <= 0: continue
                S0, S1 = [0, 0, 0], [0, 0, 0]; S0[a], S1[a] = -1, 1; S0[u] = S1[u] = su; S0[w] = S1[w] = sw; S0, S1 = tuple(S0), tuple(S1)
                n = [0, 0, 0]; n[u], n[w] = su, sw; face([idx[S0, u], idx[S1, u], idx[S1, w], idx[S0, w]], n)
    for (S, a) in list(idx):
        if a == 0 and (S, 1) in idx and (S, 2) in idx and b > 0: face([idx[S, 0], idx[S, 1], idx[S, 2]], S)
    return g.add(P, F, m)

def lathe(g, prof, n, m, cap=True, off=(0, 0), sx=1., sz=1.):
    """(반지름, 높이) 줄을 세로축으로 돌린다. 아래에서 위로."""
    rings = [[(off[0] + r * math.sin(i * 2 * PI / n) * sx, y, off[1] + r * math.cos(i * 2 * PI / n) * sz) for i in range(n)] for r, y in prof]
    P = [p for r in rings for p in r]; F = [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(len(prof) - 1) for i in range(n)]
    if cap: F.append([(len(prof) - 1) * n + i for i in range(n)])
    return g.add(P, F, m)

def rrect(w, h, r, k, z, cy=0.):
    """모서리가 둥근 네모(앞에서 볼 때 반시계 방향). 모서리마다 점 k+1개"""
    P = []
    for (cx, y0, a0) in ((w / 2 - r, -h / 2 + r, -HP), (w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, HP), (-w / 2 + r, -h / 2 + r, PI)):
        P += [(cx + r * math.cos(a0 + HP * i / k), cy + y0 + r * math.sin(a0 + HP * i / k), z) for i in range(k + 1)]
    return P

def geodesic(f):
    """정이십면체의 변을 f 등분한 공. (면 20 f^2)"""
    t = (1 + 5 ** .5) / 2
    V = [Vector(v).normalized() for v in ((-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1))]
    T = ((0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1))
    P, F, key = [], [], {}
    def pt(v):
        v = v.normalized(); k = tuple(round(c, 5) for c in v)
        if k not in key: key[k] = len(P); P.append(v)
        return key[k]
    for a, b, c in T:
        A, B, C = V[a], V[b], V[c]; q = lambda i, j: pt(A + (B - A) * (i / f) + (C - A) * (j / f))
        for i in range(f):
            for j in range(f - i):
                F.append([q(i, j), q(i + 1, j), q(i, j + 1)])
                if i + j < f - 1: F.append([q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)])
    return P, F

def loft(g, secs, n, mats, e=2.6, cap=True):
    """x 를 따라 이어 붙인 둥근 몸통. secs: (x, 가운데 높이, 반높이, 반너비). 둘레는 꼭대기에서 +z 쪽으로 돈다"""
    f = lambda v: math.copysign(abs(v) ** (2 / e), v); A = [2 * PI * i / n for i in range(n)]; P = [(x, cy + ry * f(math.cos(a)), rz * f(math.sin(a))) for x, cy, ry, rz in secs for a in A]; F, M_ = [], []
    for j in range(len(secs) - 1):
        for i in range(n): F.append([j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i]); M_.append(mats(j, i))
    if cap: F.append([(len(secs) - 1) * n + i for i in range(n)]); M_.append(mats(len(secs) - 2, 0))
    return g.add(P, F, M_)
def tube(g, path, r, n, m):
    L = [Vector(p) for p in path]; R = []
    for i, p in enumerate(L):
        t = (L[min(i + 1, len(L) - 1)] - L[max(i - 1, 0)]).normalized(); u = (Vector((0, 0, 1)) if abs(t.z) < .5 else Vector((0, 1, 0))).cross(t).normalized(); w = t.cross(u); R += [tuple(p + (u * math.cos(2 * PI * k / n) + w * math.sin(2 * PI * k / n)) * r) for k in range(n)]
    F = [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(len(L) - 1) for i in range(n)]; e = (len(L) - 1) * n
    return g.add(R, F + [[e + i for i in range(n)], list(range(n))[::-1]], m)
def plate(g, O, t, m):
    """옆에서 본 모양(x, y, 반시계 방향)을 z 로 두껍게"""
    a, b = [(x, y, -t) for x, y in O], [(x, y, t) for x, y in O]; g.strip(a, b, m); g.poly(b, m); g.poly(a[::-1], m)
def up(g, i0, light, dark):
    """i0 번째 면부터: 위를 보는 면은 light, 나머지는 dark 로 칠한다"""
    for k in range(i0, len(g.f)):
        a, b, c = (Vector(g.v[i]) for i in g.f[k][:3]); g.m[k] = light if (b - a).cross(c - a).normalized().y > .4 else dark
def hring(hx, z0, z1, r, y, k=2):
    """위에서 본 둥근 네모(위에서 볼 때 반시계 방향)"""
    P = []
    for cx, cz, a0 in ((hx - r, z0 + r, 0), (-hx + r, z0 + r, HP), (-hx + r, z1 - r, PI), (hx - r, z1 - r, 3 * HP)): P += [(cx + r * math.cos(a0 + HP * i / k), y, cz - r * math.sin(a0 + HP * i / k)) for i in range(k + 1)]
    return P
def stack(g, rings, mats, cap=None):
    """아래에서 위로 쌓은 고리들. mats: 층마다 재질 이름 또는 함수(고리의 몇 번째 면인지)"""
    n = len(rings[0])
    for A, B, m in zip(rings, rings[1:], mats): g.add(list(A) + list(B), [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)], [m(i) for i in range(n)] if callable(m) else m)
    if cap: g.poly(rings[-1], cap)
def zring(hw, y0, y1, r, z, k=2):
    """앞에서 본 둥근 네모(반시계 방향)"""
    return rrect(2 * hw, y1 - y0, r, k, z, (y0 + y1) / 2)
def wheel(g, x, z, r, w, n=12):
    """바퀴. x 의 부호가 바깥쪽"""
    s = 1 if x > 0 else -1; c = lambda q, dx: [(x + s * dx, r + q * math.sin(2 * PI * i / n), z - s * q * math.cos(2 * PI * i / n)) for i in range(n)]
    a, b, d, e, f = c(r, -w), c(r, -.03), c(r * .88, 0), c(r * .56, 0), c(r * .5, -.03)
    g.strip(a, b, 'tyre'); g.strip(b, d, 'tyre'); g.strip(d, e, 'tyre'); g.strip(e, f, 'hub'); g.poly(f, 'hub')
def disc(g, c, r, m, n=12, ring=None, ringm=None, out=.03):
    """+z 를 보는 둥근 판. ring 이 있으면 테두리를 두른다"""
    P = lambda q, z: [(c[0] + q * math.cos(2 * PI * i / n), c[1] + q * math.sin(2 * PI * i / n), z) for i in range(n)]
    if ring: g.strip(P(r + ring, c[2]), P(r + ring * .5, c[2] + out), ringm); g.strip(P(r + ring * .5, c[2] + out), P(r, c[2] + out * .6), ringm); g.poly(P(r, c[2] + out * .6), m)
    else: g.poly(P(r, c[2]), m)
def flip(g, i0=0):
    """i0 번째 점부터 y 축으로 반 바퀴 돌린다"""
    for i in range(i0, len(g.v)): x, y, z = g.v[i]; g.v[i] = (-x, y, -z)
def outward(O, d, lim=1.7):
    """반시계 방향 윤곽을 d 만큼 바깥으로 키운다"""
    n = len(O); R = []
    for i in range(n):
        p, a, b = Vector(O[i]), Vector(O[i - 1]), Vector(O[(i + 1) % n]); e, f = (p - a).normalized(), (b - p).normalized(); u, v = Vector((e.y, -e.x)), Vector((f.y, -f.x)); w = (u + v).normalized(); R.append(tuple(p + w * d * min(lim, 1 / max(.2, w.dot(u)))))
    return R
def ball(g, c, rx, ry, rz, m, n=12, k=7):
    """둥근 덩어리. m 이 함수면 아래에서부터 몇 번째 띠인지로 재질을 정한다"""
    R = [[(c[0] + rx * math.cos(b) * math.sin(2 * PI * i / n), c[1] + ry * math.sin(b), c[2] + rz * math.cos(b) * math.cos(2 * PI * i / n)) for i in range(n)] for b in (-HP + PI * j / k for j in range(1, k))]; o = [p for r in R for p in r] + [(c[0], c[1] - ry, c[2]), (c[0], c[1] + ry, c[2])]; e = n * (k - 1); mm = m if callable(m) else (lambda j: m)
    F = [[e, (i + 1) % n, i] for i in range(n)] + [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(k - 2) for i in range(n)] + [[(k - 2) * n + i, (k - 2) * n + (i + 1) % n, e + 1] for i in range(n)]
    g.add(o, F, [mm(0)] * n + [mm(j + 1) for j in range(k - 2) for i in range(n)] + [mm(k - 1)] * n)
def quad(g, x0, y0, x1, y1, z, m, col=None): g.add([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [[0, 1, 2, 3]], m, col)
def bars(g, a, b, w, m, h=None):
    """a 에서 b 로 가는 네모난 뼈대(끝은 막지 않는다)"""
    a, b = Vector(a), Vector(b); t = (b - a).normalized(); u = (Vector((0, 1, 0)) if abs(t.y) < .9 else Vector((1, 0, 0))).cross(t).normalized(); v = t.cross(u); R = [(u * i * w / 2 + v * j * (h or w) / 2) for i, j in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
    g.strip([tuple(a + r) for r in R], [tuple(b + r) for r in R], m)
def limb(g, path, radii, n, m, sz=1.):
    """굵기가 바뀌는 둥근 팔다리. 양 끝을 둥글게 막는다"""
    P = [Vector(p) for p in path]; a, b = (P[0] - P[1]).normalized(), (P[-1] - P[-2]).normalized(); r0, r1 = radii[0], radii[-1]
    P = [P[0] + a * r0 * .8, P[0] + a * r0 * .5] + P + [P[-1] + b * r1 * .5, P[-1] + b * r1 * .8]; Rr = [r0 * .35, r0 * .8] + list(radii) + [r1 * .8, r1 * .35]; V = []; ref = None
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); u = (ref if ref else (Vector((0, 0, 1)) if abs(t.z) < .8 else Vector((0, 1, 0)))); u = (u - t * u.dot(t)).normalized(); ref = u; w = t.cross(u); V += [tuple(p + (u * math.cos(2 * PI * k / n) * sz + w * math.sin(2 * PI * k / n)) * Rr[i]) for k in range(n)]
    e = (len(P) - 1) * n; mm = m if callable(m) else (lambda j: m); F = [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(len(P) - 1) for i in range(n)]
    g.add(V, F + [[e + i for i in range(n)], list(range(n))[::-1]], [mm(j) for j in range(len(P) - 1) for i in range(n)] + [mm(len(P) - 2), mm(0)])
def spike(g, base, tip, r, m, n=7, bend=(0, 0, 0)):
    """뿔, 발톱, 이빨"""
    b, t, c = Vector(base), Vector(tip), Vector(bend); limb(g, [b, b.lerp(t, .5) + c, b.lerp(t, .9) + c * .4, t], [r, r * .72, r * .28, r * .10], n, m)


# ---------- 건물의 모서리 조각 (도시와 화성) ----------
# 한 층의 네 조각 가운데 하나. +x +z 쪽 모서리가 건물의 바깥 모서리이고, PATH 는 바깥 두 면과 둥근 모서리를 잇는 (자리, 바깥 방향)이다
W, FL, RAD, SEG = 3.75, 3.0, .46, 4
H = W / 2
PATH = [((-H, H), (0, 1))] + [((H - RAD + RAD * math.sin(a), H - RAD + RAD * math.cos(a)), (math.sin(a), math.cos(a))) for a in (HP * i / SEG for i in range(SEG + 1))] + [((H, -H), (1, 0))]
def prism(g, y0, y1, side, top):
    O = [p for p, _ in PATH] + [(-H, -H)]; g.strip([(x, y0, z) for x, z in O], [(x, y1, z) for x, z in O], side); g.poly([(x, y1, z) for x, z in O], top); g.poly([(x, y0, z) for x, z in O][::-1], side)
def trim(g, sec, m):
    L = [[(p[0] + n[0] * d, y, p[1] + n[1] * d) for p, n in PATH] for d, y in sec]; k = len(PATH)
    g.add([v for l in L for v in l], [[j * k + i, j * k + i + 1, (j + 1) * k + i + 1, (j + 1) * k + i] for j in range(len(L) - 1) for i in range(k - 1)], m)


# ---------- 블렌더 물체로 ----------
sc = bpy.context.scene; res = {'ok': True, 'tris': {}}; ALL = []
def make(name, g, size=None, sharp=50):
    me = bpy.data.meshes.new(name); names = sorted(set(g.m)); me.from_pydata([(x, -z, y) for x, y, z in g.v], [], g.f); assert len(me.polygons) == len(g.f), name
    for m in names: me.materials.append(mat(m))
    for p, m in zip(me.polygons, g.m): p.material_index = names.index(m); p.use_smooth = True
    if g.c:
        at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for i in range(len(me.vertices)): at.data[i].color = (*g.c.get(i, (1, 1, 1)), 1)
        me.color_attributes.active_color = at
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); me.validate()
    if g.n: me.normals_split_custom_set_from_vertices([(lambda n: (n[0], -n[2], n[1]))(g.n[i]) if i in g.n else (0, 0, 0) for i in range(len(me.vertices))])
    else:
        me.set_sharp_from_angle(angle=math.radians(sharp)); md = ob.modifiers.new('wn', 'WEIGHTED_NORMAL'); md.keep_sharp = True; md.weight = 60
    if size: ob['size'] = json.dumps(size)
    ob.location = (len(ALL) * 5, 0, 0); ALL.append(ob); res['tris'][name] = g.tris(); return ob

def rounded(b):
    """자리는 1/1024, 법선은 1/256 단위로 맞춰 압축이 잘 되게 한다 (눈에는 안 보이고, 받는 크기가 5분의 1쯤 준다)"""
    n = int.from_bytes(b[12:16], 'little'); j = json.loads(b[20:20 + n]); o = 20 + n + 8; b = bytearray(b); use = {i: k for m in j['meshes'] for p in m['primitives'] for k, i in p['attributes'].items()}
    for i, k in use.items():
        q = {'POSITION': 1024, 'NORMAL': 256}.get(k); a = j['accessors'][i]
        if q and a['componentType'] == 5126:
            v = array.array('f'); s = o + j['bufferViews'][a['bufferView']].get('byteOffset', 0) + a.get('byteOffset', 0); e = s + a['count'] * 12; v.frombytes(bytes(b[s:e])); b[s:e] = array.array('f', [round(x * q) / q for x in v]).tobytes()
    return bytes(b)
def export():
    """--out 에 GLB 로 내보낸다. --pack 은 그 GLB 를 글자로 담은 JSON, --save 는 블렌더 파일"""
    if arg('--save'): bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(arg('--save')))
    for ob in ALL: ob.location = (0, 0, 0)
    bpy.context.view_layer.update()
    out = os.path.abspath(arg('--out', 'island.glb')); os.makedirs(os.path.dirname(out), exist_ok=True)
    want = dict(filepath=out, export_format='GLB', export_apply=True, export_yup=True, export_normals=True, export_texcoords=False, export_extras=True, export_materials='EXPORT', export_vertex_color='ACTIVE', export_animations=False, export_skins=False, export_morph=False, export_cameras=False, export_lights=False)
    have = bpy.ops.export_scene.gltf.get_rna_type().properties.keys(); res['skipped'] = [k for k in want if k not in have]
    bpy.ops.export_scene.gltf(**{k: v for k, v in want.items() if k in have}); res['bytes'] = os.path.getsize(out); res['total'] = sum(res['tris'].values())
    if arg('--pack'):                                                        # 글자로 담은 GLB
        with open(os.path.abspath(arg('--pack')), 'w', encoding='ascii', newline='\n') as f: f.write('{"glb":"' + base64.b64encode(rounded(open(out, 'rb').read())).decode('ascii') + '"}\n')
    print('@@JSON@@' + json.dumps(res))
