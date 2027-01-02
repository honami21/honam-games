"""전사의 그림을 복셀로 빚는다: 스킬 서른둘, 우두머리 검 둘. python3 targe.py [이름 …] → rpg3d/voxel/hunt/item/sk-*.webp, w-blade*.webp

빚는 법은 skill.py 와 같다. 이름은 tree.js 의 마디를 따른다: sk-가지, sk-가지-0~2(변형), sk-가지-l(가지 패시브), sk-가지-t(핵심).
가지마다 빛깔이 하나다: 가시 덤불의 풀빛, 원반 푸른 쇳빛, 황소 주홍, 땅울림 호박빛, 깃발 핏빛과 금."""
import sys
from spell import *
from icon import ALL as _ALL, make
THORNY = [0x2f6a12, 0x63b020, 0xb0ea4c, 0xf6ffd6]; VINE = [0x1c3812, 0x2d581a, 0x447c26, 0x66a638, 0x98d25c]; ARC = [0x1a52b0, 0x3c94ee, 0x94d4ff, 0xf4fcff]; WARS = [0x8c0e1a, 0xe02a2c, 0xff7a4e, 0xffe8c8]; FLAGS = [0x4c0a12, 0x7a1018, 0xa81a20, 0xcf2e2a, 0xee5440]
OX = [0x1e110e, 0x33201a, 0x4e3226, 0x6e4834, 0x926448]; STONES = [0x4c4a52, 0x6c6a72, 0x8f8d92, 0xb2b0b0, 0xd6d3cc]; HAIRY = [0x3a1214, 0x5c1e1e, 0x842c26, 0xae4432, 0xd4684a]; DUSK = [0x1d1a22, 0x302b36, 0x463f4c, 0x625a66, 0x847b86]
def targe(v, x, y, R, a=0., z=0., yaw=0., pitch=0., cols=WOOD, rim=IRON[1:5], studs=8, hot=None):
    """둥근 나무 방패: 널판, 쇠테와 못, 한가운데의 쇠 혹. a 눕힌 각, yaw pitch 돌리고 젖힌 각"""
    w = tilt(v, x, y, a, z, yaw, pitch); k = R / 10.4; d = np.hypot(w.X, w.Y); Z = w.Z + d * d * .11 / R; m = (d < R) & (abs(Z) < 1.35 * k + .25); dye(w, m, (cols, dict(bias=.03, blot=.18))); v.tint(m & (abs((w.X + 40 * k + 2 * k) % (4 * k) - .5) < .52), cols[:1])
    e = (d > R - 1.9 * k) & (d < R + .9) & (abs(Z) < 1.2 * k + 1.1); dye(w, e, (rim, dict(bias=.03, gloss=.35, blot=.06)))
    for i in range(studs): q = i * 2 * PI / studs + .39; dye(w, w.ell((np.cos(q) * (R - .6 * k), np.sin(q) * (R - .6 * k), 1.5 * k), (1.15 * max(k, .75),) * 3), (IRON[3:], dict(gloss=.4, blot=0)))
    dye(w, w.ell((0, 0, 1.0 * k), (3.1 * k, 3.1 * k, 3.2 * k)), (IRON[2:], dict(bias=.10, gloss=.45, blot=.04)))
    if hot: v.put(w.ell((0, 0, 3.4 * k), (1.5 * k,) * 3) & v.on, hot, .3, glow=.95)
    return w
def prong(v, x, y, a, long, r, z=0., cols=BONE[1:], tip=None, glow=0.):
    """가시 한 대: (x, y) 에서 a 쪽으로 뻗는다"""
    w = tilt(v, x, y, a - PI / 2, z); t = w.Y / long; m = (t > 0) & (t < 1) & (np.hypot(w.X, w.Z) < np.maximum(r * np.clip(1 - t, 0, 1) ** .85, .5)); dye(w, m, (cols, dict(bias=.10, blot=.04, glow=glow) if glow else dict(bias=.10, blot=.04)))
    if tip: v.put(m & (t > .68), tip, .2, glow=.85)
    return m
def barbed(v, pts, r0, r1, cols=VINE, gap=3.1, out=3.0, seed=0, spine=BONE[2:]):
    """가시 돋은 덩굴 한 줄기"""
    P = [np.array(p, float) for p in pts]; L = np.cumsum([0] + [np.hypot(*(b - a)) for a, b in zip(P, P[1:])]); n = int(L[-1] / gap)
    for i in range(1, n + 1):
        d = i * gap - gap * .4; j = min(len(P) - 2, int(np.searchsorted(L, d) - 1)); u = (d - L[j]) / max(1e-6, L[j + 1] - L[j]); p = P[j] + (P[j + 1] - P[j]) * u; q = np.arctan2(*(P[j + 1] - P[j])[::-1]); prong(v, p[0], p[1], q + (1.15 if (i + seed) % 2 else -1.15), out * (1 - .35 * d / L[-1]) + r0 * .6, 1.25, 0, spine)
    m = np.zeros(v.n, bool); N = len(P) - 1
    for i in range(N): m |= v.cap((*P[i], 0), (*P[i + 1], 0), r0 + (r1 - r0) * i / N, r0 + (r1 - r0) * (i + 1) / N)
    dye(v, m, (cols, dict(bias=.07, blot=.12))); return m
def horned(v, x, y, s, k, cols=BONE, wide=10., up=13., r=2.7, z=-1.): return horn(v, (x + k * 4.0 * s, y, z), (x + k * (wide + 4) * s, y + up * .10 * s, z), (x + k * wide * s, y + up * s, z + 1), r * s, cols, False)
def boot(v, x, y, s=1., a=0.):
    """가죽신을 신은 다리: 정강이에는 털을 둘렀다"""
    w = tilt(v, x, y, a); dye(w, w.cap((-.6 * s, 26 * s, 0), (-1.4 * s, 4 * s, 0), 5.0 * s, 3.5 * s), (OX[1:], dict(bias=.05))); dye(w, w.ell((2.0 * s, 1.0 * s, 0), (6.6 * s, 3.3 * s, 3.9 * s), 2.5), (LEATH, dict(bias=.06, blot=.10))); dye(w, w.ell((-2.2 * s, 2.6 * s, 0), (3.9 * s, 3.9 * s, 3.9 * s), 2.4), (LEATH, dict(bias=.06, blot=.10)))
    dye(w, (abs(w.Y + 2.0 * s) < .95 * s) & (abs(w.X - 1.4 * s) < 7.0 * s) & (abs(w.Z) < 3.9 * s), (OX[:3], dict(blot=.05))); dye(w, (abs(w.X - 3.4 * s) < .9 * s) & (w.Y > -1.2 * s) & (w.Y < 5.2 * s) & w.ell((2.0 * s, 1.0 * s, 0), (7.1 * s, 3.9 * s, 4.5 * s), 2.5), (GOLD[1:4], dict(blot=.05)))
    for i in range(9): q = (i - 4) * .95 * s; dye(w, w.cap((q - 1.4 * s, 9.2 * s, 3.4 * s), (q * 1.25 - 1.4 * s, (5.4 - i % 2 * 1.2) * s, 4.2 * s), 1.35 * s, .55 * s), (CREAM, dict(bias=.06)))
    return w
