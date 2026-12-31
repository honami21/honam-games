"""여덟 방향 동작의 밑틀(eight_ways.py 용). python bodies.py [폴더] 를 돌리면 hero.json 과 goblin.json 이 나온다.
모든 수는 칸(도트 하나). p(x, f, z): x 는 화면 오른쪽(인물의 왼쪽), f 는 앞(보는 쪽), z 는 위. 발바닥이 0.
치수는 화풍 그림 2번의 정면에서 쟀다(정수리까지 67, 화면에서는 발 앞부분까지 더해 70줄). 시안과 다르면 여기 수를 고친다."""
import json, math, os, sys
import numpy as np


class B:
    def __init__(s, size, cx, cy): s.P, s.size, s.cx, s.cy = [], size, cx, cy
    def p(s, x, f, z): return [round(float(s.cx + x), 2), round(float(s.cy - f), 2), round(float(z), 2)]
    def rod(s, of, n, c, a, b, ra, rb=None, **k): s.P.append(dict(name=n, color=c, rod=[s.p(*a), s.p(*b)], radius=[ra, rb if rb is not None else ra], of=of, **k))
    def ball(s, of, n, c, a, r, **k): s.P.append(dict(name=n, color=c, ball=s.p(*a), radius=[r[0], r[1], r[2]] if isinstance(r, tuple) else r, of=of, **k))   # r = (x, f, z)
    def ring(s, of, n, c, rows, at, deep, **k): s.P.append(dict(name=n, color=c, turned=rows, at=s.p(at[0], at[1], 0), deep=deep, of=of, **k))                # rows = [[높이, 반지름], ...]
    def flat(s, of, n, c, pts, f0, f1, **k): s.P.append(dict(name=n, color=c, prism=[[round(s.cx + x, 2), z] for x, z in pts], along='y', **{'from': s.cy - f1, 'to': s.cy - f0}, of=of, **k))


SKIN, NAVY, NAVY2, CREAM, GOLD, WRAP, PLUM, HAIR, HORN = '#f6a66c', '#403f62', '#3a3957', '#f0d9bc', '#f3a836', '#f1dec8', '#5b3955', '#332e3f', '#fbe3c4'   # 시안에서 잰 색
BOOT, WOOD, STEEL, GUARD, FIRE = '#7c4236', '#603833', '#cdc3c6', '#2c2a34', '#49a6d1'


