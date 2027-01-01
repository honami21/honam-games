"""화면 글꼴을 만든다: 도트 글꼴 셋에서 쓸 글자만 남기고, 글자가 줄 한가운데에 오도록 높이를 맞춘다.
python3 fonts.py 재료폴더 → rpg3d/voxel/font/dot9.woff2, dot11.woff2, dot16.woff2
재료(모두 SIL OFL 1.1, 공짜로 쓰고 고치고 담아 돌릴 수 있다): npm 의 galmuri 2.40.3 에서 Galmuri9.ttf, Galmuri11-Bold.ttf, @noonnu/neo-dunggeunmo 0.1.0 에서 neodunggeunmo-normal.woff
갈무리는 이름을 지켜야 하는 글꼴이라(Reserved Font Name), 고친 글꼴에는 다른 이름(Dot 9, Dot 11)을 붙인다. 화면 배율마다 어느 글꼴을 몇 배로 쓸지는 hunt/type.js 가 고른다."""
import os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.ttLib.scaleUpem import scale_upem
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../rpg3d/voxel/font')
KS = [bytes([a, b]).decode('euc-kr') for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF)]          # 상용 한글 2,350 자
MORE = '뜯쭝먀퀭쏜갇갰겄깼꿨뀐뗐맸봤벴샀썄쐈쨌챘켰텄폈혔뱉뵀슭앳얠옅읊젤쥴콱튈팥햝횟훑'; TEXT = ''.join(KS) + MORE + ''.join(map(chr, range(0x20, 0x7F))) + 'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎㄲㄸㅃㅆㅉㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ·×÷±°³²…‘’“”→←↑↓−–—％％／★☆♥▲▼◆●○'
# 파일, 이름, 한 글자의 칸 수(em), 잉크의 아래와 위(칸)
for file, name, em, lo, hi in (('Galmuri9.ttf', 'Dot 9', 10, 0, 9), ('Galmuri11-Bold.ttf', 'Dot 11', 12, 0, 11), ('neodunggeunmo-normal.woff', 'Dot 16', 16, -2, 11)):
    path = next(os.path.join(d, file) for d, _, fs in os.walk(SRC) if file in fs); o = subset.Options(); o.flavor = 'woff2'; o.hinting = False; o.layout_features = []; o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]; o.notdef_outline = True; o.drop_tables += ['DSIG', 'BASE', 'GSUB', 'GPOS', 'vhea', 'vmtx', 'VORG']
    f = TTFont(path); f['head'].unitsPerEm < 1000 and scale_upem(f, 1600); s = subset.Subsetter(o); s.populate(text=TEXT); s.subset(f); u = f['head'].unitsPerEm / em; mid = (lo + hi) / 2; up, down = round((mid + em / 2) * u), round((em / 2 - mid) * u)          # 줄 높이를 글자 크기와 같게, 잉크의 한가운데를 줄의 한가운데로
    f['hhea'].ascent, f['hhea'].descent, f['hhea'].lineGap = up, -down, 0; q = f['OS/2']; q.sTypoAscender, q.sTypoDescender, q.sTypoLineGap, q.usWinAscent, q.usWinDescent = up, -down, 0, up, down; q.fsSelection = q.fsSelection & ~(1 << 5) | 1 << 6; q.usWeightClass = 400; f['head'].macStyle = 0
    for n in f['name'].names:
        if n.nameID in (1, 4, 16): n.string = name
        elif n.nameID in (2, 17): n.string = 'Regular'
        elif n.nameID in (3, 6): n.string = name.replace(' ', '')
    out = os.path.join(OUT, name.replace(' ', '').lower() + '.woff2'); f.flavor = 'woff2'; f.save(out); print(name, len(f.getGlyphOrder()), '글자', os.path.getsize(out) // 1024, 'KB', '위', up / u, '아래', down / u)
