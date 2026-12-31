"""배치를 숫자로 확인한다: 겹치는 것, 길을 막는 것, 처음 자리에서 걸리는 시간, 길의 빈 너비, 말을 걸 때 카메라가 놓일 자리, 사람 키에 견준 크기.
python check.py → 마지막 줄이 '문제 없음' 이면 된다."""
import heapq
import numpy as np
import town as T

BAD = []
def bad(s): BAD.append(s)
def corners(x, z, w, d, face): f, t = T.axis(face); return np.array([[x + a * t[0] * w / 2 + b * f[0] * d / 2, z + a * t[1] * w / 2 + b * f[1] * d / 2] for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
def gap(P, Q):
    """돌린 네모 둘 사이의 틈. 겹치면 음수"""
    best = -9
    for A in (P, Q):
        for i in range(2): e = A[i + 1] - A[i]; n = np.array([-e[1], e[0]]) / np.hypot(*e); p, q = P @ n, Q @ n; best = max(best, q.min() - p.max(), p.min() - q.max())
    return best

# 1. 건물끼리: 벽은 1.2m, 지붕은 30cm 넘게 떨어져야 한다
H = T.HOUSE; ids = list(H)
def parts(h, roof): w, d = h['roof'] if roof else h['body']; out = [corners(h['x'], h['z'], w, d, h['face'])]; return out
def wing():
    h = H['inn']; f, t = T.axis(h['face']); w, q = h['wing']; p = np.array([h['x'], h['z']]) + f * (h['body'][1] / 2 + q / 2) - t * (h['body'][0] / 2 - w / 2); return corners(p[0], p[1], w, q, h['face'])
for i, a in enumerate(ids):
    for b in ids[i + 1:]:
        g, r = gap(parts(H[a], 0)[0], parts(H[b], 0)[0]), gap(parts(H[a], 1)[0], parts(H[b], 1)[0])
        if g < 1.2 or r < .3: bad(f'건물이 붙음 {a} {b} 벽 {g:.2f} 지붕 {r:.2f}')
# 축대와 지붕
P = np.array(T.EDGE)
for a in ('shop', 'smith', 'chief', 'pavilion'):
    c = parts(H[a], 1)[0]; q = np.array([T.inside(x, z) for x, z in c]); y = H[a].get('y', 0)
    if y == 0 and q.any(): bad(f'지붕이 축대에 묻힘 {a}')
    body = parts(H[a], 0)[0]
    if y and not all(T.inside(x, z) for x, z in body): bad(f'건물이 축대 밖으로 나감 {a}')

# 2. 걷는 칸 지도(20cm): 막힌 곳과 물, 가파른 턱
G = .2; X0, X1, Z0, Z1 = -38, 38, -47, 30; xs, zs = np.arange(X0, X1, G) + G / 2, np.arange(Z0, Z1, G) + G / 2; X, Z = np.meshgrid(xs, zs, indexing='ij'); R = .34
solid = np.zeros(X.shape, bool)
for a, b, p, q, f in T.BOX: fr, t = T.axis(f); u, v = np.abs((X - a) * t[0] + (Z - b) * t[1]) - p, np.abs((X - a) * fr[0] + (Z - b) * fr[1]) - q; solid |= np.hypot(np.maximum(u, 0), np.maximum(v, 0)) + np.minimum(np.maximum(u, v), 0) < R
for a, b, k in T.ROUND: solid |= np.hypot(X - a, Z - b) < k + R
wet, deck = T.water(X, Z)[0], T.deck(X, Z); solid |= (wet < .15) & (deck < -50); e = (np.abs((X - T.CENTER[0]) / T.RADIUS[0]) ** 3 + np.abs((Z - T.CENTER[1]) / T.RADIUS[1]) ** 3) ** (1 / 3); solid |= e > 1
h = np.maximum(T.height(X, Z), deck); road = T.way(X, Z)
i0, j0 = int((T.START['x'] - X0) / G), int((T.START['z'] - Z0) / G); far = np.full(X.shape, np.inf); far[i0, j0] = 0; Q = [(0., i0, j0)]
while Q:
    d, i, j = heapq.heappop(Q)
    if d > far[i, j]: continue
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            p, q = i + a, j + b
            if not (a or b) or not (0 <= p < len(xs) and 0 <= q < len(zs)) or solid[p, q] or (a and b and (solid[i, q] or solid[p, j])) or abs(h[p, q] - h[i, j]) > .48: continue
            n = d + G * np.hypot(a, b)
            if n < far[p, q] - 1e-9: far[p, q] = n; heapq.heappush(Q, (n, p, q))
def reach(x, z, r=.9):
    """그 자리에서 r 안쪽까지 가는 거리"""
    m = np.hypot(X - x, Z - z) < r; return far[m].min()
print('처음 자리에서 달려가는 시간'); T0 = {}
for k, (x, z, r) in dict(잡화점_꽃분=(*[T.FOLK['granny'][q] for q in 'xz'], 1.3), 대장간_쇠돌=(*[T.FOLK['smithy'][q] for q in 'xz'], 1.3), 창고_복덩=(*[T.FOLK['keeper'][q] for q in 'xz'], 1.3), 게시판=(*T.before('board', 1.0), .8), 순간이동_문=(*T.before('portal', 1.4), .8), 돌계단_위=(4.6, -21.4, .8), 촌장집=(*T.before('chief', 1.6), .8), 정자=(*T.before('pavilion', 1.4), .9), 주막=(*T.before('inn', 1.2, 1.8), .8), 물레방앗간=(*T.before('mill', 1.0), .8), 농가=(*T.before('farm', 1.2), .8), 빨래터=(-9.2, 5.9, .8), **{'나가는 곳 ' + o['ko']: (o['x'], o['z'], .9) for o in T.EXIT.values()}).items():
    d = reach(x, z, r); T0[k] = d / T.RUN; print(f'  {k:22s} {d:5.1f}m  {d / T.RUN:4.1f}초  {d / T.TILE:4.1f}칸')
    if not np.isfinite(d): bad(f'갈 수 없음 {k}')
for k in ('잡화점_꽃분', '대장간_쇠돌', '창고_복덩', '게시판', '순간이동_문'):
    if T0[k] > 3.4: bad(f'너무 멂 {k} {T0[k]:.1f}초')

# 3. 길마다 비어 있어야 할 너비: 가운데 줄에서 양옆으로 막힌 데까지
print('길에서 가장 좁은 데')
need = dict(south=2.4, west=2.6, east=2.8, steps=2.6, **{'pass': 2.3}, yard=2.2, view=1.4, bank=1.6, ford=1.0, mill=1.6, field=1.8, wash=1.2, back=1.8)
hard = np.zeros(X.shape, bool)
for a, b, p, q, f in T.BOX: fr, t = T.axis(f); hard |= (np.abs((X - a) * t[0] + (Z - b) * t[1]) < p) & (np.abs((X - a) * fr[0] + (Z - b) * fr[1]) < q)
for a, b, k in T.ROUND: hard |= np.hypot(X - a, Z - b) < k
hard |= (wet < 0) & (deck < -50)
from scipy import ndimage as nd
free = nd.distance_transform_edt(~hard) * G
for k, (w, line) in T.ROAD.items():
    L = np.array(line); s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(L, axis=0).T))]); best = (99, 0, 0)
    for v in np.arange(0, s[-1], .3):
        x, z = np.interp(v, s, L[:, 0]), np.interp(v, s, L[:, 1])
        if not (X0 + 1 < x < X1 - 1 and Z0 + 2 < z < Z1 - 1): continue
        # 가운데 줄에서 길 너비의 3분의 1 안에서 가장 너른 자리의 빈 너비
        m = np.hypot(X - x, Z - z) < w / 3 + .1; g = 2 * free[m].max(); best = min(best, (g, x, z))
    print(f'  {k:7s} 너비 {w:.1f}  빈 데 {best[0]:.1f}  ({best[1]:.1f}, {best[2]:.1f})')
    if best[0] < need[k] - .05: bad(f'길이 좁음 {k} {best[0]:.2f} ({best[1]:.1f}, {best[2]:.1f})')
