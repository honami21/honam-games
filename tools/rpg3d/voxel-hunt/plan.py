"""새 마을(고갯마을)의 배치. tools/rpg3d/town/town.py(도트 스레드가 짠 배치도)를 그대로 옮기고, 빚은 모형에 맞춰 고친 줄에만 "복셀"이라고 적었다.

미터 단위. x 동쪽, z 남쪽(+), y 위. (0, 0) = 주인공이 처음 서는 자리, y 0 = 광장 바닥.
face = 앞면이 보는 쪽(도): 0 남쪽, 90 동쪽, 180 북쪽, -90 서쪽. three.js 의 rotation.y 와 같다(앞이 +z 인 모형).
도트(복셀) 하나 = 2.5cm, 게임 한 칸 = 1.35m, 주인공 72복셀 = 1.8m, 달리기 1초에 4.5m."""
import json, sys
import numpy as np

DOT, TILE, HERO, RUN = .025, 1.35, 1.8, 4.5
START = dict(x=0., z=0., look=180, dist=10.5, pitch=.20, fov=50)          # 처음 서는 자리와 첫 카메라(북쪽을 본다)
CENTER, RADIUS = (0., -9.), (36.5, 37.)                                    # 걸을 수 있는 둘레(모서리가 둥근 네모)
BOUND = (-44., 44., -56., 38.)                                             # 땅을 만드는 넓이

rad = np.radians
def axis(face): a = rad(face); return np.array([np.sin(a), np.cos(a)]), np.array([np.cos(a), -np.sin(a)])          # 앞쪽, (앞에서 보아) 오른쪽

# ---- 건물 -------------------------------------------------------------------
HOUSE = {}
def house(id, ko, front, face, body, roof, eave, ridge, **more):
    """front: 앞벽 한가운데가 닿는 땅, body: 벽의 [너비, 깊이], roof: 지붕의 [너비, 깊이], eave: 처마 밑 높이, ridge: 용마루 높이"""
    d, _ = axis(face); c = np.array(front) - d * body[1] / 2
    HOUSE[id] = dict(ko=ko, x=round(float(c[0]), 3), z=round(float(c[1]), 3), face=face, body=list(body), roof=list(roof), eave=eave, ridge=ridge, **more)

house('shop', '잡화점', (-9.0, -12.8), 38, (6.4, 4.2), (7.7, 5.6), 2.60, 5.25, door=(1.5, 2.0), npc='꽃분 할머니', role='shop')
house('smith', '대장간', (9.6, -12.4), -40, (6.3, 4.4), (7.6, 5.7), 2.50, 4.50, door=(1.5, 2.0), top=5.8, npc='쇠돌 아저씨', role='smith')
house('store', '창고', (-10.2, -2.6), 72, (5.4, 4.2), (6.6, 5.5), 2.90, 5.10, door=(2.3, 2.1), base=.35, npc='복덩 할아버지', role='store')
house('portal', '순간이동 문', (9.2, -2.55), -70, (4.4, 1.6), (4.4, 2.6), 2.45, 3.55, door=(2.1, 2.4), role='guide')
house('board', '게시판', (-.35, -9.85), 6, (3.1, .5), (3.3, 1.3), 2.05, 2.80, door=None, role='board')
house('chief', '촌장집', (-1.0, -23.4), 4, (7.9, 5.0), (9.8, 7.2), 3.15, 6.00, door=(1.4, 2.0), base=.65, y=2.0)
house('pavilion', '정자', (11.7, -22.3), -28, (3.5, 3.5), (5.1, 5.1), 2.80, 4.90, door=None, base=.85, y=2.0)
house('inn', '주막', (-29.0, -13.6), 16, (7.2, 3.6), (8.6, 4.9), 2.40, 4.55, door=(1.4, 2.0), wing=(3.3, 3.2))
house('mill', '물레방앗간', (-23.9, -23.0), 0, (3.3, 3.6), (4.6, 4.8), 2.30, 4.00, door=(1.3, 1.9), wheel=2.7, y=.5)
house('farm', '농가', (20.0, -13.2), -12, (6.2, 4.2), (6.9, 5.4), 2.40, 4.40, door=(1.4, 2.0), y=.3)
house('shed', '헛간', (27.6, -12.6), -34, (2.8, 1.9), (3.3, 2.7), 1.90, 3.17, door=None, y=.4)
house('gate', '마을 문', (1.3, 21.9), 0, (4.2, .9), (5.4, 2.6), 3.10, 4.55, door=(2.5, 2.8), y=-.6)

