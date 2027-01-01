"""다섯 도깨비불이 돌아오는 자리: 당산나무 돌단 위의 항아리 다섯(잠든 것 _a, 깨어난 것 _b), 나무에 거는 청사초롱, 길가의 국화, 마당의 화로.
python build.py --five → rpg3d/voxel/village/five.bin (마을 묶음과 함께 읽는다). 차례와 빛깔은 rpg3d/voxel/hunt/table.js 의 FLAMES"""
import numpy as np
import plan as T
from craft import *
from craft import even, hsh, nd, rgb
from things import OAK, shade
from vox import Vox
def noise(v, k, seed): return even(nd.gaussian_filter(np.random.default_rng(seed).random(v.n, np.float32), k))
KINDS = ('fire', 'metal', 'wood', 'earth', 'water')
HUE = dict(fire=[0xc8321a, 0xff6a24, 0xffa63c, 0xfff0b0], metal=[0x8fa0c8, 0xc4d2f0, 0xe6eefc, 0xffffff], wood=[0x1f8a38, 0x4fd35a, 0x96ee7c, 0xe9ffd0], earth=[0xb06c0c, 0xe9a21c, 0xffcc50, 0xfff0b0], water=[0x1c50c0, 0x3f9cff, 0x86ccff, 0xdff4ff])
PROF = [(0, .40), (.07, .58), (.18, .78), (.30, .93), (.42, 1.), (.66, 1.), (.77, .92), (.87, .76), (.94, .60), (1., .55)]          # 배부른 몸통
R, H, Y0 = 15.2, 27, 3                              # 배의 반지름, 키, 밑의 높이
def girth(y): return np.interp((y - Y0) / H, [p[0] for p in PROF], [p[1] for p in PROF]) * R
def hoop(v, y, r, out=.6, wave=0., n=6): a = np.arctan2(v.X, v.Z); return np.hypot(np.hypot(v.X, v.Z) - girth(v.Y) - out, v.Y - y - wave * np.sin(a * n)) < r
def torus(v, c, big, r, flat='z'): u, w, d = {'z': (v.X - c[0], v.Y - c[1], v.Z - c[2]), 'x': (v.Z - c[2], v.Y - c[1], v.X - c[0])}[flat]; return np.hypot(np.hypot(u, w) - big, d) < r
def sprig(v, x, y, z, a, s=1., cols=(0x1f5a2a, 0x2f8a3c, 0x55b848, 0x9adf6a)):
    """잎 한 장. a 는 뻗는 쪽(위에서 본 각도)"""
    u = (v.X - x) * np.sin(a) + (v.Z - z) * np.cos(a); w = (v.X - x) * np.cos(a) - (v.Z - z) * np.sin(a); h = v.Y - y - u * .35; k = u / (4.6 * s); m = (k > -.1) & (k < 1) & (np.abs(w) < 2.5 * s * np.sin(np.clip(k, 0, 1) * 3.14) ** .7 + .2) & (np.abs(h) < .9); shade(v, m, list(cols), .42 + .4 * k - .25 * (np.abs(w) < .6) + .1 * v.soft); return m
def petal(v, x, y, z, r, cols, mid=0xa85a14):
    """위를 보고 핀 국화 한 송이"""
    d = np.hypot(v.X - x, v.Z - z); a = np.arctan2(v.X - x, v.Z - z); m = (d < r * (.86 + .14 * np.cos(a * 8))) & (np.abs(v.Y - y + d * d * .05) < .95); shade(v, m, cols, .30 + .55 * (d / r) + .15 * np.cos(a * 8)); v.put((d < r * .34) & (np.abs(v.Y - y - .6) < .9), [mid])

