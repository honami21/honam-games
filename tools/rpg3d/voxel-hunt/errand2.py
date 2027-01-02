"""2장 대숲마을의 퀘스트에 나오는 것: 대나무 골에 박힌 어미 뿌리(움직이는 요괴), 사라진 길손의 자취(짚신, 패랭이의 솜, 물미장 토막, 짐승의 발자국, 봇짐),
둔갑한 소쿠리, 대통. python build.py --errand2 → rpg3d/voxel/hunt/quest2.bin (2장의 맵이 함께 읽는다. 길손의 몸은 folk.py 의 것을 그대로 담는다).
놓는 자리와 움직임은 rpg3d/voxel/hunt/props.js, 어미 뿌리는 hunt/root.js"""
import numpy as np
from scipy.spatial import cKDTree
from craft import *
from craft import even, hsh, nd, rgb
from things import OAK, shade
from vox import Vox
from people import both
from beasts import patch, add, pit, bare, tooth
from prowl import GLOW, IRON, EDGE, SHELL, PITH, BUD, ROOT, GUM, PELT, SOCK
from errand import ROPE, PAPER, curve, cord, strip, noise
from canes import sprout, GREEN, OLDER, FALLEN, strew
U = .025
MUD = [0x1f1812, 0x2e241a, 0x403325, 0x554532, 0x6c5a42, 0x877354]; DRY = [0x6b5836, 0x917a4c, 0xb89c66, 0xd6bd84, 0xecd9a4]; CLOUD = [0xa9a69f, 0xcac7bf, 0xe6e3da, 0xfbf9f1]; PLUM = [0x2a1626, 0x43233a, 0x603350, 0x7e4869, 0x9e6585]; INDIGO = [0x1b2547, 0x283663, 0x384b84, 0x5068a6]

# ---- 어미 뿌리
BARK = [0x17110d, 0x2a2019, 0x413327, 0x5b4936, 0x77614a, 0x957e60]
def rhizome(v, pts, r0, r1, seed=1, gap=8., cols=BARK, hairs=.5, bias=0., buds=True):
    """마디진 대 뿌리 한 가닥. 길을 따라 마디가 불거지고, 마디마다 붉은 눈과 잔뿌리가 돋는다"""
    Q, L = curve(pts, .7); T = np.linspace(0, 1, len(Q)); R = r0 + (r1 - r0) * T; q = v.part(*[f(Q[:, i]) + s * (r0 + 3) for i in range(3) for f, s in ((np.min, -1), (np.max, 1))]); S = np.stack([q.X, q.Y, q.Z], -1).reshape(-1, 3); d, i = cKDTree(Q).query(S, distance_upper_bound=r0 * 1.4 + 1.5); ok = np.isfinite(d); i = np.where(ok, i, 0)
    s = (L[i] + seed * 3.1) % gap; m = (ok & (d < R[i] * (1 + .20 * (s < 1.6) - .05 * (s > gap - 1.5)))).reshape(q.n); q.clay(m, cols, bias=bias, blot=.15); q.nudge(m & (s < 1.6).reshape(q.n), 1); q.nudge(m & ((s >= 1.6) & (s < 2.7)).reshape(q.n), -2)
    g = np.random.default_rng(seed); D = np.gradient(Q, axis=0); D /= np.linalg.norm(D, axis=1, keepdims=True) + 1e-9
    for a in np.arange((-seed * 3.1) % gap, L[-1], gap):
        k = int(np.searchsorted(L, a)); k = min(k, len(Q) - 1); r = R[k]
        for _ in range(3):
            e = g.normal(size=3); e -= D[k] * (e @ D[k]); e /= np.linalg.norm(e) + 1e-9; p = Q[k] + e * r * .9
            if g.random() < hairs: l = (2.5 + 5 * g.random()) * min(1, r / 3.4); w = e + D[k] * .5 * (g.random() - .5) + np.array([0, -.5, 0]); v.clay(v.cap(p, p + w * l, .95, .35), cols, bias=.12)
            elif buds and r > 2: v.clay(v.ell(p, (1.25, 1.35, 1.25)), BUD, bias=.06)
    return Q
