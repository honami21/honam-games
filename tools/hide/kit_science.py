# -*- coding: utf-8 -*-
# 색칠 숨바꼭질: 과학실에 놓는 물건 (build_kit.py 가 읽어 들인다. 규칙은 그 파일의 머리말과 같다)

# ---------- 작은 실험 도구 (다른 모형 안에 넣는다. y 는 놓인 바닥) ----------
LN = 12                                                                      # 병과 플라스크의 둘레를 나누는 수 (많이 놓는 선반은 줄인다)
def jar(g, x, y, z, r, h, m, lid_='woodD', tag=True):
    """이름표 붙은 유리병"""
    lathe(g, [(r * .92, y), (r, y + .01), (r, y + h * .74), (r * .86, y + h * .82)], LN, m, False, (x, z)); lathe(g, [(r * .92, y + h * .82), (r * .92, y + h * .97), (r * .8, y + h)], LN, lid_, True, (x, z))
    if tag: L = [(x + (r + .0012) * math.sin(a), z + (r + .0012) * math.cos(a)) for a in (lerp(-.7, .7, i / 3) for i in range(4))]; [g.poly([(a[0], y + h * .22, a[1]), (b[0], y + h * .22, b[1]), (b[0], y + h * .52, b[1]), (a[0], y + h * .52, a[1])], 'white') for a, b in zip(L, L[1:])]
def flask(g, x, y, z, s, m):
    """세모 플라스크: 아래에 색 물"""
    lathe(g, [(.42 * s, y), (.46 * s, y + .05 * s), (.27 * s, y + .52 * s)], LN, m, False, (x, z)); lathe(g, [(.27 * s, y + .52 * s), (.13 * s, y + .80 * s), (.13 * s, y + 1.06 * s)], LN, 'vial', False, (x, z)); lathe(g, [(.17 * s, y + 1.06 * s), (.17 * s, y + 1.12 * s)], LN - 2, 'white', True, (x, z))
def rflask(g, x, y, z, s, m):
    """둥근 플라스크"""
    lathe(g, [(.24 * s, y), (.26 * s, y + .06 * s)], LN - 2, 'woodD', True, (x, z)); P = [(.40 * s * math.sin(a), y + .44 * s - .40 * s * math.cos(a)) for a in (PI * i / 9 for i in range(1, 9))]; lathe(g, P[:5], LN, m, False, (x, z)); lathe(g, P[4:] + [(.12 * s, y + .86 * s), (.12 * s, y + 1.08 * s)], LN, 'vial', False, (x, z)); lathe(g, [(.16 * s, y + 1.08 * s), (.16 * s, y + 1.14 * s)], LN - 2, 'white', True, (x, z))
def beaker(g, x, y, z, r, h, m, fill=.62):
    """비커"""
    lathe(g, [(r * .95, y), (r, y + .008), (r, y + h * fill)], LN, m, False, (x, z)); lathe(g, [(r, y + h * fill), (r, y + h * .94), (r * 1.08, y + h)], LN, 'vial', False, (x, z)); flat(g, [(x + r * 1.05 * math.cos(a), z + r * 1.05 * math.sin(a)) for a in (2 * PI * i / LN for i in range(LN))], y + h * .97, 'vial2')
def tubes(g, x, y, z, n, MS, s=1.):
    """시험관 꽂이"""
    w = n * .058 * s + .03; B(g, x - w / 2, y, z - .04, x + w / 2, y + .02, z + .04, 'woodD', .004, 'y'); B(g, x - w / 2, y + .10 * s, z - .035, x + w / 2, y + .118 * s, z + .035, 'wood', .004)
    for a in (-1, 1): B(g, x + a * (w / 2 - .008) - .008, y + .02, z - .03, x + a * (w / 2 - .008) + .008, y + .10 * s, z + .03, 'woodD', .003, 'yY')
    for i in range(n): c = x - w / 2 + .015 + .058 * s * (i + .5); lathe(g, [(.008, y + .024), (.019 * s, y + .04), (.019 * s, y + .12 * s)], max(6, LN - 5), MS[i % len(MS)], False, (c, z)); lathe(g, [(.019 * s, y + .12 * s), (.019 * s, y + .19 * s)], max(6, LN - 5), 'vial', True, (c, z))
def rock(g, x, y, z, r, m, sd=1):
    """각진 돌"""
    R = random.Random(sd); V = [(x + r * R.uniform(.8, 1.05) * math.cos(a) * q, y + yy * r, z + r * R.uniform(.8, 1.0) * math.sin(a) * q) for yy, q in ((0, .85), (.55, 1.), (1.1, .62)) for a in (2 * PI * i / 7 + yy for i in range(7))]; n = 7
    g.add(V + [(x, y + 1.32 * r, z)], [[j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n] for j in range(2) for i in range(n)] + [[2 * n + i, 3 * n, 2 * n + (i + 1) % n] for i in range(n)], m)
def magnet(g, x, y, z, s):
    """말굽자석"""
    for a, b, m in ((0, PI, 'red'),):
        P, Q = arc(.5 * s, a, b, 12, x, y + .5 * s), arc(.24 * s, b, a, 12, x, y + .5 * s); g.add([(p[0], p[1], z) for p in P] + [(p[0], p[1], z) for p in Q[::-1]], [[i, i + 1, 13 + i + 1, 13 + i] for i in range(12)], m)
        g.strip([(p[0], p[1], z - .05) for p in P], [(p[0], p[1], z) for p in P], m)
    for a in (-1, 1): B(g, x + a * .37 * s - .13 * s, y + .18 * s, z - .05, x + a * .37 * s + .13 * s, y + .5 * s, z, 'red', .002, 'zY'); B(g, x + a * .37 * s - .13 * s, y, z - .05, x + a * .37 * s + .13 * s, y + .18 * s, z, 'white', .002, 'zY')
def micro(g, x, y, z, s=1., r=0):
    """현미경 (높이 0.34)"""
    q = Geo(); B(q, -.075, 0, -.10, .075, .03, .10, 'ub', .008, 'y'); B(q, -.03, .03, -.095, .03, .20, -.055, 'ub', .010, 'y'); B(q, -.06, .095, -.06, .06, .11, .07, 'dark', .004); tube(q, [(0, .20, -.075), (0, .25, -.05), (0, .245, .0)], .022, 8, 'ub')
    tube(q, [(0, .135, .035), (0, .30, -.012)], .022, 10, 'steel'); tube(q, [(0, .285, -.008), (0, .34, -.024)], .027, 10, 'dark'); lathe(q, [(.03, .03), (.03, .038)], 10, 'yellow', True, (0, .03)); [tube(q, [(a * .03, .13, -.075), (a * .055, .13, -.075)], .02, 8, 'gold') for a in (-1, 1)]
    c, n = math.cos(HP * r), math.sin(HP * r); g.add([((a * c + d * n) * s + x, b * s + y, (-a * n + d * c) * s + z) for a, b, d in q.v], q.f, q.m)