AWAKE = ('.##.....', '.###....', '.####...', '..####..', '...###..', '........', '........', '#.......', '##.##.##', '.#######', '...#####')          # 얼굴의 왼쪽 반. 오른쪽은 거울처럼
ASLEEP = ('........', '........', '........', '#....#..', '.####...', '........', '........', '........', '......##')
def face(v, kind, awake, y=22):
    """배에 한 칸 깊이로 파낸 얼굴. 깨어나면 눈과 입이 그 불의 빛깔로 빛나고, 잠들면 감은 눈만 있다"""
    for j, row in enumerate(AWAKE if awake else ASLEEP):
        for i, c in enumerate(row + row[::-1]):
            if c != '#': continue
            a, b = i - 8 - v.lo[0], y - j - v.lo[1]; k = np.flatnonzero(v.on[a, b]).max(); v.on[a, b, k] = False; v.s[a, b, k - 1] = 0; h = HUE[kind]; v.kind[a, b, k - 1] = 0; v.c[a, b, k - 1] = rgb(h[3] if j < 5 else h[3] if j < 9 else h[2] if j < 10 else h[1]) if awake else [32, 20, 26]; v.g[a, b, k - 1] = 1 if awake else 0
            for p, q in ((-1, 0), (1, 0), (0, -1), (0, 1)):          # 구멍의 테두리는 짙게, 깨어나면 제 빛깔이 조금 밴다
                m = np.flatnonzero(v.on[a + p, b + q]).max(); v.c[a + p, b + q, m] = v.c[a + p, b + q, m] * .62 + (rgb(h[1]) * .22 if awake else 0)

