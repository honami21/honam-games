"""깊은 대숲의 물건: 대숲이 삼킨 옛 장수의 무덤(호석과 난간석, 곡장, 상석, 장명등, 망주석, 문무인석, 돌범과 돌양, 거북 비석, 홍살문, 끊긴 금줄)과
그 무덤을 지키던 군사들의 진터(목책, 거마창, 군막, 창가, 군기, 삭은 갑옷 더미), 빗자루를 내다 버린 낡은 사당, 댓잎 더미. 모두 수백 년을 묵어 이끼가 앉고 기울었다."""
from works import *
from works import hsh, nd, rgb
import canes
from canes import sprout, strew, even, SLAB, plume, clumps, culm, FROND
from revel import rag, cordy, stamp, aged, FADE, EARTHY
from prowl import HAN, WINE, STRAW as STRAWC
MOLD = [0x1d2326, 0x2b3334, 0x3c4543, 0x505a54, 0x667067, 0x7e877a, 0x97a08e, 0xb2b9a3]          # 묵은 화강암: 푸른 잿빛
CINNA = [0x2e1213, 0x471a18, 0x66251e, 0x853527, 0xa04a35, 0xb8674a]; CANVAS = [0x3c382e, 0x555043, 0x6f6957, 0x8a836d, 0xa49c83, 0xbdb59a]; RUSTY = [0x1b1517, 0x2f2321, 0x49322a, 0x664434, 0x835b43, 0x9f7656]; STEELY = [0x1c2125, 0x2e353a, 0x454e52, 0x616b6c, 0x828b89, 0xa5ada6]; BROOMY = [0x2a2317, 0x443924, 0x635335, 0x85724a, 0xa69364, 0xc4b384]; FALLEN2 = [0x2a2415, 0x443a20, 0x63552e, 0x857440, 0xa59457, 0xc0b077]
def old(v, m, seed, much=.42, deep=1.1): return mossy(v, m, seed, much, MOLD, deep)
def groove(v, m, depth=.16):
    """돌에 새긴 줄: 겉에서 한 칸만 파고 바닥을 어둡게"""
    f = np.pad(v.on, 1); face = v.on & ~(f[:-2, 1:-1, 1:-1] & f[2:, 1:-1, 1:-1] & f[1:-1, :-2, 1:-1] & f[1:-1, 2:, 1:-1] & f[1:-1, 1:-1, :-2] & f[1:-1, 1:-1, 2:]); q = m & face; v.cut(q); inner = nd.binary_dilation(q, iterations=1) & v.on & m; v.c[inner] = v.c[inner] * (.42 + depth)
def lit(v, m, k):
    """돋운 자리는 밝게(k>1), 파인 자리는 어둡게"""
    m = m & v.on & (v.c[..., 1] - v.c[..., 2] < 34); v.c[m] = np.clip(v.c[m] * k, 0, 220)
def ring8(x, z): x, z = np.abs(x), np.abs(z); return np.maximum(np.maximum(x, z), (x + z) * .7071)
def broken(v, c, n, seed=1, wob=2.):
    """비스듬히 떨어져 나간 자리. c 를 지나고 n 쪽을 잘라 낸다"""
    g = noise(v, 2.2, seed); v.cut((v.X - c[0]) * n[0] + (v.Y - c[1]) * n[1] + (v.Z - c[2]) * n[2] > wob * g)
# ---- 돌사람과 돌짐승
def muin(k=0):
    """무인석(높이 2.7m): 투구를 쓰고 큰 칼을 짚은 돌장수. 부릅뜬 눈, 주먹코. b 는 투구 한쪽과 어깨가 깨졌다"""
    v = Vox((-26, 0, -22), (26, 114, 26), 5 + k); X, Y, Z = v.X, v.Y, v.Z; sq = lambda w, d, p=2.7: (np.abs(X) / w) ** p + (np.abs(Z) / d) ** p < 1; base = (np.abs(X) < 21.5) & (np.abs(Z) < 18.5) & (Y < 9.5)
    m = base | sq(np.interp(Y, [9, 28, 50, 64, 76, 85], [15.5, 15., 14., 16.4, 17.4, 9.]), np.interp(Y, [9, 28, 50, 64, 76, 85], [12.4, 12., 11.2, 12.4, 12., 8.])) & (Y < 85) & (Y > 8)
    for s in (1, -1): m |= v.line([(s * 15.5, 76, 0), (s * 19.4, 62, 2), (s * 15., 53.6, 9), (s * 3.4, 55, 14.6)], 6.4, 4.4); m |= v.ell((s * 17., 78, 0), (7.4, 6., 8.4), 2.4); m |= v.cap((s * 15.6, 52, 8.6), (s * 17.4, 33, 7.4), 5.2, 3.2)          # 소매가 아래로 늘어진다
    m |= (np.abs(X) < 2.9) & (Y > 9) & (Y < 56) & (Z > 8) & (Z < 17.4); m |= (np.abs(X) < 6.6) & (np.abs(Y - 57.6) < 1.9) & (Z > 10) & (Z < 18.6); m |= v.cap((0, 58, 14.6), (0, 68, 14.6), 2.5); m |= v.ell((0, 69, 14.6), (3.4, 3., 3.4))          # 짚은 칼
    m |= v.ell((0, 92, 2), (10.4, 11.4, 10.4), 2.3) | v.ell((0, 82.4, 8.6), (6.4, 6.6, 5.), 2.2) | (np.hypot(X, Z * 1.05) < np.interp(Y, [95, 99, 104, 109, 111], [13.6, 13., 10.4, 5., 2.])) & (Y > 95) & (Y < 111) | (np.hypot(X, Z - .6) < 14.6) & (np.abs(Y - 95.4) < 1.5); a = np.arctan2(X, Z); m |= (np.abs(np.hypot(X, Z) - np.interp(Y, [78, 95], [14.6, 12.4])) < 1.5) & (np.abs(a) > 1.05) & (Y > 78) & (Y < 95)
    m &= ~((Y > 88) & (Y < 94) & (Z > 9.4) & (np.abs(X) < 9)); eye = v.ell((4.3, 90.6, 9.8), (3.2, 2.6, 2.6)) | v.ell((-4.3, 90.6, 9.8), (3.2, 2.6, 2.6)); brow = np.zeros(v.n, bool)
    for s in (1, -1): brow |= v.line([(s * 1.4, 93.2, 13.), (s * 5., 95., 12.6), (s * 9.6, 97.4, 8.6)], 1.9, 1.2) | v.ell((s * 6.2, 85.6, 10.2), (3.2, 2.6, 2.8))
    nose = v.cap((0, 92.4, 12.4), (0, 86.8, 15.4), 1.7, 2.9); m |= eye | brow | nose; old(v, m, 31 + k * 7, .30); lit(v, (Y > 82) & (Y < 95) & (Z > 7) & (np.abs(X) < 10), .72); lit(v, eye, 1.9); lit(v, brow | nose, 1.75)
    d = np.abs(Y - 51.4) < 2.6; shade(v, d & v.on & (np.abs(Z) < 13.4) & (Z < 12), MOLD[1:5], .46); body = (Y > 12) & (Y < 48) & (np.abs(X) < 17); groove(v, body & ((Y + 1) % 6.2 < 1.1) & ((np.abs(X) > 3.4) | (Z < 8))); groove(v, body & (((a * 13) + 2.2 * (np.floor((Y + 1) / 6.2) % 2)) % 4.4 < .9) & (np.abs(X) > 3.4)); groove(v, (Y > 12) & (Y < 54) & (np.abs(X) < .7) & (Z > 15))          # 비늘 갑옷, 칼의 홈
    groove(v, (Y > 76.4) & (Y < 82.4) & (Z > 9) & (np.abs(X) < 6) & (X % 2.4 < .9)); lit(v, (Y > 76) & (Y < 83) & (Z > 9) & (np.abs(X) < 6), 1.25); groove(v, (np.abs(Y - 83.4 - .06 * X ** 2) < .8) & (np.abs(X) < 5) & (Z > 9)); [groove(v, (np.hypot(X - s * 4.3, Y - 90.6) < 1.1) & (Z > 11)) for s in (1, -1)]; groove(v, (np.abs(Y - 101) < .6) & (Z > 0)); groove(v, (np.abs(Y - 6) < .8) & (np.abs(X) < 19))
    if k: broken(v, (11, 99, 0), (.62, .72, .1), 3); broken(v, (21, 74, 0), (.9, .3, .2), 4)
    return v
