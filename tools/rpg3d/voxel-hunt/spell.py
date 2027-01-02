"""마법사의 그림을 복셀로 빚는다: 스킬 서른하나, 우두머리 지팡이 둘. python3 spell.py [이름 …] → rpg3d/voxel/hunt/item/sk-*.webp, w-staff*.webp

빚는 법은 skill.py 와 같다. 이름은 tree.js 의 마디를 따른다: sk-가지, sk-가지-0~2(변형), sk-가지-l(가지 패시브), sk-가지-t(핵심).
가지마다 빛깔이 하나다: 벼락 번갯빛 노랑, 서리 얼음빛, 불바다 붉은 불빛, 별똥 밤하늘의 보랏빛, 강령 넋의 푸른 풀빛."""
import sys
from quill import *
from icon import ALL as _ALL, make
VOLT = [0xb86400, 0xffb60e, 0xffec6c, 0xffffff]; FROST = [0x1760a6, 0x38b0ea, 0x9ce6ff, 0xf8ffff]; BLAZE = [0xa01806, 0xff4612, 0xffa02c, 0xfff2a6]; NOVA = [0x481a9e, 0x8a44ea, 0xc694ff, 0xfef2ff]; SPIRIT = [0x0a6858, 0x1cbc98, 0x78f0cc, 0xf0fff9]
ICEY = [0x174e8a, 0x2a84c8, 0x58bdee, 0xa6e6fd, 0xf2fdff]; NUMB = [0x143c68, 0x225c92, 0x3a86bc, 0x6cb6de, 0xb4e2f6]; SHADE = [0x0e5a4e, 0x188f7a, 0x40c8a6, 0x96f0d4, 0xecfff7]; CHAR = [0x1a1216, 0x2e2024, 0x463236, 0x66494a, 0x8a6660]; NIGHTS = [0x150f30, 0x221848, 0x33266a, 0x4a3a8e, 0x6c5ab6]; ROBE = [0x141a3c, 0x202a5c, 0x2f3f84, 0x4658ae, 0x6c80d4]
def poly(v, P):
    """앞에서 본 다각형"""
    m = np.zeros(v.n, bool)
    for (x0, y0), (x1, y1) in zip(P, P[1:] + P[:1]):
        if y0 != y1: m ^= ((y0 > v.Y) != (y1 > v.Y)) & (v.X < (x1 - x0) * (v.Y - y0) / (y1 - y0) + x0)
    return m
def zap(v, pts, r, cols=VOLT, z=0., ends=(.3, .3), glow=.85):
    """번개 한 줄기: 가운데가 희고 두 끝이 가늘다"""
    P = [np.array(p, float) for p in pts]; L = np.array([np.hypot(*(b - a)) for a, b in zip(P, P[1:])]); S = np.concatenate([[0], np.cumsum(L)]) / L.sum(); D = np.full(v.n, 9.); F = np.full(v.n, 9.)
    for i in range(len(L)):
        a, b = P[i], P[i + 1]; d = b - a; u = np.clip(((v.X - a[0]) * d[0] + (v.Y - a[1]) * d[1]) / (d @ d), 0, 1); t = S[i] + (S[i + 1] - S[i]) * u; w = np.maximum(r * np.minimum(1, np.minimum(ends[0] + t * 4, ends[1] + (1 - t) * 4)), .45); f = np.hypot(v.X - a[0] - u * d[0], v.Y - a[1] - u * d[1]); D = np.minimum(D, np.hypot(f, (v.Z - z) * .9) / w); F = np.minimum(F, f / w)
    m = (D < 1) & ~v.on; n = len(cols)
    for j in range(n): v.put(m & (F < 1 - j / n * .92), cols[j], glow=glow)
    return m
def spark(v, x, y, r, cols=VOLT, z=4., n=6, lean=.3):
    """번개가 닿은 자리에서 튀는 불똥"""
    for i in range(n): a = lean + i * 2 * PI / n; k = 1 if i % 2 else .7; lines(v, [(x + np.cos(a) * r * .3, y + np.sin(a) * r * .3), (x + np.cos(a) * r * k, y + np.sin(a) * r * k)], 1.25, .5, cols[1:], .9, z=z)
def shard(v, x, y, a, long, r, z=0., cols=ICEY, glow=.2, base=.34, butt=.70):
    """깎은 얼음 한 자루: (x, y) 에서 a 쪽으로 자란다. 모서리 하나가 희게 선다. butt 는 밑동의 굵기
    빛(glow)은 0 이거나 .2 부터: .07 과 .13 은 몸의 눈과 머리카락을 나타내는 표시라 그림에서는 까맣게 나온다"""
    w = tilt(v, x, y, a - PI / 2, z); t = w.Y / long; k = r * np.where(t < base, butt + (1 - butt) * t / base, np.clip((1 - t) / (1 - base), 0, 1) ** .85); m = (t > 0) & (t < 1) & (np.maximum(abs(w.X), abs(w.X) * .5 + abs(w.Z) * .95) < k); f = w.X / np.maximum(k, .3)
    for lo, hi, c in ((-9, -.30, 3), (-.30, -.02, 4), (-.02, .52, 2), (.52, 9, 1)): v.put(m & (f >= lo) & (f < hi), cols[c], .22, glow=glow + (.25 if c == 4 else 0))
    v.put(m & (t < .10), cols[0], .25, glow=glow); return m
def flames(v, T, cols=BLAZE, z0=-3., z1=1., step=1.5, glow=.85):
    """불길 여러 갈래를 한 덩이로: 가장자리는 짙고 속은 희다"""
    q = np.zeros(v.n, bool)
    for a, b, c, r in T: q |= tongue(v, (a, b, c), r)
    return layers(v, q & ~v.on, z0, z1, cols, step, glow)
def rock(v, x, y, r, z=0., cols=CHAR, hot=NOVA, seed=1.):
    """모난 돌덩이. 금마다 불빛이 샌다"""
    X, Y, Z = v.X - x, v.Y - y, v.Z - z; d = np.sqrt(X * X + Y * Y + Z * Z); a = np.arctan2(Y, X); k = r * (1 + .07 * np.sin(a * 5 + seed) + .05 * np.sin(Z * .9 + a * 3 + seed * 2)); m = d < k; dye(v, m, (cols, dict(bias=.06, blot=.16, deep=1.2)))
    if hot is not None: q = np.minimum(abs(X * .9 + .8 * np.sin(Y * .9 + seed) - r * .18), np.minimum(abs(Y * .9 - X * .35 + .8 * np.sin(X * .8 + seed * 2) + r * .2), abs(Y * .6 + X * .9 + .7 * np.sin(Y + seed) + r * .55))); f = m & (Z > 0); v.put(f & (q < .95), hot[1], .2, glow=.8); v.put(f & (q < .5), hot[2], .2, glow=.95)
    return m
def ghost(v, x, y, s, z=0., tail=((0, 11), (-3.2, 8.5), (3.4, 8.0)), sway=1.6, cols=SHADE, hot=SPIRIT):
    """불타는 해골 넋: 해골 뒤로 넋의 불길이 솟는다"""
    death(v, x, y, z + 2, s, cols, [0xffffff, 0xd8fff0]); flames(v, [((x + dx * .5 * s, y + 1.4 * s), (x + (dx + sway) * s, y + h * .62 * s), (x + (dx * 1.25 - sway * .4) * s, y + h * s), (3.9 if i == 0 else 2.7) * s) for i, (dx, h) in enumerate(tail)] + [((x, y - 1 * s), (x, y + 1 * s), (x, y + 3.5 * s), 5.1 * s)], hot, z - 3, z, 1.25 * s, .8); v.g[v.on & (v.Z > z) & (v.g == 0) & (np.hypot(v.X - x, v.Y - y + .6 * s) < 5.4 * s)] = .22
