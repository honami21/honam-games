# -*- coding: utf-8 -*-
"""비행선 14종. 가운데가 0, 앞은 +z. 카메라가 위에서 비스듬히 보므로 윗면이 가장 잘 보인다.

이름 'ship_<글자>', 도는 조각은 'ship_<글자>~번호' (프로펠러·고리). 크기와 높이는 blend.js 의 SHIPS.
"""
from parts import *

def saucer(g, R, h, top, mid, bot, n=22, glow='glow_cyan'):
    prof(g, [(R * .30, -h), (R * .62, -h * .8), (R * .94, -h * .22), (R, 0), (R * .94, h * .20), (R * .60, h * .52), (R * .46, h * .58)], n, [bot, bot, mid, mid, top, top]); under(g, R * .30, -h, n, glow)
def loftz(g, secs, n, mats, e=2.6, back='steel'):
    """+z 로 뻗은 둥근 몸통. secs: (z, 가운데 높이, 반높이, 반너비). mats(몇째 마디, 둘레 번호): 0 이 꼭대기"""
    i0 = len(g.v); loft(g, secs, n, mats, e); g.poly([g.v[i0 + i] for i in reversed(range(n))], back); xf(g, i0, lambda x, y, z: (-z, y, x))
def glass(g, c, rx, ry_, rz, n=14, k=8, lo='1D5FB8', hi='D9F6FF'):
    """유리 덮개: 아래가 짙고 위가 하늘빛"""
    a, b = lin(lo), lin(hi); i0 = len(g.v); ball(g, c, rx, ry_, rz, 'lit', n, k)
    for i in range(i0, len(g.v)): t = smooth(((g.v[i][1] - c[1]) / ry_ - .05) * 1.05); g.c[i] = [lerp(p, q, t) for p, q in zip(a, b)]
def tri(g, pts, m, want=(0, 1, 0)):
    a, b, c = (Vector(p) for p in pts[:3]); g.poly(pts if (b - a).cross(c - a).dot(Vector(want)) > 0 else pts[::-1], m)
def propeller(r, n=3, m='deep', w=.09, pitch=.05, hub='gold'):
    q = Geo()
    for k in range(n):
        a = TAU * k / n; c, s = math.cos(a), math.sin(a); f = lambda d, e, y: (d * s + e * c, y, d * c - e * s); P = [f(.02, -w * .5, pitch * .5), f(r, -w, pitch), f(r, w, -pitch), f(.02, w * .5, -pitch * .5)]; tri(q, P, m); q.poly([(x, y - .004, z) for x, y, z in (q.v[i] for i in reversed(q.f[-1]))], m)
    ball(q, (0, .01, 0), .055, .055, .055, hub, 8, 4); return q
def jet(g, x, y, z, r, L=.4, m='steel'):
    """뒤로 뿜는 엔진"""
    part(g, lambda: prof(g, [(r * .62, -.02), (r, .05), (r * 1.08, L * .5), (r * .7, L)], 10, ['glow_warm', m, m]), along(x, y, z)); g.poly([(x + r * .62 * math.sin(TAU * i / 10), y + r * .62 * math.cos(TAU * i / 10), z - .02) for i in range(10)], 'glow_warm')

def ship_n():
    """정찰선: 빨간 접시"""
    g = Geo(); saucer(g, .80, .34, 'red', 'hull', 'steel')
    around(6, lambda k, a: part(g, lambda: cbox(g, (0, .155, .56), (.20, .05, .24), .02, 'hull'), ry(a)), PI / 6)
    torus(g, .40, .05, 'navy', 18, 6, .20); glass(g, (0, .20, 0), .36, .36, .36); eye(g, (0, .10, .60), .16, up_=.75)
    limb(g, [(0, .5, -.1), (0, .72, -.18)], [.025, .02], 5, 'steel'); ball(g, (0, .77, -.19), .07, .07, .07, 'glow_red', 8, 5)
    q = Geo(); around(8, lambda k, a: ball(q, (.79 * math.sin(a), .02, .79 * math.cos(a)), .07, .07, .07, 'glow_warm', 7, 4)); return g, [(q, (0, 0, 0), (0, 1, 0, 1.4))]