def bfly(g, x, y, z, s, m, m2):
    """나비 표본"""
    for a in (-1, 1): fan(g, [(x + a * s * p, y + s * q) for p, q in ((.06, .05), (.5, .62), (.92, .60), (.95, .2), (.5, -.02), (.06, 0))], z, m); fan(g, [(x + a * s * p, y + s * q) for p, q in ((.06, -.02), (.55, -.05), (.68, -.38), (.42, -.62), (.12, -.3))], z, m2); face(g, circ(.1 * s, 8, x + a * s * .68, y + s * .38), z + .0006, 'white')
    face(g, circ(.07 * s, 8, x, y, 5.), z + .0008, 'ink')

def sign3(kind):
    """방 표시: 둥근 나무판에 그림 하나 (글자 없음)"""
    g = Geo(); slab(g, circ(.19, 24), 0, .010, 'post'); face(g, circ(.165, 24), .0106, 'back'); z = .0114; u = .0006
    if kind == 'flask': fan(g, [(-.035, .11), (.035, .11), (.035, .03), (.105, -.10), (-.105, -.10), (-.035, .03)], z, 'white', (0, -.03)); fan(g, [(-.062, -.02), (.062, -.02), (.105, -.10), (-.105, -.10)], z + u, 'green'); line(g, [(-.05, .115), (.05, .115)], .02, z + u, 'ink'); [face(g, circ(r, 8, x, y), z + 2 * u, 'white') for x, y, r in ((-.02, -.06, .014), (.03, -.045, .010))]
    if kind == 'micro': line(g, [(-.07, -.10), (.09, -.10)], .03, z, 'ink'); line(g, [(.02, -.09), (.075, -.02), (.05, .06)], .028, z + u, 'blue'); line(g, [(-.045, -.03), (.02, .10)], .05, z + 2 * u, 'red'); line(g, [(-.09, -.045), (.02, -.045)], .018, z + u, 'ink')
    if kind == 'tool': face(g, rect(-.12, -.10, .12, .035), z, 'orange'); face(g, rect(-.12, .02, .12, .05), z + u, 'red'); line(g, [(-.05, .05), (-.05, .10), (.05, .10), (.05, .05)], .022, z, 'ink'); face(g, rect(-.025, -.045, .025, .0), z + 2 * u, 'yellow')
    if kind == 'book': [fan(g, [(0, -.075), (s * .125, -.055), (s * .125, .085), (0, .06)], z, 'white', (s * .06, 0)) for s in (-1, 1)]; line(g, [(-.13, -.07), (0, -.09), (.13, -.07)], .018, z + u, 'blue'); [line(g, [(s * .03, y), (s * .10, y + .012)], .010, z + u, 'inkl') for s in (-1, 1) for y in (-.03, 0, .03)]
    if kind == 'tent': fan(g, [(-.13, -.09), (.13, -.09), (0, .12)], z, 'red', (0, -.02)); fan(g, [(-.05, -.09), (.05, -.09), (0, .06)], z + u, 'ink', (0, -.04)); [fan(g, [(s * .075, -.09), (s * .10, -.09), (0, .12)], z + u, 'white', (s * .05, -.03)) for s in (-1, 1)]
    if kind == 'folder': face(g, rect(-.12, -.09, .12, .05), z, 'yellow'); face(g, rect(-.12, .05, -.02, .08), z, 'yellow'); face(g, rect(-.10, -.02, .10, .10), z + u, 'white'); face(g, rect(-.12, -.09, .12, .025), z + 2 * u, 'orange')
    if kind == 'trophy': fan(g, [(-.075, .10), (.075, .10), (.06, .0), (.02, -.035), (-.02, -.035), (-.06, .0)], z, 'gold', (0, .04)); [line(g, arc(.035, HP * s - .2, HP * s + PI + .2, 8, s * -.075 if False else (-.08 if s > 0 else .08), .05), .013, z, 'gold') for s in (1, -1)]; face(g, rect(-.012, -.075, .012, -.03), z, 'gold'); face(g, rect(-.055, -.105, .055, -.07), z, 'woodD'); fan(g, star(.03, .5, 5, 0, .05), z + u, 'white')
    if kind == 'star2': fan(g, star(.14, .52), z, 'gold'); face(g, circ(.05, 14), z + u, 'red')
    if kind == 'coin': face(g, circ(.12, 20), z, 'gold'); line(g, circ(.095, 20), .012, z + u, 'white', True); fan(g, star(.055, .5), z + u, 'white')
    return g
for k in ('flask', 'micro', 'tool', 'book', 'tent', 'folder', 'trophy', 'star2', 'coin'): add('sign_' + k, sign3(k), [.38, .38, 0])

# ---------- 실험대, 둥근 의자 ----------
def basin4(g, x0, z0, x1, z1, y, d=.16, e=.04):
    """개수대 안쪽"""
    O = lambda e, yy: [(x, yy, z) for x, z in ((x0 + e, z1 - e), (x1 - e, z1 - e), (x1 - e, z0 + e), (x0 + e, z0 + e))]; a, b = O(0, y), O(e, y - d); g.strip(b, a, 'steel2'); g.f[-4:] = [f[::-1] for f in g.f[-4:]]; g.poly(b, 'steel2'); cx, cz = (x0 + x1) / 2, (z0 + z1) / 2; flat(g, [(cx + .03 * math.cos(2 * PI * i / 10), cz + .03 * math.sin(2 * PI * i / 10)) for i in range(10)], y - d + .001, 'dark')
def faucet(g, x, y, z, dz, h=.26):
    """목이 긴 수도꼭지: (x, z) 에서 dz 쪽으로 굽는다"""
    s = 1 if dz > 0 else -1; lathe(g, [(.03, y), (.026, y + .02)], 10, 'metal', True, (x, z)); tube(g, [(x, y + .015, z), (x, y + h * .72, z), (x, y + h * .94, z + dz * .22), (x, y + h, z + dz * .5), (x, y + h * .94, z + dz * .8), (x, y + h * .78, z + dz)], .012, 8, 'metal')
    for a in (-1, 1): B(g, x + a * .055 - .03, y + .03, z - .009, x + a * .055 + .03, y + .045, z + .009, 'red' if a < 0 else 'blue', .004)
