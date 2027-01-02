"""python build.py → rpg3d/voxel/hunt/pack.bin (주인공과, 사냥터들이 함께 쓰는 나무, 바위, 풀, 집)
python build.py --village → rpg3d/voxel/village/pack.bin (마을)
python build.py --field → rpg3d/voxel/field/pack.bin (첫 사냥터 "마을 앞 들판". 페이지는 hunt/pack.bin 과 함께 읽는다)
python build.py --paddy → rpg3d/voxel/paddy/pack.bin (둘째 사냥터 "허수아비 논밭")
python build.py --trial → rpg3d/voxel/trial/pack.bin (승급 시험장 "장승고개")
python build.py --canes → rpg3d/voxel/hunt/canes.bin (2장의 풀과 나무: 왕대, 굴길, 이끼 바위, 벼랑. 대숲마을과 대나무 골, 깊은 대숲이 함께 읽는다)
python build.py --daesup → rpg3d/voxel/daesup/pack.bin (2장의 마을 "대숲마을")
python build.py --folk → rpg3d/voxel/village/folk.bin (마을 사람. 따로 두어, 사람을 고칠 때 큰 마을 묶음을 다시 올리지 않는다)
python build.py --bamfolk → rpg3d/voxel/daesup/folk.bin (대숲마을 사람)
python build.py --five → rpg3d/voxel/village/five.bin (다섯 도깨비불의 항아리와, 불이 돌아오면 살아나는 것들)
python build.py --loot → rpg3d/voxel/hunt/loot.bin (떨어지는 엽전과 물건. 사냥하는 곳마다 함께 읽는다)
python build.py --arms → rpg3d/voxel/hunt/arms.bin (스킬에 나오는 물건. 스킬을 쓰는 곳마다 함께 읽는다)
python build.py --gods → rpg3d/voxel/hunt/gods.bin (오방신. 스킬을 쓰는 곳마다 함께 읽는다)
python build.py --errand → rpg3d/voxel/hunt/quest.bin (퀘스트에 나오는 물건. 마을과 사냥터가 함께 읽는다)
python build.py --errand2 → rpg3d/voxel/hunt/quest2.bin (2장의 퀘스트에 나오는 물건과 어미 뿌리. 2장의 맵이 함께 읽는다)
python build.py --title → rpg3d/voxel/village/title.bin (첫 화면의 제목. 마을만 읽는다)
python build.py --archer → rpg3d/voxel/hunt/archer.bin (궁수의 몸과 활, 화살, 덫, 매. 궁수로 놀 때와 직업을 고를 때만 읽는다)
python build.py --mage → rpg3d/voxel/hunt/mage.bin (마법사의 몸과 지팡이, 얼음, 별똥, 혼불. 마법사로 놀 때와 직업을 고를 때만 읽는다)
python build.py --warrior → rpg3d/voxel/hunt/warrior.bin (전사의 몸과 검, 방패, 스킬에 나오는 것. 전사로 놀 때와 직업을 고를 때만 읽는다)
python build.py --people 폴더 → 사람만 담은 people.bin,  python build.py house pine 폴더 → 고른 물건만 담은 people.bin (보면서 고칠 때)"""
import hashlib, os, pickle, sys, tempfile, time
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
from multiprocessing import Pool
import numpy as np
import people, vox
from pack import Pack
from vox import mesh
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../../rpg3d/voxel/hunt/pack.bin'); ONLY = '--people' in sys.argv; VILLAGE = '--village' in sys.argv; FIELD = '--field' in sys.argv; PADDY = '--paddy' in sys.argv; TRIAL = '--trial' in sys.argv; DAESUP = '--daesup' in sys.argv; BAMBOO = '--bamboo' in sys.argv; DEEP = '--deep' in sys.argv; FAST = '--fast' in sys.argv          # --fast: 멀리용을 빼고 그늘도 대강(모양을 보며 고칠 때). --small: 끝까지 눌러 담기(20초쯤 더 걸린다. 올릴 때)
if FAST: vox.RAYS = vox.RAYS[:12]

def tint(v, t):
    if t: v.finish(); v.c = np.clip(v.c * np.array(t, np.float32), 0, 255)
    return v
