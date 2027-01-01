"""오방신: 담은 도깨비불에 따라 나타나는 다섯 신수. 불 주작, 나무 청룡, 흙 황룡, 쇠 백호, 물 현무.
python build.py --gods → rpg3d/voxel/hunt/gods.bin. 몸짓은 hunt/gods.js.
크기는 세계와 같이 한 칸 2.5cm. 부위마다 관절이 원점이고 앞이 +z, 왼쪽이 +x. 용과 뱀의 몸은 한 토막을 길을 따라 늘어놓아 만든다."""
import numpy as np
from vox import Vox, hsh, nd, rgb
from beasts import spike, tooth
from people import both
U = .025
sin, cos, pi = np.sin, np.cos, np.pi

def ramp(v, m, cols, t, glow=0):
    """자리마다 t(0~1)로 고르는 색"""
    C = np.array([rgb(c) for c in cols], np.float32); v.on |= m; v.c[m] = C[np.clip(np.floor(t[m] * len(C)), 0, len(C) - 1).astype(int)]; v.kind[m] = 0; v.g[m] = glow[m] if isinstance(glow, np.ndarray) else glow; v.s[m] = 0; return v
def scales(v, m, u, w, su=6., sw=7., dark=-2, light=1):
    """비늘(잔깃): u 는 머리에서 꼬리로, w 는 둘레로 가는 자리. 줄마다 반 칸씩 어긋난다"""
    k = np.floor(u / su); q = ((w / sw + (k % 2) * .5) % 1 - .5) * 2; r = u / su - k; b = 1 - .55 * q * q; v.nudge(m & (r > b - .20) & (r < b + .06), dark); v.nudge(m & (r > b - .46) & (r < b - .20), light); return v
def slab(v, z0, z1, at):
    """긴 것을 마디로 자른다: z0~z1 만 남기고 원점을 z = at 으로"""
    v.finish(); a, b = int(z0 - v.lo[2]), int(z1 - v.lo[2]); q = Vox((v.lo[0], v.lo[1], int(z0 - at)), (v.lo[0] + v.n[0], v.lo[1] + v.n[1], int(z1 - at)), v.seed)
    for k in ('on', 'c', 'g', 's'): getattr(q, k)[...] = getattr(v, k)[:, :, a:b]
    return q
def part(v, pts, pad): P = np.array(pts, float); a, b = P.min(0) - pad, P.max(0) + pad; return v.part(a[0], b[0], a[1], b[1], a[2], b[2])
def tuft(v, a, b, r, cols, bend=(0, 0, 0), curl=0., tip=None, glow=0., bias=.0):
    """바람에 날리는 갈기 한 가닥: 가운데가 굵고 끝이 가늘며, 끝으로 갈수록 밝다"""
    a, b, c = (np.array(q, float) for q in (a, b, bend)); n = 7; P = [a + (b - a) * t + c * 4 * t * (1 - t) + np.array((0, curl * sin(t * 6.28), 0)) for t in np.linspace(0, 1, n)]; q = part(v, P, r + 2)
    for i in range(n - 1):
        t = (i + .5) / (n - 1); m = q.cap(P[i], P[i + 1], *(r * max(.16, (1 - s) ** .75 * (.62 + .9 * min(s, .45))) for s in (i / (n - 1), (i + 1) / (n - 1)))); q.clay(m, cols, bias=bias - .18 + .42 * t, deep=.85, blot=.10)
        if tip and t > .62: ramp(q, m, tip, .2 + .7 * (t + (q.rough - .5) * .2), glow)

# ================================================================ 주작
CRIM = [0x24040a, 0x430a0e, 0x6c1110, 0x9c1d12, 0xcd3616, 0xf25c20, 0xff8a3a]; EMBER = [0x8c1a0e, 0xc2300f, 0xe85a16, 0xff8c22, 0xffbc3c, 0xffe27a, 0xfff8d8]; GOLD = [0x6a3410, 0x9c5614, 0xd08a20, 0xf4bc3a, 0xffe07a, 0xfff6cc]
def quill(v, p, a, L, W, y, cols, droop=0., lo=.05, hi=.98, k=2., bow=0., bar=3.4, shaft=.24, thick=1.05, hot=0., rim=.24):
    """깃털 한 장. xz 평면에 눕는다. p 뿌리(x, z), a 뻗는 각(0 이 +x, 90도가 -z), y 뿌리의 높이, droop 끝이 처지거나(-) 들리는(+) 칸, bow 휘는 정도, k 끝의 뾰족함, hot 끝의 빛"""
    d = np.array([cos(a), -sin(a)]); n = np.array([sin(a), cos(a)]); e = np.array(p) + d * L + n * bow * L; q = part(v, [(p[0], y, p[1]), (e[0], y + droop, e[1])], (W + 3, 3, W + 3)); x, z = q.X - p[0], q.Z - p[1]; t = (x * d[0] + z * d[1]) / L; c = np.clip(t, 0, 1); s = x * n[0] + z * n[1] - bow * L * c * c; h = q.Y - y - droop * c * c
    half = W * np.clip(t / .16, .18, 1) ** .7 * (1 - np.clip((c - .42) / .58, 0, 1) ** k); m = (t > 0) & (t < 1) & (np.abs(s) < np.maximum(half, .6)) & (np.abs(h) < thick)
    b = ((c * L - np.abs(s) * 1.15 + 60) / bar) % 1 < .34; tone = lo + (hi - lo) * (c + (q.soft - .5) * .16) - b * .10 - (np.abs(s) > half - 1.3) * rim + (np.abs(s) < .7) * shaft; ramp(q, m, cols, tone, np.clip((c - .55) / .45, 0, 1) * hot if hot else 0); return q, m
