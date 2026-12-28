# -*- coding: utf-8 -*-
"""재난에서 살아남기: 맵 모형을 만드는 스크립트들(build_island.py, build_city.py)이 같이 쓰는 도구.

- 좌표는 게임과 같게 쓴다: x 오른쪽, y 위, z 앞(미터). 블렌더로 넘길 때만 (x, -z, y)로 바꾼다.
- 면은 바깥에서 볼 때 반시계 방향이다.
"""
import base64, bpy, bmesh, json, math, os, random, sys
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
        with open(os.path.abspath(arg('--pack')), 'w', encoding='ascii', newline='\n') as f: f.write('{"glb":"' + base64.b64encode(open(out, 'rb').read()).decode('ascii') + '"}\n')
    print('@@JSON@@' + json.dumps(res))
