"""새 마을의 건물과 물건을 실제 크기의 복셀 덩어리(한 칸 5cm)로 빚는다. 비율과 배치를 보려고 만든 밑모형이다.
앞은 +z, 가운데 아래가 (0, 0, 0). 치수는 town.py 의 HOUSE 에서 읽는다."""
import numpy as np
import town as T
from shapes import *

H = T.HOUSE
def size(id): h = H[id]; return h['body'][0], h['body'][1], h['roof'][0] / 2, h['roof'][1] / 2, h['eave'], h['ridge']
def gourd(v, x, y, z, s=1.): v.paint(v.e((x, y, z), (.15 * s, .15 * s, .15 * s)) | v.e((x, y + .19 * s, z), (.09 * s, .10 * s, .09 * s)), CREAM, .3 + .5 * v.soft); v.paint(v.cyl(x, z, y + .26 * s, y + .36 * s, .03), LEAF[:2], .5)
def basket(v, x, y, z, r, h, fill): m = v.cyl(x, z, y, y + h, r * .82, r); v.paint(m, STRAW[:4], ((v.y / .05).astype(int) % 2) * .4 + .3 * v.rough); v.paint(v.e((x, y + h, z), (r * .86, h * .45, r * .86)) & (v.y > y + h - .03), fill, v.rough)

def shop():
    w, d, a, b, e, r = size('shop'); v = Mass(-4.5, 4.5, 0, 5.9, -3.1, 4.1, 3); P = walls(v, w, d, 0, e + .1, 3); q = d / 2; W = w / 3
    door(v, P[1] + .32, P[2] - .32, .18, 2.08, q); v.paint(v.b(P[1] + .1, P[2] - .1, 0, .2, q - .1, q + .42), STONE[2:], v.soft)
    for k in (0, 2):                                # 양옆 칸은 물건을 늘어놓은 가게
        hollow(v, P[k] + .16, P[k + 1] - .16, .82, 2.2, q - 1.1, q + .3)
        for y in (.80, 1.36, 1.84): v.paint(v.b(P[k] + .16, P[k + 1] - .16, y, y + .06, q - 1.05, q - .35 if y > 1 else q + .28), OAK[2:], v.rough)
        rs = np.random.default_rng(4 + k)
        for y in (.88, 1.42):
            for i in range(6): x = P[k] + .34 + i * .29; c = [CLAY, INDIGO, STRAW, RED, JADE, CREAM][rs.integers(6)]; s = .09 + .04 * rs.random(); z = q - .55 if y > 1 else q - .12; v.paint(v.cyl(x, z, y, y + .2 + .1 * rs.random(), s, s * .8), c, .3 + .5 * v.rough)
    # 차양: 감빛과 미색 줄무늬 천. 장대 둘로 받친다
    y0, y1, z1 = 2.46, 2.05, q + 1.75; k = np.clip((v.z - q) / (z1 - q), 0, 1); sag = .07 * np.sin(np.pi * np.clip((v.x + 3.3) / 4.4, 0, 1)); y = y0 + (y1 - y0) * k - sag * k; aw = (v.x > -3.3) & (v.x < 1.1) & (v.z > q) & (v.z < z1); stripe = (((v.x + 3.3) / .44).astype(int) % 2) == 0
    for m, c in ((aw & stripe, AMBER), (aw & ~stripe, CREAM)): v.paint(m & (np.abs(v.y - y) < .045), c, .4 + .4 * v.soft); v.paint(m & (v.z > z1 - .06) & (v.y < y + .02) & (v.y > y - .20 - .05 * np.cos(v.x * 14.3)), c, .3 + .3 * v.soft)
    for x in (-3.25, 1.05): v.paint(v.r((x, 0, z1 - .04), (x, y1 + .1, z1 - .04), .055), OAK[3:], v.rough)
    straw(v, a, b, e, r, seed=2)
    for x, z, s in ((-1.7, 1.55, 1.5), (-2.25, 1.15, 1.1), (1.9, 1.25, 1.35), (.9, 1.8, 1.1), (2.5, .7, 1.0)):          # 지붕 위의 박과 넝쿨
        k = np.clip(abs(z) / b, 0, 1); y = e + .4 + (r - e - .4) * (1 - k ** 1.5); v.paint(v.e((x, y + .06 * s, z), (.20 * s, .17 * s, .20 * s)), CREAM, .35 + .5 * v.soft)
        for t in range(7): an = t * 2.4 + x; v.paint(v.e((x + np.sin(an) * .34 * s, y - .02 - np.cos(an) * .20, z + np.cos(an) * .34 * s), (.13, .07, .12)), LEAF, v.rough)
    for i, x in enumerate((1.5, 1.85, 2.2, 2.75)): ropeline(v, (x, e + .06, q + .5), (x, 2.1 - .1 * (i % 2), q + .5), 0); gourd(v, x, 1.86 - .1 * (i % 2), q + .5, .85) if i < 3 else v.paint(v.e((x, 1.95, q + .5), (.12, .26, .12)), LEAF, v.rough)
    return v

def smith():
    w, d, a, b, e, r = size('smith'); v = Mass(-4.1, 4.1, 0, 6.0, -3.1, 3.6, 5); q = d / 2; h = w / 2
    v.paint(v.b(-h, h, 0, .1, -q, q + .5), STONE[1:4], v.soft); stones(v, v.b(-h, h, 0, 1.1, -q, -q + .36) | v.b(-h, -h + .36, 0, 1.1, -q, q) | v.b(h - .36, h, 0, 1.1, -q, q), seed=8); up = v.b(-h, h, 1.1, e + .1, -q, -q + .2) | v.b(-h, -h + .2, 1.1, e + .1, -q, .3) | v.b(h - .2, h, 1.1, e + .1, -q, q); planks(v, up, OAK[:4], .26)
    for x in (-h + .14, 0, h - .14):
        for z in (-q + .14, q - .14): v.paint(v.cyl(x, z, 0, e + .1, .16, .14), OAK[1:4], v.rough)
    for z in (-q + .14, q - .14): v.paint(v.b(-h, h, e - .16, e + .1, z - .13, z + .13), OAK[:3], v.rough)
    # 화덕과 풀무, 굴뚝
    c = (-1.75, -.9); m = v.e((c[0], .1, c[1]), (1.05, 1.62, .95), 2.6) & (v.y > 0); v.put(m, CLAY, grain=.3); mouth = v.b(c[0] - .36, c[0] + .36, .55, 1.18, c[1] + .2, c[1] + 1.2) & (np.hypot((v.x - c[0]) / .36, np.maximum(0, v.y - .8) / .38) < 1); v.on &= ~mouth; v.paint(mouth & (v.z < c[1] + .55), [0xff8a2a, 0xffb347, 0xffe08a], v.rough, .95); v.paint(v.b(c[0] - .55, c[0] + .55, .36, .5, c[1] + .6, c[1] + 1.12), STONE[2:], v.soft)
    v.paint(v.b(-.35, .55, .12, .72, -1.5, -.6), OAK[2:], v.rough); v.paint(v.r((.55, .5, -1.05), (1.0, .62, -1.05), .045), OAK[1:3], .5)
    stones(v, v.b(c[0] - .42, c[0] + .42, 1.2, 5.5, -q - .15, -q + .75), CLAY[:3] + STONE[2:4], (.3, .2), 4); v.paint(v.b(c[0] - .52, c[0] + .52, 5.45, 5.66, -q - .25, -q + .85), STONE[1:4], v.soft); v.on &= ~v.b(c[0] - .22, c[0] + .22, 5.3, 6, -q + .08, -q + .52)
    # 작업대와 걸어 둔 연장
    v.paint(v.b(1.0, 2.7, .78, .9, -1.7, -.9), OAK[2:], v.rough); v.paint(v.b(1.1, 1.24, 0, .8, -1.6, -1.0) | v.b(2.5, 2.64, 0, .8, -1.6, -1.0), OAK[1:3], v.rough)
    for i, x in enumerate((.75, 1.15, 1.6, 2.05, 2.5)): v.paint(v.b(x, x + .06, 1.2, 1.95, -q + .2, -q + .28), OAK[3:], .5); v.paint(v.b(x - .12, x + .18, 1.9, 2.05 + .06 * (i % 2), -q + .2, -q + .32), IRON[1:], v.rough)
    shingle(v, a, b, e, r, [(-2.9, .55, .26), (-.4, .62, .22), (1.3, .5, .27), (2.9, .62, .24), (.5, -.55, .26), (2.3, -.6, .25), (-3.2, -.5, .22)]); stones(v, v.b(c[0] - .42, c[0] + .42, 3.0, 5.5, -q - .15, -q + .75), CLAY[:3] + STONE[2:4], (.3, .2), 4)
    # 처마에 매단 큰 칼 간판
    ropeline(v, (2.0, e + .1, q + .55), (2.0, 2.2, q + .55), 0); v.paint(v.b(1.3, 1.62, 2.02, 2.16, q + .5, q + .6), OAK[1:3], .6); v.paint(v.b(1.62, 1.70, 1.94, 2.24, q + .47, q + .63), AMBER, .7); v.paint(v.b(1.70, 2.72, 2.03, 2.17, q + .51, q + .59) | v.b(2.72, 2.84, 2.07, 2.17, q + .51, q + .59), [0x8f97a8, 0xb9c0cc, 0xdfe4ea], .3 + (v.y - 2.02) * 5); return v

