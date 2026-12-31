"""땅과 배치. 미터 단위, x 동쪽, z 남쪽(+). 마을은 레퍼런스 그림에서 잰 자리 그대로 북쪽에, 사냥 들판은 대문 남쪽에 둔다."""
import numpy as np
from vox import nd
import ground as paint
C, UP = .1, .05; X0, X1, Z0, Z1 = -40., 40., -34., 50.; NX, NZ = round((X1 - X0) / C), round((Z1 - Z0) / C); CX, CZ, RX, RZ = 0., 9., 22., 28.          # 땅 한 칸 10cm, 턱 하나 5cm
S = {}                                              # 이름 → [x, z, 돌림, 크기]
def put(n, x, z, r=0., s=1.): S.setdefault(n, []).append([round(float(x), 3), round(float(z), 3), round(float(r), 2), round(float(s), 2)])
BOX, ROUND, LAMP, PIC = [], [], [], []                      # LAMP: x, y, z, 세기, 넓이, 불꽃(없음 늘/0 빛만/2 밤에만/3 놀이를 시작한 뒤에만)
LITTER = [((0, 580), (60, 570), (90, 470), (130, 330), (414, 303), (497, 290), (593, 259), (697, 259), (869, 252), (1281, 252), (1667, 320), (1760, 310), (1874, 269), (1943, 259), (2040, 238), (2109, 234), (2315, 245), (2398, 272), (2453, 279), (2562, 297)), ((0, 1133), (90, 1150), (240, 1200), (345, 1281), (380, 1340), (400, 1700), (2562, 1700))]          # 그림에서 낙엽 덮인 비탈이 끝나는 줄(위쪽), 앞줄 왼쪽의 낙엽이 시작하는 줄
PICTURE = dict(                                     # 레퍼런스 그림(2562 x 1296)에서 풀 밑동이 선 점
    reed='524,266 566,224 610,176 690,206 744,184 880,160 940,128 440,336 494,444 836,536 1646,184 1704,160 1736,292 1772,304 1822,300 1704,410 1752,424 1852,400 2370,252 2410,224 2440,336 2540,332 1684,828 1732,820 1712,1036 1834,1030 1900,968 808,946 260,1116 196,1060 30,1290 96,1300 1964,1280 2550,1280 2100,120 2480,190',
    grass='366,201 236,240 624,288 803,301 862,301 847,356 599,403 521,506 452,557 690,528 783,545 76,477 17,441 14,414 79,655 186,662 403,655 421,469 1784,163 2195,109 2289,119 2182,148 2297,150 2174,181 2528,194 1986,192 2078,221 1922,257 2109,246 1909,297 2112,298 2215,301 2315,238 2040,320 2153,345 1910,370 1960,374 2326,379 1653,379 1653,462 1719,452 1871,452 2081,445 2319,461 2415,426 2493,472 2526,472 2215,502 1778,509 2484,538 2464,578 2305,576 1915,592 2384,607 2495,621 2084,626 2178,650 '
          '83,692 1124,868 686,970 883,970 852,1022 683,1048 1010,1012 1003,1064 631,1062 638,1127 348,1043 352,1138 448,1116 379,1154 707,1211 62,1218 234,1218 324,1218 21,1254 110,1269 428,1255 369,1279 531,1274 924,1225 983,1226 870,1269 779,1212 852,1223 1062,1265 641,1292 703,1288 921,1292 1055,1178 1478,885 2215,943 2357,985 2178,1030 2153,1062 1684,1047 1840,1064 1933,1152 1984,1152 2112,1140 2074,1002 2115,1005 2329,1148 1712,1192 1467,1175 1495,1189 1443,1206 1467,1284 1833,1252 1898,1288 2229,1211 2402,1250 2516,695',
    daisy='2300,300 2078,397 2219,394 2067,651 759,1123 1141,1034 1103,1264 652,1274 1688,1095 2447,1178 1698,1178 2215,1257', bush='359,172 276,252 814,248 290,1264')