def ship_s(scale=1.):
    """소형선: 청록 알 모양에 작은 프로펠러 둘"""
    g = Geo(); ball(g, (0, .02, 0), .40, .34, .42, lambda j: 'steel' if j < 3 else 'teal', 14, 8); torus(g, .405, .035, 'hull', 16, 5, .0); eye(g, (0, .12, .30), .15, 'glow_warm', .6)
    cbox(g, (0, .33, -.10), (.10, .10, .30), .03, 'hull'); Q = []
    for s in (-1, 1): limb(g, [(s * .34, .06, 0), (s * .58, .16, -.06)], [.06, .05], 6, 'steel'); torus(g, .19, .04, 'hull', 14, 5, .20, (s * .64, -.06)); q = propeller(.17, 3, 'deep', .05, .03); xf(q, 0, lambda x, y, z: (x + s * .64, y + .20, z - .06)); Q.append((q, (s * .64, .20, -.06), (0, 1, 0, s * 17.)))
    return g, Q
def dart(g):
    """쾌속선 몸통: 보라 화살"""
    loftz(g, [(-.72, 0, .10, .14), (-.55, .02, .20, .26), (-.1, .03, .22, .30), (.35, 0, .14, .20), (.86, -.02, .03, .05)], 12, lambda j, i: 'hull' if i in (0, 11) else 'purple')
    for s in (-1, 1):
        P = [(s * x, z) for x, z in [(.18, .30), (.86, -.62), (.84, -.80), (.18, -.48)]]; P = P if s > 0 else P[::-1]; A, B = [(x, -.03, z) for x, z in P], [(x, .06, z) for x, z in P]; g.strip(A, B, 'hull'); g.poly(B, 'purple'); g.poly(A[::-1], 'steel')
        P = [(s * x, z) for x, z in [(.50, -.16), (.86, -.62), (.84, -.80), (.66, -.66)]]; P = P if s > 0 else P[::-1]; g.poly([(x, .066, z) for x, z in P], 'magenta')
def ship_r():
    g = Geo(); dart(g); g.poly([(.1 * math.sin(TAU * i / 8), .1 * math.cos(TAU * i / 8), -.73) for i in range(8)], 'glow_warm')
    for s in (-1, 1): jet(g, s * .42, .05, -.84, .13, .46)
    glass(g, (0, .14, .12), .15, .15, .30, 12, 6); part(g, lambda: extr(g, [(0, 0), (.42, 0), (.06, .36), (-.06, .36)], .05, 'magenta', 'purple', (0, .2, 0)), tf((0, 0, -.24), ry=HP)); return g, []
def ship_p():
    """장갑선: 갑옷을 겹겹이 두른 딱정벌레"""
    g = Geo(); cbox(g, (0, -.04, 0), (1.10, .40, 1.62), .14, 'navy')
    for i, (z, w, y) in enumerate(((.66, .56, .06), (.24, .70, .12), (-.20, .72, .12), (-.62, .62, .06))):
        m = 'orange' if i % 2 == 0 else 'hull'; loftz(g, [(z - .22, y, .20, w * .90), (z - .16, y + .02, .28, w), (z + .12, y + .02, .28, w), (z + .19, y - .02, .20, w * .92)], 16, lambda j, k: m if k < 5 or k > 10 else 'steel', 3.4, 'steel')
        cbox(g, (0, y + .31, z - .02), (.30, .08, .22), .03, 'gold' if i % 2 else 'steel')
    for s in (-1, 1):
        cbox(g, (s * .78, -.12, 0), (.24, .34, 1.40), .10, 'steel')
        for z in (-.48, 0, .48): ball(g, (s * .90, -.07, z), .08, .08, .08, 'gold', 8, 4)
        spike(g, (s * .36, .06, .84), (s * .20, .10, 1.28), .13, 'hull', bend=(s * .10, 0, 0))
    eye(g, (0, .10, .86), .16, up_=.75); cbox(g, (0, -.27, 0), (.7, .08, 1.0), .03, 'glow_cyan'); return g, []
