"""스킬에 나오는 물건(땅을 뚫고 솟는 바위, 우두머리 무기를 따르는 돌덩이, 까마귀, 짚 분신)과 손에 드는 무기.
python build.py --arms → rpg3d/voxel/hunt/arms.bin (스킬을 쓰는 곳마다 함께 읽는다). 빛으로 된 것(칼바람, 초승달)은 rpg3d/voxel/hunt/blades.js 가 그 자리에서 만든다"""
import numpy as np
from craft import *
from craft import even, nd
from things import shade
from vox import Vox
SOIL = [0x4a2f28, 0x6b4436, 0x8d5a45, 0xa56d50, 0xc08a66]          # 바위에 묻어 올라온 흙

def spike(h, r, seed, n=6, lean=.0):
    """각진 송곳 바위. 옆면 n 개가 저마다 다른 기울기로 모이고, 밑동에는 흙이 묻는다"""
    R = int(r * 1.5) + 4; v = Vox((-R, -4, -R), (R, h + 3, R), seed); g = np.random.default_rng(seed); X, Y, Z = v.X, v.Y, v.Z - lean * v.Y; best = np.full(v.n, -1e9, np.float32); a0 = g.random() * 6.283
    for i in range(n): a = a0 + (i + (g.random() - .5) * .5) * 6.283 / n; tip = h * (.86 + .30 * g.random()); far = r * (.84 + .26 * g.random()); d = np.sin(a) * X + np.cos(a) * Z - far * (1 - Y / tip); best = np.maximum(best, d)
    for i in range(2): a = g.random() * 6.283; best = np.maximum(best, (np.sin(a) * X + np.cos(a) * Z) * .8 + Y * .62 - h * (.60 + .07 * i))          # 끝을 비스듬히 깨뜨린 자리
    m = (best < (even(nd.gaussian_filter(v.rough, 1.6))) * .5) & (Y > -4); v.on |= m; crag(v, m, seed, STONE[1:], deep=1.25, tone=.03); foot = m & (Y < h * .20 + even(nd.gaussian_filter(v.rough, 2.2)) * 2.4); shade(v, foot, SOIL, .46 + .5 * (v.soft - .5) + .05 * Y, grain=.3)
    for i in range(7): a = g.random() * 6.283; q = r * (1.02 + .2 * g.random()); s = 1.4 + 2.2 * g.random(); v.clay(v.ell((np.sin(a) * q, s * .3, np.cos(a) * q), (s * 1.2, s, s)) & ~v.on, SOIL if i % 2 else STONE[2:8], bias=.06, blot=.1, grain=.1)
    return v

# ---- 손에 드는 무기 (원점: 쥔 자리, 칼끝이 +y, 날이 +z). 첫 자루인 나무 대검은 주인공과 함께 people.py 에 있다
IRONS = [0x343747, 0x4a4e62, 0x686e84, 0x8d94a8, 0xb9c0cf, 0xe4e9f2]; GUARD = [0x1a1b25, 0x282a37, 0x3a3d4e, 0x535768, 0x7c8294]; GRIPS = [0x4c1116, 0x741a1c, 0x9f2c28, 0xc34a3c]; GILT = [0x7a4a14, 0xa86e1e, 0xd59a2c, 0xf3c24a, 0xffe28a]
BONES = [0x6f5d47, 0x988263, 0xbfa984, 0xdccaa6, 0xf3e9d2]; SOUL = [0x12909c, 0x22c0c2, 0x54e4dc, 0xb4fff2]; SHROUD = [0x1c1230, 0x2f1e4e, 0x472e74, 0x63449a]
BARK = [0x24160f, 0x3a2418, 0x553723, 0x734d30, 0x936640, 0xb38455]; HEMP = [0x4a3a22, 0x6e5833, 0x95794a, 0xbb9c66, 0xdcc492]; RUSTY = [0x2a1613, 0x46231a, 0x6a3522, 0x8f4b2a, 0xb36a3a]; AMBER = [0xffab22, 0xffd872]; LEAF = [0x2f9a4a, 0x6fe06a, 0xd8ffc0]
def grip(v, y0, y1, r, cols, step=2.6):
    """비스듬히 감은 손잡이"""
    m = v.rod(y0, y1, r, r); v.clay(m, cols, bias=.06); v.nudge(m & (np.abs((v.Y + v.Z * .5 + v.X * .3 + 60) % step - step / 2) < .5), -1); return m
