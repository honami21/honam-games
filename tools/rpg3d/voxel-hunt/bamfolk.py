"""대숲마을 사람 열한 명. 빚는 법과 부위의 이름은 folk.py 와 같고, 몸짓은 rpg3d/voxel/hunt/folk.js 에 있다.
바닥에 놓고 쓰는 것(숫돌, 모탕, 캐던 죽순)은 그 사람의 아랫몸(base)에 함께 빚는다. 걸음을 옮기는 아이는 다리(legL, legR)가 따로다."""
import numpy as np
from vox import Vox, nd, hsh
from people import mirror, folds, out, SKIN, HAIR, HEMP, ROPE, U
from folk import (skull, ears, features, headv, cap_hair, scarf, beard, torso, neck, collar, sash, skirt, trousers, feet, arms, rig, alive, base, chestv, RIG,
    sleeve, forearm, thumb, CREAM, WHITE, SAGE, NAVY, RED, LEATHER, INDIGO, YELLOW, JADE, PLUM, MOSS, BROWN, SOOT, STRAW, TAN, OLD, WOODY, BRASS, IRON, PORC, CLAY)
DEEP = [0x16302c, 0x21453c, 0x305b4d, 0x447563, 0x5f937c]; INK = [0x1f2230, 0x2c3143, 0x3c4359, 0x515a72, 0x6b758d]; RUST = [0x56291b, 0x783b24, 0x9a5131, 0xb96c43, 0xd48b5d]; ASH = [0x5b5865, 0x7c7884, 0x9e9aa2, 0xbfbbbd, 0xdad6d4]; CHAR = [0x17151b, 0x232028, 0x312d36, 0x423d47, 0x57515b]
CANE = [0x36521f, 0x4b6d2c, 0x648a3b, 0x82a650, 0xa5c26e]; SPLIT = [0x86682f, 0xab8842, 0xcba85b, 0xe2c67c, 0xf3dfa6]; LEAF = [0x2f4d22, 0x446a2c, 0x5f8a3a, 0x7ea84e, 0xa0c468]; HUSK = [0x3f2a1c, 0x5c3f28, 0x7b5836, 0x9a7448, 0xb99460]; SOIL = [0x3a281e, 0x503829, 0x684b36, 0x806046]; STONE = [0x3d424a, 0x535a61, 0x6c747a, 0x889096, 0xa6adb0]; WINE = [0x3d1519, 0x581d20, 0x782a28, 0x963c33, 0xb25343]; FRESH = [0x566a3c, 0x70864d, 0x8ca163, 0xabba7e, 0xc9d19d]

def limbs(P, La, Lf, cols, skin, more, r=3.2, bare=True, flare=.8):
    """팔. more 는 팔뚝에 덧빚는 것(손목의 가죽띠). 거울로 뒤집기 전에 빚어야 색이 들어간다"""
    a = sleeve(La, cols, r); f = thumb(forearm(Lf, cols, skin, None, r + .1, flare, bare), Lf, 1, skin); more(f); P['armL'], P['armR'], P['foreL'], P['foreR'] = a, mirror(a), f, mirror(f)

def cane(v, a, b, r, cols=CANE, gap=11., phase=0., r1=None):
    """대 한 토막. 마디마다 테가 도드라지고 그 밑이 한 겹 어둡다"""
    a, b = np.array(a, float), np.array(b, float); d = (b - a) / np.linalg.norm(b - a); m = v.cap(a, b, r, r1); v.clay(m, cols, bias=.03, blot=.05, gloss=.25); t = ((v.X - a[0]) * d[0] + (v.Y - a[1]) * d[1] + (v.Z - a[2]) * d[2] + phase + 220) % gap; k = v.cap(a, b, r + .6, None if r1 is None else r1 + .6) & (t < 1.3); v.clay(k, cols, bias=.18); v.nudge(m & (t > 1.3) & (t < 2.5), -1); return m
def sprig(v, at, out_, n, size, seed=1, cols=LEAF, down=.45, spread=1.):
    """댓잎 한 무리: 한 자리에서 부챗살처럼 뻗고 끝이 처진다"""
    r = np.random.default_rng(seed); at = np.array(at, float); o = np.array(out_, float); o /= np.linalg.norm(o)
    for i in range(n): d = o + r.normal(size=3) * .55 * spread; d /= np.linalg.norm(d); L = size * (.75 + .5 * r.random()); mid = at + d * L * .5; tip = at + d * L - np.array([0, down * L * .6, 0]); v.clay(v.cap(at, mid, .7, 1.25) | v.cap(mid, tip, 1.25, .45), cols, bias=(i % 3 - 1) * .12)
def weave(v, m, k=1.5, turn=7.):
    """엮은 결: 씨줄과 날줄이 번갈아 올라온다"""
    a = np.arctan2(v.X - getattr(v, 'cx', 0), v.Z - getattr(v, 'cz', 0)); v.nudge(m & ((np.floor((a + 7) * turn) + np.floor((v.Y + 60) / k)) % 2 == 0), -1)
def hamper(v, x, y, z, r, h, cols=SPLIT, seed=0, lip=True, flare=1.16, full=None):
    """대바구니: 밑이 좁고 위가 벌어진다"""
    q = v.part(x - r * flare - 2, x + r * flare + 2, y - 1, y + h + 3, z - r * flare - 2, z + r * flare + 2); q.cx, q.cz = x, z; m = q.lathe([(y, r * .86, r * .86), (y + h * .25, r, r), (y + h, r * flare, r * flare)], c=(x, z)); q.clay(m, cols, bias=-.02, blot=.10); weave(q, m, 1.6, max(4., r * .9)); q.cut(q.lathe([(y + 1.5, r * .8, r * .8), (y + h + 1, r * flare - 1.3, r * flare - 1.3)], c=(x, z)))
    if lip: e = q.lathe([(y + h - 1.1, r * flare + .7, r * flare + .7), (y + h + .7, r * flare + .7, r * flare + .7)], c=(x, z)) & ~q.lathe([(y + h - 2, r * flare - 1.2, r * flare - 1.2), (y + h + 2, r * flare - 1.2, r * flare - 1.2)], c=(x, z)); q.clay(e, cols, bias=.16)
    if full is not None: q.put(q.rod(y + h * .5, y + h - .6, r * .98, r * 1.08, c=(x, z)), full, grain=.6)
def ground_shoot(v, x, z, h, r, lean=0., seed=0):
    """땅을 뚫고 나온 죽순: 겹겹의 껍질과 끝의 푸른 잎끝"""
    t = np.clip(v.Y / h, 0, 1); m = (np.hypot(v.X - x - lean * v.Y, v.Z - z) < r * np.sqrt(np.clip(1 - t ** 1.7, 0, 1))) & (v.Y < h); v.clay(m, HUSK, bias=.02, blot=.14); a = np.arctan2(v.X - x - lean * v.Y, v.Z - z); w = (v.Y + 1.6 * np.abs(((a * 1.6 + np.floor(v.Y / 4.2) * 1.7 + 40) % 3.14) - 1.57)) % 4.2; v.nudge(m & (w < 1.1), -2); v.nudge(m & (w > 3.2), 1); v.clay(v.cap((x + lean * h, h - 2.2, z), (x + lean * h + .7, h + 2.2, z + .4), 1.1, .4), LEAF, bias=.1)

