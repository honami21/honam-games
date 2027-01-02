"""땅의 무늬. 도트 하나가 2.5cm 인 512 x 512 무늬 셋(흙, 낙엽, 길)을 이음매 없이 그린다. 색과 모양은 레퍼런스 마을 그림의 땅을 따른다."""
import numpy as np
from vox import nd, rgb
N = 512
def smooth(r, sx, sz=None): a = nd.gaussian_filter(r.random((N, N)), (sx, sz or sx), mode='wrap'); return (a - a.mean()) / a.std()
def lay(cols, i): return np.array([rgb(c) for c in cols])[np.clip(np.floor(i), 0, len(cols) - 1).astype(int)]
def star(R, turn, r, tips=5):
    """단풍잎 한 장: 뾰족한 끝이 여럿인 별. [칸들의 자리]"""
    n = int(R) + 2; x, z = np.meshgrid(np.arange(-n, n + 1), np.arange(-n, n + 1), indexing='ij'); a = np.arctan2(x, z) + turn; d = np.hypot(x, z); edge = R * (.42 + .58 * np.abs(np.cos(a * tips / 2)) ** 1.7) * (.9 + .2 * r.random()); m = d < edge + .3; return x[m], z[m], (d[m] / np.maximum(edge[m], .1))
def patch(c, r, x, z, size, cols, under, leaf=(3.4, 6.2), taken=None):
    """잎 무더기: 별 모양 잎을 겹쳐 앉히고, 남동쪽 가장자리에 한 칸 그늘을 둔다"""
    on = {}; n = max(2, int(size * size / 16))
    for i in range(n):
        t = i * 2.4 + r.random(); d = size * np.sqrt((i + .2) / n); R = leaf[0] + r.random() * (leaf[1] - leaf[0]) * (1.15 - .5 * d / size); tone = r.integers(0, len(cols)); px, pz = x + np.sin(t) * d, z + np.cos(t) * d
        for a, b, e in zip(*star(R, r.random() * 6.28, r)): on[int(px + a) % N, int(pz + b) % N] = max(0, tone - (e > .72) * (r.random() < .5))
    for (a, b) in on:
        for q in ((a + 1) % N, b), (a, (b + 1) % N): c[q] = rgb(under) if q not in on else c[q]
    for (a, b), k in on.items(): c[a, b] = rgb(cols[k])
def scatter(r, count, gap):
    out = []
    for i in range(count * 40):
        x, z = r.random() * N, r.random() * N
        if all(min(abs(x - a), N - abs(x - a)) ** 2 + min(abs(z - b), N - abs(z - b)) ** 2 > gap * gap for a, b in out): out.append((x, z))
        if len(out) >= count: break
    return out
def pile(c, r, x, z, a, b, turn, cols, L=(2.2, 3.3), W=(1.15, 1.75), thick=1.5, shade=.90):
    """낙엽 무더기: 손톱만 한 잎을 길쭉한 자리 두세 곳에 겹쳐 뿌린다. 가운데는 빽빽하고 밝게, 가장자리는 성기고 흙빛에 가깝게"""
    ct, st = np.cos(turn), np.sin(turn); on = {}; spots = [(0., 0., 1.)] + [((r.random() - .5) * 2.2, (r.random() - .5) * 1.7, .38 + .3 * r.random()) for _ in range(3 if a > 12 else 1 if a > 5 else 0)]; leaves = []
    for ox, oz, f in spots:
        n = max(1, int(a * b * f * f * thick * 4 / ((L[0] + L[1]) * (W[0] + W[1]))))
        for u in r.random(n) ** .62: t = r.random() * 6.283; leaves.append((u, ox * a + u * np.cos(t) * a * f, oz * b + u * np.sin(t) * b * f))
    for u, px, pz in sorted(leaves, reverse=True):
        q = turn + (r.random() - .5) * 1.5; cq, sq = np.cos(q), np.sin(q); l = (L[0] + r.random() * (L[1] - L[0])) * (1.1 - .25 * u); w = W[0] + r.random() * (W[1] - W[0]); k = int(np.clip((1.06 - u) * len(cols) * .9 + (r.random() - .5) * 1.7, 0, len(cols) - 1)); cx, cz = x + px * ct - pz * st, z + px * st + pz * ct; m = int(l) + 2
        for i in range(-m, m + 1):
            for j in range(-m, m + 1):
                X, Z = np.floor(cx) + i + .5 - cx, np.floor(cz) + j + .5 - cz; e = ((X * cq + Z * sq) / l) ** 2 + ((-X * sq + Z * cq) / w) ** 2
                if e < 1: on[int(np.floor(cx) + i) % N, int(np.floor(cz) + j) % N] = k
    for _ in range(2):          # 잎 사이로 흙이 점점이 보이지 않게 메운다
        for i, j in {((i + d) % N, (j + e) % N) for i, j in on for d, e in ((1, 0), (-1, 0), (0, 1), (0, -1))} - set(on):
            near = [on[q] for q in (((i + 1) % N, j), ((i - 1) % N, j), (i, (j + 1) % N), (i, (j - 1) % N)) if q in on]
            if len(near) >= 3: on[i, j] = max(0, min(near) - 1)
    for (i, j) in on:
        for q in ((i + 1) % N, j), (i, (j + 1) % N): c[q] = c[q] * shade if q not in on else c[q]
    for (i, j), k in on.items(): c[i, j] = rgb(cols[k])
