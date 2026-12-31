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


SKIN, NAVY, NAVY2, CREAM, GOLD, WRAP, PLUM, HAIR, HORN = '#e8965f', '#2f3f66', '#262f50', '#efe0c4', '#eda63a', '#ece2d2', '#54395a', '#23222c', '#f6e8c8'
BOOT, WOOD, STEEL, GUARD, FIRE = '#6a3a2a', '#5f3a30', '#c2c6d6', '#2c2a34', '#6fd0ff'


def hero():
    b = B([92, 72, 76], 46, 36); p = b.p
    HIP, KNEE, ANK = (4.9, 0, 23), (5.7, .5, 13.6), (6.2, 0, 4.4)
    # 다리: 통 넓은 바지, 정강이 붕대, 장화
    b.rod('leg thigh', 'trousers', NAVY2, (4.9, 0, 24), (5.7, .3, 13), 5.0, 5.2); b.ball('leg thigh', 'trousers', NAVY2, (5.7, .4, 13.6), 5.2)
    b.rod('leg shin', 'trousers', NAVY2, (5.7, .4, 14), (6.0, .1, 11.2), 5.2, 4.8)
    b.rod('leg shin', 'shin bandages', WRAP, (6.0, 0, 11.6), (6.2, 0, 4.4), 3.1, 2.9)
    b.rod('leg foot', 'boots', BOOT, (6.2, -.4, 5.4), (6.3, -.2, 2.0), 3.3, 3.3); b.rod('leg foot', 'boots', BOOT, (6.3, -2.0, 2.0), (7.0, 5.0, 1.6), 3.1, 2.7)
    # 몸통
    b.ball('body', 'trousers', NAVY2, (0, 0, 23), (8.6, 5.4, 5.2))
    b.ring('body', 'jacket', NAVY, [[24.5, 9.0], [30.5, 8.0], [34, 7.6], [40, 8.3], [43.6, 7.4], [45.6, 4.6]], (0, 0), .64)
    b.rod('body', 'neck', SKIN, (0, .4, 43.6), (0, .8, 49.5), 2.7)
    b.flat('body', 'crossed collar', CREAM, [(-5.9, 45.8), (-3.0, 46.4), (.6, 40.6), (-1.4, 39.2)], 1.0, 8, mark=True)
    b.flat('body', 'crossed collar', CREAM, [(5.6, 46.2), (2.6, 46.4), (-6.2, 34.6), (-2.8, 34.6)], 1.0, 8, mark=True)
    b.ring('body', 'yellow belt', GOLD, [[32.6, 8.3], [35.2, 8.3]], (0, 0), .68); b.ring('body', 'navy belt', '#1f2746', [[30.4, 8.3], [32.6, 8.3]], (0, 0), .68)
    b.ball('body', 'yellow belt', GOLD, (.9, 5.6, 33.4), (1.7, 1.6, 2.0))
    b.rod('sash', 'belt ends', GOLD, (.2, 6.3, 32.4), (-1.6, 6.9, 20.2), 1.35, 1.6); b.rod('sash', 'belt ends', GOLD, (1.8, 6.2, 32.4), (4.2, 6.7, 19.6), 1.3, 1.6)
    # 팔: 맨 위팔에 푸른 불꽃 무늬, 팔뚝 붕대, 주먹
    b.ball('arm', 'bare arms', SKIN, (8.7, 0, 42.2), (3.0, 3.0, 2.9)); b.rod('arm', 'bare arms', SKIN, (9.1, 0, 42.4), (10.7, .2, 32.6), 2.7, 2.4)
    b.ball('arm', 'blue flame marks', FIRE, (11.8, 1.0, 38.2), (1.5, 1.9, 2.4), mark=True)
    b.rod('hand', 'arm bandages', WRAP, (10.7, .2, 33.4), (11.9, 1.0, 26.2), 2.75, 2.55); b.ball('hand', 'fists', SKIN, (12.3, 1.4, 23.2), (2.7, 2.8, 3.1))
    # 망토: 어깨에 걸쳐 등을 덮고, 바람에 왼쪽으로 쏠림
    b.ball('body', 'cape shoulders', PLUM, (.8, -2.2, 44.2), (9.6, 4.6, 2.7), behind=True)
    b.P.append(dict(name='torn cape', color=PLUM, prism=[[round(b.cx + x, 1), z] for x, z in ((-7.4, 44.6), (8.8, 45), (15.0, 35), (21.0, 25.5), (24.6, 22.4), (21.6, 20.4), (22.4, 16.6), (18.2, 18.8), (17.2, 13.6), (13.4, 17.2), (10.8, 12.2), (7.6, 16.4), (4.2, 11.8), (.8, 15.8), (-2.6, 12), (-5.6, 16.4), (-8.4, 14.4), (-8.4, 30))],
                    along='y', **{'from': b.cy + 4.0, 'to': b.cy + 6.4}, turn={'about': 'x', 'by': 8, 'at': p(0, -4, 44)}, of='cape'))
    # 머리
    b.ball('head', 'face', SKIN, (0, .9, 54.6), (6.3, 6.2, 6.6)); b.ball('head', 'face', SKIN, (0, 7.0, 53.4), (1.0, 1.2, 1.2))
    for x, f, z, r in ((0, -1.8, 58.8, (8.4, 7.4, 8.2)), (0, -4.6, 53.8, (7.6, 4.6, 6.8)), (7.0, -1.4, 56.6, (2.8, 3.6, 5.2)), (-7.0, -1.4, 56.6, (2.8, 3.6, 5.2)),
                       (8.6, -.8, 60.4, 3.1), (-8.6, -.8, 60.4, 3.1), (8.0, -2.4, 52.6, 2.5), (-8.0, -2.4, 52.6, 2.5), (3.6, 3.8, 61.4, 3.0), (-3.6, 3.8, 61.4, 3.0), (0, 4.6, 60.8, 2.7),
                       (4.6, -1.6, 65.0, 2.9), (-4.4, -1.2, 64.8, 2.9), (.4, -1.4, 66.0, 2.6), (5.0, -7.2, 57.2, 2.8), (-5.0, -7.2, 57.2, 2.8), (0, -8.2, 60.6, 2.7), (3.4, -7.2, 49.4, 2.4), (-3.4, -7.2, 49.4, 2.4)):
        b.ball('head', 'black curly hair', HAIR, (x, f, z), r)
    b.rod('head', 'ears', SKIN, (8.0, .8, 53.8), (11.6, -.4, 56.2), 2.0, .8, mirror='x')
    b.rod('head', 'small ivory horns', HORN, (5.0, 1.0, 64.2), (6.6, 1.2, 67.0), 2.1, 1.5, mirror='x'); b.rod('head', 'small ivory horns', HORN, (6.6, 1.2, 66.8), (6.7, 1.4, 70.2), 1.4, .6, mirror='x')
    for s in (1, -1): b.ball('head', 'dark eyes', '#17161d', (s * 2.8, 6.4, 55.2), (1.15, 1.8, 1.7), mark=True)
    b.flat('head', 'mouth', '#a5563c', [(-1.4, 51.6), (1.4, 51.6), (1.4, 50.8), (-1.4, 50.8)], 4, 9, mark=True)
    # 대검: 오른손, 끝이 아래 바깥 앞쪽
    h = np.array([-12.3, 1.4, 23.2]); d = np.array([-.56, .46, -.66]); d /= np.linalg.norm(d); u = np.array([0, 0, 1.]) - d * d[2]; u /= np.linalg.norm(u); q = lambda t, v=0: tuple(h + d * t + u * v)
    b.rod('right sword', 'dark sword grip', GUARD, q(-4), q(3.4), 1.2); b.rod('right sword', 'blade, wooden half', WOOD, q(3.6, 1.3), q(27, 1.4), 1.9, 1.9); b.rod('right sword', 'blade, wooden half', WOOD, q(27, 1.4), q(30, .6), 1.8, .8)
    b.rod('right sword', 'blade, steel half', STEEL, q(5, -1.5), q(27, -1.6), 1.7, 1.9); b.rod('right sword', 'blade, steel half', STEEL, q(27, -.6), q(33.5, .4), 2.4, .7)
    b.rod('right sword', 'dark sword grip', GUARD, q(3.6, -3.8), q(3.6, 3.8), 1.3)
    for t in (10, 15.5, 21): b.ball('right sword', 'blue sparks', FIRE, q(t, 1.5), 1.25, mark=True)
    J = {'body': {'at': p(0, 0, 23)}, 'head': {'at': p(0, .4, 47)}, 'arm': {'at': p(8.7, 0, 42.2), 'pair': True, 'swings': 24}, 'hand': {'at': p(10.7, .2, 33), 'on': 'arm', 'pair': True, 'swings': 16},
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
    return {'name': 'hero', 'size': b.size, 'look': 'a young wanderer of the goblin people of old Korean tales, slender, three and a half heads tall: thick black hair with short curls in blunt tufts, two small ivory horns, pointed ears, dark calm eyes, straight brows, a small mouth, warm light skin; a sleeveless dark navy jacket with a broad pale collar crossed over the chest, a narrow yellow belt over a navy one with two hanging yellow ends, a small light blue flame mark on each bare upper arm, white bandages on the forearms and the shins, wide dark navy trousers ending below the knee, brown leather boots, a torn dark plum cape on his back that the wind draws to his left; in his right hand a broad heavy sword, one half of the blade dark wood with three tiny light blue sparks, the other half pale chipped steel',
            'joints': J, 'parts': b.P, 'mirror': False,
            'moves': {'stand': {}, 'walk': {'step': 5, 'beat': 5, 'lift': 1, 'bounce': 2, 'lean': 4},
                      'run': {'what': 'one fast run: both feet leave the ground twice, the body leans forward, the sword trails low behind him, the cape streams back', 'poses': run, 'ticks': [4] * 8, 'loop': True, 'events': {'0': 'step', '4': 'step'}},
                      'cut': {'what': 'one wide sweeping blow with the heavy sword, from far back on his right side across the front down to his left', 'poses': cut, 'ticks': [5, 7, 2, 3, 8, 6], 'loop': False, 'events': {'3': 'hit'}}}}


CLAY, HEMP, STRAW, SHAG, TUSK, CLUB = '#a9512f', '#c9b48a', '#d8a94e', '#2b2226', '#f3e6c6', '#7a4c30'


def goblin():
    b = B([88, 72, 70], 44, 36); p = b.p
    HIP, KNEE, ANK = (6.4, 0, 16), (8.4, 1.2, 9.4), (8.0, 0, 3.4)
    b.rod('leg thigh', 'hemp trousers', HEMP, (6.2, 0, 17), (8.4, 1, 8.6), 5.8, 5.0); b.rod('leg shin', 'clay red skin', CLAY, (8.4, .8, 9.6), (8.0, 0, 3.2), 3.6, 3.2)
    b.rod('leg foot', 'straw shoes', STRAW, (8.0, -3, 1.9), (9.0, 6, 1.7), 3.3, 3.1); b.ball('leg foot', 'clay red skin', CLAY, (8.2, .4, 4), (3.0, 3.6, 2.2))
    b.ball('body', 'hemp trousers', HEMP, (0, 0, 16.6), (11.4, 8.2, 5.4))
    b.ball('body', 'hemp vest', '#b9a37a', (0, -1.4, 30), (13.6, 8.8, 13.4)); b.ball('body', 'clay red skin', CLAY, (0, 3.2, 26), (9.6, 8.6, 9.8)); b.ball('body', 'clay red skin', CLAY, (0, 2.6, 36), (7.4, 6.4, 6.2))
    b.ring('body', 'straw rope belt', STRAW, [[17.2, 11.8], [19.8, 12.0]], (0, .6), .84); b.ball('body', 'gourd bottle', '#c67a35', (11.8, 3.6, 13.6), 2.7); b.ball('body', 'gourd bottle', '#c67a35', (11.6, 3.4, 17.6), 1.8)
    b.ball('arm', 'clay red skin', CLAY, (12.6, 0, 37), (4.9, 4.8, 4.8)); b.rod('arm', 'clay red skin', CLAY, (13.0, 0, 37), (16.6, .2, 27), 4.5, 3.9)
    b.rod('hand', 'clay red skin', CLAY, (16.6, .2, 28), (17.4, 2, 19), 4.0, 3.4); b.ball('hand', 'big fists', '#b65a35', (17.6, 2.4, 15.6), (4.1, 4.2, 4.2))
    b.ball('head', 'face', CLAY, (0, 2.6, 47.4), (8.6, 7.4, 7.6)); b.ball('head', 'face', CLAY, (0, 3.2, 43), (7.8, 6.6, 4.4)); b.rod('head', 'ears', CLAY, (8.0, .6, 46.6), (12, -.4, 49.2), 2.0, .9, mirror='x')
    for x, f, z, r in ((0, -1.6, 50.2, (9.4, 7.2, 7.2)), (0, -4, 44.6, (8.2, 4.6, 6.2)), (8.2, .8, 46, (2.4, 3.2, 5)), (-8.2, .8, 46, (2.4, 3.2, 5)), (5.4, 3.6, 54.4, 3.0), (-5.4, 3.6, 54.4, 3.0), (0, 4.2, 55, 2.9)): b.ball('head', 'bristly black hair', SHAG, (x, f, z), r)
    b.ball('head', 'short beard', SHAG, (0, 6.4, 39.9), (5.6, 3.4, 2.8)); b.rod('head', 'topknot', SHAG, (.4, -1.4, 56), (2.2, -2.2, 63.4), 2.4, 3.3); b.rod('head', 'straw band', STRAW, (.6, -1.5, 57.2), (1.0, -1.7, 59), 3.0)
    b.flat('head', 'thick brows', SHAG, [(-6.6, 53.4), (-1.0, 51.6), (-1.0, 50.0), (-6.6, 51.6)], 4, 12, mark=True); b.flat('head', 'thick brows', SHAG, [(6.6, 53.4), (1.0, 51.6), (1.0, 50.0), (6.6, 51.6)], 4, 12, mark=True)
    for s in (1, -1): b.ball('head', 'bulging eyes', '#f7ecc4', (s * 3.7, 8.6, 48.6), (2.2, 2.4, 1.9)); b.ball('head', 'pupils', '#1a1418', (s * 3.5, 10.6, 48.4), (.9, 1.6, 1.0), mark=True)
    b.ball('head', 'lumpy nose', '#c4623a', (0, 9.6, 45.6), (2.9, 2.6, 2.1)); b.flat('head', 'wide mouth', '#4a1a18', [(-4.6, 43.2), (4.6, 43.2), (4.2, 41.4), (-4.2, 41.4)], 4, 12, mark=True)
    b.rod('head', 'blunt tusks', TUSK, (3.0, 9.2, 41.8), (3.3, 9.8, 44.6), 1.1, .8, mirror='x')
    h = np.array([-17.6, 2.4, 15.6]); d = np.array([-.34, .42, -.62]); d /= np.linalg.norm(d); q = lambda t: tuple(h + d * t)
    b.rod('right club', 'knobbly wooden club', CLUB, q(-6), q(6), 1.7, 2.2); b.rod('right club', 'knobbly wooden club', CLUB, q(6), q(17), 2.6, 4.6); b.ball('right club', 'knobbly wooden club', CLUB, q(17), 4.6); b.rod('right club', 'straw rope on the grip', STRAW, q(-5), q(-2.6), 2.0)
    e = np.cross(d, [0, 0, 1.]); e /= np.linalg.norm(e); g = np.cross(d, e)
    for t, a in ((9, 20), (11, 150), (13, 265), (16, 60), (17, 190), (18, 310)): b.ball('right club', 'knots of the club', '#5d3622', tuple(h + d * t + (e * math.cos(math.radians(a)) + g * math.sin(math.radians(a))) * (2.6 + (t - 9) * .22)), 1.7)
    J = {'body': {'at': p(0, 0, 17)}, 'head': {'at': p(0, 1, 41)}, 'arm': {'at': p(12.6, 0, 37), 'pair': True, 'swings': 18}, 'hand': {'at': p(16.6, .2, 27.4), 'on': 'arm', 'pair': True, 'swings': 10}, 'right club': {'at': p(*h), 'on': 'right hand'},
         'leg': {'hip': p(*HIP), 'knee': p(*KNEE), 'ankle': p(*ANK), 'pair': True}}
    A, C = {'left leg': [2, 0, 0], 'right leg': [-2, 0, 0]}, {'left leg': [7, 0, 0], 'right leg': [-5, 0, 10]}
    po = lambda bo, he, ra, rh, cl, la, lh, ft, hi=0: {'body': bo, 'head': he, 'right arm': ra, 'right hand': rh, 'right club': cl, 'left arm': la, 'left hand': lh, 'feet': ft, 'hip': hi}
    swing = [po([-4, 0, -12], [4, 0, 10], [-60, -14, 0], [-50, 0, 0], [-30, 0, 0], [-24, 0, 0], [-30, 0, 0], A, -1), po([-12, 0, -18], [8, 0, 14], [-150, -16, 0], [-46, 0, 0], [-40, 0, 0], [-60, 0, 0], [-40, 0, 0], A, 1),
             po([14, 0, 6], [-8, 0, -4], [-98, -4, 0], [-10, 0, 0], [-34, 0, 0], [-10, 0, 0], [-20, 0, 0], C, -1), po([28, 0, 14], [-18, 0, -10], [-52, 4, 0], [-6, 0, 0], [-26, 0, 0], [22, 0, 0], [-20, 0, 0], C, -3), po([14, 0, 6], [-8, 0, -4], [-26, 0, 0], [-10, 0, 0], [-10, 0, 0], [8, 0, 0], [-14, 0, 0], A, -1)]
    return {'name': 'goblin', 'size': b.size, 'look': 'a wild field goblin of old Korean tales (dokkaebi), a big quarrelsome wrestler, a little less than three heads tall and very broad: dull clay red skin, bristly black hair drawn up into a crooked topknot with a straw band, shaggy sideburns, a short beard, thick brows, big round bulging pale eyes, a broad lumpy nose, a wide mouth with two short blunt tusks from below; an open sleeveless vest of undyed hemp over the bare round belly, a thick straw rope as a belt with a small gourd bottle on his left hip, wide hemp trousers rolled up above the knees, straw shoes; in his right hand a big knobbly wooden club with straw rope round the grip; no horn, no iron spikes',
            'joints': J, 'parts': b.P, 'mirror': True,
            'moves': {'stand': {}, 'walk': {'step': 3, 'beat': 6, 'lift': 1, 'bounce': 2, 'lean': 6}, 'swing': {'what': 'he heaves the club over his head and slams it down on the ground before him', 'poses': swing, 'ticks': [8, 10, 3, 9, 7], 'loop': False, 'events': {'3': 'hit'}}}}


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    for n, f in (('hero', hero), ('goblin', goblin)): json.dump(f(), open(os.path.join(out, n + '.json'), 'w', encoding='utf-8'), indent=1)
