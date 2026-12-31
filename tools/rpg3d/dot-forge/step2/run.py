"""검사의 새 동작 그림을 사용자 컴퓨터에서 뽑고, 읽고, 거른다.

    python run.py all                      주문서를 만들고 스물한 장을 뽑는다(베기 동작은 제미나이 다섯 장씩, 나머지는 챗지피티 네 장씩, 함께)
    python run.py table                    뽑은 것마다 겹치는 비율과 걸린 곳
    python run.py again 이름 "fault" ...    그 장을 흠을 적어 다시 뽑는다(같은 도구로, 한 장에 많아야 세 번)
    python run.py move 동작 gemini|codex    그 동작 전체를 다른 도구로 뽑는다(한 동작은 한 도구로만)
    python run.py pick 이름 번호             눈으로 보고 그 번호를 고른다
    python run.py pack                     나눠 묶는다

결과는 step2/takes/이름-번호 에 남는다(painting.png 원본, read 읽은 것, judge.json 잰 것). 있는 것은 다시 뽑지 않는다."""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

HERE, HOME = Path(__file__).resolve().parent, Path.home()
SKILLS = Path(os.environ.get('DOT_SKILLS', HOME / '.claude' / 'skills'))
V2 = Path(os.environ.get('DOT_V2', HOME / 'ggaebi-rpg3d' / 'dot' / 'v2'))
STEP, ASKS, TAKES = V2 / 'step2', V2 / 'step2' / 'asks', V2 / 'step2' / 'takes'
STAND, STATE, LOG = V2 / 'hero' / 'stand', STEP / 'state.json', STEP / 'log.txt'
EIGHT, MEDIA = SKILLS / 'generate2dsprite' / 'scripts' / 'eight_ways.py', SKILLS / 'generate2dmedia' / 'scripts' / 'route_media.py'
GEN = SKILLS / 'sprite-gen' / '.venv' / 'Scripts' / 'sprite-gen.exe'
ENV = dict(os.environ, PYTHONUTF8='1', OPENBLAS_NUM_THREADS='1')
FULL = ('429', 'resource_exhausted', 'rate_limit', 'rate limit', 'quota', 'usage limit', 'limit reached')
SIDE8 = ('s', 'se', 'e', 'ne', 'n', 'nw', 'w', 'sw')
MOTIONS = {'heavy': [f'heavy-{s}' for s in SIDE8], 'smash': [f'smash-{s}' for s in SIDE8], 'shout': ['shout-s'], 'hurt': ['hurt-1', 'hurt-2'], 'fall': ['fall-se', 'fall-sw']}
FIRST = {'heavy': 'gemini', 'smash': 'gemini', 'shout': 'codex', 'hurt': 'codex', 'fall': 'codex'}
LOCK, LIMIT = threading.Lock(), {'gemini': threading.Event(), 'codex': threading.Event()}
sys.path[:0] = [str(HERE), str(EIGHT.parent)]
import judge                                                                                       # noqa: E402


def say(line: str) -> None:
    with LOCK:
        print(line, flush=True)
        with LOG.open('a', encoding='utf-8') as file:
            file.write(f"{time.strftime('%H:%M:%S')} {line}\n")


def state(**change) -> dict:
    with LOCK:
        now = json.loads(STATE.read_text(encoding='utf-8')) if STATE.exists() else {'by': dict(FIRST), 'pick': {}}
        for key, value in change.items():
            now[key].update(value)
        STATE.write_text(json.dumps(now, indent=1), encoding='utf-8')
        return now


def call(command: list, **more) -> subprocess.CompletedProcess:
    return subprocess.run([str(word) for word in command], capture_output=True, text=True, encoding='utf-8', errors='replace', env=ENV, **more)


def order_text(name: str, by: str, faults: list) -> str:
    ask, text = json.loads((ASKS / name / 'ask.json').read_text(encoding='utf-8')), (ASKS / name / 'prompt.txt').read_text(encoding='utf-8')
    (wide, high), cell = ask['size'], ask['cell']
    old = f'The finished picture is {wide} x {high} points large, and every square pixel in it is exactly {cell} x {cell} points: {wide // cell} squares across, {high // cell} down, on the same squares as in the plan.'
    if old not in text:
        raise SystemExit(f'{name}: 주문서에서 크기를 적은 줄을 찾지 못했다')
    if by == 'gemini':
        text = text.replace(old, f'The finished picture has the proportions 3:2 and is one regular grid of exactly {wide // cell} x {high // cell} equal square pixels, the same squares as in the plan.')
    if faults:
        text += '\n\nAn earlier painting of this sheet had these faults. Paint it right this time:\n' + '\n'.join(f'- {fault.strip().rstrip(".")}.' for fault in faults) + '\n'
    return text