def dirt():
    """흙: 넓고 옅은 얼룩 위에, 그림처럼 옆으로 길쭉한 밝은 낙엽 무더기를 드문드문"""
    r = np.random.default_rng(3); t = smooth(r, 13, 9) * .62 + smooth(r, 4.4, 3.) * .46 + smooth(r, 1.3) * .24; c = lay([0x8d5d46, 0x96664d, 0xa06b4f, 0xaa7152, 0xb37754, 0xbb7d57], 2.8 + t * 1.2)
    for x, z in scatter(r, 76, 40): k = r.random() ** 1.3; pile(c, r, x, z, 8 + 17 * k, 4.4 + 8.5 * k * (.6 + .6 * r.random()), (r.random() - .5) * 1.1, [0xbf8053, 0xcb8956, 0xd6925b, 0xdf9b60, 0xe5a266])
    for x, z in scatter(r, 9, 110): k = r.random(); pile(c, r, x, z, 6 + 7 * k, 3.6 + 3.5 * k, (r.random() - .5) * 1.4, [0x8f3b30, 0xa84635, 0xb9513a, 0xc25a3f], (2.8, 4.), (1.4, 2.), 1.15, .84)
    for x, z in scatter(r, 150, 22): pile(c, r, x, z, 1, 1, r.random() * 6.283, [[0xc88655], [0xd8955c], [0xb9824f]][int(r.random() * 3)], thick=.1, shade=.93)
    for x, z in scatter(r, 60, 36): pile(c, r, x, z, 1, 1, r.random() * 6.283, [[0xb15239], [0xc36a3d], [0x9a4030]][int(r.random() * 3)], (2.4, 3.4), (1.3, 1.9), .1, .88)
    return c
def litter():
    """낙엽 덮인 비탈: 어두운 흙 위에 붉은 무더기와 주황 무더기"""
    r = np.random.default_rng(5); t = smooth(r, 9, 6) * .6 + smooth(r, 2.6) * .42 + smooth(r, 1.) * .2; c = lay([0x553632, 0x5c3b36, 0x623f38, 0x69433b, 0x71473c], 2.3 + t * 1.05)
    for x, z in scatter(r, 165, 29):
        k = r.random() ** 1.1; a, b, q = 8 + 18 * k, 5 + 9 * k * (.6 + .6 * r.random()), (r.random() - .5) * 1.2
        if r.random() < .55: pile(c, r, x, z, a, b, q, [0x974533, 0xa14a38, 0xab513a, 0xb3553c, 0xbb5b3f], (2.8, 4.2), (1.5, 2.2))
        else: pile(c, r, x, z, a * .9, b * .9, q, [0xa35a39, 0xae613b, 0xb7683d, 0xc07043], (2.8, 4.2), (1.5, 2.2))
    for x, z in scatter(r, 170, 20): pile(c, r, x, z, 1, 1, r.random() * 6.283, [[0xab513a], [0xb8683d], [0x974533]][int(r.random() * 3)], (2.4, 3.6), (1.4, 2.), .1)
    return c
