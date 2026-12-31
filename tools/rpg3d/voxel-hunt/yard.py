"""마을의 물건: 당산나무, 우물, 다리, 돌계단과 돌벽, 장독 등, 살림살이. 집은 town.py."""
from craft import *
from craft import hsh, nd, rgb
from things import pot, leaves
HUSK = [0x7a4a26, 0xa06a34, 0xc48a46, 0xe0ac60, 0xf2c67c]          # 짚과 왕골로 엮은 것
def noise(v, k, seed): return even(nd.gaussian_filter(np.random.default_rng(seed).random(v.n, np.float32), k))

# ---- 당산나무: 마을 한가운데의 느티나무. 줄기(2.5cm)와 가지, 잎(5cm)
LIMBS = [(.35, 292, 150, 17.), (1.45, 318, 122, 16.), (2.55, 280, 152, 17.5), (3.65, 306, 132, 16.), (4.75, 276, 150, 17.), (5.65, 312, 120, 15.), (.95, 330, 34, 17.)]          # 각도, 끝의 높이, 끝까지 나간 거리, 굵기
def limbs(m, k=1.):
    """가지. k 는 칸의 크기(1: 2.5cm, .5: 5cm). m.cap 으로 이어 그린다"""
    on = np.zeros(m.n, bool)
    for a, up, out, r0 in LIMBS:
        P = [np.array([np.sin(a + .16 * j) * (8 + (out - 8) * (j / 5) ** 1.3), 138 + (up - 138) * (j / 5) ** .80, np.cos(a + .16 * j) * (8 + (out - 8) * (j / 5) ** 1.3)]) for j in range(6)]
        for j in range(5): on |= m.cap(P[j] * k, P[j + 1] * k, r0 * (1 - .145 * j) * k, r0 * (1 - .145 * (j + 1)) * k)
        for s, j in ((-1, 3), (1, 4), (-1, 4)): b = a + .16 * j + s * .55; q = P[j]; e = q + np.array([np.sin(b) * 42, 30 + 8 * s, np.cos(b) * 42]); on |= m.cap(q * k, e * k, r0 * .42 * k, r0 * .22 * k)
    return on
BARKS = [0x33252b, 0x463238, 0x594044, 0x6d5150, 0x82645d, 0x98796c, 0xae907f]
def rind(v, m, seed, k=1.):
    """늙은 나무껍질: 세로로 깊게 갈라진 골과, 골 사이의 껍질 조각들"""
    a = np.arctan2(v.X, v.Z); n, n2 = noise(v, 9 * k, seed), noise(v, 2.4 * k, seed + 1); w = a * 5.2 + n * .55 + v.Y / k * .010 + .35 * np.sin(v.Y / k * .035 + a * 2); g = np.abs(w % 1 - .5) * 2; id = np.floor(w + .5); y = v.Y / k + 40 * hsh(id, 3.) + n * 3; long = 19 + 15 * hsh(id, 5.); e = (y % long) / long; gap = np.minimum(e, 1 - e) * long; crack = (gap < 1.1); g = np.where(crack, np.minimum(g, .12), g); tone = hsh(id, np.floor(y / long)) - .5
    f = nd.gaussian_filter(np.pad(v.on | m, 6).astype(np.float32), 3. * k); G = -np.stack(np.gradient(f), -1)[6:-6, 6:-6, 6:-6]; G /= np.linalg.norm(G, axis=-1, keepdims=True) + 1e-6; key = G @ (np.array([-.42, .60, .68]) / np.linalg.norm([-.42, .60, .68])); shade(v, m, BARKS, .16 + .46 * np.clip(g * 1.9, 0, 1) + .22 * key + .16 * tone + .05 * n2, grain=.05); return g, G
def tree():
    v = Vox((-100, 0, -100), (100, 214, 100), 21); X, Y, Z = v.X, v.Y, v.Z; a = np.arctan2(X, Z); q = np.hypot(X, Z); base = np.interp(Y, [0, 10, 26, 60, 110, 150, 190], [62, 50, 43, 38, 35.5, 36, 24]); lobe = 1 + (.075 + .10 * np.exp(-Y / 22)) * np.sin(a * 5 + Y * .012 + .6) + .04 * np.sin(a * 9 - Y * .02); m = (q < base * lobe) & (Y < 176)
    for i in range(7): t = i * .8976 + .3; m |= v.cap((np.sin(t) * 78, -3, np.cos(t) * 78), (np.sin(t + .12) * 40, 20, np.cos(t + .12) * 40), 5., 12.)          # 땅 위로 드러난 뿌리
    m |= limbs(v); v.on |= m; g, G = rind(v, m, 5); v.cut((g < .17) & m & (nd.binary_dilation(~nd.binary_fill_holes(m), iterations=1)) & (Y < 206)); d = nd.binary_dilation(~v.on, iterations=1) & v.on & (g < .22); v.c[d] = v.c[d] * .72
    moss = v.on & (Y < 46) & (noise(v, 5, 8) + (G[..., 1] > .4) * 1.2 - Y / 40 > .55); shade(v, moss, [0x4d5038, 0x61643e, 0x787a46, 0x8f8e50], .45 + .2 * noise(v, 2, 9) + .15 * G[..., 1], grain=.2)
    rad = lambda y, t: float(np.interp(y, [0, 10, 26, 60, 110], [62, 50, 43, 38, 35.5]) * (1 + (.075 + .10 * np.exp(-y / 22)) * np.sin(t * 5 + y * .012 + .6) + .04 * np.sin(t * 9 - y * .02)))
    # 금줄: 굵은 새끼를 두 겹으로 두르고 흰 종이와 오색 천을 끼운다
    for y0, R in ((62, 3.2), (69, 2.4)):
        rr = np.interp(Y, [0, 10, 26, 60, 110], [62, 50, 43, 38, 35.5]) * lobe; yy = y0 + 2.2 * np.sin(a * 2 + 1); m = np.hypot(q - rr - R * .7, Y - yy) < R; shade(v, m, [0x8a5426, 0xb87632, 0xdb9a45, 0xf2b765, 0xffd28a], .52 + .40 * np.sin(a * 46 + (Y - yy) * 1.1), grain=.03)
    for i in range(14):
        t = i * .4488 + .2; y = 60 + 2.2 * np.sin(t * 2 + 1); r = rad(60, t) + 6.4; x, z = np.sin(t) * r, np.cos(t) * r; p = v.part(x - 9, x + 9, y - 30, y + 2, z - 9, z + 9); u, w = (p.X - x) * np.cos(t) - (p.Z - z) * np.sin(t), (p.X - x) * np.sin(t) + (p.Z - z) * np.cos(t); k = np.floor((y - p.Y) / 6.5); mm = (np.abs(u - (k % 2 * 2 - 1) * 2.) < 3.4) & (np.abs(w - .4 * k) < 1.) & (p.Y < y) & (p.Y > y - 25); shade(p, mm, [0xd8ccb8, 0xf0e8d8, 0xfffaf0], .5 + .35 * (k % 2))
    CL = [[0x8c1f22, 0xb8322c, 0xdc5040], [0x1f3a78, 0x2f58ac, 0x4f80d4], [0xb07a1c, 0xdca32e, 0xf6cc58], [0xc8bba6, 0xe6dcc8, 0xfaf4e6], [0x1f5a48, 0x2f8264, 0x56ac84]]
    for i, (t, r, y) in enumerate(((.42, 74, 212), (.75, 60, 208), (1.5, 66, 212), (2.35, 62, 204), (2.62, 76, 212), (3.6, 70, 212), (3.95, 58, 206), (4.8, 72, 210), (5.15, 60, 204), (5.75, 66, 212), (6.1, 80, 210))):          # 가지에 맨 오색 천
        x, z = np.sin(t) * r, np.cos(t) * r; L = 56 + 9 * (i % 3); p = v.part(x - 9, x + 9, y - L - 2, 214, z - 9, z + 9); s = np.clip((y - p.Y) / L, 0, 1); u = p.X - x - 1.6 * np.sin(s * 5 + i); w = p.Z - z - 2.2 * np.sin(s * 4 + i * 2.); tail = (s < .93) | (np.abs(u) > 1.6); shade(p, (np.abs(u) < 4.2) & (np.abs(w) < .9) & (p.Y < y + 3) & (s < 1) & tail, CL[i % 5], .55 + .32 * np.sin(s * 9 + i + u * .25))
    return v