def hero():
    b = B([92, 72, 76], 46, 36); p = b.p
    HIP, KNEE, ANK = (5.0, 0, 23), (6.2, .5, 13.6), (6.7, 0, 4.4)
    # 다리: 통 넓은 바지, 정강이 붕대, 장화
    b.rod('leg thigh', 'trousers', NAVY2, (5.0, 0, 24), (6.2, .3, 13), 4.7, 4.9); b.ball('leg thigh', 'trousers', NAVY2, (6.2, .4, 13.6), 4.9)
    b.rod('leg shin', 'trousers', NAVY2, (6.2, .4, 14), (6.5, .1, 11.2), 4.9, 4.6)
    b.rod('leg shin', 'shin bandages', WRAP, (6.5, 0, 11.6), (6.7, 0, 4.4), 2.7, 2.5)
    b.rod('leg foot', 'boots', BOOT, (6.7, -.4, 3.9), (6.8, -.2, 1.8), 2.9, 3.0); b.rod('leg foot', 'boots', BOOT, (6.8, -1.4, 2.0), (8.6, 3.9, 1.6), 2.9, 2.6)
    # 몸통
    b.ball('body', 'trousers', NAVY2, (0, 0, 23), (8.6, 5.4, 5.2))
    b.ring('body', 'jacket', NAVY, [[24.5, 8.8], [30.5, 7.6], [34, 7.1], [40, 7.6], [43.8, 7.2], [46.2, 4.6]], (0, 0), .68)
    b.rod('body', 'neck', SKIN, (0, .6, 44.0), (0, 1.4, 50.0), 2.5)
    b.flat('body', 'crossed collar', CREAM, [(-5.9, 45.8), (-3.0, 46.4), (.6, 40.6), (-1.4, 39.2)], 1.0, 8, mark=True)
    b.flat('body', 'crossed collar', CREAM, [(5.6, 46.2), (2.6, 46.4), (-6.2, 34.6), (-2.8, 34.6)], 1.0, 8, mark=True)
    b.ring('body', 'yellow belt', GOLD, [[32.8, 7.7], [35.2, 7.7]], (0, 0), .72); b.ring('body', 'navy belt', '#2b2942', [[30.8, 7.8], [32.8, 7.8]], (0, 0), .72)
    b.ball('body', 'yellow belt', GOLD, (.9, 5.6, 33.4), (1.7, 1.6, 2.0))
    b.rod('sash', 'belt ends', GOLD, (.2, 6.3, 32.4), (-1.6, 6.9, 20.2), 1.35, 1.6); b.rod('sash', 'belt ends', GOLD, (1.8, 6.2, 32.4), (4.2, 6.7, 19.6), 1.3, 1.6)
    # 팔: 맨 위팔에 푸른 불꽃 무늬, 팔뚝 붕대, 주먹
    b.ball('arm', 'bare arms', SKIN, (7.9, 0, 42.8), (2.7, 2.8, 2.7)); b.rod('arm', 'bare arms', SKIN, (8.3, 0, 42.8), (9.9, .2, 33.0), 2.35, 2.1)
    b.ball('arm', 'blue flame marks', FIRE, (10.4, 1.0, 38.6), (1.5, 1.8, 2.4), mark=True)
    b.rod('hand', 'arm bandages', WRAP, (9.9, .2, 33.6), (11.2, 1.0, 26.6), 2.4, 2.25); b.ball('hand', 'fists', SKIN, (11.7, 1.4, 23.8), (2.5, 2.7, 2.9))
    # 망토: 어깨에 걸쳐 등을 덮고, 바람에 왼쪽으로 쏠림
    b.ball('body', 'cape shoulders', PLUM, (.6, -2.2, 44.6), (8.9, 4.4, 2.6), behind=True)
    b.P.append(dict(name='torn cape', color=PLUM, prism=[[round(b.cx + x, 1), z] for x, z in ((-7.4, 44.6), (8.8, 45), (15.0, 35), (21.0, 25.5), (24.2, 20.6), (21.4, 18.8), (22.2, 13.8), (18.4, 16.4), (17.0, 10.4), (13.4, 15.2), (10.8, 10.6), (7.6, 16.4), (4.2, 11.8), (.8, 15.8), (-2.6, 12), (-5.6, 16.4), (-8.4, 14.4), (-8.4, 30))],
                    along='y', **{'from': b.cy + 4.0, 'to': b.cy + 6.4}, turn={'about': 'x', 'by': 8, 'at': p(0, -4, 44)}, of='cape'))
    # 머리: 시안의 옆모습처럼 조금 앞으로, 크기는 정면 폭 22칸에 맞춤
    hx, hf, hz, hs = 0, 1.2, 49.5, .9                                                                       # 목에서 재는 자리와 크기
    H = lambda x, f, z: (hx + x * hs, hf + f * hs, hz + (z - 49) * hs)
    R = lambda r: tuple(v * hs for v in r) if isinstance(r, tuple) else r * hs
    b.ball('head', 'face', SKIN, H(0, .9, 54.8), R((6.2, 6.2, 6.2))); b.ball('head', 'face', SKIN, H(0, 6.9, 53.4), R((1.0, 1.2, 1.2)))
    for x, f, z, r in ((0, -1.8, 58.8, (8.4, 7.4, 8.2)), (0, -4.6, 53.8, (7.6, 4.6, 6.8)), (7.0, -1.4, 56.6, (2.8, 3.6, 5.2)), (-7.0, -1.4, 56.6, (2.8, 3.6, 5.2)),
                       (8.6, -.8, 60.4, 3.1), (-8.6, -.8, 60.4, 3.1), (8.0, -2.4, 52.6, 2.5), (-8.0, -2.4, 52.6, 2.5), (3.6, 3.8, 61.4, 3.0), (-3.6, 3.8, 61.4, 3.0), (0, 4.6, 60.8, 2.7),
                       (4.6, -1.6, 65.0, 2.9), (-4.4, -1.2, 64.8, 2.9), (.4, -1.4, 66.0, 2.6), (5.0, -7.2, 57.2, 2.8), (-5.0, -7.2, 57.2, 2.8), (0, -8.2, 60.6, 2.7), (3.4, -6.6, 50.6, 2.4), (-3.4, -6.6, 50.6, 2.4)):
        b.ball('head', 'black curly hair', HAIR, H(x, f, z), R(r))
    b.rod('head', 'ears', SKIN, H(7.8, .8, 54.0), H(11.0, -.3, 56.2), 1.8, .7, mirror='x')
    b.rod('head', 'small ivory horns', HORN, H(5.0, 1.0, 64.2), H(6.6, 1.2, 67.0), 2.0, 1.5, mirror='x'); b.rod('head', 'small ivory horns', HORN, H(6.4, 1.2, 66.8), H(6.8, 1.4, 70.2), 1.4, .6, mirror='x')
    for s in (1, -1): b.ball('head', 'dark eyes', '#17161d', H(s * 3.0, 6.4, 55.6), (1.05, 1.8, 1.6), mark=True)
    b.flat('head', 'mouth', '#a5563c', [(-1.7, 52.1), (1.7, 52.1), (1.7, 50.9), (-1.7, 50.9)], 4, 9, mark=True)
    # 대검: 오른손, 끝이 아래 바깥 앞쪽
    h = np.array([-11.7, 1.4, 23.8]); d = np.array([-.515, .474, -.721]); d /= np.linalg.norm(d); u = np.array([0, 0, 1.]) - d * d[2]; u /= np.linalg.norm(u); q = lambda t, v=0: tuple(h + d * t + u * v)
    b.rod('right sword', 'dark sword grip', GUARD, q(-4), q(3.4), 1.2); b.rod('right sword', 'blade, wooden half', WOOD, q(3.4, 1.2), q(24, 1.3), 1.55, 1.55); b.rod('right sword', 'blade, wooden half', WOOD, q(24, 1.2), q(27, .5), 1.5, .7)
    b.rod('right sword', 'blade, steel half', STEEL, q(4.6, -1.3), q(24, -1.4), 1.4, 1.6); b.rod('right sword', 'blade, steel half', STEEL, q(24, -.5), q(30.0, .4), 2.0, .6)
    b.rod('right sword', 'dark sword grip', GUARD, q(3.4, -3.3), q(3.4, 3.3), 1.2)
    for t in (9, 14, 19): b.ball('right sword', 'blue sparks', FIRE, q(t, 1.3), 1.2, mark=True)
    J = {'body': {'at': p(0, 0, 23)}, 'head': {'at': p(0, .8, 47.6)}, 'arm': {'at': p(7.9, 0, 42.8), 'pair': True, 'swings': 24}, 'hand': {'at': p(9.9, .2, 33.2), 'on': 'arm', 'pair': True, 'swings': 16},
         'right sword': {'at': p(*h), 'on': 'right hand'}, 'cape': {'at': p(0, -3.6, 44), 'hangs': 10}, 'sash': {'at': p(.8, 6, 33), 'hangs': 8},
         'leg': {'hip': p(*HIP), 'knee': p(*KNEE), 'ankle': p(*ANK), 'pair': True}}

    def po(body, head, ra, rh, sw, la, lh, cape, lf, rf, hip=0, sash=None):
        return {'body': body, 'head': head, 'right arm': ra, 'right hand': rh, 'right sword': sw, 'left arm': la, 'left hand': lh, 'cape': cape, 'sash': sash or [0, 0, 0], 'feet': {'left leg': lf, 'right leg': rf}, 'hip': hip}
    # 달리기: 발이 닿아 있는 세 장 동안 8칸씩 뒤로, 두 발이 모두 뜨는 장이 두 번
    leg = [[11, 0, -14], [3, 0, 0], [-5, 0, 6], [-13, 1.5, 42], [-14, 9, 74], [-3, 10.5, 52], [8, 8, 14], [14, 3, -12]]
    run = []
    for i in range(8):
        c = math.cos(2 * math.pi * i / 8); hip = [-1.6, -3.0, -.8, 1.6][i % 4]                                  # c = 1: 오른발이 앞에 닿음
        run.append(po([13, 0, 9 * c], [-9, 0, -7 * c], [24 + 16 * c, 0, -8], [-34, 0, 0], [58, 0, 14], [-4 - 40 * c, 0, 6], [-74, 0, 0], [30 + 7 * math.cos(4 * math.pi * i / 8), 0, 4 * c], leg[(i + 4) % 8], leg[i], hip, [16 + 8 * math.cos(4 * math.pi * i / 8), 0, 0]))
    L, W = [7, 0, 0, 1.5], [-6, 0, 8, 1.5]
    # 베기: 오른쪽 뒤로 크게 당겼다가 왼쪽 아래로 휩쓴다. 등 뒤에서 보아도 칼이 몸 옆으로 나온다
    cut = [po([-2, 0, -26], [2, 0, 22], [-52, -46, -20], [-46, 0, 0], [-6, 0, 0], [-34, 12, 0], [-40, 0, 0], [6, 0, 0], [5, 0, 0, 1.5], [-7, 0, 6, 1.5], -1),
           po([-8, 0, -38], [6, 0, 32], [-118, -54, -26], [-52, 0, 0], [-14, 0, 0], [-70, 14, 0], [-30, 0, 0], [4, 0, 0], [6, 0, 0, 1.5], [-8, 0, 8, 1.5], 0),
           po([12, 0, 6], [-6, 0, -4], [-92, -22, 0], [-14, 0, 0], [-34, 0, 0], [-34, 26, 0], [-30, 0, 0], [26, 0, -10], L, W, -2),
           po([20, 0, 34], [-12, 0, -26], [-58, 26, 24], [-6, 0, 0], [-30, 0, 0], [-6, 34, 0], [-20, 0, 0], [30, 0, -14], [9, 0, 0, 1.5], [-8, 0, 16, 1.5], -4),
           po([18, 0, 40], [-12, 0, -30], [-40, 34, 30], [-14, 0, 0], [-16, 0, 0], [4, 30, 0], [-24, 0, 0], [20, 0, -8], [9, 0, 0, 1.5], [-8, 0, 16, 1.5], -4),
           po([6, 0, 12], [-4, 0, -8], [-24, 8, 8], [-16, 0, 0], [-4, 0, 0], [-10, 8, 0], [-16, 0, 0], [8, 0, 0], [4, 0, 0, .5], [-4, 0, 4, .5], -1)]
    return {'name': 'hero', 'size': b.size, 'look': 'a young wanderer of the goblin people of old Korean tales, slender, three and a half heads tall: thick black hair with short curls in blunt tufts whose upper edge catches a thin golden light, two small ivory horns, pointed ears, dark calm eyes, straight brows, a small mouth, warm light skin; a sleeveless dark navy jacket with a broad pale collar crossed over the chest, a narrow yellow belt over a navy one with two hanging yellow ends, on each bare upper arm one small light blue mark, a single solid pointed flame without any hole, ring or digit, white bandages on the forearms and the shins, wide dark navy trousers ending below the knee, brown leather boots, a torn dark plum cape on his back that the wind draws to his left; in his right hand a broad heavy sword, one half of the blade dark wood with three tiny light blue sparks, the other half pale chipped steel',
            'joints': J, 'parts': b.P, 'mirror': False,
            'moves': {'stand': {}, 'walk': {'step': 5, 'beat': 5, 'lift': 1, 'bounce': 2, 'lean': 4},
                      'run': {'what': 'one fast run: both feet leave the ground twice, the body leans forward, the sword trails low behind him, the cape streams back', 'poses': run, 'ticks': [4] * 8, 'loop': True, 'events': {'0': 'step', '4': 'step'}},
                      'cut': {'what': 'one wide sweeping blow with the heavy sword, from far back on his right side across the front down to his left', 'poses': cut, 'ticks': [5, 7, 2, 3, 8, 6], 'loop': False, 'events': {'3': 'hit'}}}}


