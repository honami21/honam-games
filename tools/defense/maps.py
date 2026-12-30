# -*- coding: utf-8 -*-
"""맵 다섯 곳의 모형: 땅, 막힌 칸 장식(<맵>_d0..d5: 규칙의 tree, tree-double, tree-quad, rock, crystal, hill 자리), 입구, 기지, 둘레 꾸밈."""
from land import *

def corners(L, name, d=1.12, **k):
    """길 모퉁이 바깥쪽에 놓기"""
    done = set()
    for P in L.raw:
        for a, b, c in zip(P, P[1:], P[2:]):
            sg = lambda v: (v > 0) - (v < 0); dx, dz = sg(b[0] - a[0]) - sg(c[0] - b[0]), sg(b[1] - a[1]) - sg(c[1] - b[1]); q = (b[0] + dx * d, b[1] + dz * d)
            if (dx or dz) and q not in done and L.d(*q) > .95: done.add(q); L.at(name, *q, **k)

# =====================================================================  1. 얼음 기지
def ice():
    L = Land('ice'); m = 'ice'; ex, ez = L.end; sx, sz = L.starts[0]
    L.flat(-10.5, 20, 3.2, .0); L.flat(-11, -10, 2.4, .5)
    a, b, c = lin('BFD6EF'), lin('DCE9F8'), lin('F7FBFF')
    put(m, 'ice_ground', L.ground(lambda x, z, d, w, f, y: a if d < 1. else mix3(b, c, clamp(.15 + .75 * w + (y - TOP) * .06)), lambda x, z, f, w: smooth(f / 20) * (1. + 3.6 * w)), 0, sharp=60, kind='matte')
    # 막힌 칸
    def d0(): g = Geo(); fir(g, 0, 0, .95, .2, 1); mound(g, 0, 0, .62, .14, n=8); return g
    def d1(): g = Geo(); fir(g, -.38, -.22, .88, .4, 2); fir(g, .42, .28, .66, 1.4, 3, 3); mound(g, -.1, 0, .85, .13, n=9); return g
    def d2():
        g = Geo(); mound(g, 0, 0, .92, .14, n=9)
        for i, (x, z, s) in enumerate(((-.42, -.40, .78), (.42, -.34, .62), (-.36, .44, .56), (.42, .42, .70))): fir(g, x, z, s, i * 1.1, 4 + i, 3, 6)
        return g
    def d3(): g = Geo(); boulder(g, -.16, -.10, .58, .80, 1); boulder(g, .48, .36, .32, .40, 2); boulder(g, -.44, .56, .22, .26, 3); mound(g, .1, .1, .82, .10, n=9); return g
    def d4():
        g = Geo(); mound(g, 0, 0, .80, .14, n=9)
        for i, (x, z, r, h, t) in enumerate(((0, 0, .26, 1.45, (.04, .02)), (.30, .14, .18, .95, (.30, .10)), (-.30, .10, .19, 1.05, (-.26, .10)), (.06, -.32, .16, .80, (.05, -.30)), (.02, .38, .14, .55, (0, .4)))): crystal(g, (x, .02, z), r, h, t, turn=i)
        return g
    def d5(): g = Geo(); boulder(g, -.2, -.24, .74, 1.05, 7); boulder(g, .46, .10, .50, .66, 8); mound(g, .1, .42, .62, .30, n=9); mound(g, -.5, .4, .4, .2, n=8); return g
    for i, f in enumerate((d0, d1, d2, d3, d4, d5)): put(m, f'ice_d{i}', f(), .5, .6, kind='matte')
    # 입구: 얼음 굴
    g = Geo()
    for x, z, r, h, s in ((-2.6, 0, 2.5, 4.3, 21), (-1.5, -2.5, 1.7, 2.9, 22), (-1.5, 2.5, 1.7, 2.7, 23), (-4.4, -1.8, 1.8, 2.6, 24), (-4.3, 1.9, 1.8, 2.4, 25)): boulder(g, x, z, r, h, s)
    F = mouth(g, 1.25, 2.5, -.9, .42, .30, 'navy', 'steel')
    for k in (1, 4, 7): x, y, z = F[k]; ball(g, (x + .04, y * .94 if k == 4 else y + .5, z * .9), .15, .15, .15, 'glow_red', 10, 6)
    for s in (-1, 1): crystal(g, (.2, -.1, s * 2.2), .32, 1.7, (.12, s * .25)); crystal(g, (.6, -.1, s * 2.55), .22, 1.0, (.2, s * .2), turn=1)
    put(m, 'ice_gate', g, 1.5, kind='matte'); L.at('gate', sx - 1.6, sz, dy=-.1, r=4.6)
    # 기지
    put(m, 'ice_base', station(), 1.2); L.keep(ex + 2.6, ez, 4)
    put(m, 'ice_lamp', lamp('snow')); corners(L, 'lamp'); put(m, 'ice_crates', crates('snow')); L.at('crates', ex + 1.4, ez + 3.5, .3); L.at('crates', ex + 5.4, ez - 2.6, 1.9, .9)
    # 둘레 꾸밈
    g = Geo(); n = 14
    P = lambda j, i, o=0.: (1.75 * math.cos(HP * j / 5.2) * math.sin(TAU * (i + o) / n), 1.55 * math.sin(HP * j / 5.2) - .05, 1.75 * math.cos(HP * j / 5.2) * math.cos(TAU * (i + o) / n))
    for j in range(5):
        for i in range(n): g.poly([P(j, i), P(j, i + 1), P(j + 1, i + 1), P(j + 1, i)], ('snow', 'snow2')[(i + j) % 2])
    g.poly([P(5, i) for i in range(n)], 'snow'); mouth(g, .52, 1.0, .9, 2.35, .20, 'snow2', 'snow', y0=-.05); put(m, 'ice_igloo', g, .9, .6, 30, kind='matte'); L.at('igloo', -11, -10, -.7, r=3)
    g = Geo(); [ball(g, (0, y, 0), r, r * .95, r, 'snow', 12, 7) for y, r in ((.42, .52), (1.12, .38), (1.66, .27))]; spike(g, (0, 1.66, .24), (0, 1.62, .62), .06, 'orange', 6); torus(g, .27, .075, 'red', 14, 6, 1.42); limb(g, [(.16, 1.42, .22), (.20, 1.10, .40)], [.07, .06], 6, 'red')
    prof_at_(g, 0, 0, [(.34, 1.84), (.34, 1.88), (.22, 1.89), (.21, 2.20)], ['navy', 'navy', 'navy']); [ball(g, (s * .10, 1.74, .235), .035, .035, .03, 'deep', 6, 4) for s in (-1, 1)]; [ball(g, (0, y, .37), .04, .04, .03, 'deep', 6, 4) for y in (1.02, 1.18)]
    for s in (-1, 1): limb(g, [(s * .32, 1.2, 0), (s * .78, 1.42, .08)], [.035, .02], 5, 'bark')
    put(m, 'ice_snowman', g, .5, .7); L.at('snowman', -8.2, -10.6, .5, 1.1, r=1.2); L.at('snowman', 41.6, 24.6, -.4, 1.05, r=1.4)
    g = Geo(); pond(g, 2.5, 4, ('F2FAFF', '9AD6F6', '6FBBEA')); rim(g, 2.5, 4, 'snow'); put(m, 'ice_pond', g, 0, kind='matte'); L.at('pond', -10.5, 20, .4, dy=-.02, r=4.2)
    g = penguin(); put(m, 'ice_penguin', g, .3, .7); [L.at('penguin', x, z, q, k) for x, z, q, k in ((-8.4, 17.0, 1.2, 1.15), (-7.5, 18.1, .4, 1.0), (-9.2, 16.4, 2.0, .8), (-11.6, 20.6, 2.4, 1.05), (-6.9, 21.8, .1, 1.1))]
    W = [('d0', 5), ('d1', 5), ('d2', 4), ('d3', 3), ('d4', 2.6), ('d5', 2)]
    L.scatter(W, 58, 5, (-18, 50, -20, -8), 2.9); L.scatter(W, 40, 6, (-20, -5, -8, 40), 3.0); L.scatter(W, 46, 7, (38, 54, -8, 40), 3.0); L.scatter(W, 34, 8, (-6, 40, 27.5, 41), 3.0)
    L.scatter(W, 60, 9, (-36, -20, -20, 42), 3.8, (1.1, 1.7)); L.scatter(W, 60, 10, (54, 70, -20, 42), 3.8, (1.1, 1.7))
def prof_at_(g, x, z, P, m, n=12): i0 = len(g.v); prof(g, P, n, m); xf(g, i0, lambda a, b, c: (a + x, b, c + z))
def penguin():
    g = Geo(); a, b = 'navy', 'white'; ball(g, (0, .40, 0), .27, .40, .24, a, 12, 8); ball(g, (0, .37, .07), .21, .33, .20, b, 10, 7); ball(g, (0, .84, 0), .20, .19, .19, a, 10, 7)
    for s in (-1, 1): ball(g, (s * .075, .85, .10), .085, .10, .10, b, 8, 5); ball(g, (s * .08, .87, .185), .025, .03, .02, 'deep', 6, 4); limb(g, [(s * .24, .60, 0), (s * .36, .28, .02)], [.055, .035], 5, a, .6); ball(g, (s * .11, .03, .10), .10, .05, .15, 'orange', 7, 4)
    spike(g, (0, .80, .16), (0, .77, .32), .05, 'orange', 5); return g
def lamp(top='snow', lit='glow_warm', post='navy'):
    """길가 표시등"""
    g = Geo(); mound(g, 0, 0, .26, .10, top, 7); prof(g, [(.09, -.05), (.06, .55)], 7, [post]); prof(g, [(.13, .52), (.13, .60)], 8, ['steel']); ball(g, (0, .69, 0), .14, .14, .14, lit, 10, 6); return g
def crates(top='snow'):
    g = Geo()
    def one(x, y, z, s, a, m): part(g, lambda: (cbox(g, (0, s / 2, 0), (s, s, s), .05, m), cbox(g, (0, s / 2, 0), (s * 1.04, s * .16, s * 1.04), .02, 'navy'), cbox(g, (0, s + .02, 0), (s * .84, .08, s * .84), .03, top)), ry(a, x, y, z))
    one(-.4, 0, 0, .72, .2, 'orange'); one(.45, 0, .2, .62, -.3, 'hull2'); one(0, 0, -.62, .55, .6, 'blue'); return g
def fueltank(g, x, z, m='orange', top='snow'):
    i0 = len(g.v); prof(g, [(.40, 0), (.44, .08), (.44, 1.15), (.30, 1.36), (.10, 1.42)], 12, ['navy', 'hull', m, top]); torus(g, .45, .04, 'steel', 14, 5, .55); xf(g, i0, lambda a, b, c: (a + x, b + .3, c + z))
def station():
    """얼음 기지: 문이 -x 쪽, 높이 약 5.3"""
    g = Geo(); prof(g, [(2.75, -.1), (2.75, .34), (2.55, .48), (2.40, .48)], 8, ['navy', 'steel', 'hull2'], PI / 8); prof(g, [(2.05, .46), (2.05, 1.95), (1.86, 2.16), (1.86, 2.30), (1.60, 2.36)], 8, ['hull', 'hull', 'orange', 'navy'], PI / 8)
    def side(k, a):
        def f():
            if k % 2: cbox(g, (.0, 1.22, 1.93), (.20, 1.5, .16), .05, 'orange')
            elif k != 6: cbox(g, (0, 1.32, 1.90), (.84, .56, .12), .05, 'navy'); cbox(g, (0, 1.32, 1.95), (.66, .38, .08), .03, 'glow_warm')
        part(g, f, ry(a))
    around(8, side); part(g, lambda: (cbox(g, (0, .98, 2.02), (1.40, 1.30, .50), .14, 'navy', 'y'), cbox(g, (0, .92, 2.26), (.96, 1.0, .08), .03, 'steel', 'y'), cbox(g, (0, .92, 2.31), (.10, .92, .03), 0, 'glow_cyan'), cbox(g, (0, 1.76, 2.16), (1.0, .16, .30), .05, 'gold')), ry(-HP))
    prof(g, [(1.30, 2.30), (1.30, 2.62), (1.22, 2.70)], 20, ['navy', 'hull2']); ball(g, (0, 2.66, 0), 1.18, 1.10, 1.18, lambda j: 'hull' if j < 7 else 'snow', 20, 10); torus(g, 1.17, .07, 'orange', 24, 6, 2.80)
    around(6, lambda k, a: part(g, lambda: cbox(g, (0, 3.02, 1.06), (.44, .30, .14), .05, 'glow_cyan'), ry(a)), .52); prof(g, [(.34, 3.70), (.28, 3.92), (.09, 3.98), (.06, 5.25)], 10, ['navy', 'steel', 'hull2'])
    for y, w in ((4.35, .8), (4.75, .56)): cbox(g, (0, y, 0), (w, .07, .07), .02, 'steel'); cbox(g, (0, y, 0), (.07, .07, w), .02, 'steel')
    bigdish(g, (-1.5, 2.95, 1.35), .92, .75, -.7); limb(g, [(-1.36, 2.2, 1.2), (-1.5, 2.98, 1.35)], [.13, .09], 8, 'steel')
    for x, z in ((1.9, 1.9), (1.95, -1.9), (-1.9, -1.95)): fueltank(g, x, z)
    n = 16; A = [((2.05 + .05 * math.sin(i * 5)) * .92 * math.sin(TAU * i / n), 2.31, (2.05 + .05 * math.sin(i * 5)) * .92 * math.cos(TAU * i / n)) for i in range(n)]; B = [(p[0] * .74, 2.47, p[2] * .74) for p in A]; g.strip(A, B, 'snow'); g.poly(B, 'snow'); return g
def bigdish(g, c, r, tilt, yaw, rimm='orange'):
    def b(): prof(g, [(r * .11, 0), (r * .60, r * .13), (r * .93, r * .41), (r, r * .59), (r * .91, r * .565), (r * .54, r * .26), (r * .065, r * .15)], 18, ['hull2', 'hull2', 'hull2', rimm, 'hull', 'hull']); limb(g, [(0, r * .13, 0), (0, r * .72, 0)], [.03, .03], 6, 'steel'); ball(g, (0, r * .78, 0), .09, .09, .09, 'glow_red', 8, 5)
    part(g, lambda: part(g, b, tf(rx=tilt)), ry(yaw, *c))

