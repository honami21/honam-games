# -*- coding: utf-8 -*-
"""얼음기지 방어전 모형 스크립트(towers.py, ships.py, maps.py)가 같이 쓰는 도구.

- 좌표는 게임과 같다: x 오른쪽, y 위, z 앞(미터). 포탑·비행선은 +z 가 앞.
- 재질 이름의 앞머리가 뜻을 가진다 (게임의 blend.js 가 읽는다)
    tint…   포탑 색(외형)으로 물든다
    glow…   스스로 빛난다(한 가지 색). glow_tint 는 포탑 색으로 빛난다
    lit…    스스로 빛나지만 점 색으로 명암을 넣어 둔 것(수정 등). lit_tint 는 포탑 색: 점 색 0.5 가 포탑 색 그대로, 1 이 흰색
    skirt…  포탑 밑동에 쌓인 것: 맵마다 눈·풀·모래·달 먼지 색으로 바뀐다
- 점마다 둘레가 가려진 정도(AO)를 재서 점 색에 곱해 둔다.
"""
import math, os, random, sys
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shapes
from shapes import *
from mathutils import Matrix
from mathutils.bvhtree import BVHTree
import bpy
for o in list(bpy.data.objects): bpy.data.objects.remove(o)      # pip 로 깐 bpy 에 처음부터 있는 상자·카메라·전등
TAU = 2 * PI
COL.update(tint='FFFFFF', tint_dark='B9B9C4', tint_lite='FFFFFF', tint_mid='DCDCE4', glow_tint='FFFFFF', glow_core='FFFFFF', lit_tint='FFFFFF', lit='FFFFFF',
           glow_red='FF5A48', glow_warm='FFCF6B', glow_cyan='6FF0FF', glow_green='7DFF9A', glow_pink='FF8FD0', glow_violet='B79CFF', glow_orange='FF9A3D',
           skirt='F4F9FF', skirt2='D3E2F4',
           hull='E6EDF5', hull2='B4C2D6', steel='7F90AB', navy='34466A', deep='222F4C', gold='FFC23A', copper='D9874A', rubber='2B3348', glass='3E86D8',
           snow='F4F9FF', snow2='D3E2F4', rock='7F8FB0', rock2='66769A', fir='2F7F76', fir2='3F9A8A', bark='7A5546', wood='B98556', wood2='96683F', plank='D3A06A', cream='FFF1D8', white='FFFFFF',
           orange='FF8A3D', red='E5533F', purple='7A5CE0', teal='2FB7A6', blue='3F8FE8', plum='4A3A78', magenta='E0559F', pink='FF9AC6', lime='8ED957', lemon='FFE36B', brown='8A5A3C',
           stone='A9A79F', stone2='8B8A86', moss='7FB860', leaf='6FBF55', leaf2='93D66A', sand='EBCB8B', sand2='D9B26E', strata='D07A45', strata2='E8A463', strata3='F2C98B', cactus='4FA668', cactus2='3C8A58', bone='F6EBD2',
           pine='2F8A5B', pine2='55B173', water='4FB6E8', lilac='A98BEA', slate='8C97A8', slate2='707C90', dirt='B98A58', roof='D9663F',
           pale='DAD3C2', pale2='C6C0B2', clay='B9613A', straw='D9BC68', straw2='C2A24E', agave='7DB8A0', agave2='5A9C8C', adobe='E9BE86', adobe2='D7A56C', turq='2FB8B4', turq2='1F9A9C', camel='C08A55', void='0D1230', moon='8E92BC', moon2='6F74A0', moon3='A9ADD2')

def xf(g, i0, fn):
    """i0 번째 점부터 fn 으로 옮긴다. 따로 적어 둔 법선도 같이 돌린다"""
    for i in range(i0, len(g.v)):
        p = g.v[i]; q = tuple(fn(*p))
        if i in g.n: n = g.n[i]; e = Vector(fn(p[0] + n[0] * .01, p[1] + n[1] * .01, p[2] + n[2] * .01)) - Vector(q); g.n[i] = tuple(e.normalized())
        g.v[i] = q
