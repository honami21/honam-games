"""몰이사냥 시험 들판: 고갯마을을 그릴 때 쓴 그림만으로 넓은 들을 짜고, 지금 게임의 규칙으로 노는 페이지를 만든다.

    python field.py 스킬폴더 마을작업폴더 들판작업폴더 나올파일 [ground] [pack] [build] [with=더놓을것.json]
마을작업폴더: page.py 가 쓰는 폴더(things/ small/ ground/ figures/ fx/). 들판작업폴더에는 field.json, ground/, packed/ 가 생긴다.
"""
import argparse
import base64
import io
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

SKILLS, VILLAGE, WORK, OUT = (Path(word).resolve() for word in sys.argv[1:5])
STEPS = sys.argv[5:] or ["ground", "pack", "build"]
sys.argv = ["page.py", str(SKILLS), str(VILLAGE), str(OUT)]
import page                                                                                       # noqa: E402
import quilt                                                                                      # noqa: E402
from page import top_down                                                                         # noqa: E402

HERE = Path(__file__).resolve().parent
CELL, SIZE, AT = (48, 40), (1680, 1040), (336, 0)                                                 # 한 칸(점), 들판(35 x 26칸), 그린 땅이 놓이는 자리


def some_ways(name: str, sides: dict) -> dict:
    """한두 방향만 그린 동작(기합은 정면, 쓰러지기는 앞쪽 두 방향)."""
    made = json.loads((VILLAGE / "figures" / name / "set.json").read_text(encoding="utf-8"))
    move = made["moves"]["walk"]
    return {"walk": {way: {"files": [f"figures/{name}/frames/walk_{side}_{k}.png" for k in range(move["columns"])], "anchor": made["anchor"], "ms": [round(t * 1000 / 60) for t in move["ticks"]]} for way, side in sides.items()}}


def the_map() -> dict:
    """마을 지도에서 땅의 갈래, 물건, 인물, 빛을 그대로 가져오고 땅의 모양과 물건의 자리만 새로 정한다."""
    data, own = page.the_map(), json.loads((HERE / "field.json").read_text(encoding="utf-8"))
    for key in ("places", "game", "lamps"):
        data.pop(key, None)
    night = page.the_map()["game"]["night"]
    data.update(own)
    data["game"] = {"night": night, "lit": own["game"]["lit"], "windows": [], "cell": list(CELL), **{key: value for key, value in own["game"].items() if key != "lit"}}
    data["lamps"] = []
    for name in (word[5:] for word in STEPS if word.startswith("with=")):                           # 시험 삼아 더 놓는 물건(gemini/try.json)
        more = json.loads((HERE / name).read_text(encoding="utf-8"))
        data["things"] = {**data["things"], **more["things"]}
        data["put"] = data["put"] + more["put"]
    fx, trails = page.files, json.loads((VILLAGE / "fx" / "trail.json").read_text(encoding="utf-8"))                     # trail.py: 칼이 지난 길을 따르는 빛
    data["figures"].update({name: {"set": f"figures/{name}"} for name in ("heroheavy", "herosmash", "herohurt")})
    data["figures"].update({
        "heroshout": some_ways("heroshout", {"front": "s"}), "herofall": some_ways("herofall", {"front_side": "se", "front_side_left": "sw"}),
        **{name: {"walk": {way: fx(f"{light}_{way}", 4, foot, 60) for way, foot in trails[light].items()}} for name, light in (("fxslash", "cutlight"), ("fxheavy", "heavylight"), ("fxblue", "whirllight"), ("fxsmash", "smashlight"))},
        "fxwhirl": {"walk": {"back": fx("whirl_back", 6, [122, 102], 66), "front": fx("whirl_front", 6, [122, 102], 66)}},
        "fxburst": {"stand": {"front": fx("burst", 7, [84, 128], 83)}}, "fxred": {"stand": {"front": fx("red", 6, [6.5, 20], 66)}}})
    return page.finished(data)


