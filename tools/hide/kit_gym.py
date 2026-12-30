# -*- coding: utf-8 -*-
# 색칠 숨바꼭질: 강당에 놓는 물건 (build_kit.py 가 읽어 들인다. 규칙은 그 파일의 머리말과 같다)

def turn(g, q, r=0, dx=0., dy=0., dz=0.):
    """작은 모형 q 를 90도씩 r 번 돌려 옮겨 붙인다"""
    c, s = math.cos(HP * r), math.sin(HP * r); g.add([(x * c + z * s + dx, y + dy, -x * s + z * c + dz) for x, y, z in q.v], q.f, q.m)
def around(R, cx=0., cz=0.):
    """기둥 모양: 무늬가 옆면을 따라 돈다"""
    def f(p, n):
        if abs(n[1]) > .8: return (p[0], p[2])
        a0 = math.atan2(n[0], n[2]); a = math.atan2(p[0] - cx, p[2] - cz) - a0; return ((a0 + math.atan2(math.sin(a), math.cos(a))) * R, p[1])
    return f
def sring(x0, z0, x1, z1, r, y, k=3): c = (x0 + x1) / 2; return [(x + c, yy, z) for x, yy, z in hring((x1 - x0) / 2, z0, z1, r, y, k)]
def pad(g, x0, z0, x1, z1, y0, y1, r, m, e=.012, top=None, k=3):
    """위 모서리가 둥근 폭신한 판"""
    stack(g, [sring(x0, z0, x1, z1, r, y0, k), sring(x0, z0, x1, z1, r, y1 - e, k), sring(x0 + e * .3, z0 + e * .3, x1 - e * .3, z1 - e * .3, r, y1 - e * .3, k), sring(x0 + e, z0 + e, x1 - e, z1 - e, max(.002, r - e * .5), y1, k)], [m, m, m], top or m)
SEG = {0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgecd', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg'}
def seg7(g, d, x, y, w, h, t, z, m):
    """네모 숫자"""
    R = dict(a=(x, y + h - t, x + w, y + h), d=(x, y, x + w, y + t), g=(x, y + h / 2 - t / 2, x + w, y + h / 2 + t / 2), f=(x, y + h / 2, x + t, y + h), e=(x, y, x + t, y + h / 2), b=(x + w - t, y + h / 2, x + w, y + h), c=(x + w - t, y, x + w, y + h / 2))
    for k in SEG[d]: face(g, rect(*R[k]), z, m)
def sball(g, c, r, m, seam='ink', n=14, a=0.):
    """줄무늬 공"""
    ball(g, c, r, r, r, m, n, 8); q = r + .0022
    for k in range(2):
        b = a + HP * k; u, w = Vector((math.cos(b), 0, math.sin(b))), Vector((-math.sin(b), 0, math.cos(b))); C = Vector(c); L = [[tuple(C + (u * math.cos(t) + Vector((0, 1, 0)) * math.sin(t)) * q + w * (s * .0045)) for t in (2 * PI * i / 16 for i in range(16))] for s in (-1, 1)]; g.strip(L[0], L[1], seam)

# ---------- 농구대, 늑목 ----------
def hoop():
    """벽에 다는 농구대: 벽이 z 0, 림이 y 0. 백보드 1.8 x 1.1 은 z .95 ~ 1.03"""
    g = Geo(); B(g, -.9, -.12, .95, .9, .98, 1.03, 'bboard', .014)
    line(g, rect(-.85, -.07, .85, .93), .05, 1.0312, 'accent', True); line(g, rect(-.3, .12, .3, .56), .05, 1.0312, 'accent', True)
    for x in (-.5, .5):
        B(g, x - .07, -.06, 0, x + .07, .92, .016, 'metal', .004, 'z')
        for y in (.05, .80): tube(g, [(x, y, .01), (x, y, .955)], .028, 8, 'metal')
        tube(g, [(x, .05, .02), (x, .80, .94)], .02, 6, 'metal')
    tube(g, [(-.5, .43, .5), (.5, .43, .5)], .02, 6, 'metal')
    zc, r = 1.405, .225; tube(g, [(r * math.sin(a), 0, zc + r * math.cos(a)) for a in (2 * PI * i / 20 for i in range(21))], .014, 6, 'orange'); B(g, -.09, -.05, 1.03, .09, .03, 1.17, 'orange', .008)
    ring = lambda q, y: [(q * math.sin(2 * PI * i / 20), y, zc + q * math.cos(2 * PI * i / 20)) for i in range(20)]; a, b, c = ring(.222, -.01), ring(.165, -.2), ring(.135, -.42)
    for A, D in ((b, a), (c, b)): g.strip(A, D, 'net'); g.strip([p for p in D], [p for p in A], 'net')
    return g
add('hoop', hoop(), [1.8, 1.1, 1.65], 50, {'net': around(.18, 0, 1.405)})
def wbars():
    """늑목 2.2 x 2.6 x 0.18"""
    g = Geo(); face(g, rect(-1.1, 0, 1.1, 2.6), .072, 'rungb')
    for x in (-1.1, -.035, 1.03): B(g, x, 0, -.09, x + .07, 2.6, .09, 'post', .01, 'yz')
    for k in range(13):
        y = .14 + k * .19
        for a, b in ((-1.03, -.035), (.035, 1.03)): B(g, a, y, .05, b, y + .085, .088, 'rung', .014, 'zxX')
    B(g, -1.1, 2.52, -.09, 1.1, 2.6, .09, 'post', .01, 'z'); return g
add('wbars', wbars(), [2.2, 2.6, .18])

# ---------- 매트, 뜀틀, 고깔 ----------
def gmat():
    """체조 매트 2 x 0.3 x 1.2"""
    g = Geo(); R = lambda e, y: hring(1 - e, -.6 + e, .6 - e, .06, y, 3); stack(g, [R(.02, 0), R(0, .02), R(0, .045), R(0, .255), R(0, .28), R(.02, .3)], ['pipe', 'pipe', 'body', 'pipe', 'pipe'], 'body')
    for x in (-.5, .5):
        for s in (-1, 1): z = s * .6; B(g, x - .13, .125, min(z, z + s * .008), x + .13, .175, max(z, z + s * .008), 'dark', .003, 'z' if s > 0 else 'Z')
    return g
