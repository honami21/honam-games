"""2장의 둘째 사냥터 "깊은 대숲"의 몬스터: 댓잎 병사, 몽당빗자루 도깨비, 대나무 장군. 쇠의 불이 스며든 것들이라 눈과 몸속에서 흰빛이 새고, 창끝과 발톱이 쇠로 굳었다.
부위마다 관절이 원점이고 앞이 +z. 눈은 머리와 원점이 같은 따로 된 조각이다(움직임은 hunt/ghost.js)."""
import numpy as np
from vox import Vox, hsh, nd, rgb
from people import both
from beasts import patch, add, pit, bare, tooth, spike, front
from prowl import U, GLOW, IRON, EDGE, WINE, BRASS, HAN, CANE, STRAW, FIVE5, PALE, ang, teeth, strip, rope_
TAU = 2 * np.pi
RUST = [0x120e0f, 0x211a1a, 0x362a27, 0x523e34, 0x70553f, 0x93745a]; DULL = [0x14171a, 0x23282b, 0x363d3e, 0x4e5753, 0x6b756d, 0x8d968a]          # 녹슨 쇠, 푸르스름하게 삭은 쇠
DRY = [0x1b1a12, 0x302e1c, 0x4c492b, 0x6e6a40, 0x959059, 0xbdb67f]; SERE = [0x1d1610, 0x352818, 0x554226, 0x7a6238, 0xa18650, 0xc6ad76]; FRESH = [0x10251a, 0x1b3d26, 0x2b5a34, 0x437a42, 0x689f55, 0x98c57a]          # 마른 댓잎, 누렇게 바랜 댓잎, 아직 푸른 댓잎
HUSK = [0x0f0c0b, 0x1f1815, 0x352921, 0x51402f, 0x735d42, 0x9a8160]; MOSSY = [0x1b2414, 0x2f3d1e, 0x4a5c2b, 0x6c7f3d]; TWIG = [0x0f0b0a, 0x1e1512, 0x33241b, 0x4d3827, 0x6c5138, 0x8f7150]; GORE = [0x1c0809, 0x340d0f, 0x531517, 0x762222]; VOID = [0x060708, 0x0a0c0e, 0x101417]
CULM = [0x1a2014, 0x2e3820, 0x48552e, 0x69763d, 0x8d9953, 0xb3bd77]          # 오래된 대나무 줄기

def fringe(v, y0, y1, r0, r1, n, cols, seed=1, cut=.5, sq=1., thick=1.8, arc=None, holes=.06, c=(0., 0.), **k):
    """둘러 매단 댓잎 한 겹: 위(y0)에서 아래(y1)로 벌어지며 내려오고 끝이 잎마다 뾰족하다. arc(각) 은 잎이 있는 쪽"""
    X, Z = v.X - c[0], (v.Z - c[1]) / sq; a = np.arctan2(X, Z); d = np.hypot(X, Z); t = (y0 - v.Y) / (y0 - y1); p = (a / TAU + 1) * n + seed * .37; i = np.floor(p); w = np.abs(p - i - .5) * 2; R = r0 + (r1 - r0) * np.clip(t, 0, 1.2) ** .9 + .7 * np.sin(a * 3 + seed)
    m = (t > 0) & (t < 1 + .16 * (hsh(i, seed * 1.) - .5) - cut * w ** 1.25) & (d < R) & (d > R - thick) & (hsh(i, seed + 7.) > holes)
    if arc is not None: m &= arc(a)
    b = k.pop('bias', 0.); v.clay(m, cols, bias=b, blot=.10, **k); v.nudge(m & (hsh(i, seed + 3.) > .66), 1); v.nudge(m & (hsh(i, seed + 3.) < .25), -1); v.nudge(m & (w < .20), 1); v.nudge(m & (w > .84), -2); return m
def lens(v, p, q, W, cols, n=(0, 0, 1), bend=0., thick=.8, **k):
    """댓잎 한 장. p 잎자루, q 잎끝, W 반 너비, n 넓은 면이 보는 쪽, bend 가운데에서 끝으로 처지는 만큼"""
    p, q, n = (np.array(o, float) for o in (p, q, n)); L = np.linalg.norm(q - p); e = (q - p) / L; n = n - e * (n @ e); n /= np.linalg.norm(n) + 1e-6; s = np.cross(n, e); x, y, z = v.X - p[0], v.Y - p[1], v.Z - p[2]; t = (x * e[0] + y * e[1] + z * e[2]) / L; c = np.clip(t, 0, 1); u = x * s[0] + y * s[1] + z * s[2]; h = x * n[0] + y * n[1] + z * n[2] + bend * c * c
    half = W * np.sin(np.pi * np.clip(c ** .72, 0, 1)) ** .8 + .30; m = (t > 0) & (t < 1) & (np.abs(u) < half) & (np.abs(h) < thick); v.clay(m, cols, **k); v.nudge(m & (np.abs(u) < .55), 1); return m
def lam(v, m, u, y, w=4., h=5., cols=RUST, seed=1, cord=True, **k):
    """찰갑: 쇠 비늘을 줄줄이 꿰어 겹친 갑옷. u 둘레로 잰 길이, y 높이"""
    r = np.floor(y / h); p = u / w + .5 * (r % 2); i = np.floor(p); fu, fy = p - i, y / h - r; v.clay(m, cols, blot=.16, gloss=.25, **k); j = hsh(i, r, seed * 1.); v.nudge(m & (j > .78), 1); v.nudge(m & (j < .16), -1); v.nudge(m & (fy < 1.1 / h), -2); v.nudge(m & (fy > 1 - 1.1 / h), 1); v.nudge(m & (fu < .9 / w), -1)
    if cord: v.clay(m & (np.abs(fu - .5) < .7 / w) & (np.abs(fy - .55) < 1. / h), WINE, only=True, bias=.14)
    return m
def culm(v, p, q, r0, cols=CULM, node=9., r1=None, **k):
    """대나무 한 도막: 마디마다 어두운 골과 흰 띠"""
    p, q = np.array(p, float), np.array(q, float); m = v.cap(p, q, r0, r1 or r0 * .9); v.clay(m, cols, **{**dict(bias=.04, blot=.14), **k}); L = np.linalg.norm(q - p); e = (q - p) / L; t = (v.X - p[0]) * e[0] + (v.Y - p[1]) * e[1] + (v.Z - p[2]) * e[2] + 90.; v.nudge(m & (np.abs(t % node - node / 2) < .6), -2); v.nudge(m & (np.abs(t % node - node / 2 - 1.2) < .6), 2); return m
def ember(v, m, c, r, k=1.):
    """속에서 타는 쇠의 불: 가운데로 갈수록 희다"""
    d = np.sqrt(((v.X - c[0]) / r[0]) ** 2 + ((v.Y - c[1]) / r[1]) ** 2 + ((v.Z - c[2]) / r[2]) ** 2) + .10 * np.sin(v.X * 1.3 + v.Y * .9)
    for lo, col, g in ((.0, 0xffffff, 1.), (.34, 0xe2edf2, .9), (.56, 0x9db2c0, .7), (.80, 0x4c5a66, .45)): q = m & (d >= lo) & (d < 1); v.on[q] = True; v.c[q] = rgb(col); v.g[q] = g * k; v.s[q] = 0; v.kind[q] = 0

