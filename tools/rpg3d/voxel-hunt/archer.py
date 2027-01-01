"""궁수(활). 기사(people.hero)와 같은 뼈마디에 어깨와 허리가 좁은 몸이고, 부위마다 관절이 원점이다.
지금 게임의 궁수에서 가져온 것: 둘로 틀어 올린 검은 머리와 붉은 댕기, 뾰족 귀와 송곳니, 흰 옥을 단 짙은 초록 망토, 노랑과 남색 치마, 흰 깃 화살, 붉은 신. 거기에 산짐승을 쫓는 사냥꾼의 털 깃과 가죽을 더했다
python build.py --archer → rpg3d/voxel/hunt/archer.bin (궁수로 놀 때만 읽는다). 몸은 archer.*, 활은 held.bow1 …(줌통)과 _u _d(위아래 고자까지의 몸채, 줌통에서 꺾인다), 나머지는 스킬에 나오는 것"""
import numpy as np
from vox import Vox, hsh, nd
from people import both, mirror, folds, out, SKIN, WRAP, HAIR, NAVY, GOLD, SOLE, U
GREEN = [0x14241c, 0x1b3326, 0x244433, 0x2f5741, 0x3d6c50]; IVORY = [0x9c8672, 0xc4ae95, 0xe0ceb4, 0xf2e6d0, 0xfcf6e8]; FUR = [0x6a5849, 0x8c7865, 0xb19d86, 0xd2c1a8, 0xeadfca]; HIDE = [0x2c1c1a, 0x432a22, 0x5c3a2a, 0x774d36, 0x93664a]
SKIRT = [0x1a2036, 0x232b49, 0x2e375c, 0x3a4570]; OCHRE = [0xa4671c, 0xcb8a2a, 0xe8ab3c, 0xf8c95c]; RED = [0x4e0f18, 0x7a1a22, 0xa62a2c, 0xcb4238, 0xe5644c]; SHOE = [0x3e141a, 0x64202a, 0x8c3034, 0xae4840]; PLUME = [0xb9bfca, 0xdfe3ea, 0xfafbff]; JADE = [0xa9c8ba, 0xd6ece2, 0xf6fffb]; BRASS = [0x7a4a18, 0xb0762a, 0xdca548, 0xf7d684]

def capelet(v, d=0.):
    """어깨를 덮는 망토의 윗자락(원점: 땅에서 46.5칸)"""
    return v.lathe([(-7.4, 11.5 - d, 9.5 - d, -1.7), (-4.6, 11.3 - d, 9.1 - d, -1.6), (-2.2, 10.7 - d, 8.5 - d, -1.5), (-.2, 9.5 - d, 7.7 - d, -1.3), (.9, 7.8 - d, 6.7 - d, -1.1), (1.5, 6.5 - d, 6.1 - d, -.9), (1.9 - d * .5, 5.8 - d, 5.6 - d, -.8)], p=2.15)

def fluff(v, m, seed=0, amp=1.1, size=1.0):
    """털: 겉이 들쭉날쭉하고, 끝으로 갈수록 밝다"""
    n = nd.gaussian_filter(np.random.default_rng(seed).random(v.n), size); n = (n - n.mean()) / n.std(); near = nd.distance_transform_edt(~m); far = m | (near < .6 + amp * n); v.clay(far, FUR, bias=.02, deep=.8, blot=.25, grain=.35); v.nudge(far & (n > .9), 1); v.nudge(far & (n < -.9), -1); return far

