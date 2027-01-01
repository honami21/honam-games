"""스킬트리 창의 밤 당산나무. python3 tree.py [낼 파일] → rpg3d/voxel/hunt/ui/tree.webp

가지와 마디의 자리는 게임과 같은 표(rpg3d/voxel/hunt/tree.js 의 TREE.map)에서 읽으므로, 표를 고치고 다시 돌리면 그림이 따라온다.
칸 하나는 화면에서 3px(그림에서는 점 6개). 하늘과 먼 산은 칸 그림으로 그리고, 나무와 땅은 마을의 당산나무와 같은 손으로 빚어 게임과 같은 재질로 찍는다."""
import json, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image
from vox import *
from pack import Pack
from craft import STONE, shade, even, hsh, rgb
from yard import rind, noise
from things import leaves
HERE = os.path.dirname(os.path.abspath(__file__)); WEB = os.path.join(HERE, '../../../rpg3d/voxel/hunt'); PX = 6
TREE = json.loads(subprocess.run(['node', '-e', "const s = require('fs').readFileSync(process.argv[1], 'utf8'); console.log(JSON.stringify(new Function(s + '; return TREE.map')()))", os.path.join(WEB, 'tree.js')], capture_output=True, text=True, check=True).stdout)
MOON = (186, 55, 15.5); W, H, XS, YS = TREE['w'], TREE['h'], TREE['x'], TREE['y']; CX, ROOT = TREE['root'][0], TREE['root'][1]; up = lambda y: H - y          # 표의 y 는 위에서부터, 모형의 Y 는 아래에서부터
LEAF = [0x3a1420, 0x541a22, 0x742524, 0x983626, 0xbd4e2a, 0xdb6f34, 0xf0964a]; ROPE = [0x7a4a22, 0xa86c2e, 0xd0933f, 0xeeb45e, 0xffd48a]; EARTH = [0x2a1f2a, 0x3a2a30, 0x4c3738, 0x60463f, 0x785a4a]; GRASS = [0x2c3326, 0x3d4630, 0x525c38, 0x6c7544]

def curve(P, n=9):
    """점들을 지나는 매끈한 줄(캣멀롬)"""
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for i in range(1, len(Q) - 2):
        for t in np.arange(n) / n: a, b, c, d = Q[i - 1:i + 3]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out + [P[-1]])
def thick(v, pts, rs, U=None):
    """점들을 이은 가지. U 를 주면 칸마다 [가지 겉을 도는 각, 가지를 따라간 길이]를 적어 둔다(껍질의 결이 가지를 따라 흐르게)"""
    m = np.zeros(v.n, bool); far = 0.
    for a, b, r, q in zip(pts[:-1], pts[1:], rs[:-1], rs[1:]):
        k = max(r, q) + 2; lo, hi = np.minimum(a, b) - k, np.maximum(a, b) + k; p = v.part(lo[0], hi[0], lo[1], hi[1], lo[2], hi[2]); i = tuple(slice(*s) for s in zip((p.lo - v.lo), (p.lo - v.lo) + p.n)); d = b - a; L = np.sqrt(d @ d) + 1e-9; d = d / L; k = p.cap(a, b, r, q)
        if U is not None:
            n = np.array([-d[1], d[0], 0]); t = (p.X - a[0]) * d[0] + (p.Y - a[1]) * d[1] + (p.Z - a[2]) * d[2]; u = ((p.X - a[0]) * n[0] + (p.Y - a[1]) * n[1]); w = p.Z - a[2] - t * d[2]; e = np.hypot(u, w) / r; near = k & (e < U[2][i]); U[2][i][near] = e[near]; U[0][i][near] = np.arctan2(u, w)[near] * (r / 7) ** .6; U[1][i][near] = (far + t)[near]
        m[i] |= k; far += L
    return m
