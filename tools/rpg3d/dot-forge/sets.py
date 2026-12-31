"""eight_ways.py join 이 쓴 세트를 top_down.py 가 읽는 인물 폴더로 나눈다.

top_down.py 는 stand 와 walk 두 동작만 읽으므로, 다른 동작은 저마다 walk 라는 이름의 인물이 된다.
    python sets.py 세트폴더 나올폴더 hero=stand,run herocut=cut
"""
import json
import shutil
import sys
from pathlib import Path


def split(source: Path, out: Path, name: str, moves: list[str]) -> None:
    made = json.loads((source / "set.json").read_text(encoding="utf-8"))
    folder = out / name
    if folder.exists():
        shutil.rmtree(folder)
    (folder / "frames").mkdir(parents=True)
    kept = {}
    for move in moves:
        new = "stand" if move == "stand" else "walk"
        kept[new] = made["moves"][move]
        for picture in (source / "frames").glob(f"{move}_*.png"):
            shutil.copy(picture, folder / "frames" / picture.name.replace(f"{move}_", f"{new}_", 1))
    made["moves"], made["name"] = kept, name
    (folder / "set.json").write_text(json.dumps(made, ensure_ascii=False, indent=1), encoding="utf-8")
    print(name, {move: entry["columns"] for move, entry in kept.items()}, len(list((folder / "frames").iterdir())), "장")


if __name__ == "__main__":
    for word in sys.argv[3:]:
        name, moves = word.split("=")
        split(Path(sys.argv[1]), Path(sys.argv[2]), name, moves.split(","))