def road():
    r = np.random.default_rng(7); t = smooth(r, 14, 9) * .5 + smooth(r, 4, 2.2) * .55 + smooth(r, 1.) * .35; c = lay([0xbe845f, 0xc78d66, 0xce936a, 0xd4986e, 0xd79d71, 0xdca67b], 3.0 + t * .85)
    for x, z in scatter(r, 26, 60):                                       # 잔돌
        R = 1.6 + r.random() * 1.8
        for a in range(-4, 5):
            for b in range(-4, 5):
                d = np.hypot(a / R, b / R * 1.2); p = (int(x + a) % N, int(z + b) % N)
                if d < 1: c[p] = rgb([0x8a7f8c, 0xa3959c, 0xb9a9a8][min(2, int((1 - (a + b) / R / 2) * 1.4))])
                elif d < 1.5 and a + b > 0: c[p] = c[p] * .82
    for x, z in scatter(r, 60, 36):                                       # 마른 흙이 갈라진 짧은 줄
        a = (r.random() - .5) * 1.; L = 4 + r.random() * 10
        for k in range(int(L)): c[int(x + k * np.cos(a)) % N, int(z + k * np.sin(a) + np.sin(k * .5)) % N] = rgb(0xb77c58)
    return c
def rock(M=256):
    """벼랑에 입히는 바위 결(도트 하나 2.5cm). 빨강: 옆면의 밝기(오른쪽 위로 뻗는 넓은 붓 자국), 초록: 윗면의 밝기, 파랑: 윗면에 앉은 낙엽"""
    global N; keep, N = N, M; r = np.random.default_rng(12); X, Y = np.meshgrid(np.arange(M), np.arange(M), indexing='ij'); near = np.full((M, M), 1e9); tone = np.zeros((M, M)); warp = smooth(r, 5) * 2.2 + smooth(r, 1.6) * 1.3
    for i in range(80):                                                                         # 넓은 붓 자국: 모서리에 금을 긋지 않는다(그림에는 금이 없다)
        x, y, t = r.random() * M, r.random() * M, r.random(); a = (X - x + M / 2) % M - M / 2; b = (Y - y + M / 2) % M - M / 2; d = np.hypot((a - b * .30) * 1.7 + warp, b * .52 + warp * .5); m = d < near; near = np.where(m, d, near); tone = np.where(m, t, tone)
    n = r.random((M, M)); lean = np.stack([np.roll(n[:, j], int(j * .5)) for j in range(M)], 1); lean = nd.gaussian_filter(lean, (1.5, 7.), mode='wrap'); lean = np.stack([np.roll(lean[:, j], -int(j * .5)) for j in range(M)], 1); lean = (lean - lean.mean()) / lean.std()
    v = (np.floor(tone * 5) / 4 - .5) * .20 + np.clip(np.round(lean * .9), -1, 1) * .045; t = smooth(r, 4) * .6 + smooth(r, 1.4) * .5; u = np.clip(np.round(t), -1.5, 1.5) * .06; leaf = np.zeros((M, M, 3))
    for x, z in scatter(r, 15, 44): patch(leaf, r, x, z, 5 + r.random() * 9, [0x000050, 0x000082, 0x0000b4, 0x0000e6], 0x000000, (3.4, 6.2))
    N = keep; return np.dstack([128 * (1 + v), 128 * (1 + u), np.sqrt(leaf[..., 2] / 255) * 255 if leaf.max() <= 1.5 else leaf[..., 2]]).clip(0, 255).astype(np.uint8)
def strokes(c, r, n, cols, L=(3, 8), lean=.5, gap=None):
    """가는 풀잎이나 지푸라기: 한 칸 굵기의 짧은 줄을 흩뿌린다. lean 은 눕는 쪽의 흐트러짐(3 이면 아무 쪽)"""
    for i in range(n):
        x, z, a, l = r.random() * N, r.random() * N, 1.5708 + (r.random() - .5) * 2 * lean, L[0] + r.random() * (L[1] - L[0]); k = rgb(cols[int(r.random() * len(cols))]); m = int(l)
        for q in range(m): c[int(x + np.cos(a) * q) % N, int(z + np.sin(a) * q) % N] = k * (1 - .10 * (q > m * .7))
