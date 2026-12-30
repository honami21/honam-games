# -*- coding: utf-8 -*-
"""색칠 숨바꼭질: 새 맵에 놓는 물건 모형을 만드는 블렌더 스크립트.

  python run_in_blender.py --empty tools/hide/build_kit.py -- --out hide/kit.bin [--save kit.blend] [--only desk,chair]

- 좌표는 게임과 같다: x 오른쪽, y 위, z 앞(미터). 바닥 가운데가 (0, 0, 0) 이고 앞이 +z 다.
- 부딪히는 상자는 size(너비, 높이, 깊이)와 똑같다. 종이 인형이 이 상자의 면에 붙으므로 큰 면은 상자 면에서 2cm 안쪽까지만 들어가고,
  벽 장식(size 의 깊이가 0)은 벽에서 1.6cm 넘게 나오지 않는다.
- 색과 무늬는 정하지 않고 칸 이름(slot)만 붙인다. 무늬는 hide/maps.js 가 자리마다 정한다. 무늬 자리(uv)는 미터 단위다.
"""
import gzip, os, struct, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'disaster'))
from shapes import *
import shapes
class _C(dict):
    def __missing__(s, k): return 'CCCCCC'
shapes.COL = COL = _C(COL)
SIZE, UVM, ONLY = {}, {}, (arg('--only') or '').split(',') if arg('--only') else None

