"""들판의 물건: 볏가리, 볏단, 그루터기, 원두막, 선돌, 고인돌 자리, 금줄, 먼지 더미, 대왕이 모아 둔 빗자루, 깨진 장독, 마른풀.
빚는 손은 마을과 같다(craft.py, town.py). 주인공 키가 72칸(1.8m)이다."""
import numpy as np
from vox import Vox, hsh, nd, rgb
from craft import shade, wood, planks, pal, even, crag, beam, pillar, rockfoot, TIMBER, BOARD, STONE, OAK, GLOW, CREAM, CLAYPOT
from things import Sprig, both_sizes, pot, GRASS
from town import thatch, THATCH
from beasts import fluff, leaf, DUST, STRAW as GOLDEN, GRAIN, TWIG, LEAF
BUTT = [0x7a4c2a, 0xa06a34, 0xc48c48, 0xe0b066, 0xf2cb84, 0xfbdc9c]          # 볏짚을 자른 자리
def noise(v, k, seed): return even(nd.gaussian_filter(np.random.default_rng(seed).random(v.n, np.float32), k))
def strand(v, m, a, n, row=0., lo=.1, hi=.95, cols=THATCH, soft=.1):
    """짚 가닥: 둘레를 n 가닥으로 나누어 가닥마다 빛깔을 달리한다"""
    c = np.floor(a[m] * n); w = hsh(c, row if np.isscalar(row) else row[m], 1.) * .6 + hsh(np.floor(c / 3), np.floor(v.Y[m] / 11 + hsh(c, 5.) * 4), 2.) * .4; shade(v, m, cols, np.where(m, 0, 0.) + 0., grain=0.); C = pal(cols); v.c[m] = C[np.clip(np.floor((lo + (hi - lo) * w) * len(C)), 0, len(C) - 1).astype(int)]; return v

def stack():
    """볏가리(키 2.9m): 볏단을 밑동이 밖으로 오게 빙 둘러 쌓고, 꼭대기에 이엉을 덮어 주저리로 묶었다"""
    v = Vox((-62, 0, -62), (62, 118, 62), 3); X, Y, Z = v.X, v.Y, v.Z; r = np.hypot(X, Z); a = np.arctan2(X, Z) / 6.28318 + .5; H = 10.; k = np.floor(Y / H); R = np.interp(Y, [0, 8, 40, 62], [39, 41.5, 43, 40]); n = 22.
    u = a * n + .5 * (k % 2) + hsh(k, 3.) * .6; c = np.floor(u); p = (u - c - .5) * 2 * np.pi * R / n; q = Y - (k + .5) * H; fat = .86 + .22 * hsh(c, k, 1.); e = np.hypot(p / (6.3 * fat), q / (5.4 * fat)); out = R + 3.4 * np.sqrt(np.clip(1 - e * e, 0, 1)) + 2.2 * (hsh(c, k, 2.) - .5)
    m = (r < out) & (Y < 64); dark = e > .93; dots = hsh(np.floor(p / 1.3), np.floor(q / 1.3), c + k * 31, 1.); t = .40 + .34 * dots + .14 * np.clip(q / 5, -1, 1) - .10 * e; shade(v, m, BUTT, np.where(dark, .02 + .16 * dots, t), grain=.04)
    f = m & (Y < 5); v.c[f] *= .74                                                              # 땅에 닿은 젖은 자리
    # 이엉: 세 겹으로 덮고 겹마다 끝이 너덜하다
    for i, (y0, y1, r0, r1) in enumerate(((54, 78, 55, 37), (68, 92, 44, 23), (83, 110, 29, 5))):
        t = np.clip((Y - y0) / (y1 - y0), 0, 1); hem = y0 + 4.6 * hsh(np.floor(a * 150), i * 1.) + 3.5 * hsh(np.floor(a * 41), i + 7.); w = r0 + (r1 - r0) * t ** .86 + .9 * (hsh(np.floor(a * 110), i + 2.) - .5); m = (r < w) & (Y > hem) & (Y < y1) & (r > w - 8 - 20 * (i == 2)); tone = np.clip(.26 + .62 * np.clip((Y - hem) / 12, 0, 1), 0, 1); c = np.floor(a * 210); g = tone + .34 * (hsh(c, i * 1., 1.) - .5) + .22 * (hsh(np.floor(c / 3), np.floor(Y / 9 + hsh(c, 3.) * 5), 2.) - .5); shade(v, m, THATCH, np.clip(g, .03, .99), grain=0.)
    v.on |= (r < np.interp(Y, [60, 110], [48, 3])) & (Y > 60) & (Y < 108) & ~v.on
    for y, w in ((74, 41.2), (89, 27.4)): q = (np.abs(Y - y - .8 * np.sin(a * 50)) < 1.7) & (r < w + 2.2) & (r > w - 5); shade(v, q, [0x9a5a2a, 0xc98840, 0xf0b85e], .5 + .45 * np.sin(a * 6.283 * w / 2.1 + Y * 1.4), grain=0.)
    w = np.interp(Y, [100, 105, 108, 117], [7.6, 5.0, 4.6, 9.5]); m = (r < w) & (Y > 100) & (Y < 112 + 5 * hsh(np.floor(a * 26), 9.)); shade(v, m, THATCH, .35 + .6 * hsh(np.floor(a * 30), 4.), grain=0.); q = (r < w + 1.2) & (np.abs(Y - 106.5) < 1.8); shade(v, q, [0x9a5a2a, 0xc98840, 0xf0b85e], .5 + .45 * np.sin(a * 40 + Y * 1.6), grain=0.)
    r2 = np.random.default_rng(5)
    for i in range(26): t = r2.random() * 6.283; y = 4 + r2.random() * 52; L = 5 + 6 * r2.random(); a0 = np.array([np.sin(t), 0, np.cos(t)]); b = a0 * 43 + [0, y, 0]; d = a0 * L + [0, -L * (.2 + .8 * r2.random()), 0]; q = v.part(b[0] - 14, b[0] + 14, y - 14, y + 4, b[2] - 14, b[2] + 14); q.put(q.cap(b, b + d, .8, .5), BUTT[2:5])          # 삐져나온 지푸라기
    return v
