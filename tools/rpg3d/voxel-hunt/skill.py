"""스킬트리의 그림 마흔한 개를 복셀로 빚는다. python3 skill.py [이름 …] → rpg3d/voxel/hunt/item/sk-*.webp, tr-*.webp, m-tree.webp

빚는 법과 찍는 법은 icon.py 와 같다. 이름은 tree.js 의 마디를 따른다: sk-가지(주력), sk-가지-0~2(변형), sk-가지-l(가지 패시브), sk-가지-t(핵심), tr-줄기(누구나 찍는 패시브).
가지마다 빛깔이 하나다: 회오리 흰 바람, 태산 호박빛 금, 검풍 옥빛, 질풍 금빛, 혈검 핏빛. 모두 쇠 양손검을 쓴다(컨셉: 사나운 요괴와 싸우는 어두운 설화)."""
import sys
from icon import *
from icon import ALL as _ALL
WIND = [0x2f79a8, 0x5db4dc, 0xa4e2f4, 0xf2feff]; AMBER = [0xc8600c, 0xff9a20, 0xffcf58, 0xfff3c0]; JADE = [0x0d8273, 0x22c29c, 0x78eecb, 0xeafff7]; FAST = [0xe08a10, 0xffbe1e, 0xffe058, 0xfffad0]; GORE = [0x6c0815, 0xae1020, 0xe52c34, 0xff9080]; ROCK = [0x2c2428, 0x42363a, 0x5d4f50, 0x7e6e6c, 0xa4948e]; EARTH = [0x33241f, 0x4a342b, 0x644738, 0x805d49]; GHOST = [0x0f8f96, 0x2cc8c4, 0x86f0e4, 0xeafffa]
PI = np.pi
def great(v, x, y, a, z=0., long=14., cols=None, w0=3.0):
    """쇠 양손검: (x, y) 는 코등이 자리, a 는 칼끝이 누운 각"""
    w = tilt(v, x, y, a, z); half = np.minimum(w0, (long + .6 - w.Y) * .72); b = (w.Y > 0) & (w.Y < long) & (abs(w.X) < half) & (abs(w.Z) < 1.6); C = cols or IRON[1:]; dye(w, b, (C, dict(bias=.10, blot=.05, gloss=.3))); v.tint(b & (abs(w.X) < .55) & (w.Y < long - 3.4), C[:2], grain=.2); v.tint(b & (w.X > .5) & (w.X < half - .9), C[2:4], grain=.2); v.tint(b & (abs(w.X) > half - 1), C[-2:], grain=.3)
    dye(w, (abs(w.Y + .9) < 1.25) & (abs(w.X) < 5.6) & (abs(w.Z) < 2.3), (GOLD[:4], dict(bias=.06)))
    for k in (-1, 1): dye(w, w.ell((k * 5.5, -.6, 0), (1.8, 1.9, 2.1)), (GOLD[1:], dict(bias=.08)))
    g = w.rod(-7.0, -2, 1.55, 1.55); dye(w, g, (GRIP, dict(bias=.05))); v.tint(g & (np.floor(w.Y + 40) % 2 == 0), GRIP[:2]); dye(w, w.ell((0, -8.2, 0), (2.2, 2.1, 2.2)), (GOLD[1:], dict(bias=.1))); return w
def lines(v, pts, r0, r1, cols, glow=.55, z=0., cap=1.):
    """점들을 이은 굵은 줄. 앞쪽 끝(마지막 점)으로 갈수록 밝고 굵기는 r0 에서 r1 로"""
    P = [np.array(list(p) + [z] * (3 - len(p)), float) for p in pts]; n = len(P) - 1; D = np.full(v.n, 9.); T = np.zeros(v.n)
    for i in range(n):
        a, b = P[i], P[i + 1]; d = b - a; L = max(1e-9, d @ d); u = np.clip(((v.X - a[0]) * d[0] + (v.Y - a[1]) * d[1] + (v.Z - a[2]) * d[2]) / L, 0, 1); q = np.sqrt((v.X - a[0] - u * d[0]) ** 2 + (v.Y - a[1] - u * d[1]) ** 2 + ((v.Z - a[2] - u * d[2]) * cap) ** 2); t = (i + u) / n; r = r0 + (r1 - r0) * t; e = q / np.maximum(r, .3); near = e < D; D = np.where(near, e, D); T = np.where(near, t, T)
    m = (D < 1) & ~v.on; k = len(cols); i = np.clip(((1 - D) * 1.5 + T * .9 - .25) / 1.5 * k, 0, k - 1).astype(int)
    for j in range(k): v.put(m & (i == j), cols[j], glow=glow)
    return m
def spin(R0, R1, a0, turns, n=40, x=0., y=0., flat=1.): t = np.linspace(0, 1, n); a = a0 + turns * 2 * PI * t; r = R0 + (R1 - R0) * t; return [(x + r[i] * np.cos(a[i]), y + r[i] * np.sin(a[i]) * flat) for i in range(n)]
def moon(v, x, y, a, R, r, cols, half=1.15, z=0., glow=.55):
    """a 쪽으로 날아가는 초승달"""
    w = tilt(v, x, y, a - PI / 2, z); return sweep(w, R, PI / 2 - half, PI / 2 + half, r, cols, glow=glow)
def head(v, x, y, a, s, cols, glow=.55, z=0.):
    """화살촉"""
    w = tilt(v, x, y, a - PI / 2, z); m = (w.Y > -.2) & (w.Y < 3.6 * s) & (abs(w.X) < (3.6 * s - w.Y) * .95) & (abs(w.Z) < 1.5) & ~v.on; v.put(m, cols, .2, glow=glow); return m
def spike(v, x, z, y, h, r, lean=0., cols=ROCK, hot=None, seed=3):
    """땅에서 솟은 바위"""
    t = np.clip((v.Y - y) / h, 0, 1); k = r * (1 - t) ** .8; m = (v.Y > y) & (v.Y < y + h) & (np.maximum(abs(v.X - x - lean * t * h), .5 * abs(v.X - x - lean * t * h) + .9 * abs(v.Z - z)) < k + .25); dye(v, m, (cols, dict(bias=.05, deep=1.25, blot=.12)))
    if hot is not None: v.put(m & (abs(v.X - x - lean * t * h - .7 * np.sin(v.Y * 1.1 + seed)) < .62) & (v.Z > z) & (t < .72), hot, .3, glow=.7)
    return m
def soil(v, y, rx, rz, cols=EARTH, deep=3.2, seed=0):
    """둥근 흙바닥 한 조각"""
    a = np.arctan2(v.Z, v.X); e = 1 + .07 * np.sin(a * 5 + seed) + .05 * np.sin(a * 9 + seed * 2); m = (v.Y < y) & (v.Y > y - deep) & (np.hypot(v.X / rx, v.Z / rz) < e * (1 - .22 * (y - v.Y) / deep)); dye(v, m, (cols, dict(bias=.04, blot=.16))); return m
def death(v, x, y, z, s, cols, eye, teeth=True):
    """사나운 해골: 눈구멍은 안쪽으로 내려 찢어지고, 그 속에서 작은 불빛이 샌다"""
    dye(v, v.ell((x, y + .6 * s, z), (4.3 * s, 3.9 * s, 3.9 * s), 2.3), (cols, dict(blot=.10, bias=.02))); dye(v, v.ell((x, y - 2.5 * s, z + .5 * s), (2.9 * s, 2.1 * s, 3.0 * s), 2.8), (cols[:-1], dict(blot=.08)))
    for k in (-1, 1):
        u, w = (v.X - x) * k - 1.95 * s, v.Y - y - .10 * s; f = v.on & (v.Z > z + 1.0 * s); v.put(f & (np.abs(u) < 1.5 * s) & (w < .42 * u + .85 * s) & (w > -1.15 * s + .25 * np.abs(u)), 0x120c10); v.put(f & (np.hypot(u + .25 * s, (w + .15 * s) * 1.1) < .58 * s), eye, .3, glow=.95); dye(v, v.cap((x + k * .9 * s, y + .75 * s, z + 3.5 * s), (x + k * 3.5 * s, y + 1.9 * s, z + 2.7 * s), .55 * s), (cols[1:], dict(bias=.06)))
    v.put(v.on & (v.Z > z + 1.6 * s) & (abs(v.X - x) < (.95 * s - (v.Y - y + 2.0 * s) * .75) * .8) & (v.Y < y - .95 * s) & (v.Y > y - 1.95 * s), 0x120c10)
    if teeth: q = v.on & (v.Z > z + 1.2 * s) & (abs(v.Y - y + 3.2 * s) < .72 * s) & (abs(v.X - x) < 2.2 * s); v.put(q, cols[-2:], .3); v.put(q & (np.floor((v.X - x) / (.62 * s) + 40) % 2 == 0) & (v.Y < y - 2.8 * s), 0x1c1216)
def drop(v, x, y, r, z=1., cols=GORE): blob(v, (x, y, z), r, [cols[0], cols[1], cols[2], cols[2], 0xffd0c4])
def bits(v, pts, cols, glow=.6):
    for x, y, r in pts: v.put(v.box(x - r, x + r, y - r, y + r, 0, 2 * r) & ~v.on, cols, .3, glow=glow)

# ---- 회오리: 몸을 감도는 흰 바람
@icon('sk-whirl', (.16, .18, 0), halo=.75)
def whirl():
    """회오리 베기: 곧게 세운 칼을 세 겹 바람이 감고 돈다"""
    v = grid(15, 16, 13, 201); great(v, 0, -3.4, 0, 0, 17.4)
    for y, R, r, s in ((-10.4, 6.2, 2.1, .2), (-3.0, 9.6, 2.7, 1.5), (5.4, 12.6, 3.2, 2.9)):
        for a0, a1 in ((.35 + s, 2.95 + s), (3.5 + s, 6.1 + s)): sweep(tilt(v, 0, y), R, a0, a1, r, WIND, tiltx=-1.02, glow=.5)
    return v
@icon('sk-whirl-0', (.12, .12, 0), halo=.75)
def whirl0():
    """빨아들이는 바람: 안으로 감겨 드는 소용돌이"""
    v = grid(15, 15, 5, 202); bulb(v, (0, 0, 0), 2.1, [0xa4e2f4, 0xf2feff], glow=.8)
    for k in range(3): lines(v, spin(13.2, 3.0, k * 2.094 + .3, .62), .8, 2.3, WIND, .55)
    return v
@icon('sk-whirl-1', (.14, .2, 0), halo=.7)
def whirl1():
    """몰아치는 바람: 깔때기처럼 선 회오리"""
    v = grid(15, 16, 13, 203)
    for i, (y, R) in enumerate(((-13, 2.6), (-8.6, 4.4), (-3.8, 6.6), (1.6, 9.0), (7.4, 11.6))):
        x = 1.5 * np.sin(i * 1.3 + .4)
        for a0, a1 in ((.2 + i * 1.1, 3.1 + i * 1.1), (3.34 + i * 1.1, 6.2 + i * 1.1)): sweep(tilt(v, x, y), R, a0, a1, 2.0 + .22 * i, WIND, tiltx=-1.08, glow=.5)
    bits(v, ((-11.6, -5, 1.1), (11.2, -9, 1.0), (-8.8, -11, .9)), [0xc8452a, 0xe07a2c], 0); return v
@icon('sk-whirl-2', (.14, .12, 0), halo=.6)
def whirl2():
    """흩날리는 칼날: 사방으로 튀는 비수 셋"""
    v = grid(15, 15, 5, 204)
    for k in range(3):
        a = k * 2.094 - .12; x, y = -np.sin(a), np.cos(a); w = tilt(v, x * 4.6, y * 4.6 - .8, a); half = np.where(w.Y < 2.2, 1.0 + w.Y * .8, 2.8 * np.clip((10.4 - w.Y) / 8.0, 0, 1) ** .8); m = (w.Y > 0) & (w.Y < 10.2) & (abs(w.X) < half) & (abs(w.Z) < 1.5); v.put(m, IRON[3:5], .3); v.tint(m & (w.X > .3), IRON[1:3], grain=.3); v.tint(m & (abs(w.X) < .55), IRON[5]); dye(w, w.rod(-4.0, .2, 1.1, 1.1), (GRIP, {})); dye(w, w.ell((0, .1, 0), (2.5, .9, 1.7)), (GOLD[1:4], {}))
        sweep(v, 12.2, a + 1.57 + .55, a + 1.57 + 1.55, 2.2, WIND, glow=.55)
    return v