GOLD = [0x7a431f, 0x955824, 0xb27029, 0xca882e, 0xdd9e36, 0xebb443, 0xf5c857, 0xfcdc7e]
def crown():
    """우듬지(5cm). 잎 뭉치를 황금각으로 돌며 얹어 층이 지지 않게 한다. 가장 낮은 잎은 5.4m, 꼭대기는 12m"""
    v = Vox((-130, 100, -130), (130, 244, 130), 23); r = np.random.default_rng(4); L = []; B = []
    for i in range(27): k = (i + .5) / 27; t = i * 2.39996 + .4; d = 79 * (1 - k ** 1.75) ** .5 + r.uniform(-5, 3); B.append((np.sin(t) * d, 122.4 + 99 * k ** .92 + r.uniform(-2.8, 6) * (1 - k), np.cos(t) * d, (1.08 - .20 * k) * r.uniform(.94, 1.06)))
    for x, y, z, s in B + [(np.sin(t) * 30, 140 + t * 5, np.cos(t) * 30, 1.1) for t in (1, 3.1, 5.2)]:
        R, h = 44 * s, 29 * s; L.append((x, y, z, R * .92, .90, r.random() * 3, h * .74, h * .42, -.04)); t0 = r.random() * 6.283
        for i in range(6): t = t0 + i * 1.047 + r.uniform(-.3, .3); d = R * r.uniform(.54, .68); L.append((x + np.sin(t) * d, y + h * r.uniform(-.20, .20), z + np.cos(t) * d, R * r.uniform(.40, .52), .85, r.random() * 3, h * r.uniform(.40, .56), h * .26, r.uniform(-.03, .05)))
        for i in range(4): t = r.random() * 6.283; d = R * r.uniform(.05, .40); L.append((x + np.sin(t) * d, y + h * r.uniform(.38, .62), z + np.cos(t) * d, R * r.uniform(.32, .46), .85, r.random() * 3, h * .50, h * .30, .05))
    leaves(v, L, GOLD, 7, leaf=(4.4, 2.1), edge=.15, wob=.15, side=.10, base=.05, rise=.88, bend=1.35, mess=.08, under=.09, tip=.42, small=160); core = v.ell((0, 142, 0), (84, 66, 84)) & (v.Y > 126) & ~v.on; v.put(core, [0x5a2a14, 0x6e3418]); m = limbs(v, .5) & (v.Y < 170) & (v.Y > 103) & ~v.on; v.on |= m; rind(v, m, 5, .5); return v
def seat():
    """당산나무 둘레의 돌단(반지름 2.3m). 안에는 흙과 낙엽"""
    v = Vox((-97, 0, -97), (97, 26, 97), 25); q, a = np.hypot(v.X, v.Z), np.arctan2(v.X, v.Z); n = noise(v, 3, 2); m = (q < 74) & (v.Y < 13 + n * .8); shade(v, m, [0x6a4632, 0x7d553a, 0x916543, 0xa5764e], .5 + n * .12, grain=.1); r = np.random.default_rng(6); col = [0xc65a2a, 0xe08a30, 0xf0b040, 0xb04026, 0xf6cc58]
    wall = (q < 91) & (q > 72) & (v.Y < 15); rubble(v, wall, a * 90, v.Y, q - 89.4, 3, (21., 9.), moss=.25); top = (q < 93.5) & (q > 69) & (v.Y >= 15) & (v.Y < 19); k = np.floor(a * 90 / 24.6 + .2); e = (a * 90 / 24.6 + .2) % 1; j = np.minimum(e, 1 - e) * 24.6; shade(v, top, STONE[2:], .30 + .34 * hsh(k, 5.) + .16 * (v.Y > 18) + .05 * noise(v, 2, 4) - .3 * (j < .8), grain=.02); v.cut(top & (j < .8) & (v.Y > 17)); v.cut(top & (v.Y > 18) & ((q > 92.4) | (q < 70.2)))
    for i in range(230): t, d = r.random() * 6.283, 74 * np.sqrt(r.random()); x, z = np.sin(t) * d, np.cos(t) * d; p = v.part(x - 3, x + 3, 10, 18, z - 3, z + 3); y = 13.2 + float(n[int(x + 97), 12, int(z + 97)]) * .8; p.put((np.abs(p.X - x) + np.abs(p.Z - z) < 2.4 + r.random()) & (np.abs(p.Y - y - .4) < .8), [col[r.integers(0, 5)]])
    return v

# ---- 장독 등: 구멍 난 항아리에 도깨비불을 담았다
def eyes(v, cx, cz, y, r, s=1., both=True):
    """항아리 배에 뚫은 도깨비 얼굴: 치켜뜬 두 눈과 톱니 입. 구멍 안은 푸르게 빛난다"""
    q = np.hypot(v.X - cx, v.Z - cz); a = np.arctan2(v.X - cx, np.abs(v.Z - cz) if both else v.Z - cz) * r / s; h = (v.Y - y) / s; eye = (np.abs(np.abs(a) - 4.6) < 2.5) & (h > 1.4 + .35 * (np.abs(a) - 4.6) - .4) & (h < 5.2 + .55 * (np.abs(a) - 4.6)); mouth = (np.abs(a) < 7) & (h < -1.6 + .05 * a * a * .5) & (h > -5.2 + .06 * a * a) & ~((np.abs(np.abs(a) - 3.4) < 1.) & (h > -3.6)); m = (eye | mouth) & v.on & ((v.Z - cz > 0) | both); v.cut(m & (q > r - 3.2 * s)); k = (eye | mouth) & (q <= r - 3.2 * s) & (q > r - 5.4 * s) & ((v.Z - cz > 0) | both); shade(v, k, GLOW, .5 + .5 * v.soft, glow=1); rim = nd.binary_dilation(m) & v.on & ~k; v.c[rim] = v.c[rim] * .55 + rgb(0x3f8cf2) * .30