def munin(k=0):
    """문인석(높이 2.5m): 높은 관을 쓰고 두 손으로 홀을 받쳐 든 돌 선비. b 는 목이 부러져 머리가 발치에 떨어졌다"""
    v = Vox((-24, 0, -22), (24, 108, 34), 6 + k); X, Y, Z = v.X, v.Y, v.Z; p = 2.5; base = (np.abs(X) < 19.5) & (np.abs(Z) < 17.5) & (Y < 8.5); w, d = np.interp(Y, [8, 30, 54, 68, 76], [15., 13.4, 13.6, 14.4, 7.6]), np.interp(Y, [8, 30, 54, 68, 76], [12.4, 11., 10.6, 10.8, 7.]); m = base | ((np.abs(X) / w) ** p + (np.abs(Z) / d) ** p < 1) & (Y < 77) & (Y > 7)
    for s in (1, -1): m |= v.line([(s * 13.4, 68, 0), (s * 15.6, 56, 3), (s * 9., 51.6, 10), (s * 2.6, 55, 13.4)], 5.6, 4.6); m |= v.cap((s * 8.4, 50, 10.4), (s * 9., 27, 9.4), 5.4, 3.6)
    m |= (np.abs(X) < 2.7 + .02 * Y) & (Y > 50) & (Y < 78) & (Z > 12.4) & (Z < 16.4) & (np.hypot(X, np.maximum(0, Y - 74)) < 4.4)          # 홀
    head = v.ell((0, 84, 2), (8.9, 10., 9.2), 2.3) | v.ell((0, 90.6, .6), (9.5, 5.6, 9.6), 3.) & (Y > 88.4) | v.ell((0, 97.4, -3.6), (6.9, 6.8, 5.4), 3.4) | v.ell((0, 75.6, 8.), (4.6, 5.6, 3.8)); head |= v.cap((0, 85, 10.6), (0, 81.4, 12.4), 1.4, 2.) | v.cap((1.6, 87.4, 10.6), (6.6, 86.4, 8.), 1.2) | v.cap((-1.6, 87.4, 10.6), (-6.6, 86.4, 8.), 1.2)
    for s in (1, -1): head |= v.ell((s * 9., 83.6, 0), (1.8, 3.6, 2.6)) | v.cap((s * 7.4, 91.4, -7.4), (s * 18.4, 89.4, -8.4), 1.3, 1.5)
    if k:
        head = np.zeros(v.n, bool); q = v.ell((9, 7.4, 25), (9.2, 8.4, 9.)) | (np.hypot(X - 9, Y - 9) < 9.4) & (Z > 12.6) & (Z < 18); m |= q
    m |= head; old(v, m, 47 + k * 5, .36); fold = (Y > 11) & (Y < 48) & (np.abs((np.arctan2(X, Z) * 9.4 + .03 * Y) % 4.2 - 2.1) < .5); groove(v, fold); groove(v, (np.abs(Y - 52) < .7) & (Z < 6)); groove(v, (Y > 50) & (Y < 76) & (np.abs(X) < .5) & (Z > 15.4)); groove(v, (np.abs(Y - 5.6) < .8) & (np.abs(X) < 17))
    if not k: lit(v, (Y > 76) & (Y < 88) & (Z > 6), .84); lit(v, v.cap((0, 86, 10.6), (0, 81.4, 12.4), 1.9, 2.4) | v.cap((1.6, 87.4, 10.6), (6.6, 86.4, 8.), 1.5) | v.cap((-1.6, 87.4, 10.6), (-6.6, 86.4, 8.), 1.5), 1.6); [groove(v, (np.abs(X - s * 4.) < 2.2) & (np.abs(Y - 84.4 - .12 * np.abs(X)) < .8) & (Z > 7)) for s in (1, -1)]; groove(v, (np.abs(Y - 79.) < .7) & (np.abs(X) < 3.2) & (Z > 8)); groove(v, (Y < 79) & (Y > 70) & (Z > 9) & (np.abs(X) < 4) & (X % 2.2 < .8))
    else: broken(v, (0, 75, 0), (.16, 1., -.1), 9, 1.4); [groove(v, (np.hypot(X - 9 - s * 3.4, Z - 27.6) < 1.1) & (Y > 11)) for s in (1, -1)]
    return v
def seokho():
    """돌범(1.3m): 앞발을 세우고 앉아 고개를 돌린 범. 눈썹과 꼬리에 소용돌이를 새겼다"""
    v = Vox((-22, 0, -30), (22, 58, 32), 7); X, Y, Z = v.X, v.Y, v.Z; m = (np.abs(X) < 16.5) & (np.abs(Z) < 27.5) & (Y < 6.5); m |= v.cap((0, 17, -14), (0, 29, 4), 12.4, 10.6) | v.ell((0, 14, -14), (14.2, 12.6, 13.6))
    for s in (1, -1): m |= v.cap((s * 7.4, 27, 9), (s * 7.8, 9, 14), 5., 4.2) | v.ell((s * 7.8, 8.4, 17.4), (4.8, 3.2, 6.6)) | v.ell((s * 12., 11, -7), (5., 8., 10.)) | v.ell((s * 12., 8.2, 4), (4.2, 3., 6.))
    hx = 2.; m |= v.ell((hx, 42, 13), (11.8, 11., 11.2), 2.3) | v.ell((hx + 1, 37.6, 22.4), (7.4, 5.8, 6.)) | v.ell((hx + 1, 41.4, 26.4), (3.2, 2., 2.4))
    eye = np.zeros(v.n, bool); brow = eye.copy()
    for s in (1, -1): m |= v.ell((hx + s * 10., 50.6, 7), (3.2, 3.6, 2.6)) | v.ell((hx + s * 10.6, 38, 15), (4.2, 6., 4.8)); eye |= v.ell((hx + s * 5.4, 45., 22.6), (3.1, 2.5, 2.8)); brow |= v.line([(hx + s * 1.6, 46.6, 25.), (hx + s * 6., 49.6, 23.), (hx + s * 11.4, 52., 16.)], 2.1, 1.3) | v.ell((hx + 1 + s * 3.4, 39.6, 27.), (3.4, 2.8, 2.8))
    m |= eye | brow; m |= v.ell((hx + 1, 31., 21.), (6.4, 2.6, 7.)); m &= ~(v.ell((hx + 1, 34.6, 27), (5.8, 2.1, 7.)))
    m |= v.line([(-9, 9, -24), (-14, 14, -20), (-14.4, 23, -15), (-11, 28, -10)], 3., 2.2); old(v, m, 61, .38); lit(v, v.ell((hx + 1, 34.6, 25), (6.4, 2.9, 8.)), .5); lit(v, eye, 1.7); lit(v, brow, 1.4); [tooth_(v, (hx + 1 + s * 4., 36.6, 27.), 4.) for s in (1, -1)]; [tooth_(v, (hx + 1 + s * 1.4, 36.4, 27.6), 1.8) for s in (1, -1)]
    for i in range(5): groove(v, (np.abs(Z + 20 - i * 6.4 - .16 * Y) < .7) & (Y > 16) & (Y < 42) & (Z < 9)); [groove(v, (np.hypot(X - hx - s * 5.4, Y - 45.) < 1.2) & (Z > 23.6)) for s in (1, -1)]; groove(v, (np.abs(X - hx) < 5) & (Y > 49) & (Z > 8) & (np.abs((Z - 8) % 3.6 - 1.8) < .7))
    for s in (1, -1): [groove(v, (np.abs(X - s * 7.8 - u) < .5) & (Y < 11) & (Y > 6.5) & (Z > 20)) for u in (-1.8, 1.8)]
    return v
def tooth_(v, p, L): m = v.cap(p, (p[0], p[1] - L, p[2] + .6), 1.1, .5); shade(v, m, MOLD[4:], .6)
def seokyang():
    """돌양(1.15m): 무릎을 펴고 선 숫양. 다리 사이는 파내지 않고 풀을 새겼다"""
    v = Vox((-18, 0, -30), (18, 54, 34), 8); X, Y, Z = v.X, v.Y, v.Z; m = (np.abs(X) < 14.5) & (np.abs(Z) < 27) & (Y < 6); m |= v.ell((0, 28, -3), (12., 11.4, 21.), 2.4) | (np.abs(X) < 5.6) & (np.abs(Z + 2) < 19) & (Y < 26); m |= v.ell((0, 33, -22), (4.4, 5., 4.))
    for s in (1, -1): m |= v.cap((s * 7.2, 22, 12), (s * 7.4, 8, 12.6), 4.4, 3.6) | v.cap((s * 7.2, 22, -17), (s * 7.4, 8, -17), 5., 3.8) | v.ell((s * 7.4, 7.6, 14), (4.2, 2.6, 5.)) | v.ell((s * 7.4, 7.6, -15.6), (4.2, 2.6, 5.))
    m |= v.cap((0, 32, 14), (0, 40, 20), 8.6, 7.4) | v.cap((0, 43, 20), (0, 37.6, 29.4), 6.6, 4.4)
    for s in (1, -1):
        t = np.linspace(.2, 5.2, 12); m |= v.line([(s * (6.8 + 1.5 * u), 41.4 + 7.6 * np.sin(u + 1.1), 15.4 - 7.4 * np.cos(u + 1.1)) for u in t], 3.1, 1.3); m |= v.cap((s * 6.4, 40, 21), (s * 11.4, 37.6, 21), 1.8, 1.2)
    old(v, m, 71, .44); [groove(v, (np.hypot(Y - 43, Z - 25.4) < 1.) & (s * X > 3)) for s in (1, -1)]; groove(v, (np.abs(Y - 36.6) < .6) & (Z > 27)); g = np.abs(np.sin(X * .62) * 2.4 + Y - 9 - 6 * np.abs(np.sin(Z * .32))) < .7; groove(v, g & (np.abs(Z + 2) < 9) & (Y < 18)); w = np.hypot((Y * 1.1) % 7 - 3.5, (Z + 3.5 * (np.floor(Y * 1.1 / 7) % 2)) % 7 - 3.5); groove(v, (np.abs(w - 2.3) < .5) & (Y > 24) & (Z < 10) & (Z > -24)); return v