def part(g, build, fn):
    """따로 만들어 옮기거나 돌려 붙이기 (거울처럼 뒤집는 변환은 쓰지 않는다)"""
    i0 = len(g.v); build(); xf(g, i0, fn)
def ry(a, dx=0, dy=0, dz=0): c, s = math.cos(a), math.sin(a); return lambda x, y, z: (x * c + z * s + dx, y + dy, -x * s + z * c + dz)
def tf(move=(0, 0, 0), rx=0., ry=0., rz=0., s=1.):
    """키우고(s), x·y·z 축으로 돌리고, 옮긴다. rx = +90도면 위(+y)를 보던 것이 앞(+z)을 본다"""
    S = (s, s, s) if isinstance(s, (int, float)) else s
    M = Matrix.Translation(move) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Diagonal((*S, 1)); return lambda x, y, z: tuple(M @ Vector((x, y, z)))
along = lambda ox=0, oy=0, oz=0: lambda x, y, z: (ox + x, oy - z, oz + y)          # 세로로 돌려 만든 것을 +z 로 눕힌다
def around(n, fn, a0=0.):
    for k in range(n): fn(k, TAU * k / n + a0)
def torus(g, R, r, m, n=20, k=7, y=0., off=(0, 0)):
    P = [(off[0] + (R + r * math.cos(b)) * math.sin(a), y + r * math.sin(b), off[1] + (R + r * math.cos(b)) * math.cos(a)) for a in (TAU * i / n for i in range(n)) for b in (TAU * j / k for j in range(k))]
    g.add(P, [[i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + (j + 1) % k, i * k + (j + 1) % k] for i in range(n) for j in range(k)], [m(i) for i in range(n) for j in range(k)] if callable(m) else m)
def prof(g, P, n, m, turn=0., cap=True, sx=1., sz=1.):
    """층마다 재질이 다른 회전체. P: (반지름, 높이), m: 층별 재질"""
    i0 = len(g.v)
    for (a, b), mm in zip(zip(P, P[1:]), m): lathe(g, [a, b], n, mm, False, (0, 0), sx, sz)
    if cap: r, y = P[-1]; g.poly([(r * math.sin(TAU * i / n) * sx, y, r * math.cos(TAU * i / n) * sz) for i in range(n)], m[-1])
    if turn: xf(g, i0, ry(turn))
def under(g, r, y, n, m, sx=1., sz=1.): g.poly([(r * math.sin(TAU * i / n) * sx, y, r * math.cos(TAU * i / n) * sz) for i in range(n)][::-1], m)      # 아래를 보는 판
def rod(g, a, b, r, m, n=6, r1=None):
    """a 에서 b 까지의 둥근 막대 (끝은 막는다)"""
    a, b = Vector(a), Vector(b); t = (b - a).normalized(); u = (Vector((0, 1, 0)) if abs(t.y) < .9 else Vector((1, 0, 0))).cross(t).normalized(); w = t.cross(u); r1 = r if r1 is None else r1
    A, B = [tuple(a + (u * math.cos(TAU * k / n) + w * math.sin(TAU * k / n)) * r) for k in range(n)], [tuple(b + (u * math.cos(TAU * k / n) + w * math.sin(TAU * k / n)) * r1) for k in range(n)]
    g.strip(A, B, m); g.poly(B, m); g.poly(A[::-1], m)
def barrel(g, x, y, z0, L, r, m='steel', tip='deep', n=10, collar='hull2'):
    """+z 로 뻗은 포신"""
    part(g, lambda: prof(g, [(r * 1.55, 0), (r * 1.55, L * .22), (r, L * .27), (r, L * .78), (r * 1.4, L * .80), (r * 1.4, L), (r * .8, L), (r * .8, L - .08)], n, [collar, collar, m, m, tip, tip, 'deep']), along(x, y, z0))
