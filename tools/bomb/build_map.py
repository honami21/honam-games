# -*- coding: utf-8 -*-
"""폭탄돌리기: 광장과 네 가지 맵(용암 바닥, 이층 나무 마당, 기둥 마당, 얼음판)의 겉모습을 만드는 블렌더 스크립트.

블렌더 스킬 실행기로 돌리거나(블렌더 5.2 이상), 블렌더 없이 파이썬 3.13 에 pip 로 bpy 를 깔아서 돌린다:
  python run_in_blender.py --empty tools/bomb/build_map.py -- --out <임시>/map.glb --pack bomb/models/map.json [--save map.blend]
  uv venv -p 3.13 <폴더> && uv pip install -p <폴더> bpy==5.3.1 && <폴더>/bin/python tools/bomb/build_map.py -- --out <임시>/map.glb --pack bomb/models/map.json

- 게임은 글자로 담은 map.json 을 읽는다(사이트가 .glb 는 압축하지 않지만 .json 은 압축해서 보낸다).
- 좌표는 게임과 같다: x 오른쪽, y 위, z 앞(미터). 바닥 윗면이 y = 0, 바깥 풀밭이 y = -1.6.
- 어디에 놓을지, 부딪히는 상자, 꺼지는 칸은 게임(bomb/shared.js, game.js, newmap.js)이 정한다. 여기서는 모양만 만든다.
- 이름이 tint 로 시작하는 재질은 게임이 놓을 때마다 색을 곱한다. glow 는 스스로 빛나고, lit 은 그늘에서도 색이 탁해지지 않을 만큼만 빛난다.
- shapes.py 는 tools/disaster/shapes.py 를 그대로 가져온 것.
"""
import math, os, random, sys
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shapes import *
import bpy
for o in list(bpy.data.objects): bpy.data.objects.remove(o)      # 처음부터 있는 상자·카메라·전등은 빼요 (pip 로 깐 bpy 는 비어 있지 않음)
COL.update(tint='FFFFFF', tint_dark='E2E0E8', tint_soft='FAFAFC', white='FFFFFF', cream='FFF3DC', peach='FFD9B8', pink='FFAFC4', rose='FF8FAB', mint='B2EBCF', sky='A9DBFF', lemon='FFE38A', lilac='D3C2FF',
           grass='A2E07F', grass_side='8AD070', stone='F6E3C8', wood='E3B07C', stem='74C463', glow='FFF3B8', soil='E8B98C',
           plank_gap='D9A66F', fur='E2B07E', cocoa='6B4A3A', carrot='FF9F55', ice0='CFEBFB', ice1='DDF3FE', lit_cream='FFF1D6', lit_lemon='FFD95E', lit_rose='FF86A6', lit_lilac='BFA6FF', lit_sky='86C9FF')
PASTEL = ('pink', 'lemon', 'mint', 'sky', 'lilac')
hexf = lambda h: tuple(lin(h))

# ---------- 용암 방 ----------
def tile():
    """꺼지는 칸: 3.9 x 0.4 x 4.1, 윗면 y = 0"""
    g = Geo(); w, d = 1.95, 2.05; R = lambda i, y, r: hring(w - i, -d + i, d - i, r, y, 2)
    stack(g, [R(.10, -.42, .26), R(0, -.32, .34), R(0, -.09, .34), R(.09, 0, .28)], ['tint_dark', 'tint_dark', 'tint_soft'])
    stack(g, [R(.09, 0, .28), R(.40, 0, .22), R(.46, -.035, .20)], ['tint', 'tint_dark'], 'tint_soft'); return g

def bank():
    """안전 띠 2 m: 2 x 3.2, 윗면 y = 0. +z 쪽이 용암"""
    g = Geo(); cbox(g, (0, -.27, -.2), (2, .5, 2.8), 0, ['grass_side'] * 6, 'xXyY'); g.poly([(-1, -.015, 1.2), (1, -.015, 1.2), (1, -.015, -1.6), (-1, -.015, -1.6)], 'grass')
    cbox(g, (0, -.85, 1.32), (2, .78, .5), .0, 'peach', 'xXzy'); cbox(g, (0, -.235, 1.32), (1.94, .49, .56), .07, 'tint', 'y'); return g

def planter():
    """몸을 숨기는 낮은 벽: 2.8 x 1.1 x 0.6 안에 드는 흰 화분과 꽃"""
    g = Geo(); cbox(g, (0, .36, 0), (2.72, .72, .52), .05, 'white', 'y'); cbox(g, (0, .74, 0), (2.8, .12, .6), .04, 'cream'); cbox(g, (0, .06, 0), (2.8, .12, .6), .03, 'cream', 'y')
    for s in (1, -1):
        for i in range(4):
            k = len(g.v); disc(g, (-.99 + i * .66, .39, .275), .19, PASTEL[i % 4], 10)
            if s < 0: flip(g, k)
    P, F = geodesic(1)
    for i in range(7):
        r = .23; x = -1.14 + i * .38; g.add([(x + v.x * r, .84 + v.y * .17, v.z * .25) for v in P], F, 'stem', nor=[tuple(v) for v in P])
    for i in range(12): bloom(g, (-1.24 + i * .225, 1.045 + (i % 3) * .025, (-.13, .12, 0)[i % 3]), .12, PASTEL[(i * 2) % 5])
    return g