def bundle(v, x, z, lean=(0., 0.), s=1., seed=0, y0=0.):
    """세운 볏단 하나: 밑동은 벌어지고 허리를 묶었으며, 이삭은 위에서 고개를 숙인다"""
    p = v.part(x - 24, x + 24, y0 - 1, y0 + 46, z - 24, z + 24); y = (p.Y - y0) / s; X = (p.X - x - lean[0] * y) / s; Z = (p.Z - z - lean[1] * y) / s; r = np.hypot(X, Z); a = np.arctan2(X, Z) / 6.28318 + .5; c = np.floor(a * 34); w = np.interp(y, [0, 3, 15, 19, 30, 36, 40], [9.8, 9.2, 5.6, 5.5, 9.6, 11.4, 8.]) + 1.4 * (hsh(c, seed + 1.) - .5)
    top = 33 + 5 * hsh(c, seed + 2.) - .06 * r * r * .4; m = (r < w) & (y > 0) & (y < top); t = np.interp(y, [0, 6, 14, 18, 28, 36], [.30, .46, .52, .40, .70, .86]) + .42 * (hsh(c, seed + 3.) - .5) + .18 * (hsh(c, np.floor(y / 5 + hsh(c) * 3), 4.) - .5); shade(p, m, THATCH, np.clip(t, .03, .98), grain=0.)
    for i in range(15):                                                                         # 이삭
        t = i * 2.39996 + seed; R = 7.4 + 3 * hsh(i, seed, 5.); b = lambda q, h: (x + lean[0] * h * s + np.sin(t) * q * s, y0 + h * s, z + lean[1] * h * s + np.cos(t) * q * s); g = p.line([b(R * .75, 32), b(R + 1.5, 36), b(R + 4.4, 34.5), b(R + 6.2, 30)], 1.5 * s, 1. * s); shade(p, g, GRAIN + [0xffdf86], .3 + .6 * hsh(np.floor(p.X / 1.5), np.floor(p.Y / 1.6), np.floor(p.Z / 1.5)), grain=.05)
    q = (r < np.interp(y, [13, 16.5, 20], [6.9, 6.3, 6.9])) & (np.abs(y - 16.5) < 1.7); shade(p, q, [0x8c5226, 0xb87a36, 0xe0a650], .5 + .45 * np.sin(a * 44 + y * 1.5), grain=0.); return v
def sheaf(): return bundle(Vox((-22, 0, -22), (22, 42, 22), 4), 0, 0, (.03, .05), 1., 2)
def shock():
    """맞세운 볏단 넷"""
    v = Vox((-34, 0, -30), (34, 46, 30), 6)
    for i, (x, z) in enumerate(((-13, -8), (12, -9), (-11, 9), (13, 8))): bundle(v, x, z, (-x * .017, -z * .020), 1.02 + .06 * (i % 2), i * 7 + 1)
    return v
def stub(seed):
    """그루터기: 벼를 베고 남은 밑동. 30cm 마다 한 포기씩 넉 줄"""
    def make(k):
        g = Sprig(25, 9, k, seed); r = g.r
        for i in range(4):
            for j in range(4):
                x, z = (i - 1.5) * 12 + (r.random() - .5) * 1.6, (j - 1.5) * 12 + (r.random() - .5) * 1.6; high = 4.6 + 2.2 * r.random(); n = 9 if k == 1 else 3
                if r.random() < .06: continue
                for q in range(n):
                    a = q * 2.39996 + r.random(); d = (.5 + 1.9 * (q / n) ** .6) * (1 if k == 1 else .6); up = high * (.72 + .28 * r.random()); c = [0x6a4630, 0x946236, 0xbd8644, 0xe0aa5c, 0xf4c880]
                    for y in np.arange(0, up, k * .8): g.cell((x + np.cos(a) * d * (1 + y * .05) + .5, y, z + np.sin(a) * d * (1 + y * .05) + .5), c[min(4, int(y / up * 4.99))])
        return g.v
    return both_sizes(make)
