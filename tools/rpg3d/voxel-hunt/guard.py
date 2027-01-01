"""승급 시험장 "장승고개"의 물건: 다섯 방위를 지키는 장승(키 5m), 그 눈과 입에 드는 불빛, 장승과 솟대를 둥글게 잇는 금줄, 돌무더기.
장승의 생김새는 민속의 것을 따랐다: 관을 쓰고, 부릅뜬 눈, 주먹코, 귀밑까지 찢어진 입, 덧니, 수염, 방위마다 다른 빛깔(동 청, 남 적, 가운데 황, 서 백, 북 흑), 배에 내리새긴 이름.
불이 들기 전의 장승은 빛바랜 나무이고, 들면 눈과 입속에서 그 방위의 도깨비불이 탄다(lit_0 … lit_4 를 앞에 덧댄다)."""
import io, os
import numpy as np
from vox import Vox, hsh, nd, rgb
from craft import wood, shade, crag, even, ROCK, TOP, STONE
from beasts import tooth, front, spike, bare
HERE = os.path.dirname(os.path.abspath(__file__)); TALL = 200
WOODS = [0x1e1512, 0x30221a, 0x463224, 0x5e4430, 0x775840, 0x907053, 0xa98a69]; RAW = [0x6b5138, 0x87694a, 0xa2835f, 0xb99a74, 0xcdb18b]; INK = [0x120d10, 0x1d1618, 0x2a2022]
HEMP = [0x4a3119, 0x6f4c24, 0x997034, 0xc49a50, 0xe3c27a]; PAPER = [0x8d8268, 0xb9ad8d, 0xdcd2b2, 0xf2ead0]; HAIR = [0x2b2622, 0x433c36, 0x635a50, 0x877c6e]; BONE = [0x7c6a4e, 0xa8946f, 0xd0bd94, 0xeee0bd]
# 방위마다: 이름, 얼굴에 바른 흙물감, 관, 눈과 입에 드는 불의 빛깔(어두운 데서 밝은 데로), 눈썹과 입의 모양
SPEC = [
    dict(name='동방청제장군', skin=[0x10262a, 0x1a3e3c, 0x295a50, 0x3f7766, 0x62967e], hat='felt', fire=[0x1f6a22, 0x4fc23a, 0xa6f06a, 0xf0ffd0], brow=(1.6, 8.), lid=.30, bow=-.017, wide=17., tall=5.4, tusk=(1, 1), beard=0, nose=1., cheek=1., seed=3),
    dict(name='남방적제장군', skin=[0x330e0d, 0x561814, 0x7c281c, 0x9e3d26, 0xbd5d3c], hat='wing', fire=[0x9a2208, 0xf0561a, 0xffa23c, 0xfff0b8], brow=(2.3, 9.), lid=.42, bow=-.013, wide=17.5, tall=6.4, tusk=(0, 1), beard=1, nose=1.08, cheek=1.1, seed=5),
    dict(name='중앙황제장군', skin=[0x422c10, 0x684a1a, 0x8f6b26, 0xb18a37, 0xcdaa58], hat='crown', fire=[0x9a5a08, 0xea9a1a, 0xffd04c, 0xfff6c8], brow=(1.2, 9.), lid=.25, bow=.010, wide=17.8, tall=7., tusk=(1, 0), beard=2, nose=1.16, cheek=1.2, seed=8),
    dict(name='서방백제장군', skin=[0x58544e, 0x77716a, 0x979084, 0xb5ad9e, 0xd0c8b7], hat='peak', fire=[0x6a7a96, 0xa8bcdc, 0xdcebff, 0xffffff], brow=(.6, 7.), lid=.36, bow=-.020, wide=14., tall=4.4, tusk=(0, 0), beard=3, nose=.94, cheek=1.3, seed=11),
    dict(name='북방흑제장군', skin=[0x0e1017, 0x181b26, 0x252a3a, 0x374053, 0x515e73], hat='helm', fire=[0x10469a, 0x2a8af0, 0x7accff, 0xe6f8ff], brow=(2.8, 10.), lid=.46, bow=-.019, wide=18., tall=7., tusk=(1, 1), beard=1, nose=1.12, cheek=1., seed=14)]
_ink = {}
def glyph(ch):
    """도트 글꼴의 한 글자를 16칸 네모로"""
    if not _ink:
        from PIL import ImageFont; from fontTools.ttLib import TTFont; f = TTFont(os.path.join(HERE, '../../../rpg3d/voxel/font/dot16.woff2')); f.flavor = None; b = io.BytesIO(); f.save(b); b.seek(0); _ink['f'] = ImageFont.truetype(b, 16)
    if ch not in _ink:
        from PIL import Image, ImageDraw; im = Image.new('L', (20, 24), 0); ImageDraw.Draw(im).text((2, 2), ch, font=_ink['f'], fill=255); a = np.asarray(im) > 110; y, x = np.nonzero(a); a = a[y.min():y.max() + 1, x.min():x.max() + 1]; g = np.zeros((16, 16), bool); dy, dx = (16 - a.shape[0]) // 2, (16 - a.shape[1]) // 2; g[dy:dy + a.shape[0], dx:dx + a.shape[1]] = a; _ink[ch] = g
    return _ink[ch]

