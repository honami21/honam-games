"""둘째 사냥터 "허수아비 논밭"의 몬스터: 도토리 요정, 허수아비, 왕 허수아비. 지금 게임(rpg/)의 생김새를 복셀로 다시 빚었다.
크기는 지금 게임의 비율 그대로다(주인공 46 에 도토리 요정 29, 허수아비 42, 왕 70 → 72칸에 45칸, 66칸, 왕은 왕관까지 128칸).
부위마다 관절이 원점이고 앞이 +z. 눈과 입은 몸과 원점이 같은 따로 된 조각이다(움직임은 hunt/straw.js)."""
import copy, numpy as np
from vox import Vox, hsh, nd, rgb
from people import both, mirror
from beasts import patch, add, DARK, LIGHT, GILT, RUBY
U = .025
SKIN = [0xc98a68, 0xe0a47c, 0xf0bd95, 0xfad3ae, 0xffe3c6]; GREEN = [0x3c5520, 0x527229, 0x6c9232, 0x8bb03d, 0xaccb56]; CAP = [0x5b301f, 0x77412a, 0x935436, 0xae6a43, 0xc68456]; NUT = [0x7a471d, 0x9e6328, 0xc18238, 0xdca252, 0xf2c87e]
PETAL = [0xbf9a74, 0xdcbd90, 0xf0dab0, 0xfbeccd, 0xfff7e2]; STEM = [0x4f2c1c, 0x6b3e26, 0x875233, 0xa26a44]
STRAW = [0x84551f, 0xad762c, 0xd29b3e, 0xebbb5b, 0xf9d684]; BAND = [0x7a1b1b, 0x9f2a24, 0xc43e30, 0xdd5b41]; ROBE = [0x83321a, 0xa54622, 0xc55b2d, 0xda743e, 0xec9155]; SACK = [0xb58a66, 0xcfa57f, 0xe5c19d, 0xf3d8b8, 0xfdeace]
BLUE = [0x2f4873, 0x43609a, 0x5a7fba, 0x7c9fd2]; GOLD2 = [0xab7c24, 0xd3a338, 0xeec55c, 0xfbde8c]; OLIVE = [0x4f6a35, 0x68863f, 0x85a350, 0xa6c06a]; POST = [0x3b2318, 0x52311f, 0x6b4229, 0x855638, 0x9f6d49]
TUNIC = [0xb48c68, 0xd0ab84, 0xe8cba4, 0xf6e1c0, 0xfff2da]; CAPE = [0x480f1a, 0x671722, 0x8a212b, 0xad3236, 0xcb4b45]
K = {'#': (DARK, 1 / 15), 'o': (LIGHT, .25), 'b': (0xf0a088, 1 / 15), 'M': (0x54241f, 1 / 15), 't': (0xe0705f, 1 / 15), 'g': (0x4c6a24, 1 / 15), 'w': (0xffc23a, .9), 'W': (0xfff0b0, 1.), 'r': (0x7c1f1c, 1 / 15), 's': (0x3a2018, 0)}
def ang(v, n=1.): return np.arctan2(v.X, v.Z) * n
def teeth(a, n, k=1.): return np.abs(((a / 6.28318 + 2) * n) % 1 - .5) * 2 * k          # 둘레를 n 번 오르내리는 톱니(0~k)
def strands(v, m, cols, n, step=9., amp=.5, seed=1, lift=0.):
    """지푸라기 가닥: 둘레를 잘게 나눠 가닥마다 빛깔을 달리한다"""
    a = np.floor((ang(v) / 6.28318 + 1) * n); d = np.hypot(v.X, v.Z); t = .5 + lift + amp * (hsh(a, seed * 1., 1.) - .5) + .3 * (hsh(np.floor(a / 2), np.floor((v.Y + d * .6) / step + hsh(a, 5.) * 3), seed * 1.) - .5); v.put(m, cols); C = np.array([rgb(c) for c in cols], np.float32); v.c[m] = C[np.clip(np.floor(t[m] * len(C)), 0, len(C) - 1).astype(int)]; return v