def whirl2():
    """흩날리는 칼날: 사방으로 튀는 쇠 칼날 셋"""
    v = grid(15, 15, 5, 204)
    for k in range(3):
        a = k * 2.094 - .1; x, y = -np.sin(a), np.cos(a); w = tilt(v, x * 3.0, y * 3.0 - .6, a); half = np.where(w.Y < 3, 1.3 + w.Y * .5, 2.8 * np.clip((11.4 - w.Y) / 7.4, 0, 1)); m = (w.Y > 0) & (w.Y < 11.2) & (abs(w.X) < half) & (abs(w.Z) < 1.7); dye(w, m, (IRON[1:], dict(bias=.1, blot=.05))); v.tint(m & (w.X > .2), IRON[1:4]); v.tint(m & (abs(w.X) < .5), IRON[4:])
        b = a + 1.0; sweep(v, 11.6, b + 1.1, b + 2.2, 1.9, WIND, glow=.55)
    return v
@icon('sk-whirl-l', (.12, .5, 0), halo=.7)
def whirl_l():
    """넓은 바람: 바깥으로 퍼지는 고리"""
    v = grid(15, 15, 6, 205)
    for a0 in (.18, 1.75, 3.32, 4.89): sweep(v, 6.6, a0, a0 + 1.22, 2.2, WIND, glow=.55)
    for k in range(4): a = k * PI / 2 + PI / 4 + .78; head(v, 9.0 * np.cos(a), 9.0 * np.sin(a), a, 1.45, WIND[2:])
    bulb(v, (0, 0, 0), 2.6, [0x5db4dc, 0xa4e2f4, 0xf2feff], glow=.6); return v
@icon('sk-whirl-t', (.1, .08, 0), halo=.85)
def whirl_t():
    """태풍의 눈: 소용돌이 한가운데에서 뜬 눈"""
    v = grid(15, 15, 6, 206); e = (abs(v.Y) < 5.4 * (1 - np.abs(v.X / 9.6) ** 1.9)) & (abs(v.X) < 9.6) & (abs(v.Z) < 2.2); v.put(e, [0xd8f6ff, 0xf6ffff], .3, glow=.35); d = np.hypot(v.X, v.Y); v.tint(e & (d < 4.2), [0x1c6fb0, 0x2f93d8], glow=.5); v.tint(e & (d < 2.2), 0x0a1626); front(v, (abs(v.X + 1.5) < .9) & (abs(v.Y - 1.6) < .9), 0xffffff)
    for a0, a1 in ((.25, 2.9), (3.39, 6.04)): sweep(v, 12.4, a0, a1, 2.9, WIND, glow=.55)
    return v

# ---- 태산: 땅을 깨는 무거운 힘. 금 사이로 호박빛이 샌다
@icon('sk-quake', (.22, .26, 0), halo=.8)
def quake():
    """태산 내려찍기: 땅에 박힌 칼과 솟는 바위"""
    v = grid(15, 16, 9, 211); great(v, 0, 5.2, PI, 1.4, 14.2); soil(v, -9.6, 14, 8, deep=4.6)
    for x, z, h, r, l in ((-9.6, 0, 12.5, 3.6, -.22), (9.4, .4, 14, 3.8, .2), (-5.2, 3.6, 7.5, 2.8, -.2), (5.4, 4.2, 6.6, 2.7, .22), (-12.6, 3, 6, 2.2, -.3), (12.6, 3.6, 6.4, 2.2, .3)): spike(v, x, z, -10.4, h, r, l, hot=AMBER[1:3], seed=x)
    top = v.on & (v.Y > -10.7) & (v.Y < -9.4); a = np.arctan2(v.Z - 1.4, v.X); r = np.hypot(v.X, v.Z - 1.4); q = np.abs(((a + .22 * np.sin(r * 1.1)) / 6.2832 * 7) % 1 - .5) * r; v.tint(top & (q < .62), AMBER[1:], glow=.8); bits(v, ((-4.4, 2.4, 1.0), (4.8, 3.6, 1.1), (-8.2, 6.8, .9)), ROCK[2:], 0); return v
@icon('sk-quake-0', (.5, .62, 0), halo=.8)
def quake0():
    """갈라지는 땅: 앞으로 달려 나가는 금과 줄지은 바위"""
    v = grid(14, 12, 15, 212); m = (v.Y < -4) & (v.Y > -9) & (abs(v.X) < 11.6) & (abs(v.Z) < 13.6); dye(v, m, (ROCK, dict(bias=.06, blot=.2))); c = 1.3 * np.sin(v.Z * .62) + .7 * np.sin(v.Z * 1.5); w = .9 + .11 * (v.Z + 13); v.cut(m & (abs(v.X - c) < w) & (v.Y > -6.6)); v.tint(v.on & (abs(v.X - c) < w + .2) & (v.Y < -6.4), AMBER[1:], glow=.9); v.tint(v.on & (abs(v.X - c) < w + 1.0) & (v.Y > -5), AMBER[:2], glow=.6)
    for i, z in enumerate((-10, -5.4, 0, 5.6)):
        for s in (-1, 1): spike(v, s * (4.4 + .3 * i) + 1.3 * np.sin(z * .62), z + s * 1.2, -4.6, 8.6 + 1.9 * i, 2.5 + .3 * i, s * .16, hot=AMBER[1:3], seed=z + s)
    return v
@icon('sk-quake-1', (.3, .2, 0), halo=.6)
def quake1():
    """짓누르기: 쇠사슬을 두른 바위가 떨어져 땅이 꺼진다"""
    v = grid(15, 15, 10, 213); chunk(v, (0, 4.4, 0), 10.2, ROCK, 21); g = v.on.copy(); v.tint(g & (abs(v.Y - 4.2 - .55 * v.X) < 1.5), BLACK[1:4]); v.tint(g & (abs(v.Y - 4.2 - .55 * v.X) < 1.5) & (np.floor(v.X / 1.6 + 40) % 2 == 0), IRON[2:5]); v.tint(g & (abs(v.Y - 4.6 + .6 * v.X) < 1.5), BLACK[1:4]); v.tint(g & (abs(v.Y - 4.6 + .6 * v.X) < 1.5) & (np.floor(v.X / 1.6 + 40) % 2 == 1), IRON[2:5])
    ray = np.zeros(v.n, bool)
    for a, L in ((.12, 14.5), (.55, 12.5), (2.59, 12.5), (3.02, 14.5)): ray |= tongue(v, ((0, -9), (np.cos(a) * L * .5, -9 + np.sin(a) * L * .5), (np.cos(a) * L, -9 + np.sin(a) * L)), 2.4)
    layers(v, ray, -.6, 1.4, AMBER, 1.0, .75); soil(v, -9, 11.5, 7.5, deep=3.6); return v
@icon('sk-quake-2', (.2, .62, 0), halo=.8)
def quake2():
    """여진: 바위를 둘러 번지는 물결"""
    v = grid(15, 9, 15, 214); r = np.hypot(v.X, v.Z); a = np.arctan2(v.Z, v.X); dye(v, (v.Y < -4) & (v.Y > -7) & (r < 14.6), (EARTH[:3], dict(bias=-.04, blot=.16)))
    for R, h, C in ((13.2, 1.4, AMBER[:2]), (8.8, 2.6, AMBER[1:])): w = (abs(r - R) < .95) & (v.Y > -4.2) & (v.Y < -4 + h * (.5 + .8 * hsh(np.floor(a * R / 2.2), R))); v.put(w, C, .5, glow=.8)
    for x, z, h, k, l in ((0, 0, 13.5, 3.8, .05), (-3.2, 2.0, 8, 2.5, -.2), (3.2, 2.2, 7, 2.4, .22), (2.2, -2.6, 9, 2.4, .2)): spike(v, x, z, -4.6, h, k, l, hot=AMBER[1:3], seed=x)
    return v
def quake2():
    """여진: 바위를 둘러 번지는 물결"""
    v = grid(15, 9, 15, 214); r = np.hypot(v.X, v.Z); a = np.arctan2(v.Z, v.X); dye(v, (v.Y < -4) & (v.Y > -7) & (r < 14.4), (ROCK, dict(bias=-.04, blot=.16)))
    for R, h in ((13.0, 1.6), (9.2, 2.6)): w = (abs(r - R) < 1.5) & (v.Y > -4.2) & (v.Y < -4 + h * (.65 + .5 * hsh(np.floor(a * R / 1.6), R))); v.put(w, AMBER[:3] if R > 10 else AMBER[1:], .5, glow=.75)
    for x, z, h, k, l in ((0, 0, 12, 3.8, .05), (-3.4, 2.2, 7.4, 2.5, -.2), (3.2, 2.6, 6.4, 2.4, .22), (2.2, -3, 8, 2.4, .2)): spike(v, x, z, -4.6, h, k, l, hot=AMBER[1:3], seed=x)
    return v
@icon('sk-quake-l', (.26, .10, 0), halo=.8)
def quake_l():
    """급소 부수기: 이마가 쪼개진 해골"""
    v = grid(14, 15, 12, 215); death(v, 0, -1.6, 0, 2.75, BONE, [0xffa030, 0xffd768]); z = v.Z > 1; c = 1.1 * np.sign(np.sin(v.Y * 1.3)) * np.abs(np.sin(v.Y * 1.3)) ** .5 + .9; front(v, z & (abs(v.X - c) < .25 + .11 * (v.Y - 1.4)) & (v.Y > 1.6), AMBER[2:], glow=.95)
    for x0, y0, x1, y1 in ((1.6, 5.4, 6.4, 7.4), (.6, 6.6, -3.8, 9.4), (1.2, 8.0, 4.4, 11)): d = np.array([x1 - x0, y1 - y0]); t = np.clip(((v.X - x0) * d[0] + (v.Y - y0) * d[1]) / (d @ d), 0, 1); front(v, z & (np.hypot(v.X - x0 - t * d[0], v.Y - y0 - t * d[1]) < .8 * (1.15 - t)), AMBER[1:3], glow=.85)
    for x, y, r in ((9.0, 10.8, 1.5), (11.8, 7.0, 1.1), (5.0, 13.2, 1.1)): dye(v, v.ell((x, y, 2), (r, r, r), 4), (BONE, {}))
    return v
def quake_l():
    """급소 부수기: 금이 간 해골"""
    v = grid(13, 14, 11, 215); skull(v, 0, 1.6, 0, 2.7); c = (abs(v.X - 1.0 - 1.5 * np.sign(np.sin(v.Y * .9)) * abs(np.sin(v.Y * .45))) < .8) & (v.Y > 1.4) & (v.Z > 0); front(v, c, AMBER[2:], glow=.9); front(v, (abs(v.Y - 6.2 - .8 * v.X) < .8) & (v.X > 1) & (v.X < 6.4), AMBER[1:], glow=.8); front(v, (abs(v.Y - 5.4 + .7 * v.X) < .7) & (v.X < .6) & (v.X > -5), AMBER[1:], glow=.8)
    for x, y, r in ((8.6, 10.6, 1.3), (11, 7.4, 1.0), (4.6, 12.6, 1.0)): dye(v, v.ell((x, y, 2), (r, r, r), 4), (BONE, {}))
    return v
@icon('sk-quake-t', (.16, .14, 0), halo=.75)
def quake_t():
    """산울림: 세 봉우리 위로 번지는 울림"""
    v = grid(15, 15, 7, 216)
    for x, z, h, r in ((-7, -1.4, 13, 7.4), (7.4, -1.6, 11.4, 7.2), (.4, 1.4, 17, 8.2)): m = spike(v, x, z, -13.4, h, r, 0); v.tint(m & (v.Y > -13.4 + h * .70 + .8 * np.sin(v.X * 1.7)), [0xd8d4d2, 0xf4f2ee], grain=.3)
    for R, r in ((6.2, 1.5), (10.4, 1.9)): sweep(tilt(v, .4, 2.6), R, .35, 2.79, r, AMBER, glow=.7)
    return v

# ---- 검풍: 날아가는 옥빛 칼바람
@icon('sk-gust', (.14, .12, 0), halo=.8)
def gust():
    """칼바람 날리기: 칼끝에서 떠난 초승달"""
    v = grid(15, 15, 6, 221); great(v, -7.4, -7.4, -PI / 4, 1.6, 11.0, w0=2.5); moon(v, -3.0, -3.0, PI / 4, 16.0, 3.9, JADE, .98, glow=.62); moon(v, -5.0, -5.0, PI / 4, 12.6, 1.5, JADE[:3], .80, glow=.5, z=-1); return v
def gust():
    """칼바람 날리기: 칼끝에서 떠난 초승달"""
    v = grid(15, 15, 6, 221); great(v, -6.4, -6.4, -PI / 4, 1.6, 12.4, w0=2.6); moon(v, -2.4, -2.4, PI / 4, 13.2, 4.4, JADE, 1.06, glow=.6); moon(v, -5.4, -5.4, PI / 4, 10.4, 1.7, JADE[:3], .98, glow=.5); return v