def spear(v, a, b, r):
    """쇠로 굳은 순의 끝"""
    a, b = np.array(a, float), np.array(b, float); v.clay(v.cap(a, b, r, .3), IRON, bias=-.10, blot=.2, gloss=.6); v.clay(v.cap(a + (b - a) * .55, b, r * .55, .3), EDGE, bias=-.06, gloss=.9)
def root():
    """어미 뿌리 (원점: 땅). 대숲을 마을로 밀어 내리는 묵은 뿌리 뭉치. 얽힌 뿌리 사이가 세로로 갈라져 입이 되고, 머리에는 쇠로 굳은 순이 뿔처럼 솟았다. 땅에 박혀 움직이지 않고, 두 팔로 땅을 찔러 창을 솟게 한다"""
    P = {}; X0 = 62; v = Vox((-X0, -3, -X0), (X0, 26, X0), 5); g = noise(v, 5., 6); r = np.hypot(v.X, v.Z); m = (v.Y < 7.5 * (1 - (r / 38) ** 2) + g * .9) & (v.Y > -3); v.clay(m, MUD, bias=-.04, blot=.22)
    for i in range(8):          # 땅을 움켜쥔 뿌리 여덟
        t = .66 + i * .709 + .10 * np.sin(i * 2.3); far = 44 + 13 * hsh(i * 1., 4.); s, c = np.sin(t), np.cos(t); w = 7 * (hsh(i * 1., 9.) - .5); f = lambda d, y, k=0.: (s * d + c * k, y, c * d - s * k); rhizome(v, [f(8, 15), f(17, 11.5, w * .4), f(26, 5.5, w), f(34, 7.5, w * .8), f(far - 5, 3.2, -w * .5), f(far, -3.4, -w)], 5.6 - .6 * (i % 2), 2.2, 3 + i, 8.5, hairs=.35, bias=-.02 + .05 * (i % 2))
    for i in range(6): t = i * 1.05 + .5; a = np.array([np.sin(t), 0, np.cos(t)]); pts = [a * 24 + [0, 2.2, 0], a * 31 + [3 * np.sin(i * 3.), 1.1, 2], a * 39 + [0, .7, 3 * np.cos(i * 2.)]]; c = v.line(pts, 1.5, .8) & (v.Y < 6); v.put(c, [0x4c5a66, 0x9db2c0, 0xe2edf2], glow=.6)          # 갈라진 흙에서 새는 흰 불빛
    for i in range(13): t = i * .49 + 1; d = 25 + 17 * hsh(i * 1., 2.); q = 1.5 + 2. * hsh(i * 1., 5.); v.clay(v.ell((np.sin(t) * d, q * .4, np.cos(t) * d), (q * 1.4, q, q * 1.1)) & ~v.on, [0x2e3637, 0x4d5852, 0x7a8276, 0x979c8c], blot=.1)
    v.finish(); P['base'] = v
    # 몸통: 뿌리가 감아 오른 덩이
    v = Vox((-29, -2, -27), (29, 58, 31), 7); X, Y, Z = v.X, v.Y, v.Z; prof = lambda y: np.sqrt(np.clip(1 - ((y - 21) / 29.) ** 2, .02, 1)); v.clay(v.ell((0, 20, 0), (16.5, 27, 14.5), 2.2) & (Y > -2), BARK, bias=-.26, blot=.16)
    for k in range(6):
        a0, way = k * 1.047 + .3, 1 if k % 2 else -1; pts = [(np.sin(a0 + way * t * 2.1) * 17.2 * prof(y), y, np.cos(a0 + way * t * 2.1) * 15.2 * prof(y)) for t, y in ((0, 0), (.25, 11), (.5, 22), (.75, 33), (1, 43))]; rhizome(v, pts, 5.4 - .5 * (k % 3), 3.6, 11 + k, 8., hairs=.16, bias=-.04 + .06 * (k % 2))
    for s in (1, -1): rhizome(v, [(s * 3.2, 42.5, 15.2), (s * 10.5, 47.5, 12.5), (s * 18., 49., 3), (s * 20, 43, -6)], 4.1, 2.6, 21 + s, 7., hairs=.2, bias=.07, buds=False)          # 눈두덩
    wide = lambda y: 9.6 * np.maximum(0, np.sin(np.clip((y - 6.) / 32., 0, 1) * np.pi)) ** .62; hole = (np.abs(X + .7 * np.sin(Y * .7)) < wide(Y)) & (Z > -2) & (Y > 6) & (Y < 38); lip = nd.binary_dilation(hole, iterations=2) & v.on; v.cut(hole); v.clay(lip & v.on, GUM, only=True, bias=.06); v.finish(); wall = v.shell(v.on) & nd.binary_dilation(hole, iterations=1); v.c[wall & (Z < 11)] = rgb(0x120d10)
    q = v.ell((0, 21.5, -1.), (8.8, 14.5, 7.5)) & ~v.on; r0 = np.hypot(X / 8.4, (Y - 21.5) / 14.) + .10 * np.sin(X * 1.3 + Y * .8)
    for lo, c, gl in ((0, 0xffffff, 1.), (.34, 0xe2edf2, .9), (.56, 0x9db2c0, .7), (.76, 0x4c5a66, .45), (.92, 0x1a2026, .1)): k = q & (r0 >= lo); v.on[k] = True; v.c[k] = rgb(c); v.g[k] = gl; v.s[k] = 0; v.kind[k] = 0          # 목구멍 속의 불
    v.done = False
    for i, y in enumerate((10.5, 15, 19.5, 24, 28.5, 32.5)):
        for s in (1, -1): y0 = y + (2.1 if s > 0 else 0); w0 = float(wide(y0)) + 1.4; tooth(v, (s * w0, y0 + .6, 13.5 - .016 * (y0 - 21) ** 2), (s * (w0 * (.30 if i % 2 else .48)), y0 - 2.6, 16.4 - .016 * (y0 - 21) ** 2), 1.75, PITH, .3)
    eye = ['##       ', '#####    ', ' ######  ', '  #######', '   ##### ', '     ##  ']; pit(v, -9.8, 42.2, eye, 4, flip=False); pit(v, 9.8, 42.2, eye, 4, flip=True); v0 = bare(v); v.finish(); P['core'] = v
    def look(rows): e = patch(v0, rows, -9.8, 42.2, GLOW, flat=3); return add(e, v0, rows, 9.8, 42.2, GLOW, flat=3, flip=True)
    P['eyes'] = look(['r        ', 'yyr      ', ' wWwyr   ', '  yWWWwy ', '    wWwy ', '      r  ']); P['brow'] = look(['yy       ', 'wWwyr    ', ' WWWWwy  ', '  wWWWWwy', '   ywWWw ', '     yy  ']); P['shut'] = look(['         ', 'r        ', ' ryyr    ', '   ryyyr ', '      rr ', '         '])
    # 머리 위의 순 다섯: 끝이 쇠로 굳었다 (원점: 정수리)
    v = Vox((-31, 0, -24), (31, 47, 24), 9)
    for x, z, R, h, l, sd in ((0, -2, 7.4, 37, (.0, -.06), 1.3), (-9.5, 0, 5.6, 27, (-.36, .04), 2.1), (9.8, .5, 5.8, 29, (.34, .0), 3.9), (-5, -9, 4.8, 23, (-.22, -.34), 4.4), (6, -9.5, 4.6, 21, (.26, -.36), 5.2)): sprout(v, x, z, R, h, sd, l, 9); t = np.array([x + l[0] * h, h, z + l[1] * h]); d = np.array([l[0], 1, l[1]]); d /= np.linalg.norm(d); spear(v, t - d * 9, t + d * 6.5, R * .42)
    P['crown'] = v
    # 팔: 땅을 찌르는 뿌리 (원점: 어깨, 팔꿈치). 아래로 늘어뜨린 자세로 빚는다
    v = Vox((-9, -38, -9), (9, 8, 9), 4); rhizome(v, [(0, 4, 0), (1.2, -8, .8), (-1, -21, -.6), (0, -34, 0)], 5., 3.9, 31, 8., hairs=.45, bias=.02); both(P, 'arm', v)
    v = Vox((-9, -50, -9), (9, 7, 9), 6); v.clay(v.ell((0, 0, 0), (5, 4.6, 5)), ROOT, bias=.10); rhizome(v, [(0, 2, 0), (-1.4, -11, 1.2), (.8, -25, -1), (0, -35, 0)], 4., 2.9, 37, 7.5, hairs=.45, bias=.04); spear(v, (0, -33, 0), (0, -49.5, 0), 3.5); both(P, 'claw', v)
    # 땅에서 솟는 창 (원점: 땅). 셋이 한데 묶여 솟는다
    v = Vox((-14, -6, -14), (14, 52, 14), 8)
    for x, z, h, l, R in ((0, 0, 49, (.02, .04), 4.3), (-5.5, 2.5, 33, (-.14, .06), 3.1), (4.6, 4, 27, (.16, .14), 2.8)): a = np.array([x, -6, z]); b = np.array([x + l[0] * h, h, z + l[1] * h]); rhizome(v, [a, a + (b - a) * .35 + [.8, 0, 0], a + (b - a) * .7], R, R * .66, 41 + int(h), 7., hairs=.2); spear(v, a + (b - a) * .62, b, R * .78)
    P['spike'] = v; return P