# ---- 댓잎 병사
def bghost():
    """댓잎 병사 (원점: 땅). 옛 무덤을 지키던 죽엽군. 삭은 찰갑 속은 비었고, 갈비뼈처럼 엮인 댓살 사이로 쇠의 불빛이 샌다. 발이 없이 댓잎 자락으로 떠다닌다. 귀에 푸른 댓잎을 꽂았다"""
    P = {}; v = Vox((-19, -29, -19), (19, 5, 19), 5); a = ang(v); r = np.hypot(v.X, v.Z); m = (r < np.interp(v.Y, [-24, -8, 3], [6.6, 6.4, 5.4])) & (v.Y < 3) & (v.Y > -23 + 4 * teeth(a, 7)); v.clay(m, VOID, bias=.1)          # 자락 (원점: 허리, 땅에서 29칸)
    for i, (y0, y1, r0, r1, n, cols, b) in enumerate(((-11, -28, 9., 12.6, 13, SERE, -.12), (-6, -21.5, 8.4, 11.8, 12, DRY, -.04), (-1, -14.5, 7.4, 10.8, 11, SERE, .02), (3, -8, 6.6, 9.8, 10, DRY, .08))): fringe(v, y0, y1, r0, r1, n, cols, i + 2, cut=.46, holes=.10 if i < 2 else .03, bias=b)
    for x, L0, c, s in ((-3.4, 15, WINE, 1), (4.6, 18, HAN, 2)): strip(v, (x, 1, 8.6 - abs(x) * .2), L0, 2., 0 if x < 0 else .3, c, s, .8, 3.4)          # 허리에서 늘어진 전대 끝
    rope_(v, (np.abs(r - 7.2) < 1.6) & (np.abs(v.Y - 1.6) < 1.5)); v.finish(); P['skirt'] = v
    # 윗몸 (원점: 허리)
    v = Vox((-20, -3, -17), (20, 27, 17), 7); a = ang(v); S = np.hypot(v.X, v.Z * 1.24); R = np.interp(v.Y, [-2, 4, 10, 16, 21, 24], [6.4, 7.6, 9.2, 10., 8.2, 3.6]); body = (S < R) & (v.Y < 24); bust = (a > .18) & (a < 1.72) & (v.Y > 2.5) & (v.Y < 19.5)          # 갑옷이 떨어져 나간 왼 가슴
    v.clay(body & ((S < R - 2.2) | ~bust), VOID, bias=.06); ember(v, v.ell((2.6, 10.5, 2.), (5.2, 6.2, 3.4)) & (S < R - 2.2), (2.6, 10.5, 2.4), (5.2, 6.2, 3.4)); rib = bust & (S < R + .3) & (S > R - 1.7) & ((np.abs((v.Y + 1.6 * a) % 4.2 - 2.1) < .95) | (np.abs(a - .24) < .10)); v.clay(rib, CANE, bias=.02, blot=.18)
    plate = (S < R + 1.3) & (S > R - 1.) & ~bust & (v.Y > -2) & (v.Y < 22) & ~((v.Y < 2.5) & (np.abs(a) < .5)); lam(v, plate, a * 9.4, v.Y + .4, 3.6, 4.4, DULL, 3, bias=-.06); v.clay(plate & (v.soft > .72), RUST, only=True, bias=.10); v.clay(plate & (v.soft < .16) & (v.Y > 14), MOSSY, only=True, bias=.10)
    for s in (1, -1): q = v.ell((s * 10.4, 19.4, 0), (4.8, 4.4, 5.8), 2.3); lam(v, q, v.Z + 20, v.Y, 3.2, 3.4, DULL, 5, cord=False, bias=.04)
    for i, (y0, y1, r0, r1, n, c) in enumerate(((21.5, 11.5, 8.4, 13.8, 13, DRY), (24.4, 15.5, 5.4, 11.8, 11, SERE))): fringe(v, y0, y1, r0, r1, n, c, i + 5, cut=.5, sq=.86, arc=lambda a: np.abs(a) > .62, bias=.04 + .04 * i)          # 어깨에 두른 댓잎
    k = (np.abs(np.hypot(v.X, (v.Z - .8) * 1.1) - 6.2) < 1.9) & (np.abs(v.Y - 22.4 + .16 * v.Z) < 2.1); v.clay(k, WINE, bias=.06, blot=.2); v.nudge(k & (np.sin(a * 7 + v.Y) > .6), 1); strip(v, (-4.4, 22, 7.6), 12, 2.2, -.2, WINE, 3, -1.4, 2.); v.finish(); P['torso'] = v          # 목에 감은 해진 붉은 천
    # 머리 (원점: 목)
    v = Vox((-22, -11, -18), (22, 40, 20), 6); a = ang(v); r = np.hypot(v.X, v.Z); m = v.ell((0, 5.4, 1.2), (6.9, 8.4, 7.2), 2.2) | v.cap((0, -1, 2.6), (0, -5.4, 4.), 4.6, 3.4); v.clay(m, HUSK, bias=.02, blot=.18); v.nudge(m & (np.abs(np.sin(v.X * 1.5 + .2 * v.Y)) < .22), -1)          # 대껍질처럼 마른 얼굴
    for s in (1, -1): v.cut(v.ell((s * 6.4, -.6, 6.6), (2.7, 3.6, 3.)))
    v.clay(v.cap((0, 4.4, 8.), (0, .8, 9.2), 1.1, 1.3), HUSK, bias=.12); [v.clay(v.cap((s * 1.2, 7.4, 8.), (s * 6.6, 9.4, 5.6), 1.5, 1.2), HUSK, bias=.14) for s in (1, -1)]
    pit(v, 0, -3.2, ['  #######  ', ' ######### ', '###########', ' ######### ', '  #######  '], 3); eye = ['##    ', '##### ', ' #####', '   ## ']; pit(v, -3.7, 5.2, eye, 3); pit(v, 3.7, 5.2, eye, 3, flip=True); v0 = bare(v)
    for x, y, L0 in ((-3.6, -1.2, 2.2), (-1.2, -.9, 3.), (1.5, -.9, 2.1), (3.7, -1.3, 2.8)): tooth(v, (x, y, 7.3 - .10 * x * x), (x, y - L0, 7.6 - .10 * x * x), .85, PALE, .4)
    for x, L0 in ((-2.5, 2.3), (.3, 1.8), (2.7, 2.5)): tooth(v, (x, -5.4, 7.2 - .1 * x * x), (x, -5.4 + L0, 7.5 - .1 * x * x), .8, PALE, .4)
    v.done = False; R = np.interp(v.Y, [7.6, 10, 14, 18, 22, 25], [9.8, 10., 9.4, 7.6, 4.6, 2.2]); bowl = (r < R) & (v.Y > 7.6) & (v.Y < 25) & ~((v.Z > 3) & (v.Y < 9.4)); rib = np.abs(((a / TAU + 1) * 8) % 1 - .5) < .10 + .05 * (v.Y > 18); v.clay(bowl, DULL, bias=-.10, blot=.16, gloss=.4); v.nudge(bowl & rib, 2); v.nudge(bowl & (np.abs(v.Y - 11.4) < .6), -2); v.clay(bowl & (v.soft > .70), RUST, only=True, bias=.12, blot=.2); v.clay(bowl & (np.abs(v.Y - 9.6) < 1.1) & (((a / TAU + 1) * 16) % 1 < .4), BRASS, only=True, bias=-.06)          # 투구: 쪽을 이어 붙인 감투, 놋 못
    rim = (np.hypot(v.X, v.Z - 1.4) < 12.2) & (np.abs(v.Y - 8.6 + .09 * np.maximum(0, v.Z)) < 1.); rim &= ~v.ell((9.4, 8.6, 6.6), (3.4, 3., 2.6)); v.clay(rim, DULL, bias=.04, gloss=.3)          # 이 빠진 차양
    guard = (np.abs(r - np.interp(v.Y, [-9, 8], [12.2, 10.4])) < .95) & (v.Y < 8.6) & (v.Y > -8 + 2.4 * teeth(a, 9)) & (np.abs(a) > 1.05) & ~((a < -1.5) & (a > -2.35) & (v.Y < 3)); lam(v, guard, a * 11.4, v.Y + 20, 3.6, 4.2, DULL, 8, bias=-.10)          # 드림
    v.clay(v.cap((0, 24, 0), (0, 29.5, -.4), 1.5, .9), BRASS, bias=.0, gloss=.5)
    for i, (x, y, z, c) in enumerate(((5, 37, -6, DRY), (-6, 35, -7, SERE), (1, 39, -11, DRY), (-2, 33, -12, SERE), (8, 32, -9, SERE))): lens(v, (0, 28.5, -.4), (x, y, z), 1.5, c, (.3, .4, 1), .8, bias=.10)          # 상모 대신 꽂힌 마른 잎
    for s in (1, -1): lens(v, (s * 8.6, 6.5, 2.), (s * 18.6, 24., -3.), 2.3, FRESH, (-s * .5, .3, 1.), 1.5, bias=.10); lens(v, (s * 8.6, 6., 1.), (s * 20., 14.5, -5.), 1.9, FRESH, (-s * .4, .6, 1.), 1.2, bias=.0)          # 귀에 꽂은 푸른 댓잎
    v.finish(); P['head'] = v
    def look(rows): e = patch(v0, rows, -3.7, 5.2, GLOW, flat=3); return add(e, v0, rows, 3.7, 5.2, GLOW, flat=3, flip=True)
    P['eyes'] = look(['r     ', 'ywwyr ', ' rwWwy', '   yr ']); P['brow'] = look(['wy    ', 'wWWwy ', ' yWWWw', '   wwy']); P['shut'] = look(['      ', 'rr    ', '  rrr ', '      '])
    # 팔 (원점: 어깨 / 팔꿈치). 마른 대나무 마디가 뼈다
    v = Vox((-8, -17, -8), (8, 6, 8), 4); culm(v, (0, 1, 0), (0, -13.5, 0), 2.5, CANE, 8.); fringe(v, 4, -7, 3.2, 5.4, 7, DRY, 4, cut=.5, bias=.04); both(P, 'arm', v)
    v = Vox((-8, -20, -7), (8, 4, 9), 4); culm(v, (0, .5, 0), (0, -11, 0), 2.1, CANE, 7.); rope_(v, (np.hypot(v.X, v.Z) < 3.1) & (np.abs(v.Y + 8.6) < 1.5)); v.clay(v.ell((0, -12.8, .6), (2.9, 2.7, 2.6)), HUSK, bias=.06)
    for x, z in ((-2., 1.8), (.3, 2.6), (2.3, 1.6)): v.clay(v.line([(x * .8, -13.4, z * .8), (x * 1.1, -16.4, z * 1.1 + .8), (x * .7, -17.4, z * .6 + 3.4)], 1., .5), HUSK, bias=.16)
    v.clay(v.line([(-1.6, -12.2, -.6), (-3.4, -14.4, 1.8), (-1.6, -16.2, 4.)], 1., .5), HUSK, bias=.14); both(P, 'fore', v)
    # 죽창 (원점: 쥔 자리, 위가 끝). 비스듬히 벤 끝이 쇠로 굳었다
    v = Vox((-6, -42, -6), (6, 62, 6), 6); y = v.Y; r = np.hypot(v.X, v.Z); m = (r < np.interp(y, [-40, 60], [2.1, 1.75])) & (y > -40) & (y < 60) & ~((y > 46) & (v.Z > 2. - (y - 46) * .29)); v.clay(m, CULM, bias=-.02, blot=.16); v.nudge(m & (np.abs((y + 90) % 11 - 5.5) < .6), -2); v.nudge(m & (np.abs((y + 90) % 11 - 6.7) < .6), 2); tip = m & (y > 43); v.clay(tip, IRON, only=True, bias=.10, gloss=.7); v.clay(tip & (v.Z > .6 - (y - 46) * .29) & (y > 45), EDGE, only=True, bias=.16, gloss=1.)
    rope_(v, (r < 2.7) & (np.abs(y - 41) < 2.2)); rope_(v, (r < 2.5) & (np.abs(y) < 4.5))
    for i in range(7): t = i * TAU / 7; v.clay(v.cap((np.sin(t) * 1.8, 39.6, np.cos(t) * 1.8), (np.sin(t) * 3.4, 31 + 3.4 * hsh(i * 1., 2.), np.cos(t) * 3.4), .9, .5), GORE, bias=.16)          # 끝 아래의 붉은 술
    v.finish(); P['spear'] = v; return P