@icon('sk-gust-0', (.1, .1, 0), halo=.8)
def gust0():
    """세 갈래 바람"""
    v = grid(15, 15, 5, 222)
    for a in (.10, PI / 4, PI / 2 - .10): moon(v, -12 + np.cos(a) * 9.2, -12 + np.sin(a) * 9.2, a, 8.6, 3.7, JADE, .68, z=1.0 if .5 < a < 1 else 0, glow=.6)
    lines(v, ((-12.6, -12.6), (-9.0, -9.0)), 1.0, 2.0, JADE, .6); return v
@icon('sk-gust-1', (.1, .1, 0), halo=.75)
def gust1():
    """되돌아오는 바람: 돌아 나오는 화살과 초승달"""
    v = grid(15, 15, 5, 223); P = [(11.4 * np.cos(a), 11.4 * np.sin(a)) for a in np.linspace(2.35, -2.45, 40)]; lines(v, P, .9, 2.1, JADE, .6); x, y = P[-1]; head(v, x + .8, y + .6, PI - .66, 1.8, JADE[2:]); moon(v, -7.6, .4, .1, 12.4, 3.3, JADE[1:] + [0xffffff], .74, glow=.6); return v
def gust1():
    """되돌아오는 바람: 돌아 나오는 화살과 초승달"""
    v = grid(15, 15, 5, 223); P = [(11.4 * np.cos(a), 11.4 * np.sin(a)) for a in np.linspace(2.35, -2.45, 40)]; lines(v, P, .9, 2.1, JADE, .6); x, y = P[-1]; head(v, x + .8, y + .6, PI - .66, 1.8, JADE[2:]); moon(v, -4.6, 0, 0, 8.6, 3.5, JADE[1:] + [0xffffff], 1.16, glow=.6); return v
def gust1():
    """되돌아오는 바람: 돌아 나오는 화살과 초승달"""
    v = grid(15, 15, 5, 223); P = [(11.0 * np.cos(a), 11.0 * np.sin(a)) for a in np.linspace(2.5, -2.5, 40)]; lines(v, P, .9, 2.2, JADE, .6); x, y = P[-1]; head(v, x + .6, y + .4, PI - .62, 1.75, JADE[2:]); moon(v, -5.8, 0, 0, 8.8, 4.0, JADE[1:] + [0xffffff], .9, glow=.6); return v
@icon('sk-gust-2', (.1, .1, 0), halo=.75)
def gust2():
    """밀어내는 바람: 앞으로 밀고 나가 끝이 말리는 바람 세 줄기"""
    v = grid(15, 14, 5, 224)
    for y, L, s, r in ((5.4, 5.0, 1, 4.3), (-.6, 8.8, 1, 3.6), (-6.2, 3.2, -1, 3.8)):
        c = (L, y + s * r); P = [(-13.6 + (L + 13.6) * t, y) for t in np.linspace(0, 1, 10)] + [(c[0] + r * np.cos(a), c[1] + r * np.sin(a) * 1.) for a in (np.linspace(-PI / 2, PI * .92, 22) if s > 0 else np.linspace(PI / 2, -PI * .92, 22))]; lines(v, P, .9, 1.9, JADE, .6, z=.6 if y == -.6 else 0)
    return v
@icon('sk-gust-l', (.12, .1, 0), halo=.75)
def gust_l():
    """빠른 손: 겹쳐 그은 세 줄"""
    v = grid(15, 15, 5, 225)
    for k, L in ((-7.0, 11.0), (0, 14.6), (7.0, 11.0)): x, y = k * .707, -k * .707; d = .707 * L; lines(v, [(x - d + 2 * d * t, y - d + 2 * d * t + 2.0 * np.sin(PI * t)) for t in np.linspace(0, .5, 12)], .5, 2.35, JADE, .6); lines(v, [(x + d - 2 * d * t, y + d - 2 * d * t + 2.0 * np.sin(PI * t)) for t in np.linspace(0, .5, 12)], .5, 2.35, JADE, .6)
    return v
@icon('sk-gust-t', (.12, .1, 0), halo=.8)
def gust_t():
    """먼 바람: 멀어지며 작아지는 초승달"""
    v = grid(15, 15, 5, 226)
    for x, y, R, r, C, z in ((-13.2, -13.2, 15.4, 4.4, JADE, 2), (-5.0, -5.0, 11.4, 3.0, JADE[:3], 0), (2.8, 2.8, 8.6, 2.0, JADE[:2], -1)): moon(v, x, y, PI / 4, R, r, C, .92, z=z, glow=.62)
    bits(v, ((13.0, 13.0, 1.1), (-10.6, -10.6, 1.0), (-7.0, -12.0, .8), (-12.0, -7.0, .8)), JADE[2:], .7); return v
def gust_t():
    """먼 바람: 긴 꼬리를 끌고 멀리 날아가는 초승달"""
    v = grid(15, 15, 5, 226); moon(v, 2.6, 2.6, PI / 4, 9.0, 4.6, JADE, 1.1, glow=.65)
    for o, L in ((0, 21), (4.0, 15), (-4.0, 15), (7.2, 9), (-7.2, 9)): x, y = 5.4 - o * .707 - abs(o) * .32, 5.4 + o * .707 - abs(o) * .32; lines(v, ((x - L * .707, y - L * .707), (x, y)), .45, 1.5, JADE[:3], .5)
    return v

# ---- 질풍: 금빛으로 꿰뚫고 지나가는 돌진
@icon('sk-dash', (.14, .12, 0), halo=.8)
def dash():
    """돌진 베기: 앞으로 내지른 칼과 꼬리 끄는 빛줄기"""
    v = grid(15, 15, 6, 231); great(v, .6, .6, -PI / 4, 1.4, 14.6)
    for o, a, b in ((6.2, -13.0, 7.4), (-6.2, -13.0, 7.4), (10.0, -7.0, 3.4), (-10.0, -7.0, 3.4), (2.6, -17, -7.4), (-2.6, -17, -7.4)): lines(v, ((a * .707 - o * .707, a * .707 + o * .707), (b * .707 - o * .707, b * .707 + o * .707)), .45, 1.9 if abs(o) < 7 else 1.5, FAST, .6, z=-.6)
    return v
def dash():
    """돌진 베기: 앞으로 내지른 칼과 꼬리 셋"""
    v = grid(15, 15, 6, 231); great(v, -2.2, -2.2, -PI / 4, 1.4, 15.2)
    for s in (-1, 1): lines(v, [(13.2 - t * 19 - s * (7.8 * t ** .55) * .707, 13.2 - t * 19 + s * (7.8 * t ** .55) * .707) for t in np.linspace(1, 0, 16)], .6, 2.0, FAST, .6)
    for o, L in ((0, 9), (4.4, 7), (-4.4, 7)): x, y = -6.4 - o * .707, -6.4 + o * .707; lines(v, ((x - L * .707, y - L * .707), (x, y)), .5, 1.5, FAST[:3], .55, z=-1)
    return v
@icon('sk-dash-0', (.12, .1, 0), halo=.8)
def dash0():
    """두 번 달리기: 겹친 화살촉 둘"""
    v = grid(15, 14, 5, 232)
    for x, z, C in ((-6.4, 0, [0x9c5a08, 0xe08a10, 0xffbe1e]), (4.0, 1.0, FAST)):
        for s in (-1, 1): lines(v, ((x - 4.4, s * 10.6), (x + 6.4, 0)), 2.1, 2.7, C, .6, z=z)
    return v
@icon('sk-dash-1', (.12, .1, 0), halo=.85)
def dash1():
    """도깨비불 길: 지나간 자리에 줄지어 선 불"""
    v = grid(15, 15, 5, 233)
    for x, y, k, z in ((8.6, 3.4, .52, -1), (1.4, -1.6, .76, 0), (-7.0, -7.6, 1.0, 1)):
        m = np.hypot(v.X - x, v.Y - y) < 5.2 * k
        for P, r in ((((0, 0), (3.4, 8), (-1.2, 17.6)), 5.2), (((-2.6, 0), (-6.8, 4.4), (-4.6, 10.4)), 2.8), (((2.8, 0), (7.2, 3.6), (5.2, 9.0)), 2.7)): m |= tongue(v, [(x + a * k, y + b * k) for a, b in P], r * k)
        layers(v, m, z - 2.2, z + .6, GHOST, 1.35 * k + .2, .65)
    return v
def dash1():
    """도깨비불 길: 지나간 자리에 줄지어 선 불"""
    v = grid(15, 14, 13, 233); m = (v.Y < -9.4) & (v.Y > -12.4) & (abs(v.X + .55 * v.Z) < 5.4) & (abs(v.Z) < 12.4); dye(v, m, ([0x1a2a2e, 0x24383c, 0x30494c], dict(blot=.2)))
    for x, z, k in ((3.0, -8.4, .62), (-.8, -1.0, .82), (-5.0, 7.0, 1.06)):
        for P, r in ((((0, -4), (3.4, 5), (-1.2, 15.4)), 4.6), (((-2.4, -4), (-6.6, 1), (-4.6, 7.6)), 2.6), (((2.6, -4), (7.0, 0), (5.2, 6.0)), 2.5)):
            pass
        t = np.clip((v.Y + 10) / (17 * k), 0, 1); w = 5.0 * k * np.clip(np.where(t < .28, .72 + t, 1.08 * (1 - ((t - .28) / .72) ** 1.25)), 0, 2); X = v.X - x - 1.6 * k * np.sin(t * 5.2); q = (v.Y > -10) & (np.hypot(X, (v.Z - z)) < w); d = np.clip(np.hypot(X, v.Z - z) / np.maximum(w, .1) + t * .55, 0, .999); i = (3 - np.floor(d * 4)).astype(int)
        for j in range(4): v.put(q & (i == j) & ~v.on, GHOST[j], glow=.65)
    return v
@icon('sk-dash-2', (.14, .08, 0), halo=.6)
def dash2():
    """잔상: 내달리는 그림자 셋"""
    v = grid(16, 13, 5, 234); A = letters('''
........kkk...
.......kkkkk..
.......kkkkk..
........kkk...
....kkkkkk....
..kkkkkkkk.kk.
.kkk.kkkkkkkk.
kkk..kkkkk....
.....kkkkk....
....kkkkkkk...
...kkkk.kkkk..
.kkkkk....kkk.
kkkk......kkk.
kk.........kkk
''')
    for x, z, C, g in ((7.4, 1.6, FAST[2:] + [0xffffff], .75), (-.6, 0, [0xb0700e, 0xd8901a, 0xf0ae2a], .35), (-8.4, -1.4, [0x4c300e, 0x6c4614], .1)):
        q = look(np.repeat(np.repeat(A, 3, 0), 3, 1)[::2, ::2], v, x, 0) == 'k'; near = look(np.repeat(np.repeat(A, 3, 0), 3, 1)[::2, ::2], v, x - 1.2, 0) == 'k'; v.put(q & (abs(v.Z - z) < .95) & ~v.on, C, .3, glow=g)
        if g > .3: v.cut((look(np.repeat(np.repeat(A, 3, 0), 3, 1)[::2, ::2], v, x - 1.4, 0) == 'k') & (v.Z < z - .95) & ~q)
    return v
def dash2():
    """잔상: 내달리는 그림자 셋"""
    v = grid(15, 13, 5, 234); A = letters('''
......kk......
.....kkkk.....
.....kkkk.....
......kk...kk.
...kkkkkkkkk..
..kkkkkkkk....
.kk.kkkkk.....
kk..kkkkk.....
k..kkkkkkk....
...kkkk.kkk...
..kkkk...kkk..
.kkkk.....kkk.
kkkk.......kk.
kkk........kk.
'''); A = np.kron(A == 'k', np.ones((1, 1), bool))
    for x, z, C, g in ((6.0, 1.6, FAST[1:] + [0xffffff], .7), (0, 0, [0xb0700e, 0xd8901a, 0xf0ae2a], .4), (-6.4, -1.4, [0x5c3a10, 0x7c5016], .15)):
        q = look(np.where(np.repeat(np.repeat(A, 3, 0), 3, 1)[::2, ::2], 'k', '.'), v, x, 0) == 'k'; v.put(q & (abs(v.Z - z) < .95) & ~v.on, C, .3, glow=g)
    return v
