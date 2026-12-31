"""주인공(도깨비불 떠돌이)과 푸른 도깨비. 레퍼런스 크기표(sizes.png)의 도트 하나가 복셀 하나(2.5cm)다: 주인공 72칸, 도깨비 67칸.
부위마다 관절이 원점이고 팔다리는 아래(-y)로 늘어뜨린 모습. 왼쪽을 빚고 뒤집어 오른쪽을 얻는다."""
import numpy as np
from vox import Vox, hsh, nd
U = .025
NAVY = [0x1d1925, 0x282434, 0x332f46, 0x3c3852]; GOLD = [0xc76939, 0xe0883a, 0xf09b40, 0xf7ae48, 0xfcc266]; SKIN = [0xc76939, 0xe8874f, 0xf99f64, 0xfcae72, 0xffc08c]; WRAP = [0xbf9c8c, 0xddbda5, 0xf2d5b4, 0xfae6c8]
HAIR = [0x141017, 0x1b161f, 0x231f2b, 0x2e2a3d, 0x3a364f]; BOOT = [0x3b2431, 0x56302d, 0x6b3c35, 0x7f4738]; SOLE = [0x2a1a22]; BLUE = [0x44a1d9, 0x5cc4f4]; HORN = [0xd0ae96, 0xe9c7a9, 0xfae6c8, 0xfff4e4]; CAPE = [0x311d25, 0x43283e, 0x53324d, 0x5d3756, 0x6c4364]
WOOD = [0x3b2431, 0x56302d, 0x6b3c35, 0x7f4738]; STEEL = [0x9a8684, 0xb8a6a5, 0xd6cac8, 0xf2eae4]
TEAL = [0x2b5a66, 0x3d7b83, 0x529594, 0x6db0a9, 0x94cdbb]; HEMP = [0x94694a, 0xb58963, 0xd0aa7e, 0xe3c496, 0xf0d9ae]; ROPE = [0x8a5426, 0xb87632, 0xdb9a45, 0xf0b85e]; BRISTLE = [0x181012, 0x241b1d, 0x312729, 0x3f3433]; CLUB = [0x45211f, 0x632f27, 0x843f2d, 0xa1543a, 0xb8674a]; PATCH = [0x2a2838, 0x3a384e, 0x4b4964]; MEND = [0x5a3b30, 0x734e3b, 0x86604a]; GOURD = [0x8a4f22, 0xb36f2c, 0xd0913f, 0xe6b05a]

def mirror(v):
    v.finish(); m = Vox((-(v.lo[0] + v.n[0]), v.lo[1], v.lo[2]), (-v.lo[0], v.lo[1] + v.n[1], v.lo[2] + v.n[2]), v.seed); m.done = True
    for k in ('on', 'c', 'g', 's'): setattr(m, k, getattr(v, k)[::-1].copy())
    return m
def both(P, name, v): P[name + 'L'] = v; P[name + 'R'] = mirror(v)
def folds(v, m, dirx=.7, step=6., amp=1, sharp=.80):
    """천의 접힌 결: 골은 한 층 어둡게, 마루는 한 층 밝게"""
    w = np.sin((v.Y * .5 + np.abs(v.X) * dirx + np.abs(v.Z) * .35 + v.soft * 6) * 6.283 / step); v.nudge(m & (w > sharp), amp); v.nudge(m & (w < -sharp), -amp)
def out(m, k=1): return nd.binary_dilation(m, iterations=k) & ~m

def cloak(v, d=0.):
    """어깨에 걸친 망토의 바깥면(원점: 땅에서 46.5칸). d 만큼 안으로 들인 모양도 낸다"""
    return v.lathe([(-8, 12.9 - d, 9.9 - d, -1.7), (-5, 12.6 - d, 9.6 - d, -1.6), (-2.2, 11.9 - d, 9. - d, -1.5), (-.2, 10.5 - d, 8. - d, -1.3), (1.3, 8.4 - d, 6.9 - d, -1.1), (2.3, 6.5 - d, 6. - d, -.9), (3. - d * .5, 5.7 - d, 5.4 - d, -.8)], p=2.15) | v.ell((8.9, -1.7, -.5), (4.6 - d, 4.7 - d, 5. - d), 2.2)          # 왼쪽 어깨는 덮는다