def jar5(kind, awake):
    v = Vox((-25, -8, -25), (25, 46, 25), 7 + KINDS.index(kind)); X, Y, Z = v.X, v.Y, v.Z; q, a = np.hypot(X, Z), np.arctan2(X, Z); n, n2 = noise(v, 3, 3), noise(v, 1.6, 9); foot = (q + n * .6 < 12.6) & (Y < Y0); v.on |= foot; crag(v, foot, 4); shade(v, foot & (Y > Y0 - 1), STONE[3:], .5 + n * .1)
    body = v.lathe([(Y0 + y * H, b * R, b * R) for y, b in PROF]); top = Y0 + H; lip = v.rod(top - .5, top + 5.2, R * .62, R * .82); hole = v.rod(top - .6, top + 9, R * .50, R * .72) | v.rod(top - 6, top, R * .40, R * .44); key = (-X * .42 + Z * .52) / R
    if kind == 'wood':          # 나무통: 세로로 댄 널과 덩굴 테, 아가리에 돋은 새잎
        planks(v, body, Y, a * R + 40, 7.96, OAK[:5], 5., lo=.18, hi=.92); wood(v, lip, a * 9, Y, OAK[1:6], 7., lo=.3, hi=1.)
        vine = [0x2c4a24, 0x3f6b2e, 0x5a8f3c, 0x86b850]; [shade(v, hoop(v, y, 1.5, .5, .9, 5), vine, .5 + .3 * np.sin(a * 21 + y)) for y in (Y0 + H * .22, Y0 + H * .80)]
        for i, (t, y, s) in enumerate(((.75, .80, 1.1), (-.95, .80, 1.), (2.2, .80, 1.1), (3.9, .80, 1.), (.55, .22, .9), (-.7, .22, 1.), (1.9, .22, .9), (-2.4, .22, 1.))): y = Y0 + H * y; r = float(girth(y)) + .8; sprig(v, np.sin(t) * r, y, np.cos(t) * r, t + .5 * (-1) ** i, s)
        for t, s in ((-1.9, 1.5), (-1.25, 1.1), (2.0, 1.2)): r = R * .84; v.put(v.cap((np.sin(t) * r * .9, top + 2, np.cos(t) * r * .9), (np.sin(t) * (r + 1), top + 6.5, np.cos(t) * (r + 1)), .7), vine[1:3]); sprig(v, np.sin(t) * (r + 1), top + 6.5, np.cos(t) * (r + 1), t, s); sprig(v, np.sin(t) * r, top + 5.2, np.cos(t) * r, t + 2.2, s * .8)
    if kind == 'fire':          # 숯처럼 그을린 옹기: 금이 가고, 깨어나면 금 사이로 불씨가 비친다
        cols = [0x1d151b, 0x2c2027, 0x3f2d33, 0x564044, 0x6f5452]; shade(v, body, cols, .46 + .34 * key + .16 * n + .05 * n2); shade(v, lip, cols[1:], .5 + .3 * key + .1 * n); f = noise(v, 4.2, 17); g = noise(v, 4.2, 23); crack = (np.minimum(np.abs(f), np.abs(g) + .03) < .085) & body & (q > girth(Y) - 1.6) & ~((np.abs(a) < .62) & (np.abs(Y - Y0 - H * .5) < 8)); hot = [0xb0280e, 0xf05a18, 0xff9a30]
        shade(v, crack, hot if awake else [0x120c11, 0x1a1116], .5 + .25 * n2, glow=.75 if awake else 0); shade(v, lip & (Y > top + 3.6), hot if awake else cols[2:], .5 + .2 * n2, glow=.6 if awake else 0)
    if kind == 'metal':         # 무쇠 항아리: 대갈못 박은 테 둘과 고리 손잡이
        cols = [0x2b2d3a, 0x3c3f50, 0x50546a, 0x6a6f88, 0x8c92aa]; steel = [0x565c74, 0x7d849e, 0xaab1c8, 0xdce2f0]; shade(v, body, cols, .44 + .40 * key + .08 * n + .05 * n2, gloss=.35); shade(v, lip, cols[1:], .5 + .36 * key, gloss=.4)
        for y in (Y0 + H * .17, Y0 + H * .84): shade(v, (np.abs(Y - y) < 1.7) & (q < girth(Y) + 1.3) & (q > girth(Y) - 2), steel, .42 + .34 * key + .1 * n2, gloss=.6); i = np.round(a / 6.283 * 16); t = (a - i * 6.283 / 16) * (girth(y) + 1.2); shade(v, (np.hypot(t, Y - y) < 1.1) & (q < girth(Y) + 2.3) & (q > girth(Y)), steel[1:], .7 + .3 * key, gloss=.8)
        for s in (-1, 1): y = Y0 + H * .62; x = s * (float(girth(y)) + 1.2); shade(v, v.ell((x, y + 1.5, 0), (2.2, 2.2, 2.6)), steel, .55 + .3 * key, gloss=.6); shade(v, torus(v, (x + s * 1.2, y - 3.2, 0), 4.2, 1.15, 'x'), steel, .5 + .1 * (y - Y) + .2 * key, gloss=.7)
    if kind == 'earth':         # 황토 항아리: 손자국이 층층이 남은 흙빛, 둘레에 조약돌
        cols = [0x7a4a20, 0x95602a, 0xb27a38, 0xca954c, 0xe0b06a]; shade(v, body, cols, .44 + .32 * key + .10 * np.sin(Y * 1.15 + n * 1.2) + .08 * n + .04 * n2); shade(v, lip, cols[1:], .5 + .28 * key + .08 * n); straw = (v.rough > .986) & body; shade(v, straw, [0xe8c47c], .5 + 0 * Y); rg = np.random.default_rng(5)
        band = (np.abs(Y - (Y0 + H * .83)) < 1.5) & (q > girth(Y) - 1.4) & (q < girth(Y) + .2); shade(v, band & ((np.floor((a * R + Y * 1.5) / 2.4) % 2) < 1), [0x6a3d1a, 0x7a4a20], .5 + 0 * Y)
        for i in range(11): t = i * .571 + rg.random() * .3; d = 13.2 + rg.random() * 2.4; s = 1.6 + rg.random() * 1.5; c = (np.sin(t) * d, Y0 - 3.4 + s * .6, np.cos(t) * d); m = v.ell(c, (s * 1.25, s * .9, s * 1.1)); shade(v, m, [[0x6a5a48, 0x867258, 0xa48c6a, 0xc0a680], [0x7a5228, 0x98693a, 0xb8854c, 0xd4a468]][i % 2], .35 + .5 * (Y - c[1] + s) / (2 * s))
        if awake: [petal(v, np.sin(t) * d, y, np.cos(t) * d, r, [0xd98a14, 0xf6b428, 0xffd654, 0xffec98]) or 0 for t, d, y, r in ((.62, 14.6, 1.6, 3.), (1.0, 15.8, .4, 2.5), (-.66, 14.8, 1.2, 2.8), (-1.05, 15.6, .2, 2.4), (2.6, 14.8, 1., 2.8), (-2.5, 15, .8, 2.6))]
    if kind == 'water':         # 청화백자: 푸른 물결무늬. 아가리에서 물이 흘러 맺힌다
        cols = [0x86a0bc, 0xa9c0d6, 0xcbdbe9, 0xe6eff6, 0xfbfdff]; blue = [0x1d4494, 0x2c62c0, 0x4d8ae0]; shade(v, body, cols, .56 + .36 * key + .05 * n, gloss=.55); shade(v, lip, cols[1:], .6 + .3 * key, gloss=.6); skin_ = (q > girth(Y) - 1.5) & body
        y = Y - Y0 - H * .80; shade(v, skin_ & (np.abs(y - 1.5 * np.sin(a * 7)) < .95), blue, .45 + .3 * key, gloss=.5); shade(v, skin_ & (np.abs(Y - Y0 - H * .93) < .8), blue, .4 + .3 * key, gloss=.5); low = Y - Y0
        row = np.floor(low / 4.); u = (a * R / 7.96 + .5 * (row % 2)) % 1 - .5; d = np.hypot(u * 7.96, low - row * 4.); shade(v, skin_ & (low < H * .29) & ((np.abs(d - 3.6) < .62) | (np.abs(d - 1.7) < .5)), blue, .5 + .25 * key, gloss=.5)
        wet = [0x1f5ec8, 0x3a90f0, 0x78c0ff, 0xd0edff]
        for t, L in ((.95, 9), (1.9, 6), (2.9, 10), (-2.2, 7), (-1.05, 8), (-.42, 4)): r = R * .84; m = v.cap((np.sin(t) * r, top + 4.6, np.cos(t) * r), (np.sin(t) * (r + 1.2), top + 4.6 - L, np.cos(t) * (r + 1.2)), 1.05, 1.5) | v.ell((np.sin(t) * (r + 1.2), top + 4.2 - L, np.cos(t) * (r + 1.2)), (1.7, 2.0, 1.7)); shade(v, m, wet, .5 + .05 * (Y - top) + .3 * key, gloss=.9, glow=.3 if awake else 0)
    v.cut(hole); k = nd.binary_dilation(hole) & v.on & (Y < top + 3.4); v.c[k] = rgb(HUE[kind][0]) * .55 if awake else [26, 17, 20]; v.g[k] = .5 if awake else 0; v.s[k] = 0; face(v, kind, awake); return v