def labtable():
    """실험대 3.2 x 0.9 x 1.5. 오른쪽(+x) 끝이 개수대"""
    g = Geo(); carcass(g, 3.2, .9, 1.5, .08, .016, .08, .05, top=.84); X, Z = 1.6, .75
    for s in (-1, 1):
        q = Geo()
        for x in (-.52, .52): B(q, x - .035, .08, Z - .016, x + .035, .84, Z, 'post', .006, 'zyY')
        for k in range(3): B(q, -.47, .15 + k * .215, Z - .014, .47, .345 + k * .215, Z - .001, 'drawer', .007, 'z'); B(q, -.09, .26 + k * .215, Z - .001, .09, .28 + k * .215, Z + .010, 'metal', .004, 'z')
        turn(g, q, 0 if s > 0 else 2)
    B(g, -X, .84, -Z, 1.0, .90, Z, 'labtop', .014, 'X')
    for x0, z0, x1, z1 in ((1.0, -Z, X, -.34), (1.0, .34, X, Z), (1.0, -.34, 1.06, .34), (1.54, -.34, X, .34)): B(g, x0, .84, z0, x1, .90, z1, 'steel', .008, 'y')
    basin4(g, 1.06, -.34, 1.54, .34, .896); [faucet(g, 1.3, .90, s * .5, -s * .32) for s in (-1, 1)]; return g
add('labtable', labtable(), [3.2, .9, 1.5])
def stool():
    """둥근 의자 0.4 x 0.5 x 0.4"""
    g = Geo(); lathe(g, [(.165, 0), (.165, .04)], 18, 'dark', False); lathe(g, [(.18, .035), (.188, .05), (.188, .39)], 18, 'body', False); lathe(g, [(.188, .10), (.192, .105), (.192, .125), (.188, .13)], 18, 'post', False)
    lathe(g, [(.19, .385), (.2, .40), (.2, .46), (.19, .485), (.165, .50)], 18, 'seat', True); return g
add('stool', stool(), [.4, .5, .4], 50, {'body': around(.19)})

# ---------- 벽 쪽 실험 탁자 1.5m 토막 ----------
def lcount(k):
    """k 0: 문 두 짝, 1: 서랍, 2: 개수대"""
    g = Geo(); X, Z, H = .75, .35, .9; B(g, -X, 0, -Z, X, .08, Z - .05, 'dark', 0, 'yYzxX'); face(g, rect(-X, .08, X, .84), Z - .016, 'post')
    if k == 1:
        for x in (-.375, .375):
            for j, (y0, y1) in enumerate(((.10, .33), (.345, .575), (.59, .82))): B(g, x - .36, y0, Z - .016, x + .36, y1, Z - .002, 'body', .007, 'z'); B(g, x - .09, (y0 + y1) / 2 + .03, Z - .002, x + .09, (y0 + y1) / 2 + .05, Z + .010, 'metal', .004, 'z')
    else:
        for x in (-.375, .375): B(g, x - .36, .10, Z - .016, x + .36, .82, Z - .002, 'body', .008, 'z'); s = -1 if x > 0 else 1; B(g, x + s * .30 - .012, .52, Z - .002, x + s * .30 + .012, .70, Z + .010, 'metal', .004, 'z')
    if k == 2:
        for a, b in ((-X, -.46), (.46, X)): B(g, a, .84, -Z, b, H, Z, 'labtop', .012, 'zxX')
        for x0, z0, x1, z1 in ((-.46, .26, .46, Z), (-.46, -Z, .46, -.20), (-.46, -.20, -.40, .26), (.40, -.20, .46, .26)): B(g, x0, .84, z0, x1, H, z1, 'steel', .008, 'yz')
        basin4(g, -.40, -.20, .40, .26, .896); faucet(g, 0, H, -.27, .26, .30)
    else: B(g, -X, .84, -Z, X, H, Z, 'labtop', .012, 'zxX')
    return g
for k in range(3): add('lcount%d' % k, lcount(k), [1.5, .9, .7])

# ---------- 표본 유리장 1m 토막 ----------
def gcab(k):
    """1 x 2.1 x 0.6: 아래는 문, 위는 유리 안에 표본"""
    g = Geo(); X, Z, H = .5, .3, 2.1; B(g, -X, 0, -Z, X, .06, Z - .02, 'dark', 0, 'yYzxX'); face(g, rect(-X, .06, X, .72), Z - .016, 'post')
    for x in (-.25, .25): B(g, x - .235, .08, Z - .016, x + .235, .70, Z - .002, 'body', .008, 'z'); s = -1 if x > 0 else 1; B(g, x + s * .19 - .011, .44, Z - .002, x + s * .19 + .011, .60, Z + .010, 'metal', .004, 'z')
    face(g, rect(-X, .72, X, H - .04), .06, 'gback'); Y = (.72, 1.16, 1.60, H - .05)
    for i, y in enumerate(Y): B(g, -X, y, -Z, X, y + (.05 if i in (0, 3) else .03), Z if i in (0, 3) else Z - .04, 'post', .006, 'zxX')
    for x in (-X, X - .035, -.0175): B(g, x, .77, Z - .035, x + .035, H - .05, Z, 'post', .005, 'zyY'); 
    for x in (-X, X - .02): B(g, x, .77, .06, x + .02, H - .05, Z - .03, 'post', 0, 'zyYZ')
    for s in (-1, 1): B(g, s * .05 - .008, 1.33, Z, s * .05 + .008, 1.47, Z + .010, 'gold', .003, 'z')
    a, b, c = Y[0] + .05, Y[1] + .03, Y[2] + .03; z = .165; XS = (-.375, -.14, .14, .375)
    if k == 0:
        for x, m in zip(XS, ('orange', 'mint', 'pink', 'yellow')): jar(g, x, a, z, .085, .30, m)
        for i, (x, m) in enumerate(zip(XS, ('blue', 'red', 'green', 'purple'))): (flask if i % 2 else rflask)(g, x, b, z, .24, m)
        for i, (x, m) in enumerate(zip(XS, ('purple', 'gold', 'teal', 'red'))): rock(g, x, c + .02, z, .085, m, 3 + i); B(g, x - .09, c, z - .09, x + .09, c + .02, z + .09, 'woodD', .004, 'y')
    if k == 1:
        for x, m, m2 in ((-.25, 'orange', 'yellow'), (.25, 'blue', 'mint')): B(g, x - .19, a, .10, x + .19, a + .34, .13, 'woodD', .008, 'zy'); face(g, rect(x - .165, a + .025, x + .165, a + .315), .131, 'white'); bfly(g, x, a + .17, .132, .15, m, m2)
        for x in (-.3, .3): micro(g, x, b, z, 1.05)
        beaker(g, 0, b, z, .07, .2, 'pink'); tubes(g, -.27, c, z, 5, ('red', 'yellow', 'blue', 'green', 'purple'), 1.25); jar(g, .12, c, z, .075, .27, 'green'); jar(g, .35, c, z, .075, .27, 'sky')
    if k == 2:
        for i, x in enumerate(XS): lathe(g, [(.06, a), (.085, a + .12)], 12, 'potd' if i % 2 else 'pot', True, (x, z)); [fan(g, [(x + s * q * .1, a + .12 + p * .2) for q, p in ((0, 0), (.6, .35), (.9, .95), (.3, .75))], z + .01 * j, 'leaf' if j else 'leaf2') for j, s in enumerate((-1, 1))]; ball(g, (x, a + .30, z), .035, .035, .03, ('yellow', 'pink', 'red', 'white')[i], 8, 6)
        magnet(g, -.28, b + .03, z + .03, .26); beaker(g, .02, b, z, .075, .19, 'blue'); beaker(g, .30, b, z, .095, .26, 'yellow')
        for i, (x, m) in enumerate(((-.33, 'red'), (-.11, 'orange'), (.11, 'mint'), (.33, 'purple'))): jar(g, x, c, z, .085, .28, m)
    return g
