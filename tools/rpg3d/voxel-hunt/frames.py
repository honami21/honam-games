"""창 틀, 이름판, 단추, 칸을 복셀로 빚는다. python frames.py [낼 폴더 [이름 …]] → rpg3d/voxel/hunt/ui/*.png

집과 물건을 빚은 빛깔(craft.py)로 칸을 쌓고, 살짝 위에서 내려다본 모습으로 그린다. 칸 하나는 언제나 점 6개(화면에서는 3px)라서,
창이 커져도 칸은 커지지 않고 가운데 토막이 되풀이된다(CSS 의 border-image … repeat). 그래서 가운데 토막의 무늬는 P 칸마다 되풀이되어야 한다.
단추와 줄은 테두리 두께가 위아래 같아 보이도록 똑바로 앞에서 본 모습(k=0)이다."""
import os, sys
import numpy as np
from PIL import Image
from vox import hsh, rgb
from craft import TIMBER, IRON, BRASS, BOARD, RED

N, K = 6, .5                                                 # 칸 하나의 점 수, 윗면이 눌려 보이는 비율
TEAL = [0x12302f, 0x1a4543, 0x245c57, 0x33766d, 0x4b9385]; CREAM = [0xb79c78, 0xd6bd95, 0xeedab2, 0xfff0cf]
NIGHT = [0x17121a, 0x1b151e, 0x1f1822, 0x231b25]; INK = [0x120e16, 0x15111a, 0x18131d]; PAPER = [0xd9c49c, 0xe2cfa8, 0xeadab6, 0xf1e4c4]
SUN = np.array([-.46, .74, .62]); SUN /= np.linalg.norm(SUN)

class Kit:
    """칸 모형. x 오른쪽, y 위, z 앞"""
    def __init__(s, x, y, z, k=K):
        s.n = (x, y, z); s.k = k; s.on = np.zeros(s.n, bool); s.c = np.zeros(s.n + (3,), np.float32); s.X, s.Y, s.Z = np.meshgrid(*[np.arange(k) + .5 for k in s.n], indexing='ij')
    def box(s, x0, x1, y0, y1, z0, z1): return (s.X > x0) & (s.X < x1) & (s.Y > y0) & (s.Y < y1) & (s.Z > z0) & (s.Z < z1)
    def put(s, m, cols, t=.5):
        C = np.array([rgb(c) for c in cols], np.float32); t = np.broadcast_to(t, s.n)[m]; s.on |= m; s.c[m] = C[np.clip(np.floor(t * len(C)), 0, len(C) - 1).astype(int)]; return s
    def cut(s, m): s.on &= ~m; return s
    def grain(s, along, across, id=0., P=32., long=8.):
        """나뭇결: 켜마다 다른 빛깔이 길게 이어진다. P 칸마다 되풀이된다"""
        a = np.floor(((along - 16) % P) / long); b = np.floor(across); return .62 * hsh(b, id, 1.) + .38 * hsh(a, b, id)

def fine(cols, n=4):
    """빛깔 사이를 잘게 나눈다. 나뭇결이 점선처럼 튀지 않게"""
    a = [np.array([c >> 16, c >> 8 & 255, c & 255]) for c in cols]; out = [a[i] + (a[i + 1] - a[i]) * j / n for i in range(len(a) - 1) for j in range(n)] + [a[-1]]; return [int(c[0]) << 16 | int(c[1]) << 8 | int(c[2]) for c in out]

