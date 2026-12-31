"""도트 예시의 그림을 모두 찍어 rpg3d/dot/ 에 넣는다. python dot_pack.py (여덟 방향, 검사 45장·도깨비 18장씩)"""
import os, json, math, numpy as np
from multiprocessing import Pool
from PIL import Image
from dot import Pic, J, PAL, NM, ID, MAT, R
from dot_body import hero, goblin
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../rpg3d/dot'); ACT = {'hero': dict(idle=6, walk=8, run=8, cut0=8, cut1=8, cut2=11), 'goblin': dict(idle=6, swing=9, hit=4)}
def one(a):
    who, act, d, i, n = a; u = i / (n if act in ('idle', 'walk', 'run') else n - 1); im = (hero if who == 'hero' else goblin)(act, u, d * 45).draw(160, 150, 80, 100); return crop(im, 80, 100)
def crop(im, ox, oy): y, x = np.nonzero(im[..., 3]); x0, x1, y0, y1 = x.min(), x.max() + 1, y.min(), y.max() + 1; return im[y0:y1, x0:x1], ox - x0, oy - y0
def atlas(items, W, name):
    o = sorted(range(len(items)), key=lambda i: -items[i][0].shape[0]); x = y = rh = 0; pos = [0] * len(items)
    for i in o:
        h, w = items[i][0].shape[:2]
        if x + w > W: x, y, rh = 0, y + rh + 1, 0
        pos[i] = (x, y); x += w + 1; rh = max(rh, h)
    A = np.zeros((y + rh, W, 4), np.uint8)
    for (im, *_), (x, y) in zip(items, pos): A[y:y + im.shape[0], x:x + im.shape[1]] = im
    save(A, name); return [[int(v) for v in (x, y, im.shape[1], im.shape[0], ox, oy)] for (im, ox, oy), (x, y) in zip(items, pos)]
def save(A, name): I = Image.fromarray(A); q = I.quantize(256, method=2, dither=0) if False else I; q.save(os.path.join(OUT, name), optimize=True)
rnd = np.random.default_rng(7); O = J()
def tree(kind, seed):
    g = np.random.default_rng(seed); p = Pic(1); p.rod(O, (0, 0, 0), (1, 26, 0), 3.4, 2.4, 'wood', 1); p.rod(O, (-3, 0, 1), (0, 5, 0), 1.6, 2, 'wood', 1); p.rod(O, (4, .5, 0), (0, 5, 0), 1.4, 2, 'wood', 1); p.rod(O, (1, 18, 0), (11, 28, 2), 1.6, 1.1, 'wood', 1); C = [(0, 38, 0, 13), (-12, 31, 2, 9), (13, 32, 1, 9), (3, 47, -2, 10), (-6, 43, 3, 9), (4, 30, 6, 8)]
    for i, (x, y, z, r) in enumerate(C):
        r *= g.uniform(.9, 1.1); p.ball(O, (x, y, z), r * .8, kind, 2 + i)
        for _ in range(60): v = g.normal(size=3); v /= np.linalg.norm(v); p.ball(O, (x + v[0] * r * .84, y + v[1] * r * .8, z + v[2] * r * .84), g.uniform(1.5, 2.7), kind, 2 + i)
    return p.draw(80, 84, 40, 76)
def pine(seed):
    g = np.random.default_rng(seed); p = Pic(1); p.rod(O, (0, 0, 0), (0, 20, 0), 2.8, 2, 'wood', 1)
    for i, (y, r) in enumerate(((14, 14), (24, 11.5), (33, 9), (41, 6))):
        for a in np.linspace(0, 6.28, 30): k = r * g.uniform(.85, 1.08); p.rod(O, (0, y + 9, 0), (math.cos(a) * k, y - 1.5 * g.random(), math.sin(a) * k), 2.2, 1.5, 'leaf', 2 + i)
    return p.draw(60, 76, 30, 66)