def acorn():
    """도토리 요정 (원점: 엉덩이). 도토리 모자, 나뭇잎 머리, 꽃잎 옷, 꽃잎 날개 두 쌍"""
    P = {}; v = Vox((-13, -10, -13), (13, 12, 13), 5); a = ang(v); r = np.hypot(v.X, v.Z * 1.07); hem = -8.2 + 3.4 * (1 - teeth(a, 7)) ** 1.6
    d = np.interp(v.Y, [-9, -5, -1, 3, 8], [9.6, 8.9, 7.2, 5.2, 3.7]); m = (r < d) & (v.Y > hem) & (v.Y < 8); v.clay(m, PETAL, bias=.08, blot=.06); v.nudge(m & (teeth(a, 7) > .86) & (v.Y < 1.5), -1); v.cut((r < d - 2.2) & (v.Y < -3.5))          # 꽃잎 일곱 장을 두른 치마
    leaf = (r < 3.6 + np.clip(8.2 - v.Y, 0, 9) * 1.02) & (r > np.clip(7.2 - v.Y, 0, 9) * .55) & (v.Y < 8.6) & (v.Y > 1.4 + 4.4 * teeth(a + .45, 6) ** 1.3); v.clay(leaf, GREEN, bias=.06, blot=.14); v.nudge(leaf & (teeth(a + .45, 6) < .2), 1); v.finish(); P['body'] = v          # 나뭇잎 목깃
    v = Vox((-20, -4, -16), (20, 34, 16), 7); skull = v.ell((0, 8.2, .8), (10.2, 8.4, 9.4), 2.5); v.clay(skull, SKIN, bias=.14, deep=.7, blot=.03, grain=.02, lift=True)
    for s in (-1, 1): q = v.cap((s * 9, 7.4, -.6), (s * 17.2, 10.6, -3.4), 2.9, .6, .62); v.clay(q, SKIN, bias=.10, deep=.7, blot=0, lift=True); v.put(v.cap((s * 10.6, 7.7, .6), (s * 14.6, 9.6, -.9), 1.3, .5, .9) & q, [0xe89a80], glow=1 / 15)          # 뾰족 귀
    face = (v.Z > 1.) & (v.Y < 11.2 + 4.6 * np.abs(((v.X + 30.) / 6.) % 1 - .5) * 2 - .012 * v.X * v.X) & (np.abs(v.X) < 9.9 - .18 * np.maximum(0, 4 - v.Y)); hair = v.ell((0, 9.6, -.7), (11.9, 10.2, 11.3), 2.3) & ~face & (v.Y > 2.6 + 3.6 * teeth(ang(v), 11) - 1.4 * (v.Z < -4)) & ~(v.ell((0, 8.2, .8), (9.4, 7.6, 8.6), 2.5)); v.clay(hair, GREEN, bias=.04, blot=.16); v.nudge(hair & (np.abs(((v.X + 30.) / 6.) % 1 - .5) > .41), -1); v.nudge(hair & (v.Z > 3) & (np.abs(((v.X + 30.) / 6.) % 1 - .5) < .09), 1)          # 나뭇잎 머리
    c = v.ell((0, 15.6, -1.1), (14., 10.8, 13.6), 2.15) & (v.Y > 15.); a, e = ang(v), np.arctan2(v.Y - 15.6, np.hypot(v.X, v.Z + 1.1)); row = np.floor(e / .21); k = (a / 6.28318 * np.round(24 * np.cos(np.clip(row * .21, 0, 1.45)) + 3) + .5 * (row % 2)) % 1; v.clay(c, CAP, bias=.06, blot=.10, grain=.04); edge = (np.abs(k - .5) > .40) & ((e / .21) % 1 < .55) | ((e / .21) % 1 < .22); v.nudge(c & edge, -1); v.nudge(c & ~edge & ((e / .21) % 1 > .7), 1); rim = v.ell((0, 15.6, -1.1), (14.9, 3., 14.5), 2.2) & (v.Y > 14.2) & (v.Y < 16.8) & (np.hypot(v.X, v.Z + 1.1) > 9.6); v.clay(rim, CAP, bias=-.08); v.nudge(rim & (v.Y > 15.8), 1)          # 도토리 깍정이
    v.clay(v.line([(0, 25, -1.), (-.6, 28.4, -1.4), (-3., 32.8, -2.2)], 2., 2.7), STEM, bias=.10)
    for x in (8, -8): add(v, v, ['bbb', 'bbb'], x, 4.6, K, out=0)
    v.finish(); P['head'] = v; eye = [' ## ', '#oo#', '#oo#', '####', '####', '####', ' ## ']
    e = patch(v, eye, 4.6, 8.2, K, flat=1); add(e, v, eye, -4.6, 8.2, K, flat=1); add(e, v, ['M   M', ' MMM '], 0, 3.2, K, flat=1); P['eyes'] = e
    lid = ['#  #', '####']; e = patch(v, lid, 4.6, 7.4, K, flat=1); add(e, v, lid, -4.6, 7.4, K, flat=1); add(e, v, [' MM ', 'MttM', ' MM '], 0, 3.2, K, flat=1); P['shut'] = e
    lid = ['gg    ', 'gggg  ', '  gggg']; e = patch(v, lid, -4.8, 12.4, K, flat=1); add(e, v, lid, 4.8, 12.4, K, flat=1, flip=True); P['brow'] = e
    q = Vox((-5, -11, -5), (5, 4, 6), 4); q.clay(q.cap((0, 0, 0), (0, -5.6, .5), 2., 2.1), SKIN, bias=.10, deep=.8, blot=0); q.clay(q.ell((0, -7., .8), (2.5, 2.5, 2.5)), SKIN, bias=.16, deep=.8, blot=0); both(P, 'arm', q)
    q = Vox((-5, -11, -5), (5, 4, 8), 4); q.clay(q.cap((0, 0, 0), (0, -5.2, .3), 2.6, 1.9), SKIN, bias=.06, deep=.8, blot=0); q.clay(q.ell((0, -7.2, 1.5), (2.4, 2.1, 3.6), 2.3), SKIN, bias=.12, deep=.8, blot=0); both(P, 'leg', q)
    for n, L, W in (('wing', 21, 6.6), ('low', 15, 5.2)):          # 꽃잎 날개 (원점: 등에 붙은 자리)
        q = Vox((-2, -9, -2), (26, 9, 3), 6); t = q.X / L; w = W * np.sin(np.clip(t, 0, 1) ** .72 * np.pi) ** .62; m = (np.abs(q.Y) < np.maximum(w, 1.4 * (t < .3))) & (t > 0) & (t < 1) & (np.abs(q.Z - .5) < 1.1); q.clay(m, PETAL, bias=.14, deep=.5, blot=.05); q.nudge(m & (np.abs(q.Y) > w - 1.3), -1); q.nudge(m & (np.abs(np.abs(q.Y) - q.X * .16) < .55) & (t > .1) & (t < .72), -1); q.g[m] = 1 / 15; both(P, n, q)
    q = Vox((-14, -5, -8), (5, 9, 9), 3); u, w = -q.X, q.Z; half = np.interp(u, [-1, 1, 3, 5, 7, 9, 11, 13], [0, 2.4, 5.2, 4.2, 6., 4.4, 3.4, 0]); m = (np.abs(w) < half) & (np.abs(q.Y - 2.2 - .9 * np.sin(u * .28) + .05 * w * w) < 1.); q.clay(m, GREEN, bias=.12, blot=.2, deep=.7); q.nudge(m & ((np.abs(w) < .6) | (np.abs(np.abs(w) - (u % 3) * 1.1) < .4)), -1); q.clay(q.cap((1, 0, 0), (-2, 2, 0), .9), STEM); P['leaf'] = q          # 꼭지에 달린 잎
    P['nut'] = nut(); return P