def limb(i):
    """i 째 가지: 바깥 둘은 낮게 갈라져 멀리 뻗고, 안쪽 둘은 그 위에서 갈라진다. 모두 마디를 지나며 조금씩 휜다"""
    x, d = XS[i], XS[i] - CX; s = np.sign(d)
    low = lambda k, more: [(CX + (s or 1) * a, y, z, r) for (a, y), (z, r) in zip(TREE['vines'][k], more)]          # 줄기에서 주력까지. 창에서 불빛도 이 길을 따라 흐른다
    if not d: P = low(0, [(0, 17), (2, 15), (3, 11)]) + [(x - 1, YS[0], 2, 8), (x + 3, 106, 1, 6.2), (x - 1, YS[1], 0, 5.2), (x - 4, 70, -1, 4.2), (x, YS[2], -2, 3.4), (x + 4, 38, -2, 2.6), (x, YS[3], -3, 2.), (x - 3, 7, -4, 1.3)]
    elif abs(d) > 90: P = low(2, [(2, 13), (5, 10), (5, 8), (4, 7), (3, 6.6)]) + [(x + s * 1, YS[0], 2, 6.4), (x + s * 5, 106, 1, 5.4), (x + s * 1, YS[1], 0, 4.6), (x - s * 4, 71, -1, 3.8), (x, YS[2], -2, 3.), (x + s * 4, 38, -2, 2.4), (x + s, YS[3], -3, 1.9), (x - s * 4, 7, -4, 1.2)]
    else: P = low(1, [(2, 12), (4, 9.4), (4, 7.8), (3, 7)]) + [(x - s * 1, YS[0], 2, 6.6), (x - s * 4, 106, 1, 5.5), (x + s * 1, YS[1], 0, 4.7), (x + s * 5, 71, -1, 3.8), (x, YS[2], -2, 3.), (x - s * 4, 38, -2, 2.4), (x, YS[3], -3, 1.9), (x + s * 4, 7, -4, 1.2)]
    C = curve([(a, up(b), c) for a, b, c, _ in P]); return C, np.interp(np.linspace(0, len(P) - 1, len(C)), np.arange(len(P)), [q[3] for q in P])
def twigs(v, U):
    """변형 셋으로 갈라지는 가지와 끝의 잔가지"""
    m = np.zeros(v.n, bool); f = TREE['fan']; r = np.random.default_rng(8)
    for x in XS:
        for s in (-1, 1): C = curve([(x + s * 2, up(111), 1), (x + s * f * .62, up(103), 2), (x + s * f, up(YS[1]), 1), (x + s * (f - 1), up(76), -1), (x + s * (f + 4), up(66), -3)]); m |= thick(v, C, np.linspace(4., 1., len(C)), U)
        for s, y, l in ((-1, 64, 19), (1, 60, 20), (-1, 38, 17), (1, 33, 18), (1, 15, 13), (-1, 13, 12)): a = np.array([x, up(y), -2.]); C = curve([a, a + [s * l * .5, l * .22 + r.uniform(-1, 2), -2], a + [s * l, l * .62 + r.uniform(-2, 3), -4]]); m |= thick(v, C, np.linspace(2.2, .8, len(C)), U)
    return m
BARKS = [0x241a26, 0x33252f, 0x443239, 0x574146, 0x6c5352, 0x836861, 0x9c8074]
def rindy(v, m, U, n1, n2):
    """늙은 껍질: 가지를 따라 길게 갈라진 골과 그 사이의 껍질 조각"""
    w = U[0] * 1.35 + n1 * .30 + .22 * np.sin(U[1] * .16) + 50; g = np.abs(w % 1 - .5) * 2; id = np.floor(w + .5); y = U[1] + 40 * hsh(id, 3.) + n2 * 1.2; long = 9 + 9 * hsh(id, 5.); e = (y % long) / long; gap = np.minimum(e, 1 - e) * long; g = np.where(gap < .7, np.minimum(g, .2), g); tone = hsh(id, np.floor(y / long)) - .5
    f = nd.gaussian_filter(np.pad(v.on | m, 6).astype(np.float32), 1.7); G = -np.stack(np.gradient(f), -1)[6:-6, 6:-6, 6:-6]; G /= np.linalg.norm(G, axis=-1, keepdims=True) + 1e-6; key = G @ (np.array([-.42, .60, .68]) / np.linalg.norm([-.42, .60, .68])); shade(v, m, BARKS, .17 + .40 * np.clip(g * 1.7, 0, 1) + .26 * key + .17 * tone + .04 * n2, grain=.05); return G