# =====================================================================  2. 초원 기지
GREEN = [('23713F', '86CC4C'), ('3A8A34', 'B4DA52'), ('1F6B49', '66BE6A')]
def soil_ground(L, m, soil, edge, lo, hi, height, **k):
    a, b, c, d_ = lin(soil), lin(edge), lin(lo), lin(hi)
    return L.ground(lambda x, z, d, w, f, y: a if d < .95 else mix3(b, c, .62) if d < 1.1 else mix3(c, d_, clamp(.08 + .84 * w + (y - TOP) * .05)), height, prof_=lambda d: -.25 if d < .78 else .10 if d < .9 else .215 if d < 1.05 else TOP, **k)
def pebbles(cols=('stone', 'stone2'), top='stone', n=3):
    g = Geo()
    for i, (x, z, r) in enumerate(((0, 0, .17), (.17, .10, .10), (-.10, .16, .08))[:n]):
        rr = random.Random(31 + i); q = lambda k, y: [(x + r * k * rr.uniform(.85, 1.15) * math.sin(TAU * j / 5 + i), y, z + r * k * rr.uniform(.85, 1.15) * math.cos(TAU * j / 5 + i)) for j in range(5)]; stack(g, [q(1.05, -.04), q(.92, r * .50), q(.50, r * .92)], [lambda j: cols[j % 2], lambda j: cols[(j + 1) % 2]], top)
    return g
def tufts(m, m2, h=.34, n=3): g = Geo(); [tuft(g, .10 * math.sin(i * 2.4), .10 * math.cos(i * 2.4), h * (1 - .12 * i), m if i % 2 == 0 else m2, 4, i, .045) for i in range(n)]; return g
def posy(cols, h=.24, r=.11):
    g = Geo(); tuft(g, 0, 0, .22, 'leaf', 4, 3, .04)
    for i, c in enumerate(cols): a = i * 2.3; x, z = .13 * math.sin(a), .13 * math.cos(a); bars(g, (x * .4, 0, z * .4), (x, h + .03 * i, z), .022, 'leaf'); bloom(g, (x, h + .03 * i + .01, z), r, c, 5, 'lemon' if c != 'lemon' else 'orange')
    return g
def planks(g, x0, x1, z0, z1, y, n, m=('wood', 'plank'), t=.10):
    """x 방향으로 늘어선 널빤지"""
    for i in range(n): w = (x1 - x0) / n; cbox(g, (x0 + w * (i + .5), y, (z0 + z1) / 2), (w * .92, t, z1 - z0), .02, m[i % 2])
def lantern(g, x, y, z, s=1.): prof_at_(g, x, z, [(.10 * s, y - .16 * s), (.12 * s, y - .12 * s)], ['navy'], 8); ball(g, (x, y, z), .11 * s, .14 * s, .11 * s, 'glow_warm', 8, 6); prof_at_(g, x, z, [(.15 * s, y + .11 * s), (.02, y + .22 * s)], ['navy'], 8)
def grass():
    L = Land('grass'); m = 'grass'; ex, ez = L.end; sx, sz = L.starts[0]
    L.flat(-11, 5, 3.4); L.flat(43, 13, 5., .25); L.flat(43.5, -8.5, 3., .3); L.flat(-11.5, -8, 2.4, .3)
    put(m, 'grass_ground', soil_ground(L, m, 'C99B66', 'B98A58', '79C356', 'A9E077', lambda x, z, f, w: smooth(f / 24) * (.8 + 3.8 * w)), 0, sharp=60, kind='matte')
    def d0(): g = Geo(); leafy(g, 0, 0, 1.12, 1, *GREEN[0]); tuft(g, .42, .34, .3, 'leaf', 4, 1); tuft(g, -.46, .2, .26, 'leaf2', 4, 2); return g
    def d1(): g = Geo(); leafy(g, -.30, -.26, .98, 5, *GREEN[1]); bush(g, .44, .36, .40, .52, 6, *GREEN[0], f=2); bloom(g, (.42, .56, .46), .09, 'white'); bloom(g, (.60, .45, .30), .08, 'pink'); return g
    def d2(): g = Geo(); leafy(g, -.42, -.36, .84, 7, *GREEN[2], f=2); leafy(g, .46, -.16, .74, 8, *GREEN[1], f=2, h=.95); leafy(g, -.12, .50, .64, 9, *GREEN[0], f=2, h=.85); return g
    def d3():
        g = Geo(); boulder(g, -.14, -.12, .60, .78, 1, ('stone', 'stone2'), 'moss'); boulder(g, .48, .34, .32, .38, 2, ('stone2', 'stone'), 'moss'); boulder(g, -.46, .54, .20, .22, 3, ('stone', 'stone2'), 'stone')
        for i, (x, z, c) in enumerate(((.12, .66, 'pink'), (.74, -.10, 'white'), (-.72, .12, 'lemon'))): tuft(g, x, z, .24, 'leaf', 4, i); bloom(g, (x, .24, z), .10, c)
        return g
    def d4():
        g = Geo(); B = bush(g, 0, 0, .76, .78, 11, *GREEN[0], f=3, n=6)
        for i in range(15): a = i * 2.4; q = .10 + .046 * i; x, z = q * math.sin(a), q * math.cos(a); bloom(g, (x, field_top(B, x, z, 14.) + .03, z), .145, ('pink', 'white', 'lemon', 'magenta')[i % 4])
        return g
    def d5():
        g = Geo(); mound(g, 0, 0, .90, .22, 'leaf', 10); prof_at_(g, -.14, -.10, [(.46, .02), (.38, .20), (.36, .56)], ['bark', 'bark'], 9); prof_at_(g, -.14, -.10, [(.36, .56), (.30, .565), (.27, .565), (.16, .57), (.13, .57)], ['bark', 'plank', 'wood', 'plank'], 9)
        for x, z, s in ((.42, .36, 1.), (.62, .10, .7), (.24, .62, .6)): prof_at_(g, x, z, [(.06 * s, .1), (.05 * s, .34 * s + .1)], ['cream'], 6); prof_at_(g, x, z, [(.18 * s, .32 * s + .1), (.17 * s, .40 * s + .1), (.02, .52 * s + .1)], ['red', 'red'], 8); ball(g, (x + .06 * s, .47 * s + .1, z + .07 * s), .035 * s, .02, .035 * s, 'white', 5, 3)
        return g
    for i, f in enumerate((d0, d1, d2, d3, d4, d5)): put(m, f'grass_d{i}', f(), .5, .62, kind='matte')
    put(m, 'grass_gate', burrow(), 1.4, .55, kind='matte'); L.at('gate', sx - 1.6, sz, dy=-.1, r=4.4)
    g, sail = mill(); put(m, 'grass_base', g, 1.2); put(m, 'grass_base~0', sail, 0, at=(0, 3.62, 1.62), spin=(0, math.sin(.28), math.cos(.28), -.75)); L.keep(ex + 2.6, ez, 4)
    put(m, 'grass_lamp', lamp('leaf', post='wood2')); corners(L, 'lamp'); put(m, 'grass_crates', crates('plank')); L.at('crates', ex + 5.2, ez + 2.7, .3)
    put(m, 'grass_tuft', tufts('leaf', 'leaf2'), 0, kind='matte'); put(m, 'grass_posy', posy(('white', 'pink', 'lemon')), 0, kind='matte'); put(m, 'grass_posy2', posy(('lilac', 'white')), 0, kind='matte'); put(m, 'grass_peb', pebbles(), 0, kind='matte')
    L.nooks([('tuft', 5), ('posy', 2), ('posy2', 1), ('peb', 1)], .34, 4); L.verge([('peb', 3), ('tuft', 4)], 1.3, .62, 5)
    # 둘레
    g = Geo(); pond(g, 2.7, 6, ('CDE9A6', '5FC1EA', '3E9EDB')); rim(g, 2.7, 6, 'leaf')
    for i, (x, z, r) in enumerate(((1.4, .6, .36), (.7, 1.3, .28), (-1.8, -.7, .34), (-1.1, -1.2, .24))):
        g.poly([(x + r * math.sin(t), .06, z + r * math.cos(t)) for t in (TAU * (k + .5) / 10 * .92 for k in range(10))], 'moss')
        if i % 2 == 0: bloom(g, (x, .10, z), .17, 'pink', 6)
    put(m, 'grass_pond', g, 0, kind='matte'); L.at('pond', -11, 5, .3, dy=-.02, r=4.4)
    put(m, 'grass_duck', duck(), .3, .7); [L.at('duck', x, z, a, k, y=L.y(-11, 5) + .06) for x, z, a, k in ((-10.8, 5.5, 1.1, 1.15), (-11.9, 4.5, 2.2, .8), (-12.5, 5.2, 1.7, .8))]
    put(m, 'grass_barn', barn(), 1.2, .55); L.at('barn', 43.5, -8.5, -.5, 1.05, r=3.4)
    g = Geo(); part(g, lambda: (prof(g, [(.62, -.55), (.66, -.50), (.66, .50), (.62, .55)], 14, ['sand2', 'sand', 'sand2']), prof(g, [(.44, .552), (.40, .57), (.24, .57), (.20, .555)], 14, ['strata2', 'sand2', 'strata2']), under(g, .62, -.55, 14, 'sand2')), tf((0, .62, 0), rx=HP)); torus_x(g); put(m, 'grass_hay', g, .5, .6, kind='matte')
    [L.at('hay', x, z, a, k, r=1.) for x, z, a, k in ((40.2, -9.6, .3, 1.1), (39.4, -8.2, .9, 1.), (-14.5, -9.5, .5, 1.1), (39.8, 24.5, 1.2, 1.1))]
    g = Geo(); [cbox(g, (x, .45, 0), (.14, .95, .14), .03, 'wood2') for x in (-1., 1.)]; [cbox(g, (0, y, 0), (2.0, .10, .07), .02, 'wood') for y in (.42, .74)]; put(m, 'grass_fence', g, .3, .7, kind='matte')
    for i in range(5): L.at('fence', 40.2 + 2 * i, 9.2); L.at('fence', 40.2 + 2 * i, 17.2) if i else None
    for i in range(4): L.at('fence', 39.2, 10.2 + 2 * i, HP) if i != 3 else None; L.at('fence', 49.2, 10.2 + 2 * i, HP)
    put(m, 'grass_sheep', sheep(), .4, .65, kind='matte'); [L.at('sheep', x, z, a, k) for x, z, a, k in ((41.6, 11.4, .8, 1.15), (43.4, 13.6, 2.6, 1.1), (45.6, 11.8, 4.2, 1.), (42.2, 15.4, 5.4, .8), (47., 15., 1.8, 1.1))]; L.keep(44.2, 13.2, 6.8)
    put(m, 'grass_hives', hives(), .5, .65, kind='matte'); L.at('hives', -11.5, -8, .5, 1.1, r=2.)
    W = [('d0', 6), ('d1', 5), ('d2', 4), ('d3', 2.2), ('d4', 2.4), ('d5', 1.4)]; border(L, W)
def torus_x(g):
    for s in (-.24, .24): i0 = len(g.v); torus(g, .665, .022, 'strata2', 16, 4); xf(g, i0, tf((0, .62, s), rx=HP))
def border(L, W, n=(46, 32, 38, 28, 40), gap=(2.9, 3.1, 3.6), k=(.95, 1.3), kf=(1.1, 1.7), test=None):
    """설치 칸 바깥 둘레에 고루 흩어 놓기. 넓은 휴대폰 화면에서만 보이는 먼 옆쪽은 성기게"""
    L.scatter(W, n[0], 5, (-18, 50, -20, -8), gap[0], k, test); L.scatter(W, n[1], 6, (-20, -5, -8, 40), gap[1], k, test); L.scatter(W, n[2], 7, (38, 54, -8, 40), gap[1], k, test); L.scatter(W, n[3], 8, (-6, 40, 27.5, 41), gap[1], k, test)
    L.scatter(W, n[4], 9, (-36, -20, -20, 42), gap[2], kf, test); L.scatter(W, n[4], 10, (54, 70, -20, 42), gap[2], kf, test)
def duck():
    g = Geo(); ball(g, (0, .10, 0), .20, .15, .28, 'white', 10, 6); spike(g, (0, .14, -.20), (0, .30, -.36), .10, 'white', 6); ball(g, (0, .36, .20), .115, .12, .12, 'white', 9, 6); limb(g, [(0, .16, .16), (0, .30, .20)], [.09, .07], 7, 'white'); cbox(g, (0, .34, .34), (.11, .045, .13), .015, 'orange'); [ball(g, (s * .07, .39, .28), .02, .025, .02, 'deep', 5, 3) for s in (-1, 1)]; return g
def sheep():
    g = Geo(); a, b = hexf('E9E2D2'), hexf('FFFFFF'); B = [((0, .52, 0), .34), ((0, .54, .26), .27), ((0, .54, -.26), .28), ((.18, .50, .06), .24), ((-.18, .50, -.04), .24), ((0, .70, -.08), .22)]; canopy(g, B, (0, .52, 0), 3, .2, .9, a, b, 11.)
    ball(g, (0, .60, .56), .14, .15, .19, 'rubber', 9, 6); ball(g, (0, .76, .46), .15, .10, .13, 'cream', 8, 5)
    for s in (-1, 1): ball(g, (s * .17, .66, .50), .08, .035, .05, 'rubber', 6, 4); [limb(g, [(s * .16, .30, z), (s * .16, .02, z)], [.05, .045], 5, 'rubber') for z in (-.2, .22)]
    return g
def roof(g, a, b, m, edge, inner, t):
    """앞줄 a, 뒷줄 b (둘 다 +x 에서 -x 로) 사이의 지붕. 두께 t"""
    lo = lambda P: [(x, y - t, z) for x, y, z in P]; g.strip(b, a, m, False); g.strip(lo(a), lo(b), inner, False); g.strip(a, lo(a), edge, False); g.strip(lo(b), b, edge, False)
def barn():
    """빨간 헛간. 앞(+z)에 문"""
    g = Geo(); w, d, h = 1.5, 1.9, 1.7; O = [(-w, -.1), (w, -.1), (w, h), (w * .72, h + .72), (0, h + 1.22), (-w * .72, h + .72), (-w, h)]; extr(g, O, 2 * d, 'red', 'red')
    R = [(w + .16, h - .10), (w * .74, h + .80), (0, h + 1.34), (-w * .74, h + .80), (-w - .16, h - .10)]; a, b = [(x, y, d + .16) for x, y in R], [(x, y, -d - .16) for x, y in R]; roof(g, a, b, 'slate', 'white', 'white', .10)
    cbox(g, (0, .62, d + .02), (1.24, 1.42, .08), .02, 'white'); cbox(g, (0, .60, d + .06), (1.06, 1.26, .06), .01, 'red')
    for s in (-1, 1): part(g, lambda: cbox(g, (0, 0, 0), (.09, 1.58, .05), .01, 'white'), tf((0, .60, d + .10), rz=s * .70)); [cbox(g, (s * (w + .02), .95, z), (.06, .5, .5), .02, 'white') for z in (-.8, .5)]; [cbox(g, (s * (w + .04), .95, z), (.06, .36, .36), .01, 'glow_warm') for z in (-.8, .5)]
    cbox(g, (0, h + .52, d + .02), (.52, .52, .06), .02, 'white'); cbox(g, (0, h + .52, d + .05), (.36, .36, .05), .01, 'deep'); return g
