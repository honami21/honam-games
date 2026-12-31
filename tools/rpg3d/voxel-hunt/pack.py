"""빚은 모형들을 한 파일로 묶는다(읽는 쪽은 rpg3d/voxel/hunt/lib.js 의 readPack)"""
import gzip, json, os, struct
import numpy as np

TAN = np.array([[1, 2], [2, 1], [2, 0], [0, 2], [0, 1], [1, 0]]); FACE = np.array([0, 0, 1, 1, 2, 2]); SIGN = np.array([1, -1, 1, -1, 1, -1])          # 면의 방향마다 옆 둘(A, B)과 앞
class Pack:
    """모든 모형을 한 파일로: 머리(JSON), 네모 목록, 그리고 모든 칸의 값. 잘 눌리도록 같은 것끼리 모으고, 앞 칸과의 차이로 적는다(읽는 쪽은 lib.js 의 readPack)"""
    def __init__(s): s.head = {'v': 2}; s.body = []; s.at = 0; s.cells = []; s.rects = []; s.pal = []; s.base = s.many = s.cols = 0
    def add(s, name, made, u):
        r, c = made; key = (c[:, 0].astype(int) << 16) | (c[:, 1].astype(int) << 8) | c[:, 2]; P, idx = np.unique(key, return_inverse=True)
        if len(P) > 256:                            # 멀리용은 색이 섞여 가짓수가 많다: 256 가지로 줄인다
            from PIL import Image; im = Image.fromarray(c[None, :, :3].copy()).quantize(256, dither=0); idx = np.asarray(im)[0].astype(int); pal = np.array(im.getpalette()[:768], np.uint8).reshape(-1, 3); used, idx = np.unique(idx, return_inverse=True); pal = pal[used]
        else: pal = np.stack([P >> 16, P >> 8 & 255, P & 255], 1).astype(np.uint8)
        o = np.argsort(pal @ np.array([3, 6, 1])); back = np.empty(len(o), int); back[o] = np.arange(len(o)); s.pal.append(pal[o]); k = np.repeat(r['k'], r['w'].astype(int) * r['h'])
        q = np.round(c[:, 4:8] / 255. * 16).astype(np.int16); nx = lambda a: np.concatenate([a[1:], a[:1] * 0]); g = c[:, 8:11] / 255. * 2 - 1; g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-6; i = np.arange(len(c)); A, B = (np.clip(np.round(g[i, TAN[k, j]] * 7), -7, 7).astype(int) + 7 for j in (0, 1)); neg = g[i, FACE[k]] * SIGN[k] < 0
        s.cells.append(np.stack([back[idx], c[:, 3], c[:, 11], q[:, 0] | neg.astype(int) << 7, (q[:, 1] - nx(q[:, 0])) & 255, (q[:, 3] - q[:, 0]) & 255, (q[:, 2] - nx(q[:, 3])) & 255, A * 15 + B]).astype(np.uint8)); s.rects.append(r)
        s.head[name] = dict(u=u, n=len(r), at=s.many, base=s.base, cells=len(c), pal=s.cols, cols=len(pal)); s.base += len(c); s.many += len(r); s.cols += len(pal); return len(r)
    def raw(s, name, arr, **more): b = arr.tobytes(); s.head[name] = dict(at=s.at, bytes=len(b), **more); b += b'\0' * (-len(b) % 4); s.body.append(b); s.at += len(b)
    def save(s, path, level=6):
        R = np.concatenate(s.rects); d = np.stack([np.diff(R['p'][:, i].astype(np.int32), prepend=0) for i in range(3)]) & 65535; s.raw('rects', np.concatenate([(d & 255).astype(np.uint8).ravel(), (d >> 8).astype(np.uint8).ravel(), R['k'], R['w'], R['h']]), count=len(R)); s.raw('pal', np.concatenate(s.pal)); s.raw('cells', np.concatenate(s.cells, 1), count=s.base)
        j = json.dumps(s.head, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4); data = struct.pack('<I', len(j)) + j + b''.join(s.body); open(path + '.part', 'wb').write(gzip.compress(data, level, mtime=0)); os.replace(path + '.part', path); return len(data)