def model():
    v = Vox((0, 0, -24), (W, H + 14, 26), 31); X, Y, Z = v.X, v.Y, v.Z; rnd = np.random.default_rng(5)
    hill = 15 + 7 * np.exp(-((X - CX) / 74) ** 2) + 1.6 * np.sin(X * .045 + 1) + .9 * np.sin(X * .11) - .16 * np.maximum(0, Z) - .05 * np.abs(Z); m = Y < hill; n1, n2 = noise(v, 5, 3), noise(v, 1.6, 4); shade(v, m, EARTH, .42 + .13 * n1 + .08 * n2 + .22 * (Y > hill - 1.4), grain=.1); g = m & (Y > hill - 2.2) & (n1 + .35 * n2 + .5 * (Z > 6) > .55); shade(v, g, GRASS, .46 + .16 * n2 + .2 * (Y > hill - 1.2), grain=.15)
    U = [np.zeros(v.n, np.float32), np.zeros(v.n, np.float32), np.full(v.n, 9., np.float32)]; ang = np.arctan2((X - CX) * .78, Z); ys = [0, 14, 22, 30, 38, 46]; RX, RZ = np.interp(Y, ys, [37, 29, 24, 21, 19, 17]), np.interp(Y, ys, [23, 19, 16, 14, 13, 12]); q = np.hypot((X - CX) / RX, Z / RZ); lobe = 1 + (.05 + .07 * np.exp(-Y / 16)) * np.sin(ang * 7 + Y * .05) + .03 * np.sin(ang * 13); bark = (q < lobe) & (Y < 40); U[2][bark] = (q * .8)[bark]; U[0][bark] = (ang * 2.6)[bark]; U[1][bark] = Y[bark]
    for s, l, z, y in ((-1, 62, 7, 15), (1, 66, 6, 15), (-1, 42, 15, 12), (1, 38, 16, 12), (-1, 100, 1, 17), (1, 104, 0, 17), (-1, 22, 20, 11), (1, 20, 20, 11)): C = curve([(CX + s * 10, 28, z * .4), (CX + s * l * .42, y + 7.5, z * .8), (CX + s * l * .74, y + 2, z), (CX + s * l, y - 5, z + 1)]); bark |= thick(v, C, np.linspace(8.4, 1.6, len(C)), U)
    for i in range(5): bark |= thick(v, *limb(i), U)
    bark |= twigs(v, U); v.on |= bark; G = rindy(v, bark, U, n1, n2); moss = bark & (Y < 52) & (G[..., 1] + .35 * n1 > .70); shade(v, moss, [0x313a30, 0x434e36, 0x5a6542], .5 + .2 * n2, grain=.2)
    # 금줄: 갈라진 가지들 앞을 두 겹으로 두른 새끼와 흰 종이. 보이는 앞면을 따라 얹는다
    face = np.where(v.on.any(2), v.n[2] - 1 - np.argmax(v.on[:, :, ::-1], 2), 0) - 24 + 1.; at = lambda x, y: float(nd.maximum_filter(face[int(x) - 3:int(x) + 4, int(y) - 3:int(y) + 4], 3).max()); xs = np.arange(CX - 27, CX + 28, 3.)
    for y0, t, w in ((34.5, 2.1, 0.), (39.2, 1.6, 2.)):
        C = curve([(x, y0 - 2.6 * np.cos((x - CX) / 27 * 1.5) + w * .2, at(x, y0) * (1 - .2 * (abs(x - CX) / 27) ** 4) + .4) for x in xs], 4); V = [np.zeros(v.n, np.float32), np.zeros(v.n, np.float32), np.full(v.n, 9., np.float32)]; k = thick(v, C, np.full(len(C), t), V); shade(v, k, ROPE, .50 + .36 * np.sin(V[1] * 1.9 + V[0] * 1.2), grain=.05)
    for i, x in enumerate(CX + np.array([-23, -16.5, -10.5, 10.5, 16.5, 23])):
        y = 33.4 - 2.6 * np.cos((x - CX) / 27 * 1.5); z = at(x, 30) + 1.6; p = v.part(x - 4, x + 4, y - 14, y + 1, z - 2, z + 4); k = np.floor((y - p.Y) / 3.2); mm = (np.abs(p.X - x - (k % 2 * 2 - 1) * .9) < 1.9) & (np.abs(p.Z - z - .3 * k) < 1.) & (p.Y < y) & (p.Y > y - 12.6); shade(p, mm, [0xcfc4bc, 0xece4da, 0xfffaf0], .5 + .4 * (k % 2))
    # 잎: 꼭대기와 양옆을 덮고, 달이 보이는 자리는 비운다
    L = []
    for x, y, z, R in [(x + dx, y + dy, z, R) for x in XS for dx, y, dy, z, R in ((-22, 20, 0, -12, 20), (20, 16, 0, -12, 20), (0, 6, 2, -13, 23), (-26, 44, 0, -15, 15), (27, 46, 0, -15, 15), (0, 38, 0, -17, 14))] + [(5, 68, -12, 17), (W - 5, 66, -12, 17), (2, 32, 4, 15), (W - 2, 30, 4, 15), (62, 2, 6, 16), (124, 0, 7, 14), (186, 0, 7, 14), (248, 2, 6, 16), (8, 4, 7, 17), (W - 8, 4, 7, 17), (62, 64, -16, 11), (124, 62, -16, 11), (248, 64, -16, 11)]:
        if np.hypot(x - MOON[0], y - MOON[1]) < MOON[2] + R * .62: continue
        y = up(y); k = rnd.uniform(.88, 1.1); L.append((x + rnd.uniform(-3, 3), y + rnd.uniform(-3, 3), z, R * k, .62, rnd.random() * .4, R * .58 * k, R * .36 * k, -.10 + .08 * (z > 0)))
        for _ in range(4): t = rnd.random() * 6.283; L.append((x + np.cos(t) * R * .68, y + np.sin(t) * R * .34, z + rnd.uniform(-4, 4), R * .5 * k, .8, 0, R * .34, R * .22, rnd.uniform(-.1, .02)))
    u = Vox((0, 60, -24), (W, H + 14, 26), 32); leaves(u, L, LEAF, 7, leaf=(2.6, 1.5), edge=.16, wob=.14, side=.14, base=.04, rise=.80, bend=1.2, mess=.09, under=.10, tip=.40, small=30)
    w = v.part(0, W, 60, H + 14, -24, 26); k = u.on & ~w.on; w.on |= k; w.c[k] = u.c[k]
    for _ in range(150):          # 떨어진 잎
        x, z = rnd.uniform(4, W - 4), rnd.uniform(-10, 24); i, j = int(x), int(z + 24); c = np.flatnonzero(v.on[i, :60, j])
        if len(c) and c.max() < 30: y = c.max() + 1; p = v.part(x - 2, x + 2, y, y + 1, z - 2, z + 2); p.put(np.abs(p.X - x) + np.abs(p.Z - z) < 1.6, [LEAF[rnd.integers(3, 7)]])
    return v