TREE = dict(ko='당산나무', x=-4.4, z=-8.6, seat=2.3, trunk=1.05, crown=6.0, low=5.4, high=12.0)          # seat: 둘레에 앉는 돌단의 반지름, low: 가장 낮은 가지, high: 꼭대기

# ---- 길 ---------------------------------------------------------------------
PLAZA = dict(x=-.2, z=-6.4, rx=9.6, rz=7.4)
ROAD = {                                                  # 이름: (너비, [가운데 줄])
    'south': (3.6, [(0, -1), (.3, 5), (1.0, 9), (1.3, 14), (1.2, 18), (1.3, 23), (2.0, 30), (2.6, 40)]),
    'west': (3.2, [(-5.0, -3.8), (-8.4, -6.6), (-12, -8.6), (-15.5, -9.2), (-19.6, -9.4), (-23.5, -9.2), (-29, -8.2), (-46, -7.4)]),
    'east': (3.2, [(6, -6.6), (11.5, -7.3), (17, -7.7), (23, -7.2), (30, -6.5), (46, -6.6)]),
    'steps': (3.0, [(3.2, -8), (4.3, -13), (4.6, -17), (4.6, -21.4)]),
    'pass': (2.7, [(4.6, -20.8), (5.4, -23.2), (7.6, -26.6), (7.4, -31), (9.4, -35.4), (10.6, -40.5), (10.8, -58)]),
    'yard': (3.0, [(4.6, -21.0), (.5, -20.9), (-6, -21.4)]),
    'view': (1.8, [(5.0, -21.6), (8.2, -21.9), (10.6, -21.2)]),
    'bank': (2.1, [(-15.2, -9.4), (-16.2, -13.6), (-15.9, -18.6), (-13.6, -22.4), (-10.4, -23.2), (-6, -21.6)]),
    'ford': (1.7, [(-15.8, -19.4), (-19.4, -20.4), (-23.4, -20.8)]),
    'mill': (2.1, [(-24.2, -9.2), (-24.2, -14.4), (-23.8, -20), (-24.0, -20.6)]),
    'field': (2.2, [(6.2, -.6), (9.6, 2.7), (13.2, 5.0), (19.6, 5.0), (22.8, 1.6), (23.6, -3), (23.2, -7)]),
    'wash': (1.7, [(-4.4, .4), (-8.2, 3.4), (-9.4, 6.0)]),
    'back': (2.1, [(1.2, 16.4), (-6, 17.0), (-14, 15.0), (-21.6, 9.6), (-25.2, 1.6), (-25.6, -5), (-25.6, -8.6)]),
}
YARD = [(-26.8, -11.4, 3.2, 2.4), (19.4, -11.0, 4.2, 2.2), (-1.0, -21.4, 6.2, 2.0), (1.3, 19.6, 3.6, 2.4)]          # 마당: x, z, 반지름 둘
EXIT = {                                                  # 나가는 곳: 여기를 지나면 지금 게임의 문 안내(1포인트에 사냥 10분)가 열린다
    'n': dict(ko='마을 앞 들판, 고갯길', x=10.2, z=-39.5), 's': dict(ko='허수아비 논밭', x=1.6, z=25.6),
    'e': dict(ko='강 다리', x=33.4, z=-6.5), 'w': dict(ko='선착장', x=-34.2, z=-7.8)}

# ---- 물 ---------------------------------------------------------------------
STREAM = [(-17.2, -36.6), (-17.8, -31), (-19.4, -25), (-20.0, -18), (-19.6, -9.5), (-19.4, -3), (-17.4, 3.6), (-12.4, 8.8), (-5, 11.4), (1.2, 11.7), (8, 11.3), (15, 11.9), (22, 14.4), (30, 17.6), (46, 22)]
LEVEL = [.35, .20, -.45, -.75, -1.1, -1.15, -1.15, -1.2, -1.2, -1.2, -1.25, -1.25, -1.3, -1.35, -1.5]          # 물 높이
WET = 1.7                                                 # 물의 반너비
POOL = dict(x=-17.4, z=-35.2, r=3.5, y=.35)
WHEEL = dict(x=-21.55, z=-24.8, y=1.85, r=1.35)                  # 물레: 굴대 자리. 아래 물길을 판다 (복셀: 방앗간 동쪽 벽의 굴대 구멍에 맞춤)
FLUME = [(-21.55, -27.95), (-21.55, -31.45), (-21.55, -34.95)]; FLUME_Y = 3.32          # 복셀: 폭포 옆 바위에서 물레 위로 물을 나르는 홈통(한 토막 3.5m)
WASH = dict(ko='빨래터', x=-9.7, z=7.8, r=1.25, y=-1.02)      # 물가에 닿게 낮춘 자리
FALL = dict(ko='폭포', x=-17.2, z=-38.6, wide=2.6, top=9.6, face=8)
BRIDGE = {                                                # 다리: 가운데, 길이, 너비, 누운 쪽(긴 쪽이 향하는 도), 바닥 높이, 가운데가 솟은 높이
    'arch': dict(ko='돌다리', x=-19.6, z=-9.4, long=6.4, wide=2.9, turn=90, y=.0, rise=.85),
    'plank': dict(ko='나무다리', x=1.2, z=11.6, long=5.2, wide=2.6, turn=2, y=-.35, rise=.12),
    'ford': dict(ko='쪽다리', x=-19.9, z=-20.5, long=5.4, wide=1.2, turn=82, y=.12, rise=.05)}

