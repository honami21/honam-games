"""마을 사람 열한 명. 주인공과 같은 칸(2.5cm)과 같은 얼굴 규칙(두 칸 폭의 검은 눈, 뾰족한 귀)으로 빚는다.
사람마다 조각은 아랫몸(base, 땅이 원점), 가슴(chest, 허리가 원점), 머리(head, 턱 밑), 팔(arm 어깨, fore 팔꿈치), 손에 든 것(쥐는 자리가 원점), 깜박일 때 덮는 눈꺼풀(lids)과 말할 때 여닫는 입(say).
뼈마디의 자리는 RIG 에 적어 놀이 쪽(rpg3d/voxel/hunt/folk.js)이 쓰고, 몸짓은 모두 그쪽에 있다."""
import numpy as np
from vox import Vox, nd, hsh
from people import mirror, folds, out, SKIN, HAIR, HEMP, ROPE, STEEL, U
CREAM = [0xb99a84, 0xd3b697, 0xe8d1ae, 0xf5e4c4, 0xfdf1da]; WHITE = [0x9d93a0, 0xc1b6b8, 0xdfd6cd, 0xf2ebe0, 0xfdfaf2]; PINK = [0x94495a, 0xbb6272, 0xdc828c, 0xee9fa2, 0xf8bcb8]; SAGE = [0x4d5a3e, 0x67774e, 0x839361, 0x9fad79, 0xbbc695]
NAVY = [0x1e2038, 0x2a2e50, 0x383f6a, 0x495283, 0x5e699c]; RED = [0x74202a, 0x9c2c2f, 0xc43f33, 0xde5a40, 0xf07c55]; LEATHER = [0x3b2220, 0x542f28, 0x704233, 0x8a5640, 0xa46d4f]; INDIGO = [0x1f2f4e, 0x2b426a, 0x3a5a89, 0x5077a6, 0x7097bf]; YELLOW = [0xa56a1e, 0xcb8d2f, 0xe7ae47, 0xf6ca69, 0xfde092]
JADE = [0x36655c, 0x4c8273, 0x69a08c, 0x8cbda6, 0xb2d7c1]; PLUM = [0x43223c, 0x5e3050, 0x7b4166, 0x97567c, 0xb27193]; MOSS = [0x3a4a34, 0x506344, 0x697d55, 0x85986a, 0xa3b385]; BROWN = [0x452a24, 0x61402f, 0x7e573d, 0x99704e, 0xb38a64]; SOOT = [0x15121c, 0x1f1b27, 0x2a2634, 0x373243]; STRAW = [0x94601f, 0xba822f, 0xd9a244, 0xeebf60, 0xfad988]
TAN = [0xa3502c, 0xc66d3e, 0xdc8850, 0xeb9f66, 0xf5b47e]; OLD = [0xb86a49, 0xd98b64, 0xeba37c, 0xf5b892, 0xfdcca9]; WOODY = [0x4a2a22, 0x68402e, 0x87583b, 0xa4724b, 0xbd8d61]; BRASS = [0x8a5a1c, 0xbd8428, 0xe3ab3c, 0xf7cf66]; IRON = [0x25222f, 0x363342, 0x4b4859, 0x666375, 0x8c8a9b]; PORC = [0x8a9db4, 0xb0c2d0, 0xd2dfe5, 0xecf2f0]; CLAY = [0x2e1d1c, 0x462c26, 0x623f32, 0x805641]
RIG = {}
EYE, WHT = 0x120d13, 0xfff2e2

# ---- 머리
def skull(v, skin): f = v.ell((0, 6.4, .2), (5.6, 6.9, 7.), 3.6) & (np.abs(v.X) < 3.2 + np.maximum(0, v.Y) * 1.05); v.clay(f, skin, bias=.22, deep=.38, blot=.03, grain=0, lift=True); return f
def ears(v, skin, tip=1.):
    for s in (1, -1): v.clay(v.line([(s * 5.2, 4.8, 1.2), (s * 7.4, 5.4, 1.2), (s * (7.4 + 2.6 * tip), 5.4 + 2. * tip, .6)], 1.9, .55) & (np.abs(v.Z - 1.) < 1.3), skin, bias=.14); v.nudge(v.line([(s * 6.6, 4.9, 2.2), (s * 8.4, 6.0, 2.0)], .9, .6), -2)
def features(v, eyes='open', brow=None, mouth='line', blush=False, lip=0x9c4a32, nose=0xf0945c, thick=1, look=0):
    """눈썹, 눈, 코, 입. eyes: open 또렷한 눈, smile 웃어서 감은 눈, girl 속눈썹"""
    D = []; k = 1 / 15
    if eyes == 'smile': D += [(x, y, 0x2a171b) for x, y in ((-5, 4), (-4, 5), (-3, 5), (-2, 4), (1, 4), (2, 5), (3, 5), (4, 4))]
    else:
        D += [(x + look, y, 0x1f1a2c if y == 3 else EYE) for x in (-4, -3, 2, 3) for y in (3, 4, 5, 6)] + [(x, y, WHT) for x in (-5 + look * 2, 4 + look * 2) for y in (4, 5, 6)]
        if eyes == 'girl': D += [(-5, 7, 0x2a171b), (4, 7, 0x2a171b), (-4, 7, 0x2a171b), (3, 7, 0x2a171b)]
    if brow is not None: D += [(x, 8 + (j if abs(x + .5) > 3 else 0) + 0, brow) for x in (-5, -4, -3, 2, 3, 4) for j in range(thick)]
    D += [(0, 4, nose), (-1, 3, 0xd9804e), (0, 3, 0xd9804e)] if nose else []
    D += dict(line=[(-1, 1, lip), (0, 1, lip)], smile=[(-2, 2, lip), (-1, 1, lip), (0, 1, lip), (1, 2, lip)], open=[(-2, 1, 0xb8583c), (1, 1, 0xb8583c), (-1, 1, 0x8c2f2c), (0, 1, 0x8c2f2c), (-1, 0, 0xd9655a), (0, 0, 0xd9655a)], none=[])[mouth]
    if blush: D += [(x, 2, 0xf59277) for x in (-5, -4, 3, 4)]
    for x, y, c in D: v.front(x + .5, y + .5, c, glow=k)
def headv(seed, top=30, back=-17, wide=17, low=-13, fore=17): return Vox((-wide, low, back), (wide, top, fore), seed)
def cap_hair(v, cols=HAIR, line=8.4, back=0., vol=0., bias=0.):
    """머리통에 붙은 머리칼. line: 이마의 머리선 높이, back: 뒷머리가 내려오는 높이"""
    m = (v.ell((0, 8.9 + vol * .3, -.7), (6.9 + vol, 6.4 + vol * .7, 7.9 + vol), 2.6) | v.ell((0, 5.2, -3.4), (6.6 + vol * .6, 5.6, 5.2 + vol * .6), 2.6)) & (v.Y > back); m &= ~((v.Z > .6) & (v.Y < line - .06 * v.X ** 2) & (np.abs(v.X) < 6.2 + (v.Y < 5) * .5)); m &= ~((v.Z > -1.) & (v.Y < 4.6)); v.clay(m, cols, bias=bias); return m
def scarf(v, cols=CREAM, side=1, tail=True):
    """머릿수건: 이마에 두르고 옆머리 뒤에서 묶는다"""
    m = v.ell((0, 10.2, -.6), (7.9, 6., 8.7), 2.5) & (v.Y > 8.3 + .045 * v.X ** 2 * (v.Z > 0) - .34 * np.maximum(0, -v.Z)); v.clay(m, cols, bias=.06, blot=.06); w = v.Y + .35 * v.X * side + .10 * v.Z; v.nudge(m & (np.abs((w + 40) % 3.1 - 1.5) < .5) & (v.Y < 14.6) & (np.hypot(v.X, v.Z) > 6.6), -1); band = m & (v.Y < 10.4 + .045 * v.X ** 2 * (v.Z > 0) - .34 * np.maximum(0, -v.Z)); v.nudge(band, 1)
    if tail:
        a = (side * 7.2, 7.6, -4.6); v.clay(v.ell(a, (2., 1.9, 2.)), cols, bias=.02); v.clay(v.line([a, (side * 10.2, 8.4, -6.2), (side * 12.6, 6.6, -7.2)], 1.9, 1.5) | v.line([a, (side * 9.4, 4.8, -6.4), (side * 10.8, 1.6, -7.4)], 1.9, 1.4), cols, bias=.12); v.nudge(v.ell(a, (2.2, 2.1, 2.2)) & (np.abs(v.Y - a[1]) < .6), -1)