def sky():
    """밤하늘: 층진 푸른빛, 달무리, 별, 먼 산과 마을의 불빛"""
    x, y = np.meshgrid(np.arange(W) + .5, np.arange(H) + .5); r = np.random.default_rng(12); t = y / H; n = hsh(np.floor(x), np.floor(y)); C = np.array([rgb(c) for c in (0x0d1026, 0x12152f, 0x181a3a, 0x211f45, 0x2d254e, 0x3b2c55, 0x4b3458)]); moon = np.hypot(x - MOON[0], y - MOON[1]); i = t * 5.4 + np.clip(1 - moon / 92, 0, 1) ** 1.6 * 3.2; out = C[np.clip(np.floor(i + (n - .5) * .55), 0, 6).astype(int)]
    for _ in range(120):
        a, b = r.integers(2, W - 2), r.integers(2, 120); out[b, a] = np.array(rgb([0x6a74b0, 0x9aa6dc, 0xdfe6ff][r.integers(0, 3)]))
    d = moon < MOON[2]; crater = nd.gaussian_filter(r.random(d.shape), 3.2); crater = (crater - crater.mean()) / crater.std(); M = np.array([rgb(c) for c in (0x9a8a78, 0xb5a487, 0xcfbd97, 0xe4d5ac)]); out[d] = M[np.clip(np.floor(2.6 + crater[d] * .75 - .05 * np.hypot(x - MOON[0] + 5, y - MOON[1] + 5)[d]), 0, 3).astype(int)]
    for k, (base, amp, col) in enumerate(((118, 17, 0x1c1a36), (134, 13, 0x161428), (150, 8, 0x110f1e))): h = base - amp * (np.sin(x * .021 + k * 2.1) + .55 * np.sin(x * .049 + k) + .25 * np.sin(x * .11 + k * 3)); m = y > h; out[m] = rgb(col); e = m & (y < h + 1.3); out[e] = rgb(col) * 1.35
    for _ in range(26):
        a, b = int(r.choice([r.uniform(14, 104), r.uniform(206, 296)])), int(r.uniform(141, 152)); out[b, a] = rgb([0xffb648, 0xe08a30, 0xffd98a][r.integers(0, 3)])
    return np.clip(out, 0, 255)
