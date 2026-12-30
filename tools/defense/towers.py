# -*- coding: utf-8 -*-
"""포탑 7종: 받침(<종류>_base<단계>), 머리(<종류>_head<단계>[b]), 쏠 때 뒤로 밀리는 부분(<종류>_bar<단계>[b])

머리는 y = 0 이 받침의 윗판이고 +z 를 본다. 받침 높이는 DECK[단계] (blend.js 의 DECK 과 같아야 한다).
"""
from parts import *
DECK = [0, .62, .86, 1.10, 1.34, 1.60]
trimc = lambda lv, m='tint': 'gold' if lv >= 5 else m

def skirt(g, r):
    """받침 둘레에 쌓인 눈·풀·모래"""
    rr = random.Random(int(r * 100)); n = 18; q = [r + rr.uniform(-.05, .07) for _ in range(n)]
    A, B, C = ([(k * math.sin(TAU * i / n), y, k * math.cos(TAU * i / n)) for i in range(n) for k in [q[i] + d]] for d, y in ((.10, -.03), (.02, .09), (-.16, .15)))
    g.strip(A, B, 'skirt2'); g.strip(B, C, 'skirt')
def base_pulse(lv):
    g = Geo(); H_ = DECK[lv]; skirt(g, .93); cbox(g, (0, .16, 0), (1.62, .36, 1.62), .12, 'navy', 'y')
    cbox(g, (0, (H_ + .2) / 2, 0), (1.16, H_ - .2, 1.16), .10, 'hull', 'y')
    def side(k, a):
        def f():
            cbox(g, (0, (H_ + .2) / 2 - .02, .60), (.46, H_ - .34, .10), .03, 'tint')
            if lv >= 2: cbox(g, (0, .42, .665), (.26, .10, .05), .015, 'glow_tint')
            if lv >= 3: cbox(g, (.60, (H_ + .1) / 2, .60), (.34, H_ - .02, .34), .07, 'steel', 'y'); cbox(g, (.60, H_ + .02, .60), (.40, .12, .40), .04, trimc(lv))
        part(g, f, ry(a))
    around(4, side)
    cbox(g, (0, H_ - .04, 0), (1.44, .16, 1.44), .06, 'navy'); prof(g, [(.62, H_ + .04), (.62, H_ + .10), (.50, H_ + .10)], 16, ['gold' if lv >= 4 else 'steel', 'steel']); return g
def base_arc(lv):
    g = Geo(); H_ = DECK[lv]; skirt(g, .92); prof(g, [(.86, -.02), (.86, .24), (.74, .34), (.50, .38), (.42, H_ - .12), (.66, H_), (.66, H_ + .08), (.58, H_ + .10)], 20, ['navy', 'navy', 'hull2', 'hull', 'hull', 'navy', 'navy'])
    for i in range(lv): torus(g, .56, .075, 'tint', 20, 7, .46 + i * (H_ - .58) / max(1, lv - 1) if lv > 1 else .48)
    n = 3 if lv < 3 else 4
    around(n, lambda k, a: part(g, lambda: (bars(g, (0, .20, .80), (0, H_ * .62, .46), .16, 'steel', .12), ball(g, (0, .28, .80), .12, .12, .12, 'gold' if lv == 5 else 'glow_tint', 8, 5)), ry(a)), .4)
    return g
def base_rail(lv):
    g = Geo(); H_ = DECK[lv]; skirt(g, .95); prof(g, [(.92, -.02), (.92, .22), (.80, .32), (.70, .34), (.62, H_ - .16), (.80, H_ - .10), (.80, H_ + .04), (.72, H_ + .09)], 6, ['navy', 'navy', 'hull2', 'hull', 'steel', 'tint', 'navy'], PI / 6)
    n = 3 if lv < 3 else 6
    def leg(k, a): part(g, lambda: (cbox(g, (0, .20, .86), (.34, .40, .28), .07, 'steel', 'y'), cbox(g, (0, .42, .84), (.22, .08, .18), .03, trimc(lv)), bars(g, (0, .36, .78), (0, H_ * .8, .60), .16, 'hull2', .12)), ry(a))
    around(n, leg)
    prof(g, [(.56, H_ + .06), (.56, H_ + .13), (.46, H_ + .13)], 18, ['gold' if lv >= 4 else 'steel', 'steel']); return g
