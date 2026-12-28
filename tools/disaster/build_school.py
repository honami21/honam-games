# -*- coding: utf-8 -*-
"""재난에서 살아남기: 교실 맵의 모형(책, 인덱스 탭 계단, 책상, 의자, 자, 공책 계단, 책가방 산, 우유갑, 필통, 나무 블록, 학용품, 교실 둘레)을 만드는 블렌더 스크립트.

블렌더 스킬 실행기로 돌린다(블렌더 5.2 이상):
  python run_in_blender.py --empty tools/disaster/build_school.py -- --out school.glb --pack disaster/models/school.json [--save school.blend]

- 치수와 좌표는 게임과 같게 쓴다: x 오른쪽, y 위, z 앞(미터). 자리와 색은 disaster/newschool.js 가 정한다.
- 재질 이름이 tint 로 시작하면 조각마다 정한 색을 곱하고, glow 가 들어 있으면 스스로 빛난다. light 가 들어 있으면 조금 더 밝게 칠한다.
- 부딪히는 상자는 game.js 의 MAPS.school.SOL 이라 그 크기에 맞춘다. 책가방 산의 높이는 game.js 의 bagH 와 같은 식(bagh)이다.
- 책상은 +z 가 아이가 앉는 쪽이고, 의자는 +z 가 등받이다.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shapes import *

COL.update(tint_light='FFFFFF', page='FBF2DA', page2='E9DCBD', dtop='F0C98F', dgrain='E6BA7C', dedge='C88F55', dunder='B8844F', frame='6CC4B4', frame_d='4BA594', rubber='46515E', tray='E4ECEA', tray_in='9FB4B2',
           seat='F4B66C', seat_e='C98544', ruler_light='BDEFDC', ruler_e='86D0B8', tick='2F7D69', n0='FF9A9A', n1='FFBF75', n2='FFE07A', n3='98DB9C', n4='86C8F5', n5='BFA4F2',
           bag='4E9FE6', bag_d='3B82C6', bag_p='79BDF2', strap_l='6C7EC0', zip='2F4066', teeth='FFE2AF', patch='FFD24A', gold='F0B838', strap='41538A', strap_d='33426F', label='FFF3DA', ink='4B5468',
           milk_light='F4F7FA', milk_b='66BDF1', milk_d='3F9BD6', cow='4C5060', navy='30417A', yell='FFD250', rub_light='F1F3F4', sleeve='69C6B3', sleeve_d='FFFFFF', steel='C4CDD4', steel_d='8E99A5', cork='D9A566',
           lead='3B3E48', woodtip='F3D2A0', band='C7CED6', pinkr='FF9DB0', core='CFA06C', tape='FFE59A', tape_d='F0CB6E', p_red='EE5D5D', p_blue='4E9BE8', p_green='5BBF73', p_yel='FFCF40', p_pur='9B7BE0', p_org='FF9A48',
           wall='FFF7E6', wall_up='FFF3DB', wains='BDE4D3', wains2='AEDAC6', base='9A6943', rail='CB9864', board='2C6B54', board_e='367A61', bframe='BD8450', felt='5FB08E', felt_y='FFD98A', tv='2B3244', tvs='46536E', screen='39465F',
           glow_sky='FFFFFF', glow_cloud='FFFFFF', glow_hill='9AD48A', glow_hill2='7FC277', glow_lamp='FFFDF2', glow_hall='FFF0C9', winframe_light='EEF1F0', sill='FFF6E4', curtain='FFE3A6', curtain_d='F7CF83', pot='E58A5B', soil='7A5238', leaf='6FBF6A', leaf_d='4FA257',
           door='E8B277', door_d='C98C52', glassd='BFE6F5', shine_light='DDF3FB', lk0='FFCF6B', lk1='8FD0F2', lk2='9BDCB0', lk3='FF9F8E', lkw='E9C08A', lkd='B98550', cab='9FB8CC', cab_d='7E98AE', bristle='FFC65A', cage='F2F5F7', cage_b='7FC8EA', shav='F6D9A8', glow_ceil='E9E8E2', glow_ceil2='FFFDF6', lampf='E3E6E8',
           fan='8FDCC8', fan_d='5FB5A2', fan_light='F2FBF8', blade='9FD6F5', blade_d='7CBDE4', skin='FFDABD', skin_d='F5BE9C', hair='3A3038', hair_l='564A54', cape='2F2A36', cape_in='5B4A72', eyew='FFFFFF', iris='5A3A2C', glow_w='FFFFFF', glow_star='FFE14A', mouth='A93A3A', tongue='FF8E8E', blush='FF9F93', lash='2A2228', chalk='FFFFFF',
           fur='F0B064', fur_d='D98F45', furw='FFF4E2', paw='FFB3A6', earin='FF9FA0', eyeb='2B2530', paper0='FFFFFF', paper1='FFF1C4', paper2='D9F0FF', paper3='FFE0E4', paper4='E3F6D9')


def box(g, a, b, r, m, skip=''): return cbox(g, tuple((p + q) / 2 for p, q in zip(a, b)), tuple(abs(q - p) for p, q in zip(a, b)), r, m, skip)
def put(G, g, ry=0., at=(0, 0, 0), s=1.):
    """g 를 y 축으로 돌리고 옮겨 G 에 붙인다"""
    c, n, o = math.cos(ry), math.sin(ry), len(G.v)
    G.v += [(at[0] + s * (x * c + z * n), at[1] + s * y, at[2] + s * (z * c - x * n)) for x, y, z in g.v]; G.f += [[o + i for i in f] for f in g.f]; G.m += g.m; G.c.update({o + i: k for i, k in g.c.items()})
area = lambda P: sum(P[i - 1][0] * P[i][1] - P[i][0] * P[i - 1][1] for i in range(len(P)))
def face(g, P, z, m): g.poly([(x, y, z) for x, y in (P if area(P) > 0 else P[::-1])], m)                 # 앞(+z)을 보는 납작한 그림
def flat(g, P, y, m): g.poly([(x, y, z) for x, z in (P if area(P) < 0 else P[::-1])], m)                 # 위를 보는 납작한 그림
def star(R, r=.5, n=5, cx=0., cy=0., a0=HP): return [(cx + (R if i % 2 == 0 else R * r) * math.cos(a0 + PI * i / n), cy + (R if i % 2 == 0 else R * r) * math.sin(a0 + PI * i / n)) for i in range(2 * n)]
def circ(r, n=14, cx=0., cy=0., sy=1.): return [(cx + r * math.cos(2 * PI * i / n), cy + r * sy * math.sin(2 * PI * i / n)) for i in range(n)]
def heart(s, cx=0., cy=0., n=16): return [(cx + s * .062 * 16 * math.sin(t) ** 3, cy + s * .062 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in (2 * PI * i / n for i in range(n))]
rect = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


# ---------- 책탑 ----------
def book(kind):
    """덮인 책 (8 x 1.5 x 7). 책등은 -x 쪽"""
    g = Geo(); h, t = .75, .17
    for s in (-1, 1): box(g, (-3.86, s * h, -3.5), (4, s * (h - t), 3.5), .06, 'tint')
    A = [(-3.86 - .15 * math.cos(PI * (i / 6 - .5)), lerp(-h, h, i / 6)) for i in range(7)]                # 둥근 책등
    g.strip([(x, y, 3.5) for x, y in A], [(x, y, -3.5) for x, y in A], 'tint', closed=False)
    for z in (3.5, -3.5): P = [(-3.6, -h + t), (-3.6, h - t)] + A[::-1]; g.poly([(x, y, z) for x, y in (P if z > 0 else P[::-1])], 'tint')
    for z, w in ((-2.3, .3), (2.3, .3)): g.strip([(x - .012, y, z + w) for x, y in A], [(x - .012, y, z - w) for x, y in A], 'tint_dark', closed=False)
    g.strip([(x - .014, y, 1.2) for x, y in A[2:5]], [(x - .014, y, -1.2) for x, y in A[2:5]], 'cream', closed=False)
    n = 5; Y = [lerp(-h + t, h - t, i / n) for i in range(n + 1)]                                         # 책장
    for i in range(n):
        m = 'page' if i % 2 == 0 else 'page2'; a, b = Y[i], Y[i + 1]
        g.poly([(-3.7, a, 3.26), (3.74, a, 3.26), (3.74, b, 3.26), (-3.7, b, 3.26)], m); g.poly([(3.74, a, -3.26), (-3.7, a, -3.26), (-3.7, b, -3.26), (3.74, b, -3.26)], m); g.poly([(3.74, a, 3.26), (3.74, a, -3.26), (3.74, b, -3.26), (3.74, b, 3.26)], m)
    y = h + .012
    if kind == 0:
        for q in (rect(-3.1, -2.95, 3.5, -2.75), rect(-3.1, 2.75, 3.5, 2.95), rect(-3.1, -2.75, -2.9, 2.75), rect(3.3, -2.75, 3.5, 2.75)): flat(g, q, y, 'tint_dark')
        flat(g, star(1.75, .52, 5, .2, 0, PI), y, 'cream')
    elif kind == 1:
        flat(g, circ(2.1, 20, .2), y, 'cream'); flat(g, circ(1.55, 18, .75), y + .012, 'tint')
        for x, z in ((-2.6, -2.5), (3, -2.5), (-2.6, 2.5), (3, 2.5)): flat(g, circ(.28, 8, x, z), y, 'tint_dark')
    else:
        flat(g, rect(-3.6, -3.3, -2.5, 3.3), y, 'tint_dark'); flat(g, rect(-1.6, -1.5, 3.2, 1.5), y, 'cream')
        for z in (-.6, .1, .8): flat(g, rect(-1.1, z - .07, 2.7, z + .07), y + .012, 'tint_dark')
    return g
for k in range(3): make('book%d' % k, book(k), [8, 1.5, 7])

def tab():
    """책장 사이에서 나온 인덱스 탭 (계단 한 칸: 너비 .72, 두께 .3, 길이 1.8). +z 끝이 둥글다"""
    g = Geo(); O = [(-.36, -.9), (.36, -.9)] + [(.36 - .2 + .2 * math.sin(a), .9 - .3 + .3 * math.cos(a)) for a in (HP * (1 - i / 3) for i in range(4))] + [(-.36 + .2 - .2 * math.sin(a), .9 - .3 + .3 * math.cos(a)) for a in (HP * i / 3 for i in range(4))]
    lo, hi = [(x, -.15, z) for x, z in O][::-1], [(x, .15, z) for x, z in O][::-1]; g.strip(lo, hi, 'tint_dark'); g.poly(hi, 'tint'); g.poly(lo[::-1], 'tint_dark')
    flat(g, rect(-.3, .5, .3, .74), .152, 'cream'); return g
make('tab', tab(), [.72, .3, 1.8])

def eraser():
    """지우개 (1.7 x 1.2 x 1.5)"""
    g = Geo(); cbox(g, (0, 0, 0), (1.7, 1.2, 1.5), .16, 'rub_light'); box(g, (-.87, -.615, -.765), (.33, .615, .765), .05, 'sleeve', '')
    box(g, (-.45, -.63, -.78), (-.05, .63, .78), .05, 'sleeve_d'); return g
make('eraser', eraser(), [1.7, 1.2, 1.5])
def sharp():
    """연필깎이 (1.7 x 1.2 x 1.5)"""
    g = Geo(); O = [(-.85, -.6), (.85, -.6), (.85, .15), (.3, .6), (-.85, .6)]; plate(g, O, .75, 'p_red'); i = len(g.v)
    for z in (-.77, .77): P = [(-.6, -.32), (.6, -.32), (.6, -.12), (-.6, -.12)]; g.poly([(x, y, z) for x, y in (P if z > 0 else P[::-1])], 'label')
    box(g, (-.7, .6, -.5), (.25, .7, .5), .03, 'steel', 'y'); g.poly([(-.35 + .16 * math.cos(2 * PI * k / 8), .712, .16 * -math.sin(2 * PI * k / 8)) for k in range(8)], 'steel_d')
    g.poly([(.862, -.18 + .3 * math.cos(2 * PI * k / 10), .3 * math.sin(2 * PI * k / 10)) for k in range(10)], 'lead'); return g
make('sharp', sharp(), [1.7, 1.2, 1.5])
def dice():
    """주사위 (1.7 x 1.2 x 1.5 상자에 맞춰 늘려 쓴다)"""
    g = Geo(); cbox(g, (0, 0, 0), (1.5, 1.5, 1.5), .17, 'rub_light'); q = .36
    PIP = {1: [(0, 0)], 2: [(-q, -q), (q, q)], 3: [(-q, -q), (0, 0), (q, q)], 4: [(-q, -q), (q, q), (-q, q), (q, -q)], 5: [(-q, -q), (q, q), (-q, q), (q, -q), (0, 0)], 6: [(-q, -q), (-q, 0), (-q, q), (q, -q), (q, 0), (q, q)]}
    for n, f in ((1, lambda a, b: (a, .762, -b)), (6, lambda a, b: (a, -.762, b)), (2, lambda a, b: (a, b, .762)), (5, lambda a, b: (-a, b, -.762)), (3, lambda a, b: (.762, b, -a)), (4, lambda a, b: (-.762, b, a))):
        for cx, cy in PIP[n]: r = .24 if n == 1 else .14; g.poly([f(cx + r * math.cos(2 * PI * k / 8), cy + r * math.sin(2 * PI * k / 8)) for k in range(8)], 'p_red' if n in (1, 4) else 'ink')
    return g
make('dice', dice(), [1.5, 1.5, 1.5])


# ---------- 책상과 의자 ----------
def desk():
    """윗면 22 x 14, 높이 9. 서랍은 +z 쪽이 열려 있다"""
    g = Geo(); R = lambda e, y: hring(11 - e, -7 + e, 7 - e, 1.3 - e * .5, y, 4)
    r = [R(.12, 8.3), R(0, 8.42), R(0, 8.86), R(.14, 9)]; stack(g, r, ['dedge', 'dedge', 'dtop'], 'dtop'); g.poly(r[0][::-1], 'dunder')
    for x, z, w, t in ((-4, -4.6, 6, .1), (3.5, -2.1, 7, .13), (-2.5, .9, 7.6, .11), (5, 3.6, 4.6, .1), (-6.4, 4.4, 3.4, .09)): flat(g, [(x + w * math.cos(a), z + t * math.sin(a) + .22 * math.sin(a * .5) ** 2) for a in (2 * PI * i / 10 for i in range(10))], 9.012, 'dgrain')
    box(g, (-9.6, 6.3, -6), (9.6, 6.55, 5.8), .08, 'tray', ''); box(g, (-9.6, 6.5, -6), (-9.3, 8.3, 5.8), .06, 'tray', 'yY'); box(g, (9.3, 6.5, -6), (9.6, 8.3, 5.8), .06, 'tray', 'yY'); box(g, (-9.4, 6.5, -6), (9.4, 8.3, -5.7), .05, 'tray', 'yYxX')
    box(g, (-8.6, 6.55, -4.5), (-1.4, 7.3, 4.6), .08, 'n4', 'y'); box(g, (-8.2, 7.3, -4), (-1.8, 7.8, 4.3), .06, 'n1', 'y'); box(g, (1.2, 6.55, -3.5), (7.6, 7.5, 4.9), .1, 'n5', 'y')
    for x in (-9.8, 9.8):
        for z in (-5.7, 5.7): tube(g, [(x, .5, z), (x, 8.35, z)], .46, 10, 'frame'); lathe(g, [(.62, 0), (.66, .25), (.62, .85), (.48, .95)], 10, 'rubber', False, (x, z)); lathe(g, [(.62, 7.7), (.62, 8.3)], 10, 'frame_d', False, (x, z))
        tube(g, [(x, 5.9, -5.7), (x, 5.9, 5.7)], .28, 8, 'frame_d')
    tube(g, [(-9.8, 5.9, -5.7), (9.8, 5.9, -5.7)], .28, 8, 'frame_d'); tube(g, [(10.4, 7.6, 1.5), (11.2, 7.5, 1.5), (11.6, 7, 1.5), (11.3, 6.5, 1.5)], .16, 6, 'steel'); return g
make('desk', desk())

def chair():
    """앉는 판 9 x 8.6, 높이 4.5. 등받이는 +z 쪽"""
    g = Geo(); R = lambda e, y: hring(4.5 - e, -4.3 + e, 4.3 - e, 1.3 - e * .5, y, 4)
    r = [R(.1, 4), R(0, 4.1), R(0, 4.38), R(.12, 4.5)]; stack(g, r, ['seat_e', 'seat_e', 'seat'], 'seat'); g.poly(r[0][::-1], 'seat_e')
    flat(g, circ(.55, 12), 4.512, 'seat_e')
    N = 8; X = [lerp(-4.3, 4.3, i / N) for i in range(N + 1)]; top = lambda x: 10.6 - .5 * (abs(x) / 4.3) ** 4; bot = lambda x: 6.6 + .5 * (abs(x) / 4.3) ** 4; zz = lambda x: 5.0 - .45 * (x / 4.3) ** 2
    F = lambda z: [(x, bot(x), zz(x) + z) for x in X] + [(x, top(x), zz(x) + z) for x in X[::-1]]                 # 살짝 굽은 등받이
    a, b = F(-.22), F(.22); n = len(a)
    for i in range(N): g.poly([a[i + 1], a[i], a[n - 1 - i], a[n - 2 - i]], 'seat'); g.poly([b[i], b[i + 1], b[n - 2 - i], b[n - 1 - i]], 'seat')
    g.strip(a, b, 'seat_e')
    face(g, [(x, y) for x, y in rrect2(2.6, .8, .38, 9.4)], 4.72, 'seat_e')
    for x in (-3.9, 3.9):
        tube(g, [(x, .5, 4.1), (x, 4.6, 4.3), (x, 7.4, 4.95), (x, 9.6, 5.05)], .36, 8, 'frame'); tube(g, [(x, .5, -3.9), (x, 4.05, -3.6)], .36, 8, 'frame'); tube(g, [(x, 3.8, -3.6), (x, 3.8, 4.2)], .26, 6, 'frame_d')
        for z in (4.1, -3.9): lathe(g, [(.5, 0), (.52, .2), (.5, .7), (.38, .78)], 8, 'rubber', False, (x, z))
    tube(g, [(-3.9, 2, 4.2), (3.9, 2, 4.2)], .22, 6, 'frame_d'); return g
def rrect2(w, h, r, cy): return [(x, y) for x, y, _ in rrect(w, h, r, 3, 0, cy)]
make('chair', chair())

def ruler():
    """바닥에서 의자까지 걸친 자. 윗면이 (0, 0) 에서 (-8, 4.5) 로 올라간다. 너비 2.4"""
    g = Geo(); L = math.hypot(8, 4.5); u, n = Vector((-8 / L, 4.5 / L, 0)), Vector((4.5 / L, 8 / L, 0)); at = lambda s, h, z: tuple(u * s + n * h + Vector((0, 0, z)))
    O = [(-.35, -.2, 'ruler_e'), (L + .5, -.2, 'ruler_e')]
    A = [at(-.35, -.2, 1.2), at(-.35, 0, 1.2), at(-.35, 0, -1.2), at(-.35, -.2, -1.2)]; B = [at(L + .5, -.2, 1.2), at(L + .5, 0, 1.2), at(L + .5, 0, -1.2), at(L + .5, -.2, -1.2)]
    g.poly([A[1], A[2], B[2], B[1]], 'ruler_light'); g.poly([A[0], A[1], B[1], B[0]], 'ruler_e'); g.poly([A[3], B[3], B[2], A[2]], 'ruler_e'); g.poly([A[0], B[0], B[3], A[3]], 'ruler_e'); g.poly([A[0], A[3], A[2], A[1]], 'ruler_e'); g.poly([B[0], B[1], B[2], B[3]], 'ruler_e')
    for i in range(30):
        s = .1 + i * .31; w = .95 if i % 5 == 0 else .45; g.poly([at(s, .012, 1.2), at(s + .07, .012, 1.2)][::-1] + [at(s, .012, 1.2 - w), at(s + .07, .012, 1.2 - w)], 'tick')
    for i in range(6): s = .32 + i * 1.55; g.poly([at(s + .16 * math.cos(-2 * PI * k / 8), .012, -.1 + .16 * math.sin(-2 * PI * k / 8)) for k in range(8)], 'tick')
    return g
make('ruler', ruler())

def notes():
    """어긋나게 쌓은 공책 계단. x = 0 에서 시작해 -x 로 올라간다. 한 권 높이 .375, 어긋난 너비 .6, z 폭 2.2"""
    g = Geo()
    for k in range(12):
        x0, y0 = -k * .6, k * .375; m = 'n%d' % (k * 5 % 6); box(g, (-8, y0 + .3, -1.1), (x0, y0 + .375, 1.1), .03, m, 'y'); box(g, (-8, y0, -1.1), (x0, y0 + .07, 1.1), .02, m, 'Y')
        box(g, (-7.9, y0 + .07, -1.04), (x0 - .07, y0 + .3, 1.04), 0, 'page' if k % 2 else 'page2', 'yYx'); flat(g, rect(x0 - .5, -.72, x0 - .14, .72), y0 + .387, 'label')
    return g
make('notes', notes())


# ---------- 책가방 산 ----------
BA, BB, BH = 14.5, 12., 5.6                                                    # 반길이, 반너비, 높이
PK = (-5.2, 6., 7.4, 2.4, .6)                                                  # 앞주머니: 가운데 u, 반길이, 반너비, 모서리, 두께
def expo(u): return lerp(5., 2.5, smooth((u + 5) / 10))                        # 바닥 쪽(-u)은 네모나고 손잡이 쪽(+u)은 둥글다
def sdr(x, z, hx, hz, r): a, b = abs(x) - hx + r, abs(z) - hz + r; return math.hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - r
def bagh(u, v, pocket=True):
    """책가방 산의 높이 (u: 길이 쪽, +u 가 손잡이. v: 너비 쪽). game.js 의 bagH 와 같은 식"""
    if abs(u) >= BA or abs(v) >= BB: return 0.
    p = expo(u); q = (abs(u / BA) ** p + abs(v / BB) ** p) ** (1 / p)
    return 0. if q >= 1 else BH * (1 - q ** 3) + (PK[4] * smooth(-sdr(u - PK[0], v, *PK[1:4]) / 1.2) if pocket else 0.)
def ribbon(g, A, B, m):
    """위를 보는 띠 (어느 쪽으로 놓였든 앞면이 위로 오게)"""
    a, b, c = Vector(A[0]), Vector(A[1]), Vector(B[0]); up_ = (b - a).cross(c - a).y > 0; g.strip(A if up_ else B, B if up_ else A, m, closed=False)
def edge(q, a):
    """가운데에서 a 쪽으로 나간, 크기 q 인 둘레의 점"""
    c, s_ = math.cos(a), math.sin(a); lo, hi = 0., 30.
    for _ in range(40):
        m = (lo + hi) / 2; u, v = c * m, s_ * m; p = expo(u)
        if (abs(u / BA) ** p + abs(v / BB) ** p) ** (1 / p) < q: lo = m
        else: hi = m
    return c * lo, s_ * lo
def around(q, n): return [edge(q, a) for a in (2 * PI * i / n for i in range(n))]
def bag():
    g = Geo(); N = 64; Q = [1.004, .975, .94, .89, .83, .76, .68, .58, .46, .32, .16]; up3 = lambda P, d=0.: [(u, bagh(u, v) + d, v) for u, v in P]
    # 몸통은 u, v 모눈으로 만들면 주머니 가장자리가 뭉개지니, 주머니 바깥은 둘레를 줄여 가는 고리로 만들고 주머니는 따로 덮는다
    rings = [[(u, -.15, v) for u, v in around(1.004, N)[::-1]]] + [[(u, bagh(u, v, False), v) for u, v in around(q, N)[::-1]] for q in Q[1:]]
    stack(g, rings, ['bag_d'] + ['bag'] * (len(rings) - 2), 'bag')
    P = up3(around(.965, 60), .03); tube(g, P + P[:2], .24, 6, 'zip')                                                    # 바닥 둘레의 굵은 테두리
    # 지퍼: 손잡이 쪽을 크게 도는 띠, 이빨, 고리
    A = [math.radians(a) for a in range(-118, 119, 5)]; a, b = up3([edge(.79, t) for t in A], .05), up3([edge(.70, t) for t in A], .05); ribbon(g, a, b, 'zip')
    for i in range(len(A) - 1):
        q = [Vector(p) for p in (a[i], a[i + 1], b[i + 1], b[i])]; c, d = q[0].lerp(q[3], .33), q[0].lerp(q[3], .67); e, f = q[1].lerp(q[2], .33), q[1].lerp(q[2], .67); L = [tuple(p + Vector((0, .04, 0))) for p in (c, c.lerp(e, .55), d.lerp(f, .55), d)]; ribbon(g, [L[0], L[1]], [L[3], L[2]], 'teeth')
    e = Vector(a[0]).lerp(Vector(b[0]), .5); limb(g, [tuple(e + Vector(k)) for k in ((0, .2, 0), (-.7, .32, .3), (-1.7, .3, .5))], [.34, .3, .5], 7, 'gold', .45)
    # 앞주머니: 가장자리는 굵은 테두리로 또렷하게, 가운데에 별
    def pk(d, h, k=1.):                                                          # 가장자리에서 d 만큼 안쪽의 둘레 (변마다 점을 넣어 굽은 몸통을 따라간다)
        R = rrect(2 * (PK[1] - d), 2 * (PK[2] - d), max(.25, PK[3] - d), 4, 0); O = []
        for i, a_ in enumerate(R): b_ = R[(i + 1) % len(R)]; m = 6 if math.dist(a_, b_) > 3 else 1; O += [(lerp(a_[0], b_[0], j / m) * k, lerp(a_[1], b_[1], j / m) * k) for j in range(m)]
        return [(x + PK[0], bagh(x + PK[0], z) + h, z) for x, z in O]
    P = [pk(0, .02)[::-1], pk(.3, .03)[::-1], pk(.6, .03)[::-1], pk(.9, .03)[::-1], pk(1.25, .03)[::-1]] + [pk(1.25, .03, k)[::-1] for k in (.72, .45, .2)]; stack(g, P, ['bag_d', 'bag_p', 'bag_p', 'bag_p', 'bag_p', 'bag_p', 'bag_p'], 'bag_p'); T = pk(.42, .1); tube(g, T + T[:2], .2, 6, 'teeth')
    F = [(PK[0] + 3.2, bagh(PK[0] + 3.2, z) + .1, z) for z in (lerp(-5.6, 5.6, i / 10) for i in range(11))]; ribbon(g, [(u + .5, bagh(u + .5, z) + .1, z) for u, y, z in F], F, 'zip')       # 주머니 지퍼
    limb(g, [(PK[0] + 3.45, bagh(PK[0] + 3.4, 5.2) + .2, 5.2), (PK[0] + 2.7, bagh(PK[0] + 2.7, 5.3) + .25, 5.3), (PK[0] + 1.8, bagh(PK[0] + 1.8, 5.3) + .22, 5.3)], [.26, .22, .4], 7, 'gold', .45)
    c = (PK[0] - 1.5, 0.); S = star(2.75, .5, 5, *c, 0)
    for i in range(10): L = [S[i], S[(i + 1) % 10], c]; g.poly([(x, bagh(x, z) + .1, z) for x, z in (L if area(L) < 0 else L[::-1])], 'patch')
    # 손잡이 고리와 어깨끈
    y = bagh(11.6, 0); tube(g, [(11.4, bagh(11.4, -2.1) - .3, -2.1), (12.3, y + 1.2, -2.0), (13, y + 1.9, -1.3), (13.3, y + 2.15, 0), (13, y + 1.9, 1.3), (12.3, y + 1.2, 2.0), (11.4, bagh(11.4, 2.1) - .3, 2.1)], .42, 8, 'strap')
    C = [(11.6, 2.6), (14.8, 3.4), (17.2, 5.4), (18, 8.2), (16.8, 11), (13.6, 12.8), (9, 13.5), (4, 13.2), (-.5, 11.6)]
    for s_ in (-1, 1):
        P = [Vector((x, 0, s_ * z)) for x, z in smoothen(C)]; L, Rr = [], []; n = len(P)
        for i, p in enumerate(P):
            t = (P[min(i + 1, n - 1)] - P[max(i - 1, 0)]).normalized(); w = Vector((-t.z, 0, t.x)) * lerp(1.35, .8, smooth((i / n - .45) / .15)); L.append(p + w); Rr.append(p - w)
        for y0, y1, m0, m1, k in ((0, .34, 'strap_d', 'strap', 1.), (.34, .36, 'strap_l', 'strap_l', .12)):
            A_, B_ = [q.lerp(r, .5 - k / 2) for q, r in zip(L, Rr)], [q.lerp(r, .5 + k / 2) for q, r in zip(L, Rr)]; Y = lambda S_, y_: [(p.x, y_, p.z) for p in S_]
            ribbon(g, Y(A_, y1), Y(B_, y1), m1)
            if s_ > 0: g.strip(Y(A_, y1), Y(A_, y0), m0, closed=False); g.strip(Y(B_, y0), Y(B_, y1), m0, closed=False)
            else: g.strip(Y(A_, y0), Y(A_, y1), m0, closed=False); g.strip(Y(B_, y1), Y(B_, y0), m0, closed=False)
    return g
def smoothen(P, k=3):
    """점들을 지나는 부드러운 줄 (캐트멀롬)"""
    R = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        for j in range(k): t = j / k; R.append(tuple(.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s_) * t * t + (3 * q - p - 3 * r + s_) * t ** 3) for p, q, r, s_ in zip(a, b, c, d)))
    return R + [P[-1]]
make('bag', bag())


# ---------- 바닥의 학용품 ----------
def milk():
    """우유갑 5.6 x 5.6, 어깨 높이 7, 꼭대기 9.6. 지붕의 용마루는 x 방향"""
    g = Geo(); s = 2.8; sq = lambda e, y: hring(s - e, -s + e, s - e, .22, y, 1)
    stack(g, [sq(.05, 0), sq(0, .15), sq(0, 2.2), sq(0, 7)], ['milk_d', 'milk_b', 'milk_light'])
    for z in (-1, 1): P = [(-s, 7, z * s), (s, 7, z * s), (s, 8.75, z * .2), (-s, 8.75, z * .2)]; g.poly(P if z > 0 else P[::-1], 'milk_b')                # 지붕
    for x in (-1, 1): P = [(x * s, 7, s), (x * s, 7, -s), (x * s * .97, 8.75, -.2), (x * s * .97, 8.75, .2)]; g.poly(P if x > 0 else P[::-1], 'milk_d')
    box(g, (-s, 8.7, -.2), (s, 9.6, .2), .05, 'milk_light', 'y')
    W = [(lerp(-s, s, i / 12), 2.2 + .34 * math.sin(i * PI / 3)) for i in range(13)]
    for k in range(4):
        f = Geo(); face(f, [(-s, 1.6), (s, 1.6)] + W[::-1], s + .014, 'milk_b')
        if k % 2 == 0:                                                            # 우유 방울 무늬
            D = [(1.25 * math.sin(t) * (1 - .0 * t), 4.35 - 1.25 * math.cos(t)) for t in (PI * i / 9 for i in range(-7, 8))]; face(f, D + [(0, 6.4)], s + .014, 'milk_b'); face(f, circ(.3, 8, -.5, 4.1), s + .028, 'milk_light')
        else:                                                                     # 젖소 얼룩
            for cx, cy, r, sy in ((-1.35, 5.7, .95, .7), (1.25, 4.3, 1.05, .8), (-.9, 3.45, .55, .8), (1.7, 6.3, .5, .7)): face(f, [(cx + r * (1 + .22 * math.sin(3 * a + cx)) * math.cos(a), cy + r * sy * (1 + .22 * math.sin(3 * a + cx)) * math.sin(a)) for a in (2 * PI * i / 12 for i in range(12))], s + .014, 'cow')
        put(g, f, HP * k)
    return g
make('milk', milk())
def pencil(g=None, L=8., r=.45, m='tint', at=(0, 0, 0)):
    """누운 연필 (x 방향)"""
    g = g or Geo(); hx = lambda x, q: [(at[0] + x, at[1] + q * math.sin(PI * i / 3 + PI / 6), at[2] - q * math.cos(PI * i / 3 + PI / 6)) for i in range(6)]; a = -L / 2
    R = [hx(a, r * .82), hx(a + .1, r * .95), hx(a + .55, r * .95), hx(a + .55, r * 1.04), hx(a + 1.05, r * 1.04), hx(a + 1.05, r), hx(L / 2 - 1.25, r), hx(L / 2 - .38, r * .33), hx(L / 2, .03)]; g.poly(R[0][::-1], 'pinkr')
    for A, B, k in zip(R, R[1:], ['pinkr', 'pinkr', 'band', 'band', 'band', m, 'woodtip', 'lead']): g.strip(A, B, k)
    return g
make('pencil', pencil(), [8, .9, .9])
def marker():
    """누운 형광펜 (길이 7, 지름 1.2)"""
    g = Geo(); c = lambda x, q: [(x, q * math.sin(2 * PI * i / 10), -q * math.cos(2 * PI * i / 10)) for i in range(10)]; R = [c(-3.5, .42), c(-3.4, .5), c(1, .52), c(1, .6), c(3.3, .6), c(3.5, .48)]; g.poly(R[0][::-1], 'tint_dark')
    for A, B, k in zip(R, R[1:], ['tint_dark', 'cream', 'tint', 'tint', 'tint']): g.strip(A, B, k)
    g.poly(R[-1], 'tint_dark'); box(g, (1.2, .55, -.14), (3.9, .72, .14), .04, 'tint_dark', 'y'); return g
make('marker', marker(), [7, 1.2, 1.2])
def pcase():
    """필통 16 x 3.9 x 6. 노랑과 남색 줄무늬"""
    g = Geo(); X = [-8, -7.8, -7.2, -5.6, -3.7, -1.8, .1, 2, 3.9, 5.8, 7.2, 7.8, 8]; S = [.62, .82, .95, 1, 1, 1, 1, 1, 1, 1, .95, .82, .62]
    n = 24; loft(g, [(x, 1.95, 1.95 * k, 3 * (.9 + .1 * k)) for x, k in zip(X, S)], n, lambda j, i: 'yell' if j % 2 else 'navy', 6.)
    g.poly([g.v[i] for i in range(n)][::-1], 'navy')
    a = [(x, 3.912, -.32) for x in (-6.6, 3.2)]; g.poly([(-6.6, 3.914, -.32), (-6.6, 3.914, .32), (3.4, 3.914, .32), (3.4, 3.914, -.32)], 'zip')
    for i in range(16): x = -6.4 + i * .62; flat(g, rect(x, -.13, x + .34, .13), 3.93, 'teeth')
    limb(g, [(3.5, 4.0, 0), (4.6, 4.08, .5), (5.6, 4.05, .7)], [.3, .3, .45], 6, 'gold', .5); return g
make('pcase', pcase())
def wblock():
    """나무 블록 (한 변 1). 면마다 테두리와 무늬"""
    g = Geo(); cbox(g, (0, 0, 0), (1, 1, 1), .055, 'tint'); sh = [star(.27, .5), heart(.27, 0, .02), circ(.24, 14), [(-.25, -.2), (.25, -.2), (0, .26)]]
    for k, (ry, up_) in enumerate(((0, 0), (HP, 0), (PI, 0), (-HP, 0), (0, 1))):
        f = Geo(); face(f, rrect2(.74, .74, .09, 0), .503, 'cream'); face(f, sh[k % 4], .507, 'tint_dark')
        if up_: f.v = [(x, z, -y) for x, y, z in f.v]
        put(g, f, ry)
    return g
make('wblock', wblock(), [1, 1, 1])
def cyl():
    g = Geo(); lathe(g, [(.5, -.5), (.5, .46), (.46, .5)], 20, 'tint'); flat(g, circ(.32, 16), .507, 'cream'); return g
make('cyl', cyl(), [1, 1, 1])
def cup():
    """연필꽂이: 반지름 1.6, 높이 4.2"""
    g = Geo(); lathe(g, [(1.5, 0), (1.6, .12), (1.6, 1.1)], 18, 'tint', False); lathe(g, [(1.6, 1.1), (1.6, 2.4)], 18, 'cream', False); lathe(g, [(1.6, 2.4), (1.6, 4.05), (1.54, 4.2), (1.4, 4.2), (1.36, 4.05), (1.36, 3.2)], 18, 'tint', False); flat(g, circ(1.36, 18), 3.25, 'lead')
    for i, (x, z, tx, tz, c, h) in enumerate(((-.6, -.3, -1.1, -.7, 'p_yel', 7.6), (.55, -.5, 1.2, -.8, 'p_red', 7.1), (.1, .6, .1, 1.3, 'p_blue', 7.9), (-.5, .55, -1.3, .9, 'p_green', 6.7))):
        a, b = Vector((x, 3.2, z)), Vector((tx, h, tz)); d = (b - a).normalized(); limb6 = lambda p, r: [tuple(p + (Vector((1, 0, 0)) * math.cos(2 * PI * k / 6) - Vector((0, 0, 1)) * math.sin(2 * PI * k / 6)) * r) for k in range(6)]
        R = [limb6(a, .27), limb6(b - d * .85, .27), limb6(b - d * .25, .09), limb6(b, .02)]
        for A, B, m in zip(R, R[1:], [c, 'woodtip', 'lead' if i % 2 else c]): g.strip(A, B, m)
    f = Geo(); face(f, star(.5, .5, 5, 0, 1.75), 1.612, 'tint_dark'); put(g, f, .3); return g
make('cup', cup())
def openbook():
    """펼친 공책 9 x 6.4 (두께 .2)"""
    g = Geo(); box(g, (-4.6, 0, -3.3), (4.6, .06, 3.3), .02, 'n4', 'y'); N = 6; H_ = [.08, .17, .2, .2, .18, .14, .08]
    for s in (-1, 1):
        A = [(s * lerp(.03, 4.4, i / N), H_[i], -3.1) for i in range(N + 1)]; B = [(x, y, 3.1) for x, y, _ in A]
        for i in range(N): q = [A[i], B[i], B[i + 1], A[i + 1]]; g.poly(q if s > 0 else q[::-1], 'page')
        for k in range(8): z = -2.3 + k * .66; flat(g, rect(s * .5, z, s * 4.0, z + .05), .212, 'n4')
        g.poly([(s * 4.4, .06, 3.1), (s * 4.4, .06, -3.1), (s * 4.4, .08, -3.1), (s * 4.4, .08, 3.1)] if s > 0 else [(s * 4.4, .06, -3.1), (s * 4.4, .06, 3.1), (s * 4.4, .08, 3.1), (s * 4.4, .08, -3.1)], 'page2')
    flat(g, star(.7, .5, 5, 2.9, 1.7, 0), .22, 'p_yel'); flat(g, heart(.6, -2.7, 1.5), .22, 'p_red'); return g
make('openbook', openbook())
def glue():
    """딱풀: 반지름 1.25, 높이 5.5"""
    g = Geo(); prof = [(1.18, 0, 'p_green'), (1.25, .1, 'p_green'), (1.25, .9, 'p_green'), (1.15, .92, 'label'), (1.15, 3.6, 'label'), (1.25, 3.62, 'p_yel'), (1.25, 5.3, 'p_yel'), (1.1, 5.5, 'p_yel')]
    for (r0, y0, _), (r1, y1, m) in zip(prof, prof[1:]): lathe(g, [(r0, y0), (r1, y1)], 20, m, False)
    flat(g, circ(1.1, 20), 5.5, 'p_yel')
    for k in range(2): f = Geo(); face(f, circ(.62, 14, 0, 2.3), 1.17, 'p_green'); face(f, star(.42, .5, 5, 0, 2.3), 1.19, 'label'); put(g, f, k * PI + .5)
    return g
make('glue', glue())
def tape():
    """누운 테이프: 바깥 반지름 2.2, 안 반지름 1.35, 높이 1.6"""
    g = Geo(); lathe(g, [(2.12, 0), (2.2, .08), (2.2, 1.52), (2.12, 1.6)], 26, 'tape', False); lathe(g, [(2.12, 1.6), (1.55, 1.6)], 26, 'tape_d', False); lathe(g, [(1.55, 1.6), (1.38, 1.6), (1.35, 1.55), (1.35, 0)], 26, 'core', False); return g
make('tape', tape())

# ---------- 작은 것들 (걸리지 않는다) ----------
def clip():
    g = Geo(); P = [(.5, -.28), (-.42, -.28), (-.62, -.1), (-.62, .1), (-.42, .28), (.5, .28), (.68, .12), (.68, -.02), (.5, -.16), (-.3, -.16), (-.4, 0), (-.3, .14), (.36, .14)]; tube(g, [(x, .06, z) for x, z in P], .045, 5, 'tint'); return g
make('clip', clip())
def wad():
    random.seed(7); P, F = geodesic(2); g = Geo()
    for f in F: g.add([tuple(P[i] * (.42 * (.78 + .34 * random.Random(i).random())) + Vector((0, .34, 0))) for i in f], [[0, 1, 2]], ['page', 'page2', 'cream'][sum(f) % 3])
    return g
make('wad', wad(), None, 1)
def shaving():
    g = Geo(); n = 9; A = [(.1 * math.cos(a), .06 + .03 * i, .1 * math.sin(a)) for i, a in ((i, i * .62) for i in range(n))]; B = [((.5 + .05 * math.sin(i * 2.1)) * math.cos(a), .16 + .05 * i, (.5 + .05 * math.sin(i * 2.1)) * math.sin(a)) for i, a in ((i, i * .62) for i in range(n))]
    g.strip(A, B, 'shav', closed=False); g.strip(B, A, 'shav', closed=False); C = [(x * 1.13, y + .015, z * 1.13) for x, y, z in B]; g.strip(B, C, 'tint', closed=False); g.strip(C, B, 'tint', closed=False); return g
make('shaving', shaving())
def button():
    g = Geo(); lathe(g, [(.42, 0), (.45, .06), (.42, .13), (.32, .1)], 14, 'tint')
    for x, z in ((-.1, -.1), (.1, -.1), (-.1, .1), (.1, .1)): flat(g, circ(.045, 6, x, z), .112, 'ink')
    return g
make('button', button())
def sticker(): g = Geo(); flat(g, star(.62, .55), .014, 'cream'); flat(g, star(.5, .55), .022, 'tint'); return g
make('sticker', sticker())


# ---------- 교실 둘레 ---------- 벽은 앞(+z)을 보게 만들어 돌려 붙인다. 안쪽 크기 208 x 196, 높이 74
def wains(g, x0, x1):
    n = max(1, round((x1 - x0) / 8.5)); w = (x1 - x0) / n
    for i in range(n): quad(g, x0 + i * w, 2.4, x0 + (i + 1) * w, 13.6, 0, 'wains' if i % 2 else 'wains2')
    box(g, (x0, 0, 0), (x1, 2.4, .9), .18, 'base', 'xXzy'); box(g, (x0, 13.6, 0), (x1, 14.9, 1.1), .22, 'rail', 'xXz')
def frame4(g, x0, y0, x1, y1, w, z0, z1, m, b=.2): box(g, (x0, y0, z0), (x1, y0 + w, z1), b, m, 'z'); box(g, (x0, y1 - w, z0), (x1, y1, z1), b, m, 'z'); box(g, (x0, y0 + w, z0), (x0 + w, y1 - w, z1), b, m, 'zyY'); box(g, (x1 - w, y0 + w, z0), (x1, y1 - w, z1), b, m, 'zyY')
def paper(g, cx, cy, w, h, z, k):
    face(g, rect(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2), z, 'paper%d' % (k % 5)); q = z + .06; s = min(w, h) * .34; k %= 7
    if k == 0: face(g, circ(s * .55, 12, cx + s * .5, cy + s * .45), q, 'p_yel'); face(g, [(cx - w * .44, cy - h * .42), (cx + w * .44, cy - h * .42), (cx + w * .2, cy - h * .05), (cx - w * .12, cy - h * .2)], q + .05, 'p_green')
    elif k == 1: face(g, rect(cx - s * .7, cy - s, cx + s * .7, cy + .1 * s), q, 'p_org'); face(g, [(cx - s, cy + .1 * s), (cx + s, cy + .1 * s), (cx, cy + s)], q, 'p_red'); face(g, rect(cx - s * .2, cy - s, cx + s * .2, cy - s * .4), q + .05, 'label')
    elif k == 2:
        for i in range(5): a = HP + 2 * PI * i / 5; face(g, circ(s * .36, 9, cx + s * .48 * math.cos(a), cy + s * .3 + s * .48 * math.sin(a)), q, 'pinkr')
        face(g, circ(s * .3, 9, cx, cy + s * .3), q + .05, 'p_yel'); face(g, rect(cx - .1 * s, cy - s * 1.2, cx + .1 * s, cy - s * .25), q, 'p_green')
    elif k == 3: face(g, heart(s, cx, cy), q, 'p_red')
    elif k == 4: face(g, star(s, .5, 5, cx, cy), q, 'p_yel')
    elif k == 5: face(g, circ(s * .8, 14, cx - s * .1, cy, .62), q, 'p_blue'); face(g, [(cx + s * .5, cy), (cx + s * 1.1, cy + s * .5), (cx + s * 1.1, cy - s * .5)], q, 'p_blue'); face(g, circ(s * .1, 6, cx - s * .45, cy + s * .12), q + .05, 'label')
    else: [face(g, [(cx + r * math.cos(a), cy - s * .5 + r * math.sin(a)) for a in (PI * i / 10 for i in range(11))], q + .02 * i_, c) for i_, (r, c) in enumerate(((s * 1.15, 'p_red'), (s * .92, 'p_yel'), (s * .7, 'p_green'), (s * .48, 'p_blue'), (s * .26, 'paper0')))]
    face(g, circ(.42, 7, cx, cy + h / 2 - .7), q + .1, 'p_red' if k % 2 else 'p_blue')
def bulletin(g, x0, y0, x1, y1, m, L): frame4(g, x0, y0, x1, y1, 1.3, 0, 1.1, 'rail'); quad(g, x0 + 1, y0 + 1, x1 - 1, y1 - 1, .3, m); [paper(g, *p[:4], .42 + .01 * i, p[4]) for i, p in enumerate(L)]

def north():
    """칠판 벽"""
    g = Geo(); quad(g, -104, 14, 104, 74, 0, 'wall'); wains(g, -104, 104)
    frame4(g, -54, 17, 54, 48, 2, 0, 1.7, 'bframe'); quad(g, -52.2, 18.8, 52.2, 46.2, .7, 'board'); box(g, (-54, 15.3, 0), (54, 17, 3.6), .25, 'bframe', 'z')
    for x, c in ((-30, 'label'), (-26.6, 'p_yel'), (-22.4, 'pinkr'), (24, 'label'), (27.6, 'p_blue')): cbox(g, (x, 17.4, 2.2), (2.8, .8, .8), .2, c)
    cbox(g, (37, 17.6, 2), (6.4, 1.2, 2.6), .2, 'ink'); cbox(g, (37, 18.7, 2), (6.4, 1.1, 2.6), .25, 'p_blue', 'y')
    disc(g, (0, 60, 0), 6, 'label', 28, 1, 'navy', 1.1)                                                                # 시계
    for i in range(12): a = PI * i / 6; r0, r1 = (4.2 if i % 3 == 0 else 4.7), 5.3; c, s = math.cos(a), math.sin(a); face(g, [(c * r0 - s * .16, 60 + s * r0 + c * .16), (c * r0 + s * .16, 60 + s * r0 - c * .16), (c * r1 + s * .16, 60 + s * r1 - c * .16), (c * r1 - s * .16, 60 + s * r1 + c * .16)], .75, 'ink')
    for a, l, w, m in ((math.radians(150), 3, .3, 'ink'), (math.radians(30), 4.4, .22, 'p_red')): c, s = math.cos(a), math.sin(a); face(g, [(-s * w, 60 + c * w), (s * w, 60 - c * w), (c * l + s * w * .5, 60 + s * l - c * w * .5), (c * l - s * w * .5, 60 + s * l + c * w * .5)], .85, m)
    face(g, circ(.5, 8, 0, 60), .95, 'ink')
    cbox(g, (-79, 33, 1.3), (38, 23, 2.4), .5, 'tv', 'z'); quad(g, -96.6, 23.2, -61.4, 42.8, 2.52, 'screen'); g.poly([(-93, 23.2, 2.56), (-84, 23.2, 2.56), (-72, 42.8, 2.56), (-81, 42.8, 2.56)], 'tvs')      # 텔레비전
    bulletin(g, 61, 19, 98, 46, 'felt_y', [(69, 38, 11, 9, 0), (81, 37.5, 9, 10, 3), (91.4, 38, 8, 9, 2), (68.6, 26.5, 9, 9, 4), (80, 26, 11, 9, 5), (91, 26.4, 8.4, 9.4, 1)])
    return g
def west():
    """창가 벽"""
    g = Geo(); C = (-64, 0, 64); w, y0, y1 = 27, 17, 61; wains(g, -98, 98); quad(g, -98, 14, 98, y0, 0, 'wall'); quad(g, -98, y1, 98, 74, 0, 'wall'); E = [-98] + [e for c in C for e in (c - w, c + w)] + [98]
    for a, b in zip(E[::2], E[1::2]): quad(g, a, y0, b, y1, 0, 'wall')
    for c in C:
        a, b, d = c - w, c + w, -7; g.poly([(a, y0, d), (a, y0, 0), (a, y1, 0), (a, y1, d)][::-1], 'sill'); g.poly([(b, y0, d), (b, y0, 0), (b, y1, 0), (b, y1, d)], 'sill'); g.poly([(a, y0, 0), (b, y0, 0), (b, y0, d), (a, y0, d)], 'sill'); g.poly([(a, y1, d), (b, y1, d), (b, y1, 0), (a, y1, 0)], 'sill')
        Y = [y0, 30, 44, y1]; S = [(.93, .97, 1.), (.72, .90, 1.), (.42, .74, .97), (.27, .62, .93)]
        for i in range(3): quad(g, a, Y[i], b, Y[i + 1], d - 5, 'glow_sky', [S[i], S[i], S[i + 1], S[i + 1]])
        H = lambda f, h, k: [(a, y0), (b, y0)] + [(lerp(b, a, i / 14), y0 + h + k * math.sin((lerp(b, a, i / 14)) * f + c)) for i in range(15)]
        face(g, H(.13, 7, 2.6), d - 4.6, 'glow_hill'); face(g, H(.21, 3.4, 1.7), d - 4.2, 'glow_hill2')
        for x, y, s in ((c - 13, 47, 1.), (c + 12, 39, .8), (c + 19, 53, .6)):
            for i, (dx, dy, r) in enumerate(((0, 0, 4.2), (-4.6, -1, 3), (4.6, -.8, 3.2), (1.6, 2, 3))): face(g, circ(r * s, 16, x + dx * s, y + dy * s, .8), d - 4 + .1 * i, 'glow_cloud')
        frame4(g, a, y0, b, y1, 1.5, d, d + 2, 'winframe_light'); box(g, (c - .9, y0 + 1.5, d), (c + .9, y1 - 1.5, d + 2.4), .2, 'winframe_light', 'zyY')
        for x in (c - w / 2, c + w / 2): box(g, (x - .55, y0 + 1.5, d), (x + .55, y1 - 1.5, d + 1.6), .15, 'winframe_light', 'zyY')
        box(g, (a, 45, d), (b, 46.2, d + 1.6), .15, 'winframe_light', 'zxX'); box(g, (a - 1.5, y0 - 1.3, 0), (b + 1.5, y0 + .1, 3.4), .25, 'sill', 'z')
    for x in (-94.5, -34, -30, 30, 34, 94.5):                                                                         # 묶은 커튼
        T, R = [(65, 5.2), (48, 4.4), (33, 2.4), (31, 2.4), (20, 3.6), (15.5, 3.8)], []
        for y, h in T: R.append([(x + h * (i / 9 - 1) * (.9 if abs(x) > 90 else .55), y, 2.6 + (.9 if i % 2 else -.5)) for i in range(19)])
        for j in range(len(R) - 1): g.add(R[j + 1] + R[j], [[i, i + 1, 19 + i + 1, 19 + i] for i in range(18)], 'curtain_d' if j == 2 else 'curtain')
    tube(g, [(-98, 65.4, 2.4), (98, 65.4, 2.4)], .6, 8, 'rail')
    for x, k in ((-78, 0), (-52, 1), (-9, 1), (12, 0), (56, 0), (76, 1)):                                                     # 화분
        lathe(g, [(2, 17), (2.7, 20.4), (3, 20.4), (3, 21.4), (2.6, 21.4)], 12, 'pot' if k else 'lk1', False, (x, 1)); flat(g, circ(2.6, 12, x, 1), 21.2, 'soil')
        for i in range(7): a = i * .9 + x; r, h = (3.4, 6.5) if k else (2, 9.5); limb(g, [(x, 21, 1), (x + r * .45 * math.cos(a), 21 + h * .6, 1 + r * .3 * math.sin(a)), (x + r * math.cos(a), 21 + h * (.75 if k else 1), 1 + r * .6 * math.sin(a))], [.35, 1.05 if k else .7, .2], 6, 'leaf' if i % 2 else 'leaf_d', .45)
    return g
def south():
    """사물함 벽"""
    g = Geo(); quad(g, -104, 14, 104, 74, 0, 'wall'); wains(g, -104, 104); box(g, (-84, 1.6, 0), (98, 41.6, 14), .4, 'lkw', 'zy'); box(g, (-83, 0, 0), (97, 1.6, 13), 0, 'lkd', 'zyY')
    for i in range(14):
        for j in range(3):
            x, y = -84 + 13 * (i + .5), 1.6 + 13.33 * (j + .5); cbox(g, (x, y, 14.2), (11.6, 11.9, .8), .35, 'lk%d' % ((i + j * 2) % 4), 'z'); face(g, rrect2(4.6, 2, .5, 0) and [(x + a, y + 2.6 + b) for a, b in rrect2(4.6, 2, .5, 0)], 14.63, 'label'); face(g, circ(.75, 8, x + 4, y - 1.6), 14.64, 'lkd')
    bulletin(g, -70, 47, 84, 70, 'felt', [(-60 + i * 12.4, 58.5 + (1.4 if i % 2 else -1.2), 9.6 if i % 3 else 11, 11 if i % 2 else 9.6, i + 1) for i in range(12)])
    # 햄스터 집
    x = 50; box(g, (x - 12, 41.6, 1), (x + 12, 45, 13), .5, 'cage_b', 'y'); frame4(g, x - 12, 44.6, x + 12, 57, .5, 12.2, 12.8, 'cage', .1); box(g, (x - 12, 56.5, 1), (x + 12, 57.2, 13), .2, 'cage_b')
    for i in range(1, 12): box(g, (x - 12 + 2 * i - .1, 45, 12.4), (x - 12 + 2 * i + .1, 56.6, 12.6), 0, 'cage', 'zyY')
    tube(g, [(x + 5 + 4 * math.cos(a), 50 + 4 * math.sin(a), 7) for a in (2 * PI * i / 16 for i in range(18))], .4, 5, 'p_yel'); cbox(g, (x - 6, 47.5, 6), (8, 5, 6), .4, 'p_org', 'y'); face(g, circ(1.7, 10, x - 6, 47.4), 9.05, 'ink')
    for i, (c, w) in enumerate((('n0', 15), ('n4', 13.5), ('n2', 14))): cbox(g, (-30, 42.7 + i * 2.2, 7), (w, 2.1, 9.5), .2, c); cbox(g, (-30, 42.7 + i * 2.2, 7.5), (w - 1, 1.4, 9.2), 0, 'page', 'yYz')
    cbox(g, (-62, 47, 7), (15, 10.8, 10), .4, 'cork', 'y'); cbox(g, (-62, 47, 7.05), (2.2, 10.9, 10), 0, 'tape_d', 'yz')
    # 청소 도구함과 빗자루
    box(g, (-103, 0, 0), (-87, 54, 13), .5, 'cab', 'zy'); quad(g, -95.15, 1.5, -94.85, 52.5, 13.06, 'cab_d'); [box(g, (s - .5, 24, 13), (s + .5, 31, 13.8), .2, 'steel', 'z') for s in (-97, -93)]; [quad(g, s - 2.6, y, s + 2.6, y + .6, 13.06, 'cab_d') for s in (-99, -91) for y in (44, 46, 48)]
    return g
def east():
    """복도 쪽 벽: 문 두 개, 알림판, 높은 창"""
    g = Geo(); D = ((-78, -50), (52, 80)); E = [-98] + [e for d in D for e in d] + [98]
    for a, b in zip(E[::2], E[1::2]): wains(g, a, b); quad(g, a, 14, b, 56, 0, 'wall')
    quad(g, -98, 56, 98, 74, 0, 'wall')
    for a, b in D:
        c = (a + b) / 2; frame4(g, a, 0, b, 56, 2, -1, 1.6, 'rail'); box(g, (a + 1.6, .2, -1), (b - 1.6, 54.2, .5), .2, 'door', 'z'); frame4(g, c - 8.5, 30, c + 8.5, 48, 1, .4, 1, 'door_d', .12); quad(g, c - 7.8, 30.8, c + 7.8, 47.2, .56, 'glow_hall'); g.poly([(c - 5, 30.8, .6), (c - 1.4, 30.8, .6), (c + 4.4, 47.2, .6), (c + .8, 47.2, .6)], 'glow_lamp')
        frame4(g, c - 8.5, 6, c + 8.5, 25, .8, .4, .9, 'door_d', .12); box(g, (b - 5.6, 20, .4), (b - 4.4, 29, 1.6), .3, 'steel', 'z')
    bulletin(g, -40, 18, 40, 42, 'felt', [(-31 + i * 12.4, 30 + (1.2 if i % 2 else -1), 9.6, 11 if i % 2 else 9.4, i * 2 + 3) for i in range(6)]); frame4(g, -40, 47, 40, 62, 1.3, 0, 1, 'winframe_light'); quad(g, -39, 48, 39, 61, .3, 'glow_hall'); [box(g, (x - .6, 48, .2), (x + .6, 61, 1), .1, 'winframe_light', 'zyY') for x in (-20, 0, 20)]
    return g
def podium():
    """교탁"""
    g = Geo(); box(g, (-13, 0, -5.5), (13, 23, 5.5), .5, 'door', 'y'); box(g, (-14.5, 23, -7), (14.5, 25, 7), .5, 'door_d', ''); frame4(g, -10.5, 3, 10.5, 20, 1, 5.4, 6, 'door_d', .15); face(g, star(4.4, .5, 5, 0, 11.4), 5.56, 'patch')
    box(g, (-13.3, 0, -5.8), (13.3, 1.6, 5.8), .3, 'base', 'y'); return g
def broom():
    g = Geo(); tube(g, [(0, 9, 0), (0, 52, 0)], .8, 8, 'door'); cbox(g, (0, 9.5, 0), (13, 2.6, 3), .5, 'p_red'); O = lambda w, y: hring(w, -1.4 - (9 - y) * .06, 1.4 + (9 - y) * .06, .5, y, 1); stack(g, [O(7.6, .2), O(6.2, 8.4)], ['bristle']); return g
def shell():
    G = Geo(); put(G, north(), 0, (0, 0, -96)); put(G, west(), HP, (-104, 0, 2)); put(G, south(), PI, (0, 0, 100)); put(G, east(), -HP, (104, 0, 2)); put(G, podium(), 0, (0, 0, -78)); b = broom(); b.v = [(x + y * .12, y, z - y * .16) for x, y, z in b.v]; put(G, b, PI, (80, 0, 78))
    for i in range(6):                                                                                               # 천장과 형광등
        for j in range(6): x0, z0 = -104 + i * 208 / 6, -96 + j * 196 / 6; G.poly([(x0, 74, z0), (x0 + 208 / 6, 74, z0), (x0 + 208 / 6, 74, z0 + 196 / 6), (x0, 74, z0 + 196 / 6)], 'glow_ceil' if (i + j) % 2 else 'glow_ceil2')
    for x in (-52, 0, 52):
        for z in (-46, 2, 50): cbox(G, (x, 73.2, z), (9, 1.8, 40), .3, 'lampf', 'Y'); G.poly([(x - 3.6, 72.2, z - 19), (x + 3.6, 72.2, z - 19), (x + 3.6, 72.2, z + 19), (x - 3.6, 72.2, z + 19)], 'glow_lamp')
    return G
make('shell', shell(), None, 40)


# ---------- 선풍기 ----------  머리는 기둥 꼭대기(목)가 원점이고 +z 를 본다. 날개는 축이 z
def fan_stand():
    g = Geo(); lathe(g, [(7.4, 0), (7.6, .5), (7.4, 1.2), (6.4, 1.8), (2.2, 2.3), (1.5, 3.4)], 24, 'fan', cap=False); tube(g, [(0, 3, 0), (0, 12, 0), (0, 21.4, 0)], .85, 10, 'fan_light'); lathe(g, [(1.25, 11.2), (1.5, 11.6), (1.5, 12.6), (1.25, 13)], 12, 'fan_d')
    for i, m in enumerate(('p_red', 'p_yel', 'p_blue')): cbox(g, (-2 + 2 * i, 1.95, 4.4), (1.3, .7, 1.3), .15, m, 'Y')
    return g
def turnz(g): g.v = [(x, -z, y) for x, y, z in g.v]; return g                    # y 축으로 깎은 것을 z 축으로 눕힌다
def fan_head():
    G = Geo(); g = Geo(); lathe(g, [(.6, -5.6), (1.9, -5.2), (2.7, -3.6), (2.9, -1.2), (2.5, .4)], 16, 'fan'); lathe(g, [(2.95, -2.6), (3.1, -2.3), (3.1, -1.7), (2.95, -1.4)], 16, 'fan_d'); put(G, turnz(g)); cbox(G, (0, -1.9, -1.6), (1.9, 2.2, 1.9), .3, 'fan_d')
    R, n = 9.2, 28; ring = lambda r, z, w, m, k: tube(G, [(r * math.cos(2 * PI * i / k), r * math.sin(2 * PI * i / k), z) for i in range(k + 2)], w, 6, m)
    ring(R, 1.6, .46, 'fan', n); ring(5.6, 3.55, .13, 'fan_light', 20); ring(2.2, 3.95, .2, 'fan', 14)
    for i in range(16):
        c, s = math.cos(2 * PI * i / 16), math.sin(2 * PI * i / 16)
        tube(G, [(2 * c, 2 * s, 3.95), (5.6 * c, 5.6 * s, 3.55), (R * c, R * s, 1.8)], .12, 4, 'fan_light')
        if i % 2 == 0: tube(G, [(2.3 * c, 2.3 * s, .2), (6 * c, 6 * s, .1), (R * c, R * s, 1.4)], .14, 4, 'fan_light')
    face(G, circ(2.2, 18), 3.98, 'fan_light'); face(G, star(1.5), 4.02, 'patch'); return G
def fan_blade():
    g = Geo()
    for k in range(3):
        a0 = 2 * PI * k / 3; P = [(1.1, -.55, .5), (3.4, -1.9, .85), (6.2, -2.3, .8), (8, -1.2, .4), (8.2, .8, -.1), (6.8, 2.3, -.6), (4, 2.1, -.7), (1.3, .75, -.4)]
        Q = [(x * math.cos(a0) - y * math.sin(a0), x * math.sin(a0) + y * math.cos(a0), z) for x, y, z in P]; c = tuple(sum(q[i] for q in Q) / 8 for i in range(3))
        for i in range(8): g.poly([c, Q[i], Q[(i + 1) % 8]], 'blade'); g.poly([c, Q[(i + 1) % 8], Q[i]], 'blade_d')
    h = Geo(); lathe(h, [(1.3, -.8), (1.5, -.4), (1.5, .5), (1.1, .9)], 14, 'fan'); put(g, turnz(h)); return g


# ---------- 깨비샘 ----------  칠판 앞에 선 거대한 선생님. 발바닥이 y 0, +z 가 앞. 머리와 오른팔은 따로 돌아간다
KNECK, KARM = (0, 24, 0), (-7.6, 20.4, .6)
def kb_body():
    g = Geo(); S = .82
    for s in (-1, 1):
        ball(g, (s * 4.3, 1.5, 1.6), 3.1, 1.75, 4.9, 'navy', 14, 6); limb(g, [(s * 4.1, 2.6, .2), (s * 4, 8, 0)], [2.3, 2.6], 10, 'skin'); limb(g, [(s * 4.3, 2.7, 5.4), (s * 4.3, 3.1, 6.5)], [.9, .3], 7, 'navy')
    n = 24; A = [(8.3, 6), (8.9, 8.6), (8.8, 11), (8.1, 13)]; lathe(g, A, n, ['patch' if (i // 2) % 2 else 'navy' for j in range(3) for i in range(n)] + ['navy'], True, (0, 0), 1, S)
    lathe(g, [(8, 12.9), (8.5, 15.2), (8, 19), (6.4, 22), (3.6, 24), (3.2, 26)], 20, 'skin', True, (0, 0), 1, S); ball(g, (0, 15.4, 6.85), .5, .6, .35, 'skin_d', 7, 4)
    limb(g, [(7.4, 20.4, .6), (10.6, 15.6, 1.4), (11.6, 11, 2.8)], [2.4, 2.2, 1.9], 10, 'skin'); hand(g, (11.8, 8.8, 3.4), 1)
    R0 = [(5.6, 24.2), (8.4, 22.6), (10.4, 18), (12, 11), (13.4, 4.6)]; k = 26; an = [math.radians(lerp(48, 312, i / k)) for i in range(k + 1)]                                # 망토: 앞이 열린 치마. 겉과 안을 따로
    row = lambda j, o: [((R0[j][0] + (.55 * j * .5 * math.sin(i * 1.9)) - o) * math.sin(a), R0[j][1] + (.5 * math.sin(i * 1.9 + 1) if j == 4 else 0), ((R0[j][0] + (.55 * j * .5 * math.sin(i * 1.9))) * .86 - o) * math.cos(a)) for i, a in enumerate(an)]
    for j in range(4): g.strip(row(j + 1, 0), row(j, 0), 'cape', closed=False); g.strip(row(j, .25), row(j + 1, .25), 'cape_in', closed=False)
    tube(g, [(6.2 * math.sin(a), 23.2 + .8 * math.cos(a) * -1, 5.6 * math.cos(a)) for a in (2 * PI * i / 18 for i in range(20))], 1.7, 8, 'cape'); ball(g, (0, 21.8, 7), 1.6, 2, 1, 'eyew', 12, 6); ball(g, (-.45, 22.6, 7.75), .4, .5, .3, 'glow_w', 6, 4); return g
def hand(g, c, s, chalk=False):
    ball(g, c, 2.2, 2.1, 1.9, 'skin', 10, 6)
    for i in range(3): limb(g, [(c[0] + s * (.9 - i * .5), c[1] - 1.2, c[2] + .9 - i * 1.0), (c[0] + s * (1 - i * .5), c[1] - 2.8, c[2] + 1.2 - i * 1.0)], [.85, .75], 7, 'skin')
    limb(g, [(c[0] - s * 1.3, c[1] - .2, c[2] + 1.2), (c[0] - s * 2, c[1] - 1.4, c[2] + 2)], [.85, .7], 7, 'skin')
    if chalk: tube(g, [(c[0] - s * 1.2, c[1] - 2, c[2] + 1.8), (c[0] - s * 1.1, c[1] - 5, c[2] + 2.4)], .55, 8, 'chalk')
def kb_arm():
    g = Geo(); limb(g, [(0, 0, 0), (-3, -4.8, .8), (-4, -9.4, 2.2)], [2.4, 2.2, 1.9], 10, 'skin'); hand(g, (-4.2, -11.6, 2.8), -1, True); return g
def smooth(P, R, k=3):
    """꺾인 길을 부드러운 곡선으로 (캣멀 롬)"""
    V = [Vector(p) for p in P]; V = [V[0] * 2 - V[1]] + V + [V[-1] * 2 - V[-2]]; A, B = [], []
    for i in range(1, len(V) - 2):
        for j in range(k): t = j / k; a, b, c, d = V[i - 1:i + 3]; A.append(tuple((b * 2 + (c - a) * t + (a * 2 - b * 5 + c * 4 - d) * t * t + (b * 3 - a - c * 3 + d) * t ** 3) * .5)); B.append(lerp(R[i - 1], R[i], t))
    return A + [tuple(V[-2])], B + [R[-1]]
def kb_head():
    g = Geo(); H = lambda x, y, r=0: 11.3 * math.sqrt(max(0, 1 - (x / 13) ** 2 - ((y - 11) / 11.4) ** 2)) + r; ball(g, (0, 11, 0), 13, 11.4, 11.3, 'skin', 24, 12)
    for s in (-1, 1):
        limb(g, [(s * 11.6, 9.6, -.4), (s * 15.4, 11.4, -.8), (s * 19, 13.6, -1.4), (s * 21.4, 15.6, -2)], [3, 3, 1.7, .4], 9, 'skin', .5); limb(g, [(s * 13.8, 10.5, .5), (s * 16.4, 11.9, .1), (s * 18.6, 13.4, -.4)], [1.5, 1.5, .5], 7, 'skin_d', .5)
        x, y = s * 5.2, 10.4; ball(g, (x, y, H(x, y, -.8)), 3.2, 3.7, 1.7, 'eyew', 16, 8); ball(g, (x - s * .35, y - .1, H(x, y, .25)), 2.35, 2.95, 1.1, 'iris', 16, 8); face(g, star(1.7, .3, 4, x - s * .5, y + .7), H(x, y, 1.5), 'glow_w'); face(g, circ(.5, 8, x + s * .7, y - 1.3), H(x, y, 1.46), 'glow_w')
        limb(g, [(x - s * 3, y + 2.3, H(x - s * 3, y + 2.3, .25)), (x - s * .6, y + 3.9, H(x, y + 3.9, .5)), (x + s * 3, y + 2.6, H(x + s * 3, y + 2.6, .25)), (x + s * 3.8, y + 1.4, H(x + s * 3.8, y + 1.4, .1))], [.35, .55, .55, .3], 6, 'lash'); limb(g, [(x - s * 1.8, y + 5.6, H(x, y + 5.6, .2)), (x + s * 1.6, y + 6.1, H(x, y + 6.1, .1))], [.45, .3], 6, 'hair')
        ball(g, (s * 8.6, 6.4, H(8.6, 6.4, -.2)), 2, 1.25, .6, 'blush', 12, 5)
    M = [(3.7 * math.cos(a), 5.6 + (3.7 if math.sin(a) < 0 else .5) * math.sin(a)) for a in (2 * PI * i / 20 for i in range(20))]; z = H(0, 4.2, .55); face(g, M, z, 'mouth'); face(g, [(1.9 * math.cos(a), 3.2 + 1.0 * math.sin(a)) for a in (2 * PI * i / 12 for i in range(12))], z + .1, 'tongue'); ball(g, (0, 8, H(0, 8, -.1)), .55, .45, .5, 'skin_d', 8, 4)
    for s in (-1, 1): face(g, [(s * 2.7, 5.95), (s * 1.3, 6), (s * 1.95, 4)], z + .16, 'eyew')
    ball(g, (0, 14.6, -2.6), 14, 10.6, 11.6, lambda j: 'hair_l' if j == 8 else 'hair', 18, 11)                                      # 머리카락: 뭉치와 곱슬 가닥
    for i in range(9):
        a = math.radians(lerp(-84, 84, i / 8)); r = 3.5 - .5 * (i % 2); x, zz = 12.6 * math.sin(a), 10.6 * math.cos(a); y = 18.4 - 1.4 * abs(math.sin(a)) - 1.2 * (i % 2); ball(g, (x, y, zz - .6), r, r * .95, r * .8, 'hair', 9, 6)
    for i in range(10): a = math.radians(lerp(96, 264, i / 9)); y = 6 - 1.8 * (i % 2); ball(g, (12 * math.sin(a), y, 10.4 * math.cos(a) - .6), 3.9, 4.2, 3.4, 'hair', 8, 5)
    for i in range(8): a = math.radians(lerp(100, 260, i / 7)); ball(g, (13.6 * math.sin(a), 13 + 2 * (i % 2), 11.2 * math.cos(a) - 2.2), 4, 4.1, 3.6, 'hair', 8, 5)
    for P, R in (([(2, 22, -1), (1.4, 28, -1), (4.6, 32.4, -.6), (9.4, 32.2, 0), (11, 29.6, .4)], [5.6, 4.8, 3.2, 1.8, .5]), ([(-8, 21, 0), (-12.6, 24.4, .4), (-13.4, 28.4, .8), (-10.4, 30, 1)], [4.6, 3.2, 1.8, .4]), ([(9.6, 19, 0), (14.8, 21.4, .4), (18.4, 24.8, .6), (17.6, 28, .8)], [4.4, 3.2, 1.8, .4]),
                 ([(-11.6, 15, -1), (-17, 16.4, -.6), (-20.4, 20, -.4), (-19.6, 23, 0)], [4, 3, 1.6, .4]), ([(12, 13.6, -2), (17.4, 14.6, -2.4), (20.6, 18.6, -2.4)], [3.8, 2.6, .5]), ([(0, 21, -8), (-3, 26.4, -10), (-7.6, 27.8, -10)], [5, 3, .5]), ([(5, 17, -11), (9, 21, -14), (13, 21.6, -14)], [4.4, 2.8, .5])): limb(g, *smooth(P, R), 9, 'hair')
    for x, y, zz, rx in ((-4.6, 25, 4.6, 2.3), (-.4, 29.4, 3.4, 1.3)): ball(g, (x, y - .6, zz + .4), rx, rx * .62, .9, 'hair_l', 10, 5)
    return g
def kb_stare():
    """돌아볼 때 켜지는 별 눈 (머리와 같은 원점)"""
    g = Geo()
    for s in (-1, 1): face(g, star(4.6, .46, 5, s * 5.2, 10.4), 13.2, 'glow_star'); face(g, star(2.4, .46, 5, s * 5.2, 10.4), 13.3, 'glow_w')
    return g


# ---------- 햄스터 ----------  발바닥이 y 0, +z 가 앞
def ham_body():
    g = Geo(); ball(g, (0, 2.6, -.7), 2.5, 2.3, 3.2, lambda j: 'furw' if j < 2 else 'fur', 18, 9); ball(g, (0, 3.1, 2.3), 2.15, 1.95, 1.9, lambda j: 'furw' if j < 2 else 'fur', 18, 9); limb(g, [(0, 4.55, -3), (0, 4.9, -.6), (0, 4.75, 1.4)], [.45, .75, .5], 8, 'fur_d', .9)
    for s in (-1, 1):
        ball(g, (s * 1.12, 2.35, 3.1), 1.12, 1, 1.05, 'furw', 12, 7); ball(g, (s * 1.18, 3.75, 3.66), .47, .56, .34, 'eyeb', 12, 6); face(g, circ(.17, 8, s * 1.1, 3.95), 4.03, 'glow_w'); limb(g, [(s * 1.45, 4.5, 1.9), (s * 1.75, 5.35, 1.8)], [.72, .62], 9, 'fur_d', .5); ball(g, (s * 1.66, 5.05, 2.12), .48, .56, .2, 'earin', 9, 5); ball(g, (s * 1.75, 2.9, 3.05), .42, .28, .2, 'blush', 8, 4)
        for k in range(3): tube(g, [(s * 1.5, 2.5 + .22 * k, 3.9), (s * 3.1, 2.3 + .42 * k, 4)], .035, 3, 'furw')
    ball(g, (0, 2.95, 4.12), .34, .26, .26, 'paw', 9, 5); [box(g, (x - .17, 1.72, 3.98), (x + .17, 2.2, 4.14), .04, 'eyew') for x in (-.19, .19)]; ball(g, (0, 2.2, -3.8), .5, .5, .5, 'furw', 8, 5); return g
def ham_foot():
    """발 하나 (엉덩이 관절이 원점)"""
    g = Geo(); limb(g, [(0, 0, 0), (0, -.7, .1)], [.75, .6], 9, 'fur'); ball(g, (0, -1.02, .35), .55, .28, .8, 'paw', 10, 5); [ball(g, (x, -1.08, 1.05), .18, .17, .24, 'paw', 6, 4) for x in (-.34, 0, .34)]; return g


# ---------- 실내화 ----------  발바닥이 y 0, 발끝이 +z. 다리는 천장 너머까지
def shoe():
    g = Geo(); n = 24; f = lambda v, e: math.copysign(abs(v) ** e, v)
    def ring(y, sc, top=0., back=0.):
        P = []
        for i in range(n):
            a = 2 * PI * i / n; z = 4.8 * f(math.cos(a), .8); w = 2.35 if z > 0 else lerp(2.35, 1.85, min(1, -z / 3)); u = (z + 4.8) / 9.6; P.append((w * f(math.sin(a), .8) * sc, y + lerp(back, top, sm(u * 1.25 - .15)), z * (1 - (1 - sc) * .55) - (1 - sc) * .7))
        return P
    sm = lambda t: (lambda q: q * q * (3 - 2 * q))(min(1, max(0, t))); g.poly(ring(0, .95)[::-1], 'rubber'); stack(g, [ring(0, .95), ring(.3, 1.02), ring(1, 1.02), ring(1.05, .97), ring(1.3, .97, .5, 1.6), ring(1.5, .86, 1.05, 2.9), ring(1.7, .62, 1.7, 3.3)], ['tint', 'tint', 'tint', 'rub_light', 'rub_light', 'rub_light'], 'rub_light')
    stack(g, [[(x * 1.02, y + .06, z + .25) for x, y, z in ring(1.42, .885, .95, 2.75)], [(x * 1.02, y + .06, z + .1) for x, y, z in ring(1.62, .7, 1.52, 3.2)]], ['tint'])
    lathe(g, [(1.75, 3.6), (1.85, 5), (1.8, 6), (1.95, 9.5)], 16, ['eyew'] * 16 + ['tint'] * 16 + ['eyew'] * 16 + ['eyew'], True, (0, -1.7)); limb(g, [(0, 9.4, -1.7), (0, 16, -1.9), (0, 23, -1.6), (0, 27, -1.2), (0, 80, -1.2)], [1.75, 2.35, 2.2, 2.5, 4], 14, 'skin'); return g
make('kb_body', kb_body()); make('kb_head', kb_head()); make('kb_arm', kb_arm()); make('kb_stare', kb_stare()); make('ham_body', ham_body()); make('ham_foot', ham_foot()); make('shoe', shoe()); make('broom', broom())
make('fan_stand', fan_stand()); make('fan_head', fan_head()); make('fan_blade', fan_blade())
export()