GOB = ('##.........', '.##.....#.#', '.###..#####', '..#########', '..##...####', '.##.....###', '.#.oo...###', '.##.ooo.###', '..##....###', '...########', '.##########', '.#.........', '##w.w.w.w.w', '##w.w.w.w.w', '.##........', '..####w.w.w', '....#######')
def pennant(v, x, y, s=1., cols=FLAGS, mark=GOLD[2:], eye=(0xfff2b0,), wave=1.2, z=0., face=True, W=17., H=17., side=1, cut=.70):
    """귀면 깃발의 천: 장대 쪽이 (x, y) 의 왼쪽(side 1)"""
    X = (v.X - x) * side; Y = v.Y - y; Z = v.Z - z - wave * np.sin(X * .42 + .6); tail = np.clip((X - W * cut) / (W * (1 - cut)), 0, 1); k = np.abs((Y + H / 2) % (H / 3) - H / 6) / (H / 6); m = (X > 0) & (X < W) & (abs(Y) < H / 2) & (abs(Z) < 1.15) & (k < 1.15 - tail); dye(v, m, (cols, dict(bias=.05, blot=.06))); e = m & ((abs(Y) > H / 2 - 1.3) | (tail > 0) & (k > .72 - tail * .9)); dye(v, e, (mark, dict(bias=.08, blot=.04)))
    if face:
        i = np.floor((X - W * .06) / s).astype(int); j = np.floor((H * .40 - Y) / s).astype(int)
        for r, row in enumerate(GOB):
            full = row + row[::-1][1:]
            for c, q in enumerate(full):
                at = m & (i == c) & (j == r) & (Z > -.3)
                if q == '#': v.put(at, mark, .2)
                elif q == 'o': v.put(at, list(eye), .2, glow=.95)
                elif q == 'w': v.put(at, CREAM[2:], .2)
    return m
def pole(v, x, y0, y1, z=0., r=1.05, tip=True, lean=0.):
    w = tilt(v, x, 0, lean, z); dye(w, w.rod(y0, y1, r, r), (WOOD[:4], dict(bias=.04))); wrap(v, w.rod(y1 - 4.2, y1 - 2.4, r + .5, r + .5), GOLD[1:4], 1.2)
    if tip:
        dye(w, w.cap((0, y1, 0), (0, y1 + 5.4, 0), 1.15, .5), (GOLD[1:], dict(gloss=.3)))
        for k in (-1, 1): dye(w, w.cap((0, y1 + .4, 0), (k * 2.5, y1 + 1.7, 0), .85, .8), (GOLD[1:], {})); dye(w, w.cap((k * 2.5, y1 + 1.5, 0), (k * 2.3, y1 + 4.5, 0), .85, .5), (GOLD[1:], dict(gloss=.3)))
    return w

# ---- 가시 방패: 덤불의 풀빛
@icon('sk-thorn', (.18, .14, 0), halo=.55)
def thorn():
    """가시 방패: 방패 둘레로 뻗은 가시"""
    v = grid(16, 16, 7, 701)
    for i in range(12): a = i * PI / 6 + .13; prong(v, np.cos(a) * 6, np.sin(a) * 6, a, 9.8 if i % 2 else 8.0, 2.7, -.6, BONE[1:], THORNY[2:])
    targe(v, 0, 0, 8.3); q = [(np.cos(a) * 8.6, np.sin(a) * 8.6) for a in np.linspace(.4, 5.2, 26)]; m = np.zeros(v.n, bool)
    for i, (a, b) in enumerate(zip(q, q[1:])): m |= v.cap((*a, 2.0 + 1.1 * np.sin(i * .9)), (*b, 2.0 + 1.1 * np.sin(i * .9 + .9)), 1.15, 1.15)
    dye(v, m, (VINE, dict(bias=.08)))
    for i in range(3, 25, 4): x, y = q[i]; prong(v, x, y, np.arctan2(y, x) + (.9 if i % 8 == 3 else -.9) + PI * (i % 8 == 3), 3.6, 1.0, 3.4, BONE[2:])
    return v
@icon('sk-thorn-0', (.10, .16, 0), halo=.7)
def thorn0():
    """피어나는 가시: 발밑에서 활짝 피는 가시 다발"""
    v = grid(16, 16, 8, 702); bulb(v, (0, -9.6, .6), (4.4, 3.0, 3.0), THORNY[1:], glow=.9)
    for i, (a, l, r) in enumerate(((.14, 14.4, 2.3), (.62, 17.4, 2.7), (1.10, 20.6, 2.9), (1.5708, 24.4, 3.3), (2.04, 20.6, 2.9), (2.52, 17.4, 2.7), (3.0, 14.4, 2.3))): c, q = np.cos(a), np.sin(a); prong(v, c * 3.6, -10.6 + q * 2.4, a, l - 2.4, r, .8 * (i % 2), BONE[1:], THORNY[2:]); lines(v, [(c * 5.0, -10.4 + q * 4), (c * (l - 3.0), -10.6 + q * (l - 3.0))], 1.5, .5, THORNY, .6, -2.6 + .8 * (i % 2))
    for i in range(7): x = (i - 3) * 3.1; dye(v, v.ell((x, -12.2 - .5 * (i % 2), 2.2 - abs(i - 3) * .5), (2.5, 1.9, 2.3), 2.6), (EARTH, dict(blot=.14)))
    return v