def person(who): return [(who + '.' + n, mesh(v, ease=getattr(v, 'ease', 1)), people.U) for n, v in getattr(people, who)().items()]
def beast(who):
    """들판의 몬스터. 눈과 입 같은 얇은 조각은 줄이지 않는다"""
    import beasts as B, errand2, ghost, gloom, prowl, straw; B = next((M for M in (straw, gloom, prowl, ghost, errand2) if who in M.WHO), B); out = []
    for n, v in getattr(B, who)().items():
        thin = n in B.THIN; h = None if FAST or thin else v.half(); h = h.calm(4, 2) if h is not None and h.on.sum() > 30 else None; out.append((f'{who}.{n}', mesh(v, ease=getattr(v, 'ease', 1)), B.U)); out += [] if h is None else [(f'{who}_far.{n}', mesh(h, ease=1), B.U * 2)]
    return out
def folk(who):
    import folk as F; return [(who + '.' + n, mesh(v, ease=1), F.U) for n, v in getattr(F, who)().items()]
def bamfolk(who):
    import bamfolk as F; return [(who + '.' + n, mesh(v, ease=1), F.U) for n, v in getattr(F, who)().items()]
def thing(n, src='things'):
    M = __import__(src); f, u = M.ALL[n]; v = tint(f(), M.TINT.get(n)); getattr(M, 'cover', lambda v, n: None)(v, n); look = dict(floor=n not in getattr(M, 'HIGH', ()), ease=M.EASE.get(n, 0), ao=M.SHADY.get(n, .85)); out = [(n, mesh(v, **look), u)]
    for tail in ('_far', '_low', '_dim')[:0 if FAST else M.FAR.get(n, 0)]: v = getattr(v, 'far', None) or v.half(); u *= getattr(v, 'step', 2); out.append((n + tail, mesh(v, **look), u))
    return out
def shared():
    """사냥터들이 함께 쓰는 모형(things.py): 자리표에 나오는 것과, 저절로 심는 풀, 잎, 불꽃"""
    import meadow, paddy, things; need = meadow.names() | paddy.names() | {'pebbles', 'maple_leaf', 'pine_leaf'}; return [n for n in things.ALL if n in need or n.startswith(('grass_', 'reed_', 'daisy_', 'bush_', 'fire_'))]
def held(*packs):
    """이미 구워 둔 묶음에 들어 있는 모형. 묶음의 머리글에서 읽는다"""
    import gzip, json; out = set()
    for p in packs: b = gzip.decompress(open(os.path.join(HERE, '../../../rpg3d/voxel', p), 'rb').read()); out |= set(json.loads(b[4:4 + int.from_bytes(b[:4], 'little')]))
    return out
def town(n): return thing(n, 'town')
def yard(n): return thing(n, 'yard')
def wild(n): return thing(n, 'wild')
def crop(n): return thing(n, 'crop')
def five(n): return thing(n, 'five')
def arms(n): return thing(n, 'arms')
def errand(n): return thing(n, 'errand')
def errand2(n): return thing(n, 'errand2')
def title(n): return thing(n, 'title')
def guard(n): return thing(n, 'guard')
def canes(n): return thing(n, 'canes')
def works(n): return thing(n, 'works')
def revel(n): return thing(n, 'revel')
def tomb(n): return thing(n, 'tomb')
def archer(n):
    import archer as A; return thing(n, 'archer') if n in A.ALL else [(n + '.' + k, mesh(v, ease=getattr(v, 'ease', 1)), A.U) for k, v in A.archer().items()]
def mage(n):
    import mage as M; return thing(n, 'mage') if n in M.ALL else [(n + '.' + k, mesh(v, ease=getattr(v, 'ease', 1)), M.U) for k, v in M.mage().items()]
def warrior(n):
    import warrior as W; return thing(n, 'warrior') if n in W.ALL else [(n + '.' + k, mesh(v, ease=getattr(v, 'ease', 1)), W.U) for k, v in W.warrior().items()]
def gods(who): import gods as G; return [(who + '.' + n, mesh(v, ease=1), G.U) for n, v in getattr(G, who)().items()]
def loot(n):
    import loot as L; f, u = L.ALL[n]; return [('loot.' + n, mesh(f(), ease=1), u)]