# ---- 높은 터 -------------------------------------------------------------------
WALL = [(-12.6, -23.2), (-9, -21.4), (-5, -20.0), (0, -19.2), (4.6, -18.9), (9, -19.0), (12.5, -19.9), (15.6, -21.8), (18.2, -24.6)]          # 축대의 앞줄
HIGH = 2.0
STAIR = dict(x=4.6, z0=-16.9, z1=-20.9, wide=3.0, n=10)          # 한 단 높이 20cm, 디딤 40cm

# ---- 사람 --------------------------------------------------------------------
def before(id, out, side=0.):
    """건물 앞벽에서 out 만큼 나온 자리"""
    h = HOUSE[id]; d, t = axis(h['face']); p = np.array([h['x'], h['z']]) + d * (h['body'][1] / 2 + out) + t * side; return round(float(p[0]), 2), round(float(p[1]), 2)
FOLK = {}
def folk(id, ko, at, face, tall, y=0., **more): FOLK[id] = dict(ko=ko, x=at[0], z=at[1], y=y, face=face, tall=tall, **more)
folk('granny', '꽃분 할머니', before('shop', 1.25, -1.2), 38, 1.55, role='shop')
folk('smithy', '쇠돌 아저씨', before('smith', .47), -40, 1.95, role='smith')          # 복셀: 모루 뒤에 서서 광장을 보며 두드린다
folk('keeper', '복덩 할아버지', before('store', 1.25, 1.6), 62, 1.65, role='store')
folk('elder', '촌장', (1.9, -21.0), 10, 1.68, 2.0)
folk('host', '주모', before('inn', 1.35, 2.5), 40, 1.62)
folk('miller', '방앗간 아이', (-22.9, -20.7), 30, 1.25, .3)
folk('farmer', '농부', (16.9, .61), -84, 1.72, .15)          # 복셀: 배추 이랑 사이에 선다
folk('kid_a', '달래', (-1.25, -5.35), 60, 1.12)          # 복셀: 당산나무 돌단의 항아리를 가리지 않게 조금 오른쪽
folk('kid_b', '막둥이', (-.626, -4.989), -120, 1.05)          # 복셀: 마주 서서 손뼉이 닿게 가까이
folk('washer', '빨래하는 이', (-9.9, 7.6), 10, 1.2, -1.02)
folk('traveler', '길손', before('inn', 3.3, .2), 100, 1.75)

# ---- 물건 --------------------------------------------------------------------
PUT = {}                                                   # 이름 → [x, z, 돌림(라디안), 크기]
BOX, ROUND, LAMP = [], [], []                               # 부딪히는 자리: 돌린 네모 [x, z, 반너비, 반깊이, 도], 동그라미 [x, z, r]. 불빛: [x, y, z, 세기, 넓이, 켜짐]
def put(n, x, z, face=0., s=1.): PUT.setdefault(n, []).append([round(float(x), 3), round(float(z), 3), round(float(rad(face)), 3), round(float(s), 2)])
def solid(x, z, r): ROUND.append([round(float(x), 2), round(float(z), 2), round(float(r), 2)])
def block(x, z, w, d, face=0.): BOX.append([round(float(x), 3), round(float(z), 3), round(w / 2, 3), round(d / 2, 3), face])

def near_house(id, out, side):          # 앞벽에서 out 만큼 나오고 옆으로 side 만큼 간 자리
    return before(id, out, side)