def house():
    p = Pic(1)
    for x in np.arange(-24, 24.1, 1.5):
        for y in np.arange(1, 20, 1.5): p.ball(O, (x, y, 13), 1.4, 'plaster', 1, 2 if y < 17 else 1)
    p.rod(O, (-28, 0, 15), (28, 0, 15), 2.6, 2.6, 'stone', 2)
    for x in (-25, -9, 8, 25): p.rod(O, (x, 1, 14.5), (x, 21, 14.5), 1.6, 1.6, 'wood', 3)
    for x0, x1 in ((-21, -13), (12.5, 21)):
        for x in np.arange(x0, x1 + .1, 1):
            for y in np.arange(5, 15, 1): p.ball(O, (x, y, 14.4), .9, 'wood' if x in (x0, x1) or y in (5, 14) or abs(x - (x0 + x1) / 2) < .6 or y == 10 else 'glow', 4, 2)
    for x in np.arange(-5, 5.1, 1):
        for y in np.arange(2.5, 17, 1): p.ball(O, (x, y, 14.4), .9, 'wood' if abs(x) > 4.4 or y > 15.6 or abs(x) < .6 or y in (6.5, 11.5) else 'glow', 5, 2)
    for i, x in enumerate(np.arange(-34, 34.1, 2.6)):
        e = max(0, abs(x) - 26) * .55; p.rod(O, (x * .9, 37 - e - x * x * .003, 0), (x, 19 - e * .3 + (i % 3) * .5, 23 - e * .5), 2.3, 2.5, 'thatch', 6 + i % 2)
    for y, z in ((25.4, 16.6), (31, 9.5)): p.rod(O, (-32, y - 1.4, z), (32, y - 1.4, z), .8, .8, 'rope', 9, 90, 1)
    p.rod(O, (-29, 37, 0), (29, 37, 0), 2.6, 2.6, 'thatch', 8); return p.draw(92, 74, 46, 60)
def post(red):
    p = Pic(1); p.rod(O, (0, 0, 0), (0, 27, 0), 4.6, 5.0, 'wood', 1); p.ball(O, (0, 20, 4.2), 1.7, 'wood', 2)
    if red: p.egg(O, (0, 29, 0), (8, 2.4, 7), 'maple', 3); p.rod(O, (0, 30, 0), (0, 32, 0), 4.6, 3.6, 'maple', 3)
    else: p.egg(O, (0, 28.5, 0), (7.6, 1.6, 7), 'hair', 3); p.rod(O, (0, 30, 0), (0, 35, 0), 4.2, 3.8, 'hair', 3)
    F = 'fff0d0'; K = '1e1518'; q = lambda x, y, z: np.array([x, y, z], float)
    for s in (-1, 1): p.px.append((q(s * 2.4, 23, 4.6), [(0, 0, F), (s, 0, F), (0, 1, K), (s, 1, F), (0, -1, F), (s, -1, F), (-s, -3, K), (0, -3, K), (s, -4, K)], 4))
    p.px.append((q(0, 15.6, 4.8), [(i, 0, K) for i in range(-3, 4)] + [(i, 1, F if i % 2 else K) for i in range(-3, 4)] + [(i, 2, K) for i in range(-2, 3)], 4)); p.px.append((q(0, 9, 4.8), [(0, i, K) for i in (0, 2, 4, 5)] + [(1, 0, K), (-1, 2, K), (1, 4, K)], 4)); return p.draw(28, 54, 14, 48)
def lamp():
    p = Pic(1); p.rod(O, (0, 0, 0), (0, 31, 0), 1.4, 1.2, 'wood', 1); p.rod(O, (-1, 30, 0), (9, 30, 0), 1.1, .9, 'wood', 1); p.egg(O, (8, 23, 0), (3.6, 4.2, 3.6), 'glow', 2, 7); p.rod(O, (6, 27.4, 0), (10, 27.4, 0), 1, 1, 'maple', 3); p.rod(O, (6, 18.8, 0), (10, 18.8, 0), 1, 1, 'maple', 3); return p.draw(30, 46, 12, 38)
def rock(s): g = np.random.default_rng(s); p = Pic(1); p.ball(O, (0, 2, 0), 4.4, 'stone', 1); p.ball(O, (4.5, 1, 1), 3.2, 'stone', 1); p.ball(O, (-4, 1, 1), 2.6 + g.random(), 'stone', 1); return p.draw(24, 16, 12, 11)
def bush(k, s):
    g = np.random.default_rng(s); p = Pic(1)
    for _ in range(46): v = g.normal(size=3); v /= np.linalg.norm(v); p.ball(O, (v[0] * 7, 4 + abs(v[1]) * 4, v[2] * 5), g.uniform(1.6, 2.6), k, 1)
    return p.draw(30, 24, 15, 18)
