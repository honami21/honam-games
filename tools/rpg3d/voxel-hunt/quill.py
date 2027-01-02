"""궁수의 그림을 복셀로 빚는다: 스킬 스물여섯, 우두머리 활 둘. python3 quill.py [이름 …] → rpg3d/voxel/hunt/item/sk-*.webp, w-bow*.webp

빚는 법은 skill.py 와 같다. 이름은 tree.js 의 마디를 따른다: sk-가지, sk-가지-0~2(변형), sk-가지-l(가지 패시브), sk-가지-t(핵심).
가지마다 빛깔이 하나다: 소나기 빗빛, 관통 보랏빛, 부채 주홍, 덫 도깨비불의 풀빛, 매부리 놋빛."""
import sys
from skill import *
from icon import ALL as _ALL, make
RAIN = [0x1f3f96, 0x3a76e0, 0x86b9ff, 0xeef7ff]; PLUM = [0x54188a, 0x9238d2, 0xcb85ff, 0xfaeaff]; EMBER = [0xa63a08, 0xff6f1a, 0xffae48, 0xfff0cf]; MOSS = [0x14702c, 0x35c24e, 0x98f27c, 0xf0ffd6]; BRASS = [0xa8620c, 0xf09c18, 0xffd050, 0xfff6c8]
CLOUD = [0x1a2036, 0x29324f, 0x3e4a70, 0x5c6b97, 0x8493bd]; FLETCH = [0x7c1a1c, 0xb02a26, 0xdc4a38]; PLUME = [0x3b2414, 0x5c3a1e, 0x85572c, 0xb07c42, 0xd8a868]; CREAM = [0xb39a70, 0xd8c298, 0xf0e2c2, 0xfffaec]; RUST = [0x46231a, 0x6a3522, 0x8f4b2a, 0xb36a3a]; STRAW = [0x6c4520, 0x8f6230, 0xb58344, 0xd4a662, 0xecc88a]
def dart(v, x, y, a, long=18., s=1., z=0., wood=WOOD[1:], iron=IRON[2:], fletch=FLETCH, glow=0.):
    """화살 한 대. (x, y) 는 촉의 끝, a 는 나는 쪽(오른쪽이 0, 위가 PI/2)"""
    w = tilt(v, x, y, a - PI / 2, z); m = (np.hypot(w.X, w.Z) < .92 * s) & (w.Y < -3 * s) & (w.Y > -long); dye(w, m, (wood, dict(bias=.06)))
    h = (w.Y <= .2) & (w.Y > -5.2 * s) & (abs(w.X) < np.minimum((.2 - w.Y) * .62, 2.7 * s - np.maximum(0, -w.Y - 3.6 * s) * 1.5)) & (abs(w.Z) < 1.35 * s); dye(w, h, (iron, dict(bias=.06, gloss=.3))); v.nudge(h & (w.X > .3), -1)
    f = (w.Y < -long + 5.6 * s) & (w.Y > -long - .8 * s) & (abs(w.X) < 2.7 * s * np.clip((-long + 5.8 * s - w.Y) / (2.4 * s), 0, 1)) & (abs(w.Z) < .8 * s) & ~m; dye(w, f, (fletch, dict(bias=.06)))
    return w
def trail(v, x, y, a, long, r, cols, z=0., glow=.6): return lines(v, [(x - np.cos(a) * long, y - np.sin(a) * long), (x, y)], r * .25, r, cols, glow, z=z)
def puffy(v, x, y, s, cols=CLOUD, z=0., flat=3.4):
    """먹구름"""
    for dx, dy, r in ((0, 0, 4.6), (-5.0, -.8, 3.6), (5.0, -.9, 3.7), (-2.4, 2.5, 3.5), (2.7, 2.3, 3.7), (-8.0, -1.9, 2.3), (8.1, -2.0, 2.4)): bulb(v, (x + dx * s, y + dy * s, z), (r * s, r * .92 * s, r * .8 * s), cols, bias=.05, blot=.05)
    v.cut(v.on & (v.Y < y - flat * s) & (abs(v.X - x) < 11 * s) & (v.Y > y - 7 * s))
def ring(v, R, r, cols, glow=.6, lean=0., a0=0., a1=6.2832, y=0., x=0., z=0.):
    w = tilt(v, x, y, 0, z); c, k = np.cos(lean), np.sin(lean); Y = c * w.Y + k * w.Z; Z = c * w.Z - k * w.Y; a = np.arctan2(Y, w.X) % 6.2832; q = np.hypot(np.hypot(w.X, Y) - R, Z); m = (q < r) & ~v.on & ((a - a0) % 6.2832 <= a1 - a0 + 1e-6); n = len(cols)
    for i in range(n): v.put(m & (q < r * (1 - i / n)), cols[i], glow=glow)
    return m
def jaws(v, y=0., R=10., open_=1., fire=None, cols=IRON, lean=-1.02):
    """쇠 덫: 둥근 테와 톱니. lean 만큼 뒤로 눕혀 위에서 본다. open_ 이 0 이면 다물었다"""
    w = tilt(v, 0, y); c, k = np.cos(lean), np.sin(lean); Y = c * w.Y + k * w.Z; Z = c * w.Z - k * w.Y; a = np.arctan2(Y, w.X); q = np.hypot(np.hypot(w.X, Y) - R, Z); dye(v, q < 1.5, (cols[:5], dict(bias=.02, blot=.08)))
    dye(v, (abs(Y) < 1.25) & (abs(w.X) < R + 3.2) & (abs(Z + .5) < 1.1) & ~v.on, (cols[:4], dict(bias=.0, blot=.1)))
    for s in (-1, 1): dye(v, v.ell((s * (R + 2.6), y, 0), (2.2, 2.0, 2.0)), (cols[1:5], dict(gloss=.3)))
    n = 14
    for i in range(n):
        t = (i + .5) / n * 2 * PI; x0, y0 = R * np.cos(t), R * np.sin(t); u = w.X * np.cos(t) + Y * np.sin(t) - R; s = -w.X * np.sin(t) + Y * np.cos(t); h = Z - .6; m = (h > 0) & (h < 6.4) & (np.hypot(s, u + h * .34 * open_) < 1.35 * (1 - h / 6.6)); dye(v, m, (cols[2:], dict(bias=.08, gloss=.3)))
    return w, Y, Z
def skully(v, x, y, s, eye, z=0.): death(v, x, y, z, s, BONE, eye)