WHO = ('root',); THIN = {'eyes', 'shut', 'brow'}

# ---- 길손의 자취
def mudpatch(v, R=20, h=3.2, seed=3):
    g = noise(v, 4., seed); r = np.hypot(v.X, v.Z) + 1.6 * g; m = v.Y < h * (1 - (r / R) ** 2) + .25 * g; shade(v, m, MUD, .50 + .15 * g + .05 * v.Y); return m
def print_(v, x, z, a, k=1., y=3.2):
    """진흙에 눌린 짐승의 발자국: 가운데 살과 발가락 넷, 발톱 자리"""
    c, s = np.cos(a), np.sin(a); u, w = ((v.X - x) * c - (v.Z - z) * s) / k, ((v.X - x) * s + (v.Z - z) * c) / k; pad = (np.abs(u / 3.6) ** 2.2 + np.abs((w + 1.6) / 2.9) ** 2.2 < 1); toes = np.zeros(v.n, bool); claw = toes.copy()
    for t, d in ((-.82, 5.4), (-.28, 6.9), (.28, 6.9), (.82, 5.4)): p, q = np.sin(t) * d, np.cos(t) * d - 1.; toes |= np.hypot((u - p) / 1.45, (w - q) / 1.9) < 1; claw |= np.hypot((u - p * 1.34) / .7, (w - q * 1.34 - 1) / 1.1) < 1
    return pad | toes, claw
