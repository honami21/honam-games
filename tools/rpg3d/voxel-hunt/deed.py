"""퀘스트 창, 안내, 보상에 나오는 그림을 복셀로 빚는다. python3 deed.py [이름 …] → rpg3d/voxel/hunt/item/q-*.webp, g-1~3.webp, m-quest.webp, i-exp.webp

빚는 법과 찍는 법은 icon.py 와 같다. q-: 모으거나 나르는 것, g-: 몰이 의뢰의 징(동, 은, 금), m-quest: 메뉴의 두루마리."""
import sys
from icon import *
from icon import ALL as _ALL
STRAW = [0x6a4518, 0x9a6a28, 0xc8943e, 0xe8bd62, 0xfbe298]; WHITE = [0x9a939c, 0xc2bcbc, 0xe2ddd4, 0xf8f4e8, 0xffffff]; NAVY = [0x1b2547, 0x2c3c70, 0x43589a, 0x6a82c0]; RUST = [0x4a2216, 0x7a3a1e, 0xa8562a, 0xcc7a40]; HUSK = [0x5a2a12, 0x8a4418, 0xb8651f, 0xdc8d34, 0xf4b860]; CUP = [0x3a2416, 0x5c3a20, 0x80542e, 0xa8743e]
BRONZE = [0x4a2a10, 0x7a4716, 0xa8681e, 0xd0902e, 0xecb850, 0xfce090]; SILVER = [0x454b5e, 0x6a7288, 0x929bb0, 0xbcc4d4, 0xdfe5ee, 0xffffff]; GILT = [0x8a5210, 0xbc7a14, 0xe8a81e, 0xffcf3c, 0xffe880, 0xfffad0]
def twist(v, pts, r, cols=STRAW, n=3, pitch=7.):
    """꼰 새끼줄"""
    P = np.array(pts, float); t = np.linspace(0, 1, 60); q = np.linspace(0, 1, len(P)); S = nd.gaussian_filter1d(np.stack([np.interp(t, q, P[:, i]) for i in range(3)], 1), 3, axis=0, mode='nearest'); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(S, axis=0), axis=1))]; T = np.gradient(S, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    D = np.stack([v.X, v.Y, v.Z], -1)[..., None, :] - S; d = np.linalg.norm(D, axis=-1); i = d.argmin(-1); d = d.min(-1); D = np.take_along_axis(D, i[..., None, None], -2)[..., 0, :]; N = np.cross(T, [0, 0, 1.]); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; a = np.arctan2(D[..., 2], (D * N[i]).sum(-1)); w = np.cos(a * n + L[i] * 6.283 / pitch * n / 1.5); m = d < r * (.90 + .10 * w); v.clay(m, cols, bias=.06, blot=.05); v.nudge(m & (w < -.35), -1); return m
def fold(v, x, y, z, w=2.6, h=10., n=3):
    """번개 모양으로 접은 흰 종이"""
    t = y - v.Y; k = np.floor(t / (h / n)); s = np.where(k % 2 < 1, -1, 1) * w * .5; m = (t > 0) & (t < h) & (abs(v.X - x - s) < w) & (abs(v.Z - z) < 1.1); v.clay(m, WHITE, bias=.16, blot=.03); v.nudge(m & ((t / (h / n)) % 1 < .3) & (k > 0), -1)

@icon('q-rope', (.22, .12, 0))
def rope():
    """금줄 토막"""
    v = grid(13, 11, 6, 201); twist(v, [(-12, 7.6, 0), (-7, 4.4, 0), (0, 2.8, 0), (7, 4.4, 0), (12, 7.6, 0)], 3.0); fold(v, -5.6, 2.8, 1.4, 2.6, 11); fold(v, 4.6, 2.8, 1.4, 2.6, 11)
    for x in (-.8, .6, 10): dye(v, v.cap((x, 2, 0), (x + .8, -4.4, .4), .9, .5), (STRAW[1:], {}))
    return v
@icon('q-iron', (.42, .30, .1))
def iron():
    """무쇠 조각: 부서진 솥 조각 둘. 깨진 면이 밝고 둘레에 녹이 슬었다"""
    v = grid(12, 11, 7, 202); r = nd.gaussian_filter(v.rough, 1.3); r = (r - r.mean()) / r.std()
    for pts, x, y, z in ((((-7.6, -3.4), (-5.2, 4.6), (1.4, 6.4), (7.4, 2.2), (4.4, -2.0), (6.0, -5.8), (-1.6, -6.4)), -2.2, 1.8, -1.2), (((-4.4, -2.2), (-1.4, 3.2), (4.6, 1.8), (3.4, -2.8)), 5.4, -6.0, 2.6)):
        P = np.array(pts) + [x, y]; X, Y = v.X, v.Y; d = np.full(v.n, 1e9, np.float32)
        ins = np.zeros(v.n, bool)
        for (x0, y0), (x1, y1) in zip(P, np.roll(P, -1, 0)): c = ((y0 > Y) != (y1 > Y)) & (X < (x1 - x0) * (Y - y0) / (y1 - y0 + 1e-9) + x0); ins ^= c; ex, ey = x1 - x0, y1 - y0; t = np.clip(((X - x0) * ex + (Y - y0) * ey) / (ex * ex + ey * ey), 0, 1); d = np.minimum(d, np.hypot(X - x0 - t * ex, Y - y0 - t * ey))
        curve = z - .035 * ((X - x) ** 2 + (Y - y) ** 2); m = ins & (abs(v.Z - curve) < 1.7); dye(v, m, (BLACK[1:] + IRON[3:4], dict(bias=.04, blot=.10, gloss=.3))); v.tint(m & (d < 1.5), IRON[3:5], grain=.5); v.tint(m & (d > 1.4) & (X - x + (Y - y) * .8 + r * .9 < -4.2), RUST, grain=.6)
    return v
@icon('q-acorn', (.35, .16, 0))
def acorn():
    """도토리 둘"""
    v = grid(12, 12, 7, 203)
    for x, y, z, s, k in ((4.6, 2.4, -2.2, .9, .36), (-3.2, -.8, 1.4, 1.12, -.22)):
        c, n = np.cos(k), np.sin(k); X, Y, Z = ((v.X - x) * c + (v.Y - y) * n) / s, (-(v.X - x) * n + (v.Y - y) * c) / s, (v.Z - z) / s; body = ((X / 4.9) ** 2 + ((Y + 1.4) / 6.6) ** 2 + (Z / 4.7) ** 2 < 1) | ((np.hypot(X, Z) < .9) & (Y < -6) & (Y > -9.2)); dye(v, body, (HUSK, dict(bias=.02, blot=.04, gloss=.6))); cap_ = ((X / 6.0) ** 2 + ((Y - 2.2) / 4.0) ** 2 + (Z / 5.6) ** 2 < 1) & (Y > 1.2); dye(v, cap_, (CUP, dict(bias=.10, blot=.05))); v.nudge(cap_ & ((np.floor((X + Y) / 1.6) + np.floor((X - Y + 40) / 1.6)) % 2 < 1), -1); dye(v, (np.hypot(X - .2 * (Y - 5), Z) < 1.1) & (Y > 5) & (Y < 9), (CUP[:3], {}))
    return v
@icon('q-doll', (.25, .12, 0))
def straw():
    """짚인형"""
    v = grid(12, 13, 7, 204); r = np.hypot(v.X, v.Z * 1.2); a = np.arctan2(v.X, v.Z); hem = -11 + 1.8 * (np.floor(a * 4) % 2); k = np.floor(a * 6) % 2 < 1
    m = (r < np.interp(v.Y, [-11, -2, 1], [8.6, 3.9, 3.6])) & (v.Y > hem) & (v.Y < 1); dye(v, m, (STRAW, dict(blot=.05))); v.nudge(m & k, -1); arm = (np.hypot(v.Y - .8 - .012 * v.X ** 2, v.Z) < 2.1) & (abs(v.X) < 10.4); dye(v, arm, (STRAW, dict(blot=.05, bias=.08))); v.nudge(arm & (np.floor(v.Y) % 2 < 1), -1); dye(v, v.ell((0, 7, 0), (5.6, 5.2, 5.0)), (STRAW, dict(bias=.10, blot=.08))); dye(v, (r < 4.6) & (abs(v.Y - 2.3) < .9), (RED[1:4], {})); dye(v, (r < 5.4) & (abs(v.Y + 2.8) < 1.1), (RED[1:4], dict(bias=.06)))
    for s in (-1, 1): front(v, (abs(v.X - s * 2.4) < .9) & (abs(v.Y - 7.2) < 1.2), 0x2a1a12); dye(v, (abs(abs(v.X) - 8.2) < .9) & (np.hypot(v.Y - 1.6, v.Z) < 2.6), (RED[1:4], {}))
    front(v, (abs(v.X) < 1.1) & (abs(v.Y - 4.4) < .55), 0x8a3020); dye(v, v.line([(0, 12, -.6), (5.8, 9.6, -1.4), (7.4, 4.6, -1.8)], 1.5, 1.1), (RED[1:], dict(bias=.08))); dye(v, v.ell((0, 12, 0), (2.4, 1.2, 1.6)), (RED[2:], dict(bias=.1))); return v
@icon('q-bowl', (.4, .46, 0))
def soup():
    """김이 오르는 뚝배기"""
    v = grid(12, 13, 12, 205); d = np.hypot(v.X, v.Z); m = (d < np.interp(v.Y, [-11, -8, -3, 1], [5.2, 8.4, 10.2, 10.6])) & (v.Y > -11) & (v.Y < 1); dye(v, m, ([0x2a1d1c, 0x43302c, 0x5f453c, 0x7e5f52, 0xa08072], dict(bias=.06, blot=.06, gloss=.4))); v.cut((d < 8.8) & (v.Y > -2)); top = (d < 8.9) & (v.Y > -3.2) & (v.Y < -1); v.put(top, [0xb85e22, 0xd8823a, 0xeaa658], .35)
    for x, z, c in ((-3, 2, 0xfff3d8), (-1.4, 3.4, 0xfff3d8), (2.6, -2.6, 0xfff3d8), (3.4, 3, 0x6e9a3c), (-4.6, -2.4, 0x6e9a3c), (.4, -5, 0x8ab84e), (.8, .4, 0x8ab84e), (5.4, 0, 0xc23a24)): v.put(v.ell((x, -.8, z), (1.5, .9, 1.5)), c)
    for x, z, p in ((-3.2, 0, 0.), (3.0, -1.6, 2.2)): m = v.line([(x + 1.5 * np.sin(p + i * 1.1), 1.6 + i * 2.1, z) for i in range(6)], 1.35, .6); v.put(m, [0xd8dce8, 0xf2f4fa, 0xffffff], .3, glow=.25)
    return v
@icon('q-rice', (.3, .1, .18))
def rice():
    """볏단"""
    v = grid(12, 13, 7, 206); g = np.random.default_rng(7)
    for i in range(26):
        a = (i / 25 - .5) * 2; z = (g.random() - .5) * 5; x1 = a * 9.4 + (g.random() - .5); y1 = 8.6 - 4.2 * a * a + 1.6 * g.random(); m = v.line([(a * 5.6, -12, z * 1.1), (a * 1.7, -1.6, z * .5), (a * 4.6, 4, z * .8), (x1, y1, z)], .95, .8); dye(v, m, (STRAW[1:], dict(bias=.02 + .1 * (i % 3 - 1), blot=.05)))
        for k in range(3): q = (x1 + np.sign(a) * k * .9, y1 - .4 - k * 1.5 - .5 * abs(a) * k, z + .4); dye(v, v.ell(q, (1.25, 1.35, 1.2)), (GOLD[1:], dict(bias=.10 * ((i + k) % 3 - 1), blot=.03)))
    dye(v, (np.hypot(v.X, v.Z * 1.0) < 4.4) & (abs(v.Y + 1.6) < 1.6), (RED[1:4], dict(bias=.05))); return v
@icon('q-wash', (.22, .08, 0))
def shirt():
    """흰 저고리"""
    v = grid(14, 11, 4, 207); rows = '''
.........oooooooo.........
......ooooownwooooo.......
...oooooooowwnoooooooo....
.ooooooooooownoooooooooo..
nooooooooooownnoooooooooon
nnoooooooooonowooooooooonn
nnnoooo.oooonnooo.ooooonnn
.nnnoo..oooonnoooo..oonnn.
..nnn...oooonnoooo...nnn..
...n....ooonnoonoo....n...
........ooonn.onoo........
........oonnooonoo........
........oonn..onno........
.........onn...nn.........
..........nn...n..........'''; art(v, rows, dict(o=(WHITE[1:], dict(bias=.06, blot=.05)), w=(WHITE[2:], dict(bias=.14)), n=(NAVY, dict(bias=.06, blot=.04))), deep=2.6, up=dict(n=.7, w=.4)); return v
@icon('q-torch', (.3, .06, .12), halo=.8)
def torch():
    """불붙은 횃불"""
    v = grid(10, 14, 8, 208); dye(v, v.cap((0, -13, 0), (0, 0, 0), 1.5, 1.9), (WOOD, dict(blot=.16))); q = v.rod(-2, 3.4, 2.8, 4.2); dye(v, q, (BLACK, dict(bias=.05, gloss=.3))); dye(v, v.rod(-2.4, -1, 3.2, 3.2), (STRAW[1:4], {})); dye(v, v.rod(2.4, 3.8, 4.7, 4.7), (BLACK[1:], dict(bias=.1, gloss=.3)))
    for s, cols, g in ((1., [0xd8400c, 0xf0661a, 0xff8a24], .55), (.68, [0xff9a26, 0xffc03a], .7), (.38, [0xffe070, 0xfff6c8], .9)): m = (v.lathe([(3, 3.4 * s, 3.2 * s), (5.4, 4.6 * s, 4.2 * s), (8, 3.5 * s, 3.2 * s), (10.8, 1.9 * s, 1.8 * s), (5 + 8.6 * s ** .5, .3, .3)], c=(.0, (1 - s) * 2.4)) | (v.cap((2.6 * s, 6, 1.5), (3.9 * s, 9.6, 1), 1.1 * s, .4))); v.put(m, cols, .3, glow=g)
    return v
def bell(v, cols, x=0., y=-1., R=9.2, z=0.):
    """징"""
    X, Y = v.X - x, v.Y - y; r = np.hypot(X, Y); h = z + 1.5 * np.clip(1 - (r / 3.9) ** 2, 0, 1) + .9 * np.clip(1 - abs(r - 6.0) / 1.5, 0, 1); m = (r < R) & (v.Z < h + 1.2) & (v.Z > z - 1.8); dye(v, m, (cols[:-1], dict(bias=.05, blot=.05, gloss=.5))); v.tint(m & (r > R - 1.5) & (v.Z < z + 1.6), cols[2:], grain=.2); v.nudge(m & (abs(r - 4.6) < .55), -1); v.tint(m & (r < 2.2), cols[3:], grain=.3)
@icon('q-gong', (.34, .1, 0))
def gong():
    """징과 징채"""
    v = grid(13, 13, 6, 209); bell(v, BRONZE, -1.6, -1.6); [dye(v, v.cap((-1.6 + s * 4.6, 6.0, 0), (-1.6 + s * 2.4, 12.4, 0), .9), (RED[1:4], {})) for s in (-1, 1)]; dye(v, v.cap((11, -10.5, 3.6), (5.6, .2, 4.4), 1.1), (WOOD, {})); dye(v, v.ell((4.6, 2.2, 4.6), (3.1, 3.3, 2.6)), (RED, dict(bias=.06, blot=.05))); return v
@icon('q-trial', (.20, .10, 0), halo=.7)
def trial():
    """눈 뜬 장승의 얼굴"""
    v = grid(13, 14, 10, 212); q = np.hypot(v.X, v.Z); log = (q < 6.9 + .25 * np.sin(np.arctan2(v.X, v.Z) * 5)) & (v.Y < 6); dye(v, log & (v.Y > -14), ([0x3c1612, 0x64231a, 0x8f3523, 0xb34c30, 0xd06a44], dict(bias=.02, blot=.12))); v.nudge(log & ((v.X * 1.3 + np.sin(v.Y * .5)) % 3.4 < .6), -1)
    for s in (-1, 1): dye(v, v.cap((s * .9, 2.6, 6.6), (s * 6.6, 6.2, 4.), 1.9, 1.2), ([0x561814, 0x7c281c, 0xa8402a, 0xcc6440], dict(bias=.10))); v.cut(v.ell((s * 3.5, 1.3, 7.4), (2.3, 1.5, 2.2))); v.put(v.ell((s * 3.5, 1.2, 5.2), (2.1, 1.3, 1.4)), [0xffb52a, 0xffe88a, 0xffffff], .2, glow=1.); dye(v, v.ell((s * 6.9, .6, .4), (1.3, 3.2, 1.9)), ([0x561814, 0x7c281c, 0xa8402a], {})); dye(v, v.cap((s * 4.6, -2.0, 5.2), (s * 5.4, -6.4, 4.2), 1.1, .8), ([0x7c281c, 0xa8402a, 0xcc6440], {}))
    dye(v, v.cap((0, 2.8, 6.6), (0, -1.2, 7.8), 1.3, 2.2), ([0x7c281c, 0xa8402a, 0xcc6440, 0xe08458], dict(bias=.10, gloss=.3))); m = (abs(v.X) < 4.8 - .12 * (v.Y + 5) ** 2) & (abs(v.Y + 5.2) < 2.5) & (v.Z > 2.6); v.cut(m); v.put((abs(v.X) < 4.8) & (abs(v.Y + 5.2) < 2.5) & (abs(v.Z - 2.6) < 1.1), [0xd8600c, 0xffa82a, 0xffe070], .3, glow=.9)
    for x, n in ((-3, 1.5), (-1, 1.2), (1, 1.2), (3, 1.5)): v.put(v.box(x - .8, x + .8, -2.8 - n, -2.3, 4.2, 6.6), WHITE[1:4])
    for s in (-1, 1): dye(v, v.cap((s * 3.9, -7.6, 5.8), (s * 4.5, -3.8, 7.), 1.1, .5), (WHITE[1:], dict(bias=.1)))
    for x in range(-5, 6, 2): dye(v, v.cap((x, -7.8, 5.6 - abs(x) * .3), (x * .8, -12.6 + abs(x) * .4, 6.4 - abs(x) * .3), .9, .5), ([0x2b2622, 0x433c36, 0x635a50, 0x877c6e], dict(bias=.08)))
    HORSE = [0x0f0c11, 0x191419, 0x262028, 0x383038, 0x4e454b]; dye(v, v.rod(5.4, 8.6, 7.6, 7.3), (HORSE, dict(bias=.06, blot=.05))); dye(v, v.ell((0, 9.6, -.8), (5.8, 4.2, 5.2)) & (v.Y > 7.6), (HORSE, dict(bias=.10, blot=.05))); dye(v, v.rod(5.2, 6.4, 7.9, 7.9), (GILT[:4], dict(bias=.04, gloss=.4))); dye(v, v.ell((0, 7.6, 7.2), (1.7, 1.7, 1.2)), (GILT[1:], dict(bias=.10, gloss=.6)))
    for s in (-1, 1): dye(v, (((v.X - s * 10) / 3.8) ** 2 + ((v.Y - 7.8 - .06 * abs(v.X)) / 1.9) ** 2 < 1) & (abs(v.Z + 1.5) < 1.1), (HORSE[1:], dict(bias=.14, blot=.06)))
    return v
def medal(cols, n):
    """몰이 의뢰의 징: 동, 은, 금. 매듭 끈의 빛깔도 다르다"""
    v = grid(12, 13, 6, 210 + n); R = (RED, NAVY + [0x94a8dc], VIOLET)[n - 1]; [dye(v, v.cap((s * 4.4, 5, 0), (s * 1.6, 10.6, 0), 1.0), (R[1:], {})) for s in (-1, 1)]; dye(v, v.ell((0, 11, 0), (3.0, 1.6, 1.8)), (R[1:], dict(bias=.1))); bell(v, cols, 0, -2.6, 9.6, 0)
    for k in range(8 if n > 1 else 0): a = k * .7854; x, y = np.sin(a) * 8.3, np.cos(a) * 8.3 - 2.6; dye(v, v.ell((x, y, 1.4), (1.0, 1.0, .9)), (cols[3:], dict(bias=.15, gloss=.6)))
    if n == 3: v.put(v.ell((0, -2.6, 2.7), (1.7, 1.7, 1.1)), [0xffdf70, 0xfff6c8], .3, glow=.5)
    return v
icon('g-1', (.2, .1, 0))(lambda: medal(BRONZE, 1)); icon('g-2', (.2, .1, 0))(lambda: medal(SILVER, 2)); icon('g-3', (.2, .1, 0), halo=.5)(lambda: medal(GILT, 3))
# ---- 2장 대숲마을의 일감
EARTH = [0x17110d, 0x2a2019, 0x413327, 0x5b4936, 0x77614a, 0x957e60]; PITH = [0xb89a70, 0xd8bf94, 0xeeddb8, 0xfbf2da]; BUD = [0x6a2038, 0x94304e, 0xbc4a66]; EDGE = [0x6a7288, 0x9aa6bc, 0xd0d9e8, 0xf4f8ff]; HIDE = [0x1a1410, 0x2c231b, 0x43362a, 0x5c4b3a, 0x77634e]; WEAVE = [0x7a5c22, 0xa8863a, 0xcfae56, 0xe8cd7c, 0xf8e8ac]; CULM = [0x1f4a22, 0x2f6a2c, 0x468a38, 0x66aa4a, 0x94cc6c]; SHEATH = [0x3a2213, 0x5a371f, 0x7c5030, 0x9f6f44, 0xc2945f]
def culm(v, a, b, r, cols=CULM, gap=6.5, at=.4, **k):
    """대나무 한 도막: 마디마다 테를 두른다"""
    a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); u = (b - a) / L; t = (v.X - a[0]) * u[0] + (v.Y - a[1]) * u[1] + (v.Z - a[2]) * u[2]; d = np.sqrt(np.maximum(0, (v.X - a[0]) ** 2 + (v.Y - a[1]) ** 2 + (v.Z - a[2]) ** 2 - t ** 2)); q = ((t / gap + at) % 1) * gap; node = q < .9; m = (t > 0) & (t < L) & (d < r + .55 * node); dye(v, m, (cols, dict(bias=.05, blot=.05, gloss=.35, **k))); v.nudge(m & (q > .9) & (q < 1.9), -2); v.tint(m & node, cols[3:], grain=.3); return m
