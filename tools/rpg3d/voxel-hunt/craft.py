"""마을의 집과 물건을 빚는 손: 나무, 널, 흙벽, 돌, 바위를 칠하는 법과 문, 창, 기둥, 들보, 살림살이.
나무, 돌, 흙벽, 창호지의 빛깔과 결은 크기표의 초가집에서 가져와 같은 마을의 집으로 보이게 한다."""
import numpy as np
from vox import Vox, hsh, nd, rgb
from pic import pic, spread
from things import shade, lum, step, OAK, STRAW, LID, MOSS, ROCK, TOP
EDGE = 0x8c8290          # 돌판의 모서리 빛. 마을마다 STONE, ROCK, TOP 과 함께 바꿔 쓴다
SLATE = [0x1b1d31, 0x252a43, 0x31385a, 0x3f476b, 0x525a7e, 0x6a7092, 0x868aa6, 0xa5a4b6]
TIMBER = [0x2b1d22, 0x3a2624, 0x4a2f29, 0x5a382d, 0x6c4432, 0x7f5138, 0x946140]
LIME = [0xcdb089, 0xd4b790, 0xdbbf98, 0xe1c79f, 0xe6cda6]; MUD = [0xa9642e, 0xb96f34, 0xc97835, 0xcb7c36, 0xd3873b]; ROOM = [0x8a6647, 0x906c4c, 0x967151, 0x9c7756]
END = [0x7c4a30, 0xa3653a, 0xc4824a, 0xdb9d5e, 0xeab678]
DARK = 0x241c22
pal = lambda cols: np.array([rgb(c) for c in cols], np.float32)
def pick(cols, t):
    C = pal(cols); return C[np.clip(np.floor(t * len(C)), 0, len(C) - 1).astype(int)]
def paint(v, m, C):
    """칸마다의 색 C(모형과 모양이 맞는 배열이나 한 색)를 m 자리에 칠한다"""
    v.on |= m; v.c[m] = np.broadcast_to(C, v.c.shape)[m]; v.kind[m] = 0; v.g[m] = 0; v.s[m] = 0; return v
def even(a): return (a - a.mean()) / (a.std() + 1e-9)
def wood(v, m, along, across, cols=TIMBER, id=0., lo=.12, hi=.86, **k):
    """나뭇결: 켜마다 다른 빛깔이 길게 이어지고, 군데군데 짧게 짙어진다"""
    c = np.floor(across[m]); a = along[m]; n = id[m] if isinstance(id, np.ndarray) else id; t = hsh(c, n, 1.) * .62 + hsh(np.floor(a / 13 + hsh(c, n, 2.) * 5), c, n) * .38; t = lo + (hi - lo) * t; C = pal(cols); v.on |= m; v.c[m] = C[np.clip(np.floor(t * len(C)), 0, len(C) - 1).astype(int)]; v.kind[m] = 0; v.g[m] = 0; v.s[m] = 0; return v
def planks(v, m, along, across, wide=10., cols=TIMBER, id=0., seam=True, **k):
    """널: 한 장마다 빛깔이 다르고 사이에 어두운 틈"""
    n = np.floor(across / wide); wood(v, m, along, across, cols, n + id, **k); q = m & ((across / wide) % 1 < 1.05 / wide); v.c[q] *= .42; e = m & ((across / wide) % 1 > 1 - 1.05 / wide); v.c[e] *= 1.10; return v
def plaster(v, m, cols=LIME, seed=0, big=9., amp=.17):
    """흙벽: 넓고 옅은 얼룩을 층지어. 위쪽(처마 그늘)과 기둥 곁은 조금 짙다"""
    t = even(nd.gaussian_filter(np.random.default_rng(seed).random(v.n, np.float32), (big, big * .5, big))); return shade(v, m, cols, .56 + t * amp, grain=0.)
def stones(v, m, u, y0=0., name='wall', flip=False):
    """크기표의 돌담 그림을 편다. u 는 옆으로 가는 자리"""
    A, on = pic(name); S = spread(A, on); w, h = S.shape[0] - 10, 30; i = np.floor(u[m]).astype(int); i = (i + 40 * w) % (2 * w); i = np.where(i >= w, 2 * w - 1 - i, i) + 5; j = np.floor(v.Y[m] - y0).astype(int) % (2 * h); j = np.where(j >= h, 2 * h - 1 - j, j); v.on |= m; v.c[m] = S[i, j]; v.kind[m] = 0; v.g[m] = 0; v.s[m] = 0; return v