def hay(seed, lean=.5, n=17, high=25.):
    """마른풀(키 25칸): 금빛 잎이 활처럼 휘어 한쪽으로 쏠리고, 몇 가닥 끝에 가는 이삭이 달린다"""
    gold = [0x665048, 0x805a42, 0x9c6c3c, 0xb47e40, 0xc88e46, 0xd89e50, 0xe2b066]
    def make(k):
        g = Sprig(22, 31, k, seed); r = g.r; m = n if k == 1 else 7
        for i in range(m):
            q = (i + .5) / m; a = i * 2.39996 + r.random() * .5; tilt = 1 + lean * np.cos(a); ear = i < (6 if k == 1 else 3); up = (high - (4. if ear else 7.) - 10. * q ** 1.2) * (.86 + .26 * r.random()); at = g.blade(a, (1. + 10.5 * q ** .75) * tilt, up, gold if r.random() < .8 else GRASS, root=.5 + 2.6 * q, bend=1.9, droop=(.05 if ear else .35 + .5 * q))
            if ear:
                e, b = at(1.), at(.86); d = (e - b) / (np.linalg.norm(e - b) + 1e-6)
                for j, t in enumerate(np.arange(0, 7. if k == 1 else 6., .8 * k)): p = e + d * t + [np.cos(a) * .05 * t * t, -.03 * t * t, np.sin(a) * .05 * t * t]; g.cell(p + [.5, 0, .5], [0xe2b474, 0xeccb96, 0xd6a262][j % 3]); (k == 1 and j % 3 == 1 and t < 5) and g.cell(p + [.5 - np.sin(a), 0, .5 + np.cos(a)], 0xcc9656)
        return g.v
    return both_sizes(make)

def facets(v, seed, W, D, H, sides=7, lean=.06, tips=2, wob=1.6):
    """깎아 세운 돌: 옆면 여럿과 비스듬한 꼭대기 면으로 둘러싼 꼴"""
    r = np.random.default_rng(seed); n = noise(v, 5., seed) * wob * .5 + noise(v, 2., seed + 1) * wob * .28; m = np.ones(v.n, bool); a0 = r.random() * 6.283
    for i in range(sides): a = a0 + (i + (r.random() - .5) * .5) * 6.283 / sides; c, s = np.cos(a), np.sin(a); far = 1 / np.sqrt((c / W) ** 2 + (s / D) ** 2) * (.90 + .14 * r.random()); m &= v.X * c + v.Z * s + v.Y * lean * (.5 + r.random()) < far + n
    for i in range(tips): a = r.random() * 6.283; s = .25 + .55 * r.random(); m &= v.Y + (v.X * np.cos(a) + v.Z * np.sin(a)) * s < H * (.97 + .05 * r.random()) + n
    return m & (v.Y < H + 2)
def depth(m):
    """앞면에서 들어간 깊이"""
    face = np.where(m.any(2), m.shape[2] - 1 - np.argmax(m[:, :, ::-1], 2), -1)[..., None]; return face - np.arange(m.shape[2])[None, None]
def menhir(seed, W, D, H, mark=None, moss=.25, lean=.05):
    """선돌. mark 는 앞면에 새긴 무늬: ring 겹동그라미, swirl 소용돌이, cups 성혈(작은 구멍들)"""
    v = Vox((-W - 9, 0, -D - 9), (W + 9, H + 8, D + 9), seed); m = facets(v, seed, W, D, H, lean=lean); foot = np.zeros(v.n, bool); r = np.random.default_rng(seed + 9)
    for i in range(7): a = i * .8976 + r.random() * .5; R = 5 + r.random() * 4; x, z = np.sin(a) * (W + 1), np.cos(a) * (D + 1); foot |= v.ell((x, R * .1, z), (R * 1.25, R * .75, R), 2.6)
    crag(v, m, seed + 2, moss=moss, tone=.02); crag(v, foot & ~m, seed + 5, moss=moss)
    if mark:
        d = depth(m); cy = H * .60; x, y = v.X, v.Y - cy; e = np.hypot(x, y); line = None
        if mark == 'ring': line = (np.abs((e - 1) % 4.6 - 2.3) < .85) & (e < 15) | (e < 1.9) | (np.abs(x) < .95) & (y < -14) & (y > -30)
        if mark == 'swirl': a = np.arctan2(y, x) / 6.283; line = (np.abs((e / 5.2 - a + 40) % 1 - .5) < .19) & (e < 14.5)
        if mark == 'cups': line = np.zeros(v.n, bool); [line.__ior__(np.hypot(x - a, y - b) < q) for a, b, q in ((-5, 8, 2.6), (4, 11, 2.2), (8, 2, 2.8), (0, -1, 3.2), (-8, -4, 2.3), (5, -9, 2.6), (-3, -13, 2.2), (-9, 15, 1.9))]
        q = m & line & (d >= 0) & (d < 1); v.cut(q); q = m & line & (d >= 1) & (d < 2.2); shade(v, q, GLOW, .25 + .5 * v.soft, glow=.55)
    return v