# ---- 나무의 불: 당산나무에 거는 청사초롱. 줄의 위 끝이 원점이라 바람에 흔들린다
def deung():
    """청사초롱: 한가운데의 촛불이 비단에 비쳐, 가운데는 노르스름하게 밝고 위아래와 살대는 어둡다"""
    v = Vox((-13, -92, -13), (13, 2, 13), 5); v.put(v.cap((0, 1, 0), (0, -50, 0), .6), [0x6a3a1c, 0x8f5427]); lantern(v, 0, -50, 0, 1.28); m = v.on & (v.g > 0); k = np.exp(-((v.Y + 63.5) / 8.5) ** 2); rib = (np.arctan2(v.X, v.Z) / 6.283 * 8 + 8) % 1 < .14; warm = np.array([255, 219, 133], np.float32); w = (.62 * k * (1 - .55 * rib))[..., None]
    v.c[m] = (v.c * (1 - w) + warm * w)[m]; v.g[m] = (.20 + .66 * k * (1 - .45 * rib))[m]; wood(v, (np.hypot(v.X, v.Z) < 5.4) & (np.abs(v.Y + 49.4) < 1.4), v.X, v.Z, TIMBER, 3.); return v
# ---- 흙의 불: 길가에 무더기로 피는 국화
def mum(seed, cols, mid, n=15, r=11.5):
    """국화 한 무더기: 짙은 잎 위에 둥글둥글한 꽃송이"""
    v = Vox((-18, -2, -18), (18, 19, 18), seed); g = np.random.default_rng(seed); X, Y, Z = v.X, v.Y, v.Z; f = noise(v, 1.7, seed); top = 8.2 * np.sqrt(np.clip(1 - (np.hypot(X, Z) / (r + 1)) ** 2, 0, 1)); m = (Y < top + f * 1.5 - .6) & (Y > top - 5.5 + f) & (np.hypot(X, Z) < r + f * 1.4) & (v.rough > .22); shade(v, m, [0x23391f, 0x33532a, 0x477036, 0x648e44, 0x86a952], .28 + .05 * Y + .22 * f, grain=.25)
    for i in range(n): k = (i + .5) / n; t = i * 2.39996 + seed; d = r * .96 * k ** .5; x, z = np.sin(t) * d, np.cos(t) * d; y = 8.6 * np.sqrt(max(0, 1 - (d / (r + 2)) ** 2)) + 1.2 + g.random() * 1.5; petal(v, x, y, z, 2.3 + g.random() * .9, cols, mid)
    return v