IRON = [0x17161f, 0x24232e, 0x353440, 0x4b4a57, 0x6b6977]; BRASS = [0x6e4318, 0x9a6420, 0xc98c30, 0xeab64f, 0xffdf8e]
BOARD = [0x4c2f28, 0x5f3c2e, 0x734a35, 0x885a3d, 0x9c6a46]
# ---- 창고: 돌 위에 올린 널벽 기와집
def footing(v, W, D, h, out=8, seed=3):
    """건물 밑의 돌단: 앞면은 크기표의 돌담, 윗면은 넓적한 돌"""
    m = (np.abs(v.X) < W + out) & (np.abs(v.Z) < D + out) & (v.Y < h); u = np.where(np.abs(v.Z) > D + out - 3, v.X, v.Z); stones(v, m, u); r = nd.gaussian_filter(np.random.default_rng(seed).random(v.n[::2]), 1.); top = m & (v.Y > h - 1.1)
    cell = np.floor(v.X / 23 + .3 * np.floor(v.Z / 15)) * 7 + np.floor(v.Z / 15); edge = ((v.X / 23 + .3 * np.floor(v.Z / 15)) % 1 < .06) | ((v.Z / 15) % 1 < .09); shade(v, top, TOP, .45 + (hsh(cell, 3.) - .5) * .4 + even(r)[:, None, :] * .08 - edge * .9, grain=0.); lip = m & (v.Y > h - 3.2) & (v.Y < h - 1); v.c[lip] = v.c[lip] * .4 + rgb(EDGE) * .6; return m
# ---- 벽을 짜는 데 함께 쓰는 것
def sides(W, D, cx=0., cz=0.): return {k: (k, W, D, cx, cz) for k in 'fbrl'}          # 앞, 뒤, 오른쪽, 왼쪽 벽. cx, cz 는 몸채의 한가운데
def span(v, s, u0, u1, y0, y1, n0, n1):
    """벽의 한 토막: [토막, 옆으로 가는 자리(밖에서 보아 오른쪽이 +), 벽 앞면에서 밖으로 나온 만큼]"""
    k, W, D, cx, cz = s; x, z = dict(f=((u0, u1), (D + n0, D + n1)), b=((-u1, -u0), (-D - n1, -D - n0)), r=((W + n0, W + n1), (-u1, -u0)), l=((-W - n1, -W - n0), (u0, u1)))[k]; q = v.part(cx + x[0] - 1, cx + x[1] + 1, y0 - 1, y1 + 1, cz + z[0] - 1, cz + z[1] + 1); X, Z = q.X - cx, q.Z - cz; return (q, *dict(f=(X, Z - D), b=(-X, -Z - D), r=(-Z, X - W), l=(Z, -X - W))[k])
def leaf(v, s, u, y, kind='door', wide=None, glow=.46):
    """크기표 초가집의 띠살문이나 창을 벽에 끼운다. u 가운데 자리, y 밑의 높이. 종이는 한 칸 들어가고 살과 틀은 나온다"""
    A, on = pic('house'); A = spread(A, on); x0, x1, y0, y1 = dict(door=(113, 164, 0, 81), window=(53, 90, 41, 78), half=(113, 139, 0, 81))[kind]; A = A[x0:x1, y0:y1]; w, h = A.shape[:2]; k = 1 if wide is None else wide / w; q, U, N = span(v, s, u - w * k / 2, u + w * k / 2, y, y + h, -5, 7)
    i, j = np.floor((U - u) / k + w / 2).astype(int), np.floor(q.Y - y).astype(int); L = lum(A); paper = L > 190; rel = np.where(paper, -.9, np.where(nd.binary_dilation(paper, iterations=2), .1, 1.6)); ok = (i >= 0) & (i < w) & (j >= 0) & (j < h); i, j = np.clip(i, 0, w - 1), np.clip(j, 0, h - 1); m = ok & (N > -4) & (N < rel[i, j]); q.cut(ok & (N > -.9) & (N < 6)); paint(q, m, A[i, j]); q.g[m] = np.where(paper[i, j][m], glow, 0)