# ---- 소나기: 하늘에서 쏟아지는 화살
@icon('sk-rain', (.12, .12, 0), halo=.75)
def rain():
    """화살비: 비스듬히 내리꽂히는 화살 넷"""
    v = grid(15, 16, 7, 401); a = -PI / 2 - .38
    for x, y, l, s, z in ((-8.4, -11.4, 20, 1.1, 2), (1.4, -12.8, 23, 1.25, 4), (9.2, -7.8, 19, 1.05, 0), (-1.6, -1.2, 15, .9, -4)): dart(v, x, y, a, l, s, z)
    for x, y, l, z in ((-8.4, -11.4, 20, 2), (1.4, -12.8, 23, 4), (9.2, -7.8, 19, 0)): dx, dy = np.cos(a), np.sin(a); lines(v, [(x - dx * (l + 7), y - dy * (l + 7)), (x - dx * 4, y - dy * 4)], .4, 2.0, RAIN, .6, z=z - 2.2)
    for x, y in ((-8.6, -13.2), (1.2, -14.6), (9.0, -9.6)): lines(v, [(x - 4.4, y + 1.6), (x, y), (x + 4.4, y + 1.6)], .9, .9, RAIN[1:], .7, z=3)
    return v
@icon('sk-rain-0', (.16, .1, 0), halo=.6)
def rain0():
    """머무는 먹구름: 구름 밑으로 화살이 떨어진다"""
    v = grid(15, 16, 7, 402); puffy(v, 0, 7.4, 1.28)
    for x, y, l, s in ((-8.2, -9.6, 11, .95), (0, -14.6, 14.5, 1.1), (8.2, -8.4, 10.5, .95)): dart(v, x, y, -PI / 2, l, s, 1); trail(v, x, y + 3, -PI / 2, l + 2, 1.7, RAIN, z=-1.4)
    for x, y in ((-4.2, -4.4), (4.3, -5.4), (-4.4, -12.4), (4.6, -13)): lines(v, [(x, y + 4), (x, y)], .3, .9, RAIN[1:], .8)
    return v
@icon('sk-rain-1', (.34, .5, 0), halo=.6)
def rain1():
    """못 박는 비: 땅에 박힌 화살 셋 사이로 얽힌 빛줄기"""
    v = grid(15, 15, 13, 403); soil(v, -8.2, 13.4, 10.6, seed=2)
    for x, z, l, b in ((-7.2, 2.2, 15, .16), (.6, -3.2, 20, -.04), (7.4, 3.0, 14, -.2)): dart(v, x, -8.6, -PI / 2 + b, l, 1.15, z)
    P = [(-7.2, 2.2), (.6, -3.2), (7.4, 3.0), (-7.2, 2.2)]; on = v.on & (v.Y > -9.8) & (v.Y < -8.0)
    for i in range(3): A, B = np.array(P[i]), np.array(P[i + 1]); d = B - A; t = np.clip(((v.X - A[0]) * d[0] + (v.Z - A[1]) * d[1]) / (d @ d), 0, 1); q = np.hypot(v.X - A[0] - t * d[0], v.Z - A[1] - t * d[1]); m = (q < 1.5) & (v.Y > -8.4) & (v.Y < -6.9) & ~v.on; v.put(m, RAIN[1], glow=.7); v.put(m & (q < .9), RAIN[3], glow=.9)
    for x, z in P[:3]: m = (abs(np.hypot(v.X - x, v.Z - z) - 2.7) < .8) & (v.Y > -8.4) & (v.Y < -7.2) & ~v.on; v.put(m, RAIN[2], glow=.8)
    return v
@icon('sk-rain-2', (.12, .1, 0), halo=.6)
def rain2():
    """갈라지는 구름: 둘로 갈라져 따로 쏟아진다"""
    v = grid(16, 15, 6, 404); puffy(v, -8.4, 7.4, .80, flat=5); puffy(v, 8.4, 7.4, .80, flat=5); lines(v, [(1.8, 15.0), (-1.9, 8.6), (1.9, 6.4), (-.8, -3.4)], 1.7, .6, RAIN[1:], .95, z=5)
    for s in (-1, 1):
        for dx, y, l in ((-3.2, -7.4, 10), (2.8, -12.6, 13)): dart(v, s * 8.2 + dx, y, -PI / 2 + s * .10, l, .9, 0); trail(v, s * 8.2 + dx, y + 3, -PI / 2 + s * .10, l + 1, 1.4, RAIN, z=-2)
    return v
@icon('sk-rain-l', (.2, .74, 0), halo=.7)
def rain_l():
    """넓은 비: 바깥으로 번지는 물결 고리"""
    v = grid(16, 8, 16, 405); q = np.hypot(v.X, v.Z)
    for R, r, y in ((4.0, 1.7, 1.2), (9.0, 1.7, .2), (14.2, 1.9, -.8)): d = np.hypot(q - R, (v.Y - y) * 1.1); m = (d < r) & ~v.on; v.put(m, RAIN[1], glow=.6); v.put(m & (v.Y > y + .1), RAIN[2], glow=.75); v.put(m & (d < r * .5), RAIN[3], glow=.9)
    w = v.cap((0, 7, 0), (0, 1.4, 0), 1.4); v.put(w & ~v.on, IRON[3:], .2); v.put(v.ell((0, 1.4, 0), (1.9, 2.3, 1.9)), IRON[4:], .2); return v
@icon('sk-rain-t', (.12, .1, 0), halo=.8)
def rain_t():
    """장대비: 빽빽한 빗줄기와 튀는 물"""
    v = grid(15, 16, 6, 406)
    for i, (x, y0, y1, r) in enumerate(((-12.2, -3, 9, 1.3), (-8.4, -9.6, 14, 1.9), (-4.2, -6.2, 15.4, 2.1), (0, -11, 13, 2.5), (4.3, -7, 15.4, 2.1), (8.5, -10, 12.4, 1.9), (12.3, -4, 8, 1.3))): lines(v, [(x + 1.6, y1), (x, y0)], r * .35, r, RAIN, .65, z=(i % 3 - 1) * 2.4)
    for x, y, s in ((-8.6, -11.6, 1), (0, -13.2, 1.25), (8.4, -12.0, 1)):
        for k in (-1, 1): lines(v, [(x + k * 1.0 * s, y), (x + k * 3.4 * s, y + 2.6 * s)], 1.1 * s, .6 * s, RAIN[1:], .85, z=3)
    return v