def paper(v, x, y, a, s=1., z=0., hot=None):
    """부적 한 장: 누런 종이에 붉은 글"""
    w = tilt(v, x, y, a, z); m = (abs(w.X) < 3.7 * s) & (abs(w.Y) < 7.4 * s) & (abs(w.Z + .05 * w.X ** 2 / s) < .95); dye(v, m, (TALIS, dict(bias=.05, blot=.05))); f = m & (w.Z > -.4); X, Y = w.X / s, w.Y / s; q = (abs(X) < .55) & (abs(Y) < 5.6) | (abs(Y - 4.2) < .55) & (abs(X) < 2.3) | (abs(Y - 1.4 - .25 * abs(X)) < .6) & (abs(X) < 2.4) | (abs(np.hypot(X, Y + 2.4) - 1.9) < .55); c = hot or [0xb0141a, 0xd8262a]; v.put(f & q, c, .2, glow=.3 if hot is None else .9)
    v.tint(m & (abs(abs(w.Y) - 7.0 * s) < .6), TALIS[:2]); return m

# ---- 벼락: 요괴에서 요괴로 옮겨 튀는 번개
@icon('sk-bolt', (.1, .1, 0), halo=.8)
def bolt():
    """번개 사슬: 한 놈을 때리고 다음 놈으로 튀는 벼락"""
    v = grid(16, 16, 9, 501); skully(v, -7.2, -8.0, 1.42, VOLT[1:], z=0); skully(v, 9.6, -3.4, 1.12, VOLT[1:], z=-2)
    zap(v, [(-10.6, 15.6), (-3.6, 9.4), (-9.6, 6.0), (-5.6, -2.0)], 2.7, z=5); zap(v, [(-5.6, -3.0), (-1.4, 3.6), (1.8, 1.2), (5.4, 7.0), (9.4, .6)], 2.1, z=5); zap(v, [(9.6, 1.6), (13.6, 7.0), (10.6, 9.2), (14.6, 15.0)], 1.5, z=3)
    spark(v, -5.6, -2.6, 5.4, z=6); spark(v, 9.4, 1.0, 4.4, z=5, lean=.8); return v
@icon('sk-bolt-0', (.1, .1, 0), halo=.8)
def bolt0():
    """갈라지는 벼락: 한 줄기가 두 갈래로"""
    v = grid(16, 16, 6, 502); zap(v, [(2.0, 15.6), (-2.8, 9.6), (2.8, 7.2), (-.4, 1.6)], 3.1, z=1, ends=(.5, .8)); zap(v, [(-.4, 2.6), (-6.6, -2.2), (-3.8, -6.4), (-11.6, -14.6)], 2.6, z=1, ends=(.9, .2)); zap(v, [(-.4, 2.6), (6.0, -1.0), (4.2, -6.0), (12.0, -13.6)], 2.6, z=1, ends=(.9, .2))
    zap(v, [(-4.6, -4.4), (-10.6, -3.4), (-14.6, -6.4)], 1.5, z=0); zap(v, [(5.0, -3.8), (10.6, -2.4), (14.8, -4.6)], 1.5, z=0); return v
@icon('sk-bolt-1', (.1, .1, 0), halo=.8)
def bolt1():
    """되돌아오는 벼락: 끝에서 꺾여 돌아온다"""
    v = grid(16, 14, 6, 503); zap(v, [(-15.0, 9.4), (-7.4, 11.4), (-4.2, 5.6), (4.0, 9.6), (7.0, 4.4), (14.0, 2.4), (9.0, -3.4), (1.4, -2.0), (-1.0, -7.4), (-5.4, -6.0)], 2.5, z=1, ends=(.25, 1.))
    v.put(poly(v, [(-15.6, -6.6), (-4.4, 1.6), (-5.0, -5.6), (-2.4, -13.4)]) & (abs(v.Z - 1) < 2.0) & ~v.on, VOLT[1], glow=.85); v.put(v.on & poly(v, [(-12.8, -6.5), (-6.4, -1.8), (-6.8, -5.9), (-4.8, -10.6)]), VOLT[2:], .4, glow=.9); return v
@icon('sk-bolt-2', (.1, .1, 0), halo=.75)
def bolt2():
    """당기는 벼락: 떼를 한가운데로 끌어당긴다"""
    v = grid(16, 16, 8, 504)
    for i in range(4):
        a = PI / 4 + i * PI / 2; c, s = np.cos(a), np.sin(a); P = [(c * r - s * o, s * r + c * o) for r, o in ((18.6, 0), (14.4, 1.9), (12.0, -1.7), (7.4, 0))]; zap(v, P, 1.9, z=0, ends=(.3, .9)); w = tilt(v, c * 4.0, s * 4.0, a + PI / 2, 1); t = (w.Y < .2) & (w.Y > -5.8) & (abs(w.X) < (.2 - w.Y) * .74) & (abs(w.Z) < 1.7); v.put(t, VOLT[1], glow=.85); v.put(t & (w.Y < -1.4) & (w.Y > -4.9) & (abs(w.X) < (-1.0 - w.Y) * .62), VOLT[2], glow=.9)
    skully(v, 0, .3, 1.02, VOLT[1:], z=4); return v
@icon('sk-bolt-l', (.16, .12, 0), halo=.7)
def bolt_l():
    """멀리 튀는 벼락: 멀리 선 두 쇠기둥 사이를 건너뛴다"""
    v = grid(16, 14, 7, 505)
    for s in (-1, 1): w = tilt(v, s * 11.8, 0); dye(v, w.rod(-13.0, -3.2, 3.6, 2.2), (ROCK, dict(bias=.04, blot=.12))); dye(v, w.rod(-3.6, 1.0, 1.5, 1.2), (IRON[1:5], dict(gloss=.3))); dye(v, v.ell((s * 11.8, 2.2, 0), (2.9, 2.9, 2.9)), (GOLD[1:], dict(bias=.1, gloss=.3))); dye(v, w.rod(-4.6, -3.2, 2.9, 2.9), (GOLD[:4], {}))
    zap(v, [(-11.6, 3.0), (-9.0, 10.0), (-4.8, 6.4), (-1.0, 12.6), (2.8, 6.8), (7.0, 11.4), (11.6, 3.0)], 2.5, z=2, ends=(.7, .7)); zap(v, [(-10.4, 1.6), (-5.6, .6), (-2.0, 4.0), (2.6, -.4), (6.2, 2.6), (10.4, 1.4)], 1.4, z=1, ends=(.5, .5)); return v
@icon('sk-bolt-t', (.36, .14, 0), halo=.7)
def bolt_t():
    """천둥: 벼락을 새긴 뇌공의 북"""
    v = grid(16, 16, 9, 506); q = np.hypot(v.X, v.Y); dye(v, (q < 14.2 - .012 * v.Z ** 2 * 1.2) & (abs(v.Z) < 6.4), (RED, dict(bias=.02, blot=.10))); dye(v, (q < 12.3) & (v.Z > 5.0) & (v.Z < 7.4), (CREAM, dict(bias=.05, blot=.05))); dye(v, (q > 11.6) & (q < 14.8) & (v.Z > 4.2) & (v.Z < 7.4), (GOLD[:4], dict(bias=.03, gloss=.3)))
    for i in range(12): a = i * PI / 6 + .26; dye(v, v.ell((np.cos(a) * 13.2, np.sin(a) * 13.2, 7.2), (1.1, 1.1, 1.1)), (GOLD[2:], dict(bias=.12)))
    B = [(4.6, 10.6), (-6.4, -1.2), (-.6, -1.2), (-4.2, -10.8), (7.0, 2.0), (1.2, 2.0)]; m = poly(v, B) & (v.Z > 6) & (v.Z < 8.9); G = nd.binary_dilation(poly(v, B)[:, :, 0], iterations=1)[:, :, None]; v.put(v.on & G & (v.Z > 6), 0x5c2408); v.put(m, VOLT[1], glow=.9); d = nd.distance_transform_edt(poly(v, B)[:, :, 0])[:, :, None]; v.put(m & (d > 1.5), VOLT[2], glow=.95); v.put(m & (d > 2.5), VOLT[3], glow=1.); return v