def bar(v, s, u0, u1, y0, y1, out=2.4, id=0., up=None, cols=TIMBER, back=4., **k):
    """벽 앞으로 나온 나무: 기둥이나 들보. 긴 쪽으로 결이 간다"""
    q, U, N = span(v, s, u0, u1, y0, y1, -back, out); m = (U > u0) & (U < u1) & (q.Y > y0) & (q.Y < y1) & (N < out) & (N > -back); up = (y1 - y0) > (u1 - u0) if up is None else up; wood(q, m, q.Y if up else U, U + 300 if up else q.Y, cols, id + u0 * .37 + y0 * .11, **k)
def panel(v, s, u0, u1, y0, y1, out, wide, cols=BOARD, id=0., up=True):
    """벽에 댄 널"""
    q, U, N = span(v, s, u0, u1, y0, y1, -4, out); m = (U > u0) & (U < u1) & (q.Y > y0) & (q.Y < y1) & (N < out) & (N > -4); planks(q, m, q.Y if up else U, U + 300 if up else q.Y, wide, cols, id)
RED = [0x3e1416, 0x5a1c1b, 0x7a2720, 0x963226, 0xae402d, 0xc65539]          # 석간주를 칠한 기둥
def pillar(v, x, z, y0, y1, r=5., cols=TIMBER, id=0., sq=False, **k):
    """둥근 기둥(sq 면 네모 기둥)"""
    v = v.part(x - r - 1, x + r + 1, y0 - 1, y1 + 1, z - r - 1, z + r + 1); d = np.maximum(np.abs(v.X - x), np.abs(v.Z - z)) if sq else np.hypot(v.X - x, v.Z - z); a = np.arctan2(v.X - x, v.Z - z) * r; m = (d < r) & (v.Y > y0) & (v.Y < y1); wood(v, m, v.Y, a + 60, cols, id + x * .7 + z * .3, **k)
def block(v, x0, x1, y0, y1, z0, z1): q = v.part(x0, x1, y0, y1, z0, z1); return q, (q.X > x0) & (q.X < x1) & (q.Y > y0) & (q.Y < y1) & (q.Z > z0) & (q.Z < z1)
def beam(v, x0, x1, y0, y1, z0, z1, cols=TIMBER, id=0., **k):
    """네모난 나무. 가장 긴 쪽으로 결이 간다"""
    q, m = block(v, x0, x1, y0, y1, z0, z1); e = (x1 - x0, y1 - y0, z1 - z0); g = int(np.argmax(e)); a = (q.X, q.Y, q.Z)[g]; b = q.Y + q.Z * 0 if g == 0 else q.X + q.Z if g == 1 else q.X + q.Y; b = np.where(np.abs(q.Z - (z0 + z1) / 2) > (z1 - z0) / 2 - 1, b, b + q.Z) if g == 0 else b; wood(q, m, a, b + 300, cols, id + x0 * .3 + z0 * .7 + y0 * .13, **k)
def rockfoot(v, x, z, r, h, seed=0):
    """기둥을 받치는 둥근 주춧돌"""
    v = v.part(x - r - 2, x + r + 2, 0, h + 2, z - r - 2, z + r + 2); m = v.ell((x, 0, z), (r, h, r), 2.6) & (v.Y > 0) & ~v.on; shade(v, m, ROCK + TOP, .40 + .34 * (v.Y > h * .72) + even(nd.gaussian_filter(v.rough, 1.6)) * .05, grain=.02)
def slab_top(v, m, h, seed=3, cell=(23., 15.)):
    """넓적한 돌을 깐 윗면"""
    n = np.floor(v.Z / cell[1]); q = v.X / cell[0] + .37 * n; edge = (q % 1 < 1.4 / cell[0]) | ((v.Z / cell[1]) % 1 < 1.4 / cell[1]); soft = even(nd.gaussian_filter(np.random.default_rng(seed).random((v.n[0], v.n[2])), 1.6)); shade(v, m, TOP, .46 + (hsh(np.floor(q) * 7 + n, 3.) - .5) * .42 + soft[:, None, :] * .07 - edge * .9, grain=0.); return m