def fallen():
    """쓰러진 선돌: 가로로 누워 반쯤 묻혔다"""
    s = menhir(23, 21, 15, 104, 'swirl', .45); s.finish(); v = Vox((-62, 0, -26), (62, 46, 26), 7); A = {k: np.transpose(getattr(s, k), (1, 2, 0) if k != 'c' else (1, 2, 0, 3)) for k in ('on', 'c', 'g')}; w, h, d = A['on'].shape; x0, y0, z0 = 5, 0, 0          # 길이 → x, 앞뒤 → y(앞면이 위로), 너비 → z
    lift = 6; on = A['on'][:, lift:, :]; n = [min(a, b) for a, b in zip(on.shape, (v.n[0] - x0, v.n[1], v.n[2]))]; off = (v.n[2] - n[2]) // 2; t = (slice(x0, x0 + n[0]), slice(0, n[1]), slice(off, off + n[2])); u = tuple(slice(0, k) for k in n); v.on[t] = on[u]; v.c[t] = A['c'][:, lift:, :][u]; v.g[t] = A['g'][:, lift:, :][u]; return v
def gate():
    """마당 어귀: 선돌 둘 사이에 금줄을 걸고 흰 종이를 매달았다. 사이가 3m"""
    v = Vox((-96, 0, -26), (96, 128, 26), 8)
    for sx, sd, H in ((-1, 31, 112), (1, 44, 120)):
        cx = sx * 76; w = Vox((-20, 0, -24), (20, 128, 24), sd); m = facets(w, sd, 15, 15, H, lean=.05); crag(w, m, sd + 2, moss=.3, tone=.02); d = depth(m); x, y = w.X, w.Y - H * .5; e = np.hypot(x, y); line = (np.abs((e - .6) % 4.2 - 2.1) < .8) & (e < 9.5) | (np.hypot(x, y - 17) < 2.2) | (np.hypot(x, y + 17) < 2.2)
        q = m & line & (d >= 0) & (d < 1); w.cut(q); q = m & line & (d >= 1) & (d < 2.2); shade(w, q, GLOW, .25 + .5 * w.soft, glow=.6); k = (slice(cx - 20 - v.lo[0], cx + 20 - v.lo[0]), slice(0, 128), slice(2, 50)); o = w.on; v.on[k] |= o; v.c[k] = np.where(o[..., None], w.c, v.c[k]); v.g[k] = np.where(o, w.g, v.g[k])
    at = lambda x: 97 - 13 * (1 - (x / 64) ** 2)
    for i in range(132): x = -65.5 + i; y = at(x); q = v.part(x - 2, x + 2, y - 5, y + 5, -5, 5); m = (np.hypot(q.Y - y, q.Z) < 2.9) & (np.abs(q.X - x) < .6); shade(q, m, [0x8a5a26, 0xb9843a, 0xe2b25a, 0xf8d284], .5 + .45 * np.sin(q.X * .9 + np.arctan2(q.Y - y, q.Z) * 2), grain=0.)
    for i, x in enumerate((-48, -32, -16, 0, 16, 32, 48)):
        y = at(x) - 2
        if i % 2: q = v.part(x - 6, x + 6, y - 15, y + 1, -4, 4); [shade(q, q.cap((x, y, 0), (x + dx, y - 13 + abs(dx), dx * .3), 1., .6), GOLDEN[1:], .4 + .1 * dx + 0 * q.Y) for dx in (-2.4, 0, 2.4)]; continue          # 짚 술
        q = v.part(x - 7, x + 7, y - 26, y, -4, 4); k = np.floor((y - q.Y) / 6.5); m = (np.abs(q.X - x - (k % 2 * 2 - 1) * 1.9) < 3.1) & (np.abs(q.Z) < .8) & (q.Y > y - 24); shade(q, m, [0xd8ccb8, 0xf0e8d8, 0xfffaf0], .5 + .3 * (k % 2))
    return v
