"""둘째 사냥터 "허수아비 논밭"의 몬스터: 도토리 요괴, 허수아비, 왕 허수아비. 나무의 불이 스며들어 사나워진 것들이라 눈과 입, 갈라진 틈에서 초록빛이 샌다.
크기는 지금 게임(rpg/)의 비율 그대로다(주인공 46 에 도토리 29, 허수아비 42, 왕 70 → 72칸에 45칸, 66칸, 왕은 낫 관까지 128칸쯤).
부위마다 관절이 원점이고 앞이 +z. 눈과 입은 몸과 원점이 같은 따로 된 조각이다(움직임은 hunt/straw.js)."""
import copy, numpy as np
from vox import Vox, hsh, nd, rgb
from people import both, mirror
from beasts import patch, add, pit, bare, tooth, spike, front
U = .025
BAND = [0x7a1b1b, 0x9f2a24, 0xc43e30, 0xdd5b41]
def ang(v, n=1.): return np.arctan2(v.X, v.Z) * n
def teeth(a, n, k=1.): return np.abs(((a / 6.28318 + 2) * n) % 1 - .5) * 2 * k          # 둘레를 n 번 오르내리는 톱니(0~k)
def strands(v, m, cols, n, step=9., amp=.5, seed=1, lift=0.):
    """지푸라기 가닥: 둘레를 잘게 나눠 가닥마다 빛깔을 달리한다"""
    a = np.floor((ang(v) / 6.28318 + 1) * n); d = np.hypot(v.X, v.Z); t = .5 + lift + amp * (hsh(a, seed * 1., 1.) - .5) + .3 * (hsh(np.floor(a / 2), np.floor((v.Y + d * .6) / step + hsh(a, 5.) * 3), seed * 1.) - .5); v.put(m, cols); C = np.array([rgb(c) for c in cols], np.float32); v.c[m] = C[np.clip(np.floor(t[m] * len(C)), 0, len(C) - 1).astype(int)]; return v

GLOW = {'#': (0x060a06, 0), 'k': (0x0b170c, 0), 'r': (0x165a20, .45), 'y': (0x35ab36, .7), 'w': (0x82ea56, .9), 'W': (0xeeffd0, 1.)}          # 몸속에서 새는 나무의 불빛
HUSK = [0x180c07, 0x2a160c, 0x422413, 0x5e361c, 0x7e4d29, 0xa06c3c]; CUP = [0x16110d, 0x271e17, 0x3a2e23, 0x524334, 0x6e5c48, 0x8f7c62]; DEAD = [0x25150c, 0x3d2412, 0x5b381b, 0x7b5228, 0x9c7038]; ROOT = [0x1a120d, 0x2d2018, 0x443226, 0x5f4836, 0x7d634a, 0x9d8263]; CHIP = [0x5a4026, 0x87663c, 0xb38f5a, 0xd8ba82, 0xf1dfb0]
def oak(v, p, d, u, L, W, curl=0., cols=DEAD, vein=None, torn=0., seed=1, thick=.95, **k):
    """마른 떡갈나무 잎 한 장. p 꼭지, d 뻗는 쪽, u 너비 쪽, curl 끝이 말리는 정도, torn 벌레 먹은 정도, vein (빛깔, 빛)이면 잎맥이 빛난다"""
    p, d, u = (np.array(q, float) for q in (p, d, u)); d = d / np.linalg.norm(d); u = u - d * (u @ d); u = u / np.linalg.norm(u); n = np.cross(d, u); q = (v.X - p[0], v.Y - p[1], v.Z - p[2]); f = lambda w: q[0] * w[0] + q[1] * w[1] + q[2] * w[2]; t = f(d) / L; c = np.clip(t, 0, 1); s = f(u); h = f(n) - curl * L * c ** 2
    half = W * np.sin(c ** .72 * np.pi) ** .55 * (.70 + .36 * np.cos(c * 21.5 + 2.4)); m = (t > 0) & (t < 1) & (np.abs(s) < np.maximum(half, .9 * (t < .2))) & (np.abs(h) < thick)
    if torn: m &= ~(hsh(np.floor(s / 2.6 + 50), np.floor(c * L / 2.9), seed * 1.) < torn) | (np.abs(s) < 1.) | (t < .22)
    v.clay(m, cols, **k); mid = m & (s > -.1) & (s < .95); rib = m & (((c * L - np.abs(s) * .9) / (L / 5.)) % 1 < 5. / L) & (np.abs(s) < half * .72)
    if vein: w = (np.abs(h) < thick + .1); v.put(mid & (t < .86), vein[0], glow=vein[1]); v.put(rib & ~mid & (t > .15) & (t < .8), vein[0][:1], glow=vein[1] * .55)
    else: v.nudge(mid | rib, -1)
    return m