def base_ice(lv):
    g = Geo(); H_ = DECK[lv]; rr = random.Random(5); skirt(g, .93); n = 9; R = []
    for r, y in ((.90, -.04), (.84, H_ * .32), (.66, H_ * .62), (.70, H_ - .08), (.60, H_ + .04)): R.append([((r + rr.uniform(-.06, .06)) * math.sin(TAU * i / n), y + (rr.uniform(-.04, .04) if 0 < y < H_ - .1 else 0), (r + rr.uniform(-.06, .06)) * math.cos(TAU * i / n)) for i in range(n)])
    stack(g, R, [lambda i: ('rock', 'rock2', 'rock')[i % 3], lambda i: ('rock2', 'rock', 'rock')[i % 3], 'rock2', 'snow'], 'snow')
    for k in range(2 + lv):
        a = k * 2.4 + .5; s = .7 + .13 * (k % 3) + lv * .05; crystal(g, (.68 * math.sin(a), .02, .68 * math.cos(a)), .13 * s, .62 * s, (.28 * math.sin(a), .28 * math.cos(a)), 6, 'lit_tint', **GREY)
    torus(g, .54, .06, 'gold' if lv >= 4 else 'steel', 18, 6, H_ + .07); return g
def base_aa(lv):
    """대공탑: 둥근 포대"""
    g = Geo(); H_ = DECK[lv]; skirt(g, .94); prof(g, [(.90, -.02), (.90, .20), (.80, .30), (.62, .34), (.58, H_ - .14), (.78, H_ - .06), (.78, H_ + .05), (.70, H_ + .09)], 12, ['navy', 'navy', 'hull2', 'hull', 'hull', 'navy', 'navy'], PI / 12)
    def foot(k, a): part(g, lambda: (cbox(g, (0, .16, .88), (.44, .30, .24), .06, 'steel', 'y'), cbox(g, (0, .33, .86), (.30, .06, .16), .02, 'tint'), cbox(g, (0, (H_ + .3) / 2, .57), (.30, H_ - .46, .12), .04, 'tint')), ry(a))
    around(4, foot, PI / 4)
    if lv >= 2: around(4, lambda k, a: part(g, lambda: (cbox(g, (0, .48, .72), (.36, .30, .22), .05, 'steel'), cbox(g, (0, .48, .84), (.22, .12, .04), .01, 'glow_tint')), ry(a)))
    if lv >= 3: torus(g, .80, .05, 'gold', 24, 6, H_ + .02)
    prof(g, [(.54, H_ + .06), (.54, H_ + .13), (.44, H_ + .13)], 18, ['steel', 'steel']); return g
def base_bolt(lv):
    """번개탑: 구리 코일을 감은 변압기"""
    g = Geo(); H_ = DECK[lv]; skirt(g, .93); cbox(g, (0, .14, 0), (1.56, .32, 1.56), .14, 'navy', 'y'); prof(g, [(.62, .28), (.56, .36), (.44, .40), (.40, H_ - .10), (.60, H_), (.60, H_ + .08), (.50, H_ + .12)], 16, ['steel', 'hull2', 'deep', 'deep', 'hull', 'hull'])
    m = 2 + lv
    for i in range(m): torus(g, .47, .062, 'copper', 20, 6, .46 + i * (H_ - .66) / (m - 1))
    def post(k, a):
        def f():
            prof_at(g, 0, .74, [(.15, .26), (.15, .52), (.19, .54), (.19, .62), (.12, .66)], ['hull', 'tint', 'tint', 'tint']); ball(g, (0, .74, .74), .10, .10, .10, 'glow_tint', 8, 5)
            if lv >= 2: limb(g, [(0, .66, .70), (0, H_ * .75, .60), (0, H_ + .02, .52)], [.05, .045, .04], 6, 'copper')
        part(g, f, ry(a))
    around(4, post, PI / 4)
    if lv >= 3: torus(g, .62, .045, 'gold', 22, 6, H_ + .04)
    return g