def crossing(painted: np.ndarray, kind: dict, grass: np.ndarray, west, east, south) -> np.ndarray:
    """마을 마당 자리를 세 길이 만나는 닳은 땅으로 바꾼다: 반듯한 마당을 걷어 풀밭으로 덮고, 옆길을 잇고, 모퉁이를 둥글리고, 마당 흙은 가운데에 조금만 남긴다."""
    from scipy import ndimage
    rng, out, (h, w) = np.random.default_rng(12), painted.copy(), painted.shape[:2]
    rough = sum(k * (lambda n: n / n.std())(ndimage.gaussian_filter(rng.normal(size=(h, w)), s)) for s, k in (((7, 12), 1), ((2.2, 4), .5)))
    yard = ndimage.binary_dilation(kind["yard"], iterations=8)
    first, last = np.nonzero(yard.any(0))[0][[0, -1]]
    yard[max(np.nonzero(yard.any(1))[0]) - 7:, :] = False
    out[yard] = grass[:h, :w][yard]
    at, ys = np.arange(w), np.arange(h)[:, None]
    line = np.interp(at, [first, last], [west(first), east(last)])
    line = ndimage.gaussian_filter1d(np.where(at < first, [west(x) for x in at], np.where(at > last, [east(x) for x in at], line)), 12, mode="nearest")
    body, head = int(south(372)), 356
    top = int(line[body])
    for xs, source, middle in ((np.arange(first - 4, body + 1), quilt.bounce(body + 5 - first, 30, first - 5, first - 5, -1), west), (np.arange(last + 4, body, -1), quilt.bounce(last + 4 - body, last + 5, w - 30, last + 5, 1), east)):
        quilt.road(out, painted, source, middle, xs, lambda x: line[x], 46, 12)                                       # 왼쪽 길과 오른쪽 길을 가운데까지 늘인다
    turned = np.swapaxes(out, 0, 1).copy()
    quilt.road(turned, np.swapaxes(painted, 0, 1), quilt.bounce(head - top, head, h - 40, head, 1)[::-1], south, np.arange(top, head), lambda y: south(372), 46, 4)
    out = np.swapaxes(turned, 0, 1).copy()
    plain = np.zeros((h, w), bool)
    for y in range(380, h - 6):
        plain[y, int(south(y)) - 15:int(south(y)) + 16] = True
    dirt, (rx, ry) = quilt.patchwork(painted, plain, 180, 120, 4, (24, 20), (7, 6)), (40, 26)
    for side in (-1, 1):                                                                                                # 안쪽 모퉁이 두 곳
        u, v = side * (at[None] - body) - 46, ys - line[None] - 29
        corner = (u > -6) & (v > -6) & (u < rx) & (v < ry) & (np.hypot((rx - u) / rx, (ry - v) / ry) > 1 + rough * .03)
        out[corner] = dirt[np.nonzero(corner)[0] % 120, (np.nonzero(corner)[1] - body) % 180]
    low, sound = 14, ndimage.binary_erosion(kind["yard"], iterations=3)
    worn = (1 - np.hypot((at[None] - body) / 128, (ys - line[body]) / 41) + rough * .1 > 0) & np.roll(sound, low, 0)
    out[worn] = np.roll(painted, low, 0)[worn]
    return out