def acorn():
    """도토리 요괴 (원점: 엉덩이). 상수리 깍정이를 갈기처럼 뒤집어쓴 시커먼 도토리. 껍데기가 쩍 갈라져 입이 되고, 마른 떡갈잎 날개로 떠다닌다"""
    P = {}; v = Vox((-17, -13, -17), (17, 15, 15), 5); a = ang(v)          # 뿌리가 꼬인 몸통
    m = v.cap((0, -4.5, -.6), (0, 2.5, -1.8), 3.6, 4.6) | v.cap((0, 2.5, -1.8), (0, 9., .2), 4.6, 3.4); v.clay(m, ROOT, bias=-.04, blot=.16)
    for i in range(5): t0 = i * 1.2566; v.clay(v.line([(np.sin(t0 + k * .42) * (4.2 - .1 * k), -7 + k * 2.4, np.cos(t0 + k * .42) * (3.9 - .1 * k) - 1.) for k in range(7)], 1.5, 1.1), ROOT, bias=.12, blot=.14)
    for i in range(7): t = i * .8976 + .3; oak(v, (np.sin(t) * 2.6, .5, np.cos(t) * 2.4 - .8), (np.sin(t) * .62, -.86, np.cos(t) * .62), (np.cos(t), 0, -np.sin(t)), 12.5 + 1.8 * (i % 3), 4.4, .18, torn=.10, seed=i, bias=.02 - .05 * (i % 2), blot=.26)          # 너덜한 잎 치마
    for i in range(6): t = (i - 2.5) * .72 + 3.1416; oak(v, (np.sin(t) * 2., 6.6, np.cos(t) * 2.), (np.sin(t) * .92, .42, np.cos(t) * .92), (np.cos(t), 0, -np.sin(t)), 12.5 + 1.6 * (i % 2), 4.2, -.18, torn=.08, seed=i + 9, bias=.04, blot=.26)          # 목 뒤로 곤두선 깃
    v.finish(); P['body'] = v
    v = Vox((-22, -9, -23), (22, 41, 21), 7); a = ang(v); r = np.hypot(v.X, v.Z - .6); R = np.interp(v.Y, [-8, -6.6, -4, 0, 5, 10, 15, 20], [.3, 1.7, 4.6, 7.8, 9.9, 10.4, 9.8, 8.]); m = (r < R) & (v.Y < 20); v.clay(m, HUSK, bias=.03, deep=1.1, blot=.12, grain=.04, gloss=.30); v.nudge(m & (np.abs(np.sin(a * 8 + .5 * np.sin(v.Y * .33))) < .10), -1)          # 끝이 뾰족한 도토리
    low = 15.8 - 2.6 * np.clip(1 - np.abs(v.X) / 9.5, 0, 1) * (v.Z > 0) - 3. * (v.Z < -3); c = v.ell((0, 15.2, -2.2), (13., 10.6, 12.6), 2.1) & (v.Y > low); v.clay(c, CUP, bias=-.06, blot=.14)
    for k, (e, n, L0) in enumerate(((-.02, 19, 5.6), (.30, 17, 6.6), (.62, 13, 7.), (.95, 9, 6.6), (1.25, 5, 5.6))):          # 깍정이의 길고 뻣뻣한 비늘
        for i in range(n):
            t = (i + .5 * (k % 2)) * 6.28318 / n; f = np.cos(t) > .62 and k == 0; w = np.array([np.sin(t) * np.cos(e), np.sin(e), np.cos(t) * np.cos(e)]); b = np.array([0, 15.2, -2.2]) + w * np.array([12., 9.8, 11.6]); j = hsh(i * 1., k * 1., 4.)
            if f: b[1] = 16. - 2.2 * max(0, 1 - abs(b[0]) / 9.5); spike(v, b, b + np.array([w[0] * 2.2, 1.2 + 1.6 * j, 3.2]), 1.7, CUP, bias=.14); continue          # 눈 위로 드리운 비늘
            o = w * np.array([1, .6, 1]); e1 = b + o * (L0 + 2.4 * j) + np.array([0, -2.6 + 4.4 * (k / 4.) + 1.4 * j, -1.2 - .8 * k]); spike(v, b - w, e1, 1.9, CUP, tuple(w * .8 + np.array([0, -.9, 0])), bias=.10 + .05 * (i % 2))
            if j > .70: q = b + (e1 - b) * .80; v.put(v.cap(q, e1, 1.15, .9) & v.on, [0x2f9a32, 0x5fd046], glow=.6)          # 비늘 끝에 옮겨붙은 불티
    v.clay(v.line([(0, 23, -1.4), (-.4, 28, -2.8), (-2.8, 33, -6.4), (-7.2, 36.2, -10.4)], 2.7, 1.3), ROOT, bias=.10, blot=.14); v.clay(v.cap((-.9, 29.6, -4), (3.6, 33.6, -5.4), 1.4, .7), ROOT, bias=.06)          # 부러진 꼭지가 뿔처럼 남았다
    eye = ['##       ', '####     ', '#######  ', '#########', ' ########', '   ##### ']; pit(v, -5.2, 10.2, eye, 3); pit(v, 5.2, 10.2, eye, 3, flip=True)
    maw = ['    ##   ###   ', '   ##########  ', '  ############ ', ' ##############', '###############', '#### ##### ####', '##    ###    ##', '#            # ']; pit(v, 0, 1.9, maw, 4); v0 = bare(v)
    for x, y, L0, q in ((-5.2, 4.4, 3.6, 1.15), (-2.5, 3.7, 3., 1.1), (.4, 4.6, 4.4, 1.25), (3.1, 3.8, 2.8, 1.1), (5.5, 4.5, 3.4, 1.1)): z = (front(v, x, y + 1.6) or 0) + v.lo[2] - .6; tooth(v, (x, y + .8, z), (x * .93 + .3, y - L0, z + .6), q, CHIP, .35)
    for x, y, L0, q in ((-3.6, -1.6, 3.2, 1.1), (-.8, -1.9, 2.6, 1.), (2., -1.7, 3.4, 1.15), (4.2, -.8, 2.4, 1.)): z = (front(v, x, y - 1.6) or 0) + v.lo[2] - .6; tooth(v, (x, y - .8, z), (x + .2, y + L0, z + 1.), q, CHIP, .35)          # 쪼개진 나무 같은 이빨
    for rows, x, y, fl in ((['#  ', '## ', ' # ', ' ##', '  #', ' ##', ' # '], 6.9, 8.2, 0), (['  #', ' ##', ' # ', '##', '#  '], -7.9, 6.4, 0), ([' #', '##', '# ', '##', ' #'], -.4, 9.2, 0)): rows = [q.ljust(3) for q in rows]; pit(v, x, y, rows, 1, rim=-1, floor=(0x2f9a32, .55))          # 금 간 껍데기 틈으로 새는 빛
    v.finish(); P['head'] = v
    def look(rows, mouth): e = patch(v0, rows, -5.2, 10.2, GLOW, flat=1); add(e, v0, rows, 5.2, 10.2, GLOW, flat=1, flip=True); add(e, v0, mouth, 0, 1.9, GLOW, flat=1); return e
    dim = ['               ', '               ', '     rrrrrrr   ', '   rryyyyyyrr  ', '  ryyrrrrrryyr ', ' rr   rrr   rr ', '               ', '               ']; hot = ['               ', '    yy   yyy   ', '   ywwwwwwwwy  ', '  ywwWWWWWWwwy ', ' rywWWwwwWWWwyr', ' yyy  ywwy  yyr', ' r     yy     r', '               ']
    P['eyes'] = look(['y        ', 'wwy      ', 'ywWwy    ', ' ywWWwyr ', '   ywWwy ', '     yy  '], dim); P['brow'] = look(['wy       ', 'wWwy     ', 'ywWWwy   ', ' wWWWWwy ', '  ywWWWwy', '    yyy  '], hot); P['shut'] = look(['         ', 'r        ', ' yyr     ', '  ywwyr  ', '    rryy ', '         '], hot)
    q = Vox((-8, -21, -7), (9, 4, 12), 4); q.clay(q.line([(0, 0, 0), (1.9, -6.2, -1.6), (.6, -12.2, 1.6)], 1.9, 1.5), ROOT, bias=.06, blot=.16); q.clay(q.ell((1.9, -6.2, -1.6), (2.4, 2., 2.4)), ROOT, bias=.12); q.clay(q.cap((1.9, -6.2, -2.4), (3.6, -4.4, -5.6), 1.2, .5), ROOT, bias=.1); q.clay(q.ell((.4, -12.4, 1.8), (2.4, 2., 2.2)), ROOT, bias=.10)
    for x, z in ((-2.8, 1.), (.2, 3.), (3., 1.2)): q.clay(q.line([(.4 + x * .4, -12.8, 2. + z * .5), (.4 + x, -15.4, 2.4 + z * 1.5), (.4 + x * .8, -19.2, 2.2 + z * 1.2)], 1.15, .5), CUP, bias=.16)          # 잔가지 발톱
    q.clay(q.line([(.2, -12., .6), (-1., -14.4, -1.2), (-.6, -16.8, -1.)], 1.1, .5), CUP, bias=.12); both(P, 'arm', q)
    q = Vox((-8, -16, -7), (8, 4, 11), 4); q.clay(q.line([(0, 0, 0), (1.2, -4.6, 1.8), (.2, -9.2, -.4)], 2.2, 1.4), ROOT, bias=.02, blot=.16)
    for x, z, L0 in ((-3.4, 2.6, 4.4), (.2, 4.6, 4.8), (3.6, 2.2, 4.2), (.6, -3.6, 3.8)): q.clay(q.line([(.2, -8.6, -.4), (.2 + x * .7, -10.2, -.4 + z * .6), (.2 + x, -9.4 - L0, -.4 + z)], 1.3, .45), ROOT, bias=.08)          # 갈라진 뿌리 발
    both(P, 'leg', q)
    for n, L, W, s in (('wing', 28, 11.5, 3), ('low', 20, 8.4, 8)): q = Vox((-3, -14, -5), (31, 14, 6), 6); oak(q, (-1, 0, .5), (1, 0, 0), (0, 1, 0), L, W, .08, DEAD, ([0x2c8a2e, 0x49b23c], .5), .16, s, .9, bias=.06, deep=.6, blot=.34, grain=.1); q.ease = 0; both(P, n, q)          # 벌레 먹은 잎 날개. 잎맥에 불빛이 돈다
    q = Vox((-15, -7, -11), (7, 11, 11), 3); oak(q, (0, 0, 0), (-1, .32, -.1), (.1, 0, 1), 13.5, 5., -.22, torn=.1, bias=.10, blot=.3); q.clay(q.cap((1, 0, 0), (-2, .7, 0), .9), ROOT); P['leaf'] = q; P['nut'] = nut(); return P