def throne():
    """대왕이 등지고 자는 고인돌(너비 4.6m, 키 2.3m)"""
    v = Vox((-100, 0, -46), (100, 98, 46), 9); X, Y, Z = v.X, v.Y, v.Z; n = noise(v, 8., 9) * .05 + noise(v, 3.5, 10) * .024
    for sx in (-1, 1): cx = sx * (52 - .05 * Y); w = np.interp(Y, [0, 12, 62], [21, 18, 16]); d = np.interp(Y, [0, 12, 62], [31, 28, 25]); v.on |= ((np.abs((X - cx) / w) ** 4 + np.abs(Z / d) ** 4) < (1 + n) ** 4) & (Y < 62)
    v.on |= (np.abs(X) < 44) & (np.abs(Z + 16 + n * 30) < 6) & (Y < 58); top = 72 - .05 * X; v.on |= (np.abs(X / 92) ** 3.4 + np.abs((Y - top) / (17 + 2.4 * np.cos(X * .05 + 1))) ** 3. + np.abs(Z / 40) ** 3.4) < (1 + n * 1.3) ** 3.4
    r = np.random.default_rng(4)
    for i in range(15): a = i * .4189; x, z, R = np.sin(a) * (78 + 9 * r.random()), np.cos(a) * (32 + 7 * r.random()), 5 + r.random() * 5; q = v.part(x - R * 1.6, x + R * 1.6, 0, R * 1.3, z - R * 1.5, z + R * 1.5); q.on |= q.ell((x, R * .15, z), (R * 1.35, R * .8, R), 2.6) & (np.abs(q.X) > 30)
    m = v.on.copy(); crag(v, m, 12, moss=.42); d = depth(m)
    for cx, cy, R in ((-54, 76, 11), (0, 73, 11), (54, 69, 11)): e = np.hypot(X - cx, Y - cy); line = (np.abs((e - .4) % 4.6 - 2.3) < .95) & (e < R); q = m & line & (d >= 0) & (d < 1.5); shade(v, q, GLOW, .30 + .5 * v.soft, glow=.5)
    return v

DIM = [0x4a3f4c, 0x5a4d5c, 0x6b5d6c, 0x7c6d7b, 0x8d7d8a, 0x9e8e99]
def drift(seed, W, D, H, n):
    """먼지 더미: 뭉게뭉게한 송이가 바닥에 쌓였다"""
    r = np.random.default_rng(seed); v = Vox((-W - 8, 0, -D - 8), (W + 8, H + 12, D + 8), seed); L = [((0, -H * .25, 0), (W * .92, H * 1.1, D * .92))]
    for i in range(n): a = i * 2.39996 + r.random(); q = np.sqrt((i + .5) / n); x, z = np.sin(a) * W * .84 * q, np.cos(a) * D * .84 * q; R = (7.5 + 5.5 * r.random()) * (1.1 - .35 * q); L.append(((x, H * np.sqrt(max(0, 1 - q * q)) * .78 - 1, z), (R * 1.15, R * .86, R * 1.15)))
    m = fluff(v, L, DIM, bias=.05, seam=.08) & v.on; v.nudge(m & (v.Y < 4), -1); v.cut(v.Y < 0)
    for x, z in ((W * .3, D * .35), (-W * .45, D * .15)): y = H * .66; q = Vox((-14, -4, -3), (14, 20, 4), 4); leaf(q, 0, 0, 8.4); q.finish(); o = np.array([int(x) - 14, int(y) - 2, int(z) - 3]) - v.lo; t = tuple(slice(max(0, o[i]), min(v.n[i], o[i] + q.n[i])) for i in range(3)); u = tuple(slice(t[i].start - o[i], t[i].stop - o[i]) for i in range(3)); k = q.on[u]; v.on[t] |= k; v.c[t] = np.where(k[..., None], q.c[u], v.c[t]); v.kind[t] = np.where(k, 0, v.kind[t])
    return v
def stamp(v, q, at, ax=(0, 1, 2), sign=(1, 1, 1)):
    """다른 모형 q 를 축을 바꾸거나 뒤집어 v 의 at 자리(q 의 원점이 놓일 칸)에 얹는다"""
    q.finish(); g = {k: np.transpose(getattr(q, k), ax + ((3,) if k == 'c' else ())) for k in ('on', 'c', 'g', 's')}; lo = [int(q.lo[i]) for i in ax]; n = [q.n[i] for i in ax]
    for i in range(3):
        if sign[i] < 0: g = {k: np.flip(a, i) for k, a in g.items()}; lo[i] = -(lo[i] + n[i])
    o = [int(round(at[i])) + lo[i] - int(v.lo[i]) for i in range(3)]; t = tuple(slice(max(0, o[i]), max(0, min(v.n[i], o[i] + n[i]))) for i in range(3)); u = tuple(slice(t[i].start - o[i], t[i].stop - o[i]) for i in range(3)); k = g['on'][u]
    v.on[t] |= k; v.c[t] = np.where(k[..., None], g['c'][u], v.c[t]); v.kind[t] = np.where(k, 0, v.kind[t]); v.g[t] = np.where(k, g['g'][u], v.g[t]); v.s[t] = np.where(k, g['s'][u], v.s[t]); return v
