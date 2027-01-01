"""떨어지는 것: 엽전, 물약, 주문서, 강화 부적, 장비 보따리, 장신구 상자. 그림은 지금 게임의 아이콘(rpg/img/i-*.png)을 따라 빚는다.
한눈에 알아보게 실제보다 크게 만든다(엽전 하나가 28cm). 가운데가 x=0, z=0 이고 바닥이 y=0."""
import numpy as np
from vox import Vox
U = .025
GOLD = [0x8a5a1c, 0xb57c24, 0xd9a232, 0xf0c04a, 0xfbd970]; PAPER = [0xa98a5e, 0xc9ab7c, 0xe2c99c, 0xf1e0ba]; CORK = [0x7a4f2c, 0x9c6a3c, 0xbf8a54]
RED = [0x6e1420, 0x96202a, 0xc0302f, 0xdc4a3c]; GREEN = [0x3a5a24, 0x557a30, 0x74983c]; BLUE = [0x1f4f8f, 0x2d72bf, 0x4b98dd]; TALIS = [0xc79a2c, 0xe6bd44, 0xf6d868, 0xffe98e]

def disc(v, cx, cy, z, R=5.5, tilt=0., cols=GOLD):
    """네모 구멍이 뚫린 엽전. 테두리는 한 칸 도톰하고 구멍 둘레에도 턱이 있다. 글자 자리 넷은 도드라진 점"""
    X = v.X - cx; Y = v.Y - cy; d = np.hypot(X, Y); Z = v.Z - z - tilt * X; hole = np.maximum(abs(X), abs(Y)); ring = d < R
    v.put(ring & (hole > 1.5) & (abs(Z) < 1), cols[1:4], .5); v.put(ring & (d > R - 1.25) & (abs(Z) < 1.5), cols[3:], .3, gloss=.6); v.put(ring & (hole > 1.5) & (hole < 2.5) & (abs(Z) < 1.5), cols[2:4], .3, gloss=.5)
    for a, b in ((0, 1), (0, -1), (1, 0), (-1, 0)): v.put((abs(X - a * 3.4) < .6) & (abs(Y - b * 3.4) < .6) & (abs(Z) < 1.5), cols[0])
def coin():
    v = Vox((-7, 0, -3), (7, 13, 3), 3); disc(v, 0, 6, 0); return v
def coins():
    """붉은 끈에 꿴 엽전 꾸러미"""
    v = Vox((-12, 0, -7), (12, 21, 7), 5)
    for cx, cy, z, k in ((-4.5, 5.8, -3.2, .06), (4.6, 5.8, -1.2, -.06), (.2, 6.4, 2.2, .0)): disc(v, cx, cy, z, 5.5, k)
    c = RED[1:]; v.put(v.line([(-3, 11.5, -2.5), (-1, 15.5, -.5), (0, 16.5, .6)], .9), c); v.put(v.line([(3, 11.5, -1), (1, 15.5, 0), (0, 16.5, .6)], .9), c); v.put(v.line([(0, 9, 3.6), (0, 13, 3.0), (0, 16.5, 1)], .9), c)
    v.put(v.ell((0, 16.8, .8), (1.9, 1.6, 1.6)), RED[2:]); v.put(v.line([(0, 17, .8), (3.4, 19.4, .8), (4.6, 17.4, .8), (1, 16.6, .8)], .8), c); v.put(v.line([(0, 17, .8), (-3.4, 19.4, .8), (-4.6, 17.4, .8), (-1, 16.6, .8)], .8), c)
    return v
def potion():
    """빨간 호리병"""
    v = Vox((-7, 0, -7), (7, 19, 7), 7); v.clay(v.lathe([(0, 3.2, 3.2), (1.2, 4.7, 4.7), (4.4, 5.9, 5.9), (7.4, 4.9, 4.9), (9.2, 2.7, 2.7), (10.2, 2.5, 2.5), (12, 3.6, 3.6), (14, 3.1, 3.1), (15.4, 1.7, 1.7)]), RED + [0xf0705a], .06, 1.1, gloss=.9)
    v.put(v.rod(15.2, 18, 1.5, 1.8), CORK); v.put(v.rod(8.6, 10.4, 3.3, 3.1), [0xd9a94a, 0xf0cc70], .5); v.put(v.ell((0, 9.4, 3.4), (1.4, 1.3, .9)), 0xf6e2a8); v.put(v.line([(0, 9, 3.6), (1.3, 6, 5.4), (1.5, 4.4, 5.9)], .7), [0xd9a94a, 0xf0cc70])
    for x, y in ((-3, 6.5), (-3, 7.5), (-2, 7.5), (-2, 13.5)): v.front(x + .5, y, 0xffd6c8, gloss=.9)
    return v