def jarlamp():
    v = Vox((-22, 0, -22), (22, 44, 22), 3); n = noise(v, 2.5, 3); m = ((np.hypot(v.X, v.Z) + n * .5) < 17.5 - .25 * v.Y) & (v.Y < 7); v.on |= m; crag(v, m, 4); shade(v, m & (v.Y > 6), STONE[3:], .5 + n * .1); pot(v, 0, 0, 7, 24, 13.6, False); eyes(v, 0, 0, 19, 13.6, 1.05); k = np.hypot(v.X, v.Z) < 6; shade(v, k & (np.abs(v.Y - 29) < 1), GLOW, .8 + 0 * v.Y, glow=1); return v
def polelamp():
    """등롱 장대: 굽은 소나무 장대에 매단 작은 항아리"""
    v = Vox((-12, 0, -12), (36, 108, 12), 3); r = 2.7 - .006 * v.Y; x = 1.2 * np.sin(v.Y * .04); q = np.hypot(v.X - x, v.Z); m = (q < r + .3 * np.sin(v.Y * .3)) & (v.Y < 101); wood(v, m, v.Y, np.arctan2(v.X - x, v.Z) * 3 + 40, OAK[:5], 2.); arm = v.line([(0, 90, 0), (8, 98, 0), (17, 101, 0), (25, 99, 0)], 2.2, 1.5) | v.cap((0, 76, 0), (12, 97, 0), 1.6, 1.4); wood(v, arm, v.X + v.Y, v.Z + 40, OAK[:5], 3.); v.put(v.rod(94, 97, 3.6, 3.6), [0xb87632, 0xdb9a45]); rockfoot(v, 0, 0, 9, 6)
    v.put(v.cap((24.8, 99, 0), (24.8, 92, 0), .8) | v.line([(24.8, 92, 0), (19.5, 84, 0)], .7) | v.line([(24.8, 92, 0), (30, 84, 0)], .7), [0xb87632, 0xdb9a45]); p = v.part(14, 36, 66, 90, -12, 12); pot(p, 24.8, 0, 70, 15, 8.2, False); eyes(p, 24.8, 0, 77.5, 8.2, .64); return v

# ---- 우물
def well():
    v = Vox((-46, 0, -46), (46, 122, 46), 7); X, Y, Z = v.X, v.Y, v.Z; q = np.maximum(np.abs(X), np.abs(Z)); u = np.where(np.abs(Z) > np.abs(X), X, Z + 90); r = (np.abs(X) ** 5 + np.abs(Z) ** 5) ** .2; m = (r < 35) & (Y < 28); rubble(v, m & (r > 24), u, Y, r - 33.4, 6, (16., 10.), moss=.35); top = (r < 36.5) & (r > 22) & (Y >= 28) & (Y < 32); k = np.floor((u + 200) / 18.2); shade(v, top, STONE[3:], .34 + .3 * hsh(k, np.sign(X + Z), 3.) + .16 * (Y > 31) - .3 * (((u + 200) / 18.2) % 1 < .06), grain=.02); v.cut((r < 22.5) & (Y > 3)); shade(v, (r < 23) & (Y > 14) & (Y < 18), [0x1d3f5a, 0x2c5e80, 0x4a8cb0, 0x86c4e0], .5 + .3 * np.sin(X * .3 + Z * .2) * v.soft, gloss=1); inner = (r < 24.5) & (r >= 22.4) & (Y < 28) & (Y > 3); rubble(v, inner, u, Y, None, 8, (15., 9.), lo=.0, hi=.45)
    for sx in (-1, 1): pillar(v, sx * 29, 0, 28, 96, 3.6, TIMBER, sx * 2.); beam(v, sx * 29 - 2, sx * 29 + 2, 84, 88, -16, 16, TIMBER, sx * 3.)
    beam(v, -34, 34, 72, 77, -2.5, 2.5, TIMBER, 5.); p = v.part(-16, 16, 60, 90, -8, 8); d = np.hypot(p.Y - 74.5, p.Z); wood(p, (d < 5.4) & (np.abs(p.X) < 12), p.X, np.arctan2(p.Y - 74.5, p.Z) * 5 + 30, OAK[:5], 3.); rp = (d < 6.6) & (np.abs(p.X) < 9); shade(p, rp, [0x9a6a2e, 0xc48e40, 0xe8bc64], .3 + .55 * ((p.X + 30) % 2.4 < 1.4)); v.put(v.cap((3, 70, 5), (3, 44, 5), .9), [0xb87632, 0xdb9a45]); p = v.part(-8, 14, 30, 50, -6, 16); m = p.lathe([(33, 5.6, 5.6), (44, 7., 7.)], c=(3, 5)); a = np.arctan2(p.X - 3, p.Z - 5); planks(p, m, p.Y, a * 7 + 40, 4., OAK[:5], 5.); shade(p, m & (np.abs(p.Y - 36) < 1.) | m & (np.abs(p.Y - 42) < 1.), IRON, .6 + 0 * p.Y); p.cut(p.rod(37, 46, 5, 5.8, c=(3, 5)))
    # 작은 너와지붕
    t = 1 - np.abs(Z) / 36; y = 90 + 24 * t; f = np.floor((1 - t) * 3.2); g = ((1 - t) * 3.2) % 1; w = (np.abs(X) < 41 - 1.5 * hsh(f, 2.)) & (np.abs(Z) < 36); k = np.floor((X + 100) / 9.5 + hsh(f, np.sign(Z)) * .9); h = hsh(k, f, np.sign(Z)); T = y + g * 2.6 + h; m = w & (Y < T) & (Y > y - 3); s = ((X + 100) / 9.5 + hsh(f, np.sign(Z)) * .9) % 1; shade(v, m, [0x33282d, 0x453434, 0x59433c, 0x6d5346, 0x816352, 0x957560, 0xa98a72], .22 + .48 * h + .16 * (hsh(np.floor(X), k) - .5) + .12 * g - .5 * (s < .1), grain=.03); d = np.hypot(Z, Y - 117); wood(v, (d < 3) & (np.abs(X) < 42), X, np.arctan2(Z, Y - 117) * 3 + 20, OAK[:5], 2.)
    return v