@icon('sk-thorn-1', (.12, .12, 0), halo=.7)
def thorn1():
    """쏘아 내는 가시: 부챗살로 날아가는 가시 다섯"""
    v = grid(16, 16, 5, 703)
    for i in range(5):
        a = .06 + i * (PI / 2 - .12) / 4; c, s = np.cos(a), np.sin(a); R = 15.5 if i % 2 == 0 else 13.2; prong(v, -12.4 + c * R * .98, -12.4 + s * R * .98, a, 12.4, 2.5, .5 * (i % 2), BONE[1:], THORNY[2:]); trail(v, -12.4 + c * R, -12.4 + s * R, a, R * .74, 1.5, THORNY, 0, .6)
    return v
@icon('sk-thorn-2', (.10, .10, 0), halo=.4)
def thorn2():
    """가시덩굴: 안으로 감겨 드는 덩굴"""
    v = grid(16, 16, 5, 704); barbed(v, spin(11.4, 3.0, -2.3, 1.62, 60), 1.9, 1.2, out=5.0, gap=3.6); bulb(v, (0, 0, 1.4), 1.9, THORNY[1:], glow=.9)
    for a, r in ((2.1, 13.0), (.1, 11.6)): leaf(v, (np.cos(a) * r, np.sin(a) * r), a + 1.2, 4.2, 2.1, z=2.2)
    return v
@icon('sk-thorn-l', (.18, .14, 0))
def thorn_l():
    """질긴 가죽: 못을 박고 실로 꿰맨 가죽"""
    v = grid(14, 15, 5, 705); t = np.clip((v.Y + 13) / 25, 0, 1); w = np.interp(v.Y, [-13, -8, -2, 4, 8, 12], [5.0, 8.6, 9.6, 9.0, 10.8, 8.0]) + .9 * np.sin(v.Y * 1.1); m = (abs(v.X) < w) & (abs(v.Y) < 12.6) & (abs(v.Z + .012 * v.X ** 2) < 1.5); dye(v, m, (LEATH, dict(bias=.05, blot=.26)))
    for k in (-1, 1): dye(v, v.cap((k * 8.0, 9.6, 0), (k * 11.8, 12.6, -.6), 2.3, 1.5), (LEATH, dict(bias=.05, blot=.2))); dye(v, v.cap((k * 6.0, -10.6, 0), (k * 9.6, -13.4, -.6), 2.1, 1.4), (LEATH, dict(bias=.05, blot=.2)))
    front(v, m & (abs(abs(v.X) - w + 2.4) < .62) & (np.floor(v.Y + 40) % 3 < 2), CREAM[2:]); front(v, (abs(v.Y - v.X * .8 - 1) < .7) & (abs(v.X) < 4.6), OX[:2]); front(v, (abs(v.Y + v.X * 1.1 - 1) < .55) & (abs(v.X + 2.6) < 1.9) | (abs(v.Y + v.X * 1.1 - 1) < .55) & (abs(v.X - 2.9) < 1.7), CREAM[2:])
    for x, y in ((-5.4, 6.4), (5.4, 6.4), (-5.2, -6.0), (5.2, -6.0)): bulb(v, (x, y, 1.4), 1.45, IRON[2:], gloss=.4, blot=0)
    return v
@icon('sk-thorn-t', (.14, .12, 0), halo=.55)
def thorn_t():
    """고슴도치: 바늘을 곤두세우고 노려본다"""
    v = grid(16, 15, 9, 706)
    for R, n, l, z, off in ((5, 15, 11.6, -3.4, 0), (4, 12, 9.6, -1.4, .12), (3, 9, 8.0, .8, .05)):
        for i in range(n): a = -.28 + off + i * (PI + .56 - 2 * off) / (n - 1); prong(v, np.cos(a) * R, -4.6 + np.sin(a) * R, a, l, 1.45, z, DUSK[1:], CREAM[1:])
    dye(v, v.ell((0, -6.2, 2.6), (7.4, 5.6, 5.2), 2.3), (HIDE[1:], dict(bias=.05))); dye(v, v.ell((0, -8.2, 6.0), (3.6, 2.9, 3.4)), (CREAM, dict(bias=.04))); dye(v, v.ell((0, -6.9, 8.6), (1.5, 1.2, 1.0)), (NIGHT, {}))
    for k in (-1, 1): glare(v, k * 3.6, -4.8, 3.0, .95, k, THORNY[2:]); prong(v, k * 1.5, -10.2, -PI / 2, 2.4, .8, 7.6, CREAM[2:])
    return v

# ---- 방패 던지기: 푸른 쇳빛
@icon('sk-disc', (.10, .10, 0), halo=.7)
def disc():
    """방패 던지기: 빙글 돌며 나는 방패"""
    v = grid(16, 15, 15, 711); targe(v, 0, 0, 9.0, .42, 0, 0, -.92); w = tilt(v, 0, 0, .42)
    for a0, a1 in ((.25, 2.75), (3.4, 5.9)): sweep(w, 13.2, a0, a1, 2.9, ARC, tiltx=-.92, glow=.6)
    return v
@icon('sk-disc-0', (.10, .10, 0), halo=.7)
def disc0():
    """둘로 갈라지는 방패"""
    v = grid(16, 15, 8, 712)
    for k in (-1, 1): targe(v, k * 8.0, 7.0, 6.0, k * -.5, 1, 0, -.55); lines(v, [(0, -12), (k * 1.6, -5.4), (k * 5.0, 1.2)], .8, 2.3, ARC, .65)
    spark(v, 0, -12, 5.0, ARC, 1, 7); return v
@icon('sk-disc-1', (.10, .10, 0), halo=.7)
def disc1():
    """맴도는 방패: 한자리에서 돌며 세 번 벤다"""
    v = grid(16, 16, 7, 713); targe(v, 0, 0, 6.3, 0, 0, .25, -.25)
    for i in range(3): a = i * 2 * PI / 3 + .5; sweep(v, 11.6, a, a + 1.75, 3.9, ARC, tip=.2, glow=.6)
    return v
@icon('sk-disc-2', (.12, .12, 0), halo=.75)
def disc2():
    """돌아와 울리는 방패: 받아 쥔 방패에서 퍼지는 쇳소리"""
    v = grid(16, 16, 6, 714); targe(v, 0, 0, 6.6); ring(v, 10.4, 1.25, ARC, .7)
    for i in range(8): a = i * PI / 4 + .39; sweep(v, 14.0, a - .27, a + .27, 1.9, ARC[1:], glow=.7)
    return v
