"""이미 그린 땅에서 새 땅 그림을 짠다(새 그림을 뽑지 않는다).

그린 땅을 한가운데 그대로 두고 바깥을 넓힌다. 풀밭과 낙엽은 그린 땅에서 오린 조각을 이음매가 안 보이는 곳으로 잘라 이어 붙이고(조각보),
길은 그린 길을 곧게 펴 두었다가 새 길을 따라 다시 휘고, 벼랑은 이어지는 자리를 찾아 통째로 옮긴다. 도트를 돌리거나 늘리지 않아 칸이 그대로 살아 있다.
"""
import numpy as np


def seam(cost: np.ndarray) -> np.ndarray:
    """위에서 아래로 내려가는 가장 싼 길: 줄마다 어느 칸에서 자를지."""
    h, w = cost.shape
    all_ = cost.astype(float).copy()
    for y in range(1, h):
        up = all_[y - 1]
        all_[y] += np.minimum(up, np.minimum(np.r_[np.inf, up[:-1]], np.r_[up[1:], np.inf]))
    cut = np.zeros(h, int)
    cut[-1] = int(all_[-1].argmin())
    for y in range(h - 2, -1, -1):
        a, b = max(0, cut[y + 1] - 1), min(w, cut[y + 1] + 2)
        cut[y] = a + int(all_[y, a:b].argmin())
    return cut