def props():
    for id, h in HOUSE.items():
        if id == 'gate':                                        # 문기둥 둘
            d, t = axis(h['face'])
            for s in (-1, 1): block(h['x'] + t[0] * s * 1.72, h['z'] + t[1] * s * 1.72, .75, .9, h['face'])
        elif id == 'portal':
            d, t = axis(h['face'])
            for s in (-1, 1): block(h['x'] + t[0] * s * 1.5, h['z'] + t[1] * s * 1.5, .9, 1.5, h['face'])
        elif id == 'pavilion': block(h['x'], h['z'], 3.7, 3.7, h['face'])
        elif id == 'chief': block(h['x'], h['z'], 9.0, 6.1, h['face'])
        elif id == 'inn':
            d, t = axis(h['face']); block(h['x'], h['z'], 7.2, 3.6, h['face']); w, q = h['wing']; p = np.array([h['x'], h['z']]) + d * (1.8 + q / 2) - t * (3.6 - w / 2); block(p[0], p[1], w, q, h['face'])
        else: block(h['x'], h['z'], h['body'][0], h['body'][1], h['face'])
    block(WHEEL['x'] + .1, WHEEL['z'], 1.3, 3.2)          # 복셀: 물레
    for s in (-1, 1): block(STAIR['x'] + s * 1.73, (STAIR['z0'] + STAIR['z1']) / 2, .46, 4.5)          # 복셀: 돌계단의 소맷돌
    solid(TREE['x'], TREE['z'], TREE['seat'])

    # 잡화점 앞: 좌판, 바구니, 항아리
    f = 38
    for out, side, n, r in ((.95, 2.0, 'stand', .0), (.6, 3.65, 'jar_big', .42), (1.3, 3.75, 'jar_small', .3), (.6, -3.1, 'basket', .33)):
        x, z = before('shop', out, side); put(n, x, z, f)
        if r: solid(x, z, r)
    x, z = before('shop', .95, 2.0); block(x, z, 2.4, .9, f)
    # 대장간 앞: 모루, 물통, 칼 걸이
    for out, side, n, r in ((1.2, -.0, 'anvil', .42), (.7, -2.8, 'rack', 0), (.75, 2.7, 'bucket', .3), (.5, 3.7, 'logs', .72)):
        x, z = before('smith', out, side); put(n, x, z, -40)
        if r: solid(x, z, r)
    x, z = before('smith', .7, -2.8); block(x, z, 1.7, .6, -40)
    # 창고 앞: 궤짝과 가마니, 장부 상
    x, z = before('store', .8, -2.0); put('crates', x, z, 72); block(x, z, 1.5, 1.1, 72)
    x, z = before('store', .75, 2.75); put('sacks', x, z, 72); solid(x, z, .6)
    # 광장: 들마루 하나, 우물
    put('bench', -6.4, -.4, -20); block(-6.4, -.4, 1.7, 1.05, -20)
    put('well', -3.0, -15.6, 10); solid(-3.0, -15.6, .95)
    put('cart', 6.6, 2.0, -28); block(6.6, 2.0, 1.3, 2.3, -28)
    # 높은 터: 장독대, 감나무
    put('jars', -7.9, -25.9, 96); block(-7.9, -25.9, 1.05, 3.04, 4); put('persimmon', 3.9, -28.6, 40, 1.05); solid(3.9, -28.6, .34)
    # 주막: 평상 셋, 용수 장대, 술독, 헛간
    for x, z, a in ((*before('inn', 1.9, .95), 16), (*before('inn', 3.35, 1.95), 8), (-29.4, -5.2, -10)): put('bench', x, z, a); block(x, z, 1.7, 1.05, a)
    x, z = before('inn', 3.3, 3.05); put('pole', x, z, 0); solid(x, z, .16); put('jars', -34.4, -14.0, 70); block(-34.4, -14.0, 1.05, 3.04, -20)
    # 농가: 돌담, 장독, 곶감 걸이, 고추 멍석, 감나무
    put('dry', 15.6, -11.7, 20); block(15.6, -11.7, 2.4, .5, 20); put('mat', 21.6, -10.4, -8); put('mat', 19.4, -10.0, 6); put('jar_big', 23.9, -13.4, 0); put('jar_small', 24.5, -12.9, 0); solid(24.1, -13.2, .6); put('persimmon', 15.4, -15.6, 120, 1.1); solid(15.4, -15.6, .35); put('mortar', 17.0, -11.2, 0); solid(17.0, -11.2, .33); put('logs', 24.6, -15.6, -60); solid(24.6, -15.6, .72)
    # 돌담
    for x, z, a, n in ((14.2, -9.9, 4, 'wall_end'), (22.8, -9.35, -5, 'wall_a'), (25.8, -9.05, -6, 'wall_b'), (28.8, -8.75, -6, 'wall_a')): put(n, x, z, a); block(x, z, 1.2 if n == 'wall_end' else 3.0, .5, a)
    for s in (-1, 1):
        for k in range(4): x, z = 1.3 + s * (2.1 + 1.5 + 3 * k), 21.5 - .06 * k * k; put('wall_a' if k % 2 else 'wall_b', x, z, s * 2.4 * k); block(x, z, 3.0, .5, s * 2.4 * k)
    for x, z, a, n in ((-10.9, -26.8, 80, 'wall_a'), (-11.3, -29.8, 84, 'wall_b')): put(n, x, z, a); block(x, z, 3.0, .5, a)
    # 마을 어귀: 장승, 솟대, 돌탑
    put('angry', -1.7, 23.9, 6); put('gentle', 4.4, 23.9, -6); solid(-1.7, 23.9, .42); solid(4.4, 23.9, .4)
    for x, z, a in ((-3.2, 23.1, 10), (-3.9, 23.9, 60), (6.0, 23.2, -30)): put('sotdae', x, z, a); solid(x, z, .15)
    put('pagoda', 8.2, -41.2, 20); solid(8.2, -41.2, .85); put('pagoda', 13.2, -40.0, 200, .8); solid(13.2, -40.0, .7); put('sotdae', 13.0, -42.0, 0); solid(13.0, -42.0, .15)
    # 밭: 배추와 무 이랑
    for i in range(6):
        for j in range(9):
            x, z = 14.4 + i * 1.25, -3.9 + j * .82
            if not (i in (0, 5) and j in (0, 8)): put('cabbage' if i % 3 else 'radish', x + .06 * np.sin(j * 2.1), z, j * 77 + i * 31, .92 + .16 * ((i * 7 + j * 3) % 5) / 5)
    # 빨래터와 징검돌
    for x, z, a, s in ((-9.5, 8.3, 20, 1.1), (-10.5, 7.9, 60, 1.), (-8.7, 7.7, 130, .95), (-9.5, 6.4, 80, .9), (-9.3, 5.6, 10, .9)): put('slab', x, z, a, s)
    lamps(); woods()