def beard(v, cols, long=8., wide=5.4, tash=True):
    m = (v.ell((0, 1.8, 3.6), (wide + .6, 3.6, 4.6), 2.6) & (v.Y < 3.6 - .02 * v.X ** 2) & (v.Z > -.5)) | v.cap((0, .4, 5.0), (0, -long, 6.4), wide * .86, 1.1, .74) & (v.Y < 2); m &= ~((np.abs(v.X) < 2.6) & (v.Y > 1.2) & (v.Z > 5.5)); v.clay(m, cols, bias=.02, blot=.04); v.nudge(m & (np.abs((v.X * 1.0 + np.sin(v.Y * .5) * .8 + 40) % 3. - 1.5) < .45), -1)
    for s in (1, -1): v.clay(v.line([(s * 5.6, 6.4, 1.6), (s * 5.7, 3.4, 2.6)], 1.3, 1.6), cols, bias=-.04)
    if tash:
        for s in (1, -1): v.clay(v.line([(s * .5, 2.7, 7.2), (s * 2.6, 2.4, 6.9), (s * 5.2, .8, 5.6)], 1.15, .65), cols, bias=.14)

# ---- 몸
def torso(v, W, N, SX, cols, deep=5.2, hem=-3., wide=0.):
    """저고리 몸판. W 허리, N 턱, SX 어깨"""
    H = N - W; m = v.lathe([(hem, SX - .6 + wide, deep + 1.5), (1, SX - 1.3 + wide * .7, deep + .8), (H * .45, SX - 1.0, deep + .6), (H * .68, SX - .5, deep + .2), (H * .80, SX - 1.8, deep - .4), (H * .92, SX * .52, deep - 1.6)], p=2.5); v.clay(m, cols, blot=.08); folds(v, m, .5, 7.5, sharp=.84); return m
def neck(v, H, skin): v.clay(v.rod(H * .7, H + 3, 2.9, 2.8, c=(0, .2)), skin, bias=-.18)
def collar(v, m, H, band, trim=WHITE, tie=None, low=.40):
    """동정과 깃: 오른쪽 자락 위로 왼쪽 자락이 여며진다. tie 는 고름의 색"""
    skin = out(m) & (v.Z > .2); T = H * .97; L = lambda x0, y0, x1, y1, w: np.abs(((v.X - x0) * (y1 - y0) - (v.Y - y0) * (x1 - x0)) / np.hypot(x1 - x0, y1 - y0)) < w
    a = skin & L(-4.6, T, 1.2, H * low, 1.7) & (v.Y > H * low + 1.) & (v.X < 1.6); b = skin & L(4.6, T, -4.4, H * low - 2.6, 1.75) & (v.Y > H * low - 3.); v.clay(a | b, band, bias=.04, blot=.04); v.clay(skin & L(3.7, T, -4., H * low, .75) & (v.Y > H * low + 3.4) | skin & L(-3.7, T, .4, H * low + 3.4, .7) & (v.Y > H * low + 5) & (v.X < -.6), trim, bias=.2)
    if tie: k = (-3.6, H * low - .4); f = float(v.Z[skin & (np.abs(v.X - k[0]) < 1.5) & (np.abs(v.Y - k[1]) < 1.5)].max()); v.clay(v.ell((k[0], k[1], f + .3), (1.7, 1.3, 1.2)) | v.line([(k[0], k[1], f + .4), (k[0] + .7, k[1] - 5, f + 1.), (k[0] + .2, k[1] - 9.5, f + .8)], 1., 1.1) | v.line([(k[0], k[1], f + .4), (k[0] - 1.9, k[1] - 4, f + .6), (k[0] - 2.2, k[1] - 7, f + .4)], .95, 1.05), tie, bias=.06)
def sash(v, y, r, d, cols, knot=-1, tall=2.2):
    m = v.lathe([(y - tall, r, d), (y + tall, r - .1, d - .1)], p=2.5); v.clay(m, cols, bias=.02, blot=.05); v.nudge(m & (np.abs(v.Y - y - .25 * np.sin(v.X * .6)) < .5), -1)
    if knot: x = knot * 2.6; v.clay(v.ell((x, y, d + .4), (2.1, 1.9, 1.5)) | v.line([(x, y, d + .6), (x + knot * 1.4, y - 4.5, d + 1.4), (x + knot * 1., y - 8.4, d + 1.2)], 1.2, 1.5) | v.line([(x, y, d + .6), (x - knot * 1.4, y - 3.6, d + 1.2), (x - knot * 1.8, y - 6.4, d + 1.)], 1.1, 1.3), cols, bias=.08)
def skirt(v, y0, y1, r0, r1, cols, waves=11, amp=.7, squash=.88):
    """치마: 아래로 갈수록 벌어지고 세로 주름이 진다"""
    t = np.clip((y1 - v.Y) / (y1 - y0), 0, 1); a = np.arctan2(v.X, v.Z); w = np.sin(a * waves + np.sin(t * 2) * .6); r = r0 + (r1 - r0) * t ** .75 + w * amp * t; q = np.hypot(v.X, v.Z / squash); m = (q < r) & (v.Y > y0) & (v.Y < y1); v.clay(m, cols, blot=.05); v.nudge(m & (w < -.72), -1); v.nudge(m & (w > .86), 1); return m
def trousers(v, W, cols, wide=5.6, gap=5.0, ankle=7., tie=WHITE):
    """바지: 통이 넓고 발목을 대님으로 묶는다"""
    for s in (1, -1):
        m = v.lathe([(ankle, 3.2, 3.4), (ankle + 3, wide * .92, wide * .95), (W * .55, wide, wide * 1.04), (W * .80, wide * 1.0, wide * 1.04), (W - 1.5, wide * .74, wide * .96), (W + 1, wide * .60, wide * .9)], c=(s * gap, 0), p=2.3); v.clay(m, cols, blot=.05); folds(v, m, .45, 7, sharp=.86); v.clay(v.lathe([(ankle - 1.2, 3.5, 3.7), (ankle + .8, 3.6, 3.8)], c=(s * gap, 0)), tie, bias=.1)
    m = v.lathe([(W * .66, gap + wide * .5, wide * 1.), (W * .86, gap + wide * .66, wide * 1.04), (W + 2, gap + wide * .5, wide * .98)], p=2.6); v.clay(m, cols, blot=.05)
def feet(v, gap, sock, shoe, big=1., z=0., boot=0., up=8.):
    for s in (1, -1):
        c = (s * gap + s * .3); v.clay(v.rod(1.5, up + boot, 2.9 * big, 3. * big, c=(c, z), p=2.4), shoe if boot else sock, bias=.08); m = (v.ell((c, 1.9, z + 1.7), (3.5 * big, 2.9, 5.5 * big), 2.6)) & (v.Y > 0); v.clay(m, shoe, bias=.08, blot=.05); v.nudge(m & (v.Y < 1), -1)
        if not boot: v.clay(v.ell((c, 3.6, z - .2), (2.7 * big, 2.2, 3.4 * big), 2.4), sock, bias=.1)