WARM = [[-2.1, 1.5, -13.4, 1.1, .74], [0., 1.5, -12.7, 1.7, 1.12], [2.0, 1.5, -13.4, 1.1, .70]]                         # 집 안의 불빛이 새어 나오는 자리
def pathx(z): return 1.5 * np.sin((z + 2) * .13) * np.clip((z - 1) / 9, 0, 1)
def lane(x): return -9.65 + np.maximum(0, x - 2.5) ** 1.5 * .195 + np.maximum(0, -x - 3.5) ** 1.4 * .07          # 그림처럼 양 끝이 앞으로 휜다
def village():
    """그림 속 자리를 첫 화면의 카메라에서 거꾸로 재어 옮겼다(그림의 점 → eye() 로 땅에 닿는 곳)"""
    put('house', 0, -16.3); BOX.append([-3.15, 3.15, -18.4, -14.2]); put('shed', -8.68, -13.82); BOX.append([-10.1, -7.25, -14.83, -12.88])
    put('pine', -4.54, -12.74); put('maple', -10.75, -15.2, .2, 1.02); put('maple', 6.1, -14.96, 0, 1.03); put('persimmon', 8.22, -11.3); put('jars', 3.85, -12.13); BOX.append([2.33, 5.37, -12.66, -11.61])
    put('logs', -6.2, -13.9, .1); put('jar_big', -5.21, -12.9); put('jar_small', -5.76, -12.45); ROUND.extend([[-6.2, -13.9, .72], [-5.21, -12.9, .45], [-5.76, -12.45, .35]]); put('jar_open', -6.9, -11.26); ROUND.append([-6.9, -11.26, .28]); LAMP.append([-6.9, .54, -11.26, 1, .62, 2])
    put('mortar', -2.48, -12.3, .3); put('basket', -1.58, -13.47); put('bucket', 1.70, -13.47, .2); ROUND.extend([[-2.48, -12.3, .33], [-1.58, -13.47, .33], [1.70, -13.47, .28]]); LAMP.append([3.89, 1.2, -12.30, 1.3, .8]); LAMP.append([4.22, .77, -11.85, 1., .7])
    for s, a, b in ((-1, 'wall_b', 'wall_a'), (1, 'wall_a', 'wall_b')): put(a, s * 3.06, -5.35); put(b, s * 6.06, -5.35); BOX.append(sorted([s * 1.55, s * 7.57]) + [-5.6, -5.12])
    put('wall_end', -8.16, -5.35, np.pi); BOX[-2][0] = -8.77
    for s in (-1, 1): put('post', s * 1.585, -1.65); BOX.append([s * 1.585 - .34, s * 1.585 + .34, -2.23, -1.07]); LAMP.append([s * 1.585, 1.345, -1.30, .9, .56]); LAMP.append([s * 1.585, 1.345, -2.0, 1., .4, 3])
    put('angry', -2.51, -.68, .03, .92); put('gentle', 2.63, -.68, -.03, .92); put('sotdae', 9.38, -.8); put('pagoda', 7.78, -1.5, 0, .93); LAMP.append([7.78, 1.27, -1.5, 1.3, .95, 2]); put('jar_open', 8.7, -.2); LAMP.append([8.7, .54, -.2, 1, .62, 2]); LAMP.append([-2.9, 1.5, .5, .40, .7, 0]); LAMP.append([3.0, 1.5, .5, .40, .7, 0]); LAMP.extend([[-1.585, .9, -.62, .74, .42, 0], [1.585, .9, -.62, .74, .42, 0], [7.78, .7, -.62, .8, .55, 0], [3.85, .6, -11.15, .7, .62, 0]]); ROUND.extend([[-2.51, -.68, .4], [2.63, -.68, .38], [9.38, -.8, .15], [7.78, -1.57, .78], [8.7, -.2, .28]])
    put('rock_a', 10.95, -13.1, .4, 1.02); put('rock_c', -7.83, .72, 0, .88); put('rock_a', -9.53, -2.78, 1.7, 1.2); put('rock_a', 7.65, 3.85, .2, .8); put('pine', -5.48, 6.75, 0, .87); put('maple', -8.39, 4.3, .3, .88); put('persimmon', 5.53, 6.75, 0, .87); put('maple', 9.65, 6.95, 1.2, .87)          # 카메라에 가까운 앞줄은 그만큼 작게 놓아야 그림과 크기가 같다