for k in range(3): add('gcab%d' % k, gcab(k), [1, 2.1, .6])

# ---------- 뼈 모형 진열장, 지구본, 환기 장 ----------
def bones():
    """웃으며 손 흔드는 뼈 모형 0.9 x 1.9 x 0.4"""
    g = Geo(); X, H, Z = .45, 1.9, .2; B(g, -X + .015, .06, -Z + .012, X - .015, H - .05, .03, 'body', 0, 'yYZ'); B(g, -X, 0, -Z, X, .10, Z, 'post', .012, 'y'); B(g, -X, H - .07, -Z, X, H, Z, 'post', .012)
    for x in (-X, X - .05): B(g, x, .10, -Z, x + .05, H - .07, Z, 'post', .010, 'yY')
    for x in (-1, 1): B(g, min(x * (X - .012), x * (X - .06)), .10, .02, max(x * (X - .012), x * (X - .06)), H - .07, Z - .03, 'body', 0, 'yY')
    face(g, rect(-X + .05, .10, X - .05, H - .07), .03, 'bback'); w = 'bone'; z = .11
    def bone(p, q, r=.016): tube(g, [p, q], r, 7, w); [ball(g, e, r * 1.6, r * 1.5, r * 1.6, w, 7, 5) for e in (p, q)]
    ball(g, (0, 1.53, z), .15, .145, .07, w, 18, 12); B(g, -.085, 1.33, z - .05, .085, 1.44, z + .055, w, .03)
    for s in (-1, 1): fan(g, circ(.043, 14, s * .058, 1.525, 1.15), z + .0745, 'ink'); face(g, circ(.012, 8, s * .058 + .012, 1.545), z + .0752, 'white')
    fan(g, [(-.014, 1.445), (.014, 1.445), (0, 1.475)], z + .071, 'ink'); line(g, [(x, 1.385 - .016 * (1 - (x / .06) ** 2)) for x in (lerp(-.06, .06, i / 8) for i in range(9))], .009, z + .0556, 'ink'); [line(g, [(x, 1.36), (x, 1.40)], .005, z + .0558, 'ink') for x in (-.035, 0, .035)]
    tube(g, [(0, 1.33, z - .01), (0, .86, z - .01)], .022, 8, w); [ball(g, (0, 1.29 - i * .055, z), .034, .02, .03, w, 8, 5) for i in range(9)]
    for i, r in enumerate((.105, .135, .145, .13)): y = 1.24 - i * .075; tube(g, [(r * math.cos(t), y - .02 * math.sin(t) ** 2, z + .004 + .04 * math.sin(t)) for t in (lerp(-.35, PI + .35, j / 14) for j in range(15))], .013, 6, w)
    bone((-.17, 1.285, z), (.17, 1.285, z), .014); B(g, -.10, .80, z - .035, .10, .875, z + .035, w, .025); [ball(g, (s * .075, .80, z), .05, .05, .035, w, 10, 7) for s in (-1, 1)]
    for s in (-1, 1): bone((s * .075, .76, z), (s * .09, .47, z), .018); bone((s * .09, .45, z), (s * .085, .17, z), .015); B(g, s * .085 - .035 + s * .012, .10, z - .035, s * .085 + .035 + s * .012, .145, z + .075, w, .014, 'y')
    bone((-.19, 1.27, z), (-.235, 1.03, z), .014); bone((-.235, 1.02, z), (-.20, .80, z), .012); B(g, -.23, .70, z - .015, -.175, .785, z + .015, w, .012)
    bone((.19, 1.27, z), (.285, 1.12, z), .014); bone((.29, 1.12, z), (.285, 1.36, z), .012); B(g, .258, 1.375, z - .015, .312, 1.44, z + .015, w, .012); [tube(g, [(.262 + .016 * i, 1.43, z), (.246 + .027 * i, 1.505 - .008 * abs(i - 1.5), z)], .0075, 5, w) for i in range(4)]
    return g