area = lambda P: sum(P[i - 1][0] * P[i][1] - P[i][0] * P[i - 1][1] for i in range(len(P)))
def B(g, x0, y0, z0, x1, y1, z1, m, b=.01, skip=''): return cbox(g, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0, y1 - y0, z1 - z0), b, m, skip)
def face(g, P, z, m): g.poly([(x, y, z) for x, y in (P if area(P) > 0 else P[::-1])], m)
def flat(g, P, y, m): g.poly([(x, y, z) for x, z in (P if area(P) < 0 else P[::-1])], m)
def rect(x0, y0, x1, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def circ(r, n=16, cx=0., cy=0., sy=1.): return [(cx + r * math.cos(2 * PI * i / n), cy + r * sy * math.sin(2 * PI * i / n)) for i in range(n)]
def arc(r, a0, a1, n=12, cx=0., cy=0., sy=1.): return [(cx + r * math.cos(lerp(a0, a1, i / n)), cy + r * sy * math.sin(lerp(a0, a1, i / n))) for i in range(n + 1)]
def star(R, r=.5, n=5, cx=0., cy=0., a0=HP): return [(cx + (R if i % 2 == 0 else R * r) * math.cos(a0 + PI * i / n), cy + (R if i % 2 == 0 else R * r) * math.sin(a0 + PI * i / n)) for i in range(2 * n)]
def heart(s, cx=0., cy=0., n=20): return [(cx + s * .062 * 16 * math.sin(t) ** 3, cy + s * .062 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in (2 * PI * i / n for i in range(n))]
def rr(x0, y0, x1, y1, r, k=3): return [(x, y) for x, y, _ in rrect(x1 - x0, y1 - y0, r, k, 0, (y0 + y1) / 2)] if x0 == -x1 else [(x + (x0 + x1) / 2, y) for x, y, _ in rrect(x1 - x0, y1 - y0, r, k, 0, (y0 + y1) / 2)]
def fan(g, P, z, m, c=None):
    """움푹한 모양(별, 하트)도 되게 가운데에서 부채꼴로 나눠 붙인다"""
    P = P if area(P) > 0 else P[::-1]; c = c or (sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P)); n = len(P); g.add([(x, y, z) for x, y in P] + [(*c, z)], [[i, (i + 1) % n, n] for i in range(n)], m)
def line(g, P, w, z, m, closed=False):
    """앞을 보는 굵은 줄"""
    P = [Vector(p) for p in P]; n = len(P); L, R = [], []
    for i, p in enumerate(P):
        a, b = P[(i - 1) % n] if closed or i else p, P[(i + 1) % n] if closed or i < n - 1 else p; t = (b - a).normalized(); L.append((p.x - t.y * w / 2, p.y + t.x * w / 2, z)); R.append((p.x + t.y * w / 2, p.y - t.x * w / 2, z))
    g.add(L + R, [[i, n + i, n + (i + 1) % n, (i + 1) % n] for i in range(n if closed else n - 1)], m)
def slab(g, P, z0, z1, m, side=None):
    """앞에서 본 모양 P 를 z0~z1 로 두껍게 (뒷면은 없음)"""
    P = P if area(P) > 0 else P[::-1]; g.strip([(x, y, z0) for x, y in P], [(x, y, z1) for x, y in P], side or m); fan(g, P, z1, m) if len(P) > 4 else face(g, P, z1, m)
def add(name, g, size, sharp=50, uv=None):
    if ONLY and name not in ONLY: return
    SIZE[name] = size; UVM[name] = uv or {}; make(name, g, None, sharp)
def frame4(g, x0, y0, x1, y1, w, z0, z1, m, b=.004):
    B(g, x0, y0, z0, x1, y0 + w, z1, m, b, 'z'); B(g, x0, y1 - w, z0, x1, y1, z1, m, b, 'z'); B(g, x0, y0 + w, z0, x0 + w, y1 - w, z1, m, b, 'zyY'); B(g, x1 - w, y0 + w, z0, x1, y1 - w, z1, m, b, 'zyY')

# ---------- 책상, 의자 ----------
def carcass(g, w, h, d, post=.06, inset=.015, foot=.06, rail=.045, body='body', top=None, side=True, back=True, front=True):
    """기둥 넷과 가로대, 그 사이에 끼운 무늬 판. 큰 면이 상자 면에서 1.5cm 안쪽이라 테두리가 또렷하다"""
    X, Z = w / 2, d / 2; t = top if top is not None else h
    for x in (-1, 1):
        for z in (-1, 1): B(g, min(x * X, x * (X - post)), 0, min(z * Z, z * (Z - post)), max(x * X, x * (X - post)), t + (.012 if t < h else 0), max(z * Z, z * (Z - post)), 'post', .01, 'y' + ('Y' if t < h else ''))
    B(g, -X + inset, foot, -Z + inset, X - inset, t, Z - inset, body, 0, 'Y' if t < h else '')
    B(g, -X + .05, 0, -Z + .05, X - .05, foot, Z - .05, 'dark', 0, 'yY')
    for z, on in ((1, front), (-1, back)):
        if not on: continue
        for y0, y1 in ((foot, foot + rail), (t - rail, t)): B(g, -X + post, y0, min(z * Z, z * (Z - inset)), X - post, y1, max(z * Z, z * (Z - inset)), 'post', .006, ('z' if z > 0 else 'Z') + 'xX')
    if side:
        for x in (-1, 1):
            for y0, y1 in ((foot, foot + rail), (t - rail, t)): B(g, min(x * X, x * (X - inset)), y0, -Z + post, max(x * X, x * (X - inset)), y1, Z - post, 'post', .006, ('x' if x > 0 else 'X') + 'zZ')
def desk():
    """학생 책상 1.1 x 0.7 x 0.7. 앞(+z)이 아이가 앉는 쪽"""
    g = Geo(); carcass(g, 1.1, .7, .7, .06, .015, .06, .04, top=.655); B(g, -.55, .655, -.35, .55, .70, .35, 'top', .014)
    B(g, -.478, .462, .335, .478, .607, .3492, 'drawer', .005, 'z'); slab(g, arc(.06, PI, PI * 2, 10, 0, .59), .3492, .3505, 'dark'); B(g, -.07, .583, .3492, .07, .598, .359, 'metal', .004, 'z')
    for x in (-1, 1): B(g, x * .55 - .006 - (.006 if x < 0 else 0), .5, -.02, x * .55 + .006 + (.006 if x > 0 else 0), .53, .04, 'metal', .003)
    return g
add('desk', desk(), [1.1, .7, .7])
def chair():
    """의자 0.4 x 0.45 x 0.4, 등받이는 +z 쪽 (높이 0.84)"""
    g = Geo(); carcass(g, .4, .45, .4, .045, .014, .05, .03, top=.40); B(g, -.2, .40, -.2, .2, .45, .2, 'seat', .016)
    for x in (-1, 1): B(g, x * .15 - .02, .45, .15, x * .15 + .02, .62, .185, 'post', .006, 'yY')
    B(g, -.2, .585, .145, .2, .84, .2, 'seat', .018); B(g, -.07, .74, .1435, .07, .775, .2015, 'dark', .006); return g
add('chair', chair(), [.4, .45, .4])
def tdesk():
    """선생님 책상 1.8 x 0.8 x 0.8. 앞(+z)이 선생님 쪽, 뒤가 아이들 쪽"""
    g = Geo(); carcass(g, 1.8, .8, .8, .07, .016, .07, .05, top=.75, front=False); B(g, -.9, .75, -.4, .9, .80, .4, 'top', .016)
    for x in (-1, 1):
        a, b = sorted((x * .83, x * .40))
        for k in range(3): y0 = .10 + k * .213; B(g, a, y0, .384, b, y0 + .195, .400, 'drawer', .007, 'z'); m = (a + b) / 2; B(g, m - .07, y0 + .105, .400, m + .07, y0 + .125, .412, 'metal', .004, 'z')
    B(g, -.38, .08, .384, .38, .73, .388, 'dark', 0, 'z')
    B(g, -.30, .42, -.402, .30, .58, -.388, 'drawer', .006, 'Z'); n = Geo(); fan(n, star(.055, .48), 0, 'gold'); flip(n); g.add([(x, y + .5, z - .4035) for x, y, z in n.v], n.f, n.m); return g
add('tdesk', tdesk(), [1.8, .8, .8])
def tstuff():
    """선생님 책상 위: 쌓은 공책, 연필꽂이, 사과 (0.44 x 0.2 x 0.24)"""
    g = Geo()
    for k, (m, dx) in enumerate((('blue', 0), ('yellow', .008), ('red', -.006), ('green', .004))): B(g, -.22 + dx, k * .024, -.1, .0 + dx, k * .024 + .022, .1, m, .003, 'y'); B(g, -.215 + dx, k * .024 + .004, -.096, .003 + dx, k * .024 + .018, .096, 'white', 0, 'yYx')
    lathe(g, [(.042, 0), (.046, .006), (.046, .1), (.04, .1), (.04, .03)], 14, 'cup', True, (.09, -.04))
    for a, m in ((0, 'red'), (1.3, 'yellow'), (2.5, 'blue'), (3.8, 'green'), (5.1, 'pink')): x, z = .09 + .02 * math.cos(a), -.04 + .02 * math.sin(a); tube(g, [(x, .03, z), (x + .018 * math.cos(a), .165 + .02 * math.sin(a * 2), z + .018 * math.sin(a))], .0065, 6, m)
    ball(g, (.17, .042, .05), .045, .042, .045, 'red', 12, 7); tube(g, [(.17, .078, .05), (.176, .1, .05)], .005, 5, 'dark'); return g
add('tstuff', tstuff(), [.44, .2, .24])

# ---------- 책상 위 납작한 학용품 (부딪히지 않음, 높이 1.2cm 까지) ----------
def nb():
    g = Geo(); B(g, -.095, 0, -.13, .095, .009, .13, 'cover', .003, 'y'); flat(g, rect(-.055, -.075, .055, -.025), .0094, 'white'); flat(g, rect(-.095, -.13, -.075, .13), .0093, 'spine'); return g
add('nb', nb(), [.19, .012, .26])
def openbook():
    g = Geo(); B(g, -.2, 0, -.135, .2, .004, .135, 'cover', .002, 'y')
    for s in (-1, 1):
        P = [(s * x, y) for x, y in ((0, .005), (.03, .0115), (.09, .012), (.19, .006))]
        for (a, h0), (b, h1) in zip(P, P[1:]): q = [(a, h0, .128), (b, h1, .128), (b, h1, -.128), (a, h0, -.128)]; g.poly(q if s > 0 else q[::-1], 'white')
        for k in range(4): z = -.07 + k * .045; flat(g, rect(min(s * .04, s * .165), z, max(s * .04, s * .165), z + .012), .0122, 'inkl')
    flat(g, rect(-.16, -.11, -.05, -.085), .0124, 'accent'); return g
add('openbook', openbook(), [.4, .012, .27])
def pencil():
    g = Geo(); B(g, -.07, 0, -.006, .06, .011, .006, 'accent', .003, 'yX'); g.strip([(.06, .0, .006), (.06, .011, .006), (.06, .011, -.006), (.06, 0, -.006)][::-1], [(.088, .005, .001), (.088, .006, .001), (.088, .006, -.001), (.088, .005, -.001)][::-1], 'cream'); B(g, -.088, 0, -.006, -.07, .011, .006, 'pink', .003, 'yX'); return g
add('pencil', pencil(), [.18, .012, .012])

# ---------- 앞쪽 벽: 칠판, 시계, 태극기 ----------
def board():
    """칠판 5 x 1.34 (바닥이 아래 끝). 가운데 초록 칠판 3m, 양옆은 하얀 판"""
    g = Geo(); H = 1.34
    for x0, x1, m in ((-1.5, 1.5, 'green'), (-2.5, -1.5, 'whiteb'), (1.5, 2.5, 'whiteb')): face(g, rect(x0, .05, x1, H), .006, m); frame4(g, x0, .05, x1, H, .045, 0, .013, 'post')
    B(g, -2.5, 0, 0, 2.5, .055, .015, 'post', .004, 'z')
    for x, m in ((-.9, 'white'), (-.76, 'yellow'), (.5, 'white'), (.62, 'pink')): B(g, x, .055, .006, x + .09, .073, .015, m, .003, 'z')
    B(g, 1.0, .055, .006, 1.22, .105, .015, 'blue', .003, 'z')
    z, w = .0072, .016                                                         # 분필 그림: 해, 구름, 집, 나무, 꽃
    line(g, circ(.1, 16, -1.12, 1.02), w, z, 'yellow', True)
    for k in range(8): a = 2 * PI * k / 8; line(g, [(-1.12 + .135 * math.cos(a), 1.02 + .135 * math.sin(a)), (-1.12 + .185 * math.cos(a), 1.02 + .185 * math.sin(a))], w, z, 'yellow')
    line(g, arc(.09, PI, .35 * PI, 8, -.5, .98) + arc(.12, .85 * PI, .15 * PI, 8, -.36, 1.02) + arc(.09, .6 * PI, 0, 8, -.2, .98), w, z, 'white'); line(g, [(-.59, .98), (-.11, .98)], w, z, 'white')
    line(g, [(.35, .3), (.35, .68), (.6, .92), (.85, .68), (.85, .3)], w, z, 'white', True); line(g, [(.52, .3), (.52, .53), (.67, .53), (.67, .3)], w, z, 'white'); line(g, [(.29, .625), (.6, .925), (.91, .625)], w, z, 'pink')
    line(g, [(1.13, .3), (1.13, .55)], w * 1.6, z, 'cream'); line(g, circ(.15, 12, 1.13, .69), w, z, 'mint', True)
    line(g, [(-1.35, .3), (1.35, .3)], w * .7, z, 'white')
    for x in (-1.0, -.62, -.24): line(g, [(x, .3), (x, .47)], w, z, 'mint'); [line(g, circ(.036, 7, x + .05 * math.cos(a), .52 + .05 * math.sin(a)), w * .7, z, 'pink', True) for a in (2 * PI * i / 5 for i in range(5))]
    for x, y, m in ((-2.25, 1.08, 'red'), (-1.95, .62, 'blue'), (1.8, 1.06, 'yellow'), (2.2, .66, 'green')):                # 하얀 판에 자석으로 붙인 종이
        B(g, x - .14, y - .19, .006, x + .14, y + .19, .0095, 'paper', .001, 'z'); [face(g, rect(x - .1, y + .09 - k * .055, x + .1 - (.07 if k == 3 else 0), y + .108 - k * .055), .0099, 'inkl') for k in range(4)]; slab(g, circ(.022, 10, x, y + .165), .0095, .0145, m)
    return g
add('board', board(), [5, 1.34, 0])
def clock():
    g = Geo(); slab(g, circ(.19, 28), 0, .012, 'post'); face(g, circ(.163, 28), .0128, 'white')
    for k in range(12): a = PI * k / 6; line(g, [(.128 * math.sin(a), .128 * math.cos(a)), (.15 * math.sin(a), .15 * math.cos(a))], .012 if k % 3 == 0 else .007, .0134, 'ink')
    line(g, [(0, 0), (-.052, .062)], .015, .0138, 'ink'); line(g, [(0, -.01), (.03, .118)], .010, .0142, 'ink'); face(g, circ(.014, 10), .0146, 'red'); return g
add('clock', clock(), [.38, .38, 0])
def flag():
    """태극기 액자 0.66 x 0.46 (깃면 비율 3:2). 태극의 기울기와 네 괘의 자리는 규정대로"""
    g = Geo(); frame4(g, -.33, -.23, .33, .23, .03, 0, .013, 'gold'); face(g, rect(-.3, -.2, .3, .2), .006, 'white'); R, z = .1, .0068; t = math.atan2(2, 3)
    rot = lambda P, a: [(x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)) for x, y in P]
    # 태극: 위(빨강)와 아래(파랑). 대각선을 따라 기울어지고, 왼쪽은 빨강이 아래로, 오른쪽은 파랑이 위로 굽는다
    red = arc(R, 0, PI, 20) + arc(R / 2, PI, 2 * PI, 10, -R / 2, 0)[1:] + arc(R / 2, PI, 0, 10, R / 2, 0)[1:-1]; blue = arc(R, PI, 2 * PI, 20) + arc(R / 2, 0, PI, 10, R / 2, 0)[1:] + arc(R / 2, 2 * PI, PI, 10, -R / 2, 0)[1:-1]
    for P, m in ((red, 'fred'), (blue, 'fblue')): Q = rot(P, -t); Q = Q if area(Q) > 0 else Q[::-1]; g.poly([(x, y, z) for x, y in Q], m)
    # 괘: 건(왼쪽 위) 곤(오른쪽 아래) 감(오른쪽 위) 리(왼쪽 아래). 막대는 가운데를 바라보게 눕힌다
    L, th, gap, D = .1, .0167, .0083, .1 + .05 + .0333
    for a, bars in ((PI - t, (1, 1, 1)), (-t, (0, 0, 0)), (t, (0, 1, 0)), (PI + t, (1, 0, 1))):
        for k, full in enumerate(bars):
            r = D + (k - 1) * (th + gap)
            for y0, y1 in (((-L / 2, L / 2),) if full else ((-L / 2, -gap / 2), (gap / 2, L / 2))): face(g, rot(rect(r - th / 2, y0, r + th / 2, y1), a), z, 'black')
    return g