def draw(k):
    """살짝 위에서 본 모습. 뒤에서 앞으로 칸의 앞면과 윗면을 차례로 그린다. 모서리는 둥글게, 구석은 어둡게, 해는 왼쪽 위 앞에"""
    nx, ny, nz = k.n; kn = round(N * k.k); on = np.pad(k.on, 14); at = lambda x, y, z: on[np.clip(np.floor(x).astype(int) + 14, 0, nx + 27), np.clip(np.floor(y).astype(int) + 14, 0, ny + 27), np.clip(np.floor(z).astype(int) + 14, 0, nz + 27)]
    out = np.zeros((ny * N + nz * kn, nx * N, 4), np.float32); sub = (np.arange(N) + .5) / N; low = (np.arange(kn) + .5) / max(kn, 1); x = np.arange(nx)
    def shade(P, n, e):
        """P 자리(…,3), n 면의 방향, e 둥근 모서리로 기운 만큼(…,3)"""
        m = n + e; m = m / np.linalg.norm(m, axis=-1, keepdims=True); hit = np.zeros(P.shape[:-1], np.float32)
        for j in range(5):
            d = SUN + np.array([(j * .618 % 1 - .5) * .16, (j * .382 % 1 - .5) * .12, (j * .27 % 1 - .5) * .12]); q = np.zeros(P.shape[:-1], bool)
            for s in np.arange(.12, 13, .3): q |= at(*np.moveaxis(P + n * .03 + d * s, -1, 0))
            hit += q / 5
        near = np.zeros(P.shape[:-1], np.float32)
        for d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)):
            d = np.array(d, float)
            if abs(d @ n) > .5: continue
            for s, w in ((.25, .13), (.6, .11), (1.1, .07)): near += at(*np.moveaxis(P + n * .3 + d * s, -1, 0)) * w
        sun = np.clip(m @ SUN, 0, 1) * (1 - hit); sky = .5 + .5 * m[..., 1]; light = (np.array([1.02, .92, .80]) * (sun * .98)[..., None] + np.array([.60, .60, .70]) * (.46 + .46 * sky)[..., None]) * (1 - near)[..., None]; return light
    for z in range(nz):
        for y in range(ny):
            for face in ('front', 'top'):
                show = k.on[:, y, z] & ~(on[14:-14, y + 14, z + 15] if face == 'front' else on[14:-14, y + 15, z + 14])
                if not show.any() or face == 'top' and not kn: continue
                xs = x[show]; h = N if face == 'front' else kn; U = np.broadcast_to(sub[None, None, :], (len(xs), h, N)); V = np.broadcast_to((sub if face == 'front' else low)[None, :, None], U.shape); XX = xs[:, None, None] + U
                side = lambda dx, dy, dz: ~at(xs + dx + .5, np.full(len(xs), y + dy + .5), np.full(len(xs), z + dz + .5))[:, None, None]; r = .26; lean = lambda d, free: np.where(free, np.clip(1 - d / r, 0, 1), 0) * .95
                if face == 'front': P = np.stack([XX, y + V, np.full(U.shape, z + 1.)], -1); n = np.array([0., 0, 1]); E = np.stack([lean(1 - U, side(1, 0, 0)) - lean(U, side(-1, 0, 0)), lean(1 - V, side(0, 1, 0)) - lean(V, side(0, -1, 0)), np.zeros(U.shape)], -1); y0 = y * N + (nz - z - 1) * kn
                else: P = np.stack([XX, np.full(U.shape, y + 1.), z + 1 - V], -1); n = np.array([0., 1, 0]); E = np.stack([lean(1 - U, side(1, 0, 0)) - lean(U, side(-1, 0, 0)), np.zeros(U.shape), lean(V, side(0, 0, 1)) - lean(1 - V, side(0, 0, -1))], -1); y0 = (y + 1) * N + (nz - z - 1) * kn
                col = k.c[xs, y, z][:, None, None, :] * shade(P, n, E)
                for i, a in enumerate(xs): out[y0:y0 + h, a * N:(a + 1) * N, :3] = col[i]; out[y0:y0 + h, a * N:(a + 1) * N, 3] = 255
    out = out[::-1]; full = out[..., 3].any(1); return out[np.argmax(full):len(full) - np.argmax(full[::-1])]

# ---- 조각들. 가로 세로 깊이는 칸 수
def window(inside=NIGHT, wood=TIMBER):
    """창 틀: 기둥 둘과 위아래 들보. 들보 머리는 기둥 밖으로 나오고 단청을 칠했다. 모서리 16칸, 가운데 32칸"""
    k = Kit(64, 61, 6); G = k.grain; X, Y, Z = k.X, k.Y, k.Z
    m = k.box(3, 61, 2, 58, 0, 1); k.put(m, inside, .5 + .9 * (hsh(np.floor(((X - 16) % 32) / 4), np.floor(Y)) - .5) * (hsh(np.floor(Y), 3.) > .45))
    for x0 in (2, 58): k.put(k.box(x0, x0 + 4, 0, 61, 0, 4), wood, .22 + .5 * G(Y, X + x0, x0))          # 기둥
    for y0, y1, z in ((56, 61, 6), (0, 4, 6)): k.put(k.box(0, 64, y0, y1, 0, z), wood, .34 + .52 * G(X, Y + Z * 3, y0))          # 들보
    for s in (0, 1):                                         # 들보 머리의 단청: 끝에서부터 뇌록, 흰 금, 석간주, 흰 금
        u = X if not s else 64 - X; b = k.on & (Y > 56) & (Z > 1)
        for a, e, cols, t in ((0, 2, TEAL, .62), (2, 3, CREAM, .6), (3, 6, RED, .62), (6, 7, CREAM, .6), (7, 9, TEAL, .5)): k.put(b & (u > a) & (u < e), cols, t + .16 * (hsh(np.floor(X), np.floor(Y), np.floor(Z)) - .5))
        k.cut((u < 1) & ((Y > 60) | (Y < 1) | ((Y > 56) & (Y < 57)) | ((Y > 3) & (Y < 4))))
    return k
