"""마을과 들판의 물건. 모양과 색은 레퍼런스 크기표(sizes.png)의 그림을 따른다: 도트 하나가 2.5cm.
사람 곁에 있는 물건은 도트 하나를 한 칸으로(2.5cm), 나뭇잎과 바위는 5cm, 벼랑은 10cm 로 빚는다.
그림이 있는 물건은 앞모습을 그림에서 그대로 비춰 칠하고(proj), 어두운 틈은 파고 기둥과 돌은 내밀어 입체로 만든다."""
from scipy.spatial import cKDTree
import numpy as np
from vox import Vox, hsh, nd, rgb
from pic import art, pic, spread, balls
from people import ROPE, HORN
OAK = [0x4a2c28, 0x693d32, 0x8a5236, 0xab6539, 0xc98046, 0xe29a58]; STRAW = [0x8a5a2e, 0xa86c33, 0xc98435, 0xe29a3e, 0xf6b24a, 0xffcb66]; LID = [0x9c5d3f, 0xc47f4a, 0xda9557, 0xe5a262, 0xf0b56e]
MOSS = [0x6b5f34, 0x86783a, 0xa08c40]; ROCK = [0x2c2f4a, 0x383b58, 0x4a4a68, 0x5e5b78, 0x777088]; TOP = [0x8c8290, 0xa09498, 0xb3a5a4, 0xc4b4ac]
BARK = [0x452726, 0x653a32, 0x87533f, 0xad6a47, 0xc07c52]; MAPLE = [0x66222a, 0x78272c, 0x8a2e2e, 0x9f3a30, 0xb1442f, 0xc65135, 0xd9643b, 0xe97f47]; PINE = [0x374644, 0x3a4a41, 0x3f4e3c, 0x4e5b3f, 0x616a42, 0x797b49, 0x958c50, 0xb8a25e]
lum = lambda A: A @ np.array([.3, .59, .11], np.float32)
step = lambda x, xs, ys: np.interp(x, xs, ys).astype(np.float32)
def look(v, A, x0, y0=0):
    """그림을 모형의 앞면 자리에 맞춰 펼친다: 칸마다 [x, y] 의 값"""
    i = np.clip(np.floor(v.X[:, 0, 0] - x0).astype(int), 0, A.shape[0] - 1); j = np.clip(np.floor(v.Y[0, :, 0] - y0).astype(int), 0, A.shape[1] - 1); return A[i][:, j]
def relief(A, on, dark, deep, high):
    """어두운 틈은 deep, 돌은 가운데로 갈수록 high 까지 솟는 높이"""
    d = nd.distance_transform_edt((lum(A) > dark) & on); return np.where(d > 0, deep + np.minimum(d * .9 + .6, high - deep), deep)
def shade(v, m, cols, t, grain=.06, **k):
    """t(0 어두움 ~ 1 밝음)로 색을 고른다"""
    C = np.array([rgb(c) for c in cols]); i = np.clip(np.floor((t[m] + (v.rough[m] - .5) * grain) * len(C)), 0, len(C) - 1).astype(int); v.on |= m; v.c[m] = C[i]; v.kind[m] = 0; v.g[m] = k.get('glow', 0); v.s[m] = k.get('gloss', 0); return v

# ---- 집
TALL, LEAN = .947, .320                                                                        # 첫 화면의 카메라는 .326 라디안 내려다본다(cos, sin). 집은 그만큼 키를 늘려(v.Y 에 TALL 을 곱해) 그림과 같은 높이로 보이게 한다
def roof(v, A, wide, deep, knots, tiers, wall, thick=9, fringe=None):
    """초가지붕. wide, deep: [그림의 줄, 반너비]. 앞면은 그림을 그대로, 옆은 그림의 가운데를 좁혀 비춘다.
    뒤로 물러난 만큼(벽 앞면 wall 에서) 화면에서 올라가 보이므로 그만큼 낮추어, 첫 화면에서 그림과 같은 높이로 보이는 둥근 지붕이 된다. 돌려주는 값은 지붕 윗면의 높이"""
    line = np.array(deep[0], float); high = np.maximum.accumulate(line + (np.array(deep[1]) - wall) * LEAN + np.arange(len(line)) * .02); end = lambda q, a, b: np.interp(q, a, b) + np.minimum(0, q - a[0]) + np.maximum(0, q - a[-1]); row = end(v.Y, high, line)
    X, Z = np.abs(v.X + .5), np.abs(v.Z); Hx = step(X, wide[1][::-1], wide[0][::-1]); Hz = step(Z, deep[1][::-1], deep[0][::-1]); a = .22; H = -np.logaddexp(-a * Hx, -a * Hz) / a + .8; side = Hx < Hz; at = np.minimum(H, wide[0][-1]); gap = step(at, *knots); u = np.where(side, v.Z * wide[1][0] / deep[1][0], v.X + .5) / gap; tie = np.abs((u + 40) % 1 - .5) * gap
    ring, knot = np.zeros(v.n, bool), np.zeros(v.n, bool)
    for t in tiers: ring |= np.abs(at - t) < 2.2; knot |= (np.abs(at - t) < 4.2) & (tie < 4.2)
    T = end(H, line, high) + ((tie < 2.2) | ring) * 1.1 + knot * 1.; inside = (X < wide[1][0] + .5) & (Z < deep[1][0] + .5); hem = end(np.where(side, fringe(v.Z * wide[1][0] / deep[1][0]), fringe(v.X)), line, high)
    m = inside & (v.Y < T) & (v.Y > np.maximum(T - thick, hem)); w = A.shape[0]; i = np.floor(v.X + w / 2); i = np.where(v.Z < 0, w - 1 - i, i); i = np.where(side, (v.Z / deep[1][0] * .5 + .5) * w, i); v.on |= m; v.c[m] = A[np.clip(i[m].astype(int), 0, w - 1), np.clip(row[m].astype(int), 0, A.shape[1] - 1)]
    under = m & ~np.roll(m, 1, 1) & (v.Y < T - 5); v.c[under] = v.c[under] * .55; return T
W0 = [[95, 104, 110, 116, 122, 128, 134, 140, 146, 152, 158, 164, 170, 173, 176], [138, 137.5, 135.5, 132.5, 128, 125, 122, 118, 114, 110, 105, 99.5, 91, 78, 0]]; D0 = [[95, 102, 110.6, 122, 133.8, 144.5, 155.4, 166, 176.5], [108, 101, 90, 75.5, 60, 45, 30, 15, 0]]
def thatch(A, on, y, dark):
    """지붕 자리만 남기고, 처마 밑의 검은 틈은 곁의 짚 색으로 메운다"""
    k = on & (np.arange(A.shape[1]) >= y) & (lum(A) > dark); return spread(A, k)
def hemline(A, on, lo, hi):
    """지붕에서 아래로 내려오며 짚 빛깔이 이어지는 데까지가 처마 끝이다"""
    S = spread(A, on); k = (S[..., 0] > S[..., 2] * 1.55) & (lum(S) > 50); out = np.full(len(A), hi)
    for x in range(len(A)):
        while out[x] > lo and k[x, out[x] - 1]: out[x] -= 1
    return out
def house_roof():
    A, on = pic('house'); hem = hemline(A, on, 88, 108); A = thatch(A, on, 90, 60); v = Vox((-140, 95, -110), (140, 166, 110), 4); v.Y *= TALL
    T = roof(v, A, W0, D0, ([95, 132, 164], [35, 30.3, 24.4]), (132.5, 164.5), 80, 10, lambda q: hem[np.clip((q + 138).astype(int), 0, 275)]); fill = (np.abs(v.X) < 124) & (np.abs(v.Z) < 88) & ~v.on & (v.Y < T - 7) & (v.Y > 97); v.put(fill, [0x201b22, 0x2a2024]); v.shut = (v.Y < 97) & (np.abs(v.X) < 120) & (v.Z > -79) & (v.Z < 76); return v
def house():
    A, on = pic('house'); A = spread(A, on); v = Vox((-124, 0, -84), (124, 105, 96), 4); v.Y *= TALL; L = lum(A); r, g, b = A[..., 0], A[..., 1], A[..., 2]; x = np.arange(276) - 138 + .5; y = np.arange(176) + .5; X, Y = np.meshgrid(x, y, indexing='ij'); R = lambda a, c, d, e: (X > a) & (X < c) & (Y > d) & (Y < e)
    F = np.full(A.shape[:2], 75.)                                                              # 앞면의 높낮이
    for a, c in ((-122, -112), (-92, -84), (-48, -41), (-35, -27), (24, 32), (39, 47), (82, 90), (109, 120)): F[R(a, c, 11, 84)] = 79
    F[R(-125, 125, 83, 89)] = 81; F[R(-125, 125, 89, 99)] = 77
    for a, c, d, e in ((-85, -48, 43, 75), (46, 83, 43, 75)): F[R(a, c, d, e)] = 77
    F[R(-27, 25, 0, 81)] = 77.5; paper = (L > 196) & (R(-84, -49, 44, 74) | R(-25, 22, 22, 79) | R(47, 82, 44, 74)); near = nd.binary_dilation(paper, iterations=2) & ~paper & (R(-84, -50, 45, 73) | R(-24, -5, 23, 78) | R(2, 21, 23, 78) | R(48, 81, 45, 72)); F[paper] = 74.5; F[near] = 75.5; F[R(-24, -4, 4, 19) | R(3, 22, 4, 19)] = 76
    stone = (Y < 16) & (b > g * .86) & ~R(-28, 27, 0, 16); F[stone] = np.where(nd.gaussian_filter(L, .6)[stone] > 58, 82.5, 81)
    for a, d in ((-108, 75), (-108, 67.5), (-108, 61), (-108, 54.5)): e = ((X - a) / 3.6) ** 2 + ((Y - d) / 3.3) ** 2; F = np.where(e < 1, 78 + 3.4 * np.sqrt(np.maximum(0, 1 - e)), F)
    for a, d, p, q in ((-100.4, 68.5, 2.9, 8), (-94.6, 68.5, 2.9, 8), (-97.6, 79, 3.4, 4)): e = ((X - a) / p) ** 2 + ((Y - d) / q) ** 2; F = np.where(e < 1, 78 + 2.8 * np.sqrt(np.maximum(0, 1 - e)), F)
    F = look(v, F, -138); m = (v.X > -122) & (v.X < 120) & (v.Z < F[..., None]) & (v.Z > -80); front = m & (v.Z > 70); v.proj(front, A, -138); band = front & (v.Y > 89) & (v.c.max(-1) > 62); v.c[band] = np.where(v.Y[band] > 95, 1., .0)[:, None] * np.array([30, 27, 34]) + np.where(v.Y[band] > 95, .0, 1.)[:, None] * np.array([40, 30, 37]); lid = front & look(v, stone, -138)[..., None] & ~np.roll(m, -1, 1); v.c[lid] *= .84
    for a in (-120, -80, -43, -3, 34, 73, 112):                                                 # 처마 밑 서까래 끝: 나온 만큼 올려 그림과 같은 줄에 보이게
        e = (v.X > a) & (v.X < a + 7) & (v.Y > 89) & (v.Y < 95.4) & (v.Z > 70) & (v.Z < 85); v.on |= e; m |= e; front |= e; v.c[e] = A[np.clip((v.X[e] + 138).astype(int), 0, 275), np.clip((v.Y[e] - 2).astype(int), 0, 175)]; q = e & (v.Z < 84); v.c[q] = [46, 33, 36]
    # 옆과 뒤: 흙벽에 기둥 셋, 아래는 앞과 같은 돌
    s = m & ~front; mud = nd.gaussian_filter(v.rough, 5); mud = (mud - mud.mean()) / mud.std(); shade(v, s, [0xa9642e, 0xb96f34, 0xc97835, 0xcb7c36, 0xd3873b], mud * .13 + .56 - np.maximum(0, v.Y - 76) * .03, grain=.03); q = np.where(np.abs(v.X) > 118, v.Z, v.X); post = np.zeros(v.n, bool)
    for a in (-80, -28, 22, 70): post |= (np.abs(v.X) > 118) & (v.Z > a) & (v.Z < a + 9)
    for a in (-122, -62, -4, 56, 111): post |= (v.Z < -78) & (v.X > a) & (v.X < a + 9)
    beam = (v.Y > 83) & (v.Y < 89); v.proj(s & post & (v.Y > 11), A, -138, flip=None); C = A[17:26]; k = s & (post | beam) & (v.Y > 11); v.c[k] = C[(np.abs(q[k]) * 1.).astype(int) % 9, np.clip(v.Y[k].astype(int), 14, 80)]; k = s & beam; v.c[k] = [58, 38, 40]; k = s & (v.Y < 14); v.c[k] = A[np.clip((np.abs(q[k]) + 17).astype(int), 17, 110), np.clip(v.Y[k].astype(int), 0, 13)]; k = s & (v.Y > 89); v.c[k] = [34, 28, 35]
    v.g[front & look(v, paper, -138)[..., None]] = .46; v.shut = (v.Y > 97) & (np.abs(v.X) < 124) & (np.abs(v.Z) < 88); v.on &= ~v.shut; return v