GOLDEN = [0xd98a14, 0xf6b428, 0xffd654, 0xffec98]; SNOW = [0xcfc4b8, 0xe9e0d4, 0xfaf6ee, 0xffffff]; PLUMS = [0x7a3a8c, 0xa257b4, 0xc886d6, 0xe8baf0]
# ---- 불의 불: 마당 네 귀에 놓는 무쇠 화로
def brazier():
    v = Vox((-20, 0, -20), (20, 42, 20), 3); X, Y, Z = v.X, v.Y, v.Z; q, a = np.hypot(X, Z), np.arctan2(X, Z); iron = [0x24222c, 0x34323f, 0x484756, 0x64647a, 0x888aa2]; key = (-X * .42 + Z * .52) / 16
    for i in range(3): t = i * 2.0944 + .5; s, c = np.sin(t), np.cos(t); shade(v, v.line([(s * 15, 0, c * 15), (s * 11, 12, c * 11), (s * 12.5, 26, c * 12.5)], 1.5), iron, .45 + .3 * key); shade(v, v.ell((s * 15.4, 1.2, c * 15.4), (2.4, 1.6, 2.4)), iron, .5 + .3 * key)
    shade(v, torus3(v, 11, 10.6, 1.1), iron, .45 + .3 * key); bowl = v.lathe([(18, 6, 6), (20, 10, 10), (25, 14, 14), (30, 16, 16), (33, 16.6, 16.6)]); v.on |= bowl; shade(v, bowl, iron, .42 + .36 * key + .08 * noise(v, 2, 3), gloss=.3); rim = (np.abs(Y - 32.4) < 1.5) & (q < 17.8) & (q > 13); shade(v, rim, iron[1:], .5 + .36 * key, gloss=.4); v.cut((q < 14.2) & (Y > 27)); [shade(v, v.ell((np.sin(t) * 17.2, 27, np.cos(t) * 17.2), (1.5, 1.5, 1.5)), iron[2:], .6 + .3 * key) for t in np.arange(8) * .7854]
    g = np.random.default_rng(6)
    for i in range(7): t = i * .9 + .3; d = 9 * g.random() ** .5; b = t + 1.2 + g.random(); x, z = np.sin(t) * d, np.cos(t) * d; L = 9 + g.random() * 3; m = v.cap((x - np.sin(b) * L, 28 + i * .55, z - np.cos(b) * L), (x + np.sin(b) * L, 30 + i * .75, z + np.cos(b) * L), 2.1) & (q < 16.4); wood(v, m, (X * np.sin(b) + Z * np.cos(b)), (X * np.cos(b) - Z * np.sin(b)) + Y, [0x2b1d1c, 0x3f2a24, 0x583a2c, 0x754c36, 0x96623f], i * 3.)
    return v
def torus3(v, y, big, r): return np.hypot(np.hypot(v.X, v.Z) - big, v.Y - y) < r

ALL = dict(**{f'jar_{k}_{s}': ((lambda k=k, s=s: jar5(k, s == 'b')), .025) for k in KINDS for s in 'ab'}, deung=(deung, .025), mum_a=(lambda: mum(3, GOLDEN, 0xa85a14), .025), mum_b=(lambda: mum(11, GOLDEN, 0xb8661a, 11, 9), .025), mum_c=(lambda: mum(7, SNOW, 0xe8a020, 11, 9), .025), mum_d=(lambda: mum(19, PLUMS, 0xf0c040, 10, 8.5), .025), brazier=(brazier, .025))
HIGH = {'deung'}; TINT = {}; SHADY = dict(mum_a=.5, mum_b=.5, mum_c=.5, mum_d=.5); EASE = dict(**{f'jar_{k}_{s}': 2 for k in KINDS for s in 'ab'}, deung=1, brazier=1, mum_a=0, mum_b=0, mum_c=0, mum_d=0); FAR = dict(**{f'jar_{k}_{s}': 1 for k in KINDS for s in 'ab'}, brazier=1, mum_a=2, mum_b=2, mum_c=2, mum_d=2)