def leafy(v, x, y, z, a, long=6., cols=CULM[2:]):
    """댓잎 하나"""
    c, s = np.cos(a), np.sin(a); X, Y = (v.X - x) * c + (v.Y - y) * s, -(v.X - x) * s + (v.Y - y) * c; m = (X > 0) & (X < long) & (abs(Y) < 1.5 * np.sin(np.clip(X / long, 0, 1) * np.pi) ** .6) & (abs(v.Z - z) < .8); dye(v, m, (cols, dict(bias=.06, blot=.08))); v.nudge(m & (abs(Y) < .5), 1); return m
@icon('q-root', (.20, .12, 0), halo=.35)
def root():
    """어미 뿌리의 발톱: 마디진 뿌리가 땅을 움켜쥔다. 끝은 쇠"""
    v = grid(13, 13, 8, 221)
    for pts, r0, r1, z, tip in (([(7.0, -11.5), (9.2, -4), (6.0, 4.2), (-1.4, 7.6), (-7.4, 4.2), (-8.8, -2.2)], 4.9, 2.8, 0, (-7.2, -10.6)), ([(9.4, -11.5), (11, -6), (9.6, -.4), (5, 1.4), (2.4, -2.4)], 2.4, 1.3, 3.4, (2.0, -7.6)), ([(4, -11.8), (.4, -7.4), (-3.6, -6.8), (-5, -9)], 2.0, 1.2, 4.0, (-4.6, -12.4))):
        P = [(x, y, z + 1.2 * np.sin(i * 1.4)) for i, (x, y) in enumerate(pts)]; m = v.line(P, r0, r1); dye(v, m, (EARTH[:5], dict(bias=.06, blot=.20))); Q = np.array(P); t = np.linspace(0, 1, 40); S = np.stack([np.interp(t, np.linspace(0, 1, len(Q)), Q[:, i]) for i in range(3)], 1); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(S, axis=0), axis=1))]; D = np.stack([v.X, v.Y, v.Z], -1)[..., None, :] - S; i = np.linalg.norm(D, axis=-1).argmin(-1); g = (L[i] % 4.2) < .95; v.tint(m & g, EARTH[5:] + PITH[:1], grain=.3); v.nudge(m & g, 1); e = Q[-1]; dye(v, v.cap(tuple(e), (tip[0], tip[1], e[2] + .8), r1 + .5, .4), (IRON[1:], dict(bias=.06, blot=.05, gloss=.5))); v.put(v.ell((tip[0], tip[1] + .6, e[2] + 1), (.9, 1.5, .9)), [0xf4f8ff, 0xffffff], .2, glow=.6)
    for x, y, z in ((8.6, .6, 3.6), (1.8, 8.4, 3.6), (-7.4, 6.8, 1.6), (10.6, -6.6, 5.2)): dye(v, v.cap((x, y, z), (x + .8, y + 1.9, z + 1.4), 1.3, .4), (BUD, dict(bias=.10)))
    return v