def sword2():
    """무쇠 대검: 어른 손 두 뼘 넓이의 양날, 가운데의 홈, 검은 코등이, 붉은 감개와 금띠"""
    v = Vox((-5, -14, -11), (5, 42, 11), 4); tip = 39.2; w = np.where(v.Y < 29.5, 4.7 - .018 * (v.Y - 8), 4.35 * np.clip((tip - v.Y) / 9.7, 0, 1) ** .86); az = np.abs(v.Z); m = (v.Y > 7) & (v.Y < tip) & (az < w) & (np.abs(v.X) < np.where(az < w - 1.5, 1.95, 1.05))
    v.clay(m, IRONS, bias=.06, deep=.75, blot=.10, grain=.10, gloss=.7); v.nudge(m & (v.Z < -.6), -1); v.nudge(m & (az > w - 1.3), 2); v.clay(m & (az < .8) & (v.Y < 27), GUARD, bias=.05, blot=.1, gloss=.4); v.nudge(m & (az > .8) & (az < 1.9) & (v.Y < 28), 1)
    v.cut(m & (az > w - 1.) & ((np.abs(v.Y - 15.5) < .6) & (v.Z > 0) | (np.abs(v.Y - 22.5) < 1.1) & (v.Z < 0) | (np.abs(v.Y - 26.5) < .6) & (v.Z > 0)))          # 이가 나간 자리
    g = (np.abs(v.X) < 2.4) & (np.abs(v.Y - 6.4 - .035 * v.Z ** 2 * .5) < 1.5) & (az < 8.6); v.clay(g, GUARD, bias=.12, gloss=.5); v.nudge(g & (v.Y > 7.2), 1)
    for s in (1, -1): v.clay(v.ell((0, 7.6, s * 8.6), (1.9, 1.9, 1.9)), IRONS[1:], bias=.06, gloss=.6)
    v.clay(v.box(-2.9, 2.9, 4.6, 7.9, -2.3, 2.3), GUARD, bias=.16, gloss=.5); v.put(v.box(-3.4, 3.4, 5.6, 6.9, -.7, .7), GILT[2:4], glow=.1)
    grip(v, -8.4, 4.8, 1.5, GRIPS); v.clay(v.rod(3.5, 4.8, 2.1, 2.1), GILT[1:4], bias=.08, gloss=.4); v.clay(v.rod(-8.9, -7.9, 2., 2.), GILT[1:4], bias=.04, gloss=.4); v.clay(v.ell((0, -10.6, 0), (2.5, 2.3, 2.5)), IRONS[:5], bias=.06, gloss=.6); return v
def sword3():
    """저승 대검: 이 빠진 뼈 날 속으로 청록 넋이 흐르고, 자루 끝에는 해골이 물려 있다"""
    v = Vox((-5, -17, -11), (5, 42, 11), 9); tip = 39.4; az = np.abs(v.Z); w = np.where(v.Y < 28, 4.5 + .45 * np.sin(v.Y * .55 + 1.) * (v.Z > 0) + .35 * np.sin(v.Y * .42) * (v.Z < 0), 4.5 * np.clip((tip - v.Y) / 11.4, 0, 1) ** .8) - 1.7 * ((np.abs(v.Y - 14) < 1.1) & (v.Z < 0)) - 1.7 * ((np.abs(v.Y - 20.5) < 1.1) & (v.Z > 0)) - 1.3 * ((np.abs(v.Y - 27) < .9) & (v.Z < 0))
    m = (v.Y > 7) & (v.Y < tip) & (az < w) & (np.abs(v.X) < np.where(az < w - 1.6, 1.95, 1.05)); v.clay(m, BONES, bias=.10, deep=.9, blot=.16, grain=.10, gloss=.15); v.nudge(m & (az > w - 1.2), 1); v.nudge(m & (np.abs((v.Y + 1.2 * az + 60) % 6.5 - 3.2) < .5), -1)
    vein = (np.abs(v.Z - 1.5 * np.sin(v.Y * .62)) < .75) & (v.Y < 33) | (np.abs(v.Z - (v.Y - 12) * .7) < .6) & (v.Z > .4) & (v.Z < 3.4) | (np.abs(v.Z + (v.Y - 18) * .7) < .6) & (v.Z < -.4) & (v.Z > -3.4) | (np.abs(v.Z - (v.Y - 24) * .7) < .6) & (v.Z > .4) & (v.Z < 3.2); v.put(m & vein, SOUL[1:], grain=.5, glow=.85)
    v.clay(v.cap((0, 6.4, -6.4), (0, 6.4, 6.4), 1.9), BONES[:4], bias=.02, blot=.1)
    for s in (1, -1): v.clay(v.ell((0, 7.9, s * 7.6), (1.9, 1.8, 1.9)) | v.ell((0, 5.2, s * 7.8), (1.8, 1.7, 1.8)), BONES, bias=.06, blot=.08)
    v.clay(v.ell((0, 6.4, 0), (3.1, 2.5, 2.6)), BONES[:4], bias=.08); v.put(v.ell((2.6, 6.4, 0), (1.3, 1.5, 1.3)) | v.ell((-2.6, 6.4, 0), (1.3, 1.5, 1.3)), SOUL[1:], grain=.5, glow=.9)
    grip(v, -8.2, 4.8, 1.5, SHROUD); v.clay(v.ell((0, -11., 0), (3.1, 3., 3.8), 2.4), BONES, bias=.10, blot=.06); v.clay(v.box(-2., 2., -14.9, -12.6, -2., 2.), BONES[:4], bias=.06, blot=.06)
    for s in (1, -1):          # 해골은 칼의 두 넓은 면을 본다
        for z in (1, -1): v.put(v.box(s * 2.7 - 1.3, s * 2.7 + 1.3, -12., -10., z * 1.95 - 1., z * 1.95 + 1.), [0x120d16]); v.put(v.on & v.box(s * 2.2 - .7, s * 2.2 + .7, -12., -11., z * 1.5 - .5, z * 1.5 + .5), SOUL[2:], glow=.9)
    for z in (-1.5, .5): v.nudge(v.box(-2.2, 2.2, -14.9, -13., z - .5, z + .5), -2)
    return v
