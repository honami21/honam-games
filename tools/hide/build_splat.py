# -*- coding: utf-8 -*-
"""색칠 숨바꼭질: 물총 물감이 튄 자국을 만드는 블렌더 스크립트.

  python run_in_blender.py --empty tools/hide/build_splat.py -- --out hide/splat.png [--save splat.blend]

- 메타볼로 두꺼운 물감 덩어리를 빚고, 위에서 광선을 쏘아 높이를 잰다. 한 장에 여덟 가지 (위 넷: 바닥처럼 아무 쪽으로나 돌려 쓰는 것, 아래 넷: 아래로 흘러내린 것).
- 한 칸이 가로세로 2 (가운데가 0, 0). 빨강: 가장자리까지의 거리 (0.5 가 가장자리, 안쪽이 큼), 초록: 물감 높이, 파랑: 그 자리까지 물감이 퍼지는 때 (0 처음 ~ 1 마지막).
"""
import bpy, math, os, random, struct, sys, zlib, json
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
ARGV = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
arg = lambda n, d=None: ARGV[ARGV.index(n) + 1] if n in ARGV else d
N, SS, SPAN = 160, 3, 14.                       # 한 칸의 점 수, 더 촘촘히 재는 배수, 거리로 담는 너비(점)
THR = .6; VIS = lambda r: r / .575              # 보이는 반지름이 r 이 되는 메타볼 크기 (stiffness 2, threshold 0.6)

def blob(mb, x, y, r, z=0.): e = mb.elements.new(); e.co = (x, y, z); e.radius = VIS(r); e.stiffness = 2.; return e
def rod(mb, ax, ay, bx, by, r):
    """곧은 물줄기 한 토막"""
    e = mb.elements.new(type='CAPSULE'); e.co = ((ax + bx) / 2, (ay + by) / 2, 0); e.radius = VIS(r); e.stiffness = 2.; e.size_x = math.hypot(bx - ax, by - ay) / 2; e.rotation = Vector((1, 0, 0)).rotation_difference(Vector((bx - ax, by - ay, 0)).normalized()); return e
def shape(k):
    """덩어리 목록: (x, y, 반지름, 퍼지는 때) 와 토막 (x0, y0, x1, y1, 반지름, 처음 때, 끝 때)"""
    R = random.Random(97 + k * 31); L, Q = [], []; wall = k >= 4; n = (11, 9, 12, 10, 9, 8, 10, 9)[k]; body = (.30, .33, .27, .31, .27, .29, .25, .28)[k]; a0 = R.random() * 6.28
    L.append((0, 0, body, 0.)); m = 6
    for i in range(m): a = a0 + 2 * math.pi * (i + R.uniform(-.3, .3)) / m; d = body * R.uniform(.62, .95); L.append((d * math.cos(a), d * math.sin(a), body * R.uniform(.30, .52), .05))   # 울퉁불퉁한 둘레
    for i in range(n):                                                                                    # 사방으로 뻗은 물줄기: 밑동은 굵고 목은 가늘고 끝은 방울로 맺힌다
        a = a0 + 2 * math.pi * (i + R.uniform(-.34, .34)) / n; c, s_ = math.cos(a), math.sin(a); u = R.random(); down = wall and s_ < -.55; reach = body * 1.12 + (.05 + .40 * u ** 1.6) * (.45 if down else 1.); tip = R.uniform(.036, .062) * (1.3 - .5 * u); d0, d1 = body * .75, body * .75 + (reach - body * .75) * .52
        Q.append((d0 * c, d0 * s_, d1 * c, d1 * s_, tip * R.uniform(.95, 1.35), .08, .16)); Q.append((d1 * c, d1 * s_, reach * c, reach * s_, tip * R.uniform(.45, .62), .16, .26)); L.append((reach * c, reach * s_, tip, .28))
        if R.random() < .62 and not down:                                                                  # 떨어져 나간 방울
            d = reach + tip + R.uniform(.045, .16); b = a + R.uniform(-.1, .1); r = R.uniform(.014, .036); (d + r < .95) and L.append((d * math.cos(b), d * math.sin(b), r, .32))
    if wall:                                                                                              # 흘러내린 줄: 아래로 갈수록 가늘고 끝이 도톰하다
        m = (3, 4, 2, 3)[k - 4]; far = R.randrange(m)
        for i in range(m):
            x = (-1 + 2 * (i + .5) / m) * body * .95 + R.uniform(-.04, .04); top = -math.sqrt(max(.01, body * body - x * x)) * .7; end = -.90 if i == far else -R.uniform(.52, .80); r0 = R.uniform(.030, .043); x1 = x + R.uniform(-.012, .012); y1 = top + (end - top) * .4
            Q.append((x, top, x1, y1, r0 * 1.25, .30, .55)); Q.append((x1, y1, x1, end, r0 * .78, .55, 1.)); L.append((x1, end, r0 * 1.22, 1.))
    return L, Q
