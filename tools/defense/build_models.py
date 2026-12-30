# -*- coding: utf-8 -*-
"""얼음기지 방어전: 포탑 4종, 비행선 6종, 얼음 기지 맵의 모형을 만드는 블렌더 스크립트 (견본).

  uv venv -p 3.13 <폴더> && uv pip install -p <폴더> bpy==5.3.1
  <폴더>/bin/python tools/defense/build_models.py -- --out <임시>/kit.glb --pack defense/models/blend.json

- 좌표는 게임과 같다: x 오른쪽, y 위, z 앞(미터). 포탑·비행선은 +z 가 앞. 바닥(y = 0)이 눈밭 윗면이고, 땅 모형만 게임 높이 그대로다.
- 이름이 tint 로 시작하는 재질은 게임이 포탑 색(외형)으로 물들이고, glow 로 시작하는 재질은 스스로 빛난다. glow_tint 는 둘 다.
- 점마다 둘레가 가려진 정도(AO)를 재서 색에 곱해 둔다.
- shapes.py 는 tools/bomb/shapes.py 를 그대로 가져온 것.
"""
import math, os, random, sys
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shapes import *
from mathutils.bvhtree import BVHTree
import bpy
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
COL.update(tint='FFFFFF', tint_dark='B9B9C4', tint_lite='FFFFFF', glow='FFF0B0', glow_tint='FFFFFF', glow_core='FFFFFF', glow_red='FF5A48', glow_warm='FFCF6B', glow_cyan='6FF0FF',
           hull='E6EDF5', hull2='B4C2D6', steel='7F90AB', navy='34466A', deep='222F4C', gold='FFC23A', snow='F4F9FF', snow2='D3E2F4', rock='7F8FB0', rock2='66769A', ice='A6ECFF', ice2='E2F9FF', glass='3E86D8',
           fir='2F7F76', fir2='3F9A8A', bark='7A5546', orange='FF8A3D', red='E5533F', purple='7A5CE0', teal='2FB7A6', blue='3F8FE8', plum='4A3A78')
TAU = 2 * PI
def xf(g, i0, fn):
    for i in range(i0, len(g.v)): g.v[i] = tuple(fn(*g.v[i]))
def part(g, build, fn):
    """따로 만들어 옮기거나 돌려 붙이기 (거울처럼 뒤집는 변환은 쓰지 않는다)"""
    i0 = len(g.v); build(); xf(g, i0, fn)
def ry(a, dx=0, dy=0, dz=0): c, s = math.cos(a), math.sin(a); return lambda x, y, z: (x * c + z * s + dx, y + dy, -x * s + z * c + dz)
along = lambda ox=0, oy=0, oz=0: lambda x, y, z: (ox + x, oy - z, oz + y)          # 세로로 돌려 만든 것을 +z 로 눕힌다
def torus(g, R, r, m, n=20, k=7, y=0., off=(0, 0)):
    P = [(off[0] + (R + r * math.cos(b)) * math.sin(a), y + r * math.sin(b), off[1] + (R + r * math.cos(b)) * math.cos(a)) for a in (TAU * i / n for i in range(n)) for b in (TAU * j / k for j in range(k))]
    g.add(P, [[i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + (j + 1) % k, i * k + (j + 1) % k] for i in range(n) for j in range(k)], m)
def prof(g, P, n, m, turn=0., cap=True):
    """층마다 재질이 다른 회전체. P: (반지름, 높이), m: 층별 재질"""
    i0 = len(g.v)
    for (a, b), mm in zip(zip(P, P[1:]), m): lathe(g, [a, b], n, mm, False)
    if cap: r, y = P[-1]; g.poly([(r * math.sin(TAU * i / n), y, r * math.cos(TAU * i / n)) for i in range(n)], m[-1])
    if turn: xf(g, i0, ry(turn))
def crystal(g, c, r, h, m, tilt=(0, 0), n=6, m2=None):
    i0 = len(g.v); lathe(g, [(r * .62, 0), (r, h * .30), (r * .78, h * .72), (.004, h)], n, m, False)
    if m2:
        for k in range(len(g.f) - n * 3, len(g.f)):
            if k % 2: g.m[k] = m2
    xf(g, i0, lambda x, y, z: (c[0] + x + y * tilt[0], c[1] + y, c[2] + z + y * tilt[1]))
def barrel(g, x, y, z0, L, r, m='steel', tip='deep', n=10, collar='hull2'):
    """+z 로 뻗은 포신"""
    part(g, lambda: prof(g, [(r * 1.55, 0), (r * 1.55, L * .22), (r, L * .27), (r, L * .78), (r * 1.4, L * .80), (r * 1.4, L), (r * .8, L), (r * .8, L - .08)], n, [collar, collar, m, m, tip, tip, 'deep']), along(x, y, z0))
def rivets(g, R, y, n, r=.045, m='gold'):
    for i in range(n): a = TAU * (i + .5) / n; ball(g, (R * math.sin(a), y, R * math.cos(a)), r, r, r, m, 6, 4)