def nut(s=1.):
    """던지는 도토리 (원점: 가운데). 까맣게 그을었고 금 간 틈에서 불씨가 샌다"""
    v = Vox((-8, -9, -8), (8, 9, 8), 3); a = ang(v); m = v.ell((0, -1.2, 0), (3.9, 5.1, 3.9), 2.2) & (v.Y < 1.6) | v.cap((0, -5.4, 0), (0, -7.4, 0), 1., .5); v.clay(m, HUSK, bias=.02, deep=1.1, gloss=.4); c = v.ell((0, 1., 0), (4.8, 3.5, 4.8)) & (v.Y > .4); v.clay(c, CUP, bias=.06)
    for i in range(9): t = i * .698; spike(v, (np.sin(t) * 3.8, 1.6, np.cos(t) * 3.8), (np.sin(t) * 7., 3.2 + 1.2 * (i % 2), np.cos(t) * 7.), 1.2, CUP, bias=.12)
    v.clay(v.cap((0, 4, 0), (.8, 7., .4), 1.1, .7), ROOT); w = np.abs(a - .5 * np.sin(v.Y * 1.1) - np.round((a - .5 * np.sin(v.Y * 1.1)) / 2.0944) * 2.0944) * np.hypot(v.X, v.Z) < .75; v.finish(); v.put(v.shell(v.on) & m & w & (v.Y < .6) & (v.Y > -5.6), [0x35ab36, 0x82ea56], glow=.8); return v

ROT = [0x19120c, 0x2e2215, 0x493721, 0x66502f, 0x866c41, 0xa68a57]; HAIR = [0x130e0a, 0x241a11, 0x392918, 0x544024, 0x735a33]; HEMP = [0x272119, 0x3f362a, 0x5b4f3d, 0x7a6b53, 0x998868, 0xb9a783]; INDIGO = [0x161c2b, 0x222d43, 0x33435d, 0x4a5d79]; BLOOD = [0x2a0e0d, 0x461814, 0x68261d, 0x8a3a2a]; SOIL = [0x362a20, 0x514130, 0x715c45, 0x92795b, 0xb19672, 0xccb38a]; PAPER = [0x857a60, 0xb3a787, 0xd8ceae, 0xf0e8cf]; TWINE = [0x3a2814, 0x5c4220, 0x836032, 0xa98349, 0xcba768]; SEAM = 0x120b08
def rags(q, x, r, n=5, L=13., seed=1, drop=-2.5):
    """소매 끝에서 뻗은 마른 나뭇가지 발톱. 마디가 불거지고 끝이 휘어 내린다"""
    for i in range(n):
        t = (i - (n - 1) / 2) / max(1, (n - 1) / 2); j = hsh(i * 1., seed * 1., 2.); y0, z0 = t * r * .55, (r * .5 if i % 2 else -r * .35); a = np.array([x, y0, z0]); b = a + np.array([L * .42, t * r * 1.05 + 1., z0 * .9 + .8]); c = b + np.array([L * .34, t * r * .55 - .6, .6]); e = c + np.array([L * (.20 + .16 * j), drop - 1.6 * j + t * .6, .4])
        q.clay(q.line([a, b, c, e], r * .33, r * .17), ROOT, bias=.05 + .06 * (i % 2), blot=.14); q.clay(q.ell(b, (r * .40,) * 3), ROOT, bias=.10)
        if j > .45: q.clay(q.cap(b, b + np.array([L * .16, 2.4 * (1 if t > 0 else -1), 1.6]), r * .2, r * .1), ROOT, bias=.06)
def charm(v, x, y, z, w=2.2, h=9., a=0., keep=None, seed=1):
    """금줄에 매단 한지 조각. 두 번 접혀 어긋나게 늘어진다. a 는 바라보는 쪽"""
    c, s = np.cos(a), np.sin(a); u = (v.X - x) * c - (v.Z - z) * s; n = (v.X - x) * s + (v.Z - z) * c; t = y - v.Y; m = (t > 0) & (t < h * .55) & (np.abs(u) < w) | (t > h * .42) & (t < h - 1.4 * (np.floor(u) % 2)) & (np.abs(u - w * .7) < w); m &= np.abs(n - .05 * t) < .95
    if keep is not None: m &= ~keep
    v.clay(m, PAPER, bias=.12, deep=.7, blot=.22)
def twine(v, m, k=1.):
    """왼쪽으로 꼰 새끼줄의 결"""
    v.clay(m, TWINE, bias=.06, blot=.12); v.nudge(m & (((v.X + v.Y * 1.5 + v.Z + 300) * k) % 4. < 1.3), -2)
def rot(v, m, share=.16, size=3.6, seed=1):
    """천에 난 구멍"""
    return m & ~(hsh(np.floor((v.X + v.Z * .7) / size + 40), np.floor(v.Y / size + 40 + .4 * np.sin(v.X)), seed * 1.) < share)
def lids(full, v0, rows, cx, cy, e=None, flip=False):
    """파낸 자리를 덮은 천. 빛깔은 파내기 전의 얼굴에서 가져온다"""
    w, h = len(rows[0]), len(rows); rows = [r[::-1] for r in rows] if flip else rows
    if e is None: e = Vox(v0.lo, v0.lo + np.array(v0.n), 3); e.shut = v0.on
    for r in range(h):
        for q in range(w):
            if rows[r][q] == ' ': continue
            x, y = cx - w / 2 + q + .5, cy + h / 2 - r - .5; k0, k = front(v0, x, y), front(full, x, y)
            if k is None: continue
            i, j = int(np.floor(x)) - int(e.lo[0]), int(np.floor(y)) - int(e.lo[1]); z = slice((-1 if k0 is None else k0) + 1, k + 1); e.on[i, j, z] = True; e.c[i, j, z] = full.c[i, j, k]; e.g[i, j, z] = 0; e.s[i, j, z] = 0; e.kind[i, j, z] = 0
    return e
