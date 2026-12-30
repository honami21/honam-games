# -*- coding: utf-8 -*-
"""색칠 숨바꼭질: 종이 인형을 만드는 블렌더 스크립트.

  python run_in_blender.py --empty tools/hide/build_doll.py -- --out hide/doll.js [--save doll.blend]

- 인형은 한 장으로 이어진 납작한 종이다. 두께는 게임에서 준다. 관절에는 뼈 대신 "얼마나 따라 도는지"(0~1)를 꼭짓점마다 적어,
  팔다리가 어깨, 팔꿈치, 엉덩이, 무릎에서 고무 호스처럼 매끄럽게 휜다.
- 좌표는 게임과 같다: x 오른쪽, y 위(미터). 발바닥이 y 0. 팔과 다리를 조금 벌린 REST 자세로 만든다 (관절 자리는 hide/index.html 의 뼈대와 같아야 한다).
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'disaster'))
from shapes import *
from mathutils.geometry import delaunay_2d_cdt
from mathutils import Vector as V2

SH, EL, HIP, KN = (.20, .87), .15, (.13, .50), .15        # 어깨 자리, 어깨에서 팔꿈치까지, 엉덩이 자리, 엉덩이에서 무릎까지
ARM, LEG = 1.32, .22                                       # 만들 때 팔과 다리를 벌린 각도 (똑바로 아래가 0)
SPINE = .50                                                # 허리 높이
dirv = lambda a: (math.sin(a), -math.cos(a))
def capsule(p, a, b, ra, rb):
    """굵기가 달라지는 알약 모양까지의 거리"""
    dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy); px, py = p[0] - a[0], p[1] - a[1]; u, v = (px * dx + py * dy) / L, abs(px * dy - py * dx) / L; k = (ra - rb) / L; c = math.sqrt(1 - k * k); m = c * u - k * v
    if m <= 0: return math.hypot(u, v) - ra
    if m >= c * L: return math.hypot(u - L, v) - rb
    return v * c + u * k - ra
def ell(p, c, rx, ry, a=0.):
    """타원까지의 거리 (가까운 값)"""
    x, y = p[0] - c[0], p[1] - c[1]; ca, sa = math.cos(a), math.sin(a); x, y = x * ca + y * sa, -x * sa + y * ca; k0 = math.hypot(x / rx, y / ry); k1 = math.hypot(x / rx ** 2, y / ry ** 2); return k0 * (k0 - 1) / k1 if k1 > 1e-9 else -min(rx, ry)
def smin(a, b, k): h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25
def at(o, a, t, s=0.): d = dirv(a); return (o[0] + d[0] * t + d[1] * -s, o[1] + d[1] * t + d[0] * s)
def sdf(p):
    x, y = abs(p[0]), p[1]; p = (x, y)
    body = capsule(p, (0, .845), (0, .672), .188, .238)     # 몸통: 아래가 조금 통통하게
    head = ell(p, (0, 1.198), .306, .300)
    arm = smin(capsule(p, at(SH, ARM, -.02), at(SH, ARM, .27), .082, .070), ell(p, at(SH, ARM, .318), .100, .094, ARM - HP), .05)       # 팔과 벙어리장갑 손
    leg = smin(capsule(p, at(HIP, LEG, -.02), at(HIP, LEG, .33), .112, .098), ell(p, at(HIP, LEG, .392, .012), .134, .111, LEG), .05)   # 다리와 발
    return smin(smin(smin(body, head, .07), arm, .055), leg, .045)

# ---------- 윤곽: 거리 0 인 줄을 따라간다 ----------
def grad(p, e=1e-4): return ((sdf((p[0] + e, p[1])) - sdf((p[0] - e, p[1]))) / (2 * e), (sdf((p[0], p[1] + e)) - sdf((p[0], p[1] - e))) / (2 * e))
def snap(p):
    for _ in range(12):
        d = sdf(p); g = grad(p); l = math.hypot(*g) or 1; p = (p[0] - g[0] / l * d, p[1] - g[1] / l * d)
        if abs(d) < 1e-7: break
    return p
def outline():
    """오른쪽 반을 정수리에서 가랑이까지 걸어간 뒤 뒤집어 붙인다"""
    y = 1.6
    while sdf((0, y)) > 0: y -= .001
    p = snap((0, y)); P = [(0., p[1])]; step = .004; d = (1, 0)
    for _ in range(4000):
        g = grad(p); l = math.hypot(*g); t = (g[1] / l, -g[0] / l)                                # 시계 방향
        q = snap((p[0] + t[0] * step, p[1] + t[1] * step))
        if q[0] <= 0 and len(P) > 50: break
        P.append(q); p = q
    P.append((0., snap((1e-4, P[-1][1]))[1])); return P
def resample(P, f):
    """굽은 정도에 맞춰 고르게 다시 나눈다 (f: 자리마다 알맞은 간격)"""
    L = [0.]; W = [0.]
    for a, b in zip(P, P[1:]): s = math.dist(a, b); L.append(L[-1] + s); W.append(W[-1] + s / f(a))
    n = max(2, round(W[-1])); out = []; j = 0
    for i in range(n + 1):
        w = W[-1] * i / n
        while j < len(W) - 2 and W[j + 1] < w: j += 1
        t = (w - W[j]) / max(1e-9, W[j + 1] - W[j]); out.append(snap((lerp(P[j][0], P[j + 1][0], t), lerp(P[j][1], P[j + 1][1], t))) if 0 < i < n else P[0 if i == 0 else -1])
    return out
def curv(P):
    C = {}
    for i in range(len(P)): a, b, c = P[max(0, i - 6)], P[i], P[min(len(P) - 1, i + 6)]; u, v = (b[0] - a[0], b[1] - a[1]), (c[0] - b[0], c[1] - b[1]); C[P[i]] = abs(math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])) / max(1e-6, (math.hypot(*u) + math.hypot(*v)) / 2)
    return C
def dens(p):
    """관절 둘레는 휘어도 각지지 않게 더 촘촘히"""
    q = clamp(math.sqrt(8 * .0008 / max(1e-3, cv[p])), .018, .034); near = lambda o, r: math.dist((abs(p[0]), p[1]), o) < r
    return min(q, .0105) if near(SH, .17) else min(q, .0135) if near(at(SH, ARM, EL), .12) or near(HIP, .17) else q
raw = outline(); cv = curv(raw); half = resample(raw, dens); RIM = half + [(-x, y) for x, y in half[-2:0:-1]]
IN = []; g0 = .037; h0 = g0 * math.sqrt(3) / 2
for j in range(-2, 60):
    for i in range(-30, 31):
        p = ((i + (j % 2) * .5) * g0, .01 + j * h0)
        if sdf(p) < -.017: IN.append(p)
pts = RIM + IN; n = len(RIM); vv, ee, ff, ov, oe, of = delaunay_2d_cdt([V2(p) for p in pts], [(i, (i + 1) % n) for i in range(n)], [], 1, 1e-6); assert len(vv) == len(pts), (len(vv), len(pts), [ov[i] for i in range(len(vv)) if len(ov[i]) != 1][:9], [tuple(vv[i]) for i in range(len(vv)) if len(ov[i]) != 1][:9])
order = {o[0]: i for i, o in enumerate(ov)}; TRI = [[ov[i][0] for i in f] for f in ff]
def area2(t): a, b, c = (pts[i] for i in t); return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
TRI = [t if area2(t) > 0 else t[::-1] for t in TRI if abs(area2(t)) > 1e-8 and sdf((sum(pts[i][0] for i in t) / 3, sum(pts[i][1] for i in t) / 3)) < 1e-3]

# ---------- 관절을 따라 도는 정도 ----------
NB = [set() for _ in pts]
for t in TRI:
    for i in range(3): NB[t[i]].add(t[i - 1]); NB[t[i - 1]].add(t[i])
def spread(fix, it=1400):
    """정해 둔 0 과 1 사이를 이웃끼리 고르게 이어 준다 (열이 퍼지듯이)"""
    w = [fix(p) for p in pts]; free = [i for i, v in enumerate(w) if v is None]; w = [.5 if v is None else v for v in w]
    for _ in range(it):
        for i in free: w[i] += 1.6 * (sum(w[j] for j in NB[i]) / len(NB[i]) - w[i])
    return [clamp(v * .35 + smooth(v) * .65) for v in w]
def limb(o, a, side, one, zero):
    d = dirv(a)
    def fix(p):
        x = p[0] * side; u, v = x - o[0], p[1] - o[1]; t, s = u * d[0] + v * d[1], d[0] * v - d[1] * u
        return 0. if zero(x, p[1], t, s) else 1. if one(t, s) else None
    return spread(fix)
def bend(o, a, side, k, r):
    d = dirv(a); return [smooth(((p[0] * side - o[0]) * d[0] + (p[1] - o[1]) * d[1] - (k - r)) / (2 * r)) for p in pts]
SP = [smooth((p[1] - (SPINE - .07)) / .14) for p in pts]; W = [[SP[i], 0, 0, 0] for i in range(len(pts))]
for side, ka, kl in ((-1, 1, 3), (1, 2, 4)):
    A = limb(SH, ARM, side, lambda t, s: t > .125 and abs(s) < .16, lambda x, y, t, s: x < .10 or t < -.10 or s < -.25 or s > .15); A2 = bend(SH, ARM, side, EL, .085)
    L = limb(HIP, LEG, side, lambda t, s: t > .15, lambda x, y, t, s: x < .003 or y > .62); L2 = bend(HIP, LEG, side, KN, .075)
    for i in range(len(pts)):
        if A[i] > .002 and pts[i][0] * side > 0 and pts[i][1] > .56: W[i][1:] = [A[i], A2[i] * smooth(A[i] * 3 - 1), ka]
        elif L[i] > .002 and pts[i][0] * side > 0: W[i][1:] = [L[i], L2[i] * smooth(L[i] * 3 - 1), kl]

# ---------- 얼굴 ----------
def disc(cx, cy, rx, ry, k=14): return [(cx + rx * math.cos(2 * PI * i / k), cy + ry * math.sin(2 * PI * i / k)) for i in range(k)]
def ribbon(P, w):
    L, R = [], []
    for i, p in enumerate(P): a, b = P[max(0, i - 1)], P[min(len(P) - 1, i + 1)]; l = math.dist(a, b); t = ((b[0] - a[0]) / l, (b[1] - a[1]) / l); q = w * (.55 + .45 * math.sin(PI * i / (len(P) - 1))); L.append((p[0] - t[1] * q / 2, p[1] + t[0] * q / 2)); R.append((p[0] + t[1] * q / 2, p[1] - t[0] * q / 2))
    return R + L[::-1]
FACE = [('eye', disc(s * .102, 1.225, .037, .050, 18)) for s in (-1, 1)] + [('shine', disc(s * .102 - .012, 1.246, .012, .014, 10)) for s in (-1, 1)] + [('mouth', ribbon([(.062 * math.cos(a), 1.150 + .036 * math.sin(a)) for a in (lerp(1.12 * PI, 1.88 * PI, i / 10) for i in range(11))], .016))] + [('cheek', disc(s * .178, 1.158, .034, .022, 14)) for s in (-1, 1)]

r4 = lambda v: round(v * 10000) / 10000
if bpy is not None:
    me = bpy.data.meshes.new('doll'); me.from_pydata([(x, 0, y) for x, y in pts], [], TRI); me.update(); ob = bpy.data.objects.new('doll', me); bpy.context.scene.collection.objects.link(ob)
    for name, k in (('spine', 0), ('joint1', 1), ('joint2', 2)):
        vg = ob.vertex_groups.new(name=name)
        for i, w in enumerate(W):
            if w[k] > 0: vg.add([i], w[k], 'REPLACE')
    if arg('--save'): bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(arg('--save')))
out = os.path.abspath(arg('--out', 'doll.js')); J = lambda o: json.dumps(o, separators=(',', ':'))
q = lambda v: round(v * 5000)
open(out, 'w', encoding='utf-8', newline='\n').write('// 색칠 숨바꼭질: 한 장으로 이어진 종이 인형. tools/hide/build_doll.py 가 블렌더에서 만들어요 (직접 고치지 마세요)\n// p: 꼭짓점 [x, y] x 5000, rim: 앞에서부터 이 개수가 윤곽(시계 방향), t: 삼각형, w: [허리, 첫 관절, 둘째 관절] x 100 과 갈래(0 몸 1 왼팔 2 오른팔 3 왼다리 4 오른다리)\n'
    + 'export const DOLL = ' + J(dict(arm=ARM, leg=LEG, spine=SPINE, sh=SH, el=EL, hip=HIP, kn=KN, rim=n, p=[q(v) for p in pts for v in p], t=[i for t in TRI for i in t], w=[v for w in W for v in (round(w[0] * 100), round(w[1] * 100), round(w[2] * 100), w[3])], face=[[k, [q(v) for p in P for v in p]] for k, P in FACE])) + ';\n')
xs, ys = [p[0] for p in pts], [p[1] for p in pts]
print('@@JSON@@' + json.dumps(dict(ok=True, rim=n, verts=len(pts), tris=len(TRI), x=[r4(min(xs)), r4(max(xs))], y=[r4(min(ys)), r4(max(ys))], bytes=os.path.getsize(out))))