def sleeve(La, cols, r=3.2, puff=0.):
    v = Vox((-8, -int(La) - 6, -8), (8, 7, 8), 4); v.clay(v.cap((0, 0, 0), (0, -La, 0), r, r - .35 + puff) | v.ell((0, -.3, 0), (r + .2, r + .4, r + .4)), cols, blot=.06); folds(v, v.on.copy(), .5, 5.4, sharp=.84); return v
def forearm(Lf, cols, skin, cuff=None, r=3.3, flare=.8, bare=False):
    """팔뚝과 손. cuff 는 끝동의 색. bare 면 걷어붙인 팔"""
    v = Vox((-9, -int(Lf) - 9, -9), (9, 7, 9), 6)
    if bare: v.clay(v.cap((0, .5, 0), (0, -Lf, 0), r - .3, r - .9), skin, bias=.04, blot=.03); k = v.lathe([(-2., r + .5, r + .6), (-.2, r + .9, r + 1.)]) | v.ell((0, -.1, 0), (r + .45, r + .5, r + .5)); v.clay(k, cols, bias=.06, blot=.05); v.nudge(k & (np.abs(v.Y + 1.) < .5), -1)
    else:
        m = v.lathe([(-Lf + .4, r + flare, r + flare + .2), (-Lf * .4, r + .35, r + .45), (0, r + .3, r + .4)]) | v.ell((0, 0, 0), (r + .35, r + .4, r + .45)); v.clay(m, cols, blot=.06); folds(v, m, .5, 5., sharp=.84)
        if cuff is not None: v.clay(m & (v.Y < -Lf + 2.6), cuff, only=True, bias=.08)
    h = v.ell((0, -Lf - 1.9, .1), (2.35, 2.9, 2.8), 2.6); v.clay(h, skin, bias=.08, deep=.8, blot=.03); v.nudge(h & (v.Y < -Lf - 2.6) & (np.abs((v.Z + 20.2) % 1.9 - .95) < .4), -1); return v
def thumb(v, Lf, s, skin): v.clay(v.ell((s * -1.6, -Lf - 1.4, 2.0), (1.2, 1.8, 1.4)), skin, bias=.14); return v
def arms(P, La, Lf, cols, skin, cuff=None, bare=False, r=3.2, flare=.8, puff=0.):
    a = sleeve(La, cols, r, puff); P['armL'], P['armR'] = a, mirror(a); f = thumb(forearm(Lf, cols, skin, cuff, r + .1, flare, bare), Lf, 1, skin); P['foreL'], P['foreR'] = f, mirror(f)
def rig(who, W, N, SX, SH, La, Lf, tall, lean=0., z=0.):
    """W 허리, N 턱, SX 어깨너비의 반, SH 어깨 높이, La 위팔, Lf 아래팔, tall 머리끝(이름표 자리), lean 몸의 숙임(도), z 머리를 앞으로 낸 거리"""
    RIG[who] = [W, N, SX, SH, La, Lf, tall, lean, .2 + z]
def over(h, dots):
    """얼굴 위에 덧씌우는 얇은 조각: dots 는 (x, y, 색). 놀이에서 0.2칸 앞에 띄워 눈꺼풀과 입으로 쓴다"""
    h.finish(); q = Vox(h.lo, h.lo + np.array(h.n), 3)
    for x, y, c in dots: i, j = x - h.lo[0], y - h.lo[1]; k = np.nonzero(h.on[i, j])[0].max(); q.on[i, j, k] = True; q.c[i, j, k] = [(c >> 16) & 255, (c >> 8) & 255, c & 255]; q.g[i, j, k] = 1 / 15
    return q
def alive(P, skin, eyes=True, mouth=None, lip=0x9c4a32):
    """눈꺼풀과 입. mouth: 말할 때 덮을 입(open 벌림, shut 다묾)"""
    h = P['head']; S = skin[3]; h.finish()
    if eyes: P['lids'] = over(h, [(x, y, 0x2a171b if y == 3 else S) for x in (-5, -4, -3, 2, 3, 4) for y in (3, 4, 5, 6)])
    if mouth == 'open': P['say'] = over(h, [(-1, 1, 0x7c2a28), (0, 1, 0x7c2a28), (-1, 0, 0xc75044), (0, 0, 0xc75044)])
    if mouth == 'shut': P['say'] = over(h, [(x, y, lip if y == 1 and x in (-1, 0) else S) for x in (-2, -1, 0, 1) for y in (0, 1, 2)])
def base(W, seed=5, wide=20): return Vox((-wide, 0, -wide), (wide, int(W) + 5, wide), seed)
def chestv(W, N, SX, seed=7): return Vox((-int(SX) - 7, -6, -15), (int(SX) + 7, int(N - W) + 5, 15), seed)

# ---- 한 사람씩
def granny():
    """꽃분 할머니: 흰 곱슬머리에 비녀, 분홍 저고리, 쑥색 앞치마, 물약 바구니"""
    P = {}; W, N, SX, SH, La, Lf = 30, 45.5, 8.2, 41, 8.2, 7.2
    v = base(W); m = skirt(v, 2.4, 32, 7.8, 12.4, NAVY, 10); feet(v, 4., WHITE, SOOT, .92, 6.4, up=3.6); a = out(m) & (v.Z > 1) & (np.abs(v.X) < 7.4 + (32 - v.Y) * .10) & (v.Y > 8) & (v.Y < 32); a |= out(a | m) & a; v.clay(a, SAGE, bias=.04); rim = (np.abs(v.X) > 5.9 + (32 - v.Y) * .10) | (v.Y < 9.6); v.nudge(a & rim, 1); p = a & (np.abs(v.X) < 5) & (v.Y > 14) & (v.Y < 23); v.nudge(p, 1); v.nudge(p & ((np.abs(v.X) > 4.2) | (v.Y < 15) | (v.Y > 22)), -2); P['base'] = v
    v = chestv(W, N, SX); m = torso(v, W, N, SX, PINK, 5.4); H = N - W; neck(v, H, OLD); collar(v, m, H, WHITE, CREAM); b = out(m) & (v.Z > 1) & (np.abs(v.X) < 4.6) & (v.Y < H * .52); v.clay(b, SAGE, bias=.06); v.nudge(b & ((np.abs(v.X) > 3.6) | (v.Y > H * .52 - 1.2)), 1)
    for s in (1, -1): v.clay(out(m) & (np.abs(v.X - s * (4.2 + (v.Y - H * .5) * .16)) < 1.1) & (v.Y > H * .48) & (v.Y < H * .9), SAGE, bias=.02)
    sash(v, .6, SX + .9, 7.6, RED, 1); P['chest'] = v
    v = headv(3); skull(v, OLD); cap_hair(v, WHITE, 9.2, 1.5, .8, -.02); ears(v, OLD, .8); r = np.random.default_rng(5)
    for s in (1, -1):
        for y, z, k in ((8.6, 1.2, 2.1), (6.2, -1.6, 2.2), (4., -3.4, 2.1), (9.6, 3.4, 1.7)): v.clay(v.ell((s * 6.9, y, z), (1.7, k, k)), WHITE, bias=-.02 + r.random() * .06)
    scarf(v, CREAM, 1); k = (0, 5.4, -10.2); v.clay(v.ell(k, (4.6, 4., 3.8)), WHITE, bias=.02); v.nudge(v.ell(k, (4.8, 4.2, 4.)) & (np.abs((np.hypot(v.X, v.Y - k[1]) + 40) % 2.2 - 1.1) < .4), -1); v.clay(v.cap((-7.4, 6.4, -10.4), (7.4, 5.2, -10.4), .85), BRASS, gloss=.4); v.clay(v.ell((-7.8, 6.5, -10.4), (1.5, 1.5, 1.5)), RED, bias=.1, gloss=.3)
    features(v, 'smile', 0xcfc6c0, 'smile', True); P['head'] = v; alive(P, OLD, False, 'open'); arms(P, La, Lf, PINK, OLD, WHITE)
    b = Vox((-9, -17, -9), (9, 3, 9), 8); w = b.lathe([(-15.6, 5.6, 5.6), (-9.6, 7.6, 7.6), (-7.6, 7.8, 7.8)]); b.clay(w, STRAW, bias=-.10); b.nudge(w & ((np.floor(np.arctan2(b.X, b.Z) * 6) + np.floor(b.Y / 1.6 + 40)) % 2 == 0), -1); b.cut(b.lathe([(-14., 4.6, 4.6), (-7.1, 6.6, 6.6)])); b.clay(b.lathe([(-8.6, 8.2, 8.2), (-7.2, 8.2, 8.2)]) & ~b.lathe([(-9.6, 6.6, 6.6), (-6.6, 6.6, 6.6)]), STRAW, bias=.12)
    b.clay((np.abs(np.hypot(b.X, b.Y + 7.6) - 7.6) < .8) & (np.abs(b.Z) < 1.) & (b.Y > -7.6), STRAW, bias=.05); b.put(b.rod(-14.2, -12, 5., 5.4), [0x8a5a34, 0xa06c40])
    for x, z, c in ((-2.4, 1.6, RED), (2.6, 1.2, JADE), (.2, -2.6, YELLOW)): b.clay(b.ell((x, -9.2, z), (2.3, 2.8, 2.3)), c, bias=.08, gloss=.7); b.clay(b.rod(-7., -4.6, .95, .95, c=(x, z)), c, bias=.2, gloss=.7); b.clay(b.rod(-4.8, -3.4, 1.2, 1.1, c=(x, z)), WOODY, bias=.2)
    P['basket'] = b; rig('granny', W, N, SX, SH, La, Lf, 62, 6, 1.6); return P

