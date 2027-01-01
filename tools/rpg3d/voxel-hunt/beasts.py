"""첫 사냥터 "마을 앞 들판"의 몬스터: 먼지 꼬마, 들쥐, 먼지 대왕. 지금 게임(rpg/)의 생김새를 복셀로 다시 빚었다.
크기는 지금 게임의 비율 그대로다(주인공 46 에 먼지 꼬마 20, 들쥐 22 → 72칸에 31칸, 34칸). 먼지 대왕은 왕관까지 112칸(2.8m)으로 조금 키웠다.
부위마다 관절이 원점이고 앞이 +z. 눈과 입은 몸과 원점이 같은 따로 된 조각이라, 깜박이거나 찡그릴 때 바꿔 끼운다(움직임은 hunt/beast.js)."""
import numpy as np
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

def dust():
    """먼지 꼬마 (원점: 땅). 몸통은 3~31칸 높이의 뭉게 덩이, 아래에 작은 발 둘"""
    P = {}; v = Vox((-20, 0, -20), (20, 37, 20), 7)
    L = [((0, 15.5, -1), (13.5, 11.5, 12.5))] + [((x, 8.6, z), 5.9) for x, _, z in around(9, 10.2, 0, .35)] + [((x, 15.6, z), 6.6) for x, _, z in around(7, 10.6, 0, .0, gap=.8)] + [((x, 22.4, z), 6.1) for x, _, z in around(5, 7.2, 0, .63)] + [((1, 27.2, -2), 4.6), ((0, 15.6, 4.6), (10.6, 8.6, 10.2))]
    m = fluff(v, L, DUST, bias=.06); v.nudge(m & (v.Y < 6.4), -1); v.nudge(m & (v.Y > 24), 1)
    for x in (9.5, -10.5): add(v, v, ['bbb', 'bbb'], x, 12, EYE, out=0)          # 볼
    v.finish(); P['body'] = v; eye = [' ### ', '#####', '#oo##', '#oo##', '#####', '###o#', '#####', ' ### ']
    e = patch(v, eye, 4.5, 17, EYE, flat=1); add(e, v, eye, -5.5, 17, EYE, flat=1); add(e, v, ['M   M', 'MMMMM', ' MtM '], -.5, 10.5, EYE, flat=1); P['eyes'] = e
    lid = ['#   #', '#####', ' ### ']; e = patch(v, lid, 4.5, 15.5, EYE, flat=1); add(e, v, lid, -5.5, 15.5, EYE, flat=1); add(e, v, [' MMM ', 'MMtMM', ' MMM '], -.5, 10.5, EYE, flat=1); P['shut'] = e          # 감은 눈
    lid = ['##     ', '#####  ', '  #####']; e = patch(v, lid, -5.5, 23.5, EYE, flat=1); add(e, v, lid, 4.5, 23.5, EYE, flat=1, flip=True); P['brow'] = e          # 성난 눈썹
    q = Vox((-6, -5, -7), (6, 4, 9), 5); q.clay(q.ell((0, -1., 1.2), (3.7, 3., 4.8), 2.4) & (q.Y > -3.2), PAW, bias=.12); both(P, 'foot', q)
    q = Vox((-7, -7, -7), (7, 7, 7), 9); fluff(q, [((0, 0, 0), 4.6), ((-2.4, 1.2, .6), 3.4), ((2.2, -.8, -1), 3.6), ((.4, 2.4, -1.4), 3.)], DUST, bias=.10); P['puff'] = q          # 뒤따르는 먼지 송이
    q = Vox((-12, -4, -3), (12, 20, 4), 4); leaf(q, .5, 0, 10.); P['leaf'] = q; return P
LOBE = ([0, .20, .42, .62, .80, 1.02, 1.22, 1.45, 1.70, 1.95, 2.2, 2.6, 3.14], [1., .72, .46, .74, .96, .62, .42, .62, .80, .50, .34, .40, .22])          # 단풍잎의 들쭉날쭉한 둘레(꼭대기에서 잰 각, 가운데에서의 거리)
def leaf(v, x, y, R=9.5):
    """단풍잎 한 장(앞을 보고 선 모습). 꼭지가 (x, y)"""
    a = np.arctan2(v.X - x, v.Y - y - R * .62); d = np.hypot(v.X - x, v.Y - y - R * .62) / R; m = (d < np.interp(np.abs(a), *LOBE) + .04) & (np.abs(v.Z - .5) < .6); v.clay(m, LEAF, bias=.10, deep=.3, blot=.5)
    vein = np.minimum.reduce([np.abs(np.abs(a) - k) for k in (0, .80, 1.70)]) * d < .05; v.nudge(m & vein & (d < .8), -1); v.put(v.cap((x, y - 2, .5), (x, y + R * .5, .5), .7), LEAF[:1]); return v