# ---------- 포탑 받침 (단계 1~5). 윗면 높이 DECK[단계] ----------
DECK = [0, .62, .86, 1.10, 1.34, 1.60]
def skirt(g, r):
    """받침에 쌓인 눈"""
    rr = random.Random(int(r * 100)); n = 18; q = [r + rr.uniform(-.05, .07) for _ in range(n)]
    A, B, C = ([(k * math.sin(TAU * i / n), y, k * math.cos(TAU * i / n)) for i in range(n) for k in [q[i] + d]] for d, y in ((.10, -.03), (.02, .09), (-.16, .15)))
    g.strip(A, B, 'snow'); g.strip(B, C, 'snow')
def base_pulse(lv):
    g = Geo(); H_ = DECK[lv]; skirt(g, .93); cbox(g, (0, .16, 0), (1.62, .36, 1.62), .12, 'navy', 'y')
    cbox(g, (0, (H_ + .2) / 2, 0), (1.16, H_ - .2, 1.16), .10, 'hull', 'y')
    for k in range(4):
        def side():
            cbox(g, (0, (H_ + .2) / 2 - .02, .60), (.46, H_ - .34, .10), .03, 'tint')
            if lv >= 2: cbox(g, (0, .42, .665), (.26, .10, .05), .015, 'glow_tint')
            if lv >= 3: cbox(g, (.60, (H_ + .1) / 2, .60), (.34, H_ - .02, .34), .07, 'steel', 'y'); cbox(g, (.60, H_ + .02, .60), (.40, .12, .40), .04, 'gold' if lv == 5 else 'tint')
        part(g, side, ry(k * HP))
    cbox(g, (0, H_ - .04, 0), (1.44, .16, 1.44), .06, 'navy'); prof(g, [(.62, H_ + .04), (.62, H_ + .10), (.50, H_ + .10)], 16, ['gold' if lv >= 4 else 'steel', 'steel']); return g
def base_arc(lv):
    g = Geo(); H_ = DECK[lv]; skirt(g, .92); prof(g, [(.86, -.02), (.86, .24), (.74, .34), (.50, .38), (.42, H_ - .12), (.66, H_), (.66, H_ + .08), (.58, H_ + .10)], 20, ['navy', 'navy', 'hull2', 'hull', 'hull', 'navy', 'navy'])
    for i in range(lv): torus(g, .56, .075, 'tint', 20, 7, .46 + i * (H_ - .58) / max(1, lv - 1) if lv > 1 else .48)
    n = 3 if lv < 3 else 4
    for k in range(n): part(g, lambda: (bars(g, (0, .20, .80), (0, H_ * .62, .46), .16, 'steel', .12), ball(g, (0, .28, .80), .12, .12, .12, 'gold' if lv == 5 else 'glow_tint', 8, 5)), ry(TAU * k / n + .4))
    return g
def base_rail(lv):
    g = Geo(); H_ = DECK[lv]; skirt(g, .95); prof(g, [(.92, -.02), (.92, .22), (.80, .32), (.70, .34), (.62, H_ - .16), (.80, H_ - .10), (.80, H_ + .04), (.72, H_ + .09)], 6, ['navy', 'navy', 'hull2', 'hull', 'steel', 'tint', 'tint', 'navy'][:7], PI / 6)
    for k in range(3 if lv < 3 else 6):
        def leg(): cbox(g, (0, .20, .86), (.34, .40, .28), .07, 'steel', 'y'); cbox(g, (0, .42, .84), (.22, .08, .18), .03, 'gold' if lv == 5 else 'tint'); bars(g, (0, .36, .78), (0, H_ * .8, .60), .16, 'hull2', .12)
        part(g, leg, ry(TAU * k / (3 if lv < 3 else 6)))
    prof(g, [(.56, H_ + .06), (.56, H_ + .13), (.46, H_ + .13)], 18, ['gold' if lv >= 4 else 'steel', 'steel']); return g
def base_ice(lv):
    g = Geo(); H_ = DECK[lv]; rr = random.Random(5); skirt(g, .93); n = 9; R = []
    for r, y in ((.90, -.04), (.84, H_ * .32), (.66, H_ * .62), (.70, H_ - .08), (.60, H_ + .04)): R.append([((r + rr.uniform(-.06, .06)) * math.sin(TAU * i / n), y + (rr.uniform(-.04, .04) if 0 < y < H_ - .1 else 0), (r + rr.uniform(-.06, .06)) * math.cos(TAU * i / n)) for i in range(n)])
    stack(g, R, [lambda i: ('rock', 'rock2', 'rock')[i % 3], lambda i: ('rock2', 'rock', 'rock')[i % 3], 'rock2', 'snow'], 'snow')
    for k in range(2 + lv):
        a = k * 2.4 + .5; s = .7 + .13 * (k % 3) + lv * .04; crystal(g, (.66 * math.sin(a), .02, .66 * math.cos(a)), .13 * s, .62 * s, 'tint', (.28 * math.sin(a), .28 * math.cos(a)), 6, 'tint_dark')
    torus(g, .54, .06, 'gold' if lv >= 4 else 'steel', 18, 6, H_ + .07); return g