def carve(i):
    """장승 하나와, 그 눈과 입에 드는 불빛을 함께 빚는다"""
    o = SPEC[i]; v = Vox((-46, 0, -36), (46, 244, 42), o['seed']); g = np.random.default_rng(o['seed']); sway = lambda y: 1.5 * np.sin(y * .019 + i * 1.7) * np.clip((118 - y) / 50, 0, 1); cx = sway(v.Y); X = v.X - cx; a = np.arctan2(X, v.Z); q = np.hypot(X, v.Z)
    R = np.interp(v.Y, [0, 6, 22, 122, 130, 144, 168, 186], [22.5, 19.5, 17.2, 16.6, 17.4, 19.4, 20., 18.2]) + .55 * np.sin(a * 3 + i) + .35 * np.sin(a * 7 + v.Y * .02) + .25 * np.sin(a * 13 + 2)
    log = (q < R) & (v.Y < 186); wood(v, log, v.Y * .7, a * 17 + 40 * i, WOODS, i * 3.1); crack = log & (np.abs(((a * 5.2 + .35 * np.sin(v.Y * .05 + i) + 40) % 2.6) - 1.3) < .07 + .05 * np.sin(v.Y * .03 + i)) & (v.Y < 128); v.cut(crack & (q > R - 2.2)); v.nudge(log & (q > R - 1.2) & (hsh(np.floor(a * 4), np.floor(v.Y / 26), i) < .2), -1)
    # 배: 앞을 깎아 낸 흰 살에 이름을 내리새긴다
    low, high = 13, 116; face = 12.4; flat = log & (v.Z > face) & (v.Y > low - 4) & (v.Y < high); v.cut(flat); skin = v.on & (v.Z > face - 1.6) & (v.Z < face) & (np.abs(X) < 11.6) & (v.Y > low - 4 + .5 * np.abs(X)) & (v.Y < high - .2 * np.abs(X)); wood(v, skin, v.Y * .8, X * 1.3 + 90 + 20 * i, RAW, 5.5 + i, lo=.2, hi=.95)
    for n, ch in enumerate(o['name']):
        k = glyph(ch); top = high - 3 - round(n * 16.6)
        for r in range(16):
            for c in range(16):
                if not k[r, c]: continue
                y = top - r - 1; x = c - 8 + int(round(float(sway(y)))); p = v.part(x + .01, x + .99, y + .01, y + .99, face - 4, face + 1); p.cut(p.Z > face - 1.4); m = p.on & (p.Z > face - 2.6); p.put(m, INK, grain=.5)
    # 얼굴: 앞면에서 얼마나 튀어나오는지를 셈해 한 덩이로 깎는다
    F0, F1 = 127, 186; XX, YY = X[:, :, 0], v.Y[:, :, 0] - 10; u = np.abs(XX); h = np.zeros(XX.shape); base = np.sqrt(np.maximum(0, 20.2 ** 2 - XX ** 2)) * 1.0; slant, thick = o['brow']; nz = o['nose']          # YY 는 얼굴 안의 높이(땅에서 10 칸을 뺀 것)
    def ridge(pts, r0, r1, H):
        k = len(pts) - 1
        for j in range(k): (x0, y0), (x1, y1) = pts[j], pts[j + 1]; dx, dy = x1 - x0, y1 - y0; t = np.clip(((u - x0) * dx + (YY - y0) * dy) / (dx * dx + dy * dy), 0, 1); d = np.hypot(u - x0 - t * dx, YY - y0 - t * dy); r = r0 + (r1 - r0) * (j + t) / k; np.maximum(h, H * np.sqrt(np.clip(1 - (d / r) ** 2, 0, 1)), out=h)
    def bump(x0, y0, rx, ry, H): np.maximum(h, H * np.sqrt(np.clip(1 - ((u - x0) / rx) ** 2 - ((YY - y0) / ry) ** 2, 0, 1)), out=h)
    ey = 151.4; ex = 9.2; bump(ex, ey, 6.6, 5.8, 5.); ridge([(1.2, 154.5), (8.5, 158. + slant), (18.8, 163 + 3.2 * slant)], 4.8, 2.2, thick); ridge([(8.5, 158 + slant), (11, 165 + 1.5 * slant)], 2.6, .9, thick * .7); ridge([(14, 160.5 + 2.2 * slant), (17.5, 168 + 2 * slant)], 2.4, .8, thick * .6); ridge([(0, 158), (0, 146), (0, 139)], 3.2 * nz, 4.8 * nz, 11.5 * nz); bump(0, 138.6, 7.6 * nz, 6.2 * nz, 15. * nz); bump(7.8 * nz, 137.2, 4.6 * nz, 4.2, 10. * nz); ridge([(9.5, 139), (16, 134.), (19, 124)], 2.6, 1.8, 5.); bump(16.2, 142, 5.4, 5.2, 5. * o['cheek'])          # 눈알, 타오르는 눈썹, 콧대, 주먹코, 콧방울, 팔자 주름, 광대
    wide, bow = o['wide'], o['bow']; mid = 127.4 - 70 * bow + bow * u ** 2; half = o['tall'] * np.sqrt(np.clip(1 - (u / wide) ** 2, 0, 1)) ** .62; mouth = (np.abs(YY - mid) < half) & (u < wide) & (YY > 118.5); lip = (np.abs(YY - mid) < half + 2.4) & (u < wide + 1.8) & ~mouth; h[lip] = np.maximum(h[lip], 3.4); ball = ((u - ex) / 5.9) ** 2 + ((YY - ey) / 4.9) ** 2; shutter = (YY - ey) > 4.9 * (1 - 1.5 * o['lid']) + .34 * (u - ex); eye = (ball < 1) & ~shutter; rim = nd.binary_dilation(eye, iterations=2) & ~eye; h[rim & (YY > ey)] = np.maximum(h[rim & (YY > ey)], 7.4); nostril = np.hypot((u - 5.4 * nz) / 1.8, (YY - 135.2) / 1.4) < 1
    top = base + h - 2.6 * nostril - 1.8 * eye; area = (YY > F0 - 10) & (YY < F1 - 10) & (u < 19.6); slab = area[..., None] & ~mouth[..., None] & (v.Z < top[..., None]) & (v.Z > 2); v.on &= ~(area[..., None] & (v.Z >= top[..., None])); w = Vox(v.lo, v.lo + np.array(v.n), o['seed'] + 1); w.clay(slab, o['skin'], bias=.02, deep=1.3, blot=.24, grain=.07); worn = nd.gaussian_filter(np.random.default_rng(o['seed'] + 40).random(v.n, np.float32), 3.2); worn = even(worn); bald = slab & (worn > .62); w.clay(bald, WOODS[1:], bias=.04, deep=1.2, blot=.2); w.nudge(slab & (np.abs(worn - .62) < .10), -1)          # 벗겨진 칠
    furrow = (np.abs(YY - 170 - slant - .14 * u * np.cos(u * .2)) < .7) & (u < 11) | (np.abs(YY - 166.2 - slant + .1 * u) < .6) & (u < 7) | (np.abs(u - 2.) < .6) & (YY > 157) & (YY < 164 + slant); w.nudge(slab & furrow[..., None], -2); w.nudge(slab & rim[..., None], -2); w.nudge(slab & lip[..., None], 1)
    look = np.hypot(u - ex + .8, YY - ey + .6); ball3 = slab & eye[..., None] & (w.Z > (base + .5)[..., None]); w.clay(ball3, RAW, bias=-.10, deep=1.1, blot=.24); w.nudge(ball3 & (np.abs(look - 3.9) < .55)[..., None], -2); pupil = (look < 2.3) & eye; w.on &= ~(pupil[..., None] & (w.Z > (top - 3.2)[..., None])); w.put(w.on & pupil[..., None] & (w.Z > (top - 5)[..., None]), INK, grain=.5)          # 나무로 깎은 눈알, 파낸 눈동자
    w.finish(); v.on &= ~(pupil[..., None] & (v.Z > (top - 3.2)[..., None])); v.on |= w.on; k = w.on; v.c[k] = w.c[k]; v.g[k] = 0; v.s[k] = 0; v.kind[k] = 0
    hole = mouth[..., None] & (v.Z > 11) & area[..., None]; v.on &= ~hole; floor = mouth[..., None] & (v.Z > 9) & (v.Z <= 11); v.on |= floor; v.c[floor] = rgb(0x140a0a); v.kind[floor] = 0; side = nd.binary_dilation(mouth, iterations=2) & ~mouth; k = side[..., None] & (v.Z > 11) & (v.Z < (base - 1)[..., None]) & v.on & ~slab; v.c[k] *= .5; v0 = bare(v)
    curve = lambda x: 137.4 - 70 * bow + bow * x * x; gap = lambda x: o['tall'] * max(0, 1 - (x / wide) ** 2) ** .31; hi = lambda x: curve(x) + gap(x); lo = lambda x: max(128.5, curve(x) - gap(x)); up, down = o['tusk']
    for x in np.arange(-12, 13, 4.):
        if abs(x) > wide - 3: continue
        zz = np.sqrt(20.2 ** 2 - x * x) - .6; n = 3.2 + 1.4 * g.random(); v.put(v.box(x - 1.7, x + 1.7, hi(x) - n, hi(x) + 1, zz - 3, zz + .6), BONE, up=.5); g.random() < .8 and abs(x) < wide - 6 and v.put(v.box(x + .4, x + 3.6, lo(x) - 1, lo(x) + 2. + 1.6 * g.random(), zz - 3.4, zz + .2), BONE, up=.4)
    for s in (1, -1):
        up and tooth(v, (s * 13.4, lo(13.4) - .5, 14.5), (s * 15.6, lo(13.4) + 15., 20.), 2.5, BONE, .3)
        down and tooth(v, (s * 9.2, hi(9.2) + .5, 17.5), (s * 10., hi(9.2) - 13., 21.), 2.3, BONE, .3)
        e = v.ell((s * 20.4, 157, -1), (3.2, 9.5, 4.8)) & ~v.ell((s * 23, 158, 1.5), (2.2, 6., 2.4)); w = Vox(v.lo, v.lo + np.array(v.n), 2); w.clay(e & ~v.on, o['skin'], bias=.02, deep=1.2); w.finish(); k = w.on; v.on |= k; v.c[k] = w.c[k]; v.kind[k] = 0          # 길게 늘어진 귀
    beard(v, o['beard'], g); hat(v, o['hat'], o['skin'], g)
    # 밑동의 돌, 목에 두른 금줄
    for n in range(11): t = n * .571 + g.random() * .3; r = 5.5 + 4.2 * g.random(); m = v.ell((np.sin(t) * 23, r * .25, np.cos(t) * 21), (r * 1.15, r * .9, r), 2.6) & ~v.on; v.on |= m; crag(v, m, n + 31 * i, ROCK + TOP[:1], deep=1.1, moss=.35)
    yy = 124.5 - 2.2 * np.cos(a); k = (np.hypot(q - 18.6, v.Y - yy) < 2.9) & ~v.on; w = Vox(v.lo, v.lo + np.array(v.n), 4); w.clay(k, HEMP, bias=.06); w.nudge(k & (((a * 18 + (v.Y - yy) * 1.2 + 400) % 4.6) < 1.5), -2)
    for t in (-.9, .9, 1.5, -1.5, 2.2, -2.2, 3.1): x, z = np.sin(t) * 20.6, np.cos(t) * 20.6; y = 122.5 - 2.2 * np.cos(t); abs(t) < .8 or strip(w, x, y, z, t, 9 + 3 * g.random())
    w.finish(); k = w.on & ~v.on; v.on |= k; v.c[k] = w.c[k]; v.kind[k] = 0; v.g[k] = 0; v.finish()
    # 눈과 입의 불빛: 겉에서 한 칸 내어 붙인다
    L = Vox(v.lo, v.lo + np.array(v.n), 6); L.shut = v.on.copy(); fire = o['fire']
    for (ix, iy) in np.argwhere(eye):
        kz = np.flatnonzero(v0.on[ix, iy])
        if not len(kz): continue
        z = kz.max(); d = look[ix, iy]; c = 3 if d < 1.5 else 2 if d < 2.9 else 1 if ball[ix, iy] < .86 else 0; L.on[ix, iy, z + 1] = True; L.c[ix, iy, z + 1] = rgb(fire[c]); L.g[ix, iy, z + 1] = (.7, .9, 1., 1.)[c]
    edge = nd.distance_transform_edt(mouth)
    for (ix, iy) in np.argwhere(mouth): d = edge[ix, iy] + .8 * np.sin(XX[ix, iy] * 1.1) * (YY[ix, iy] < mid[ix, iy]); c = 3 if d > 6. else 2 if d > 4. else 1 if d > 1.8 else 0; z = int(11 - v.lo[2]); L.on[ix, iy, z] = True; L.c[ix, iy, z] = rgb(fire[c]); L.g[ix, iy, z] = (.6, .85, 1., 1.)[c]
    return v, L