def trace_a():
    """진흙에 박힌 짚신 한 짝. 뒤축의 줄이 뜯겼고, 곁에 큰 짐승의 발자국이 찍혀 있다"""
    v = Vox((-26, 0, -24), (26, 24, 24), 5); mudpatch(v, 23, 4.2, 3); p, c = print_(v, 9.5, -5, .5, 1.25); top = v.on & ~np.roll(v.on, -1, 1); deep = nd.binary_dilation(v.on & p, iterations=1) & p & v.on & (v.Y > 1.6); v.cut(deep & top); v.cut(c & top); low = v.on & ~np.roll(v.on, -1, 1); shade(v, low & (p | c), MUD[:2], .3 + 0 * v.X)
    a = -.35; cx, cz = np.cos(a), np.sin(a); u, w = (v.X + 8) * cx - (v.Z - 3) * cz, (v.X + 8) * cz + (v.Z - 3) * cx; t = np.clip((w + 11) / 22, 0, 1); half = np.interp(t, [0, .15, .45, .75, .93, 1], [3.2, 4.6, 4.2, 5.4, 4., 1.6]); y = 4.4 + .22 * (w + 6) + .012 * w * w; weft = ((np.floor(w * .8 + 40) + np.floor((u + 40) / 1.7)) % 2); sole = (np.abs(u) < half) & (np.abs(w) < 11) & (np.abs(v.Y - y) < 1.5); shade(v, sole, ROPE[:5], .40 + .22 * weft + .05 * u + .12 * (np.abs(np.abs(u) - half + .8) < .8)); f = lambda U0, W0, H0: (-8 + U0 * cx + W0 * cz, 4.4 + .22 * (W0 + 6) + .012 * W0 * W0 + H0, 3 - U0 * cz + W0 * cx)
    for s in (1, -1): cord(v, [f(0, 9.6, 1), f(s * 2.6, 7.4, 4.4), f(s * 4.6, 2.4, 5), f(s * 4.4, -3.4, 2.6)], 1.05, ROPE[1:], 5., 2, seed=5 + s)          # 발등의 총
    for k in range(5): z0 = 8 - k * 2.3; cord(v, [f(-4.4, z0 - 1.5, 1.2), f(-2.2, z0, 4.4), f(0, z0 + .5, 5.2), f(2.2, z0, 4.4), f(4.4, z0 - 1.5, 1.2)], .8, ROPE[1:], 4., 2, seed=9 + k)
    cord(v, [f(4.3, -3.4, 2.4), f(5.4, -8, 4), f(3, -13, 2.2), f(-2, -16.5, 0), f(-7, -15, -1)], 1.15, ROPE[1:], 5., 2, fray=True, seed=12); cord(v, [f(-4.3, -3.4, 2.4), f(-6.2, -7, 3.6), f(-8.6, -8.6, 1)], 1.15, ROPE[1:], 5., 2, fray=True, seed=15); return strew(v, 20, 4, FALLEN[1:], 16)