# ---- 서리: 얼려 세우고 깨뜨린다
@icon('sk-ice', (.16, .14, 0), halo=.6)
def ice():
    """얼음 기둥: 땅을 뚫고 솟은 얼음"""
    v = grid(16, 16, 11, 511)
    for x, a, l, r, z in ((-6.2, .36, 19, 3.5, -3), (6.6, -.32, 20.5, 3.6, -3), (0, .03, 29, 5.0, 0), (-10.4, .66, 11.5, 2.5, 2), (10.8, -.66, 12, 2.6, 2), (-4.4, .20, 13.5, 3.0, 5), (5.0, -.24, 12.5, 2.9, 5)): shard(v, x, -14.0, PI / 2 + a, l, r, z)
    return v
@icon('sk-ice-0', (.18, .34, 0), halo=.6)
def ice0():
    """깊은 얼음: 얼음 속에 갇힌 요괴"""
    v = grid(15, 16, 10, 512); w = tilt(v, 0, -2.0, .05); b = (abs(w.X) < 11.4) & (abs(w.Y) < 11.6) & (abs(v.Z) < 7.6) & (abs(w.X) + abs(w.Y) < 21.4) & (abs(w.X) + abs(v.Z) < 17.4) & (abs(w.Y) + abs(v.Z) < 17.4); dye(v, b, (ICEY[1:4], dict(bias=.0, blot=.05))); v.g[b] = .2; f = b & (v.Z > 4)
    for k, c in ((.30, 3), (.62, 3)): v.put(f & (abs(w.X - w.Y * .9 - 22 * (k - .5) * 2.1) < 1.5) & (abs(np.hypot(w.X, w.Y)) > 8.4), ICEY[c], glow=.3)
    death(v, 0, -2.6, 4.6, 2.0, NUMB, FROST[2:]); v.put(b & (abs(w.X) + abs(w.Y) > 20.2), ICEY[4], glow=.4); v.put(b & ((abs(w.X) > 10.4) | (abs(w.Y) > 10.6)) & (v.Z > 6.0), ICEY[4], glow=.4)
    for x, a, l, r, z in ((-8.6, .28, 9.4, 2.5, 1), (-2.4, .06, 8.0, 2.3, -2), (7.4, -.22, 10.4, 2.7, 0)): shard(v, x, 8.0, PI / 2 + a, l, r, z)
    return v
@icon('sk-ice-1', (.1, .1, 0), halo=.7)
def ice1():
    """튀는 얼음 조각: 깨지며 사방으로 튄다"""
    v = grid(16, 16, 7, 513)
    for i, (a, r, l, k) in enumerate(((.36, 5.4, 11.0, 2.9), (1.22, 6.6, 8.4, 2.2), (2.10, 5.4, 11.4, 2.9), (2.98, 6.8, 7.8, 2.1), (3.80, 5.4, 11.6, 3.0), (4.68, 6.4, 8.8, 2.4), (5.54, 5.6, 11.0, 2.8))): shard(v, np.cos(a) * r, np.sin(a) * r, a, l, k, (i % 3) - 1, base=.36, butt=.22)
    flash(v, 8.2, 2.3, FROST[1:] + [0xffffff], .32, 3.0, k=6); bits(v, [(-3.4, 12.0, .8), (12.6, 8.8, .7), (8.6, -2.6, .7), (-12.6, -3.0, .8), (-3.0, -9.0, .7)], FROST[2:], .9); return v
@icon('sk-ice-2', (.12, .62, 0), halo=.6)
def ice2():
    """서릿발 고리: 몸 둘레로 돌려 솟은 서릿발"""
    v = grid(16, 11, 16, 514); d = np.hypot(v.X, v.Z); m = (v.Y > -9.6) & (v.Y < -7.6) & (d < 14.4 + .7 * np.sin(np.arctan2(v.Z, v.X) * 7)); dye(v, m, (NUMB[:4], dict(bias=-.04, blot=.16))); v.put(m & (v.Y > -8.6) & (abs(d - 5.2) < .9), FROST[2], .3, glow=.8); v.put(m & (v.Y > -8.6) & (d < 3.0), FROST[1:3], .4, glow=.6)
    for i in range(11): a = i * 2 * PI / 11 - 1.57; c, s = np.cos(a), np.sin(a); h = (13.0 if i % 2 else 16.5) * (1 - .38 * max(0, s)); r = 2.3 if i % 2 else 2.9; A, B = np.array((c * 9.8, -8.4, s * 9.8)), np.array((c * 13.2, -8.4 + h, s * 13.2)); q = v.cap(A, B, r, .35); dye(v, q, (ICEY, dict(bias=-.04, blot=.03))); v.put(v.on & q & v.cap(A + (-.7, 1, r * .8), B + (-.1, 0, .4), .75, .5), ICEY[4], glow=.45)
    return v
@icon('sk-ice-l', (.1, .1, 0), halo=.55)
def ice_l():
    """날 선 얼음: 칼날처럼 벼린 얼음 한 자루"""
    v = grid(16, 16, 7, 515); a = PI / 4; c = np.cos(a); w = tilt(v, -12.6, -12.6, a - PI / 2); t = w.Y / 36.5; k = 5.3 * np.where(t < .2, .5 + 2.5 * t, np.clip((1 - t) / .8, 0, 1) ** .7); m = (t > 0) & (t < 1) & (abs(w.X) < k) & (abs(w.Z) < 2.6 * np.clip(1.15 - abs(w.X) / np.maximum(k, .3), .22, 1)); f = w.X / np.maximum(k, .3)
    for lo, hi, n in ((-9, -.72, 4), (-.72, -.10, 3), (-.10, .10, 4), (.10, .70, 1), (.70, 9, 2)): v.put(m & (f >= lo) & (f < hi), ICEY[n], .18, glow=.4 if n == 4 else .2)
    for t0, s in ((.30, 1), (.48, -1), (.62, 1)): u = m & (abs(w.Y - t0 * 36.5 - w.X * s * .9) < .55) & (w.X * s > .4); v.put(u, ICEY[4], glow=.4)
    u = tilt(v, 4.0, 7.6, .0, 3.0); g = (abs(u.X) ** .55 + abs(u.Y) ** .55 < 6.6 ** .55) & (abs(u.Z) < 1.3); v.put(g, FROST[2], glow=.9); v.put(g & (abs(u.X) ** .55 + abs(u.Y) ** .55 < 5.2 ** .55), 0xffffff, glow=1.); return v
@icon('sk-ice-t', (.1, .1, 0), halo=.7)
def ice_t():
    """한겨울: 여섯 모 눈꽃"""
    v = grid(16, 16, 5, 516); q = np.zeros(v.n, bool)
    for i in range(6):
        w = tilt(v, 0, 0, i * PI / 3); q |= (abs(w.X) < 1.55) & (w.Y > 0) & (w.Y < 15.4)
        for y, l in ((6.2, 5.2), (10.6, 3.8)): q |= (abs(w.Y - y - abs(w.X) * .62) < 1.35) & (abs(w.X) < l) & (w.Y > 0)
    q |= np.hypot(v.X, v.Y) < 4.4; layers(v, q, -2.2, .8, FROST[:1] + FROST[1:2] + FROST[2:3] + FROST[3:], .8, .6); flash(v, 3.6, 1.6, FROST[2:] + [0xffffff], PI / 6, 2.6, k=6); return v

