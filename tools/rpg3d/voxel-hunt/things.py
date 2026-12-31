"""마을과 들판의 물건. 모양과 색은 레퍼런스 크기표(sizes.png)의 그림을 따른다: 도트 하나가 2.5cm.
사람 곁에 있는 물건은 도트 하나를 한 칸으로(2.5cm), 나뭇잎과 바위는 5cm, 벼랑은 10cm 로 빚는다.
그림이 있는 물건은 앞모습을 그림에서 그대로 비춰 칠하고(proj), 어두운 틈은 파고 기둥과 돌은 내밀어 입체로 만든다."""
import numpy as np
from vox import Vox, hsh, nd, rgb
from pic import art, pic, spread, balls
from people import ROPE, HORN
OAK = [0x4a2c28, 0x693d32, 0x8a5236, 0xab6539, 0xc98046, 0xe29a58]; STRAW = [0x8a5a2e, 0xa86c33, 0xc98435, 0xe29a3e, 0xf6b24a, 0xffcb66]; LID = [0x9c5d3f, 0xc47f4a, 0xda9557, 0xe5a262, 0xf0b56e]
MOSS = [0x6b5f34, 0x86783a, 0xa08c40]; ROCK = [0x2c2f4a, 0x383b58, 0x4a4a68, 0x5e5b78, 0x777088]; TOP = [0x8c8290, 0xa09498, 0xb3a5a4, 0xc4b4ac]
BARK = [0x452726, 0x653a32, 0x87533f, 0xad6a47, 0xc07c52]; MAPLE = [0x66222a, 0x78272c, 0x8a2e2e, 0x9f3a30, 0xb1442f, 0xc65135, 0xd9643b, 0xe97f47]; PINE = [0x2a3535, 0x334039, 0x3f4e3c, 0x4e5b3f, 0x616a42, 0x797b49, 0x958c50, 0xb8a25e]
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
def lids(v, S, Q, k):
    """돌담의 윗면: 앞줄과 뒷줄의 넓적한 덮개돌. 앞면 그림의 이음새를 그대로 이어받고 두 줄은 서로 어긋나게 맞물린다"""
    x, z = v.X[k], v.Z[k]; seam = 1.4 * np.sin(x * .19) + .9 * np.sin(x * .43 + 2) - .3; out = np.zeros((k.sum(), 3)); soft = v.soft[k]
    for A, side in ((S, 1), (Q, -1)):
        L = lum(A[:, 25:32]).mean(1); joint = L < np.median(L) - 17; run = np.cumsum(joint); base = np.array([np.median(A[(run == r) & ~joint, 29:32].reshape(-1, 3), 0) if ((run == r) & ~joint).any() else A[max(0, i - 1), 30] for i, r in enumerate(run)])
        m = (z - seam) * side > 0; i = np.clip((x[m] + 60 + 1.6 * np.sin(z[m] * .33 + run[np.clip((x[m] + 60).astype(int), 0, 119)] * 1.9)).astype(int), 0, 119); near = np.abs(z[m] - seam[m]); t = .92 + .16 * np.floor(soft[m] * 4) / 3 - .30 * joint[i] - .26 * (near < .9) + .05 * ((near > .9) & (near < 2)); out[m] = np.clip(base[i] * t[:, None], 0, 255)
    return out
