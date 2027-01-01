"""첫 사냥터 "마을 앞 들판"의 요괴: 먼지 요괴, 둔갑쥐, 먼지 대왕. 흩어진 흙의 불이 스며들어 사나워진 것들이라 눈과 입속에서 호박빛이 샌다.
크기는 지금 게임의 비율 그대로다(주인공 46 에 먼지 요괴 20, 쥐 22 → 72칸에 31칸, 34칸). 먼지 대왕은 왕관까지 112칸(2.8m)으로 조금 키웠다.
부위마다 관절이 원점이고 앞이 +z. 눈과 입은 몸과 원점이 같은 따로 된 조각이라, 깜박이거나 찡그릴 때 바꿔 끼운다(움직임은 hunt/beast.js)."""
import copy, numpy as np
from vox import Vox, hsh, nd, rgb
from people import mirror, both, GOLD, WOOD, ROPE
U = .025
DUST = [0x4a3f50, 0x5b4f62, 0x6d6074, 0x807286, 0x938597, 0xa798a7, 0xbbadb6]          # 먼지: 보랏빛 도는 잿빛
DARK = 0x181117; LIGHT = 0xfff6ea; BLUSH = [0xd79a98, 0xe0a8a2]
RAT = [0x5b3a2b, 0x76503a, 0x91684a, 0xaa7f5b, 0xc0966e, 0xd3ad85]; CREAM = [0xc2a07c, 0xdcc09c, 0xeed9ba, 0xf9ecd6]; PINK = [0xb8655c, 0xd28378, 0xe69c90, 0xf3b4a6]; GRAIN = [0x9a6a24, 0xc08a30, 0xdca840, 0xf0c65c]
SILK = [0x8f7f8c, 0xaa9ba6, 0xc4b7bf, 0xdad0d3, 0xefe8e6]; GILT = [0x8f4f1e, 0xb8741f, 0xdc9a2a, 0xf3bd42, 0xffdd78]; JADE = [0x1f6d55, 0x2f9673, 0x56bf95, 0x9ae3bf]; RUBY = [0x7c1420, 0xb0212c, 0xdf3f40, 0xff8a78]
TWIG = [0x54301f, 0x74452b, 0x94603a, 0xb47c4a, 0xcd9860]; PAW = [0x4b3f50, 0x5f5163, 0x746476, 0x8a7a8a]; LEAF = [0x8c2f26, 0xb0412e, 0xcc5936, 0xe07a42]; STRAW = [0x8a5f2c, 0xb5843c, 0xd6a654, 0xeec878]

def fluff(v, L, cols, bias=0., seam=.085, deep=1.05, **k):
    """뭉게뭉게한 덩이: 둥근 송이 여럿을 겹치고, 송이와 송이가 만나는 골을 한 층 어둡게 한다. L: (가운데, 반지름[셋 가능])"""
    one = np.full(v.n, 9., np.float32); two = one.copy()
    for c, r in L:
        r = (r,) * 3 if np.isscalar(r) else r; lo = [int(max(0, np.floor(c[i] - r[i] * 1.25 - v.lo[i]))) for i in range(3)]; hi = [int(min(v.n[i], np.ceil(c[i] + r[i] * 1.25 - v.lo[i]))) for i in range(3)]; q = tuple(slice(a, b) for a, b in zip(lo, hi))
        d = np.sqrt(((v.X[q] - c[0]) / r[0]) ** 2 + ((v.Y[q] - c[1]) / r[1]) ** 2 + ((v.Z[q] - c[2]) / r[2]) ** 2); a, b = one[q], two[q]; two[q] = np.where(d < a, a, np.minimum(b, d)); one[q] = np.minimum(a, d)
    m = one < 1; v.clay(m, cols, bias=bias, deep=deep, blot=.10, grain=.03, **k); v.nudge(m & (two - one < seam) & (two < 1.25), -1); return m
def around(n, r, y, a0=0., gap=None):
    """둘레에 고르게 놓은 자리. gap 이면 앞쪽(+z) 그만큼(라디안)은 비운다"""
    out = []
    for i in range(n): a = a0 + i * 6.2832 / n; a = (a + np.pi) % (2 * np.pi) - np.pi; out += [] if gap and abs(a) < gap else [(np.sin(a) * r, y, np.cos(a) * r)]
    return out
def front(body, x, y):
    """몸의 앞면에서 (x, y) 자리의 가장 앞 칸"""
    i, j = int(np.floor(x)) - int(body.lo[0]), int(np.floor(y)) - int(body.lo[1]); k = np.flatnonzero(body.on[i, j]); return int(k.max()) if len(k) else None
def patch(body, rows, cx, cy, key, flat=None, out=1, flip=False, seed=3):
    """몸의 앞면에 한 칸 도드라지게 붙인 조각(눈, 입, 눈썹). rows 는 위에서 아래로 적은 그림, key 는 글자마다 (색, 빛). flat 이면 한 조각을 같은 깊이로 맞춘다"""
    v = Vox(body.lo, body.lo + np.array(body.n), seed); add(v, body, rows, cx, cy, key, flat, out, flip); return v
def add(v, body, rows, cx, cy, key, flat=None, out=1, flip=False):
    w, h = len(rows[0]), len(rows); rows = [r[::-1] for r in rows] if flip else rows; at = {(q, r): front(body, cx - w / 2 + q + .5, cy + h / 2 - r - .5) for r in range(h) for q in range(w) if rows[r][q] != ' '}; top = max((k for k in at.values() if k is not None), default=0)
    for (q, r), k in at.items():
        if k is None: continue
        i, j = int(np.floor(cx - w / 2 + q + .5)) - int(v.lo[0]), int(np.floor(cy + h / 2 - r - .5)) - int(v.lo[1]); z = max(k, top - flat) if flat is not None else k; c, g = key[rows[r][q]]
        for z1 in range(k + 1, z + out + 1): v.on[i, j, z1] = True; v.c[i, j, z1] = rgb(c); v.g[i, j, z1] = g; v.s[i, j, z1] = 0; v.kind[i, j, z1] = 0
    v.shut = body.on; return v
EYE = {'#': (DARK, 1 / 15), 'o': (LIGHT, .2), '-': (0x3a2a38, 1 / 15), 'b': (0xd58a8c, 1 / 15), 'm': (0x6a3038, 1 / 15), 'M': (0x2e1a24, 1 / 15), 't': (0xe2877e, 1 / 15)}