# ---- 한 사람씩
def headman():
    """왕대 어른(촌장): 대처럼 마른 큰 키, 청록 도포, 검은 갓과 대구슬 갓끈, 꼭대기에 아직 잎이 돋는 왕대 지팡이"""
    P = {}; W, N, SX, SH, La, Lf = 38, 56.5, 9.2, 51.4, 10.2, 9.4
    v = base(W); m = skirt(v, 3., 40, 8.3, 12.4, DEEP, 8, .55); feet(v, 4.6, WHITE, SOOT, 1., 7., up=4.2); o = out(m) & (v.Z > 1); u = v.X - 1.5 - (40 - v.Y) * .06; v.nudge(m & (v.Y < 5.4) & (v.Y > 4.2), -1); v.clay(o & (np.abs(u) < 1.1) & (v.Y > 3.6), DEEP, bias=.12); v.nudge(m & (np.abs(u - 1.8) < .9) & (v.Z > 1), -1)
    for dx, y in ((1.4, 15.5), (4.2, 19.)): v.clay(v.line([(dx * .8, 39.5, 9.2), (dx + .5, 30, 10.8), (dx + .9, y + 4, 12.)], .62), SPLIT, bias=-.10); v.clay(v.cap((dx + .9, y + 4, 12.), (dx + 1., y, 12.5), .8, 1.25), WINE, bias=.10)
    P['base'] = v; v = chestv(W, N, SX); H = N - W; m = torso(v, W, N, SX, DEEP, 5.7); neck(v, H, OLD); collar(v, m, H, WHITE, WHITE); v.clay(v.lathe([(.0, SX + .2, 7.2), (1.5, SX + .1, 7.1)], p=2.5), SPLIT, bias=-.06); v.clay(v.ell((2., .8, 7.4), (1.5, 1.2, 1.2)), SPLIT, bias=.04); P['chest'] = v
    v = headv(3, 30, -18, 18, -20, 18); skull(v, OLD); cap_hair(v, WHITE, 9., 1.2, .2, -.06); ears(v, OLD); beard(v, WHITE, 11.5, 4.5); features(v, 'open', 0xf2ece2, 'none', thick=2); q = np.hypot(v.X, v.Z + .7); v.clay(v.ell((0, 9.6, -.7), (7.5, 5., 8.4), 2.5) & (v.Y > 8.7 + .02 * v.X ** 2 * (v.Z > 0)) & (v.Y < 11.4), SOOT, bias=.06)
    v.cut((v.Y > 11.6) & (v.kind == 2)); brim = (q < 14.8) & (np.abs(v.Y - 12.9 + .011 * q ** 2) < .85) & (q > 4.); v.clay(brim, SOOT, bias=.10, blot=.03); v.nudge(brim & (q > 13.6), 1); v.nudge(brim & (np.abs(q - 9.6) < .6), -1); c = v.lathe([(11.4, 6.2, 6.2, -.7), (13, 5.7, 5.7, -.7), (21.4, 5., 5., -.7)]); v.clay(c, SOOT, bias=.14, gloss=.2); v.nudge(c & (v.Y > 20.2), 1); v.nudge(c & (v.Y < 14.4), -1); a = np.arctan2(v.X, v.Z + .7); v.nudge(brim & (np.abs((a * 7.6 + 40) % 1 - .5) < .14), 1)
    for s in (1, -1):
        b = v.line([(s * 7.4, 11.4, 1.4), (s * 7.0, 3.5, 3.6), (s * 5.2, -3.5, 7.6), (s * 1.9, -10, 9.6), (s * .6, -15.5, 9.4)], .95); v.clay(b, SPLIT, bias=.08, gloss=.2); v.nudge(b & (np.floor((v.Y + 40) / 1.5) % 2 == 0), -2)
    v.clay(v.ell((0, -16.4, 9.4), (1.3, 1.6, 1.3)), RED, bias=.1); P['head'] = v; alive(P, OLD); arms(P, La, Lf, DEEP, OLD, WHITE, flare=2.9, r=3.5)
    s = Vox((-13, 0, -13), (13, 88, 13), 6); cane(s, (0, 0, 0), (0, 74, 0), 1.9, CANE, 12.5, 4.); s.clay(s.cap((0, 0, 0), (0, 2.4, 0), 2.5), IRON, bias=.1, gloss=.4)
    for i, (y, a) in enumerate(((58.5, 20), (71, 200), (71, 300), (73.6, 90))): d = np.radians(a); tip = np.array([np.sin(d) * 5, y + 4.5, np.cos(d) * 5]); s.clay(s.cap((0, y, 0), tip, .8, .6), CANE, bias=-.05); sprig(s, tip, (np.sin(d), .25, np.cos(d)), 5, 8.5, 20 + i)
    sprig(s, (0, 74, 0), (0, 1, .1), 5, 9., 5, down=.1); P['staff'] = s; rig('headman', W, N, SX, SH, La, Lf, 80, 1.5, .4); return P

def forgegran():
    """무쇠 할머니(대장간): 쇠돌 아저씨의 스승. 떡 벌어진 어깨, 검붉은 머릿수건, 그을린 가죽 앞치마. 숫돌에 칼을 간다"""
    P = {}; W, N, SX, SH, La, Lf = 32.5, 49, 11.4, 44.2, 9.8, 9.
    v = Vox((-20, 0, -17), (20, 40, 42), 5); m = skirt(v, 2.4, 34.5, 9.6, 13.8, INK, 9, .6); feet(v, 5.4, LEATHER, LEATHER, 1.1, 6.6, up=3.8); a = out(m) & (v.Z > 1) & (np.abs(v.X) < 9.2 + (34 - v.Y) * .06) & (v.Y > 7.5) & (v.Y < 34.5); a |= out(a | m) & a; v.clay(a, LEATHER, bias=.07, blot=.2); rim = (np.abs(v.X) > 7.9 + (34 - v.Y) * .06) | (v.Y < 8.8); v.nudge(a & rim, -1)
    for x, y, r in ((-4.4, 15, 1.9), (3.2, 20.4, 1.5), (5.4, 12.6, 1.3)): v.clay(a & (np.hypot(v.X - x, (v.Y - y) * .8) < r), CHAR, only=True, bias=-.05)
    # 모탕 위의 숫돌과 물그릇
    z = 24.5; q = v.lathe([(0, 10.8, 10.2), (4, 9.6, 9.2), (23.6, 9.2, 8.8)], c=(0, z)) & (v.Y > 0); v.clay(q, BROWN, bias=-.02, blot=.2); w = np.arctan2(v.X, v.Z - z); v.nudge(q & (np.abs((w * 5 + np.sin(v.Y * .3) * .5 + 40) % 2 - 1) < .25), -1); top = q & (v.Y > 22.4); v.clay(top, WOODY, only=True, bias=.16); v.nudge(top & (np.abs((np.hypot(v.X, v.Z - z) + 40) % 2.6 - 1.3) < .45), -1)
    st = (np.abs(v.X) < 3.9) & (np.abs(v.Z - z) < 8.9) & (v.Y > 23.) & (v.Y < 28.6 - .9 * (1 - ((v.Z - z) / 8.9) ** 2)); v.clay(st, STONE, bias=-.16, gloss=.35); v.nudge(st & (np.abs(v.X) > 3.), -1); v.clay(v.lathe([(23.4, 2.2, 2.2), (25., 3.2, 3.2), (26.8, 3.5, 3.5)], c=(6.6, z + 2.8)), CLAY, bias=.16, gloss=.3); v.put(v.rod(25.9, 27., 2.7, 2.7, c=(6.6, z + 2.8)), [0x5f86a0, 0x86acc0, 0xa8c8d2], gloss=.8); P['base'] = v
    v = chestv(W, N, SX); H = N - W; m = torso(v, W, N, SX, INK, 6.6, wide=.7); neck(v, H, TAN); collar(v, m, H, CREAM, WHITE); b = out(m) & (v.Z > 1) & (np.abs(v.X) < 7.4) & (v.Y < H * .60 - .02 * v.X ** 2); v.clay(b, LEATHER, bias=.09, blot=.18); v.nudge(b & ((np.abs(v.X) > 6.3) | (v.Y > H * .60 - .02 * v.X ** 2 - 1.3)), -1)
    for s in (1, -1): v.clay(out(m) & (np.abs(v.X - s * (6.4 + (v.Y - H * .5) * .10)) < 1.3) & (v.Y > H * .5) & (v.Y < H * .93), LEATHER, bias=.0); v.clay(v.ell((s * 6.1, H * .50, 8.), (1.4, 1.4, 1.4)), BRASS, bias=.1, gloss=.6)
    sash(v, .5, SX + 1.1, 9.4, CHAR, 1, 2.3); P['chest'] = v
    v = headv(3); skull(v, TAN); cap_hair(v, ASH, 9.2, 1.4, .5, -.02); ears(v, TAN, .8); scarf(v, WINE, -1); k = (0, 4.6, -9.6); v.clay(v.ell(k, (4.4, 3.9, 3.6)), ASH, bias=.02); v.nudge(v.ell(k, (4.6, 4.1, 3.8)) & (np.abs((np.hypot(v.X, v.Y - k[1]) + 40) % 2.2 - 1.1) < .4), -1); v.clay(v.cap((-8., 5.4, -9.8), (8., 4.4, -9.8), .95), IRON, bias=.2, gloss=.6)
    features(v, 'open', 0xd8d4d2, 'line', lip=0x7c3c2a, thick=2); [v.front(x + .5, y + .5, c, glow=1 / 15) for x, y, c in ((-5, 9, 0xd8d4d2), (4, 9, 0xd8d4d2), (-3, 7, 0xd8d4d2), (2, 7, 0xd8d4d2), (-4, 2, 0xb4603a), (3, 2, 0xb4603a), (-3, 0, 0xb4603a), (2, 0, 0xb4603a), (-5, 1, 0x4a3430), (-4, 1, 0x4a3430), (-5, 2, 0x5a4038))]; P['head'] = v; alive(P, TAN, True, 'open')
    def strap(q): w = q.lathe([(-Lf + .4, 4., 4.1), (-Lf * .5, 4.5, 4.6)]); q.clay(w, LEATHER, bias=.04); q.nudge(w & (np.abs(q.Y + Lf * .74) < .6), -1)
    limbs(P, La, Lf, INK, TAN, strap, 4.2)
    # 갈고 있는 칼: 자루가 원점, 날이 +z 로 뻗는다
    b = Vox((-5, -4, -10), (5, 4, 46), 9); h = (np.abs(b.X) < 1.5) & (np.abs(b.Y) < 1.3) & (b.Z > -8) & (b.Z < 4); b.clay(h, WOODY, bias=-.05); b.nudge(h & (np.abs((b.Z + 40) % 2.4 - 1.2) < .5), -1); b.clay((np.abs(b.X) < 2.8) & (np.abs(b.Y) < 1.9) & (b.Z > 3.6) & (b.Z < 5.4), BRASS, bias=.05, gloss=.5); e = b.X - .0034 * (b.Z - 5) ** 2 * .6; f = (e > -2.2) & (e < 2.1 - np.maximum(0, b.Z - 38) * .5) & (np.abs(b.Y) < .8) & (b.Z > 5) & (b.Z < 44.5); b.clay(f, IRON, bias=.22, gloss=.7); b.clay(f & (e < -.9), [0x9aa4ae, 0xbac4ca, 0xd8dfe0, 0xeef2f0], only=True, bias=.1, gloss=.9); P['blade'] = b
    rig('forgegran', W, N, SX, SH, La, Lf, 68, 9, 1.); return P