def hives():
    g = Geo()
    for x, z, s in ((-.7, 0, 1.), (.55, .3, .85)):
        i0 = len(g.v); cbox(g, (0, .18, 0), (.9, .10, .9), .03, 'wood'); [bars(g, (a * .34, -.05, b * .34), (a * .34, .16, b * .34), .10, 'wood2') for a in (-1, 1) for b in (-1, 1)]
        for j in range(5): r = (.40, .44, .40, .30, .17)[j]; prof_at_(g, 0, 0, [(r * .9, .23 + j * .15), (r + .03, .31 + j * .15), (r * .9, .39 + j * .15)], ['lemon' if j % 2 else 'gold'] * 2, 12)
        prof(g, [(.18, .95), (.02, 1.04)], 8, ['gold']); ball(g, (0, .42, .42), .08, .08, .05, 'deep', 7, 4); xf(g, i0, tf((x, 0, z), s=s))
    return g
def burrow():
    """풀 언덕에 난 나무 문 굴. 입구가 +x"""
    g = Geo(); B = [((-3.0, .2, 0), 3.0), ((-1.7, .1, -1.9), 1.7), ((-1.6, .1, 1.95), 1.7), ((-4.6, 0, 1.0), 1.9), ((-4.5, .1, -1.2), 1.9)]; canopy(g, B, (-3.0, .4, 0), 6, 0., 3.4, hexf('4E9E42'), hexf('A6DC68'), 2.6)
    F = mouth(g, 1.25, 2.5, -.6, .55, .30, 'wood2', 'plank', k=7)
    for i in range(len(F) - 1):                                                                           # 테두리의 나무 토막
        a, b = Vector(F[i]), Vector(F[i + 1]); c = (a + b) / 2; t = math.atan2(b.y - a.y, b.z - a.z); q = (b - a).length
        if q > .3: part(g, lambda: cbox(g, (0, 0, 0), (.34, .14, q * .82), .04, 'wood' if i % 2 else 'wood2'), tf((c.x - .10, c.y, c.z), rx=-t))
    for s in (-1, 1):
        cbox(g, (.50, .10, s * 1.75), (.30, .7, .30), .06, 'stone'); rod(g, (.50, .3, s * 1.75), (.50, 1.55, s * 1.75), .06, 'wood2'); lantern(g, .50, 1.72, s * 1.75, 1.35)
        boulder(g, .1, s * 2.5, .42, .5, 5 + s, ('stone', 'stone2'), 'moss'); boulder(g, -.7, s * 3.3, .55, .6, 8 + s, ('stone2', 'stone'), 'moss')
    for i, (x, z) in enumerate(((-1.6, .9), (-2.4, -.8), (-3.4, 1.2), (-2.0, -2.2), (-1.9, 2.3), (-3.6, -.4))): y = field_top(B, x, z, 2.6); tuft(g, x, z, .34, 'leaf', 4, i, .05, y - .02); bloom(g, (x + .12, y + .22, z + .1), .13, ('white', 'pink', 'lemon')[i % 3])
    prof_at_(g, -3.5, -.9, [(.24, 2.6), (.24, 3.75), (.32, 3.78), (.32, 3.95)], ['stone', 'stone2', 'stone2'], 8); return g
def mill():
    """초원 기지: 풍차 관측소. 문이 -x 쪽"""
    g = Geo(); prof(g, [(2.7, -.1), (2.7, .30), (2.5, .44), (1.6, .44)], 12, ['stone', 'stone2', 'plank'], PI / 12)
    prof(g, [(1.66, .40), (1.60, .95), (1.56, .95), (1.24, 2.85), (1.18, 3.10), (1.34, 3.14), (1.34, 3.28)], 12, ['stone', 'stone2', 'cream', 'cream', 'wood2', 'orange'], PI / 12)
    prof(g, [(1.46, 3.26), (1.44, 3.40), (1.12, 3.98), (.62, 4.42), (.16, 4.62)], 12, ['wood2', 'roof', 'roof', 'roof'], PI / 12); rod(g, (0, 4.5, 0), (0, 5.72, 0), .05, 'steel'); [cbox(g, (0, y, 0), (w, .06, .06), .02, 'steel') for y, w in ((5.1, .7), (5.4, .46))]
    prof(g, [(1.34, 1.52), (1.98, 1.60), (1.98, 1.72), (1.36, 1.72)], 16, ['wood2', 'wood', 'plank'], cap=False)                  # 둘레 발코니
    around(16, lambda k, a: bars(g, (1.92 * math.sin(a), 1.70, 1.92 * math.cos(a)), (1.92 * math.sin(a), 2.08, 1.92 * math.cos(a)), .06, 'wood')); torus(g, 1.92, .045, 'wood2', 16, 5, 2.10)
    around(4, lambda k, a: part(g, lambda: bars(g, (0, 1.05, 1.52), (0, 1.60, 1.86), .10, 'wood2'), ry(a)), PI / 4)
    for a, y in ((0, .98), (HP, .98), (HP, 2.42), (PI, 2.42), (0.75, 2.44)): part(g, lambda: (cbox(g, (0, y + .30, 1.60 - (y + .3 - .95) * .17), (.52, .60, .12), .05, 'wood2'), cbox(g, (0, y + .30, 1.63 - (y + .3 - .95) * .17), (.36, .44, .10), .03, 'glow_warm')), ry(a))
    part(g, lambda: (cbox(g, (0, .98, 1.56), (1.06, 1.16, .40), .12, 'wood2', 'y'), cbox(g, (0, .92, 1.76), (.76, .96, .08), .03, 'plank', 'y'), ball(g, (.26, .92, 1.82), .05, .05, .05, 'gold', 6, 4)), ry(-HP)); part(g, lambda: lantern(g, 0, 1.75, 1.92), ry(-HP))
    part(g, lambda: (prof(g, [(.30, -.55), (.30, .28), (.18, .36)], 10, ['wood2', 'steel'])), tf((0, 3.62, 1.30), rx=HP - .28))
    bigdish(g, (1.55, 2.35, -.95), .62, .7, .8); limb(g, [(1.2, 1.7, -.75), (1.55, 2.35, -.95)], [.08, .06], 6, 'steel')
    for x, z, m in ((1.95, 1.5, 'wood'), (2.25, .95, 'wood2')): prof_at_(g, x, z, [(.26, .42), (.32, .60), (.32, .84), (.26, 1.04)], [m, 'steel', m], 10)
    s = Geo()
    for k in range(4):
        def blade():
            bars(s, (0, .1, 0), (0, 2.05, 0), .10, 'wood2'); S = [(.05, .52), (.62, .60), (.56, 2.0), (.05, 2.0)]; s.poly([(x, y, .03) for x, y in S], 'cream'); s.poly([(x, y, .01) for x, y in S][::-1], 'cream'); s.poly([(.05, 1.72, .036), (.575, 1.72, .036), (.56, 2.0, .036), (.05, 2.0, .036)], 'orange')
            for y in (.56, 1.05, 1.55, 2.0): bars(s, (-.04, y, .05), (.60, y, .05), .045, 'wood')
            bars(s, (.59, .56, .04), (.57, 2.02, .04), .05, 'wood')
        part(s, blade, tf(rz=HP * k + .4))
    ball(s, (0, 0, .06), .17, .17, .14, 'gold', 10, 6); xf(s, 0, tf((0, 3.62, 1.62), rx=-.28)); return g, s

# =====================================================================  3. 강가 기지
def river():
    L = Land('river'); m = 'river'; ex, ez = L.end; W0 = L.water
    shore = lambda z: 41.2 + 1.1 * math.sin(z * .23 + 1.) + .6 * math.sin(z * .61)                                       # 오른쪽 호수의 물가
    L.flat(17.6, -10.6, 2.2); L.flat(-11.5, 12, 2.4, .2)
    def h(x, z, f, w): e = smooth((abs(x - W0) - 1.4) / 7.); y = smooth(f / 24) * (.8 + 3.6 * w) * e; s = x - shore(z); return y if s < -3 else lerp(y, 0, smooth((s + 3) / 3)) - 1.5 * smooth((s + .4) / 3.2)
    a, b, c, d_ = lin('A99C86'), lin('8FA068'), lin('63B25E'), lin('97D679'); sand_ = lin('E6D3A0'); bank = lin('7E8A6A')
    def col(x, z, d, w, f, y):
        if d < .95: return a
        if abs(x - W0) < 1.28: return bank
        q = mix3(b, c, .55) if d < 1.1 else mix3(c, d_, clamp(.08 + .84 * w + max(0, y - TOP) * .05)); s = x - shore(z)
        return q if s < -1.6 else mix3(q, sand_, smooth((s + 1.6) / 1.2))
    put(m, 'river_ground', L.ground(col, h, hi=(47, 32), warp=lambda x, z: (x + (shore(z) - 41.2) * smooth(1.25 - abs(x - 41.2) / 5.), z), prof_=lambda d: -.25 if d < .78 else .10 if d < .9 else .215 if d < 1.05 else TOP), 0, sharp=60, kind='matte')
    def birch(g, x, z, s, seed, f=3):
        leafy(g, x, z, s, seed, '5B9B3E', 'DDEB74', f, 1.25, ('D9DDD8', 'F7F8F2'), .92)
        for i, (y, a) in enumerate(((.30, .4), (.55, 2.2), (.78, 4.), (.95, .9))): r = .108 * s; part(g, lambda: g.poly([(-.05 * s, 0, 0), (.05 * s, 0, 0), (.035 * s, .035 * s, 0), (-.04 * s, .04 * s, 0)], 'rubber'), lambda X, Y, Z, y=y, a=a: (x + X * math.cos(a) + (r + Z) * math.sin(a), y * s + Y, z - X * math.sin(a) + (r + Z) * math.cos(a)))
    def d0(): g = Geo(); birch(g, 0, 0, 1.1, 1); tuft(g, .42, .34, .3, 'leaf', 4, 1); posy_at(g, -.45, .30, 'lilac'); return g
    def d1(): g = Geo(); birch(g, -.32, -.26, .94, 2, 2); fir(g, .42, .34, .62, .3, 3, 3, 7, ('bark', 'pine', 'pine2')); return g
    def d2():
        g = Geo()
        for i, (x, z, s) in enumerate(((-.40, -.38, .86), (.46, -.18, .70), (-.10, .52, .58))): fir(g, x, z, s, i * 1.3, 6 + i, 4 if i == 0 else 3, 7, ('bark', 'pine', 'pine2'))
        return g
    def d3(): g = Geo(); boulder(g, -.16, -.12, .60, .74, 1, ('slate', 'slate2'), 'moss', 8); boulder(g, .46, .34, .36, .40, 2, ('slate2', 'slate'), 'slate', 8); boulder(g, -.46, .52, .24, .24, 3, ('slate', 'slate2'), 'moss'); return g
    def d4():
        g = Geo(); mound(g, 0, 0, .74, .10, 'moss', 9)
        for i in range(9): a = i * 2.4; q = .12 + .062 * i; lupin(g, q * math.sin(a), q * math.cos(a), 1.12 - .06 * i, ('lilac', 'magenta', 'purple', 'pink')[i % 4])
        return g
    def d5():
        g = Geo(); mound(g, 0, 0, .86, .16, 'moss', 10); part(g, lambda: (prof(g, [(.30, -.72), (.33, -.60), (.31, .60), (.28, .72)], 10, ['bark', 'bark', 'bark']), prof(g, [(.27, .72), (.20, .735), (.08, .74)], 10, ['plank', 'wood']), under(g, .30, -.72, 10, 'plank')), tf((0, .34, 0), rx=HP, ry=1.0))
        canopy(g, [((-.18, .56, -.12), .24), ((.12, .58, .10), .26), ((.36, .52, .22), .18)], (.08, .5, .04), 2, .45, .82, hexf('3C8A3F'), hexf('96CF5C'), 12.)
        for x, z, s in ((-.55, .40, .9), (-.38, .58, .7)): prof_at_(g, x, z, [(.05 * s, .1), (.045 * s, .32 * s + .1)], ['cream'], 6); prof_at_(g, x, z, [(.17 * s, .30 * s + .1), (.16 * s, .38 * s + .1), (.02, .48 * s + .1)], ['orange', 'orange'], 8)
        return g
    for i, f in enumerate((d0, d1, d2, d3, d4, d5)): put(m, f'river_d{i}', f(), .5, .62, kind='matte')
    put(m, 'river_gate', tunnel(), 1.4, .55, kind='matte'); [L.at('gate', x - 1.6, z, dy=-.1, y=TOP, r=4.6) for x, z in L.starts]
    put(m, 'river_base', lighthouse(), 1.2); L.keep(ex + 2.6, ez, 4); put(m, 'river_bridge', bridge(), .8, .6, kind='matte'); [L.at('bridge', W0, z, y=0.) for z in (8, 16)]
    put(m, 'river_lamp', lamp('moss', post='slate2')); corners(L, 'lamp')
    put(m, 'river_tuft', tufts('leaf', 'moss'), 0, kind='matte'); put(m, 'river_posy', posy(('white', 'lemon', 'white')), 0, kind='matte'); put(m, 'river_posy2', posy(('lilac', 'pink')), 0, kind='matte'); put(m, 'river_peb', pebbles(('slate', 'slate2'), 'slate'), 0, kind='matte')
    L.nooks([('tuft', 5), ('posy', 2), ('posy2', 2), ('peb', 1.4)], .32, 4); L.verge([('peb', 4), ('tuft', 3)], 1.1, .66, 5)
    g = Geo()                                                                                                          # 물가의 부들
    for i in range(6): a = i * 2.4; q = .05 + .035 * i; x, z = q * math.sin(a), q * math.cos(a); hh = .85 - .07 * i; bars(g, (x, 0, z), (x * 1.5, hh, z * 1.5), .03, 'leaf'); i % 2 == 0 and rod(g, (x * 1.45, hh * .84, z * 1.45), (x * 1.6, hh * 1.12, z * 1.6), .05, 'bark', 6)
    tuft(g, 0, 0, .6, 'leaf', 6, 2, .05); put(m, 'river_reed', g, 0, kind='matte')
    rr = random.Random(9)
    for z in range(-23, 41, 2):
        for e in (-1, 1):
            if L.d(W0 + e * 1.2, z) > 1.6 and rr.random() < .55: L.at('reed', W0 + e * 1.16, z + rr.uniform(-.3, .3), rr.uniform(0, 6), rr.uniform(.8, 1.15), y=.0)
    for z in range(-20, 42, 3):
        if abs(z - ez) > 5 and abs(z - 21) > 3: L.at('reed', shore(z) - .3, z + rr.uniform(-1, 1), rr.uniform(0, 6), rr.uniform(1., 1.4), y=-.05)
    # 물레방앗간, 나루터, 배, 오리
    g, wh = watermill(); put(m, 'river_mill', g, 1.2, .55, kind='matte'); put(m, 'river_mill~0', wh, 0, at=(-3.6, .75, 0), spin=(1, 0, 0, 1.1)); L.at('mill', 17.6, -10.6, 0, y=TOP, r=3.4)
    put(m, 'river_dock', dock(), .6, .6, kind='matte'); L.at('dock', 40.6, 21.5, 0, y=0.); L.keep(41, 21.5, 3); put(m, 'river_boat', boat(), .4, .6); L.at('boat', 46.6, 18.6, .5, 1.05, y=-.02)
    put(m, 'river_duck', duck(), .3, .7); [L.at('duck', x, z, a, k, y=-.02) for x, z, a, k in ((44.2, 6.2, 2.0, 1.15), (45.6, 5.4, 2.2, .8), (46.2, 6.6, 1.8, .8), (13.9, 26.4, .2, 1.), (14.2, -5.0, .1, 1.))]
    g = Geo(); [g.poly([(x + r * math.sin(t), .0, z + r * math.cos(t)) for t in (TAU * (k + .5) / 10 * .92 for k in range(10))], 'moss') for x, z, r in ((0, 0, .38), (.6, .4, .28), (-.3, .7, .24))]; bloom(g, (0, .05, 0), .19, 'pink', 6); put(m, 'river_lily', g, 0, kind='matte')
    [L.at('lily', x, z, a, 1.2, y=.035) for x, z, a in ((44.5, 1.5, .3), (43.6, 27, 1.2), (47.5, 12.5, 2.), (50, 24, .6), (48, -4, 1.))]
    put(m, 'river_camp', camp(), .8, .6, kind='matte'); L.at('camp', -11.5, 12, .6, 1.1, r=3.)
    W = [('d0', 5), ('d1', 5), ('d2', 5), ('d3', 2.4), ('d4', 2.4), ('d5', 1.4)]; dry = lambda x, z: abs(x - W0) > 2.6 and x < shore(z) - 1.6
    border(L, W, (48, 34, 4, 26, 40), test=dry)