def pit(v, cx, cy, rows, deep, flip=False, rim=-3, floor=(0x0d0809, 0)):
    """앞면을 파낸 자리(눈구멍, 입속). rows 의 # 칸마다 겉에서 deep 칸을 깎고, 바닥을 검게, 둘레를 어둡게 한다"""
    w, h = len(rows[0]), len(rows); rows = [r[::-1] for r in rows] if flip else rows; hole = np.zeros(v.n[:2], bool); at = {}
    for r in range(h):
        for q in range(w):
            if rows[r][q] == ' ': continue
            x, y = cx - w / 2 + q + .5, cy + h / 2 - r - .5; k = front(v, x, y)
            if k is not None: at[int(np.floor(x)) - int(v.lo[0]), int(np.floor(y)) - int(v.lo[1])] = k
    if not at: return v
    top = max(at.values())
    for (i, j), k in at.items(): z = max(1, min(k, top - deep)); hole[i, j] = True; v.on[i, j, z + 1:] = False; v.on[i, j, z - 1:z + 1] = True; v.c[i, j, z - 1:z + 1] = rgb(floor[0]); v.kind[i, j, z - 1:z + 1] = 0; v.g[i, j, z - 1:z + 1] = floor[1]
    near = nd.binary_dilation(hole, iterations=1) & ~hole; side = np.zeros(v.n, bool); side[near] = True; v.nudge(side & v.on & (v.Z > v.lo[2] + top - deep - 1), rim); return v
def spike(v, a, b, r, cols, bend=(0, 0, 0), **k):
    """끝이 뾰족한 털 뭉치나 뿔. a 밑동, b 끝, bend 가운데가 휘는 쪽"""
    a, b, c = (np.array(q, float) for q in (a, b, bend)); m = v.line([a, a + (b - a) * .35 + c * .8, a + (b - a) * .7 + c, b], r, r * .12); v.clay(m, cols, **k); return m
def bare(v): q = copy.copy(v); q.on = v.on.copy(); return q          # 이빨을 달기 전의 몸
def tooth(v, a, b, r, cols=None, tip=.35): m = v.cap(a, b, r, tip); v.clay(m, cols or STONE, bias=.16, deep=.8, blot=.06); return m
SOOT = [0x120e13, 0x1d181f, 0x2b242b, 0x3c3338, 0x504449, 0x695a59, 0x877770]          # 그을음과 재: 밑은 검고 위는 잿빛
STONE = [0x4a4038, 0x6e6152, 0x94846c, 0xb9a88a, 0xdccdac, 0xf3e8cb]          # 이빨, 발톱: 누렇게 바랜 돌과 뼈
FIRE = {'#': (0x0d0809, 0), 'k': (0x1c0f0c, 0), 'r': (0x7a2c0a, .45), 'y': (0xe2720f, .7), 'w': (0xffab22, .9), 'W': (0xfff1b0, 1.)}          # 몸속에서 새는 흙의 불빛

def dust():
    """먼지 요괴 (원점: 땅). 등을 웅크리고 두 앞발로 땅을 짚은 그을음 덩이. 눈과 입속에서 흙의 불빛이 샌다"""
    P = {}; v = Vox((-22, 0, -28), (22, 44, 22), 7)
    L = [((0, 16.5, -4), (12.6, 11.6, 11.6)), ((0, 13.6, 5.5), (11.4, 9.8, 9.2)), ((2, 24, -7), 6.4), ((-5, 22, -5), 6.), ((6.5, 21, -4), 5.6)] + [((s * 10., 17.6, .5), (6.2, 6.4, 6.6)) for s in (1, -1)] + [((x, 6.2, z - 1), 5.4) for x, _, z in around(9, 9.8, 0, .35)]
    m = fluff(v, L, SOOT, bias=.02, seam=.10, deep=1.15); v.nudge(m & (v.Y < 7), -1); a = np.arctan2(v.X, v.Z); v.cut((v.Y < 3.6 * hsh(np.floor(a * 3.4), 2.) - .2) & (np.abs(v.X) > 2))
    for x, y, z, X, Y, Z, r in ((0, 27, -5, 1, 38, -15, 4.2), (6, 25, -5, 10, 34, -15, 3.8), (-6, 25, -5, -11, 35.5, -13, 3.9), (11, 20, -5, 18.5, 27, -14, 3.4), (-11, 20, -5, -18, 26, -15, 3.4), (3, 21, -13, 5, 27.5, -25, 3.8), (-4, 19, -13, -7, 25, -25, 3.7), (9, 13, -11, 14, 16, -22, 3.4), (-9, 13, -11, -15, 17, -21, 3.3), (0, 11, -14, 0, 13, -26, 3.6)): spike(v, (x, y, z), (X, Y, Z), r, SOOT, (0, 1.6, 0), bias=.06)          # 뒤로 곤두선 먼지 갈기
    for s in (1, -1): q = v.cap((s * 1., 16.9, 13.6), (s * 10.4, 23.2, 7.6), 2.7, 1.7); v.clay(q, SOOT, bias=.20)          # 안쪽으로 내리꽂힌 눈두덩
    eye = ['##       ', '####     ', '######## ', ' ########', '  #######', '    #### ']
    pit(v, -5.6, 16.4, eye, 3); pit(v, 5.6, 16.4, eye, 3, flip=True); maw = ['      ######      ', '   ############   ', '  ##############  ', ' ################ ', '##################', '##################', '####  ######  ####', '##      ##      ##']; pit(v, 0, 8.4, maw, 5); v0 = bare(v)
    for x, L0, r in ((-7.4, 3.2, 1.2), (-4.7, 5., 1.5), (-1.7, 3.2, 1.3), (1.4, 3.4, 1.3), (4.5, 5.2, 1.5), (7.3, 3., 1.2)): y = 12.4 - .055 * x * x; z = (front(v, x, y + 1.8) or 0) + v.lo[2] - .4; tooth(v, (x, y + 1., z), (x * .96, y - L0, z + 1.), r, tip=.45)
    for x, L0, r in ((-6., 3.4, 1.3), (-3.1, 3.8, 1.35), (0, 2.8, 1.2), (3.1, 4., 1.35), (6., 3.2, 1.3)): y = 4.6 - .035 * x * x; z = (front(v, x, y - 2) or 0) + v.lo[2] - .6; tooth(v, (x, y - 1., z), (x, y + L0, z + .8), r, tip=.45)
    v.finish(); P['body'] = v
    dim = ['    kkkkkkkk    ', '  kkrrrrrrrrkk  ', ' krrryyyyyyrrrk ', 'krryyrrrrrryyrrk', 'krrrkk    kkrrrk']; hot = ['    ryyyyyyr    ', '  rywwwwwwwwyr  ', ' rywwWWWWWWwwyr ', 'rywwWWwwwwWWwwyr', 'ryyywwy  ywwyyyr', 'rr              rr'[:16]]
    def look(rows, mouth): e = patch(v0, rows, -5.4, 16.2, FIRE, flat=1); add(e, v0, rows, 5.4, 16.2, FIRE, flat=1, flip=True); add(e, v0, mouth, 0, 8.6, FIRE, flat=1); return e
    P['eyes'] = look(['y       ', 'wwy     ', ' wWwwy  ', '  yWWWw ', '    yyy '], dim); P['brow'] = look(['wy      ', 'wWwy    ', 'ywWWwy  ', ' ywWWWw ', '   ywWw '], hot); P['shut'] = look(['        ', 'rr      ', ' ryyr   ', '   ryyy ', '        '], hot)
    q = Vox((-9, -17, -7), (9, 6, 18), 5); fluff(q, [((0, 0, 0), 4.7), ((1.4, -3.6, 2.4), 4.1), ((2.2, -7.6, 4.8), 3.7), ((1.8, -11., 7.4), (4.6, 3.3, 4.6))], SOOT, bias=.06, seam=.08)
    for t in (-.52, 0, .52): tooth(q, (1.8 + 4.2 * np.sin(t), -11, 7.4 + 3.6 * np.cos(t)), (1.8 + 9.4 * np.sin(t), -14.2, 7.4 + 8.6 * np.cos(t)), 1.35, tip=.5)
    both(P, 'arm', q)          # 앞발 (원점: 어깨)
    q = Vox((-7, -7, -13), (7, 8, 7), 9); fluff(q, [((0, 0, 1), 4.4), ((-2, 1.4, -2), 3.2), ((1.8, .4, -3.4), 3.), ((0, 1.8, -6.4), 2.1), ((.6, 2.6, -9.4), 1.3)], SOOT, bias=.10); P['puff'] = q; return P          # 몸에서 떨어져 나와 끌려오는 먼지