def combwife():
    """참빗 아주머니(죽세공방): 짚방석에 앉아 바구니를 엮는다. 쪽머리에 꽂은 참빗, 곁에는 엮은 것과 쪼갠 댓살"""
    P = {}; W, N, SX, SH, La, Lf = 14.5, 31, 8., 26.4, 8.6, 7.8
    v = Vox((-30, 0, -20), (30, 24, 26), 5); c = v.ell((0, 1.4, 1.), (16.4, 2.9, 14.6), 2.6) & (v.Y > 0); v.clay(c, STRAW, bias=-.10, blot=.08); q = np.hypot(v.X / 16.4, (v.Z - 1) / 14.6); v.nudge(c & (np.abs((q * 7 + 40) % 1 - .5) < .16), -1)
    a = np.arctan2(v.X, v.Z + .6); w = np.sin(a * 7 + np.sin(v.Y * .3) * .8); m = (np.hypot(v.X, (v.Z + .4) / .92) < np.interp(v.Y, [2.6, 4., 7, 11, 15, 18], [12.6, 12.4, 11.4, 9.8, 8.4, 7.2]) + w * .5) & (v.Y > 2.6) & (v.Y < 17.5)
    for s in (1, -1): m |= v.cap((s * 5, 7.6, 1), (s * 12.4, 6.6, 9.4), 5.4, 4.3) | v.cap((s * 12.4, 6.4, 9.4), (s * 2.6, 5., 13.4), 4.2, 3.2)          # 책상다리
    m &= v.Y > 2.4; v.clay(m, SAGE, bias=-.06, blot=.06); folds(v, m, .55, 6.4, sharp=.85); v.nudge(m & (np.abs(v.X - 1.) < .8) & (v.Z > 5), -1); v.clay(v.ell((8.2, 3.4, 15.), (3.4, 1.8, 2.3)), WHITE, bias=.02)
    hamper(v, 22, .5, 5, 6., 9.5, SPLIT); hamper(v, 20.5, 11.2, 4.4, 4.4, 5., CANE); v.cx, v.cz = -22, 2; tr = v.lathe([(.4, 7., 7.), (2.6, 8., 8.)], c=(-22, 2)) & ~v.lathe([(1.6, 6.4, 6.4), (4, 7.2, 7.2)], c=(-22, 2)); v.clay(tr, SPLIT, bias=-.06); weave(v, tr, 1.4, 6); v.cx = v.cz = 0
    for i in range(7): z = -2 + i * 1.5; v.clay(v.line([(-27 + (i % 3), 3.2 + (i % 2) * 1.2, z - 3), (-20, 3.6 + (i % 3) * .9, z), (-14.6, 3. + (i % 2), z + 5)], .8), CANE if i % 3 == 0 else SPLIT, bias=.06)
    P['base'] = v; v = chestv(W, N, SX); H = N - W; m = torso(v, W, N, SX, RUST, 5.3); neck(v, H, SKIN); collar(v, m, H, CREAM, WHITE, SAGE); v.clay(v.lathe([(-2.2, SX + 1.3, 8.6), (.4, SX + .8, 7.8)], p=2.3), SAGE, bias=.0); P['chest'] = v
    v = headv(3); skull(v, SKIN); cap_hair(v, HAIR, 9.5, 1.5, .4); v.cut((v.Z > 4.4) & (np.abs(v.X) < .7) & (v.Y > 9.4) & (v.Y < 12) & (v.kind == 2)); ears(v, SKIN, .8); k = (0, 5.4, -9.4); v.clay(v.ell(k, (4.8, 4.2, 3.8)), HAIR, bias=.04); v.nudge(v.ell(k, (5., 4.4, 4.)) & (np.abs((np.hypot(v.X, v.Y - k[1]) + 40) % 2.2 - 1.1) < .4), -1); v.clay(v.cap((-7.6, 5.8, -9.8), (7.6, 4.8, -9.8), .8), BRASS, gloss=.5)
    u, w = (v.X - 4.2) * .84 - (v.Y - 13.2) * .54, (v.X - 4.2) * .54 + (v.Y - 13.2) * .84; cb = (np.hypot(u * .86, w) < 4.) & (w > -.4) & (np.abs(v.Z + .8 + .2 * u) < .9); v.clay(cb, SPLIT, bias=.08, gloss=.3); v.clay(cb & (w > 2.6), WINE, only=True, bias=.15); v.nudge(cb & (w < 2.6) & (np.abs((u + 40) % 1.8 - .9) < .45), -2); features(v, 'girl', 0x3a2420, 'smile', False, 0xb8403a); P['head'] = v; alive(P, SKIN, True, 'open'); arms(P, La, Lf, RUST, SKIN, None, True, 3.1)
    # 엮는 바구니: 아래는 촘촘하고 위로는 날대가 삐죽삐죽 벌어졌다
    b = Vox((-16, -2, -16), (16, 18, 16), 9); q = b.lathe([(0, 6.2, 6.2), (1.6, 7.4, 7.4), (6.2, 8.6, 8.6)]); b.clay(q, SPLIT, bias=-.02, blot=.08); weave(b, q, 1.5, 7.); b.cut(b.lathe([(1.4, 5.8, 5.8), (7, 7.5, 7.5)]))
    for i in range(18): a = i / 18 * 6.283; s, c = np.sin(a), np.cos(a); L = 1 + .18 * np.sin(i * 2.6); b.clay(b.line([(s * 8., 5, c * 8.), (s * 9.6, 10 * L, c * 9.6), (s * 12.4, 14.6 * L, c * 12.4)], .75, .55), CANE if i % 3 == 0 else SPLIT, bias=.10)
    b.clay(b.line([(8.6, 6.6, 1), (11, 7.4, 4.4), (11.6, 8.4, 9.6), (9.6, 7.6, 14.6)], .7), SPLIT, bias=.16); P['weave'] = b; rig('combwife', W, N, SX, SH, La, Lf, 49, 6, .8); return P

