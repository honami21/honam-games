# -*- coding: utf-8 -*-
"""재난에서 살아남기: 섬 맵의 모형(건물 조각, 나무, 바위, 꽃과 풀, 구조 헬기)을 만드는 블렌더 스크립트.

블렌더 스킬 실행기로 돌린다(블렌더 5.2 이상):
  python run_in_blender.py --empty tools/disaster/build_island.py -- --out disaster/models/island.glb [--save island.blend]

- 치수와 좌표는 게임과 같게 쓴다: x 오른쪽, y 위, z 앞(미터). 블렌더로 넘길 때만 (x, -z, y)로 바꾼다.
- 건물은 게임(game.js)이 층마다 네 조각으로 나눠 세우고, 재해 때 조각조각 무너뜨린다. 여기서는 그 조각의 겉모습만 만든다.
  조각은 게임이 정한 크기로 늘려 쓰므로, 본보기 크기(size)를 물체의 사용자 속성에 같이 넣는다. (GLB의 extras)
- 재질 이름이 tint 로 시작하면 게임이 조각마다 정한 색을 곱한다(벽 색, 문 색, 꽃 색). 나머지는 여기서 정한 색 그대로다.
- 벽 조각(wall, base)과 옥상 테두리(rim)는 +x +z 쪽 모서리가 건물의 바깥 모서리다. 게임이 90도씩 돌려 네 모서리에 놓는다.
- 창문과 문, 꽃 상자는 +z 를 보고 있고, z = 0 이 벽면이다.
"""
import bpy, bmesh, json, math, os, random, sys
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


# ---------- 건물 조각 ----------
W, FL, RAD, SEG = 3.75, 3.0, .46, 4                    # 본보기 조각의 가로세로, 층 높이, 바깥 모서리 둥글기
H = W / 2
PATH = [((-H, H), (0, 1))] + [((H - RAD + RAD * math.sin(a), H - RAD + RAD * math.cos(a)), (math.sin(a), math.cos(a))) for a in (HP * i / SEG for i in range(SEG + 1))] + [((H, -H), (1, 0))]
def prism(g, y0, y1, side, top):
    O = [p for p, _ in PATH] + [(-H, -H)]
    g.strip([(x, y0, z) for x, z in O], [(x, y1, z) for x, z in O], side); g.poly([(x, y1, z) for x, z in O], top); g.poly([(x, y0, z) for x, z in O][::-1], side)
def trim(g, sec, m):
    """바깥 모서리를 따라 두르는 띠. sec: (벽에서 나온 거리, 높이) 를 바깥 아래에서 위로, 안쪽으로"""
    L = [[(p[0] + n[0] * d, y, p[1] + n[1] * d) for p, n in PATH] for d, y in sec]; k = len(PATH)
    g.add([v for l in L for v in l], [[j * k + i, j * k + i + 1, (j + 1) * k + i + 1, (j + 1) * k + i] for j in range(len(L) - 1) for i in range(k - 1)], m)

def wall():
    g = Geo(); prism(g, -FL / 2, FL / 2, 'tint', 'roof'); y = -FL / 2
    trim(g, [(0, y - .10), (.07, y - .04), (.07, y + .12), (0, y + .18)], 'cream'); return g, (W, FL, W)
def base():
    """1층: 땅속으로 1.5 m 내려가 있다"""
    h = FL + 1.5; g = Geo(); prism(g, -h / 2, h / 2, 'tint', 'roof'); y = -h / 2 + 1.5
    trim(g, [(.09, y - .5), (.09, y + .36), (0, y + .45)], 'stone'); return g, (W, h, W)
def rim():
    g = Geo(); trim(g, [(0, -.33), (.09, -.25), (.09, .09), (.02, .17), (-.18, .17), (-.25, .10), (-.25, -.17)], 'cream'); return g, (W, .34, W)
def tread():
    g = Geo(); cbox(g, (0, 0, 0), (.72, .16, 1.4), .045, 'cream', 'y'); return g, (.72, .16, 1.4)