@icon('q-trace', (.72, .52, 0))
def shoe():
    """길손의 짚신 한 짝"""
    v = grid(13, 7, 8, 222); X, Y, Z = v.X, v.Y, v.Z; w = np.interp(X, [-12, -9, 0, 7, 12], [1.5, 4.4, 4.9, 5.6, 1.6]); inn = abs(Z) < w; a = np.arctan2(Z, X)
    sole = inn & (Y > -5) & (Y < -2.6) & (abs(X) < 12); dye(v, sole, (STRAW, dict(bias=.02, blot=.06))); v.nudge(sole & (np.floor((X + abs(Z) * .5) / 1.3) % 2 < 1), -1); rim = (abs(abs(Z) - w + .8) < 1.3) & (abs(X) < 11.4) & (Y > -3) & (Y < np.interp(X, [-12, -8, -4, 3, 12], [1.6, 1.2, -1.0, -.8, -1.8])); dye(v, rim, (STRAW[1:], dict(bias=.06, blot=.05))); v.nudge(rim & (np.floor((X + Y) * .9) % 2 < 1), -1)
    heel = (X < -8.2) & (X > -11.6) & (abs(Z) < 4.0) & (Y > -3) & (Y < 3.4 - .12 * Z ** 2); dye(v, heel, (STRAW[1:], dict(bias=.08))); v.nudge(heel & (np.floor(Z * .9 + Y) % 2 < 1), -1); dye(v, v.cap((-10.4, 2.6, 0), (-12.6, 4.8, 0), 1.0, .7), (RED[1:4], {}))
    for k in range(-4, 5): dye(v, v.line([(2.0 - abs(k) * .5, 2.3 - .09 * k * k, k * 1.05), (6.4, 1.2 - .06 * k * k, k * .9), (11.4, -2.6, k * .28)], .62, .55), (STRAW[2:] if k % 2 else STRAW[1:4], dict(bias=.08)))
    dye(v, v.line([(1.2, -1.2, -5.0), (1.9, 1.7, -3.2), (2.2, 2.6, 0), (1.9, 1.7, 3.2), (1.2, -1.2, 5.0)], 1.0, 1.0), (STRAW[1:], dict(bias=.10))); dye(v, v.ell((2.2, 3.0, 0), (1.3, 1.2, 1.5)), (RED[1:], dict(bias=.06))); return v