# ---------- 포탑 머리 (y = 0 이 윗판). 포신은 _bar 로 나눠 반동을 준다 ----------
def head_pulse(lv, b):
    g, q = Geo(), Geo(); w = .92 + .05 * lv; h = .52 + .03 * lv
    prof(g, [(.44, 0), (.44, .12)], 16, ['navy']); cbox(g, (0, .10 + h / 2, -.10), (w, h, 1.02), .15, 'tint'); cbox(g, (0, .16 + h * .5, .36), (w * .74, h * .74, .26), .07, 'navy')
    cbox(g, (0, .12 + h, -.22), (w * .56, .14, .56), .05, 'hull'); cbox(g, (0, .14 + h * .55, -.66), (w * .7, h * .62, .22), .06, 'steel')
    for k in range(3): cbox(g, ((k - 1) * .2, .14 + h * .55, -.78), (.10, h * .4, .05), .01, 'deep')
    cbox(g, (0, .23 + h, -.05), (.30, .09, .10), .025, 'glow_cyan')
    for s in (-1, 1):
        x = s * (w / 2 + .05); cbox(g, (x, .10 + h * .5, -.14), (.16, h * .66, .72), .05, 'hull')
        if lv >= 3: part(g, lambda: prof(g, [(.20, -.22), (.25, -.18), (.25, .18), (.20, .22)], 12, ['gold' if lv == 5 else 'hull2', 'steel', 'gold' if lv == 5 else 'hull2']), along(s * (w / 2 + .20), .12 + h * .5, -.22))
        if lv >= 4: cbox(g, (s * w * .34, .20 + h, -.48), (.20, .22, .34), .05, 'gold' if lv == 5 else 'tint_dark')
    y = .14 + h * .5
    if b: barrel(q, 0, y, .40, 1.25 + .10 * lv, .15 + .012 * lv, 'hull2', 'gold' if lv == 5 else 'tint')
    else:
        n = [0, 1, 2, 3, 4, 4][lv]; xs = {1: [(0, 0)], 2: [(-.2, 0), (.2, 0)], 3: [(-.24, -.08), (0, .12), (.24, -.08)], 4: [(-.2, -.12), (.2, -.12), (-.2, .14), (.2, .14)]}[n]
        for x, dy in xs: barrel(q, x, y + dy, .42, .80 + .06 * lv, .115 if n == 1 else .09, 'steel', 'gold' if lv == 5 else 'deep')
    return g, q
def head_arc(lv, b):
    g = Geo(); r = .27 + .035 * lv; y = .52 + .05 * lv + r * .4
    prof(g, [(.40, 0), (.34, .14), (.16, .22), (.13, y - r * .7)], 14, ['navy', 'steel', 'hull2'])
    ball(g, (0, y, 0), r, r, r, 'glow_tint', 16, 10)
    n = 3 + (lv >= 3) + (lv >= 5)
    for k in range(n):
        a = TAU * k / n; f = lambda q, h_: (q * math.sin(a), h_, q * math.cos(a)); R = r + .17
        limb(g, [f(.24, .16), f(R * .95, y - r * .75), f(R * 1.06, y + .02), f(R * .72, y + r * .95), f(R * .40, y + r * 1.35)], [.085, .10, .085, .06, .03], 7, lambda j: 'gold' if lv == 5 and j > 3 else 'tint' if j > 2 else 'hull')
    for i in range(1 if lv < 4 else 2): torus(g, r + .10 + .16 * i, .035, 'steel' if not i else 'gold', 22, 6, y - .02)
    if b:
        R = .86 + .03 * lv; torus(g, R, .075, 'tint', 28, 7, y - .06); torus(g, R, .035, 'glow_tint', 28, 5, y + .03)
        for k in range(4): a = TAU * k / 4 + .4; bars(g, (.2 * math.sin(a), y - .3, .2 * math.cos(a)), (R * math.sin(a), y - .06, R * math.cos(a)), .07, 'steel')
    return g, None