def mangju(k=0):
    """망주석(2.9m): 여덟모 기둥 위에 연꽃 봉오리. 기둥에 작은 범이 기어오른다. b 는 가운데가 부러져 윗도막이 누웠다"""
    v = Vox((-22, 0, -20), (22 if not k else 84, 122, 20), 9 + k); X, Y, Z = v.X, v.Y, v.Z; d = ring8(X, Z); w = np.interp(Y, [0, 7, 7.1, 12, 18, 18.1, 24, 27, 27.1, 92, 92.1, 95, 99, 99.1, 102, 109, 115, 119], [16, 15.6, 13.4, 14.4, 9.6, 10.6, 11., 8.2, 7.6, 6.2, 8.8, 9.4, 7.2, 5.2, 6.4, 7., 4.4, 1.]); m = d < w
    if k: g = noise(v, 2, 5); up = Y > 58 + .35 * X + 1.4 * g; m &= ~up; u = X - 22; e = ring8(Y - 6.6, Z - 4 - .10 * u); m |= (u > 0) & (e < np.interp(u, [0, 30, 30.1, 33, 36, 36.1, 40, 47, 53, 57], [7., 6.2, 8.8, 9.4, 7.2, 5.2, 6.6, 7., 4.4, 1.])) & (u < 57) & (Y > 0)
    old(v, m, 83 + k, .40); a = np.arctan2(X, Z); groove(v, (Y > 7.4) & (Y < 18) & (np.abs(((a / .7854) % 1) - .5) > .44)); groove(v, (Y > 30) & (Y < 90) & (np.abs(((a / .7854 + .5) % 1) - .5) > .46) & (d > 5) & (np.abs(X) < 12))
    if not k: m2 = v.cap((0, 52, 8.6), (0, 64, 8.8), 2.9, 2.5) | v.ell((0, 67.6, 9.8), (3., 2.9, 3.)) | v.line([(0, 52, 8.8), (1.6, 45, 9.), (-.6, 40, 8.6)], 1.5, 1.); old(v, m2 & ~v.on, 84, .2)
    return v
def jangmyeong():
    """장명등(2.5m): 여덟모 돌등. 지붕 모서리가 들렸고, 불 자리에 흰 도깨비불이 들었다"""
    v = Vox((-25, 0, -25), (25, 104, 25), 10); X, Y, Z = v.X, v.Y, v.Z; d = ring8(X, Z); a = np.arctan2(X, Z); cor = np.abs(((a / .7854) % 1) - .5) * 2; w = np.interp(Y, [0, 5, 5.1, 9, 14, 20, 20.1, 23, 23.1, 34, 34.1, 38, 44, 46, 46.1, 66, 66.1], [20, 20, 16, 15.4, 17.4, 12., 10, 10.4, 9.4, 9.4, 11., 16., 16.4, 13., 10.8, 10.8, 0]); m = d < w; m &= ~((Y < 5) & (np.abs(((a / .7854) % 1) - .5) < .20) & (d > 15))
    lift = 3.6 * np.clip((cor - .55) / .45, 0, 1) ** 1.5 * np.clip((d - 10) / 12, 0, 1); y = Y - lift; m |= (y > 65.4) & (y < 88) & (d < np.interp(y, [65.4, 68, 70, 76, 83, 88], [20.6, 22.6, 19.4, 13., 8., 5.4])); m |= d < np.interp(Y, [85, 88, 90, 90.1, 95, 99, 103], [0, 7., 6.6, 4.2, 5.8, 4.2, .6]) * (Y > 85); old(v, m, 91, .42)
    win = (Y > 50) & (Y < 62.5) & ((np.abs(X) < 4.4) | (np.abs(Z) < 4.4)); v.cut(win & (d > 7)); shade(v, win & (d < 7.4) & (d > 3.), [0xc8dce6, 0xe6f1f6, 0xffffff], .62, glow=.95); [groove(v, (np.abs(Y - y0) < .7) & (Y < 50)) for y0 in (28.5,)]; groove(v, (Y > 9) & (Y < 19) & (cor > .86)); broken(v, (-17, 70, 14), (-.7, .2, .7), 12, 1.6); return v
def sangseok():
    """상석(2.6x1.5m): 귀면을 새긴 북돌 넷이 받친 큰 돌상. 모서리가 깨지고 위에 이끼와 촛농"""
    v = Vox((-56, 0, -34), (56, 34, 34), 11); X, Y, Z = v.X, v.Y, v.Z; n = noise(v, 5, 3)
    for sx in (-1, 1):
        for sz in (-1, 1): q = v.ell((sx * 36, 8, sz * 19), (12., 10.4, 11.4), 2.5); old(v, q, 12 + sx + 2 * sz, .2); [groove(v, (np.hypot(X - sx * 36 - e * 4, Y - 10.4) < 1.9) & (sz * Z > 27)) for e in (1, -1)]; groove(v, (np.abs(X - sx * 36) < 5.4) & (np.abs(Y - 5.4 + .08 * (X - sx * 36) ** 2) < 1.) & (sz * Z > 26)); groove(v, (np.abs(np.hypot(X - sx * 36, Y - 8) - 8.6) < .6) & (sz * Z > 24))
    top = (np.abs(X) < 51.5 + .5 * n) & (np.abs(Z) < 29 + .5 * n) & (Y > 16.5) & (Y < 27); old(v, top, 15, .34, .9); groove(v, (np.abs(Y - 21.6) < .7) & ((np.abs(X) > 50) | (np.abs(Z) > 27.6))); broken(v, (47, 25, 27), (.66, .3, .66), 5, 2.4); [shade(v, (np.hypot(X - x, Z - z) < 2.1 - .1 * (Y - 27)) & (Y > 26.6) & (Y < 27 + h), [0xa9a48f, 0xc8c3ae, 0xe2dfd0], .55) for x, z, h in ((-30, 14, 4), (-26, 10, 2.6), (31, 12, 3.4))]; return v
def hoseok(k=0):
    """봉분을 두른 호석 한 칸(너비 2.3m): 짐승 머리의 신장을 새긴 판돌과 그 사이의 모서릿돌, 위의 덮개돌. c 는 깨져 벌어졌다"""
    v = Vox((-50, 0, -14), (50, 46, 16), 12 + k); X, Y, Z = v.X, v.Y, v.Z; n = noise(v, 4, 7 + k); slab = (np.abs(X) < 40) & (np.abs(Z + 1) < 4.6) & (Y < 33); rim = (np.abs(X) < 40) & (Z > 2) & (Z < 5.6) & (Y < 33) & ((np.abs(X) > 34) | (Y < 7) | (Y > 28.5)); post = (np.abs(np.abs(X) - 44.5) < 5.2) & (np.abs(Z) < 7.4) & (Y < 36); cap = (np.abs(X) < 49.4) & (np.abs(Z) < 9.4) & (Y > 33) & (Y < 39.5 - .12 * np.abs(Z)); foot_ = (np.abs(X) < 49.4) & (np.abs(Z) < 10) & (Y < 4.4)
    figure = v.cap((0, 9, 3.4), (0, 19, 3.8), 7., 5.4) | v.ell((0, 25, 4.), (4.6, 4., 3.)) | v.cap((-7, 17, 4), (6, 15, 6.4), 2.2) | v.cap((7, 17, 4), (-5, 14, 6.4), 2.2) | v.cap((8.6, 8, 5), (8.2, 28, 5), 1.1)
    for s in (1, -1): figure |= v.line([(s * 2.4, 27.4, 4), (s * 5.4, 30.6, 4), (s * 8.4, 29., 4)], 1.5, .7) if k == 1 else v.cap((s * 2.6, 27, 4), (s * 3.4, 32., 4), 1.5, .9); figure |= v.line([(s * 6, 18, 3.4), (s * 15, 24, 3.4), (s * 22, 18, 3.4), (s * 27, 22, 3.4)], 1.5, .8)
    m = slab | rim | post | cap | foot_ | figure & (Z < 7.4)
    if k == 2: m &= ~((X > 4 + 3 * n) & (X < 40) & (Y > 12 + .5 * (X - 4) + 3 * n) & (Y < 50)); m |= v.ell((18, 3.6, 10), (11, 4.4, 5.6), 2.6)
    old(v, m, 17 + k * 3, .40); lit(v, figure & (Z > 2), 1.5); lit(v, slab & (Z > 1) & ~figure & (np.abs(X) < 34), .74); [groove(v, (np.hypot(X - s * 1.8, Y - 25.6) < .9) & (Z > 5)) for s in (1, -1)]; return v
def nangan(k=0):
    """난간석 한 칸(너비 3.1m): 둥근 머리를 얹은 돌기둥과 여덟모 돌난대. b 는 난대가 부러져 한쪽이 땅에 떨어졌다"""
    v = Vox((-70, 0, -12), (72, 64, 24), 15 + k); X, Y, Z = v.X, v.Y, v.Z; P = X + 62; m = (np.maximum(np.abs(P), np.abs(Z)) < 6.6) & (Y < 42); m |= (np.maximum(np.abs(P), np.abs(Z)) < 8.4) & (np.abs(Y - 43.4) < 2.) | (np.hypot(P, Z) < np.interp(Y, [45, 48, 53, 58, 61], [5., 7.4, 7.8, 4.8, .6])) & (Y > 45); rail = lambda y, z, x: ring8(y, z) < 4.5
    if not k: m |= rail(Y - 32, Z, X) & (X > -58) & (X < 64); m |= (np.maximum(np.abs(X - 2), np.abs(Z) * 1.1) < 6.) & (Y < 28) & ~((np.abs(X - 2) < 2.6) & (Y > 9) & (Y < 21)) | (np.maximum(np.abs(X - 2), np.abs(Z)) < 7.4) & (Y > 24.4) & (Y < 28.4)
    else: n = noise(v, 2, 8); m |= rail(Y - 32, Z, X) & (X > -58) & (X < -20 + 3 * n); u = X - 8; y = 6 + .0 * u; m |= rail(Y - 4.8, Z - 11 - .16 * u, X) & (X > -12 + 2 * n) & (X < 56); m |= (np.maximum(np.abs(X - 2), np.abs(Z) * 1.1) < 6.) & (Y < 15 + 2 * n)
    old(v, m, 101 + k, .44); return v
