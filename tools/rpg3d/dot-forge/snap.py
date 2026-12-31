"""그림 모델이 그린 "도트 같은 그림"에서 진짜 칸을 찾아 한 칸을 한 점으로 줄인다. 칸이 정수 배가 아니거나 조금씩 밀려도 된다.

    python snap.py 그림 나올파일.png [--cells 가로칸수] [--key] [--colors 색수]
--cells: 주문서에 적은 가로 칸 수(어림이면 된다). --key: 마젠타 바탕을 투명하게. --colors: 색을 이 수까지 줄인다.
"""
import argparse

import numpy as np
from PIL import Image


def edges(rgb: np.ndarray, axis: int) -> np.ndarray:
    """칸이 바뀌는 자리일수록 큰 값: 이웃한 줄끼리의 차이를 모두 더한 것."""
    flat = np.abs(np.diff(rgb.astype(np.int32), axis=axis)).sum(-1)
    flat = np.minimum(flat, 160)                                                                  # 아주 센 경계 몇 개가 모두를 정하지 않게
    return np.r_[0, flat.sum(1 - axis), 0].astype(float)


def period(signal: np.ndarray, around: float) -> float:
    """어림한 칸 넓이 둘레에서 가장 잘 맞는 넓이."""
    n, best = len(signal), (-1.0, around)
    wave = signal - np.convolve(signal, np.ones(31) / 31, "same")
    spots = np.arange(n)
    for size in np.arange(around * .9, around * 1.1, around * .0006):
        turn = np.abs((wave * np.exp(-2j * np.pi * spots / size)).sum())
        if turn > best[0]:
            best = (turn, float(size))
    return best[1]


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


def cells(rgb: np.ndarray, across: float) -> tuple[np.ndarray, np.ndarray, np.ndarray, float]:
    size = period(edges(rgb, 1), rgb.shape[1] / across)
    xs, ys = cuts(edges(rgb, 1), size), cuts(edges(rgb, 0), size)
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


def fewer(rgba: np.ndarray, count: int) -> np.ndarray:
    on = rgba[..., 3] > 0
    strip = Image.fromarray(rgba[on][None, :, :3]).quantize(count, method=Image.Quantize.MEDIANCUT, kmeans=4, dither=Image.Dither.NONE).convert("RGB")
    out = rgba.copy()
    out[on, :3] = np.asarray(strip)[0]
    return out


def main() -> None:
    ask = argparse.ArgumentParser()
    ask.add_argument("picture"), ask.add_argument("out"), ask.add_argument("--cells", type=float, default=0), ask.add_argument("--key", action="store_true"), ask.add_argument("--colors", type=int, default=0)
    want = ask.parse_args()
    rgb = np.asarray(Image.open(want.picture).convert("RGB"))
    out, xs, ys, size = cells(rgb, want.cells or rgb.shape[1] / 4)
    wide = np.diff(xs)
    print(f"{rgb.shape[1]}x{rgb.shape[0]} -> {out.shape[1]}x{out.shape[0]}칸, 한 칸 {size:.3f}, 칸 넓이 {wide.min()}~{wide.max()}")
    done = keyed(out) if want.key else np.dstack([out, np.full(out.shape[:2], 255, np.uint8)])
    if want.colors:
        done = fewer(done, want.colors)
    Image.fromarray(done).save(want.out)


if __name__ == "__main__":
    main()