def window():
    g = Geo(); w, h, b, zf, zg = 1.7, 1.42, .06, .10, .035; O = rrect(w, h, .2, 2, 0); I = rrect(w - 2 * b, h - 2 * b, .15, 2, zf); g.strip(O, I, 'cream')
    x, y = w / 2 - .17, h / 2 - .17; R = [(x, -y, zf), (x, y, zf), (-x, y, zf), (-x, -y, zf)]; k = 3
    P = I + R; F = []
    for c in range(4):
        F += [[c * k + i, c * k + i + 1, 12 + c] for i in range(k - 1)]; F.append([c * k + k - 1, (c * k + k) % 12, 12 + (c + 1) % 4, 12 + c])
    g.add(P, F, 'cream'); g.strip(R, [(a, b_, zg) for a, b_, _ in R], 'cream')
    # 유리: 비스듬한 밝은 줄 하나
    a0, a1 = -.30, .10; s = .34; q = lambda u, v: (u, v, zg)
    g.poly([q(-x, -y), q(a0 - s, -y), q(a0 + s, y), q(-x, y)], 'glass'); g.poly([q(a0 - s, -y), q(a1 - s, -y), q(a1 + s, y), q(a0 + s, y)], 'shine'); g.poly([q(a1 - s, -y), q(x, -y), q(x, y), q(a1 + s, y)], 'glass')
    m = .045; zm = .08
    g.poly([(-m, -y, zm), (m, -y, zm), (m, y, zm), (-m, y, zm)], 'cream'); g.poly([(m, -y, zm), (m, -y, zg), (m, y, zg), (m, y, zm)], 'cream'); g.poly([(-m, -y, zg), (-m, -y, zm), (-m, y, zm), (-m, y, zg)], 'cream')
    s = w / 2 + .08; y1 = -h / 2 + .045; S = lambda x: [(x, y1 - .13, 0), (x, y1 - .13, .13), (x, y1 - .10, .16), (x, y1 - .035, .16), (x, y1, .125), (x, y1, 0)]
    g.strip(S(s), S(-s), 'cream', False); g.poly(S(s)[::-1], 'cream'); g.poly(S(-s), 'cream'); return g, (w, h, 1)

def arch(w, y1, top, z, k=8): return [(-w / 2, 0, z), (w / 2, 0, z)] + [(w / 2 * math.cos(PI * i / k), y1 + (top - y1) * math.sin(PI * i / k), z) for i in range(k + 1)]
def door():
    g = Geo(); O, I, R, L = arch(1.62, 1.6, 2.42, 0), arch(1.5, 1.6, 2.36, .11), arch(1.2, 1.58, 2.2, .11), arch(1.2, 1.58, 2.2, .04)
    g.strip(O[1:] + O[:1], I[1:] + I[:1], 'cream', False); g.strip(I[1:] + I[:1], R[1:] + R[:1], 'cream', False); g.strip(R[1:] + R[:1], L[1:] + L[:1], 'cream', False); g.poly(L, 'tint')
    c = lambda r, z: [(r * math.cos(2 * PI * i / 10), 1.62 + r * math.sin(2 * PI * i / 10), z) for i in range(10)]
    g.strip(c(.36, .04), c(.32, .08), 'cream'); g.strip(c(.32, .08), c(.25, .08), 'cream'); g.poly(c(.25, .06), 'shine'); g.strip(c(.25, .08), c(.25, .06), 'cream')
    for y in (.32, .82): cbox(g, (0, y, .05), (.9, .34, .05), .02, 'tint_dark', 'z')
    cbox(g, (.46, 1.12, .09), (.1, .1, .1), .035, 'brass', 'z'); cbox(g, (0, .01, .3), (1.7, .1, .6), .035, 'stone', 'yz'); return g, (1, 1, 1)

def planter():
    """창문 밑 꽃 상자"""
    g = Geo(); cbox(g, (0, 0, .13), (1.5, .24, .26), .045, 'wood', 'z'); P, F = geodesic(1); rr = random.Random(5)
    for i in range(4):
        x = -.54 + i * .36; r = .19 + rr.random() * .03
        g.add([(x + v.x * r * 1.15, .16 + v.y * r * .85, .13 + v.z * r * .7) for v in P], F, 'leaf', nor=[tuple(v) for v in P])
    for i in range(6):
        x = -.6 + i * .24; y = .29 + (i % 2) * .05; z = .17 + (i % 3) * .04; r = .085
        g.add([(x + v.x * r, y + v.y * r * .8, z + v.z * r) for v in map(Vector, ((1, 0, 0), (0, 0, -1), (-1, 0, 0), (0, 0, 1), (0, 1, 0)))], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], 'tint')
    return g, (1, 1, 1)