def posy_at(g, x, z, c): tuft(g, x, z, .24, 'leaf', 4, 5); bloom(g, (x, .26, z), .11, c)
def lupin(g, x, z, h, c):
    """층층이 핀 긴 꽃"""
    bars(g, (x, .02, z), (x, h * .45, z), .035, 'leaf'); prof_at_(g, x, z, [(.10, h * .34), (.125, h * .46), (.095, h * .66), (.055, h * .84), (.01, h)], [c, c, 'white' if c == 'pink' else c, c], 6); tuft(g, x, z, h * .32, 'leaf', 3, int(h * 99), .05)
def tunnel():
    """이끼 낀 돌굴. 입구가 +x"""
    g = Geo(); S = ('slate', 'slate2')
    for x, z, r, h, s in ((-2.8, 0, 2.4, 3.7, 41), (-1.5, -2.4, 1.6, 2.5, 42), (-1.5, 2.45, 1.6, 2.7, 43), (-4.4, -1.7, 1.8, 2.3, 44), (-4.3, 1.8, 1.7, 2.6, 45)): boulder(g, x, z, r, h, s, S, 'moss', 9)
    F = mouth(g, 1.25, 2.5, -1.4, .30, .34, 'slate2', 'slate', k=9)
    for i in range(1, len(F) - 2):                                                                          # 둥글게 쌓은 돌
        a, b = Vector(F[i]), Vector(F[i + 1]); c = (a + b) / 2; t = math.atan2(b.y - a.y, b.z - a.z); q = (b - a).length; part(g, lambda: cbox(g, (0, 0, 0), (.40, .36, q * .90), .05, 'stone' if i % 2 else 'stone2'), tf((c.x - .10, c.y * .97, c.z * .95), rx=-t))
    for s in (-1, 1):
        for j in range(3): cbox(g, (.22, .02 + j * .44, s * 1.43), (.44, .40, .42), .05, 'stone' if (j + s) % 2 else 'stone2')
        lantern(g, .55, 1.62, s * 1.55, 1.2); bars(g, (.3, 1.86, s * 1.55), (.62, 1.86, s * 1.55), .05, 'rubber'); boulder(g, .15, s * 2.6, .46, .5, 5 + s, S, 'moss'); tuft(g, .5, s * 2.2, .4, 'leaf', 5, 3); tuft(g, -.2, s * 3.6, .4, 'leaf2', 5, 4)
    canopy(g, [((-1.9, 3.1, .3), .75), ((-2.6, 3.4, -.5), .85), ((-3.2, 3.3, .6), .8), ((-1.3, 2.75, -.8), .5)], (-2.3, 3.0, 0), 3, 2.6, 4.2, hexf('2F7F45'), hexf('9AD35C'), 6.); return g
def bridge():
    """돌다리. 길은 x 방향, 강은 z 방향"""
    g = Geo(); X = [-1.55, -1.1, -.6, 0, .6, 1.1, 1.55]; Y = [.02, .09, .13, .15, .13, .09, .02]
    for i in range(6):
        x0, x1, y0, y1 = X[i], X[i + 1], Y[i], Y[i + 1]; g.poly([(x0, y0, .84), (x1, y1, .84), (x1, y1, -.84), (x0, y0, -.84)], 'pale' if i % 2 else 'pale2')
        for s in (-1, 1):
            c = (x0 + x1) / 2; cbox(g, (c, (y0 + y1) / 2 + .16, s * .97), ((x1 - x0) * .94, .46, .27), .05, ('stone', 'stone2')[(i + (s > 0)) % 2])
    for s in (-1, 1):
        for x in (-1.55, 1.55): cbox(g, (x, .24, s * .97), (.36, .70, .38), .06, 'pale2'); mound(g, x, s * .97, .20, .10, 'moss', 7, .56)
        pts = [(-1.0, -.35), (-.85, -.02), (-.4, .0), (.4, .0), (.85, -.02), (1.0, -.35)]; O = [(x, 0.05, s * 1.105) for x, _ in pts]; g.poly([(x, y, s * 1.10) for x, y in (pts if s < 0 else pts[::-1])], 'deep')
    return g
def lighthouse():
    """강가 기지: 등대. 문이 -x 쪽"""
    g = Geo(); rr = random.Random(4)
    for i in range(13): a = TAU * i / 13; boulder(g, 2.35 * math.sin(a), 2.35 * math.cos(a), .52 + .12 * rr.random(), .50 + .22 * rr.random(), 60 + i, ('slate', 'slate2'), 'slate', 7)
    prof(g, [(2.35, -.1), (2.35, .40), (2.2, .50), (1.3, .50)], 14, ['stone2', 'stone', 'plank']); T = [(1.42, .48), (1.34, 1.10), (1.22, 1.90), (1.12, 2.70), (1.03, 3.50), (.96, 4.20)]
    prof(g, T, 18, ['white', 'red', 'white', 'red', 'white']); prof(g, [(1.00, 4.16), (1.34, 4.30), (1.36, 4.44), (.70, 4.46)], 18, ['navy', 'navy', 'steel']); torus(g, 1.28, .035, 'hull', 18, 5, 4.82); around(12, lambda k, a: rod(g, (1.28 * math.sin(a), 4.44, 1.28 * math.cos(a)), (1.28 * math.sin(a), 4.82, 1.28 * math.cos(a)), .028, 'hull', 4))
    prof(g, [(.62, 4.44), (.62, 4.60), (.58, 4.62)], 12, ['navy', 'navy']); prof(g, [(.54, 4.60), (.54, 5.40)], 12, ['glow_warm'], cap=False); around(6, lambda k, a: bars(g, (.57 * math.sin(a), 4.6, .57 * math.cos(a)), (.57 * math.sin(a), 5.42, .57 * math.cos(a)), .07, 'navy'))
    prof(g, [(.80, 5.38), (.78, 5.50), (.60, 5.86), (.30, 6.12), (.10, 6.20)], 14, ['navy', 'red', 'red', 'red']); ball(g, (0, 6.26, 0), .13, .13, .13, 'gold', 9, 6); rod(g, (0, 6.3, 0), (0, 7.0, 0), .035, 'steel')
    for a, y, r in ((.25, 1.36, 1.30), (.9, 2.55, 1.14), (HP + .3, 1.9, 1.22), (-.5, 3.2, 1.07)): part(g, lambda: (cbox(g, (0, y, r), (.42, .52, .14), .06, 'navy'), cbox(g, (0, y, r + .04), (.28, .38, .12), .04, 'glow_warm')), ry(a))
    part(g, lambda: (cbox(g, (0, 1.02, 1.36), (.98, 1.10, .40), .12, 'navy', 'y'), cbox(g, (0, .96, 1.56), (.70, .92, .08), .03, 'wood', 'y'), ball(g, (.24, .96, 1.62), .05, .05, .05, 'gold', 6, 4)), ry(-HP))
    def hut(): extr(g, [(-.75, 0), (.75, 0), (.75, .95), (0, 1.55), (-.75, .95)], 1.5, 'cream', 'cream'); a = [(.95, .80, .88), (0, 1.62, .88), (-.95, .80, .88)]; b = [(x, y, -.88) for x, y, _ in a]; roof(g, a, b, 'roof', 'white', 'wood2', .10); cbox(g, (0, .48, .76), (.46, .46, .08), .02, 'navy'); cbox(g, (0, .48, .79), (.32, .32, .07), .01, 'glow_warm')
    part(g, hut, tf((1.45, .46, .95), ry=.5, s=.92)); bigdish(g, (-.95, 1.35, 1.45), .48, .7, -.5); rod(g, (-1.05, .5, 1.35), (-.95, 1.35, 1.45), .06, 'steel'); prof_at_(g, -.5, -1.75, [(.28, .48), (.34, .66), (.34, .92), (.28, 1.1)], ['wood', 'steel', 'wood'], 10); return g
def watermill():
    """물레방앗간. 강은 -x 쪽"""
    g = Geo(); cbox(g, (0, .28, 0), (3.0, .9, 2.7), .10, 'slate', 'y'); extr(g, [(-1.3, .6), (1.3, .6), (1.3, 1.9), (0, 3.0), (-1.3, 1.9)], 2.4, 'cream', 'cream'); a = [(1.62, 1.66, 1.42), (0, 3.10, 1.42), (-1.62, 1.66, 1.42)]; b = [(x, y, -1.42) for x, y, _ in a]; roof(g, a, b, 'roof', 'wood2', 'wood2', .14)
    for x in (-.95, .95): bars(g, (x, .62, 1.22), (x, 1.95, 1.22), .12, 'wood2')
    bars(g, (-1.25, 1.75, 1.22), (1.25, 1.75, 1.22), .12, 'wood2'); bars(g, (0, 1.8, 1.22), (0, 2.9, 1.22), .12, 'wood2'); cbox(g, (0, 1.10, 1.22), (.56, .62, .08), .02, 'wood2'); cbox(g, (0, 1.10, 1.25), (.40, .46, .08), .02, 'glow_warm'); prof_at_(g, .8, -.7, [(.22, 2.1), (.22, 3.3), (.29, 3.32), (.29, 3.46)], ['stone', 'stone2', 'stone2'], 8)
    rod(g, (-1.3, .75, 0), (-3.9, .75, 0), .08, 'wood2'); w = Geo()
    for dx in (-.32, .32): i0 = len(w.v); torus(w, 1.20, .07, 'wood2', 18, 5); xf(w, i0, tf((dx, 0, 0), rz=HP))
    for k in range(10): a = TAU * k / 10; part(w, lambda: (cbox(w, (0, 1.14, 0), (.76, .36, .06), .015, 'wood'), bars(w, (0, 0, 0), (0, 1.15, 0), .07, 'wood2') if k % 2 == 0 else None), tf(rx=a))
    rod(w, (-.45, 0, 0), (.45, 0, 0), .16, 'wood2', 8); xf(w, 0, tf((-3.6, .75, 0))); return g, w
def dock():
    g = Geo(); planks(g, -.6, 4.4, -.62, .62, .20, 10); [rod(g, (x, -1.2, z), (x, .46, z), .09, 'wood2', 7) for x in (.4, 2.3, 4.2) for z in (-.68, .68)]; lantern(g, 4.2, .72, .68, 1.2); part(g, lambda: crates_one(g), tf((3.4, .25, -.3), ry=.4, s=.7)); return g
def crates_one(g): cbox(g, (0, .3, 0), (.6, .6, .6), .04, 'wood'); cbox(g, (0, .3, 0), (.63, .10, .63), .02, 'wood2')
def boat():
    g = Geo(); S = [(-1.25, .36, .34), (-.8, .28, .52), (0, .24, .62), (.8, .28, .46), (1.2, .36, .22), (1.45, .44, .0)]; K = [(0, -.10 + (.16 if z > 1 else 0) + (.30 if z > 1.4 else 0), z * .96) for z, _, _ in S]
    R, L_ = [(w, y, z) for z, y, w in S], [(-w, y, z) for z, y, w in S]; g.strip(K, R, 'red', False); g.strip(L_, K, 'red', False); q = lambda P, k, dy, e=1.: [(x * k, y + dy, z * e) for x, y, z in P]; r, l = q(R, .84, 0, .95), q(L_, .84, 0, .95); g.strip(R, r, 'white', False); g.strip(l, L_, 'white', False)
    fr, fl = [(x * .74, .03 if z < 1.3 else .2, z * .95) for x, y, z in R], [(x * .74, .03 if z < 1.3 else .2, z * .95) for x, y, z in L_]; g.strip(r, fr, 'plank', False); g.strip(fl, l, 'plank', False); g.strip(fr, fl, 'wood', False)
    g.poly([K[0], R[0], L_[0]][::-1], 'red'); g.poly([R[0], r[0], l[0], L_[0]][::-1], 'white'); g.poly([fr[0], fl[0], l[0], r[0]], 'plank')
    for z in (-.45, .35): cbox(g, (0, .22, z), (1.02, .06, .24), .015, 'plank')
    for s in (-1, 1): rod(g, (s * .3, .32, -.2), (s * 1.35, .10, .55), .03, 'wood2', 5); cbox(g, (s * 1.42, .08, .60), (.26, .04, .16), .01, 'plank')
    return g