def lamps():
    """장독 등: 구멍 난 항아리 속에 도깨비불을 담아 밤을 밝힌다. jar 는 받침돌 위, post 는 장대에 매단 것"""
    def jar(x, z, y=0., s=1.): put('jarlamp', x, z, (x * 37 + z * 11) % 360, s); solid(x, z, .3); LAMP.append([round(x, 2), round(y + .74 * s, 2), round(z, 2), 1.15 * s, .75, 1])          # 복셀: 불꽃은 항아리 아가리에서. 레퍼런스처럼 낮에도 켜 둔다
    def pole(x, z, a, y=0.): put('polelamp', x, z, a); solid(x, z, .14); d, t = axis(a); LAMP.append([round(float(x + t[0] * .62), 2), round(y + 2.04, 2), round(float(z + t[1] * .62), 2), 1.0, 1.1, 1])
    for x, z in ((-2.7, 1.0), (2.7, 1.0), (2.75, -16.5), (6.45, -16.5), (7.0, -6.0)): jar(x, z)
    for x, z in ((-7.6, -20.4), (-3.2, -19.1), (1.0, -18.7), (8.4, -18.4)): jar(x, z - 1.25, HIGH, .85)
    for x, z in ((-16.2, -7.5), (-16.2, -11.2), (-22.6, -7.4), (-22.6, -11.3)): jar(x, z, 0, .9)
    for x, z in ((-.7, 8.6), (2.9, 8.6), (-.6, 14.8), (3.2, 14.8)): jar(x, z, -.45, .9)
    for x, z, a in ((-13.4, -11.3, 0), (13.2, -9.5, 190), (13.2, -5.2, 10), (-27.6, -5.9, 200), (17.8, 6.6, 190), (-9.9, 4.2, 40), (28.6, -4.6, 10)): pole(x, z, a)
    for x, z, a, y in ((9.2, -29.4, 200, 2.3), (7.2, -36.6, 20, 3.8), (-22.2, -18.8, 180, .2), (3.9, 19.9, 180, -.6)): pole(x, z, a, y)

def way(X, Z, wob=0.):
    """길과 광장까지의 거리(안쪽은 음수)"""
    d = (np.hypot((X - PLAZA['x']) / PLAZA['rx'], (Z - PLAZA['z']) / PLAZA['rz']) - 1) * min(PLAZA['rx'], PLAZA['rz']) - .3 * wob
    for w, pts in ROAD.values(): d = melt(d, along(X, Z, pts)[0] - w / 2 - .12 * wob, 1.2)
    for x, z, a, b in YARD: d = melt(d, (np.hypot((X - x) / a, (Z - z) / b) - 1) * min(a, b) - .15 * wob, 1.)
    return d