def smithy():
    """쇠돌 아저씨: 우람한 몸, 검은 수염, 가죽 앞치마, 망치와 벌겋게 단 쇠를 문 집게"""
    P = {}; W, N, SX, SH, La, Lf = 38, 58.5, 12.2, 53.6, 11.4, 10.2
    v = base(W); trousers(v, W, NAVY, 6.9, 6.4, 13, LEATHER); feet(v, 6.4, LEATHER, LEATHER, 1.18, 0, 7.); m = v.lathe([(15, 13.2, 9.6), (28, 12.8, 9.4), (41, 11.4, 8.6)], p=2.5); a = m & ~nd.binary_erosion(m, iterations=1) & (v.Z > 1.) & (np.abs(v.X) < 10.4) & (v.Y > 15.5) & (v.Y < 40); v.clay(a, LEATHER, bias=.06, blot=.16); v.nudge(a & ((np.abs(v.X) > 9.2) | (v.Y < 17)), -1); p = out(a) & (v.Z > 4) & (np.abs(v.X - 4.6) < 3.6) & (v.Y > 22) & (v.Y < 31); v.clay(p, LEATHER, bias=.16); v.nudge(p & ((np.abs(v.X - 4.6) > 2.7) | (v.Y < 23) | (v.Y > 30)), -1); v.clay(v.line([(3.4, 27, 10.8), (2.6, 35.4, 11.2)], .8) | v.line([(5.8, 27, 10.8), (6.6, 34.4, 11.2)], .7), IRON, bias=.2, gloss=.5); v.clay(v.cap((1.2, 35.4, 11.2), (4.2, 35.4, 11.2), 1.1), WOODY, bias=.1); P['base'] = v
    v = chestv(W, N, SX); H = N - W; m = torso(v, W, N, SX, CREAM, 7.); neck(v, H, TAN); v.clay(v.ell((0, H * .92, .6), (4.4, 3.4, 4.2)), TAN, bias=-.1); v.clay(m & (v.Z > 1) & (v.Y > H * .56 + np.abs(v.X) * 1.3), TAN, only=True, bias=-.02); q = out(m) & (v.Z > 1)
    for s in (1, -1): v.clay(q & (np.abs(v.Y - (H * .54 + np.abs(v.X) * 1.3)) < 1.9) & (s * v.X > -.5) & (v.Y < H * .95), CREAM, bias=.14)
    b = q & (np.abs(v.X) < 7.2) & (v.Y < H * .60 - .02 * v.X ** 2); v.clay(b, LEATHER, bias=.08, blot=.14); v.nudge(b & (np.abs(v.X) > 6.1), -1)
    for s in (1, -1): v.clay(out(m) & (np.abs(v.X - s * (6.6 + (v.Y - H * .5) * .10)) < 1.3) & (v.Y > H * .5) & (v.Y < H * .93), LEATHER, bias=.02); v.clay(v.ell((s * 6.2, H * .50, 7.6), (1.4, 1.4, 1.4)), BRASS, bias=.1, gloss=.6)
    sash(v, .6, SX + .6, 9.4, RED, -1, 2.5); P['chest'] = v
    v = headv(3); skull(v, TAN); cap_hair(v, HAIR, 9.4, .5, .5); ears(v, TAN); beard(v, SOOT, 4.6, 6.2); scarf(v, CREAM, -1); features(v, 'open', 0x1a1216, 'none', thick=2); [v.front(x + .5, y + .5, c, glow=1 / 15) for x, y, c in ((-2, 1, 0x7c2a28), (-1, 1, 0x7c2a28), (0, 1, 0x7c2a28), (1, 1, 0x7c2a28), (-2, 2, 0xfff2e2), (1, 2, 0xfff2e2))]; P['head'] = v; alive(P, TAN)
    P['say'] = over(v, [(x, y, 0x5a1c1e) for x in (-2, -1, 0, 1) for y in (0, 1)] + [(-1, 0, 0xc75044), (0, 0, 0xc75044)]); arms(P, La, Lf, CREAM, TAN, None, True, 4.4)
    h = Vox((-7, -7, -9), (7, 7, 22), 9); h.clay(h.cap((0, 0, -7), (0, 0, 17), 1.15, 1.25), WOODY, bias=.05); k = (np.abs(h.X) < 3.2) & (np.abs(h.Y) < 5.6) & (np.abs(h.Z - 16.5) < 3.2); h.clay(k, IRON, bias=.10, gloss=.6); h.nudge(k & (np.abs(h.Y) > 4.4), 1); h.nudge(k & (np.abs(h.Y) < 1.2), -1); P['hammer'] = h
    t = Vox((-5, -4, -8), (5, 4, 30), 9)
    for s in (1, -1): t.clay(t.line([(s * 1.9, 0, -6), (s * 1.1, 0, 8), (0, 0, 13), (s * -1.2, 0, 17), (s * -.9, 0, 20.4)], .8, .7), IRON, bias=.16, gloss=.5)
    bar = (np.abs(t.X) < 1.1) & (np.abs(t.Y) < 1.1) & (t.Z > 18) & (t.Z < 28); q = np.clip((t.Z - 18) / 10, 0, 1); t.put(bar & (q < .34), [0x8a2f1e, 0xb8421f], glow=.25); t.put(bar & (q >= .34) & (q < .66), [0xe8641f, 0xff8a2a], glow=.6); t.put(bar & (q >= .66), [0xffb648, 0xffdc7a], glow=.95); P['tongs'] = t
    rig('smithy', W, N, SX, SH, La, Lf, 78, 7, .6); return P