def stairs(v, x, z0, wide, steps, seed=5):
    """댓돌: [높이, 깊이] 를 앞에서부터. z0 은 건물 쪽 끝"""
    z = z0
    for n, (h, deep) in enumerate(steps): m = (np.abs(v.X - x) < wide / 2 - n * 0) & (v.Z > z0 - 2) & (v.Z < z + deep) & (v.Y < h); z += deep; mott = even(nd.gaussian_filter(v.rough, 2.4)); q = m & ~v.on; shade(v, q, ROCK, .55 + mott * .10 + (hsh(np.floor((v.X - x) / 27 + n * .5), n * 1.) - .5) * .3 - .5 * (((v.X - x) / 27 + n * .5) % 1 < .05), grain=.02); slab_top(v, q & (v.Y > h - 1.2), h, seed + n, (27., deep)); e = q & (v.Y > h - 2.4) & (v.Y < h - 1.1); v.c[e] = v.c[e] * .5 + rgb(EDGE) * .5
PLUM = [0x7c2f22, 0x9c3f26, 0xbb532c, 0xd46a35, 0xe88848]; CREAM = [0xb99a72, 0xd2b68b, 0xe6cfa6, 0xf4e2be]; GREEN = [0x34462f, 0x47603a, 0x5f7a45, 0x7f9552, 0xa3ad62]; PALE = [0x9aa35c, 0xb9bd74, 0xd3d08d, 0xe8e2ab, 0xf4efc6]
def bottle(v, x, y, z, r, cols, tall=1.):
    """물약 병: 둥근 몸, 가는 목, 마개"""
    v = v.part(x - r - 2, x + r + 2, y - 1, y + r * 3.2 * tall + 1, z - r - 2, z + r + 2); v.clay(v.ell((x, y + r * .95, z), (r, r, r)), cols, bias=.1, deep=1.1, blot=0, grain=0, gloss=1); v.clay(v.rod(y + r * 1.6, y + r * 2.5 * tall, r * .36, r * .36, c=(x, z)), cols, bias=.2, blot=0, grain=0, gloss=1); v.put(v.rod(y + r * 2.4 * tall, y + r * 2.9 * tall, r * .46, r * .42, c=(x, z)), [0x8a5a34, 0xb07a46])
RUBY = [0x5e1018, 0x8c1a22, 0xc02a30, 0xe85046, 0xffa088]; JADE = [0x123c2a, 0x1c6040, 0x2f8f58, 0x5cc07a, 0xb0ecb0]; SKY = [0x14305e, 0x1f4c92, 0x3a78cc, 0x66aaf0, 0xb8e0ff]
def scroll(v, x, y, z, w, cols=CREAM, tie=0xb23a2c, along='x'):
    """말아 둔 두루마리"""
    v = v.part(x - w - 4, x + w + 4, y - 1, y + 7, z - w - 4, z + w + 4); a, b = (v.X - x, v.Z - z) if along == 'x' else (v.Z - z, v.X - x); d = np.hypot(b, v.Y - y - 2.4); m = (np.abs(a) < w) & (d < 2.6); shade(v, m, cols, .62 - b * .1 + (v.Y - y - 2.4) * .1); shade(v, m & (np.abs(a) > w - 1.1), cols, .3 + .5 * ((d % 1.6) < .8)); v.c[m & (np.abs(a) < 1.6)] = rgb(tie)
def crate(v, x, y, z, w, h, d, cols=BOARD, id=0.):
    """뚜껑 없는 나무 상자"""
    v = v.part(x - w - 1, x + w + 1, y - 1, y + h + 2, z - d - 1, z + d + 1); m = (np.abs(v.X - x) < w) & (np.abs(v.Z - z) < d) & (v.Y > y) & (v.Y < y + h); q = np.where(np.abs(v.Z - z) > d - 2, v.X, v.Z); planks(v, m, q, v.Y - y, 5.5, cols, id); v.cut((np.abs(v.X - x) < w - 1.6) & (np.abs(v.Z - z) < d - 1.6) & (v.Y > y + 2) & (v.Y < y + h + 1))
def cloth(v, x, y, z, w, r, cols, along='z'):
    """필로 만 옷감"""
    v = v.part(x - max(w, r) - 1, x + max(w, r) + 1, y - 1, y + 2 * r + 1, z - max(w, r) - 1, z + max(w, r) + 1); a, b = (v.Z - z, v.X - x) if along == 'z' else (v.X - x, v.Z - z); d = np.hypot(b, v.Y - y - r); m = (np.abs(a) < w) & (d < r); shade(v, m, cols, .6 + (v.Y - y - r) / r * .22 - b / r * .1); shade(v, m & (np.abs(a) > w - 1.1), cols, .25 + .6 * ((d % 2.) < 1.))