def ship_f():
    """고공선: 프로펠러 넷"""
    g = Geo(); saucer(g, .62, .30, 'blue', 'hull', 'steel', 18); torus(g, .33, .045, 'navy', 16, 5, .17); glass(g, (0, .16, 0), .29, .29, .29, 14, 7); eye(g, (0, .08, .46), .13, 'glow_warm', .5); Q = []
    for k in range(4):
        a = TAU * (k + .5) / 4; x, z = .94 * math.sin(a), .94 * math.cos(a); bars(g, (x * .5, .04, z * .5), (x * .82, .12, z * .82), .11, 'hull', .07); torus(g, .30, .045, 'hull' if k in (1, 2) else 'blue', 16, 5, .14, (x, z)); rod(g, (x, .02, z), (x, .14, z), .05, 'steel'); q = propeller(.28, 2, 'deep', .055, .03); xf(q, 0, lambda X, Y, Z: (X + x, Y + .15, Z + z)); Q.append((q, (x, .15, z), (0, 1, 0, 21. * (-1) ** k)))
    return g, Q
def shell(g, c, r, d, ang, m, inner='steel', n=16, k=5, th=.09):
    """공을 덮는 껍데기: d 쪽으로 ang 만큼 벌어진 조각"""
    c, d = Vector(c), Vector(d).normalized(); u = Vector((0, 1, 0)).cross(d).normalized(); w = d.cross(u)
    R = lambda q, t: [tuple(c + d * q * math.cos(t) + (u * math.cos(a) + w * math.sin(a)) * q * math.sin(t)) for a in (TAU * i / n for i in range(n))]; T = [ang * (k - j) / k for j in range(k)]; q = r * (1 - th / r)
    for t0, t1 in zip(T, T[1:]): g.strip(R(r, t0), R(r, t1), m); g.strip(R(q, t1), R(q, t0), inner)
    top = R(r, T[-1]); o = tuple(c + d * r); g.add(top + [o], [[i, (i + 1) % n, n] for i in range(n)], m); g.strip(R(q, ang), R(r, ang), 'hull')
def ship_d():
    """분열선: 소형선 둘을 주황 껍데기가 감싸고, 가운데 금이 빛난다"""
    g = Geo(); cbox(g, (0, .06, -.02), (.12, .50, .98), .05, 'glow_warm'); cbox(g, (0, -.24, -.04), (1.15, .16, .84), .07, 'navy')
    for s in (-1, 1):
        ball(g, (s * .45, .10, .02), .38, .36, .40, 'teal', 16, 9); eye(g, (s * .43, .24, .31), .14, 'glow_warm', .75); shell(g, (s * .47, .08, .0), .49, (s * .72, .42, -.62), 1.16, 'orange')
        jet(g, s * .40, -.02, -.72, .13, .30); ball(g, (s * .86, .36, -.18), .07, .07, .07, 'gold', 8, 4)
    for z in (-.34, .02, .38): cbox(g, (0, .32, z), (.24, .08, .10), .03, 'gold')
    return g, []
def ship_m():
    """수리선: 하얀 몸에 초록 십자"""
    g = Geo(); loftz(g, [(-.78, .0, .16, .26), (-.62, .02, .32, .46), (-.1, .04, .36, .56), (.42, .02, .32, .48), (.74, -.02, .16, .24)], 16, lambda j, i: 'steel' if 5 <= i <= 10 else 'white' if j != 1 else 'white', 3.2)
    cbox(g, (0, .38, -.08), (.74, .08, .74), .03, 'hull2'); cbox(g, (0, .43, -.08), (.60, .06, .20), .02, 'glow_green'); cbox(g, (0, .43, -.08), (.20, .06, .60), .02, 'glow_green'); glass(g, (0, .16, .50), .26, .20, .24, 12, 6)
    for s in (-1, 1):
        cbox(g, (s * .60, -.02, -.10), (.18, .26, .86), .07, 'teal'); jet(g, s * .60, -.02, -.60, .11, .24)
        limb(g, [(s * .60, .04, .30), (s * .88, .10, .56), (s * .70, .06, .92)], [.07, .06, .05], 7, 'steel'); ball(g, (s * .88, .10, .56), .085, .085, .085, 'gold', 8, 5); ball(g, (s * .68, .06, .98), .10, .10, .10, 'glow_green', 8, 5)
    q = Geo(); torus(q, .98, .035, 'glow_green', 28, 5, -.14); around(4, lambda k, a: ball(q, (.98 * math.sin(a), -.14, .98 * math.cos(a)), .08, .08, .08, 'white', 8, 5)); return g, [(q, (0, 0, 0), (0, 1, 0, 1.6))]