LOBE = ([0, .20, .42, .62, .80, 1.02, 1.22, 1.45, 1.70, 1.95, 2.2, 2.6, 3.14], [1., .72, .46, .74, .96, .62, .42, .62, .80, .50, .34, .40, .22])          # 단풍잎의 들쭉날쭉한 둘레(꼭대기에서 잰 각, 가운데에서의 거리)
def leaf(v, x, y, R=9.5):
    """단풍잎 한 장(앞을 보고 선 모습). 꼭지가 (x, y)"""
    a = np.arctan2(v.X - x, v.Y - y - R * .62); d = np.hypot(v.X - x, v.Y - y - R * .62) / R; m = (d < np.interp(np.abs(a), *LOBE) + .04) & (np.abs(v.Z - .5) < .6); v.clay(m, LEAF, bias=.10, deep=.3, blot=.5)
    vein = np.minimum.reduce([np.abs(np.abs(a) - k) for k in (0, .80, 1.70)]) * d < .05; v.nudge(m & vein & (d < .8), -1); v.put(v.cap((x, y - 2, .5), (x, y + R * .5, .5), .7), LEAF[:1]); return v

FUR = [0x16100f, 0x231917, 0x342621, 0x48362d, 0x5f483a, 0x7a5f4c]; HIDE = [0x4a332a, 0x67493a, 0x866149, 0xa67d5e]; SKIN = [0x3c2423, 0x5a3733, 0x7b4d45, 0x9b6a5c]; GUM = [0x2a0d10, 0x4d181b, 0x742a28]; ENAMEL = [0x7c5524, 0xb08238, 0xdcb25c, 0xf4dc96]
def rat():
    """들쥐 요괴 (몸통의 원점: 엉덩이 쪽 땅에서 9칸). 굽은 등에 털을 곤두세우고 누런 앞니를 드러낸다"""
    P = {}; v = Vox((-14, -10, -22), (14, 27, 20), 7); m = v.ell((0, 2.2, -5.6), (9.2, 9.6, 9.8), 2.2) | v.ell((0, 5.6, 1.5), (7.2, 7.4, 8.6)) | v.ell((0, 2.4, 9), (7.7, 7.4, 7.), 2.2); v.clay(m, FUR, bias=.05, blot=.24, grain=.06)
    under = (v.Y < -2.4 - .03 * v.X ** 2 + .30 * np.maximum(0, v.Z - 2)) & m; v.clay(under, HIDE, bias=-.04, blot=.2, only=True); v.nudge(m & (np.abs(v.X) > 3.6) & (v.Z > -3) & (v.Z < 7.5) & (v.Y > -2) & (v.Y < 7) & ((v.Z + .45 * v.Y + 40) % 3.4 < 1.1), -2); tufts(v, m & ~under, .07)          # 드러난 갈비
    for z, y, h, back in ((-11, 8.4, 5, 7), (-6.5, 10.6, 7.5, 7), (-2, 12., 8.5, 7), (2.5, 11.8, 8., 7), (7., 9., 7., 6.5), (11, 7.4, 5, 6)):
        for x in (0, 3.4, -3.4): spike(v, (x, y - .2 * abs(x) - 1.4, z), (x * 1.7, y + h - .8 * abs(x), z - back), 2.3, FUR, (0, .8, 0), bias=.02)
    v.finish(); P['body'] = v
    v = Vox((-15, -14, -12), (15, 16, 24), 5); m = v.ell((0, 1.4, 1.2), (8.6, 7.4, 8.4), 2.3) | v.cap((0, -.2, 6), (0, -2.2, 16.8), 5.3, 2.9, .9); v.clay(m, FUR, bias=.10, blot=.18, grain=.05); cheek = (v.Y < -1.8 - .04 * (v.Z - 6)) & m; v.clay(cheek, HIDE, bias=.0, blot=.16, only=True); tufts(v, m & ~cheek, .06)
    for s in (1, -1):
        v.clay(v.cap((s * 1.4, 3.9, 11.2), (s * 8., 8.2, 3.2), 2.3, 1.7), FUR, bias=.16)          # 내리꽂힌 눈두덩
        for y, z, L0 in ((-1.6, 2., 7.), (1.6, .4, 6.), (-3.8, 3.6, 5.)): spike(v, (s * 6.6, y, z), (s * (7.6 + L0 * .6), y - 1.4, z - L0), 2., FUR, bias=.04)          # 뺨의 거친 털
    v.cut((v.Y < -4.6) & (v.Z > 6)); lip = m & (v.Y < -3.) & (v.Y > -4.8) & (v.Z > 6); v.clay(lip, GUM, bias=.10, only=True); v.clay(v.ell((0, -1.3, 19.), (2.2, 1.7, 1.8)), [0x1c0d10, 0x3a1b1e, 0x6a3836], bias=.12)
    eye = ['##     ', '#####  ', '#######', ' ######', '  #### ']; pit(v, -4.9, 2.6, eye, 2); pit(v, 4.9, 2.6, eye, 2, flip=True)
    for s in (1, -1): tooth(v, (s * 1.25, -3.4, 17.2), (s * 1.05, -10.6, 17.2), 1.45, ENAMEL, .8); tooth(v, (s * 3.2, -3.8, 14.2), (s * 3., -6.8, 14.6), 1.05, ENAMEL); tooth(v, (s * 3.9, -3.8, 11.), (s * 3.7, -6.2, 11.3), .95, ENAMEL)
    v.finish(); P['head'] = v
    def look(rows): e = patch(v, rows, -4.9, 2.6, FIRE, flat=3); return add(e, v, rows, 4.9, 2.6, FIRE, flat=3, flip=True)
    P['eyes'] = look(['y      ', 'wwy    ', ' wWWwy ', '  ywWw ', '       ']); P['brow'] = look(['wy     ', 'wWwy   ', 'ywWWwy ', '  wWWw ', '   yy  ']); P['shut'] = look(['       ', 'r      ', ' ryyr  ', '   ryy ', '       '])
    q = Vox((-8, -10, -5), (8, 7, 17), 5); m = q.cap((0, -1.6, 0), (0, -3.6, 11.4), 4.2, 2.3, .8); q.clay(m, HIDE, bias=-.06, blot=.16); q.clay(m & (q.Y > -2.2 - .12 * q.Z), GUM, bias=.10, only=True)
    for s in (1, -1): tooth(q, (s * .95, -3., 12.), (s * .9, 1.8, 12.8), 1.1, ENAMEL, .6); tooth(q, (s * 2.7, -2.4, 9.2), (s * 2.7, .4, 9.4), .95, ENAMEL)
    for x, z in ((0, 8), (2, 5), (-2, 5.4)): spike(q, (x, -4.4, z), (x * 1.3, -8.6, z - 3.2), 1.4, FUR, bias=.02)
    P['jaw'] = q          # 아래턱 (원점: 턱 관절)
    v = Vox((-11, -3, -5), (11, 18, 5), 6); d = np.hypot(v.X / 6.4, (v.Y - 6.6) / 7.8); m = (d < 1) & (np.abs(v.Z + 1.4 * (1 - d)) < 1.5) & ~(np.hypot(v.X - 6., v.Y - 9.4) < 2.6) & ~(np.hypot(v.X - 1.6, v.Y - 15.2) < 1.9) & ~(np.hypot(v.X + 6.4, v.Y - 5.) < 1.7); v.clay(m, FUR, bias=.10, blot=.10); v.clay(m & (d < .70) & (v.Z > -1.4), SKIN, bias=.02, deep=.6, blot=.10, only=True); both(P, 'ear', v)          # 뜯긴 귀 (원점: 밑동)
    for n, r0, r1, L0 in (('tail1', 2.0, 1.7, 11), ('tail2', 1.7, 1.3, 11), ('tail3', 1.3, .6, 11)): v = Vox((-4, -4, -14), (4, 4, 4), 3); v.clay(v.cap((0, 0, 0), (0, 0, -L0), r0, r1), SKIN, bias=.02, blot=.10); v.nudge(np.abs((v.Z + 40) % 3 - 1.5) < .6, -1); P[n] = v
    v = Vox((-7, -11, -8), (8, 7, 13), 4); v.clay(v.ell((0, -.4, -.4), (4.8, 6., 6.2)), FUR, bias=.06, blot=.16); v.clay(v.cap((0, -3.5, -2.6), (0, -7.4, -1.6), 2.5, 1.7), FUR, bias=-.02); v.clay(v.cap((0, -7.8, -1.6), (0, -8., 5.4), 1.9, 1.9) & (v.Y > -9), SKIN, bias=.02)
    for x in (-1.9, 0, 1.9): tooth(v, (x, -7.8, 5.6), (x * 1.4, -8.7, 9.6), .95, tip=.45)
    both(P, 'hind', v); v = Vox((-6, -11, -5), (6, 5, 10), 4); v.clay(v.cap((0, 0, 0), (.4, -4.6, -1.2), 3.1, 2.1), FUR, bias=.06); v.clay(v.cap((.4, -4.6, -1.2), (0, -7.6, 1.8), 1.9, 1.6), SKIN, bias=.0); v.clay(v.ell((0, -7.9, 2.4), (2.4, 1.5, 2.6)) & (v.Y > -9), SKIN, bias=.04)
    for x in (-1.8, 0, 1.8): tooth(v, (x, -7.8, 4.), (x * 1.5, -8.8, 7.8), .95, tip=.45)
    both(P, 'fore', v); return P