# ---- 다리와 돌
def arch():
    """무지개 돌다리(길이 6.4m, 너비 2.9m). 긴 쪽이 z"""
    L, W, up = 128, 58, 34; v = Vox((-66, -78, -132), (66, 62, 132), 27); X, Y, Z = v.X, v.Y, v.Z; ax, az = np.abs(X), np.abs(Z); top = up * (1 - np.minimum(1, az / L) ** 2); hole = (az / 80) ** 2 + (np.maximum(0, Y + 54) / 68) ** 2 < 1; m = (ax < W) & (az < L) & (Y < top) & (Y > np.where(az < 94, -76, -34)) & ~hole; rubble(v, m, np.where(ax > W - 6, Z, Z), np.where(ax > W - 6, Y, X + 300), ax - W + 1.6, 3, (24., 14.), moss=.16)
    e = np.hypot(az / 80, np.maximum(0, Y + 54) / 68); ring = m & (e < 1.22); t = np.arctan2(np.maximum(0, Y + 54) / 68, Z / 80); k = np.floor(t / .185 + .5); j = np.abs(t / .185 - k); shade(v, ring & (ax > W - 5), STONE[2:], .34 + .30 * hsh(k, 7.) - .3 * (j > .44) + .10 * (e > 1.17), grain=.03); shade(v, ring & (ax <= W - 5), STONE[:6], .3 + .3 * hsh(k, np.floor((X + 60) / 22 + .5 * (k % 2))) - .25 * (j > .44), grain=.03); keep = ring & (ax > W - 2) & (j > .44); v.cut(keep)
    q = np.floor((Z + 200) / 19.); s = (X + 100 + (q % 2) * 13) / 26; d = m & (Y > top - 4); shade(v, d, STONE[3:], .34 + .34 * hsh(np.floor(s), q) + .05 * noise(v, 2, 4) - .4 * (((s % 1) < .05) | (((Z + 200) / 19.) % 1 < .07)), grain=.03)
    for sx in (-1, 1):
        r = np.abs(X - sx * (W - 1)); curb = (r < 6.5) & (az < L) & (Y > top - 6) & (Y < top + 6); k = np.floor((Z + 200) / 32); shade(v, curb, STONE[2:], .36 + .3 * hsh(k, sx * 1.) + .14 * (Y > top + 5) - .3 * (((Z + 200) / 32) % 1 < .045), grain=.03); rail = (r < 3.2) & (az < L - 10) & (Y > top + 15) & (Y < top + 21); shade(v, rail, STONE[2:], .48 + .22 * (Y > top + 19.6) + .2 * (hsh(k, sx * 2.) - .5), grain=.03)
        for z in range(-114, 115, 38):
            tz = up * (1 - (z / L) ** 2); p = v.part(sx * (W - 1) - 7, sx * (W - 1) + 7, tz - 4, tz + 36, z - 7, z + 7); b = np.maximum(np.abs(p.X - sx * (W - 1)), np.abs(p.Z - z)); shade(p, (b < 5.2) & (p.Y < tz + 24), STONE[2:], .46 + .2 * (p.Y > tz + 22) + .06 * noise(p, 1.5, 4), grain=.03); p.clay(p.ell((sx * (W - 1), tz + 28, z), (4.8, 5.2, 4.8)) & (p.Y > tz + 23.6), STONE[2:], bias=.05, blot=.1)
    v.cut((Y < 0) & (az > 108) & (Y < -26)); return v
def plank():
    """나무다리(길이 5.2m, 너비 2.6m). 긴 쪽이 z"""
    L, W, up = 104, 52, 5; v = Vox((-60, -64, -108), (60, 44, 108), 29); X, Y, Z = v.X, v.Y, v.Z; ax, az = np.abs(X), np.abs(Z); top = up * (1 - np.minimum(1, az / L) ** 2); j = np.floor((Z + 220) / 11.); h = hsh(j, 3.); m = (ax < W - 2.5 * hsh(j, 5.)) & (az < L) & (Y < top + (h > .6) * .8) & (Y > top - 5); planks(v, m, X, Z + 220, 11., OAK, 4.); v.cut(m & (((Z + 220) / 11.) % 1 < .09) & (Y > top - 2))
    for x in (-38, 0, 38): r = np.hypot(X - x, Y - top + 11); wood(v, (r < 6.2) & (az < L), Z, np.arctan2(X - x, Y - top + 11) * 6 + 40, TIMBER, x * 1.)
    for sx in (-1, 1):
        for z in (-98, -34, 34, 98): y0 = -60 if abs(z) < 60 else -24; tz = up * (1 - (z / L) ** 2); pillar(v, sx * (W - 3), z, y0, tz + 34, 4., TIMBER, z * .7 + sx); p = v.part(sx * (W - 3) - 6, sx * (W - 3) + 6, tz + 32, tz + 40, z - 6, z + 6); p.clay(p.ell((sx * (W - 3), tz + 34, z), (4.4, 3., 4.4)), OAK[1:], bias=.1); shade(p, p.on & (p.Y < tz + 34) & (np.hypot(p.X - sx * (W - 3), p.Z - z) > 3.4), [0xb87632, 0xdb9a45], .5 + 0 * p.Y)
        for y, r in ((27, 2.6), (14, 2.)): d = np.hypot(X - sx * (W - 3), Y - top - y); wood(v, (d < r) & (az < L - 4), Z, np.arctan2(X - sx * (W - 3), Y - top - y) * 3 + 30, OAK[:5], y + sx)
    for z in (-34, 34): d = np.hypot(Y + 14, Z - z); wood(v, (d < 5) & (ax < W + 2), X, np.arctan2(Y + 14, Z - z) * 5 + 30, TIMBER, z * 1.)
    return v
def ford():
    """쪽다리: 통나무를 반으로 켜 나란히 놓은 좁은 다리(길이 5.4m, 너비 1.2m)"""
    L = 108; v = Vox((-34, -52, -112), (34, 8, 112), 31); X, Y, Z = v.X, v.Y, v.Z
    for z in (-42, 42): p = v.part(-32, 32, -52, -4, z - 16, z + 16); n = noise(p, 3, 60 + z); m = (np.abs(p.X / 27) ** 3 + np.abs((p.Y + 30) / 27) ** 3 + np.abs((p.Z - z) / 13) ** 3 + n * .06) < 1; crag(p, m, 5, moss=.3)
    for i, sx in enumerate((-1, 1)): x = sx * 11.6 + .7 * np.sin(Z * .03 + i); r = np.hypot(X - x, (Y + 0) * 1.15); m = (r < 10.6 - .02 * sx * Z * .4) & (Y < 1) & (Y > -9) & (np.abs(Z) < L - 3 * i); wood(v, m, Z, np.where(Y > -1, X, Y) + 80, OAK[:5], i * 5.); shade(v, m & (np.abs(Z) > L - 3 * i - 1.2), END, .3 + .5 * ((r % 3) < 1.6)); shade(v, m & (r > 9.4) & (Y < -1), TIMBER, .3 + .4 * hsh(np.floor(Z / 9), np.floor(Y)))
    return v
def flag(seed, w=20, d=15):
    """길에 깐 납작한 돌 하나"""
    v = Vox((-26, 0, -22), (26, 5, 22), seed); r = np.random.default_rng(seed); a = np.arctan2(v.Z / d, v.X / w); q = np.hypot(v.X / w, v.Z / d); e = 1 + sum(r.uniform(.03, .10) * np.sin(a * k + r.random() * 6.283) for k in (2, 3, 4, 5, 7)); n = noise(v, 2.5, seed); m = (q < e) & (v.Y < 3.1) & (v.Y < 3.1 - 2.2 * np.clip((q / e - .90) / .1, 0, 1)); shade(v, m, STONE[2:], .46 + .10 * n + .12 * (v.Z < -d * .3) * .5 - .16 * (q > e * .9), grain=.05); c = m & (np.abs(n - .2 + .3 * np.sin(a * 2)) < .05) & (v.Y > 2); v.c[c] *= .8; return v
def slab():
    """빨래터의 넓적한 돌과 빨랫감, 방망이"""
    v = Vox((-28, 0, -20), (28, 24, 20), 5); n = noise(v, 4, 3); m = (np.abs(v.X / 24) ** 3 + np.abs(v.Z / 17) ** 3 + n * .05 < 1) & (v.Y < 9 + n * .4 - .06 * v.Z); crag(v, m, 6, cols=STONE[2:]); p = v.on & (v.Y > 7.4 - .06 * v.Z); v.c[p] = v.c[p] * .6 + rgb(0xb8aeb4) * .4; return v