for a, b, k in T.ROUND:
    d = T.way(np.array([a]), np.array([b]))[0]
    if k < .33 and -d > 1.35 and np.hypot((a - T.PLAZA['x']) / T.PLAZA['rx'], (b - T.PLAZA['z']) / T.PLAZA['rz']) > 1.1: bad(f'길 한가운데에 선 것 ({a}, {b}) {d:.2f}')

# 4. 사람과 물건이 벽이나 서로에게 묻히지 않았는지
for k, o in T.FOLK.items():
    for a, b, p, q, f in T.BOX:
        fr, t = T.axis(f); u, v = abs((o['x'] - a) * t[0] + (o['z'] - b) * t[1]) - p, abs((o['x'] - a) * fr[0] + (o['z'] - b) * fr[1]) - q
        if max(u, v) < .18: bad(f"사람이 묻힘 {o['ko']} ({a}, {b}) {max(u, v):.2f}")
    for a, b, r in T.ROUND:
        if np.hypot(o['x'] - a, o['z'] - b) < r + .2: bad(f"사람이 묻힘 {o['ko']} 둥근 것 ({a}, {b})")
    if abs(T.height(np.array([o['x']]), np.array([o['z']]))[0] - o['y']) > .35: bad(f"사람이 뜨거나 묻힘 {o['ko']} 땅 {T.height(np.array([o['x']]), np.array([o['z']]))[0]:.2f} 적은 값 {o['y']}")