def haste():
    """초록 물약: 둥근 유리병"""
    v = Vox((-8, 0, -8), (8, 19, 8), 9); ball = v.ell((0, 6.2, 0), (6.4, 6.2, 6.4)) & (v.Y > 0); v.clay(ball, [0x9fc4b8, 0xbcdcd0, 0xdcf2ea], .05, .8, gloss=.9); liquid = ball & (v.Y < 8.6); v.clay(liquid, [0x2f7a24, 0x49a22e, 0x6ccc3c, 0xa2ec5c], .1, 1., gloss=.9); v.g[liquid & v.on] = .22
    v.put(v.rod(11.4, 14, 2.1, 2.3), [0xbcdcd0, 0xdcf2ea], gloss=.8); v.put(v.rod(13.6, 15, 2.9, 2.9), [0xb98a3c, 0xe0b45a]); v.put(v.rod(15, 18, 2.0, 2.3), CORK)
    v.put(v.ell((2.4, 12.8, 2.0), (1.6, 1.2, 1.2)), [0xd9a94a, 0xf0cc70]); v.put(v.line([(2.4, 12.6, 2.4), (4, 10, 4.2)], .7), [0xd9a94a, 0xf0cc70])
    for x, y in ((-4, 9.5), (-3, 9.5), (-4, 8.5), (-3, 10.5)): v.front(x + .5, y, 0xf6fffa, gloss=.9)
    for x, y in ((1, 4.5), (-2, 3.5), (3, 6.5)): v.front(x + .5, y, 0xd6ff9a, glow=.3)
    return v
def scroll(cols, seal):
    """말아서 끈으로 묶은 주문서. 비스듬히 선다"""
    v = Vox((-9, 0, -6), (9, 20, 6), 11); a, b = np.array([-4.2, 3.2, 0]), np.array([4.2, 15.8, 0]); d = (b - a) / np.linalg.norm(b - a); q = (v.X - a[0]) * d[0] + (v.Y - a[1]) * d[1]; L = np.linalg.norm(b - a); r = np.sqrt((v.X - a[0] - q * d[0]) ** 2 + (v.Y - a[1] - q * d[1]) ** 2 + v.Z ** 2)
    roll = (q > -1) & (q < L + 1) & (r < 3.7); v.clay(roll, PAPER, .08, 1.1, .18); v.put(roll & ((q < 0) | (q > L)) & (abs(r - 2.1) < .55), 0x8a6a42); v.put(roll & ((q < 0) | (q > L)) & (r < .9), 0x6e5232); v.put((q > -1) & (q < L + 1) & (r < 4.4) & (v.Z > 1.2) & ((v.X - v.Y * .2) > 1.2), PAPER[2:], .6)
    v.put((abs(q - L * .5) < 1.1) & (r < 4.5), cols, .5); v.put(v.ell((.6, 9.4, 4.4), (1.8, 1.6, 1.4)), cols[1:]); v.put(v.line([(.6, 9.4, 4.6), (3.6, 7, 4.6), (4.4, 4.6, 4.2)], .8, 1.1), cols); v.put(v.line([(.6, 9.4, 4.6), (-1.2, 6.6, 4.8), (-1.6, 4.4, 4.4)], .8, 1.1), cols)
    for x, y in seal: v.front(x + .5, y + .5, cols[-1], glow=.25 if cols is BLUE else 0)
    return v