def gokjang(k=0):
    """곡장 한 칸(너비 3m, 높이 1.9m): 둥근 돌과 벽돌을 회로 쌓아 무늬를 낸 담에 기와를 얹었다. b 는 가운데가 무너졌다"""
    L = 62; v = Vox((-70, 0, -24), (70, 84, 24), 16 + k); X, Y, Z = v.X, v.Y, v.Z; n = noise(v, 5, 9 + k); m = (np.abs(X) < L) & (np.abs(Z) < 8.4) & (Y < 60); rubble(v, m & (Y < 17), X, Y, seed=5 + k, size=(19., 9.)); face = m & (Y >= 17); row = np.floor((Y - 17) / 5.2); u = X / 12.4 + .5 * (row % 2); i = np.floor(u); mort = (((Y - 17) / 5.2) % 1 < .20) | ((u - i) < .09); shade(v, face, [0x3a3f44, 0x4a5053, 0x5b6160, 0x6c716c, 0x7d8178], .46 + .34 * (hsh(i, row, 3. + k) - .5) + .07 * n, grain=.05); shade(v, face & mort, [0x8b8a7c, 0xa3a190, 0xb8b6a4], .46 + .12 * n, grain=.06)
    for x in (-42, 0, 42): d = np.hypot(X - x, Y - 39); shade(v, face & (d < 9.4), [0x5b6160, 0x74786f, 0x8d8d7f], .44 + .1 * n, grain=.05); shade(v, face & (np.abs(d - 6.) < 1.5), [0x3a3f44, 0x4a5053, 0x5b6160], .7)          # 둥근 무늬
    shade(v, face & (Y > 54), TIM, .44); tilecap(v, -L - 3, L + 3, 60, 0, 17., 7 + k, .5)
    if k: g = noise(v, 3, 4); e = np.hypot((X + 8) / 36, (Y - 78) / 54); v.cut((e < 1 + .10 * g) & (Y > 12 + 3 * g)); [old(v, v.ell((x, y, z), (a, b, c), 2.6) & ~v.on, 21 + i, .4) for i, (x, y, z, a, b, c) in enumerate(((-18, 4, 15, 8, 5, 6), (2, 3.6, 17, 9, 4.4, 5), (16, 4.4, 14, 7, 5, 6), (-6, 4, -14, 8, 4.6, 6), (-4, 10, 11, 7, 4.4, 5)))]
    weather(v, .22, .34, 23 + k, (.96, 1.0, .95), .95); return v
def bibak():
    """거북 비석(3.6m): 용머리를 치켜든 돌거북 위의 큰 비. 이름을 새겼다"""
    import guard; v = Vox((-46, 0, -52), (46, 146, 56), 18); X, Y, Z = v.X, v.Y, v.Z; m = (np.abs(X) < 36) & (np.abs(Z + 2) < 46) & (Y < 7); shell = (np.hypot(X / 30, (Z + 6) / 36) < 1) & (Y < 13 + 17 * np.sqrt(np.clip(1 - (X / 31) ** 2 - ((Z + 6) / 37) ** 2, 0, 1))) & (Y > 5); m |= shell
    for s in (1, -1): m |= v.ell((s * 25, 9, 20), (8.6, 5.4, 11.)) | v.ell((s * 24, 9, -30), (8.6, 5.4, 10.))
    m |= v.cap((0, 17, 24), (0, 33, 37), 11., 9.4) | v.ell((0, 40, 40), (11.4, 10., 12.), 2.3) | v.ell((0, 40, 50), (7.6, 4.4, 5.6), 2.3) | v.ell((0, 32.4, 46), (6.4, 2.6, 7.)); knob = np.zeros(v.n, bool)
    for s in (1, -1): m |= v.line([(s * 5, 47, 38), (s * 10, 53, 31), (s * 11, 60, 24)], 3.1, 1.3) | v.line([(s * 9, 42, 38), (s * 14, 44, 32), (s * 16, 49, 27)], 2.4, 1.1); knob |= v.ell((s * 6.4, 44.6, 48.), (3.2, 2.7, 2.9)) | v.line([(s * 2, 47.4, 50.), (s * 7, 50., 47.), (s * 11.4, 50.6, 41.)], 2., 1.3) | v.cap((s * 4.8, 38.4, 53.6), (s * 5., 33.4, 54.4), 1.3, .6)
    m |= knob
    stele = (np.abs(X) < 21) & (np.abs(Z + 6) < 6.6) & (Y > 24) & (Y < 112); top = (np.abs(X) < 26 - .10 * np.maximum(0, Y - 122) ** 1.5) & (np.abs(Z + 6) < 9.4) & (Y > 110) & (Y < 140 - .018 * X ** 2); m |= stele | top; old(v, m, 121, .36); lit(v, knob, 1.5); lit(v, (np.abs(Y - 35.8) < 1.6) & (Z > 41) & (np.abs(X) < 7), .5); hx = np.maximum(np.abs((X + 7 * (np.floor((Z + 60) / 12) % 2)) % 14 - 7), 0); groove(v, shell & (Y > 12) & ((np.abs(((Z + 60) / 12) % 1 - .5) > .46) | (np.abs(hx - 6.6) < .7)) & (np.hypot(X / 30, (Z + 6) / 36) < .94))
    for y0, x0, r0 in ((120, -12, 7), (120, 12, 7), (130, 0, 7), (117, 0, 4)): groove(v, (np.abs(np.hypot(X - x0, Y - y0) - r0 * (.5 + .5 * ((np.arctan2(Y - y0, X - x0) / 6.283) % 1))) < .9) & (Z > 0))
    [groove(v, (np.hypot(X - s * 6.4, Y - 44.6) < 1.2) & (Z > 49)) for s in (1, -1)]; groove(v, ((np.abs(np.abs(X) - 18.4) < .7) | (np.abs(Y - 30.5) < .7) | (np.abs(Y - 107.5) < .7)) & (np.abs(X) < 19) & (Y > 30) & (Y < 108) & (Z > -2))
    for i, ch in enumerate('죽엽장군'):
        g = guard.glyph(ch)[::-1]; y0 = 88 - i * 18; u, w = np.floor(X + 8).astype(int), np.floor(Y - y0).astype(int); ok = (u >= 0) & (u < 16) & (w >= 0) & (w < 16); ink = np.zeros(v.n, bool); ink[ok] = g[w[ok], u[ok]]; groove(v, ink & (Z > -2), .0)
    broken(v, (23, 128, 0), (.8, .5, 0), 31, 2.6); return v
def doltap(k=0):
    """돌탑: 오가던 사람들이 하나씩 얹은 돌"""
    v = Vox((-26, 0, -26), (26, 62, 26), 19 + k); g = np.random.default_rng(5 + k); y = 0.
    for i, (r, h) in enumerate(((20, 9), (16.5, 8), (13.6, 7.6), (11, 6.4), (8.6, 6), (6.4, 5), (4.2, 4.4)) if k == 0 else ((17, 8), (13, 6.4), (9, 5.6), (5.6, 5))):
        n = max(1, int(r / 4.4)) if i < 4 else 1
        for j in range(n): a = j / n * 6.283 + g.random(); rr = 0 if n == 1 else r * .56; old(v, v.ell((np.sin(a) * rr + g.normal() * .8, y + h / 2, np.cos(a) * rr + g.normal() * .8), (r * (.52 if n > 1 else 1.), h * .62, r * (.5 if n > 1 else .9)), 2.7) & ~v.on, 131 + i * 5 + j, .34)
        y += h * .92
    return v
# ---- 나무와 천: 홍살문, 끊긴 금줄, 진터, 사당
def hongsal():
    """홍살문(높이 5.9m, 너비 4.4m): 붉은 기둥 둘에 살을 꽂은 문. 칠이 벗겨지고 오른쪽 살이 부러져 내려앉았다"""
    v = Vox((-104, 0, -16), (104, 244, 16), 21); X, Y, Z = v.X, v.Y, v.Z; n, n2 = noise(v, 4, 3), noise(v, 1.6, 4); tilt = lambda s: s * 80 + .012 * s * Y
    for s in (1, -1):
        x0 = tilt(s); d = np.hypot(X - x0, Z); m = (d < 7.6 - .006 * Y) & (Y < 214 - 9 * (s > 0)); shade(v, m, CINNA, .50 + .22 * (-(X - x0) / 8) + .10 * n + .06 * n2, grain=.06); bare_ = m & (n + .6 * n2 > .55 + .8 * np.clip(Y / 120, 0, 1)); shade(v, bare_, TIM, .46 + .12 * n2, grain=.10); old(v, (np.maximum(np.abs(X - s * 81), np.abs(Z)) < 13 - .10 * Y) & (Y < 26), 22 + s, .6); shade(v, (d < 9.2) & (np.abs(Y - 216 + 9 * (s > 0)) < 2.4), TIM, .4)
    slope = lambda y: y - .035 * X * (X > 0)
    for y0 in (170, 192): m = (np.abs(X) < 96 - 20 * ((X > 0) & (y0 == 192))) & (np.abs(slope(Y) - y0) < 3.6) & (np.abs(Z) < 4.2); shade(v, m, CINNA, .44 + .12 * n + .2 * ((slope(Y) - y0) / 4), grain=.06); shade(v, m & (n2 > 1.0), TIM, .5)
    for i, x in enumerate(np.arange(-70, 71, 11.66)):
        if i in (9, 11): continue
        top = 224 + 10 * (1 - abs(x) / 74) - 17 * (i == 10); q = v.part(x - 4, x + 4, 158, 242, -4, 4); w = np.interp(q.Y, [160, top - 12, top - 11, top], [1.5, 1.5, 3., .3]); m = (np.abs(q.X - x) < w) & (np.abs(q.Z) < 1.5) & (q.Y > 159) & (q.Y < top); shade(q, m, CINNA, .40 + .3 * hsh(i * 1., 3.), grain=.06)
    c = v.part(-16, 16, 196, 236, -6, 6); d = np.hypot(c.X, c.Y - 212); a = np.arctan2(c.Y - 212, c.X); disc = (d < 11.4) & (np.abs(c.Z) < 2.4); wave = np.sin(a * 1. + d * .28) > 0; shade(c, disc, [0x24384c, 0x36536b, 0x4d7189], .5); shade(c, disc & wave, [0x5a1e1a, 0x7e2c24, 0x9c4535], .5); shade(c, (np.abs(d - 11.6) < 1.5) & (np.abs(c.Z) < 3.), TIM, .36)          # 태극
    m = v.cap((58, 3, 9), (96, 4.6, 12), 1.7, 1.3) | v.cap((40, 2, -10), (66, 3, -4), 1.6, 1.2); shade(v, m, CINNA, .34); [rag(v, x, 168, 0, L, 2.6, c_, i, 3, 2) for i, (x, L, c_) in enumerate(((-52, 30, FADE[3]), (-38, 22, FADE[1]), (23, 26, FADE[3]), (47, 18, FADE[0])))]; weather(v, .10, .30, 24, (1., .98, .92), .96); return v
