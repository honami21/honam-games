"""대나무 골의 물건: 놀이패가 버리고 떠난 산대놀이 마당(일월오봉의 그림판을 세운 산대, 차일, 탈을 건 장대와 줄, 깃대, 도래멍석, 탈궤)과
숯 굽던 이들이 떠난 숯막 터(주저앉은 숯가마, 움막), 쓰러진 대, 이끼 낀 징검돌, 어귀의 나무판. 모두 오래 비어 빛이 바래고 이끼가 앉았다."""
from works import *
from works import hsh, nd, rgb, greyed
from canes import sprout, strew, even
from prowl import tal, FIVE5, HAN, WINE, GEUM, YEON, STRAW as STRAWC
FADE = [[0x24384c, 0x36536b, 0x4d7189, 0x6c8fa0], [0x4a1a18, 0x6e2a23, 0x91402f, 0xad5f47], [0x6b4f1e, 0x8f6d2c, 0xb18d43, 0xccae68], [0x716a5a, 0x948c78, 0xb5ac96, 0xd0c8b2], [0x1a1718, 0x2b2726, 0x3e3936, 0x544d47]]          # 바랜 오방색: 청 적 황 백 흑
TEAL = [0x0f2b30, 0x17404a, 0x215a5f, 0x2f7671, 0x499283, 0x74ad95, 0xa4c8ab]; NAVY = [0x131a30, 0x1b2642, 0x263657, 0x35496c, 0x4b6183]; DUN = [0x5c4326, 0x7a5a33, 0x977444, 0xb18f5c]; WAVE = [0x142a45, 0x1f4163, 0x2f5f86, 0x4f84a6, 0x8fb4c4, 0xdfe6dc]; INKY = [0x0e0d10, 0x17161a, 0x242227]; HEMP = [0x6f6450, 0x877b64, 0xa0937a, 0xb7ab91, 0xccc1a8, 0xddd4be]
COAL = [0x0c0c10, 0x141419, 0x1e1e24, 0x2b2b32, 0x3b3b43]; EARTHY = [0x3b2d22, 0x4d3b2c, 0x614b37, 0x755c43, 0x8a6f52, 0xa08562]
def stamp(v, q, c, yaw=0., roll=0., pitch=0.):
    """다 빚은 작은 모형 q 를 c 자리에 돌려 찍는다(탈 같은 것). yaw 옆으로, roll 갸웃, pitch 숙임(도)"""
    q.finish(); lo, n = np.array(q.lo), np.array(q.n); R = float(np.linalg.norm(np.maximum(np.abs(lo), np.abs(lo + n)))) + 1; p = v.part(c[0] - R, c[0] + R, c[1] - R, c[1] + R, c[2] - R, c[2] + R); x, y, z = p.X - c[0], p.Y - c[1], p.Z - c[2]
    a, b, d = np.radians(yaw), np.radians(roll), np.radians(pitch); x, z = x * np.cos(a) - z * np.sin(a), x * np.sin(a) + z * np.cos(a); x, y = x * np.cos(b) + y * np.sin(b), y * np.cos(b) - x * np.sin(b); y, z = y * np.cos(d) + z * np.sin(d), z * np.cos(d) - y * np.sin(d)
    i, j, k = (np.floor(u - o).astype(int) for u, o in zip((x, y, z), lo)); ok = (i >= 0) & (i < n[0]) & (j >= 0) & (j < n[1]) & (k >= 0) & (k < n[2]); i, j, k = i[ok], j[ok], k[ok]; on = q.on[i, j, k]; m = np.zeros(p.n, bool); m[ok] = on
    p.on |= m; p.c[m] = q.c[i, j, k][on]; p.g[m] = q.g[i, j, k][on]; p.s[m] = q.s[i, j, k][on]; p.kind[m] = 0; return v
def rag(v, x, y, z, L, W, cols, seed=1, sway=0., out=0., a=0.):
    """매달린 헝겊 한 가닥: 끝이 갈라지고 군데군데 해졌다"""
    q = v.part(x - W - abs(sway) - 5, x + W + abs(sway) + 5, y - L - 1, y + 1, z - W - abs(out) - 4, z + W + abs(out) + 4); c, s = np.cos(a), np.sin(a); u, n = (q.X - x) * c - (q.Z - z) * s, (q.X - x) * s + (q.Z - z) * c; t = (y - q.Y) / L; k = np.clip(t, 0, 1); u = u - sway * k ** 1.5 - .9 * np.sin(k * 5 + seed); n = n - out * k ** 1.4 - .9 * np.sin(k * 6.3 + seed * 2.)
    m = (t > 0) & (t < 1 - .24 * hsh(np.floor(u / 1.7 + 40), seed * 1.)) & (np.abs(u) < W * (1 - .15 * k)) & (np.abs(n) < .95) & ~(hsh(np.floor(u / 2.1 + 40), np.floor(t * L / 2.7), seed * 1.) < .13 * k); shade(q, m, cols, .58 + .22 * np.sin(u * 1.1 + 2.4 * np.sin(k * 5 + seed)) - .12 * k + .12 * (q.soft - .5), grain=.05); return m
def cordy(v, a, b, sag, R=1.2, cols=STRAWC, n=18):
    """늘어진 새끼줄. 줄의 높이를 x 로 묻는 함수를 낸다"""
    a, b = np.array(a, float), np.array(b, float); P = [a + (b - a) * i / n - np.array([0, sag * (1 - (2 * i / n - 1) ** 2), 0]) for i in range(n + 1)]
    for p, q in zip(P, P[1:]): w = v.part(min(p[0], q[0]) - R - 2, max(p[0], q[0]) + R + 2, min(p[1], q[1]) - R - 2, max(p[1], q[1]) + R + 2, min(p[2], q[2]) - R - 2, max(p[2], q[2]) + R + 2); m = w.cap(p, q, R); shade(w, m, cols[1:], .46 + .34 * (((w.X + w.Y * 1.4 + w.Z + 300) % 3.8) < 1.5), grain=.06)
    return lambda x: a + (b - a) * (x - a[0]) / (b[0] - a[0]) - np.array([0, sag * (1 - (2 * (x - a[0]) / (b[0] - a[0]) - 1) ** 2), 0])
