"""검사의 새 동작을 "손이 어디에 있고 칼이 어디를 가리키는가"로 적는다. poses.py 가 관절 각도로 바꾼다.
좌표는 인물 기준(칸): x 인물의 왼쪽, f 앞, z 위, 발바닥이 0. sword 는 칼끝이 가리키는 쪽, left='grip' 은 왼손도 손잡이를 쥠.
lf, rf 는 왼발과 오른발의 [앞, 위, 기울기, 바깥]. hip 은 허리의 높낮이. 옆에서 칼이 안 보이는 방향만 SIDES 에서 바꾼다."""

HEAVY = [                                                                                          # 힘껏 베기(Q)와 돌려 베기(W): 오른 어깨 위로 크게 들었다가 왼쪽 아래로
    dict(body=[6, 0, -34], head=[-2, 0, 28], hip=-4, lf=[5, 0, 0, 1.5], rf=[-7, 0, 4, 1.5], right=(-13, -4, 44), sword=(-.45, -.55, .7), left=(9, 9, 34), cape=[8, 0, 4]),
    dict(body=[-10, 0, -34], head=[8, 0, 28], hip=1, lf=[8, 2, -12, 1.5], rf=[-7, 0, 6, 1.5], right=(-7, 2, 63), sword=(-.45, -.6, .66), left='grip', cape=[2, 0, 4]),
    dict(body=[12, 0, -8], head=[-6, 0, 6], hip=-2, lf=[12, 0, -8, 1.5], rf=[-10, 0, 18, 1.5], right=(-4, 14, 58), sword=(-.4, .3, .86), left='grip', cape=[14, 0, -4]),
    dict(body=[28, 0, 20], head=[-16, 0, -16], hip=-6, lf=[14, 0, 0, 1.5], rf=[-13, 0, 30, 1.5], right=(3, 20, 33), sword=(.5, .6, -.5), left='grip', cape=[16, 0, -8]),
    dict(body=[32, 0, 34], head=[-18, 0, -26], hip=-7, lf=[14, 0, 0, 1.5], rf=[-13, 0, 30, 1.5], right=(8, 15, 24), sword=(.8, .3, -.42), left=(12, 6, 30), cape=[4, 0, -8]),
    dict(body=[12, 0, 10], head=[-6, 0, -8], hip=-3, lf=[8, 0, 0, 1.5], rf=[-8, 0, 12, 1.5], right=(-6, 12, 27), sword=(-.2, .6, -.6), left=(13, 4, 26), cape=[8, 0, -2])]

SMASH = [                                                                                          # 용기 폭발(R): 웅크렸다 뛰어올라 두 손으로 땅에 내리꽂는다. 1, 2번은 공중(뜨는 높이는 게임에서 더한다)
    dict(body=[30, 0, -14], head=[-22, 0, 12], hip=-8, lf=[6, 0, 0, 2], rf=[-6, 0, 10, 2], right=(-13, -7, 26), sword=(-.6, -.7, .2), left=(12, 8, 30), cape=[4, 0, 0]),
    dict(body=[4, 0, -4], head=[-4, 0, 4], hip=-2, lf=[2, 1, 34, 1], rf=[-6, 0, 50, 1], right=(-4, 9, 53), sword=(-.3, -.1, .95), left='grip', cape=[-4, 0, 0]),
    dict(body=[-14, 0, 0], head=[10, 0, 0], hip=-3, lf=[4, 3, 40, 2], rf=[-4, 1, 64, 2], right=(-3, 1, 58), sword=(-.35, -.8, .45), left='grip', cape=[0, 0, 0]),
    dict(body=[44, 0, 0], head=[-32, 0, 0], hip=-9, lf=[12, 0, 0, 3], rf=[-10, 0, 24, 3], right=(-1, 24, 26), sword=(.1, .65, -.7), left='grip', cape=[-2, 0, 0]),
    dict(body=[46, 0, 0], head=[-34, 0, 0], hip=-10, lf=[12, 0, 0, 3], rf=[-10, 0, 24, 3], right=(-1, 24, 24), sword=(.1, .62, -.74), left='grip', cape=[-14, 0, 0]),
    dict(body=[20, 0, -4], head=[-12, 0, 2], hip=-4, lf=[8, 0, 0, 2], rf=[-7, 0, 10, 2], right=(-8, 14, 28), sword=(-.3, .55, -.7), left=(12, 6, 26), cape=[4, 0, 0])]