def store():
    w, d, a, b, e, r = size('store'); v = Mass(-3.6, 3.6, 0, 5.7, -3.0, 3.6, 7); q = d / 2; h = w / 2; f = H['store']['base']
    stones(v, v.b(-h - .25, h + .25, 0, f, -q - .25, q + .25), STONE, (.62, .36), 2); walls(v, w, d, f, e + .1, 4, 3, post=.24, foot=0, plank=True, wood=OAK)
    v.paint(v.b(-1.02, 1.02, 0, f * .5, q, q + .85), STONE[3:], v.soft); v.paint(v.b(-1.02, 1.02, 0, f, q, q + .5), STONE[2:], v.soft)
    m = v.b(-1.15, 1.15, f, f + 2.12, q - .1, q + .1); v.on &= ~v.b(-1.15, 1.15, f, f + 2.12, q - .02, q + .3); planks(v, m & (v.z < q), OAK[:3], .30); v.paint(m & (v.z < q + .06) & ((np.abs(v.x) > 1.05) | (v.y > f + 2.0) | (np.abs(v.x) < .03)), DARK, v.rough)
    for y in (f + .42, f + 1.02, f + 1.62): v.paint(v.b(-1.02, 1.02, y, y + .11, q - .04, q + .05), IRON, v.rough * .6)
    v.paint(v.b(-.24, .24, f + .92, f + 1.24, q, q + .12), [0xa07a2c, 0xcaa03e, 0xe6c25e], .3 + .5 * v.rough); v.paint(v.b(-.10, .10, f + .78, f + .96, q, q + .14), IRON[1:], .5)
    for s in (-1, 1):                               # 바람이 드나드는 창살
        x = s * 1.98; hollow(v, x - .36, x + .36, 1.75, 2.3, q - .3, q + .2)
        for i in range(5): v.paint(v.b(x - .33 + i * .15, x - .26 + i * .15, 1.75, 2.3, q - .06, q + .02), OAK[1:3], .6)
    kiwa(v, a, b, e, r, lift=.16); return v

def portal():
    w, _, a, b, e, r = size('portal'); v = Mass(-2.5, 2.5, -.1, 3.9, -1.7, 1.7, 9); n = nd.gaussian_filter(v.rough, 5); n = (n - n.mean()) / n.std() * .05
    v.put(v.cyl(0, 0, 0, .14, 2.3, 2.2, 2.6), STONE[:4], grain=.3)
    for s in (-1, 1): lean = s * .05 * v.y; v.put((np.abs((v.x - s * 1.55 + lean) / (.52 + n)) ** 5 + np.abs(v.z / (.82 - .04 * v.y + n)) ** 5 < 1) & (v.y > 0) & (v.y < e + .1), STONE[1:5], grain=.35)
    cap = np.abs(v.x / (2.2 + n * 1.5)) ** 3.4 + np.abs((v.y - (e + .55) - .05 * v.x) / (.56 + n)) ** 3 + np.abs(v.z / (1.32 + n * 1.5)) ** 3.4 < 1; v.put(cap, STONE[1:], grain=.35, up=.35); v.tint(cap & (v.y > r - .28) & (v.soft > .62), [0x6f6d46, 0x8b8650])
    # 문 안의 푸른 빛과, 덮개돌에 새긴 북두칠성 별자리 구멍
    sw = np.hypot(v.x / 1.0, (v.y - 1.25) / 1.25); an = np.arctan2(v.y - 1.25, v.x); f = .5 + .5 * np.sin(an * 3 + sw * 9); v.paint(v.b(-1.12, 1.12, .12, e + .05, -.06, .06) & ~v.on, [0x2566d8, 0x3f8cf2, 0x6cb8ff, 0xb4e2ff], np.clip(.25 + .55 * f * (1.2 - sw) + .2 * v.rough, 0, .99), .9)
    star = [(-1.55, .55), (-1.0, .30), (-.55, .10), (-.05, -.05), (.25, -.50), (.95, -.42), (.98, .16)]
    for x, z in star: m = cap & (np.hypot(v.x - x, v.z - z) < .13) & (v.y > r - .62) & ~np.roll(cap, -2, 1); v.paint(m, FLAME, .7, 1.)
    for x, y in ((-1.3, .42), (-.85, .60), (-.42, .66), (.02, .62), (.28, .28), (.86, .32), (.95, .70)): m = cap & (np.hypot(v.x - x, v.y - e - y + .06) < .085) & (v.z > .7) & ~np.roll(cap, -2, 2); v.paint(m, FLAME, .7, 1.)
    for i in range(9): an = i * .7; v.put(v.e((np.sin(an) * 2.25, .06, np.cos(an) * 1.5), (.2, .16, .16)), STONE[2:], grain=.4)
    return v

def board():
    w, d, a, b, e, r = size('board'); v = Mass(-1.8, 1.8, 0, 3.2, -.8, .8, 4)
    for s in (-1, 1): v.paint(v.cyl(s * 1.36, 0, 0, e + .1, .12, .11), OAK[1:4], v.rough); v.put(v.e((s * 1.36, .06, 0), (.28, .2, .28)), STONE[2:], grain=.4)
    planks(v, v.b(-1.28, 1.28, .72, 2.02, -.07, .05), OAK[1:], .22, False); v.paint(v.b(-1.36, 1.36, 2.0, 2.12, -.09, .09) | v.b(-1.36, 1.36, .64, .74, -.09, .09), OAK[:3], v.rough)
    for i, (x, y, pw, ph, c) in enumerate(((-.92, 1.40, .23, .34, RED), (-.38, 1.28, .22, .31, INDIGO), (.14, 1.46, .22, .32, JADE), (.66, 1.30, .24, .35, AMBER), (1.05, 1.66, .13, .19, RED), (-.36, 1.84, .16, .10, CLAY))):          # 현상수배: 글자 없이 얼굴만
        p = v.b(x - pw, x + pw, y - ph, y + ph, .05, .11); v.paint(p, CREAM, .3 + .6 * v.soft)
        if ph > .15: v.paint(p & (np.hypot((v.x - x) / (pw * .66), (v.y - y - .03) / (ph * .52)) < 1), c, .6); v.paint(p & (np.abs(np.abs(v.x - x) - pw * .28) < .035) & (np.abs(v.y - y - .06) < .035), CREAM, .9); v.paint(p & (v.y > y + ph - .07) & (np.abs(v.x - x) < .05), IRON, .5)
    kiwa(v, a, b, e + .02, r, lift=.10, sag=1.1); return v