def run(job):
    """고치지 않은 파일의 모형은 지난번에 빚어 둔 것을 쓴다(임시 폴더)"""
    f, a = job; src = b''.join(open(os.path.join(HERE, n), 'rb').read() for n in ('vox.py', 'pic.py', *dict(thing=['things.py'], town=['things.py', 'craft.py', 'town.py'], yard=['things.py', 'craft.py', 'yard.py'], wild=['things.py', 'craft.py', 'town.py', 'people.py', 'beasts.py', 'wild.py'], crop=['things.py', 'craft.py', 'town.py', 'people.py', 'beasts.py', 'wild.py', *(['straw.py'] if a in ('dummy', 'nutheap') else []), 'crop.py'], five=['things.py', 'craft.py', 'five.py'], arms=['things.py', 'craft.py', *(['town.py', 'people.py', 'beasts.py', 'wild.py', 'straw.py'] if a in ('raven', 'raven_wing', 'double') else []), 'arms.py'], gods=['people.py', 'beasts.py', 'gods.py'], errand=['things.py', 'craft.py', 'people.py', 'beasts.py', 'straw.py', 'errand.py'], errand2=['things.py', 'craft.py', 'yard.py', 'town.py', 'people.py', 'beasts.py', 'canes.py', 'works.py', 'prowl.py', 'errand.py', 'errand2.py'], folk=['people.py', 'folk.py'], bamfolk=['people.py', 'folk.py', 'bamfolk.py'], beast=['things.py', 'craft.py', 'yard.py', 'town.py', 'people.py', 'beasts.py', 'canes.py', 'works.py', 'prowl.py', 'errand.py', 'errand2.py'] if a == 'root' else ['people.py', 'beasts.py', 'gloom.py' if a in ('gloom', 'shade') else 'prowl.py' if a in ('shoot', 'tanuki', 'tanuki2') else 'straw.py', *(['prowl.py', 'ghost.py'] if a in ('bghost', 'broom', 'general') else [])], loot=['loot.py'], guard=['things.py', 'craft.py', 'people.py', 'beasts.py', 'guard.py'], canes=['things.py', 'craft.py', 'canes.py'], works=['things.py', 'craft.py', 'town.py', 'canes.py', *(['yard.py'] if a.startswith(('ledge', 'bsteps', 'gflag')) else []), 'works.py'], revel=['things.py', 'craft.py', 'yard.py', 'town.py', 'people.py', 'beasts.py', 'wild.py', 'crop.py', 'guard.py', 'canes.py', 'works.py', 'prowl.py', 'revel.py'], tomb=['things.py', 'craft.py', 'yard.py', 'town.py', 'people.py', 'beasts.py', 'wild.py', 'crop.py', 'guard.py', 'canes.py', 'works.py', 'prowl.py', 'revel.py', 'tomb.py'], archer=['things.py', 'craft.py', 'people.py', 'archer.py'], mage=['things.py', 'craft.py', 'people.py', 'mage.py'], warrior=['things.py', 'craft.py', 'people.py', 'warrior.py']).get(f, ['people.py']))); at = os.path.join(tempfile.gettempdir(), 'voxel-hunt'); os.makedirs(at, exist_ok=True)
    keep = os.path.join(at, f'{f}-{a}-{"fast-" * FAST}{hashlib.sha1(src).hexdigest()[:12]}.pkl')
    if os.path.exists(keep): return pickle.load(open(keep, 'rb'))
    made = globals()[f](a); pickle.dump(made, open(keep + '.part', 'wb')); os.replace(keep + '.part', keep); return made