# ---- 몽당빗자루 도깨비
BRIS = [0x14110c, 0x282217, 0x443b27, 0x685c3d, 0x8f8157, 0xb7a97b]; BARK = [0x131211, 0x252321, 0x3d3935, 0x5b554d, 0x7e766a, 0xa39a8a]          # 바랜 싸리, 잿빛 가지
def broom():
    """몽당빗자루 도깨비 (원점: 땅). 닳아 버려진 대빗자루가 거꾸로 섰다. 비의 자루가 외다리이고, 납작하게 펴진 비의 끝이 머리털이다. 묶은 끈 사이로 싸리가 벌어져 얼굴이 되었다"""
    P = {}; v = Vox((-8, -28, -9), (8, 4, 13), 4); culm(v, (0, 2, 0), (0, -22, 0), 2.5, CANE, 8., 2.3)          # 외다리 (원점: 비의 밑동, 땅에서 27칸)
    rope_(v, (np.hypot(v.X, v.Z) < 3.4) & ((np.abs(v.Y + 3.4) < 1.4) | (np.abs(v.Y + 14.6) < 1.2))); sole = v.ell((0, -25.4, 1.6), (4.2, 1.7, 7.6), 2.4); rope_(v, sole | v.cap((3.2, -24.4, -1), (0, -21.6, 2.4), 1., .8) | v.cap((-3.2, -24.4, -1), (0, -21.6, 2.4), 1., .8), 1.4); v.clay(v.ell((0, -22.6, 1.4), (2.9, 2.4, 4.4), 2.3), BARK, bias=.04)          # 해진 짚신 한 짝
    for x in (-2.4, .1, 2.6): tooth(v, (x, -23.4, 5.), (x * 1.3, -25.4, 11.4), 1.3, IRON, .4)
    v.finish(); P['leg'] = v
    v = Vox((-19, -3, -14), (19, 25, 17), 7); a = ang(v); rx = np.interp(v.Y, [-2, 1, 5, 10, 15, 19, 23], [3.2, 3.8, 6.4, 9.4, 11.4, 12., 13.6]); rz = np.interp(v.Y, [-2, 1, 5, 10, 15, 19, 23], [3.2, 3.8, 6., 8.2, 8.4, 7.2, 6.6]); e = np.hypot(v.X / rx, v.Z / rz); strand = np.arctan2(v.X / rx, v.Z / rz) * 19 + .9 * np.sin(v.Y * .30 + a * 2); m = (e < 1 + .05 * np.sin(strand)) & (v.Y > -2) & (v.Y < 23); v.clay(m, BRIS, bias=.0, blot=.12, grain=.05); v.nudge(m & (np.sin(strand) > .58), 1); v.nudge(m & (np.sin(strand) < -.50), -2); v.clay(m & (v.soft > .76), BARK, only=True, bias=.02)          # 묶은 싸리 가닥
    for y in (.2, 17.6, 20.4): q = (e > .92) & (e < 1.16) & (np.abs(v.Y - y - .6 * np.sin(a * 2 + y)) < 1.25); rope_(v, q)          # 새끼로 세 번 묶은 자리
    rope_(v, v.ell((8.6, 18.6, 6.4), (2.5, 2.3, 2.2)) | v.cap((9, 17, 7), (11.4, 9.4, 7.8), 1., .7) | v.cap((8.4, 17, 7.4), (8.2, 8., 8.8), 1., .7))
    for s in (1, -1): v.clay(v.line([(s * 1.4, 12.6, 9.4), (s * 5.4, 15., 9.), (s * 9.8, 16., 5.6)], 1.8, 1.1), BARK, bias=.14); v.clay(v.cap((s * 7.2, 6., 7.2), (s * 9.4, 10., 4.8), 1.5, 1.2), BARK, bias=.08)          # 옹이 진 눈두덩과 볼
    v.clay(v.line([(0, 13., 9.4), (.3, 9.8, 11.8), (-.2, 8., 11.)], 1.2, 1.6), BARK, bias=.14)
    mouth = ['  ###########  ', ' ############# ', '###############', ' ############# ', '   #########   ']; pit(v, 0, 4.6, mouth, 4); eye = ['##     ', '#####  ', ' ######', '   ### ']; pit(v, -4.9, 11.4, eye, 3); pit(v, 4.9, 11.4, eye, 3, flip=True); ember(v, v.ell((0, 4.6, 3.6), (5.6, 2.6, 2.6)) & ~v.on, (0, 4.6, 4.2), (5.6, 3., 3.)); v0 = bare(v)
    for x, L0 in ((-5.4, 3.), (-3.1, 4.6), (-.6, 3.2), (2.1, 4.8), (4.6, 3.4)): tooth(v, (x, 7.6, 8. - .09 * x * x), (x * .96, 7.6 - L0, 8.7 - .09 * x * x), .95, BRIS, .4)          # 부러진 싸리 끝이 이빨
    for x, L0 in ((-4.2, 3.2), (-1.8, 2.4), (.8, 3.6), (3.4, 2.6)): tooth(v, (x, 1.8, 6.6 - .09 * x * x), (x, 1.8 + L0, 7.8 - .09 * x * x), .95, BRIS, .4)
    v.done = False; v.finish(); P['head'] = v
    def look(rows): e = patch(v0, rows, -4.9, 11.4, GLOW, flat=3); return add(e, v0, rows, 4.9, 11.4, GLOW, flat=3, flip=True)
    P['eyes'] = look(['r      ', 'ywwyr  ', ' rwWWwy', '   yyr ']); P['brow'] = look(['wwr    ', 'wWWwwr ', ' ywWWWw', '   wwwy']); P['shut'] = look(['       ', 'rrr    ', '   rrrr', '       '])
    # 비의 끝 (원점: 머리에서 (0, 22, 0)): 부채처럼 납작하게 펴지고, 한쪽이 비스듬히 닳았다
    v = Vox((-30, -4, -15), (30, 30, 15), 9); g = np.random.default_rng(4)
    for i in range(64):
        k = (i % 32 + g.random()) / 32 * 2 - 1; row = i // 32 * 2 - 1; lean = k * .66 + .05 * g.normal(); worn = 23.5 - 5.5 * (k + 1) / 2 - 7. * max(0, abs(k) - .55); L0 = worn * (.84 + .22 * g.random()); z0 = row * (1.6 + 3.4 * g.random()); p0 = np.array([k * 12.6, -3., z0 * .8]); e = np.array([np.sin(lean), np.cos(lean), z0 * .045]); q = p0 + e * L0; spike(v, p0, q, 1.9, BRIS, (k * 1.4, 0, z0 * .1), bias=-.06 + .16 * g.random(), blot=.10)
    far = v.on & (np.hypot(v.X * .8, v.Y + 6) > 21 + 5 * (v.soft - .5)); v.clay(far, GORE, only=True, bias=-.06, blot=.24); v.finish(); P['hair'] = v          # 끝은 검게 그을고 묵은 피에 절었다
    # 팔 (원점: 어깨). 비틀린 가지가 땅에 닿을 만큼 길다
    v = Vox((-9, -18, -9), (13, 8, 9), 4); v.clay(v.line([(0, 0, 0), (4.6, -3.6, .6), (5.2, -9.4, -1.), (3.2, -14.6, 0)], 2.2, 1.6), BARK, bias=.0, blot=.16); [v.clay(v.ell(c, (s0, s0, s0)), BARK, bias=.10) for c, s0 in (((4.8, -4.2, .4), 2.6), ((3.2, -14.4, 0), 2.3))]; v.clay(v.line([(4.8, -4, 0), (8.6, -1.4, -2.)], 1.1, .5), BARK, bias=.06); lens(v, (8.4, -1.6, -2), (12.2, 5.4, -3.4), 1.3, DRY, (0, .3, 1), .6, bias=.1); both(P, 'arm', v)
    v = Vox((-10, -23, -9), (10, 4, 12), 4); v.clay(v.line([(0, 0, 0), (-1.2, -5, 1.6), (.4, -11.4, 1.)], 1.8, 1.5), BARK, bias=.02, blot=.16); rope_(v, (np.hypot(v.X + .8, v.Z - 1.2) < 2.8) & (np.abs(v.Y + 6) < 1.3)); v.clay(v.ell((.4, -12.8, 1.4), (3., 2.7, 2.7)), BARK, bias=.06)
    for x, z in ((-3., 1.8), (-.9, 3.2), (1.6, 3.), (3.6, 1.2)): v.clay(v.cap((x * .7 + .4, -13.6, z * .8 + 1), (x * 1.25 + .4, -17.4, z * 1.25 + 1.6), 1.1, .8), BARK, bias=.08); tooth(v, (x * 1.25 + .4, -17, z * 1.25 + 1.6), (x * 1.1 + .4, -21.6, z * 1.2 + 4.2), 1., IRON, .35)
    both(P, 'fore', v); return P