# 옥상에 놓인 것 (부딪히는 상자: 1.7 x 1.2 x 1.5)
def tank():
    g = Geo(); lathe(g, [(.72, -.6), (.72, .34), (.76, .36), (.76, .46), (.70, .52), (.5, .6)], 14, 'metal', sx=1.1); lathe(g, [(.735, -.32), (.75, -.30), (.75, -.20), (.735, -.18)], 14, 'metal_dark', False, sx=1.1)
    lathe(g, [(.735, .06), (.75, .08), (.75, .18), (.735, .20)], 14, 'metal_dark', False, sx=1.1); return g, (1.7, 1.2, 1.5)
def room():
    g = Geo(); cbox(g, (0, -.08, 0), (1.5, 1.04, 1.32), .1, 'tint', 'yY'); cbox(g, (0, .52, 0), (1.7, .16, 1.5), .05, 'cream')
    cbox(g, (0, -.13, .67), (.74, .94, .08), .025, 'cream', 'yz'); cbox(g, (0, -.15, .70), (.56, .86, .06), .015, 'wood', 'yz'); cbox(g, (.18, -.14, .745), (.07, .07, .05), .02, 'brass', 'z'); return g, (1.7, 1.2, 1.5)
def vent():
    g = Geo(); cbox(g, (0, .06, 0), (1.62, 1.08, 1.36), .09, 'metal'); c = lambda r, z, x: [(x + r * math.cos(2 * PI * i / 12), .08 + r * math.sin(2 * PI * i / 12), z) for i in range(12)]
    for x in (-.38, .38): g.strip(c(.34, .67, x), c(.31, .72, x), 'metal_dark'); g.strip(c(.31, .72, x), c(.26, .72, x), 'metal_dark'); g.strip(c(.26, .72, x), c(.26, .69, x), 'metal_dark'); g.poly(c(.26, .69, x), 'dark'); cbox(g, (x, .08, .70), (.12, .12, .05), .03, 'metal', 'z')
    for x in (-.6, .6): cbox(g, (x, -.54, 0), (.16, .12, 1.3), 0, 'metal_dark', 'Yy')
    return g, (1.7, 1.2, 1.5)


# ---------- 나무, 바위, 꽃, 풀 ----------
def field(balls, p, k=8.):
    """공 여러 개를 부드럽게 이은 덩어리까지의 거리와 바깥 방향"""
    d = [((p - Vector(c)).length - r) for c, r in balls]; w = [math.exp(-k * x) for x in d]; n = Vector()
    for (c, r), x in zip(balls, w): n += (p - Vector(c)).normalized() * x
    return -math.log(sum(w)) / k, n.normalized(), max(w) / sum(w)      # 거리, 바깥 방향, 한 덩어리에만 가까운 정도(골짜기에서 작다)
def canopy(g, balls, o, f, lo, hi, dark, light):
    """잎 덩어리: 가운데 o 에서 사방으로 뻗어 덩어리 겉면에 닿는 점들. 아래는 어둡고 위는 밝다"""
    P, F = geodesic(f); o = Vector(o); V, N, C = [], [], []
    for d in P:
        t = 4.
        for _ in range(60):
            s = field(balls, o + d * t)[0]; t -= s * .6
            if abs(s) < 1e-4: break
        v = o + d * t; _, n, own = field(balls, v); V.append(tuple(v)); N.append(tuple(n)); k = smooth((v.y - lo) / (hi - lo)) * .55 + (n.y * .5 + .5) * .45; q = lerp(.80, 1., smooth((own - .45) / .4)); C.append([lerp(a, b, k) * q for a, b in zip(dark, light)])
    return g.add(V, F, 'white', C, N)
def trunk(g, y1, r0=.26, r1=.15, n=7, lean=(0, 0)):
    prof = [(r0 * 1.3, -.35), (r0, .32), (r1, y1)]; P, F, N, C = [], [], [], []
    for r, y in prof:
        for i in range(n): a = 2 * PI * i / n; P.append((r * math.sin(a) + lean[0] * y, y, r * math.cos(a) + lean[1] * y)); N.append((math.sin(a), .1, math.cos(a))); k = clamp(y / y1); C.append([lerp(a_, b_, k) for a_, b_ in zip((.33, .21, .14), (.47, .32, .22))])
    F = [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(len(prof) - 1) for i in range(n)]
    return g.add(P, F, 'white', C, N)
