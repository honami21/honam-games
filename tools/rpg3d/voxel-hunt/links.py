"""쪽을 여는 데 드는 파일을 차례로 기다리지 않고 한꺼번에 받게, 네 쪽(html)의 머리에 받을 것을 적어 넣는다.

    python3 links.py

main.js 를 다 읽어야 무엇을 더 받을지 알 수 있으면, 파일이 한 단계씩 줄을 서서 온다(마흔셋의 모듈과 모형 묶음).
그래서 main.js 에서 이어지는 모듈과 그 쪽이 쓰는 묶음을 찾아 <!-- 한꺼번에 --> 와 <!-- 끝 --> 사이에 적어 둔다.
모듈을 더하거나 묶음의 번호(?v=)를 바꾸거나 main.js 의 번호를 바꾸면 다시 돌린다. 적은 것이 main.js 와 맞지 않아도 게임은 돌고, 두 번 받을 뿐이다."""
import os, re

HERE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', 'rpg3d', 'voxel'))


def read(p):
    with open(os.path.join(HERE, p), encoding='utf8') as f:
        return f.read()


def modules(first='hunt/main.js'):
    seen = []

    def go(p):
        if p in seen:
            return
        seen.append(p)
        for m in re.finditer(r"""(?:\bfrom|\bimport)\s*['"](\.[^'"]+)['"]""", read(p)):
            go(os.path.normpath(os.path.join(os.path.dirname(p), m.group(1))))
    go(first)
    return seen


def packs(page):
    """main.js 의 readPack 에 적힌 것과 그 사냥터의 것. 첫 화면에서만 쓰는 묶음은 뺀다"""
    s = read('hunt/main.js')
    town, wild = re.search(r'readPack\(TOWN \? \[(.*?)\] : \[(.*?)\], k =>', s).groups()
    names = lambda t: re.findall(r"'([^']+\.bin\?v=\d+)'", t)
    if page == 'village':
        return [n for n in names(town) if 'title' not in n]
    own = re.search(r'\n  ' + page + r": \{.*?packs: \[(.*?)\]", s).group(1)
    return names(wild.replace('...WILD.packs', own))


def main():
    rest = modules()[1:]
    for page in ('village', 'field', 'paddy', 'trial'):
        s = read(page + '.html')
        top = re.search(r'src="(hunt/main\.js\?v=\d+)"', s).group(1)
        block = ('<!-- 한꺼번에 -->\n<script>SENT = Object.fromEntries([' + ', '.join(f"'{p}'" for p in packs(page)) + '].map(u => { const r = fetch(u); r.catch(() => 0); return [u, r]; }));</script>\n'
                 + ''.join(f'<link rel="modulepreload" href="{m}">\n' for m in [top, *rest]) + '<!-- 끝 -->\n')
        s = re.sub(r'<!-- 한꺼번에 -->.*?<!-- 끝 -->\n', '', s, flags=re.S)
        s = s.replace('</head>', block + '</head>', 1)
        with open(os.path.join(HERE, page + '.html'), 'w', encoding='utf8', newline='\n') as f:
            f.write(s)
        print(page, len(packs(page)), '묶음', len(rest) + 1, '모듈')


if __name__ == '__main__':
    main()