def ship_c():
    """잠복선: 모래빛 가오리"""
    g = Geo(); N_, T_ = (0, .04, 1.02), (0, .06, -.80); R1, R2 = (0, .38, .22), (0, .30, -.38); D = (0, -.16, 0)
    for s in (-1, 1):
        h, f, w, r = (s * .30, .10, .66), (s * .74, .10, .34), (s * 1.24, .03, -.34), (s * .52, .06, -.58); mid = (s * .42, .24, .10)
        for P, m in (((N_, h, R1), 'sand'), ((h, f, mid), 'sand2'), ((h, mid, R1), 'strata3'), ((f, w, mid), 'sand'), ((w, r, mid), 'strata2'), ((mid, r, R2), 'sand2'), ((mid, R2, R1), 'sand'), ((r, T_, R2), 'strata2')): tri(g, P, m)
        for P in ((N_, h, D), (h, f, D), (f, w, D), (w, r, D), (r, T_, D)): tri(g, P, 'brown', (0, -1, 0))
        ball(g, (s * .20, .22, .60), .09, .08, .09, 'glow_orange', 8, 5)
        tri(g, ((s * .78, .115, .02), (s * 1.16, .045, -.32), (s * .74, .09, -.36)), 'strata'); tri(g, ((s * .46, .215, -.16), (s * .60, .15, -.42), (s * .34, .20, -.42)), 'strata')
    for z, r in ((.30, .10), (.02, .11), (-.28, .09)): part(g, lambda: prof(g, [(r, 0), (r * .3, .16), (.01, .20)], 5, ['strata', 'strata']), tf((0, .30 if z else .33, z), rx=-.35))
    limb(g, [(0, .08, -.74), (0, .12, -1.10), (0, .26, -1.44)], [.10, .065, .04], 6, 'strata2'); spike(g, (0, .26, -1.42), (0, .52, -1.66), .075, 'strata', 6); return g, []
def ship_z():
    """방패선: 육각 몸통과 방패 날개 셋 (둥근 방패는 blend.js 가 씌운다)"""
    g = Geo(); prof(g, [(.22, -.30), (.52, -.22), (.68, -.02), (.62, .10), (.36, .24), (.30, .26)], 6, ['steel', 'navy', 'hull', 'hull', 'navy'], PI / 6); under(g, .22, -.30, 6, 'glow_cyan'); torus(g, .33, .045, 'gold', 18, 5, .26); glass(g, (0, .24, 0), .28, .26, .28, 14, 7, '0E7FA8', 'E6FFFF')
    for k in range(3):
        def fin():
            P = [(r * math.sin(b), r * math.cos(b)) for r, b in ((.80, -.42), (.86, -.2), (.88, 0), (.86, .2), (.80, .42))]; Q = [(r * math.sin(b), r * math.cos(b)) for r, b in ((.66, .38), (.72, .18), (.74, 0), (.72, -.18), (.66, -.38))]; O = P + Q
            A, B_ = [(x, -.16, z) for x, z in O], [(x * .92, .30, z * .92) for x, z in O]; g.strip(A[::-1], B_[::-1], 'blue') if False else g.strip(A, B_, 'blue')
            for i in range(4): g.poly([B_[i], B_[i + 1], B_[8 - i], B_[9 - i]], 'glow_cyan'); g.poly([A[9 - i], A[8 - i], A[i + 1], A[i]], 'steel')
            bars(g, (0, .02, .50), (0, .06, .76), .14, 'steel', .10)
        part(g, fin, ry(TAU * k / 3))
    eye(g, (0, .06, .56), .12, 'glow_cyan', .6); return g, []