def trace_b():
    """부러진 대에 걸린 패랭이 조각과 흰 목화솜. 대에는 발톱이 긁고 지나간 자국"""
    from canes import stalk; v = Vox((-26, 0, -20), (26, 62, 22), 6); mudpatch(v, 15, 2.6, 4); stalk(v, [(-5, 0, -3), (-3, 24, -2.4), (0, 47, -1)], 4.2, 3.7, 3, GREEN, 15., True); shade(v, v.cap((0, 46, -1), (1.4, 53, .6), 3.2, .5) & (v.Y > 46 + 3.4 * hsh(np.floor(np.arctan2(v.X, v.Z) * 2.2), 3.)), OLDER[2:], .6 + .4 * (v.soft - .5))
    for k in range(3): x = -5.6 + k * 2.5; cut = v.cap((x + 1.6, 33 - k * .9, 2.6), (x - 1.8, 21.5 - k * .9, 1.6), .95); shade(v, nd.binary_dilation(v.on, iterations=1) & v.on & cut, [0xd7cf9a, 0xf2ecc4], .6 + 0 * v.X)
    c = np.array([5.4, 42.5, 5.]); d = np.hypot(v.X - c[0] - 3, (v.Z - c[2] + 4) * 1.0); a = np.arctan2(v.X - c[0] - 3, v.Z - c[2] + 4); y = 43 - .55 * (v.X - c[0]) - .10 * v.Z + .8 * np.sin(a * 3); brim = (d < 15.5 + 1.1 * np.sin(a * 9)) & (d > 7.6) & (a > -.9) & (a < 2.1) & (np.abs(v.Y - y) < 1.15); wv = (np.floor(a * 9 + 40) + np.floor((d + 40) / 1.7)) % 2; shade(v, brim, DRY, .42 + .22 * wv - .22 * (np.abs(d - 11.5) < .8) + .14 * (d > 14)); m = v.ell((2.6, 33.4, 7.6), (7.2, 6.6, 6.6)) | v.ell((7.4, 31.2, 8.2), (5.2, 4.9, 4.9)) | v.ell((-1.6, 30.6, 7.8), (4.6, 4.3, 4.3)); v.clay(m, CLOUD, bias=.16, blot=.14); v.g[m] = .10; cord(v, [(3, 40, 5.8), (3.4, 44.5, 4.6), (1, 47.5, 2.4)], .8, INDIGO[1:], 4., 2, seed=3); v.clay(v.line([(-1, 27, 8), (-3, 21, 7.6), (-2.2, 16.5, 7)], 1.5, .5), CLOUD, bias=.06); return strew(v, 20, 7, FALLEN[1:], 14)
