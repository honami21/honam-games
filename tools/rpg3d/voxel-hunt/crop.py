"""허수아비 논밭의 물건: 익은 벼, 메밀꽃, 코스모스, 수수, 호박, 참나무와 늙은 참나무(불이 스민 고목), 대나무, 버섯, 도토리 더미, 그루터기,
용두레, 물꼬, 지게, 북, 농기, 새 쫓는 줄, 서 있는 허수아비, 짚더미, 타작마당 어귀, 섶다리, 축대 돌, 멍석의 나락, 홀태.
빚는 손은 마을, 들판과 같다(craft.py, things.py). 주인공 키가 72칸(1.8m)이다."""
import numpy as np
from vox import Vox, hsh, nd, rgb
from craft import shade, wood, planks, pal, even, crag, beam, pillar, rockfoot, TIMBER, BOARD, STONE, OAK, MUD
from things import Sprig, both_sizes, leaves
from town import thatch, THATCH
from wild import noise, bundle, BUTT
from beasts import GILT, RUBY, spike
import straw as M
EAR = [0x8a6424, 0xb5872e, 0xd9a93a, 0xf2c750, 0xffe07c]; HUSKY = [0x604a20, 0x7f6628, 0xa08332, 0xc09e3c, 0xdab94a]; BLADE = [0x67702a, 0x868e35, 0xa8a840, 0xc9c052, 0xe6d468]
ROPE = [0x7a4a20, 0xa46c2c, 0xcc9540, 0xe8b85e]; RED = [0x7c1d1c, 0xa62c27, 0xcb4234, 0xe5654a]; INDIGO = [0x243a66, 0x34548e, 0x4b74b8, 0x74a0dc]; WHITE = [0xbfae98, 0xdccfb8, 0xf1e8d6, 0xfffaf0]; AMBER = [0xa86e18, 0xd2962a, 0xf0ba44, 0xffdc78]; JADE = [0x1f5a48, 0x2f8264, 0x4fa67e, 0x84cda2]

def curve(g, p, a, reach, high, cols, bend=1.7, droop=0., fat=0, n=None):
    """p 에서 a 쪽으로 뻗는 잎이나 줄기 하나. 지나간 자리를 돌려준다"""
    c, s = np.cos(a), np.sin(a); at = lambda t: np.array([p[0] + c * reach * t ** bend, p[1] + high * (t * (1 + droop) - droop * t ** 3), p[2] + s * reach * t ** bend])
    for t in np.linspace(0, 1, n or int(max(abs(high), reach) * 2.4 / g.k) + 2):
        g.cell(at(t), cols[min(len(cols) - 1, int(t * len(cols)))])
        if fat and t < .8: g.cell(at(t) + [-s * g.k, 0, c * g.k], cols[min(len(cols) - 1, int(t * len(cols)))])
    return at
def mark(v, m, cols, t):
    C = pal(cols); v.on |= m; v.c[m] = C[np.clip(np.floor(t[m] * len(C)), 0, len(C) - 1).astype(int)]; v.kind[m] = 0; v.g[m] = 0; v.s[m] = 0

# ---- 논과 밭에 심은 것. 한 장이 60cm 네모이고, 나란히 놓으면 이랑이 이어진다
def brick(g, x0, x1, y0, y1, z0, z1, cols, lo=.2, hi=.95, up=.3):
    """네모난 덩이(칸이 아니라 2.5cm 단위). 면을 적게 내려고 이삭과 잎을 곧은 덩이로 쌓고, 낟알의 결은 칸마다의 빛깔로만 낸다"""
    k, v = g.k, g.v; i = [int(np.floor(q / k + .5)) for q in (x0, x1, y0, y1, z0, z1)]
    for j in (0, 2, 4): i[j + 1] = max(i[j + 1], i[j] + 1)
    o = [int(t) for t in v.lo]; q = tuple(slice(max(0, i[2 * j] - o[j]), max(0, i[2 * j + 1] - o[j])) for j in range(3)); X, Y, Z = v.X[q], v.Y[q], v.Z[q]
    if not X.size: return
    t = lo + (hi - lo) * ((1 - up) * hsh(np.floor(X), np.floor(Y), np.floor(Z)) + up * np.clip((Y * k - y0) / max(1e-3, y1 - y0), 0, 1)); C = pal(cols); new = ~v.on[q]; v.on[q] = True; v.c[q] = np.where(new[..., None], C[np.clip(np.floor(t * len(C)), 0, len(C) - 1).astype(int)], v.c[q])
DIRS = [(1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1), (0, -1), (1, -1)]
def rice(seed):
    """익은 벼 네 포기(키 34칸). 밑동은 모이고 위로 갈수록 벌어지며, 고개 숙인 이삭이 서로 닿아 논바닥을 가린다"""
    def make(k):
        g = Sprig(18, 40, k, seed); v, r = g.v, np.random.default_rng(seed); near = k == 1
        for j, (cx, cz) in enumerate(((-6, -6), (6, -6), (-6, 6), (6, 6))):
            cx, cz = cx + int(r.integers(-1, 2)), cz + int(r.integers(-1, 2)); tall = 30 + int(r.integers(0, 5)); turn = int(r.integers(0, 8)); rr = r.random(40)
            for (R, y0, y1) in (((2, 0, 11), (3, 9, 20), (4, 18, tall - 9)) if near else ((3, 0, 14), (4, 12, tall - 8))):          # 밑동과 줄기: 세 단으로 벌어진다. 줄기 한 올은 빛깔로 가른다
                x, z, y = v.X * k - cx, v.Z * k - cz, v.Y * k; m = (np.abs(x) < R) & (np.abs(z) < R) & (np.abs(x) + np.abs(z) < R * 1.5 + .6) & (y > y0) & (y < y1) & ~v.on; col = hsh(np.floor(x + z * 3.1), seed + j, 3.); mark(v, m, HUSKY + EAR[1:2], np.clip(.02 + y / 25 + .34 * (col - .5), 0, .98))
            for i in range(3 if near else 1):          # 잎: 비스듬히 선 긴 잎
                dx, dz = DIRS[(turn + i * 3) % 8]; x, z = cx + dx * 2, cz + dz * 2; y = 15
                for n, h in ((0, 6), (1, 5), (2, 4), (3, 3 + int(rr[i] * 3))): brick(g, x + dx * n, x + dx * n + 1, y, y + h, z + dz * n, z + dz * n + 1, BLADE[1:], .15 + .2 * n, .55 + .15 * n, .6); y += h - 1
            for i in range(6 if near else 4):          # 이삭: 솟았다가 바깥으로 휘어 내린다
                dx, dz = DIRS[(turn + int(i * (1.34 if near else 2))) % 8]; H = tall - 8 + int(rr[8 + i] * 4); f = 1 if dx and dz else 1.45; at = lambda d: (cx + int(round(dx * d * f)), cz + int(round(dz * d * f))); hue = EAR if rr[16 + i] < .6 else EAR[1:]; wx, wz = (2, 2) if dx and dz else (2, 2)
                x, z = at(2); near and brick(g, x, x + 1, H - 6, H + 2, z, z + 1, BLADE[2:], .3, .9)
                x, z = at(3); brick(g, x, x + wx, H + 1, H + 4, z, z + wz, hue, .30, 1.); x, z = at(4.6); brick(g, x, x + wx, H - 1, H + 3, z, z + wz, hue, .22, .95); x, z = at(6); brick(g, x, x + (1 if near else 2), H - 5 - int(rr[24 + i] * 3), H + 1, z, z + (2 if near else 2), hue, .10, .85, .5)
        return v
    return both_sizes(make)
def cut(seed):
    """베어 낸 자리(벼 한 네모와 같은 60cm): 짧은 그루터기 네 포기와 흘린 짚 몇 올"""
    def make(k):
        g = Sprig(14, 12, k, seed); v, r = g.v, np.random.default_rng(seed + 40)
        for j, (cx, cz) in enumerate(((-6, -6), (6, -6), (-6, 6), (6, 6))):
            cx, cz = cx + int(r.integers(-1, 2)), cz + int(r.integers(-1, 2))
            for dx, dz in ((-2, -1), (0, -2), (1, 0), (-1, 1), (2, 1), (0, 2)) if k == 1 else ((-1, -1), (1, 1)): h = 5 + int(r.integers(0, 4)); brick(g, cx + dx, cx + dx + k, 0, h, cz + dz, cz + dz + k, [0x7c5a22, 0xa8802f, 0xcfa748, 0xecd07c, 0xf8e7a8], .12 + .1 * r.random(), .98, .8)
        for i in range(3 if k == 1 else 1): x, z = r.integers(-10, 8, 2); n = int(r.integers(5, 9)); brick(g, x, x + (n if i % 2 else 1), 0, 1, z, z + (1 if i % 2 else n), [0xb08a3a, 0xd9b558, 0xf0d888], .2, .9)
        return v
    return both_sizes(make)
