"""도트 검사와 도깨비의 몸과 자세. 움직임 숫자는 복셀 예시(rpg3d/voxel/index.html)와 같은 규칙: 팔다리 x 가 음수면 앞으로"""
import math, numpy as np
from dot import J, Pic, D, R
JN = ['body', 'head', 'armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'kneeL', 'kneeR', 'hand']
zero = lambda: {k: [0., 0., 0.] for k in JN}
def ss(a, b, x): x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x)
def gait(P, ph, run, armed=False):
    A = 27 + 21 * run; q = ph * 2 * math.pi
    for n, o in (('L', 0), ('R', math.pi)):
        s, c = math.sin(q + o), math.cos(q + o); P['leg' + n][0] += -A * s - 9 * run; P['knee' + n][0] += 8 + (38 + 48 * run) * max(0, c) ** 1.4 + 14 * run; k = .35 if armed and n == 'R' else 1; P['arm' + n][0] += A * .9 * s * k; P['fore' + n][0] -= (14 + 62 * run + 10 * s) * k
    P['body'][0] += 3 + 11 * run; P['body'][1] -= (6 + 6 * run) * math.sin(q); P['head'][0] -= 8 * run; P['head'][1] += (6 + 6 * run) * math.sin(q)
CUT = [(.62, [[0, 0, 0, -20, 0, -30, 60, 0], [.16, 14, -10, -178, 10, -35, 20, 0], [.29, -10, 24, -62, 10, -5, 78, 0], [.42, -12, 26, -50, 10, -5, 78, 0], [.62, 0, 0, -20, 0, -30, 60, 0]]),
  (.62, [[0, 0, 0, -20, 0, -30, 60, 0], [.17, -62, 4, -84, -45, -30, 92, 0], [.31, 40, 10, -84, 30, -5, 88, 0], [.42, 55, 10, -80, 42, -5, 88, 0], [.62, 0, 0, -20, 0, -30, 60, 0]]),
  (.85, [[0, 0, 0, -20, 0, -30, 60, 0], [.17, -50, 8, -84, -40, -20, 90, 0], [.50, 30, 10, -86, 20, 0, 88, 360], [.62, 38, 10, -80, 30, -5, 88, 360], [.85, 0, 0, -20, 0, -30, 60, 360]])]
def key(K, t):
    i = 0
    while i < len(K) - 2 and t > K[i + 1][0]: i += 1
    a, b = K[i], K[i + 1]; u = ss(a[0], b[0], t); return [v + (w - v) * u for v, w in zip(a, b)]
def pose(act, u):
    """act: idle walk run cut0 cut1 cut2, u: 0~1. 자세, 망토 들림, 칼 듦, 몸 돌기, 위아래"""
    P = zero(); P['armL'][2] = 9; P['armR'][2] = -9; lift = 6; armed = False; spin = 0; dy = 0; br = math.sin(u * 2 * math.pi)
    if act == 'idle': P['body'][0] += 1.5 * br; P['armL'][0] += 3 * br - 6; P['armR'][0] -= 3 * br + 6; P['foreL'][0] -= 14; P['foreR'][0] -= 14; P['legL'][0] -= 7; P['legR'][0] += 5; P['kneeL'][0] += 7; P['kneeR'][0] += 3; dy = -.6 + .5 * br; lift = 6 + 2 * br
    if act in ('walk', 'run'): r = act == 'run'; gait(P, u, float(r)); lift = 44 if r else 17; lift += 5 * math.sin(u * 4 * math.pi); dy = (2.0 if r else .7) * abs(math.sin(u * 2 * math.pi + .6))
    if act[:3] == 'cut':
        d, K = CUT[int(act[3])]; k = key(K, u * d); armed = True; lift = 26 + max(0, k[2]) * .9
        for n, i, v in (('body', 1, k[1]), ('body', 0, k[2]), ('armR', 0, k[3]), ('armR', 1, k[4]), ('foreR', 0, k[5]), ('hand', 0, k[6]), ('armL', 0, k[3] * .8), ('armL', 1, -38 + k[4] * .5), ('foreL', 0, -22), ('head', 1, -k[1] * .7), ('legL', 0, -34), ('kneeL', 0, 34), ('legR', 0, 28), ('kneeR', 0, 14)): P[n][i] = v
        spin = k[7]; dy = -.6
    return P, lift, armed, spin, dy
