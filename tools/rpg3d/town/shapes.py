"""마을 건물을 빚는 연장: 초가, 기와, 너와 지붕과 벽, 문, 돌. 치수는 모두 미터로 적는다.
vox.py 는 복셀 몰이사냥(tools/rpg3d/voxel-hunt)의 것을 그대로 쓴다. 한 칸은 5cm(완성본의 두 배)이고, M 을 40 으로 바꾸면 2.5cm 로 나온다."""
import numpy as np
from vox import Vox, hsh, nd, rgb

M = 20                                              # 1m 를 몇 칸으로 나누는지
OAK = [0x4a2c28, 0x693d32, 0x8a5236, 0xab6539, 0xc98046]; DARK = [0x33211f, 0x432a26, 0x54342c]; STRAW = [0x9a6530, 0xb87a36, 0xd3903c, 0xe6a647, 0xf4bb57, 0xffd074]
KIWA = [0x2b3147, 0x363e57, 0x434d68, 0x525d79, 0x646f8b, 0x7c86a0]; BOARD = [0x4b3b3a, 0x625048, 0x7b6554, 0x957c63, 0xad9374, 0xc2a985]
MUD = [0xb07a49, 0xc08a56, 0xcf9a65, 0xdcaa76]; LIME = [0xcdb795, 0xdcc8a6, 0xe9d7b8, 0xf3e5ca]; PAPER = [0xf0dcb0, 0xf7e7c2, 0xfdf1d6]
STONE = [0x565669, 0x69687a, 0x7e7b89, 0x959098, 0xaca4a5, 0xc2b8b1]; CLAY = [0x7a4634, 0x93583f, 0xad6e4c, 0xc4865f]; IRON = [0x23242f, 0x31333f, 0x424552, 0x5a5e6b]
INDIGO = [0x24335a, 0x2e4274, 0x3a538c]; CREAM = [0xe3d1ab, 0xefe0be, 0xf8edd2]; AMBER = [0xb95425, 0xcf6a2c, 0xe38438]; RED = [0x7c2c28, 0x98382f, 0xb24838]; JADE = [0x2c5f57, 0x397a6d, 0x4b9484]; LEAF = [0x3d5a34, 0x4f7040, 0x66894d, 0x82a35c]
FLAME = [0x4aa8ff, 0x7cc8ff, 0xc4ecff]

class Mass(Vox):
    def __init__(s, x0, x1, y0, y1, z0, z1, seed=1, m=None):
        s.m = m or M; f, c = lambda v: int(np.floor(v * s.m)), lambda v: int(np.ceil(v * s.m)); super().__init__((f(x0), f(y0), f(z0)), (c(x1), c(y1), c(z1)), seed); s.x, s.y, s.z = s.X / s.m, s.Y / s.m, s.Z / s.m
    def b(s, x0, x1, y0, y1, z0, z1): return (s.x > x0) & (s.x < x1) & (s.y > y0) & (s.y < y1) & (s.z > z0) & (s.z < z1)          # 상자
    def e(s, c, r, p=2.): return (np.abs((s.x - c[0]) / r[0]) ** p + np.abs((s.y - c[1]) / r[1]) ** p + np.abs((s.z - c[2]) / r[2]) ** p) < 1          # 공
    def r(s, a, b, ra, rb=None): return s.cap([v * s.m for v in a], [v * s.m for v in b], ra * s.m, None if rb is None else rb * s.m)          # 막대
    def cyl(s, x, z, y0, y1, r0, r1=None, p=2.): r1 = r0 if r1 is None else r1; k = np.clip((s.y - y0) / (y1 - y0), 0, 1); q = r0 + (r1 - r0) * k; return (s.y > y0) & (s.y < y1) & (np.abs(s.x - x) ** p + np.abs(s.z - z) ** p < q ** p)
    def paint(s, m, cols, i, glow=0.):
        """i(0~1)로 고른 색"""
        C = np.array([rgb(c) for c in cols]); i = np.broadcast_to(i, s.n)[m]; s.on |= m; s.c[m] = C[np.clip((i * len(C)).astype(int), 0, len(C) - 1)]; s.g[m] = glow; s.kind[m] = 0; s.s[m] = 0; return s

def grid(a, step): return np.floor(a / step + 1000)