def keeper():
    """복덩 할아버지: 흰 수염, 남색 조끼, 열쇠 꾸러미, 장부"""
    P = {}; W, N, SX, SH, La, Lf = 33.5, 49.5, 9.2, 44.8, 9, 8
    v = base(W); trousers(v, W, NAVY, 5.8, 5.2, 8); feet(v, 5.2, WHITE, SOOT); P['base'] = v
    v = chestv(W, N, SX); H = N - W; m = torso(v, W, N, SX, YELLOW, 5.6); neck(v, H, OLD); collar(v, m, H, CREAM, WHITE); e = out(m); vest = e & ((np.abs(v.X) > 3.4 + (H * .9 - v.Y) * .06) | (v.Z < 0)) & (v.Y < H * .93); v.clay(vest, NAVY, bias=.04, blot=.05); f = vest & (v.Z > 0) & (np.abs(v.X) < 4.7 + (H * .9 - v.Y) * .06); v.clay(f, BRASS, only=True, bias=-.1); v.nudge(vest & (v.Y < -1.8), -1)
    v.clay(v.ell((0, H * .42, 7.2), (1.9, 1.3, 1.2)) | v.line([(0, H * .42, 7.2), (2.6, H * .42 - 3.4, 7.6)], .9, 1.) | v.line([(0, H * .42, 7.2), (-2.4, H * .42 - 3.8, 7.6)], .9, 1.), BROWN, bias=.1); sash(v, .4, SX + 1.2, 7.9, RED, 1)
    k = (-7.4, -3.6, 7.6); ring = (np.abs(np.hypot(v.X - k[0], v.Y - k[1]) - 2.4) < .7) & (np.abs(v.Z - k[2]) < .8); v.clay(ring, BRASS, gloss=.6)
    P['chest'] = v; q = Vox((-8, -12, -4), (8, 4, 4), 4)
    for i, a in enumerate((-26, -4, 18)):
        d = np.radians(a); tip = (np.sin(d) * 8.6, -np.cos(d) * 8.6, .4 * i); q.clay(q.cap((np.sin(d) * 2, -np.cos(d) * 2, .4 * i), tip, .75), BRASS, bias=.05, gloss=.6); q.clay(q.ell((tip[0] + 1.1, tip[1] + .6, tip[2]), (1.5, .9, .7)) | q.ell((tip[0] + 1.1, tip[1] + 2.4, tip[2]), (1.4, .7, .7)), BRASS, bias=.1, gloss=.6)
    P['keys'] = q; v = headv(3); skull(v, OLD); cap_hair(v, WHITE, 9.4, 1., .5, -.06); ears(v, OLD); beard(v, WHITE, 9., 5.4); scarf(v, CREAM, -1); features(v, 'open', 0xe9e2da, 'none', thick=2); P['head'] = v; alive(P, OLD)
    arms(P, La, Lf, YELLOW, OLD, CREAM); b = Vox((-10, -3, -6), (10, 5, 8), 9)          # 펼친 장부: 책등이 손바닥에 놓인다
    for s in (1, -1): u = s * b.X; y = .22 * u + .5 * np.sin(np.clip(u / 8.4, 0, 1) * 3.1); w = (u > 0) & (u < 8.6) & (b.Z > -5.4) & (b.Z < 6.4); b.clay(w & (b.Y > y - .6) & (b.Y < y + .5), BROWN, bias=-.05); pg = w & (u < 7.8) & (b.Z > -4.6) & (b.Z < 5.6) & (b.Y > y + .3) & (b.Y < y + 1.9); b.clay(pg, CREAM[1:], bias=.12); top = pg & (b.Y > y + .9); b.clay(top & (u > 1.4) & (u < 6.8) & (np.abs((b.Z + 20.4) % 2. - 1.) < .5) & (b.Z < 4.6 - (s > 0) * 2) & (b.Z > -3.6), [0x6a5648, 0x857060], only=True)
    P['book'] = b; c = Vox((-3, -6, -3), (3, 14, 3), 9); c.clay(c.cap((0, -1.5, 0), (0, 11, 0), .75, .7), WOODY, bias=.2); c.clay(c.cap((0, -4.6, 0), (0, -1.6, 0), .5, 1.2), SOOT, bias=.1); P['brush'] = c
    rig('keeper', W, N, SX, SH, La, Lf, 66, 3, .6); return P

def staff(v, crook=True):
    if crook: s = v.line([(.4, 0, 0), (.8, 14, -.4), (0, 28, 0), (1., 42, -.4), (0, 50, -.2)], 1.2, 1.5) | v.line([(0, 50, -.2), (2.8, 54., 0), (-1., 56.4, -.4), (-2.2, 53.4, -.4)], 1.8, 1.1); v.clay(s, WOODY, bias=.06); v.nudge(s & (np.abs((v.Y + v.X * .7 + 40) % 5.4 - 2.7) < .6), -1)
    else: s = v.cap((0, 0, 0), (0, 57, 0), 1.2, 1.3); v.clay(s, WOODY, bias=.08); v.nudge(s & (np.abs((v.Y + 40) % 9 - 4.5) < .6), -1); v.clay(v.cap((0, 0, 0), (0, 4, 0), 1.7) | v.cap((0, 55, 0), (0, 58, 0), 1.9), IRON, bias=.16, gloss=.5)
    return v
def elder():
    """촌장: 검은 선을 두른 흰 학창의, 정자관, 긴 수염, 지팡이"""
    P = {}; W, N, SX, SH, La, Lf = 34, 50, 9.2, 45.4, 9, 8.2; ROBE = [0x949ba6, 0xb6bebf, 0xd5dbd4, 0xeceee5, 0xfafaf2]
    v = base(W); m = skirt(v, 2.2, 36, 8.4, 13.2, ROBE, 9, .5); feet(v, 4.4, WHITE, SOOT, .95, 7., up=3.6); v.clay(m & (v.Y < 4.8), SOOT, only=True, bias=.2); f = out(m) & (v.Z > 1) & (np.abs(v.X - 1.6 - (36 - v.Y) * .05) < 1.4) & (v.Y > 2.6); v.clay(f, SOOT, bias=.2); P['base'] = v; P['staff'] = staff(Vox((-6, 0, -5), (7, 60, 5), 6))
    v = chestv(W, N, SX); H = N - W; m = torso(v, W, N, SX, ROBE, 5.8); neck(v, H, OLD); collar(v, m, H, SOOT, WHITE); v.clay(v.lathe([(.2, SX + .5, 7.4), (1.8, SX + .4, 7.3)], p=2.5), INDIGO, bias=.1); v.clay(v.line([(2.4, 1, 8.), (3., -4, 8.8)], .8, .9) | v.line([(2.4, 1, 8.), (1.2, -5.4, 8.6)], .8, .9), INDIGO, bias=.2); P['chest'] = v
    v = headv(3, 34); skull(v, OLD); cap_hair(v, WHITE, 9., 1.2, .3, -.06); ears(v, OLD); beard(v, WHITE, 12.5, 5.0); features(v, 'smile', 0xf0eae0, 'none', thick=2); a = np.arctan2(v.X, v.Z); box = lambda r: (np.abs(v.X / r) ** 3 + np.abs((v.Z + .6) / (r * .96)) ** 3) < 1
    v.clay(box(7.7) & (v.Y > 9.6 + .03 * v.X ** 2 * (v.Z > 0)) & (v.Y < 12.4), SOOT, bias=.02); t1 = box(8.3 + .0) & ~box(6.9) & (v.Y >= 12) & (v.Y < 16.4 + 3.4 * np.abs(np.cos(a * 1.5))); t2 = box(6.9) & (v.Y >= 12) & (v.Y < 14); t3 = box(5.8) & ~box(4.5) & (v.Y >= 13) & (v.Y < 20.6 + 3. * np.abs(np.cos(a * 1.5))); v.clay(t1 | t2 | t3 | (box(4.6) & (v.Y > 12) & (v.Y < 18)), SOOT, bias=.1); v.nudge((t1 & (v.Y > 15.2 + 3.4 * np.abs(np.cos(a * 1.5)))) | (t3 & (v.Y > 19.4 + 3. * np.abs(np.cos(a * 1.5)))), 2); v.nudge((t1 | t3) & (np.abs((a * 7 + 40) % 1.4 - .7) < .16), -1); P['head'] = v
    arms(P, La, Lf, ROBE, OLD, SOOT, flare=2.6, r=3.5); rig('elder', W, N, SX, SH, La, Lf, 74, 2, .4); return P

