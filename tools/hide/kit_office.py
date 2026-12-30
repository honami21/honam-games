# -*- coding: utf-8 -*-
# 색칠 숨바꼭질: 교무실, 교장실, 행정실에 놓는 물건 (build_kit.py 가 읽어 들인다. 규칙은 그 파일의 머리말과 같다)

# ---------- 선생님 책상 묶음 ----------
def odesk(s):
    """책상 1.6 x 0.75 x 0.9. 앞(+z)이 앉는 쪽, s 는 서랍이 있는 쪽"""
    g = Geo(); carcass(g, 1.6, .75, .9, .06, .016, .06, .045, top=.70, front=False, back=False); B(g, -.8, .70, -.45, .8, .75, .45, 'top', .014, 'Z'); a, b = sorted((s * .74, s * .30)); m = (a + b) / 2
    for k in range(3): y = .085 + k * .205; B(g, a, y, .434, b, y + .19, .449, 'drawer', .006, 'z'); B(g, m - .07, y + .10, .449, m + .07, y + .12, .460, 'metal', .004, 'z')
    a, b = sorted((s * .27, -s * .74)); B(g, a, .07, .434, b, .69, .438, 'dark', 0, 'z'); B(g, a + .02, .13, .438, b - .02, .17, .448, 'woodD', .004, 'z'); return g
add('odesk0', odesk(1), [1.6, .75, .9]); add('odesk1', odesk(-1), [1.6, .75, .9])
def divid(v):
    """책상 사이 칸막이 1.6 x 0.45 x 0.06: 양쪽에 붙인 쪽지"""
    g = Geo(); X, Z = .8, .03; B(g, -X, 0, -.022, X, .42, .022, 'body', 0, 'yYxX'); B(g, -X, .415, -Z, X, .45, Z, 'post', .006, 'xX')
    for r in (0, 2):
        q = Geo(); [B(q, x, 0, .015, x + .03, .42, Z, 'post', .003, 'yYz') for x in (-X, X - .03)]
        for i, (x, y, w, h, m) in enumerate((((-.62, .17, .15, .19, 'paper'), (-.42, .22, .11, .11, 'yellow'), (.44, .16, .12, .16, 'pink'), (.62, .2, .13, .17, 'paper')), ((-.60, .2, .12, .12, 'mint'), (-.44, .15, .15, .2, 'paper'), (.47, .2, .11, .11, 'yellow'), (.63, .17, .14, .19, 'paper')))[(v + (r > 0)) % 2]):
            face(q, rect(x - w / 2, y, x + w / 2, y + h), .0232, m); [face(q, rect(x - w * .36, y + h * (.62 - .18 * k), x + w * (.36 - .2 * (k == 2)), y + h * (.69 - .18 * k)), .0238, 'inkl') for k in range(3)]; slab(q, circ(.011, 7, x, y + h - .012), .023, .029, ('red', 'blue', 'green', 'orange')[i])
        turn(g, q, r)
    return g
for v in range(2): add('divid%d' % v, divid(v), [1.6, .45, .06])
def mug(g, x, y, z, m, a=0.): lathe(g, [(.032, y), (.036, y + .006), (.036, y + .085), (.03, y + .085), (.03, y + .07)], 10, m, True, (x, z)); tube(g, [(x + .034 * math.cos(a), y + .068, z + .034 * math.sin(a)), (x + .062 * math.cos(a), y + .055, z + .062 * math.sin(a)), (x + .058 * math.cos(a), y + .03, z + .058 * math.sin(a)), (x + .034 * math.cos(a), y + .02, z + .034 * math.sin(a))], .006, 5, m)
def binder(g, x0, x1, y, h, zb, z, m, tag=True):
    """묶음철 하나: 등이 앞(+z)"""
    B(g, x0, y, zb, x1, y + h, z, m, .004, 'yz'); c = (x0 + x1) / 2; w = (x1 - x0) * .32
    if tag: face(g, rect(c - w, y + h * .52, c + w, y + h * .86), z + .0006, 'white'); face(g, circ(.016, 7, c, y + h * .2), z + .0006, 'dark')