add('flag', flag(), [.66, .46, 0])
def sign(kind):
    """반 표시: 둥근 나무판에 그림 하나 (글자 없음)"""
    g = Geo(); slab(g, circ(.19, 24), 0, .010, 'post'); face(g, circ(.165, 24), .0106, 'back'); z = .0114
    if kind == 'sun':
        fan(g, star(.14, .68, 10), z, 'orange'); face(g, circ(.085, 18), z + .0008, 'yellow')
    if kind == 'moon': P = arc(.12, -.38 * PI, .72 * PI, 16, -.01, 0) ; Q = arc(.1, .66 * PI, -.32 * PI, 16, .035, .02); n = min(len(P), len(Q)); g.add([(-x, y, z) for x, y in P] + [(-x, y, z) for x, y in Q[::-1]], [[i, n + i, n + i + 1, i + 1][::-1] if False else [i + 1, n + i + 1, n + i, i] for i in range(n - 1)], 'yellow'); fan(g, star(.035, .48, 5, .06, .05), z, 'yellow')
    if kind == 'star': fan(g, star(.14, .52), z, 'yellow')
    if kind == 'heart': fan(g, heart(.125, 0, .01), z, 'red', (0, 0))
    if kind == 'flower': [face(g, circ(.045, 12, .07 * math.cos(a), .07 * math.sin(a)), z + .0001 * i, 'pink') for i, a in enumerate(HP + 2 * PI * i / 5 for i in range(5))]; face(g, circ(.045, 12), z + .001, 'yellow')
    if kind == 'cloud': [face(g, circ(r, 16, x, y), z + .0001 * i, 'white') for i, (x, y, r) in enumerate(((-.07, -.02, .05), (.0, .02, .068), (.07, -.015, .052)))]; face(g, rect(-.075, -.07, .075, -.01), z + .0005, 'white')
    return g
for k in ('sun', 'moon', 'star', 'heart', 'flower', 'cloud'): add('sign_' + k, sign(k), [.38, .38, 0])