def ground(W, H):
    """바닥: 풀과 흙길을 칸 덩어리로 칠하고, 풀포기와 돌을 하나씩 찍는다"""
    C = lambda s: np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)] + [255], np.uint8); G = [C(c) for c in ('4f8a46', '5c9a4c', '6cab54', '84bf60')]; S = [C(c) for c in ('8a5e44', 'a87650', 'bc8a5e', 'cfa072')]; A = np.zeros((H, W, 4), np.uint8); A[:] = G[1]
    def noise(sc, sd): g = np.random.default_rng(sd); a = g.random((H // sc + 3, W // sc + 3)); y, x = np.mgrid[0:H, 0:W] / sc; i, j = y.astype(int), x.astype(int); u, v = y - i, x - j; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v); return (a[i, j] * (1 - v) + a[i, j + 1] * v) * (1 - u) + (a[i + 1, j] * (1 - v) + a[i + 1, j + 1] * v) * u
    n = noise(34, 1) * .65 + noise(11, 2) * .35; A[n > .6] = G[2]; A[n < .36] = G[0]
    y, x = np.mgrid[0:H, 0:W]; d = np.minimum(np.abs(y - H * .53 - np.sin(x / 70) * 16) * 1.0, np.where(y < H * .55, np.abs(x - W * .52 - np.sin(y / 40) * 14) * .9, 99)); e = d + (noise(7, 3) - .5) * 9; path = e < 25; A[path] = S[1]; A[path & (noise(16, 4) > .58)] = S[2]; rim = path & ~(e < 23.2); A[rim] = S[0]; shade = path & np.roll(~path, 2, 0); A[shade] = S[0]
    g = np.random.default_rng(5); T = [((0, 0, 3), (0, -1, 3), (-1, -1, 0), (1, 0, 0), (2, -1, 3), (2, 0, 3), (-1, 0, 0)), ((0, 0, 3), (0, -1, 3), (0, -2, 3), (1, 0, 0), (-1, 0, 0), (-1, -1, 3)), ((0, 0, 0), (1, 0, 0), (2, 0, 0), (1, -1, 3))]
    for _ in range(W * H // 170):
        X, Y = int(g.integers(4, W - 5)), int(g.integers(4, H - 4))
        if path[Y - 3:Y + 2, X - 3:X + 4].any():
            if path[Y - 2:Y + 3, X - 3:X + 4].all() and g.random() < .5: A[Y, X:X + 2] = S[3]; A[Y + 1, X:X + 2] = S[0]
            continue
        for a, b, c in T[int(g.integers(3))]: A[Y + b, X + a] = G[c]
        if g.random() < .07: c = C(('ffe08a', 'ff9fb0', 'fff6e0')[int(g.integers(3))]); A[Y - 3, X] = A[Y - 2, X - 1] = A[Y - 2, X + 1] = A[Y - 1, X] = c; A[Y - 2, X] = C('e09a3a')
    return A, path
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); jobs = [(w, a, d, i, n) for w, A in ACT.items() for a, n in A.items() for d in range(8) for i in range(n)]
    with Pool() as P: im = P.map(one, jobs, 4)
    J_ = {'act': ACT}; k = 0
    for w, A in ACT.items(): n = sum(A.values()) * 8; J_[w] = atlas(im[k:k + n], 1024, w + '.png'); k += n
    pr = [(tree('maple', 1), 40, 76), (tree('ocher', 2), 40, 76), (tree('leaf', 3), 40, 76), (pine(4), 30, 66), (house(), 46, 60), (post(1), 14, 48), (post(0), 14, 48), (lamp(), 12, 38), (rock(1), 12, 11), (bush('leaf', 2), 15, 18), (bush('maple', 3), 15, 18)]; J_['prop'] = atlas([crop(*p) for p in pr], 256, 'prop.png'); A, _ = ground(640, 440); save(A, 'ground.png')
    json.dump(J_, open(os.path.join(OUT, 'dot.json'), 'w'), separators=(',', ':')); cs = {tuple(c) for f in ('hero.png', 'goblin.png', 'prop.png', 'ground.png') for c in np.array(Image.open(os.path.join(OUT, f)).convert('RGBA')).reshape(-1, 4)}; print(len(jobs), '장, 색', len(cs))
