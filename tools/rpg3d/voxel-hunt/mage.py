"""마법사(지팡이). 기사(people.hero)와 같은 뼈마디에 마르고 곧은 몸이고, 부위마다 관절이 원점이다.
지금 게임의 마법사에서 가져온 것: 낮게 묶은 은빛 긴 머리, 이마의 외뿔, 뾰족 귀, 금빛 단을 댄 검보랏빛 도포, 짚신. 거기에 벗어 젖힌 두건, 허리의 부적과 호리병을 더했다. 도포 자락과 앞자락은 흔들리는 천이라 hunt/sage.js 가 단다
python build.py --mage → rpg3d/voxel/hunt/mage.bin (마법사로 놀 때와 직업을 고를 때만 읽는다). 몸은 mage.*, 지팡이는 held.staff1 …(쥔 자리가 원점, 머리가 +y), 나머지는 스킬에 나오는 것"""
import numpy as np
from vox import Vox, hsh, nd
from people import both, mirror, folds, out, WRAP, SOLE, U
ROBE = [0x120f22, 0x1b1732, 0x262046, 0x332b5c, 0x433a74]; LINING = [0x3a1830, 0x54223f, 0x733050, 0x934566]; GILT = [0x7a4a14, 0xa86e1e, 0xd59a2c, 0xf3c24a, 0xffe28a]; IVORY = [0x8d8296, 0xb4abbb, 0xd6d0da, 0xf0ecf0, 0xfdfbfd]
SILVER = [0x4c5878, 0x6f7da2, 0x98a6c8, 0xc2cde4, 0xe6edf9, 0xfcfdff]; HORN = [0x6b5644, 0x95795b, 0xbd9f78, 0xdcc49a, 0xf4e6c6]; PALE = [0xa8674e, 0xd6926e, 0xefb48c, 0xfacba5, 0xffdfc2]; PLUM = [0x25102c, 0x3a1a44, 0x54285f, 0x6f3a7c]
PAPER = [0xa87420, 0xd6a032, 0xf0c450, 0xfbdc7c]; INK = [0x8e1a16, 0xc22a20]; GOURD = [0x5a2c14, 0x83441c, 0xad6226, 0xcf8436, 0xe8a850]; RED = [0x4e0f18, 0x7a1a22, 0xa62a2c, 0xcb4238, 0xe5644c]; HIDE = [0x2c1c1a, 0x432a22, 0x5c3a2a, 0x774d36, 0x93664a]; STRAW = [0x4f3520, 0x6f4d2b, 0x906a3a, 0xb18a50]; LINEN = [0x77708a, 0x9a93ab, 0xbcb6c8, 0xdcd8e2]
WOODY = [0x2c1a14, 0x472c1e, 0x684530, 0x8b6042, 0xad7d56, 0xcc9d72]; IRONS = [0x343747, 0x4a4e62, 0x686e84, 0x8d94a8, 0xb9c0cf, 0xe4e9f2]; BONES = [0x6f5d47, 0x988263, 0xbfa984, 0xdccaa6, 0xf3e9d2]; SOUL = [0x12909c, 0x22c0c2, 0x54e4dc, 0xb4fff2]; BARK = [0x24160f, 0x3a2418, 0x553723, 0x734d30, 0x936640, 0xb38455]; HEMP = [0x4a3a22, 0x6e5833, 0x95794a, 0xbb9c66, 0xdcc492]; RUSTY = [0x2a1613, 0x46231a, 0x6a3522, 0x8f4b2a, 0xb36a3a]; AMBER = [0xffab22, 0xffd872]; LEAF = [0x2f9a4a, 0x6fe06a, 0xd8ffc0]; GEM = [0x1a4fd0, 0x3f8cff, 0x8fc8ff, 0xe8f6ff]; WISTERIA = [0x2c1552, 0x432078, 0x5e32a0, 0x7d4cc4]

def strip(v, o, w, h, tilt=0., sway=0., seed=0):
    """부적 한 장: 위 끝 가운데가 o, 너비 w, 길이 h. 앞(+z)과 뒤에 붉은 먹"""
    x, y, z = v.X - o[0], o[1] - v.Y, v.Z - o[2]; a = x - y * sway; k = (np.abs(a) < w / 2) & (y > 0) & (y < h) & (np.abs(z - y * tilt) < .72); v.clay(k, PAPER, bias=.10, deep=.6, blot=.10); u = np.abs(a); c = np.floor(y)
    v.tint(k & (u < .6) & (c > 1) & (c < h - 1) & (c % 3 != 0), INK, grain=.4); v.tint(k & (u < w / 2 - .6) & ((c == 2) | (c == h - 3)) & (c > 0), INK, grain=.4); return k

def hood(v, d=0.):
    """벗어 젖힌 두건과 어깨를 덮는 깃(원점: 땅에서 46.5칸)"""
    return v.lathe([(-6.2, 10.9 - d, 8.9 - d, -1.3), (-4.2, 10.7 - d, 8.6 - d, -1.3), (-2., 10.1 - d, 8.1 - d, -1.2), (-.2, 9.0 - d, 7.4 - d, -1.1), (.9, 7.5 - d, 6.5 - d, -1.), (1.6, 6.3 - d, 5.9 - d, -.8), (2. - d * .5, 5.6 - d, 5.4 - d, -.7)], p=2.15)