# ---------- 뒤쪽 벽: 사물함, 게시판과 그림, 청소함 ----------
def locker():
    """사물함 한 줄(두 칸) 0.5 x 1.2 x 0.6"""
    g = Geo(); B(g, -.25, .05, -.3, .25, 1.2, .285, 'case', 0, 'yzxX'); B(g, -.25, 0, -.3, .25, .05, .26, 'dark', 0, 'yYzxX'); B(g, -.25, 1.165, .285, .25, 1.2, .3, 'case', .005, 'zxX')
    for k, y in enumerate((.065, .62)):
        m = 'doorA' if k else 'doorB'; B(g, -.24, y, .285, .24, y + .535, .298, m, .007, 'z')
        for i in range(3): B(g, -.075, y + .42 + i * .028, .2982, .075, y + .431 + i * .028, .2990, 'dark', 0, 'z')
        slab(g, circ(.02, 12, .185, y + .26), .298, .310, 'metal'); B(g, -.09, y + .29, .298, .09, y + .37, .3010, 'white', .002, 'z')
        fan(g, star(.024, .5, 5, -.055, y + .33) if k else heart(.022, -.055, y + .33), .3016, 'red' if k else 'blue'); face(g, rect(-.02, y + .322, .07, y + .338), .3016, 'inkl')
    return g
add('locker', locker(), [.5, 1.2, .6])
def cork():
    """게시판 1m 토막 (높이 1.1)"""
    g = Geo(); face(g, rect(-.5, .05, .5, 1.05), .005, 'cork')
    for y, s in ((.05, 1), (1.05, -1)):
        for i in range(8): P = arc(.0625, 0, PI, 6, -.4375 + i * .125, y); face(g, [(x, y + (q - y) * s) for x, q in P], .0085, 'scal')
    B(g, -.5, 0, 0, .5, .05, .013, 'post', .004, 'zxX'); B(g, -.5, 1.05, 0, .5, 1.1, .013, 'post', .004, 'zxX'); return g
add('cork', cork(), [1, 1.1, 0])
def art(k):
    """아이들 그림 0.46 x 0.36 (가운데가 원점)"""
    g = Geo(); W, H, z = .23, .18, .0052; B(g, -W, -H, 0, W, H, .004, 'paper', .001, 'z'); u = .0004; h = lambda P, m, i=0, c=None: fan(g, P, z + u * i, m, c); f = lambda P, m, i=0: face(g, P, z + u * i, m)
    hill = lambda y, a, p, m, i=0: f([(-W + .012, -H + .012), (W - .012, -H + .012)] + [(x, y + a * math.sin(x * 14 + p)) for x in (lerp(W - .012, -W + .012, q / 14) for q in range(15))], m, i)
    if k == 0: f(rect(-W + .012, -H + .012, W - .012, H - .012), 'sky'); hill(-.05, .022, 0, 'green', 1); hill(-.1, .02, 2, 'mint', 2); h(star(.07, .7, 9, .11, .08), 'orange', 1); f(circ(.043, 14, .11, .08), 'yellow', 2); [f(circ(r, 12, x, y), 'white', 1) for x, y, r in ((-.12, .09, .028), (-.085, .1, .035), (-.05, .09, .026))]
    if k == 1: hill(-.09, .008, 1, 'green'); f(rect(-.1, -.1, .08, .03), 'cream', 1); f([(-.13, .03), (.11, .03), (-.01, .13)], 'red', 2); f(rect(-.04, -.1, .015, -.01), 'brown', 2); f(rect(.03, -.04, .065, -.005), 'blue', 2); f(rect(-.085, -.04, -.055, -.005), 'blue', 2); f(rect(.045, .075, .075, .135), 'brown', 1); f(circ(.035, 12, .16, .11), 'yellow', 1)
    if k == 2:
        for x, y, m in ((-.12, .03, 'red'), (.0, .07, 'yellow'), (.12, .02, 'purple')): line(g, [(x, -H + .012), (x + .008, y)], .014, z, 'green'); [f(circ(.026, 9, x + .036 * math.cos(a), y + .036 * math.sin(a)), m, 1) for a in (2 * PI * i / 6 for i in range(6))]; f(circ(.022, 10, x, y), 'orange' if m == 'yellow' else 'yellow', 2); f([(x, -.08), (x + .05, -.045), (x + .055, -.09)], 'green', 1)
    if k == 3: f(rect(-W + .012, -H + .012, W - .012, H - .012), 'blue'); f(circ(.1, 18, -.01, 0, .66), 'orange', 1); f([(.075, 0), (.16, .065), (.16, -.065)], 'orange', 1); f(circ(.024, 12, -.055, .018), 'white', 2); f(circ(.011, 8, -.06, .018), 'ink', 3); f([(-.0, -.02), (.04, .0), (.03, -.05)], 'yellow', 2); [line(g, circ(r, 9, x, y), .006, z + u, 'white', True) for x, y, r in ((-.15, .06, .016), (-.17, .11, .011), (-.14, -.01, .009))]
    if k == 4:
        for i, m in enumerate(('red', 'orange', 'yellow', 'green', 'blue', 'purple')): R = .165 - i * .02; P = arc(R, 0, PI, 16, 0, -.07); Q = arc(R - .02, PI, 0, 16, 0, -.07); g.add([(x, y, z) for x, y in P] + [(x, y, z) for x, y in Q[::-1]], [[j, j + 1, 17 + j + 1, 17 + j] for j in range(16)], m)
        [f(circ(r, 12, x, y), 'sky', 1) for x, y, r in ((-.17, -.08, .03), (-.135, -.07, .038), (-.1, -.082, .03), (.17, -.08, .03), (.135, -.07, .038), (.1, -.082, .03))]
    if k == 5: f(circ(.125, 22), 'yellow'); [f(circ(.017, 10, s * .045, .03, 1.4), 'ink', 1) for s in (-1, 1)]; line(g, arc(.062, 1.15 * PI, 1.85 * PI, 10, 0, -.005), .014, z + u, 'ink'); [f(circ(.02, 10, s * .082, -.012), 'pink', 1) for s in (-1, 1)]
    if k == 6: f(rect(-W + .012, -H + .012, W - .012, -.07), 'grey'); f(rr(-.15, -.065, .15, .075, .025), 'yellow', 1); [f(rect(x, 0, x + .06, .05), 'sky', 2) for x in (-.13, -.058, .014, .086)]; [(f(circ(.034, 14, x, -.068), 'ink', 2), f(circ(.014, 10, x, -.068), 'white', 3)) for x in (-.085, .085)]; f(rect(-.15, -.028, .15, -.014), 'red', 2)
    if k == 7: hill(-.1, .006, 0, 'mint'); f(rect(-.02, -.12, .02, .0), 'brown', 1); [f(circ(r, 14, x, y), 'green', 2) for x, y, r in ((-.06, .03, .055), (.06, .03, .055), (0, .08, .06), (0, .02, .06))]; [f(circ(.014, 9, x, y), 'red', 3) for x, y in ((-.06, .03), (.03, .09), (.07, .02), (-.01, .02))]
    if k == 8: f(rect(-W + .012, -H + .012, W - .012, H - .012), 'navy'); f(circ(.06, 18, .08, .04), 'yellow', 1); f(circ(.05, 18, .105, .058), 'navy', 2); [h(star(r, .45, 5, x, y), 'yellow', 1) for x, y, r in ((-.14, .1, .03), (-.05, .02, .022), (-.15, -.05, .02), (.02, -.09, .026), (.16, -.1, .018), (-.02, .13, .016))]
    if k == 9:
        for s in (-1, 1): h([(s * x, y) for x, y in ((.01, .01), (.05, .1), (.13, .12), (.16, .06), (.12, .01), (.01, 0))], 'pink'); h([(s * x, y) for x, y in ((.01, 0), (.11, -.005), (.125, -.06), (.08, -.1), (.03, -.07))], 'purple'); f(circ(.022, 10, s * .1, .07), 'yellow', 1); line(g, [(s * .003, .07), (s * .03, .125)], .007, z + u, 'ink')
        f(circ(.014, 10, 0, 0, 5.4), 'ink', 2)
    return g