def unlike(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    return ((a.astype(float) - b.astype(float)) ** 2).sum(-1)


def patchwork(painted: np.ndarray, pure: np.ndarray, wide: int, high: int, seed: int, block=(72, 44), lap=(18, 12), tries=260) -> np.ndarray:
    """pure 인 곳(한 가지 땅)에서 오린 조각으로 wide x high 를 채운다."""
    rng, (bw, bh), (lw, lh) = np.random.default_rng(seed), block, lap
    full = np.pad(np.cumsum(np.cumsum(pure.astype(int), 0), 1), ((1, 0), (1, 0)))
    H, W = pure.shape
    whole = full[bh:H + 1, bw:W + 1] - full[:H + 1 - bh, bw:W + 1] - full[bh:H + 1, :W + 1 - bw] + full[:H + 1 - bh, :W + 1 - bw] == bw * bh
    ys, xs = np.nonzero(whole)
    if len(ys) < 200:
        raise SystemExit(f"조각을 오릴 자리가 모자란다({len(ys)})")
    out, used = np.zeros((high + bh, wide + bw, 3), np.uint8), {}
    for j, y in enumerate(range(0, high, bh - lh)):
        for i, x in enumerate(range(0, wide, bw - lw)):
            pick, near = rng.integers(len(ys), size=tries), [used[k] for k in ((i - 1, j), (i, j - 1), (i - 1, j - 1), (i + 1, j - 1), (i - 2, j), (i, j - 2)) if k in used]
            far = np.array([all(abs(xs[p] - a) + abs(ys[p] - b) * 1.6 > 70 for a, b in near) for p in pick])
            pick = pick[far] if far.sum() > 20 else pick
            blocks = np.stack([painted[ys[p]:ys[p] + bh, xs[p]:xs[p] + bw] for p in pick])
            there, cost = out[y:y + bh, x:x + bw], np.zeros(len(pick))
            if i:
                cost += ((blocks[:, :, :lw].astype(int) - there[:, :lw].astype(int)) ** 2).sum((1, 2, 3))
            if j:
                cost += ((blocks[:, :lh].astype(int) - there[:lh].astype(int)) ** 2).sum((1, 2, 3))
            best = int(np.argsort(cost)[rng.integers(min(4, len(cost)))]) if i or j else 0
            new, keep = blocks[best], np.zeros((bh, bw), bool)                             # keep: 먼저 놓인 조각이 남는 자리
            if i:
                cut = seam(unlike(new[:, :lw], there[:, :lw]))
                keep[:, :lw] |= np.arange(lw)[None] < cut[:, None]
            if j:
                cut = seam(unlike(new[:lh], there[:lh]).T)
                keep[:lh] |= np.arange(lh)[:, None] < cut[None]
            out[y:y + bh, x:x + bw] = np.where(keep[..., None], there, new)
            used[i, j] = (int(xs[pick[best]]), int(ys[pick[best]]))
    return out[:high, :wide]


def bounce(count: int, first: int, last: int, start: int, way: int) -> np.ndarray:
    """first..last 사이를 오가며 count 개의 칸 번호."""
    out, at = np.zeros(count, int), start
    for k in range(count):
        out[k] = at
        if not first <= at + way <= last:
            way = -way
        at += way
    return out


def road(ground: np.ndarray, painted: np.ndarray, source: np.ndarray, middle, where: np.ndarray, centre, half: int, edge: int) -> np.ndarray:
    """그린 길을 새 길을 따라 놓는다(옆으로 가는 길: 세로줄마다 위아래로만 민다. 세로 길은 그림을 눕혀서 부른다).

    source: 새 줄마다 가져올 그림의 줄 번호, middle(줄) = 그림에서 길의 가운데, where: 새 줄 번호, centre(줄) = 새 길의 가운데,
    half: 길과 그 가장자리까지의 절반, edge: 바깥의 이만큼 안에서 이음매를 찾는다. 길이 놓인 자리를 돌려준다."""
    strip, there, rows = np.zeros((len(where), 2 * half, 3), np.uint8), np.zeros((len(where), 2 * half, 3), np.uint8), np.zeros((len(where), 2 * half), int)
    for k, (s, x) in enumerate(zip(source, where)):
        ys = np.clip(np.arange(-half, half) + round(middle(s)), 0, painted.shape[0] - 1)
        rows[k] = np.clip(np.arange(-half, half) + round(centre(x)), 0, ground.shape[0] - 1)
        strip[k], there[k] = painted[ys, s], ground[rows[k], x]
    cost, on = unlike(strip, there), np.ones((len(where), 2 * half), bool)
    a, b = seam(cost[:, :edge]), seam(cost[:, -edge:])
    spots = np.arange(2 * half)[None]
    on &= (spots >= a[:, None]) & (spots < 2 * half - edge + b[:, None])
    lies = np.zeros(ground.shape[:2], bool)
    for k, x in enumerate(where):
        ground[rows[k][on[k]], x] = strip[k][on[k]]
        lies[rows[k][on[k]], x] = True
    return lies


def beside(painted: np.ndarray, start: np.ndarray, count: int, lap: int, lift: int, left: bool, skip: int = 60) -> tuple[np.ndarray, int]:
    """start(높이 x lap)의 왼쪽(오른쪽)에 이어질 그림 count 줄을 painted 에서 찾는다. 겹치는 lap 줄이 가장 닮은 자리를 고르고 이음매로 자른다."""
    high, best = start.shape[0], None
    for x in range(skip, painted.shape[1] - count - lap - skip):
        for up in range(-lift, lift + 1, 2):
            rows = np.clip(np.arange(high) + up, 0, painted.shape[0] - 1)
            part = painted[rows][:, x + count:x + count + lap] if left else painted[rows][:, x:x + lap]
            far = unlike(part, start).mean()
            if best is None or far < best[0]:
                best = (far, x, up)
    _, x, up = best
    rows = np.clip(np.arange(high) + up, 0, painted.shape[0] - 1)
    piece = painted[rows][:, x:x + count + lap].copy()
    mine = piece[:, count:] if left else piece[:, :lap]
    cut = seam(unlike(mine, start))
    old = (np.arange(lap)[None] >= cut[:, None]) if left else (np.arange(lap)[None] < cut[:, None])
    mine[old] = start[old]
    return piece[max(0, -up):high - max(0, up)], max(0, -up)                                # 그림 밖에서 온 줄은 뺀다


def over(ground: np.ndarray, core: np.ndarray, x0: int, y0: int, rim: int, sides: str) -> None:
    """그린 땅(core)을 제자리에 얹고, 고른 쪽(l r t b)의 가장자리 rim 안에서 이음매를 찾는다."""
    h, w = core.shape[:2]
    there, on = ground[y0:y0 + h, x0:x0 + w], np.ones((h, w), bool)
    if "l" in sides:
        on &= np.arange(w)[None] >= seam(unlike(core[:, :rim], there[:, :rim]))[:, None]
    if "r" in sides:
        on &= np.arange(w)[None] < w - rim + seam(unlike(core[:, -rim:], there[:, -rim:]))[:, None]
    if "t" in sides:
        on &= np.arange(h)[:, None] >= seam(unlike(core[:rim], there[:rim]).T)[None]
    if "b" in sides:
        on &= np.arange(h)[:, None] < h - rim + seam(unlike(core[-rim:], there[-rim:]).T)[None]
    ground[y0:y0 + h, x0:x0 + w] = np.where(on[..., None], core, there)