# ---- 지붕
def straw(v, a, b, eave, ridge, cx=0., cz=0., turn=False, seed=0):
    """초가: 네 귀가 둥글고 두툼하다. a, b 는 반너비와 반깊이"""
    x, z = v.x - cx, v.z - cz
    if turn: x, z = z, x
    L = max(.05, a - b * .95); sx, sz = np.maximum(np.abs(x) - L, 0) / (a - L), np.abs(z) / b; r = (sx ** 2.5 + sz ** 2.5) ** .4; q = np.where(sx > sz, z, x); lip = .40
    wob = (hsh(grid(q, .1), grid(r, .5), seed) - .5) * .05; k = np.clip(r, 0, 1); lay = (k * b / .52) % 1          # 층층이 얹은 짚
    top = eave + lip + (ridge - eave - lip) * (1 - k ** 1.5) - lip * .8 * np.clip((k - .88) / .12, 0, 1) ** 2 - .05 * (lay > .86); low = eave - .10 * np.clip((k - .93) / .07, 0, 1) + wob
    m = (r < 1 + wob * .6) & (v.y < top) & (v.y > low); i = hsh(grid(q, .05), seed, 3) * .34 + v.soft * .26 + .36 * (1 - k * .35) + .08 - .26 * (lay > .86); v.paint(m, STRAW, i)
    rope = m & (v.y > top - .10) & ((((k * b) % 1.04) < .05) | ((np.abs(q) % 1.1) < .05)) & (k < .97); v.paint(rope, STRAW[:2], v.rough)
    cap = (np.abs(z) < .24) & (np.abs(x) < L + b * .12) & (v.y > ridge - .2) & (v.y < ridge + .09 - (np.abs(z) / .24) ** 2 * .1); v.paint(cap, STRAW[1:5], hsh(grid(x + np.abs(z), .1), seed)); v.paint(m & (v.y < eave + .03), STRAW[:3], v.rough); return m | cap

def kiwa(v, a, b, eave, ridge, gable=None, lift=.26, sag=1.28, cx=0., cz=0., turn=False, point=False):
    """기와: 처마 끝이 들리고 지붕면이 안으로 휜다. gable: 합각이 서는 자리(반너비). 없으면 맞배, point 면 한 점으로 모이는 사모지붕"""
    x, z = v.x - cx, v.z - cz
    if turn: x, z = z, x
    ax, az = np.abs(x), np.abs(z); e, s = np.clip(ax / a, 0, 1), np.clip(az / b, 0, 1); rise, t = ridge - eave - .28, .28; up = lift * (e ** 5 * s ** 2 + (e ** 2 * s ** 5 if gable is not None or point else 0)); front = eave + t + rise * (1 - s) ** sag; hipped = np.zeros(v.n, bool)
    if point: hip = eave + t + rise * (1 - e) ** sag; hipped = hip < front; top = np.minimum(hip, front)
    elif gable is not None: g = gable; hip = np.where(ax > g, eave + t + rise * .50 * (1 - np.clip((ax - g) / (a - g), 0, 1)) ** sag, 99); hipped = hip < front; top = np.minimum(front, hip)
    else: hip = None; top = front
    along, down = np.where(hipped, z, x), np.where(hipped, a - ax, b - az); rib = ((along + 90.15) % .30) < .15; row = ((down + 9) % .30) < .06; top = top + up + .05 * rib; inside = (ax < a) & (az < b); low = eave + up - .02
    m = inside & (v.y < top) & (v.y > low); v.paint(m, KIWA, .20 + .30 * rib + .18 * v.rough + .16 * v.soft - .14 * row); end = m & (down < .06); v.paint(end & (v.y > low + .06), [0x4b5670, 0x9aa3b4], rib * .9); v.paint(m & (v.y < low + .08), OAK[:3], .3 + .5 * (((along + 90) % .24) < .12))          # 막새와 서까래
    L = gable if gable is not None else a - .04
    if not point:
        if gable is not None:                         # 합각 벽
            w = (ax > gable - .22) & (ax < gable - .02) & (v.y > hip.min() if False else ax < 99) & (v.y > eave + t + rise * .42) & (v.y < front - .1) & (ax > gable - .12); v.paint(w, LIME, v.rough); v.paint(w & (np.abs(z) < .07), OAK[1:3], .5)
        else: w = (ax > a - .34) & (ax < a - .2) & (v.y > low) & (v.y < top - .1) & (az < b - .3); v.paint(w, OAK[1:4], hsh(grid(z, .2), 7))
        ends = .24 * np.clip(ax / L, 0, 1) ** 4; bar = (az < .15) & (ax < L + .02) & (v.y > ridge - .3) & (v.y < ridge + .22 + ends); v.paint(bar, KIWA[:4], v.rough * .7); v.paint(bar & (v.y > ridge - .02) & (v.y < ridge + .06), LIME[1:], .8); v.paint(bar & (ax > L - .12), KIWA[3:], .7)
        edge = (ax > L - .26) & (ax < L) & (az < b * (.62 if gable is not None else 1.)) & (v.y < front + up + .17) & (v.y > front + up - .1); v.paint(edge, KIWA[:4], v.rough * .7)
    if hip is not None:                               # 추녀마루
        k = inside & (np.abs((hip if not point else eave + t + rise * (1 - e) ** sag) - front) < (.13 if not point else .10)) & (v.y < np.minimum(front, hip) + up + .17) & (v.y > np.minimum(front, hip) + up - .08) & (ax > (gable or 0)); v.paint(k, KIWA[:4], v.rough * .7)
    if point: v.paint(v.cyl(cx, cz, ridge - .2, ridge + .16, .22), KIWA[1:4], v.rough); v.paint(v.e((cx, ridge + .28, cz), (.17, .17, .17)), CLAY[2:], .7); v.paint(v.cyl(cx, cz, ridge + .36, ridge + .62, .07, .02), CLAY[2:], .7)
    return m