def mage():
    P = {}
    # 골반 (원점: 땅에서 25칸). 넓은 띠, 금빛 고리, 왼쪽에 늘어뜨린 부적, 오른쪽 뒤의 호리병. 그 아래의 도포 자락은 천이다
    v = Vox((-16, -12, -15), (17, 15, 14), 5); m = v.lathe([(-7, 6.2, 5.4), (-2, 7.6, 6.2), (3.4, 8.3, 6.7), (7, 7.2, 5.9), (9.8, 6.2, 5.2)], p=2.3); v.clay(m, ROBE, bias=-.02, blot=.08); folds(v, m, .6, 5.4, sharp=.86)
    b = v.lathe([(5.6, 7.9, 6.5), (8, 7.2, 6.0), (12.6, 6.5, 5.5)], p=2.35); v.clay(b, LINING, bias=.06, blot=.10); v.nudge(b & (np.abs((v.Y + .10 * v.X + 40) % 2.2 - 1.1) < .36), -1); rim = out(b) & ((v.Y < 6.7) | (v.Y > 11.6)) & (v.Y > 5.6) & (v.Y < 12.7); v.clay(rim, GILT, bias=-.06, blot=.06, gloss=.4)
    ring = (np.abs(np.hypot(v.X + .4, v.Y - 9.2) - 2.6) < .85) & (np.abs(v.Z - 6.6) < 1.0); v.clay(ring, GILT, bias=.02, gloss=.6); v.clay(v.ell((-.4, 9.2, 6.3), (1.6, 1.6, 1.)), GEM, bias=-.02, gloss=.7)          # 띠를 여민 금고리
    v.clay(v.line([(6.6, 11.2, 4.4), (7.8, 9.2, 4.6), (8.4, 6.8, 4.4)], .8), GILT, bias=-.04); strip(v, (8.9, 7.2, 5.0), 3.4, 11, tilt=.10, sway=.06); strip(v, (9.8, 7.2, 1.2), 3.4, 10, tilt=-.04, sway=.14); strip(v, (9.3, 6.8, 3.1), 3.2, 8, tilt=.02, sway=.20)
    g = v.ell((-9.6, 1.4, -4.6), (4.2, 4.3, 4.2), 2.1); g2 = v.ell((-9.2, 6.9, -4.6), (2.7, 2.7, 2.7)); v.clay(g | g2, GOURD, bias=.06, deep=1.1, blot=.12, gloss=.55); v.clay(v.cap((-9.1, 9.2, -4.6), (-9., 11., -4.6), 1.0), HIDE, bias=.1); v.clay((np.hypot(v.X + 9.4, v.Z + 4.6) < 2.5) & (np.abs(v.Y - 4.7) < .9), RED, bias=.12); v.clay(v.line([(-7.4, 4.8, -2.4), (-7.2, 8.2, -2.4), (-6.4, 10.6, -2.0)], .7), RED, bias=.08); v.clay(v.line([(-11.9, 4.6, -3.8), (-13.0, 2.6, -3.2), (-13.4, -1.4, -2.8)], .9, .8) | v.ell((-13.4, -2.8, -2.8), (1.2, 2.2, 1.2)), RED, bias=.10)          # 호리병과 붉은 술
    P['hips'] = v
    # 가슴 (원점: 허리띠 위, 땅에서 34.5칸). 흰 속깃 위에 금빛 단을 댄 도포를 여몄다
    v = Vox((-13, -4, -10), (13, 19, 11), 7); m = v.lathe([(-3, 5.8, 4.8), (2, 5.6, 4.6), (7.2, 6.7, 5.3, .3), (10.6, 7.1, 5.1, .1), (13., 5.9, 4.4), (14.8, 3.5, 3.4)], p=2.45); v.clay(m, ROBE, bias=.06, blot=.08); folds(v, m, .55, 6.4, sharp=.90); v.clay(v.rod(11, 18, 2.5, 2.3, c=(0, .2)), PALE, bias=-.2)
    A = lambda x0, y0, x1, y1, w: np.abs(((v.X - x0) * (y1 - y0) - (v.Y - y0) * (x1 - x0)) / np.hypot(x1 - x0, y1 - y0)) < w; skin = out(m) & (v.Z > .5); wide = np.abs(v.X + .2) < (v.Y - 8.0) * .78
    v.clay(m & (v.Z > 1) & wide, IVORY, bias=.10, blot=.05); v.clay(m & (v.Z > 1) & (np.abs(v.X + .1) < (v.Y - 11.2) * .62), PALE, bias=-.08)          # 속깃과 드러난 목
    v.clay(skin & A(4.9, 14.6, -2.6, 5.0, 1.55) & (v.Y > 3.4), GILT[:4], bias=.02, blot=.06); v.clay(skin & A(-4.9, 14.4, .0, 7.9, 1.55) & (v.Y > 7.6), GILT[:4], bias=.02, blot=.06); v.clay(out(m) & (v.Z > .5) & (A(4.0, 14.6, -3.4, 5.0, .5) & (v.Y > 4.2) | A(-4.0, 14.4, .9, 7.9, .5) & (v.Y > 8.2)), ROBE[3:], bias=.1)          # 단 가운데의 짙은 줄
    for s in (1, -1): v.clay(skin & (np.abs(v.X - s * 4.6) + np.abs(v.Y - 7.0) < 1.9) & (v.Z > 2), GILT[1:], bias=.10, gloss=.3)          # 금실로 놓은 네모 별
    P['chest'] = v
    # 어깨의 깃과 목 뒤로 젖힌 두건 (원점: 땅에서 46.5칸)
    w = Vox((-15, -10, -17), (15, 8, 12), 9); th = np.degrees(np.arctan2(w.X, w.Z)); back = np.maximum(0, np.cos(np.arctan2(w.X, -(w.Z + 1.5)))); high = np.interp(w.Y, [-6, -3.4, -1.6, .2, 2], [92, 70, 52, 34, 22]); low = -2.4 - 2.2 * back ** 2; a = hood(w) & ~hood(w, 1.8) & (w.Y > low) & (np.abs(th) > high)
    w.clay(a, PLUM, bias=.02, deep=.6, blot=.10); w.nudge(a & (np.abs((np.abs(w.X) * .6 + w.Y + 40) % 4.2 - 2.1) < .5) & (w.Y < .6), -1); w.clay(a & (w.Y < low + 1.3), GILT[:4], bias=-.02, blot=.08)
    r = np.hypot(w.X / 1.08, w.Z + 1.0); roll = (((r - 6.4) / 2.3) ** 2 + ((w.Y - 1.3 + .10 * (w.Z + 1)) / 2.1) ** 2 < 1) & (np.abs(th) > 40); sack = (w.ell((0, -1.2, -7.6), (6.8, 4.2, 3.4), 2.2) | w.line([(0, -3.4, -8.8), (0, -6.2, -9.6), (.6, -8.6, -9.2)], 2.3, .7)) & (w.Z < -4); w.clay(roll | sack, PLUM, bias=.04, deep=.9, blot=.10); w.nudge((roll | sack) & (np.abs(((th / 9.) + w.Y * .5 + 60) % 2.4 - 1.2) < .34), -1); w.clay((roll | sack) & (np.abs(r - 4.9) < .9) & (w.Y > 1.4), GILT[:4], bias=.0)          # 말려 내려앉은 두건과 그 금빛 테
    w.clay(w.line([(-5.4, .6, 3.8), (-2.6, -.6, 6.0), (0, -1.1, 6.7), (2.6, -.6, 6.0), (5.4, .6, 3.8)], .75), GILT, bias=.0); w.clay(w.ell((0, -1.6, 7.0), (1.6, 1.9, 1.1), 2.3), GEM, bias=.06, gloss=.8); P['mantle'] = w
    near = nd.binary_dilation((hood(w) & ~hood(w, 3.2) & (np.abs(th) > high) & (w.Y > -5)) | roll, iterations=1); hide = np.zeros(v.n, bool); o = (w.lo + [0, 12, 0]) - v.lo; I = [np.arange(k) + s for k, s in zip(w.n, o)]; ok = [(i >= 0) & (i < k) for i, k in zip(I, v.n)]; hide[np.ix_(*[i[g] for i, g in zip(I, ok)])] = near[np.ix_(*ok)]; v.cut(hide & (np.hypot(v.X, v.Z) > 4.2))          # 깃에 덮인 자리는 비운다
    P['head'] = head()
    # 팔 (원점: 어깨 / 팔꿈치 -9 / 손목 -17.2). 넓은 소매는 팔뚝에서 벌어져 아래로 처진다
    v = Vox((-6, -13, -7), (7, 6, 7), 4); m = v.cap((0, -.2, 0), (0, -9.2, 0), 3.15, 2.95) | v.ell((.1, -.3, 0), (3.1, 3.2, 3.3)); v.clay(m, ROBE, bias=.04, blot=.08); v.nudge(m & (np.abs((v.Y + v.X * .4 + 40) % 3.9 - 1.95) < .5), -1); both(P, 'arm', v)
    for n, s in (('armL', 1), ('armR', -1)): q = P[n]; q.cut((q.Y > -2.2) & ~q.ell((-.1 * s, -2.2, -.1), (3.0, 3.0, 3.0)))
    v = Vox((-8, -13, -12), (8, 4, 9), 6); wide = [(-10.2, 4.1, 5.6, -1.9), (-7.4, 3.9, 5.1, -1.5), (-3.4, 3.4, 3.9, -.7), (.2, 3.0, 3.1), (1.6, 2.5, 2.6)]; bell = v.lathe(wide, p=2.2); hollow = v.lathe([(-10.4, 3.2, 4.7, -1.9), (-7.4, 2.9, 4.0, -1.5), (-4.6, 2.2, 2.6, -.8)], p=2.2); m = bell & ~hollow; v.clay(bell & hollow & (v.Y > -6.2), LINING, bias=-.16, deep=.5); v.clay(m, ROBE, bias=.05, blot=.08); folds(v, m, .5, 4.6, sharp=.88)
    hem = m & (v.Y < -7.8); v.clay(hem, GILT[:4], bias=.02, blot=.06); v.clay(hem & (np.abs(v.Y + 8.6) < .55), ROBE[2:], bias=.0); v.clay(v.cap((0, -1, .1), (0, -8.0, .1), 2.2, 2.0), IVORY, bias=.02, blot=.05); v.nudge((v.Y < -6) & (np.abs((v.Y + v.X * .3 + 40) % 2.2 - 1.1) < .4) & (np.hypot(v.X, v.Z) < 2.4), -1); both(P, 'fore', v)
    v = Vox((-5, -8, -5), (5, 3, 6), 8); v.clay(v.ell((0, -2.4, .2), (2.2, 3.0, 2.6), 2.6), PALE, bias=.10, deep=.9, blot=.04); v.clay(v.ell((-1.5, -1.8, 2.1), (1.0, 1.7, 1.25)), PALE, bias=.16); v.nudge((v.Y < -3) & (np.abs((v.Z + 20.2) % 1.9 - .95) < .4), -1); both(P, 'hand', v); q = P['handL']; q.put(q.on & (np.abs(q.Y + 2.9) < .7) & (q.Z > .6), GILT[3:])          # 금가락지
    # 다리 (원점: 골반 옆 / 무릎 -11.6 / 발목 -9.6). 먹빛 바지, 흰 행전에 검은 대님, 짚신
    v = Vox((-9, -17, -9), (9, 6, 9), 12); m = v.lathe([(-14.4, 3.6, 4.0, .1), (-9, 4.1, 4.5, .2), (-3, 4.5, 5.0, .1), (4.4, 4.0, 4.8)], c=(.2, 0), p=2.25); v.clay(m, LINEN, bias=-.08, blot=.06, grain=.02); folds(v, m, .5, 6, sharp=.9); both(P, 'thigh', v)
    v = Vox((-9, -15, -9), (9, 8, 11), 14); m = v.ell((.2, 1.8, .2), (4.3, 3.9, 4.8), 2.3) & (v.Y > -1.6); L = v.lathe([(-10.2, 2.3, 2.6), (-7, 2.6, 2.9), (-2.4, 3.1, 3.4), (1.4, 3.3, 3.7)]); v.clay(m, LINEN, bias=-.06); v.nudge(m & (np.abs((v.Y + v.X * .4 + 40) % 3.0 - 1.5) < .4), -1); v.clay(L & ~m, IVORY, bias=.06, blot=.05); q = v.Y - v.X * .22; v.nudge(L & ~m & (np.abs((q + 40) % 2.9 - 1.45) < .42), -1); v.clay(out(L) & ~m & (np.abs(v.Y + 1.9) < .8) | out(L) & (np.abs(v.Y + 8.8) < .7), PLUM, bias=.04); both(P, 'shin', v)
    v = Vox((-8, -7, -8), (8, 5, 12), 15); ft = (v.ell((.1, -2., 1.2), (3.2, 2.8, 5.3), 2.5) | v.rod(-1.8, .9, 2.9, 2.6, c=(.1, -.3), p=2.5)) & (v.Y > -3.8); v.clay(ft, IVORY, bias=.02, blot=.06); sole = (v.ell((.1, -3.2, 1.2), (3.5, .9, 5.7), 2.7)) & (v.Y > -3.8); v.clay(sole, STRAW, bias=.06, blot=.2, grain=.1); v.put(sole & (v.Y < -3.2), SOLE)
    for z0, z1 in ((5.6, 3.2), (2.4, .2), (-1.2, -2.6)): v.clay(out(ft) & (np.abs(v.Z - z0 + (v.Y + 3) / 3.6 * (z0 - z1)) < .5) & (v.Y < .2), STRAW[1:], bias=.02, blot=.15)          # 짚으로 엮은 끈
    both(P, 'foot', v)
    return P