def boltman():
    """빗장 아재(다락 창고): 상투에 망건, 우람한 배, 키만 한 문빗장을 짚고 꾸벅꾸벅 존다"""
    P = {}; W, N, SX, SH, La, Lf = 36.5, 55.5, 12.2, 50.4, 11., 9.8
    v = base(W); trousers(v, W, HEMP, 7.2, 6.4, 13, INDIGO); feet(v, 6.4, ROPE, ROPE, 1.14, 0, 6.)
    for s in (1, -1): q = v.lathe([(3.6, 3.5, 3.7), (9, 4.1, 4.3), (14, 4.5, 4.7)], c=(s * 6.4, 0)); v.clay(q, INDIGO, bias=.0); v.nudge(q & (np.abs((v.Y - v.X * s * .3 + 40) % 3. - 1.5) < .45), -1)
    P['base'] = v; v = Vox((-20, -9, -16), (20, 25, 17), 7); H = N - W; m = torso(v, W, N, SX, HEMP, 7.2, wide=1.2); belly = v.ell((0, 5.2, 3.2), (10.8, 7.6, 7.6), 2.3); v.clay(belly, HEMP, blot=.06); m = m | belly; neck(v, H, TAN); collar(v, m, H, CREAM, WHITE); e = out(m); vest = e & ((np.abs(v.X) > 4.2 + (H * .9 - v.Y) * .10) | (v.Z < 0)) & (v.Y < H * .94); v.clay(vest, MOSS, bias=-.10, blot=.07); f = vest & (v.Z > 0) & (np.abs(v.X) < 5.8 + (H * .9 - v.Y) * .10); v.clay(f, CHAR, only=True, bias=.05); v.nudge(vest & (v.Y < -1.8), -1)
    sash(v, -.4, SX + 2., 11., RUST, 1, 2.4); k = (-8.6, -4.2, 9.6); v.clay((np.abs(np.hypot(v.X - k[0], v.Y - k[1]) - 2.6) < .7) & (np.abs(v.Z - k[2]) < .8), BRASS, gloss=.6); P['chest'] = v; q = Vox((-8, -12, -4), (8, 4, 4), 4)
    for i, a in enumerate((-24, 2, 24)): d = np.radians(a); tip = (np.sin(d) * 9., -np.cos(d) * 9., .4 * i); q.clay(q.cap((np.sin(d) * 2, -np.cos(d) * 2, .4 * i), tip, .8), IRON if i == 1 else BRASS, bias=.1, gloss=.6); q.clay(q.ell((tip[0] + 1.2, tip[1] + .6, tip[2]), (1.6, .9, .8)) | q.ell((tip[0] + 1.2, tip[1] + 2.5, tip[2]), (1.5, .7, .8)), IRON if i == 1 else BRASS, bias=.14, gloss=.6)
    P['keys'] = q; v = headv(3); skull(v, TAN); cap_hair(v, HAIR, 9.6, 1.2, .1); ears(v, TAN); beard(v, HAIR, 2.2, 5.6); b = v.ell((0, 9.8, -.6), (7.8, 5.2, 8.6), 2.5) & (v.Y > 8.9 + .02 * v.X ** 2 * (v.Z > 0)) & (v.Y < 11.9); v.clay(b, CHAR, bias=.1); v.nudge(b & (np.abs((np.arctan2(v.X, v.Z) * 8 + 40) % 1.4 - .7) < .2), -1); v.clay(v.ell((0, 11.4, 7.4), (1.3, 1.1, 1.)), JADE, bias=.2, gloss=.6)
    v.clay(v.rod(15., 20.2, 2.5, 2.1, c=(0, -1.6)) | v.ell((0, 20.4, -1.6), (2.9, 1.9, 2.9)), HAIR, bias=.08); v.clay(v.rod(15.2, 16.6, 2.9, 2.9, c=(0, -1.6)), RUST, bias=.1); features(v, 'open', 0x1a1216, 'line', thick=2); P['head'] = v; alive(P, TAN, True, 'open'); arms(P, La, Lf, HEMP, TAN, None, True, 4.1)
    # 문빗장: 네모진 통나무. 땅에 세워 두 손을 얹는다
    b = Vox((-7, 0, -7), (7, 52, 7), 9); m = (np.abs(b.X) < 2.7) & (np.abs(b.Z) < 2.4) & (b.Y < 45); b.clay(m, WOODY, bias=.02, blot=.16); b.nudge(m & (np.abs((b.X * 1.3 + np.sin(b.Y * .11) * 1.4 + 40) % 2.6 - 1.3) < .35), -1)
    for y0, y1 in ((0, 4.), (41.4, 46.), (21, 23.4)): b.clay((np.abs(b.X) < 3.4) & (np.abs(b.Z) < 3.1) & (b.Y > y0) & (b.Y < y1), IRON, bias=.10, gloss=.45)
    for y in (2., 43.7): b.clay(b.ell((0, y, 3.2), (1., 1., .9)), BRASS, gloss=.6)
    P['bolt'] = b; rig('boltman', W, N, SX, SH, La, Lf, 78, 4, .6); return P

def ricecook():
    """대통밥집 주인: 불룩한 배에 긴 앞치마, 허리춤의 주걱, 부채로 찜통 불을 부친다"""
    P = {}; W, N, SX, SH, La, Lf = 32, 48.5, 10.8, 43.8, 9.2, 8.2
    v = base(W); trousers(v, W, NAVY, 6.3, 5.8, 9, WHITE); feet(v, 5.8, WHITE, SOOT, 1.08); m = v.lathe([(9.5, 12.4, 10.6), (22, 12.6, 11.6), (34, 11.6, 11.4)], p=2.5); a = m & ~nd.binary_erosion(m, iterations=1) & (v.Z > 1.) & (np.abs(v.X) < 10.) & (v.Y > 10) & (v.Y < 33.5); v.clay(a, CREAM, bias=.12, blot=.10); v.nudge(a & ((np.abs(v.X) > 8.9) | (v.Y < 11.2)), -1); [v.nudge(a & (np.hypot(v.X - x, v.Y - y) < r), -1) for x, y, r in ((-3.4, 18, 2.2), (4.2, 23.6, 1.7), (2., 14, 1.4))]; P['base'] = v
    v = Vox((-19, -8, -16), (19, 24, 18), 7); H = N - W; m = torso(v, W, N, SX, YELLOW, 6.6, wide=1.2); belly = v.ell((0, 4.4, 3.4), (11., 7.4, 8.2), 2.3); v.clay(belly, YELLOW, bias=-.02, blot=.05); m = m | belly; neck(v, H, SKIN); collar(v, m, H, CREAM, WHITE); b = out(m) & (v.Z > 1) & (np.abs(v.X) < 7.6) & (v.Y < H * .58); v.clay(b, CREAM, bias=.14, blot=.10); v.nudge(b & ((np.abs(v.X) > 6.5) | (v.Y > H * .58 - 1.3)), -1); v.nudge(b & (np.hypot(v.X + 2.6, v.Y - 3.4) < 1.8), -1); sash(v, -2.4, SX + 2., 12.1, INDIGO, -1, 1.5)
    for s in (1, -1): v.clay(out(m) & (np.abs(v.X - s * (6. - (v.Y - H * .5) * .14)) < 1.1) & (v.Y > H * .5) & (v.Y < H * .95), CREAM, bias=.08)
    v.clay(v.cap((7.6, -4.6, 10.6), (9.6, 4.4, 10.4), .9) | v.ell((10., 6.8, 10.4), (2.5, 3.5, 1.1)), SPLIT, bias=.04); P['chest'] = v
    v = headv(3); skull(v, SKIN); v.clay(v.ell((0, 2.4, 1.6), (6.4, 3.6, 6.2), 2.6), SKIN, bias=.22, deep=.38, blot=.03, grain=0, lift=True); cap_hair(v, HAIR, 9.4, .8, .2); ears(v, SKIN); scarf(v, WHITE, 1); features(v, 'smile', 0x1a1216, 'open', True, thick=2); P['head'] = v; alive(P, SKIN, False, 'shut'); arms(P, La, Lf, YELLOW, SKIN, None, True, 3.8)
    # 부채: 댓살이 방사로 퍼진 둥근 부채
    f = Vox((-11, -7, -4), (11, 22, 4), 9); cane(f, (0, -6, 0), (0, 4, 0), 1.1, CANE, 5.); q = np.hypot(f.X, (f.Y - 12) * .96); d = (q < 9.2) & (np.abs(f.Z) < .8); f.clay(d, CREAM, bias=.10, blot=.06); a = np.arctan2(f.X, f.Y - 1.); f.nudge(d & (np.abs((a * 7 + 40) % 1.3 - .65) < .2) & (f.Y > 3), -1); f.clay(d & (q > 8.1), LEAF, only=True, bias=.02); [f.clay(d & (np.abs((f.X - x) * np.cos(t) + (f.Y - y) * np.sin(t)) < .1 + 1.3 * (1 - (np.hypot(f.X - x, f.Y - y) / 5.4) ** 2)) & (np.hypot(f.X - x, f.Y - y) < 5.2), LEAF, only=True, bias=b) for x, y, t, b in ((-1.4, 12.4, .5, -.15), (2.6, 13.4, -.45, .05), (.4, 10.6, 1.4, .1))]; P['fan'] = f
    rig('ricecook', W, N, SX, SH, La, Lf, 67, 2, .3); return P