def aged(v, dim=.34, moss=.20, seed=5): return weather(v, dim, moss, seed, (1.02, .97, .84), .96)
PEAK = ((0, 176, 46, 1.9), (-50, 138, 36, 1.8), (50, 142, 36, 1.8), (-92, 104, 32, 1.7), (92, 108, 32, 1.7))          # 오봉: 가운데, 높이, 반 너비, 봉우리의 둥글기
def sandae():
    """버려진 산대(너비 7m, 높이 6m): 덧마루 위에 일월오봉의 그림판을 겹겹이 세운 무대. 하늘 천은 찢기고 오른쪽 봉우리는 부러져 기댔고, 마루를 뚫고 죽순이 솟았다. 앞 줄에는 탈이 걸려 있다"""
    F = 34; v = Vox((-150, 0, -62), (150, 244, 66), 5); X, Y, Z = v.X, v.Y, v.Z; n1, n2 = noise(v, 6, 21), noise(v, 2, 22); x2, y2 = X[:, :, 0], Y[:, :, 0]; r = np.random.default_rng(4)
    for x in np.arange(-120, 121, 40):
        for z in (-46, 0, 44): stalkwood(v, [(x, 0, z), (x, F - 6, z)], 4.2, x * .1 + z)
    for z in (-46, 0, 44): stalkwood(v, [(-130, F - 7, z), (130, F - 7, z)], 3.6, z * .3)
    hole = np.hypot(X - 66, (Z - 20) * 1.1) < 15 + 3 * n2[:, :1]; floor_ = (np.abs(X) < 128 - 3 * hsh(np.floor((Z + 100) / 10.4), 2.)) & (np.abs(Z) < 52) & (Y > F - 4) & (Y < F) & ~hole; planks(v, floor_, X, Z + 104, 10.4, PLANKC, 3.); [stalk(v, [(s * 126, F - 2, 50), (s * 126, F + 20, 50)], 2.8, 2.8, 9 + s, OLDER, 13.) for s in (-1, 1)]
    def board(h, z, t, cols, tone, thick=3., cut=None):
        """h(x) 높이까지의 그림판 한 장"""
        m2 = (y2 < F + h) & (y2 > F - 2) if cut is None else (y2 < F + h) & (y2 > F - 2) & cut; m = m2[..., None] & (Z > z) & (Z < z + thick); back = m & (Z < z + 1); shade(v, m & ~back, cols, tone[..., None] * np.ones(v.n, np.float32), grain=.05); shade(v, back, TIM, .3 + .3 * hsh(np.floor(X / 9), 3.)); return m2
    # 하늘: 쪽빛 천. 위아래로 물들고 군데군데 찢겼다
    top = 214 - 9 * np.sin((x2 + 118) / 236 * np.pi); sky = (np.abs(x2) < 117) & (y2 > F + 30) & (y2 < top); a, b = n1[:, :, 30], n2[:, :, 40]; torn = (a + .5 * b > 1.55) | (np.hypot((x2 + 30) / 13, (y2 - 196) / 22) < 1 + .25 * b) | ((x2 > 84) & (y2 > 150 - .9 * (x2 - 84) + 8 * b) & (y2 < 196 - 1.1 * (x2 - 84))); w = -49 + 1.6 * np.sin(x2 * .09 + y2 * .03); m = (sky & ~torn)[..., None] & (np.abs(Z - w[..., None]) < 1.05); g = (y2 - F) / 180; shade(v, m, NAVY, (.18 + .62 * (1 - g) + .10 * np.sin(x2 * .09 + y2 * .03 + 1) + .06 * a)[..., None] * np.ones(v.n, np.float32), grain=.06); v.c[m & ((y2 < F + 64 + 10 * np.sin(x2 * .05))[..., None])] = (v.c * .55 + rgb(0xa98b5a) * .45)[m & ((y2 < F + 64 + 10 * np.sin(x2 * .05))[..., None])]
    for x in (-118, -60, 0, 60, 118): pole(v, (x, F - 4, -55), (x + (x > 90) * 6, 224 + 8 * hsh(x * 1.), -55), 3.1, int(x) + 300, OLDER, 17., True, 2.5)
    for y in (F + 58, F + 128, 216): pole(v, (-128, y, -51.5), (126, y + 2, -51.5), 2.3, int(y), OLDER, 19.)
    # 해와 달
    for x, y, R, cols, k in ((-74, 178, 19, [0x9a9686, 0xbab6a2, 0xd6d2bd, 0xece8d4], 1), (72, 186, 20, [0x5e1510, 0x86231a, 0xae3a27, 0xc9583a], 2)):
        d = np.hypot(x2 - x, y2 - y); e = (d < R) & ~((x2 - x > 5) & (y2 - y < -6 - .5 * (x2 - x)) if k == 1 else d > 99); m = e[..., None] & (Z > -45) & (Z < -41.5); shade(v, m, cols, (.60 - .22 * (d > R - 3) + .12 * np.sin(d * .9) + .10 * b)[..., None] * np.ones(v.n, np.float32), grain=.05); shade(v, m & ((d > R - 1.6)[..., None]), GEUM, .5); pole(v, (x, F + 90, -46), (x, y - R + 3, -46), 1.6, k, OLDER, 15.)
    # 다섯 봉우리: 켜켜이 물든 청록에 먹선. 오른쪽 끝의 것은 부러졌다
    for i, (cx, h, w0, p) in sorted(enumerate(PEAK), key=lambda q: q[1][1]):
        d = np.abs(x2 - cx) / w0; H = h * np.clip(1 - d ** p, 0, 1) ** .62 + 3.4 * np.sin(x2 * .42 + i) * (d < .96); cut = y2 < F + 62 + .8 * (x2 - 92) + 3 * b if i == 4 else None; z = -38 + 5.2 * (4 - i); q = (F + H - y2); fold = np.abs(((q * .9 + 13 * d * d + 3.2 * a) / 15.) % 1 - .5) * 2; tone = np.clip(.16 + .60 * fold + .24 * np.clip(1 - q / 46, 0, 1) - .20 * np.clip((F + 42 - y2) / 42, 0, 1) + .05 * b, .02, .98); m2 = board(H, z, 0, TEAL, tone, 3.2, cut); edge = m2 & ((q < 2.4) | (fold < .11)); shade(v, edge[..., None] & (Z > z + 2) & (Z < z + 3.2), INKY, .6); low = m2 & (y2 < F + 26 + 5 * np.sin(x2 * .21 + i)); shade(v, low[..., None] & (Z > z + 1) & (Z < z + 3.2), DUN, (.3 + .5 * fold)[..., None] * np.ones(v.n, np.float32), grain=.06)
    for cx, y0 in ((-27, 108), (27, 112)):          # 두 줄기 폭포
        u = np.abs(x2 - cx - 1.6 * np.sin(y2 * .12)); e = (u < 4.4) & (y2 < F + y0 - 20) & (y2 > F + 8); z = -14.6; m = e[..., None] & (Z > z - 3) & (Z < z + .4); shade(v, m, WAVE[2:], (.55 + .4 * (np.sin(x2 * 2.3 + cx) > .1) - .3 * (u > 3.4))[..., None] * np.ones(v.n, np.float32), grain=.05)
    # 부러져 기댄 봉우리
    q = v.part(70, 148, F - 2, F + 92, -8, 46); u, t = (q.X - 112) * .93 + (q.Y - F - 30) * .36, (q.Y - F - 30) * .93 - (q.X - 112) * .36; zz = 30 - (q.Y - F) * .42; h = 42 * np.clip(1 - np.abs(u / 29) ** 1.8, 0, 1) ** .62; m = (t < h - 6) & (t > -28 + 5 * np.sin(u * .5)) & (np.abs(q.Z - zz) < 1.9) & (q.Y > F); fold = np.abs(((h - t) / 14.) % 1 - .5) * 2; shade(q, m, TEAL, .18 + .6 * fold, grain=.05); shade(q, m & ((h - 6 - t < 2.4) | (fold < .12)), INKY, .6)
    # 소나무 두 그루: 붉은 줄기와 구름 같은 솔
    for s, x0 in ((-1, -104), (1, 116)):
        if s > 0: continue
        for p0, p1, R in (((x0, F), (x0 + 7, F + 34), 3.6), ((x0 + 7, F + 34), (x0 - 3, F + 66), 3.), ((x0 - 3, F + 66), (x0 + 8, F + 96), 2.4), ((x0 + 4, F + 40), (x0 + 26, F + 52), 2.)): dx, dy = p1[0] - p0[0], p1[1] - p0[1]; k = np.clip(((x2 - p0[0]) * dx + (y2 - p0[1]) * dy) / (dx * dx + dy * dy), 0, 1); d = np.hypot(x2 - p0[0] - k * dx, y2 - p0[1] - k * dy); shade(v, (d < R)[..., None] & (Z > -9) & (Z < -5.8), [0x3e1713, 0x5c241b, 0x7b3626, 0x994d35], (.6 - .4 * (d > R - 1) + .2 * (np.floor(y2 / 4) % 2))[..., None] * np.ones(v.n, np.float32), grain=.06)
        for cx, cy, rx, ry in ((x0 + 8, F + 101, 25, 9), (x0 - 12, F + 82, 18, 7.5), (x0 + 27, F + 59, 17, 7), (x0 + 24, F + 84, 15, 6.5)): d = np.hypot((x2 - cx) / rx, (y2 - cy) / ry) + .07 * np.sin(x2 * .8); e = d < 1; shade(v, e[..., None] & (Z > -10) & (Z < -5), TEAL[:5], (.62 - .44 * (d > .84) + .18 * (((x2 * .5 + y2) % 5) < 1.6))[..., None] * np.ones(v.n, np.float32), grain=.06)
    # 물결판
    for j, (z, h0, ph) in enumerate(((-3, 21, 0.), (3.4, 14, 13.))):
        u = (x2 + ph + 300) % 26 - 13; d = np.hypot(u, (y2 - F - h0 + 13)); H = (d < 13.4) | (y2 < F + h0 - 8); cut = ~((x2 > 30) & (x2 < 52) & (y2 > F + 5 + 2 * b)) & (np.abs(x2) < 124); ringed = np.floor(d / 3.1) % 2; m2 = H & (y2 > F - 1) & (y2 < F + h0 + 1) & cut; shade(v, m2[..., None] & (Z > z) & (Z < z + 2.6), WAVE, (.28 + .30 * ringed + .30 * (d > 11.4) * (d < 13.4))[..., None] * np.ones(v.n, np.float32), grain=.05)
    for i in range(24): x = -126 + i * 11; rag(v, x + 5, F - 3, 53.5, 13 + 6 * hsh(i * 1., 7.), 5.2, FADE[(i * 2) % 5], i, 0, .6)          # 마루 앞의 휘장
    # 앞 줄: 대 기둥 둘 사이의 새끼줄에 탈과 오방색 헝겊
    for s in (-1, 1): pole(v, (s * 136, 0, 56), (s * 138, 158 + s * 5, 54), 4., 40 + s, OLDER, 16., True, 3.); [rag(v, s * 138, 158 + s * 5 - 3, 57, 44 + 8 * i, 3.4, FADE[(i + s) % 5], i + 7, s * (5 + 6 * i), 3.) for i in range(3)]
    L = cordy(v, (-137, 142, 55), (137, 150, 55), 20, 1.5)
    for i, (x, k, s) in enumerate(((-96, 'yang', 9.6), (-49, 'om', 9.2), (-3, 'mal', 10.4), (46, 'gak', 9.2), (92, 'yang', 9.))): p = L(x); v.put(v.cap(p, p - np.array([0, 9, 0]), .8), STRAWC[1:]); stamp(v, tal(kind=k, s=s, seed=11 + i, chip=(0, 1, 0, 0, -1)[i], cord=False), (x, p[1] - 9 - s * 1.2, 55), r.uniform(-16, 16), r.uniform(-9, 9), 4)
    for i, x in enumerate((-120, -73, -27, 22, 69, 117)): p = L(x); rag(v, x, p[1], 55, 26 + 10 * hsh(i * 1., 3.), 3.2, FADE[i % 5], i + 30, r.uniform(-4, 4), 2.); rag(v, x + 7, p[1], 55, 18 + 8 * hsh(i * 1., 4.), 2.8, FADE[(i + 2) % 5], i + 40, r.uniform(-4, 4), -1.)
    aged(v, .30, .24, 31); [sprout(v, x, z, R, h, 50 + i, l) for i, (x, z, R, h, l) in enumerate(((62, 17, 9, 82, (.05, 0)), (74, 27, 6.5, 58, (.10, .04)), (55, 30, 5.5, 50, (-.06, .05))))]; return v