def melt(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h) * .5
def along(X, Z, pts, vals=None):
    """꺾은줄까지의 거리와, 가장 가까운 자리의 값"""
    best = np.full(np.shape(X), 1e9); val = np.zeros(np.shape(X))
    for i, ((ax, az), (bx, bz)) in enumerate(zip(pts, pts[1:])):
        dx, dz = bx - ax, bz - az; k = np.clip(((X - ax) * dx + (Z - az) * dz) / (dx * dx + dz * dz), 0, 1); d = np.hypot(X - ax - k * dx, Z - az - k * dz); m = d < best; best = np.where(m, d, best)
        if vals is not None: val = np.where(m, vals[i] + (vals[i + 1] - vals[i]) * k, val)
    return best, val
def smooth(pts, n=6):
    """모난 줄을 둥글게(캣멀롬)"""
    P = np.array(pts, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for i in range(1, len(P) - 2):
        for k in range(n): t = k / n; a, b, c, d = P[i - 1], P[i], P[i + 1], P[i + 2]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out + [P[-2]])
FLOW = smooth(np.column_stack([STREAM, LEVEL])); RIVER = [tuple(p[:2]) for p in FLOW]; DEEP = [p[2] for p in FLOW]
for k, (w, p) in list(ROAD.items()): ROAD[k] = (w, [tuple(map(float, q)) for q in smooth(p, 4)])
EDGE = smooth(WALL, 5)

def water(X, Z):
    """물가까지의 거리(물속은 음수)와 물 높이"""
    d, y = along(X, Z, RIVER, DEEP); d = d - WET; p = np.hypot(X - POOL['x'], Z - POOL['z']) - POOL['r']; return np.minimum(d, p), np.where(p < d, POOL['y'], y)
def inside(x, z):
    """높은 터의 안쪽인지: 축대 앞줄보다 북쪽"""
    return (z < np.interp(x, EDGE[:, 0], EDGE[:, 1], left=-99, right=-99)) & (z > -40)
def height(X, Z, noise=0.):
    """땅 높이(m). 광장이 0"""
    s = lambda v, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
    h = np.interp(Z, [-56, -46, -36, -29, -24, -14, 6, 10, 26, 38], [8.4, 6.2, 3.8, 2.3, 1.2, 0, 0, -.55, -.75, -1.0])
    west = np.interp(Z, [-56, -46, -38, -30, -22, -12, 6, 12, 38], [8.4, 6.0, 3.2, 1.0, .5, 0, 0, -.4, -.8]); w = s(-X, 18.5, 21.5); h = h * (1 - w) + west * w
    h = h + .35 * s(X, 13, 20) * s(-Z, -9, -3) * s(Z, -26, -18)                                           # 농가 쪽은 조금 높다
    h = h + 5. * np.clip((np.abs(X + 1) - 33) / 10, 0, 1) ** 1.5 * (1 - .75 * np.exp(-((Z + 7) / 4.5) ** 2))          # 양쪽 언덕. 길이 지나는 데는 낮다
    h = h + noise
    t = inside(X, Z); slope = s(X, -13.4, -10.5) * (1 - s(X, 15.5, 19.5)); h = np.where(t, np.maximum(h, HIGH * slope + h * (1 - slope)), h)          # 높은 터
    r = along(X, Z, ROAD['pass'][1])[0]; k = 1 - s(r, 1.6, 4.2); grade = np.interp(Z, [-56, -46, -36, -28, -22], [7.2, 5.6, 3.5, 2.1, 2.0]); h = np.where(t | (Z < -39), h * (1 - k) + grade * k, h)
    r = along(X, Z, ROAD['bank'][1])[0]; k = 1 - s(r, 1.1, 2.4); grade = np.interp(Z, [-24, -22.6, -13.5, -9], [2.0, 1.95, .05, 0]); h = np.where(~t | (X < -9.5), h * (1 - k) + grade * k, h)          # 물가에서 높은 터로 오르는 비탈
    r = along(X, Z, ROAD['ford'][1])[0]; k = (1 - s(r, .7, 1.7)) * s(X, -24.2, -23.4) * s(-X, 15.2, 15.9); grade = np.interp(X, [-23.9, -22.7, -17.2, -15.4], [.44, .11, .11, 1.2]); h = h * (1 - k) + grade * k          # 복셀: 쪽다리로 내려서는 비탈
    k = s(X, 13.5, 14.0) * s(-X, -21.3, -20.8) * s(Z, -4.6, -4.2) * s(-Z, -3.3, -2.9); h = h + k * .16 * (.5 + .5 * np.cos((X - 14.4) / 1.25 * 6.2832))          # 복셀: 밭의 이랑
    a = STAIR; k = np.clip(np.floor((a['z0'] - Z) / ((a['z0'] - a['z1']) / a['n'])) + 1, 0, a['n']); m = (np.abs(X - a['x']) < a['wide'] / 2 + .2) & (Z < a['z0']) & (Z > a['z1'] - .3); h = np.where(m, HIGH * k / a['n'], h)
    h = np.minimum(h, WASH['y'] + np.maximum(0, np.hypot(X - WASH['x'], Z - WASH['z']) - WASH['r']) * .72)          # 빨래터
    h = np.where((np.abs(X - WHEEL['x'] - .12) < .74) & (np.abs(Z - WHEEL['z']) < WHEEL['r'] + .35), np.minimum(h, -.75), h)          # 물레 밑의 물길
    d, y = water(X, Z); bank = y - .02 + np.clip(d, 0, 9) * 1.35; bed = y - .5 * np.clip(-d / .7, .25, 1); return np.where(d < 0, np.minimum(h, bed), np.minimum(h, np.maximum(bank, y + .06)))
