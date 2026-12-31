"""그림 모델이 그린 "도트 같은 그림"에서 진짜 칸을 찾아 한 칸을 한 점으로 줄인다. 칸이 정수 배가 아니거나 조금씩 밀려도 된다.

    python snap.py 그림 나올파일.png [--cells 가로칸수] [--key [--soft 0~1]] [--colors 색수]
--cells: 주문서에 적은 가로 칸 수(어림이면 된다. 실제 칸은 그림에서 찾는다). --key: 마젠타 바탕을 투명하게. --colors: 색을 이 수까지 줄인다.
--soft: 둘레에 스민 분홍을 빼고, 어두운 외곽선을 안쪽 재질의 색으로 당긴다(0이면 분홍만 뺌, 1이면 외곽선이 없어짐).
"""
import argparse

import numpy as np
from PIL import Image


def edges(rgb: np.ndarray, axis: int) -> np.ndarray:
    """칸이 바뀌는 자리일수록 큰 값: 이웃한 줄끼리의 차이를 모두 더한 것."""
    flat = np.abs(np.diff(rgb.astype(np.int32), axis=axis)).sum(-1)
    flat = np.minimum(flat, 160)                                                                  # 아주 센 경계 몇 개가 모두를 정하지 않게
    return np.r_[0, flat.sum(1 - axis), 0].astype(float)


def period(lines: list[np.ndarray], around: float) -> list[float]:
    """가로와 세로 한 칸의 넓이. 어림한 값의 절반보다 조금 크고 두 배보다 조금 작은 데까지 찾고(그림 모델은 주문한 칸 수를 곧잘 어긴다), 가로와 세로는 거의 같다고 본다."""
    size, turns = 1 / np.linspace(1 / (around * 1.9), 1 / (around * .55), 4000), []
    for line in lines:
        wave = line - np.convolve(line, np.ones(31) / 31, "same")
        turns.append(np.abs(np.exp(-2j * np.pi * np.outer(1 / size, np.arange(len(line)))) @ wave) / np.abs(wave).sum())
    best = (-1.0, 0, 0)
    for i in np.argsort(-turns[0])[:400]:
        close = np.flatnonzero(np.abs(size / size[i] - 1) < .06)
        j = close[turns[1][close].argmax()]
        best = max(best, (float(turns[0][i] * turns[1][j]), int(i), int(j)))
    return [float(size[best[1]]), float(size[best[2]])]


def cuts(signal: np.ndarray, size: float) -> np.ndarray:
    """칸과 칸 사이의 자리들. 넓이는 size 에 가깝게, 자리는 경계가 센 곳으로(동적 계획법)."""
    n, low, high = len(signal), max(1, int(size * .6)), int(np.ceil(size * 1.45))
    calm = signal - np.convolve(signal, np.ones(int(size * 4) | 1) / (int(size * 4) | 1), "same")                       # 자르는 횟수가 늘기만 해도 이득이 되지 않게 평균을 뺀다
    gain, worst = calm / (np.abs(calm).mean() * 2 + 1e-9), -1e18
    score, came = np.full(n, worst), np.full(n, -1)
    score[:high + 1] = gain[:high + 1]
    steps = np.arange(low, high + 1)
    cost = 9 * ((steps - size) / size) ** 2
    for x in range(low, n):
        back = x - steps
        ok = back >= 0
        if not ok.any():
            continue
        reach = score[back[ok]] - cost[ok]
        k = int(reach.argmax())
        if reach[k] + gain[x] > score[x]:
            score[x], came[x] = reach[k] + gain[x], back[ok][k]
    x = n - high - 1 + int(score[n - high - 1:].argmax())
    out = [x]
    while came[x] >= 0:
        x = int(came[x])
        out.append(x)
    return np.array(out[::-1])


def cells(rgb: np.ndarray, across: float) -> tuple[np.ndarray, np.ndarray, np.ndarray, list[float]]:
    lines = [edges(rgb, 1), edges(rgb, 0)]
    size = period(lines, rgb.shape[1] / across)
    xs, ys = (cuts(line, one) for line, one in zip(lines, size))
    out = np.zeros((len(ys) - 1, len(xs) - 1, 3), np.uint8)
    for j, (top, low) in enumerate(zip(ys[:-1], ys[1:])):
        a, b = (top + 1, low - 1) if low - top > 3 else (top, low)
        for i, (left, right) in enumerate(zip(xs[:-1], xs[1:])):
            c, d = (left + 1, right - 1) if right - left > 3 else (left, right)
            block = rgb[a:b, c:d].reshape(-1, 3).astype(int)
            middle = np.median(block, 0)
            out[j, i] = block[np.abs(block - middle).sum(1).argmin()]                              # 가운데 색에 가장 가까운, 그림에 정말 있는 색
    return out, xs, ys, size


