"""가방, 가게, 단축키에 나오는 그림을 복셀로 빚는다. python3 icon.py [이름 …] → rpg3d/voxel/hunt/item/이름.webp

물건 하나를 스무 칸 남짓으로 크게 빚어, 게임과 같은 재질로 찍는다(shoot.html). 칸을 크게 쓰는 까닭: 가방 칸의 그림은 화면에서 46px 쯤이라,
칸이 스물다섯을 넘으면 복셀로 보이지 않고 흐릿한 그림이 된다. 무기는 세워서 빚고 찍을 때 눕힌다.
ALL[이름] = (빚는 함수, (옆으로 돌린 각, 내려다보는 각, 눕힌 각), 더할 것). 더할 것: halo 스스로 빛나는 곳에서 번지는 빛, least 작은 물건이 너무 커지지 않게 하는 칸 수"""
import copy, json, os, subprocess, sys, tempfile
import numpy as np
from scipy import ndimage as nd
from PIL import Image, ImageChops, ImageFilter
from vox import Vox, mesh, rgb, hsh
from pack import Pack

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../../rpg3d/voxel/hunt/item'); SIZE = 256; ALL = {}
GOLD = [0x7a4a14, 0xa86e1e, 0xd59a2c, 0xf3c24a, 0xffe28a]; WOOD = [0x6b3a1c, 0x8f5427, 0xb47335, 0xd3964c, 0xedb96f]; PALE = [0x9a6a35, 0xbf8a48, 0xdcae66, 0xf0cd8a, 0xfde6b2]
IRON = [0x3c3f4e, 0x5a5f72, 0x7d8498, 0xa5adbf, 0xd2d8e4, 0xf2f5fa]; BLACK = [0x23242f, 0x343644, 0x4a4d5e, 0x656a7e, 0x8a90a4]; BONE = [0x8f7a5c, 0xb8a27c, 0xd8c6a0, 0xefe2c4, 0xfdf6e4]
VIOLET = [0x2a1a46, 0x40286a, 0x5b3a92, 0x7d56c0, 0xa27fe0]; CYAN = [0x12909c, 0x22c0c2, 0x54e4dc, 0xb4fff2]; RED = [0x6e1420, 0x9a1f2a, 0xc6322f, 0xe5533f, 0xf9826a]; GRIP = [0x5c1519, 0x86201f, 0xb0332c, 0xd04f40]
CLOTH = [0x8d8072, 0xb4a692, 0xd4c8b2, 0xebe2cf, 0xfaf5e8]; PAPER = [0xa98a5e, 0xc9ab7c, 0xe2c99c, 0xf1e0ba, 0xfbf0d4]; TALIS = [0xb98a22, 0xe0b23a, 0xf6d050, 0xffe47c]; INK = [0x2a1c1c, 0x3a2826, 0x4c3630]; CORK = [0x7a4f2c, 0x9c6a3c, 0xbf8a54, 0xd9a872]
HOT = [0xff8a1c, 0xffb62e, 0xffdc4a, 0xfff3a0, 0xfffbe0]

def grid(w, h, d, seed=1): v = Vox((-w, -h, -d), (w, h, d), seed); v.off = np.zeros(v.n, np.float32); return v
def icon(name, view=(.5, .36, 0), **more):
    def keep(f): ALL[name] = (f, view, more); return f
    return keep
def letters(rows, flip=False):
    """글자 그림 → [가로, 세로] 글자판. flip 이면 왼쪽 절반만 적은 것을 오른쪽에 뒤집어 붙인다"""
    r = [q for q in rows.strip('\n').split('\n')]; W = max(map(len, r)); r = [q.ljust(W, '.') for q in r]; r = [q + q[::-1] for q in r] if flip else r; return np.array([list(q) for q in r[::-1]]).T
def look(A, v, x, y):
    """칸마다 글자판의 어느 글자에 놓이는지"""
    i = np.floor(v.X - x + A.shape[0] / 2).astype(int); j = np.floor(v.Y - y + A.shape[1] / 2).astype(int); ok = (i >= 0) & (i < A.shape[0]) & (j >= 0) & (j < A.shape[1]); return np.where(ok, A[np.clip(i, 0, A.shape[0] - 1), np.clip(j, 0, A.shape[1] - 1)], '.')
def dye(v, m, how):
    """how: 빛깔 목록 또는 (빛깔 목록, clay 에 줄 것)"""
    cols, k = how if isinstance(how, tuple) else (how, {}); k = dict(k); glow = k.pop('glow', 0); v.clay(m, cols, **{**dict(bias=.06, deep=1., blot=.14), **k})
    if glow: v.g[m] = glow
def art(v, rows, pal, x=0., y=0., z=0., deep=3., soft=2.6, back=1., up={}, flip=False):
    """글자로 그린 모양을 도톰하게: 가장자리는 둥글고 가운데는 두껍다. up 은 더 도드라질 글자"""
    A = letters(rows, flip); M = ~np.isin(A, ['.', ' ']); d = nd.distance_transform_edt(np.pad(M, 1))[1:-1, 1:-1]; t = deep * np.sqrt(1 - (1 - np.clip(d / soft, 0, 1)) ** 2)
    for c, k in up.items(): t = np.where(A == c, t + k, t)
    L = look(A, v, x, y); T = look(t, v, x, y) if False else np.where(L != '.', t[np.clip(np.floor(v.X - x + A.shape[0] / 2).astype(int), 0, A.shape[0] - 1), np.clip(np.floor(v.Y - y + A.shape[1] / 2).astype(int), 0, A.shape[1] - 1)], 0); Z = v.Z - z; body = (T > 0) & (Z < T) & (Z > -T * back)
    for c in np.unique(L):
        if c in pal: dye(v, body & (L == c), pal[c])
    return body
def decal(v, rows, pal, x=0., y=0., push=False, flip=False):
    """이미 빚은 것의 앞면에 글자 그림을 칠한다. push 면 한 칸 내민다"""
    A = letters(rows, flip)
    for i in range(A.shape[0]):
        for j in range(A.shape[1]):
            if A[i, j] in pal: c, g = pal[A[i, j]] if isinstance(pal[A[i, j]], tuple) else (pal[A[i, j]], 0); v.front(x - A.shape[0] / 2 + i + .5, y - A.shape[1] / 2 + j + .5, c, push, g, .3)
def front(v, m, cols, **k):
    """앞에서 본 모양 m 을 앞면 한 겹에만"""
    f = v.on & ~np.concatenate([v.on[:, :, 1:], np.zeros_like(v.on[:, :, :1])], 2) & (v.Z > -1); v.put(f & m, cols, **k)
def bulb(v, c, r, cols, p=2., **k): m = v.ell(c, (r, r, r) if np.isscalar(r) else r, p); dye(v, m, (cols, k)); return m
def eyes(v, x, y, s=1., cols=(0x2a1d2c,)):
    """작은 해골의 눈과 코를 앞면에 또렷하게"""
    for k in (-1, 1): front(v, (abs(v.X - x - k * 1.9 * s) < 1.05 * s) & (abs(v.Y - y) < 1.1 * s), list(cols))
    front(v, (abs(v.X - x) < .55) & (abs(v.Y - y + 2 * s) < .6), 0x4a3436)
def skull(v, x, y, z, s=1., eye=None, cols=BONE, jaw=True):
    """해골: 둥근 머리, 좁은 턱, 움푹한 눈. eye 를 주면 눈 속에서 빛난다"""
    dye(v, v.ell((x, y, z), (3.7 * s, 3.4 * s, 3.2 * s), 2.4), (cols, dict(blot=.04)))
    if jaw: dye(v, v.ell((x, y - 2.9 * s, z + .4 * s), (2.4 * s, 1.9 * s, 2.3 * s), 2.8), (cols[:-1], dict(blot=.04)))
    for k in (-1, 1):
        q = v.on & (abs(v.X - x - k * 1.6 * s) < 1.08 * s) & (abs(v.Y - y + .4 * s) < 1.15 * s) & (v.Z > z + 1.2 * s); v.put(q, 0x2a1d2c)
        if eye: v.put(q & (abs(v.X - x - k * 1.5 * s) < .75 * s) & (abs(v.Y - y + .5 * s) < .8 * s), eye[1:], .5, glow=.8)
    v.tint((abs(v.X - x) < .55 * s) & (abs(v.Y - y + 2.1 * s) < .55 * s) & (v.Z > z + 1.5 * s), 0x4a3436)
def wisp(v, pts, r=1.5, cols=CYAN, glow=.75):
    """끝이 가늘어지는 도깨비불 한 줄기"""
    P = np.array(pts, float); n = 14; t = np.linspace(0, 1, n); q = np.linspace(0, 1, len(P)); S = np.stack([np.interp(t, q, P[:, i]) for i in range(3)], 1); S = nd.gaussian_filter1d(S, 1.2, axis=0, mode='nearest'); m = np.zeros(v.n, bool)
    for i in range(n - 1): a, b = (r * (1 - j / n) ** .7 * min(1, .55 + j / 5) for j in (i, i + 1)); m |= v.cap(S[i], S[i + 1], max(a, .55), max(b, .55))
    m &= ~v.on; v.put(m, cols, .25, glow=glow); return m

def torus(v, c, R, r, flat=1.): return np.hypot(np.hypot(v.X - c[0], v.Y - c[1]) - R, (v.Z - c[2]) / flat) < r
def bow(v, x, y, z, cols, s=1., tail=4., bead=None):
    """앞에서 묶은 끈: 고리 둘, 늘어진 끝 둘, 매듭"""
    for k in (-1, 1): dye(v, v.ell((x + k * 2.5 * s, y + .5 * s, z), (2.1 * s, 1.35 * s, 1.2)), (cols, dict(bias=.05))); dye(v, v.line([(x, y, z), (x + k * 1.3 * s, y - tail * .55, z + .3), (x + k * 1.7 * s, y - tail, z + .2)], .85 * s, 1.05 * s), (cols, {}))
    if bead:
        for k in (-1, 1): v.put(v.ell((x + k * 1.8 * s, y - tail - 1, z + .2), (1.2, 1.5, 1.2)), bead, .3)
    dye(v, v.ell((x, y, z + .5), (1.35 * s, 1.25 * s, 1.3)), (cols, dict(bias=.18)))
def wrap(v, m, cols, step=1.6, lean=.7):
    """비스듬히 감은 천: 밝고 어두운 띠가 번갈아 온다"""
    n = len(cols) // 2; v.put(m, cols[n:], .25); v.tint(m & (np.floor((v.Y + v.X * lean) / step) % 2 == 0), cols[max(0, n - 1):n + 1], grain=.25)
def twist(v, m, c, cols, many=22):
    """꼬아 만든 둥근 끈"""
    a = np.arctan2(v.Y - c[1], v.X - c[0]); r = np.hypot(v.X - c[0], v.Y - c[1]); q = (a / 6.2832 * many + r * .42) % 1; n = len(cols); v.put(m, cols[1:n - 1], .2); v.tint(m & (q < .34), cols[:2], grain=.2); v.tint(m & (q > .66), cols[n - 2:], grain=.2)
def star(v, c, R, k=.45, thick=1.8, lean=0.):
    a = np.arctan2(v.X - c[0], v.Y - c[1]) + lean; q = np.abs(((a / 6.2832 * 5) % 1) - .5) * 2; r = np.hypot(v.X - c[0], v.Y - c[1]); e = R * k + (R - R * k) * q ** 1.35; return (r < e) & (abs(v.Z - c[2]) < thick * np.clip(1.3 - r / np.maximum(e, .1), .35, 1))
def gem(v, c, r, cols, glow=0):
    """깎은 보석: 왼쪽 위 면이 가장 밝고 오른쪽 아래 면이 가장 어둡다"""
    X, Y, Z = ((q - a) / b for q, a, b in zip((v.X, v.Y, v.Z), c, r)); m = abs(X) + abs(Y) + abs(Z) < 1; t = np.where(Y > 0, np.where(X < 0, 3, 2), np.where(X < .05, 1, 0))
    for i in range(4): v.put(m & (t == i), cols[i], gloss=.25)
    v.put(m & (X > -.62) & (X < -.12) & (Y > .1) & (Y < .55) & (Z > 0) & (abs(X) + abs(Y) < .62), cols[4], gloss=.4); v.g[m] = glow; return m
RUBY = [0x6e0c18, 0x96131f, 0xc01d26, 0xe8382e, 0xffb49a]; EMER = [0x0b4a26, 0x126b32, 0x1f9642, 0x46c65c, 0xd0ffc0]; SKY = [0x123f8c, 0x1c62c4, 0x2f8cf0, 0x68bcff, 0xe8fbff]; LAVA = [0x2a1216, 0x401a20, 0x5c2628, 0x7e3632]; FIRE = [0xe8401c, 0xff7a22, 0xffb43c, 0xffe68c]
BAMB = [0x3c5a1e, 0x5a7d28, 0x7ea238, 0xa5c450, 0xcfe07a]; CANE = [0x7a5c22, 0xa07f30, 0xc4a444, 0xe0c568, 0xf4e296]; LEATH = [0x4e2817, 0x713d20, 0x97552c, 0xba7540, 0xd6985c]; NAVY = [0x1c2138, 0x2a3156, 0x3c4778, 0x5563a0, 0x7484c4]; GREY = [0x55504e, 0x736d69, 0x918a84, 0xaea69e, 0xc9c2b8]
SILK = [0x5c6b38, 0x809150, 0xa6b56e, 0xc8d394, 0xe6edc0]; LINEN = [0x8f7452, 0xb3946c, 0xd2b68c, 0xe8d2ac, 0xf8e9cb]; GREEN = [0x1e4a1c, 0x2f6a26, 0x468a32, 0x66aa44, 0x94cc62]; ROPE = [0x6c4520, 0x8f6230, 0xb58344, 0xd4a662, 0xecc98a]; NIGHT = [0x14121e, 0x1f1b2e, 0x2c2742]; BLUE = [0x17407f, 0x2360b4, 0x3c86dc, 0x7cb8f4]

# ---- 쓰는 물건
@icon('i-potion', (.35, .28, .10))
def potion():
    """붉은 호리병: 코르크 마개, 허리의 금빛 끈과 술"""
    v = grid(8, 12, 8, 7); R = [0x6a0d16, 0x921620, 0xbb2426, 0xd93a2c]; v.clay(v.lathe([(-11, 4.0, 4.0), (-10.2, 5.4, 5.4), (-6.8, 6.8, 6.8), (-3.2, 5.4, 5.4), (-1.0, 3.0, 3.0), (0, 2.8, 2.8), (1.8, 3.9, 3.9), (3.8, 4.2, 4.2), (5.8, 3.0, 3.0), (7, 2.1, 2.1), (8, 2.0, 2.0)]), R, .06, 1.1, .08, gloss=.5)
    v.put(v.rod(7, 8.4, 2.7, 2.7), GOLD[2:], .4); v.put(v.rod(8.2, 11.4, 2.0, 2.5), CORK[1:], .5, up=.5); v.put(v.rod(-1.5, .6, 3.8, 3.5), GOLD[1:4], .4); v.put(v.ell((.5, -.4, 3.6), (1.9, 1.7, 1.3)), GOLD[3:], .3)
    for s in (-1, 1): v.put(v.line([(.5, -.8, 4.2), (.5 + s * 1.9, -3.6, 6.3)], .75), GOLD[2:4]); v.put(v.line([(.5 + s * 2, -3.8, 6.6), (.5 + s * 2.4, -7.4, 7.2)], .9, 1.4), GOLD[2:], .6)
    for x, y in ((-4, -5), (-4, -6), (-4, -4), (-5, -7), (-3, -3), (-2, 4), (-2, 3), (-3, 2)): v.front(x + .5, y + .5, 0xffd2c4, glow=.25)
    return v