for k in range(10): add('art%d' % k, art(k), [.46, .36, 0])
def broomcab():
    """청소함 0.6 x 1.7 x 0.6"""
    g = Geo(); carcass(g, .6, 1.7, .6, .05, .014, .06, .05, top=1.66, front=False); B(g, -.3, 1.66, -.3, .3, 1.7, .3, 'post', .01, '')
    B(g, -.245, .07, .286, .245, 1.65, .299, 'body', .007, 'z')
    for i in range(4): B(g, -.1, 1.42 + i * .034, .2992, .1, 1.434 + i * .034, .3, 'dark', 0, 'z')
    B(g, .17, .78, .299, .195, .94, .311, 'metal', .004, 'z')
    line(g, [(-.05, .62), (.03, 1.14)], .022, .3002, 'brown'); fan(g, [(-.115, .42), (.02, .4), (-.015, .62), (-.085, .63)], .3004, 'yellow'); return g
add('broomcab', broomcab(), [.6, 1.7, .6])

# ---------- 책장, 신발장 ----------
def shelf(rows, h, d, seed):
    """책장 1m 토막. 책등이 앞면에서 1~2.5cm 안쪽"""
    g = Geo(); R = random.Random(seed); Z = d / 2; t = .03; ch = (h - .06 - t) / rows
    B(g, -.5, 0, -Z, .5, .06, Z - .02, 'dark', 0, 'yYzxX'); face(g, rect(-.5, .06, .5, h), Z - .05, 'dark')
    for k in range(rows + 1): y = .06 + k * ch; B(g, -.5, y, -Z, .5, y + t, Z, 'post', .006, 'zxX')
    for x in (-.5, .5): B(g, x - (.02 if x > 0 else 0), .06, -Z, x + (.02 if x < 0 else 0), h, Z, 'post', .005, 'z' + ('X' if x > 0 else 'x'))
    for k in range(rows):
        y0 = .06 + k * ch + t; x = -.478; hh = ch - t; last = -1
        while x < .44:
            w = R.choice((.034, .042, .05, .058, .07)); c = R.randrange(8)
            while c == last: c = R.randrange(8)
            last = c; w = min(w, .478 - x); top = y0 + hh * R.uniform(.72, .95); z1 = Z - R.uniform(.008, .02); m = 'b%d' % c
            if R.random() < .06 and x < .3: x += .05; continue
            B(g, x + .001, y0, Z - .05, x + w - .001, top, z1, m, .005, 'yz')
            if w > .04: q = R.random(); face(g, rect(x + .007, y0 + (top - y0) * .66, x + w - .007, y0 + (top - y0) * .84), z1 + .0006, 'cream' if c not in (7,) else 'red'); face(g, rect(x + .004, y0 + .025, x + w - .004, y0 + .034), z1 + .0006, 'cream' if c not in (7,) else 'blue')
            x += w
    return g
for n, a in (('shelf2', (2, .8, .4)), ('shelf3', (3, 1.4, .4)), ('shelf5', (5, 2.2, .5))):
    for v in range(3 if n != 'shelf5' else 2): add('%s_%d' % (n, v), shelf(*a, 11 + v * 7), [1, a[1], a[2]])
def shoes():
    """신발장 1m 토막 (네 칸 네 줄) 1 x 1.1 x 0.4"""
    g = Geo(); Z = .2; R = random.Random(5); B(g, -.5, 0, -Z, .5, .05, Z - .02, 'dark', 0, 'yYzxX'); ch = (1.1 - .05 - .025) / 4
    for k in range(5): y = .05 + k * ch; B(g, -.5, y, -Z, .5, y + .025, Z, 'post', .006, 'zxX')
    for i in range(5): x = -.5 + i * .25; a, b = max(-.5, x - .0125), min(.5, x + .0125); B(g, a, .05, -Z, b, 1.1, Z - .001, 'post', .004, 'zyY' + ('x' if i == 0 else '') + ('X' if i == 4 else ''))
    for k in range(4):
        for i in range(4):
            y0, x0 = .05 + k * ch + .025, -.5 + i * .25 + .0125; face(g, rect(x0, y0, x0 + .225, y0 + ch - .025), Z - .055, 'hole' if (i + k) % 2 else 'hole2')
            if (i, k) in ((1, 2), (3, 0)): continue
            for s in (-1, 1):
                cx = x0 + .1125 + s * .048; m = ('white', 'white', 'pink', 'blue', 'yellow')[R.randrange(5)] if s < 0 else m
                V, F, MM = [], [], []; n = 8
                for zz, rx, ry in ((Z - .055, .041, .085), (Z - .03, .043, .082), (Z - .012, .038, .068), (Z - .004, .02, .035)): V += [(cx + rx * math.copysign(abs(math.cos(PI * j / (n - 1))) ** .7, math.cos(PI * j / (n - 1))), y0 + .018 + ry * math.sin(PI * j / (n - 1)) ** .8, zz) for j in range(n)]
                for q in range(3): F += [[q * n + j, q * n + j + 1, (q + 1) * n + j + 1, (q + 1) * n + j] for j in range(n - 1)]
                F.append([3 * n + j for j in range(n)]); g.add(V, [f[::-1] if False else f for f in F], m)
                B(g, cx - .044, y0, Z - .055, cx + .044, y0 + .02, Z - .003, 'trimc', .004, 'yz')
    return g
add('shoes', shoes(), [1, 1.1, .4])

# ---------- 창과 문 ----------
def window(w=2.2, h=1.45):
    g = Geo(); X = w / 2; z = .003
    for x0, x1 in ((-X + .06, -.03), (.03, X - .06)):
        for y0, y1 in ((.06, h * .68 - .022), (h * .68 + .022, h - .06)): face(g, rect(x0, y0, x1, y1), z, 'glass')
    frame4(g, -X, 0, X, h, .065, 0, .0135, 'win'); B(g, -.034, .065, 0, .034, h - .065, .0135, 'win', .004, 'zyY')
    for a, b in ((-X + .065, -.034), (.034, X - .065)): B(g, a, h * .68 - .025, 0, b, h * .68 + .025, .011, 'win', .004, 'zxX')
    B(g, .0, h * .34, .0135, .028, h * .34 + .09, .016, 'metal', .002, 'z'); B(g, -X - .06, -.055, 0, X + .06, 0, .0155, 'win', .004, 'z'); return g