@icon('sk-disc-l', (.10, .10, 0), halo=.6)
def disc_l():
    """멀리 튕기기: 벽에 부딪혀 멀리 꺾이는 길"""
    v = grid(16, 15, 6, 715); targe(v, -9.0, 7.4, 5.4, .3, 0, 0, -.5); lines(v, [(-7.0, 3.0), (-2.6, -8.6)], .9, 1.9, ARC, .6); lines(v, [(-2.6, -8.6), (10.0, 7.0)], 1.9, 1.9, ARC, .7); head(v, 10.0, 7.0, .89, 2.1, ARC[1:], .8); spark(v, -2.6, -9.6, 4.6, ARC, 1, 7)
    for i in range(5): chunk(v, (-9.0 + i * 3.4, -13.2, 0), 2.5, STONES, 20 + i)
    return v
@icon('sk-disc-t', (.10, .10, 0), halo=.7)
def disc_t():
    """먼 길: 멀리 돌아온 방패가 끄는 긴 빛"""
    v = grid(16, 16, 7, 716); targe(v, 4.6, -2.0, 5.6, -.3, 1.5, 0, -.45); lines(v, spin(13.6, 7.2, 3.0, .98, 50, 1.2, .2), .5, 2.7, ARC, .65)
    for a, r in ((2.6, 14.0), (1.7, 13.6), (.8, 12.4)): spark(v, np.cos(a) * r, np.sin(a) * r, 2.3, ARC, 2, 4, a)
    return v

# ---- 들이받기: 황소의 주홍
def bull(v, x, y, s, eye=EMBER[2:]):
    for k in (-1, 1): horned(v, x, y + 3.6 * s, s, k); tuft(v, (x + k * 5 * s, y + 3.0 * s, -1), (x + k * 10.6 * s, y + .6 * s, -1.6), 2.0 * s, OX[1:])
    dye(v, v.ell((x, y + 2.0 * s, 0), (6.5 * s, 6.3 * s, 5.0 * s), 2.3), (OX[1:], dict(bias=.03, blot=.12))); dye(v, v.ell((x, y - 5.4 * s, 2.6 * s), (4.4 * s, 4.4 * s, 4.2 * s), 2.4), (OX[2:], dict(bias=.04))); dye(v, v.ell((x, y + 7.6 * s, 2.2 * s), (4.0 * s, 2.4 * s, 3.4 * s)), (HAIRY, dict(bias=.05)))
    for k in (-1, 1): glare(v, x + k * 3.4 * s, y + 1.6 * s, 2.6 * s, 1.0 * s, k, eye); dye(v, v.cap((x + k * 1.2 * s, y + 3.0 * s, 4.8 * s), (x + k * 5.8 * s, y + 5.0 * s, 2.8 * s), .95 * s), (OX[:3], {})); v.put(v.on & v.ell((x + k * 2.0 * s, y - 5.6 * s, 6.4 * s), (1.15 * s, 1.0 * s, 1.6 * s)), 0x120808)
    m = (abs(np.hypot(v.X - x, v.Y - y + 8.4 * s) - 2.5 * s) < .85 * s) & (abs(v.Z - 6.4 * s) < 1.2 * s) & (v.Y < y - 7.2 * s); dye(v, m, (GOLD[1:], dict(gloss=.4)))
@icon('sk-ram', (.10, .12, 0), halo=.6)
def ram():
    """들이받기: 뿔을 세운 황소"""
    v = grid(16, 16, 9, 721); bull(v, 0, -1.6, 1.)
    for k in (-1, 1): lines(v, [(k * 2.6, -10.0), (k * 6.4, -11.6), (k * 10.6, -10.2)], .6, 1.9, EMBER, .6, 3); lines(v, [(k * 3.0, -12.4), (k * 6.0, -14.4), (k * 9.0, -14.0)], .5, 1.4, EMBER, .6, 3)
    return v
@icon('sk-ram-0', (.10, .10, 0), halo=.65)
def ram0():
    """떠받기: 두 뿔 위로 떠오른 요괴"""
    v = grid(16, 16, 8, 722); death(v, 0, 6.6, 0, 1.15, HIDE, EMBER[2:])
    for k in (-1, 1): horn(v, (k * 1.6, -11.0, 0), (k * 13.6, -12.4, 0), (k * 12.4, 2.8, 1), 3.5, BONE, False); tuft(v, (k * 3.0, 9.6, -1), (k * 7.0, 14.4, -1.6), 1.6, HIDE[1:])
    for x, y, l in ((0, -5.0, 6.0), (-4.8, -6.6, 5.6), (4.8, -6.6, 5.6)): lines(v, [(x, y - 1.2), (x, y + l)], .5, 1.3, EMBER, .7, 1); head(v, x, y + l, PI / 2, 1.05, EMBER[1:], .8, 1)
    dye(v, v.ell((0, -12.0, .4), (4.0, 3.0, 3.4), 2.4), (OX[1:], {})); return v
@icon('sk-ram-1', (.12, .42, 0), halo=.65)
def ram1():
    """갈라지는 길: 지나간 자리를 따라 솟는 바위"""
    v = grid(16, 15, 13, 723); soil(v, -6.4, 14.6, 12.0, seed=4); top = v.on & (v.Y > -7.6); x = v.X + v.Z * .0; q = x - 1.6 * np.sin(v.Z * .55); v.put(top & (abs(q) < 1.5 + .10 * (v.Z + 12)), EMBER[:2], .3, glow=.7); v.put(top & (abs(q) < .55 + .07 * (v.Z + 12)), EMBER[2:], .3, glow=1.)
    for i, (z, h, r) in enumerate(((-8.6, 15.5, 3.3), (-3.6, 12.6, 3.1), (1.6, 9.6, 2.8), (6.2, 6.6, 2.3))):
        for k in (-1, 1): spike(v, k * (4.4 + .8 * (i % 2)), z, -7.0, h * (1 if k > 0 else .84), r, k * .24, ROCK, EMBER[1:], i * 2 + k)
    return v