add('bones', bones(), [.9, 1.9, .4])
def patch(g, lat, lon, a, m, c, R, sd, k=9, sy=1.):
    """공 위의 땅 모양 한 조각"""
    q = random.Random(sd); C = Vector((math.cos(lat) * math.sin(lon), math.sin(lat), math.cos(lat) * math.cos(lon))); u = C.cross(Vector((0, 1, 0))).normalized(); w = u.cross(C); ring = []
    rr_ = [a * q.uniform(.72, 1.18) for _ in range(k)]
    for f in (.55, 1.): ring.append([tuple(Vector(c) + (C + (u * math.cos(t) + w * (math.sin(t) * sy)) * math.tan(rr_[i] * f)).normalized() * (R + .0016)) for i, t in enumerate(2 * PI * i / k for i in range(k))])
    P = [tuple(Vector(c) + C * (R + .0016))] + ring[0] + ring[1]; F = [[0, 1 + (i + 1) % k, 1 + i] for i in range(k)] + [[1 + i, 1 + (i + 1) % k, 1 + k + (i + 1) % k, 1 + k + i] for i in range(k)]
    n = (Vector(P[2]) - Vector(P[1])).cross(Vector(P[0]) - Vector(P[1])); g.add(P, F if n.dot(C) < 0 else [f[::-1] for f in F], m)
def globe():
    """지구본 0.6 x 0.8 x 0.6"""
    g = Geo(); lathe(g, [(.2, 0), (.215, .02), (.2, .05), (.07, .08), (.045, .12), (.06, .16)], 20, 'woodD', True); c, R = (0, .47, 0), .25; ball(g, c, R, R, R, 'sea', 26, 16)
    for lat, lon, a, sd, sy in ((.75, .1, .42, 1, .7), (.05, .35, .34, 2, 1.3), (.6, 1.3, .55, 3, .7), (-.42, 2.1, .24, 4, .7), (.72, -1.75, .42, 5, .9), (-.25, -1.1, .3, 6, 1.4), (1.2, -.75, .2, 7, 1.), (.2, 1.5, .18, 8, 1.2)): patch(g, lat, lon, a, 'land', c, R, sd, 11, sy)
    patch(g, -1.45, 0, .3, 'white', c, R, 9); patch(g, 1.45, 0, .2, 'white', c, R, 10); T = [(0 + .282 * math.sin(a), .47 + .282 * math.cos(a)) for a in (lerp(.38, .38 + PI, i / 18) for i in range(19))]
    for (x0, y0), (x1, y1) in zip(T, T[1:]): pass
    tube(g, [(x, y, 0) for x, y in T], .013, 8, 'gold'); a = .38; [ball(g, (s * .268 * math.sin(a), .47 + s * .268 * math.cos(a), 0), .02, .02, .02, 'gold', 8, 6) for s in (-1, 1)]; tube(g, [(.02, .15, 0), (-.0, .19, 0)], .03, 8, 'gold'); return g
add('globe', globe(), [.6, .78, .6])
def hood():
    """환기 장 1.2 x 2 x 0.8"""
    g = Geo(); X, Z = .6, .4; B(g, -X + .012, .06, -Z + .012, X - .012, 1.96, .10, 'body', 0, 'yYZ'); B(g, -X + .05, 0, -Z + .05, X - .05, .06, Z - .05, 'dark', 0, 'yY')
    for s in (-1, 1): B(g, min(s * (X - .012), s * (X - .08)), .06, .08, max(s * (X - .012), s * (X - .08)), 1.96, Z - .014, 'body', 0, 'yY')
    for x in (-X, X - .06):
        for z in (-Z, Z - .06): B(g, x, 0, z, x + .06, 1.97, z + .06, 'post', .01, 'y')
    B(g, -X, 1.94, -Z, X, 2.0, Z, 'post', .012); B(g, -X, .84, -Z + .0, X, .90, Z, 'post', .010); face(g, rect(-X + .08, .9, X - .08, 1.5), .10, 'tile'); flat(g, rect(-X + .08, .1, X - .08, Z - .02), .9005, 'steel')
    for x in (-.28, .28): B(g, x - .255, .10, Z - .018, x + .255, .82, Z - .002, 'body2', .008, 'z'); s = -1 if x > 0 else 1; B(g, x + s * .20 - .011, .50, Z - .002, x + s * .20 + .011, .68, Z + .010, 'metal', .004, 'z')
    B(g, -X + .06, 1.44, Z - .03, X - .06, 1.94, Z - .004, 'body2', .008, 'z'); slab(g, circ(.15, 22, 0, 1.70), Z - .004, Z + .006, 'metal'); face(g, circ(.125, 22, 0, 1.70), Z + .0066, 'dark'); [fan(g, [(.02 * math.cos(a), 1.70 + .02 * math.sin(a)), (.115 * math.cos(a - .32), 1.70 + .115 * math.sin(a - .32)), (.115 * math.cos(a + .32), 1.70 + .115 * math.sin(a + .32))], Z + .0072, 'grey') for a in (2 * PI * i / 5 for i in range(5))]
    B(g, -X + .06, 1.40, Z - .022, X - .06, 1.445, Z - .002, 'metal', .005, 'z'); flask(g, -.25, .90, .26, .26, 'green'); rflask(g, .02, .90, .25, .26, 'pink'); beaker(g, .28, .90, .27, .085, .2, 'blue'); return g
add('hood', hood(), [1.2, 2, .8])

# ---------- 벽 그림 ----------
def periodic():
    """원소 표 2.8 x 1.5 (아래 끝이 원점)"""
    g = Geo(); face(g, rect(-1.36, .04, 1.36, 1.46), .005, 'paper'); B(g, -1.4, 1.44, 0, 1.4, 1.5, .0155, 'post', .004, 'z'); B(g, -1.4, 0, 0, 1.4, .06, .0155, 'post', .004, 'z'); c = .136; x0, y0 = -1.224, 1.36; z = .0066
    def cell(i, j, m): x, y = x0 + i * c, y0 - j * c; face(g, rect(x + .006, y - c + .006, x + c - .006, y - .006), z, m); face(g, circ(.022, 8, x + c / 2, y - c / 2 + .008), z + .0007, 'white')
    for j in range(7):
        for i in range(18):
            if (j == 0 and 0 < i < 17) or (j in (1, 2) and 1 < i < 12): continue
            cell(i, j, 'b0' if i == 0 else 'b5' if i == 1 else 'b1' if i < 12 else ('b3', 'b2', 'b4', 'b6', 'b2', 'b4')[i - 12] if i > 12 else 'b3')
    for j in (0, 1): [cell(i + 3, 7.3 + j, 'b6' if j else 'b4') for i in range(14)]
    return g