# ---- 대나무 장군
GOLDEN = [0x1c1409, 0x3b2a10, 0x66491b, 0x94702c, 0xc19a48, 0xe6c983]; BONE = [0x17140f, 0x35302a, 0x5d574d, 0x8d8779, 0xbdb8a8, 0xe6e3d7]; BRONZE = [0x17130d, 0x2f2717, 0x4f4024, 0x745c33, 0x9a7c48, 0xc4a66b]; LEATH = [0x0f0b09, 0x1f1612, 0x35261d, 0x4f3a2b, 0x6e5440]
def bundle(v, p, q, R, r, cols, twist=.8, n=3, seed=0, node=10.):
    """대나무 몇 대를 비틀어 묶은 팔다리"""
    p, q = np.array(p, float), np.array(q, float); e = (q - p) / np.linalg.norm(q - p); s = np.cross(e, (0, 0, 1.)); s /= np.linalg.norm(s) + 1e-6; w = np.cross(s, e)
    for i in range(n): t = i * TAU / n + seed; o = lambda t, R: (s * np.cos(t) + w * np.sin(t)) * R; culm(v, p + o(t, R), q + o(t + twist, R * .86), r, cols, node, r * .88, bias=.02 + .05 * (i % 2), blot=.16)
def tuft(v, p, e, n, L, cols, seed=1, W=1.5, wide=.8, down=.25):
    """가지 끝에 모여 난 댓잎 몇 장: 한 점에서 부챗살처럼 벌어진다"""
    g = np.random.default_rng(seed); e = np.array(e, float); e /= np.linalg.norm(e)
    for i in range(n): d = e + wide * g.normal(size=3) * (.8, .6, .8); d /= np.linalg.norm(d); d[1] -= down; q = np.array(p) + d * L * (.75 + .4 * g.random()); lens(v, p, q, W, cols, (.2, .5, 1), .5, bias=-.06 + .18 * g.random())
def rivet(v, pts, r=1.1, cols=GOLDEN):
    for x, y, z in pts: v.clay(v.ell((x, y, z), (r, r, r)), cols, bias=.12, gloss=.6)
def grimace(v):
    """귀면와의 얼굴 (앞이 +z): 치켜든 눈썹, 매부리코, 눈 밑과 입가의 굵은 주름, 어긋난 송곳니. 쇠로 두드려 만든 탈. 파인 자리는 그을려 검다"""
    dark = v.on & (v.Z > 8) & (np.abs(v.X) < 13) & (v.Y < 9) & (v.Y > -4); v.nudge(dark, -2)
    for d in (1, -1):
        v.clay(v.line([(d * 1.8, 6.6, 16.4), (d * 6., 9.4, 15.8), (d * 11.4, 13.4, 11.4), (d * 16., 20.4, 5.8)], 2.7, .9), BRONZE, bias=.06, gloss=.4); v.clay(v.line([(d * 2.8, 10.4, 15.), (d * 7., 14.6, 13.), (d * 9.4, 21.4, 9.2)], 2., .7), BRONZE, bias=-.06, gloss=.3)          # 불꽃처럼 갈라진 눈썹
        v.clay(v.line([(d * 2.6, 2., 15.8), (d * 7., 1., 14.4), (d * 12., 4.6, 10.)], 1.5, 1.), DULL, bias=.12, gloss=.3); v.clay(v.line([(d * 3.6, -.6, 16.), (d * 8.8, -3.6, 13.8), (d * 12., -10., 9.6)], 1.9, 1.4), DULL, bias=.10, gloss=.3); v.clay(v.line([(d * 13., 2, 8.6), (d * 14., -5, 7.), (d * 12.6, -11., 6.4)], 1.8, 1.2), DULL, bias=-.04)
        v.clay(v.ell((d * 3.3, .2, 15.8), (2.2, 1.9, 2.3)), DULL, bias=.04)
    v.clay(v.cap((0, 9., 14.6), (0, 3.6, 18.4), 1.5, 2.2), DULL, bias=.14, gloss=.4); v.clay(v.cap((0, 3.6, 18.2), (0, .2, 18.), 2.3, 1.7), DULL, bias=.12, gloss=.4); v.clay(v.line([(0, 11, 15.4), (0, 15.4, 14.4), (0, 21, 11.4)], 2.1, .8), BRONZE, bias=.02, gloss=.4); [v.put(v.ell((d * 2., -1., 17.6), (.9, .8, 1.5)), [0x0a0b0c]) for d in (1, -1)]; [v.nudge(v.on & (v.Z > 13) & (np.abs(v.Y - y - .5 * np.abs(v.X)) < .5) & (np.abs(v.X) < 3), -3) for y in (5.4, 7.4)]