def geumcut():
    """끊긴 금줄(너비 5.2m): 돌무지 기둥 둘에 묶은 굵은 새끼가 한가운데에서 칼에 베였다. 벤 자리는 아직 희다"""
    v = Vox((-114, 0, -22), (114, 92, 30), 23); X, Y, Z = v.X, v.Y, v.Z
    for s in (1, -1):
        y = 0
        for i, (r, h) in enumerate(((17, 12), (14.6, 11), (12.8, 10), (11, 9.6), (9.6, 9), (8.4, 8.6))): old(v, v.ell((s * 92 + (-1) ** i * 1.2, y + h / 2, (-1) ** i * .8), (r, h * .60, r * .92), 2.8) & ~v.on, 141 + i + 9 * s, .46); y += h * .96
        stalkw = v.cap((s * 92, 0, 0), (s * 93, 84, 0), 4.6, 3.8); shade(v, stalkw & ~v.on, TIM, .5 + .16 * noise(v, 3, 8), grain=.08)
        R = 3.1; P = [(s * 88, 74, 2), (s * 72, 52, 5), (s * 58, 33, 8), (s * 46, 16, 11), (s * 36, 4.4, 14), (s * 24, 3.2, 17 + 3 * s), (s * 13, 3.2, 15 + 7 * s)]
        for a, b in zip(P, P[1:]): w = v.part(min(a[0], b[0]) - 6, max(a[0], b[0]) + 6, min(a[1], b[1]) - 6, max(a[1], b[1]) + 6, min(a[2], b[2]) - 6, max(a[2], b[2]) + 6); m = w.cap(a, b, R); shade(w, m, [0x3a2a16, 0x5d4524, 0x836538, 0xa88750, 0xc9a96c], .40 + .36 * (((w.X * s * -1.0 + w.Y * 1.3 + w.Z * .6 + 400) % 5.2) < 2.2), grain=.07)
        e = P[-1]; shade(v, v.ell(e, (2.8, 3.1, 3.1)), [0xc4ae78, 0xe0cd9a, 0xf3e6bf], .6); [shade(v, v.cap(e, (e[0] - s * (5 + 2 * np.sin(j)), e[1] + 2.4 * np.cos(j * 2.), e[2] + 3.4 * np.sin(j * 2.1)), .8, .5), [0xb09a66, 0xd2be88], .5) for j in range(5)]
        k = v.part(s * 92 - 9, s * 92 + 9, 66, 82, -9, 9); d = np.hypot(k.X - s * 92.6, k.Z); shade(k, (d < 7) & (d > 3) & (np.abs(k.Y - 74) < 5), [0x5d4524, 0x836538, 0xa88750], .4 + .3 * ((k.Y % 3.4) < 1.5))
        for i, t in enumerate((.10, .22, .34, .46)): j = t * 6; a, b = P[int(j)], P[int(j) + 1]; f = j % 1; x, y, z = (a[q] + (b[q] - a[q]) * f for q in range(3)); rag(v, x, y - 2, z + 2, min(15, y - 1), 2.4, [0x8d8872, 0xaca68e, 0xcbc5ad, 0xe4dfca], i + 3 * s, 1.5 * s, 1.5)
    return weather(v, .06, .14, 25, (1., .98, .92), .97)
def mokchaek(k=0):
    """목책 한 칸(너비 2.6m): 끝을 깎은 통나무를 세워 묶은 울. 썩어 기울고 이끼가 앉았다. b 는 몇이 쓰러졌다"""
    v = Vox((-62, 0, -26 if k else -16), (62, 84, 16 if not k else 46), 26 + k); g = np.random.default_rng(7 + k); X, Y, Z = v.X, v.Y, v.Z; n = noise(v, 3, 5 + k)
    for i, x in enumerate(np.arange(-46, 47, 11.4)):
        if k and i in (3, 4, 7): continue
        r, h, a, b = 5. + .8 * g.random(), 58 + 14 * g.random(), .10 * g.normal(), .08 * g.normal(); q = v.part(x - 18, x + 18, 0, h + 2, -16, 16); d = np.hypot(q.X - x - a * q.Y, q.Z - b * q.Y); m = d < np.minimum(r, np.maximum(0, (h - q.Y) * .46)); wood(q, m, q.Y, np.arctan2(q.X - x, q.Z) * 5, TIM, i * 3. + k, .16, .74); shade(q, m & (q.Y > h - 11), PLANKC[2:], .5 + .2 * (q.soft - .5))
    for y in (19, 43):
        m = v.cap((-54, y, 7.4), (54 if not k else 8, y + 3 - 7 * k, 7.4), 2.7); wood(v, m, X, Y, TIM, 9. + y, .2, .7)
        for x in np.arange(-46, 47 if not k else 5, 11.4): lash(v, x, y + 1.5, 6.4, 3.9, 'x', 2.1)
    if k: [wood(v, v.cap((x, 4, 10), (x + 9 * s, 5.6, 42), 4.6, 3.6), Z, X, TIM, 30. + x, .16, .7) for x, s in ((-12, 1), (4, -.6), (36, .4))]
    mossy(v, v.ell((-30, 0, 9), (17, 5, 8), 2.5) & ~v.on, 27, .8); mossy(v, v.ell((28, 0, -8), (19, 6, 7), 2.5) & ~v.on, 28, .8); return weather(v, .30, .30, 29 + k, (1., .97, .88), .90)
def geoma():
    """거마창(너비 2.4m): 굵은 대에 끝을 벤 죽창을 엇갈려 꽂아 말을 막던 울"""
    v = Vox((-56, 0, -40), (56, 66, 40), 30); pole(v, (-50, 27, 0), (50, 28, 0), 5.2, 3, OLDER, 16., True); g = np.random.default_rng(4)
    for i, x in enumerate(np.arange(-42, 43, 12)): s = 1 if i % 2 else -1; L = 1 + .16 * g.normal(); a, b = np.array((x - 2, 1, -s * 26.)), np.array((x + 3 * g.normal(), 27 + 28 * L, s * 27. * L)); e = (b - a) / np.linalg.norm(b - a); stalkwood(v, [tuple(a), tuple(b - e * 8)], 2.9, i * 2.); q = v.cap(tuple(b - e * 9), tuple(b), 3.2, .6); shade(v, q, STEELY, .62 + .2 * (v.soft - .5)); lash(v, x, 27.5, 0, 5.4, 'x', 2.6)
    return weather(v, .34, .26, 31, (1., .97, .86), .92)
def changga():
    """창가(너비 2.3m): 대로 짠 시렁에 기대 세운 죽창들. 몇은 미끄러져 누웠다"""
    v = Vox((-56, 0, -22), (56, 112, 40), 32); [pole(v, (s * 44, 0, -6), (s * 43, 66, -6), 4., 5 + s, OLDER, 15., True) for s in (1, -1)]; pole(v, (-52, 56, -5), (52, 58, -5), 3.1, 9, OLDER, 15., True); pole(v, (-50, 20, -5), (50, 21, -5), 2.8, 11, OLDER, 15., True); [lash(v, s * 43.4, y, -5.5, 4.4, 'y', 2.6) for s in (1, -1) for y in (57, 20.5)]
    for i, x in enumerate((-33, -22, -10, 6, 24, 34)): h = (104, 98, 106, 92, 102, 86)[i]; a, b = np.array((x * .96, 1, 17.)), np.array((x + 2 * (-1) ** i, h, -7. - .2 * i)); e = (b - a) / np.linalg.norm(b - a); stalkwood(v, [tuple(a), tuple(b - e * 9)], 2.1, i * 1.7); shade(v, v.cap(tuple(b - e * 10), tuple(b), 2.5, .5), STEELY, .66 + .2 * (v.soft - .5)); rag(v, b[0], b[1] - 12, b[2] + 2, 12, 1.8, FADE[1], i, 1, 1)
    [stalkwood(v, [(x0, 2.4, z0), (x1, 3., z1)], 2.1, 9. + x0) for x0, z0, x1, z1 in ((-46, 30, 42, 24), (-20, 36, 50, 33))]; return weather(v, .30, .24, 33, (1., .97, .88), .92)