def prof_at(g, x, z, P, m, n=10): i0 = len(g.v); prof(g, P, n, m); xf(g, i0, lambda a, b, c: (a + x, b, c + z))
def base_sup(lv):
    """지원탑: 꽃잎처럼 벌어진 받침과 고리"""
    g = Geo(); H_ = DECK[lv]; skirt(g, .92); prof(g, [(.84, -.02), (.84, .20), (.70, .30), (.44, .36), (.36, H_ - .20), (.52, H_ - .04), (.62, H_ + .04), (.52, H_ + .10)], 18, ['navy', 'navy', 'hull2', 'hull', 'hull', 'hull', 'steel'])
    n = 4 + (lv >= 3) * 2
    def petal(k, a): part(g, lambda: (limb(g, [(0, .10, .84), (0, .46, .70), (0, H_ * .74, .46)], [.12, .10, .05], 7, lambda j: 'tint' if j > 1 else 'steel', 1.7), ball(g, (0, .16, .92), .07, .07, .07, 'glow_tint', 7, 4)), ry(a))
    around(n, petal)
    for i in range(lv): torus(g, .44 + .04 * i, .045, 'glow_tint' if i % 2 == 0 else 'gold', 20, 6, H_ * .55 + i * .16)
    return g

# ---------- 머리 ----------
def head_pulse(lv, b):
    g, q = Geo(), Geo(); w = .92 + .05 * lv; h = .52 + .03 * lv
    prof(g, [(.44, 0), (.44, .12)], 16, ['navy']); cbox(g, (0, .10 + h / 2, -.10), (w, h, 1.02), .15, 'tint'); cbox(g, (0, .16 + h * .5, .36), (w * .74, h * .74, .26), .07, 'navy')
    cbox(g, (0, .12 + h, -.22), (w * .56, .14, .56), .05, 'hull'); cbox(g, (0, .14 + h * .55, -.66), (w * .7, h * .62, .22), .06, 'steel')
    for k in range(3): cbox(g, ((k - 1) * .2, .14 + h * .55, -.78), (.10, h * .4, .05), .01, 'deep')
    cbox(g, (0, .23 + h, -.05), (.30, .09, .10), .025, 'glow_cyan')
    for s in (-1, 1):
        x = s * (w / 2 + .05); cbox(g, (x, .10 + h * .5, -.14), (.16, h * .66, .72), .05, 'hull')
        if lv >= 3: part(g, lambda: prof(g, [(.20, -.22), (.25, -.18), (.25, .18), (.20, .22)], 12, ['gold' if lv == 5 else 'hull2', 'steel', 'gold' if lv == 5 else 'hull2']), along(s * (w / 2 + .20), .12 + h * .5, -.22))
        if lv >= 4: cbox(g, (s * w * .34, .20 + h, -.48), (.20, .22, .34), .05, trimc(lv, 'tint_dark'))
    y = .14 + h * .5
    if b: barrel(q, 0, y, .40, 1.15 + .10 * lv, .15 + .014 * lv, 'hull2', trimc(lv), 14)
    else:
        n = [0, 1, 2, 3, 4, 4][lv]; xs = {1: [(0, 0)], 2: [(-.2, 0), (.2, 0)], 3: [(-.24, -.08), (0, .12), (.24, -.08)], 4: [(-.2, -.12), (.2, -.12), (-.2, .14), (.2, .14)]}[n]
        for x, dy in xs: barrel(q, x, y + dy, .42, .80 + .06 * lv, .115 if n == 1 else .09, 'steel', 'gold' if lv == 5 else 'deep')
    return g, q