add('gmat', gmat(), [2, .3, 1.2])
def crash():
    """세워 둔 두꺼운 매트 1.8 x 1.8 x 0.3"""
    g = Geo(); B(g, -.9, 0, -.15, .9, 1.8, .15, 'body', .045)
    for s in (-1, 1):
        q = Geo(); line(q, rr(-.85, .05, .85, 1.75, .06, 3), .035, .1508, 'pipe', True); line(q, [(-.85, .9), (.85, .9)], .035, .1508, 'pipe')
        for x in (-.45, .45): B(q, x - .13, 1.28, .15, x + .13, 1.34, .158, 'dark', .003, 'z')
        turn(g, q, 0 if s > 0 else 2)
    return g
add('crash', crash(), [1.8, 1.8, .3])
def vault():
    """뜀틀 1.4 x 1.1 x 0.7: 다섯 단과 가죽 윗면"""
    g = Geo(); B(g, -.68, 0, -.33, .68, .92, .33, 'dark', 0, 'yY')
    for k in range(5):
        y0, y1, e = k * .184, (k + 1) * .184, .0035 * k; B(g, -.7 + e, y0 + .004, -.35 + e, .7 - e, y1 - .004, .35 - e, 'body' if k % 2 else 'body2', .008)
        for r in (0, 2):
            q = Geo(); seg7(q, 5 - k, -.02, y0 + .055, .045, .08, .012, .3508 - e, 'white')
            for x in (-.42, .42): fan(q, circ(.06, 12, x, (y0 + y1) / 2, .42), .3508 - e, 'dark')
            turn(g, q, r)
        for r in (1, 3): q = Geo(); fan(q, circ(.07, 12, 0, (y0 + y1) / 2, .42), .7008 - e, 'dark'); turn(g, q, r)
    pad(g, -.7, -.35, .7, .35, .92, 1.1, .05, 'leather', .05, None, 3); return g
add('vault', vault(), [1.4, 1.1, .7])
def cone():
    """고깔 0.31 x 0.6 x 0.31"""
    g = Geo(); B(g, -.155, 0, -.155, .155, .03, .155, 'cone', .008, 'y')
    for a, b, m in (((.125, .03), (.095, .2), 'cone'), ((.095, .2), (.07, .34), 'white'), ((.07, .34), (.05, .45), 'cone'), ((.05, .45), (.038, .52), 'white')): lathe(g, [a, b], 14, m, False)
    lathe(g, [(.038, .52), (.028, .585), (.02, .6)], 14, 'cone', True); return g
add('cone', cone(), [.31, .6, .31])
def cones():
    """겹쳐 쌓은 고깔 0.36 x 0.95 x 0.36"""
    g = Geo()
    for k in range(5):
        y = k * .085; B(g, -.18, y, -.18, .18, y + .035, .18, 'cone', .008, '' if k else 'y'); lathe(g, [(.135, y + .035), (.118, y + .085)], 14, 'cone' if k % 2 else 'white', False)
    y = .34
    for a, b, m in (((.135, .035), (.105, .2), 'cone'), ((.105, .2), (.08, .33), 'white'), ((.08, .33), (.06, .43), 'cone'), ((.06, .43), (.045, .50), 'white')): lathe(g, [(a[0], y + a[1]), (b[0], y + b[1])], 14, m, False)
    lathe(g, [(.045, y + .5), (.032, y + .59), (.02, y + .61)], 14, 'cone', True); return g
add('cones', cones(), [.36, .95, .36])

# ---------- 공 수레, 공 선반 ----------
def ballcart():
    """공 수레 1.2 x 0.9 x 0.8"""
    g = Geo()
    for x in (-.48, .48):
        for z in (-.3, .3): wheel(g, x, z, .055, .05, 10)
    B(g, -.6, .09, -.4, .6, .15, .4, 'post', .012); B(g, -.585, .15, -.385, .585, .69, .385, 'body', 0, 'yY')
    for x in (-1, 1):
        for z in (-1, 1): B(g, x * .575 - .025, .15, z * .375 - .025, x * .575 + .025, .74, z * .375 + .025, 'post', .008, 'y')
    for z in (-1, 1): B(g, -.55, .68, z * .375 - .025, .55, .74, z * .375 + .025, 'post', .008, 'xX')
    for x in (-1, 1): B(g, x * .575 - .025, .68, -.35, x * .575 + .025, .74, .35, 'post', .008, 'zZ')
    flat(g, rect(-.56, -.36, .56, .36), .70, 'dark'); M = ('orange', 'white', 'blue', 'orange', 'yellow', 'red', 'white')
    for i in range(5):
        for j in range(3): sball(g, (-.45 + .225 * i, .775 + (.004 if (i + j) % 2 else 0), -.235 + .235 * j), .115, M[(i * 2 + j * 3) % 7], a=i + j * .7)
    return g
add('ballcart', ballcart(), [1.2, .9, .8])
def ballshelf():
    """공 선반 1m 토막 1 x 2 x 0.6"""
    g = Geo(); Z = .3; B(g, -.5, 0, -Z, .5, .06, Z - .02, 'dark', 0, 'yYzxX'); face(g, rect(-.5, .06, .5, 2), Z - .13, 'hole'); M = ('orange', 'white', 'blue', 'yellow', 'red', 'green')
    for x in (-.5, .47): B(g, x, .0, -Z, x + .03, 2, Z, 'post', .006, 'zy' + ('x' if x < 0 else 'X'))
    for k in range(5):
        y = .06 + k * .475 if k < 4 else 1.95; B(g, -.47, y, -Z, .47, y + .05, Z, 'post', .008, 'zxX')
        if k == 4: break
        B(g, -.47, y + .05, Z - .02, .47, y + .10, Z - .004, 'trimc', .004, 'zxX')
        for i in range(4): sball(g, (-.3475 + .2317 * i, y + .05 + .113, Z - .121), .113, M[(i * 5 + k * 2) % 6], a=.5 + i * .9 + k)
    return g
add('ballshelf', ballshelf(), [1, 2, .6])

# ---------- 기록석, 점수판 ----------
def scorer():
    """기록석 2.4 x 0.8 x 0.7: 천을 덮은 탁자"""
    g = Geo(); B(g, -1.185, .0, -.335, 1.185, .74, .335, 'body', .012, 'yY'); B(g, -1.2, .74, -.35, 1.2, .8, .35, 'top', .014)
    for r, W, D, n in ((0, 1.2, .35, 12), (2, 1.2, .35, 12), (1, .35, 1.2, 4), (3, .35, 1.2, 4)):
        q = Geo(); w = 2 * W / n
        for i in range(n): c = -W + w * (i + .5); slab(q, [(c - w / 2, .74)] + arc(w / 2, PI, 2 * PI, 7, c, .66, .9) + [(c + w / 2, .74)], D - .015, D - (.002 if i % 2 else .004), 'scA' if i % 2 else 'scB')
        turn(g, q, r)
    return g