LU, LL = 7.6, 7.2
def rig(P, yaw, dy, hx, sh, up, lo, top=14, sc=1):
    f = lambda n: LU * sc * math.cos(P['leg' + n][0] * D) + LL * sc * math.cos((P['leg' + n][0] + P['knee' + n][0]) * D); j = {}; root = J(R(0, yaw)); j['hips'] = root.at(0, max(f('L'), f('R')) + 1.6 + dy, 0); j['body'] = j['hips'].at(0, 1, 0, *P['body']); j['head'] = j['body'].at(0, top, 0, P['head'][0] - 9, P['head'][1], P['head'][2])
    for n, s in (('L', 1), ('R', -1)): j['leg' + n] = j['hips'].at(s * hx, 0, 0, *P['leg' + n]); j['knee' + n] = j['leg' + n].at(0, -LU * sc, 0, *P['knee' + n]); j['arm' + n] = j['body'].at(s * sh, top - 2.6, 0, *P['arm' + n]); j['fore' + n] = j['arm' + n].at(0, -up, 0, *P['fore' + n]); j['hand' + n] = j['fore' + n].at(0, -lo, 0)
    j['hand'] = j['foreR'].at(0, -lo, 0, *P['hand']); return j
def sword(p, j, g=30):
    """손잡이가 원점, 칼끝이 z"""
    p.rod(j, (0, 0, -5), (0, 0, 4), .95, .95, 'wrap', g); p.ball(j, (0, 0, -6), 1.5, 'wood', g); L = 27
    for z in np.arange(4, L, .55):
        k = min(1, (L - z) / 6); e = 2.9 * (.35 + .65 * k)
        for y in np.arange(-2.6, e + .01, .55):
            if y < -2.6 + (1 - k) * 3.4: continue
            m = 'rope' if (5.2 < z < 6.6 or 10.2 < z < 11.4) else 'wood' if y < .5 else 'steel'; n = None; fl = 3 if y > 1.8 else 2 if m == 'steel' else 1
            if m == 'wood' and -1.4 < y < -.1 and 13 < z < 23 and (z % 3.4) < 1.9: m = 'fire'
            p.ball(j, (0, y, z), .75, m, g, None if m == 'rope' else fl)