def piper():
    """가락이: 못가의 바위에 걸터앉아 대금을 부는 댕기머리 소년"""
    P = {}; W, N, SX, SH, La, Lf = 21, 36, 7., 31.6, 7.2, 6.6
    v = Vox((-20, 0, -20), (20, 27, 24), 5); k = nd.gaussian_filter(v.rough, 2.2); k = (k - k.mean()) / k.std(); m = ((np.abs(v.X / (16 + k * .5)) ** 2.6 + np.abs((v.Z + 4.6) / (12.4 + k * .5)) ** 2.6 + np.abs(v.Y / (18.4 + k * .4)) ** 3.4) < 1); v.clay(m, STONE, bias=-.14, blot=.22); v.nudge(m & (np.abs(k) < .10), -1); mo = m & (v.Y > 13.4 + 2.2 * np.sin(v.X * .33) + k * .9) & ((np.abs(v.X) > 7) | (v.Z < -7)); v.clay(mo, MOSS, only=True, bias=.0, blot=.2)
    for s in (1, -1): v.clay(v.cap((s * 3.6, 21.2, -1.), (s * 4.6, 20., 9.2), 4.5, 3.9) | v.cap((s * 4.6, 19.4, 9.4), (s * 4.3, 7.2, 10.6), 3.9, 3.2), WHITE, blot=.05); v.clay(v.lathe([(6., 3.3, 3.5), (8, 3.4, 3.6)], c=(s * 4.3, 10.6)), JADE, bias=.0); v.clay(v.rod(3, 6.6, 2.5, 2.5, c=(s * 4.3, 10.6), p=2.4), WHITE, bias=.05); v.clay(v.ell((s * 4.4, 2.9, 12.2), (3., 2.4, 5.), 2.6) & (v.Y > .8), ROPE, bias=.02)
    q = v.lathe([(18, 7.4, 6.), (22, 7.2, 5.8), (25, 6.6, 5.4)], p=2.5); v.clay(q, WHITE, blot=.05); P['base'] = v
    v = chestv(W, N, SX); H = N - W; m = torso(v, W, N, SX, JADE, 4.7, -2.); neck(v, H, SKIN); collar(v, m, H, WHITE, WHITE, DEEP); sash(v, .2, SX + .9, 6.7, DEEP, 1, 1.4); P['chest'] = v
    v = headv(3); skull(v, SKIN); cap_hair(v, HAIR, 8.9, .8, .7); v.cut((v.Z > 4.4) & (np.abs(v.X) < .7) & (v.Y > 9.2) & (v.Y < 12) & (v.kind == 2)); ears(v, SKIN, .9); b = v.line([(0, 5, -8.2), (.8, -4, -9.6), (.4, -12.6, -9.)], 2.3, 1.5); v.clay(b, HAIR); v.nudge(b & (np.abs((v.Y + np.abs(v.X) * .9 + 40) % 3. - 1.5) < .5), -1); v.clay((np.abs(v.X - .5) < 2.4) & (np.abs(v.Y + 11.4) < 1.2) & (np.abs(v.Z + 9.2) < 2.1), DEEP, bias=.2); features(v, 'open', 0x2a171b, 'line', True); P['head'] = v; alive(P, SKIN); arms(P, La, Lf, JADE, SKIN, WHITE, False, 2.9, 1.)
    # 대금: 부는 구멍이 원점, +z 로 길게 뻗는다
    f = Vox((-4, -4, -8), (4, 4, 34), 9); cane(f, (0, 0, -6), (0, 0, 32), 1.35, SPLIT, 9., 3.); [f.clay(f.cap((0, 0, z), (0, 0, z + 1.6), 1.75), RUST, bias=-.1) for z in (-5.6, 3.4, 12.2, 29.)]; f.clay(f.line([(0, -1, 31), (1, -3.4, 31.6)], .7, .9), RED, bias=.1); f.finish(); [f.tint((np.abs(f.X) < .9) & (f.Y > .6) & (np.abs(f.Z - z) < .6), [0x3a2418]) for z in (.5, 8.5, 15.5, 18.5, 21.5, 24.5)]; P['flute'] = f
    rig('piper', W, N, SX, SH, La, Lf, 54, 3, .3); return P

