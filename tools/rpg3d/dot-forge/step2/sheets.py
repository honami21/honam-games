"""poses.json 으로 주문서 폴더(ask)를 만든다. 스킬의 eight_ways.py ask 와 dot-forge 의 bodies.py, soft.py 를 쓴다.
    python sheets.py 스킬폴더 v2폴더 나올폴더 [이름 ...]      이름: heavy-s, smash-ne, hurt-1, fall-se, shout-s (안 적으면 모두)
v2폴더에는 읽어 둔 서 있는 검사(hero/stand)가 있어야 한다."""
import json
import os
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent), str(HERE)]
import bodies                                                                                      # noqa: E402

SHEETS = {**{f'heavy-{s}': ('heavy', [s]) for s in ('s', 'se', 'e', 'ne', 'n', 'nw', 'w', 'sw')}, **{f'smash-{s}': ('smash', [s]) for s in ('s', 'se', 'e', 'ne', 'n', 'nw', 'w', 'sw')},
          'shout-s': ('shout', ['s']), 'hurt-1': ('hurt', ['s', 'se', 'e', 'ne']), 'hurt-2': ('hurt', ['n', 'nw', 'w', 'sw']), 'fall-se': ('fall', ['se']), 'fall-sw': ('fall', ['sw'])}
OWN_HEAD = {'shout': [0, 1, 2, 5], 'fall': [0]}                                                    # 이 자세만 서 있는 그림의 머리를 얹는다. 적지 않은 동작은 모두 얹는다
MORE = {'shout': ' In drawings 4 and 5 his mouth is wide open: he shouts.', 'fall': ' In drawings 3 to 5 his head is bowed: more of the hair is seen and less of the face.'}


def sheet(skills: Path, v2: Path, out: Path, name: str) -> str:
    move, sides = SHEETS[name]
    poses = json.loads((HERE / 'poses.json').read_text(encoding='utf-8'))[move]
    body = bodies.hero()
    body['moves'] = {move: poses[sides[0]]}
    folder = out / name
    if folder.exists():
        shutil.rmtree(folder)
    (out / 'body').mkdir(parents=True, exist_ok=True)
    file = out / 'body' / f'{name}.json'
    file.write_text(json.dumps(body), encoding='utf-8')
    env = dict(os.environ, PYTHONUTF8='1', OPENBLAS_NUM_THREADS='1')
    done = subprocess.run([sys.executable, str(skills / 'generate2dsprite' / 'scripts' / 'eight_ways.py'), 'ask', '--body', str(file), '--move', move, '--side', *sides, '--stand', str(v2 / 'hero' / 'stand'),
                           '--key', 'magenta', '--ground', '.22', '--output-dir', str(folder)], capture_output=True, text=True, encoding='utf-8', errors='replace', env=env)
    if done.returncode:
        return f'{name}: 실패 {(done.stdout + done.stderr)[-500:]}'
    subprocess.run([sys.executable, str(HERE.parent / 'soft.py'), str(folder)], check=True, capture_output=True, env=env)
    ask = json.loads((folder / 'ask.json').read_text(encoding='utf-8'))
    ask['still'] = OWN_HEAD.get(move, list(range(ask['each'])))
    (folder / 'ask.json').write_text(json.dumps(ask, indent=1), encoding='utf-8')
    if move in MORE:
        text = (folder / 'prompt.txt').read_text(encoding='utf-8')
        mark = 'The hands are small closed shapes, no fingers spread.'
        if mark not in text:
            raise SystemExit(f'{name}: 주문서의 문장이 바뀌었다')
        (folder / 'prompt.txt').write_text(text.replace(mark, mark + MORE[move], 1), encoding='utf-8', newline='\n')
    return f"{name}: 칸 {ask['cell']}, 그림 {len(ask['places'])}, 틀 {ask['frame']}, {json.loads(done.stdout.strip().splitlines()[-1]).get('warnings')}"


if __name__ == '__main__':
    skills, v2, out = (Path(word).resolve() for word in sys.argv[1:4])
    with ThreadPoolExecutor(4) as pool:
        for line in pool.map(lambda name: sheet(skills, v2, out, name), sys.argv[4:] or list(SHEETS)):
            print(line, flush=True)