@icon('sk-ram-2', (.16, .16, 0), halo=.6)
def ram2():
    """돌담: 들이받아 부딪는 담"""
    v = grid(16, 15, 8, 724); r = np.random.default_rng(5)
    for j, (y, n) in enumerate(((-10.6, 6), (-5.6, 7), (-.4, 6), (4.6, 7))):
        for i in range(n): chunk(v, ((i - (n - 1) / 2) * 4.7 + r.uniform(-.3, .3), y + r.uniform(-.3, .3), -2.6 + r.uniform(-.4, .6)), 2.95, STONES, 30 + j * 9 + i)
    for i in range(7): w = tilt(v, (i - 3) * 4.5, 9.6, 0, -2.6); dye(w, (np.hypot(w.X, (w.Y + .6) * 1.0) < 2.6) & (abs(w.Z) < 4.2), ([0x23242f, 0x343644, 0x4a4d5e, 0x6a6f82], dict(blot=.06)))
    w = tilt(v, .4, -2.6, 0, 1.4); flash(w, 11.6, 3.2, EMBER, .2, 2.0, 8, .8); bulb(v, (.4, -2.6, 3.4), 2.6, EMBER[2:], glow=.95); return v
@icon('sk-ram-l', (.16, .14, 0), halo=.4)
def ram_l():
    """황소걸음: 땅을 박차는 발굽"""
    v = grid(16, 15, 6, 725); dye(v, v.line([(5.6, 14.6, 0), (6.8, 6.0, 0), (2.6, -2.6, 0)], 4.4, 3.2), (OX[1:], dict(bias=.05, blot=.12)))
    for i in range(7): dye(v, v.cap((1.0 + i * .95, -.6 + i * .5, 2.6), (-1.0 + i * 1.1, -5.4 + i * .3, 3.2), 1.3, .5), (HAIRY[1:], {}))
    for k, x in ((-1, -1.4), (1, 4.4)): w = tilt(v, x, -8.4, -.12 * k); m = (w.Y < 4.6) & (w.Y > -3.8) & (abs(w.X) < 2.2 + (4.6 - w.Y) * .13) & (abs(w.Z) < 3.4 + (4.6 - w.Y) * .12); dye(w, m, (BLACK[:4], dict(bias=.04, gloss=.3))); dye(w, m & (w.Y > 3.0), (OX[:3], {}))
    for y, x0, x1 in ((8.0, -13.6, -2.6), (1.4, -15.0, -4.2), (-5.4, -13.0, -5.2)): lines(v, [(x0, y), (x1, y)], .5, 1.6, EMBER, .6, 1)
    for i in range(5): dye(v, v.ell((-5.6 + i * 3.6, -13.0 + (i % 2) * .6, 1), (2.3, 1.7, 2.3), 2.6), (EARTH, dict(blot=.14)))
    return v
@icon('sk-ram-t', (.08, .12, 0), halo=.55)
def ram_t():
    """밀어붙이기: 방패 하나로 떼를 밀고 간다"""
    v = grid(16, 15, 9, 726)
    for x, y, s in ((10.6, 5.0, .96), (11.0, -5.6, .96), (5.4, 0, 1.06)): death(v, x, y, -1, s, HIDE, EMBER[2:]); tuft(v, (x + 1, y + 2.6 * s, -1), (x + 3.4, y + 7.0 * s, -1.6), 1.5, HIDE[1:])
    targe(v, -3.0, 0, 9.0, 0, 3.0, 1.02); 
    for y, l in ((5.4, 7.2), (0, 9.4), (-5.4, 7.2)): lines(v, [(-15.4, y), (-15.4 + l, y)], .6, 2.0, EMBER, .7, 1)
    return v

# ---- 발 구르기: 호박빛
def waves(v, y, R, cols=AMBER, r=1.2, lean=-1.02, z=0., glow=.7):
    for q in R: ring(v, q, r + .03 * q, cols, glow, lean, y=y, z=z)
@icon('sk-stomp', (.12, .26, 0), halo=.65)
def stomp():
    """발 구르기: 땅을 찍어 가르는 발"""
    v = grid(16, 16, 12, 731); boot(v, -2.6, -5.4, 1.12); soil(v, -8.6, 14.8, 10.0, seed=2); g = v.on & (v.Y < -8.5) & (v.Y > -10.2); a = np.arctan2(v.Z - 1, v.X); d = np.hypot(v.X, (v.Z - 1) * 1.2); q = np.abs(((a + .25 * np.sin(d * .8)) / 6.2832 * 9) % 1 - .5) * d; v.put(g & (q < .72) & (d > 3), AMBER[1:], .3, glow=.95)
    for x, y, r in ((-12.8, -3.0, 1.9), (12.8, -2.2, 2.1), (-11.4, 3.6, 1.5), (11.6, 4.2, 1.5)): chunk(v, (x, y, 2), r, EARTH[1:] + [0xa47a60], int(x * 3 + 60))
    for k in (-1, 1):
        for y, x0, x1 in ((-11.8, 6.0, 14.8),): lines(v, [(k * x0, y), (k * x1, y + 1.4)], 1.5, .6, AMBER, .8, 9.4)
    return v
@icon('sk-stomp-0', (.05, .30, 0), halo=.8)
def stomp0():
    """겹물결: 겹겹이 번지는 땅의 물결"""
    v = grid(16, 13, 16, 732); waves(v, -2.0, (4.6, 9.4, 14.2), AMBER, 1.35); bulb(v, (0, -1.4, 0), (2.5, 1.9, 2.5), AMBER[2:], glow=.95)
    for i in range(11): a = i * 2 * PI / 11 + .2; R = 9.4 if i % 2 else 13.4; chunk(v, (np.cos(a) * R, .6 + np.sin(a) * R * .52 + 3.0 * (i % 2), np.sin(a) * -R * .8), 1.75 if i % 2 else 2.1, EARTH[1:] + [0xa47a60], 50 + i)
    return v