def ground(map_file: Path, folder: Path) -> None:
    painted = np.asarray(Image.open(VILLAGE / "ground" / "ground.png").convert("RGB")).copy()
    old, new = (top_down.Land(top_down.read_map(file)) for file in (VILLAGE / "gogae.json", map_file))
    from scipy import ndimage
    kind = {name: old.kind == number for number, name in enumerate(old.names)}
    pure = {name: ndimage.binary_erosion(kind[name], iterations=5, border_value=1) for name in kind}
    pure["wood"][:135] &= ndimage.binary_erosion(~kind["rock"], iterations=62, border_value=1)[:135]                       # 벼랑과 그 그늘은 뺀다
    wide, high = SIZE
    base = quilt.patchwork(painted, pure["slope"], wide, high, 5)
    wood = quilt.patchwork(painted, pure["wood"], wide, high, 6)
    in_wood = np.isin(new.kind, [number for number, name in enumerate(new.names) if name in ("wood", "rock")])
    base[in_wood] = wood[in_wood]
    dark = ndimage.binary_erosion(in_wood, iterations=2) ^ in_wood                                                         # 낙엽 더미의 가장자리는 조금 어둡게
    base[dark] = (base[dark] * .86).astype(np.uint8)
    (cx, cy), (h, w) = AT, painted.shape[:2]
    columns = np.arange(w)
    way = kind["way"] | kind["yard"]

    def middle(mask: np.ndarray, first: int, last: int):
        at = np.array([np.nonzero(mask[:, s])[0].mean() if mask[:, s].any() else np.nan for s in columns[first:last]])
        smooth = ndimage.gaussian_filter1d(at, 9, mode="nearest")
        return lambda s: smooth[np.clip(s - first, 0, len(smooth) - 1)]
    lines = json.loads((HERE / "field.json").read_text(encoding="utf-8"))["roads"]
    down = np.array([np.nonzero(kind["way"][s, 330:640])[0].mean() + 330 for s in range(372, h)])
    down = ndimage.gaussian_filter1d(down, 9, mode="nearest")
    south = lambda s: down[np.clip(s - 372, 0, len(down) - 1)]                                                             # noqa: E731

    def along(points, meet: float, at: int):
        """새 길의 가운데 줄. 그린 땅과 만나는 자리에서는 그린 길의 가운데에 꼭 맞춘다."""
        curve = np.array(points, float)
        curve = curve[curve[:, 0].argsort()]
        xs = np.arange(-40, max(wide, high) + 40)
        ys = ndimage.gaussian_filter1d(np.interp(xs, curve[:, 0], curve[:, 1]), 26, mode="nearest")
        off = meet - ys[at + 40]
        return lambda x: ys[np.clip(int(x) + 40, 0, len(ys) - 1)] + off * np.exp(-abs(x - at) / 60)
    west, east = middle(way & (np.arange(h)[:, None] < 400), 0, 300), middle(way & (np.arange(h)[:, None] > 250), 700, w)
    painted = crossing(painted, kind, quilt.patchwork(painted, pure["slope"], w, h, 15), west, east, south)
    rim = 34                                                                                   # 그린 땅 안으로 이만큼 들어가서 시작한다: 이음매가 어디로 나도 길이 끊기지 않게

    def joined(line, true, inside):
        return lambda x: true(x) if inside(x) else line(x)
    quilt.road(base, painted, np.r_[np.arange(rim - 1, 0, -1), quilt.bounce(cx + 1, 0, 290, 0, 1)], west, np.arange(cx + rim - 1, -1, -1), joined(along(lines["west"], west(0), cx), lambda x: west(x - cx), lambda x: x >= cx), 52, 14)
    quilt.road(base, painted, np.r_[np.arange(w - rim, w - 1), quilt.bounce(wide - cx - w + 1, 716, w - 1, w - 1, -1)], east, np.arange(cx + w - rim, wide), joined(along(lines["east"], east(w - 1), cx + w), lambda x: east(x - cx), lambda x: x < cx + w), 60, 14)
    laid, turned = np.swapaxes(painted, 0, 1), np.swapaxes(base, 0, 1).copy()                                              # 내려가는 길은 그림을 눕혀서 같은 방법으로
    quilt.road(turned, laid, np.r_[np.arange(h - rim, h - 1), quilt.bounce(high - h + 1, 380, h - 1, h - 1, -1)], south, np.arange(h - rim, high), joined(along(lines["south"], south(h - 1) + cx, h), lambda y: south(y) + cx, lambda y: y < h), 68, 14)
    base = np.swapaxes(turned, 0, 1).copy()
    tall, lap = 156, 40
    for piece, x in ((quilt.beside(painted[:tall], painted[:tall, :lap], cx, lap, 14, True), 0), (quilt.beside(painted[:tall], painted[:tall, -lap:], wide - cx - w, lap, 14, False), cx + w - lap)):
        quilt.over(base, piece[0], x, piece[1], rim, "b" + "t" * (piece[1] > 0))
    quilt.over(base, painted, cx, cy, rim, "lrb")
    folder.mkdir(parents=True, exist_ok=True)
    Image.fromarray(base).save(folder / "ground.png")