add('scorer', scorer(), [2.4, .8, .7])
def flip2(w, h, d, a, b, foot):
    """넘기는 점수판. foot: 다리 높이"""
    g = Geo(); X, Z = w / 2, d / 2; B(g, -X, 0, -Z, X, .05, Z, 'post', .01); B(g, -X, .05, -Z + .012, X, h, Z - .012, 'body', .012, 'y')
    for r in (0, 2):
        q = Geo(); z = Z - .012; y0, y1 = foot, h - .05; hh = y1 - y0; cw = w * .36
        for s, n, m in ((-1, a, 'red'), (1, b, 'blue')): cx = s * w * .25; B(q, cx - cw / 2, y0, z, cx + cw / 2, y1, z + .006, m, .004, 'z'); seg7(q, n, cx - hh * .22, y0 + hh * .14, hh * .44, hh * .72, hh * .13, z + .0066, 'white'); [slab(q, circ(.012, 8, cx + k * cw * .3, y1 + .012), z, z + .010, 'metal') for k in (-1, 1)]
        for k in (-1, 1): face(q, circ(hh * .05, 10, 0, (y0 + y1) / 2 + k * hh * .14), z + .001, 'white')
        turn(g, q, r)
    return g
add('flipb', flip2(1.2, .5, .22, 3, 2, .1), [1.2, .5, .22]); add('scorestand', flip2(1.5, 1.2, .24, 7, 5, .52), [1.5, 1.2, .24])
def scorebd():
    """벽 점수판 2.6 x 1.3 (아래 끝이 원점)"""
    g = Geo(); face(g, rect(-1.27, .03, 1.27, 1.27), .008, 'screen'); frame4(g, -1.3, 0, 1.3, 1.3, .06, 0, .0155, 'post')
    for s, n, m in ((-1, 2, 'red'), (1, 3, 'mint')): seg7(g, n, s * .72 - .19, .36, .38, .62, .085, .0095, m); fan(g, star(.09, .5, 5, s * .72, 1.12) if s < 0 else heart(.08, s * .72, 1.12), .0095, 'yellow' if s < 0 else 'pink'); [face(g, circ(.028, 10, s * .72 + (k - 2) * .12, .2), .0095, 'yellow' if k < 3 else 'grey') for k in range(5)]
    for y in (.56, .78): face(g, circ(.05, 12, 0, y), .0095, 'yellow')
    for x in (-.2, 0, .2): face(g, circ(.035, 10, x, 1.12), .0095, 'orange' if x else 'white')
    return g
add('scorebd', scorebd(), [2.6, 1.3, 0])

# ---------- 객석 한 줄 2m 토막 ----------
def tier():
    g = Geo(); Z = .2875; face(g, rect(-1, .05, 1, .41), Z - .014, 'body'); face(g, rect(-1, 0, 1, .05), Z - .016, 'dark'); B(g, -1, .40, Z - .07, 1, .45, Z, 'post', .010, 'zxX'); flat(g, rect(-1, -Z, 1, Z - .06), .4405, 'top')
    for x in (-1, 1): B(g, x * .99 - .01, .05, Z - .014, x * .99 + .01, .41, Z - .003, 'post', .003, 'zyY')
    for i in range(4): c = -.75 + .5 * i; pad(g, c - .2, -.25, c + .2, .15, .4405, .4498, .05, 'seat' if i % 2 else 'seat2', .004)
    return g
add('tier', tier(), [2, .45, .575])

# ---------- 무대: 앞판, 막, 연단 ----------
def stagef():
    """무대 앞판 1.55 x 1 (벽 장식처럼 납작)"""
    g = Geo(); w = .775; face(g, rect(-w, .08, w, .94), .002, 'panel'); B(g, -w, 0, 0, w, .09, .014, 'post', .004, 'zxX'); B(g, -w, .91, 0, w, 1, .0155, 'post', .005, 'zxX')
    for x in (-w, w): B(g, x - (.035 if x > 0 else 0), .09, 0, x + (0 if x > 0 else .035), .91, .0135, 'post', .004, 'zyY' + ('X' if x > 0 else 'x'))
    slab(g, circ(.25, 24, 0, .5), .002, .009, 'post'); face(g, circ(.215, 24, 0, .5), .0096, 'back'); fan(g, star(.17, .52, 5, 0, .5), .0104, 'mark'); return g
add('stagef', stagef(), [1.55, 1, 0])
def folds(g, x0, x1, y0, y1, z, a, m, n=8, per=.2, back=False):
    """세로 주름이 진 천 한 장"""
    k = max(1, round((x1 - x0) / per * n)); X = [x0 + (x1 - x0) * i / k for i in range(k + 1)]; Q = [z + a * math.sin(2 * PI * x / per) for x in X]
    V = [(x, y0, q) for x, q in zip(X, Q)] + [(x, y1, q) for x, q in zip(X, Q)]; F = [[i, i + 1, k + 2 + i, k + 1 + i] for i in range(k)]; g.add(V, [f[::-1] for f in F] if back else F, m)
def drape():
    """벽에 드리운 막 1m 토막 1 x 3.3"""
    g = Geo(); folds(g, -.5, .5, .0, 3.3, .0075, .0062, 'velvet'); folds(g, -.5, .5, .05, .16, .0083, .0062, 'gold'); folds(g, -.5, .5, .20, .225, .0083, .0062, 'gold'); return g
add('drape', drape(), [1, 3.3, 0], 80)
def leg():
    """무대 옆 막 1.2 x 3.4 x 0.25"""
    g = Geo(); X, Z, a = .6, .125, .009
    for back in (False, True):
        for y0, y1, m, e in ((0, 3.4, 'velvet', 0), (.05, .18, 'gold', .0012), (.23, .26, 'gold', .0012)): folds(g, -X, X, y0, y1, -(Z - a - .002 + e) if back else Z - a - .002 + e, a, m, 8, .2, back)
    for s in (-1, 1): z0 = Z - a - .002; P = [(s * X, 0, -z0), (s * X, 0, z0), (s * X, 3.4, z0), (s * X, 3.4, -z0)]; g.poly(P[::-1] if s > 0 else P, 'velvet')
    return g