def jujak():
    P = {}; A = lambda d: np.radians(d)
    # 몸통 (원점: 가슴)
    v = Vox((-22, -22, -50), (22, 20, 30), 3); m = v.ell((0, 0, -4), (13.5, 13., 28), 2.2) | v.cap((0, 1, -24), (0, 3, -44), 9, 4.5) | v.ell((0, -3, 8), (12.5, 12.5, 15)) | v.cap((0, 2, 12), (0, 6, 22), 10, 8.5)
    v.clay(m, CRIM, bias=.06, deep=1.1, blot=.12); a = np.arctan2(v.X, v.Y); scales(v, m, 60 - v.Z, a * 13 + 200, 6.4, 7.2); chest = m & (v.Y < -2 + .10 * v.Z) & (v.Z > -30); v.clay(chest, EMBER, bias=.02, deep=1.1, only=True); scales(v, chest, 60 - v.Z, a * 13 + 200, 6.4, 7.2)
    for i, x in enumerate((-7, 7, 0)): quill(v, (x * .6, -30), A(90 + x * 1.2), 24, 5, 6 - i * .6, EMBER, lo=.05, hi=.8)
    P['body'] = v
    # 목 (원점: 밑동). 앞으로 뻗는다
    v = Vox((-16, -14, -10), (16, 20, 38), 5); m = v.line([(0, 0, 0), (0, 2.6, 9), (0, 4.6, 18), (0, 5, 27)], 10.4, 7.4); v.clay(m, CRIM, bias=.02, deep=1.15, blot=.10); a = np.arctan2(v.X, v.Y - .2 * v.Z); scales(v, m, 90 - v.Z, a * 9 + 90, 5.6, 6.2); throat = m & (v.Y < -1 + .12 * v.Z); v.clay(throat, EMBER, bias=-.04, deep=1.1, only=True); scales(v, throat, 90 - v.Z, a * 9 + 90, 5.6, 6.2); P['neck'] = v
    # 머리 (원점: 목 끝). 매처럼 굽은 부리, 뒤로 쓸린 볏
    v = Vox((-18, -16, -46), (18, 34, 32), 5); m = v.ell((0, 1.4, 2), (8.4, 7.8, 10), 2.2) | v.cap((0, 1, 6), (0, -.6, 13.4), 6.4, 4.8) | v.ell((0, -2.4, 2), (7.4, 6, 8)); v.clay(m, CRIM, bias=.04, deep=1.15, blot=.10); scales(v, m & (v.Z < 3), 60 - v.Z, np.arctan2(v.X, v.Y) * 8 + 90, 4.6, 5.)
    v.clay(m & (v.Y < -3.4) & (v.Z > -4), EMBER, bias=.0, only=True); beak = v.cap((0, 1.6, 11), (0, .2, 22), 4.6, 2.5, 1.) | v.line([(0, .2, 22), (0, -2.8, 26), (0, -8.6, 27.4)], 2.5, .6); v.clay(beak & ~((v.Y < -2.6) & (v.Z < 21)), GOLD, bias=.02, deep=1.15); under = v.cap((0, -4.6, 9), (0, -6.2, 19.6), 3., 1.1); v.clay(under, GOLD, bias=-.22, deep=1.); v.put(v.box(-5, 5, -3.6, -2.4, 7, 21) & v.on, [0x1c0506])
    for s in (1, -1):
        v.put(v.ell((s * 6.9, 1.8, 6.4), (2.6, 2.7, 5.4)), [0x140205]); q = (v.Y - 1.6) - (-.34) * (v.Z - 6.6); v.put(v.ell((s * 7.8, 1.6, 6.8), (1.9, 3., 4.2)) & (np.abs(q) < 1.25), [0xffc23e, 0xfff3b8], glow=1.)
        v.clay(v.cap((s * 2.6, 3.4, 13.6), (s * 9.2, 7.4, -2.6), 2.5, 1.9), CRIM, bias=-.20); tuft(v, (s * 9., 7.2, -1), (s * 13., 13., -13), 2.2, CRIM, (0, 0, 0), tip=EMBER[2:], glow=.3)          # 내리꽂힌 눈두덩
        for y, z, L in ((0, -4, 22), (-5, -4, 18), (4, -5, 26)): tuft(v, (s * 6.6, y, z), (s * (9 + L * .2), y + 3, z - L), 3.1, CRIM, (s * 2, 0, 0), tip=EMBER[2:], glow=.4)
    for x, y, z, L, r in ((0, 7, 0, 42, 3.8), (3.8, 6, -3, 35, 3.1), (-3.8, 6, -3, 35, 3.1), (0, 7.6, 7, 27, 3.)): tuft(v, (x, y, z), (x * 2.2, y + L * .46, z - L * .94), r, EMBER, (0, 7, 0), 1.6, tip=EMBER[2:], glow=.5, bias=-.08)
    P['head'] = v
    # 안쪽 날개 (원점: 어깨). 앞쪽 가장자리가 +z
    v = Vox((-8, -9, -66), (74, 13, 18), 7); n = 10
    for i in range(n): f = i / (n - 1); quill(v, (2 + 57 * f, 1 - 1 * f), A(97 - 20 * f), 48 + 9 * f, 5.6, -2.6 + (i % 2) * 1.1, EMBER, droop=-3, lo=-.04, hi=1.02, hot=.55)
    for i in range(n): f = i / (n - 1); quill(v, (1 + 58 * f, 3 - .5 * f), A(95 - 17 * f), 31 + 4 * f, 5.4, -.6 + (i % 2) * 1., CRIM[1:] + EMBER[3:5], droop=-2, lo=.0, hi=.98)
    for i in range(12): f = i / 11; quill(v, (1 + 59 * f, 5), A(93 - 14 * f), 18, 4.6, 1.4 + (i % 2) * .9, EMBER[1:], droop=-1.4, lo=.0, hi=.92)
    bone = v.line([(-3, 0, 1), (22, 2, 6), (60, 1.4, 5)], 7.2, 4.6); v.clay(bone, CRIM, bias=.10, deep=1.1); scales(v, bone, v.X + 20, np.arctan2(v.Y, v.Z) * 7 + 60, 5.4, 5.4); both(P, 'wing', v)
    # 바깥 날개 (원점: 손목). 첫째깃이 부챗살로 벌어진다
    v = Vox((-10, -8, -76), (104, 12, 22), 9); n = 10
    for i in range(n): f = i / (n - 1); quill(v, (1 + 31 * f, 1 + 1.5 * f), A(80 - 76 * f ** 1.12), 56 + 27 * sin(min(1, f * 1.25) * pi * .5) - 7 * f ** 4, 5.6 - .8 * f, -2. + .28 * i + (i % 2) * .5, EMBER, droop=-4 - 2 * f, lo=-.06, hi=1.06, k=1.7, bow=-.05 + .03 * f, hot=.7)
    for i in range(n): f = i / (n - 1); quill(v, (0 + 30 * f, 2.6 + 1.2 * f), A(78 - 70 * f), 34 + 7 * f, 5., .1 + .25 * i + (i % 2) * .5, CRIM[1:] + EMBER[3:5], droop=-2, lo=.0, hi=.98)
    for i in range(9): f = i / 8; quill(v, (0 + 28 * f, 4 + f), A(76 - 60 * f), 19, 4.4, 2. + .2 * i + (i % 2) * .5, EMBER[1:], droop=-1, lo=.0, hi=.92)
    bone = v.line([(-4, 1.4, 5), (12, 2.6, 6.4), (34, 3, 5)], 4.8, 2.6); v.clay(bone, CRIM, bias=.10, deep=1.1); scales(v, bone, v.X + 20, np.arctan2(v.Y, v.Z) * 6 + 60, 5., 5.); both(P, 'hand', v)
    # 꽁지깃 (원점: 꼬리 밑동). 끝에 불의 눈. 마디 셋으로 잘라 물결치게 한다
    L = 100; v = Vox((-17, -7, -L - 34), (17, 8, 4), 11); quill(v, (0, 0), A(90), L, 6.4, 0, EMBER, droop=0, lo=-.04, hi=.66, k=6., bar=4.6, thick=1.2, shaft=.40)
    z = (-v.Z - (L - 12)) / 42.; c = np.clip(z, 0, 1); w = 14.5 * np.clip(np.sin(c ** .62 * pi), 0, 1) ** .8 * (1 - .25 * c); s = np.abs(v.X); lobe = w * (1 - .16 * ((c * 42 - s * .9) / 5. % 1 < .35)); h = np.abs(v.Y) < 1.6; m = h & (z > 0) & (z < 1) & (s < lobe)          # 불꽃 모양으로 벌어진 끝
    ramp(v, m, EMBER, .30 + .70 * c + .22 * (s / np.maximum(w, 1)) - .14 * ((c * 42 - s * .9) / 5. % 1 < .5), np.clip((c - .5) * 1.4, 0, .8)); d = np.hypot(v.X / .78, v.Z + L + 2); ramp(v, h & (d < 10.4), CRIM, .44 - (d < 9) * .26); ramp(v, h & (d < 7.4), EMBER, .96 - d / 10.5, .7); v.put((np.abs(v.Y) < 2.4) & (d < 3.), [0xfffbe8], glow=1.)
    for i, (a, b) in enumerate(((0, 38), (36, 74), (72, L + 34))): P[f'tail{i}'] = slab(v, -b, 4 if i == 0 else -a, 0 if i == 0 else -a - 1)
    # 발 (원점: 무릎). 움켜쥐려고 편 발톱
    v = Vox((-12, -32, -12), (12, 8, 20), 5); v.clay(v.cap((0, 2, -2), (0, -9, 1), 6., 3.4), CRIM, bias=.04); leg = v.cap((0, -9, 1), (0, -20, 5), 2.5, 2.1); v.clay(leg, GOLD, bias=-.06); v.nudge(leg & ((v.Y + 60) % 3 < 1), -1)
    for x, z in ((-4.6, 9), (0, 11), (4.6, 9), (0, -5)): q = v.line([(0, -20, 5), (x * .8, -21.4, 5 + z * .55), (x * 1.2, -22.4, 5 + z * .9)], 2.1, 1.6); v.clay(q, GOLD, bias=-.02); tooth(v, (x * 1.2, -22.2, 5 + z * .9), (x * 1.45, -28.5, 5 + z * 1.22), 1.6, [0x1c0a08, 0x3c1810, 0x7a4020, 0xd49a4a], .4)
    P['foot'] = v; return P

