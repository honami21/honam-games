"""고갯마을 지도 주문서(top_down.py 용). python mkmap.py village.json 하면 지도 파일이 나온다. 모든 크기는 주인공 키 70칸이 기준."""
import json, os, sys
H = 70                                     # 주인공 키(정수리에서 발바닥까지). 아래 표의 값은 모두 여기에 맞춘 칸 수
SIZE = {                                   # 이름: 높이(칸)            주인공 키의 몇 배인지
    'farm': 178, 'shed': 130,              # 초가집 2.5 / 헛간 1.9 (문 80 = 1.14, 처마 96 = 1.37)
    'pine': 214, 'maple': 190, 'persimmon': 170,
    'guardian': 106, 'lady': 96, 'duckpole': 128, 'cairn': 54,
    'jangdok': 62, 'jar': 38, 'jarmid': 28, 'mortar': 40, 'firewood': 32, 'basket': 17,
    'wall': 38, 'wallshort': 38, 'wallside': 74, 'gate': 82,
    'ledge': 92, 'boulder': 58, 'slab': 40, 'stones': 20,
}
here = os.path.dirname(os.path.abspath(__file__))
look = json.load(open(os.path.join(here, 'look.json'), encoding='utf-8'))
MAN = 'For the sizes: a grown man is 70 cells high from the sole to the top of his head. '


def sheet(what, names, rows, px, size, key='magenta'):
    high = {n: SIZE[n] for n in names.split() if n in SIZE}
    return {'what': MAN + what, 'names': names, 'rows': rows, 'px': px, 'size': size, 'key': key, **({'high': high} if high else {})}