def camp():
    """강가의 천막과 모닥불"""
    g = Geo(); A = [(-1.1, .0), (0, 1.55), (1.1, .0)]; a, b = [(x, y, 1.0) for x, y in A], [(x, y, -1.2) for x, y in A]; g.strip(a, b, 'orange', False); g.strip([(x * .96, y - .03, z) for x, y, z in b], [(x * .96, y - .03, z) for x, y, z in a], 'cream', False); g.poly(b[::-1], 'orange'); g.poly([(-1.05, 0, .7), (1.05, 0, .7), (0, 1.5, .7)], 'deep')
    for s in (-1, 1): g.poly([(s * 1.1, 0, 1.0), (0, 1.55, 1.0), (s * .52, 0, 1.12)] if s < 0 else [(s * .52, 0, 1.12), (0, 1.55, 1.0), (s * 1.1, 0, 1.0)][::1], 'cream'); rod(g, (s * -.06, 0, 1.04), (s * .05, 1.75, 1.04), .035, 'wood2', 5)
    for k in range(7): a = TAU * k / 7; boulder(g, 1.0 + .42 * math.sin(a), 2.4 + .42 * math.cos(a), .15, .16, 70 + k, ('stone', 'stone2'), 'stone', 6)
    for k in range(3): a = 1.0 + k * 1.05; rod(g, (1.0 - .32 * math.sin(a), .08, 2.4 - .32 * math.cos(a)), (1.0 + .32 * math.sin(a), .12, 2.4 + .32 * math.cos(a)), .06, 'bark', 6)
    prof_at_(g, 1.0, 2.4, [(.20, .08), (.24, .24), (.10, .52), (.01, .72)], ['glow_orange'] * 3, 7); prof_at_(g, 1.0, 2.4, [(.13, .1), (.13, .30), (.01, .56)], ['glow_warm'] * 2, 6)
    part(g, lambda: (prof(g, [(.18, -.5), (.18, .5)], 8, ['bark']), under(g, .18, -.5, 8, 'plank')), tf((-.2, .18, 2.6), rx=HP, ry=.5)); return g

# =====================================================================  4. 사막 협곡
def mesa(g, x, z, r, h, seed, n=9, y0=0., top='sand', sx=1., sz=1., lv=4, cols=('strata', 'strata2', 'clay', 'strata2', 'strata')):
    """지층 줄무늬가 있는 바위. 층마다 조금씩 안으로 들어간다"""
    rr = random.Random(seed); K = [rr.uniform(.80, 1.16) for _ in range(n)]; T = [rr.uniform(.8, 1.25) for _ in range(lv)]; q, y = 1.04, -.12; R, M = [], []
    def ring(k, v): return [(x + r * k * K[i] * e * sx * math.sin(TAU * i / n), y0 + v, z + r * k * K[i] * e * sz * math.cos(TAU * i / n)) for i, e in ((i, rr.uniform(.96, 1.04)) for i in range(n))]
    for j in range(lv):
        y1 = h * sum(T[:j + 1]) / sum(T); R += [ring(q, y), ring(q * .965, y1)]; M += [cols[j % len(cols)], 'strata3']; y = y1; q *= rr.uniform(.84, .93)
    stack(g, R, M[:-1], top)
def rib(g, pts, radii, lo='2C7A50', hi='86CF72', n=12, y=(0, 2.)):
    """골이 진 선인장 줄기. 끝은 둥글다"""
    P = [Vector(p) for p in pts]; Rr = list(radii); t = (P[-1] - P[-2]).normalized(); r = Rr[-1]; P += [P[-1] + t * r * .55, P[-1] + t * r * .88, P[-1] + t * r]; Rr += [r * .82, r * .46, r * .06]; a, b = lin(lo), lin(hi); V, C, N = [], [], []; u = None
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        if u is None: u = (Vector((0, 0, 1)) if abs(t.z) < .8 else Vector((1, 0, 0))).cross(t).normalized()
        else: u = (u - t * u.dot(t)).normalized()
        w = t.cross(u)
        for k in range(n):
            d = u * math.cos(TAU * k / n) + w * math.sin(TAU * k / n); q = p + d * Rr[i] * (1 if k % 2 == 0 else .80); V.append(tuple(q)); N.append(tuple((d + t * (0 if i < len(P) - 3 else (i - len(P) + 4) * .8)).normalized())); C.append(mix3(a, b, clamp((.10 + .55 * (k % 2 == 0)) + .35 * (q.y - y[0]) / (y[1] - y[0]))))
    m = len(P); g.add(V, [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(m - 1) for i in range(n)], 'white', C, N)
def saguaro(g, x, z, s, seed, arms=2, flower='magenta'):
    rr = random.Random(seed); H_ = 1.75 * s; rib(g, [(x, -.05, z), (x, H_ * .5, z), (x, H_, z)], [.19 * s, .21 * s, .17 * s], n=10); a0 = rr.uniform(-.5, .5)
    for i in range(arms):
        a = a0 + 2.3 * i + rr.uniform(-.2, .2); y = (.62 + .30 * (i % 2)) * s; dx, dz = math.cos(a), math.sin(a); q = lambda d, h: (x + dx * d * s, y + h * s, z + dz * d * s); rib(g, [q(.10, 0), q(.31, .03), q(.43, .18), q(.44, .52 + .14 * (i % 2))], [.10 * s, .118 * s, .125 * s, .105 * s], n=8)
        if flower and i == 0: e = q(.44, .52 + .10 * s); bloom(g, (e[0], e[1] + .06 * s, e[2]), .12 * s, flower)
    if flower: bloom(g, (x, H_ + .175 * s, z), .17 * s, flower, 6)
def barrelc(g, x, z, s):
    rib(g, [(x, -.05, z), (x, .16 * s, z), (x, .30 * s, z)], [.26 * s, .33 * s, .30 * s], '2F7F5A', '9AD67A', 14, (0, .7 * s)); [bloom(g, (x + .12 * s * math.sin(a), .575 * s, z + .12 * s * math.cos(a)), .11 * s, ('pink', 'lemon', 'magenta')[k]) for k, a in enumerate((0, 2.1, 4.2))]
def pear(g, x, z, s, seed):
    """손바닥선인장"""
    rr = random.Random(seed)
    def pad(c, k, a, t, m): part(g, lambda: ball(g, (0, .27, 0), .21, .28, .075, m, 8, 5), tf(c, rx=t, ry=a, s=k * s)); e = tf(c, rx=t, ry=a, s=k * s); return e
    e = pad((x, .0, z), 1.05, .5, .05, 'cactus2'); f = pad(e(.13, .50, 0), .80, .9, .22, 'cactus'); h = pad(e(-.13, .50, 0), .86, .1, -.18, 'cactus'); pad((x + .26 * s, .0, z + .10 * s), .8, 1.5, .2, 'cactus'); pad((x - .24 * s, .0, z + .14 * s), .74, -.3, .25, 'cactus2')
    for q, v in ((f, (0, .56, 0)), (f, (.13, .48, 0)), (h, (0, .56, 0)), (h, (-.14, .46, 0)), (e, (0, .56, 0))): c = q(*v); ball(g, c, .055 * s, .075 * s, .055 * s, 'magenta', 5, 3)
def agave(g, x, z, s, seed, n=9):
    rr = random.Random(seed); C_ = lin('4E8F80'), lin('B5E0C4')
    for r_, (m, k, up_) in enumerate(((n, 1., .55), (n - 4, .74, 1.05))):
        for i in range(m):
            a = TAU * i / m + r_ * .35 + rr.uniform(-.08, .08); d = Vector((math.sin(a), 0, math.cos(a))); e = Vector((d.z, 0, -d.x)); L_ = .62 * s * k; w = .11 * s * k; o = Vector((x, .02 + .05 * r_, z)); p = lambda t, v, y=0: tuple(o + d * L_ * t * math.cos(up_ * (1 - .35 * t)) + Vector((0, L_ * t * math.sin(up_ * (1 - .35 * t)) + y, 0)) + e * v)
            g.add([p(0, -w * .7), p(0, w * .7), p(.45, -w), p(.45, 0, -.03), p(.45, w), p(1, 0)], [[0, 3, 1], [0, 2, 3], [1, 3, 4], [2, 5, 3], [3, 5, 4]], 'white', [C_[0], C_[0], mix3(*C_, .7), mix3(*C_, .35), mix3(*C_, .7), C_[1]])
def palm(g, x, z, h, seed, lean=.5):
    rr = random.Random(seed); a = rr.uniform(0, TAU); T = [Vector((x + math.sin(a) * lean * t * t, h * t, z + math.cos(a) * lean * t * t)) for t in (0, .25, .5, .75, 1.)]; limb(g, [tuple(p) for p in T], [.17, .13, .12, .11, .12], 8, 'wood2'); [torus_at(g, tuple(T[i].lerp(T[i + 1], .5)), .125, .025, 'wood') for i in range(4)]
    o = T[-1] + Vector((0, .05, 0)); D, L_ = lin('2F7F45'), lin('A6DB5E')
    for k in range(9):
        b = TAU * k / 9 + rr.uniform(-.15, .15); d = Vector((math.sin(b), 0, math.cos(b))); e = Vector((d.z, 0, -d.x)); q = rr.uniform(.92, 1.12) * (.42 + .22 * h ** .5) ; V, C = [], []
        for t, w in ((.04, .03), (.28, .17), (.55, .20), (.82, .13), (1., .01)):
            c = o + d * q * 1.35 * t + Vector((0, q * (.62 * t - 1.05 * t * t) + .05, 0)); V += [tuple(c - e * w * q * 1.1 - Vector((0, w * .5, 0))), tuple(c), tuple(c + e * w * q * 1.1 - Vector((0, w * .5, 0)))]; C += [mix3(D, L_, .15 + .6 * t), mix3(D, L_, .35 + .65 * t), mix3(D, L_, .15 + .6 * t)]
        F = [f for j in range(4) for f in ([j * 3, j * 3 + 3, j * 3 + 4, j * 3 + 1], [j * 3 + 1, j * 3 + 4, j * 3 + 5, j * 3 + 2])]; g.add(V, F, 'white', C)
    for k in range(3): b = 1. + k * 2.1; ball(g, tuple(o + Vector((.13 * math.sin(b), -.08, .13 * math.cos(b)))), .09, .09, .09, 'bark', 7, 5)
def torus_at(g, c, R, r, m): i0 = len(g.v); torus(g, R, r, m, 9, 4); xf(g, i0, lambda x, y, z: (x + c[0], y + c[1], z + c[2]))
def skull(g, c, s, yaw=0., pitch=0., lod=0):
    """뿔 달린 짐승의 머리뼈. 앞이 +z"""
    def b():
        if lod:
            ball(g, (0, 0, 0), .30, .25, .28, 'bone', 8, 5); limb(g, [(0, -.08, .20), (0, -.14, .56)], [.19, .12], 6, 'bone', .8)
            for q in (-1, 1): ball(g, (q * .15, .03, .21), .08, .09, .07, 'deep', 6, 4); limb(g, [(q * .24, .10, -.02), (q * .58, .20, .02), (q * .74, .52, .08)], [.075, .06, .015], 5, 'pale2')
            return
        ball(g, (0, 0, 0), .30, .25, .28, 'bone', 10, 7); limb(g, [(0, -.06, .18), (0, -.12, .44), (0, -.15, .60)], [.20, .15, .12], 8, 'bone', .8)
        for q in (-1, 1): ball(g, (q * .15, .03, .21), .075, .085, .07, 'deep', 8, 5); limb(g, [(q * .24, .10, -.02), (q * .50, .16, .0), (q * .70, .34, .04), (q * .74, .56, .08)], [.075, .065, .045, .012], 7, 'pale2'); ball(g, (q * .05, -.10, .70), .03, .035, .03, 'deep', 5, 3)
    part(g, b, tf(c, rx=pitch, ry=yaw, s=s))
def ribs(g, n, L_, w, h, r, m='bone', k_=6):
    """등뼈와 갈비뼈. x 방향으로 L_ 만큼"""
    for i in range(n):
        t = i / (n - 1); x = -L_ / 2 + L_ * t; k = .62 + .38 * math.sin(PI * (.18 + .72 * t))
        for s in (-1, 1): limb(g, [(x, -.1, s * w * k * .80), (x + .02, h * k * .40, s * w * k), (x + .05, h * k * .80, s * w * k * .72), (x + .08, h * k, s * w * k * .10)], [r * .5, r * .9, r, r * .8], k_, m)
        ball(g, (x + .08, h * k + r * .4, 0), r * 1.9, r * 1.5, r * 1.6, 'pale', k_ + 1, k_ - 1)