# ---- 관통: 모두 꿰뚫는 한 대
def big(v, x, y, a, long, s, z=0.): return dart(v, x, y, a, long, s, z, wood=BLACK[1:], iron=IRON[2:], fletch=[PLUM[0], PLUM[1], PLUM[2]])
@icon('sk-pierce', (.12, .1, 0), halo=.8)
def pierce():
    """꿰뚫는 화살: 고리 셋을 한 번에 꿰고 나온다"""
    v = grid(16, 16, 9, 411); a = PI / 4; big(v, 14.4, 14.4, a, 34, 1.7)
    for d, R in ((-9, 4.6), (-1, 6.0), (7.4, 7.4)):
        c = np.array([np.cos(a), np.sin(a)]) * d; w = tilt(v, c[0], c[1], a - PI / 2); q = np.hypot(np.hypot(w.X, w.Z * 1.0) - R, (w.Y + .22 * w.Z) * 1.1); m = (q < 1.45) & ~v.on; v.put(m, PLUM[1], glow=.7); v.put(m & (q < 1.0), PLUM[2], glow=.8); v.put(m & (q < .6), PLUM[3], glow=.95)
    return v
@icon('sk-pierce-0', (.12, .1, 0), halo=.55)
def pierce0():
    """꼬치 꿰기: 한 대에 꿰인 해골 셋"""
    v = grid(16, 16, 8, 412); a = PI / 4; big(v, 15, 15, a, 38, 1.35, z=-1)
    for d, s in ((-9.4, .92), (-.6, 1.06), (8.6, 1.2)): skully(v, d * np.cos(a), d * np.sin(a), s, PLUM[2:], z=1.5)
    return v
@icon('sk-pierce-1', (.12, .1, 0), halo=.8)
def pierce1():
    """되튀는 화살: 벽을 맞고 돌아온다"""
    v = grid(16, 15, 6, 413); dye(v, v.box(12.2, 15.4, -14, 14, -4, 4), (ROCK, dict(bias=.03, blot=.16))); v.tint(v.on & ((np.floor((v.Y + 40) / 5) % 2 == 0) & (abs((v.Y + 40) % 5 - .5) < .7)), ROCK[:1])
    lines(v, [(-14.6, 9.4), (-4, 9.2), (6, 7.0), (11.4, 2.2)], .5, 1.9, PLUM, .6, z=-1); bits(v, ((11.0, 5.6, .9), (10.2, -2.8, .8), (8.4, 1.6, .7)), PLUM[2:], .9); big(v, -14.6, -8.6, PI + .18, 25, 1.35, z=1); return v
@icon('sk-pierce-2', (.12, .1, 0), halo=.75)
def pierce2():
    """갈라지는 살촉: 양옆으로 조각이 튄다"""
    v = grid(16, 16, 6, 414); big(v, 0, 15, PI / 2, 30, 1.7)
    for k in (-1, 1):
        for y, a, l, s in ((2.0, .30, 13.6, 1.15), (-5.6, .12, 11.6, .9)): ang = PI / 2 - k * (PI / 2 - a); x, yy = np.cos(ang) * l, y + np.sin(ang) * l; head(v, x - np.cos(ang) * 2.6, yy - np.sin(ang) * 2.6, ang, s * 1.15, PLUM[1:], .8); trail(v, x - np.cos(ang) * 2.6, yy - np.sin(ang) * 2.6, ang, l * .66, 1.3 * s, PLUM, glow=.65)
    return v
@icon('sk-pierce-l', (.3, .16, 0), halo=.45)
def pierce_l():
    """급소 꿰기: 과녁 한가운데"""
    v = grid(15, 15, 11, 415); q = np.hypot(v.X + 1.4, v.Y); m = (q < 12.6) & (v.Z > -5) & (v.Z < -2)
    dye(v, m, (WOOD[:4], {})); f = m & (v.Z > -3.1)
    for R, c in ((11.8, CREAM[1:]), (8.6, [0x7c1a1c, 0xb02a26]), (5.4, CREAM[1:]), (2.7, [0xc6322f, 0xf0503c])): v.put(f & (q < R), c, .3)
    w = v.cap((-1.4, 0, -3), (7.4, 4.6, 10), 1.15); dye(v, w, (BLACK[1:], dict(bias=.08)))
    for k in (0, 1, 2): a = k * 2.094 + .5; dye(v, v.cap((5.0, 3.35, 6.6), (5.0 + 3.2 * np.cos(a), 3.35 + 3.2 * np.sin(a), 8.2), .9) | v.cap((7.0, 4.4, 9.4), (7.0 + 3.0 * np.cos(a), 4.4 + 3.0 * np.sin(a), 10.4), .9), (PLUM[:3], dict(bias=.1)))
    return v
@icon('sk-pierce-t', (.1, .1, 0), halo=.8)
def pierce_t():
    """줄줄이: 지날수록 커지는 살촉"""
    v = grid(16, 14, 5, 416)
    for x, s, c in ((-8.6, 1.35, PLUM[:3]), (-.4, 2.05, PLUM[1:]), (11.6, 3.05, PLUM[1:])):
        h = 3.6 * s; w = tilt(v, x - h * .5, 0, -PI / 2); m = (w.Y > -h * .55) & (w.Y < h) & (abs(w.X) < (h - w.Y) * .80) & (abs(w.X) > -(w.Y + h * .05) * 1.9) & (abs(w.Z) < 1.7) & ~v.on; v.put(m, c, .2, glow=.7); v.put(m & (abs(w.X) > (h - w.Y) * .80 - 1.1), c[-1:], glow=.9)
    return v
# ---- 부채: 한꺼번에 여러 대
def warm(v, x, y, a, long, s, z=0.): return dart(v, x, y, a, long, s, z, fletch=[EMBER[0], EMBER[1], EMBER[2]])
@icon('sk-fan', (.1, .1, 0), halo=.75)
def fan():
    """다발 화살: 부챗살로 퍼지는 다섯 대"""
    v = grid(16, 16, 8, 421)
    for i, k in enumerate((-2, 2, -1, 1, 0)): a = PI / 2 - k * .42; l = 27 - abs(k) * .9; warm(v, np.cos(a) * l, -13.4 + np.sin(a) * l, a, l - 5.5, 1.12, z=-4 + i * 1.7)
    ring(v, 8.6, 1.35, EMBER, .7, a0=.42, a1=PI - .42, y=-13.4, z=-1); ring(v, 18.4, 1.25, EMBER, .7, a0=.52, a1=PI - .52, y=-13.4, z=-5); return v
@icon('sk-fan-0', (.1, .1, 0), halo=.75)
def fan0():
    """물러서며 쏘기: 앞으로는 화살, 뒤로는 발걸음"""
    v = grid(16, 14, 6, 422)
    for y, x in ((8.4, 12.6), (0, 15.4), (-8.4, 12.6)): warm(v, x, y, 0, 19, 1.15, z=1)
    for x, c in ((-6.2, EMBER[1:]), (-12.4, EMBER[:3])):
        w = tilt(v, x, 0, PI / 2); m = (abs(w.Y - 3.4 + abs(w.X) * .62) < 2.1) & (abs(w.X) < 9.4) & (abs(w.Z) < 1.7) & ~v.on; v.put(m, c, .25, glow=.75)
    return v
