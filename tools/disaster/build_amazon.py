# -*- coding: utf-8 -*-
"""재난에서 살아남기: 아마존 맵의 모형(거대 나무 조각, 나무집, 출렁다리, 신전, 풀과 나무)을 만드는 블렌더 스크립트.

블렌더 스킬 실행기로 돌린다(블렌더 5.2 이상):
  python run_in_blender.py --empty tools/disaster/build_amazon.py -- --out amazon.glb --pack disaster/models/amazon.json [--save amazon.blend]

- 좌표와 재질 이름의 규칙은 shapes.py 와 build_island.py 의 설명과 같다. 이름에 glow 가 있으면 스스로 빛난다.
- 거대 나무 한 그루는 게임의 건물 한 채다. 줄기는 층(3 m)마다 한 조각이고, 부딪히는 네모에 거의 꽉 차는 둥근 네모꼴이다.
- 신전(temple)의 치수는 game.js 의 MAPS.amazon.SOL 과 같아야 한다.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shapes import *
import shapes
COL.update(mc='E0392F', mc_d='B92A28', mc_y='F7C531', mc_b='2F7FD6', mc_bd='1F5CA8', mc_w='FBF3E4', mc_k='2B2A30', mk='8A5A36', mk_d='6E452A', mk_f='F0C79A', trap='6FAE4A', trap_l='9CCB5B', trap_in='E2506A', trap_d='B8324E', sn='7D9A3F', sn_l='A9BE58', sn_d='3D4A26', sn_y='E9C85A', sn_b='F0E3B4', mouth='E98A86', tongue='D8435A', eye_y='FFD84A', fish='54788C', fish_d='38566A', fish_r='E5533D', ant='8A3324', ant_d='5C2018', ant_l='B0492F', tint_leaf='FFFFFF', tint_leaf_d='D3DCC8', tint_leaf_l='FFFFFF', bark='8B6243', bark_d='6B4730', bark_l='A67B55', ring='D9B07C', plank='C08E58', plank_d='9A6C40', rope='E3CB98', thatch='E0B65C', thatch_d='B98A3C',
           door='4F8F7B', frame='F1DDB0', glow_lamp='FFD27A', glow_win='FFDF95', vine='5FA04A', vine_l='8CC75C', st='CDBE9C', st_d='A89A7B', st_l='E2D6B8', moss='86AE54', moss_d='6A9445', clay='C8704C', teal='3E9C92', gold='F0C04A',
           palm='6DB356', palm_l='96CF66', pbark='A98660', red='E4574B', pink='F28CB0', yellow='FFD04F', lily='6CB565', lily_d='4C9455', rock='9C9A8C', rock_d='7E7D72', rock_l='B9B6A5', fall_glow='DDF4F2', fall='A9DDE2', foam_glow='F6FFFD', cap='D9573F', log='96704C', dark='3A2C22')
RND = random.Random(515)

def put(G, g, ry=0., at=(0, 0, 0), s=1., rx=0., rz=0.):
    """모형 g 를 돌리고 옮겨 G 에 붙인다 (rz, rx, ry 순서로 돌린다)"""
    s = s if isinstance(s, tuple) else (s, s, s); P = []; cz, sz, cx, sx, cy, sy = math.cos(rz), math.sin(rz), math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry)
    for x, y, z in g.v:
        x, y, z = x * s[0], y * s[1], z * s[2]; x, y = x * cz - y * sz, x * sz + y * cz; y, z = y * cx - z * sx, y * sx + z * cx; x, z = x * cy + z * sy, -x * sy + z * cy; P.append((x + at[0], y + at[1], z + at[2]))
    return G.add(P, g.f, list(g.m))
def box(g, a, b, r, m, skip=''): return cbox(g, tuple((p + q) / 2 for p, q in zip(a, b)), tuple(abs(q - p) for p, q in zip(a, b)), r, m, skip)

# ---------- 거대 나무 ----------
TW, NT = 7., 40
def girth(a, half, deep=.17):
    """줄기의 둘레: 부딪히는 네모에 맞춘 둥근 네모. 골이 안쪽으로만 파인다. 90도마다 같은 모양이라 조각을 돌려 쌓아도 이어진다"""
    c, s = math.cos(a), math.sin(a); r = half / (abs(c) ** 4.6 + abs(s) ** 4.6) ** (1 / 4.6); g = .5 - .5 * math.cos(8 * a + .7 * math.sin(4 * a)); return r * (1 - deep * .55 * g ** 2.2), g
def trunkring(y, half, k=1.):
    R = []
    for i in range(NT):
        a = 2 * PI * i / NT; r, _ = girth(a, half); R.append((r * k * math.sin(a), y, r * k * math.cos(a)))
    return R
def bark(i):
    g = (girth(2 * PI * i / NT, 1)[1] + girth(2 * PI * (i + 1) / NT, 1)[1]) / 2; return 'bark_d' if g > .72 else 'bark_l' if g < .1 else 'bark'
def trunk(low=False):
    h = 4.5 if low else 3.; g = Geo(); y0 = -h / 2; H2 = TW / 2
    ys = [(y0, 1.05), (y0 + 1.5, 1.045), (y0 + 2.0, 1.02), (y0 + 2.9, .995), (h / 2, .985)] if low else [(y0, .985), (-.5, .97), (.6, .97), (h / 2, .985)]
    stack(g, [trunkring(y, H2, k) for y, k in ys], [bark] * (len(ys) - 1)); g.poly(trunkring(h / 2 - .32, H2, .975), 'ring'); g.poly(trunkring(y0, H2, ys[0][1])[::-1], 'ring'); return g, (TW, h, TW)
def root():
    """밑동의 판뿌리: +x +z 모서리에서 바깥으로 뻗는다 (모서리가 원점, 바닥이 y = 0)"""
    g = Geo()
    for a, l, h in ((PI / 4, 1.25, 1.9), (PI / 4 - .75, 1.0, 1.25), (PI / 4 + .75, 1.0, 1.25)):
        s, c = math.sin(a), math.cos(a); limb(g, [(-.75 * s - .3, h, -.75 * c - .3), (-.1 * s - .2, h * .62, -.1 * c - .2), (l * .55 * s, h * .2, l * .55 * c), (l * s, -.12, l * c)], [.5, .46, .32, .2], 6, lambda j: 'bark' if j % 2 else 'bark_l')
    return g
def deck():
    """줄기 꼭대기의 마루 (위가 y = 0). 널빤지를 깔고 가장자리에 통나무를 두른다"""
    g = Geo(); n = 9; w = (TW + .1) / n
    for i in range(n): x = -(TW + .1) / 2 + w * (i + .5); e = .06 * ((i * 5) % 3); cbox(g, (x, -.11, 0), (w - .025, .22, TW + .1 + e), .02, 'plank' if i % 2 else 'plank_d')
    cbox(g, (0, -.3, 0), (TW - .1, .2, TW - .1), .05, 'bark_d')
    for s in (-1, 1):
        limb(g, [(s * (TW / 2 + .12), -.2, -TW / 2 - .1), (s * (TW / 2 + .12), -.2, TW / 2 + .1)], [.17, .17], 8, 'bark_l'); limb(g, [(-TW / 2 - .3, -.32, s * (TW / 2 + .1)), (TW / 2 + .3, -.32, s * (TW / 2 + .1))], [.17, .17], 8, 'bark')
    return g, (TW, 1, TW)
def upper():
    """마루 위로 이어지는 줄기와 가지, 그 둘레의 풀 지붕과 등불 (바닥이 y = 0)"""
    g = Geo(); n = 12; pr = [(1.0, -.05), (.86, .35), (.74, 1.2), (.68, 2.6), (.66, 4.2), (.78, 5.4), (.5, 6.6)]
    lathe(g, [(r * .98, y) for r, y in pr], n, 'bark')
    for a, l, u in ((.4, 3.2, 7.2), (2.3, 3.4, 7.0), (4.4, 3.1, 7.4), (5.5, 2.3, 7.9)): s, c = math.sin(a), math.cos(a); limb(g, [(s * .3, 4.7, c * .3), (s * l * .45, 5.7, c * l * .45), (s * l, u, c * l)], [.42, .32, .2], 6, 'bark')
    k = 16                                                                      # 풀 지붕: 두 겹, 끝이 들쭉날쭉
    for r0, y0, r1, y1 in ((2.75, 2.35, 1.1, 3.35), (1.95, 3.05, .62, 4.05)):
        A = [((r0 + (.12 if i % 2 else -.1)) * math.sin(2 * PI * i / k), y0 - (.16 if i % 2 else 0), (r0 + (.12 if i % 2 else -.1)) * math.cos(2 * PI * i / k)) for i in range(k)]; B = [(r1 * math.sin(2 * PI * i / k), y1, r1 * math.cos(2 * PI * i / k)) for i in range(k)]
        g.add(A + B, [[i, (i + 1) % k, k + (i + 1) % k, k + i] for i in range(k)], ['thatch' if (i // 1) % 2 else 'thatch_d' for i in range(k)]); I = [(x * .9, y + .12, z * .9) for x, y, z in A]; g.strip(I, A, 'thatch_d'); g.strip([(x * .24, y1 - .05, z * .24) for x, y, z in A], I, 'thatch_d')
    for a in (PI / 4, 3 * PI / 4, 5 * PI / 4, 7 * PI / 4): s, c = math.sin(a), math.cos(a); tube(g, [(s * .72, 1.5, c * .72), (s * 2.3, 2.5, c * 2.3)], .07, 6, 'bark_l')
    for a in (PI / 4, 5 * PI / 4): s, c = math.sin(a), math.cos(a); x, z = s * 1.9, c * 1.9; tube(g, [(x, 2.4, z), (x, 2.12, z)], .02, 4, 'rope'); ball(g, (x, 1.95, z), .17, .21, .17, 'glow_lamp', 6, 4); lathe(g, [(.12, 2.1), (.05, 2.2)], 6, 'plank_d', off=(x, z))
    return g
def lumpy(g, blobs, n, k, seed):
    """잎 덩어리: 겹친 둥근 덩어리들. 아래쪽은 어둡고 위쪽은 밝다"""
    r = random.Random(seed)
    for c, rx, ry, rz in blobs:
        o = len(g.v); ball(g, c, rx, ry, rz, lambda j: 'tint_leaf_d' if j < k * .4 else 'tint_leaf', n, k)
        for i in range(o, len(g.v)): x, y, z = g.v[i]; f = 1 + .07 * math.sin(3.1 * x + seed) * math.sin(2.7 * z + 1.3 * y); g.v[i] = (c[0] + (x - c[0]) * f, y, c[2] + (z - c[2]) * f); t = clamp((y - (c[1] - ry)) / (2 * ry)); v = lerp(.62, 1.1, smooth(t)); g.c[i] = (v * lerp(.93, 1.05, t), v, v * lerp(1.05, .86, t))
def canopy(kind):
    """거대 나무의 잎 (가운데가 원점, 지름 11 m 쯤)"""
    g = Geo(); B = [((0, .9, 0), 3.9, 1.75, 3.7), ((3.1, -.1, .9), 2.7, 1.35, 2.5), ((-2.9, .05, 1.5), 2.8, 1.4, 2.6), ((.6, -.15, -3.1), 2.9, 1.35, 2.4), ((-2.4, -.25, -2.1), 2.2, 1.15, 2.1), ((.7, -.35, 3.3), 2.4, 1.15, 2.1)]
    if kind: B = [((.4, 1.1, .2), 3.4, 1.7, 3.4), ((-3.2, .1, -.4), 2.6, 1.3, 2.7), ((2.6, .1, -2.2), 2.6, 1.35, 2.5), ((2.4, -.1, 2.4), 2.7, 1.3, 2.4), ((-1.3, -.2, 3.1), 2.4, 1.2, 2.2), ((-.9, -.1, -3.2), 2.4, 1.2, 2.1)]
    lumpy(g, B, 14, 8, 3 + kind); return g
def plank():
    """계단 한 칸: 반으로 켠 통나무 (x 는 벽을 따라, z 는 바깥으로)"""
    g = Geo(); w, d = .72, 1.4; O = [(-w / 2, .15), (-w / 2, .02), (-w / 2 * .72, -.12), (0, -.17), (w / 2 * .72, -.12), (w / 2, .02), (w / 2, .15)]
    a, b = [(x, y, -d / 2) for x, y in O], [(x, y, d / 2) for x, y in O]; g.add(a + b, [[i, i + 1, 7 + i + 1, 7 + i] for i in range(6)], 'bark'); g.poly([a[0], b[0], b[6], a[6]], 'plank'); g.poly(b, 'ring'); g.poly(a[::-1], 'ring'); return g, (.72, .3, 1.4)
def stump(): g = Geo(); cbox(g, (0, 0, 0), (1, 1, 1), .07, 'bark_d', 'y'); return g, (1, 1, 1)
def leafblade(g, P, w, m, m2=None, droop=.0):
    """길쭉한 잎: 가운데 줄 P 를 따라 양쪽으로 편다. 위에서 보이는 면만 (게임이 앞뒤로 보이게 한다)"""
    L = [Vector(p) for p in P]; n = len(L); A, B = [], []
    for i, p in enumerate(L):
        t = (L[min(i + 1, n - 1)] - L[max(i - 1, 0)]).normalized(); s = t.cross(Vector((0, 1, 0))); s = s.normalized() if s.length > .01 else Vector((1, 0, 0)); u = i / (n - 1); k = w * math.sin(PI * min(1, u * .9 + .1)) ** .7 if i < n - 1 else 0; A.append(tuple(p + s * k - Vector((0, droop * k, 0)))); B.append(tuple(p - s * k - Vector((0, droop * k, 0))))
    o = [tuple(p) for p in L]; g.add(A + o + B, [f for i in range(n - 1) for f in ([i, i + 1, n + i + 1, n + i], [n + i, n + i + 1, 2 * n + i + 1, 2 * n + i])], [q for i in range(n - 1) for q in (m, m2 or m)])
def arc(a, r, h, d, n=5, y0=0., r0=0.): s, c = math.sin(a), math.cos(a); return [(s * (r0 + r * t), y0 + h * math.sin(PI * min(1, t * .62)) - d * t * t, c * (r0 + r * t)) for t in (i / (n - 1) for i in range(n))]
def door():
    """줄기에 낸 문 (벽면이 z = 0). 잎 차양과 등불"""
    g = Geo(); w, h = 1.25, 2.05; P = lambda k, z: [(x * k, y * (1 + (k - 1) * .45), z) for x, y in [(-w / 2, 0)][:0] + [(w / 2, 0), (w / 2, h - w / 2)] + [(w / 2 * math.cos(PI * i / 8), h - w / 2 + w / 2 * math.sin(PI * i / 8)) for i in range(1, 8)] + [(-w / 2, h - w / 2), (-w / 2, 0)]]
    O, I = P(1.28, .16), P(1, .16); n = len(O); g.strip(P(1.34, -.3), O, 'frame', False); g.add(O + I, [[i, i + 1, n + i + 1, n + i] for i in range(n - 1)], 'frame'); J = P(1, .06); g.strip(I, J, 'plank_d', False); g.poly(J, 'door'); ball(g, (.38, .95, .12), .07, .07, .07, 'gold', 6, 4)
    for i in (-.21, .21): g.poly([(i - .02, .05, .07), (i + .02, .05, .07), (i + .02, 1.7, .07), (i - .02, 1.7, .07)], 'plank_d')
    for i, a in enumerate((-.9, -.45, 0, .45, .9)): leafblade(g, [(a * .5, 2.35, -.05), (a * .85, 2.62, .35), (a * 1.05, 2.45, .8), (a * 1.15, 2.1, 1.1)], .34, 'vine_l' if i % 2 else 'vine', 'vine')
    return g
def window():
    g = Geo(); n = 12; R = lambda r, z: [(r * math.cos(2 * PI * i / n), r * math.sin(2 * PI * i / n), z) for i in range(n)]
    g.strip(R(.72, -.35), R(.7, .12), 'frame'); g.strip(R(.7, .12), R(.52, .14), 'frame'); g.strip(R(.52, .14), R(.52, .04), 'plank_d'); g.poly(R(.52, .04), 'glow_win'); cbox(g, (0, 0, .08), (.07, 1.04, .06), 0, 'plank_d'); cbox(g, (0, 0, .08), (1.04, .07, .06), 0, 'plank_d')
    for i, a in enumerate((-.6, 0, .6)): leafblade(g, [(a * .6, .72, -.05), (a * .95, .92, .25), (a * 1.15, .74, .62)], .26, 'vine_l' if i % 2 else 'vine', 'vine')
    return g
def vine():
    """늘어진 덩굴 (꼭대기가 y = 0, 길이 3)"""
    g = Geo(); P = [(.10 * math.sin(i * 1.3), -i * .5, .08 * math.cos(i * 1.7)) for i in range(7)]; tube(g, P, .035, 3, 'vine')
    for i in range(12):
        t = .25 + i * .23; a = i * 2.4; x, z = .1 * math.sin(t * 2.6), .08 * math.cos(t * 3.4); s, c = math.sin(a), math.cos(a); leafblade(g, [(x, -t, z), (x + s * .17, -t + .03, z + c * .17), (x + s * .34, -t - .14, z + c * .34)], .12, 'vine_l' if i % 3 else 'vine')
    return g
# 출렁다리: x 를 따라 놓인다. 한 칸(0.7 m)에 널 두 장
def bseg():
    g = Geo()
    for x, m in ((-.175, 'plank'), (.175, 'plank_d')): cbox(g, (x, -.06, 0), (.29, .12, 1.7), 0, m)
    for z in (-.74, .74): cbox(g, (0, -.15, z), (.72, .07, .07), 0, 'rope')
    return g, (.7, 1, 1.7)
def brope(): g = Geo(); g.strip(*[[(x, .5 * math.cos(a), -.5 * math.sin(a)) for a in (PI / 4, 3 * PI / 4, 5 * PI / 4, 7 * PI / 4)] for x in (.5, -.5)], 'rope'); return g, (1, 1, 1)
def bpost(): g = Geo(); limb(g, [(0, -.35, 0), (0, 1.0, 0)], [.13, .11], 6, 'bark_l'); lathe(g, [(.16, .74), (.17, .8), (.16, .92)], 6, 'rope'); return g

# ---------- 신전 ---------- 네 단(한 단 1.5 m), 남북으로 계단, 꼭대기에 돌집
TIER = [10, 8, 6, 4]
def patch(g, c, r, y, m, n=9, seed=0, sz=1.): q = random.Random(seed); g.poly([(c[0] + r * (.72 + .4 * q.random()) * math.cos(-2 * PI * i / n), y, c[1] + r * sz * (.72 + .4 * q.random()) * math.sin(-2 * PI * i / n)) for i in range(n)], m)
def temple():
    g = Geo()
    for k, h in enumerate(TIER):
        y = k * 1.5; lo = -1. if k == 0 else 0.
        box(g, (-h, y + lo, -h), (h, y + .32, h), .06, 'st_d', 'y'); box(g, (-h + .16, y + .3, -h + .16), (h - .16, y + 1.18, h - .16), 0, 'st', 'yY'); box(g, (-h, y + 1.14, -h), (h, y + 1.5, h), .07, 'st_l' if k % 2 else 'st')
        for s in range(4):                                                   # 벽에 새긴 무늬: 번갈아 놓인 돌판과 소용돌이 단추
            n = int(h * 2 / 1.25); w = (h * 2 - .5) / n
            for i in range(n):
                u = -h + .25 + w * (i + .5)
                if s in (0, 2) and abs(u) < 2.9: continue
                t = Geo(); cbox(t, (u, y + .74, h - .1), (w * .74, .62, .16), .04, 'st_l' if i % 2 else 'clay' if (i + k) % 4 == 0 else 'st_d', 'z')
                if i % 2: cbox(t, (u, y + .74, h - .0), (w * .3, .26, .1), .03, 'teal', 'z')
                put(g, t, s * HP)
    for s in (0, 1):                                                         # 계단
        t = Geo()
        for j in range(16): z1 = 11.5 - .5 * j; box(t, (-2.2, -.6, z1 - .56), (2.2, .375 * (j + 1), z1), .035, 'st_l' if j % 2 else 'st', 'yz')
        for q in (-1, 1):
            O = [(11.9, -.6), (11.9, .62), (11.3, .72), (3.9, 6.28), (3.4, 6.28), (3.4, -.6)]; a = [(q * 2.2 if q > 0 else -2.85, y, z) for z, y in O]; b = [(2.85 if q > 0 else -2.2, y, z) for z, y in O]; t.strip(b, a, 'st_d'); t.poly(b[::-1], 'st'); t.poly(a, 'st')
            put(t, serpent(), 0, (q * 2.52, 0, 12.2))
        put(g, t, s * PI)
    Y = 6.
    for x in (-2, 2):
        for z in (-2, 2): box(g, (x - .42, Y, z - .42), (x + .42, Y + .3, z + .42), .05, 'st_d', 'y'); box(g, (x - .32, Y + .3, z - .32), (x + .32, Y + 2.4, z + .32), .06, 'st', 'yY'); box(g, (x - .44, Y + 2.35, z - .44), (x + .44, Y + 2.62, z + .44), .05, 'clay')
    box(g, (-3., Y + 2.6, -3.), (3., Y + 3.2, 3.), .1, 'st_l'); box(g, (-2.4, Y + 3.2, -2.4), (2.4, Y + 3.8, 2.4), .1, 'st'); box(g, (-1.6, Y + 3.8, -1.6), (1.6, Y + 4.3, 1.6), .1, 'st_l')
    for s in range(4):                                                       # 지붕의 해 얼굴
        t = Geo(); disc(t, (0, Y + 3.0, 3.03), .52, 'gold', 14, .12, 'clay', .06)
        for x in (-.18, .18): t.poly([(x + .075 * math.cos(2 * PI * i / 8), Y + 3.08 + .1 * math.sin(2 * PI * i / 8), 3.09) for i in range(8)], 'dark')
        t.poly([(.24 * math.cos(PI + PI * i / 8), Y + 2.95 + .2 * math.sin(PI + PI * i / 8), 3.09) for i in range(9)], 'dark')
        for i in range(12): a = 2 * PI * i / 12; q = Geo(); cbox(q, (0, .8, 0), (.16, .22, .1), .03, 'gold'); o = len(t.v); put(t, q, 0, (0, Y + 3.0, 3.03), 1, 0, a)
        for x in (-2.2, -1.4, 1.4, 2.2): cbox(t, (x, Y + 2.9, 3.0), (.46, .34, .1), .03, 'teal', 'z')
        put(g, t, s * HP)
    lathe(g, [(.5, Y), (.42, Y + .5), (.56, Y + .62), (.56, Y + .74)], 8, 'st_d'); ball(g, (0, Y + 1.05, 0), .36, .36, .36, 'glow_lamp', 10, 6)
    q = random.Random(9)                                                     # 이끼와 늘어진 덩굴
    for k, h in enumerate(TIER[:3]):
        for _ in range(9 - 2 * k):
            s = q.randrange(4); u = q.uniform(-h + 1, h - 1)
            if abs(u) < 3.6: continue
            d = h - .95; c = [(u, d), (d, u), (u, -d), (-d, u)][s]; patch(g, c, q.uniform(.5, .95), k * 1.5 + 1.515, 'moss' if q.random() < .6 else 'moss_d', 10, q.random())
            t = Geo()
            for v in (-.28, 0, .3): l = q.uniform(.5, 1.25); t.poly([(u + v - .13, k * 1.5 + 1.52, h + .03), (u + v - .09, k * 1.5 + 1.52 - l, h + .05), (u + v, k * 1.5 + 1.4 - l, h + .05), (u + v + .09, k * 1.5 + 1.52 - l, h + .05), (u + v + .13, k * 1.5 + 1.52, h + .03)], 'moss' if v else 'moss_d')
            put(g, t, [0, HP, PI, -HP][s])
    patch(g, (1.4, -1.2), 1.0, Y + 4.312, 'moss', 10, 4) ; patch(g, (-2., 2.), .7, Y + 3.212, 'moss_d', 10, 5)
    return g
def serpent():
    """계단 양옆의 뱀 머리 (바닥이 y = 0, 앞이 +z)"""
    g = Geo(); box(g, (-.55, -.6, -.6), (.55, .3, .6), .06, 'st_d', 'y'); box(g, (-.46, .3, -.55), (.46, .62, .72), .1, 'st'); box(g, (-.46, .66, -.55), (.46, 1.22, .62), .14, 'st_l'); box(g, (-.3, .56, -.2), (.3, .72, .66), .03, 'clay')
    for s in (-1, 1): ball(g, (s * .4, 1.12, .2), .15, .15, .15, 'glow_lamp', 8, 5); spike(g, (s * .28, .72, .66), (s * .28, .44, .7), .07, 'st_l', 5)
    for i, a in enumerate((-.9, -.45, 0, .45, .9)): t = Geo(); cbox(t, (0, .95, 0), (.3, .62, .16), .05, ('teal', 'clay')[i % 2]); put(g, t, 0, (0, .72, -.5), .8, 0, a)
    return g
def idol():
    """풀숲의 돌 얼굴 (2.2 m)"""
    g = Geo(); box(g, (-.8, -.4, -.65), (.8, .3, .65), .08, 'st_d', 'y'); box(g, (-.66, .3, -.55), (.66, 2.0, .5), .2, 'st'); box(g, (-.78, 1.85, -.62), (.78, 2.25, .6), .1, 'st_l'); box(g, (-.12, .95, .45), (.12, 1.42, .68), .05, 'st_l'); box(g, (-.36, .58, .44), (.36, .78, .56), .04, 'clay')
    for s in (-1, 1): box(g, (s * .17, 1.4, .46), (s * .48, 1.58, .54), .03, 'dark'); box(g, (s * .66, .9, -.15), (s * .82, 1.5, .2), .05, 'teal')
    patch(g, (.2, 0), .55, 2.262, 'moss', 9, 3); return g

# ---------- 강과 숲 ----------
def fallen():
    """강에 걸친 쓰러진 거목: z 를 따라 13 m, 윗면이 y = 0. 밟는 자리는 폭 1.7 m"""
    g = Geo(); n = 14; L = 6.6; S = [(-L, 1.02), (-4, .98), (0, 1.0), (4, .97), (L, 1.0)]; f = lambda a: (min(1, 1.18 - .32 * max(0, math.cos(a)) ** 3)); R = [[(r * math.sin(2 * PI * i / n) * 1.03, -.92 + r * .92 * math.cos(2 * PI * i / n) * f(2 * PI * i / n), z) for i in range(n)] for z, r in S]
    for a, b in zip(R, R[1:]): g.strip(b, a, 'log'); g.m[-n:] = ['moss' if i in (0, n - 1) and False else 'log' if i % 3 else 'bark_d' for i in range(n)]
    for r, s in ((R[0], -1), (R[-1], 1)):
        c = [(x * .8, -.92 + (y + .92) * .8, z) for x, y, z in r]; g.strip(*((c, r) if s > 0 else (r, c)), 'bark_d'); g.poly((c if s < 0 else c[::-1]), 'ring')
    P = [(p, z) for p, z in ((-.2, -4.6), (.25, -1.7), (-.15, 1.9), (.2, 4.7))]
    for i, (x, z) in enumerate(P): patch(g, (x, z), .62, .045, 'moss' if i % 2 else 'moss_d', 9, i, 1.5)
    limb(g, [(.7, -.6, -2.6), (1.5, .1, -2.9), (1.75, .75, -3.1)], [.26, .2, .13], 7, 'log')
    for i, (y, z) in enumerate(((-.5, 3.1), (-.72, 3.6), (-.45, 3.95))): t = Geo(); lathe(t, [(.0, -.05), (.34, 0), (.3, .1), (.1, .17)], 9, 'cap'); put(g, t, 0, (-.98, y, z), .9)
    return g
def stepstone(): g = Geo(); r = random.Random(4); n = 9; R = lambda k, y: [(k * (1 + .08 * math.sin(i * 2.2)) * math.sin(2 * PI * i / n), y, k * (1 + .08 * math.sin(i * 2.2)) * math.cos(2 * PI * i / n)) for i in range(n)]; stack(g, [R(1.25, -1.8), R(1.12, -.3), R(1.05, -.08), R(.9, 0)], ['rock_d', 'rock', 'rock_l'], 'rock_l'); patch(g, (.3, .2), .5, .012, 'moss', 8, 2); return g
def lily():
    """큰 연잎과 꽃 (지름 2)"""
    g = Geo(); n = 18; P = [(math.sin(2 * PI * i / n), 0, math.cos(2 * PI * i / n)) for i in range(1, n)]; c = [(0, 0, 0)]; g.add([(x * .93, .03, z * .93) for x, _, z in P] + [(0, .02, .1)], [[i, i + 1, n - 1] for i in range(n - 2)], ['lily' if i % 2 else 'lily_d' for i in range(n - 2)]); g.strip([(x * .93, .03, z * .93) for x, _, z in P], [(x, .13, z) for x, _, z in P], 'lily_d', False); g.strip([(x, .13, z) for x, _, z in P], [(x * .9, .0, z * .9) for x, _, z in P], 'lily_d', False)
    for k, (m, r, h) in enumerate((('pink', .36, .2), ('st_l', .22, .3))):
        for i in range(7): a = 2 * PI * (i + k * .5) / 7; s, q = math.sin(a), math.cos(a); leafblade(g, [(-.35, .06, -.3), (-.35 + s * r * .6, .06 + h * .6, -.3 + q * r * .6), (-.35 + s * r, .06 + h, -.3 + q * r)], .11, m)
    ball(g, (-.35, .16, -.3), .07, .07, .07, 'yellow', 6, 4); return g
def fern():
    g = Geo()
    for i in range(8): a = 2 * PI * i / 8 + (i % 2) * .2; l = 1.0 + .25 * (i % 3) / 2; leafblade(g, arc(a, l, .85 + .15 * (i % 2), .35), .17, 'palm' if i % 2 else 'palm_l', 'palm')
    return g
def bigleaf():
    """넓은 잎 풀 (키 1.4)"""
    g = Geo()
    for i in range(6):
        a = 2 * PI * i / 6 + .3 * (i % 2); s, c = math.sin(a), math.cos(a); h = 1.0 + .35 * (i % 3) / 2; tube(g, [(0, 0, 0), (s * .25, h * .6, c * .25), (s * .42, h, c * .42)], .03, 4, 'vine'); leafblade(g, [(s * .38, h, c * .38), (s * .62, h + .12, c * .62), (s * .95, h - .02, c * .95), (s * 1.22, h - .34, c * 1.22)], .36, 'palm_l' if i % 2 else 'palm', 'vine')
    return g
def flower():
    """바나나 꽃처럼 붉은 정글 꽃. 꽃잎은 게임이 색을 정한다"""
    g = Geo()
    for i in range(4): a = 2 * PI * i / 4 + .4; leafblade(g, arc(a, .55, .5, .2, 4), .13, 'palm', 'vine')
    for k, (x, z, h) in enumerate(((0, 0, .95), (.24, .1, .7), (-.18, .18, .62))):
        tube(g, [(x * .3, 0, z * .3), (x, h, z)], .022, 4, 'vine')
        for i in range(6): a = 2 * PI * i / 6 + k; s, c = math.sin(a), math.cos(a); leafblade(g, [(x, h, z), (x + s * .11, h + .06, z + c * .11), (x + s * .2, h + .0, z + c * .2)], .075, 'tint_leaf')
        ball(g, (x, h + .05, z), .05, .06, .05, 'yellow', 6, 4)
    return g
def palm(k):
    """야자나무 (키 5 쯤, 줄기 반지름 0.25)"""
    g = Geo(); H = 4.4 + .5 * k; n = 6; b = .5 - .9 * k; pt = lambda t: (b * t * t, H * t, .25 * t * t); R = []
    for i in range(6): t = i / 5; p = pt(t); R.append((p, lerp(.27, .17, t)))
    limb(g, [p for p, _ in R], [r for _, r in R], n, lambda j: 'pbark' if j % 2 else 'bark_l'); x, y, z = pt(1)
    for i in range(9):
        a = 2 * PI * i / 9 + .15 * (i % 2); q = arc(a, 2.3 + .25 * (i % 2), 1.05 if i % 2 else .7, 1.0 if i % 2 else 1.35, 5); leafblade(g, [(x + p[0], y + p[1], z + p[2]) for p in q], .42, 'palm_l' if i % 2 else 'palm', 'palm', .35)
    for i in range(3): a = 2 * PI * i / 3 + .5; ball(g, (x + .24 * math.sin(a), y - .16, z + .24 * math.cos(a)), .17, .19, .17, 'bark_d' if not k else 'yellow', 6, 4)
    return g
def tree():
    """작은 넓은잎나무 (키 5 쯤, 줄기 반지름 0.28)"""
    g = Geo(); limb(g, [(0, -.3, 0), (.05, 1.2, 0), (-.05, 2.6, .05), (0, 3.4, 0)], [.34, .26, .22, .18], 8, 'bark'); lumpy(g, [((0, 4.1, 0), 1.75, 1.0, 1.7), ((1.0, 3.5, .3), 1.05, .7, 1.0), ((-.9, 3.45, .5), 1.1, .72, 1.0), ((.1, 3.4, -1.0), 1.1, .7, 1.0)], 10, 6, 8); g.m = [{'tint_leaf': 'palm', 'tint_leaf_d': 'vine'}.get(m, m) for m in g.m]; return g
def giant(k):
    """놀이터 둘레의 먼 거목 (키 20 쯤). 가까이 가지 못하므로 면이 적다"""
    g = Geo(); H = 14 + 3 * k; limb(g, [(0, -1, 0), (0, 1.2, 0), (.2, H * .5, .1), (0, H, 0)], [2.1, 1.35, 1.0, .8], 7, lambda j: 'bark' if j % 2 else 'bark_d')
    for a in (.3, 2.4, 4.4): limb(g, [(0, H * .72, 0), (2.4 * math.sin(a), H * .9, 2.4 * math.cos(a)), (4 * math.sin(a), H * 1.02, 4 * math.cos(a))], [.5, .35, .2], 4, 'bark')
    B = [((0, H + 1.5, 0), 5.4, 2.5, 5.2), ((4.2, H + .1, 1), 3.6, 1.8, 3.3), ((-3.9, H + .3, 2), 3.7, 1.8, 3.4), ((.5, H, -4.2), 3.8, 1.8, 3.2)]
    if k: B += [((-3, H - 3.4, -1.5), 2.4, 1.2, 2.2), ((2.4, H - 4.6, 1.6), 2.1, 1.1, 2.0)]
    lumpy(g, B, 8, 5, 5 + k); return g
def bush():
    """둘레를 가리는 수풀 덩어리 (너비 5, 높이 3)"""
    g = Geo(); lumpy(g, [((0, 1.2, 0), 2.1, 1.7, 1.7), ((1.7, .8, .3), 1.4, 1.2, 1.3), ((-1.7, .9, .2), 1.5, 1.3, 1.3)], 7, 5, 2); return g
def cliff():
    """폭포가 떨어지는 바위벽. 앞이 +z, 가운데로 물이 떨어진다 (너비 44, 높이 17)"""
    g = Geo(); q = random.Random(21)
    for i in range(-7, 8):
        for lv in range(3):
            if i == 0 and lv == 2: continue
            x = i * 3.1 + q.uniform(-.4, .4); w = q.uniform(3.6, 4.4); y1 = (6.2, 11.6, 16.8)[lv] + q.uniform(-.9, .9) - abs(i) * .42 - (1.6 if i == 0 else 0); z = -lv * 2.1 + abs(i) * .34 + q.uniform(-.5, .5) - (1.3 if abs(i) < 2 else 0)
            box(g, (x - w / 2, -2, z - 7), (x + w / 2, y1, z), .55, ('rock_d', 'rock', 'rock_l')[(i + lv) % 3], 'yz'); o = len(g.f); t = Geo(); cbox(t, (x, y1 + .02, z - 1.6), (w - .7, .3, 2.6), .14, 'moss' if (i + lv) % 2 else 'moss_d', 'y'); put(g, t)
    return g
def fall():
    """폭포의 물줄기 (cliff 와 같은 자리)"""
    g = Geo(); n = 11; W = 3.6; P = [(-6.2, 15.4), (-3.4, 15.3), (-2.4, 14.6), (-1.9, 12), (-.6, 9.4), (.1, 7.6), (.5, 4), (.8, .2)]
    for i in range(n):
        x0, x1 = -W + 2 * W * i / n, -W + 2 * W * (i + 1) / n; b = .22 * (i % 3); m = ('fall', 'fall_glow', 'fall')[i % 3]; A = [(x0, y, z + b) for z, y in P]; B = [(x1, y, z + b) for z, y in P]; g.strip(A, B, m, False)
    for i in range(11): a = -W - .6 + (2 * W + 1.2) * i / 10; ball(g, (a, .25, 1.3 + .5 * math.sin(i * 2.1)), .75, .5 + .15 * (i % 2), .75, 'foam_glow', 8, 5)
    return g

# ---------- 재난의 동물 ---------- 앞이 +z
def cone(g, a, b, r, m):
    """세모뿔 이빨: 밑동 a, 끝 b"""
    a, b = Vector(a), Vector(b); t = (b - a).normalized(); u = t.cross(Vector((0, 0, 1))); u = (u if u.length > .1 else t.cross(Vector((1, 0, 0)))).normalized(); w = t.cross(u); P = [tuple(a + (u * math.cos(2 * PI * i / 3) + w * math.sin(2 * PI * i / 3)) * r) for i in range(3)]; g.add(P + [tuple(b)], [[0, 1, 3], [1, 2, 3], [2, 0, 3]], m)
def snake_seg(k):
    """아나콘다 몸통 한 토막 (z 를 따라 길이 1, 반지름 1, 가운데가 원점). 0 은 민무늬, 1 은 등의 검은 얼룩, 2 는 옆구리의 노란 점"""
    g = Geo(); n = 12; S = [(-.62, .93), (-.3, 1.0), (.3, 1.0), (.62, .93)]; R = [[(r * math.sin(2 * PI * (i + .5) / n), r * .96 * math.cos(2 * PI * (i + .5) / n), z) for i in range(n)] for z, r in S]
    for j, (a, b) in enumerate(zip(R, R[1:])):
        g.strip(b, a, 'sn'); c = []
        for i in range(n):
            u = min((i + 1) % n, (n - 1 - i) % n); u = min(i + 1, n - 1 - i) if i != n - 1 else 0; m = 'sn_b' if u >= 5 else 'sn_l' if u == 4 else 'sn'
            if k == 1 and u <= 1: m = 'sn_d'
            if k == 1 and u == 2 and j == 1: m = 'sn_d'
            if k == 2 and u == 3 and j == 1: m = 'sn_y'
            c.append(m)
        g.m[-n:] = c
    return g
def snake_head():
    """머리 위쪽: 목이 원점, 코끝이 z = 2.1"""
    g = Geo(); loop = lambda w, h, y, z, n=12: [(w * math.sin(2 * PI * i / n), y + h * max(-.12, math.cos(2 * PI * i / n)), z) for i in range(n)]
    S = [loop(.55, .55, .1, -.35), loop(.78, .62, .12, .2), loop(1.0, .66, .12, .75), loop(.92, .6, .1, 1.25), loop(.7, .46, .08, 1.75), loop(.4, .28, .06, 2.05)]
    for j, (a, b) in enumerate(zip(S, S[1:])): g.strip(b, a, 'sn'); g.m[-12:] = ['sn_d' if i in (0, 11) and j < 3 else 'mouth' if i in (4, 5, 6, 7) else 'sn_l' if i in (3, 8) else 'sn' for i in range(12)]
    g.poly(S[-1][::-1], 'sn_l')
    for s in (-1, 1):
        ball(g, (s * .62, .62, 1.02), .27, .27, .27, 'eye_y', 10, 6); ball(g, (s * .76, .66, 1.17), .1, .2, .12, 'dark', 6, 5); limb(g, [(s * .4, .84, .72), (s * .7, .9, 1.02), (s * .82, .74, 1.34)], [.1, .12, .07], 5, 'sn_d')
        ball(g, (s * .2, .26, 2.02), .06, .05, .05, 'dark', 5, 4); spike(g, (s * .42, .08, 1.62), (s * .4, -.42, 1.7), .09, 'st_l', 5); limb(g, [(s * .8, .3, .2), (s * .98, .26, .75)], [.09, .09], 4, 'sn_y')
    return g
def snake_jaw():
    """아래턱과 혀: 턱이 꺾이는 곳이 원점"""
    g = Geo(); loop = lambda w, h, z, n=12: [(w * math.sin(2 * PI * i / n), h * min(.12, math.cos(2 * PI * i / n)), z) for i in range(n)]
    S = [loop(.6, .4, -.3), loop(.86, .4, .3), loop(.8, .34, .9), loop(.55, .26, 1.4), loop(.28, .16, 1.65)]
    for a, b in zip(S, S[1:]): g.strip(b, a, 'sn_b'); g.m[-12:] = ['mouth' if i in (0, 1, 10, 11) else 'sn_l' if i in (2, 9) else 'sn_b' for i in range(12)]
    g.poly(S[-1][::-1], 'sn_b'); tube(g, [(0, .1, .5), (0, .16, 1.5), (0, .1, 2.2)], .06, 5, 'tongue')
    for s in (-1, 1): tube(g, [(0, .1, 2.15), (s * .16, .16, 2.6)], .04, 4, 'tongue')
    return g
def frog():
    """독개구리 (바닥이 y = 0, 길이 1). 몸 색은 게임이 정한다"""
    g = Geo(); ball(g, (0, .34, -.05), .34, .27, .44, 'tint_leaf', 9, 6); ball(g, (0, .46, .3), .3, .21, .27, 'tint_leaf', 9, 6); ball(g, (0, .2, .08), .27, .16, .4, 'sn_b', 8, 4)
    for s in (-1, 1):
        ball(g, (s * .19, .64, .36), .12, .13, .12, 'st_l', 7, 5); ball(g, (s * .22, .66, .44), .07, .085, .06, 'dark', 6, 4)
        limb(g, [(s * .24, .3, -.28), (s * .5, .4, -.1), (s * .42, .1, -.36), (s * .56, .04, -.08)], [.13, .13, .08, .07], 5, 'tint_leaf'); limb(g, [(s * .24, .3, .2), (s * .38, .16, .3), (s * .4, .04, .46)], [.08, .07, .07], 5, 'tint_leaf')
        ball(g, (s * .17, .55, -.12), .1, .06, .12, 'dark', 6, 4); ball(g, (s * .2, .42, -.36), .08, .08, .06, 'dark', 6, 4)
    ball(g, (0, .6, .12), .07, .06, .08, 'dark', 6, 4); return g
def piranha():
    """피라냐 (가운데가 원점, 길이 1.2)"""
    g = Geo(); n = 8; S = [(-.42, .06, .1), (-.2, .13, .27), (.08, .17, .36), (.32, .16, .3), (.5, .11, .2)]; R = [[(w * math.sin(2 * PI * i / n), h * math.cos(2 * PI * i / n), z) for i in range(n)] for z, w, h in S]
    for a, b in zip(R, R[1:]): g.strip(b, a, 'fish'); g.m[-n:] = ['fish_d' if i in (0, 7) else 'fish' if i in (1, 6) else 'fish_r' for i in range(n)]
    g.poly(R[-1][::-1], 'mouth'); limb(g, [(0, -.2, .3), (0, -.17, .62)], [.13, .1], 6, 'fish_r')
    for s in (-1, 1):
        ball(g, (s * .13, .1, .36), .06, .075, .075, 'eye_y', 6, 5); ball(g, (s * .17, .1, .38), .03, .04, .04, 'dark', 5, 4)
        for k in range(2): cone(g, (s * (.03 + k * .06), -.1, .6 - k * .05), (s * (.03 + k * .06), .04, .63 - k * .05), .035, 'st_l'); cone(g, (s * (.03 + k * .06), .12, .52 - k * .03), (s * (.03 + k * .06), -.02, .57 - k * .03), .035, 'st_l')
    fin = lambda P, m: (g.poly([(.015, y, z) for y, z in P], m), g.poly([(-.015, y, z) for y, z in P][::-1], m)); fin([(0, -.4), (.3, -.72), (.06, -.6), (-.06, -.6), (-.3, -.72)][::-1], 'fish_d'); fin([(.33, .12), (.55, -.12), (.26, -.16)][::-1], 'fish_d'); fin([(-.3, 0), (-.26, -.18), (-.46, -.22)][::-1], 'fish_r'); return g
def ant():
    """군대개미 (바닥이 y = 0, 길이 1.3). 머리와 눈이 크고 다리는 짧고 도톰하다"""
    g = Geo(); ball(g, (0, .38, -.4), .27, .25, .32, lambda j: 'ant_d' if j == 2 else 'ant', 7, 5); ball(g, (0, .33, .0), .15, .14, .18, 'ant_l', 6, 4); ball(g, (0, .44, .36), .27, .24, .25, 'ant', 7, 5)
    for s in (-1, 1):
        ball(g, (s * .17, .52, .54), .08, .1, .07, 'st_l', 5, 4); ball(g, (s * .175, .51, .6), .042, .06, .035, 'dark', 4, 3); cone(g, (s * .13, .28, .52), (s * .04, .24, .74), .06, 'ant_d')
        for a in (-.55, 0, .55): cone(g, (s * .06, .3, a * .22), (s * .4, -.02, a * .75), .075, 'ant_d')
        cone(g, (s * .1, .62, .42), (s * .24, .92, .56), .035, 'ant_d')
    return g
def boulder():
    """신전에서 구르는 돌공 (가운데가 원점, 반지름 1). 띠와 얼굴을 새겼다"""
    g = Geo(); ball(g, (0, 0, 0), 1, 1, 1, lambda j: ('st_d', 'st', 'st_l', 'clay', 'st_l', 'st', 'st_d')[min(j, 6)], 14, 7)
    for a in (0, PI):
        t = Geo()
        for s in (-1, 1): cbox(t, (s * .34, .36, .88), (.3, .2, .16), .03, 'dark')
        cbox(t, (0, .1, .98), (.18, .34, .12), .04, 'st_l'); cbox(t, (0, -.36, .9), (.6, .16, .14), .03, 'dark'); put(g, t, a)
    for x, y, z, r in ((.6, .55, -.5, .26), (-.7, .3, -.5, .22), (.2, -.8, .5, .28), (-.5, -.6, -.55, .24)): ball(g, (x * 1.02, y * 1.02, z * 1.02), r, r * .7, r, 'moss', 6, 4)
    return g
def trap_half():
    """파리지옥 잎 한 쪽: 닫힌 모습의 +x 쪽 반. 경첩이 y = 0, x = 0 의 z 줄"""
    g = Geo(); n, k = 10, 6; cy = 1.28
    def sheet(q, m, flip):
        P = []
        for j in range(k + 1):
            r = j / k
            for i in range(n + 1):
                a = -PI * .82 + 2 * PI * .82 * i / n; z, y = 1.55 * r * math.sin(a), cy + 1.42 * r * math.cos(a); P.append((q * .95 * math.sqrt(max(0, 1 - r * r)) + (.02 if flip else .07), max(0, y), z))
        F = [[j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1] for j in range(k) for i in range(n)]
        g.add(P, [f[::-1] for f in F] if flip else F, [m(j, i) for j in range(k) for i in range(n)])
    sheet(1, lambda j, i: 'trap_l' if j == k - 1 else 'trap', False); sheet(.86, lambda j, i: 'trap_d' if (i + j) % 3 == 0 and j < 4 else 'trap_in', True)
    for i in range(9): a = -1.9 + 3.8 * i / 8; z, y = 1.5 * math.sin(a), cy + 1.38 * math.cos(a); cone(g, (.05, y, z), (-.3, y + .42 * math.cos(a) + .1, z + .42 * math.sin(a)), .1, 'trap_l')
    return g
def monkey():
    """바나나를 받고 구하러 오는 원숭이: 한 팔은 위로 덩굴을, 한 팔은 아래로 사람을 잡는다 (발끝이 y = 0, 앞이 +z)"""
    g = Geo(); ball(g, (0, .5, 0), .27, .34, .23, lambda j: 'mk', 10, 7); ball(g, (0, .47, .09), .19, .25, .17, lambda j: 'mk_f', 9, 6)
    ball(g, (0, 1.02, .03), .3, .27, .27, lambda j: 'mk', 12, 7); ball(g, (0, .94, .2), .19, .14, .13, lambda j: 'mk_f', 9, 5)
    for q in (-1, 1):
        ball(g, (q * .3, 1.03, 0), .1, .12, .05, lambda j: 'mk_f', 7, 5); ball(g, (q * .1, 1.09, .2), .1, .11, .09, lambda j: 'mk_f', 7, 5); ball(g, (q * .1, 1.09, .285), .035, .05, .025, lambda j: 'dark', 6, 4)
        cone(g, (q * .14, .3, .02), (q * .24, .02, .1), .1, 'mk_d'); ball(g, (q * .24, .04, .13), .08, .06, .12, lambda j: 'mk_f', 6, 4)
    for a, b in (((.2, .72, 0), (.16, 1.72, 0)), ((-.2, .68, .04), (-.2, -.02, .16))): stick(g, a, b, .075, .06, 'mk'); ball(g, b, .085, .085, .085, lambda j: 'mk_f', 7, 5)
    P = [(0, .3, -.2), (0, .2, -.45), (0, .35, -.65), (0, .62, -.68), (0, .74, -.55)]
    for a, b in zip(P, P[1:]): stick(g, a, b, .045, .04, 'mk_d')
    return g
def stick(g, a, b, r0, r1, m, n=6):
    """a 에서 b 로 가는 굵기 있는 막대"""
    d = [q - p for p, q in zip(a, b)]; l = math.sqrt(sum(v * v for v in d)); d = [v / l for v in d]; u = (1, 0, 0) if abs(d[0]) < .8 else (0, 1, 0)
    e = (d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]); k = math.sqrt(sum(v * v for v in e)); e = [v / k for v in e]; h = (d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0])
    P = [tuple(o[j] + r * (math.cos(2 * PI * i / n) * e[j] + math.sin(2 * PI * i / n) * h[j]) for j in range(3)) for o, r in ((a, r0), (b, r1)) for i in range(n)]
    g.add(P, [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)], [m] * n)
def macaw():
    """구조하러 오는 커다란 앵무새의 몸 (앞이 +z, 몸 가운데가 원점, 길이 약 6). 날개는 따로"""
    g = Geo(); ball(g, (0, 0, 0), .82, .8, 1.55, lambda j: 'mc_d' if j < 2 else 'mc', 14, 8); ball(g, (0, .5, 1.45), .66, .66, .7, lambda j: 'mc', 14, 8)
    for q in (-1, 1):
        ball(g, (q * .36, .5, 1.78), .32, .36, .3, lambda j: 'mc_w', 9, 6); ball(g, (q * .5, .64, 1.92), .14, .15, .12, lambda j: 'mc_k', 8, 5); ball(g, (q * .55, .69, 2.01), .045, .045, .04, lambda j: 'mc_w', 6, 4)
        limb(g, [(q * .3, -.62, -.1), (q * .32, -1.05, .05)], [.1, .08], 6, 'mc_k')
        for k in (-1, 0, 1): cone(g, (q * .32 + k * .06, -1.05, .05), (q * .32 + k * .16, -1.16, .38), .06, 'mc_k')
    limb(g, [(0, .56, 1.98), (0, .5, 2.4), (0, .2, 2.62), (0, -.04, 2.58)], [.33, .27, .14, .02], 9, 'mc_w'); limb(g, [(0, .2, 1.98), (0, .1, 2.24), (0, .08, 2.4)], [.2, .14, .03], 7, 'mc_k')
    for i, (x, l, m) in enumerate(((0, 3.3, 'mc'), (-.2, 2.9, 'mc_b'), (.2, 2.9, 'mc_b'), (-.38, 2.3, 'mc_y'), (.38, 2.3, 'mc_y'))): cbox(g, (x * 1.15, .02 - i * .03, -1.15 - l / 2), (.3, .07, l), .03, m)
    return g
def macaw_wing():
    """앵무새 날개 한 쪽: 어깨가 원점, +x 로 편다. 빨강, 노랑, 파랑 깃털"""
    g = Geo(); cbox(g, (.95, 0, .28), (1.9, .16, .62), .06, 'mc'); cbox(g, (2.45, 0, .2), (1.2, .12, .46), .05, 'mc')
    for i in range(6): cbox(g, (.28 + i * .32, -.03, -.28), (.3, .07, .7), .025, 'mc_y')
    for i in range(6): cbox(g, (.3 + i * .32, -.06, -.85 - .02 * i), (.29, .06, .75), .025, 'mc_b')
    for i in range(6): t = Geo(); cbox(t, (0, 0, -.75), (.29, .06, 1.6 - i * .05), .025, 'mc_bd' if i % 2 else 'mc_b'); put(g, t, -.12 - i * .2, (2.15 + i * .17, -.03, .05 + i * .035))
    return g
def trap_base():
    """파리지옥 둘레의 잎 (바닥이 y = 0)"""
    g = Geo()
    for i in range(7): a = 2 * PI * i / 7 + .3; leafblade(g, arc(a, 2.3, .55, .45, 5, .05), .42, 'palm' if i % 2 else 'trap', 'trap_l')
    return g

for n, f in (('trunk0', lambda: trunk(True)), ('trunk', trunk), ('deck', deck), ('plank', plank), ('stump', stump), ('bseg', bseg), ('brope', brope)): make(n, *f(), 38)
for n, f in (('upper', upper), ('root', root), ('canopy0', lambda: canopy(0)), ('canopy1', lambda: canopy(1)), ('door', door), ('window', window), ('vine', vine), ('bpost', bpost), ('temple', temple), ('idol', idol), ('fallen', fallen), ('stepstone', stepstone), ('lily', lily), ('fern', fern), ('bigleaf', bigleaf),
             ('flower', flower), ('palm0', lambda: palm(0)), ('palm1', lambda: palm(1)), ('tree', tree), ('giant0', lambda: giant(0)), ('giant1', lambda: giant(1)), ('bush', bush), ('cliff', cliff), ('fall', fall), ('snake0', lambda: snake_seg(0)), ('snake1', lambda: snake_seg(1)), ('snake2', lambda: snake_seg(2)), ('snake_head', snake_head), ('snake_jaw', snake_jaw), ('frog', frog), ('piranha', piranha), ('ant', ant), ('boulder', boulder), ('trap_half', trap_half), ('trap_base', trap_base), ('monkey', monkey), ('macaw', macaw), ('macaw_wing', macaw_wing)): make(n, f(), None, 45)
export()