def archer():
    P = {}
    # 골반 (원점: 땅에서 25칸). 주름 잡힌 짧은 치마, 붉은 띠, 오른쪽 뒤의 화살집
    v = Vox((-19, -13, -18), (14, 20, 13), 5); th = np.arctan2(v.X, v.Z); q = np.interp(v.Y, [-9, -4, 1, 6, 9.8], [11.4, 10.3, 8.7, 6.7, 5.8]) * (1 + .035 * np.sin(th * 15) * np.clip((6 - v.Y) / 9, 0, 1)); m = (v.Y > -9) & (v.Y < 9.8) & ((np.abs(v.X) / q) ** 2.2 + (np.abs(v.Z) / (q * .84)) ** 2.2 < 1); hem = v.Y + 9
    m &= ~((np.abs(np.abs(th) - .62) < .085 * np.clip((3.2 - v.Y) / 9, 0, 1)) & (v.Y < 0))          # 다리가 나오는 앞트임 둘
    v.clay(m, SKIRT, blot=.10, grain=.03); v.nudge(m & (np.sin(th * 15) < -.72) & (v.Y < 6), -1); v.nudge(m & (np.sin(th * 15) > .8) & (v.Y < 4), 1); band = m & ((hem > 1.0) & (hem < 3.1) | (hem > 4.1) & (hem < 5.1)); v.clay(band, OCHRE, bias=-.10, blot=.10, grain=.03); v.nudge(band & (np.sin(th * 15) < -.72), -1)
    b = v.lathe([(8.2, 6.8, 5.7), (12.4, 6.5, 5.4)], p=2.4); v.clay(b, RED, bias=.02, blot=.10); v.nudge(b & (np.abs((v.Y + .16 * v.X + 40) % 2.1 - 1.05) < .35), -1); v.clay(v.ell((3.4, 10.4, 5.4), (2.3, 2.1, 1.7), 2.6), RED, bias=.10); v.clay(v.line([(3.2, 9.6, 6.2), (2.6, 5.4, 7.2), (3.4, .6, 8.2)], 1.25, 1.) | v.line([(4.2, 9.4, 6.), (5.4, 6., 6.8), (5.8, 2.6, 7.6)], 1.15, .9), RED, bias=.06)
    v.clay(v.ell((-4.2, 8.6, 5.6), (2.3, 2.5, 1.9), 2.8), HIDE, bias=.12, blot=.1); v.dot(-5, 8, 7, BRASS[2])          # 허리 주머니
    a, c = np.array([-10.2, -7.4, -5.6]), np.array([-10.9, 8.2, -9.4]); d = (c - a) / np.linalg.norm(c - a); t = (v.X - a[0]) * d[0] + (v.Y - a[1]) * d[1] + (v.Z - a[2]) * d[2]; px, py, pz = v.X - a[0] - t * d[0], v.Y - a[1] - t * d[1], v.Z - a[2] - t * d[2]; L = np.linalg.norm(c - a); w = 2.7 + 1.1 * np.clip(t / L, 0, 1); case = (t > 0) & (t < L) & ((np.abs(px) / w) ** 2.6 + (np.abs(pz) / (w * 1.15)) ** 2.6 < 1); v.clay(case & ~((t > L - 1.6) & ((np.abs(px) / w) ** 2.6 + (np.abs(pz) / (w * 1.15)) ** 2.6 < .5)), HIDE, bias=.04, blot=.22, grain=.06)
    rim = case & ((t > L - 2.3) | (t < 1.6) | (np.abs(t - L * .46) < .8)); v.clay(rim & ~((t > L - 1.6) & ((np.abs(px) / w) ** 2.6 + (np.abs(pz) / (w * 1.15)) ** 2.6 < .5)), BRASS, bias=-.04, blot=.1, gloss=.4); v.clay(case & (np.abs(px) < 1.1) & (pz < 0) & (t > 4) & (t < L - 4) & (np.abs((t + 20) % 3 - 1.5) < .55), RED, bias=.1)
    for i, (x, z, h) in enumerate([(-1.5, -1.5, 7.2), (1.4, -1.7, 8.0), (-.2, .2, 8.8), (1.7, 1.3, 7.0), (-1.7, 1.5, 7.9)]):          # 꽂힌 화살의 흰 깃
        o = a + d * (L - 3) + np.array([x, 0, z]); e = o + d * (h + 3); v.clay(v.cap(o, e, .62), [0x8d6a45, 0xb58d60, 0xd3ae7e], bias=.05); u = t - L; g = (u > h - 6.4 + (i % 2) * .6) & (u < h - .8) & (np.abs(px - x) < 1.55) & (np.abs(pz - z) < .6) | (u > h - 6.4 + (i % 2) * .6) & (u < h - .8) & (np.abs(pz - z) < 1.55) & (np.abs(px - x) < .6); v.clay(g, PLUME, bias=.16, deep=.7, blot=.08, lift=True); v.put((u > h - .8) & (u < h + .4) & (np.abs(px - x) < .7) & (np.abs(pz - z) < .7), RED[3:4])
    v.clay(v.line([(-9.6, 7.0, -7.2), (-7.0, 9.6, -3.6), (-6.2, 10.4, 1.6)], .95), HIDE, bias=.10); P['hips'] = v          # 화살집을 멘 끈
    # 가슴 (원점: 허리띠 위, 땅에서 34.5칸). 흰 저고리에 털을 댄 가죽 배자
    v = Vox((-13, -4, -10), (13, 19, 11), 7); m = v.lathe([(-3, 5.8, 4.7), (2, 5.5, 4.5), (7.4, 6.5, 5.3, .5), (10.4, 6.9, 5.0, .2), (13., 5.7, 4.3), (14.8, 3.4, 3.3)], p=2.45); v.clay(m, IVORY, bias=.06, deep=.8, blot=.05); folds(v, m, .6, 7, sharp=.93); v.clay(v.rod(11, 18, 2.5, 2.3, c=(0, .2)), SKIN, bias=-.2); v.clay(m & (v.Z > 1) & (v.Y > 11.4 + np.abs(v.X) * 1.3), SKIN, bias=-.12)
    A = lambda x0, y0, x1, y1, w: np.abs(((v.X - x0) * (y1 - y0) - (v.Y - y0) * (x1 - x0)) / np.hypot(x1 - x0, y1 - y0)) < w; skin = out(m) & (v.Z > .5)
    v.clay(skin & A(-4.6, 13.8, .4, 9.2, 1.35) & (v.Y > 9.2), RED, bias=.05, blot=.05); v.clay(skin & A(4.6, 14., -3.4, 4.2, 1.45) & (v.Y > 3.6), RED, bias=.08, blot=.05); v.clay(out(m) & (v.Z > .5) & (A(4.0, 14.6, -2.2, 6.4, .5)) & (v.Y > 8.4), IVORY[3:], bias=.2)          # 깃과 동정
    q = np.abs(v.X + .2); vest = (m | out(m)) & (v.Y < 12.4) & (v.Y > -2.4) & ((q > 3.6) | (v.Z < 0)); v.clay(vest, HIDE, bias=.06, blot=.12, grain=.03); v.clay(vest & (v.Z > 0) & (q < 4.7), FUR[:3], bias=.10, blot=.25, grain=.2); v.clay(vest & (np.abs(v.Y + .6) < .9), FUR[:3], bias=.02, blot=.25, grain=.2)          # 배자의 앞섶과 밑단에 댄 털
    v.nudge(vest & (v.Z < 0) & (np.abs(v.X) < .6), -1); P['chest'] = v
    # 어깨에 두른 망토의 윗자락과 털 깃, 흰 옥 (원점: 땅에서 46.5칸)
    w = Vox((-15, -9, -14), (15, 7, 12), 9); th = np.degrees(np.arctan2(w.X, w.Z)); back = np.maximum(0, np.cos(np.arctan2(w.X, -(w.Z + 1.5)))); high = np.interp(w.Y, [-6, -3.4, -1.6, .2, 2], [104, 84, 60, 38, 24]); low = -2.6 - 3. * back ** 2; a = capelet(w) & ~capelet(w, 1.8) & (w.Y > low) & (np.abs(th) > high)
    w.clay(a, GREEN, bias=.02, deep=.55, blot=.10); w.nudge(a & (np.abs((np.abs(w.X) * .6 + w.Y + 40) % 4.4 - 2.2) < .5) & (w.Y < .6), -1); w.clay(a & (w.Y < low + 1.2), OCHRE, bias=-.16, blot=.1)
    n = nd.gaussian_filter(np.random.default_rng(11).random(w.n), .8); n = (n - n.mean()) / n.std(); r = np.hypot(w.X / 1.06, w.Z + .9); ring = (r < 7.0 + .35 * n) & (r > 3.7) & (np.abs(w.Y - 1.2 - .05 * (w.Z + 1)) < 1.5 + .3 * n) & (np.abs(th) > 46); w.clay(ring, FUR, bias=.10, deep=.9, blot=.3, grain=.25)          # 털 깃
    w.clay(w.line([(-5.6, .7, 3.6), (-2.8, -.4, 6.0), (.0, -.9, 6.8), (2.8, -.4, 6.0), (5.6, .7, 3.6)], .8), OCHRE, bias=-.05); w.clay(w.ell((0, -1.1, 7.1), (1.9, 1.9, 1.3), 2.3), JADE, bias=.16, gloss=.6); w.put(w.ell((0, -1.1, 8.2), (.7, .7, .7)), RED[3:4]); P['mantle'] = w          # 망토를 여미는 끈과 흰 옥
    near = nd.binary_dilation((capelet(w) & ~capelet(w, 3.2) & (np.abs(th) > high) & (w.Y > -6)) | ring, iterations=1); hide = np.zeros(v.n, bool); o = (w.lo + [0, 12, 0]) - v.lo; I = [np.arange(k) + s for k, s in zip(w.n, o)]; ok = [(i >= 0) & (i < k) for i, k in zip(I, v.n)]; hide[np.ix_(*[i[g] for i, g in zip(I, ok)])] = near[np.ix_(*ok)]; v.cut(hide & (np.hypot(v.X, v.Z) > 4.2))          # 망토에 덮인 자리는 비운다
    # 머리 (원점: 턱 아래, 땅에서 50칸)
    P['head'] = head()
    # 팔 (원점: 어깨 / 팔꿈치 -9 / 손목 -17.2). 흰 소매, 왼팔에는 시위를 막는 가죽 팔찌
    v = Vox((-6, -13, -6), (7, 6, 6), 4); m = v.cap((0, -.2, 0), (0, -9.4, 0), 2.95, 2.55) | v.ell((.1, -.2, 0), (2.8, 3., 3.)); v.clay(m, IVORY, bias=.0, blot=.08); v.nudge(m & (np.abs((v.Y + v.X * .3 + 40) % 3.7 - 1.85) < .5), -1); both(P, 'arm', v); q = P['armL']; q.cut((q.Y > -2.2) & ~q.ell((-.1, -2.2, -.1), (2.8, 2.8, 2.8))); q = P['armR']; q.cut((q.Y > -2.2) & ~q.ell((.1, -2.2, -.1), (2.8, 2.8, 2.8)))
    v = Vox((-6, -11, -6), (6, 4, 6), 6); m = v.cap((0, .4, 0), (0, -7.6, 0), 2.6, 2.25); v.clay(m, HIDE, bias=.10, blot=.16); v.clay(v.on & (v.Y > .2), IVORY, bias=-.04, only=True); v.clay(out(m) & ((np.abs(v.Y + 1.2) < .6) | (np.abs(v.Y + 6.6) < .6)), BRASS, bias=.0, gloss=.4); v.clay(out(m) & (v.X > .8) & (np.abs((v.Y + np.abs(v.Z) * .9 + 40) % 2.6 - 1.3) < .45) & (v.Y < -1.8) & (v.Y > -6), RED, bias=.14); P['foreL'] = v
    v = Vox((-6, -11, -6), (6, 4, 6), 6); m = v.cap((0, .4, 0), (0, -7.6, 0), 2.7, 2.15); v.clay(m, IVORY, bias=.02, blot=.08); v.clay(m & (v.Y < -3), WRAP, bias=.08); v.nudge(m & (v.Y < -3) & (np.abs((v.Y + v.X * .3 + 40) % 2.4 - 1.2) < .45), -1); P['foreR'] = v
    v = Vox((-5, -8, -5), (5, 3, 6), 8); v.clay(v.ell((0, -2.3, .2), (2.35, 2.9, 2.75), 2.7), SKIN, bias=.10, deep=.9, blot=.04); v.clay(v.ell((-1.6, -1.8, 2.1), (1.1, 1.7, 1.3)), SKIN, bias=.16); v.nudge((v.Y < -3) & (np.abs((v.Z + 20.2) % 1.9 - .95) < .4), -1); both(P, 'hand', v); q = P['handR']; q.put(q.on & (np.abs(q.Y + 1.6) < .7) & (q.Z > 1.6), JADE)          # 깍지
    # 다리 (원점: 골반 옆 / 무릎 -11.6 / 발목 -9.6). 검은 바지, 무릎까지 오는 가죽 행전, 붉은 신
    v = Vox((-9, -17, -9), (9, 6, 9), 12); m = v.lathe([(-14.4, 3.7, 4.1, .1), (-9, 4.1, 4.5, .2), (-3, 4.6, 5.1, .1), (4.4, 4.0, 4.8)], c=(.2, 0), p=2.25); v.clay(m, NAVY, bias=-.08, blot=.06, grain=.02); folds(v, m, .5, 6, sharp=.9); both(P, 'thigh', v)
    v = Vox((-9, -15, -9), (9, 8, 11), 14); m = v.ell((.2, 1.8, .2), (4.3, 3.9, 4.8), 2.3) & (v.Y > -1.4); L = v.lathe([(-10.2, 2.5, 2.8), (-7, 2.8, 3.1), (-2.4, 3.3, 3.6), (1.6, 3.6, 4.0)]); v.clay(m, NAVY, bias=-.08); v.clay(L, HIDE, bias=.02, blot=.20); v.clay(out(L) & (v.Y > .3) & (v.Y < 1.9) | L & (v.Y > .3), FUR, bias=.0, blot=.25, grain=.3); v.clay(out(L) & (v.Y < 0) & (np.abs((v.Y + np.abs(v.X) * .8 + 40) % 3.4 - 1.7) < .5) & (v.Z > -1), OCHRE, bias=-.05); both(P, 'shin', v)
    v = Vox((-8, -7, -8), (8, 5, 12), 15); ft = (v.ell((.1, -2., 1.3), (3.4, 2.9, 5.4), 2.5) | v.rod(-1.8, .9, 3.2, 2.9, c=(.1, -.3), p=2.5) | v.line([(0, -2.2, 5.), (0, -1.5, 7.), (0, -.2, 7.9)], 1.7, .8)) & (v.Y > -3.8); v.clay(ft, SHOE, bias=.10, blot=.08); v.clay(ft & (v.Y > -.1), HIDE, bias=.06); v.put(ft & (v.Y < -2.8), SOLE); both(P, 'foot', v)
    return P