CLAY, CLAY2, HEMP, VEST, STRAW, SHAG, TUSK, CLUB, INDIGO, PATCH = '#b8693f', '#c27348', '#d3ad82', '#d6b186', '#cd9148', '#38302e', '#f0dcb4', '#84442f', '#3f3f55', '#7a5040'   # 시안에서 잰 색


def goblin():
    b = B([96, 76, 72], 48, 38); p = b.p
    HIP, KNEE, ANK = (6.6, 0, 18), (8.2, 1.0, 9.8), (8.2, 0, 3.2)
    # 다리: 무릎 위로 걷은 베바지, 맨 정강이, 짚신. 오른 허벅지에 쪽빛 샅바, 왼 무릎에 기운 자리
    b.rod('leg thigh', 'hemp trousers', HEMP, (6.4, 0, 19), (8.2, .8, 7.4), 5.8, 5.2)
    b.rod('leg shin', 'brown skin', CLAY, (8.2, .7, 8.4), (8.2, 0, 2.4), 3.4, 3.2)
    b.ball('leg foot', 'straw shoes', STRAW, (8.7, 1.3, 1.5), (4.1, 6.2, 2.6)); b.ball('leg foot', 'brown skin', CLAY, (8.2, -.2, 3.4), (3.0, 3.4, 2.0))
    b.flat('right leg thigh', 'indigo wrestling band', INDIGO, [(-14.6, 16.6), (-1.0, 14.2), (-1.0, 9.6), (-14.6, 11.0)], -12, 12, mark=True)
    b.flat('left leg thigh', 'brown patch', PATCH, [(5.6, 13.4), (10.2, 13.4), (10.2, 9.0), (5.6, 9.0)], 2, 12, mark=True)
    # 몸통: 앞이 트인 배자, 둥근 배, 새끼줄 허리띠, 왼 허리에 호리병
    b.ball('body', 'hemp trousers', HEMP, (0, 0, 19.4), (11.6, 8.6, 6.2))
    b.ball('body', 'hemp vest', VEST, (0, -1.2, 33), (12.6, 8.8, 12.0)); b.ball('body', 'hemp vest', VEST, (7.4, -.8, 40.0), (5.4, 5.2, 3.7), mirror='x')
    b.ball('body', 'brown skin', CLAY, (0, 3.6, 31.4), (8.6, 9.0, 8.2)); b.ball('body', 'brown skin', CLAY, (0, 3.2, 38.4), (7.6, 5.8, 5.4)); b.rod('body', 'brown skin', CLAY, (0, 0, 40), (0, .6, 46), 5.0, 4.6)
    b.flat('body', 'vest cut low at the neck', '#9a6a48', [(-5.6, 46), (5.6, 46), (0, 37.6)], -14, -3, mark=True); b.flat('body', 'brown patch', PATCH, [(-8.6, 37.6), (-2.0, 38.4), (-1.6, 31.0), (-8.8, 30.2)], -14, -3, mark=True)
    b.ring('body', 'straw rope belt', STRAW, [[22.6, 11.7], [25.8, 11.9]], (0, .4), .87)
    b.rod('body', 'straw rope belt', STRAW, (3.4, -9.8, 24), (3.7, -10.2, 15.4), 1.35, 1.2); b.rod('body', 'straw rope belt', STRAW, (-2.4, -9.8, 24), (-2.6, -10.2, 16.4), 1.35, 1.2)
    b.ball('body', 'gourd bottle', '#b5652f', (9.4, 7.8, 18.4), (2.9, 2.8, 2.9)); b.ball('body', 'gourd bottle', '#b5652f', (9.2, 7.6, 22.4), 1.9)
    # 팔: 굵은 위팔과 팔뚝, 큰 주먹
    b.ball('arm', 'brown skin', CLAY, (13.6, 0, 39.2), (4.8, 5.0, 4.8)); b.rod('arm', 'brown skin', CLAY, (14.2, 0, 39.4), (18.6, -.6, 30.4), 4.5, 4.1)
    b.rod('hand', 'brown skin', CLAY, (18.6, -.6, 31.4), (18.6, 3.0, 23.0), 4.4, 3.8); b.ball('hand', 'big fists', CLAY2, (18.4, 4.0, 20.0), (4.2, 4.4, 4.3))
    # 머리: 어깨 사이에 낮게 앉은 작은 머리, 상투, 구레나룻과 턱수염, 둥근 눈, 주먹코
    b.ball('head', 'face', CLAY, (0, 3.0, 50.4), (6.5, 6.1, 6.6)); b.ball('head', 'face', CLAY, (0, 3.5, 46.6), (6.6, 5.7, 3.9)); b.rod('head', 'ears', CLAY, (7.0, .4, 48.8), (9.5, -.2, 50.2), 1.9, 1.2, mirror='x')
    for x, f, z, r in ((0, -1.4, 51.2, (7.3, 6.3, 5.7)), (0, -3.2, 49.4, (6.7, 4.0, 4.6)), (6.7, 1.4, 47.2, (1.7, 2.7, 4.4)), (-6.7, 1.4, 47.2, (1.7, 2.7, 4.4)), (4.4, 3.2, 54.9, 2.1), (-4.4, 3.2, 54.9, 2.1), (0, 3.8, 55.6, 2.0), (6.7, -.6, 54.3, 1.9), (-6.7, -.6, 54.3, 1.9)): b.ball('head', 'bristly black hair', SHAG, (x, f, z), r)
    b.ball('head', 'short beard', SHAG, (0, 6.0, 43.3), (5.9, 3.3, 2.1)); b.rod('head', 'topknot', SHAG, (.9, -1.4, 56.2), (1.5, -1.8, 61.0), 1.9, 2.4)
    b.rod('head', 'straw band', STRAW, (.9, -1.4, 55.8), (1.1, -1.6, 57.8), 2.6); b.rod('head', 'straw band', STRAW, (3.2, -1.6, 57.2), (7.0, -1.8, 59.8), 1.1, 1.2)
    b.flat('head', 'thick brows', SHAG, [(-6.0, 56.2), (-1.0, 54.2), (-1.0, 52.7), (-6.0, 54.5)], 4, 12, mark=True); b.flat('head', 'thick brows', SHAG, [(6.0, 56.2), (1.0, 54.2), (1.0, 52.7), (6.0, 54.5)], 4, 12, mark=True)
    for s in (1, -1): b.ball('head', 'round eyes', '#f6dd96', (s * 3.2, 6.8, 51.3), (1.9, 1.9, 1.75)); b.ball('head', 'pupils', '#1a1418', (s * 2.7, 8.4, 51.2), (.75, 1.6, .85), mark=True)
    b.ball('head', 'lumpy nose', '#c4754c', (0, 9.0, 49.3), (2.4, 2.4, 1.9)); b.flat('head', 'wide mouth', '#5a2c20', [(-4.4, 47.3), (4.4, 47.3), (4.2, 46.1), (-4.2, 46.1)], 4, 12, mark=True)
    b.flat('head', 'two small teeth', TUSK, [(3.0, 47.9), (4.4, 47.9), (4.4, 46.7), (3.0, 46.7)], 4, 12, mark=True); b.flat('head', 'two small teeth', TUSK, [(-3.0, 47.9), (-4.4, 47.9), (-4.4, 46.7), (-3.0, 46.7)], 4, 12, mark=True)
    # 방망이: 오른손, 끝이 아래 바깥 앞쪽
    h = np.array([-18.4, 4.0, 20.0]); d = np.array([-.25, .34, -.82]); d /= np.linalg.norm(d); q = lambda t: tuple(h + d * t)
    b.rod('right club', 'knobbly wooden club', CLUB, q(-6), q(5), 1.7, 2.1); b.rod('right club', 'knobbly wooden club', CLUB, q(5), q(17.4), 2.5, 4.5); b.ball('right club', 'knobbly wooden club', CLUB, q(17.4), 4.5); b.rod('right club', 'straw rope on the grip', STRAW, q(4.6), q(7.4), 2.6)
    e = np.cross(d, [0, 0, 1.]); e /= np.linalg.norm(e); g = np.cross(d, e)
    for t, a in ((10, 150), (12, 265), (15, 60), (16, 190), (17, 310)): b.ball('right club', 'knots of the club', '#6b3526', tuple(h + d * t + (e * math.cos(math.radians(a)) + g * math.sin(math.radians(a))) * (2.6 + (t - 9) * .22)), 1.6)
    J = {'body': {'at': p(0, 0, 19)}, 'head': {'at': p(0, 1, 43)}, 'arm': {'at': p(13.6, 0, 39.2), 'pair': True, 'swings': 18}, 'hand': {'at': p(18.6, -.6, 30.8), 'on': 'arm', 'pair': True, 'swings': 10}, 'right club': {'at': p(*h), 'on': 'right hand'},
         'leg': {'hip': p(*HIP), 'knee': p(*KNEE), 'ankle': p(*ANK), 'pair': True}}
    A, C = {'left leg': [2, 0, 0], 'right leg': [-2, 0, 0]}, {'left leg': [7, 0, 0], 'right leg': [-5, 0, 10]}
    po = lambda bo, he, ra, rh, cl, la, lh, ft, hi=0: {'body': bo, 'head': he, 'right arm': ra, 'right hand': rh, 'right club': cl, 'left arm': la, 'left hand': lh, 'feet': ft, 'hip': hi}
    swing = [po([-4, 0, -12], [4, 0, 10], [-60, -14, 0], [-50, 0, 0], [-30, 0, 0], [-24, 0, 0], [-30, 0, 0], A, -1), po([-12, 0, -18], [8, 0, 14], [-150, -16, 0], [-46, 0, 0], [-40, 0, 0], [-60, 0, 0], [-40, 0, 0], A, 1),
             po([14, 0, 6], [-8, 0, -4], [-98, -4, 0], [-10, 0, 0], [-34, 0, 0], [-10, 0, 0], [-20, 0, 0], C, -1), po([28, 0, 14], [-18, 0, -10], [-52, 4, 0], [-6, 0, 0], [-26, 0, 0], [22, 0, 0], [-20, 0, 0], C, -3), po([14, 0, 6], [-8, 0, -4], [-26, 0, 0], [-10, 0, 0], [-10, 0, 0], [8, 0, 0], [-14, 0, 0], A, -1)]
    return {'name': 'goblin', 'size': b.size, 'look': 'a field goblin (dokkaebi) of old Korean tales, a big quarrelsome village wrestler, a little more comic than fierce, three heads tall and very broad: warm clay brown skin like that of a sunburnt farmer, no red and no orange, a rather small head sitting low between huge round shoulders, bristly black hair drawn up into a short topknot with a band of straw rope whose end sticks out, shaggy black sideburns that run into a short beard, thick black brows, two round pale yellow eyes with a small dark pupil, a big round potato nose, a straight wide mouth with two tiny teeth; an open sleeveless vest of undyed hemp over the bare round belly, on its back a sewn-on brown patch, a thick straw rope as a belt with a small gourd bottle on his left hip, wide hemp trousers rolled up above the knees with a brown patch on the left knee, a broad band of indigo cloth wound round his RIGHT thigh only, bare shins, straw shoes; in his right hand a big knobbly wooden club with straw rope round the grip; no horns, no tusks, no iron spikes',
            'joints': J, 'parts': b.P, 'mirror': True,
            'moves': {'stand': {}, 'walk': {'step': 3, 'beat': 6, 'lift': 1, 'bounce': 2, 'lean': 6}, 'swing': {'what': 'he heaves the club over his head and slams it down on the ground before him', 'poses': swing, 'ticks': [8, 10, 3, 9, 7], 'loop': False, 'events': {'3': 'hit'}}}}