def head():
    """은빛 머리를 이마에서 갈라 두 가닥은 앞으로 길게 내리고, 나머지는 목덜미에서 묶었다(묶은 아래는 tail_* 이 매달려 흔들린다). 이마 한가운데의 외뿔"""
    v = Vox((-15, -12, -15), (15, 31, 14), 3); f = v.ell((0, 6.4, .2), (5.2, 7.0, 6.8), 3.0) & (np.abs(v.X) < 2.2 + np.maximum(0, v.Y) * 1.0); v.clay(f, PALE, bias=.24, deep=.38, blot=.03, grain=0, lift=True)
    for s in (1, -1): v.clay(v.line([(s * 5.0, 4.9, .8), (s * 7.6, 5.9, .2), (s * 11.6, 9.2, -1.2)], 1.75, .45) & (np.abs(v.Z + .1 - .18 * (7.6 - np.abs(v.X))) < 1.4), PALE, bias=.14); v.nudge(v.line([(s * 6.6, 5.3, 1.7), (s * 9.2, 7.2, 1.0)], .8, .5), -2); v.clay(v.ell((s * 7.3, 3.5, 1.1), (.85, 1.3, .85)), GILT, bias=.1, gloss=.6)          # 길고 뾰족한 귀와 금귀걸이
    H = v.ell((0, 10.9, -1.2), (7.9, 7.2, 7.8), 2.25) | v.ell((0, 7.2, -4.4), (6.4, 5.4, 4.7), 2.1) & (v.Y > 1.4); H &= ~((v.Z > .2) & (v.Y < 9.4) & (np.abs(v.X) < 7.2)); hair = H.copy()
    for x0, x1, y1, z1 in ((-3.4, -5.2, 9.0, 6.6), (-5.0, -6.6, 7.2, 5.4), (3.4, 5.2, 9.2, 6.6), (5.0, 6.6, 7.2, 5.4), (-1.9, -3.2, 10.9, 7.2), (1.9, 3.2, 10.9, 7.2)): hair |= v.line([(x0 * .45, 17.0, 3.2), (x0 * .95, 14.0, 6.0), (x1, y1, z1)], 2.0, .8)          # 이마에서 갈라 넘긴 앞머리
    for s in (1, -1):
        hair |= v.line([(s * 6.6, 11.6, 3.0), (s * 7.4, 7.0, 3.4), (s * 7.0, 2.4, 4.2), (s * 6.0, -2.6, 5.2), (s * 5.2, -7.0, 5.6), (s * 4.9, -10.2, 5.2)], 1.85, .7)          # 앞으로 내린 긴 가닥
        hair |= v.line([(s * 7.0, 10.4, -2.4), (s * 6.6, 6.6, -5.0), (s * 3.6, 4.6, -8.0), (s * .8, 4.4, -9.4)], 2.3, 1.7) | v.cap((s * 7.5, 12.6, -2.6), (s * 9.0, 9.4, -4.2), 1.3, .4) | v.line([(s * 4.6, 3.6, -6.4), (s * 4.9, 1.2, -6.8), (s * 4.0, -.8, -6.2)], 1.1, .4)          # 뒤통수로 모은 머리와 목덜미의 잔머리
    hair |= v.cap((0, 6.4, -7.6), (0, 4.4, -10.6), 3.4, 2.7); face = (v.Z > .4) & (np.abs(v.X) < 5.2) & (v.Y < 7.6); hair &= ~(face & ~((np.abs(v.X) > 4.6) & (v.Z < 6)) & (v.Y > -1))
    for s in (1, -1): hair &= ~((v.line([(s * 6.2, 5.6, .8), (s * 8.6, 7.0, .2), (s * 13, 10.4, -1.4)], 2.3, 1.6)) & (v.Z > -2.2) & (v.Z < 2.6) & (s * v.X > 7.3))          # 귀가 나올 자리
    v.clay(hair, SILVER, bias=.05, deep=1.0, blot=.03, grain=.02); part = np.abs(v.X) < .7; v.nudge(hair & part & (v.Y > 12) & (v.Z > -7), -1); rear = v.Z < -2.4 + .25 * (v.Y - 9); comb = np.where(rear, np.arctan2(v.X, v.Y - 4.2) * 4.6, np.arctan2(v.X, v.Z + 1.5) * 5.2 + v.Y * .07 * np.sign(v.X)); v.nudge(hair & (np.abs(comb % 1 - .5) < .17) & (v.Y > -2), -1); v.nudge(hair & (np.abs((comb + .5) % 1 - .5) < .16) & (v.Y > 5), 1)          # 묶은 자리로 빗어 넘긴 결
    low = hair & (v.Y < -2) & (v.Z > 2); v.nudge(low & (np.abs((v.Y + np.abs(v.X) * .8 + 40) % 3.6 - 1.8) < .45), -1); axis = (v.Z + 9.9) * .78 - (v.Y - 4.6) * .62; tie = v.cap((0, 5.4, -8.8), (0, 3.8, -11.0), 3.5, 3.2) & (np.abs(axis) < 1.5); v.clay(tie, PLUM, bias=.14); v.clay(tie & (np.abs(axis) < .6), GILT, bias=.14, gloss=.4)          # 묶은 끈
    for s in (1, -1): r = v.ell((s * 6.2, -1.6, 4.9), (2.1, 1.3, 2.1)) & ~v.ell((s * 6.2, -1.6, 4.9), (.9, 1.4, .9)); v.clay(r, GILT, bias=.08, gloss=.6)          # 긴 가닥에 끼운 금고리
    v.g[(v.kind > 0) & (v.Y > 9.5) & (v.g == 0) & hair] = 2 / 15
    horn = v.line([(0, 12.4, 5.6), (0, 16.4, 8.0), (0, 20.8, 8.8), (0, 25.2, 7.4), (0, 28.8, 4.4)], 2.45, .45); v.clay(horn, HORN, bias=.10, deep=1.0, blot=.06); run = v.Y * .92 + v.Z * .4; v.nudge(horn & (np.abs((run + 40) % 2.5 - 1.25) < .36) & (v.Y < 25), -1); v.clay(horn & (v.Y < 14.2), HORN[:4], bias=.0); v.clay(out(horn) & (np.abs(run - 20.1) < .75) & (v.Z > 4) & (v.Y > 13), GILT, bias=.1, gloss=.6)          # 마디진 외뿔과 금테
    LASH, DARK, IRIS = 0x2a2438, 0x1a1330, {4: 0x9a6cf0, 5: 0x4a2c9a}
    for x, y, c in [(x, y, IRIS[y]) for x in (-4, -3, 2, 3) for y in (4, 5)] + [(-3, 5, DARK), (2, 5, DARK)] + [(x, y, 0xfbf6ff) for x in (-5, 4) for y in (4,)] + [(-5, 5, 0xe0d4ea), (4, 5, 0xe0d4ea)] + [(x, 6, LASH) for x in (-5, -4, -3, -2, 1, 2, 3, 4)] + [(-6, 7, LASH), (5, 7, LASH), (-5, 7, LASH), (4, 7, LASH)] + [(-4, 8, 0x8692b4), (-3, 8, 0x8692b4), (3, 8, 0x8692b4), (2, 8, 0x8692b4), (-5, 9, 0x8692b4), (4, 9, 0x8692b4)] + [(0, 3, 0xe09a72), (-1, 1, 0xa85a4c), (0, 1, 0xa85a4c)]: v.front(x + .5, y + .5, c, glow=1 / 15)          # 가늘게 뜬 보랏빛 눈, 치켜 올라간 눈꼬리, 은빛 눈썹, 다문 입
    v.finish(light=(-.42, .82, .30)); return v

