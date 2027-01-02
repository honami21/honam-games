"""2장의 첫 사냥터 "대나무 골"의 몬스터: 죽순 요괴, 너구리, 둔갑 너구리. 쇠의 불이 스며들어 사나워진 것들이라 눈과 입에서 흰빛이 새고, 순의 끝과 발톱과 송곳니가 쇠로 굳었다.
부위마다 관절이 원점이고 앞이 +z. 눈과 입은 몸과 원점이 같은 따로 된 조각이다(움직임은 hunt/prowl.js)."""
import copy, numpy as np
from vox import Vox, hsh, nd, rgb
from people import both, mirror
from beasts import patch, add, pit, bare, tooth, spike, front
U = .025
GLOW = {'#': (0x07090b, 0), 'k': (0x11171c, 0), 'r': (0x4c5a66, .45), 'y': (0x9db2c0, .7), 'w': (0xe2edf2, .9), 'W': (0xffffff, 1.)}          # 몸속에서 새는 쇠의 불빛
IRON = [0x1b1f26, 0x2f363f, 0x4b5560, 0x6f7c87, 0x9aa8b1, 0xcfdae0]; EDGE = [0x8d9ba5, 0xb9c5cc, 0xdfe7ea, 0xf8fbfa]
SHELL = [0x100a0e, 0x1d1218, 0x2e1d25, 0x452c34, 0x614141, 0x866657]; GUM = [0x1a090f, 0x34121c, 0x561f2c]; PITH = [0x4b4631, 0x766e4b, 0xa1976a, 0xcabf90, 0xe9e1ba]; BLADE = [0x23281a, 0x3b4427, 0x596337, 0x7d874e, 0xa3aa6e]; LINING = [0x3a3222, 0x5d5336, 0x85794f, 0xaea06c]; BUD = [0x36121f, 0x561f31, 0x7d3548, 0xa3566a]; ROOT = [0x1d1510, 0x33271d, 0x4e3e2d, 0x6d5942, 0x8f795c, 0xb19c7b]
def turn(a): return (a + np.pi) % (2 * np.pi) - np.pi

# ---- 죽순 요괴
TALL = ([0, 4, 9, 14, 19, 26, 33, 40, 46, 51, 55], [5.5, 9.2, 11., 11.4, 10.8, 9.6, 7.6, 5.3, 3.2, 1.6, .5]); LEAN = ([0, 18, 30, 42, 55], [0, 0, .8, 2.8, 6.4])          # 높이마다의 반지름, 앞으로 휜 만큼
def sheath(v, a0, w, y0, y1, off, flare, cols, up=0., horn=0., **k):
    """순을 감싼 껍질 한 장. a0 감싸는 쪽(라디안), w 밑동의 반 너비, off 몸에서 뜬 만큼, flare 끝이 밖으로 벌어지는 만큼, horn 끝에 달린 뾰족한 잎의 길이. up 은 모형의 원점 높이"""
    y = v.Y + up; X, Z = v.X, v.Z - np.interp(y, *LEAN); d = np.hypot(X, Z); t = (y - y0) / (y1 - y0); c = np.clip(t, 0, 1); r = np.interp(y, *TALL) + off + flare * c ** 2.6; u = turn(np.arctan2(X, Z) - a0); half = w * (1 - c ** 1.7) + .05; side = np.abs(u) * r
    m = (t > 0) & (t < 1) & (np.abs(u) < half) & (np.abs(d - r) < 1.); v.clay(m, cols, **k); v.nudge(m & (c < .30), -1); v.nudge(m & (side < .7), -1); v.nudge(m & (half * r - side < 1.3) & (c > .12), 2); v.nudge(m & (np.abs(side - .30 * half * r - 1.4) < .45) & (c > .3) & (c < .85), 1)
    if horn: y2 = y1 - .8; r2 = np.interp(y2, *TALL) + off + flare; z2 = np.interp(y2, *LEAN); s, q = np.sin(a0), np.cos(a0); spike(v, (s * (r2 - .6), y2 - up - 2., q * (r2 - .6) + z2), (s * (r2 + horn * .62), y2 - up + horn * .62, q * (r2 + horn * .62) + z2), 1.25, BLADE, (-s * .5, .7, -q * .5), bias=.10)
    return m