def shingle(v, a, b, eave, ridge, stones=(), turn=False):
    """너와: 넓은 나무판을 겹쳐 깔고 돌로 누른다"""
    x, z = (v.z, v.x) if turn else (v.x, v.z); az, ax = np.abs(z), np.abs(x); d = b - az; course = grid(d, .44); fr = (d / .44) % 1; wide = .26 + .10 * hsh(course, np.sign(z)); plank = grid(x + .17 * hsh(course, 5) * 3, wide); top = eave + .22 + (ridge - eave - .22) * np.clip(d / b, 0, 1) ** 1.06 + .11 * (1 - fr) + (hsh(plank, course, np.sign(z)) - .5) * .07; end = .14 * hsh(plank, course, 9)
    m = (ax < a - .10 * hsh(course, np.sign(x), 2)) & (d > -end * (course < 1001)) & (v.y < top) & (v.y > top - np.where(az < b - .3, 9, .32)) & (v.y > eave - .02); v.paint(m, BOARD, hsh(plank, course, np.sign(z)) * .62 + .2 * v.rough + .1 - .25 * (fr > .9)); v.paint(m & (v.y < eave + .06), OAK[:3], v.rough)
    v.paint((az < .16) & (ax < a) & (v.y > ridge - .1) & (v.y < ridge + .13), BOARD[:4], hsh(grid(x, .5), 3) * .7 + .2 * v.rough)
    for s in (-1, 1):
        for q in (.40, .74): y = eave + .40 + (ridge - eave - .22) * (1 - q); v.paint(v.r((-a + .15, y, s * b * q) if not turn else (s * b * q, y, -a + .15), (a - .15, y, s * b * q) if not turn else (s * b * q, y, a - .15), .055), OAK[2:4], v.rough)          # 누름대
    for px, q, r in stones: y = eave + .36 + (ridge - eave - .22) * (1 - abs(q)); c = (px, y, q * b) if not turn else (q * b, y, px); v.put(v.e(c, (r, r * .62, r * .85), 2.4), STONE[1:5], grain=.4)
    return m

# ---- 벽
def stones(v, m, cols=STONE, size=(.42, .24), seed=0, gap=True):
    """들쭉날쭉 쌓은 돌. 앞뒤와 옆 어디서 보아도 줄눈이 이어진다"""
    row = grid(v.y, size[1]); q = v.x + v.z; w = size[0]; col = grid(q + w * hsh(row, seed) * 1.0 + .16 * hsh(row, 3), w); fx, fy = ((q + w * hsh(row, seed) * 1.0 + .16 * hsh(row, 3)) / w) % 1, (v.y / size[1]) % 1; k = hsh(col, row, seed)
    v.paint(m, cols, .18 + k * .52 + v.rough * .12 + .16 * fy)
    if gap: j = m & ((fx < .07) | (fy < .11)); v.paint(j, [0x383a4d, 0x454658], v.rough)
    return m
def planks(v, m, cols=OAK, step=.24, up=True, seed=0):
    q = np.where(np.abs(v.x - np.round(v.x)) >= 0, (v.x + v.z) if up else v.y, 0); k = hsh(grid(q, step), seed); f = (q / step) % 1; v.paint(m, cols, .24 + .5 * k + .16 * v.rough - .3 * (f < .12)); return m