@icon('sk-fan-1', (.1, .1, 0), halo=.75)
def fan1():
    """사방 쏘기: 둘레로 퍼지는 여덟 대"""
    v = grid(16, 16, 6, 423)
    for i in range(8): a = i * PI / 4 + PI / 8; trail(v, np.cos(a) * 12, np.sin(a) * 12, a, 7.4, 1.5, EMBER, glow=.75); w = tilt(v, np.cos(a) * 15.8, np.sin(a) * 15.8, a - PI / 2); dye(w, (w.Y <= .2) & (w.Y > -5.4) & (abs(w.X) < np.minimum((.2 - w.Y) * .66, 2.9 - np.maximum(0, -w.Y - 3.8) * 1.4)) & (abs(w.Z) < 1.5), (IRON[2:], dict(bias=.06, gloss=.3)))
    ring(v, 3.0, 1.35, EMBER, .9); return v
@icon('sk-fan-2', (.1, .1, 0), halo=.75)
def fan2():
    """튕기는 살: 이리저리 튕기며 잇따라 맞힌다"""
    v = grid(16, 16, 6, 424); P = [(-14.4, -12.6), (9.6, -7.0), (-8.4, 2.4), (5.0, 8.6)]; lines(v, P, 1.0, 1.9, EMBER, .7, z=-1); a = np.arctan2(8.6 - 2.4, 5.0 + 8.4); warm(v, 14.6, 13.0, a, 15, 1.25, z=1)
    for x, y in P[1:3]:
        for i in range(6): t = i * PI / 3 + .3; lines(v, [(x + np.cos(t) * 2.0, y + np.sin(t) * 2.0), (x + np.cos(t) * 4.8, y + np.sin(t) * 4.8)], 1.1, .5, EMBER[1:], .9, z=2)
    return v
@icon('sk-fan-l', (.14, .12, 0), halo=.55)
def fan_l():
    """빠른 손: 살통에서 잇따라 뽑혀 나오는 화살"""
    v = grid(16, 16, 7, 425); w = tilt(v, -3.0, -6.4, -.42); m = (np.hypot(w.X, w.Z * 1.05) < 4.9 + w.Y * .05) & (abs(w.Y) < 8.4); dye(w, m, (LEATH, dict(bias=.03, blot=.07))); v.cut(v.on & (np.hypot(w.X, w.Z * 1.05) < 3.9) & (w.Y > 6.8))
    for y in (-6.4, 6.2): dye(w, (abs(w.Y - y) < 1.25) & (np.hypot(w.X, w.Z * 1.05) < 5.5 + w.Y * .05) & (np.hypot(w.X, w.Z * 1.05) > 3.8), (GOLD[1:4], dict(bias=.05)))
    for dx, l, z in ((-2.6, 4.4, -1.5), (2.7, 4.0, -1.5), (.2, 6.0, 1.4)):
        u = (abs(w.X - dx) < .75) & (abs(w.Z - z) < .75) & (w.Y > 5) & (w.Y < 9 + l); dye(w, u, (WOOD[1:], dict(bias=.1))); f = (w.Y > 8.6 + l - 4) & (w.Y < 9.4 + l) & (abs(w.X - dx) < 2.0) & (abs(w.Z - z) < .7); dye(w, f, (EMBER[:3], dict(bias=.08)))
    for x, y, l in ((-9.8, 11.6, 8.5), (-12.8, 4.2, 6.5), (11.8, -1.6, 6.5), (9.2, -9.6, 8.5)): lines(v, [(x - .41 * l * .5, y - .91 * l * .5), (x + .41 * l * .5, y + .91 * l * .5)], .35, 1.15, EMBER[1:], .8)
    return v
@icon('sk-fan-t', (.22, .1, 0), halo=.5)
def fan_t():
    """코앞: 바로 앞에서 박힌 화살 셋"""
    v = grid(16, 16, 15, 426); skully(v, -1.4, -2.0, 2.35, EMBER[1:], z=-6)
    for x, y, tx, ty in ((-6.0, 6.0, -12.6, 13.0), (1.2, 8.0, 2.6, 15.0), (5.6, 2.6, 14.2, 7.6)):
        dye(v, v.cap((x, y, 1.0), (tx, ty, 11), 1.15), (WOOD[1:], dict(bias=.08)))
        for k in range(3): a = k * 2.094 + .6; p = .80; c = (x + (tx - x) * p, y + (ty - y) * p, 1 + 10 * p); dye(v, v.cap(c, (c[0] + 2.7 * np.cos(a) + (tx - x) * .18, c[1] + 2.7 * np.sin(a) + (ty - y) * .18, c[2] + 2.4), 1.0), (EMBER[:3], dict(bias=.08)))
        m = (np.hypot(np.hypot(v.X - x, v.Y - y), (v.Z - 2.4) * 1.6) < 2.5) & ~v.on; v.put(m, EMBER[1:], .3, glow=.8)
    return v
# ---- 덫: 밟으면 문다
@icon('sk-trap', (.16, .16, 0), halo=.6)
def trap():
    """도깨비 덫: 벌린 쇠 이빨 한가운데서 도깨비불이 꾄다"""
    v = grid(15, 14, 13, 431); jaws(v, -4.6, 10.2); m = (tongue(v, ((0, -2.4), (4.4, 4.2), (-1.4, 13.6)), 5.0) | tongue(v, ((-3.0, -2.6), (-6.6, 1.4), (-4.8, 7.4)), 2.6) | tongue(v, ((3.2, -2.6), (7.0, .8), (5.6, 6.0)), 2.6) | (np.hypot(v.X, (v.Y + 1.8) * 1.1) < 5.2)) & (v.Y > -6); layers(v, m & ~v.on, -3, -.2, MOSS, 1.4, .8); return v
@icon('sk-trap-0', (.16, .16, 0), halo=.7)
def trap0():
    """빨아들이는 덫: 이빨 속으로 감겨 드는 소용돌이"""
    v = grid(16, 13, 14, 432); jaws(v, -5.6, 8.0)
    for k in range(3):
        t = np.linspace(0, 1, 44); a = k * 2.094 + t * 4.4; R = 15 - 13.4 * t; P = [(R[i] * np.cos(a[i]), 5.8 - 9.0 * t[i], R[i] * np.sin(a[i]) * .72) for i in range(44)]; lines(v, P, .6, 1.75, MOSS, .75)
    return v