def lock(r0, r1, long, n, seed):
    """묶은 머리의 한 토막(원점: 위 끝, 아래 -y). r0 에서 r1 로 가늘어진다"""
    v = Vox((-7, -int(long) - 4, -7), (7, 4, 7), seed); t = np.clip(-v.Y / long, 0, 1); r = r0 + (r1 - r0) * t; m = (v.Y < 1.4) & (v.Y > -long - 1.6) & ((np.abs(v.X) / (r * 1.12)) ** 2.2 + (np.abs(v.Z) / (r * .88)) ** 2.2 < np.where(v.Y > 0, 1 - (v.Y / 1.5) ** 2, np.where(v.Y < -long, 1 - ((-v.Y - long) / 1.7) ** 2, 1))); v.clay(m, SILVER, bias=.05, deep=1.0, blot=.08); a = np.arctan2(v.X, v.Z); c = a * 2.2 + v.Y * .10; v.nudge(m & (np.abs(c % 1 - .5) < .14), -1); v.nudge(m & (np.abs((c + .5) % 1 - .5) < .12), 1); return v
def tail_end():
    """끝자락: 세 가닥으로 흩어진다"""
    v = Vox((-7, -14, -7), (7, 4, 7), 9); m = v.line([(0, 1, 0), (-.8, -4, .2), (-1.9, -8.4, .4), (-1.6, -12.0, .2)], 1.9, .35) | v.line([(0, 1, 0), (.8, -4, -.2), (1.5, -8.0, -.5), (2.2, -10.4, -.4)], 1.9, .35) | v.line([(0, 1, 0), (0, -5, .6), (-.2, -9.6, 1.0)], 1.8, .35); v.clay(m, SILVER, bias=.05, deep=1.0, blot=.08); v.nudge(m & (np.abs(v.X + .05 * v.Y) < .4), -1); return v