def desert():
    L = Land('desert'); m = 'desert'; ex, ez = L.end; sx, sz = L.starts[0]; ox, oz = 43.4, 13.
    L.flat(ox, oz, 4.6); L.flat(-10.8, 6, 2.6, .1); L.flat(10, -11.6, 3., .25)
    a, b, c, gr = lin('C48A50'), lin('E9BE78'), lin('FBE3AC'), lin('94C25C')
    def h(x, z, f, w): r = 1 - abs(math.sin(x * .15 + z * .06 + .9 * math.sin(z * .12 + .5))); return smooth(f / 15) * (.4 + 1.7 * w + 2.3 * r * r)
    def col(x, z, d, w, f, y):
        if d < 1.: return a
        q = mix3(b, c, clamp(.12 + .70 * w + (y - TOP) * .07)); e = math.hypot((x - ox) / 1.18, z - oz) + .3 * math.sin(math.atan2(z - oz, x - ox) * 5); return mix3(gr, q, smooth((e - 2.9) / 1.6))
    put(m, 'desert_ground', L.ground(col, h, hi=(48, 32)), 0, sharp=60, kind='matte')
    S = ('strata', 'strata2')
    def d0(): g = Geo(); saguaro(g, 0, 0, 1.12, 1); pebble(g, .46, .34, .16, 3, S); pebble(g, -.42, .38, .10, 4, S); tuft(g, .34, -.40, .3, 'straw', 4, 2); return g
    def d1(): g = Geo(); saguaro(g, -.30, -.24, .96, 5, 2, 'pink'); barrelc(g, .40, .36, .98); pebble(g, -.42, .46, .13, 6, S); return g
    def d2(): g = Geo(); pear(g, -.34, -.32, 1.05, 3); agave(g, .42, .30, .92, 4); barrelc(g, -.40, .48, .66); tuft(g, .46, -.46, .32, 'straw', 5, 5); return g
    def d3(): g = Geo(); mesa(g, -.14, -.12, .58, .86, 21, 8, lv=3); mesa(g, .50, .34, .32, .42, 22, 7, lv=2); mesa(g, -.48, .54, .22, .24, 23, 6, lv=1); return g
    def d4(): g = Geo(); mound(g, 0, 0, .92, .16, 'sand', 11); part(g, lambda: ribs(g, 4, .95, .42, .62, .05, 'bone', 4), tf((-.18, .06, -.08), ry=.35)); skull(g, (.52, .26, .40), .78, .7, .25, 1); return g
    def d5(): g = Geo(); mound(g, 0, 0, .95, .14, 'sand', 11); mesa(g, -.24, -.22, .52, 1.15, 24, 8, .02, lv=4); mesa(g, .36, .14, .36, .70, 25, 7, .02, lv=3); saguaro(g, -.30, .58, .42, 9, 1, None); return g
    for i, f in enumerate((d0, d1, d2, d3, d4, d5)): put(m, f'desert_d{i}', f(), .5, .62, kind='matte')
    put(m, 'desert_gate', arch(), 1.4, .55, kind='matte'); L.at('gate', sx - 1.6, sz, dy=-.1, r=4.6)
    g, dome = outpost(); put(m, 'desert_base', g, 1.2); put(m, 'desert_base~0', dome, .8, at=(0, 0, 0), spin=(0, 1, 0, .16)); L.keep(ex + 2.6, ez, 4)
    put(m, 'desert_lamp', lamp('sand', post='wood2')); corners(L, 'lamp')
    put(m, 'desert_tuft', tufts('straw', 'straw2', .36), 0, kind='matte'); put(m, 'desert_peb', pebbles(S, 'strata3'), 0, kind='matte'); g = Geo(); barrelc(g, 0, 0, .52); put(m, 'desert_mini', g, 0, kind='matte'); g = Geo(); agave(g, 0, 0, .46, 2, 8); put(m, 'desert_aga', g, 0, kind='matte')
    L.nooks([('tuft', 5), ('peb', 3), ('mini', 1.1), ('aga', 1.3)], .30, 4); L.verge([('peb', 5), ('tuft', 3)], 1.2, .6, 5)
    # 오아시스
    g = Geo(); pond(g, 2.0, 6, ('D8F3E6', '4FCFD6', '1FA3C4'), sx=1.22); rim(g, 2.0, 6, 'leaf2', .13, .55, sx=1.22); [tuft(g, 2.45 * 1.2 * math.sin(a), 2.4 * math.cos(a), .55, 'leaf', 5, int(a * 9), .05) for a in (.2, .9, 1.7, 2.9, 3.6, 4.4, 5.3)]; put(m, 'desert_pond', g, 0, kind='matte'); L.at('pond', ox, oz, 0, dy=-.02)
    g = Geo(); palm(g, 0, 0, 2.7, 1, .7); tuft(g, .2, .2, .4, 'leaf', 4, 2); put(m, 'desert_palm', g, .7, .6, kind='matte'); g = Geo(); palm(g, 0, 0, 3.3, 2, .4); palm(g, .5, .3, 1.9, 3, .8); put(m, 'desert_palm2', g, .7, .6, kind='matte')
    [L.at(n, x, z, a, k) for n, x, z, a, k in (('palm2', 40.0, 10.3, .3, 1.), ('palm', 46.7, 10.9, 2., 1.05), ('palm', 41.0, 16.4, 4., .95), ('palm2', 46.8, 15.6, 3., .92), ('palm', 43.6, 9.4, 5., .85))]; L.keep(ox, oz, 5.6)
    g = Geo(); camel(g); put(m, 'desert_camel', g, .4, .65, kind='matte'); [L.at('camel', x, z, a, k, r=1.4) for x, z, a, k in ((40.3, 18.6, 2.2, 1.), (42.4, 19.4, 2.9, .82))]
    put(m, 'desert_wreck', wreck(), .9, .55); L.at('wreck', -10.8, 6, .4, 1.15, r=3.)
    g = Geo(); ribs(g, 7, 5.2, 1.25, 1.75, .12); skull(g, (3.7, .42, .2), 2.0, HP + .15, .12); mound(g, -.2, 0, 2.9, .16, 'sand', 12); limb(g, [(-2.7, 1.0, 0), (-3.4, .5, .1), (-4.1, .10, .2)], [.13, .10, .03], 6, 'bone'); put(m, 'desert_fossil', g, .8, .6, kind='matte'); L.at('fossil', 10, -11.6, .12, 1., r=4.6)
    for i, (r, hh, s, n, lv) in enumerate(((3.6, 4.6, 51, 11, 6), (2.7, 5.6, 52, 9, 6), (4.6, 3.2, 53, 12, 4))):
        g = Geo(); mesa(g, 0, 0, r, hh, s, n, lv=lv, sx=1.15 if i != 1 else 1.); mesa(g, r * 1.05, r * .55, r * .42, hh * .42, s + 10, 8, lv=3); mesa(g, -r * 1.0, r * .62, r * .30, hh * .24, s + 20, 7, lv=2); put(m, f'desert_mesa{i}', g, 1.6, .6, kind='matte')
    for i, x, z, a, k in ((0, -11, -17, .3, 1.), (1, -2.4, -19, 1.1, 1.), (2, 20, -20, .2, 1.), (1, 29.5, -18.2, 4.0, .92), (0, 40, -19, 5.6, 1.05), (2, 53, -13, .8, .9), (0, -23, -3, 1.4, .95), (1, -25, 13, 2., .8), (2, 58, 6, 2.6, .95), (1, 57, 24, .6, .85), (2, -27, 30, .4, .9)): L.at(f'mesa{i}', x, z, a, k, dy=-.1, r=(4.8, 3.8, 5.8)[i] * k)
    W = [('d0', 5), ('d1', 5), ('d2', 4), ('d3', 3), ('d4', 1.2), ('d5', 1.6)]; border(L, W, (30, 24, 26, 24, 26), (3.4, 3.6, 4.4))
def pebble(g, x, z, r, seed, cols): boulder(g, x, z, r, r * 1.1, seed, cols, cols[1], 6)
def camel(g):
    m = 'camel'; ball(g, (0, .82, 0), .28, .28, .48, m, 10, 7); [ball(g, (0, 1.10, z), .17, .20, .17, 'wood', 8, 6) for z in (-.2, .18)]; limb(g, [(0, .86, .42), (0, .92, .66), (0, 1.22, .74)], [.13, .10, .09], 7, m); ball(g, (0, 1.32, .84), .10, .11, .18, m, 8, 5); cbox(g, (0, .98, -.01), (.60, .10, .20), .03, 'red')
    for s in (-1, 1): [limb(g, [(s * .17, .66, z), (s * .18, .32, z + .02), (s * .18, .02, z)], [.085, .055, .06], 6, m) for z in (-.32, .30)]; ball(g, (s * .07, 1.45, .74), .035, .05, .03, m, 5, 3); ball(g, (s * .09, 1.36, .90), .02, .025, .02, 'deep', 5, 3)
def arch():
    """협곡 바위 문. 입구가 +x"""
    g = Geo()
    for x, z, r, h, s in ((-3.3, 0, 2.2, 3.9, 81), (-1.5, -2.75, 1.45, 3.4, 82), (-1.5, 2.75, 1.40, 2.9, 83), (-4.8, -2.0, 1.7, 2.3, 84), (-4.8, 2.0, 1.6, 2.8, 85), (.1, -3.5, .7, 1.2, 86), (.2, 3.5, .62, .9, 87)): mesa(g, x, z, r, h, s, 9, lv=5 if h > 3 else 4 if h > 2 else 2)
    mouth(g, 1.28, 2.45, -1.5, .10, .55, 'strata2', 'strata', k=8); mesa(g, -.75, 0, 1.55, 1.15, 88, 10, 2.62, sx=.62, sz=1.35, lv=3)
    for s in (-1, 1): bars(g, (.24, -.1, s * 1.42), (.24, 2.30, s * 1.34), .24, 'wood2', .24); lantern(g, .58, 1.72, s * 1.48, 1.25); bars(g, (.3, 1.98, s * 1.48), (.62, 1.98, s * 1.48), .05, 'rubber'); tuft(g, .62, s * 2.4, .42, 'straw', 5, 3 + s)
    cbox(g, (.24, 2.42, 0), (.30, .28, 3.5), .05, 'wood'); skull(g, (.52, 2.52, 0), .95, HP, .10); g2 = saguaro(g, .6, 2.55, .62, 4, 2, 'pink'); return g
def outpost():
    """사막 기지: 돌아가는 둥근 지붕의 천문대. 문이 -x 쪽"""
    g = Geo(); T = PI / 8; prof(g, [(2.80, -.1), (2.76, .30), (2.58, .46), (2.0, .46)], 8, ['strata2', 'strata3', 'adobe'], T); prof(g, [(2.0, .44), (1.86, 1.5), (1.82, 2.30)], 8, ['adobe', 'adobe'], T); prof(g, [(1.98, 2.22), (2.04, 2.34), (2.04, 2.56), (1.78, 2.56), (1.78, 2.42), (1.2, 2.42)], 8, ['strata', 'strata2', 'strata3', 'adobe2', 'adobe2'], T); prof(g, [(1.91, .95), (1.93, 1.02), (1.90, 1.12)], 8, ['turq', 'turq'], T)
    around(8, lambda k, a: part(g, lambda: cbox(g, (0, 2.68, 1.76), (.56, .34, .26), .05, 'strata3'), ry(a)))
    def win(): cbox(g, (0, 1.72, 1.70), (.50, .62, .16), .10, 'strata', 'z'); cbox(g, (0, 1.72, 1.76), (.32, .44, .10), .05, 'glow_warm')
    for a in (0, PI / 4, 3 * PI / 4, PI / 2): part(g, win, ry(a))
    prof(g, [(1.34, 2.40), (1.34, 2.78), (1.26, 2.84)], 20, ['adobe', 'strata2'])
    # 문과 차양
    part(g, lambda: (cbox(g, (0, .98, 1.88), (1.16, 1.16, .30), .12, 'strata', 'y'), cbox(g, (0, .92, 2.02), (.80, .96, .10), .06, 'wood2', 'y'), [cbox(g, (x, .92, 2.07), (.05, .90, .04), .01, 'wood') for x in (-.2, 0, .2)]), ry(-HP))
    def awn():
        for k in range(6): x0, x1 = -.93 + .31 * k, -.62 + .31 * k; c = 'red' if k % 2 else 'cream'; g.poly([(x0, 1.96, 1.74), (x0, 1.62, 2.72), (x1, 1.62, 2.72), (x1, 1.96, 1.74)], c); g.poly([(x0, 1.62, 2.72), (x0, 1.46, 2.74), (x1, 1.46, 2.74), (x1, 1.62, 2.72)], c); g.poly([(x0, 1.93, 1.74), (x1, 1.93, 1.74), (x1, 1.59, 2.72), (x0, 1.59, 2.72)], 'straw')
        [rod(g, (x, .3, 2.62), (x, 1.62, 2.62), .045, 'wood2') for x in (-.86, .86)]
    part(g, awn, ry(-HP))
    # 옆 탑
    for x, z, h, k in ((-1.15, 2.05, 2.15, 1.), (1.35, 2.05, 2.75, 1.05), (1.7, -1.85, 1.85, .95)):
        prof_at_(g, x, z, [(.66 * k, -.05), (.58 * k, h), (.68 * k, h + .10), (.68 * k, h + .24), (.50 * k, h + .24)], ['adobe2', 'strata', 'strata2', 'strata3'], 10); prof_at_(g, x, z, [(.50 * k, h + .22), (.48 * k, h + .44), (.36 * k, h + .70), (.16 * k, h + .86), (.02, h + .90)], ['turq', 'turq', 'turq', 'turq'], 12); ball(g, (x, h + .97, z), .08, .08, .08, 'gold', 7, 5); part(g, lambda: cbox(g, (0, h * .72, .62 * k), (.24, .40, .10), .04, 'glow_warm'), ry(.1 if z > 0 else PI - .2, x, 0, z))
    rod(g, (1.35, 3.6, 2.05), (1.35, 4.9, 2.05), .035, 'steel'); F = [[(1.38 + .28 * i, 4.55 + d + .05 * math.sin(i * 1.7), 2.05 + .07 * math.sin(i * 1.9)) for i in range(4)] for d in (0, .30)]; g.strip(F[0], F[1], 'orange', False); g.strip(F[1], F[0], 'orange', False)
    for x, z, s in ((-1.9, -1.75, 1.), (-1.45, -2.15, .8), (-2.2, -1.35, .7)): prof_at_(g, x, z, [(.16 * s, .28), (.27 * s, .28 + .22 * s), (.24 * s, .28 + .42 * s), (.13 * s, .28 + .52 * s), (.17 * s, .28 + .60 * s), (.10 * s, .28 + .58 * s)], ['clay', 'strata', 'turq', 'strata', 'deep'], 10)
    bigdish(g, (.35, 1.9, -2.2), .62, .8, PI - .4); rod(g, (.35, .3, -2.0), (.35, 1.9, -2.15), .07, 'steel')
    # 둥근 지붕과 망원경
    d = Geo(); n = 24; R = [(1.30, 2.80), (1.30, 3.02), (1.24, 3.36), (1.06, 3.72), (.76, 4.02), (.38, 4.20), (.05, 4.26)]
    for (r0, y0), (r1, y1) in zip(R, R[1:]): lathe(d, [(r0, y0), (r1, y1)], n, 'turq', False)
    for k in range(n * 6):                                                                                  # 금빛 살
        i, j = k % n, k // n
        if i % 4 == 0 and j < 5: d.m[k] = 'turq2'
    prof(d, [(1.36, 2.80), (1.38, 2.90), (1.31, 2.96)], n, ['gold', 'gold'], cap=False); ball(d, (0, 4.32, 0), .16, .12, .16, 'gold', 9, 5); rod(d, (0, 4.4, 0), (0, 5.0, 0), .03, 'steel'); ball(d, (0, 5.05, 0), .09, .09, .09, 'glow_red', 8, 5)
    part(d, lambda: (cbox(d, (0, 0, 1.02), (.62, .10, .5), .02, 'deep'), prof(d, [], 1, []) if 0 else None), tf((0, 3.2, 0), rx=-.7)); part(d, lambda: (prof(d, [(.20, .5), (.20, 1.55), (.27, 1.60), (.27, 2.0), (.20, 2.0), (.20, 1.92)], 12, ['hull', 'hull', 'gold', 'hull', 'navy']), ball(d, (0, 1.95, 0), .18, .06, .18, 'glow_cyan', 10, 4)), tf((0, 3.05, 0), rx=.72)); return g, d