box = [(corners(a, b, 2 * p, 2 * q, f), (a, b)) for a, b, p, q, f in T.BOX]; w0 = wing()
for i, (A, p) in enumerate(box):
    for B, q in box[i + 1:]:
        g = gap(A, B)
        if g < -.12 and np.hypot(p[0] - q[0], p[1] - q[1]) > .1 and not any(np.hypot(p[0] - r[0], p[1] - r[1]) < 2.6 and np.hypot(q[0] - r[0], q[1] - r[1]) < 2.6 for r in T.RAMPART): bad(f'물건이 겹침 {p} {q} {g:.2f}')
for i, (a, b, r) in enumerate(T.ROUND):
    for c, d, q in T.ROUND[i + 1:]:
        if np.hypot(a - c, b - d) < (r + q) * .8: bad(f'둥근 것이 겹침 ({a}, {b}) ({c}, {d})')
    for a2, b2, p, q, f in T.BOX:
        fr, t = T.axis(f); u, v = abs((a - a2) * t[0] + (b - b2) * t[1]) - p, abs((a - a2) * fr[0] + (b - b2) * fr[1]) - q
        if max(u, v) < r * .35: bad(f'둥근 것이 네모에 묻힘 ({a}, {b}, {r}) ({a2}, {b2})')

# 5. 말을 걸 때: 사람을 마주 보고 1.5m 앞에 서면 9m 뒤 카메라가 벽 속에 들지 않아야 한다
print('말을 걸 때 카메라')
for k in ('granny', 'smithy', 'keeper'):
    o = T.FOLK[k]; f, _ = T.axis(o['face']); me = np.array([o['x'], o['z']]) + f * 1.5; hit = []
    for r in np.arange(.5, 9.01, .1):
        p = me + f * r; y = 1.5 + np.sin(.3) * r
        for n, q in H.items():
            fr, t = T.axis(q['face']); u, v = abs((p[0] - q['x']) * t[0] + (p[1] - q['z']) * t[1]), abs((p[0] - q['x']) * fr[0] + (p[1] - q['z']) * fr[1])
            if u < q['roof'][0] / 2 and v < q['roof'][1] / 2 and y < q['eave'] + (q['ridge'] - q['eave']) * max(0, 1 - v / (q['roof'][1] / 2)): hit.append((n, round(float(r), 1)))
        if np.hypot(p[0] - T.TREE['x'], p[1] - T.TREE['z']) < T.TREE['trunk']: hit.append(('tree', round(float(r), 1)))
    print(f"  {o['ko']} 앞 카메라 자리 ({me[0] + f[0] * 8.6:.1f}, {me[1] + f[1] * 8.6:.1f})", '막는 것 ' + str(hit[0]) if hit else '트여 있음')

# 6. 사람 키에 견준 크기
print('검사 키(1.8m)에 견주어'); hero = T.HERO
for k, q in H.items():
    d = q.get('door'); print(f"  {q['ko']:8s} 처마 {q['eave'] / hero:.2f}  용마루 {q['ridge'] / hero:.2f}  너비 {q['body'][0] / hero:.1f}  문 {d[1] / hero:.2f}" if d else f"  {q['ko']:8s} 처마 {q['eave'] / hero:.2f}  용마루 {q['ridge'] / hero:.2f}  너비 {q['body'][0] / hero:.1f}")
    if d and not 1.05 <= d[1] / hero <= 1.6: bad(f'문 높이 {k}')
print('\n'.join('문제: ' + b for b in BAD) or '문제 없음')