@icon('sk-trap-1', (.18, .2, 0), halo=.6)
def trap1():
    """연달아 덫: 사슬로 이어진 덫 셋이 잇따라 닫힌다"""
    v = grid(16, 14, 10, 433)
    for x, y, z, R in ((-9.0, 5.8, -4, 3.9), (8.2, 3.2, -2, 4.3), (-2.6, -7.6, 3, 5.4)):
        c, k = np.cos(-1.0), np.sin(-1.0); Y = c * (v.Y - y) + k * (v.Z - z); Z = c * (v.Z - z) - k * (v.Y - y); q = np.hypot(np.hypot(v.X - x, Y) - R, Z); dye(v, q < 1.3, (IRON[:5], dict(bias=.02, blot=.08)))
        for i in range(10): t = (i + .5) / 10 * 2 * PI; u = (v.X - x) * np.cos(t) + Y * np.sin(t) - R; s = -(v.X - x) * np.sin(t) + Y * np.cos(t); h = Z - .5; dye(v, (h > 0) & (h < 4.6) & (np.hypot(s, u + h * .34) < 1.15 * (1 - h / 4.8)), (IRON[2:], dict(bias=.08)))
        m = (np.hypot(np.hypot(v.X - x, v.Y - y - 1.0), v.Z - z) < R * .42) & ~v.on; v.put(m, MOSS[1:], .4, glow=.9)
    lines(v, [(-9, 5.8), (-2.2, 9.6), (4.0, 2.2), (8.2, 3.2)], .9, .9, MOSS[1:], .85, z=2); lines(v, [(8.2, 3.2), (8.8, -4.8), (2.0, -4.6), (-2.6, -7.6)], .9, .9, MOSS[1:], .85, z=4); return v
@icon('sk-trap-2', (.16, .12, 0), halo=.85)
def trap2():
    """도깨비불 덫: 덫에서 치솟는 불길"""
    v = grid(15, 16, 9, 434); jaws(v, -9.6, 9.6)
    m = tongue(v, ((0, -8), (5.6, 3), (-1.0, 15.6)), 6.8) | tongue(v, ((-5.0, -8), (-9.8, -1), (-7.2, 8.6)), 3.9) | tongue(v, ((5.2, -8), (10.2, -2), (8.0, 6.4)), 3.9) | (np.hypot(v.X, (v.Y + 7.6) * 1.1) < 7.4) & (abs(v.Z) < 6); layers(v, m & ~v.on, -3, -.2, MOSS, 1.5, .8); return v
@icon('sk-trap-l', (.34, .2, 0), halo=.4)
def trap_l():
    """가벼운 발: 짚신과 회오리 자취"""
    v = grid(16, 12, 9, 435); x = v.X + .6; w = 4.4 + .9 * np.sin((x + 10) * .2) - .02 * (x - 1) ** 2; sole = (v.Y > -7.6) & (v.Y < -5.0) & (abs(v.Z) < w) & (abs(x) < 11.6); dye(v, sole, (STRAW, dict(bias=.04, blot=.08))); v.tint(sole & (np.floor(x * .9 + 40) % 2 == 0), STRAW[:3])
    for k in (-1, 1):
        for a, b in (((8.4, -5.6, k * 1.4), (-1.6, 1.0, k * 4.2)), ((-1.6, 1.0, k * 4.2), (-9.4, -4.6, k * 3.2)), ((2.2, -5.2, k * 4.0), (-1.6, 1.0, k * 4.2)), ((-5.4, -5.2, k * 4.0), (-1.6, 1.0, k * 4.2))): dye(v, v.cap(a, b, 1.05), (STRAW[1:], dict(bias=.06)))
    dye(v, v.cap((-9.6, -5, 0), (-10.6, 1.8, 0), 2.0), (STRAW, dict(bias=.02))); dye(v, v.cap((-1.6, 1.0, -4.2), (-1.6, 1.0, 4.2), 1.15), (GRIP, dict(bias=.08))); dye(v, v.ell((8.6, -5.0, 0), (2.5, 1.9, 2.8)), (STRAW[1:], {}))
    for y, l, r in ((8.0, 17, 1.2), (4.4, 11, 1.0), (-10.2, 15, 1.1)): lines(v, [(-15, y), (-15 + l, y)], .4, r, MOSS, .8, z=1)
    return v
@icon('sk-trap-t', (.2, .1, 0), halo=.5)
def trap_t():
    """묵은 덫: 쇠 이빨을 단 모래시계"""
    v = grid(13, 16, 9, 436); q = np.hypot(v.X, v.Z)
    for y in (-13.2, 13.2): dye(v, (q < 9.6) & (abs(v.Y - y) < 1.9), (IRON[:5], dict(bias=.02, blot=.08))); 
    for i in range(10):
        a = (i + .5) / 10 * 2 * PI
        for k in (-1, 1): h = 11.4 - k * v.Y; d = np.hypot(v.X - 8.2 * np.cos(a), v.Z - 8.2 * np.sin(a)); dye(v, (h > 0) & (h < 5.0) & (d < 1.35 * (1 - h / 5.2)), (IRON[2:], dict(bias=.08)))
    R = np.interp(abs(v.Y), [0, 1.2, 8.4, 11.6], [1.3, 1.5, 6.3, 6.6]); g = (q < R) & (abs(v.Y) < 11.6) & ~v.on; v.put(g, [0x1d3a34, 0x2a5248], .3); up = g & (v.Y > 1.0) & (v.Y < 6.0 - q * .2); dn = g & (v.Y < -4.8 - q * .55); v.put(up | dn, MOSS[1:3], .4, glow=.85); v.put((q < 1.0) & (v.Y < 2) & (v.Y > -7) & g, MOSS[3], glow=1.); v.put(g & (q > R - 1.0) & (abs(np.arctan2(v.X + 2.4, v.Z)) < .30) & (abs(v.Y) > 2.5), 0xd8fff0, glow=.5); return v