W1 = [[80, 85, 91, 97, 103, 109, 115, 121, 125, 127.5], [66, 66, 64, 61, 59.5, 55.5, 52, 49, 42, 0]]; D1 = [[80, 84, 91, 99.5, 108, 117, 127.5], [52, 50.5, 45, 36, 26, 14, 0]]
def shed():
    A, on = pic('shed'); T0 = thatch(A, on, 76, 60); v = Vox((-69, 0, -54), (69, 130, 54), 6); v.Y *= TALL; hem = hemline(A, on, 74, 94); A = spread(A, on)
    B = np.minimum(255, A[13:20, :80] * 1.22)                                                                           # 기둥 그림
    for sx in (-1, 1):
        for z in (-34, 34): m = v.rod(0, 90, 4.4, 3.9, c=(sx * 50, z)); v.on |= m; v.c[m] = B[np.clip((v.X[m] - sx * 50 + 3.5).astype(int), 0, 6), np.clip(v.Y[m].astype(int), 0, 79)]; k = (np.hypot(v.X - sx * 50, v.Z - z) < 5.4) & (v.Y > 61) & (v.Y < 66.5); shade(v, k, STRAW[2:], .3 + (v.Y - 61) / 7 + .2 * np.sin(v.Y * 2.2))
        v.clay(v.cap((sx * 48, 62, 34), (sx * 38, 75, 34), 2.) | v.cap((sx * 48, 62, -34), (sx * 38, 75, -34), 2.), OAK[1:5]); v.clay(v.box(sx * 50 - 2.6, sx * 50 + 2.6, 75, 81, -37, 37), OAK[1:4])
    for z in (-34, 34): m = v.box(-55, 55, 75, 80.5, z - 3, z + 3); v.proj(m, A, -66.5)
    m = v.box(-46, 46, 6, 76, -33, -30); v.on |= m; y = np.where(v.Y[m] < 59, 59 + v.Y[m] % 15, v.Y[m]); v.c[m] = A[np.clip((v.X[m] + 66.5).astype(int), 0, 132), np.clip(y.astype(int), 0, 126)]; w = m & (lum(v.c) < 48) & (v.Z > -31.2); v.on &= ~w
    prof = [(6, 13.5), (14, 12.6), (24, 9.4), (29, 7.6), (32, 7.6), (37, 9.6), (42, 12.4), (47, 12.8)]; T = A[31:57, 6:47]; T = spread(T, (lum(T) > 78) & (T[..., 0] > T[..., 2] * 1.7))
    for x, z, h, k in ((-35, -5, .95, 1.10), (-9, -7, .97, 1.10), (17, -5, .94, 1.10), (-23, 21, .90, 1.12), (6, 22, .90, 1.12)):
        c = 13.5; hem2 = 47 * h - 1.8 * hsh(np.floor(v.X * .7), np.floor(v.Z * .7)); m = v.lathe([(a * h, b, b * .95) for a, b in prof], c=(x, z)) & (v.Y < hem2); v.on |= m; i = np.where(v.Z[m] > z, v.X[m] - x, x - v.X[m]); v.c[m] = T[np.clip((i + 13).astype(int), 0, 25), np.clip((v.Y[m] / h - 6).astype(int), 0, 40)] * k; v.g[m] = 0; e = m & (v.Y > hem2 - 1.5); v.c[e] = np.array([[222, 150, 58], [240, 172, 72], [205, 134, 50.]])[np.clip((hsh(v.X[e], v.Z[e]) * 3).astype(int), 0, 2)] * k
    for a, b in (((26, 5, 27), (38, 54, 24)), ((46, 5, 27), (42, 54, 24)), ((29, 21, 27), (45, 21, 27)), ((32, 29, 26), (44, 29, 26))): v.clay(v.cap(a, b, 1.7), OAK[:4], bias=.08)
    for x, y in ((30, 21), (44.6, 21), (40, 47)): v.put(v.ell((x, y, 26), (3.4 if y < 40 else 4.4, 2., 2.6)), STRAW[3:])
    roof(v, T0, W1, D1, ([80, 104, 123], [35, 28.5, 22]), (104.5, 123.), 38, 9, lambda q: hem[np.clip((q + 66).astype(int), 0, 132)]); return v

# ---- 돌
def lids(v, S, Q, seed):
    """돌담의 덮개돌: 그림처럼 모서리가 둥근 넓적한 돌을 한 줄로 얹는다. 빛깔은 그림의 윗줄에서 높이마다 잰 것"""
    r = np.random.default_rng(seed); wide = 11.5 + 7 * r.random(8); cut = np.round(np.cumsum(wide) / wide.sum() * 120).astype(int) - 60; row = np.stack([np.median(S[:, y][lum(S)[:, y] > np.percentile(lum(S)[:, y], 35)], 0) for y in range(24, 33)])
    v.on &= v.Y < 24; mott = np.floor(v.soft * 5) / 5 - .4; x0 = -60
    for x1 in cut:
        top, front, back, k, c = 32.6 + r.uniform(-.9, .6), 9.2 + r.uniform(-.7, .7), 9.2 + r.uniform(-.7, .7), r.uniform(-.05, .05), 2.8
        dx = np.abs(v.X - (x0 + x1) / 2) - ((x1 - x0) / 2 - .45 - c); dz = np.where(v.Z > 0, v.Z - front, -v.Z - back) + c; dy = np.where(v.Y > 28, v.Y - (top - c), (23.4 + c * .6) - v.Y); q = np.sqrt(np.maximum(dx, 0) ** 2 + np.maximum(dz, 0) ** 2 + np.maximum(dy, 0) ** 2) < c
        m = q & (v.Y > 23.5) & (v.X > x0) & (v.X < x1); h = np.clip((v.Y[m] - 24) / 8.6, 0, 1) * (len(row) - 1); a = np.floor(h).astype(int); f = (h - a)[:, None]; col = row[a] * (1 - f) + row[np.minimum(a + 1, len(row) - 1)] * f
        v.on |= m; v.c[m] = np.clip(col * (1.0 + k + mott[m] * .22)[:, None], 0, 255); x0 = x1
    for A, side in ((S, 1), (Q, -1)):          # 앞면 그림의 이끼는 그대로
        i, j = np.clip((v.X + 60).astype(int), 0, 119), np.clip(v.Y.astype(int), 0, 32); C = A[i, j]; m = v.on & (v.Y > 24) & (v.Y < 28) & (v.Z * side > 5.5) & (C[..., 0] > C[..., 2] * 1.35) & (C[..., 1] > C[..., 2] * 1.25); v.c[m] = C[m]
    gap = (v.Y > 23) & (v.Y < 28.5) & (np.abs(v.Z) < 6.6) & (np.abs(v.X) < 57.5) & ~v.on; v.on |= gap; v.c[gap] = rgb(0x2f2c3e)          # 돌 사이의 어두운 틈