def strip(v, x, y, z, t, long):
    """금줄에 끼운 한지 조각"""
    u = (v.X - x) * np.cos(t) - (v.Z - z) * np.sin(t); n = (v.X - x) * np.sin(t) + (v.Z - z) * np.cos(t); d = y - v.Y; m = (np.abs(n - .4) < .8) & ((np.abs(u) < 1.9) & (d > 0) & (d < long * .6) | (np.abs(u - 1.6) < 1.9) & (d > long * .45) & (d < long)); v.clay(m, PAPER, bias=.14, blot=.2)
def beard(v, kind, g):
    """수염: 0 없음, 1 짧고 뻣뻣함, 2 두 갈래, 3 길게 늘어진 흰 수염"""
    if not kind: return
    cols = [0xa39a88, 0xc4bca9, 0xe0d9c8] if kind == 3 else HAIR; n = (0, 15, 13, 21)[kind]; w = Vox(v.lo, v.lo + np.array(v.n), 9)
    for j in range(n): x = (j - (n - 1) / 2) / ((n - 1) / 2) * (13.5 if kind != 2 else 12.5); k = abs(x) / 13.5; L = (0, 8 + 2 * (1 - k), 6 + 6 * (1 - abs(k - .45) * 1.8), 8 * (1 - k ** 1.5) + 6)[kind] * (.85 + .3 * g.random()); z = np.sqrt(20.2 ** 2 - x * x); w.clay(w.line([(x, 130.5, z - 2.), (x * 1.04, 129 - L * .4, z + 1.4), (x * (1.1 if kind != 3 else .8), 129 - L, z - 1. if kind != 3 else 17.5)], 1.7, .7), cols, bias=.04 + .1 * (j % 2), blot=.2)
    for s in (1, -1): w.clay(w.line([(s * 2.5, 143.6, 22.), (s * 9, 143.2, 20.8), (s * 16.5, 138 - 2 * kind, 16.5)], 1.7, .8), cols, bias=.1)          # 콧수염
    w.finish(); k = w.on & ~v.on; v.on |= k; v.c[k] = w.c[k]; v.kind[k] = 0; v.g[k] = 0