@icon('i-haste', (.3, .22, .08), halo=.6)
def haste():
    """둥근 유리병 속의 초록 물약과 바람"""
    v = grid(13, 12, 12, 9); c = (1.5, -4, 0); ball = v.ell(c, (7.2, 7.0, 7.2)) & (v.Y > -10.6); G = [0x1c6a22, 0x2e9a2c, 0x5acb3a, 0xa0ee5a]; v.clay(ball, [0x7fb0a8, 0xa8d2c8, 0xd4f0e8, 0xf2fffb], .0, 1., .05, gloss=.6); wet = ball & (v.Y < -1.8 + .5 * np.sin(v.X * 1.2)); v.clay(wet, G, .1, 1.1, .1, gloss=.5); v.g[wet] = .2; v.tint(ball & ~wet & (v.Y < -.6), 0xc8ff8a, glow=.4)
    v.put(v.rod(2.0, 6, 2.5, 2.5, (1.5, 0)), [0xa8d2c8, 0xd4f0e8], gloss=.5); v.put(v.rod(5.4, 7, 3.3, 3.3, (1.5, 0)), [0xc8ebe2, 0xeefcf7]); v.put(v.rod(6.8, 10.8, 2.3, 2.9, (1.5, 0)), CORK[1:], .5, up=.5); v.put(v.rod(2.6, 4.6, 3.2, 3.2, (1.5, 0)), GOLD[1:4], .4)
    v.put(v.ell((4, 3.4, 2.4), (1.8, 1.7, 1.4)), GOLD[3:], .3)
    for s, e in ((2.2, -1.2), (.6, -2.8)): v.put(v.line([(4, 3.2, 3), (4 + s, e + 2, 5), (4.2 + s, e, 6)], .75, 1.25), GOLD[2:], .5)
    for x, y in ((-3, -1), (-4, -2), (-4, -3), (-3, 0), (-2, 1)): v.front(x + .5, y + .5, 0xffffff, glow=.3)
    for x, y in ((3, -5), (0, -7), (4, -8), (1, -4)): v.front(x + .5, y + .5, 0xe2ffb0, glow=.6)
    for y, x0, x1 in ((4.4, -9.6, -3.4), (1.2, -12.6, -6.6), (-2.0, -10.8, -7.6)): m = v.cap((x1, y, 2), (x0, y, 2), .95, .5) & ~v.on; v.put(m, [0x86e45c, 0xb4f884, 0xe6ffc0], .3, glow=.35)          # 바람 세 줄기
    return v
def parchment(tie, motif, pal):
    """펼친 주문서: 위아래로 말린 종이, 가운데 그림, 끈"""
    v = grid(11, 15, 6, 11); sheet = (abs(v.X) < 7.5) & (abs(v.Y) < 8.5) & (abs(v.Z + .6) < 1.05); v.put(sheet, PAPER[2:], .25); v.put(sheet & ((abs(v.X) > 6.5)), PAPER[1:3], .4)
    for y in (-8.6, 8.6): r = v.cap((-8.6, y, 0), (8.6, y, 0), 2.7) & (abs(v.X) < 9); dye(v, r, (PAPER, dict(bias=.04))); v.tint(r & (abs(v.X) > 8), 0x8a6a42); v.put(v.cap((-10.2, y, 0), (10.2, y, 0), 1.3) & ~v.on, WOOD[1:4])
    if callable(motif): motif(v)
    else: decal(v, motif, pal)
    v.put(v.cap((-9, -8.6, 0), (9, -8.6, 0), 3.2) & (abs(v.X) < 1.6), tie[1:], .4); v.put(v.line([(-.6, -8.6, 3.4), (-2.2, -11, 4), (-2.6, -13.6, 4)], 1.0, 1.5), tie[1:], .4); v.put(v.line([(.6, -8.6, 3.4), (2.4, -10.6, 4), (3.2, -12.4, 4)], 1.0, 1.4), tie[:3], .4); v.put(v.ell((0, -8.4, 3.4), (1.9, 1.7, 1.4)), tie[2:], .3)
    return v
@icon('i-return', (.36, .2, -.10))
def ret(): return parchment(GREEN, '''
....ooooo....
..ooOOOOOoo..
.oOOOOOOOOOo.
ooooooooooooo
..bccccccccb.
..bcddcwwwcb.
..bcddcwwwcb.
..bcddccccb..
.ggggggggggg.''', dict(o=0x7a3a1c, O=0xc2662c, b=0x6a3a20, c=0xf6dca6, d=0x6a3a20, w=(0xffc23c, .4), g=0x5c8a34))
def whirl(v):
    x, y = v.X, v.Y - .8; a = np.arctan2(y, x); r = np.hypot(x, y); front(v, r < 6, [0x1d57b8, 0x2b74da, 0x3f93ee], grain=.3, glow=.2); q = ((a - r * .62) / 6.2832 * 2) % 1; front(v, (r < 5.6) & (r > .9) & (q < .36), [0xa6e0ff, 0xdff6ff], grain=.3, glow=.55); front(v, r < 1.5, 0xffffff, glow=.7)
@icon('i-teleport', (.36, .2, -.10))
def tele(): return parchment(BLUE, whirl, {})
def talis(v, rows, cols):
    """노란 부적: 살짝 휜 종이, 붉은 테, 가운데 그림"""
    bend = 1.5 * np.sin((v.Y + 11) / 22 * 4.4 - .9); X, Y = v.X, v.Y; on = (abs(X) < 8) & (abs(Y) < 11) & (abs(v.Z - bend) < 1.05); v.put(on, TALIS[2:], .25); v.put(on & ((abs(X) > 7) | (abs(Y) > 10)), TALIS[:2], .4)
    v.put(on & (((abs(X) > 5) & (abs(X) < 6) & (abs(Y) > 5) & (abs(Y) < 9)) | ((abs(Y) > 8) & (abs(Y) < 9) & (abs(X) > 2) & (abs(X) < 6))), 0xb8621a)
    A = look(letters(rows), v, 0, 0)
    for c, k in cols.items(): v.put((abs(v.Z - bend - .9) < 1.05) & (A == c), k, .4)
    return v
@icon('i-wscroll', (.42, .14, -.10))
def wscroll(): return talis(grid(9, 12, 5, 13), '''
....bb....
...brrb...
...brrb...
...brrb...
...brrb...
...brrb...
...brrb...
...brrb...
.bbbrrbbb.
.brrrrrrb.
.bbbrrbbb.
...brrb...
...brrb...
...bbbb...''', dict(r=[0xd0281f, 0xe8402e], b=[0x8c1414, 0xa51a18]))
@icon('i-ascroll', (.42, .14, -.10))
def ascroll(): return talis(grid(9, 12, 5, 13), '''
.bb....bb.
bccbbbbaab
bccccaaaab
bccccaaaab
bccccaaaab
bccccaaaab
bccccaaaab
bccccaaaab
.bcccaaab.
.bcccaaab.
..bccaab..
...bcab...
....bb....''', dict(b=[0x173e86, 0x1d4c9c], c=[0x5aa6ee, 0x74bcf6], a=[0x2b72c8, 0x3a86da]))
@icon('i-coin', (.5, .16, 0))
def coin():
    """네모 구멍이 뚫린 엽전"""
    v = grid(11, 11, 4, 3); d = np.hypot(v.X, v.Y); hole = np.maximum(abs(v.X), abs(v.Y)); on = (d < 10.4) & (hole > 3); v.clay(on & (abs(v.Z) < 1.6), GOLD[:4], .02, 1., .1, gloss=.3); v.clay(on & (d > 8.4) & (abs(v.Z) < 2.6), GOLD[1:], .05, 1., .05, gloss=.6); v.clay(on & (hole < 4.2) & (abs(v.Z) < 2.6), GOLD[1:], .05, 1., .05, gloss=.6)
    for a, b in ((0, 1), (0, -1), (1, 0), (-1, 0)): v.put((abs(v.X - a * 6.3) < (.7 if b else 1.1)) & (abs(v.Y - b * 6.3) < (1.1 if b else .7)) & (abs(v.Z) < 2.1) & on, GOLD[3:], .3, gloss=.5)
    return v

# ---- 무기: 세워서 빚고, 찍을 때 오른쪽 위로 눕힌다
LEAN = -.785
def blade(v, y0, y1, w, thick, cols, tip=5., **k):
    """날: 가운데가 도톰하고 끝은 뾰족하다"""
    half = np.where(v.Y > y1 - tip, w * np.clip((y1 - v.Y) / tip, 0, 1), w); m = (v.Y > y0) & (v.Y < y1) & (abs(v.X) < half) & (abs(v.Z) < thick * np.clip(1.2 - abs(v.X) / np.maximum(half, .1), .3, 1)); dye(v, m, (cols, {**dict(bias=.06, deep=1.15, blot=.08), **k})); return m
@icon('w-sword1', (.5, 0, LEAN))
def sword1():
    """나무 대검: 나무 등에 쇠를 덧댄 날, 푸른 보석 셋, 남색 코등이, 흰 천을 감은 손잡이(손에 든 모형과 같게)"""
    v = grid(7, 16, 4, 21); m = blade(v, -5, 15, 3.1, 1.9, WOOD[1:], 5.5, blot=.05); e = m & (v.X > .9 + .35 * np.sin(v.Y * .9)); v.clay(e, IRON[2:], bias=.06, blot=.04, gloss=.3); v.tint(m & ~e & (v.X < -1.9) & (v.Y < 9.5), WOOD[3:]); v.tint(m & (abs(v.X - .5) < .55) & (v.Y < 10), WOOD[:2])
    for y in (-1.6, 2.6, 6.8): gem(v, (-.5, y, 1.7), (1.5, 1.7, 1.5), SKY, .25)
    dye(v, v.ell((0, -6, 0), (6.2, 1.9, 2.6), 3), (NAVY[:4], {}))
    for s in (-1, 1): bulb(v, (s * 5.2, -5.4, 0), (1.7, 1.7, 2.1), NAVY[1:])
    wrap(v, v.rod(-12.4, -7.6, 1.8, 1.8), CLOTH, 1.5); bulb(v, (0, -13.4, 0), 2.4, NAVY[:4]); return v
@icon('w-staff1', (.45, 0, LEAN))
def staff1():
    """나무 지팡이: 보라 감개, 금빛 별"""
    v = grid(8, 19, 4, 25); h = v.line([(0, -16, 0), (.4, -8, 0), (-.3, 0, 0), (0, 7, 0)], 1.45, 1.35); dye(v, h, (WOOD, {})); v.tint(h & (abs(v.Y + 9) < .6), WOOD[:2]); v.tint(h & (abs(v.Y + 1) < .6), WOOD[:2]); dye(v, v.ell((0, -15.6, 0), (1.9, 1.5, 1.9)), (WOOD[:3], {})); wrap(v, v.rod(2.2, 7.4, 1.9, 1.9), VIOLET, 1.5); dye(v, v.ell((0, 7.8, 0), (2.4, 1.1, 2.4)), (GOLD, {})); s = star(v, (0, 12, 0), 6.4, .44, 2.3, .785); v.clay(s, GOLD[1:], .02, 1.1, .06); v.g[s] = .2; return v
def arc(v, r0, r1, R=15., a=1.05, x=-9.5, n=18):
    """활의 몸: 가운데가 굵고 양 끝이 가늘다. 끝은 살짝 되휜다"""
    t = np.linspace(-a, a, n); P = [(x + R * np.cos(q) + (1.6 * ((abs(q) - a * .8) / (a * .2)) if abs(q) > a * .8 else 0), R * np.sin(q), 0) for q in t]; m = np.zeros(v.n, bool)
    for i in range(n - 1): f = lambda q: r1 + (r0 - r1) * max(0, 1 - (abs(q) / a) ** 1.5); m |= v.cap(P[i], P[i + 1], f(t[i]), f(t[i + 1]))
    return m, P
@icon('w-bow1', (-.3, 0, .785))
def bow1():
    """나무 활: 붉은 감개"""
    v = grid(10, 15, 4, 29); m, P = arc(v, 2.1, 1.1); dye(v, m, (WOOD, dict(bias=.02))); v.put(v.box(-2.0, -.9, -12.6, 12.6, 0, 1), [0xe8dcc0, 0xfff6e0]); wrap(v, v.ell((5.5, 0, 0), (2.5, 2.9, 2.5)) & (abs(v.Y) < 2.6), GRIP, 1.4, 0); v.tint(m & (abs(abs(v.Y) - 3.4) < .6), GOLD[2:4]); return v
def steel(v, y0, y1, w, tip):
    """무쇠 날: 가운데 줄에서 갈라져 한쪽은 밝고 한쪽은 어둡다"""
    m = blade(v, y0, y1, w, 2.0, IRON[1:5], tip, deep=.8, blot=.04, gloss=.3); v.nudge(m & (v.X > 0), -1); v.tint(m & (abs(v.X + .5) < .6) & (v.Y < y1 - tip * .5), IRON[4:]); v.nudge(m & (v.X < -w + 1.3), 1); return m
def guard(v, y, w):
    dye(v, v.ell((0, y, 0), (w, 1.9, 2.6), 3.2), (BLACK[:4], dict(bias=.04)))
    for s in (-1, 1): bulb(v, (s * (w - 1.3), y, 1.9), 1.3, IRON[2:5])
@icon('w-sword2', (.5, 0, LEAN))
def sword2():
    """무쇠 대검: 넓은 날, 두 손으로 쥐는 긴 자루"""
    v = grid(9, 17, 4, 35); steel(v, -3.6, 16.6, 4.2, 6.5); guard(v, -4.6, 7.4); wrap(v, v.rod(-13.0, -6, 1.8, 1.8), GRIP, 1.5); dye(v, v.rod(-10.0, -9.0, 2.3, 2.3), (GOLD[1:4], {})); bulb(v, (0, -14.2, 0), 2.5, IRON[:5], gloss=.4); return v
@icon('w-sword3', (.42, 0, LEAN), halo=.8)
def sword3():
    """저승 대검: 이 빠진 뼈 날, 청록 금, 해골 자루끝"""
    v = grid(11, 17, 6, 23); y1 = 16.6; w = np.where(v.Y > y1 - 7, 4.0 * np.clip((y1 - v.Y) / 7, 0, 1), 4.0) - 1.4 * ((abs(v.Y - 6) < .8) & (v.X < 0)) - 1.4 * ((abs(v.Y - 1) < .8) & (v.X > 0)); m = (v.Y > -4) & (v.Y < y1) & (abs(v.X) < w) & (abs(v.Z) < 2.0 * np.clip(1.2 - abs(v.X) / np.maximum(w, .1), .35, 1)); dye(v, m, (BONE, dict(bias=-.08, deep=1.1, blot=.03)))
    v.put(m & (np.abs(v.X - 1.0 * np.sin(v.Y * .8)) < .8) & (v.Y < 12) & (v.Y > -3), CYAN[1:3], .3, glow=.6); v.put(m & (np.abs(v.X - (v.Y - 3) * .8) < .6) & (v.X > .4) & (v.X < 3), CYAN[1:3], .3, glow=.5); v.put(m & (np.abs(v.X + (v.Y - 7.5) * .8) < .6) & (v.X < -.4) & (v.X > -3), CYAN[1:3], .3, glow=.5)
    dye(v, v.cap((-5.4, -5, 0), (5.4, -5, 0), 1.5), (BONE[:4], dict(bias=-.1)))
    for s in (-1, 1): bulb(v, (s * 6.4, -4.1, 0), 1.8, BONE, bias=-.02, blot=.03); bulb(v, (s * 6.4, -6.2, 0), 1.7, BONE[:4], blot=.03)
    gem(v, (0, -5, 1.6), (2.2, 2.4, 1.7), [0x0c6470] + CYAN, .5); wrap(v, v.rod(-10.4, -6.4, 1.7, 1.7), VIOLET, 1.5); skull(v, 0, -12.2, 0, 1.0); dye(v, v.line([(1.4, -8.6, 1), (4.6, -9.6, 1.4), (6.6, -12.2, 1.2)], 1.1, 1.7), (VIOLET[1:], dict(bias=.1)))
    wisp(v, [(5, 3, 1), (8, 4.4, 1.6), (7.6, 7.4, 1), (9.4, 10.6, 0)], 1.6); wisp(v, [(-4.8, 3, 1), (-7.6, 5, 1.6), (-6.8, 8, 1), (-8.4, 11, 0)], 1.5); return v