def tufts(v, m, share):
    """털의 결: 겉칸 몇을 골라 앞뒤로 짧은 줄을 만든다"""
    s = v.shell(v.on) & m; k = hsh(np.floor(v.X / 2), np.floor(v.Y / 2 + v.Z * .25), np.floor(v.Z / 4), 3); v.nudge(s & (k < share), -1); v.nudge(s & (k > 1 - share), 1)

MASK = [0x1a1719, 0x2e2a2a, 0x484140, 0x675d55, 0x8a7d6c, 0xad9f86, 0xcdbfa1]          # 이끼 낀 잿빛 기와
def king():
    """먼지 대왕 (원점: 땅). 무너진 사당의 먼지가 뭉친 산 같은 몸에, 귀면와(도깨비 얼굴 기와)가 얼굴로 박혔다. 삼킨 흙의 불이 눈과 입속에서 탄다.
    얼굴의 가운데는 50칸 높이. 아래턱, 왕관, 팔, 발, 뽑아 든 장승은 따로 움직인다"""
    P = {}; v = Vox((-62, 2, -62), (62, 116, 58), 11); r = np.random.default_rng(8)
    L = [((0, 60, -12), (36, 30, 31)), ((0, 35, -1), (36, 28, 33)), ((0, 50, 17), (27, 27, 23)), ((30, 62, -3), (17, 16.5, 18.5)), ((-30, 62, -3), (17, 16.5, 18.5))]; n = 62
    for i in range(n):
        y = 1 - 2 * (i + .5) / n; k = np.sqrt(1 - y * y); a = i * 2.39996 + .5; x, z = np.sin(a) * k, np.cos(a) * k
        if z > .42 and abs(x) < .66 and y > -.72: continue                                # 얼굴 자리는 비운다
        L.append(((x * 37, 48 + y * 35, z * 35 - 4), 9 + r.random() * 6.5))
    m = fluff(v, L, SOOT, bias=.05, seam=.07, deep=1.2); v.nudge(m & (v.Y < 24), -1); v.nudge(m & (v.soft > .80), 1); v.nudge(m & (v.soft < .22), -1)
    for i in range(30):                                                                  # 갈기: 얼굴 둘레와 등에서 뒤로 곤두선다
        ring = i < 13; t = (-2.1 + 4.2 * i / 12) if ring else 0; q = (i - 13) * 2.39996; h = r.random()
        if ring: u = np.array([np.sin(t), np.cos(t) * .9, 0]); a = np.array([0, 52, 4]) + u * 30; b = a + u * (15 + 7 * h) + np.array([0, 3, -15 - 5 * h]); R = 6.4
        else: y = .15 + .8 * ((i - 13) / 17); k = np.sqrt(1 - y * y); u = np.array([np.sin(q) * k, y, -abs(np.cos(q)) * k]); a = np.array([0, 50, -8]) + u * np.array([36, 36, 31]); b = a + u * (13 + 8 * h) + np.array([0, 4, -8]); R = 5.6
        spike(v, a, b, R, SOOT, (0, 2.4, 0), bias=.08)
    junk(v); rope(v); v.finish()
    # 얼굴: 앞뒤 높이를 그림처럼 셈해 기와 한 장으로 빚는다
    X, Y = v.X[:, :, 0], v.Y[:, :, 0]; u = np.abs(X); h = np.zeros(X.shape); ok = (u / 28.5) ** 2.5 + np.abs((Y - 54) / 24.5) ** 2.5 < 1; ok &= ~((X > 17) & (Y > 66 - .5 * (X - 17) + 1.6 * np.sin(X * 1.3))) & ~((X < -24) & (Y < 42 + .8 * (X + 30)))          # 한쪽 귀퉁이가 깨졌다
    def ridge(pts, r0, r1, H):
        k = len(pts) - 1
        for i in range(k):
            (x0, y0), (x1, y1) = pts[i], pts[i + 1]; dx, dy = x1 - x0, y1 - y0; t = np.clip(((u - x0) * dx + (Y - y0) * dy) / (dx * dx + dy * dy), 0, 1); q = np.hypot(u - x0 - t * dx, Y - y0 - t * dy); R = r0 + (r1 - r0) * (i + t) / k; np.maximum(h, H * np.sqrt(np.clip(1 - (q / R) ** 2, 0, 1)), out=h)
    def bump(x0, y0, rx, ry, H): np.maximum(h, H * np.sqrt(np.clip(1 - ((u - x0) / rx) ** 2 - ((Y - y0) / ry) ** 2, 0, 1)), out=h)
    ridge([(2.5, 57.5), (9, 60), (17, 65), (25, 72)], 4.9, 2.4, 8); ridge([(9, 61), (11, 69)], 2.8, 1., 6); ridge([(15, 64), (18.5, 73)], 2.8, 1., 6); ridge([(21, 68), (26, 77)], 2.6, 1., 5)          # 불꽃 눈썹
    ridge([(0, 62), (0, 50)], 3., 4., 7); bump(0, 47, 6, 4.8, 11); bump(6.2, 46, 4.2, 3.8, 8.5); ridge([(8, 47), (14, 43), (20, 35)], 2.2, 2., 4.5); bump(20, 47, 6.5, 6.5, 5); ridge([(0, 41.5), (8, 42), (16, 39), (21, 32)], 2.7, 2., 6)          # 들창코, 팔자 주름, 광대, 윗입술
    base = 44.5 - (u / 28) ** 2 * 11 - np.abs((Y - 52) / 26) ** 2.4 * 8; eye = ((u - 12.6) * .93 + (Y - 54.6) * -.36) ** 2 / 7.6 ** 2 + ((Y - 54.6) * .93 + (u - 12.6) * .36 * -1) ** 2 / 4.7 ** 2
    hole = (np.hypot((u - 4.6) / 1.9, (Y - 44.6) / 1.5) < 1); mouth = (u < 20.5) & (Y < 40 - .022 * u ** 2) & (Y > 20); wrinkle = (np.abs(u - 1.9) < .6) & (Y > 57) & (Y < 65) | (np.abs(Y - 69.5 - .1 * u) < .6) & (u < 7)
    top = base + h - 5.5 * np.clip(1.25 - eye, 0, 1) ** .5 * (eye < 1.25) - 4 * hole - 1.6 * wrinkle; slab = ok[..., None] & ~mouth[..., None] & (v.Z < top[..., None]) & (v.Z > (base - 7)[..., None]); far = ok[..., None] & (v.Z >= top[..., None]); v.on[far] = False
    w = Vox(v.lo, v.lo + np.array(v.n), 11); w.clay(slab, MASK, bias=-.02, deep=1.2, blot=.26, grain=.08, gloss=.2); crack = np.abs(Y - 60 - 1.1 * (X + 9) - 2.2 * np.sin(X * .7)) < .55; crack &= (X < -6) & (X > -24); crack |= (np.abs(X - 15 - 1.4 * np.sin(Y * .6)) < .55) & (Y < 50) & (Y > 33); w.nudge(slab & crack[..., None], -4); w.nudge(slab & (eye < 1.9)[..., None] & (v.Z > (base - 8)[..., None]), -2); moss = (v.soft > .66) & (Y[..., None] > 60); w.clay(slab & moss, [0x2a2c1c, 0x3f4428, 0x5a6138, 0x7a8149], bias=.05, only=True)
    w.finish(); v.on |= w.on; v.c[w.on] = w.c[w.on]; v.g[w.on] = 0; v.s[w.on] = w.s[w.on]; v.kind[w.on] = 0
    deep = (u < 18.5) & (Y < 39 - .024 * u ** 2) & (Y > 22 + .012 * u ** 2); cave = deep[..., None] & (v.Z > 27); v.on &= ~cave; floor = deep[..., None] & (v.Z > 25) & (v.Z <= 27) & v.on; v.c[floor] = rgb(0x1a0b07); v.g[floor] = 0; wall = nd.binary_dilation(deep, iterations=2) & ~deep; q = wall[..., None] & (v.Z > 27) & (v.Z < 41) & v.on & ~slab; v.c[q] *= .45; v0 = bare(v)          # 목구멍
    for x, L0, r0 in ((2.4, 5, 2.), (-2.4, 6.5, 2.), (7., 7.5, 1.9), (-7., 5.5, 1.9), (11.4, 6., 1.8), (-11.4, 7., 1.8)): tooth(v, (x, 40.5 - .02 * x * x, 41 - .018 * x * x), (x, 39.6 - L0 - .02 * x * x, 42.5 - .018 * x * x), r0, tip=.6)
    for s in (1, -1): tooth(v, (s * 15.6, 39.5, 38.5), (s * 15.4, 23.5, 43.5), 3.1, tip=.6)          # 송곳니
    v.done = False; v.finish(); P['body'] = v
    def glare(cx, hot, flip, open=1.):
        rows = []
        for y in np.arange(5, -6, -1.):
            row = ''
            for x in np.arange(-8, 9, 1.):
                e = ((x * .93 + y * .36) / 7.) ** 2 + ((y * .93 - x * .36) / (4.2 * open)) ** 2; d = np.hypot(x - 1.2, y * .8); row += ' ' if e > 1 or y > 1.9 - .46 * x and open > .5 else ('#' if abs(x - 1.2) < .9 and hot and abs(y) < 3.4 else 'W' if d < 2.7 and hot else 'w' if d < 4.6 and hot else 'y' if e < .72 else 'r')
            rows.append(row)
        return rows, cx, flip
    def eyes(hot, open=1.): e = patch(v0, ['#'], 0, 60, FIRE); e.on[:] = False; [add(e, v0, *(lambda g: (g[0], g[1], 54.6))(glare(s * 12.6, hot, s > 0, open)), FIRE, flat=3, flip=s > 0) for s in (-1, 1)]; return e
    P['eyes'] = eyes(1); P['nap'] = eyes(0, .30); P['dizzy'] = eyes(0, .9)
    X1 = np.arange(-17, 18); rows = []
    for y in range(38, 22, -1): rows.append(''.join(' ' if not (22.5 + .012 * x * x < y < 38.5 - .024 * x * x) else 'W' if (k := np.hypot(x / 15., (y - 27) / 10.) + .16 * np.sin(x * 1.3 + y * .7)) < .42 else 'w' if k < .66 else 'y' if k < .88 else 'r' for x in X1))
    P['roar'] = patch(v0, rows, 0, 30.5, FIRE, flat=2); P['mouth'] = patch(v0, [r0.replace('r', 'k').replace('y', 'k').replace('w', 'r').replace('W', 'y') for r0 in rows], 0, 30.5, FIRE, flat=2)          # 입속의 불
    # 아래턱 (원점: 턱 관절, 몸에서 (0, 36, 20))
    q = Vox((-24, -44, -8), (24, 12, 32), 11); X, Y = q.X[:, :, 0], q.Y[:, :, 0]; u = np.abs(X); front_z = 22.5 - (u / 22) ** 2 * 12; lip = -6.5 + .016 * u ** 2; plate = (u < 20.5 - .05 * (Y + 10) ** 2 * (Y < -10)) & (Y < lip) & (Y > -21 + .018 * u ** 2); bulge = 3.4 * np.exp(-((u) / 5.5) ** 2 - ((Y + 15) / 4) ** 2) + 2.4 * np.exp(-((Y - lip + 2) / 1.8) ** 2)
    jaw = plate[..., None] & (q.Z < (front_z + bulge)[..., None]) & (q.Z > (front_z - 6)[..., None]); side = (np.abs(q.X) > 15) & (np.abs(q.X) < 20.5) & (q.Y < 0) & (q.Y > -15) & (q.Z > -2) & (q.Z < 14); q.clay(jaw | side, MASK, bias=-.04, deep=1.2, blot=.26, grain=.08, gloss=.2); q.nudge(jaw & (np.abs(Y + 11 - .5 * np.sin(X)) < .5)[..., None] & (np.abs(q.X) > 6), -2)
    for x, L0, r0 in ((0, 5.5, 1.8), (4.7, 7., 1.8), (-4.7, 6., 1.8), (9., 5.5, 1.7), (-9., 7., 1.7)): z = 19.8 - (x / 22) ** 2 * 12; tooth(q, (x, -8, z), (x, -7 + L0, z + .8), r0, tip=.5)
    for s in (1, -1): tooth(q, (s * 13, -8.5, 16.5), (s * 15.5, 6.5, 19.5), 2.9, tip=.7)          # 위로 솟은 엄니
    for x, L0, z in ((0, 21, 15), (5.5, 17, 14), (-5.5, 18, 14.5), (11, 13, 11), (-11, 14, 11), (2.8, 15, 9), (-3, 14, 9)): spike(q, (x, -17, z), (x * 1.15, -19 - L0, z - 3), 4.4, SOOT, (0, 0, 2.), bias=.04)          # 먼지 수염
    P['jaw'] = q
    v = Vox((-20, -58, -20), (20, 16, 26), 6); fluff(v, [((0, -1, 0), 12.5), ((1.5, -11, -1), 11), ((.5, -20, -1), 10.2), ((0, -29, 1), 11.5), ((-1, -37, 4), (12.5, 10, 12.5)), ((5, -31, 7), 7.), ((-6, -30, 6), 7.)], SOOT, bias=.09, seam=.07)
    for x, y, z in ((9, -4, -4), (7, -14, -7), (8, -24, -6)): spike(v, (x * .8, y, z), (x + 7, y + 5, z - 10), 4.6, SOOT, bias=.10)
    for x in (-8.5, -2.8, 2.8, 8.2): tooth(v, (x * .9, -41, 10), (x * 1.15, -52, 15.5), 3., tip=.7)
    both(P, 'arm', v)          # 팔 (원점: 어깨)
    v = Vox((-16, -11, -15), (16, 10, 28), 6); m = v.ell((0, -3, 4.2), (12, 8.6, 14.5), 2.5) & (v.Y > -9.8); v.clay(m, SOOT, bias=.05, blot=.16); v.nudge(m & (v.Y > 2), 1)
    for x in (-7, 0, 7): tooth(v, (x, -5.5, 15), (x * 1.15, -9., 25), 3., tip=.8)
    both(P, 'foot', v); P['crown'] = crown(); P['totem'] = totem(); return P