def turf():
    """마른 풀밭: 금빛 잔디. 넓은 얼룩 위에 잔디 잎을 결대로 눕히고, 군데군데 맨흙과 붉은 잎"""
    r = np.random.default_rng(21); t = smooth(r, 16, 11) * .60 + smooth(r, 5, 4) * .42 + smooth(r, 1.3) * .28; c = lay([0x8a6242, 0x976c44, 0xa47646, 0xb08049, 0xbb8a4c, 0xc5934f], 2.9 + t * 1.15); big = smooth(r, 20, 15)
    strokes(c, r, 2600, [0x8f6a42, 0x86603f, 0x9a7244], (3, 7), .7); strokes(c, r, 4200, [0xc4924e, 0xcd9c54, 0xd6a65b, 0xbd8a49], (3, 8), .6); strokes(c, r, 900, [0xdfb267, 0xe6bb72], (3, 7), .5); strokes(c, r, 420, [0x8d8448, 0x9a8f4c, 0x7e7743], (3, 6), .7)
    for x, z in scatter(r, 16, 90): k = r.random(); pile(c, r, x, z, 7 + 10 * k, 4.5 + 5 * k, (r.random() - .5) * 1.1, [0x9a6a4a, 0xa4714d, 0xad7950], (2.4, 3.6), (1.5, 2.2), 1.1, .96)
    for x, z in scatter(r, 46, 46): pile(c, r, x, z, 1, 1, r.random() * 6.283, [[0xb15239], [0xc8703c], [0x9a4030]][int(r.random() * 3)], (2.2, 3.2), (1.3, 1.8), .1, .90)
    return c
def soil():
    """벼를 벤 논바닥: 짙은 흙에 마른 금이 가고 지푸라기가 흩어졌다"""
    r = np.random.default_rng(23); t = smooth(r, 12, 9) * .55 + smooth(r, 3.6) * .42 + smooth(r, 1.) * .22; c = lay([0x62493a, 0x6b5040, 0x745845, 0x7d604a, 0x86684f], 2.4 + t * 1.0); P = np.array(scatter(r, 62, 48)); X, Z = np.meshgrid(np.arange(N), np.arange(N), indexing='ij'); wx, wz = smooth(r, 7) * 3.2 + smooth(r, 2) * 1.1, smooth(r, 7) * 3.2 + smooth(r, 2) * 1.1; one = np.full((N, N), 1e9); two = one.copy()
    for a, b in P: d = np.hypot((X + wx - a + N / 2) % N - N / 2, (Z + wz - b + N / 2) % N - N / 2); two = np.minimum(two, np.maximum(one, d)); one = np.minimum(one, d)
    gap = two - one; crack = gap < 1.5 + .7 * smooth(r, 9); c[crack] = rgb(0x4a352c); c[(gap < 3.4) & ~crack] *= 1.06; strokes(c, r, 620, [0xc19a5c, 0xd0aa68, 0xb08a50, 0xdcb978], (4, 10), 3.); strokes(c, r, 260, [0x584034, 0x503a30], (2, 5), 3.); return c
def sod():
    """논두렁의 풀: 누르스름한 초록 위에 금빛 마른 풀이 섞였다"""
    r = np.random.default_rng(31); t = smooth(r, 16, 11) * .60 + smooth(r, 5, 4) * .42 + smooth(r, 1.3) * .28; c = lay([0x69683a, 0x75723d, 0x827c42, 0x908848, 0x9e944e, 0xac9f55], 2.8 + t * 1.15)
    strokes(c, r, 2600, [0x626835, 0x586132, 0x716f3c], (3, 7), .7); strokes(c, r, 3900, [0x8c9146, 0x99994c, 0xa8a252, 0x7f8a42], (3, 8), .6); strokes(c, r, 1300, [0xc2ac5a, 0xd0b763, 0xb59c50], (3, 8), .5); strokes(c, r, 420, [0x6d8a3e, 0x7d9a48], (3, 6), .7)
    for x, z in scatter(r, 14, 100): k = r.random(); pile(c, r, x, z, 6 + 9 * k, 4 + 4.5 * k, (r.random() - .5) * 1.1, [0x8f7148, 0x9b7a4c, 0xa88452], (2.4, 3.6), (1.5, 2.2), 1.1, .96)
    for x, z in scatter(r, 40, 50): pile(c, r, x, z, 1, 1, r.random() * 6.283, [[0xc88a34], [0xb9702e], [0xa8532c]][int(r.random() * 3)], (2.2, 3.2), (1.3, 1.8), .1, .90)
    return c