def head_rail(lv, b):
    g, q = Geo(), Geo(); L = 1.05 + .13 * lv; h = .56 + .03 * lv; y = .16 + h * .5
    prof(g, [(.42, 0), (.42, .12)], 16, ['navy']); cbox(g, (0, y, -.20), (.80 + .03 * lv, h, 1.06), .14, 'hull'); cbox(g, (0, y + h * .44, -.24), (.46, .22, .82), .07, 'tint'); cbox(g, (0, y, -.80), (.60, h * .8, .26), .08, 'navy')
    for k in range(2 + min(lv, 3)): cbox(g, (0, y + .02, -.62 + k * .20), (.98 + .03 * lv, h * .56, .07), .02, 'steel')
    for s in (-1, 1): cbox(g, (s * (.45 + .015 * lv), y, .12), (.16, h * .72, .40), .05, 'tint_dark')
    if lv >= 4: cbox(g, (0, y + h * .5 + .20, -.36), (.16, .20, .46), .04, 'gold' if lv == 5 else 'steel'); disc(g, (0, y + h * .5 + .21, -.12), .07, 'glow_cyan', 10)
    if b:
        for k in range(3 if lv < 5 else 4):
            a = TAU * k / (3 if lv < 5 else 4) + (PI / 4 if lv == 5 else 0); X, Y = .26 * math.sin(a), .26 * math.cos(a); limb(q, [(X, y + Y, .30), (X * 1.05, y + Y * 1.05, .30 + L * .7), (X * .45, y + Y * .45, .42 + L)], [.10, .085, .035], 7, lambda j: 'gold' if lv == 5 and j > 2 else 'tint')
        part(q, lambda: prof(q, [(.11, 0), (.11, L * .82), (.02, L * .95)], 10, ['glow_tint', 'glow_core']), along(0, y, .28))
    else:
        for s in (-1, 1): cbox(q, (s * .20, y, .30 + L / 2), (.15, .30 + .015 * lv, L), .045, 'tint'); cbox(q, (s * .20, y, .34 + L), (.20, .38, .14), .04, 'gold' if lv == 5 else 'navy')
        cbox(q, (0, y, .28 + L * .46), (.14, .10, L * .90), .03, 'glow_tint')
        for k in range(2 + lv // 2): cbox(q, (0, y - .02, .42 + k * L * .26), (.54, .12, .10), .03, 'steel')
    return g, q
def head_ice(lv, b):
    g = Geo(); s = .82 + .075 * lv
    prof(g, [(.42, 0), (.36, .10), (.22, .14)], 12, ['navy', 'steel']); crystal(g, (0, .10, 0), .30 * s, 1.30 * s, 'tint', (0, 0), 6, 'tint_dark'); crystal(g, (0, .16, 0), .16 * s, .6 * s, 'glow_core', (0, 0), 6)
    n = [0, 3, 4, 5, 6, 6][lv]
    for k in range(n): a = TAU * k / n; crystal(g, (.24 * s * math.sin(a), .10, .24 * s * math.cos(a)), .13 * s, (.62 + .14 * (k % 2)) * s, 'tint_lite' if k % 2 else 'tint', (.42 * math.sin(a), .42 * math.cos(a)), 6, 'tint_dark')
    if lv >= 3:
        for k in range(3): a = TAU * k / 3 + .5; limb(g, [(.34 * math.sin(a), .04, .34 * math.cos(a)), (.52 * s * math.sin(a), .36, .52 * s * math.cos(a)), (.44 * s * math.sin(a), .70 * s, .44 * s * math.cos(a))], [.07, .06, .025], 6, 'gold' if lv == 5 else 'steel')
    if b:
        R = .80 + .03 * lv; torus(g, R, .05, 'hull', 24, 6, .46)
        for k in range(6): a = TAU * k / 6; c = (R * math.sin(a), .20, R * math.cos(a)); crystal(g, c, .10, .56, 'glow_tint', (0, 0), 6); bars(g, (.2 * math.sin(a), .2, .2 * math.cos(a)), (R * math.sin(a), .46, R * math.cos(a)), .05, 'steel')
    return g, None

# ---------- 비행선 (가운데가 0, 앞은 +z) ----------
def saucer(g, R, h, top, mid, bot, n=22):
    prof(g, [(R * .30, -h), (R * .62, -h * .8), (R * .94, -h * .22), (R, 0), (R * .94, h * .20), (R * .60, h * .52), (R * .46, h * .58)], n, [bot, bot, mid, mid, top, top]); g.poly([(R * .30 * math.sin(TAU * i / n), -h, R * .30 * math.cos(TAU * i / n)) for i in range(n)][::-1], 'glow_cyan')
def eye(g, c, r, m='glow_red'):
    """앞을 보는 외눈"""
    part(g, lambda: prof(g, [(r * 1.35, -.10), (r * 1.35, .02), (r * 1.05, .08), (r, .04)], 14, ['deep', 'steel', 'deep']), along(*c)); ball(g, (c[0], c[1], c[2] + .02), r, r, r * .7, m, 12, 6)
def enemy_n():
    g = Geo(); saucer(g, .80, .34, 'red', 'hull', 'steel'); ball(g, (0, .20, -.04), .40, .36, .40, lambda j: 'hull2' if j < 4 else 'glass', 16, 9); eye(g, (0, .24, .33), .17)
    for k in range(8): a = TAU * (k + .5) / 8; ball(g, (.78 * math.sin(a), .03, .78 * math.cos(a)), .065, .065, .065, 'glow_warm', 7, 4)
    limb(g, [(0, .5, -.1), (0, .74, -.16)], [.025, .02], 5, 'steel'); ball(g, (0, .78, -.16), .07, .07, .07, 'glow_red', 8, 5); return g
def enemy_s():
    g = Geo(); ball(g, (0, .02, 0), .40, .34, .40, lambda j: 'steel' if j < 3 else 'teal', 14, 8); eye(g, (0, .06, .32), .15, 'glow_warm')
    for s in (-1, 1): limb(g, [(s * .34, .06, 0), (s * .58, .16, -.06)], [.06, .05], 6, 'steel'); torus(g, .17, .04, 'hull', 12, 5, .20, (s * .62, -.06)); prof_(g, s * .62, -.06)
    return g
def prof_(g, x, z): cbox(g, (x, .20, z), (.30, .03, .06), 0, 'deep'); cbox(g, (x, .20, z), (.06, .03, .30), 0, 'deep')
def enemy_r():
    g = Geo(); i0 = len(g.v); loft(g, [(-.72, 0, .10, .14), (-.55, .02, .20, .26), (-.1, .03, .22, .30), (.35, 0, .14, .20), (.86, -.02, .03, .05)], 12, lambda j, i: 'hull' if i in (0, 11) else 'purple'); xf(g, i0, lambda x, y, z: (-z, y, x))
    g.poly([(.1 * math.sin(TAU * i / 8), .1 * math.cos(TAU * i / 8), -.73) for i in range(8)], 'glow_warm')
    for s in (-1, 1):
        O = [(.18, .30), (.86, -.62), (.84, -.80), (.18, -.48)] ; P = [(s * x, z) for x, z in O]; P = P if s > 0 else P[::-1]; A = [(x, -.03, z) for x, z in P]; B = [(x, .06, z) for x, z in P]; g.strip(A, B, 'hull'); g.poly(B, 'purple'); g.poly(A[::-1], 'steel')
        part(g, lambda: prof(g, [(.10, 0), (.13, .08), (.13, .40), (.08, .48)], 10, ['glow_warm', 'steel', 'steel']), along(s * .42, .04, -.80))
    ball(g, (0, .16, .12), .15, .12, .28, 'glow_cyan', 10, 6); return g
def enemy_p():
    g = Geo(); cbox(g, (0, .02, 0), (1.10, .52, 1.50), .18, 'steel'); cbox(g, (0, .32, -.10), (.80, .22, .92), .08, 'navy')
    for i, (z, w) in enumerate(((.52, 1.02), (.08, 1.24), (-.36, 1.24), (-.70, .96))): cbox(g, (0, .20 - .02 * i, z), (w, .42, .38), .10, 'orange' if i % 2 == 0 else 'hull2')
    for s in (-1, 1):
        cbox(g, (s * .70, -.06, 0), (.26, .40, 1.30), .10, 'navy')
        for z in (-.42, 0, .42): ball(g, (s * .84, -.02, z), .08, .08, .08, 'gold', 7, 4)
        spike(g, (s * .38, .06, .70), (s * .30, -.02, 1.12), .13, 'hull')
    eye(g, (0, .16, .68), .15); cbox(g, (0, -.28, 0), (.7, .08, 1.0), .03, 'glow_cyan'); return g
def enemy_f():
    g = Geo(); saucer(g, .62, .30, 'blue', 'hull', 'steel', 18); ball(g, (0, .16, -.02), .32, .28, .32, lambda j: 'hull2' if j < 4 else 'glass', 14, 8); eye(g, (0, .18, .26), .13, 'glow_warm')
    for k in range(4):
        a = TAU * (k + .5) / 4; x, z = .92 * math.sin(a), .92 * math.cos(a); bars(g, (x * .55, .02, z * .55), (x * .85, .10, z * .85), .09, 'steel'); torus(g, .27, .045, 'hull', 14, 5, .12, (x, z)); prof_2(g, x, z)
    return g
def prof_2(g, x, z): cbox(g, (x, .12, z), (.48, .03, .07), 0, 'deep'); cbox(g, (x, .12, z), (.07, .03, .48), 0, 'deep'); ball(g, (x, .14, z), .06, .06, .06, 'gold', 6, 4)
def enemy_b():
    """모선: 반지름 2.2"""
    g = Geo(); n = 28
    prof(g, [(.70, -.95), (1.10, -.80), (1.75, -.40), (2.15, -.10), (2.20, .02), (2.12, .16), (1.60, .38), (1.42, .40), (1.36, .66), (1.05, .84), (.92, .86)], n, ['navy', 'steel', 'plum', 'hull', 'hull', 'purple', 'deep', 'hull2', 'purple', 'navy'])
    g.poly([(.70 * math.sin(TAU * i / n), -.95, .70 * math.cos(TAU * i / n)) for i in range(n)][::-1], 'glow_cyan'); ball(g, (0, .84, 0), .74, .56, .74, lambda j: 'deep' if j < 5 else 'glow_cyan' if j == 5 else 'glass', 20, 10); torus(g, .78, .08, 'gold', 24, 6, .90)
    for k in range(14): a = TAU * (k + .5) / 14; ball(g, (2.14 * math.sin(a), .04, 2.14 * math.cos(a)), .10, .10, .10, 'glow_warm', 7, 4)
    for k in range(6):
        a = TAU * k / 6; part(g, lambda: (cbox(g, (0, .24, 1.80), (.50, .34, .66), .10, 'gold'), cbox(g, (0, .40, 1.62), (.30, .16, .40), .05, 'navy')), ry(a + TAU / 12))
    eye(g, (0, .40, 1.62), .34)
    for s in (-1, 1): barrel(g, s * .72, .08, 1.72, .80, .12, 'steel', 'glow_red'); limb(g, [(s * .5, 1.2, -.3), (s * .8, 1.75, -.5)], [.06, .035], 6, 'steel'); ball(g, (s * .82, 1.8, -.51), .11, .11, .11, 'glow_red', 8, 5)
    return g

# ---------- 얼음 기지 맵 ----------
PATHI = [(-4, 0), (0, 0), (16, 0), (16, 10), (4, 10), (4, 20), (24, 20), (24, 10), (34, 10)]      # sim.js 의 ice.path 에 앞뒤를 덧붙인 것
def rdist(x, z):
    """길 가운데 줄까지의 거리(네모꼴)"""
    return min(max(abs(x - clamp(x, min(a, c), max(a, c))), abs(z - clamp(z, min(b, d), max(b, d)))) for (a, b), (c, d) in zip(PATHI, PATHI[1:]))
def wave(x, z): return math.sin(x * .31 + z * .17 + 1) + math.sin(x * -.13 + z * .37 + 2.2) + .6 * math.sin(x * .71 - z * .53)
def lines(k, lo, hi):
    L = {round(p[k] + s * d, 3) for p in PATHI for s in (-1, 1) for d in (.74, .84, .98, 1.16)}; L = {v for v in L if lo < v < hi}
    for i in range(lo, hi + 1):
        if all(abs(i - v) > .3 for v in L): L.add(float(i))
    for i in range(1, 15): L |= {lo - round(i ** 1.75 * 1.6, 2), hi + round(i ** 1.75 * 1.6, 2)}
    return sorted(L)
def ground():
    g = Geo(); X, Z = lines(0, -14, 46), lines(1, -14, 34); rr = random.Random(3); V, C = [], []; a_, b_, c_ = lin('BFD6EF'), lin('E3EEFA'), lin('F6FAFF')
    for z in Z:
        for x in X:
            d = rdist(x, z); w = wave(x, z) / 2.6; far = max(0, -8 - x, x - 40, -10 - z, z - 30)
            y = -.02 if d < .78 else lerp(-.02, .17, .72) if d < .9 else .235 if d < 1.05 else .19
            jx = jz = 0
            if .8 < d < 1.3: jx, jz = rr.uniform(-.05, .05), rr.uniform(-.05, .05)
            if far: y += smooth(far / 26) * (2.2 + w * 2.4) * min(1, far / 8)
            if d < .78: y = -.25
            V.append((x + jx, y, z + jz)); k = clamp(.55 + .45 * w); q = [lerp(p, r, k) for p, r in zip(b_, c_)]
            if d < 1.0: q = a_
            C.append(q)
    n = len(X); F = [[j * n + i, (j + 1) * n + i, (j + 1) * n + i + 1, j * n + i + 1] for j in range(len(Z) - 1) for i in range(n - 1)]
    g.add(V, F, 'white', C); return g
def road():
    """얼음 길 (게임이 금 간 얼음 무늬를 입힌다)"""
    g = Geo()
    for (a, b), (c, d) in zip(PATHI, PATHI[1:]):
        x0, x1, z0, z1 = min(a, c) - .86, max(a, c) + .86, min(b, d) - .86, max(b, d) + .86
        if b == d: x0, x1 = (x0 + 1.72, x1) if a < c else (x0, x1 - 1.72)       # 겹치지 않게
        else: z0, z1 = (z0 + 1.72, z1) if b < d else (z0, z1 - 1.72)
        g.poly([(x0, 0, z1), (x1, 0, z1), (x1, 0, z0), (x0, 0, z0)], 'white')
    return g
def fir_(g, x, z, s, a, seed):
    rr = random.Random(seed); i0 = len(g.v); lathe(g, [(.13, -.05), (.10, .5)], 6, 'bark', False); n = 9
    for i, (r, y, h) in enumerate(((.70, .30, .74), (.56, .72, .68), (.41, 1.10, .62), (.25, 1.46, .56))):
        A = [((r * (1.10 if k % 2 else .84)) * math.sin(PI * k / n), y - (.07 if k % 2 else 0), (r * (1.10 if k % 2 else .84)) * math.cos(PI * k / n)) for k in range(2 * n)]
        B = [(p[0] * .46, y + h * .46, p[2] * .46) for p in A]; T = (0, y + h, 0); lo = [(p[0] * .2, y + .08, p[2] * .2) for p in A]
        g.strip(lo, A, 'fir'); g.strip(A, B, [('snow' if (k // 2 + i) % 3 else 'fir2') for k in range(2 * n)]); g.add(B + [T], [[k, (k + 1) % (2 * n), 2 * n] for k in range(2 * n)], 'snow')
    f = ry(a); xf(g, i0, lambda X, Y, Z: (lambda p: (x + p[0], p[1], z + p[2]))(f(X * s, Y * s, Z * s)))
def tree(): g = Geo(); fir_(g, 0, 0, .92, .2, 1); mound(g, 0, 0, .62, .14); return g
def tree_double(): g = Geo(); fir_(g, -.38, -.22, .88, .4, 2); fir_(g, .42, .28, .66, 1.4, 3); mound(g, -.3, -.2, .55, .13); mound(g, .42, .3, .45, .11); return g
def tree_quad():
    g = Geo()
    for i, (x, z, s) in enumerate(((-.46, -.44, .76), (.44, -.38, .62), (-.38, .46, .58), (.46, .44, .70))): fir_(g, x, z, s, i * 1.1, 4 + i); mound(g, x, z, .45, .11)
    return g
def mound(g, x, z, r, h):
    i0 = len(g.v); lathe(g, [(r, -.05), (r * .86, h * .5), (r * .5, h * .92), (.02, h)], 10, 'snow', False); xf(g, i0, lambda X, Y, Z: (X + x, Y, Z + z))
def boulder(g, x, z, r, h, seed, cap=True):
    rr = random.Random(seed); n = 7; R = []
    for q, y in ((1.0, -.08), (1.04, h * .30), (.80, h * .74), (.42, h)): R.append([(x + r * q * rr.uniform(.86, 1.12) * math.sin(TAU * i / n), y + rr.uniform(-.05, .05) * h, z + r * q * rr.uniform(.86, 1.12) * math.cos(TAU * i / n)) for i in range(n)])
    stack(g, R, [lambda i: ('rock', 'rock2')[i % 2], lambda i: ('rock2', 'rock', 'rock')[i % 3], 'snow'], 'snow')
def rock(): g = Geo(); boulder(g, -.16, -.10, .58, .80, 1); boulder(g, .48, .36, .32, .40, 2); boulder(g, -.44, .56, .22, .26, 3); mound(g, .1, .1, .8, .10); return g
def crystal_(): 
    g = Geo(); mound(g, 0, 0, .78, .14)
    for x, z, r, h, t in ((0, 0, .26, 1.45, (.04, .02)), (.30, .14, .18, .95, (.30, .10)), (-.30, .10, .19, 1.05, (-.26, .10)), (.06, -.32, .16, .80, (.05, -.30)), (.02, .38, .14, .55, (0, .4))): crystal(g, (x, .02, z), r, h, 'ice', t, 6, 'ice2')
    return g
def hill(): g = Geo(); boulder(g, -.2, -.24, .74, 1.05, 7); boulder(g, .46, .10, .50, .66, 8); mound(g, .1, .42, .62, .30); mound(g, -.5, .4, .4, .2); return g
def lamp():
    """길가 표시등"""
    g = Geo(); mound(g, 0, 0, .26, .10); prof(g, [(.10, -.05), (.07, .55)], 8, ['navy']); prof(g, [(.13, .52), (.13, .60)], 8, ['steel']); ball(g, (0, .68, 0), .13, .13, .13, 'glow_warm', 10, 6); return g
def peak():
    """둘레의 눈 덮인 산 (바닥 반지름 1, 높이 1)"""
    g = Geo(); rr = random.Random(11); n = 11; R = []
    for r, y in ((1, 0), (.74, .26), (.50, .52), (.27, .78)): R.append([(r * rr.uniform(.8, 1.18) * math.sin(TAU * i / n), y + rr.uniform(-.05, .05) * (y > 0), r * rr.uniform(.8, 1.18) * math.cos(TAU * i / n)) for i in range(n)])
    stack(g, R, ['snow2', lambda i: 'snow' if i % 3 else 'rock', lambda i: 'snow' if i % 4 else 'snow2']); g.add(R[-1] + [(0, 1, 0)], [[i, (i + 1) % n, n] for i in range(n)], 'snow'); return g
def cave():
    """비행선이 나오는 얼음 굴. 입구가 +x, 입구 바닥 가운데가 (0, 0)"""
    g = Geo(); 
    for x, z, r, h, s in ((-2.6, 0, 2.5, 4.3, 21), (-1.5, -2.5, 1.7, 2.9, 22), (-1.5, 2.5, 1.7, 2.7, 23), (-4.4, -1.8, 1.8, 2.6, 24), (-4.3, 1.9, 1.8, 2.4, 25)): boulder(g, x, z, r, h, s)
    A = [(0, z * 1.25, y) for y, z in ((0, 1), (1.3, 1), (2.0, .62), (2.3, 0), (2.0, -.62), (1.3, -1), (0, -1))]
    def ring(x, k): return [(x, y * k - .2, z * k) for _, z, y in A]
    a, b, c, d = ring(-.9, 1.30), ring(.42, 1.30), ring(.42, 1.0), ring(-.6, 1.0); g.strip(b, a, 'navy', False); g.strip(c, b, 'steel', False); g.strip(d, c, 'deep', False); g.poly(d[::-1], 'deep')
    for k in (1, 3, 5): x, y, z = b[k]; ball(g, (x + .04, y * .93, z * .9), .15, .15, .15, 'glow_red', 10, 6)
    for s in (-1, 1): crystal(g, (.2, -.1, s * 2.2), .32, 1.7, 'ice', (.12, s * .25), 6, 'ice2'); crystal(g, (.6, -.1, s * 2.55), .22, 1.0, 'ice', (.2, s * .2), 6, 'ice2')
    return g
def station():
    """지켜야 할 기지. 문이 -x 쪽, 바닥 가운데가 (0, 0), 높이 약 6"""
    g = Geo(); prof(g, [(2.75, -.1), (2.75, .34), (2.55, .48), (2.40, .48)], 8, ['navy', 'steel', 'hull2'], PI / 8)
    prof(g, [(2.05, .46), (2.05, 1.95), (1.86, 2.16), (1.86, 2.30), (1.60, 2.36)], 8, ['hull', 'hull', 'orange', 'navy'], PI / 8)
    for k in range(8):
        a = TAU * k / 8
        def side():
            cbox(g, (.0, 1.22, 1.93), (.20, 1.5, .16), .05, 'orange') if k % 2 else None
            if k != 6 and not k % 2: cbox(g, (0, 1.32, 1.90), (.84, .56, .12), .05, 'navy'); cbox(g, (0, 1.32, 1.95), (.66, .38, .08), .03, 'glow_warm')
        part(g, side, ry(a))
    part(g, lambda: (cbox(g, (0, .98, 2.02), (1.40, 1.30, .50), .14, 'navy', 'y'), cbox(g, (0, .92, 2.26), (.96, 1.0, .08), .03, 'steel', 'y'), cbox(g, (0, .92, 2.31), (.10, .92, .03), 0, 'glow_cyan'), cbox(g, (0, 1.76, 2.16), (1.0, .16, .30), .05, 'gold')), ry(-HP))
    prof(g, [(1.30, 2.30), (1.30, 2.62), (1.22, 2.70)], 20, ['navy', 'hull2']); ball(g, (0, 2.66, 0), 1.18, 1.10, 1.18, lambda j: 'hull' if j < 7 else 'snow', 20, 10); torus(g, 1.17, .07, 'orange', 24, 6, 2.80)
    for k in range(6): part(g, lambda: cbox(g, (0, 3.02, 1.06), (.44, .30, .14), .05, 'glow_cyan'), ry(TAU * k / 6 + .52))
    prof(g, [(.34, 3.70), (.28, 3.92), (.09, 3.98), (.06, 5.25)], 10, ['navy', 'steel', 'hull2'])
    for y, w in ((4.35, .8), (4.75, .56)): cbox(g, (0, y, 0), (w, .07, .07), .02, 'steel'); cbox(g, (0, y, 0), (.07, .07, w), .02, 'steel')
    def dish():
        i0 = len(g.v); prof(g, [(.10, 0), (.55, .12), (.86, .38), (.92, .54), (.84, .52), (.50, .24), (.06, .14)], 18, ['hull2', 'hull2', 'hull2', 'orange', 'hull', 'hull']); limb(g, [(0, .12, 0), (0, .66, 0)], [.03, .03], 6, 'steel'); ball(g, (0, .72, 0), .09, .09, .09, 'glow_red', 8, 5)
        c, s = math.cos(.75), math.sin(.75); xf(g, i0, lambda x, y, z: (x, y * c - z * s, y * s + z * c)); xf(g, i0, ry(-.7, -1.5, 2.95, 1.35))
    dish(); limb(g, [(-1.36, 2.2, 1.2), (-1.5, 2.98, 1.35)], [.13, .09], 8, 'steel')
    for k, (x, z) in enumerate(((1.9, 1.9), (1.95, -1.9), (-1.9, -1.95))): prof_at(g, x, z)
    n = 16; A = [((2.05 + .05 * math.sin(i * 5)) * .92 * math.sin(TAU * i / n), 2.31, (2.05 + .05 * math.sin(i * 5)) * .92 * math.cos(TAU * i / n)) for i in range(n)]; B = [(p[0] * .74, 2.47, p[2] * .74) for p in A]; g.strip(A, B, 'snow'); g.poly(B, 'snow'); return g
def prof_at(g, x, z):
    """둘레의 연료통"""
    i0 = len(g.v); prof(g, [(.40, 0), (.44, .08), (.44, 1.15), (.30, 1.36), (.10, 1.42)], 12, ['navy', 'hull', 'orange', 'snow']); torus(g, .45, .04, 'steel', 14, 5, .55); xf(g, i0, lambda a, b, c: (a + x, b + .3, c + z))
def crates():
    g = Geo(); 
    def one(x, y, z, s, a, m): part(g, lambda: (cbox(g, (0, s / 2, 0), (s, s, s), .05, m), cbox(g, (0, s / 2, 0), (s * 1.04, s * .16, s * 1.04), .02, 'navy'), cbox(g, (0, s + .02, 0), (s * .84, .08, s * .84), .03, 'snow')), ry(a, x, y, z))
    one(-.4, 0, 0, .72, .2, 'orange'); one(.45, 0, .2, .62, -.3, 'hull2'); one(0, 0, -.62, .55, .6, 'blue'); return g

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
    for i, v in enumerate(vs):
        if N[i].length < 1e-9: continue
        n = N[i].normalized(); hit = 0.
        for d in D:
            d = (d + n * 1.02).normalized(); r = T.ray_cast(v + n * .012 + d * .004, d, dist)
            if r[0]: hit += 1 - .5 * r[3] / dist
        k = lerp(1, lo, clamp(hit / rays * 1.25)); g.c[i] = [c * k for c in g.c.get(i, (1, 1, 1))]
def put(name, g, d=.7, lo=.5, sharp=38):
    if d: shade_ao(g, d, lo)
    make(name, g, None, sharp)
HEADS = dict(pulse=head_pulse, arc=head_arc, rail=head_rail, ice=head_ice); BASES = dict(pulse=base_pulse, arc=base_arc, rail=base_rail, ice=base_ice)
for k in HEADS:
    for lv in range(1, 6):
        put(f'{k}_base{lv}', BASES[k](lv))
        for b in ('',) if lv < 3 else ('', 'b'):
            g, q = HEADS[k](lv, bool(b)); put(f'{k}_head{lv}{b}', g, .7, .78 if k == 'ice' else .5)
            if q: put(f'{k}_bar{lv}{b}', q)
for f in (enemy_n, enemy_s, enemy_r, enemy_p, enemy_f): put(f.__name__, f())
put('enemy_b', enemy_b(), 1.2); put('ground', ground(), 0, sharp=60); put('road', road(), 0)
for n, f in (('tree', tree), ('tree-double', tree_double), ('tree-quad', tree_quad), ('rock', rock), ('crystal', crystal_), ('hill', hill)): put('deco_' + n, f(), .5, .8 if n == 'crystal' else .55)
put('lamp', lamp()); put('peak', peak(), 0, sharp=20); put('cave', cave(), 1.5); put('station', station(), 1.2); put('crates', crates())
export()