def scare():
    """허수아비 (기둥의 원점: 땅). 뽑혀 나온 말뚝, 삭은 삼베 저고리, 끊어진 금줄, 나뭇가지 손. 잠들어 있을 때는 눈과 입이 꿰매져 있고, 깨어나면 실밥이 터져 속에서 불빛이 샌다"""
    P = {}; v = Vox((-9, 0, -9), (9, 29, 9), 3); a = ang(v); r = np.hypot(v.X, v.Z); m = (r < np.interp(v.Y, [0, 5, 9, 28], [.9, 2.4, 2.8, 3.2]) + .35 * np.sin(a * 3 + v.Y * .4)) & (v.Y < 28); v.clay(m, ROOT, bias=.04, blot=.10); v.nudge(m & (hsh(np.floor(a * 2.6), np.floor(v.Y / 9), 2.) < .3), -2); v.nudge(m & (v.Y < 6), -1)
    for t, y, L0 in ((.5, 8, 4.5), (2.4, 13, 5), (4.2, 5, 4), (5.4, 16, 4.4)): spike(v, (np.sin(t) * 2, y, np.cos(t) * 2), (np.sin(t) * 5.6, y + L0, np.cos(t) * 5.6), 1.2, ROOT, bias=.10)          # 거스러미
    twine(v, (r < 4.) & (np.abs(v.Y - 12 - .8 * np.sin(a)) < 1.9)); P['post'] = v
    v = Vox((-18, -15, -17), (18, 27, 17), 5); a = ang(v); r = np.hypot(v.X, v.Z * 1.14); inner = np.interp(v.Y, [-10, -6, 0, 8, 16, 22], [7.4, 8.8, 7.9, 6.7, 5.7, 4.2]); f = (r < inner) & (r > 2.4) & (v.Y > -10 + 8. * teeth(a, 11) ** 1.3 + 2.4 * hsh(np.floor(a * 6), 4.)) & (v.Y < 22); strands(v, f, ROT, 52, 7., .6, 4, -.10)          # 썩은 짚 몸
    d = np.interp(v.Y, [-7, 0, 7, 14, 19, 22], [11.6, 10.3, 8.8, 7.9, 7.2, 5.]); low = -6.6 + 6.4 * teeth(a + .3, 7) ** 1.1 + 3.6 * hsh(np.floor(a * 4.4), 3.); rip = (((v.X - 1.6 - .25 * (v.Y - 6)) / (4. + 1.1 * np.sin(v.Y * 1.3))) ** 2 + ((v.Y - 4.6) / 7.6) ** 2 < 1) & (v.Z > 0)
    m = (r < d) & (r > d - 2.3) & (v.Y > low) & (v.Y < 21.5) & ~rip; m = rot(v, m, .10, 3.4, 7) | m & (v.Y > 13); v.clay(m, HEMP, bias=.02, blot=.22, grain=.06); fold = np.sin(a * 8 + 1.2 + .05 * v.Y); v.nudge(m & (fold > .66), 1); v.nudge(m & (fold < -.62), -1); v.nudge(m & (v.soft > .64) & (v.Y < 6), -1); v.nudge(m & nd.binary_dilation(rip, iterations=1), -2)
    for t, y, w, h, C in ((-.95, .8, 3.2, 3.6, INDIGO), (2.6, 9., 3.4, 3., INDIGO), (1.35, 5.4, 2.6, 2.8, BLOOD)): u = ((a - t + np.pi) % 6.28318 - np.pi) * 8.4; b = m & (np.abs(u + .2 * (v.Y - y)) < w) & (np.abs(v.Y - y - .22 * u) < h); v.clay(b, C, bias=.10, blot=.26, only=True); v.nudge(b & ((np.abs(u + .2 * (v.Y - y)) > w - 1.) | (np.abs(v.Y - y - .22 * u) > h - 1.)) & ((np.floor(u) + np.floor(v.Y)) % 3 == 0), -3)          # 덧댄 헝겊
    for y in (.6, 4.4, 8.2): v.clay(v.line([(-4.6, y - .8, 5.4 - .1 * y), (1, y + .2, 7.9 - .15 * y), (6., y - .4, 4.8 - .1 * y)], 1., .85) & ~m, CHIP, bias=-.26, blot=.24)          # 찢긴 옷 사이로 드러난 살대
    for s, x0, x1, y1 in ((1, 5.2, -4.4, 8.5), (-1, -5.2, 2.6, 11.5)): q = (np.abs(v.X - (x0 + (x1 - x0) * (21 - v.Y) / (21 - y1))) < 1.5) & (v.Y > y1) & (v.Y < 21.5) & (v.Z > 0) & (r < d + .95) & (r > d - 2); v.clay(q, PAPER if s > 0 else HEMP, bias=-.16 if s > 0 else .14, blot=.24)          # 때 묻은 깃과 동정
    line = 7.4 + 8.2 * np.sin(a + 2.3); g = (np.abs(v.Y - line) < 1.5) & (r > d - 1.) & (r < d + 2.) & (v.Y < 19) & ~((a > -.1) & (a < .5)); keep = v.on.copy(); twine(v, g, 1.1)
    for t, y, h in ((-.72, 13.2, 9.), (-1.5, 11.5, 8.), (.86, 7.2, 8.5), (1.7, 1.4, 7.5), (2.7, 1.2, 8.)): z = 8.9 if abs(t) < 1 else 9.6; charm(v, np.sin(t) * (z + 1.), y, np.cos(t) * z / 1.06, 1.7, h, t, keep)
    v.finish(); P['body'] = v
    q = Vox((-5, -17, -4), (5, 5, 6), 3); m = q.cap((0, 0, 0), (.8, -13, 1.2), 3., 2.3, .5) & (q.Y > -14.5 + 5.5 * np.abs((q.X / 2.3) % 2 - 1)); m = rot(q, m, .10, 2.6, 3); q.clay(m, BLOOD, bias=.06, blot=.2); q.nudge(m & (np.abs(q.X - .3) < .6), -1); P['tail'] = q          # 등 뒤로 늘어진 헌 천 (원점: 매듭)
    q = Vox((-6, -19, -9), (33, 12, 10), 6); rr = np.hypot(q.Y + .04 * q.X, q.Z * 1.1); q.clay(q.cap((-4, 0, 0), (17, .2, 0), 1.9, 1.7), ROOT, bias=.10); cuff = 14.6 - 3.4 * hsh(np.floor(q.Y / 2.2), np.floor(q.Z / 2.6), 5.); w = np.interp(q.X, [-4, 2, 14], [5., 5., 5.4]); m = (rr < w) & (rr > w - 1.9) & (q.X > -4) & (q.X < cuff)
    hang = np.interp(q.X, [1, 5, 10, 15], [3., 7.6, 12.6, 15.]) - 3.6 * hsh(np.floor(q.X / 1.9), 8.); m |= (q.X > 1) & (q.X < 14.8) & (q.Y < 0) & (q.Y > -hang) & (np.abs(np.abs(q.Z) - 2.3 + .06 * (-q.Y)) < 1.); m |= (q.X > 1) & (q.X < 14.6) & (q.Y > -hang) & (q.Y < -hang + 1.6) & (np.abs(q.Z) < 2.6); m = rot(q, m, .11, 3., 9) | m & (q.X < 2); q.clay(m, HEMP, bias=.0, blot=.22, grain=.06); q.nudge(m & (np.sin(q.X * 1.1 + q.Y * .22) > .74), -1); q.nudge(m & (q.X > 12.4), -1)          # 너덜하게 늘어진 넓은 소매
    for i in range(9): t = i * .698; spike(q, (11, np.sin(t) * 1.6, np.cos(t) * 1.6), (17.5 + 2.5 * (i % 3), np.sin(t) * 4.6 - 1.2, np.cos(t) * 4.2), 1.2, ROT, bias=-.04)          # 소매 끝으로 삐져나온 짚
    rags(q, 15.5, 3.6, 5, 13.5, 3); q.finish(); both(P, 'arm', q)
    v = Vox((-20, -16, -18), (20, 21, 19), 7); a = ang(v); m = v.ell((.4, 7.8, .4), (10.2, 9.4, 9.6), 2.35) | v.cap((0, 2, 0), (0, -2.4, -.2), 6.6, 4.6); v.clay(m, SOIL, bias=.0, deep=.95, blot=.24, grain=.05); v.nudge(m & (np.sin(a * 9 + .6) > .55) & (v.Y < 3.4), -1); v.nudge(m & (v.soft > .66), -1); v.nudge(m & (v.Y > 13.5), -1)          # 때에 전 자루 얼굴
    frill = (np.hypot(v.X, v.Z * 1.08) < np.interp(v.Y, [-9, -3, 0], [9.2, 5.4, 4.6])) & (np.hypot(v.X, v.Z * 1.08) > np.interp(v.Y, [-9, -3, 0], [7.2, 3., 2.])) & (v.Y < -1.5) & (v.Y > -8.8 + 4.4 * teeth(a, 9) + 1.6 * hsh(np.floor(a * 5), 2.)); v.clay(frill, SOIL, bias=-.10, blot=.24); twine(v, (np.hypot(v.X, v.Z * 1.05) < 6.2) & (np.abs(v.Y + 1.6) < 1.5), 1.2)          # 목을 묶은 새끼줄
    seam = np.abs(v.X - 7.4 + .05 * (v.Y - 9) ** 2) < .6; v.nudge(m & seam & (v.Z > 0), -3); v.nudge(m & (np.abs((v.Y + 40) % 3.4 - 1.7) < .6) & (np.abs(v.X - 7.4 + .05 * (v.Y - 9) ** 2) < 1.9) & (v.Z > 0), -3)
    hair = (np.hypot(v.X / 12.8, (v.Z + .9) / 12.) < 1) & (np.hypot(v.X / 10.6, v.Z / 9.9) > .95) & (v.Y < 14) & (v.Y > -9 + 15. * teeth(a, 15) ** 1.3 + 4. * hsh(np.floor(a * 7), 6.) + 5. * (v.Z > -2)) & ~((v.Z > 1.) & (v.Y < 15)); strands(v, hair, HAIR, 64, seed=9, lift=-.05)          # 머리카락처럼 늘어진 검은 짚
    full = copy.deepcopy(v); full.finish(); eye = ['##      ', '####    ', '#######', ' #######', ' ###### ', '   ###  ']; eye = [q.ljust(8) for q in eye]; pit(v, -4.7, 9.2, eye, 4); pit(v, 4.9, 9.2, eye, 4, flip=True)
    maw = ['     ##  ###  ##    ', '   ##############   ', '  ################  ', ' ################## ', '####################', '#### ###  ### ## ###', '##    #    ##     ##']; pit(v, 0, 2.2, maw, 4); v0 = bare(v); v.finish()
    for x, y0, y1 in ((-6.6, 3.4, -.6), (-2.4, 4.6, 1.8), (3.3, 4.6, -1.6), (6.8, 3.2, .6)):          # 끊어져 늘어진 실밥
        z = (front(full, x, y0 + .5) or 0) + v.lo[2]; v.put(v.cap((x, y0 + 1.2, z + .4), (x + .3, y1, z + .2), .62), SEAM)
    P['head'] = v; e = lids(full, v0, eye, -4.7, 9.2); lids(full, v0, eye, 4.9, 9.2, e, True); lids(full, v0, maw, 0, 2.2, e); X = {'x': (SEAM, 0)}; sew = ['x  x  x ', 'x  x  x ', 'xxxxxxxx', ' x  x  x', ' x  x  x']; add(e, full, sew, -4.7, 9., X); add(e, full, sew, 4.9, 9., X, flip=True); add(e, full, ['    x    x    x     ', '  x x    x    x  x  ', '  xxxxxxxxxxxxxxxx  ', 'xxx x    x    x  xxx', 'x   x    x    x    x'], 0, 2., X); P['eyes'] = e          # 꿰맨 눈과 입
    def look(rows, mouth): e = patch(v0, rows, -4.7, 9.2, GLOW, flat=1); add(e, v0, rows, 4.9, 9.2, GLOW, flat=1, flip=True); add(e, v0, mouth, 0, 2.2, GLOW, flat=1); return e
    hot = ['                    ', '     rryyyyrr r     ', '   ryywwwwwwwyyr    ', '  rywwWWWWWWWWwwyr  ', ' rywwwyywWWwyywwwyr ', ' ryy   yywwy   yyyr ', '  r      y       r  ']; P['mad'] = look(['y       ', 'wwy     ', 'yWWwy   ', ' wWWWwy ', '  ywWWy ', '    y   '], hot); P['hurt'] = look(['        ', 'r       ', 'yyr     ', ' rwwyr  ', '   ryyy ', '        '], [q.replace('W', 'y').replace('w', 'r') for q in hot])
    P['hat'] = strawhat(21, 19, 18); return P