def gunki(k=0):
    """군기(높이 5.4m): 불꽃 테를 두른 긴 깃발. 해져 아래가 갈라지고, 대에는 창날과 붉은 술이 달렸다"""
    import guard; field, flame, ink, ch = ((FADE[4], FADE[1], [0xa39a82, 0xc4bba2], '령'), (FADE[1], FADE[2], [0x1a1718, 0x2b2726], '진'), (FADE[0], FADE[3], [0xa39a82, 0xc4bba2], '군'))[k]
    v = Vox((-14, 0, -14), (64, 226, 14), 34 + k); X, Y, Z = v.X, v.Y, v.Z; stalk(v, [(0, 0, 0), (1, 110, 0), (-1, 206, 0)], 3.6, 2.4, 3 + k, OLDER, 16., True, 0., True); shade(v, (np.abs(X + 1) < np.interp(Y, [200, 206, 222], [1., 3.4, .3])) & (np.abs(Z) < 1.1) & (Y > 200), STEELY, .6 + .2 * (v.soft - .5)); [rag(v, -1 + 3 * np.sin(i * 1.3), 201, 3 * np.cos(i * 1.3), 15, 1.6, CINNA[1:], i, 0, 1) for i in range(5)]; pole(v, (-3, 192, 0), (50, 194, 0), 1.8, 5, OLDER, 14., True); lash(v, 0, 192.6, 0, 3.4, 'y', 2.6)
    u, h = X - 3, 191 - Y; L, W = 112 - 10 * k, 38; sway = 2.6 * np.sin(h * .05 + k) + .05 * h; fl = 6.4 * (1 - np.abs(((h / 11) % 1) * 2 - 1)); m = (h > 0) & (h < L * (.80 + .22 * hsh(np.floor(u / 6.2), 3. + k))) & (u > 1) & (u < W + fl) & (np.abs(Z - sway) < 1.); m &= ~((hsh(np.floor(u / 4.4), np.floor(h / 7.), 5. + k) < .05 + .20 * np.clip(h / L - .5, 0, 1))); n = noise(v, 3, 6 + k); tone = .52 + .16 * np.sin(u * .32 + h * .04) + .10 * n - .10 * h / L; shade(v, m & (u <= W - 1), field, tone, grain=.06); shade(v, m & ((u > W - 1) | (u < 4) | (h < 4)), flame, tone, grain=.06)
    gl = guard.glyph(ch)[::-1]; a, b = np.floor((u - 3) / 2).astype(int), np.floor((16 * 2 - (h - 16)) / 2).astype(int); ok = (a >= 0) & (a < 16) & (b >= 0) & (b < 16); mark = np.zeros(v.n, bool); mark[ok] = gl[b[ok], a[ok]]; shade(v, mark & m, ink, .5 + .2 * n); old(v, v.ell((0, 0, 0), (11, 9, 11), 2.6) & ~v.on, 35 + k, .6); return weather(v, .14, .10, 36 + k, (1.02, .98, .86), .95)
def gunmak():
    """군막(4.4x3.4m): 기둥이 부러져 반쯤 주저앉은 천막. 천이 찢겨 속의 대가 드러났다"""
    v = Vox((-96, 0, -74), (96, 104, 74), 38); X, Y, Z = v.X, v.Y, v.Z; n, n2 = noise(v, 7, 3), noise(v, 2, 4); pole(v, (-58, 0, 0), (-60, 92, 0), 4.4, 3, OLDER, 16., True); pole(v, (52, 0, 4), (58, 46, 8), 4.4, 4, OLDER, 16., True); pole(v, (58, 46, 8), (78, 20, 26), 4., 5, OLDER, 16., True); pole(v, (-64, 90, 0), (62, 50, 8), 3.6, 6, OLDER, 16., True)
    ridge = np.interp(X, [-84, -60, 0, 58, 84], [70, 90, 62, 48, 26]) - 5 * np.sin((X + 60) / 118 * 3.14) * (np.abs(X) < 60); half = np.interp(X, [-84, 84], [60, 66]); t = np.clip(np.abs(Z - .05 * X) / half, 0, 1.); y = np.round((ridge * (1 - t) ** .86 + 2 + 3.4 * np.sin(X * .11 + 1) * t) / 2) * 2; skin = (np.abs(Y - y) < 1.5 + 1.2 * (ridge * .016)) & (t < 1.) & (np.abs(X) < 84 + 3 * n); end = (np.abs(np.abs(X) - 82) < 1.4) & (Y < y) & (t < 1) & (X < 0) & (Z < 10); hole = (np.hypot((X - 6) / 17, (Z - 26) / 15) < 1 + .3 * n2) | (np.hypot((X + 46) / 11, (Z + 30) / 14) < 1 + .3 * n2) | (np.hypot((X - 70) / 15, (Z + 22) / 12) < 1 + .3 * n2)
    tone = .48 + .16 * np.sin(X * .16 + n) + .12 * n + .05 * n2 - .16 * t; shade(v, (skin | end) & ~hole, CANVAS, tone, grain=.06); shade(v, skin & ~hole & ((np.abs(t - .93) < .05) | (np.abs(np.abs(X) - 80) < 3.4)), FADE[1], tone, grain=.06); shade(v, skin & ~hole & (n + .6 * n2 > 1.0), MOSSY, .42 + .14 * n2, grain=.16)
    for x, z in ((-82, 62), (-82, -62), (82, 68), (82, -66), (0, 66)): stalkwood(v, [(x * 1.06, 0, z * 1.06), (x * 1.02, 9, z)], 1.6, x * 1.)
    [rag(v, x, 88 - .32 * (x + 60), 3, 20, 2.6, FADE[1], i, 2, 3) for i, x in enumerate((-50, -30, 24))]; return weather(v, .10, .20, 39, (1., .98, .90), .95)
def gapju(k=0):
    """삭은 갑옷 더미(1.5m): 투구와 찰갑, 부러진 창. 사이로 죽순과 댓잎이 솟았다"""
    v = Vox((-36, 0, -34), (36, 62, 36), 40 + k); X, Y, Z = v.X, v.Y, v.Z; n, n2 = noise(v, 4, 7 + k), noise(v, 1.6, 8 + k); heap_ = v.ell((0, 0, 0), (28, 13 + 3 * k, 25), 2.1) & (Y > -1); a = np.arctan2(X, Z); row = np.floor((Y + .25 * np.hypot(X, Z)) / 4.6); i = np.floor(a * 7 + .5 * (row % 2)); shade(v, heap_, RUSTY, .42 + .34 * (hsh(i, row, 1. + k) - .5) + .10 * n, grain=.06); shade(v, heap_ & ((((Y + .25 * np.hypot(X, Z)) / 4.6) % 1) < .2), INKY_, .5); shade(v, heap_ & (hsh(i, row, 3. + k) > .72), STEELY, .44 + .1 * n2)
    for j, (x, y, z, r, yaw) in enumerate(((-9, 15, 9, 10.4, .3), (13, 13, -4, 9.8, 2.2), (2, 11, 20, 9.4, 1.1))[:3 - k]):
        q = v.part(x - 16, x + 16, y - 9, y + 18, z - 16, z + 16); u, w = q.X - x, q.Z - z; d = np.hypot(u, w); H = (q.Y - y) / 13; m = (d < r * np.sqrt(np.clip(1 - H ** 2, 0, 1)) + .4) & (H > 0) & (H < 1) | (d < r + 3.2) & (np.abs(q.Y - y) < 1.2); b = np.arctan2(u, w); shade(q, m, STEELY, .44 + .24 * (-u / r) + .10 * ((((b / 6.283 + 1) * 10) % 1) < .16) - .12 * (q.soft - .5), grain=.05); shade(q, m & (q.soft > .62), RUSTY, .58); shade(q, (d < 1.8) & (q.Y > y + 11) & (q.Y < y + 17), [0x6b4f1e, 0x8f6d2c, 0xb18d43], .5)
    for x0, z0, x1, y1, z1 in ((-26, -14, 24, 30, 6), (20, 24, -22, 24, -18), (4, -26, 14, 56, -8))[:3 - k]: stalkwood(v, [(x0, 3, z0), (x1, y1, z1)], 2., x0 * 1.); e = np.array((x1 - x0, y1 - 3, z1 - z0), float); e /= np.linalg.norm(e); p = np.array((x1, y1, z1), float); shade(v, v.cap(tuple(p - e * 4), tuple(p + e * 7), 2.3, .5), STEELY, .6)
    [rag(v, x, y, z, L, 2.4, c, i, 1, 2) for i, (x, y, z, L, c) in enumerate(((-14, 15, 18, 12, FADE[1]), (16, 14, 12, 11, FADE[0])))]; [mossy(v, v.ell((x, 0, z), (r, r * .5, r), 2.5) & ~v.on, 41 + r_, .8) for r_, (x, z, r) in enumerate(((-25, 6, 9), (24, -14, 10), (8, 28, 8)))]; return weather(v, .10, .30, 42 + k, (1., .98, .92), .94)
INKY_ = [0x0e0d10, 0x17161a, 0x242227]
def leafheap(k=0):
    """쓸어 모은 댓잎 더미. a 사람 허리만 한 것, b 작은 것. 빗자루 자국이 결로 남았다"""
    R, H = ((46, 34), (28, 19))[k]; v = Vox((-R - 12, 0, -R - 12), (R + 12, H + 12, R + 12), 44 + k); X, Y, Z = v.X, v.Y, v.Z; n, n2 = noise(v, 5, 3 + k), noise(v, 1.4, 4 + k); d = np.hypot(X, Z * 1.06) * (1 + .07 * np.sin(np.arctan2(X, Z) * 3 + k)); h = H * np.clip(1 - (d / R) ** 1.7, 0, 1) ** .9 + 1.6 * n + 1.2 * n2; m = (Y < h) & (d < R + 2); a = np.arctan2(X, Z); i = hsh(np.floor(X / 3.4 + .6 * n), np.floor(Z / 2.2), np.floor(Y / 2.)); shade(v, m, FALLEN2, .40 + .46 * (i - .5) + .10 * n + .16 * Y / H, grain=.08); return v
