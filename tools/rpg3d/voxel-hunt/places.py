"""맵의 차례와, 저마다 읽는 모형 묶음: 놀이(hunt/main.js)의 표 TOWNS, WILDS, EVERY 에서 읽는다.
publish.py, offline.py, packzip.py, shots.py 가 함께 쓰므로, 새 맵은 main.js 의 표에만 더하면 된다(쪽 html 과 로딩 그림은 따로 만든다)."""
import os, re

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'rpg3d', 'voxel')
TITLE = 'village/title.bin'          # 첫 화면의 제목. 마을에 걸어 들어올 때는 읽지 않는다


def source():
    with open(os.path.join(HERE, 'hunt', 'main.js'), encoding='utf8') as f:
        return f.read()


def places():
    """{맵: [번호 붙은 묶음]}. 마을이 먼저, 그다음 사냥터"""
    s, bins = source(), lambda t: re.findall(r"'([^']+\.bin\?v=\d+)'", t)
    table = lambda name: re.findall(r"^  (\w+): \{.*?packs: \[(.*?)\]", re.search(r'\nconst ' + name + r' = \{\n(.*?)\n\}', s, re.S).group(1), re.M)
    every, wild = bins(re.search(r'\bEVERY = \[(.*?)\]', s).group(1)), re.search(r'readPack\(\[\.\.\.TOWN \? HERE\.packs : \[(.*?)\], \.\.\.EVERY', s).group(1)
    out = {k: bins(v) + every for k, v in table('TOWNS')}
    out.update({k: bins(wild.replace('...WILD.packs', v)) + every for k, v in table('WILDS')})
    return out


def kin():
    """직업의 묶음: 기사가 아닌 직업은 몸과 스킬에 나오는 것을 따로 읽는다(main.js 의 KIN)"""
    return dict(re.findall(r"(\w+): \[\w+, \w+, '([^']+)'\]", re.search(r'const KIN = \{(.*?)\}, \[Body', source()).group(1)))


if __name__ == '__main__':
    for k, v in places().items():
        print(k, *v)
    print(kin())