def tilt(q, a, lo, hi):
    """모형 q 를 x-y 면에서 a(라디안)만큼 기울인 것"""
    q.finish(); v = Vox(lo, hi, q.seed); c, s = np.cos(a), np.sin(a); X, Y = v.X * c - v.Y * s, v.X * s + v.Y * c; i = np.floor(np.stack([X, Y, v.Z], -1)).astype(int) - q.lo; ok = ((i >= 0) & (i < np.array(q.n))).all(-1); i = np.where(ok[..., None], i, 0); t = (i[..., 0], i[..., 1], i[..., 2]); v.on = ok & q.on[t]; v.c = q.c[t].astype(np.float32); v.g = q.g[t]; v.s = q.s[t]; return v
def besom(seed=1):
    """마을의 싸리비 (원점: 자루 끝, 위가 솔). 길이 58칸(1.45m)"""
    v = Vox((-13, 0, -10), (13, 62, 10), seed); v.clay(v.rod(0, 36, 1.6, 1.5), OAK[:5], bias=.1); t = np.clip((v.Y - 27) / 30, 0, 1); rx, rz = 2.8 + 7.6 * t ** .9, 2.6 + 3.2 * t ** .9; d = np.hypot(v.X / rx, v.Z / rz); k = hsh(np.round(v.X / rx * 7), np.round(v.Z / rz * 4), seed * 1.); m = (d < 1) & (v.Y > 27) & (v.Y < 57 + 4 * k - 6 * d * d) & ~((v.Y > 47) & (k < .3) & (d > .3)); v.clay(m, TWIG, bias=.02, blot=.05); v.nudge(m & (k < .3), -1); v.nudge(m & (k > .75), 1)
    for y in (29, 35): q = (np.hypot(v.X / (rx + 1), v.Z / (rz + 1)) < 1) & (np.abs(v.Y - y) < 1.5); v.clay(q, GOLDEN, bias=.1); v.nudge(q & (np.abs((v.X + v.Y + 60) % 3 - 1.5) < .5), -1)
    return v
def hoard():
    """대왕이 마을에서 걷어 온 것들: 먼지 더미에 꽂힌 빗자루, 키, 걸레와 물동이"""
    v = Vox((-74, 0, -48), (74, 92, 48), 12); r = np.random.default_rng(3); L = [((0, -12, 0), (54, 38, 32))]
    for i in range(34): a = i * 2.39996; q = np.sqrt((i + .5) / 34); x, z = np.sin(a) * 50 * q, np.cos(a) * 29 * q; R = 8 + 5 * r.random(); L.append(((x, 25 * np.sqrt(max(0, 1 - q * q)) - 2, z), (R * 1.15, R * .86, R * 1.1)))
    fluff(v, L, DIM, bias=.05, seam=.08); v.cut(v.Y < 0)
    for i, (x, z, a, up) in enumerate(((-33, -6, -.42, 14), (-17, -13, -.16, 20), (-3, -3, .07, 22), (13, -14, .20, 19), (30, -7, .46, 13), (-24, 12, -.30, 13), (17, 9, .28, 17))): q = tilt(besom(i + 2), a, (-40, -4, -10), (40, 64, 10)); stamp(v, q, (x, up, z))
    p = v.part(28, 66, 2, 40, 2, 40); x, y = p.X - 46, p.Y - 20; t = np.clip((y + 15) / 30, 0, 1); n = p.Z - 20 - 6 * (1 - t) + .018 * x * x; m = (np.abs(x) < 10 + 6 * t) & (np.abs(y) < 15) & (np.abs(n) < 1.3); shade(p, m, [0x8a5a2e, 0xb07a3c, 0xd49c52, 0xecc078], .46 + .22 * ((np.floor(x / 2.4) + np.floor(y / 1.8)) % 2)); rim = m & ((np.abs(x) > 8.4 + 6 * t) | (y < -13)); shade(p, rim, TWIG[1:], .5 + 0 * x)          # 키
    q = Vox((-22, 0, -22), (22, 34, 22), 3); pot(q, 0, 0, 0, 24, 12, False); q = tilt(q, -1.2, (-40, -16, -18), (16, 34, 18)); stamp(v, q, (-36, 12, 27)); return v
