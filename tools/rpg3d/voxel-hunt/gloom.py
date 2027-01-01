"""승급 시험장 "장승고개"의 어둠: 어둑시니(작은 것), 큰 어둑시니, 마당 밑에서 입을 벌리는 큰 어둠의 송곳니(얼굴은 땅에 어리는 그늘이라 hunt/trial.js 가 그린다).
어둑시니는 모양 없는 어둠이라 무서워할수록 커지고, 맞서면 흩어진다. 몸은 찢어진 그늘이고, 눈과 입에서만 차가운 달빛이 샌다.
크기가 달라도 한 칸은 늘 2.5cm 다. 부위마다 관절이 원점이고 앞이 +z. 움직임은 hunt/gloom.js."""
import numpy as np
from vox import Vox, hsh, nd, rgb
from people import both
from beasts import spike, pit, patch, add, bare, front, tooth, around
U = .025
NIGHT = [0x050409, 0x0c0a15, 0x161223, 0x231c36, 0x352b4b, 0x4c3f66, 0x695985]          # 밤: 보랏빛이 도는 먹빛
RIM = [0x6f66b4, 0x9a93dc, 0xc6c2f4]          # 찢어진 끝에 맺힌 달빛
MOON = {'#': (0x05040a, 0), 'k': (0x15122a, .1), 'r': (0x3c3a8c, .5), 'y': (0x8088ea, .75), 'w': (0xc4d0ff, .95), 'W': (0xffffff, 1.)}          # 눈과 입에서 새는 달빛

def tatter(v, a, b, r, bend=(0, 0, 0), tip=True, **k):
    """찢어진 그늘 한 가닥. 끝에는 달빛이 맺힌다"""
    m = spike(v, a, b, r, NIGHT, bend, **k); a, b = np.array(a, float), np.array(b, float)
    if tip: d = np.sqrt((v.X - b[0]) ** 2 + (v.Y - b[1]) ** 2 + (v.Z - b[2]) ** 2); v.put(m & (d < 2.6) & (v.rough > .35), RIM[:2], grain=.6, glow=.42)
    return m
def folds(v, m, n, deep=1, lean=.06, seed=0.):
    """위에서 아래로 흐르는 결"""
    a = np.arctan2(v.X, v.Z); w = np.sin(a * n + v.Y * lean * 2. + 1.6 * np.sin(v.Y * .07 + seed) + seed); v.nudge(m & (w < -.62), -deep); v.nudge(m & (w > .80), 1)
def hem(v, m, top, n, seed=0.):
    """밑단: 가닥마다 길이가 다르게 찢는다"""
    a = np.arctan2(v.X, v.Z) + .03 * np.sin(v.Y * .4); i = np.floor((a + np.pi) / 6.2832 * n); u = ((a + np.pi) / 6.2832 * n) % 1; low = top * (1.25 * hsh(i, 3. + seed) ** 1.5) + top * .8 * np.abs(u - .5) ** 1.6 * 2; v.cut(m & (v.Y < low))
    v.nudge(v.on & m & (v.Y < low + top * .5), -1)

def draw(k, w, h, f):
    """가로 w, 세로 h(크기 1 일 때의 칸)인 그림을 셈으로 그린다. f(가로 -1~1, 위에서 아래로 0~1) 는 글자 배열(빈칸은 없음)"""
    a, b = int(round(w * k)), int(round(h * k)); x = (np.arange(a) + .5) / a * 2 - 1; y = (np.arange(b) + .5) / b; X, Y = np.meshgrid(x, y); return [''.join(r) for r in f(X, Y)]
def pickc(d, *steps):
    """d 가 작을수록 앞 글자. steps: (경계, 글자) …"""
    out = np.full(d.shape, ' ', '<U1')
    for lim, c in reversed(steps): out[d < lim] = c
    return out