def wreck():
    """모래에 처박힌 비행접시"""
    g = Geo()
    def s_(): prof(g, [(.6, -.45), (1.35, -.12), (1.50, .04), (1.35, .20), (.80, .42), (.70, .50)], 16, ['navy', 'steel', 'hull2', 'hull', 'orange', 'navy']); ball(g, (0, .46, 0), .62, .50, .62, 'lit', 14, 7); torus(g, .68, .05, 'steel', 16, 5, .50); around(8, lambda k, a: k in (2, 5) or ball(g, (1.18 * math.sin(a), .28, 1.18 * math.cos(a)), .10, .08, .10, 'glow_orange' if k % 3 == 0 else 'rubber', 7, 4)); part(g, lambda: cbox(g, (0, .30, 1.12), (.46, .05, .40), .01, 'deep'), ry(.4))
    part(g, s_, tf((0, .42, 0), rx=.42, rz=-.36)); a_, b_ = lin('2C6FB0'), lin('BDEBFF')
    for i, (f, mm) in enumerate(zip(g.f, g.m)):
        if mm == 'lit': g.c.update({k: mix3(a_, b_, clamp((g.v[k][1] - .3) / 1.1)) for k in f})
    mound(g, .5, 1.0, 1.25, .42, 'sand', 11); mound(g, 1.2, -.3, .95, .34, 'sand', 10); mound(g, -1.0, .7, .8, .2, 'sand', 9)
    for x, z, a, k in ((2.2, 1.5, .5, 1.), (1.6, 2.3, 1.4, .7), (-1.8, 1.6, 2.5, .8)): part(g, lambda: cbox(g, (0, .08, 0), (.55 * k, .07, .38 * k), .02, 'hull2'), tf((x, .02, z), ry=a, rz=.3))
    part(g, lambda: (rod(g, (0, 0, 0), (0, .9, 0), .035, 'steel'), ball(g, (0, .95, 0), .08, .08, .08, 'glow_red', 7, 5)), tf((-1.3, .1, 1.3), rz=.5)); return g

# =====================================================================  5. 우주 기지
VIO, CYA, MAG = dict(lo='5B2FA8', mid='B07CFF', hi='F3E6FF'), dict(lo='1C6FA8', mid='58D6F5', hi='EFFFFF'), dict(lo='8E2A86', mid='F26BC8', hi='FFE8F7')
def shroom(g, x, z, h, r, c, seed, lean=(0, 0), y0=0., n=12):
    """빛나는 버섯"""
    rr = random.Random(seed); t = Vector((x + lean[0], y0 + h, z + lean[1])); limb(g, [(x, y0 - .06, z), (x + lean[0] * .35, y0 + h * .5, z + lean[1] * .35), tuple(t)], [r * .24, r * .17, r * .20], 8, 'moon3'); lo, mid, hi = lin(c['lo']), lin(c['mid']), lin(c['hi'])
    R = [(.30, -.02), (.92, -.06), (1.06, .05), (.98, .26), (.76, .48), (.42, .62), (.02, .67)]; K = [mix3(lo, mid, .1), mix3(lo, mid, .35), mix3(mid, hi, .30), mid, mix3(lo, mid, .72), mix3(lo, mid, .50), mix3(lo, mid, .45)]; V = [tuple(t + Vector((q * r * math.sin(TAU * i / n), y * r, q * r * math.cos(TAU * i / n)))) for q, y in R for i in range(n)]
    g.add(V, [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(len(R) - 1) for i in range(n)], 'lit', [k for k in K for _ in range(n)])
    for i in range(6):                                                                                      # 갓의 점무늬
        a = i * 2.4 + rr.uniform(-.2, .2); q = (.0, .52, .56, .80, .84, .80)[i]; y = .67 - .60 * q * q; d = Vector((q * math.sin(a), y, q * math.cos(a))); nn = Vector((q * 1.25 * math.sin(a), 1, q * 1.25 * math.cos(a))).normalized(); u = nn.cross(Vector((0, 0, 1))).normalized(); w = nn.cross(u); e = r * (.17, .13, .12, .13, .10, .12)[i]; o = t + d * r + nn * .02
        P = [tuple(o + (u * math.cos(TAU * k / 7) + w * math.sin(TAU * k / 7)) * e) for k in range(7)]; f = (Vector(P[1]) - Vector(P[0])).cross(Vector(P[2]) - Vector(P[1])); g.poly(P if f.dot(nn) > 0 else P[::-1], 'glow_core')
def tendril(g, x, z, h, a, c, y0=0.):
    d = Vector((math.sin(a), 0, math.cos(a))); P = [tuple(Vector((x, y0 - .05 + h * t, z)) + d * h * q) for t, q in ((0, 0), (.4, .05), (.75, .18), (.95, .40), (.86, .56))]; limb(g, P, [.055, .045, .035, .03, .03], 6, 'plum'); ball(g, P[-1], .10, .10, .10, c, 8, 5)
def crater(g, x, z, r, seed=1, n=18):
    rr = random.Random(seed); K = [rr.uniform(.92, 1.08) for _ in range(n)]; q = lambda e, y: [(x + r * e * K[i] * math.sin(TAU * i / n), y, z + r * e * K[i] * math.cos(TAU * i / n)) for i in range(n)]
    stack(g, [q(1.42, -.06), q(1.12, r * .17), q(.98, r * .18), q(.72, .05), q(.35, .03)], ['moon', 'moon3', 'moon2', 'moon2'], 'moon2')
def moonrock(g, x, z, r, h, seed, n=8): boulder(g, x, z, r, h, seed, ('moon', 'moon2'), 'moon3', n)
def space():
    L = Land('space', 2.); m = 'space'; ex, ez = L.end; cx, cz, rx, rz = 16., 10.4, 28.6, 23.2
    def edge(x, z): u, v = (x - cx) / rx, (z - cz) / rz; a = math.atan2(v, u); k = 1 + .035 * math.sin(3 * a + 1) + .028 * math.sin(7 * a + .4) + .018 * math.sin(13 * a + 2); return ((abs(u) ** 4 + abs(v) ** 4) ** .25 / k - 1) * 24          # 소행성 가장자리에서 바깥으로 나간 거리(+)
    hs = lambda x, z, k: (math.sin(x * 12.9898 + z * 78.233 + k) * 43758.5453) % 1 - .5
    def warp(x, z): e = edge(x, z); return (x + hs(x, z, 1) * 1.1, z + hs(x, z, 2) * 1.1) if e > -.6 and L.far(x, z) > .5 else (x, z)
    L.flat(41, 14.6, 2.6, .1); L.flat(-8.6, 13, 2.8, .1); L.flat(24, -10.4, 2.6, .1); L.flat(40.4, -3, 2.2, .1)
    def h(x, z, f, w): e = edge(x, z); y = smooth(f / 5) * (.1 + 1.0 * w); return y * smooth(-e / 2.5) + .28 * smooth(1 - abs(e + 1.0) / 1.6) + hs(x, z, 3) * .25 * smooth(f / 4) - (0 if e < 0 else e * 1.7 + 2.0 * smooth(e / 1.6))
    a, b, c, k1, k2, v = lin('5E6390'), lin('7F84B4'), lin('A3A8D6'), lin('5A568C'), lin('8A7FC0'), lin('0D1230')
    def col(x, z, d, w, f, y):
        e = edge(x, z)
        if d < 1.: return a
        if e < .15: return mix3(b, c, clamp(.12 + .72 * w + max(0, y - TOP) * .12))
        return mix3(mix3(k2, k1, clamp(.5 + hs(x, z, 4) * 1.4)), v, clamp((-y - .5) / 12.))
    put(m, 'space_ground', L.ground(col, h, lo=(-11, -13), hi=(43, 34), out=24., jitter=0, warp=warp, skip=lambda x, z: edge(x, z) > 8.5), 0, sharp=26, kind='matte')
    # 길 테두리: 빛나는 줄
    g = Geo()
    for ax, az, bx, bz, nx, nz in L.edges(.93):
        x0, x1, z0, z1 = min(ax, bx), max(ax, bx), min(az, bz), max(az, bz); x1 = min(x1, ex + 1.1)
        if x0 >= x1 and z0 >= z1: continue
        o = .10; cbox(g, ((x0 + x1) / 2, .14, (z0 + z1) / 2), (x1 - x0 + (2 * o if nx == 0 else .24), .30, z1 - z0 + (2 * o if nz == 0 else .24)), .04, 'hull2', 'y'); cbox(g, ((x0 + x1) / 2 - nx * .02, .295, (z0 + z1) / 2 - nz * .02), (x1 - x0 + (0 if nx == 0 else .07), .03, z1 - z0 + (0 if nz == 0 else .07)), 0, 'glow_cyan', 'y')
    put(m, 'space_curb', g, 0); L.at('curb', 0, 0, y=0.)
    def d0(): g = Geo(); shroom(g, 0, 0, 1.15, .62, VIO, 1, (.06, .04)); shroom(g, .46, .40, .40, .24, MAG, 2, (.05, .04), n=9); tendril(g, -.42, .36, .62, 2.6, 'glow_cyan'); mound(g, 0, 0, .55, .10, 'moon', 8); return g
    def d1(): g = Geo(); shroom(g, -.30, -.26, 1.05, .52, CYA, 3, (-.06, 0)); shroom(g, .42, .32, .66, .40, VIO, 4, (.05, .05), n=10); mound(g, .05, 0, .78, .10, 'moon', 9); return g
    def d2():
        g = Geo(); mound(g, 0, 0, .86, .12, 'moon', 9)
        for i, (x, z, h_, r, k) in enumerate(((-.42, -.38, .86, .38, MAG), (.40, -.30, .62, .33, CYA), (-.16, .44, .46, .30, VIO), (.52, .36, .34, .22, MAG))): shroom(g, x, z, h_, r, k, 5 + i, n=9)
        tendril(g, .06, -.02, .95, .4, 'glow_green'); return g
    def d3(): g = Geo(); moonrock(g, -.16, -.12, .60, .74, 1); moonrock(g, .48, .34, .34, .38, 2); moonrock(g, -.46, .54, .22, .22, 3, 6); return g
    def d4():
        g = Geo(); mound(g, 0, 0, .80, .13, 'moon2', 9)
        for i, (x, z, r, hh, t, k) in enumerate(((0, 0, .25, 1.42, (.04, .02), MAG), (.32, .14, .18, .95, (.30, .10), CYA), (-.30, .12, .19, 1.0, (-.26, .10), VIO), (.06, -.34, .16, .78, (.05, -.30), CYA), (.02, .40, .14, .55, (0, .4), MAG))): crystal(g, (x, .02, z), r, hh, t, turn=i, **k)
        return g
    def d5(): g = Geo(); crater(g, 0, 0, .66, 3, 14); moonrock(g, -.56, -.50, .30, .42, 4, 7); [crystal(g, (x, .03, z), r, hh, t, turn=i, **CYA) for i, (x, z, r, hh, t) in enumerate(((.05, .02, .13, .62, (.1, 0)), (.24, .10, .09, .38, (.4, .1)), (-.14, .14, .10, .42, (-.3, .2))))]; return g
    for i, f in enumerate((d0, d1, d2, d3, d4, d5)): put(m, f'space_d{i}', f(), .5, .62, kind='matte')
    put(m, 'space_gate', portal(), 1.2, .55); [L.at('gate', x - 1.7, z, dy=0, y=TOP, r=3.4) for x, z in L.starts]
    g, r_ = rocketpad(); put(m, 'space_base', g, 1.2); put(m, 'space_base~0', r_, .5, at=(-1.55, 2.02, 1.55), spin=(0, 1, 0, .5)); L.keep(ex + 2.6, ez, 4)
    put(m, 'space_lamp', lamp('moon', 'glow_cyan', 'navy')); corners(L, 'lamp', 1.24)
    put(m, 'space_peb', pebbles(('moon', 'moon2'), 'moon3'), 0, kind='matte'); g = Geo(); [shroom(g, x, z, hh, r, k, i, n=7) for i, (x, z, hh, r, k) in enumerate(((0, 0, .22, .12, CYA), (.16, .10, .14, .09, MAG)))]; put(m, 'space_mini', g, 0, kind='matte'); g = Geo(); [crystal(g, (x, 0, z), r, hh, t, 5, turn=i, **VIO) for i, (x, z, r, hh, t) in enumerate(((0, 0, .08, .34, (.1, 0)), (.10, .06, .06, .22, (.4, .2)), (-.08, .07, .05, .18, (-.4, .3))))]; put(m, 'space_shard', g, 0, kind='matte')
    L.nooks([('peb', 4), ('mini', 1.6), ('shard', 1.4)], .26, 4); L.verge([('peb', 5), ('shard', .8)], 1.4, .42, 5, 1.3)
    # 기지 둘레의 살림
    put(m, 'space_hab', habitat(), 1., .55); L.at('hab', 41, 14.4, -.25, 1.05, r=2.9); put(m, 'space_solar', solar(), .6, .6); [L.at('solar', x, z, a, r=1.7) for x, z, a in ((-8.8, 11.2, .2), (-8.4, 14.6, .2), (41.2, 9.2, -.3))]
    put(m, 'space_rover', rover(), .6, .55); L.at('rover', 24, -10.2, .9, 1.15, r=2.); put(m, 'space_lander', lander(), .8, .55); L.at('lander', 40.6, -3, .5, 1.1, r=2.4)
    g = Geo(); bigdish(g, (0, 1.75, 0), 1.25, .8, .3); prof(g, [(.62, -.05), (.56, .20), (.26, .34), (.16, 1.6), (.22, 1.75)], 10, ['navy', 'steel', 'hull2', 'navy']); put(m, 'space_dish', g, .8, .6); [L.at('dish', x, z, a, k, r=1.7) for x, z, a, k in ((8, -10.6, -.4, 1.05), (38.6, 28.6, -.2, 1.))]
    put(m, 'space_crates', crates('hull')); L.at('crates', ex + 5.4, ez - 2.4, .3, r=1.2); L.at('crates', 20.4, -10.4, 1.3, r=1.2); g = Geo(); crater(g, 0, 0, 1.5, 8, 22); put(m, 'space_crater', g, .6, .6, kind='matte'); [L.at('crater', x, z, a, k, r=2.4 * k) for x, z, a, k in ((-1.5, -10.2, .3, 1.), (33, -10.4, 1.3, 1.1), (3, 30.4, 2.3, .9), (27.5, 30.6, .8, 1.05), (-9.6, 28.2, .8, .8))]
    W = [('d0', 5), ('d1', 5), ('d2', 4), ('d3', 3.4), ('d4', 3), ('d5', 1.4)]; inn = lambda x, z: edge(x, z) < -1.9; L.scatter(W, 90, 5, (-13, 45, -13, 34), 2.5, (.95, 1.35), inn, 60)
    # 둥둥 떠다니는 바위. 자리는 게임이 읽어 따로 띄운다(float0..2)
    for i, (r, s) in enumerate(((1.6, 3), (1.15, 5), (.8, 8))):
        g = Geo(); P, F = geodesic(2); q = Vector((s * .31, .2, s * .17)); P = [p * r * (1 + .30 * math.sin(p.x * 3.1 + s) * math.cos(p.z * 2.7 + s) + .16 * math.sin(p.y * 5 + s * 2)) for p in P]; g.add([tuple(p) for p in P], F, ['moon' if (P[f[0]] + P[f[1]] + P[f[2]]).y > r * .7 else 'moon2' for f in F])
        if i < 2: [crystal(g, (x * r, y * r, z * r), .20 * r, .85 * r, t, 5, turn=k, **(CYA if i else MAG)) for k, (x, y, z, t) in enumerate(((.1, .7, .1, (.1, 0)), (.42, .55, .1, (.6, .1)), (-.2, .62, .36, (-.4, .4))))]
        put(m, f'space_float{i}', g, 0, sharp=20, kind='matte')
    for i, x, y, z, k in ((0, -19, -2, 2, 1.1), (1, -17.5, -4, 14, 1.), (2, -20.5, .5, 21, 1.), (0, -18, -5, 29, .9), (1, 50, -2, 3, 1.1), (2, 48.5, .5, 11, 1.), (0, 52, -4, 18.5, 1.15), (1, 49.5, -3, 27, .9), (2, 6, -1, -17, 1.1), (1, 25, -3, -18, 1.1), (0, 40, -4, -18, 1.), (2, -8, -2, -17.5, 1.), (0, -28, -7, 9, 1.4), (1, 60, -6, 9, 1.4), (2, 57, 0, 24, 1.3), (2, -27, 0, 20, 1.2)): L.put.setdefault('float_at', []).append([i, x, y, z, k])