def host():
    """주모: 얹은머리, 노란 저고리에 자주 고름, 쪽빛 치마와 흰 앞치마, 국밥 소반"""
    P = {}; W, N, SX, SH, La, Lf = 32.5, 48, 8.2, 43.2, 8.6, 7.6
    v = base(W); m = skirt(v, 2.4, 35, 7.6, 13.4, INDIGO, 12, .8); feet(v, 4.2, WHITE, RED, .9, 7., up=3.6); a = out(m) & (v.Z > 1) & (np.abs(v.X) < 7.8 + (35 - v.Y) * .11) & (v.Y > 9) & (v.Y < 34.6); v.clay(a, WHITE, bias=.0); v.nudge(a & (np.abs((v.X * 1. + 40) % 4.6 - 2.3) < .5), -1); P['base'] = v
    v = chestv(W, N, SX); H = N - W; m = torso(v, W, N, SX, YELLOW, 5.4, -1.); neck(v, H, SKIN); collar(v, m, H, PLUM, WHITE, PLUM); v.clay(v.lathe([(-2.4, SX + 1.4, 8.9), (.6, SX + .9, 8.)], p=2.3), WHITE, bias=.0); P['chest'] = v
    v = headv(3); skull(v, SKIN); cap_hair(v, HAIR, 9.6, 1.6, .5); v.cut((v.Z > 4.4) & (np.abs(v.X) < .7) & (v.Y > 9.4) & (v.Y < 12) & (v.kind == 2)); ears(v, SKIN, .8); a = np.arctan2(v.X, v.Z + .8); q = np.hypot(np.hypot(v.X, v.Z + .8) - 6.6, (v.Y - 14.4 - .5 * np.cos(a))); b = q < 3.3 + .4 * np.cos(a * 11); v.clay(b, HAIR, bias=.06); v.nudge(b & (np.abs((a * 3.6 + (v.Y - 14.4) * .32 + 40) % 1.6 - .8) < .22), -1); c = b & (np.abs((a - 1.1 + 3.14159) % 6.28318 - 3.14159) < .24); v.clay(c, RED, only=True, bias=.15); v.clay(v.cap((-8.4, 6.4, -8.2), (8.4, 6.4, -8.2), .8), BRASS, gloss=.5); v.clay(v.ell((0, 6., -8.2), (3.8, 3.4, 3.)), HAIR)
    features(v, 'girl', 0x2a171b, 'smile', True, 0xc23c36); P['head'] = v; alive(P, SKIN, True, 'open'); arms(P, La, Lf, YELLOW, SKIN, PLUM)
    t = Vox((-13, -4, -11), (13, 12, 11), 9); d = np.hypot(t.X / 11.4, t.Z / 8.6); t.clay((d < 1) & (np.abs(t.Y) < .9), WOODY, bias=.0); t.clay((d < 1) & (d > .9) & (t.Y > -.9) & (t.Y < 2.), WOODY, bias=.16)
    c = (-3.6, -.6); t.clay(t.lathe([(.6, 3., 3.), (2.4, 5., 5.), (5.6, 5.3, 5.3), (6.4, 5.7, 5.7)], c=c), CLAY, bias=.14, gloss=.3); q = np.hypot(t.X - c[0], t.Z - c[1]); t.cut((q < 3.9) & (t.Y > 5.2)); t.put((q < 3.9) & (np.abs(t.Y - 4.8) < .6), [0xe9c48a, 0xf4dcae, 0xf0cf98], glow=1 / 15); t.put((q < 3.2) & (np.abs(t.Y - 5.3) < .6) & (t.rough > .72), [0x6a9a4a, 0x8cbc5c, 0xd8683a])
    for x, z, c2 in ((5.4, 2.8, [0xb23a2a, 0xd4553a, 0xe87850]), (6.4, -2.6, [0x6f8f46, 0x8fae5c])): t.clay(t.lathe([(.6, 1.7, 1.7), (2.6, 2.9, 2.9)], c=(x, z)), PORC, bias=.1, gloss=.3); t.put(t.rod(2.4, 3.4, 2., 1.6, c=(x, z)), c2)
    t.clay(t.cap((1.4, 1.6, 6.4), (8.6, 1.6, 5.8), .7), BRASS, bias=.1, gloss=.6); P['tray'] = t; rig('host', W, N, SX, SH, La, Lf, 66, 1, .3); return P

def miller():
    """방앗간 아이: 밀가루를 뒤집어쓴 떠꺼머리, 곡식 자루"""
    P = {}; W, N, SX, SH, La, Lf = 21, 34, 6.9, 30, 6.4, 5.8
    v = base(W); trousers(v, W, CREAM, 4.7, 4.1, 5.5, HEMP); feet(v, 4.1, HEMP, ROPE, .84); P['base'] = v
    v = chestv(W, N, SX); H = N - W; m = torso(v, W, N, SX, CREAM, 4.8); neck(v, H, SKIN); collar(v, m, H, CREAM, WHITE); e = out(m); vest = e & ((np.abs(v.X) > 3.2) | (v.Z < 0)) & (v.Y < H * .92); v.clay(vest, BROWN, bias=.06, blot=.18); sash(v, .2, SX + 1., 6.8, ROPE, 1, 1.5); P['chest'] = v
    v = headv(3); skull(v, SKIN); cap_hair(v, HAIR, 8.8, .5, .9); ears(v, SKIN); r = np.random.default_rng(9)
    for i in range(16): t = i * 2.4; y = 9 + 6 * r.random(); k = np.sqrt(max(0, 1 - ((y - 9) / 8.4) ** 2)); x, z = np.sin(t) * 7.4 * k, np.cos(t) * 7.6 * k - 1; z > 3 and y < 11 or v.clay(v.cap((x, y, z), (x * 1.24, y + 1.4 - r.random(), z * 1.22 - .3), 1.7, .6), HAIR, bias=.04)
    v.clay(v.cap((0, 5, -8.4), (0, -8, -9.6), 2.2, 1.7), HAIR); v.nudge(v.cap((0, 5, -8.4), (0, -8, -9.6), 2.4, 1.9) & (np.abs((v.Y + np.abs(v.X) * .9 + 40) % 3. - 1.5) < .5), -1); v.clay(v.ell((0, -8.6, -9.8), (2.4, 1.4, 1.8)) | v.cap((-.6, -9, -9.8), (-1.6, -12, -10), 1.1, 1.4), RED); features(v, 'open', 0x2a171b, 'open', True)
    for x, y in ((-6, 3), (-5, 1), (-4, 1), (3, 0), (-1, 4), (4, 3), (-3, 10), (1, 11)): v.front(x + .5, y + .5, 0xfaf0e0)
    top = v.on & (v.Y > 12) & (v.rough > .80) & v.shell(); v.finish(); v.c[top] = (232, 222, 206); P['head'] = v; alive(P, SKIN, True, 'shut'); arms(P, La, Lf, CREAM, SKIN, None, True, 3.)
    b = Vox((-9, -9, -8), (9, 14, 8), 9); m = b.lathe([(-7.6, 5.4, 4.4), (-4, 7.2, 5.8), (1, 7., 5.6), (5, 4.8, 4.), (7, 2., 1.8), (9.6, 3.6, 3.2)], p=2.3); b.clay(m, HEMP, blot=.12); b.nudge(m & (np.abs((b.X + b.Y * .3 + 40) % 5.2 - 2.6) < .5), -1); b.clay(b.lathe([(6.2, 2.5, 2.3), (7.8, 2.5, 2.3)]), ROPE, bias=.1); P['sack'] = b
    rig('miller', W, N, SX, SH, La, Lf, 51, -5, .2); return P

