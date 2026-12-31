"""그림에서 페이지까지: 지도에 인물, 불빛, 밤을 더하고 top_down.py 로 묶은 다음 우리말 단추를 얹는다.

    python page.py 스킬폴더 작업폴더 나올파일 [things ground pack]
작업폴더: things/ small/(pieces.py) ground/ figures/(sets.py) fx/(fx.py). 완성본은 프로젝트 파일 rpg-3d/dot/village/work.zip, 뽑은 원본은 originals.zip. 마지막 낱말은 다시 할 단계만 고를 때 쓴다(없으면 모두).
"""
import argparse
import json
import shutil
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SKILLS, WORK, OUT = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve(), Path(sys.argv[3]).resolve()
STEPS = sys.argv[4:] or ["things", "ground", "pack"]
sys.path.insert(0, str(SKILLS / "generate2dmap" / "scripts"))
import top_down                                                                                   # noqa: E402
import numpy as np                                                                                # noqa: E402

TICK = 1000 / 60


def files(name: str, count: int, anchor: list[float], ms: int) -> dict:
    return {"files": [f"fx/{name}{k}.png" for k in range(count)], "anchor": anchor, "ms": [ms] * count}


def the_map() -> dict:
    data = json.loads((HERE / "village.json").read_text(encoding="utf-8"))
    more = json.loads((HERE / "village-more.json").read_text(encoding="utf-8"))
    for key, value in more.items():
        if key in ("things", "light") and key in data:
            for name, how in value.items():
                data[key][name] = {**data[key].get(name, {}), **how} if isinstance(how, dict) else how
        else:
            data[key] = value
    data["figures"] = {
        "hero": {"set": "figures/hero", "speed": 120}, "herocut": {"set": "figures/herocut"}, "goblin": {"set": "figures/goblin", "speed": 40}, "goblincut": {"set": "figures/goblincut"},
        "fxfire": {"stand": {"front": files("fire", 6, [6.5, 20], 110)}}, "fxember": {"stand": {"front": files("ember", 6, [4.5, 12], 110)}},
        "fxslash": {"walk": {way: files(f"slash_{way}", 4, [59, 59], 50) for way in ("front", "front_side", "side", "back_side", "back")}},
        "fxmark": {"stand": {"front": files("mark", 4, [11.5, 6], 80)}}, "fxring": {"stand": {"front": files("ring", 2, [23.5, 12], 260)}}, "fxspark": {"stand": {"front": files("spark", 3, [15.5, 15], 60)}}}
    return data


def patches() -> None:
    """코드로 찍은 그림은 스스로 빛나고 그림자가 없다. 고리는 땅에 눕는다."""
    add, shining = top_down.Stock.add, top_down.shining

    def add_(self, name, drawing, how):
        if name.startswith("fx"):
            how = {**how, "kind": "flat" if name.startswith(("fxmark", "fxring")) else "still", "bright": .55 if name.startswith(("fxmark", "fxring", "fxslash")) else 1., "tone": 0.}
        add(self, name, drawing, how)

    def shining_(drawing, how):
        if not how.get("bright"):
            return shining(drawing, how)
        return np.where(drawing[..., 3] > 0, 255 * how["bright"] * (.35 + .65 * (drawing[..., :3].max(-1) / 255.) ** 2), 0).round().astype(np.uint8)
    top_down.Stock.add, top_down.shining = add_, shining_


def fresh(name: str) -> Path:
    folder = WORK / name
    if folder.is_dir():
        shutil.rmtree(folder)
    return folder


def swap(text: str, old: str, new: str) -> str:
    if text.count(old) != 1:
        raise SystemExit(f"페이지 틀이 바뀌었다({text.count(old)}번 나옴): {old[:70]}")
    return text.replace(old, new)


def korean(page: Path) -> None:
    text = page.read_text(encoding="utf-8")
    text = swap(text, '<html lang="en">', '<html lang="ko">')
    text = swap(text, "</style>", (HERE / "village.css").read_text(encoding="utf-8") + "</style>")
    text = swap(text, "'This browser cannot draw this page (it needs WebGL 2).'", "'이 브라우저에서는 그림을 그릴 수 없습니다.'")
    text = swap(text, "'The page could not start: ' + String(e?.message || e).slice(0, 300)", "'잠시 뒤 새로고침해 주세요.'")
    # 늘 정수 배로 키운다: 보이는 칸이 조금 늘거나 줄어도 도트가 또렷한 쪽이 낫다(village.js 의 cells).
    # 세운 휴대폰에서는 아래에 단추를 두는 대신 그림을 화면 높이까지
    text = swap(text, "view = World.map?.view || 270", "view = World.map ? Game.cells(W, H, devicePixelRatio || 1, tall) : 270")
    text = swap(text, "h = tall ? Math.min(H * .66, W * 1.3) : Math.min(H, W / 1.25)", "h = tall ? Math.min(H, (World.map?.size[1] || H) * W / view) : Math.min(H, W / 1.25)")
    text = swap(text, "narrow = Math.round(view * 32 / 27)", "narrow = Math.round(view)")
    page.write_text(text, encoding="utf-8")


def finished(data: dict) -> dict:
    """밤의 빛을 페이지가 읽는 수로 바꾸고, 놓인 물건 위에 도깨비불과 그 둘레의 빛을 단다."""
    own = data["game"]
    whole = json.loads(json.dumps({"sun": {**own["night"]["sun"], "shadow": data["light"]["sun"]["shadow"]}, **{key: own["night"][key] for key in ("sky", "clouds", "haze", "glow")}}))
    night = top_down.light_record({"light": whole, "wind": {**top_down.WIND, **data["wind"]}})
    own["night"] = {key: night[key] for key in ("sun", "sky", "bright", "glow", "clouds", "haze", "air", "beams")}
    own["fires"] = []
    for name, x, y, *_ in data["put"]:
        for thing, across, up, big, day in own["lit"]:                                               # day: 낮에도 켜져 있다
            if thing == name:
                own["fires"].append([x + across, y + 1, up, big, day])
                data["lamps"].append({"x": x + across, "y": y + 6, "z": up + 6, "reach": 124 if big else 96, "colour": "#4aa4ff", "power": .95 if big else .72, "flicker": .16})
    for x, y in own.pop("warm", []):
        data["lamps"].append({"x": x, "y": y, "z": 34, "reach": 96, "colour": "#ffb054", "power": .9, "flicker": .06})
    return data


def main() -> None:
    patches()
    map_file = WORK / "gogae.json"
    map_file.write_text(json.dumps(finished(the_map()), ensure_ascii=False, indent=1), encoding="utf-8")
    things, ground, packed, told = WORK / "things", WORK / "ground", WORK / "packed", {}
    if "things" in STEPS:
        told["things"] = top_down.things([map_file], fresh("things"), workers=2)
    if "ground" in STEPS:
        told["ground"] = top_down.ground(map_file, fresh("ground"))
    if "pack" in STEPS:
        told["pack"] = top_down.pack([map_file], [ground], things, fresh("packed"))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    told["build"] = top_down.cmd_build(argparse.Namespace(data=[packed], game=HERE / "village.js", title="도깨비 고개", output=OUT, overwrite=True))
    korean(OUT)
    for step, answer in told.items():
        print(step, json.dumps({key: value for key, value in answer.items() if key in ("status", "warnings", "problems", "drawings", "atlas", "bytes", "seconds")}, ensure_ascii=False)[:1500])


if __name__ == "__main__":
    main()