def totem():
    """먼지 대왕의 장승: 마을을 지키던 장승을 뿌리째 뽑아 몽둥이로 쓴다. 부릅뜬 눈에서 흙의 불이 샌다"""
    v = Vox((-9, -17, -9), (9, 53, 11), 5); q = np.hypot(v.X, v.Z); a = np.arctan2(v.X, v.Z); R = np.interp(v.Y, [-14, -11, 8, 13, 20, 25, 45], [1.2, 2.1, 2.3, 3.2, 4.3, 5.5, 5.9]); m = (q < R) & (v.Y > -14) & (v.Y < 43.4); v.clay(m, BARK, bias=.06, blot=.14, grain=.08); v.nudge(m & (np.abs((a * 3.2 + .35 * np.sin(v.Y * .3) + 40) % 1.25 - .6) < .16) & (v.Y > 8), -1)
    hat = (q < 7.7 + .4 * np.sin(a * 5)) & (v.Y > 42.8) & (v.Y < 44.3 + .06 * v.X) | (q ** 2 / 33 + np.maximum(v.Y - 44.5, 0) ** 2 / 19 < 1) & (v.Y > 43); v.clay(hat & ~((v.X > 1.2) & (v.Y > 46.2) & (v.Z < 2.5)) & ~((a > 1.2) & (a < 1.9) & (q > 6)), [0x120e15, 0x1f1920, 0x32282f, 0x4a3c41], bias=.06)          # 깨진 벙거지
    for s in (1, -1):
        v.cut(v.ell((s * 2.9, 36., 6.2), (1.75, 1.7, 1.7))); v.clay(v.ell((s * 2.9, 36., 3.9), (2.8, 2.7, 2.)) & ~v.ell((s * 2.9, 36., 6.2), (1.75, 1.7, 1.7)), BARK[2:], bias=.14); v.put(v.on & v.ell((s * 2.9, 36., 5.4), (1.8, 1.75, 1.9)), [0x1a0b05]); v.put(v.on & v.box(s * 2.7 - 1., s * 2.7 + 1., 35., 37., 3, 7), AMBER, grain=.6, glow=1)          # 움푹한 눈 속의 불
        v.clay(v.cap((s * .7, 37.4, 6.5), (s * 5.6, 41.2, 4.), 1.5, 1.), BARK[:3], bias=.0); v.clay(v.ell((s * 6., 34.5, 0), (1.3, 2.6, 1.7)), BARK[1:5], bias=.06)          # 치켜뜬 눈썹, 귀
    v.clay(v.cap((0, 37., 5.4), (0, 32.8, 7.), 1.1, 1.9), BARK[1:], bias=.16); arch = v.Y - 29.2 + .11 * v.X ** 2; maw = (np.abs(v.X) < 5.) & (arch < 1.5) & (arch > -2.7) & (v.Z > 2.5); v.clay(maw & (v.Z < 5.6), [0x140605, 0x2c0e0b], bias=0); v.cut(maw & (v.Z > 5.6)); v.put(v.on & maw & (v.Z > 4.2) & (np.abs(arch + .6) < .62) & (np.abs(v.X) < 3.6), [0xe2720f, 0xffab22], grain=.6, glow=.9)          # 꼬리가 처진 입과 그 속의 불
    for x, h in ((-3.5, 3.1), (-1.5, 1.5), (.5, 1.7), (1.5, 1.2), (3.5, 2.8)): y = 30.7 - .11 * x * x; v.clay(v.cap((x, y, 5.6), (x, y - h, 6.2), .85, .35), BONES[2:], bias=.12)
    for x, h in ((-2.5, 1.5), (-.5, 1.1), (2.5, 1.6)): y = 26.4 - .11 * x * x; v.clay(v.cap((x, y, 5.5), (x, y + h, 6.), .85, .35), BONES[1:], bias=.10)
    v.tint(m & (v.Y > 20.5) & (v.Y < 23.6) & (v.soft > .34), [0x6a1d18, 0x8a2c22]); k = m & (v.Z > 0) & (v.Y > 10) & (v.Y < 20); v.tint(k & (np.abs(v.X) < 1.7) & ((v.Y + 200) % 4 < 1) | k & (np.abs(v.X) < .6) & ((v.Y + 200) % 4 < 3), [0x140b08])          # 벗겨진 붉은 칠, 새긴 글자
    for i in range(6): t = i * 1.1; v.clay(v.cap((np.sin(t) * .9, -12.4, np.cos(t) * .9), (np.sin(t) * 3.6, -15.8 - i % 3 * .5, np.cos(t) * 3.6), 1., .5), BARK[:4], bias=.02)          # 뜯긴 뿌리
    for y0, y1 in ((-8.4, -2.6), (-.6, 5.6)): r = (q < np.interp(v.Y, [-11, 8], [3., 3.2])) & (v.Y > y0) & (v.Y < y1); v.clay(r, HEMP, bias=.06); v.nudge(r & ((v.X + v.Y * 1.5 + v.Z + 300) % 3. < 1.), -2)
    return v