# ---- 매부리
HOOD = [0x94a5be, 0xbccadb, 0xdce5ee, 0xf3f6fa, 0xffffff]; SLATE = [0x1d2331, 0x333d52, 0x4f5d78, 0x6d7d9a]; WINGS = [0x2b3448, 0x4c5a75, 0xc3cfde, 0xe8eef5, 0xffffff]          # 게임 안의 매(해동청: 흰 깃에 먹빛 점)와 같은 빛깔
def beak(v, x, y, s, z=0., eye=BRASS):
    """해동청의 옆얼굴(오른쪽을 본다): 흰 머리, 눈에서 흘러내린 먹줄, 굽은 부리, 눈을 덮은 눈썹"""
    dye(v, v.ell((x - 1.2 * s, y + 1.0 * s, z), (7.0 * s, 6.4 * s, 5.0 * s), 2.3), (HOOD, dict(bias=.02, blot=.06))); dye(v, v.ell((x - 2.6 * s, y - 5.6 * s, z), (6.4 * s, 5.6 * s, 4.9 * s), 2.3), (HOOD, dict(bias=.0, blot=.06)))
    f = v.on & (v.Z > z + 1.0 * s); v.put(f & (v.Y < y - .6 * s) & (v.Y > y - 6.4 * s) & (v.X < x + .2 * s) & (v.X > x - 6.0 * s + (y - v.Y) * .3), HOOD[2:], .35); v.put(f & (v.Y < y - 5.6 * s) & (np.floor((v.X - v.Y * .35) / (1.5 * s) + 40) % 2 == 0) & (np.floor(v.Y / (1.7 * s) + 40) % 2 == 0), SLATE[1:3], .3); v.put(f & (abs(v.X - x - 1.5 * s - (v.Y - y) * .14) < (1.6 + .05 * (v.Y - y)) * s) & (v.Y < y + .2 * s) & (v.Y > y - 5.6 * s), SLATE[:2], .2)
    b = [(x + 4.6 * s, y + 1.3 * s, z), (x + 7.6 * s, y + 1.7 * s, z), (x + 9.8 * s, y - .6 * s, z), (x + 9.2 * s, y - 4.0 * s, z)]
    for i, (r0, r1) in enumerate(((2.9, 2.5), (2.5, 1.7), (1.7, .5))): dye(v, v.cap(b[i], b[i + 1], r0 * s, r1 * s), (BLACK[1:], dict(bias=.08, gloss=.4)))
    dye(v, v.cap((x + 4.0 * s, y - 1.8 * s, z), (x + 7.0 * s, y - 1.9 * s, z), 1.6 * s, .9 * s), (BLACK[:4], dict(bias=.05))); dye(v, v.ell((x + 4.9 * s, y + 1.5 * s, z), (1.6 * s, 2.9 * s, 3.2 * s)), (GOLD[2:], dict(bias=.08)))
    f = v.on & (v.Z > z + 1.0 * s); d = np.hypot(v.X - x - 1.0 * s, v.Y - y - 1.7 * s); e = f & (d < 2.5 * s); v.put(e, GOLD[2:4], .2); v.put(f & (d < 1.9 * s), eye[1:3], .3, glow=.95); v.put(f & (np.hypot(v.X - x - 1.5 * s, v.Y - y - 1.6 * s) < 1.05 * s), 0x120c08); v.put(f & (np.hypot(v.X - x - .5 * s, v.Y - y - 2.2 * s) < .5 * s), 0xfffbe6, glow=1.)
    dye(v, v.cap((x - 3.4 * s, y + 5.2 * s, z + 3.4 * s), (x + 4.4 * s, y + 2.6 * s, z + 3.6 * s), 1.5 * s, 1.2 * s), (SLATE[:3], dict(bias=.02)))
@icon('sk-hawk', (.2, .1, 0), halo=.45)
def hawk():
    """매 부리기: 사냥감을 노려보는 송골매"""
    v = grid(15, 15, 9, 441); beak(v, -2.2, 1.2, 1.24)
    for k, (x, y, l) in enumerate(((-9.6, 9.0, 4.2), (-11.4, 4.6, 4.0), (-11.6, 0.2, 3.6))): dye(v, v.cap((x + 2, y - .8, 0), (x - l + 1.4, y + 1.8, 0), 1.9, .6), (HOOD[:4], dict(bias=.04)))
    return v
@icon('sk-hawk-0', (.2, .1, 0), halo=.7)
def hawk0():
    """낚아채기: 내리꽂는 발톱"""
    v = grid(16, 16, 9, 442); dye(v, v.cap((7.6, 14.6, 0), (2.4, 6.0, 0), 4.6, 3.1), (HOOD, dict(bias=.03, blot=.10))); dye(v, v.cap((2.8, 6.6, 0), (.2, 2.0, 0), 2.5, 2.4), (GOLD, dict(bias=.05)))
    for x0, y0, x1, y1, z in ((-7.8, -1.2, -11.2, -8.8, 1), (-1.8, -5.6, -4.0, -13.0, 3.4), (6.6, -3.4, 7.8, -11.2, 1), (8.4, 3.6, 13.6, -.8, -2)):
        dye(v, v.cap((.4, 1.6, 0), (x0, y0, z), 2.3, 1.9), (GOLD, dict(bias=.05, blot=.05))); dye(v, v.cap((x0, y0, z), ((x0 + x1) / 2 + (-1.0 if x1 < x0 else 1.2), (y0 + y1) / 2, z + .6), 1.9, 1.5) | v.cap(((x0 + x1) / 2 + (-1.0 if x1 < x0 else 1.2), (y0 + y1) / 2, z + .6), (x1, y1, z), 1.5, .45), (BLACK[:4], dict(bias=.06, gloss=.4)))
    for x, y, l in ((-13.4, 3.4, 9), (-8.0, 10.2, 8), (-2.8, 14.6, 5)): lines(v, [(x + l * .5, y + l * .8), (x, y)], .4, 1.35, BRASS, .8, z=-2)
    return v
def soar(v, x, y, s, z=0., cols=WINGS, hot=None):
    """날개를 편 매: 위에서 본 모습(머리가 위). 앞깃은 손목에서 뒤로 꺾이고 끝이 뾰족하다. hot 이면 뒷깃이 탄다"""
    for k in (-1, 1):
        u = (v.X - x) * k / s; h = (v.Y - y) / s; top = np.where(u < 3.6, 3.0 + .50 * u, 4.8 - .30 * (u - 3.6) - .085 * np.maximum(u - 3.6, 0) ** 2); saw = (u * .72 + 40) % 1; low = np.minimum(-2.2 + .20 * u - .035 * u * u - 2.1 * saw, top - .5); m = (u > .4) & (u < 11.4) & (h < top) & (h > low) & (abs(v.Z - z) < (1.6 - .08 * u) * s); dye(v, m, (cols[2:], dict(bias=.06, blot=.04)))
        v.tint(m & (h > top - 1.15), cols[:2]); v.tint(m & (h < top - 2.3) & (h > top - 3.6) & (u > 1.4) & (u < 8.4) & (np.floor((u + h) / .9 + 40) % 2 == 0), cols[:2]); v.tint(m & (saw > .74) & (h < top - 3.4), cols[:2])
        if hot: v.put(m & (h < low + 2.0 + .10 * u), hot[1:3], .4, glow=.9); v.put(m & (h < low + .9), hot[3], glow=1.)
    t = (v.Y - y) / s; m = (t < -2.6) & (t > -9.4) & (abs(v.X - x) < (1.3 + (-t - 2.6) * .40) * s) & (abs(v.Z - z) < 1.1 * s); dye(v, m, (cols[2:], dict(bias=.06))); v.tint(m & (np.floor(t * .62 + 40) % 2 == 0), cols[:2])
    dye(v, v.ell((x, y, z + .4), (2.5 * s, 5.0 * s, 2.3 * s)), (cols[2:], dict(bias=.05, blot=.08))); dye(v, v.ell((x, y + 5.0 * s, z + .6), (2.3 * s, 2.5 * s, 2.2 * s)), (cols[3:], dict(bias=.02))); f = v.on & (v.Z > z + .8 * s); v.put(f & (np.hypot(v.X - x, v.Y - y - 4.2 * s) < 1.5 * s), cols[:2]); dye(v, v.cap((x, y + 6.8 * s, z + .8), (x, y + 8.6 * s, z + .4), 1.15 * s, .5 * s), (BLACK[:4], dict(gloss=.3)))