DARK = [0x1c1418, 0x2e2126, 0x443238, 0x5f4850]; TRUNK = [0x3e2617, 0x5c3a23, 0x7c5232, 0x9e6e45, 0xc0925f]
@icon('w-totem', (.12, 0, -.66), halo=.7)
def totem():
    """먼지 대왕의 장승: 부릅뜬 눈과 벌린 입에서 흙의 불이 샌다. 깨진 벙거지, 새끼를 감은 자루"""
    v = grid(9, 18, 9, 51); q = np.hypot(v.X, v.Z); R = np.interp(v.Y, [-17, -5, -3, 1, 12], [1.6, 2.3, 4.2, 6.2, 6.4]); m = (q < R) & (v.Y > -17) & (v.Y < 11.6); dye(v, m, (TRUNK, dict(bias=.05, blot=.10)))
    v.clay((q < 8.6) & (v.Y > 10.6) & (v.Y < 12.3) | (q ** 2 / 36 + np.maximum(v.Y - 12.3, 0) ** 2 / 26 < 1) & (v.Y > 11) & ~((v.X > 1.6) & (v.Y > 14.6)), DARK, bias=.08)
    for s in (-1, 1):
        k = (abs(v.X - s * 3.) < 2.1) & (abs(v.Y - 6.5 - .35 * (v.X * s - 3)) < 1.9) & (v.Z > 1); v.cut(v.on & k & (v.Z > 5.2)); v.put(v.on & k, [0x1a0b08]); v.put(v.on & k & (abs(v.X - s * 2.8) < 1.6) & (abs(v.Y - 6.2 - .35 * (v.X * s - 3)) < 1.3), HOT[:3], .5, glow=1)
        v.clay(v.cap((s * .5, 7.6, 6.2), (s * 5.6, 10.2, 3.6), 1.3, 1.0), TRUNK[:3], bias=0.)
    dye(v, v.ell((0, 4.6, 6.0), (1.4, 1.9, 1.5)), (TRUNK[2:], dict(bias=.1)))
    w = (abs(v.X) < 5.) & (abs(v.Y + .2 + .09 * v.X ** 2) < 2.1) & (v.Z > 1); v.cut(v.on & w & (v.Z > 5.)); v.put(v.on & w, [0x1a0b08]); v.put(v.on & w & (abs(v.X) < 4.2) & (abs(v.Y + .2 + .09 * v.X ** 2) < 1.2), [0xb8480c, 0xff8c1c, 0xffb62e], .6, glow=.9)
    for x, a, b in ((-3.4, 1.9, -1.5), (3.4, 1.9, -1.5), (-1.2, -2.1, .2), (1.2, -2.1, .2)): y = -.2 - .09 * x * x; v.clay(v.cap((x, y + a, 5.0), (x, y + b, 5.6), .95, .5), BONE[2:], bias=.12)
    wrap(v, v.rod(-14.6, -6.0, 2.5, 2.5), ROPE, 1.5); return v
@icon('w-scythe', (.30, 0, LEAN), halo=.7)
def scythe():
    """왕 허수아비의 낫: 휜 자루, 녹슨 긴 날, 날등에 밴 나무의 불"""
    v = grid(17, 18, 4, 53); c = .9 * np.sin(v.Y * .17); q = np.hypot(v.X - c, v.Z); dye(v, (q < 1.6) & (v.Y > -17) & (v.Y < 15), (TRUNK[:4], dict(bias=.05, blot=.14)))
    u = np.clip((-v.X + 1) / 17, 0, 1); top = 15.6 + 1.3 * np.sin(u * 3) - 13.5 * u ** 2; w = 8.6 * (1 - u) ** .62 * np.clip(.55 + u * 3, 0, 1) + .6; d = top - v.Y; k = d / np.maximum(w, .1); m = (v.X < .8) & (v.X > -16) & (d > 0) & (d < w) & (abs(v.Z) < np.where(k < .4, 1.7, 1.))
    v.clay(m, [0x46231a, 0x6a3522, 0x8f4b2a, 0xb36a3a], bias=.10, blot=.2); e = m & (k > .50); v.clay(e, IRON[2:], bias=.08, blot=.08, gloss=.3); v.nudge(m & (k > .84), 1); v.put(m & (k > .16) & (k < .42) & (v.X < -2) & (np.floor(v.X / 2) % 2 == 0), [0x46c65c, 0x9cf07a, 0xe8ffd0], .4, glow=.9)
    wrap(v, (np.hypot(v.X - c, v.Z) < 2.3) & (v.Y > 9.6) & (v.Y < 14.2), ROPE, 1.4)
    for y in (-10.5, -3.): wrap(v, (np.hypot(v.X - c, v.Z) < 2.2) & (abs(v.Y - y) < 2.1), ROPE, 1.4)
    dye(v, v.line([(1.6, 10, 1.4), (3.2, 6.6, 1.8), (2.5, 3.6, 1.6)], 1.1, 1.3), (CLOTH[1:], dict(bias=.1))); return v

@icon('w-bow3', (-.3, 0, .785), halo=.8)
def bow3():
    """망령 활: 뼈마디, 해골, 청록 시위"""
    v = grid(12, 16, 5, 41); t = np.linspace(-1.0, 1.0, 7); P = [(-9.5 + 15 * np.cos(q), 14.4 * np.sin(q), 0) for q in t]
    for i in range(6): dye(v, v.cap(P[i], P[i + 1], 1.45), (BONE[:4], dict(bias=-.1, blot=.03)))
    for p in P[1:-1]: dye(v, v.ell(p, (2.3, 2.3, 2.3)), (BONE, dict(blot=.03)))
    v.put(v.box(-2, -.9, -11, 11, 0, 1), CYAN[2:], .3, glow=.8); skull(v, -1.6, 12.2, .6, .95); skull(v, -1.6, -11, .6, .95); wrap(v, v.ell((5.5, 0, 0), (2.9, 3.2, 2.8)), VIOLET, 1.5, 0); gem(v, (5.9, 0, 2.6), (2.0, 2.2, 1.5), [0x0c6470] + CYAN, .5)
    wisp(v, [(6.4, 6, 1), (9, 6.6, 1), (8.8, 9.6, 1), (10.8, 12, 0)], 1.6); wisp(v, [(6.4, -5, 1), (9.6, -5.6, 1), (8.8, -8.4, 1), (11, -11, 0)], 1.5); return v
@icon('w-staff3', (.4, 0, LEAN), halo=.8)
def staff3():
    """망령 지팡이: 뼈마디, 해골 왕관, 청록 구슬"""
    v = grid(10, 17, 6, 45)
    for y in np.arange(-13.4, 1, 3.6): dye(v, v.cap((0, y, 0), (0, y + 3.2, 0), 1.15), (BONE[:4], dict(bias=-.05))); dye(v, v.ell((0, y, 0), (1.95, 1.25, 1.95)), (BONE, {}))
    gem(v, (0, -15, 0), (1.9, 2.2, 1.9), [0x0c6470] + CYAN, .5); wrap(v, v.rod(.6, 3.6, 2.1, 2.1), VIOLET, 1.5); dye(v, v.line([(1.4, 1.6, 1), (4.6, 1.2, 1.4), (6.6, -1.4, 1.2)], 1.1, 1.6), (VIOLET[1:], dict(bias=.1)))
    for s in (-1, 1): dye(v, v.line([(s * 1, 4, 0), (s * 5.4, 6, 0), (s * 6.4, 10.4, 0), (s * 3.6, 15, 0)], 1.7, .7), (BONE, dict(bias=-.02)))
    skull(v, 0, 6.6, 1, 1.0); o = bulb(v, (0, 13, 0), 2.7, CYAN, bias=.1); v.g[o] = .5; wisp(v, [(-4, -6, 1), (-7, -5, 1), (-6.4, -2, 1), (-8.6, .6, 0)], 1.5); wisp(v, [(4, -9, 1), (6.6, -8.4, 1), (6.2, -5.8, 1), (8, -4, 0)], 1.3); return v
def saber(v, y0, y1, bend, w, cols, edge, thick=1.5, **k):
    """한손검의 날: 등 쪽으로 살짝 휜 외날. 돌려주는 것은 날과 벼린 쪽"""
    t = np.clip((v.Y - y0) / (y1 - y0), 0, 1); X = v.X + bend * t ** 2; tip = np.clip((y1 - v.Y - .55 * (X + w)) / 4.2, 0, 1); half = np.where(tip < 1, w, w); m = (v.Y > y0) & (v.Y < y1) & (X > -half) & (X < half) & (y1 - v.Y > .9 * (X + w) * .9 - .4) & (abs(v.Z) < thick * np.clip(1.25 - np.maximum(X, 0) / w * .8, .4, 1)); dye(v, m, (cols, {**dict(bias=.03, deep=1.1, blot=.06), **k})); e = m & ((X > half - 1.15) | (y1 - v.Y < .9 * (X + w) * .9 + .9)); v.tint(e, edge, grain=.3); return m, e
def ringed(v, y, cols, r=2.9):
    """고리 자루끝(환두)"""
    dye(v, torus(v, (0, y, 0), r - .8, 1.05), (cols, dict(bias=.05)))
@icon('w-blade1', (.5, 0, LEAN))
def blade1():
    """나무 검: 휜 외날, 새끼줄을 감은 자루, 고리 자루끝"""
    v = grid(9, 16, 4, 31); m, e = saber(v, -3.6, 14.6, 3.2, 2.2, WOOD[1:], PALE[3:]); v.tint(m & (abs(v.X + 1.6 + 3.2 * np.clip((v.Y + 3.6) / 18.2, 0, 1) ** 2) < .55) & (v.Y < 9), WOOD[:2]); dye(v, v.ell((0, -4.6, 0), (4.1, 1.5, 3.0), 3), (WOOD[:4], dict(bias=.02))); wrap(v, v.rod(-10.2, -5.6, 1.7, 1.7), ROPE, 1.5); ringed(v, -12.4, WOOD[1:]); return v
@icon('w-blade2', (.5, 0, LEAN))
def blade2():
    """무쇠 검: 금빛 코등이, 붉은 자루, 쇠고리"""
    v = grid(9, 16, 4, 32); m, e = saber(v, -3.6, 15.0, 3.4, 2.25, IRON[1:5], IRON[4:], gloss=.3); dye(v, v.ell((0, -4.5, 0), (4.3, 1.4, 3.1), 3), (GOLD[:4], dict(bias=.03))); dye(v, v.rod(-3.8, -2.0, 2.6, 1.9), (GOLD[1:], {})); wrap(v, v.rod(-10.2, -5.6, 1.7, 1.7), GRIP, 1.5); ringed(v, -12.4, IRON[1:5]); return v
@icon('w-blade3', (.45, 0, LEAN), halo=.8)
def blade3():
    """저승 검: 검푸른 날에 타오르는 날끝, 뼈 코등이, 해골 자루끝"""
    v = grid(12, 17, 5, 34); m, e = saber(v, -3.4, 15.6, 3.6, 2.8, [0x1e2a44, 0x2a3c60, 0x3c5582, 0x5675a6], CYAN[1:], 1.7); v.g[e] = .6; v.nudge(m & ~e & (np.floor(v.Y + 40) % 5 == 0), -1); dye(v, v.ell((0, -4.6, 0), (4.9, 1.6, 3.2), 3), (BONE, dict(bias=.02)))
    for k in (-1, 1): bulb(v, (k * 5.0, -4.0, 0), 1.6, BONE, blot=.03)
    wrap(v, v.rod(-9.8, -5.8, 1.7, 1.7), VIOLET, 1.5); skull(v, 0, -11.8, 0, 1.0); wisp(v, [(3.4, 2, 1), (6.4, 3.4, 1.6), (6, 6.2, 1), (7.8, 9.4, 0)], 1.5); wisp(v, [(-5.0, 4, 1), (-8, 6, 1.4), (-7.4, 9, 1), (-9.6, 12, 0)], 1.4); return v
@icon('w-bow2', (-.3, 0, .785))
def bow2():
    """무쇠 활: 쇠를 덧댄 몸, 뿔 고자"""
    v = grid(10, 16, 4, 39); m, P = arc(v, 2.3, 1.3); dye(v, m, (IRON[1:5], dict(bias=-.02, blot=.04, gloss=.3))); y = abs(v.Y); v.tint(m & (abs(y - 9.4) < .7), GOLD[2:4]); v.tint(m & (abs(y - 4.4) < .7), GOLD[2:4]); v.put(v.box(-2.0, -.9, -12.6, 12.6, 0, 1), [0xe8dcc0, 0xfff6e0]); wrap(v, v.ell((5.5, 0, 0), (2.7, 3.2, 2.6)) & (y < 3), GRIP, 1.4, 0)
    for p, q in ((P[0], P[1]), (P[-1], P[-2])): a = np.array(p); b = a + (a - np.array(q)) * 1.9; dye(v, v.cap(a, b, 1.7, .8), (BONE, dict(bias=.06)))
    return v
@icon('w-staff2', (.45, 0, LEAN))
def staff2():
    """무쇠 지팡이(석장): 큰 쇠고리에 걸린 금빛 고리들, 가운데 푸른 보석"""
    v = grid(9, 19, 5, 36); dye(v, v.rod(-16.4, 4.6, 1.35, 1.35), (IRON[1:5], dict(bias=-.06, blot=.04))); dye(v, v.rod(-17, -15, 1.9, 1.5), (GOLD[:4], {})); wrap(v, v.rod(-5.6, 1.4, 1.75, 1.75), NAVY[1:], 1.5)
    for y in (-6.2, 2.0, 4.8): dye(v, v.rod(y - .8, y + .8, 2.2, 2.2), (GOLD[1:], {}))
    dye(v, torus(v, (0, 10.6, 0), 4.9, 1.35, 1.2), (IRON[1:5], dict(bias=.02, blot=.04))); dye(v, v.line([(0, 15, 0), (0, 18.4, 0)], 1.7, .7), (GOLD[1:], {})); gem(v, (0, 10.6, 0), (2.9, 3.3, 2.4), SKY, .2)
    for k in (-1, 1): dye(v, torus(v, (k * 6.6, 8.2, .6), 1.9, .85), (GOLD[1:], dict(bias=.08))); dye(v, torus(v, (k * 5.0, 5.2, 1.0), 1.7, .8), (GOLD[1:], dict(bias=.08)))
    return v
# ---- 장신구
def necklace(v, cols, cy=3.4, R=7.2, r=1.25, many=20): c = (0, cy, 0); twist(v, torus(v, c, R, r), c, cols, many)
def beads(v, cy, R, at, r, cols, **k):
    for a in at: bulb(v, (np.sin(a) * R, cy - np.cos(a) * R, .4), r, cols, blot=.04, **k)
@icon('c-neck_sword', (.25, .1, 0))
def neck_sword():
    """붉은 끈에 금빛 칼"""
    v = grid(10, 13, 4, 51); necklace(v, RED, 4.4); beads(v, 4.4, 7.2, (-.62, .62), 1.75, GOLD[1:]); dye(v, v.rod(-4.6, -2, 1.1, 1.1), (GOLD[1:], {})); m = (v.Y < -5.4) & (v.Y > -12.8) & (abs(v.X) < np.minimum(1.9, (v.Y + 12.9) * .9)) & (abs(v.Z) < 1.5 - abs(v.X) * .35); dye(v, m, (IRON[2:], dict(bias=.05))); v.nudge(m & (v.X > 0), -1); dye(v, v.ell((0, -5.4, 0), (4.1, 1.3, 1.6), 3), (GOLD, {})); gem(v, (0, -5.4, 1.4), (1.7, 1.9, 1.4), RUBY); return v
@icon('c-neck_bow', (.25, .1, 0))
def neck_bow():
    """갈색 끈, 깃털 둘, 호박색 눈"""
    v = grid(12, 13, 4, 52); necklace(v, LEATH, 4.8); beads(v, 4.8, 7.2, (-.85, .85), 1.7, GOLD[1:])
    for s in (-1, 1): a, b = np.array([s * 6.4, -2.4, 0]), np.array([s * 8.6, -10.4, 0]); f = v.cap(a, (a + b) / 2, .9, 1.9, .5) | v.cap((a + b) / 2, b, 1.9, .5, .5); dye(v, f, (CLOTH[1:], dict(bias=.05))); v.tint(f & (v.Y < -7.6), LEATH[:3]); v.tint(f & (abs(v.X - s * (6.4 + (-2.4 - v.Y) * .27)) < .5), CLOTH[:2])
    dye(v, v.ell((0, -6.6, 0), (5.2, 3.7, 1.8), 1.7), (GOLD[:4], {})); e = v.ell((0, -6.6, 1.0), (3.9, 2.5, 1.7), 1.7); v.clay(e, [0xd8641a, 0xf59a24, 0xffc846, 0xfff0a0], .05, 1.1, .05, gloss=.5); v.g[e] = .2; v.put(v.on & (abs(v.X) < .8) & (abs(v.Y + 6.6) < 2.1) & (v.Z > 1), 0x2a1410); dye(v, v.rod(-3.2, -1.6, 1.3, 1.3), (GOLD[1:], {})); return v
@icon('c-neck_mage', (.25, .1, 0), halo=.35)
def neck_mage():
    """보라 끈, 푸른 구슬, 금빛 별"""
    v = grid(10, 14, 4, 53); necklace(v, VIOLET[1:], 5, r=1.15); beads(v, 5, 7.2, (-1.05, -.62, .62, 1.05), 1.55, SKY[1:]); beads(v, 5, 7.2, (-.3, .3), 1.35, GOLD[1:]); q = star(v, (0, -6.4, 0), 6.6, .46, 2.4); v.clay(q, GOLD[1:] + [0xfff0b0], .02, 1.1, .05); v.g[q] = .25; return v