m = {
    'name': 'gogae', 'title': '도깨비 고개', 'size': [1000, 600], 'start': [470, 296], 'face': 'front', 'seed': 11, 'view': 360, 'body': [9, 6],
    'manner': {'words': look['manners']['plane'], 'picture': '../look-ratio-2/plane/generated.png',
               'without': look['without'] + ', paper strips folded in a zigzag, snow'},
    'kinds': {
        'slope': {'plan': '#b08a58', 'words': 'dry brown autumn ground at the foot of a mountain, short withered grass lying flat, large calm areas, only here and there a small patch of fallen rust red leaves', 'step': 'grass', 'dust': '#b8935f'},
        'wood': {'plan': '#6b4a34', 'words': 'darker ground under trees, closely covered with fallen leaves in rust, brown and dull ochre, all lying flat', 'step': 'grass', 'dust': '#94603c'},
        'way': {'plan': '#dcae78', 'words': 'trodden dry earth, bare and even, lighter than the ground beside it, long shallow cart ruts along the way, a few single flat stones sunk in it', 'step': 'earth', 'dust': '#d8ae7c'},
        'yard': {'plan': '#f0d8a8', 'words': 'the swept pale earth of a farm yard, very even, faint curved marks of a broom, nothing on it', 'step': 'earth', 'dust': '#e0c090'},
        'rock': {'plan': '#7c8a9c', 'words': 'a steep face of blue grey slate in long slanting layers with a light upper edge and deep shade at its foot', 'walk': False, 'step': 'stone'},
    },
    'base': 'slope',
    'land': [
        {'kind': 'wood', 'area': [[0, 0], [1000, 0], [1000, 150], [900, 160], [760, 130], [640, 150], [300, 150], [180, 170], [90, 200], [40, 280], [0, 290]], 'rough': 8},
        {'kind': 'rock', 'below': [[-20, -20], [1020, -20], [1020, 66], [900, 78], [780, 52], [660, 66], [520, 50], [380, 62], [240, 48], [120, 66], [-20, 52]], 'high': 46, 'rough': 5, 'name': 'cliff'},
        {'kind': 'wood', 'area': [[0, 440], [90, 452], [190, 520], [230, 600], [0, 600]], 'rough': 8},
        {'kind': 'wood', 'area': [[1000, 470], [900, 500], [790, 560], [760, 600], [1000, 600]], 'rough': 8},
        {'kind': 'way', 'line': [[470, 620, 104], [466, 520, 100], [474, 420, 98], [470, 330, 96]], 'rough': 4, 'name': 'south'},
        {'kind': 'way', 'line': [[470, 318, 78], [340, 314, 66], [210, 318, 64], [90, 336, 70], [-20, 336, 74]], 'rough': 4, 'name': 'west'},
        {'kind': 'way', 'line': [[470, 318, 78], [620, 310, 66], [740, 318, 66], [840, 354, 78], [910, 376, 84], [1020, 352, 90]], 'rough': 4, 'name': 'east'},
        {'kind': 'yard', 'area': [[318, 244], [640, 244], [672, 292], [640, 334], [480, 346], [330, 334], [300, 290]], 'rough': 4, 'name': 'yard'},
    ],
    'sheets': {
        'farm': sheet('One Korean farmhouse alone, seen from straight ahead. A thick rounded rice straw roof, held down by a net of straw ropes with knots, its lower edge hanging uneven; clay walls in ochre between dark timber posts; a footing of grey field stones one step high; in the middle a tall double door of white paper on a wooden lattice; to its left one lattice window, to its right another, with warm light behind their paper; under the eaves on the left a string of dried persimmons and two ears of corn hang from a beam. One patch of the wall is mended with paler clay. Sizes: the opening of the door 80 cells high, the lower edge of the straw 96 above the ground, the whole house 178 high and 276 wide, so that the wall is about as high as the roof above it.', 'farm', 1, 5, '1536x1024'),
        'shed': sheet('One small open barn alone, seen from straight ahead. A crooked straw roof on four rough posts, the back closed by a wall of woven twigs, inside bundles of rice straw stacked up to a man\'s head, a wooden A-shaped carrying frame leaning at the right post. Sizes: the opening 82 cells high, the whole barn 130 high and 158 wide.', 'shed', 1, 6, '1024x1024'),
        'trees': sheet('Three trees far apart, each whole and standing alone, their trunks bare up to above a man\'s head so that one can walk below: an old crooked red pine with a winding trunk and flat dark cushions of needles, 214 cells high; a maple in deep rust red, 190 high; a persimmon tree that has lost nearly all its leaves, grey crooked branches with some twenty single orange fruits, 170 high. Each crown is made of clearly separate clumps.', 'pine maple persimmon', 1, 4, '1536x1024'),
        'posts': sheet('Four things in one row, far apart. A Korean village guardian post (jangseung) carved from one pine trunk: a fierce and a little comic face with big round bulging eyes, a broad lumpy nose, a wide mouth with large square teeth, on its head a carved official\'s hat with two short wings, a thick straw rope tied round its middle with three dried red peppers and small tufts of pine needles tucked into it; 106 cells high and 30 wide. Its companion, a slimmer trunk with a woman\'s face, a plain round head, narrow laughing eyes, red painted cheeks and a crooked smile, the same straw rope; 96 high. A bare slender crooked pole with a carved wooden duck sitting on its top; 128 high. A cairn of rough field stones piled up to a cone; 54 high and 62 wide.', 'guardian lady duckpole cairn', 1, 5, '1536x1024'),
        'jars': sheet('Seven things in two rows, far apart. Upper row: a low platform of flat field stones on which seven brown earthenware jars of different sizes stand close together, five with flat lids, two open with a dark mouth, no flame; the platform 118 cells wide, the largest jar on it up to a man\'s hip, the whole 62 high. A single big round jar with a flat lid, 38 high. A middle jar with a lid, 28 high. Lower row: a wooden mortar with a long wooden pestle standing in it, 40 high. A neat stack of split firewood, 32 high and 56 wide. A round straw basket full of orange persimmons, 17 high. A pair of straw shoes beside a wooden water bucket, 18 high.', 'jangdok jar jarmid mortar firewood basket bucket', 2, 5, '1536x1024'),
        'walls': sheet('Four things in two rows, far apart. Upper row: a long straight piece of a low wall of stacked grey field stones with moss in a few joints, seen from the front, both ends plain so that pieces can stand side by side, 38 cells high and 116 wide; a short piece of the same wall, 38 high and 58 wide. Lower row: the same wall running straight away from us, seen from its narrow near end and from above along its top, 74 high and 26 wide; a gate of two rough posts with a door of woven twigs standing open, 82 high and 68 wide.', 'wall wallshort wallside gate', 2, 5, '1536x1024'),
        'rocks': sheet('Four rocks in two rows, far apart, all of blue grey slate in long slanting layers, with light upper faces and a little moss and dry grass at the foot: a big ledge as high as a man and half again, 92 cells high and 128 wide; a boulder up to a man\'s chest, 58 high and 74 wide; a low slab, 40 high and 82 wide; three small stones close together, 20 high and 40 wide.', 'ledge boulder slab stones', 2, 5, '1536x1024'),
        'plants': sheet('Eighteen single small plants in three rows, far apart, each growing from one foot. First row: six different clumps of silver plume grass, 44 cells high. Second row: six different tufts of dry golden grass, 20 high. Third row: three clumps of small white and pale yellow wild asters, 16 high, and three low bushes with rust red leaves, 36 high.', 'plume0-5 tuft0-5 aster0-2 bush0-2', 3, 4, '1536x1024'),
    },
    'things': {
        'farm': {'kind': 'still', 'deep': 64}, 'shed': {'kind': 'still', 'deep': 40}, 'pine': {'kind': 'tree'}, 'maple': {'kind': 'tree'}, 'persimmon': {'kind': 'tree'},
        'plume*': {'kind': 'tuft'}, 'tuft*': {'kind': 'tuft'}, 'aster*': {'kind': 'tuft'}, 'bush*': {'kind': 'bush'}},
    'put': [
        ['farm', 470, 250], ['jangdok', 620, 284], ['mortar', 372, 282], ['basket', 408, 268], ['bucket', 536, 268],
        ['shed', 128, 270], ['firewood', 232, 262], ['jar', 264, 276], ['jarmid', 244, 280],
        ['wall', 344, 374], ['wall', 228, 376, {'turned': True}], ['wallshort', 142, 380], ['wallside', 404, 432], ['wall', 600, 374], ['wall', 716, 376, {'turned': True}], ['wallside', 540, 432],
        ['guardian', 364, 440], ['lady', 582, 440], ['duckpole', 846, 312], ['cairn', 806, 436],
        ['pine', 292, 268], ['maple', 706, 240], ['persimmon', 812, 292], ['pine', 936, 226], ['maple', 58, 236], ['maple', 92, 520], ['pine', 262, 566], ['persimmon', 668, 556], ['maple', 910, 566],
        ['ledge', 968, 300], ['boulder', 900, 268], ['slab', 176, 470], ['stones', 320, 520], ['boulder', 742, 500], ['stones', 610, 520], ['ledge', 30, 420], ['slab', 560, 596]],
    'fields': [
        {'of': 'bush*', 'on': 'wood', 'step': [64, 44], 'share': .4},
        {'of': 'plume*', 'on': 'wood', 'step': [19, 12], 'share': .5, 'jitter': .8},
        {'of': 'plume*', 'on': 'slope', 'step': [40, 26], 'share': .22, 'jitter': .9},
        {'of': 'tuft*', 'on': 'slope', 'step': [28, 18], 'share': .42, 'jitter': .9},
        {'of': 'aster*', 'on': 'slope', 'step': [56, 36], 'share': .34}],
    'light': {'sun': {'colour': '#ffe6c0', 'power': 1.0, 'shadow': [.45, .18]}, 'sky': {'colour': '#c4c0e4', 'power': 1.0}},
    'places': {'door': [470, 262], 'jars': [620, 304], 'south': [470, 570], 'west': [40, 342], 'pass': [950, 356]},
}
json.dump(m, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
