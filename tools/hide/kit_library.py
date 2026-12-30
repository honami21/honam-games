# -*- coding: utf-8 -*-
# 색칠 숨바꼭질: 도서관에 놓는 물건 (build_kit.py 가 읽어 들인다. 규칙은 그 파일의 머리말과 같다)

# ---------- 책장 ----------
def cover(g, x, y, z, w, h, m, k):
    """앞표지가 보이게 세워 둔 그림책"""
    B(g, x - w / 2, y, z - .02, x + w / 2, y + h, z, m, .003, 'zy'); c = (x, y + h * .46); q = z + .0008; r = w * .33
    if k == 0: fan(g, star(r, .5, 5, *c), q, 'yellow' if m != 'b1' else 'red')
    if k == 1: fan(g, heart(r * .95, *c), q, 'white', c)
    if k == 2: face(g, circ(r, 14, *c), q, 'cream'); [face(g, circ(r * .14, 6, c[0] + s * r * .4, c[1] + r * .15), q + .0006, 'ink') for s in (-1, 1)]; line(g, [(c[0] + r * .5 * math.cos(a), c[1] + r * .5 * math.sin(a)) for a in (lerp(1.2 * PI, 1.8 * PI, i / 5) for i in range(6))], r * .16, q + .0006, 'ink')
    if k == 3: fan(g, [(c[0] - r, c[1] - r * .7), (c[0] + r, c[1] - r * .7), (c[0], c[1] + r)], q, 'green', (c[0], c[1] - r * .2)); face(g, rect(c[0] - r * .16, c[1] - r * 1.05, c[0] + r * .16, c[1] - r * .7), q, 'brown')
    if k == 4: [face(g, circ(r * .36, 8, c[0] + r * .5 * math.cos(a), c[1] + r * .5 * math.sin(a)), q + .0001 * i, 'pink' if m != 'b6' else 'white') for i, a in enumerate(2 * PI * i / 5 for i in range(5))]; face(g, circ(r * .3, 8, *c), q + .001, 'yellow')
    face(g, rect(x - w * .36, y + h * .84, x + w * .36, y + h * .92), q, 'white')
def books(g, R, x0, x1, y0, hh, Z, gap=.05):
    """한 칸에 꽂은 책들: 책등이 앞면에서 1~2cm 안쪽"""
    x, last = x0, -1
    while x < x1 - .035:
        w = R.choice((.05, .062, .075, .09, .105)); c = R.randrange(8)
        while c == last: c = R.randrange(8)
        last = c; w = min(w, x1 - x); top = y0 + hh * R.uniform(.70, .94); z1 = Z - R.uniform(.008, .02)
        if R.random() < gap and x1 - x > .15: x += .05; continue
        B(g, x + .001, y0, Z - .07, x + w - .001, top, z1, 'b%d' % c, 0, 'yz'); k = R.randrange(3); l = 'cream' if c != 7 else 'red'
        if k == 0: face(g, rect(x + .008, y0 + (top - y0) * .62, x + w - .008, y0 + (top - y0) * .82), z1 + .0007, l)
        elif k == 1: [face(g, rect(x + .003, y0 + (top - y0) * v, x + w - .003, y0 + (top - y0) * (v + .05)), z1 + .0007, l) for v in (.14, .80)]
        x += w
def bside(g, R, rows, h, Z, v):
    """책장 한쪽 면 (앞이 +z, 1m)"""
    t = .032; ch = (h - .06 - t) / rows; B(g, -.5, 0, 0, .5, .06, Z - .02, 'dark', 0, 'yYzxX'); face(g, rect(-.5, .06, .5, h), Z - .075, 'dark')
    for k in range(rows + 1): y = .06 + k * ch; B(g, -.5, y, 0, .5, y + t, Z, 'post', .006, 'zxX')
    for x in (-.5, .475): B(g, x, .06, 0, x + .025, h, Z, 'post', .005, 'z' + ('x' if x < 0 else 'X'))
    for k in range(rows):
        y = .06 + k * ch + t; hh = ch - t; s = (k * 2 + v) % 7
        if s == 1 and rows > 3: [cover(g, -.355 + .2367 * i, y, Z - .012, .2, min(.29, hh * .82), 'b%d' % ((i * 3 + v * 2 + k) % 7), (i + v + k) % 5) for i in range(4)]
        elif s == 4: books(g, R, -.472, .06, y, hh, Z); [B(g, .10, y + i * .042, Z - .07, .42 - .02 * (i % 2), y + i * .042 + .040, Z - .012, 'b%d' % ((i * 2 + k + v) % 7), 0, 'z' + ('y' if i == 0 else '')) for i in range(4)]
        else: books(g, R, -.472, .472, y, hh, Z)