def brooms():
    """내다 버린 빗자루 더미(1.7m): 몽당빗자루가 뒤엉켜 쌓였다. 끈이 풀리고 싸리가 삭았다"""
    v = Vox((-44, 0, -40), (44, 60, 44), 46); g = np.random.default_rng(9); n = noise(v, 3, 3)
    for i in range(11):
        a = i * 2.4 + g.random(); r0 = 8 + 15 * g.random(); y0 = 3 + 2.6 * (i // 3) + 3 * g.random(); c = np.array((np.sin(a) * r0 * .7, y0 + 4, np.cos(a) * r0 * .7)); t = a + 1.3 + g.normal() * .5; e = np.array((np.sin(t), .10 + .55 * (i in (4, 8, 10)) + .1 * g.random(), np.cos(t))); e /= np.linalg.norm(e); p, q = c - e * 23, c + e * 9; p[1] = max(2.2, p[1]); stalkwood(v, [tuple(p), tuple(q)], 1.9, i * 1.3); w = q + e * 21; w[1] = max(2., w[1]); u = (v.X - q[0]) * e[0] + (v.Y - q[1]) * e[1] + (v.Z - q[2]) * e[2]; s = np.cross(e, (0, 1, 0)); s /= np.linalg.norm(s); f = np.cross(s, e); x, y = (v.X - q[0]) * s[0] + (v.Y - q[1]) * s[1] + (v.Z - q[2]) * s[2], (v.X - q[0]) * f[0] + (v.Y - q[1]) * f[1] + (v.Z - q[2]) * f[2]; k = np.clip(u / 21, 0, 1); m = (u > -6) & (u < 21 - 5 * hsh(np.floor(x / 1.8 + 30), i * 1.)) & (np.hypot(x / (3.4 + 8.4 * k ** .8), y / (3.2 + 1.2 * k)) < 1) & (v.Y > 0); shade(v, m, BROOMY, .50 + .30 * (hsh(np.floor(x / 1.5 + 30), np.floor(y / 1.8 + 30), i * 1.) - .5) - .18 * k + .05 * n, grain=.05); shade(v, m & (np.abs(u - 1.5) < 1.8), [0x5d4524, 0x836538, 0xa88750], .5)
    return weather(v, .24, .24, 47, (1., .97, .88), .93)
def sadang():
    """버려진 사당(5x3.8m, 높이 4.5m): 문짝이 떨어진 기와집 한 채. 지붕 한쪽이 내려앉고 그리로 대가 뚫고 나왔다"""
    W, D, H = 84, 58, 84; v = Vox((-132, 0, -106), (132, 190, 106), 48); X, Y, Z = v.X, v.Y, v.Z; n, n2 = noise(v, 6, 3), noise(v, 2, 4); rubble(v, (np.abs(X) < W + 14) & (np.abs(Z) < D + 14) & (Y < 13), np.where(np.abs(X) > W + 9, Z, X), Y, seed=6, size=(21., 7.)); old(v, (np.abs(X) < W + 16) & (np.abs(Z) < D + 16) & (Y > 12) & (Y < 16), 49, .46); stone_ = [0x2a2422, 0x3a2f2a]
    for x in (-W, -W / 3, W / 3, W):
        for z in (-D, D): d = np.hypot(X - x, Z - z); m = (d < 5.8) & (Y > 15) & (Y < H + 16); shade(v, m, CINNA, .46 + .2 * (-(X - x) / 6) + .12 * n, grain=.06); shade(v, m & (n + .7 * n2 > .5), TIM, .48, grain=.1)
    wall = (Y > 15) & (Y < H + 8) & ((np.abs(np.abs(X) - W) < 3) & (np.abs(Z) < D) | (np.abs(Z + D) < 3) & (np.abs(X) < W)); gone = (np.hypot((X + 30) / 24, (Y - 52) / 22) < 1 + .2 * n) & (Z < 0) | (np.hypot((Z + 6) / 20, (Y - 40) / 24) < 1 + .25 * n) & (X > 0); shade(v, wall & ~gone, HOE, .36 + .12 * n + .05 * n2 - .22 * np.clip(1 - (Y - 15) / 22, 0, 1), grain=.05); shade(v, wall & gone & (((X + Z + 200) % 7 < 1.7) | (Y % 7 < 1.7)), DRYCANE, .36); shade(v, wall & ~gone & (np.abs(n - .2) < .05), stone_, .5)
    for y0 in (20, H + 6): shade(v, (np.abs(Y - y0) < 4) & ((np.abs(np.abs(Z) - D) < 4) & (np.abs(X) < W) | (np.abs(np.abs(X) - W) < 4) & (np.abs(Z) < D)), CINNA, .40 + .12 * n)
    for x0, x1, kind in ((-W, -W / 3, 0), (-W / 3, W / 3, 1), (W / 3, W, 2)):
        q = v.part(x0 + 5, x1 - 5, 23, H + 2, D - 4, D + 34)
        if kind != 1: u, w = q.X - x0 - 5, q.Y - 24; shade(q, (np.abs(q.Z - D) < 1.5) & ((u % 7.4 < 1.7) | (w % 7.4 < 1.7) | (w < 15)) & ((u - 20) * (1 if kind else 0) < 22 - .3 * w), TIM, .46 + .1 * (q.soft - .5), grain=.06)
    shade(v, (np.abs(X) < W - 6) & (np.abs(Z) < D - 4) & (Y > 15) & (Y < 17.4), [0x1c1a18, 0x2a2623, 0x3a342e], .5 + .1 * n); shade(v, (np.abs(X) < 30) & (np.abs(Z + D - 18) < 11) & (Y > 16) & (Y < 42), TIM, .42); [shade(v, (np.hypot(X - x, Z + D - 18) < 3.4 * (.6 + .4 * np.sin((Y - 42) * .3))) & (Y > 41) & (Y < 56), STEELY, .4) for x in (-17, 17)]
    giwa(v, W + 34, D + 34, H + 12, 58, inner=(W, D), lift=13, flare=6, seed=50); g = noise(v, 4, 51); e = np.hypot((X - 44) / 40, (Z - 30) / 38); v.cut((e < 1 + .16 * g) & (Y > H + 11)); [pole(v, (x, H + 14, 30), (x + 1, H + 32, 0), 2.6, 7 + int(x), OLDER, 15., True) for x in (20, 38, 56)]; weather(v, .26, .34, 52, (.97, 1.0, .95), .93)
    for i, (x, z, h, a) in enumerate(((38, 22, 186, 3), (52, 34, 178, 5), (46, 12, 170, -4))): stalk(v, [(x, 14, z), (x + a, h * .55, z + 1), (x + 2.4 * a, h, z - 2)], 4.4, 2.8, 60 + i, GREEN, 17., True, 0., False)
    return v
def signpost_b():
    """깊은 대숲 어귀의 나무판"""
    import revel; return mossy_(revel.signpost('깊은대숲', 2, True))
def mossy_(v): return weather(v, .10, .26, 64, (.96, 1., .96), .94)
# ---- 못 가운데의 거북 바위와, 낮에는 둘이었다가 밤이면 하나가 되는 대(만파식적의 대)
JADE = [0x4c6a55, 0x6f9074, 0x95b291, 0xb9cfab, 0xd9e5c6, 0xf3f6e0]
def geobuk():
    """거북 바위(2.7x1.9m, 높이 .9m): 물 위로 고개를 든 거북을 닮은 바위. 등에는 육모 무늬가 희미하고 이끼가 덮였다"""
    v = Vox((-42, 0, -52), (42, 44, 66), 61); X, Y, Z = v.X, v.Y, v.Z; n, n2 = noise(v, 5, 3), noise(v, 2, 4); g = 1 + .05 * n; shell = (((X / 34) ** 2 + ((Z + 6) / 42) ** 2) * g < 1 - np.clip(Y / 30, 0, 1) ** 1.7) & (Y < 31); rim = (((X / 38.6) ** 2 + ((Z + 6) / 46.4) ** 2) * g < 1) & (Y < 9 + 1.4 * n2); m = shell | rim
    m |= v.cap((0, 10, 30), (0, 19, 45), 9.6, 7.4) | v.ell((0, 23, 51), (9.6, 7.8, 11.4), 2.3) | v.ell((0, 20, 59), (6.4, 5., 6.), 2.3) | v.cap((0, 7, -46), (4, 4, -52), 4., 2.)
    for s in (1, -1): m |= v.ell((s * 32, 5, 23), (8.4, 6.4, 10.), 2.3) | v.ell((s * 31, 4.4, -32), (8., 5.6, 9.), 2.3)
    eye = v.ell((7.6, 27, 53), (2.8, 2.5, 3.), 2.2) | v.ell((-7.6, 27, 53), (2.8, 2.5, 3.), 2.2); brow = v.cap((3.4, 30, 56), (9.6, 30.6, 50), 1.7) | v.cap((-3.4, 30, 56), (-9.6, 30.6, 50), 1.7); m |= eye | brow; m &= ~((np.abs(Y - 18.4 + .05 * np.abs(X)) < .9) & (Z > 53)); old(v, m, 62, .46); lit(v, eye, 1.55); [groove(v, (np.hypot(Z - 54, Y - 27) < 1.1) & (X * s > 8.4)) for s in (1, -1)]; lit(v, (Z > 46) & (Y > 15) & ~eye, 1.08)
    u, w = X / 12.4, (Z + 6) / 14.4; i = np.round(w); j = np.round(u - .5 * (i % 2)) + .5 * (i % 2); d = np.full(v.n, 9.); e = d.copy()          # 등의 육모 무늬
    for di in (-1, 0, 1):
        for dj in (-1, -.5, 0, .5, 1):
            if (abs(di) % 2 == 1) != (abs(dj) % 1 == .5): continue
            q = np.hypot((u - j - dj) * .92, w - i - di); e = np.minimum(e, np.maximum(d, q)); d = np.minimum(d, q)
    groove(v, shell & (Y > 9) & (e - d < .13)); groove(v, rim & ~shell & (np.abs(np.sin(np.arctan2(X, Z + 6) * 13)) < .2) & (Y > 2)); return weather(v, .10, .30, 63, (.98, 1., .96), .96)
def twin(k=0):
    """거북 바위에 난 옥빛 대(7m). a 낮: 두 그루가 벌어졌다가 끝에서 다시 마주 기운다. b 밤: 둘이 하나로 감겨 오른 한 그루"""
    v = Vox((-62, 0, -56), (62, 292, 56), 65 + k); r = np.random.default_rng(66 + k); h = 280
    if k: T = [(lambda y: (3 * np.sin(y * .012), 2 * np.cos(y * .01)), 5.2, h)]
    else: T = [(lambda y, s=s: (s * (5.4 + 15 * np.sin(np.clip(y / h, 0, 1) * 3.14) ** 1.2), s * (1.6 - 5 * np.sin(y / h * 2.6))), 3.7, h - 14 * (s > 0)) for s in (1, -1)]
    L = [c for at, _, t, in T for c in clumps(at, t, r, .46, 1., .62, n=9)]; plume(v, L, [0x25503a, 0x356b46, 0x4f8a54, 0x74a865, 0xa2c57c, 0xd4e3a4], 67 + k, p=4, t=(12, 26), edge=.14)
    for i, (at, R, t) in enumerate(T): culm(v, at, R, R * .5, t, 68 + i + 2 * k, JADE, ring=h, k=1., raw=False)
    if k: a = np.arctan2(v.X - 3 * np.sin(v.Y * .012), v.Z - 2 * np.cos(v.Y * .01)); m = v.on & (np.hypot(v.X - 3 * np.sin(v.Y * .012), v.Z - 2 * np.cos(v.Y * .01)) < 6.4) & (np.abs(((a / 6.283 + v.Y / 46) % 1) - .5) < .05); v.put(m, JADE[3:], .04, 0., .55)
    return v
# ---- 대나무 장군의 기술에 나오는 것: 쓰러지는 대, 솟는 대창
def topple():
    """베여 쓰러지는 왕대(12m, 5cm 칸): 밑동이 비스듬히 잘렸다. 발치가 원점이다"""
    v = Vox((-44, 0, -44), (44, 250, 44), 71); r = np.random.default_rng(72); at = lambda y: (4 * np.sin(y * .008), 3 * np.sin(y * .011)); plume(v, clumps(at, 480, r, .44, 2., .95, n=10), FROND, 73, p=1, t=(4, 10), rise=.62, base=.03, bare=.42, tips=0.); culm(v, at, 6.2, 1.5, 480, 74, GREEN, ring=480, k=2., raw=True); cut = v.on & (v.Y < 4 + .8 * v.X) & (np.hypot(v.X, v.Z) < 5); v.cut(cut); shade(v, v.on & (v.Y < 7 + .8 * v.X) & (np.hypot(v.X, v.Z) < 5), [0xc4b47a, 0xe2d49a, 0xf6edc4], .5 + 0 * v.Y); return v
def stakes():
    """땅을 뚫고 솟은 대창 한 무더기(1.8m, 5cm 칸. 수십 무더기가 한꺼번에 솟으므로 가볍게): 쇠처럼 굳은 대. 비스듬히 벤 끝이 희게 달았다"""
    v = Vox((-15, 0, -15), (15, 41, 15), 75); X, Y, Z = v.X, v.Y, v.Z
    for i, (x, z, lx, lz, h, R) in enumerate(((0, .5, .02, .03, 37, 2.), (-5.5, -2.5, -.17, -.06, 29, 1.7), (5, -3.5, .18, -.10, 31, 1.7), (-3.5, 5.5, -.10, .20, 25, 1.6), (5.5, 4.5, .17, .17, 27, 1.6), (0, -7, .02, -.24, 22, 1.5))):
        q = v.part(x - 13, x + 13, 0, h + 1, z - 13, z + 13); g = np.floor(q.Y / 4) * 4 + 2; u, w = q.X - np.round(x + lx * g), q.Z - np.round(z + lz * g); d = np.hypot(u, w); a = i * 2.1; top = h - 5 + (u * np.cos(a) + w * np.sin(a)) * 2.7; m = (d < R) & (q.Y < top); n = np.floor((q.Y + i * 3) / 7); node = ((q.Y + i * 3) % 7) < 1.; key = (-u * .5 + w * .46) / R; shade(q, m, [0x1f2b2a, 0x344442, 0x52655e, 0x788b7e, 0xa4b3a0], .46 + .3 * key + .14 * (hsh(n, i * 1.) - .5) + .26 * node, grain=.03); q.put(m & (q.Y > top - 2.2), [0xd2e2e6, 0xf2f9fa, 0xffffff], .03, 0., .9)
    g = np.random.default_rng(5)
    for i in range(9): a = i * 2.4; d = 7 + 5 * g.random(); s = 1.6 + 1.6 * g.random(); shade(v, v.ell((np.sin(a) * d, s * .3, np.cos(a) * d), (s * 1.2, s, s), 3.) & ~v.on & (Y > -1), [0x2e2a22, 0x453e31, 0x605743, 0x7c7057], .5 + .2 * (v.soft - .5))
    return v
def veil(k):
    """흰망태버섯: 가는 대 위의 까만 갓 밑으로 흰 그물치마가 넓게 퍼진다. 밤이면 은은히 빛난다"""
    v = Vox((-26, 0, -26), (26, 32, 26), 33 if k == 'c' else 35); LACE = [0x6a7670, 0x93a097, 0xbdc8bd, 0xe6ecdf]
    for i, (x, z, h) in enumerate([(-3, 2, 29), (11, -5, 20), (-13, -10, 15)] if k == 'c' else [(2, 0, 23), (-11, 8, 16)]):
        m = h / 24; q = v.part(x - 13 * m - 2, x + 13 * m + 2, 0, h + 4, z - 13 * m - 2, z + 13 * m + 2); X, Z = q.X - x - (q.Y * .06 * (i - 1)), q.Z - z; d, a, y = np.hypot(X, Z), np.arctan2(X, Z), q.Y / m
        shade(q, (d < max(1.5, 1.9 * m)) & (y < 21), [0x8d8f80, 0xb9baa8, 0xdcdccb], .45 + .2 * (-X + Z) / 3 - .25 * (y < 5), glow=.05); R = np.interp(y, [7, 9, 12, 16, 19, 21], [11.6, 10.6, 8.4, 5.6, 3.8, 3.0]) * m * (1 + .06 * np.sin(a * 5 + i)); skirt = (np.abs(d - R) < .9) & (y > 7.6 + 1.5 * np.sin(a * 4 + i * 2)) & (y < 21); n = np.round(np.interp(y, [7, 20], [12, 9])); hole = (((a / 6.283 * n + .5 * (np.floor(y / 2.9) % 2)) % 1) < .56) & ((y / 2.9) % 1 > .30) & (y < 19.4)
        shade(q, skirt & ~hole, LACE, .18 + .042 * y + .12 * (-X + Z) / 8, glow=.13); c = q.ell((x + h * .06 * (i - 1), 21.6 * m, z), (4.5 * m, 4.6 * m, 4.5 * m)) & (y > 20); shade(q, c, [0x14170f, 0x24281b, 0x3a3f29, 0x585b3c], .35 + .10 * (y - 21) + .25 * (-X + Z) / 5); shade(q, c & (y > 24.9), [0xa9a994, 0xdedec8], .6 + 0 * y)
    return v
veil_c, veil_d = (lambda: veil('c')), (lambda: veil('d'))
NAMES = ('muin_a', 'muin_b', 'munin_a', 'munin_b', 'seokho', 'seokyang', 'mangju_a', 'mangju_b', 'jangmyeong', 'sangseok', 'hoseok_a', 'hoseok_b', 'hoseok_c', 'nangan_a', 'nangan_b', 'gokjang_a', 'gokjang_b', 'bibak', 'doltap_a', 'doltap_b', 'hongsal', 'geumcut', 'mokchaek_a', 'mokchaek_b', 'geoma', 'changga', 'gunki_a', 'gunki_b', 'gunki_c', 'gunmak', 'gapju_a', 'gapju_b', 'leafheap_a', 'leafheap_b', 'brooms', 'sadang', 'geobuk', 'twin_a', 'twin_b', 'topple', 'stakes', 'signpost_b', 'veil_c', 'veil_d')
for _n in NAMES:
    if _n[-2] == '_' and _n not in globals(): globals()[_n] = (lambda f=_n[:-2], k='abc'.index(_n[-1]): globals()[f](k))
ALL = {n: (globals()[n], .05 if n in ('topple', 'stakes') else .025) for n in NAMES}; HIGH = set(); TINT = {}; SHADY = {}; EASE = {}
FAR = {n: 2 if n in ('hongsal', 'gunki_a', 'gunki_b', 'gunki_c', 'gunmak', 'sadang', 'gokjang_a', 'gokjang_b', 'bibak', 'muin_a', 'muin_b', 'munin_a', 'munin_b', 'hoseok_a', 'hoseok_b', 'hoseok_c', 'nangan_a', 'nangan_b', 'mokchaek_a', 'mokchaek_b', 'jangmyeong', 'changga', 'geoma', 'geumcut', 'twin_a', 'twin_b', 'topple') else 1 for n in NAMES}
def cover(v, n): return None