G_D, G_L = (.25, .52, .30), (.52, .80, .43)
ring = lambda n, d, y, r, a0=0., dy=0.: [((d * math.sin(a0 + 2 * PI * i / n), y + (dy if i % 2 else 0), d * math.cos(a0 + 2 * PI * i / n)), r) for i in range(n)]
def tree0():
    """둥근 나무"""
    g = Geo(); trunk(g, 2.6); canopy(g, [((0, 3.2, 0), 1.0)] + ring(5, .74, 2.82, .66, .3, .12) + ring(3, .50, 3.72, .60, .9) + [((0, 4.18, 0), .48)], (0, 3.25, 0), 4, 2.0, 4.7, G_D, G_L); return g
def tree1():
    """구름처럼 옆으로 퍼진 나무"""
    g = Geo(); trunk(g, 2.6, .24, .15, 7, (.03, 0)); canopy(g, [((0, 3.0, 0), .86), ((1.05, 2.82, .1), .70), ((-1.02, 2.88, -.2), .74), ((.42, 3.52, -.15), .72), ((-.45, 3.42, .12), .66), ((-.1, 2.8, .80), .60), ((.1, 2.86, -.82), .62)], (0, 3.0, 0), 4, 2.05, 4.2, (.30, .54, .28), (.66, .84, .42)); return g
def tree2():
    """층층이 둥근 바늘잎나무"""
    g = Geo(); trunk(g, 2.3, .23, .16); n = 10; prof = [(.35, 1.98), (.98, 1.92), (1.20, 2.10), (1.02, 2.46), (.66, 2.98), (.92, 3.08), (.86, 3.34), (.52, 3.86), (.68, 3.96), (.60, 4.22), (.30, 4.72), (0, 4.95)]
    P, N, C = [], [], []
    for j, (r, y) in enumerate(prof):
        a, b = prof[max(0, j - 1)], prof[min(len(prof) - 1, j + 1)]; t = Vector((b[0] - a[0], b[1] - a[1])).normalized(); nr, ny = t.y, -t.x; low = j in (0, 1, 5, 8)
        for i in range(n): q = 2 * PI * (i + (j % 2) * .5) / n; P.append((r * math.sin(q), y, r * math.cos(q))); N.append(tuple(Vector((nr * math.sin(q), ny + .15, nr * math.cos(q))).normalized())); k = clamp((y - 1.9) / 3) * .75 + (0 if low else .22); C.append([lerp(u, v, k) for u, v in zip((.20, .46, .32), (.44, .74, .47))])
    F = []
    for j in range(len(prof) - 1):
        for i in range(n):
            a, b, c, d = j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i
            if prof[j + 1][0] == 0: F.append([a, b, d])
            elif j % 2 == 0: F += [[a, b, d], [b, c, d]]
            else: F += [[a, b, c], [a, c, d]]
    return g.add(P, F, 'white', C, N)
def rock():
    """굴러떨어지는 돌: 반지름 1. 공을 평평하게 여러 번 잘라 낸 둥근 바윗돌"""
    g = Geo(); P, F = geodesic(3); rr = random.Random(11); cuts = [(Vector((rr.uniform(-1, 1), rr.uniform(-1, 1), rr.uniform(-1, 1))).normalized(), rr.uniform(.72, .86)) for _ in range(13)]; V, C = [], []
    for d in P:
        t = min([1.0] + [h / max(1e-3, d.dot(n)) for n, h in cuts if d.dot(n) > .05]); v = d * t; V.append(tuple(v)); k = .86 + .2 * (d.y * .5 + .5) + rr.uniform(-.03, .03); C.append([k, k, k])
    return g.add(V, F, 'white', C)
def blade(g, x, z, a, h, w, bend, c0, c1):
    ux, uz = math.cos(a), math.sin(a); P = [(x - ux * w, 0, z - uz * w), (x + ux * w, 0, z + uz * w), (x + uz * bend * .35 + ux * w * .7, h * .6, z - ux * bend * .35 + uz * w * .7), (x + uz * bend * .35 - ux * w * .7, h * .6, z - ux * bend * .35 - uz * w * .7), (x + uz * bend, h, z - ux * bend)]
    m = [lerp(a_, b_, .6) for a_, b_ in zip(c0, c1)]; g.add(P, [[0, 1, 2, 3], [3, 2, 4]], 'white', [c0, c0, m, m, c1], [(0, 1, 0)] * 5)