def chail():
    """주저앉은 차일: 대 기둥 셋에 걸린 삼베 지붕. 한쪽 기둥이 부러져 모서리가 땅에 끌린다"""
    W, D = 88, 58; v = Vox((-104, 0, -74), (118, 138, 84), 6); X, Y, Z = v.X, v.Y, v.Z; n1, n2 = noise(v, 7, 3), noise(v, 2.2, 4); hs = {(-1, -1): 104, (-1, 1): 122, (1, -1): 108, (1, 1): 14}
    for (sx, sz), h in hs.items():
        if h > 50: pole(v, (sx * W, 0, sz * D), (sx * W, h + 12, sz * D), 3.6, 5 + sx + 3 * sz, OLDER, 16., True, 2.8); lash(v, sx * W, h - 1, sz * D, 4.4, 'y', 2.6)
        else: pole(v, (sx * W, 0, sz * D), (sx * W + 3, 37, sz * D + 1), 3.6, 8, OLDER, 16., True, 3.4); pole(v, (sx * W + 15, 2, sz * D + 18), (sx * W - 62, 9, sz * D + 7), 3.4, 11, OLDER, 16., True, 2.8)
    u, w = np.clip((X[:, 0] + W) / (2 * W), 0, 1), np.clip((Z[:, 0] + D) / (2 * D), 0, 1); h = (1 - u) * ((1 - w) * 104 + w * 122) + u * ((1 - w) * 108 + w * 14); sag = 17 * np.clip(np.sin(np.pi * u), 0, 1) ** .8 * np.sin(np.pi * w) ** .8; fall = np.clip(u + w - 1.25, 0, 1); y0 = np.maximum(h - sag + 2.0 * np.sin(u * 19 + w * 7) * np.sin(np.pi * u), 2.); inside = (np.abs(X[:, 0]) < W + 4) & (np.abs(Z[:, 0]) < D + 4); a, b = n1[:, 60], n2[:, 60]; hole = (np.hypot((u - .36) / .09, (w - .55) / .14) < 1 + .3 * b) | (np.hypot((u - .70) / .06, (w - .30) / .10) < 1 + .3 * b) | (a + .6 * b > 2.0); dy = np.abs(np.gradient(y0, axis=0)) + np.abs(np.gradient(y0, axis=1)); m = (inside & ~hole)[:, None] & (np.abs(Y - y0[:, None]) < (.95 + .55 * dy)[:, None]); rim = np.minimum(W + 4 - np.abs(X[:, 0]), D + 4 - np.abs(Z[:, 0])); tone = .55 + .16 * np.sin(u * 19 + w * 7) + .09 * a + .05 * b - .24 * np.clip(1 - y0 / 40, 0, 1); one = np.ones(v.n, np.float32); shade(v, m, HEMP, tone[:, None] * one, grain=.06); shade(v, m & ((rim < 13) & (rim > 4))[:, None], FADE[0], tone[:, None] * one, grain=.06); shade(v, m & (rim < 4)[:, None], FADE[1], tone[:, None] * one, grain=.06); seam = (np.abs((X[:, 0] + 200) % 29 - 14.5) < .6)[:, None] & m; v.c[seam] *= .82
    for i in range(15):          # 처마에 달린 술
        x = -W + i * 12.6; k = np.clip((x + W) / (2 * W), 0, 1); y = 122 * (1 - k) + 14 * k; y > 40 and rag(v, x, y - 1, D + 4, 12 + 5 * hsh(i * 1., 2.), 4.6, FADE[(i * 3) % 5], i, 0, .5)
    for a, b in (((-W, 112, D), (-W - 13, 2, D + 22)), ((-W, 98, -D), (-W - 13, 2, -D - 12)), ((W, 102, -D), (W + 15, 2, -D - 12))): cordy(v, a, b, 2, .9, n=10) if abs(a[0] - b[0]) > 1 else None
    return aged(v, .26, .16, 8)