def extr(g, O, t, m, side=None, at=(0, 0, 0)):
    """앞(+z)에서 본 윤곽 O(반시계 방향)를 z 로 t 만큼 두껍게. 가운데에서 다 보이는 윤곽이어야 한다"""
    n = len(O); x, y, z = at; A, B = [(x + u, y + v, z - t / 2) for u, v in O], [(x + u, y + v, z + t / 2) for u, v in O]; g.strip(A, B, side or m)
    for P, s in ((B, 1), (A, -1)):
        c = (x + sum(u for u, _ in O) / n, y + sum(v for _, v in O) / n, z + s * t / 2); g.add([c] + P, [[0, 1 + i, 1 + (i + 1) % n] if s > 0 else [0, 1 + (i + 1) % n, 1 + i] for i in range(n)], m)
def blob(g, c, r, m, f=2, sq=1.): 
    """매끈한 공 (면 20 f^2)"""
    P, F = geodesic(f); g.add([(c[0] + v.x * r, c[1] + v.y * r * sq, c[2] + v.z * r) for v in P], F, m, None, [tuple(Vector((v.x, v.y / sq, v.z)).normalized()) for v in P])
def crystal(g, c, r, h, tilt=(0, 0), n=6, m='lit', lo='2F9FD8', mid='6FDCFF', hi='F2FEFF', turn=0.):
    """빛나는 수정: 밑은 짙고 끝은 밝다. 면마다 밝기를 달리해 각이 살아난다. m = lit_tint 면 색은 게임이 물들이므로 회색조로"""
    a_, b_, c_ = (([float(q[1:])] * 3 if q[0] == 'x' else lin(q)) for q in (lo, mid, hi)); i0 = len(g.v); L = [(r * .62, 0.), (r, .30), (r * .80, .70), (.004, 1.)]
    for i in range(n):
        for j in range(3):
            (r0, y0), (r1, y1) = L[j], L[j + 1]; A = [(r0 * math.sin(TAU * (i + e) / n + turn), y0 * h, r0 * math.cos(TAU * (i + e) / n + turn)) for e in (0, 1)]; B = [(r1 * math.sin(TAU * (i + e) / n + turn), y1 * h, r1 * math.cos(TAU * (i + e) / n + turn)) for e in (0, 1)]
            s = (1.0, .80, .93, .74, .97, .85, .78, .9)[(i * 3 + j) % 8]; col = lambda y: [clamp((lerp(p, q, y * 2) if y < .5 else lerp(q, w, y * 2 - 1)) * s) for p, q, w in zip(a_, b_, c_)]
            if j < 2: g.add([A[0], A[1], B[1], B[0]], [[0, 1, 2, 3]], m, [col(y0), col(y0), col(y1), col(y1)])
            else: g.add([A[0], A[1], B[0]], [[0, 1, 2]], m, [col(y0), col(y0), col(1.)])
    xf(g, i0, lambda x, y, z: (c[0] + x + y * tilt[0], c[1] + y, c[2] + z + y * tilt[1]))
GREY = dict(lo='x.36', mid='x.54', hi='x.98')      # lit_tint 로 쓰는 수정의 명암(0.5 가 포탑 색 그대로)
def eye(g, c, r, m='glow_red', up_=0.):
    """앞을 보는 외눈. up_ 만큼(라디안) 위를 본다"""
    def b(): prof(g, [(r * 1.35, -.10), (r * 1.35, .02), (r * 1.05, .08), (r, .04)], 14, ['deep', 'steel', 'deep']); ball(g, (0, .02, 0), r, r * .7, r, m, 12, 6)
    part(g, b, tf(c, HP - up_))
def boulder(g, x, z, r, h, seed, cols=('rock', 'rock2'), top='snow', n=7, y0=0.):
    rr = random.Random(seed); R = []; a, b = cols
    for q, y in ((1.0, -.08), (1.04, h * .30), (.80, h * .74), (.42, h)): R.append([(x + r * q * rr.uniform(.86, 1.12) * math.sin(TAU * i / n), y0 + y + rr.uniform(-.05, .05) * h, z + r * q * rr.uniform(.86, 1.12) * math.cos(TAU * i / n)) for i in range(n)])
    stack(g, R, [lambda i: (a, b)[i % 2], lambda i: (b, a, a)[i % 3], top], top)