# ================================================================ 용(청룡, 황룡)
JADE = [0x031a16, 0x062c24, 0x0b4636, 0x146549, 0x23895b, 0x43b072, 0x7fd694]; MINT = [0x1c7a55, 0x34a468, 0x62cb80, 0xa0e8a4, 0xdcfbd0, 0xfbfff0]; LEAFY = [0x44602e, 0x6c8a3c, 0x9cb556, 0xcbd884, 0xeef0bc]
OCHRE = [0x2b1405, 0x4a250a, 0x733d0e, 0xa35c14, 0xd2861f, 0xf3b13a, 0xffd978]; FLAX = [0xa5470f, 0xd06a18, 0xf0952a, 0xffbf4c, 0xffe491, 0xfffbe0]; SAND = [0x7d5a34, 0xa98352, 0xd1ad76, 0xefd6a4, 0xfff2d2]
HORN = [0x3d2c20, 0x6b5138, 0x9d7f58, 0xcdb287, 0xf0dfba]; CLAW = [0x17120f, 0x342a22, 0x62523f, 0xa7926c, 0xe6d6ab]; GUM = [0x1d0608, 0x4a0f14, 0x86201f, 0xb8413a]; IVORY = [0x8c7a58, 0xc4b48c, 0xe9debb, 0xfffaea]
def dragon(C, H, B, eye):
    """C 비늘, H 갈기, B 배, eye 눈빛. 머리와 턱, 몸의 한 토막(등지느러미가 있는 것과 없는 것), 다리, 꼬리 끝, 수염"""
    P = {}; v = Vox((-34, -22, -52), (34, 62, 70), 5)          # 머리 (원점: 목 끝)
    skull = v.ell((0, 5, 6), (15, 13.5, 17), 2.2); snout = v.cap((0, 4.6, 14), (0, 1.4, 50), 12.4, 8.6) | v.ell((0, 4.6, 51), (9.6, 7.4, 8.), 2.3); cheek = v.ell((11, -2, 10), (7.4, 9.5, 12)) | v.ell((-11, -2, 10), (7.4, 9.5, 12)); m = (skull | snout | cheek) & ~((v.Y < -3.2 + .02 * v.Z) & (v.Z > 15)); v.clay(m, C, bias=.02, deep=1.2, blot=.10)
    scales(v, m & (v.Z < 40), 80 - v.Z, np.arctan2(v.X, v.Y + 4) * 12 + 90, 5.4, 6.2); ridge = m & (np.abs(v.X) < 2.2) & (v.Z > 20) & (v.Y > 5); v.nudge(ridge, 1)
    for z, h in ((24, 5), (31, 4.4), (38, 4), (45, 3.4)): spike(v, (0, 13 - (z - 14) * .09, z), (0, 15.6 + h - (z - 14) * .1, z - 6), 2.3, H, bias=.0)
    for s in (1, -1):
        v.clay(v.ell((s * 6.2, 8.2, 53), (4., 3.8, 5.)), C, bias=.14); v.cut(v.ell((s * 6.6, 8.4, 58), (2., 1.9, 3.2)))          # 콧방울
        v.put(v.ell((s * 6.6, 8., 55.4), (1.9, 1.8, 1.6)) & v.on, [0x0a0505]); lip = v.cap((s * 9.8, -1.6, 20), (s * 7.6, -2., 50), 2.5, 2.2); v.clay(lip, C, bias=.20, deep=1.1)
        v.put(v.ell((s * 10.4, 9., 24), (4., 4.6, 8.6)), [0x070505]); q = (v.Y - 9.) + .40 * (v.Z - 24.); v.put(v.ell((s * 12.4, 9., 24.4), (2.9, 5, 6.8)) & (np.abs(q) < 2.1), eye, glow=1.)          # 사납게 치켜뜬 눈
        v.put(v.ell((s * 14.6, 8.6, 25.2), (1.5, 2.6, 1.1)) & v.on, [0x0a0505]); v.clay(v.line([(s * 4, 9.4, 37), (s * 9.5, 13.2, 29), (s * 14.5, 17.6, 15), (s * 18, 23, 4)], 4.4, 1.6), C, bias=.16, deep=1.2)          # 눈두덩
        for i, (y, z, L) in enumerate(((19, 8, 25), (15, 2, 30), (9, -3, 32), (2, -2, 30), (-5, 0, 25))): tuft(v, (s * 13, y, z), (s * (19 + 2.4 * i), y + 10 - 4.4 * i, z - L), 4.2, H, (s * 4, 2, 0), 1.5, tip=H[2:], glow=.25, bias=-.06)          # 볼의 갈기
        v.clay(v.line([(s * 7, 16, 6), (s * 10.5, 24, -2), (s * 15, 29.5, -14), (s * 18, 34, -28), (s * 17, 41, -40), (s * 13, 50, -47)], 4.6, .9), HORN, bias=.02, deep=1.2); v.clay(v.line([(s * 12.5, 26.5, -7), (s * 17, 35, -5), (s * 18, 44, -10)], 3.2, .7), HORN, bias=.05, deep=1.2); v.clay(v.line([(s * 17.4, 32, -24), (s * 25, 36, -29), (s * 29, 43, -38)], 2.8, .7), HORN, bias=.05, deep=1.2)          # 사슴뿔
        for z, L in ((49, 11), (43, 5.), (37.5, 6.5), (32, 5.), (26.5, 6.), (21, 4.)): tooth(v, (s * (7.4 + (50 - z) * .07), -2.6, z), (s * (7.8 + (50 - z) * .07), -3.4 - L, z + 1.), 1.9 if L < 9 else 2.6, IVORY, .5)
    for x, y, z, L in ((0, 17, 4, 34), (5, 16, -2, 36), (-5, 16, -2, 36), (9, 12, -6, 34), (-9, 12, -6, 34)): tuft(v, (x, y, z), (x * 2., y + 13 - abs(x) * .8, z - L), 4.6, H, (0, 5, 0), 1.6, tip=H[2:], glow=.25, bias=-.06)
    v.put(v.box(-8, 8, -5, -2.4, 15, 46) & v.on, GUM[:2]); P['head'] = v
    v = Vox((-20, -34, -8), (20, 8, 50), 5); m = (v.cap((0, -3, 0), (0, -4.6, 33), 10.5, 7.4) | v.ell((0, -4, 2), (12, 7, 8))) & (v.Y < .2); v.clay(m, C, bias=-.02, deep=1.1, blot=.10); v.clay(m & (v.Y < -7), B, bias=.0, only=True); v.put(m & (v.Y > -1.2), GUM); v.clay(v.cap((0, .4, 4), (0, .8, 30), 4.4, 3.) & (v.Y < 3.4), GUM[1:] + [0xe0746a], bias=.12)          # 아래턱과 혀 (원점: 턱 관절)
    for s in (1, -1):
        for z, L in ((36, 8), (30, 4.4), (24, 5.4), (18, 4.2), (12, 4.6)): tooth(v, (s * (6.4 + (36 - z) * .09), -1.4, z), (s * (6.9 + (36 - z) * .09), L, z + .8), 1.7 if L < 8 else 2.2, IVORY, .5)
        tuft(v, (s * 9, -7, 6), (s * 15, -20, -6), 3.6, H, (s * 2, 0, 0), tip=H[2:], glow=.2)
    for x, L in ((0, 25), (3.4, 20), (-3.4, 20)): tuft(v, (x, -9, 30), (x * 1.8, -9 - L, 20), 3.2, H, (0, 0, 5), tip=H[2:], glow=.25)
    P['jaw'] = v
    def body(fin):          # 몸의 한 토막 (원점: 가운데). 등은 비늘, 배는 넓은 비늘판
        v = Vox((-17, -17, -14), (17, 31, 14), 9); r = np.hypot(v.X, v.Y); m = (r < 13.6) & (np.abs(v.Z) < 10.4); a = np.arctan2(v.X, v.Y); v.clay(m, C, bias=.04, deep=1.25, blot=.10); scales(v, m, 52 - v.Z, a * 13 + 400, 6.93, 7.4, dark=-2); low = m & (np.abs(a) > 2.32); v.clay(low, B, bias=.02, deep=1.0, only=True); v.nudge(low & ((v.Z + 52) % 6.93 < 1.3), -2); v.nudge(low & ((v.Z + 52) % 6.93 > 5.4), 1); v.clay(m & (np.abs(np.abs(a) - 2.28) < .10), C, bias=-.30, only=True)
        if fin:
            for z, h, k in ((4, 15, 1.), (-4, 11, .8)): tuft(v, (0, 11.5, z), (0, 13 + h, z - 12), 4.2 * k, H, (0, 2, 0), tip=H[2:], glow=.3, bias=-.05)
        return v
    P['seg'] = body(0); P['fin'] = body(1)
    v = Vox((-16, -46, -24), (16, 12, 30), 7); up = v.ell((0, -6, -1), (8.4, 12.5, 9.6)); low = v.line([(0, -14, -4), (1, -22, -5), (0, -30, 4)], 6.2, 4.); foot = v.ell((0, -32, 7), (6.8, 4.4, 7.4)); m = up | low | foot; v.clay(m, C, bias=.06, deep=1.2, blot=.10); scales(v, m, 60 - v.Y, np.arctan2(v.X, v.Z) * 8 + 90, 5., 5.6)          # 다리 (원점: 어깨)
    for x, a in ((-5.4, -.42), (0, 0), (5.4, .42)): b = (x + sin(a) * 9, -34.4, 12 + cos(a) * 9); v.clay(v.cap((x, -32, 9), b, 3.1, 2.4), C, bias=.12); tooth(v, b, (b[0] + sin(a) * 5, -42.5, b[2] + 6), 2.3, CLAW, .4)
    v.clay(v.cap((0, -32, 3), (0, -34.5, -5), 2.8, 2.2), C, bias=.06); tooth(v, (0, -34.5, -5), (0, -42, -9), 2.1, CLAW, .4)
    for y, z, L in ((-14, -6, 17), (-19, -8, 14), (-8, -7, 15)): tuft(v, (0, y, z), (0, y + 7, z - L), 3.6, H, (0, 2, 0), tip=H[2:], glow=.25)
    P['leg'] = v
    v = Vox((-20, -14, -70), (20, 26, 8), 9); m = v.cap((0, 0, 3), (0, 1, -22), 8.6, 4.2); v.clay(m, C, bias=.04, deep=1.2); scales(v, m, 60 - v.Z, np.arctan2(v.X, v.Y) * 8 + 90, 6., 6.)          # 꼬리 끝 (원점: 앞쪽)
    for x, y, L in ((0, 12, 46), (7, 7, 40), (-7, 7, 40), (12, 1, 32), (-12, 1, 32), (0, -3, 38)): tuft(v, (x * .3, 1, -15), (x * 1.3, y, -15 - L), 5., H, (x * .2, 2, 0), 1.4, tip=H[1:], glow=.35, bias=-.05)
    P['tip'] = v
    v = Vox((-4, -4, -5), (4, 4, 34), 3); v.clay(v.cap((0, 0, -2), (0, 0, 31), 1.9, 1.3), H, bias=.14, deep=.9); P['whisk'] = v; return P          # 수염 한 마디 (원점: 밑동, +z 로 뻗는다)