def dash2():
    """잔상: 겹쳐 흐려지는 머리 셋"""
    v = grid(15, 13, 9, 234)
    for x, z, C, g in ((-7.6, -5, [0x5a3a10, 0x6e4914], .0), (-2.0, -1, [0xa86c14, 0xc88420], .25), (4.6, 3.4, FAST[1:], .55)):
        m = v.ell((x, -1.6, z), (6.4, 6.6, 4.2), 2.5) | v.ell((x, 3.2, z), (7.4, 5.4, 4.6), 2.4)
        for s in (-1, 1): m |= v.line([(x + s * 3.4, 6.6, z), (x + s * 4.4, 10.2, z), (x + s * 4.0, 12.4, z)], 1.7, .8) | v.cap((x + s * 5.6, -1.6, z), (x + s * 9.4, .6, z), 1.8, .6)
        v.put(m, C, .3, glow=g); fr = m & (v.Z > z + 1)
        for s in (-1, 1): v.tint(fr & (abs(v.X - x - s * 2.7) < 1.25) & (abs(v.Y + 1.4 - .25 * s * (v.X - x)) < 1.0) & (v.Z > z + 2), 0x1d1210)
    return v
STEP2 = (.95, .26, 0)
@icon('sk-dash-l', STEP2, halo=.5)
def dash_l():
    """가벼운 발: 날개 돋은 가죽신"""
    v = grid(12, 15, 15, 235); b = v.ell((0, -9, 3.4), (4.4, 3.6, 9.4), 2.6) & (v.Y > -11.6); dye(v, b, (LEATH[1:], dict(bias=.06))); s = v.rod(-9, 2.4, 4.0, 4.3, (0, -2.0), 2.4); dye(v, s, (LEATH[1:], dict(bias=.04))); v.cut(v.rod(.6, 3, 2.7, 3.0, (0, -2.0))); dye(v, v.rod(1.0, 3.4, 4.9, 4.9, (0, -2.0)) & ~v.rod(0, 4, 3.0, 3.0, (0, -2.0)), (GOLD[1:], dict(bias=.06))); dye(v, (v.Y > -13) & (v.Y < -11.4) & v.ell((0, -12, 3.4), (4.9, 3, 9.9), 2.8), (LEATH[:2], {})); v.tint(v.on & (abs(v.Y + 6.4) < .8), GOLD[1:4])
    for i, (L, a, C) in enumerate(((16.0, 1.16, [0xdfe8f4, 0xffffff]), (13.6, .80, [0xbccbe0, 0xe2ebf6]), (10.4, .42, [0x94a6c2, 0xc0cde2]))):
        p = np.array((5.4 - .5 * i, -3.0 - 1.9 * i, -3.0)); q = p + np.array((.6, L * np.sin(a), -L * np.cos(a))); v.put(v.cap(p, p + (q - p) * .6, 1.5, 2.3) | v.cap(p + (q - p) * .6, q, 2.3, .5), C, .3, glow=.18)
    return v
def dash_l():
    """가벼운 발: 날개 돋은 가죽신"""
    v = grid(12, 13, 15, 235); b = v.ell((0, -8, 2.4), (4.4, 3.6, 9.4), 2.6) & (v.Y > -10.6); dye(v, b, (LEATH[1:], dict(bias=.06))); s = v.rod(-8, 3.4, 4.0, 4.3, (0, -3.0), 2.4); dye(v, s, (LEATH[1:], dict(bias=.04))); v.cut(v.rod(1.6, 4, 2.7, 3.0, (0, -3.0))); dye(v, v.rod(2.0, 4.4, 4.9, 4.9, (0, -3.0)) & ~v.rod(1, 5, 3.0, 3.0, (0, -3.0)), (GOLD[1:], dict(bias=.06))); dye(v, (v.Y > -12) & (v.Y < -10.4) & v.ell((0, -11, 2.4), (4.9, 3, 9.9), 2.8), (LEATH[:2], {})); v.tint(v.on & (abs(v.Y + 5.4) < .8), GOLD[1:4])
    for i, (L, a) in enumerate(((13.5, 1.05), (11.6, .66), (9.0, .28))): dye(v, v.cap((4.6, -2.4 - 2.0 * i, -3.4), (5.4, -2.4 - 2.0 * i + L * np.sin(a), -3.4 - L * np.cos(a)), 2.0, 1.1, .7), (CLOTH[1:] + [0xffffff], dict(bias=.14, glow=.1)))
    return v
@icon('sk-dash-t', (.14, .1, 0), halo=.6)
def dash_t():
    """멎지 않는 바람: 도는 쇠 바람개비"""
    v = grid(15, 15, 5, 236)
    for k in range(4): w = tilt(v, 0, 0, k * PI / 2 + .25); m = (w.Y > .2) & (w.Y < 9.8) & (w.X > -.4) & (w.X < 8.8 * np.clip(1 - (w.Y - 1) / 9.6, 0, 1) ** .6 * np.clip(w.Y / 4, 0, 1)) & (abs(w.Z - .15 * w.X) < 1.3); C = FAST if k % 2 else IRON[1:5]; dye(w, m, (C, dict(bias=.06, glow=.10 if k % 2 else 0))); v.tint(m & (w.X < 1.0), C[2:])
    bulb(v, (0, 0, 1.4), 2.1, GOLD[1:])
    for a0 in (.2, 1.77, 3.34, 4.91): sweep(v, 13.0, a0 + .1, a0 + 1.15, 1.7, FAST, glow=.6)
    return v
def dash_t():
    """멎지 않는 바람: 도는 바람개비"""
    v = grid(15, 15, 5, 236); r = np.hypot(v.X, v.Y)
    for k in range(4):
        w = tilt(v, 0, 0, k * PI / 2 + .25); m = (w.Y > .2) & (w.Y < 9.6) & (w.X > -.4) & (w.X < 8.6 * np.clip(1 - (w.Y - 1) / 9.4, 0, 1) ** .6 * np.clip(w.Y / 4, 0, 1)) & (abs(w.Z - .15 * w.X) < 1.3); C = FAST if k % 2 else [0x8c1418, 0xc22a22, 0xe8523a, 0xff9a78]; dye(w, m, (C, dict(bias=.06, glow=.12))); v.tint(m & (w.X < 1.0), C[3:])
    bulb(v, (0, 0, 1.4), 2.0, GOLD[1:])
    for a0 in (.2, 1.77, 3.34, 4.91): sweep(v, 13.0, a0 + .1, a0 + 1.15, 1.7, FAST, glow=.6)
    return v

# ---- 혈검: 제 피를 태우는 검은 칼
NOIR = [0x24121a, 0x481a26, 0x742432, 0xb03440, 0xff8a7c]
@icon('sk-gore', (.2, .14, 0), halo=.8)
def gore():
    """피의 검: 검붉은 칼과 핏빛 초승달"""
    v = grid(15, 15, 6, 241); w = great(v, 3.2, 3.2, 2.356, 1.2, 15.4, NOIR, 3.1); b = (w.Y > .4) & (w.Y < 12.6) & (abs(w.X - .8 * np.sin(w.Y * .9)) < .62) & (w.Z > .4); v.tint(b, GORE[2:], glow=.9); sweep(v, 11.8, 1.75, 5.9, 3.6, GORE, glow=.55); drop(v, 1.6, -11.0, 2.2, 1.5); drop(v, 7.6, -8.6, 1.7, 1.5); return v
@icon('sk-gore-0', (.16, .14, 0), halo=.35)
def gore0():
    """출혈: 흘러내리는 핏방울"""
    v = grid(13, 15, 8, 242); blob(v, (-1.0, -4.6, 0), 8.0, [0x7a0a18, 0xb01222, 0xdc2630, 0xf24a44, 0xffd8cc]); drop(v, 8.6, 5.8, 3.0, 1.5); drop(v, -8.8, 8.6, 2.4, 1); return v
@icon('sk-gore-1', (.14, .12, 0), halo=.8)
def gore1():
    """피 터뜨리기: 사방으로 터지는 핏방울"""
    v = grid(15, 15, 6, 243); m = np.hypot(v.X, v.Y) < 5.4
    for i in range(9): a = i / 9 * 2 * PI + .2; L = 12.6 if i % 2 else 9.6; m |= tongue(v, ((0, 0), (np.cos(a + .16) * L * .6, np.sin(a + .16) * L * .6), (np.cos(a) * L, np.sin(a) * L)), 3.2)
    layers(v, m, -2.4, .2, [0x7a0a18, 0xc01626, 0xf0403a, 0xffa070, 0xfff0d0], 1.35, .6)
    for i in range(9): a = i / 9 * 2 * PI + .55; R = 12.2; bits(v, ((R * np.cos(a), R * np.sin(a), 1.25 if i % 2 else .95),), GORE[1:3], .4)
    return v
def kite(v, rim, body, y0=-13.4, y1=11.4, W=10.6, z=2.4):
    """아래가 뾰족한 방패. 돌려주는 것은 [전체, 가장자리까지의 거리]"""
    t = np.clip((y1 - v.Y) / (y1 - y0), 0, 1); w = W * np.where(t < .42, 1, np.sqrt(np.clip(1 - ((t - .42) / .58) ** 1.9, 0, 1))); flat = (v.Y < y1 - 1.4 * np.abs(np.sin(v.X / W * PI)) * (abs(v.X) > 1)) & (v.Y > y0) & (abs(v.X) < w); Z = v.Z - z + .028 * v.X ** 2; m = flat & (abs(Z) < 1.6); d = nd.distance_transform_edt(flat[:, :, 0])[:, :, None] * np.ones(v.n); dye(v, m, body); q = flat & (d < 2.3) & (abs(Z - .5) < 2.1); dye(v, q, rim); return m | q, d, Z
@icon('sk-gore-2', (.3, .12, 0), halo=.75)
def gore2():
    """피 방패: 핏방울이 빛나는 검은 방패"""
    v = grid(13, 15, 7, 244); m, d, Z = kite(v, (GORE, dict(bias=.04, glow=.14)), ([0x1e0c12, 0x32121a, 0x4a1a24, 0x64242e], dict(bias=.02, blot=.14))); b = v.on.copy(); w = tilt(v, 0, -2.0, 0, 3.0); h = w.Y + 1.0; r = np.where(h < 0, np.sqrt(np.maximum(0, 20.0 - h * h)), 4.47 * np.clip(1 - h / 9.6, 0, 1) ** .8); q = (abs(v.X) < r) & (h > -4.47) & (v.Z > 1.5) & (v.Z < 5.0 - .05 * v.X ** 2); v.put(q, GORE[1:3], .3, glow=.6); v.put(q & (abs(v.X) < r * .52) & (h < 2.4) & (v.Z > 3), [0xff6a5a, 0xffa08c], .3, glow=.85); return v
def gore2():
    """피 방패: 핏물이 굳은 방패"""
    v = grid(13, 15, 7, 244); m, d, Z = kite(v, ([0x3a0a12, 0x6c0f1c, 0xa01a28, 0xd23a3a], dict(bias=.1)), ([0x8e1020, 0xc01a28, 0xe63a38, 0xff7a62], dict(bias=.02, blot=.25, glow=.22))); blob(tilt(v, 0, -.4, 0, 3.2), (0, -1.4, 0), 3.3, [0xffb09a, 0xffcdb8, 0xffe6d8, 0xfff6ee, 0xffffff]); return v
@icon('sk-gore-l', (.18, .08, 0), halo=.35)
def gore_l():
    """흡혈: 핏방울이 맺힌 송곳니"""
    v = grid(15, 14, 6, 245); c = np.sqrt((v.X / 13.4) ** 2 + ((v.Y - .05 * np.abs(v.X)) / 10.6) ** 2); dye(v, (c < 1) & (abs(v.Z + .4) < 2.6), ([0x5a0e18, 0x8a1822, 0xb8282c, 0xd84a40], dict(bias=.06, blot=.12))); v.cut((c < .76) & (v.Z > -1.4)); v.tint((c < .76), [0x16060a, 0x240a10])
    for x, r, L in ((-9.0, 1.3, 3.6), (-6.0, 2.2, 11.4), (-2.6, 1.5, 4.6), (0, 1.5, 4.6), (2.6, 1.5, 4.6), (6.0, 2.2, 11.4), (9.0, 1.3, 3.6)): y = 8.0 - .052 * x * x; t = np.clip((y - v.Y) / L, 0, 1); dye(v, (v.Y < y) & (v.Y > y - L) & (np.hypot(v.X - x + .8 * np.sign(x) * t ** 2, v.Z - .6) < r * (1 - t ** 1.9) + .15), (BONE[1:] + [0xffffff], dict(bias=.14, blot=.04)))
    for x, r, L in ((-4.4, 1.6, 6.0), (-1.5, 1.3, 3.0), (1.5, 1.3, 3.0), (4.4, 1.6, 6.0)): y = -7.8 + .06 * x * x; t = np.clip((v.Y - y) / L, 0, 1); dye(v, (v.Y > y) & (v.Y < y + L) & (np.hypot(v.X - x, v.Z - .2) < r * (1 - t ** 1.8) + .15), (BONE, dict(bias=.08, blot=.04)))
    drop(v, -5.4, -6.2, 2.0, 2.4); return v