add('leg', leg(), [1.2, 3.4, .25], 80)
def valance():
    """무대 위 물결 막 2 x 0.8 x 0.12 (꼭대기가 y 0)"""
    g = Geo(); n = 48; Z, a = .06, .010
    for back in (False, True):
        X = [-1 + 2 * i / n for i in range(n + 1)]; zz = [(Z - a - .001 + a * math.sin(2 * PI * x / .25)) * (-1 if back else 1) for x in X]; low = [-.54 - .22 * math.sin(PI * (((x + 1) * 2) % 1.0 if i < n else 1)) for i, x in enumerate(X)]; e = .0012 * (-1 if back else 1)
        for up_, dn, m, o in (([0] * (n + 1), low, 'velvet', 0), ([l + .085 for l in low], [l + .0 for l in low], 'gold', e)):
            V = [(x, d, z + o) for x, d, z in zip(X, dn, zz)] + [(x, u, z + o) for x, u, z in zip(X, up_, zz)]; F = [[i, i + 1, n + 2 + i, n + 1 + i] for i in range(n)]; g.add(V, [f[::-1] for f in F] if back else F, m)
    return g
add('valance', valance(), [2, .8, .12], 80)
def podium():
    """연단 0.9 x 1.1 x 0.6. 앞(+z)이 객석 쪽"""
    g = Geo(); carcass(g, .9, 1.1, .6, .06, .014, .06, .05, top=1.03); B(g, -.45, 1.03, -.3, .45, 1.1, .3, 'top', .016)
    slab(g, circ(.21, 24, 0, .54), .285, .293, 'post'); face(g, circ(.18, 24, 0, .54), .2936, 'back'); fan(g, star(.145, .52, 5, 0, .54), .2944, 'mark')
    tube(g, [(.14, 1.1, -.12), (.13, 1.22, -.13), (.08, 1.30, -.17), (.02, 1.33, -.21)], .009, 6, 'dark'); ball(g, (.0, 1.335, -.225), .026, .026, .034, 'dark', 8, 6); lathe(g, [(.05, 1.1), (.045, 1.112), (.01, 1.118)], 12, 'dark', True, (.14, -.12)); return g
add('podium', podium(), [.9, 1.1, .6])
def banner(k):
    """현수막 2m 토막 2 x 0.8: 글자 대신 그림"""
    g = Geo(); face(g, rect(-1, .1, 1, .76), .006, 'body'); B(g, -1, .74, 0, 1, .8, .014, 'post', .004, 'zxX')
    for i in range(8): slab(g, [(-1 + .25 * i, .13)] + arc(.125, PI, 2 * PI, 6, -.875 + .25 * i, .12) + [(-.75 + .25 * i, .13)], .0, .0085 if i % 2 else .0075, 'scA' if i % 2 else 'scB')
    for x, q in ((-.5, k), (.5, k + 1)):
        slab(g, circ(.235, 24, x, .43), .006, .0105, 'white'); z = .0112
        if q % 4 == 0: fan(g, star(.18, .52, 5, x, .425), z, 'yellow')
        if q % 4 == 1: face(g, circ(.165, 20, x, .43), z, 'orange'); [line(g, L, .014, z + .0006, 'ink') for L in ([(x - .165, .43), (x + .165, .43)], [(x, .265), (x, .595)], [(x - .115 + .07 * math.cos(t), .43 + .165 * math.sin(t)) for t in (lerp(-1.1, 1.1, i / 8) for i in range(9))], [(x + .115 - .07 * math.cos(t), .43 + .165 * math.sin(t)) for t in (lerp(-1.1, 1.1, i / 8) for i in range(9))])]
        if q % 4 == 2: fan(g, heart(.16, x, .44), z, 'red', (x, .44))
        if q % 4 == 3: [face(g, circ(.062, 12, x + .095 * math.cos(t), .43 + .095 * math.sin(t)), z + .0001 * i, 'pink') for i, t in enumerate(HP + 2 * PI * i / 5 for i in range(5))]; face(g, circ(.06, 12, x, .43), z + .001, 'yellow')
    return g
add('banner0', banner(0), [2, .8, 0]); add('banner1', banner(2), [2, .8, 0])
def garland():
    """줄에 단 세모 깃발 5m (양 끝이 y 0)"""
    g = Geo(); L, n, sag = 5., 14, .32; f = lambda x: -sag * (1 - (2 * x / L) ** 2); tube(g, [(-L / 2 + L * i / 12, f(-L / 2 + L * i / 12), 0) for i in range(13)], .008, 4, 'white')
    for i in range(n):
        c = -L / 2 + L * (i + .5) / n; a, b = c - .15, c + .15; P = [(a, f(a), 0), (b, f(b), 0), (c, f(c) - .36, 0)]; m = 'b%d' % ((i * 3) % 7); g.poly([(x, y, .002) for x, y, _ in (P[0], P[2], P[1])], m); g.poly([(x, y, -.002) for x, y, _ in (P[0], P[1], P[2])], m)
    return g
add('garland', garland(), [5, .7, .02])
def truss():
    """지붕 틀 5m 토막 5 x 0.4 x 0.2 (꼭대기가 y 0)"""
    g = Geo(); B(g, -2.5, -.07, -.1, 2.5, 0, .1, 'truss', .01, 'YxX'); B(g, -2.5, -.40, -.08, 2.5, -.32, .08, 'truss', .01, 'xX'); n = 10
    for i in range(n): x = -2.5 + 5 * i / n; a, b = ((x, -.33), (x + 5 / n, -.06)) if i % 2 else ((x, -.06), (x + 5 / n, -.33)); d = Vector((b[0] - a[0], b[1] - a[1])).normalized(); u = (-d.y * .022, d.x * .022); P = [(a[0] + u[0], a[1] + u[1]), (a[0] - u[0], a[1] - u[1]), (b[0] - u[0], b[1] - u[1]), (b[0] + u[0], b[1] + u[1])]; P = P if area(P) > 0 else P[::-1]; g.strip([(x, y, -.03) for x, y in P], [(x, y, .03) for x, y in P], 'truss2'); face(g, P, .03, 'truss2'); g.poly([(x, y, -.03) for x, y in P[::-1]], 'truss2')
    return g
add('truss', truss(), [5, .4, .2])