def oakfall():
    """참나무 숲의 바닥: 검은 흙 위에 누런 떡갈잎이 켜켜이"""
    r = np.random.default_rng(33); t = smooth(r, 9, 6) * .6 + smooth(r, 2.6) * .42 + smooth(r, 1.) * .2; c = lay([0x4c382a, 0x54402e, 0x5d4733, 0x664e37, 0x70573c], 2.3 + t * 1.05)
    for x, z in scatter(r, 175, 28):
        k = r.random() ** 1.1; a, b, q = 8 + 18 * k, 5 + 9 * k * (.6 + .6 * r.random()), (r.random() - .5) * 1.2; tone = r.random(); pile(c, r, x, z, a, b, q, [0x8a5a2c, 0x9a6830, 0xa97636, 0xb7843c, 0xc49144] if tone < .55 else [0x7c4a28, 0x8e562b, 0x9e632f, 0xac7034] if tone < .85 else [0x6d6a32, 0x7c783a, 0x8b8642], (3., 4.8), (1.5, 2.3))
    for x, z in scatter(r, 150, 22): pile(c, r, x, z, 1, 1, r.random() * 6.283, [[0xc99a4a], [0xb5652f], [0x9a7434]][int(r.random() * 3)], (2.6, 3.9), (1.4, 2.), .1)
    return c
def slab():
    """박석: 크기가 제각각인 넓적한 돌을 깐 마당. 돌마다 빛깔과 모서리의 빛이 다르고, 틈에는 흙과 이끼가 찼다"""
    r = np.random.default_rng(41); P = np.array(scatter(r, 330, 23)); K = np.stack([1. + .5 * r.random(len(P)), 1. + .2 * r.random(len(P))], 1); tone = r.random(len(P)); X, Z = np.meshgrid(np.arange(N), np.arange(N), indexing='ij'); wx, wz = smooth(r, 5) * 1.5 + smooth(r, 1.6) * .5, smooth(r, 5) * 1.5 + smooth(r, 1.6) * .5; one = np.full((N, N), 1e9); two = one.copy(); who = np.zeros((N, N), int); dx, dz = np.zeros((N, N)), np.zeros((N, N))
    for n, (a, b) in enumerate(P): u, w = (X + wx - a + N / 2) % N - N / 2, (Z + wz - b + N / 2) % N - N / 2; d = np.maximum(np.abs(u) * .86 + np.abs(w) * .30, np.abs(w) * 1.12 + np.abs(u) * .22); m = d < one; two = np.where(m, one, np.minimum(two, d)); one = np.where(m, d, one); who = np.where(m, n, who); dx = np.where(m, u, dx); dz = np.where(m, w, dz)
    gap = two - one; t = (tone[who] - .5) * 2.5 + smooth(r, 7) * .50 + smooth(r, 1.8) * .45 + smooth(r, .9) * .30; c = lay([0x6b5e5c, 0x7a6c68, 0x897a74, 0x988880, 0xa7978c, 0xb6a698, 0xc4b4a4], 3.4 + t); up = -(dx + dz * .8) / np.maximum(np.hypot(dx, dz), 1); rim = (gap >= 2.6) & (gap < 5.4); c[rim] *= (1 + .15 * np.sign(up) * (np.abs(up) > .2))[rim][:, None]
    crack = np.zeros((N, N), bool)
    for x, z in scatter(r, 60, 50):          # 금 간 돌
        a = r.random() * 6.283
        for k in range(int(9 + 15 * r.random())): a += (r.random() - .5) * .7; x += np.cos(a); z += np.sin(a); crack[int(x) % N, int(z) % N] = True
    c[crack] *= .72; worn = smooth(r, 11, 9) + .35 * smooth(r, 2.); sand = worn > 1.25; c[sand] = lay([0xa87a58, 0xb58562, 0xc2906a, 0xcd9a72], 2 + smooth(r, 2.) * .9)[sand]; joint = gap < 2.6 + .5 * smooth(r, 3); moss = smooth(r, 9) > .35; c[joint] = np.where(moss[..., None], lay([0x4b4a30, 0x5b5a36, 0x6c6a3e], 1.5 + smooth(r, 1.2)), lay([0x4c3a34, 0x5a463c, 0x6a5244], 1.5 + smooth(r, 1.2)))[joint]; return c
def slips(c, r, count, gap, cols, L=(4.2, 7.2), W=(.75, 1.2), shade=.80):
    """낱장으로 떨어진 댓잎: 가늘고 길며 양 끝이 뾰족하다"""
    for x, z in scatter(r, count, gap): pile(c, r, x, z, 1, 1, r.random() * 6.283, [cols[int(r.random() * len(cols))]], L, W, .1, shade)