def head():
    """검은 머리를 가르마 타서 둘로 틀어 올리고 붉은 댕기로 묶었다. 댕기의 꼬리는 흔들리는 천이라 hero.js 가 단다"""
    v = Vox((-17, -4, -14), (17, 27, 14), 3); f = v.ell((0, 6.4, .2), (5.5, 6.9, 6.9), 3.4) & (np.abs(v.X) < 2.7 + np.maximum(0, v.Y) * 1.05); v.clay(f, SKIN, bias=.24, deep=.38, blot=.03, grain=0, lift=True)
    for s in (1, -1): v.clay(v.line([(s * 5.2, 4.8, 1.2), (s * 7.4, 5.5, 1.1), (s * 10.6, 8.0, .4)], 1.8, .5) & (np.abs(v.Z - 1.) < 1.3), SKIN, bias=.14); v.nudge(v.line([(s * 6.6, 5., 2.2), (s * 8.8, 6.5, 1.9)], .8, .5), -2); v.put(v.ell((s * 7.2, 3.3, 1.6), (.8, .9, .8)), JADE)          # 뾰족 귀와 옥 귀걸이
    B = lambda s: (s * 9.7, 17.0, -2.7); H = v.ell((0, 10.8, -1.1), (8.2, 7.0, 7.9), 2.3) | v.ell((0, 6.6, -3.4), (6.8, 4.4, 5.0), 2.2) & (v.Y > 2.6); H &= ~((v.Z > .2) & (v.Y < 9.6) & (np.abs(v.X) < 7.4)); hair = H.copy()
    for x0, x1, y1, z1 in ((-5.4, -6.9, 6.2, 5.8), (-3.6, -5.0, 8.0, 6.9), (-1.4, -2.6, 8.9, 7.5), (1.0, 1.0, 10.2, 7.6), (2.6, 3.6, 8.8, 7.4), (4.2, 5.6, 7.9, 6.7), (5.6, 7.0, 6.0, 5.7)): hair |= v.line([(x0 * .55 + .5, 16.2, 3.4), (x0, 13.2, 6.0), (x1, y1, z1)], 2.1, .9)          # 가르마에서 양옆으로 갈라 내린 앞머리
    for s in (1, -1):
        hair |= v.line([(s * 6.8, 11.5, 2.8), (s * 7.5, 6.6, 3.2), (s * 7.2, 2.4, 3.4), (s * 6.5, -.8, 3.4)], 1.7, .6); hair |= v.cap((s * 5.4, 13.8, -1.8), (s * 8.2, 15.9, -2.6), 3.2, 2.7); b = B(s)
        for i in range(6): t = i * 1.05 + .3; hair |= v.ell((b[0] + s * .5 * np.cos(t), b[1] + np.sin(t) * 1.05, b[2] + np.cos(t) * 1.05), (3.75, 3.6, 3.75))          # 틀어 올린 머리
        for p, q in (((s * 12.4, 18.6, -4.4), (s * 15.0, 20.0, -6.0)), ((s * 12.6, 14.8, -4.6), (s * 14.6, 12.6, -5.8)), ((s * 9.2, 19.8, -5.2), (s * 9.8, 21.6, -7.6))): hair |= v.cap(p, q, 1.5, .35)          # 삐져나온 머리카락
        hair |= v.line([(s * 3.4, 4.4, -7.0), (s * 3.8, 1.8, -7.4), (s * 3.0, -.2, -6.8)], 1.3, .5)          # 목덜미의 잔머리
    face = (v.Z > .4) & (np.abs(v.X) < 5.4) & (v.Y < 7.4); hair &= ~(face & ~((np.abs(v.X) > 5) & (v.Z < 5)))
    for s in (1, -1): hair &= ~((v.line([(s * 6.4, 5.5, 1.2), (s * 8.4, 6.6, 1.1), (s * 12.5, 9.6, .4)], 2.3, 1.6)) & (v.Z > -.6) & (s * v.X > 7.6))          # 귀가 나올 자리
    v.clay(hair, HAIR, bias=.02, deep=1.05, blot=.08); part = np.abs(v.X - .6 - .03 * v.Z) < .6; v.nudge(hair & part & (v.Y > 12) & (v.Z > -6), -1)
    for s in (1, -1):
        b = B(s); side = hair & (s * v.X > .6); u, w = v.Y - 15.2, v.Z + 2.4; ang = np.arctan2(w, u); bun = np.sqrt((v.X - b[0]) ** 2 + (v.Y - b[1]) ** 2 + (v.Z - b[2]) ** 2) < 5.2; comb = ang * 3.4 + .05 * np.abs(v.X); v.nudge(side & ~bun & (np.abs(comb % 1 - .5) < .10), -1); v.nudge(side & ~bun & (np.abs((comb + .5) % 1 - .5) < .12) & (v.Y > 11), 1)          # 쪽으로 당겨 빗은 결
        a = np.arctan2(v.Y - b[1], v.Z - b[2]); r = np.hypot(v.Y - b[1], v.Z - b[2]); k = a * .955 + r * .34; v.nudge(hair & bun & (np.abs(k % 2 - 1) < .24), -1); v.nudge(hair & bun & (np.abs((k + 1) % 2 - 1) < .24) & (v.Y > b[1] - 1), 1)
        t = ((v.X - s * 5.4) * s * 2.8 + (v.Y - 13.8) * 2.1 + (v.Z + 1.8) * -.8) / 12.9; d = np.sqrt((v.X - s * (5.4 + 2.8 * t)) ** 2 + (v.Y - 13.8 - 2.1 * t) ** 2 + (v.Z + 1.8 + .8 * t) ** 2); v.clay((np.abs(t - .5) < .36) & (d < 3.9), RED, bias=.06, blot=.08)          # 댕기를 두른 자리
        v.clay(v.ell((s * 7.6, 12.8, -5.8), (1.5, 1.5, 1.4)), RED, bias=.10); v.clay(v.ell((s * 9.9, 13.6, -6.2), (2.2, 1.5, 1.0)) | v.ell((s * 5.7, 11.5, -6.8), (2.2, 1.4, 1.0)), RED, bias=.02)          # 나비 매듭
    v.g[(v.kind > 0) & (v.Y > 9.5) & (v.g == 0) & hair] = 2 / 15
    DARK, LASH = 0x150f17, 0x1d1219
    for x, y, c in [(x, y, {4: 0x4f8a63, 5: 0x1f3a2c, 6: DARK}[y]) for x in (-4, -3, 2, 3) for y in (4, 5, 6)] + [(x, y, 0xfff4e8) for x in (-5, 4) for y in (4, 5)] + [(x, 7, LASH) for x in (-5, -4, -3, 2, 3, 4)] + [(-5, 6, LASH), (4, 6, LASH), (-6, 7, LASH), (5, 7, LASH)] + [(0, 4, 0xf0945c), (-1, 2, 0xb4483a), (0, 2, 0xb4483a), (1, 2, 0xfff2e2)]: v.front(x + .5, y + .5, c, glow=1 / 15)          # 눈, 속눈썹, 입, 송곳니
    v.finish(light=(-.42, .82, .30)); return v