def chief():
    w, d, a, b, e, r = size('chief'); f = H['chief']['base']; v = Mass(-5.1, 5.1, 0, 6.7, -3.8, 4.0, 11); q = d / 2; h = w / 2
    stones(v, v.b(-4.5, 4.5, 0, f, -3.05, 3.05), STONE[1:], (.75, .33), 6); v.paint(v.b(-4.55, 4.55, f - .12, f, -3.1, 3.1), STONE[3:], v.soft)
    for i in range(3): v.paint(v.b(-1.0, 1.0, 0, f * (3 - i) / 4, 3.0, 3.35 + .3 * i), STONE[3:], v.soft)
    P = walls(v, w, d, f, e + .1, 5, 3, cols=LIME, post=.22, foot=.2); hollow(v, P[1] + .14, P[4] - .14, f + .45, e - .24, -.6, q + .2, MUD)          # 가운데 세 칸은 대청
    for x in P[2:4]: v.paint(v.b(x - .1, x + .1, f, e, q - .2, q), OAK[1:4], v.rough)
    v.paint(v.b(P[1], P[4], f + .34, f + .48, -.6, q + .75), OAK[2:], hsh(grid(v.z, .22), 3) * .7 + .2 * v.rough); v.on &= ~v.b(P[1] + .1, P[4] - .1, f, f + .3, q - .4, q + .74); v.paint(v.b(P[1], P[4], f, f + .3, q - .5, q - .4), DARK, .5)
    for x in (P[1] + .1, 0, P[4] - .1): v.paint(v.b(x - .08, x + .08, f, f + .36, q + .55, q + .7), OAK[1:3], .5)
    for k in (1, 2, 3): door(v, P[k] + .24, P[k + 1] - .24, f + .48, e - .5, -.6, 2 + (k == 2), .55)
    for k in (0, 4): door(v, P[k] + .32, P[k + 1] - .32, f + .92, e - .55, q, 2, .5, low=.0)
    kiwa(v, a, b, e, r, gable=a - 1.75, lift=.34); return v

def pavilion():
    w, d, a, b, e, r = size('pavilion'); f = H['pavilion']['base']; v = Mass(-2.8, 2.8, -.3, 5.7, -2.8, 3.4, 13); h = w / 2
    for x in (-h, 0, h):
        for z in (-h, 0, h):
            if x or z: v.put(v.e((x, .05, z), (.26, .24, .26)), STONE[2:], grain=.4); v.paint(v.cyl(x, z, 0, f, .11), OAK[1:3], v.rough)
            if (x or z) and (abs(x) == h and abs(z) == h or not (x == 0 and z == h)): v.paint(v.cyl(x, z, f, e + .08, .12), RED, .3 + .5 * v.rough)
    v.paint(v.b(-h - .28, h + .28, f - .16, f, -h - .28, h + .28), OAK[2:], hsh(grid(v.x, .24), 2) * .7 + .2 * v.rough)
    ring = lambda y0, y1, t: (v.y > y0) & (v.y < y1) & (np.maximum(np.abs(v.x), np.abs(v.z)) < h + t) & (np.maximum(np.abs(v.x), np.abs(v.z)) > h - t); gap = ~((np.abs(v.x) < .8) & (v.z > 0))
    v.paint(ring(f + .52, f + .62, .07) & gap, RED, .6); v.paint(ring(f + .2, f + .27, .05) & gap, JADE, .5); v.paint(ring(f, f + .52, .035) & gap & (((v.x + v.z + 50) % .32) < .07), JADE, .4)
    v.paint(ring(e - .22, e + .06, .12), JADE, .3 + .5 * (((v.x + v.z + 50) % .5) < .25)); v.paint(ring(e - .05, e + .06, .16), RED, .5)
    for i in range(4): v.paint(v.b(-.6, .6, 0, f - .2 * i - .1, h + .24 + .28 * i, h + .54 + .28 * i), STONE[3:], v.soft)
    kiwa(v, a, b, e, r, point=True, lift=.42); return v

def inn():
    w, d, a, b, e, r = size('inn'); ww, wd = H['inn']['wing']; v = Mass(-4.6, 4.6, 0, 5.2, -2.8, 6.1, 15); q = d / 2; h = w / 2; cx, cz = -h + ww / 2, q + wd / 2
    P = walls(v, w, d, 0, e + .1, 4, 2); walls(v, ww, wd + .4, 0, e + .1, 2, 2, cx=cx, cz=cz - .2); zf = q + wd
    hollow(v, P[2] + .14, P[3] - .14, .5, 2.2, q - 1.6, q + .3); v.put(v.b(P[2] + .14, P[3] - .14, .0, .62, q - .9, q + .05), CLAY, grain=.3)          # 부엌: 가마솥 둘
    for x in (P[2] + .5, P[3] - .5): v.paint(v.e((x, .66, q - .42), (.32, .20, .32)) & (v.y > .6), IRON, .5); v.paint(v.cyl(x, q - .42, .84, .9, .30, .1), IRON[1:], .6); m = v.b(x - .16, x + .16, .14, .42, q - .2, q + .1); v.on &= ~m; v.paint(m & (v.z < q - .1), [0xff7a24, 0xffae45, 0xffd980], v.rough, .9)
    door(v, P[3] + .28, P[4] - .28, .46, 2.1, q, 2, .55); v.paint(v.b(P[3], P[4], .32, .45, q, q + .72), OAK[2:], hsh(grid(v.z, .2), 1) * .7 + .2 * v.rough)
    for x in (P[3] + .12, P[4] - .12): v.paint(v.b(x - .07, x + .07, 0, .34, q + .5, q + .66), OAK[1:3], .5)
    door(v, cx - .62, cx + .62, .46, 2.1, zf, 2, .55); v.paint(v.b(cx - ww / 2, cx + ww / 2, .32, .45, zf, zf + .6), OAK[2:], v.rough)
    xs = cx + ww / 2                                   # 날개채의 안마당 쪽 문
    for i, (z0, z1) in enumerate(((q + .55, q + 1.95),)): m = (v.z > z0) & (v.z < z1) & (v.y > .46) & (v.y < 2.1); v.paint(m & (np.abs(v.x - xs) < .06), PAPER, v.soft, .55); v.paint(m & (v.x > xs - .02) & (v.x < xs + .1) & ((((v.z - z0) % .7) < .07) | ((v.y % .24) < .05) | (((v.z - z0) % .175) < .05)), OAK[1:3], .6)
    straw(v, a, b, e, r, seed=5); straw(v, (wd + 3.4) / 2, ww / 2 + .66, e, r - .25, cx=cx, cz=cz - .9, turn=True, seed=6)
    for x, z in ((P[3], q + .62), (cx + .9, zf + .5)): ropeline(v, (x, e + .05, z), (x, 2.12, z), 0); v.paint(v.cyl(x, z, 1.78, 2.1, .15, .13), AMBER, .5 + .4 * v.rough, .55)          # 청사초롱 대신 등롱
    return v