# ---- 불바다: 바닥을 태우고 그 위로 떼를 끈다
def embers(v, y, rx, rz, seed=0.):
    """불붙은 땅: 까맣게 탄 흙에 불빛이 갈라져 있다"""
    m = soil(v, y, rx, rz, CHAR[:4], 3.4, seed); q = np.minimum(abs(np.sin(v.X * .52 + v.Z * .3 + seed)), abs(np.sin(v.Z * .6 - v.X * .22 + seed * 2))); v.put(m & (v.Y > y - 1.6) & (q < .24), BLAZE[1:3], .4, glow=.9); return m
@icon('sk-fire', (.26, .14, 0), halo=.85)
def fire():
    """불바다: 바닥 가득 일렁이는 불"""
    v = grid(16, 16, 12, 521); embers(v, -10.0, 15.2, 11.0, 1)
    flames(v, [((-11.0, -10.0), (-14.0, -4.6), (-11.0, 1.0), 2.8), ((11.4, -10.0), (14.4, -4.0), (11.0, 2.4), 2.9), ((-6.0, -10.0), (-8.8, -1.0), (-5.0, 7.0), 3.8), ((6.0, -10.0), (9.0, .6), (4.6, 9.4), 3.9), ((0, -10.0), (-3.4, 4.0), (1.8, 15.4), 4.8)], BLAZE, -5, -1, 1.7)
    flames(v, [((-9.0, -10.4), (-9.8, -6.0), (-7.4, -2.4), 2.0), ((8.4, -10.4), (10.0, -5.6), (7.4, -1.4), 2.1), ((-2.6, -10.4), (-4.2, -4.6), (-1.0, .4), 2.5), ((3.6, -10.4), (5.0, -5.6), (2.6, -2.0), 2.1)], BLAZE[1:], 4, 6.5, 1.1, .95); return v
@icon('sk-fire-0', (.16, .1, 0), halo=.8)
def fire0():
    """번지는 불: 쓰러진 요괴에서 옆으로 옮겨붙는다"""
    v = grid(16, 15, 9, 522); death(v, 0, -7.0, 3, 1.75, CHAR[1:] + [0xb08a7c], BLAZE[2:])
    flames(v, [((0, -8.0), (-3.6, 4.0), (1.4, 14.4), 6.0), ((-4.4, -8.0), (-7.6, 0), (-4.4, 6.4), 3.6), ((4.4, -8.0), (8.0, .8), (4.8, 8.0), 3.6)], BLAZE, -4, -1, 1.7)
    for s in (-1, 1): flames(v, [((s * 12.0, -12.6), (s * 14.4, -7.0), (s * 11.6, -1.6), 3.1), ((s * 9.2, -12.6), (s * 8.4, -9.6), (s * 9.4, -6.6), 2.0)], BLAZE, 1, 3.4, 1.2, .9)
    bits(v, [(-9.0, 1.6, .7), (9.4, 2.8, .7), (-11.6, 4.6, .6), (11.4, 6.0, .6)], BLAZE[2:], 1.); return v
@icon('sk-fire-1', (.2, .1, 0), halo=.85)
def fire1():
    """불기둥: 땅에서 곧게 치솟는 불"""
    v = grid(14, 17, 9, 523); embers(v, -12.6, 12.0, 7.6, 3); t = np.clip((v.Y + 12.6) / 26, 0, 1); q = (abs(v.X - .6 * np.sin(v.Y * .42)) < 4.2 + .6 * np.sin(v.Y * .8 + .6) + 4.0 * np.clip(1 - t * 5, 0, 1) ** 1.6) & (v.Y > -12.6) & (v.Y < 8.6)
    for a, b, c, r in (((0, 7.0), (1.8, 12.6), (-.8, 16.8), 4.8), ((-2.6, 4.0), (-8.2, 7.6), (-6.6, 14.0), 2.7), ((2.6, 3.4), (8.4, 8.0), (6.4, 13.0), 2.7), ((-4.0, -12.0), (-10.8, -9.6), (-11.8, -2.6), 2.9), ((4.0, -12.0), (11.0, -9.6), (11.8, -1.6), 2.9), ((-3.0, -4.0), (-7.4, -2.0), (-7.4, 3.2), 1.9), ((3.0, -5.6), (7.6, -3.6), (7.6, 1.6), 1.9)): q |= tongue(v, (a, b, c), r)
    layers(v, q & ~v.on, -4, 0, BLAZE, 1.35, .9); return v
@icon('sk-fire-2', (.1, .1, 0), halo=.8)
def fire2():
    """발자국 불: 지나간 발자국마다 불이 붙는다"""
    v = grid(16, 16, 6, 524)
    for x, y, a in ((-6.6, -6.4, -.30), (6.0, 4.0, -.30)):
        w = tilt(v, x, y, a, 0); S = (abs(w.X) / 4.3) ** 2.2 + (abs(w.Y - 2.6) / 5.4) ** 2.2 < 1; H = (abs(w.X) / 3.3) ** 2.2 + (abs(w.Y + 6.6) / 2.7) ** 2.2 < 1; p = S | H; rim = nd.binary_dilation(p[:, :, 0], iterations=1)[:, :, None] & ~p
        flames(v, [((x - 2.6, y + 2), (x - 5.6, y + 6.4), (x - 3.4, y + 10.4), 2.4), ((x + 3.0, y + 4.0), (x + 6.4, y + 8.0), (x + 4.0, y + 11.6), 2.3), ((x + .6, y + 5.0), (x - .8, y + 9.6), (x + 1.6, y + (14.0 if y < 0 else 12.0)), 2.7)], BLAZE, -4, -2, 1.1, .85); v.put(rim & (abs(v.Z) < 1.5), BLAZE[2:], .4, glow=1.); dye(v, p & (abs(v.Z) < 1.1), (CHAR[:3], dict(bias=-.05, blot=.2))); v.put(p & v.on & (v.Z > 0) & (abs(np.sin(w.Y * 1.25)) < .30) & (abs(w.X) < 2.6) & S, BLAZE[1:3], .4, glow=.9)
    return v
@icon('sk-fire-l', (.1, .1, 0), halo=.4)
def fire_l():
    """가벼운 도포: 바람을 탄 자락"""
    v = grid(16, 16, 7, 525); up = np.clip((11.5 - v.Y) / 24, 0, 1); cx = 4.2 - 9.5 * up ** 1.7; half = 4.0 + 6.6 * up ** 1.2; hem = -12.4 + 1.5 * np.sin(v.X * .62) + .22 * (v.X + 5); b = (v.Y < 11.6) & (v.Y > hem) & (abs(v.X - cx) < half) & (abs(v.Z) < 3.4); dye(v, b, (ROBE, dict(bias=.04, blot=.07))); fold = abs(np.sin((v.X - cx) / np.maximum(half, 1) * 5.2)) < .20; v.nudge(b & fold & (v.Y < 3), -1); v.put(b & (v.Y < hem + 1.7), GOLD[2:4], .3); v.put(b & (abs(v.Y - .6 + .2 * (v.X - 3)) < 1.15), GOLD[1:4], .3)
    for pts, r0, r1 in (([(7.4, 9.0, 1.4), (12.0, 4.6, 2.4), (12.4, -.6, 3.0)], 3.1, 4.1), ([(1.4, 9.0, 1.4), (-5.4, 7.6, 2.4), (-10.6, 8.6, 3.0)], 3.1, 4.1)): q = v.line(pts, r0, r1); dye(v, q, (ROBE[1:], dict(bias=.05, blot=.05))); e = np.array(pts[-1]); d = np.array(pts[-1]) - np.array(pts[-2]); d /= np.linalg.norm(d); v.put(q & ((v.X - e[0]) * d[0] + (v.Y - e[1]) * d[1] > 1.6), GOLD[2:4], .3)
    for s in (-1, 1): dye(v, v.cap((4.4 + s * 3.0, 12.6, 2.4), (4.0 - s * .6, 4.2, 4.0), 1.35, 1.1), (CLOTH[2:], dict(bias=.08)))
    for x, y, l in ((-15.0, 1.6, 7.0), (-15.4, -3.4, 5.0), (-14.0, 13.6, 7.6)): lines(v, [(x + l, y + .5), (x, y)], 1.1, .5, BLAZE[2:], .9, z=-2)
    return v