def portal():
    """차원문. 고리 안쪽이 +x 를 본다(소용돌이는 게임이 그린다)"""
    g = Geo(); cy = 1.72
    def ring():
        torus(g, 2.08, .30, lambda i: 'navy' if i % 5 == 0 else 'hull', 30, 8); torus(g, 1.80, .07, 'glow_violet', 30, 5); torus(g, 2.08, .06, 'glow_cyan', 30, 4, .31)
        around(8, lambda k, a: part(g, lambda: (cbox(g, (0, 0, 2.12), (.62, .82, .60), .10, 'steel'), cbox(g, (0, 0, 2.42), (.30, .42, .12), .04, 'glow_violet')), ry(a)), PI / 8)
    part(g, ring, tf((0, cy, 0), rz=HP)); cbox(g, (0, -.02, 0), (2.0, .30, 1.9), .06, 'navy')
    for s in (-1, 1):
        prof_at_(g, 0, s * 2.05, [(1.0, -.12), (.94, .24), (.74, .44), (.60, .46)], ['navy', 'hull2', 'steel'], 8); part(g, lambda: extr(g, [(-.55, 0), (.55, 0), (.20, 1.5), (-.20, 1.5)], .34, 'navy'), tf((0, .3, s * 2.45), rx=0)); prof_at_(g, 1.15, s * 2.15, [(.24, -.1), (.20, .60), (.26, .66), (.20, .74)], ['navy', 'steel', 'hull2'], 8); ball(g, (1.15, .88, s * 2.15), .17, .17, .17, 'glow_violet', 10, 6)
        rod(g, (-1.1, .1, s * 1.7), (-.3, .1, s * 1.7), .09, 'rubber'); limb(g, [(-.3, .5, s * 2.9), (-.8, .16, s * 3.3), (-1.7, .10, s * 3.2), (-2.4, .02, s * 2.6)], [.10, .10, .10, .10], 7, 'rubber')
    return g
def rocketpad():
    """우주 기지: 발사대에 선 로켓과 유리 온실. 문이 -x 쪽"""
    g = Geo(); T = PI / 8; prof(g, [(2.95, -.1), (2.92, .22), (2.72, .40), (2.4, .40)], 8, ['navy', 'hull2', 'steel'], T); torus(g, 2.48, .05, 'glow_cyan', 32, 5, .42); X, Z = .55, -.45
    def rk():
        prof(g, [(.95, .40), (.90, .56), (.62, .60)], 12, ['navy', 'steel']); prof(g, [(.34, .72), (.52, .60), (.40, 1.0)], 12, ['rubber', 'navy'], cap=False)
        prof(g, [(.46, .98), (.72, 1.30), (.84, 1.90), (.86, 2.60), (.80, 3.30), (.66, 4.00), (.46, 4.62), (.22, 5.12), (.03, 5.40)], 18, ['orange', 'hull', 'hull', 'hull', 'hull', 'orange', 'orange', 'orange']); torus(g, .865, .045, 'navy', 20, 5, 2.55); torus(g, .66, .045, 'navy', 20, 5, 4.0); rod(g, (0, 5.36, 0), (0, 5.85, 0), .035, 'steel'); ball(g, (0, 5.92, 0), .09, .09, .09, 'glow_red', 8, 5)
        for a, y, r, q in ((.55, 3.18, .82, .24), (-.75, 3.18, .82, .24), (.55, 2.05, .86, .16)): part(g, lambda: (disc(g, (0, y, r), q, 'glow_cyan', 14, .09, 'gold', .05)), ry(a))
        for k in range(4): part(g, lambda: extr(g, [(.62, 1.55), (1.32, .62), (1.40, .50), (1.36, 1.10), (.80, 2.25)], .14, 'orange', 'red'), ry(PI / 4 + k * HP))
    part(g, rk, tf((X, 0, Z), ry=.2))
    for x, z in ((X + .75, Z - 1.35),):                                                                    # 정비탑
        for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): bars(g, (x + a * .26, .4, z + b * .26), (x + a * .26, 4.1, z + b * .26), .09, 'red')
        for i in range(6): y = .7 + i * .62; [bars(g, (x + a * .26, y, z + b * .26), (x + c * .26, y + .31, z + d * .26), .05, 'red') for a, b, c, d in ((-1, 1, 1, 1), (1, 1, 1, -1), (-1, -1, -1, 1))]
        cbox(g, (x, 4.16, z), (.80, .12, .80), .03, 'navy'); ball(g, (x, 4.34, z), .11, .11, .11, 'glow_red', 8, 5); bars(g, (x - .2, 3.35, z + .1), (X + .15, 3.35, Z - .72), .14, 'steel'); bars(g, (x - .2, 2.0, z + .1), (X + .15, 2.0, Z - .82), .14, 'steel')
    # 유리 온실
    hx, hz, a_, b_ = -1.35, 1.35, lin('2D7FB8'), lin('D6F7FF'); prof_at_(g, hx, hz, [(1.12, .30), (1.12, .74), (1.02, .84)], ['hull', 'orange', 'navy'], 18); i0 = len(g.v); n = 18; R = [(1.0, .82), (.97, 1.10), (.82, 1.46), (.54, 1.74), (.24, 1.86)]
    g.add([(hx + r * math.sin(TAU * i / n), y, hz + r * math.cos(TAU * i / n)) for r, y in R for i in range(n)], [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(4) for i in range(n)], 'lit', [mix3(a_, b_, clamp(.12 + .62 * (y - .8) / 1.06 + .34 * math.cos(TAU * i / n + .8) ** 3)) for r, y in R for i in range(n)])
    around(6, lambda k, a: tube(g, [(hx + r * 1.015 * math.sin(a), y, hz + r * 1.015 * math.cos(a)) for r, y in R], .035, 4, 'hull')); prof_at_(g, hx, hz, [(.27, 1.80), (.27, 1.95), (.14, 1.98)], ['navy', 'orange'], 10)
    # 문과 통로
    part(g, lambda: (cbox(g, (0, .98, 2.10), (1.24, 1.16, 1.0), .16, 'hull', 'y'), cbox(g, (0, .92, 2.62), (.92, .98, .10), .05, 'navy', 'y'), cbox(g, (0, .90, 2.68), (.08, .86, .03), 0, 'glow_cyan'), cbox(g, (0, 1.62, 2.30), (.86, .14, .50), .05, 'orange')), ry(-HP)); bars(g, (-1.8, .9, -.1), (.2, .9, -.3), .9, 'hull2')
    prof_at_(g, -1.3, -1.75, [(.42, .30), (.46, .42), (.46, 1.40), (.30, 1.62), (.08, 1.70)], ['navy', 'hull', 'orange', 'navy'], 12); torus_at(g, (-1.3, .95, -1.75), .47, .04, 'steel'); prof_at_(g, -.45, -2.15, [(.34, .30), (.37, .40), (.37, 1.02), (.22, 1.20), (.06, 1.26)], ['navy', 'hull2', 'teal', 'navy'], 12)
    around(8, lambda k, a: (prof_at_(g, 2.70 * math.sin(a), 2.70 * math.cos(a), [(.12, .3), (.10, .56)], ['navy'], 7), ball(g, (2.70 * math.sin(a), .64, 2.70 * math.cos(a)), .11, .11, .11, 'glow_warm' if k % 2 else 'glow_cyan', 8, 5)), T)
    d = Geo(); bigdish(d, (-1.55 + .2, 2.12, 1.55 - .2), .42, .9, .4); return g, d
def habitat():
    g = Geo(); a_, b_ = lin('2D7FB8'), lin('D6F7FF')
    for x, z, r in ((-1.25, 0, 1.15), (1.35, .3, .95)):
        prof_at_(g, x, z, [(r * 1.08, -.1), (r * 1.06, .20), (r, .24)], ['navy', 'steel'], 16); prof_at_(g, x, z, [(r, .22), (r * .98, r * .50), (r * .86, r * .78), (r * .60, r * 1.02), (r * .26, r * 1.14), (.03, r * 1.16)], ['hull', 'hull', 'hull', 'orange', 'hull2'], 16); torus_at(g, (x, .55 * r, z), r * .98, .05, 'orange')
        for a in (-.6, .15, .9): part(g, lambda: cbox(g, (0, r * .52, r * .95), (.34, .26, .14), .05, 'glow_warm'), ry(a, x, 0, z))
    part(g, lambda: (prof(g, [(.42, -1.0), (.42, 1.0)], 10, ['hull2']), [torus_at(g, (0, y, 0), .43, .04, 'steel') for y in (-.45, 0, .45)]), tf((.1, .46, .15), rz=HP)); rod(g, (-1.25, 1.3, 0), (-1.25, 2.3, 0), .035, 'steel'); ball(g, (-1.25, 2.36, 0), .09, .09, .09, 'glow_red', 8, 5); bigdish(g, (1.35, 1.12, .3), .42, .7, .5); return g
def solar():
    """태양 전지판"""
    g = Geo(); rod(g, (0, -.05, 0), (0, .95, -.1), .08, 'steel', 8); prof(g, [(.34, -.05), (.30, .08)], 8, ['navy'])
    def pan():
        cbox(g, (0, 0, 0), (2.9, .08, 1.55), .02, 'hull2'); cbox(g, (0, .03, 0), (2.76, .06, 1.42), .01, 'navy')
        for i in range(6):
            for j in range(3): x, z = -1.15 + .46 * i, -.45 + .45 * j; g.add([(x - .20, .066, z + .19), (x + .20, .066, z + .19), (x + .20, .066, z - .19), (x - .20, .066, z - .19)], [[0, 1, 2, 3]], 'lit', [lin('2456B8'), lin('3F8BE8'), lin('6FC2FF'), lin('2E68CC')])
    part(g, pan, tf((0, 1.05, 0), rx=.55)); return g
def rover():
    g = Geo(); cbox(g, (0, .62, 0), (1.05, .34, 1.7), .08, 'hull'); cbox(g, (0, .84, -.30), (.90, .16, .95), .04, 'navy'); [g.add([(x - .19, .925, z + .2), (x + .19, .925, z + .2), (x + .19, .925, z - .2), (x - .19, .925, z - .2)], [[0, 1, 2, 3]], 'lit', [lin('2456B8'), lin('3F8BE8'), lin('6FC2FF'), lin('2E68CC')]) for x in (-.21, .21) for z in (-.52, -.08)]
    for s in (-1, 1):
        for z in (-.68, 0, .68): part(g, lambda: prof(g, [(.20, -.13), (.27, -.10), (.27, .10), (.20, .13), (.10, .14)], 12, ['rubber', 'rubber', 'rubber', 'steel']), tf((s * .72, .27, z), rz=-s * HP)); bars(g, (s * .5, .55, z * .7), (s * .66, .3, z), .07, 'steel')
    rod(g, (.25, .78, .55), (.25, 1.35, .55), .04, 'steel'); cbox(g, (.25, 1.42, .58), (.38, .20, .22), .05, 'hull2'); [ball(g, (.25 + x, 1.42, .70), .06, .06, .04, 'glow_cyan', 8, 5) for x in (-.09, .09)]; limb(g, [(-.35, .66, .85), (-.4, .78, 1.15), (-.32, .45, 1.45)], [.05, .045, .04], 6, 'orange'); rod(g, (-.3, .9, -.7), (-.3, 1.5, -.78), .02, 'steel'); ball(g, (-.3, 1.52, -.78), .05, .05, .05, 'glow_red', 6, 4); return g
def lander():
    """달 착륙선과 깃발"""
    g = Geo(); prof(g, [(.70, .62), (.98, .74), (.98, 1.12), (.70, 1.24)], 8, ['gold', 'gold', 'copper'], PI / 8); prof(g, [(.62, 1.22), (.74, 1.42), (.70, 1.92), (.44, 2.14)], 8, ['hull', 'hull', 'hull2'], PI / 8); cbox(g, (0, 1.68, .68), (.44, .34, .12), .05, 'glow_cyan'); prof(g, [(.34, .30), (.20, .62)], 10, ['rubber'], cap=False)
    for k in range(4): a = PI / 4 + k * HP; q = lambda r, y: (r * math.sin(a), y, r * math.cos(a)); rod(g, q(.85, 1.0), q(1.40, .10), .05, 'steel'); rod(g, q(.80, .70), q(1.22, .40), .035, 'steel'); prof_at_(g, 1.42 * math.sin(a), 1.42 * math.cos(a), [(.24, .0), (.22, .08)], ['navy'], 9)
    bigdish(g, (.35, 2.2, -.2), .34, .6, 2.6); rod(g, (-.3, 2.1, 0), (-.3, 2.75, 0), .025, 'steel'); ball(g, (-.3, 2.8, 0), .06, .06, .06, 'glow_red', 6, 4)
    rod(g, (2.0, -.05, .9), (2.0, 1.55, .9), .035, 'hull'); F = [[(2.03 + .24 * i, 1.05 + d, .9 + .05 * math.sin(i * 1.6)) for i in range(4)] for d in (0, .42)]; g.strip(F[0], F[1], 'orange', False); g.strip(F[1], F[0], 'orange', False); return g

def build(ms):
    for k in ms: globals()[k]()