@icon('sk-stomp-1', (.10, .24, 0), halo=.55)
def stomp1():
    """솟는 바위: 금이 벌겋게 단 바위 다섯"""
    v = grid(15, 16, 11, 733); soil(v, -9.6, 13.4, 10.0, seed=7)
    for x, z, h, r, l in ((0, -2, 23.0, 4.6, 0), (-7.0, 0, 15.6, 3.7, -.28), (7.2, -1, 17.4, 3.8, .26), (-3.4, 5, 10.0, 2.9, -.20), (4.4, 5.4, 8.6, 2.8, .22)): spike(v, x, z, -10.6, h, r, l, ROCK, AMBER[1:], int(x * 2 + 9))
    bits(v, ((-11.0, 7.0, 1.0), (11.6, 9.4, 1.1), (-5.2, 12.0, .9)), EARTH[1:], 0); return v
@icon('sk-stomp-2', (.10, .16, 0), halo=.6)
def stomp2():
    """얼얼한 땅: 머리 위로 별이 도는 요괴"""
    v = grid(15, 16, 11, 734); death(v, 0, -5.0, 0, 1.75, HIDE, [0x6a5a2c, 0xb89a4c])
    for k in (-1, 1): tuft(v, (k * 4.4, .4, -1), (k * 9.6, 5.0, -2), 2.3, HIDE[1:])
    ring(v, 11.2, .75, AMBER, .6, -1.16, y=7.6)
    for a, s in ((-1.9, 4.6), (-.72, 4.0), (1.0, 3.4), (2.5, 3.8)): c = (np.cos(a) * 11.0, 7.6 - np.sin(a) * -4.4, -np.sin(a) * 10.0); m = star(v, c, s, .46, 1.7); v.put(m, AMBER[2:], .2, glow=.9)
    return v
@icon('sk-stomp-l', (.08, .12, 0), halo=.6)
def stomp_l():
    """넓은 울림: 사방으로 벌어지는 물결"""
    v = grid(16, 16, 5, 735); ring(v, 5.2, 1.5, AMBER, .7); bulb(v, (0, 0, .6), 2.3, AMBER[2:], glow=.95)
    for i in range(4):
        a = i * PI / 2 + PI / 4; c, s = np.cos(a), np.sin(a); lines(v, [(c * 7.6, s * 7.6), (c * 12.0, s * 12.0)], 1.2, 1.7, AMBER, .7); head(v, c * 11.6, s * 11.6, a, 1.75, AMBER[1:], .8); b = a + PI / 4; sweep(v, 11.4, b - .36, b + .36, 2.2, AMBER[:3], glow=.55)
    return v
@icon('sk-stomp-t', (.10, .12, 0), halo=.75)
def stomp_t():
    """지신밟기: 땅을 깨우는 짚신 자국"""
    v = grid(16, 16, 6, 736); flash(v, 16.4, 8.8, AMBER[:3], .2, -2.4, 10, .6); d = np.hypot(v.X, v.Y); w = tilt(v, 0, 0, -.22); W = np.interp(w.Y, [-11, -8, -3, 3, 7.6, 11], [1.8, 4.3, 3.6, 5.4, 5.0, 1.6]); m = (abs(w.X) < W) & (abs(w.Y) < 11) & (abs(v.Z) < 1.9); dye(w, m, (STRAW, dict(bias=.08, blot=.06))); v.tint(m & (np.floor((w.Y + 40) / 1.6) % 2 == 0), STRAW[1:3], grain=.3); dye(w, (abs(w.X) < W + .9) & (abs(w.X) > W - 1.2) & (abs(w.Y) < 11.4) & (abs(v.Z - .4) < 2.1), (STRAW[2:], dict(bias=.10)))
    q = (np.hypot(w.X / 2.5, (w.Y + 4.2) / 5.0) < 1) & (v.Z > .2); v.cut(q & (v.Z > .9)); v.put(v.on & q, [0x3a2414, 0x4c301a], .3); dye(w, w.line([(-5.0, .4, 1.6), (-1.6, 5.4, 3.4), (1.6, 5.4, 3.4), (5.0, .4, 1.6)], 1.1), (RED[1:], dict(bias=.10))); dye(w, w.line([(0, 5.4, 3.2), (0, 9.6, 2.2)], 1.0), (RED[1:], dict(bias=.10))); return v

# ---- 깃발 꽂기: 핏빛과 금
@icon('sk-flag', (.16, .12, 0), halo=.45)
def flag():
    """깃발 꽂기: 삼지창 깃대에 단 귀면 깃발"""
    v = grid(14, 17, 6, 741); pole(v, -9.6, -16.4, 10.6, 0, 1.25); pennant(v, -8.4, 2.2, .80, W=21.6, H=18.4, cut=.84, wave=.9); return v
@icon('sk-flag-0', (.10, .12, 0), halo=.65)
def flag0():
    """휘몰아치는 깃발: 깃발로 감겨 드는 바람"""
    v = grid(16, 16, 7, 742)
    for k in range(3): lines(v, spin(14.2, 6.4, k * 2.094 + .5, .50), .7, 2.3, WARS, .6, -2.4)
    pole(v, -3.4, -9.4, 6.0, 2.4, 1.1); pennant(v, -2.6, 2.6, 1., W=10.2, H=7.8, face=False, z=2.6, wave=.7); v.put(v.on & (np.hypot(v.X - 1.6, v.Y - 2.6) < 2.1) & (v.Z > 1.6), GOLD[2:], .2); return v
@icon('sk-flag-1', (.10, .14, 0), halo=.75)
def flag1():
    """깃발 사이 불줄"""
    v = grid(16, 15, 6, 743)
    for k in (-1, 1): pole(v, k * 11.0, -13.0, 8.6, 0, 1.15); pennant(v, k * 10.2, 5.0, 1., W=8.0, H=7.6, face=False, side=-k)
    flames(v, [((x, -12.4), (x + s, -8.4), (x + s * 1.9, h), r) for x, s, h, r in ((-7.4, -.8, -4.6, 2.7), (-3.9, 1.0, -1.4, 3.3), (.2, -.9, 1.2, 3.9), (4.2, .9, -2.0, 3.3), (7.5, .6, -5.0, 2.6))], BLAZE, -2, 2, 1.2, .95); return v