if __name__ == '__main__':
    t = time.time(); jobs = [('person', 'hero')]
    if not ONLY:
        import things, town as T, yard as Y, folk as F, bamfolk as BF, beasts as B, ghost, prowl, straw, wild as W, crop as R, five as V, arms as AR, errand as Q, errand2 as Q2, gods as GD, gloom, guard as GU, canes as CN, works as WK, revel as RV, tomb as TB, archer as AC, mage as MG, warrior as WR; BEAST = B.WHO + straw.WHO + gloom.WHO + prowl.WHO + ghost.WHO + Q2.WHO; pick = [('thing' if a in things.ALL else 'town' if a in T.ALL else 'folk' if a in F.WHO else 'bamfolk' if a in BF.WHO else 'beast' if a in BEAST else 'wild' if a in W.ALL else 'crop' if a in R.ALL else 'five' if a in V.ALL else 'arms' if a in AR.ALL else 'errand' if a in Q.ALL else 'errand2' if a in Q2.ALL else 'gods' if a in GD.WHO else 'guard' if a in GU.ALL else 'canes' if a in CN.ALL else 'works' if a in WK.ALL else 'revel' if a in RV.ALL else 'tomb' if a in TB.ALL else 'archer' if a in AC.ALL or a == 'archer' else 'mage' if a in MG.ALL or a == 'mage' else 'warrior' if a in WR.ALL or a == 'warrior' else 'yard', a) for a in sys.argv[1:] if a in things.ALL or a in T.ALL or a in Y.ALL or a in F.WHO or a in BF.WHO or a in BEAST or a in W.ALL or a in R.ALL or a in V.ALL or a in AR.ALL or a in Q.ALL or a in Q2.ALL or a in GD.WHO or a in GU.ALL or a in CN.ALL or a in WK.ALL or a in RV.ALL or a in TB.ALL or a in AC.ALL or a == 'archer' or a in MG.ALL or a == 'mage' or a in WR.ALL or a == 'warrior']; jobs = ([('person', 'hero')] if 'hero' in sys.argv else []) + pick or jobs + [('thing', n) for n in shared()]; ONLY = bool(pick)
        if VILLAGE: import village; need = village.names(); jobs = [('person', 'hero')] + [(f, n) for f, M in (('town', T), ('yard', Y), ('thing', things)) for n in M.ALL if n in need]; OUT = os.path.join(HERE, '../../../rpg3d/voxel/village/pack.bin'); os.makedirs(os.path.dirname(OUT), exist_ok=True)
        if FIELD: import meadow; need = meadow.names(); jobs = [('beast', n) for n in B.WHO] + [(f, n) for f, M in (('yard', Y), ('wild', W)) for n in M.ALL if n in need]; OUT = os.path.join(HERE, '../../../rpg3d/voxel/field/pack.bin'); os.makedirs(os.path.dirname(OUT), exist_ok=True)          # 나머지 모형은 첫 묶음(hunt/pack.bin)의 것을 함께 쓴다
        if PADDY: import paddy; need = paddy.names(); jobs = [('beast', n) for n in straw.WHO] + [(f, n) for f, M in (('yard', Y), ('wild', W), ('crop', R)) for n in M.ALL if n in need]; OUT = os.path.join(HERE, '../../../rpg3d/voxel/paddy/pack.bin'); os.makedirs(os.path.dirname(OUT), exist_ok=True)
        if TRIAL: import trial; need = trial.names(); jobs = [('beast', n) for n in gloom.WHO] + [(f, n) for f, M in (('wild', W), ('five', V), ('guard', GU)) for n in M.ALL if n in need]; OUT = os.path.join(HERE, '../../../rpg3d/voxel/trial/pack.bin'); os.makedirs(os.path.dirname(OUT), exist_ok=True)
        if DAESUP: import daesup; need = daesup.names(); jobs = [('person', 'hero')] + [(f, n) for f, M in (('town', T), ('yard', Y), ('thing', things), ('works', WK)) for n in M.ALL if n in need]; OUT = os.path.join(HERE, '../../../rpg3d/voxel/daesup/pack.bin'); os.makedirs(os.path.dirname(OUT), exist_ok=True)
        if '--canes' in sys.argv: import daesup; need = daesup.names(); jobs = [('canes', n) for n in CN.ALL if n in need]; OUT = os.path.join(HERE, '../../../rpg3d/voxel/hunt/canes.bin')
        if '--loot' in sys.argv: import loot as L; jobs = [('loot', n) for n in L.ALL]; OUT = os.path.join(HERE, '../../../rpg3d/voxel/hunt/loot.bin')
        if '--five' in sys.argv: jobs = [('five', n) for n in V.ALL]; OUT = os.path.join(HERE, '../../../rpg3d/voxel/village/five.bin')
        if '--arms' in sys.argv: jobs = [('arms', n) for n in AR.ALL]; OUT = os.path.join(HERE, '../../../rpg3d/voxel/hunt/arms.bin')
        if '--gods' in sys.argv: jobs = [('gods', n) for n in GD.WHO]; OUT = os.path.join(HERE, '../../../rpg3d/voxel/hunt/gods.bin')
        if '--errand' in sys.argv: jobs = [('errand', n) for n in Q.ALL]; OUT = os.path.join(HERE, '../../../rpg3d/voxel/hunt/quest.bin')
        if '--errand2' in sys.argv: jobs = [('beast', n) for n in Q2.WHO] + [('folk', 'traveler')] + [('errand2', n) for n in Q2.ALL]; OUT = os.path.join(HERE, '../../../rpg3d/voxel/hunt/quest2.bin')
        if '--title' in sys.argv: import title as TT; jobs = [('title', n) for n in TT.ALL]; OUT = os.path.join(HERE, '../../../rpg3d/voxel/village/title.bin')
        if '--archer' in sys.argv: jobs = [('archer', n) for n in ('archer', *AC.ALL)]; OUT = os.path.join(HERE, '../../../rpg3d/voxel/hunt/archer.bin')
        if '--mage' in sys.argv: jobs = [('mage', n) for n in ('mage', *MG.ALL)]; OUT = os.path.join(HERE, '../../../rpg3d/voxel/hunt/mage.bin')
        if '--warrior' in sys.argv: jobs = [('warrior', n) for n in ('warrior', *WR.ALL)]; OUT = os.path.join(HERE, '../../../rpg3d/voxel/hunt/warrior.bin')
        if '--folk' in sys.argv: jobs = [('folk', n) for n in F.WHO]; OUT = os.path.join(HERE, '../../../rpg3d/voxel/village/folk.bin')
        if '--bamfolk' in sys.argv: jobs = [('bamfolk', n) for n in BF.WHO]; OUT = os.path.join(HERE, '../../../rpg3d/voxel/daesup/folk.bin')
        if BAMBOO: import bamboo; need = bamboo.names(); kept = held('hunt/pack.bin', 'hunt/canes.bin'); jobs = [('beast', n) for n in prowl.WHO] + [(f, n) for f, M in (('thing', things), ('yard', Y), ('wild', W), ('crop', R), ('canes', CN), ('works', WK), ('revel', RV)) for n in M.ALL if n in need - kept]; OUT = os.path.join(HERE, '../../../rpg3d/voxel/bamboo/pack.bin'); os.makedirs(os.path.dirname(OUT), exist_ok=True)          # 대나무는 대숲마을과 함께 쓰는 묶음(hunt/canes.bin)에서
        if DEEP: import deep; need = deep.names(); kept = held('hunt/pack.bin', 'hunt/canes.bin'); jobs = [('beast', n) for n in ghost.WHO] + [(f, n) for f, M in (('thing', things), ('yard', Y), ('wild', W), ('crop', R), ('guard', GU), ('canes', CN), ('works', WK), ('revel', RV), ('tomb', TB)) for n in M.ALL if n in need - kept]; OUT = os.path.join(HERE, '../../../rpg3d/voxel/deep/pack.bin'); os.makedirs(os.path.dirname(OUT), exist_ok=True)
    K = Pack()
    with Pool(max(2, os.cpu_count() or 2)) as pool: made = pool.map(run, jobs, chunksize=1)
    for (f, a), parts in zip(jobs, made): print(a if f in ('thing', 'town', 'yard', 'wild', 'crop', 'five', 'arms', 'errand', 'errand2', 'loot', 'title', 'guard', 'canes', 'works', 'revel', 'tomb') or f in ('archer', 'mage', 'warrior') and a != f else f'{a}({f})', ' '.join(str(K.add(*p)) for p in parts), end=' | ')
    if any(f == 'folk' for f, _ in jobs): K.head['folk'] = {n: (getattr(F, n)(), F.RIG[n])[1] for f, n in jobs if f == 'folk'}
    if '--folk' in sys.argv: from plan import FOLK, TREE; K.head['people'] = FOLK; K.head['trunk'] = [TREE[k] for k in ('x', 'z', 'trunk', 'low')]
    if any(f == 'bamfolk' for f, _ in jobs): K.head['folk'] = {n: (getattr(BF, n)(), BF.RIG[n])[1] for f, n in jobs if f == 'bamfolk'}; from daesup import FOLK; K.head['people'] = FOLK
    if '--five' in sys.argv: V.add(K)
    if VILLAGE: village.add(K)
    elif FIELD: meadow.add(K)
    elif PADDY: paddy.add(K)
    elif TRIAL: trial.add(K)
    elif DAESUP: daesup.add(K)
    elif BAMBOO: bamboo.add(K)
    elif DEEP: deep.add(K)
    if ONLY: OUT = os.path.join(sys.argv[-1] if os.path.isdir(sys.argv[-1]) else HERE, 'people.bin')
    print('\n', K.save(OUT, 9 if '--small' in sys.argv else 6) / 1e6, 'MB,', os.path.getsize(OUT) / 1e6, 'MB packed,', K.many, 'rects', K.base, 'cells', round(time.time() - t), 's')