def nut(s=1.):
    """도토리 한 알 (원점: 가운데)"""
    v = Vox((-6, -8, -6), (6, 8, 6), 3); v.clay(v.ell((0, -1.2, 0), (3.7, 4.9, 3.7), 2.2) & (v.Y < 1.6), NUT, bias=.12, deep=1.1, gloss=.6); c = v.ell((0, 1., 0), (4.6, 3.5, 4.6)) & (v.Y > .6); v.clay(c, CAP, bias=.08); v.nudge(c & ((np.floor(ang(v) * 2.2) + np.floor(v.Y)) % 2 == 0), -1); v.clay(v.cap((0, 4, 0), (.6, 6.2, 0), .9), STEM); v.put(v.cap((0, -6, 0), (0, -7, 0), .7), NUT[:1]); return v

def hand(q, x, r, n=4, L=8., spread=.62, seed=1):
    """소매 끝에서 나온 지푸라기 손. 가닥을 손가락처럼 벌린다"""
    q.clay(q.ell((x, 0, 0), (r * 1.05, r * .95, r * .8)), STRAW, bias=.06)
    for i in range(n): t = (i - (n - 1) / 2) * spread; f = q.cap((x, 0, 0), (x + np.cos(t) * L, np.sin(t) * L, (i % 2 - .5) * 1.4), r * .52, r * .26); q.clay(f, STRAW, bias=.04 - .05 * (i % 2), deep=.7)
def patchy(v, x, y, cols, w=3.4, stitch=True):
    """기운 자국: 앞면에 네모난 헝겊을 대고 꿰맨 실밥을 낸다"""
    i0, i1, j0, j1 = (int(np.floor(q)) for q in (x - w - v.lo[0], x + w - v.lo[0], y - w - v.lo[1], y + w - v.lo[1]))
    for i in range(i0, i1 + 1):
        for j in range(j0, j1 + 1):
            k = np.flatnonzero(v.on[i, j])
            if not len(k): continue
            k = k.max(); e = i in (i0, i1) or j in (j0, j1); v.c[i, j, k] = rgb(cols[1 if e else 2 + ((i + j) % 5 == 0)]); v.kind[i, j, k] = 0
            if stitch and e and (i + j) % 3 == 0 and (i in (i0, i1)) != (j in (j0, j1)): v.c[i, j, k] = rgb(0x3a2118)
