"""그림을 눈으로 대조할 표. 방향마다 한 줄, 칸 크기는 정수 배, 바탕은 마을 흙색.

    python sheet.py 세트폴더 동작 나올그림 [배수] [방향,방향]
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

folder, move, out = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3])
S = int(sys.argv[4]) if len(sys.argv) > 4 else 3
made = json.loads((folder / "set.json").read_text(encoding="utf-8"))
entry, (wide, high), (ax, ay) = made["moves"][move], made["frameSize"], made["anchor"]
sides = sys.argv[5].split(",") if len(sys.argv) > 5 else entry["rows"]
sheet = Image.new("RGB", (entry["columns"] * wide * S + 40, len(sides) * high * S), (186, 142, 98))
pen = ImageDraw.Draw(sheet)
for r, side in enumerate(sides):
    pen.text((6, r * high * S + 6), side, fill=(40, 24, 16))
    pen.line([(40, (r * high + ay) * S), (sheet.width, (r * high + ay) * S)], fill=(160, 118, 80))
    for k in range(entry["columns"]):
        with Image.open(folder / "frames" / f"{move}_{side}_{k}.png") as opened:
            cell = opened.convert("RGBA").resize((wide * S, high * S), Image.NEAREST)
        sheet.paste(cell, (40 + k * wide * S, r * high * S), cell)
sheet.save(out)
print(sheet.size, move, sides)
