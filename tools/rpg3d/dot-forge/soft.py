"""eight_ways.py ask 가 만든 폴더를 외곽선 없는 화풍(화풍 그림 2번)으로 바꾼다.  python soft.py ask-폴더 [ask-폴더 ...]
- plan.png: 검은 테두리를 그 자리 재질의 조금 어두운 색으로 바꿔 다시 그린다(plans.npz 는 그대로라 read 는 똑같이 된다).
- prompt.txt: "검은 외곽선" 지시를 "제 색의 어두운 톤으로 끝난다"로 바꾼다. 여러 번 돌려도 한 번만 바뀐다."""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image

KEYS = {'magenta': (255, 0, 255), 'green': (0, 255, 0), 'blue': (0, 0, 255)}
OLD = 'a dark outline one square wide round the figure and thin dark lines between its large parts.'
NEW = ('NO black or dark line drawn round the figure: every part simply ends in one square of a darker tone of its own colour, the skin in red brown, white cloth in warm grey, '
       'blue cloth in dark navy, brown leather in dark brown; on the lit side, along hair, shoulders and arms, the last square is the lightest tone instead. Only where two dark parts meet lies a thin gap of deep shade between them.')
OLD2 = "follows its outline"
MANNER = '\n\nThe manner is that of the SECOND picture, and the finished sheet must look as if the same hand had drawn it: calm even areas of three to five tones, crisp steps between them, no outline.'

for name in sys.argv[1:]:
    d = Path(name); ask = json.loads((d / 'ask.json').read_text(encoding='utf-8')); text = (d / 'prompt.txt').read_text(encoding='utf-8')
    if OLD in text:
        text = text.replace(OLD, NEW).replace(OLD2, 'keeps its silhouette').rstrip('\n')
        if len(ask['references']) > 1: text += MANNER
        (d / 'prompt.txt').write_text(text + '\n', encoding='utf-8', newline='\n')
    plans = np.load(d / 'plans.npz')['rgba']; cell, (W, H), key = ask['cell'], ask['size'], KEYS[ask['key']]
    page = np.empty((H // cell, W // cell, 3), np.uint8); page[...] = key
    for rgba, (x, y) in zip(plans, ask['places']):
        there = rgba[..., 3] > 0; pad = np.pad(there, 1)
        rim = there & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
        c = rgba[..., :3].astype(float); own = np.clip((c - (8, 6, 14)) / .28, 0, 255)          # 테두리 색에서 원래 재질 색을 되찾음
        c[rim] = own[rim] * .6; h, w = there.shape
        page[y:y + h, x:x + w][there] = np.clip(c, 0, 255).astype(np.uint8)[there]
    sheet = Image.new('RGB', (W, H), key); sheet.paste(Image.fromarray(page).resize((page.shape[1] * cell, page.shape[0] * cell), Image.Resampling.NEAREST)); sheet.save(d / 'plan.png')
    print(d, 'cell', cell, 'drawings', len(plans), 'prompt', 'soft' if NEW in text else 'NOT CHANGED')