# ---- 지팡이 (원점: 쥔 자리, 머리가 +y, 앞이 +z. 발끝은 -30)
def wrap(v, m, cols, step=2.4, bias=.06, **k): v.clay(m, cols, bias=bias, **k); v.nudge(m & (np.abs((v.Y + v.Z * .5 + v.X * .3 + 60) % step - step / 2) < .5), -1)
def shaft(v, pts, r0, r1, cols, **k): m = v.line(pts, r0, r1); v.clay(m, cols, **{**dict(bias=.06, blot=.14, grain=.06), **k}); return m
def band(v, y, tall, r, cols=GILT, **k): v.clay((np.hypot(v.X, v.Z) < r) & (np.abs(v.Y - y) < tall / 2), cols, **{**dict(bias=.04, gloss=.5), **k})
def star(v, c, R, ri, thick, cols, n=5, **k):
    """모서리가 선 별: 가운데가 도톰하고 끝으로 갈수록 얇다"""
    x, y = v.X - c[0], v.Y - c[1]; r = np.hypot(x, y); al = np.pi / n; th = np.abs((np.arctan2(x, y) + al) % (2 * al) - al); lim = R * ri * np.sin(al) / (np.cos(th) * ri * np.sin(al) - np.sin(th) * (ri * np.cos(al) - R)); m = (r < lim) & (np.abs(v.Z - c[2]) < thick * np.clip(1 - r / lim, 0, 1) + .75); v.clay(m, cols, **k); v.nudge(m & (th < .16) & (r > 1.5), 1); v.nudge(m & (np.abs(th - al) < .14), -1); return m
def staff1():
    """나무 지팡이: 옹이 진 산벚나무. 두 갈래로 뻗은 가지가 놋쇠 별을 물고 있다"""
    v = Vox((-11, -33, -7), (11, 42, 7), 4); m = shaft(v, [(0, -30, 0), (.8, -21, .3), (-.6, -10, -.3), (.5, 3, .2), (-.3, 13, 0), (0, 21, 0)], 1.3, 1.8, WOODY); v.nudge(m & (np.abs((v.Y * .9 + np.sin(v.X * 2 + v.Z) + 60) % 5.2 - 2.6) < .4), -1)
    for y, a in ((-17, .4), (-3.5, 2.6), (8, 4.4)): v.clay(v.ell((np.sin(a) * 1.5, y, np.cos(a) * 1.5), (1.2, 1.5, 1.2)), WOODY[1:], bias=-.06)          # 옹이
    for s in (1, -1): shaft(v, [(0, 18, -.6), (s * 2.8, 20.6, -1.4), (s * 5.6, 22.6, -1.6), (s * 7.6, 26.0, -1.2)], 1.8, .6, WOODY, bias=.10)
    star(v, (0, 30.6, 0), 10.4, 4.1, 2.7, GILT[1:], bias=.10, gloss=.6); wrap(v, (np.hypot(v.X, v.Z) < 2.5) & (v.Y > 13.5) & (v.Y < 20.5), WISTERIA); wrap(v, (np.hypot(v.X - .1, v.Z) < 2.05) & (np.abs(v.Y) < 5), HIDE, 2.2); band(v, -29.4, 3.4, 1.9, IRONS[1:])
    v.clay(v.line([(1.8, 15.5, 1.2), (3.2, 12.5, 1.6), (3.0, 8.6, 1.4)], .8, .6), WISTERIA[1:], bias=.1); return v
def staff2():
    """무쇠 지팡이: 고승의 석장처럼 은고리에 금고리 넷을 걸고, 가운데에 푸른 구슬을 물렸다"""
    v = Vox((-14, -33, -7), (14, 46, 7), 6); m = shaft(v, [(0, -30, 0), (0, 20, 0)], 1.3, 1.5, IRONS, bias=.06, blot=.08, gloss=.7); v.nudge(m & (np.abs(v.X + .4) < .5) & (v.Z > 0), 1); wrap(v, (np.hypot(v.X, v.Z) < 2.05) & (np.abs(v.Y) < 5.4), [0x1c2350, 0x2c3878, 0x4152a0, 0x5c70c0], 2.2); wrap(v, (np.hypot(v.X, v.Z) < 2.3) & (v.Y > 12) & (v.Y < 17), [0x1c2350, 0x2c3878, 0x4152a0, 0x5c70c0], 2.2)
    for y, tall, r in ((-29.6, 3, 2.1), (-13, 1.4, 1.95), (-6.4, 1.5, 2.3), (6.4, 1.5, 2.3), (11.4, 1.4, 2.5), (18., 2.2, 2.8)): band(v, y, tall, r)
    c = 29.; r = np.hypot(v.X, v.Y - c); ring = ((r - 8.2) / 1.45) ** 2 + (v.Z / 1.7) ** 2 < 1; v.clay(ring, IRONS[1:], bias=.14, blot=.05, gloss=.8); v.nudge(ring & (r > 8.9), 1); v.clay(v.line([(0, 36.6, 0), (0, 40.4, 0), (0, 44.6, 0)], 1.9, .4) | v.ell((0, 38, 0), (2.5, 1.6, 2.1)), GILT[1:], bias=.10, gloss=.6)
    for s in (1, -1):
        v.clay(v.line([(0, 19, 0), (s * 3.2, 20.6, 0), (s * 5.2, 22.8, 0)], 1.5, 1.0), GILT, bias=.06, gloss=.5)
        for y, k in ((32.4, 8.0), (26.0, 7.8)): q = np.hypot(v.X - s * (k + 2.4), v.Y - y + 1.4); v.clay((np.abs(q - 2.5) < .78) & (np.abs(v.Z) < .95), GILT[1:], bias=.10, gloss=.6)          # 걸린 금고리
        v.clay(v.cap((s * 7.2, c, 0), (s * 3.2, c, 0), .75), IRONS[2:], bias=.1)
    g = np.abs(v.X) + np.abs(v.Y - c) * .78 + np.abs(v.Z) * 1.25 < 4.3; v.put(g, GEM[:3], grain=.3, up=.5, glow=.85); v.put(g & (np.abs(v.X + v.Y * .6 - c * .6 - .6) < .8), GEM[3:], glow=1); return v
