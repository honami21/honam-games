# -*- coding: utf-8 -*-
"""재난에서 살아남기: 화성 맵의 모형(기지 건물 조각, 둥근 창, 에어록 문, 태양판 지붕, 로켓, 온실, 연료 탱크, 통신탑, 탐사차, 바위, 먼 바위산, 구조선, 운석)을 만드는 블렌더 스크립트.

블렌더 스킬 실행기로 돌린다(블렌더 5.2 이상):
  python run_in_blender.py --empty tools/disaster/build_mars.py -- --out mars.glb --pack disaster/models/mars.json [--save mars.blend]

게임은 mars.json 을 받는다. GLB 를 글자(base64)로 담은 것이다(까닭은 build_city.py 에 적혀 있다).

- 치수와 좌표는 게임과 같게 쓴다: x 오른쪽, y 위, z 앞(미터). 자리와 색은 disaster/newmars.js 가 정한다.
- 재질 이름의 뜻(tint, glow, light)은 build_city.py 와 같다.
- 벽 조각(wall, base)과 옥상 테두리(rim)는 +x +z 쪽 모서리가 건물의 바깥 모서리다. 둥근 창(port)과 문(hatch)은 +z 를 보고 z = 0 이 벽면이다.
- 로켓, 온실, 탱크, 통신탑, 탐사차는 움직이지 않는 구조물이다. 부딪히는 상자는 game.js 의 MAPS.mars.SOL 이라 그 크기에 맞춘다. y = 0 이 땅이다.
- 바위(boulder)는 y = 0 이 땅에 닿는 높이이고, 비탈에서도 뜨지 않게 아래로 더 내려가 있다. 부딪히는 크기는 game.js 의 rockR, rockH 가 정한다.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shapes import *
from mathutils import Matrix

srgb = lambda c: ''.join('%02X' % round(255 * (v * 12.92 if v < .0031308 else 1.055 * v ** (1 / 2.4) - .055)) for v in c)      # game.js 의 땅 색(빛의 세기)을 색 이름으로
COL.update(tint_light='FFFFFF', tint_glow='FFFFFF', band='E0702A', rib='9BA4AC', rib_dark='6A737C', frame='AAB3BA', porthole='24485C', shine='5C91AC', skyglass='9FDCFF', skyshine='E2F6FF', door='46525E', door_edge='343E48', hazard='F2C230', ink='262F38', stair='C6CCD2',
           hull='F0EFEA', bell='3C4650', panel='25407A', post='A9B0B6', dishw='F2F2EE', soil='8A5A3A', bed='6E7780', green='5FAE5A', green_b='8ACB70', bark='7A5236', fruit='EE5A40', lemon='F6CF4A',
           tyre='333B44', hub='C4CBD1', lens='16303F', valve='D9483A', glow_red='FF4A3A', glow_moon='EFCBA8', glow_port='A9EEFF', glow_port_b='E9FBFF', glow_jet='D8F8FF', glow_moon_b='E3B78F',
           rock_a=srgb((.55, .31, .22)), rock_b=srgb((.64, .37, .26)), sand=srgb((.76, .42, .27)))


# ---------- 화성용 도구 ----------
def turn(g, i0, rx=0., ry=0., rz=0., t=(0, 0, 0)):
    """i0 번째 점부터 x, y, z 축 차례로 돌리고 옮긴다"""
    R = Matrix.Rotation(rz, 3, 'Z') @ Matrix.Rotation(ry, 3, 'Y') @ Matrix.Rotation(rx, 3, 'X'); g.v[i0:] = [tuple(R @ Vector(p) + Vector(t)) for p in g.v[i0:]]
def rings(g, c, prof, n, m):
    """+z 를 보는 둥근 테. prof: (반지름, z) 를 바깥에서 안쪽으로"""
    R = [[(c[0] + r * math.cos(2 * PI * i / n), c[1] + r * math.sin(2 * PI * i / n), z) for i in range(n)] for r, z in prof]
    for A, B in zip(R, R[1:]): g.strip(A, B, m)
def glass(g, c, r, z, m='porthole', ms='shine', k=5, th=-.52, a=-.10, b=.36):
    """둥근 유리: 비스듬한 밝은 줄 하나"""
    for o0, o1, mm in ((-1, a, m), (a, b, ms), (b, 1, m)):
        A0, A1 = math.acos(o0), math.acos(o1); T = [lerp(-A0, -A1, i / k) for i in range(k + 1)] + [lerp(A1, A0, i / k) for i in range(k + 1)]
        if o1 == 1: T.pop(k)                                                  # 겹치는 점은 하나만
        if o0 == -1: T.pop(0)
        g.poly([(c[0] + r * math.cos(th + t), c[1] + r * math.sin(th + t), z) for t in T], mm)
def hoop(g, R, r, y, n, k, m):
    """누운 고리"""
    lathe(g, [(R + r * math.cos(2 * PI * i / k), y + r * math.sin(2 * PI * i / k)) for i in range(k + 1)], n, m, False)
def fin(g, O, t, b, m):
    """옆에서 본 모양(x, y, 반시계 방향)을 z 로 두껍게, 모서리는 깎아서"""
    I = outward(O, -b, 1.4); L = lambda P, z: [(x, y, z) for x, y in P]; g.strip(L(I, -t), L(O, -t + b), m); g.strip(L(O, -t + b), L(O, t - b), m); g.strip(L(O, t - b), L(I, t), m); g.poly(L(I, t), m); g.poly(L(I, -t)[::-1], m)
def cells(g, x0, z0, x1, z1, y, nx, nz, gap=.035):
    """태양판의 칸들. 칸마다 한쪽 구석이 조금 밝다"""
    for i in range(nx):
        for j in range(nz):
            a, b, c, d = lerp(x0, x1, i / nx) + gap, lerp(x0, x1, (i + 1) / nx) - gap, lerp(z0, z1, j / nz) + gap, lerp(z0, z1, (j + 1) / nz) - gap
            g.add([(a, y, d), (b, y, d), (b, y, c), (a, y, c)], [[0, 1, 2, 3]], 'panel', [(.92, .92, .95), (1.25, 1.3, 1.35), (1.9, 2.0, 2.0), (1.25, 1.3, 1.35)])


# ---------- 기지 건물 ----------
def rib(g, y0, y1, d=.055, e=.16):
    """둥근 모서리를 감싸는 기둥"""
    a = H - RAD; L = [((a - e, H), (0, 1), 0), ((a - e + .06, H), (0, 1), d)] + [(p, n, d) for p, n in PATH[1:-1]] + [((H, a - e + .06), (1, 0), d), ((H, a - e), (1, 0), 0)]
    P = lambda y: [(p[0] + n[0] * q, y, p[1] + n[1] * q) for p, n, q in L]; g.strip(P(y0), P(y1), 'rib', False)
def wall():
    g = Geo(); prism(g, -FL / 2, FL / 2, 'tint', 'tint_dark'); y = -FL / 2; rib(g, y, -y); trim(g, [(0, y - .06), (.085, y + .01), (.085, y + .26), (0, y + .33)], 'band'); return g, (W, FL, W)
def base():
    """1층: 땅속으로 1.5 m 내려가 있다"""
    h = FL + 1.5; g = Geo(); prism(g, -h / 2, h / 2, 'tint', 'tint_dark'); y = -h / 2 + 1.5; rib(g, y - .5, h / 2); trim(g, [(.095, y - .5), (.095, y + .22), (0, y + .30)], 'rib_dark'); return g, (W, h, W)
def rim():
    g = Geo(); trim(g, [(0, -.33), (.09, -.25), (.09, .09), (.02, .17), (-.18, .17), (-.25, .10), (-.25, -.17)], 'band'); return g, (W, .34, W)
def port():
    """둥근 창"""
    g = Geo(); rings(g, (0, 0), [(.80, 0), (.80, .07), (.74, .125), (.65, .125), (.59, .05)], 16, 'frame'); glass(g, (0, 0), .61, .055); return g, (1.6, 1.6, 1)
def hatch():
    """에어록 문: 둥근 문틀, 작은 창, 손잡이 바퀴, 위에는 노란 줄무늬 띠. 바닥 가운데가 (0, 0)"""
    g = Geo(); L = [rrect(w, h, r, 3, z, h / 2 - .06) for w, h, r, z in ((1.86, 2.34, .46, 0), (1.86, 2.34, .46, .09), (1.76, 2.24, .42, .15), (1.52, 2.00, .32, .15), (1.46, 1.94, .30, .06))]
    for A, B in zip(L, L[1:]): g.strip(A, B, 'frame')
    g.poly(L[-1], 'door'); quad(g, -.02, -.05, .02, 1.84, .066, 'door_edge'); rings(g, (0, 1.36), [(.30, .06), (.30, .11), (.27, .13), (.22, .13), (.20, .08)], 12, 'frame'); glass(g, (0, 1.36), .21, .085, 'skyglass', 'skyshine', 3)
    rings(g, (0, .74), [(.20, .12), (.20, .15), (.17, .17), (.14, .15), (.14, .12)], 10, 'hazard'); cbox(g, (0, .74, .10), (.34, .06, .05), .015, 'hazard', 'z'); cbox(g, (0, .74, .11), (.10, .10, .10), .025, 'hazard', 'z')
    cbox(g, (0, 2.45, .07), (1.62, .24, .16), .05, 'hazard', 'z')
    for i in range(4): x = -.54 + i * .36; g.poly([(x - .10, 2.355, .155), (x + .02, 2.355, .155), (x + .10, 2.545, .155), (x - .02, 2.545, .155)], 'ink')
    cbox(g, (0, .0, .24), (1.60, .14, .52), .045, 'stair', 'yz'); return g, (1, 1, 1)
def tread():
    g = Geo(); cbox(g, (0, 0, 0), (.72, .16, 1.4), .045, 'stair', 'y'); return g, (.72, .16, 1.4)

# 옥상 장비: 부딪히는 상자 1.7 x 1.2 x 1.5 의 가운데가 (0, 0, 0)
def garden():
    """유리 돔 정원. 돔 유리는 게임이 따로 얹는다(무너질 때 깨지는 조각)"""
    g = Geo(); lathe(g, [(.84, -.60), (.84, -.44), (.78, -.38), (.72, -.38), (.70, -.42)], 18, 'frame', False, sz=.9); g.poly([(.72 * math.sin(2 * PI * i / 18), -.42, .65 * math.cos(2 * PI * i / 18)) for i in range(18)], 'soil')
    limb(g, [(.02, -.44, -.04), (0, -.10, -.02)], [.05, .04], 6, 'bark'); ball(g, (0, .12, -.02), .29, .27, .29, 'green_b', 10, 6)
    for x, z, r, m in ((-.42, .16, .19, 'green'), (.40, .20, .17, 'green_b'), (.34, -.32, .18, 'green'), (-.34, -.32, .16, 'green_b'), (-.02, .42, .14, 'green')): ball(g, (x, -.36, z), r, r * .95, r, m, 8, 5)
    for x, y, z in ((-.40, -.22, .32), (.44, -.24, .34), (.14, .06, .23), (-.18, .22, .18)): ball(g, (x, y, z), .05, .05, .05, 'fruit', 6, 4)
    return g, (1.7, 1.2, 1.5)
def oxygen():
    """산소통 두 개"""
    g = Geo(); cbox(g, (0, -.54, 0), (1.62, .12, 1.10), .04, 'rib_dark', 'y')
    for x in (-.40, .40):
        lathe(g, [(.36, -.48), (.36, .05)], 14, 'hull', False, off=(x, 0)); lathe(g, [(.36, .05), (.38, .07), (.38, .21), (.36, .23)], 14, 'band', False, off=(x, 0)); lathe(g, [(.36, .23), (.36, .28)] + [(.36 * math.cos(a), .28 + .26 * math.sin(a)) for a in (.45, .9, 1.25)], 14, 'hull', True, off=(x, 0)); lathe(g, [(.10, .52), (.10, .60), (.07, .63)], 8, 'rib', True, off=(x, 0))
    tube(g, [(-.40, .58, 0), (.40, .58, 0)], .035, 6, 'rib'); tube(g, [(-.10, -.18, 0), (.10, -.18, 0)], .05, 6, 'rib'); return g, (1.7, 1.2, 1.5)
def dish_(g, R, d, n, m='dishw'):
    """위를 보는 접시. 뒤쪽 가운데가 (0, 0, 0)"""
    q = [(u * R, d * u * u) for u in (.12, .42, .72, 1.0)]; lathe(g, q + [(R * 1.02, d + .05), (R * .95, d + .05)] + [(r * .95, y + .05) for r, y in q[::-1][1:]], n, m)
    for i in range(3): a = 2 * PI * i / 3 + .3; bars(g, (R * .86 * math.sin(a), d * .8, R * .86 * math.cos(a)), (0, d * 2.1, 0), .025 * R + .012, 'rib')
    ball(g, (0, d * 2.1, 0), R * .09, R * .11, R * .09, 'band', 8, 5)
def dish():
    g = Geo(); cbox(g, (0, -.40, 0), (1.10, .42, 1.0), .09, 'frame', 'y'); disc(g, (0, -.38, .50), .11, 'skyglass', 10, .035, 'rib', .03); lathe(g, [(.17, -.20), (.13, -.12), (.10, .14), (.14, .20)], 10, 'rib'); i = len(g.v)
    dish_(g, .74, .24, 18); turn(g, i, .72, .5, 0, (0, .24, .04)); return g, (1.7, 1.2, 1.5)

# 빈 터의 태양판 지붕
def panel():
    """태양판 한 줄 (8.5 x 0.16 x 2.1)"""
    g = Geo(); cbox(g, (0, 0, 0), (8.5, .16, 2.1), .05, 'post'); cells(g, -4.14, -.94, 4.14, .94, .092, 8, 2); return g, (8.5, .16, 2.1)
def leg():
    """지붕 기둥. 가운데가 (0, 0, 0), 땅은 y = -1.05"""
    g = Geo(); lathe(g, [(.26, -1.35), (.26, -.97), (.20, -.91), (.10, -.86), (.095, .80), (.20, .97), (.20, 1.05)], 10, 'post'); return g, (1, 1, 1)


# ---------- 움직이지 않는 구조물 ----------
def rocket():
    """로켓. 창은 +z 쪽, 높이 11.7 m"""
    g = Geo(); n = 22; lathe(g, [(.94, .52), (.90, .72), (.66, 1.50), (.56, 1.80)], 18, 'bell', False); g.poly([(.92 * math.sin(2 * PI * i / 18), .56, .92 * math.cos(2 * PI * i / 18)) for i in range(18)][::-1], 'ink')
    g.poly([(.84 * math.sin(2 * PI * i / n), 1.64, .84 * math.cos(2 * PI * i / n)) for i in range(n)][::-1], 'rib_dark'); lathe(g, [(.84, 1.64), (1.08, 1.72), (1.16, 1.92), (1.17, 2.12)], n, 'rib', False)
    for y0, y1, m in ((2.12, 2.95, 'hull'), (3.45, 7.35, 'hull'), (7.85, 9.28, 'hull')): lathe(g, [(1.16, y0), (1.16, y1)], n, m, False)
    for y in (2.95, 7.35): lathe(g, [(1.16, y), (1.205, y + .05), (1.205, y + .45), (1.16, y + .50)], n, 'band', False)
    lathe(g, [(1.16, 9.28), (1.20, 9.33), (1.185, 9.52), (1.10, 10.02), (.94, 10.50), (.72, 10.94), (.46, 11.31), (.20, 11.57), (.07, 11.66)], n, 'band')
    O = [(1.02, 1.80), (1.42, 1.46), (1.80, .86), (2.02, .34), (2.06, .08), (2.44, .08), (2.53, .60), (2.48, 1.30), (2.28, 1.98), (1.94, 2.64), (1.50, 3.18), (1.02, 3.58)]
    for i in range(3): a = i * 2 * PI / 3 + .5; k = len(g.v); fin(g, O, .11, .045, 'band'); turn(g, k, 0, a - HP); lathe(g, [(.40, -.10), (.40, .06), (.33, .13)], 12, 'rib', True, off=(2.25 * math.sin(a), 2.25 * math.cos(a)))
    rings(g, (0, 8.6), [(.56, .98), (.56, 1.20), (.50, 1.26), (.40, 1.26), (.36, 1.19)], 18, 'frame'); glass(g, (0, 8.6), .375, 1.195, 'skyglass', 'skyshine'); return g, (1, 1, 1)
def greenhouse():
    """온실: 둥근 받침, 화단, 돔의 뼈대, +x 쪽 에어록. 돔 유리(반지름 3.85, 높이 0.5 부터)는 게임이 얹는다"""
    g = Geo(); n = 28; c = lambda r, y, k=n: [(r * math.sin(2 * PI * i / k), y, r * math.cos(2 * PI * i / k)) for i in range(k)]; lathe(g, [(4.34, -.4), (4.34, .16), (4.24, .25), (4.22, .46), (4.14, .58), (4.02, .62), (3.86, .62), (3.80, .56), (3.80, .48)], n, 'frame', False); g.poly(c(3.84, .50), 'soil')
    rr = random.Random(4)
    for z, w, k in ((1.75, 4.5, 6), (-1.75, 4.5, 6), (2.72, 2.5, 3), (-2.72, 2.5, 3)):                 # 화단과 채소
        cbox(g, (0, .62, z), (w, .26, .62), .07, 'bed', 'y')
        for i in range(k):
            x = (i - (k - 1) / 2) * w / k * .96; r = rr.uniform(.25, .31); ball(g, (x, .86, z), r, r * 1.05, r, 'green' if (i + (z > 0)) % 2 else 'green_b', 8, 5)
            for s in (-1, 1): a = rr.uniform(-.7, .7) + (0 if s > 0 else PI); ball(g, (x + r * .86 * math.sin(a), .86 + rr.uniform(-.02, .14), z + r * .86 * math.cos(a)), .062, .062, .062, 'fruit' if z * s > 0 else 'lemon', 6, 4)
    lathe(g, [(.86, .50), (.86, .72), (.78, .78), (.70, .74)], 16, 'bed', False); g.poly(c(.74, .74, 16), 'soil')
    def tree(x, z, h, s): limb(g, [(x, .5, z), (x + .03, .5 + h * .35, z), (x, .5 + h * .62, z)], [.13 * s, .10 * s, .08 * s], 7, 'bark'); [ball(g, (x + dx * s, .5 + h * .72 + dy * s, z + dz * s), q * s, q * s * .92, q * s, m, 11, 7) for dx, dy, dz, q, m in ((0, .22, 0, .62, 'green'), (.40, -.02, .14, .42, 'green_b'), (-.38, .02, .10, .44, 'green'), (.02, -.02, -.40, .40, 'green_b'))]
    tree(0, 0, 2.9, 1.15); tree(-2.75, 0, 1.7, .72); tree(2.55, 0, 1.6, .66)
    for i in range(8): a = 2 * PI * (i + .5) / 8; limb(g, [(3.90 * math.cos(e) * math.sin(a), .5 + 3.90 * math.sin(e), 3.90 * math.cos(e) * math.cos(a)) for e in (.06 + 1.33 * j / 7 for j in range(8))], [.065] * 8, 6, 'dishw')
    for e in (.58, 1.06): hoop(g, 3.90 * math.cos(e), .055, .5 + 3.90 * math.sin(e), 32, 6, 'dishw')
    lathe(g, [(.74, 4.22), (.74, 4.33), (.62, 4.42), (.30, 4.50)], 16, 'dishw')
    i = len(g.v); A = lambda hw, y1, r, z: zring(hw, -.4, y1, r, z, 4)                                    # 에어록: +z 를 보게 만들고 +x 로 돌린다
    g.strip(A(.62, 1.98, .52, 3.3), A(.62, 1.98, .52, 4.72), 'hull'); T = [A(.62, 1.98, .52, 4.70), A(.71, 2.07, .60, 4.74), A(.71, 2.07, .60, 5.00), A(.66, 2.02, .55, 5.06), A(.52, 1.86, .43, 5.06), A(.50, 1.84, .41, 4.98)]
    for P, Q in zip(T, T[1:]): g.strip(P, Q, 'band')
    g.poly(T[-1], 'door'); quad(g, -.015, -.3, .015, 1.72, 4.985, 'door_edge'); rings(g, (0, 1.28), [(.24, 4.98), (.24, 5.02), (.21, 5.04), (.17, 5.04), (.15, 4.995)], 12, 'frame'); glass(g, (0, 1.28), .16, 5.0, 'skyglass', 'skyshine', 3); cbox(g, (.24, .82, 5.02), (.07, .26, .07), .02, 'hazard', 'z'); turn(g, i, 0, HP); return g, (1, 1, 1)
def tanks():
    """연료 탱크 세 개와 관. 가운데는 (24, -0.3)"""
    g = Geo(); n = 20; T = ((-1.5, -1.2), (1.5, -1.2), (0, 1.5))
    for x, z in T:
        o = (x, z); lathe(g, [(1.28, -.4), (1.28, .15), (1.20, .24)], n, 'rib_dark', False, off=o); lathe(g, [(1.20, .24), (1.15, .30), (1.15, 1.98)], n, 'hull', False, off=o); lathe(g, [(1.15, 1.98), (1.20, 2.03), (1.20, 2.40), (1.15, 2.45)], n, 'band', False, off=o)
        lathe(g, [(1.15, 2.45), (1.15, 2.86)] + [(1.15 * math.cos(a), 2.86 + 1.12 * math.sin(a)) for a in (.28, .56, .84, 1.10, 1.30)], n, 'hull', True, off=o); lathe(g, [(.34, 3.88), (.34, 4.02), (.28, 4.07)], 12, 'rib', True, off=o)
    for (ax, az), (bx, bz) in ((T[0], T[1]), (T[0], T[2]), (T[1], T[2])):
        a, b = Vector((ax, .92, az)), Vector((bx, .92, bz)); d = (b - a).normalized(); p, q = a + d * 1.08, b - d * 1.08; tube(g, [p, q], .13, 8, 'rib'); tube(g, [p, p + d * .14], .21, 10, 'rib_dark'); tube(g, [q - d * .14, q], .21, 10, 'rib_dark'); m = (p + q) / 2
        lathe(g, [(.05, .98), (.05, 1.26)], 6, 'rib_dark', True, off=(m.x, m.z)); i = len(g.v); hoop(g, .20, .035, 1.28, 12, 5, 'valve'); cbox(g, (0, 1.28, 0), (.40, .04, .05), 0, 'valve'); cbox(g, (0, 1.28, 0), (.05, .04, .40), 0, 'valve'); turn(g, i, 0, 0, 0, (m.x, 0, m.z))
    return g, (1, 1, 1)
def tower():
    """통신탑. 접시는 높이 11.2 m, 빨간 등은 13.2 m"""
    g = Geo(); cbox(g, (0, .06, 0), (1.5, .52, 1.5), .10, 'frame', 'y'); L = [.3, 2.9, 5.6, 8.3, 10.9, 12.5]; w = lambda y: lerp(.44, .13, y / 12.5); q = lambda k, y: (w(y) * (1, -1, -1, 1)[k], y, w(y) * (1, 1, -1, -1)[k])
    for i, y in enumerate(L):
        for k in range(4):
            if i: bars(g, q(k, y), q((k + 1) % 4, y), .07, 'rib')
            if i < len(L) - 1: bars(g, q(k, y), q(k, L[i + 1]), .10, 'rib'); a, b = (q(k, y), q((k + 1) % 4, L[i + 1])) if (i + k) % 2 else (q((k + 1) % 4, y), q(k, L[i + 1])); bars(g, a, b, .05, 'rib')
    cbox(g, (0, 12.55, 0), (.44, .14, .44), .04, 'frame'); lathe(g, [(.05, 12.6), (.04, 13.02)], 6, 'rib'); ball(g, (0, 13.2, 0), .23, .23, .23, 'glow_red', 12, 7); i = len(g.v); dish_(g, 1.15, .36, 20); turn(g, i, 1.1, .5, 0, (.12, 11.2, .24))
    i = len(g.v); lathe(g, [(.02, -.02), (.30, 0), (.42, .06), (.42, .24), (.34, .30)], 14, 'dishw'); turn(g, i, HP, -1.9, 0, (-.20, 8.9, -.05)); return g, (1, 1, 1)
def rover():
    """탐사차. +z 가 앞(게임이 +x 로 돌려 놓는다). 부딪히는 상자 1.6 x 1.38 x 2.6"""
    g = Geo(); q = lambda hx, l, r, y, e=0: hring(hx, -l, l + e, r, y, 3)
    stack(g, [q(.42, .96, .22, .62), q(.60, 1.16, .30, .74), q(.62, 1.18, .30, .84), q(.625, 1.185, .30, .84), q(.625, 1.185, .30, .98), q(.62, 1.18, .30, .98), q(.62, 1.18, .30, 1.10), q(.52, 1.06, .26, 1.24)], ['rib_dark', 'hull', 'band', 'band', 'band', 'hull', 'hull'], 'hull'); g.poly(q(.42, .96, .22, .62)[::-1], 'rib_dark')
    for s in (-1, 1):
        for z in (-.90, 0, .90): wheel(g, s * .80, z, .38, .26, 14); g.poly([(s * .54, .38 + .38 * math.sin(2 * PI * i / 14), z + s * .38 * math.cos(2 * PI * i / 14)) for i in range(14)], 'tyre')
        for a, b in (((s * .62, .80, .42), (s * .62, .40, .90)), ((s * .62, .80, .42), (s * .62, .40, 0)), ((s * .62, .80, -.36), (s * .62, .40, -.90))): bars(g, a, b, .10, 'rib_dark')
    cbox(g, (0, 1.30, -.30), (1.56, .07, 1.62), .025, 'post'); cells(g, -.72, -1.05, .72, .45, 1.345, 3, 3, .025)
    lathe(g, [(.13, 1.20), (.10, 1.28), (.055, 1.34), (.05, 1.98), (.09, 2.04)], 9, 'rib', True, off=(-.28, .84)); cbox(g, (-.28, 2.20, .84), (.62, .32, .34), .09, 'hull')
    for x in (-.43, -.13): rings(g, (x, 2.20), [(.125, 1.00), (.125, 1.04), (.10, 1.06), (.09, 1.03)], 12, 'rib_dark'); glass(g, (x, 2.20), .095, 1.035, 'lens', 'skyglass', 3, -.52, .15, .55)
    lathe(g, [(.022, 1.2), (.018, 2.05)], 5, 'rib', False, off=(.40, .78)); ball(g, (.40, 2.08, .78), .06, .06, .06, 'band', 8, 5)
    for x in (-.30, .30): disc(g, (x, .92, 1.178), .085, 'hazard', 10, .03, 'rib_dark', .035)
    return g, (1, 1, 1)


# ---------- 바위 ----------
def boulder(seed, cuts=11, lo=.74, hi=.88, f=4):
    """땅에 반쯤 묻힌 둥근 바위(반지름 1). 공을 평평하게 여러 번 잘라 냈고, 위로 갈수록 모래가 앉아 밝다. 색은 게임이 정한다"""
    P, F = geodesic(f); rr = random.Random(seed); C, V, K = [], [], []
    for i in range(cuts): a = 2 * PI * (i * .618 + rr.uniform(-.08, .08)); y = rr.uniform(-.1, .95); r = (1 - y * y) ** .5; C.append((Vector((r * math.cos(a), y, r * math.sin(a))), rr.uniform(lo, hi)))
    for d in P:
        v = d * min([1.] + [h / d.dot(n) for n, h in C if d.dot(n) > .05]); V.append((v.x * 1.06, v.y * (1.06 if v.y > 0 else .80), v.z * 1.06)); u = smooth((v.y + .15) / .95); K.append([lerp(a, b, u) + rr.uniform(-.025, .025) for a, b in ((.80, 1.24), (.78, 1.17), (.80, 1.08))])
    F = [q for q in F if max(V[i][1] for i in q) > -.30]; return Geo().add(V, F, 'tint', K), (1, 1, 1)
def mound():
    """바위 둘레에 쌓인 모래. 색은 게임이 그 땅의 색으로 정한다"""
    g = Geo(); n = 16; R = [(.74, .24, .52), (.96, .10, .70), (1.10, .0, .90), (1.24, -.16, 1.), (1.36, -.52, 1.)]
    P = [(r * math.sin(2 * PI * i / n), y, r * math.cos(2 * PI * i / n)) for r, y, _ in R[::-1] for i in range(n)]; g.add(P, [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(len(R) - 1) for i in range(n)], 'tint', [[k] * 3 for _, _, k in R[::-1] for i in range(n)]); return g, (1, 1, 1)
def boulder0(): return boulder(5)
def boulder1(): return boulder(17, 9, .70, .86)
def boulder2(): return boulder(29, 13, .76, .90)
def pebble():
    P, F = geodesic(1); rr = random.Random(2); g = Geo(); g.add([(v.x * rr.uniform(.85, 1.1), v.y * .62, v.z * rr.uniform(.85, 1.1)) for v in P], F, 'tint', [[.86 + .26 * smooth(v.y * .6 + .5)] * 3 for v in P]); return g, (1, 1, 1)
def butte(seed, prof, n=20):
    """먼 바위산(반지름 1, 높이 1): 아래는 비탈, 위는 켜켜이 쌓인 벼랑과 평평한 꼭대기"""
    rr = random.Random(seed); ph = [rr.uniform(0, 6.28) for _ in range(4)]; w = lambda a: 1 + .16 * math.sin(2 * a + ph[0]) + .10 * math.sin(3 * a + ph[1]) + .05 * math.sin(5 * a + ph[2]); g = Geo()
    R = [[(r * w(2 * PI * i / n) * math.sin(2 * PI * i / n), y, r * w(2 * PI * i / n) * math.cos(2 * PI * i / n)) for i in range(n)] for r, y, _ in prof]
    for A, B, (_, _, m) in zip(R, R[1:], prof[1:]): g.add(A + B, [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)], m)
    g.poly(R[-1], 'sand'); return g, (1, 1, 1)
def butte0(): return butte(3, [(1.06, -.12, ''), (.90, .10, 'sand'), (.72, .36, 'sand'), (.64, .44, 'rock_a'), (.61, .66, 'rock_a'), (.63, .69, 'rock_b'), (.60, .84, 'rock_b'), (.57, .95, 'rock_a'), (.50, 1.0, 'sand')])
def butte1(): return butte(8, [(1.05, -.12, ''), (.94, .12, 'sand'), (.86, .30, 'sand'), (.80, .42, 'rock_a'), (.78, .62, 'rock_b'), (.80, .66, 'rock_b'), (.76, .92, 'rock_a'), (.70, 1.0, 'sand')])
def moon():
    """낮에 뜬 작은 달(반지름 1). +z 를 본다"""
    g = Geo(); O = [(math.cos(2 * PI * i / 20) * (1 + .06 * math.sin(3 * 2 * PI * i / 20)), math.sin(2 * PI * i / 20) * (.90 + .05 * math.cos(2 * 2 * PI * i / 20)), 0) for i in range(20)]; g.poly(O, 'glow_moon')
    for x, y, r in ((-.34, .26, .24), (.36, -.12, .17), (-.10, -.44, .14), (.22, .48, .11)): g.poly([(x + r * math.cos(2 * PI * i / 10), y + r * .92 * math.sin(2 * PI * i / 10), .01) for i in range(10)], 'glow_moon_b')
    return g, (1, 1, 1)



# ---------- 구조선과 운석 ----------
def ship():
    """구조선. 엔진 셋의 자리(반지름 1.25, 높이 -1.3)와 꼭대기 등(높이 2.45)은 game.js 의 불꽃과 등에 맞춘다"""
    g = Geo(); n = 28; up_ = lambda P, m, k=n: lathe(g, P, k, m, False)
    up_([(.02, -.82), (1.30, -.86), (1.94, -.80), (2.14, -.66)], 'rib_dark'); up_([(2.14, -.66), (2.23, -.635), (2.29, -.56), (2.31, -.45), (2.29, -.34), (2.23, -.265), (2.15, -.24)], 'band'); up_([(2.15, -.24), (2.07, .06), (1.89, .38), (1.66, .64)], 'hull')
    up_([(1.66, .64), (1.71, .70), (1.70, .82), (1.58, .87)], 'rib'); up_([(1.58, .87), (1.43, 1.07), (1.22, 1.26), (1.02, 1.37)], 'hull'); up_([(1.02, 1.37), (1.07, 1.43), (1.04, 1.51), (.93, 1.52)], 'rib')
    D = [(.93, 1.52), (.905, 1.74), (.81, 1.96), (.64, 2.14), (.40, 2.27), (.17, 2.33)]; up_(D, 'skyglass'); lathe(g, [(.17, 2.31), (.19, 2.35), (.13, 2.44)], 10, 'band')
    A = [-.62 + .11 * i for i in range(5)]; B = [(r * 1.012, y) for r, y in ((.915, 1.66), (.875, 1.82), (.80, 1.98), (.70, 2.09))]; g.add([(r * math.sin(a + (y - 1.6) * .5), y, r * math.cos(a + (y - 1.6) * .5)) for r, y in B for a in A], [[j * 5 + i, j * 5 + i + 1, j * 5 + i + 6, j * 5 + i + 5] for j in range(3) for i in range(4)], 'skyshine')
    for i in range(5): k = len(g.v); rings(g, (0, 0), [(.30, -.08), (.30, .05), (.255, .09), (.20, .09), (.18, .05)], 14, 'rib'); glass(g, (0, 0), .185, .055, 'glow_port', 'glow_port_b', 4); a = i * 2 * PI / 5 + .3; turn(g, k, -.52, a, 0, (1.985 * math.sin(a), .16, 1.985 * math.cos(a)))
    for i in range(3):
        a = i * 2 * PI / 3 + .5; c, s = math.cos(a), math.sin(a); lathe(g, [(.50, -1.36), (.45, -1.18), (.34, -.98), (.31, -.78)], 14, 'bell', False, off=(1.25 * c, 1.25 * s)); g.poly([(1.25 * c + .47 * math.sin(2 * PI * j / 14), -1.31, 1.25 * s + .47 * math.cos(2 * PI * j / 14)) for j in range(14)][::-1], 'glow_jet')
        a += PI / 3; c, s = math.cos(a), math.sin(a); q = lambda r, y: (r * c, y, r * s); tube(g, [q(1.72, -.70), q(2.30, -1.52)], .075, 7, 'post'); tube(g, [q(1.15, -.80), q(2.12, -1.28)], .045, 6, 'post'); lathe(g, [(.26, -1.62), (.31, -1.57), (.29, -1.50), (.12, -1.45)], 12, 'rib_dark', True, off=(2.33 * c, 2.33 * s))
    return g, (1, 1, 1)
def meteor():
    """운석과 구르는 돌(반지름 1). 패인 자리는 glow 재질: 뜨거울 때 게임이 그 자리를 달군다. 색은 게임이 정한다"""
    P, F = geodesic(5); rr = random.Random(11); C = [(Vector((rr.uniform(-1, 1), rr.uniform(-1, 1), rr.uniform(-1, 1))).normalized(), rr.uniform(.84, .93)) for _ in range(10)]; D = []
    for i in range(7): y = 1 - 2 * (i + .5) / 7; r = (1 - y * y) ** .5; a = i * 2.39996 + rr.uniform(-.2, .2); D.append((Vector((r * math.cos(a), y, r * math.sin(a))), (.50, .34, .42)[i % 3]))
    V, K, near = [], [], []
    for d in P:
        q = [d.angle(n) / w for n, w in D]; t = min(q); s = min([1.] + [h / d.dot(n) for n, h in C if d.dot(n) > .05]) * (1 - .13 * (1 - smooth((t - .55) / .6))) + (.04 if .9 < t < 1.35 else 0); V.append(tuple(d * s * 1.05)); near.append(t); K.append([.66 if t < .8 else rr.uniform(.92, 1.10)] * 3)
    g = Geo(); g.add(V, F, ['tint_glow' if max(near[i] for i in f) < .98 else 'tint' for f in F], K); return g, (1, 1, 1)


# ---------- 블렌더 물체로 ----------
for fn in (wall, base, rim, port, hatch, tread, garden, oxygen, dish, panel, leg, rocket, greenhouse, tanks, tower, rover, boulder0, boulder1, boulder2, mound, pebble, butte0, butte1, moon, ship, meteor): g, s = fn(); make(fn.__name__, g, s)
export()