@icon('q-mask', (.18, .14, 0), halo=.5)
def mask():
    """길손의 탈: 패랭이를 쓴 사람의 얼굴 절반이 깨지고 그 속에서 짐승이 본다"""
    v = grid(14, 14, 9, 223); X, Y, Z = v.X, v.Y, v.Z; fur = v.ell((0, -3.0, -1.4), (8.2, 9.0, 6.6), 2.2); dye(v, fur, (HIDE, dict(bias=.02, blot=.22))); v.nudge(fur & ((np.floor(X * .9 + Y * .6) + np.floor(Y * .8)) % 3 < 1), 1); dye(v, v.cap((3.6, -6.4, 4.2), (3.0, -8.0, 7.6), 3.0, 1.7), (HIDE[1:], dict(bias=.10, blot=.14))); dye(v, v.ell((2.8, -6.9, 9.0), (1.5, 1.1, .9)), (HIDE[:2], dict(gloss=.6)))
    crack = X < .7 + 1.5 * np.sin(Y * 1.15) + .7 * np.sign(np.sin(Y * 2.3)); face = v.ell((0, -3.0, -.4), (8.7, 9.6, 7.4), 2.3) & ~v.ell((0, -3.0, -1.4), (7.4, 8.6, 6.4), 2.2) & (Z > .2) & crack; dye(v, face, (PALE, dict(bias=.10, blot=.07, gloss=.25))); v.tint(face & (X > .7 + 1.5 * np.sin(Y * 1.15) + .7 * np.sign(np.sin(Y * 2.3)) - 1.5), [0x6a4422, 0x8c6032], grain=.4)
    front(v, crack & (abs(Y + 1.0 + .10 * (X + 4) ** 2 * .3) < .8) & (abs(X + 4.3) < 2.3), 0x24160f); front(v, crack & (abs(Y - 1.7 - .05 * (X + 4)) < .8) & (abs(X + 4.3) < 2.6), 0x3a2416); dye(v, v.cap((-.6, .2, 6.6), (-.8, -4.2, 8.2), 1.0, 1.5) & crack, (PALE[1:], dict(bias=.14))); front(v, crack & (abs(Y + 7.6 - .06 * (X + 1) ** 2) < .75) & (abs(X + 2.4) < 2.6), 0x7a1f1a)
    v.cut(v.ell((4.3, -1.3, 6.2), (2.5, 1.7, 2.4)) & ~crack); v.put(v.cap((2.7, -2.0, 4.3), (6.1, -.3, 3.3), 1.3, .9) & ~crack, [0xe8f4ff, 0xffffff], .2, glow=1.); dye(v, v.cap((1.6, .6, 5.6), (7.2, 2.6, 3.0), 1.3, 1.0) & ~crack, (HIDE[:3], {}))
    for x, n in ((2.4, 2.2), (5.0, 2.7)): dye(v, v.cap((x, -9.0, 6.4 - .2 * x), (x + .2, -9.0 - n, 7.0 - .2 * x), .95, .3), (BONE[2:], dict(bias=.1)))
    brim = v.rod(4.2, 5.6, 13.0, 12.6); dye(v, brim, (WEAVE, dict(bias=.04, blot=.05))); v.nudge(brim & (np.floor(np.hypot(X, Z) * .9) % 2 < 1), -1); cone = v.rod(5.4, 11.0, 7.2, 5.6); dye(v, cone, (WEAVE, dict(bias=.08, blot=.05))); v.nudge(cone & ((np.floor(Y * .9) + np.floor(np.arctan2(X, Z) * 5)) % 2 < 1), -1); dye(v, v.rod(5.4, 7.2, 7.6, 7.5), (BLACK[:3], {}))
    for x, z in ((-6.2, 5.0), (4.6, 6.4)): bulb(v, (x, 8.6, z), 2.7, WHITE[1:], bias=.14, blot=.05)
    return v