def trace_c():
    """동강 난 물미장: 쇠를 씌운 끝이 땅에 박혀 있고, 위는 이빨에 물려 으스러졌다. 찢긴 쪽빛 행전 한 조각"""
    v = Vox((-26, 0, -20), (26, 56, 20), 8); mudpatch(v, 17, 3., 5); a, b = np.array([-7., -2, 1]), np.array([5., 43, -3]); m = v.cap(a, b, 3.3, 3.) & (v.Y > 0); wood(v, m, v.Y, np.arctan2(v.X, v.Z) * 3 + 60, OAK[1:6], 4., lo=.2, hi=.95); t = (v.Y - a[1]) / (b[1] - a[1]); shade(v, m & (np.abs(t - .24) < .055), IRON, .55 + .1 * (v.X + 4), gloss=.5); shade(v, m & (np.abs(((t * 9) % 1) - .5) < .11) & (t > .4) & (t < .86), [0x5a1a1a, 0x8a2622, 0xb63a2e], .5 + 0 * t)
    for i in range(7): k = i * .9; e = b + np.array([np.sin(k) * 2.4, 0, np.cos(k) * 2.4]); wood(v, v.cap(e - [0, 4, 0], e + np.array([np.sin(k) * (1.5 + 2.4 * hsh(i * 1., 3.)), 3.5 + 6.5 * hsh(i * 1., 7.), np.cos(k) * 1.6]), 1.25, .4), v.Y, v.X + 70, OAK[3:], 2. + i)
    for y0 in (33, 38): c = a + (b - a) * ((y0 - a[1]) / (b[1] - a[1])); v.cut(v.ell((c[0] + 2.6, y0, c[2] + 2.4), (1.3, 1.1, 1.5)))
    rag = [(9, 4.4, 8), (13, 3.2, 11), (18, 2, 9), (21, 1.4, 4)]; w = v.line(rag, 3.6, 2.2) & (np.abs(v.Y - np.interp(v.X, [9, 21], [4.6, 1.6]) - .9 * np.sin(v.X * .9 + v.Z * .5)) < 1.05); v.clay(w, INDIGO, bias=.10, blot=.14); v.clay(w & (np.abs((v.X + v.Z) % 6 - 3) < .55), CLOUD, only=True, bias=.0); return strew(v, 21, 11, FALLEN[1:], 15)