def maskpole(k):
    """탈을 건 기운 장대"""
    v = Vox((-46, 0, -18), (46, 168, 24), 5 + k); r = np.random.default_rng(3 + k); s = (-1) ** k; x = lambda y: s * 9 * (y / 150) ** 1.6; stalk(v, [(x(y), y, -2) for y in np.linspace(0, 158, 9)], 3.9, 2.8, 20 + k, OLDER, 16., True, 0., False); q = [(0, 0, 0, 9, 5), (8, 0, 6, 6, 4), (-7, 0, 5, 7, 4), (3, 0, -8, 7, 4)]; [mossy(v, v.ell(a[:3], (a[3], a[4], a[3]), 2.6) & ~v.on, 7 + i + k, .5) for i, a in enumerate(q)]
    for i, y in enumerate((92, 134)): c = x(y); t = (3 - 8 * i) * s; pole(v, (c - 31 + 4 * i, y - t, 1), (c + 31 - 4 * i, y + t, 1), 2.1, 30 + i + k, OLDER, 15.); lash(v, c, y, -1, 4.6, 'y', 2.4)
    for i, (dx, y, kind, z) in enumerate((((-22, 92, 'mal', 10.4), (20, 92, 'gak', 9.6), (-1, 134, 'om', 9.6)), ((-20, 92, 'yang', 10.), (21, 92, 'mal', 9.4), (2, 134, 'gak', 9.4)))[k]): c = x(y) + dx; v.put(v.cap((c, y, 3), (c, y - 9, 5), .8), STRAWC[1:]); stamp(v, tal(kind, z, 31 + i + 5 * k, (0, 1, 0)[i] * s, cord=False), (c, y - 9 - z * 1.15, 5), r.uniform(-18, 18), r.uniform(-12, 12), 5)
    for i, (dx, y) in enumerate(((-30, 92), (30, 92), (-25, 134), (25, 134), (-27, 134), (28, 92))): rag(v, x(y) + dx, y, 1.5, r.uniform(24, 44), 2.9, FADE[(i * 2 + k) % 5], i + 9 * k, r.uniform(-7, 7), r.uniform(0, 4))
    return aged(v, .24, .14, 11 + k)
def maskline():
    """대 기둥 사이의 줄에 걸린 탈과 헝겊(4.4m)"""
    v = Vox((-98, 0, -16), (98, 118, 22), 8); r = np.random.default_rng(12)
    for s in (-1, 1): pole(v, (s * 88, 0, 0), (s * 90, 106 + 3 * s, -2), 3.6, 6 + s, OLDER, 16., True, 2.8); lash(v, s * 90, 96, -2, 4.4, 'y', 2.6); [mossy(v, v.ell((s * 88 + a, 0, b), (c, 4.6, c), 2.6) & ~v.on, 9 + s + i, .5) for i, (a, b, c) in enumerate(((5, 4, 6), (-6, 3, 6), (0, -6, 7)))]
    L = cordy(v, (-90, 97, -1), (90, 99, -1), 17, 1.4)
    for i, (x, k, s) in enumerate(((-56, 'gak', 9.2), (-12, 'yang', 10.), (38, 'mal', 10.4))): p = L(x); v.put(v.cap(p, p - np.array([0, 7, -2]), .8), STRAWC[1:]); stamp(v, tal(k, s, 61 + i, (1, 0, 0)[i], cord=False), (x, p[1] - 7 - s * 1.15, 2), r.uniform(-20, 20), r.uniform(-12, 12), 4)
    for i, x in enumerate((-78, -70, -33, -30, 12, 15, 62, 66, 79)): p = L(x); rag(v, x, p[1], -1, r.uniform(20, 42), 2.9, FADE[i % 5], i + 3, r.uniform(-5, 5), r.uniform(-2, 3))
    return aged(v, .24, .14, 14)