def jar_tip():
    """넘어져 깨진 장독에서 먼지가 흘러나온다"""
    v = Vox((-40, 0, -30), (48, 48, 30), 6); q = Vox((-24, 0, -24), (24, 44, 24), 3); pot(q, 0, 0, 0, 36, 18, False); a = np.arctan2(q.X, q.Z); q.cut((q.Y > 22 + 6 * np.sin(a * 3 + 1) + 4 * np.sin(a * 7)) & (a > .2) & (a < 2.4)); q = tilt(q, 1.42, (-8, -24, -24), (48, 28, 24)); stamp(v, q, (-32, 15, 0)); L = [((20, -2, 0), (21, 10, 15))]; r = np.random.default_rng(2)
    for i in range(13): t = i * 2.4; d = np.sqrt((i + .5) / 13); L.append(((21 + np.sin(t) * 18 * d, 6 * (1 - d * d) + 1, np.cos(t) * 14 * d), 5 + 3 * r.random()))
    w = Vox(v.lo, v.lo + np.array(v.n), 9); m = fluff(w, L, DIM, bias=.05); w.cut(w.Y < 0); w.finish(); k = w.on & ~v.on; v.on |= k; v.c[k] = w.c[k]
    for x, z, a in ((30, 18, .4), (36, -16, 1.9), (8, 22, 3.)): p = v.part(x - 7, x + 7, 0, 6, z - 7, z + 7); u, t = (p.X - x) * np.cos(a) - (p.Z - z) * np.sin(a), (p.X - x) * np.sin(a) + (p.Z - z) * np.cos(a); m = (np.abs(u) + np.abs(t) * .7 + .3 * u < 5) & (np.abs(p.Y - 1.6 - .05 * u * u) < 1.1); shade(p, m, CLAYPOT, .5 + .1 * u, gloss=.3)          # 깨진 조각
    return v
def lookout():
    """원두막: 네 기둥 위의 마루. 바닥 높이 1.25m, 사방 2.5m"""
    F, W, H = 50, 50, 132; v = Vox((-64, 0, -64), (64, H + 2, 98), 4); X, Y, Z = v.X, v.Y, v.Z; ax, az = np.abs(X), np.abs(Z); q = np.maximum(ax, az); u = np.where(ax > az, Z, X)
    for sx in (-1, 1):
        for sz in (-1, 1): x, z = sx * 43, sz * 43; rockfoot(v, x, z, 9, 6); w = .9 * np.sin(Y * .05 + sx + sz * 2); wood(v, (np.hypot(X - x - w, Z - z) < 4.6 - .008 * Y) & (Y > 3) & (Y < H), Y, np.arctan2(X - x, Z - z) * 5 + 40, OAK[:5], x * .3 + z)
    for y, t in ((F - 7, 47), (H - 7, 46)):
        for s in (-1, 1): d = np.hypot(Y - y, Z - s * 43); wood(v, (d < 3.6) & (ax < t + 7), X, np.arctan2(Y - y, Z) * 4 + 20, OAK[:5], y + s); d = np.hypot(Y - y - 3, X - s * 43); wood(v, (d < 3.4) & (az < t + 7), Z, np.arctan2(Y - y, X) * 4 + 20, OAK[:5], y + s * 3.)
    m = (ax < W + 1.6 * hsh(np.floor((Z + 200) / 8.), 3.)) & (az < W) & (Y > F - 3.4) & (Y < F + .6 * hsh(np.floor((Z + 200) / 8.), 5.)); planks(v, m, X, Z + 200, 8., OAK[1:], 2.)
    for s in (-1, 1): d = np.hypot(Y - F - 21, X - s * 43); wood(v, (d < 2.2) & (az < 44), Z, np.arctan2(Y - F, X) * 3 + 9, OAK[:5], s * 2.)
    d = np.hypot(Y - F - 21, Z + 43); wood(v, (d < 2.2) & (ax < 44), X, np.arctan2(Y - F, Z) * 3 + 9, OAK[:5], 7.)
    for x in (-16, 16): a, b = (x, 0, 88), (x, F + 8, 50); d = v.cap(a, b, 2.5, 2.2); wood(v, d, Y, X + 50, OAK[:5], x * 1.)
    for i in range(5): y = 8 + i * 9.4; z = 88 - y * 38 / (F + 8); d = np.hypot(Y - y, Z - z); wood(v, (d < 2.1) & (ax < 19), X, np.arctan2(Y - y, Z - z) * 3 + 9, OAK[1:], y)          # 사다리
    p = v.part(-36, 20, F, F + 4, -34, 26); m = (np.abs(p.X + 8) < 25 + .6 * np.sin(p.Z * .7)) & (np.abs(p.Z + 4) < 25) & (p.Y < F + 1.8); shade(p, m, [0xa06a34, 0xc48a46, 0xe0ac60, 0xf2c67c], .5 + .22 * ((np.floor(p.X / 2.4) + np.floor(p.Z / 1.6)) % 2)); p = v.part(20, 44, F, F + 26, -40, -16); pot(p, 31, -28, F, 18, 8.6, True)
    p = v.part(-30, 0, F, F + 12, -30, 0)
    for x, z, R in ((-20, -18, 6.), (-9, -22, 5.2)): p.clay(p.ell((x, F + R * .9 + 1, z), (R * 1.15, R * .95, R)), [0x3c5a2c, 0x527438, 0x6f9148, 0x93ad5c], bias=.06, blot=0, gloss=.2); k = p.on & (np.hypot(p.X - x, p.Z - z) < R * 1.3) & (p.Y > F + 2) & (np.abs(np.sin(np.arctan2(p.X - x, p.Z - z) * 5)) < .28); p.nudge(k, -1)          # 참외 대신 늦가을 호박
    v.shut = (Y > H - 1) & (q < 40); return v