@icon('sk-fire-t', (.1, .1, 0), halo=.85)
def fire_t():
    """온 땅이 불: 산줄기를 삼킨 불"""
    v = grid(16, 16, 8, 526)
    for P, z, c in (([(-16, -14), (-16, -6.4), (-9.6, 1.4), (-4.4, -5.0), (1.6, 4.4), (8.0, -4.2), (11.6, -.6), (16, -6.0), (16, -14)], 1.0, CHAR[1:4]), ([(-16, -14.6), (-16, -10.4), (-11.0, -6.6), (-5.0, -10.8), (-1.4, -7.4), (5.4, -12.0), (10.4, -7.0), (16, -11.4), (16, -14.6)], 4.4, CHAR[:3])): m = poly(v, P) & (abs(v.Z - z) < 1.8); dye(v, m, (c, dict(bias=.02, blot=.12))); e = m & ~np.concatenate([m[:, 1:], np.zeros_like(m[:, :1])], 1); v.put(e, BLAZE[2:], .4, glow=1.)
    flames(v, [((-13.0, -12.0), (-15.6, 0), (-12.0, 8.6), 3.6), ((-7.4, -10.0), (-10.4, 5.0), (-5.6, 12.6), 4.4), ((0, -10.0), (-2.8, 8.0), (2.0, 16.4), 5.2), ((7.6, -10.0), (11.4, 4.0), (7.0, 13.0), 4.4), ((13.2, -12.0), (16.0, -1.0), (12.4, 7.4), 3.4)], BLAZE, -5, -2, 1.8)
    for x, y in ((-7.6, -12.2), (2.2, -12.6), (12.0, -12.4)): v.put(v.on & (np.hypot(v.X - x, (v.Y - y) * 1.5) < 1.5) & (v.Z > 3), BLAZE[1:3], .4, glow=.9)
    return v

# ---- 별똥: 끝까지 모았다가 한 번에 떨어뜨린다
@icon('sk-star', (.1, .1, 0), halo=.8)
def meteor():
    """별똥별: 꼬리를 끌며 떨어지는 달아오른 돌"""
    v = grid(16, 16, 9, 531); rock(v, -5.8, -6.2, 7.2, 1.5, seed=1.4)
    flames(v, [((-5.8, -6.2), (4.0, 2.4), (15.2, 14.8), 8.6), ((-9.4, -1.4), (-1.0, 6.8), (6.4, 15.4), 4.4), ((-1.0, -9.4), (7.4, -1.6), (15.6, 5.4), 4.4)], NOVA, -4, -1, 1.9); moon(v, -5.8, -6.2, -3 * PI / 4, 9.0, 2.2, NOVA[1:], .95, 1.6, .9); bits(v, [(-14.0, -3.0, .8), (-2.6, -15.0, .8), (-13.6, 2.4, .6), (3.4, -14.4, .6)], NOVA[2:], 1.); return v
@icon('sk-star-0', (.1, .1, 0), halo=.75)
def star0():
    """뒤따르는 별: 큰 별 뒤로 작은 별 셋"""
    v = grid(16, 16, 9, 532)
    for x, y, r, l, z in ((10.0, 9.0, 1.9, 4.8, -3), (8.0, -3.4, 2.4, 6.4, 0), (-2.6, 8.0, 2.4, 6.4, 0), (-6.8, -7.2, 5.4, 13.0, 1)):
        rock(v, x, y, r, z + 1.2, seed=x, hot=NOVA if r > 3 else None); flames(v, [((x, y), (x + l * .5, y + l * .42), (x + l, y + l), r * 1.34), ((x - r * .6, y + r * .6), (x + l * .2, y + l * .5), (x + l * .5, y + l * .96), r * .7), ((x + r * .6, y - r * .6), (x + l * .5, y + l * .2), (x + l * .96, y + l * .5), r * .7)], NOVA, z - 3, z - .6, 1.5 if r > 4 else .8, .9)
    return v
@icon('sk-star-1', (.2, .92, 0), halo=.8)
def star1():
    """달아오른 구덩이: 별이 떨어진 자리가 끓는다"""
    v = grid(16, 11, 16, 533); d = np.hypot(v.X, v.Z); a = np.arctan2(v.Z, v.X); rim = 11.0 + .9 * np.sin(a * 5) + .5 * np.sin(a * 11 + 1); top = np.where(d < rim, -7 + 7.0 * (np.clip(d - 5.0, 0, 9) / (rim - 5.0)) ** 1.5, .0 - (d - rim) * 1.7); m = (v.Y < top) & (v.Y > -10) & (d < 15.6); dye(v, m, (ROCK[:4], dict(bias=.05, blot=.16))); f = m & (v.Y > top - 2.2)
    v.put(f & (d < 9.2), NOVA[1], .2, glow=.85); v.put(f & (d < 7.4), NOVA[2], .2, glow=.95); v.put(f & (d < 4.8), NOVA[3], .1, glow=1.); q = abs(np.sin(a * 4 + .5 * np.sin(d * .9))) < .16; v.put(f & q & (d > 8) & (d < 14.6), NOVA[1:3], .4, glow=.85)
    for i in range(9): t = i * 2 * PI / 9 + .4; k = 1 - .35 * max(0, np.sin(t)); dye(v, v.ell((np.cos(t) * 12.0, -.4, np.sin(t) * 12.0), ((2.1 + .6 * (i % 2)) * k, (2.3 + .5 * (i % 3)) * k, 2.0 * k)), (ROCK, dict(bias=.06, blot=.16)))
    for x, z, h in ((-3.0, 2.0, 7.0), (3.4, -1.0, 9.4), (.6, 4.4, 5.4)): v.put(v.cap((x, -6, z), (x + .8, -6 + h, z), 1.1, .5) & ~v.on, NOVA[2:], .3, glow=1.)
    return v
@icon('sk-star-2', (.1, .1, 0), halo=.8)
def star2():
    """끌어당기는 별: 소용돌이치며 빨아들인다"""
    v = grid(16, 16, 7, 534); s = star(v, (0, 0, 2.0), 7.4, .44, 2.3); v.put(s, NOVA[2], glow=.9); D = nd.distance_transform_edt(np.pad(s.any(2), 1))[1:-1, 1:-1][:, :, None]; v.put(s & (D > 1.6), NOVA[3], glow=1.)
    for i in range(3): lines(v, spin(15.6, 6.4, i * 2 * PI / 3 + .4, .52, 26), 2.5, .8, [NOVA[2], NOVA[1], NOVA[1], NOVA[0]], .8, z=-1)
    for a, r, k in ((.15, 13.2, 1.7), (2.3, 13.6, 1.5), (4.4, 13.0, 1.8), (1.25, 9.6, 1.0), (5.5, 9.8, 1.0)): rock(v, np.cos(a) * r, np.sin(a) * r, k, 1.6, hot=None, seed=a)
    return v