def buckler(v, x, y, z, R):
    """둥근 방패 장식: 나무판, 쇠테, 초록 보석"""
    d = np.hypot(v.X - x, v.Y - y); Z = v.Z - z; m = (d < R) & (abs(Z) < 1.4); dye(v, m, (WOOD[:4], {})); v.tint(m & (np.floor(v.X - x + 40) % 3 == 0), WOOD[:2]); dye(v, (d < R) & (d > R - 1.5) & (abs(Z) < 2.1), (IRON[1:5], dict(bias=.02)))
    for a in range(4): bulb(v, (x + np.cos(a * 1.571 + .785) * (R - .8), y + np.sin(a * 1.571 + .785) * (R - .8), z + 1.9), .95, IRON[3:], blot=0)
    dye(v, v.ell((x, y, z + 1.4), (2.6, 2.6, 1.5)), (GOLD[:4], {})); gem(v, (x, y, z + 2.6), (2.1, 2.1, 1.5), EMER)
@icon('c-neck_tank', (.25, .1, 0))
def neck_tank(): v = grid(10, 14, 5, 54); necklace(v, ROPE, 5.2, many=18, r=1.4); beads(v, 5.2, 7.2, (-.66, .66), 1.8, IRON[1:5]); dye(v, v.rod(-3, -.6, 1.3, 1.3), (IRON[1:5], {})); buckler(v, 0, -7, 0, 5.6); return v
def horn(v, a, b, c, r, cols=LAVA, hot=True, seed=0):
    """용암 뿔: 굽은 뿔에 불빛 금"""
    P = np.array([a, b, c], float); t = np.linspace(0, 1, 9); Q = [(1 - q) ** 2 * P[0] + 2 * q * (1 - q) * P[1] + q * q * P[2] for q in t]; m = np.zeros(v.n, bool)
    for i in range(8): m |= v.cap(Q[i], Q[i + 1], r * (1 - i / 8.6), r * (1 - (i + 1) / 8.6))
    dye(v, m, (cols, dict(bias=.08, blot=.3)))
    if hot: crack(v, m, seed)
    return m
def crack(v, m, seed=0, wide=.12):
    """갈라진 틈으로 비치는 용암"""
    f = np.sin(v.X * .9 + seed) + np.sin(v.Y * 1.05 + seed * 2 + 1.3 * np.sin(v.X * .7)) + np.sin(v.Z * .9 + v.Y * .5); q = m & v.on & (np.abs(f) < wide * 2.2); v.put(q, FIRE[:3], .5, glow=.55)
@icon('c-neck_horn', (.25, .1, 0), halo=.35)
def neck_horn():
    """어두운 끈에 용암 뿔 셋"""
    v = grid(11, 13, 5, 55); necklace(v, [0x2c1c1c, 0x3c2826, 0x523632, 0x6c4a42], 4.6); dye(v, v.ell((0, 11.8, 0), (2.4, 1.6, 1.8)), (GOLD[1:], {}))
    for s in (-1, 1): dye(v, v.ell((s * 6.2, .4, 0), (2.0, 1.4, 1.9)), (GOLD[:4], {})); horn(v, (s * 6.4, -.6, 0), (s * 7.4, -5, .4), (s * 10.2, -6.4, .4), 2.0, seed=s)
    horn(v, (0, -4, 0), (-.4, -9, .6), (2.4, -13, .6), 3.4, seed=3); dye(v, v.ell((0, -4, .2), (3.9, 2.0, 2.9)), (GOLD[:4], {})); gem(v, (0, -4, 2.8), (2.3, 2.3, 1.6), RUBY); return v
def band(v, R=7.4, wide=2.3, thick=1.5, cy=-3.4): d = np.hypot(v.X, v.Y - cy); return (abs(d - R) < thick * (1 - .25 * (v.Z / wide) ** 2)) & (abs(v.Z) < wide)
@icon('c-ring_sword', (.55, .32, 0))
def ring_sword():
    """은반지에 붉은 보석"""
    v = grid(10, 13, 5, 56); dye(v, band(v), (IRON[:5], dict(bias=.02, deep=1.25, blot=.04, gloss=.25))); dye(v, v.ell((0, 4.6, 0), (4.6, 2.2, 3.3), 3), (GOLD[:4], {}))
    for x in (-3.2, 3.2):
        for z in (-2, 2): bulb(v, (x, 6, z), 1.2, GOLD[2:], blot=0)
    gem(v, (0, 7.6, 0), (4.8, 4.8, 4.2), RUBY); return v
@icon('c-ring_bow', (.55, .32, 0))
def ring_bow():
    """덩굴 반지: 에메랄드와 화살촉"""
    v = grid(10, 14, 5, 57); b = band(v, 7.2, 2.2, 1.6, -4.2); dye(v, b, (GREEN, dict(blot=.3))); a = np.arctan2(v.Y + 4.2, v.X); v.tint(b & (np.floor(a * 3.4 + v.Z * .5) % 3 == 0), GREEN[3:]); dye(v, v.ell((0, 3.6, 0), (4.2, 1.9, 3.0), 3), (IRON[1:5], {}))
    for s in (-1, 1): p, q = np.array([s * 3, 4, 0]), np.array([s * 8.2, 7.2, 0]); dye(v, v.cap(p, (p + q) / 2, 1, 2.0, .8) | v.cap((p + q) / 2, q, 2.0, .5, .8), (GREEN[1:], dict(bias=.12)))
    m = (v.Y > 7) & (v.Y < 13.6) & (abs(v.X) < np.minimum((13.8 - v.Y) * .62, 3.0)) & (abs(v.Z) < 1.5); dye(v, m, (IRON[1:], {})); v.nudge(m & (v.X > 0), -1); gem(v, (0, 6, 1.6), (3.0, 3.2, 2.4), EMER); return v
@icon('c-ring_mage', (.55, .32, 0), halo=.4)
def ring_mage():
    """은반지에 푸른 구슬"""
    v = grid(10, 13, 6, 58); dye(v, band(v, 7.0, 2.0, 1.35, -4.2), (IRON[:5], dict(bias=.02, deep=1.25, blot=.04, gloss=.25)))
    for a in (.5, 1.1, 2.0, 2.6, -.9): v.tint(v.on & (abs(v.X - np.cos(a) * 7.8) < .8) & (abs(v.Y + 4.2 - np.sin(a) * 7.8) < .8) & (v.Z > .6), GOLD[2:])
    dye(v, v.ell((0, 3.4, 0), (4.2, 1.8, 3.6), 3), (IRON[1:5], {}))
    for k in range(6): q = k * 1.047; bulb(v, (np.cos(q) * 3.9, 4.6, np.sin(q) * 3.9), 1.3, IRON[3:], blot=0)
    bulb(v, (0, 7.6, 0), 4.5, SKY[:4], bias=-.02, deep=1.25, blot=.05, gloss=.2)
    for x, y in ((-2, 9), (-2, 8), (-1, 9), (-3, 8)): v.front(x + .5, y + .5, 0xffffff, glow=.5)
    return v
@icon('c-ring_tank', (.55, .32, 0))
def ring_tank():
    """밧줄 무늬 반지에 둥근 방패"""
    v = grid(10, 13, 7, 59); b = band(v, 7.0, 2.3, 1.7, -4.4); twist(v, b, (0, -4.4), ROPE, 16); dye(v, v.ell((0, 2.8, 0), (3.6, 1.6, 2.8), 3), (IRON[1:5], {})); buckler(v, 0, 6.4, 1.4, 5.6); return v
@icon('c-ring_horn', (.55, .32, 0), halo=.35)
def ring_horn():
    """용암 바위 반지: 뿔 둘, 붉은 보석"""
    v = grid(10, 14, 6, 60); b = band(v, 7.0, 2.8, 2.1, -4.4); dye(v, b, (LAVA, dict(blot=.4))); crack(v, b, 1.); dye(v, v.ell((0, 3.4, 0), (5.4, 2.4, 3.8), 3), (LAVA[1:], dict(blot=.3)))
    for s in (-1, 1): horn(v, (s * 4, 4, 0), (s * 9, 6, 0), (s * 6.4, 13, 0), 2.2, hot=False)
    dye(v, v.ell((0, 5.2, .6), (3.6, 1.8, 3.4), 3), (GOLD[:4], {})); gem(v, (0, 7.6, .8), (3.9, 4.2, 3.4), RUBY); return v
@icon('c-ear_horn', (.35, .12, 0), halo=.35)
def ear_horn():
    """금 고리에 매단 용암 뿔"""
    v = grid(9, 14, 5, 61); dye(v, torus(v, (1.4, 9, 0), 3.7, 1.15), (GOLD[1:], {})); dye(v, v.ell((1.4, 4.6, 0), (1.3, 1.6, 1.3)), (GOLD[:4], {})); h = horn(v, (1.4, 1, 0), (2.4, -7, .4), (-6.4, -12.4, .4), 4.0, seed=2); v.put(h & (np.hypot(v.X + 6.4, v.Y + 12.4) < 2.6), FIRE[1:], .5, glow=.6)
    dye(v, v.ell((1.4, 2, 0), (4.7, 2.0, 4.2), 2.6), (GOLD[:4], {})); gem(v, (1.4, 1.8, 4.0), (2.0, 2.0, 1.5), RUBY); return v
# ---- 방어구
DARK = [0x1c1418, 0x2a1e22, 0x3a2a2c]; PATCH = [0x6e5238, 0x8c6a48, 0xa88258]; PURP = [0x24163c, 0x372058, 0x50307e, 0x6e46a8, 0x8f66cc]; LILAC = [0x5a2a86, 0x7e3cae, 0xa45ad0, 0xc98aea]; WEAVE = [0x3f6422, 0x5c8a2e, 0x7fae3c, 0xa8cf56]
def tilt(v, x=0., y=0., a=0., z=0., yaw=0., pitch=0.):
    """(x, y, z) 에 놓고 a 만큼(왼쪽으로) 눕힌 자리에서 빚는 손. 칸은 v 와 함께 쓴다"""
    q = copy.copy(v); c, s = np.cos(a), np.sin(a); X, Y, Z = v.X - x, v.Y - y, v.Z - z; X, Y = c * X + s * Y, c * Y - s * X
    if yaw: c, s = np.cos(yaw), np.sin(yaw); X, Z = c * X - s * Z, s * X + c * Z
    if pitch: c, s = np.cos(pitch), np.sin(pitch); Y, Z = c * Y + s * Z, c * Z - s * Y
    q.X, q.Y, q.Z = X, Y, Z; return q
def seg(v, pts, r0, r1=None):
    """앞에서 본 꺾은 줄"""
    r1 = r0 if r1 is None else r1; m = np.zeros(v.n, bool); n = len(pts) - 1
    for i in range(n):
        a, b = (np.array(p, float) for p in pts[i:i + 2]); d = b - a; t = np.clip(((v.X - a[0]) * d[0] + (v.Y - a[1]) * d[1]) / max(1e-9, d @ d), 0, 1); m |= np.hypot(v.X - a[0] - t * d[0], v.Y - a[1] - t * d[1]) < r0 + (r1 - r0) * (i + t) / n
    return m
def lay(v, m, how, up=1, **k):
    """앞면 위에 up 겹 덧댄다. m 은 앞에서 본 모양"""
    on = v.on; f = on & (np.cumsum(on[:, :, ::-1], 2)[:, :, ::-1] == 1); q = np.zeros_like(on)
    for i in range(up + 1): q[:, :, i:] |= f[:, :, :f.shape[2] - i]
    q &= m; how = how if isinstance(how, tuple) else (how, {}); dye(v, q, (how[0], {**how[1], **k})); return q
def back(v, m, cols=DARK):
    """속이 들여다보이는 구멍: 파낸 뒤 남은 안쪽 면을 어둡게"""
    near = nd.binary_dilation(m & v.on, iterations=2); v.cut(m); v.tint(near & ~m, cols, grain=.3)
def patch(v, x, y, w=3.6, h=3.4, cols=PATCH):
    """기운 자리와 실밥"""
    q = (abs(v.X - x) < w / 2) & (abs(v.Y - y) < h / 2); front(v, q, cols[1:], grain=.4); e = (abs(v.X - x) < w / 2 + 1) & (abs(v.Y - y) < h / 2 + 1) & ~q; front(v, e & ((np.floor(v.X) + np.floor(v.Y)) % 2 == 0) & (np.minimum(abs(abs(v.X - x) - w / 2 - .5), abs(abs(v.Y - y) - h / 2 - .5)) < .5), cols[0])
def teeth(v, y, deep, wide, seed=0.): t = np.abs(((v.X + seed + 400) / wide) % 1 - .5) * 2; return v.Y < y + deep * t + .8 * np.sin(v.X * 1.7 + seed)
def sleeves(v, a, b, r0, r1, cols, flat=.85, cuff=None, seed=0):
    """소매 한 쌍: 어깨 a 에서 손목 b 까지. 끝은 속이 빈다"""
    for s in (-1, 1):
        A, B = np.array([s * a[0], a[1], a[2]], float), np.array([s * b[0], b[1], b[2]], float); d = (B - A) / np.linalg.norm(B - A); L = np.linalg.norm(B - A); t = (v.X - A[0]) * d[0] + (v.Y - A[1]) * d[1] + (v.Z - A[2]) * d[2]; m = v.cap(A, B + d * 3, r0, r1 + .3, flat) & (t < L) & ~(v.on & (abs(v.X) < abs(a[0]) - .6)); dye(v, m, cols)
        if cuff: dye(v, m & (t > L - cuff[1]), cuff[0])
        v.tint(m & (t > L - 1.1) & v.cap(A, B + d * 3, r0 - 1.5, r1 - 1.2, flat * .95), DARK[1:])
def seam(v, x, y0, y1, cols):
    """소매와 몸이 만나는 그늘"""
    for s in (-1, 1): front(v, seg(v, [(s * x, y0), (s * (x + .5), y1)], .55), cols[0])
def neck(v, y, rx, rz): back(v, v.ell((0, y, .4), (rx, 2.6, rz)))
def burn(v, y, h=3., wide=1., seed=0., m=None):
    """밑단에서 타오르는 도깨비불: y 아래를 들쭉날쭉하게 푸른 불빛으로"""
    a = np.arctan2(v.Z, v.X) * 5 + seed; e = np.sin(v.X * 1.15 * wide + seed) * .6 + np.sin(v.X * 2.3 * wide + a * .3 + 1) * .4; q = v.on & (v.Y < y + h * (e * .5 + .3)); q = q & m if m is not None else q; v.tint(q, CYAN[:2], grain=.4, glow=.4); v.tint(q & (v.Y < y + h * (e * .5 - .15)), CYAN[1:], grain=.4, glow=.65)

@icon('a-shield1', (.38, .12, 0))
def shield1():
    """널빤지를 댄 둥근 나무 방패"""
    v = grid(12, 12, 5, 71); d = np.hypot(v.X, v.Y); Z = v.Z + d * d * .012; m = (d < 10.4) & (abs(Z) < 1.5); dye(v, m, (WOOD, dict(bias=.02, blot=.2))); g = np.floor((v.X + 40) / 4); v.nudge(m & (g % 2 == 0), -1); v.tint(m & (abs((v.X + 40) % 4 - .5) < .5), WOOD[:1]); rim = (d > 8.6) & (d < 11.6) & (abs(Z) < 2.3); dye(v, rim, (WOOD[:4], dict(bias=-.06, blot=.15)))
    for a in range(8): q = a * .785 + .39; v.tint(rim & (abs((v.X - np.cos(q) * 10) * np.sin(q) - (v.Y - np.sin(q) * 10) * np.cos(q)) < .6) & (np.cos(q) * v.X + np.sin(q) * v.Y > 0), WOOD[:1])
    for a in range(4): q = a * 1.571 + .785; bulb(v, (np.cos(q) * 7.2, np.sin(q) * 7.2, 1.6), 1.5, IRON[1:], blot=0, bias=.04)
    return v
@icon('a-shield2', (.38, .12, 0))
def shield2():
    """대나무를 엮은 방패: 푸른 대오리를 엮고 누런 테를 끈으로 묶었다"""
    v = grid(12, 12, 5, 72); d = np.hypot(v.X, v.Y); Z = v.Z + d * d * .012; m = (d < 10) & (abs(Z) < 1.2); v.put(m, WEAVE[:1]); i, j = np.floor((v.X + 42) / 4).astype(int), np.floor((v.Y + 42) / 4).astype(int); gx, gy = (v.X + 42) % 4 > 1, (v.Y + 42) % 4 > 1; over = (i + j) % 2 == 0
    A = (d < 10) & gx & (abs(Z - 1) < 1.1) & (over | ~gy); B = (d < 10) & gy & (abs(Z - 1) < 1.1) & (~over | ~gx); dye(v, A, (WEAVE[1:], dict(blot=.08, bias=.1))); dye(v, B, ([0x527a28, 0x6c9a30, 0x8ab83e], dict(blot=.08))); v.tint((A & (i == 10)) | (B & (j == 10)), CANE[2:], grain=.3)
    rim = (d > 9.4) & (d < 11.7) & (abs(Z) < 2.1); dye(v, rim, (CANE[1:], {}))
    for a in range(8): q = a * .785 + .39; u = (abs(v.X * np.sin(q) - v.Y * np.cos(q)) < 1.1) & (np.cos(q) * v.X + np.sin(q) * v.Y > 0) & (d > 8.9) & (d < 12.2) & (abs(Z) < 2.7); dye(v, u, ([0x6e4a20, 0x8a6028, 0xa87a34], {}))
    return v