def icons() -> str:
    """지금 게임의 스킬 그림 네 장과 빨간 물약을 32칸 도트로 줄인다."""
    out = []
    for name, file in [("q", "sk-sword-1"), ("w", "sk-sword-2"), ("e", "sk-sword-3"), ("r", "sk-sword-4"), ("potion", "i-potion")]:
        picture = Image.open(HERE.parents[2] / "rpg" / "img" / f"{file}.png").convert("RGBA")
        picture = picture.crop(picture.getbbox())
        side = max(picture.size)
        square = Image.new("RGBA", (side, side))
        square.paste(picture, ((side - picture.width) // 2, (side - picture.height) // 2))
        small = np.asarray(square.convert("RGBa").resize((32, 32), Image.BOX).convert("RGBA")).copy()
        flat = Image.fromarray(small[..., :3]).quantize(18, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
        cells = np.dstack([np.asarray(flat), np.where(small[..., 3] > 118, 255, 0).astype(np.uint8)])
        held = io.BytesIO()
        Image.fromarray(cells).save(held, "PNG", optimize=True)
        out.append(f"#skills .{name} i {{ background-image: url(data:image/png;base64,{base64.b64encode(held.getvalue()).decode()}); }}")
    return "\n".join(out) + "\n"


def build(packed: Path) -> None:
    top_down.cmd_build(argparse.Namespace(data=[packed], game=HERE / "hunt.js", title="몰이사냥 시험", output=OUT, overwrite=True))
    style = HERE / "village.css"
    page.korean(OUT)
    text, swap = OUT.read_text(encoding="utf-8"), page.swap
    text = swap(text, style.read_text(encoding="utf-8"), (HERE / "hunt.css").read_text(encoding="utf-8") + icons())
    text = swap(text, "<title>", '<link rel="icon" href="../../icons/icon-192.png"><title>')
    # 모니터가 빠르면 그만큼 자주 그린다: 규칙은 1초에 60번, 그 사이의 자리는 이어서 그린다
    text = swap(text, "while (rest >= TICK - .6 && n < 5) { tick(); rest -= TICK; n++; } if (n === 5) rest = 0; if (n) show();", "while (rest >= TICK && n < 5) { tick(); rest -= TICK; n++; } if (n === 5) rest = 0; Game.part = Math.min(1, rest / TICK); show();")
    text = swap(text, "document.documentElement.style.setProperty('--low',", "document.documentElement.style.setProperty('--dot', Math.max(1.4, k / sharp) + 'px'); document.documentElement.style.setProperty('--low',")
    # 도깨비마다 번호(96 이상)를 달리해 서로 겹친 자리가 갈리되, 나무 그늘에 들어가도 사람처럼 어두워지지 않는다
    text = swap(text, "s.a[11] = 8 + i % 118", "s.a[11] = 8 + i % 88")
    text = swap(text, "if (id == 2 || id == 7) {", "if (id == 2 || id == 7 || id >= 96) {")
    OUT.write_text(text, encoding="utf-8")


def main() -> None:
    page.patches()
    WORK.mkdir(parents=True, exist_ok=True)
    map_file = VILLAGE / "field.json"                                                              # 그림의 자리가 마을작업폴더에서 시작하므로 지도도 그 곁에 둔다
    map_file.write_text(json.dumps({key: value for key, value in the_map().items() if key != "roads"}, ensure_ascii=False, indent=1), encoding="utf-8")
    if "ground" in STEPS:
        ground(map_file, WORK / "ground")
    packed = WORK / "packed"
    if "pack" in STEPS:
        if packed.is_dir():
            page.shutil.rmtree(packed)
        told = top_down.pack([map_file], [WORK / "ground"], VILLAGE / "things", packed)
        print({key: told[key] for key in ("status", "problems", "warnings", "drawings", "atlas", "bytes", "seconds")})
    if "build" in STEPS:
        build(packed)


if __name__ == "__main__":
    main()