def hero():
    P = {}
    # 골반 (원점: 땅에서 25칸). 허리띠는 땅에서 34~37칸
    v = Vox((-13, -9, -10), (13, 14, 11), 5); m = v.lathe([(-6, 6.4, 5.4), (-2, 8.2, 6.4), (4, 7.8, 6.2), (9.6, 6.7, 5.3)], p=2.4); v.clay(m, NAVY, blot=.14); folds(v, m)
    b = v.lathe([(9.2, 7.4, 6.), (12.3, 7.2, 5.8)], p=2.4); v.clay(b, GOLD, bias=.12, blot=.05); v.clay(v.ell((.6, 10.7, 6.2), (2.5, 2.2, 1.6), 2.6), GOLD, bias=.12, blot=.04); P['hips'] = v
    # 가슴 (원점: 허리띠 위, 땅에서 34.5칸). 소매 없는 저고리
    v = Vox((-13, -4, -9), (13, 19, 10), 7); m = v.lathe([(-3, 6.4, 5.), (3, 6.3, 5.), (8, 7.3, 5.4), (11, 7.7, 5.2), (13.2, 6.4, 4.6), (14.8, 3.8, 3.6)], p=2.5); v.clay(m, NAVY, blot=.16); folds(v, m, .5, 7)
    v.clay(v.rod(11, 18, 2.9, 2.7, c=(0, .3)), SKIN, bias=-.2); v.clay(m & (v.Z > 1) & (v.Y > 11 + np.abs(v.X + .2) * 1.25), SKIN, bias=-.12)
    A = lambda x0, y0, x1, y1, w: np.abs(((v.X - x0) * (y1 - y0) - (v.Y - y0) * (x1 - x0)) / np.hypot(x1 - x0, y1 - y0)) < w; skin = out(m) & (v.Z > .5)       # 동정과 섶: 한 칸 도드라진다
    v.clay(skin & A(-5.6, 14.2, .6, 9.4, 1.6) & (v.Y > 9.6), WRAP, bias=.08, blot=.04); v.clay(skin & A(5.4, 14.4, -5.8, 1.6, 1.75) & (v.Y > .4), WRAP, bias=.14, blot=.04)
    # 어깨에 걸친 망토 (원점: 땅에서 46.5칸). 등에서는 모자처럼 늘어진 주름이고, 아래의 천은 따로 흔들린다. 오른쪽 어깨는 금빛 고리만 남기고 비워 칼 든 팔이 드러난다
    w = Vox((-15, -8, -14), (15, 6, 11), 9); th = np.degrees(np.arctan2(w.X, w.Z)); back = np.cos(np.arctan2(w.X, -(w.Z + 1.5))); low = np.interp(w.Y, [-6, -3, 0, 3], [-142, -132, -112, -84]); high = np.interp(w.Y, [-6, -3.2, -2.2, 0, 3], [92, 78, 52, 40, 30])
    a = cloak(w) & ~cloak(w, 1.8) & (w.Y > -2.4 - 2.6 * np.maximum(0, back) ** 2) & ((th < low) | (th > high)); w.clay(a, CAPE, bias=.10, deep=.75, blot=.10); q = w.Y + 2.4 + 2.6 * np.maximum(0, back) ** 2
    w.nudge(a & (q < 1.3), -1); w.nudge(a & (np.abs(q - 2.6 - w.soft * 1.2) < .7) & (np.abs(w.X) < 8), 1); w.nudge(a & (np.abs((np.abs(w.X) * .55 + w.Y + 40) % 4.6 - 2.3) < .55) & (w.Y < 1), -1); w.clay(w.ell((-7.4, .2, 4.6), (1.9, 1.7, 1.5)) | w.line([(-7.6, .6, 4.4), (-8.6, .9, .6), (-7.8, .6, -3.4)], 1.1), GOLD, bias=.12, gloss=.5); P['mantle'] = w
    hide = np.zeros(v.n, bool); near = nd.binary_dilation(cloak(w) & ~cloak(w, 3.4) & ((th < low) | (th > high)) & (w.Y > -5.5), iterations=1); o = (w.lo + [0, 12, 0]) - v.lo; I = [np.arange(k) + d for k, d in zip(w.n, o)]; ok = [(i >= 0) & (i < k) for i, k in zip(I, v.n)]
    hide[np.ix_(*[i[g] for i, g in zip(I, ok)])] = near[np.ix_(*ok)]; v.cut(hide & (np.hypot(v.X, v.Z) > 4.6))                                  # 망토에 덮인 자리의 옷깃은 비워 서로 비집고 나오지 않게
    v.clay(v.rod(13.4, 16.5, 5.3, 5.1, c=(0, -.8)) & ~v.rod(13., 17, 3.4, 3.2, c=(0, -.4)) & (v.Z < 2.2), WRAP, bias=.10, blot=.04); P['chest'] = v
    # 머리 (원점: 턱 아래, 땅에서 50칸). 얼굴은 레퍼런스의 도트를 그대로 옮긴다
    v = Vox((-15, -3, -14), (15, 28, 14), 3); f = v.ell((0, 6.4, .2), (5.6, 6.9, 7.), 3.6) & (np.abs(v.X) < 3.2 + np.maximum(0, v.Y) * 1.05); v.clay(f, SKIN, bias=.22, deep=.38, blot=.03, grain=0, lift=True)
    for s in (1, -1): v.clay(v.line([(s * 5.2, 5.2, 1.4), (s * 7.8, 5.9, 1.4), (s * 10.8, 8.2, .8)], 2.1, .6) & (np.abs(v.Z - 1.2) < 1.3), SKIN, bias=.14); v.nudge(v.line([(s * 6.8, 5.3, 2.4), (s * 9., 6.7, 2.2)], .9, .6), -2)
    face = (v.Z > .4) & (np.abs(v.X) < 5.6 + (v.Y < 5) * .4) & (v.Y < 8.2); H = v.ell((0, 10.7, -1.1), (9.2, 7.6, 8.2), 2.3) | v.ell((.2, 16.8, -.8), (4.2, 3., 4.2)) | v.ell((0, 4.4, -4.2), (7.2, 5., 5.), 2.3); r = np.random.default_rng(11); curl = []
    for y, n, a0 in ((17.0, 4, .4), (14.2, 8, .1), (10.4, 11, .28), (6.4, 9, .7), (2.8, 6, 1.2)):                                             # 곱슬 덩이: 층마다 둘러 앉힌다
        k = np.sqrt(max(0, 1 - ((y - 10.2) / 9.2) ** 2))
        for i in range(n):
            t = a0 + i * 6.283 / n; x, z = np.sin(t) * 9.2 * k, np.cos(t) * 8.4 * k - 1.1
            if y < 12 and z > 1.6 and abs(x) < 7.4: continue
            if y < 8 and abs(x) > 5.5 and z > -4.2: continue
            R = 2.8 + r.random() * .7; c = (x * .92, y + (r.random() - .5) * 1.4, z * .92 - .1); H |= v.ell(c, (R, R * .92, R)); curl.append((*c, R))
            if y < 15: d = np.array([np.sin(t), -.6 - r.random() * .4, np.cos(t)]); p = np.array([x, y - .4, z]); H |= v.cap(tuple(p * [.88, 1, .88]), tuple(p + d * (1.9 + r.random() * 1.)), 1.9, .5)
    for s in (1, -1): H |= v.line([(s * 7.2, 11, 3.), (s * 7.2, 7.6, 3.6), (s * 6.6, 4.8, 3.9)], 1.6, .7) | v.line([(s * 8.4, 7, -3), (s * 8., 3.6, -2.6), (s * 5.8, 1., -1.4)], 2.4, 1.2) | v.line([(s * 8.6, 8.6, -1.6), (s * 10.6, 7.2, -1.8), (s * 12.2, 7.6, -2.)], 2.1, .6) | v.line([(s * 9., 13.6, -.6), (s * 11.2, 12.4, -.8), (s * 12.3, 13.4, -1.)], 2.2, .8)
    H &= ~(face & ~((np.abs(v.X) > 5) & (v.Z < 5)))
    for s in (1, -1): H &= ~((v.line([(s * 6.4, 5.4, 1.6), (s * 8.2, 6.2, 1.6), (s * 12.5, 9.2, 1.)], 2.6, 1.9) | v.line([(s * 6.8, 5.4, 5.), (s * 12.5, 9., 4.)], 2.8, 2.2)) & (v.Z > -.2) & (s * v.X > 6.2))
    for x, y, w in ((-6., 6.2, 1.5), (-4.4, 7.4, 1.5), (-1.4, 7.6, 1.9), (.6, 8.6, 1.4), (3.6, 7.2, 1.8), (6., 6., 1.5)): H |= v.line([(x * .8, y + 6, 6.6), (x * 1.02, y + 2.6, 7.9), (x, y + .3, 7.4)], w, .7); curl.append((x, y + 3.4, 6.2, 2.8))
    v.clay(H, HAIR, bias=-.02, blot=.08); far = np.full(v.n, 9.); tone = np.zeros(v.n)                                                  # 곱슬마다 따로 빛을 받는다: 왼쪽 위는 밝고 아래는 어둡다
    for cx, cy, cz, R in curl: x, y, z = (v.X - cx) / R, (v.Y - cy) / R, (v.Z - cz) / R; d = np.sqrt(x * x + y * y + z * z); g = d < far; far[g] = d[g]; tone[g] = ((-.35 * x + .88 * y + .1 * z) / np.maximum(d, .3))[g]
    v.nudge(H, 0); v.off[H] += (np.clip(tone * 1.35, -1.4, 1.4) + np.interp(v.Y, [0, 6, 12, 19], [-.9, -.4, .45, .5]))[H]; v.g[H & (v.Y > 7.4)] = 2 / 15               # 2/15 은 금빛 테두리를 두르는 칸
    for s in (1, -1): v.clay(v.line([(s * 5., 14.2, 2.2), (s * 5.9, 17.2, 2.8), (s * 6.4, 20.2, 2.7), (s * 6., 22.6, 2.3)], 2.5, 1.35) & (v.Y > 13.6), HORN, bias=.18, deep=.8, blot=.05, gloss=.3)
    for x, y, c in [(x, y, 0x1f1a2c if y == 3 else 0x120d13) for x in (-4, -3, 2, 3) for y in (4, 5, 6)] + [(x, y, 0xfff2e2) for x in (-5, 4) for y in (4, 5, 6)] + [(0, 4, 0xf0945c), (-1, 2, 0xc76939), (0, 2, 0xc76939)]: v.front(x + .5, y + .5, c, glow=1 / 15)
    v.finish(light=(-.42, .82, .30)); P['head'] = v
    # 팔 (원점: 어깨, 땅에서 45.7칸 / 팔꿈치 -9 / 손목 -17.2). 팔뚝 바깥에는 푸른 십자 문신
    v = Vox((-6, -13, -6), (7, 6, 6), 4); v.clay(v.cap((0, 0, 0), (0, -9.2, 0), 2.5, 2.3) | v.ell((.1, -.2, 0), (2.75, 3., 2.95)), SKIN, bias=.08, deep=.7, blot=.02)
    q = np.arctan2(v.Z, v.X) * 2.5 - 1.1; b = v.shell(v.on) & (v.X > -1.2); v.put(b & ((np.abs(q) < 2.7) & (np.abs(v.Y + 4.4) < 1.1) | (np.abs(q) < 1.05) & (np.abs(v.Y + 4.4) < 3.1)), BLUE, glow=.38); both(P, 'arm', v)
    v = Vox((-6, -11, -6), (6, 4, 6), 6); v.clay(v.cap((0, .4, 0), (0, -7.6, 0), 2.65, 2.45), WRAP, bias=.14, deep=.7, blot=.04); q = v.Y + v.X * .22; v.nudge(np.abs((q + 40) % 3.4 - 1.7) < .5, -1); v.clay(v.on & (v.Y > .9), SKIN, only=True); both(P, 'fore', v)
    v = Vox((-5, -8, -5), (5, 3, 6), 8); v.clay(v.ell((0, -2.5, .2), (2.7, 3.2, 3.1), 2.7), SKIN, bias=.08, deep=.9, blot=.04); v.clay(v.ell((-1.9, -1.9, 2.3), (1.3, 1.9, 1.4)), SKIN, bias=.16); v.nudge((v.Y < -3.2) & (np.abs((v.Z + 20.2) % 1.9 - .95) < .4), -1); both(P, 'hand', v)
    # 다리 (원점: 골반 옆 / 무릎 -11.6). 부푼 바지, 행전, 가죽신
    v = Vox((-10, -17, -9), (10, 6, 9), 12); m = v.lathe([(-14.6, 5.4, 5.6, .1), (-9, 5.8, 6., .2), (-3, 5.5, 5.9, .1), (4.6, 4.4, 5.2)], c=(.5, 0), p=2.3); v.clay(m, NAVY, blot=.14); folds(v, m, .45, 7); both(P, 'thigh', v)
    v = Vox((-9, -15, -9), (9, 8, 11), 14); m = v.ell((.5, 2., .1), (6., 4.2, 6.1), 2.4) & (v.Y > -1.9); L = v.lathe([(-10.2, 2.7, 2.9), (-7, 2.95, 3.15), (-1, 3.2, 3.4)]); v.clay(L & ~m, WRAP, bias=.10, blot=.04); q = v.Y - v.X * .2; v.nudge(L & ~m & (np.abs((q + 40) % 2.9 - 1.45) < .45), -1); v.clay(m, NAVY, blot=.14); folds(v, m, .6, 5.2); both(P, 'shin', v)
    # 발 (원점: 발목, 무릎에서 -9.6, 땅에서 3.8칸). 가죽신은 발목에서 꺾인다
    v = Vox((-8, -7, -8), (8, 5, 12), 15); ft = (v.ell((.2, -1.6, 1.5), (4.1, 3.6, 6.1), 2.7) | v.rod(-1.8, 2.1, 3.9, 3.6, c=(.1, -.2), p=2.5)) & (v.Y > -3.8); v.clay(ft, BOOT, bias=.10, blot=.06); v.put(ft & (v.Y < -2.7), SOLE); both(P, 'foot', v)
    # 대검: 손잡이가 원점, 칼끝이 위(+y), 날은 앞(+z). 등은 나무, 날은 쇠. 나무에 도깨비불이 박혀 있다
    v = Vox((-4, -10, -7), (4, 40, 8), 2); v.clay(v.rod(-6.6, 5.6, 1.45, 1.45), WRAP, bias=-.14); v.nudge(np.abs((v.Y + v.Z * .5 + 40) % 2.6 - 1.3) < .5, -1); v.clay(v.ell((0, -7.2, 0), (2., 1.7, 2.)), NAVY, bias=.2, gloss=.3)
    e = np.where(v.Y < 25, 3.5, 3.5 - (np.maximum(v.Y - 25, 0) / 10.5) ** 1.6 * 7.6); blade = (np.abs(v.X) < 1.05) & (v.Y > 7) & (v.Y < 36) & (v.Z > -3.6) & (v.Z < e); v.put(blade, STEEL[2:3], grain=.2, gloss=.8); v.put(blade & (v.Z < e - 1.9), STEEL[1:3], grain=.3, gloss=.6); v.put(blade & (v.Y > 32), STEEL[3:], gloss=1.); v.cut(blade & (v.Z > e - 1.) & ((np.abs(v.Y - 13.5) < .6) | (np.abs(v.Y - 19.) < 1.1) | (np.abs(v.Y - 24.5) < .6)))
    rim = -.2 + .5 * np.sin(v.Y * .42) - np.maximum(0, v.Y - 25) * .34; w = (np.abs(v.X) < 1.95) & (v.Y > 6) & (v.Y < 33) & (v.Z > -4.6) & (v.Z < rim); v.clay(w, WOOD, bias=.08, blot=.18); v.nudge(w & (np.abs((v.Z * 1.4 + np.sin(v.Y * .22) * 1.4 + 40) % 3.6 - 1.8) < .45), -1)
    for y in (12, 18, 24): v.put(w & (np.abs(v.Y - y) < 1.05) & (np.abs(v.Z + 2.2) < 1.05), BLUE, glow=1)
    v.clay(v.box(-2.1, 2.1, 5., 7.6, -4.6, 4.4), NAVY, bias=.12, gloss=.3); v.nudge(v.box(-2.1, 2.1, 5., 6., -4.6, 4.4), -1); P['sword'] = v; return P