@icon('a-shield3', (.38, .12, 0), halo=.45)
def shield3():
    """뼈를 두른 방패, 가운데 해골"""
    v = grid(13, 13, 6, 73); d = np.hypot(v.X, v.Y); m = (d < 9.4) & (abs(v.Z) < 1.3); W = [0x2c1c22, 0x3e2830, 0x523640, 0x684754]; dye(v, m, (W, dict(blot=.3))); v.tint(m & (np.floor(v.X + 40) % 4 == 0), W[:1]); rim = (d > 9) & (d < 11.6) & (abs(v.Z) < 2.0); dye(v, rim, (BONE[:4], {}))
    for a in range(4):
        q = a * 1.571 + .785; u = (abs(v.X * np.sin(q) - v.Y * np.cos(q)) < 1.9) & (np.cos(q) * v.X + np.sin(q) * v.Y > 0) & (d > 8.4) & (d < 11.9) & (abs(v.Z) < 2.5); dye(v, u, (PURP[1:], dict(bias=.05))); q = a * 1.571; c, s = np.cos(q), np.sin(q)
        for k in (-1, 1): bulb(v, (c * 11.2 - s * k * 1.35, s * 11.2 + c * k * 1.35, 0), 1.7, BONE[1:], blot=.04)
    skull(v, 0, 1.2, 2.2, 1.45, CYAN); return v

def coat(v, pts, cols, p=2.6): m = v.lathe(pts, p=p); dye(v, m, cols); return m
@icon('a-armor1', (.28, .14, 0))
def armor1():
    """기운 무명 저고리"""
    v = grid(14, 12, 7, 74); C = (CLOTH[:4], dict(bias=.08)); W = (CLOTH[3:] + [0xffffff], dict(bias=.12)); m = coat(v, [(-10, 7.6, 3.7), (-5, 6.8, 3.6), (0, 6.2, 3.5), (5, 6.4, 3.3), (7.4, 5.2, 2.8), (9, 3.4, 2.4)], C); v.nudge(m & (v.Y < 0) & (np.sin(v.X * 1.25 + .6) > .72), -1); v.cut(teeth(v, -10.2, 1.8, 4.4) & (abs(v.X) < 9)); sleeves(v, (5.2, 4.9, 0), (11.4, -2.6, .6), 3.1, 3.9, C); seam(v, 6.2, 3.6, -3, CLOTH); neck(v, 9.4, 2.9, 2.0)
    lay(v, seg(v, [(-1.6, 8.6), (.8, 2.6)], 1.9), DARK[2:] + [0x54403c], 0); lay(v, seg(v, [(3.2, 9), (1.2, 3.4), (-1.0, -.2)], 1.1), W); lay(v, seg(v, [(-3.2, 9), (-.8, 3.2), (3.0, -1.6)], 1.2), W); front(v, seg(v, [(3.2, -2.8), (3.4, -10)], .5), CLOTH[:1])
    bow(v, 3.0, -1.8, 4.8, W[0], .85, 5.2); patch(v, -3.4, -5.4); patch(v, 9.4, 1.4, 2.6, 2.6); return v
def robe(v, cols, flare=9.4, seed=0., fold=None):
    m = coat(v, [(-14, flare, 4.8), (-11, flare - 1.0, 4.6), (-2, 5.2, 3.4), (1.6, 4.7, 3.2), (6, 5.4, 3.3), (9, 4.6, 2.9), (11.4, 3.0, 2.4)], cols); v.nudge(m & (v.Y < -1) & (np.sin(v.X * 1.15 + seed) > .62 - .02 * v.Y), -1); return m
@icon('a-robe1', (.28, .12, 0))
def robe1():
    """기운 무명 로브, 새끼줄 허리띠"""
    v = grid(14, 16, 7, 75); robe(v, (LINEN, dict(bias=.05)), 8.6); v.cut(teeth(v, -14.6, 1.5, 5.2)); sleeves(v, (4.4, 7.2, 0), (11, -2.6, .6), 2.8, 4.3, (LINEN, dict(bias=.05))); neck(v, 11.6, 2.7, 1.9); lay(v, seg(v, [(-1.4, 10.6), (.6, 5)], 1.4), [0x5c4230, 0x74573e], 0); lay(v, seg(v, [(2.8, 11), (.8, 5.4), (-1.6, 2.0)], 1.05), (LINEN[3:] + [0xfffaf0], dict(bias=.1))); lay(v, seg(v, [(-2.8, 11), (-.4, 5), (2.2, 2.0)], 1.1), (LINEN[3:] + [0xfffaf0], dict(bias=.1)))
    dye(v, v.rod(.2, 2.2, 5.5, 5.5, rz=.74), (ROPE[:4], {})); bow(v, 0, .8, 4.9, ROPE[1:], .95, 6.2, ROPE[:3]); patch(v, 4.0, -9.0, 3.4, 3.4); return v
@icon('a-robe2', (.28, .12, 0))
def robe2():
    """비단 로브: 금빛 끈, 댓잎 무늬 단"""
    v = grid(14, 16, 7, 76); robe(v, (SILK, dict(bias=.07)), 9.4); sleeves(v, (4.4, 7.2, 0), (11, -2.6, .6), 2.8, 4.5, (SILK, dict(bias=.07)), cuff=((GREEN[:4], {}), 2.4)); v.cut(teeth(v, -14.9, .9, 6)); neck(v, 11.6, 2.7, 1.9); hem = v.on & (v.Y < -10.4) & (abs(v.X) < 10); v.tint(hem, GREEN[:3], grain=.3); v.tint(hem & (v.Y > -11.5), GOLD[2:4]); v.tint(hem & (v.Y < -12) & ((np.floor(v.X + 40) * 2 + np.floor(v.Y + 40)) % 5 == 0), GREEN[4:])
    lay(v, seg(v, [(-1.4, 10.6), (.6, 5)], 1.4), [0x3e4a24, 0x52602e], 0); lay(v, seg(v, [(2.8, 11), (.8, 5.4), (-1.6, 2.0)], 1.05), (SILK[3:] + [0xf8fbe0], dict(bias=.1))); lay(v, seg(v, [(-2.8, 11), (-.4, 5), (2.2, 2.0)], 1.1), (SILK[3:] + [0xf8fbe0], dict(bias=.1))); dye(v, v.rod(.2, 2.2, 5.5, 5.5, rz=.74), (GOLD[:4], {})); bow(v, 0, .8, 4.9, GOLD[1:], 1.0, 6.4, GOLD[3:]); return v
@icon('a-robe3', (.28, .12, 0), halo=.5)
def robe3():
    """저승 로브: 해골 허리띠, 뼈 깃, 도깨비불"""
    v = grid(15, 17, 7, 77); robe(v, (PURP, dict(bias=.02)), 9.6); sleeves(v, (4.4, 7.2, 0), (11, -2.6, .6), 2.8, 4.7, (PURP, dict(bias=.02)), cuff=((BONE[1:], {}), 1.3)); v.cut(teeth(v, -15.4, 3.0, 5)); burn(v, -11, 4.6, m=abs(v.X) < 10); neck(v, 11.6, 2.7, 1.9)
    lay(v, seg(v, [(2.8, 11), (.8, 5.4), (-1.6, 2.0)], 1.0), (LILAC[1:], dict(bias=.05))); lay(v, seg(v, [(-2.8, 11), (-.4, 5), (2.2, 2.0)], 1.1), (LILAC[1:], dict(bias=.05))); dye(v, v.rod(-.2, 2.4, 5.6, 5.6, rz=.74), (LILAC[:3], {})); bow(v, 0, .4, 4.9, LILAC, 1.25, 7.4, LILAC[2:]); skull(v, 0, 1.9, 5.8, 1.1, None, BONE[1:]); eyes(v, 0, 1.6, 1.1)
    for s in (-1, 1): dye(v, v.ell((s * 6.2, 8.4, .4), (3.4, 1.9, 3.4), 2.4), (BONE, dict(bias=.06))); dye(v, v.ell((s * 8.2, 6.9, .4), (2.4, 1.5, 2.8), 2.4), (BONE[:4], {}))
    return v
@icon('a-armor2', (.28, .14, 0))
def armor2():
    """대나무 갑옷: 세운 대쪽, 누런 가로띠, 겹친 어깨받이와 치마"""
    v = grid(13, 13, 7, 78); m = coat(v, [(-4, 6.0, 3.9), (1, 5.8, 3.7), (6, 6.4, 3.6), (8.6, 4.8, 2.9), (9.6, 3.6, 2.5)], (BAMB[1:], dict(bias=.02, blot=.08))); v.tint(m & (np.floor(v.X + 40) % 3 == 0), BAMB[:1]); neck(v, 9.8, 2.9, 2.0); lay(v, seg(v, [(-3.6, 9.4), (-3.0, 6.4), (3.0, 6.4), (3.6, 9.4)], .9), CANE[2:]); lay(v, (abs(v.Y - 1.6) < .9) & (abs(v.X) < 7), CANE[1:])
    for x0, x1, k in ((-8.8, -3.3, -1), (-2.5, 2.5, 0), (3.3, 8.8, 1)):          # 치마 세 폭
        y = v.Y + 7.4; q = (v.X > x0 - k * 0) & (v.X < x1) & (abs(y) < 3.9) & (abs(v.Z - .4 - (2.9 - .9 * abs(k) * abs(v.X) / 7) - (-y) * .10) < 1.2); dye(v, q, (BAMB[1:], dict(blot=.08))); v.tint(q & (np.floor(v.X + 40) % 3 == 0), BAMB[:1]); dye(v, q & ((abs(y + 3.0) < 1.1) | (abs(y - .4) < .7)), (CANE[1:], {}))
    dye(v, v.rod(-4.4, -2.2, 6.7, 6.7, rz=.68), (CANE[1:], dict(bias=.06))); bow(v, 0, -3.2, 5.4, CANE[2:], .95, 5.4)
    for s in (-1, 1):
        for k in range(3): w = tilt(v, s * (8.1 + k * .75), 6.9 - k * 2.9, -s * .34, .2); q = (abs(w.X) < 3.5) & (abs(w.Y) < 1.9) & (abs(w.Z) < 3.6 - .06 * w.X ** 2) & (w.Z > -3.4); dye(w, q, (BAMB[1:], dict(blot=.08))); w.tint(q & (np.floor(w.X + 40) % 3 == 0), BAMB[:1]); dye(w, q & (w.Y < -.5), (CANE[1:], dict(bias=.05)))
    return v
@icon('a-armor3', (.28, .14, 0), halo=.5)
def armor3():
    """해골 갑옷: 남색 천 위의 갈비뼈, 푸른 보석, 뼈 어깨받이"""
    v = grid(13, 14, 7, 79); N = (NAVY[:4], dict(bias=-.02)); B = (BONE[1:], dict(bias=.1, blot=.04)); coat(v, [(-12, 7.6, 3.4), (-6, 5.2, 3.2), (-2, 5.0, 3.2), (4, 6.2, 3.6), (7.4, 6.2, 3.2), (9.6, 3.8, 2.5)], N); v.cut(teeth(v, -12.4, 4.2, 4.6)); neck(v, 9.9, 2.7, 1.9); lay(v, (abs(v.X) < 1.0) & (v.Y < 7.6) & (v.Y > -4), B, 1)
    for i, y in enumerate((6.4, 3.4, .4, -2.6)):
        for s in (-1, 1): lay(v, seg(v, [(s * 1, y), (s * 3.6, y + .5), (s * (6.9 - i * .35), y - 1.5)], 1.0, .8), B, 2)
    lay(v, abs(v.Y + 5.4) < 1.2, (NAVY[2:], {}), 1); dye(v, v.line([(-1.4, -5.6, 4.6), (-2.6, -8.6, 5), (-3.0, -11.6, 4.6)], 1.1, 1.3), (NAVY[2:], {})); dye(v, v.ell((-1.2, -5.4, 4.6), (1.9, 1.6, 1.4)), (NAVY[2:], dict(bias=.1))); gem(v, (0, 5.2, 5.6), (2.9, 3.3, 2.0), SKY, .2)
    for s in (-1, 1): dye(v, v.ell((s * 8.6, 7.0, 0), (4.0, 2.7, 3.8), 2.3), (BONE, dict(bias=.06))); dye(v, v.ell((s * 9.6, 4.2, 0), (2.9, 2.0, 3.2), 2.3), (BONE[:4], {})); bulb(v, (s * 10.4, 8.8, 0), 1.5, BONE[1:])
    burn(v, -9.4, 4.4); return v

def cape(v, cols, hem, inner, seed=0., wide=12.2, rip=3.2, open_=.46, tooth=4.6):
    """앞이 트인 망토. 안쪽이 들여다보인다"""
    P = [(-12.5, wide, 6.2), (-4, wide * .80, 5.6), (2, wide * .62, 4.8), (6, 4.9, 3.9), (8, 3.9, 3.2)]; out = v.lathe(P, p=2.3); dye(v, out, cols); hole = v.lathe([(y, rx - 1.7, rz - 1.7) for y, rx, rz in P], p=2.3) & (v.Y < 5); gap = (v.Z > 0) & (abs(v.X) < (4.6 - v.Y) * open_) & (v.Y < 4.6) & out
    w = nd.binary_dilation(hole, iterations=2) & out & (v.Z < 0); v.put(w, inner, .3, up=.3); v.nudge(out & (v.Z > 0) & (v.Y < 2) & (np.sin(np.arctan2(v.X, v.Z + 3) * 7 + seed) > .5), -1); v.cut(hole | gap); v.cut(teeth(v, -12.8, rip, tooth, seed)) if rip else None; e = v.on & (v.Z > 0) & (abs(v.X) < (4.6 - v.Y) * open_ + 1.5) & (v.Y < 4.8) & (v.Y > -14); return out, e
def collar(v, cols, y=7.6): dye(v, v.lathe([(y - 1.8, 5.2, 4.2), (y, 5.7, 4.6), (y + 2.0, 4.9, 3.9), (y + 2.8, 4.2, 3.3)], p=2.2), cols); back(v, v.ell((0, y + 3, 0), (3.3, 2.6, 2.5)))
@icon('a-cloak1', (.26, .14, 0))
def cloak1():
    """해진 남색 망토"""
    v = grid(14, 13, 8, 81); N = (NAVY[1:], dict(bias=.02)); cape(v, N, None, [0x151828, 0x1e2338, 0x283050], .4); collar(v, (NAVY[1:], dict(bias=.1))); dye(v, v.line([(0, 5.6, 5), (-2.2, 1.8, 6.2), (-2.8, -1.8, 6.2)], 1.2, 1.6), (NAVY[2:], {})); dye(v, v.line([(0, 5.6, 5), (1.8, 2.4, 6.2), (2.6, -.4, 6.2)], 1.2, 1.5), (NAVY[2:], {})); dye(v, v.ell((0, 5.8, 5.2), (2.1, 1.9, 1.6)), (NAVY[2:], dict(bias=.2))); patch(v, -8.0, -4.6, 3.6, 3.6, [0x6e5a2e, 0x9a8248, 0xc2aa68]); return v
@icon('a-cloak2', (.26, .14, 0))
def cloak2():
    """댓잎 무늬 초록 망토, 누런 단"""
    v = grid(14, 13, 8, 82); G = (GREEN[:4], dict(bias=.06)); o, e = cape(v, G, None, [0x12300f, 0x1a4416, 0x245a1e], .4, 11.6, 0); v.tint(e, GOLD[2:4]); v.tint(v.on & (v.Z > -2) & (v.Y < -11.2), GOLD[2:4]); collar(v, (GREEN[1:4], dict(bias=.1)))
    for x, y, a in ((-6.4, 0, .5), (-7.8, -5.4, .9), (6.4, -1.4, -.5), (7.6, -6.6, -.9)):
        for t in (-.55, .15, .8): q = a + t * (1 if x < 0 else -1); front(v, seg(v, [(x, y), (x + np.sin(-q) * 3.4, y + np.cos(q) * 3.0)], .85, .5), [0x9ccf4a, 0xc2e868])
    bow(v, 0, 5.6, 5.4, GOLD[1:], 1.0, 5.6, GOLD[3:]); return v