def staff3():
    """저승 지팡이: 등뼈로 엮은 자루, 해골을 감싼 초승달 뿔, 그 사이에서 타는 청록 넋"""
    v = Vox((-12, -33, -9), (12, 46, 9), 9); knob = 1.35 + .55 * np.cos(v.Y * 1.85); m = (np.hypot(v.X, v.Z) < knob + .35) & (v.Y > -31) & (v.Y < 19); v.clay(m, BONES, bias=.08, blot=.14, grain=.06); v.nudge(m & (np.cos(v.Y * 1.85) < -.5), -1); v.put(m & v.shell(m) & (np.cos(v.Y * 1.85) < -.78), SOUL[:2], grain=.5, glow=.7); wrap(v, (np.hypot(v.X, v.Z) < 2.2) & (np.abs(v.Y) < 5), WISTERIA)
    for s in (1, -1): v.clay(v.line([(s * 2.4, 20.5, -.4), (s * 7.2, 23.2, -.6), (s * 9.4, 29.2, -.4), (s * 8.0, 35.6, 0), (s * 4.0, 40.0, .4)], 2.1, .45), BONES, bias=.10, blot=.08); v.nudge((np.abs(v.X * s) > 4.6) & (np.abs((v.Y + np.abs(v.X) * .5 + 40) % 3.4 - 1.7) < .36) & (v.Y > 20), -1)
    z = .6; v.clay(v.ell((0, 23.4, z), (4.4, 4.3, 4.5), 2.3), BONES, bias=.16, blot=.05); v.clay(v.box(-2.6, 2.6, 17.8, 20.6, z - 1, z + 3.9), BONES[:4], bias=.10)
    for s in (1, -1): hole = v.box(s * 2.1 - 1.3, s * 2.1 + 1.3, 22.2, 24.8, z + 1.5, z + 6); v.cut(hole & (v.Z > z + 2.9)); v.put(v.on & hole, [0x120d16]); v.put(v.on & hole & (np.abs(v.X - s * 1.9) < .9) & (v.Y < 24.2), SOUL[2:], glow=1)
    v.cut(v.box(-.7, .7, 20.6, 22., z + 3.6, z + 6)); v.nudge(v.box(-2.8, 2.8, 17, 20.4, z + 2, z + 5) & (np.abs((v.X + 40) % 1.9 - .95) < .4), -2); fl = v.ell((0, 31.4, 0), (3.7, 3.7, 3.4)) | v.line([(0, 33, 0), (1.3, 36.6, 0), (-.5, 40, 0), (.4, 43, 0)], 2.9, .5); v.put(fl, SOUL[:3], grain=.5, up=.0, glow=1); v.put(v.ell((0, 30.9, 0), (2.4, 2.6, 3.6)) & fl, SOUL[3:], glow=1)
    v.clay((np.abs(v.X - 3.0 - .9 * np.sin(v.Y * .45)) < 1.5) & (np.abs(v.Z + 1.4) < .8) & (v.Y < 18.6) & (v.Y > 6.5 + .8 * v.X), WISTERIA[1:], bias=.06); band(v, 17.6, 1.8, 2.7, WISTERIA[1:], gloss=0); return v
def stafftotem():
    """먼지 대왕의 장승 지팡이: 부러진 장승의 머리를 나무에 동여맸다. 부릅뜬 눈과 입에서 흙의 불이 샌다"""
    v = Vox((-10, -33, -9), (10, 46, 11), 5); q = np.hypot(v.X, v.Z); a = np.arctan2(v.X, v.Z); shaft(v, [(0, -30, 0), (-.7, -18, .3), (.6, -6, 0), (-.2, 8, 0), (0, 14, 0)], 1.4, 2.1, BARK); R = np.interp(v.Y, [11, 15, 19, 24, 38], [2.6, 4.2, 5.2, 5.8, 5.6]); m = (q < R) & (v.Y > 11) & (v.Y < 38); v.clay(m, BARK, bias=.08, blot=.14, grain=.08); v.nudge(m & (np.abs((a * 3.2 + .35 * np.sin(v.Y * .3) + 40) % 1.25 - .6) < .16), -1)
    hat = (q < 7.9 + .4 * np.sin(a * 5)) & (v.Y > 36.8) & (v.Y < 38.5 + .06 * v.X) | (q ** 2 / 34 + np.maximum(v.Y - 38.5, 0) ** 2 / 20 < 1) & (v.Y > 37); v.clay(hat & ~((v.X > 1.2) & (v.Y > 40.4) & (v.Z < 2.5)), [0x120e15, 0x1f1920, 0x32282f, 0x4a3c41], bias=.06)
    for s in (1, -1):
        v.cut(v.ell((s * 2.8, 31., 6.2), (1.75, 1.7, 1.7))); v.clay(v.ell((s * 2.8, 31., 3.9), (2.8, 2.6, 2.)) & ~v.ell((s * 2.8, 31., 6.2), (1.75, 1.7, 1.7)), BARK[2:], bias=.14); v.put(v.on & v.ell((s * 2.8, 31., 5.4), (1.8, 1.75, 1.9)), [0x1a0b05]); v.put(v.on & v.box(s * 2.6 - 1., s * 2.6 + 1., 30., 32., 3, 7), AMBER, grain=.6, glow=1); v.clay(v.cap((s * .7, 32.4, 6.4), (s * 5.4, 35.8, 4.), 1.4, 1.), BARK[:3], bias=.0); v.clay(v.ell((s * 5.9, 29.5, 0), (1.3, 2.5, 1.7)), BARK[1:5], bias=.06)
    v.clay(v.cap((0, 32., 5.3), (0, 28.0, 6.9), 1.1, 1.8), BARK[1:], bias=.16); arch = v.Y - 24.4 + .11 * v.X ** 2; maw = (np.abs(v.X) < 4.8) & (arch < 1.5) & (arch > -2.5) & (v.Z > 2.5); v.clay(maw & (v.Z < 5.4), [0x140605, 0x2c0e0b], bias=0); v.cut(maw & (v.Z > 5.4)); v.put(v.on & maw & (v.Z > 4.0) & (np.abs(arch + .6) < .62) & (np.abs(v.X) < 3.4), [0xe2720f, 0xffab22], grain=.6, glow=.9)
    for x, h in ((-3.3, 2.9), (-1.4, 1.4), (.5, 1.5), (1.5, 1.1), (3.3, 2.7)): y = 25.9 - .11 * x * x; v.clay(v.cap((x, y, 5.4), (x, y - h, 6.0), .85, .35), BONES[2:], bias=.12)
    for y0, y1, r in ((9.5, 14.5, 3.4), (-5, 5, 2.4)): wrap(v, (q < r) & (v.Y > y0) & (v.Y < y1), HEMP, 2.4)
    for i in range(6): t = i * 1.1; v.clay(v.cap((np.sin(t) * .9, -27.4, np.cos(t) * .9), (np.sin(t) * 3.2, -31.4 - i % 3 * .5, np.cos(t) * 3.2), .9, .4), BARK[:4], bias=.02)          # 뜯긴 뿌리
    for i in range(3): strip(v, (-3.6 + i * 3.4, 13.4 - (i % 2), 3.4 - abs(i - 1) * 1.2), 2.8, 7 + i % 2, tilt=.04, sway=.1 * (i - 1))
    return v