def bloom(g, c, r, m, n=5, up_=(0, 1, 0)):
    """위를 보는 꽃 한 송이"""
    x, y, z = c; P = [(x, y - .02, z)] + [(x + (r if k % 2 == 0 else r * .52) * math.sin(PI * k / n), y + (.02 if k % 2 == 0 else 0), z + (r if k % 2 == 0 else r * .52) * math.cos(PI * k / n)) for k in range(n * 2)]
    g.add(P, [[0, 1 + k, 1 + (k + 1) % (2 * n)] for k in range(n * 2)], m, None, [up_] * len(P)); q = r * .36
    g.add([(x + q, y + .01, z), (x, y + .01, z - q), (x - q, y + .01, z), (x, y + .01, z + q), (x, y + .05, z)], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], 'lemon' if m != 'lemon' else 'white')

def curb():
    """방 둘레의 돌 턱 2 m. 위에 울타리가 선다"""
    g = Geo(); cbox(g, (0, -.86, 0), (2, 1.6, .44), 0, 'peach', 'xXyY'); cbox(g, (0, -.04, 0), (1.98, .22, .5), .06, 'cream', 'y'); return g

# ---------- 울타리와 산울타리 ----------
def fence():
    """흰 나무 울타리 2 m (x 방향)"""
    g = Geo(); t = .035
    for i in range(5):
        x = -.8 + i * .4; h = 1.12 + (.07 if i % 2 == 0 else 0); w = .125; plate(g, [(x - w, 0), (x + w, 0), (x + w, h - .16), (x + w * .5, h - .03), (x, h), (x - w * .5, h - .03), (x - w, h - .16)], t, 'white')
    for y in (.34, .80):
        for z in (-.062, .062): cbox(g, (0, y, z), (2, .11, .05), 0, 'cream', 'xX')
    return g
def post():
    g = Geo(); cbox(g, (0, .62, 0), (.24, 1.24, .24), .04, 'white', 'y'); cbox(g, (0, 1.27, 0), (.32, .08, .32), .025, 'cream'); ball(g, (0, 1.45, 0), .16, .16, .16, 'tint', 10, 6); return g
def fence0():
    """휴대폰에서 쓰는 가벼운 울타리 (모양은 같고 삼각형이 절반 아래)"""
    g = Geo(); t = .035
    for i in range(5):
        x = -.8 + i * .4; h = 1.12 + (.07 if i % 2 == 0 else 0); w = .125; k = h - .13; P = [(x - w, 0), (x + w, 0), (x + w, k), (x, h), (x - w, k)]
        g.poly([(a, b, t) for a, b in P], 'white'); g.poly([(a, b, -t) for a, b in P[::-1]], 'white')
        g.poly([(x + w, 0, t), (x + w, 0, -t), (x + w, k, -t), (x + w, k, t)], 'white'); g.poly([(x - w, 0, -t), (x - w, 0, t), (x - w, k, t), (x - w, k, -t)], 'white')
    for y in (.34, .80):
        a, b, z = y - .055, y + .055, .087; g.poly([(-1, a, z), (1, a, z), (1, b, z), (-1, b, z)], 'cream'); g.poly([(1, a, -z), (-1, a, -z), (-1, b, -z), (1, b, -z)], 'cream'); g.poly([(-1, b, z), (1, b, z), (1, b, -z), (-1, b, -z)], 'cream')
    return g
def post0():
    g = Geo(); cbox(g, (0, .62, 0), (.24, 1.24, .24), 0, 'white', 'yY'); cbox(g, (0, 1.27, 0), (.32, .08, .32), 0, 'cream'); ball(g, (0, 1.45, 0), .16, .16, .16, 'tint', 7, 4); return g
def hedge(lo='6FC46A', hi='B4EA8C', pal=PASTEL, snow=False, lite=False):
    """산울타리 4 m: 안쪽(+z)에서만 보이는 껍데기. 카메라가 방 밖으로 나가면 저절로 안 보인다. lite: 휴대폰용"""
    g = Geo(); rr = random.Random(4); nx, na = ((12, 6) if snow else (8, 5)) if lite else (16, 7); V, C = [], []; d0, d1 = hexf(lo), hexf(hi)
    top = lambda x: 2.05 + .17 * math.cos(x * PI) + .08 * math.cos(x * PI / 2)
    for j in range(na + 1):
        for i in range(nx + 1):
            x = -2 + 4 * i / nx; a = j / na; H = top(x)
            if a < .5: y, z = lerp(-.3, H - .55, a * 2), .42
            else: b = (a - .5) * 2 * HP; y, z = H - .55 + .55 * math.sin(b), .42 * math.cos(b)
            bump = .09 * math.sin(x * PI * 1.5 + j * 1.9) * math.cos(j * 1.3 + x * PI) ; V.append((x, y, z + bump * (1 if j < na else 0))); k = clamp((y + .2) / 2.3); c = [lerp(p, q, k * .8 + .2 * (bump / .09 * .5 + .5)) for p, q in zip(d0, d1)]; w = smooth((y - H + .62 + .16 * math.sin(x * PI * 1.25)) / .22) if snow else 0; C.append([lerp(p, 1, w) for p in c])
    g.add(V, [[j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i] for j in range(na) for i in range(nx)], 'white', C)
    for i in range(9):                                        # 앞을 보는 꽃
        x, y = -1.8 + i * .45, 1.42 + rr.uniform(-.15, .35); r = .13; z = .53; m = pal[(i * 3) % len(pal)]
        if lite: g.poly([(x + r * math.cos(PI * (k * .4 + .1)), y + r * math.sin(PI * (k * .4 + .1)), z) for k in range(5)], m); q = .045; g.poly([(x - q, y - q, z + .02), (x + q, y - q, z + .02), (x + q, y + q, z + .02), (x - q, y + q, z + .02)], 'lemon' if m != 'lemon' else 'white'); continue
        P = [(x, y, z + .03)] + [(x + (r if k % 2 == 0 else r * .5) * math.cos(PI * k / 5), y + (r if k % 2 == 0 else r * .5) * math.sin(PI * k / 5), z) for k in range(10)]
        g.add(P, [[0, 1 + k, 1 + (k + 1) % 10] for k in range(10)], m, None, [(0, .3, .95)] * 11); q = .045; g.poly([(x - q, y - q, z + .045), (x + q, y - q, z + .045), (x + q, y + q, z + .045), (x - q, y + q, z + .045)], 'lemon' if m != 'lemon' else 'white')
    return g

