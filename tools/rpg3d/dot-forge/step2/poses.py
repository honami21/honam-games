"""aims.py 의 손 자리와 칼 방향을 관절 각도로 바꿔 poses.json 에 쓴다(역운동학). 그림을 뽑는 컴퓨터에서는 poses.json 만 있으면 된다.
    python poses.py 스킬폴더 나올파일.json [동작 ...]      동작을 적으면 그것만 다시 풀어 있던 파일에 끼운다"""
import json
import sys
import tempfile
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(Path(sys.argv[1]) / 'generate2dsprite' / 'scripts'), str(HERE.parent), str(HERE)]
import bodies                                                                                      # noqa: E402
import eight_ways as ew                                                                            # noqa: E402
from aims import MOVES, SIDES                                                                      # noqa: E402

with tempfile.TemporaryDirectory() as box:
    file = Path(box) / 'hero.json'
    file.write_text(json.dumps(bodies.hero()), encoding='utf-8')
    BODY = ew.Body(file)
CX, CY = BODY.middle[0], BODY.middle[1]
FIST = {'right': np.array([CX - 11.7, CY - 1.4, 23.8]), 'left': np.array([CX + 11.7, CY - 1.4, 23.8])}
TIP = np.array([-.515, -.474, -.721]) / np.linalg.norm([.515, .474, .721])                         # 서 있을 때 칼끝이 가리키는 쪽(세계 좌표)
AT = {name: np.asarray(joint.at, float) for name, joint in BODY.joints.items() if not joint.kind}
world = lambda v: np.array([v[0], -v[1], v[2]], float)


def hand(pose, side):
    turn, place = ew.placed(BODY, pose)[f'{side} hand']
    return place + turn @ (FIST[side] - AT[f'{side} hand'])


def solve(p):
    base = {key: p.get(key, [0, 0, 0]) for key in ('body', 'head', 'cape', 'sash')}
    feet = {'left leg': p['lf'], 'right leg': p['rf']}
    make = lambda turns: {'turns': {**base, **turns}, 'feet': feet, 'hip': p['hip'], 'slide': (0, 0), 'upright': []}
    aim, tip = world(p['right']), world(p['sword']) / np.linalg.norm(p['sword'])
    right = lambda v: {'right arm': [v[0], v[1], v[2]], 'right hand': [v[3], 0, 0], 'right sword': [v[4], v[5], v[6]]}

    def miss(v):
        pose = make(right(v))
        return np.r_[hand(pose, 'right') - aim, (ew.placed(BODY, pose)['right sword'][0] @ TIP - tip) * 9, np.array([v[1], v[2]]) * .012, (v[3] + 40) * .008, np.array(v[4:7]) * .008]
    best = min((least_squares(miss, start, bounds=([-200, -80, -80, -140, -75, -60, -75], [70, 80, 80, 0, 75, 60, 75]))
                for start in ([-40, 0, 0, -30, 0, 0, 0], [-110, -20, 0, -50, 0, 0, 0], [-150, -20, 0, -40, -20, 0, 0], [-80, 20, 30, -20, -30, 0, 0], [10, 20, -20, -40, 20, 0, 0])), key=lambda r: r.cost)
    own = right(np.round(best.x).tolist())
    off = float(np.linalg.norm(miss(np.round(best.x))[:3]))
    want = hand(make(own), 'right') - ew.placed(BODY, make(own))['right sword'][0] @ TIP * 4.6 if p['left'] == 'grip' else world(p['left'])
    left = lambda v: {'left arm': [v[0], v[1], v[2]], 'left hand': [v[3], 0, 0]}
    miss2 = lambda v: np.r_[hand(make(left(v)), 'left') - want, np.array([v[1], v[2]]) * .012, (v[3] + 40) * .008]
    best2 = min((least_squares(miss2, start, bounds=([-200, -80, -80, -140], [70, 80, 80, 0])) for start in ([-40, 0, 0, -30], [-110, 20, 0, -50], [-150, 20, 0, -40], [-80, 30, -30, -40])), key=lambda r: r.cost)
    other = left(np.round(best2.x).tolist())
    whole = {key: [int(round(n)) for n in turn] for key, turn in {**base, **own, **other}.items()}
    return {**whole, 'feet': feet, 'hip': p['hip']}, round(off, 1), round(float(np.linalg.norm(miss2(np.round(best2.x))[:3])), 1)


def main():
    file, only, known = Path(sys.argv[2]), sys.argv[3:], {}
    out = json.loads(file.read_text(encoding='utf-8')) if only and file.exists() else {}
    for name, move in MOVES.items():
        if only and name not in only:
            continue
        out[name] = {}
        for side in move['sides']:
            poses = []
            for number, aim in enumerate(move['aims']):
                aim = {**aim, **SIDES.get((name, side), {}).get(number, {})}
                key = json.dumps(aim)
                if key not in known:
                    known[key] = solve(aim)
                    if max(known[key][1:]) > 2.4:
                        print(name, side, number, '손이 닿지 않음', known[key][1:])
                poses.append(known[key][0])
            out[name][side] = {'what': move['what'], 'poses': poses, 'ticks': move['ticks'], 'loop': False, 'events': move['events']}
    file.write_text(json.dumps(out), encoding='utf-8')
    print(len(known), '자세', {name: len(sides) for name, sides in out.items()})


if __name__ == '__main__':
    main()