def keyed(rgb: np.ndarray) -> np.ndarray:
    """마젠타 바탕을 지운다. 가장자리에 스민 분홍도 바탕으로 본다."""
    r, g, b = (rgb[..., k].astype(int) for k in range(3))
    pink = np.minimum(r, b) - g
    ground = (pink > 120) & (np.abs(r - b) < 90)
    near = np.zeros_like(ground)
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        near |= np.roll(ground, (dy, dx), (0, 1))
    ground |= near & (pink > 46) & (np.abs(r - b) < 80)
    return np.dstack([rgb, np.where(ground, 0, 255).astype(np.uint8)])


def own_edge(rgba: np.ndarray, light: float = 0.0) -> np.ndarray:
    """둘레의 점: 바탕에서 스민 분홍을 빼고 바로 안쪽 재질의 색으로 바꾼다. light 가 0보다 크면 어두운 외곽선을 그만큼 안쪽 밝기로 당긴다(1이면 외곽선이 없어진다)."""
    on = np.pad(rgba[..., 3] > 0, 2)
    rgb = np.pad(rgba[..., :3].astype(float), ((2, 2), (2, 2), (0, 0)))
    inner = on.copy()
    for step in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        inner &= np.roll(on, step, (0, 1))
    grey = rgb @ (.3, .59, .11)
    out = rgb.copy()
    for y, x in np.argwhere(on & ~inner):
        box = (slice(y - 2, y + 3), slice(x - 2, x + 3))
        near = inner[box]
        if not near.any():                                                                          # 한 점 두께의 지푸라기, 꼬리: 초록만 맞춰 분홍을 던다
            r, g, b = rgb[y, x]
            out[y, x] = r, max(g, min(b, r * .62)), min(b, max(g, r * .5))
            continue
        far = np.hypot(*np.mgrid[-2:3, -2:3])[near]
        tone, bright = rgb[box][near], grey[box][near]
        weight = 1 / (.5 + far) / (12 + np.abs(bright - grey[y, x]))                                 # 가깝고 밝기가 비슷한 안쪽 점일수록 크게
        own = (tone * weight[:, None]).sum(0) / weight.sum()
        aim = grey[y, x] + max(0., bright.mean() * .74 - grey[y, x]) * light
        out[y, x] = np.clip(own * (aim / max(own @ (.3, .59, .11), 1)), 0, 255)
    return np.dstack([out[2:-2, 2:-2].round().astype(np.uint8), rgba[..., 3]])


def fewer(rgba: np.ndarray, count: int) -> np.ndarray:
    on = rgba[..., 3] > 0
    strip = Image.fromarray(rgba[on][None, :, :3]).quantize(count, method=Image.Quantize.MEDIANCUT, kmeans=4, dither=Image.Dither.NONE).convert("RGB")
    out = rgba.copy()
    out[on, :3] = np.asarray(strip)[0]
    return out


def main() -> None:
    ask = argparse.ArgumentParser()
    ask.add_argument("picture"), ask.add_argument("out"), ask.add_argument("--cells", type=float, default=0), ask.add_argument("--key", action="store_true"), ask.add_argument("--colors", type=int, default=0), ask.add_argument("--soft", type=float, default=-1)
    want = ask.parse_args()
    rgb = np.asarray(Image.open(want.picture).convert("RGB"))
    out, xs, ys, size = cells(rgb, want.cells or rgb.shape[1] / 4)
    wide = np.diff(xs)
    print(f"{rgb.shape[1]}x{rgb.shape[0]} -> {out.shape[1]}x{out.shape[0]}칸, 한 칸 {size[0]:.3f} x {size[1]:.3f}, 칸 넓이 {wide.min()}~{wide.max()}")
    done = keyed(out) if want.key else np.dstack([out, np.full(out.shape[:2], 255, np.uint8)])
    if want.key and want.soft >= 0:
        done = own_edge(done, want.soft)
    if want.colors:
        done = fewer(done, want.colors)
    Image.fromarray(done).save(want.out)


if __name__ == "__main__":
    main()