def scare():
    """허수아비 (기둥의 원점: 땅). 한 발 말뚝으로 뛴다. 누더기 옷, 붉은 목수건, 자루 얼굴, 밀짚모자"""
    P = {}; v = Vox((-6, 0, -6), (6, 28, 6), 3); a = ang(v); m = v.rod(0, 27, 2.5, 3.1) & (v.Y > 1.8 * hsh(np.floor(a * 2), 3.)); v.clay(m, POST, bias=.06, blot=.05); v.nudge(m & (hsh(np.floor(a * 2.6), np.floor(v.Y / 9), 2.) < .3), -1); v.nudge(m & (v.Y < 4), -1); P['post'] = v
    v = Vox((-16, -9, -15), (16, 26, 15), 5); a = ang(v); r = np.hypot(v.X, v.Z * 1.16); d = np.interp(v.Y, [-5, 0, 7, 14, 19, 22], [12.6, 11.2, 9.0, 7.4, 6.6, 4.6]); f = (r < np.interp(v.Y, [-9, -2, 2], [9.4, 8.4, 7.])) & (r > 3.) & (v.Y > -8.6 + 4.6 * teeth(a, 10) ** 1.2) & (v.Y < 1); strands(v, f, STRAW, 46, seed=4)          # 옷 밑으로 나온 짚
    m = (r < d) & (v.Y > -4.6 + 4.2 * teeth(a + .3, 8)) & (v.Y < 21.5); v.clay(m, ROBE, bias=.06, blot=.12); fold = np.sin(a * 8 + 1.2) * np.clip((9 - v.Y) / 10, 0, 1); v.nudge(m & (fold > .62), 1); v.nudge(m & (fold < -.66), -1)
    c = (np.hypot(v.X / 8.8, v.Z / 8.) < 1) & (np.abs(v.Y - 20.6 - .12 * np.abs(v.X)) < 2.9); b = (v.Z > 0) & (np.abs(v.X) < (v.Y - 10.4) * .86) & (v.Y < 20) & (v.Y > 10.6) & (r < d + 1.7); v.clay(c | b, BAND, bias=.10, blot=.10); v.nudge((c | b) & (np.sin(v.X * .9 + v.Y * .7) > .75), -1); v.finish()          # 붉은 목수건
    patchy(v, -6.2, 3.4, BLUE, 3.2); patchy(v, 5.6, 7.2, GOLD2, 2.7); patchy(v, 5.4, -1., OLIVE, 1.9, False); P['body'] = v
    q = Vox((-4, -12, -4), (4, 5, 5), 3); m = q.cap((0, 0, 0), (.6, -8.5, .8), 2.9, 2.2, .62) & (q.Y > -9.4 + 2.2 * np.abs((q.X / 2.6) % 2 - 1)); q.clay(m, BAND, bias=.06); q.nudge(m & (np.abs(q.X) < .6), -1); P['tail'] = q          # 등 뒤로 늘어진 목수건 끝 (원점: 매듭)
    q = Vox((-5, -9, -8), (26, 9, 8), 6); rr = np.hypot(q.Y + .06 * q.X, q.Z * 1.1); w = np.interp(q.X, [-4, 2, 13], [4.8, 4.7, 5.9]); cuff = 13.4 - 3. * np.abs(((np.arctan2(q.Y, q.Z) / 6.28318 + 1) * 7) % 1 - .5) * 2; m = (rr < w) & (q.X > -4) & (q.X < cuff); q.clay(m, ROBE, bias=.05, blot=.10); q.cut((rr < w - 1.8) & (q.X > 8.5)); q.nudge(m & (q.X > cuff - 1.2), -1); hand(q, 14, 3.2, 4, 8.5); q.finish()
    both(P, 'arm', q); P['armL'].c = P['armL'].c.copy(); patchy(P['armL'], 6., .4, BLUE, 1.9, False)
    v = Vox((-19, -8, -17), (19, 22, 17), 7); m = v.ell((0, 8., .2), (10.2, 8.9, 9.4), 2.5); v.clay(m, SACK, bias=.10, deep=.75, blot=.10, grain=.03, lift=True); hair = (np.hypot(v.X / 12.6, (v.Z + .9) / 11.6) < 1) & (np.hypot(v.X / 10., v.Z / 9.2) > .93) & (v.Y < 14) & (v.Y > 2.2 + 6.5 * teeth(ang(v), 13) ** 1.4 - 3.2 * (v.Z < -2)) & ~((v.Z > -1.5) & (np.abs(v.X) < 12.8) & (v.Y < 15) & (v.Z > 1.5 - .0 * v.X)); strands(v, hair, STRAW, 60, seed=9, lift=-.06); v.finish(); P['head'] = v          # 자루 얼굴과 모자 밑의 짚
    eye = [' ## ', '####', '####', '####', '####', ' ## ']; line = ['  M     M  ', 'MMMMMMMMMMM', '  M  M  M  '] ; line = ['   M   M   ', 'M  M   M  M', ' MMMMMMMMM ', '   M   M   ']
    e = patch(v, eye, 4.6, 9.4, K, flat=1); add(e, v, eye, -4.6, 9.4, K, flat=1); add(e, v, line, 0, 4.2, K, flat=2); P['eyes'] = e          # 실로 꿰맨 입
    mad = ['#     ', '###   ', '#ww## ', '#wWww#', ' #www#', '  ### ']; jag = ['# ## ## ## #', '############', ' ##########  '[:12], '  # ## ## #  '[:12]]; e = patch(v, mad, -4.8, 9.6, K, flat=1); add(e, v, mad, 4.8, 9.6, K, flat=1, flip=True); add(e, v, jag, 0, 4., K, flat=2); P['mad'] = e          # 깨어난 얼굴
    x = ['#   #', ' # # ', '  #  ', ' # # ', '#   #']; e = patch(v, x, 4.3, 9., K, flat=1); add(e, v, x, -4.3, 9., K, flat=1); add(e, v, [' MMM ', 'M   M'], 0, 3.6, K, flat=1); P['hurt'] = e
    P['hat'] = strawhat(21, 19, 19); return P