def solid(name, x, z, s=1.): ROUND.append([round(x, 2), round(z, 2), round({'maple': .30, 'pine': .38, 'persimmon': .32, 'rock_a': .92, 'rock_b': .56, 'rock_c': .95}[name] * s, 2)])
def edge(x, z): return (np.abs((x - CX) / RX) ** 3 + np.abs((z - CZ) / RZ) ** 3) ** (1 / 3)
WOOD = ('pine', 'maple', 'persimmon', 'rock_a', 'rock_b', 'rock_c')
def field():
    r = np.random.default_rng(21); near = lambda x, z, d, L: all(np.hypot(x - a, z - b) > d for a, b in L)
    for n, x, z in (('maple', 16.2, 3.4), ('maple', -12.5, 14.5), ('pine', 13.4, 17.5), ('persimmon', -13, 24), ('maple', 7.5, 27.5), ('pine', -4.5, 31), ('pine', 14.5, 32), ('rock_b', -6.4, 14.8), ('rock_b', 5.8, 18.6), ('rock_a', -15, 18.5), ('rock_b', 14.4, 24.5), ('rock_a', 2.2, 34)): put(n, x, z, r.random() * 6, .94 + r.random() * .16)
    for n in WOOD:
        for a in S[n]: solid(n, a[0], a[1], a[3])
    trees = [(a[0], a[1]) for n in WOOD for a in S[n]]; k = 0
    for i in range(4000):                           # 둘레의 숲
        a = r.random() * 6.283; e = 1.05 + r.random() * .42; x, z = CX + np.sin(a) * RX * e * 1.06, CZ + np.cos(a) * RZ * e * 1.06
        if z < -13 and abs(x) < 13 or not near(x, z, 3.1, trees) or edge(x, z) < 1.05: continue
        spin, big = r.random() * 6, .92 + r.random() * .34; k += 1; trees.append((x, z))
        if e < 1.19: put(['maple', 'pine', 'maple', 'pine', 'persimmon', 'maple'][k % 6], x, z, spin, big)          # 벼랑에 파묻혀 허공에 뜬 것처럼 보이는 나무는 심지 않는다
        else: trees[-1] = (999, 999)
        if k > 72: break
    r2 = np.random.default_rng(5)
    for i in range(3000):                           # 벼랑 앞의 빈 데를 마저 채운다
        a = r2.random() * 6.283; e = 1.06 + r2.random() * .13; x, z = CX + np.sin(a) * RX * e * 1.06, CZ + np.cos(a) * RZ * e * 1.06
        if z < -13 and abs(x) < 13 or not near(x, z, 3.4, trees) or edge(x, z) < 1.05: continue
        trees.append((x, z)); put(['maple', 'pine', 'pine', 'maple', 'persimmon', 'maple'][i % 6], x, z, r2.random() * 6, .92 + r2.random() * .34)
    n = 30                                          # 둘레의 벼랑
    for i in range(n):
        a = i / n * 6.283; x, z = CX + np.sin(a) * (RX + 9.5), CZ + np.cos(a) * (RZ + 9.5)
        turn, s = np.arctan2(CX - x, CZ - z if z > -14 else 40) + (r.random() - .5) * .2, 1.05 + r.random() * .45 * (1.3 if z < -14 else 1)
        if z < -14: z = np.interp(x, [-18.5, -12.8, -9, -6.5, 0, 6.5, 9.5, 12.8, 18.5], [-25.2, -25.2, -24.6, -24.5, -25., -24.8, -24.8, -24.3, -25.2]) - 1.85 * s          # 집 뒤 벼랑의 밑동은 그림에서 잰 줄에 맞춘다
        if z < -14 and -9 < x < -4: turn -= .36          # 왼쪽 끝의 큰 바위가 비탈 앞으로 튀어나오지 않게
        put(('cliff_a', 'cliff_b')[i % 2], x, z, turn, s)
    for i in range(9): a = i / 9 * 6.283 + .2; put(('hill_a', 'hill_b')[i % 2], np.sin(a) * 105, 8 + np.cos(a) * 105, a + 3.1416, .8 + r.random() * .5)
    clump = nd.gaussian_filter(r.random((90, 90)), 2.2); clump = (clump - clump.min()) / np.ptp(clump); cl = lambda x, z: clump[int(np.clip((x + 45), 0, 89)), int(np.clip((z + 36), 0, 89))]
    tuft = nd.gaussian_filter(r.random((180, 180)), 1.7); tuft = (tuft - tuft.min()) / np.ptp(tuft); grove = lambda x, z: tuft[int(np.clip((x + 45) * 2, 0, 179)), int(np.clip((z + 36) * 2, 0, 179))]          # 풀은 무리 지어 난다
    def free(x, z): return way(np.array([x]), np.array([z]), 0)[0] > .22
    def boxed(x, z): return any(a - .16 < x < b + .16 and c - .16 < z < d + .16 for a, b, c, d in BOX) or any(np.hypot(x - a, z - b) < q + .1 for a, b, q in ROUND)
    E, F, R3, U, t = eye(); k = 0
    def ray(px, py): return F + R3 * ((px / 2562 * 2 - 1) * t * 1281 / 648) + U * ((1 - py / 648) * t)
    def framed(x, z): p = np.array([x, 0, z]) - E; q = p @ F * t; return abs(p @ R3 / q) < 1281 / 648 * 1.02 and -1.02 < p @ U / q          # 첫 화면에 드는 곳
    for kind, marks in PICTURE.items():                                                         # 그림에서 풀이 선 자리 그대로
        for w in marks.split():
            d = ray(*map(float, w.split(','))); q = -E[1] / d[1]; x, z = E[0] + d[0] * q, E[2] + d[2] * q; k += 1; n = f"{kind}_{('ab' if kind in ('daisy', 'bush') else 'abc')[k % (2 if kind in ('daisy', 'bush') else 3)]}"; put(n, x, z, (r.random() - .5) * .7, 1. + r.random() * .22 if kind == 'reed' else .92 + r.random() * .2); PIC.append((n, S[n][-1], E, d))
    for kind, want, e0, gate in ((('grass_a', 'grass_b', 'grass_c'), 1000, 1.3, 0), (('reed_a', 'reed_b', 'reed_c'), 330, 1.28, .5), (('daisy_a', 'daisy_b'), 120, 1.05, .3), (('bush_a', 'bush_b'), 110, 1.28, .5), (('pebbles',), 38, 1.15, 0)):
        k = 0
        for i in range(60000):
            x, z = X0 + r.random() * (X1 - X0), Z0 + r.random() * (Z1 - Z0); e = edge(x, z)
            if e > e0 or cl(x, z) + r.random() * .25 < gate or not free(x, z) or boxed(x, z): continue
            if kind[0] != 'pebbles' and framed(x, z) or z < 3 and abs(x) < 13 and r.random() < {'grass_a': .12, 'daisy_a': .4, 'bush_a': .8, 'pebbles': 1.}.get(kind[0], 0): continue          # 그림에 나온 데는 그림의 풀만 둔다
            if kind[0] == 'grass_a' and grove(x, z) + r.random() * .26 < .66: continue
            if kind[0] == 'reed_a' and (e < .8 and r.random() < .72 or z < 3 and abs(x) < 13): continue
            put(kind[k % len(kind)], x, z, r.random() * 6.283, (.80 + r.random() * .36) if kind[0] == 'grass_a' else .85 + r.random() * .4); k += 1
            if k >= want: break