SHOUT = [                                                                                          # 기합(E): 기운을 모았다가 칼을 하늘로 치켜든다. 정면 하나
    dict(body=[14, 0, -6], head=[-6, 0, 4], hip=-4, lf=[5, 0, 0, 2.5], rf=[-5, 0, 6, 2.5], right=(-10, 11, 36), sword=(-.3, .1, .95), left=(5, 10, 37), cape=[2, 0, 0]),
    dict(body=[20, 0, -8], head=[-10, 0, 6], hip=-7, lf=[5, 0, 0, 3.5], rf=[-5, 0, 6, 3.5], right=(-11, 11, 31), sword=(-.5, .1, .85), left=(5, 11, 33), cape=[-6, 0, 0]),
    dict(body=[2, 0, -4], head=[-4, 0, 2], hip=-2, lf=[5, 0, 0, 3.5], rf=[-5, 0, 6, 3.5], right=(-14, 6, 50), sword=(-.35, .1, .93), left=(13, 7, 32), cape=[14, 0, 0]),
    dict(body=[-8, 0, 0], head=[-2, 0, 0], hip=0, lf=[4, 0, 0, 4], rf=[-4, 0, 0, 4], right=(-11, 2, 65), sword=(-.12, 0, 1), left=(15, 3, 30), cape=[40, 0, 0]),
    dict(body=[-6, 0, 0], head=[-2, 0, 0], hip=-1, lf=[4, 0, 0, 4], rf=[-4, 0, 0, 4], right=(-11, 2, 64), sword=(-.16, 0, 1), left=(16, 3, 31), cape=[28, 0, 0]),
    dict(body=[4, 0, 0], head=[-2, 0, 0], hip=-1, lf=[3, 0, 0, 2.5], rf=[-3, 0, 0, 2.5], right=(-16, 6, 34), sword=(-.75, .35, .1), left=(13, 4, 26), cape=[10, 0, 0])]

HURT = [                                                                                           # 맞기: 젖혀졌다가 왼팔로 막으며 돌아온다
    dict(body=[-17, 0, 16], head=[13, 0, -10], hip=-4, lf=[7, 0, -10, 2], rf=[-8, 0, 8, 2], right=(-16, 1, 33), sword=(-.45, .2, -.75), left=(8, 12, 45), cape=[-4, 0, 0]),
    dict(body=[8, 0, 14], head=[-4, 0, -8], hip=-5, lf=[6, 0, 0, 2], rf=[-7, 0, 8, 2], right=(-15, 5, 30), sword=(-.4, .45, -.75), left=(7, 13, 40), cape=[4, 0, 0])]

FALL = [                                                                                           # 쓰러지기: 맞고 젖혀졌다가 칼을 짚고 무릎을 꿇는다. 그 뒤는 게임에서 도깨비불로 흩어진다
    dict(body=[-18, 0, 12], head=[10, 0, -6], hip=-3, lf=[7, 0, -12, 2], rf=[-9, 0, 8, 2], right=(-18, 0, 40), sword=(-.75, -.1, .3), left=(16, 6, 42), cape=[0, 0, 0]),
    dict(body=[22, 0, -8], head=[12, 0, 4], hip=-7, lf=[9, 0, 0, 2], rf=[-8, 0, 30, 2], right=(-11, 15, 30), sword=(-.12, .15, -.97), left=(9, 11, 27), cape=[2, 0, 0]),
    dict(body=[24, 0, -4], head=[12, 0, 0], hip=-12, lf=[9, 0, 0, 3], rf=[-12, 0, 66, 1.5], right=(-9, 16, 30), sword=(-.05, .05, -1), left=(9, 14, 18), cape=[-6, 0, 0]),
    dict(body=[36, 0, 0], head=[20, 0, 0], hip=-13, lf=[9, 0, 0, 3], rf=[-12, 0, 66, 1.5], right=(-8, 17, 30), sword=(0, .05, -1), left=(10, 14, 12), cape=[-14, 0, 0]),
    dict(body=[44, 0, 2], head=[26, 0, 2], hip=-14, lf=[9, 0, 0, 3], rf=[-12, 0, 66, 1.5], right=(-7, 18, 29), sword=(.03, .05, -1), left=(10, 14, 7), cape=[-20, 0, 0])]