def walls(v, w, d, y0, y1, bays, side=2, cols=MUD, post=.20, cx=0., cz=0., foot=.32, wood=OAK, plank=False):
    """기둥과 들보로 짠 몸채. bays: 앞벽의 칸 수. 돌려주는 값은 앞벽 기둥의 x 자리들"""
    x, z = v.x - cx, v.z - cz; h, q = w / 2, d / 2; body = (np.abs(x) < h) & (np.abs(z) < q) & (v.y > y0) & (v.y < y1); v.put(body, cols, grain=.25)
    if plank: planks(v, body, wood, .22)
    if foot: stones(v, (np.abs(x) < h + .05) & (np.abs(z) < q + .05) & (v.y > y0) & (v.y < y0 + foot), seed=3)
    P = np.linspace(-h, h, bays + 1); Q = np.linspace(-q, q, side + 1); face = lambda p, r: (np.abs(np.abs(z) - q) < .10) & (np.abs(x - p) < r)
    for p in P: v.put((np.abs(x - np.clip(p, -h + post / 2, h - post / 2)) < post / 2) & (np.abs(np.abs(z) - q) < .09) & (v.y > y0) & (v.y < y1), wood[1:4], grain=.5)
    for p in Q: v.put((np.abs(z - np.clip(p, -q + post / 2, q - post / 2)) < post / 2) & (np.abs(np.abs(x) - h) < .09) & (v.y > y0) & (v.y < y1), wood[1:4], grain=.5)
    ring = (np.abs(x) < h + .09) & (np.abs(z) < q + .09) & ((np.abs(x) > h - .1) | (np.abs(z) > q - .1)); v.put(ring & (v.y > y1 - .22) & (v.y < y1), wood[:3], grain=.5)
    if not plank: v.put(ring & (v.y > y0 + .92) & (v.y < y0 + 1.03) & ((np.abs(x) > h - .02) | (np.abs(z) > q - .02)) & (np.abs(x) < h + .05) & (np.abs(z) < q + .05), wood[1:3], grain=.5)
    return P + cx
def door(v, x0, x1, y0, y1, z, leaves=2, glow=.42, back=False, low=.34):
    """살을 짠 종이 문. low: 아래 널판의 높이"""
    s = -1 if back else 1; f = lambda a, b: (v.z * s > z * s + a) & (v.z * s < z * s + b); area = (v.x > x0) & (v.x < x1) & (v.y > y0) & (v.y < y1); v.on &= ~(area & f(-.05, .3)); v.paint(area & f(-.12, -.05), PAPER, v.soft, glow); w = (x1 - x0) / leaves; u = (v.x - x0) % w; h = v.y - y0
    v.paint(area & f(-.10, 0) & ((u < .06) | (u > w - .06) | (h < .06) | (v.y > y1 - .06)), OAK[1:3], v.rough); v.paint(area & f(-.10, -.02) & (h < low), OAK[1:4], v.rough); bars = ((u % .16) < .05) | ((h % .20) < .05); v.paint(area & f(-.10, -.05) & bars & (h > low), OAK[1:3], v.rough); return v
def hollow(v, x0, x1, y0, y1, z0, z1, cols=DARK):
    """벽을 파서 안이 들여다보이는 칸"""
    m = v.b(x0, x1, y0, y1, z0, z1); v.on &= ~m; g = v.b(x0 - .06, x1 + .06, y0 - .06, y1 + .06, z0 - .06, z1) & ~m & v.on; v.paint(g, cols, v.rough); return m
def ropeline(v, a, b, drop, r=.02, cols=(0x8a6a3c, 0xb08a50), n=8):
    a, b = np.array(a, float), np.array(b, float); P = [a + (b - a) * k / n - np.array([0, drop * np.sin(np.pi * k / n), 0]) for k in range(n + 1)]
    for p, q in zip(P, P[1:]): v.put(v.r(p, q, max(r, .6 / v.m)), list(cols))
    return P
def pot(v, x, z, y, h, r, lid=True, cols=(0x3c2622, 0x51322a, 0x6d4433, 0x8d5c42)):
    """항아리"""
    t = (v.y - y) / h; w = np.interp(np.clip(t, 0, 1), [0, .12, .38, .6, .84, .93, 1.], [.5, .7, .94, 1., .84, .68, .72]) * r; m = (t > 0) & (t < 1) & (np.hypot(v.x - x, v.z - z) < w); v.clay(m, list(cols), gloss=.6)
    if lid: v.clay(v.e((x, y + h, z), (r * .86, h * .10, r * .86)), list(cols)[1:], gloss=.4)
    return m