SOCKET = ['###        ', '######     ', '########## ', ' ##########', '  #########', '    ###### ']; EYE2 = ['ry         ', 'rwwyr      ', ' ywWWwyr   ', '  rwWWWWwy ', '    rywwyr ', '           ']; BROW2 = ['wwr        ', 'wWWwyr     ', ' wWWWWwyr  ', '  ywWWWWWw ', '    ywwWwy ', '           ']; SHUT2 = ['           ', '           ', '  rr       ', '   rrrrr   ', '      rrr  ', '           ']
def general():
    """대나무 장군 (원점: 땅). 옛 무덤을 지키다 쇠의 불을 삼킨 장수. 삭은 찰갑 속에서 대나무가 자라 팔다리가 되고, 투구를 뚫고 나온 대가 뿔이 되었다.
    골반은 땅에서 82칸. 가슴판(plate)과 투구(head, beard)는 싸우는 동안 깨져 나가고, 그 밑에서 쇠의 불(core 는 torso 안)과 타는 머리뼈(skull)가 드러난다"""
    P = {}; v = Vox((-34, -50, -32), (34, 14, 34), 5); a = ang(v); r = np.hypot(v.X, v.Z * 1.10); v.clay(v.ell((0, -4, 0), (15, 13, 12.6), 2.4), VOID, bias=.1)          # 골반
    d = np.interp(v.Y, [-26, -12, 2, 9], [25.5, 22.4, 18.4, 16.8]); k = (r < d) & (r > d - 2.3) & (v.Y < 8) & (v.Y > -21 + 4 * teeth(a + .2, 9)) & (np.abs(a) > .20); k &= ~(hsh(np.floor(a * 5.1), np.floor(v.Y / 5.4), 9.) < .13 * (v.Y < -7)); lam(v, k, a * 19.5, v.Y + .4, 4.4, 5.4, DULL, 3, bias=-.02); v.clay(k & (v.soft > .70), RUST, only=True, bias=.06)          # 찰갑 치마
    fringe(v, 1, -33, 17.2, 27.4, 19, SERE, 4, cut=.5, holes=.34, bias=-.10); belt = (np.abs(r - 18.4) < 2.3) & (np.abs(v.Y - 6.6) < 3.1); v.clay(belt, LEATH, bias=.02, gloss=.2); v.clay(belt & (((a / TAU + 1) * 15) % 1 < .34) & (np.abs(v.Y - 6.6) < 1.7), GOLDEN, only=True, bias=.02, gloss=.5); rope_(v, (np.abs(r - 19.4) < 1.7) & (np.abs(v.Y - 1.8 - .8 * np.sin(a * 3)) < 1.5))
    strip(v, (-1.5, 4, 20.6), 44, 5.6, 0, WINE, 3, 2.2, 5.); strip(v, (8.6, 3, 19.2), 33, 3.2, .42, HAN, 5, -1.6, 4.); strip(v, (-10.6, 3, 18.4), 29, 3., -.5, HAN, 8, 1.8, 4.)
    v.clay(v.ell((0, 5.2, 20.2), (8.4, 7.2, 2.6), 2.8), BRONZE, bias=-.06, blot=.16, gloss=.4)          # 귀면 띠고리
    for s in (1, -1): v.clay(v.line([(s * 1.2, 7., 23.2), (s * 5., 9., 22.4), (s * 8.8, 13.6, 20.)], 1.5, .6), BRONZE, bias=.12, gloss=.5); v.clay(v.line([(s * 1.6, 4., 23.), (s * 5.6, 2.2, 22.2), (s * 7., -1.6, 21.)], 1.2, .8), BRONZE, bias=.08, gloss=.5)
    v.clay(v.cap((0, 7.6, 22.4), (0, 4.4, 24.), 1.1, 1.6), BRONZE, bias=.14, gloss=.5); eye = ['##  ', '####', ' ###']; pit(v, -4., 6., eye, 3); pit(v, 4., 6., eye, 3, flip=True); pit(v, 0, .8, [' ####### ', '#########', ' ####### '], 3); [tooth(v, (x, 2.6, 22.4), (x, 2.6 - h, 22.8), .8, BONE, .4) for x, h in ((-3.2, 3.4), (-1, 1.8), (1.2, 1.8), (3.4, 3.4))]; v.finish(); P['hips'] = v
    # 허벅지를 덮는 갑옷 자락 (원점: 엉덩이 관절)
    v = Vox((-14, -46, -20), (22, 8, 20), 6); a = np.arctan2(v.Z, v.X); r = np.hypot(v.X + 2, v.Z); d = np.interp(v.Y, [-42, -20, 4], [19., 16.6, 12.6]); k = (r < d) & (r > d - 2.5) & (np.abs(a) < 1.22) & (v.Y < 3) & (v.Y > -38 + 5 * teeth(a, 5)); k &= ~(hsh(np.floor(a * 4), np.floor(v.Y / 5.4), 2.) < .12 * (v.Y < -20)); lam(v, k, a * 16, v.Y + .2, 4.4, 5.4, DULL, 6, bias=.0); v.clay(k & (v.soft > .68), RUST, only=True, bias=.06); edge = k & (np.abs(a) > 1.08); v.clay(edge, LEATH, only=True, bias=.06); v.clay(k & (v.Y > -1.5), LEATH, only=True, bias=.0); v.clay(k & (v.soft < .15), MOSSY, only=True, bias=.06); both(P, 'tas', v)
    # 다리 (원점: 엉덩이 관절 / 무릎)
    v = Vox((-15, -46, -15), (15, 10, 17), 6); bundle(v, (0, 4, 0), (0, -38, 1), 4.3, 4.3, CULM, .9, 3, .4); v.clay(v.cap((0, 2, 0), (0, -37, 1), 4., 3.6), VOID, bias=.1); [rope_(v, (np.hypot(v.X, v.Z - .5) < 9.6) & (np.abs(v.Y + y) < 1.7) & ~v.on) for y in (9, 24)]; q = v.ell((0, -38, 4), (8., 8.4, 8.6), 2.5); v.clay(q, DULL, bias=.06, gloss=.4); v.clay(q & (v.soft > .66), RUST, only=True, bias=.08); v.clay(v.cap((0, -33, 12), (0, -43, 12), 1.9, 1.2), DULL, bias=.16, gloss=.4); rivet(v, ((-5, -35, 10.4), (5, -35, 10.4), (-5, -41, 10.4), (5, -41, 10.4))); both(P, 'thigh', v)
    v = Vox((-17, -46, -19), (17, 8, 27), 6); a = ang(v); bundle(v, (0, 2, -1), (0, -36, -2), 3.4, 3.8, CULM, -.8, 3, .9); g = (np.hypot(v.X, v.Z + 1) < np.interp(v.Y, [-36, -18, 0], [8.4, 9.8, 8.8])) & (v.Y < 0) & (v.Y > -35) & (np.abs(a) < 2.); v.clay(g, DULL, bias=-.02, blot=.16, gloss=.35); v.nudge(g & (np.abs((v.Y + 60) % 9 - 4.5) < .7), -2); v.nudge(g & (np.abs((v.Y + 60) % 9 - 5.8) < .7), 1); v.nudge(g & (np.abs(v.X) < 1.2), 2); v.clay(g & (v.soft > .70), RUST, only=True, bias=.10)          # 정강이받이
    foot = v.ell((0, -38, 3), (8.2, 5.4, 13.6), 2.5) & (v.Y > -42.6); v.clay(foot, LEATH, bias=.04, blot=.18); v.clay(foot & (v.Z > 8), DULL, only=True, bias=.0, gloss=.4); v.nudge(foot & (np.abs((v.Z + 40) % 5 - 2.5) < .6) & (v.Z > 4), -2)
    for i, (x, z) in enumerate(((9.6, 6), (-9.6, 7), (10.2, -6), (-10, -7), (3.6, 19), (-4., 19.4))): v.clay(v.line([(x * .5, -35, z * .6), (x * .95, -38.6, z), (x * 1.3, -42., z * 1.14)], 1.8, .7), TWIG, bias=.06 + .06 * (i % 2))          # 발등을 뚫고 나온 뿌리
    both(P, 'shin', v)
    # 윗몸 (원점: 허리)
    v = Vox((-38, -6, -34), (38, 68, 36), 7); a = np.arctan2(v.X / 1.24, v.Z); S = np.hypot(v.X / 1.24, v.Z + np.interp(v.Y, [0, 30, 56], [0, -1.5, -4.])); R = np.interp(v.Y, [-4, 4, 14, 26, 38, 46, 52, 58], [15., 14.6, 16.6, 20.4, 22., 20., 14.4, 8.]); body = (S < R) & (v.Y < 56); hole = (((v.X - 10.5) / 10.8) ** 2 + ((v.Y - 28) / 12.4) ** 2 < 1 + .18 * np.sin(5 * np.arctan2(v.Y - 28, v.X - 10.5))) & (v.Z > 2)          # 무너진 왼 가슴
    v.clay(body & ((S < R - 3.4) | ~hole), VOID, bias=.06); v.cut(hole & (S > R - 9.6) & (v.Z > 4)); ember(v, v.ell((8.5, 28, 6.), (9.4, 11., 7.4)) & (S < R - 3.), (8.5, 28, 7.5), (9.4, 11., 7.6)); q = hole & (S < R - .2) & (S > R - 2.6) & ((np.abs((v.Y + 2.4 * a) % 6.2 - 3.1) < 1.25)); v.clay(q, CANE, bias=-.02, blot=.18); v.clay(hole & (S < R + .4) & (S > R - 3.) & (np.abs(v.X - 9.6 - .10 * (v.Y - 28)) < 1.3), CANE, bias=.06)          # 댓살 갈비와 삼킨 불
    plate = (S < R + 2.) & (S > R - 1.2) & ~hole & (v.Y > -4) & (v.Y < 52); lam(v, plate, a * 21, v.Y + .6, 4.6, 5.8, DULL, 4, bias=-.02); v.clay(plate & (v.soft > .70), RUST, only=True, bias=.08); v.clay(plate & (v.soft < .17) & (v.Y > 24), MOSSY, only=True, bias=.08)
    rim = (S < R + 2.8) & (S > R - 1.) & ~hole & (v.Z > 2) & (((v.X - 10.5) / 13.) ** 2 + ((v.Y - 28) / 14.8) ** 2 < 1.05 + .14 * np.sin(5 * np.arctan2(v.Y - 28, v.X - 10.5))); v.clay(rim, RUST, bias=.10, blot=.3)          # 뜯긴 갑옷의 가장자리
    gorg = (np.abs(np.hypot(v.X / 1.06, v.Z + 1) - np.interp(v.Y, [44, 52, 64], [17., 15.6, 19.6])) < 1.3) & (v.Y > 44) & (v.Y < 63 - 2.4 * teeth(a, 13)) & (np.abs(a) > .58); v.clay(gorg, DULL, bias=.0, gloss=.35); pl = ((a / TAU + 1) * 18) % 1; v.nudge(gorg & (pl < .16), -2); v.nudge(gorg & (pl > .84), 1); v.clay(gorg & (np.abs(v.Y - 50) < 1.1), GOLDEN, only=True, bias=-.04); v.clay(gorg & (v.soft > .68), RUST, only=True, bias=.08)          # 목가리개: 길쭉한 쇠판을 세워 꿴 깃
    sash = (S < R + 3.6) & (S > R + .8) & (np.abs(v.Y - 27 - .74 * v.X) < 2.6) & ~hole; rope_(v, sash)          # 어깨에서 허리로 두른 금줄
    for i, x in enumerate((-20, -13, -5.)): strip(v, (x, 25 + .74 * x, 24. + .1 * x), 11, 2., 0, HAN, i + 3, 1.2, 1.2)
    fringe(v, 49, 31, 21, 30, 17, DRY, 7, cut=.52, sq=.84, arc=lambda a: np.abs(a) > 1.25, holes=.16, bias=-.02); fringe(v, 54, 39, 14, 26, 15, SERE, 11, cut=.5, sq=.84, arc=lambda a: np.abs(a) > 1.0, holes=.16, bias=.04)
    for i, (x, y, z, e) in enumerate(((-17, 20, 17, (-.6, .5, 1)), (22, 12, 9, (1, .3, .5)), (-25, 34, 6, (-1, .6, .2)), (20, 42, 12, (.6, .9, .6)))): v.clay(v.cap((x * .8, y - 2, z * .8), (x, y, z), 1.3, .9), CULM, bias=.1); tuft(v, (x, y, z), e, 4, 11, FRESH, i + 3, 1.5)          # 갑옷 틈으로 난 새 가지
    v.finish(); P['torso'] = v
    # 왼 가슴을 막은 쇠판 (원점: 허리). 여섯 할에서 깨져 나간다
    v = Vox((-10, 8, 0), (32, 50, 38), 8); S = np.hypot(v.X / 1.24, v.Z + np.interp(v.Y, [0, 30, 56], [0, -1.5, -4.])); R = np.interp(v.Y, [-4, 4, 14, 26, 38, 46, 52, 58], [15., 14.6, 16.6, 20.4, 22., 20., 14.4, 8.]); x, y = v.X - 10.2, v.Y - 28.4; e = np.hypot(x, y * .97); t = np.arctan2(y, x); m = (e < 14.8) & (S < R + 3.6 + 1.6 * (e < 10) * (1 - e / 10)) & (S > R + .8) & (v.Z > 3); v.clay(m, DULL, bias=.10, blot=.12, gloss=.6); v.nudge(m & (np.abs(e - 10.8) < .6), -3); v.clay(m & (v.soft > .74) & (e < 11), RUST, only=True, bias=.10)
    ring = m & (e > 11.2); v.clay(ring, BRONZE, only=True, bias=.0, gloss=.5); knob = ring & (np.abs(((t / TAU + 1) * 14) % 1 - .5) < .20) & (np.abs(e - 13.) < 1.2); v.clay(nd.binary_dilation(knob, iterations=1) & (S > R + 2.6), BRONZE, bias=.16, gloss=.6)
    u, w0 = x + 2.2, y - 2.4; rr = np.hypot(u, w0); q = np.arctan2(w0, u); crack = m & (e < 11.8) & (rr < 1.9)
    for k0, (t0, L0) in enumerate(((.5, 12), (1.7, 9), (2.9, 8), (3.9, 11), (5.1, 13), (5.9, 8))): d0 = np.abs((q - t0 - .34 * np.sin(rr * .9 + k0 * 2) / (1 + rr * .22) + np.pi) % TAU - np.pi) * rr; crack |= m & (e < 11.8) & (rr < L0) & (d0 < 1.05 - .05 * rr)
    v.nudge(m & ~crack & nd.binary_dilation(crack, iterations=1), -3); v.c[crack] = rgb(0xe8f2f6); v.g[crack] = .9; v.s[crack] = 0; v.kind[crack] = 0
    v.finish(); P['plate'] = v
    # 등을 뚫고 자란 대나무와 찢긴 깃발 (원점: 등 한가운데)
    v = Vox((-52, -22, -40), (52, 92, 14), 9)
    for i, (x, y, z, r0, x0) in enumerate(((-34, 62, -24, 2.7, -9), (-15, 84, -30, 3.1, -5), (7, 74, -27, 2.9, 2), (27, 84, -22, 3., 7), (41, 50, -19, 2.5, 11))):
        p, q = np.array((x0, -16., -2. - i % 2 * 2)), np.array((x, y, z), float); culm(v, p, q, r0, CULM, 11., r0 * .74, bias=.02 + .05 * (i % 2))
        for k, t in enumerate((.50, .68, .86)): c = p + (q - p) * t; e = np.array((-.9 if (i + k) % 2 else .9, .5, -.5)); w = c + e * 7; v.clay(v.cap(c, w, 1., .7), CULM, bias=.06); tuft(v, w, e, 3, 10, (DRY, FRESH, DRY)[(i + k) % 3], i * 5 + k, 1.3)
    for i, (x, y, z, W, H, cols) in enumerate(((-15, 80, -30, 26, 30, WINE), (27, 80, -22, 24, 26, [0x0c1018, 0x161d2c, 0x243046, 0x374765, 0x52658a]))):
        s = -1 if x < 0 else 1; u = (v.X - x) * s; h = y - v.Y; m = (u > 0) & (u < W - 5 * teeth(h * .21, 1.) - .18 * h) & (h > 0) & (h < H - 7 * teeth(u * .17, 1.)) & (np.abs(v.Z - z - 2.4 * np.sin(u * .28 + i) - .16 * u) < .9); m &= ~((np.hypot(u - W * .46, h - H * .55) < 3.4 + 1.6 * np.sin(5 * np.arctan2(u - W * .46, h - H * .55)))); v.clay(m, cols, bias=-.02, blot=.24, grain=.05); v.nudge(m & (np.sin(u * .28 + i) > .6), 1); v.nudge(m & (np.sin(u * .28 + i) < -.6), -1); v.clay(m & (h < 2.4), HAN, only=True, bias=-.1)          # 찢긴 영기
    v.finish(); P['back'] = v
    # 어깨 갑옷 (원점: 어깨 관절, 앞 +z 가 바깥): 귀면을 새긴 쇠와 그 아래 늘어진 갑옷 석 단
    v = Vox((-25, -34, -20), (25, 26, 26), 6); dome = v.ell((0, 0, 0), (17.6, 15., 15.), 2.2) & ~v.ell((0, -3, -3), (14.6, 13., 12.6), 2.2) & (v.Y > -7) & (v.Z > -12); v.clay(dome, DULL, bias=.0, blot=.14, gloss=.4); v.clay(dome & (v.soft > .70), RUST, only=True, bias=.06)
    for i, (y, w, z) in enumerate(((-6, 17.6, 14.4), (-13, 18.8, 15.6), (-20, 19.6, 16.6))): m = (np.abs(v.X) < w) & (v.Y < y + 2) & (v.Y > y - 7 + 1.6 * teeth(v.X * .1, 4)) & (np.abs(np.hypot(v.X * .62, v.Z + 2) - z - (y - v.Y) * .16) < 1.2) & (v.Z > -3); lam(v, m, v.X + 40, v.Y - y + 60, 4.4, 8.4, DULL, i + 5, bias=.0); v.clay(m & (v.soft > .68), RUST, only=True, bias=.06)
    grimace(v); pit(v, -6.6, 5., SOCKET, 4); pit(v, 6.6, 5., SOCKET, 4, flip=True); pit(v, 0, -7.4, [' ############# ', '###############', ' ############# ', '   #########   '], 4); [tooth(v, (x, -5.4, 15.6 - .03 * x * x), (x * 1.04, -5.4 - h, 16.2 - .03 * x * x), 1.2, BONE, .4) for x, h in ((-6, 5.4), (-2.2, 2.8), (2.2, 2.8), (6, 5.4))]
    v.finish(); P['cap'] = v
    # 팔 (원점: 어깨 / 팔꿈치): 비틀려 자란 대나무 묶음과 쇠테
    v = Vox((-15, -40, -15), (15, 9, 15), 6); bundle(v, (0, 4, 0), (0, -31, 0), 4., 4.2, CULM, 1.1, 3, .2); [v.clay((np.hypot(v.X, v.Z) < 9.) & (np.abs(v.Y + y) < 2.1) & ~v.on, RUST, bias=.06, gloss=.3) for y in (12, 25)]; v.clay(v.ell((0, -32, 0), (7.2, 6.8, 7.2)), TWIG, bias=.04, blot=.2); tuft(v, (7, -16, -5), (1, .5, -.6), 4, 10, FRESH, 4, 1.4); both(P, 'arm', v)
    v = Vox((-17, -50, -15), (17, 8, 20), 6); a = ang(v); bundle(v, (0, 2, 0), (0, -28, 0), 3.6, 3.9, CULM, -1., 3, .7); g = (np.hypot(v.X, v.Z) < np.interp(v.Y, [-26, -4], [8.6, 10.2])) & (v.Y < -4) & (v.Y > -25) & (np.abs(a - .5) < 2.2); v.clay(g, DULL, bias=.02, blot=.14, gloss=.45); v.nudge(g & (np.abs((v.Y + 60) % 7 - 3.5) < .7), -2); v.clay(g & (np.abs(v.Y + 5.4) < 1.5), GOLDEN, only=True, bias=.0, gloss=.5); v.clay(g & (np.abs(v.Y + 23.6) < 1.5), GOLDEN, only=True, bias=-.04, gloss=.5); v.clay(g & (v.soft > .72), RUST, only=True, bias=.08)
    v.clay(v.ell((0, -32, 1), (7.4, 6.2, 6.6), 2.4), TWIG, bias=.10, blot=.2)          # 뿌리가 얽힌 손
    for i, x in enumerate((-5.2, -1.8, 1.8, 5.2)): v.clay(v.line([(x, -34, 4.), (x * 1.06, -38.6, 7.6), (x, -42.4, 5.4), (x * .8, -42., 1.)], 2., 1.3), TWIG, bias=.14, blot=.2); tooth(v, (x * .9, -42., 2.6), (x * .7, -40., -3.4), 1.3, IRON, .35)
    v.clay(v.line([(-6., -31, 2.), (-9.4, -35., 6.), (-5., -39., 10.)], 2.1, 1.2), TWIG, bias=.12); v.nudge(v.on & (v.Y < -30) & (np.sin(v.X * 1.7 + v.Y * .5) > .75), -1); both(P, 'fore', v)
    # 투구와 귀면 탈 (원점: 목)
    v = Vox((-50, -16, -36), (50, 82, 32), 8); a = ang(v); r = np.hypot(v.X, v.Z * 1.02); face = v.ell((0, 2, 1.6), (14.4, 17., 14.), 2.3) & ~v.ell((0, 2, -2), (11.8, 14.4, 12.), 2.3) & (v.Z > -1) & (v.Y > -13); v.clay(v.ell((0, 2, -1), (12., 13., 12.)), VOID, bias=.06); v.clay(face, DULL, bias=.0, blot=.16, gloss=.4); v.clay(face & (v.soft > .70), RUST, only=True, bias=.06); grimace(v)
    v.clay(v.line([(-10, -6.4, 11.), (-5, -4.6, 15.), (0, -4.2, 16.), (5, -4.6, 15.), (10, -6.4, 11.)], 1.6, 1.6), DULL, bias=.12); v.clay(v.line([(-9, -12, 10.), (0, -14.4, 13.), (9, -12, 10.)], 1.9, 1.9), DULL, bias=.06); pit(v, 0, -8.8, ['  #############  ', ' ############### ', '#################', '#################', ' ############### '], 5); pit(v, -6.6, 5., SOCKET, 4); pit(v, 6.6, 5., SOCKET, 4, flip=True); ember(v, v.ell((0, -8.8, 8.), (8., 3.4, 3.4)) & ~v.on, (0, -8.8, 8.6), (8.4, 4., 4.)); v0 = bare(v)
    for x, L0 in ((-4.4, 2.8), (-1.5, 2.3), (1.5, 2.5), (4.4, 2.7)): tooth(v, (x, -6.2, 15. - .04 * x * x), (x, -6.2 - L0, 15.4 - .04 * x * x), 1.3, BONE, .35)
    for s in (1, -1): tooth(v, (s * 7.6, -5.8, 12.6), (s * 8.2, -13.6, 15.), 1.9, BONE, .5); tooth(v, (s * 4.6, -12.6, 13.4), (s * 6., -5.6, 16.6), 1.7, BONE, .5)          # 위아래로 어긋난 송곳니
    v.done = False; R = np.interp(v.Y, [11, 15, 22, 29, 34, 37], [17., 17.2, 15.4, 11.4, 7., 4.2]); bowl = (r < R) & (r > R - 4) & (v.Y > 11) & (v.Y < 37) & ~((v.Z > 7) & (v.Y < 14)); bowl |= (r < R) & (v.Y > 34) & (v.Y < 37); pl = ((a / TAU + 1) * 14) % 1; v.clay(bowl, DULL, bias=-.02, blot=.14, gloss=.5); v.nudge(bowl & (pl < .12), -2); v.nudge(bowl & (pl > .86), 2); v.clay(bowl & (v.soft > .72), RUST, only=True, bias=.10); v.clay(bowl & (np.abs(v.Y - 15.6) < 2.), GOLDEN, only=True, bias=-.08, gloss=.5)          # 종장판 투구
    rivet(v, [(np.sin(t) * 17.2, 15.6, np.cos(t) * 16.8) for t in np.arange(14) * TAU / 14], 1.3); v.clay(v.ell((0, 37, 0), (6.2, 4.6, 6.2)), GOLDEN, bias=.06, gloss=.6); v.clay(v.cap((0, 40, 0), (0, 47, -1), 1.9, 1.2), GOLDEN, bias=.0, gloss=.6)
    for i in range(9): t = i * TAU / 9; lens(v, (0, 46, -1), (np.sin(t) * 7, 38 - 6 * hsh(i * 1., 3.), -12 - 9 * (.5 - .5 * np.cos(t))), 1.9, GORE, (.3, .6, 1), -3., bias=.20)          # 정수리의 붉은 상모
    brim = (np.hypot(v.X, v.Z - 2) < 20.4) & (r > 13) & (np.abs(v.Y - 12.6 + .10 * np.maximum(0, v.Z)) < 1.3) & (v.Z > -2); brim &= ~v.ell((-14, 12, 13), (5., 4., 4.)); v.clay(brim, DULL, bias=.10, gloss=.4); guard = (np.abs(r - np.interp(v.Y, [-14, 12], [22., 17.])) < 1.2) & (v.Y < 12.6) & (v.Y > -12 + 3.4 * teeth(a, 9)) & (np.abs(a) > 1.12); lam(v, guard, a * 18, v.Y + 20, 4.4, 5.4, DULL, 8, bias=-.02); v.clay(guard & (v.soft > .68), RUST, only=True, bias=.06)
    for s in (1, -1):          # 투구를 뚫고 자란 대나무 뿔
        k = 0 if s > 0 else 6; pts = [(s * 12, 20, -2), (s * 22, 29, -4), (s * 31, 42, -6), (s * 34 + k * .6, 62 - k, -7)]; rr = (3.5, 3.1, 2.7, 2.1)
        for i in range(3): culm(v, pts[i], pts[i + 1], rr[i], CULM, 8., rr[i + 1], bias=.08)
        for j, (p, e, L) in enumerate((((s * 22, 29, -4), (s * 1.1, .15, .3), 12), ((s * 31, 42, -6), (s * 1., .9, -.2), 13), ((s * 30, 41, -6), (-s * .8, 1., .2), 15), (pts[3], (s * .5, 1., -.1), 15), ((s * 33, 54, -7), (-s * .9, .8, .3), 12))): w = np.array(p) + np.array(e) * 5; v.clay(v.cap(p, w, 1.4, .8), CULM, bias=.1); tuft(v, w, e, 5, L, FRESH, j * 3 + k, 1.7, .55, .15)
        rope_(v, v.ell((s * 15.4, 22.6, -2.6), (4.6, 4.2, 4.6)) & ~v.on)
    v.finish(); P['head'] = v
    def look(rows): e = patch(v0, rows, -6.6, 5., GLOW, flat=4); return add(e, v0, rows, 6.6, 5., GLOW, flat=4, flip=True)
    P['eyes'], P['brow'], P['shut'] = look(EYE2), look(BROW2), look(SHUT2)
    # 턱 아래로 늘어진 뿌리 수염 (원점: 턱)
    v = Vox((-16, -40, -8), (16, 6, 16), 7)
    for i, (x, L0) in enumerate(((-9.4, 17), (-6.4, 25), (-3.2, 31), (0, 35), (3.2, 29), (6.6, 27), (9.4, 16))): z = 6 - .05 * x * x; v.clay(v.line([(x * .8, 2, z), (x * 1.0, -L0 * .4, z + 2.4), (x * .86 + 1.4 * np.sin(i * 2.), -L0, z + 1.)], 2., .6), TWIG if i % 3 else SERE, bias=.14 + .05 * (i % 2)); v.nudge(v.on & (np.abs(v.X - x) < .7), -1)
    [lens(v, (x, 0, 7.5), (x * 1.5, -L0, 9.5), 1.8, c, (0, .2, 1), .8, bias=.0) for x, L0, c in ((-7, 19, DRY), (-2, 24, SERE), (4, 21, DRY), (8, 15, SERE))]; v.finish(); P['beard'] = v
    # 투구가 깨진 뒤의 머리 (원점: 목): 하얗게 타는 머리뼈와 마른 잎 갈기
    v = Vox((-36, -24, -36), (36, 54, 28), 9); a = ang(v); m = v.ell((0, 9, -2), (12.6, 13., 13.6), 2.2) | v.ell((0, 0, 5), (9.6, 9.4, 8.6), 2.4) & (v.Y > -5.6); v.clay(m, BONE, bias=-.08, blot=.26, grain=.06)
    for s in (1, -1): v.clay(v.line([(s * 1.4, 7.4, 14.), (s * 6., 9.6, 13.4), (s * 11.6, 13.4, 8.4)], 2.7, 1.7), BONE, bias=.14, gloss=.2); v.clay(v.line([(s * 11.8, 3., 5.), (s * 9.8, -.8, 10.6), (s * 4.4, -2., 13.6)], 1.9, 1.4), BONE, bias=.12)
    pit(v, -5.4, 4.2, ['##       ', '#####    ', '######## ', '#########', ' ########', '  ###### '], 5); pit(v, 5.4, 4.2, ['##       ', '#####    ', '######## ', '#########', ' ########', '  ###### '], 5, flip=True); pit(v, 0, -.6, ['  #  ', ' ### ', '#####', '## ##'], 4)
    for s in (1, -1): ember(v, v.ell((s * 5.4, 4., 9.), (4.8, 3.2, 3.)) & ~v.on, (s * 5.4, 4., 10.4), (5.2, 3.6, 4.2))
    v.clay(v.line([(-9., -15.4, 7.6), (-4, -17.4, 11.6), (0, -17.8, 12.4), (4, -17.4, 11.6), (9., -15.4, 7.6)], 2.4, 2.4) | v.cap((11., -2, -1), (9.2, -14.6, 6.), 2.2, 2.5) | v.cap((-11., -2, -1), (-9.2, -14.6, 6.), 2.2, 2.5), BONE, bias=-.02, blot=.24); ember(v, v.ell((0, -10, 5.), (8.2, 5.6, 6.4)) & ~v.on, (0, -10, 6.6), (8.8, 6.4, 7.))          # 벌어진 턱과 목구멍의 불
    crack = v.on & (v.kind != 0) & (np.abs(v.X + 4.4 - 2.6 * np.sin(v.Y * .5)) < .7) & (v.Y > 11) & (v.Z > 1); v.c[crack] = rgb(0xe8f2f6); v.g[crack] = .9; v.s[crack] = 0; v.kind[crack] = 0
    for x, h in ((-6.6, 2.6), (-4.4, 3.8), (-2.2, 2.6), (0, 2.8), (2.2, 2.6), (4.4, 3.8), (6.6, 2.6)): tooth(v, (x, -4.4, 13. - .07 * x * x), (x, -4.8 - h, 13.4 - .07 * x * x), 1.1, BONE, .5); tooth(v, (x * .96, -16., 12.4 - .07 * x * x), (x * .96, -16. + h, 12.8 - .07 * x * x), 1., BONE, .5)
    v.done = False; g = np.random.default_rng(6)
    for i in range(64): t = .74 + (TAU - 1.48) * (i + g.random() * .9) / 64; y = 19 - 15 * g.random(); p = (np.sin(t) * 11.4, y, np.cos(t) * 12 - 2); e = np.array((np.sin(t) * .9, .7 + .7 * g.random(), np.cos(t) * .5 - .7)); L0 = 17 + 13 * g.random(); lens(v, p, np.array(p) + e / np.linalg.norm(e) * L0, 2.4, (SERE, DRY, SERE, TWIG, DRY)[i % 5], (.3, .4, 1), 3.4, bias=-.14 + .20 * g.random())          # 불길에 곤두선 마른 잎 갈기
    for x, y, z, L0 in ((-6, 18, -3, 15), (2, 20, -2, 21), (8, 17, -5, 12)): culm(v, (x, y, z), (x * 1.9, y + L0, z - 5), 2., CULM, 6., 1.5, bias=.1)          # 정수리를 뚫고 나온 대
    v.finish(); P['skull'] = v
    # 언월도 (원점: 오른손이 쥔 자리, 위가 날, 날이 선 쪽이 +z)
    v = Vox((-11, -92, -24), (11, 122, 32), 7); y = v.Y; r = np.hypot(v.X, v.Z); m = (r < 3.3) & (y > -84) & (y < 64); v.clay(m, CULM, bias=-.04, blot=.16); v.nudge(m & (np.abs((y + 99) % 13 - 6.5) < .7), -2); v.nudge(m & (np.abs((y + 99) % 13 - 8.) < .7), 2); [v.clay((r < 4.1) & (np.abs(y - q) < 2.2), RUST, bias=.04, gloss=.3) for q in (-70, -44, 34, 52)]; rope_(v, (r < 4.1) & (np.abs(y) < 9)); rope_(v, (r < 4.1) & (np.abs(y + 28) < 8)); tooth(v, (0, -82, 0), (0, -92, 0), 3.4, IRON, .6)
    v.clay(v.ell((0, 62, 0), (5.2, 6., 5.8), 2.4), GOLDEN, bias=.04, gloss=.6); v.clay(v.line([(0, 62, 4), (0, 68, 9.4), (0, 73, 8.4)], 2.4, 1.2), GOLDEN, bias=.08, gloss=.6); v.clay(v.line([(0, 62, -4), (0, 68, -8.6), (0, 74, -8.)], 2.4, 1.2), GOLDEN, bias=.0, gloss=.6); [v.put(v.ell((s * 4.2, 65, 3.4), (1.5, 1.5, 1.5)), [0xe8f2f6], glow=.9) for s in (1, -1)]          # 날을 문 용의 입
    t = np.clip((y - 62) / 56, 0, 1); spine = -5.5 - 2.4 * np.sin(t * np.pi) + 15.5 * t ** 2.2; edge = 8. + 15.5 * np.sin(np.pi * np.clip(t * .92 + .08, 0, 1)) ** .8 - 5.4 * t + 2. * t ** 3; chip = 2.6 * np.maximum(0, np.sin(y * .83 + 1.1) - .74) * 4 + 3.2 * (np.abs(y - 92) < 2.2); W = edge - chip; blade = (y > 62) & (y < 119) & (v.Z > spine) & (v.Z < W) & (np.abs(v.X) < np.interp((v.Z - spine) / np.maximum(W - spine, 1), [0, .55, 1], [2.6, 2.2, .6])); hook = v.line([(0, 84, -7), (0, 92, -13), (0, 99, -12.4)], 2.2, .8) & (np.abs(v.X) < 1.9)
    v.clay(blade | hook, IRON, bias=-.02, blot=.14, gloss=.8); v.clay(blade & (v.soft > .70) & (v.Z < spine + 9), RUST, only=True, bias=.12); v.nudge(blade & (np.abs(v.Z - spine - 5.5) < .7), -2); hot = blade & (v.Z > W - 4.6 - 1.2 * np.sin(y * .4)); v.clay(hot, EDGE, only=True, bias=.20, gloss=1.); q = blade & (v.Z > W - 2.3); v.c[q] = rgb(0xf4fafc); v.g[q] = .8; v.s[q] = 0; v.kind[q] = 0          # 하얗게 단 날
    for i in range(9): t0 = i * TAU / 9; v.clay(v.cap((np.sin(t0) * 3.6, 56, np.cos(t0) * 3.6), (np.sin(t0) * 6.6, 42 + 5 * hsh(i * 1., 2.), np.cos(t0) * 6.6), 1.5, .8), GORE, bias=.16)          # 붉은 술
    v.finish(); P['glaive'] = v; return P

WHO = ('bghost', 'broom', 'general'); THIN = {'eyes', 'shut', 'brow'}