# ---------- 대기실과 방송실 ----------
def chairs(n, h):
    """쌓아 둔 의자 0.5 x h x 0.52: 바퀴 판 위에 n 개"""
    g = Geo(); B(g, -.25, 0, -.26, .25, .40, .26, 'body', .014); s = (h - .72) / max(1, n - 1)
    for x in (-1, 1):
        for z in (-1, 1): B(g, x * .235 - .016, 0, z * .245 - .016, x * .235 + .016, .41, z * .245 + .016, 'post', .005, 'y')
    for k in range(n): y = .42 + s * k; q = .13 * k / max(1, n - 1); m = 'seat' if k % 2 else 'seat2'; B(g, -.248, y, -.255, .248, y + min(.042, s - .008), .09 + q, m, .012); B(g, -.24, y + .03, .09 + q, .24, y + .30, .125 + q, m, .012)
    return g
add('chairs', chairs(6, .95), [.5, .95, .52]); add('chairs2', chairs(13, 1.6), [.5, 1.6, .52])
def mirror(w, h, bulbs=True):
    g = Geo(); X = w / 2; face(g, rect(-X + .06, .06, X - .06, h - .06), .006, 'mir'); frame4(g, -X, 0, X, h, .08, 0, .0135, 'post')
    if bulbs:
        n = max(2, round(w / .3)); [slab(g, circ(.026, 10, -X + .04 + (w - .08) * i / n, h - .04), .0135, .0162, 'lampf') for i in range(n + 1)]; k = max(2, round(h / .3)); [slab(g, circ(.026, 10, s * (X - .04), .04 + (h - .08) * i / k), .0135, .0162, 'lampf') for s in (-1, 1) for i in range(k)]
    return g
add('mirror', mirror(3, 1.4), [3, 1.4, 0]); add('mirror2', mirror(1.2, .8, False), [1.2, .8, 0])
def rack():
    """무대 옷걸이 2.6 x 1.7 x 0.6"""
    g = Geo(); R = random.Random(8); B(g, -1.3, .0, -.3, 1.3, .06, .3, 'post', .012); B(g, -1.285, .06, -.285, 1.285, .30, .285, 'body', 0, 'yY'); B(g, -1.3, .28, -.3, 1.3, .34, .3, 'post', .012)
    n = 18; w = 2.56 / n
    for i in range(n):
        x = -1.28 + w * (i + .5); m = ('b0', 'b2', 'b1', 'b4', 'b3', 'b6', 'b5')[(i * 3) % 7]; m = 'body2' if i in (0, n - 1) else m; y0 = .36 + R.uniform(0, .10); a = w / 2 - .003; z = .286 - (0 if i in (0, n - 1) else R.uniform(0, .012))
        P = [(-z, y0), (z, y0), (z * .97, 1.20), (z, 1.36), (.12, 1.50), (-.12, 1.50), (-z, 1.36), (-z * .97, 1.20)]
        A, D = [(x - a, y, q) for q, y in P], [(x + a, y, q) for q, y in P]; g.add(A + D, [[j, (j + 1) % 8, 8 + (j + 1) % 8, 8 + j][::-1] for j in range(8)], m); g.poly(D[::-1], m); g.poly(A, m)
        tube(g, [(x, 1.49, 0), (x, 1.62, 0)], .008, 5, 'metal')
        if i % 3 == 1: g.add([(x - a, .80, z + .0006), (x + a, .80, z + .0006), (x + a, .87, z + .0006), (x - a, .87, z + .0006)], [[0, 1, 2, 3]], 'white')
    tube(g, [(-1.27, 1.63, 0), (1.27, 1.63, 0)], .02, 8, 'metal')
    for x in (-1.28, 1.28): B(g, x - .02, .3, -.03, x + .02, 1.7, .03, 'post', .008)
    return g
add('rack', rack(), [2.6, 1.7, .6])
def crate():
    """나무 상자 1.2 x 1.2 x 1.2"""
    g = Geo(); h = .6; w = .1; B(g, -h + .018, .018, -h + .018, h - .018, 1.182, h - .018, 'crate', 0)
    for r in range(4):
        q = Geo(); B(q, -h, 0, h - .02, h, w, h, 'edge', .008, 'z'); B(q, -h, 1.2 - w, h - .02, h, 1.2, h, 'edge', .008, 'z'); B(q, -h, w, h - .02, -h + w, 1.2 - w, h, 'edge', .008, 'zyY'); B(q, h - w, w, h - .02, h, 1.2 - w, h, 'edge', .008, 'zyY')
        d = .5 * 2 ** .5 * w * .9; P = [(-h + w, w + d), (-h + w, w), (-h + w + d, w), (h - w, 1.2 - w - d), (h - w, 1.2 - w), (h - w - d, 1.2 - w)]; slab(q, P if area(P) > 0 else P[::-1], h - .02, h - .004, 'edge'); turn(g, q, r)
    for y in (1.18, 0): 
        for x0, z0, x1, z1 in ((-h, -h, h, -h + w), (-h, h - w, h, h), (-h, -h + w, -h + w, h - w), (h - w, -h + w, h, h - w)): B(g, x0, y, z0, x1, y + .02, z1, 'edge', .006, 'y' if y else 'Y')
    return g
add('crate', crate(), [1.2, 1.2, 1.2])
def amp():
    """방송 기계 0.6 x 1.9 x 0.6"""
    g = Geo(); R = random.Random(4); B(g, -.3, .06, -.3, .3, 1.9, .284, 'pbody', .012, 'y'); B(g, -.28, 0, -.28, .28, .06, .26, 'dark', 0, 'yY'); face(g, rect(-.29, .07, .29, 1.89), .2846, 'dark')
    for k in range(7):
        y = .09 + k * .256; m = 'ub' if k % 2 else 'ua'; B(g, -.28, y, .284, .28, y + .236, .2965, m, .007, 'z'); z = .2970; t = (0, 1, 2, 3, 1, 0, 2)[k]
        for x in (-.258, .258): slab(g, circ(.009, 7, x, y + .118), .2965, .2990, 'metal')
        if t == 0: [(slab(g, circ(.034, 14, x, y + .125), .2965, .3005, 'dark'), face(g, rect(x - .004, y + .125, x + .004, y + .155), .3012, 'white')) for x in (-.17, -.057, .057, .17)]
        if t == 1: [(face(g, rect(x - .09, y + .06, x + .09, y + .19), z, 'cream'), line(g, [(x, y + .07), (x + R.uniform(-.05, .05), y + .165)], .008, z + .0006, 'red')) for x in (-.115, .115)]
        if t == 2: [face(g, circ(.0125, 8, -.2 + .04 * i, y + .09 + .055 * j), z, ('mint', 'yellow', 'red', 'white')[R.randrange(4)]) for i in range(11) for j in range(2)]
        if t == 3: [face(g, rect(-.2, y + .05 + .03 * i, .2, y + .064 + .03 * i), z, 'dark') for i in range(5)]
    return g