add('periodic', periodic(), [2.8, 1.5, 0])
def planets():
    """태양계 그림 2.6 x 1 (아래 끝이 원점)"""
    g = Geo(); W, H = 1.3, 1.; face(g, rect(-W + .03, .03, W - .03, H - .03), .006, 'space'); frame4(g, -W, 0, W, H, .05, 0, .0135, 'post'); z = .0068; R = random.Random(6)
    P = arc(.62, -.62, .62, 14, -W - .16 + .05, .5); P = [(max(-W + .05, x), y) for x, y in P]; fan(g, P + [(-W + .05, .5 + .34), (-W + .05, .5 - .34)][:0], z, 'orange', (-W + .06, .5)); fan(g, [(max(-W + .05, x), y) for x, y in arc(.52, -.55, .55, 14, -W - .16 + .05, .5)], z + .0007, 'yellow', (-W + .06, .5))
    for x, r, m in ((-.62, .05, 'grey'), (-.44, .075, 'orange'), (-.22, .085, 'blue'), (-.02, .065, 'red'), (.26, .17, 'wood2'), (.62, .13, 'yellow'), (.90, .09, 'sky'), (1.12, .085, 'purple')):
        face(g, circ(r, 20, x, .5), z + .001, m)
        if r == .17: [face(g, [(x + math.sqrt(max(0, r * r - d * d)) * s, .5 + d) for s, d in ((-1, y0), (1, y0), (1, y0 + .03), (-1, y0 + .03))], z + .0016, 'woodD') for y0 in (-.09, .0, .07)]
        if r == .13: line(g, [(x + .22 * math.cos(t), .5 + .055 * math.sin(t) + .04 * math.cos(t)) for t in (2 * PI * i / 24 for i in range(24))], .02, z + .0016, 'cream', True)
        if m == 'blue': [face(g, circ(q, 8, x + a, .5 + b), z + .0016, 'green') for a, b, q in ((-.03, .02, .03), (.035, -.02, .026))]
    for _ in range(26): x, y = R.uniform(-.8, 1.2), R.choice((R.uniform(.08, .28), R.uniform(.74, .92))); fan(g, star(R.uniform(.012, .026), .45, 4, x, y), z + .0004, 'white')
    return g
add('planets', planets(), [2.6, 1, 0])
def grow():
    """식물이 자라는 그림 2.6 x 1 (아래 끝이 원점)"""
    g = Geo(); W, H = 1.3, 1.; face(g, rect(-W + .03, .03, W - .03, H - .03), .006, 'skyp'); frame4(g, -W, 0, W, H, .05, 0, .0135, 'post'); z = .0068; face(g, rect(-W + .05, .05, W - .05, .30), z, 'soil'); face(g, rect(-W + .05, .30, W - .05, .33), z, 'leaf'); 
    def lf(x, y, s, a, m='leaf'): c, n = math.cos(a), math.sin(a); fan(g, [(x + (p * c - q * n) * s, y + (p * n + q * c) * s) for p, q in ((0, 0), (.35, .28), (.75, .24), (1, 0), (.75, -.24), (.35, -.28))], z + .0016, m)
    for k, x in enumerate((-.98, -.49, 0, .49, .98)):
        face(g, circ(.045, 10, x, .19, .75), z + .001, 'woodD' if k < 2 else 'brown')
        if k: line(g, [(x, .19), (x - .02, .11)], .012, z + .0012, 'cream'); line(g, [(x, .19), (x + .05, .10)], .010, z + .0012, 'cream'); line(g, [(x, .2), (x, .33 + .11 * k)], .018, z + .0012, 'leafd')
        for j in range(k): y = .36 + .1 * j; lf(x, y, .15, .5); lf(x, y, .15, PI - .5, 'leaf2')
        if k == 4: [face(g, circ(.055, 10, x + .075 * math.cos(a), .80 + .075 * math.sin(a)), z + .002 + .0001 * i, 'pink') for i, a in enumerate(2 * PI * i / 6 for i in range(6))]; face(g, circ(.05, 12, x, .80), z + .003, 'yellow')
        if k == 3: ball(g, (x, .70, z), .05, .06, .006, 'pink', 10, 6)
    fan(g, star(.11, .72, 10, -.98, .78), z, 'orange'); face(g, circ(.07, 16, -.98, .78), z + .0008, 'yellow'); return g
add('grow', grow(), [2.6, 1, 0])

# ---------- 준비실 ----------
def fridge():
    """냉장고 0.8 x 1.9 x 0.8"""
    g = Geo(); X, Z = .4, .4; B(g, -X, .06, -Z, X, 1.9, Z - .05, 'body', .02, 'y'); B(g, -X + .03, 0, -Z + .03, X - .03, .06, Z - .07, 'dark', 0, 'yY')
    for y0, y1 in ((.07, 1.20), (1.22, 1.895)): B(g, -X, y0, Z - .045, X, y1, Z, 'body2', .02, 'z')
    for y0, y1 in ((.86, 1.12), (1.30, 1.5)): B(g, -.33, y0, Z, -.30, y1, Z + .014, 'metal', .005, 'z')
    z = Z + .0006; [B(g, x - .055, y - .07, Z, x + .055, y + .07, Z + .003, m, .001, 'z') for x, y, m in ((.12, .92, 'white'), (.26, .80, 'yellow'), (.02, 1.56, 'mint'))]
    for x, y, m, q in ((.12, .985, 'red', 0), (.26, .865, 'blue', 0), (.02, 1.625, 'pink', 0), (-.10, .72, 'orange', 1), (.22, 1.70, 'red', 2)): slab(g, circ(.018, 10, x, y) if q == 0 else star(.04, .5, 5, x, y) if q == 1 else heart(.035, x, y), Z, Z + .008, m)
    return g
add('fridge', fridge(), [.8, 1.9, .8])
def cart():
    """실험 수레 1 x 0.9 x 0.6"""
    g = Geo(); X, Z = .5, .3
    for x in (-.42, .42):
        for z in (-.22, .22): wheel(g, x, z, .05, .04, 10)
    B(g, -X, .10, -Z, X, .15, Z, 'post', .010); B(g, -X + .014, .15, -Z + .014, X - .014, .84, Z - .014, 'body', 0, 'yY')
    for x in (-1, 1):
        for z in (-1, 1): B(g, x * (X - .02) - .02, .15, z * (Z - .02) - .02, x * (X - .02) + .02, .85, z * (Z - .02) + .02, 'post', .008, 'yY')
    B(g, -X, .84, -Z, X, .88, Z, 'post', .010); flat(g, rect(-X + .03, -Z + .03, X - .03, Z - .03), .8805, 'steel')
    for x0, z0, x1, z1 in ((-X, -Z, X, -Z + .025), (-X, Z - .025, X, Z), (-X, -Z + .025, -X + .025, Z - .025), (X - .025, -Z + .025, X, Z - .025)): B(g, x0, .87, z0, x1, .90, z1, 'post', .006, 'y')
    flask(g, -.28, .88, 0, .2, 'purple'); beaker(g, -.05, .88, -.05, .065, .15, 'green'); tubes(g, .24, .88, .03, 5, ('red', 'blue', 'yellow'), 1.0); return g