STRAW = [0x8a7448, 0xa18a56, 0xb9a468, 0xcfbd80, 0xe2d49c]
def humus():
    """대숲의 흙: 축축하고 짙은 흙에 이끼가 얼룩지고, 마른 댓잎이 낱장으로 떨어져 있다"""
    r = np.random.default_rng(51); t = smooth(r, 13, 10) * .60 + smooth(r, 4.2, 3.2) * .46 + smooth(r, 1.2) * .24; c = lay([0x463a2c, 0x514332, 0x5c4d39, 0x675741, 0x726149, 0x7d6b51], 2.7 + t * 1.15); g = smooth(r, 15, 12) * .8 + smooth(r, 3.4) * .5 + smooth(r, 1.1) * .22; m = g > .62; c[m] = lay([0x3d4527, 0x47512c, 0x525e32, 0x5f6c39, 0x6d7b42], 1.0 + (g - .62) * 1.5 + smooth(r, 1.7) * .62 + smooth(r, .8) * .42)[m]
    for x, z in scatter(r, 30, 62): k = r.random(); pile(c, r, x, z, 7 + 11 * k, 4.5 + 6 * k, r.random() * 3.14, [0x806a44, 0x947c4e, 0xa98f5a, 0xbda468], (3.8, 6.4), (.8, 1.25), .55, .84)
    slips(c, r, 620, 13, STRAW); return c
def bamfall():
    """대숲 바닥: 짙은 흙이 보이지 않게 마른 댓잎이 켜켜이 쌓였다"""
    r = np.random.default_rng(53); t = smooth(r, 15, 11) * .62 + smooth(r, 5) * .40 + smooth(r, 1.2) * .24; c = lay([0x54452e, 0x605037, 0x6c5b3e, 0x786645, 0x84714c], 2.5 + t * 1.1)
    for tone, n, gap in (([0x6b5a3a, 0x76643f, 0x806e46, 0x5f6138], 1500, 7), ([0x8c7a4c, 0x978453, 0xa28f5a, 0x7d7c48], 1300, 8)): slips(c, r, n, gap, tone, (5., 8.4), (1., 1.6), .86)          # 밑에 깔린 묵은 잎
    for x, z in scatter(r, 120, 34):
        k = r.random() ** 1.1; a, b, q = 9 + 17 * k, 6 + 10 * k * (.6 + .6 * r.random()), r.random() * 3.14; tone = r.random(); pile(c, r, x, z, a, b, q, [0x8f7c4d, 0x9c8955, 0xaa965e, 0xb8a468, 0xc6b274] if tone < .7 else [0x857346, 0x928050, 0x9f8d59, 0xac9a62], (4., 7.2), (.85, 1.35), .8, .88)
    slips(c, r, 620, 13, [0xd9c98e, 0xe8dca8, 0xc5b274, 0x8f9a50, 0x7d8a46], (4.6, 7.8)); return c
def clay():
    """대숲마을의 길: 밟혀 다져진 옅은 흙에 회색 잔돌이 박히고, 가장자리로 댓잎이 쓸려 갔다"""
    r = np.random.default_rng(57); t = smooth(r, 14, 9) * .5 + smooth(r, 4, 2.4) * .55 + smooth(r, 1.) * .35; c = lay([0x8d7b61, 0x98866a, 0xa39174, 0xad9b7d, 0xb7a687, 0xc1b092], 2.9 + t * .95)
    for x, z in scatter(r, 120, 30):                                      # 박힌 돌
        R = 1.8 + r.random() ** 1.6 * 4.2; q = r.random() * 3.14; cq, sq = np.cos(q), np.sin(q); tone = r.random() * .9; n = int(R) + 3
        for a in range(-n, n + 1):
            for b in range(-n, n + 1):
                u, w = (a * cq + b * sq) / R, (-a * sq + b * cq) / R * 1.35; d = np.hypot(u, w); p = (int(x + a) % N, int(z + b) % N)
                if d < 1: c[p] = rgb([0x6d6c69, 0x7e7d79, 0x908f8a, 0xa3a29b, 0xb5b4ac][int(np.clip(1.5 + tone + (-(a + b) / R) * 1.1, 0, 4))])
                elif d < 1 + 1.3 / R and a + b > 0: c[p] = c[p] * .80
    slips(c, r, 120, 32, STRAW); return c