def gore_l():
    """흡혈: 핏방울이 맺힌 송곳니"""
    v = grid(14, 14, 7, 245); c = np.hypot(v.X / 12.4, (v.Y + 2) / 11.4); g = (c < 1) & (v.Y > 2.6 - .020 * v.X ** 2) & (abs(v.Z) < 4.0 - .018 * v.X ** 2); dye(v, g, ([0x4a0c16, 0x74121e, 0x9c2028, 0xc03c38], dict(bias=.04, blot=.14)))
    for x, r, L in ((-8.6, 1.7, 6.5), (-5.0, 2.5, 14.4), (-1.5, 1.6, 5.4), (1.5, 1.6, 5.4), (5.0, 2.5, 14.4), (8.6, 1.7, 6.5)): y = 3.4 - .016 * x * x; t = np.clip((y - v.Y) / L, 0, 1); dye(v, (v.Y < y) & (v.Y > y - L) & (np.hypot(v.X - x + .9 * np.sign(x) * t ** 2, (v.Z - 1.0) * .95) < r * (1 - t ** 1.7) + .15), (BONE, dict(bias=.10, blot=.04)))
    drop(v, -4.2, -12.0, 1.9, 1.4); return v
@icon('sk-gore-t', (.22, .08, 0), halo=.9)
def gore_t():
    """배수진: 핏빛 불길 속에서 눈을 뜬 해골"""
    v = grid(14, 16, 11, 246); death(v, 0, -5.0, 1.6, 2.35, [0x2a1a1c, 0x46302e, 0x6c5048, 0x947a68, 0xb89c84], [0xff3a2a, 0xff9a6a]); m = np.zeros(v.n, bool)
    for P, r in ((((-3, -9), (-15, -3), (-9.5, 7)), 5), (((3, -9), (15, -3), (9.6, 8.4)), 5), (((-4, -2), (-11, 7), (-5.4, 13)), 4.6), (((4, -2), (11, 7), (5.0, 14)), 4.6), (((0, 0), (-3, 9), (-.6, 15.6)), 4.6)): m |= tongue(v, P, r)
    layers(v, m, -5, -2.4, [0x6c0815, 0xb81222, 0xf0382e, 0xff8a4a], 1.3, .6); return v
def gore_t():
    """배수진: 핏빛 불길 속에서 눈을 뜬 해골"""
    v = grid(14, 16, 9, 246); skull(v, 0, -3.6, 1.6, 2.35, [0xff3a2a, 0xff8a5a, 0xffe0b0], [0x2a1a1c, 0x46302e, 0x6c5048, 0x947a68, 0xb89c84]); m = np.zeros(v.n, bool)
    for P, r in ((((-3, -9), (-15, -3), (-9.5, 7)), 5), (((3, -9), (15, -3), (9.6, 8.4)), 5), (((-4, -2), (-11, 7), (-5.4, 13)), 4.6), (((4, -2), (11, 7), (5.0, 14)), 4.6), (((0, 0), (-3, 9), (-.6, 15.6)), 4.6)): m |= tongue(v, P, r)
    layers(v, m, -5, -2.4, [0x6c0815, 0xb81222, 0xf0382e, 0xff8a4a], 1.3, .6); return v

# ---- 줄기: 누구나 찍는 일곱
def flash(v, R, r, cols, lean=0., z=1.2, k=4, glow=.7):
    """번쩍임: 뾰족한 네 갈래"""
    a = np.arctan2(v.Y, v.X) + lean; d = np.hypot(v.X, v.Y); q = np.abs(((a / 6.2832 * k) % 1) - .5) * 2; e = r + (R - r) * np.clip(q, 0, 1) ** 3.2; m = (d < e) & (abs(v.Z - z) < 1.9 * np.clip(1.25 - d / R, .3, 1)) & ~v.on; n = len(cols); i = np.clip(((1 - d / np.maximum(e, .1)) * 1.15 + .28 * (1 - d / R)) * n, 0, n - 1).astype(int)
    for j in range(n): v.put(m & (i == j), cols[j], glow=glow)
@icon('tr-crit', (.1, .1, 0), halo=.9)
def crit():
    """치명타율: 번쩍이는 칼빛"""
    v = grid(15, 15, 5, 251); flash(v, 14.6, 2.9, FAST[1:] + [0xffffff]); flash(v, 9.0, 2.2, [0xc8600c, 0xff9a20, 0xffcf58], PI / 4, -.4); return v
@icon('tr-cdmg', (.14, .12, 0), halo=.85)
def cdmg():
    """치명타 데미지: 터지는 불꽃과 튀는 쇳조각"""
    v = grid(15, 15, 6, 252); m = np.hypot(v.X, v.Y) < 5
    for i in range(11): a = i / 11 * 2 * PI + .15; L = (13.8, 10.2, 12.2)[i % 3]; m |= tongue(v, ((0, 0), (np.cos(a) * L * .55, np.sin(a) * L * .55), (np.cos(a) * L, np.sin(a) * L)), 3.0)
    layers(v, m, -2.4, .2, BLAZE, 1.15, .65)
    for a, L in ((.9, 12.4), (2.3, 11.8), (4.1, 12.2), (5.5, 12)): x, y = np.cos(a), np.sin(a); shard(v, (x * (L - 3.4), y * (L - 3.4), 3), (x * L, y * L, 3), 1.5)
    return v
@icon('tr-hp', (.24, .12, 0))
def hp():
    """최대 HP: 백 년 묵은 산삼"""
    v = grid(13, 16, 6, 253); G = [0xa8763a, 0xc99a56, 0xe4c07c, 0xf6dea4, 0xfff2cc]; b = v.lathe([(-7.4, 2.2, 2.0), (-5, 3.6, 3.2), (-1, 4.4, 3.8), (2.6, 3.9, 3.4), (4.4, 2.0, 1.9)], p=2.2)
    for P, r0, r1 in ((((-2.4, 1.0, 0), (-6.2, -2.0, .6), (-8.0, -6.8, .6), (-10.6, -9.6, .2)), 1.9, .6), (((2.6, 1.4, 0), (6.6, -.4, .8), (8.0, -4.8, .6), (11.0, -6.8, .2)), 1.9, .6), (((-1.0, -6, 0), (-2.8, -10, .6), (-2.2, -13.2, .4), (-4.4, -15.2, 0)), 2.0, .6), (((1.4, -6, 0), (3.4, -9.4, .8), (3.0, -12.6, .6), (5.6, -14.8, 0)), 1.9, .6)): b |= v.line(P, r0, r1)
    dye(v, b, (G, dict(bias=.06, blot=.14))); v.tint(b & (np.floor(v.Y * .8 + 60) % 3 == 0) & (hsh(np.floor(v.X / 2), np.floor(v.Y)) > .35), G[:2]); dye(v, v.cap((0, 4, 0), (0, 7.8, 0), 1.2, .9), (G[:3], {})); dye(v, v.cap((0, 7.4, 0), (0, 10, 0), .8), (GREEN[1:4], {}))
    for a, L in ((.35, 4.6), (1.05, 4.8), (2.09, 4.8), (2.79, 4.6)): leaf(v, (np.cos(a) * 5.2, 9.0 + np.sin(a) * 4.0), a, L, 2.4, 1.1, z=.6)
    for x, y in ((-1.2, 12.4), (1.4, 12.2), (.1, 14.2)): bulb(v, (x, y, 1.6), 1.5, RED[1:])
    return v
@icon('tr-ac', (.34, .12, 0))
def ac():
    """방어: 징을 박은 쇠 방패"""
    v = grid(13, 15, 7, 254); m, d, Z = kite(v, (GOLD[:4], dict(bias=.04)), (IRON[:4], dict(bias=.0, blot=.08, gloss=.2))); k = m & (d > 2.3); v.tint(k & (abs(v.X) < 1.5), IRON[3:5]); v.tint(k & (abs(v.Y - 2.6) < 1.5), IRON[3:5])
    for x, y in ((-5.4, 6.2), (5.4, 6.2), (-4.8, -2.4), (4.8, -2.4)): bulb(v, (x, y, 3.8), 1.35, IRON[3:])
    gem(v, (0, 2.6, 4.6), (2.8, 3.0, 1.9), [0x123f8c, 0x1c62c4, 0x2f8cf0, 0x68bcff, 0xe8fbff], .15); return v
@icon('tr-hit', (.30, .12, 0))
def hit():
    """명중: 과녁 한가운데에 꽂힌 화살"""
    v = grid(15, 15, 13, 255); cx, cy = -1.6, -1.6; d = np.hypot(v.X - cx, v.Y - cy); m = (d < 12.2) & (abs(v.Z + 5.4) < 1.5); dye(v, m, (WOOD[:3], {})); f = m & (v.Z > -4.9)
    for R, C in ((11.2, CLOTH[2:]), (8.8, [0x8e1a20, 0xb8282a]), (6.2, CLOTH[2:]), (3.6, [0x8e1a20, 0xb8282a])): v.tint(f & (d < R), C, grain=.3)
    u = np.array((11.6, 11.0, 9.0)); a = np.array((cx, cy, -5)); dye(v, v.cap(a, a + u, 1.15), (WOOD[1:], dict(bias=.06))); n = u / np.linalg.norm(u)
    for k in range(3): t = k * 2.094 + .5; e = np.cross(n, (0, 0, 1)); e /= np.linalg.norm(e); g = np.cross(n, e); w = e * np.cos(t) + g * np.sin(t); p = a + u * .72; dye(v, v.line([p, p + w * 2.8 + n * 2.0, p + w * 2.8 + n * 5.6, p + n * 5.0], 1.0), (RED[1:], dict(bias=.12)))
    return v
def hit():
    """명중: 과녁 한가운데에 꽂힌 화살"""
    v = grid(14, 14, 13, 255); d = np.hypot(v.X, v.Y); m = (d < 12.2) & (abs(v.Z + 5.4) < 1.5); dye(v, m, (WOOD[:3], {})); f = m & (v.Z > -4.9)
    for R, C in ((11.2, CLOTH[2:]), (8.8, [0x8e1a20, 0xb8282a]), (6.2, CLOTH[2:]), (3.6, [0x8e1a20, 0xb8282a])): v.tint(f & (d < R), C, grain=.3)
    dye(v, v.cap((.0, .0, -5), (5.2, 4.6, 11.6), .95), (WOOD[1:], {}))
    for a in (.3, 1.87, 3.44, 5.01): u = np.array([np.cos(a), np.sin(a), 0]); p = np.array([4.6, 4.0, 9.6]); dye(v, v.cap(p, p + u * 2.6 + np.array([.6, .5, 1.4]), 1.0, .9), (RED[1:], dict(bias=.1)))
    return v
@icon('tr-rage', (.42, .2, 0), halo=.4)
def rage():
    """용기 회복: 붉은 북과 북채"""
    v = grid(14, 13, 9, 256); d = np.hypot(v.X, v.Y + 1.2); m = (d < 9.0 + 1.6 * np.sqrt(np.clip(1 - (v.Z / 6.2) ** 2, 0, 1))) & (abs(v.Z) < 6.0); dye(v, m, ([0x5c1018, 0x8a1a20, 0xb42c28, 0xd24a38], dict(bias=.02, blot=.10))); f = (d < 9.0) & (v.Z > 5) & (v.Z < 6.7); v.put(f, CLOTH[2:4], .4); v.tint(f & (d > 7.5), GOLD[1:4]); a = np.arctan2(v.Y + 1.2, v.X)
    s = (a / 2.094 - d * .13 + .2) % 3; q = v.on & (v.Z > 6) & (d < 5.6)
    for i, c in enumerate(([0xc2271f, 0xda3a2a], [0x1f4fa8, 0x2f6cc8], [0xe8a81c, 0xffc838])): v.tint(q & (np.floor(s) == i), c, grain=.3)
    for k in range(12): t = k / 12 * 2 * PI; x, y = 9.9 * np.cos(t), -1.2 + 9.9 * np.sin(t); dye(v, v.ell((x, y, 4.2), (1.0, 1.0, 1.3)), (GOLD[2:], {}))
    dye(v, v.cap((12.6, 11.4, 8.4), (4.0, 3.2, 8.2), 1.05), (WOOD[1:], {})); bulb(v, (3.4, 2.6, 8.0), 2.0, CLOTH[2:]); return v