@icon('q-shoot', (.24, .10, 0))
def shoots():
    """갓 뽑은 죽순 둘"""
    v = grid(12, 13, 8, 224)
    for x, y, z, s, k in ((4.6, -1.6, -2.4, .84, -.26), (-3.0, -.4, 1.6, 1.08, .16)):
        c, n = np.cos(k), np.sin(k); X, Y, Z = ((v.X - x) * c + (v.Y - y) * n) / s, (-(v.X - x) * n + (v.Y - y) * c) / s, (v.Z - z) / s; R = np.interp(Y, [-10.5, -8.5, -4, 3, 8, 11], [3.4, 5.2, 5.6, 4.1, 2.0, .3]); r = np.hypot(X, Z); a = np.arctan2(X, Z); m = (r < R) & (Y > -10.5) & (Y < 11); q = (Y + 1.5 * np.cos(a * 1.5 + np.floor((Y + 20) / 3.4) * 2.1) + 20) % 3.4; dye(v, m, (SHEATH, dict(bias=.04, blot=.08))); v.nudge(m & (q < .8), -2); v.nudge(m & (q > 2.7), 1); v.tint(m & (Y < -8.2), PITH[1:], grain=.3); v.tint(m & (Y < -8.2) & (np.floor(a * 4) % 3 < 1), BUD[1:], grain=.2)
        for i, h in enumerate((3.4, 6.4, 8.8)): b = i * 2.3 + .7; rr = float(np.interp(h, [-10.5, -4, 3, 8, 11], [3.4, 5.6, 4.1, 2.0, .3])); f = ((X - np.sin(b) * rr * 1.02) ** 2 + (Z - abs(np.cos(b)) * rr * 1.02) ** 2 < 1.1) & (Y > h - .6) & (Y < h + 2.9); dye(v, f, (CULM[2:], dict(bias=.08)))
    return v