def slit(open_=1., *steps):
    """째진 눈(왼쪽). 안쪽이 낮고 바깥이 높이 치켜 올라간다"""
    def f(x, y): v = 1 - y * 2; u = -x; mid = -.34 + .50 * u; half = np.sqrt(np.clip(1 - u * u, 0, 1)) * .52 * open_ * (1 + .25 * u); d = np.abs(v - mid) / np.maximum(half, 1e-3) + .22 * (1 - u); d = np.where((half < .08) | (v > mid + half * .55 + .12 * u), 9, d); return pickc(d, *steps)
    return f
def wail(wide=1., *steps):
    """길게 찢어져 울부짖는 입. 가장자리가 너덜너덜하다"""
    def f(x, y): rag = .16 * hsh(np.floor(y * 9), np.sign(x), 4.) + .05 * np.sin(y * 23); half = (.34 + .62 * np.sin(np.clip(y, 0, 1) ** .78 * np.pi) ** .8) * wide - rag; d = np.maximum(np.abs(x) / np.maximum(half, .02), np.abs(y - .5) * 2 * .98); d = np.where(half < .06, 9, d); return pickc(d, *steps)
    return f

def phantom(s=1., seed=7, horns=0, faces=0):
    """몸, 머리, 팔 둘(위팔과 손), 뒤로 끌리는 자락, 바닥에 스민 그늘. s 는 크기: 결과 이빨의 굵기는 그대로 두고 덩이만 키운다"""
    P = {}; S = lambda *a: tuple(q * s for q in a) if len(a) > 1 else a[0] * s; r = np.random.default_rng(seed); E = lambda *a: int(np.ceil(a[0] * s)) + 3
    # 몸 (원점: 땅). 치마처럼 찢어진 밑단, 잘록한 허리, 높이 솟은 어깨와 굽은 등
    v = Vox((-E(26), 0, -E(30)), (E(26), E(70), E(22)), seed); skirt = v.lathe([(0, *S(16.5, 15), S(-5)), (S(9), *S(12.2, 11), S(-3)), (S(20), *S(8.6, 7.6), 0), (S(29), *S(9.6, 7.8), S(1)), (S(40), *S(13.5, 9.6), S(.5)), (S(50), *S(13., 9.4), S(-2)), (S(58), *S(6.5, 6.), S(-5))])
    m = skirt | v.ell(S(0, 49, -6), S(11.5, 9.5, 9.5)) | v.ell(S(11.2, 46.5, -1), S(7.2, 7., 7.2)) | v.ell(S(-11.2, 46.5, -1), S(7.2, 7., 7.2)); v.clay(m, NIGHT, bias=.0, deep=1.25, blot=.26, grain=.05); folds(v, m & (v.Y < S(40)), 11); hem(v, m, S(13), int(15 * s ** .5), seed)
    for a, b, q, c in (((0, 52, -9), (-2, 68, -22), 4.4, 1.5), ((6, 50, -7), (12, 66, -18), 4., 1.4), ((-6, 50, -7), (-13, 64, -19), 4., 1.4), ((12, 48, -3), (23, 60, -11), 3.8, 1.2), ((-12, 48, -3), (-24, 58, -12), 3.8, 1.2), ((3, 44, -12), (5, 50, -27), 3.8, 1.5), ((-4, 40, -11), (-8, 45, -26), 3.6, 1.5), ((8, 34, -9), (14, 36, -22), 3.2, 1.2), ((-8, 32, -8), (-15, 33, -21), 3.2, 1.2), ((0, 30, -9), (1, 29, -24), 3.4, 1.2)): tatter(v, S(*a), S(*b), S(q), (0, S(c), 0), bias=.05)          # 등에서 일렁이는 가닥
    ribs = v.on & (v.Z > 0) & (np.abs(v.X) > S(1.6)) & (np.abs(v.X) < S(9)) & (v.Y > S(30)) & (v.Y < S(43)) & ((v.Y - .25 * np.abs(v.X)) % (4.2 * s ** .5) < 1.3 * s ** .3); v.nudge(ribs, -2)          # 앙상한 가슴
    v0 = None
    if faces:          # 삼킨 것들의 얼굴: 몸 여기저기에서 눈을 뜬다
        for x, y, q in faces: e = draw(q, 9, 6, slit(1.25, (1.05, '#'))); pit(v, S(x) - 5.4 * q, S(y), e, 2, flip=False); pit(v, S(x) + 5.4 * q, S(y), e, 2, flip=True); pit(v, S(x), S(y) - 9.5 * q, draw(q, 8, 11, wail(1., (1.02, '#'))), 3)
    v.finish(); P['body'] = v
    if faces:
        g = Vox(v.lo, v.lo + np.array(v.n), 3); g.shut = v.on
        for x, y, q in faces: e = draw(q, 9, 6, slit(.9, (.42, 'W'), (.75, 'w'), (1., 'y'))); add(g, v, e, S(x) - 5.4 * q, S(y), MOON, flat=1); add(g, v, e, S(x) + 5.4 * q, S(y), MOON, flat=1, flip=True); add(g, v, draw(q, 8, 11, wail(.84, (.5, 'y'), (.95, 'r'))), S(x), S(y) - 9.5 * q, MOON, flat=1)
        P['many'] = g
    # 머리 (원점: 목). 두건처럼 드리운 그늘 속에 얼굴이 파묻혔다
    k = s ** .86; H = lambda *a: tuple(q * k for q in a) if len(a) > 1 else a[0] * k; E = lambda a: int(np.ceil(a * k)) + 3
    v = Vox((-E(17), -E(24), -E(34)), (E(17), E(32), E(16)), seed + 1); m = v.ell(H(0, 3.8, 1.), H(9.6, 10.8, 9.6), 2.2) | v.cap(H(0, -1, 3.4), H(0, -12.5, 5.6), H(7.9), H(5.4)) | v.cap(H(0, 7, -3), H(0, 7, -13), H(8.), H(4.6)); v.clay(m, NIGHT, bias=.03, deep=1.25, blot=.22, grain=.05); folds(v, m & (v.Z < H(3)), 7, seed=2.)
    for a, b, q, c in (((0, 11, -4), (2, 27, -24), 6., 3.5), ((5, 9, -5), (11, 20, -25), 4.6, 2.6), ((-5, 9, -5), (-12, 18, -26), 4.6, 2.6), ((0, 5, -11), (-1, 9, -32), 4.4, 1.6), ((7.5, 3, -4), (14, 6, -21), 3.4, 1.4), ((-7.5, 3, -4), (-13.5, 4, -22), 3.4, 1.4), ((6, -6, 1), (10, -13, -11), 2.6, .8), ((-6, -6, 1), (-9.5, -15, -10), 2.6, .8)): tatter(v, H(*a), H(*b), H(q), (0, H(c), 0), bias=.04)          # 뒤로 흩날리는 어둠
    for i in range(horns):          # 머리 위로 갈라진 뿔 같은 그늘
        for sgn in (1, -1): x = 5. + 3.4 * i; tatter(v, H(sgn * x, 9 - 2 * i, 1), H(sgn * (x + 9 + 2 * i), 26 - 6 * i, -4 + i), H(2.7), (sgn * H(4.2), H(-2.5), 0), bias=.06); tatter(v, H(sgn * (x + 7.4), 16 - 3 * i, -1), H(sgn * (x + 12.5), 20 - 4 * i, 3), H(1.5), (0, 0, 0), bias=.06)
    for sgn in (1, -1): v.clay(v.cap(H(sgn * .6, 4.4, 10.4), H(sgn * 9., 11.2, 5.4), H(2.1), H(1.2)), NIGHT, bias=.16)          # 치켜 올라간 눈두덩
    for sgn in (1, -1): v.cut(v.ell(H(sgn * 8.6, -3.2, 7.6), H(2.3, 4.6, 3.6)))          # 패인 볼
    v1 = bare(v); ex, ey, my = H(5.), H(3.9), H(-8.6); eye = draw(k, 9.5, 8, slit(1.3, (1.05, '#'))); pit(v, -ex, ey, eye, max(3, round(2.6 * k))); pit(v, ex, ey, eye, max(3, round(2.6 * k)), flip=True)
    pit(v, 0, my, draw(k, 11.5, 17, wail(1., (1.04, '#'))), max(4, round(4 * k))); v0 = bare(v)
    for x, y0, y1, q in ((-2.6, -1, -13, .62), (-.3, 0, -16, .5), (1.9, -1, -14.5, .66)): y = np.linspace(y0, y1, 9) * k; z = lambda yy: (front(v1, x * k, yy) or 0) + v.lo[2] - .4 * k; m = v.line([(x * k + .5 * np.sin(t * 2.1 + x), t, z(np.clip(t, H(-14), H(-3)))) for t in y], H(q) + .25); v.clay(m, NIGHT[:3], bias=.12)          # 입을 가로질러 늘어진 어둠의 가닥
    v.finish(); P['head'] = v; n = max(1, round(k * .8))
    G = lambda a, b: (lambda e: add(add(e, v0, a, ex, ey, MOON, flat=n, flip=True), v0, b, 0, my, MOON, flat=n))(patch(v0, a, -ex, ey, MOON, flat=n))
    P['eyes'] = G(draw(k, 9.5, 8, slit(.72, (.40, 'W'), (.72, 'w'), (.95, 'y'), (1.08, 'r'))), draw(k, 11.5, 17, wail(.74, (.22, 'y'), (.52, 'r'), (.96, 'k')))); P['brow'] = G(draw(k, 9.5, 8, slit(1.02, (.55, 'W'), (.84, 'w'), (1.06, 'y'))), draw(k, 11.5, 17, wail(.92, (.26, 'W'), (.46, 'w'), (.72, 'y'), (1., 'r')))); P['shut'] = G(draw(k, 9.5, 8, slit(.26, (.6, 'y'), (1.1, 'r'))), draw(k, 11.5, 17, wail(.96, (.42, 'w'), (.72, 'y'), (1., 'r'))))
    # 팔 (원점: 어깨), 손 (원점: 팔꿈치). 길고 마른 팔, 땅까지 닿는 손가락
    E = lambda a: int(np.ceil(a * s)) + 3
    q = Vox((-E(8), -E(27), -E(10)), (E(10), E(7), E(9)), seed + 2); m = q.cap((0, 0, 0), S(2.2, -22, -1), S(4.3), S(2.5)); q.clay(m, NIGHT, bias=.04, deep=1.2, blot=.2); folds(q, m, 5)
    for a, b, w in (((1, -4, -3), (4, -15, -8), 2.5), ((-1, -9, -2), (-3, -21, -7), 2.2), ((3, -14, -2), (7, -25, -5), 1.9)): tatter(q, S(*a), S(*b), S(w), bias=.02)
    both(P, 'arm', q)
    q = Vox((-E(13), -E(39), -E(8)), (E(14), E(6), E(24)), seed + 3); q.clay(q.cap((0, 0, 0), S(0, -17, 3.5), S(2.7), S(2.1)) | q.ell(S(0, -19, 4.5), S(4.4, 3.8, 3.4)), NIGHT, bias=.06, deep=1.2, blot=.16)
    for i, t in enumerate((-.62, -.18, .24, .66)): a = np.array(S(3.2 * np.sin(t) * 1.3, -20.5, 5.2 + .6 * np.cos(t))); b = a + np.array(S(5.4 * np.sin(t), -8., 2.6)); c = b + np.array(S(1.6 * np.sin(t), -7.4, 5.8)); q.clay(q.cap(a, b, S(1.45), S(1.15)), NIGHT, bias=.10); tooth(q, b, c, S(1.25), [0x3c3460, 0x5f5590, 0x8f86c8, 0xc6c2f4], .28)
    a = np.array(S(3.6, -18.4, 5.)); tooth(q, a + np.array(S(2.6, -4.2, 2.)), a + np.array(S(3.2, -9., 5.)), S(1.2), [0x3c3460, 0x5f5590, 0x8f86c8, 0xc6c2f4], .3); q.clay(q.cap(a, a + np.array(S(2.6, -4.2, 2.)), S(1.4), S(1.2)), NIGHT, bias=.08)
    both(P, 'claw', q)
    # 뒤로 끌리는 자락 (원점: 위)
    q = Vox((-E(7), -E(8), -E(32)), (E(7), E(5), E(4)), seed + 4); w = S(5.) * np.clip(1 + q.Z / S(30), 0, 1) ** .7; c = S(1.6) * np.sin(q.Z / S(6.)); m = (np.abs(q.X - c) < w) & (np.abs(q.Y + S(.10) * np.abs(q.Z) * .8 - S(1.2) * np.sin(q.Z / S(7.))) < S(1.5) ** .8) & (q.Z < S(1)) & (q.Z > -S(29)); q.clay(m, NIGHT, bias=.06, deep=1.1, blot=.3); q.cut((hsh(np.floor(q.X / 2.), 2.) * S(14) > S(29) + q.Z)); q.put(q.on & (q.Z < -S(22)) & (q.rough > .55), RIM[:1], glow=.35); P['rag'] = q
    # 바닥에 스민 그늘 (원점: 가운데)
    R = S(21); q = Vox((-E(30), 0, -E(30)), (E(30), 3, E(30)), seed + 5); a = np.arctan2(q.X, q.Z); d = np.hypot(q.X, q.Z); edge = R * (1 + .17 * np.sin(a * 5 + 1) + .10 * np.sin(a * 9 + 2.3) + .07 * np.sin(a * 17)); m = (d < edge) & (q.Y < 1); q.put(m, NIGHT[:3], grain=.3); q.put(m & (d > edge - 1.8) & (q.rough > .25), RIM[:1], glow=.30); q.put((d < edge * .62) & (q.Y > 1) & (q.Y < 2) & (q.soft > .42), NIGHT[:2]); P['pool'] = q
    return P