def banner(k):
    """해진 오방 깃대(4.7m): 대 끝에 마른 댓잎, 아래로 길게 찢긴 기폭"""
    v = Vox((-12, 0, -12), (54, 196, 14), 6 + k); x = .8 * np.sin(v.Y * .017 + k); cols = FADE[(1, 0, 2)[k]]; stalk(v, [(.8 * np.sin(y * .017 + k), y, 0) for y in np.linspace(0, 186, 9)], 3.3, 1.8, 50 + k, OLDER, 17., True, 0., False); [mossy(v, v.ell((a, 0, b), (c, 4.6, c), 2.6) & ~v.on, 9 + k + i, .5) for i, (a, b, c) in enumerate(((5, 4, 6), (-6, 3, 5), (0, -6, 6)))]
    u, n2 = v.X - 3, noise(v, 2.4, 6 + k); w = v.Z - 2.4 * np.sin(v.X * .14 + v.Y * .035 + k) * np.clip(v.X / 24, 0, 1); drop_ = 96 + 20 * hsh(np.floor(u / 3.4 + 10), k * 1.) + .9 * np.abs(u - 20); hole = (np.hypot((u - 29) / 6, (v.Y - 126) / 9) < 1 + .2 * n2) | (n2 > 2.15); wave = .56 + .24 * np.cos(v.X * .14 + v.Y * .035 + k); cloth = (np.abs(w) < .95) & (u > 0) & (u < 41) & (v.Y < 176 - .05 * u) & (v.Y > drop_) & ~hole; shade(v, cloth, cols, wave, grain=.05); edge = cloth & ((u > 35.5) | (u < 3.4) | (v.Y > 169)); shade(v, edge, FADE[4], wave, grain=.05); d, a = np.hypot(u - 19.5, v.Y - 148), np.arctan2(u - 19.5, v.Y - 148)
    for i in range(3): shade(v, cloth & (d < 11.5) & (((a + d * .10 - i * 2.0944) % 6.28318) < 2.0944), FADE[(1, 0, 2)[i]] if i != (0, 1, 2)[k] else FADE[3], wave, grain=.04)
    shade(v, cloth & (np.abs(d - 12.2) < .9), FADE[4], .5); [lash(v, 0, y, 0, 3.4, 'y', 1.8) for y in (172, 148, 124)]; r = np.random.default_rng(k)
    for i in range(9): a = r.random() * 6.28; L = r.uniform(8, 15); v.clay(v.cap((0, 184, 0), (np.sin(a) * L * .6, 184 + L * .55, np.cos(a) * L * .6), 1.1, .7), (OLDER, DRYCANE)[i % 2], bias=.05)
    return aged(v, .18, .10, 17 + k)
def daemat():
    """마당 한가운데의 도래멍석(지름 5.4m): 짚을 돌려 엮은 둥근 멍석. 가장자리가 풀리고 이끼가 앉았다"""
    R = 108; v = Vox((-R - 6, 0, -R - 6), (R + 6, 3, R + 6), 4); d, a = np.hypot(v.X, v.Z), np.arctan2(v.X, v.Z); n1, n2 = noise(v, 6, 2), noise(v, 1.8, 3); e = R - 4 * hsh(np.floor(a * 26), 2.) - 9 * np.clip(n1 - 1.0, 0, 1); m = (d < e) & (v.Y < 2) & ~((n1 + .4 * n2 > 1.75) & (d > 30)); k = np.floor((d + a / 6.28318 * 4.4) / 4.4); t = (a * np.maximum(k, 1) * 4.4 / 5.2 + hsh(k) * 9); shade(v, m, STRAWC, .44 + .20 * (hsh(k, np.floor(t)) - .5) + .17 * ((t % 1) < .5) - .16 * (((d + a / 6.28318 * 4.4) % 4.4) < 1.1) + .05 * n1, grain=.05)
    for q, w0, c in ((34, 5, FADE[1]), (66, 7, FADE[4]), (72.4, 1.7, FADE[1])): shade(v, m & (np.abs(d - q) < w0) & (v.soft > .24), c, .48 + .18 * ((t % 1) < .5) + .06 * n2, grain=.06)
    return aged(v, .22, .18, 9)
def talgwe():
    """뚜껑이 열린 탈궤와 쏟아진 탈. 탈은 칸이 어긋나지 않게 곧게 세우거나 반듯이 눕힌다"""
    v = Vox((-46, 0, -30), (48, 64, 48), 6); W, D, H = 27, 16, 25; box = (np.abs(v.X) < W) & (np.abs(v.Z) < D) & (v.Y < H); planks(v, box, v.X, v.Y + 100, 8.4, PLANKC, 2.); v.cut((np.abs(v.X) < W - 2.6) & (np.abs(v.Z) < D - 2.6) & (v.Y > 3) & (v.Y < H + 1)); shade(v, (np.abs(v.X) < W - 2.6) & (np.abs(v.Z) < D - 2.6) & (v.Y > 2) & (v.Y < 15), FADE[1], .4 + .3 * v.soft); q = (v.Y - H) * .94 + (v.Z + D) * .34; p = (v.Z + D) * .94 - (v.Y - H) * .34 + 1.; lid = (np.abs(v.X) < W + 1) & (q > 0) & (q < 2 * D + 1) & (np.abs(p) < 1.7); planks(v, lid, v.X, q + 100, 8.4, PLANKC, 5.)
    for x in (-W + 4, W - 4): shade(v, (np.abs(v.X - x) < 1.6) & (np.abs(v.Z) < D + .8) & (v.Y < H) & (v.Z > D - 2), BRASS, .45); shade(v, (np.abs(v.X - x) < 1.6) & (q > 0) & (q < 2 * D + 1) & (np.abs(p - 1.9) < .7), BRASS, .45)
    v.put(v.ell((0, H - 6, D), (3.2, 3.2, 1.6)), BRASS[1:]); [stamp(v, tal(k, s_, 71 + i, c, cord=False), at_, yaw, 0, pitch) for i, (k, s_, c, at_, yaw, pitch) in enumerate((('mal', 9.4, 0, (-11, H + 3, 1), 0, 0), ('yang', 9., 0, (12, H + 1, 2), 0, 0), ('gak', 9.2, 1, (29, 2, 32), 0, -90), ('om', 9., 0, (-34, 10, 24), 0, 0)))]; rag(v, 1, H + 1, D + 1, 20, 4, FADE[0], 3, 3, 3); rag(v, 23, H + 1, D + 1, 15, 3.4, FADE[2], 5, -2, 2); return aged(v, .18, .12, 21)