def hero(act, u, yaw):
    P, lift, armed, spin, dy = pose(act, u); p = Pic(); j = rig(P, yaw + spin, dy, 3.1, 6.3, 6, 6); B, Hd, Hp = j['body'], j['head'], j['hips']
    for n, s in (('L', 1), ('R', -1)):
        a, k = j['leg' + n], j['knee' + n]; g = 1 + (s < 0); p.rod(a, (0, 0, 0), (0, -5.5, 0), 3.6, 4.3, 'pant', g); p.ball(k, (0, 0, 0), 4.0, 'pant', g); p.rod(k, (0, -2.6, 0), (0, -3.6, 0), 2.5, 2.3, 'wrap', g); p.rod(k, (0, -5, 0), (0, -6.6, -.2), 2.5, 2.5, 'boot', g); p.rod(k, (0, -6.7, 0), (0, -7.0, 3.2), 2.2, 2.1, 'boot', g)
        a, f, hd = j['arm' + n], j['fore' + n], j['hand' + n]; g = 5 + (s < 0); p.rod(a, (0, 0, 0), (0, -5.6, 0), 2.7, 2.2, 'skin', g)
        for y, z in ((-1.2, .9), (-2.4, -.1), (-3.6, .7), (-4.6, -.2)): p.ball(a, (s * 1.7, y, z), 1.05, 'fire', g, (s * .5, .4, .5))
        p.rod(f, (0, -.6, 0), (0, -4.2, 0), 2.2, 2.0, 'wrap', g); p.ball(hd, (0, -.2, 0), 2.35, 'skin', g)
    # 몸통, 띠, 자락
    p.egg(Hp, (0, .3, 0), (6.0, 3.4, 3.4), 'navy', 0); p.egg(B, (0, 4.2, 0), (5.4, 3.5, 3.5), 'navy', 3); p.egg(B, (0, 7.6, 0), (6.2, 3.7, 3.7), 'navy', 3); p.egg(B, (0, 10, 0), (6.0, 3.3, 3.3), 'navy', 3)
    for y, m in ((.9, 'gold'), (2.4, 'navy'), (3.5, 'gold')):
        for a in np.linspace(0, 2 * math.pi, 40): p.ball(B, (math.cos(a) * 5.0, y, math.sin(a) * 3.0), 1.15, m, 4)
    sw = math.sin(u * 2 * math.pi) * (3 if act in ('walk', 'run') else 1)
    p.ball(B, (2.6, 2.2, 3.7), 1.9, 'gold', 4); q = Hp.at(2.6, 2, 3.6, -8 - lift * .3 + sw * 3, 0, 5); p.rod(q, (0, 0, 0), (0, -8.4, .3), 1.35, 1.6, 'gold', 7); q = Hp.at(4.4, 2, 3.0, -8 - lift * .3 - sw * 2, 0, 11); p.rod(q, (0, 0, 0), (0, -6.4, 0), 1.2, 1.4, 'navy', 8)
    p.rod(B, (3.2, 11.5, 2.4), (-2.6, 5.4, 3.7), .8, .8, 'wrap', 3); p.rod(B, (-2.6, 11.5, 2.4), (.2, 8.8, 3.6), .7, .7, 'wrap', 3); p.rod(B, (0, 11, 1), (0, 14, .5), 2.1, 2.1, 'skin', 3)
    # 어깨 두건과 망토
    for a in np.linspace(0, 2 * math.pi, 34, endpoint=False): c, s = math.cos(a), math.sin(a); p.ball(B, (c * 5.0, 11.8 - .9 * max(0, s) - .5 * abs(c), s * 2.9 - .4), 2.15, 'cape', 9)
    p.ball(B, (0, 10.7, 4.0), 1.5, 'horn', 10); p.rod(B, (-1, 9.6, 4.4), (-1.9, 7.2, 4.6), .7, 1.0, 'rope', 10); p.rod(B, (1, 9.6, 4.4), (1.9, 7.2, 4.6), .7, 1.0, 'rope', 10)
    n = 13; c = B.at(0, 11.4, -3.4, *[-P['body'][0] * .8, 0, 0]); ph = u * 2 * math.pi
    for i in range(n * 2 + 1):
        v = i / (n * 2); w = 5.6 + 2.8 * v; an = (lift * (.55 + .5 * v) + 4 * math.sin(ph - v * 3.2) * (lift / 30)) * D
        if i: c = J(c.r, c.q((0, -.82 * math.cos(an), -.82 * math.sin(an))))
        for x in np.linspace(-w, w, 25):
            if v > .8 and (math.sin(x * 1.55 + 1.3) * .5 + .5) * .24 + .79 < v: continue
            fold = math.sin(x * 1.05 + v * 1.2 + math.sin(ph) * .5) * (.25 + .5 * v); nz = -math.cos(x * 1.05 + v * 1.2) * .55
            p.ball(c, (x, 0, -fold - .4 + abs(x) * .12), .85, 'cape', 11, (nz - x * .05, .42 + .3 * math.sin(an), -.85))
    # 머리
    p.egg(Hd, (0, 6.3, .3), (6.1, 5.8, 5.8), 'skin', 12, 3); p.ball(Hd, (0, 3.8, 1.6), 4.5, 'skin', 12)
    for s in (1, -1): p.rod(Hd, (s * 5.4, 5.6, .2), (s * 9.6, 7.6, -.8), 1.55, .55, 'skin', 13 + s)
    for x, y, z, r in ((0, 9.0, -2.6, 6.6), (0, 6, -3.8, 6.0), (4, 9.8, -1.6, 4.2), (-4, 9.8, -1.6, 4.2), (0, 12.4, -.6, 4.2), (5.2, 5.4, -3.8, 3.4), (-5.2, 5.4, -3.8, 3.4), (3.4, 2.2, -4.4, 3.3), (-3.4, 2.2, -4.4, 3.3), (7.0, 2.4, -3.6, 2.1), (-7.0, 2.6, -3.6, 2.1), (8.2, 6.2, -3.2, 1.8), (-8.4, 6.4, -3.0, 1.8), (7.2, 10.2, -2.0, 2.3), (-7.4, 10.2, -2.0, 2.3), (5.8, 12.6, -.4, 2.3), (-5.8, 12.8, -.2, 2.4), (-3.4, 12.9, 3.0, 2.2), (.4, 13.2, 3.2, 2.3), (3.7, 12.7, 2.8, 2.2), (-5.7, 10.4, 2.9, 1.6), (5.8, 10.6, 2.7, 1.5), (-4.6, 8.6, 4.2, 1.0), (-1.4, 11.3, 5.4, 1.5), (-.3, 9.9, 6.0, .9), (2.0, 11.6, 5.2, 1.3), (3, 14.8, -1.8, 2.2), (-2.8, 15, -1.6, 2.3), (0, 13.4, -5, 3)): p.ball(Hd, (x, y, z), r, 'hair', 15)
    for s in (1, -1): p.rod(Hd, (s * 3.6, 12.6, 3.2), (s * 4.9, 15.6, 3.6), 1.55, 1.2, 'horn', 16); p.rod(Hd, (s * 4.9, 15.6, 3.6), (s * 4.3, 18.6, 3.9), 1.15, .5, 'horn', 16)
    face(p, Hd, yaw + spin + P['body'][1] + P['head'][1], act)
    sword(p, j['hand'].at(0, 0, 0, 0, 0, 180)) if armed else sword(p, back(B, lift))
    if armed: trail(p, act, u, yaw)
    p.J = j; return p