@icon('tr-feast', (.3, .16, 0))
def feast():
    """처치 회복: 뼈째 구운 고기"""
    v = grid(14, 14, 8, 257); w = tilt(v, 0, 0, -.72); dye(w, w.rod(-13, 2, 1.5, 1.4), (BONE[1:], {}))
    for s in (-1, 1): dye(w, w.ell((s * 1.5, -13.2, 0), (2.0, 2.0, 1.9)), (BONE[1:], dict(bias=.06)))
    m = w.lathe([(-5.4, 2.4, 2.4), (-3, 5.2, 4.8), (2, 7.8, 6.6), (6.6, 7.2, 6.2), (10, 3.6, 3.4), (10.8, 1, 1)], p=2.1); dye(w, m, ([0x5a2412, 0x84381a, 0xb05626, 0xd07c38, 0xeaa458], dict(bias=.04, blot=.18, gloss=.25))); v.tint(m & (np.abs(((w.Y + .5 * w.X) / 4.2) % 1 - .5) < .13) & (w.Z > 0), [0x4a1c10, 0x5e2614]); v.tint(m & (abs(w.X + 3.0) < 1.0) & (abs(w.Y - 4) < 1.7) & (w.Z > 0), [0xffd898, 0xffecc0]); return v

# ---- 나머지 세 자리와 메뉴
def ripple(v, x, y, a, cols, R=(6.5, 10.5), half=.62, r=1.5, z=0.):
    for q in R: moon(v, x, y, a, q, r + .06 * q, cols, half, z, .6)
@icon('sk-rush', (.2, .12, 0), halo=.5)
def rush():
    """몰이 돌진: 몰이꾼의 꽹과리와 퍼지는 소리"""
    v = grid(15, 14, 6, 261); x0 = -3.4; d = np.hypot(v.X - x0, v.Y + .6); g = (d < 9.4) & (abs(v.Z - .09 * np.clip(7 - d, 0, 3)) < 1.5) | (abs(d - 8.9) < 1.1) & (abs(v.Z) < 2.6); dye(v, g, (GOLD, dict(bias=.06, blot=.10, gloss=.35))); v.tint(g & (abs(d - 5.6) < .6) & (v.Z > 0), GOLD[:2]); v.tint(g & (d < 2.6) & (v.Z > 0), GOLD[3:]); dye(v, v.line([(x0 - 5, 8.0, 0), (x0 - 2.6, 12.6, 0), (x0 + 2.6, 12.6, 0), (x0 + 5, 8.0, 0)], .8), ([0x8a1a20, 0xb42c28, 0xd24a38], {}))
    dye(v, v.cap((2.0, -12.6, 4.4), (-1.6, -3.0, 4.0), .95), (WOOD[1:], {})); bulb(v, (-2.2, -1.6, 3.8), 2.3, ([0x8a1a20, 0xb42c28, 0xd24a38, 0xf07a60])); ripple(v, x0 + 1.6, -.6, 0, FAST, (10.8, 15.2), .74, 1.7); return v
ROPE = [0x5c0f12, 0x8e1a18, 0xc22c22, 0xea5234, 0xff9468]; HIDE = [0x1d1720, 0x2f2530, 0x463846, 0x62505e, 0x826e78]
def cord(v, pts, r, cols=ROPE, twist=1.15, more=0.):
    """꼰 줄: 점들을 잇고 비스듬한 골을 판다. 먼저 빚은 것 위에도 얹힌다"""
    P = [np.array(p, float) for p in pts]; D = np.full(v.n, 9.); L = np.zeros(v.n); A = np.zeros(v.n); far = 0.
    for a, b in zip(P[:-1], P[1:]):
        d = b - a; l = np.sqrt(d @ d) + 1e-9; u = np.clip(((v.X - a[0]) * d[0] + (v.Y - a[1]) * d[1] + (v.Z - a[2]) * d[2]) / l / l, 0, 1); x, y, z = v.X - a[0] - u * d[0], v.Y - a[1] - u * d[1], v.Z - a[2] - u * d[2]; q = np.sqrt(x * x + y * y + z * z); k = q < D; D = np.where(k, q, D); L = np.where(k, far + u * l, L); n = np.array([-d[1], d[0], 0]) / (np.hypot(d[0], d[1]) + 1e-9); A = np.where(k, np.arctan2(z, x * n[0] + y * n[1]), A); far += l
    m = D < r; dye(v, m, (cols, dict(bias=.10, blot=.05, deep=.8))); g = (np.sin(L * twist + A * 1.0 + more) < -.35) & m; v.tint(g, cols[:2], grain=.2); return m
@icon('sk-rope', (.10, .30, 0), halo=.55)
def rope():
    """오랏줄: 붉은 올가미에 걸린 요괴. 줄 끝에는 놋쇠 추"""
    v = grid(15, 15, 11, 268); E = [0xffb52e, 0xffe27a]
    for q in (-1, 1): dye(v, v.cap((q * 2.6, 6.0, -.5), (q * 5.0, 12.6, .2), 1.9, .6), (BONE[1:], dict(bias=.1)))
    death(v, 0, 2.6, 0, 1.52, HIDE, E)
    loop = lambda y, t, R, D, a0=-np.pi, a1=np.pi, n=40: [(R * np.sin(a), y + t * np.sin(a) - .9 * np.cos(a), D * np.cos(a)) for a in np.linspace(a0, a1, n)]
    cord(v, loop(-3.4, .8, 10.8, 8.6), 1.95); cord(v, loop(-7.0, -.5, 9.6, 7.8), 1.95, more=2.)
    dye(v, v.ell((3.4, -5.6, 8.2), (2.9, 3.3, 2.0), 2.8), (ROPE[1:], dict(bias=.14))); cord(v, [(3.6, -7.2, 8.6), (5.6, -10.4, 8.6), (9.4, -11.9, 8.2), (14.2, -12.4, 7.6)], 1.8)
    cord(v, [(2.6, -7.0, 8.8), (.6, -10.2, 9.0), (-2.6, -12.0, 9.0)], 1.7, more=1.); dye(v, v.cap((-3.4, -12.3, 9.0), (-7.4, -13.2, 9.0), 2.1, 1.3), (GOLD[1:], dict(bias=.1, gloss=.4)))
    return v
CAPE = [0x3a2236, 0x53304c, 0x704566, 0x8e5c80, 0xad7a9c]; HAIR = [0x12111c, 0x1e1c2b, 0x2d2a3e, 0x403c55]; SKIN = [0xb06a48, 0xd8926a, 0xf2b48c, 0xffd0aa]; BOOT = [0x351e18, 0x50302a, 0x6e4634, 0x8c5f44]; DUSK = [0x16151f, 0x23222f, 0x343344, 0x4a495e]
@icon('sk-roll', (.16, .12, 0), halo=.7)
def roll():
    """구르기: 망토를 두르고 몸을 둥글게 만 기사를 감아 도는 바람"""
    v = grid(15, 15, 9, 266); a = np.arctan2(v.Y, v.X); r = np.hypot(v.X, v.Y); C = (CAPE, dict(bias=.08, blot=.08)); dye(v, v.ell((.6, -.4, 0), (6.6, 6.6, 5.4)), (DUSK, {}))
    shell = (r < 9.3) & (r > 5.8) & (abs(v.Z) < 6.6 - .05 * r * r * .5) & (((a > 1.9) | (a < -1.15))); dye(v, shell, C); v.tint(shell & (np.sin(a * 7 + v.Z * .35) > .45), CAPE[:3]); dye(v, v.ell((6.2, -4.6, 0), (4.9, 4.7, 4.8), 2.3), (HAIR, dict(bias=.1, blot=.22)))
    for z in (-2.8, 2.8): dye(v, v.cap((8.6, -7.0, z), (11.6, -9.4, z * 1.1), 1.5, .8), (BONE[1:], dict(bias=.1)))
    dye(v, v.ell((2.9, -1.8, 2.2), (2.6, 2.3, 2.6), 2.4), (SKIN, dict(bias=.06)))
    for z in (-2.9, 2.9): dye(v, v.cap((6.4, 1.6, z), (1.0, 6.4, z), 2.6, 2.4), (DUSK, dict(bias=.08))); dye(v, v.cap((-.6, 7.0, z), (-3.4, 8.8, z), 2.5, 2.1), (BOOT, dict(bias=.08)))
    dye(v, v.cap((-1.0, .6, 5.0), (4.6, 3.2, 5.2), 1.9, 1.7), (DUSK[1:], dict(bias=.1))); dye(v, v.ell((6.4, 3.8, 5.0), (1.9, 1.9, 1.9)), (SKIN[1:], dict(bias=.1)))
    for a0 in (.50, .50 + PI): P = [(12.6 * np.cos(q), 12.6 * np.sin(q)) for q in np.linspace(a0 + 1.9, a0 + .28, 26)]; lines(v, P, .7, 2.2, WIND, .6); head(v, 12.6 * np.cos(a0 + .30), 12.6 * np.sin(a0 + .30), a0 + .30 - PI / 2 - .12, 1.55, WIND[2:])
    return v
@icon('sk-roar', (.2, .1, 0), halo=.85)
def roar():
    """기합: 불길 속에 곧게 세운 칼"""
    v = grid(15, 16, 5, 262); great(v, 0, -4.6, 0, 2, 18.6); m = np.zeros(v.n, bool)
    for P, r in ((((-3, -9), (-15, -3), (-8.5, 5)), 5), (((3, -9), (15, -3), (9, 6.4)), 5), (((-4, -6), (-11, 4), (-6.4, 12)), 4.4), (((4, -6), (11, 4), (5.6, 13)), 4.4), (((0, -6), (-3, 6), (-1.4, 15.4)), 5), (((-7, -8), (-12, -8), (-13, -1)), 3), (((7, -8), (13, -8), (13.4, 0)), 3)): m |= tongue(v, P, r)
    layers(v, m, -3, -.4, BLAZE, 1.25); return v
@icon('sk-burst', (.2, .16, 0), halo=.85)
def burst():
    """용기 폭발: 땅에 꽂은 칼과 보랏빛 기둥"""
    v = grid(15, 16, 7, 263); great(v, 0, 5.4, PI, 2.0, 15); m = np.zeros(v.n, bool)
    for a, L, r in ((.30, 14.5, 3.4), (.78, 15, 3.8), (1.22, 15, 4.0), (1.92, 15, 4.0), (2.36, 15, 3.8), (2.84, 14.5, 3.4)): m |= tongue(v, ((0, -8), (np.cos(a + .25 * np.sign(a - 1.57)) * L * .6, -8 + np.sin(a) * L * .8), (np.cos(a) * L, -8 + np.sin(a) * L * 1.45)), r)
    layers(v, m, -4, -1.2, BURST + [0xf6ecff], 1.25, .65); soil(v, -10, 12.5, 6.6, deep=4.4)
    for x, z, h, l in ((-9, 2.0, 7, -.24), (9, 2.2, 7.6, .24), (-5, 4.4, 4.4, -.2), (5, 4.6, 4.6, .2)): spike(v, x, z, -10.8, h, 2.4, l, hot=BURST[2:], seed=x)
    return v
@icon('i-lamp', (.16, .0, 0), halo=.9)
def ilamp():
    """남은 점수: 불 켠 청사초롱"""
    v = grid(10, 15, 10, 265); q = np.hypot(v.X, v.Z); a = np.arctan2(v.X, v.Z); R = 7.4 + .9 * np.cos(v.Y * .22); body = (q < R) & (abs(v.Y + .5) < 8.6); rib = np.abs(np.sin(a * 4)) < .16
    v.put(body & (v.Y > -.5), [0xd8301e, 0xff5a34, 0xff8a4c], .3, glow=.62); v.put(body & (v.Y <= -.5), [0x1f62c8, 0x3f92f0, 0x7cc2ff], .3, glow=.62); v.tint(body & rib, [0x7a2018, 0x9c3020], grain=.3); v.put(body & (abs(v.Y + .5) < .8), [0xffd77a, 0xfff0b8], .3, glow=.7)
    for y, r in ((8.8, 5.6), (-9.8, 5.6)): dye(v, v.rod(y - .9, y + .9, r, r), (GOLD[:4], dict(bias=.08)))
    dye(v, v.rod(9.6, 11.4, 2.2, 2.2), (INK, {})); dye(v, torus(v, (0, 12.4, 0), 1.7, .75), (GOLD[1:], {})); dye(v, v.rod(-14.6, -10.4, 1.5, 1.0), (RED[:3], {})); return v