# ---- 활 (원점: 쥔 자리, 위 고자가 +y, 화살이 나가는 쪽이 +z, 시위는 -z). 줌통과 위아래 몸채를 따로 내어, 시위를 당기면 몸채가 휜다
WOODY = [0x3f251d, 0x62402c, 0x895c3a, 0xae7e4d, 0xd0a268, 0xe8c48c]; HORNY = [0x1d1618, 0x322528, 0x4a393a, 0x6a5450]; IRONS = [0x343747, 0x4a4e62, 0x686e84, 0x8d94a8, 0xb9c0cf, 0xe4e9f2]; GUARD = [0x1a1b25, 0x282a37, 0x3a3d4e, 0x535768, 0x7c8294]; GRIPS = [0x4c1116, 0x741a1c, 0x9f2c28, 0xc34a3c]; GILT = [0x7a4a14, 0xa86e1e, 0xd59a2c, 0xf3c24a, 0xffe28a]
BONES = [0x6f5d47, 0x988263, 0xbfa984, 0xdccaa6, 0xf3e9d2]; SOUL = [0x12909c, 0x22c0c2, 0x54e4dc, 0xb4fff2]; SHROUD = [0x1c1230, 0x2f1e4e, 0x472e74, 0x63449a]; BARK = [0x24160f, 0x3a2418, 0x553723, 0x734d30, 0x936640, 0xb38455]; HEMP = [0x4a3a22, 0x6e5833, 0x95794a, 0xbb9c66, 0xdcc492]; RUSTY = [0x2a1613, 0x46231a, 0x6a3522, 0x8f4b2a, 0xb36a3a]; AMBER = [0xffab22, 0xffd872]; LEAF = [0x2f9a4a, 0x6fe06a, 0xd8ffc0]; STONY = [0x3a3440, 0x544c56, 0x70666c, 0x8e8480, 0xaea496]
class Stave:
    """활의 몸채: 높이마다의 앞뒤 자리 P 를 부드럽게 잇는다. a 는 줌통에서 잰 높이, f 는 몸채의 가운데에서 앞으로 잰 거리"""
    def __init__(s, P, half=34, seed=3, wide=5, deep=14, low=None):
        from scipy.interpolate import PchipInterpolator as curve
        v = s.v = Vox((-wide, -half, -deep), (wide, half, deep), seed); s.a = np.abs(v.Y); y, z = np.array(P, float).T; c = curve(y, z, extrapolate=True); q = np.clip(s.a, 0, y[-1]); s.z = c(q); s.end = y[-1]; s.slope = np.sqrt(1 + c.derivative()(q) ** 2); s.f = (v.Z - s.z) / s.slope; s.tip = (y[-1], z[-1]); s.at = lambda h: float(c(h))
    def limb(s, w, t, a0=0, a1=99):
        """w, t: [높이, 너비의 반, 두께의 반] 을 이은 몸채"""
        f = lambda T: np.interp(s.a, *np.array(T, float).T); return (np.abs(s.v.X) < f(w)) & (np.abs(s.f) < f(t)) & (s.a >= a0) & (s.a < min(a1, s.end))
    def ring(s, h, tall, w, t): return (np.abs(s.a - h) < tall / 2) & (np.abs(s.v.X) < w) & (np.abs(s.f) < t)