def eye():
    """첫 화면의 카메라(main.js 의 OPEN 과 같다): 자리, 앞, 오른쪽, 위, 화각의 반"""
    t = np.tan(np.radians(2.5)); T = np.array([0, .62, -10.5]); E = T + 5.4 / t * np.array([0, np.sin(.326), np.cos(.326)]); F = (T - E) / np.linalg.norm(T - E); R = np.cross(F, [0, 1, 0]); R /= np.linalg.norm(R); return E, F, R, np.cross(R, F), t
def way(X, Z, n):
    """길까지의 거리(안쪽은 음수): 마을을 가로지르는 길, 대문으로 내려가는 길, 집 앞마당"""
    down = np.maximum(np.abs(X - pathx(Z)) - 1.21 - .22 * np.clip((Z - 1) / 5, 0, 1) - .07 * n, -Z - 9.); across = np.abs(Z - lane(X)) / np.hypot(1, (lane(X + .1) - lane(X - .1)) / .2) - 1.62 - .14 * n; yard = (np.hypot(X / 1.7, (Z + 12.4) * 1.) - 2.1 - .16 * n) * .8; k = 1.1
    a = np.minimum(down, across); h = np.clip(.5 + .5 * (across - down) / k, 0, 1); a = across * (1 - h) + down * h - k * h * (1 - h) * .6; return np.minimum(a, yard)