def moss():
    """이끼 마당: 도톰한 이끼가 얼룩얼룩 덮고, 사이로 젖은 흙과 댓잎이 보인다"""
    r = np.random.default_rng(59); t = smooth(r, 9, 7) * .55 + smooth(r, 3.0) * .52 + smooth(r, 1.) * .34; c = lay([0x33431f, 0x3d5026, 0x485e2d, 0x566e35, 0x66803f, 0x79954b, 0x8ea85a], 2.9 + t * 1.25); g = smooth(r, 17, 13) + smooth(r, 3.) * .35; m = g < -1.25; c[m] = lay([0x4a3f2d, 0x574a35, 0x64563e], 1.4 + smooth(r, 1.6) * .7)[m]
    strokes(c, r, 1500, [0x8aa656, 0x9cb866, 0x7b974a], (2, 4), 1.2); slips(c, r, 190, 25, STRAW); return c
def baksok():
    """무덤 앞의 길: 크고 작은 넓적돌을 이가 맞게 깔았다. 오래 묵어 돌은 잿빛으로 바래고, 틈마다 이끼와 젖은 흙이 찼다"""
    r = np.random.default_rng(67); P = []
    for i in range(40000):
        x, z = r.random(2) * N
        if all(min(abs(x - a), N - abs(x - a)) ** 2 + (1.35 * min(abs(z - b), N - abs(z - b))) ** 2 > 21 ** 2 for a, b in P): P.append((x, z))
    X, Z = np.meshgrid(np.arange(N) + .5, np.arange(N) + .5, indexing='ij'); X, Z = X + 1.6 * smooth(r, 5), Z + 1.6 * smooth(r, 5); d1, d2, who = np.full((N, N), 1e9), np.full((N, N), 1e9), np.zeros((N, N), int)
    for i, (x, z) in enumerate(P): dx, dz = np.abs(X - x) % N, np.abs(Z - z) % N; d = np.hypot(np.minimum(dx, N - dx), 1.35 * np.minimum(dz, N - dz)) * (1 + .10 * np.sin(i * 7.)); near = d < d1; d2 = np.where(near, d1, np.minimum(d2, d)); who = np.where(near, i, who); d1 = np.where(near, d, d1)
    gap = d2 - d1; tone = r.random(len(P))[who]; c = lay([0x59605c, 0x676d67, 0x757a72, 0x84877d, 0x949588, 0xa4a395], 1.2 + tone * 2.4 + .42 * smooth(r, 6) + .34 * smooth(r, 1.6)); lit = np.roll(gap, (1, 1), (0, 1)); edge = (gap >= 2.2) & (gap < 4.2); c[edge & (lit < gap)] *= 1.12; c[edge & (lit >= gap)] *= .84; crack = np.abs(smooth(r, 9)) < .035; c[crack & (gap > 4)] *= .74
    m = (gap < 2.2) | (smooth(r, 11) * .9 + .4 * smooth(r, 2.4) - .05 * gap > .92); c[m] = lay([0x2c3322, 0x39432a, 0x475331, 0x56643a, 0x677645], 1.6 + .9 * smooth(r, 2.) + .5 * smooth(r, .9))[m]; slips(c, r, 260, 22, STRAW); return c
def tiles(names=('dirt', 'litter', 'road')): r = np.random.default_rng(9); return np.stack([np.dstack([np.clip(globals()[n](), 0, 255), 255 * r.random((N, N))]).astype(np.uint8) for n in names])
def pictures(K, names=('dirt', 'litter', 'road')):
    """땅의 무늬와 바위 결"""
    import io; from PIL import Image; T = tiles(names); b = io.BytesIO(); Image.fromarray(np.concatenate(T[..., :3], 0).transpose(1, 0, 2)).quantize(128, dither=0).save(b, 'PNG', optimize=True); K.raw('ground.png', np.frombuffer(b.getvalue(), np.uint8), size=N, many=len(T)); b = io.BytesIO(); Image.fromarray(rock().transpose(1, 0, 2)).save(b, 'PNG', optimize=True); K.raw('rock.png', np.frombuffer(b.getvalue(), np.uint8), size=256)
if __name__ == '__main__':
    import sys; from PIL import Image
    T = tiles(sys.argv[2:] or ('dirt', 'litter', 'road')); o = np.concatenate([t[:330, :330, :3] for t in T], 0).transpose(1, 0, 2); Image.fromarray(o).resize((o.shape[1] * 2, o.shape[0] * 2), 0).save(sys.argv[1])
