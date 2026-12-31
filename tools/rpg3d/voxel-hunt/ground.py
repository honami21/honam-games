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
def dirt():
    r = np.random.default_rng(3); t = smooth(r, 9) * .55 + smooth(r, 3.4) * .60 + smooth(r, 1.2) * .28; c = lay([0x8d5d46, 0x96664d, 0xa06b4f, 0xaa7152, 0xb37754, 0xbb7d57], 2.8 + t * 1.25)
    for x, z in scatter(r, 92, 34): patch(c, r, x, z, 5 + r.random() * 8, [0xcf8d58, 0xd8965e, 0xe09b62, 0xe7a66c], 0x8f5d45)
    for x, z in scatter(r, 26, 56): patch(c, r, x, z, 3 + r.random() * 5, [0x9a4030, 0xb15239, 0xc05a3e], 0x74402f)
    for x, z in scatter(r, 70, 30): patch(c, r, x, z, 1.5, [0xb15239, 0xc9743f, 0x9a4030][int(r.random() * 3):][:1], 0x7c4a38, (2., 3.2))
    return c
def litter():
    r = np.random.default_rng(5); t = smooth(r, 7) * .6 + smooth(r, 2.2) * .5 + smooth(r, 1.) * .25; c = lay([0x4c3230, 0x553834, 0x5d3c37, 0x673f38, 0x724438], 2.2 + t * 1.1)
    for x, z in scatter(r, 330, 17):
        if r.random() < .64: patch(c, r, x, z, 5 + r.random() * 8, [0x92402f, 0xa84a35, 0xb8553b, 0xc96243], 0x5c2c29, (4., 7.))
        else: patch(c, r, x, z, 4 + r.random() * 6, [0xa3592f, 0xb8683a, 0xc77642, 0xd88a50], 0x6b3a2e, (4., 6.6))
    for x, z in scatter(r, 260, 12): patch(c, r, x, z, 1.4, [0xb8553b, 0xd88a50, 0xc96243][int(r.random() * 3):][:1], 0x5c2c29, (2.4, 3.8))
    return c
def road():
    r = np.random.default_rng(7); t = smooth(r, 14, 9) * .5 + smooth(r, 4, 2.2) * .55 + smooth(r, 1.) * .35; c = lay([0xc88a60, 0xd19468, 0xd99a6c, 0xdf9f70, 0xe2a473, 0xe8ae7d], 3.0 + t * .85)
    for x, z in scatter(r, 26, 60):                                       # 잔돌
        R = 1.6 + r.random() * 1.8
        for a in range(-4, 5):
            for b in range(-4, 5):
                d = np.hypot(a / R, b / R * 1.2); p = (int(x + a) % N, int(z + b) % N)
                if d < 1: c[p] = rgb([0x8a7f8c, 0xa3959c, 0xb9a9a8][min(2, int((1 - (a + b) / R / 2) * 1.4))])
                elif d < 1.5 and a + b > 0: c[p] = c[p] * .82
    for x, z in scatter(r, 60, 36):                                       # 마른 흙이 갈라진 짧은 줄
        a = (r.random() - .5) * 1.; L = 4 + r.random() * 10
        for k in range(int(L)): c[int(x + k * np.cos(a)) % N, int(z + k * np.sin(a) + np.sin(k * .5)) % N] = rgb(0xc18259)
    return c
def rock(M=256):
    """벼랑에 입히는 바위 결(도트 하나 2.5cm). 빨강: 옆면의 밝기(모난 면과 비스듬한 붓 자국, 금), 초록: 윗면의 밝기, 파랑: 윗면에 앉은 낙엽"""
    global N; keep, N = N, M; r = np.random.default_rng(12); X, Y = np.meshgrid(np.arange(M), np.arange(M), indexing='ij'); near = np.full((M, M), 1e9); second = near.copy(); tone = np.zeros((M, M)); dx = np.zeros((M, M)); warp = smooth(r, 5) * 2.4
    for i in range(46):
        x, y, t = r.random() * M, r.random() * M, r.random(); a = (X - x + M / 2) % M - M / 2; b = (Y - y + M / 2) % M - M / 2; d = np.hypot((a - b * .28) * 1.55 + warp, b * .62 + warp * .4); m = d < near; second = np.where(m, near, np.minimum(second, d)); near = np.where(m, d, near); tone = np.where(m, t, tone); dx = np.where(m, a, dx)
    n = r.random((M, M)); lean = np.stack([np.roll(n[:, j], int(j * .5)) for j in range(M)], 1); lean = nd.gaussian_filter(lean, (.9, 5.), mode='wrap'); lean = np.stack([np.roll(lean[:, j], -int(j * .5)) for j in range(M)], 1); lean = (lean - lean.mean()) / lean.std(); gap = second - near
    v = (np.floor(tone * 4) / 3 - .5) * .26 + np.clip(np.round(lean * .8), -1, 1) * .055 - .22 * (gap < 1.5) + .12 * ((gap >= 1.5) & (gap < 3.6) & (dx < 0)); t = smooth(r, 4) * .6 + smooth(r, 1.4) * .5; u = np.clip(np.round(t), -1.5, 1.5) * .06; leaf = np.zeros((M, M, 3))
    for x, z in scatter(r, 15, 44): patch(leaf, r, x, z, 5 + r.random() * 9, [0x000050, 0x000082, 0x0000b4, 0x0000e6], 0x000000, (3.4, 6.2))
    N = keep; return np.dstack([128 * (1 + v), 128 * (1 + u), np.sqrt(leaf[..., 2] / 255) * 255 if leaf.max() <= 1.5 else leaf[..., 2]]).clip(0, 255).astype(np.uint8)
def tiles(): r = np.random.default_rng(9); return np.stack([np.dstack([np.clip(c, 0, 255), 255 * r.random((N, N))]).astype(np.uint8) for c in (dirt(), litter(), road())])
if __name__ == '__main__':
    import sys; from PIL import Image
    T = tiles(); o = np.concatenate([t[:330, :330, :3] for t in T], 0).transpose(1, 0, 2); Image.fromarray(o).resize((o.shape[1] * 2, o.shape[0] * 2), 0).save(sys.argv[1])