def mound(g, x, z, r, h, m='snow', n=10, y0=0.):
    i0 = len(g.v); lathe(g, [(r, -.05), (r * .86, h * .5), (r * .5, h * .92), (.02, h)], n, m, False); xf(g, i0, lambda X, Y, Z: (X + x, Y + y0, Z + z))

# ---------- 잎이 둥근 나무 (tools/bomb/build_map.py 에서 가져온 것) ----------
hexf = lambda h: tuple(lin(h))
def field(balls, p, k=7.):
    d = [((p - Vector(c)).length - r) for c, r in balls]; w = [math.exp(-k * x) for x in d]; n = Vector()
    for (c, r), x in zip(balls, w): n += (p - Vector(c)).normalized() * x
    return -math.log(sum(w)) / k, n.normalized(), max(w) / sum(w)
def canopy(g, balls, o, f, lo, hi, dark, light, k=9.):
    """둥근 덩어리들을 한 겹으로 감싼 잎. 아래는 dark, 위는 light"""
    P, F = geodesic(f); o = Vector(o); V, N, C = [], [], []
    for d in P:
        t = 7.
        for _ in range(80):
            s = field(balls, o + d * t, k)[0]; t -= s * .6
            if abs(s) < 1e-4: break
        v = o + d * t; _, n, own = field(balls, v, k); V.append(tuple(v)); N.append(tuple(n)); u = smooth((v.y - lo) / (hi - lo)) * .55 + (n.y * .5 + .5) * .45; q = lerp(.86, 1., smooth((own - .45) / .4)); C.append([lerp(a, b, u) * q for a, b in zip(dark, light)])
    return g.add(V, F, 'white', C, N)
ringb = lambda n, d, y, r, a0=0., dy=0., c=(0, 0): [((c[0] + d * math.sin(a0 + TAU * i / n), y + (dy if i % 2 else 0), c[1] + d * math.cos(a0 + TAU * i / n)), r) for i in range(n)]
def stem(g, x, z, y1, r0, r1, lo='8C5F42', hi='B98A60', n=6, lean=(0, 0)):
    P, N, C = [], [], []; a_, b_ = hexf(lo), hexf(hi)
    for r, y in ((r0 * 1.4, -.06), (r0, y1 * .16), (r1, y1)):
        for i in range(n): a = TAU * i / n; k = clamp(y / y1); P.append((x + lean[0] * k + r * math.sin(a), y, z + lean[1] * k + r * math.cos(a))); N.append((math.sin(a), .1, math.cos(a))); C.append([lerp(p, q, k) for p, q in zip(a_, b_)])
    return g.add(P, [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(2) for i in range(n)], 'white', C, N)
def bloom(g, c, r, m, n=5, core='lemon'):
    """위를 보는 꽃 한 송이"""
    x, y, z = c; P = [(x, y - .02, z)] + [(x + (r if k % 2 == 0 else r * .52) * math.sin(PI * k / n), y + (.02 if k % 2 == 0 else 0), z + (r if k % 2 == 0 else r * .52) * math.cos(PI * k / n)) for k in range(n * 2)]
    g.add(P, [[0, 1 + k, 1 + (k + 1) % (2 * n)] for k in range(n * 2)], m, None, [(0, 1, 0)] * len(P)); q = r * .36
    g.add([(x + q, y + .01, z), (x, y + .01, z - q), (x - q, y + .01, z), (x, y + .01, z + q), (x, y + .05, z)], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], core)
def tuft(g, x, z, h, m, n=4, seed=0, w=.05, y0=0.):
    """풀 한 포기"""
    rr = random.Random(seed)
    for k in range(n):
        a = TAU * k / n + rr.uniform(-.4, .4); ux, uz = math.cos(a), math.sin(a); H_ = h * rr.uniform(.7, 1.15); S = [(x + uz * -w, y0, z + ux * w), (x + uz * w, y0, z - ux * w), (x + ux * h * .5, y0 + H_, z + uz * h * .5)]
        g.add(S * 2, [[0, 1, 2], [5, 4, 3]], m, None, [(0, 1, 0)] * 6)