def ground():
    """[높이(턱 수), 바탕: 길까지의 거리, 낙엽이 덮인 정도, 밝기, 바퀴 자국]"""
    r = np.random.default_rng(2); x = X0 + (np.arange(NX) + .5) * C; z = Z0 + (np.arange(NZ) + .5) * C; X, Z = np.meshgrid(x, z, indexing='ij'); g = lambda s: (lambda a: (a - a.mean()) / a.std())(nd.gaussian_filter(r.random((NX, NZ)), s / C)); n1, n2, n4 = g(2.1), g(.8), g(4.8); e = edge(X, Z); d = way(X, Z, n2)
    leaf = (n4 * .5 + n1 * .35 + n2 * .22 + (e - .90 - .07 * np.clip((-10 - Z) / 4, 0, 1)) * 3.0 + np.clip((-22.9 - Z) / 2.2, 0, 1.4) + np.clip((-X - 8.6) / 2, 0, .8) * np.clip((-10.5 - Z) / 3, 0, 1) + np.clip((X - 9.5) / 3, 0, .8) * np.clip((-15 - Z) / 4, 0, 1) - 1.0) - np.clip(1 - d / .8, 0, 1) * 1.2 
   
    to = lambda v, *at: np.min([np.abs(v - a) for a in at], 0); wob = n1 * .025 + n4 * .05; bend = np.hypot(1, (lane(X + .1) - lane(X - .1)) / .2); low = np.clip((Z + 7.9) / .9, 0, 1); side = np.clip((np.abs(X) - .4) / 2.2, 0, 1)          # 바퀴 자국: 가장 가까운 자국까지의 거리를 담아 두면 성긴 칸으로도 가는 줄이 또렷하다
    turn = lambda cx, cz, rx, rz, a0, a1: (lambda u, w: (lambda f, t: np.abs(f - 1) * f / np.maximum(np.hypot(u / rx, w / rz), 1e-3) + np.clip(np.maximum(a0 - t, t - a1) / .5, 0, 1))(np.hypot(u, w), np.arctan2(w, u)))((X - cx) / rx + wob * .4, (Z - cz) / rz)          # 타원을 따라 도는 자국. 각 a0~a1 밖은 옅어진다
    y0, pi = -9.65, np.pi; front, back = np.clip((np.abs(X) - 2.3) / 1.1, 0, 1), side; along = (Z - lane(X)) / bend + wob * 1.5 + np.exp(-(X / 3.2) ** 2) * .5
    rut = np.minimum.reduce([to((X - pathx(Z)) / (1 + .42 * np.exp(-((Z + 7.6) / 2.2) ** 2)) + wob, -.80, -.44, .42, .80) + 1 - np.clip((Z + 8.2) / .4, 0, 1), to(along, -1.02, -.46) - .035 + 1 - back, to(along, .34, .98) - .035 + 1 - front]
        + [turn(3.4, -7.6, 3.4 - x, -7.6 - y0 - o, -pi + .05, -pi / 2 - .05) - .02 for x, o in ((1.136, .98), (.60, .34))] + [turn(-3.6, -7.6, 3.6 - x, -7.6 - y0 - o, -pi / 2 + .05, -.05) - .02 for x, o in ((1.136, .98), (.62, .34))]          # 대문에서 올라와 양쪽 길로 꺾인다
        + [turn(cx, cz, rx, rz, a, b) - .01 for cx, cz, rx, rz, a, b in ((-.2, -11.7, 4.3, 1.55, .5, 2.5), (.4, -11.9, 5.2, 2.35, .7, 2.2), (-.6, -11.6, 3.0, .95, .9, 2.7))])          # 마당을 크게 휘도는 자국
    rut = np.clip(1 - rut / .5, 0, 1) * np.clip(-d / .16, 0, 1) - .2 * np.clip(-n1 - 1.7, 0, 1)
    knoll = n1 * .55 + n4 * .95 + n2 * .10 - np.clip(1.6 - d, 0, 1.6) * 1.4; h = np.where(knoll > 1.0, 2., 0.) * (e > 1.) + np.where(knoll > 1.55, 2., 0.) * (e > 1.); up = np.clip(e - 1.04, 0, None); h += 4 * np.round(up * 13.5 + np.where(up > 0, np.maximum(0, (n1 * 1.25 + n4 * .85 + n2 * .75) * np.clip(up / .12, .35, 1)), 0)); h = np.clip(h, 0, 96)
    vill = np.maximum.reduce([np.abs(X) - 12, -20.5 - Z, Z - 3.]); h = np.round(h * np.clip(vill / 3.4 + n2 * .06, 0, 1))
    top = np.interp(X, [-14, -11, -9, -7.3, -6, -4, 4, 6.4, 7.7, 8.7, 9.3, 10.2, 13], [.6, .7, .92, 1.12, 1.3, 1.4, 1.35, 1.2, 1., .8, .65, .5, .5]); w = np.clip((14.5 - np.abs(X)) / 2, 0, 1) * (Z < -19)          # 집 뒤의 낙엽 비탈: 그림에서 벼랑 밑동이 보이는 높이까지 고르게 오른다
    h = np.round(h * (1 - w) + w * (top * np.clip((-20.4 - Z) / 3.5, 0, 1) ** 1.15 + n2 * .012) / UP).clip(0, 96)
    for a, b, q, w in BOX: h[(X > a - .3) & (X < b + .3) & (Z > q - .3) & (Z < w + .3)] = 0
    for a, b, q in ROUND: m = np.hypot(X - a, Z - b) < q + .5; h[m] = np.median(h[m])
    s = 1 + n1 * .045 + n4 * .05                                                                  # 넓은 얼룩과 물건 둘레의 그늘
    for p, q, k in ROUND: s = np.minimum(s, 1 - np.clip(1 - (np.hypot(X - p, Z - q) - k) / .5, 0, 1) ** 1.4 * .5)
    for p, q, u, w in BOX: s = np.minimum(s, 1 - np.clip(1 - np.hypot(np.maximum(0, np.maximum(p - X, X - q)), np.maximum(0, np.maximum(u - Z, Z - w))) / .55, 0, 1) ** 1.4 * .5)
    E, F, R3, U, t = eye(); P = np.stack([X, h * UP, Z], -1) - E; q = P @ F * t; px, py = (P @ R3 / q / (1281 / 648) + 1) * 1281, (1 - P @ U / q) * 648          # 그림에 나온 데는 낙엽과 맨흙의 경계를 그림대로
    line = lambda L: (lambda f: (f(px) - py) / np.hypot(1, (f(px + 9) - f(px - 9)) / 18 * 3.15))(lambda v: np.interp(v, *zip(*L)))          # 줄까지의 거리(가로는 땅에서 세 배 짧다)
    pic = np.maximum(line(LITTER[0]), -line(LITTER[1])) / 34; w = np.clip((np.minimum(px + 160, 2722 - px) + n1 * 60 + n2 * 50) / 220, 0, 1) * np.clip((1460 - py + n1 * 40) / 200, 0, 1); leaf = leaf * (1 - w) + w * (np.clip(pic, -1.7, 1.7) + n1 * .20 + n2 * .24)
    byte = lambda a: np.clip(np.round(a), 0, 255).astype(np.uint8); return h.astype(np.uint8), np.stack([byte(128 + d * 80), byte(128 + leaf * 60), byte(s * 128), byte(rut * 255)])