@icon('q-basket', (.44, .12, .05), halo=.3)
def disguise():
    """너구리가 둔갑한 소쿠리: 짜인 틈으로 눈이 번득이고 꼬리를 못 감췄다"""
    v = grid(14, 11, 11, 225); d = np.hypot(v.X + 1.5, v.Z); a = np.arctan2(v.X + 1.5, v.Z); m = (d < np.interp(v.Y, [-9, -7, 2, 3.4], [5.6, 7.4, 10.8, 11.2])) & (v.Y > -9) & (v.Y < 3.4); dye(v, m, (WEAVE, dict(bias=.02, blot=.05))); v.nudge(m & ((np.floor(v.Y / 1.9) + np.floor(a * 7)) % 2 < 1), -1); v.nudge(m & (abs(((v.Y + 30) / 1.9) % 1 - .5) > .36), -1)
    rim = np.hypot(d - 11.0, v.Y - 3.4) < 1.6; dye(v, rim, (WEAVE[1:], dict(bias=.08))); v.nudge(rim & (np.floor(a * 9 + v.Y) % 2 < 1), -2); v.cut((d < 9.4) & (v.Y > .4)); lid = (d < 9.5) & (v.Y > .0) & (v.Y < 1.3); dye(v, lid, (HIDE[:3], dict(bias=-.04, blot=.14)))
    for s in (-1, 1): v.put(v.cap((-1.5 + s * 2.9, -2.6, 9.0), (-1.5 + s * 5.9, -1.0, 7.9), 1.15, .7), [0xe8f4ff, 0xffffff], .2, glow=1.); v.put(v.cap((-1.5 + s * 2.3, -.5, 9.6), (-1.5 + s * 6.0, 1.0, 8.4), .8, .6), [0x3a2a10, 0x59421a], .3)
    t = v.line([(7.2, -3.4, -1), (11.0, -5.4, 1.4), (12.2, -1.6, 2.6), (11.0, 3.4, 3.2)], 1.9, 2.5); dye(v, t, (HIDE[1:], dict(bias=.08, blot=.22))); v.nudge(t & ((np.floor(v.X + v.Y * .7)) % 3 < 1), 1); dye(v, v.ell((10.6, 5.0, 3.3), (2.0, 2.5, 2.0)), (HIDE[:2], dict(blot=.1))); return v