def shoot():
    """죽순 요괴 (원점: 땅). 순의 끝이 쇠로 굳어 창날이 되었다. 껍질 사이가 가로로 쩍 갈라져 입이 되고, 뿌리로 기어 다니다가 땅속으로 파고든다"""
    P = {}; HINGE = (0, 17.5, -6.)
    v = Vox((-18, 0, -18), (18, 24, 20), 5); a = np.arctan2(v.X, v.Z); d = np.hypot(v.X, v.Z); R = np.interp(v.Y, *TALL); rim = 15.6 + 2.2 * (v.Z < -3) + 1.1 * np.abs(((a * 11 / 6.28318 + 9) % 1) - .5) * 2
    m = (d < R) & (v.Y > 3.6) & (v.Y < rim); v.clay(m, PITH, bias=-.12, blot=.12); ring = lambda y: np.abs(v.Y - y - .5 * np.sin(a * 3)) < .55; v.nudge(m & (ring(7.2) | ring(12.2)), -2)          # 허옇게 여문 밑동과 마디
    for k, (y, n) in enumerate(((5.6, 15), (9.6, 17))):          # 마디마다 돋은 자줏빛 뿌리눈
        for i in range(n): t = (i + .5 * k) * 6.28318 / n; r0 = np.interp(y, *TALL); q = v.ell((np.sin(t) * (r0 + .3), y, np.cos(t) * (r0 + .3)), (1.15, 1.25, 1.15)); v.clay(q, BUD, bias=.06)
    for i in range(7): t = (i - 3) * .60 + np.pi; sheath(v, t, .58, 6.5 + 1.5 * (i % 2), 19.5 + 2.4 * (i % 2), .9 + .5 * (i % 2), 2.6, SHELL, horn=3.4, bias=.02 + .08 * (i % 2), blot=.10)          # 뒤와 옆을 감싼 헌 껍질
    hole = ((v.X / 8.6) ** 2 + ((v.Z - .8) / 8.9) ** 2 < 1) & (v.Y > 8.8); v.cut(hole); v.cut((np.abs(v.X) < 9.) & (v.Z > 1) & (v.Y > 14.2 - .044 * v.X ** 2) & m)          # 목구멍, 가운데가 솟고 양끝이 처진 아랫입
    v.clay(m & (v.Z > 0) & (v.Y > 11.2 - .040 * v.X ** 2) & (np.abs(v.X) < 10), GUM, only=True, bias=.10); v.finish(); wall = v.shell(v.on) & (d < R - 1.) & (v.Y > 7.6) & (v.Y < 15.6); v.c[wall] = rgb(0x120d10); q = (((v.X / 7.4) ** 2 + ((v.Y - 12.2) / 5.) ** 2 + ((v.Z - .6) / 6.6) ** 2) < 1) & ~v.on; r0 = np.hypot(v.X / 7.6, (v.Y - 13.4) / 5.6) + .10 * np.sin(v.X * 1.5 + v.Y * .9)
    for lo, c, g in ((0, 0xffffff, 1.), (.42, 0xe2edf2, .9), (.62, 0x9db2c0, .7), (.82, 0x4c5a66, .45)): k = q & (r0 >= lo); v.on[k] = True; v.c[k] = rgb(c); v.g[k] = g; v.s[k] = 0; v.kind[k] = 0          # 목구멍 속의 불
    v.done = False
    for x, L0, q in ((-7.2, 5.2, 1.3), (-3.9, 4., 1.25), (-.6, 5.4, 1.4), (3.2, 3.8, 1.2), (6.9, 5.6, 1.35)): z = np.sqrt(max(0, 1 - (x / 11.4) ** 2)) * 10.6; y0 = 13.2 - .044 * x * x; tooth(v, (x, y0 - 1., z), (x * 1.04, y0 + L0, z + 1.1), q, PITH, .3)
    v.finish(); P['base'] = v
    # 윗몸: 위턱이자 창날. 원점은 뒤쪽 턱 관절
    hx, hy, hz = HINGE; v = Vox((-20, -6, -16), (20, 44, 32), 7); y = v.Y + hy; Z0 = v.Z + hz; zc = np.interp(y, *LEAN); X, Z = v.X, Z0 - zc; a = np.arctan2(X, Z); d = np.hypot(X, Z); low = 17.4 + (Z > 0) * (2.4 - .060 * np.minimum(81, X ** 2)) + .8 * np.cos(a * 11); save = v.Z; v.Z = Z0          # sheath 는 몸의 자리로 셈한다
    m = (d < np.interp(y, *TALL)) & (y > low); v.clay(m, SHELL, bias=-.20, blot=.10)
    for k, (y0, y1, n, off, fl, w, a1) in enumerate(((16.6, 33.5, 5, 1., 3.4, .70, .6283), (22.5, 41., 4, .9, 3.6, .84, 0.), (29.5, 46., 3, .7, 2.8, 1.12, 1.047))):
        for i in range(n):
            t = turn(a1 + i * 6.28318 / n); j = hsh(i * 1., k * 3., 2.); ahead = abs(t) < .3; sheath(v, t, w, y0, y1 - (0 if ahead else 2.6 * j), off + .5 * (i % 2), fl * (.45 if ahead else 1), SHELL, up=hy, horn=(3. if ahead else 5.) + 1.4 * j, bias=-.06 + .08 * ((i + k) % 2), blot=.08)
    spots = (v.soft > .74) & v.on & (y < 44) & ((np.abs(X) > 5) | (Z < 0)); v.nudge(spots, -1)          # 먹빛 얼룩
    br = np.interp(y, [39, 43.5, 47, 52, 57, 62], [3.2, 4.9, 4.5, 3.3, 1.8, .2]); e = np.abs(X) / np.maximum(br * 1.15, .1) + np.abs(Z) / np.maximum(br * .78, .1); tip = (e < 1) & (y > 39) & (y < 62); v.clay(tip, IRON, bias=-.20, blot=.20, gloss=.6); v.clay(tip & ((np.abs(X) > br * .86) | (y > 58.5)), EDGE, only=True, bias=-.06, gloss=.9); v.clay((np.abs(y - 41.6) < 1.3) & (d < 5.2), IRON, bias=-.20, gloss=.5)          # 쇠로 굳은 끝: 네모진 창날
    v.Z = save
    for s in (1, -1): v.clay(v.cap((s * 1.4, 9.8, 16.2), (s * 9.6, 16.4, 9.8), 2., 1.3), SHELL, bias=.16)          # 안쪽으로 내리꽂힌 눈두덩
    eye = ['##      ', '####    ', '######  ', ' #######', '  ######', '   #### ']; pit(v, -5.9, 8.2, eye, 3); pit(v, 5.9, 8.2, eye, 3, flip=True); v0 = bare(v)
    for x, L0, q in ((-8.4, 5.4, 1.35), (-5.3, 4.4, 1.3), (-2.1, 6.4, 1.45), (1.5, 4.4, 1.25), (5., 6.8, 1.5), (8.4, 4.6, 1.3)): z = np.sqrt(max(0, 1 - (x / 12.4) ** 2)) * 12.4 - hz; y0 = 2.4 - .060 * x * x; tooth(v, (x, y0 + 1.6, z), (x * .96, y0 - L0, z + 1.1), q, PITH, .3)          # 찢어진 껍질 끝이 이빨이 되었다
    v.finish(); P['cone'] = v
    def look(rows): e = patch(v0, rows, -5.9, 8.2, GLOW, flat=2); return add(e, v0, rows, 5.9, 8.2, GLOW, flat=2, flip=True)
    P['eyes'] = look(['r       ', 'yyr     ', ' wwyr   ', '  wWwy  ', '   ywwy ', '     r  ']); P['brow'] = look(['yy      ', 'wWwr    ', 'ywWWwr  ', ' wWWWwy ', '  ywWWwy', '    yyy ']); P['shut'] = look(['        ', 'r       ', ' ryr    ', '   ryyr ', '     rr ', '        '])
    # 곁껍질: 코브라의 목처럼 옆으로 펼쳐진다 (원점: 밑동). 큰 것 하나와 아래의 작은 것 하나
    q = Vox((-6, -12, -7), (36, 34, 9), 6)
    for A, L, W0, z0, b in ((.80, 35., 7.4, 0., .0), (.10, 25., 5.8, 1.6, -.06)):
        s, c0 = np.sin(A), np.cos(A); f = (q.X + 2) * c0 + q.Y * s; u = -(q.X + 2) * s + q.Y * c0; c = np.clip(f / L, 0, 1); u = u - 3.2 * c ** 2; half = W0 * np.sin(np.clip(c * .80 + .16, 0, 1) * np.pi) ** .9 + .2; h = q.Z - z0 - .045 * u ** 2 + 5. * c ** 2; m = (f > 0) & (f < L) & (np.abs(u) < half) & (np.abs(h) < .95)
        q.clay(m, SHELL, bias=b, blot=.12); q.nudge(m & (np.abs(u) < .6), -2); q.nudge(m & (np.abs(np.abs(u) - 2.4) < .45) & (c < .8), -1); q.nudge(m & (half - np.abs(u) < 1.1), 2); q.clay(m & (c > .90), BLADE, only=True, bias=.16); q.clay(m & (h > .2) & (half - np.abs(u) > 1.3) & (c < .8), LINING, only=True, bias=-.10, blot=.10)
    both(P, 'hood', q)
    # 뿌리 다리 (원점: 밑동의 마디)
    for n, L, seed in (('root', 1., 4), ('hind', .88, 8)):
        q = Vox((-7, -12, -8), (17, 10, 9), seed); pts = [(0, 0, 0), (4.6 * L, 3.4, .4), (8.8 * L, -.6, .8), (11.2 * L, -6.8, 1.2)]; q.clay(q.line(pts, 2.5, 1.5), ROOT, bias=.06, blot=.16)
        for (x, y0, z), s in zip(pts[1:3], (2.7, 2.2)): q.clay(q.ell((x, y0, z), (s, s, s)), ROOT, bias=.14)
        for x, z, e in ((3.2, 1.4, 0), (1., -2.6, .4), (1.8, 4., .2)): q.clay(q.line([(11. * L, -6.2, 1.2), (11.2 * L + x * .6, -8.2, 1.2 + z * .6), (11.2 * L + x, -11.2 + e, 1.2 + z)], 1.2, .45), ROOT, bias=.14)
        for x, y0, z, X1, Y1, Z1 in ((4.6, 3.4, .4, 5.4, 7.4, -2.6), (8.8, -.4, .8, 12., 1.8, 2.8), (6.4, 1.2, .4, 6.2, -2.4, 3.8)): q.clay(q.cap((x * L, y0, z), (X1 * L, Y1, Z1), 1., .4), ROOT, bias=.10)          # 잔뿌리
        both(P, n, q)
    return P

# ---- 너구리
PELT = [0x14100e, 0x272019, 0x40352a, 0x5e4e3c, 0x80694f, 0xa58d6b]; SOCK = [0x0d0b0b, 0x191514, 0x292220, 0x3d3330, 0x564842]; PALE = [0x5d5140, 0x86785d, 0xb0a17f, 0xd6c9a4, 0xefe6c8]; MUZZLE = [0x3a3129, 0x5b4d3f, 0x7f6e59, 0xa39177]; NOSE = [0x0c0a0c, 0x1d181b, 0x3b3338]; CORD = [0x4a1216, 0x7a1d20, 0xa83028]
def coat(v, m, share=.10, along=4.):
    """거친 털의 결: 겉칸을 앞뒤로 짧은 줄로 나눠 밝고 어둡게, 끝이 검은 겉털이 드문드문"""
    s = v.shell(v.on) & m; k = hsh(np.floor(v.X / 1.6), np.floor((v.Y + v.Z * .35) / 1.8), np.floor(v.Z / along), 3); v.nudge(s & (k < share), -2); v.nudge(s & (k > 1 - share), 1)
