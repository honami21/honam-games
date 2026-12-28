# -*- coding: utf-8 -*-
"""재난에서 살아남기: 플레이어 캐릭터(1번 시안 '둥근 블록' 바탕)를 만드는 블렌더 스크립트.

블렌더 스킬 실행기로 돌린다(블렌더 5.2 이상):
  python run_in_blender.py --empty tools/disaster/build_player.py -- --save <player.blend>

- 치수는 시안과 같게 쓰고, 물체로 만들 때 GAME_K 를 곱해 맨머리 꼭대기가 게임의 충돌 높이(1.7)와 같게 맞춘다.
- 블렌더에서 앞은 -Y, 위는 +Z (GLB로 나가면 앞 +Z, 위 +Y).
- 머리, 몸통, 양팔, 양다리가 따로 떨어진 물체이고, 원점(회전 중심)이 목, 어깨, 골반에 있다.
- 머리카락과 옷은 몸과 별개 물체다. 남자(m_)와 여자(f_) 두 벌이 들어 있다.
- 게임에 넣을 모델은 끝에 --game 을 붙여 만든다(견본 머리카락을 뺀다. 게임은 머리카락을 newbody.js 에서 직접 만든다).
- 체형 치수(params)는 <m|f>_root 의 사용자 속성 nb 에 JSON 으로 넣는다. GLB 로 내보낼 때 export_extras 를 켜야 게임이 읽는다.
- 물체 이름: <m|f>_<head|torso|armL|armR|legL|legR>_<조각>. 게임은 이 이름으로 조각을 찾는다.
- 모든 덩어리는 모서리가 둥근 상자다. 평평한 면은 평평하게, 모서리는 둥글게 보이도록 법선을 식으로 구해 넣는다.
- 팔과 다리의 위쪽 끝은 회전 중심을 가운데로 한 둥근 꼭대기라서, 돌려도 어깨와 골반에 틈이 생기지 않는다.
- 눈, 볼, 입은 머리 앞면에 붙는 그림(UV)이라서 튀어나오지 않는다. 게임에서는 캔버스로 그린다.
"""
import bpy, math, json, os, sys
from mathutils import Vector

ARGV = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default=None):
    return ARGV[ARGV.index(name) + 1] if name in ARGV else default

GAME = '--game' in ARGV   # 게임에 넣을 모델: 견본 머리카락을 빼고 만든다
R = math.radians
HP = math.pi / 2
clamp = lambda v, a, b: max(a, min(b, v))
lerp = lambda a, b, t: a + (b - a) * t
smooth = lambda t: t * t * (3 - 2 * t)
FACE_W = 0.52          # 얼굴 그림이 덮는 정사각형 한 변(머리 중심 기준). 게임은 이 값을 머리 조각의 UV에서 읽는다
ARM_REST = 9           # 블렌더에서 볼 때 팔을 벌려 둔 각도(게임은 자세 코드가 따로 정한다)
GAME_K = 1.7 / 1.67    # 시안 치수(맨머리 꼭대기 1.44 + 0.23 = 1.67) -> 게임 치수(충돌 높이 1.7)

# ---------- 색(시안과 같다) ----------
COL = dict(skin='F0C49A', shirt='E4573D', shirt_dark='B83F2B', patch='FFF1D6', pants='35456B',
           shoe='F7F3EA', sole='B83F2B', hair='4A2F22', ink='2B211C', blush='F08F7C')