def scythe():
    """왕 허수아비의 낫: 휜 자루, 녹슨 긴 날, 새끼로 칭칭 묶은 목. 날등에 나무의 불이 배어 있다"""
    v = Vox((-5, -19, -8), (5, 52, 39), 4); z0 = 1.5 * np.sin(v.Y * .062) + .4 * np.sin(v.Y * .23); q = np.hypot(v.X, v.Z - z0); m = (q < 1.6 + .12 * np.sin(v.Y * .5)) & (v.Y > -17) & (v.Y < 47); v.clay(m, BARK[1:], bias=.10, blot=.18); v.nudge(m & (np.abs((v.Y + 2.4 * np.sin(v.Z + v.X)) % 7 - 3) < .5), -1)
    u = np.clip((v.Z - 1) / 35.5, 0, 1); top = 46.6 + 1.8 * np.sin(u * 3.) - 23.5 * u ** 2.0; wide = 10.8 * (1 - u) ** .54 * np.clip(.50 + u * 3.4, 0, 1) + .8; d = top - v.Y; notch = (hsh(np.floor(v.Z / 2.3), 5.) < .30) * (.8 + 1.5 * hsh(np.floor(v.Z / 2.3), 8.)) * (v.Z > 6); k = d / np.maximum(wide, .1)
    blade = (v.Z > 1) & (v.Z < 36.5) & (d > 0) & (d < wide - notch) & (np.abs(v.X) < np.where(k < .34, 1.85, 1.02)); v.clay(blade, RUSTY, bias=.10, deep=.8, blot=.34, grain=.12, gloss=.3); edge = blade & (k > .46 + .15 * np.sin(v.Z * .8) + .08 * np.sin(v.Z * 2.1)); v.clay(edge, IRONS[1:], bias=.10, deep=.6, blot=.25, gloss=.7); v.nudge(blade & (k > .80), 1); v.nudge(blade & (k < .16), 1)
    v.put(blade & (k > .20) & (k < .36) & (hsh(np.floor(v.Z / 1.9), 2.) < .46) & (v.Z > 4) & (v.Z < 29), LEAF[1:], grain=.5, glow=.9)          # 날등의 불
    v.clay((q < 3.) & (v.Y > 37.5) & (v.Y < 47.6), RUSTY[:4], bias=.02, blot=.3, gloss=.3)
    for y, h in ((-6.5, 2.6), (.2, 3.), (36.4, 1.6), (42, 1.5)): r = (q < (3.5 if y > 30 else 2.35)) & (np.abs(v.Y - y) < h); v.clay(r, HEMP, bias=.08); v.nudge(r & ((v.X + v.Y * 1.5 + v.Z + 300) % 3. < 1.), -2)
    for s, y, n in ((1, 35.4, 8.5), (-1, 35.8, 6.5)): t = y - v.Y; u = v.Z - z0 + .6; p = (t > 0) & (t < n * .55) & (np.abs(u) < 1.5) | (t > n * .42) & (t < n) & (np.abs(u - 1.1) < 1.5); v.clay(p & (np.abs(v.X - s * (2.6 + .06 * t)) < .8), [0xa48f72, 0xcbb794, 0xe9dabb, 0xfbf3df], bias=.10, blot=.2)          # 금줄의 한지
    v.clay(v.ell((0, -17.2, z0[0, 1, 0]), (1.9, 1.7, 1.9)), RUSTY[1:], bias=.06, gloss=.3); return v