def rat():
    """들쥐 (몸통의 원점: 엉덩이 쪽 땅에서 9칸). 몸이 앞뒤로 길고, 머리는 몸 앞에 붙는다"""
    P = {}; v = Vox((-13, -10, -16), (13, 15, 20), 7); m = v.ell((0, 1.2, -3.2), (10.2, 9.8, 11.2), 2.2) | v.ell((0, .6, 7.6), (7.8, 7.8, 9.2), 2.2)
    v.clay(m, RAT, bias=.04, blot=.16, grain=.05); under = (v.Y < -2.6 - .012 * (v.X * v.X) + .10 * np.maximum(0, v.Z)) & m; v.clay(under, CREAM, bias=.18, only=True); tufts(v, m & ~under, .05); P['body'] = v
    v = Vox((-13, -10, -8), (13, 14, 22), 5); m = v.ell((0, 1., 2.6), (9.6, 8.6, 9.), 2.9) | v.cap((0, -2.4, 8), (0, -3.2, 14.6), 5.2, 2.6); v.clay(m, RAT, bias=.08, blot=.12, grain=.04)
    mask = (np.hypot((np.abs(v.X) - 4.8) / 4.6, (v.Y - .2) / 5.6) < 1) & (v.Z > 7) | (v.Y < -2.2 - .05 * (v.Z - 8)) & (v.Z > 0) | (v.Y < -1.) & (v.Z > 11); v.clay(mask & m, CREAM, bias=.20, only=True); tufts(v, m & ~mask, .05); v.clay(v.ell((0, -1.6, 16.4), (2., 1.5, 1.6)), PINK, bias=.10)
    for x in (7.5, -7.5): add(v, v, ['bbb', 'bbb'], x, -4., EYE, out=0)
    add(v, v, ['M   M', ' MMM '], -.5, -5., EYE, out=0); v.finish(); P['head'] = v; eye = [' ### ', '#####', '#oo##', '#oo##', '#####', '###o#', ' ### ']
    e = patch(v, eye, 5.5, 1.5, EYE, flat=1); add(e, v, eye, -5.5, 1.5, EYE, flat=1); P['eyes'] = e; lid = ['#   #', '#####', ' ### ']; e = patch(v, lid, 5.5, .5, EYE, flat=1); add(e, v, lid, -5.5, .5, EYE, flat=1); P['shut'] = e
    v = Vox((-11, -3, -5), (11, 19, 5), 6); d = np.hypot(v.X / 7.4, (v.Y - 6.8) / 7.6); m = (d < 1) & (np.abs(v.Z + 1.2 * (1 - d)) < 1.7); v.clay(m, RAT, bias=.06, blot=.06); v.clay(m & (d < .72) & (v.Z > -1.2), PINK, bias=.14, deep=.5, blot=.04, only=True); both(P, 'ear', v)          # 귀 (원점: 밑동)
    for n, r0, r1, L in (('tail1', 1.9, 1.7, 11), ('tail2', 1.7, 1.4, 11), ('tail3', 1.4, .8, 10)): v = Vox((-4, -4, -14), (4, 4, 4), 3); v.clay(v.cap((0, 0, 0), (0, 0, -L), r0, r1), PINK, bias=.02, blot=.04); v.nudge(np.abs((v.Z + 40) % 3 - 1.5) < .5, -1); P[n] = v
    v = Vox((-7, -11, -7), (7, 6, 11), 4); v.clay(v.ell((0, -.6, 0), (4.6, 5.4, 5.8)), RAT, bias=.06); v.clay(v.ell((0, -7.4, 2.4), (2.7, 1.9, 5.6), 2.4) & (v.Y > -9), PINK, bias=.10); v.clay(v.cap((0, -3.5, -1.4), (0, -7, -1.4), 2.6, 2.), RAT, bias=-.04); both(P, 'hind', v)          # 뒷다리 (원점: 땅에서 9칸)
    v = Vox((-5, -10, -5), (5, 5, 7), 4); v.clay(v.cap((0, 0, 0), (0, -6, .6), 2.9, 2.1), RAT, bias=.04); v.clay(v.ell((0, -7.4, 1.6), (2.3, 1.7, 3.1), 2.3) & (v.Y > -9), PINK, bias=.10); both(P, 'fore', v)
    v = Vox((-18, -14, -5), (22, 6, 5), 8); v.put(v.line([(-15, -3.4, 0), (-6, .2, 0), (3, .6, 0), (9, -.6, 0), (14, -3.4, 0), (17.4, -8, 0)], .62, .5), STRAW[1:3])
    for i, t in enumerate(np.linspace(0, 1, 15)):                                          # 낟알: 줄기 양옆에 어긋나게 매달린다
        x = np.interp(t, [0, .45, .8, 1], [5.5, 12, 16, 17.6]); y = np.interp(x, [3, 9, 14, 17.4], [.6, -.6, -3.4, -8]) - .8 - (i % 3) * 1.1; z = (i % 3 - 1) * 1.3; v.clay(v.ell((x, y, z), (.95, 1.5, .9)), GRAIN, bias=.10 * (i % 2))
    for a, b in (((-10, -1.6, 0), (-15, 1.8, 2)), ((-4, .2, 0), (-9, 4, -2))): v.put(v.cap(a, b, .6), STRAW[2:])
    P['grain'] = v; return P          # 입에 문 벼 이삭