def srgb(h): return [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
def lin(h): return [((c + .055) / 1.055) ** 2.4 if c > .04045 else c / 12.92 for c in srgb(h)]
MATS = {}
def mat(name):
    if name not in MATS:
        m = bpy.data.materials.new(name); c = lin(COL[name]) + [1]
        b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = .55
        m.diffuse_color = c; MATS[name] = m
    return MATS[name]

# ---------- 체형(시안 단위. 높이는 땅에서 잰 값) ----------
def params(tag):
    m = tag == 'm'
    return dict(
        tag=tag,
        # 머리: 반너비, 반깊이, 반높이, 중심 높이, 모서리 반지름, 턱 쪽으로 좁아지는 비율(너비, 깊이), 목 회전 중심
        hx=.24, hy=.22, hz=.23, zc=1.44, hr=.10, jaw=0.0 if m else .11, jawd=0.0 if m else .04, neck_z=1.225,
        # 몸통: 반너비, 반깊이, 아래 높이, 위 높이, 모서리 반지름, 높이별 너비와 두께 비율(0 아래 ~ 1 위)
        tx=.25, ty=.15, tz0=.68, tz1=1.22, tr=.08,
        tw=[(0, 1.0), (1, .96)] if m else [(0, .95), (.33, .86), (.62, .93), (1, .89)],
        td=[(0, 1.0), (1, .92)] if m else [(0, .96), (.33, .90), (.62, .98), (1, .90)],
        collar=.13 if m else .122, patch=(.085, .065) if m else (.075, .058), patch_z=.93,
        # 팔: 어깨 회전 중심 높이(옆 자리는 몸통 옆면에 살짝 겹치게 아래에서 정한다), 반너비와 반깊이, 모서리 반지름, 어깨 둥근 꼭대기 높이, 소매 끝 높이, 손(반너비, 반깊이, 반높이)과 손 가운데 높이
        sh_z=1.125, arm=(.085, .095) if m else (.074, .084), arm_r=.06 if m else .054, dome=.09 if m else .082,
        cuff_z=.78, hand=(.0825, .0925, .075) if m else (.073, .083, .07), hand_r=.06 if m else .055, hand_z=.73,
        # 다리: 골반 회전 중심(옆, 높이), 반너비와 반깊이, 모서리 반지름, 신발(반너비, 반깊이)과 모서리 반지름, 신발이 다리 축에서 벗어난 양
        hip_x=.125 if m else .118, hip_z=.68, leg=(.1075, .12) if m else (.098, .11), leg_r=.055 if m else .05,
        shoe=(.1175, .175) if m else (.108, .165), shoe_r=.065 if m else .06, shoe_x=.003, shoe_y=-.045,
    )

# =====================================================================
#  도형 도구
# =====================================================================
class Geo:
    """점, 점 법선(없으면 None), 면, 면 꼭짓점 UV 묶음"""
    def __init__(s): s.v, s.n, s.f, s.uv = [], [], [], {}
    def vert(s, co, n=None):
        s.v.append(Vector(co)); s.n.append(None if n is None else Vector(n).normalized()); return len(s.v) - 1
    def face(s, idx, uv=None):
        s.f.append(tuple(idx))
        if uv: s.uv[len(s.f) - 1] = tuple(uv)
    def add(s, o):
        k, nf = len(s.v), len(s.f)
        s.v += [v.copy() for v in o.v]; s.n += list(o.n); s.f += [tuple(i + k for i in f) for f in o.f]
        for fi, uv in o.uv.items(): s.uv[nf + fi] = uv
        return s
    def moved(s, d):
        g = Geo(); g.add(s); d = Vector(d); g.v = [v + d for v in g.v]; return g
    def mirrored(s):
        g = Geo(); g.v = [Vector((-v.x, v.y, v.z)) for v in s.v]; g.n = [None if n is None else Vector((-n.x, n.y, n.z)) for n in s.n]
        g.f = [tuple(reversed(f)) for f in s.f]; g.uv = {fi: tuple(reversed(uv)) for fi, uv in s.uv.items()}; return g
    def tilted(s, deg):
        """앞뒤 축(Y)으로 기울인다. 양수면 위쪽이 +X 로 간다"""
        c, sn = math.cos(R(deg)), math.sin(R(deg)); rot = lambda v: Vector((v.x * c + v.z * sn, v.y, -v.x * sn + v.z * c))
        s.v = [rot(v) for v in s.v]; s.n = [None if n is None else rot(n) for n in s.n]; return s
    def weld(s, eps=1e-6):
        """자리와 법선이 같은 점을 하나로 합치고, 그래서 찌그러진 면(점이 셋보다 적은 면)을 뺀다"""
        key, vmap, v2, n2 = {}, [], [], []
        for v, n in zip(s.v, s.n):
            k = (round(v.x / eps), round(v.y / eps), round(v.z / eps)) + (() if n is None else (round(n.x * 1e3), round(n.y * 1e3), round(n.z * 1e3)))
            if k not in key: key[k] = len(v2); v2.append(v); n2.append(n)
            vmap.append(key[k])
        f2, uv2 = [], {}
        for fi, f in enumerate(s.f):
            idx = [vmap[i] for i in f]; keep = [k for k in range(len(idx)) if idx[k] != idx[k - 1]]
            if len(keep) < 3: continue
            if fi in s.uv: uv2[len(f2)] = tuple(s.uv[fi][k] for k in keep)
            f2.append(tuple(idx[k] for k in keep))
        s.v, s.n, s.f, s.uv = v2, n2, f2, uv2; return s
    def tris(s): return sum(len(f) - 2 for f in s.f)

def ring_xy(hx, hy, rc, s, nx=0, ny=0):
    """모서리가 둥근 네모 한 바퀴. 반환: [(x, y, 법선 x, 법선 y)]. 위에서 볼 때 시계 반대 방향.
    순서: (+x,+y) 모서리 -> 뒷면(+y) -> (-x,+y) 모서리 -> 왼쪽 면(-x) -> (-x,-y) 모서리 -> 앞면(-y) -> (+x,-y) 모서리 -> 오른쪽 면(+x)
    s: 모서리 하나를 나누는 수, nx/ny: 앞뒤 면/양옆 면 가운데에 더 넣는 점 수"""
    rc = max(rc, 0.0); ax, ay = hx - rc, hy - rc; out = []
    for q, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for j in range(s + 1):
            t = HP * (q + j / s); c, sn = math.cos(t), math.sin(t)
            out.append((sx * ax + rc * c, sy * ay + rc * sn, c, sn))
        n = nx if q % 2 == 0 else ny
        for i in range(1, n + 1):
            u = 1 - 2 * i / (n + 1)
            if q == 0: out.append((ax * u, hy, 0.0, 1.0))
            elif q == 1: out.append((-hx, ay * u, -1.0, 0.0))
            elif q == 2: out.append((-ax * u, -hy, 0.0, -1.0))
            else: out.append((hx, -ay * u, 1.0, 0.0))
    return out

def rbox(hx, hy, z0, z1, r, s=2, rb=None, rt=None, loops=(), se=None, nx=0, ny=0):
    """모서리가 둥근 상자(가운데가 z축). hx, hy: 반너비와 반깊이, z0~z1: 높이, r: 위에서 본 모서리 반지름,
    rb/rt: 아래/위 테두리 반지름(r 이하. 0이면 각짐), s: 위에서 본 모서리를 나누는 수, se: 테두리를 나누는 수, loops: 옆면에 더 넣는 고리 높이.
    법선은 식으로 구한다(평평한 면은 면 방향 그대로, 둥근 곳은 둥근 면 방향)"""
    rb = r if rb is None else rb; rt = r if rt is None else rt; se = se or s
    prof = []   # (높이, 안으로 들어간 양, 법선이 위로 향한 각)
    if rb > 0: prof += [(z0 + rb * (1 - math.cos(HP * k / se)), rb * (1 - math.sin(HP * k / se)), HP * k / se - HP) for k in range(se + 1)]
    else: prof.append((z0, 0.0, 0.0))
    prof += [(z, 0.0, 0.0) for z in sorted(loops)]
    if rt > 0: prof += [(z1 - rt * (1 - math.sin(HP * k / se)), rt * (1 - math.cos(HP * k / se)), HP * k / se) for k in range(se + 1)]
    else: prof.append((z1, 0.0, 0.0))
    g = Geo(); ids = []
    for z, d, ph in prof:
        c, sn = math.cos(ph), math.sin(ph)
        ids.append([g.vert((x, y, z), (c * ax, c * ay, sn)) for x, y, ax, ay in ring_xy(hx - d, hy - d, r - d, s, nx, ny)])
    M = len(ids[0])
    for a, b in zip(ids, ids[1:]):
        for j in range(M): g.face((a[j], a[(j + 1) % M], b[(j + 1) % M], b[j]))
    def cap(ring, up):   # 뚜껑(테두리가 각진 뚜껑은 다른 조각 속에 숨는 곳에만 쓴다. 그래서 점을 따로 두지 않는다)
        c = g.vert((0, 0, g.v[ring[0]].z), (0, 0, 1 if up else -1))
        for j in range(M): g.face((ring[j], ring[(j + 1) % M], c) if up else (ring[(j + 1) % M], ring[j], c))
    cap(ids[0], False); cap(ids[-1], True)
    return g.weld()

def cyl(rad, z0, z1, n=10):
    """곧은 원기둥(목)"""
    g = Geo(); a, b = [], []
    for i in range(n):
        t = 2 * math.pi * i / n; c, sn = math.cos(t), math.sin(t)
        a.append(g.vert((rad * c, rad * sn, z0), (c, sn, 0))); b.append(g.vert((rad * c, rad * sn, z1), (c, sn, 0)))
    for i in range(n): g.face((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    for ring, up in ((a, False), (b, True)):   # 뚜껑은 몸통과 머리 속에 숨는다
        c = g.vert((0, 0, g.v[ring[0]].z), (0, 0, 1 if up else -1))
        for i in range(n): g.face((ring[i], ring[(i + 1) % n], c) if up else (ring[(i + 1) % n], ring[i], c))
    return g

def deform(g, fn, h=1e-4):
    """높이에 따라 너비와 두께를 바꾼다. fn(z) -> (너비 비율, 두께 비율). 법선도 바뀐 면에 맞게 고친다"""
    for i, v in enumerate(g.v):
        kx, ky = fn(v.z); a, b = fn(v.z + h), fn(v.z - h); dkx, dky = (a[0] - b[0]) / (2 * h), (a[1] - b[1]) / (2 * h)
        n = g.n[i]
        if n is not None: g.n[i] = Vector((n.x / kx, n.y / ky, n.z - v.x * dkx * n.x / kx - v.y * dky * n.y / ky)).normalized()
        g.v[i] = Vector((v.x * kx, v.y * ky, v.z))
    return g

def profile(pts, curved):
    """(자리, 값) 표를 잇는 함수. curved 면 부드럽게, 아니면 곧게"""
    def f(t):
        t = clamp(t, pts[0][0], pts[-1][0])
        for (a, va), (b, vb) in zip(pts, pts[1:]):
            if t <= b:
                u = (t - a) / (b - a); return lerp(va, vb, smooth(u) if curved else u)
        return pts[-1][1]
    return f

def domed(D, p=2.0):
    """z > 0 인 곳을 반지름 D 인 둥근 꼭대기로 오므리는 함수(회전 중심이 z = 0)"""
    def fn(z):
        k = 1.0 if z <= 0 else max(1 - (z / D) ** p, 1e-3) ** (1 / p)
        return (k, k)
    return fn
DOME_A = (0, 30, 55, 76)   # 둥근 꼭대기의 고리 각도(마지막은 뚜껑)

# =====================================================================
#  머리
# =====================================================================
def jaw_fn(p):
    """여자 머리는 눈높이 아래부터 턱 쪽으로 살짝 좁아진다(머리 중심 기준 높이)"""
    z1, z0 = .05, -p['hz']
    def fn(z):
        u = smooth(clamp((z1 - z) / (z1 - z0), 0, 1)); return (1 - p['jaw'] * u, 1 - p['jawd'] * u)
    return fn

def face_uv(x, z):
    return (.5 + x / FACE_W, .5 + z / FACE_W)

def build_head(p):
    """머리(머리 중심이 원점). 앞에서 보이는 면은 얼굴 그림이 붙도록 앞에서 비춘 대로 UV를 펴고, 나머지는 그림 구석(살색)으로 모은다"""
    g = rbox(p['hx'], p['hy'], -p['hz'], p['hz'], p['hr'], s=4, loops=([.05, -.04] if p['jaw'] else []))
    if p['jaw']: deform(g, jaw_fn(p))
    half = (p['hx'], p['hy'], p['hz'])
    for fi, f in enumerate(g.f):
        ny = [g.n[i].y for i in f]
        if max(ny) <= 1e-6 and min(ny) < -1e-6: g.uv[fi] = tuple(face_uv(g.v[i].x, g.v[i].z) for i in f); continue
        nrm = sum((g.n[i] for i in f), Vector()); k = max(range(3), key=lambda a: abs(nrm[a])); a, b = [q for q in range(3) if q != k]   # 면이 향한 축을 뺀 두 축으로 편다
        g.uv[fi] = tuple((.012 + .016 * (g.v[i][a] / half[a] * .5 + .5), .012 + .016 * (g.v[i][b] / half[b] * .5 + .5)) for i in f)
    return g

# =====================================================================
#  머리카락: 짧은 머리(시안의 머리). 머리 겉면을 따라 덮는 모자 꼴 + 앞머리 세 가닥
# =====================================================================
HAIRLINE = [(0, .112), (30, .110), (48, .100), (60, .080), (74, .045), (95, .028), (110, .0), (124, -.07), (140, -.112), (180, -.125)]
def hairline(deg):
    deg = abs(deg)
    for (a0, z0), (a1, z1) in zip(HAIRLINE, HAIRLINE[1:]):
        if deg <= a1: return lerp(z0, z1, smooth((deg - a0) / (a1 - a0)))
    return HAIRLINE[-1][1]

def build_hair_short(p):
    hx, hy, hz, r = p['hx'], p['hy'], p['hz'], p['hr']
    G, GT, YS = .022, .034, .004            # 옆 두께, 위 두께, 뒤로 민 양(뒤통수 쪽이 조금 더 두껍다)
    s, nx, ny, K = 3, 2, 3, 3
    HX, HY, RR, ZT = hx + G, hy + G, r + G, hz + GT
    g = Geo(); rings = []
    # 위쪽 둥근 테두리와 뚜껑
    for k in range(s + 1):
        a = HP * k / s; d = RR * (1 - math.cos(a)); c, sn = math.cos(a), math.sin(a)
        rings.append([g.vert((x, y + YS, ZT - RR + RR * sn), (c * ax, c * ay, sn)) for x, y, ax, ay in ring_xy(HX - d, HY - d, RR - d, s, nx, ny)])
    M = len(rings[0])
    for a, b in zip(rings, rings[1:]):
        for j in range(M): g.face((a[j], a[(j + 1) % M], b[(j + 1) % M], b[j]))
    c = g.vert((0, YS, ZT), (0, 0, 1))
    for j in range(M): g.face((rings[-1][j], rings[-1][(j + 1) % M], c))
    # 옆면: 열마다 머리 선까지 내려온다
    base = ring_xy(HX, HY, RR, s, nx, ny); inner = ring_xy(hx - .012, hy - .012, r, s, nx, ny); zb = ZT - RR; rows = [rings[0]]
    line = [hairline(math.degrees(math.atan2(x, -y))) for x, y, _, _ in base]
    for k in range(1, K + 1):
        rows.append([g.vert((x, y + YS, lerp(zb, line[j], k / K)), (ax, ay, 0)) for j, (x, y, ax, ay) in enumerate(base)])
    for up, lo in zip(rows, rows[1:]):
        for j in range(M): g.face((lo[j], lo[(j + 1) % M], up[(j + 1) % M], up[j]))
    rim = [g.vert((x, y, line[j]), (0, 0, -1)) for j, (x, y, _, _) in enumerate(inner)]   # 머리 속으로 들어가는 아랫면(두께)
    for j in range(M): g.face((rim[j], rim[(j + 1) % M], rows[-1][(j + 1) % M], rows[-1][j]))
    g.weld()
    # 앞머리 세 가닥: 이마를 따라 붙는 둥근 판 (가운데 x, 아래 끝 높이, 반너비, 길이, 기울기)
    def front(x, z):   # 머리카락 껍데기 앞면의 y (위쪽 둥근 테두리에서는 뒤로 물러난다)
        ez = clamp(z - zb, 0, RR * .96); rr = math.sqrt(RR * RR - ez * ez); e = clamp(abs(x) - (HX - RR), 0, rr * .98)
        return -(HY - RR) - math.sqrt(rr * rr - e * e) + YS
    for cx, zlo, hw, ln, tilt in ((-.144, .070, .087, .142, 10), (0, .088, .084, .112, -4), (.144, .064, .087, .152, -14)):
        t = deform(rbox(hw, .026, -ln / 2, ln / 2, .024, s=2), lambda z: (lerp(.74, 1, clamp(z / ln + .5, 0, 1)), 1.0))   # 아래로 갈수록 좁아진다
        t.tilted(tilt)
        for i, v in enumerate(t.v):
            X, Z = cx + v.x, zlo + ln / 2 + v.z; h = 1e-4
            fx, fz = (front(X + h, Z) - front(X - h, Z)) / (2 * h), (front(X, Z + h) - front(X, Z - h)) / (2 * h)   # 앞면이 물러나는 기울기(법선을 같이 눕힌다)
            n = t.n[i]; t.n[i] = Vector((n.x - fx * n.y, n.y, n.z - fz * n.y)).normalized(); t.v[i] = Vector((X, front(X, Z) + .012 + v.y, Z))
        g.add(t)
    if p['jaw']: deform(g, jaw_fn(p))
    return g

# =====================================================================
#  몸통, 팔, 다리와 옷
# =====================================================================
def torso_fn(p):
    """몸통의 높이(땅 기준) -> (너비 비율, 두께 비율). 여자는 허리가 들어간다"""
    z0, H = p['tz0'], p['tz1'] - p['tz0']; curved = p['tag'] == 'f'; kx, ky = profile(p['tw'], curved), profile(p['td'], curved)
    return lambda z: (kx((z - z0) / H), ky((z - z0) / H))

def build_torso(p):
    """몸통(높이는 땅 기준)"""
    tx, ty, z0, z1, r = p['tx'], p['ty'], p['tz0'], p['tz1'], p['tr']; H = z1 - z0; curved = p['tag'] == 'f'; fn = torso_fn(p)
    loops = [z0 + H * t for t in (.2, .33, .47, .62, .8)] if curved else []
    out = {}
    out['shirt'] = deform(rbox(tx, ty, z0, z1, r, s=3, loops=loops), fn)
    d = .006; out['skin'] = deform(rbox(tx - d, ty - d, z0 + d, z1 - d, r - d, s=2, loops=loops), fn)   # 살은 옷보다 조금 작다
    out['hem'] = deform(rbox(tx - .013, ty + .003, z0 - .005, z0 + .065, .07, s=3, se=1, rb=.025, rt=.025), fn)   # 밑단 띠
    c = p['collar']; out['collar'] = rbox(c, c, z1 - .04, z1 + .03, .03, s=2, se=1, rb=0)   # 목깃
    out['neck'] = cyl(.088, z1 - .06, z1 + .065)
    w, h = p['patch']; out['patch'] = deform(rbox(w, .015, p['patch_z'] - h, p['patch_z'] + h, .012, s=1).moved((0, -ty - .003, 0)), fn)   # 가슴 이름표: 몸통 앞면을 따라 붙는다
    return out

def build_arm(p):
    """오른팔(+X). 어깨 회전 중심이 원점이고 아래(-Z)로 곧게 내려간다. 위쪽 끝은 회전 중심을 가운데로 한 둥근 꼭대기"""
    ax, ay = p['arm']; r, D = p['arm_r'], p['dome']; zc = p['cuff_z'] - p['sh_z']; out = {}
    def tube(d, z0):   # d: 살은 소매보다 얇다
        loops = [(D - d) * math.sin(R(a)) for a in DOME_A[:-1]]
        return deform(rbox(ax - d, ay - d, z0, (D - d) * math.sin(R(DOME_A[-1])), r - d, s=2, rt=0, loops=loops), domed(D - d, 2.2))
    out['sleeve'] = tube(0, zc); out['skin'] = tube(.006, zc - .02)
    hx, hy, hz = p['hand']; z = p['hand_z'] - p['sh_z']; out['hand'] = rbox(hx, hy, z - hz, z + hz, p['hand_r'], s=2)
    return out

def build_leg(p):
    """오른다리(+X). 골반 회전 중심이 원점. 신발 바닥이 땅(z = -hip_z). 위쪽 끝은 몸통 속에 숨는 둥근 꼭대기"""
    lx, ly = p['leg']; r = p['leg_r']; sx, sy = p['shoe']; sr = p['shoe_r']; H = p['hip_z']; off = (p['shoe_x'], p['shoe_y'], 0); out = {}
    def tube(d, z0):
        D = ly - d; loops = [D * math.sin(R(a)) for a in DOME_A[:-1]]
        return deform(rbox(lx - d, ly - d, z0, D * math.sin(R(DOME_A[-1])), r - d, s=2, rb=0, rt=0, loops=loops), domed(D))
    out['pants'] = tube(0, .14 - H); out['skin'] = tube(.006, .10 - H)
    out['shoe'] = rbox(sx, sy, .03 - H, .17 - H, sr, s=2, rb=0).moved(off)
    out['sole'] = rbox(sx + .003, sy + .003, -H, .05 - H, sr + .003, s=2, se=1, rb=.012, rt=.012).moved(off)
    out['foot'] = rbox(sx - .02, sy - .03, .012 - H, .152 - H, sr - .02, s=2, rb=0).moved((off[0], off[1] + .005, 0))   # 맨발(신발 속에 숨는다)
    return out

# =====================================================================
#  얼굴 그림(블렌더에서 볼 때만 쓴다. 게임은 같은 수치로 캔버스에 그린다)
# =====================================================================
FACE = dict(eye_x=.105, eye_z=-.03, eye_rx=.029, eye_rz=.0425, hl=(.0088, .0185, .0105, .013), hl2=(-.0088, -.021, .0044, .005),
            blush_x=.1575, blush_z=-.102, blush_rx=.039, blush_rz=.021, mouth_z=-.136, mouth_w=.10, mouth_deg=70, mouth_t=.009)
def face_image(fem, S=512):
    import numpy as np
    W = S * 2; yy, xx = np.mgrid[0:W, 0:W]
    X = ((xx + .5) / W - .5) * FACE_W; Z = ((yy + .5) / W - .5) * FACE_W; px = FACE_W / W
    img = np.empty((W, W, 3), np.float32); img[:] = srgb(COL['skin'])
    def paint(mask, col):
        m = np.clip(mask, 0, 1)[..., None]; img[:] = img * (1 - m) + np.array(col, np.float32) * m
    def ell(cx, cz, rx, rz, soft=1.0):   # 타원 안쪽 1, 가장자리 부드럽게
        d = np.sqrt(((X - cx) / rx) ** 2 + ((Z - cz) / rz) ** 2); return (1 - d) * min(rx, rz) / (px * soft) + .5
    F = FACE
    for s in (-1, 1):
        paint(ell(s * F['blush_x'], F['blush_z'], F['blush_rx'], F['blush_rz'], 9) * (.85 if fem else .8), srgb('F58CA0' if fem else COL['blush']))
    for s in (-1, 1):
        ex = s * F['eye_x']; paint(ell(ex, F['eye_z'], F['eye_rx'], F['eye_rz']), srgb(COL['ink']))
        if fem:   # 속눈썹: 눈 바깥 위쪽으로 뻗는 짧은 획 두 개
            for ang, ln in ((38, .021), (62, .019)):
                a = R(ang); x0, z0 = ex + s * F['eye_rx'] * .78 * math.cos(a), F['eye_z'] + F['eye_rz'] * .86 * math.sin(a)
                x1, z1 = x0 + s * ln * math.cos(a * .8), z0 + ln * math.sin(a * .8)
                t = np.clip(((X - x0) * (x1 - x0) + (Z - z0) * (z1 - z0)) / ((x1 - x0) ** 2 + (z1 - z0) ** 2), 0, 1)
                d = np.sqrt((X - x0 - t * (x1 - x0)) ** 2 + (Z - z0 - t * (z1 - z0)) ** 2); paint((.005 * (1 - t * .5) - d) / px + .5, srgb(COL['ink']))
        paint(ell(ex + F['hl'][0], F['eye_z'] + F['hl'][1], F['hl'][2], F['hl'][3]), [1, 1, 1])
        paint(ell(ex + F['hl2'][0], F['eye_z'] + F['hl2'][1], F['hl2'][2], F['hl2'][3]), [1, 1, 1])
    # 입: 아래로 볼록한 호
    Rm = F['mouth_w'] / 2 / math.sin(R(F['mouth_deg'])); cz = F['mouth_z'] + Rm; ang = np.arctan2(X, -(Z - cz)); lim = R(F['mouth_deg'])
    d = np.abs(np.sqrt(X ** 2 + (Z - cz) ** 2) - Rm)
    ex, ez = Rm * math.sin(lim), cz - Rm * math.cos(lim); dcap = np.minimum(np.sqrt((X - ex) ** 2 + (Z - ez) ** 2), np.sqrt((X + ex) ** 2 + (Z - ez) ** 2))
    d = np.where(np.abs(ang) <= lim, d, dcap); paint((F['mouth_t'] - d) / px + .5, srgb(COL['ink']))
    img = img.reshape(S, 2, S, 2, 3).mean(axis=(1, 3))
    im = bpy.data.images.new('face_' + ('f' if fem else 'm'), S, S, alpha=False)
    im.pixels.foreach_set(np.concatenate([img, np.ones((S, S, 1), np.float32)], axis=2).ravel()); im.pack(); return im

def face_mat(fem):
    m = bpy.data.materials.new('skin_face_' + ('f' if fem else 'm')); nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .55
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = face_image(fem); t.extension = 'EXTEND'
    nt.links.new(t.outputs['Color'], b.inputs['Base Color']); m.diffuse_color = lin(COL['skin']) + [1]; return m

# =====================================================================
#  물체로 만들기
# =====================================================================
sc = bpy.context.scene
def make_object(name, geo, origin, material, parent, rot_y=0.0):
    origin = Vector(origin); me = bpy.data.meshes.new(name)
    me.from_pydata([tuple((v - origin) * GAME_K) for v in geo.v], [], [list(f) for f in geo.f]); me.update()
    assert len(me.polygons) == len(geo.f), name
    for poly in me.polygons: poly.use_smooth = True
    me.materials.append(material)
    if geo.uv:
        uvl = me.uv_layers.new(name='UVMap')
        for poly in me.polygons:
            for k, li in enumerate(poly.loop_indices): uvl.data[li].uv = geo.uv[poly.index][k]
    me.normals_split_custom_set([tuple(geo.n[l.vertex_index]) for l in me.loops])   # 식으로 구한 법선을 쓴다
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob)
    ob.parent = parent; ob.location = origin * GAME_K; ob.rotation_euler = (0, rot_y, 0)
    return ob

def build_figure(tag, root_x):
    p = params(tag); p['sh_x'] = p['tx'] * torso_fn(p)(p['sh_z'])[0] + p['arm'][0] - .006   # 팔 안쪽 면이 어깨 높이의 몸통 옆면에 살짝 겹친다(떠 보이지 않게)
    root = bpy.data.objects.new(tag + '_root', None); sc.collection.objects.link(root); root.location = (root_x, 0, 0)
    root.empty_display_size = .1; count = {}
    # 체형 치수를 모델 안에 같이 넣는다(GLB 의 extras). 게임은 이 값으로 머리카락, 모자, 옷을 몸 겉면에 맞춰 만든다
    root['nb'] = json.dumps(dict(p, k=GAME_K, face_w=FACE_W))
    def put(part, piece, geo, origin, material, rot=0.0):
        ob = make_object(f'{tag}_{part}_{piece}', geo, origin, material, root, rot); count[ob.name] = geo.tris(); return ob
    zc = p['zc']; neck = (0, 0, p['neck_z']); hip = (0, 0, p['hip_z'])
    # 머리(중심이 zc에 오도록 올린다)
    put('head', 'skin', build_head(p).moved((0, 0, zc)), neck, face_mat(tag == 'f'))
    if not GAME: put('head', 'hair_short', build_hair_short(p).moved((0, 0, zc)), neck, mat('hair'))   # 게임에 넣는 모델에는 뺀다(머리카락은 게임이 직접 만든다)
    # 몸통
    t = build_torso(p)
    for piece, m in (('skin', 'skin'), ('neck', 'skin'), ('shirt', 'shirt'), ('hem', 'shirt_dark'), ('collar', 'patch'), ('patch', 'patch')): put('torso', piece, t[piece], hip, mat(m))
    # 팔과 다리(오른쪽을 만들고 왼쪽은 뒤집는다)
    a, l = build_arm(p), build_leg(p)
    for side, sx in (('R', 1), ('L', -1)):
        sh = Vector((sx * p['sh_x'], 0, p['sh_z'])); hp = Vector((sx * p['hip_x'], 0, p['hip_z'])); rot = -sx * R(ARM_REST)
        for piece, m in (('skin', 'skin'), ('hand', 'skin'), ('sleeve', 'shirt')):
            g = a[piece] if sx > 0 else a[piece].mirrored(); put('arm' + side, piece, g.moved(sh), sh, mat(m), rot)
        for piece, m in (('skin', 'skin'), ('foot', 'skin'), ('pants', 'pants'), ('shoe', 'shoe'), ('sole', 'sole')):
            g = l[piece] if sx > 0 else l[piece].mirrored(); put('leg' + side, piece, g.moved(hp), hp, mat(m))
    return p, count

res = {'ok': True, 'game_k': GAME_K, 'figures': {}}
for tag, x in (('m', 0.0), ('f', 1.3)):
    p, count = build_figure(tag, x)
    body = sum(v for k, v in count.items() if k.endswith(('_skin', '_neck', '_hand', '_foot')))
    cloth = sum(v for k, v in count.items() if k.endswith(('_shirt', '_hem', '_collar', '_patch', '_sleeve', '_pants', '_shoe', '_sole')))
    hair = sum(v for k, v in count.items() if '_hair_' in k)
    # 게임에서 기본 차림으로 실제 그리는 조각(옷에 완전히 가려지는 살은 빼고 그린다)
    drawn = sum(v for k, v in count.items() if not k.endswith(('torso_skin', 'armL_skin', 'armR_skin', 'legL_skin', 'legR_skin', '_foot')) and '_hair_' not in k)
    res['figures'][tag] = dict(tris=count, body=body, clothes=cloth, hair=hair, drawn_default=drawn, drawn_with_hair=drawn + hair)
sc.unit_settings.system = 'METRIC'
save = arg('--save')
if save:
    os.makedirs(os.path.dirname(os.path.abspath(save)), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(save)); res['saved'] = os.path.abspath(save)
print('@@JSON@@' + json.dumps(res))