def strawhat(W, D, H, band=True, seed=5):
    """밀짚모자 (원점: 테 밑 한가운데). 챙 끝이 너덜하고 꼭대기가 한쪽으로 눌렸다"""
    v = Vox((-W - 6, -7, -D - 6), (W + 6, H + 5, D + 6), seed); a = ang(v); n = 74; c = np.floor((a / 6.28318 + 1) * n); k = np.hypot(v.X / W, v.Z / D); far = .84 + .30 * hsh(c, 3.) ** 1.3 * (hsh(np.floor(c / 3), 7.) > .25); sag = 1.5 - 5. * np.clip(k - .42, 0, 1) ** 1.35 + 1.3 * np.sin(a * 2 + 1.) * np.clip(k - .3, 0, 1); brim = (k < far) & (np.abs(v.Y - sag) < 1.15 + .5 * (k < .6)); strands(v, brim, STRAW, n, 7., .55, seed)
    t = np.clip((v.Y - 1) / H, 0, 1); w = W * np.interp(t, [0, .22, .55, .80, .93, 1.], [.575, .535, .40, .27, .17, .05]) + .5 * (hsh(c, 9.) - .5); lx, lz = .17 * H * t * t, .10 * H * t * t; crown = (np.hypot(v.X + lx, (v.Z + lz) * W / D) < w) & (v.Y > 0) & (v.Y < H + 1); strands(v, crown, STRAW, 52, 8., .5, seed + 3, .03); v.cut((np.hypot(v.X, v.Z * W / D) < W * .42) & (v.Y < 2.2))
    if band: q = (np.hypot(v.X + .3, (v.Z + .4) * W / D) < np.interp(v.Y, [0, 8], [W * .635, W * .575])) & (v.Y > 2.) & (v.Y < 2. + H * .22) & ~(np.hypot(v.X + .3, (v.Z + .4) * W / D) < W * .40); v.clay(q, BAND, bias=.08, blot=.05); v.nudge(q & (np.abs(v.Y - 2.6) < .6), -1)
    return v