def trail(p, act, u, yaw):
    d, K = CUT[int(act[3])]; t0, t1 = (.17, .33) if d < .7 else (.19, .53); T = u * d; back = .10 if d < .7 else .2; a, b = max(t0, T - back), min(T, t1)
    if T > t1 + .08 or b - a < .01: return
    for t in np.linspace(a, b, 60 if d < .7 else 170):
        P, lift, _, spin, dy = pose(act, t / d); j = rig(P, yaw + spin, dy, 3.1, 6.3, 6, 6)['hand'].at(0, 0, 0, 0, 0, 180); f = (t - a) / (b - a)
        for z in np.arange(27 - 13 * f ** .8, 27.6, .9): p.ball(j, (0, 1, z), 1.0, 'fire', 40, 3 if z > 25 and f > .35 else 2 if z > 22 - 6 * f else 1, -2)
def back(B, lift):
    d = np.array([.62, -.78, -.03 - lift * .004]); d /= np.linalg.norm(d); y = np.cross([0, 0, -1.], d); y /= np.linalg.norm(y); m = np.stack([np.cross(y, d), y, d], 1); return J(B.r @ m, B.q((-6.2, 13.2, -7.4 - lift * .02)))
def face(p, H, yaw, act):
    a = (yaw + 180) % 360 - 180
    if abs(a) > 115: return
    LA, AM, WH, BR, SH = '2a1526', 'e08a1e', 'fff4de', '1f1a2e', 'b8674a'; q = lambda x, y, z: H.q((x, y, z)); hard = act[:3] == 'cut'
    for s in (1, -1):
        if a * s > 50: continue  # 돌아간 쪽 눈은 안 보인다
        x = s * 2.2; near = 1 if s > 0 else -1 # 눈: 위 속눈썹, 아래 노란 눈동자
        side = abs(a) > 65; o = near
        c = [(0, 0, LA), (0, 1, AM), (0, 2, 'a85a1a')] + ([] if side else [(o, 0, LA), (2 * o, 0, LA), (o, 1, WH), (o, 2, WH)]) + ([] if side else [(-o if hard else 0, -2, BR), (0, -2, BR), (o, -2 - (not hard), BR)])
        if side: c += [(1 if a > 0 else -1, 0, LA), (-1 if a > 0 else 1, 0, LA), (-1 if a > 0 else 1, 1, WH), (0, -2, BR), (1 if a > 0 else -1, -2, BR)]
        p.px.append((q(x, 6.7, 5.6), c, 5))
    d = 0 if abs(a) < 20 else (1 if a > 0 else -1); p.px.append((q(0, 2.6, 6.2), [(0, 0, '7a3438')] + ([(-1, 0, '7a3438'), (1, 0, '7a3438'), (1, 1, 'ffffff')] if d == 0 else [(-d, 0, '7a3438'), (-d, 1, 'ffffff')]), 5))
    if abs(a) < 60: p.px.append((q(0, 4.3, 6.6), [(0, 0, SH)], 5))