def basket_of(v, x, y, z, r, h, fill, n, cols, size=3.4, seed=1, weave=True):
    """소쿠리에 담은 것"""
    v = v.part(x - r - 3, x + r + 3, y - 1, y + h + size * 3 + 3, z - r - 3, z + r + 3); m = v.lathe([(y, r * .62, r * .62), (y + h * .4, r * .88, r * .88), (y + h, r, r)], c=(x, z)); a = np.arctan2(v.X - x, v.Z - z) * r; shade(v, m, [0x7a4a26, 0xa06a34, 0xc48a46, 0xe0ac60, 0xf2c67c], .34 + .34 * ((np.floor(a / 2.2) + np.floor((v.Y - y) / 1.8)) % 2) + .2 * (v.Y > y + h - 1.6)); v.cut(v.lathe([(y + h * .5, r * .78, r * .78), (y + h + 1, r * .88, r * .88)], c=(x, z))); g = np.random.default_rng(seed)
    for i in range(n):
        t = i * 2.4; q = r * .66 * np.sqrt((i + .3) / n); v.clay(v.ell((x + np.sin(t) * q, y + h * .72 + size * .5 + (1 - q / r) * size * .8, z + np.cos(t) * q), (size, size * .88, size)), cols, bias=.06 + (g.random() - .5) * .12, deep=1.1, blot=0, grain=0, gloss=.2)
        if fill == 'gam': v.put(v.ell((x + np.sin(t) * q, y + h * .72 + size * 1.28 + (1 - q / r) * size * .8, z + np.cos(t) * q), (size * .5, size * .25, size * .5)), [0x4a461e, 0x625e28])
GAM = [0x8a2c10, 0xa83e14, 0xc2521a, 0xd26624, 0xe88a48]
def little_gourd(v, x, y, z, s=1.):
    """처마에 매단 조롱박"""
    v = v.part(x - 6, x + 6, y - 24 * s, y + 1, z - 6, z + 6); v.put(v.cap((x, y, z), (x, y - 9 * s, z), .55), [0xb87632, 0xdb9a45]); v.clay(v.ell((x, y - 11.5 * s, z), (2.7 * s, 2.7 * s, 2.7 * s)) | v.ell((x, y - 17 * s, z), (4.1 * s, 4.1 * s, 4.1 * s)), [0x8a4f22, 0xb36f2c, 0xd0913f, 0xe6b05a, 0xf6cf82], bias=.08, blot=0, grain=0, gloss=.3)
def string(v, x, y, z, n, kind=0):
    """처마에 엮어 매단 것: 0 붉은 고추, 1 마늘, 2 옥수수"""
    q = v.part(x - 7, x + 7, y - n * 5 - 6, y + 1, z - 7, z + 7); q.put(q.cap((x, y, z), (x, y - n * 5, z), .7), [0xb87632, 0xdb9a45])
    for i in range(n * 2):
        t = i * 2.2; r = 2.; c = (x + np.sin(t) * r, y - 5 - i * 2.4, z + np.cos(t) * r)
        if kind == 0: q.clay(q.cap(c, (c[0] + np.sin(t) * 2.6, c[1] - 4.6, c[2] + np.cos(t) * 2.6), 1.3, .5), [0x5e1010, 0x8e1a14, 0xba2a1c, 0xda4a2c], bias=.05, blot=0, grain=0, gloss=.4)
        elif kind == 1: q.clay(q.ell(c, (2.3, 2.1, 2.3)), [0xb09a8c, 0xd2bfae, 0xeadcca, 0xf8efe0], bias=.05, blot=0, grain=0)
        else: q.clay(q.cap(c, (c[0] + np.sin(t) * 1.6, c[1] - 6, c[2] + np.cos(t) * 1.6), 1.9, 1.1), [0xa8641c, 0xd08a28, 0xeeb040, 0xfccf68], bias=.05, blot=0, grain=.1)