def ret(): return scroll(GREEN, ((2, 13), (3, 13), (3, 14), (4, 13)))
def tele(): return scroll(BLUE, ((2, 13), (3, 14), (4, 13), (3, 12), (3, 13)))
SWORD = ('....##', '...##.', '#.##..', '.##...', '#.#...', '......'); SHIELD = ('######', '######', '######', '.####.', '..##..', '......')
def paper(rows, cols):
    """강화 부적: 조금 휜 노란 종이에 붉은 검 또는 푸른 방패"""
    v = Vox((-8, 0, -5), (8, 19, 5), 13); bend = 1.2 * np.sin(v.Y / 18 * 3.14 * 1.3 - .6) + .05 * v.X; on = (abs(v.X) < 6.5) & (v.Y < 18) & (v.Y > 0) & (abs(v.Z - bend) < 1.05); v.put(on, TALIS[1:], .3, glow=.06); v.put(on & ((abs(v.X) > 5.5) | (v.Y < 1) | (v.Y > 17)), TALIS[:2], .4)
    for s in (1, -1):
        for x, y in ((-4, 15), (3, 15), (-4, 2), (3, 2)): v.put(on & (abs(v.X - x - .5) < .6) & (abs(v.Y - y - .5) < .6), 0xb0721e)
    k = 1.5
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch == '#': m = on & (abs(v.X - (i - 2.5) * k) < k / 2 + .01) & (abs(v.Y - (9.6 + (2.5 - j) * k)) < k / 2 + .01); v.put(m, cols, .5)
    return v
def wscroll(): return paper(SWORD, [0xa8201c, 0xd0352a])
def ascroll(): return paper(SHIELD, [0x1f55a8, 0x2f7ad0])
def sack(cols, band, knot, patch):
    """장비를 싼 보따리: 네 귀를 모아 위에서 묶었다"""
    v = Vox((-13, 0, -12), (13, 24, 12), 17); body = v.ell((0, 7.4, 0), (11.2, 9.2, 9.6), 2.7) & (v.Y > 0); v.clay(body, cols, .02, 1.15, .14); a = np.arctan2(v.Z, v.X)
    fold = body & v.shell(body) & (v.Y > 7) & (np.abs(np.sin(a * 4 + v.Y * .10)) < .10 + .016 * (v.Y - 7)); v.nudge(fold, -1.); v.clay(v.lathe([(14.6, 4.6, 4.2), (16.4, 2.7, 2.5), (18, 2.9, 2.7)]), cols, -.02, 1.1); v.put(v.rod(15.8, 17.6, 3.4, 3.4), band)
    for s in (-1, 1): v.clay(v.line([(s * 1.2, 17.6, 0), (s * 5.2, 21.2, s * 1.2), (s * 8.6, 20.2, s * 1.8)], 1.9, 2.3) | v.line([(s * 1, 17, s * -1.2), (s * 5, 15.8, s * -4.2), (s * 6.6, 13.2, s * -5.4)], 1.5, 1.9), cols, .07, 1.2)
    v.clay(v.ell((0, 17.9, 0), (2.9, 2.2, 2.9)), knot, .05, 1.1)
    if patch: m = body & (abs(v.X - 3.5) < 3) & (abs(v.Y - 6.5) < 3) & (v.Z > 4); v.tint(m, patch, grain=.5); v.tint(m & ((abs(v.X - 3.5) > 2) | (abs(v.Y - 6.5) > 2)) & (((v.X + v.Y).astype(int) % 2) == 0), patch[0])
    return v