def rampart(k):
    """높은 터를 받치는 돌벽(너비 2m, 높이 2m)"""
    v = Vox((-44, 0, -18), (44, 92, 16), 35 + k); X, Y, Z = v.X, v.Y, v.Z; n = noise(v, 6, 4 + k); f = 10 - .055 * Y + n * .9; m = (np.abs(X) < 42) & (Y < 80) & (Z < f + 1.6) & (Z > -16); rubble(v, m, X, Y, Z - f, 11 + k, (25., 15.), lo=.10, hi=.78, moss=.22, bulge=1.8); top = (np.abs(X) < 42.5) & (Y >= 80) & (Y < 86) & (Z < 10.5) & (Z > -16); q = (X + 90 + 13 * k) / 28.6; shade(v, top, STONE[3:], .36 + .34 * hsh(np.floor(q), k * 1.) + .16 * (Y > 85) + .05 * n - .4 * ((q % 1) < .045), grain=.03); r = np.random.default_rng(k + 2)
    for i in range(5): x, z = (r.random() - .5) * 76, 4 + r.random() * 5; p = v.part(x - 8, x + 8, 74, 90, z - 6, z + 8); g = (np.hypot((p.X - x) / 7, (p.Z - z) / 4.4) < 1 - .1 * np.abs(p.Y - 85)) & (p.Y > 80 - 7 * r.random()) & (p.Y < 87.5); shade(p, g, [0x4d5038, 0x61643e, 0x787a46, 0x8f8e50], .4 + .3 * (p.Y > 86) + .5 * (p.soft - .5), grain=.2)
    return v
def steps():
    """돌계단 열 단(한 단 20cm, 디딤 40cm, 너비 3m)과 양옆의 소맷돌"""
    W, L, n = 60, 80, 10; v = Vox((-80, 0, -92), (80, 104, 92), 33); X, Y, Z = v.X, v.Y, v.Z; k = np.clip(np.floor((L - Z) / 16) + 1, 0, n); m = (np.abs(X) < W + 1) & (Y < k * 8 + .6) & (Z < L) & (Z > -L - 10); off = k * 17 + 200; q = (X + off) / 31; f = (L - Z) % 16; t = .34 + .32 * hsh(np.floor(q), k) + .05 * noise(v, 3, 2) - .4 * ((q % 1) < .045); shade(v, m, STONE[2:], t + .10 * (Y > k * 8 - 1) - .16 * (Y < k * 8 - 5.4) * (f < 2), grain=.03); v.cut(m & (Y > k * 8 - .6) & (f < 1.1)); worn = m & (np.abs(X) < 30 + 8 * noise(v, 5, 6)) & (Y > k * 8 - 1.5); v.c[worn] = np.minimum(255, v.c[worn] * 1.06 + 5)
    for sx in (-1, 1): s = np.clip((L + 4 - Z) / (2 * L), 0, 1) * 80 + 13; m = (np.abs(X - sx * 69) < 8.6) & (Y < s) & (Z < L + 7) & (Z > -L - 10); rubble(v, m, Z, Y, None, 10 + sx, (24., 14.), lo=.12, hi=.75, moss=.14); cap = m & (Y > s - 5); q = (Z + 200) / 27; shade(v, cap, STONE[3:], .38 + .32 * hsh(np.floor(q), sx * 1.) + .05 * noise(v, 2, 5) - .4 * ((q % 1) < .05), grain=.03); p = v.part(sx * 69 - 11, sx * 69 + 11, 0, 30, L - 8, L + 11); d = np.hypot(p.X - sx * 69, p.Z - L - 1); shade(p, (np.maximum(np.abs(p.X - sx * 69), np.abs(p.Z - L - 1)) < 9.4) & (p.Y < 20), STONE[3:], .5 + .2 * (p.Y > 18) + .05 * noise(p, 2, 5), grain=.03); p.clay(p.ell((sx * 69, 21, L + 1), (7.4, 7.4, 7.4)) & (p.Y > 19), STONE[2:], bias=.05, blot=.12)
    return v

# ---- 살림살이
def bench():
    """평상과 그 위의 소반, 술병, 잔"""
    v = Vox((-38, 0, -25), (38, 36, 25), 4); X, Y, Z = v.X, v.Y, v.Z; T = 17; m = (np.abs(X) < 34) & (np.abs(Z) < 21) & (Y > T - 3) & (Y < T); planks(v, m, X, Z + 60, 5.4, OAK[1:], 3.)
    for z in (-19.5, 19.5): beam(v, -35, 35, T - 7, T - 1, z - 1.6, z + 1.6, OAK[:5], z)
    for x in (-33.5, 33.5): beam(v, x - 1.6, x + 1.6, T - 7, T - 1, -21, 21, OAK[:5], x)
    for x in (-30, 30):
        for z in (-17, 17): beam(v, x - 2.6, x + 2.6, 0, T - 3, z - 2.6, z + 2.6, OAK[:4], x + z)
    p = v.part(-14, 14, T - 1, T + 20, -14, 14); d = np.hypot(p.X, p.Z); m = (d < 10.6) & (p.Y > T + 5) & (p.Y < T + 7.4); shade(p, m, [0x4a1a1a, 0x6a2620, 0x8a3428, 0xa84636], .5 + .25 * (d > 9.4) + .1 * p.soft); [p.put(p.cap((x, T, z), (x * .8, T + 6, z * .8), 1.2), [0x4a1a1a, 0x6a2620]) for x, z in ((8, 0), (-8, 0), (0, 8), (0, -8))]; y = T + 7.4; q = p.part(-9, 1, y, y + 14, -6, 4); q.clay(q.lathe([(y, 2.6, 2.6), (y + 4, 3.8, 3.8), (y + 7, 2.6, 2.6), (y + 9, 1.3, 1.3), (y + 11, 1.7, 1.7)], c=(-4, -1)), [0x9aa0a6, 0xc8ccca, 0xeceadf, 0xffffff], bias=.05, blot=0, gloss=.5); bowl(p, 4, y, 2.6, 3.); bowl(p, 3.4, y, -4.6, 2.6, fill=0xc2521a); bowl(p, -3, y, 5.4, 2.4, fill=0x5f7a45); return v