def collier():
    """숯장이: 온몸에 검댕이 앉은 얼굴과 옷, 목에 두른 수건. 모탕에서 대와 장작을 쪼갠다"""
    P = {}; W, N, SX, SH, La, Lf = 35, 51.5, 10.6, 46.8, 9.9, 8.8
    v = Vox((-22, 0, -16), (22, 42, 48), 5); trousers(v, W, CHAR, 6.1, 5.9, 13, ROPE); feet(v, 5.9, ROPE, ROPE, 1.05)
    for s in (1, -1): q = v.lathe([(3.6, 3.1, 3.3), (9, 3.7, 3.9), (13.6, 4., 4.2)], c=(s * 5.9, 0)); v.clay(q, HEMP, bias=-.16, blot=.2); v.nudge(q & (np.abs((v.Y - v.X * s * .3 + 40) % 3. - 1.5) < .45), -1)
    z = 33.; q = v.lathe([(0, 11.6, 11.), (3.4, 10.2, 9.8), (12.6, 9.8, 9.4)], c=(0, z)) & (v.Y > 0); v.clay(q, BROWN, bias=-.04, blot=.2); w = np.arctan2(v.X, v.Z - z); v.nudge(q & (np.abs((w * 5 + 40) % 2 - 1) < .25), -1); top = q & (v.Y > 11.4); v.clay(top, WOODY, only=True, bias=.18); v.nudge(top & (np.abs((np.hypot(v.X, v.Z - z) + 40) % 2.6 - 1.3) < .45), -1); v.clay(v.box(-1., 1., 11.9, 12.9, z - 6, z + 6), CHAR, only=True)
    for x, zz, a, L in ((-15.4, 30, .3, 7), (-16.6, 36, -.5, 6.4), (15.2, 27, .9, 7), (16, 35.4, -.2, 7.4), (13.4, 40.6, 1.3, 5.6)):
        d = np.array([np.sin(a), 0, np.cos(a)]); c = np.array([x, 1.9, zz]); m = v.cap(c - d * L * .5, c + d * L * .5, 2.1); v.clay(m, CANE if x > 15 else BROWN, bias=.04, blot=.1); v.clay(m & (v.Y > 2.3), SPLIT, only=True, bias=.10)
    P['base'] = v; v = chestv(W, N, SX); H = N - W; m = torso(v, W, N, SX, HEMP, 6.1); neck(v, H, TAN); v.clay(m & (v.Z > 1) & (v.Y > H * .58 + np.abs(v.X) * 1.4), TAN, only=True, bias=-.06); e = out(m); vest = e & ((np.abs(v.X) > 3.8) | (v.Z < 0)) & (v.Y < H * .93); v.clay(vest, CHAR, bias=.04, blot=.16); t = v.lathe([(H * .74, 7., 6.8), (H * .94, 5.6, 5.4)]) & ~v.lathe([(H * .6, 4.2, 4.), (H * 1.1, 3.8, 3.6)]); v.clay(t, WHITE, bias=-.20, blot=.25); v.clay(v.cap((3.6, H * .78, 5.8), (4.8, H * .26, 7.8), 1.8, 2.) & (v.Z > 4), WHITE, bias=-.16, blot=.25); sash(v, .2, SX + 1., 8.1, ROPE, -1, 1.6); [v.nudge(v.on & (np.hypot(v.X - x, v.Y - y) < r) & (v.Z > 0), -1) for x, y, r in ((-4.6, 6, 2.2), (2.4, 3.4, 1.8), (-1.4, 10.6, 1.4))]; P['chest'] = v
    v = headv(3); skull(v, TAN); cap_hair(v, HAIR, 9.4, 1., .2); ears(v, TAN); beard(v, HAIR, 1.4, 5.); scarf(v, INK, 1); features(v, 'open', 0x1a1216, 'none', thick=2); [v.front(x + .5, y + .5, c, glow=1 / 15) for x, y, c in ((-5, 2, 0x5a3a30), (-5, 3, 0x6b4636), (-4, 2, 0x5a3a30), (4, 7, 0x6b4636), (3, 2, 0x6b4636), (4, 2, 0x5a3a30), (0, 5, 0x7a5040), (-1, 9, 0x5a3a30), (0, 9, 0x6b4636), (-2, 1, 0x7c2a28), (-1, 1, 0x7c2a28), (0, 1, 0x7c2a28), (1, 1, 0x7c2a28))]; P['head'] = v; alive(P, TAN); arms(P, La, Lf, HEMP, TAN, None, True, 3.8)
    for n in ('foreL', 'foreR'): q = P[n]; q.nudge(q.on & (q.soft > .62), -1)
    a = Vox((-6, -9, -12), (6, 9, 34), 9); a.clay(a.line([(0, .6, -10), (0, 0, 6), (0, .4, 30)], 1.25, 1.35), WOODY, bias=.06); h = (np.abs(a.X) < 1.9 - .12 * np.maximum(0, -a.Y)) & (a.Y < 2.4) & (a.Y > -7.6) & (np.abs(a.Z - 28.4) < 2.5 + .22 * np.maximum(0, -a.Y)); a.clay(h, IRON, bias=.08, gloss=.5); a.clay(h & (a.Y < -5.8), [0x9aa4ae, 0xbac4ca, 0xd8dfe0], only=True, bias=.1, gloss=.8); P['axe'] = a
    for n, s in (('loga', 1), ('logb', -1)):          # 쪼개지는 장작의 두 쪽. 밑바닥 가운데가 원점
        q = Vox((-6, 0, -6), (6, 13, 6), 9); m = (np.hypot(q.X, q.Z) < 3.9) & (q.Y < 11) & (q.X * s > 0); q.clay(m, BROWN, bias=.02, blot=.2); q.clay(m & ((q.X * s < 1.) | (q.Y > 10)) & (np.hypot(q.X, q.Z) < 3.3), SPLIT, only=True, bias=.04); P[n] = q
    rig('collier', W, N, SX, SH, La, Lf, 74, 7, .5); return P

def digger():
    """죽순 캐는 이: 큰 대삿갓을 쓰고 쪼그려 앉아 호미질. 앞에는 캐던 죽순, 곁에는 반쯤 찬 바구니"""
    P = {}; W, N, SX, SH, La, Lf = 13, 28.6, 8., 24, 8.4, 7.6
    v = Vox((-28, 0, -18), (28, 27, 32), 5); m = (v.ell((4.9, 9.2, 4.6), (4.8, 6.8, 7.2), 2.3) | v.ell((-4.9, 9.2, 4.6), (4.8, 6.8, 7.2), 2.3) | v.ell((0, 7.8, -2.4), (9.6, 6.6, 7.4), 2.4)) & (v.Y > 2.) | v.lathe([(8, 8.6, 7.), (15.5, 7.4, 6.2)], p=2.4); v.clay(m, INDIGO, bias=-.04, blot=.08); folds(v, m, .55, 6.6, sharp=.85); v.nudge(m & (np.abs(v.X) < .9) & (v.Z > 4), -1)
    for s in (1, -1): v.clay(v.lathe([(2.2, 2.9, 3.1), (6.4, 3.5, 3.7)], c=(s * 5.2, 6.2)), HEMP, bias=-.04); v.clay(v.ell((s * 5.3, 1.9, 8.2), (3.3, 2.6, 5.3), 2.6) & (v.Y > 0), ROPE, bias=.02)
    k = nd.gaussian_filter(v.rough, 1.5); k = (k - k.mean()) / k.std(); so = (np.hypot(v.X, (v.Z - 22.6)) < 8.4 + k * .6 - v.Y * 1.5) & (v.Y < 3.4); v.clay(so, SOIL, bias=.02, blot=.3); ground_shoot(v, .4, 22.6, 14.5, 4.1, .05); hamper(v, 18.5, .4, 9.5, 6.6, 9., SPLIT)
    for x, z, a, b in ((16.4, 8., .5, .9), (20.6, 11, -.4, .8), (18.4, 7.4, .1, -.5)): q = v.cap((x, 7, z), (x + a * 2, 14.5, z + b * 2), 2.3, .7); v.clay(q, HUSK, bias=.10, blot=.14); v.nudge(q & (np.abs((v.Y + 40) % 2.8 - 1.4) < .45), -1); v.clay(v.cap((x + a * 2, 14.4, z + b * 2), (x + a * 2.2, 16.2, z + b * 2.2), .9, .5), LEAF, bias=.1)
    P['base'] = v; v = chestv(W, N, SX); H = N - W; m = torso(v, W, N, SX, SAGE, 5.3); neck(v, H, SKIN); collar(v, m, H, CREAM, WHITE); sash(v, .2, SX + .8, 7.5, INDIGO, 1, 1.4); P['chest'] = v
    v = headv(3, 30, -19, 19, -13, 19); skull(v, SKIN); cap_hair(v, HAIR, 9.5, 1.4, .1); ears(v, SKIN, .7); v.clay(v.ell((0, 4.4, -8.), (3.8, 3.4, 3.)), HAIR); features(v, 'girl', 0x2a171b, 'line', True); Z = v.Z + 1.; q = np.hypot(v.X, Z); y = 19.6 - .58 * q - .006 * q ** 2 + .18 * Z; h = (q < 15.6) & (v.Y < y) & (v.Y > y - 2.1); v.clay(h, SPLIT, bias=-.04, blot=.06); a = np.arctan2(v.X, Z); v.nudge(h & ((np.floor(a * 7 + 40) + np.floor((q + 40) / 2.4)) % 2 == 0), -1); v.nudge(h & (q > 14.4), 1); v.clay(v.rod(18., 20.6, 2., 1.1, c=(0, -1.)), CANE, bias=.05); [v.clay(v.line([(s * 6.8, 9, .6), (s * 5.8, 1.2, 3.2), (s * 1.2, -1.8, 5.6)], .7), RED, bias=-.1) for s in (1, -1)]; P['head'] = v; alive(P, SKIN, True, 'open'); arms(P, La, Lf, SAGE, SKIN, None, True, 3.1)
    b = Vox((-6, -12, -8), (6, 4, 18), 9); b.clay(b.cap((0, 0, -6), (0, 0, 4), 1.5, 1.2), WOODY, bias=.08); b.clay(b.line([(0, 0, 4), (0, 1.2, 9), (0, .2, 12.4), (0, -3, 13.)], .8), IRON, bias=.12, gloss=.5); b.clay((b.Y < -2) & (b.Y > -9.6) & (np.abs(b.X) < .6 + .34 * (b.Y + 9.8)) & (np.abs(b.Z - 12.6 - .22 * (b.Y + 2)) < .95), IRON, bias=.2, gloss=.6); P['homi'] = b
    rig('digger', W, N, SX, SH, La, Lf, 48, 20, .6); return P