@icon('sk-flag-2', (.12, .12, 0), halo=.85)
def flag2():
    """승리의 깃발: 빛살 앞에 선 금빛 깃발"""
    v = grid(16, 17, 6, 744); w = tilt(v, 0, 2.0, 0, -3.2); flash(w, 15.6, 7.6, BRASS[1:], .1, 0, 12, .75); pole(v, -8.0, -16.4, 11.0, 0, 1.25); pennant(v, -6.8, 3.0, .92, [0xa06a10, 0xc88c1c, 0xeeb430, 0xffd75c, 0xfff0a4], FLAGS[1:4], W=18.6, H=16.4, face=False, cut=.76); d = np.hypot(v.X - .6, v.Y - 3.0); f = v.on & (v.Z > -2.4); v.put(f & (d < 5.0), FLAGS[2:], .2); v.put(f & (d < 5.0) & star(v, (.6, 3.0, v.Z), 4.2, .45, 99.), [0xffe27a, 0xfff4b4], .2, glow=.7); return v
@icon('sk-flag-l', (.16, .12, 0), halo=.5)
def flag_l():
    """드높은 사기: 길게 부는 나발"""
    v = grid(16, 15, 7, 745); a = .62; w = tilt(v, -3.4, -2.6, a - PI / 2); R = np.interp(w.Y, [-12, -10.4, -9.6, 2, 6, 10.4], [1.9, 1.9, 1.05, 1.5, 2.5, 5.2]); m = (np.hypot(w.X, w.Z) < R) & (w.Y > -12) & (w.Y < 10.4); dye(w, m, (GOLD, dict(bias=.08, gloss=.45, blot=.06))); v.cut((np.hypot(w.X, w.Z) < R - 1.3) & (w.Y > 8.2)); dye(w, (abs(np.hypot(w.X, w.Z) - 5.0) < 1.1) & (abs(w.Y - 10.0) < 1.1), (GOLD[2:], dict(gloss=.4)))
    for y in (-4.6, 1.4): wrap(v, (np.hypot(w.X, w.Z) < np.interp(y, [-10, 2, 6], [1.0, 1.5, 2.5]) + .75) & (abs(w.Y - y) < 1.2), FLAGS[1:], 1.2, 0)
    c, s = np.cos(a), np.sin(a); dye(v, v.line([(-6.8, -5.4, 1.6), (-7.6, -9.4, 2.0), (-5.8, -13.4, 2.0)], 1.5, 2.1), (FLAGS[1:], dict(bias=.05)))
    for R0 in (16.0, 20.0): moon(v, -6.0, -4.4, a, R0, 1.7, WARS, .36, 0, .65)
    return v
@icon('sk-flag-t', (.12, .12, 0), halo=.35)
def flag_t():
    """군기: 나란히 선 깃발 셋"""
    v = grid(16, 17, 6, 746)
    for x, y0, top, cols, W, H in ((-13.0, -14.6, 3.6, [0x10284e, 0x1a4282, 0x2a63bc, 0x4a8ae2, 0x86b8f8], 8.8, 9.6), (-3.6, -16.0, 10.0, FLAGS, 9.8, 11.4), (6.4, -14.6, 3.6, [0x0e3c20, 0x1a6230, 0x2c8c42, 0x52b45e, 0x8edc88], 8.8, 9.6)):
        pole(v, x, y0, top, 0, 1.15); X, Y = v.X - x - .8, v.Y - top + .6 + H / 2; h = H / 2 * (1 - X / W) + .5; m = (X > 0) & (X < W) & (abs(Y) < h) & (abs(v.Z - .8 * np.sin(X * .6)) < 1.1); dye(v, m, (cols, dict(bias=.08, blot=.06))); dye(v, m & (abs(Y) > h - 1.25), (GOLD[2:], {})); v.put(m & (np.hypot(X - 2.9, Y) < 1.5), GOLD[3:], .2)
    return v

# ---- 호통(Q), 방패빵(스페이스)
@icon('sk-roar', (.06, .08, 0), halo=.65)
def roar():
    """호통: 귀면이 입을 벌려 떼를 부른다"""
    v = grid(16, 16, 9, 751); BR = [0x6a2c12, 0x94421a, 0xc26426, 0xe68c38, 0xffb860]
    for k in (-1, 1): horn(v, (k * 4.6, 7.6, 0), (k * 9.4, 9.6, 0), (k * 8.2, 15.2, 1), 2.3, BONE, False); tuft(v, (k * 7.4, -1.0, -1), (k * 13.4, 3.8, -2), 2.7, HAIRY); tuft(v, (k * 7.6, -5.0, -1), (k * 13.6, -4.2, -2), 2.5, HAIRY); tuft(v, (k * 6.4, -9.0, -1), (k * 11.0, -12.2, -2), 2.3, HAIRY)
    dye(v, v.ell((0, 1.6, 0), (8.6, 8.2, 6.0), 2.4), (BR, dict(bias=.03, blot=.08))); dye(v, v.ell((0, -8.2, 1.0), (7.2, 5.4, 5.2), 2.5), (BR[:-1], dict(bias=.03)))
    w = (abs(v.X) < 5.9 - .10 * (v.Y + 7) ** 2 * .55) & (v.Y < -2.9) & (v.Y > -11.4) & (v.Z > 1); v.cut(v.on & w & (v.Z > 4.4)); v.put(v.on & w, 0x240808); v.put(v.on & (np.hypot(v.X / 3.2, (v.Y + 9.6) / 2.2) < 1) & (v.Z > 1), [0x9a2224, 0xd04038], .3)
    for x, l, r in ((-4.2, 4.6, 1.45), (4.2, 4.6, 1.45), (-1.9, 2.0, .95), (0, 1.8, .9), (1.9, 2.0, .95)): dye(v, v.cap((x, -2.9, 5.0), (x * .94, -2.9 - l, 5.6), r, .5), (CREAM, dict(bias=.1)))
    for x, l in ((-3.1, 3.0), (3.1, 3.0), (-1.1, 1.6), (1.1, 1.6)): dye(v, v.cap((x, -11.2, 4.8), (x, -11.2 + l, 5.4), 1.05, .5), (CREAM, dict(bias=.1)))
    for k in (-1, 1): glare(v, k * 3.9, 3.0, 2.0, 1.12, k, FAST[2:]); dye(v, v.cap((k * 1.2, 4.6, 6.0), (k * 7.4, 8.4, 3.4), 1.45, 1.0), (HAIRY[1:], {}))
    dye(v, v.ell((0, -.4, 6.2), (2.6, 1.8, 2.0)), (BR[1:], dict(bias=.1))); return v