add('amp', amp(), [.6, 1.9, .6])
def speaker():
    """큰 스피커 0.9 x 1.3 x 0.7"""
    g = Geo(); B(g, -.45, 0, -.35, .45, 1.3, .335, 'spk', .02, 'y'); B(g, -.41, .05, .335, .41, 1.25, .343, 'dark', .006, 'z')
    for y, r in ((.43, .32), (.99, .17)):
        slab(g, circ(r, 26, 0, y), .343, .3495, 'metal'); face(g, circ(r * .86, 26, 0, y), .3500, 'dark'); [face(g, circ(r * q, 24, 0, y), .3503 + .0003 * i, m) for i, (q, m) in enumerate(((.74, 'grey'), (.62, 'dark'), (.34, 'metal'), (.26, 'grey')))]
    for x in (-.36, .36):
        for y in (.1, 1.2): slab(g, circ(.016, 8, x, y), .343, .348, 'metal')
    return g
add('speaker', speaker(), [.9, 1.3, .7])
def mixer():
    """소리 조정 탁자 2.6 x 0.95 x 0.9"""
    g = Geo(); carcass(g, 2.6, .95, .9, .07, .015, .06, .05, top=.89); B(g, -1.3, .89, -.45, 1.3, .938, .45, 'post', .014); n = 16; w = 2.4 / n; R = random.Random(2)
    for i in range(n):
        x = -1.2 + w * (i + .5); flat(g, rect(x - w / 2 + .004, -.37, x + w / 2 - .004, .39), .9386, 'ub' if i % 2 else 'ua'); flat(g, rect(x - .008, .02, x + .008, .34), .9392, 'dark'); z = .06 + R.random() * .22; B(g, x - .032, .9386, z - .02, x + .032, .95, z + .02, 'white', .003, 'y')
        for k, m in enumerate(('red', 'yellow', 'mint')): lathe(g, [(.028, .9386), (.024, .95)], 8, m, True, (x, -.30 + .095 * k))
    return g
add('mixer', mixer(), [2.6, .95, .9])
def rcase():
    """바퀴 달린 장비 상자 1.2 x 0.5 x 0.6"""
    g = Geo(); B(g, -.585, .015, -.285, .585, .485, .285, 'body', 0, 'y'); X, H, Z, w = .6, .5, .3, .045
    for z in (-1, 1):
        for y0, y1 in ((0, w), (.30, .335), (H - w, H)): B(g, -X, y0, z * (Z - .01) - .01, X, y1, z * (Z - .01) + .01, 'metal', .004)
        for x in (-X, X - w): B(g, x, w, z * (Z - .01) - .01, x + w, H - w, z * (Z - .01) + .01, 'metal', .004, 'yY')
    for x in (-1, 1):
        for y0, y1 in ((0, w), (.30, .335), (H - w, H)): B(g, x * (X - .01) - .01, y0, -Z + .02, x * (X - .01) + .01, y1, Z - .02, 'metal', .004, 'zZ')
        B(g, x * .3 - .05, .26, Z - .004, x * .3 + .05, .37, Z + .008, 'dark', .004, 'z')
    for x in (-X, X - w): B(g, x, H - .02, -Z + .02, x + w, H, Z - .02, 'metal', .004, 'yzZ')
    return g
add('rcase', rcase(), [1.2, .5, .6])

# ---------- 교사실 ----------
def wboard():
    """흰 칠판 2.6 x 1.2 (아래 끝이 원점): 달력 칸과 자석 종이"""
    g = Geo(); face(g, rect(-1.27, .03, 1.27, 1.17), .006, 'whiteb'); frame4(g, -1.3, 0, 1.3, 1.2, .05, 0, .0135, 'post'); z = .0068
    for i in range(7): face(g, rect(-1.12 + i * .2, .98, -.95 + i * .2, 1.06), z, 'red' if i == 0 else 'blue' if i == 6 else 'mint')
    for j in range(4):
        for i in range(7): line(g, rect(-1.12 + i * .2, .20 + j * .19, -.95 + i * .2, .36 + j * .19), .008, z, 'inkl', True)
    for i, j, m in ((1, 3, 'yellow'), (4, 2, 'pink'), (2, 1, 'orange'), (5, 0, 'green'), (3, 3, 'purple')): face(g, circ(.045, 12, -1.035 + i * .2, .28 + j * .19), z + .0006, m)
    for x, y, m, k in ((.55, .78, 'yellow', 'red'), (.95, .84, 'white', 'blue'), (.62, .36, 'mint', 'orange'), (1.0, .4, 'pink', 'green')): B(g, x - .15, y - .18, .006, x + .15, y + .18, .0095, m, .001, 'z'); [face(g, rect(x - .1, y + .05 - q * .06, x + .1 - (.08 if q == 2 else 0), y + .07 - q * .06), .0099, 'ink') for q in range(3)]; slab(g, circ(.022, 10, x, y + .14), .0095, .0145, k)
    B(g, -.4, .0, .006, .4, .055, .0155, 'post', .004, 'z'); return g
add('wboard', wboard(), [2.6, 1.2, 0])
def sofa():
    """소파 앉는 곳 2.2 x 0.42 x 0.9. 앞이 +z"""
    g = Geo(); B(g, -1.08, 0, -.43, 1.08, .06, .43, 'dark', 0, 'yY'); B(g, -1.1, .05, -.45, 1.1, .24, .45, 'body', .03)
    for a, b in ((-1.1, -.004), (.004, 1.1)): pad(g, a, -.45, b, .45, .235, .42, .05, 'body', .05, 'top', 3); line_ = [sring(a - .0015, -.4515, b + .0015, .4515, .05, y) for y in (.318, .338)]; g.strip(*line_, 'pipe')
    return g
add('sofa', sofa(), [2.2, .42, .9])
def sofab():
    """소파 등받이 2.2 x 0.45 x 0.26"""
    g = Geo()
    for a, b in ((-1.1, -.004), (.004, 1.1)): B(g, a, 0, -.13, b, .45, .13, 'body', .05)
    for x in (-.55, .55): slab(g, circ(.026, 10, x, .24), .128, .136, 'pipe')
    return g