def rope(v):
    """몸에 감겼다 끊어진 금줄. 왼새끼 줄에 한지 조각이 달렸다"""
    full = v.on.copy(); pts = []; c = np.array([0, 50, -4.])
    for t in np.linspace(.52, 2.9, 46):          # 어깨 위에서 등을 돌아 옆구리로
        d = np.array([np.sin(t) * 1.0, .86 - .62 * (t - .5), np.cos(t) * .9]); d /= np.linalg.norm(d); k = np.arange(64, 20, -.5); q = np.floor(c + d * k[:, None] - v.lo).astype(int); inside = (q >= 0).all(1) & (q < np.array(v.n)).all(1); hit = np.zeros(len(k), bool); hit[inside] = full[tuple(q[inside].T)]; pts.append(c + d * (k[np.argmax(hit)] + 1.2) if hit.any() else None)
    pts = [p for p in pts if p is not None]; m = v.line(pts, 2.1); v.clay(m, [0x4a3119, 0x6f4c24, 0x997034, 0xc49a50, 0xe3c27a], bias=.12); v.nudge(m & ((v.X + v.Y * 1.4 + v.Z + 300) % 5 < 1.6), -2)
    for i in (5, 13, 21, 30, 39): p = pts[min(i, len(pts) - 1)]; w = v.box(p[0] - 2.4, p[0] + 2.4, p[1] - 11, p[1] - .5, p[2] - 1.2, p[2] + 1.2) | v.box(p[0] - 4.2, p[0] + .6, p[1] - 16, p[1] - 9, p[2] - 1., p[2] + 1.4); v.clay(w & ~full, [0x8d8268, 0xb9ad8d, 0xdcd2b2, 0xf2ead0], bias=.14, blot=.2)