def dset(k):
    """책상 위 물건 한 벌 1.4 x 0.3 x 0.3 (화면은 가운데에 따로)"""
    g = Geo()
    if k == 0:                                                                  # 서류 쟁반, 머그잔, 붙임쪽지
        for i in range(3): y = .078 * i; B(g, -.68, y, -.14, -.36, y + .012, .12, 'ub', .004, '' if i else 'y'); B(g, -.665, y + .012, -.125, -.375, y + .030, .108, 'paper', .003, 'y'); face(g, rect(-.68, y, -.36, y + .03), .1206, 'ua')
        for x in (-.68, -.366): B(g, x, .01, -.13, x + .006, .168, -.10, 'ub', 0); B(g, x, .01, .07, x + .006, .168, .10, 'ub', 0)
        mug(g, .50, 0, .04, 'red', .5); B(g, .58, 0, -.08, .67, .018, .01, 'yellow', .003, 'y'); B(g, .40, 0, -.13, .50, .014, -.03, 'mint', .003, 'y')
    if k == 1:                                                                  # 책꽂이, 연필꽂이
        B(g, .36, 0, -.14, .70, .012, .09, 'wood', .003, 'y'); [B(g, x, .012, -.14, x + .014, .20, .09, 'wood', .005, 'y') for x in (.36, .686)]
        for i, m in enumerate(('b2', 'b1', 'b0', 'b3')): binder(g, .378 + .076 * i, .450 + .076 * i, .012, .27 - .02 * (i % 2), -.13, .075, m)
        lathe(g, [(.038, 0), (.042, .006), (.042, .10), (.036, .10), (.036, .03)], 12, 'cup', True, (-.5, .02))
        for a, m in ((0, 'red'), (1.6, 'yellow'), (3.0, 'green'), (4.6, 'pink')): x, z = -.5 + .018 * math.cos(a), .02 + .018 * math.sin(a); tube(g, [(x, .03, z), (x + .018 * math.cos(a), .165 + .015 * math.sin(a * 2), z + .016 * math.sin(a))], .006, 5, m)
        B(g, -.68, 0, -.10, -.58, .03, .06, 'b6', .003, 'y')
    if k == 2:                                                                  # 전화기, 작은 화분
        B(g, -.68, 0, -.09, -.44, .05, .10, 'ub', .012, 'y'); [flat(g, rect(-.545 + .03 * i, -.045 + .034 * j, -.523 + .03 * i, -.021 + .034 * j), .0506, 'white') for i in range(3) for j in range(3)]; B(g, -.665, .045, -.085, -.605, .085, .095, 'ua', .016, ''); B(g, -.66, .07, -.095, -.61, .10, -.04, 'ua', .012); B(g, -.66, .07, .05, -.61, .10, .105, 'ua', .012)
        lathe(g, [(.045, 0), (.06, .075), (.064, .08), (.056, .085), (.05, .078)], 12, 'pot', True, (.55, 0)); [ball(g, (.55 + .03 * math.cos(a), .115 + .02 * (i % 2), .03 * math.sin(a)), .026, .042, .026, 'leaf' if i % 2 else 'leaf2', 7, 5) for i, a in enumerate(2 * PI * i / 5 for i in range(5))]; ball(g, (.55, .16, 0), .024, .045, .024, 'leaf', 7, 5); ball(g, (.55, .208, 0), .018, .014, .018, 'pink', 6, 4)
    return g
for k in range(3): add('dset%d' % k, dset(k), [1.4, .3, .3])
def ochair():
    """바퀴 의자 0.56 x 0.5 x 0.56, 등받이는 +z 쪽 (높이 0.96)"""
    g = Geo(); [wheel(g, x, z, .035, .032, 8) for x in (-.21, .21) for z in (-.20, .20)]; B(g, -.268, .06, -.268, .268, .37, .268, 'body', .02); pad(g, -.28, -.28, .28, .28, .36, .50, .07, 'seat', .03)
    for x in (-.13, .13): B(g, x - .016, .44, .225, x + .016, .66, .250, 'metal2', .004, 'yY')
    B(g, -.25, .60, .185, .25, .96, .262, 'seat', .034); [slab(g, circ(.016, 8, x, .78), .26, .266, 'pipe') for x in (-.1, .1)]; return g
add('ochair', ochair(), [.56, .5, .56], 60)