def strawhat(W, D, H, band=True, seed=5):
    """삭은 밀짚모자 (원점: 테 밑 한가운데). 챙 한쪽이 뜯겨 나갔고 꼭대기에 구멍이 났다"""
    v = Vox((-W - 9, -11, -D - 9), (W + 9, H + 6, D + 9), seed); a = ang(v); n = 74; c = np.floor((a / 6.28318 + 1) * n); k = np.hypot(v.X / W, v.Z / D); far = .78 + .46 * hsh(c, 3.) ** 1.5 * (hsh(np.floor(c / 3), 7.) > .30); bite = np.minimum(np.abs(a - .95), np.abs(a + 2.3) * 1.5); far = np.where(bite < .34, .58 + .30 * hsh(c, 5.) ** 2, far); far = np.where(np.abs(a + .12) < .66, .66 + .12 * hsh(c, 5.), far); sag = 1.5 - 8.5 * np.clip(k - .42, 0, 1) ** 1.3 + 1.9 * np.sin(a * 2 + 1.) * np.clip(k - .3, 0, 1) * 1.5; brim = (k < far) & (np.abs(v.Y - sag) < 1.15 + .5 * (k < .6)); strands(v, brim, ROT, n, 7., .6, seed, -.04)
    t = np.clip((v.Y - 1) / H, 0, 1); w = W * np.interp(t, [0, .22, .55, .80, .93, 1.], [.575, .535, .42, .30, .22, .10]) + .9 * (hsh(c, 9.) - .5); lx, lz = .34 * H * t * t, .22 * H * t * t; crown = (np.hypot(v.X + lx, (v.Z + lz) * W / D) < w) & (v.Y > 0) & (v.Y < H + 1); hole = (((v.X + lx - W * .30) / (W * .20)) ** 2 + ((v.Y - H * .58) / (H * .20)) ** 2 < 1 + .3 * np.sin(v.Y * 2.)) & (v.Z > 0); strands(v, crown & ~hole, ROT, 52, 8., .55, seed + 3, .0); v.cut((np.hypot(v.X, v.Z * W / D) < W * .42) & (v.Y < 2.2)); v.nudge(crown, 0)
    inside = crown & hole & (np.hypot(v.X + lx, (v.Z + lz) * W / D) < w - 1.8); v.put(inside, [0x0f0a07, 0x1c130c])
    for i in range(7): b = .5 + i * .30; spike(v, (np.sin(b) * W * .30 - .34 * H * .33, H * (.48 + .05 * (i % 3)), np.cos(b) * D * .30), (np.sin(b) * W * .62, H * (.62 + .10 * (i % 3)), np.cos(b) * D * .62), W * .075, ROT, bias=.0)
    if band: q = (np.hypot(v.X + .3, (v.Z + .4) * W / D) < np.interp(v.Y, [0, 8], [W * .645, W * .585])) & (v.Y > 1.8) & (v.Y < 1.8 + H * .17) & ~(np.hypot(v.X + .3, (v.Z + .4) * W / D) < W * .40); twine(v, q, 1.)
    return v

DOLL = [0x2b2013, 0x4c3a23, 0x735a36, 0x9a7c4c, 0xbd9f68, 0xdcc48e]; RUST = [0x1c100e, 0x341e18, 0x512f22, 0x704530, 0x905f45]; STEEL = [0x23262e, 0x3b404b, 0x59606c, 0x828a94, 0xb4bbc0, 0xe6ebe8]
def doll(v, p, yaw=0., tilt=0., s=1., eye=None, bias=.0, keep=None):
    """제웅: 액막이로 버린 짚 인형. p 가슴 자리, yaw 바라보는 쪽, tilt 기운 만큼, eye 눈의 (빛깔, 빛)"""
    p = np.array(p, float); z = np.array([np.sin(yaw), 0, np.cos(yaw)]); x0 = np.array([np.cos(yaw), 0, -np.sin(yaw)]); y0 = np.array([0, 1., 0]); x, y = x0 * np.cos(tilt) + y0 * np.sin(tilt), y0 * np.cos(tilt) - x0 * np.sin(tilt); f = lambda a, b, c=0.: p + (a * x + b * y + c * z) * s
    m = v.ell(f(0, 7.4, .3), (3.3 * s,) * 3) | v.cap(f(0, 4, 0), f(0, -2.6, 0), 2.6 * s, 2.9 * s) | v.line([f(-7, 1.2, 1.), f(-3, 3.6, .4), f(3, 3.6, .4), f(7, 1.8, 1.)], 1.6 * s, 1.3 * s) | v.cap(f(-.8, -2.6, 0), f(-3., -9.6, .8), 1.9 * s, 1.5 * s) | v.cap(f(.8, -2.6, 0), f(3.2, -8.8, .8), 1.9 * s, 1.5 * s)
    if keep is not None: m &= ~keep
    q = lambda w: (v.X - p[0]) * w[0] + (v.Y - p[1]) * w[1] + (v.Z - p[2]) * w[2]; v.clay(m, DOLL, bias=bias, blot=.20, grain=.08); v.nudge(m & (np.floor(q(x) * 1.05 + 40) % 2 < 1) & (hsh(np.floor(q(x) + 30), np.floor(q(y) / 5 + 9)) > .35), -1); b = q(y) / s
    tie = m & ((np.abs(b - 4.9) < .9) | (np.abs(b + 1.2) < .9) | (np.abs(np.abs(q(x) / s) - 5.2) < .6) & (b > 0) & (b < 5)); v.nudge(tie, -3)
    for i in (1, -1): v.put(v.ell(f(i * 1.4, 7.8, 3.1), (.95 * s, .95 * s, 1.2 * s)), [eye[0] if eye else 0x0d0805], glow=eye[1] if eye else 0)
    return m
def tier(v, y0, y1, r0, r1, cols, n, seed, jag=6., thick=1.8, oval=1.18, gap=None, lift=0.):
    """도롱이 한 단: 위에서 아래로 벌어지며 늘어진 짚. gap 이면 앞쪽을 그만큼(라디안) 비운다"""
    a, r = ang(v), np.hypot(v.X, v.Z * oval); t = np.clip((y0 - v.Y) / (y0 - y1), 0, 1.4); c = np.floor((a / 6.28318 + 1) * n); low = y1 - jag * (hsh(c, seed * 1.) ** 1.4) + 2.4 * (hsh(np.floor(c / 4), seed + 3.) - .5); m = (v.Y < y0) & (v.Y > low) & (np.abs(r - r0 - (r1 - r0) * t ** .82 - .9 * (hsh(c, seed + 7.) - .5)) < thick)
    if gap: m &= ~((np.abs(a) < gap) & (v.Z > 0))
    strands(v, m, cols, n, 9., .62, seed, lift); return m