MOVES = {
    'heavy': dict(aims=HEAVY, sides=['s', 'se', 'e', 'ne', 'n', 'nw', 'w', 'sw'], ticks=[4, 5, 1, 3, 9, 8], events={'3': 'hit'},
                  what='one mighty slanting blow with the heavy sword held in both hands: drawn up behind the right shoulder, a long step forward, down across the front to his lower left'),
    'smash': dict(aims=SMASH, sides=['s', 'se', 'e', 'ne', 'n', 'nw', 'w', 'sw'], ticks=[5, 5, 6, 2, 12, 9], events={'3': 'hit'},
                  what='a leaping blow: he crouches, jumps up with the heavy sword raised over his head in both hands (in drawings 2 and 3 both feet are off the ground, there is no ground under them), and drives it down before him into the ground'),
    'shout': dict(aims=SHOUT, sides=['s'], ticks=[5, 7, 3, 6, 10, 6], events={'3': 'hit'}, what='a battle cry: he gathers his strength, bent forward, then throws his chest out and thrusts the heavy sword straight up to the sky with his right hand'),
    'hurt': dict(aims=HURT, sides=['s', 'se', 'e', 'ne', 'n', 'nw', 'w', 'sw'], ticks=[6, 5], events={}, what='struck by a blow: thrown back a little with the left arm raised to guard, then bent forward behind that arm, the knees bent'),
    'fall': dict(aims=FALL, sides=['se', 'sw'], ticks=[7, 8, 8, 10, 30], events={}, what='he is beaten: thrown back by the last blow, he staggers, props himself on the heavy sword whose tip stands on the ground, goes down on one knee and lets his head sink')}

FACE = {1: dict(left=(12, 9, 44)), 2: dict(left=(12, 9, 38))}                                       # 앞모습에서는 왼팔이 얼굴을 가리지 않게
SIDES = {
    ('heavy', 's'): FACE, ('heavy', 'se'): FACE,
    ('heavy', 'e'): {4: dict(sword=(.2, .8, -.55))},
    ('heavy', 'ne'): {0: dict(sword=(-.75, -.2, .6)), 1: dict(sword=(-.6, -.3, .75)), 3: dict(right=(-5, 20, 34), sword=(-.35, .8, -.45)), 4: dict(right=(-3, 18, 26), sword=(-.15, .85, -.5))},
    ('heavy', 'n'): {3: dict(right=(-10, 16, 34), sword=(-.75, .4, -.4), left=(10, 10, 32))},
    ('heavy', 'w'): {4: dict(sword=(.2, .85, -.5))},
    ('heavy', 'sw'): {0: dict(right=(-14, 2, 44), sword=(-.6, .1, .8)), 1: dict(left=(12, 9, 44)), 2: dict(left=(12, 9, 38)), 3: dict(sword=(-.15, .85, -.5)), 4: dict(sword=(.1, .85, -.5))},
    ('smash', 'ne'): {0: dict(right=(-15, -2, 28), sword=(-.95, -.1, .05))},
    ('smash', 'n'): {3: dict(right=(-9, 18, 27), sword=(-.55, .45, -.7), left=(11, 16, 26)), 4: dict(right=(-9, 18, 25), sword=(-.55, .42, -.72), left=(11, 16, 23))},
    ('smash', 'sw'): {0: dict(right=(-15, -2, 28), sword=(-.85, .1, .1))}}