def notch(k, w, h):
    """네 귀를 한 칸씩 깎는다"""
    for x in (0, w):
        for y in (0, h): k.cut((np.abs(k.X - x) < 1) & (np.abs(k.Y - y) < 1))
    return k
def edge(k, w, h, n=1): return (k.X < n) | (k.X > w - n) | (k.Y < n) | (k.Y > h - n)
def rim(k, w, h, cols, P=8):
    """놋쇠 테: 위는 밝고 아래는 어둡다. 군데군데 한 칸씩 조금 다르다"""
    e = k.on & edge(k, w, h); k.put(e, cols, .5 + .2 * (k.Y > h - 1) - .2 * (k.Y < 1) - .2 * (hsh(np.floor(k.X) % P, np.floor(k.Y), 7.) > .8))
def plate():
    """이름판: 놋쇠 테를 두른 검은 널. 양 끝 6칸, 가운데 12칸"""
    w, h = 24, 14; k = Kit(w, h, 3, 0); X, Y, Z = k.X, k.Y, k.Z; k.put(k.box(0, w, 0, h, 0, 2), INK, hsh(np.floor(((X - 6) % 12) / 3), np.floor(Y))); k.put(edge(k, w, h), INK, .5); rim(k, w, h, BRASS, P=12)
    for x in (4, 20): k.put((np.abs(X - x) < 1) & (np.abs(Y - 7) < 1) & (Z < 3), BRASS, .5 + .22 * (Y > 7) - .1 * (X > x))
    return notch(k, w, h)
def button(cols=RED, brass=BRASS, lo=.44, hi=.22):
    """단추: 네 귀를 한 칸씩 깎은 나무패. 모서리 4칸, 가운데 32칸"""
    w, h = 40, 12; k = Kit(w, h, 2, 0); X, Y = k.X, k.Y; k.put(k.box(0, w, 0, h, 0, 1), fine(cols), lo + hi * (.6 * hsh(np.floor(Y), 1.) + .4 * hsh(np.floor(((X - 4 + 5 * np.floor(Y)) % 32) / 8), np.floor(Y))) + (0 if brass else .16 * (Y > h - 1) - .12 * (Y < 1)))
    if brass: k.put(edge(k, w, h), INK, .5); rim(k, w, h, brass)
    return notch(k, w, h)
def row(cols=(0x1f181c, 0x2a2024, 0x2f2428, 0x35292c, 0x3b2e30, 0x4a3a3a)):
    """물건 줄: 바닥보다 조금 밝은 널 한 장. 모서리 4칸, 가운데 32칸"""
    w, h = 40, 16; k = Kit(w, h, 1, 0); X, Y = k.X, k.Y; k.put(k.box(0, w, 0, h, 0, 1), fine(cols), np.where(Y > h - 1, .9, np.where(Y < 1, .05, .17 + .64 * (.62 * hsh(np.floor(Y), 5.) + .38 * hsh(np.floor(((X - 4 + 5 * np.floor(Y)) % 32) / 8), np.floor(Y)))))); return notch(k, w, h)