def mill():
    w, d, a, b, e, r = size('mill'); v = Mass(-2.6, 2.6, 0, 4.6, -2.7, 2.7, 17); q = d / 2; h = w / 2; walls(v, w, d, 0, e + .1, 2, 2, plank=True, foot=0); stones(v, v.b(-h - .06, h + .06, 0, .55, -q - .06, q + .06), seed=4); hollow(v, -1.35, -.1, .06, 2.0, q - 1.2, q + .3); door(v, .45, 1.25, 1.0, 1.8, q, 1, .35, low=0)
    v.paint(v.cyl(-.7, q - .7, 0, .5, .34, .38), STONE[2:], v.soft); v.paint(v.r((-.7, .6, q - .7), (-.7, 1.7, q - .75), .07), OAK[2:], .5); v.paint(v.r((h - .3, 1.05, 0), (h + .75, 1.05, 0), .10), OAK[1:3], v.rough); straw(v, a, b, e, r, seed=9); return v
def wheel():
    R = H['mill']['wheel'] / 2; v = Mass(-.55, .55, -R - .1, R + .1, -R - .1, R + .1, 18); q = np.hypot(v.y, v.z); an = np.arctan2(v.y, v.z)
    for s in (-1, 1): v.paint((np.abs(v.x - s * .36) < .06) & (q < R) & (q > R - .28), OAK[1:4], v.rough); v.paint((np.abs(v.x - s * .36) < .05) & (q < R - .2) & (np.abs(np.sin(an * 4)) * q < .07), OAK[1:4], v.rough)
    v.paint((np.abs(v.x) < .36) & (q > R - .34) & (q < R + .02) & (np.abs(np.sin(an * 8)) * q < .05), OAK[2:], v.rough); v.paint((np.abs(v.x) < .5) & (q < .17), OAK[:3], v.rough); return v

def gate():
    w, d, a, b, e, r = size('gate'); v = Mass(-2.9, 2.9, 0, 5.1, -1.7, 1.9, 19)
    for s in (-1, 1):
        v.put(v.b(s * 1.45 - .28, s * 1.45 + .28, 0, .34, -.3, .3), STONE[2:], grain=.4); v.paint(v.b(s * 1.45 - .18, s * 1.45 + .18, .3, e + .1, -.18, .18), RED, .2 + .6 * v.rough); stones(v, v.b(min(s * 1.62, s * 2.42), max(s * 1.62, s * 2.42), 0, 2.1, -.34, .34), STONE[1:], (.42, .26), 5); v.paint(v.b(min(s * 1.6, s * 2.5), max(s * 1.6, s * 2.5), 2.1, 2.28, -.46, .46), KIWA, .3 + .5 * (((v.x + 9) % .3) < .15))
        planks(v, v.b(s * 1.24 - .05, s * 1.24 + .05, .08, 2.62, -1.42, -.2), OAK[1:4], .3); v.paint(v.b(s * 1.24 - .08, s * 1.24 + .08, .6, .72, -1.42, -.2) | v.b(s * 1.24 - .08, s * 1.24 + .08, 1.9, 2.02, -1.42, -.2), IRON, .6)
    v.paint(v.b(-1.9, 1.9, 2.72, 2.98, -.16, .16), RED, .3 + .5 * v.rough); v.paint(v.b(-2.2, 2.2, e - .1, e + .12, -.3, .3), JADE, .2 + .6 * (((v.x + 9) % .5) < .25)); v.paint(v.b(-.62, .62, 2.6, 3.04, .16, .24), OAK[:2], .5); v.paint(v.b(-.54, .54, 2.68, 2.96, .22, .28), INDIGO, .4); v.paint(v.b(-1.27, 1.27, 0, .10, -.2, .2), OAK[1:3], .6)
    v.paint((np.hypot(v.x, (v.y - 2.82) / 1.) < .10) & (v.z > .2) & (v.z < .32), FLAME, .8, .9); kiwa(v, a, b, e + .06, r, lift=.26); return v

def tree():
    """당산나무(느티나무) 줄기. 금줄과 오색 천을 둘렀다"""
    t = T.TREE; R, top = t['trunk'], 7.6; v = Mass(-4.2, 4.2, -.1, 8.2, -4.2, 4.2, 21); an = np.arctan2(v.z, v.x); q = np.hypot(v.x, v.z); y = np.clip(v.y, 0, 9); rr = np.interp(y, [0, .35, 1.0, 2.4, 4.0, 5.2], [1.42 * R, 1.14 * R, R * .96, R * .82, R * .80, R * .62]) * (1 + .09 * np.sin(an * 5 + y * .8) + .05 * np.sin(an * 9 - y * 1.7)); wood = (q < rr) & (v.y > 0) & (v.y < 5.2)
    for k, (a, up, out, r0) in enumerate(((.3, 7.4, 3.7, .40), (1.5, 7.9, 3.0, .38), (2.6, 7.0, 3.8, .42), (3.9, 7.7, 3.3, .38), (5.1, 6.9, 3.7, .40), (.9, 8.1, .9, .42))):
        P = [np.array([np.cos(a + .10 * j) * (.25 + (out - .25) * (j / 4) ** 1.25), 3.7 + (up - 3.7) * (j / 4) ** .82, np.sin(a + .10 * j) * (.25 + (out - .25) * (j / 4) ** 1.25)]) for j in range(5)]
        for j in range(4): wood |= v.r(P[j], P[j + 1], r0 * (1 - .19 * j), r0 * (1 - .19 * (j + 1)))
    ridge = .5 + .5 * np.sin(an * 11 + v.y * 1.3 + 2 * v.soft); v.paint(wood, [0x4a3433, 0x5d423b, 0x745446, 0x8c6853, 0xa07c62], .16 + .5 * ridge + .24 * v.rough); v.paint(wood & (v.y < 1.0) & (v.soft > .60), [0x66673c, 0x7d7c46], v.rough)
    ry = 1.42 + .07 * np.sin(an * 2 + 1); rope = (np.abs(v.y - ry) < .09) & (q < rr + .12) & (q > rr - .1); v.paint(rope, [0xb58c4e, 0xd4ac66, 0xecc983], .2 + .7 * (((an * 12 + v.y * 14) % 1.6) < .8))
    for i in range(12): a = i * .5236 + .1; k = np.interp(1.42, [1.0, 2.4], [R * .96, R * .82]) * 1.14 + .06; x, z = np.cos(a) * k, np.sin(a) * k; m = (np.hypot(v.x - x, v.z - z) < .13) & (v.y < 1.36) & (v.y > .92 - .07 * (i % 3)); v.paint(m & (q > rr), LIME[2:], .9)
    for i, (a, k) in enumerate(((.35, 2.3), (.7, 2.7), (1.45, 2.0), (2.5, 2.6), (2.75, 2.1), (3.8, 2.4), (4.1, 2.0), (5.0, 2.6), (5.35, 2.2), (6.0, 1.7))):          # 가지에 맨 오색 천
        x, z = np.cos(a) * k, np.sin(a) * k; c = (RED, INDIGO, AMBER, CREAM, JADE)[i % 5]; y1 = 5.5 + .12 * (i % 3); m = v.b(x - .10, x + .10, y1 - 1.5 - .25 * (i % 2), y1, z - .05, z + .05); v.paint(m, c, .3 + .5 * v.soft)
    return v