def cheong(): return dragon(JADE, MINT, LEAFY, [0xeaff7a, 0xffffe0])
def hwang(): return dragon(OCHRE, FLAX, SAND, [0xff5a1c, 0xffd05a])

# ================================================================ 백호
FUR = [0x343e54, 0x59667f, 0x8593ab, 0xb0bccd, 0xd0d9e6, 0xe8eef7]; INK = [0x080a12, 0x10131f, 0x1d2233, 0x323a52]; STEEL = [0x1c2434, 0x3d4b66, 0x7b8daa, 0xc2d0e2, 0xffffff]; NOSE = [0x20141a, 0x4a2c34, 0x7a4c52]
def coat(v, m, u, w, k=11., share=.30, seed=0., wave=5.):
    """줄무늬: u 는 줄이 늘어서는 쪽, w 는 줄이 뻗는 쪽. 끝으로 갈수록 가늘어진다"""
    b = np.floor(u / k + .5); d = np.abs(u / k + .5 - b - .5 + .16 * sin(w / wave + b * 2.1 + seed)) ; gap = hsh(b, np.floor(w / 13 + b * .37), seed) < .20; v.clay(m & (d < share * .5 * (1 - .5 * hsh(b, seed, 2.))) & ~gap, INK, bias=.10, deep=.8, only=True)