def junk(v):
    """몸에 박힌 것들: 짚신 한 짝, 이 빠진 사발, 돌, 나뭇가지, 엽전"""
    def frame(a, e, r, c=(0, 48, -1)):
        d = np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)]); t = np.array([np.cos(a), 0, -np.sin(a)]); u = np.cross(d, t); p = np.array(c) + d * r; q = [v.X - p[0], v.Y - p[1], v.Z - p[2]]; f = lambda k: q[0] * k[0] + q[1] * k[1] + q[2] * k[2]; return f(t), f(u), f(d)          # 옆, 위, 밖
    a, b, n = frame(-1.02, .10, 46); c, s = np.cos(.5), np.sin(.5); a, b = a * c - b * s, a * s + b * c; sole = (np.abs(a / (5.2 - .05 * b)) ** 2.5 + np.abs(b / 11.5) ** 2.5 < 1) & (np.abs(n) < 1.6); v.clay(sole, STRAW, bias=.05); v.nudge(sole & ((np.floor(a / 2) + np.floor(b / 2)) % 2 == 0), -1); rim = (np.abs(a / (5.6 - .05 * b)) ** 2.5 + np.abs(b / 12) ** 2.5 < 1) & ~(np.abs(a / (3.4 - .05 * b)) ** 2.5 + np.abs(b / 9.6) ** 2.5 < 1) & (n > 0) & (n < 4.6 - .12 * b); v.clay(rim, STRAW, bias=.16)
    a, b, n = frame(.86, .62, 47); d = np.hypot(a, n - 1.5); bowl = (np.hypot(a, b) < 8.5 * np.sqrt(np.clip((n + 5) / 9, 0, 1))) & (n > -5) & (n < 4) & ~((np.hypot(a, b) < 6.9 * np.sqrt(np.clip((n + 3.4) / 8, 0, 1))) & (n > -3.4)) & ~((a > 2) & (b > 2) & (n > 0)); v.clay(bowl, [0x8d98a6, 0xb6bfc6, 0xd9dcda, 0xf4f0e6], bias=.14); v.put(bowl & (np.abs(n - 1.6) < .7), [0x3d5fa0, 0x5077b8])
    for p, e, r, w in ((.9, -.18, 41, 7), (-.95, -.32, 40, 8.5), (2.2, .2, 40, 9), (-2.4, .4, 40, 8), (1.6, -.5, 38, 7.5)):          # 박힌 돌
        a, b, n = frame(p, e, r); d = np.abs(a / w) ** 1.6 + np.abs(b / (w * .7)) ** 1.6 + np.abs(n / (w * .8)) ** 1.6; m = d < 1; v.clay(m, [0x2b2a2e, 0x424046, 0x5d5a5e, 0x7d7873, 0xa09888], bias=.08, blot=.22)
    v.put(v.line([(30, 70, 2), (41, 80, 4), (50, 92, 3)], 1.7, .9) | v.line([(42, 81, 4), (50, 82, 8)], 1.2, .7) | v.line([(45, 85, 4), (43, 93, 6)], 1., .7), TWIG[:3])
    a, b, n = frame(1.25, -.12, 46.5); d = np.hypot(a, b); coin = (d < 4.6) & (np.abs(n) < 1.3) & ~((np.abs(a) < 1.2) & (np.abs(b) < 1.2)); v.clay(coin, GILT, bias=.10, gloss=.5)