add('window', window(), [2.2, 1.45, 0]); add('window3', window(1.6, 1.45), [1.6, 1.45, 0])
def curtain():
    """묶어 둔 커튼 한쪽 (0.55 x 1.85, 왼쪽 위 끝이 원점에서 x 0, 꼭대기 y 0)"""
    g = Geo(); W, H, n, k = .55, 1.85, 30, 11; tie = .6
    wid = lambda t: lerp(W, .24, smooth(t / tie)) if t < tie else lerp(.24, .36, smooth((t - tie) / (1 - tie) * 1.3))
    V = []
    for j in range(k + 1):
        t = j / k; w = wid(t); sag = .03 * math.sin(PI * min(1, t / tie))
        for i in range(n + 1): s = i / n; V.append((s * w + sag * s, -H * t + (.05 * s * math.sin(PI * min(1, t / tie)) if t < tie else 0), .0075 + .0065 * math.sin(s * 2 * PI * 5 + .6)))
    m = n + 1; g.add(V, [[(j + 1) * m + i, (j + 1) * m + i + 1, j * m + i + 1, j * m + i] for j in range(k) for i in range(n)], 'cur')
    y = -H * tie; B(g, -.012, y - .035, 0, .262, y + .035, .0158, 'tie', .005, 'z'); return g
CU = {'cur': lambda p, n: (p[0] / max(.05, (lambda t: (lerp(.55, .24, smooth(t / .6)) if t < .6 else lerp(.24, .36, smooth((t - .6) / .4 * 1.3))))(-p[1] / 1.85)) * .55, p[1])}
add('curtain', curtain(), [.55, 1.85, 0], 80, CU)
def doorleaf():
    """밀어 둔 미닫이문 1.46 x 2.12 (두께 1.6cm)"""
    g = Geo(); X, H = .73, 2.12; frame4(g, -X, 0, X, H, .1, 0, .0162, 'door', .002); B(g, -X + .1, .86, 0, X - .1, .98, .0162, 'door', .002, 'zxX')
    face(g, rect(-X + .1, .1, X - .1, .86), .0138, 'panel'); face(g, rect(-X + .1, .98, X - .1, H - .1), .0136, 'glass'); B(g, -.02, .98, 0, .02, H - .1, .0156, 'door', .0015, 'zyY')   # 벽의 띠(1.2cm)보다 앞에 있어야 비쳐 나오지 않는다
    P = rr(-.028, -.1, .028, .1, .026, 4); slab(g, [(x + X - .05, y + 1.02) for x, y in P], .0162, .0167, 'dark'); return g
add('door', doorleaf(), [1.46, 2.12, 0])
def lamp():
    """천장 등 1.5 x 0.32 (꼭대기 y 0 에서 아래로)"""
    g = Geo(); B(g, -.75, -.05, -.16, .75, 0, .16, 'lampf', .012, 'Y'); g.poly([(-.71, -.0508, -.125), (.71, -.0508, -.125), (.71, -.0508, .125), (-.71, -.0508, .125)], 'lamp'); return g
add('lamp', lamp(), [1.5, .05, .32])

# ---------- 복도와 구석 물건 ----------
def plant():
    """화분 나무 0.56 x 1.5 x 0.56: 네모나게 다듬은 잎 덩어리"""
    g = Geo(); sq = lambda r, y, k=3: hring(r, -r, r, r * .28, y, k)
    stack(g, [sq(.2, 0), sq(.215, .015), sq(.25, .40), sq(.27, .41), sq(.278, .43), sq(.278, .485), sq(.265, .5), sq(.235, .5), sq(.23, .46)], ['potd', 'pot', 'potr', 'potr', 'potr', 'potr', 'potr', 'potr'], 'dark')
    tube(g, [(0, .44, 0), (.01, .72, .005)], .035, 8, 'brown')
    e = 4.2; f = lambda v: math.copysign(abs(v) ** (2 / e), v); n, k = 20, 10; V = []
    for j in range(1, k):
        b = -HP + PI * j / k
        for i in range(n): a = 2 * PI * i / n; V.append((.245 * f(math.cos(b)) * f(math.sin(a)), 1.05 + .42 * f(math.sin(b)), .245 * f(math.cos(b)) * f(math.cos(a))))
    m = len(V); V += [(0, .63, 0), (0, 1.47, 0)]; g.add(V, [[m, (i + 1) % n, i] for i in range(n)] + [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(k - 2) for i in range(n)] + [[(k - 2) * n + i, (k - 2) * n + (i + 1) % n, m + 1] for i in range(n)], 'leafd')
    R = random.Random(3); P = []
    for t in range(4000):                                                        # 잎: 겉면에 고르게 흩어 놓고 바깥을 보게 세운다
        a, b = R.uniform(0, 2 * PI), math.asin(R.uniform(-.96, 1)); p = Vector((.262 * f(math.cos(b)) * f(math.sin(a)), 1.05 + .435 * f(math.sin(b)), .262 * f(math.cos(b)) * f(math.cos(a))))
        if all((p - q).length > .098 for q in P): P.append(p)
        if len(P) > 175: break
    for p in P:
        c = Vector((0, 1.05, 0)); d = Vector(((p.x / .262) ** 3, ((p.y - 1.05) / .435) ** 3, (p.z / .262) ** 3)).normalized(); u = d.cross(Vector((0, 1, 0)) if abs(d.y) < .9 else Vector((1, 0, 0))).normalized(); w = u.cross(d); a = R.uniform(0, 2 * PI) if abs(d.y) > .8 else R.uniform(-.9, .9) - HP; t = u * math.cos(a) + w * math.sin(a); s = d.cross(t); L = R.uniform(.075, .1); q = p + d * .004
        O = [q - t * L, q - t * L * .3 + s * L * .52 + d * .012, q + t * L * .45 + s * L * .4 + d * .014, q + t * L + d * .004, q + t * L * .45 - s * L * .4 + d * .014, q - t * L * .3 - s * L * .52 + d * .012]; g.add([tuple(o) for o in O] + [tuple(q + d * .022)], [[(i + 1) % 6, i, 6] for i in range(6)], 'leaf' if R.random() < .55 else 'leaf2')
    return g
add('plant', plant(), [.56, 1.5, .56], 60)
def bench():
    """긴 의자 2.2 x 0.45 x 0.5"""
    g = Geo(); B(g, -1.06, .05, -.22, 1.06, .39, .22, 'body', .01, 'yY'); B(g, -1.0, 0, -.19, 1.0, .05, .19, 'dark', 0, 'yY')
    for x in (-1.0, 0, 1.0): B(g, x - .05, 0, -.235, x + .05, .39, .235, 'post', .01, 'yY')
    for k in range(4): z = -.25 + k * .125; B(g, -1.1, .39, z + .002, 1.1, .45, z + .123, 'top' if k % 2 else 'top2', .012)
    return g