def height(L, Q, ob_name):
    mb = bpy.data.metaballs.new(ob_name); mb.resolution = mb.render_resolution = .016; mb.threshold = THR; [blob(mb, *b[:3]) for b in L]; [rod(mb, *q[:5]) for q in Q]; ob = bpy.data.objects.new(ob_name, mb); bpy.context.scene.collection.objects.link(ob); dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    me = ob.evaluated_get(dg).to_mesh(); V = [v.co.copy() for v in me.vertices]; F = [tuple(p.vertices) for p in me.polygons]; bvh = BVHTree.FromPolygons(V, F); M = N * SS; H = np.zeros((M, M), np.float32); D = Vector((0, 0, -1)); Z = 2.
    for j in range(M):
        y = 1 - (j + .5) / M * 2
        for i in range(M):
            h = bvh.ray_cast(Vector(((i + .5) / M * 2 - 1, y, Z)), D)[0]
            if h: H[j, i] = h.z
    bpy.data.objects.remove(ob); return H, len(F)
def edt(mask):
    """참인 점까지의 거리 (줄마다 한 번, 칸마다 한 번)"""
    M = mask.shape[0]; INF = 1e9; f = np.where(mask, 0., INF); g = np.arange(M, dtype=np.float64)
    q = np.full((M, M), INF); lim = int(SPAN * SS) + 2
    for s in range(-lim, lim + 1): a, b = max(0, s), min(M, M + s); q[a:b] = np.minimum(q[a:b], f[a - s:b - s] + s * s)
    o = np.full((M, M), INF)
    for s in range(-lim, lim + 1): a, b = max(0, s), min(M, M + s); o[:, a:b] = np.minimum(o[:, a:b], q[:, a - s:b - s] + s * s)
    return np.sqrt(np.minimum(o, lim * lim))
def cell(k):
    L, Q = shape(k); H, nf = height(L, Q, 'splat%d' % k); L = L + [(q[0] + (q[2] - q[0]) * t, q[1] + (q[3] - q[1]) * t, q[4], q[5] + (q[6] - q[5]) * t) for q in Q for t in (j / 8 for j in range(9))]; M = N * SS; on = H > .004
    sd = (edt(~on) - edt(on)) / SS; hh = np.where(on, H, 0); hh = hh / (hh + .085); hh /= max(hh.max(), 1e-6)
    y, x = np.mgrid[0:M, 0:M]; X = (x + .5) / M * 2 - 1; Y = 1 - (y + .5) / M * 2; T = np.zeros((M, M)); Wt = np.full((M, M), 1e-9)                    # 가까운 덩어리들의 "퍼지는 때"를 섞는다
    for bx, by, r, t in L: w = np.exp(-(((X - bx) ** 2 + (Y - by) ** 2) / (r * r) * 1.4)) + 1e-12; T += w * t; Wt += w
    T /= Wt; box = lambda a: a.reshape(N, SS, N, SS).mean((1, 3)); print('칸', k, '덩어리', len(L), '면', nf, '덮은 넓이 %.2f' % on.mean()); return np.stack([np.clip(box(sd) / (2 * SPAN) + .5, 0, 1), box(hh), np.clip(box(T), 0, 1)], -1)
def png(path, A):
    h, w, _ = A.shape; raw = bytearray(); prev = np.zeros((w, 3), np.int16); P = np.round(A * 255).astype(np.int16)
    for row in P: d = (row - prev) & 255; raw += b'\x02' + d.astype(np.uint8).tobytes(); prev = row
    ch = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    open(path, 'wb').write(b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + ch(b'IDAT', zlib.compress(bytes(raw), 9)) + ch(b'IEND', b''))
only = [int(v) for v in arg('--only', '').split(',') if v] or range(8); part = arg('--part')
C = {k: cell(k) for k in only}
if part: np.savez(part, **{str(k): v for k, v in C.items()})
else: out = os.path.abspath(arg('--out', 'splat.png')); png(out, np.concatenate([np.concatenate([C[r * 4 + i] for i in range(4)], 1) for r in range(2)], 0)); print('@@JSON@@' + json.dumps(dict(ok=True, bytes=os.path.getsize(out))))