def crown():
    """금관 (원점: 테의 밑 한가운데). 出 모양 세움 장식 셋과 사슴뿔 모양 둘, 곱은옥과 루비"""
    v = Vox((-24, -7, -24), (24, 40, 24), 3); d = np.hypot(v.X, v.Z); band = (np.abs(d - 16.4) < 1.5) & (v.Y > 0) & (v.Y < 8); v.clay(band, GILT, bias=.10, gloss=.6); v.nudge(band & ((np.abs(v.Y - 1) < .6) | (np.abs(v.Y - 7) < .6)), 1); th = np.arctan2(v.X, v.Z); v.nudge(band & (np.abs(v.Y - 4) < 1.1) & (np.abs((th * 16.4 + 200) % 5.15 - 2.57) < 1.1), 1)
    def up(a, kind):
        u = v.X * np.cos(a) - v.Z * np.sin(a); n = v.X * np.sin(a) + v.Z * np.cos(a); y = v.Y; w = np.abs(u); thick = np.abs(n - 16.4 - np.maximum(0, y - 8) * .07) < 1.15
        if kind: m = (w < 1.7) & (y > 5) & (y < 32) | (np.abs(y - 15) < 1.4) & (w < 8.2) | (np.abs(w - 7.1) < 1.3) & (y > 13.6) & (y < 21) | (np.abs(y - 23.5) < 1.4) & (w < 6.6) | (np.abs(w - 5.5) < 1.3) & (y > 22.2) & (y < 28.5); m |= (w + np.abs(y - 33) < 3.4) | (np.abs(w - 7.1) + np.abs(y - 22) < 2.4) | (np.abs(w - 5.5) + np.abs(y - 29.3) < 2.3)
        else: f = np.sign(np.sin(a)) * u; m = (np.abs(f - (y - 6) * .22) < 1.6) & (y > 5) & (y < 31) | (np.abs((y - 14) - (-f) * .9) < 1.9) & (f < 1) & (f > -7) | (np.abs((y - 20) - (f - 3) * .9) < 1.9) & (f > 2) & (f < 10); m |= np.hypot(f - 5.6, y - 32) < 2.1
        m &= thick; v.clay(m, GILT, bias=.16, gloss=.6); out = (np.abs(n - 18.2 - np.maximum(0, y - 8) * .07) < .8)
        if kind: v.clay(out & (np.hypot(w - 7.1, y - 11) < 1.7) & (n > 0), JADE, bias=.2, gloss=.5); v.clay(out & (np.hypot(w, y - 19.4) < 1.9), JADE, bias=.24, gloss=.5); v.clay(out & (np.hypot(w - 5.5, y - 19.6) < 1.4), JADE, bias=.1, gloss=.5)
    for a, k in ((0, 1), (1.12, 1), (-1.12, 1), (2.45, 0), (-2.45, 0)): up(a, k)
    v.clay((np.abs(v.X) + np.abs(v.Y - 4) < 4.7) & (v.Z > 15) & (v.Z < 20.5), RUBY, bias=.12, gloss=.8); v.put((np.abs(v.X + 1.2) < .9) & (np.abs(v.Y - 5) < .9) & (np.abs(v.Z - 20.5) < .6), [0xffd8cc], glow=.3); v.clay((np.abs(np.abs(v.X) + np.abs(v.Y - 4) - 5.6) < .9) & (v.Z > 15) & (v.Z < 19), GILT, bias=.3, gloss=.6)
    for a in np.arange(-5, 6) * .33:
        if abs(a) < .2: continue
        x, z = np.sin(a) * 17.6, np.cos(a) * 17.6; v.clay(v.ell((x, -2.2, z), (1.3, 2.6, 1.3)), JADE if int(round(a / .33)) % 2 else GILT, bias=.16, gloss=.5)          # 테 밑에 달린 드리개
    return v