def fang(v, a, b, r, **k): return tooth(v, a, b, r, [0x8a93a8, 0xc4ccdb, 0xeef3fb, 0xffffff], .4, **k)
def baekho():
    P = {}
    v = Vox((-34, -38, -34), (34, 54, 46), 5); m = v.ell((0, -3, 2), (23, 26.5, 25), 2.2) | v.ell((15, 6, 6), (13, 21, 17)) | v.ell((-15, 6, 6), (13, 21, 17)) | v.cap((0, 10, 14), (0, 18, 34), 20, 16.5); v.clay(m, FUR, bias=.0, deep=1.2, blot=.14); coat(v, m & (v.Y > -18), v.Z + 60, v.Y, 10.5, .46, 1.)          # 앞몸 (원점: 가슴 가운데)
    for i, a in enumerate(np.linspace(-2.6, 2.6, 17)): x, y = sin(a) * 17, 14 + cos(a) * 15; tuft(v, (x, y, 30), (x * 1.5, y + cos(a) * 7 - 3, 30 - 25 - 6 * (i % 2)), 5.4, FUR, (0, 0, 0), bias=-.02)
    for s in (1, -1):
        for i, (y, z, L) in enumerate(((22, 6, 25), (17, -2, 23), (11, -6, 19))): tuft(v, (s * (15 + i * 3), y, z), (s * (20 + i * 4), y + 19 - 5 * i, z - L), 4.4, STEEL[1:], (0, 3, 0), 1.2, tip=[0x7fc4ee, 0xbfe9ff, 0xffffff], glow=.6)          # 목의 갈기
    for x in (-8, 0, 8): tuft(v, (x, -14, 20), (x * 1.2, -27, 12), 4.6, FUR, (0, 0, 3), bias=.08)
    P['chest'] = v
    v = Vox((-28, -34, -46), (28, 30, 18), 7); m = v.ell((0, -3, -6), (19.5, 21.5, 24), 2.2) | v.ell((12, -2, -22), (12.5, 20, 17)) | v.ell((-12, -2, -22), (12.5, 20, 17)) | v.ell((0, 2, -24), (15, 16, 16)); v.clay(m, FUR, bias=.0, deep=1.2, blot=.14); coat(v, m & (v.Y > -16), v.Z + 90, v.Y, 10.5, .46, 2.); P['hip'] = v          # 뒷몸 (원점: 허리)
    v = Vox((-32, -24, -26), (32, 32, 40), 5); m = v.ell((0, 4, 4), (17, 15, 15), 2.2) | v.ell((0, -3.4, 21), (10.6, 8., 9.6), 2.3) | v.cap((0, 7.4, 12), (0, 2.4, 25), 7.4, 5.4) | v.ell((10, -4, 9), (9, 9, 9)) | v.ell((-10, -4, 9), (9, 9, 9)); m &= ~((v.Y < -6.4) & (v.Z > 11)); v.clay(m, FUR, bias=.02, deep=1.25, blot=.12)          # 머리 (원점: 목 끝)
    for s in (1, -1):
        for y, z, L, d in ((4, 2, 15, 2), (-3, 3, 18, -3), (-10, 4, 16, -8)): tuft(v, (s * 15, y, z), (s * (17 + L * .5), y + d, z - L), 5.4, FUR, (s * 2, 0, 0), bias=.05)          # 볼의 털
        e = v.ell((s * 13.4, 18., -1), (6.6, 7.6, 3.6)); v.clay(e, FUR, bias=.02); v.clay(v.ell((s * 13.4, 18., 1.6), (4.2, 5., 2.4)) & e, INK, bias=.12, only=True); v.clay(e & (v.Y > 22.4), INK, bias=.10, only=True)
        v.put(v.ell((s * 8.8, 4.8, 16.6), (6.4, 4.4, 4.2)), [0x0a0c16]); q = (v.Y - 4.6) - s * .46 * (v.X - s * 9.); v.put(v.ell((s * 9., 4.6, 18.4), (5., 4.4, 3.4)) & (np.abs(q) < 1.25), [0x8fdcff, 0xf0fcff], glow=1.)
        v.clay(v.line([(s * 2.6, 5.4, 23.4), (s * 8.6, 8.6, 20), (s * 15.6, 14.6, 10)], 3.2, 2.2), FUR, bias=.10, deep=1.3); v.clay(v.line([(s * 4.6, 8.8, 22), (s * 10, 12., 17.4), (s * 15.6, 17.4, 8)], 1.5, 1.) & v.on, INK, bias=.05, only=True)          # 치켜 올라간 눈두덩
        for y, z in ((1, 15), (-4, 13), (-9, 11)): v.clay(v.cap((s * 11, y, z + 4), (s * 20, y + 3, z - 7), 1.5, 1.) & v.on, INK, bias=.05, only=True)          # 볼의 줄무늬
        for z in (23.5, 27.): v.dot(s * 8.6 if s > 0 else -9.6, -3.4, z, 0x10131f)
        fang(v, (s * 6.2, -5.6, 27.4), (s * 6.4, -17., 28.6), 2.5); fang(v, (s * 2.1, -6, 30), (s * 2.1, -9., 30.4), 1.2); fang(v, (s * 8.4, -5.6, 21), (s * 8.6, -10, 21.4), 1.7); fang(v, (s * 8.8, -5.4, 16), (s * 9, -8.8, 16.2), 1.5)
        for y, a in ((-1.4, .22), (-3.2, .02), (-5., -.18)): v.put(v.cap((s * 9., y, 25), (s * 26, y + 17 * a, 17), .62, .4), [0xf8fbff])
    v.clay(v.ell((0, 1.8, 30), (4.2, 2.7, 3.)), NOSE, bias=.10); v.nudge(m & (np.abs(v.X) < .9) & (v.Z > 22) & (v.Y < 0), -2); cr = m & v.shell() & (v.Y > 9) & (v.Z > 2); X = np.abs(v.X)
    wang = (X < 6.4) & ((np.abs(v.Y - 11.4) < .95) | (np.abs(v.Y - 14.6) < .95) | (np.abs(v.Y - 17.6) < .95)) | (X < 1.) & (np.abs(v.Y - 14.5) < 3.6); v.clay(cr & wang, INK, bias=.05, only=True); coat(v, m & (v.Z < 1) & (v.Y > -4), v.Z + 60, v.Y + v.X * .2, 8.4, .46, 4.)          # 이마의 王
    v.put(v.box(-9, 9, -7.6, -6.2, 11, 31) & v.on, [0x2a0c12, 0x4a161c]); P['head'] = v
    v = Vox((-16, -18, -6), (16, 10, 30), 5); m = (v.cap((0, -4, 2), (0, -4.6, 19), 8.4, 6.2) | v.ell((0, -6, 2), (10, 6.4, 7))) & (v.Y < -.6); v.clay(m, FUR, bias=.02, deep=1.1); v.put(m & (v.Y > -2), [0x3a1016, 0x7a2a30]); v.clay(v.cap((0, -.6, 4), (0, -.4, 18), 4., 3.) & (v.Y < 1.6), [0x8a3038, 0xb44c50, 0xd87a78], bias=.1)          # 아래턱 (원점: 턱 관절)
    for s in (1, -1): fang(v, (s * 5., -1.6, 21), (s * 5.2, 7.4, 22), 2.1); fang(v, (s * 1.8, -1.6, 23.4), (s * 1.8, 1.2, 23.8), 1.1); fang(v, (s * 6.6, -1.6, 15), (s * 6.8, 2.6, 15.2), 1.5); tuft(v, (s * 6, -8, 8), (s * 9, -17, -2), 3.6, FUR, bias=.02)
    tuft(v, (0, -8, 16), (0, -17, 8), 3.6, FUR, bias=.04); P['jaw'] = v
    v = Vox((-14, -38, -14), (14, 16, 14), 5); m = v.ell((0, -2, 0), (11.4, 16, 13)) | v.cap((0, -8, -1), (0, -28, -2), 9.8, 7.6); v.clay(m, FUR, bias=.0, deep=1.2, blot=.12); coat(v, m, v.Y + 90, v.X + v.Z, 7.6, .46, 5., 6.); P['armU'] = v          # 앞다리 위 (원점: 어깨)
    def paw(v, y, z, r):
        m = v.ell((0, y, z), (r, 5.6, r * 1.24), 2.3); v.clay(m, FUR, bias=.14, deep=1.2)
        for x in (-6.6, -2.2, 2.2, 6.6): v.clay(v.ell((x, y - .8, z + r * .92), (2.7, 3.7, 3.9)), FUR, bias=.10); v.clay(v.line([(x, y + .8, z + r * 1.1), (x * 1.1, y + .2, z + r * 1.1 + 7), (x * 1.16, y - 4.8, z + r * 1.1 + 12)], 2., .5), STEEL, bias=.02, deep=1.25, gloss=1)
    v = Vox((-14, -34, -12), (14, 8, 34), 7); m = v.cap((0, 0, 0), (0, -21, 2), 8., 6.8); v.clay(m, FUR, bias=-.02, deep=1.2, blot=.12); coat(v, m, v.Y + 90, v.X + v.Z, 7., .46, 6., 6.); paw(v, -25, 6, 10.); P['armD'] = v          # 앞다리 아래와 발 (원점: 팔꿈치)
    v = Vox((-15, -34, -16), (15, 16, 24), 5); m = v.ell((0, -2, 2), (11, 17, 14)) | v.cap((0, -8, 4), (0, -25, 9), 10, 7.4); v.clay(m, FUR, bias=.0, deep=1.2, blot=.12); coat(v, m, v.Y + 90, v.X + v.Z, 7.6, .46, 7., 6.); P['legU'] = v          # 뒷다리 위 (원점: 엉덩이)
    v = Vox((-14, -40, -24), (14, 8, 22), 7); m = v.line([(0, 0, 0), (0, -12, -11), (0, -28, -6)], 6.8, 5.4); v.clay(m, FUR, bias=-.02, deep=1.2, blot=.12); coat(v, m, v.Y + 90, v.X + v.Z, 7., .46, 8., 6.); paw(v, -30, -2, 9.4); P['legD'] = v          # 뒷다리 아래와 발 (원점: 무릎)
    for i, (r0, r1) in enumerate(((5.2, 4.7), (4.7, 4.3), (4.3, 2.6))): v = Vox((-10, -10, -28 if i < 2 else -46), (10, 12, 7), 3 + i); m = v.cap((0, 0, 0), (0, 0, -20 if i < 2 else -22), r0, r1); v.clay(m, FUR, bias=.0, deep=1.2); v.clay(m & ((v.Z + 60) % 9. < 4.2) if i < 2 else m & ((v.Z > -9) & (v.Z < -5) | (v.Z < -13)), INK, bias=.10, only=True); P[f'tail{i}'] = v
    for x, y, L in ((0, 5, 21), (4, 0, 17), (-4, 0, 17), (0, -4, 15)): tuft(v, (x * .2, 0, -18), (x * 1.4, y, -19 - L), 3.6, STEEL[1:], (x * .2, 1, 0), 1., tip=[0x7fc4ee, 0xbfe9ff, 0xffffff], glow=.6)
    return P