add('sofab', sofab(), [2.2, .45, .26])
def filecab():
    """서류함 0.5 x 1.3 x 0.6"""
    g = Geo(); B(g, -.25, .04, -.3, .25, 1.3, .284, 'case', .008, 'y'); B(g, -.24, 0, -.29, .24, .04, .26, 'dark', 0, 'yY')
    for k in range(4): y = .055 + k * .308; m = 'doorA' if k % 2 else 'doorB'; B(g, -.238, y, .284, .238, y + .296, .297, m, .008, 'z'); B(g, -.09, y + .19, .297, .09, y + .255, .3005, 'white', .002, 'z'); face(g, rect(-.065, y + .215, .04, y + .23), .3012, 'inkl'); B(g, -.07, y + .10, .297, .07, y + .125, .311, 'metal', .005, 'z')
    return g
add('filecab', filecab(), [.5, 1.3, .6])

# ---------- 화장실 ----------
def stallp(w, h=1.9):
    """화장실 칸막이 w x 1.9 x 0.06"""
    g = Geo(); X = w / 2; B(g, -X, 0, -.03, X, .08, .03, 'metal', .004, 'y'); B(g, -X, .08, -.024, X, h, .024, 'body', 0, 'yzZ')
    for r in (0, 2): q = Geo(); face(q, rect(-X, .08, X, h), .024, 'body'); frame4(q, -X, .08, X, h, .05, .02, .03, 'post'); turn(g, q, r)
    for x in (-X, X): P = [(x, .08, -.03), (x, .08, .03), (x, h, .03), (x, h, -.03)]; g.poly(P[::-1] if x > 0 else P, 'post')
    B(g, -X, h - .02, -.03, X, h, .03, 'post', .004, 'y'); return g
add('stallp', stallp(1.3), [1.3, 1.9, .06]); add('stallf', stallp(.36), [.36, 1.9, .06])
def stalld():
    """열어 둔 칸막이 문 0.76 x 1.7 (벽 장식처럼 납작)"""
    g = Geo(); frame4(g, -.38, 0, .38, 1.7, .06, 0, .013, 'post'); face(g, rect(-.33, .05, .33, 1.65), .009, 'body2'); slab(g, circ(.035, 12, .27, .85), .009, .0135, 'metal'); face(g, circ(.022, 10, .27, .85), .0141, 'red'); return g
add('stalld', stalld(), [.76, 1.7, 0])
def wc(w=1.44):
    """변기 붙박이 1.44 x 0.45 x 0.6"""
    g = Geo(); X = w / 2; B(g, -X, 0, -.3, X, .41, .285, 'tile', 0, 'yYz'); B(g, -X, .40, -.3, X, .445, .3, 'white', .012, 'yz'); P = lambda k, y: [(k * .2 * math.copysign(abs(math.cos(a)) ** .8, math.cos(a)), y, .02 + k * .245 * math.sin(a)) for a in (2 * PI * i / 22 for i in range(22))][::-1]
    stack(g, [P(1.04, .445), P(1.04, .452), P(1, .458)], ['edge2', 'edge2'], 'seat'); B(g, -.13, .445, -.29, .13, .455, -.24, 'metal', .003, 'y')
    q = [(-.17, .0), (.17, .0), (.2, .39), (-.2, .39)]; slab(g, q, .28, .2965, 'white'); return g
add('wc', wc(), [1.44, .45, .6])
def basin():
    """세면대 1.6 x 0.85 x 0.5"""
    g = Geo(); B(g, -.785, .06, -.25, .785, .76, .235, 'body', 0, 'yYz'); B(g, -.76, 0, -.25, .76, .06, .2, 'dark', 0, 'yYz'); B(g, -.8, .74, -.25, .8, .84, .25, 'white', .016, 'z')
    for s in (-1, 1):
        a, b = sorted((s * .02, s * .76)); B(g, a, .09, .235, b, .72, .246, 'body2', .006, 'z'); slab(g, circ(.018, 10, s * .08, .6), .246, .258, 'metal'); cx = s * .4
        E = lambda k, y: [(cx + k * .27 * math.cos(t), y, .04 + k * .15 * math.sin(t)) for t in (2 * PI * i / 20 for i in range(20))][::-1]; stack(g, [E(1.06, .84), E(1.0, .848)], ['metal']); g.poly(E(1, .8482), 'bowl'); g.poly(E(.72, .8486), 'bowl2'); g.poly(E(.13, .849), 'metal')
        tube(g, [(cx, .84, -.17), (cx, .93, -.17), (cx, .95, -.12), (cx, .925, -.06)], .014, 8, 'metal'); B(g, cx + .13, .84, -.2, cx + .19, .93, -.14, 'pink' if s < 0 else 'mint', .012, 'y')
    return g
add('basin', basin(), [1.6, .85, .5])

# ---------- 창고 ----------
def ftable():
    """접어 세운 탁자 1.8 x 1.2 x 0.24"""
    g = Geo(); B(g, -.9, .0, -.12, .9, 1.2, .02, 'post', .014); B(g, -.86, .04, .02, .86, 1.16, .104, 'body', .01, 'z')
    for s in (-1, 1): tube(g, [(s * .72, .1, .109), (s * .72, 1.06, .109)], .010, 6, 'metal'); tube(g, [(s * .3, .1, .109), (s * .3, 1.06, .109)], .010, 6, 'metal'); tube(g, [(s * .3, 1.06, .109), (s * .72, 1.06, .109)], .010, 6, 'metal'); tube(g, [(s * .3, .1, .109), (s * .72, .1, .109)], .010, 6, 'metal')
    return g
add('ftable', ftable(), [1.8, 1.2, .24])
def can():
    """페인트 통 0.4 x 0.45 x 0.4"""
    g = Geo(); lathe(g, [(.17, 0), (.182, .008), (.182, .03)], 18, 'metal', False); lathe(g, [(.18, .03), (.18, .38)], 18, 'body', False); lathe(g, [(.184, .38), (.19, .39), (.19, .43), (.182, .44), (.165, .44), (.165, .425)], 18, 'metal', False); lathe(g, [(.165, .425), (.02, .428)], 18, 'paintc', True)
    P = []
    for i in range(19): a = 2 * PI * i / 18; P.append((a, .30 - .05 * (abs(math.sin(a * 2.5)) ** .7) - (.05 if i in (4, 11) else 0)))
    for (a, y), (b, y2) in zip(P, P[1:]): r = .1815; g.poly([(r * math.sin(a), y, r * math.cos(a)), (r * math.sin(b), y2, r * math.cos(b)), (r * math.sin(b), .38, r * math.cos(b)), (r * math.sin(a), .38, r * math.cos(a))], 'paintc')
    tube(g, [(.19 * math.cos(t), .40 - .10 * math.sin(t), .19 * .28 + .14 * math.sin(t)) for t in (PI * i / 8 for i in range(9))], .006, 5, 'metal'); return g