TILE, BLOCK = 20, 4                                 # 네모는 2m 를 넘지 않게 자르고, 8m 조각마다 모아 안 보이는 조각은 그리지 않는다
def tops(h, i0, j0):
    """한 타일의 윗면: 같은 높이끼리 네모로 묶는다"""
    out = []; open_ = {}
    for i in range(h.shape[0]):
        row = h[i]; cut = np.flatnonzero(np.diff(row)) + 1; s = np.concatenate([[0], cut]); e = np.concatenate([cut, [len(row)]]); now = {}
        for a, b in zip(s, e): now[(a, b, row[a])] = open_.pop((a, b, row[a]), i)
        out += [(i0 + k, j0 + a, i - k, b - a, y, 0, 0) for (a, b, y), k in open_.items()]; open_ = now
    return out + [(i0 + k, j0 + a, h.shape[0] - k, b - a, y, 0, 0) for (a, b, y), k in open_.items()]
def steps(h, ax, i0, j0):
    """턱마다 세우는 옆면. ax 0: x 가 바뀌는 자리, 1: z 가 바뀌는 자리"""
    out = []; H = h if ax == 0 else h.T
    for i in range(H.shape[0] - 1):
        row = np.stack([H[i], H[i + 1]], 1)
        if (row[:, 0] == row[:, 1]).all(): continue
        ch = np.flatnonzero(np.any(np.diff(row, axis=0), 1)) + 1
        for a, b in zip(np.concatenate([[0], ch]), np.concatenate([ch, [len(row)]])):
            p, q = row[a]
            if p != q: out.append(((i0 if ax == 0 else j0) + i + 1, (j0 if ax == 0 else i0) + a, b - a, abs(q - p), min(p, q), 1 + ax, int(p > q)))
    return out