# ---------- 서류장, 함, 기계 ----------
def doccab(v):
    """서류장 1m 토막 1 x 2 x 0.5: 아래는 문, 위는 묶음철 (옆과 뒤는 bank 가 붙인다)"""
    g = Geo(); Z = .25; t = .032; B(g, -.5, 0, 0, .5, .07, Z - .02, 'dark', 0, 'yYzxX'); face(g, rect(-.5, .74, .5, 2.), Z - .085, 'dark'); B(g, -.5, .07, 0, .5, .74, Z - .018, 'post', 0, 'yYzxX')
    for s in (-1, 1): a, b = sorted((s * .012, s * .478)); B(g, a, .085, Z - .018, b, .725, Z - .005, 'body', .008, 'z'); B(g, s * .06 - .012, .42, Z - .005, s * .06 + .012, .58, Z + .008, 'metal', .005, 'z')
    for x in (-.5, .475): B(g, x, .74, 0, x + .025, 2., Z, 'post', .005, 'zyY' + ('x' if x < 0 else 'X'))
    for k, y in enumerate((.74, 1.15, 1.56, 1.968)): B(g, -.5, y, 0, .5, y + t, Z, 'post', .006, 'zxX')
    for k, y in enumerate((.772, 1.182, 1.592)):
        if (k + v) % 3 == 2:                                                    # 종이 상자 셋
            for i in range(3): x = -.312 + .312 * i; B(g, x - .146, y, Z - .08, x + .146, y + .24, Z - .012, 'kraft', .006, 'yz'); B(g, x - .15, y + .22, Z - .08, x + .15, y + .29, Z - .006, 'kraft2', .006, 'z'); face(g, rect(x - .07, y + .08, x + .07, y + .16), Z - .0112, 'white'); face(g, rect(x - .05, y + .112, x + .03, y + .128), Z - .0106, 'inkl')
        else: [binder(g, -.464 + .1035 * i, -.364 + .1035 * i, y, .33, Z - .08, Z - .010, 'b%d' % (((k * 3 + v) + (i // 3) * 2) % 7)) for i in range(9)]
    return g
for v in range(2): add('doccab%d' % v, doccab(v), [1, 2, .5])
def pigeon():
    """우편함 1.4 x 1.2 x 0.4: 다섯 칸씩 네 줄 (옆과 뒤는 bank 가 붙인다)"""
    g = Geo(); Z = .2; R = random.Random(5); B(g, -.7, 0, 0, .7, .06, Z - .02, 'dark', 0, 'yYzxX'); face(g, rect(-.7, .06, .7, 1.2), Z - .085, 'gback'); dy, dx = .278, .28
    for k in range(5): y = .06 + k * dy; B(g, -.7, y, 0, .7, y + .028, Z, 'post', .005, 'zxX')
    for i in range(6): x = -.7 + dx * i; B(g, x - (.011 if 0 < i < 5 else 0 if i == 0 else .022), .06, 0, x + (.011 if 0 < i < 5 else .022 if i == 0 else 0), 1.2, Z - .002, 'post', .003, 'zyY')
    for k in range(4):
        for i in range(5):
            x, y = -.56 + dx * i, .088 + k * dy; j = (i * 2 + k * 3) % 5; face(g, rect(x - .05, y - .024, x + .05, y - .004), Z + .0004, ('red', 'yellow', 'blue', 'green', 'purple')[(i + k) % 5])
            if j == 0: [B(g, x - .10, y + .016 * n, Z - .08, x + .10 - .01 * (n % 2), y + .015 + .016 * n, Z - .02, ('white', 'yellow', 'sky', 'white')[n], .002, 'yz') for n in range(4)]
            if j == 1: B(g, x - .10, y, Z - .06, x + .09, y + .17, Z - .03, 'kraft', .003, 'yz'); face(g, rect(x - .06, y + .06, x + .04, y + .10), Z - .0294, 'white')
            if j == 2: B(g, x - .09, y, Z - .06, x + .10, y + .15, Z - .03, 'white', .003, 'yz'); line(g, [(x - .09, y + .15), (x + .005, y + .07), (x + .10, y + .15)], .010, Z - .0294, 'inkl'); face(g, circ(.018, 8, x + .005, y + .075), Z - .0288, 'red')
            if j == 3: [B(g, x - .10 + .05 * n, y, Z - .07, x - .055 + .05 * n, y + .19 - .02 * (n % 2), Z - .025, 'b%d' % ((n * 2 + i + k) % 7), .002, 'yz') for n in range(4)]
    return g
add('pigeon', pigeon(), [1.4, 1.2, .4])
def copier():
    """복사기 1.2 x 1 x 0.75"""
    g = Geo(); X, Z = .6, .375; [wheel(g, x, z, .035, .035, 8) for x in (-.5, .5) for z in (-.28, .28)]; B(g, -X, .06, -Z, X, .62, Z - .016, 'body', .012)
    for k in range(3): y = .085 + k * .172; B(g, -X + .035, y, Z - .016, .20, y + .158, Z - .002, 'case', .006, 'z'); B(g, -.32, y + .098, Z - .002, -.06, y + .122, Z + .008, 'metal2', .004, 'z'); face(g, rect(.10, y + .05, .16, y + .10), Z - .0012, ('red', 'yellow', 'blue')[k])
    B(g, .235, .085, Z - .016, X - .035, .587, Z - .002, 'body2', .006, 'z'); slab(g, circ(.022, 8, .28, .34), Z - .002, Z + .008, 'metal2'); B(g, -X + .02, .62, -Z + .02, X - .02, .76, Z - .10, 'dark', 0, 'yY'); B(g, -X, .62, -Z, -X + .06, .76, Z, 'post', .006, 'yY'); B(g, X - .26, .62, -Z, X, .76, Z, 'post', .006, 'yY')
    B(g, -.44, .622, Z - .30, -.02, .64, Z - .02, 'paper', .002, 'y'); B(g, -.42, .64, Z - .30, -.03, .652, Z - .04, 'white', .002, 'y'); [flat(g, rect(-.38, Z - .22 + .045 * i, -.10 - .06 * (i == 3), Z - .20 + .045 * i), .6526, 'inkl') for i in range(4)]
    B(g, -X, .76, -Z, X, .88, Z, 'post', .012); B(g, -X + .015, .88, -Z + .01, X - .30, .99, Z - .02, 'ub', .022, 'y'); B(g, X - .28, .88, -.10, X - .015, .915, Z - .015, 'ua', .008, 'y'); flat(g, rect(X - .255, -.07, X - .045, .09), .9156, 'screen2')
    [flat(g, circ(.018, 8, X - .23 + .045 * i, .155 + .05 * j), .9156, ('green', 'white', 'white', 'red', 'white', 'yellow', 'white', 'sky')[i + 4 * j]) for i in range(4) for j in range(2)]; return g
add('copier', copier(), [1.2, .99, .75])
def safe():
    """금고 0.8 x 1.1 x 0.7"""
    g = Geo(); [B(g, x - .05, 0, z - .05, x + .05, .06, z + .05, 'dark', .008, 'yY') for x in (-.32, .32) for z in (-.27, .27)]; B(g, -.4, .05, -.35, .4, 1.1, .334, 'body', .022); B(g, -.345, .11, .334, .345, 1.04, .342, 'dark', 0, 'z'); B(g, -.33, .125, .338, .33, 1.025, .350, 'body2', .010, 'z'); z = .350
    slab(g, circ(.115, 22, -.09, .70), z, z + .010, 'metal'); face(g, circ(.092, 22, -.09, .70), z + .0106, 'white'); [line(g, [(-.09 + .070 * math.cos(a), .70 + .070 * math.sin(a)), (-.09 + .086 * math.cos(a), .70 + .086 * math.sin(a))], .008, z + .0112, 'ink') for a in (2 * PI * i / 12 for i in range(12))]; slab(g, circ(.040, 14, -.09, .70), z + .010, z + .018, 'gold'); line(g, [(-.09, .70), (-.065, .728)], .009, z + .0186, 'ink')
    for a in (HP, HP + 2 * PI / 3, HP + 4 * PI / 3): line(g, [(.15, .42), (.15 + .10 * math.cos(a), .42 + .10 * math.sin(a))], .030, z + .009, 'gold'); slab(g, circ(.027, 10, .15 + .105 * math.cos(a), .42 + .105 * math.sin(a)), z, z + .014, 'gold')
    slab(g, circ(.040, 14, .15, .42), z, z + .016, 'gold'); [B(g, .335, y, .325, .365, y + .14, .352, 'gold', .006) for y in (.24, .78)]; return g
add('safe', safe(), [.8, 1.1, .7])
def water():
    """정수기 0.46 x 1.42 x 0.46"""
    g = Geo(); e = .23; B(g, -e, 0, -e, e, 1.0, e - .014, 'body', .018, 'y'); B(g, -e + .03, .07, e - .014, e - .03, .50, e - .002, 'case', .008, 'z'); B(g, .10, .26, e - .002, .125, .40, e + .008, 'metal2', .004, 'z'); B(g, -e + .03, .55, e - .014, e - .03, .93, e - .010, 'dark', 0, 'z'); B(g, -e + .03, .55, e - .012, e - .03, .585, e + .002, 'metal2', .005, 'z')
    for x, m in ((-.08, 'red'), (.08, 'blue')): B(g, x - .022, .76, e - .012, x + .022, .80, e, m, .006, 'z'); B(g, x - .012, .72, e - .012, x + .012, .765, e - .002, 'white', .004, 'zY')
    lathe(g, [(.12, .995), (.12, 1.03), (.185, 1.08), (.185, 1.19), (.175, 1.205), (.185, 1.22), (.185, 1.34), (.13, 1.41), (.0, 1.42)], 18, 'sky', False); return g
add('water', water(), [.46, 1.42, .46], 40)
def aircon():
    """서 있는 냉난방기 0.7 x 1.9 x 0.5"""
    g = Geo(); X, Z = .35, .25; B(g, -X, 0, -Z, X, 1.9, Z - .016, 'case', .03, 'y'); B(g, -X + .035, .08, Z - .016, X - .035, .98, Z - .003, 'body', .010, 'z'); B(g, -X + .035, 1.34, Z - .016, X - .035, 1.80, Z - .004, 'ua', .008, 'z'); [B(g, -X + .05, 1.365 + .062 * i, Z - .006, X - .05, 1.395 + .062 * i, Z + .001, 'steel', .005, 'z') for i in range(7)]
    B(g, -X + .035, 1.03, Z - .016, X - .035, 1.29, Z - .003, 'post', .010, 'z'); face(g, rr(-.13, 1.13, .13, 1.24, .03), Z - .0022, 'space'); [line(g, [(-.07, 1.155), (-.07, 1.215)], .012, Z - .0016, 'sky')] + [line(g, [(-.07 - .026, 1.17), (-.07 + .026, 1.20)], .010, Z - .0016, 'sky'), line(g, [(-.07 + .026, 1.17), (-.07 - .026, 1.20)], .010, Z - .0016, 'sky')]; face(g, circ(.022, 10, .06, 1.185), Z - .0016, 'yellow'); [slab(g, circ(.014, 8, -.10 + .067 * i, 1.075), Z - .003, Z + .004, m) for i, m in enumerate(('green', 'red', 'blue', 'white'))]; return g
add('aircon', aircon(), [.7, 1.9, .5])
def coffee():
    """커피 기계 0.36 x 0.42 x 0.34"""
    g = Geo(); B(g, -.18, 0, -.17, .18, .04, .17, 'ua', .008, 'y'); B(g, -.18, .04, -.17, .18, .30, -.02, 'accent', .010, 'yY'); B(g, -.18, .28, -.17, .18, .42, .15, 'accent', .018); B(g, -.12, .315, .15, .12, .385, .156, 'white', .004, 'z'); [slab(g, circ(.016, 8, -.07 + .07 * i, .35), .156, .163, ('green', 'yellow', 'blue')[i]) for i in range(3)]; B(g, -.04, .235, .04, .04, .285, .11, 'metal2', .008, 'Y'); mug(g, 0, .04, .075, 'white', 0); return g
add('coffee', coffee(), [.36, .42, .34])
def vase():
    """꽃병 0.3 x 0.46 x 0.3"""
    g = Geo(); lathe(g, [(.05, 0), (.075, .05), (.07, .12), (.038, .17), (.046, .20), (.036, .20)], 14, 'cup', True)
    for i, m in enumerate(('red', 'yellow', 'pink', 'white', 'purple', 'orange')):
        a = 2 * PI * i / 6 + .3; r = .085 if i % 2 else .055; h = .36 + .05 * (i % 3); x, z = r * math.cos(a), r * math.sin(a); tube(g, [(.015 * math.cos(a), .18, .015 * math.sin(a)), (x * .6, .27, z * .6), (x, h, z)], .006, 5, 'leafd'); [ball(g, (x + .027 * math.cos(t), h + .008, z + .027 * math.sin(t)), .021, .014, .021, m, 6, 4) for t in (2 * PI * j / 5 for j in range(5))]; ball(g, (x, h + .014, z), .016, .014, .016, 'yellow' if m != 'yellow' else 'orange', 6, 4)
    return g
add('vase', vase(), [.24, .46, .24], 60)

# ---------- 교장실 ----------
def pdesk():
    """교장실 책상 2.6 x 0.8 x 1.2. 앞(+z)이 손님 쪽"""
    g = Geo(); X, Z = 1.3, .6; carcass(g, 2.6, .8, 1.2, .09, .018, .08, .06, top=.73, back=False); pad(g, -X, -Z, X, Z, .73, .80, .06, 'top', .014)
    for s in (-1, 1): B(g, s * .42 - .03, .08, Z - .018, s * .42 + .03, .73, Z - .002, 'post', .006, 'zyY'); frame4(g, s * .83 - .29, .19, s * .83 + .29, .62, .03, Z - .018, Z - .006, 'gold', .003)
    slab(g, circ(.21, 24, 0, .405), Z - .018, Z - .008, 'gold'); face(g, circ(.18, 24, 0, .405), Z - .0074, 'back'); fan(g, star(.145, .52, 5, 0, .405), Z - .0068, 'red'); q = Geo()
    for s in (-1, 1): a, b = sorted((s * 1.19, s * .55)); [B(q, a, .10 + k * .205, Z - .016, b, .29 + k * .205, Z - .002, 'drawer', .008, 'z') or B(q, s * .87 - .09, .19 + k * .205, Z - .002, s * .87 + .09, .215 + k * .205, Z + .009, 'gold', .005, 'z') for k in range(3)]
    B(q, -.51, .08, Z - .016, .51, .72, Z - .012, 'dark', 0, 'z'); B(q, -.49, .14, Z - .012, .49, .19, Z - .003, 'woodD', .005, 'z'); turn(g, q, 2); return g
add('pdesk', pdesk(), [2.6, .8, 1.2])
def pset():
    """교장실 책상 위: 이름 없는 명패, 펜 꽂이, 결재판 (1.8 x 0.2 x 0.5). 앞이 손님 쪽"""
    g = Geo(); P = [(-.05, 0), (.05, 0), (.012, .10), (-.012, .10)]
    for x0, x1, m in ((-.30, .30, 'woodD'),):
        g.poly([(x1, y, .16 - z) for z, y in P], m); g.poly([(x0, y, .16 + z) for z, y in P], m); g.strip([(x0, y, .16 + z) for z, y in P][::-1], [(x1, y, .16 + z) for z, y in P][::-1], m)
    N = lambda u, v, o=.0012: (u, .10 * v, .16 + .05 - .038 * v + o); g.poly([N(-.26, .2), N(.26, .2), N(.26, .85), N(-.26, .85)], 'gold')
    for c in (-.12, 0, .12): S5 = star(.028, .5, 5, c, .05); g.add([N(x, y / .10, .002) for x, y in S5] + [N(c, .5, .002)], [[i, (i + 1) % 10, 10] for i in range(10)], 'red')
    B(g, .52, 0, .06, .80, .03, .20, 'woodD', .006, 'y'); [tube(g, [(x, .03, .13), (x + .03 * s, .19, .10)], .008, 6, m) for x, s, m in ((.60, -1, 'gold'), (.72, 1, 'ink'))]
    B(g, -.82, 0, -.10, -.52, .018, .20, 'red', .004, 'y'); flat(g, rect(-.79, -.07, -.55, .17), .0186, 'paper'); [flat(g, rect(-.76, -.03 + .045 * i, -.60 - .05 * (i == 3), -.015 + .045 * i), .0192, 'inkl') for i in range(4)]; return g
add('pset', pset(), [1.7, .2, .44])
def bigch():
    """큰 의자 앉는 곳 0.9 x 0.5 x 0.8 (앞이 +z)"""
    g = Geo(); B(g, -.40, 0, -.35, .40, .07, .35, 'dark', 0, 'yY'); B(g, -.45, .06, -.40, .45, .35, .40, 'body', .03); pad(g, -.45, -.40, .45, .40, .34, .50, .06, 'body', .045, 'top'); g.strip(sring(-.4515, -.4015, .4515, .4015, .06, .425), sring(-.4515, -.4015, .4515, .4015, .06, .442), 'gold'); return g
add('bigch', bigch(), [.9, .5, .8])
def bigchb():
    """큰 의자 등받이 0.9 x 0.8 x 0.2"""
    g = Geo(); B(g, -.45, 0, -.10, .45, .80, .10, 'body', .05); [slab(g, circ(.022, 10, x, y), .098, .106, 'gold') for x, y in ((-.24, .22), (0, .22), (.24, .22), (-.12, .42), (.12, .42), (-.24, .62), (0, .62), (.24, .62))]; return g
add('bigchb', bigchb(), [.9, .8, .2])
def cupt(g, x, y, z, s, m):
    """우승컵"""
    B(g, x - .055 * s, y, z - .045 * s, x + .055 * s, y + .055 * s, z + .045 * s, 'woodD', .004, 'y'); face(g, rect(x - .03 * s, y + .014 * s, x + .03 * s, y + .04 * s), z + .0456 * s, 'gold'); lathe(g, [(.034 * s, y + .055 * s), (.013 * s, y + .085 * s), (.013 * s, y + .11 * s), (.05 * s, y + .15 * s), (.066 * s, y + .27 * s), (.058 * s, y + .275 * s)], 11, m, True, (x, z))
    for a in (-1, 1): tube(g, [(x + a * .06 * s, y + .245 * s, z), (x + a * .10 * s, y + .24 * s, z), (x + a * .10 * s, y + .19 * s, z), (x + a * .05 * s, y + .16 * s, z)], .008 * s, 5, m)
    fan(g, star(.026 * s, .5, 5, x, y + .215 * s), z + .066 * s, 'red')
def medal(g, x, y, z, m, rib):
    """걸어 둔 메달"""
    fan(g, [(x - .05, y + .22), (x - .015, y + .22), (x + .012, y + .10), (x - .014, y + .10)], z, rib); fan(g, [(x + .05, y + .22), (x + .015, y + .22), (x - .012, y + .10), (x + .014, y + .10)], z + .0006, rib); slab(g, circ(.05, 16, x, y + .065), z, z + .010, m); fan(g, star(.03, .5, 5, x, y + .065), z + .0106, 'red')
def plaque(g, x, y, z, m, k=0):
    """상패: 받침에 세운 방패나 책 모양"""
    B(g, x - .10, y, z - .05, x + .10, y + .03, z + .03, 'woodD', .004, 'y'); P = [(x - .09, y + .03), (x + .09, y + .03), (x + .09, y + .22)] + arc(.09, 0, PI, 8, x, y + .22, .45) + [(x - .09, y + .22)] if k == 0 else [(x, y + .03), (x + .085, y + .11), (x + .085, y + .27), (x - .085, y + .27), (x - .085, y + .11)]
    slab(g, P, z - .02, z + .006, m); face(g, circ(.045, 14, x, y + .18), z + .0066, 'gold'); fan(g, star(.034, .5, 5, x, y + .18), z + .0072, 'white'); face(g, rect(x - .05, y + .075, x + .05, y + .088), z + .0066, 'white') if k == 0 else None
def trophy(v):
    """상장 진열장 1m 토막 1 x 1.9 x 0.5 (옆과 뒤는 bank 가 붙인다)"""
    g = Geo(); Z = .25; t = .032; q = Z - .055; B(g, -.5, 0, 0, .5, .06, Z - .02, 'dark', 0, 'yYzxX'); B(g, -.5, .06, 0, .5, .56, Z - .018, 'post', 0, 'yYzxX'); face(g, rect(-.5, .56, .5, 1.9), Z - .105, 'tback')
    for s in (-1, 1): a, b = sorted((s * .012, s * .478)); B(g, a, .075, Z - .018, b, .545, Z - .005, 'body', .008, 'z'); slab(g, circ(.018, 10, s * .055, .36), Z - .005, Z + .008, 'gold')
    for x in (-.5, .475): B(g, x, .56, 0, x + .025, 1.9, Z, 'post', .005, 'zyY' + ('x' if x < 0 else 'X'))
    for y in (.56, .99, 1.42, 1.868): B(g, -.5, y, 0, .5, y + t, Z, 'post', .006, 'zxX')
    A, C, D = .592, 1.022, 1.452
    if v == 0: cupt(g, -.27, A, q, 1.15, 'gold'); plaque(g, .02, A, q, 'red'); cupt(g, .29, A, q, 1.05, 'metal'); [medal(g, -.36 + .18 * i, C + .07, q + .02, ('gold', 'metal', 'bronze', 'gold', 'metal')[i], ('red', 'blue', 'green', 'purple', 'orange')[i]) for i in range(5)]; cupt(g, -.02, D, q, 1.35, 'gold'); cupt(g, -.31, D, q, .95, 'metal'); cupt(g, .29, D, q, .95, 'bronze')
    if v == 1: plaque(g, -.33, A, q, 'blue', 1); cupt(g, -.03, A, q, 1.25, 'gold'); plaque(g, .29, A, q, 'green'); cupt(g, -.30, C, q, 1.1, 'metal'); cupt(g, .0, C, q, 1.1, 'gold'); cupt(g, .30, C, q, 1.1, 'bronze'); [medal(g, -.36 + .18 * i, D + .10, q + .02, ('bronze', 'gold', 'gold', 'metal', 'gold')[i], ('blue', 'red', 'orange', 'green', 'pink')[i]) for i in range(5)]
    if v == 2:
        for x, m in ((-.23, 'gold'), (.23, 'red')): frame4(g, x - .20, A + .02, x + .20, A + .33, .028, q - .02, q + .01, m, .004); face(g, rect(x - .175, A + .045, x + .175, A + .305), q - .004, 'paper'); [face(g, rect(x - .11 + .03 * (i == 3), A + .24 - .042 * i, x + .11 - .03 * (i == 3), A + .254 - .042 * i), q - .0034, 'inkl') for i in range(4)]; face(g, circ(.024, 10, x + .11, A + .085), q - .0028, 'red')
        plaque(g, -.30, C, q, 'purple'); plaque(g, .0, C, q, 'orange', 1); plaque(g, .30, C, q, 'blue'); cupt(g, -.24, D, q, 1.25, 'gold'); sball(g, (.02, D + .10, q), .09, 'orange', 'ink', 12); cupt(g, .29, D, q, 1.15, 'gold')
    return g
for v in range(3): add('trophy%d' % v, trophy(v), [1, 1.9, .5])
def cert(m):
    """벽에 건 상장 0.56 x 0.42"""
    g = Geo(); frame4(g, -.28, -.21, .28, .21, .03, 0, .014, m); face(g, rect(-.255, -.185, .255, .185), .006, 'paper'); line(g, rect(-.225, -.155, .225, .155), .008, .0066, 'gold', True); fan(g, star(.034, .5, 5, 0, .10), .0068, 'gold'); [face(g, rect(-.15 + .04 * (i == 3), .045 - .042 * i, .15 - .04 * (i == 3), .058 - .042 * i), .0066, 'inkl') for i in range(4)]
    face(g, circ(.034, 14, .15, -.105), .0072, 'red'); fan(g, star(.02, .5, 5, .15, -.105), .0078, 'yellow'); return g
add('cert0', cert('gold'), [.56, .42, 0]); add('cert1', cert('wood'), [.56, .42, 0])

# ---------- 벽 판과 표지 ----------
def dig(g, d, x, y, s, z, m, w=.17):
    """둥근 획으로 쓴 숫자 (높이 s)"""
    L = {1: [[(-.17, .27), (.03, .42), (.03, -.42)]], 2: [arc(.25, .88 * PI, -.18 * PI, 9, 0, .17) + [(-.25, -.40), (.29, -.40)]], 3: [arc(.215, .80 * PI, -.5 * PI, 9, 0, .205), arc(.24, .5 * PI, -.82 * PI, 9, 0, -.18)], 4: [[(.12, -.42), (.12, .42), (-.28, -.15)], [(-.30, -.17), (.30, -.17)]],
         5: [[(.23, .40), (-.18, .40), (-.21, .03)] + arc(.25, .62 * PI, -.78 * PI, 10, -.01, -.17)], 6: [[(.15, .42)] + arc(.5, .72 * PI, .98 * PI, 5, .24, -.09), arc(.235, 0, 2 * PI, 16, 0, -.18)[:-1]]}[d]
    for P in L: line(g, [(x + a * s, y + b * s) for a, b in P], w * s, z, m, d == 6 and len(P) == 16)
def csign(d):
    """천장에 매단 숫자 표지 0.7 x 0.5 x 0.05 (꼭대기가 y 0)"""
    g = Geo(); [tube(g, [(x, 0, 0), (x, -.10, 0)], .008, 5, 'metal') for x in (-.24, .24)]; B(g, -.35, -.50, -.025, .35, -.10, .025, 'body', .014)
    for r in (0, 2): q = Geo(); slab(q, circ(.165, 22, 0, -.30), .025, .0275, 'white'); dig(q, d, 0, -.30, .24, .0282, 'ink'); [fan(q, star(.045, .5, 5, x, -.30), .0262, 'white') for x in (-.255, .255)]; turn(g, q, r)
    return g
for d in range(1, 7): add('csign%d' % d, csign(d), [.7, .5, .05])
def plan():
    """이달의 계획판 3 x 1.4 (아래 끝이 원점): 달력 칸, 그림 딱지, 자석"""
    g = Geo(); face(g, rect(-1.5, 0, 1.5, 1.4), .006, 'whiteb'); frame4(g, -1.5, 0, 1.5, 1.4, .045, 0, .014, 'post'); z = .0066; w, h = .40, .262; x0, y0 = -1.4, .09; face(g, rect(-1.4, 1.155, 1.4, 1.335), z, 'space'); [face(g, circ(.058, 16, -1.2 + w * i, 1.245), z + .0006, ('red', 'yellow', 'orange', 'green', 'sky', 'blue', 'purple')[i]) for i in range(7)]
    for i in range(7):
        for j in range(4):
            if (i + j) % 2 == 0: face(g, rect(x0 + w * i, y0 + h * j, x0 + w * (i + 1), y0 + h * (j + 1)), z, 'sky' if i else 'pink')
    for i in range(8): face(g, rect(x0 + w * i - .005, y0, x0 + w * i + .005, y0 + 4 * h), z + .0006, 'inkl')
    for j in range(5): face(g, rect(x0, y0 + h * j - .005, x0 + 7 * w, y0 + h * j + .005), z + .0006, 'inkl')
    C = lambda i, j: (x0 + w * (i + .5), y0 + h * (j + .5)); u = z + .0014
    for (i, j), k in (((1, 3), 0), ((3, 2), 1), ((5, 3), 2), ((2, 1), 3), ((4, 0), 4), ((6, 1), 0), ((1, 0), 5), ((4, 3), 5), ((5, 1), 1), ((2, 2), 4)):
        x, y = C(i, j)
        if k == 0: fan(g, star(.085, .5, 5, x, y), u, 'yellow')
        if k == 1: fan(g, heart(.075, x, y), u, 'red', (x, y))
        if k == 2: face(g, circ(.06, 14, x, y), u, 'orange'); [line(g, [(x + .075 * math.cos(a), y + .075 * math.sin(a)), (x + .105 * math.cos(a), y + .105 * math.sin(a))], .014, u, 'orange') for a in (2 * PI * n / 8 for n in range(8))]
        if k == 3: B(g, x - .10, y - .08, .006, x + .10, y + .08, .0095, 'yellow', .001, 'z'); [face(g, rect(x - .07, y + .03 - .04 * n, x + .07 - .04 * (n == 2), y + .042 - .04 * n), .0101, 'woodD') for n in range(3)]; slab(g, circ(.018, 9, x, y + .066), .0095, .0145, 'red')
        if k == 4: [face(g, circ(.027, 8, x + .042 * math.cos(a), y + .042 * math.sin(a)), u + .0002 * n, 'pink' if i % 2 else 'purple') for n, a in enumerate(2 * PI * n / 5 for n in range(5))]; face(g, circ(.024, 8, x, y), u + .0014, 'yellow')
        if k == 5: line(g, [(x - .06, y), (x - .015, y - .05), (x + .075, y + .06)], .024, u, 'green')
    line(g, [(x0 + .12, y0 + h * 1.5), (x0 + w * 1.9, y0 + h * 1.5)], .07, u, 'mint'); line(g, [(x0 + w * 3.1, y0 + h * 1.62), (x0 + w * 4.9, y0 + h * 1.62)], .06, u, 'orange'); return g
add('plan', plan(), [3, 1.4, 0])
def timet():
    """시간표 판 3 x 1.4 (아래 끝이 원점): 요일 다섯 줄, 여섯 시간"""
    g = Geo(); face(g, rect(-1.5, 0, 1.5, 1.4), .006, 'green2'); frame4(g, -1.5, 0, 1.5, 1.4, .045, 0, .014, 'post'); z = .0066; w, h = .52, .186; x0, y0 = -1.18, .085; R = random.Random(12); last = {}
    for j in range(6): slab(g, circ(.062, 14, -1.31, y0 + h * (j + .5)), z, z + .003, 'white'); dig(g, 6 - j, -1.31, y0 + h * (j + .5), .085, z + .0036, 'ink')
    for i in range(5):
        B(g, x0 + w * i + .02, y0 + 6 * h + .015, .006, x0 + w * (i + 1) - .02, 1.335, .0095, ('red', 'orange', 'yellow', 'green', 'blue')[i], .001, 'z')
        fan(g, star(.034, .5, 5, x0 + w * (i + .5), (y0 + 6 * h + .015 + 1.335) / 2), .0101, 'white')
        for j in range(6):
            if i == 2 and j == 0: continue
            m = R.choice([c for c in ('sky', 'pink', 'yellow', 'mint', 'orange', 'purple', 'cream') if c != last.get(j) and c != last.get('c')]); last[j] = last['c'] = m; x, y = x0 + w * i, y0 + h * j; face(g, rect(x + .012, y + .010, x + w - .012, y + h - .010), z + .0004, m); face(g, rect(x + .10, y + h * .56, x + w - .16, y + h * .66), z + .001, 'white' if m != 'cream' else 'inkl'); face(g, rect(x + .10, y + h * .30, x + w - .10 - .1 * (j % 2), y + h * .40), z + .001, 'white' if m != 'cream' else 'inkl')
    return g
add('timet', timet(), [3, 1.4, 0])
def keyb():
    """열쇠함 0.9 x 0.66 (가운데가 원점)"""
    g = Geo(); face(g, rect(-.45, -.33, .45, .33), .005, 'gback'); frame4(g, -.45, -.33, .45, .33, .04, 0, .014, 'wood')
    for j in range(3):
        y = .20 - .19 * j; face(g, rect(-.40, y + .035, .40, y + .05), .0056, 'woodD')
        for i in range(7):
            x = -.33 + .11 * i
            if (i * 3 + j * 5) % 7 == 0: continue
            m = ('gold', 'metal2', 'gold')[(i + j) % 3]; line(g, circ(.020, 10, x, y + .012), .010, .0064, m, True); line(g, [(x, y - .008), (x, y - .078)], .010, .0064, m); [face(g, rect(x, y - .075 + .022 * k, x + .018, y - .065 + .022 * k), .0064, m) for k in range(2)]; slab(g, circ(.016, 8, x, y + .043), .0056, .012, ('red', 'blue', 'green', 'yellow', 'purple')[(i + j * 2) % 5])
    return g
add('keyb', keyb(), [.9, .66, 0])
