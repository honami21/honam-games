"""제미나이(안티그래비티)로 시험 그림을 뽑는다. 사용자 컴퓨터에서: python run.py [이름 ...]  [--direct]

보통은 이미 깔린 sprite-gen 의 antigravity 방식을 쓰고, 그 방식이 없는 판이면 --direct 로 agy 를 바로 부른다.
그림마다 주문서 한 장과 참고 그림(세 장까지). 한도에 걸리면 거기서 멈춘다. 이미 뽑은 그림은 건너뛴다.
"""
import os
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

HERE, HOME = Path(__file__).resolve().parent, Path.home()
V2 = HOME / "ggaebi-rpg3d" / "dot" / "v2"
OUT, LOG = V2 / "gemini" / "out", V2 / "gemini" / "log.txt"
GEN = HOME / ".claude" / "skills" / "sprite-gen" / ".venv" / "Scripts" / "sprite-gen.exe"
HERO = V2 / "hero"
JOBS = {                                                                   # 이름: 주문서, 참고 그림, 가로세로
    "field": (HERE / "field.txt", [HERE / "look-near.png", HERE / "look-all.png"], "16:9"),
    "mobs": (HERE / "mobs.txt", [HERE / "look-near.png"], "3:2"),
    "things": (HERE / "things.txt", [HERE / "look-near.png"], "3:2"),
    "cut-sw": (HERO / "later-cut-sw" / "prompt.txt", [HERO / "later-cut-sw" / "plan.png", HERO / "later-cut-sw" / "figure.png"], "3:2"),
    "cut-se": (HERO / "later-cut-se" / "prompt.txt", [HERO / "later-cut-se" / "plan.png", HERO / "later-cut-se" / "figure.png"], "3:2"),
    "stand": (HERO / "ask-stand-s-se" / "prompt.txt", [HERO / "ask-stand-s-se" / "plan.png", HERO / "ask-stand-s-se" / "look.png"], "3:2"),
}
GRID = {"cut-sw": (5, 307, 204), "cut-se": (5, 307, 204), "stand": (10, 153, 102)}
FULL = ("429", "RESOURCE_EXHAUSTED", "RATE_LIMIT", "quota", "usage limit")


def words(name: str, order: Path) -> str:
    """주문서. 예전 것은 1536 x 1024 로 적혀 있어, 크기 대신 칸 수로 바꾼다(제미나이는 1264 x 848 쯤으로 그린다)."""
    text = order.read_text(encoding="utf-8")
    if name in GRID:
        side, across, down = GRID[name]
        old = f"The finished picture is 1536 x 1024 points large, and every square pixel in it is exactly {side} x {side} points: {across} squares across, {down} down, on the same squares as in the plan."
        if old not in text:
            raise SystemExit(f"{name}: 주문서에서 크기를 적은 줄을 찾지 못했다")
        text = text.replace(old, f"The finished picture has the proportions 3:2 and is one regular grid of exactly {across} x {down} equal square pixels, the same squares as in the plan.")
    return text


def direct(text: str, refs: list, shape: str, out: Path) -> subprocess.CompletedProcess:
    folder = Path(tempfile.mkdtemp(prefix="agy-picture-"))
    here = [shutil.copy(ref, folder / f"reference-{n}{ref.suffix}") for n, ref in enumerate(refs, 1)]
    (folder / "order.txt").write_text(text, encoding="utf-8")
    ask = (f"Call the generate_image tool exactly once. Use the whole text of the file order.txt in this folder, word for word, as its prompt, aspect ratio {shape}, "
           f"and give it these reference pictures in this order: {', '.join(str(p) for p in here)}. Then copy the picture file it made, unchanged, to {folder / 'picture'} "
           "with the file's own extension. Do nothing else: no other pictures, no code, no other files.")
    done = subprocess.run(["agy", "-p", ask, "--print-timeout", "6m"], cwd=folder, capture_output=True, text=True, encoding="utf-8", errors="replace")
    made = sorted(folder.glob("picture.*"))
    if made:
        shutil.copy(made[0], out.with_suffix(made[0].suffix))
    return done


def main() -> None:
    names = [word for word in sys.argv[1:] if not word.startswith("--")] or list(JOBS)
    OUT.mkdir(parents=True, exist_ok=True)

    def say(line: str) -> None:
        print(line, flush=True)
        with LOG.open("a", encoding="utf-8") as file:
            file.write(line + "\n")
    for name in names:
        order, refs, shape = JOBS[name]
        out = OUT / f"{name}.png"
        if list(OUT.glob(f"{name}.*")):
            say(f"{name}: 이미 있음")
            continue
        text, start = words(name, order), time.time()
        if "--direct" in sys.argv:
            done = direct(text, refs, shape, out)
        else:
            with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False, encoding="utf-8") as file:
                file.write(text)
            command = [str(GEN), "gen", "--provider", "antigravity", "--prompt-file", file.name, "--out", str(out), "--aspect-ratio", shape]
            for ref in refs:
                command += ["--ref", str(ref)]
            done = subprocess.run(command, capture_output=True, text=True, encoding="utf-8", errors="replace", env=dict(os.environ, PYTHONUTF8="1"))
        told, made = (done.stdout + done.stderr).strip(), list(OUT.glob(f"{name}.*"))
        say(f"{name}: {'그림 나옴' if made else '실패'} {time.time() - start:.0f}초 {made[0].stat().st_size if made else ''} (코드 {done.returncode})")
        if not made:
            say("  " + told[-900:].replace("\n", "\n  "))
            if any(word.lower() in told.lower() for word in FULL):
                say("한도에 걸려 멈춤")
                break


if __name__ == "__main__":
    main()