def staffsickle():
    """왕 허수아비의 낫 지팡이: 논을 베던 낫을 그믐달처럼 세웠다. 날이 감싼 자리에서 초록 불이 탄다"""
    v = Vox((-14, -33, -8), (14, 48, 8), 11); shaft(v, [(0, -30, 0), (.8, -17, 0), (-.6, -5, .2), (.4, 9, 0), (0, 20, 0)], 1.35, 1.8, BARK); d1, d2 = np.hypot(v.X + .2, v.Y - 30.2) - 11.8, np.hypot(v.X - 3.8, v.Y - 32.6) - 9.6; blade = (d1 < 0) & (d2 > 0) & (v.Y > 16); deep = np.minimum(-d1, d2); thick = np.where(d2 < 1.5, .55, np.where(-d1 < 1.4, .95, 1.35)); blade &= np.abs(v.Z) < thick; v.clay(blade, RUSTY, bias=.08, blot=.26, grain=.12, gloss=.2); v.clay(blade & (d2 < 1.8), IRONS[1:], bias=.14, blot=.1, gloss=.7); an = np.arctan2(v.X - 3.8, v.Y - 32.6)
    nick = (np.abs(an + 1.7) < .07) | (np.abs(an + 2.5) < .06) | (np.abs(an - 2.75) < .07); v.cut(blade & nick & (d2 < 1.6)); v.put(v.on & blade & nick & (d2 < 3.0), LEAF, grain=.5, glow=.95); v.put(blade & v.on & (np.abs(deep - 2.5) < .5) & ((an * 9 + 60) % 2 < .9), LEAF[:2], grain=.5, glow=.55)
    fl = v.ell((3.6, 30.4, 0), (3.6, 3.7, 3.2)) | v.line([(3.6, 32, 0), (5., 36, 0), (3.2, 39.6, 0), (4.2, 43, 0)], 2.8, .5); v.put(fl, [0x1f7a36, 0x3fb653, 0x7de06f], grain=.5, glow=1); v.put(v.ell((3.6, 30., 0), (2.3, 2.5, 3.4)) & fl, [0xd8ffc0, 0xf4ffe4], glow=1)
    for y, r in ((19.6, 2.9), (16.4, 2.7)): wrap(v, (np.hypot(v.X, v.Z) < r) & (np.abs(v.Y - y) < 1.6), HEMP, 1.9)
    wrap(v, (np.hypot(v.X, v.Z) < 2.3) & (np.abs(v.Y) < 5), HEMP, 2.2)
    for i in range(13): t = i * 2.2; v.clay(v.cap((np.sin(t) * 1.8, 16.6 - i % 3, np.cos(t) * 1.8), (np.sin(t) * (4.4 + i % 2), 9.4 - i % 4, np.cos(t) * (4.0 + i % 2)), .75, .3), [0x8a6a30, 0xb58e44, 0xdcb765], bias=.1)          # 동여맨 짚
    return v
STAFFS = {f.__name__: f for f in (staff1, staff2, staff3, stafftotem, staffsickle)}

# ---- 스킬에 나오는 것
ICE = [0x1c4496, 0x2f6bc8, 0x4f97ea, 0x85c4fb, 0xbfe6ff, 0xf2fcff]
def crystal(v, p, d, L, r, turn=0., cols=ICE, cut=1.5, lit=.10):
    """여섯 모 난 얼음 하나: p 에서 d 쪽으로 L 만큼. 끝은 비스듬히 깨졌고, 낯마다 밝기가 다르고, 모서리가 희다"""
    d = np.array(d, float); d /= np.linalg.norm(d); x, y, z = v.X - p[0], v.Y - p[1], v.Z - p[2]; t = x * d[0] + y * d[1] + z * d[2]; e = np.cross(d, [0, 0, 1.]) if abs(d[2]) < .9 else np.cross(d, [1., 0, 0]); e /= np.linalg.norm(e); f = np.cross(d, e); u, w = x * e[0] + y * e[1] + z * e[2], x * f[0] + y * f[1] + z * f[2]
    n = np.stack([u * np.cos(turn + i * np.pi / 3) + w * np.sin(turn + i * np.pi / 3) for i in range(6)]); far = n.max(0); face = n.argmax(0); mid = np.sort(n, 0)[-2]; wide = r * (.78 + .22 * np.clip(t / (L * .55), 0, 1)) * np.where(t > L * .55, 1 - .34 * (t - L * .55) / (L * .45), 1); q1 = L - cut * (wide - n[int(turn * 7) % 6]) * .9; q2 = L * 1.0 - cut * 1.5 * (wide - n[(int(turn * 7) + 2) % 6]) * .8; top = np.minimum(q1, q2); m = (far < wide) & (t > -2) & (t < top)
    edge = (far - mid < .75) | (top - t < 1.1); tone = np.array([2.0, 3.0, 3.6, 2.6, 1.5, 1.0])[face] + 1.5 * np.clip(t / L, 0, 1) - .5 + edge * 1.5 + (v.soft - .5) * 1.2; C = np.array([[(c >> 16) & 255, (c >> 8) & 255, c & 255] for c in cols], float); v.on |= m; v.c[m] = C[np.clip(tone[m].astype(int), 0, len(cols) - 1)]; v.kind[m] = 0; v.s[m] = .25; v.g[m] = lit; return m
def ice(H, r, seed, n=4):
    """땅을 뚫고 솟는 얼음 기둥과 둘레의 작은 기둥들 (원점: 땅)"""
    R = int(r + 17); v = Vox((-R, -8, -R), (R, int(H) + 4, R), seed); g = np.random.default_rng(seed)
    for i in range(7): a = i / 7 * 6.283 + g.random() * .6; q = r * (.9 + .5 * g.random()); k = .42 + .4 * g.random(); crystal(v, (np.sin(a) * q, -6, np.cos(a) * q), (np.sin(a) * k, 1, np.cos(a) * k), H * (.20 + .16 * g.random()), 2.2 + 1.2 * g.random(), g.random())
    for i in range(n): a = i / n * 6.283 + g.random() * .7; q = r * (.50 + .2 * g.random()); k = .10 + .20 * g.random(); crystal(v, (np.sin(a) * q, -7, np.cos(a) * q), (np.sin(a) * k, 1, np.cos(a) * k), H * (.52 + .32 * g.random()), r * (.46 + .14 * g.random()), g.random())
    crystal(v, (0, -7, 0), (g.random() * .2 - .1, 1, g.random() * .2 - .1), H + 5, r * .74, g.random(), cut=2.2); return v
def frost():
    """언 몬스터를 감싼 얼음 (원점: 땅 위의 한가운데, 반지름 18)"""
    v = Vox((-29, -4, -29), (29, 36, 29), 8); g = np.random.default_rng(5)
    for i in range(17): a = i / 17 * 6.283 + g.random() * .3; q = 14. + 3 * g.random(); k = .25 + .5 * g.random(); crystal(v, (np.sin(a) * q, -3, np.cos(a) * q), (np.sin(a) * k, 1, np.cos(a) * k), (10 + 11 * g.random()) * (1.25 if i % 3 == 0 else 1), 2.3 + 1.9 * g.random(), g.random(), cut=1.8)
    return v
def shard():
    v = Vox((-5, -5, -9), (5, 5, 14), 3); crystal(v, (0, 0, -7), (0, 0, 1), 20, 2.7, .3, cut=2.6); return v
def meteor():
    """별똥: 검게 탄 돌이 갈라진 틈마다 희게 달아올랐다 (원점: 한가운데, 떨어지는 쪽이 +z)"""
    v = Vox((-15, -15, -15), (15, 15, 15), 7); g = np.random.default_rng(3); n = nd.gaussian_filter(g.random(v.n), 2.6); n = (n - n.mean()) / n.std(); q = np.sqrt((v.X / 12.) ** 2 + (v.Y / 11.4) ** 2 + (v.Z / 12.6) ** 2) + .075 * n; m = q < 1; v.clay(m, [0x1d1418, 0x33232a, 0x4d363a, 0x6c4e4c, 0x8c6a60], bias=.06, blot=.2, grain=.12); best = None
    P = g.normal(size=(19, 3)); P = P / np.linalg.norm(P, axis=1, keepdims=True) * 11; D = np.sort(np.stack([np.sqrt((v.X - a) ** 2 + (v.Y - b) ** 2 + (v.Z - c) ** 2) for a, b, c in P]), 0); crack = m & (D[1] - D[0] < .85); v.cut(crack & (q > .93)); v.put(v.on & crack, [0xffa84a, 0xffd48a, 0xfff4dc], grain=.5, glow=1); return v