def totem():
    """뽑아 든 장승 (원점: 쥔 자리). 마을을 지키던 것을 뿌리째 뽑아 몽둥이로 쓴다. 밑동은 부러져 뾰족하고 흙이 묻었다"""
    BARK = [0x24160f, 0x3a2418, 0x553723, 0x734d30, 0x936640, 0xb38455]; v = Vox((-20, -48, -18), (20, 96, 20), 5); a = np.arctan2(v.X, v.Z); R = np.interp(v.Y, [-44, -36, 30, 42, 60, 90], [2.2, 4.4, 5.4, 8.6, 9.6, 10.2]); m = (np.hypot(v.X, v.Z) < R) & (v.Y > -44 + 5 * hsh(np.floor(a * 2), 3.)) & (v.Y < 89); v.clay(m, BARK, bias=.06, blot=.16); v.nudge(m & (hsh(np.floor(a * 3.4), np.floor(v.Y / 15), 2.) < .28), -1); v.nudge(m & (np.abs(a - .5 - .04 * np.sin(v.Y * .3)) < .07) & (v.Y > 20), -3)
    hat = (np.hypot(v.X, v.Z) < 12.5) & (v.Y > 84) & (v.Y < 88) | (np.hypot(v.X, v.Z) < 8.6) & (v.Y > 86) & (v.Y < 95); v.clay(hat & ~((v.X > 3) & (v.Y > 89)), [0x140f12, 0x241b1e, 0x3a2c2c, 0x574541], bias=.06)          # 깨진 벙거지
    for s in (1, -1): v.clay(v.ell((s * 4.6, 75, 8.4), (3.5, 3.5, 3.)), [0x8d7a5c, 0xc0ab83, 0xe7d8b0], bias=.14); v.put(v.ell((s * 4.2, 74.4, 11.2), (1.3, 1.7, 1.2)), [0x150c0b]); v.clay(v.cap((s * 1.6, 78, 10.6), (s * 8.4, 81.5, 8), 1.7, 1.2), BARK[:3], bias=.1)          # 부릅뜬 눈
    v.clay(v.cap((0, 76, 9.6), (0, 67, 12.2), 1.7, 2.9), BARK, bias=.16); v.clay(v.ell((0, 59.5, 8.6), (7.2, 3.8, 3.)), [0x2a0f0d, 0x54201a], bias=0)          # 주먹코, 벌린 입
    for x in (-5.2, -2.6, 0, 2.6, 5.2): tooth(v, (x, 62.6, 10.4), (x, 59.8, 10.9), 1.25, [0x8d7a5c, 0xc0ab83, 0xe7d8b0], .9); x % 5.2 and tooth(v, (x, 56.4, 10.4), (x, 59., 10.8), 1.15, [0x8d7a5c, 0xc0ab83], .8)
    v.tint(m & (v.Y > 50) & (v.Y < 56) & (v.soft > .42), [0x6a1d18, 0x8a2c22]); v.tint(m & (np.abs(v.X) < 3.2) & (v.Z > 0) & (v.Y > 8) & (v.Y < 44) & (((v.Y + 200) % 9 < 1.4) | (np.abs(v.X) < .7) & ((v.Y + 200) % 9 < 6)), [0x1a0e0b])          # 벗겨진 단청, 새긴 글자 자국
    for i in range(7): t = i * 2.4; spike(v, (np.sin(t) * 2, -38 + i, np.cos(t) * 2), (np.sin(t) * 9, -43 - i % 3, np.cos(t) * 9), 1.8, BARK[:4], bias=.02)          # 뜯긴 뿌리
    for y in (-8, 9): q = (np.hypot(v.X, v.Z) < np.interp(v.Y, [-44, 30], [4.6, 6.2]) + .9) & (np.abs(v.Y - y) < 2.); v.clay(q, ROPE, bias=.06); v.nudge(q & (np.abs((v.X + v.Y + 60) % 3 - 1.5) < .5), -1)
    return v
WHO = ('dust', 'rat', 'king'); THIN = {'eyes', 'shut', 'brow', 'nap', 'dizzy', 'mouth', 'roar'}          # THIN: 몸에 붙는 얇은 조각
