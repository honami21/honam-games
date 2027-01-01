"""미리보기에 올리기 전에 한 번: 놀이 코드를 한 파일(rpg3d/voxel/game.js)로 묶고, 네 쪽(html)이 그것을 부르게 적는다.

    python3 publish.py

모듈이 마흔셋이라 그대로 올리면 파일이 몇 개씩 줄을 서서 온다(사용자 기기에서 여는 데 드는 7초 가운데 4초가 기다리는 시간이었다).
- game.js = 표 넷(rpg/data.js, hunt/table.js, tree.js, tale.js) + main.js 와 거기서 이어지는 모듈을 esbuild 로 묶은 것.
- 번호(?v=)는 내용에서 뽑는다. 코드와 css 는 손으로 올릴 일이 없다. 모형 묶음(.bin)의 번호만 main.js 에서 손으로 올린다.
- 모형 묶음은 쪽의 머리에서 곧바로 받기 시작한다(SENT). 읽는 쪽은 hunt/lib.js 의 open(). 직업의 묶음은 저장된 기록에서 앉은 사람의 직업을 보고 고른다.
고치는 것은 늘 hunt/ 안의 파일이고 game.js 는 손대지 않는다. 확인 도구(check/shot.js)는 묶음 대신 hunt/ 의 모듈을 그대로 연다. 묶은 것을 보려면 BUNDLE=1."""
import hashlib, json, os, re, subprocess, tempfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
HERE = os.path.join(ROOT, 'rpg3d', 'voxel')
TABLES = ['rpg/data.js', 'rpg3d/voxel/hunt/table.js', 'rpg3d/voxel/hunt/tree.js', 'rpg3d/voxel/hunt/tale.js']


def read(p, root=HERE):
    with open(os.path.join(root, p), encoding='utf8') as f:
        return f.read()


def write(p, s):
    with open(os.path.join(HERE, p), 'w', encoding='utf8', newline='\n') as f:
        f.write(s)


def esbuild(src, *more):
    with tempfile.TemporaryDirectory() as d:
        out = os.path.join(d, 'out.js')
        subprocess.run(['npx', '--yes', 'esbuild@0.24', src, '--charset=utf8', '--log-level=warning', '--minify-whitespace', '--minify-syntax', '--outfile=' + out, *more], check=True)
        return read(out, '')


def packs(page):
    """main.js 의 readPack 에 적힌 것과 그 사냥터의 것. 첫 화면에서만 쓰는 묶음은 뺀다"""
    s = read('hunt/main.js')
    town, wild = re.search(r'readPack\(\[\.\.\.TOWN \? \[(.*?)\] : \[(.*?)\], \.\.\.kin\], k =>', s).groups()
    names = lambda t: re.findall(r"'([^']+\.bin\?v=\d+)'", t)
    if page == 'village':
        return [n for n in names(town) if 'title' not in n]
    own = re.search(r'\n  ' + page + r": \{.*?packs: \[(.*?)\]", s).group(1)
    return names(wild.replace('...WILD.packs', own))


def kin():
    """직업의 묶음: 기사가 아닌 직업은 몸과 스킬에 나오는 것을 따로 읽는다(main.js 의 KIN)"""
    return dict(re.findall(r"(\w+): \[\w+, \w+, '([^']+)'\]", re.search(r'const KIN = \{(.*?)\}, \[Body', read('hunt/main.js')).group(1)))


def mark(s):
    return hashlib.sha1(s.encode()).hexdigest()[:8]


def main():
    code = '/* publish.py 가 묶은 파일. 고칠 것은 hunt/ 에 있다 */\n'
    with tempfile.TemporaryDirectory() as d:          # 표 넷은 이름이 그대로 남아야 해서(모듈과 확인 도구가 부른다) 이어 붙여 빈칸만 줄인다
        one = os.path.join(d, 'tables.js')
        with open(one, 'w', encoding='utf8') as f:
            f.write('\n;'.join(read(p, ROOT) for p in TABLES))
        code += esbuild(one)
    code += "(async()=>{'use strict';" + esbuild(os.path.join(HERE, 'hunt', 'main.js'), '--bundle', '--format=esm') + '})();\n'
    write('game.js', code)
    own = "(() => { try { const d = JSON.parse(localStorage.getItem('rpg-voxel-save')), k = " + json.dumps(kin()).replace('"', "'") + "[d.chars[d.at].cls]; return k ? [k] : []; } catch { return []; } })()"
    css = {c: mark(read(f'hunt/{c}.css')) for c in ('page', 'wins')}
    for page in ('village', 'field', 'paddy', 'trial'):
        s = read(page + '.html')
        s = re.sub(r'hunt/(page|wins)\.css\?v=\w+', lambda m: f'hunt/{m.group(1)}.css?v={css[m.group(1)]}', s)
        s = re.sub(r'<!-- 먼저 -->.*?</script>\n', '', s, flags=re.S)
        s = s.replace('</head>', '<!-- 먼저 --><script>SENT = Object.fromEntries([' + ', '.join(f"'{p}'" for p in packs(page)) + ', ...' + own + '].map(u => { const r = fetch(u); r.catch(() => 0); return [u, r]; }));</script>\n</head>', 1)
        s, n = re.subn(r'<script defer src="game\.js\?v=\w+"></script>', f'<script defer src="game.js?v={mark(code)}"></script>', s)
        assert n == 1, page
        write(page + '.html', s)
    print('game.js', round(len(code.encode()) / 1e6, 2), 'MB, 번호', mark(code), css)


if __name__ == '__main__':
    main()