def sickle(v, b, r, y, s, oval=1.):
    """왕관처럼 둘러 꽂은 녹슨 낫 한 자루. b 둘레의 자리, r 가운데에서의 거리, y 꽂힌 높이"""
    u, n = v.X * np.cos(b) - v.Z * np.sin(b), v.X * np.sin(b) + v.Z * np.cos(b); rr = r * np.hypot(np.sin(b), np.cos(b) / oval) if oval != 1 else r; lean = (v.Y - y) * .10; U0, Y0 = u / s + 15.5, (v.Y - y) / s - 5; rho, phi = np.hypot(U0, Y0), np.arctan2(Y0, U0); t = np.clip(phi / 1.72, 0, 1); w = 3.3 * (1 - t) ** .62 + .35
    d = rho - 17; near = np.abs(n - rr - lean); m = (phi > -.02) & (phi < 1.72) & (np.abs(d) < w) & (near < 1.05 + .5 * (d > 0)); chip = (d < -w + 1.5) & (hsh(np.floor(phi * 17), b * 3.) < .28); m &= ~chip; v.clay(m, RUST, bias=.06, deep=.8, blot=.34, grain=.10, gloss=.25); edge = m & (d < -w * .25); v.clay(edge, STEEL, bias=.10, deep=.6, blot=.30, gloss=.6, only=True); v.nudge(m & (d < -w + 1.1), 2)
    v.clay((np.abs(u - s * 1.5) < 1.7) & (v.Y > y - 8) & (v.Y < y + 5.5 * s) & (near < 1.9), ROOT, bias=.12, blot=.12); twine(v, (np.abs(u - s * 1.5) < 2.3) & (np.abs(v.Y - y - 3.4 * s) < 1.5) & (near < 2.5), 1.2)