def sutgama():
    """주저앉은 숯가마(너비 4.4m): 앞은 돌을 쌓아 홍예 아가리를 내고, 뒤는 흙을 둥글게 덮은 가마. 오른쪽 등이 무너져 그을린 속이 드러났다"""
    v = Vox((-102, 0, -96), (102, 112, 92), 7); X, Y, Z = v.X, v.Y, v.Z; n1, n2 = noise(v, 8, 5), noise(v, 2.2, 6); zc = Z + 12; d = np.hypot(X, zc * 1.05); prof = lambda R, H: (d / R) ** 2.4 + (np.maximum(Y, 0) / H) ** 2.4; e = np.where(Y < 30, np.abs(X), np.hypot(X, Y - 30)); mouth = (e < 17) & (Z > 10)
    outer = prof(80 + 2.2 * n1, 82 + 2 * n1) < 1; inner = prof(63, 64) < 1; fell = np.hypot((X - 46) / 40, (Z + 40) / 34) + .10 * n2 < np.clip((Y - 20 - 7 * n1) / 26, 0, 1.); body = outer & ~inner & ~fell & ~mouth; tone = .44 + .10 * n1 + .05 * n2 + .20 * (Y / 80 - .5); shade(v, body, EARTHY, tone, grain=.05); crack = body & (np.abs(n1 + .4 * n2 - .2) < .06); v.c[crack] *= .62; black = body & nd.binary_dilation(inner, iterations=4); shade(v, black, COAL, .5 + .15 * n2)
    # 앞의 돌벽과 홍예
    face = 63 + 3.4 * (1 - np.clip(Y / 76, 0, 1)); out = Z - face; top = 74 - .0125 * X ** 2 + 2.6 * n1; wall = (np.abs(X) < 70) & (Y < top) & (Z > 26) & (Z < face) & ~mouth & ~inner; shade(v, wall & ~v.on, EARTHY, tone - .1, grain=.05); k = (np.abs(X) < 70) & (Y < top) & (out < 2) & (out > -6) & (e > 27); rubble(v, k, X, Y, out, 13, (24., 14.), moss=.34, lo=.05, hi=.74); a = np.arctan2(X, Y - 30); ring_ = (e < 28) & (e >= 17) & (out < 3.4) & (out > -9) & (Y < 62); i = np.where(Y < 30, np.floor(Y / 10.) + 50 * np.sign(X), np.floor(a / .36)); f = np.where(Y < 30, (Y / 10.) % 1, (a / .36) % 1); shade(v, ring_, GREYS[1:6], .30 + .34 * hsh(i, 2.) - .4 * (f < .10) - .2 * (e < 18.4), grain=.05); w = np.clip(1 - (e - 17) / 32, 0, 1) * np.clip((Y - 16) / 34, 0, 1) * (.85 + .2 * n1); q = v.on & (Z > 50) & (e > 16); v.c[q] = (v.c * (1 - .72 * np.clip(w, 0, 1))[..., None])[q]
    bed = (d < 62) & (Y < 3.4 + .8 * n2) & (np.abs(X) < 62); shade(v, bed & ~v.on, COAL, .34 + .15 * n2, grain=.1); spill = (np.hypot(X / 21, (Z - 68) / 17) < 1 + .2 * n2) & (Y < 2.8 - .09 * np.abs(Z - 68) + .5 * n2) & ~v.on; shade(v, spill, COAL, .3 + .16 * n2, grain=.1); r = np.random.default_rng(3)
    # 뒤쪽의 흙 굴뚝, 무너진 흙덩이, 숯
    for j in range(5): cx, cy = -38 - j * .9, 66 + j * 9; d1 = np.hypot(X - cx, Z + 52); m = (d1 < 11.5 - .5 * j) & (d1 > 7.4) & (Y > cy - 3 - 24 * (j == 0)) & (Y < cy + 8 - (j == 4) * (3 + 3 * n2)); shade(v, m & ~v.on, EARTHY[1:], .36 + .30 * hsh(j * 1.) + .06 * n2 - .3 * ((Y - cy) < -1.6), grain=.05)
    for i in range(13): t = r.uniform(0, 6.28); q = r.uniform(.2, 1.) ** .5; x, z = 62 + np.sin(t) * q * 34, -50 + np.cos(t) * q * 34; s = r.uniform(4, 9.5); p = v.part(x - s - 3, x + s + 3, 0, s * 1.5 + 3, z - s - 3, z + s + 3); g = p.ell((x, s * .5, z), (s, s * .72, s * .86), 2.8) & ~p.on; shade(p, g, EARTHY if i % 3 else GREYS[2:7], .46 + .3 * ((p.Y / s) - .5), grain=.05)
    for i in range(15): x, z, t = (r.uniform(-17, 17), r.uniform(54, 80), 0) if i < 8 else (r.uniform(-36, 30), r.uniform(-36, 24), 0); t = r.random() * 6.28; L = r.uniform(5, 9); p = v.part(x - 15, x + 15, 1, 12, z - 15, z + 15); p.clay(p.cap((x - np.cos(t) * L, 4.2, z - np.sin(t) * L), (x + np.cos(t) * L, 5.6, z + np.sin(t) * L), 2.6), COAL, bias=-.04, blot=.1, gloss=.2)
    return tidy(aged(v, .10, .33, 24))
def tidy(v, n=26):
    """떨어져 떠 있는 부스러기를 치운다"""
    lab, k = nd.label(v.on, structure=np.ones((3, 3, 3))); size = np.bincount(lab.ravel()); v.cut(v.on & (size[lab] < n)); return v
def umak():
    """숯쟁이의 움막(3.4m): 서까래에 이엉을 덮은 세모 움집. 오른쪽이 주저앉아 뼈대가 드러났다"""
    L, W, H = 64, 52, 88; v = Vox((-76, 0, -68), (80, 104, 70), 8); X, Y, Z = v.X, v.Y, v.Z; n1, n2 = noise(v, 6, 7), noise(v, 2, 8); sag = np.clip((Z * 0 + X - 18) / 50, 0, 1) ** 1.3; top = H - 30 * sag; stalkwood(v, [(-70, H + 1, 0), (22, H - 3, 0)], 3.6, 2.); stalkwood(v, [(20, H - 4, 0), (72, 34, 8)], 3.4, 4.)
    for x in np.arange(-60, 62, 15): h = H - 30 * np.clip((x - 18) / 50, 0, 1) ** 1.3; [stalkwood(v, [(x, 0, s * W), (x + s * 2, h + 7, -s * 5)], 2.5, x + s) for s in (-1, 1)]
    for s in (-1, 1):
        u = (s * Z) / W; e = Y - top * (1 - u); m = (np.abs(X) < L - 2 + 3 * n2) & (u > -.02) & (u < 1.06) & (e > 1.) & (e < 8.5 + 1.2 * n2) & (Y > .5); gone = (X > 24 + 9 * n1) & (Y > 20 + 16 * n1) & (s > 0) | (X > 44 + 6 * n1) & (Y > 34); m &= ~gone; q = np.hypot(Y - 0, s * Z - W); row = np.floor(q / 17 + .25 * hsh(np.floor(X / 5))); f = (q / 17) % 1; shade(v, m, ROOFC, .36 + .30 * hsh(np.floor(X / 1.6), row) + .16 * f - .20 * (f < .10) + .05 * n1, grain=.06)
        for y in (26, 54): stalkwood(v, [(-L, y, s * (W * (1 - y / H) + 8.6)), (26 + 8 * s, y - 1, s * (W * (1 - y / H) + 8.6))], 1.6, y * 1. + s)
    dark = (X > -L + 4) & (X < -L + 7) & (np.abs(Z) < W * (1 - Y / (H - 6)) - 2); door = dark & (np.abs(Z) < 15) & (Y < 46 - .6 * np.abs(Z)); weave(v, dark & ~door, Z + 200, Y, 4., DRYCANE, 4., lo=.1, hi=.55); inside = (X > -L + 7) & (X < 26) & (np.abs(Z) < W * (1 - Y / (H - 8)) - 3); shade(v, inside & (X < -L + 9), INKY, .3 + 0 * Y); straw_ = (np.abs(X + 72) < 9 + 3 * n2) & (np.abs(Z) < 24) & (Y < 2); shade(v, straw_, ROOFC[2:], .4 + .3 * v.soft, grain=.2); return tidy(aged(v, .22, .34, 27), 60)
