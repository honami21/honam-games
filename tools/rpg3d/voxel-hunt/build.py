"""python build.py → rpg3d/voxel/hunt/pack.bin (모든 모형을 한 파일로)
python build.py --people 폴더 → 사람만 담은 people.bin,  python build.py house pine 폴더 → 고른 물건만 담은 people.bin (보면서 고칠 때)"""
import hashlib, os, pickle, sys, tempfile, time
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
from multiprocessing import Pool
import numpy as np
import people, vox
from vox import Pack, mesh
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../../rpg3d/voxel/hunt/pack.bin'); ONLY = '--people' in sys.argv; FAST = '--fast' in sys.argv          # --fast: 멀리용을 빼고 그늘도 대강(모양을 보며 고칠 때)
if FAST: vox.RAYS = vox.RAYS[:12]

def tint(v, t):
    if t: v.finish(); v.c = np.clip(v.c * np.array(t, np.float32), 0, 255)
    return v
def person(who): return [(who + '.' + n, mesh(tint(v, people.TINT.get(who)), ease=getattr(v, 'ease', 1)), people.U) for n, v in getattr(people, who)().items()]
def small(v, t):
    h = tint(v, t).half()
    if hasattr(v, 'small'): v.small(h, np.array(t or 1.))
    return h
def crowd(who): return [(who + '_far.' + n, mesh(small(v, people.TINT.get(who)), ease=getattr(v, 'ease', 1)), people.U * 2) for n, v in getattr(people, who)().items()]
def thing(n, src='things'):
    M = __import__(src); f, u = M.ALL[n]; v = tint(f(), M.TINT.get(n)); look = dict(floor=n not in getattr(M, 'HIGH', ()), ease=M.EASE.get(n, 0), ao=M.SHADY.get(n, .85)); out = [(n, mesh(v, **look), u)]
    for tail in ('_far', '_low')[:0 if FAST else M.FAR.get(n, 0)]: v = getattr(v, 'far', None) or v.half(); u *= 2; out.append((n + tail, mesh(v, **look), u))
    return out
def town(n): return thing(n, 'town')
def yard(n): return thing(n, 'yard')
def run(job):
    """고치지 않은 파일의 모형은 지난번에 빚어 둔 것을 쓴다(임시 폴더)"""
    f, a = job; src = b''.join(open(os.path.join(HERE, n), 'rb').read() for n in ('vox.py', 'pic.py', *dict(thing=['things.py'], town=['things.py', 'craft.py', 'town.py'], yard=['things.py', 'craft.py', 'yard.py']).get(f, ['people.py']))); at = os.path.join(tempfile.gettempdir(), 'voxel-hunt'); os.makedirs(at, exist_ok=True)
    keep = os.path.join(at, f'{f}-{a}-{"fast-" * FAST}{hashlib.sha1(src).hexdigest()[:12]}.pkl')
    if os.path.exists(keep): return pickle.load(open(keep, 'rb'))
    made = globals()[f](a); pickle.dump(made, open(keep + '.part', 'wb')); os.replace(keep + '.part', keep); return made

if __name__ == '__main__':
    t = time.time(); jobs = [('person', 'hero'), ('person', 'goblin'), ('crowd', 'goblin')]
    if not ONLY:
        import things, town as T, yard as Y; pick = [('thing' if a in things.ALL else 'town' if a in T.ALL else 'yard', a) for a in sys.argv[1:] if a in things.ALL or a in T.ALL or a in Y.ALL]; jobs = pick or jobs + [('thing', n) for n in things.ALL]; ONLY = bool(pick)
    K = Pack()
    with Pool(max(2, os.cpu_count() or 2)) as pool: made = pool.map(run, jobs, chunksize=1)
    for (f, a), parts in zip(jobs, made): print(a if f in ('thing', 'town', 'yard') else f'{a}({f})', ' '.join(str(K.add(*p)) for p in parts), end=' | ')
    if not ONLY: import land; land.add(K)
    if ONLY: OUT = os.path.join(sys.argv[-1] if os.path.isdir(sys.argv[-1]) else HERE, 'people.bin')
    print('\n', K.save(OUT) / 1e6, 'MB,', os.path.getsize(OUT) / 1e6, 'MB packed,', sum(h.get('n', 0) for h in K.head.values()), 'rects', K.base, 'cells', round(time.time() - t), 's')