def sack1(): return sack([0x8f7f68, 0xb3a086, 0xd2c0a2, 0xeadcc2], [0x8a5a34, 0xa8723f], [0xb3a086, 0xd2c0a2, 0xeadcc2], [0x8b6e62, 0xa98878])
def sack2(): return sack([0x23483c, 0x2f6650, 0x458867, 0x6bb088], [0xc08a2c, 0xe2b04a], [0x2f6650, 0x458867, 0x6bb088], None)
def sack3(): return sack([0x2c1c4a, 0x43296c, 0x5e3a94, 0x8255c0], [0x2aa6a0, 0x4ed6c8], [0x43296c, 0x5e3a94, 0x8255c0], None)
def box():
    """장신구 상자: 옻칠한 붉은 함에 금빛 장식"""
    v = Vox((-9, 0, -7), (9, 15, 7), 19); v.clay(v.box(-8, 8, 0, 8, -6, 6), [0x4c1018, 0x6c1a20, 0x8c262a, 0xa8383a], .02, 1., gloss=.8); lid = (v.Y > 8) & (v.Y < 12.4) & (abs(v.X) < 8.6) & (abs(v.Z) < 6.6 - .12 * (v.Y - 8) ** 2); v.clay(lid, [0x5c141c, 0x7e2024, 0xa23032, 0xc24a44], .06, 1., gloss=.8)
    edge = lambda m: v.tint(m, GOLD[2:], grain=.3, gloss=.7); shell = v.on
    for x in (-7.5, 7.5): edge(shell & (abs(v.X - x) < .6) & ((v.Z > 4.9) | (v.Z < -4.9))); edge(shell & (abs(v.X - x) < 1.2) & (v.Y < 2) & ((v.Z > 3.9) | (v.Z < -3.9)))
    v.put((abs(v.Y - 8) < .6) & (abs(v.X) < 9) & (abs(v.Z) < 7), GOLD[1:4], .4, gloss=.6); v.put(v.ell((0, 7.4, 6.2), (2.2, 2.6, 1.2)), GOLD[2:], .3, gloss=.8); v.put(v.box(-.6, .6, 5.6, 7.6, 6.6, 8), 0x4c1018)
    return v
def iron():
    """무쇠 조각: 깨진 솥 조각. 쥐가 물고 있던 것이라 녹이 슬었다"""
    v = Vox((-9, 0, -6), (9, 15, 6), 17); P = np.array([(-7, 3), (-5, 11), (1.4, 13.4), (7, 9.4), (4.4, 6), (6.4, 1.6), (-1.6, .6)]); ins = np.zeros(v.n, bool); d = np.full(v.n, 1e9, np.float32)
    for (x0, y0), (x1, y1) in zip(P, np.roll(P, -1, 0)): ins ^= ((y0 > v.Y) != (y1 > v.Y)) & (v.X < (x1 - x0) * (v.Y - y0) / (y1 - y0 + 1e-9) + x0); ex, ey = x1 - x0, y1 - y0; t = np.clip(((v.X - x0) * ex + (v.Y - y0) * ey) / (ex * ex + ey * ey), 0, 1); d = np.minimum(d, np.hypot(v.X - x0 - t * ex, v.Y - y0 - t * ey))
    m = ins & (abs(v.Z + .03 * (v.X ** 2 + (v.Y - 7) ** 2) - 1) < 1.3); v.clay(m, [0x343644, 0x4a4d5e, 0x656a7e, 0x8a90a4], .06, 1., .12, gloss=.5); v.put(m & (d < 1.4), [0xa5adbf, 0xd2d8e4], .5, gloss=.5); v.put(m & (d > 1.4) & (d < 3.2) & (v.soft > .5), [0x7a3a1e, 0xa8562a, 0xcc7a40], .6); return v
def nut():
    """도토리 셋"""
    v = Vox((-10, 0, -8), (10, 13, 9), 19)
    for x, y, z, k in ((-4, 4.2, -1, -.5), (4.4, 4.2, 0, .6), (0, 4.4, 4, .1)):
        c, n = np.cos(k), np.sin(k); X, Y, Z = (v.X - x) * c + (v.Y - y) * n, -(v.X - x) * n + (v.Y - y) * c, v.Z - z; v.clay(((X / 3.2) ** 2 + ((Y + .6) / 4.2) ** 2 + (Z / 3.2) ** 2 < 1) & (v.Y > 0), [0x8a4418, 0xb8651f, 0xdc8d34, 0xf4b860], .04, 1., .05, gloss=.8); q = (X / 3.9) ** 2 + ((Y - 1.9) / 2.5) ** 2 + (Z / 3.9) ** 2 < 1; v.clay(q & (Y > 1.2), [0x3a2416, 0x5c3a20, 0x80542e, 0xa8743e], .1, 1., .2); v.put((np.hypot(X, Z) < .9) & (Y > 3.6) & (Y < 6), [0x5c3a20, 0x80542e])
    return v
ALL = {n: (globals()[n], U) for n in ('iron', 'nut', 'coin', 'coins', 'potion', 'haste', 'ret', 'tele', 'wscroll', 'ascroll', 'sack1', 'sack2', 'sack3', 'box')}