# ---- 우두머리 무기를 들었을 때 주력에 함께 나오는 것. 어떻게 움직이는지는 rpg3d/voxel/hunt/lords.js
def boulder():
    """대왕의 돌덩이 (원점: 한가운데). 갈라진 금으로 흙의 불이 샌다"""
    v = Vox((-14, -14, -14), (14, 14, 14), 21); g = np.random.default_rng(21); best = np.full(v.n, -1e9, np.float32)
    for i in range(15): a = g.normal(size=3); a /= np.linalg.norm(a); best = np.maximum(best, a[0] * v.X + a[1] * v.Y + a[2] * v.Z - 10.6 * (.86 + .24 * g.random()))
    r = np.sqrt(v.X ** 2 + v.Y ** 2 + v.Z ** 2); m = (best < even(nd.gaussian_filter(v.rough, 1.6)) * .5) & (r < 12.8); w = nd.gaussian_filter(g.random(v.n), 3.1); w = np.abs(even(w)); crack = m & (w < .24); v.on |= m; crag(v, m, 21, STONE[1:], deep=1.25, tone=.02); v.on &= ~(crack & (best > -1.6)); q = v.on & crack & (best > -3.2); v.put(q, [0xb8480a, 0xff8c14, 0xffc24a], grain=.8, glow=.95); return v
def raven():
    """낫을 따르는 까마귀 (원점: 발). 들판의 까마귀와 몸은 같고 눈에서 나무의 불이 샌다"""
    from wild import crow
    v = crow(); v.finish()
    for s in (-1, 1): v.put(v.box(s * 1.9 - 1.1, s * 1.9 + 1.1, 10.2, 11.8, 5.2, 7.2) & v.on, LEAF[1:], grain=.5, glow=1)
    return v
def raven_wing():
    from wild import crow_wing
    return crow_wing()
def double():
    """짚 분신 (원점: 땅). 논밭의 허수아비를 그대로 세워 한 덩어리로 굳힌 것. 두 팔을 벌리고 눈과 입이 타오른다"""
    import straw
    P = straw.scare(); v = Vox((-44, 0, -24), (44, 84, 26), 1); v.done = True
    def stamp(n, x, y, z):
        q = P[n].finish(); a = np.round(q.lo + np.array([x, y, z]) - v.lo).astype(int); b = a + np.array(q.n); i, j = np.maximum(a, 0), np.minimum(b, v.n); k = tuple(slice(p, r) for p, r in zip(i, j)); h = tuple(slice(p - o, r - o) for p, r, o in zip(i, j, a)); m = q.on[h]
        for t in ('c', 'g', 's'): getattr(v, t)[k][m] = getattr(q, t)[h][m]
        v.on[k] |= m
    for n, x, y, z in (('post', 0, 0, 0), ('body', 0, 16, 0), ('armL', 7, 32, 0), ('armR', -7, 32, 0), ('head', 0, 37, 1), ('mad', 0, 37, 1), ('hat', 0, 50, 0)): stamp(n, x, y, z)
    return v
HELD = {'held.sword2': sword2, 'held.sword3': sword3, 'held.totem': totem, 'held.scythe': scythe}
ALL = {'spike_a': (lambda: spike(46, 11, 3), .025), 'spike_b': (lambda: spike(37, 12.5, 11, 5), .025), 'spike_c': (lambda: spike(30, 9.5, 23, 6), .025), **{k: (f, .025) for k, f in HELD.items()}, 'boulder': (boulder, .025), 'raven': (raven, .025), 'raven_wing': (raven_wing, .025), 'double': (double, .025)}
TINT = {}; EASE = {**dict.fromkeys([*HELD, 'raven', 'double'], 1), 'boulder': 2}; SHADY = {}; FAR = {}; HIGH = {*HELD, 'boulder', 'raven', 'raven_wing'}          # HIGH: 땅에 놓이지 않는 것
