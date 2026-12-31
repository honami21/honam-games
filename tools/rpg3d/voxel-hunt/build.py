"""python build.py → rpg3d/voxel/hunt/pack.bin (모든 모형을 한 파일로)
python build.py --people 폴더 → 사람만 담은 people.bin,  python build.py house pine 폴더 → 고른 물건만 담은 people.bin (보면서 고칠 때)"""
import os, sys, time
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
from multiprocessing import Pool
import people
from vox import Pack, mesh
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../../rpg3d/voxel/hunt/pack.bin'); ONLY = '--people' in sys.argv

def person(who): return [(who + '.' + n, mesh(v, ease=True), people.U) for n, v in getattr(people, who)().items()]
def crowd(who): return [(who + '_far.' + n, mesh(v.half(), ease=True), people.U * 2) for n, v in getattr(people, who)().items()]
def thing(n):
    import things
    f, u = things.ALL[n]; v = f(); out = [(n, mesh(v, floor=True), u)]
    for tail in ('_far', '_low')[:things.FAR.get(n, 0)]: v = v.half(); u *= 2; out.append((n + tail, mesh(v, floor=True), u))
    return out
def run(job): f, a = job; return globals()[f](a)

if __name__ == '__main__':
    t = time.time(); jobs = [('person', 'hero'), ('person', 'goblin'), ('crowd', 'goblin')]
    if not ONLY:
        import things; pick = [a for a in sys.argv[1:] if a in things.ALL]; jobs = [('thing', n) for n in pick] if pick else jobs + [('thing', n) for n in things.ALL]; ONLY = bool(pick)
    K = Pack()
    with Pool(max(2, os.cpu_count() or 2)) as pool: made = pool.map(run, jobs, chunksize=1)
    for (f, a), parts in zip(jobs, made): print(a if f == 'thing' else f'{a}({f})', ' '.join(str(K.add(*p)) for p in parts), end=' | ')
    if not ONLY: import land; land.add(K)
    if ONLY: OUT = os.path.join(sys.argv[-1] if os.path.isdir(sys.argv[-1]) else HERE, 'people.bin')
    print('\n', K.save(OUT) / 1e6, 'MB,', os.path.getsize(OUT) / 1e6, 'MB packed,', sum(h.get('n', 0) for h in K.head.values()), 'rects', K.base, 'cells', round(time.time() - t), 's')
