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