# From some sides a drawing hides the weapon behind the body, or the weapon hides the face. For that side alone the right arm is held another way.
# (figure, move, side): {drawing, counted from 0: (right arm, right hand, weapon)}. Each entry is written as a body of its own, FIGURE-MOVE-SIDE.json: "ask" that one side with it.
UP, OUT = ([-120, -40, 0], [-40, 0, 0], [30, -30, 0]), ([-150, -30, 0], [-30, 0, 0], [-20, 0, -10])
BY_SIDE = {
    ('hero', 'run', 'sw'): {i: ([8 * math.cos(2 * math.pi * i / 8), -36, -20], [-24, 0, 0], [30, 0, 10]) for i in range(8)},
    ('hero', 'cut', 's'): {1: UP},
    ('hero', 'cut', 'se'): {2: ([-90, 10, 30], [-10, 0, 0], [-20, 0, 20])},
    ('hero', 'cut', 'e'): {0: ([-70, -20, 0], [-70, 0, 0], [-30, 0, 0])},
    ('hero', 'cut', 'ne'): {3: ([-58, 6, -6], [-6, 0, 0], [-30, 0, 0]), 4: ([-40, 0, -20], [-10, 0, 0], [-10, 0, 0])},
    ('hero', 'cut', 'nw'): {2: ([-80, 20, 50], [-10, 0, 0], [-20, 0, 20])},
    ('hero', 'cut', 'w'): {0: ([-40, -20, 20], [-60, 0, 0], [-30, 0, 0])},
    ('hero', 'cut', 'sw'): {1: UP, 3: ([-44, 6, -10], [-10, 0, 0], [-16, 0, 0]), 4: ([-34, 10, 0], [-14, 0, 0], [-16, 0, 0])},
    ('goblin', 'swing', 's'): {1: OUT, 3: ([-46, -20, -10], [-6, 0, 0], [-10, 0, -20])},
    ('goblin', 'swing', 'se'): {1: OUT, 2: ([-90, 20, 30], [0, 0, 0], [10, 0, 0]), 3: ([-52, -18, 0], [-6, 0, 0], [-26, 0, 0])},
    ('goblin', 'swing', 'e'): {0: ([-80, -14, 0], [-80, 0, 0], [-40, 0, 0])},
    ('goblin', 'swing', 'ne'): {1: ([-170, -30, 0], [-10, 0, 0], [20, 0, 0])},
    ('goblin', 'swing', 'n'): {1: OUT, 3: ([-40, -40, -30], [-10, 0, 0], [-20, 0, -40]), 4: ([-30, -34, -20], [-10, 0, 0], [-10, 0, -50])},
}


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    save = lambda n, d: json.dump(d, open(os.path.join(out, n + '.json'), 'w', encoding='utf-8'), indent=1)
    for n, f in (('hero', hero), ('goblin', goblin)): save(n, f())
    for (n, move, side), drawings in BY_SIDE.items():
        d = json.loads(json.dumps({'hero': hero, 'goblin': goblin}[n]()))
        for i, (arm, hand, weapon) in drawings.items(): d['moves'][move]['poses'][i].update({'right arm': arm, 'right hand': hand, {'hero': 'right sword', 'goblin': 'right club'}[n]: weapon})
        save(f'{n}-{move}-{side}', d)