# ---- 산대놀이의 탈
JUTO = [0x260b09, 0x471511, 0x6c2119, 0x913325, 0xb34a33, 0xcf6a4a]; BUN = [0x6f6657, 0x9b917c, 0xc4b9a0, 0xe0d7bf, 0xf2ecd9]; MEOK = [0x120e0e, 0x231b19, 0x382b27, 0x503e37, 0x6c564b]; NOK = [0x141a1c, 0x253036, 0x3b4b50, 0x566a6c, 0x768b88, 0x9cada3]; HEUK = [0x5c4a30, 0x86704a, 0xb09a6a]; HWANG = [0x5a4528, 0x836539, 0xab8850, 0xcfae73, 0xe8cf9b]; GEUM = [0x6e4512, 0x9c681c, 0xc98f2c, 0xe8b548]; YEON = [0x5e1416, 0x8f2220, 0xbd3a2e, 0xd95c46]; HEMPY = [0x2a2018, 0x45362a, 0x67533f, 0x8a7257]
def tal(kind, s=7., seed=3, chip=0, lit=False, cord=True):
    """탈 하나 (원점: 얼굴 뒤 한가운데, 앞이 +z). kind mal 말뚝이, gak 각시, om 옴중, yang 양반. s 반 너비(칸). chip 이면 한 귀퉁이가 깨져 나갔고, lit 이면 눈구멍과 입에서 불빛이 샌다"""
    W0, H0 = int(s * 1.5) + 4, int(s * 1.7) + 4; v = Vox((-W0, -H0, -int(s * .5) - 3), (W0, H0, int(s * 1.7) + 4), seed); x, y = v.X[:, :, 0] / s, v.Y[:, :, 0] / s; u = np.abs(x); h = np.zeros(x.shape); k = 7. / s
    def ridge(pts, r0, r1, H, X=u):
        n = len(pts) - 1
        for i in range(n): (x0, y0), (x1, y1) = pts[i], pts[i + 1]; dx, dy = x1 - x0, y1 - y0; t = np.clip(((X - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy), 0, 1); q = np.hypot(X - x0 - t * dx, y - y0 - t * dy); R = r0 + (r1 - r0) * (i + t) / n; np.maximum(h, H * np.sqrt(np.clip(1 - (q / R) ** 2, 0, 1)), out=h)
    def bump(x0, y0, rx, ry, H, X=u): np.maximum(h, H * np.sqrt(np.clip(1 - ((X - x0) / rx) ** 2 - ((y - y0) / ry) ** 2, 0, 1)), out=h)
    slant = lambda cx, cy, a, rx, ry, X=u: (((X - cx) * np.cos(a) + (y - cy) * np.sin(a)) / rx) ** 2 + ((-(X - cx) * np.sin(a) + (y - cy) * np.cos(a)) / ry) ** 2
    chin = dict(mal=.06, gak=.20, om=.10, yang=.16)[kind]; tall = dict(mal=1.26, gak=1.26, om=1.16, yang=1.34)[kind]; ok = (u / (1 - chin * np.clip(-y, 0, 2))) ** 2.5 + np.abs(y / tall) ** 2.5 < 1; dome = .62 * np.sqrt(np.clip(1 - .74 * u ** 2 - .46 * (y / tall) ** 2, 0, 1)); ink = np.zeros(x.shape, bool); red = ink.copy(); pale = ink.copy(); gold = ink.copy(); hair = ink.copy()
    if kind == 'mal': ridge([(0, .46), (0, .02)], .17, .24, .46); bump(0, -.06, .30, .24, .62); bump(.24, -.10, .16, .14, .44); ridge([(.14, .44), (.48, .66), (.90, .58)], .17, .11, .34); bump(.60, -.14, .28, .30, .26); ridge([(0, -.44), (.40, -.50), (.60, -.72)], .11, .08, .22); ridge([(0, -.98), (.34, -.94), (.56, -.76)], .12, .08, .24); eye = slant(.46, .24, .36, .29, .15); mouth = slant(0, -.70, 0, .47, .16); bumps = ((0, .92, .17), (.44, .96, .13), (-.52, .90, .15), (.74, -.62, .13), (-.72, .10, .11)); ink = (np.abs(slant(.52, .62, .18, .42, .14)) < 1); pale = (eye < 2.1) & (eye > 1); gold = np.zeros(x.shape, bool)
    elif kind == 'gak': ridge([(0, .34), (0, -.06)], .09, .13, .20); bump(0, -.10, .17, .13, .28); ridge([(.16, .46), (.50, .60), (.78, .44)], .07, .05, .06); bump(.52, -.20, .30, .26, .10); ridge([(0, -.50), (.20, -.52)], .09, .06, .14); eye = slant(.42, .22, -.24, .27, .075); mouth = slant(.02, -.58, -.10, .17, .07, x); bumps = (); ink = slant(.47, .53, .30, .28, .05) < 1; red = (np.hypot(u - .58, y + .26) < .17) | (np.hypot(x, y - .70) < .13) | (slant(0, -.57, 0, .25, .13) < 1); hair = (y > .86 + .30 * u - .5 * (u < .05)) | (u > .84) & (y > .1)
    elif kind == 'om': ridge([(0, .40), (0, 0)], .15, .22, .30); bump(0, -.08, .30, .20, .42); ridge([(.12, .34), (.44, .46), (.84, .36)], .14, .10, .30); bump(.58, -.24, .30, .26, .22); ridge([(0, -.40), (.46, -.52)], .11, .09, .22); ridge([(0, -.90), (.44, -.72)], .11, .08, .20); eye = slant(.44, .16, .28, .25, .13); mouth = slant(0, -.64, 0, .42, .13); bumps = tuple((.9 * np.sin(i * 2.4) * (.35 + .6 * hsh(i * 1., 2., 1.)), 1. * np.cos(i * 2.4) * (.5 + .45 * hsh(i * 1., 5., 1.)), .09 + .05 * hsh(i * 1., 8., 1.)) for i in range(13)); pale = (eye < 2.) & (eye > 1); red = (mouth < 2.2) & (mouth > 1)
    else: ridge([(0, .44), (0, -.02)], .12, .18, .34); bump(.02, -.08, .24, .18, .46); ridge([(.12, .50), (.46, .60), (.86, .34)], .11, .08, .20); bump(.56, -.12, .28, .30, .18); ridge([(.10, -.34), (.54, -.46), (.72, -.78)], .09, .07, .16); eye = slant(.45, .24, -.42, .28, .085); mouth = slant(0, -.64, 0, .40, .10) * 1.; split = (np.abs(x - .14) < .055 + .05 * (y + .52)) & (y < -.18) & (y > -.64); mouth = np.where(split, 0, mouth); bumps = ((-.60, .74, .10),); ink = slant(.50, .55, -.34, .40, .07) < 1; red = (mouth < 2.4) & (mouth > 1) | (np.hypot(u - .60, y + .16) < .15) & (x < 0)
    for bx, by, r in bumps: bump(bx, by, r, r, .22, x); q = np.hypot(x - bx, y - by) < r * .55; gold |= q if kind != 'om' else q & False; pale |= q if kind == 'om' else q & False
    hole = ((eye < 1) | (mouth < 1)) & ok; top = (dome + h) * s; back = dome * s - max(1.6, .20 * s)
    if chip: ok &= ~((x * chip > .30) & (y > 1.16 - .78 * (x * chip - .30) + .07 * np.sin(x * 15)))
    body = ok[..., None] & (v.Z < top[..., None]) & (v.Z > back[..., None]) & ~hole[..., None]; base = dict(mal=JUTO, gak=BUN, om=NOK, yang=HWANG)[kind]; v.clay(body, base, bias=-.02, deep=1.15, blot=.20, grain=.05, gloss=.18); lay = lambda m, cols, **o: v.clay(body & m[..., None], cols, only=True, **o); lay(pale, HEUK if kind == 'om' else BUN, bias=.06, blot=.14); lay(red, MEOK if kind == 'om' else YEON, bias=.0, blot=.16); lay(gold, GEUM, bias=.12, gloss=.5); lay(ink | hair, MEOK, bias=-.06 + .06 * (kind == 'om'))
    worn = (v.soft > .78) & body; v.clay(worn, HEMPY, only=True, bias=.06); crack = np.abs(x + .22 * np.sin(y * 6.) - .34 * (1 if seed % 2 else -1) - .18 * y) < .5 / s; crack &= (y > .10) if seed % 3 else (y < -.02); v.nudge(body & crack[..., None], -4); rim = ok & ~nd.binary_erosion(ok, iterations=1); v.nudge(body & rim[..., None], -1)          # 벗겨진 칠, 금
    v.finish(); pitx = nd.binary_dilation(hole, iterations=1) & ok & ~hole; v.c[body & pitx[..., None] & v.shell(v.on)] *= .62
    floor = hole[..., None] & (v.Z < (back + 1.2)[..., None]) & (v.Z > (back - .8)[..., None]); v.on |= floor; v.kind[floor] = 0; v.s[floor] = 0
    if lit: d = np.minimum(eye, mouth * 1.)[..., None] * np.ones(v.n); v.c[floor] = rgb(GLOW['y'][0]); v.g[floor] = .7; q = floor & (d < .62); v.c[q] = rgb(GLOW['w'][0]); v.g[q] = .9; q = floor & (d < .30); v.c[q] = rgb(0xffffff); v.g[q] = 1.
    else: v.c[floor] = rgb(0x0b0708); v.g[floor] = 0
    if cord: v.done = False; [v.clay(v.line([(s0 * s * .92, .16 * s, 0), (s0 * s * 1.06, .06 * s, -s * .30), (s0 * s * .96, -.02 * s, -s * .50 - 2)], max(.8, .09 * s)), CORD, bias=.1) for s0 in (1, -1)]; v.finish()
    return v
def tanuki():
    """너구리 (몸통의 원점: 땅에서 13칸). 등의 털을 곤두세운 굶주린 들짐승. 검은 눈테 속에서 눈만 희게 타고, 버려진 산대놀이의 탈을 비스듬히 걸쳤다"""
    P = {}; v = Vox((-18, -14, -24), (18, 30, 24), 7); m = v.ell((0, 1.6, -7), (10.4, 10.2, 11.4), 2.2) | v.ell((0, 4.6, 4), (10.2, 9.8, 10.6), 2.2) | v.ell((0, 6.2, 11), (7.6, 7.6, 7.)); v.clay(m, PELT, bias=-.02, blot=.16, grain=.05); under = m & (v.Y < -3.4 + .02 * v.Z); v.clay(under, SOCK, only=True, bias=.0); coat(v, m & ~under)
    for z, y, h, back in ((-15, 8.4, 5, 7), (-10, 10.6, 7, 8), (-5, 12.2, 9, 8), (0, 13.4, 10.5, 8), (5, 13.6, 10, 8), (10, 12.4, 8, 7)):          # 등줄기를 따라 곤두선 검은 털
        for x in (0, 3.8, -3.8, 7.2, -7.2): j = hsh(x * 1., z * 1., 3.); spike(v, (x, y - .09 * x * x - 1.6, z), (x * 1.7, y + h * (1 - .05 * abs(x)) + 2 * j - .22 * x * x * .4, z - back - 2 * j), 2.5, PELT if abs(x) > 6 else SOCK, (0, 1., 0), bias=.06 if abs(x) > 6 else .10)
    for s in (1, -1):
        for y, z, L0 in ((1, 8, 8), (-3, 5, 7), (-2, -5, 8), (2, -10, 8), (-5, -9, 6)): spike(v, (s * 8.6, y, z), (s * 11.6, y - 5.4, z - L0), 2.7, PELT, bias=.0)          # 옆구리로 늘어진 거친 털
    v.finish(); P['body'] = v
    # 머리 (원점: 목)
    v = Vox((-19, -15, -12), (19, 17, 24), 5); skull = v.ell((0, 1.6, 1.4), (9.6, 8.2, 8.8), 2.3); ruff = np.zeros(v.n, bool)
    for s in (1, -1): ruff |= v.ell((s * 8.2, -1.6, .6), (6.4, 6., 5.4), 2.)
    snout = v.cap((0, -1.4, 7), (0, -3., 16.4), 5.1, 3.1, .86); m = skull | ruff | snout; v.clay(m, PELT, bias=.06, blot=.14, grain=.05); coat(v, skull | ruff, .09, 3.)
    for s in (1, -1):
        for y, z, L0, drop in ((2.4, 1., 7., 1.), (-1., 1.8, 8.4, 3.), (-4.6, 2.4, 7.4, 5.), (-7., 4., 4.6, 4.)): spike(v, (s * 11., y, z), (s * (12. + L0 * .62), y - drop, z - L0 * .8), 2.5, PELT, bias=.10)          # 뺨의 갈기
    band = m & (v.Y > 3.4 + .16 * np.abs(v.X)) & (v.Y < 8. + .10 * np.abs(v.X)) & (v.Z > -1) & (np.abs(v.X) > 1.5) & (np.abs(v.X) < 12); v.clay(band, PALE, only=True, bias=.0, blot=.12)          # 눈 위의 흰 띠
    for s in (1, -1): w = ((v.X - s * 5.4) / 6.2) ** 2 + ((v.Y - .6 + .34 * s * (v.X - s * 5.4)) / 4.4) ** 2 < 1; v.clay(m & w & (v.Z > 1), SOCK, only=True, bias=-.06); w2 = (np.abs(v.X - s * 9.4) < 3.2) & (v.Y < 0) & (v.Y > -7.6 + .3 * (np.abs(v.X) - 7)) & (v.Z > 0); v.clay(m & w2, SOCK, only=True, bias=.0)          # 검은 눈테가 뺨으로 흘러내린다
    v.clay(snout & (v.Z > 8.4), MUZZLE, only=True, bias=.06, blot=.12); v.clay(snout & (v.Z > 8.4) & (np.abs(v.X) < 1.4) & (v.Y > -1.6), SOCK, only=True, bias=.06)
    for k in range(3): v.nudge(snout & (np.abs(v.Z - 8.6 - 2.3 * k - .25 * np.abs(v.X)) < .55) & (v.Y > -2.8), -2)          # 으르렁대며 접힌 콧등
    for s in (1, -1): v.clay(v.cap((s * 1.4, 2.2, 11.), (s * 9.2, 7., 4.4), 2.1, 1.5), SOCK, bias=.16)          # 내리꽂힌 눈두덩
    v.clay(v.ell((0, -1.6, 18.8), (2.6, 2., 2.)), NOSE, bias=.16, gloss=.6); v.cut((v.Y < -5.2 + .0 * v.Z) & (v.Z > 5.6)); lip = m & (v.Y < -3.4) & (v.Y > -5.4) & (v.Z > 6.6); v.clay(lip, GUM, only=True, bias=.16)
    eye = ['##      ', '#####   ', '####### ', ' #######', '   #### ']; pit(v, -5.4, 1.6, eye, 2); pit(v, 5.4, 1.6, eye, 2, flip=True)
    for s in (1, -1): tooth(v, (s * 2.5, -3.8, 15.6), (s * 2.3, -11.2, 16.4), 1.6, IRON, .35); [tooth(v, (s * x, -4.2, z), (s * x * .98, -4.2 - L0, z + .3), .95, PALE, .4) for x, z, L0 in ((.9, 17.6, 2.6), (3.6, 13., 3.), (4.1, 10.6, 3.6), (4.5, 8.4, 2.8))]          # 송곳니는 쇠로 굳었다
    v.finish(); P['head'] = v
    def look(rows): e = patch(v, rows, -5.4, 1.6, GLOW, flat=3); return add(e, v, rows, 5.4, 1.6, GLOW, flat=3, flip=True)
    P['eyes'] = look(['r       ', 'yyr     ', ' wWwr   ', '  ywWw  ', '    yy  ']); P['brow'] = look(['yy      ', 'wWwy    ', 'ywWWwy  ', '  wWWWw ', '    ywy ']); P['shut'] = look(['        ', 'r       ', ' ryr    ', '   rryy ', '        '])
    q = Vox((-8, -11, -5), (8, 8, 17), 5); m = q.cap((0, -1.8, 0), (0, -3.8, 11.6), 4.6, 2.5, .8); q.clay(m, MUZZLE, bias=-.10, blot=.14); q.clay(m & (q.Y > -2.4 - .12 * q.Z), GUM, bias=.12, only=True); q.clay(q.cap((0, -1.6, 3.), (0, -2.4, 10.6), 1.7, 1.4, .5), [0x6a2a34, 0x93414a, 0xb55d60], bias=.1)          # 늘어진 혀
    for s in (1, -1): tooth(q, (s * 2.2, -3., 11.4), (s * 2.2, 3.2, 12.4), 1.35, IRON, .35); [tooth(q, (s * x, -2.6, z), (s * x, .2, z + .2), .9, PALE, .4) for x, z in ((3., 8.6), (3.5, 6.))]
    for x, z in ((0, 8.6), (2.2, 5.6), (-2.2, 6)): spike(q, (x, -4.6, z), (x * 1.3, -9.4, z - 3.4), 1.5, PELT, bias=.04)
    P['jaw'] = q          # 아래턱 (원점: 턱 관절)
    v = Vox((-7, -3, -5), (7, 12, 5), 6); d = np.hypot(v.X / 4.6, (v.Y - 4.) / 5.4); m = (d < 1) & (np.abs(v.Z + 1.2 * (1 - d)) < 1.6) & ~(np.hypot(v.X - 4., v.Y - 7.4) < 1.9); v.clay(m, SOCK, bias=.10); v.clay(m & (d < .62) & (v.Z > -1), MUZZLE, bias=-.10, deep=.6, only=True); both(P, 'ear', v)
    v = Vox((-10, -9, -24), (10, 10, 5), 3); m = v.cap((0, 0, 0), (0, 0, -17), 4.4, 7.); v.clay(m, PELT, bias=.0, blot=.14); coat(v, m, .12, 5.)
    for i in range(9): t = i * .698; z = -8 - 7 * (i % 2); spike(v, (np.sin(t) * 5., np.cos(t) * 5., z), (np.sin(t) * 9., np.cos(t) * 8.6, z - 8), 2.4, PELT, bias=.06)
    P['tail1'] = v; v = Vox((-11, -11, -30), (11, 11, 6), 4); m = v.cap((0, 0, 1), (0, 0, -9), 7., 7.6) | v.cap((0, 0, -9), (0, 0, -24), 7.4, 1.2); v.clay(m, PELT, bias=.0, blot=.14); dark = m & (v.Z < -9 + 2.2 * np.sin(np.arctan2(v.X, v.Y) * 4)); v.clay(dark, SOCK, only=True, bias=.06); coat(v, m, .12, 5.)
    for i in range(9): t = i * .698 + .3; z = -4 - 6 * (i % 2); spike(v, (np.sin(t) * 5.6, np.cos(t) * 5.6, z), (np.sin(t) * 9.6, np.cos(t) * 9.2, z - 8), 2.4, SOCK if i % 2 else PELT, bias=.08)
    P['tail2'] = v          # 끝이 검고 털이 곤두선 굵은 꼬리 (줄무늬는 없다: 우리 너구리)
    v = Vox((-8, -15, -9), (9, 8, 13), 4); v.clay(v.ell((0, -1., -.6), (5.4, 7., 6.8)), PELT, bias=-.02, blot=.16); v.clay(v.cap((0, -5, -2.8), (0, -11.2, -2.2), 2.9, 2.), SOCK, bias=.04); v.clay(v.cap((0, -11.6, -2.2), (0, -11.8, 4.6), 2.2, 2.3) & (v.Y > -13), SOCK, bias=.08)
    for x in (-2.1, 0, 2.1): tooth(v, (x, -11.4, 5.2), (x * 1.4, -12.6, 9.6), 1.05, IRON, .4)
    both(P, 'hind', v); v = Vox((-8, -16, -7), (8, 7, 13), 4); v.clay(v.cap((0, 0, 0), (.4, -6.2, -1.2), 4., 2.7), PELT, bias=.0); v.clay(v.cap((.4, -5.6, -1.2), (0, -11.4, 1.), 2.6, 2.1), SOCK, bias=.06); v.clay(v.ell((0, -11.9, 2.2), (3.1, 1.9, 3.4)) & (v.Y > -13), SOCK, bias=.10)
    for x in (-2.4, 0, 2.4): tooth(v, (x, -11.4, 4.4), (x * 1.5, -12.8, 10.), 1.15, IRON, .4)
    both(P, 'fore', v); P['talA'], P['talB'], P['talC'] = tal('mal', 7.2, 3, 1), tal('gak', 7., 4, -1), tal('om', 7.2, 5, 0)          # 머리 위로 밀어 올린 탈
    import canes, things; P['guiseA'] = things.jar(24, 11.5, True); P['guiseB'] = canes.rocks('b'); P['guiseC'] = things.logs(); return P          # 둔갑한 모습: 이 골짜기에 널린 것과 똑같다

# ---- 둔갑 너구리
GRIZ = [0x0f0c0b, 0x1e1814, 0x322921, 0x4b3e31, 0x675541, 0x8a7459]; ROBE = [0x0c0e15, 0x151925, 0x212939, 0x313d53, 0x46546b]; WINE = [0x2b0b0d, 0x4d1417, 0x742022, 0x98342c]; HAN = [0x4c483f, 0x777061, 0xa39b88, 0xcac2ad, 0xe6dfcb]; STRAW = [0x3a2814, 0x5c4220, 0x836032, 0xa98349, 0xcba768]; BRASS = [0x5a3f12, 0x8a641f, 0xbb8f34, 0xe6c463]; CANE = [0x2f3018, 0x4f4d26, 0x757038, 0x9c9450, 0xc0b671]
FIVE5 = ([0x16283f, 0x24405f, 0x38608a, 0x5782a8], [0x5a1214, 0x85201e, 0xb0372b, 0xcb5a45], [0x7a5615, 0xa87a22, 0xd09f38, 0xe4bf62], HAN, [0x12100f, 0x211d1b, 0x352f2c, 0x4a423d])          # 오방색: 청 적 황 백 흑
def ang(v): return np.arctan2(v.X, v.Z)
def teeth(a, n): return np.abs(((a / 6.28318 + 2) * n) % 1 - .5) * 2
def strip(v, p, L, W, a, cols, seed=1, sway=0., out=0.):
    """매달린 헝겊 한 가닥. p 매인 곳, a 바라보는 쪽, sway 옆으로 흐르는 만큼, out 밖으로 들리는 만큼. 끝이 갈라졌다"""
    c, s = np.cos(a), np.sin(a); u = (v.X - p[0]) * c - (v.Z - p[2]) * s; n = (v.X - p[0]) * s + (v.Z - p[2]) * c; t = (p[1] - v.Y) / L; q = np.clip(t, 0, 1); u = u - sway * q ** 1.6 - .9 * np.sin(q * 5 + seed); n = n - out * q ** 1.5 - .8 * np.sin(q * 6.4 + seed * 2.); m = (t > 0) & (t < 1 - .20 * teeth(u * .9 + seed, .9)) & (np.abs(u) < W * (1 - .18 * q)) & (np.abs(n) < .95); m &= ~(hsh(np.floor(u / 2.2 + 20), np.floor(t * L / 2.6), seed * 1.) < .10 * q); v.clay(m, cols, bias=.02, blot=.22); v.nudge(m & (np.abs(np.abs(u) - W * .5) < .5), -1); return m
def rope_(v, m, k=1.): v.clay(m, STRAW, bias=.04, blot=.12); v.nudge(m & (((v.X + v.Y * 1.5 + v.Z + 300) * k) % 4.6 < 1.5), -2)
def scalp(k=1.55):
    """탈을 썼을 때의 머리 (원점: 목): 주둥이를 뺀 뒤통수와 갈기"""
    v = Vox((-31, -24, -24), (31, 32, 22), 5); m = v.ell((0, 3, 1), (14.4, 13., 12.6), 2.2); v.clay(m, SOCK, bias=.04, blot=.14); coat(v, m)
    for i in range(20):
        t = i * 6.28318 / 20; e = np.array([np.sin(t), np.cos(t), 0]); j = hsh(i * 1., 7.); p0 = np.array([0, 2, 1]) + e * np.array([12.5, 11.5, 0]); spike(v, p0, p0 + e * (10 + 4 * j) + np.array([0, -3, -8 - 4 * j]), 3.4, GRIZ if i % 3 else SOCK, (0, 1, 0), bias=.08)
    for z, h in ((-9, 9), (-4, 11), (2, 10)):
        for x in (0, 4, -4, 8, -8): spike(v, (x, 13 - .08 * x * x, z), (x * 1.5, 14 + h - .5 * abs(x), z - 8), 3., SOCK, (0, 1.4, 0), bias=.10)
    v.finish(); return v
def muzzle(k=1.55):
    """맨얼굴 (원점: 목). 너구리의 얼굴을 키우고, 귀를 찢고, 흉터를 냈다"""
    v = Vox((-31, -24, -20), (31, 30, 40), 5); X, Y, Z = v.X / k, v.Y / k, v.Z / k; L = lambda c, r, p=2.: v.ell(tuple(np.array(c) * k), tuple(np.array(r) * k), p); C = lambda a, b, r0, r1, f=1.: v.cap(tuple(np.array(a) * k), tuple(np.array(b) * k), r0 * k, r1 * k, f); T = lambda a, b, r, cols, tip=.35: tooth(v, tuple(np.array(a) * k), tuple(np.array(b) * k), r * k, cols, tip)
    skull = L((0, 1.6, 1.4), (9.6, 8.2, 8.8), 2.3); ruff = np.zeros(v.n, bool)
    for s in (1, -1): ruff |= L((s * 8.2, -1.6, .6), (6.4, 6.2, 5.6))
    snout = C((0, -1.2, 7), (0, -3., 17.4), 5.2, 3.3, .86); m = skull | ruff | snout; v.clay(m, GRIZ, bias=.06, blot=.14, grain=.05); coat(v, skull | ruff, .09, 4.)
    for s in (1, -1):
        for y, z, L0, drop in ((4.4, .4, 6., -2.), (2.2, 1., 7.4, .6), (-.6, 1.8, 9., 2.6), (-3.6, 2.4, 9.4, 4.8), (-6.2, 3., 7.4, 5.6), (-8., 5., 5., 4.6)): spike(v, (s * 11. * k, y * k, z * k), (s * (12. + L0 * .66) * k, (y - drop) * k, (z - L0 * .8) * k), 3.1, GRIZ, bias=.10)
    for z, h in ((-7, 7), (-3, 8.4), (1, 7.6), (4.4, 5.4)):
        for x in (0, 2.6, -2.6, 5., -5.): spike(v, (x * k, (8.2 - .06 * x * x) * k, z * k), (x * 1.5 * k, (8.6 + h - .5 * abs(x)) * k, (z - 6) * k), 2.9, SOCK, (0, 1.4, 0), bias=.10)          # 정수리의 갈기
    band = m & (Y > 3.4 + .16 * np.abs(X)) & (Y < 7.6 + .10 * np.abs(X)) & (Z > -1) & (np.abs(X) > 1.9) & (np.abs(X) < 12); v.clay(band, PALE, only=True, bias=-.06, blot=.14)
    for s in (1, -1): w = ((X - s * 5.4) / 6.2) ** 2 + ((Y - .6 + .34 * s * (X - s * 5.4)) / 4.4) ** 2 < 1; v.clay(m & w & (Z > 1), SOCK, only=True, bias=-.08); v.clay(m & (np.abs(X - s * 9.4) < 3.2) & (Y < 0) & (Y > -7.6 + .3 * (np.abs(X) - 7)) & (Z > 0), SOCK, only=True, bias=-.02)
    v.clay(snout & (Z > 8.4), MUZZLE, only=True, bias=.02, blot=.14); v.clay(snout & (Z > 8.4) & (np.abs(X) < 1.5) & (Y > -1.6), SOCK, only=True, bias=.04)
    for j in range(4): v.nudge(snout & (np.abs(Z - 8.4 - 2. * j - .28 * np.abs(X)) < .36) & (Y > -2.8), -3)
    for s in (1, -1): v.clay(C((s * 1.4, 2.2, 11.2), (s * 9.4, 7.2, 4.4), 2.1, 1.5), SOCK, bias=.14)
    v.nudge(m & (np.abs(X + 6.4 + .34 * (Y - 2)) < .42) & (Y > -5) & (Y < 9), 3)          # 눈을 가로지른 흉터
    v.clay(L((0, -1.5, 19.6), (2.7, 2.1, 2.1)), NOSE, bias=.16, gloss=.6); v.cut((Y < -5.2) & (Z > 5.6)); lip = m & (Y < -3.5) & (Y > -5.4) & (Z > 6.6); v.clay(lip, GUM, only=True, bias=.14)
    eye = ['##          ', '#####       ', '########    ', '##########  ', ' ###########', '  ##########', '    ######  ', '      ##    ']; pit(v, -5.4 * k, 1.5 * k, eye, 3); pit(v, 5.4 * k, 1.5 * k, eye, 3, flip=True); v0 = bare(v)
    for s in (1, -1): T((s * 2.6, -3.6, 16.4), (s * 2.5, -12.4, 17.2), 1.55, IRON); [T((s * x, -4.2, z), (s * x * .98, -4.2 - L0, z + .3), .9, PALE, .4) for x, z, L0 in ((.9, 18.6, 2.4), (3.6, 13.8, 3.2), (4.1, 11.4, 4.), (4.5, 9., 3.))]
    v.done = False; v.finish()
    def look(rows): e = patch(v0, rows, -5.4 * k, 1.5 * k, GLOW, flat=3); return add(e, v0, rows, 5.4 * k, 1.5 * k, GLOW, flat=3, flip=True)
    return v, look(['r           ', 'yyr         ', 'rwwyr       ', ' ywWwwyr    ', '  ywWWWwyr  ', '   rywWWWy  ', '     ryyr   ', '            ']), look(['yy          ', 'wWwyr       ', 'ywWWwwyr    ', ' wWWWWWwwyr ', ' ywWWWWWWWwy', '  rywWWWWWwy', '    ryywwy  ', '            ']), look(['            ', 'r           ', 'yyr         ', ' rwyyr      ', '   rywwyyr  ', '      ryyyr ', '            ', '            '])
def lion(s=17.):
    """사자탈 (원점: 얼굴 뒤 한가운데). 부리부리한 눈, 벌어진 코, 아래턱은 따로 딱딱거린다. 오색 갈기"""
    P = {}; v = Vox((-26, -16, -10), (26, 30, 30), 9); x, y = v.X[:, :, 0] / s, v.Y[:, :, 0] / s; u = np.abs(x); h = np.zeros(x.shape)
    def bump(x0, y0, rx, ry, H): np.maximum(h, H * np.sqrt(np.clip(1 - ((u - x0) / rx) ** 2 - ((y - y0) / ry) ** 2, 0, 1)), out=h)
    def ridge(pts, r0, r1, H):
        n = len(pts) - 1
        for i in range(n): (x0, y0), (x1, y1) = pts[i], pts[i + 1]; dx, dy = x1 - x0, y1 - y0; t = np.clip(((u - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy), 0, 1); q = np.hypot(u - x0 - t * dx, y - y0 - t * dy); R = r0 + (r1 - r0) * (i + t) / n; np.maximum(h, H * np.sqrt(np.clip(1 - (q / R) ** 2, 0, 1)), out=h)
    ok = (u / 1.16) ** 2.6 + np.abs((y - .42) / 1.05) ** 2.6 < 1; dome = .60 * np.sqrt(np.clip(1 - .55 * u ** 2 - .5 * (y - .42) ** 2, 0, 1)); bump(0, .02, .34, .24, .74); bump(.30, -.04, .20, .18, .58); ridge([(0, .62), (0, .10)], .15, .24, .44); ridge([(.10, .66), (.50, .88), (1.04, 1.02)], .19, .12, .62); ridge([(.52, .96), (.66, 1.24)], .13, .05, .26); ridge([(.90, .92), (1.06, 1.16)], .12, .05, .22); bump(.72, .08, .30, .26, .30); ridge([(0, -.28), (.50, -.30), (.96, -.10)], .14, .10, .40)
    q = np.hypot((u - .50) / .30, (y - .54) / .25); ball = q < 1; bump(.50, .54, .30, .25, .46); hole = np.hypot((u - .24) / .09, (y + .06) / .07) < 1; cut = y < -.34 + .16 * u ** 2; top = (dome + h) * s; back = dome * s - 4; body = (ok & ~cut)[..., None] & (v.Z < top[..., None]) & (v.Z > back[..., None])
    GOLDEN = [0x4a2a0c, 0x774716, 0xa46a24, 0xc98f3a, 0xe6b962]; v.clay(body, GOLDEN, bias=-.02, deep=1.15, blot=.18, gloss=.2); lay = lambda m, cols, **o: v.clay(body & m[..., None], cols, only=True, **o); lay(q < 1.36, MEOK, bias=-.10); lay(ball, GEUM, bias=-.16, gloss=.4); lay((q < .74), MEOK, bias=-.14); lay((h > .24) & (y > .62 + .22 * u) & (u > .08), FIVE5[0], bias=.04); lay((y < -.16 + .2 * u ** 2) & (u < 1.), WINE, bias=.06); lay((np.hypot(u - .30, y + .02) < .30) & (y < .2), WINE, bias=.10); v.clay(body & (v.soft > .80), HEMPY, only=True, bias=.06); v.finish(); v0 = bare(v)
    z = lambda X0, Y0: (front(v0, X0, Y0) or 0) + v.lo[2]
    for a, b in ((1, .50), (-1, .50)):          # 눈알 속의 불
        rows = ['          ', 'rr        ', 'yyyr      ', 'rwWwyr    ', ' ywWWWwyr ', '  rywWWwy ', '     yyr  ']; add(v, v0, rows, a * .49 * s, .50 * s, GLOW, flat=2, flip=a > 0)
    for i in range(7): X0 = (i - 3) * 4.3; tooth(v, (X0, -5.4 + .008 * X0 * X0, z(X0, -3.) - 2.2), (X0, -11. - (2.4 if i in (1, 5) else 0) + .008 * X0 * X0, z(X0, -3.) - 1.4), 1.75, PALE, .5)
    v.done = False; v.finish(); P['lion'] = v
    q = Vox((-23, -18, -4), (23, 7, 30), 9); f = np.clip(1 - (q.X / 19.5) ** 2, 0, 1) ** .5; lipz = 8 + 15.5 * f; m = (np.abs(q.X) < 19) & (q.Z < lipz) & (q.Z > lipz - 4.4) & (q.Y < -1.5) & (q.Y > -11.5 - 3. * f) | (np.abs(q.X) < 18) & (q.Z < lipz - 2) & (q.Z > 2) & (q.Y < -8.5 - 2.5 * f) & (q.Y > -11.5 - 3. * f); q.clay(m, GOLDEN, bias=-.06, deep=1.1, blot=.18, gloss=.2); q.clay(m & (q.Y > -4.4), WINE, only=True, bias=.10); q.clay(q.ell((0, -6.4, 11), (8.4, 2.2, 10.)), WINE, bias=.16)
    for i in range(6): X0 = (i - 2.5) * 5.2; z0 = 8 + 15.5 * np.sqrt(max(0, 1 - (X0 / 19.5) ** 2)) - 2.2; tooth(q, (X0, -2.2, z0), (X0, 3.4 + (1.8 if i in (0, 5) else 0), z0 + .6), 1.7, PALE, .5)
    for i in range(7): X0 = (i - 3) * 4.; spike(q, (X0, -12, 8 + 12 * np.sqrt(max(0, 1 - (X0 / 19.5) ** 2))), (X0 * 1.1, -17.6, 6 + 11 * np.sqrt(max(0, 1 - (X0 / 19.5) ** 2))), 2.4, HAN, bias=.0)
    P['lionJaw'] = q; w = Vox((-44, -36, -44), (44, 48, 14), 4); r = np.random.default_rng(5)
    for j, (R, n, back, L0) in enumerate(((17.5, 17, -2, 15), (17., 15, -11, 19), (14., 12, -21, 20))):
        for i in range(n):
            t = (i + .5 * (j % 2)) * 6.28318 / n; e = np.array([np.sin(t) * 1.08, np.cos(t)]); hue = (3, 2, 3, 0, 3, 1, 3, 2, 3, 4)[(i * 3 + j) % 10]; g = L0 * (.84 + .36 * r.random()); a0 = np.array([e[0] * R, e[1] * R + 7, back]); spike(w, a0 - np.array([e[0] * 5, e[1] * 5, 0]), a0 + np.array([e[0] * g, e[1] * g - 3. * abs(e[0]), -g * .62]), 4.6, FIVE5[hue], (e[0] * 2, e[1] * 2, 3.), bias=.06, blot=.05, grain=.02)
    w.clay(w.ell((0, 7, -14), (17, 17, 17)), HAN, bias=-.20, blot=.2); P['mane'] = w; return P
def tanuki2():
    """둔갑 너구리 (원점: 땅). 산대놀이패의 너덜한 장삼을 걸치고 대나무 틀에 탈을 지고 다니는 큰 너구리. 탈을 바꿔 쓸 때마다 몸짓이 바뀐다.
    골반의 원점은 땅에서 36칸. 맨얼굴의 눈과 입속, 탈의 눈구멍에서 쇠의 불빛이 샌다"""
    P = {}; v = Vox((-27, -34, -27), (27, 14, 27), 5); a = ang(v); r = np.hypot(v.X, v.Z * 1.06); m = v.ell((0, -2, -1), (13.4, 11, 11.6), 2.3); v.clay(m, GRIZ, bias=-.06, blot=.14); coat(v, m)
    d = np.interp(v.Y, [-32, -18, -6, 4, 9], [22.5, 19.6, 16.6, 14.2, 13.2]); low = -31 + 13 * teeth(a + .4, 6) ** 1.2 + 5 * hsh(np.floor(a * 4.2), 3.); gap = np.abs(a - .10) < .10 + .013 * np.clip(2 - v.Y, 0, 40); k = (r < d + .9 * np.sin(a * 9)) & (r > d + .9 * np.sin(a * 9) - 2.3) & (v.Y > low) & (v.Y < 8) & ~gap; k &= ~(hsh(np.floor(a * 7), np.floor(v.Y / 3.4), 4.) < .10 * (v.Y < -8)); v.clay(k, ROBE, bias=.04, blot=.16); v.nudge(k & (np.sin(a * 9) < -.55), -1); v.nudge(k & (np.sin(a * 9) > .7), 1); v.clay(k & (v.Y < low + 3.4), WINE, only=True, bias=.0, blot=.2)          # 너덜한 장삼 자락
    for i, t in enumerate((-2.5, -1.9, -1.25, -.72, .72, 1.3, 1.95, 2.6)): z = 15.6; strip(v, (np.sin(t) * z, 5.5, np.cos(t) * z / 1.06), 19 + 5 * hsh(i * 1., 2.), 2.9, t, FIVE5[i % 5], i + 1, 1.4 * (-1) ** i, 5.)          # 허리에 두른 오방색 헝겊
    rope_(v, (np.abs(r - 15.4) < 2.3) & (np.abs(v.Y - 6 - .7 * np.sin(a * 2)) < 2.3)); rope_(v, v.ell((5.4, 5.4, 15.4), (3.4, 3., 2.8)) | v.cap((5, 4, 16), (3.4, -9, 17.4), 1.5, 1.1) | v.cap((6.6, 4, 16), (8.6, -6.4, 17), 1.5, 1.1))
    for x, y, z, q in ((-6.4, .8, 16.6, 2.6), (-10.6, .6, 14.2, 2.3), (-2.4, 1.4, 17.4, 2.2)): v.clay(v.ell((x, y, z), (q, q, q)), BRASS, bias=.08, gloss=.6); v.put(v.box(x - .6, x + .6, y - q, y - .4, z + q - 1.4, z + q + .4), [0x140d08])          # 방울
    v.finish(); P['hips'] = v
    # 윗몸 (원점: 허리)
    v = Vox((-31, -6, -28), (31, 48, 26), 7); a = ang(v); torso = v.ell((0, 11, 0), (14.6, 15., 12.), 2.2) | v.ell((0, 25, 3), (19., 14.4, 14.), 2.2) | v.ell((0, 35, 8), (11.5, 9., 10.)); v.clay(torso, GRIZ, bias=-.02, blot=.14, grain=.05); coat(v, torso); chest = torso & (v.Z > 3) & (np.abs(v.X) < 8.6 + .12 * v.Y); v.clay(chest, PALE, only=True, bias=-.20, blot=.20); coat(v, chest, .16)
    big = nd.binary_dilation(torso, iterations=2); cloth_ = big & ~torso & (v.Y > -3) & (v.Y < 37 - .10 * np.abs(v.X)) & ~((v.Z > 0) & (np.abs(v.X + 1.) < 3. + .27 * v.Y)) ; fold = np.sin(a * 10 + .12 * v.Y); v.clay(cloth_, ROBE, bias=.04, blot=.14); v.nudge(cloth_ & (fold > .7), 1); v.nudge(cloth_ & (fold < -.6), -1)
    edge = big & ~torso & (v.Z > 0) & (np.abs(np.abs(v.X + 1.) - 3.6 - .27 * v.Y) < 1.7) & (v.Y > -3) & (v.Y < 35); v.clay(edge, HAN, bias=-.02, blot=.24)          # 때 묻은 동정
    far = nd.binary_dilation(big, iterations=1) & ~torso; s0 = (v.X * .74 + v.Y * .67 - 15.6 + .04 * v.X * v.Z * .2); sash = far & (np.abs(s0) < 3.6) & (v.Y < 38) & (v.Y > -3); v.clay(sash, WINE, bias=.14, blot=.16); v.nudge(sash & (np.abs(np.abs(s0) - 2.7) < .5), -2); [v.clay(sash & (np.hypot(v.X - x, v.Y - y) < 1.9) & (v.Z > 0), GEUM, only=True, bias=.10, gloss=.5) for x, y in ((8.6, 14), (-3.4, 27))]          # 어깨에서 허리로 두른 붉은 가사
    for s in (1, -1): v.clay(v.ell((s * 17.5, 31, 3), (8.4, 7.6, 8.8), 2.3), ROBE, bias=.10, blot=.14)
    for i in range(22): t = i * 6.28318 / 22; e = np.array([np.sin(t), 0, np.cos(t)]); j = hsh(i * 1., 3.); p0 = np.array([0, 36.5, 7.5]) + e * np.array([10.5, 0, 9.]); spike(v, p0, p0 + e * (9.5 + 4 * j) + np.array([0, 2. - 7. * max(0, np.cos(t)) + 5. * max(0, -np.cos(t)), 0]), 3.6, GRIZ, (0, 1.6, 0), bias=.08)          # 목둘레의 갈기
    for y, z, h in ((12, -12, 7), (19, -13, 8), (26, -13, 9), (33, -8, 10)):
        for x in (0, 5, -5): spike(v, (x, y, z + 2), (x * 1.4, y + 4, z - h), 3.1, SOCK, (0, 1, 0), bias=.10)
    v.finish(); P['torso'] = v
    # 등에 진 대나무 틀 (원점: 윗몸에서 (0, 24, -15))
    v = Vox((-40, -30, -18), (40, 62, 12), 6)
    def pole(p, q, r0, node=9.): p, q = np.array(p, float), np.array(q, float); m = v.cap(p, q, r0, r0 * .86); v.clay(m, CANE, bias=.04, blot=.16); L0 = np.linalg.norm(q - p); w = (q - p) / L0; t = (v.X - p[0]) * w[0] + (v.Y - p[1]) * w[1] + (v.Z - p[2]) * w[2]; v.nudge(m & (np.abs((t + 60) % node - node / 2) < .6), -2); v.nudge(m & (np.abs((t + 61.2) % node - node / 2) < .6), 1)
    for s in (1, -1): pole((s * 7, -26, 2), (s * 23, 50, -6), 1.9, 11.); pole((s * 15, 14, -1), (s * 34, 38, -4), 1.3)
    pole((-20, 20, -2), (20, 20, -2), 1.6); pole((-27, 41, -5), (27, 41, -5), 1.6); pole((-12, -10, 1.6), (12, -10, 1.6), 1.6)
    for x, y, z in ((-16.6, 20, -2.6), (16.6, 20, -2.6), (-21, 41, -5), (21, 41, -5), (-10.4, -10, 1.4), (10.4, -10, 1.4)): rope_(v, v.ell((x, y, z), (3.1, 3., 3.1)), 1.2)
    for i, (x, y, z, L0) in enumerate(((-24, 50, -7, 21), (-21.6, 50, -6, 16), (24, 50, -7, 22), (21.4, 50, -6, 17), (-34, 38, -4, 15), (34, 38, -4, 16), (0, 41, -7, 13))): strip(v, (x, y, z), L0, 2.5, np.pi, FIVE5[i % 5], i + 3, (-1) ** i * 3., 6.)
    P['rack'] = v; small = lambda kind, j: tal(kind, 9.4, j, 0); P['hungA'] = small('yang', 3); P['hungB'] = small('om', 4); P['hungC'] = small('gak', 5)
    # 얼굴과 탈 (원점: 목)
    P['scalp'] = scalp(); P['head'], P['eyes'], P['brow'], P['shut'] = muzzle(); q = Vox((-13, -19, -8), (13, 12, 30), 5); k = 1.55; m = q.cap((0, -2.8, 0), (0, -6., 19.), 7.4, 4.2, .8); q.clay(m, MUZZLE, bias=-.14, blot=.14); q.clay(m & (q.Y > -3.8 - .12 * q.Z), GUM, bias=.12, only=True); q.clay(q.cap((0, -2.6, 5.), (0, -3.6, 18.), 2.6, 2.1, .5), [0x6a2a34, 0x93414a, 0xb55d60], bias=.1)
    for s in (1, -1): tooth(q, (s * 3.5, -4.8, 18.4), (s * 3.5, 6., 20.), 2.2, IRON, .35); [tooth(q, (s * x, -4.2, z), (s * x, .8, z + .3), 1.3, PALE, .4) for x, z in ((1.3, 20), (4.6, 14.4), (5.4, 10.4))]
    for x, z in ((0, 15), (3.2, 10), (-3.2, 11), (0, 7)): spike(q, (x, -7., z), (x * 1.3, -15.5, z - 5), 2.4, GRIZ, bias=.04)
    P['jaw'] = q; v = Vox((-11, -4, -7), (11, 19, 7), 6); d = np.hypot(v.X / 7., (v.Y - 6.4) / 8.4); m = (d < 1) & (np.abs(v.Z + 1.8 * (1 - d)) < 2.) & ~(np.hypot(v.X - 6.4, v.Y - 12) < 3.2) & ~(np.hypot(v.X + 1.4, v.Y - 15.4) < 2.2); v.clay(m, SOCK, bias=.10); v.clay(m & (d < .64) & (v.Z > -1.4), MUZZLE, bias=-.10, deep=.6, only=True); both(P, 'ear', v)
    P['mal'] = tal('mal', 14.5, 3, 0, True); P['gak'] = tal('gak', 14.2, 4, 0, True); P.update(lion())
    # 팔: 위팔, 아래팔, 한삼
    v = Vox((-13, -27, -13), (13, 9, 13), 6); v.clay(v.cap((0, 0, 0), (0, -21, 0), 6.2, 5.2), GRIZ, bias=.0, blot=.14); r = np.hypot(v.X, v.Z); w = np.interp(v.Y, [-25, -12, 4], [10.4, 8.8, 7.6]); m = (r < w) & (v.Y < 4) & (v.Y > -24.5) & ((r > w - 2.4) | (v.Y > -2)) | v.ell((0, 1, 0), (8.2, 7.4, 8.4)); v.clay(m, ROBE, bias=.04, blot=.14); tier = np.floor((v.Y + 25) / 4.2)
    for i, c in enumerate((3, 1, 2, 0)): b = m & (tier == i) & (v.Y < -7.5); v.clay(b, FIVE5[c], only=True, bias=-.04, blot=.18)          # 빛바랜 색동
    v.nudge(m & (np.sin(ang(v) * 7) < -.7), -1); both(P, 'arm', v)
    v = Vox((-16, -42, -14), (16, 8, 18), 6); r = np.hypot(v.X, v.Z); w = np.interp(v.Y, [-13, -5, 4], [11.8, 10.6, 9.]) + 1.1 * np.sin(ang(v) * 6); m = (r < w) & (r > w - 2.3) & (v.Y < 3) & (v.Y > -13 + 4.6 * teeth(ang(v), 9)); v.clay(m, ROBE, bias=.02, blot=.16); v.clay(m & (v.Y > -3.4) & (v.Y < 1.), FIVE5[1], only=True, bias=-.02); v.nudge(m & (np.sin(ang(v) * 6) < -.6), -1)
    f = v.cap((0, 2, 0), (0, -20, 1), 5.4, 4.); v.clay(f, SOCK, bias=.06, blot=.12); coat(v, f); v.clay(v.ell((0, -24.5, 2.4), (6.2, 5.8, 5.), 2.3), SOCK, bias=.10)          # 손
    for x, z in ((-4.6, 3.6), (-1.6, 5.6), (1.8, 5.6), (4.9, 3.6)): v.clay(v.cap((x * .8, -26, z * .8), (x * 1.05, -31.4, z * 1.1), 2., 1.6), SOCK, bias=.14); tooth(v, (x * 1.05, -31, z * 1.1), (x * 1.2, -40.5, z * .9 + 2.4), 1.75, IRON, .35)
    v.clay(v.cap((-5, -23, 1), (-8.4, -27.5, 4), 1.9, 1.5), SOCK, bias=.12); tooth(v, (-8.2, -27, 4), (-9.6, -33.5, 6.4), 1.5, IRON, .35); both(P, 'fore', v)
    v = Vox((-15, -60, -11), (15, 5, 14), 8); t = np.clip(-v.Y / 57, 0, 1); u = v.X + 2. * np.sin(t * 7); n = v.Z - 2. - 3. * np.sin(t * 5.4) * t; A = np.interp(t, [0, .2, .6, 1], [6.8, 9.6, 11., 9.4]); B = np.interp(t, [0, .2, .5, 1], [6., 6.8, 3.4, 1.5]); q = (np.abs(u) / A) ** 2.4 + (np.abs(n) / B) ** 2.4; m = (q < 1) & ((np.abs(u) / np.maximum(A - 1.9, .1)) ** 2.4 + (np.abs(n) / np.maximum(B - 1.9, .1)) ** 2.4 > 1) & (v.Y < 3) & (v.Y > -57 + 11 * teeth(u * .6, 1.)); m &= ~(hsh(np.floor(u / 2.6 + 20), np.floor(v.Y / 3.), 6.) < .18 * (t > .6)); v.clay(m, HAN, bias=.06, blot=.20); v.nudge(m & (np.sin(u * .9 + 2 * np.sin(t * 6)) < -.72), -1); v.nudge(m & (np.sin(u * .9 + 2 * np.sin(t * 6)) > .8), 1); v.clay(m & (t > .90), FIVE5[4], only=True, bias=.1, blot=.3); v.clay(m & (v.Y > -3.6), WINE, only=True, bias=.1); both(P, 'han', v)          # 한삼: 손을 덮고 늘어진 긴 소매
    # 다리와 꼬리
    v = Vox((-12, -24, -13), (12, 9, 14), 4); m = v.ell((0, -3, 0), (8.8, 10.4, 10.4), 2.2) | v.cap((0, -6, 1), (0, -18, 4.4), 7., 4.8); v.clay(m, GRIZ, bias=-.02, blot=.16); coat(v, m); [spike(v, (x, -8, -6), (x * 1.4, -14, -12), 2.8, GRIZ, bias=.04) for x in (-4, 0, 4)]; both(P, 'thigh', v)
    v = Vox((-11, -23, -13), (11, 7, 20), 4); m = v.cap((0, 0, 0), (0, -11, -6), 4.9, 3.5); v.clay(m, GRIZ, bias=-.10, blot=.14); v.clay(v.cap((0, -9, -6), (0, -16, 1.4), 3.6, 3.9), SOCK, bias=.06); v.clay(v.ell((0, -17.6, 4.), (6.6, 3.5, 7.4), 2.4) & (v.Y > -20.2), SOCK, bias=.08)
    for x in (-4.4, 0, 4.4): tooth(v, (x, -17.4, 9.4), (x * 1.3, -19.6, 17.4), 1.9, IRON, .35)
    both(P, 'shin', v)
    for n, r0, r1, L0, dark in (('tail1', 6.6, 10.6, 23, 0), ('tail2', 10.6, 12.2, 25, 0), ('tail3', 11.6, 1.6, 30, 1)):
        v = Vox((-22, -22, -L0 - 13), (22, 22, 9), ord(n[-1])); m = v.cap((0, 0, 1), (0, 0, -L0 * (.42 if dark else 1)), r0, r1 if not dark else 11.) | (v.cap((0, 0, -L0 * .42), (0, 0, -L0), 11., 1.6) if dark else False); v.clay(m, SOCK if dark else GRIZ, bias=.04 if dark else .0, blot=.16); coat(v, m, .12, 6.)
        for i in range(15): t = i * .838 + dark; z = -3 - (L0 - 9) * ((i * 7) % 15) / 15; R = np.interp(-z, [0, L0], [r0, r1 if not dark else 5]) - 1.; e = (np.sin(t), np.cos(t)); spike(v, (e[0] * R, e[1] * R, z), (e[0] * (R + 7), e[1] * (R + 6), z - 11), 3.3, SOCK if dark or i % 4 == 0 else GRIZ, bias=.08)
        P[n] = v
    # 채찍 (원점: 쥔 자리). 대나무 뿌리 자루에 꼰 줄
    v = Vox((-5, -8, -7), (5, 8, 34), 3); m = v.cap((0, 0, -5), (0, 0, 20), 1.9, 1.4); v.clay(m, CANE, bias=.08, blot=.14); v.nudge(m & (np.abs((v.Z + 40) % 3.4 - 1.7) < .5), -2); rope_(v, v.cap((0, 0, 19), (0, 0, 24), 2., 1.6)); [v.clay(v.cap((0, 0, 23), (x, y, 31), .9, .7), FIVE5[c]) for x, y, c in ((2.4, -2, 1), (-2.4, -2.4, 0), (0, -3.6, 2))]; P['whip'] = v
    v = Vox((-3, -3, 0), (3, 3, 12), 2); rope_(v, np.hypot(v.X, v.Y) < 1.9, 1.3); P['cord'] = v; return P
WHO = ('shoot', 'tanuki', 'tanuki2'); THIN = {'eyes', 'shut', 'brow'}