for v in range(3):
    g = Geo(); R = random.Random(41 + v)
    for r in (0, 2): q = Geo(); bside(q, R, 5, 2.2, .3, v * 2 + r); turn(g, q, r)
    add('lib%d' % v, g, [1, 2.2, .6])
for v in range(3):
    g = Geo(); q = Geo(); bside(q, random.Random(61 + v), 5, 2.2, .2, v * 3 + 1); turn(g, q, 0); add('libw%d' % v, g, [1, 2.2, .4])
for v in range(2):
    g = Geo(); q = Geo(); bside(q, random.Random(71 + v), 3, 1.4, .2, v * 3 + 1); turn(g, q, 0); add('libl%d' % v, g, [1, 1.4, .4])
def arch(v):
    """서고 선반 1m 토막 1 x 2.2 x 0.6: 서류 상자와 묶음철 (양쪽)"""
    g = Geo(); R = random.Random(81 + v); rows = 5; t = .032; ch = (2.2 - .06 - t) / rows; Z = .3
    for r in (0, 2):
        q = Geo(); B(q, -.5, 0, 0, .5, .06, Z - .02, 'dark', 0, 'yYzxX'); face(q, rect(-.5, .06, .5, 2.2), Z - .09, 'dark')
        for k in range(rows + 1): y = .06 + k * ch; B(q, -.5, y, 0, .5, y + t, Z, 'metal', .006, 'zxX')
        for x in (-.5, .47): B(q, x, .0, 0, x + .03, 2.2, Z, 'metal', .005, 'zy' + ('x' if x < 0 else 'X'))
        for k in range(rows):
            y = .06 + k * ch + t; hh = ch - t; s = (k + v + (r > 0)) % 3
            if s == 0:
                for i in range(3): x = -.312 + .312 * i; B(q, x - .148, y, Z - .085, x + .148, y + hh * .74, Z - .012, 'kraft', .006, 'yz'); B(q, x - .152, y + hh * .70, Z - .085, x + .152, y + hh * .86, Z - .006, 'kraft2', .006, 'z'); face(q, rect(x - .07, y + hh * .26, x + .07, y + hh * .5), Z - .0112, 'white'); face(q, rect(x - .05, y + hh * .36, x + .03, y + hh * .40), Z - .0106, 'inkl'); face(q, circ(.022, 8, x, y + hh * .6), Z - .0112, 'dark')
            else:
                c0 = R.randrange(7)
                for i in range(9): x = -.415 + .1035 * i; m = 'b%d' % ((c0 + (i // 3) * 2) % 7); B(q, x - .049, y, Z - .08, x + .049, y + hh * .88, Z - .010, m, .004, 'yz'); face(q, rect(x - .030, y + hh * .46, x + .030, y + hh * .76), Z - .0094, 'white'); face(q, circ(.017, 7, x, y + hh * .18), Z - .0094, 'dark')
        turn(g, q, r)
    return g
for v in range(2): add('arch%d' % v, arch(v), [1, 2.2, .6])

# ---------- 책상, 등, 컴퓨터 ----------
def rtable():
    """책 읽는 탁자 3 x 0.75 x 1.5"""
    g = Geo(); carcass(g, 3, .75, 1.5, .10, .02, .07, .05, top=.68); X, Z = 1.5, .75; pad(g, -X, -Z, X, Z, .68, .75, .08, 'top', .016)
    for s in (-1, 1):
        for x in (-.72, 0, .72): B(g, x - .03, .07, min(s * (Z - .002), s * (Z - .02)), x + .03, .68, max(s * (Z - .002), s * (Z - .02)), 'post', .006, 'yY' + ('z' if s > 0 else 'Z'))
    return g
add('rtable', rtable(), [3, .75, 1.5])
def rlamp():
    """탁자 등 0.5 x 0.42 x 0.22"""
    g = Geo(); lathe(g, [(.10, 0), (.10, .015), (.03, .03)], 16, 'gold', True); tube(g, [(0, .02, 0), (0, .32, 0)], .012, 8, 'gold'); P = arc(.115, 0, PI, 10, 0, .30)
    for x in (-1, 1): g.poly([(x * .25, y, z) for z, y in (P if x > 0 else P[::-1])][::-1], 'shade2')
    g.strip([(-.25, y, z) for z, y in P], [(.25, y, z) for z, y in P], 'shade'); n = len(P); g.f[-(n):] = [f[::-1] for f in g.f[-(n):]]; g.poly([(-.25, .30, .115), (-.25, .30, -.115), (.25, .30, -.115), (.25, .30, .115)], 'lampf'); return g
add('rlamp', rlamp(), [.5, .42, .22], 40)
def pc():
    """컴퓨터 0.56 x 0.46 x 0.3: 화면, 글자판, 마우스"""
    g = Geo(); B(g, -.11, 0, -.15, .11, .012, -.02, 'metal', .004, 'y'); B(g, -.025, .01, -.13, .025, .14, -.10, 'metal', .005, 'yY'); B(g, -.28, .12, -.115, .28, .46, -.075, 'ub', .010); face(g, rect(-.258, .142, .258, .438), -.0742, 'screen2'); z = -.0735
    face(g, rect(-.258, .142, .258, .20), z, 'leaf'); face(g, circ(.035, 12, .17, .37), z, 'yellow'); [face(g, circ(r, 10, x, y), z + .0004 * i, 'white') for i, (x, y, r) in enumerate(((-.14, .34, .026), (-.10, .355, .034), (-.06, .34, .026)))]; fan(g, [(-.03, .2), (.09, .2), (.03, .30)], z + .0004, 'green', (.03, .23))
    B(g, -.20, 0, .02, .12, .016, .13, 'white', .004, 'y'); [flat(g, rect(-.185 + .029 * i, .03 + .031 * j, -.185 + .029 * i + .023, .03 + .031 * j + .024), .0166, 'metal2') for i in range(10) for j in range(3)]; B(g, .17, 0, .04, .22, .022, .12, 'white', .008, 'y'); return g
add('pc', pc(), [.56, .46, .3])
def cdesk(w, em=True):
    """안내대 w x 1 x 0.9. 앞(+z)이 손님 쪽"""
    g = Geo(); X, Z = w / 2, .45; carcass(g, w, 1.0, .9, .08, .018, .08, .06, top=.93, back=False); B(g, -X, .93, -Z, X, 1.0, Z, 'top', .016); n = max(1, round(w / 1.0))
    for i in range(1, n): x = -X + w * i / n; B(g, x - .03, .08, Z - .018, x + .03, .93, Z - .002, 'post', .006, 'zyY')
    for i in range(n):
        x = -X + w * (i + .5) / n; slab(g, circ(.17, 20, x, .52), Z - .018, Z - .010, 'post'); face(g, circ(.145, 20, x, .52), Z - .0094, 'back'); z = Z - .0088
        if i % 2 == 0: [fan(g, [(x, .455), (x + s * .11, .47), (x + s * .11, .59), (x, .57)], z, 'white', (x + s * .055, .52)) for s in (-1, 1)]; line(g, [(x - .115, .458), (x, .44), (x + .115, .458)], .016, z + .0005, 'accent'); [line(g, [(x + s * .03, .50 + .025 * j), (x + s * .09, .51 + .025 * j)], .008, z + .0005, 'inkl') for s in (-1, 1) for j in range(3)]
        else: fan(g, star(.11, .52, 5, x, .52), z, 'mark')
        q = Geo(); [B(q, -w / n / 2 + .05, .12 + k * .27, Z - .016, w / n / 2 - .05, .36 + k * .27, Z - .003, 'drawer', .007, 'z') or B(q, -.08, .25 + k * .27, Z - .003, .08, .27 + k * .27, Z + .008, 'metal', .004, 'z') for k in range(3)]; turn(g, q, 2, x)
    return g
add('cdesk4', cdesk(4), [4, 1, .9]); add('cdesk3', cdesk(3), [3, 1, .9])
def bstack():
    """쌓아 둔 책 0.34 x 0.24 x 0.26"""
    g = Geo(); y = 0
    for i, (w, h, m) in enumerate(((.33, .05, 'b2'), (.30, .04, 'b0'), (.32, .045, 'b1'), (.27, .04, 'b3'), (.28, .05, 'b4'))): B(g, -w / 2 + .01 * (i % 2), y, -.12, w / 2, y + h, .12, m, .003, 'y'); B(g, -w / 2 + .01 * (i % 2) + .02, y + .006, -.1216, w / 2 + .0016, y + h - .006, .1185, 'white', 0, 'yYxz'); y += h
    return g
add('bstack', bstack(), [.34, .23, .26])
def bcart():
    """책 수레 1 x 0.95 x 0.5"""
    g = Geo(); X, Z, R = .5, .25, random.Random(9)
    for x in (-.42, .42):
        for z in (-.18, .18): wheel(g, x, z, .05, .04, 10)
    for x in (-X, X - .035): B(g, x, .10, -Z, x + .035, .95, Z, 'body', .012)
    for r in (0, 2):
        q = Geo(); face(q, rect(-X + .035, .14, X - .035, .90), Z - .085, 'dark')
        for y in (.10, .50, .90): B(q, -X + .035, y, 0, X - .035, y + .035, Z - (.0 if y < .9 else .0), 'post', .006, 'zxX')
        for y in (.135, .535): books(q, R, -X + .04, X - .04, y, .36, Z)
        turn(g, q, r)
    return g
add('bcart', bcart(), [1, .95, .5])
def magrack():
    """잡지 꽂이 1.2 x 1.4 x 0.4: 표지가 보이게 세 줄"""
    g = Geo(); X, Z = .6, .2; B(g, -X + .012, .05, -Z + .01, X - .012, 1.38, Z - .10, 'body', 0, 'y'); B(g, -X + .03, 0, -Z + .03, X - .03, .05, Z - .03, 'dark', 0, 'yY')
    for x in (-X, X - .04): B(g, x, .03, -Z, x + .04, 1.4, Z, 'post', .010, 'y')
    for k in range(3):
        y = .06 + k * .45; B(g, -X + .04, y, -Z + .02, X - .04, y + .035, Z, 'post', .008, 'zxX'); B(g, -X + .04, y + .035, Z - .02, X - .04, y + .10, Z - .002, 'top2', .005, 'xX')
        for i in range(4): cover(g, -.405 + .27 * i, y + .035, Z - .022, .225, .34, 'b%d' % ((i * 2 + k * 3) % 7), (i + k * 2) % 5)
    B(g, -X, 1.36, -Z, X, 1.4, Z, 'post', .010); return g
add('magrack', magrack(), [1.2, 1.4, .4])

# ---------- 이야기방 ----------
def puppet():
    """인형극 무대 1.9 x 1.9 x 0.8"""
    g = Geo(); X, Z, H = .95, .4, 1.9; B(g, -X + .014, .05, -Z + .012, X - .014, H - .05, .05, 'body', 0, 'yYZ')
    for s in (-1, 1): B(g, min(s * (X - .014), s * (X - .26)), .05, .0, max(s * (X - .014), s * (X - .26)), H - .05, Z - .014, 'body', 0, 'yY')
    for x in (-X, X - .06):
        for z in (-Z, Z - .06): B(g, x, 0, z, x + .06, H, z + .06, 'post', .010, 'yY')
    B(g, -X, H - .07, -Z, X, H, Z, 'post', .012); B(g, -X + .06, .03, .02, X - .06, .80, Z - .012, 'body2', 0, 'zy'); B(g, -X + .03, .78, -.1, X - .03, .86, Z, 'top', .012, ''); face(g, rect(-X + .25, .86, X - .25, H - .07), .055, 'space')
    B(g, -X + .06, 1.52, Z - .10, X - .06, H - .07, Z - .012, 'velvet', 0, 'z'); n = 10; w = (2 * X - .12) / n
    for i in range(n): c = -X + .06 + w * (i + .5); slab(g, [(c - w / 2, 1.53)] + arc(w / 2, PI, 2 * PI, 6, c, 1.53, .9) + [(c + w / 2, 1.53)], Z - .02, Z - (.004 if i % 2 else .007), 'gold' if i % 2 else 'red')
    for s in (-1, 1): folds(g, min(s * .69, s * .44), max(s * .69, s * .44), .86, 1.55, Z - .06, .012, 'velvet', 8, .1)
    fan(g, star(.13, .52, 5, 0, 1.70), Z - .010, 'yellow'); slab(g, circ(.20, 20, 0, .44), Z - .012, Z - .004, 'post'); face(g, circ(.17, 20, 0, .44), Z - .0034, 'back'); fan(g, heart(.12, 0, .45), Z - .0026, 'red', (0, .45))
    # 손 인형: 토끼와 곰
    for x, m, m2, ear in ((-.18, 'white', 'pink', 1), (.20, 'wood', 'cream', 0)):
        lathe(g, [(.085, .86), (.05, 1.03)], 10, 'blue' if ear else 'red', False, (x, .22)); ball(g, (x, 1.11, .22), .092, .088, .08, m, 14, 9)
        for s in (-1, 1): (tube(g, [(x + s * .035, 1.17, .22), (x + s * .05, 1.34, .215)], .021, 7, m) if ear else ball(g, (x + s * .068, 1.18, .22), .034, .034, .022, m, 9, 6)); face(g, circ(.011, 8, x + s * .032, 1.125), .2985, 'ink'); ball(g, (x + s * .095, .985, .25), .026, .026, .026, m, 7, 5)
        ball(g, (x, 1.088, .290), .030, .022, .016, m2, 8, 6); face(g, circ(.009, 7, x, 1.096), .3085, 'ink')
    [fan(g, star(r, .48, 5, x, y), .0565, 'yellow') for x, y, r in ((-.5, 1.36, .045), (.02, 1.42, .035), (.5, 1.25, .04), (-.42, 1.05, .03), (.52, .98, .03))]; return g
add('puppet', puppet(), [1.9, 1.9, .8])
def worm():
    """책 읽는 애벌레 벽 그림 3 x 1.1 (아래 끝이 원점)"""
    g = Geo(); z = .004; C = [(-1.15, .34, .26), (-.72, .46, .27), (-.28, .40, .27), (.16, .46, .27), (.60, .40, .27)]
    for i, (x, y, r) in enumerate(C):
        [line(g, [(x + s * .08, y - r + .03), (x + s * .10, y - r - .07)], .035, .0035, 'ink') for s in (-1, 1)]; slab(g, circ(r, 24, x, y), 0, z + .0012 * i, ('leaf', 'yellow', 'orange', 'pink', 'blue')[i]); face(g, circ(r * .62, 20, x, y), z + .0012 * i + .0005, ('leaf2', 'cream', 'yellow', 'white', 'sky')[i])
    slab(g, circ(.36, 28, 1.08, .62), 0, .0125, 'leaf'); q = .0132; [(fan(g, circ(.058, 12, 1.08 + s * .12, .68, 1.2), q, 'ink'), face(g, circ(.018, 8, 1.08 + s * .12 + .018, .71), q + .0006, 'white'), face(g, circ(.045, 10, 1.08 + s * .22, .56), q, 'pink')) for s in (-1, 1)]
    line(g, [(1.08 + .10 * math.cos(a), .58 + .08 * math.sin(a)) for a in (lerp(1.1 * PI, 1.9 * PI, i / 8) for i in range(9))], .022, q, 'ink'); [(line(g, [(1.08 + s * .12, .93), (1.08 + s * .18, 1.05)], .022, .004, 'ink'), slab(g, circ(.04, 10, 1.08 + s * .185, 1.06), 0, .006, 'red')) for s in (-1, 1)]
    for s in (-1, 1): fan(g, [(1.08, .16), (1.08 + s * .30, .20), (1.08 + s * .30, .42), (1.08, .37)], .0140, 'white', (1.08 + s * .15, .29)); [line(g, [(1.08 + s * .05, .22 + .045 * j), (1.08 + s * .25, .245 + .045 * j)], .012, .0146, 'inkl') for j in range(3)]
    line(g, [(.77, .175), (1.08, .135), (1.39, .175)], .03, .0150, 'red'); return g
add('worm', worm(), [3, 1.1, 0])
def abc():
    """그림 카드 줄 3 x 0.5 (아래 끝이 원점): 동물 얼굴 여섯"""
    g = Geo()
    for i, (m, ear, bg) in enumerate((('orange', 't', 'sky'), ('white', 'l', 'pink'), ('wood', 'r', 'mint'), ('grey', 't', 'yellow'), ('yellow', 'c', 'blue'), ('pink', 't', 'cream'))):
        x = -1.25 + .5 * i; B(g, x - .22, .03, 0, x + .22, .47, .005, bg, .002, 'z'); z = .0056; y = .22
        for s in (-1, 1):
            if ear == 't': fan(g, [(x + s * .13, y + .05), (x + s * .115, y + .185), (x + s * .03, y + .115)], z, m)
            if ear == 'l': fan(g, circ(.034, 10, x + s * .055, y + .155, 2.4), z, m); fan(g, circ(.017, 8, x + s * .055, y + .155, 2.8), z + .0006, 'pink')
            if ear == 'r': face(g, circ(.052, 10, x + s * .105, y + .10), z, m)
        if ear == 'c': [fan(g, circ(.022, 7, x + d, y + .15, 1.6), z, 'red') for d in (-.03, 0, .03)]
        face(g, circ(.135, 20, x, y, .9), z + .0008, m); [face(g, circ(.016, 8, x + s * .05, y + .02), z + .0016, 'ink') for s in (-1, 1)]
        if ear == 'c': fan(g, [(x - .03, y - .015), (x + .03, y - .015), (x, y - .06)], z + .0016, 'orange')
        else: face(g, circ(.045, 10, x, y - .045, .75), z + .0014, 'cream'); face(g, circ(.014, 7, x, y - .03), z + .0022, 'ink')
    line(g, [(-1.5, .485), (1.5, .485)], .012, .002, 'woodD'); return g
add('abc', abc(), [3, .5, 0])
def hsign(k):
    """천장에 매단 분류 표지 1.3 x 0.45 x 0.05 (꼭대기가 y 0)"""
    g = Geo(); [tube(g, [(x, 0, 0), (x, -.12, 0)], .008, 5, 'metal') for x in (-.5, .5)]; B(g, -.65, -.47, -.025, .65, -.12, .025, 'body', .014)
    for r in (0, 2):
        q = Geo(); z = .0258
        for i, x in enumerate((-.42, 0, .42)):
            slab(q, circ(.135, 18, x, -.295), .025, .0275, 'white'); u = .0282; j = (k * 3 + i) % 6; c = (x, -.295)
            if j == 0: fan(q, star(.1, .5, 5, *c), u, 'yellow')
            if j == 1: fan(q, [(x - .1, -.36), (x + .1, -.36), (x, -.21)], u, 'green', (x, -.32)); face(q, rect(x - .015, -.40, x + .015, -.36), u, 'brown')
            if j == 2: face(q, circ(.09, 16, *c), u, 'blue'); face(q, circ(.035, 8, x - .02, -.27), u + .0006, 'green'); face(q, circ(.026, 8, x + .035, -.32), u + .0006, 'green')
            if j == 3: fan(q, heart(.085, *c), u, 'red', c)
            if j == 4: fan(q, circ(.075, 12, x - .015, -.295, .62), u, 'orange'); fan(q, [(x + .05, -.295), (x + .105, -.25), (x + .105, -.34)], u, 'orange'); face(q, circ(.011, 6, x - .05, -.283), u + .0006, 'ink')
            if j == 5: face(q, circ(.03, 9, x - .035, -.35, .8), u, 'purple'); face(q, circ(.03, 9, x + .05, -.335, .8), u, 'purple'); line(q, [(x - .01, -.35), (x - .01, -.235), (x + .075, -.22), (x + .075, -.335)], .014, u, 'purple')
        turn(g, q, r)
    return g
for k in range(2): add('hsign%d' % k, hsign(k), [1.3, .47, .05])