def wrap(v, m, cols, step=2.4, bias=.06, **k): v.clay(m, cols, bias=bias, **k); v.nudge(m & (np.abs((v.Y + v.Z * .5 + v.X * .3 + 60) % step - step / 2) < .5), -1)
def piece(v, which, up, down):
    """활을 줌통(g), 위(u), 아래(d)로 나눈다. 위아래는 꺾이는 자리가 원점이고, 이음매는 줌통 쪽의 감개가 덮는다"""
    v.finish(); lo, hi = dict(g=(-down - 1, up + 1), u=(up - 2, 99), d=(-99, -down + 2))[which]; off = dict(g=0, u=up, d=-down)[which]; j = (v.Y[0, :, 0] > lo) & (v.Y[0, :, 0] < hi); k = np.flatnonzero(j); q = Vox((v.lo[0], int(v.lo[1] + k[0] - off), v.lo[2]), (v.lo[0] + v.n[0], int(v.lo[1] + k[-1] + 1 - off), v.lo[2] + v.n[2]), v.seed)
    for n in ('on', 'c', 'g', 's', 'kind'): setattr(q, n, getattr(v, n)[:, j].copy())
    q.done = True; q.clays = []; return q
def bow1():
    """나무 활: 벚나무 껍질을 감은 몸채에 붉은 줌통, 뿔로 깎은 고자"""
    b = Stave([(0, -.9), (4, .5), (9, 1.), (14, -1.1), (18.5, -4.6), (21.8, -6.9), (24.5, -6.8), (27.4, -4.4)]); v = b.v; m = b.limb([(0, 1.7), (8, 1.75), (18, 1.45), (23, 1.15), (28, 1.)], [(0, 1.6), (8, 1.35), (18, 1.25), (24, 1.15), (28, .9)]); v.clay(m, WOODY, bias=.06, blot=.14, grain=.08); v.clay(m & (b.f > .35) & (b.a > 6), HORNY, bias=.10, blot=.1); v.nudge(m & (b.f < .2) & (np.abs((b.a + 40) % 3.3 - 1.6) < .4), -1)
    v.clay(m & (b.a > 22.6), BONES[1:], bias=.06, blot=.06); v.cut((np.abs(b.a - 25.6) < .6) & (b.f < -.2)); wrap(v, (b.a < 4.8) & (np.abs(v.X) < 1.9) & (np.abs(b.f) < 1.9), HIDE)
    for h, tall in ((6.2, 2.9), (15.4, 1.6), (21.9, 1.8)): wrap(v, b.ring(h, tall, 2.15 if h < 9 else 1.8, 2. if h < 9 else 1.7), RED, 1.9, bias=.10)
    return v
def bow2():
    """무쇠 활: 쇠 비늘을 물린 몸채, 앞으로 벼린 날, 금고리, 붉은 줌통"""
    b = Stave([(0, -.7), (5, 1.1), (10, 1.5), (15, -.9), (20, -5.1), (23.6, -7.7), (26.4, -7.3), (29.4, -4.0)], seed=5); v = b.v; m = b.limb([(0, 1.9), (7, 2.1), (18, 1.7), (24, 1.35), (30, 1.1)], [(0, 1.7), (8, 1.7), (18, 1.5), (25, 1.3), (30, .9)]); v.clay(m, GUARD, bias=.14, blot=.1, gloss=.45); k = b.a % 3.; v.clay(m & (b.a > 7) & (np.abs(v.X) > .0) & (k < 2.1), IRONS, bias=.02, deep=.9, blot=.08, gloss=.7); v.nudge(m & (b.a > 7) & (k < .9), 1)
    e = np.interp(b.a, [7.5, 9.5, 12, 15, 18, 20], [1.4, 3.6, 4.4, 4.2, 3.0, 1.2]); blade = (b.a > 7.5) & (b.a < 20) & (b.f > .8) & (b.f < e) & (np.abs(v.X) < np.where(b.f < e - 1.2, 1.05, .6)); v.clay(blade, IRONS, bias=.16, blot=.06, gloss=.8); v.nudge(blade & (b.f > e - 1.2), 2); v.cut(blade & (b.f > e - .9) & ((np.abs(b.a - 11.5) < .5) & (v.Y > 0) | (np.abs(b.a - 15.5) < .6) & (v.Y < 0)))          # 앞날과 이 빠진 자리
    v.clay(b.ring(27.6, 3.4, 1.5, 1.4) & m, IRONS[2:], bias=.1, gloss=.7); wrap(v, (b.a < 4.8) & (np.abs(v.X) < 2.) & (np.abs(b.f) < 2.), GRIPS)
    for h, tall, w in ((6.2, 2.6, 2.6), (21.2, 1.6, 2.1), (25.2, 1.2, 1.8)): v.clay(b.ring(h, tall, w, w * .95), GILT[1:], bias=.02, blot=.05, gloss=.5)
    return v
def bow3():
    """저승 활: 휜 갈비뼈 둘 속으로 청록 넋이 흐르고, 줌통 위에서 해골이 과녁을 본다"""
    b = Stave([(0, -.5), (5, 1.5), (10, 2.0), (15, -.4), (20, -4.9), (24., -8.0), (27.2, -7.5), (31., -3.1)], seed=9); v = b.v; w = .25 * np.sin(b.a * .9 + 1); m = (np.abs(v.X) < np.interp(b.a, [0, 8, 18, 26, 31], [1.9, 2.2, 1.9, 1.5, .8]) + w) & (np.abs(b.f) < np.interp(b.a, [0, 8, 18, 26, 31], [1.8, 2.0, 1.8, 1.4, .7]) + w) & (b.a < b.end); v.clay(m, BONES, bias=.10, deep=.9, blot=.14, grain=.08, gloss=.12); v.nudge(m & (np.abs((b.a + b.f + 60) % 5.2 - 2.6) < .5), -1)
    for h, L in ((9.5, 4.6), (13.5, 4.9), (17.5, 4.0)): z = b.at(h); [v.clay(v.cap((0, s * h, z + .6), (0, s * (h + 1.8), z + L), 1.25, .4), BONES[1:], bias=.14) for s in (1, -1)]          # 앞으로 돋은 가시
    vein = m & (b.a > 7) & (b.a < 27) & (np.abs(b.f - .9 * np.sin(b.a * .8)) < .62); v.put(vein & (v.shell(m)), SOUL[1:], grain=.5, glow=.85); wrap(v, (b.a < 4.6) & (np.abs(v.X) < 2.1) & (np.abs(b.f) < 2.1), SHROUD)
    v.clay(b.ring(6.2, 2.8, 2.7, 2.6), BONES[:4], bias=.04); z = b.at(7.4) + 2.2; v.clay(v.ell((0, 8.2, z), (3.2, 3.1, 3.1), 2.3), BONES, bias=.14, blot=.05); v.clay(v.box(-1.9, 1.9, 4.2, 6.2, z - 1, z + 2.3), BONES[:4], bias=.10)
    for s in (1, -1): hole = v.box(s * 1.6 - 1., s * 1.6 + 1., 7.4, 9.4, z + .6, z + 4); v.cut(hole & (v.Z > z + 1.8)); v.put(v.on & hole, [0x120d16]); v.put(v.on & hole & (v.Y < 8.4) & (np.abs(v.X - s * 1.5) < .6), SOUL[2:], glow=1)
    v.nudge(v.box(-.6, .6, 4.2, 5.4, z, z + 3), -2); return v