def crown():
    t = T.TREE; C, lo, hi = t['crown'], t['low'], t['high']; v = Mass(-C - .5, C + .5, lo - .5, hi + .3, -C - .5, C + .5, 23, m=10); r = np.random.default_rng(5); on = np.zeros(v.n, bool); lay = np.zeros(v.n); n = nd.gaussian_filter(v.rough, 1.5); n = (n - n.mean()) / n.std()
    B = [(0, hi - 1.7, 0, 2.6, 1.7), (1.4, hi - 2.3, 1.2, 2.3, 1.5), (-1.5, hi - 2.2, -1.0, 2.4, 1.5)] + [(np.cos(i * .785 + .2) * (C - 2.1), lo + 1.75 + .55 * np.sin(i * 2.3), np.sin(i * .785 + .2) * (C - 2.1), 2.15 + .2 * np.sin(i * 1.7), 1.45) for i in range(8)] + [(np.cos(i * 1.05) * 3.0, lo + 3.6 + .4 * np.sin(i * 3.1), np.sin(i * 1.05) * 3.0, 2.2, 1.5) for i in range(6)] + [(0, lo + 2.6, 0, 3.4, 1.9)]
    for x, y, z, a, b in B: q = np.sqrt(((v.x - x) / a) ** 2 + ((v.y - y) / b) ** 2 + ((v.z - z) / a) ** 2) + n * .075; m = (q < 1) & (v.y > y - b * .62); lay = np.where(m, np.maximum(lay, .30 + .62 * np.clip((v.y - y) / b * .5 + .5, 0, 1)), lay); on |= m
    on &= v.rough > .10; v.paint(on, [0x7a4a24, 0x99602a, 0xb87a30, 0xd0963a, 0xe3ad46, 0xf2c45a, 0xfbd878], np.clip(lay + n * .10 - .06, 0, .99)); return v
def seat():
    s = T.TREE['seat']; v = Mass(-s - .1, s + .1, 0, .62, -s - .1, s + .1, 25); q = np.hypot(v.x, v.z); an = np.arctan2(v.z, v.x); k = grid(an * s, .5); v.put((q < s - .3) & (v.y < .44), [0x8a5e38, 0x9c6d40, 0xb07f4b], grain=.3); m = (q < s) & (q > s - .52) & (v.y < .36); v.paint(m, STONE[1:5], .2 + .6 * hsh(grid(an * s + .2 * (v.y > .18), .46), grid(v.y, .18))); v.paint(m & (((an * s + .2 * (v.y > .18)) % .46) < .05), [0x3d3f52], 0); t = (q < s + .04) & (q > s - .56) & (v.y > .36) & (v.y < .50); v.paint(t, STONE[3:], .2 + .7 * hsh(k, 7)); v.on &= ~(t & (((an * s) % .5) < .05) & (v.y > .44)); return v

def arch():
    b = T.BRIDGE['arch']; L, w, up = b['long'] / 2, b['wide'] / 2, b['rise']; v = Mass(-w - .25, w + .25, -1.9, up + .7, -L - .1, L + .1, 27); u = np.abs(v.z) / L; top = up * (1 - np.clip(u, 0, 1) ** 2); hole = (np.abs(v.z) / 2.05) ** 2 + (np.maximum(0, v.y + 1.35) / 1.72) ** 2 < 1
    m = (np.abs(v.x) < w) & (u < 1) & (v.y < top) & (v.y > np.where(np.abs(v.z) < 2.3, -1.9, -.7)) & ~hole; stones(v, m, STONE, (.5, .28), 3); ring = m & ((np.abs(v.z) / 2.40) ** 2 + (np.maximum(0, v.y + 1.35) / 2.02) ** 2 < 1); v.paint(ring, STONE[3:], hsh(grid(np.arctan2(v.y + 1.35, v.z), .2), 3) * .8); v.paint(m & (v.y > top - .10), STONE[2:], .2 + .6 * hsh(grid(v.z, .5), grid(v.x, .72)))
    for s in (-1, 1): p = (np.abs(v.x - s * (w + .02)) < .15) & (u < 1) & (v.y > top - .15) & (v.y < top + .34 + .16 * (np.abs(((v.z + 20) % 1.28) - .64) < .14)); v.paint(p, STONE[2:], .2 + .6 * hsh(grid(v.z, .64), 5))
    return v
def plank():
    b = T.BRIDGE['plank']; L, w = b['long'] / 2, b['wide'] / 2; v = Mass(-w - .2, w + .2, -1.5, .9, -L - .1, L + .1, 29); top = b['rise'] * (1 - np.clip(np.abs(v.z) / L, 0, 1) ** 2)
    for x in (-w + .25, 0, w - .25): v.paint((np.hypot(v.x - x, v.y - top + .22) < .14) & (np.abs(v.z) < L), OAK[:3], v.rough)
    v.paint((np.abs(v.x) < w) & (np.abs(v.z) < L) & (v.y < top) & (v.y > top - .12) & (((v.z + 20) % .27) > .03), OAK[2:] + [0xd9a06a], hsh(grid(v.z, .27), 4) * .75 + .2 * v.rough)
    for s in (-1, 1):
        for z in (-L + .15, -L / 3, L / 3, L - .15): v.paint(v.cyl(s * (w - .08), z, -1.4 if abs(z) < L - .5 else -.4, .80, .085), OAK[1:3], v.rough)
        v.paint((np.abs(v.x - s * (w - .08)) < .055) & (np.abs(v.z) < L - .05) & (np.abs(v.y - .70 - top * .5) < .05), OAK[2:], v.rough)
    return v
def ford():
    b = T.BRIDGE['ford']; L, w = b['long'] / 2, b['wide'] / 2; v = Mass(-w - .3, w + .3, -1.2, .3, -L - .1, L + .1, 31); v.paint((np.abs(v.x) < w) & (np.abs(v.z) < L) & (v.y < .04) & (v.y > -.10) & (np.abs(v.x) > .02), OAK[2:] + [0xd9a06a], hsh(np.sign(v.x), 3) * .5 + .4 * v.rough)
    for z in (-1.0, 1.0): stones(v, v.e((0, -.6, z), (w * .8, .56, .34), 3), STONE, (.3, .2), 4)
    return v
def stairs():
    s = T.STAIR; w, L, n = s['wide'] / 2, (s['z0'] - s['z1']) / 2, s['n']; v = Mass(-w - .45, w + .45, 0, T.HIGH + .5, -L - .3, L + .3, 33); k = np.clip(np.floor((L - v.z) / (2 * L / n)) + 1, 0, n); top = k * T.HIGH / n + .02
    m = (np.abs(v.x) < w + .02) & (v.y < top) & (v.z < L) & (v.z > -L - .2); v.paint(m, STONE[2:], .15 + .6 * hsh(k, grid(v.x + k * .37, .8)) + .15 * v.rough); v.paint(m & ((v.x + k * .37 + 50) % .8 < .05), STONE[:2], .4)
    for q in (-1, 1): slope = np.clip((L - v.z) / (2 * L), 0, 1) * T.HIGH + .30; stones(v, (np.abs(v.x - q * (w + .2)) < .2) & (v.y < slope) & (np.abs(v.z) < L + .2), STONE[1:], (.62, .4), 9)
    return v