def memil(seed):
    """메밀(키 20칸): 붉은 줄기, 작은 잎, 소금을 뿌린 듯 하얀 꽃"""
    STALK = [0x7a2f2a, 0x9c4234, 0xb85a44]; LEAF = [0x3f5a26, 0x557a30, 0x6f973c, 0x93b552]; BLOOM = [0xe3d4d0, 0xf4eae4, 0xfffaf4, 0xfffdf8]
    def make(k):
        g = Sprig(15, 26, k, seed); r = np.random.default_rng(seed); near = k == 1
        for i in range(9):
            x, z = (i % 3 - 1) * 8 + int(r.integers(-2, 3)), (i // 3 - 1) * 8 + int(r.integers(-2, 3)); h = 12 + int(r.integers(0, 7)); brick(g, x, x + 1, 0, h, z, z + 1, STALK, .1, .9)
            for j in range(2): dx, dz = DIRS[(i * 3 + j * 4 + int(r.integers(0, 2))) % 8]; y = int(h * (.42 + .28 * j)); near and brick(g, x + min(0, dx * 3), x + max(1, dx * 3 + 1), y, y + 1, z + min(0, dz * 3), z + max(1, dz * 3 + 1), LEAF, .2 + .2 * j, .7 + .2 * j)
            near or brick(g, x - 2, x + 3, h * .5, h * .5 + 2, z - 2, z + 3, LEAF, .2, .9)
            for j, (dx, dz) in enumerate(((0, 0), (3, 1), (-2, 3), (-1, -3)) if near else ((0, 0), (-3, 2))): u, w, y = x + dx, z + dz, h - int(r.integers(0, 3)) * (j > 0); brick(g, u - 1, u + 2, y - 1, y + 1, w - 1, w + 2, BLOOM, .12, .98, .6)
        return g.v
    return both_sizes(make)
def cosmos(seed, n=6):
    """코스모스(키 36칸): 실같이 가는 잎 위로 분홍, 자주, 흰 꽃"""
    STALK = [0x46602c, 0x5d7c36, 0x7a9a44]; HUES = [(0xd85a8a, 0xf28db0, 0xffc2d4), (0xa82a5c, 0xcf4378, 0xee78a0), (0xe6c6cf, 0xfbe9ea, 0xfffaf6), (0xe3719c, 0xf7a6c0, 0xffd3de)]
    def make(k):
        g = Sprig(18, 42, k, seed); r = g.r; turn = r.random() * 6.283
        for i in range(n if k == 1 else n - 1):
            a = turn + i * 2.39996; far = 2 + 9 * ((i + .4) / n) ** .8; h = 34 - 13 * (i / n) + 4 * r.random(); at = curve(g, (0, 0, 0), a, far, h, STALK, bend=1.2, droop=.1); p = at(1.)
            for j in range(3 if k == 1 else 1): q = at(.24 + .2 * j); b = a + j * 2.4; curve(g, q, b, 4., 3.6, STALK[1 + j % 2:2 + j % 2], bend=1.)
            C = HUES[(i + seed) % 4]; lean = .55 + .5 * r.random(); c, s = np.cos(a), np.sin(a); e1 = np.array([-s, 0, c]); e2 = np.array([-c * np.cos(lean), np.sin(lean), -s * np.cos(lean)]); up = np.array([c * np.sin(lean), np.cos(lean), s * np.sin(lean)]); R = 3.9 if i < 4 else 3.1
            for u in np.arange(-4, 5, k):
                for w in np.arange(-4, 5, k):
                    d = np.hypot(u, w); t = np.arctan2(w, u); lim = R * (.80 + .20 * np.cos(4 * t))
                    if d <= lim + .2: g.cell(p + e1 * u + e2 * w + up * (1 + .16 * d), 0xffc93a if d < 1.2 else C[2 if d > lim - 1.3 else 1])
        return g.v
    return both_sizes(make)
def susu(seed):
    """수수(키 2.1m): 마디진 줄기에 길게 휜 잎, 끝에는 검붉은 이삭"""
    STALK = [0x6f7a34, 0x8f9440, 0xb0ab4c]; LEAF = [0x6a7a30, 0x8c983c, 0xb3b04a, 0xd8c65c]; HEAD = [0x4e1a16, 0x74291c, 0x983f26, 0xbd5c34, 0xd97f48]
    def make(k):
        g = Sprig(26, 92, k, seed); v, r = g.v, g.r
        for i in range(3):
            a = i * 2.1 + r.random() * .6; x, z = np.cos(a) * 5, np.sin(a) * 5; h = 70 + 9 * r.random() - 5 * i; lean = 4 + 4 * r.random(); at = curve(g, (x, 0, z), a, lean, h, STALK, bend=1.4, fat=1)
            for j in range(5 if k == 1 else 3):
                p = at(.20 + (.14 if k == 1 else .24) * j); b = a + j * 2.5 + r.random() * .5; curve(g, p, b, 15 + 4 * r.random(), 7 - 1.5 * j, LEAF, bend=.9, droop=2.1, fat=1)
            p = at(1.); tip = p + [np.cos(a) * 4, 9, np.sin(a) * 4]; q = np.array([v.X * k, v.Y * k, v.Z * k]); d = tip - p; t = np.clip(sum((q[c] - p[c]) * d[c] for c in range(3)) / (d @ d), 0, 1); w = 3.7 * np.sin(np.pi * np.clip(t * .82 + .14, 0, 1)) ** .6; e = np.sqrt(sum((q[c] - p[c] - t * d[c]) ** 2 for c in range(3))); m = e < w; mark(v, m, HEAD, np.clip(.16 + .62 * hsh(np.floor(v.X * k / 2), np.floor(v.Y * k / 2), np.floor(v.Z * k / 2)) + .02 * (v.Y * k - p[1]), 0, .98))
        return v
    return both_sizes(make)
def pumpkin(seed, sizes=((0, 0, 11.), (19, 9, 7.))):
    """늙은 호박과 덩굴. sizes: [x, z, 반지름]"""
    v = Vox((-32, 0, -26), (34, 24, 28), seed); r = np.random.default_rng(seed); O = [0x8a3a10, 0xb85316, 0xdd7420, 0xf2943a, 0xffb868]; LEAF = [0x3c5a24, 0x52782e, 0x6f9a3c, 0x97b954]
    for i, (x, z, R) in enumerate(sizes): a = np.arctan2(v.X - x, v.Z - z); rib = np.abs(np.cos(a * 4.5 + i)); d = np.hypot(v.X - x, v.Z - z) / (R * (.90 + .12 * rib)); m = (np.abs(d) ** 2.3 + np.abs((v.Y - R * .66) / (R * .70)) ** 2.3 < 1) & ~((d < .30) & (v.Y > R * 1.24)); v.clay(m, O, bias=.06 if i % 2 else 0, blot=.08, gloss=.15); v.nudge(m & (rib < .16), -1); v.clay(v.line([(x, R * 1.18, z), (x + 1, R * 1.18 + 4, z), (x + 4, R * 1.18 + 5, z + 1)], 1.7, 1.2), [0x5a6a30, 0x7d8a40, 0xa3a856], bias=.1)
    for i in range(7):
        t = i * .9 + r.random() * .6; far = 15 + 9 * r.random(); x, z = np.sin(t) * far + 5, np.cos(t) * far * .8 + 3; h = 5 + 5 * r.random(); R = 5.4 + 1.6 * r.random(); a = np.arctan2(v.X - x, v.Z - z); d = np.hypot(v.X - x, v.Z - z); y = h + .10 * d * d * .5 - .0; m = (d < R * (.82 + .18 * np.cos(a * 5 + i))) & (np.abs(v.Y - y) < .9); v.clay(m, LEAF, bias=.08 * (i % 3) - .05, blot=.2); v.nudge(m & (np.abs(np.sin(a * 2.5 + i)) < .16), 1); v.put(v.cap((x, 0, z), (x, h, z), .8), [0x52702e, 0x6f8f3c])
    return v

# ---- 나무
BARKY = [0x2e2224, 0x40302e, 0x55403a, 0x6b5347, 0x846a58, 0x9d836c, 0xb69c80]
def rind(v, m, seed, k=1., wide=4.2, cols=BARKY):
    """참나무 껍질: 세로로 깊게 갈라진 골"""
    a = np.arctan2(v.X, v.Z); n, n2 = noise(v, 8 * k, seed), noise(v, 2.2 * k, seed + 1); w = a * wide + n * .5 + v.Y / k * .012 + .3 * np.sin(v.Y / k * .05 + a * 2); g = np.abs(w % 1 - .5) * 2; id = np.floor(w + .5); y = v.Y / k + 40 * hsh(id, 3.) + n * 3; long = 13 + 12 * hsh(id, 5.); e = (y % long) / long; gap = np.minimum(e, 1 - e) * long; g = np.where(gap < .9, np.minimum(g, .14), g); tone = hsh(id, np.floor(y / long)) - .5
    f = nd.gaussian_filter(np.pad(v.on | m, 6).astype(np.float32), 2.6 * k); G = -np.stack(np.gradient(f), -1)[6:-6, 6:-6, 6:-6]; G /= np.linalg.norm(G, axis=-1, keepdims=True) + 1e-6; key = G @ (np.array([-.42, .60, .68]) / np.linalg.norm([-.42, .60, .68])); shade(v, m, cols, .18 + .44 * np.clip(g * 1.9, 0, 1) + .24 * key + .16 * tone + .05 * n2, grain=.05); return g, G
ACORNY = [0x5a3a18, 0x74491c, 0x915c22, 0xad7429, 0xc78f34, 0xdcab46, 0xedc763]; RUST = [0x5c2a18, 0x78371c, 0x974a22, 0xb5612a, 0xcd7c35, 0xe09a48, 0xf0b765]
OK = [(-3, 210, 0, 29, 15, .07), (-31, 188, 8, 26, 13, .03), (30, 190, -7, 26, 13, .02), (2, 184, -30, 24, 12, 0), (6, 180, 29, 24, 12, 0), (-44, 160, -10, 19, 10, -.02), (44, 161, 12, 19, 10, -.02)]
LIMB = [(92, -42, 156, -9, 5.4), (100, 42, 157, 11, 5.2), (112, -27, 182, 8, 4.4), (118, 26, 184, -6, 4.4), (108, 2, 176, -27, 4.2), (116, 5, 172, 26, 4.0)]
def puffs(P, seed, n=5, sq=.86):
    """잎 뭉치 하나마다 납작한 공 여럿을 겹쳐 둥글둥글하게"""
    r = np.random.default_rng(seed); L = []
    for x, y, z, R, h, up in P:
        L.append((x, y, z, R, sq, r.random() * 3, h, h * .62, up - .05)); t0 = r.random() * 6.283
        for i in range(n): t = t0 + i * 6.283 / n + r.uniform(-.4, .4); d = R * r.uniform(.56, .74); L.append((x + np.sin(t) * d, y + h * r.uniform(-.35, .30), z + np.cos(t) * d, R * r.uniform(.44, .60), sq, r.random() * 3, h * r.uniform(.60, .80), h * .44, up + r.uniform(-.03, .06)))
        for i in range(3): L.append((x + r.uniform(-.4, .4) * R, y + h * r.uniform(.50, .80), z + r.uniform(-.4, .4) * R, R * r.uniform(.36, .50), sq, r.random() * 3, h * .60, h * .40, up + .05))
    return L
def oak():
    """참나무(키 6m): 밑동이 벌어진 굵은 줄기와 사방으로 뻗은 가지"""
    v = Vox((-62, 0, -56), (62, 204, 56), 5); m = v.line([(0, -2, 0), (1, 20, 1), (-2, 60, 2), (1, 100, 0), (0, 140, -1), (-3, 196, 0)], 12.5, 4.4)
    for i in range(6): t = i * 1.047 + .35; m |= v.cap((np.sin(t) * 24, -2, np.cos(t) * 24), (np.sin(t + .1) * 8, 17, np.cos(t + .1) * 8), 2.6, 6.2)
    for y0, x1, y1, z1, k in LIMB: m |= v.line([(0, y0 - 6, 0), (x1 * .42, y0 + (y1 - y0) * .42, z1 * .42), (x1, y1, z1)], k, k * .42)
    g, _ = rind(v, m, 5); edge = nd.binary_dilation(~v.on, iterations=1) & v.on; v.cut(edge & (g < .18) & (v.Y < 76)); moss = v.on & (v.Y < 40) & (noise(v, 4, 8) - v.Y / 26 > .1) & (v.Z < 3); shade(v, moss, [0x46521f, 0x5f6c2c, 0x7d883a], .5 + .2 * noise(v, 2, 9), grain=.2)
    x, y, z = 11, 66, 4; d = np.hypot((v.Y - y) * .8, v.Z - z); v.cut((d < 4.2) & (v.X > 6) & (v.X < 22)); return v          # 옹이구멍
def oak_leaf(cols=ACORNY, seed=3): return leaves(Vox((-76, 128, -72), (76, 244, 72), seed), puffs(OK, seed, 4), cols, seed, leaf=(4.8, 2.4), edge=.22, wob=.15, side=.12, base=.02, rise=.90, bend=1.45, mess=.09, tip=.30)
DEEP = [0x0c0705, 0x1b100a, 0x2e1c11, 0x46301f]; SPLIT = [0x3e2818, 0x5e4026, 0x845f3a, 0xa98354, 0xc9a673]; BALE = [0x0e3314, 0x1f7a2a, 0x46bd3c, 0x9cf06a, 0xeaffc8]; CONK = [0x2c1b12, 0x4a2f1e, 0x6d4a2e, 0x94704a, 0xbd9c70]
STUB = ((1.18, 92, 36, 20), (-1.02, 116, 32, 15), (2.5, 84, 36, 24), (-2.3, 104, 28, 18))          # 부러진 가지: 방향, 높이, 길이, 들린 만큼
def oldoak():
    """나무의 불이 스민 늙은 참나무: 줄기 둘레가 어른 다섯이 안을 만하다. 밑동이 입처럼 찢어져 속에서 초록불이 타고, 옹이 둘이 눈처럼 파였다.
    마을 사람들이 금줄을 둘렀지만 한쪽이 끊겼고, 부러진 가지에는 누가 매단 짚 인형이 걸려 있다"""
    v = Vox((-112, 0, -104), (112, 236, 112), 23); X, Y, Z = v.X, v.Y, v.Z; a = np.arctan2(X, Z); q = np.hypot(X, Z); base = np.interp(Y, [0, 10, 28, 70, 120, 160, 200], [68, 54, 45, 39, 36, 38, 24]); lobe = 1 + (.08 + .10 * np.exp(-Y / 24)) * np.sin(a * 5 + Y * .010 + 2.) + .04 * np.sin(a * 9 - Y * .02); m = (q < base * lobe) & (Y < 184)
    for i in range(8): t = i * .785 + .39; m |= v.cap((np.sin(t) * 88, -3, np.cos(t) * 84), (np.sin(t + .14) * 40, 24, np.cos(t + .14) * 40), 5., 13.)
    for t, up, out, r0 in ELBOW: P = [np.array([np.sin(t + .15 * j) * (8 + (out - 8) * (j / 5) ** 1.3), 140 + (up - 140) * (j / 5) ** .8, np.cos(t + .15 * j) * (8 + (out - 8) * (j / 5) ** 1.3)]) for j in range(6)]; m |= np.any([v.cap(P[j], P[j + 1], r0 * (1 - .14 * j), r0 * (1 - .14 * (j + 1))) for j in range(5)], 0)
    for t, y, L, up in STUB: c, d = np.sin(t), np.cos(t); m |= v.line([(c * 30, y, d * 30), (c * (34 + L * .5), y + up * .3, d * (34 + L * .5)), (c * (34 + L), y + up, d * (34 + L))], 6.4, 2.2)
    for x0, y0, x1, y1, k in ((-27, 118, -4, 106, 5.2), (25, 117, 3, 107, 5.2)): z0 = [np.sqrt(max(0, 39. ** 2 - x ** 2)) for x in (x0, x1)]; m |= v.cap((x0, y0, z0[0]), (x1, y1, z0[1] + 1), k, k * .8)          # 눈두덩
    g, G = rind(v, m, 5, wide=5.4); skin = nd.binary_dilation(~v.on, iterations=1) & v.on; v.cut(skin & (g < .18)); moss = v.on & (Y < 60) & (noise(v, 5, 8) + (G[..., 1] > .35) * .9 - Y / 40 > .5); shade(v, moss, [0x2c3616, 0x414f1f, 0x5b6a2c, 0x7a8740], .42 + .2 * noise(v, 2, 9) + .15 * G[..., 1], grain=.2)
    rs = base * lobe; n = q - rs; top = lambda x, y: float(Z[0, 0, np.flatnonzero(v.on[int(round(x - v.lo[0])), int(y - v.lo[1]), :])[-1]]) if v.on[int(round(x - v.lo[0])), int(y - v.lo[1]), :].any() else 36.
    # 찢어진 밑동: 속이 깊게 비고 안쪽 벽에서 불이 탄다
    mid = lambda y: 4.5 * np.sin(y * .06) - 1.; half = lambda y: np.interp(y, [2, 9, 22, 36, 50, 62, 74], [9, 14, 18, 15, 10, 6, 0]); w = half(Y) + 4.4 * (hsh(np.floor(Y / 4.6), (X > mid(Y)) * 1., 3.) - .5) * (Y < 70); u = X - mid(Y); hole = (np.abs(u) < w) & (Y > 2) & (Y < 74) & (Z > 8); v.cut(hole)
    wall = nd.binary_dilation(hole, iterations=3) & v.on; lip = wall & (n > -5.5); shade(v, wall & ~lip, DEEP, .25 + .4 * noise(v, 3, 11) + .2 * hsh(np.floor(X / 2.2), np.floor(Y / 7), 4.), grain=.08); shade(v, lip, SPLIT, .42 + .36 * noise(v, 2, 12) + .25 * (hsh(np.floor(Y / 2.), 7.) - .5), grain=.08)
    heat = np.clip(1.16 - np.hypot(u / (w + 1.5), (Y - 24) / 34.), 0, 1) * (.72 + .5 * noise(v, 4, 13)) * np.clip((26 - Z) / 15., 0, 1); back = wall & ~lip
    for lo, k, e in ((.10, 0, .3), (.24, 1, .5), (.44, 2, .7), (.62, 3, .9), (.80, 4, 1.)): v.put(back & (heat > lo), BALE[k:k + 2], glow=e)
    for x, h, z in ((-7, 24, 18), (-1, 36, 15), (5, 27, 19), (10, 17, 22), (-12, 15, 22)):          # 속에서 타는 불
        b = mid(8) + x; s = v.part(b - 9, b + 9, 0, h + 8, z - 7, z + 7)
        for k, r, e in ((1, 1., .6), (2, .78, .8), (4, .46, 1.)): s.put(s.line([(b, 3, z), (b + 2.2, 3 + h * .4 * r, z + .6), (b - 1., 3 + h * .75 * r, z), (b + .8, 3 + h * r, z)], 4.6 * r, .7), BALE[k:k + 1] if k == 4 else BALE[k:k + 2], glow=e)
    for y, k, L, dy in ((65, -1, 8, -13), (60, 1, 9, -14), (54, -1, 11, -12), (47, 1, 12, -12), (41, -1, 12, -8), (34, 1, 13, -6), (28, -1, 11, 1), (21, 1, 12, 5), (15, -1, 13, 10), (10, 1, 12, 12), (7, -1, 8, 13)):          # 안으로 뻗은 부러진 나무 이빨
        c = mid(y); x0 = c + k * (half(y) + 2.5); z0 = top(x0 + k * 1.5, y) - 2.5; spike(v.part(x0 - 20, x0 + 20, y - 20, y + 20, z0 - 8, z0 + 11), (x0, y, z0), (x0 - k * L, y + dy, z0 + 3.5), 3.3, SPLIT, bias=.06 + .12 * hsh(y, 1.), blot=.16)
    # 옹이 눈: 바깥이 들리고 안쪽이 처진다
    for t, y, A, B, tilt in ((-.46, 104, 12., 5.6, -.44), (.44, 102, 10., 4.8, .52)):
        c, d = np.cos(tilt), np.sin(tilt); e = (a - t) * rs; h = Y - y; p = e * c + h * d; r = h * c - e * d; f = np.hypot(p / A, r / B) + .10 * (hsh(np.floor(e / 2.5), np.floor(h / 2.5), 5.) - .5); near = (Z > 0) & (f < 2.)
        shade(v, near & v.on & (f > 1) & (f < 1.5) & (n > -4), SPLIT, .30 + .3 * noise(v, 2, 14) - .2 * (f - 1)); v.cut(near & (f < 1) & (n > -14)); pit = near & v.on & (f < 1.3) & (n > -18) & (n < -3); shade(v, pit, DEEP, .3 + .3 * noise(v, 2, 15)); fire = near & v.on & (n <= -12) & (n > -19); k = 1 - f + .22 * np.sign(.5 - (t > 0)) * p / A + .25 * noise(v, 2, 16)
        for lo, i, g0 in ((.12, 1, .5), (.34, 2, .8), (.62, 3, 1.)): v.put(fire & (k > lo), BALE[i:i + 2], glow=g0)
    for off, ph, y0, y1 in ((-15, .4, 62, 132), (4, 1.7, 72, 98), (19, 2.9, 54, 138)):          # 불이 새는 금
        c = off + 5.5 * np.sin(Y * .085 + ph) + 2.2 * np.sin(Y * .31 + ph * 3); k = (Y - y0) / (y1 - y0); v.put(v.on & (Z > 0) & (k > 0) & (k < 1) & (np.abs(a * rs - c) < 1.5 * (1 - k) + .35) & (n > -5) & nd.binary_dilation(~v.on, iterations=1), BALE[1:3], glow=.6)
    # 끊긴 금줄
    hang = lambda t: 84 + 3.4 * np.sin(t * 1.5 + .9) + 1.6 * np.sin(t * 4); gap = (a > .92) & (a < 1.52); M.twine(v, (np.hypot(n - 2.8, Y - hang(a)) < 3.5) & ~gap & (Y > 60), 1.)
    for t, k in ((.92, 1), (1.52, -1)): c, d = np.sin(t), np.cos(t); r = float(np.interp(84, [70, 120], [39, 36])) * (1 + .04 * np.sin(t * 9 - 1.7) + .11 * np.sin(t * 5 + 2.84)); s = v.part(c * (r + 3) - 14, c * (r + 3) + 14, hang(t) - 36, hang(t) + 6, d * (r + 3) - 14, d * (r + 3) + 14); M.twine(s, s.line([(c * (r + 3), hang(t), d * (r + 3)), (np.sin(t + k * .07) * (r + 7), hang(t) - 7, np.cos(t + k * .07) * (r + 7)), (np.sin(t + k * .09) * (r + 8), hang(t) - (30 if k > 0 else 18), np.cos(t + k * .09) * (r + 8))], 3.3, 2.4))
    for i, t in enumerate((-2.7, -2.2, -1.62, -1.2, -.78, -.36, .06, .5, 1.9, 2.45, 2.95)): r = float(np.interp(84, [70, 120], [39, 36])) * (1 + .11 * np.sin(t * 5 + 2.84) + .04 * np.sin(t * 9 - 1.7)) + 6.6; x, y, z = np.sin(t) * r, hang(t) - 1, np.cos(t) * r; M.charm(v.part(x - 9, x + 9, y - 28, y + 2, z - 9, z + 9), x, y, z, 2.7, 15 + 5 * (i % 3), t, seed=i)
    for j, (t, y, L, up) in enumerate(STUB[:3]):          # 부러진 가지에 매단 짚 인형
        c, d = np.sin(t) * (31 + L), np.cos(t) * (31 + L); y1 = y + up * .9; long = (20, 27, 22)[j]; s = v.part(c - 13, c + 13, y1 - long - 24, y1 + 2, d - 13, d + 13); s.put(s.cap((c, y1, d), (c, y1 - long, d), .75), [0x5a3a20, 0x8a6236]); M.doll(s, (c, y1 - long - 9, d), t * .7, (.16, -.12, .1)[j], .95, (0x8cf05a, 1.))
    for t, y, R in ((1.9, 16, 12), (2.12, 27, 9.5), (1.78, 38, 8), (-1.5, 20, 11), (-1.72, 33, 9), (-1.42, 44, 7), (-2.6, 24, 11), (-2.84, 37, 8)):          # 죽은 쪽에 붙은 말굽버섯
        r = float(np.interp(y, [0, 10, 28, 70, 120], [68, 54, 45, 39, 36]) * (1 + (.08 + .10 * np.exp(-y / 24)) * np.sin(t * 5 + y * .01 + 2.) + .04 * np.sin(t * 9 - y * .02))); x, z = np.sin(t) * (r - .5), np.cos(t) * (r - .5); s = v.part(x - 15, x + 15, y - 6, y + 9, z - 15, z + 15); d = np.hypot(s.X - x, s.Z - z); k = (d < R) & (s.Y > y - 1.5) & (s.Y < y + 5.5 * np.sqrt(np.clip(1 - (d / R) ** 2, 0, 1))); s.clay(k, CONK, bias=.02, blot=.12); s.nudge(k & (np.floor(d / 2.4) % 2 < 1), -1); s.nudge(k & (d > R - 1.6), 2)
    return v
def cap(v, x, y, z, R, H, cols):
    """버섯 갓"""
    m = (np.hypot(v.X - x, v.Z - z) / R) ** 2 + ((v.Y - y) / H) ** 2 < 1; m &= v.Y > y; v.clay(m, cols[-5:], bias=.08, blot=.1); d = hsh(np.floor((v.X - x + 60) / 4.5), np.floor((v.Z - z + 60) / 4.5), 3.); v.nudge(m & (d > .80), 2); u = (np.hypot(v.X - x, v.Z - z) < R - 1.5) & (np.abs(v.Y - y) < 1); v.put(u & ~v.on, [0xd8b48c, 0xeed2ae])
ELBOW = [(.5, 268, 120, 15.), (1.6, 284, 104, 14.), (2.7, 262, 122, 15.), (3.7, 280, 110, 14.5), (4.7, 262, 118, 15.), (5.7, 282, 108, 14.)]
def oldoak_crown():
    """늙은 참나무의 우듬지(5cm)"""
    v = Vox((-112, 92, -112), (112, 212, 112), 23); r = np.random.default_rng(9); L = []; B = []
    for i in range(22): k = (i + .5) / 22; t = i * 2.39996 + 1.1; d = 68 * (1 - k ** 1.8) ** .5 + r.uniform(-5, 3); B.append((np.sin(t) * d, 116 + 76 * k ** .92 + r.uniform(-2.6, 5) * (1 - k), np.cos(t) * d, (1.06 - .2 * k) * r.uniform(.94, 1.06)))
    for x, y, z, s in B + [(np.sin(t) * 26, 130 + t * 4, np.cos(t) * 26, 1.1) for t in (1, 3.1, 5.2)]:
        R, h = 40 * s, 27 * s; L.append((x, y, z, R * .92, .90, r.random() * 3, h * .74, h * .44, -.04)); t0 = r.random() * 6.283
        for i in range(6): t = t0 + i * 1.047 + r.uniform(-.3, .3); d = R * r.uniform(.54, .68); L.append((x + np.sin(t) * d, y + h * r.uniform(-.20, .20), z + np.cos(t) * d, R * r.uniform(.40, .52), .85, r.random() * 3, h * r.uniform(.40, .56), h * .26, r.uniform(-.03, .05)))
        for i in range(3): t = r.random() * 6.283; d = R * r.uniform(.05, .40); L.append((x + np.sin(t) * d, y + h * r.uniform(.38, .62), z + np.cos(t) * d, R * r.uniform(.32, .46), .85, r.random() * 3, h * .50, h * .30, .05))
    leaves(v, L, RUST[:3] + ACORNY[3:], 7, leaf=(4.4, 2.1), edge=.15, wob=.15, side=.10, base=.05, rise=.88, bend=1.35, mess=.08, under=.09, tip=.42, small=160); core = v.ell((0, 134, 0), (72, 52, 72)) & (v.Y > 118) & ~v.on; v.put(core, [0x4a2614, 0x5c3218]); return v
CULM = [(0, 0, .06, 252), (13, 6, .10, 232), (-11, 9, .09, 240), (6, -14, .12, 220), (-15, -8, .11, 214), (20, -6, .15, 196), (-3, 19, .13, 204), (-22, 3, .16, 186)]
def stem(i): x, z, lean, h = CULM[i]; t = np.arctan2(x, z) if i else .6; f = lambda y: lean * y + 26 * np.clip(y / h - .45, 0, 1) ** 2.2 * 3.; return lambda y: (x + np.sin(t) * f(y), z + np.cos(t) * f(y))
def bamboo():
    """대나무 한 무더기(키 6.3m). 마디마다 밝은 테"""
    v = Vox((-72, 0, -72), (72, 256, 72), 7)
    for i, (x, z, lean, h) in enumerate(CULM):
        at = stem(i); q = at(v.Y); r = 2.9 - .0052 * v.Y; d = np.hypot(v.X - q[0], v.Z - q[1]); node = (v.Y + i * 7) % 21; m = (d < r + .6 * (node < 1.2)) & (v.Y < h); shade(v, m, [[0x36501f, 0x4a6a28, 0x648634, 0x84a444, 0xaac25c], [0x4c5a22, 0x69782e, 0x8c983c, 0xb0b64e, 0xd0cf68]][i % 3 == 2], .46 - .16 * (v.X - q[0]) / 2.9 + .12 * (v.Z - q[1]) / 2.9 + .28 * (node < 1.2) - .22 * ((node >= 1.2) & (node < 2.4)) + .10 * hsh(np.floor((v.Y + i * 7) / 21), i), grain=.03)
    return v
def bamboo_leaf():
    """댓잎(5cm): 마디에서 나온 잔가지 끝마다 길쭉한 잎 대여섯 장이 아래로 처진다"""
    HUE = [0x2f5226, 0x42692c, 0x588436, 0x74a044, 0x93b954, 0xb6cf6a, 0xd6df88]
    def make(k):
        v = Vox((-50 // k, 36 // k, -50 // k), (50 // k, 140 // k, 50 // k), 11); r = np.random.default_rng(5); lo, n = v.lo, v.n
        def cell(p, t):
            q = np.floor(np.asarray(p, float) / k).astype(int) - lo
            if (q >= 0).all() and (q < n).all(): v.on[tuple(q)] = True; v.c[tuple(q)] = rgb(HUE[int(np.clip(t * 7, 0, 6))])
        for i, (x, z, lean, h) in enumerate(CULM):
            at = stem(i)
            for j in range(17 if k == 1 else 12):
                u = (j + .5) / (17 if k == 1 else 12); y = h * (.42 + .585 * u); q = np.array(at(y)) / 2; y /= 2; t = j * 2.39996 + i; far = (10.5 - 6.5 * u) * r.uniform(.55, 1.15); c, s = np.cos(t), np.sin(t)
                if k == 1: [cell((q[0] + c * far * e, y + 2.2 * e, q[1] + s * far * e), .15) for e in np.linspace(0, 1, int(far) + 1)]
                for m in range(8 if k == 1 else 5):
                    b = t + r.uniform(-1.5, 1.5); e = r.uniform(.45, 1.05); p = np.array([q[0] + c * far * e, y + 2.2 * e + r.uniform(-1, 1.6), q[1] + s * far * e]); L = r.uniform(5, 8.5); out = r.uniform(.35, .75); tone = .28 + .42 * u + r.uniform(-.24, .22)
                    for w in np.arange(0, L, .7 * k): g = w / L; cell(p + np.array([np.cos(b) * out * w, .35 * w - .135 * w * w, np.sin(b) * out * w]), tone + .16 * g); (k == 1 and .15 < g < .7) and cell(p + np.array([np.cos(b) * out * w, .35 * w - .135 * w * w + 1, np.sin(b) * out * w]), tone + .08)
        return v
    return both_sizes(make)

# ---- 숲의 작은 것들
def shroom(seed, many=5, hue=RUST):
    """버섯 한 무더기"""
    v = Vox((-22, 0, -20), (22, 26, 20), seed); r = np.random.default_rng(seed)
    for i in range(many): t = i * 2.39996 + r.random(); d = 0 if i == 0 else 7 + 6 * (i / many); x, z = np.sin(t) * d, np.cos(t) * d; h = (13 - 6.5 * i / many) * (.9 + .25 * r.random()); R = 7.4 - 3.6 * i / many; v.clay(v.cap((x, 0, z), (x * 1.06, h, z * 1.06), 2.6 - 1.1 * i / many, 1.9 - .7 * i / many), WHITE, bias=.0, blot=.1); cap(v, x * 1.06, h - 1, z * 1.06, R, R * .78, hue)
    return v
def turned(q, k, flip=False):
    """모형을 눕히거나 돌린 것. k 네 방향"""
    q.finish(); o = object.__new__(Vox); f = lambda A: np.rot90(np.rot90(A, 1, (1, 2)) if flip else A, k, (0, 2)).copy(); o.on, o.c, o.g, o.s = (f(getattr(q, t)) for t in ('on', 'c', 'g', 's')); o.n = o.on.shape; o.lo = -np.array(o.n) // 2; o.clays = []; o.done = True; return o
def nutheap(seed=3):
    """도토리 더미: 도토리 요괴가 모아 둔 것. 밑에 떡갈잎을 깔았다"""
    v = Vox((-30, 0, -28), (30, 30, 28), seed); r = np.random.default_rng(seed); q = np.hypot(v.X / 27, v.Z / 24) + .08 * np.sin(np.arctan2(v.X, v.Z) * 7); v.clay((q < 1) & (v.Y < 2.4 - 1.2 * q), ACORNY[1:5], blot=.9, grain=.2); k = 0
    for ring, (many, far, y) in enumerate(((8, 16.5, 5.5), (5, 8.5, 6), (5, 8.2, 14), (1, 0, 21))):
        for i in range(many): t = i * 6.283 / many + ring * .5 + r.uniform(-.1, .1); paste(v, turned(M.nut(), int(round(-t / 1.5708)) % 4, k % 3 != 1), np.sin(t) * far, y, np.cos(t) * far * .92); k += 1
    return v
def stump(seed=4):
    """나이테가 보이는 그루터기. 곁에 버섯과 새순"""
    v = Vox((-34, 0, -32), (34, 32, 32), seed); a = np.arctan2(v.X, v.Z); q = np.hypot(v.X, v.Z); m = q < np.interp(v.Y, [0, 6, 20], [25, 19, 16.5]) * (1 + .07 * np.sin(a * 5 + 1) + .03 * np.sin(a * 9)); m &= v.Y < 20 + 1.6 * np.sin(a * 2)
    for i in range(5): t = i * 1.257 + .5; m |= v.cap((np.sin(t) * 29, -1, np.cos(t) * 27), (np.sin(t) * 13, 9, np.cos(t) * 13), 2.4, 5.)
    g, G = rind(v, m, 6, wide=3.6); top = v.on & (G[..., 1] > .6) & (v.Y > 16) & (q < 15.4); shade(v, top, [0x9a6a3c, 0xbd8a50, 0xdcae70, 0xf0cf98], .52 + .30 * np.sin(q * 1.35 + .5 * np.sin(a * 3)) - .2 * (q > 13.6), grain=.1); moss = v.on & ~top & (noise(v, 4, 8) - v.Y / 30 > .2); shade(v, moss, [0x46521f, 0x5f6c2c, 0x7d883a], .5 + .2 * noise(v, 2, 9), grain=.2)
    for x, z, h, R in ((20, 15, 9, 5.5), (26, 10, 6, 4.), (-17, 20, 7, 4.6)): v.clay(v.cap((x, 0, z), (x, h, z), 1.7), WHITE); cap(v, x, h - 1, z, R, R * .8, RUST)
    return v
def mosslog():
    """쓰러진 통나무(길이 2.6m): 이끼와 선반 버섯"""
    v = Vox((-56, 0, -18), (56, 32, 20), 9); d = np.hypot(v.Y - 11 - .6 * np.sin(v.X * .07), v.Z - .8 * np.sin(v.X * .05)); a = np.arctan2(v.Y - 11, v.Z); m = (d < 11.5 + .7 * np.sin(a * 5)) & (np.abs(v.X) < 52 + 2 * np.sin(a * 3)) & (v.Y > -1); wood(v, m, v.X, a * 7 + 60, BARKY[1:], 3., lo=.1, hi=.8); hollow = (d < 7.6) & (v.X > 42); v.cut(hollow); end = m & (np.abs(v.X) > 50) & ~hollow; shade(v, end, [0x9a6a3c, 0xbd8a50, 0xdcae70], .5 + .35 * np.sin(d * 1.5), grain=.1)
    moss = v.on & (v.Y > 15) & (noise(v, 4, 8) + (v.Y - 16) / 9 > .5); shade(v, moss, [0x46521f, 0x5f6c2c, 0x7d883a, 0x9aa54c], .5 + .25 * noise(v, 2, 9), grain=.2); v.clay(v.cap((-16, 16, -4), (-24, 30, -12), 3.6, 2.), BARKY[2:6])
    for x, y, R in ((-34, 13, 6.5), (-26, 16, 5.), (14, 12, 7), (24, 15, 5.)): s = v.part(x - 9, x + 9, y - 3, y + 4, 4, 20); q = np.hypot(s.X - x, s.Z - 10.5); k = (q < R) & (np.abs(s.Y - y) < 1.7); s.clay(k, [0x9a5a30, 0xc07f46, 0xdda765, 0xf3cf96], bias=.10); s.nudge(k & (np.abs(q - R * .6) < .7), -1)
    return v

# ---- 논에서 쓰는 것
def lay(v, cols, m, a): shade(v, m, cols, .5 + .44 * np.sin(a), grain=0.)
def yongdure():
    """용두레: 세 발 장대에 매단 긴 바가지로 물을 퍼 올린다"""
    v = Vox((-44, 0, -62), (44, 116, 62), 4); top = (0, 104, 0)
    for i, (x, z) in enumerate(((-34, -26), (34, -26), (0, 42))): v.clay(v.cap((x, 0, z), (top[0] - x * .10, 113, top[2] - z * .10), 2.9, 2.1), OAK[:5], bias=.0, blot=.4)
    q = np.hypot(v.X, v.Z); k = (q < 6.5) & (np.abs(v.Y - 103) < 4.6); lay(v, ROPE, k & (q > 2), v.Y * 1.9); rope = v.cap((0, 102, 0), (0, 44, 4), 1.3); lay(v, ROPE, rope, v.Y * 1.3)
    for s in (-1, 1): lay(v, ROPE, v.line([(0, 46, 4), (s * 9, 32, 14)], 1.1), v.Y * 1.4)
    L = np.clip((v.Z + 40) / 92, 0, 1); cy = 25 - 9 * (v.Z / 50) + 3 * L; w = np.interp(v.Z, [-44, -30, 20, 52], [4, 8, 10.5, 9.]); hull = (v.Z > -40) & (v.Z < 52) & (np.abs(v.X) < w) & (v.Y > cy - 6.5 + 3.5 * (np.abs(v.X) / w) ** 4) & (v.Y < cy + 4); wood(v, hull, v.Z, v.X + v.Y + 60, TIMBER[2:], 2.); v.cut(hull & (np.abs(v.X) < w - 2.4) & (v.Y > cy - 3.5) & (v.Z > -28)); wet = (np.abs(v.X) < w - 2.4) & (v.Y > cy - 3.5) & (v.Y < cy - .8) & (v.Z > 2) & (v.Z < 50); shade(v, wet, [0x2f6c9e, 0x4b94c4, 0x86c4e4], .5 + .3 * v.soft, grain=.1, gloss=.5)
    v.clay(v.cap((0, 27, -34), (0, 47, -60), 2.6, 2.2), OAK[:5], bias=.1); return v
def mulkko():
    """물꼬: 논둑을 튼 자리에 널을 끼우고 돌로 눌렀다"""
    v = Vox((-26, -10, -16), (26, 30, 16), 6)
    for s in (-1, 1): beam(v, s * 15 - 2.6, s * 15 + 2.6, -10, 27 - s, -3, 3, TIMBER, s * 2.)
    for i, y in enumerate((0, 6, 12)): beam(v, -14, 14, y, y + 5.4, -1.6, 1.6, OAK[:5], i * 3.)
    beam(v, -21, 21, 21, 25, -2.4, 2.4, TIMBER, 5.)
    for x, z, R in ((-21, 6, 6.5), (20, 7, 7.), (-20, -7, 5.5), (21, -6, 6.), (-8, 10, 4.5), (7, 11, 5.)): p = v.part(x - 9, x + 9, -10, 12, z - 9, z + 9); m = (np.abs((p.X - x) / R) ** 2.4 + np.abs((p.Y + 1) / (R * .9)) ** 2.4 + np.abs((p.Z - z) / R) ** 2.4) < 1; crag(p, m, int(x + 40), moss=.3)
    return v
def jige():
    """볏단을 진 지게. 작대기로 받쳐 세웠다"""
    v = Vox((-34, 0, -34), (34, 96, 40), 8)
    for s in (-1, 1): wood(v, v.line([(s * 15, 0, 6), (s * 11, 40, -2), (s * 7, 82, -11)], 2.5, 2.), v.Y, v.X * 2 + 60, OAK[:5], s * 2.); wood(v, v.cap((s * 12, 31, 0), (s * 13, 37, 30), 2.2, 1.7), v.Z, v.X * 2 + 60, OAK[:5], s * 4.)
    for y in (18, 34, 52, 70): w = np.interp(y, [0, 82], [15, 7]); wood(v, v.cap((-w, y, 2 - y * .15), (w, y, 2 - y * .15), 1.7), v.X, v.Y * 2 + 60, OAK[:5], y * 1.)
    wood(v, v.cap((0, 0, -30), (0, 58, -7), 1.9, 1.6), v.Y, v.X * 2 + 60, OAK[1:], 9.); p = v.part(-30, 30, 30, 96, 0, 40)
    for i, (x, y) in enumerate(((-11, 44), (11, 45), (0, 55), (-9, 64), (9, 65))):          # 눕혀 쌓은 볏단
        d = np.hypot(p.X - x - .05 * (p.Z - 14), p.Y - y); a = np.arctan2(p.X - x, p.Y - y); c = np.floor(a * 5); w = np.interp(p.Z, [0, 6, 16, 30, 38], [8.6, 7.8, 5.9, 8.6, 7.]) + 1.3 * (hsh(c, i, 1.) - .5); m = (d < w) & (p.Z > 1 + 2 * hsh(c, i, 2.)) & (p.Z < 35 + 4 * hsh(c, i, 3.)); mark(p, m, THATCH, np.clip(.34 + .012 * p.Z + .44 * (hsh(c, i, 4.) - .5) + .12, .03, .98)); butt = m & (p.Z < 4); mark(p, butt, BUTT, np.clip(.35 + .5 * hsh(np.floor(p.X / 1.4), np.floor(p.Y / 1.4), i), 0, .98)); tie = (d < w + .8) & (np.abs(p.Z - 16) < 1.5); lay(p, ROPE, tie, a * 9)
        for j in range(7): t = j * .9 + i; q = p.line([(x + np.sin(t) * 5, y + np.cos(t) * 5, 32), (x + np.sin(t) * 8, y + np.cos(t) * 7, 37), (x + np.sin(t) * 9.5, y + np.cos(t) * 7 - 5, 39)], 1.3, .9); mark(p, q, EAR, np.clip(.3 + .6 * p.rough, 0, .98))
    return v
def drum():
    """타작마당의 큰북. 삼태극을 그린 북을 나무 틀에 얹었다"""
    v = Vox((-44, 0, -30), (44, 96, 30), 5); y0 = 54; d = np.hypot(v.X, v.Y - y0); R = 29 + 3.2 * np.sqrt(np.clip(1 - (v.Z / 17) ** 2, 0, 1)); m = (d < R) & (np.abs(v.Z) < 17); a = np.arctan2(v.X, v.Y - y0); wood(v, m, v.Z, a * 11 + 80, [0x6a1a18, 0x8a2620, 0xa8352a, 0xc44a36], 2., lo=.2, hi=.9)
    for s in (-1, 1): f = (d < 27.5) & (v.Z * s > 16) & (v.Z * s < 18.6); shade(v, f, [0xd6b88a, 0xe9d0a4, 0xf7e6c4], .6 - .2 * (d > 22) + .12 * v.soft, grain=.05); rim = (np.abs(d - 29) < 2.6) & (v.Z * s > 13.5) & (v.Z * s < 19); shade(v, rim, [0x24232e, 0x3a3944, 0x5c5a66], .5 + 0 * d); stud = rim & (np.abs(((a / 6.28318 + 2) * 22) % 1 - .5) < .22) & (v.Z * s > 17.6); v.clay(stud, GILT, bias=.2, gloss=.6)
    for i, C in enumerate((0xc8322c, 0x2f58ac, 0xe8b030)):          # 삼태극
        t = ((a + d * .085 * 1. - i * 2.0944) % 6.28318); k = (t < 2.0944) & (d < 13.6) & (np.abs(v.Z) > 17.4); v.put(k & v.on, [C])
    v.put((np.abs(d - 14.6) < 1.) & (np.abs(v.Z) > 17.4) & v.on, [0x3a2a20])
    for s in (-1, 1):
        for z in (-12, 12): beam(v, s * 37 - 3, s * 37 + 3, 0, 62, z - 3, z + 3, TIMBER, s + z * 1.)
        beam(v, s * 37 - 4, s * 37 + 4, 0, 5, -27, 27, TIMBER, s * 3.); beam(v, s * 37 - 3.4, s * 37 + 3.4, 48, 54, -15, 15, TIMBER, s * 5.); v.clay(v.cap((s * 30, y0, 0), (s * 40, y0, 0), 3.4), GILT, bias=.05, gloss=.5)
    for z in (-12, 12): beam(v, -36, 36, 12, 17, z - 2, z + 2, TIMBER, z * 2.)
    return v
def nonggi():
    """농기(키 4.6m): 지네발을 단 누런 깃발에 벼 이삭을 그렸다. 장대 끝에는 꿩 깃"""
    v = Vox((-10, 0, -10), (64, 190, 12), 6); x = .9 * np.sin(v.Y * .018); d = np.hypot(v.X - x, v.Z); node = v.Y % 23; m = (d < 2.9 + .6 * (node < 1.4)) & (v.Y < 176); shade(v, m, [0x6a6a34, 0x8a8a44, 0xa9a658, 0xc8c078], .5 - .2 * (v.X - x) / 2.5 + .2 * (node < 1.4)); rockfoot(v, 0, 0, 9, 6)
    u, w = v.X - 3, v.Z - 2.2 * np.sin(v.X * .13 + v.Y * .03) * np.clip(v.X / 30, 0, 1); cloth = (np.abs(w) < .95) & (u > 0) & (v.Y > 86) & (v.Y < 168); wave = .5 + .28 * np.cos(v.X * .13 + v.Y * .03); inner = cloth & (u < 44); shade(v, inner, [0xc08a2c, 0xdcab44, 0xf0c862, 0xfbe08c], wave, grain=.03)
    edge = cloth & (u >= 44) & (u < 50 + 5 * (((v.Y + 1) // 5) % 2)); shade(v, edge, INDIGO, wave, grain=.03); hem = (np.abs(w) < .95) & (u > 0) & (u < 50) & (v.Y <= 86) & (v.Y > 80 - 5 * ((v.X // 5) % 2)); shade(v, hem, RED, wave, grain=.03); v.put(inner & ((u < 3) | (v.Y > 164)), [0xa63026, 0xc8402e])
    for s, L in ((-1, 30), (1, 30), (0, 38)):          # 벼 이삭 그림
        for t in np.linspace(0, 1, 40): px, py = 24 + s * 13 * t ** 1.4, 102 + L * (t * 1.25 - .35 * t * t); v.put(inner & (np.hypot(u - px, v.Y - py) < (1. if t < .45 else 2.3)), [0x7a5a1c, 0x8f6c22] if t < .45 else [0xb0521e, 0xc86a28])
    for i in range(7): a = (i - 3) * .24; v.clay(v.cap((x[10, 176, 10], 174, 0), (x[10, 176, 10] + np.sin(a) * 13, 176 + np.cos(a) * 12, (i % 2) * 2 - 1), 1.1, 1.9, .6), [[0x6a2c1a, 0x94452a, 0xc06a3e], [0x1f4a44, 0x2f7264, 0x58a48c]][i % 2], bias=.1)
    return v
def scareline():
    """새 쫓는 줄(3m): 말뚝 사이 새끼줄에 오색 헝겊과 깡통 대신 조롱박"""
    v = Vox((-64, 0, -8), (64, 60, 8), 5)
    for s in (-1, 1): wood(v, v.cap((s * 60, 0, 0), (s * 59, 56, 0), 2.1, 1.7), v.Y, v.X * 2 + 200, OAK[:5], s * 2.)
    y0 = lambda x: 50 - 7 * (1 - (x / 60) ** 2); d = np.hypot(v.Y - y0(v.X), v.Z); lay(v, ROPE, (d < 1.3) & (np.abs(v.X) < 60), v.X * 1.3 + v.Y); CL = [RED, WHITE, INDIGO, AMBER, JADE]
    for i in range(9):
        x = -50 + i * 12.5; y = y0(x); p = v.part(x - 6, x + 6, y - 24, y + 2, -6, 6)
        if i % 4 == 3: p.clay(p.ell((x, y - 9, 0), (3.8, 4., 3.8)) | p.ell((x, y - 3.6, 0), (2.2, 2.6, 2.2)), [0x8a6a2a, 0xb8923e, 0xdcb95a, 0xf4dc8c], bias=.1, gloss=.2); continue
        L = 15 + 5 * ((i * 7) % 3) / 2; s = np.clip((y - p.Y) / L, 0, 1); u, w = p.X - x, p.Z - 1.8 * np.sin(s * 4 + i); shade(p, (np.abs(u) < 2.7) & (np.abs(w) < .9) & (p.Y < y) & (s < 1) & ((s < .84) | (np.abs(u) > .9)), CL[i % 5], .55 + .3 * np.sin(s * 7 + i), grain=.03)
    return v
def dummy():
    """서 있기만 하는 허수아비: 몬스터와 똑같이 생겼다"""
    P = M.scare(); v = Vox((-46, 0, -30), (46, 90, 30), 5)
    for n, (x, y, z) in dict(post=(0, 0, 0), body=(0, 15, 0), armL=(7, 31, 0), armR=(-7, 31, 0), head=(0, 35, 1), eyes=(0, 35, 1), hat=(0, 47, 0)).items(): paste(v, P[n], x, y, z)
    return v
def paste(v, q, x, y, z):
    """다른 모형을 옮겨 붙인다"""
    q.finish(); o = (q.lo + np.array([x, y, z]) - v.lo).astype(int); i = np.argwhere(q.on); t = i + o; ok = ((t >= 0) & (t < np.array(v.n))).all(1); i, t = i[ok], t[ok]
    for k in ('on', 'c', 'g', 's'): getattr(v, k)[tuple(t.T)] = getattr(q, k)[tuple(i.T)]
    v.kind[tuple(t.T)] = 0
def strawheap():
    """타작하고 쌓은 짚더미(너비 3.4m, 키 1.7m)"""
    v = Vox((-74, 0, -46), (74, 76, 46), 12); n = noise(v, 6, 3); e = np.abs(v.X / 66) ** 2.5 + np.abs(v.Z / 38) ** 2.3 + np.abs(v.Y / (66 + 5 * np.sin(v.X * .05))) ** 1.9 + n * .035; m = e < 1; a = np.arctan2(v.X, v.Z * 1.7); u = a * 44 + .55 * n + .10 * v.Y * np.sin(a * 2 + 1); c = np.floor(u); r = np.floor(v.Y / 9 + hsh(c, 2.) * 5); t = .46 + .50 * (hsh(c, r, 1.) - .5) + .16 * (hsh(np.floor(c / 4), np.floor(v.Y / 16 + hsh(np.floor(c / 4), 7.) * 3), 3.) - .5) + .0030 * v.Y + .03 * n; mark(v, m, THATCH, np.clip(t, .04, .98)); rng = np.random.default_rng(5)
    for i in range(120): t = rng.random() * 6.283; h = rng.random(); x, z = np.sin(t) * 64 * (1 - h ** 2.2) ** .5, np.cos(t) * 37 * (1 - h ** 2.2) ** .5; y = 64 * h; b = t + rng.uniform(-1, 1); L = 6 + 6 * rng.random(); q = v.part(x - 14, x + 14, y - 10, y + 8, z - 14, z + 14); mark(q, q.cap((x - np.sin(b) * 2, y, z - np.cos(b) * 2), (x + np.sin(b) * L, y - 3 + 6 * rng.random(), z + np.cos(b) * L), 1., .6), THATCH[5:], .2 + .7 * rng.random() + 0 * q.X)
    return v
def sheafgate():
    """타작마당 어귀: 대나무 두 기둥 위로 굵은 새끼를 걸고 볏단과 오색 천, 붉은 고추를 매달았다"""
    v = Vox((-118, 0, -22), (118, 156, 22), 5); CL = [RED, AMBER, INDIGO, WHITE, JADE]
    for s in (-1, 1):
        for dx, dz in ((0, 0), (s * 7, 5), (s * 6, -6)): x = s * 100 + dx - s * .05 * v.Y; d = np.hypot(v.X - x, v.Z - dz * (1 - v.Y / 220)); node = (v.Y + dx * 3) % 22; shade(v, (d < 3.3 + .6 * (node < 1.4)) & (v.Y < 150 - abs(dx) * 4), [0x6a6a34, 0x8a8a44, 0xa9a658, 0xc8c078], .5 - .2 * (v.X - x) / 3 + .2 * (node < 1.4))
        for y in (38, 84): q = np.hypot(v.X - s * (103 - .05 * y), v.Z); lay(v, ROPE, (q < 11) & (q > 5) & (np.abs(v.Y - y) < 3.4), np.arctan2(v.X - s * 100, v.Z) * 9 + v.Y * 1.3)
        bundle(v, s * 103, 0, (0, 0), 1.1, 3 + s)
    y0 = 128 - 20 * (1 - (v.X / 97) ** 2); d = np.hypot(v.Y - y0, v.Z); lay(v, ROPE, (d < 4.4) & (np.abs(v.X) < 101), v.X * .62 + np.arctan2(v.Z, v.Y - y0) * 1.)
    for i in range(9):
        x = -72 + i * 18; y = 128 - 20 * (1 - (x / 97) ** 2); p = v.part(x - 14, x + 14, y - 40, y + 4, -14, 14)
        if i % 2 == 0:          # 거꾸로 매단 볏단
            h = y - 3 - p.Y; q = np.hypot(p.X - x, p.Z); a = np.arctan2(p.X - x, p.Z); c = np.floor(a * 5); w = np.interp(h, [0, 5, 9, 24, 32], [5.6, 4.2, 4., 8.2, 6.]) + 1.2 * (hsh(c, i, 1.) - .5); m = (q < w) & (h > 0) & (h < 27 + 6 * hsh(c, i, 2.)); mark(p, m, [*THATCH[4:8], *EAR[1:]], np.clip(h / 38 + .36 * (hsh(c, i, 3.) - .5) + .15, .03, .98)); lay(p, RED, (q < w + 1) & (np.abs(h - 7) < 1.8), a * 7)
        else: L = 30; s = np.clip((y - 3 - p.Y) / L, 0, 1); [shade(p, (np.abs(p.X - x - o) < 2.6) & (np.abs(p.Z - 1.8 * np.sin(s * 5 + i + o)) < .9) & (p.Y < y - 3) & (s < 1 - .12 * (o > 0)), CL[(i + (o > 0)) % 5], .55 + .3 * np.sin(s * 8 + i + o), grain=.03) for o in (-3.4, 3.4)]
    return v
def seop():
    """섶다리(길이 5.2m, 너비 1.9m): Y 자 말뚝에 통나무를 걸치고, 솔가지와 흙을 덮었다. 긴 쪽이 z"""
    L, W, up = 104, 38, 4; v = Vox((-52, -64, -110), (52, 16, 110), 31); X, Y, Z = v.X, v.Y, v.Z; top = up * (1 - np.minimum(1, np.abs(Z) / L) ** 2) + 1.1 * noise(v, 5, 4) * .5
    for x in (-27, -9, 9, 27): r = np.hypot(X - x, Y - top + 9); wood(v, (r < 4.4) & (np.abs(Z) < L), Z, np.arctan2(X - x, Y - top + 9) * 5 + 40, OAK[:5], x * 1.)
    j = np.floor((Z + 220) / 3.2); h = hsh(j, 3.); twig = (np.abs(X) < W + 2 + 9 * (h - .3)) & (np.abs(Z) < L - 1) & (Y < top - 3) & (Y > top - 6 - 1.5 * (h > .5)); mark(v, twig, [0x4a3423, 0x6a4a2c, 0x8a6238, 0x5b6a2c, 0x77883a], np.clip(.1 + .85 * hsh(j, np.floor(X / 17), 5.), 0, .98)); soil = (np.abs(X) < W - 2 + 2 * np.sin(Z * .11)) & (np.abs(Z) < L) & (Y < top) & (Y >= top - 3.4); shade(v, soil, [0x8a5c3c, 0xa4714a, 0xbd8a5e, 0xd2a274], .5 + .14 * noise(v, 4, 7) - .25 * (np.abs(np.abs(X) - 15) < 4), grain=.12)
    for s in (-1, 1):
        for z in np.arange(-96, 100, 15): r = np.random.default_rng(int(z) + 300 + s); e = v.part(s * W - 14, s * W + 14, -14, 12, z - 12, z + 12); t = float(up * (1 - (z / L) ** 2)); [mark(e, e.cap((s * (W - 4), t - 2, z + r.uniform(-4, 4)), (s * (W + 5 + 5 * r.random()), t - 6 + 8 * r.random(), z + r.uniform(-9, 9)), 1.1, .6), [0x3f5a26, 0x557232, 0x738e40, 0x93693a], .1 + .8 * r.random() + 0 * e.X) for _ in range(6)]
        for z in (-56, 0, 56): wood(v, v.cap((s * 30, -62, z + s * 3), (s * 27, -26, z), 4.2, 3.6) | v.cap((s * 27, -28, z), (s * 34, -8, z), 2.8, 2.4) | v.cap((s * 27, -28, z), (s * 18, -8, z), 2.8, 2.4), Y, X * 2 + 120, OAK[:5], z + s * 1.)
    for z in (-56, 0, 56): wood(v, v.cap((-41, -9, z), (41, -9, z), 3.2), X, Z * 2 + 300, OAK[:5], z * 2.)
    return v
def bank(seed, W=40, H=26):
    """논둑 비탈에 박힌 축대 돌(너비 2m). 발밑에 걸리지 않게 반쯤 묻는다"""
    v = Vox((-W - 6, -10, -14), (W + 6, H + 8, 14), seed); r = np.random.default_rng(seed); x = -W
    while x < W:
        y = 0
        while y < H - 4: w, h = r.uniform(8, 15), r.uniform(7, 11); cx, cy, cz = x + w / 2 + r.uniform(-2, 2), y + h / 2, 7 - (y + h / 2) * .46 + r.uniform(-.6, .6); p = v.part(cx - w, cx + w, cy - h, cy + h, -14, 14); m = (np.abs((p.X - cx) / (w * .54)) ** 3 + np.abs((p.Y - cy) / (h * .56)) ** 3 + np.abs((p.Z - cz) / 5.5) ** 3) < 1; (r.random() < .86) and crag(p, m & ~p.on, int(r.integers(1, 99)), moss=.35, tone=r.uniform(-.10, .12)); y += h
        x += r.uniform(9, 14)
    return v
def nalgari():
    """나락을 널어 말리는 멍석과 고무래"""
    v = Vox((-50, 0, -36), (50, 12, 36), 6); X, Y, Z = v.X, v.Y, v.Z; m = (np.abs(X) < 46 + .8 * np.sin(Z * .5)) & (np.abs(Z) < 32 + .8 * np.sin(X * .4)) & (Y < 2); shade(v, m, [0x7a4a26, 0xa06a34, 0xc48a46, 0xe0ac60, 0xf2c67c], .46 + .22 * ((np.floor(X / 2.4) + np.floor(Z / 1.6)) % 2) + .12 * v.soft, grain=.06); shade(v, m & ((np.abs(X) > 43.6) | (np.abs(Z) > 29.6)), ROPE, .25 + .3 * ((X + Z + 90) % 3 < 1.5)); h = 2 + 1.3 + 1.1 * np.sin(Z * .9 + .6 * np.sin(X * .07)); g = (np.abs(X / 39) ** 4 + np.abs(Z / 25) ** 4 < 1) & (Y < h) & (Y >= 2); mark(v, g, EAR, np.clip(.25 + .45 * v.rough + .16 * (Y - 2), 0, .98)); wood(v, v.cap((-20, 5, 16), (34, 8, 30), 1.4), X, Z * 2 + 100, OAK[:5], 3.); q = np.abs(X + 21) < 2; beam(v, -23, -19, 2, 9, 7, 25, OAK[:5], 2.); return v
def holtae():
    """홀태(벼훑이): 쇠 이빨로 벼를 훑는 틀. 곁에 훑은 나락"""
    v = Vox((-36, 0, -30), (36, 52, 32), 7)
    for s in (-1, 1): [wood(v, v.cap((s * 24, 0, z), (s * 18, 34, z * .25), 2.3, 2.), v.Y, v.X * 2 + 100, OAK[:5], s + z) for z in (-20, 20)]
    beam(v, -24, 24, 32, 38, -4, 4, TIMBER, 3.); [v.put(v.cap((x, 37, 0), (x, 49, -3), .8), [0x4b4a57, 0x8d8c98]) for x in np.arange(-19, 20, 2.6)]
    d = np.hypot((v.X + 2) / 26, (v.Z - 6) / 20); g = v.Y < 11 * np.clip(1 - d * d, 0, 1) ** .9 + .8 * noise(v, 1.6, 4) * (d < 1); mark(v, g & (d < 1), EAR, np.clip(.25 + .5 * v.rough + .03 * v.Y, 0, .98)); return v

plain = {n: (globals()[n], .025) for n in ('oak', 'oldoak', 'bamboo', 'stump', 'mosslog', 'yongdure', 'mulkko', 'jige', 'drum', 'nonggi', 'scareline', 'dummy', 'strawheap', 'sheafgate', 'seop', 'nalgari', 'holtae', 'nutheap')}
ALL = dict(**plain, **{f'rice_{k}': ((lambda i=i: rice(3 + i * 5)), .025) for i, k in enumerate('abc')}, **{f'memil_{k}': ((lambda i=i: memil(2 + i * 5)), .025) for i, k in enumerate('ab')}, **{f'cut_{k}': ((lambda i=i: cut(3 + i * 5)), .025) for i, k in enumerate('ab')}, **{f'cosmos_{k}': ((lambda i=i: cosmos(1 + i * 3, 6 - i)), .025) for i, k in enumerate('abc')}, **{f'susu_{k}': ((lambda i=i: susu(2 + i * 7)), .025) for i, k in enumerate('ab')},
           pumpkin_a=(lambda: pumpkin(3), .025), pumpkin_b=(lambda: pumpkin(8, ((-4, 2, 8.5),)), .025), oak_leaf=(oak_leaf, .025), oakb_leaf=(lambda: oak_leaf(RUST, 8), .025), oldoak_crown=(oldoak_crown, .05), bamboo_leaf=(bamboo_leaf, .05),
           shroom_a=(lambda: shroom(3), .025), shroom_b=(lambda: shroom(9, 3, M.BAND), .025), bank_a=(lambda: bank(4), .025), bank_b=(lambda: bank(9), .025))
HIGH = {'oak_leaf', 'oakb_leaf', 'oldoak_crown', 'bamboo_leaf', 'seop', 'mulkko', 'bank_a', 'bank_b'}; TINT = {}
FAR = dict(oak=2, oak_leaf=2, oakb_leaf=2, oldoak=2, oldoak_crown=2, bamboo=2, bamboo_leaf=2, stump=1, mosslog=1, yongdure=1, mulkko=1, jige=1, drum=2, nonggi=1, scareline=1, dummy=1, strawheap=2, sheafgate=2, seop=1, nalgari=1, holtae=1, nutheap=1, rice_a=2, rice_b=2, rice_c=2, memil_a=2, memil_b=2, cut_a=1, cut_b=1, cosmos_a=1, cosmos_b=1, cosmos_c=1, susu_a=2, susu_b=2, pumpkin_a=1, pumpkin_b=1, shroom_a=1, shroom_b=1, bank_a=1, bank_b=1)
EASE = dict(oak=1, oak_leaf=2, oakb_leaf=2, oldoak=1, oldoak_crown=2, bamboo=0, bamboo_leaf=0, stump=1, mosslog=1, jige=1, drum=1, nonggi=0, dummy=1, strawheap=1, sheafgate=1, seop=1, nutheap=1, pumpkin_a=1, pumpkin_b=1, shroom_a=1, shroom_b=1, bank_a=2, bank_b=2, mulkko=1, yongdure=1, holtae=1)
SHADY = dict(rice_a=.45, rice_b=.45, rice_c=.45, memil_a=.45, memil_b=.45, cut_a=.5, cut_b=.5, cosmos_a=.35, cosmos_b=.35, cosmos_c=.35, susu_a=.4, susu_b=.4, oldoak_crown=.6, bamboo_leaf=.5)