def head_arc(lv, b):
    g = Geo(); r = .24 + .045 * lv; y = .52 + .05 * lv + r * .4
    prof(g, [(.40, 0), (.34, .14), (.16, .22), (.13, y - r * .7)], 14, ['navy', 'steel', 'hull2'])
    i0 = len(g.f); ball(g, (0, y, 0), r, r, r, 'lit_tint', 16, 10)
    for f in g.f[i0:]:                                                      # 구슬: 위가 밝고 아래가 짙다
        for i in f: k = clamp((g.v[i][1] - y) / r * .5 + .5); g.c[i] = [lerp(.34, .86, smooth(k))] * 3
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
    g, q = Geo(), Geo(); L = [0, .92, 1.16, 1.50, 1.62, 1.76][lv]; h = .50 + .04 * lv; w = .66 + .06 * lv; y = .16 + h * .5
    prof(g, [(.42, 0), (.42, .12)], 16, ['navy']); cbox(g, (0, y, -.20), (w, h, 1.06), .14, 'hull'); cbox(g, (0, y + h * .44, -.24), (w * .56, .22, .82), .07, 'tint'); cbox(g, (0, y, -.80), (w * .74, h * .8, .26), .08, 'navy')
    for k in range(1 + lv): cbox(g, (0, y + .02, -.62 + k * .18), (w + .18, h * .56, .07), .02, 'steel')      # 식힘판: 단계만큼 많아진다
    if lv >= 2:
        for s in (-1, 1): cbox(g, (s * (w / 2 + .05), y, .12), (.16, h * .72, .40), .05, 'tint_dark')
    if lv >= 3:
        for s in (-1, 1): part(g, lambda: cbox(g, (0, 0, 0), (.10, .46, .62), .03, trimc(lv)), tf((s * (w / 2 + .10), y + .20, -.46), rz=-s * .5))
    if lv >= 4: cbox(g, (0, y + h * .5 + .20, -.36), (.18, .22, .50), .05, 'gold' if lv == 5 else 'steel'); disc(g, (0, y + h * .5 + .21, -.10), .08, 'glow_cyan', 10)
    if b:
        n = 3 if lv < 5 else 4
        for k in range(n):
            a = TAU * k / n + (PI / 4 if lv == 5 else 0); X, Y = .26 * math.sin(a), .26 * math.cos(a); limb(q, [(X, y + Y, .30), (X * 1.05, y + Y * 1.05, .30 + L * .7), (X * .45, y + Y * .45, .42 + L)], [.10, .085, .035], 7, lambda j: 'gold' if lv == 5 and j > 2 else 'tint')
        part(q, lambda: prof(q, [(.11, 0), (.11, L * .82), (.02, L * .95)], 10, ['glow_tint', 'glow_core']), along(0, y, .28))
    elif lv == 1:                                                                                          # 1단계: 굵은 외줄 포신
        cbox(q, (0, y, .30 + L / 2), (.24, .26, L), .06, 'tint'); cbox(q, (0, y, .32 + L), (.32, .34, .16), .05, 'navy'); cbox(q, (0, y + .14, .30 + L * .46), (.08, .06, L * .7), .02, 'glow_tint'); cbox(q, (0, y, .52), (.34, .36, .12), .04, 'steel')
    else:
        for s in (-1, 1): cbox(q, (s * .20, y, .30 + L / 2), (.15, .30 + .015 * lv, L), .045, 'tint'); cbox(q, (s * .20, y, .34 + L), (.20, .38, .14), .04, 'gold' if lv == 5 else 'navy')
        cbox(q, (0, y, .28 + L * .46), (.14, .10, L * .90), .03, 'glow_tint')
        for k in range(lv): z = .46 + k * (L - .30) / max(1, lv - 1); cbox(q, (0, y - .01, z), (.56, .40 if lv >= 3 else .14, .10), .03, 'steel')
    return g, q
def head_ice(lv, b):
    g = Geo(); s = [0, .70, .84, 1.0, 1.10, 1.22][lv]
    prof(g, [(.42, 0), (.36, .10), (.22, .14)], 12, ['navy', 'steel']); crystal(g, (0, .10, 0), .30 * s, 1.34 * s, (0, 0), 6, 'lit_tint', **GREY)
    n = [0, 2, 4, 5, 6, 7][lv]
    for k in range(n): a = TAU * k / n + .3; crystal(g, (.24 * s * math.sin(a), .10, .24 * s * math.cos(a)), .13 * s, (.60 + .18 * (k % 2)) * s, (.44 * math.sin(a), .44 * math.cos(a)), 6, 'lit_tint', turn=k * .7, **GREY)
    if lv >= 2:                                                                                              # 떠서 도는 조각
        m = 2 + lv; R = .60 + .03 * lv; y = .56 * s + .1
        for k in range(m): a = TAU * k / m; shard(g, (R * math.sin(a), y, R * math.cos(a)), .06 + .008 * lv, .26 + .03 * lv)
    if lv >= 3:
        for k in range(3): a = TAU * k / 3 + .5; limb(g, [(.34 * math.sin(a), .04, .34 * math.cos(a)), (.50 * s * math.sin(a), .34, .50 * s * math.cos(a)), (.40 * s * math.sin(a), .72 * s, .40 * s * math.cos(a))], [.07, .06, .025], 6, 'gold' if lv == 5 else 'steel')
    if lv >= 4: torus(g, .60 + .03 * lv, .03, 'gold', 26, 5, .56 * s + .1)
    if b:
        R = .84 + .03 * lv; torus(g, R, .05, 'hull', 26, 6, .34)
        for k in range(6): a = TAU * k / 6; crystal(g, (R * math.sin(a), .20, R * math.cos(a)), .10, .52, (.18 * math.sin(a), .18 * math.cos(a)), 6, 'lit_tint', **GREY); bars(g, (.2 * math.sin(a), .12, .2 * math.cos(a)), (R * math.sin(a), .34, R * math.cos(a)), .06, 'steel')
    return g, None