def child(who, W, N, SX, SH, La, Lf, top, vest, legs, skin=SKIN):
    P = {}; v = base(W, 5, 14); m = v.lathe([(W - 7.5, 6.6, 4.6), (W - 3, 6.6, 4.7), (W + 2, 5.4, 4.3)], p=2.6); v.clay(m, legs, bias=.05, blot=.05); P['base'] = v; v = chestv(W, N, SX); H = N - W; m = torso(v, W, N, SX, top, 4.4, -2.); neck(v, H, skin); collar(v, m, H, top, WHITE); e = out(m); q = e & ((np.abs(v.X) > 2.6) | (v.Z < 0)) & (v.Y < H * .92); v.clay(q, vest, bias=.04); v.nudge(q & (v.Z > 0) & (np.abs(v.X) < 3.7), 1); P['chest'] = v; return P, H
def stilts():
    """마디: 대말(죽마)을 타고 건들건들 걷는 아이"""
    U0 = 13.; W, N, SX, SH, La, Lf = 16 + U0, 27.4 + U0, 6., 23.8 + U0, 5.6, 5.; P, H = child('stilts', W, N, SX, SH, La, Lf, CREAM, RUST, HEMP); v = P['chest']; sash(v, .0, SX + 1., 6.3, DEEP, -1, 1.2)
    # 다리와 대말: 발밑의 땅이 원점
    v = Vox((-8, 0, -9), (10, 50, 11), 5); cane(v, (4.4, 0, 0), (4.4, 45, 0), 1.45, CANE, 10.5, 2.); v.clay(v.cap((5, U0 - 2.6, 0), (-2.6, U0 - .8, .2), 1.5), WOODY, bias=.06); v.clay(v.rod(U0 - 4.4, U0 - 1.4, 2.2, 2.2, c=(4.4, 0)), ROPE, bias=.05); v.clay(v.lathe([(U0 + 3.4, 2.5, 2.6), (U0 + 6, 3.5, 3.6), (U0 + 11, 3.9, 4.), (U0 + 14, 3.4, 3.8)], c=(-1.2, 0), p=2.3), HEMP, blot=.05); v.clay(v.lathe([(U0 + 2.6, 2.7, 2.8), (U0 + 4, 2.8, 2.9)], c=(-1.2, 0)), DEEP); v.clay(v.ell((-1.2, U0 + 1.9, 1.4), (2.5, 2.1, 4.1), 2.6), ROPE, bias=.05); P['legL'] = v; P['legR'] = mirror(v)
    v = headv(3); skull(v, SKIN); cap_hair(v, HAIR, 8.2, 1., 1.); ears(v, SKIN, .8)
    for i in range(12): t = i * 2.4 + 1; y = 8.6 + 6.4 * ((i * .618) % 1); k = np.sqrt(max(0, 1 - ((y - 9) / 8.6) ** 2)); x, z = np.sin(t) * 7.4 * k, np.cos(t) * 7.6 * k - 1; z > 4 and y < 10 or v.clay(v.cap((x, y, z), (x * 1.18, y - .8, z * 1.14), 1.8, .8), HAIR, bias=.03)
    b = v.line([(0, 6, -7.8), (1, -2, -9.4), (3, -7, -9.4)], 2., 1.2); v.clay(b, HAIR); v.clay(v.ell((3.2, -7.6, -9.4), (1.8, 1.5, 1.6)), RED, bias=.1); features(v, 'open', 0x2a171b, 'open', True); v.front(-.5, 1.5, 0xfff2e2, glow=1 / 15); P['head'] = v; alive(P, SKIN, True, 'shut'); arms(P, La, Lf, CREAM, SKIN, CREAM, False, 2.8, .5); rig('stilts', W, N, SX, SH, La, Lf, 59, 1, .2); return P
def rider():
    """두리: 대막대 말을 타고 장군 놀이를 하는 아이. 바가지 투구와 대쪽 칼"""
    W, N, SX, SH, La, Lf = 17, 28.6, 6.1, 24.8, 5.8, 5.2; P, H = child('rider', W, N, SX, SH, La, Lf, WHITE, INDIGO, CREAM); v = P['chest']; sash(v, .0, SX + 1., 6.3, RED, 1, 1.3)
    # 등에 꽂은 댓잎 깃
    w = Vox((-15, -6, -16), (15, 27, 15), 7); i = tuple(slice(a - b, a - b + n) for a, b, n in zip(v.lo, w.lo, v.n)); ok = tuple(slice(0, min(n, m - s.start)) for n, m, s in zip(v.n, w.n, i)); v.finish();
    for t in ('on', 'c', 'g', 's'): getattr(w, t)[tuple(slice(s.start, s.start + o.stop) for s, o in zip(i, ok))] = getattr(v, t)[ok]
    for s in (1, -1): cane(w, (s * 2.4, 6, -7.4), (s * 5.4, 21, -10.4), .8, CANE, 6.); sprig(w, (s * 5.4, 21, -10.4), (s * .5, 1, -.2), 4, 6.5, 30 + s, down=.25)
    P['chest'] = w; v = Vox((-8, 0, -9), (8, 20, 11), 5); v.clay(v.lathe([(4.6, 2.6, 2.7), (7, 3.6, 3.7), (12, 4., 4.1), (16, 3.5, 3.9)], p=2.3), CREAM, blot=.05); v.clay(v.lathe([(3.8, 2.8, 2.9), (5.2, 2.9, 3.)]), INDIGO); v.clay(v.rod(1.5, 4.4, 2.2, 2.2), WHITE); v.clay(v.ell((0, 1.8, 1.5), (2.7, 2.2, 4.4), 2.6) & (v.Y > 0), ROPE, bias=.04); P['legL'] = v; P['legR'] = mirror(v)
    v = headv(3); skull(v, SKIN); cap_hair(v, HAIR, 8.4, 1., .5); ears(v, SKIN, .8); q = np.hypot(v.X, v.Z + .6); d = v.ell((0, 9.2, -.6), (8.9, 8.6, 9.6), 2.2) & (v.Y > 9.6 + .10 * np.maximum(0, -v.Z) * -1.) & ~v.ell((0, 8.4, -.6), (7.6, 7.6, 8.3), 2.2); v.clay(d, SPLIT, bias=.02, blot=.06, gloss=.15); v.nudge(d & (v.Y < 11.2), 1); v.nudge(d & (np.abs((np.arctan2(v.X, v.Z) * 2.4 + 40) % 1.6 - .8) < .1), -1); v.clay(v.cap((0, 17.4, -.6), (0, 20.6, -.8), 1.1, .9), BROWN); sprig(v, (0, 20, -.8), (0, 1, -.5), 4, 6., 8, down=.3); [v.clay(v.line([(s * 7., 9.4, 1.), (s * 5.8, 1.4, 3.4), (s * 1., -1.6, 5.6)], .7), ROPE, bias=-.1) for s in (1, -1)]
    features(v, 'open', 0x2a171b, 'open', True); [v.front(x + .5, 7.5, 0x2a171b, glow=1 / 15) for x in (-3, 2)]; P['head'] = v; alive(P, SKIN, True, 'shut'); arms(P, La, Lf, WHITE, SKIN, WHITE, False, 2.8, .5)
    # 대막대 말: 앞은 짚으로 엮은 말머리, 뒤는 끌리는 댓잎 꼬리. 아이의 가랑이가 원점
    h = Vox((-9, -18, -36), (9, 20, 30), 9); cane(h, (0, -11, -27), (0, 4.6, 19), 1.5, CANE, 9.); nk = h.cap((0, 3, 15), (0, 11.5, 20.4), 2.8, 3.); hd = h.cap((0, 12, 20.6), (0, 8.6, 27), 3.2, 2.2); h.clay(nk | hd, STRAW, bias=-.06, blot=.1); h.nudge((nk | hd) & (np.abs((h.Y * .8 + h.Z * .5 + 40) % 2.2 - 1.1) < .35), -1); h.clay(h.cap((0, 7, 17.6), (0, 7.6, 22.4), 3.6) & (np.abs(h.Y - 7.4 - (h.Z - 19) * .2) < 1.), RED, bias=.0)
    for s in (1, -1): h.clay(h.cap((s * 2., 14, 19), (s * 2.6, 17.4, 17.8), 1.2, .6), STRAW, bias=.05); h.put(h.box(*sorted((s * 2.3, s * 3.5)), 11.4, 12.9, 22.2, 23.6), [0x1a1216])
    for i in range(7): h.clay(h.cap((0, 5 + i * 1.5, 12.8 + i * .8), (((i % 2) * 2 - 1) * 1.4, 6.4 + i * 1.5, 10.2 + i * .9), 1.5, .5), BROWN, bias=.1)
    [sprig(h, (0, -10 - i * .6, -24 - i * 3), (0, -.1, -1), 5, 9., 40 + i, down=.5) for i in range(3)]; P['horse'] = h; b = Vox((-4, -4, -7), (4, 4, 26), 9); b.clay((np.abs(b.X) < .8) & (np.abs(b.Y) < 1.5 - .1 * np.maximum(0, b.Z - 18)) & (b.Z > -5) & (b.Z < 24), SPLIT, bias=.1); b.clay(b.cap((0, 0, 3), (0, 0, 4.4), 2.4), ROPE, bias=.05); P['lath'] = b
    rig('rider', W, N, SX, SH, La, Lf, 54, 2, .2); return P