def wall(flip, wide=120):
    # 그림의 높이에는 윗면이 들어 있다. 윗면이 따로 있는 입체는 그만큼(5칸) 낮고 얇아야 첫 화면에서 같은 키로 보인다
    A, on = pic('wall'); A, on = A[:, 5:], on[:, 5:]; A = A[::-1] if flip else A; on = on[::-1] if flip else on; S = spread(A, on); v = Vox((-61, 0, -11), (61, 34, 11), 2); F = relief(S, on, 60, 4.4, 7.2); F[:, 24:] = np.where(lum(S)[:, 24:] > 88, 9., 7.8); F = np.where(on, F, 0); f = look(v, F, -60); back = look(v, np.roll(F[::-1], 37, 0), -60); inx = np.abs(v.X) < 60
    m = inx & (v.Z < f[..., None]) & (v.Z > -back[..., None]); Q = np.roll(S[::-1], 37, 0); v.proj(m & (v.Z > 0), S, -60); v.proj(m & (v.Z < 0), Q, -60); lids(v, S, Q, 5 + flip)
    if wide < 120: w = Vox((-wide // 2 - 1, 0, -11), (wide // 2 + 1, 34, 11), 2); a = 1; w.on[1:-1], w.c[1:-1] = v.on[a:a + wide], v.c[a:a + wide]; return w
    return v
def post():
    A, on = pic('post'); S = spread(A, on); C, _ = pic('wall'); C = C[:, 29:38]                       # 항아리에 가린 자리는 돌담 윗돌로 메운다
    for j in range(44, 70):
        for i in range(4, 24):
            if lum(S)[i, j] < 100 or S[i, j, 0] > S[i, j, 2] * 1.35: n = (j - 44) // 9; S[i, j] = C[(i + 11 + n * 17) % 120, (j - 44) % 9]
    S, on = S[:, 9:], on[:, 9:]; v = Vox((-16, 0, -25), (16, 69, 25), 3); L = lum(S); F = relief(S, on, 58, 0, 2.6); f = look(v, F, -14); s = np.floor((v.Z + 23) * 28 / 46).astype(int); g = F[np.clip(s, 0, 27), np.clip(v.Y.astype(int), 0, 66)]; low = v.Y < 35; zz = np.where(low, 20.6, 3.6); m = (np.abs(v.Z) < zz + f[..., None]) & (np.abs(v.X) < 11.4 + g) & (v.Y < 67); m &= ~(low & (v.Y > 32)); side = np.abs(v.X) > 11.6 + (g > 1) * 1.
    v.proj(m & ~side, S, -14, flip=v.Z < 0); k = m & side; v.on |= k; v.c[k] = S[np.clip(s[k], 0, 27), np.clip(v.Y[k].astype(int), 0, 66)]; k = m & (v.Y > 30) & low; v.c[k] = S[np.clip((v.X[k] + 14).astype(int), 0, 27), np.clip(34 - (np.abs(v.Z[k]) - 4) * .16, 31, 34).astype(int)]
    for z in (-14, 14): pot(v, 0, z, 32, 17, 9.8, False)
    return v
def cone(v, A, on, dark, wide, high, deep, p=2.6):
    """앞모습의 겉선을 돌려 쌓은 돌무더기: 앞뒤와 옆에서 같은 그림이 보인다"""
    S = spread(A, on); w = A.shape[0]; n = on.sum(0); hw = np.array([(np.flatnonzero(on[:, j])[-1] - np.flatnonzero(on[:, j])[0] + 1) / 2 if n[j] else 0 for j in range(on.shape[1])]); mid = np.array([(np.flatnonzero(on[:, j])[-1] + np.flatnonzero(on[:, j])[0] + 1) / 2 - w / 2 if n[j] else 0 for j in range(on.shape[1])]); j = np.clip(v.Y.astype(int), 0, on.shape[1] - 1); R, M = nd.gaussian_filter1d(hw, 1.)[j], mid[j]; F = np.where(lum(S) > dark, 0, 1.8)
    side = np.abs(v.Z) / deep > np.abs(v.X - M); side = ~side; i = np.clip((np.where(side, v.Z / deep, v.X - 0) + w / 2).astype(int), 0, w - 1); d = (np.abs((v.X - M)) ** p + np.abs(v.Z / deep) ** p) ** (1 / p); m = (v.Y < on.shape[1]) & (d < R - F[i, j]); v.on |= m; v.c[m] = S[i, j][m]; return v
def pagoda():
    v = Vox((-33, 0, -30), (33, 55, 30), 7); cone(v, *pic('pagoda'), 74, 0, 0, .88); return v

# ---- 항아리
POT = [(0, .44), (.04, .55), (.12, .68), (.25, .82), (.38, .91), (.55, 1.), (.72, 1.), (.84, .92), (.93, .8), (1., .68)]
def pot(v, x, z, y, h, r, lid=True, rl=None):
    """항아리. lid 면 뚜껑을 덮은 배부른 독, 아니면 목이 잘록하고 입이 벌어진 작은 단지"""
    if lid: J, _ = pic('jars'); T = J[37:63, 11:35]; prof = POT
    else: J, on = pic('jar_open'); T = spread(J, on)[:, :16]; prof = [(0, .34), (.07, .52), (.18, .74), (.30, .92), (.42, 1.), (.68, 1.), (.78, .91), (.87, .74), (.94, .57), (1., .52)]
    m = v.lathe([(y + a * h, b * r, b * r) for a, b in prof], c=(x, z)); v.on |= m; w, n = T.shape[:2]; q = np.where(v.Z[m] >= z, v.X[m] - x, x - v.X[m]); i = np.clip(((q / r * .5 + .5) * w).astype(int), 0, w - 1); C = T[i, np.clip(((v.Y[m] - y) / h * n).astype(int), 0, n - 1)]; bad = (C[:, 2] > C[:, 0] * .8); C[bad] = [58, 34, 33]; v.c[m] = C; v.kind[m] = 0; v.g[m] = 0; v.s[m] = 0; R = rl or r * .74
    if lid: a = v.rod(y + h - .4, y + h + 1.2, R * .8, R * .9, c=(x, z)); v.put(a, LID[:1]); a = v.rod(y + h + 1, y + h + 4, R, R * .97, c=(x, z)); shade(v, a, LID, .55 + (v.soft - .5) * .9 + (v.Y > y + h + 3) * .1 - (v.Y < y + h + 2) * .4)
    else:
        a = v.rod(y + h - .5, y + h + r * .34, r * .58, r * .76, c=(x, z)); shade(v, a, [0x6c3b2b, 0x8c4e34, 0xa66441, 0xba7a50], .30 + (v.Y - y - h) / r * 1.6 - (v.X - x) / r * .22); hole = v.rod(y + h - .5, y + h + r, r * .46, r * .74, c=(x, z)) | v.rod(y + h - 4.4, y + h, r * .34, r * .36, c=(x, z)); v.cut(hole); k = nd.binary_dilation(hole) & v.on & (v.Y < y + h + r * .34 - 1); v.c[k] = [30, 19, 22]          # 입 안은 까맣게
def jars():
    A, on = pic('jars'); S = spread(A, on & (np.arange(64) < 11)); v = Vox((-62, 0, -21), (62, 66, 21), 2); F = relief(S, on & (np.arange(64) < 11), 58, 15.4, 18.4); F[:, 10:] = 0; f = look(v, F, -61); inx = np.abs(v.X) < 61
    m = inx & (np.abs(v.Z) < f[..., None]) & (v.Y < 11); v.proj(m, S, -61, flip=v.Z < 0); k = m & (v.Y > 9) & (np.abs(v.Z) < 17); j = np.clip(17 - (v.Z[k] + 17) * .2, 11, 17).astype(int); T, _ = pic('wall'); v.c[k] = T[np.clip((v.X[k] + 60).astype(int), 0, 119), np.clip(37 - (v.Z[k] + 17) * .16, 32, 37).astype(int)]
    for x, z, h, r, l, rl in ((-35, -6, 40, 19.6, 1, 14.5), (1.5, -7, 33, 13.4, 0, 0), (34, -6, 35, 16.4, 1, 11.5), (-36, 11, 18, 8.8, 1, 6.6), (-11, 9, 24, 13, 1, 9.8), (15, 11, 16, 9, 0, 0), (40, 9, 22, 12, 1, 8.8)): pot(v, x, z, 11, h, r, bool(l), rl or None)
    return v
def jar(h, r, lid): v = Vox((-22, 0, -22), (22, h + 6, 22), 3); pot(v, 0, 0, 0, h, r, lid); return v
def fire(big, f):
    """도깨비불 한 장: 그림처럼 푸른 테, 하늘빛 속, 하얀 심지로 겹친 납작한 불꽃. 늘 카메라를 보고 서고, 네 장을 번갈아 보여 일렁이게 한다. 빛깔은 낮밤 없이 그대로 보인다"""
    n, wide = (22, 5.6) if big else (14, 4.1); v = Vox((-9, 0, -3), (9, n + 5, 3)); x, y = v.X[:, :, 0], v.Y[:, :, 0]; t = np.clip(y / n, 0, 1); mid = np.sin(t * 3. + f * 1.571) * t * (1.5 if big else 1.) + (.9, -.5, .3, -.9)[f] * t * t * (2.2 if big else 1.5); w = wide * np.interp(t, [0, .08, .26, .42, .62, .82, 1.], [.60, .86, 1., .88, .56, .28, .10]); q = np.abs(x - mid)
    on = (q < np.maximum(w, .55)) & (y < n); d = nd.distance_transform_edt(np.pad(on, ((1, 1), (0, 1))))[1:-1, :-1]; core = (np.abs(x - mid * .7) < w * .40) & (y < n * (.50 + .06 * np.sin(f * 2.))) & (d > 1.5); pale = (np.abs(x - mid * .8) < w * .62) & (y < n * .72) & (d > 1.5)
    C = np.where((d < 1.5)[..., None], np.where((x < mid)[..., None], rgb(0x3b7ff2), rgb(0x2463e0)), np.where(core[..., None], rgb(0xffffff), np.where(pale[..., None], rgb(0x93e6ff), rgb(0x45aefc)))); fat = np.where(core, 2, np.where(d > 1.5, 1, 0)); z = np.abs(v.Z[0, 0]); m = on[..., None] & (z < fat[..., None] + .6); m[..., 0] = False
    v.on |= m; v.c[m] = np.broadcast_to(C[:, :, None], v.c.shape)[m]; v.g[m] = 1; k = (int(9 + (3, -4, 4, -3)[f]), int(n * (.86, .74, 1.02, .92)[f]), 2); v.on[k] = True; v.c[k] = rgb(0x55b8ff); v.g[k] = 1; return v

# ---- 나무로 깎은 것
def jangseung(name, face, hat=False):
    A, on = pic(name); S = spread(A, on); w = A.shape[0]; H = A.shape[1]; v = Vox((-24, 0, -18), (24, H, 19), 5); R = 12.4 if hat else 11.4; top = 92 if hat else H - 5; y = v.Y; c0 = 0 if hat else -.5; m = v.rod(0, top, R, R, c=(c0, 0)); i = np.clip((np.where(v.Z > 0, v.X, -v.X) + w / 2).astype(int), int(w / 2 - R), int(w / 2 + R) - 1); low = 24 if hat else 32; j = np.where((v.Z > 0), y, y % low).astype(int); v.on |= m; v.c[m] = S[i, np.clip(j, 0, H - 1)][m]
    if hat:
        k = v.rod(92, H - 3, 11.4, 11.2, c=(c0, 0)); v.on |= k; v.c[k] = S[i, np.clip(np.minimum(y, 98), 0, H - 1).astype(int)][k]; b = v.box(-22, 21, 84, 91.6, -4, 14.6); v.proj(b, S, -w / 2); v.c[b & (v.Y > 90)] = v.c[b & (v.Y > 90)] * .6 + np.array([226, 154, 88]) * .4
    d = np.hypot(v.X - c0, v.Z); t = v.on & ~np.roll(v.on, -1, 1) & (d < R + .5) & (y > top - 6); shade(v, t, LID, .85 - .34 * ((d % 4.4) < 1.5) - (d > R - 2) * -.1); front = v.Z > 0; X, Y = v.X, v.Y; zs = np.sqrt(np.maximum(0, R * R - (X - c0) ** 2))
    if hat:                                                                                     # 부릅뜬 눈, 치켜선 눈썹, 주먹코, 드러낸 이
        bump = np.zeros(v.n); bump = np.maximum(bump, 2.6 * (np.abs(Y - 77.5 - (np.abs(X) - 1) * .62) < 2.) * (np.abs(X) < 10.5) * (np.abs(X) > .3))
        for s in (-1, 1): e = ((X - s * 6.6) / 3.8) ** 2 + ((Y - 72) / 3.4) ** 2; bump = np.maximum(bump, 2.4 * np.sqrt(np.maximum(0, 1 - e)) + (e < 1) * .4)
        e = (X / 5.4) ** 2 + ((Y - 67.6) / 4.6) ** 2; bump = np.maximum(bump, 5.4 * np.sqrt(np.maximum(0, 1 - e))); mouth = (np.abs(X) < 10.6) & (Y > 49) & (Y < 65); hole = (np.abs(X) < 9) & (Y > 51) & (Y < 62); bump = np.where(mouth & ~hole & (Y < 63.5), np.maximum(bump, 1.8), bump); teeth = hole & look(v, lum(S) > 120, -w / 2)[..., None]; bump = np.where(hole, np.where(teeth, .6, -1.6), bump); flat = np.where(mouth, np.maximum(zs, 8.4), zs); m = front & (Y > 48) & (Y < 84) & (np.abs(X) < R) & (v.Z < flat + bump); v.proj(m, S, -w / 2); v.cut(front & hole & (v.Z > flat + bump))
        v.g[m & (((np.abs(X) - 6.6) / 3.6) ** 2 + ((Y - 72) / 3.2) ** 2 < 1) & (lum(v.c) > 170)] = .12
    else:                                                                                       # 가르마 탄 머리, 웃는 눈, 볼연지
        oval = ((X + .2) / 11.6) ** 2 + ((Y - 65) / 19) ** 2 < 1; hair = (Y > 68) & look(v, lum(S) < 92, -w / 2)[..., None]; bump = 1.4 * oval * (Y < 82); e = ((X - .2) / 2.4) ** 2 + ((Y - 62.5) / 9) ** 2; bump = np.maximum(bump, 4. * np.sqrt(np.maximum(0, 1 - e))); bump = np.where(hair & (Y < 86), 2.6, bump); m = front & (Y > 46) & (Y < 87) & (np.abs(X - c0) < R) & (v.Z < zs + bump); v.proj(m, S, -w / 2)
    ya = 41 if hat else 37.4; ring = np.hypot(X - c0, v.Z); a = np.arctan2(X - c0, v.Z); yy = ya - 2.4 * np.cos(a); k = (ring - R - 1.) ** 2 + (Y - yy) ** 2 < 7.4; tw = np.sin(a * 13 + (Y - yy) * 1.1 + (ring - R) * .6); shade(v, k, [0x8a5426, 0xb87632, 0xdb9a45, 0xf2b765, 0xffd890], .58 + tw * .34 + (Y - yy) * .06)
    if hat:
        for x, y1, x1 in ((-5.4, 25, -7.6), (.3, 22, 1), (5.6, 25, 7.6)): k = v.cap((x, 34, 14.6), (x1, y1, 13.6), 2., .7); v.clay(k, [0x8e2620, 0xb23a2c, 0xcf4a38, 0xe5664e], bias=.12, gloss=.5); v.put(v.ell((x, 35.4, 14.4), (1.1, 1.3, 1.1)), [0x6b6a2c, 0xa49a40])
        r = np.random.default_rng(2)
        for s in (-1, 1):
            for n in range(22): t = r.random() * 6.283; k = v.cap((s * 11.5, 37, 8), (s * 13.5 + np.cos(t) * 5.6, 35.4 + np.sin(t) * 5.4, 8.6 + r.random() * 5), .75, .5); v.put(k, [0x3a3a26, 0x5a5630, 0x83783a, 0xada045])
    return v
def sotdae():
    A, on = pic('sotdae'); h = balls(on); S = spread(A, on); v = Vox((-17, 0, -11), (17, 129, 11), 3); i = np.clip((v.X + 16.5).astype(int), 0, 32); j = np.clip(v.Y.astype(int), 0, 127); m = (np.abs(v.Z) < np.maximum(h[i, j] * np.where(v.Y > 106, .9, 1), .6 * (h[i, j] > 0))) & (v.Y < 128) & (v.X > -16.5) & (v.X < 16.5); v.on |= m; v.c[m] = S[i, j][m]; return v
def logs():
    v = Vox((-29, 0, -22), (29, 34, 22), 3); r = np.random.default_rng(5)
    for j, n in enumerate((5, 4, 3)):
        for i in range(n):
            x = (i - (n - 1) / 2) * 10.6 + (r.random() - .5) * 1.4; y = 5.2 + j * 9.; z0 = (r.random() - .5) * 5; R = 5.2; d = np.hypot(v.X - x, v.Y - y); m = (d < R) & (np.abs(v.Z - z0) < 17.5); a = np.arctan2(v.X - x, v.Y - y); shade(v, m, [0x4e2c28, 0x6e3f31, 0x8d5338, 0xb27045, 0xd08850], .52 + .34 * np.cos(a + .6) + .34 * (hsh(np.floor(a * 3.2), n * 9. + i) - .5)); e = m & (np.abs(v.Z - z0) > 16.4); shade(v, e & (d < R - .9), [0x9a6342, 0xc98848, 0xe59955, 0xf0ad66], .82 - .5 * ((d % 1.9) < .6) + (v.soft - .5) * .3)
    return v
def wrapped(v, m, S, w, off=0, k=1.):
    """그림의 앞면을 둥근 몸통 둘레로 감는다: 앞뒤는 그대로, 옆은 이어지게"""
    a = np.arctan2(v.X, v.Z); q = np.where(np.abs(a) < 1.571, np.sin(a), -np.sin(a)); r = np.hypot(v.X, v.Z); q = np.where(np.abs(np.cos(a)) > .38, v.X * np.sign(v.Z + 1e-3), np.cos(a) * r * 1. + np.sign(np.sin(a)) * w * .24); i = np.clip((q + S.shape[0] / 2 + off).astype(int), 1, S.shape[0] - 2); v.on |= m; v.c[m] = S[i, np.clip((v.Y / k).astype(int), 0, S.shape[1] - 1)][m]
def mortar():
    A, on = pic('mortar'); S = spread(A[:, :22], on[:, :22]); v = Vox((-13, 0, -13), (15, 44, 13), 3); m = v.lathe([(0, 9, 9), (3, 10.2, 10.2), (14, 9.9, 9.9), (25.6, 10.4, 10.4)]); wrapped(v, m, S, 21); rim = m & (v.Y > 22.4) & (np.hypot(v.X, v.Z) > 6.6); v.put(rim, [0xb8743f, 0xd28e4e, 0xe5a35c], grain=.2); hole = v.lathe([(13, 5.6, 5.6), (27, 7., 7.)]); v.cut(hole); q = nd.binary_dilation(hole) & v.on & (v.Y < 24); v.c[q] = [70, 40, 36]
    v.clay(v.cap((0, 14, 0), (4.6, 31, -1), 1.9, 1.7) | v.cap((4.6, 31, -1), (6.8, 40, -1.4), 2.5, 2.3), OAK[1:5], bias=.05); return v
def basket():
    A, on = pic('basket'); v = Vox((-14, 0, -14), (14, 21, 14), 3); m = v.lathe([(0, 7.6, 7.6), (3, 10, 10), (8, 12.2, 12.2), (10, 12.6, 12.6)]); S = spread(A[:, :9], on[:, :9] & (A[:, :9, 1] > A[:, :9, 0] * .52)); wrapped(v, m, S, 25); rim = v.lathe([(8.6, 12.4, 12.4), (10.6, 12.8, 12.8)]); v.put(rim, [0xd99a55, 0xf0b266, 0xffc77c], grain=.3); v.cut(v.lathe([(5, 9, 9), (12, 10.8, 10.8)]))
    for x, y, z in ((-6., 9.8, 3), (5.8, 9.8, 4.6), (6, 9.8, -4.6), (-3.4, 9.8, -6.4), (0, 13.6, .2), (-.4, 9.6, 7.4)): v.clay(v.ell((x, y, z), (4.8, 4.1, 4.8)), [0x8a2c10, 0xa83e14, 0xc2521a, 0xd26624, 0xdf8440], bias=-.04, deep=1.2); v.put(v.ell((x, y + 3.9, z), (2.1, .9, 2.1)), [0x4a461e, 0x625e28])
    return v
def bucket():
    v = Vox((-11, 0, -11), (11, 27, 11), 3); m = v.lathe([(0, 7.4, 7.4), (15.5, 9, 9)]); a = np.arctan2(v.X, v.Z); shade(v, m, OAK[:5], .55 - .26 * np.sin(a + .3) + .3 * (hsh(np.floor(a * 3.6), 5.) - .5)); shade(v, (np.abs(np.hypot(v.X, v.Z) - 8) < 1.6) & (m | True) & ((np.abs(v.Y - 4) < 1.) | (np.abs(v.Y - 12) < 1.)) & (np.hypot(v.X, v.Z) < 7.6 + v.Y * .1 + 1.), [0xa35d3b, 0xce854f, 0xe5a262], .5 - .3 * np.sin(a)); v.cut(v.lathe([(11, 7, 7), (17, 7.6, 7.6)])); v.put(v.rod(10.4, 12, 7.2, 7.2), [0x5f86a8, 0x86b0ce, 0xa8cde0], gloss=.8)
    for s in (-1, 1): v.clay(v.box(s * 8.2 - 1.6, s * 8.2 + 1.6, 12, 26, -1.8, 1.8), OAK[1:5])
    v.clay(v.box(-9, 9, 22.6, 25.6, -1.6, 1.6), OAK[2:]); return v

# ---- 나무
def bark(name):
    """그림에서 줄기만 골라 굵기와 휘어짐을 그대로 세운다: [칸 색], 높이마다 가운데와 반지름, 가지"""
    A, on = pic(name); r, g = A[..., 0], A[..., 1]; m = on & ((r - g > 18) & (g > 28) & (r / np.maximum(g, 1) < 1.98) & (r < 200) if name == 'maple' else (r > g * 1.34)); m = nd.binary_opening(m, np.ones((2, 2))); mid, half = [], []; w = A.shape[0]; row = np.flatnonzero(m[:, 0]); c = (row[0] + row[-1] + 1) / 2; h = len(row) / 2; gone = 0
    for y in range(A.shape[1]):
        lab, n = nd.label(m[:, y]); best = None
        for k in range(1, n + 1): q = np.flatnonzero(lab == k); d = abs((q[0] + q[-1] + 1) / 2 - c); best = (d, q) if len(q) > 5 and (best is None or d < best[0]) else best
        if best and best[0] < 5 + gone: q = best[1]; c2 = (q[0] + q[-1] + 1) / 2; h2 = min(len(q) / 2, h + 1.2); mid.append(c2); half.append(h2); c, h, gone = c2, h2, 0
        else: mid.append(np.nan); half.append(np.nan); gone += .5
    mid, half = np.array(mid), np.array(half); y = np.arange(len(mid)); ok = ~np.isnan(mid); last = y[ok][-1]; mid, half = np.interp(y, y[ok], mid[ok]), np.interp(y, y[ok], half[ok]); mid, half = nd.gaussian_filter1d(mid, 2.), nd.gaussian_filter1d(half, 2.5); return spread(A, m), m, mid - w / 2, half, last
def around(v, S, mid, zc, half):
    """줄기 그림을 둘레로 감는다: 앞뒤는 그대로, 옆에서 봐도 같은 밝은 결이 보이게"""
    w, n = S.shape[:2]; j = np.clip(v.Y.astype(int), 0, n - 1); x, z = v.X - mid[j], v.Z - zc; q = np.where(np.abs(z) >= np.abs(x) * .8, np.where(z >= 0, x, -x), np.where(x >= 0, -z, z)); q = np.clip(q, -half[j] * .86, half[j] * .86); return S[np.clip((q + mid[j] + w / 2).astype(int), 0, w - 1), j]
def trunk(name, top, lean, limbs, roots=5):
    S, m, mid, half, last = bark(name); w, n = m.shape; v = Vox((-w // 2 - 2, 0, -40), (w // 2 + 2, n, 40), 5); j = np.clip(v.Y.astype(int), 0, n - 1); zc = lean * np.sin(v.Y * .045 + 1.) * np.minimum(1, v.Y / 40); R = half[j] * np.clip((top - v.Y) / 26, .22, 1); d = np.hypot(v.X - mid[j], v.Z - zc); a = np.arctan2(v.X - mid[j], v.Z - zc); body = (d < R + .5 * np.sin(a * 5 + v.Y * .05)) & (v.Y < top)
    for i in range(roots): t = i * 6.283 / roots + .5; body |= v.cap((mid[0] + np.sin(t) * half[0] * 1.15, 0, np.cos(t) * half[0] * 1.15), (mid[14] + np.sin(t) * 2, 15, np.cos(t) * 2), 2.4, 3.4)
    v.on |= body; v.c[body] = around(v, S, mid, zc, half)[body]; lim = m.copy(); X = np.arange(w)[:, None] + .5 - w / 2; lim &= np.abs(X - mid[None]) > half[None] * .8; lim = nd.binary_dilation(lim, iterations=1) & m; h = balls(lim); i = np.clip((v.X + w / 2).astype(int), 0, w - 1); b = (np.abs(v.Z - zc * .4) < np.minimum(h[i, j], 4)) & ~v.on; v.on |= b; v.c[b] = S[i, j][b]
    for (y0, x1, y1, z1, k) in limbs: c = mid[min(n - 1, int(y0))]; z0 = lean * np.sin(y0 * .045 + 1.) * min(1, y0 / 40); v.clay(v.line([(c, y0, z0), (c + (x1 - c) * .45, y0 + (y1 - y0) * .5, z0 + (z1 - z0) * .5), (x1, y1, z1)], k, k * .5) & ~v.on, BARK, bias=.02, blot=.3)
    return v
MP = [(-2, 191, 0, 21, 13, .08), (-18, 177, 8, 20, 10, .03), (18, 180, -4, 22, 10, .02), (0, 178, -21, 18, 9, 0), (-32, 150, 3, 20, 10, .02), (31, 154, -6, 20, 9, 0), (24, 131, 10, 19, 10, .02), (-31, 122, -5, 16, 9, -.02), (17, 111, 5, 9, 6, -.06), (-4, 152, -27, 15, 8, -.02)]
def clouds(P, seed, n=5, sq=.76):
    """단풍의 잎 뭉치 하나마다 납작한 공 여럿을 겹쳐 뭉게뭉게하게. P: [x y z, 반지름, 두께, 밝기]"""
    r = np.random.default_rng(seed); L = []
    for x, y, z, R, h, up in P:
        R, h = R * 1.05, h * 1.60; L.append((x, y - h * .08, z, R * 1.02, sq, r.random() * 3, h * .62, h * .36, up - .05)); t0 = r.random() * 6.283
        for i in range(n): t = t0 + i * 6.283 / n + r.uniform(-.4, .4); d = R * r.uniform(.56, .72); L.append((x + np.sin(t) * d, y + h * r.uniform(-.24, .24), z + np.cos(t) * d, R * r.uniform(.44, .60), sq, r.random() * 3, h * r.uniform(.40, .56), h * .30, up + r.uniform(-.03, .06)))
        for i in range(2): L.append((x + r.uniform(-.36, .36) * R, y + h * r.uniform(.34, .56), z + r.uniform(-.36, .36) * R, R * r.uniform(.38, .52), sq, r.random() * 3, h * .54, h * .34, up + .05))
    return L
def maple_leaf(): return leaves(Vox((-72, 90, -72), (72, 216, 72), 1), clouds(MP, 3), MAPLE, 3, leaf=(4.4, 1.7), edge=.26, wob=.16, side=.12, base=.0, rise=.94, bend=1.6, mess=.09, tip=.27)
def maple(): return trunk('maple', 178, 3, [(118, 2, 156, 24, 3.2), (112, -8, 138, -26, 3.2), (106, 5, 122, -22, 2.4), (150, -10, 172, 8, 2.4), (150, 14, 168, -8, 2.4)])
def leaves(v, L, cols, seed, leaf=(4., 2.), edge=.10, mess=.07, under=.08, side=.12, wob=.10, base=.02, rise=.74, bend=1.25, small=60, tip=.34):
    """잎 한 장 한 장. 점을 엇갈리게 흩어 놓고 칸마다 가장 가까운 점(가로로 긴 마름모 거리)에 붙이면, 점마다 끝이 뾰족한 잎 조각 하나를 차지한다. 점이 뭉치 안에 들면 그 잎이 통째로 생기므로
    겉선도 잎 모양으로 들쭉날쭉하고, 잎 하나는 한 빛깔이다. L: 납작한 공 [x y z, 긴 반지름, 짧은 비율, 긴 쪽 각도, 위로 두께, 아래로 두께, 밝기]"""
    r = np.random.default_rng(seed); w, t = leaf; lo = v.lo.astype(float); hi = lo + np.array(v.n); pts = []
    for k, y in enumerate(np.arange(lo[1], hi[1], t)):
        g = [np.arange(lo[q] - w * (1 - k % 2), hi[q] + w, 2 * w) for q in (0, 2)]; X, Z = (a.ravel() for a in np.meshgrid(*g, indexing='ij')); n = X.size; pts.append(np.stack([X + r.uniform(-.45, .45, n) * w, y + r.uniform(-.4, .4, n) * t, Z + r.uniform(-.45, .45, n) * w], 1))
    pts = np.concatenate(pts); best = np.full(len(pts), 9.); tone = np.zeros(len(pts)); rough = r.uniform(-edge, edge, len(pts))
    for x, y, z, R, sq, az, hu, hd, up in L:
        ca, sa = np.cos(az), np.sin(az); dx, dy, dz = pts[:, 0] - x, pts[:, 1] - y, pts[:, 2] - z; a, b = (dx * ca + dz * sa) / R, (dz * ca - dx * sa) / (R * sq); th = np.arctan2(b, a); f = r.random(2) * 6.283
        q = np.hypot(a, b) / (1 + wob * np.sin(th * 3 + f[0]) + wob * .7 * np.sin(th * 5 + f[1])); e = dy / np.where(dy > 0, hu, hd); d = np.hypot(q, e) + rough; m = d < best; best[m] = d[m]; tone[m] = (base + rise * np.clip((dy + hd) / (hu + hd), 0, 1.1) ** bend - side * dx / R + up)[m]
    tone += r.uniform(-mess, mess, len(pts)); keep = best < 1; tree = cKDTree(pts / [w, t, w])
    c = np.zeros(v.n, bool); ij = np.clip(np.floor(pts[keep] - lo).astype(int), 0, np.array(v.n) - 1); c[tuple(ij.T)] = True; c = nd.binary_dilation(c, np.ones((2 * int(w) + 3, 2 * int(t) + 3, 2 * int(w) + 3), bool)); at = np.argwhere(c); xyz = at + lo + .5
    _, who = tree.query(xyz / [w, t, w], p=1, workers=-1); on = keep[who]; at, who, xyz = at[on], who[on], xyz[on]; T = np.full(v.n, -9., np.float32); T[tuple(at.T)] = tone[who]; low = at[((xyz[:, 1] - pts[who, 1]) < -t * .40) & (at[:, 1] < v.n[1] - 1)]; low = low[T[low[:, 0], low[:, 1] + 1, low[:, 2]] > -5]; T[tuple(low.T)] -= under          # 잎마다 아랫줄은 위 잎의 그늘
    for _ in range(1):          # 한 칸짜리 돌기와 구멍을 고르게
        on = T > -5; f = nd.uniform_filter(on.astype(np.float32), 3); T[on & (f < tip)] = -9; add = ~on & (f > .55); T[add] = nd.maximum_filter(T, 3)[add]
    lab, k = nd.label(T > -5); big = np.bincount(lab.ravel()); T[big[lab] < small] = -9; shade(v, T > -5, cols, np.clip(T, 0, .999), grain=.02); return v          # 떨어져 나온 부스러기는 지운다
def pads(P, seed, hd=2.6):
    """소나무의 층 하나마다 그 위에 얹힌 작은 뭉치들. P: [x y z, 긴 반지름, 짧은 비율, 긴 쪽 각도, 두께, 밝기]"""
    r = np.random.default_rng(seed); L = []
    for x, y, z, R, sq, az, h, up in P:
        ca, sa = np.cos(az), np.sin(az); L.append((x, y, z, R, sq, az, h * .55, hd, up - .04))
        for da, db, k, hk in [(s * (.50 + .14 * r.random()), (r.random() - .5) * .6, .42 + .10 * r.random(), .62 + .30 * r.random()) for s in (-1, 1)] + [((r.random() - .5) * .7, s * .46, .40 + .1 * r.random(), .74 + .3 * r.random()) for s in (-1, 1)] + [(s * (.08 + .2 * r.random()), (r.random() - .5) * .3, .38 + .08 * r.random(), 1.05 + .25 * r.random()) for s in (-1, 1)]:
            a, b = da * R, db * R * sq; L.append((x + a * ca - b * sa, y + .6, z + a * sa + b * ca, R * k, (1 + sq) / 2, az, h * hk, hd + .5, up + .03))
    return L
PP = [(-7, 206, 0, 22, .72, 0, 7., .06), (-27, 194, 3, 21, .70, .12, 6.5, .05), (14, 193, -2, 25, .66, -.08, 7.5, .03), (-4, 194, -19, 20, .72, .2, 6.5, 0), (31, 180, 1, 24, .68, .08, 6.5, 0), (-31, 167, 1, 25, .68, -.06, 7, .04), (17, 153, 5, 18, .74, .12, 6., .01), (33, 145, -2, 15, .74, -.15, 5.5, -.02), (-31, 133, 2, 16, .76, .08, 5.5, .03), (-3, 169, -28, 18, .8, 1.3, 6.5, -.01), (13, 171, 22, 14, .8, 1.3, 5.5, 0), (4, 184, 24, 13, .8, 1.3, 5, .02)]
def pine_leaf(): return leaves(Vox((-62, 116, -62), (62, 228, 62), 4), pads(PP, 9), PINE, 9, leaf=(3.2, 1.7), rise=.70)
def pine(): return trunk('pine', 202, 5, [(180, -24, 193, 2, 2.4), (180, 14, 192, -2, 2.4), (182, -4, 194, -15, 2.2), (166, 28, 179, 1, 2.6), (152, -27, 166, 1, 2.6), (136, 17, 152, 4, 2.4), (134, 30, 144, -2, 2.), (122, -27, 132, 2, 2.2), (150, -4, 168, -23, 2.4), (150, 12, 170, 18, 2.2)])
def persimmon():
    A, on = pic('persimmon'); k = on & (A[..., 0] < A[..., 1] * 1.35) & (np.arange(A.shape[1]) > 94); G = lambda a: nd.gaussian_filter(a, 1.6); soft = np.stack([G(A[..., c] * k) for c in range(3)], -1) / np.maximum(G(k.astype(float)), 1e-3)[..., None]; A = np.where(k[..., None], A * .45 + soft * .55, A)          # 가지의 밝은 줄은 층진 겉면에서 토막나 보이므로 둘레와 섞는다
    S = spread(A, on); h = balls(on); w = 110; v = Vox((-56, 0, -56), (56, 186, 56), 4); j = np.clip(v.Y.astype(int), 0, 184); i = np.clip((v.X + 55).astype(int), 0, w - 1); m = (np.abs(v.Z) < h[i, j]) & (np.abs(v.X) < 55) & (v.Y < 185)
    stem = nd.binary_opening(on & (S[..., 0] < 190), np.ones((7, 1))); mid = np.array([np.flatnonzero(stem[:, y]).mean() if stem[:, y].any() else np.nan for y in range(185)]) + .5 - 55; half = np.array([stem[:, y].sum() / 2 for y in range(185)], float); y = np.arange(185); ok = ~np.isnan(mid) & (y < 112) & (half > 4); half = np.where(y < 112, np.interp(y, y[ok], half[ok]), 0); mid = nd.gaussian_filter1d(np.interp(y, y[ok], mid[ok]), 2.); v.on |= m; v.c[m] = S[i, j][m]; k = m & (v.Y < 96) & (np.abs(v.X - mid[j]) < half[j] + 1); v.c[k] = around(v, S, mid, 0, half)[k]
    # 가지: 그림에서 줄기를 걷어 내면 가지마다 한 덩이로 떨어진다. 가지마다 앞이나 뒤로 기울여 뻗게 하고, 앞뒤로 뻗는 가지는 다른 가지를 줄기 둘레로 돌려 붙인다
    xs = np.interp(y, [0, 60, 73, 80, 87, 95, 104, 112, 118, 126, 135, 143, 148], [mid[0], mid[60], mid[73], 53 - 55, 53 - 55, 52 - 55, 51 - 55, 51 - 55, 54 - 55, 57 - 55, 56 - 55, 60 - 55, 61 - 55]); fat = np.interp(y, [60, 90, 104, 118, 135, 148], [6, 5, 5, 4., 3.4, 2.6]); II, JJ = np.ogrid[:w, :185]; core = on & (np.abs(II + .5 - 55 - xs[JJ]) < fat[JJ]) & (JJ < 149) | on & (JJ < 96) & (np.abs(II + .5 - 55 - mid[JJ]) < 10)
    up = on & ~core & (JJ > 66); lab, n = nd.label(up, np.ones((3, 3))); big = np.bincount(lab.ravel(), minlength=n + 1); lab = np.where(big[lab] > 60, lab, 0); near = nd.distance_transform_edt(lab == 0, return_distances=False, return_indices=True); lab = np.where(up, lab[near[0], near[1]], 0); edge = nd.binary_dilation(core, np.ones((3, 3)), iterations=2)
    red = (S[..., 0] > 190) & (S[..., 1] < 150) & (S[..., 0] > S[..., 1] * 1.45) & on; fruit, many = nd.label(nd.binary_opening(red, np.ones((3, 3)))); limbs = {}
    for t in np.unique(lab[lab > 0]):
        a = np.argwhere((lab == t) & (JJ < 183)); root = a[edge[a[:, 0], a[:, 1]]]; limbs[t] = (a, (root if len(root) else a).mean(0))
    v.on[...] &= ~((v.Y > 66) & ~core[i, j]); r = np.random.default_rng(8); order = sorted(limbs, key=lambda t: limbs[t][1][1])
    def grow(t, lean, turn=0., size=1., lift=0.):
        a, (rx, ry) = limbs[t]; ca, sa = np.cos(turn), np.sin(turn); d = np.maximum(0, np.hypot(a[:, 0] - rx, a[:, 1] - ry) - 3); f = fruit[a[:, 0], a[:, 1]]
        for q in np.unique(f[f > 0]): d[f == q] = d[f == q].mean()          # 열매는 기울이지 않고 통째로 옮긴다
        zc = lean * d * (1.12 - .12 * d / 40); hh = np.maximum(h[a[:, 0], a[:, 1]], .8); bx = xs[int(ry)]
        for u0 in (.25, .75):
            for w0 in (.25, .75):
                for e in np.linspace(-1, 1, 13): uu, ww = (a[:, 0] + u0 - 55 - bx) * size, (zc + e * (hh - .3)) * size; P = np.stack([bx + uu * ca - ww * sa, ry + (a[:, 1] + w0 - ry) * size + lift, uu * sa + ww * ca], 1); q = np.floor(P).astype(int) - v.lo; ok = ((q >= 0) & (q < v.n)).all(1); q = q[ok]; free = ~v.on[tuple(q.T)]; q = q[free]; v.on[tuple(q.T)] = True; v.c[tuple(q.T)] = S[a[ok][free, 0], a[ok][free, 1]]
    for t, lean in zip(order, (-.55, .50, .42, -.45, .32, -.50, .3, -.3)): grow(t, lean)
    grow(order[0], .10, 1.20, .88, 12); grow(order[1], .10, 1.85, .84, 8)          # 하나는 앞으로, 하나는 뒤로
    k = v.on & (v.c[..., 0] > 200) & (v.c[..., 1] < 150); v.s[k] = .4
    for t in range(5): a = t * 1.257; k = v.cap((mid[0] + np.sin(a) * 11, 0, np.cos(a) * 10), (mid[12] + np.sin(a) * 2, 14, np.cos(a) * 2), 1.8, 2.8) & ~v.on; v.clay(k, [0x393337, 0x534748, 0x6e5c57, 0x927a69])
    return v

# ---- 바위와 벼랑
CLIFF = [0x2d334c, 0x353b56, 0x3f4561, 0x4a4e69, 0x575870, 0x65637a, 0x746f85, 0x857d8f, 0x988f9d, 0xab9fab, 0xbbaeb7]
def boulders(v, L, bow=2.4, crack=1.2):
    """깎아지른 바위 여럿: [밑동 가운데 x z, 반지름, 키, 윗면이 기운 쪽, 옆으로 늘인 비율, 오른쪽으로 기운 정도, 뒤로 기운 정도]. 그림처럼 윗면은 보는 쪽으로 비스듬히 숙여 환하고, 왼쪽 면은 밝고 오른쪽 면은 짙다. 돌려주는 값은 [채울 곳, 밝기, 윗면인지]"""
    r = np.random.default_rng(v.seed); best = np.full(v.n, 1e9, np.float32); next_ = best.copy(); tone = np.zeros(v.n, np.float32); top = np.zeros(v.n, bool); wave = (v.soft - .5) * bow
    for x, z, R, h, tilt, sx, lx, lz in L:
        P = []; k = r.integers(5, 7); a0 = r.random() * 6.283; lit = lambda a: .5 + .5 * np.cos(a + .95)          # 옆면의 밝기: 왼쪽 앞이 가장 밝다
        for i in range(k): a = a0 + (i + (r.random() - .5) * .5) * 6.283 / k; up = (.05 + r.random() * .16) * min(1, 60 / h); P.append((np.sin(a) * np.cos(up), np.sin(up), np.cos(a) * np.cos(up), R * (.84 + r.random() * .20) * np.cos(up) + h * .45 * np.sin(up), .00 + .38 * lit(a) + .18 * r.random(), 0))
        for i in range(3): a = -.5 + (i - 1) * 1.5 + (r.random() - .5) * .9; up = .50 + r.random() * .30; P.append((np.sin(a) * np.cos(up), np.sin(up), np.cos(a) * np.cos(up), R * (.52 + r.random() * .34) * np.cos(up) + h * np.sin(up) - R * .10, .32 + .30 * lit(a) + .10 * r.random(), 0))
        q = .30 + r.random() * .26; P.append((np.sin(tilt) * np.sin(q), np.cos(q), np.cos(tilt) * np.sin(q), h * np.cos(q), .78 + .13 * r.random(), 1)); lo = np.maximum(0, np.floor(np.array([x - R * sx * 1.35 + min(0, lx * h), 0, z - R * 1.35 - lz * h]) - v.lo).astype(int)); hi = np.ceil(np.array([x + R * sx * 1.35 + max(0, lx * h), h + R * .7 + 3, z + R * 1.35]) - v.lo).astype(int)
        s = tuple(slice(p, max(p, q)) for p, q in zip(lo, hi)); Y = v.Y[s]; X, Z = (v.X[s] - x - lx * Y) / sx, v.Z[s] - z + lz * Y; e = np.full(X.shape, -1e9, np.float32); t = np.zeros(X.shape, np.float32); u = np.zeros(X.shape, bool)
        for (px, py, pz, k_, tn, up) in P: d = px * X + py * Y + pz * Z - k_ + wave[s] * (.35 if up else 1); m = d > e; e = np.where(m, d, e); t = np.where(m, tn, t); u = np.where(m, bool(up), u)
        m = e < best[s]; next_[s] = np.where(m, best[s], np.minimum(next_[s], e)); best[s] = np.where(m, e, best[s]); tone[s] = np.where(m, t + (r.random() - .5) * .08, tone[s]); top[s] = np.where(m, u, top[s])
    on = best < 0; return on, tone - .14 * (next_ < crack) * ~top, top & on
def cliff(seed, W=148, H=140, D=56):
    """벼랑: 앞은 낮고 뒤로 갈수록 높아지는 바위 무더기 다섯 줄. 그림처럼 바위 하나가 1미터 안팎이고 모두 오른쪽 위로 비스듬히 뻗는다. 윗면은 볕을 받아 자줏빛 도는 밝은 잿빛, 옆면은 면마다 다른 짙은 남빛"""
    r = np.random.default_rng(seed); v = Vox((-W // 2 - 8, 0, -D // 2 - 8), (W // 2 + 16, H + 8, D // 2 + 9), seed); L = []
    for row, (z, n, lo, hi, R) in enumerate(((.42, 6, .10, .30, 12.), (.25, 5, .17, .46, 14.), (.06, 5, .36, .64, 15.5), (-.14, 4, .60, .82, 18.), (-.32, 4, .82, 1., 20.))):
        for i in range(n):
            x, q, k, h, sx, lx = (i - (n - 1) / 2) * W / n * 1.02 + (r.random() - .5) * 7 + (row % 2) * 6, z * D + (r.random() - .5) * 6, R * (.80 + r.random() * .38), H * (lo + (hi - lo) * r.random()), 1.05 + .6 * r.random(), .05 + .13 * r.random(); L.append((x - lx * h * .5, q, k, h, -.15 - r.random() * .9, sx, lx, .04 + .06 * r.random()))
            if row and r.random() < .8: L.append((x - lx * h * .5 + (r.random() - .5) * k * 1.5, q + k * .62, k * (.48 + .25 * r.random()), h * (.35 + r.random() * .45), -.15 - r.random() * .9, 1.2 + .7 * r.random(), lx, .04))              # 허리에 걸친 작은 턱
    on, t, top = boulders(v, L, 1.4, 1.1); t = t + (v.soft - .5) * .10 - np.clip(1 - v.Y / 48, 0, 1) * np.where(top, .24, .12)          # 그림처럼 밑으로 갈수록 어둡게
    shade(v, on, CLIFF, t, grain=.03); return v
def rock(k, mirror=False, deep=.8, slab=False, seed=1):
    """그림의 바위: 평평한 윗면과 비스듬히 깎인 옆면 여럿. 옆면마다 그림의 빗금 진 앞면을 펴 바르고, 밝은 줄은 조금 내민다"""
    A, on = art('slab') if slab else pic('rock_a'); A = A[::-1] if mirror else A; on = on[::-1] if mirror else on; w, h = on.shape; rim = 19 if slab else 36; S = spread(A, on & ~((A[..., 0] > A[..., 2] * 1.2) & (np.arange(h) < 12)))          # 밑동에 그려진 풀은 지운다
    r = np.random.default_rng(seed); side = S[:, :rim + 1]; side = spread(side, (lum(side) < 132) & on[:, :rim + 1] & (np.abs(np.arange(w) - w / 2)[:, None] < w * .40)); L = nd.gaussian_filter(lum(side), .7); W, HH = int(w * k), int((rim + 9) * k)
    v = Vox((-W // 2 - 3, 0, -int(W * deep) // 2 - 3), (W // 2 + 3, HH, int(W * deep) // 2 + 3), 3 + seed); y, x, z = v.Y / k, v.X / k, v.Z / k; n = 7; a0 = r.random() * .5 - .25; best = np.full(v.n, -1e9, np.float32); u = np.zeros(v.n, np.float32); flat = np.zeros(v.n, bool); lit = flat.copy()
    for i in range(n):                                                                          # 옆면: 위로 갈수록 안으로 기운다
        a = a0 + (i + (r.random() - .5) * .34) * 6.283 / n; c, q = np.cos(a), np.sin(a); far = np.hypot(q * w / 2, c * w / 2 * deep) * (.90 + .10 * r.random()); lean = (.20 if slab else .28) * (.7 + .7 * r.random()); t = q * -z + c * x; col = np.clip((t + (r.random() - .5) * w * .34) * (1 if c > -.2 else -1) + w / 2, 2, w - 3).astype(int)
        d = q * x + c * z - far + lean * y * (far / (w / 2)); d = d - np.clip((L[col, np.clip(y.astype(int), 0, rim)] - 78) / 30, -.7, 1) * 1.3; m = d > best; best = np.where(m, d, best); u = np.where(m, col, u)
    for i in range(5):                                                                          # 어깨: 옆면과 윗면 사이의 밝은 빗면
        a = r.random() * 6.283; up = .75 + .35 * r.random(); c, q = np.cos(a), np.sin(a); far = np.hypot(q * w / 2, c * w / 2 * deep) * (.62 + .12 * r.random()); d = (q * x + c * z) * np.cos(up) + y * np.sin(up) - far * np.cos(up) - rim * np.sin(up) * .98; m = d > best; best = np.where(m, d, best); lit = np.where(m, True, lit)
    d = y - (rim + 2.4 + x * .03 - z * .05 + np.round((v.soft - .5) * 3) * .5); m = d > best; best = np.where(m, d, best); flat = m & (best < 0); v.on = best < 0; j = np.clip(y.astype(int), 0, rim); v.c[:] = side[u.astype(int), j]
    k1 = lit & ~flat; v.c[k1] = np.array([[104, 99, 122], [120, 113, 134], [136, 128, 144.]])[np.clip((v.soft[k1] * 3).astype(int), 0, 2)]
    T = S[:, rim + 2:]; tw, th = T.shape[:2]; R = w * .38; ii = np.clip((x / R * .5 + .5) * w * .46 + w * .27, 0, w - 1).astype(int); jj = np.clip((.5 - z / (R * deep) * .5) * th, 0, th - 1).astype(int); C = T[ii, jj]; C = np.where(((lum(C) < 100) & (C[..., 2] > C[..., 0]) | (C[..., 0] > C[..., 1] * 1.3))[..., None], np.array([150, 138, 150.]), C); v.c[flat] = C[flat] * .80; v.c = v.c.astype(np.float32); return v
def pebbles():
    A, on = pic('pebbles'); S = spread(A, on); w = A.shape[0]; v = Vox((-21, 0, -12), (21, 21, 12), 3)
    for x, z, rx, h in ((-12.4, 2, 7.6, 10.5), (.6, -1.4, 9.6, 17.5), (13, 1.6, 7.4, 10.5)):
        m = v.ell((x, 0, z), (rx, h, rx * .88), 2.7); X, Z = v.X - x, v.Z - z; side = np.abs(Z) < np.abs(X); q = np.where(side, np.where(X > 0, -Z, Z), np.where(Z > 0, X, -X)) + x; v.on |= m; v.c[m] = S[np.clip((q + w / 2).astype(int), 0, w - 1), np.clip(v.Y.astype(int), 0, A.shape[1] - 1)][m]
    return v
def hill(seed):
    v = Vox((-60, 0, -10), (60, 34, 10), seed); x = v.X; h = 14 + 9 * np.sin(x * .07 + seed) + 6 * np.sin(x * .17 + seed * 2) + 3 * np.sin(x * .41 + seed); h *= np.clip(1.25 - (np.abs(x) / 60) ** 2, 0, 1); m = v.Y < h - np.abs(v.Z) * 1.1; v.put(m, [0x4a4f78, 0x5c6190, 0x7479a4], up=.5, grain=.2); return v

# ---- 풀: 빛깔과 크기는 그림에서, 모양은 잎 하나하나가 사방으로 휘어 나오게. k=2 는 멀리용(칸이 두 배)
GRASS = [0x5f5560, 0x6e5a56, 0x93694c, 0xaf7f46, 0xd69747, 0xeca54f, 0xf1ab51, 0xfab45a, 0xfbac5e, 0xfaa361]; DRY = [0x5f5560, 0x6a5a5e, 0x7e5e52, 0x93694c, 0xbb8547, 0xd69747, 0xe29e4c, 0xf1965c]
LEAF = [0x6a5f6a, 0x6a5f68, 0x776658, 0x94754b, 0xc88e47, 0xe29e4c, 0xeca54f, 0xeca54f, 0xf1965c]; DIM = [0x665c68, 0x6a6070, 0x716468, 0x7d6a5e, 0x776551, 0x94754b, 0xbb8547, 0xe09050]; STALK = [0x6a5f68, 0x7a6468, 0xa27948, 0xc88e47, 0xbb8547, 0x75595b]; PLUME = [0xcf9678, 0xdfae8e, 0xeec6a6, 0xf3d2b5, 0xf5dabf]
RED = [0x5e3440, 0x873b46, 0xa53e43, 0xc24741, 0xe15a45, 0xef684d, 0xf5795a]; TWIG = [0x574147, 0x683f47, 0x774247]; STEM = [0x5f5560, 0x665c66, 0x73615e, 0x7f6c56, 0x816a4d, 0xaf7f46]
class Sprig:
    """풀 한 포기: 뿌리에서 나온 가지 하나를 path(t) 로 따라가며 칸을 채운다"""
    def __init__(s, wide, tall, k, seed): s.k = k; n = -(-wide // k) + 2; s.v = Vox((-n, 0, -n), (n, -(-tall // k) + 2, n), seed); s.r = np.random.default_rng(seed)
    def cell(s, p, c):
        q = np.floor(np.asarray(p, float) / s.k).astype(int) - s.v.lo
        if (q < 0).any() or (q >= s.v.n).any() or s.v.on[tuple(q)]: return
        s.v.on[tuple(q)] = True; s.v.c[tuple(q)] = rgb(c)
    def blade(s, a, reach, high, cols, root=2.2, bend=1.7, droop=0., t1=1.):
        """a 뻗는 쪽, reach 옆으로 나간 길이, high 높이, droop 끝이 처지는 정도. 끝점과 방향을 돌려준다"""
        c, q = np.cos(a), np.sin(a); at = lambda t: np.array([c * (root + reach * t ** bend), high * (t * (1 + droop) - droop * t ** 3), q * (root + reach * t ** bend)])
        for t in np.linspace(0, t1, int(max(high, reach) * 3 / s.k) + 2): s.cell(at(t) + [.5, 0, .5], cols[min(len(cols) - 1, int(t * len(cols)))])
        return at
    def ball(s, p, r, cols, up=.5, rag=0.):
        """작은 덩이: 윗면은 밝고 아래는 어둡게"""
        p = np.asarray(p, float) + [.5, 0, .5]; r = np.maximum(r, .55 * s.k); lo = np.floor((p - r) / s.k).astype(int); hi = np.ceil((p + r) / s.k).astype(int)
        for i in np.ndindex(*(hi - lo + 1)):
            q = (lo + i + .5) * s.k; d = (q - p) / r
            if d @ d < 1 and not (rag and d @ d > .45 and s.r.random() < rag): s.cell(q, cols[int(np.clip((.5 + up * d[1] + (s.r.random() - .5) * .25) * len(cols), 0, len(cols) - 1))])
def both_sizes(make):
    v = make(1); v.far = make(2); return v
def tuft(seed, lean=0., n=13):
    """풀 한 포기(너비 16칸, 키 12칸): 가운데는 곧고 길게, 둘레는 낮게 눕는다. lean 이면 한쪽으로 쏠린다"""
    def make(k):
        g = Sprig(11, 14, k, seed); r = g.r; m = n if k == 1 else 0
        for i in range(0 if k == 1 else 6):          # 멀리용: 칸이 굵으니 잎을 몇 가닥만, 밑에서 벌어져 곧게 서게 해 한 덩어리로 뭉치지 않게
            a = i * 1.2566 + seed; tilt = 1 + lean * np.cos(a); far = 0 if i == 0 else 4.3 + 1.3 * r.random(); g.blade(a, far * tilt, (12.2 if i == 0 else 10.4 - 5. * r.random()) * (1 + .08 * lean * np.cos(a)), GRASS[1:] if i % 3 else DRY[1:], root=.2, bend=.5)
        for i in range(m):
            q = i / m; a = i * 2.39996 + r.random() * .5; tilt = 1 + lean * np.cos(a); high = (12.2 - 7. * q ** 1.1) * (.86 + .28 * r.random()) * (1 + .08 * lean * np.cos(a)); g.blade(a, (1. + 5.6 * q ** .8) * tilt, high, GRASS if r.random() < .68 else DRY, root=.4 + 2.2 * q, bend=1.15, droop=.30 * q + .25 * max(0, lean * np.cos(a)))
        return g.v
    return both_sizes(make)
def reed(seed, plumes=6, lean=0.):
    """억새(35칸): 밑에는 긴 잎이 활처럼 휘고, 그 위로 깃털 같은 하얀 이삭이 부챗살처럼 벌어져 끝으로 갈수록 바깥으로 숙인다"""
    def make(k):
        g = Sprig(24, 40, k, seed); r = g.r; m = 17 if k == 1 else 7; turn = r.random() * 6.283
        for i in range(m):
            q = i / m; a = i * 2.39996 + r.random() * .5; g.blade(a, 4. + 9.5 * q ** .7 * (.8 + .4 * r.random()), 18. - 9.5 * q + 2 * r.random(), (LEAF if r.random() < .6 else DIM)[k - 1:], root=.5 + 2.2 * q, bend=1.15, droop=.4 + .7 * q)
        for i in range(plumes):          # 이삭: 배가 부르고 끝이 뾰족한 깃털. 가운데 하나는 곧게, 셋은 비스듬히, 나머지는 더 눕는다
            ring = 0 if i == 0 else 1 if i < 4 else 2; a = turn + (i * 2.0944 + r.random() * .4 if ring < 2 else 1.05 + i * (6.283 / max(1, plumes - 4)) + r.random() * .5); side = 1 + lean * np.cos(a); tilt = ((.10, .42, .78)[ring] + (r.random() - .5) * .16) * side; stalk, long = (19., 15., 13.)[ring] + r.random() * 1.5, (17., 15.5, 12.5)[ring] * (.92 + .16 * r.random()); fat = (2.55, 2.35, 2.05)[ring]
            c, q = np.cos(a), np.sin(a); foot = np.array([c * np.sin(tilt * .72), np.cos(tilt * .72), q * np.sin(tilt * .72)]) * stalk
            for t in np.linspace(0, 1, int(stalk * 2 / k)): g.cell(foot * t + [.5, 0, .5], STALK[min(5, int(t * 6))])
            if k > 1:          # 멀리용: 칸이 굵어 결은 빼고, 끊긴 데 없이 이어진 줄기에 배만 도톰하게
                p = foot.copy(); line = []; n = int(long * 2); beside = np.array([0, 0, k] if abs(c) > abs(q) else [k, 0, 0]) * (1 if r.random() < .5 else -1)
                for j in range(n + 1):
                    x = j / n; w = tilt + .42 * x ** 1.3 * (.6 + ring * .5); at = np.floor((p + [.5, 0, .5]) / k).astype(int); was = line[-1][0] if line else at
                    if not line: line.append((at, x))
                    while (was != at).any(): d = at - was; i0 = int(np.argmax(np.abs(d))); was = was.copy(); was[i0] += np.sign(d[i0]); line.append((was, x))
                    p = p + np.array([c * np.sin(w), np.cos(w), q * np.sin(w)]) * long / n
                while ring < 2 and len(line) > 2 and line[-1][0][1] == line[-2][0][1]: line.pop()          # 끝이 옆으로 꺾이지 않게
                for u, x in line:
                    g.cell((u + .5) * k, PLUME[int(np.clip(1.2 + 3.4 * x, 1, 4))])
                    if .10 < x < .60 - .1 * ring: g.cell((u + .5) * k + beside, PLUME[int(np.clip(.6 + 3. * x, 0, 3))])
                continue
            n = int(long * 2.2 / k); p = foot.copy()
            for j in range(n + 1):
                x = j / n; w = tilt + .42 * x ** 1.3 * (.6 + ring * .5); step = np.array([c * np.sin(w), np.cos(w), q * np.sin(w)]); R = max(.55 * k, fat * 1.62 * (x + .03) ** .5 * (1 - x) ** .72); up = np.array([-c * np.cos(w), np.sin(w), -q * np.cos(w)])
                L = int(np.ceil(R / k)) + 1; base = np.floor(p / k)
                for d in np.ndindex(2 * L + 1, 2 * L + 1, 2 * L + 1):
                    u = (base + np.array(d) - L + .5) * k; e = u - p - [.5, 0, .5]; f = e @ step
                    if abs(f) > .6 * k: continue
                    o = np.linalg.norm(e - f * step)
                    if o < R: g.cell(u, PLUME[int(np.clip(3.1 + 1.7 * (e @ up) / R + (.6 if x > .75 else 0) - 1.5 * (x < .12) - (1. if int(x * long * .9 + o * 1.1) % 3 == 0 and o > R * .3 else 0), 0, 4))])          # 깃털의 결: 비스듬한 줄마다 한 단계 어둡게
                p = p + step * long / n
        return g.v
    return both_sizes(make)
def bush(seed, high=17., rows=((5, 8.6, .30), (4, 6., .60), (1, 0., .98))):
    """붉은 덤불: 짧은 가지마다 단풍잎 같은 납작한 잎 뭉치가 층층이 얹힌다. rows: (뭉치 수, 가운데에서 거리, 높이 비율)"""
    def make(k):
        g = Sprig(16, 24, k, seed); r = g.r
        for w, (n, far, h) in enumerate(rows):
            for i in range(n):
                a = (i + w * .5 + r.random() * .3) / n * 6.283; at = g.blade(a, far, high * h, TWIG, root=.4, bend=.9, droop=.2, t1=.95); p = at(1.) + [0, .6 + r.random() * 1.2, 0]; R = 4.1 - .5 * w + r.random() * .5; f = r.random() * 6.283; m = int(np.ceil((R + 1) / k))
                for x, z in np.ndindex(2 * m + 1, 2 * m + 1):
                    X, Z = (x - m) * k, (z - m) * k; d = np.hypot(X, Z); lim = R * (.74 + .26 * np.cos(5 * (np.arctan2(Z, X) - f)))
                    if d > max(lim, .5 * k): continue
                    e = d / max(lim, 1e-3); y = p[1] + 1.6 * (1 - e ** 2) - (.8 if e > .8 else 0) - .10 * (np.cos(a) * X + np.sin(a) * Z) * (far > 0)
                    for q, c in ((0, 5 - e * 2.2 + r.random() * 1.2), (1, 1.6 - e), (2, .2)):
                        if q * 1. < 2.6 - 1.6 * e: g.cell((p[0] + X + .5, y - q * k, p[2] + Z + .5), RED[int(np.clip(c, 0, 6))])
        return g.v
    return both_sizes(make)
def daisy(seed, gold=1, n=4):
    """들국화(12칸): 낮은 잎 사이로 따로따로 핀 하얀 꽃 몇 송이와 작은 노란 꽃. n 하얀 꽃, gold 노란 꽃"""
    def make(k):
        g = Sprig(12, 15, k, seed); r = g.r; turn = r.random() * 6.283
        for i in range(n + gold):
            yes = i >= n; a = turn + (i * 6.283 / max(1, n - 1) if 0 < i < n else i * 2.7) + (r.random() - .5) * .5; far = (0 if i == 0 else 5.4 + 1.4 * r.random()) if not yes else 7.4; high = (10.5 if i == 0 else 8.4 - 1.5 * i + r.random()) if not yes else 3.6 + 1.5 * r.random()
            at = g.blade(a, far, max(high, 3.2), STEM, root=.4, bend=1.2, droop=.15, t1=.9); p = np.floor(at(1.)) + .5; petal = (0xfdc571, 0xfab45a) if yes else (0xfdedd3, 0xfce3c4); big = 2 if not yes and i < 3 else 1
            for x, z in np.ndindex(5, 5):
                X, Z = x - 2, z - 2; d = abs(X) + abs(Z)
                if d > (big if k == 1 else (big > 1)): continue
                g.cell((p[0] + X * k, p[1] + (d == 0) * .0 - (d > 1) * .6 - .3 * (np.cos(a) * X + np.sin(a) * Z) * (far > 0), p[2] + Z * k), (0xe8793f if not yes else 0xd37961) if d < 1 and (k == 1 or yes) else petal[(X + Z) % 2])
        for i in range(12 if k == 1 else 5): a = i * 2.39996; g.blade(a, 3. + 5. * r.random(), 3.4 + 4. * r.random(), STEM, root=.8 + r.random(), bend=1.3, droop=.4)
        return g.v
    return both_sizes(make)

H = 1.5708
ALL = dict(house=(house, .025), house_roof=(house_roof, .025), shed=(shed, .025), wall_a=(lambda: wall(False), .025), wall_b=(lambda: wall(True), .025), wall_end=(lambda: wall(False, 48), .025), post=(post, .025), **{f'fire_{k}{i}': (lambda k=k, i=i: fire(k == 'b', i), .025) for k in 'ab' for i in range(4)}, pagoda=(pagoda, .025), jars=(jars, .025), jar_big=(lambda: jar(33, 17, True), .025), jar_small=(lambda: jar(22, 13, True), .025), jar_open=(lambda: jar(17, 9.4, False), .025),
    angry=(lambda: jangseung('angry', 0, True), .025), gentle=(lambda: jangseung('gentle', 0), .025), sotdae=(sotdae, .025), logs=(logs, .025), mortar=(mortar, .025), basket=(basket, .025), bucket=(bucket, .025),
    maple=(maple, .025), maple_leaf=(maple_leaf, .025), pine=(pine, .025), pine_leaf=(pine_leaf, .025), persimmon=(persimmon, .025), rock_a=(lambda: rock(1.), .025), rock_b=(lambda: rock(.62, True, .9, seed=4), .025), rock_c=(lambda: rock(1., False, .66, True, 6), .025), cliff_a=(lambda: cliff(1), .05), cliff_b=(lambda: cliff(5), .05),
    grass_a=(lambda: tuft(3), .025), grass_b=(lambda: tuft(8, .8, 12), .025), grass_c=(lambda: tuft(21, .3, 15), .025), reed_a=(lambda: reed(5), .025), reed_b=(lambda: reed(9, 5, .3), .025), reed_c=(lambda: reed(14, 7), .025), bush_a=(lambda: bush(4), .025), bush_b=(lambda: bush(11, 14.5, ((6, 9.4, .30), (4, 5.6, .66), (1, 1., 1.))), .025), daisy_a=(lambda: daisy(6), .025), daisy_b=(lambda: daisy(13, 2, 3), .025), pebbles=(pebbles, .025), hill_a=(lambda: hill(1), 1.), hill_b=(lambda: hill(4), 1.))
FAR = dict(house_roof=2, shed=2, wall_a=1, wall_b=1, wall_end=1, post=1, pagoda=1, jars=1, angry=1, gentle=1, maple=2, maple_leaf=2, pine=2, pine_leaf=2, persimmon=2, rock_a=2, rock_b=2, rock_c=2, cliff_a=2, cliff_b=2, reed_a=1, reed_b=1, reed_c=1, bush_a=1, bush_b=1, logs=1, grass_a=1, grass_b=1, grass_c=1, daisy_a=1, daisy_b=1, pebbles=1, jar_big=1, jar_small=1, basket=1, mortar=1, bucket=1)          # 멀리용을 몇 단계 만들지
EASE = dict(house_roof=1, shed=1, maple=1, maple_leaf=2, pine=1, pine_leaf=2, persimmon=1, rock_a=2, rock_b=2, rock_c=2, cliff_a=2, cliff_b=2, pagoda=2, pebbles=2, jars=1, jar_big=2, jar_small=2, jar_open=2, angry=1, gentle=1, sotdae=1, logs=1, mortar=1, basket=1, bucket=1)          # 둥근 면을 얼마나 매끈하게 볼지(vox.mesh)
_W, _J, _R, _C = (.92, .95, 1.10), (.83, .91, 1.12), (1.08, 1.07, 1.05), (1.07, 1.03, 1.01)
TINT = dict(mortar=(.70, .68, .72), bucket=(.70, .69, .74), house_roof=(.93, .93, 1.04), shed=(.90, .89, .99), house=(1.04, 1.08, 1.24), wall_a=_W, wall_b=_W, wall_end=_W, post=(.93, .95, 1.06), jars=_J, jar_big=_J, jar_small=_J, jar_open=_J, pagoda=(.83, .85, .93), rock_a=_R, rock_b=_R, rock_c=_R, cliff_a=_C, cliff_b=_C, pine_leaf=(1.10, 1.02, .97), maple_leaf=(.92, .93, 1.02), angry=(1.05, 1.13, 1.26), gentle=(1.05, 1.13, 1.26))          # 빛을 받은 뒤의 빛깔이 그림과 같아지게 곱하는 값
SHADY = dict(grass_a=.45, grass_b=.45, grass_c=.45, daisy_a=.5, daisy_b=.5, reed_a=.42, reed_b=.42, reed_c=.42, bush_a=.7, bush_b=.7, cliff_a=.32, cliff_b=.32, maple_leaf=.6, pine_leaf=.66, shed=.66)          # 잎 사이의 그늘은 옅게