add('cart', cart(), [1, .9, .6])
def aqua():
    """어항 1.4 x 0.6 x 0.5"""
    g = Geo(); X, Z, H = .7, .25, .6; B(g, -X, 0, -Z, X, .05, Z, 'dark', .008, 'y'); B(g, -X + .008, .05, -Z + .008, X - .008, .13, Z - .008, 'gravel', 0, 'yY'); B(g, -X + .008, .13, -Z + .008, X - .008, .555, Z - .008, 'water', 0, 'yY')
    for x0, z0, x1, z1 in ((-X, -Z, X, -Z + .03), (-X, Z - .03, X, Z), (-X, -Z + .03, -X + .03, Z - .03), (X - .03, -Z + .03, X, Z - .03)): B(g, x0, .55, z0, x1, H, z1, 'dark', .006)
    flat(g, rect(-X + .03, -Z + .03, X - .03, Z - .03), .565, 'water')
    for r in (0, 2):
        q = Geo(); z = Z - .008
        def fish(x, y, s, m, m2, d=1): slab(q, circ(.09 * s, 14, x, y, .62), z, z + .006, m); fan(q, [(x - d * .075 * s, y), (x - d * .15 * s, y + .06 * s), (x - d * .125 * s, y), (x - d * .15 * s, y - .06 * s)], z + .004, m2, (x - d * .12 * s, y)); face(q, circ(.017 * s, 8, x + d * .045 * s, y + .015 * s), z + .0066, 'white'); face(q, circ(.009 * s, 7, x + d * .049 * s, y + .015 * s), z + .0072, 'ink'); face(q, rect(x - .012 * s, y - .045 * s, x + .008 * s, y + .045 * s), z + .0064, m2)
        fish(-.36, .40, 1.2, 'orange', 'white'); fish(.08, .27, 1.0, 'yellow', 'orange', -1); fish(.42, .42, 1.05, 'pink', 'red', -1)
        for x, h, m in ((-.58, .28, 'green'), (-.50, .20, 'mint'), (.22, .18, 'green'), (.60, .30, 'mint'), (.54, .2, 'green')): line(q, [(x + .02 * math.sin(i * 1.4), .12 + h * i / 7) for i in range(8)], .022, z + .003, m)
        for x, y, s in ((-.20, .46, .014), (-.17, .51, .010), (.27, .47, .012), (-.02, .36, .009)): face(q, circ(s, 8, x, y), z + .003, 'white')
        turn(g, q, r)
    return g
add('aqua', aqua(), [1.4, .6, .5])
def labset(k):
    """탁자 위 실험 도구 0.7 x 0.34 x 0.26"""
    g = Geo(); B(g, -.35, 0, -.13, .35, .012, .13, 'woodD', .004, 'y'); y = .012
    if k == 0: flask(g, -.22, y, 0, .27, 'green'); tubes(g, .05, y, .02, 4, ('red', 'yellow', 'blue', 'purple'), 1.25); beaker(g, .26, y, 0, .065, .16, 'orange')
    if k == 1: micro(g, -.2, y, 0, .95); jar(g, .02, y, 0, .06, .2, 'pink'); rflask(g, .22, y, 0, .25, 'blue')
    if k == 2: beaker(g, -.24, y, 0, .075, .2, 'yellow'); [tube(g, [(a, y, b), (a * .75, y + .16, b * .75)], .007, 5, 'metal') for a, b in ((-.07, -.07), (.07, -.07), (0, .08))]; lathe(g, [(.075, y + .16), (.075, y + .168)], 14, 'metal', True); lathe(g, [(.035, y), (.035, y + .05), (.012, y + .06)], 10, 'red', True); ball(g, (0, y + .10, 0), .018, .035, .018, 'orange', 8, 6); flask(g, 0, y + .168, 0, .14, 'purple'); flask(g, .24, y, 0, .24, 'red')
    return g
for k in range(3): add('labset%d' % k, labset(k), [.7, .34, .26])

# ---------- 실험 도구 선반 (양쪽에서 보는 1m 토막) ----------
def tshelf(k):
    """1 x 2.2 x 0.6"""
    global LN; LN = 8; g = Geo(); X, Z, H = .5, .3, 2.2; Y = (.06, .60, 1.13, 1.66, H - .04)
    for r in (0, 2):
        q = Geo(); v = (k + (0 if r == 0 else 1)) % 3; B(q, -X, 0, 0, X, .06, Z - .02, 'dark', 0, 'yYzxX'); face(q, rect(-X, .06, X, H), .02, 'gback')
        for i, y in enumerate(Y): B(q, -X, y, 0, X, y + .04, Z, 'post', .006, 'zxX')
        for x in (-X, X - .025): B(q, x, .06, .0, x + .025, H, Z, 'post', .005, 'z' + ('x' if x < 0 else 'X'))
        for i in range(4):
            y = Y[i] + .04; t = (i + v) % 4; hh = Y[i + 1] - y
            if t == 0:
                for j in range(3): x = -.315 + .315 * j; m = 'b%d' % ((i * 2 + j * 3 + k * 5 + r) % 7); B(q, x - .145, y, .04, x + .145, y + .30, Z - .010, m, .012, 'yz'); B(q, x - .15, y + .28, .04, x + .15, y + .33, Z - .004, 'white', .008, 'z'); face(q, rect(x - .07, y + .10, x + .07, y + .19), Z - .0094, 'cream')
            if t == 1:
                for j, (m, f) in enumerate((('red', 0), ('blue', 1), ('green', 2), ('yellow', 0), ('purple', 1))): x = -.38 + .19 * j; (flask if f == 0 else rflask)(q, x, y, .19, .24 + .02 * ((j + k) % 3), m) if f < 2 else beaker(q, x, y, .19, .075, .22, m)
            if t == 2:
                for j in range(4): x = -.36 + .24 * j; jar(q, x, y, .20, .088, .26 + .05 * ((j + k) % 2), ('mint', 'pink', 'orange', 'sky', 'yellow')[(j + k) % 5])
            if t == 3: micro(q, -.33, y, .17, 1.15); magnet(q, -.06, y + .03, .24, .24); tubes(q, .27, y, .19, 5, ('red', 'yellow', 'blue', 'green'), 1.35)
        turn(g, q, r)
    LN = 12; return g