@icon('a-cloak3', (.26, .14, 0), halo=.5)
def cloak3():
    """저승 망토: 해골 고리, 너덜너덜한 보랏빛 끝, 도깨비불"""
    v = grid(15, 14, 8, 83); N = (NAVY[:4], dict(bias=.06)); cape(v, N, None, [0x1c1038, 0x2a1850, 0x3a2268], 1.3, 13.2, 4.4, .44, 5.2); e = np.sin(v.X * .9 + v.Z * .5); v.tint(v.on & (v.Y < -3.6 + 1.5 * e), PURP[1:4], grain=.3); v.tint(v.on & (v.Y < -7.0 + 1.5 * e), LILAC[:3], grain=.3); v.tint(v.on & (v.Y < -10.2 + 1.2 * e), CYAN[1:], grain=.4, glow=.6)
    collar(v, (NAVY[1:4], dict(bias=.08)))
    for s in (-1, 1): dye(v, v.cap((s * 1.5, 6.0, 4.6), (s * 7.4, 7.2, 2.4), 1.3), (BONE, dict(bias=.06))); bulb(v, (s * 7.9, 8.4, 2.2), 1.5, BONE[1:]); bulb(v, (s * 8.1, 6.3, 2.2), 1.5, BONE[1:]); dye(v, v.rod(-4.6, 1.6, 1.9, 1.1, (s * 2.7, 6.0)), (LILAC, {})); dye(v, v.rod(1, 2.4, 1.5, 1.5, (s * 2.7, 6.0)), (GOLD[1:4], {}))
    skull(v, 0, 6.6, 5.2, 1.12, CYAN, BONE[1:]); return v
@icon('a-helm1', (.45, .34, 0))
def helm1():
    """짚 삿갓: 턱 밑에서 묶은 끈"""
    v = grid(13, 13, 13, 84); r = np.hypot(v.X, v.Z); top = np.interp(v.Y, [0, 1.4, 5.2, 8.6, 10.6], [12.4, 11.6, 6.4, 2.6, .8]); m = (r < top) & (v.Y > 0) & (v.Y < 10.6); S_ = [0x8c6420, 0xb5862e, 0xd8a840, 0xeec460, 0xfadf90]; dye(v, m, (S_, dict(bias=.04, blot=.1))); a = np.arctan2(v.Z, v.X); v.nudge(m & (np.floor(a * 9.55 + 40) % 3 == 0), -1)
    for q in (4.2, 8.2): v.nudge(m & (abs(r - q) < .6), -1)
    v.tint(m & (r > 11.2) & (v.Y < 1.3), S_[:2]); hole = (r < top - 2.4) & (v.Y < 5) & (v.Y > -1); v.cut(hole); v.tint(nd.binary_dilation(hole, iterations=2) & (r < top - 1) & (v.Y < 1.2), [0x3a2810, 0x50381a]); dye(v, v.line([(-6.4, 0, 5), (-5.0, -4.6, 7), (0, -7.8, 7.6)], .95), (GOLD[1:4], {})); dye(v, v.line([(6.4, 0, 5), (5.0, -4.6, 7), (0, -7.8, 7.6)], .95), (GOLD[1:4], {}))
    for s in (-1, 1): dye(v, v.cap((0, -8, 7.8), (s * 2.2, -11.4, 8), .9, 1.3), (GOLD[1:4], {}))
    dye(v, v.ell((0, -8, 8), (1.7, 1.5, 1.4)), (GOLD[2:], {})); return v
@icon('a-helm2', (.38, .16, 0))
def helm2():
    """가죽 투구: 징 박은 띠, 귀덮개"""
    v = grid(12, 14, 12, 85); dome = v.ell((0, 0, 0), (8.8, 9.4, 8.8), 2.2) & (v.Y > -1); dye(v, dome, (LEATH, dict(bias=.02, blot=.12))); v.tint(dome & (abs(v.X) < .6) & (v.Z > 0), LEATH[:1]); v.tint(dome & (abs(v.X) < 1.6) & (abs(v.X) > .6) & (v.Z > 0) & (np.floor(v.Y + 40) % 3 == 0), LEATH[:1]); dye(v, v.ell((0, 9.4, 0), (2.5, 1.4, 2.5)), (LEATH[:4], {})); dye(v, v.ell((0, 11, 0), (1.9, 2.0, 1.9)), (LEATH[1:], {}))
    band_ = (np.hypot(v.X, v.Z) < 9.9) & (v.Y > -4) & (v.Y < -.4); dye(v, band_, (LEATH[:3], dict(bias=.06))); inside = v.ell((0, -4, 0), (7.6, 4.4, 7.6), 2.4) & (v.Y < -3.4); v.cut(inside)
    for s in (-1, 1):
        w = tilt(v, s * 8.2, -7.6, -s * .16, .6); q = w.ell((0, 0, 0), (2.2, 5.4, 4.8), 2.8) & (v.Y < -3); dye(w, q, (LEATH[:4], dict(bias=.04))); dye(w, q & (w.Y < -3.4), (LEATH[:2], {}))
    wall = (np.hypot(v.X, v.Z) < 9) & (np.hypot(v.X, v.Z) > 7.4) & (v.Z < -2) & (v.Y < -3.6) & (v.Y > -9); v.put(wall & ~v.on, DARK, .4)
    for a in (-1.25, -.62, 0, .62, 1.25): bulb(v, (np.sin(a) * 9.9, -2.2, np.cos(a) * 9.9), 1.25, IRON[2:], blot=0, bias=.1)
    return v
@icon('a-helm3', (.34, .12, 0), halo=.55)
def helm3():
    """해골 투구: 이마의 뿔, 푸르게 타는 눈, 윗니, 쇠못 박은 볼가리개"""
    v = grid(13, 15, 11, 86); dome = v.ell((0, 1, -1.5), (9.8, 9.0, 8.6), 2.3) & (v.Y > -4); dye(v, dome, (NAVY[:4], dict(bias=.02)))
    for s in (-1, 1):
        w = tilt(v, s * 9.0, -6.4, -s * .2, 1); q = w.ell((0, 0, 0), (2.4, 5.2, 4.6), 2.8); dye(w, q, (NAVY[:4], dict(bias=.04))); dye(w, q & (w.Y < -3.2), (BONE[1:], {})); bulb(v, (s * 9.8, -6.2, 5.4), 1.4, IRON[3:], blot=0)
        for y, r in ((8.2, 1.5), (4.8, 1.6)): dye(v, v.cap((s * (7.0 + (8 - y) * .55), y, 0), (s * (9.8 + (8 - y) * .5), y + 1.8, -.4), r, .6), (BONE[1:], {}))
    f = v.ell((0, 2.4, 3.2), (7.8, 5.6, 5.4), 2.5) | (v.ell((0, -2.8, 3.8), (5.6, 3.4, 4.6), 3) & (v.Y > -6)); dye(v, f, (BONE[1:], dict(bias=.08, blot=.05)))
    for s in (-1, 1):
        q = v.on & (((v.X - s * 3.5) / 2.7) ** 2 + ((v.Y - 1.0) / 2.4) ** 2 < 1) & (v.Z > 3); v.put(q, 0x141022); v.put(q & (((v.X - s * 3.4) / 1.9) ** 2 + ((v.Y - .7) / 1.6) ** 2 < 1), CYAN[1:], .4, glow=.8); lay(v, seg(v, [(s * 1.2, 3.0), (s * 6.2, 5.0)], .9), (BONE[1:], dict(bias=.04)))
    v.tint((abs(v.X) < 1.1) & (v.Y < -1.0) & (v.Y > -3.2) & (v.Z > 5), 0x2a1d2c); front(v, (v.Y < -4.1) & (abs(v.X) < 5) & (np.floor(v.X + 40.5) % 2 == 0) & (v.Z > 5), 0x3a2a30); front(v, (abs(v.Y + 4.0) < .5) & (abs(v.X) < 5) & (v.Z > 5), BONE[:1])
    dye(v, v.line([(0, 7, 4.2), (.2, 10.8, 4.2), (1.4, 14.4, 3.4)], 2.6, .7), (BONE, dict(bias=.06))); v.tint(v.on & (v.Y > 8) & (np.floor(v.Y + 40) % 3 == 0) & (abs(v.X) < 3.4) & (v.Z > 0), BONE[:1]); return v
def hood(v, cols, inner, ruff, tip=(3.6, 11.4, -3.6), trim=None):
    """두건: 얼굴 자리가 깊게 비고, 끝이 접혀 있고, 목에는 주름 깃"""
    dye(v, v.ell((0, 1.4, -.6), (8.2, 9.2, 8.0), 2.15) & (v.Y > -6.4), cols); dye(v, v.line([(0, 8, -1), (1.6, 10.6, -2.2), tip], 4.4, 1.5), cols); m = v.on.copy(); v.nudge(m & (abs(np.sin(v.Z * .9 + v.Y * .35)) > .9) & (v.Z < 4), -1)
    hole = (((v.X) / 5.6) ** 2 + ((v.Y + .4) / 6.6) ** 2 < 1) & (v.Z > -1); rim = (((v.X) / 7.4) ** 2 + ((v.Y + .2) / 8.2) ** 2 < 1) & (v.Z > 3.4) & (v.Z < 7.2) & ~hole & (v.Y > -6.4); dye(v, rim, trim or cols); v.cut(hole); v.tint(nd.binary_dilation(hole, iterations=2) & v.on & (v.Z < 3.6) & ~rim, inner); v.put(hole & (v.Z < 0), inner)
    for k, (y, r, o) in enumerate(((-9.6, 9.6, 0), (-7.4, 8.6, 1.6))): a = np.arctan2(v.Z, v.X); rr = np.hypot(v.X, v.Z * 1.15); q = (abs(v.Y - y - .6 * np.sin(a * 9 + o)) < 1.5) & (rr < r + .8 * np.sin(a * 9 + o + 1.5)) & (rr > 3.6); dye(v, q, ruff)
@icon('a-hood1', (.30, .16, 0))
def hood1(): v = grid(12, 14, 11, 91); L = (LINEN, dict(bias=.04)); hood(v, L, [0x2a1c16, 0x3a281e, 0x4a3426], (LINEN[:4], dict(bias=.06))); bow(v, 0, -6.6, 8.6, LINEN[2:] + [0xfffaf0], 1.0, 5.4); patch(v, 5.6, 6.6, 3, 3); return v
@icon('a-hood2', (.30, .16, 0))
def hood2():
    """비단 두건: 금빛 테와 끈, 댓잎"""
    v = grid(12, 14, 11, 92); hood(v, (SILK, dict(bias=.07)), [0x1c2812, 0x283818, 0x364a20], (SILK[:4], dict(bias=.08)), trim=(GOLD[1:], dict(bias=.05))); bow(v, 0, -6.6, 8.6, GOLD[1:], 1.0, 5.6, GOLD[3:])
    for x, y, a in ((-5.4, 8.2, -.7), (-7.6, 3.0, .4)): front(v, seg(v, [(x, y), (x + np.sin(a) * 2.6, y - np.cos(a) * 2.6)], 1.1, .6), GREEN[2:4])
    v.tint(v.on & (v.Y < -9.6) & (np.hypot(v.X, v.Z) > 8), GREEN[1:3]); return v
@icon('a-hood3', (.30, .16, 0), halo=.5)
def hood3():
    """저승 두건: 어둠 속의 눈, 해골 고리, 도깨비불"""
    v = grid(12, 15, 11, 93); hood(v, (PURP, dict(bias=.02)), [0x0e0a18, 0x161026, 0x1e1634], (LILAC[:3], dict(bias=.02)), tip=(2.6, 12.6, -3.0), trim=(LILAC[:3], dict(bias=.06)))
    for s in (-1, 1): v.put(v.cap((s * 1.5, -.6, .8), (s * 3.2, .2, .8), 1.0), CYAN[1:], .3, glow=.8); bulb(v, (s * 7.2, -5.6, 5.4), 1.5, BONE[1:])
    skull(v, 0, -6.4, 8.4, 1.05, None, BONE[1:]); eyes(v, 0, -6.9, 1.05); burn(v, -10, 2.4, .9, m=v.Y < -8.6); return v

def glove(v, x, y, a, z, side, palm, tips=None, cuff=None):
    """손등이 보이는 장갑 한 짝. side 는 엄지가 있는 쪽. 손가락 사이는 한 칸씩 띄운다"""
    w = tilt(v, x, y, a, z); P = w.ell((0, -2.2, 0), (4.3, 3.7, 2.4), 3); dye(w, P, palm)
    for fx, top in ((3.45, 4.0), (1.15, 5.8), (-1.15, 6.2), (-3.45, 4.6)): fx *= -side; q = (abs(w.X - fx - .06 * np.sign(fx) * (w.Y + 1)) < .95) & (abs(w.Z) < 1.5) & (w.Y > -2) & (w.Y < top); dye(w, q, tips or palm)
    dye(w, w.cap((side * 3.4, -3.6, .2), (side * 5.9, -.2, .6), 1.5, 1.0), palm)
    if cuff: dye(w, w.lathe([(-9.6, 4.9, 3.3), (-7.8, 4.4, 3.0), (-5.6, 3.8, 2.7)], p=2.6), cuff)
    return w, P
TWO = (-6.9, 0, .30, 1, 1), (6.9, 0, -.30, -1, -1)
@icon('a-glove1', (.16, .16, 0))
def glove1():
    """기운 무명 장갑"""
    v = grid(17, 12, 6, 94)
    for i, (x, y, a, z, side) in enumerate(TWO): w, P = glove(v, x, y, a, z, side, (CLOTH[1 - i:], dict(bias=.05)), cuff=(CLOTH[:3], dict(bias=.1))); front(v, (abs(w.Y + 5.9) < .6) & (abs(w.X) < 4.4), CLOTH[:1])
    patch(v, -7.6, -1.8, 3.0, 3.0); return v
@icon('a-glove2', (.16, .16, 0))
def glove2():
    """가죽 장갑: 징 박은 손목 띠"""
    v = grid(17, 12, 6, 95)
    for i, (x, y, a, z, side) in enumerate(TWO):
        w, P = glove(v, x, y, a, z, side, (LEATH[1 - i:], dict(bias=.05)), cuff=(LEATH[:3], dict(bias=.1))); dye(w, (abs(w.Y + 6.4) < 1.1) & (((w.X / 5.0) ** 2 + (w.Z / 3.7) ** 2) < 1), (LEATH[:2], {})); front(v, (abs(w.Y - .1) < .55) & (abs(w.X) < 4.2), LEATH[:1])
        for bx in (-3.0, 0, 3.0): dye(w, w.ell((bx, -6.4, 3.2), (1.0, 1.0, 1.0)), (IRON[3:], dict(blot=0, bias=.1)))
    return v
@icon('a-glove3', (.16, .16, 0), halo=.5)
def glove3():
    """뼈마디 장갑: 남색 천 위의 뼈, 손등의 푸른 보석"""
    v = grid(18, 13, 6, 96); B = (BONE[1:], dict(bias=.1, blot=.03))
    for i, (x, y, a, z, side) in enumerate(TWO):
        w, P = glove(v, x, y, a, z, side, (NAVY[:4 - i], dict(bias=.02)), cuff=(PURP[1:4], dict(bias=.05))); dye(w, w.lathe([(-12, 5.2, 3.5), (-9.4, 4.9, 3.3)], p=2.6) & ~teeth(w, -12, 2.4, 2.8, i), (PURP[1:4], {}))
        for fx, top in ((3.45, 4.0), (1.15, 5.8), (-1.15, 6.2), (-3.45, 4.6)):
            fx *= -side
            for t in (top - 1.0, top - 3.4): dye(w, w.ell((fx + .06 * np.sign(fx) * (t + 1), t, 1.0), (1.25, .95, 1.2), 2.6), B)
        dye(w, (abs(w.Y + .2) < .8) & (abs(w.X) < 4.4) & (w.Z > 0) & (w.Z < 2.9), B); dye(w, w.lathe([(-7.0, 5.0, 3.6), (-5.4, 4.8, 3.4)], p=2.6), B); gem(w, (0, -2.9, 2.6), (2.3, 2.5, 1.7), SKY, .2)
    burn(v, -9.2, 3); return v