# ---------- 둘레가 가려진 정도 ----------
def shade_ao(g, dist, lo=.5, rays=28):
    vs = [Vector(v) for v in g.v]; T = BVHTree.FromPolygons(vs, g.f); N = [Vector() for _ in vs]
    for f in g.f:
        n = Vector()
        for i in range(1, len(f) - 1): n += (vs[f[i]] - vs[f[0]]).cross(vs[f[i + 1]] - vs[f[0]])
        for i in f: N[i] += n
    rr = random.Random(1); D = []
    while len(D) < rays:
        v = Vector((rr.uniform(-1, 1), rr.uniform(-1, 1), rr.uniform(-1, 1)))
        if .05 < v.length < 1: D.append(v.normalized())
    own = {i for f, m in zip(g.f, g.m) if m.startswith(('lit', 'glow')) for i in f}      # 스스로 빛나는 것은 어둡게 하지 않는다
    for i, v in enumerate(vs):
        if i in own or N[i].length < 1e-9: continue
        n = N[i].normalized(); hit = 0.
        for d in D:
            d = (d + n * 1.02).normalized(); r = T.ray_cast(v + n * .012 + d * .004, d, dist)
            if r[0]: hit += 1 - .5 * r[3] / dist
        k = lerp(1, lo, clamp(hit / rays * 1.25)); g.c[i] = [c * k for c in g.c.get(i, (1, 1, 1))]

# ---------- 묶음으로 내보내기 ----------
SETS, PUTS = {}, {}
def put(pack, name, g, d=.7, lo=.5, sharp=38, at=None, spin=None, kind=None):
    """모형 하나를 묶음에 넣는다. at·spin: 이름이 '모형~번호' 인 도는 조각의 축 자리와 [축 x, y, z, 빠르기]. 축이 (0, 0, 0) 이면 위아래로 떠다닌다"""
    if d: shade_ao(g, d, lo)
    n0 = len(shapes.ALL); ob = make(pack + '.' + name, g, None, sharp); ob['n'] = name
    if kind: ob['k'] = kind                       # 'matte' = 번들거리지 않는 재질(자연물)
    if spin: ob['at'] = list(at or (0, 0, 0)); ob['spin'] = list(spin)
    SETS.setdefault(pack, []).append(ob); return ob
def export_sets(folder, only=None):
    """묶음마다 <folder>/<묶음>.json (글자로 담은 GLB: 사이트가 압축해서 보낸다). put = 같은 모형을 여러 곳에 놓는 자리 { 이름: [[x, y, z, 돌림, 크기]…] }"""
    os.makedirs(folder, exist_ok=True); sizes = {}
    for ob in shapes.ALL: ob.location = (0, 0, 0)
    bpy.context.view_layer.update()
    for pack, obs in SETS.items():
        if only and pack not in only: continue
        for o in bpy.context.scene.objects: o.select_set(False)
        for o in obs: o.select_set(True)
        out = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'defense_' + pack + '.glb')
        want = dict(filepath=out, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_normals=True, export_texcoords=False, export_extras=True, export_materials='EXPORT', export_vertex_color='ACTIVE', export_animations=False, export_skins=False, export_morph=False, export_cameras=False, export_lights=False)
        have = bpy.ops.export_scene.gltf.get_rna_type().properties.keys(); bpy.ops.export_scene.gltf(**{k: v for k, v in want.items() if k in have})
        with open(os.path.join(folder, pack + '.json'), 'w', encoding='ascii', newline='\n') as f: f.write('{"put":' + json.dumps(PUTS.get(pack, {}), separators=(',', ':')) + ',"glb":"' + base64.b64encode(rounded(open(out, 'rb').read())).decode('ascii') + '"}\n')
        sizes[pack] = dict(kb=os.path.getsize(os.path.join(folder, pack + '.json')) // 1024, tris=sum(res['tris'][o.name] for o in obs)); os.remove(out)
    return sizes