# ---- 놓는 자리. 높이는 땅(BASE)에서 잰다
BASE = 2.; MID, STEP = 11, 36                       # 항아리 다섯이 앉는 부채꼴의 한가운데(처음 서는 자리 쪽)와 사이의 각도
FIRES = [(-5.5, -12.3), (5.9, -12.7), (-4.5, 2.5), (4.7, 1.5)]          # 화로
def spot(k, x, y, z): h = T.HOUSE[k]; a = np.radians(h['face']); return [round(float(v), 2) for v in (h['x'] + np.cos(a) * x + np.sin(a) * z, BASE + h.get('y', 0) + y, h['z'] - np.sin(a) * x + np.cos(a) * z)]
def jars():
    t = T.TREE; out = []
    for i, k in enumerate(KINDS): a = np.radians(MID + (i - 2) * STEP); out.append([k, round(float(t['x'] + np.sin(a) * 2.02), 3), BASE + .48, round(float(t['z'] + np.cos(a) * 2.02), 3), round(float(a * .7 + np.radians(MID) * .3), 3)])
    return out
def lanterns():
    """가지 끝에 매다는 청사초롱: [x, 줄 위 끝의 높이, z, 크기]"""
    t = T.TREE; r = np.random.default_rng(8); out = []
    for i in range(12): a = i * 2.39996 + .5; d = 2.5 + 2.3 * ((i * .618) % 1); out.append([round(float(t['x'] + np.sin(a) * d), 2), round(BASE + 5.75 + .5 * r.random() - .10 * (d - 3.5), 2), round(float(t['z'] + np.cos(a) * d), 2), round(.92 + .2 * r.random(), 2)])
    return out
def mums():
    """길섶과 집 앞, 돌단 안에 무더기로 피는 국화: [x, z, 돌림, 크기, 종류, 높이(돌단 안에서만)]"""
    r = np.random.default_rng(31); out = []; t = T.TREE; P = T.PLAZA; cx, cz = P['x'], P['z']; x, z = np.meshgrid(np.arange(-26, 24, .25), np.arange(-27, 24, .25), indexing='ij'); d = T.way(x, z, np.zeros_like(x)); w, _ = T.water(x, z); ok = (d > .12) & (d < .5) & (w > .7) & (np.hypot((x - cx) / 1.25, z - cz) < 19)
    for a, b, p, q, f in T.BOX: fr, s = T.axis(f); ok &= ~((np.abs((x - a) * s[0] + (z - b) * s[1]) < p + .38) & (np.abs((x - a) * fr[0] + (z - b) * fr[1]) < q + .38))
    for a, b, k in T.ROUND: ok &= np.hypot(x - a, z - b) > k + .42
    for a, b in FIRES: ok &= np.hypot(x - a, z - b) > .9
    for o in T.FOLK.values(): ok &= np.hypot(x - o['x'], z - o['z']) > 1.5
    S = np.argwhere(ok); r.shuffle(S); heart = []
    for i, j in S:
        a, b = x[i, j], z[i, j]
        if all(np.hypot(a - p, b - q) > 2.5 for p, q in heart): heart.append((a, b))
    for h, (a, b) in enumerate(heart):
        n = 2 + int(r.random() * 2.6); k0 = [0, 0, 1, 2, 0, 3][h % 6]
        for i in range(n): t0 = r.random() * 6.283; e = .52 * i ** .6; out.append([round(float(a + np.sin(t0) * e + (r.random() - .5) * .1), 2), round(float(b + np.cos(t0) * e), 2), round(float(r.random() * 6.283), 2), round(float((1.12 if i == 0 else .72 + .3 * r.random())), 2), k0 if r.random() < .8 else int(r.random() * 4)])
    for i in range(13): a = i / 13 * 6.283 + .2; e = 1.42 + .14 * (i % 2); out.append([round(float(t['x'] + np.sin(a) * e), 2), round(float(t['z'] + np.cos(a) * e), 2), round(float(r.random() * 6.283), 2), round(float(.78 + .25 * r.random()), 2), [0, 1, 0, 2, 0, 1, 3][i % 7], BASE + .31])
    return out
def add(K): K.head['five'] = dict(jar=jars(), deung=lanterns(), mum=mums(), fire=[[a, b] for a, b in FIRES], forge=spot('smith', 1.95, .56, -.28))
if __name__ == '__main__':
    M = mums(); print(len(M), jars(), lanterns(), spot('smith', 1.95, .56, -.28))