add('bench', bench(), [2.2, .45, .5])
def exting():
    """소화기 0.3 x 0.6 x 0.3"""
    g = Geo(); B(g, -.15, 0, -.15, .15, .04, .15, 'dark', .01, 'y'); lathe(g, [(.115, .04), (.128, .055), (.128, .40), (.115, .445), (.07, .475), (.035, .485), (.035, .52)], 18, 'ered', True)
    B(g, -.09, .52, -.022, .05, .545, .022, 'dark', .005); B(g, -.09, .565, -.018, .045, .588, .018, 'dark', .005); lathe(g, [(.02, .54), (.02, .57)], 8, 'metal', True); tube(g, [(.035, .53, .0), (.1, .53, .03), (.145, .44, .05), (.148, .28, .05), (.142, .16, .045)], .013, 7, 'dark')
    L = [(.1295 * math.sin(a), .1295 * math.cos(a)) for a in (lerp(-.62, .62, i / 8) for i in range(9))]
    for i in range(8): (x0, z0), (x1, z1) = L[i], L[i + 1]; g.poly([(x0, .18, z0), (x1, .18, z1), (x1, .32, z1), (x0, .32, z0)], 'white')
    return g
add('exting', exting(), [.3, .6, .3])
def fountain():
    """손 씻는 곳 1.2 x 0.95 x 0.5"""
    g = Geo(); B(g, -.59, .06, -.25, .59, .80, .235, 'tile', 0, 'yYz'); B(g, -.56, 0, -.25, .56, .06, .2, 'dark', 0, 'yYz'); X, Z = .6, .25
    frame = [(-X, -Z, X, -Z + .13), (-X, Z - .05, X, Z), (-X, -Z + .13, -X + .05, Z - .05), (X - .05, -Z + .13, X, Z - .05)]
    for x0, z0, x1, z1 in frame: B(g, x0, .80, z0, x1, .86, z1, 'steel', .006, 'y')
    O = lambda e, y: [(x, y, z) for x, z in ((-X + .05 + e, Z - .05 - e), (X - .05 - e, Z - .05 - e), (X - .05 - e, -Z + .13 + e), (-X + .05 + e, -Z + .13 + e))]; a, b = O(0, .856), O(.05, .78); g.strip(b, a, 'steel2'); g.f[-4:] = [f[::-1] for f in g.f[-4:]]; g.poly(b, 'steel2')
    B(g, -.6, .86, -.25, .6, .95, -.20, 'steel', .006, 'yz')
    for x in (-.38, 0, .38): tube(g, [(x, .9, -.2), (x, .92, -.12), (x, .91, -.06), (x, .885, -.045)], .014, 8, 'metal'); B(g, x - .035, .925, -.135, x + .035, .945, -.105, 'metal', .005)
    B(g, .44, .86, .02 - .25, .54, .92, .02 - .18, 'pink', .012, 'y'); return g
add('fountain', fountain(), [1.2, .95, .5])

# ---------- 돌봄 교실 ----------
def piano():
    """피아노 1.7 x 1.15 x 0.7 (건반까지 높이 0.72)"""
    g = Geo(); B(g, -.85, 0, -.35, .85, 1.15, .06, 'pbody', .016, 'y'); B(g, -.85, 0, .06, -.77, .72, .35, 'post', .012, 'yz'); B(g, .77, 0, .06, .85, .72, .35, 'post', .012, 'yz')
    B(g, -.77, .56, .05, .77, .66, .345, 'post', .01, 'zxX'); face(g, rect(-.77, .0, .77, .56), .335, 'pbody'); n = 28; w = 1.5 / n
    for i in range(n): x = -.75 + i * w; B(g, x + .001, .66, .1, x + w - .001, .69, .338, 'white', .004, 'yz')
    for i in range(n - 1):
        if i % 7 in (2, 6): continue
        x = -.75 + (i + 1) * w; B(g, x - .015, .69, .1, x + .015, .712, .235, 'ink', .004, 'yz')
    B(g, -.77, .66, .06, .77, .75, .1, 'post', .008, 'yz'); B(g, -.32, .78, .06, .32, 1.02, .072, 'white', .003, 'z')
    for k in range(3):
        y = .97 - k * .07
        for q in range(5): face(g, rect(-.28, y - q * .009, .28, y - q * .009 + .0022), .0726, 'inkl')
        for q in range(5): x = -.2 + q * .095 + k * .02; yy = y - .01 - (q * 2 + k) % 4 * .008; face(g, circ(.008, 8, x, yy), .0732, 'ink'); face(g, rect(x + .005, yy, x + .0075, yy + .035), .0732, 'ink')
    for x in (-.62, .62): fan(g, star(.07, .5, 5, x, .9), .0608, 'gold')
    return g
add('piano', piano(), [1.7, 1.15, .7])
def house():
    """종이 상자로 만든 놀이집 1.8 x 1.6 x 1.8. 지붕은 납작하고 둘레에 물결 처마"""
    g = Geo(); X = .9; B(g, -X + .015, 0, -X + .015, X - .015, 1.36, X - .015, 'hwall', 0, 'yY')
    for x in (-1, 1):
        for z in (-1, 1): B(g, min(x * X, x * (X - .07)), 0, min(z * X, z * (X - .07)), max(x * X, x * (X - .07)), 1.36, max(z * X, z * (X - .07)), 'post', .012, 'yY')
    B(g, -X, 1.36, -X, X, 1.6, X, 'roof', .02, 'y')
    for r in range(4):
        q = Geo(); n = 9; w = 1.8 / n
        for i in range(n): cx = -X + w * (i + .5); P = [(cx - w / 2, 1.40)] + arc(w / 2, PI, 2 * PI, 8, cx, 1.30) + [(cx + w / 2, 1.40)]; slab(q, P, X - .012, X + .004, 'scA' if i % 2 else 'scB')
        if r == 0:
            slab(q, [(-.3, 0), (.3, 0)] + arc(.3, 0, PI, 12, 0, .75), X - .015, X - .004, 'door'); slab(q, circ(.09, 14, 0, .82), X - .004, X - .002, 'glass'); slab(q, circ(.022, 10, .2, .5), X - .004, X + .006, 'gold')
            for s in (-1, 1): frame4(q, s * .58 - .16, .62, s * .58 + .16, .98, .03, X - .015, X - .001, 'white'); face(q, rect(s * .58 - .13, .65, s * .58 + .13, .95), X - .011, 'glass')
        else:
            for s in (-1, 1): frame4(q, s * .42 - .22, .55, s * .42 + .22, 1.0, .035, X - .015, X - .001, 'white'); face(q, rect(s * .42 - .185, .585, s * .42 + .185, .965), X - .011, 'glass'); B(q, s * .42 - .012, .585, X - .015, s * .42 + .012, .965, X - .004, 'white', .002, 'zyY')
            for i in range(7): x = -.66 + i * .22; line(q, [(x, 0), (x, .2)], .02, X - .012, 'leaf'); fan(q, star(.06, .62, 6, x, .24), X - .0115, ('red', 'yellow', 'pink')[(i + r) % 3]); face(q, circ(.02, 8, x, .24), X - .011, 'white')
        c, s_ = math.cos(HP * r), math.sin(HP * r); g.add([(x * c + z * s_, y, -x * s_ + z * c) for x, y, z in q.v], q.f, q.m)
    return g