def crates():
    """궤짝과 술통: 창고 앞에 쌓아 둔 짐"""
    v = Vox((-34, 0, -26), (34, 56, 26), 5)
    def chest(x0, x1, y0, y1, z0, z1, id, lid=True):
        p = v.part(x0 - 1, x1 + 1, y0 - 1, y1 + 5, z0 - 1, z1 + 2); m = (p.X > x0) & (p.X < x1) & (p.Y > y0) & (p.Y < y1) & (p.Z > z0) & (p.Z < z1); side = (p.X < x0 + 1.2) | (p.X > x1 - 1.2); planks(p, m, np.where(side, p.Z, p.X), p.Y - y0, 6.6, [0x5f3c2e, 0x734a35, 0x885a3d, 0xa06c42, 0xb57f50], id); e = m & ((p.X < x0 + 3) | (p.X > x1 - 3)) & ((p.Z < z0 + 3) | (p.Z > z1 - 3)) | m & ((p.Y < y0 + 2.4) | (p.Y > y1 - 2.4)) & ((np.abs(p.X - x0) < 6) | (np.abs(p.X - x1) < 6)); shade(p, e, IRON[1:], .5 + .3 * hsh(np.floor(p.X / 3), np.floor(p.Y / 3)))
        if lid: c = (x0 + x1) / 2; shade(p, (np.abs(p.X - c) < 3.4) & (np.abs(p.Y - y1 + 5) < 3.6) & (p.Z > z1 - 1) & (p.Z < z1 + 1.4), BRASS, .5 + .25 * (p.Y > y1 - 5)); p.put((np.abs(p.X - c) < .8) & (np.abs(p.Y - y1 + 5.6) < 1.2) & (p.Z > z1 + .4) & (p.Z < z1 + 1.6), [0x1c161a])
    chest(-31, 3, 0, 25, -18, 19, 1.); chest(5, 31, 0, 21, -17, 14, 2.); chest(-25, 3, 25, 44, -15, 12, 3.); q = v.part(4, 32, 20, 52, -17, 13); m = q.lathe([(21, 9, 9), (31, 11.4, 11.4), (41, 9, 9)], c=(18, -2)); a = np.arctan2(q.X - 18, q.Z + 2) * 11; planks(q, m, q.Y, a + 60, 6., OAK[:5], 4.); shade(q, m & ((np.abs(q.Y - 25) < 1.2) | (np.abs(q.Y - 37) < 1.2)), IRON, .6 + 0 * q.Y); shade(q, m & (q.Y > 39.8), END, .4 + .3 * hsh(np.floor(q.X / 4.), 2.)); return v
def bale(v, x, y, z, turn=0):
    """쌀 가마니"""
    p = v.part(x - 24, x + 24, y - 1, y + 20, z - 24, z + 24); a, b = (p.X - x, p.Z - z) if not turn else (p.Z - z, p.X - x); m = (np.abs(a / 18) ** 4 + np.abs((p.Y - y - 9) / 9.4) ** 2.6 + np.abs(b / 10.6) ** 2.6 < 1); w = .52 + .10 * np.sin(p.Y * 2.1) * np.sin(a * 1.6 + np.floor(p.Y / 1.5) * 3.1) + .16 * (p.Y - y - 9) / 9 - .08 * b / 10; shade(p, m, HUSK, w, grain=.10); k = np.abs(np.abs(a) - 9) < 1.2; shade(p, nd.binary_dilation(m) & k & (p.Y > y), [0x8a5426, 0xb87632, 0xdb9a45], .4 + .4 * ((p.Y + b) % 2.4 < 1.2)); shade(p, m & (np.abs(a) > 16.4), HUSK, .2 + .5 * ((np.hypot(p.Y - y - 9, b) % 3) < 1.5))
def sacks():
    v = Vox((-30, 0, -26), (30, 46, 26), 5); bale(v, -11, 0, 0, 1); bale(v, 11.5, 0, 1, 1); bale(v, 0, 17.4, 0, 0); p = v.part(8, 28, 0, 26, 8, 26); return v
def cart():
    """달구지: 큰 바퀴 둘, 배추와 무를 실었다. 앞(+z)이 끌채"""
    v = Vox((-32, 0, -44), (32, 48, 60), 6); X, Y, Z = v.X, v.Y, v.Z
    for sx in (-1, 1):
        x = sx * 27; r = np.hypot(Y - 18, Z + 8); a = np.arctan2(Y - 18, Z + 8); d = np.abs(X - x); shade(v, (d < 2.6) & (r < 18) & (r > 13.4), OAK[:5], .38 + .3 * hsh(np.floor(a * 1.3 + 9), sx * 1.) + .2 * (hsh(np.floor(a * 14), 2.) - .5)); shade(v, (d < 3) & (r < 18.2) & (r > 16.8), IRON, .55 + .2 * np.sin(a)); u = np.abs((a / 6.283 * 8 + 8.5) % 1 - .5) / 8 * 6.283 * r; wood(v, (d < 1.8) & (r < 14) & (u < 1.7), r, a * 3 + 30, OAK[:5], 3.); shade(v, (d < 4) & (r < 4.4), OAK, .5 + .2 * (r < 2))
    beam(v, -30, 30, 16, 20, -10, -6, TIMBER, 2.); m = (np.abs(X) < 22) & (Z > -40) & (Z < 24) & (Y > 21) & (Y < 24); planks(v, m, Z, X + 40, 7., OAK[1:], 3.)
    for sx in (-1, 1): beam(v, sx * 22 - 1.6, sx * 22 + 1.6, 23, 33, -40, 24, BOARD, sx * 2.); beam(v, sx * 17 - 1.8, sx * 17 + 1.8, 18, 21.6, -42, 58, OAK[:5], sx * 3.)
    for z in (-39, 23): beam(v, -23, 23, 23, 33, z - 1.6, z + 1.6, BOARD, z)
    beam(v, -19, 19, 18, 21, 54, 58, OAK[:5], 5.); beam(v, -18, -15, 0, 19, 50, 53, OAK[:4], 6.); r = np.random.default_rng(4)
    for i, (x, z) in enumerate(((-12, -28), (6, -30), (-3, -15), (13, -15), (-14, -3), (3, 0), (14, 4), (-8, 14), (7, 16))): head(v, x, 23.5 + (i % 3) * 1.5, z, 9 + r.random() * 1.6, i)
    return v
def head(v, x, y, z, r, seed=0, n=11):
    """배추 한 포기: 겉잎은 짙고 넓게 벌어지고, 속은 희고 노랗게 오므라든다"""
    p = v.part(x - r * 1.8, x + r * 1.8, y - 1, y + r * 2, z - r * 1.8, z + r * 1.8); q = np.random.default_rng(seed); t0 = q.random() * 6.283; OUTER, INNER = [0x24401f, 0x37592a, 0x4d7536, 0x6d9344, 0x92b45c, 0xc9d89a], [0x6f8f42, 0x9ab45a, 0xc4d180, 0xe6e6a8, 0xf8f2cc]; a = np.arctan2(p.X - x, p.Z - z)
    core = p.ell((x, y + r * .78, z), (r * .66, r * .84, r * .66)); shade(p, core, INNER, .40 + .34 * np.clip((p.Y - y - r * .4) / r, 0, 1) + .16 * np.sin(a * 5 + p.Y * .25), grain=.02)
    for i in range(n):
        ring = i < 6; t = t0 + (i / 6 if ring else (i - 6) / (n - 6) + .1) * 6.283 + q.uniform(-.16, .16); o, h, wide = (1.18 * r, .80 * r, .66 * r) if ring else (.80 * r, 1.36 * r, .52 * r); c, s = np.cos(t), np.sin(t); u, w = (p.X - x) * c - (p.Z - z) * s, (p.X - x) * s + (p.Z - z) * c; k = np.clip((p.Y - y) / h, 0, 1); out = o * (.42 + .72 * k ** (1.5 if ring else .7)) + .7 * np.sin(u * .9 + i) * k; m = (np.abs(w - out) < 1.05) & (np.abs(u) < wide * np.sin(np.clip(.25 + k * .9, 0, 1) * 2.6)) & (p.Y > y) & (p.Y < y + h - .07 * u * u / r * 4); shade(p, m, OUTER if ring else INNER, (.30 if ring else .26) + .42 * k + .34 * (np.abs(u) < .8 + .5 * (1 - k)) - .10 * (np.abs(np.abs(u) - wide * .5) < .6), grain=.02)