def kscare():
    """왕 허수아비 (말뚝의 원점: 땅). 왕관을 쓴 밀짚모자, 금 단추로 여민 붉은 망토, 기운 저고리, 커다란 낫"""
    P = {}; v = Vox((-10, 0, -10), (10, 50, 10), 3); a = ang(v); m = v.rod(0, 49, 4.3, 5.4) & (v.Y > 3.2 * hsh(np.floor(a * 2), 3.)); v.clay(m, POST, bias=.08, blot=.05); v.nudge(m & (hsh(np.floor(a * 3.2), np.floor(v.Y / 13), 2.) < .3), -1); v.nudge(m & (v.Y < 7), -1); g = v.rod(8, 13, 5.5, 5.6) | v.rod(18, 20.5, 5.7, 5.7); v.clay(g, [0x17161f, 0x2c2a36, 0x46444f, 0x6b6977], bias=.1, gloss=.6); P['post'] = v          # 쇠테를 두른 말뚝
    v = Vox((-30, -17, -27), (30, 46, 27), 5); a = ang(v); r = np.hypot(v.X, v.Z * 1.16); d = np.interp(v.Y, [-9, 0, 13, 26, 34, 40], [22.5, 20.2, 16.6, 13.8, 12.2, 8.6]); f = (r < np.interp(v.Y, [-17, -4, 2], [17.5, 15.4, 13.])) & (r > 6) & (v.Y > -16.4 + 8.6 * teeth(a, 13) ** 1.2) & (v.Y < 2); strands(v, f, STRAW, 84, 13., seed=4)
    m = (r < d) & (v.Y > -8.6 + 7.6 * teeth(a + .3, 10)) & (v.Y < 39); v.clay(m, TUNIC, bias=.06, blot=.10); fold = np.sin(a * 10 + .8) * np.clip((18 - v.Y) / 20, 0, 1); v.nudge(m & (fold > .6), 1); v.nudge(m & (fold < -.62), -1); v.nudge(m & (np.abs(v.X + .3) < .6) & (v.Z > 0) & (v.Y < 24), -1)
    rope = (np.abs(v.Y - 12.5 - .6 * np.sin(a * 3)) < 1.9) & (r < np.interp(v.Y, [9, 16], [19.2, 17.6])) & (r > 10); strands(v, rope, [0x7a4a20, 0xa46c2c, 0xcc9540, 0xe8b85e], 60, 3., .6, 8)          # 새끼줄 허리띠
    w = np.interp(v.Y, [19, 24, 31, 37, 41.5], [25.5, 23.6, 19.4, 14.6, 10.5]); shawl = (np.hypot(v.X, v.Z * 1.22) < w) & (v.Y < 42) & (v.Y > 20.5 + 7.2 * np.clip(1 - np.abs(v.X) / 9., 0, 1) * (v.Z > 0) + 1.6 * np.sin(a * 6) * .5) & (r > w * .5); v.clay(shawl, CAPE, bias=.06, blot=.06); low = 20.5 + 7.2 * np.clip(1 - np.abs(v.X) / 9., 0, 1) * (v.Z > 0) + .8 * np.sin(a * 6); trim = shawl & (v.Y < low + 3.2); v.clay(trim, GILT, bias=.12, gloss=.5); v.nudge(shawl & ~trim & (np.sin(a * 9 + .4) < -.72), -1)          # 어깨 망토와 금빛 단
    c = (np.hypot(v.X / 14.6, v.Z / 13.2) < 1) & (np.abs(v.Y - 40.5 - .10 * np.abs(v.X)) < 4.2) & (v.Y < 46); v.clay(c, CAPE, bias=.14, blot=.06); v.nudge(c & (np.sin(v.X * .5 + v.Y * .8) > .8), -1); v.finish()
    patchy(v, -9.6, 2.2, BLUE, 5.4); patchy(v, 10.4, -1.6, OLIVE, 4.2); z = 20.5; o = v.ell((0, 33.5, z), (6.2, 6.2, 3.2), 2.6); v.clay(o, GILT, bias=.14, gloss=.8); v.clay(v.ell((0, 33.5, z + 2.2), (3.4, 3.4, 2.4)), RUBY, bias=.14, gloss=.9); v.put(v.box(-1.9, -.4, 34.2, 35.8, z + 3.4, z + 4.8), [0xffe0d4], glow=.4); v.done = False; v.clays = v.clays[:]          # 금 단추
    for s in (-1, 1): q = v.cap((s * 1.5, 28.5, z - 1.), (s * 4.6, 18.5, z + .4), 2.1, 2.7, .6); v.clay(q, GILT, bias=.06, gloss=.4); v.nudge(q & (np.abs(v.X - s * 3) < .6), -1)
    P['body'] = v
    for n, y0, y1, w0, w1 in (('cape', -33, 2, 16, 27), ('hem', -35, 2, 27, 34)):          # 등 뒤의 망토 두 토막 (원점: 윗변)
        q = Vox((-44, -42, -16), (44, 6, 12), 9); t = np.clip((1 - q.Y) / 34, 0, 1); w = w0 + (w1 - w0) * t; fold = 1.9 * np.sin(q.X * .30 + .8 + .5 * np.sin(q.Y * .06)) * (.35 + .65 * (t if n == 'cape' else 1)); mid = -.0085 * (q.X ** 2) * -1 * .55 + fold; low = y0 + (5.5 * np.abs(((q.X + 70) / 9.3) % 1 - .5) * 2 - 3. + 4. * hsh(np.floor((q.X + 70) / 9.3), 2.) if n == 'hem' else 0)
        m = (np.abs(q.X) < w) & (np.abs(q.Z - mid) < 1.6) & (q.Y < y1) & (q.Y > low); q.clay(m, CAPE, bias=.0, blot=.05, deep=1.1); q.nudge(m & (fold < -1.3), -1); q.nudge(m & (fold > 1.4), 1)
        if n == 'hem': q.clay(m & (q.Y < low + 2.6), GILT, bias=.04, gloss=.4)
        P[n] = q
    q = Vox((-9, -17, -14), (54, 16, 14), 6); rr = np.hypot(q.Y + .04 * q.X, q.Z * 1.1); w = np.interp(q.X, [-8, 4, 29], [8.6, 8.4, 11.2]); m = (rr < w) & (q.X > -8) & (q.X < 29); q.clay(m, TUNIC, bias=.04, blot=.10); q.nudge(m & (np.abs(((q.X + .25 * q.Y + 40) / 7.5) % 1 - .5) < .07), -1); q.cut((rr < w - 2.6) & (q.X > 21)); cuff = (rr < w + 1.2) & (rr > w - 3.4) & (q.X > 24.6) & (q.X < 30.4); q.clay(cuff, GILT, bias=.12, gloss=.5); q.nudge(cuff & (np.abs(q.X - 27.4) < .7), -1); fist = copy.deepcopy(q); hand(q, 30.5, 6.4, 4, 15.5, .55); P['armL'] = q
    q = fist; f = q.ell((37.4, 0, 0), (7.6, 7., 7.2), 2.5); q.clay(f, STRAW, bias=.02, deep=.7); q.nudge(f & (np.abs(((q.Y + 40.5) / 3.6) % 1 - .5) < .14) & (q.X > 32), -1)          # 낫을 쥔 손
    for y in (-7.5, 7.5): w = (np.hypot(q.X - 38, q.Z) < 4.6) & (np.abs(q.Y - y) < 1.6); q.clay(w, STRAW, bias=.12)
    P['armR'] = mirror(q)
    v = Vox((-30, -12, -27), (30, 36, 27), 7); m = v.ell((0, 14.5, .4), (18.4, 15.6, 17.2), 2.5); v.clay(m, SACK, bias=.10, deep=.78, blot=.10, grain=.03, lift=True); v.nudge(m & (np.abs(v.X - 13.4 + .02 * (v.Y - 14) ** 2) < .6) & (v.Z > 0) & (v.Y > 5), -1); v.nudge(m & (np.abs((v.Y + 40) % 5 - 2.5) < .6) & (np.abs(v.X - 13.4 + .02 * (v.Y - 14) ** 2) < 2.2) & (v.Z > 0) & (v.Y > 5), -2)
    hair = (np.hypot(v.X / 23., (v.Z + 1.6) / 21.) < 1) & (np.hypot(v.X / 18., v.Z / 16.8) > .93) & (v.Y < 25) & (v.Y > 2.6 + 13 * teeth(ang(v), 17) ** 1.4 - 8 * (v.Z < -3)) & ~((v.Z > 3.) & (np.abs(v.X) < 24)); strands(v, hair, STRAW, 110, 13., seed=9, lift=-.06); v.finish(); P['head'] = v
    KK = {**K, 'w': (0xffa928, .9), 'W': (0xfff0b8, 1.), 'y': (0xe0661c, .7)}; eye = ['  ###  ', ' ##### ', '###oo##', '###oo##', '#######', '#######', '#######', '#######', ' ##### ', '  ###  ']
    seam = ['     M     M     M     ', '  M  M     M     M  M  ', 'M MM M     M     M MM M', ' M  MMMMMMMMMMMMMMM  M ', '  M  M     M     M  M  ', '     M     M     M     ']
    e = patch(v, eye, 8., 17, KK, flat=2); add(e, v, eye, -8., 17, KK, flat=2); P['eyes'] = e; P['mouth'] = patch(v, seam, 0, 7., KK, flat=3)
    mad = ['##           ', '#####        ', '#######      ', '##www####    ', '###wWWwww### ', ' ###wWWWWww##', '  ###wWWWw## ', '    #######  ']; e = patch(v, mad, -8.4, 17.4, KK, flat=2); add(e, v, mad, 8.4, 17.4, KK, flat=2, flip=True); P['mad'] = e          # 불이 켜진 눈
    x = ['##    ##', '###  ###', ' ###### ', '  ####  ', ' ###### ', '###  ###', '##    ##']; e = patch(v, x, 8., 16.6, KK, flat=2); add(e, v, x, -8., 16.6, KK, flat=2); P['dizzy'] = e
    X = np.arange(-13, 14); up = 4.2 + .010 * X ** 2 - 2.6 * np.abs(((X + 30.5) / 5.4) % 1 - .5) * 2; dn = -6.4 + .047 * X ** 2 + 2.6 * np.abs(((X + 27.8) / 5.4) % 1 - .5) * 2; rows = []
    for y in range(7, -9, -1): rows.append(''.join(' ' if not (dn[i] < y < up[i] + 1) else '#' if not (dn[i] + 1.6 < y < up[i] - .6) or abs(x0) > 11 else 'W' if y < -1.6 and abs(x0) < 6 else 'w' if y < .6 else 'y' for i, x0 in enumerate(X)))
    P['roar'] = patch(v, rows, 0, 6.4, KK, flat=3)          # 톱니처럼 벌어진 입. 속이 불빛이다
    h = strawhat(36, 33, 24, seed=11); H = h; a = ang(H); r = np.hypot(H.X + .6, (H.Z + .6) * 36 / 33); Y = H.Y; H.cut(Y > 13); H2 = Vox((-44, -9, -41), (44, 44, 41), 11); o = (np.array(H.lo) - H2.lo); t = tuple(slice(int(o[i]), int(o[i]) + H.n[i]) for i in range(3)); H.finish(); H2.on[t] = H.on; H2.c[t] = H.c; h = H2; a = ang(h); r = np.hypot(h.X + .6, (h.Z + .6) * 36 / 33)
    k = ((a / 6.28318 + 2) * 5 + .5) % 1 - .5; tall = 14.5 + 15.5 * np.clip(1 - np.abs(k) / .44, 0, 1) ** 1.05 * 1.; w = 20.4 + .15 * (h.Y - 8); band = (r < w) & (r > w - 2.9) & (h.Y > 7.4) & (h.Y < tall); h.clay(band, GILT, bias=.14, gloss=.7); h.nudge(band & ((np.abs(h.Y - 8.2) < .9) | (np.abs(h.Y - 13.4) < .8) | (np.abs(h.Y - tall + .8) < 1.2)), 1); h.nudge(band & (np.abs(h.Y - 10.9) < 1.3) & (np.abs(((a / 6.28318 + 2) * 20) % 1 - .5) < .2), -1)
    for i in range(5): b = i * 6.28318 / 5; x0, z0 = np.sin(b) * 22.2 - .6, np.cos(b) * 22.2 * 33 / 36 - .6; h.clay(h.ell((x0, 31.5, z0), (3.7, 3.7, 3.7)), GILT, bias=.20, gloss=.9); i and h.clay(h.ell((np.sin(b) * 20.8 - .6, 20.5, np.cos(b) * 20.8 * 33 / 36 - .6), (1.9, 2.4, 1.9)), RUBY, bias=.16, gloss=.8)
    g = (np.abs(h.X + .6) + np.abs(h.Y - 19.8) * .86 < 5.) & (h.Z > 14) & (h.Z < 22.6); h.clay(g, RUBY, bias=.14, gloss=.9); h.nudge(g & (h.X + .6 < 0) & (h.Y > 19.8), 1); rim = (np.abs(np.abs(h.X + .6) + np.abs(h.Y - 19.8) * .86 - 5.9) < 1.) & (h.Z > 14) & (h.Z < 21.4); h.clay(rim, GILT, bias=.26, gloss=.7); P['hat'] = h
    P['scythe'] = scythe(); return P