@icon('sk-charge', (.08, .10, 0), halo=.7)
def charge():
    """방패빵: 방패를 앞세워 들이받는다"""
    v = grid(16, 15, 9, 752); w = tilt(v, 9.6, 0, 0, -.4); flash(w, 11.0, 4.0, FAST, .2, 0, 9, .8); targe(v, 3.4, 0, 10.6, 0, 1.0, -.86)
    for y, l in ((8.0, 8.4), (2.8, 11.2), (-2.8, 11.2), (-8.0, 8.4)): lines(v, [(-15.4, y), (-15.4 + l, y)], .6, 2.1, FAST, .7, 0)
    return v

# ---- 우두머리 검 둘
@icon('w-bladetotem', (.45, 0, LEAN), halo=.6)
def bladetotem():
    """먼지 대왕의 장승칼: 부러진 장승을 깎은 칼. 날에는 차돌을 박았다"""
    v = grid(11, 18, 6, 761); w = np.interp(v.Y, [-5.4, 0, 9, 15.6], [3.2, 4.3, 4.0, 2.0]); m = (v.Y > -5.6) & (v.Y < 16.0 - .4 * abs(v.X)) & (v.X > -w * .86) & (v.X < w) & (abs(v.Z) < 1.9); dye(v, m, (TRUNK, dict(bias=.07, blot=.12))); v.tint(m & (abs((v.X * 1.25 + .6 * np.sin(v.Y * .5) + 40) % 2.7 - 1.35) < .42), TRUNK[:2])
    for i, y in enumerate((-2.6, 1.4, 5.4, 9.4, 13.0)): x = float(np.interp(y, [-5.4, 0, 9, 15.6], [3.2, 4.3, 4.0, 2.0])); k = (abs(v.Y - y) < 2.1 - .5 * np.maximum(0, v.X - x)) & (v.X > x - 1.0) & (v.X < x + 2.7 + .5 * (i % 2)) & (abs(v.Z) < 1.5 - .24 * np.maximum(0, v.X - x)); dye(v, k, (IRON[1:5] if i % 2 else STONES, dict(bias=.10, blot=.10, gloss=.2)))
    for s in (-1, 1): e = (abs(v.X - .3 - s * 1.7) < 1.25) & (abs(v.Y - 9.2 - .4 * (v.X - .3) * s) < 1.15) & (v.Z > .6); v.put(v.on & e, HOT[:3], .5, glow=1.); dye(v, v.cap((.3 + s * .4, 10.0, 2.2), (.3 + s * 3.2, 11.6, 1.6), .85), (TRUNK[:3], {}))
    dye(v, v.cap((.3, 9.4, 2.0), (.3, 6.6, 2.6), .65, 1.05), (TRUNK[2:], dict(bias=.1))); q = (abs(v.X - .3) < 2.7) & (abs(v.Y - 3.8 + .14 * (v.X - .3) ** 2) < 1.35) & (v.Z > .6); v.put(v.on & q, [0xb8480c, 0xff8c1c, 0xffb62e], .6, glow=.9)
    for x in (-1.2, .3, 1.8): dye(v, v.cap((x, 5.2, 2.0), (x, 3.8, 2.4), .62, .35), (CREAM[1:], {}))
    wrap(v, v.rod(-7.6, -5.0, 3.0, 3.4) & (abs(v.Z) < 2.9), STRAW, 1.4); dye(v, v.cap((-4.8, -7.8, 0), (4.8, -7.8, 0), 1.5), (TRUNK[1:], {})); wrap(v, v.rod(-14.4, -8.6, 1.65, 1.65), STRAW, 1.4)
    for s in (-1, 1): dye(v, v.cap((0, -14.2, 0), (s * 2.6, -17.2, .4), 1.15, .5), (TRUNK[:3], {}))
    return v
@icon('w-bladesickle', (.45, 0, LEAN), halo=.7)
def bladesickle():
    """왕 허수아비의 낫칼: 큰 낫을 곧추세운 칼. 이 빠진 자리에서 초록 불이 샌다"""
    v = grid(12, 18, 5, 762); d1 = np.hypot(v.X - 1.6, v.Y - 5.4) - 10.2; d2 = np.hypot(v.X - 6.4, v.Y - 5.0) - 8.6; hook = (d1 < 0) & (d2 > 0) & (v.Y > -1.0); stem = (v.Y > -6.4) & (v.Y < 1.0) & (abs(v.X - np.interp(v.Y, [-6, 1], [-.4, -5.2])) < np.interp(v.Y, [-6, 1], [2.0, 2.6])); m = (hook | stem) & (abs(v.Z) < np.where(hook & (d2 < 1.4), .9, 1.6)); dye(v, m, (RUST, dict(bias=.08, blot=.20))); v.clay(hook & m & (d2 < 1.7), IRON[2:], bias=.10, blot=.08, gloss=.3)
    a = np.arctan2(v.X - 6.4, v.Y - 5.0); v.put(hook & m & (abs(np.minimum(-d1, d2) - 2.3) < .7) & (np.floor(a * 7 + 60) % 2 == 0), [0x46c65c, 0x9cf07a, 0xe8ffd0], .4, glow=.9)
    wrap(v, (abs(v.X + .6) < 2.8) & (abs(v.Y + 5.2) < 1.5) & (abs(v.Z) < 2.3), STRAW, 1.3)
    for i in range(7): x = (i - 3) * .95; dye(v, v.cap((x * .6 - .4, -6.4, 1.4), (x * 1.7 - .2, -10.4 - (i % 2) * 1.5, 1.4), .85, .45), (STRAW[1:], dict(bias=.1)))
    wrap(v, v.rod(-15.2, -7.0, 1.6, 1.6), ROPE, 1.4); dye(v, v.ell((0, -15.8, 0), (2.1, 1.7, 2.1)), (TRUNK[1:], {}))
    flames(v, [((5.4, 12.4), (8.8, 14.4), (10.4, 10.4), 1.9), ((1.2, 14.6), (3.6, 17.6), (6.8, 16.6), 1.7)], [0x1f7a36, 0x46c65c, 0xa8f48a, 0xf4ffe4], -1.4, 1, 1.2, .95); return v
if __name__ == '__main__':
    mine = [n for n, (f, *_) in _ALL.items() if f.__module__ == '__main__']; a = sys.argv[1:]; out = a.pop() if a and '/' in a[-1] else OUT; make(a or mine, out)