def shard(g, c, r, h):
    """떠 있는 마름모 조각"""
    for k in range(4):
        a, b = TAU * k / 4, TAU * (k + 1) / 4; P = lambda q: (c[0] + r * math.sin(q), c[1], c[2] + r * math.cos(q)); v = (1., .80, .93, .72)[k]
        g.add([P(a), P(b), (c[0], c[1] + h * .55, c[2])], [[0, 1, 2]], 'lit_tint', [[.62 * v] * 3, [.62 * v] * 3, [.95] * 3]); g.add([P(b), P(a), (c[0], c[1] - h * .45, c[2])], [[0, 1, 2]], 'lit_tint', [[.52 * v] * 3, [.52 * v] * 3, [.40] * 3])
def head_aa(lv):
    """대공탑: 하늘로 기울어진 미사일 상자 두 개와 가운데 안테나"""
    g, q = Geo(), Geo(); rows = lv; tilt = -.62; y = .46 + .05 * lv
    prof(g, [(.42, 0), (.42, .12), (.30, .18)], 16, ['navy', 'steel']); cbox(g, (0, .32 + .02 * lv, -.05), (.44, .46, .58), .09, 'hull'); part(g, lambda: prof(g, [(.10, -.62), (.10, .62)], 8, ['steel']), tf((0, y, -.02), rz=HP))
    cbox(g, (0, .60 + .02 * lv, .12), (.26, .10, .14), .03, 'glow_cyan')
    for s in (-1, 1):
        def pod():
            hh = .24 + .22 * rows; cbox(q, (0, 0, 0), (.50, hh, .92), .06, 'tint'); cbox(q, (0, 0, -.42), (.44, hh * .86, .16), .04, 'navy'); cbox(q, (0, 0, .45), (.46, hh * .92, .06), .02, 'navy')
            for r in range(rows):
                for c in (-1, 1):
                    yy = (r - (rows - 1) / 2) * .22; part(q, lambda: prof(q, [(.092, 0), (.092, .05)], 10, ['hull2']), along(c * .115, yy, .46)); part(q, lambda: prof(q, [(.066, 0), (.066, .10), (.045, .18), (.004, .25)], 10, ['white', 'red', 'red']), along(c * .115, yy, .46))
            if lv >= 3: cbox(q, (0, hh / 2 + .02, -.10), (.52, .05, .30), .015, 'gold')
        part(q, pod, tf((s * .50, y + .06 + .03 * lv, .02), rx=tilt))
    if lv >= 2:                                                                       # 추적 접시
        rod(g, (0, .52, -.24), (0, .96 + .04 * lv, -.30), .04, 'steel'); dish(g, (0, 1.02 + .04 * lv, -.26), .24 + .05 * (lv - 2), -.5)
    return g, q
def dish(g, c, r, tilt, rim='tint', yaw=0.):
    """하늘을 보는 접시. tilt 만큼 앞으로 기운다"""
    def b(): prof(g, [(r * .12, 0), (r * .62, r * .12), (r * .95, r * .42), (r, r * .58), (r * .90, r * .56), (r * .55, r * .26), (r * .06, r * .16)], 16, ['hull2', 'hull2', 'hull2', rim, 'hull', 'hull']); rod(g, (0, r * .14, 0), (0, r * .72, 0), r * .035, 'steel', 5); ball(g, (0, r * .78, 0), r * .11, r * .11, r * .11, 'glow_red', 7, 5)
    part(g, b, tf(c, rx=-tilt, ry=yaw))