def ship_t():
    """수송선: 등에 쾌속선 셋을 싣고 간다"""
    g = Geo(); loftz(g, [(-1.24, .0, .20, .36), (-1.06, .0, .34, .56), (-.2, .0, .36, .62), (.62, .0, .34, .58), (1.04, -.06, .22, .40), (1.24, -.10, .10, .20)], 16, lambda j, i: 'steel' if 5 <= i <= 10 else 'orange' if j in (0, 3) else 'hull' if j < 3 else 'hull2', 4.)
    cbox(g, (0, .36, -.18), (.86, .10, 1.90), .04, 'navy'); glass(g, (0, .16, .90), .30, .24, .26, 12, 6); eye(g, (0, -.02, 1.22), .10, up_=.4)
    for i, z in enumerate((.44, -.18, -.80)):
        part(g, lambda: dart(g), tf((0, .56, z), s=(.56, .56, .46), ry=0.))
        for s in (-1, 1): cbox(g, (s * .30, .46, z - .02), (.09, .16, .20), .03, 'gold')
    for s in (-1, 1):
        for z in (-.62, .06): cbox(g, (s * .66, -.02, z), (.22, .38, .56), .06, 'orange' if z > 0 else 'purple'); cbox(g, (s * .775, -.02, z), (.03, .22, .30), .01, 'hull')
        jet(g, s * .34, .0, -1.34, .17, .34)
    return g, []

# ---------- 보스 (반지름 약 2.2) ----------
def ship_b():
    """모선"""
    g = Geo(); n = 28
    prof(g, [(.70, -.95), (1.10, -.80), (1.75, -.40), (2.15, -.10), (2.20, .02), (2.12, .16), (1.60, .38), (1.42, .40), (1.36, .66), (1.05, .84), (.92, .86)], n, ['navy', 'steel', 'plum', 'hull', 'hull', 'purple', 'deep', 'hull2', 'purple', 'navy']); under(g, .70, -.95, n, 'glow_cyan')
    glass(g, (0, .86, 0), .74, .62, .74, 20, 9); torus(g, .78, .08, 'gold', 24, 6, .90)
    around(6, lambda k, a: part(g, lambda: (cbox(g, (0, .24, 1.80), (.50, .34, .66), .10, 'gold'), cbox(g, (0, .40, 1.62), (.30, .16, .40), .05, 'navy')), ry(a)), TAU / 12)
    around(6, lambda k, a: part(g, lambda: cbox(g, (0, .58, 1.22), (.36, .07, .40), .02, 'glow_violet'), ry(a)) if k else None)
    eye(g, (0, .42, 1.66), .36, up_=.7)
    for s in (-1, 1): barrel(g, s * .78, .12, 1.74, .80, .12, 'steel', 'glow_red'); limb(g, [(s * .5, 1.2, -.3), (s * .8, 1.75, -.5)], [.06, .035], 6, 'steel'); ball(g, (s * .82, 1.8, -.51), .11, .11, .11, 'glow_red', 8, 5)
    q = Geo(); around(14, lambda k, a: ball(q, (2.18 * math.sin(a), .03, 2.18 * math.cos(a)), .10, .10, .10, 'glow_warm', 7, 4)); return g, [(q, (0, 0, 0), (0, 1, 0, .7))]
def ship_q():
    """여왕선: 알집 여섯에 소형선을 품고, 금관을 썼다"""
    g = Geo(); n = 24; prof(g, [(.60, -.90), (1.10, -.74), (1.60, -.36), (1.74, -.05), (1.60, .22), (1.20, .46), (1.02, .50)], n, ['navy', 'plum', 'magenta', 'pink', 'pink', 'navy']); under(g, .60, -.90, n, 'glow_pink')
    def lobe(k, a):
        def f():
            ball(g, (0, -.06, 1.72), .62, .46, .58, lambda j: 'plum' if j < 3 else 'magenta', 14, 8); torus(g, .40, .075, 'gold', 16, 6, .32, (0, 1.74)); ball(g, (0, .30, 1.74), .35, .33, .35, 'teal', 12, 7); eye(g, (0, .46, 1.96), .12, 'glow_warm', .75)
        part(g, f, ry(a))
    around(6, lobe, PI / 6)
    prof(g, [(1.04, .48), (1.0, .72), (.92, .78)], n, ['hull', 'hull']); ball(g, (0, .74, 0), .88, .62, .88, lambda j: 'magenta' if j < 7 else 'pink', 20, 10)
    for s in (-1, 1): eye(g, (s * .36, .96, .70), .22, 'glow_warm', .7); limb(g, [(s * .30, 1.20, -.30), (s * .66, 1.66, -.52), (s * .96, 1.72, -.36)], [.06, .05, .04], 6, 'plum'); ball(g, (s * 1.0, 1.73, -.32), .12, .12, .12, 'glow_pink', 8, 5)
    prof(g, [(.52, 1.18), (.56, 1.24), (.56, 1.38), (.50, 1.38)], 18, ['gold', 'gold', 'gold'], cap=False); around(6, lambda k, a: part(g, lambda: (extr(g, [(-.17, 0), (.17, 0), (0, .42)], .09, 'gold', 'gold', (0, 1.36, .53)), ball(g, (0, 1.82, .53), .085, .085, .085, 'glow_pink', 8, 5)), ry(a))); ball(g, (0, 1.30, 0), .48, .20, .48, 'red', 14, 6)
    q = Geo(); around(12, lambda k, a: ball(q, (1.36 * math.sin(a), .40, 1.36 * math.cos(a)), .075, .075, .075, 'glow_pink', 7, 4)); return g, [(q, (0, 0, 0), (0, 1, 0, .8))]