def tray(wood=TIMBER):
    """화면 위에 바로 놓이는 상자: 나무 테에 어두운 속. 보이는 테는 네 쪽 모두 3칸. 모서리 5칸, 가운데 16칸"""
    w, h = 26, 24; k = Kit(w, h, 3); X, Y, Z = k.X, k.Y, k.Z; k.put(k.box(1, w - 1, 1, h - 1, 0, 1), INK, hsh(np.floor(((X - 5) % 16) / 4), np.floor(Y)) * .99); up = (X < 3) | (X > w - 3); m = (Z > 1) & (up | (Y < 2) | (Y > h - 2)); k.put(m, wood, .36 + .46 * np.where(up, k.grain(Y + 11, X, 2., 16., 4.), k.grain(X + 11, Y + Z, 4., 16., 4.))); return notch(k, w, h)
def slot(wood=TIMBER):
    """물건 칸: 얇은 나무 테에 움푹 들어간 속. 보이는 테는 네 쪽 모두 2칸. 20칸"""
    w, h = 20, 19; k = Kit(w, h, 3); X, Y, Z = k.X, k.Y, k.Z; k.put(k.box(1, w - 1, 1, h - 1, 0, 1), INK, .5 + .5 * (hsh(np.floor(X / 2), np.floor(Y / 2)) - .5)); up = (X < 2) | (X > w - 2); m = (Z > 1) & (up | (Y < 1) | (Y > h - 1)); k.put(m, wood, .30 + .46 * np.where(up, k.grain(Y, X, 2., 32., 5.), k.grain(X, Y + Z, 4., 32., 5.)))
    k.put(m & (np.minimum(X, w - X) < 2) & (np.minimum(Y, h - Y) < 2), BRASS, .42); return notch(k, w, h)
def mark(what, cols=RED, brass=BRASS, ink=CREAM):
    """작은 네모 단추: 닫기, 더하기"""
    w = 11 if what == 'x' else 10; k = Kit(w, w, 2, 0); X, Y = k.X, k.Y; k.put(k.box(0, w, 0, w, 0, 1), cols, .42 + .30 * hsh(np.floor(Y), 1.)); k.put(edge(k, w, w), INK, .5); rim(k, w, w, brass); k.cut(k.Z > 1)
    u, v = np.abs(X - w / 2), np.abs(Y - w / 2); m = dict(x=((np.abs(u - v) < .5) | (np.abs(v - u - 1) < .5)) & (v < 3.5), plus=(np.minimum(u, v) < 1) & (np.maximum(u, v) < 3))[what]; k.put(m & (k.Z < 1), ink, .8); return notch(k, w, w)
def paper():
    """말풍선: 네 귀를 깎은 한지. 모서리 4칸, 가운데 16칸"""
    k = Kit(24, 16, 1, 0); X, Y = k.X, k.Y; k.put(k.box(0, 24, 0, 16, 0, 1), PAPER, .78 + .3 * (hsh(np.floor(((X - 4) % 16) / 4), np.floor(Y)) - .5)); k.put(k.on & (Y < 1), PAPER, .1)
    for x in (0, 24):
        for y in (0, 16): k.cut((np.abs(X - x) < 1) & (np.abs(Y - y) < 1) | (np.abs(X - x) < 2) & (np.abs(Y - y) < 1) | (np.abs(X - x) < 1) & (np.abs(Y - y) < 2))
    return k
def wheel():
    """휴대폰의 둥근 공격 단추: 나무 테를 두른 둥근 통. 30칸"""
    k = Kit(30, 29, 3); X, Y, Z = k.X, k.Y, k.Z; d = np.hypot(X - 15, Y - 14.5); a = np.arctan2(Y - 14.5, X - 15); k.put((d < 14.4) & (Z < 1), INK, .5); k.put((d < 14.6) & (d > 11.8), TIMBER, .34 + .44 * hsh(np.floor(a / 6.2832 * 16 + 20), np.floor(d))); k.put((d < 14.6) & (d > 11.8) & (np.minimum(np.abs(X - 15), np.abs(Y - 14.5)) < 1.6), BRASS, .5); return k
def knob():
    """휴대폰에서 손가락을 따라다니는 손잡이. 17칸"""
    k = Kit(17, 17, 2, 0); X, Y, Z = k.X, k.Y, k.Z; d = np.hypot(X - 8.5, Y - 8.5); k.put((d < 8.7) & (Z < 1), TIMBER, .5 + .3 * hsh(np.floor(X / 3), np.floor(Y)) * (d < 7.2)); k.put((d < 8.7) & (d > 6.9), BRASS, .5 + .2 * (Y > 12) - .2 * (Y < 5)); return k