# ---- 큰 돌을 쌓은 면
STONE = [0x34364f, 0x42435e, 0x51506c, 0x615e78, 0x716b80, 0x827988, 0x948a92, 0xa89c9c, 0xbdaea8]
def rubble(v, m, u, y, out=None, seed=1, size=(20., 13.), lo=.12, hi=.80, bulge=2., moss=.0):
    """돌마다 빛깔이 다르고 위쪽이 밝으며, 사이는 어둡다. u, y: 면에서의 자리, out: 면에서 밖으로 나온 만큼(주면 줄눈을 파내 돌이 도드라진다)"""
    from scipy.spatial import cKDTree
    if not m.any(): return v
    r = np.random.default_rng(seed); su, sy = size; a, b, c, d = u[m].min() - su, u[m].max() + su, y[m].min() - sy, y[m].max() + sy; P = np.array([((a + (i + .5 * (j % 2) + (r.random() - .5) * .62) * su) / su, (c + (j + .5 + (r.random() - .5) * .42) * sy) / sy) for j in range(int((d - c) / sy) + 2) for i in range(int((b - a) / su) + 2)]); q = np.stack([u[m] / su, y[m] / sy], -1) + (v.soft[m][:, None] - .5) * [.10, .16]
    D, I = cKDTree(P).query(q, k=2, p=3); e = (D[:, 1] - D[:, 0]) * min(su, sy) * .62; h = r.random(len(P)); up = (q[:, 1] - P[I[:, 0], 1]); t = lo + (hi - lo) * (.30 + .42 * h[I[:, 0]] + .34 * up + .10 * (v.soft[m] - .5)); t = np.where(e < 1.15, .02, np.where(e < 2.3, t - .10 + .16 * (up > .22), t))
    keep = np.ones(len(e), bool) if out is None else out[m] < np.where(e < 1.15, -1.2, np.where(e < 2.6, bulge * .45, bulge)); C = pick(STONE, np.clip(t, 0, .999)); w = (e > 1.15) & (h[(I[:, 0] * 7) % len(P)] < moss) & (up > .05) & (v.soft[m] > .45); C[w] = pal([0x55583a, 0x6a6c40, 0x82804a])[(v.rough[m][w] * 3).astype(int)]; k = np.zeros_like(m); k[m] = keep; v.on |= k; v.on &= ~(m & ~k); D3 = np.zeros((*m.shape, 3), np.float32); D3[m] = C; v.c[k] = D3[k]; v.kind[k] = 0; v.g[k] = 0; v.s[k] = 0; return v
# ---- 대장간
EMBER = [0xc8361a, 0xe85a1e, 0xff8a30, 0xffb84e, 0xffe08a]; CLAYPOT = [0x6a4636, 0x80563f, 0x96684b, 0xab7c5a, 0xbf906c]; EDGE_ = [0x7f8596, 0xa4aab6, 0xc9ced4, 0xeef0ee]
def hilt(v, x, y, z, s=1, tilt=0., long=40., wide=2.4, tassel=0xb23a2c):
    """벽에 건 칼. y 는 코등이의 높이, s 가 1 이면 날이 위로"""
    a = (v.X - x) - tilt * (v.Y - y); b = (v.Y - y) * s; q = np.abs(v.Z - z); m = (q < 1.) & (b > 0) & (b < long) & (np.abs(a) < wide * np.minimum(1, (long - b) / (wide * 2.2) + .12)); shade(v, m, EDGE_, .42 + .26 * (a > 0) + .24 * (np.abs(a) > wide - 1.1)); shade(v, (q < 1.7) & (np.abs(b + .6) < 1.1) & (np.abs(a) < wide + 2.4), BRASS, .6 + 0 * v.Y); m = (q < 1.3) & (b < -1.6) & (b > -10.5) & (np.abs(a) < 1.4); shade(v, m, [0x2a1a1c, 0x4a2a26, 0x6a3a30], .35 + .5 * ((b % 2.4) < 1.2)); shade(v, (np.hypot(a, b + 11.6) < 1.9) & (q < 1.8), BRASS, .7 + 0 * v.Y); v.put((q < .8) & (np.abs(a - .8) < .8) & (b < -12.6) & (b > -19), [tassel]) if tassel else None
def flip(v):
    """좌우를 뒤집는다(가운데가 0 인 모형만)"""
    for k in ('on', 'c', 'g', 's', 'kind', 'off', 'soft', 'rough', 'shut'):
        if getattr(v, k, None) is not None: setattr(v, k, getattr(v, k)[::-1].copy())
    return v