def farmer():
    """농부: 볕에 탄 얼굴, 밀짚 삿갓, 걷어 올린 삼베 바지, 괭이"""
    P = {}; W, N, SX, SH, La, Lf = 35, 51, 9.8, 46.4, 9.4, 8.4
    v = base(W)
    for s in (1, -1): v.clay(v.lathe([(3, 2.7, 2.9), (9, 3.3, 3.5), (16, 3.2, 3.4)], c=(s * 5.4, 0)), TAN, bias=.02); m = v.ell((s * 5.6, 1.8, 1.6), (3.6, 2.8, 5.6), 2.6) & (v.Y > 0); v.clay(m, ROPE, bias=.02); v.nudge(m & ((np.floor(v.Z + 20) + np.floor(v.Y + 20)) % 2 == 0), -1); v.clay(v.rod(2.6, 5., 2.7, 2.7, c=(s * 5.5, -.2)), TAN)
    trousers(v, W, HEMP, 5.9, 5.4, 15, HEMP); P['base'] = v
    v = chestv(W, N, SX); H = N - W; m = torso(v, W, N, SX, HEMP, 5.8); neck(v, H, TAN); v.clay(m & (v.Z > 1) & (v.Y > H * .60 + np.abs(v.X) * 1.4), TAN, only=True); t = v.lathe([(H * .74, 6.6, 6.4), (H * .92, 5.2, 5.)]) & ~v.lathe([(H * .6, 4., 3.8), (H * 1.1, 3.6, 3.4)]); v.clay(t, WHITE, bias=-.02); v.nudge(t & (np.abs((np.arctan2(v.X, v.Z) * 5 + v.Y * .5 + 40) % 2 - 1) < .3), -1); v.clay(v.cap((3.6, H * .78, 5.4), (4.6, H * .30, 7.4), 1.7, 1.9) & (v.Z > 4), WHITE, bias=.04); sash(v, .2, SX + 1., 7.8, ROPE, -1, 1.6); P['chest'] = v
    v = headv(3, 34, -20, 18, -13, 19); skull(v, TAN); cap_hair(v, HAIR, 9.6, 1.4, .1); ears(v, TAN); features(v, 'open', 0x1f1418, 'smile'); [v.front(x + .5, y + .5, 0xa8623c, glow=1 / 15) for x, y in ((-4, 0), (-3, -1), (3, 0), (2, -1), (-5, 1), (4, 1), (0, -1))]; Z = v.Z + 1.2; q = np.hypot(v.X, Z); y = 21.2 - .52 * q - .013 * q ** 2 + .24 * Z; h = (q < 15.4) & (v.Y < y) & (v.Y > y - 2.2); v.clay(h, STRAW, bias=.0, blot=.06); a = np.arctan2(v.X, Z); v.nudge(h & (np.abs((q + 40) % 2.7 - 1.35) < .42), -1); v.nudge(h & (np.abs((a * 9 + 40) % 1.6 - .8) < .12), -1); v.nudge(h & (q > 14.2), 1); v.clay(v.rod(19.6, 22., 1.8, 1.2, c=(0, -1.2)), ROPE)
    for s in (1, -1): v.clay(v.line([(s * 6.8, 10, .6), (s * 5.6, 1.4, 3.2), (s * 1., -1.6, 5.4)], .6), ROPE, bias=-.1)
    P['head'] = v; alive(P, TAN, True, 'open'); arms(P, La, Lf, HEMP, TAN, None, True, 3.4)
    b = Vox((-7, -10, -14), (7, 6, 42), 9); b.clay(b.cap((0, 0, -10), (0, 0, 37), 1.1, 1.2), WOODY, bias=.10); b.clay(b.cap((0, .4, 35), (0, -1.4, 35.4), 2.2), IRON, bias=.1); b.clay((np.abs(b.X) < 3.6 - .10 * (b.Y + 8)) & (b.Y < .5) & (b.Y > -8.6) & (np.abs(b.Z - 36 - .20 * b.Y) < 1.), IRON, bias=.24, gloss=.5); P['hoe'] = b
    rig('farmer', W, N, SX, SH, La, Lf, 74, 8, .4); return P

def kid(who, W, N, SX, SH, La, Lf, girl):
    P = {}; v = base(W, 5, 14)
    if girl: m = skirt(v, 3., W + 1.6, 5.4, 9.4, RED, 9, .5); feet(v, 3., WHITE, JADE, .74, 3., up=3.); v.clay(m & (v.Y < 5.2) & (v.Y > 4), YELLOW, only=True, bias=.1)
    else: trousers(v, W, WHITE, 4.2, 3.7, 5, INDIGO); feet(v, 3.7, WHITE, ROPE, .78)
    P['base'] = v; v = chestv(W, N, SX); H = N - W; m = torso(v, W, N, SX, YELLOW if girl else CREAM, 4.4, -1. if girl else -2.); neck(v, H, SKIN)
    if girl: collar(v, m, H, PLUM, WHITE, RED)
    else: collar(v, m, H, CREAM, WHITE); e = out(m); vest = e & ((np.abs(v.X) > 2.6) | (v.Z < 0)) & (v.Y < H * .92); v.clay(vest, JADE, bias=.04); v.nudge(vest & (v.Z > 0) & (np.abs(v.X) < 3.7), 1); sash(v, .0, SX + 1., 6.3, INDIGO, 1, 1.2)
    P['chest'] = v; v = headv(3); skull(v, SKIN); cap_hair(v, HAIR, 9.4 if girl else 8., 1., .5 if girl else 1.1); ears(v, SKIN, .8)
    if girl:
        v.nudge((v.kind == 2) & (np.abs(v.X) < .6) & (v.Y > 9), -2); b = v.cap((0, 5, -8.2), (0, -9, -9.4), 2.3, 1.6); v.clay(b, HAIR); v.nudge(b & (np.abs((v.Y + np.abs(v.X) * .9 + 40) % 3. - 1.5) < .5), -1); v.clay(v.ell((0, -9.4, -9.6), (3., 1.6, 1.8)) | v.cap((-.8, -9.6, -9.8), (-2., -13, -10), 1.2, 1.7) | v.cap((.8, -9.6, -9.8), (2., -12.6, -10), 1.2, 1.7), RED, bias=.1); v.clay(v.ell((0, 14.6, 3.4), (2., 1.5, 2.)), RED, bias=.2, gloss=.4); v.clay(v.ell((0, 15.4, 3.8), (1., .9, 1.)), BRASS, gloss=.5); features(v, 'girl', 0x3a2226, 'open', True)
    else:
        for i in range(14): t = i * 2.4 + 1; y = 8.6 + 6.4 * ((i * .618) % 1); k = np.sqrt(max(0, 1 - ((y - 9) / 8.6) ** 2)); x, z = np.sin(t) * 7.6 * k, np.cos(t) * 7.8 * k - 1; z > 4 and y < 10 or v.clay(v.cap((x, y, z), (x * 1.22, y - .8, z * 1.18), 1.8, .8), HAIR, bias=.03)
        v.clay(v.line([(0, 15, -1), (1, 18.6, -1.6), (3, 19.6, -1.)], 1.7, .6), HAIR, bias=.1); features(v, 'open', 0x2a171b, 'open', True); v.front(-.5, 1.5, 0xfff2e2, glow=1 / 15)
    P['head'] = v; alive(P, SKIN, True, 'shut'); arms(P, La, Lf, WHITE if girl else CREAM, SKIN, None if girl else CREAM, False, 2.8, .5)
    if girl:          # 색동 소매
        for n, y0 in (('armL', 0), ('armR', 0), ('foreL', -La), ('foreR', -La)):
            q = P[n]; q.finish(); k = np.floor((q.Y + y0 + 30) / 1.7).astype(int) % 6; C = np.array([[214, 74, 58], [247, 202, 105], [105, 160, 140], [240, 159, 162], [80, 119, 166], [253, 250, 242]], np.float32); shade = q.c[..., :1] / 242; hand = (n[0] == 'f') & (q.Y < -Lf + .3); b = q.on & ~hand; q.c[b] = (C[k] * shade)[b]
    rig(who, W, N, SX, SH, La, Lf, 46 if girl else 44, 2, .2); return P