@icon('sk-star-l', (.1, .1, 0), halo=.65)
def star_l():
    """별빛 눈: 눈동자에 별이 박힌 눈, 은빛 눈썹"""
    v = grid(16, 15, 6, 535); w = tilt(v, 0, -3.0, .10); k = np.clip(1 - (w.X / 14.6) ** 2, 0, 1); up, lo = 8.4 * k ** .62 + .05 * w.X, -7.4 * k ** .8 + .05 * w.X; E = (w.Y < up) & (w.Y > lo) & (abs(w.X) < 14.4); m = E & (v.Z > -3) & (v.Z < 1.6 - .008 * w.X ** 2); dye(v, m, ([0x8f86b8, 0xb8b0da, 0xdcd6f2, 0xf6f2ff], dict(bias=.10, blot=.03))); f = m & (v.Z > -1); d = np.hypot(w.X, w.Y - .3)
    v.put(f & (d < 7.8), 0x1c0e3a); v.put(f & (d < 6.9), [NOVA[0], 0x6a30c4], .4, glow=.6); v.put(f & (d < 6.9) & (w.Y < .2), NOVA[1:3], .4, glow=.85); n = abs(w.X) ** .6 + abs(w.Y - .3) ** .6; q = (abs(v.Z - 1.8) < 1.5); v.put(q & (n < 6.4 ** .6), NOVA[2], glow=.95); v.put(q & (n < 5.2 ** .6), 0xffffff, glow=1.); v.put(f & (np.hypot(w.X - 3.8, w.Y - 4.4) < 1.0), 0xffffff, glow=1.)
    T = (w.Y > up - 1.0) & (w.Y < up + 2.0 + .06 * np.maximum(w.X, 0)) & (abs(w.X) < 14.8) & (abs(v.Z - .8) < 2.4); dye(v, T, (NIGHTS[:3], dict(bias=.02))); B = (w.Y < lo + .8) & (w.Y > lo - .8) & (abs(w.X) < 13.4) & (abs(v.Z - .2) < 1.9); dye(v, B, (NIGHTS[:3], dict(bias=.02)))
    for x, y, l in ((12.4, 3.6, 3.6), (9.0, 6.6, 3.4)): dye(w, w.cap((x, y, .8), (x + l * .9, y + l, .4), 1.3, .5), (NIGHTS[:3], {}))
    for s0, s1, r0, r1 in (((-12.6, 10.6, 1), (-3.0, 14.6, 1.4), 1.1, 2.1), ((-3.0, 14.6, 1.4), (11.6, 13.2, 1), 2.1, .8)): dye(w, w.cap(s0, s1, r0, r1), ([0x6c789c, 0x97a3c4, 0xc6cfe4, 0xf0f4fc], dict(bias=.08)))
    return v
@icon('sk-star-t', (.1, .1, 0), halo=.75)
def star_t():
    """칠성: 밤하늘에 이어진 일곱 별"""
    v = grid(16, 16, 5, 536); q = np.hypot(v.X, v.Y); dye(v, (q < 15.6) & (v.Z < -.6) & (v.Z > -3), (NIGHTS[:4], dict(bias=.0, blot=.12))); v.put((q < 15.6) & (q > 14.3) & (v.Z < 0) & (v.Z > -3), NOVA[:2], .3, glow=.5); S = [(-11.0, 7.2), (-6.0, 8.0), (-2.4, 4.4), (1.8, 1.6), (1.4, -5.0), (8.6, -6.4), (10.2, .6)]
    lines(v, S + [S[3]], .8, .8, [NOVA[1], NOVA[2]], .7, z=.4)
    for i, (x, y) in enumerate(S): R = (3.5, 3.7, 3.5, 3.2, 4.0, 4.3, 4.5)[i]; w = tilt(v, x, y); d = abs(w.X) ** .62 + abs(w.Y) ** .62; m = (d < R ** .62) & (abs(v.Z - 1.2) < 1.6); v.put(m, NOVA[2], glow=.95); v.put(m & (d < (R * .55) ** .62 * 1.25), 0xffffff, glow=1.)
    for x, y in ((-8, -6), (-3, -11), (6, 11), (11.6, 6.6), (-12, .4), (1, 10)): v.put(v.on & (abs(v.X - x) < .6) & (abs(v.Y - y) < .6), NOVA[2:], .4, glow=.9)
    return v

# ---- 강령: 쓰러진 요괴가 내 편으로 일어난다
@icon('sk-soul', (.1, .1, 0), halo=.75)
def soul():
    """혼 부리기: 부린 혼 셋"""
    v = grid(16, 16, 10, 541); ghost(v, 9.6, -7.4, .98, -3, sway=1.0); ghost(v, -9.8, -6.6, 1.0, -3, sway=-1.0); ghost(v, 0, -2.4, 1.86, 2, tail=((.4, 9.6), (-3.0, 7.2), (3.3, 6.6))); return v
@icon('sk-soul-0', (.1, .1, 0), halo=.7)
def soul0():
    """더 큰 떼: 겹겹이 늘어선 혼"""
    v = grid(16, 15, 10, 542)
    for x, y, s, z in ((-9.4, 5.0, .92, -5), (0, 6.2, .98, -5), (9.4, 5.0, .92, -5), (-5.2, -1.6, 1.14, -1), (5.4, -1.6, 1.14, -1), (0, -9.0, 1.3, 3)): ghost(v, x, y, s, z, tail=((.2, 8.0), (-2.9, 6.0), (3.0, 5.6)), sway=.9)
    return v
@icon('sk-soul-1', (.1, .1, 0), halo=.85)
def soul1():
    """터지는 혼: 해골이 안에서부터 갈라져 터진다"""
    v = grid(16, 16, 9, 543); death(v, 0, 0, 3, 1.95, SHADE, [0xffffff]); q = np.zeros(v.n, bool); a = np.arctan2(v.Y + .8, v.X); d = np.hypot(v.X, v.Y + .8); k = np.abs(((a / 6.2832 * 11 + .2) % 1) - .5) * 2; e = 8.6 + 7.2 * k ** 1.6; q = d < e; layers(v, q & ~v.on, -3, -.5, SPIRIT, 1.6, .85)
    f = v.on & (v.Z > 5); c = np.minimum(np.minimum(abs(v.X * .8 - v.Y * .5 + 1.4 + .8 * np.sin(v.Y * 1.1)) + 9 * (v.Y < 2.5), abs(v.X * .9 + v.Y * .4 - 3.2 + .7 * np.sin(v.Y * 1.3)) + 9 * (v.Y < 1.0)), abs(v.X + 4.6 + .5 * v.Y + .6 * np.sin(v.Y * 1.5)) + 9 * (v.Y > .4)); v.put(f & (c < .62), SPIRIT[3], glow=1.); bits(v, [(-12.4, 9.0, .9), (12.8, 8.0, .9), (11.4, -11.0, .9), (-12.0, -10.4, .9)], SPIRIT[2:], 1.); return v