def fang(seed=23, H=62):
    """마당 밑의 큰 어둠이 입을 다물 때 솟는 송곳니 (원점: 땅). 안쪽(+z)으로 휘었고, 뿌리는 그늘에 잠겨 있다"""
    v = Vox((-13, -14, -13), (13, H + 4, 24), seed); z = lambda y: 7.5 * np.clip(y / H, 0, 1) ** 1.9 * 2.2 - 2; R = np.interp(v.Y, [-14, 0, H * .35, H * .8, H], [9., 8.4, 6.6, 2.9, .5]); a = np.arctan2(v.X, v.Z - z(v.Y)); q = np.hypot(v.X * 1.08, (v.Z - z(v.Y))) ; m = (q < R + .5 * np.sin(a * 5 + v.Y * .05)) & (v.Y < H); cols = [0x0c0a15, 0x1c1730, 0x332b52, 0x564c82, 0x8279b6, 0xb0a9e0, 0xdcd9fb]; k = np.clip((v.Y + 4) / H, 0, 1)
    for lo, hi, c in ((-.3, .16, cols[:3]), (.16, .42, cols[1:5]), (.42, .74, cols[2:6]), (.74, 1.1, cols[3:])): v.clay(m & (k + .07 * np.sin(a * 4) >= lo) & (k + .07 * np.sin(a * 4) < hi), c, bias=.06, deep=1.2, blot=.2, gloss=.3)
    groove = m & (np.sin(a * 5 + v.Y * .05) < -.86); v.nudge(groove, -1)
    for t, y0, L in ((.4, 2, 20), (2.2, -4, 17), (3.6, 0, 22), (5.1, -3, 15)): x0, z0 = np.sin(t) * 8.6, np.cos(t) * 8.6 - 2; tatter(v, (x0, y0, z0), (x0 * 1.25, y0 + L, z0 * 1.2 + 1), 2.6, tip=False)          # 뿌리를 감은 어둠
    v.finish(); return v
def gloom(): return phantom(1., 7)
def shade(): return dict(phantom(1.72, 19, horns=2, faces=[(-7., 42., 1.05), (7.2, 34.5, .95), (-3., 25., .85)]), fang=fang())
WHO = ('gloom', 'shade'); THIN = {'eyes', 'shut', 'brow', 'many', 'pool'}