def wall(flip, wide=120):
    # 그림의 높이에는 윗면이 들어 있다. 윗면이 따로 있는 입체는 그만큼(5칸) 낮고 얇아야 첫 화면에서 같은 키로 보인다
    A, on = pic('wall'); A, on = A[:, 5:], on[:, 5:]; A = A[::-1] if flip else A; on = on[::-1] if flip else on; S = spread(A, on); v = Vox((-61, 0, -11), (61, 34, 11), 2); F = relief(S, on, 60, 4.4, 7.2); F[:, 24:] = np.where(lum(S)[:, 24:] > 88, 9., 7.8); F = np.where(on, F, 0); f = look(v, F, -60); back = look(v, np.roll(F[::-1], 37, 0), -60); inx = np.abs(v.X) < 60
    m = inx & (v.Z < f[..., None]) & (v.Z > -back[..., None]); Q = np.roll(S[::-1], 37, 0); v.proj(m & (v.Z > 0), S, -60); v.proj(m & (v.Z < 0), Q, -60); k = m & (v.Y > 30) & (np.abs(v.Z) < 8.2); v.c[k] = lids(v, S, Q, k)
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
def crown(v, P, cols, seed, a=(1.5, 3.8), thick=(1, 2), teeth=0, wob=.16, base=.20, rise=.62, more=1., bumps=4, mess=.22, side=0., star=0.):
    """잎 뭉치: 납작한 뭉치마다 작은 잎 조각을 겹겹이 얹는다. 조각 하나는 한 빛깔이라 그림의 도트 뭉치처럼 보인다. P: [x y z, 반지름, 두께, 밝기]"""
    r = np.random.default_rng(seed); tone = np.full(v.n, -9., np.float32); L = []; hang = r.integers(0, teeth + 1, (v.n[0] // 2 + 1, v.n[2] // 2 + 1)).repeat(2, 0).repeat(2, 1)[:v.n[0], :v.n[2]]; Q = []
    for x, y, z, R, h, up in P:                                                            # 뭉치마다 작은 봉우리를 얹어 뭉게뭉게하게
        Q.append((x, y, z, R, h * .8, up - .05)); t0 = r.random() * 6.283
        for i in range(bumps): t = t0 + i * 6.283 / bumps + (r.random() - .5) * .8; d = R * (.42 + .16 * r.random()); k = .40 + .16 * r.random(); Q.append((x + np.sin(t) * d, y + h * (.10 + .30 * r.random()), z + np.cos(t) * d, R * k, h * .95, up + .02 + .06 * r.random()))
        Q.append((x + (r.random() - .5) * R * .3, y + h * .55, z + (r.random() - .5) * R * .3, R * .46, h * .9, up + .07))
    for x, y, z, R, h, up in Q:
        f = r.random(3) * 6.283; rim = lambda t: R * (1 + wob * np.sin(t * 3 + f[0]) + wob * .7 * np.sin(t * 5 + f[1]) + wob * .6 * np.sin(t * 9 + f[2])); q = np.hypot(v.X - x, v.Z - z) / rim(np.arctan2(v.X - x, v.Z - z)) / .84; dome = np.sqrt(np.clip(1 - q * q, 0, 1)); lo = y - h * .45; core = (q < 1) & (v.Y < lo + h * .92 * dome) & (v.Y > lo - h * .16 * dome); tone[core] = np.maximum(tone[core], .06)
        n = int(R * R * .30 * more) + 8
        for i in range(n): t, k = r.random() * 6.283, np.sqrt(r.random()); d = rim(t) * k; q = np.sqrt(1 - k * k); py = lo + h * 1.02 * q + (r.random() - .35) * 1.8; L.append((py, x + np.sin(t) * d, z + np.cos(t) * d, base + rise * (.30 + .70 * q) * (.55 + .45 * (py - lo) / h) + up - side * np.sin(t) * k + (r.random() - .5) * mess, t, k * k * .52))
        for i in range(int(n * .45)): t, k = r.random() * 6.283, .84 + .28 * r.random(); d = rim(t) * k; py = lo + h * .22 - h * .34 * r.random(); L.append((py, x + np.sin(t) * d, z + np.cos(t) * d, base - .04 + up + (r.random() - .5) * .16, t, .8))
        for i in range(n // 3): t, k = r.random() * 6.283, np.sqrt(r.random()) * .94; d = rim(t) * k; py = lo - h * .10 - h * .14 * np.sqrt(1 - k * k) * r.random(); L.append((py, x + np.sin(t) * d, z + np.cos(t) * d, .02 + r.random() * .12, t, .2))
    for py, px, pz, T, way, tilt in sorted(L):
        ax, az = a[0] + (a[1] - a[0]) * r.random(2) ** 1.3; cut = 1.05 + .55 * r.random(); th = r.integers(thick[0], thick[1] + 1); fall = tilt * ax if star else 0; wz = ax if star else az; lo = np.maximum(0, np.floor(np.array([px - ax - 1, py - th - teeth - 1 - fall, pz - wz - 1]) - v.lo).astype(int)); hi = np.ceil(np.array([px + ax + 1, py + 1 + fall, pz + wz + 1]) - v.lo).astype(int); s = tuple(slice(p, max(p, q)) for p, q in zip(lo, hi)); X, Y, Z = np.abs(v.X[s] - px), py - v.Y[s], np.abs(v.Z[s] - pz); m = (X < ax) & (Z < az) & (X / ax + Z / az < cut) if not star else np.hypot(v.X[s] - px, v.Z[s] - pz) < ax * (1 - star + star * np.abs(np.cos(2.5 * np.arctan2(v.Z[s] - pz, v.X[s] - px) + az * 9)) ** .8); Y = Y - ((v.X[s] - px) * np.sin(way) + (v.Z[s] - pz) * np.cos(way)) * tilt if star else Y; m = m & (Y > 0) & (Y < th + .6 * (tilt > .3) + hang[s[0], s[2]][:, None, :]); tone[s] = np.where(m, T - .10 * (Y > th), tone[s])
    shade(v, tone > -5, cols, tone, grain=0); return v
MP = [(-2, 191, 0, 21, 13, .08), (-18, 177, 8, 20, 10, .03), (18, 180, -4, 22, 10, .02), (0, 178, -21, 18, 9, 0), (-32, 150, 3, 20, 10, .02), (31, 154, -6, 20, 9, 0), (24, 131, 10, 19, 10, .02), (-31, 122, -5, 16, 9, -.02), (17, 111, 5, 9, 6, -.06), (-4, 152, -27, 15, 8, -.02)]
def maple_leaf(): return crown(Vox((-64, 90, -64), (64, 216, 64), 1), MP, MAPLE, 3, a=(3.2, 5.6), thick=(1, 2), teeth=1, more=.56, base=.09, rise=.74, mess=.13, side=.17, star=.50)
def maple(): return trunk('maple', 178, 3, [(118, 2, 156, 24, 3.2), (112, -8, 138, -26, 3.2), (106, 5, 122, -22, 2.4), (150, -10, 172, 8, 2.4), (150, 14, 168, -8, 2.4)])
def needles(v, P, cols, seed):
    """솔잎: 바닥이 판판한 구름 같은 층. 그림처럼 층마다 아래 테두리는 검푸르고 위로 갈수록 볕 받은 올리브빛이며, 띠의 가장자리는 물결치고 겉선은 세 칸씩 들쭉날쭉하다. P: [x y z, 긴 반지름, 짧은 비율, 긴 쪽 각도, 두께, 밝기]"""
    r = np.random.default_rng(seed); n = v.n; X, Y, Z = v.X[:, :1, :], v.Y, v.Z[:, :1, :]; tone = np.full(n, -9., np.float32)
    def cells(k, lo, hi): return r.uniform(lo, hi, (n[0] // k + 1, n[2] // k + 1)).repeat(k, 0).repeat(k, 1)[:n[0], :n[2]][:, None, :]
    def wave(size, lo, hi): a = nd.gaussian_filter(r.normal(size=(n[0], n[2])), size); a = (a - a.min()) / (a.max() - a.min()); return (lo + (hi - lo) * a)[::2, ::2].repeat(2, 0).repeat(2, 1)[:n[0], :n[2]][:, None, :]
    for x, y, z, R, sq, az, h, up in P:
        ca, sa = np.cos(az), np.sin(az); a, b = (X - x) * ca + (Z - z) * sa, (Z - z) * ca - (X - x) * sa; a, b = np.floor(a / 2) * 2 + 1, np.floor(b / 2) * 2 + 1; rough = cells(3, -.17, .17); top = np.full(X.shape, -99.); wide = np.zeros(X.shape)
        L = [(0, 0, 1., .42)] + [(s * (.46 + .16 * r.random()) * R, (r.random() - .5) * R * sq * .7, .36 + .12 * r.random(), .58 + .34 * r.random()) for s in (-1, 1)] + [((r.random() - .5) * R * .7, s * R * sq * .46, .36 + .1 * r.random(), .70 + .34 * r.random()) for s in (-1, 1)] + [(s * (.08 + .2 * r.random()) * R, (r.random() - .5) * R * .3, .32 + .08 * r.random(), 1.06 + .24 * r.random()) for s in (-1, 1)]
        for da, db, k, hk in L:
            u, w = (a - da) / (R * k), (b - db) / (R * k * (sq if k == 1 else (1 + sq) / 2)); t = np.arctan2(w, u); f = r.random(2) * 6.283; q = np.hypot(u, w) / (1 + .08 * np.sin(t * 4 + f[0]) + .06 * np.sin(t * 7 + f[1])) + rough; dome = np.sqrt(np.clip(1 - q * q, 0, 1)); top = np.where(q < 1, np.maximum(top, y + h * hk * dome ** .7), top); wide = np.maximum(wide, dome)
        top = top + np.round(cells(3, -1.5, 1.7)) * (wide > .12); low = y - .6 - 1.2 * wide - np.round(cells(3, 0, 4.4)) * (wide > .1); m = (Y < top) & (Y > low) & (wide > 0); rel = np.clip((Y - y + 1.6) / (h + 1.8), 0, 1.05)
        t = .0 + .70 * rel ** 1.2 + wave(3.6, -.13, .13) + cells(3, -.07, .07) - .20 * (X - x) / R + up; tone = np.where(m, np.maximum(t, tone), tone).astype(np.float32)
    lab, k = nd.label(tone > -5); big = np.bincount(lab.ravel()); tone[big[lab] < 60] = -9; shade(v, tone > -5, cols, np.clip(tone, 0, .999), grain=.03); return v          # 떨어져 나온 부스러기는 지운다
PP = [(-7, 206, 0, 22, .72, 0, 7., .06), (-27, 194, 3, 21, .70, .12, 6.5, .05), (14, 193, -2, 25, .66, -.08, 7.5, .03), (-4, 194, -19, 20, .72, .2, 6.5, 0), (31, 180, 1, 24, .68, .08, 6.5, 0), (-31, 167, 1, 25, .68, -.06, 7, .04), (17, 153, 5, 18, .74, .12, 6., .01), (33, 145, -2, 15, .74, -.15, 5.5, -.02), (-31, 133, 2, 16, .76, .08, 5.5, .03), (-3, 169, -28, 18, .8, 1.3, 6.5, -.01), (13, 171, 22, 14, .8, 1.3, 5.5, 0), (4, 184, 24, 13, .8, 1.3, 5, .02)]
def pine_leaf(): return needles(Vox((-62, 116, -62), (62, 228, 62), 4), PP, PINE, 9)
def pine(): return trunk('pine', 202, 5, [(180, -24, 193, 2, 2.4), (180, 14, 192, -2, 2.4), (182, -4, 194, -15, 2.2), (166, 28, 179, 1, 2.6), (152, -27, 166, 1, 2.6), (136, 17, 152, 4, 2.4), (134, 30, 144, -2, 2.), (122, -27, 132, 2, 2.2), (150, -4, 168, -23, 2.4), (150, 12, 170, 18, 2.2)])
def persimmon():
    A, on = pic('persimmon'); k = on & (A[..., 0] < A[..., 1] * 1.35) & (np.arange(A.shape[1]) > 94); G = lambda a: nd.gaussian_filter(a, 1.6); soft = np.stack([G(A[..., c] * k) for c in range(3)], -1) / np.maximum(G(k.astype(float)), 1e-3)[..., None]; A = np.where(k[..., None], A * .45 + soft * .55, A)          # 가지의 밝은 줄은 층진 겉면에서 토막나 보이므로 둘레와 섞는다
    S = spread(A, on); h = balls(on); w = 110; v = Vox((-56, 0, -56), (56, 186, 56), 4); j = np.clip(v.Y.astype(int), 0, 184); i = np.clip((v.X + 55).astype(int), 0, w - 1); m = (np.abs(v.Z) < h[i, j]) & (np.abs(v.X) < 55) & (v.Y < 185)
    stem = nd.binary_opening(on & (S[..., 0] < 190), np.ones((7, 1))); mid = np.array([np.flatnonzero(stem[:, y]).mean() if stem[:, y].any() else np.nan for y in range(185)]) + .5 - 55; half = np.array([stem[:, y].sum() / 2 for y in range(185)], float); y = np.arange(185); ok = ~np.isnan(mid) & (y < 112) & (half > 4); half = np.where(y < 112, np.interp(y, y[ok], half[ok]), 0); mid = nd.gaussian_filter1d(np.interp(y, y[ok], mid[ok]), 2.); v.on |= m; v.c[m] = S[i, j][m]; k = m & (v.Y < 96) & (np.abs(v.X - mid[j]) < half[j] + 1); v.c[k] = around(v, S, mid, 0, half)[k]
    red = (S[..., 0] > 190) & (S[..., 1] < 150) & (S[..., 0] > S[..., 1] * 1.45) & on; lab, n = nd.label(nd.binary_closing(red, iterations=1)); size = np.bincount(lab.ravel(), minlength=n + 1); r = np.random.default_rng(8); gone = np.isin(lab, [k for k in range(1, n + 1) if size[k] > 8 and r.random() < .5]); keep = on & ~nd.binary_dilation(gone, iterations=1); S2 = spread(A, keep); h2 = np.where(keep, h * .74, 0)          # 둘째 판에는 열매를 반만, 가지는 조금 가늘게
    c, th = mid[108], 1.08; u, d = (v.X - c) * np.cos(th) - v.Z * np.sin(th), (v.X - c) * np.sin(th) + v.Z * np.cos(th); i = np.clip((u * 1.06 + 55 + c).astype(int), 0, w - 1); q = np.clip(((v.Y - 88) * 1.07 + 92).astype(int), 0, 184); m = (np.abs(d) < h2[i, q]) & (v.Y > 96) & (v.Y < 172) & (np.abs(u) < 50) & ~v.on; v.on |= m; v.c[m] = S2[i, q][m]; k = v.on & (v.c[..., 0] > 200) & (v.c[..., 1] < 150); v.s[k] = .4          # 둘째 가지 판은 비스듬히 세워 앞에서 봐도 한 줄로 겹치지 않게
    for t in range(5): a = t * 1.257; k = v.cap((mid[0] + np.sin(a) * 11, 0, np.cos(a) * 10), (mid[12] + np.sin(a) * 2, 14, np.cos(a) * 2), 1.8, 2.8) & ~v.on; v.clay(k, [0x393337, 0x534748, 0x6e5c57, 0x927a69])
    return v

# ---- 바위와 벼랑
CLIFF = [0x2d334c, 0x353b56, 0x3f4561, 0x4a4e69, 0x575870, 0x65637a, 0x746f85, 0x837b8d, 0x918897, 0x9d929e, 0xa89ca6]
def boulders(v, L, bow=2.4, crack=1.2):
    """모난 바위 여럿: [가운데 x z, 반지름, 키, 위가 기운 쪽, 옆으로 늘인 비율]. 면마다 밝기를 달리해 깎은 돌로 보이게 한다. 돌려주는 값은 [채울 곳, 밝기, 윗면인지]"""
    r = np.random.default_rng(v.seed); best = np.full(v.n, 1e9, np.float32); next_ = best.copy(); tone = np.zeros(v.n, np.float32); top = np.zeros(v.n, bool); wave = (v.soft - .5) * bow
    for x, z, R, h, tilt, sx in L:
        P = []; k = r.integers(5, 8); a0 = r.random() * 6.283
        for i in range(k): a = a0 + (i + (r.random() - .5) * .55) * 6.283 / k; up = (.04 + r.random() * .13) * min(1, 44 / h); P.append((np.sin(a) * np.cos(up), np.sin(up), np.cos(a) * np.cos(up), R * (.84 + r.random() * .20) * np.cos(up) + h * .4 * np.sin(up), .03 + .54 * r.random() + .07 * np.cos(a - .5), 0))
        for i in range(4): a = a0 + i * 1.571 + r.random() * .9; up = .55 + r.random() * .40; P.append((np.sin(a) * np.cos(up), np.sin(up), np.cos(a) * np.cos(up), R * (.62 + r.random() * .30) * np.cos(up) + h * np.sin(up) - R * .04, .50 + .20 * r.random() + .06 * np.cos(a - .5), 0))
        P.append((np.sin(tilt) * .12, .985, np.cos(tilt) * .12, h * .985, .68 + .16 * r.random(), 1)); lo = np.maximum(0, np.floor(np.array([x - R * sx * 1.35, 0, z - R * 1.35]) - v.lo).astype(int)); hi = np.ceil(np.array([x + R * sx * 1.35, h + 3, z + R * 1.35]) - v.lo).astype(int); s = tuple(slice(p, max(p, q)) for p, q in zip(lo, hi)); X, Y, Z = (v.X[s] - x) / sx, v.Y[s], v.Z[s] - z; e = np.full(X.shape, -1e9, np.float32); t = np.zeros(X.shape, np.float32); u = np.zeros(X.shape, bool)
        for (px, py, pz, k_, tn, up) in P: d = px * X + py * Y + pz * Z - k_ + wave[s] * (.35 if up else 1); m = d > e; e = np.where(m, d, e); t = np.where(m, tn, t); u = np.where(m, bool(up), u)
        m = e < best[s]; next_[s] = np.where(m, best[s], np.minimum(next_[s], e)); best[s] = np.where(m, e, best[s]); tone[s] = np.where(m, t + (r.random() - .5) * .08, tone[s]); top[s] = np.where(m, u, top[s])
    on = best < 0; return on, tone - .20 * (next_ < crack) * ~top, top & on
def cliff(seed, W=148, H=140, D=56):
    """벼랑: 앞은 낮고 뒤로 갈수록 높아지는 바위 무더기 다섯 줄. 그림처럼 바위 하나가 1미터 안팎이고, 윗면은 볕을 받아 자줏빛 도는 밝은 잿빛, 옆면은 면마다 다른 짙은 남빛"""
    r = np.random.default_rng(seed); v = Vox((-W // 2 - 8, 0, -D // 2 - 8), (W // 2 + 8, H + 4, D // 2 + 9), seed); L = []
    for row, (z, n, lo, hi, R) in enumerate(((.42, 8, .08, .17, 9.6), (.22, 8, .15, .28, 10.4), (.02, 7, .30, .48, 11.6), (-.19, 6, .52, .74, 13.), (-.40, 6, .80, 1., 14.))):
        for i in range(n):
            x, q, k, h, sx = (i - (n - 1) / 2) * W / n * 1.02 + (r.random() - .5) * 7 + (row % 2) * 6, z * D + (r.random() - .5) * 6, R * (.80 + r.random() * .38), H * (lo + (hi - lo) * r.random()), 1.05 + .6 * r.random(); L.append((x, q, k, h, .3 + r.random() * 1.2, sx))
            if row and r.random() < .6: L.append((x + (r.random() - .5) * k * 1.4, q + k * .60, k * (.50 + .2 * r.random()), h * (.50 + r.random() * .38), .3 + r.random() * 1.2, 1 + .4 * r.random()))              # 허리에 걸친 작은 턱
    on, t, top = boulders(v, L, 2., 1.1); t = t + np.where(top, (v.soft - .5) * .10, (v.soft - .5) * .07) - np.clip(1 - v.Y / 14, 0, 1) * .05; shade(v, on, CLIFF, t, grain=.03); return v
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
LEAF = [0x6a5f6a, 0x6a5f68, 0x776658, 0x94754b, 0xc88e47, 0xe29e4c, 0xeca54f, 0xeca54f, 0xf1965c]; DIM = [0x665c68, 0x6a6070, 0x716468, 0x7d6a5e, 0x776551, 0x94754b, 0xbb8547, 0xe09050]; STALK = [0x6a5f68, 0x7a6468, 0xa27948, 0xc88e47, 0xbb8547, 0x75595b]; PLUME = [0xeeb986, 0xf5c695, 0xfcdab0, 0xfddebb, 0xfde3c0]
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
def tuft(seed, lean=0., n=16):
    """풀 한 포기(13칸): 가운데는 곧고 길게, 둘레는 낮게 눕는다. lean 이면 한쪽으로 쏠린다"""
    def make(k):
        g = Sprig(13, 15, k, seed); r = g.r; m = n if k == 1 else int(n * .5)
        for i in range(m):
            q = i / m; a = i * 2.39996 + r.random() * .5; tilt = 1 + lean * np.cos(a); high = (13. - 7.2 * q ** 1.15) * (.9 + .2 * r.random()) * (1 + .08 * lean * np.cos(a)); g.blade(a, (1.4 + 7. * q ** .75) * tilt, high, GRASS if r.random() < .68 else DRY, root=.4 + 2.8 * q, bend=1.12, droop=.30 * q + .25 * max(0, lean * np.cos(a)))
        return g.v
    return both_sizes(make)
def reed(seed, plumes=5, lean=0.):
    """억새(35칸): 밑에는 긴 잎이 활처럼 휘고, 그 위로 하얀 이삭이 바깥으로 숙인다"""
    def make(k):
        g = Sprig(21, 40, k, seed); r = g.r; m = 15 if k == 1 else 7
        for i in range(m):
            q = i / m; a = i * 2.39996 + r.random() * .5; g.blade(a, 4.5 + 7.5 * q ** .7 * (.8 + .4 * r.random()), 17.5 - 9.5 * q + 2 * r.random(), LEAF if r.random() < .6 else DIM, root=.5 + 2.6 * q, bend=1.08, droop=.35 + .55 * q)
        for i in range(plumes):
            q = i / max(1, plumes - 1); a = i * 2.39996 + .9 + r.random() * .4; side = 1 + lean * np.cos(a); high = 33.5 - 12. * q + 1.5 * r.random() - 2.5 * max(0, side - 1); out = (3.4 + 10.5 * q ** .7) * side; at = g.blade(a, out, high, STALK, root=.6, bend=2.2, droop=.2 + .75 * q + .5 * max(0, side - 1), t1=.62); size = (1. - .2 * q)
            for t in np.linspace(.58, 1., 18 if k == 1 else 8): w = np.sin(np.pi * np.clip((t - .53) / .49, 0, 1)) ** .8; g.ball(at(t), np.array([.62 + 1.1 * w * size, .7 + 1. * w * size, .62 + 1.1 * w * size]), PLUME, up=.42, rag=.42 if k == 1 else 0)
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
    grass_a=(lambda: tuft(3), .025), grass_b=(lambda: tuft(8, .8, 14), .025), grass_c=(lambda: tuft(21, .3, 18), .025), reed_a=(lambda: reed(5), .025), reed_b=(lambda: reed(9, 4, .5), .025), reed_c=(lambda: reed(14, 7), .025), bush_a=(lambda: bush(4), .025), bush_b=(lambda: bush(11, 14.5, ((6, 9.4, .30), (4, 5.6, .66), (1, 1., 1.))), .025), daisy_a=(lambda: daisy(6), .025), daisy_b=(lambda: daisy(13, 2, 3), .025), pebbles=(pebbles, .025), hill_a=(lambda: hill(1), 1.), hill_b=(lambda: hill(4), 1.))
FAR = dict(house_roof=2, shed=2, wall_a=1, wall_b=1, wall_end=1, post=1, pagoda=1, jars=1, angry=1, gentle=1, maple=2, maple_leaf=2, pine=2, pine_leaf=2, persimmon=2, rock_a=2, rock_b=2, rock_c=2, cliff_a=2, cliff_b=2, reed_a=1, reed_b=1, reed_c=1, bush_a=1, bush_b=1, logs=1, grass_a=1, grass_b=1, grass_c=1, daisy_a=1, daisy_b=1, pebbles=1, jar_big=1, jar_small=1, basket=1, mortar=1, bucket=1)          # 멀리용을 몇 단계 만들지
EASE = dict(house_roof=1, shed=1, maple=1, maple_leaf=1, pine=1, pine_leaf=1, persimmon=1, rock_a=2, rock_b=2, rock_c=2, cliff_a=2, cliff_b=2, pagoda=2, pebbles=2, jars=1, jar_big=2, jar_small=2, jar_open=2, angry=1, gentle=1, sotdae=1, logs=1, mortar=1, basket=1, bucket=1)          # 둥근 면을 얼마나 매끈하게 볼지(vox.mesh)
_W, _J, _R, _C = (.92, .95, 1.10), (.83, .91, 1.12), (1.08, 1.07, 1.05), (1.07, 1.03, 1.01)
TINT = dict(mortar=(.70, .68, .72), bucket=(.70, .69, .74), house_roof=(.93, .93, 1.04), shed=(.90, .89, .99), house=(1.04, 1.08, 1.24), wall_a=_W, wall_b=_W, wall_end=_W, post=(.93, .95, 1.06), jars=_J, jar_big=_J, jar_small=_J, jar_open=_J, pagoda=(.83, .85, .93), rock_a=_R, rock_b=_R, rock_c=_R, cliff_a=_C, cliff_b=_C, pine_leaf=(1.10, 1.02, .97), maple_leaf=(.92, .93, 1.02), angry=(1.05, 1.13, 1.26), gentle=(1.05, 1.13, 1.26))          # 빛을 받은 뒤의 빛깔이 그림과 같아지게 곱하는 값
SHADY = dict(grass_a=.45, grass_b=.45, grass_c=.45, daisy_a=.5, daisy_b=.5, reed_a=.42, reed_b=.42, reed_c=.42, bush_a=.7, bush_b=.7, cliff_a=.32, cliff_b=.32, maple_leaf=.6, pine_leaf=.66, shed=.66)          # 잎 사이의 그늘은 옅게