HEART = [0x6e0c18, 0xa31420, 0xd6262c, 0xf0574a, 0xffb0a0]
@icon('sk-soul-2', (.1, .1, 0), halo=.7)
def soul2():
    """돌아오는 혼: 혼이 심장으로 돌아든다"""
    v = grid(16, 16, 8, 544); X, Y = v.X / 7.6, (v.Y + 1.0) / 7.4; h = (X ** 2 + (Y - .62 * np.sqrt(np.abs(X))) ** 2 < .92) & (abs(v.Z) < 4.6 * np.sqrt(np.clip(1.06 - (X ** 2 + (Y - .62 * np.sqrt(np.abs(X))) ** 2), 0, 1))); dye(v, h, (HEART[:4], dict(bias=.06, blot=.05, gloss=.3))); v.put(v.on & (np.hypot((v.X + 3.6) * .8, v.Y - 4.6) < 1.5) & (v.Z > 1), HEART[4], glow=.5)
    lines(v, spin(15.0, 10.6, -2.3, .80, 34, y=.4), .5, 2.6, SPIRIT, .85, z=1); ghost(v, -8.6, -7.4, .86, 3, tail=((-1.6, 4.0), (-3.0, 2.0)), sway=-.8); return v
@icon('sk-soul-l', (.1, .1, 0), halo=.55)
def soul_l():
    """빠른 주문: 잇따라 날아가는 부적"""
    v = grid(16, 15, 7, 545); paper(v, -7.8, -3.4, .52, .96, -3); paper(v, -.6, -.2, .12, 1.10, 0); paper(v, 7.6, 2.4, -.30, 1.26, 3, SPIRIT[1:3])
    for x, y, l in ((-10.4, 9.0, 5.0), (-4.0, 11.8, 5.4), (-13.4, -11.6, 5.0), (-3.6, -11.8, 5.6)): lines(v, [(x - l * .8, y - l * .3), (x + l * .8, y + l * .3)], .5, 1.15, SPIRIT[1:], .9, z=-3)
    return v
@icon('sk-soul-t', (.1, .1, 0), halo=.75)
def soul_t():
    """백귀야행: 달 아래 늘어선 요괴 떼"""
    v = grid(16, 16, 8, 546); q = np.hypot(v.X, v.Y - 1.6); M = (q < 14.2) & (v.Z < -2) & (v.Z > -5); v.put(M, [0xbfeedd, 0xdcfbee, 0xf2fff9], .3, glow=.5); v.put(M & (q > 12.9), SPIRIT[2], glow=.7)
    for x, y, r in ((-5.6, 8.0, 2.2), (4.6, 10.4, 1.6), (8.6, 3.6, 1.9), (-9.6, 2.0, 1.4)): v.put(M & (np.hypot(v.X - x, v.Y - y) < r), [0x9adcc6, 0xaee6d2], .3, glow=.35)
    D = [0x08100f, 0x0f1f1d, 0x18332f]
    def fiend(x, y, s, z, horns):
        dye(v, v.ell((x, y, z), (4.2 * s, 4.0 * s, 2.6 * s), 2.4) | v.ell((x, y - 8.0 * s, z), (6.4 * s, 7.4 * s, 2.8 * s), 2.3), (D, dict(bias=.02)))
        for k, dx, h in horns: dye(v, v.line([(x + k * 2.0 * s, y + 2.6 * s, z), (x + k * (2.0 + dx * .8) * s, y + (3.2 + h * .5) * s, z), (x + k * (2.0 + dx * .6) * s, y + (3.2 + h) * s, z)], 1.35 * s, .45), (D[1:], dict(bias=.05)))
        for k in (-1, 1): u = (v.X - x) * k - 1.7 * s; w = v.Y - y + .2 * s; v.put(v.on & (v.Z > z + .6 * s) & (abs(u) < 1.35 * s) & (w < .5 * u + .75 * s) & (w > -.8 * s), SPIRIT[2:], .3, glow=1.)
        for i in range(4): X = x + (i - 1.5) * 1.05 * s; v.put(v.on & (v.Z > z + .4 * s) & (abs(v.X - X) < .42 * s) & (abs(v.Y - y + 2.2 * s) < .8 * s), SPIRIT[2], glow=.9)
    fiend(-9.6, -4.4, .92, -.5, ((-1, 1.6, 4.2), (1, 1.6, 4.2))); fiend(9.8, -4.0, .96, -.5, ((-1, .6, 2.6), (1, 2.6, 3.0))); fiend(.2, -1.6, 1.36, 2.6, ((-1, 2.2, 4.6), (1, 2.2, 4.6))); v.cut(v.on & (v.Y < -14.2)); return v

# ---- 축지: 제웅을 세워 두고 건너뛴다
def strawman(v, x, y, s, z=0.):
    """짚으로 엮은 제웅"""
    q = v.cap((x, y - 1.0 * s, z), (x, y + 3.6 * s, z), 2.9 * s, 2.3 * s) | v.cap((x - 7.0 * s, y + 2.2 * s, z), (x + 7.0 * s, y + 2.2 * s, z), 1.7 * s) | v.cap((x - 1.0 * s, y - 2.0 * s, z), (x - 3.4 * s, y - 9.0 * s, z), 2.1 * s, 1.9 * s) | v.cap((x + 1.0 * s, y - 2.0 * s, z), (x + 3.4 * s, y - 9.0 * s, z), 2.1 * s, 1.9 * s); dye(v, q, (STRAW, dict(bias=.05, blot=.05))); dye(v, v.ell((x, y + 8.2 * s, z), (3.6 * s, 3.9 * s, 3.3 * s)), (STRAW[1:], dict(bias=.06, blot=.05))); v.tint(v.on & (np.hypot(v.X - x, v.Y - y) < 14 * s) & (np.floor((v.X * .8 + v.Y * .45) / 1.0 + 40) % 3 == 0) & (abs(v.Z - z) < 5 * s), STRAW[:2], grain=.3)
    for px, py, w, h in ((x, y + 4.9 * s, 2.5, .8), (x, y - .4 * s, 3.3, .9), (x - 5.4 * s, y + 2.2 * s, .7, 1.9), (x + 5.4 * s, y + 2.2 * s, .7, 1.9), (x - 2.9 * s, y - 7.4 * s, 2.3, .7), (x + 2.9 * s, y - 7.4 * s, 2.3, .7)): v.put(v.on & (abs(v.X - px) < w * s) & (abs(v.Y - py) < h * s) & (v.Z > z - 4 * s), GRIP[1:3], .3)
@icon('sk-blink', (.1, .1, 0), halo=.65)
def blink():
    """축지: 제웅을 남기고 훌쩍 건너뛴다"""
    v = grid(16, 16, 8, 551); strawman(v, -7.4, -5.4, .94, 2); a = np.linspace(2.72, -.16, 26); P = [(1.2 + 9.6 * np.cos(t), 1.6 + 11.2 * np.sin(t)) for t in a]; lines(v, P, .7, 2.9, FAST, .85, z=-2); T = [(4.2, -.2), (16.0, .6), (10.6, -10.6)]; q = poly(v, T) & ~v.on; layers(v, q, -4, -1, FAST, 1.3, .9)
    for x0, y0, x1, y1 in ((5.0, -9.6, 7.4, -13.8), (10.4, -12.4, 10.4, -15.2), (15.4, -9.8, 13.4, -13.8)): lines(v, [(x1, y1), (x0, y0)], 1.3, .6, FAST[1:], .9, z=-2)
    return v