def hat(v, kind, skin, g):
    """관: felt 벙거지, wing 사모, crown 세 봉우리 금관, peak 정자관, helm 투구"""
    BLACK = [0x0f0c11, 0x191419, 0x262028, 0x383038, 0x4e454b]; GOLD = [0x6b3f14, 0x94601e, 0xbf8a2c, 0xe0b348, 0xf6d878]; w = Vox(v.lo, v.lo + np.array(v.n), 12); w.Y = w.Y - 10; q = np.hypot(w.X, w.Z); a = np.arctan2(w.X, w.Z); y = w.Y
    if kind == 'felt':
        brim = (q < 31 + .6 * np.sin(a * 5)) & (y > 173.5 + .010 * (q - 18) ** 2) & (y < 176.6 + .010 * (q - 18) ** 2); w.clay(brim, BLACK, bias=.08, blot=.2); dome = (q / 17.5) ** 2.6 + (np.maximum(y - 176, 0) / 21) ** 2.6 < 1; w.clay(dome & (y > 175), BLACK, bias=.10, blot=.2); w.clay((np.abs(q - 17.9) < 1.5) & (y > 176) & (y < 181), skin, bias=.1); w.clay(w.rod(196, 200, 4., 3.) , GOLD, bias=.1, gloss=.4)
        for j in range(16): t = j * .3927; w.clay(w.line([(0, 200, 0), (np.sin(t) * 7, 200 - 2, np.cos(t) * 7), (np.sin(t) * 12, 189 - 3 * (j % 2), np.cos(t) * 12)], 1.5, .9), [0x4a100e, 0x741a14, 0x9e2a1c, 0xc2442c], bias=.05)          # 붉은 상모
        w.clay(w.cap((12, 180, 11), (25, 214, -6), 1.1, .7), BONE, bias=.1); blade = np.abs((w.X - 12) * .93 - (y - 180) * .36) < 3.4 * np.clip((y - 190) / 8, 0, 1) * np.clip((216 - y) / 9, 0, 1); w.clay(blade & (np.abs(w.Z - 11 + (y - 180) * .5) < .9) & (w.X > 10), [0x1c3a34, 0x2c6a58, 0x4f9a7c, 0x8cc8a0], bias=.1)          # 깃
    elif kind == 'wing':
        low = (q < 18.8) & (y > 173) & (y < 186); w.clay(low, BLACK, bias=.08, blot=.16); back = ((w.X / 15.5) ** 2 + ((w.Z + 3) / 13.5) ** 2 < 1) & (y > 184) & (y < 200) & ~((w.X / 15.5) ** 2 + ((w.Z + 3) / 13.5) ** 2 + ((y - 184) / 17) ** 6 > 1); w.clay(back, BLACK, bias=.10, blot=.16); w.clay((np.abs(q - 19) < 1.1) & (y > 174) & (y < 177.5), GOLD, bias=.1, gloss=.4)
        for s in (1, -1): e = ((s * w.X - 31) / 13.5) ** 2 + ((y - 181 - .10 * (s * w.X - 18)) / 5.4) ** 2 < 1; w.clay(e & (np.abs(w.Z + 6) < 1.3), BLACK, bias=.16, blot=.3); w.nudge(e & (np.abs(w.Z + 6) < 1.3) & ((w.X + y) % 4 < 1), -1); w.clay(w.cap((s * 15, 180, -6), (s * 21, 181, -6), 1.3), BLACK, bias=.1)
        w.clay(w.ell((0, 181, 18.4), (4.4, 4.4, 2.2)), GOLD, bias=.14, gloss=.5)
    elif kind == 'crown':
        w.clay((q < 18.6) & (y > 172) & (y < 191), BLACK, bias=.08, blot=.2); band = (np.abs(q - 18.9) < 1.2) & (y > 173) & (y < 178.5); w.clay(band, GOLD, bias=.02, gloss=.3, blot=.24); w.clay(w.ell((0, 181.5, 18.6), (4.6, 5.2, 2.2)), GOLD, bias=.10, gloss=.4); w.clay(w.ell((0, 181.5, 20.4), (2.2, 2.6, 1.4)), [0x5e1018, 0x8c1a22, 0xc02a30], bias=.12, gloss=.6)
        tilt = 192.5 - w.Z * .07; board = (np.abs(w.X) < 20) & (np.abs(w.Z - 1) < 30) & (np.abs(y - tilt) < 1.9); w.clay(board, BLACK, bias=.06, blot=.2); edge = board & ((np.abs(w.X) > 18.4) | (np.abs(w.Z - 1) > 28.4)); w.clay(edge, GOLD[:4], bias=.06, gloss=.3, blot=.2)
        for zz, L in ((28.6, 17), (-26.6, 15)):          # 앞뒤로 드리운 구슬 줄
            for j in range(9):
                x = (j - 4) * 4.4; top = 192.5 - zz * .07 - 1.5; w.put(w.box(x - .5, x + .5, top - L, top, zz - .5, zz + .5), [0x8a6a34]);
                for b in range(5): w.clay(w.ell((x, top - 2.4 - b * 3.2, zz), (1.35, 1.35, 1.35)), ([0x7c1420, 0xb0212c, 0xdf3f40], [0xa8761c, 0xd8a838, 0xf6d878], [0x1f6d55, 0x2f9673, 0x7ccfa8])[(b + j) % 3], bias=.1, gloss=.5)
        for s in (1, -1): w.clay(w.line([(s * 18.5, 176, 0), (s * 21.5, 160, 1), (s * 20.5, 141, 3)], .8), [0x6a1d18, 0xa8362a], bias=.1); w.clay(w.ell((s * 20.5, 139, 3), (2., 3., 2.)), [0x7c1420, 0xb0212c, 0xdf3f40], bias=.1)
    elif kind == 'peak':
        w.clay((q < 18.4) & (y > 173) & (y < 180), BLACK, bias=.06)
        for j, (H, r, z) in enumerate(((30, 17., 0), (20, 20.4, 4))):          # 겹친 산 모양
            f = np.abs(np.hypot(w.X, (w.Z - 0) * 1.05) - r) < 1.4; peak = 178 + H * (.40 + .60 * np.abs(np.cos(a * 1.5)) ** 1.4); w.clay(f & (y > 174) & (y < peak), BLACK, bias=.06 + .08 * j, blot=.16); w.nudge(f & (y > peak - 2.2) & (y < peak), 2); w.nudge(f & ((a * r + 300) % 2.6 < .9) & (y < peak - 2.2), -1)
        w.clay((q < 15.6) & (y > 176) & (y < 190 - .02 * q * q), BLACK, bias=.0)
    else:
        dome = (q / 20) ** 2.3 + (np.maximum(y - 173, 0) / 27) ** 2.3 < 1; w.clay(dome & (y > 172), [0x12141a, 0x1c2028, 0x2a2f3a, 0x3c434f, 0x545d69], bias=.06, blot=.3, gloss=.25)
        for t in np.arange(8) * .7854: w.clay(w.line([(np.sin(t) * 20.4, 174, np.cos(t) * 20.4), (np.sin(t) * 18.4, 188, np.cos(t) * 18.4), (np.sin(t) * 9, 198, np.cos(t) * 9), (0, 201, 0)], 1.3), GOLD[:4], bias=.04, gloss=.4)
        w.clay((np.abs(q - 20.8) < 1.6) & (y > 172.5) & (y < 177), GOLD[:4], bias=.06, gloss=.4); IRONS = [0x1b1e26, 0x343a46, 0x5b6470, 0x8b949d]; w.clay(w.rod(199, 222, 1.8, 1.3) | w.line([(0, 213, 0), (6.5, 215, 0), (7.5, 226, 0)], 1.5, .7) | w.line([(0, 213, 0), (-6.5, 215, 0), (-7.5, 226, 0)], 1.5, .7) | w.cap((0, 220, 0), (0, 232, 0), 1.8, .6), IRONS, bias=.06, gloss=.4); w.clay((q > 19) & (q < 27.5) & (w.Z > 0) & (np.abs(a) < 1.15) & (np.abs(y - 173.6 + .12 * (q - 19)) < 1.3), [0x15171d, 0x22262f, 0x343a46, 0x4b535f], bias=.1, gloss=.3); w.clay(w.ell((0, 207, 0), (4, 3, 4)), GOLD[:4], bias=.1)
        for j in range(12): t = j * .5236; w.clay(w.line([(np.sin(t) * 2, 206, np.cos(t) * 2), (np.sin(t) * 6.5, 203, np.cos(t) * 6.5), (np.sin(t) * 8.5, 194, np.cos(t) * 8.5)], 1.4, .7), [0x10131d, 0x1f2637, 0x36435c], bias=.1)
        for s in (1, -1): k = np.abs(np.hypot(w.X, w.Z + 1) - 21.6) < 1.5; side = k & (s * a > 1.05) & (s * a < 2.9) & (y > 138) & (y < 176); w.clay(side, [0x15171d, 0x22262f, 0x343a46, 0x4b535f], bias=.06, gloss=.4); w.nudge(side & ((y + 2 * (np.floor(a * 8) % 2)) % 5 < 1.2), -2)          # 목을 가리는 비늘
    w.Y = w.Y + 10; w.finish(); k = w.on & (~v.on | (w.Y > 181)); v.on |= k; v.c[k] = w.c[k]; v.kind[k] = 0; v.g[k] = 0; v.s[k] = w.s[k]