def bowtotem():
    """먼지 대왕의 장승 활: 뿌리째 뽑힌 장승을 휘어 만들었다. 줌통 위의 얼굴이 과녁을 노려보고, 고자에는 돌이 묶였다"""
    b = Stave([(0, -.8), (6, .6), (12, 1.), (18, -1.), (23, -5.), (27, -7.6), (30, -7.4), (33., -5.)], half=38, seed=5, wide=7, deep=14); v = b.v; r = np.interp(b.a, [0, 6, 16, 26, 33], [2.1, 2.7, 2.5, 1.9, 1.2]); m = (np.hypot(v.X / 1.05, b.f) < r) & (b.a < b.end); ang = np.arctan2(v.X, b.f); v.clay(m, BARK, bias=.08, blot=.14, grain=.08); v.nudge(m & (np.abs((ang * 2.4 + .3 * np.sin(v.Y * .3) + 40) % 1.25 - .6) < .17), -1)
    z = b.at(11.5) + .8; f = v.ell((0, 11.8, z), (4.5, 7.6, 4.4), 2.5); v.clay(f, BARK, bias=.10, blot=.12, grain=.06); hat = v.ell((0, 18.4, z - .2), (5.4, 1.5, 5.2), 2.4) | v.ell((0, 19.6, z - .6), (3.7, 2.6, 3.6)); v.clay(hat & ~((v.X > 2.4) & (v.Y > 19)), [0x120e15, 0x1f1920, 0x32282f, 0x4a3c41], bias=.06)
    for s in (1, -1): v.clay(v.ell((s * 2.1, 14., z + 3.4), (1.9, 1.8, 1.3)), BARK[2:], bias=.16); v.put(v.on & v.box(s * 2. - 1., s * 2. + 1., 13., 15., z + 2.2, z + 6), AMBER, grain=.6, glow=1); v.clay(v.cap((s * .6, 15.4, z + 4.3), (s * 4., 17.2, z + 2.6), 1.1, .8), BARK[:3], bias=0)
    v.clay(v.cap((0, 14.2, z + 4.0), (0, 11.2, z + 4.9), .9, 1.4), BARK[1:], bias=.18); maw = (np.abs(v.X) < 3.6) & (np.abs(v.Y - 8.4 + .10 * v.X ** 2) < 1.7) & (v.Z > z + 1.5); v.cut(maw & (v.Z > z + 3.3)); v.put(v.on & maw, [0x140605, 0x2c0e0b]); v.put(v.on & maw & (v.Z > z + 2.2) & (np.abs(v.Y - 8.1 + .10 * v.X ** 2) < .6) & (np.abs(v.X) < 2.6), [0xe2720f, 0xffab22], grain=.6, glow=.9)
    for x, h in ((-2.5, 2.2), (-.5, 1.1), (.5, 1.1), (2.5, 2.2)): y = 9.7 - .10 * x * x; v.clay(v.cap((x, y, z + 3.6), (x, y - h, z + 4.1), .75, .3), BONES[2:], bias=.14)
    wrap(v, (b.a < 4.6) & (np.hypot(v.X, b.f) < 2.5), HEMP, 2.2); wrap(v, (np.abs(v.Y + 6.6) < 1.7) & (np.hypot(v.X, b.f) < 3.2), HEMP, 2.); wrap(v, (np.abs(v.Y - 21.6) < 1.4) & (np.hypot(v.X, b.f) < 3.1), HEMP, 2.)
    for s in (1, -1): h = 27.4; c = (0, s * h, b.at(h) + .4); rock = v.ell(c, (2.9, 3.0, 2.9), 2.8); v.clay(rock, STONY, bias=.06, blot=.2, grain=.1); v.clay(rock & (np.abs(v.Y - c[1] - .4 * v.X) < .7), HEMP, bias=.06); v.put(v.shell(rock) & (np.abs(v.X * .8 + v.Z - c[2] - .8) < .55) & (v.Y * s > h - 1), AMBER, glow=.8)
    for i in range(5): t = i * 1.3; v.clay(v.cap((0, -30, b.at(30)), (np.sin(t) * 2.8, -35.4 + i % 2, b.at(33) + np.cos(t) * 2.6), .95, .4), BARK[:4], bias=.04)
    return v
def bowsickle():
    """왕 허수아비의 낫날 활: 논을 베던 큰 낫 둘을 등지게 묶었다. 앞이 날이고, 이 빠진 자리에서 초록 불이 샌다"""
    b = Stave([(0, -1.), (6, .4), (12, .4), (18, -2.2), (24, -6.6), (28.6, -8.8), (32., -7.8), (35., -4.6)], half=40, seed=11, wide=5, deep=15); v = b.v; back = -np.interp(b.a, [0, 6, 20, 30, 35], [1.6, 1.8, 1.4, 1.0, .5]); e = np.interp(b.a, [5, 8, 13, 19, 26, 31, 35], [1.4, 4.2, 5.4, 4.9, 3.5, 2.0, .4]); blade = (b.a > 5) & (b.a < b.end) & (b.f > back) & (b.f < e) & (np.abs(v.X) < np.where(b.f < .8, 1.25, np.where(b.f < e - 1.3, .95, .55)))
    v.clay(blade, RUSTY, bias=.06, blot=.26, grain=.12, gloss=.2); v.nudge(blade & (b.f < .2), -1); v.clay(blade & (b.f > e - 1.3), IRONS[1:], bias=.14, blot=.1, gloss=.6); nick = ((np.abs(v.Y - 11.4) < .9) | (np.abs(v.Y - 20.6) < 1.1) | (np.abs(v.Y + 14.6) < 1.) | (np.abs(v.Y + 23.4) < .8)); v.cut(blade & nick & (b.f > e - 1.6)); v.put(v.on & blade & nick & (b.f > e - 2.8), LEAF, grain=.5, glow=.95); v.put(blade & v.on & (np.abs(b.f - .9) < .5) & (b.a > 8) & (b.a < 28) & ((b.a + 40) % 4.4 < 2.2), LEAF[:2], grain=.5, glow=.55)
    core = (b.a < 9.5) & (np.hypot(v.X, b.f) < np.interp(b.a, [0, 6, 9.5], [1.9, 2.3, 1.6])); v.clay(core, BARK, bias=.08, blot=.12); wrap(v, (b.a < 4.6) & (np.hypot(v.X, b.f) < 2.3), HEMP, 2.2)
    for h in (6.4, 8.6): wrap(v, (np.abs(b.a - h) < 1.) & (np.hypot(v.X / 1.1, b.f - .4) < 3.), HEMP, 1.8)
    for i in range(9): t = i * 2.2; s = 1 if i % 2 else -1; h = 7.4 + (i % 3); v.clay(v.cap((np.sin(t) * 1.4, s * h, b.at(h) + np.cos(t) * 1.4), (np.sin(t) * 4.2, s * (h - 3.4 - i % 3), b.at(h) - 1.4 + np.cos(t) * 2.6), .7, .3), [0x8a6a30, 0xb58e44, 0xdcb765], bias=.1)          # 풀어진 짚
    return v
BOWS = dict(bow1=(bow1, 6, 6), bow2=(bow2, 6, 6), bow3=(bow3, 6, 6), bowtotem=(bowtotem, 21, 7), bowsickle=(bowsickle, 8, 8))

