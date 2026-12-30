# -*- coding: utf-8 -*-
"""폭탄돌리기: 광장과 개인전 '용암 바닥' 맵의 겉모습을 만드는 블렌더 스크립트.

블렌더 스킬 실행기로 돌린다(블렌더 5.2 이상):
  python run_in_blender.py --empty tools/bomb/build_map.py -- --out <임시>/map.glb --pack bomb/models/map.json [--save map.blend]

- 게임은 글자로 담은 map.json 을 읽는다(사이트가 .glb 는 압축하지 않지만 .json 은 압축해서 보낸다).
- 좌표는 게임과 같다: x 오른쪽, y 위, z 앞(미터). 바닥 윗면이 y = 0, 바깥 풀밭이 y = -1.6.
- 어디에 놓을지, 부딪히는 상자, 꺼지는 칸은 게임(bomb/shared.js, game.js, newmap.js)이 정한다. 여기서는 모양만 만든다.
- 이름이 tint 로 시작하는 재질은 게임이 놓을 때마다 색을 곱한다. glow 는 스스로 빛난다.
- shapes.py 는 tools/disaster/shapes.py 를 그대로 가져온 것.
"""
import math, os, random, sys
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shapes import *
COL.update(tint='FFFFFF', tint_dark='E2E0E8', tint_soft='FAFAFC', white='FFFFFF', cream='FFF3DC', peach='FFD9B8', pink='FFAFC4', rose='FF8FAB', mint='B2EBCF', sky='A9DBFF', lemon='FFE38A', lilac='D3C2FF',
           grass='A2E07F', grass_side='8AD070', stone='F6E3C8', wood='E3B07C', stem='74C463', glow='FFF3B8', soil='E8B98C')
PASTEL = ('pink', 'lemon', 'mint', 'sky', 'lilac')
hexf = lambda h: tuple(lin(h))

# ---------- 용암 방 ----------
def tile():
    """꺼지는 칸: 3.9 x 0.4 x 4.1, 윗면 y = 0"""
    g = Geo(); w, d = 1.95, 2.05; R = lambda i, y, r: hring(w - i, -d + i, d - i, r, y, 2)
    stack(g, [R(.10, -.42, .26), R(0, -.32, .34), R(0, -.09, .34), R(.09, 0, .28)], ['tint_dark', 'tint_dark', 'tint_soft'])
    stack(g, [R(.09, 0, .28), R(.40, 0, .22), R(.46, -.035, .20)], ['tint', 'tint_dark'], 'tint_soft'); return g

def bank():
    """안전 띠: 40 x 3.2, 윗면 y = 0. +z 쪽이 용암"""
    g = Geo(); cbox(g, (0, -.27, -.2), (40, .5, 2.8), 0, ['grass_side'] * 6, 'yY'); g.poly([(-20, -.015, 1.2), (20, -.015, 1.2), (20, -.015, -1.6), (-20, -.015, -1.6)], 'grass')
    cbox(g, (0, -.85, 1.32), (40, .78, .5), .0, 'peach', 'zy')
    for i in range(20): cbox(g, (-19 + i * 2, -.235, 1.32), (1.94, .49, .56), .07, 'cream' if i % 2 else 'stone', 'y')
    return g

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
def hedge():
    """산울타리 4 m: 안쪽(+z)에서만 보이는 껍데기. 카메라가 방 밖으로 나가면 저절로 안 보인다"""
    g = Geo(); rr = random.Random(4); nx, na = 16, 7; V, C = [], []; d0, d1 = hexf('6FC46A'), hexf('B4EA8C')
    top = lambda x: 2.05 + .17 * math.cos(x * PI) + .08 * math.cos(x * PI / 2)
    for j in range(na + 1):
        for i in range(nx + 1):
            x = -2 + 4 * i / nx; a = j / na; H = top(x)
            if a < .5: y, z = lerp(-.3, H - .55, a * 2), .42
            else: b = (a - .5) * 2 * HP; y, z = H - .55 + .55 * math.sin(b), .42 * math.cos(b)
            bump = .09 * math.sin(x * PI * 1.5 + j * 1.9) * math.cos(j * 1.3 + x * PI) ; V.append((x, y, z + bump * (1 if j < na else 0))); k = clamp((y + .2) / 2.3); C.append([lerp(p, q, k * .8 + .2 * (bump / .09 * .5 + .5)) for p, q in zip(d0, d1)])
    g.add(V, [[j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i] for j in range(na) for i in range(nx)], 'white', C)
    for i in range(9):                                        # 앞을 보는 꽃
        x, y = -1.8 + i * .45, 1.42 + rr.uniform(-.15, .35); r = .13; z = .53; m = PASTEL[(i * 3) % 5]; P = [(x, y, z + .03)] + [(x + (r if k % 2 == 0 else r * .5) * math.cos(PI * k / 5), y + (r if k % 2 == 0 else r * .5) * math.sin(PI * k / 5), z) for k in range(10)]
        g.add(P, [[0, 1 + k, 1 + (k + 1) % 10] for k in range(10)], m, None, [(0, .3, .95)] * 11); q = .045; g.poly([(x - q, y - q, z + .045), (x + q, y - q, z + .045), (x + q, y + q, z + .045), (x - q, y + q, z + .045)], 'lemon' if m != 'lemon' else 'white')
    return g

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
        ux, uz = math.cos(a), math.sin(a); w = .022; g.add([(x - ux * w, 0, z - uz * w), (x + ux * w, 0, z + uz * w), (x + ux * w, h, z + uz * w), (x - ux * w, h, z - uz * w)], [[0, 1, 2, 3], [3, 2, 1, 0]], 'stem', None, [(0, 1, 0)] * 4); bloom(g, (x, h, z), .15, 'tint')
    for k in range(4):
        a = k * 1.6 + .5; ux, uz = math.cos(a), math.sin(a); g.add([(uz * -.05, 0, ux * .05), (uz * .05, 0, -ux * .05), (ux * .2, .2, uz * .2)], [[0, 1, 2], [2, 1, 0]], 'stem', None, [(0, 1, 0)] * 3)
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

for fn in (tile, bank, planter, curb, fence, post, hedge, plaza, paver, rosette, gate, lamp, balloon, tree0, tree1, tree2, bush, mushroom, flowers, cloud, bubble, ground): make(fn.__name__, fn())
export()