def quads(h):
    out = []; blocks = []; h = h.astype(int); B = TILE * BLOCK
    for bi in range(0, NX, B):
        for bj in range(0, NZ, B):
            start = len(out)
            for i in range(bi, min(NX, bi + B), TILE):
                for j in range(bj, min(NZ, bj + B), TILE):
                    out += tops(h[i:i + TILE, j:j + TILE], i, j); out += steps(h[i:i + TILE + 1, j:j + TILE], 0, i, j); out += steps(h[i:i + TILE, j:j + TILE + 1], 1, i, j)
            blocks.append([start, len(out) - start])
    return np.array(out, '<u2'), blocks
def add(K):
    village(); field(); h, f = ground()
    for n, a, E, d in PIC:                          # 비탈에 선 풀은 비탈 높이까지 재어 그림의 그 점에 세운다
        for k in np.linspace(.94, 1.03, 700) * (-E[1] / d[1]):
            x, y, z = E + d * k
            if y <= h[np.clip(int((x - X0) / C), 0, NX - 1), np.clip(int((z - Z0) / C), 0, NZ - 1)] * UP: a[0], a[1] = round(float(x), 3), round(float(z), 3); break
        if any(p - .08 < a[0] < q + .08 and u - .08 < a[1] < w + .08 for p, q, u, w in BOX): S[n].remove(a)
    q, blocks = quads(h); print('\n땅', q.shape, '물건', sum(map(len, S.values())))
    import io; from PIL import Image; T = paint.tiles(); b = io.BytesIO(); Image.fromarray(np.concatenate(T[..., :3], 0).transpose(1, 0, 2)).quantize(128, dither=0).save(b, 'PNG', optimize=True); K.raw('ground.png', np.frombuffer(b.getvalue(), np.uint8), size=paint.N, many=len(T)); b = io.BytesIO(); Image.fromarray(paint.rock().transpose(1, 0, 2)).save(b, 'PNG', optimize=True); K.raw('rock.png', np.frombuffer(b.getvalue(), np.uint8), size=256); K.raw('ground.quads', q); K.raw('ground.h', h.T.copy()); K.raw('ground.field', f.transpose(0, 2, 1).copy())
    K.head['land'] = dict(cell=C, up=UP, x=X0, z=Z0, nx=NX, nz=NZ, center=[CX, CZ], radius=[RX, RZ], put=S, box=[[round(float(v), 3) for v in b] for b in BOX], round=ROUND, lamp=LAMP, warm=WARM, blocks=blocks)