def grass():
    g = Geo(); rr = random.Random(3)
    for i in range(6): a = i * 1.05; blade(g, math.cos(a) * .1, math.sin(a) * .1, a + HP + rr.uniform(-.4, .4), rr.uniform(.26, .42), .05, rr.uniform(.08, .18), (.36, .56, .27), (.62, .80, .42))
    return g
def flower():
    g = Geo(); rr = random.Random(8)
    for i, (x, z, h) in enumerate(((0, .02, .44), (.2, -.1, .33), (-.17, -.08, .36))):
        blade(g, x, z, rr.uniform(0, 3), h, .022, .0, (.30, .52, .25), (.42, .64, .32)); r = .14; c = (x, h, z); n = 5; P = [(c[0], c[1] - .01, c[2])]; F = []
        for k in range(n * 2): a = PI * k / n; q = r if k % 2 == 0 else r * .55; P.append((c[0] + q * math.sin(a), c[1] + (.035 if k % 2 == 0 else .01), c[2] + q * math.cos(a))); F.append([0, 1 + k, 1 + (k + 1) % (2 * n)])
        g.add(P, F, 'tint', None, [(0, 1, 0)] * len(P)); q = .045; g.add([(c[0] + q, c[1] + .015, c[2]), (c[0], c[1] + .015, c[2] - q), (c[0] - q, c[1] + .015, c[2]), (c[0], c[1] + .015, c[2] + q), (c[0], c[1] + .05, c[2])], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], 'brass')
    for i in range(3): blade(g, rr.uniform(-.2, .2), rr.uniform(-.2, .2), rr.uniform(0, 3), rr.uniform(.16, .24), .045, .08, (.36, .56, .27), (.58, .77, .40))
    return g



# ---------- 구조 헬기 ----------
# 앞이 +x. 게임이 줄을 매다는 곳(0, -1.2, 0), 불빛 자리(1.6, -.95, 0)와 (-4.95, 1.6, 0), 날개 높이(1.25)는 예전 헬기와 같다.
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
def heli():
    g = Geo(); n = 16; S = [(-1.95, .30, .30, .28), (-1.62, .18, .62, .60), (-1.1, .06, .88, .86), (-.4, 0, .97, .96), (.5, 0, .97, .96), (1.15, -.04, .91, .90), (1.68, -.13, .73, .76), (2.02, -.21, .48, .52), (2.18, -.25, .22, .25)]
    side = lambda i: min(i, n - 1 - i)                       # 꼭대기에서 몇 칸 내려왔나(한 칸 22.5도)
    loft(g, S, n, lambda j, i: 'glass' if j >= 4 and side(i) < 5 else 'cream' if side(i) >= 6 else 'orange')
    f = lambda v: math.copysign(abs(v) ** (2 / 2.6), v); at = lambda x, a, o: (lambda k: (lambda q: (x, lerp(S[k][1], S[k + 1][1], q) + (lerp(S[k][2], S[k + 1][2], q) + o) * f(math.cos(a)), (lerp(S[k][3], S[k + 1][3], q) + o) * f(math.sin(a))))((x - S[k][0]) / (S[k + 1][0] - S[k][0])))(max(i for i in range(len(S) - 1) if S[i][0] <= x))
    L = [[at(x, 2 * PI * (i - 5) / n, o) for i in range(11)] for x, o in ((.40, -.01), (.43, .035), (.56, .035), (.60, -.01))]                    # 앞유리 테두리
    for a, b in zip(L, L[1:]): g.strip(a, b, 'cream', False)
    X = [.55, 1.15, 1.68, 2.02]; bar = lambda sg: [(lambda p: (p[0], p[1], sg * .05))(at(x, 0, .022)) for x in X]; g.strip(bar(1), bar(-1), 'cream', False)
    for sg in (1, -1):                                         # 옆 창문과 꼬리의 별
        q = lambda P: [(x * sg - .42, y + .24, z * sg) for x, y, z in P]; O, I, G_ = q(rrect(.96, .66, .2, 2, .84)), q(rrect(.88, .58, .17, 2, .985)), q(rrect(.70, .42, .11, 2, .985)); D = q(rrect(.70, .42, .11, 2, .955))
        g.strip(O, I, 'cream'); g.strip(I, G_, 'cream'); g.strip(G_, D, 'cream'); g.poly(D, 'glass')
        st = [(-4.86, 1.04, sg * .078)] + [((.19 if k % 2 == 0 else .085) * math.sin(PI * k / 5) * -sg - 4.86, 1.04 + (.19 if k % 2 == 0 else .085) * math.cos(PI * k / 5), sg * .078) for k in range(10)]; g.add(st, [[0, 1 + k, 1 + (k + 1) % 10] for k in range(10)], 'brass')
    cbox(g, (-.5, 1.0, 0), (1.5, .32, .84), .12, 'cream', 'y'); cbox(g, (-1.3, 1.02, 0), (.16, .16, .44), 0, 'dark', 'y'); lathe(g, [(.17, 1.1), (.11, 1.24)], 8, 'metal_dark', False, (0, 0))
    loft(g, [(-5.0, .43, .12, .11), (-4.05, .39, .16, .15), (-3.6, .37, .18, .17), (-1.55, .27, .36, .34)], 8, lambda j, i: 'cream' if j == 1 else 'orange', 2.2, False)
    plate(g, [(-5.06, .32), (-4.22, .44), (-4.62, 1.32), (-4.74, 1.50), (-4.96, 1.56), (-5.14, 1.48), (-5.16, 1.28)], .07, 'orange'); plate(g, [(-5.04, -.14), (-4.84, -.12), (-4.52, .36), (-5.0, .34)], .05, 'orange')
    cbox(g, (-4.12, .40, 0), (.46, .08, 1.7), .03, 'cream')
    for z in (-.82, .82):
        tube(g, [(-1.6, -1.15, z), (1.25, -1.15, z), (1.62, -1.07, z), (1.86, -.86, z)], .065, 6, 'metal_dark')
        for x in (-.85, .85): tube(g, [(x, -.70, z * .62), (x, -1.13, z)], .05, 5, 'metal_dark')
    cbox(g, (0, -1.07, 0), (.22, .28, .22), 0, 'metal_dark', 'Y'); return g