def rampart(k=0):
    v = Mass(-1.12, 1.12, 0, 2.3, -.5, .5, 35 + k); n = nd.gaussian_filter(v.rough, 2.); n = (n - n.mean()) / n.std(); m = (np.abs(v.x) < 1.1) & (v.y < 2.02) & (v.z < .26 - .07 * v.y + n * .035) & (v.z > -.4); stones(v, m, STONE, (.52, .34), 11 + k); v.paint((np.abs(v.x) < 1.1) & (v.y > 1.98) & (v.y < 2.16) & (np.abs(v.z + .06) < .33), STONE[3:], .2 + .7 * hsh(grid(v.x + .3 * k, .56), k)); v.tint(m & (v.soft > .68) & (v.y < 1.5), [0x5f6240, 0x77784a]); return v

# ---- 물건
def stand():
    v = Mass(-1.3, 1.3, 0, 1.0, -.6, .6, 41); v.paint(v.b(-1.2, 1.2, .46, .54, -.45, .45), OAK[2:], v.rough); [v.paint(v.cyl(x, z, 0, .48, .05), OAK[1:3], .5) for x in (-1.1, 1.1) for z in (-.36, .36)]; v.paint(v.b(-1.2, 1.2, .30, .46, .40, .46), INDIGO, .3 + .4 * v.soft)
    for x, f in ((-.86, [0xc23a2c, 0xdc5a3a]), (-.30, [0xe08a2e, 0xf0a640]), (.28, [0x7a4a2a, 0x966038]), (.86, LEAF)): basket(v, x, .54, 0, .25, .17, f)
    return v
def crates():
    v = Mass(-.85, .85, 0, 1.5, -.6, .6, 43)
    for x0, x1, y0, y1, z0, z1 in ((-.75, .05, 0, .62, -.45, .45), (.10, .74, 0, .52, -.4, .4), (-.58, .10, .62, 1.14, -.38, .30)): m = v.b(x0, x1, y0, y1, z0, z1); planks(v, m, OAK[1:], .17, False); v.paint(m & ((v.x < x0 + .08) | (v.x > x1 - .08) | (v.y > y1 - .07)) & ((v.z > z1 - .06) | (v.z < z0 + .06)), OAK[:2], .6)
    v.paint(v.e((.42, .68, 0), (.24, .18, .24)), STRAW[1:4], v.rough); return v
def sacks():
    v = Mass(-.8, .8, 0, 1.0, -.6, .6, 45)
    for x, y, z, a in ((-.36, .22, .05, 0), (.36, .22, .0, 0), (0, .60, 0, 1)): m = v.e((x, y, z), (.40, .24, .32), 3); v.paint(m, STRAW[1:5], .3 + .4 * (((v.x + 9) % .12) < .06) + .2 * v.rough); v.paint(m & (np.abs(np.abs(v.x - x) - .2) < .03), OAK[2:4], .6)
    return v
def bench():
    v = Mass(-1.0, 1.0, 0, .75, -.65, .65, 47); v.paint(v.b(-.85, .85, .36, .45, -.52, .52), OAK[2:] + [0xd9a06a], hsh(grid(v.z, .15), 3) * .75 + .2 * v.rough); [v.paint(v.b(x - .06, x + .06, 0, .37, z - .06, z + .06), OAK[1:3], .5) for x in (-.74, .74) for z in (-.42, .42)]; v.paint(v.cyl(.1, 0, .45, .60, .30, .34), OAK[:3], v.rough); [v.paint(v.cyl(.1 + a, b, .58, .66, .07), CREAM, .8) for a, b in ((-.12, .1), (.13, .08), (0, -.13))]; v.paint(v.cyl(-.45, .15, .45, .68, .08, .06), CLAY, .4); return v
def well():
    v = Mass(-1.2, 1.2, 0, 2.7, -1.2, 1.2, 49); q = np.maximum(np.abs(v.x), np.abs(v.z)); m = (q < .82) & (v.y < .80); stones(v, m, STONE, (.42, .27), 6); v.on &= ~((q < .56) & (v.y > .1)); v.paint((q < .6) & (v.y < .34), [0x2c4a72, 0x3f679a], v.soft); v.paint((q < .88) & (q > .55) & (v.y > .78) & (v.y < .88), STONE[3:], v.soft)
    for s in (-1, 1): v.paint(v.cyl(s * .74, 0, .8, 2.1, .07), OAK[1:3], v.rough)
    v.paint((np.hypot(v.y - 1.72, v.z) < .07) & (np.abs(v.x) < .85), OAK[2:], .5); v.paint((np.hypot(v.y - 1.72, v.z) < .12) & (np.abs(v.x) < .16), STRAW[1:4], v.rough); ropeline(v, (0, 1.66, .1), (0, 1.1, .1), 0); v.paint(v.cyl(0, .1, .92, 1.16, .12, .15), OAK[2:], .5); shingle(v, 1.08, .92, 2.02, 2.52); return v
def cart():
    v = Mass(-.85, .85, 0, 1.5, -1.5, 1.6, 51); q = np.hypot(v.y - .48, v.z + .1)
    for s in (-1, 1): w = np.abs(v.x - s * .62) < .07; v.paint(w & (q < .48) & (q > .36), OAK[:3], v.rough); an = np.arctan2(v.y - .48, v.z + .1); v.paint(w & (q < .4) & (np.abs(np.sin(an * 3)) * q < .045), OAK[1:3], .6); v.paint((np.abs(v.x - s * .40) < .05) & (np.abs(v.y - .62 + .10 * np.clip(v.z - .8, 0, 1)) < .05) & (v.z < 1.5) & (v.z > -1.1), OAK[1:4], .5)
    v.paint(v.b(-.5, .5, .66, .74, -1.05, .85), OAK[2:], v.rough); [v.paint(v.b(s * .5 - .04, s * .5 + .04, .74, 1.0, -1.05, .85), OAK[1:4], v.rough) for s in (-1, 1)]
    for x, z, r in ((-.2, -.7, .26), (.22, -.55, .24), (-.18, -.05, .27), (.24, .1, .25), (0, .5, .24)): v.put(v.e((x, .92, z), (r, r * .72, r)), [0x8a9a4a, 0xa6b45a, 0xc4cc78, 0xe0e0a0], grain=.5)
    return v
def pole():
    v = Mass(-.5, .8, 0, 4.2, -.4, .4, 53); v.paint(v.cyl(0, 0, 0, 3.9, .07, .05), OAK[2:], v.rough); v.paint(v.r((0, 3.75, 0), (.42, 3.85, 0), .04), OAK[2:], .5); m = (np.hypot(v.x - .42, v.z) < np.interp(v.y, [2.7, 2.85, 3.6, 3.72], [.10, .17, .26, .28])) & (v.y > 2.7) & (v.y < 3.72); v.paint(m, STRAW[1:5], .3 + .5 * (((v.y / .1).astype(int) % 2) == 0)); return v          # 주막 표지: 술 거르는 용수를 높이 단다
def dry():
    v = Mass(-1.4, 1.4, 0, 2.5, -.4, .4, 55); [v.paint(v.r((s * 1.2, 0, z), (s * 1.16, 2.2, 0), .055), OAK[1:4], v.rough) for s in (-1, 1) for z in (-.3, .3)]; v.paint((np.hypot(v.y - 2.12, v.z) < .06) & (np.abs(v.x) < 1.35), OAK[2:], .5)
    for i in range(9):
        x = -1.0 + i * .25; ropeline(v, (x, 2.1, 0), (x, .85, 0), 0, cols=(0xb08a50,))
        for k in range(5): v.paint(v.e((x, 1.9 - k * .24, 0), (.095, .10, .095)), AMBER, .3 + .6 * v.rough)
    return v