# ---- 화살 (원점: 오늬, 촉이 +z)
SHAFT = [0x6e4a33, 0x94683f, 0xb88a56, 0xd8ae78]; QUILL = [0xa9b0be, 0xd3d9e2, 0xf4f6fb]
def shaft(L, r, head, vane, plume=QUILL, tip=IRONS, band=RED, seed=4):
    """L 대의 길이, r 굵기, head [촉의 길이, 너비, 두께], vane [깃이 시작하는 자리, 길이, 높이]"""
    R = int(max(head[1], vane[2] + r)) + 2; v = Vox((-R, -R, -1), (R, R, int(L + head[0]) + 2), seed); q = np.hypot(v.X, v.Y); m = (q < r) & (v.Z > 0) & (v.Z < L); v.clay(m, SHAFT, bias=.06, blot=.1); v.nudge(m & (np.abs((v.Z + 40) % 7 - 3.5) < .4), -1)
    t = np.clip((v.Z - L) / head[0], 0, 1); w = np.where(t < .3, t / .3, (1 - t) / .7) ** .8; h = (v.Z > L - .5) & (v.Z < L + head[0]) & (np.abs(v.X) / (head[1] * w + .55) + np.abs(v.Y) / (head[2] * w + .55) < 1); v.clay(h, tip, bias=.14, gloss=.7); v.nudge(h & (np.abs(v.X) > head[1] * w - .6), 1); v.clay((q < r + .7) & (np.abs(v.Z - L + .8) < 1.1), band, bias=.1); v.clay((q < r + .6) & ((np.abs(v.Z - vane[0]) < .8) | (np.abs(v.Z - vane[0] - vane[1]) < .8)), band, bias=.06)
    for i in range(3):
        a = 1.5708 + i * 2.0944; u, side = v.X * np.cos(a) + v.Y * np.sin(a), v.X * np.sin(a) - v.Y * np.cos(a); k = (v.Z - vane[0]) / vane[1]; top = r + vane[2] * np.clip(np.where(k < .22, .55 + k * 2, 1 - (k - .22) * .95), 0, 1); f = (k > 0) & (k < 1) & (u > r - .5) & (u < top) & (np.abs(side) < .62); v.clay(f, plume, bias=.12, deep=.7); v.nudge(f & (np.abs((v.Z + u + 40) % 2.6 - 1.3) < .35), -1)
    v.clay((q < r + .25) & (v.Z < 1.4) & (v.Z > -.5) & (np.abs(v.X) > .4), BONES[1:], bias=.08); return v
def arrow(): return shaft(30, .98, (6, 2.0, 1.1), (2.4, 8.4, 2.6))
def arrow_big():
    """육량전: 여섯 냥 무게의 쇠촉을 박은 큰 화살. 꿰뚫는 화살에 쓴다"""
    return shaft(44, 1.6, (15, 5.2, 1.7), (3.4, 13, 4.2), tip=IRONS, band=GILT[1:])
def arrow_cry():
    """우는살: 속을 비우고 구멍을 낸 뼈 촉이 바람을 먹고 운다"""
    v = shaft(30, .98, (5, 1.6, 1.1), (2.4, 8.4, 2.6)); w = Vox((-5, -5, -1), (5, 5, 40), 4)
    for n in ('on', 'c', 'g', 's'): a = getattr(w, n); b = getattr(v.finish(), n); o = 5 + v.lo[0]; a[o:o + v.n[0], o:o + v.n[1], :min(41, v.n[2])] = b[:, :, :min(41, v.n[2])]
    b = w.ell((0, 0, 28.5), (3.3, 3.3, 4.4), 2.2); w.clay(b, BONES, bias=.12, blot=.1); w.nudge(b & (np.abs(w.Z - 26) < .5), -2)
    for i in range(4): a = i * 1.5708 + .785; w.put(w.on & w.ell((np.cos(a) * 3, np.sin(a) * 3, 30.2), (1.05, 1.05, 1.3)), [0x1a1210])
    return w
# ---- 도깨비 덫 (원점: 땅 위의 한가운데. 아가리 둘은 x 축을 경첩 삼아 닫힌다)
TRAPS = [0x1c1a24, 0x2c2a38, 0x434152, 0x5f5f72, 0x85879a, 0xb6bac8]; FLAME = [0x1fa8b4, 0x46dcd2, 0xb6fff0]
def trap():
    """귀면 기와처럼 부릅뜬 도깨비 얼굴이 하늘을 보고 누웠다. 밟으면 입이 닫힌다"""
    v = Vox((-16, -3, -16), (16, 10, 16), 6); q = np.hypot(v.X, v.Z); v.clay((q < 14.4) & (q > 11.2) & (v.Y < 2.2) & (v.Y > -2), TRAPS, bias=.06, blot=.1, gloss=.5); v.nudge((q < 14.4) & (q > 13.3) & (v.Y > .6) & (v.Y < 2.2), 1); d = v.ell((0, -.6, 0), (10.6, 4.6, 10.6), 2.4) & (v.Y > -2); v.clay(d, TRAPS[:5], bias=.0, blot=.12, gloss=.3)
    for s in (1, -1):
        v.clay(v.ell((s * 4.2, 3.4, -2.6), (3.1, 1.7, 2.7)), TRAPS[1:], bias=.12, gloss=.4); v.put(v.ell((s * 4., 4.6, -2.3), (1.9, 1.3, 1.5)), FLAME[1:], grain=.5, glow=1); v.put(v.on & v.ell((s * 3.6, 5.5, -2.0), (.8, .9, .9)), [0x0c1418]); v.clay(v.cap((s * 1.4, 4.9, -4.0), (s * 7.4, 4.4, -6.6), 1.3, .9), TRAPS[:4], bias=.0); v.clay(v.line([(s * 6.4, 3.0, -7.2), (s * 8.6, 5.4, -9.4), (s * 8.2, 8.4, -10.6)], 1.7, .6), BONES, bias=.10)          # 부릅뜬 눈, 눈썹, 뿔
        v.clay(v.cap((s * 3.1, 4.0, 4.6), (s * 3.3, 6.6, 7.4), 1.15, .45), BONES[1:], bias=.14); v.clay(v.box(s * 15.2 - 1.6, s * 15.2 + 1.6, -2, 2.6, -2.2, 2.2), TRAPS[1:], bias=.1, gloss=.5)          # 어금니, 경첩
    v.clay(v.ell((0, 4.0, .8), (1.9, 1.7, 1.7)), TRAPS[1:], bias=.14, gloss=.4); maw = v.on & (np.abs(v.X) < 5.2 - .10 * (v.Z - 5) ** 2) & (np.abs(v.Z - 5.2 - .06 * v.X ** 2) < 1.9); v.cut(maw & (v.Y > 2.6)); v.put(v.on & maw & (v.Y > 1.4), FLAME[:2], grain=.6, glow=.8)
    for x in (-1.5, .5): v.clay(v.cap((x + .5, 2.6, 4.2), (x + .5, 4.4, 5.0), .8, .35), BONES[1:], bias=.14)
    return v