def tufts(v, m, share):
    """털의 결: 겉칸 몇을 골라 앞뒤로 짧은 줄을 만든다"""
    s = v.shell(v.on) & m; k = hsh(np.floor(v.X / 2), np.floor(v.Y / 2 + v.Z * .25), np.floor(v.Z / 4), 3); v.nudge(s & (k < share), -1); v.nudge(s & (k > 1 - share), 1)

def king():
    """먼지 대왕 (원점: 땅). 몸통의 가운데는 48칸 높이"""
    P = {}; v = Vox((-56, 2, -54), (56, 102, 58), 11); r = np.random.default_rng(8); L = [((0, 48, -1), (40, 37.5, 38)), ((0, 46, 15), (29, 25, 28))]; n = 54
    for i in range(n):
        y = 1 - 2 * (i + .5) / n; k = np.sqrt(1 - y * y); a = i * 2.39996 + .5; x, z = np.sin(a) * k, np.cos(a) * k
        if z > .52 and -.55 < y < .48: continue                                          # 얼굴 자리는 비운다
        R = (12.5 + r.random() * 4.5) * (.90 if y > .7 else 1.); L.append(((x * 35, 48 + y * 32.5, z * 33 - 1), R))
    for x, y, z, R in ((-25, 62, 26, 11), (26, 61, 25, 11.5), (-27, 30, 24, 12), (27, 31, 24, 11.5), (0, 23, 30, 12.5), (-13, 24, 29, 10.5), (14, 24, 29, 10.5), (0, 72, 25, 11), (-13, 69, 27, 9.5), (13, 69, 27, 9.5)): L.append(((x, y, z), R))
    m = fluff(v, L, DUST, bias=.03, seam=.06, deep=1.15); v.nudge(m & (v.Y < 24), -1); v.nudge(m & (v.Y > 74), 1); v.nudge(m & (v.soft > .80), 1); junk(v)
    for s in (1, -1): add(v, v, [' bbbbb ', 'bbbbbbb', ' bbbbb '], s * 24, 41, {'b': (0xc98f92, 1 / 15)}, out=0)
    for s in (1, -1): w = v.line([(s * 3, 39.5, 43.5), (s * 11, 37.5, 44.5), (s * 19, 41, 42), (s * 24, 47, 38)], 4.6, 1.5); v.clay(w, SILK, bias=.10, deep=.9); v.nudge(w & (np.abs((v.Y - np.abs(v.X) * .35 + 60) % 3.4 - 1.7) < .5), -1)          # 콧수염
    v.clay(v.ell((0, 43, 44), (4.2, 3.4, 4.5)), SILK, bias=.16); v.finish(); P['body'] = v
    K = {'#': (DARK, 1 / 15), 'o': (LIGHT, .3), 'a': (0xb4581e, .35), 'A': (0xf29a30, .6), 'y': (0xffd070, .75), 'B': (0x342736, 0), 'C': (0x46364a, 0), 'm': (0x4a141c, 1 / 15), 'r': (0x7a2430, 1 / 15), 't': (0xdd7a72, 1 / 15), 'f': (0xfff3dc, .15)}
    eye = ['##        ', '#####     ', '########  ', '##########', 'ooo#######', 'ooo#######', 'ooo##aaa##', '####aAAA##', '####AAyy##', ' ###AyyA# ', ' ####AAo# ', '  ######  ']
    brow = ['BBB               ', 'CBBBBBB           ', 'CCBBBBBBBB        ', ' CCCBBBBBBBBBB    ', '   CCCCBBBBBBBBBB ', '       CCCCCBBBBBB', '            CCCBBB']
    e = patch(v, eye, 15, 56, K, flat=3, flip=True); add(e, v, eye, -15, 56, K, flat=3)
    add(e, v, brow, -17, 66.5, K, flat=3, out=3); add(e, v, brow, 17, 66.5, K, flat=3, out=3, flip=True); P['eyes'] = e
    def swirl(q, cx):
        t = np.arange(-6, 7); rows = []
        for y in t[::-1]: rows.append(''.join('#' if (d := np.hypot(x, y)) < 6.4 and ((np.arctan2(y, x) / 6.2832 + d / 3.9) % 1) < .44 else ('o' if d < 6.4 else ' ') for x in t))
        add(q, v, rows, cx, 56.5, {'#': (DARK, 1 / 15), 'o': (0xd9ccd2, 1 / 15)}, flat=3)
    e = patch(v, ['#'], -15, 56, K); e.on[:] = False; swirl(e, 15.5); swirl(e, -15.5); flat = ['  BBBBBBBBB  ', 'BBBBBBBBBBBBB', 'CCC       CCC']; add(e, v, flat, -16, 67, K, flat=3, out=3); add(e, v, flat, 16, 67, K, flat=3, out=3); P['dizzy'] = e          # 어질어질한 눈
    lid = ['#          #', '##        ##', ' ##########  '[:12], '   ######   ']; e = patch(v, lid, 15, 54, K, flat=3); add(e, v, lid, -15, 54, K, flat=3); flat = ['   BBBBBBB   ', ' BBBBBBBBBBB ', 'CCC       CCC']; add(e, v, flat, -16, 64, K, flat=3, out=3); add(e, v, flat, 16, 64, K, flat=3, out=3); P['nap'] = e
    e = patch(v, ['fmmmmmmmmmf', 'ffmmmmmmmff', 'fmrrrrrrrmf', ' mrtttttrm ', '  rtttttr  ', '   rrrrr   '], 0, 31, K, flat=2); P['mouth'] = e
    e = patch(v, ['  mmmmmmmmmmmm  ', 'ffmmmmmmmmmmmmff', 'fffmmmmmmmmmmfff', 'fffmrrrrrrrrmfff', ' ffmrrrrrrrrmff ', ' fmrrrttttrrrmf ', ' mmrttttttttrmm ', ' mmrttttttttrmm ', '  mrttttttttrm  ', '  ffrttttttrff  ', '   ffrrrrrrff   ', '    mmmmmmmm    '], 0, 28, K, flat=3); P['roar'] = e
    v = Vox((-17, -42, -17), (17, 14, 17), 6); fluff(v, [((0, -1, 0), 11), ((1.5, -10, 0), 10.5), ((0, -19, .6), 10), ((-1, -28.5, 1), 11.5), ((5.5, -32, 6), 6.2), ((0, -35, 7), 6.2), ((-5.5, -32, 7), 6.), ((8, -25, -2), 7.5)], DUST, bias=.10, seam=.07); both(P, 'arm', v)          # 팔 (원점: 어깨)
    v = Vox((-15, -11, -15), (15, 9, 24), 6); m = v.ell((0, -3, 4.2), (11.5, 8.4, 15.5), 2.5) & (v.Y > -9.6); v.clay(m, PAW, bias=.06); v.nudge(m & (v.Z > 12) & (np.abs(np.abs(v.X) - 3.8) < .7), -2); v.nudge(m & (v.Y > 2), 1); both(P, 'foot', v)
    P['crown'] = crown(); P['broom'] = broom(); return P