STEEL = [0x3a3e54, 0x565c76, 0x7c839c, 0xa9b1c4, 0xd6dce6, 0xf4f7fa]
def scythe():
    """커다란 낫 (원점: 쥔 자리). 자루는 y 축, 날은 앞(+z)으로 휘어 내려온다"""
    v = Vox((-7, -62, -12), (7, 76, 74), 4); z0 = 3.2 * np.sin(v.Y * .030); m = (np.hypot(v.X, v.Z - z0) < 2.5) & (v.Y > -60) & (v.Y < 64); a = np.arctan2(v.X, v.Z - z0); v.clay(m, POST, bias=.12, blot=.05); v.nudge(m & (hsh(np.floor(a * 2), np.floor(v.Y / 15), 2.) < .28), -1)
    for y in (-7, 7, -57): q = (np.hypot(v.X, v.Z - z0) < 3.1) & (np.abs(v.Y - y) < 3.4); strands(v, q, [0x7a4a20, 0xa46c2c, 0xcc9540, 0xe8b85e], 30, 3., .6, 8); v.c[q & ((v.Y + 90) % 2.2 < 1)] *= .8
    u = np.clip((v.Z - 2) / 66, 0, 1); top = 63 - 1.5 * u - 31 * u ** 2.1; wide = 13.5 * (1 - u) ** .62 * np.clip(.62 + u * 3, 0, 1) + .8; d = top - v.Y; blade = (v.Z > -4) & (v.Z < 68) & (d > 0) & (d < wide) & (np.abs(v.X) < np.interp(d / np.maximum(wide, .1), [0, .3, 1], [1.9, 1.5, .55])); v.clay(blade, STEEL, bias=.02, deep=.5, blot=.12, gloss=.7); v.nudge(blade & (d / wide > .72), 2); v.nudge(blade & (d / wide < .22), -1); v.nudge(blade & (np.abs(d / wide - .46) < .05), -1)
    k = (np.hypot(v.X, v.Z - z0) < 4.4) & (v.Y > 50) & (v.Y < 66); v.clay(k, [0x17161f, 0x2c2a36, 0x46444f, 0x6b6977], bias=.12, gloss=.6)
    for dx, dz, L in ((-1.5, -5, 17), (1.2, -7.5, 12)): q = v.cap((0, 50, z0[7, 112, 12]), (dx * 1.6, 50 - L, dz), 1.9, 2.5, .7); v.clay(q, BAND, bias=.10)
    return v
WHO = ('acorn', 'scare', 'kscare'); THIN = {'eyes', 'shut', 'brow', 'mad', 'hurt', 'nap', 'dizzy', 'mouth', 'roar', 'glow'}