@icon('m-tree', (.26, .10, 0), halo=.4)
def tree():
    """스킬: 금줄을 두르고 등불을 건 당산나무"""
    v = grid(15, 15, 10, 264); T = ([0x4e2c1e, 0x6c3f28, 0x8a5636, 0xa8714a], dict(bias=.06, blot=.16)); dye(v, v.lathe([(-14, 6.0, 4.6), (-12, 3.6, 3.2), (-7, 2.7, 2.6), (-2, 2.5, 2.4)]), T)
    for P in (((0, -4, 0), (-5, .4, .6), (-10.4, 3.4, .4)), ((0, -4, 0), (5, .2, .6), (10.4, 3.0, .4)), ((0, -3, 0), (-2, 4, 0), (-4.4, 9, -.4)), ((0, -3, 0), (2.4, 4, 0), (4.6, 9, -.4))): dye(v, v.line(P, 1.9, 1.1), T)
    L = ([0x8a2318, 0xb23a22, 0xd75c2a, 0xf0863a, 0xffb060], dict(bias=.06, blot=.22))
    for x, y, z, r in ((-10.0, 5.2, .6, 4.4), (10.2, 4.8, .6, 4.4), (-5.0, 10.6, 0, 4.6), (5.0, 10.4, 0, 4.6), (0, 12.4, -1.4, 3.6)): dye(v, v.ell((x, y, z), (r, r * .74, r * .9), 2.3), L)
    q = (np.hypot(v.X, v.Z) < 3.8) & (abs(v.Y + 7.6) < 1.0); dye(v, q, (ROPE[2:], {})); v.put(v.box(-2.2, -.4, -11.2, -8.4, 3, 4.4) | v.box(.8, 2.4, -10.6, -8.4, 3, 4.4), [0xf4efe2, 0xffffff])
    for x, y, z in ((-8.6, -3.2, 2.0), (8.6, -3.6, 2.0), (0, 4.4, 2.6)): dye(v, v.cap((x, y + 2, z), (x, y + 4.4, z), .6), (INK, {})); v.put(v.ell((x, y - .4, z), (2.5, 2.8, 2.5), 2.8), [0xffb43c, 0xffd768, 0xfff0b0], .4, glow=.9); dye(v, v.ell((x, y + 2.1, z), (1.8, .8, 1.8), 3), (RED[:3], {})); dye(v, v.ell((x, y - 2.9, z), (1.8, .8, 1.8), 3), (RED[:3], {}))
    return v
def tree():
    """스킬: 금줄을 두르고 등불을 건 당산나무"""
    v = grid(14, 14, 10, 264); T = ([0x4e2c1e, 0x6c3f28, 0x8a5636, 0xa8714a], dict(bias=.04, blot=.16)); dye(v, v.lathe([(-13, 5.0, 4.4), (-11, 3.4, 3.1), (-6, 2.7, 2.6), (1, 2.4, 2.4)]), T)
    for p in ((-7, 4, 1), (7, 4, 1), (0, 6, -1)): dye(v, v.cap((0, -1.4, 0), p, 2.0, 1.2), T)
    R = [0x8a2318, 0xb23a22, 0xd75c2a, 0xf0863a]; L = (R, dict(bias=.05, blot=.2))
    for x, y, z, r in ((0, 8.0, -1, 6.0), (-7.4, 5.4, 0, 5.2), (7.6, 5.2, 0, 5.2), (-3.4, 9.2, 2.4, 4.6), (4.0, 9.0, 2.2, 4.6), (0, 4.8, 4, 4.0)): dye(v, v.ell((x, y, z), (r, r * .82, r)), L)
    dye(v, abs(v.Y + 7.2 + .10 * v.X) + 0 * v.X < 0, T); q = (np.hypot(v.X, v.Z) < 3.7) & (abs(v.Y + 6.8) < .9); dye(v, q, (ROPE[2:], {}))
    for x, y, z in ((-7.6, -3.0, 2.6), (7.4, -2.4, 2.8)): dye(v, v.cap((x, y + 1, z), (x, y + 4, z), .6), (INK, {})); v.put(v.ell((x, y - .6, z), (2.3, 2.7, 2.3), 2.6), [0xffb43c, 0xffd768, 0xfff0b0], .4, glow=.9); dye(v, v.ell((x, y + 1.8, z), (1.7, .8, 1.7), 3), (RED[:3], {})); dye(v, v.ell((x, y - 3.0, z), (1.7, .8, 1.7), 3), (RED[:3], {}))
    return v
# ---- 오방신: 담은 도깨비불에 따라 바뀌는 다섯 신수. 몸은 gods.py 와 같은 빛깔로 얼굴만 크게 빚는다
GUM = [0x3a0c10, 0x6e181a, 0xa42c28]; IVORY = [0xb8a888, 0xe4d8b8, 0xfffbe8]
def claw(v, a, b, r, cols=IVORY, glow=0): m = v.cap(a, b, r, .45); v.put(m, cols, .25, **(dict(glow=glow) if glow else {})); return m
def tuft(v, a, b, r, cols, mid=None, glow=0.):
    """뒤로 뻗치며 뾰족해지는 털 한 가닥"""
    m = (v.line([a, mid, b], r, .5) if mid else v.cap(a, b, r, .5)) & ~v.on; dye(v, m, (cols, dict(bias=.06, deep=1.1, blot=.08, glow=glow) if glow else dict(bias=.06, deep=1.1, blot=.08)))
def glare(v, x, y, z, s, k, cols, slant=.46, wide=2.1):
    """사납게 치켜뜬 눈. k 좌우"""
    u, w = (v.X - x) * k, v.Y - y; f = v.on & (v.Z > z); v.put(f & (abs(u) < wide * s + .9) & (abs(w - slant * u) < 1.75 * s), 0x0a080c); v.put(f & (abs(u) < wide * s) & (abs(w - slant * u) < .85 * s), cols, .3, glow=1.)
@icon('sk-baekho', (.16, .06, 0), halo=.6)
def baekho():
    """백호: 이마에 임금 왕 자를 새긴 흰 범의 포효"""
    v = grid(16, 16, 12, 281); F = [0x343e54, 0x59667f, 0x8593ab, 0xb0bccd, 0xd4dce8, 0xf2f6fb]; K = [0x10131f, 0x1d2233, 0x323a52]; B = [0x4f9fd8, 0x8fdcff, 0xe8fbff]
    for k in (-1, 1):
        for a, b in (((k * 8, 5, -2), (k * 14.6, 12.6, -4)), ((k * 9, 1, -1), (k * 15.4, 5.0, -3)), ((k * 9, -4, 0), (k * 15.0, -4.4, -2)), ((k * 7.4, -7.4, 0), (k * 12.6, -11.6, -1))): tuft(v, a, b, 2.9, F[1:])
        dye(v, v.ell((k * 7.6, 9.4, -1), (3.7, 4.2, 2.2)), (F[1:], {})); v.put(v.ell((k * 7.6, 9.2, .6), (2.1, 2.5, 1.6)) & v.on, K)
    dye(v, v.ell((0, 1.0, 0), (10.6, 9.6, 8.2), 2.3), (F[1:], dict(bias=.02, blot=.08))); dye(v, v.ell((0, -10.6, 3.6), (5.2, 3.2, 5.0), 2.5), (F[:-1], dict(bias=.02)))
    for k in (-1, 1): dye(v, v.ell((k * 3.0, -3.4, 7.0), (3.9, 3.0, 3.6), 2.3), (F[2:], dict(bias=.12)))
    v.put(v.on & (v.Z > 3.4) & (abs(v.X) < 4.9 - .18 * abs(v.Y + 7.6)) & (v.Y < -5.6) & (v.Y > -10.4), GUM[:2], .3); dye(v, v.ell((0, -10.0, 7.0), (2.3, 1.1, 2.6)), ([0x8a3038, 0xc4565a, 0xe88a86], {}))
    for k in (-1, 1):
        claw(v, (k * 3.3, -5.0, 9.2), (k * 3.4, -10.4, 9.8), 1.35, [0xc4ccdb, 0xeef3fb, 0xffffff]); claw(v, (k * 2.7, -11.0, 7.6), (k * 2.7, -7.6, 8.4), 1.05, [0xc4ccdb, 0xeef3fb, 0xffffff]); claw(v, (k * 1.1, -5.4, 10), (k * 1.1, -7.2, 10.2), .8, [0xeef3fb, 0xffffff])
        glare(v, k * 4.9, 1.0, 3.0, 1., k, B); dye(v, v.cap((k * 1.5, 2.0, 8.0), (k * 9.0, 6.4, 4.0), 1.25, .9), (K, {}))
        for y, l in ((-1.4, 5.2), (-4.0, 4.0)): front(v, (abs(v.Y - y - .25 * (abs(v.X) - 7)) < .75) & (v.X * k > 10.8 - l) & (v.X * k > 7.0), K)
        front(v, (abs(v.Y - 7.4 - .5 * (abs(v.X) - 5.4)) < .8) & (v.X * k > 4.9) & (v.X * k < 9.4), K)
    dye(v, v.ell((0, -1.6, 9.6), (2.5, 1.6, 1.8)), ([0x2a1620, 0x6a3a44, 0xa46068], {})); front(v, (abs(v.X) < 3.1) & ((abs(v.Y - 4.6) < .55) | (abs(v.Y - 6.9) < .55) | (abs(v.Y - 9.2) < .55)) | (abs(v.X) < .6) & (abs(v.Y - 6.9) < 2.4), K); return v
def _drake(v, C, H, E, horn=(0xc8b088, 0xe8d8b0, 0xfff8e0)):
    """입을 벌리고 오른쪽을 보는 용의 옆얼굴"""
    for a, m, b, r in (((-4, 4, 0), (-9, 7.6, 0), (-15.2, 7.0, 0), 2.9), ((-5, 1, 1), (-10, 2.6, 1), (-15.6, .6, 1), 3.0), ((-5, -2.4, 1), (-10, -3.2, 1), (-14.8, -6.6, 1), 2.9), ((-3.6, -5.2, 1), (-7.4, -8.0, 1), (-10.8, -12.6, 1), 2.6), ((0, -6.2, .6), (-2.0, -10.0, .6), (-4.4, -14.4, .6), 2.1)): tuft(v, a, b, r, H, m, .22)
    for z in (-2.4, 2.6): dye(v, v.line([(-1.8, 6.0, z), (-5.0, 10.0, z), (-10.6, 12.2, z), (-14.6, 15.4, z)], 1.75, .6) & ~v.on, (list(horn), dict(bias=.05))); dye(v, v.cap((-7.4, 11.2, z), (-7.0, 15.4, z), 1.1, .5) & ~v.on, (list(horn), {}))
    dye(v, v.cap((-3.4, 1.4, 0), (2.4, 2.0, 0), 5.9, 4.9) | v.cap((2, 1.9, 0), (10.6, .9, 0), 3.9, 3.0) | v.ell((11.4, 2.2, 0), (3.0, 2.5, 3.2)), (C, dict(bias=.05, blot=.12)))
    dye(v, v.cap((-2.4, -3.2, 0), (8.4, -8.2, 0), 2.7, 1.9), (C[:-1], dict(bias=.02))); v.put((v.Y < 1.0 - .10 * v.X) & (v.Y > -2.7 - .46 * (v.X + 2.4)) & (v.X > -2.6) & (v.X < 9) & (abs(v.Z) < 2.8) & ~v.on, GUM, .3); dye(v, v.line([(0, -3.4, 0), (5, -4.8, 0), (10.2, -4.0, 0)], 1.4, .7), ([0xa42c28, 0xe0604a, 0xff9a78], dict(glow=.3)))
    for x, l in ((11.0, 6.2), (7.4, 2.6), (4.2, 2.8)): claw(v, (x, -1.2, 2.8), (x + .3, -1.4 - l, 3.2), 1.25, [0xe4d8b8, 0xfffbe8])
    for x, l in ((8.4, 4.6), (4.8, 2.4)): claw(v, (x, -7.0 + (8 - x) * .42, 2.4), (x + .4, -6.6 + (8 - x) * .42 + l, 2.8), 1.15, [0xe4d8b8, 0xfffbe8])
    v.put(v.on & (np.hypot(v.X - 12.0, v.Y - 2.9) < 1.0) & (v.Z > 1.6), 0x0a0608); dye(v, v.line([(6.6, 4.6, 3.0), (2.4, 6.2, 4.4), (-3.4, 9.2, 4.0)], 1.9, .8), (C[2:], dict(bias=.12)))
    u, w = v.X - 2.4, v.Y - 3.2; f = v.on & (v.Z > 2.6); v.put(f & (abs(u) < 3.4) & (abs(w + .42 * u) < 1.7), 0x0a080c); v.put(f & (abs(u) < 2.5) & (abs(w + .42 * u) < .75), E[:1], glow=1.); v.put(f & (abs(u - .4) < .6) & (abs(w + .42 * u) < .75), 0x0a080c)
    return v
@icon('sk-cheong', (-.14, .10, 0), halo=.6)
def cheong():
    """청룡: 비췻빛 비늘에 연둣빛 갈기가 날리는 용"""
    v = _drake(grid(17, 17, 9, 282), [0x062c24, 0x0b4636, 0x146549, 0x23895b, 0x43b072, 0x8fe0a0], [0x1c7a55, 0x34a468, 0x62cb80, 0xb4f0b0, 0xf0ffe0], [0xeaff7a, 0xffffe0]); lines(v, [(11.4, 3.6, 4), (14.6, 7.0, 4), (13.0, 11.4, 4), (8.6, 12.8, 4)], .9, .6, [0xb4f0b0, 0xf0ffe0], .5); return v