# ================================================================ 현무
SHELL = [0x04070f, 0x0a1120, 0x121f38, 0x1d3152, 0x2c4a73, 0x45699a, 0x7296c2]; HIDE = [0x071317, 0x0e2429, 0x183a3f, 0x275757, 0x3d7a73, 0x66a394, 0xa4d2bc]; ASP = [0x040c1a, 0x0a1b34, 0x123158, 0x1c5088, 0x3580bc, 0x6cb8e4, 0xc2ecff]; PALE = [0x4f7f92, 0x86b3bd, 0xbfdcd8, 0xeefaf0]
def hyeonmu():
    P = {}; v = Vox((-72, -18, -80), (72, 58, 82), 7); R = (np.abs(v.X / 64) ** 2.25 + np.abs(v.Z / 72) ** 2.25) ** (1 / 2.25); dome = 46 * np.clip(1 - R ** 2.5, 0, 1) ** .72          # 등껍질 (원점: 배 가운데)
    mid = [(0, z) for z in (-50, -25, 0, 25, 50)]; side = [(s * 33, z) for s in (1, -1) for z in (-41, -14, 14, 41)]; rim = [(sin(a) * 60, cos(a) * 68) for a in (np.arange(24) + .5) * 2 * pi / 24]; one = np.full(v.n[::2], 1e9); two = one.copy(); who = np.zeros(v.n[::2], int); x, z = v.X[:, 0], v.Z[:, 0]
    for i, (cx, cz) in enumerate(mid + side + rim): k = 1. if i < 13 else .82; d = np.maximum(np.abs(x - cx) * .86 + np.abs(z - cz) * .52, np.abs(z - cz) * 1.02) * k + (0 if i < 13 else 3); two = np.where(d < one, one, np.minimum(two, d)); who = np.where(d < one, i, who); one = np.minimum(one, d)
    gap = (two - one)[:, None]; r = one[:, None]; big = (who < 13)[:, None]; top = dome + np.where(big, 5.4, 2.6) * np.clip(1 - (r / np.where(big, 17., 12.)) ** 2, 0, 1) - 3.2 * (gap < 3.); m = (R < 1) & (v.Y > -6) & (v.Y < top); ring = (r + 1.2 * v.soft) % 4.4 < 1.15
    v.clay(m, SHELL, bias=.10, deep=1.25, blot=.10); v.nudge(m & ring & (gap >= 3), -1); v.nudge(m & (r < 4.2) & (gap > 3), 1); crack = m & (gap < 2.1) & (R < .97); v.put(crack, [0x1a86d8, 0x46c2ff, 0xc4f4ff], glow=.85); v.clay(m & (gap >= 2.1) & (gap < 3.3), SHELL, bias=-.45, only=True)
    for cx, cz in mid: spike(v, (cx, 43 - abs(cz) * .16 - (abs(cz) > 40) * 12, cz), (cx, 56 - abs(cz) * .20 - (abs(cz) > 40) * 13, cz - 7), 5.2, SHELL, bias=.22)
    for cx, cz in side: spike(v, (cx * .98, 31 - abs(cz) * .22, cz), (cx * 1.16, 40 - abs(cz) * .25, cz - 4), 4.2, SHELL, bias=.22)
    for i, (cx, cz) in enumerate(rim): spike(v, (cx * .92, 0, cz * .92), (cx * 1.12, 2.5, cz * 1.12), 5.4, SHELL, bias=.16)
    belly = ((v.X / 56) ** 2 + (v.Z / 64) ** 2 < 1) & (v.Y <= -4) & (v.Y > -12); v.clay(belly, HIDE, bias=.0); v.nudge(belly & ((np.abs(v.X) < 1.2) | ((v.Z + 84) % 21 < 1.6)), -2); P['shell'] = v
    v = Vox((-26, -30, -14), (26, 44, 62), 5); neck = v.line([(0, 0, -6), (0, 2, 8), (0, 8, 20)], 13.5, 11.); m = neck | v.ell((0, 12, 30), (14, 12, 14), 2.2) | v.cap((0, 12, 32), (0, 8.4, 46), 11, 7.4); m &= ~((v.Y < 4.6) & (v.Z > 30)); v.clay(m, HIDE, bias=.04, deep=1.2, blot=.12); scales(v, m, 90 - v.Z + v.Y * .3, np.arctan2(v.X, v.Y - 6) * 12 + 90, 6., 6.6)          # 목과 머리 (원점: 목 밑동)
    under = neck & (v.Y < -3 + .30 * np.maximum(0, v.Z)); v.clay(under, PALE, bias=-.10, deep=1.1, only=True); v.nudge(under & ((v.Z + 60) % 5.4 < 1.2), -1); v.clay(v.line([(0, 12.4, 47), (0, 8, 53), (0, .6, 54)], 6.4, 1.4), HORN, bias=-.10, deep=1.2)          # 갈고리 부리
    for s in (1, -1):
        v.put(v.ell((s * 11.6, 15., 37), (3.6, 4.2, 6.2)), [0x04080c]); q = (v.Y - 14.6) + .36 * (v.Z - 37); v.put(v.ell((s * 13., 14.6, 37.4), (2.4, 4, 5)) & (np.abs(q) < 1.7), [0x54d6ff, 0xe6fcff], glow=1.); v.clay(v.line([(s * 3, 16.4, 48), (s * 10.5, 19.6, 40), (s * 15, 23.6, 28)], 3.6, 2.2), HIDE, bias=.18, deep=1.2)
        v.clay(v.line([(s * 8, 22, 28), (s * 11, 31, 20), (s * 11, 39, 8)], 3.9, .9), HORN, bias=.0, deep=1.2)
        for y, z, L in ((16, 20, 20), (9, 17, 22), (2, 17, 19)): tuft(v, (s * 12.5, y, z), (s * 20, y + 3, z - L), 4., ASP, (s * 2, 0, 0), tip=ASP[3:], glow=.25)
        for z, L in ((45, 7), (39, 4.6), (33.5, 4.6)): tooth(v, (s * (6.6 + (45 - z) * .25), 5.4, z), (s * (7 + (45 - z) * .25), 5 - L, z + .6), 1.9, IVORY, .45)
    v.put(v.box(-10, 10, 3.6, 5.4, 30, 47) & v.on, GUM[:2]); P['head'] = v
    v = Vox((-16, -16, -6), (16, 10, 26), 5); m = (v.cap((0, -4, 0), (0, -3.4, 18), 9.4, 6.4) | v.ell((0, -4, 2), (11, 6.4, 7))) & (v.Y < .2); v.clay(m, HIDE, bias=.0, deep=1.1); v.clay(m & (v.Y < -6), PALE, bias=-.1, only=True); v.put(m & (v.Y > -1.2), GUM); P['jaw'] = v          # 아래턱 (원점: 턱 관절)
    for s in (1, -1):
        for z, L in ((18, 5.4), (12, 3.8)): tooth(v, (s * 5.6, -1.4, z), (s * 6, L, z + .4), 1.7, IVORY, .45)
    for x, L in ((0, 12), (3, 9), (-3, 9)): tuft(v, (x, -7, 15), (x * 1.6, -5 - L, 8), 2.8, ASP, tip=ASP[3:], glow=.25)
    v = Vox((-20, -40, -20), (20, 14, 28), 7); m = v.line([(0, 2, 0), (1, -12, 2), (0, -27, 1)], 14.5, 11.5) | v.ell((0, -31, 4), (13, 6.4, 14), 2.4); v.clay(m, HIDE, bias=.06, deep=1.2, blot=.12); scales(v, m, 90 - v.Y, np.arctan2(v.X, v.Z) * 13 + 90, 7.4, 8.); v.cut(v.Y < -37)          # 다리 (원점: 어깨)
    for x in (-8, -2.7, 2.7, 8): v.clay(v.line([(x, -31, 15), (x * 1.1, -32.6, 20), (x * 1.14, -36.4, 24)], 3., .8), CLAW, bias=.06, deep=1.2)
    P['leg'] = v
    v = Vox((-10, -10, -9), (10, 10, 9), 9); rr = np.hypot(v.X, v.Y); m = (rr < 7.8) & (np.abs(v.Z) < 7.2); a = np.arctan2(v.X, v.Y); v.clay(m, ASP, bias=.04, deep=1.25, blot=.10); scales(v, m, 53 - v.Z, a * 7.8 + 200, 4.8, 5.45); dia = m & (np.abs(a) < .62) & (np.abs(v.Z) + np.abs(a) * 7.8 < 4.6); v.clay(dia, ASP[3:], bias=.20, only=True); low = m & (np.abs(a) > 2.25); v.clay(low, PALE, bias=.0, only=True); v.nudge(low & ((v.Z + 53) % 4.8 < 1.1), -2); P['seg'] = v          # 뱀 몸의 한 토막
    v = Vox((-18, -14, -18), (18, 16, 34), 5); m = v.ell((0, 1, 2), (10.6, 7.4, 13), 2.2) | v.ell((0, .4, 14), (7.6, 5.4, 11), 2.2); m &= ~((v.Y < -1.6) & (v.Z > 4)); v.clay(m, ASP, bias=.08, deep=1.25, blot=.10); scales(v, m, 60 - v.Z, v.X * 1.1 + 60, 5., 5.4)          # 뱀의 머리 (원점: 목 끝)
    hood = (np.abs(v.X) < 15.5 * np.clip(1 - ((v.Z + 6) / 11.5) ** 2, 0, 1) ** .5) & (np.abs(v.Y - 0.) < 2.4); v.clay(hood & ~m, ASP, bias=.0, deep=1.1); v.nudge(hood & (np.abs(v.X) > 11), -1)
    for s in (1, -1):
        v.put(v.ell((s * 7.2, 3.4, 10.), (2.6, 2.6, 4.4)), [0x03070e]); q = (v.Y - 3.4) + .34 * (v.Z - 10.); v.put(v.ell((s * 8.2, 3.4, 10.4), (2., 3, 3.8)) & (np.abs(q) < 1.3), [0xffb23e, 0xfff0a8], glow=1.); v.clay(v.cap((s * 3.4, 5.6, 17), (s * 9.4, 8., 3), 2.3, 1.6), ASP, bias=.20); tooth(v, (s * 4.4, -1., 20), (s * 4.6, -11, 20.6), 1.8, IVORY, .35)
    v.put(v.box(-7, 7, -2.6, -1.4, 4, 24) & v.on, GUM[:2]); P['snake'] = v
    v = Vox((-10, -10, -4), (10, 6, 26), 5); m = (v.cap((0, -2.4, 0), (0, -2, 17), 6.2, 4.) | v.ell((0, -2.4, 1), (7.4, 4.4, 5))) & (v.Y < .2); v.clay(m, ASP, bias=.0, deep=1.1); v.clay(m & (v.Y < -3.4), PALE, bias=.0, only=True); v.put(m & (v.Y > -1.2), GUM[1:]); v.put(v.cap((0, .2, 10), (0, 1.6, 21), .8, .7) | v.cap((0, 1.6, 21), (2.2, 2.4, 25), .7, .5) | v.cap((0, 1.6, 21), (-2.2, 2.4, 25), .7, .5), [0xff5a70]); P['gape'] = v; return P          # 뱀의 아래턱과 혀
WHO = ['jujak', 'cheong', 'hwang', 'baekho', 'hyeonmu']