HUE = dict(off=None, gold=[0x54300c, 0x9a5f16, 0xe8a530, 0xffe08a], blue=[0x10305e, 0x1f57ac, 0x4c9cff, 0xb8e0ff], red=[0x5a0f18, 0xa11e28, 0xff5646, 0xffb6a0], violet=[0x331764, 0x6430bc, 0xa873ff, 0xe2caff])
SLATE = [0x1b1d31, 0x252a43, 0x31385a, 0x3f476b, 0x525a7e]
def lamp(w=18, hue='off'):
    """스킬트리의 마디: 기와 얹은 네모 등롱. w 는 몸통의 칸 수, hue 는 켜진 불빛. 속은 어둡게 두어 그림이 잘 보이고, 불빛은 테 안쪽에서 번진다. 그림은 (w+2) x (w+5)칸"""
    k = Kit(w + 2, w + 5, 5, 0); X, Y, Z = k.X, k.Y, k.Z; H = HUE[hue]; x, y = X - 1, Y - 1; d = np.minimum(np.minimum(x, w - x), np.minimum(y, w - y)); body = (d > 0); n = hsh(np.floor(X), np.floor(Y), w)
    k.put(body & (Z < 1), INK, n)
    if H:
        mix = lambda t: [int(sum(int(round(((H[1] >> q) & 255) * t + ((INK[1] >> q) & 255) * (1 - t))) << q for q in (16, 8, 0)))]
        for a, t in ((3, .62), (4, .38), (5, .20), (6, .09)): k.put(body & (Z < 1) & (d > a - 1) & (d < a + .01 + .4 * (n > .5)), mix(t), .5)
    k.put(body & (d < 1) & (Z < 3), TIMBER, .26 + .34 * np.where((x < 1) | (x > w - 1), k.grain(Y, X, 3., 32., 5.), k.grain(X, Y, 5., 32., 5.))); k.put(body & (d > 1) & (d < 2) & (Z < 2), H[2:] if H else TIMBER, (.30 + .5 * (y > w / 2)) if H else .02 + .16 * n)
    k.put(body & (Z < 4) & (np.minimum(x, w - x) < 2) & (np.minimum(y, w - y) < 2), BRASS, .62 if H else .22)          # 네 귀의 놋쇠
    k.put((Y > w + 1) & (Y < w + 2) & (Z < 5), SLATE, .30 + .5 * (np.floor(X) % 2) * (1 if H else .7)); k.put((Y > w + 2) & (Y < w + 3) & (X > 2) & (X < w) & (Z < 4), SLATE, .55 + .3 * (np.floor(X) % 2) * (1 if H else .5)); k.put((Y > w + 3) & (np.abs(X - w / 2 - 1) < 2.5) & (Y < w + 4) & (Z < 4), SLATE, .9 if H else .7); k.put((Y > w + 4) & (np.abs(X - w / 2 - 1) < 1.5) & (Z < 4), BRASS, .7 if H else .3); k.put((Y < 1) & (X > 2) & (X < w) & (Z < 3), TIMBER, .3); return k
LAMPS = [(26, 'gold'), (18, 'gold'), (16, 'blue'), (18, 'red'), (22, 'violet'), (22, 'gold'), (22, 'blue')]; LAMPS += [(w, 'off') for w in (16, 18, 22, 26)]
ALL = dict(paper=paper, wheel=wheel, knob=knob, win=window, plate=plate, btn=button, wood=lambda: button(BOARD, None, .16, .20), row=row, tray=tray, slot=slot, x=lambda: mark('x'), plus=lambda: mark('plus', BRASS, TIMBER, [0x2b1a18]), **{f'lamp-{w}-{h}': (lambda w=w, h=h: lamp(w, h)) for w, h in LAMPS})
if __name__ == '__main__':
    to = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../rpg3d/voxel/hunt/ui'); os.makedirs(to, exist_ok=True)
    for n, f in ALL.items():
        if sys.argv[2:] and not any(n.startswith(q) for q in sys.argv[2:]): continue
        a = np.clip(draw(f()), 0, 255).round().astype(np.uint8); im = Image.fromarray(a, 'RGBA'); p = os.path.join(to, n + '.png'); im.save(p, optimize=True); print(n, im.size, [round(v / N, 2) for v in im.size], os.path.getsize(p))