def junk(v):
    """몸에 박힌 것들: 짚신 한 짝, 이 빠진 사발, 단풍잎, 나뭇가지, 엽전"""
    def frame(a, e, r, c=(0, 48, -1)):
        d = np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)]); t = np.array([np.cos(a), 0, -np.sin(a)]); u = np.cross(d, t); p = np.array(c) + d * r; q = [v.X - p[0], v.Y - p[1], v.Z - p[2]]; f = lambda k: q[0] * k[0] + q[1] * k[1] + q[2] * k[2]; return f(t), f(u), f(d)          # 옆, 위, 밖
    a, b, n = frame(-1.02, .10, 46); c, s = np.cos(.5), np.sin(.5); a, b = a * c - b * s, a * s + b * c; sole = (np.abs(a / (5.2 - .05 * b)) ** 2.5 + np.abs(b / 11.5) ** 2.5 < 1) & (np.abs(n) < 1.6); v.clay(sole, STRAW, bias=.05); v.nudge(sole & ((np.floor(a / 2) + np.floor(b / 2)) % 2 == 0), -1); rim = (np.abs(a / (5.6 - .05 * b)) ** 2.5 + np.abs(b / 12) ** 2.5 < 1) & ~(np.abs(a / (3.4 - .05 * b)) ** 2.5 + np.abs(b / 9.6) ** 2.5 < 1) & (n > 0) & (n < 4.6 - .12 * b); v.clay(rim, STRAW, bias=.16)
    a, b, n = frame(.86, .62, 47); d = np.hypot(a, n - 1.5); bowl = (np.hypot(a, b) < 8.5 * np.sqrt(np.clip((n + 5) / 9, 0, 1))) & (n > -5) & (n < 4) & ~((np.hypot(a, b) < 6.9 * np.sqrt(np.clip((n + 3.4) / 8, 0, 1))) & (n > -3.4)) & ~((a > 2) & (b > 2) & (n > 0)); v.clay(bowl, [0x8d98a6, 0xb6bfc6, 0xd9dcda, 0xf4f0e6], bias=.14); v.put(bowl & (np.abs(n - 1.6) < .7), [0x3d5fa0, 0x5077b8])
    for p, e, r, w in ((-.55, .78, 45.5, .4), (1.5, .28, 45.5, -.7), (2.5, .5, 45, 1.1), (-2.2, .15, 45.5, .2), (-1.75, .75, 44.5, 2.)):
        a, b, n = frame(p, e, r); a, b = a * np.cos(w) - b * np.sin(w), a * np.sin(w) + b * np.cos(w); t = np.arctan2(a, b); d = np.hypot(a, b) / 1.25; edge = np.interp(np.abs(t), [0, .32, .62, 1.0, 1.35, 1.75, 2.1, 2.6, 3.14], [7.4, 3.6, 6.6, 3.2, 6.2, 2.9, 4.4, 2.2, 1.6]); m = (d < edge) & (np.abs(n - 1.5) < 1.); v.clay(m, LEAF, bias=.10, deep=.6, blot=.3); v.nudge(m & (np.abs(a) < .6), -1)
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
def broom():
    """싸리비 (원점: 쥔 자리). 먼지 대왕은 아무도 저를 쓸지 못하게 빗자루를 빼앗아 들었다"""
    v = Vox((-20, -44, -14), (20, 92, 14), 5); v.clay(v.rod(-42, 44, 2.5, 2.2), WOOD, bias=.14); v.nudge(v.rod(-42, 44, 2.6, 2.3) & (np.abs((v.Y + 60 + v.X) % 17 - 8) < .8), -1)
    t = np.clip((v.Y - 34) / 50, 0, 1); rx, rz = 4.2 + 12.5 * t ** .9, 3.8 + 5.5 * t ** .9; a = np.arctan2(v.Z / rz, v.X / rx); d = np.hypot(v.X / rx, v.Z / rz); top = 80 + 9 * hsh(np.round(a * 5), np.round(v.X / 2.5), np.round(v.Z / 2.5), 2) - 9 * (d * .9) ** 2; m = (d < 1) & (v.Y > 32) & (v.Y < top); k = hsh(np.round((v.X / rx) * 9), np.round((v.Z / rz) * 6), 1, 4); m &= ~((v.Y > 66) & (k < .25 + .5 * np.clip((v.Y - 66) / 18, 0, 1)) & (d > .3))
    v.clay(m, TWIG, bias=.02, blot=.05); v.nudge(m & (k < .3), -1); v.nudge(m & (k > .75), 1)
    for y in (37, 46): q = (np.hypot(v.X / (rx + 1.1), v.Z / (rz + 1.1)) < 1) & (np.abs(v.Y - y) < 2.1); v.clay(q, ROPE, bias=.16); v.nudge(q & (np.abs((v.X + v.Y + 60) % 3 - 1.5) < .5), -1)
    return v
WHO = ('dust', 'rat', 'king'); THIN = {'eyes', 'shut', 'brow', 'nap', 'dizzy', 'mouth', 'roar'}          # THIN: 몸에 붙는 얇은 조각