def deck(X, Z):
    """다리 위의 높이. 다리가 없는 데는 -99"""
    h = np.full(np.shape(X), -99.)
    for b in BRIDGE.values(): d, t = axis(b['turn']); u = (X - b['x']) * d[0] + (Z - b['z']) * d[1]; v = (X - b['x']) * t[0] + (Z - b['z']) * t[1]; k = np.clip(np.abs(u) / (b['long'] / 2), 0, 1); m = (np.abs(u) < b['long'] / 2 + .05) & (np.abs(v) < b['wide'] / 2); h = np.where(m, np.maximum(h, b['y'] + b['rise'] * (1 - k ** 2)), h)
    return h

def woods():
    """나무와 바위. 길, 물, 집에서 떨어진 자리에만 심는다"""
    r = np.random.default_rng(7); T = []
    def free(x, z, a, b=1.):
        if way(np.array([x]), np.array([z]))[0] < a or water(np.array([x]), np.array([z]))[0][0] < b: return False
        return all(np.hypot(x - h['x'], z - h['z']) > max(h['roof']) / 2 + a + .6 for h in HOUSE.values()) and np.hypot(x - TREE['x'], z - TREE['z']) > 8
    def plant(n, x, z, s=1., a=None):
        put(n, x, z, r.random() * 360 if a is None else a, s); T.append((x, z)); solid(x, z, dict(maple=.30, pine=.38, persimmon=.32, rock_a=.92, rock_b=.56, rock_c=.95, bamboo=.8)[n] * s)
    for n, x, z, s in (('maple', -14.2, 1.9, 1.0), ('pine', -15.2, 5.0, 1.05), ('maple', 6.2, 7.4, 1.0), ('rock_b', 4.6, 8.7, 1.), ('pine', 14.6, -17.6, 1.1), ('maple', 17.0, -26.4, 1.1), ('pine', 14.9, -27.4, 1.25), ('pine', 10.2, -27.6, 1.0), ('maple', -5.9, -30.4, 1.15), ('pine', -11.6, -31.0, 1.25), ('pine', 1.0, -31.2, 1.2), ('maple', -14.0, -27.6, 1.1),
                       ('rock_a', -21.9, -28.9, 1.1), ('rock_a', -14.0, -34.0, 1.2), ('rock_c', -13.2, -31.2, .9), ('rock_b', -17.0, -23.4, .9), ('rock_b', -22.2, -14.0, .8), ('rock_b', -16.9, -1.0, .9), ('rock_a', -13.6, 11.2, .9), ('rock_b', 6.0, 13.5, 1.), ('rock_c', 17.6, 9.7, .8),
                       ('maple', -23.0, -4.2, 1.05), ('pine', -20.8, 4.4, 1.1), ('persimmon', -33.4, -17.9, 1.05), ('maple', -31.9, -18.8, 1.1), ('pine', -28.4, -24.4, 1.2), ('maple', -27.6, -28.2, 1.1), ('maple', 8.6, 18.4, 1.05), ('persimmon', -7.4, 19.4, 1.05), ('pine', 13.0, 8.4, 1.0), ('maple', 27.0, .6, 1.1), ('persimmon', 26.4, 4.8, 1.0), ('pine', 31.4, -14.2, 1.15), ('pine', 12.2, -36.0, 1.1), ('maple', 5.0, -37.0, 1.1)): plant(n, x, z, s)
    near = lambda x, z, d: all(np.hypot(x - a, z - b) > d for a, b in T); e = lambda x, z: (abs((x - CENTER[0]) / RADIUS[0]) ** 3 + abs((z - CENTER[1]) / RADIUS[1]) ** 3) ** (1 / 3); k = 0
    for i in range(9000):                                       # 둘레의 숲: 가장자리로 갈수록 촘촘하다
        x, z = BOUND[0] + 2 + r.random() * (BOUND[1] - BOUND[0] - 4), BOUND[2] + 6 + r.random() * (BOUND[3] - BOUND[2] - 10); q = e(x, z)
        if q < .74 or q > 1.16 or r.random() > (q - .66) * 2.4 or not near(x, z, 3.0 if q > .95 else 3.8) or not free(x, z, 1.5, 1.6): continue
        if z > 20 and abs(x - 1.8) < 9: continue                                # 마을 문 앞은 들판이 트이게
        plant(['maple', 'pine', 'pine', 'maple', 'persimmon', 'pine', 'maple', 'rock_a'][k % 8] if z < 18 else ['maple', 'persimmon', 'pine', 'maple'][k % 4], x, z, .95 + r.random() * .35); k += 1
        if k > 118: break
    c = 0
    for i in range(26):                                          # 뒤를 막는 벼랑: 북쪽은 높고 양옆은 낮다. 고개와 폭포 자리는 비운다
        x = -42 + i * 3.4; z = -46.5 - 1.2 * np.sin(i * 1.7) + .0035 * x * x
        if abs(x - 10.8) < 3.6 or abs(x - FALL['x']) < 2.2: continue
        put(('cliff_a', 'cliff_b')[c % 2], x, z, (r.random() - .5) * 18, 1.35 + r.random() * .5); c += 1
    for x, z, a, s in ((-21.6, -41.0, 22, 1.25), (-12.6, -41.2, -18, 1.3), (-26.5, -42.5, 14, 1.35), (5.9, -46.4, 26, 1.1), (16.0, -46.0, -26, 1.1)): put('cliff_a' if c % 2 else 'cliff_b', x, z, a, s); c += 1
    for s in (-1, 1):
        for i in range(7): put(('cliff_b', 'cliff_a')[i % 2], s * (42.5 + 1.2 * np.sin(i * 2.2)), -38 + i * 5.4 + (9 if i > 3 else 0), -s * 90 + (r.random() - .5) * 22, .95 + r.random() * .4)
    for i in range(10): a = i / 10 * 6.283 + .3; put(('hill_a', 'hill_b')[i % 2], np.sin(a) * 112, -8 + np.cos(a) * 112, np.degrees(a) + 180, .85 + r.random() * .5)
    return T