def cabbage(): v = Vox((-17, 0, -17), (17, 20, 17), 3); head(v, 0, 0, 0, 9.4, 4); return v
def radish():
    v = Vox((-13, 0, -13), (13, 20, 13), 3); v.clay(v.ell((0, 0, 0), (4, 5.4, 4)) & (v.Y > 0), [0x7f9552, 0xc8d8a0, 0xf0f2de, 0xffffff], bias=.1, blot=0)
    for i in range(8):
        t = i * 2.4; h = 11 + 4 * (i % 3); c, s = np.sin(t), np.cos(t); P = [np.array([c * k * 9, 4 + h * np.sin(k * 1.9), s * k * 9]) for k in np.linspace(0, 1, 5)]
        for a, b, r in zip(P, P[1:], (.8, 1.5, 2., 1.5)): v.clay(v.cap(a, b, r, r * .8, flat=1.), [0x34502f, 0x4a7038, 0x6a9448, 0x93b85e], bias=.02 + .05 * (i % 2), blot=.1, grain=0)
    return v
def mat():
    """고추를 널어 말리는 멍석"""
    v = Vox((-44, 0, -32), (44, 8, 32), 6); X, Y, Z = v.X, v.Y, v.Z; m = (np.abs(X) < 41 + .8 * np.sin(Z * .5)) & (np.abs(Z) < 29 + .8 * np.sin(X * .4)) & (Y < 2); shade(v, m, HUSK, .46 + .22 * ((np.floor(X / 2.4) + np.floor(Z / 1.6)) % 2) + .12 * v.soft, grain=.06); shade(v, m & ((np.abs(X) > 38.6) | (np.abs(Z) > 26.6)), HUSK, .25 + .3 * ((X + Z + 90) % 3 < 1.5)); r = np.random.default_rng(3)
    for i in range(300): x, z, t = (r.random() - .5) * 68, (r.random() - .5) * 45, r.random() * 6.283; L = 2.4 + r.random() * 1.4; y = 2.2 + r.random() * 1.6; p = v.part(x - 6, x + 6, 1, 8, z - 6, z + 6); d = (np.sin(t) * L, np.cos(t) * L); q = p.cap((x - d[0], y, z - d[1]), (x + d[0], y + .3, z + d[1]), 1.25, .5); p.clay(q, [0x4e0c0e, 0x7a1412, 0xa22018, 0xc43622, 0xde5a34], bias=(r.random() - .5) * .3, blot=0, grain=0, gloss=.1); p.put(p.cap((x - d[0] * 1.35, y + .2, z - d[1] * 1.35), (x - d[0], y, z - d[1]), .7), [0x5f7038])
    return v
def dry():
    """곶감 걸이"""
    v = Vox((-52, 0, -14), (52, 84, 14), 6)
    for sx in (-1, 1): [v.clay(v.cap((sx * 44 + s * 0, 0, s * 11), (sx * 44, 78, 0), 2.4, 1.9), OAK[:5], bias=.05, blot=.4) for s in (-1, 1)]
    for y in (74, 50): d = np.hypot(v.Y - y, v.Z); wood(v, (d < 1.9) & (np.abs(v.X) < 48), v.X, np.arctan2(v.Y - y, v.Z) * 2 + 20, OAK[:5], y * 1.)
    r = np.random.default_rng(2)
    for y0, n in ((74, 4), (50, 5)):
        for i in range(11):
            x = -38 + i * 7.6 + (r.random() - .5); p = v.part(x - 5, x + 5, y0 - 5 - n * 7.4, y0 + 1, -5, 5); p.put(p.cap((x, y0, 0), (x, y0 - n * 7, 0), .6), [0xb87632, 0xdb9a45])
            for k in range(n - (i * 7) % 2): y = y0 - 6.4 - k * 6.6; p.clay(p.ell((x + (r.random() - .5), y, (r.random() - .5)), (2.9, 3., 2.9)), [0x8a3410, 0xb04e14, 0xd06c1e, 0xe88a34, 0xf6ae58], bias=(r.random() - .5) * .16, blot=0, grain=0, gloss=.25); p.put(p.ell((x, y + 2.6, 0), (1.7, .9, 1.7)), [0x5a4a26])
    return v
def anvil():
    v = Vox((-20, 0, -14), (20, 38, 14), 5); q = np.hypot(v.X, v.Z); a = np.arctan2(v.X, v.Z); m = (q < 11.6 - .06 * v.Y + .7 * np.sin(a * 6)) & (v.Y < 17); wood(v, m, v.Y, a * 11 + 60, OAK[:5], 2.); shade(v, m & (v.Y > 15.8), END, .35 + .45 * ((q % 3.) < 1.7)); shade(v, (q < 12.4) & (q > 9) & (np.abs(v.Y - 11) < 1.4), IRON, .6 + 0 * q); X, Y, Z = v.X, v.Y, v.Z; body = (np.abs(X) < np.interp(Y, [17, 20, 22, 25, 27], [9, 8, 5.4, 8, 11])) & (np.abs(Z) < np.interp(Y, [17, 20, 22, 25, 27], [6.4, 5.8, 3.8, 5., 6.])) & (Y > 17) & (Y < 32); body |= (np.abs(X) < 12) & (np.abs(Z) < 6) & (Y > 26) & (Y < 32); body |= v.cap((-10, 29.4, 0), (-19, 30.4, 0), 2.9, .6); shade(v, body, IRON + [0x8f8d9c, 0xb8b8c4], .34 + .30 * (Y > 31) + .10 * (Y - 24) / 8 + .06 * noise(v, 2, 3), gloss=.6); shade(v, (np.abs(X - 3) < 6) & (np.abs(Z) < 3) & (Y > 31) & (Y < 33.4), EMBER, .5 + .5 * v.soft, glow=.8); return v
def rack():
    """칼 걸이: 칼, 창, 도끼, 방패"""
    v = Vox((-38, 0, -14), (38, 76, 14), 6)
    for sx in (-1, 1): beam(v, sx * 33 - 2.2, sx * 33 + 2.2, 0, 56, -2.2, 2.2, TIMBER, sx * 2.); beam(v, sx * 33 - 2.6, sx * 33 + 2.6, 0, 4, -11, 11, TIMBER, sx * 3.); [v.clay(v.cap((sx * 33, 3, s * 10), (sx * 33, 20, 0), 1.6), TIMBER, blot=.4) for s in (-1, 1)]
    for y in (15, 46): beam(v, -35, 35, y, y + 4.4, -2, 2, OAK[:5], y * 1.)
    for i, x in enumerate((-25, -14)): hilt(v, x, 54, 4.2, -1, .02 * (1 - 2 * i), 42 - i * 4, 2.5 + i * .5, None)
    v.put(v.cap((-2, 2, 6), (-3, 66, 1.4), 1.2), OAK[1:4]); p = v.part(-9, 3, 58, 76, -5, 6); m = (np.abs(p.X + 3.1) < np.minimum((75 - p.Y) * .42, (p.Y - 58) * .8 + .8)) & (np.abs(p.Z - 1.2) < 1.) & (p.Y > 59); shade(p, m, EDGE_, .4 + .3 * (p.X > -3)); p.put((np.hypot(p.X + 3, p.Z - 1.2) < 2.4) & (np.abs(p.Y - 58) < 2.4), [0x9c2c24, 0xc2402f])
    v.put(v.cap((10, 2, 6), (10, 60, 1.6), 1.4), OAK[1:4]); p = v.part(3, 26, 40, 62, -4, 6); r = np.hypot(p.X - 8, p.Y - 52); m = (r < 12) & (p.X > 11) & (np.abs(p.Y - 52) < 3 + (p.X - 10) * .75) & (np.abs(p.Z - 2) < 1.6 - .08 * (p.X - 10)); shade(p, m, EDGE_, .3 + .05 * (p.X - 10) + .3 * (r > 10.4)); shade(p, (np.abs(p.X - 10) < 3) & (np.abs(p.Y - 52) < 3.4) & (np.abs(p.Z - 2) < 2.6), IRON, .6 + 0 * p.Y)
    p = v.part(12, 38, 12, 44, 0, 12); d = np.hypot(p.X - 25, p.Y - 27); m = (d < 11.4) & (np.abs(p.Z - 5.4 - .02 * (120 - d * d) * .5) < 1.4); shade(p, m, RED, .55 + .2 * hsh(np.floor(p.X / 5), 2.)); shade(p, m & (d > 9.6), BRASS, .5 + .2 * (p.Y > 27)); shade(p, (d < 3.4) & (p.Z > 5) & (p.Z < 9.4), BRASS, .5 + .3 * (p.Y > 27)); return v