def lookout_roof(): v = Vox((-78, 104, -78), (78, 196, 78), 4); thatch(v, 70, 70, 120, 58, inner=(44, 44), seed=15, tie=26., rows=26., thick=10.); return v
def crow():
    """까마귀 몸통 (원점: 발)"""
    v = Vox((-6, 0, -12), (6, 15, 11), 3); INK = [0x17151f, 0x232130, 0x322f45, 0x454162, 0x5c5880]; v.clay(v.ell((0, 6.4, -.6), (3.6, 3.7, 5.6)), INK, bias=.08, blot=.1, gloss=.3); v.clay(v.ell((0, 10.4, 4.), (2.7, 2.7, 3.)), INK, bias=.12, blot=0, gloss=.3); v.clay(v.cap((0, 6.2, -5), (0, 5., -10.6), 2.2, 1.3, 1.) & (v.Y > 4), INK, bias=0., gloss=.3); v.put(v.cap((0, 9.8, 6.4), (0, 9., 10.), 1.2, .6), [0x3a3630, 0x544e44])
    [v.put(v.box(s * 1.6 - .6, s * 1.6 + .6, 10.4, 11.6, 5.4, 7), [0xf6ecd8]) for s in (-1, 1)]; [v.put(v.cap((s * 1.4, 0, 0), (s * 1.3, 3.4, -.4), .6), [0x4a4238]) for s in (-1, 1)]; return v
def crow_wing(): v = Vox((-1, -2, -7), (15, 3, 7), 4); INK = [0x17151f, 0x232130, 0x322f45, 0x454162]; m = (v.X > 0) & (v.X < 13.5 - .12 * (v.Z - 1) ** 2 + 1.2 * (np.floor(v.Z) % 2)) & (np.abs(v.Z + .2 * v.X - 1) < 5.4 - .16 * v.X) & (np.abs(v.Y) < .9); v.clay(m, INK, bias=.06, blot=.15, gloss=.3); return v          # 오른쪽은 뒤집어 쓴다 (원점: 어깨)

ALL = dict(stack=(stack, .025), sheaf=(sheaf, .025), shock=(shock, .025), stub_a=(lambda: stub(3), .025), stub_b=(lambda: stub(8), .025), hay_a=(lambda: hay(5), .025), hay_b=(lambda: hay(12, .7, 13, 22.), .025), hay_c=(lambda: hay(27, .3, 17, 27.), .025),
           stone_a=(lambda: menhir(3, 24, 17, 118, 'ring'), .025), stone_b=(lambda: menhir(11, 21, 16, 96, 'cups', .35), .025), stone_c=(lambda: menhir(18, 26, 18, 132, 'swirl', .2), .025), stone_d=(lambda: menhir(29, 19, 16, 62, None, .5, .10), .025), fallen=(fallen, .025), ropegate=(gate, .025), throne=(throne, .025),
           drift_a=(lambda: drift(4, 34, 26, 17, 24), .025), drift_b=(lambda: drift(9, 58, 42, 25, 46), .025), drift_c=(lambda: drift(15, 22, 19, 13, 14), .025), hoard=(hoard, .025), jar_tip=(jar_tip, .025), lookout=(lookout, .025), lookout_roof=(lookout_roof, .025), crow=(crow, .025), crow_wing=(crow_wing, .025))
HIGH = {'lookout_roof', 'crow', 'crow_wing'}; TINT = dict(stub_a=None)
FAR = dict(stack=2, sheaf=1, shock=1, stub_a=1, stub_b=1, hay_a=1, hay_b=1, hay_c=1, stone_a=2, stone_b=2, stone_c=2, stone_d=1, fallen=1, ropegate=2, throne=2, drift_a=1, drift_b=2, drift_c=1, hoard=2, jar_tip=1, lookout=2, lookout_roof=2)
EASE = dict(stack=1, sheaf=1, shock=1, stone_a=2, stone_b=2, stone_c=2, stone_d=2, fallen=2, ropegate=2, throne=2, drift_a=2, drift_b=2, drift_c=2, hoard=1, jar_tip=1, lookout=1, lookout_roof=1, crow=1, crow_wing=0)
SHADY = dict(stub_a=.5, stub_b=.5, hay_a=.42, hay_b=.42, hay_c=.42)