LEAN = .72                                                    # 번개탑·지원탑의 표시는 뒤로 누워 카메라를 본다 (머리는 늘 카메라 쪽을 향한다)
def head_bolt(lv):
    """번개탑: 층층 고리, 튀는 불꽃, 번개 표시. 돌려주는 셋째 값은 도는 조각 [Geo, 축]"""
    g = Geo(); y = .18; Q = []
    prof(g, [(.30, 0), (.18, .12), (.12, .18)], 12, ['navy', 'steel'])
    for i in range(lv + 1): r = .52 - .07 * i; prof(g, [(r * .5, y), (r, y + .04), (r * 1.08, y + .10), (r, y + .16), (r * .5, y + .19)], 18, ['steel', 'hull' if i % 2 else 'tint', 'hull' if i % 2 else 'tint', 'steel']); y += .235 - .015 * lv
    rod(g, (0, .14, 0), (0, y + .16, 0), .055, 'copper', 8); r = .15 + .03 * lv; y0 = y + .12 + r * .5; litball(g, (0, y0, 0), r, .5, .98)
    s = .72 + .10 * lv; Z = [(-.10, -.06), (.02, -.56), (.32, .10), (.09, .10), (.26, .54), (-.12, .54), (-.30, -.06)]; e = Geo()      # 번개 표시
    part(e, lambda: (zig(e, outward([(u * s, v * s) for u, v in Z], .055, 1.6), .10, 'navy', 'navy', (0, .46 * s, -.03)), zig(e, [(u * s, v * s) for u, v in Z], .14, 'glow_tint', 'gold', (0, .46 * s, 0))), tf((0, y0 + r * .9, 0), rx=-LEAN)); Q.append((e, (0, 0, 0, 2.6)))
    q = Geo(); n = 2 + (lv >= 3); R = .62 + .05 * lv                                                         # 튀는 불꽃: 빠르게 돈다
    for k in range(n):
        a = TAU * k / n; P = [(r * .8, y0), (lerp(r, R, .35), y0 + .10), (lerp(r, R, .5), y0 - .06), (lerp(r, R, .8), y0 + .02), (R, y0 - .26)]; P = [(d * math.sin(a + .16 * (-1) ** i), h_, d * math.cos(a + .16 * (-1) ** i)) for i, (d, h_) in enumerate(P)]
        for i in range(4): rod(q, P[i], P[i + 1], .034, 'glow_core', 4, .030 if i < 3 else .008)
    Q.append((q, (0, 1, 0, 7.3)))
    if lv >= 2: around(2 + 2 * (lv >= 3), lambda k, a: (limb(g, [(.30 * math.sin(a), .08, .30 * math.cos(a)), (.68 * math.sin(a), .34, .68 * math.cos(a)), (.62 * math.sin(a), .74, .62 * math.cos(a))], [.075, .06, .035], 6, 'copper'), ball(g, (.61 * math.sin(a), .80, .61 * math.cos(a)), .09, .09, .09, 'glow_core', 8, 5)), PI / 4)
    return g, None, Q
def litball(g, c, r, lo=.34, hi=.86, n=14, k=8):
    """포탑 색으로 빛나는 공: 아래가 짙고 위가 밝다"""
    i0 = len(g.v); ball(g, c, r, r, r, 'lit_tint', n, k)
    for i in range(i0, len(g.v)): g.c[i] = [lerp(lo, hi, smooth((g.v[i][1] - c[1]) / r * .5 + .5))] * 3
def zig(g, O, t, face, side, at):
    """번개 모양(오목한 윤곽)을 두껍게: 세 조각으로 나눠 앞뒤를 채운다"""
    x, y, z = at; A, B = [(x + p[0], y + p[1], z - t / 2) for p in O], [(x + p[0], y + p[1], z + t / 2) for p in O]; g.strip(A, B, side)
    T = [[0, 1, 2, 3], [6, 0, 3, 5], [3, 4, 5]]; g.add(B, T, face); g.add(A, [f[::-1] for f in T], face)