def gpose(act, u):
    P = zero(); a = math.sin(u * 2 * math.pi); dy = 0; P['armL'][2] = 16; P['armR'][2] = -26; P['foreL'][0] = -30
    P['body'][0] = 5 + 2 * a; P['head'][0] = -4 - 3 * a; P['armL'][0] = -12 + 8 * a; P['armR'][0] = -8 - 6 * a; P['foreR'][0] = -62; P['hand'][0] = -14; P['hand'][1] = -30; P['legL'][0] = -12; P['legR'][0] = 8; P['kneeL'][0] = 14 + 4 * a; P['kneeR'][0] = 10 + 4 * a; dy = .7 * max(0, a)
    if act == 'hit': h = 1 - u; P['body'][0] = 5 - 28 * h; P['head'][0] = -16 * h; P['armL'][0] -= 50 * h; P['armR'][0] += 30 * h; dy = 2 * math.sin(u * math.pi)
    if act == 'swing': up = ss(0, .4, u) * (1 - ss(.45, .6, u)); dn = ss(.45, .6, u) * (1 - ss(.75, 1, u)); P['body'][0] += -12 * up + 24 * dn; P['armR'][0] += -128 * up - 45 * dn; P['foreR'][0] += 48 * dn; P['armR'][2] += 18 * (up + dn); P['hand'][0] += 78 * dn; P['hand'][1] = -30 * (1 - max(up, dn))
    return P, dy