def ship_w():
    """폭풍선: 가운데에 커다란 바람개비, 둘레에 톱니 고리"""
    g = Geo(); n = 28; prof(g, [(.70, -.90), (1.20, -.72), (1.78, -.34), (1.96, -.06), (1.90, .22), (1.56, .52), (1.40, .56), (1.36, .40), (1.30, .16)], n, ['brown', 'strata', 'brown', 'orange', 'sand', 'gold', 'deep', 'deep']); under(g, .70, -.90, n, 'glow_orange')
    prof(g, [(.30, .16), (.30, .62), (.22, .72)], 14, ['steel', 'gold']); ball(g, (0, .72, 0), .22, .16, .22, 'glow_orange', 12, 6)
    def vent(k, a):
        if k == 0: return
        part(g, lambda: (cbox(g, (0, .30, 1.72), (.62, .40, .52), .10, 'strata'), cbox(g, (0, .34, 1.99), (.44, .22, .06), .02, 'glow_orange'), cbox(g, (0, .52, 1.70), (.40, .08, .30), .02, 'hull')), ry(a))
    around(6, vent); eye(g, (0, .36, 1.74), .34, up_=.7)
    for s in (-1, 1): spike(g, (s * .52, .40, 1.66), (s * .95, .62, 2.42), .17, 'hull', bend=(s * .16, .02, 0)); spike(g, (s * 1.2, .30, -1.42), (s * 1.62, .60, -2.1), .16, 'hull')
    f = Geo()
    for k in range(7):
        a = TAU * k / 7; c, s = math.cos(a), math.sin(a); P = lambda d, e, y: (d * s + e * c, y, d * c - e * s); A = [P(.28, -.10, .52), P(1.24, -.34, .60), P(1.28, .10, .38), P(.28, .12, .30)]; tri(f, A, 'hull' if k % 2 else 'sand'); f.poly([(x, y - .03, z) for x, y, z in (f.v[i] for i in reversed(f.f[-1]))], 'steel')
    t = Geo(); m = 18; torus(t, 2.02, .07, 'steel', 30, 6, .04)
    for k in range(m): a = TAU * k / m; part(t, lambda: (tri(t, ((-.17, .06, 2.05), (.17, .06, 2.05), (.16, .06, 2.36)), 'hull2'), tri(t, ((-.17, .0, 2.05), (.17, .0, 2.05), (.16, .06, 2.36)), 'steel', (0, -1, 0)), t.poly([(-.17, .0, 2.05), (.16, .06, 2.36), (-.17, .06, 2.05)][::-1], 'steel')), ry(a))
    return g, [(f, (0, 0, 0), (0, 1, 0, 6.5)), (t, (0, 0, 0), (0, 1, 0, -1.5))]