def chevron(g, y, s, w, t, face, side):
    """위를 가리키는 꺾쇠 (앞을 본다)"""
    V = [(-s, -s * .42), (0, s * .30), (s, -s * .42), (s, -s * .42 + w), (0, s * .30 + w), (-s, -s * .42 + w)]; A, B = [(u, y + v, -t / 2) for u, v in V], [(u, y + v, t / 2) for u, v in V]
    T = [[0, 1, 4, 5], [1, 2, 3, 4]]; g.strip(A, B, side); g.add(B, T, face); g.add(A, [f[::-1] for f in T], face)
def head_sup(lv):
    """지원탑: 퍼지는 접시, 위로 겹친 꺾쇠, 도는 고리"""
    g = Geo(); Q = []; prof(g, [(.26, 0), (.36, .10), (.56, .26), (.60, .36), (.52, .34), (.32, .20), (.06, .14)], 18, ['steel', 'hull', 'hull', 'tint', 'hull2', 'hull2']); litball(g, (0, .24, 0), .17, .5, .98)
    e = Geo(); s = .46
    def b():
        for i in range(lv): chevron(e, i * .30, s, .24, .09, 'navy', 'navy'); chevron(e, i * .30 + .035, s * .92, .17, .15, 'glow_tint', 'tint')
    part(e, b, tf((0, .72, .10), rx=-LEAN)); Q.append((e, (0, 0, 0, 2.2)))
    q = Geo(); R = .70 + .05 * lv; torus(q, R, .035, 'glow_tint', 28, 5, .44)
    for k in range(2 + lv): a = TAU * k / (2 + lv); ball(q, (R * math.sin(a), .44, R * math.cos(a)), .085, .085, .085, 'gold' if lv >= 3 else 'hull', 8, 5)
    Q.append((q, (0, 1, 0, .9)))
    return g, None, Q

def build(pack='units'):
    B = dict(pulse=base_pulse, arc=base_arc, rail=base_rail, ice=base_ice, aa=base_aa, bolt=base_bolt, sup=base_sup)
    for k, f in dict(pulse=head_pulse, arc=head_arc, rail=head_rail, ice=head_ice).items():
        for lv in range(1, 6):
            put(pack, f'{k}_base{lv}', B[k](lv))
            for b in ('',) if lv < 3 else ('', 'b'):
                g, q = f(lv, bool(b)); put(pack, f'{k}_head{lv}{b}', g)
                if q: put(pack, f'{k}_bar{lv}{b}', q)
    for k, f in dict(aa=head_aa, bolt=head_bolt, sup=head_sup).items():
        for lv in range(1, 4):
            put(pack, f'{k}_base{lv}', B[k](lv)); g, q, *Q = f(lv); put(pack, f'{k}_head{lv}', g)
            if q: put(pack, f'{k}_bar{lv}', q)
            for i, (e, sp) in enumerate(Q[0] if Q else ()): put(pack, f'{k}_head{lv}~{i}', e, at=(0, 0, 0), spin=sp)
    g = Geo(); part(g, lambda: (prof(g, [(.06, -.30), (.10, -.24), (.105, .08), (.085, .20)], 10, ['navy', 'hull', 'hull'], cap=False), prof(g, [(.085, .20), (.05, .32), (.008, .40)], 10, ['red', 'red']), prof(g, [(.108, -.04), (.112, .0), (.108, .04)], 10, ['orange', 'orange'], cap=False), under(g, .06, -.30, 10, 'glow_warm'), under(g, .10, -.24, 10, 'navy')), along())      # 대공탑이 쏘는 미사일
    around(4, lambda k, a: part(g, lambda: extr(g, [(.09, -.28), (.24, -.36), (.24, -.22), (.09, -.04)], .03, 'red'), lambda x, y, z: (x * math.cos(a) + z * math.sin(a), x * math.sin(a) - z * math.cos(a), y)), PI / 4)
    i0 = len(g.v); lathe(g, [(.005, -.62), (.06, -.42), (.055, -.30)], 8, 'glow_orange', False); xf(g, i0, along()); put(pack, 'fx_missile', g, 0)