@icon('q-tube', (.34, .18, .10))
def rice_tube():
    """대통밥"""
    v = grid(10, 13, 8, 226); m = culm(v, (0, -11.5, 0), (0, 5.6, 0), 6.0, gap=8.6, at=.24); d = np.hypot(v.X, v.Z); v.cut((d < 4.6) & (v.Y > 1.0)); v.tint(m & (v.Y > 4.2), PITH[1:], grain=.3); v.tint((d < 6) & (d > 4.4) & (v.Y > 3.4), PITH[1:], grain=.3)
    top = (v.X ** 2 + v.Z ** 2) / 4.6 ** 2 + ((v.Y - 3.6) / 4.4) ** 2 < 1; r = nd.gaussian_filter(v.rough, .9); r = (r - r.mean()) / r.std(); dye(v, top & (v.Y > 2), (WHITE[1:], dict(bias=.10, blot=.10))); v.nudge(top & (r > .6), -1)
    for x, z, c in ((-1.8, 2.4, 0xb3452c), (1.6, 2.0, 0x6a3a1c), (.2, -1.4, 0xb3452c), (2.6, -.8, 0xe0b23a), (-2.6, -.6, 0x3c2a1c)): y = 3.6 + 4.4 * np.sqrt(max(0, 1 - (x * x + z * z) / 21)); v.put(v.ell((x, y, z), (1.2, .9, 1.2)), c)
    dye(v, v.rod(-1.4, .6, 6.9, 6.9), (STRAW[1:], dict(bias=.04))); v.nudge((abs(v.Y + .4) < 1.0) & (d > 5.9) & (np.floor(np.arctan2(v.X, v.Z) * 6 + v.Y * .8) % 2 < 1), -2); dye(v, v.ell((0, -.4, 7.0), (2.0, 1.6, 1.2)), (STRAW[2:], {})); leafy(v, 1.4, -1, 7.2, -.75, 7.2); leafy(v, -1.2, -1.2, 7.2, 3.95, 6.4); return v
@icon('q-twin', (.14, .10, 0), halo=.7)
def twins():
    """낮에는 둘, 밤에는 하나가 되는 대"""
    v = grid(13, 15, 7, 227); r = np.hypot(v.X + .2, v.Y - 6.2); moon = (r < 7.6) & (abs(v.Z + 4.4) < 1.2); v.put(moon, [0xb9c9e8, 0xd9e4f8, 0xf2f7ff], .3, glow=.45); v.put(moon & (r > 6.3), [0x9fb4de, 0xc2d1f0], .3, glow=.3); blue = [0x143c30, 0x1f5a46, 0x31805f, 0x52a682, 0x9ad8b8]
    culm(v, (-9.6, -14, 0), (-.7, .6, 0), 1.9, blue, 5.6, .3); culm(v, (9.6, -14, 0), (.7, .6, 0), 1.9, blue, 5.6, .55); culm(v, (0, .2, 0), (0, 14.4, 0), 2.3, blue, 5.4, .2); dye(v, v.rod(-.6, 1.2, 3.1, 3.1), (WHITE[1:], dict(bias=.10))); v.put(v.ell((0, .3, 2.9), (1.1, 1.1, 1.0)), [0xf4f8ff, 0xffffff], .2, glow=.9)
    for x, y, a, n in ((1.8, 9.2, .35, 6.4), (1.8, 9.2, -.35, 5), (-1.8, 6.2, 2.8, 6.0), (-1.8, 6.2, 3.5, 4.6), (-7.0, -9.0, 2.7, 4.6), (7.0, -9.0, .45, 4.6)): leafy(v, x, y, 1.8, a, n, blue[2:])
    return v
@icon('q-axe', (.24, .10, .22))
def axe():
    """쇠도끼"""
    v = grid(12, 13, 4, 228); X, Y, Z = v.X, v.Y, v.Z; dye(v, v.cap((1.6, -13, 0), (.6, 11.6, 0), 1.7, 1.5), (WOOD, dict(blot=.14))); dye(v, (np.hypot(X - 1.5, Z) < 2.1) & (Y > -12.6) & (Y < -8.4), (STRAW[1:4], dict(bias=.04))); v.nudge((Y > -12.6) & (Y < -8.4) & (np.floor(Y * .9) % 2 < 1) & (np.hypot(X - 1.5, Z) < 2.2), -1)
    t = np.clip((3.8 - X) / 13.0, 0, 1); top, bot = 10.0 + 2.2 * t ** 2, 3.6 - 6.0 * t ** 1.7; head = (X < 3.8) & (X > -10.6 + .035 * (Y - 5) ** 2) & (Y < top) & (Y > bot) & (abs(Z) < 3.0 - 2.4 * t ** .8); dye(v, head, (BLACK[1:] + IRON[3:4], dict(bias=.06, blot=.14, gloss=.35))); edge = head & (X < -8.0 + .035 * (Y - 5) ** 2); v.tint(edge, IRON[3:], grain=.3); v.tint(head & (X > 1.4) & (Y > 6.6), RUST[1:3], grain=.6); return v