NIGHT = dict(wide=1, w=W, h=H, px=PX * 2, sky=[0x8b9be6, .62], ground=0x3a2436, key=[0xc4d2ff, 2.0, [-10, 16, 15]], back=[0x8f9cff, 1.2, [13, 9, -9]], low=[0xffa65c, .42, [2, -9, 16]], shade=0x2c2a52, rim=[0x8fa4ff, .5], fill=.10)
def main(out):
    tmp = tempfile.mkdtemp(); v = model(); v.lo = v.lo - np.array([W // 2, H // 2, 0]); P = Pack(); P.add('tree', mesh(v, ease=1, ao=.85, reach=7), .1); P.save(tmp + '/a.bin', 1); json.dump([['tree', [0, .13], NIGHT]], open(tmp + '/l.json', 'w')); r = subprocess.run(['node', os.path.join(HERE, 'shoot.js'), tmp + '/a.bin', tmp, tmp + '/l.json'], capture_output=True, text=True); print(r.stdout[-300:], r.stderr[-500:])
    a = np.asarray(Image.open(tmp + '/tree.png').convert('RGBA').resize((W * PX, H * PX), Image.BOX)).astype(np.float32); k = a[..., 3:] / 255; back = np.repeat(np.repeat(sky(), PX, 0), PX, 1); c = a[..., :3] * k + back * (1 - k); Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)).save(tmp + '/raw.png'); subprocess.run(['cp', tmp + '/raw.png', '/tmp/w/tree-raw.png'])
    x, y = np.meshgrid((np.arange(W * PX) + .5) / PX, (np.arange(H * PX) + .5) / PX); e = np.minimum(np.minimum(x, W - x), np.minimum(y, H - y)); c *= (.62 + .38 * np.clip(e / 26, 0, 1))[..., None]; Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)).save(out, quality=86, method=6); print(out, os.path.getsize(out)); subprocess.run(['rm', '-rf', tmp])
if __name__ == '__main__': main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(WEB, 'ui/tree.webp'))