def shoe(v, x, z, upper, sole, rim, inner, top=2.4, nose=0., leg=None, fire=None):
    """신 한 짝: 코가 앞(z+)을 본다. 발바닥은 뒤꿈치가 좁은 둥근 꼴, nose 는 코가 들린 만큼, leg 는 발목 위로 올라온 높이, fire 는 밑창을 두른 불"""
    X, Z = v.X - x, v.Z - z; u = np.clip((Z + 4.6) / 8.2, 0, 1); d = np.hypot(X, Z - (u * 8.2 - 4.6)) / (3.5 + .9 * u); up = nose * np.clip((Z - 3.6) / 4.4, 0, 1) ** 1.4; crown = np.interp(Z, [-9, -4, 0, 2.6, 5.4, 8], [top, top, top - .9, top - 1.5, top - 2.9, top - 5]) + up; Y = v.Y
    body = (d < 1) & (Y > -4 + up * .8) & (Y < -4 + (crown + 4) * np.sqrt(1 - np.clip((d - .4) / .62, 0, 1) ** 2.2)); dye(v, body, upper); dye(v, (d < 1.1) & (Y > -5.6 + up) & (Y < -3.6 + up), sole); e = np.hypot(X / 2.9, (Z + 2.2) / 5.6)
    if nose > 2: dye(v, v.line([(x, -1.2, z + 7), (x, .8, z + 9), (x, 3.0, z + 9.2)], 1.8, .7), upper)
    if leg: r = np.hypot(X / 3.9, (Z + 2.9) / 4.7); dye(v, (r < 1) & (Y > -2) & (Y < leg), upper); hole = (r < .74) & (Y > -2); ring = (r < 1.14) & (r >= .74) & (Y > leg - 1.1) & (Y < leg + .9)
    else: hole = (e < .8) & (Y > -2.8); ring = (e >= .8) & (e < 1.13) & (Y > crown - 1.1) & (Y < crown + .9)
    dye(v, ring, rim); v.cut(hole); v.tint(nd.binary_dilation(hole) & v.on & ~ring, inner)
    if fire is not None: a = np.arctan2(Z, X); q = (d > .9) & (d < 1.34) & (Y > -6.6) & (Y < -4.4 + 1.5 * np.sin(a * 7 + fire) + 1.1 * np.sin(a * 3 - fire)) & ~v.on; v.put(q, CYAN[:3], .4, up=.5, glow=.6)
    return X, Z, body
PAIR = ((-5.0, -1.6), (5.0, 1.6)); STEP = (.66, .62, 0)
def knot(v, x, y, z, cols, leg=True):
    """발목에 두른 끈과 발등의 나비매듭"""
    if leg: r = np.hypot((v.X - x) / 3.9, (v.Z - z + 4.9) / 4.7); dye(v, (r < 1.13) & (r > .8) & (abs(v.Y - y) < .9), (cols, {}))
    for k in (-1, 1): dye(v, v.ell((x + k * 2.0, y + .6, z + .4), (1.5, 1.2, 1.1)), (cols, dict(bias=.08))); dye(v, v.cap((x + k * .9, y - .6, z + 1.2), (x + k * 1.5, y - 1.5, z + 3.6), .62), (cols, dict(bias=.05)))
    dye(v, v.ell((x, y + .5, z + 1), (.95, .95, 1)), (cols[-2:], dict(bias=.2)))
def bonehead(v, x, y, z, s=1.):
    """발등에 얹은 작은 해골"""
    dye(v, v.ell((x, y, z), (2.9 * s, 2.5 * s, 2.3 * s), 2.8), (BONE[1:], dict(bias=.1, blot=0))); v.put(v.on & (abs(abs(v.X - x) - 1.5) < .55) & (abs(v.Y - y) < 1.0) & (v.Z > z + 1.0 * s), 0x2a1d2c)
@icon('a-boots1', STEP)
def boots1():
    """기운 잿빛 고무신"""
    v = grid(11, 9, 12, 97)
    for x, z in PAIR: shoe(v, x, z, (GREY, dict(bias=.02, blot=.06)), (GREY[:2], {}), (CLOTH[2:], dict(bias=.1)), [0x3a322e, 0x4e443e], nose=.8)
    q = v.on & (abs(v.Z - 4.6) < 1.8) & (abs(v.Y + 2) < 1.7) & (v.X > 7); v.tint(q, PATCH[1:] + [0xc49a5e]); return v
@icon('a-boots2', STEP)
def boots2():
    """남색 고무신: 흰 테, 코에 물결 무늬"""
    v = grid(11, 9, 12, 98)
    for x, z in PAIR:
        X, Z, b = shoe(v, x, z, (NAVY[:4], dict(bias=.06, blot=.06)), (NAVY[:2], {}), (CLOTH[3:] + [0xffffff], dict(bias=.1)), [0x8a7458, 0xa88e6c], nose=1.4); a = np.arctan2(v.Y + 1.6, X + .4); r = np.hypot(v.Y + 1.6, X + .4); v.tint(b & (Z > 4.2) & (((r > 1.5) & (r < 2.6) & (a > -2.6)) | (r < .8)), CLOTH[3:] + [0xffffff])
    return v
@icon('a-boots3', STEP, halo=.5)
def boots3():
    """저승 짚신: 발목의 남색 끈, 발등의 해골, 밑창의 불"""
    v = grid(13, 11, 14, 99); W = ([0x4e4236, 0x6e5e4c, 0x8e7c66, 0xae9c82], dict(bias=.06))
    for i, (x, z) in enumerate(PAIR): X, Z, b = shoe(v, x, z, W, (ROPE[1:4], dict(bias=-.05)), ([0x8e7c66, 0xae9c82, 0xcabaa0], dict(bias=.08)), [0x1e1814, 0x2e2620], leg=5, fire=i * 2.); v.tint(b & (np.floor(Z + 40) % 3 == 0), W[0][:2]); knot(v, x, 1.8, z + 2.0, NAVY[1:4]); bonehead(v, x, -.9, z + 5.6)
    return v
@icon('a-shoe1', STEP)
def shoe1():
    """헝겊 신: 발목을 끈으로 묶음"""
    v = grid(11, 11, 12, 100); K = [0x8a5220, 0xae6e2c, 0xcf8c40]
    for x, z in PAIR: shoe(v, x, z, (LINEN, dict(bias=.06, blot=.08)), (LINEN[:2], {}), (LINEN[2:], dict(bias=.1)), [0x5a4632, 0x6e5840], leg=5.4); knot(v, x, 1.8, z + 2.0, K)
    q = v.on & (abs(v.Z - 4.6) < 1.8) & (abs(v.Y + 2) < 1.7) & (v.X > 7); v.tint(q, PATCH[1:] + [0xc49a5e]); return v
@icon('a-shoe2', STEP)
def shoe2():
    """비단 신: 들린 코, 금빛 끈"""
    v = grid(11, 11, 13, 101)
    for x, z in PAIR: shoe(v, x, z, (SILK, dict(bias=.05, blot=.06)), (GREEN[:3], {}), (SILK[2:], dict(bias=.08)), [0x3e4a24, 0x56642e], nose=3.0, leg=4.4); knot(v, x, 1.8, z + 2.0, GOLD[1:])
    return v
@icon('a-shoe3', STEP, halo=.5)
def shoe3():
    """저승 비단신: 뼈빛 테, 푸른 끈, 해골, 밑창의 불"""
    v = grid(13, 11, 14, 102)
    for i, (x, z) in enumerate(PAIR): shoe(v, x, z, (PURP, dict(blot=.06)), (PURP[:2], {}), (BONE[1:], dict(bias=.1)), [0x1c1030, 0x2a1a48], nose=1.2, fire=i * 2. + 1); dye(v, v.ell((x, 2.0, z - 8.6), (2.6, 1.7, 1.2)), (LILAC, {})); bonehead(v, x, -.7, z + 5.6); v.put(v.cap((x - 2.4, 1.9, z + 3.0), (x + 2.4, 1.9, z + 3.0), .9), LILAC[1:], .3)
    return v
# ---- 스킬: 검사의 큰 나무칼과 스킬마다의 빛깔(10 노랑, 20 파랑, 30 빨강, 40 보라)
YEL = [0xe89a10, 0xffc21c, 0xffdf4c, 0xfff6b4]; AQUA = [0x1c7ce8, 0x3ca4ff, 0x86d2ff, 0xeafaff]; BLAZE = [0xc81e14, 0xf04a18, 0xff8a1e, 0xffc83a, 0xfff0a0]; BURST = [0x4c1c96, 0x7030c8, 0x9a50ee, 0xcf9cff]
def bokken(v, x, y, a, z=0., long=13.):
    """나무칼: (x, y) 는 코등이 자리, a 는 칼끝이 누운 각"""
    w = tilt(v, x, y, a, z); half = np.minimum(2.9, (long + .6 - w.Y) * .85); b = (w.Y > 0) & (w.Y < long) & (abs(w.X) < half) & (abs(w.Z) < 1.6); dye(w, b, (PALE, dict(bias=.06, blot=.1))); v.tint(b & (abs(w.X) > half - 1), WOOD[3:], grain=.3); v.tint(b & (abs(w.X + .5) < .55) & (w.Y < long - 3), PALE[4:])
    dye(w, (abs(w.Y + .9) < 1.2) & (abs(w.X) < 5.4) & (abs(w.Z) < 2.3), (WOOD[1:], dict(bias=.05)))
    for k in (-1, 1): dye(w, w.ell((k * 5.3, -.5, 0), (1.9, 1.9, 2.1)), (WOOD[1:], dict(bias=.08)))
    g = w.rod(-6.6, -2, 1.6, 1.6); dye(w, g, (CLOTH[1:], dict(bias=.05))); v.tint(g & (np.floor(w.Y + 40) % 2 == 0), CLOTH[1:3]); dye(w, w.ell((0, -8, 0), (2.3, 2.2, 2.2)), (WOOD[1:], dict(bias=.1))); return w
def ribbon(v, w, side=1):
    L = [0x7c9426, 0x9cb434, 0xc0d452]; dye(w, w.rod(-6.6, -5.2, 2.0, 2.0), (L, {}))
    for e in ((3.6, -6.2), (3.2, -9.0)): dye(w, w.cap((side * 1.2, -5.9, 1.4), (side * (e[0] + 1), e[1], 2), .8, 1.3), (L, {}))
def sweep(v, R, a0, a1, r, cols, z=0., tip=.35, tiltx=0., glow=.5, behind=None):
    """휘두른 자취: 가운데가 굵고 끝이 뾰족한 초승달. tiltx 는 고리를 뒤로 눕힌 각"""
    c, k = np.cos(tiltx), np.sin(tiltx); Y = c * v.Y + k * v.Z; Z = c * v.Z - k * v.Y - z; a = np.arctan2(Y, v.X); t = ((a - a0) % 6.2832) / ((a1 - a0) % 6.2832); q = r * np.sqrt(np.clip(np.sin(np.clip(t, 0, 1) * 3.1416), 0, 1)) * (t <= 1); d = np.hypot(np.hypot(v.X, Y) - R + q * .35, Z * 1.5); m = (d < q) & ~v.on
    rr = np.hypot(v.X, Y) - R + q * .35; n = len(cols); f = np.clip((rr / np.maximum(q, .2) + 1) / 2, 0, .999); f = np.where(f < .5, f * .9, f); idx = np.clip((n - 1 - np.floor(f * n)).astype(int), 0, n - 1)
    for i in range(n): v.put(m & (idx == i), cols[i], glow=glow)
    return m
def tongue(v, P, r):
    """불길 한 갈래: 아래가 굵고 끝이 뾰족하게 휜다"""
    t = np.linspace(0, 1, 12)[:, None]; P = np.array(P, float); C = (1 - t) ** 2 * P[0] + 2 * t * (1 - t) * P[1] + t ** 2 * P[2]; m = np.zeros(v.n, bool)
    for i in range(11): a, b = C[i], C[i + 1]; d = b - a; u = np.clip(((v.X - a[0]) * d[0] + (v.Y - a[1]) * d[1]) / (d @ d), 0, 1); m |= np.hypot(v.X - a[0] - u * d[0], v.Y - a[1] - u * d[1]) < np.maximum(r * (1 - ((i + u) / 11) ** 1.5), .45)
    return m
def layers(v, m, z0, z1, cols, step=1.5, glow=.5):
    """앞에서 본 모양 m 을 가장자리부터 안쪽까지 여러 빛깔로"""
    d = nd.distance_transform_edt(np.pad(m[:, :, 0], 1))[1:-1, 1:-1][:, :, None]; q = m & (v.Z > z0) & (v.Z < z1 + np.minimum(d * .35, 1.6)) & ~v.on; i = np.clip(((d - .5) / step).astype(int), 0, len(cols) - 1) * np.ones(v.n, int)
    for k in range(len(cols)): v.put(q & (i == k), cols[k], glow=glow)
    return q
@icon('sk-sword-1', (.24, .16, 0), halo=.7)
def skill1():
    """힘껏 베기: 노란 초승달"""
    v = grid(14, 14, 6, 111); w = bokken(v, 3.0, 3.0, 2.356, 1); ribbon(v, w, -1); sweep(v, 11.6, 1.75, 5.9, 3.5, YEL, glow=.5); return v
@icon('sk-sword-2', (.18, .14, 0), halo=.7)
def skill2():
    """돌려 베기: 칼을 감싸 도는 푸른 바람"""
    v = grid(15, 14, 14, 112); w = bokken(v, -1.6, -1.6, -.785, 0, 11); ribbon(v, w, 1)
    for a0, a1, R, r in ((.5, 3.3, 12.2, 2.9), (3.65, 6.4, 12.2, 2.9)): sweep(v, R, a0, a1, r, AQUA, tiltx=-.72, glow=.5)
    return v
@icon('sk-sword-3', (.2, .1, 0), halo=.8)
def skill3():
    """기합: 불길 속에 곧게 세운 칼"""
    v = grid(14, 16, 5, 113); w = bokken(v, 0, -3.4, 0, 2, 16.6); ribbon(v, w, 1); m = np.zeros(v.n, bool)
    for P, r in ((((-3, -9), (-15, -3), (-8.5, 5)), 5), (((3, -9), (15, -3), (9, 6.4)), 5), (((-4, -6), (-11, 4), (-6.4, 12)), 4.4), (((4, -6), (11, 4), (5.6, 13)), 4.4), (((0, -6), (-3, 6), (-1.4, 15.4)), 5), (((-7, -8), (-12, -8), (-13, -1)), 3), (((7, -8), (13, -8), (13.4, 0)), 3)): m |= tongue(v, P, r)
    layers(v, m, -3, -.4, BLAZE, 1.25); return v
@icon('sk-sword-4', (.2, .14, 0), halo=.8)
def skill4():
    """용기 폭발: 땅에 꽂은 칼, 보랏빛 터짐과 노란 빛줄기"""
    v = grid(15, 15, 6, 114); w = bokken(v, 0, 4.0, 3.14159, 1.4, 13.6); ribbon(v, w, -1); m = np.zeros(v.n, bool)
    for a, L, r in ((.35, 14.5, 3.4), (.85, 15, 3.8), (1.3, 13.5, 3.6), (1.84, 13.5, 3.6), (2.3, 15, 3.8), (2.8, 14.5, 3.4)): m |= tongue(v, ((0, -7), (np.cos(a + .25 * np.sign(a - 1.57)) * L * .6, -7 + np.sin(a) * L * .75), (np.cos(a) * L, -7 + np.sin(a) * L * 1.25)), r)
    ray = np.zeros(v.n, bool)
    for a, L in ((.18, 14), (.62, 11), (2.52, 11), (2.96, 14)): ray |= tongue(v, ((0, -9), (np.cos(a) * L * .5, -9 + np.sin(a) * L * .5), (np.cos(a) * L, -9 + np.sin(a) * L)), 2.0)
    layers(v, ray, -.6, 1.4, YEL[1:], 1.0, .7); layers(v, m, -4, -1.2, BURST, 1.3)
    for x, z, r in ((-6.4, 1.6, 2.6), (-2.6, 3.4, 2.3), (2.8, 3.2, 2.5), (6.6, 1.2, 2.3), (0, 1.6, 3.2), (-9.4, .2, 1.6), (9.4, 0, 1.6)): dye(v, v.ell((x, -11.2, z), (r, r * .85, r), 3), ([0x4a3020, 0x6a452c, 0x8c6040, 0xab7c54], dict(blot=.1)))
    for x, y in ((-8.6, -5), (8.2, -3.6), (-10.8, -1)): dye(v, v.ell((x, y, 2), (1.3, 1.3, 1.2), 4), ([0x6a452c, 0x8c6040], {}))
    return v