def paint(name: str, by: str, text: str, out: Path) -> str:
    """그림을 out/painting.* 로. 안 되면 까닭을 돌려준다."""
    ask = json.loads((ASKS / name / 'ask.json').read_text(encoding='utf-8'))
    order, refs = out / 'order.txt', [ASKS / name / ref for ref in ask['references']]
    order.write_text(text, encoding='utf-8')
    if os.environ.get('DOT_FAKE'):                                                                 # 순서만 시험해 볼 때: 밑그림을 그대로 그림으로
        time.sleep(.2)
        shutil.copy(refs[0], out / 'painting.png')
        return ''
    if by == 'gemini':
        command = [GEN, 'gen', '--provider', 'antigravity', '--prompt-file', order, '--out', out / 'painting.png', '--aspect-ratio', '3:2']
        for ref in refs:
            command += ['--ref', ref]
        done = call(command)
    else:
        with tempfile.TemporaryDirectory(prefix='step2-') as box:
            command = [sys.executable, MEDIA, 'image', '--route', 'codex-cli', '--prompt-file', order, '--size', 'x'.join(map(str, ask['size'])), '--out-dir', Path(box) / 'out', '--timeout', '600']
            for ref in refs:
                command += ['--reference', ref]
            done = call(command, cwd=V2.parent)
            for made in (Path(box) / 'out').glob('generated.*'):
                shutil.copy(made, out / f'painting{made.suffix}')
    return '' if list(out.glob('painting.*')) else (done.stdout + done.stderr).strip()[-900:] or f'코드 {done.returncode}'


def read(name: str, out: Path) -> dict:
    """크기를 주문에 맞추고, 읽고, 작은 흠을 고쳐 다시 읽고, 잰다."""
    ask = json.loads((ASKS / name / 'ask.json').read_text(encoding='utf-8'))
    big = out / 'fit.png'
    Image.open(next(out.glob('painting.*'))).convert('RGB').resize(tuple(ask['size']), Image.Resampling.LANCZOS).save(big)
    base, told = [sys.executable, EIGHT, 'read', '--ask', ASKS / name, '--painting', big, '--stand', STAND], []
    for folder in ('plain', 'read'):
        shutil.rmtree(out / folder, ignore_errors=True)
    done = call([*base, '--output-dir', out / 'plain'])
    if done.returncode:
        told.append('읽기 실패 ' + (done.stdout + done.stderr).strip()[-400:])
    else:
        call([sys.executable, V2 / 'tidy.py', out / 'plain'])
        done = call([*base, '--repairs', out / 'plain-repairs.json', '--output-dir', out / 'read']) if (out / 'plain-repairs.json').exists() else done
        if not (out / 'read').exists():
            told.append('고쳐 읽기 실패, 처음 읽은 것만 있음')
        told += json.loads((out / 'plain' / 'drawings.json').read_text(encoding='utf-8'))['qa']['warnings']
        told = [line for line in told if 'the head of this pose lies' not in line]                    # 팔이나 칼이 머리 앞에 온 자세라 늘 나온다(밑그림도 그렇다)
    rows = judge.judge(ASKS / name, big, STAND)
    big.unlink()
    for picture, cover, wrong, dark in rows:
        if cover < .88:
            told.append(f'{picture}: 밑그림과 {cover:.0%} 겹침')
        if wrong:
            told.append(f'{picture}: {", ".join(wrong)}')
    result = {'cover': min(row[1] for row in rows), 'dark': round(sum(row[3] for row in rows) / len(rows), 2), 'faults': told}
    (out / 'judge.json').write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding='utf-8')
    return result


def take(name: str, faults: list = ()) -> None:
    by = state()['by'][name.split('-')[0]]
    if LIMIT[by].is_set():
        return
    number = 1 + max([int(path.name.rsplit('-', 1)[1]) for path in TAKES.glob(f'{name}-*')], default=0)
    out = TAKES / f'{name}-{number}'
    out.mkdir(parents=True)
    (out / 'by.txt').write_text(by, encoding='utf-8')
    start = time.time()
    why = paint(name, by, order_text(name, by, list(faults)), out)
    if why:
        shutil.move(out / 'order.txt', STEP / f'failed-{name}-{number}.txt')
        shutil.rmtree(out)
        if any(word in why.lower() for word in FULL):
            LIMIT[by].set()
            say(f'{name}: {by} 한도에 걸림. {why[-300:]}')
        else:
            say(f'{name}: {by} 실패 {time.time() - start:.0f}초. {why[-500:]}')
        return
    drawn = time.time() - start
    try:
        result = read(name, out)
        say(f"{name}-{number}: {by} 그림 {drawn:.0f}초, 읽기 {time.time() - start - drawn:.0f}초, 겹침 {result['cover']:.3f}, 테두리 {result['dark']}, {'; '.join(result['faults']) or '걸린 곳 없음'}")
    except Exception as error:                                                                     # 그림은 남겨 두고 알린다
        say(f'{name}-{number}: 그림은 나왔으나 읽다가 {type(error).__name__} {error}')