def trap_jaw():
    """덫의 아가리 하나: 땅에 누우면 이빨이 위를 보고, 세우면 맞은편 아가리와 맞물린다"""
    v = Vox((-17, -2, -3), (17, 8, 17), 7); q = np.hypot(v.X, v.Z); m = (np.abs(q - 13.4) < 1.5) & (np.abs(v.Y - .6) < 1.5) & (v.Z > -.6); v.clay(m, TRAPS[1:], bias=.10, blot=.08, gloss=.6); v.nudge(m & (q > 14.1), 1)
    for i in range(9): a = (i + .5) / 9 * np.pi; x, z = np.cos(a) * 13.2, np.sin(a) * 13.2; v.clay(v.cap((x, 1.6, z), (x * .97, 5.4 + (i % 2) * 1.2, z * .97), 1.5, .35), TRAPS[3:], bias=.14, gloss=.7)
    return v
# ---- 매 (원점: 몸 한가운데, 부리가 +z). 날개는 어깨가 원점이고 왼쪽(+x)으로 편 것을 뒤집어 쓴다. 해동청(흰 송골매): 흰 깃에 먹빛 점과 줄, 눈에서 흘러내린 먹줄
PLUMES = [0xaebbce, 0xcfd9e5, 0xe9eef4, 0xfcfdfe]; SLATE = [0x1d2331, 0x333d52, 0x4f5d78]; TALON = [0xa5661a, 0xe09a2a, 0xffc955]
def hawk():
    v = Vox((-9, -10, -22), (9, 10, 20), 5); b = v.ell((0, 0, 0), (4.6, 4.4, 9.2), 2.2) | v.cap((0, .6, 5), (0, 2.9, 10.), 3.7, 2.9); v.clay(b, PLUMES, bias=.06, blot=.10, grain=.04); row = np.floor((v.Z * .9 + np.abs(v.X) * .7 + 60) / 2.6); v.clay(b & (v.Y > .6) & (v.Z < 6.5) & (np.abs((v.Z * .9 + np.abs(v.X) * .7 + 60) % 2.6 - 1.3) < .62) & ((np.floor((v.X + 60) / 1.5) + row) % 2 == 0), SLATE[1:], bias=.10); v.nudge(b & (v.Y < -.6) & (np.abs((v.Z + .5 * np.abs(v.X) + 60) % 3.2 - 1.6) < .5), -1)
    t = (v.Z < -6) & (v.Z > -20.5) & (np.abs(v.X) < 1.6 + (-v.Z - 6) * .34) & (np.abs(v.Y + .4 - (-v.Z - 6) * .03) < .9); v.clay(t, PLUMES, bias=.06, blot=.06); v.clay(t & (np.abs((v.Z + 60) % 4.2 - 2.1) < .75) & (v.Z > -19), SLATE[1:], bias=.05)          # 줄무늬 꽁지
    # 머리: 납작한 정수리, 눈을 덮은 눈두덩, 크게 굽은 부리
    h = v.ell((0, 3.7, 10.6), (3.2, 2.9, 4.4), 2.3); v.clay(h, PLUMES[1:], bias=.10, blot=.06); [v.clay(v.cap((s * .9, 5.6, 8.4), (s * 1.5, 6.9, 5.0), .9, .3), SLATE, bias=.05) for s in (1, -1)]
    v.clay(v.ell((0, 3.5, 14.4), (1.5, 1.35, 1.3)), TALON, bias=.10); v.clay(v.line([(0, 3.5, 15.1), (0, 3.2, 16.9), (0, 1.5, 17.9), (0, .5, 17.5)], 1.35, .45), HORNY, bias=.16, gloss=.5)
    for s in (1, -1):
        v.clay(v.cap((s * 2.95, 3.5, 12.6), (s * 3.3, 3.2, 7.8), .85, .6) | v.cap((s * 2.9, 3.1, 12.6), (s * 2.9, .6, 11.4), .8, .5), SLATE[:2], bias=0); v.put(v.on & v.ell((s * 2.85, 3.75, 12.9), (.95, .62, 1.05)), [0xff9c1c], glow=.9); v.put(v.on & v.ell((s * 3.2, 3.75, 13.1), (.6, .5, .5)), [0x120c0c]); v.clay(v.cap((s * 1.0, 4.35, 14.5), (s * 3.15, 5.3, 10.2), .72, .62), SLATE[:2], bias=0)
        v.clay(v.ell((s * 2., -3.3, 1.6), (1.7, 2.1, 2.5)), PLUMES, bias=.06, blot=.1); v.clay(v.line([(s * 2.1, -4.6, 3.0), (s * 2.4, -5.5, 5.4)], 1.05, .9), TALON, bias=.06)          # 움켜쥐려고 앞으로 내민 발
        for k in (-1.5, 0., 1.5): v.clay(v.line([(s * 2.4, -5.5, 5.4), (s * 2.4 + k, -5.2, 7.6)], .8, .7), TALON, bias=.06); v.clay(v.line([(s * 2.4 + k, -5.2, 8.0), (s * 2.4 + k * 1.15, -6.0, 9.4), (s * 2.4 + k * 1.15, -7.4, 9.7)], .68, .3), HORNY, bias=.10)
        v.clay(v.line([(s * 2.4, -5.8, 4.8), (s * 2.4, -7.2, 4.0)], .7, .32), HORNY, bias=.10)
    v.clay(v.ell((0, 1.6, -9.6), (1.5, 1.1, 2.2)), BONES[2:], bias=.14); v.clay(v.line([(0, 1.8, -11), (.8, 2.2, -14), (.2, 2.8, -17.4)], .95, .7), RED, bias=.10); return v          # 시치미: 꽁지에 단 이름표와 붉은 술
def hawk_wing():
    v = Vox((-2, -5, -18), (34, 6, 9), 7); x = v.X; lead = np.interp(x, [0, 9, 17, 26, 32], [3.6, 6.2, 5.6, 1.6, -4.]); trail = np.interp(x, [0, 6, 14, 22, 29, 32], [-7.5, -9.6, -9.0, -10.4, -11.4, -9.]); y0 = .016 * x * (18 - x) * .35; m = (x > -1) & (x < 32) & (v.Z < lead) & (v.Z > trail) & (np.abs(v.Y - y0) < np.where(v.Z > lead - 3.4, 1.55, .8)); gap = (x > 19) & (np.abs(((v.Z * .55 + x * .52) + 60) % 3.4 - 1.7) < .42) & (v.Z < lead - 3.6 - .1 * (26 - x)); m &= ~gap
    v.clay(m, PLUMES, bias=.06, blot=.08, grain=.04); k = lead - v.Z; end = v.Z - trail; v.clay(m & ((x > 27.4 + .25 * end) | (end < 1.1 + .05 * x) & (x > 12)), SLATE, bias=.08, blot=.06); v.clay(m & (k > 3.2) & (x < 26) & (np.abs((k + 60) % 3.3 - 1.65) < .5) & (np.floor((x + .5 * k + 60) / 1.7) % 2 == 0), SLATE[1:], bias=.10); v.nudge(m & (np.abs(k - 3.0) < .5), -1); return v

ALL = {'held.' + n + t: ((lambda f=f, k=k, u=u, d=d: piece(f(), k, u, d)), U) for n, (f, u, d) in BOWS.items() for t, k in (('', 'g'), ('_u', 'u'), ('_d', 'd'))}
ALL |= {f.__name__: (f, U) for f in (arrow, arrow_big, arrow_cry, trap, trap_jaw, hawk, hawk_wing)}
FAR = {}; EASE = {n: 1 for n in ALL}; TINT = {}; SHADY = {}; HIGH = tuple(ALL)