for k in range(3): add('tshelf%d' % k, tshelf(k), [1, 2.2, .6])

# ---------- 천장에 매단 태양계 ----------
def solar():
    """4 x 0.9 x 4 (꼭대기가 y 0)"""
    g = Geo(); tube(g, [(0, 0, 0), (0, -.34, 0)], .012, 6, 'white'); lathe(g, [(.09, -.02), (.09, 0)], 14, 'white', True); ball(g, (0, -.56, 0), .24, .24, .24, 'sunp', 20, 13)
    for i, (d, a, r, y, m) in enumerate(((.62, .4, .06, .5, 'grey'), (.88, 2.3, .09, .58, 'orange'), (1.15, 4.2, .10, .52, 'blue'), (1.38, 1.2, .08, .60, 'red'), (1.66, 3.2, .19, .55, 'wood2'), (1.8, 5.3, .15, .58, 'yellow'), (1.88, .1, .12, .52, 'sky'))):
        x, z = d * math.cos(a), d * math.sin(a); tube(g, [(0, -.31, 0), (x, -.31, z)], .008, 5, 'white'); tube(g, [(x, -.31, z), (x, -y + r * .9, z)], .005, 4, 'white'); ball(g, (x, -y, z), r, r, r, m, 16, 10)
        if m == 'yellow': L = [(1.45 * r, 0), (2.05 * r, 0)]; n = 22; V = [(x + q * math.cos(2 * PI * j / n), -y + .10 * q * math.cos(2 * PI * j / n) + s, z + q * math.sin(2 * PI * j / n)) for s in (.004, -.004) for q, _ in L for j in range(n)]; g.add(V, [[j, n + j, n + (j + 1) % n, (j + 1) % n][::-1] for j in range(n)] + [[2 * n + j, 3 * n + j, 3 * n + (j + 1) % n, 2 * n + (j + 1) % n] for j in range(n)], 'cream')
    return g
add('solar', solar(), [4, .9, 4])

# ---------- 식물 기르는 상자 ----------
def planter():
    """2.4 x 0.9 x 0.9: 흙 위에 자라는 식물과 이름표 (잎은 상자보다 위)"""
    g = Geo(); carcass(g, 2.4, .9, .9, .07, .015, .06, .05, top=.84); X, Z = 1.2, .45; flat(g, rect(-X + .05, -Z + .05, X - .05, Z - .05), .872, 'soil')
    for x0, z0, x1, z1 in ((-X, -Z, X, -Z + .06), (-X, Z - .06, X, Z), (-X, -Z + .06, -X + .06, Z - .06), (X - .06, -Z + .06, X, Z - .06)): B(g, x0, .84, z0, x1, .90, z1, 'post', .010, 'y')
    R = random.Random(12)
    def leafy(x, z, h, a, s, m): d = Vector((math.cos(a), 0, math.sin(a))); w = Vector((-math.sin(a), 0, math.cos(a))); P = [Vector((x, h, z)) + d * (p * s) + w * (q * s) + Vector((0, y * s, 0)) for p, q, y in ((0, 0, 0), (.4, .28, .22), (.85, .22, .26), (1.15, 0, .12), (.85, -.22, .26), (.4, -.28, .22))]; c = Vector((x, h, z)) + d * (.6 * s) + Vector((0, .3 * s, 0)); V = [tuple(p) for p in P] + [tuple(c)]; F = [[i, (i + 1) % 6, 6] for i in range(6)]; g.add(V, F, m); g.add([(p[0], p[1] - .003, p[2]) for p in V], [f[::-1] for f in F], m)
    for i in range(6):
        for j in range(2):
            x, z = -.92 + .368 * i, (-.2, .2)[j]; k = (i + j * 2) % 4; h = (.16, .30, .24, .34)[k]; lathe(g, [(.05, .872), (.03, .888), (.0, .892)], 7, 'brown', False, (x, z)); tube(g, [(x, .87, z), (x + .01, .87 + h, z)], .010, 5, 'leafd')
            for q in range((3, 6, 5, 6)[k]): leafy(x, z, .89 + h * (.35 + .6 * q / 6), q * 2.4 + i, .10 + .02 * (q % 2), 'leaf' if q % 2 else 'leaf2')
            if k in (1, 3): m = 'pink' if k == 1 else 'yellow'; [ball(g, (x + .01 + .036 * math.cos(a), .90 + h, z + .036 * math.sin(a)), .026, .016, .026, m, 6, 4) for a in (2 * PI * t / 5 for t in range(5))]; ball(g, (x + .01, .905 + h, z), .022, .02, .022, 'orange', 6, 4)
            if k == 2: [ball(g, (x + .06 * math.cos(a), .92 + h * .5, z + .06 * math.sin(a)), .024, .024, .024, 'red', 7, 5) for a in (.6, 2.8, 4.7)]
    for i in range(3): x = -.73 + .73 * i; B(g, x - .06, .90, Z - .10, x + .06, .98, Z - .09, 'white', .002); face(g, circ(.022, 8, x - .025, .94), Z - .0894, ('red', 'yellow', 'pink')[i]); face(g, rect(x + .005, .93, x + .045, .945), Z - .0894, 'ink'); B(g, x - .008, .86, Z - .099, x + .008, .90, Z - .091, 'woodD', 0)
    return g
add('planter', planter(), [2.4, .9, .9])
def pillar():
    """기둥 0.7 x 3 x 0.7: 아래는 징두리판, 가운데는 네 면에 그림판"""
    g = Geo(); r = .35; B(g, -r + .012, 0, -r + .012, r - .012, 3, r - .012, 'body', .02, 'yY')
    for y0, y1, e, m in ((0, .11, 0, 'post'), (.86, .93, .002, 'post'), (2.6, 2.67, .002, 'post'), (2.9, 3., 0, 'post')): B(g, -r + e, y0, -r + e, r - e, y1, r - e, m, .008, ('y' if y0 == 0 else '') + ('Y' if y1 == 3 else ''))
    B(g, -r + .008, .11, -r + .008, r - .008, .86, r - .008, 'body2', .016, 'yY'); return g
add('pillar', pillar(), [.7, 3, .7])
