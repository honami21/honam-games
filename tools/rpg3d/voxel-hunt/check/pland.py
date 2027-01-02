"""깊은 대숲의 평면도: python3 pland.py 나올.png"""
import sys, time; sys.path.insert(0, '/home/user/honam-games/tools/rpg3d/voxel-hunt'); import numpy as np, deep as B; from PIL import Image, ImageDraw
t = time.time(); B.place(); X, Z, h, walk, field, wall, d, w, q, e, cane, leaf = B.ground(); print('ground', round(time.time() - t, 1), 's'); K = 1
im = np.zeros((*h.shape, 3)); g = np.clip((h + 1.6) / 5.5, 0, 1)[..., None]; im[:] = np.array([60, 84, 52]) * (.5 + .9 * g); im[d < 0] = np.array([176, 146, 104]) * (.65 + .6 * g[d < 0]); im[leaf < -1.1] = (im * [.8, 1.2, .8])[leaf < -1.1]; im[w < 0] = [70, 120, 160]; im[wall < 0] = im[wall < 0] * .42; c = np.abs(h / .5 - np.round(h / .5)) < .06; im[c & (wall > 0)] *= .82
I = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8).transpose(1, 0, 2)); D = ImageDraw.Draw(I); P = lambda x, z: ((x - B.X0) / B.C, (z - B.Z0) / B.C)
COL = dict(cane=(120, 220, 110), thicket=(60, 110, 60), rock=(190, 190, 190), cliff=(230, 230, 230), maple=(240, 90, 60))
for n, v in B.S.items():
    k = n.split('_')[0]
    for a in v:
        if k in ('crown', 'hill', 'arch') or n.startswith('crown'): continue
        r = dict(cane=12, thicket=26, rock=7, cliff=30, maple=9).get(k, 6); x, y = P(a[0], a[1]); D.ellipse((x - r, y - r, x + r, y + r), outline=COL.get(k, (255, 220, 90)), width=2); k in COL or D.text((x + 7, y - 6), n, fill=(255, 240, 170))
for x, z, r, n in B.NEST: a, b = P(x, z); D.ellipse((a - r * 10, b - r * 10, a + r * 10, b + r * 10), outline=(150, 255, 150)); D.text((a - 4, b - 5), str(n), fill=(150, 255, 150))
for x, z, f, g in B.ranks(): a, b = P(x, z); D.ellipse((a - 5, b - 5, a + 5, b + 5), fill=(230, 240, 250) if wall[int((x - B.X0) / B.C), int((z - B.Z0) / B.C)] > .45 else (255, 40, 40)); D.line((a, b, a + 12 * np.sin(f), b + 12 * np.cos(f)), fill=(255, 255, 255), width=2)
for a, b, _, _, dx, dz in B.FALLS: x, y = P(a, b); D.line((x - dz * 16, y + dx * 16, x + dz * 16, y - dx * 16), fill=(255, 255, 255), width=3)
open_ = (wall > 0); from scipy import ndimage as nd; lab, n = nd.label(open_); s = nd.sum(open_, lab, range(1, n + 1)); i0 = lab[int((B.START['x'] - B.X0) / B.C), int((B.START['z'] - B.Z0) / B.C)]; print('걸을 수 있는 넓이', round(s[i0 - 1] * .01), 'm2, 끊긴 조각', [round(v * .01, 1) for j, v in enumerate(s) if j != i0 - 1 and v > 30]); print('falls', B.FALLS); print({k: len(v) for k, v in B.S.items()}); I.save(sys.argv[1]); print(round(time.time() - t, 1), 's')
