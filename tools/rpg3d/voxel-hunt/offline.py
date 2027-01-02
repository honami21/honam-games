"""인터넷 없이, 두 번 누르면 바로 열리는 판 만들기.

    python3 offline.py <낼 폴더> [미리 묶어 둔 game.js]

브라우저는 컴퓨터에 있는 파일로 연 쪽에서 모듈(import)과 fetch 를 막는다. 그래서 코드는 한 파일로 묶고(esbuild),
모형 묶음(pack.bin)은 글자로 바꿔 스크립트에 담는다. 읽는 쪽은 hunt/lib.js 의 open() 에 있는 window.PACKS.
낼 폴더에는 "게임 시작.html" 과 "게임/" 이 생긴다. 있던 파일은 지우지 않고 덮어쓴다."""
import base64, glob, os, re, shutil, subprocess, sys, tempfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
VOXEL = os.path.join(ROOT, 'rpg3d', 'voxel')
SKILL = ['hunt/arms.bin', 'hunt/quest.bin', 'hunt/gods.bin', 'hunt/archer.bin', 'hunt/mage.bin', 'hunt/warrior.bin']
PACKS = {'village': ['village/pack.bin', 'village/folk.bin', 'village/five.bin', 'village/title.bin', *SKILL], 'field': ['hunt/pack.bin', 'field/pack.bin', 'hunt/loot.bin', *SKILL], 'paddy': ['hunt/pack.bin', 'paddy/pack.bin', 'hunt/loot.bin', *SKILL], 'trial': ['hunt/pack.bin', 'trial/pack.bin', 'hunt/loot.bin', *SKILL]}
# 물건 그림은 icon.py 가 빚은 hunt/item, 창 틀은 frames.py 가 빚은 hunt/ui. 아직 안 만든 우두머리의 그림자만 지금 게임(rpg/img)의 것. 표(data.js, table.js, tree.js, tale.js), 글꼴도 옆에 함께 둔다
IMG = ['m-*-0']
# 곡은 쓸 때 가서 읽는다(hunt/music.js 의 read)
MUSIC = ['bgm-village', 'bgm-field', 'bgm-field-drum', 'bgm-boss']
name = lambda p: p.replace('/', '-').replace('.bin', '.js')


def read(p):
    with open(p, encoding='utf8') as f:
        return f.read()


def write(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf8', newline='\n') as f:
        f.write(s)


def bundle():
    with tempfile.TemporaryDirectory() as d:
        out = os.path.join(d, 'game.js')
        subprocess.run(['npx', '--yes', 'esbuild@0.24', os.path.join(VOXEL, 'hunt', 'main.js'), '--bundle', '--format=esm', '--charset=utf8', '--log-level=warning', '--outfile=' + out], check=True)
        return read(out)


def main(out, code=None):
    game = os.path.join(out, '게임')
    write(os.path.join(game, 'game.js'), '(async () => {\n' + (read(code) if code else bundle()) + '\n})();\n')
    for p in sorted({p for v in PACKS.values() for p in v}):
        with open(os.path.join(VOXEL, p), 'rb') as f:
            write(os.path.join(game, 'data', name(p)), f"(window.PACKS ||= {{}})['{p}'] = '{base64.b64encode(f.read()).decode()}';\n")
    for m in MUSIC:
        with open(os.path.join(VOXEL, 'hunt', 'music', m + '.mp3'), 'rb') as f:
            write(os.path.join(game, 'data', m + '.js'), f"(window.PACKS ||= {{}})['{m}'] = '{base64.b64encode(f.read()).decode()}';\n")
    take = [('icons/icon-192.png', 'icon.png'), ('rpg/data.js', 'data.js'), ('rpg3d/voxel/hunt/table.js', 'table.js'), ('rpg3d/voxel/hunt/tree.js', 'tree.js'), ('rpg3d/voxel/hunt/tale.js', 'tale.js')]
    take += [(os.path.relpath(f, ROOT), 'img/' + os.path.basename(f)) for g in IMG for f in sorted(glob.glob(os.path.join(ROOT, 'rpg', 'img', g + '.png')))]
    take += [(os.path.relpath(f, ROOT), 'img/' + os.path.basename(f)) for f in sorted(glob.glob(os.path.join(VOXEL, 'hunt', 'pic-*.png')))]
    take += [(os.path.relpath(f, ROOT), d + '/' + os.path.basename(f)) for d in ('ui', 'item', 'load') for f in sorted(glob.glob(os.path.join(VOXEL, 'hunt', d, '*.*'))) if not f.endswith('-s.webp')]          # 로딩 화면의 작은 그림(-s)은 쪽에 글자로 들어 있다
    take += [(os.path.relpath(f, ROOT), 'font/' + os.path.basename(f)) for f in sorted(glob.glob(os.path.join(VOXEL, 'font', '*')))]
    for a, b in take:
        os.makedirs(os.path.dirname(os.path.join(game, b)), exist_ok=True)
        shutil.copyfile(os.path.join(ROOT, a), os.path.join(game, b))
    for c in ('page.css', 'wins.css'):
        css = re.sub(r'(\.png|\.webp|\.woff2)\?v=\d+', r'\1', read(os.path.join(VOXEL, 'hunt', c))).replace('../font/', 'font/')
        assert '../' not in css, c
        write(os.path.join(game, c), css)
    for page, packs in PACKS.items():
        s = read(os.path.join(VOXEL, page + '.html'))
        s = re.sub(r'<!-- 먼저 -->.*?</script>\n', '', s, flags=re.S)          # 미리 받기(publish.py)는 인터넷으로 열 때만
        s = re.sub(r'(\.webp)\?v=\w+', r'\1', s).replace('hunt/load/', 'load/').replace('hunt/item/', 'item/')          # 쪽에 박힌 로딩 화면의 그림도 옆에서
        s = s.replace('../../icons/icon-192.png', 'icon.png')
        s = re.sub(r'hunt/(page|wins)\.css\?v=\w+', r'\1.css', s)
        tags = ['<script>var ART = "item/", SELF = "img/", OLD = "img/";</script>', *(f'<script src="{n}.js"></script>' for n in ('data', 'table', 'tree', 'tale')), *(f'<script src="data/{name(p)}"></script>' for p in packs), '<script src="game.js"></script>']
        s, n = re.subn(r'<script defer fetchpriority="high" src="game\.js\?v=\w+"></script>', '\n'.join(tags), s)
        assert n == 1 and '../' not in s, page
        write(os.path.join(game, page + '.html'), s)
    write(os.path.join(out, '게임 시작.html'), '<!doctype html><meta charset="utf-8"><title>도깨비전 복셀판</title><body style="margin:0;background:#1b1712"><script>location.replace(encodeURI("게임/village.html"))</script>\n')


if __name__ == '__main__':
    main(*sys.argv[1:])