def heli_rotor():
    """큰 날개: 한가운데가 원점. 네 장, 끝은 밝은색"""
    g = Geo(); lathe(g, [(.22, -.10), (.22, .07), (.12, .15)], 8, 'metal_dark'); t = .03
    for k in range(4):
        c, s = [(1, 0), (0, 1), (-1, 0), (0, -1)][k]; R = lambda x, y, z: (x * c + z * s, y, -x * s + z * c)
        for O, m in ((((.15, .16), (3.7, .17), (3.7, -.17), (.15, -.16)), 'dark'), (((3.7, .17), (4.13, .17), (4.25, .07), (4.25, -.07), (4.13, -.17), (3.7, -.17)), 'cream')):
            a, b = [R(x, -t, z) for x, z in O], [R(x, t, z) for x, z in O]; g.strip(a, b, m); g.poly(b, m); g.poly(a[::-1], m)
    return g
def heli_tail():
    """꼬리 날개: z 를 축으로 돈다"""
    g = Geo(); cbox(g, (0, 0, -.02), (.15, .15, .2), .04, 'metal_dark')
    for k in range(2):
        a = [(-.5, -.055), (.5, -.055), (.5, .055), (-.5, .055)]; plate(g, a if k == 0 else [(-y, x) for x, y in a], .018, 'cream')
    return g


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
for fn in (wall, base, rim, tread, window, door, planter, tank, room, vent): g, s = fn(); make(fn.__name__, g, s)
for fn in (tree0, tree1, tree2, rock, grass, flower, heli, heli_rotor, heli_tail): make(fn.__name__, fn())
if arg('--save'): bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(arg('--save')))
for ob in ALL: ob.location = (0, 0, 0)
bpy.context.view_layer.update()
out = os.path.abspath(arg('--out', 'island.glb')); os.makedirs(os.path.dirname(out), exist_ok=True)
want = dict(filepath=out, export_format='GLB', export_apply=True, export_yup=True, export_normals=True, export_texcoords=False, export_extras=True, export_materials='EXPORT', export_vertex_color='ACTIVE', export_animations=False, export_skins=False, export_morph=False, export_cameras=False, export_lights=False)
have = bpy.ops.export_scene.gltf.get_rna_type().properties.keys(); res['skipped'] = [k for k in want if k not in have]
bpy.ops.export_scene.gltf(**{k: v for k, v in want.items() if k in have}); res['bytes'] = os.path.getsize(out); res['total'] = sum(res['tris'].values())
print('@@JSON@@' + json.dumps(res))
