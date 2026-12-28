# -*- coding: utf-8 -*-
"""재난에서 살아남기: 도시 맵의 모형(건물 조각, 가게, 간판, 계단, 옥상 다리, 자동차와 버스, 가로등, 분수, 크레인, 거대 괴수, 먼 빌딩)을 만드는 블렌더 스크립트.

블렌더 스킬 실행기로 돌린다(블렌더 5.2 이상):
  python run_in_blender.py --empty tools/disaster/build_city.py -- --out city.glb --pack disaster/models/city.json [--save city.blend]

게임은 city.json 을 받는다. GLB 를 글자(base64)로 담은 것인데, 사이트가 .json 은 눌러서 보내 주지만 .glb 는 그대로 보내기 때문이다(600 KB 가 200 KB 로 준다).

- 치수와 좌표는 게임과 같게 쓴다: x 오른쪽, y 위, z 앞(미터). 자리와 색은 disaster/newcity.js 가 정한다.
- 재질 이름이 tint 로 시작하면 조각마다 정한 색을 곱하고, 이름에 glow 가 들어 있으면 빛을 받지 않고 스스로 빛난다.
  tint_glow 는 둘 다다(창문과 간판: 정전과 불이 났을 때 게임이 색을 바꾼다). 이름에 light 가 들어 있으면 조금 더 밝게 칠한다.
- 벽 조각(wall, base)과 옥상 테두리(rim)는 +x +z 쪽 모서리가 건물의 바깥 모서리다. 창문, 가게, 간판은 +z 를 보고 z = 0 이 벽면이다.
- 자동차와 버스는 +z 가 앞이다. 부딪히는 상자는 game.js 의 MAPS.city.SOL 이라 그 크기에 맞춘다.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shapes import *

COL.update(tint_light='FFFFFF', tint_glow='FFFFFF', glow_warm='FFE9B4', glow_head='FFF6D2', glow_tail='FF5A48', glow_red='FF4A3A', glow_water='7FD8FF', glow_foam='D9F6FF',
           stone_city='7E879A', paving='A9B0C0', frame='E9E4DA', ink='1B2238', signback='232B47', glasscar='27385A', shinecar='4E6B9A', tyre='20232C', hub='C9CFDA', bumper='AEB6C6',
           iron='46506A', iron_light='5E6A88', barrel='9A6A46', barrel_dark='6B4631', roofcone='566079', acbox='A8B1C2', acdark='59627A', crane='F2B21E', crane_dark='CF9216', steel='A34A3B', steel_dark='86392C', log='A9744A', log_light='C99563',
           glow_cab='CDEBFF', glow_pink='FFA9C8', glow_mint='A9F2C4', glow_sky='A5DCFF', glow_moon='F6F2D8', glow_moon2='E3DDBB',
           kskin='5C4F8E', kdark='41376B', kbelly='9686BE', kbelly2='8474AE', ktooth='F4EFDF', glow_eye='FFD84A', glow_spine='7FF6FF', mouth='7A2846', tongue='D9607A')


# ---------- 도시용 도구 ----------
def up(g, i0, light, dark):
    """i0 번째 면부터: 위를 보는 면은 light, 나머지는 dark 로 칠한다"""
    for k in range(i0, len(g.f)):
        a, b, c = (Vector(g.v[i]) for i in g.f[k][:3]); g.m[k] = light if (b - a).cross(c - a).normalized().y > .4 else dark
def hring(hx, z0, z1, r, y, k=2):
    """위에서 본 둥근 네모(위에서 볼 때 반시계 방향)"""
    P = []
    for cx, cz, a0 in ((hx - r, z0 + r, 0), (-hx + r, z0 + r, HP), (-hx + r, z1 - r, PI), (hx - r, z1 - r, 3 * HP)): P += [(cx + r * math.cos(a0 + HP * i / k), y, cz - r * math.sin(a0 + HP * i / k)) for i in range(k + 1)]
    return P
def stack(g, rings, mats, cap=None):
    """아래에서 위로 쌓은 고리들. mats: 층마다 재질 이름 또는 함수(고리의 몇 번째 면인지)"""
    n = len(rings[0])
    for A, B, m in zip(rings, rings[1:], mats): g.add(list(A) + list(B), [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)], [m(i) for i in range(n)] if callable(m) else m)
    if cap: g.poly(rings[-1], cap)
def zring(hw, y0, y1, r, z, k=2):
    """앞에서 본 둥근 네모(반시계 방향)"""
    return rrect(2 * hw, y1 - y0, r, k, z, (y0 + y1) / 2)
def wheel(g, x, z, r, w, n=12):
    """바퀴. x 의 부호가 바깥쪽"""
    s = 1 if x > 0 else -1; c = lambda q, dx: [(x + s * dx, r + q * math.sin(2 * PI * i / n), z - s * q * math.cos(2 * PI * i / n)) for i in range(n)]
    a, b, d, e, f = c(r, -w), c(r, -.03), c(r * .88, 0), c(r * .56, 0), c(r * .5, -.03)
    g.strip(a, b, 'tyre'); g.strip(b, d, 'tyre'); g.strip(d, e, 'tyre'); g.strip(e, f, 'hub'); g.poly(f, 'hub')
def disc(g, c, r, m, n=12, ring=None, ringm=None, out=.03):
    """+z 를 보는 둥근 판. ring 이 있으면 테두리를 두른다"""
    P = lambda q, z: [(c[0] + q * math.cos(2 * PI * i / n), c[1] + q * math.sin(2 * PI * i / n), z) for i in range(n)]
    if ring: g.strip(P(r + ring, c[2]), P(r + ring * .5, c[2] + out), ringm); g.strip(P(r + ring * .5, c[2] + out), P(r, c[2] + out * .6), ringm); g.poly(P(r, c[2] + out * .6), m)
    else: g.poly(P(r, c[2]), m)
def flip(g, i0=0):
    """i0 번째 점부터 y 축으로 반 바퀴 돌린다"""
    for i in range(i0, len(g.v)): x, y, z = g.v[i]; g.v[i] = (-x, y, -z)
def outward(O, d, lim=1.7):
    """반시계 방향 윤곽을 d 만큼 바깥으로 키운다"""
    n = len(O); R = []
    for i in range(n):
        p, a, b = Vector(O[i]), Vector(O[i - 1]), Vector(O[(i + 1) % n]); e, f = (p - a).normalized(), (b - p).normalized(); u, v = Vector((e.y, -e.x)), Vector((f.y, -f.x)); w = (u + v).normalized(); R.append(tuple(p + w * d * min(lim, 1 / max(.2, w.dot(u)))))
    return R
def ball(g, c, rx, ry, rz, m, n=12, k=7):
    """둥근 덩어리. m 이 함수면 아래에서부터 몇 번째 띠인지로 재질을 정한다"""
    R = [[(c[0] + rx * math.cos(b) * math.sin(2 * PI * i / n), c[1] + ry * math.sin(b), c[2] + rz * math.cos(b) * math.cos(2 * PI * i / n)) for i in range(n)] for b in (-HP + PI * j / k for j in range(1, k))]; o = [p for r in R for p in r] + [(c[0], c[1] - ry, c[2]), (c[0], c[1] + ry, c[2])]; e = n * (k - 1); mm = m if callable(m) else (lambda j: m)
    F = [[e, (i + 1) % n, i] for i in range(n)] + [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(k - 2) for i in range(n)] + [[(k - 2) * n + i, (k - 2) * n + (i + 1) % n, e + 1] for i in range(n)]
    g.add(o, F, [mm(0)] * n + [mm(j + 1) for j in range(k - 2) for i in range(n)] + [mm(k - 1)] * n)
def quad(g, x0, y0, x1, y1, z, m, col=None): g.add([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [[0, 1, 2, 3]], m, col)


# ---------- 건물 조각 ----------
W, FL, RAD, SEG = 3.75, 3.0, .46, 4
H = W / 2
PATH = [((-H, H), (0, 1))] + [((H - RAD + RAD * math.sin(a), H - RAD + RAD * math.cos(a)), (math.sin(a), math.cos(a))) for a in (HP * i / SEG for i in range(SEG + 1))] + [((H, -H), (1, 0))]
def prism(g, y0, y1, side, top):
    O = [p for p, _ in PATH] + [(-H, -H)]; g.strip([(x, y0, z) for x, z in O], [(x, y1, z) for x, z in O], side); g.poly([(x, y1, z) for x, z in O], top); g.poly([(x, y0, z) for x, z in O][::-1], side)
def trim(g, sec, m):
    L = [[(p[0] + n[0] * d, y, p[1] + n[1] * d) for p, n in PATH] for d, y in sec]; k = len(PATH)
    g.add([v for l in L for v in l], [[j * k + i, j * k + i + 1, (j + 1) * k + i + 1, (j + 1) * k + i] for j in range(len(L) - 1) for i in range(k - 1)], m)
def wall():
    g = Geo(); prism(g, -FL / 2, FL / 2, 'tint', 'tint_dark'); y = -FL / 2; trim(g, [(0, y - .13), (.08, y - .07), (.08, y + .08), (0, y + .14)], 'tint_light'); return g, (W, FL, W)
def base():
    """1층: 땅속으로 1.5 m 내려가 있다"""
    h = FL + 1.5; g = Geo(); prism(g, -h / 2, h / 2, 'tint', 'tint_dark'); y = -h / 2 + 1.5; trim(g, [(.08, y - .5), (.08, y + .30), (0, y + .38)], 'stone_city'); return g, (W, h, W)
def rim():
    g = Geo(); trim(g, [(0, -.33), (.09, -.25), (.09, .09), (.02, .17), (-.18, .17), (-.25, .10), (-.25, -.17)], 'tint_light'); return g, (W, .34, W)

def pane(g, x, y0, y1, z, cw):
    """불 켜진 유리: 위가 조금 더 밝고, 양옆에 걷어 둔 커튼"""
    a, b, k = (1, 1, 1), (.90, .86, .80), (.80, .58, .46); q = lambda x0, x1, xt0, xt1, lo, hi: g.add([(x0, y0, z), (x1, y0, z), (xt1, y1, z), (xt0, y1, z)], [[0, 1, 2, 3]], 'tint_glow', [lo, lo, hi, hi])
    if cw: q(-x, -x + cw * .62, -x, -x + cw, k, k); q(-x + cw * .62, x - cw * .62, -x + cw, x - cw, b, a); q(x - cw * .62, x, x - cw, x, k, k)
    else: q(-x, x, -x, x, b, a)
def frame(w, h, bars, cw, top=None):
    """창문: 도톰한 테두리와 창턱. bars: 세로 살의 자리, top: 가로 살의 높이"""
    g = Geo(); b, zf, zg = .055, .10, .035; O, I = rrect(w, h, .15, 1, 0), rrect(w - 2 * b, h - 2 * b, .11, 1, zf); g.strip(O, I, 'frame'); x, y = w / 2 - .13, h / 2 - .13; R = [(x, -y, zf), (x, y, zf), (-x, y, zf), (-x, -y, zf)]
    F = []
    for c in range(4): F += [[c * 2, c * 2 + 1, 8 + c], [c * 2 + 1, (c * 2 + 2) % 8, 8 + (c + 1) % 4, 8 + c]]
    g.add(I + R, F, 'frame'); g.strip(R, [(p, q, zg) for p, q, _ in R], 'frame'); pane(g, x, -y, y, zg, cw)
    for u in bars: quad(g, u - .035, -y, u + .035, y, .075, 'frame')
    if top is not None: quad(g, -x, top - .032, x, top + .032, .078, 'frame')
    s, y1 = w / 2 + .06, -h / 2 + .04; S = lambda x: [(x, y1 - .12, 0), (x, y1 - .12, .12), (x, y1 - .03, .16), (x, y1, .12), (x, y1, 0)]; g.strip(S(s), S(-s), 'frame', False); g.poly(S(s)[::-1], 'frame'); g.poly(S(-s), 'frame'); return g
def win1(): return frame(1.12, 1.5, (0,), .26, .28), (1.12, 1.5, 1)
def win2(): return frame(2.2, 1.46, (-.36, .36), .34), (2.2, 1.46, 1)


# ---------- 가게 ----------
SW = 3.0
def shop():
    """가게 앞: 진열창 테두리, 아래 판, 유리문. 유리(빛)는 shop_a, shop_b"""
    g = Geo(); h = 2.42
    for x in (-SW / 2 + .07, SW / 2 - .07): cbox(g, (x, h / 2, .07), (.14, h, .14), .035, 'tint', 'zyY')
    cbox(g, (0, h - .09, .08), (SW, .18, .16), .04, 'tint', 'z'); cbox(g, (.50, 1.18, .06), (.11, 2.3, .12), .03, 'tint', 'zyY')
    cbox(g, (-.46, .34, .06), (1.86, .56, .12), .03, 'tint', 'z')
    for x in (-.91, -.01): quad(g, x - .36, .17, x + .36, .51, .123, 'tint_light')
    cbox(g, (-.46, .66, .10), (1.96, .08, .20), .025, 'frame', 'z'); quad(g, -.49, .70, -.43, 2.26, .055, 'tint')
    D, E_ = [(.55, .09), (1.37, .09), (1.37, 2.21), (.55, 2.21)], [(.67, .75), (1.25, .75), (1.25, 2.09), (.67, 2.09)]; zz = lambda P, z: [(x, y, z) for x, y in P]; g.strip(zz(D, 0), zz(D, .09), 'tint_light'); g.strip(zz(D, .09), zz(E_, .09), 'tint_light'); g.strip(zz(E_, .09), zz(E_, .035), 'tint')
    cbox(g, (.61, 1.12, .12), (.05, .34, .07), 0, 'brass', 'z'); cbox(g, (.96, .02, .26), (1.02, .10, .52), .035, 'paving', 'yzxX'); return g, (SW, h, 1)
def ell(cx, cy, rx, ry, a0, a1, n): return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
def shopglow(kind):
    """가게 안 불빛과 진열한 물건"""
    g = Geo(); a, b = (1, 1, 1), (.86, .74, .62); z = .035; q = lambda P, c, dz=.012: g.add([(x, y, z + dz) for x, y in P], [list(range(len(P)))], 'tint_glow', [c] * len(P))
    g.add([(-1.37, .70, z), (.46, .70, z), (.46, 2.26, z), (-1.37, 2.26, z)], [[0, 1, 2, 3]], 'tint_glow', [b, b, a, a]); g.add([(.67, .75, z), (1.25, .75, z), (1.25, 2.09, z), (.67, 2.09, z)], [[0, 1, 2, 3]], 'tint_glow', [b, b, a, a])
    wood, red, green, blue, cream, pink, brown = (.50, .30, .22), (.95, .34, .34), (.42, .72, .50), (.38, .62, 1.), (1., .95, 1.1), (1., .58, .85), (.62, .38, .30); R = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    q(R(-1.37, 1.36, .46, 1.42), wood)                                       # 선반
    if kind == 0:                                                            # 빵집과 찻집: 케이크, 컵, 둥근 빵
        for x, c in ((-1.05, pink), (.12, cream)): q(R(x - .20, .70, x + .20, .92), brown); q(R(x - .20, .92, x + .20, 1.02), c); q(ell(x, 1.07, .05, .05, 0, 315, 7), red)
        for x in (-.66, -.28): q(ell(x, .70, .17, .20, 0, 180, 7), (.92, .60, .34))
        for x, c in ((-1.12, blue), (-.78, cream), (.02, pink), (.30, green)): q(R(x - .10, 1.42, x + .10, 1.62), c); q(ell(x + .10, 1.52, .055, .06, -90, 90, 4), c)
        q(R(-.42, 1.42, -.20, 1.74), brown); q(ell(-.31, 1.74, .11, .10, 0, 180, 6), cream)
    else:                                                                    # 책방과 꽃집: 화분, 책, 공
        for x, c in ((-1.08, red), (.16, pink)):
            q([(x - .11, .70), (x + .11, .70), (x + .15, .92), (x - .15, .92)], brown); q(ell(x, 1.06, .19, .17, 0, 330, 11), green)
            for dx, dy in ((-.09, .05), (.08, .08), (0, -.05)): q(ell(x + dx, 1.06 + dy, .05, .05, 0, 300, 5), c, .02)
        q(ell(-.46, .87, .17, .17, 0, 330, 11), blue); q(ell(-.46, .87, .17, .06, 0, 330, 11), cream, .02)
        x = -1.24
        for i, w in enumerate((.09, .12, .08, .11, .09)): q(R(x, 1.42, x + w - .012, 1.42 + .30 + .05 * ((i * 3) % 4)), (red, blue, cream, green, pink)[i]); x += w
        x = -.10
        for i, w in enumerate((.10, .09, .12, .08)): q(R(x, 1.42, x + w - .012, 1.42 + .34 - .05 * (i % 3)), (green, pink, brown, blue)[i]); x += w
        q([(-.52, 1.42), (-.30, 1.42), (-.28, 1.60), (-.54, 1.60)], brown); q(ell(-.41, 1.70, .15, .13, 0, 330, 9), green)
    return g, (SW, 2.42, 1)
def shop_a(): return shopglow(0)
def shop_b(): return shopglow(1)
def awning():
    """줄무늬 차양: 둥글게 내려오고 끝은 물결 모양"""
    g = Geo(); n, w = 8, SW + .14; S = [(2.90, 0), (2.86, .22), (2.74, .44), (2.55, .58)]; d = w / n
    for i in range(n):
        m = 'tint' if i % 2 else 'frame'; x0, x1 = -w / 2 + i * d, -w / 2 + (i + 1) * d
        g.add([(x, y, z) for y, z in S for x in (x0, x1)], [[2 * j + 2, 2 * j + 3, 2 * j + 1, 2 * j] for j in range(3)], m); c = (x0 + x1) / 2; V = [(x0, 2.55, .58), (x0, 2.46, .60)] + [(c + d / 2 * math.cos(PI + PI * k / 4), 2.46 + .10 * math.sin(PI + PI * k / 4), .60) for k in (1, 2, 3)] + [(x1, 2.46, .60), (x1, 2.55, .58)]; g.poly(V, m)
    U = [(-w / 2, y - .03, z) for y, z in S]; g.poly([(-w / 2, 2.52, .575), (-w / 2, 2.87, .0), (w / 2, 2.87, .0), (w / 2, 2.52, .575)], 'tint_dark')
    for s in (-1, 1): P = [(s * w / 2, y, z) for y, z in S] + [(s * w / 2, 2.46, .60), (s * w / 2, 2.52, .3), (s * w / 2, 2.8, 0)]; g.poly(P if s < 0 else P[::-1], 'tint_dark')
    return g, (SW, 1, 1)


# ---------- 간판 ---------- 어두운 판 위에 빛나는 모양 (크기 약 1 m)
def sign(O, extra=None, eyes=()):
    g = Geo(); B = outward(O, .075); zz = lambda P, z: [(x, y, z) for x, y in P]
    g.strip(zz(B, 0), zz(outward(O, .06), .09), 'signback'); g.poly(zz(outward(O, .06), .09), 'signback'); g.strip(zz(O, .09), zz(O, .14), 'tint'); g.poly(zz(O, .14), 'tint_glow')
    if extra: extra(g, zz)
    for x, y, r in eyes: disc(g, (x, y, .146), r, 'signback', 8)
    return g, (1, 1, 1)
def s_star():
    O = []
    for i in range(10):
        a = HP + i * PI / 5; r = .50 if i % 2 == 0 else .275
        if i % 2 == 0: O += [(r * math.cos(a - .10), r * math.sin(a - .10) - .02), (r * math.cos(a + .10), r * math.sin(a + .10) - .02)]
        else: O.append((r * math.cos(a), r * math.sin(a) - .02))
    return sign(O, None, ((-.10, .03, .038), (.10, .03, .038)))
def s_heart():
    O = [(0, -.42)] + [(.30, -.13), (.44, .06), (.46, .22), (.37, .36), (.23, .40), (.09, .34), (0, .22)]; O += [(-x, y) for x, y in O[1:-1][::-1]]; return sign(O)
def s_cup():
    O = [(-.24, -.40), (.16, -.40), (.25, -.32), (.27, -.22), (.42, -.18), (.50, -.05), (.48, .09), (.36, .16), (.30, .16), (.30, .20), (-.38, .20), (-.36, -.24), (-.32, -.34)]
    def ex(g, zz):
        g.poly(zz([(.29, -.11), (.37, -.09), (.40, -.02), (.37, .06), (.30, .07)], .146), 'signback')
        for x in (-.20, .02, .24 - .10): S = [(x - .03, .27), (x + .03, .27), (x + .06, .34), (x + .02, .41), (x + .05, .48), (x - .01, .48), (x - .04, .41), (x, .34)]; g.strip(zz(S, .06), zz(S, .14), 'signback'); g.poly(zz(S, .14), 'tint_glow')
    return sign(O, ex)
def s_leaf():
    O = [(-.05, -.46), (.05, -.46), (.05, -.30)] + [(.24, -.28), (.40, -.12), (.42, .08), (.32, .28), (.16, .42), (0, .50)]; O += [(-x, y) for x, y in O[3:-1][::-1]] + [(-.05, -.30)]
    def ex(g, zz):
        quad(g, -.02, -.28, .02, .34, .146, 'signback')
        for y in (-.14, .04, .20): g.poly(zz([(0, y - .03), (.20, y + .12), (.18, y + .16), (0, y + .02)], .146), 'signback'); g.poly(zz([(0, y + .02), (-.18, y + .16), (-.20, y + .12), (0, y - .03)], .146), 'signback')
    return sign(O, ex)
def s_fish():
    """붕어빵"""
    O = [(-.50, .02), (-.44, -.12), (-.28, -.24), (-.06, -.28), (.14, -.22), (.27, -.10), (.44, -.26), (.51, -.22), (.45, 0), (.51, .22), (.44, .26), (.27, .10), (.14, .22), (-.06, .28), (-.28, .24), (-.44, .13)]
    def ex(g, zz):
        g.poly(zz([(-.20, -.18), (-.16, -.18), (-.11, 0), (-.16, .18), (-.20, .18), (-.15, 0)], .146), 'signback')
        for x, y in ((0, .07), (.10, -.06), (-.01, -.13), (.11, .09)): g.poly(zz([(x - .03, y + .05), (x - .045, y), (x - .03, y - .05), (x + .01, y - .05), (x - .008, y), (x + .01, y + .05)], .146), 'signback')
    return sign(O, ex, ((-.33, .06, .04),))


# ---------- 계단과 옥상 ----------
def plate_():
    """비상계단의 얇은 철판"""
    g = Geo(); cbox(g, (0, 0, 0), (.72, .3, 1.4), .05, 'tint'); up(g, 0, 'tint_light', 'tint'); return g, (.72, .3, 1.4)
def tread():
    g = Geo(); cbox(g, (0, 0, 0), (.72, .16, 1.4), .045, 'tint_light', 'y'); return g, (.72, .16, 1.4)
def tank():
    """물탱크: 나무 통에 고깔 지붕"""
    g = Geo()
    for sx in (-.42, .42):
        for sz in (-.36, .36): cbox(g, (sx, -.48, sz), (.12, .24, .12), 0, 'iron', 'yY')
    lathe(g, [(.60, -.40), (.68, -.36), (.70, .16), (.66, .20)], 14, 'barrel', False, sx=1.08); g.poly([(.6 * 1.08 * math.sin(2 * PI * i / 14), -.40, .6 * math.cos(2 * PI * i / 14)) for i in range(14)][::-1], 'barrel_dark')
    for y in (-.26, .02): lathe(g, [(.69, y), (.715, y + .015), (.715, y + .075), (.69, y + .09)], 14, 'barrel_dark', False, sx=1.08)
    lathe(g, [(.70, .17), (.77, .16), (.77, .21), (.12, .55), (.06, .60)], 14, 'roofcone', sx=1.08); return g, (1.7, 1.2, 1.5)
def room():
    """계단실: 불 켜진 문"""
    g = Geo(); cbox(g, (0, -.08, 0), (1.5, 1.04, 1.32), .1, 'tint', 'yY'); cbox(g, (0, .52, 0), (1.7, .16, 1.5), .05, 'tint_light')
    cbox(g, (0, -.13, .67), (.74, .94, .08), .025, 'frame', 'yz'); cbox(g, (0, -.15, .70), (.56, .86, .06), .015, 'tint_dark', 'yz'); quad(g, -.16, -.02, .16, .20, .735, 'glow_warm'); cbox(g, (.18, -.20, .745), (.07, .07, .05), .02, 'brass', 'z')
    cbox(g, (0, .40, .74), (.24, .07, .16), .025, 'iron', 'z'); quad(g, -.09, .335, .09, .36, .80, 'glow_warm'); return g, (1.7, 1.2, 1.5)
def vent():
    g = Geo(); cbox(g, (0, .06, 0), (1.62, 1.08, 1.36), .09, 'acbox')
    for x in (-.38, .38): disc(g, (x, .08, .67), .27, 'ink', 12, .07, 'acdark', .05); cbox(g, (x, .08, .69), (.12, .12, .05), .03, 'acbox', 'z')
    for x in (-.6, .6): cbox(g, (x, -.54, 0), (.16, .12, 1.3), 0, 'acdark', 'Yy')
    return g, (1.7, 1.2, 1.5)
def mast():
    """높은 건물의 안테나와 빨간 경고등"""
    g = Geo(); lathe(g, [(.14, 0), (.14, .06), (.045, .14), (.035, 1.36)], 6, 'iron_light', False)
    for y, r in ((.62, .30), (.92, .22)): cbox(g, (0, y, 0), (r * 2, .04, .04), 0, 'iron_light')
    lathe(g, [(.05, 1.34), (.13, 1.40), (.16, 1.50), (.12, 1.61), (.03, 1.66)], 8, 'glow_red'); return g, (1, 1, 1)


# ---------- 거리 ----------
def lamp():
    """가로등. 등은 -x 쪽 0.95 m, 높이 4.3 m"""
    g = Geo(); lathe(g, [(.24, 0), (.24, .10), (.17, .17), (.13, .42), (.085, .52), (.07, 2.0), (.105, 2.03), (.105, 2.12), (.07, 2.15), (.06, 3.95)], 8, 'iron', False)
    tube(g, [(0, 3.9, 0), (0, 4.25, 0), (-.10, 4.50, 0), (-.32, 4.66, 0), (-.62, 4.68, 0), (-.86, 4.58, 0), (-.95, 4.42, 0)], .055, 6, 'iron')
    lathe(g, [(.33, 4.17), (.34, 4.21), (.25, 4.36), (.10, 4.46), (.05, 4.52)], 12, 'iron_light', True, off=(-.95, 0)); lathe(g, [(.03, 4.00), (.13, 4.03), (.21, 4.12), (.24, 4.20)], 10, 'glow_warm', False, off=(-.95, 0)); return g, (1, 1, 1)
def fountain():
    g = Geo(); n = 20
    lathe(g, [(1.66, 0), (1.66, .10), (1.56, .16), (1.48, .20), (1.46, .48), (1.55, .54), (1.58, .62), (1.52, .70), (1.34, .71), (1.24, .66), (1.22, .54)], n, 'paving', False)
    c = lambda r, y, k=n: [(r * math.sin(2 * PI * i / k), y, r * math.cos(2 * PI * i / k)) for i in range(k)]; g.strip(c(1.23, .57), c(.80, .57), 'glow_water'); g.strip(c(.80, .57), c(.62, .57), 'glow_foam'); g.poly(c(.62, .57), 'glow_water')
    lathe(g, [(.46, .50), (.36, .62), (.22, .80), (.19, 1.12), (.26, 1.32), (.56, 1.48), (.66, 1.60), (.64, 1.68), (.56, 1.68), (.50, 1.62)], 14, 'paving', False); g.poly(c(.53, 1.635, 14), 'glow_water')
    lathe(g, [(.12, 1.60), (.14, 1.72), (.20, 1.76), (.18, 1.86), (.08, 1.90)], 10, 'paving')
    for i in range(7): a = 2 * PI * i / 7; tube(g, [(r * math.sin(a), y, r * math.cos(a)) for r, y in ((.60, 1.64), (.74, 1.66), (.86, 1.50), (.94, 1.14), (.98, .58))], .032, 5, 'glow_foam')
    return g, (1, 1, 1)
def car():
    """둥근 장난감 자동차. 부딪히는 상자: 차체 1.8 x 1.05 x 4, 지붕 1.4 x 1.6 x 2 (z -0.9 ~ 1.1)"""
    g = Geo(); S = [(-2.0, .60, .44, .84, .15), (-1.90, .79, .33, .98, .2), (-1.58, .89, .28, 1.04, .2), (-.6, .90, .27, 1.05, .2), (.7, .90, .27, 1.05, .2), (1.50, .89, .28, 1.02, .2), (1.88, .79, .33, .93, .2), (2.0, .60, .44, .78, .15)]; R = [zring(hw, y0, y1, r, z) for z, hw, y0, y1, r in S]; n = len(R[0])
    for A, B in zip(R, R[1:]): g.strip(A, B, 'tint')
    g.poly(R[-1], 'tint'); g.poly(R[0][::-1], 'tint'); k = 2; corner = lambda m: lambda i: 'tint' if i % (k + 1) < k else m
    stack(g, [hring(.78, -1.22, 1.24, .30, 1.0), hring(.76, -1.18, 1.18, .30, 1.09), hring(.66, -.96, .78, .26, 1.47), hring(.63, -.90, .70, .25, 1.55), hring(.50, -.76, .56, .20, 1.62)], ['tint', corner('glasscar'), 'tint', 'tint'], 'tint')
    for s in (-1, 1):                                                        # 옆 유리 가운데 기둥, 앞바퀴와 뒷바퀴 집
        P = [(s * .772, 1.09, -.10), (s * .772, 1.09, .06), (s * .672, 1.47, .04), (s * .672, 1.47, -.08)]; g.poly(P[::-1] if s > 0 else P, 'tint')
        for z in (-1.22, 1.22):
            A = [(s * .906, .36 + .45 * math.sin(a), z + .45 * math.cos(a)) for a in (math.radians(-11 + 202 * i / 10) for i in range(11))]; g.poly(A[::-1] if s > 0 else A, 'ink'); wheel(g, s * .935, z, .36, .26)
    for x in (-.52, .52): disc(g, (x, .70, 1.965), .135, 'glow_head', 10, .05, 'bumper', .05)
    cbox(g, (0, .43, 1.97), (1.30, .17, .16), .05, 'bumper'); quad(g, -.24, .60, .24, .72, 2.006, 'ink'); i = len(g.v)
    for x in (-.50, .50): cbox(g, (x, .74, 1.965), (.30, .15, .10), .045, 'glow_tail', 'z')
    cbox(g, (0, .43, 1.97), (1.30, .17, .16), .05, 'bumper'); quad(g, -.20, .60, .20, .74, 2.006, 'frame'); flip(g, i)
    g.poly([(x, .045, z) for x, _, z in hring(.80, -1.84, 1.84, .4, 0)], 'ink'); return g, (1, 1, 1)
def bus():
    """부딪히는 상자: 2.4 x 2.9 x 7.6"""
    g = Geo(); L = 3.8; r = .42; q = lambda hx, l, r, y: hring(hx, -l, l, r, y, 3)
    stack(g, [q(1.10, L - .1, .36, .36), q(1.20, L, r, .46), q(1.20, L, r, .92), q(1.205, L + .005, r, .92), q(1.205, L + .005, r, 1.18), q(1.20, L, r, 1.18), q(1.20, L, r, 2.52), q(1.13, L - .07, .4, 2.72), q(.96, L - .24, .32, 2.84), q(.80, L - .4, .28, 2.87)], ['tint', 'tint', 'frame', 'frame', 'frame', 'tint', 'tint', 'tint', 'tint'], 'tint_light')
    side = lambda s, P, m, dz=0: g.poly([(s * (1.206 + dz), y, -x * s) for x, y, _ in P], m)
    for s in (-1, 1):
        for i in range(6): z = -2.55 + i * 1.02; side(s, [(x + z, y, 0) for x, y, _ in rrect(.92, .86, .12, 1, 0, 1.96)], 'glow_warm')
        for z in (-2.35, 2.35): A = [(s * 1.212, .44 + .56 * math.sin(a), z + .56 * math.cos(a)) for a in (math.radians(-8 + 196 * i / 10) for i in range(11))]; g.poly(A[::-1] if s > 0 else A, 'ink'); wheel(g, s * 1.225, z, .45, .3)
    g.poly(rrect(1.62, .98, .16, 2, L + .006, 1.92), 'glasscar'); g.poly([(-.62, 1.52, L + .012), (-.30, 1.52, L + .012), (.02, 2.32, L + .012), (-.30, 2.32, L + .012)], 'shinecar'); cbox(g, (0, 2.60, L - .03), (1.0, .18, .10), .04, 'glow_warm', 'z')
    for x in (-.74, .74): disc(g, (x, .72, L), .14, 'glow_head', 10, .05, 'bumper', .05)
    cbox(g, (0, .46, L), (1.9, .18, .16), .05, 'bumper'); i = len(g.v); g.poly(rrect(1.5, .7, .14, 1, L + .006, 2.0), 'glow_warm')
    for x in (-.78, .78): cbox(g, (x, .74, L), (.26, .20, .08), .04, 'glow_tail', 'z')
    cbox(g, (0, .46, L), (1.9, .18, .16), .05, 'bumper'); flip(g, i); cbox(g, (0, 2.88, -1.2), (1.1, .07, 1.5), .03, 'tint_light', 'y'); g.poly([(x, .05, z) for x, _, z in hring(1.12, -3.7, 3.7, .4, 0)], 'ink'); return g, (1, 1, 1)


# ---------- 옥상 다리, 공사장, 크레인 ----------
def deck():
    """옥상 다리 한 칸(길이 1 m): 널빤지 두 장과 옆 받침. x 방향으로 이어 놓는다"""
    g = Geo()
    for x in (-.25, .25): cbox(g, (x, .02, 0), (.47, .13, 1.5), .03, 'tint'); up(g, len(g.f) - 26, 'tint_light', 'tint')
    for z in (-.74, .74): cbox(g, (0, -.02, z), (1.0, .17, .13), .035, 'tint_dark', 'xX')
    return g, (1, .2, 1.6)
def post():
    """다리 난간 기둥"""
    g = Geo(); lathe(g, [(.075, -.10), (.07, .05), (.045, .09), (.045, .88), (.07, .92), (.05, .97)], 6, 'tint'); return g, (1, 1, 1)
def bar():
    """다리 난간 손잡이(길이 1 m, x 방향). 게임이 기둥과 기둥 사이에 맞춰 늘리고 기울인다"""
    g = Geo(); tube(g, [(-.5, 0, 0), (.5, 0, 0)], .05, 6, 'tint_light'); return g, (1, 1, 1)
def bars(g, a, b, w, m, h=None):
    """a 에서 b 로 가는 네모난 뼈대(끝은 막지 않는다)"""
    a, b = Vector(a), Vector(b); t = (b - a).normalized(); u = (Vector((0, 1, 0)) if abs(t.y) < .9 else Vector((1, 0, 0))).cross(t).normalized(); v = t.cross(u); R = [(u * i * w / 2 + v * j * (h or w) / 2) for i, j in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
    g.strip([tuple(a + r) for r in R], [tuple(b + r) for r in R], m)
CH = 26.0
def crane_mast():
    g = Geo(); cbox(g, (0, .25, 0), (2.6, .5, 2.6), .10, 'paving', 'y'); top = CH - .5; q = [(.7, .7), (-.7, .7), (-.7, -.7), (.7, -.7)]
    for x, z in q: cbox(g, (x, (top + .4) / 2, z), (.22, top - .4, .22), .05, 'crane', 'yY')
    n = 10; L = [.9 + (top - 1.2) * i / n for i in range(n + 1)]
    for i, y in enumerate(L):
        for k in range(4):
            (x0, z0), (x1, z1) = q[k], q[(k + 1) % 4]; bars(g, (x0, y, z0), (x1, y, z1), .10, 'crane')
            if i < n: a, b = ((x0, y, z0), (x1, L[i + 1], z1)) if (i + k) % 2 else ((x1, y, z1), (x0, L[i + 1], z0)); bars(g, a, b, .085, 'crane_dark')
    return g, (1, 1, 1)
def crane_top():
    """도는 윗부분. 가운데가 회전축, 긴 팔은 +x"""
    g = Geo(); lathe(g, [(.95, -.18), (1.12, -.10), (1.12, .30), (.95, .38)], 14, 'iron_light'); cbox(g, (0, 1.0, 0), (1.3, 1.3, 1.3), .12, 'crane')
    def truss(x0, x1, n, y0, y1, w):
        s = 1 if x1 > x0 else -1; X = [x0 + (x1 - x0) * i / n for i in range(n + 1)]
        for z in (-w, w): bars(g, (x0, y0, z), (x1, y0, z), .15, 'crane')
        bars(g, (x0, y1, 0), (x1 - s * abs(X[1] - X[0]) * .5, y1, 0), .15, 'crane')
        for i in range(n):
            m = ((X[i] + X[i + 1]) / 2, y1, 0)
            for z in (-w, w): bars(g, (X[i], y0, z), m, .07, 'crane_dark'); bars(g, m, (X[i + 1], y0, z), .07, 'crane_dark')
            bars(g, (X[i], y0, -w), (X[i], y0, w), .08, 'crane_dark')
        bars(g, (x1, y0, -w), (x1, y0, w), .15, 'crane')
    truss(.5, 24.5, 12, 1.0, 2.2, .36); truss(-.5, -8.0, 4, 1.0, 1.9, .36)
    for a, b in (((0, 1.4, .5), (0, 5.2, 0)), ((0, 1.4, -.5), (0, 5.2, 0)), ((.5, 1.4, 0), (0, 5.2, 0))): bars(g, a, b, .16, 'crane')
    bars(g, (0, 5.1, 0), (12.5, 2.2, 0), .07, 'iron_light'); bars(g, (0, 5.1, 0), (22.5, 2.2, 0), .06, 'iron_light'); bars(g, (0, 5.1, 0), (-6.6, 1.9, 0), .07, 'iron_light')
    cbox(g, (-6.6, .35, 0), (2.4, 1.6, 1.6), .16, 'acbox')
    for x in (-7.2, -6.6, -6.0): cbox(g, (x, .35, 0), (.10, 1.66, 1.66), .02, 'acdark')
    c = (.55, .95, 1.25); cbox(g, c, (1.6, 1.6, 1.4), .18, 'crane'); cbox(g, (c[0], c[1] + .84, c[2]), (1.7, .12, 1.5), .05, 'crane_dark')
    quad(g, c[0] - .58, .75, c[0] + .58, 1.55, c[2] + .706, 'glow_cab'); g.poly([(c[0] + .806, .75, c[2] + .48), (c[0] + .806, .75, c[2] - .48), (c[0] + .806, 1.55, c[2] - .48), (c[0] + .806, 1.55, c[2] + .48)], 'glow_cab')
    for i in range(9):                                                       # 팔을 따라 달린 전구
        x = 1.6 + i * 2.8; ball(g, (x, .84, 0), .13, .13, .13, 'glow_warm', 6, 4)
    return g, (1, 1, 1)
def crane_load():
    """매달린 철골 묶음 (2.4 x 1.3 x 2.2)"""
    g = Geo()
    for i in range(3):
        w = 2.2; n = 3
        for k in range(n):
            z = -w / 2 + w * (k + .5) / n; y = -.5 + i * .44; m = 'steel' if (i + k) % 2 else 'steel_dark'; cbox(g, (0, y + .15, z), (2.4, .11, w / n - .05), .03, m); cbox(g, (0, y - .15, z), (2.4, .11, w / n - .05), .03, m); cbox(g, (0, y, z), (2.36, .22, .14), 0, m, 'yY')
    for x in (-.8, .8): cbox(g, (x, -.06, 0), (.10, 1.34, 2.24), .02, 'crane_dark'); bars(g, (x, .62, .9), (0, 1.15, 0), .05, 'iron_light'); bars(g, (x, .62, -.9), (0, 1.15, 0), .05, 'iron_light')
    cbox(g, (0, 1.12, 0), (.5, .36, .4), .10, 'crane'); return g, (1, 1, 1)
def lumber():
    """쌓아 둔 나무 (2.4 x 1.2 x 1.6)"""
    g = Geo()
    for i in range(3):
        w = 1.56; n = 4
        for k in range(n): cbox(g, (0 if (i + k) % 2 else .04, .20 + i * .40, -w / 2 + w * (k + .5) / n), (2.32, .36, w / n - .03), .05, 'log' if (i + k) % 2 else 'log_light', 'y')
    for x in (-.75, .75): cbox(g, (x, .60, 0), (.09, 1.22, 1.62), .02, 'iron', 'yzZ')
    return g, (1, 1, 1)
def crate_():
    """나무 상자 (1.6 x 1.4 x 2)"""
    g = Geo(); cbox(g, (0, .70, 0), (1.5, 1.34, 1.9), .03, 'log', 'y')
    for x in (-.73, .73):
        for z in (-.93, .93): cbox(g, (x, .70, z), (.16, 1.40, .16), .03, 'log_light', 'y')
    for y in (.12, 1.32):
        for x in (-.76, .76): cbox(g, (x, y, 0), (.09, .16, 1.74), .02, 'log_light', 'zZ')
        for z in (-.96, .96): cbox(g, (0, y, z), (1.34, .16, .09), .02, 'log_light', 'xX')
    for s in (-1, 1): bars(g, (s * .765, .2, -.82 * s), (s * .765, 1.24, .82 * s), .14, 'log_light', .06); bars(g, (-.62 * s, .2, s * .965), (.62 * s, 1.24, s * .965), .06, 'log_light', .14)
    return g, (1, 1, 1)
def bulbs():
    """광장 가로등 사이의 전구 줄. x 방향으로 13.8 m, 가운데가 0.8 m 처진다"""
    g = Geo(); L = 13.8; f = lambda x: 4.02 - .8 * (1 - (2 * x / L - 1) ** 2); P = [(L * i / 14, f(L * i / 14), 0) for i in range(15)]
    for a, b in zip(P, P[1:]): bars(g, a, b, .03, 'iron')
    for i in range(15): x = L * (i + .5) / 15; ball(g, (x, f(x) - .13, 0), .10, .13, .10, ('glow_warm', 'glow_pink', 'glow_mint', 'glow_sky')[i % 4], 6, 4)
    return g, (1, 1, 1)


# ---------- 멀리 보이는 빌딩과 달 ----------
def tower(crown):
    """창문은 게임의 셰이더가 그린다. 크기 1 로 맞춰 두고 늘려 쓴다"""
    g = Geo(); r = .14; H0, H1 = -.5, .5; R = lambda k, y: hring(.5 * k, -.5 * k, .5 * k, r * k, y)
    if crown == 0: stack(g, [R(1, H0), R(1, H1 - .012), R(.95, H1 - .012), R(.95, H1 - .03)], ['tint'] * 3, 'tint')
    else: stack(g, [R(1, H0), R(1, .30), R(.80, .33), R(.80, .43), R(.56, .455), R(.56, H1)], ['tint'] * 5, 'tint')
    return g, (1, 1, 1)
def tower0(): return tower(0)
def tower1(): return tower(1)
def moon():
    g = Geo(); ball(g, (0, 0, 0), 8, 8, 8, 'glow_moon', 24, 14)
    for a, b, r in ((.35, .25, 1.7), (-.38, .05, 1.2), (.05, -.42, 1.45), (-.12, .48, .9), (.50, -.20, .8)):
        n = Vector((a, b, math.sqrt(1 - a * a - b * b))); u = Vector((0, 1, 0)).cross(n).normalized(); v = n.cross(u); g.poly([tuple(n * 8.03 + (u * math.cos(2 * PI * i / 14) + v * math.sin(2 * PI * i / 14)) * r) for i in range(14)], 'glow_moon2')
    return g, (1, 1, 1)


# ---------- 거대 괴수 ---------- +z 가 앞. 치는 팔은 +x 쪽(어깨 8.2, 26, 1)이고, 팔과 주먹은 게임이 움직인다
def limb(g, path, radii, n, m, sz=1.):
    """굵기가 바뀌는 둥근 팔다리. 양 끝을 둥글게 막는다"""
    P = [Vector(p) for p in path]; a, b = (P[0] - P[1]).normalized(), (P[-1] - P[-2]).normalized(); r0, r1 = radii[0], radii[-1]
    P = [P[0] + a * r0 * .8, P[0] + a * r0 * .5] + P + [P[-1] + b * r1 * .5, P[-1] + b * r1 * .8]; Rr = [r0 * .35, r0 * .8] + list(radii) + [r1 * .8, r1 * .35]; V = []; ref = None
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); u = (ref if ref else (Vector((0, 0, 1)) if abs(t.z) < .8 else Vector((0, 1, 0)))); u = (u - t * u.dot(t)).normalized(); ref = u; w = t.cross(u); V += [tuple(p + (u * math.cos(2 * PI * k / n) * sz + w * math.sin(2 * PI * k / n)) * Rr[i]) for k in range(n)]
    e = (len(P) - 1) * n; mm = m if callable(m) else (lambda j: m); F = [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(len(P) - 1) for i in range(n)]
    g.add(V, F + [[e + i for i in range(n)], list(range(n))[::-1]], [mm(j) for j in range(len(P) - 1) for i in range(n)] + [mm(len(P) - 2), mm(0)])
def spike(g, base, tip, r, m, n=7, bend=(0, 0, 0)):
    """뿔, 발톱, 이빨"""
    b, t, c = Vector(base), Vector(tip), Vector(bend); limb(g, [b, b.lerp(t, .5) + c, b.lerp(t, .9) + c * .4, t], [r, r * .72, r * .28, r * .10], n, m)
def kaiju():
    g = Geo(); band = lambda j: 'kbelly' if j % 2 else 'kbelly2'
    lathe(g, [(2.6, 6.4), (5.4, 7.6), (6.9, 10), (7.4, 13), (7.2, 16.5), (6.5, 20.5), (5.7, 24.5), (5.0, 28), (4.5, 31), (3.6, 33)], 20, 'kskin', sx=1.0, sz=.90)
    ball(g, (0, 17.2, 1.75), 5.3, 9.0, 5.75, band, 20, 11)
    for s in (-1, 1):
        lathe(g, [(2.9, .7), (3.15, 2.2), (2.9, 5), (3.2, 8.5), (3.4, 11), (2.6, 13.6)], 14, 'kskin', off=(s * 3.8, .1), sz=1.05); ball(g, (s * 3.8, 1.15, 1.9), 3.25, 1.75, 4.5, 'kdark', 14, 7)
        for i in (-1, 0, 1): spike(g, (s * 3.8 + i * 1.75, .85, 5.2 - abs(i) * .35), (s * 3.8 + i * 1.95, .55, 7.5 - abs(i) * .4), .72, 'ktooth')
    ball(g, (0, 34.2, 2.3), 4.75, 3.95, 5.1, 'kskin', 20, 11); ball(g, (0, 32.75, 6.6), 3.75, 1.85, 4.3, 'kskin', 18, 9)
    for s in (-1, 1):
        ball(g, (s * 2.35, 35.7, 5.75), 1.45, 1.45, 1.25, 'glow_eye', 14, 8); ball(g, (s * 2.20, 35.55, 6.75), .42, .95, .32, 'ink', 8, 6)
        limb(g, [(s * .85, 36.35, 7.0), (s * 2.3, 37.0, 6.75), (s * 3.9, 37.5, 5.2)], [.42, .55, .42], 8, 'kdark'); ball(g, (s * 1.0, 34.25, 10.0), .34, .26, .34, 'ink', 8, 5)
        spike(g, (s * 2.9, 37.0, 1.2), (s * 5.1, 42.4, -.6), 1.05, 'ktooth', 9, (s * 1.0, -.5, .3))
        for i, z in enumerate((9.9, 8.6, 7.2)): spike(g, (s * (1.0 + i * .95), 31.6, z), (s * (1.0 + i * .95), 30.1 + (.35 if i else 0), z + .1), .46, 'ktooth', 6)
        ball(g, (s * 6.7, 26, .9), 2.5, 2.6, 2.5, 'kskin', 14, 8)
    limb(g, [(-7.0, 25.6, 1), (-9.3, 21.4, 2.0), (-9.7, 17.2, 3.5)], [2.1, 1.85, 1.6], 12, 'kskin'); ball(g, (-9.8, 14.9, 4.1), 2.25, 2.1, 2.35, 'kdark', 14, 8)
    for i in (-1, 0, 1): spike(g, (-9.8 + i * 1.2, 13.7, 5.4), (-9.8 + i * 1.3, 12.1, 6.7), .5, 'ktooth', 6)
    limb(g, [(0, 9.2, -4.5), (0, 5.6, -9), (1.4, 3.2, -13.4), (4.2, 2.1, -17), (7.2, 1.9, -19)], [4.2, 3.2, 2.2, 1.4, .8], 14, 'kskin')
    for i in range(8):                                                       # 등의 빛나는 가시
        y = 10.6 + i * 3.65; k = 1 - abs(i - 3.2) * .13; z = -.90 * (7.2 if y < 17 else lerp(7.0, 4.4, (y - 17) / 15)) + .7 + (.0 if i < 6 else (i - 5) * .7); q = len(g.v); O = [(-.5, -1.9 * k), (.6 * k, -1.7 * k), (2.0 * k, -.4 * k), (3.3 * k, 1.5 * k), (3.2 * k, 1.9 * k), (2.7 * k, 1.9 * k), (1.0 * k, 1.55 * k), (-.5, 1.5 * k)]
        plate(g, O, .34, 'glow_spine')
        for j in range(q, len(g.v)): a, b, c = g.v[j]; g.v[j] = (c * (1 if a < 2.6 * k else .35), y + b, z - a)
    return g, (1, 1, 1)
def kaiju_jaw():
    """아래턱. 턱 관절이 (0, 31.2, 3)"""
    g = Geo(); ball(g, (0, -.55, 3.6), 3.45, 1.30, 4.35, 'kdark', 18, 9); q = len(g.f); g.poly([(x, .30, z) for x, _, z in hring(2.9, .3, 7.0, 1.9, 0, 4)], 'mouth')
    ball(g, (0, .30, 4.0), 1.5, .45, 2.5, 'tongue', 12, 5)
    for s in (-1, 1):
        for i, z in enumerate((7.0, 5.9, 4.6)): spike(g, (s * (.75 + i * .9), .05, z), (s * (.80 + i * .95), 1.35 - i * .15, z + .05), .40, 'ktooth', 6)
    return g, (1, 1, 1)
def kaiju_arm():
    """z 방향으로 길이 1, 굵기 1. 게임이 어깨에서 주먹까지 늘린다"""
    g = Geo(); R = [(-.5, .56), (-.38, .60), (-.12, .53), (.12, .47), (.36, .46), (.5, .52)]; n = 14; c = lambda z, r: [(r * math.cos(2 * PI * i / n), r * math.sin(2 * PI * i / n), z) for i in range(n)]
    for (a, ra), (b, rb) in zip(R, R[1:]): g.strip(c(a, ra), c(b, rb), 'kskin')
    return g, (1, 1, 1)
def kaiju_fist():
    """주먹 (5.8 x 5 x 5.8). 아래쪽으로 내리친다"""
    g = Geo(); ball(g, (0, .35, -.25), 2.95, 2.35, 2.65, 'kdark', 18, 9)
    for i in range(4): x = -2.05 + i * 1.37; ball(g, (x, -1.05, .85), .80, 1.35, 1.95, 'kskin', 12, 7); ball(g, (x, -2.0, .15), .72, .62, 1.55, 'kbelly', 10, 6)
    limb(g, [(-2.6, .2, .4), (-3.0, -.7, 1.7), (-1.9, -1.3, 2.75)], [.95, .85, .7], 10, 'kskin'); return g, (1, 1, 1)


# ---------- 블렌더 물체로 ----------
for fn in (wall, base, rim, win1, win2, shop, shop_a, shop_b, awning, s_heart, s_cup, s_star, s_leaf, s_fish, plate_, tread, tank, room, vent, mast, lamp, fountain, car, bus,
           deck, post, bar, crane_mast, crane_top, crane_load, lumber, crate_, bulbs, tower0, tower1, moon, kaiju, kaiju_jaw, kaiju_arm, kaiju_fist): g, s = fn(); make(fn.__name__.rstrip('_'), g, s)
export()