# ---- 다섯 도깨비불(f-*)과, 몬스터 이름 옆에 붙는 속성 표시(n-*). 빛깔은 table.js 의 FLAMES
FIVE = dict(fire=[0xb02412, 0xf2541c, 0xff8c2a, 0xffc858, 0xfff6c8], metal=[0x66769e, 0x9fb0d2, 0xd0dcf2, 0xf0f5ff, 0xffffff], wood=[0x14702e, 0x2ea944, 0x5fd95c, 0xaef590, 0xf2ffdc], earth=[0x8a5208, 0xcf8616, 0xf0ae2a, 0xffd768, 0xfff6c8], water=[0x153fa4, 0x2a78ea, 0x4fabff, 0xa2dcff, 0xf2fbff])
LEAF = [0x1d6a2e, 0x2f9640, 0x58c94f, 0x9cec78, 0xd6ffb0]; CLOD = [0x5c3a1c, 0x85562a, 0xb07c3e, 0xd6a558, 0xf2cf86]; DROP = [0x1b57c0, 0x2f86f0, 0x62b8ff, 0xb0e2ff, 0xf0fbff]; STEEL = [0x56607c, 0x8490b0, 0xb6c2dc, 0xe2e9f8, 0xffffff]
def leaf(v, c, a, L, w, thick=1.1, cols=LEAF, z=0.):
    """잎 한 장: 가운데가 넓고 두 끝이 뾰족하다. 가운데에 밝은 잎맥"""
    x, y = v.X - c[0], v.Y - c[1]; u = x * np.cos(a) + y * np.sin(a); q = -x * np.sin(a) + y * np.cos(a); k = np.clip(u / L, -1, 1); b = w * (1 - np.abs(k) ** 1.7) * (1 + .25 * k); m = (np.abs(u) < L) & (np.abs(q) < b) & (np.abs(v.Z - z - .16 * np.abs(q)) < thick); dye(v, m, (cols[:4], dict(bias=.10, blot=.10))); v.tint(m & (np.abs(q) < .55) & (k > -.95), cols[4]); return m
def chunk(v, c, r, cols=CLOD, seed=1):
    """모난 돌 한 덩이"""
    g = np.random.default_rng(seed); m = np.ones(v.n, bool); P = np.stack([v.X - c[0], v.Y - c[1], v.Z - c[2]], -1)
    for n in g.normal(size=(18, 3)): n = n / np.linalg.norm(n); m &= P @ n < r * g.uniform(.80, 1.0)
    dye(v, m, (cols, dict(bias=.08, deep=1.25, blot=.10))); return m
def shard(v, a, b, r, cols=STEEL[1:]): dye(v, v.cap(a, b, r, .35), (cols, dict(bias=.16, glow=.22)))
def blob(v, c, r, cols=DROP):
    """물방울: 아래는 둥글고 위는 뾰족하다"""
    h = v.Y - c[1]; w = np.where(h < 0, np.sqrt(np.maximum(0, r * r - h * h)), r * np.clip(1 - h / (r * 2.1), 0, 1) ** .8); m = (np.hypot(v.X - c[0], v.Z - c[2]) < w) & (h > -r); dye(v, m, (cols[:4], dict(bias=-.02, blot=.04))); front(v, (np.hypot(v.X - c[0] + r * .34, v.Y - c[1] - r * .05) < r * .26), cols[4]); return m
def flame5(k, seed):
    v = grid(13, 16, 5, seed); m = tongue(v, ((0, -7.2), (4.6, 3), (-1.6, 15.4)), 7.9) | (np.hypot(v.X, (v.Y + 7.2) * 1.05) < 7.9) | tongue(v, ((-4, -6), (-9.4, 0), (-6.4, 7.6)), 4.0) | tongue(v, ((4.2, -6), (9.8, -1), (7.0, 5.2)), 3.8); layers(v, m, -3, -.2, FIVE[k], 1.5, .62); return v
@icon('f-fire', (.2, .12, 0), halo=.75)
def f_fire():
    """불: 둘레로 불티가 튄다"""
    v = flame5('fire', 131)
    for x, y, r in ((-9.6, 11, 1.3), (6.4, 12.6, 1.3), (10.8, 9, 1.0), (-11, 3.4, 1.0)): v.put(v.box(x - r, x + r, y - r, y + r, 0, 2 * r), FIVE['fire'][3], glow=.7)
    return v
@icon('f-metal', (.2, .12, 0), halo=.6)
def f_metal():
    """쇠: 쇳조각이 사방으로 뻗는다"""
    v = flame5('metal', 132)
    for x0, y0, x1, y1 in ((6.6, 9.4, 9.0, 14.8), (9.8, 4.6, 12.6, 8.4), (-7.6, 10.4, -10.0, 15.2), (-10.4, 5.2, -12.6, 8.8), (10.6, -3.6, 12.8, -2.8), (-10.6, -3.6, -12.8, -2.8)): shard(v, (x0, y0, 1), (x1, y1, 1), 1.0)
    return v
@icon('f-wood', (.2, .12, 0), halo=.65)
def f_wood():
    """나무: 잎이 맴돈다"""
    v = flame5('wood', 133)
    for c, a, L, w in (((-9.6, 9.6), .7, 3.9, 2.1), ((9.4, 10.6), 2.3, 3.7, 2.0), ((10.0, -10.6), .5, 3.5, 1.9)): leaf(v, c, a, L, w, 1.0, z=1.5)
    return v
@icon('f-earth', (.2, .12, 0), halo=.65)
def f_earth():
    """흙: 돌덩이가 맴돈다"""
    v = flame5('earth', 134)
    for c, r, s in (((-9.6, 8.8, 1), 3.1, 4), ((9.6, 9.4, 1), 2.8, 7), ((9.4, -10.8, 2), 2.8, 9), ((-9.8, -11.4, 2), 2.2, 12)): chunk(v, c, r, seed=s)
    return v
@icon('f-water', (.2, .12, 0), halo=.65)
def f_water():
    """물: 물방울이 튄다"""
    v = flame5('water', 135)
    for c, r in (((-9.6, 8.4, 1), 2.4), ((9.4, 9.2, 1), 2.2), ((10.2, -9.4, 2), 1.9)): blob(v, c, r)
    return v
@icon('n-fire', (.2, .1, 0), halo=.35)
def n_fire(): v = grid(9, 11, 5, 136); layers(v, tongue(v, ((0, -4.4), (3.6, 3), (-1.2, 10.6)), 5.9) | (np.hypot(v.X, v.Y + 4.4) < 5.9) | tongue(v, ((-3, -4), (-7.6, 1), (-5.2, 6.2)), 3.2) | tongue(v, ((3.2, -4), (7.8, 0), (5.8, 4.6)), 3.0), -3, -.2, FIVE['fire'][:4], 1.5, .4); return v
@icon('n-metal', (.45, .42, 0))
def n_metal():
    """쇳덩이 한 개(아래가 넓은 네모꼴)"""
    v = grid(12, 8, 8, 137); t = (v.Y + 4.6) / 9.2; m = (np.abs(v.X) < 10.2 - 2.9 * t) & (np.abs(v.Z) < 5.6 - 1.9 * t) & (t > 0) & (t < 1); dye(v, m, (STEEL, dict(bias=.12, deep=1.2, blot=.08))); v.tint(m & (v.Y > 3.6) & (np.abs(v.X) < 4.6) & (np.abs(v.Z) < 1.9), [0x8490b0, 0xa0acca]); return v
@icon('n-wood', (.25, .2, 0))
def n_wood(): v = grid(12, 12, 4, 138); dye(v, v.line([(-10.2, -10.2, 0), (-7.4, -7.6, 0), (-3, -3, 0)], 1.2, 1.0), ([0x6b3a1c, 0x8f5427, 0xb47335], {})); leaf(v, (1.0, 1.0), .785, 10.6, 5.6, 1.5); return v
@icon('n-earth', (.4, .36, 0))
def n_earth(): v = grid(11, 9, 9, 139); chunk(v, (-1.6, .4, -1), 8.2, seed=33); chunk(v, (6.4, -4.2, 3.0), 4.2, seed=5); chunk(v, (-6.6, -5.2, 4.4), 3.0, seed=8); v.cut(v.Y < -7.5); return v
@icon('n-water', (.25, .16, 0))
def n_water(): v = grid(9, 12, 9, 140); blob(v, (0, -3.2, 0), 7.2); return v

# ---- 휴대폰 메뉴
@icon('m-bag', (.42, .26, 0))
def bag():
    """가죽 가방: 덮개와 금빛 걸쇠"""
    v = grid(12, 12, 8, 121); b = v.ell((0, -2.4, 0), (9.6, 7.4, 5.6), 3.2); dye(v, b, (LEATH[1:], dict(bias=.02, blot=.1))); f = v.ell((0, -.6, 0), (10.3, 6.6, 6.4), 3) & (v.Y > -1.6 + .05 * v.X ** 2 * .6 - (abs(v.X) < 4) * 1.6); dye(v, f, (LEATH[:3], dict(bias=.06))); dye(v, f & ~nd.binary_erosion(f, iterations=1) & (v.Y < 1.4) & (v.Z > 2), (LEATH[2:], {}))
    dye(v, torus(v, (0, 5.4, 0), 4.0, 1.25, 1.2) & (v.Y > 5), (LEATH[:3], {})); dye(v, v.cap((0, -1.2, 6.2), (0, -5.0, 6.4), 1.5), (LEATH[:2], {})); dye(v, (abs(v.X) < 2.2) & (abs(v.Y + 3.4) < 1.9) & (abs(v.Z - 6.6) < 1.5), (GOLD[1:], {})); v.tint(v.on & (abs(v.X) < .9) & (abs(v.Y + 3.4) < .9) & (v.Z > 5), 0x6e4210)
    for k in (-1, 1): dye(v, v.ell((k * 7.2, 1.2, 4.6), (1.2, 1.2, 1.2)), (GOLD[2:], {}))
    return v
@icon('m-gear', (.42, .22, 0))
def cog():
    """쇠 톱니"""
    v = grid(12, 12, 4, 122); d = np.hypot(v.X, v.Y); a = np.arctan2(v.Y, v.X) + .3927; t = np.abs(((a / 6.2832 * 8) % 1) - .5) * 6.2832 / 8 * d; m = ((d < 8.6) | ((d < 11.8) & (t < 2.5 - .12 * (d - 8.6)))) & (abs(v.Z) < 2.1); dye(v, m, (IRON[1:5], dict(bias=.02, blot=.06))); dye(v, (abs(d - 5.0) < 1.3) & (abs(v.Z) < 2.9), (IRON[2:], dict(bias=.05))); v.cut(d < 3.4); return v
@icon('m-hero', (.3, .1, 0))
def hero():
    """주인공의 얼굴: 검은 곱슬머리, 뿔 둘, 뾰족한 귀, 목도리"""
    v = grid(14, 14, 9, 123); K = [0xb87448, 0xd89a68, 0xf0be90, 0xfcd8b0]; H = [0x181a28, 0x242838, 0x343a50, 0x4a526e]; dye(v, v.ell((0, -10.2, 0), (6.8, 2.6, 5.8), 2.6), (CLOTH[1:], dict(bias=.06))); dye(v, v.ell((0, -2.4, 0), (7.6, 7.0, 6.6), 2.5), (K, dict(bias=.10, blot=.03)))
    for s in (-1, 1): dye(v, v.cap((s * 7.0, -2.8, -.4), (s * 11.6, -.2, -1.4), 2.1, .7), (K, dict(bias=.06, blot=.03)))
    fringe = 1.2 + 2.0 * np.abs(((v.X + 1.2) / 4.4) % 1 - .5) * 2 - (abs(v.X) > 5.6) * 2.6; h = (v.ell((0, 1.4, -.8), (9.0, 8.0, 8.0), 2.3) & ((v.Y > fringe) | (v.Z < -1.4)) & (v.Y > -7)); dye(v, h, (H, dict(bias=.06, blot=.16)))
    for x, y, z, r in ((-6.6, 5.4, 3, 2.9), (-2.4, 8, 3.4, 2.9), (3, 8, 3, 3.0), (7, 5, 2.4, 2.9), (-8.2, 1.6, 1, 2.5), (8.4, 1.2, .6, 2.5), (.4, 5.4, 6, 2.6)): dye(v, v.ell((x, y, z), (r, r, r)), (H, dict(bias=.1, blot=.16)))
    for s in (-1, 1): dye(v, v.line([(s * 4.2, 7.6, 1.6), (s * 5.0, 11, 1.8), (s * 4.8, 13.4, 1.4)], 2.0, .9), (BONE, dict(bias=.08))); q = (abs(v.X - s * 3.2) < 1.1) & (abs(v.Y + 2.6) < 1.6); front(v, q, 0x241a24); front(v, q & (abs(v.X - s * 3.2 + .5) < .6) & (v.Y > -2.1), 0xffffff)
    front(v, (abs(v.X) < 1.1) & (abs(v.Y + 6.4) < .55), 0x9a4a3a); return v

def finish(raw, deep, glow, px, halo=0, **_):
    """세 배로 찍은 것을 줄이고, 앞뒤로 어긋난 자리에 그늘을 넣고, 짙은 테두리를 두르고, 번지는 빛을 깐다. px: 찍은 그림에서 칸 하나의 점 수"""
    read = lambda f: np.asarray(Image.open(f).convert('RGBA')).astype(np.float32) / 255; a = read(raw); k = a[..., 3:]; n = a.shape[0] // SIZE; small = lambda p: p.reshape(SIZE, n, SIZE, n, -1).mean((1, 3)); u = px / n
    d = read(deep); z = ((np.round(d[..., 0] * 255) + d[..., 1]) / 255 - .5) * 16 / .1; z = np.where(k[..., 0] > .5, z, -99); z = small(np.where(z < -90, 0, z)[..., None])[..., 0]; on = small(k)[..., 0]; z = z / np.maximum(on, .02)          # 칸 수로 잰 앞뒤
    low = lambda s: nd.gaussian_filter(z * on, s) / np.maximum(nd.gaussian_filter(on, s), .02); dark = np.clip(low(u * .30) - z - .35, 0, 2.5) / 2.5 * .55 + np.clip(low(u * .9) - z - .5, 0, 4) / 4 * .45
    rgb_ = a[..., :3]; grey = (rgb_ @ np.array([.3, .59, .11], np.float32))[..., None]; rgb_ = np.clip(grey + (rgb_ - grey) * 1.10, 0, 1); p = small(np.concatenate([rgb_ * k, k], 2)); p[..., :3] *= 1 - np.clip(dark, 0, .8)[..., None] * np.array([.80, .92, .86])
    if halo:
        g = read(glow); g = small(np.concatenate([g[..., :3] * g[..., 3:], g[..., 3:]], 2))[..., :3]; b = sum(np.stack([nd.gaussian_filter(g[..., i], s) for i in range(3)], 2) * w for s, w in ((5, .55), (13, .55))) * halo; q = np.clip(b.max(2, keepdims=True), 0, .75); p = p + np.concatenate([np.clip(b, 0, q), q], 2) * (1 - p[..., 3:]); p[..., :3] += b * .25 * p[..., 3:]
    edge = nd.grey_dilation(on, footprint=np.hypot(*np.mgrid[-4:5, -4:5]) < 4.3); edge = nd.gaussian_filter(edge, .8)[..., None] * .92; p = p + np.concatenate([np.array([.075, .05, .07]) * edge, edge], 2) * (1 - p[..., 3:])
    c = np.clip(p[..., :3] / np.maximum(p[..., 3:], 1e-4), 0, 1); return Image.fromarray((np.concatenate([c, np.clip(p[..., 3:], 0, 1)], 2) * 255 + .5).astype(np.uint8), 'RGBA')

def turn(yaw, pitch, roll):
    c, s = np.cos, np.sin; Y = np.array([[c(yaw), 0, -s(yaw)], [0, 1, 0], [s(yaw), 0, c(yaw)]]); X = np.array([[1, 0, 0], [0, c(pitch), -s(pitch)], [0, s(pitch), c(pitch)]]); Z = np.array([[c(roll), -s(roll), 0], [s(roll), c(roll), 0], [0, 0, 1]]); return Z @ X @ Y
def make(names, out):
    tmp = tempfile.mkdtemp(); P = Pack(); todo = []
    for n in names:
        f, view, more = ALL[n]; view = tuple(view) + (0,) * (3 - len(view)); v = f(); v.finish(light=turn(*view).T @ np.array([-.45, .74, .55])); P.add(n, mesh(v, ease=1, ao=.72, reach=6), .1); todo.append((n, view, more))
    P.save(tmp + '/icon.bin', 1); json.dump(todo, open(tmp + '/list.json', 'w')); r = subprocess.run(['node', os.path.join(HERE, 'shoot.js'), tmp + '/icon.bin', tmp, tmp + '/list.json'], capture_output=True, text=True); print(r.stdout.strip(), r.stderr[-800:]); px = json.loads(r.stdout.strip().split('\n')[-1]); os.makedirs(out, exist_ok=True)
    for n, view, more in todo: finish(f'{tmp}/{n}.png', f'{tmp}/{n}.deep.png', f'{tmp}/{n}.glow.png', px[n], **more).save(f'{out}/{n}.webp', quality=94, method=4, alpha_quality=100)
    subprocess.run(['rm', '-rf', tmp])
if __name__ == '__main__':
    a = sys.argv[1:]; out = a.pop() if a and '/' in a[-1] else OUT; make(a or list(ALL), out)