def kscare():
    """왕 허수아비 (말뚝의 원점: 땅). 액막이로 버린 짚 인형들이 엉겨 붙은 덩치에 썩은 도롱이를 겹겹이 두르고, 밀짚모자에 녹슨 낫을 왕관처럼 꽂았다. 귀까지 찢어진 입속이 나무의 불이다"""
    P = {}; v = Vox((-12, 0, -12), (12, 50, 12), 3); a = ang(v); r = np.hypot(v.X, v.Z); m = (r < np.interp(v.Y, [0, 9, 16, 49], [1.4, 4., 4.7, 5.5]) + .6 * np.sin(a * 3 + v.Y * .25)) & (v.Y < 49); v.clay(m, ROOT, bias=.04, blot=.12); v.nudge(m & (hsh(np.floor(a * 3.2), np.floor(v.Y / 13), 2.) < .3), -2); v.nudge(m & (v.Y < 10), -1)
    for t, y, L0 in ((.5, 12, 8), (2.6, 20, 9), (4.1, 8, 7), (5.3, 25, 8), (1.5, 29, 7)): spike(v, (np.sin(t) * 3.4, y, np.cos(t) * 3.4), (np.sin(t) * 9.4, y + L0, np.cos(t) * 9.4), 2., ROOT, bias=.10)
    for y, h in ((11.5, 2.2), (22, 1.6)): q = (r < 6.7) & (np.abs(v.Y - y - .3 * np.sin(a)) < h); v.clay(q, RUST, bias=.02, blot=.3, gloss=.4)          # 녹슨 쇠테
    P['post'] = v
    v = Vox((-34, -24, -30), (34, 48, 32), 5); a = ang(v); r = np.hypot(v.X, v.Z * 1.16); d = np.interp(v.Y, [-20, -12, 0, 13, 26, 36, 42], [9.5, 14.4, 16.4, 15.4, 14., 12.4, 8.]); f = (r < d) & (v.Y > -19 + 12. * teeth(a, 11) ** 1.3 + 4. * hsh(np.floor(a * 7), 4.)) & (v.Y < 42); strands(v, f, ROT, 58, 13., .5, 4, -.26); v.cut((r < 5.) & (v.Y < 2))          # 썩은 짚 덩치
    for x, y, z, yaw, tilt, s, e in ((.6, 18., 13.4, 0., .16, 1.36, 1), (-10.4, -5., 13., -.5, 3.3, 1.2, 0), (9.8, -2., 13.4, .44, .22, 1.25, 1), (17., 1., 4., 1.35, -.24, 1.2, 1), (-17.2, -2., 2., -1.5, .30, 1.2, 1), (10, 0, -13., 2.5, .2, 1.2, 0), (-9, -3, -14, -2.6, 3.0, 1.2, 0)): doll(v, (x, y, z), yaw, tilt, s, (0x62dc4c, .85) if e else None, bias=.0)          # 가슴팍에 박히고 금줄에 매달린 짚 인형들
    keep = v.on.copy()
    for y0, y1, r0, r1, n, sd, jag, gap, up in ((30, 7, 16.5, 27.5, 66, 21, 9., 1.02, -.16), (37, 19, 13.5, 27., 62, 22, 8., .78, -.02), (44, 30, 9., 22., 54, 23, 6.5, .30, .10)):          # 도롱이 세 단. 단 밑의 빈 곳은 어둡게 메운다
        m = tier(v, y0, y1, r0, r1, ROT, n, sd, jag, 1.9, gap=gap, lift=up); t = np.clip((y0 - v.Y) / (y0 - y1), 0, 1); q = (v.Y < y0) & (v.Y > y1 + 5) & (r < r0 + (r1 - r0) * t ** .82 - 1.) & ~((np.abs(a) < gap) & (v.Z > 0)) & ~v.on; v.put(q, 0x140d08)
    for i in range(20):
        t = i * .3142 + .1; j, j2 = hsh(i * 1., 1.), hsh(i * 1., 2.)
        if abs((t + np.pi) % (2 * np.pi) - np.pi) < .5: continue
        y = 27 + 9 * j; R0 = 21 + 3 * j2; spike(v, (np.sin(t) * (R0 - 3), y, np.cos(t) * (R0 - 3) / 1.18), (np.sin(t) * (R0 + 7 + 4 * j), y - 2 + 8 * j2, np.cos(t) * (R0 + 6 + 4 * j) / 1.18), 1.9, ROT, (0, 1.4, 0), bias=.02)          # 어깨에 곤두선 짚
    line = 9.5 + 3.4 * np.sin(a + .7); hug = r - np.maximum(d, 17.) - 1.6; rope = (np.hypot(hug / 2.9, (v.Y - line) / 2.9) < 1); twine(v, rope, .55); v.nudge(rope & (v.Y < line - 1.7), -2); v.nudge(rope & (v.Y > line + .6), 1)          # 굵은 금줄
    for t, h, w in ((-.98, 18, 3.1), (-.06, 17, 3.), (1.32, 18, 3.), (2.5, 17, 3.), (-1.75, 18, 3.), (-2.7, 15, 2.8)): R0 = 21.; charm(v, np.sin(t) * R0, 8. + 3.4 * np.sin(t + .7), np.cos(t) * R0 / 1.14, w, h, t, keep)
    for t in (-.25, .16, .25, -1.25, 1.9): R0 = 21.; x, y, z = np.sin(t) * R0, 7.4 + 3.4 * np.sin(t + .7), np.cos(t) * R0 / 1.14; v.clay(v.line([(x, y, z), (x + .5, y - 4, z + 1.), (x + 1.8, y - 9., z + .4)], 1.7, .8), BLOOD, bias=.16, gloss=.4)          # 마른 고추
    g = (np.hypot((np.hypot(v.X, v.Z * 1.06) - 11.2) / 2.9, (v.Y - 41.2 - .9 * np.sin(a * 2)) / 2.9) < 1); twine(v, g, .6)          # 목에 감긴 금줄
    v.finish(); P['body'] = v
    for n, y0, y1, w0, w1, sd in (('cape', -34, 2, 17, 28, 5), ('hem', -38, 2, 28, 35, 9)):          # 등 뒤의 도롱이 두 토막 (원점: 윗변)
        q = Vox((-44, -48, -18), (44, 6, 14), 9); t = np.clip((1 - q.Y) / 34, 0, 1); w = w0 + (w1 - w0) * t; c = np.floor((q.X + 60) / 1.9); fold = 2.2 * np.sin(q.X * .27 + .8 + .5 * np.sin(q.Y * .06)) * (.35 + .65 * (t if n == 'cape' else 1)); mid = .0047 * q.X ** 2 + fold + 1.1 * (hsh(c, sd * 1.) - .5)
        low = y0 + (0 if n == 'cape' else 10.5 * np.abs(((q.X + 70) / 10.3) % 1 - .5) * 2 + 7. * hsh(c, 2.) - 11.); m = (np.abs(q.X) < w - 2.4 * hsh(np.floor(q.Y / 3), 3.)) & (np.abs(q.Z - mid) < 1.9) & (q.Y < y1) & (q.Y > low); step = ((-q.Y + 6.5 * hsh(c, 6.) + 2. * np.sin(q.X * .2)) % 17) / 17; C = np.array([rgb(k) for k in ROT], np.float32); q.put(m, ROT); k = .24 + .5 * hsh(c, sd + 1.) + .26 * (1 - step) - .30 * (step > .86); q.c[m] = C[np.clip(np.floor(k[m] * len(C)), 0, len(C) - 1).astype(int)]
        lap = m & (step < .2); q.on |= nd.shift(lap, (0, 0, -1), order=0); e = nd.shift(lap, (0, 0, -1), order=0) & ~m; q.c[e] = C[3]; q.g[e] = 0; q.s[e] = 0; q.kind[e] = 0; P[n] = q
    q = Vox((-10, -32, -17), (66, 20, 18), 6); q.clay(q.cap((-8, 0, 0), (33, .4, 0), 3.4, 3.), ROOT, bias=.08, blot=.14); rr = np.hypot(q.Y + .04 * q.X, q.Z * 1.1); cuff = 30 - 6.5 * hsh(np.floor(q.Y / 3.6), np.floor(q.Z / 4.2), 5.); w = np.interp(q.X, [-8, 4, 29], [8.8, 8.8, 9.8]); m = (rr < w) & (rr > w - 2.8) & (q.X > -8) & (q.X < cuff); hang = np.interp(q.X, [2, 10, 20, 30], [5., 12.5, 21., 25.]) - 6.5 * hsh(np.floor(q.X / 3.), 8.); m |= (q.X > 2) & (q.X < 29.4) & (q.Y < 0) & (q.Y > -hang) & (np.abs(np.abs(q.Z) - 4.3 + .07 * (-q.Y)) < 1.4)
    m = rot(q, m, .10, 5., 9) | m & (q.X < 4); q.clay(m, HEMP, bias=-.06, blot=.24, grain=.06); q.nudge(m & (np.sin(q.X * .62 + q.Y * .13) > .76), -1); q.nudge(m & (q.X > 25.5), -1); b = m & (np.abs(q.X - 15 - .2 * q.Y) < 4.2) & (np.abs(q.Y + 6) < 5.) & (q.Z > 0); q.clay(b, BLOOD, bias=.06, blot=.26, only=True)          # 너덜한 삼베 소매
    for y0, L0, k in ((0, 17, 0), (1, 11, 1)):          # 어깨를 덮은 짚
        c = np.floor((np.arctan2(q.Y, q.Z) / 6.28318 + 1) * 46); t = np.clip((q.X + 7) / L0, 0, 1); z = (q.X > -7) & (q.X < -7 + L0 + 5 * hsh(c, 3. + k)) & (np.abs(rr - 9.6 - 2.6 * k - (3.4 - k) * t) < 1.5) & (q.Y > -10 + 4 * k); q.put(z, ROT); C = np.array([rgb(u) for u in ROT], np.float32); q.c[z] = C[np.clip(np.floor((.22 + .5 * hsh(c, 9. + k) + .12 * k)[z] * len(C)), 0, 5).astype(int)]
    for i in range(12): t = i * .5236; spike(q, (23, np.sin(t) * 3.4, np.cos(t) * 3.4), (34 + 3.6 * (i % 3), np.sin(t) * 8. - 2., np.cos(t) * 7.4), 1.8, ROT, bias=-.04)
    fist = copy.deepcopy(q); rags(q, 31, 6.6, 5, 25, 11, -5.); q.clay(q.ell((32, 0, 0), (5.4, 5.6, 5.2)), ROOT, bias=.08, blot=.14); P['armL'] = q; q = fist          # 나뭇가지 손
    q.clay(q.ell((37, 0, 0), (7., 6.6, 6.4), 2.3), ROOT, bias=.0, blot=.16)
    for i, y in enumerate((-5.2, -1.7, 1.8, 5.2)): q.clay(q.line([(33, y, -4.6), (39.5, y + .4, -6.2), (43.6, y + .2, -1.), (42.2, y - .2, 4.8), (36.4, y - .6, 6.6)], 1.9, 1.3), ROOT, bias=.10 + .05 * (i % 2), blot=.14)          # 자루를 움켜쥔 가지들
    P['armR'] = mirror(q)
    v = Vox((-33, -26, -30), (33, 38, 32), 7); a = ang(v); m = v.ell((.6, 14.6, .4), (18.4, 16.4, 17.4), 2.35) | v.cap((0, 4, 0), (0, -4, -.4), 12., 8.6); v.clay(m, SOIL, bias=-.02, deep=1., blot=.26, grain=.05); v.nudge(m & (np.sin(a * 11 + .6) > .55) & (v.Y < 5), -1); v.nudge(m & (v.soft > .64), -1); v.nudge(m & (v.Y > 25), -1)
    R0 = np.hypot(v.X, v.Z * 1.06); frill = (R0 < np.interp(v.Y, [-16, -5, 0], [17., 10., 8.6])) & (R0 > np.interp(v.Y, [-16, -5, 0], [14., 6., 4.])) & (v.Y < -3) & (v.Y > -16 + 8. * teeth(a, 11) + 3. * hsh(np.floor(a * 7), 2.)); v.clay(frill, SOIL, bias=-.12, blot=.26); twine(v, (R0 < 11.6) & (np.abs(v.Y + 3) < 2.6), .7)
    for x0, k in ((13.6, .020), (-12.4, .016)): s = np.sign(x0); u = np.abs(v.X - x0 + s * k * (v.Y - 16) ** 2); v.nudge(m & (u < .7) & (v.Z > 0) & (v.Y > 14), -3); v.nudge(m & (np.abs((v.Y + 40) % 5 - 2.5) < .8) & (u < 2.8) & (v.Z > 0) & (v.Y > 14), -3)
    for x, y, w, h in ((-9.5, 25.4, 4.6, 3.4),): b = m & (np.abs(v.X - x + .2 * (v.Y - y)) < w) & (np.abs(v.Y - y - .16 * (v.X - x)) < h) & (v.Z > 0); v.clay(b, INDIGO, bias=.14, blot=.3, only=True)
    for q0 in (1, -1): v.clay(v.cap((q0 * 1.6, 21.6, 17.4), (q0 * 16.5, 29.2, 10.4), 3., 2.4), SOIL, bias=.02, blot=.24)          # 안쪽으로 내리꽂힌 눈두덩
    hair = (np.hypot(v.X / 23.4, (v.Z + 1.6) / 21.6) < 1) & (np.hypot(v.X / 19.4, v.Z / 18.) > .95) & (v.Y < 25) & (v.Y > -18 + 24. * teeth(a, 19) ** 1.3 + 7. * hsh(np.floor(a * 11), 6.) + 8. * (v.Z > -4)) & ~(v.Z > 2.); strands(v, hair, HAIR, 120, 13., seed=9, lift=-.05); full = copy.deepcopy(v); full.finish()
    eye = ['##            ', '#####         ', '########      ', '###########   ', '############# ', '##############', ' #############', '   ########## ']; pit(v, -8.9, 18, eye, 6); pit(v, 9.1, 18, eye, 6, flip=True); X1 = np.arange(-17, 18); up = lambda x: 11. - .018 * x * x - 1.8 * np.abs(((x + 34.5) / 6.4) % 1 - .5) * 2; dn = lambda x: -3.6 + .034 * np.maximum(0, np.abs(x) - 10) ** 2 - .010 * x * x + 1.6 * np.abs(((x + 31.8) / 6.4) % 1 - .5) * 2; maw = [''.join('#' if dn(x) < y < up(x) else ' ' for x in X1) for y in range(17, -5, -1)]; pit(v, 0, 6.5, maw, 6); v0 = bare(v)
    v.finish(); P['head'] = v; X = {'x': (SEAM, 0), 'r': GLOW['r'], 'y': GLOW['y'], 't': (0x2c1d0e, 0), 'T': (0x4e381b, 0)}
    e = lids(full, v0, eye, -8.9, 18); lids(full, v0, eye, 9.1, 18, e, True); sew = ['x   x   x    ', 'x   x   x  x ', ' x   x   x  x', 'xxxxxxxxxxxxx', ' x   x   x  x', ' x   x   x   ']; add(e, full, sew, -8.9, 17.2, X); add(e, full, sew, 9.1, 17.2, X, flip=True); P['eyes'] = e          # 꿰맨 눈
    def glare(hot):
        n = len(eye[0]); rows = [[' '] * n for _ in eye]
        for r in range(len(eye)):
            for q in range(n):
                if eye[r][q] == ' ': continue
                edge = min((abs(r - r1) + abs(q - q1) for r1 in range(-1, len(eye) + 1) for q1 in range(-1, n + 1) if not (0 <= r1 < len(eye) and 0 <= q1 < n) or eye[r1][q1] == ' '), default=0); k = edge * .9 - abs(q - 8.2) * .17 + (1.0 if hot else -1.); rows[r][q] = ' ' if k < .25 else 'r' if k < .95 else 'y' if k < 1.8 else 'w' if k < 2.7 else 'W'
        return [''.join(q) for q in rows]
    def look(rows): e = patch(v0, rows, -8.9, 18, GLOW, flat=2); return add(e, v0, rows, 9.1, 18, GLOW, flat=2, flip=True)
    P['mad'] = look(glare(1)); P['dizzy'] = look(glare(0)); rows = []
    for y in range(17, -5, -1): rows.append(''.join(' ' if not (dn(x) < y < up(x)) else 'W' if (k := np.hypot(x / 15.5, (y - 3.6 + .012 * x * x) / 7.) + .15 * np.sin(x * 1.2 + y * .8)) < .40 else 'w' if k < .66 else 'y' if k < .92 else 'r' for x in X1))
    low = [q.replace('r', 'k').replace('y', 'r').replace('w', 'r').replace('W', 'y') for q in rows]; P['roar'], P['mouth'] = (patch(v0, q, 0, 6.5, GLOW, flat=2) for q in (rows, low))          # 벌린 입속의 불, 다문 이빨 사이로 새는 희미한 불
    for w, k in ((P['roar'], 1.), (P['mouth'], 1.36)):          # 쪼갠 장작 같은 이빨
        for x, L0, q in ((-13.4, 3.6, 1.5), (-9.8, 7.4, 2.), (-5.6, 5.6, 1.8), (-1.6, 7.8, 2.), (2.8, 5.4, 1.8), (6.8, 8., 2.), (11., 6., 1.8), (14., 3.4, 1.4)): y = up(x) + .6; z = (front(full, x, y + .6) or 0) + v.lo[2] - .8; spike(w, (x, y + .8, z), (x * .96, y - L0 * k, z + 1.2), q, CHIP, bias=.04)
        for x, L0, q in ((-11.4, 4.2, 1.5), (-7.6, 6.2, 1.8), (-3.6, 4.8, 1.7), (.6, 6.6, 1.9), (4.8, 4.6, 1.7), (9., 6., 1.8), (12.6, 3.4, 1.4)): y = dn(x) - .6; z = (front(full, x, y - .6) or 0) + v.lo[2] - .8; spike(w, (x, y - .8, z), (x * .97, y + L0 * k, z + 1.4), q, CHIP, bias=.04)
    h = strawhat(36, 33, 27, seed=11); h.finish(); q = Vox((-50, -13, -47), (50, 52, 47), 11); o = np.array(h.lo) - q.lo; t = tuple(slice(int(o[i]), int(o[i]) + h.n[i]) for i in range(3)); q.on[t] = h.on; q.c[t] = h.c; h = q
    for i in range(7): sickle(h, i * 6.28318 / 7 + .12, 20.4, 7.5, (1.28, 1.02, 1.16, .98, 1.2, 1.04, 1.12)[i], 36 / 33)          # 낫으로 두른 왕관
    for t, y, L0 in ((1.34, -3.6, 15), (-1.22, -3.4, 12), (2.3, -4, 14), (-2.5, -4, 15)): charm(h, np.sin(t) * 28, y, np.cos(t) * 25.6, 2.5, L0, t, h.on.copy())
    P['hat'] = h; P['scythe'] = scythe(); return P