@icon('sk-hawk-1', (.14, .12, 0), halo=.5)
def hawk1():
    """매 한 쌍"""
    v = grid(16, 16, 7, 443); soar(tilt(v, 5.4, 7.2, .30), 0, 0, .86, -3); soar(tilt(v, -3.4, -5.0, .30), 0, 0, 1.12, 3); return v
@icon('sk-hawk-2', (.14, .1, 0), halo=.6)
def hawk2():
    """사냥감 표시: 해골 둘레에 조여 드는 네 발톱"""
    v = grid(16, 16, 9, 444); skully(v, 0, -.6, 1.55, BRASS[1:], z=-2); RING = [0x8a1210, 0xe02c20, 0xff6a48, 0xffd8c0]
    for i in range(4):
        w = tilt(v, 0, 0, i * PI / 2 + PI / 4); m = (abs(np.hypot(w.X, w.Y - 2.2) - 11.4) < 1.5 * np.clip(1.25 - abs(w.X) / 7.2, 0, 1)) & (w.Y > 3) & (abs(w.Z) < 1.5) & ~v.on; v.put(m, RING[1], glow=.75); v.put(m & (abs(np.hypot(w.X, w.Y - 2.2) - 11.4) < .7), RING[2], glow=.9); t = (w.Y < 15.6) & (w.Y > 7.6) & (abs(w.X) < (w.Y - 7.6) * .30) & (abs(w.Z) < 1.5) & ~v.on; v.put(t, RING[2:], .3, glow=.85)
    return v
@icon('sk-hawk-l', (.12, .1, 0), halo=.6)
def hawk_l():
    """매의 눈"""
    v = grid(16, 13, 6, 445); dye(v, v.ell((0, -.6, -2), (14.6, 9.6, 3.6), 2.2), (HOOD, dict(bias=.02, blot=.10))); d = np.hypot(v.X, v.Y + .6); f = v.on & (v.Z > 0); lid = v.Y < 4.6 - (v.X) * .30
    v.put(f & (d < 7.7), 0x1a0f08); v.put(f & (d < 6.8) & lid, BRASS[1:3], .4, glow=.85); v.put(f & (d < 6.8) & (d > 5.6) & lid, BRASS[0], glow=.6); v.put(f & (d < 3.3), 0x120a06); v.put(f & (np.hypot(v.X + 1.8, v.Y - 1.6) < 1.25), 0xfffbe6, glow=1.)
    dye(v, v.cap((-12.6, 9.4, 2.2), (9.0, 2.6, 3.2), 2.2, 1.6), (SLATE, dict(bias=.02))); dye(v, v.cap((9.0, 2.6, 3.0), (13.6, -2.0, 1.4), 1.6, .8), (SLATE, dict(bias=.02))); return v
@icon('sk-hawk-t', (.14, .1, 0), halo=.85)
def hawk_t():
    """사냥 본능: 불붙은 날개"""
    v = grid(16, 16, 8, 446); soar(v, 0, 2.4, 1.36, 2, hot=BRASS); q = np.zeros(v.n, bool)
    for k in (-1, 1):
        for x, y0, x1, y1, r in ((12.4, 2, 13.6, -12.6, 1.9), (8.4, 0, 8.6, -14.4, 2.2), (4.8, -2, 4.0, -13.0, 1.9)): q |= tongue(v, ((k * x, y0), (k * (x + x1 + 2.4) / 2, (y0 + y1) / 2), (k * x1, y1)), r)
    layers(v, q & ~v.on, -5, -.5, BRASS, 1.1, .8); return v
# ---- 우는살: 소리 내어 떼를 부르는 화살
@icon('sk-call', (.12, .1, 0), halo=.65)
def call():
    """우는살: 울림통 달린 촉에서 퍼지는 소리"""
    v = grid(16, 16, 8, 451); a = PI / 4; w = dart(v, 4.6, 4.6, a, 25, 1.25, 0, iron=IRON[1:]); u = w.Y + 3.2; m = (np.hypot(w.X, w.Z) < 4.3 * np.sqrt(np.clip(1 - (u / 5.6) ** 2, 0, 1))); dye(w, m, (BONE, dict(bias=.02, blot=.04))); v.put(v.on & m & (abs(u) < .7), GRIP[1:3])
    for s in (-1, 1): v.put(v.on & m & (np.hypot(w.X - s * 1.9, u - 2.4) < 1.1) & (w.Z > 0), 0x1a0f0a)
    for R, r in ((7.0, 1.25), (11.0, 1.45), (15.0, 1.6)): ring(v, R, r, BRASS, .8, a0=a - .74, a1=a + .74, x=1.6, y=1.6)
    return v
