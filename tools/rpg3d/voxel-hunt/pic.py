"""레퍼런스 크기표(sizes.png)에서 물건 그림을 도트 그대로 꺼낸다. 저장소가 공개라 그림은 넣지 않고 프로젝트 파일에서 읽는다."""
import os, numpy as np
from PIL import Image
from scipy import ndimage as nd
def stuff(env, path):
    """재료의 자리: 환경 변수, 저장소 뿌리의 재료/(내 컴퓨터에 받아 둔 판), 프로젝트 파일 차례로 찾는다"""
    own = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '재료', os.path.basename(path)); return os.environ.get(env) or (own if os.path.exists(own) else '/mnt/project-files/rpg-3d/dot/' + path)
REF = stuff('VOXEL_REF', 'reference/sizes.png')
BOX = dict(shed=(22, 114, 155, 241), house=(174, 65, 450, 241), pine=(468, 22, 578, 241), maple=(596, 40, 703, 241), persimmon=(722, 56, 832, 241), angry=(383, 319, 427, 425), gentle=(453, 331, 483, 425), sotdae=(509, 297, 542, 425), post=(568, 349, 596, 425), wall=(622, 387, 742, 425), pagoda=(768, 371, 832, 425),
    jars=(22, 489, 144, 553), jar_big=(165, 515, 199, 553), jar_small=(219, 526, 245, 553), jar_open=(266, 530, 284, 553), logs=(305, 521, 358, 553), mortar=(379, 511, 400, 553), basket=(420, 533, 445, 553), bucket=(466, 527, 485, 553), rock_a=(539, 502, 608, 553), pebbles=(629, 535, 667, 553), reed=(688, 518, 712, 553), bush=(733, 531, 759, 553), daisy=(779, 541, 796, 553), grass=(817, 540, 832, 553))
_ref = None
def pic(name, k=1):
    """그림 한 장: 색 [x, y, 3] (y 는 아래부터), 칠해진 칸 [x, y]. k=2 면 두 도트를 한 칸으로 줄인다"""
    global _ref
    if _ref is None: _ref = np.array(Image.open(REF).convert('RGB'))[1::3, 1::3].astype(np.float32)          # 도트 하나가 3점
    x0, y0, x1, y1 = BOX[name]; a = _ref[y0:y1, x0:x1][::-1].transpose(1, 0, 2); on = ~((a == [220, 207, 185]).all(-1) | (a == [208, 191, 163]).all(-1))
    if k > 1:
        w, h = -(-a.shape[0] // k), -(-a.shape[1] // k); A, O = np.zeros((w * k, h * k, 3), np.float32), np.zeros((w * k, h * k), np.float32); A[:a.shape[0], :a.shape[1]] = a * on[..., None]; O[:a.shape[0], :a.shape[1]] = on
        n = O.reshape(w, k, h, k).sum((1, 3)); a = A.reshape(w, k, h, k, 3).sum((1, 3)) / np.maximum(n, 1)[..., None]; on = n >= k * k * .5
    return a, on
def spread(a, on):
    """빈 칸을 가장 가까운 칠한 칸의 색으로 채운다: 모형이 그림보다 조금 커도 바탕색이 묻지 않는다"""
    i = nd.distance_transform_edt(~on, return_distances=False, return_indices=True); return a[i[0], i[1]]
def balls(on):
    """그림의 겉선을 부풀린다: 안에 꼭 맞는 공들을 채웠을 때 칸마다의 앞뒤 반 두께"""
    P = np.pad(on, 1); d = nd.distance_transform_edt(P); h = np.zeros(P.shape); ridge = P & (d >= nd.maximum_filter(d, 3) - .35)
    for i, j in np.argwhere(ridge):
        r = d[i, j] - .15; n = int(np.ceil(r)); a, b = max(0, i - n), max(0, j - n); s = (slice(a, i + n + 1), slice(b, j + n + 1)); x, y = np.ogrid[a:min(P.shape[0], i + n + 1), b:min(P.shape[1], j + n + 1)]; h[s] = np.maximum(h[s], np.sqrt(np.maximum(0, r * r - (x - i) ** 2 - (y - j) ** 2)))
    return np.where(on, np.maximum(h[1:-1, 1:-1], .5), 0)

def art(name):
    """마을 재료 묶음(work.zip)의 투명한 그림 한 장: [색 (x, 땅에서부터 y, 3), 그림이 있는 자리]"""
    import zipfile, io; from PIL import Image
    z = zipfile.ZipFile(stuff('VOXEL_ART', 'village/work.zip')); a = np.asarray(Image.open(io.BytesIO(z.read(f'things/{name}.png'))).convert('RGBA'))[::-1].transpose(1, 0, 2); return a[..., :3].astype(np.float32), a[..., 3] > 127

def stand(d):
    """도트 검사가 서 있는 그림(d: s n e w 쪽을 본 모습): [색 (가로, 땅에서부터 높이, 3), 그림이 있는 자리]. 눈높이를 맞춰 네 방향의 높이가 같다"""
    import zipfile, io
    z = zipfile.ZipFile(stuff('VOXEL_HERO', 'step2/figures.zip')); a = np.asarray(Image.open(io.BytesIO(z.read(f'figures/hero/frames/stand_{d}_0.png'))).convert('RGBA'))[:94 if d == 'n' else 95][::-1].transpose(1, 0, 2); return a[..., :3].astype(np.float32), a[..., 3] > 127

def goblin(d):
    """도트 도깨비가 서 있는 그림(d: s n e 쪽을 본 모습): [색 (가로, 땅에서부터 높이, 3), 그림이 있는 자리]"""
    import zipfile, io
    z = zipfile.ZipFile(stuff('VOXEL_ART', 'village/work.zip')); a = np.asarray(Image.open(io.BytesIO(z.read(f'figures/goblin/frames/stand_{d}_0.png'))).convert('RGBA'))[:73][::-1].transpose(1, 0, 2); return a[..., :3].astype(np.float32), a[..., 3] > 127