def scythe():
    """커다란 낫 (원점: 쥔 자리). 자루는 y 축, 날은 앞(+z)으로 휘어 내려온다. 녹이 슬고 이가 빠졌다"""
    v = Vox((-9, -66, -14), (9, 78, 78), 4); z0 = 3.4 * np.sin(v.Y * .030) + .8 * np.sin(v.Y * .11); R = 2.5 + .5 * np.sin(v.Y * .19 + 1.) ** 4; m = (np.hypot(v.X, v.Z - z0) < R) & (v.Y > -62) & (v.Y < 66); a = np.arctan2(v.X, v.Z - z0); v.clay(m, ROOT, bias=.10, blot=.10); v.nudge(m & (hsh(np.floor(a * 2), np.floor(v.Y / 15), 2.) < .28), -1); spike(v, (0, -58, 0), (.6, -66, -2.4), 2.4, ROOT)
    for y, h in ((-8, 4.4), (8, 4.4), (-52, 3.), (40, 2.6)): twine(v, (np.hypot(v.X, v.Z - z0) < 3.5) & (np.abs(v.Y - y) < h), .9)
    u = np.clip((v.Z - 2) / 70, 0, 1); top = 65 - 1.5 * u - 36 * u ** 2.1; wide = 15.5 * (1 - u) ** .60 * np.clip(.62 + u * 3, 0, 1) + .9; d = top - v.Y; notch = (hsh(np.floor(v.Z / 3.4), 5.) < .30) * (1.2 + 2.6 * hsh(np.floor(v.Z / 3.4), 8.)) * (v.Z > 8); blade = (v.Z > -5) & (v.Z < 72) & (d > 0) & (d < wide - notch) & (np.abs(v.X) < np.interp(d / np.maximum(wide, .1), [0, .3, 1], [2., 1.5, .6])); k = d / np.maximum(wide, .1)
    v.clay(blade, RUST, bias=.02, deep=.6, blot=.36, grain=.10, gloss=.3); v.clay(blade & (k > .50 + .16 * np.sin(v.Z * .42) + .10 * np.sin(v.Z * 1.1)), STEEL, bias=.06, deep=.5, blot=.30, gloss=.7, only=True); v.nudge(blade & (k > .84), 2); v.nudge(blade & (k < .16), -1); v.nudge(blade & (np.abs(k - .34) < .05), -1)
    q = (np.hypot(v.X, v.Z - z0) < 4.8) & (v.Y > 50) & (v.Y < 68); v.clay(q, RUST, bias=-.02, blot=.3, gloss=.4); keep = v.on.copy(); twine(v, (np.hypot(v.X, v.Z - z0) < 4.4) & (np.abs(v.Y - 46) < 2.4), .8); charm(v, 1.4, 45, -4.4, 2.3, 17, .5, keep); charm(v, -1.6, 46, -6.2, 2.1, 12, -.6, keep)
    return v
WHO = ('acorn', 'scare', 'kscare'); THIN = {'eyes', 'shut', 'brow', 'mad', 'hurt', 'nap', 'dizzy', 'mouth', 'roar', 'glow'}
