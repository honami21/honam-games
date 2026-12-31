"""도트 찍기: 공 여러 개로 만든 몸을 작은 화면에 바로 찍는다(큰 그림을 줄이지 않음). 색은 재료마다 정한 다섯 단계만 쓴다.
쓰는 법: python dot.py 나갈폴더 [한 장 보기]"""
import sys, math, json, numpy as np
from PIL import Image
D = math.pi / 180; SS = 4; EL = 22 * D; ZM = 1.22
h = lambda s: tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))
# 재료: 테두리, 어두움, 가운데, 밝음, 가장 밝음 (어두울수록 푸르게, 밝을수록 노랗게)
MAT = {k: [h(c) for c in v.split()] for k, v in {
  'skin': '4a2436 a8573f d98a5a f0b07a ffd6a0', 'hair': '120e1c 1f1a2e 2f2840 4b4160 6f6488',
  'navy': '141632 222a5a 34438a 4c63b4 7892d8', 'gold': '5a3020 b8702a e8a43a ffcf5e fff0a0',
  'pant': '1c1828 3a3348 554c62 75697e 988c9c', 'boot': '2a1420 52302c 7c4a38 a56a4a c98f62',
  'wrap': '4a3a48 a08a88 d6c4ac f2e6cc fffaea', 'cape': '100c1a 211c30 332c44 4d4560 6d6480',
  'horn': '5a4038 b89a78 ecd8b0 fff4d8 ffffff', 'steel': '2c2c48 6a6e90 a2a8c4 d6dcec ffffff',
  'wood': '24141c 4a2c2a 6e4436 92604a b88460', 'fire': '1450a0 2a8ae8 5cc8ff a8ecff ffffff',
  'red': '4a1028 98283a d2463c f0704a ffa070', 'fur': '4a2418 a8602a e09a3a f8c45a ffe28c',
  'rope': '4a3020 9a6c3c cc9c58 ecc684 ffe6b0', 'mouth': '2a0c18 3c1420 5a1c28 5a1c28 5a1c28',
  'leaf': '16302c 28503c 3e7848 64a052 9cc864', 'maple': '4a1428 8c2836 c8443a e8743e ffb058', 'ocher': '4a2c20 90582c cc8c38 f0b850 ffe084',
  'thatch': '40281c 7c5430 ac8040 d4ac5c f0d488', 'plaster': '5a4440 a88a74 dcc4a0 f0e0c0 fff4dc', 'glow': '8a4a20 e09a3a ffd070 fff0a8 ffffe0', 'stone': '2c2c40 565870 82869c aeb4c4 d8dce4',
}.items()}
NM = list(MAT); ID = {k: i for i, k in enumerate(NM)}; PAL = np.array([MAT[k] for k in NM], np.uint8)
def R(rx=0, ry=0, rz=0):
    a, b, c = rx * D, ry * D, rz * D; X = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]]); Y = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]]); Z = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]]); return Y @ X @ Z
class J:
    def __init__(s, r=np.eye(3), p=(0, 0, 0)): s.r, s.p = r, np.array(p, float)
    def at(s, x, y, z, *a): return J(s.r @ R(*a), s.p + s.r @ np.array([x, y, z], float))
    def q(s, v): return s.p + s.r @ np.array(v, float)