def takes_of(name: str, by: str = '') -> list:
    """(번호, 도구, 잰 것) 가운데 읽힌 것."""
    out = []
    for folder in TAKES.glob(f'{name}-*'):
        who = (folder / 'by.txt').read_text(encoding='utf-8') if (folder / 'by.txt').exists() else ''
        if (folder / 'judge.json').exists() and (not by or who == by):
            out.append((int(folder.name.rsplit('-', 1)[1]), who, json.loads((folder / 'judge.json').read_text(encoding='utf-8'))))
    return sorted(out)


def paint_all(names: list) -> None:
    now, queues = state()['by'], {'gemini': [], 'codex': []}
    for name in names:
        by = now[name.split('-')[0]]
        if not takes_of(name, by):
            queues[by].append(name)
    say(f"뽑을 것: 제미나이 {len(queues['gemini'])}장, 챗지피티 {len(queues['codex'])}장")
    with ThreadPoolExecutor(5) as gemini, ThreadPoolExecutor(4) as codex:
        jobs = [(gemini if by == 'gemini' else codex).submit(take, name) for by, queue in queues.items() for name in queue]
    for job in jobs:
        job.result()


def table() -> None:
    now = state()
    for motion, names in MOTIONS.items():
        by = now['by'][motion]
        for name in names:
            rows = takes_of(name)
            mine = [row for row in rows if row[1] == by]
            chosen = now['pick'].get(name) or (min(mine, key=lambda row: (len(row[2]['faults']), -row[2]['cover']))[0] if mine else None)
            if not rows:
                say(f'{name}: 아직 없음')
            for number, who, result in rows:
                say(f"{'*' if number == chosen else ' '} {name}-{number} {who} 겹침 {result['cover']:.3f} 테두리 {result['dark']} {'; '.join(result['faults'])}")
            if chosen and chosen != now['pick'].get(name):
                state(pick={name: chosen})


def pack() -> None:
    table()
    files = [path for path in [*STEP.glob('*.json'), *STEP.glob('*.txt'), *ASKS.rglob('*'), *TAKES.rglob('*')] if path.is_file() and 'plain' not in path.relative_to(STEP).parts]
    parts, size = [[]], 0
    for path in sorted(files):
        if size + path.stat().st_size > 18_000_000 and parts[-1]:                                   # 가져올 때 한 파일이 너무 크지 않게
            parts.append([])
            size = 0
        parts[-1].append(path)
        size += path.stat().st_size
    for old in STEP.glob('step2-*.zip'):
        old.unlink()
    for number, part in enumerate(parts, 1):
        with zipfile.ZipFile(STEP / f'step2-{number}.zip', 'w', zipfile.ZIP_STORED) as box:
            for path in part:
                box.write(path, path.relative_to(STEP).as_posix())
        say(f"묶음 step2-{number}.zip {(STEP / f'step2-{number}.zip').stat().st_size}")


def main() -> None:
    STEP.mkdir(parents=True, exist_ok=True)
    TAKES.mkdir(exist_ok=True)
    word, rest = sys.argv[1], sys.argv[2:]
    every = [name for names in MOTIONS.values() for name in names]
    if word == 'all':
        if [name for name in every if not (ASKS / name / 'ask.json').exists()]:
            say(call([sys.executable, HERE / 'sheets.py', SKILLS, V2, ASKS], cwd=STEP).stdout.strip())
        paint_all(rest or every)
        table()
    elif word == 'again':
        by = state()['by'][rest[0].split('-')[0]]
        if len(takes_of(rest[0], by)) >= 3:
            raise SystemExit(f'{rest[0]}: 이미 세 번 뽑았다. 동작 전체를 다른 도구로 뽑거나 가장 나은 것을 고를 것')
        take(rest[0], rest[1:])
    elif word == 'move':
        state(by={rest[0]: rest[1]})
        paint_all(MOTIONS[rest[0]])
        table()
    elif word == 'pick':
        state(pick={rest[0]: int(rest[1])})
        say(f'{rest[0]}: 눈으로 보고 {rest[1]}번을 고름')
    elif word == 'table':
        table()
    elif word == 'pack':
        pack()
    else:
        raise SystemExit(__doc__)
    for by, full in LIMIT.items():
        if full.is_set():
            say(f'{by} 한도에 걸려 있음')


if __name__ == '__main__':
    main()