def botjim():
    """길손의 봇짐: 보자기가 풀려 칼로 벤 금줄 두 토막과 빈 매듭 셋이 드러났다"""
    v = Vox((-34, 0, -26), (34, 40, 28), 7); m = v.ell((0, 12, -3), (21, 13, 15), 2.5) & (v.Y > 0); v.clay(m, PLUM, bias=.04, blot=.14); w = np.sin((v.Y * .5 + np.abs(v.X) * .6 + v.soft * 6) * .9); v.nudge(m & (w > .84), 1); v.nudge(m & (w < -.84), -1); gap = m & (np.hypot((v.X - 1) / 13.5, (v.Z - 5) / 9.5) < 1) & (v.Y > 15.5); v.cut(gap); lin = v.on & nd.binary_dilation(gap, iterations=1); v.clay(lin, PLUM[:3], only=True, bias=-.20)
    for s, pts in ((1, [(13, 22, 2), (19, 24, 6), (24, 17, 10), (27, 8, 13), (25, 1.6, 17)]), (-1, [(-12, 22, 1), (-19, 23, 3), (-25, 15, 7), (-28, 6, 6), (-31, 1.6, 2)])): q = v.line(pts, 4.4, 2.); thin = q & (np.abs(v.Y - np.interp(np.abs(v.X), [12, 20, 25, 31], [22.4, 23, 14, 2]) + .6 * np.sin(v.Z)) < 2.2); v.clay(thin | (q & (np.abs(v.X) > 22)), PLUM, bias=.14, blot=.12)          # 풀어진 보자기 귀
    for x in (-15, 15): q = m & (np.abs(v.X - x - .05 * (v.Y - 10)) < 1.5); v.clay(nd.binary_dilation(q, iterations=1) & (np.abs(v.X - x) < 1.6) & ~gap, ROPE, bias=-.02)
    cord(v, [(-10, 15, 2), (-7, 20.5, 6), (0, 22, 8), (8, 21, 7), (13, 17, 11), (16, 9, 16), (15, 3, 20), (8, 2.8, 23)], 2.9, snip=True, seed=3); strip(v, 2, 21, 11.4, .1, 15, 3.4, seed=2); cord(v, [(9, 16, -1), (4, 21.5, 1), (-4, 23, 2), (-11, 19, 9), (-15, 9, 15), (-20, 3, 18)], 2.7, snip=True, seed=6); strip(v, -9, 21, 9, -.3, 14, 3.4, seed=5)
    for i, (x, z) in enumerate(((-3.5, 17.5), (1.5, 20.5), (-9.5, 21))): cord(v, [(x + np.sin(t) * 3.6, 2.6 + .5 * np.sin(t * 2 + i), z + np.cos(t) * 3.1) for t in np.linspace(.4, 5.9, 9)], 1.15, ROPE[1:], 5., 2, seed=20 + i); v.clay(v.ell((x + np.sin(.1) * 3.6, 3, z + 3.2), (1.9, 1.7, 1.7)), ROPE[1:], bias=.1)          # 빈 매듭 셋
    return v
def paw():
    """땅에 찍힌 발자국 하나: 쇠의 불이 스며 가장자리가 희끗하다"""
    v = Vox((-9, 0, -10), (9, 2, 11), 3); p, c = print_(v, 0, 0, 0, 1.15); m = (p | c) & (v.Y < 1); rim = nd.binary_dilation(m, structure=np.ones((3, 1, 3), bool)) & ~m & (v.Y < 1); v.put(rim & (hsh(np.floor(v.X), np.floor(v.Z), 2.) < .55), [0x59656d, 0x8b9aa3], glow=.30); v.put(m, [0x15110e, 0x211a15]); return v

