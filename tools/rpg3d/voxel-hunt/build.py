"""python build.py → rpg3d/voxel/hunt/pack.bin (모든 모형을 한 파일로)"""
import os, sys, people
from vox import Pack
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../rpg3d/voxel/hunt/pack.bin'); K = Pack(); U = .03
for n, v in people.hero().items(): K.add('hero.' + n, v, U)
for n, v in people.goblin().items(): K.add('goblin.' + n, v, U); K.add('goblin_far.' + n, v.half(), U * 2)
if '--people' not in sys.argv:
    import things, land; things.add(K); land.add(K)
print(K.save(OUT) / 1e6, 'MB,', os.path.getsize(OUT) / 1e6, 'MB packed,', sum(h.get('n', 0) for h in K.head.values()), 'faces')