# ---- 정자: 높은 터에서 마을을 내려다보는 사모지붕
DAN = [0x1f4a4c, 0x2c6562, 0x43857a, 0x6aa896]          # 단청의 청록
def lantern(v, x, y, z, s=1.):
    """청사초롱: 위는 붉고 아래는 푸른 비단"""
    r = 7.5 * s; q = np.hypot(v.X - x, v.Z - z); h = 20 * s; b = r * (1 + .10 * np.sin((y - v.Y) / h * 3.14)); m = (q < b) & (v.Y < y) & (v.Y > y - h); rib = ((np.arctan2(v.X - x, v.Z - z) / 6.283 * 8 + 8) % 1 < .14); up = v.Y > y - h * .56; shade(v, m & up, [0x9c2420, 0xc83a2a, 0xe85a3a, 0xff8458], .62 - .3 * rib + .1 * v.soft, glow=.55); shade(v, m & ~up, [0x1f3f8c, 0x2f5cb8, 0x4a82dc, 0x7fb4f4], .62 - .3 * rib + .1 * v.soft, glow=.5); shade(v, (q < r * .8) & ((np.abs(v.Y - y) < 1.4) | (np.abs(v.Y - y + h) < 1.4)), [0x3a2624, 0x5a382d], .6 + 0 * v.Y); v.put((q < 1.1) & (v.Y < y - h) & (v.Y > y - h - 8 * s), [0xd8a040])
# ---- 순간이동 문: 북두칠성이 새겨진 고인돌
GLOW = [0x3f8cf2, 0x6cb8ff, 0xa8dcff, 0xe4f6ff]
def crag(v, m, seed, cols=STONE[1:], moss=.0, deep=1., tone=0.):
    """바위의 살결: 빛 받는 쪽이 밝고, 넓은 얼룩과 갈라진 금, 위쪽의 이끼"""
    r = np.random.default_rng(seed); a, b = (even(nd.gaussian_filter(r.random(v.n, np.float32), k)) for k in (6., 2.2)); f = nd.gaussian_filter(np.pad(v.on | m, 6).astype(np.float32), 2.4); G = -np.stack(np.gradient(f), -1)[6:-6, 6:-6, 6:-6]; G /= np.linalg.norm(G, axis=-1, keepdims=True) + 1e-6; key = G @ (np.array([-.42, .74, .52]) / np.linalg.norm([-.42, .74, .52])); t = .46 + tone + .30 * deep * key + .085 * a + .055 * b; crack = np.abs(a - .35 + .25 * b) < .05; shade(v, m, cols, np.where(crack, t - .28, t), grain=.05); w = m & (G[..., 1] > .55) & (a + .5 * b > 1.1 - moss * 2); shade(v, w, [0x4d5038, 0x61643e, 0x787a46, 0x8f8e50], .5 + .16 * b + .1 * key, grain=.2); return G
# ---- 주막: ㄱ자 초가. 날개채는 안마당 쪽이 트인 부엌
def cauldron(v, x, y, z, r):
    """가마솥: 배가 부른 검은 솥과 꼭지 달린 뚜껑"""
    q = v.part(x - r - 5, x + r + 5, y - 2, y + r * 1.3, z - r - 5, z + r + 5); q.clay(q.ell((x, y, z), (r, r * .62, r)) & (q.Y > y - 2), IRON, bias=.10, deep=1.1, blot=.05, gloss=.5); d = np.hypot(q.X - x, q.Z - z); q.clay((d < r + 2) & (np.abs(q.Y - y - 2.5) < 1.5), IRON, bias=.22, blot=.05, gloss=.5); q.clay(q.ell((x, y + 4, z), (r - .6, r * .40, r - .6)) & (q.Y > y + 4), IRON, bias=.16, deep=1.2, blot=.05, gloss=.7); q.clay(q.ell((x, y + 5 + r * .40, z), (2.6, 2.2, 2.6)), IRON, bias=.3, blot=0, gloss=.5)
def bowl(v, x, y, z, r=3.6, cols=(0x9aa0a6, 0xc8ccca, 0xeceadf), fill=None): q = v.part(x - r - 1, x + r + 1, y - 1, y + r + 2, z - r - 1, z + r + 1); d = np.hypot(q.X - x, q.Z - z); m = (d < r * (.55 + .45 * np.clip((q.Y - y) / (r * .8), 0, 1) ** .6)) & (q.Y > y) & (q.Y < y + r * .9); shade(q, m, list(cols), .55 - .06 * (q.X - x) + .04 * (q.Z - z)); q.put((d < r * .8) & (q.Y > y + r * .5) & (q.Y < y + r * .9 + .2), [fill or 0xf4efe2])
WET = [0x2a2422, 0x3a2f2a, 0x4c3c32, 0x5f4a3a, 0x745a44, 0x8a6e52]