add('can', can(), [.38, .44, .38], 50, {'body': around(.18)})

# ---------- 방 표시, 큰 표 ----------
def sign2(kind):
    g = Geo(); slab(g, circ(.19, 24), 0, .010, 'post'); face(g, circ(.165, 24), .0106, 'back'); z = .0114; f = lambda P, m, i=0: face(g, P, z + .0005 * i, m); h = lambda P, m, i=0, c=None: fan(g, P, z + .0005 * i, m, c)
    if kind == 'ball': f(circ(.115, 20), 'orange'); [line(g, L, .012, z + .0006, 'ink') for L in ([(-.115, 0), (.115, 0)], [(0, -.115), (0, .115)], [(-.08 + .05 * math.cos(t), .115 * math.sin(t)) for t in (lerp(-1.1, 1.1, i / 6) for i in range(7))], [(.08 - .05 * math.cos(t), .115 * math.sin(t)) for t in (lerp(-1.1, 1.1, i / 6) for i in range(7))])]
    if kind == 'mat': [f(rr(-.11, y, .11, y + .055, .02), m) for y, m in ((-.09, 'blue'), (-.028, 'red'), (.034, 'green'))]
    if kind == 'box': f(rect(-.1, -.1, .1, .07), 'wood'); f(rect(-.115, .05, .115, .1), 'woodD', 1); line(g, [(-.1, -.1), (.1, .05)], .02, z + .0006, 'woodD')
    if kind in ('man', 'woman'):
        m = 'blue' if kind == 'man' else 'red'; f(circ(.038, 14, 0, .095), m)
        h([(-.05, .045), (.05, .045), (.05, -.04), (.032, -.04), (.032, -.13), (.004, -.13), (.004, -.05), (-.004, -.05), (-.004, -.13), (-.032, -.13), (-.032, -.04), (-.05, -.04)] if kind == 'man' else [(-.035, .045), (.035, .045), (.085, -.065), (.036, -.065), (.036, -.13), (-.036, -.13), (-.036, -.065), (-.085, -.065)], m, 0, (0, 0.01))
    if kind == 'mask': f(circ(.1, 18, 0, .01, 1.05), 'yellow'); [f(circ(.017, 9, s * .037, .03, 1.3), 'ink', 1) for s in (-1, 1)]; f(arc(.055, PI, 2 * PI, 9, 0, -.01), 'red', 1)
    if kind == 'mic': f(circ(.05, 14, 0, .055, 1.35), 'grey'); line(g, arc(.075, PI, 2 * PI, 10, 0, .035), .014, z, 'ink'); f(rect(-.008, -.09, .008, -.035), 'ink'); f(rect(-.05, -.105, .05, -.088), 'ink')
    if kind == 'cup': f(rr(-.075, -.085, .045, .03, .02), 'red'); line(g, arc(.036, -HP, HP, 8, .045, -.02), .016, z, 'red'); [line(g, [(x, .045), (x + .012, .07), (x - .006, .095), (x + .006, .12)], .011, z, 'grey') for x in (-.045, -.005)]
    return g
for k in ('ball', 'mat', 'box', 'man', 'woman', 'mask', 'mic', 'cup'): add('sign_' + k, sign2(k), [.38, .38, 0])
def emblem():
    """큰 별 표 1.6 x 1.6 (가운데가 원점)"""
    g = Geo()
    for i in range(16): a = 2 * PI * i / 16; slab(g, circ(.13, 12, .67 * math.cos(a), .67 * math.sin(a)), 0, .004 + .0004 * (i % 2), 'scA' if i % 2 else 'scB')
    slab(g, circ(.67, 40), 0, .0075, 'post'); face(g, circ(.6, 40), .0082, 'body'); fan(g, star(.47, .5), .0095, 'gold'); fan(g, star(.36, .5), .0104, 'yellow'); return g
add('emblem', emblem(), [1.6, 1.6, 0])
def court():
    """농구 코트의 흰 줄 (바닥에 까는 납작한 줄). 28 x 15"""
    g = Geo(); w = .05; y = .0062
    def ln(P, closed=False):
        P = [Vector(p) for p in P]; n = len(P); L, R = [], []
        for i, p in enumerate(P): a, b = P[(i - 1) % n] if closed or i else p, P[(i + 1) % n] if closed or i < n - 1 else p; t = (b - a).normalized(); L.append((p.x + t.y * w / 2, y, p.y - t.x * w / 2)); R.append((p.x - t.y * w / 2, y, p.y + t.x * w / 2))
        for i in range(n if closed else n - 1): j = (i + 1) % n; q = [L[i], R[i], R[j], L[j]]; u = (Vector(q[1]) - Vector(q[0])).cross(Vector(q[2]) - Vector(q[0])); g.poly(q if u.y > 0 else q[::-1], 'white')
    X, Z = 14, 7.5; ln([(-X, -Z), (X, -Z)]); ln([(X, Z), (-X, Z)]); ln([(-X, Z), (-X, -Z)]); ln([(X, -Z), (X, Z)]); ln([(0, -Z), (0, Z)]); ln(circ(1.8, 40), True)
    for s in (-1, 1):
        ln([(s * X, -2.45), (s * 8.2, -2.45), (s * 8.2, 2.45), (s * X, 2.45)]); ln([(s * (8.2 - 1.8 * math.cos(t)), 1.8 * math.sin(t)) for t in (lerp(-HP, HP, i / 18) for i in range(19))])
        cx, r = 12.425, 6.75; t0 = math.asin(6.6 / r); ln([(s * X, -6.6)] + [(s * (cx - r * math.cos(t)), r * math.sin(t)) for t in (lerp(-t0, t0, i / 44) for i in range(45))] + [(s * X, 6.6)])
    return g
add('court', court(), [28, .01, 15])
def disc_(r, n=40): g = Geo(); flat(g, [(r * math.cos(2 * PI * i / n), r * math.sin(2 * PI * i / n)) for i in range(n)], .0048, 'body'); return g
add('disc18', disc_(1.8), [3.6, .01, 3.6])