def kid_a(): return kid('kid_a', 17.6, 29, 5.9, 25.2, 5.6, 5., True)
def kid_b(): return kid('kid_b', 16, 27, 5.9, 23.4, 5.4, 4.8, False)

def washer():
    """빨래하는 이: 물가에 쪼그려 앉아 방망이질. 앞에는 빨랫돌과 젖은 빨래"""
    P = {}; W, N, SX, SH, La, Lf = 13, 28.6, 8., 24, 8.4, 7.6
    v = base(20, 5, 26); a = np.arctan2(v.X, v.Z + .6); w = np.sin(a * 6 + np.sin(v.Y * .25) * .9); t = np.clip((9 - v.Y) / 9, 0, 1); q = np.hypot(v.X, (v.Z + .6) / .94); m = (q < np.interp(v.Y, [.3, 2., 5, 9, 13, 16], [13.8, 12.8, 11.7, 10.9, 9.4, 7.4]) + w * .9 * t) & (v.Y > .3) & (v.Y < 15.8); m |= (v.ell((4.6, 9.4, 5.6), (5.2, 6.4, 7.2), 2.3) | v.ell((-4.6, 9.4, 5.6), (5.2, 6.4, 7.2), 2.3)) & (v.Y > 2.4); v.clay(m, INDIGO, blot=.07); folds(v, m, .5, 7, sharp=.85); v.nudge(m & (w < -.8) & (v.Y < 9), -1); v.nudge(m & (np.abs(v.X) < .9) & (v.Z > 6), -1); feet(v, 4.8, WHITE, ROPE, .9, 7.6, up=4.)
    st = v.ell((0, 1.6, 19.4), (8.6, 3.4, 5.8), 3.2) & (v.Y > 0); v.clay(st, [0x4b4759, 0x625d70, 0x7d7788, 0x9a949f, 0xb9b2b6], blot=.2); c = v.ell((.6, 5.2, 19.2), (6.4, 1.9, 3.8), 2.4) | v.cap((-5.6, 4.6, 20.), (-8.6, 1.6, 21.4), 1.8, 1.3); v.clay(c, PORC, bias=.06); v.nudge(c & (np.abs((v.X * .8 + v.Z * .6 + 40) % 3.4 - 1.7) < .5), -1); P['base'] = v
    v = chestv(W, N, SX); H = N - W; m = torso(v, W, N, SX, PINK, 5.4); neck(v, H, SKIN); collar(v, m, H, WHITE, WHITE); P['chest'] = v
    v = headv(3); skull(v, SKIN); cap_hair(v, HAIR, 9.4, 1.4, .4); ears(v, SKIN, .8); scarf(v, WHITE, 1); v.clay(v.ell((0, 5., -8.6), (4., 3.6, 3.2)), HAIR); v.clay(v.cap((-6, 5.6, -8.8), (6, 4.8, -8.8), .8), BRASS, gloss=.5); features(v, 'girl', 0x2a171b, 'smile', True); P['head'] = v; alive(P, SKIN, True, 'open')
    arms(P, La, Lf, PINK, SKIN, None, True, 3.1); b = Vox((-5, -5, -8), (5, 5, 20), 9); b.clay(b.cap((0, 0, -4), (0, 0, 6), 1.1, 1.3), WOODY, bias=.06); b.clay((np.abs(b.X) < 2.6) & (np.abs(b.Y) < 1.7) & (b.Z > 5) & (b.Z < 18), WOODY, bias=.14); P['bat'] = b
    rig('washer', W, N, SX, SH, La, Lf, 45, 26, .6); return P

def traveler():
    """길손(보부상): 목화솜 단 패랭이, 봇짐, 물미장"""
    P = {}; W, N, SX, SH, La, Lf = 35.5, 51.8, 9.2, 47, 9.4, 8.2
    v = base(W); trousers(v, W, CREAM, 5.7, 5.2, 15, INDIGO)
    for s in (1, -1): q = v.lathe([(3.6, 2.9, 3.1), (9, 3.4, 3.6), (15.4, 3.7, 3.9)], c=(s * 5.2, 0)); v.clay(q, INDIGO, bias=.04); v.nudge(q & (np.abs((v.Y - v.X * s * .3 + 40) % 3. - 1.5) < .45), -1); m = v.ell((s * 5.4, 1.8, 1.6), (3.6, 2.8, 5.6), 2.6) & (v.Y > 0); v.clay(m, ROPE, bias=.02); v.nudge(m & ((np.floor(v.Z + 20) + np.floor(v.Y + 20)) % 2 == 0), -1)
    P['base'] = v; P['staff'] = staff(Vox((-4, 0, -4), (4, 61, 4), 5), False)
    H = N - W; w = Vox((-17, -8, -26), (17, 28, 15), 7); m = torso(w, W, N, SX, MOSS, 5.6); neck(w, H, SKIN); collar(w, m, H, CREAM, WHITE); sash(w, .2, SX + 1., 7.8, BROWN, 1, 1.6)
    for s in (1, -1): w.clay(out(m) & (np.abs(w.X - s * (5.2 + (w.Y - H * .5) * .05)) < 1.2) & (w.Y > 2) & (w.Y < H * .95), LEATHER, bias=.1)
    b = w.ell((0, 7, -14.), (11.4, 9., 7.4), 2.7); w.clay(b, PLUM, bias=.06, blot=.08); folds(w, b, .8, 6.4, sharp=.86); k = b & (np.abs(np.abs(w.X) - np.abs(w.Y - 7) * 1.1) < 1.1); w.nudge(k, 1); w.clay(w.ell((0, 7.6, -21.2), (3., 2.6, 1.9)) | w.cap((-1, 8, -21.4), (-5.4, 11.6, -20.6), 1.7, .9) | w.cap((1, 8, -21.4), (5.4, 11.2, -20.6), 1.7, .9), PLUM, bias=.14); r = w.cap((-13, 18.4, -15.4), (13, 18.4, -15.4), 3.5); w.clay(r, STRAW, bias=-.1); w.nudge(r & (np.abs((w.X + 40) % 2.6 - 1.3) < .4), -1); w.clay(r & ((np.abs(np.abs(w.X) - 7) < 1.1)), ROPE, only=True, bias=-.2); P['chest'] = w
    v = headv(3, 30, -17, 17, -13, 17); skull(v, SKIN); cap_hair(v, HAIR, 9.6, 1.4, .1); ears(v, SKIN); features(v, 'open', 0x1f1418, 'line'); [v.front(x + .5, y + .5, 0x2a1d22, glow=1 / 15) for x, y in ((-3, 1), (-3, 2), (-2, 2), (1, 2), (2, 2), (2, 1))]
    q = np.hypot(v.X, v.Z + .6); d = ((q < 7.7 - .12 * np.maximum(0, v.Y - 11)) & (v.Y > 9.8) & (v.Y < 17.4) & ~((q > 6.2) & (v.Y > 16.4))) | ((q < 13.6) & (np.abs(v.Y - 10.4 + .02 * q) < 1.05)); v.clay(d, STRAW, bias=-.16, blot=.05); a = np.arctan2(v.X, v.Z + .6); v.nudge(d & (((np.floor(a * 9 + 40) + np.floor((v.Y + q + 40) / 1.5)) % 2) == 0), -1); v.clay(d & (v.Y > 11.4) & (v.Y < 13) & (q > 6.4), SOOT, only=True, bias=.2)
    for s in (1, -1): v.clay(v.ell((s * 7.8, 14.4, 1.), (2.6, 2.6, 2.6)), WHITE, bias=.06)
    P['head'] = v; alive(P, SKIN, True, 'open'); arms(P, La, Lf, MOSS, SKIN, CREAM); rig('traveler', W, N, SX, SH, La, Lf, 70, 2, .3); return P
WHO = ('granny', 'smithy', 'keeper', 'elder', 'host', 'miller', 'farmer', 'kid_a', 'kid_b', 'washer', 'traveler')