def mat(): v = Mass(-.95, .95, 0, .15, -.7, .7, 57); v.paint(v.b(-.9, .9, 0, .05, -.65, .65), STRAW[2:], ((v.x + 9) / .1).astype(int) % 2 * .4 + .3 * v.rough); v.paint(v.b(-.78, .78, .05, .10, -.54, .54) & (v.rough > .12), [0x9c2420, 0xbe3226, 0xd84a30], v.rough); return v
def anvil(): v = Mass(-.5, .5, 0, 1.0, -.4, .4, 59); v.paint(v.cyl(0, 0, 0, .46, .26, .24), OAK[1:4], v.rough); v.paint(v.b(-.14, .14, .46, .62, -.10, .10) | v.b(-.28, .24, .60, .76, -.13, .13) | v.r((.2, .69, 0), (.46, .71, 0), .07, .02), IRON[1:], .3 + (v.y - .46) * 2); v.paint(v.b(-.2, .06, .76, .81, -.04, .04), [0xff8a2a, 0xffc05a], v.rough, .9); return v
def rack():
    v = Mass(-1.0, 1.0, 0, 1.9, -.4, .4, 61); [v.paint(v.b(s * .8 - .05, s * .8 + .05, 0, 1.35, z - .05, z + .05), OAK[1:4], .5) for s in (-1, 1) for z in (-.22, .1)]; [v.paint(v.b(-.85, .85, y, y + .08, -.02, .08), OAK[2:], .5) for y in (.42, 1.2)]
    for i, x in enumerate((-.6, -.3, 0, .3, .6)): L = (1.5, 1.35, 1.75, 1.3, 1.55)[i]; v.paint(v.b(x - .045, x + .045, .5, L, .08, .14), [0x8f97a8, 0xb9c0cc, 0xdfe4ea], .5) if i % 2 == 0 else v.paint(v.b(x - .03, x + .03, .1, L - .2, .08, .14), OAK[3:], .5); v.paint(v.b(x - .12, x + .12, .5, .56, .06, .16), AMBER, .6) if i % 2 == 0 else v.paint(v.b(x - .06, x + .2, L - .25, L, .08, .14), IRON[1:], .7); v.paint(v.b(x - .03, x + .03, .2, .5, .08, .14), OAK[:2], .5)
    return v
def cabbage(): v = Mass(-.32, .32, 0, .4, -.32, .32, 63); an = np.arctan2(v.z, v.x); q = np.hypot(v.x, v.z); v.paint((q < .26 + .04 * np.sin(an * 6)) & (v.y < .05 + .34 * np.clip(q / .3, 0, 1) ** .8) & (v.y > .14 * q), LEAF, .25 + .6 * q / .3); v.paint(v.e((0, .14, 0), (.13, .16, .13)), [0xa8bb62, 0xc9d684, 0xe4e8b0], v.rough); return v
def radish(): v = Mass(-.3, .3, 0, .45, -.3, .3, 65); [v.paint(v.r((0, .05, 0), (np.cos(a) * .22, .30 + .08 * (i % 2), np.sin(a) * .22), .045, .06), LEAF, .3 + .6 * v.rough) for i, a in enumerate(np.arange(7) * .9)]; v.paint(v.cyl(0, 0, 0, .10, .07), CREAM, .8); return v
def slab(k=0): v = Mass(-.55, .55, 0, .1, -.45, .45, 67 + k); an = np.arctan2(v.z, v.x); q = np.hypot(v.x / 1.15, v.z); v.paint((q < .36 + .05 * np.sin(an * (3 + k) + k) + .03 * np.sin(an * 5)) & (v.y < .055), STONE[2:], .2 + .5 * v.soft + .2 * hsh(k, 3)); return v
def jarlamp():
    v = Mass(-.45, .45, 0, 1.2, -.45, .45, 71); v.put(v.cyl(0, 0, 0, .16, .40, .36, 2.6), STONE[2:], grain=.4); pot(v, 0, 0, .16, .68, .29); an = np.arctan2(v.z, v.x); q = np.hypot(v.x, v.z)
    for k in range(8): a = k * .785; m = (np.abs(((an - a + np.pi) % (2 * np.pi)) - np.pi) * .29 < .055) & (np.abs(v.y - .52 - .10 * (k % 2)) < .055) & (q > .2) & v.on; v.paint(m, FLAME, .8, 1.)
    return v
def polelamp():
    v = Mass(-.3, 1.0, 0, 2.9, -.3, .3, 73); P = [(0, 0, 0), (.04, .9, .02), (-.03, 1.7, -.02), (.08, 2.35, 0), (.36, 2.68, 0), (.66, 2.62, 0)]; [v.paint(v.r(p, q, .07 - .006 * i, .064 - .006 * i), OAK[1:4], v.rough) for i, (p, q) in enumerate(zip(P, P[1:]))]; ropeline(v, (.62, 2.6, 0), (.62, 2.32, 0), 0); m = (np.hypot(v.x - .62, v.z) < np.interp(v.y, [1.86, 1.95, 2.12, 2.26, 2.34], [.09, .15, .19, .15, .10])) & (v.y > 1.86) & (v.y < 2.34); v.clay(m, [0x3c2622, 0x51322a, 0x6d4433, 0x8d5c42]); an = np.arctan2(v.z, v.x - .62)
    for k in range(6): v.paint(m & (np.abs(((an - k * 1.047 + np.pi) % (2 * np.pi)) - np.pi) * .19 < .045) & (np.abs(v.y - 2.1) < .05), FLAME, .8, 1.)
    return v
def fall():
    """폭포: 물줄기 자리만 잡은 흰 물"""
    f = T.FALL; w, hi = f['wide'] / 2, f['top']; v = Mass(-w - .2, w + .2, 0, hi + .4, -.8, 1.0, 75); n = hsh(grid(v.x, .15), 3); z = .45 * np.sqrt(np.clip((hi - v.y) / hi, 0, 1)) + .12 * n; m = (np.abs(v.x) < w - .25 * hsh(grid(v.y, .6), np.sign(v.x))) & (v.y < hi - .1 * n) & (v.z < z) & (v.z > z - .35); v.paint(m, [0x7fb0d6, 0xa5cbe6, 0xcfe4f2, 0xf2f9fd], np.clip(.25 + .55 * n + .25 * v.rough - .12 * (((v.y * .7 + n * 3) % 1) < .3), 0, .99)); return v