_made = {}
def pair(i):
    if i not in _made: _made[i] = carve(i)
    return _made[i]
CLOTH = ([0x1c2c48, 0x2b4468, 0x41638c, 0x6488ae], [0x541612, 0x7e231a, 0xa63a28, 0xc65c40], [0x6e4a14, 0x9c6e20, 0xc69638, 0xe2bc62])          # 금줄에 묶은 빛깔 천(청, 적, 황)
def rope(h0=82, h1=82, long=260, sag=17, cut=0, seed=3):
    """금줄 한 도막 (원점: 두 끝의 가운데 땅, x 축을 따라). 왼새끼에 한지와 빛깔 천을 끼우고 가운데가 처진다. h0, h1 두 끝의 높이, cut 왼쪽 끝에서 비우는 길이(장승의 몸통)"""
    L = long / 2; top = max(h0, h1) + 6; low = min(h0, h1) - sag - 30; v = Vox((-int(L) - 2, low, -9), (int(L) + 2, top, 9), seed); y0 = lambda x: h0 + (h1 - h0) * (x + L) / long - 4 * sag * ((x + L) / long) * (1 - (x + L) / long); u = y0(v.X); d = np.hypot((v.Y - u) * (.86 if h0 != h1 else 1), v.Z); m = (d < 2.5) & (v.X > -L + cut); v.clay(m, HEMP, bias=.06); t = np.arctan2(v.Z, v.Y - u); v.nudge(m & (((v.X * 1.0 - t * 1.6 + 900) % 5.0) < 1.6), -2); g = np.random.default_rng(seed)
    for n, x in enumerate(np.arange(-L + cut + 22, L - 12, 30)):
        x += g.random() * 10 - 5; p = v.part(x - 9, x + 11, low, top, -7, 7); y = float(y0(x))
        if n % 3 == 1:          # 빛깔 천: 묶어 늘어뜨린 두 가닥
            c = CLOTH[(n // 3 + seed) % 3]; p.clay(p.ell((x, y, 0), (2.6, 3.4, 3.4)), c, bias=.1)
            for s in (-1, 1): R = 13 + 8 * g.random(); p.clay(p.line([(x + s, y - 2, .6 * s), (x + s * 2.4, y - R * .55, 1.6 * s), (x + s * 3.2 + g.random() * 2 - 1, y - R, .8 * s)], 1.9, 1.3) & (np.abs(p.Z - .9 * s) < 1.2), c, bias=.06)
        else:
            strip(p, x, y - 1.5, 0, .25 * np.sin(n * 2.1), 14 + 5 * g.random())
            for j in range(4): z = (j - 1.5) * 1.2; p.clay(p.cap((x - 4 + j, y, z), (x - 6.5 + j * 2.4, y - 7 - 3 * g.random(), z * 2.2), .75, .5), HEMP[2:], bias=.05)
    return v
def pole():
    """솟대: 껍질 벗긴 장대 위에 나무로 깎은 새. 허리에 금줄을 감았다 (원점: 밑동)"""
    v = Vox((-9, 0, -20), (9, 166, 24), 21); g = np.random.default_rng(21); bend = lambda y: 1.3 * np.sin(y * .031 + .6) * np.clip(y / 30, 0, 1); cx = bend(v.Y); a = np.arctan2(v.X - cx, v.Z); q = np.hypot(v.X - cx, v.Z); R = np.interp(v.Y, [0, 10, 80, 146], [3.6, 3., 2.7, 2.]); log = (q < R) & (v.Y < 146); GREY = [0x2e2622, 0x463a32, 0x5f5044, 0x7a6856, 0x95826b, 0xae9b81]; wood(v, log, v.Y * .8, a * 7, GREY, 2.7)
    x0 = float(bend(146.)); bird = v.ell((x0, 149, -1), (4.4, 4.6, 9.5), 2.4) | v.cap((x0, 150, 5), (x0, 157, 9.5), 2.7, 2.2) | v.ell((x0, 158.5, 11), (2.9, 2.9, 3.6)) | v.cap((x0, 158, 13), (x0, 156.6, 19.5), 1.4, .6) | (np.abs(v.X - x0) < 3.2 - .05 * (v.Z + 8)) & (np.abs(v.Y - 149.5 + (v.Z + 8) * .22) < 1.3) & (v.Z < -7) & (v.Z > -18); v.clay(bird & ~log, [0x4a3626, 0x66492f, 0x845f3b, 0xa37a4c, 0xbf9562], bias=.05, blot=.24); v.nudge(bird & (np.abs(np.abs(v.X - x0) - 3.4) < .7) & (np.abs(v.Y - 149.5) < .7) & (v.Z > -8) & (v.Z < 4), -2)          # 날개를 새긴 금
    for s in (-1, 1): v.put(v.ell((x0 + s * 2.6, 159.4, 12), (.7, .8, .8)), INK)
    yy = lambda n: 78.5 + n * 4.2; w = Vox(v.lo, v.lo + np.array(v.n), 4)
    for n in range(3): k = (np.hypot(q - 3.9, v.Y - yy(n) - 1. * np.sin(a + n * 2)) < 2.1) & ~v.on; w.clay(k, HEMP, bias=.06); w.nudge(k & (((a * 5 + v.Y * .9 + 400) % 3.4) < 1.1), -2)
    strip(w, 1.5, 78, 5.2, .3, 17); w.clay(w.line([(-3.5, 78, 4), (-5, 70, 5), (-4.4, 63, 4.6)], 1.2, .7), HEMP[1:], bias=.05); w.finish(); k = w.on & ~v.on; v.on |= k; v.c[k] = w.c[k]; v.kind[k] = 0
    for n in range(5): t = n * 1.2566 + .4; r = 3.2 + 1.8 * g.random(); m = v.ell((np.sin(t) * 5, r * .2, np.cos(t) * 5), (r * 1.1, r * .8, r), 2.4) & ~v.on; v.on |= m; crag(v, m, n + 70, ROCK + TOP[:1], deep=1., moss=.3)
    return v
def heap(seed, r=44, h=46):
    """돌무더기: 고개를 넘는 이들이 하나씩 얹은 돌"""
    v = Vox((-r - 6, 0, -r - 6), (r + 6, h + 14, r + 6), seed); g = np.random.default_rng(seed); n = 74
    for i in range(n):
        k = i / n; ring = (1 - k) ** .62; t = i * 2.39996; d = ring * (r - 6) * (.72 + .28 * g.random()); y = h * (1 - ring ** 1.5) * .95; R = 5 + 4.2 * g.random() * (1 - .45 * k); m = v.ell((np.sin(t) * d, y + R * .35, np.cos(t) * d), (R * (1 + .3 * g.random()), R * .66, R), 2.6) & ~v.on & (v.Y > 0); v.on |= m; crag(v, m, seed * 7 + i, ROCK + TOP[:2], deep=1.1, moss=.28)
    for i in range(3): m = v.ell((1.2 * np.sin(i * 2.2), h + 1 + i * 4.4, 1.2 * np.cos(i * 2.2)), (4.6 - i * 1.1, 2.4, 4.2 - i), 2.6) & ~v.on; v.on |= m; crag(v, m, seed + i, TOP[:3] if len(TOP) > 2 else TOP, deep=1.)
    return v
ALL = dict(**{f'guard_{i}': ((lambda i=i: pair(i)[0]), .025) for i in range(5)}, **{f'lit_{i}': ((lambda i=i: pair(i)[1]), .025) for i in range(5)}, taut_a=(lambda: rope(124, 82, 260, 15, 19, 5), .025), taut_b=(rope, .025), pole=(pole, .025), heap_a=(lambda: heap(3), .025), heap_b=(lambda: heap(8, 34, 30), .025))
HIGH = {'taut_a', 'taut_b', *(f'lit_{i}' for i in range(5))}; TINT = {}; SHADY = {}; EASE = dict(**{f'guard_{i}': 1 for i in range(5)}, **{f'lit_{i}': 1 for i in range(5)}, taut_a=1, taut_b=1, pole=1, heap_a=2, heap_b=2); FAR = dict(**{f'guard_{i}': 1 for i in range(5)}, heap_a=1, heap_b=1)