def pole():
    """주막 장대: 대나무 끝에 매단 용수와 붉은 천"""
    v = Vox((-16, 0, -12), (22, 162, 12), 5); X, Y, Z = v.X, v.Y, v.Z; x = .9 * np.sin(Y * .02); q = np.hypot(X - x, Z); m = (q < 2.5 + .7 * ((Y % 19) < 1.6)) & (Y < 158); shade(v, m, [0x6a6a34, 0x8a8a44, 0xa9a658, 0xc8c078], .5 - .2 * (X - x) / 2.5 + .2 * ((Y % 19) < 1.6)); rockfoot(v, 0, 0, 10, 7); p = v.part(-10, 10, 116, 156, -10, 10); r = np.hypot(p.X, p.Z); w = np.interp(p.Y, [118, 122, 146, 152], [8.6, 8.2, 6.4, 2.4]); a = np.arctan2(p.X, p.Z) * 7; m = (r < w) & (r > w - 2.4) & (p.Y > 118) & (p.Y < 152); shade(p, m, HUSK, .36 + .3 * ((np.floor(a / 2.2) + np.floor(p.Y / 1.8)) % 2) + .2 * ((np.abs(p.Y - 120) < 1.4) | (np.abs(p.Y - 138) < 1.)))
    p = v.part(0, 22, 84, 114, -6, 6); u = p.X - 2; w = p.Z - 1.4 * np.sin(u * .32); m = (u > 0) & (u < 16 + 2 * np.sin(p.Y * .5)) & (np.abs(w) < .9) & (p.Y > 90 - .1 * u) & (p.Y < 111); shade(p, m, [0x8c1f22, 0xb8322c, 0xdc5040, 0xf07858], .5 + .3 * np.cos(u * .32)); d = np.hypot(p.X - 9.5, p.Y - 100.5); shade(p, m & (d < 5.4), CREAM, .7 + 0 * u); shade(p, m & (np.hypot(p.X - 9.5, p.Y - 99.4) < 2.6) | m & (np.hypot(p.X - 9.5, p.Y - 103) < 1.5), [0x8a4f22, 0xb36f2c], .6 + 0 * u); return v          # 흰 동그라미 안의 호리병
def scare():
    """허수아비"""
    v = Vox((-34, 0, -10), (34, 78, 12), 5); v.clay(v.cap((0, 0, 0), (0, 62, 0), 1.7), OAK[:5], blot=.4); v.clay(v.cap((-27, 48, 0), (27, 48, 0), 1.5), OAK[:5], blot=.4); X, Y, Z = v.X, v.Y, v.Z; body = (np.abs(X / np.interp(Y, [24, 50, 54], [11, 9, 5])) ** 3 + np.abs(Z / 5.6) ** 3 < 1) & (Y > 24) & (Y < 54); arm = (np.abs(X) < 25) & (np.hypot(Y - 48 + .012 * X * X * .3, Z) < 4.6) & (Y > 41); v.clay(body | arm, [0x8a7a58, 0xb0a078, 0xd0c298, 0xe8dcb4], bias=.05, blot=.2); shade(v, (body | arm) & (np.abs(X - .4 * (Y - 40)) < 1.6) & (Z > 0), PLUM, .6 + 0 * X)
    for s in (-1, 1): [v.clay(v.cap((s * 24, 48, 0), (s * (30 + i % 2), 47 + (i - 2) * 2.4, (i % 3 - 1) * 2), 1., .6), STRAW, bias=.1, grain=0) for i in range(5)]
    p = v.part(-14, 14, 50, 78, -10, 12); p.clay(p.ell((0, 61, .4), (7., 7.4, 6.6)), HUSK, bias=.12, blot=.2); [p.put(p.box(s * 2.8 - 1, s * 2.8 + 1, 61, 64, 5, 8), [0x2a1d20]) for s in (-1, 1)]; p.put(p.box(-2.6, 2.6, 57, 58.4, 5, 8), [0x8a2c1c]); d = np.hypot(p.X, p.Z); hat = (d < np.interp(p.Y, [64, 66, 76], [13.4, 12., 1.])) & (p.Y > 64); shade(p, hat, THATCHY, .5 + .2 * ((np.arctan2(p.X, p.Z) * 6 + 40) % 1 < .5) - .2 * (p.Y < 65.4)); return v
THATCHY = [0x8b5330, 0xb86e34, 0xcf8238, 0xf0a446, 0xfbc56b]
ALL = dict(tree=(tree, .025), tree_crown=(crown, .05), seat=(seat, .025), jarlamp=(jarlamp, .025), polelamp=(polelamp, .025), well=(well, .025), arch=(arch, .025), plank=(plank, .025), ford=(ford, .025), slab=(slab, .025), steps=(steps, .025), rampart_a=(lambda: rampart(0), .025), rampart_b=(lambda: rampart(1), .025), **{f'flag_{k}': (lambda i=i: flag(41 + i, *((20, 15), (17, 14), (21, 13), (16, 15))[i]), .025) for i, k in enumerate('abcd')},
           **{n: (globals()[n], .025) for n in ('bench', 'crates', 'sacks', 'cart', 'cabbage', 'radish', 'mat', 'dry', 'anvil', 'rack', 'pole', 'scare')})
HIGH = {'tree_crown'}; FAR = dict(tree=2, tree_crown=2, seat=1, well=2, arch=2, plank=1, steps=1, rampart_a=1, rampart_b=1, cart=1, dry=1, jarlamp=1, polelamp=1, crates=1, sacks=1, bench=1, rack=1, mat=1, cabbage=1, radish=1, scare=1, slab=1); EASE = dict(tree=1, tree_crown=2, seat=1, jarlamp=2, polelamp=1, ford=1, slab=2, cabbage=1, radish=1, sacks=1, pole=1, scare=1, anvil=1); TINT = {}; SHADY = dict(tree_crown=.6)