def goblin(act, u, yaw):
    P, dy = gpose(act, u); p = Pic(); j = rig(P, yaw, dy, 3.6, 7.6, 4.6, 4.6, 9, .55); B, H, Q = j['body'], j['head'], j['hips']
    for n, s in (('L', 1), ('R', -1)): g = 1 + (s < 0); p.rod(j['leg' + n], (0, 0, 0), (0, -3, 0), 3.2, 3, 'red', g); p.rod(j['knee' + n], (0, 0, 0), (0, -2, 0), 2.8, 2.4, 'red', g); p.rod(j['knee' + n], (0, -3, -.4), (0, -3.3, 3), 2.3, 2.3, 'red', g); g = 5 + (s < 0); p.rod(j['arm' + n], (0, 0, 0), (0, -4.2, 0), 3, 2.6, 'red', g); p.rod(j['fore' + n], (0, 0, 0), (0, -3.6, 0), 2.6, 2.9, 'red', g); p.ball(j['hand' + n], (0, 0, 0), 3.1, 'red', g)
    p.egg(B, (0, 4.2, .4), (7.4, 5.6, 5.6), 'red', 3); p.egg(B, (0, 7.6, 0), (7.4, 4.2, 4.2), 'red', 3)
    for y in (-2.2, -.4, 1.2):
        for i, a in enumerate(np.linspace(0, 2 * math.pi, 34, endpoint=False)): p.ball(Q, (math.cos(a) * 5.9, y - (i % 3 == 0) * .7 * (y < -2), math.sin(a) * 4.5), 1.6, 'wood' if (i * 7 + int(y * 3)) % 9 == 0 else 'fur', 4)
    p.egg(H, (0, 6.4, .6), (8.6, 6.8, 6.8), 'red', 12); p.ball(H, (3.6, 3.4, 2), 4.6, 'red', 12); p.ball(H, (-3.6, 3.4, 2), 4.6, 'red', 12); p.ball(H, (0, 5.2, 7.2), 1.9, 'red', 17)
    for s in (1, -1): p.rod(H, (s * 7.4, 6, 0), (s * 11, 8, -.6), 2, .8, 'red', 13 + s)
    for x, y, z, r in ((0, 9.6, -2.8, 7.4), (0, 6, -4.4, 7), (5, 11, -1.6, 4.6), (-5, 11, -1.6, 4.6), (7.9, 9.4, -3, 3), (-7.9, 9.4, -3, 3), (4.8, 13, 1.4, 2.7), (-4.8, 13, 1.4, 2.7), (0, 13.6, 1.4, 3.2), (6, 3.6, -4.8, 3.4), (-6, 3.6, -4.8, 3.4), (2.6, 15.4, -2, 3), (-3, 15.4, -2, 3)): p.ball(H, (x, y, z), r, 'hair', 15)
    p.rod(H, (0, 14.4, 3), (.3, 18, 3.4), 2.5, 1.9, 'horn', 16); p.rod(H, (.3, 18, 3.4), (.9, 21, 3.4), 1.7, .5, 'horn', 16)
    a = (yaw + P['head'][1] + 180) % 360 - 180
    if abs(a) < 115:
        for s in (1, -1):
            if a * s > 52: continue
            o = s; sd = abs(a) > 65; c = [(0, 0, 'fff0d0'), (0, 1, 'fff0d0')] + ([(o, 0, 'fff0d0'), (o, 1, '20151a'), (0, 1, '20151a'), (-o, 0, '3a1a20'), (0, -1, '3a1a20'), (o, -2, '3a1a20'), (2 * o, 0, 'fff0d0'), (2 * o, 1, 'fff0d0')] if not sd else [(1 if a > 0 else -1, 1, '20151a'), (0, -1, '3a1a20'), (1 if a > 0 else -1, -1, '3a1a20')]); p.px.append((H.q((s * 2.7, 7.6, 7)), c, 6))
        w = 3 if abs(a) < 30 else 2 if abs(a) < 65 else 1; m = [(i, 0, '4a1220') for i in range(-w, w + 1)] + ([(-w, -1, 'fff0d0'), (w, -1, 'fff0d0')] if abs(a) < 65 else [(0, -1, 'fff0d0')]); p.px.append((H.q((0, 1.6, 6.8)), m, 6))
    c = j['hand']; p.rod(c, (0, 0, -3), (0, 0, 6), 1.2, 1.5, 'wood', 30); p.rod(c, (0, 0, 6), (0, 0, 15), 2.4, 3.6, 'wood', 30)
    for z in (8.4, 11.4, 14.4):
        for a in range(0, 360, 60): r = 2.5 + (z - 6) * .13; p.ball(c, (math.cos((a + z * 9) * D) * r, math.sin((a + z * 9) * D) * r, z), 1.0, 'steel', 31)
    return p