def soul():
    """혼불: 몸을 떠난 넋. 둥근 불에 긴 꼬리가 달리고, 움푹한 눈과 벌어진 입이 비친다 (원점: 한가운데, 날아가는 쪽이 +z)"""
    v = Vox((-8, -8, -26), (8, 10, 9), 5); W = [0x6f8fb8, 0xa9c8e4, 0xdcecf8, 0xffffff]; b = v.ell((0, 0, 0), (5.8, 5.9, 6.2), 2.2) | v.line([(0, .6, -3), (.8, 2.2, -9.5), (-.7, 1.6, -16), (.5, 3.0, -23)], 4.9, .5) | v.line([(-2, 3, -2), (-2.8, 5.6, -7.5), (-1.8, 6.6, -12)], 2.2, .4) | v.line([(2, -2.6, -2), (2.8, -3.6, -8), (1.8, -2.8, -13)], 2.0, .4); v.put(b, W[:3], grain=.35, glow=1); v.put(v.ell((0, 0, 1), (4.3, 4.5, 6.4)) & b, W[2:], grain=.4, glow=1)
    for s in (1, -1): v.put(v.on & v.ell((s * 2.3, 1.3, 5.4), (1.35, 1.75, 2.6)), [0x101826, 0x1c2a40])
    v.put(v.on & v.ell((0, -2.5, 5.4), (1.25, 1.7, 2.6)), [0x101826, 0x1c2a40]); return v
def charm():
    """부적 한 장 (원점: 한가운데, 앞이 +z)"""
    v = Vox((-5, -9, -2), (5, 9, 2), 4); m = (np.abs(v.X) < 4) & (np.abs(v.Y) < 8) & (np.abs(v.Z - .0) < .6); v.put(m, PAPER[1:], grain=.25, glow=.18); x, y = np.abs(v.X), v.Y; ink = (x < .6) & (y < 5.6) & (y > -6.6) | (np.abs(y - 5) < .6) & (x < 2.6) | (np.abs(y - 1.9) < .6) & (x < 2.6) | (np.abs(x - 2) < .6) & (y < 5) & (y > 1.6) | (np.abs(y + 1.4) < .6) & (x < 2.6) | (np.abs(y + 4.6) < .6) & (x < 1.7) | (np.abs(x - 2.2) < .6) & (y < -1.2) & (y > -3.6); v.put(m & ink, INK, grain=.4, glow=.10); return v
def jeung():
    """제웅: 액을 대신 받으라고 길목에 버리는 짚 인형. 축지로 떠난 자리에 사람 대신 서서 떼를 부른다 (원점: 땅)"""
    v = Vox((-26, 0, -11), (26, 74, 12), 6); S = [0x5f4420, 0x8a6a30, 0xb58e44, 0xdcb765, 0xf0d48c]; R = [0x4e0f18, 0x7a1a22, 0xa62a2c, 0xcb4238]; parts = np.zeros(v.n, bool)
    def bundle(a, b, r0, r1, seed):
        m = v.cap(a, b, r0, r1); g = np.random.default_rng(seed); d = np.array(b, float) - a; L = np.linalg.norm(d); d /= L; t = (v.X - a[0]) * d[0] + (v.Y - a[1]) * d[1] + (v.Z - a[2]) * d[2]; e = np.cross(d, [.3, .1, 1.]); e /= np.linalg.norm(e); f = np.cross(d, e); u, w = (v.X - a[0]) * e[0] + (v.Y - a[1]) * e[1] + (v.Z - a[2]) * e[2], (v.X - a[0]) * f[0] + (v.Y - a[1]) * f[1] + (v.Z - a[2]) * f[2]; v.clay(m, S, bias=.06, blot=.16, grain=.10); ang = np.arctan2(u, w) * (r0 + r1) / 2; v.nudge(m & (np.abs((ang + .25 * np.sin(t * .5) + 40) % 2.2 - 1.1) < .36), -1)
        for i in range(9): q = g.random() * 6.283; s = e * np.cos(q) + f * np.sin(q); o = np.array(b, float) + s * r1 * .6; v.clay(v.cap(tuple(o), tuple(o + d * (2.4 + 3 * g.random()) + s * (1 + 1.8 * g.random())), .8, .3), S[2:], bias=.10)
        return m
    for s in (1, -1): bundle((s * 3.4, 27, 0), (s * 6.0, 4.5, 0), 4.0, 3.5, 3 + s); bundle((s * 5.0, 43.4, 0), (s * 20.5, 46.6, 1.5), 3.3, 2.8, 7 + s)
    bundle((0, 46, 0), (0, 25.5, 0), 6.2, 5.6, 11); bundle((0, 50, .2), (0, 64.5, .2), 5.6, 5.4, 15); v.clay(v.ell((0, 57, .3), (6.5, 6.9, 6.3)), S, bias=.08, blot=.16, grain=.1)
    for y, r in ((48.6, 4.6), (34.0, 6.9), (64.2, 5.2)): wrap(v, (np.hypot(v.X, v.Z) < r) & (np.abs(v.Y - y) < 1.5), R, 1.9, bias=.10)
    for s in (1, -1): wrap(v, (np.hypot(v.Y - 45.7, v.Z - 1) < 3.7) & (np.abs(v.X - s * 15.2) < 1.3), R, 1.9, bias=.08); wrap(v, (np.hypot(v.X - s * 5.4, v.Z) < 4.2) & (np.abs(v.Y - 9.4) < 1.3), R, 1.9, bias=.08)
    x, y = np.abs(v.X), v.Y - 56.6; face = (x < 4) & (np.abs(y) < 7.6) & (v.Z > 5.4) & (v.Z < 7.4); v.put(face, PAPER[1:], grain=.25, glow=.14); v.put(face & ((x < .6) & (np.abs(y) < 5.4) | (np.abs(y - 4.8) < .6) & (x < 2.7) | (np.abs(y - 1.6) < .6) & (x < 2.7) | (np.abs(x - 2.1) < .6) & (y < 4.6) & (y > 1.4) | (np.abs(y + 1.8) < .6) & (x < 2.7) | (np.abs(y + 4.8) < .6) & (x < 1.8)), INK, grain=.4); return v

ALL = {'held.' + n: (f, U) for n, f in STAFFS.items()} | {n: (f, U) for n, f in dict(tail_a=lambda: lock(3.0, 3.5, 7, 0, 21), tail_b=lambda: lock(3.5, 3.1, 7, 1, 22), tail_c=lambda: lock(3.1, 2.3, 7, 2, 23), tail_d=tail_end, ice_a=lambda: ice(56, 7.4, 3), ice_b=lambda: ice(45, 8.2, 11, 7), ice_c=lambda: ice(34, 6.8, 23, 5), frost=frost, shard=shard, meteor=meteor, soul=soul, charm=charm, jeung=jeung).items()}
FAR = {}; EASE = {n: 1 for n in ALL} | {n: 0 for n in ('ice_a', 'ice_b', 'ice_c', 'frost', 'shard')} | {'meteor': 2}; TINT = {}; SHADY = {}; HIGH = tuple(n for n in ALL if n not in ('ice_a', 'ice_b', 'ice_c', 'frost', 'jeung'))