def fallcane(k):
    """쓰러져 얽힌 왕대(5m): 꺾인 자리가 쪼개지고 마른 가지와 이끼가 덮였다"""
    v = Vox((-112, 0, -48), (112, 74, 50), 9 + k); r = np.random.default_rng(13 + 5 * k)
    def snap(p, d, R, n=9):
        """쪼개진 끝"""
        p, d = np.array(p, float), np.array(d, float); d /= np.linalg.norm(d); a = np.cross(d, (0, 1, 0)); a /= np.linalg.norm(a) or 1; b = np.cross(d, a); q = v.part(p[0] - 18, p[0] + 18, max(0, p[1] - 18), p[1] + 18, p[2] - 18, p[2] + 18)
        for i in range(n): t = i * 6.283 / n + r.random(); o = (a * np.cos(t) + b * np.sin(t)) * R * .78; e = p + o * 1.3 + d * r.uniform(4, 14); e[1] = max(e[1], 1.5); q.put(q.cap(p + o - d * 2, e, 1.1, .6), DRYCANE[2:])
    S = [([(-102, 4.2, -12), (0, 4.6, -2), (98, 5, 12)], 4.8, OLDER, 1), ([(-88, 4, 20), (10, 4.4, 9), (102, 4, -7)], 4.4, DRYCANE, 1), ([(-72, 12, -33), (4, 13.5, 4), (80, 12, 38)], 5.2, GREEN if k else OLDER, 1), ([(-106, 3.6, 31), (-34, 34, 15)], 4.6, OLDER, 2), ([(-31, 35, 14), (40, 6, -18), (72, 4, -32)], 4.5, OLDER, 3), ([(30, 3.4, 30), (74, 3.6, 22)], 3.9, DRYCANE, 3)]
    for i, (P, R, c, ends) in enumerate(S):
        P = [(x * (1, -1)[k], y, z) for x, y, z in P]; stalk(v, P, R, R * .76, 40 + i + 9 * k, c, r.uniform(15, 20), True, r.random() * 9, True); A, B = np.array(P[0], float), np.array(P[-1], float); ends & 1 and snap(B, B - np.array(P[-2], float), R * .76); ends & 2 and snap(A if i != 3 else B, (A - B) if i != 3 else (B - A), R)
    for i in range(13): x, z = r.uniform(-84, 84), r.uniform(-24, 24); t = r.random() * 6.28; y = r.uniform(5, 12); L = r.uniform(10, 20); e = (x + np.cos(t) * L, y + r.uniform(4, 13), z + np.sin(t) * L); v.clay(v.cap((x, y, z), e, .95, .6), OLDER[1:], bias=.05); [v.put(v.ell((e[0] + r.uniform(-4, 4), e[1] + r.uniform(-4, 1), e[2] + r.uniform(-4, 4)), (r.uniform(2, 4), .8, r.uniform(1, 2))), FALLEN[j % 2:], up=.1) for j in range(3)]
    v.finish(); n1, n2 = noise(v, 5, 31 + k), noise(v, 1.8, 32 + k); top = v.on & ~np.pad(v.on, ((0, 0), (0, 1), (0, 0)))[:, 1:]; shade(v, top & (.8 * n1 + .5 * n2 > .55), MOSSY, .44 + .15 * n2, grain=.18); low = v.on & (v.Y < 3); v.c[low] *= .7; return tidy(v, 9)
def gcross():
    """이끼 낀 징검돌(길이 5m). 길은 z 축"""
    v = Vox((-44, -34, -106), (44, 5, 106), 12); r = np.random.default_rng(6)
    for i, z in enumerate(np.linspace(-91, 91, 7)): x, w, d = 6 * (-1) ** i + r.uniform(-2, 2), r.uniform(24, 30), r.uniform(12.2, 13.6); p = v.part(x - w - 6, x + w + 6, -34, 5, z - d - 4, z + d + 4); n = noise(p, 3, 60 + i); t = p.Y; m = (np.abs((p.X - x) / w) ** 2.7 + np.abs((p.Z - z) / d) ** 2.7 + n * .05 < 1 - .10 * np.clip(t - 0, 0, 9)) & (t < 1.6 + .5 * n); mossy(p, m, 70 + i, .30); wet = m & (t < -6); p.c[wet] *= .62
    return v