def ship_x():
    """사령선: 길쭉한 남빛 전함"""
    g = Geo(); top = lambda j, i: 'plum' if 6 <= i <= 12 else 'gold' if j == 4 else 'hull' if i in (0, 17) else 'purple' if j % 2 else 'plum'
    loftz(g, [(-2.30, .02, .42, .84), (-2.05, .04, .62, 1.14), (-.90, .06, .70, 1.34), (.60, .02, .58, 1.08), (1.70, -.08, .36, .60), (2.62, -.16, .10, .16)], 18, top, 3.); cbox(g, (0, -.62, -.6), (1.1, .14, 2.2), .05, 'glow_violet')
    for s in (-1, 1):                                                                                # 날개와 격납고
        P = [(s * x, z) for x, z in [(1.0, .50), (2.16, -1.10), (2.20, -2.10), (1.0, -1.70)]]; P = P if s > 0 else P[::-1]; A, B_ = [(x, -.10, z) for x, z in P], [(x * .97, .16, z) for x, z in P]; g.strip(A, B_, 'hull'); g.poly(B_, 'purple'); g.poly(A[::-1], 'deep')
        P = [(s * x, z) for x, z in [(1.42, -.30), (2.02, -1.12), (2.05, -1.60), (1.42, -1.20)]]; P = P if s > 0 else P[::-1]; g.poly([(x, .175, z) for x, z in P], 'hull')
        part(g, lambda: extr(g, [(-.42, 0), (.50, 0), (.02, .92), (-.34, .92)], .10, 'plum', 'hull', (0, 0, 0)), tf((s * 2.04, .10, -1.62), ry=HP)); ball(g, (s * 2.04, 1.04, -1.46), .09, .09, .09, 'glow_red', 8, 5)
        for z in (-.62, .20): cbox(g, (s * 1.16, .16, z), (.42, .44, .62), .08, 'navy'); cbox(g, (s * 1.38, .16, z), (.04, .28, .44), .01, 'glow_violet')
        jet(g, s * .42, .08, -2.52, .30, .50); jet(g, s * 1.0, .02, -2.32, .20, .42)
        part(g, lambda: (prof(g, [(.22, 0), (.22, .12), (.15, .20)], 10, ['navy', 'steel']), rod(g, (-.07, .13, .05), (-.07, .15, .52), .05, 'hull2'), rod(g, (.07, .13, .05), (.07, .15, .52), .05, 'hull2')), tf((s * .50, .56, .72)))
    cbox(g, (0, .78, -1.0), (1.10, .34, 1.40), .12, 'hull'); cbox(g, (0, 1.06, -1.10), (.82, .30, .94), .10, 'purple'); cbox(g, (0, 1.32, -1.14), (.60, .28, .56), .09, 'hull'); cbox(g, (0, 1.34, -.88), (.48, .14, .08), .02, 'glow_cyan'); cbox(g, (0, .82, -.30), (.70, .16, .06), .02, 'glow_cyan')
    rod(g, (0, 1.44, -1.24), (0, 1.98, -1.30), .04, 'steel'); cbox(g, (0, 1.80, -1.28), (.50, .05, .05), .01, 'steel'); ball(g, (0, 2.02, -1.30), .08, .08, .08, 'glow_red', 8, 5)
    eye(g, (0, .40, 1.30), .26, 'glow_violet', .9)
    for z in (.10, .56): cbox(g, (0, .66 - .12 * (z > .3), z), (.52, .08, .30), .03, 'gold')
    q = Geo(); dish(q, (0, 0, 0), .34, .5); xf(q, 0, lambda x, y, z: (x, y + 1.50, z - 1.62)); return g, [(q, (0, 1.50, -1.62), (0, 1, 0, 1.2))]
def dish(g, c, r, tilt, rim='purple'):
    def b(): prof(g, [(r * .12, 0), (r * .62, r * .12), (r * .95, r * .42), (r, r * .58), (r * .90, r * .56), (r * .55, r * .26), (r * .06, r * .16)], 14, ['hull2', 'hull2', 'hull2', rim, 'hull', 'hull']); rod(g, (0, r * .14, 0), (0, r * .72, 0), r * .04, 'steel', 5)
    part(g, b, tf(c, rx=-tilt))

def build(pack='units'):
    for k in 'nsrpfdmcztbqwx':
        g, Q = globals()['ship_' + k](); put(pack, 'ship_' + k, g, 1.2 if k in 'bqwx' else .7, .55)
        for i, (q, at, sp) in enumerate(Q): put(pack, f'ship_{k}~{i}', q, 0, at=at, spin=sp)