# ---- 사람: 키와 자리를 재려고 세운 인형
def person(tall, top, low, hair, face=0xe2ab84, belly=1., apron=None, hat=None, beard=None, hold=None, stoop=0., seed=81):
    k = tall / 1.75; v = Mass(-.62 * k, .62 * k, 0, tall + .45, -.62 * k, .62 * k, seed); y = v.y / k; lean = stoop * np.clip(y - .8, 0, 2) ** 1.3; x, z = v.x / k, v.z / k - lean; E = lambda c, r, p=2.: (np.abs((x - c[0]) / r[0]) ** p + np.abs((y - c[1]) / r[1]) ** p + np.abs((z - c[2]) / r[2]) ** p) < 1
    for s in (-1, 1): v.clay(E((s * .12, .05, .04), (.085, .07, .15)), DARK)
    skirt = (y > .06) & (y < .92) & (np.abs(x / np.interp(y, [.06, .5, .92], [.27, .27 * belly, .19 * belly])) ** 2.4 + np.abs(z / np.interp(y, [.06, .5, .92], [.21, .21 * belly, .16 * belly])) ** 2.4 < 1); v.clay(skirt, low); body = (y > .86) & (y < 1.40) & (np.abs(x / np.interp(y, [.86, 1.1, 1.34, 1.40], [.20 * belly, .22 * belly, .20, .10])) ** 2.4 + np.abs(z / np.interp(y, [.86, 1.1, 1.40], [.165 * belly, .17 * belly, .10])) ** 2.4 < 1); v.clay(body, top)
    for s in (-1, 1): v.clay(v.r((s * .22 * k, 1.28 * k, (0 + stoop * .4) * k), (s * .31 * k, 1.02 * k, (.06 + stoop * .3) * k), .085 * k) | v.r((s * .31 * k, 1.02 * k, (.06 + stoop * .3) * k), (s * .20 * k, .88 * k, (.22 + stoop * .3) * k), .085 * k, .075 * k), top); v.clay(E((s * .19, .87, .245), (.062, .062, .062)), [face - 0x201c18, face, face + 0x0e1010])
    if apron: v.tint(skirt & (z > .05) & (np.abs(x) < .17), apron, grain=.2); v.tint(body & (z > .08) & (np.abs(x) < .15) & (y < 1.12), apron, grain=.2)
    v.clay(E((0, 1.555, .02), (.158, .185, .160), 2.4), [face - 0x201c18, face, face + 0x0e1010], lift=True)
    for s in (-1, 1): v.clay(E((s * .185, 1.56, 0), (.06, .055, .035)), [face - 0x201c18, face]); v.paint((np.abs(x - s * .065) < .025) & (np.abs(y - 1.545) < .032) & (z > .10) & v.on & ~np.roll(v.on, -1, 2), DARK[:1], 0)
    v.clay(E((0, 1.63, -.035), (.178, .155, .165), 2.3) & ~((z > .06) & (y < 1.655)), hair)
    if hat == 'bun': v.clay(E((0, 1.80, -.08), (.09, .08, .09)), hair)
    if hat == 'scarf': v.clay(E((0, 1.66, -.02), (.186, .13, .185), 2.4) & (y > 1.62), INDIGO); v.clay(E((0, 1.60, -.22), (.10, .10, .08)), hair)
    if hat == 'gat': v.paint((np.hypot(x, z) < .36) & (np.abs(y - 1.74) < .022), IRON[:2], .5); v.paint((np.hypot(x, z) < np.interp(y, [1.74, 1.96], [.15, .125])) & (y > 1.74) & (y < 1.96), IRON[:2], .5)
    if hat == 'straw': v.paint((np.hypot(x, z) < np.interp(y, [1.68, 1.90], [.38, .03])) & (y > 1.68) & (y < 1.90), STRAW[1:5], .3 + .5 * v.rough)
    if beard: v.clay(E((0, 1.40, .13), (.10, .15, .06)) | E((0, 1.475, .15), (.12, .05, .05)), beard)
    if hold == 'basket': basket(v, 0, .86 * k, .30 * k, .17 * k, .14 * k, LEAF)
    if hold == 'hammer': v.paint(v.r((-.20 * k, .84 * k, .24 * k), (-.30 * k, 1.42 * k, .34 * k), .032), OAK[2:], .5); v.paint(v.b(-.44 * k, -.16 * k, 1.36 * k, 1.54 * k, .26 * k, .42 * k), IRON[1:], .6)
    if hold == 'ledger': v.paint(v.b(-.14 * k, .14 * k, .84 * k, 1.04 * k, .27 * k, .33 * k), INDIGO, .4); v.paint(v.b(-.12 * k, .12 * k, 1.02 * k, 1.06 * k, .28 * k, .32 * k), CREAM, .8)
    if hold == 'staff': v.paint(v.r((.24 * k, 0, .30 * k), (.22 * k, 1.5 * k, .28 * k), .035), OAK[1:4], .5)
    return v
WHITE, GREY, BLACK, BROWN = [0xb9b4b4, 0xd8d3d0, 0xf0ece8], [0x7c7a82, 0x9b9898, 0xbcb8b4], [0x24222e, 0x34303c, 0x48424c], [0x3c2824, 0x54382e, 0x6e4c3a]; PINK, NAVY, HEMP, GREEN, SKY, PLUM = [0xa8566a, 0xc87686, 0xe09aa4], [0x22304f, 0x2e4068, 0x415684], [0xa88f68, 0xc4ab80, 0xdcc79e, 0xecdcb8], [0x3a6146, 0x4c7a58, 0x64966e], [0x5a83a8, 0x7aa2c2, 0xa2c2d8], [0x57355c, 0x704a74, 0x8c6490]
F = T.FOLK; PEOPLE = dict(
    granny=lambda: person(F['granny']['tall'], PINK, HEMP, WHITE, hat='scarf', apron=GREEN, hold='basket', stoop=.10, belly=1.12, seed=82), smithy=lambda: person(F['smithy']['tall'], BROWN, HEMP[:3], BLACK, 0xc98a62, 1.22, apron=CLAY[:3], hat='bun', beard=BLACK, hold='hammer', seed=83), keeper=lambda: person(F['keeper']['tall'], NAVY, HEMP, WHITE, hat='bun', beard=WHITE, hold='ledger', stoop=.06, belly=1.1, seed=84),
    elder=lambda: person(F['elder']['tall'], WHITE, WHITE, GREY, hat='gat', beard=WHITE, hold='staff', stoop=.05, seed=85), host=lambda: person(F['host']['tall'], AMBER, INDIGO, BLACK, hat='bun', apron=CREAM, hold='basket', seed=86), miller=lambda: person(F['miller']['tall'], SKY, HEMP, BLACK, hat='bun', seed=87), farmer=lambda: person(F['farmer']['tall'], HEMP, HEMP[:3], BLACK, 0xc98a62, hat='straw', hold='staff', seed=88),
    kid_a=lambda: person(F['kid_a']['tall'], RED, SKY, BLACK, hat='bun', seed=89), kid_b=lambda: person(F['kid_b']['tall'], [0xc09a2c, 0xdcb63e, 0xf0d266], RED, BLACK, seed=90), washer=lambda: person(1.6, CREAM, JADE, BLACK, hat='bun', stoop=.16, seed=91), traveler=lambda: person(F['traveler']['tall'], PLUM, HEMP, BLACK, hat='straw', hold='staff', seed=92))

ALL = dict(shop=shop, smith=smith, store=store, portal=portal, board=board, chief=chief, pavilion=pavilion, inn=inn, mill=mill, wheel=wheel, gate=gate, tree=tree, crown=crown, seat=seat, arch=arch, plank=plank, ford=ford, stairs=stairs, rampart_a=lambda: rampart(0), rampart_b=lambda: rampart(1), stand=stand, crates=crates, sacks=sacks, bench=bench, well=well, cart=cart, pole=pole, dry=dry, mat=mat, anvil=anvil, rack=rack,
           cabbage=cabbage, radish=radish, slab=lambda: slab(0), slab_b=lambda: slab(1), slab_c=lambda: slab(2), jarlamp=jarlamp, polelamp=polelamp, fall=fall, **{'npc_' + k: f for k, f in PEOPLE.items()})
UNIT = dict(crown=.1); EASE = dict(tree=1, crown=2, seat=1, portal=2, jarlamp=1, polelamp=1, cabbage=1, radish=1, fall=1, **{'npc_' + k: 1 for k in PEOPLE}); FAR = ('shop', 'smith', 'store', 'chief', 'inn', 'mill', 'gate', 'pavilion', 'tree', 'crown', 'portal', 'board', 'arch')