@icon('sk-hwang', (.14, .06, 0), halo=.65)
def hwang():
    """황룡: 마주 보는 금빛 용의 얼굴. 갈기가 해처럼 뻗는다"""
    v = grid(17, 17, 12, 283); C = [0x4a250a, 0x733d0e, 0xa35c14, 0xd2861f, 0xf3b13a, 0xffe08a]; H = [0xa5470f, 0xd06a18, 0xf0952a, 0xffbf4c, 0xfff0a8]; N = [0xc8b088, 0xe8d8b0, 0xfff8e0]
    for k in (-1, 1):
        for a, b, r in (((k * 5, 6, -3), (k * 9.0, 15.6, -4), 2.6), ((k * 7, 4, -3), (k * 15.4, 9.6, -4), 2.9), ((k * 7, 0, -2), (k * 16.2, 2.0, -3), 2.9), ((k * 7, -4, -2), (k * 14.8, -5.8, -3), 2.8), ((k * 5, -7, -1), (k * 10.6, -12.6, -2), 2.6)): tuft(v, a, b, r, H, None, .2)
        dye(v, v.line([(k * 3.6, 7.0, -1), (k * 5.4, 11.0, -1), (k * 4.2, 15.8, -2)], 1.9, .6), (N, dict(bias=.05))); dye(v, v.cap((k * 5.2, 10.4, -1), (k * 9.0, 13.2, -1), 1.3, .5), (N, {}))
    dye(v, v.ell((0, 1.6, -1), (7.8, 7.4, 6.4), 2.4) | v.cap((0, 1.4, 2), (0, -3.4, 7), 5.2, 4.4), (C, dict(bias=.06, blot=.10))); dye(v, v.ell((0, -11.2, 2.4), (4.4, 2.5, 4.4), 2.5), (C[:-1], {}))
    v.put(v.on & (v.Z > 1.6) & (abs(v.X) < 4.3) & (v.Y < -6.4) & (v.Y > -10.8), GUM[:2], .3); dye(v, v.ell((0, -10.4, 5.4), (2.0, 1.0, 2.2)), ([0xa42c28, 0xe0604a, 0xff9a78], {}))
    for k in (-1, 1):
        dye(v, v.ell((k * 2.4, -2.4, 10.0), (2.1, 1.9, 1.9)), (C[3:], dict(bias=.12))); v.put(v.on & (np.hypot(v.X - k * 2.6, v.Y + 2.9) < .95) & (v.Z > 10.0), 0x1a0a06); claw(v, (k * 3.7, -5.6, 8.0), (k * 3.9, -11.0, 8.4), 1.35); claw(v, (k * 1.3, -6.2, 9), (k * 1.3, -8.2, 9.4), .9); claw(v, (k * 2.8, -11.4, 5.8), (k * 2.8, -8.2, 6.6), 1.05)
        glare(v, k * 4.7, 2.4, 1.0, 1., k, [0xff5a1c, 0xffd05a]); dye(v, v.line([(k * 1.4, 2.6, 6.4), (k * 5.0, 5.6, 5.0), (k * 9.4, 8.6, 2.0)], 1.9, .8), (C[3:], dict(bias=.10)))
        lines(v, [(k * 4.0, -3.6, 10), (k * 9.4, -6.2, 10), (k * 13.6, -3.0, 10), (k * 13.0, 2.2, 10)], 1.0, .6, [0xffbf4c, 0xfff0a8], .5)
    for y in (0.4, 3.4, 6.4): dye(v, v.ell((0, y, 6.2 - y * .36), (1.7, 1.3, 1.6)), (C[3:], dict(bias=.14)))
    return v
@icon('sk-jujak', (.10, .04, 0), halo=.75)
def jujak():
    """주작: 두 날개를 치켜든 불의 새"""
    v = grid(17, 17, 8, 284); C = [0x7a1010, 0xb4200f, 0xe8481a, 0xff8a2c]; F = [0x7c0e10, 0xb8220f, 0xee4f16, 0xff9a24, 0xffdf66, 0xfffce0]
    for k in (-1, 1):
        for i in range(6): a = (62 - i * 17) * np.pi / 180; L = (17.4, 17.0, 15.6, 13.4, 11.0, 8.4)[i]; x0, y0 = k * (2.6 + .2 * i), 1.6 - i * .7; lines(v, [(x0, y0), (k * (2.6 + np.cos(a + .30) * L * .55), y0 + np.sin(a + .30) * L * .55), (k * (1.6 + np.cos(a) * L), y0 - 1 + np.sin(a) * L)], 2.1 - .1 * i, .9, F, .45, z=-1.2 + .5 * (i % 2))
        lines(v, [(k * 1.2, -6.6), (k * 4.4, -10.0), (k * 8.0, -15.4)], 1.3, 1.5, F, .45, z=-.4)
    lines(v, [(0, -6), (0, -11), (0, -16.6)], 1.4, 1.7, F, .45, z=0)
    for x, y in ((0, -14.6), (7.0, -13.8), (-7.0, -13.8)): v.put(v.on & (np.hypot(v.X - x, v.Y - y) < 1.05) & (v.Z > -1.5), 0x8a1410)
    dye(v, v.ell((0, -2.6, 1.8), (3.5, 5.0, 3.2), 2.2), (C, dict(bias=.05, glow=.18))); dye(v, v.cap((0, 1.0, 2.6), (0, 5.6, 3.4), 2.5, 2.1), (C, dict(bias=.10, glow=.18)))
    for x, h, l in ((0, 16.4, 0), (2.4, 14.0, 1), (-2.4, 14.0, 1)): lines(v, [(x * .5, 9.2), (x * .9, (9.2 + h) / 2), (x * 1.5, h)], 1.15, .5, F[3:], .7, z=2.0)
    dye(v, v.ell((0, 7.8, 3.6), (3.4, 2.9, 3.4)), (C[1:], dict(bias=.14, glow=.18))); claw(v, (0, 7.2, 6.4), (0, 3.6, 8.2), 1.75, [0xd08a18, 0xffc83c, 0xfff0a8])
    for k in (-1, 1): u, w = v.X - k * 2.0, v.Y - 8.6; f = v.on & (v.Z > 4.6); v.put(f & (abs(u) < 1.7) & (abs(w - .45 * k * u) < 1.2), 0x1c0406); v.put(f & (abs(u) < 1.1) & (abs(w - .45 * k * u) < .62), 0xfff3a0, glow=1.)
    for y, w in ((-.4, 2.4), (-2.6, 2.8), (-4.8, 2.2)): front(v, (abs(v.X) < w) & (abs(v.Y - y + .45 * abs(v.X)) < .62) & (v.Z > 2), [0xffa02a, 0xffd860])
    return v
@icon('sk-hyeonmu', (.20, .34, 0), halo=.6)
def hyeonmu():
    """현무: 금 간 등껍질에서 푸른 빛이 새고, 뱀이 그 위로 고개를 든다"""
    v = grid(16, 17, 15, 285); S = [0x070c18, 0x0d172b, 0x15243f, 0x1f3658, 0x325481, 0x6489b8]; L = [0x0e2429, 0x183a3f, 0x275757, 0x3d7a73, 0x66a394, 0xa4d2bc]; A = [0x123158, 0x1c5088, 0x3580bc, 0x6cb8e4, 0xc2ecff]; G = [0x1a86d8, 0x46c2ff, 0xc4f4ff]
    R = np.hypot(v.X / 13.4, (v.Z + 1) / 12.0); dome = -4.4 + 10.2 * np.sqrt(np.clip(1 - R ** 2.4, 0, 1)); m = (R < 1) & (v.Y > -6.0) & (v.Y < dome); dye(v, m, (S, dict(bias=.08, deep=1.2)))
    P = [(0, 0), *[(np.sin(a) * 7.2, np.cos(a) * 6.6 - 1) for a in np.arange(6) * np.pi / 3 + np.pi / 6], *[(np.sin(a) * 13.2, np.cos(a) * 12 - 1) for a in np.arange(12) * np.pi / 6]]; d = np.sort(np.stack([np.hypot(v.X - x, v.Z - z) for x, z in P]), 0); v.put(m & (d[1] - d[0] < 1.15) & (v.Y > dome - 1.9), G, .3, glow=.8); v.nudge(m & (d[0] < 1.6), 1)
    rim = (abs(R - .98) < .09) & (abs(v.Y + 5.2) < 1.5); dye(v, rim, (S[2:], dict(bias=.12)))
    for k in (-1, 1): dye(v, v.cap((k * 9.0, -6.6, 6.4), (k * 10.0, -12.4, 7.6), 3.3, 2.9), (L, dict(bias=.04))); [claw(v, (k * 10.0 + x, -12.6, 9.8), (k * 10.4 + x * 1.2, -14.6, 12.2), 1.05) for x in (-2, 0, 2)]; dye(v, v.cap((k * 9.4, -6.6, -7), (k * 10.4, -12.0, -7.6), 3.0, 2.6), (L[:-1], {}))
    dye(v, v.cap((0, -7.4, 8.6), (0, -7.0, 12.0), 3.3, 3.3) | v.ell((0, -6.6, 12.6), (3.9, 3.2, 2.9), 2.4), (L, dict(bias=.06))); v.put(v.on & (v.Z > 11.4) & (abs(v.X) < 2.7) & (abs(v.Y + 8.7 - .10 * abs(v.X)) < .6), 0x0a1214)
    for k in (-1, 1): glare(v, k * 2.1, -5.9, 12.0, .62, k, [0x8fe6ff, 0xf0fcff], .4, 2.0)
    dye(v, v.line([(-9.6, 1.0, -5), (-6.0, 5.4, 1.0), (1.0, 6.0, 4.6), (6.6, 6.6, 1.6), (4.6, 9.0, -2.0), (-.6, 11.2, -.4), (-.6, 13.0, 2.6)], 2.3, 1.7), (A, dict(bias=.08, deep=1.1))); dye(v, v.ell((-.6, 13.6, 4.8), (2.9, 2.2, 3.4), 2.3), (A[1:], dict(bias=.10)))
    for k in (-1, 1): v.put(v.on & (abs(v.X + .6 - k * 1.7) < .85) & (abs(v.Y - 14.1 - .3 * k * (v.X + .6 - k * 1.7)) < .65) & (v.Z > 6.2), 0xfffbe0, glow=1.); claw(v, (-.6 + k * 1.2, 12.4, 7.4), (-.6 + k * 1.2, 10.4, 7.8), .7)
    return v
@icon('sk-gods', (.14, .12, 0), halo=.8)
def gods():
    """오방신: 검은 거울을 둘러싼 다섯 빛깔의 불"""
    v = grid(16, 16, 7, 286); q = np.hypot(v.X, v.Y); dye(v, (q < 5.6) & (abs(v.Z) < 1.8), ([0x14121c, 0x22202e, 0x343244, 0x4a4860], dict(bias=.05))); dye(v, (abs(q - 5.9) < 1.15) & (abs(v.Z) < 2.4), (GOLD, dict(bias=.06)))
    for i, c in enumerate(([0xa81c10, 0xff6a24, 0xfff0b0], [0x8a5208, 0xe9a21c, 0xfff0b0], [0x5a6a94, 0xc4d2ee, 0xffffff], [0x123a9c, 0x3f9cff, 0xdff4ff], [0x0f6b2c, 0x4fd35a, 0xe9ffd0])):
        w = tilt(v, 0, 0, -i * 2 * np.pi / 5); u = (w.Y - 7.4) / 9.2; b = .9 * np.sin(u * 5.2 + .4); r = 3.9 * np.clip(1 - u, 0, 1) ** .78 * np.clip(u * 5 + .45, 0, 1); d = np.hypot(w.X - b, w.Z * 1.2) / np.maximum(r, .2); side = np.hypot(abs(w.X) - 3.0 - np.clip(w.Y - 8.6, 0, 4) * .35, w.Z * 1.2) / np.maximum(1.5 * np.clip(1 - (w.Y - 8.2) / 4.4, 0, 1), .2); m = ((d < 1) & (u > 0) | (side < 1) & (w.Y > 8.0)) & ~v.on
        v.put(m, c[0], glow=.8); v.put(m & (d < .78), c[1], glow=.9); v.put(m & (d < .42) & (u < .62), c[2], glow=.95)
    lines(v, spin(4.2, .6, .4, 1.1), .9, .6, [0x6430bc, 0xa873ff, 0xf3e8ff], .9, z=2.4); return v
if __name__ == '__main__':
    mine = [n for n, (f, *_) in _ALL.items() if f.__module__ == '__main__']; a = sys.argv[1:]; out = a.pop() if a and '/' in a[-1] else OUT; make(a or mine, out)