# ---- 우두머리의 활
WIND = [0x1f7a6c, 0x3fb79c, 0x9cecd4, 0xf4fffb]; KID = [0x5a1016, 0x86181e, 0xb82428, 0xdc3c34, 0xf0685a]
@icon('sk-dart', (.12, .12, 0), halo=.7)
def hop():
    """바람걸음: 붉은 가죽신이 바람 줄기를 끌고 스쳐 간다"""
    v = grid(16, 15, 8, 471); w = tilt(v, 5.0, .6, -.24)
    leg = (np.hypot(w.X + 1.2, w.Z) < 3.9 + .09 * np.maximum(0, w.Y)) & (w.Y > -4.5) & (w.Y < 9.2); foot = w.ell((3.0, -6.4, 0), (8.0, 4.3, 4.2), 2.5) & (w.Y > -9.4); heel = w.ell((-1.6, -5.6, 0), (4.4, 4.6, 4.1), 2.4) & (w.Y > -9.4); m = leg | foot | heel; dye(v, m, (KID, dict(bias=.10, blot=.04, deep=.9)))
    sole = (w.ell((2.6, -8.6, 0), (8.6, 2.6, 4.6), 2.6) | w.ell((-2.0, -8.4, 0), (4.8, 2.6, 4.4), 2.6)) & (w.Y < -8.0) & (w.Y > -10.6); dye(v, sole, (LEATH[:3], dict(bias=.02)))
    cuff = (np.hypot(w.X + 1.2, w.Z) < 5.3) & (w.Y > 7.4) & (w.Y < 10.4); dye(v, cuff, (KID[:3], dict(bias=.02, blot=.04))); v.cut((np.hypot(w.X + 1.2, w.Z) < 3.3) & (w.Y > 8.4)); dye(v, (np.hypot(w.X + 1.2, w.Z) < 4.6) & (abs(w.Y - .4) < 1.0) & v.on, (GOLD[1:], dict(bias=.12)))
    for x0, y0, x1, y1, r, z in ((-15.4, 8.6, .8, 6.4, 1.9, -2), (-13.0, 1.6, 1.6, .2, 2.4, 2), (-15.6, -6.2, -1.0, -6.4, 2.1, -1), (-9.6, -11.8, 6.6, -12.2, 1.7, 2)): lines(v, [(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 1.3 * np.sin(t * PI * 1.3 + y0)) for t in np.linspace(0, 1, 12)], .35, r, WIND, .75, z=z)
    bits(v, ((-12.0, 4.9, .8), (-14.2, -2.4, .7), (-7.4, 11.2, .7), (-12.6, -9.8, .8)), WIND[2:], .9); return v
@icon('w-bowtotem', (-.3, 0, .785), halo=.75)
def bowtotem():
    """먼지 대왕의 장승 활: 부릅뜬 장승을 줌통에 박고 새끼를 감은 통나무 활"""
    v = grid(12, 16, 7, 456); m, P = arc(v, 2.5, 1.7, x=-10.4); dye(v, m, (TRUNK, dict(bias=.04, blot=.12))); v.put(v.box(-3.0, -1.9, -12.4, 12.4, 0, 1), HOT[1:4], .3, glow=.8)
    for s in (-1, 1): wrap(v, m & (abs(v.Y - s * 9.2) < 1.9) | v.ell((.9, s * 9.2, 0), (2.5, 1.9, 2.5)) & m, STRAW, 1.3); v.put(m & v.on & (abs(v.Y - s * 6.2) < 1.3) & (abs(v.X - 2.9 - .4 * np.sin(v.Y * 2)) < .8) & (v.Z > 0), HOT[:3], .3, glow=.9)
    c = tilt(v, 5.2, 0, -.785, 0); k = np.hypot(c.X, c.Z * .9); f = (k < 5.2) & (abs(c.Y) < 6.2); dye(v, f, (TRUNK[1:], dict(bias=.05, blot=.08))); dye(v, (k < 6.6) & (abs(c.Y - 6.4) < 1.1) | (k ** 2 / 20 + (c.Y - 7) ** 2 / 12 < 1) & (c.Y > 7), (DARK, dict(bias=.06)))
    for s in (-1, 1):
        e = (abs(c.X - s * 2.3) < 1.75) & (abs(c.Y - 2.6 - .35 * (c.X * s - 2.3)) < 1.55) & (v.Z > 1.5); v.put(v.on & e, 0x1a0b08); v.put(v.on & e & (abs(c.X - s * 2.2) < 1.2) & (abs(c.Y - 2.5 - .35 * (c.X * s - 2.3)) < 1.0), HOT[:3], .5, glow=1.)
        dye(v, c.cap((s * .6, 3.6, 4.3), (s * 4.3, 5.6, 2.8), 1.0), (TRUNK[:3], {}))
    w = (abs(c.X) < 3.9) & (abs(c.Y + 2.9 + .09 * c.X ** 2) < 1.6) & (v.Z > 1.5); v.put(v.on & w, 0x1a0b08); v.put(v.on & w & (abs(c.Y + 2.9 + .09 * c.X ** 2) < .9), [0xb8480c, 0xff8c1c, 0xffb62e], .6, glow=.9)
    for x in (-2.6, 2.6): dye(v, c.cap((x, -1.9, 4.2), (x, -4.2, 4.8), .85, .45), (BONE[2:], dict(bias=.1)))
    return v
@icon('w-bowsickle', (-.3, 0, .785), halo=.7)
def bowsickle():
    """왕 허수아비의 낫날 활: 위아래로 벌어진 녹슨 낫날, 짚을 감은 줌통, 날등에 밴 나무의 불"""
    v = grid(14, 17, 5, 457)
    for s in (-1, 1):
        Y = v.Y * s; u = np.clip((Y - 2) / 13.6, 0, 1); x0 = 6.2 - 11.5 * u ** 1.9; w = (6.2 * np.maximum(0, np.sin(np.clip(u * 1.02 + .08, 0, 1) * PI)) ** .6 + .6) * (1 - u) ** .30; d = v.X - x0 + w * .42; k = d / np.maximum(w, .1); m = (Y > 1.6) & (Y < 15.8) & (d > 0) & (d < w) & (abs(v.Z) < np.where(k < .45, 1.7, 1.0)); dye(v, m, (RUST, dict(bias=.10, blot=.2))); e = m & (k > .52); v.clay(e, IRON[2:], bias=.08, blot=.08, gloss=.3); v.nudge(m & (k > .85), 1); v.put(m & (k > .14) & (k < .40) & (np.floor(Y / 1.9) % 2 == 0) & (Y > 3), [0x46c65c, 0x9cf07a, 0xe8ffd0], .4, glow=.9)
    v.put(v.box(-4.6, -3.5, -14.0, 14.0, 0, 1), MOSS[1:], .3, glow=.85); wrap(v, v.ell((6.4, 0, 0), (2.9, 3.9, 2.8)), STRAW, 1.3, 0)
    for a, b in (((6.2, 3.2, 1.4), (11.2, 5.8, 1.0)), ((6.6, 2.0, 2.0), (12.2, 2.0, 1.4)), ((6.2, -3.2, 1.4), (11.0, -5.6, 1.0)), ((6.6, -1.6, 2.0), (12.0, -1.8, 1.4))): dye(v, v.cap(a, b, 1.0, .5), (STRAW[2:], dict(bias=.1)))
    return v
if __name__ == '__main__':
    mine = [n for n, (f, *_) in _ALL.items() if f.__module__ == '__main__']; a = sys.argv[1:]; out = a.pop() if a and '/' in a[-1] else OUT; make(a or mine, out)