class Pic:
    """공(중심, 반지름, 재료, 묶음, 고정한 면 방향)을 모아 한 장으로 찍는다"""
    def __init__(s, k=ZM): s.S = []; s.px = []; s.k = k
    def ball(s, j, v, r, m, g, n=None, lift=0): s.S.append((j.q(v), r, ID[m], g, n if n is None or type(n) is int else j.r @ np.array(n, float), lift))
    def rod(s, j, a, b, ra, rb, m, g, k=None, n=None, lift=0):
        a, b = np.array(a, float), np.array(b, float); k = k or max(2, int(np.linalg.norm(b - a) / max(.45, min(ra, rb) * .28)) + 1)
        for t in np.linspace(0, 1, k): s.ball(j, a + (b - a) * t, ra + (rb - ra) * t, m, g, n, lift)
    def egg(s, j, c, r, m, g, k=5):
        """납작한 덩어리: 가로로 넓은 몸통 따위"""
        w, y, d = r; e = min(r); c = np.array(c, float)
        for u in np.linspace(-1, 1, k):
            for v in np.linspace(-1, 1, k):
                if u * u + v * v <= 1.05: s.ball(j, c + [u * (w - e), v * (y - e), 0] if d == e else c + [u * (w - e), 0, v * (d - e)] if y == e else c + [0, u * (y - e), v * (d - e)], e, m, g)
    def draw(s, W, H, ox, oy, light=(-.46, .60, .66), outline=True, cast=True):
        w, q = W * SS, H * SS; Zb = np.full((q, w), -1e9); M = np.full((q, w), -1, int); G = np.full((q, w), -1, int); L = np.zeros((q, w)); P3 = np.zeros((q, w, 3))
        ce, se = math.cos(EL), math.sin(EL); V = np.array([[1, 0, 0], [0, ce, -se], [0, se, ce]]) * s.k; l = np.array(light, float); l /= np.linalg.norm(l)
        for p, r, m, g, n, lift in s.S:
            r *= s.k; c = V @ p; cx, cy = (c[0] + ox) * SS, (oy - c[1]) * SS; rr = r * SS; x0, x1, y0, y1 = max(0, int(cx - rr)), min(w, int(cx + rr) + 2), max(0, int(cy - rr)), min(q, int(cy + rr) + 2)
            if x0 >= x1 or y0 >= y1: continue
            X = (np.arange(x0, x1) + .5 - cx) / SS; Y = -(np.arange(y0, y1) + .5 - cy) / SS; X, Y = np.meshgrid(X, Y); d = r * r - X * X - Y * Y; ok = d > 0; dz = np.sqrt(np.maximum(d, 0)); z = c[2] + dz + lift; zz = Zb[y0:y1, x0:x1]; ok &= z > zz
            if not ok.any(): continue
            zz[ok] = z[ok]; M[y0:y1, x0:x1][ok] = m; G[y0:y1, x0:x1][ok] = g; L[y0:y1, x0:x1][ok] = ((X * l[0] + Y * l[1] + dz * l[2]) / r)[ok] if n is None else (0, .1, .4, .8, .99)[n] if type(n) is int else float((V @ n) @ l) / s.k
            if cast: P3[y0:y1, x0:x1][ok] = np.stack([X + c[0], Y + c[1], dz + c[2]], -1)[ok]
        # 드리운 그림자: 빛 쪽에서 본 깊이
        if cast:
            a = np.cross(l, [0, 0, 1.]); a /= np.linalg.norm(a); b = np.cross(a, l); N = 2; sz = 200 * N; sh = np.full((sz, sz), -1e9)
            for p, r, *_ in s.S:
                r *= s.k; c = V @ p; u, v, t = (c @ a + 100) * N, (c @ b + 100) * N, c @ l; k = r * N; x0, x1, y0, y1 = max(0, int(u - k)), min(sz, int(u + k) + 2), max(0, int(v - k)), min(sz, int(v + k) + 2)
                if x0 >= x1 or y0 >= y1: continue
                X, Y = np.meshgrid((np.arange(x0, x1) + .5 - u) / N, (np.arange(y0, y1) + .5 - v) / N); d = r * r - X * X - Y * Y; z = np.where(d > 0, t + np.sqrt(np.maximum(d, 0)), -1e9); sh[y0:y1, x0:x1] = np.maximum(sh[y0:y1, x0:x1], z)
            k = (M >= 0) & (G != 12); Q = P3[k]; u = np.clip(((Q @ a + 100) * N).astype(int), 0, sz - 1); v = np.clip(((Q @ b + 100) * N).astype(int), 0, sz - 1); L[k] = np.where(sh[v, u] > Q @ l + 2.2, np.minimum(L[k], .55) - .25, L[k])
        T = 1 + (L > .22).astype(int) + (L > .62) + (L > .93)
        # 한 점에 16번 물어 가장 많이 나온 재료를 고른다
        f = lambda A: A.reshape(H, SS, W, SS).transpose(0, 2, 1, 3).reshape(H, W, -1)
        m, g, t, z = f(M), f(G), f(T), f(Zb); cov = (m >= 0).sum(-1); on = cov >= SS * SS * .5; best = np.zeros((H, W), int); bc = np.zeros((H, W), int)
        for i in range(len(NM)): c = (m == i).sum(-1); u = c > bc; best[u] = i; bc[u] = c[u]
        same = m == best[..., None]; t2 = np.round((t * same).sum(-1) / np.maximum(1, same.sum(-1))).astype(int); zz = (np.where(same, z, 0)).sum(-1) / np.maximum(1, same.sum(-1)); g2 = np.where(same, g, -1).max(-1)
        fx = best == ID['fire']; body = on.copy(); t0 = t2.copy()
        def nb(A, dx, dy, fill): B = np.full_like(A, fill); B[max(0, dy):H + min(0, dy), max(0, dx):W + min(0, dx)] = A[max(0, -dy):H + min(0, -dy), max(0, -dx):W + min(0, -dx)]; return B
        # 안쪽 선: 앞에 있는 다른 부위와 맞닿은 뒤쪽 점을 한 단계 어둡게
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            o, zn, gn = nb(on, dx, dy, False), nb(zz, dx, dy, 0.), nb(g2, dx, dy, -1); e = on & o & (gn != g2) & (zn - zz > 1.5); t2[e] = np.where(zn[e] - zz[e] > 3, 0, 1)
        # 혼자 튀는 점 지우기
        for _ in range(2):
            K = best * 8 + t2; N4 = np.stack([nb(K, dx, dy, -1) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))], -1); alone = on & ~(N4 == K[..., None]).any(-1)
            for y, x in zip(*np.nonzero(alone)):
                v, c = np.unique(N4[y, x][N4[y, x] >= 0], return_counts=True)
                if len(v) and c.max() >= 2: best[y, x], t2[y, x] = divmod(int(v[c.argmax()]), 8)
        out = np.zeros((H, W, 4), np.uint8); out[on, :3] = PAL[best[on], t2[on]]; out[on, 3] = 255
        if outline:
            for dx, dy in ((0, 1), (0, -1), (1, 0), (-1, 0)): o = nb(on, dx, dy, False) & ~on & (out[..., 3] == 0); b = nb(best, dx, dy, 0); out[o, :3] = PAL[b[o], 0]; out[o, 3] = 255
        s.V, s.o, s.z, s.on = V, (ox, oy), zz, on
        for p, c, r in s.px: # 손으로 정한 점(눈 따위): 가리지 않을 때만
            q3 = V @ p; x, y = int(math.floor(q3[0] + ox)), int(math.floor(oy - q3[1]))
            for dx, dy, col in c:
                X, Y = x + dx, y + dy
                if 0 <= X < W and 0 <= Y < H and on[Y, X] and zz[Y, X] < q3[2] + r: out[Y, X, :3] = h(col)
        return out