props()
RAMPART = []                                                # 축대: 2m 짜리 돌 앞면을 줄 따라 세운다. [x, z, 도, 높이]
def rampart():
    P = np.array(EDGE); L = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(P, axis=0).T))]); at = lambda s: np.array([np.interp(s, L, P[:, 0]), np.interp(s, L, P[:, 1])])
    for a, b in ((.6, np.interp(STAIR['x'] - STAIR['wide'] / 2 - .25, P[:, 0], L)), (np.interp(STAIR['x'] + STAIR['wide'] / 2 + .25, P[:, 0], L), L[-1] - 1.2)):
        n = max(1, round((b - a) / 2.)); w = (b - a) / n
        for i in range(n): p, q = at(a + i * w), at(a + (i + 1) * w); c = (p + q) / 2; face = float(np.degrees(np.arctan2(-(q[1] - p[1]), q[0] - p[0]))); RAMPART.append([round(float(c[0]), 2), round(float(c[1]), 2), round(face, 1), round(w / 2., 3)]); block(c[0], c[1], w + .1, .7, round(face, 1))
rampart()
WING = [[round(STAIR['x'] + k * 2.07, 2), -19.7, -90 * k] for k in (-1, 1)]          # 복셀: 계단을 바라보는 옆벽. 난간 너머로 높은 터의 흙이 드러나지 않게 한다. [x, z, 도]

def data():
    line = lambda P: [[round(float(v), 2) for v in p] for p in P]
    return dict(unit='m', dot=DOT, tile=TILE, hero=HERO, run=RUN, start=START, center=CENTER, radius=RADIUS, bound=BOUND, plaza=PLAZA, house=HOUSE, tree=TREE, folk=FOLK, exit=EXIT, road={k: dict(wide=w, line=line(p)) for k, (w, p) in ROAD.items()}, yard=YARD,
                stream=dict(half=WET, line=line(FLOW)), pool=POOL, fall=FALL, wheel=WHEEL, wash=WASH, bridge=BRIDGE, terrace=dict(high=HIGH, line=line(EDGE)), stair=STAIR, rampart=RAMPART, put=PUT, box=BOX, round=ROUND, lamp=LAMP)
if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'town.json'; json.dump(data(), open(out, 'w'), ensure_ascii=False, separators=(',', ':')); print(out, {k: len(v) for k, v in PUT.items()}, 'box', len(BOX), 'round', len(ROUND), 'lamp', len(LAMP))