# ---- 둔갑한 소쿠리
def sokuri(fake=False):
    """대로 엮은 소쿠리. 가짜는 밑에서 꼬리 끝이 비어져 나오고, 엮은 틈으로 눈이 희끗 비친다"""
    from works import basket, DRYCANE, weave; v = Vox((-30, 0, -30), (30, 30, 30), 5); X, Y, Z = v.X, v.Y, v.Z; r, a = np.hypot(X, Z), np.arctan2(X, Z); w = np.interp(Y, [0, 3, 8, 14], [11, 15.6, 18.8, 20.2]); wall = (r < w) & (r > w - 2.1) & (Y < 14) | (r < w) & (Y < 2.2); weave(v, wall, a * 17 + 200, np.where(Y < 2.2, r + 40, Y * 1.3 + 90), 2.9, DRYCANE, 3.); rim = (np.abs(r - 19.9) < 1.7) & (np.abs(Y - 13.8) < 1.7); shade(v, rim, DRYCANE, .58 + .30 * np.sin(a * 22 + Y * 1.6), grain=.05)
    if not fake:
        for x, z, R, h, l, sd in ((-6, 1, 4.6, 19, (-.10, .05), 1.), (4.5, -4.5, 4.2, 17, (.12, -.06), 2.), (3.6, 6, 3.8, 15, (.1, .14), 3.), (-4, -8, 3.6, 14, (-.06, -.1), 4.)): q = Vox((-30, 0, -30), (30, 30, 30), 5); sprout(q, x, z, R, h, sd, l, 7); k = q.on & (np.hypot(X, Z) < 17.4); k = np.roll(k, 3, 1); c = np.roll(q.c, 3, 1); n = k & ~v.on; v.on |= n; v.c[n] = c[n]          # 캐어 담은 죽순
    else:
        lid = (r < 18.4) & (np.abs(Y - 13.2 - 2.6 * np.cos(np.clip(r / 19, 0, 1) * 1.57)) < 1.3); weave(v, lid, X + 200, Z + 200, 2.9, DRYCANE, 7.)
        for s in (1, -1): q = (np.abs(X - s * 6.2) < 2.4) & (np.abs(Y - 9.2 + .35 * s * (X - s * 6.2)) < 1.) & (Z > 0) & v.on & (r > w - 1.2); v.put(q, [0x9db2c0, 0xe2edf2], glow=.75)
        t = v.line([(9, 2.5, -15), (15, 3.4, -20), (20, 5, -19), (24, 8.5, -14)], 4.2, 2.2); v.clay(t, PELT, bias=.04, blot=.2); v.clay(t & (X > 19.5), SOCK, only=True, bias=.0)
    return v
def tube():
    """대통: 밥을 지을 만큼 굵은 대 한 마디"""
    v = Vox((-9, 0, -9), (9, 20, 9), 4); a, b = np.array([-4.4, 3.4, 0]), np.array([4.4, 15.6, 0]); d = (b - a) / np.linalg.norm(b - a); q = (v.X - a[0]) * d[0] + (v.Y - a[1]) * d[1]; L = np.linalg.norm(b - a); r = np.sqrt((v.X - a[0] - q * d[0]) ** 2 + (v.Y - a[1] - q * d[1]) ** 2 + v.Z ** 2); R = 4.9 + .7 * (np.abs(q - 2.2) < .9); m = (q > -.6) & (q < L + .8) & (r < R); k = np.arctan2(v.Z, (v.X - a[0]) * -d[1] + (v.Y - a[1]) * d[0]); shade(v, m, GREEN[1:], .50 + .26 * np.cos(k - .9) + .14 * (hsh(np.floor(k * 3), 2.) - .5), gloss=.35); shade(v, m & (np.abs(q - 2.2) < .9), GREEN[3:], .6 + .2 * np.cos(k - .9)); end = m & (q > L - .4); v.cut(end & (r < 3.3)); v.put(m & (q > L - 2.2) & (r > 3.2) & (q > L - .5), [0xd8cf98, 0xf3edc4]); v.put(m & (q > L - 1.6) & (q < L - .3) & (r < 3.4), [0x8d8a58, 0xb9b47c]); return v
ALL = {'trace_a': (trace_a, U), 'trace_b': (trace_b, U), 'trace_c': (trace_c, U), 'botjim': (botjim, U), 'paw': (paw, .03), 'sokuri': (sokuri, U), 'sokuri_b': (lambda: sokuri(True), U), 'loot.tube': (tube, U)}
HIGH = {'loot.tube'}; TINT = {}; SHADY = {}; FAR = {'trace_a': 1, 'trace_b': 1, 'trace_c': 1, 'botjim': 1, 'sokuri': 1, 'sokuri_b': 1}; EASE = {k: 1 for k in ('trace_a', 'trace_b', 'trace_c', 'botjim')}