def basketman():
    """소쿠리 장수: 키의 갑절로 쌓아 올린 바구니와 채반을 지게에 지고 작대기를 짚었다"""
    P = {}; W, N, SX, SH, La, Lf = 35, 51, 9.6, 46.4, 9.4, 8.4; H = N - W
    v = Vox((-20, 0, -30), (20, 41, 18), 5); trousers(v, W, HEMP, 5.8, 5.3, 15, INK)
    for s in (1, -1):
        q = v.lathe([(3.6, 2.9, 3.1), (9, 3.4, 3.6), (15.4, 3.7, 3.9)], c=(s * 5.3, 0)); v.clay(q, INK, bias=.04); v.nudge(q & (np.abs((v.Y - v.X * s * .3 + 40) % 3. - 1.5) < .45), -1); m = v.ell((s * 5.5, 1.8, 1.6), (3.6, 2.8, 5.6), 2.6) & (v.Y > 0); v.clay(m, ROPE, bias=.02); v.nudge(m & ((np.floor(v.Z + 20) + np.floor(v.Y + 20)) % 2 == 0), -1)
    P['base'] = v; w = Vox((-26, -30, -42), (26, 76, 15), 7); m = torso(w, W, N, SX, PLUM, 5.8); neck(w, H, SKIN); collar(w, m, H, CREAM, WHITE); sash(w, .2, SX + 1., 8., YELLOW, -1, 1.6); [w.clay(out(m) & (np.abs(w.X - s * (5.6 + (w.Y - H * .5) * .05)) < 1.3) & (w.Y > 1) & (w.Y < H * .97), STRAW, bias=-.1) for s in (1, -1)]
    # 지게: 두 가지가 위로 모이고 짐을 얹는 가지가 뒤로 뻗는다
    for s in (1, -1): w.clay(w.line([(s * 10, -27, -9), (s * 7.6, 2, -9.4), (s * 4.6, 34, -10.6)], 1.7, 1.3), WOODY, bias=.0); w.clay(w.line([(s * 7.9, -3, -9.4), (s * 9.4, 2, -26), (s * 9.6, 4.4, -33)], 1.5, 1.), WOODY, bias=.06)
    for y, x in ((-14, 9), (6, 7.4), (20, 6)): w.clay(w.cap((-x, y, -9.4), (x, y, -9.4), 1.2), WOODY, bias=-.06)
    # 쌓아 올린 대그릇
    y = 2.; r = np.random.default_rng(4)
    for i, (rr, h, c) in enumerate(((14.2, 11, SPLIT), (13., 9.5, FRESH), (15.4, 4.5, SPLIT), (12., 9., RUST), (13.6, 4., SPLIT), (10.4, 8.5, FRESH), (12., 3.6, SPLIT), (8.6, 7.5, SPLIT))): hamper(w, (r.random() - .5) * 1.6, y, -22.6 + (r.random() - .5) * 1.4, rr / 1.16, h, c, flare=1.16); y += h * (.80 if h > 6 else .74)
    tower = w.on & (w.Z < -10.5) & (w.Y > 3); skin = out(nd.binary_closing(np.pad(tower, 4), iterations=3)[4:-4, 4:-4, 4:-4]); w.clay(skin & (w.Y > 3) & (w.Z < -11) & ((np.abs(w.X - 5.6 + (w.Y - 4) * .03) < .9) | (np.abs(w.X + 5.6 - (w.Y - 4) * .03) < .9)), ROPE, bias=.02); w.clay(w.ell((0, y + 1.4, -22.6), (2., 1.6, 1.6)) | w.cap((-5, y + .3, -22.6), (5, y + .3, -22.6), .9), ROPE, bias=.05)          # 짐을 동여맨 새끼줄
    for s, z0, c in ((1, -20, SPLIT), (-1, -24, SPLIT)):          # 양옆에 매단 죽부인과 키
        if s > 0: q = w.lathe([(10, 3.6, 3.6), (14, 4.6, 4.6), (34, 4.6, 4.6), (38, 3.6, 3.6)], c=(18.6, z0)); w.clay(q, c, bias=.02); w.cx, w.cz = 18.6, z0; weave(w, q, 2.4, 2.4); w.cx = w.cz = 0
        else:
            for k in range(3): w.cx, w.cz = -17.4, z0 + 4 + k; q = (np.hypot(w.Y - 22 - k * 1.5, (w.Z - z0)) < 9.4 - k) & (np.abs(w.X + 16.4 + k * 1.9) < .8); w.clay(q, SPLIT if k % 2 else RUST, bias=.04); w.nudge(q & ((np.floor((w.Y + 60) / 1.8) + np.floor((w.Z + 60) / 1.8)) % 2 == 0), -1)
            w.cx = w.cz = 0
    P['chest'] = w; v = headv(3); skull(v, SKIN); cap_hair(v, HAIR, 9.4, 1.2, .2); ears(v, SKIN); scarf(v, CREAM, -1); features(v, 'open', 0x1f1418, 'smile'); [v.front(x + .5, y + .5, 0x2a1d22, glow=1 / 15) for x, y in ((-3, 2), (-2, 3), (1, 3), (2, 2), (-1, 0), (0, 0))]; P['head'] = v; alive(P, SKIN, True, 'open'); arms(P, La, Lf, PLUM, SKIN, CREAM)
    s = Vox((-6, 0, -5), (6, 56, 5), 5); s.clay(s.line([(0, 0, 0), (.3, 24, 0), (0, 44, 0)], 1.4, 1.5), WOODY, bias=.05); [s.clay(s.cap((0, 43.4, 0), (k * 3.8, 50.5, 0), 1.3, 1.), WOODY, bias=.08) for k in (1, -1)]; s.clay(s.cap((0, 0, 0), (0, 3, 0), 1.8), IRON, bias=.16, gloss=.5); P['staff'] = s; rig('basketman', W, N, SX, SH, La, Lf, 70, 8, .5); return P
WHO = ('headman', 'forgegran', 'combwife', 'boltman', 'ricecook', 'piper', 'collier', 'digger', 'stilts', 'rider', 'basketman')