RIFT = [0x1c4fd0, 0x3f8cff, 0x8fd0ff, 0xf2fbff]
@icon('sk-warp', (.12, .12, 0), halo=.75)
def warp():
    """순간이동: 로브 입은 몸이 왼쪽부터 푸른 칸으로 흩어진다"""
    v = grid(16, 16, 7, 552); r = np.random.default_rng(5); X = v.X - 3.0; gone = X < -1.6 + 1.9 * np.sin(v.Y * .55 + .6) + 1.1 * np.sin(v.Y * 1.3)
    k = np.hypot(X / np.interp(v.Y, [-14, -4, 1.5, 3.4], [9.6, 6.4, 5.0, 3.0]), v.Z / 5.2); robe = (k < 1) & (v.Y > -13.6) & (v.Y < 3.6) & ~gone; dye(v, robe, (ROBE, dict(bias=.08, blot=.04))); v.tint(robe & (v.Y < -9.6) & (v.Y > -12.6), GOLD[2:], grain=.1); v.tint(robe & (abs(X - 1.4 - (v.Y + 2) * .5) < 1.3) & (v.Y > -4) & (v.Z > 0), GOLD[2:], grain=.1)
    hair = v.ell((3.0, 7.6, -.3), (5.9, 5.4, 5.4), 2.3) & ~gone; dye(v, hair, ([0x5c5180, 0x7b739e, 0x9a93bc, 0xbab9d6, 0xe2e0ee], dict(bias=.10, blot=.05))); face = v.ell((3.6, 5.6, 1.6), (4.2, 3.9, 4.6), 2.6) & (v.Z > 2) & ~gone; dye(v, face, ([0xb06a48, 0xd8926a, 0xf2b48c, 0xffd0aa], dict(bias=.16, blot=.03))); v.put(v.on & (abs(v.X - 5.4) < .9) & (abs(v.Y - 5.6) < 1.5) & (v.Z > 4), 0x1a1220); dye(v, v.cap((4.2, 11.8, 1.6), (5.0, 15.6, 2.0), 1.5, .5), (CREAM, dict(bias=.12)))
    edge = v.on & nd.binary_dilation(gone & (X > -9), iterations=1); v.put(edge & ~gone, RIFT[2:], .2, glow=.9)
    for i in range(46):
        t = r.random() ** .8; x, y, z = 1.6 - t * 17.5, r.uniform(-13, 12) * (1 - .15 * t) + t * 2.0, r.uniform(-3, 4); q = 1.75 * (1 - t) ** .8 + .45; c = (abs(v.X - x) < q) & (abs(v.Y - y) < q) & (abs(v.Z - z) < q) & ~v.on; v.put(c, RIFT[int(np.clip(3.4 - t * 3.6, 0, 3))], .1, glow=.9)
    return v

# ---- 우두머리의 지팡이
@icon('w-stafftotem', (.4, 0, LEAN), halo=.75)
def stafftotem():
    """먼지 대왕의 장승 지팡이: 부러진 장승 머리를 나무에 동여맸다"""
    v = grid(11, 19, 8, 561); dye(v, v.line([(0, -17, 0), (-.6, -10, 0), (.4, -3, 0), (0, 2, 0)], 1.55, 1.9), (TRUNK, dict(bias=.02, blot=.14)))
    for s in (-1, 1): dye(v, v.cap((0, -15.6, 0), (s * 3.0, -18.4, .6), 1.1, .5), (TRUNK[:3], {}))
    wrap(v, v.rod(-11.6, -6.4, 2.1, 2.1), STRAW, 1.3); c = tilt(v, 0, 8.0); k = np.hypot(c.X, c.Z * .92); dye(v, (k < 5.5 - .12 * np.maximum(0, -c.Y)) & (c.Y > -7.4) & (c.Y < 6.4), (TRUNK[1:], dict(bias=.05, blot=.08))); dye(v, (k < 7.6) & (abs(c.Y - 6.6) < 1.15) | (k ** 2 / 24 + (c.Y - 7) ** 2 / 15 < 1) & (c.Y > 7), (DARK, dict(bias=.06))); wrap(v, (k < 4.4) & (c.Y < -5.4) & (c.Y > -9.0), STRAW, 1.3)
    for s in (-1, 1):
        e = (abs(c.X - s * 2.5) < 1.95) & (abs(c.Y - 2.4 - .35 * (c.X * s - 2.5)) < 1.7) & (v.Z > 1.5); v.put(v.on & e, 0x1a0b08); v.put(v.on & e & (abs(c.X - s * 2.4) < 1.35) & (abs(c.Y - 2.3 - .35 * (c.X * s - 2.5)) < 1.1), HOT[:3], .5, glow=1.); dye(v, c.cap((s * .6, 3.6, 4.9), (s * 4.9, 5.9, 3.0), 1.1), (TRUNK[:3], {})); dye(v, v.ell((s * 5.6, 8.6, 0), (1.3, 2.4, 1.6)), (TRUNK[1:], {}))
    dye(v, c.cap((0, 2.8, 5.0), (0, -.4, 5.8), .9, 1.5), (TRUNK[2:], dict(bias=.1))); w = (abs(c.X) < 4.3) & (abs(c.Y + 3.3 + .09 * c.X ** 2) < 1.75) & (v.Z > 1.5); v.put(v.on & w, 0x1a0b08); v.put(v.on & w & (abs(c.Y + 3.3 + .09 * c.X ** 2) < 1.0), [0xb8480c, 0xff8c1c, 0xffb62e], .6, glow=.9)
    for x in (-2.9, 2.9): dye(v, c.cap((x, -2.2, 4.6), (x, -4.8, 5.2), .95, .45), (BONE[2:], dict(bias=.1)))
    for x, l in ((-3.6, 6.6), (3.4, 5.6)): p = (abs(v.X - x - .1 * (v.Y + 1)) < 1.35) & (v.Y < .4) & (v.Y > -l) & (abs(v.Z - 2.2) < .8); dye(v, p, (PAPER, dict(bias=.08))); v.put(p & (abs(v.X - x - .1 * (v.Y + 1)) < .5), RED[1:3], .3)
    return v
@icon('w-staffsickle', (.4, 0, LEAN), halo=.7)
def staffsickle():
    """왕 허수아비의 낫 지팡이: 그믐달처럼 세운 낫이 초록 불을 감싼다"""
    v = grid(13, 19, 6, 562); dye(v, v.line([(0, -17.4, 0), (.5, -9, 0), (-.3, 0, 0), (0, 4.0, 0)], 1.45, 1.7), (TRUNK, dict(bias=.02, blot=.12))); wrap(v, v.rod(-10.4, -5.0, 2.0, 2.0), ROPE, 1.4)
    d1 = np.hypot(v.X + .4, v.Y - 8.6) - 10.0; d2 = np.hypot(v.X - 3.6, v.Y - 10.8) - 8.0; b = (d1 < 0) & (d2 > 0) & (v.Y > -1.4) & (abs(v.Z) < np.where(d2 < 1.4, .9, 1.6)); dye(v, b, (RUST, dict(bias=.08, blot=.20))); v.clay(b & (d2 < 1.8), IRON[2:], bias=.10, blot=.08, gloss=.3); a = np.arctan2(v.X - 3.6, v.Y - 10.8); v.put(b & (abs(np.minimum(-d1, d2) - 2.4) < .7) & (np.floor(a * 7 + 60) % 2 == 0), [0x46c65c, 0x9cf07a, 0xe8ffd0], .4, glow=.9)
    wrap(v, v.ell((0, 2.0, 0), (3.1, 2.7, 2.9)), STRAW, 1.3, 0)
    for i in range(7): x = (i - 3) * 1.15; dye(v, v.cap((x * .6, 1.0, 1.4), (x * 1.9, -4.6 - (i % 2) * 1.4, 1.2), .9, .45), (STRAW[1:], dict(bias=.1)))
    flames(v, [((3.4, 7.4), (1.6, 12.0), (4.6, 17.8), 3.7), ((5.6, 7.8), (8.2, 11.0), (6.6, 14.6), 2.1)], [0x1f7a36, 0x46c65c, 0xa8f48a, 0xf4ffe4], -2, 1, 1.2, .95); return v
if __name__ == '__main__':
    mine = [n for n, (f, *_) in _ALL.items() if f.__module__ == '__main__']; a = sys.argv[1:]; out = a.pop() if a and '/' in a[-1] else OUT; make(a or mine, out)