add('house', house(), [1.8, 1.6, 1.8])
def toybin():
    """장난감 통 0.8 x 0.6 x 0.8"""
    g = Geo(); B(g, -.385, 0, -.385, .385, .52, .385, 'body', .03, 'yY'); B(g, -.4, .50, -.4, .4, .6, .4, 'lid', .025, 'y'); B(g, -.4, 0, -.4, .4, .06, .4, 'lid', .02, 'yY')
    for r in range(4):
        q = Geo(); fan(q, star(.13, .52, 5, 0, .28), .3868, 'mark'); c, s = math.cos(HP * r), math.sin(HP * r); g.add([(x * c + z * s, y, -x * s + z * c) for x, y, z in q.v], q.f, q.m)
    B(g, -.12, .54, .4, .12, .565, .411, 'mark', .004, 'z'); return g
add('toybin', toybin(), [.8, .6, .8])
def lowtable():
    """낮은 놀이 탁자 1.6 x 0.45 x 1.6"""
    g = Geo(); s = .8; R = lambda e, y: hring(s - e, -s + e, s - e, .07, y, 3); stack(g, [R(.012, .385), R(0, .397), R(0, .438), R(.012, .45)], ['edge', 'edge', 'edge'], 'top'); g.poly(R(.012, .385)[::-1], 'dark')
    B(g, -.72, .05, -.72, .72, .385, .72, 'body', .02, 'yY'); B(g, -.66, 0, -.66, .66, .05, .66, 'dark', 0, 'yY')
    for x in (-1, 1):
        for z in (-1, 1): B(g, x * .735 - .05, 0, z * .735 - .05, x * .735 + .05, .39, z * .735 + .05, 'post', .015, 'yY')
    return g
add('lowtable', lowtable(), [1.6, .45, 1.6])
def cushion():
    """폭신한 방석 0.8 x 0.28 x 0.8"""
    g = Geo(); e = .4; R = lambda k, y: hring(e * k, -e * k, e * k, .11 * k, y, 4); stack(g, [R(.93, 0), R(.985, .03), R(1, .09), R(1, .13)], ['side', 'side', 'side']); stack(g, [R(1, .13), R(1.0, .15)], ['pipe']); stack(g, [R(1, .15), R(.985, .21), R(.93, .25), R(.8, .272), R(.55, .28)], ['side', 'top', 'top', 'top'], 'top'); return g
add('cushion', cushion(), [.8, .28, .8], 70)
def tvcab():
    """텔레비전 장 1.2 x 1.9 x 0.6"""
    g = Geo(); carcass(g, 1.2, .74, .6, .06, .014, .06, .04, front=False); B(g, -.6, .74, -.3, .6, .79, .3, 'post', .012)
    for s in (-1, 1): a, b = sorted((s * .012, s * .535)); B(g, a, .075, .286, b, .725, .299, 'body', .007, 'z'); slab(g, circ(.02, 12, s * .06, .42), .299, .311, 'metal')
    B(g, -.6, .79, -.3, .6, 1.9, .285, 'case', .014, 'y'); frame4(g, -.56, .86, .56, 1.6, .035, .285, .3, 'dark'); face(g, rect(-.525, .895, .525, 1.565), .2885, 'screen'); slab(g, circ(.008, 8, .5, .877), .3, .302, 'red')
    B(g, -.5, 1.66, .285, .5, 1.84, .296, 'grille', .004, 'z'); return g
add('tvcab', tvcab(), [1.2, 1.9, .6])


# ---------- 맵마다 따로 쓰는 물건 ----------
for f in ('gym', 'science', 'library', 'office', 'gun'):
    p = os.path.join(HERE, 'kit_%s.py' % f)
    if os.path.exists(p): exec(compile(open(p, encoding='utf-8').read(), p, 'exec'))

# ---------- 내보내기 ----------
def export_kit():
    dg = bpy.context.evaluated_depsgraph_get(); P, Q, L, U, I, head, tri = [], [], [], [], [], {}, 0
    for ob in ALL: ob.location = (0, 0, 0)
    bpy.context.view_layer.update(); dg.update()
    for ob in ALL:
        ev = ob.evaluated_get(dg); me = ev.to_mesh(); me.calc_loop_triangles(); names = [m.name for m in me.materials]; slots = []; seen = {}; v0, f0 = len(P) // 3, len(I) // 3; uvm = UVM[ob.name]
        co = [v.co for v in me.vertices]; cn = me.corner_normals
        for t in me.loop_triangles:
            m = names[t.material_index]
            if m not in slots: slots.append(m)
            pn = me.polygons[t.polygon_index].normal; n = (pn.x, pn.z, -pn.y); ax = max(range(3), key=lambda k: abs(n[k]) + (.02, .03, 0.)[k]); q = []
            for li, vi in zip(t.loops, t.vertices):
                c = co[vi]; p = (c.x, c.z, -c.y); w = cn[li].vector; nn = (w.x, w.z, -w.y); u = uvm[m](p, n) if m in uvm else (p[0], p[2]) if ax == 1 else (p[2], p[1]) if ax == 0 else (p[0], p[1])
                key = (*[round(x * 2000) for x in p], *[max(-127, min(127, round(x * 127))) for x in nn], slots.index(m), *[round(x * 1000) for x in u])
                if key not in seen: seen[key] = len(seen); P.extend(key[:3]); Q.extend(key[3:6]); L.append(key[6]); U.extend(key[7:9])
                q.append(seen[key])
            if len(set(q)) == 3: I.extend(q)
        assert len(seen) < 65536, ob.name; head[ob.name] = dict(size=SIZE[ob.name], slots=slots, v=v0, vn=len(P) // 3 - v0, f=f0, fn=len(I) // 3 - f0); ev.to_mesh_clear()
    H = json.dumps(dict(verts=len(P) // 3, faces=len(I) // 3, pieces=head), separators=(',', ':')).encode(); out = os.path.abspath(arg('--out', 'kit.bin')); os.makedirs(os.path.dirname(out), exist_ok=True)
    pad = lambda b: b + b'\0' * (-len(b) % 4); data = pad(struct.pack('<I', len(H)) + H)
    for fmt, a in (('h', P), ('b', Q), ('B', L), ('h', U), ('H', I)): data += pad(array.array(fmt, a).tobytes())
    open(out, 'wb').write(data); open(os.path.splitext(out)[0] + '.gz', 'wb').write(gzip.compress(data, 9, mtime=0))   # 게임은 줄인 kit.gz 를 받아요
    if arg('--save'): bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(arg('--save')))
    print('@@JSON@@' + json.dumps(dict(ok=True, bytes=len(data), verts=len(P) // 3, tris={k: v['fn'] for k, v in head.items()})))
export_kit()