# ---------- 바닥 조각과 함께 쓰는 도구 ----------
def board(g, x0, x1, z0, z1, y, col, b=.035, side=0., dark=.86):
    """위를 보는 널빤지 한 장: 윗면, 깎은 모서리, 그 아래로 side 만큼의 옆면. col 은 색(선형) 또는 재질 이름"""
    ring = lambda i, h: [(x0 + i, h, z1 - i), (x1 - i, h, z1 - i), (x1 - i, h, z0 + i), (x0 + i, h, z0 + i)]
    L = ([ring(0, y - b - side)] if side else []) + [ring(0, y - b), ring(b, y)]; n = len(L); P = [p for r in L for p in r]
    F = [[(n - 1) * 4 + i for i in range(4)]] + [[j * 4 + i, j * 4 + (i + 1) % 4, (j + 1) * 4 + (i + 1) % 4, (j + 1) * 4 + i] for j in range(n - 1) for i in range(4)]
    if isinstance(col, str): g.add(P, F, [col] + ['tint_dark' if col == 'tint' else col] * (len(F) - 1))
    else: g.add(P, F, 'white', [[c * dark for c in col]] * (4 * (n - 1)) + [col] * 4)
def under(g, x0, x1, z0, z1, y, col): g.add([(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], [[0, 1, 2, 3]], 'white', [col] * 4)      # 아래를 보는 면
def star(r, n=5, q=.5, a0=0.): return [((r if k % 2 == 0 else r * q) * math.sin(a0 + PI * k / n), (r if k % 2 == 0 else r * q) * math.cos(a0 + PI * k / n)) for k in range(2 * n)][::-1]
HEART = [(0, -.92), (.55, -.38), (.92, .12), (.86, .56), (.52, .78), (.18, .68), (0, .42), (-.18, .68), (-.52, .78), (-.86, .56), (-.92, .12), (-.55, -.38)]
def fan(g, c, O, m, z=0.):
    """앞(+z)을 보는 납작한 무늬. O 는 가운데에서 다 보이는 반시계 방향 윤곽"""
    x, y, z0 = c; g.add([(x, y, z0 + z)] + [(x + u, y + v, z0) for u, v in O], [[0, 1 + k, 1 + (k + 1) % len(O)] for k in range(len(O))], m, None, [(0, 0, 1)] * (len(O) + 1))
def turn(g, i0, q):
    """i0 번째 점부터 y 축으로 90도씩 q 번 돌린다"""
    for i in range(i0, len(g.v)):
        x, y, z = g.v[i]; n = g.n.get(i)
        for _ in range(q): x, z = z, -x; n = n and (n[2], n[1], -n[0])
        g.v[i] = (x, y, z)
        if n: g.n[i] = n
def ptile():
    """2 m 바닥돌 (기둥 마당, 얼음판): 윗면 y = 0"""
    g = Geo(); stack(g, [hring(.975, -.975, .975, .22, -.055, 2), hring(.925, -.925, .925, .18, 0, 2)], ['tint_dark'], 'tint'); return g
def inlay():
    """바닥돌에 박힌 꽃무늬 (거의 평평하다)"""
    g = Geo()
    for k in range(5): a = 2 * PI * k / 5; g.poly([(r * math.sin(a) + t * math.cos(a), .008, r * math.cos(a) - t * math.sin(a)) for r, t in ((.12, 0), (.30, -.19), (.52, -.17), (.62, 0), (.52, .17), (.30, .19))], 'tint')
    g.poly([(.17 * math.sin(2 * PI * k / 8), .013, .17 * math.cos(2 * PI * k / 8)) for k in range(8)], 'lemon'); return g

# ---------- 이층 나무 마당 ----------
HONEY = [hexf(c) for c in ('F5D19D', 'F2CA94', 'F8DAAC', 'F1C78F')]; CARAMEL = [hexf(c) for c in ('EDB87E', 'E7AD70', 'F1C28B', 'E9B377')]
def wfloor():
    """마당 바닥 4 x 4 m: 널 다섯 장. 윗면 y = 0"""
    g = Geo(); g.poly([(-2, -.06, 2), (2, -.06, 2), (2, -.06, -2), (-2, -.06, -2)], 'plank_gap')
    for i in range(5): board(g, -1.985, 1.985, -2 + i * .8 + .018, -1.2 + i * .8 - .018, 0, HONEY[(i * 3 + i // 2) % 4], .045)
    return g
def wplat():
    """높은 마루 2 x 2 m, 두께 .35. 밑에서 보면 받침목이 보인다"""
    g = Geo(); under(g, -1, 1, -1, 1, -.1, hexf('DDA66C')); g.poly([(-1, -.05, 1), (1, -.05, 1), (1, -.05, -1), (-1, -.05, -1)], 'plank_gap')
    for i in range(4): board(g, -1 + i * .5 + .012, -.5 + i * .5 - .012, -1, 1, 0, CARAMEL[(i * 3 + i // 2) % 4], .03)
    for z in (-.5, .5): cbox(g, (0, -.22, z), (2, .25, .16), 0, 'cream', 'xXY')
    return g
def wedge():
    """마루 가장자리 2 m (x 방향): 색 테두리와 삼각 깃발. z = 0 이 바깥면"""
    g = Geo(); cbox(g, (0, -.167, -.09), (2, .365, .18), .035, 'tint', 'xX')
    for i in range(5): x = -.8 + i * .4; g.add([(x - .17, .0, .014), (x + .17, .0, .014), (x, -.30, .014)], [[0, 2, 1]], 'lemon' if i % 2 else 'white', None, [(0, .2, 1)] * 3)
    return g
def wbridge():
    """다리 1 m (x 방향), 너비 1.8, 두께 .35"""
    g = Geo(); under(g, -.5, .5, -.9, .9, -.1, hexf('DDA66C'))
    for i in range(2): board(g, -.5 + i * .5 + .02, i * .5 - .02, -.9, .9, 0, CARAMEL[(i * 2 + 1) % 4], .035, .06)
    for s in (-1, 1): cbox(g, (0, -.22, s * .80), (1, .26, .14), 0, 'tint', 'xXY')
    return g
def wpost():
    """마루를 받치는 기둥: 높이 2.05"""
    g = Geo(); lathe(g, [(.21, 0), (.21, .10), (.12, .17)], 8, 'cream', False); lathe(g, [(.105, .1), (.105, 1.78)], 8, 'white', False); lathe(g, [(.11, 1.0), (.145, 1.04), (.145, 1.12), (.11, 1.16)], 8, 'tint', False); lathe(g, [(.105, 1.78), (.24, 1.96), (.24, 2.05)], 8, 'cream', False); return g
def wtread():
    """계단 한 칸의 디딤판: 1 x .75 (늘려 쓴다). 윗면 y = 0"""
    g = Geo(); board(g, -.5, .5, -.375, .375, 0, 'tint', .03, .09); return g
def wriser():
    """계단 한 칸의 몸통: 1 x 1 x .75 (높이도 늘려 쓴다)"""
    g = Geo(); a, b = hexf('E9BE8A'), hexf('F8DDB4'); x, z = .488, .36; O = [(x, z), (x, -z), (-x, -z), (-x, z)]
    for i in range(4): p, q = O[i], O[(i + 1) % 4]; g.add([(p[0], 0, p[1]), (q[0], 0, q[1]), (q[0], 1, q[1]), (p[0], 1, p[1])], [[0, 1, 2, 3]], 'white', [a, a, b, b])
    return g
def crate():
    """뛰어오르는 선물 상자: 1.8 x 1 x 1.8"""
    g = Geo(); cbox(g, (0, .40, 0), (1.70, .80, 1.70), .06, 'tint', 'yY'); cbox(g, (0, .89, 0), (1.8, .21, 1.8), .05, 'tint'); r = .17
    for q in range(4):
        k = len(g.v); fan(g, (0, .39, .862), [(-r, -.38), (r, -.38), (r, .38), (-r, .38)], 'cream'); fan(g, (0, .89, .908), [(-r, -.10), (r, -.10), (r, .10), (-r, .10)], 'cream'); fan(g, (.52, .38, .856), star(.17), 'white'); fan(g, (-.52, .38, .856), star(.17), 'white'); turn(g, k, q)
    for a, b in ((r, .87), (.87, r)): g.poly([(-a, 1.0 if a < b else 1.002, b), (a, 1.0 if a < b else 1.002, b), (a, 1.0 if a < b else 1.002, -b), (-a, 1.0 if a < b else 1.002, -b)], 'cream')
    return g

# ---------- 기둥 마당 ----------
def toy():
    """장난감 블록 2.2 x 2 x 2.2: 두 개를 쌓아 기둥 하나. 네 면에 별, 하트, 꽃, 달"""
    g = Geo(); cbox(g, (0, 1, 0), (2.2, 2, 2.2), .13, 'tint'); O = rrect(1.5, 1.36, .22, 2, 0)
    PIC = [('star', 'lit_lemon'), ('heart', 'lit_rose'), ('flower', 'lit_lilac'), ('moon', 'lit_sky')]
    for q, (n, m) in enumerate(PIC):
        k = len(g.v); P = [(x, y + 1) for x, y, _ in O]; I = [(x * .95, 1 + y * .945) for x, y, _ in O]; g.strip([(x, y, 1.098) for x, y in P], [(x, y, 1.118) for x, y in I], 'cream'); fan(g, (0, 1, 1.118), [(x, y - 1) for x, y in I], 'lit_cream'); z = 1.122
        if n == 'star': fan(g, (0, .98, z), star(.52, 5, .52), m, .03)
        elif n == 'heart': fan(g, (0, 1.02, z), [(x * .50, y * .50) for x, y in HEART], m, .03)
        elif n == 'flower':
            for i in range(5): a = 2 * PI * i / 5; fan(g, (.27 * math.sin(a), 1 + .27 * math.cos(a), z), [(.19 * math.cos(PI * j / 4), .19 * math.sin(PI * j / 4)) for j in range(8)], m)
            fan(g, (0, 1, z + .012), [(.17 * math.cos(PI * j / 4), .17 * math.sin(PI * j / 4)) for j in range(8)], 'lit_lemon')
        else:
            A = [(.46 * math.cos(a), .46 * math.sin(a)) for a in (lerp(.95, 2 * PI - .95, j / 9) for j in range(10))]; B = [(.20 + .40 * math.cos(a), .40 * math.sin(a)) for a in (lerp(1.30, 2 * PI - 1.30, j / 9) for j in range(10))]; g.add([(x - .02, 1 + y, z) for x, y in A] + [(x - .02, 1 + y, z) for x, y in B], [[j, j + 1, 11 + j, 10 + j] for j in range(9)], m, None, [(0, 0, 1)] * 20)
        turn(g, k, q)
    return g
def bear():
    """블록 위에 앉은 곰 인형: 높이 1.25, 앞(+z)을 본다"""
    g = Geo(); f = lambda c, r, m, n=10, k=6: ball(g, c, *(r if isinstance(r, tuple) else (r, r, r)), m, n, k)
    f((0, .40, 0), (.38, .42, .34), 'fur'); f((0, .37, .13), (.26, .29, .24), 'cream'); f((0, .98, .03), (.36, .32, .33), 'fur'); f((0, .90, .28), (.17, .13, .13), 'cream', 8, 5); f((0, .955, .405), (.055, .04, .035), 'cocoa', 6, 4)
    for s in (-1, 1):
        f((s * .27, 1.24, 0), (.13, .13, .08), 'fur', 8, 5); f((s * .27, 1.24, .05), (.075, .075, .05), 'pink', 6, 4); f((s * .14, 1.03, .335), (.038, .05, .03), 'cocoa', 6, 4); f((s * .37, .50, .12), (.13, .24, .14), 'fur', 8, 5); f((s * .24, .13, .34), (.15, .14, .25), 'fur', 8, 5); f((s * .24, .15, .57), (.095, .095, .04), 'pink', 8, 4)
        g.add([(0, .70, .33), (s * .20, .80, .31), (s * .20, .60, .31)], [[0, 2, 1] if s > 0 else [0, 1, 2]], 'tint', None, [(0, 0, 1)] * 3)
    f((0, .70, .33), .05, 'tint', 6, 4); return g
def boxw():
    """낮은 꽃 울타리 1.1 m (x 방향), 높이 1.1, 두께 .7"""
    g = Geo(); n, r = 6, .24; a, b = hexf('72C76C'), hexf('BDEE92'); cbox(g, (0, .09, 0), (1.1, .18, .7), 0, 'cream', 'yY'); g.poly([(-.55, .18, .35), (.55, .18, .35), (.55, .18, -.35), (-.55, .18, -.35)], 'cream')
    S = [(.31, .16), (.33, .40), (.335, .78), (.30, .95), (.19, 1.05), (0, 1.075)]; S = S + [(-z, y) for z, y in S[-2::-1]]; V, C = [], []
    for i in range(n + 1):
        x = -.55 + 1.1 * i / n
        for j, (z, y) in enumerate(S): w = 1 + .055 * math.sin(i * 2 * PI / n * 2 + j * 1.7); q = y if j in (0, len(S) - 1) else .16 + (y - .16) * (1 + .02 * math.sin(i * 2 * PI / n * 3 + j)); V.append((x, min(1.09, q), clamp(z * w, -.348, .348))); k = clamp((y - .1) / .95) * .85 + .15 * (w - .945) / .11; C.append([lerp(p, q_, k) for p, q_ in zip(a, b)])
    m = len(S); g.add(V, [[i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1] for i in range(n) for j in range(m - 1)], 'white', C)
    for e in (0, n): g.add(V[e * m:e * m + m], [list(range(m))[::-1] if e else list(range(m))], 'white', C[e * m:e * m + m])
    for i in range(4): bloom(g, (-.42 + i * .28, 1.085, (-.10, .13, -.05, .08)[i]), .115, PASTEL[(i * 2) % 5])
    for s in (1, -1):
        for i in range(3): x = -.36 + i * .36 + s * .05; k = len(g.v); fan(g, (x, .52 + .26 * (i % 2), .352), star(.105, 5, .5), PASTEL[(i * 2 + (s > 0)) % 5], .025); fan(g, (x, .52 + .26 * (i % 2), .372), star(.04, 3, 1), 'lemon' if (i * 2 + (s > 0)) % 5 != 1 else 'white', .012); turn(g, k, 0 if s > 0 else 2)
    return g

# ---------- 얼음판 ----------
def swall():
    """눈 벽돌 담 1 m (x 방향), 높이 1, 두께 .8"""
    g = Geo()
    for r, (x0, cols) in enumerate(((-.5, ((.5, 'ice0'), (.5, 'ice1'))), (-.5, ((.25, 'ice1'), (.5, 'ice0'), (.25, 'ice1'))))):
        x = x0
        for w, m in cols: cbox(g, (x + w / 2, .19 + r * .37, 0), (w - .015, .355, .76), .045, m, 'yY' if r == 0 else 'y'); x += w
    S = [(.375, .70), (.40, .76), (.40, .86), (.33, .95), (.18, .995), (0, 1.0)]; S = S + [(-z, y) for z, y in S[-2::-1]]; n = 4; m = len(S); V = []
    for i in range(n + 1):
        for z, y in S: V.append((-.5 + i / n, y - (.05 * math.sin(i * PI / 2) ** 2 if y < .8 else 0), z))
    g.add(V, [[i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1] for i in range(n) for j in range(m - 1)], 'white')
    for e in (0, n): g.poly([V[e * m + j] for j in (range(m)[::-1] if e else range(m))], 'white')
    return g
def snowman():
    """담 모퉁이에 앉은 눈사람: 높이 .95, 앞(+z)을 본다"""
    g = Geo(); f = lambda c, r, m, n=8, k=5: ball(g, c, *(r if isinstance(r, tuple) else (r, r, r)), m, n, k)
    f((0, .27, 0), (.34, .30, .32), 'white', 12, 7); f((0, .70, 0), .235, 'white', 12, 7); lathe(g, [(.20, .47), (.25, .50), (.25, .56), (.19, .60)], 12, 'tint', False); cbox(g, (.15, .38, .27), (.10, .24, .06), .015, 'tint')
    limb(g, [(0, .69, .22), (0, .68, .40)], [.040, .012], 6, 'carrot')
    for s in (-1, 1): f((s * .085, .755, .205), (.026, .032, .02), 'cocoa', 6, 4); f((s * .150, .675, .185), (.036, .026, .02), 'pink', 6, 4); f((s * .245, .71, 0), (.05, .095, .095), 'tint', 8, 5)
    for i in range(5): a, b = PI * i / 5, PI * (i + 1) / 5; bars(g, (.245 * math.cos(a), .73 + .225 * math.sin(a), 0), (.245 * math.cos(b), .73 + .225 * math.sin(b), 0), .035, 'tint')
    for y in (.22, .36): f((0, y, .32 - (y - .27) ** 2), .024, 'sky', 6, 4)
    return g
def fir():
    """눈 덮인 전나무: 방 밖 풀밭에 선다"""
    g = Geo(); trunk(g, .9, .2, .16); n = 9; a, b = hexf('7CCBB0'), hexf('A6E3CC')
    for i, (y0, y1, r) in enumerate(((.7, 2.1, 1.15), (1.6, 2.95, .92), (2.45, 3.85, .68))):
        P, C, F = [], [], []; R = [(r * .72, y0 + .06, a), (r, y0, a), (r * .62, lerp(y0, y1, .42), b), (r * .60, lerp(y0, y1, .44), (1, 1, 1)), (r * .30, lerp(y0, y1, .74), (1, 1, 1)), (.02, y1, (1, 1, 1))]
        for q, y, c in R:
            for k in range(n): t = 2 * PI * (k + .5 * (i % 2)) / n; w = 1 + (.10 if k % 2 else -.04) * (q > r * .5); P.append((q * w * math.sin(t), y, q * w * math.cos(t))); C.append(c)
        g.add(P, [[j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k] for j in range(len(R) - 1) for k in range(n)], 'white', C)
    fan(g, (0, 3.98, .02), star(.24, 5, .5), 'lemon', .06); k = len(g.v); fan(g, (0, 3.98, .02), star(.24, 5, .5), 'lemon', .06); turn(g, k, 2); return g
def hsnow(lite=False): return hedge('79C6B4', 'B6E8D8', ('white', 'sky', 'white', 'lilac', 'sky'), True, lite)
def hedge0(): return hedge(lite=True)
def hsnow0(): return hsnow(True)
def fcap():
    """울타리 위에 쌓인 눈 2 m"""
    g = Geo(); rr = random.Random(2); n = 8; S = [(.10, .84), (.105, .89), (.06, .945), (-.06, .945), (-.105, .89), (-.10, .84)]; m = len(S); V = [(-1 + 2 * i / n, y + (.02 * math.sin(i * PI / 2 + 1) if j in (2, 3) else 0), z) for i in range(n + 1) for j, (z, y) in enumerate(S)]
    g.add(V, [[i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1] for i in range(n) for j in range(m - 1)], 'white'); return g
def sedge():
    """얼음 가장자리의 눈 둔덕 2 m (x 방향), 너비 .5, 높이 .05"""
    g = Geo(); n = 8; V = [(-1 + 2 * i / n, y, z + (.05 * math.sin(i * PI / 4 * 2 + (0 if z > 0 else 2)) if abs(z) > .2 else 0)) for i in range(n + 1) for z, y in ((.24, -.01), (.10, .05), (-.10, .05), (-.24, -.01))]
    g.add(V, [[i * 4 + j, (i + 1) * 4 + j, (i + 1) * 4 + j + 1, i * 4 + j + 1] for i in range(n) for j in range(3)], 'white'); return g

# ---------- 광장 ----------
def plaza():
    """광장 바닥: 26 x 72, 잔디와 둘레 돌. 아래는 y = -1.6 까지"""
    g = Geo(); stack(g, [hring(12.95, -35.95, 35.95, .3, -1.65, 3), hring(12.9, -35.9, 35.9, .3, -.22, 3)], ['peach']); stack(g, [hring(12.99, -35.99, 35.99, .3, -.22, 3), hring(12.99, -35.99, 35.99, .3, -.07, 3), hring(12.92, -35.92, 35.92, .27, 0, 3), hring(12.42, -35.42, 35.42, .2, 0, 3), hring(12.38, -35.38, 35.38, .18, -.02, 3)], ['stone', 'cream', 'cream', 'stone'], 'grass'); return g
def paver():
    g = Geo(); R = lambda i, y: hring(.95 - i, -.95 + i, .95 - i, .26 - i * .5, y, 2); stack(g, [R(0, -.03), R(.05, .012)], ['tint_dark'], 'tint'); return g
def rosette():
    """광장 한가운데 꽃 모양 바닥(거의 평평하다)"""
    g = Geo(); c = lambda r, y, n=32: [(r * math.sin(2 * PI * i / n), y, r * math.cos(2 * PI * i / n)) for i in range(n)]
    stack(g, [c(5.1, -.03), c(5.0, .010)], ['stone'], 'cream'); stack(g, [c(4.62, .010), c(4.60, .014)], ['white'], 'mint'); stack(g, [c(4.22, .014), c(4.20, .018)], ['white'], 'white')
    for k in range(8):
        a = k * PI / 4; P = [(1.0, 0), (1.7, -.58), (2.7, -.86), (3.5, -.62), (3.85, 0), (3.5, .62), (2.7, .86), (1.7, .58)]; g.poly([(r * math.sin(a) + t * math.cos(a), .023, r * math.cos(a) - t * math.sin(a)) for r, t in P], PASTEL[k % 4])
    stack(g, [c(1.30, .018, 20), c(1.26, .030, 20)], ['stone'], 'lemon'); return g
def gate():
    """개인전 문: 줄무늬 기둥 둘, 들보와 삼각 깃발, 흰 살문. 가운데가 원점"""
    g = Geo()
    for s in (-1, 1):
        n = 12
        for k in range(8): lathe(g, [(.40, k * .6), (.40, (k + 1) * .6)], n, 'white' if k % 2 else 'pink', False, (s * 7, 0))
        lathe(g, [(.62, -.02), (.62, .22), (.52, .32), (.40, .36)], n, 'cream', False, (s * 7, 0)); lathe(g, [(.40, 4.72), (.56, 4.8), (.56, 5.0), (.3, 5.08)], n, 'cream', True, (s * 7, 0)); ball(g, (s * 7, 5.5, 0), .52, .52, .52, 'lemon', 12, 8)
        cbox(g, (s * 4.4, 4.9, -.16), (.2, 1.0, .16), 0, 'cream', 'yY')
    cbox(g, (0, 4.3, 0), (13.3, .34, .36), .06, 'cream', 'xX'); cbox(g, (0, .12, 0), (13.3, .2, .3), .04, 'cream', 'xX')
    for i in range(7):                 # 방 안에 있는 사람이 가리지 않게 살은 성글게
        if i == 3: continue
        x = (i - 3) * 1.95; plate(g, [(x - .08, .2), (x + .08, .2), (x + .08, 4.15), (x - .08, 4.15)], .05, 'white')
    for s in (-1, 1): cbox(g, (s * .13, 2.12, 0), (.2, 3.9, .16), .03, 'white', 'yY'); ball(g, (s * .13, 2.0, .16), .1, .1, .1, 'lemon', 8, 5); ball(g, (s * .13, 2.0, -.16), .1, .1, .1, 'lemon', 8, 5)
    for i in range(16):
        x = -6.2 + i * 12.4 / 15; y = 4.12 - .22 * math.sin(PI * i / 15); m = PASTEL[i % 5]; plate(g, [(x, y - .62), (x + .33, y), (x - .33, y)], .03, m)
    return g
def lamp():
    g = Geo(); lathe(g, [(.24, 0), (.24, .12), (.12, .22), (.075, .34), (.07, 2.6), (.16, 2.72), (.2, 2.8)], 9, 'white', True); ball(g, (0, 3.1, 0), .34, .34, .34, 'glow', 12, 8); lathe(g, [(.2, 3.38), (.1, 3.5), (.04, 3.62)], 9, 'pink', True); lathe(g, [(.1, 1.0), (.13, 1.05), (.1, 1.1)], 9, 'lemon', False); return g
def balloon():
    """풍선 하나: 끈 아래 끝이 원점, 높이 약 4.2"""
    g = Geo(); bars(g, (0, 0, 0), (0, 3.4, 0), .025, 'white'); lathe(g, [(.0, 3.36), (.09, 3.36), (.04, 3.46), (.22, 3.6), (.43, 3.88), (.5, 4.18), (.44, 4.46), (.25, 4.66), (.02, 4.72)], 12, 'tint', True); return g

# ---------- 나무, 꽃, 구름 (섬 맵 build_island.py 의 방식) ----------
def field(balls, p, k=8.):
    d = [((p - Vector(c)).length - r) for c, r in balls]; w = [math.exp(-k * x) for x in d]; n = Vector()
    for (c, r), x in zip(balls, w): n += (p - Vector(c)).normalized() * x
    return -math.log(sum(w)) / k, n.normalized(), max(w) / sum(w)
def canopy(g, balls, o, f, lo, hi, dark, light):
    P, F = geodesic(f); o = Vector(o); V, N, C = [], [], []
    for d in P:
        t = 7.
        for _ in range(80):
            s = field(balls, o + d * t)[0]; t -= s * .6
            if abs(s) < 1e-4: break
        v = o + d * t; _, n, own = field(balls, v); V.append(tuple(v)); N.append(tuple(n)); k = smooth((v.y - lo) / (hi - lo)) * .55 + (n.y * .5 + .5) * .45; q = lerp(.90, 1., smooth((own - .45) / .4)); C.append([lerp(a, b, k) * q for a, b in zip(dark, light)])
    return g.add(V, F, 'white', C, N)
def trunk(g, y1, r0=.26, r1=.15, n=7):
    prof = [(r0 * 1.35, -.2), (r0, .32), (r1, y1)]; P, N, C = [], [], []; a_, b_ = hexf('B07C55'), hexf('D09B6E')
    for r, y in prof:
        for i in range(n): a = 2 * PI * i / n; P.append((r * math.sin(a), y, r * math.cos(a))); N.append((math.sin(a), .1, math.cos(a))); k = clamp(y / y1); C.append([lerp(p, q, k) for p, q in zip(a_, b_)])
    return g.add(P, [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(2) for i in range(n)], 'white', C, N)
ringb = lambda n, d, y, r, a0=0., dy=0.: [((d * math.sin(a0 + 2 * PI * i / n), y + (dy if i % 2 else 0), d * math.cos(a0 + 2 * PI * i / n)), r) for i in range(n)]
LEAF = hexf('6CC56C'), hexf('BDEE92'); BLOS = hexf('FF9DBB'), hexf('FFE0EA')
def tree0():
    g = Geo(); trunk(g, 2.6); canopy(g, [((0, 3.2, 0), 1.0)] + ringb(5, .74, 2.82, .66, .3, .12) + ringb(3, .50, 3.72, .60, .9) + [((0, 4.18, 0), .48)], (0, 3.25, 0), 3, 2.0, 4.7, *LEAF); return g
def tree1():
    g = Geo(); trunk(g, 2.6, .24, .15); canopy(g, [((0, 3.0, 0), .86), ((1.05, 2.82, .1), .70), ((-1.02, 2.88, -.2), .74), ((.42, 3.52, -.15), .72), ((-.45, 3.42, .12), .66), ((-.1, 2.8, .80), .60), ((.1, 2.86, -.82), .62)], (0, 3.0, 0), 3, 2.05, 4.2, *LEAF); return g
def tree2():
    """분홍 꽃나무"""
    g = Geo(); trunk(g, 2.5, .22, .14); canopy(g, [((0, 3.1, 0), .95)] + ringb(6, .85, 2.9, .58, .2, .2) + ringb(3, .45, 3.7, .55, .5), (0, 3.1, 0), 3, 2.1, 4.3, *BLOS); return g
def bush():
    g = Geo(); canopy(g, [((0, .35, 0), .62), ((.62, .22, .08), .44), ((-.6, .25, -.05), .47), ((.12, .28, .42), .42)], (0, .3, 0), 2, -.1, 1.0, *LEAF)
    for x, y, z, m in ((.2, .97, .1, 'white'), (-.55, .73, .1, 'pink'), (.65, .67, .12, 'lemon'), (-.1, .8, .52, 'pink')): bloom(g, (x, y, z), .13, m)
    return g
def mushroom():
    g = Geo(); lathe(g, [(.17, -.05), (.13, .2), (.12, .42)], 8, 'cream', False); lathe(g, [(.12, .40), (.40, .36), (.45, .44), (.36, .62), (.18, .74), (.02, .78)], 10, ['tint_dark'] * 10 + ['tint'] * 40 + ['tint'], True)
    for a, r, y in ((.4, .3, .665), (2.4, .28, .68), (4.4, .31, .66)): k = len(g.v); ball(g, (r * math.sin(a), y, r * math.cos(a)), .075, .05, .075, 'white', 6, 4)
    return g
def flowers():
    """꽃 세 송이와 잎"""
    g = Geo()
    for x, z, h, a in ((0, .06, .42, .3), (.22, -.1, .32, 1.4), (-.2, -.08, .35, 2.5)):
        ux, uz = math.cos(a), math.sin(a); w = .022; S = [(x - ux * w, 0, z - uz * w), (x + ux * w, 0, z + uz * w), (x + ux * w, h, z + uz * w), (x - ux * w, h, z - uz * w)]; g.add(S * 2, [[0, 1, 2, 3], [7, 6, 5, 4]], 'stem', None, [(0, 1, 0)] * 8); bloom(g, (x, h, z), .15, 'tint')
    for k in range(4):
        a = k * 1.6 + .5; ux, uz = math.cos(a), math.sin(a); S = [(uz * -.05, 0, ux * .05), (uz * .05, 0, -ux * .05), (ux * .2, .2, uz * .2)]; g.add(S * 2, [[0, 1, 2], [5, 4, 3]], 'stem', None, [(0, 1, 0)] * 6)      # 뒷면은 점을 따로 (같은 점을 쓰면 블렌더가 겹친 면으로 보고 지운다)
    return g
def cloud():
    g = Geo(); canopy(g, [((0, .25, 0), 1.0), ((1.15, 0, .1), .72), ((-1.2, .02, -.1), .78), ((.55, .55, -.1), .66), ((2.0, -.12, 0), .42), ((-2.05, -.12, .1), .46), ((-.5, .1, .5), .6)], (0, .1, 0), 3, -.6, .9, hexf('DCEEFF'), hexf('FFFFFF')); return g
def bubble():
    """용암 방울: 반지름 1 의 반구"""
    g = Geo(); lathe(g, [(1, 0), (.9, .42), (.6, .78), (.02, .98)], 10, 'tint', True); return g

def ground():
    """바깥 풀밭: 놀이터 둘레는 평평(y = -1.6), 멀어지면 낮은 언덕"""
    g = Geo(); n = 44; S = 250; rr = random.Random(9); H = [(rr.uniform(-1, 1), rr.uniform(-1, 1), rr.uniform(0, 6.28)) for _ in range(6)]; V, C = [], []
    c0, c1, c2 = hexf('97DB78'), hexf('ABE788'), hexf('C6F09B')
    for j in range(n + 1):
        for i in range(n + 1):
            f = lambda t: math.copysign(abs(t) ** 1.35, t) * S; x, z = f(2 * i / n - 1), -20 + f(2 * j / n - 1); d = math.hypot(max(0, abs(x) - 35), max(0, abs(z + 20) - 58)); w = sum(math.sin(x * a * .045 + z * b * .045 + p) for a, b, p in H) / 6
            y = -1.6 + smooth((d - 44) / 70) * (5 + 9 * (w * 1.6 + .5) + d * .02); V.append((x, y, z)); k = clamp(.5 + .9 * w + rr.uniform(-.12, .12)); h = smooth((y + 1.6) / 12); C.append([lerp(lerp(a, b, k), e, h * .7) for a, b, e in zip(c0, c1, c2)])
    return g.add(V, [[j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1] for j in range(n) for i in range(n)], 'white', C)

for fn in (tile, bank, planter, curb, fence, post, hedge, fence0, post0, hedge0, hsnow0, ptile, inlay, wfloor, wplat, wedge, wbridge, wpost, wtread, wriser, crate, toy, bear, boxw, swall, snowman, fir, hsnow, fcap, sedge, plaza, paver, rosette, gate, lamp, balloon, tree0, tree1, tree2, bush, mushroom, flowers, cloud, bubble, ground): make(fn.__name__, fn())
export()