def goblin():
    P = {}
    # 골반 (원점: 땅에서 22.8칸). 짧은 베잠방이, 새끼 허리띠, 호리병
    v = Vox((-17, -11, -14), (17, 6, 14), 8); m = v.lathe([(-7, 8.4, 7.6), (-4, 12., 9.4), (0, 13.3, 10.2), (2, 13.4, 10.2)], p=2.5); v.clay(m, HEMP, blot=.16); folds(v, m, .35, 8)
    m = v.lathe([(-.4, 14.2, 11.), (3.4, 14.4, 11.2)], p=2.5); v.clay(m, ROPE, bias=.05); a = np.arctan2(v.X, v.Z) * 12.6 + v.Y * 1.5; v.nudge(m & ((a + 200) % 4.4 < 1.3), -1); v.nudge(m & ((a + 200) % 4.4 > 3.4), 1)
    v.clay(v.ell((9.6, -3.4, 9.2), (3.5, 3.8, 3.1)) | v.ell((9.6, .6, 9.8), (2., 2.2, 1.9)), GOURD, bias=.05, gloss=.35); v.clay(v.ell((0, 1.6, -11.6), (2.8, 2.4, 1.9)) | v.cap((-1.2, .4, -12.2), (-3.4, -6., -12.), 1.4, 1.2) | v.cap((1.2, .4, -12.2), (3.6, -5.4, -12.), 1.4, 1.2), ROPE, bias=.12); P['hips'] = v
    # 몸통 (원점: 허리, 땅에서 26.4칸). 푸른 살, 배는 둥글고 앞섶을 연 베조끼
    v = Vox((-18, -4, -14), (18, 22, 18), 3); body = v.lathe([(-1.6, 12.6, 9.6, .6), (4, 13.4, 10.6, .8), (9, 13.6, 10.4, .4), (13.4, 13.6, 9.6, -.4), (17.2, 13., 8.2, -1.), (19.2, 9.8, 6.6, -1.2), (20.4, 5.6, 4.8, -1.2)], p=2.35)
    skin = body | v.ell((0, 5.4, 3.6), (10.4, 9., 10.4), 2.25);
    for s in (1, -1): skin |= v.ell((s * 4.7, 13.6, 5.2), (5.4, 4.2, 5.), 2.3)
    v.clay(skin, TEAL, bias=-.03, deep=.9, blot=.03, grain=.03); f = v.Z > 0; v.nudge(skin & f & (np.abs(v.Y - 9.9 - .045 * v.X ** 2) < .75) & (np.abs(v.X) < 8.6), -2); v.nudge(skin & f & (np.abs(v.X) < .9) & (v.Y > 10.6) & (v.Y < 16.4), -1); v.nudge(skin & f & (np.abs(v.X) < 1.1) & (np.abs(v.Y - 3.4) < .6), -2); v.nudge(skin & f & (np.hypot(v.X + 3.2, v.Y - 8) < 2.6), 1)
    wide = 9.3 - .012 * (v.Y - 5) ** 2; vest = out(nd.binary_closing(skin, iterations=2) | skin) & (v.Y > -.6) & (v.Y < 19.6) & ~(f & (np.abs(v.X) < wide)) & ~(v.ell((15.2, 12.2, -.2), (4.6, 6.6, 6.2)) | v.ell((-15.2, 12.2, -.2), (4.6, 6.6, 6.2))); v.clay(vest, HEMP, bias=-.04, deep=.8, blot=.03, grain=.03); folds(v, vest, .28, 11, sharp=.93); v.nudge(vest & f & (np.abs(v.X) < wide + 1.6), 1)
    b = vest & (v.Z < 0); v.clay(b & (np.abs(v.X) < (v.Y - 10.) * .66), [0x94694a, 0xaf825f, 0xbe9571], bias=0, deep=.6, blot=.02); v.put(b & (np.abs(v.X + 5.6 + .5 * hsh(np.floor(v.Y), 3)) < 3.4) & (np.abs(v.Y - 7.6) < 3.3 - (v.X < -8) * 1.), MEND, grain=.2); P['chest'] = v
    # 머리 (원점: 턱 아래, 땅에서 44칸, 앞으로 내민다). 얼굴은 레퍼런스의 도트를 그대로 옮긴다
    v = Vox((-14, -5, -13), (14, 24, 16), 5); f = v.ell((0, 7.6, .8), (8., 8.4, 8.4), 2.9) & (v.Y < 13.6); v.clay(f, TEAL, bias=.12, deep=.5, blot=.05, grain=.02)
    hole = (v.Z > 2.4) & (np.abs(v.X) < 6.05) & (v.Y > .9) & (v.Y < 13.); hr = v.ell((0, 8.2, -1.6), (9.4, 8.6, 9.6), 2.4) | (v.ell((0, 11.4, .8), (8.8, 5.4, 8.9), 2.6) & (v.Y > 9)) | (v.ell((0, 2.4, 2.8), (8.2, 5., 7.4), 2.5) & (v.Y < 9)); r = np.random.default_rng(8)
    for i in range(34):                                                                    # 뻗친 머리칼과 수염
        t = r.random() * 6.283; y = -.5 + r.random() * 13; k = np.sqrt(max(.1, 1 - ((y - 7) / 11) ** 2)); hr |= v.ell((np.sin(t) * 9.2 * k, y, np.cos(t) * 9. * k - (1.4 if y > 5 else -.6)), (1.8, 1.8, 1.8))
    hr |= v.lathe([(-3.2, 2.6, 2.4), (0, 5.4, 4.4)], c=(0, 5.2)); hr &= ~hole & ~((np.abs(v.X) < 6) & (v.Z > 7) & (v.Y > 1) & (v.Y < 13)); v.clay(hr, BRISTLE + [0x4c3d39], bias=-.09, blot=.08, grain=.03); far = np.full(v.n, 9.); tone = np.zeros(v.n)          # 머리칼 뭉치마다 따로 빛을 받는다
    for i in range(90): t = r.random() * 6.283; y = -2 + r.random() * 19; k = np.sqrt(max(.05, 1 - ((y - 8.2) / 9.) ** 2)); R = 2.3 + r.random() * .9; x, y, z = (v.X - np.sin(t) * 9.2 * k) / R, (v.Y - y) / R / 1.25, (v.Z + 1.6 - np.cos(t) * 9.4 * k) / R; d = np.sqrt(x * x + y * y + z * z); g = d < far; far[g] = d[g]; tone[g] = ((-.35 * x + .88 * y + .1 * z) / np.maximum(d, .3))[g]
    v.nudge(hr, 0); v.off[hr] += (np.clip(tone * 1.25, -1.3, 1.3) + np.interp(v.Y, [0, 7, 13, 17], [-.7, -.2, .4, .5]))[hr]
    for s in (1, -1): v.clay(v.ell((s * 9.8, 7.4, -.4), (2., 2.9, 1.7)), TEAL, bias=.15); v.nudge(v.ell((s * 10.4, 7.2, .8), (1.2, 1.6, 1.)), -2)
    T, D, L, E, K, M, W = TEAL[2], TEAL[1], TEAL[4], 0xffe39a, 0x1a1218, 0x1e2f3c, 0xffeec4; B = BRISTLE[1]; t = TEAL[3]
    art = [(12, (B, B, t, t, t, T)), (11, (t, t, t, B, B, B)), (10, (t, t, B, B, B, T)), (9, (t, t, B, B, T, T)), (8, (t, t, E, E, E, T)), (7, (L, L, K, E, E, T)), (6, (L, L, E, E, E, T)), (5, (L, t, D, T, T, T)), (4, (D, D, T, T, T, T)), (3, (M, M, M, M, W, T)), (2, (t, t, T, T, T, D)), (1, (T, T, T, D, D, B))]
    for y, row in art:
        for i, c in enumerate(row):
            for x in (i, -1 - i): v.front(x + .5, y + .5, c, push=c in (B, W) or (y == 2 and i < 5), glow=.18 if c == E else 0)
    v.clay(v.ell((0, 5.9, 9.8), (2.5, 2.1, 3.)) | v.ell((0, 6.4, 12.), (1.7, 1.4, 1.8)), TEAL[1:], bias=.18, blot=.04)
    v.clay(v.ell((.6, 18.6, -2.4), (3.9, 3.4, 3.6)) | v.rod(14, 17, 3.4, 2.8, c=(.6, -2.4)), BRISTLE, bias=.05, blot=.2); v.clay(v.rod(15.2, 17.4, 3.9, 3.7, c=(.6, -2.4)), ROPE, bias=.15); v.clay(v.line([(3.6, 16.4, -1), (6.4, 18.2, .4), (8.2, 18, 1.2)], 1.3, .8) | v.line([(3.8, 16, -1.6), (6.6, 15.8, -.6)], 1.2, .7), ROPE, bias=.2); P['head'] = v
    # 팔 (원점: 어깨, 땅에서 41.5칸 / 팔꿈치 -11). 둥근 어깨와 알통, 팔뚝은 위가 굵다
    v = Vox((-10, -17, -10), (10, 8, 10), 6); v.clay(v.ell((0, -.9, 0), (6., 5.6, 6.3), 2.15) | v.ell((.3, -6.2, .7), (5.6, 5.6, 5.9), 2.1) | v.cap((0, -5, 0), (0, -11.6, 0), 4.9, 4.6), TEAL, bias=-.04, blot=.06); v.nudge(np.abs(v.Y + 4.6 + v.X * .22 + np.abs(v.Z) * .12) < .6, -1); v.nudge(v.ell((3.4, 1.6, 1.4), (4., 3.2, 4.)), 1); v.nudge(np.abs(v.Y + 11.3) < .7, -1); both(P, 'arm', v)
    v = Vox((-9, -20, -9), (9, 7, 9), 7); v.clay(v.ell((.2, -3.2, .1), (5.4, 5.6, 5.5), 2.15) | v.cap((0, 0, 0), (0, -9, 0), 4.6, 3.9), TEAL, bias=-.04, blot=.06); v.clay(v.ell((0, -11.8, .4), (4.8, 4.5, 5.3), 2.6), TEAL, bias=.03, blot=.04); v.nudge((v.Y < -12) & (np.abs((v.Z + 40.3) % 2.8 - 1.4) < .5), -2); v.nudge(np.abs(v.Y + 7.9) < .6, -1); v.nudge(v.ell((3., -1.6, 1.6), (3.2, 3., 3.2)), 1); both(P, 'fore', v)
    # 다리 (원점: 골반 옆 / 무릎 -8.5). 기운 잠방이, 짚신
    v = Vox((-11, -17, -10), (11, 6, 10), 9); m = v.lathe([(-14.4, 6.5, 6.6), (-9, 7., 7.2), (-4, 6.9, 7.4), (0, 6.6, 7.4), (4, 5.4, 6.6)], c=(.6, 0), p=2.4); v.clay(m, HEMP, blot=.16); folds(v, m, .4, 8); v.nudge(m & (np.abs(v.Y + 12.2) < .6), 1); v.nudge(m & (np.abs(v.Y + 13.8) < .8), -1); v.cut(v.lathe([(-15, 5.2, 5.3), (-11, 5.2, 5.3)], c=(.6, 0), p=2.4)); both(P, 'thigh', v)
    q = P['thighR']; q.put(q.on & (np.abs(q.Y + 7.4 + q.X * .30) < 3.1), PATCH, grain=.2); q = P['thighL']; q.put(q.on & (np.abs(q.X - 1.2) < 3.1) & (np.abs(q.Y + 8.2) < 2.2) & (q.Z > 0), MEND, grain=.2)
    v = Vox((-10, -15, -9), (10, 6, 12), 10); L = v.lathe([(-11.4, 3.9, 3.9), (-6, 4.7, 4.7), (0, 4.4, 4.4), (3, 3.4, 3.4)], c=(.3, 0)); v.clay(L, TEAL, bias=-.04); both(P, 'shin', v)
    # 발 (원점: 발목, 무릎에서 -10.2, 땅에서 3.8칸)
    v = Vox((-8, -7, -8), (9, 5, 12), 12); sh = (v.ell((.3, -1.6, 1.5), (4.9, 3., 6.9), 2.7) | v.ell((.3, -.6, 0), (4.3, 2.6, 4.3))) & (v.Y > -3.8); v.clay(sh, ROPE, bias=.05); v.nudge(sh & ((np.floor(v.Z + 20) + np.floor(v.Y + 20)) % 2 == 0), -1); v.clay(sh & (v.Y > -.4) & (v.Z > -1) & (v.Z < 5.4), TEAL); v.clay(sh & (v.Y > .4), TEAL); v.put(sh & (v.Y < -3.), [0x6e4422]); both(P, 'foot', v)
    # 방망이: 손잡이가 원점, 굵은 끝이 아래(-y). 짧고 뭉툭하며 옹이가 울퉁불퉁하다
    v = Vox((-10, -25, -10), (10, 9, 10), 11); v.clay(v.rod(-10, 6, 2.3, 2.), CLUB, bias=-.1); v.clay(v.ell((0, 6, 0), (2.7, 1.7, 2.7)), CLUB); v.clay(v.rod(-7.4, -3.4, 3., 2.8), ROPE, bias=.05); v.nudge(np.abs((v.Y + 40 + v.X * .3) % 2.2 - 1.1) < .45, -1); m = v.cap((0, -9.4, 0), (0, -15., 0), 3.5, 5.3) | v.cap((0, -15., 0), (0, -17., 0), 5.3, 4.7)
    for i in range(8): t = i * 2.4; y = -11.2 - (i + .5) / 8 * 7.6; k = 3. + min(1, (-y - 10) / 5) * 1.3; m |= v.ell((np.sin(t) * k, y, np.cos(t) * k), (2.5, 2.4, 2.5))
    v.clay(m & (v.Y < -7), CLUB, bias=.02, blot=.2); P['club'] = v; return P
TINT = dict(goblin=(.93, .94, 1.))          # 빛을 받은 뒤의 살빛이 그림과 같아지게