@icon('q-lath', (.30, .16, -.5))
def laths():
    """댓살 한 묶음"""
    v = grid(9, 14, 7, 229); g = np.random.default_rng(3)
    for i in range(19):
        a = i * 2.4; r = 1.15 * np.sqrt(i); x, z = np.sin(a) * r, np.cos(a) * r * .85; h = 12.6 - 1.5 * g.random(); m = (abs(v.X - x * (1 + .05 * abs(v.Y))) < .95) & (abs(v.Z - z * (1 + .05 * abs(v.Y))) < .8) & (v.Y > -h) & (v.Y < h); dye(v, m, ((CULM[2:] if i % 3 == 0 else PITH if i % 3 == 1 else WEAVE[1:]), dict(bias=.07 * (i % 3 - 1), blot=.05)))
    for y in (-4.4, 4.4): dye(v, (np.hypot(v.X, v.Z * 1.1) < 5.9) & (abs(v.Y - y) < 1.1), (RED[1:4], dict(bias=.05)))
    return v
@icon('q-stilt', (.22, .30, 0))
def stilts():
    """죽마"""
    v = grid(11, 15, 6, 230)
    for s, R in ((-1, RED), (1, NAVY)):
        x = s * 5.4; z = -s * .8; culm(v, (x, -15, z), (x + s * .9, 14.6, z), 1.35, CULM, 6.6, .2 + .2 * (s > 0)); dye(v, v.box(x - 2.2, x + 2.2, -7.2, -5.4, z - .2, z + 6.4), (WOOD, dict(bias=.08, blot=.10))); dye(v, v.cap((x, -11.0, z + .8), (x, -7.0, z + 5.0), .95), (WOOD[:4], {}))
        for y in (-4.4, -8.6): m = (np.hypot(v.X - x, v.Z - z) < 2.35) & (abs(v.Y - y) < 1.0); dye(v, m, (STRAW[1:], {})); v.nudge(m & (np.floor(v.Y * .9 + np.arctan2(v.X - x, v.Z - z)) % 2 < 1), -1)
        h = (np.hypot(v.X - x - s * .7, v.Z - z) < 2.05) & (v.Y > 7.2) & (v.Y < 11.4); dye(v, h, (R[1:], dict(bias=.04))); v.nudge(h & (np.floor(v.Y * .8 + np.arctan2(v.X - x, v.Z - z) * .6) % 2 < 1), -1); dye(v, v.cap((x + s * 2.0, 8.0, z), (x + s * 4.4, 4.4, z + .6), .7, 1.1), (R[1:], dict(bias=.06)))
    return v
@icon('i-exp', (.35, .30, 0))
def bead():
    """경험치: 속에서 빛이 도는 구슬"""
    v = grid(10, 11, 9, 231); d = np.sqrt((v.X / 8.6) ** 2 + (v.Y / 8.6) ** 2 + (v.Z / 8.6) ** 2); m = d < 1; a = np.arctan2(v.X + .4 * v.Z, v.Y); flow = .5 + .5 * np.sin(a * 2 + v.Y * .42 + v.X * .25)
    from things import shade
    shade(v, m, [0x4d5a14, 0x6f8a1c, 0x98b62a, 0xc6dc48, 0xecf58c, 0xffffd8], .20 + .34 * flow + .30 * (v.Y / 8.6 * .6 - v.X / 8.6 * .4 + v.Z / 8.6 * .3), grain=.08, gloss=.8, glow=.3); v.put(v.ell((-3.4, 4.2, 6.2), (1.9, 1.5, 1.6)), [0xffffff], glow=.5); v.put(v.ell((4.6, -4.4, 5.6), (1.1, .9, 1.2)), [0xf4ffb8], glow=.4); return v
@icon('m-quest', (.3, .2, -.14))
def scroll():
    """펼친 두루마리와 붉은 도장"""
    v = grid(13, 12, 6, 213); wave = 1.1 * np.sin(v.X * .42); m = (abs(v.X) < 8.6) & (abs(v.Y) < 7.4) & (abs(v.Z - wave) < 1.05); dye(v, m, (PAPER[1:], dict(bias=.10, blot=.08)))
    for x0, x1, y in ((-5.6, 2.2, 4.4), (-5.6, 5.2, 1.6), (-5.6, 3.4, -1.2), (-5.6, .6, -4.)): v.tint(m & (v.X > x0) & (v.X < x1) & (abs(v.Y - y) < .6) & (v.Z > wave), INK)
    v.tint(m & (abs(v.X - 4.6) < 1.9) & (abs(v.Y + 3.9) < 1.9) & (v.Z > wave), RED[2:4], grain=.3)
    for s in (-1, 1): w = v.rod(-8.6, 8.6, 2.5, 2.5, c=(s * 9.6, .4 * s)); dye(v, w, (PAPER, dict(bias=.04, blot=.08))); dye(v, v.rod(-11, 11, 1.35, 1.35, c=(s * 9.6, .4 * s)), (WOOD[:4], {})); [dye(v, v.ell((s * 9.6, t * 10.6, .4 * s), (1.9, 1.4, 1.9)), (GOLD[1:], dict(bias=.05))) for t in (-1, 1)]
    return v
if __name__ == '__main__':
    mine = [n for n in _ALL if n[:2] in ('q-', 'g-') or n in ('m-quest', 'i-exp')]; a = sys.argv[1:]; out = a.pop() if a and '/' in a[-1] else OUT; make(a or mine, out)