def signpost(name='대나무골', gap=3, helm=False):
    """어귀의 나무판: 굵은 대 기둥 둘에 걸친 판에 이름을 새겼다(gap 번째 글자 앞을 띈다). 깨진 탈 하나가 걸려 있다. helm 이면 탈 대신 녹슨 투구와 부러진 창"""
    import guard; v = Vox((-62, 0, -14), (62, 106, 18), 5); [pole(v, (s * 45, 0, 0), (s * 44, 84 + 9 * s, -1), 4.2, 7 + s, OLDER, 15., True, 3.6) for s in (-1, 1)]; [mossy(v, v.ell((s * 45 + a, 0, b), (c, 5, c), 2.6) & ~v.on, 9 + s + i, .5) for s in (-1, 1) for i, (a, b, c) in enumerate(((6, 5, 7), (-6, 4, 6), (1, -7, 7)))]
    y0 = 47; tilt = lambda X: y0 + np.round(.035 * X); m = (np.abs(v.X) < 55 + 1.6 * hsh(np.floor(v.Y / 3), 2.)) & (np.abs(v.Y - tilt(v.X)) < 14) & (v.Z > 3) & (v.Z < 8); planks(v, m, v.X, v.Y + 100 - .035 * v.X, 9.4, PLANKC, 4.); [lash(v, s * 44.5, tilt(s * 44.5), 2, 6.4, 'y', 4.) for s in (-1, 1)]
    u, w = np.floor(v.X + 35).astype(int), np.floor(v.Y - tilt(v.X) + 8).astype(int)
    for i, ch in enumerate(name):
        g = guard.glyph(ch)[::-1]; b = np.pad(g, ((0, 0), (1, 1))); g = g | b[:, :16] & ~b[:, 2:]; x0 = i * 17 + (3 if i >= gap else 0); ok = (u >= x0) & (u < x0 + 16) & (w >= 0) & (w < 16); ink = np.zeros(v.n, bool); ink[ok] = g[w[ok], u[ok] - x0]; shade(v, ink & m & (v.Z > 6), [0xb8ab86, 0xcfc299, 0xe4d9b4], .5 + .2 * (v.soft - .5))
    if helm: q = v.part(28, 62, 88, 106, -14, 18); a, b = q.X - 44, q.Z + 1; h = np.hypot(a, b); H = (q.Y - 90) / 13.; t = np.arctan2(a, b); m = (h < 10.6 * np.sqrt(np.clip(1 - H ** 2, 0, 1)) + .4) & (H > 0) | (h < 13.2) & (np.abs(q.Y - 90) < 1.2); shade(q, m & (q.Y > 88.8), [0x1c2125, 0x2e353a, 0x454e52, 0x616b6c, 0x828b89], .46 + .22 * (-a / 11) - .16 * ((((t / 6.283 + 1) * 10) % 1) < .16), grain=.06); shade(q, m & (q.soft > .58), [0x2f2321, 0x49322a, 0x664434, 0x835b43], .55)
    else: stamp(v, tal('gak', 9., 83, 1, cord=True), (44, 82, 6), 0, 9, 0)
    rag(v, -45, 75, 4, 38, 3., FADE[1], 3, -5, 3); rag(v, -40, 76, 4, 28, 2.8, FADE[2], 4, 3, 3); rag(v, 40, 91, 3, 20, 2.6, FADE[0], 6, 4, 2); return aged(v, .12, .18, 33)
def chorong():
    """마당 둘레의 바랜 청사초롱: 휜 대 끝에 달렸다. 안에 흰 도깨비불이 들었다"""
    v = Vox((-12, 0, -13), (44, 124, 13), 4); stalk(v, [(0, 0, 0), (0, 74, 0), (4, 100, 0), (15, 113, 0), (27, 114, 0), (33, 110, 0)], 3.1, 1.6, 8, OLDER, 15., True, 0., False); [mossy(v, v.ell((x, 0, z), (R, R * .8, R), 2.6) & ~v.on, 7 + i, .5) for i, (x, z, R) in enumerate(((6, 3, 5.5), (-5, 5, 5), (-4, -6, 5.5), (5, -6, 4.5)))]; cx, y0 = 31, 72; X, Y, Z = v.X - cx, v.Y, v.Z; v.put(v.cap((cx, 111, 0), (cx, 99, 0), .8), CORD[2:]); d6 = np.maximum(np.abs(X) * .5 + np.abs(Z) * .866, np.abs(X)); n2 = noise(v, 2, 5)
    w = np.interp(Y, [y0, y0 + 2, y0 + 12, y0 + 24, y0 + 26], [7.2, 8.4, 9., 8.4, 7.2]); m = (d6 < w) & (Y > y0) & (Y < y0 + 26); hole = (np.hypot(X - 3, (Y - y0 - 15) * .8) < 4.4 + n2) & (Z > 0); skin = m & ~hole; red = Y > y0 + 13; shade(v, skin & red, [0x8c2f28, 0xb04a3a, 0xcb6b54], .55 + .12 * n2, glow=.34); shade(v, skin & ~red, [0x2f5378, 0x46719a, 0x6d97b6], .55 + .12 * n2, glow=.34); v.cut(hole & (d6 > 4.6)); shade(v, m & hole & (d6 <= 4.6), [0xcfdcec, 0xe9f1fb, 0xffffff], .7, glow=.95); rib = m & ~hole & (np.abs(d6 - w) < 1.3) & ((np.abs((np.arctan2(X, Z) / 1.0472 + .5) % 1 - .5) < .10)); shade(v, rib, TIM, .3)
    for y, r_ in ((y0 - 1.6, 8.6), (y0 + 25.4, 8.6), (y0 + 12.4, 9.8)): shade(v, (d6 < r_) & (d6 > r_ - 3.4 * (y != y0 - 1.6)) & (Y > y) & (Y < y + 2.2), TIM, .42)
    shade(v, (d6 < 5 - (Y - y0 - 27)) & (Y > y0 + 27) & (Y < y0 + 31), TIM, .5); [rag(v, cx + a, y0 - 1, b, 14, 1.8, FADE[c], c, 0, 0) for a, b, c in ((-3, 2, 1), (2, 3, 0), (0, -3, 2))]; return v
def olddrum():
    """가죽이 찢긴 큰북"""
    from crop import drum; v = drum(); y0 = 54; d = np.hypot(v.X + 5, (v.Y - y0 + 3) * 1.2); rip = (d < 11 + 3.5 * np.sin(np.arctan2(v.X + 5, v.Y - y0 + 3) * 5)) & (v.Z > 15.6); v.finish(); v.cut(rip); shade(v, (d < 15) & (v.Z > 13.6) & (v.Z < 15.7) & v.on, INKY, .3); return aged(v, .36, .34, 41)
NAMES = ('sandae', 'chail', 'maskpole_a', 'maskpole_b', 'maskline', 'banner_a', 'banner_b', 'banner_c', 'daemat', 'talgwe', 'sutgama', 'umak', 'fallcane_a', 'fallcane_b', 'gcross', 'signpost', 'chorong', 'olddrum')
maskpole_a, maskpole_b = (lambda: maskpole(0)), (lambda: maskpole(1)); banner_a, banner_b, banner_c = ((lambda k=k: banner(k)) for k in range(3)); fallcane_a, fallcane_b = (lambda: fallcane(0)), (lambda: fallcane(1))
ALL = {n: (globals()[n], .025) for n in NAMES}
HIGH = {'gcross'}; TINT = {}; SHADY = {}
FAR = {n: 0 if n in ('daemat',) else 2 if n in ('sandae', 'chail', 'sutgama', 'umak', 'maskpole_a', 'maskpole_b', 'maskline', 'banner_a', 'banner_b', 'banner_c', 'fallcane_a', 'fallcane_b') else 1 for n in NAMES}; EASE = dict(fallcane_a=1, fallcane_b=1)
def cover(v, n): return None
