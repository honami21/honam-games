# 한 번에 다 만들기: 원본(raw/)과 밑그림(guide/)에서 게임용 그림(../../ggaebi/)까지.
# 쓰는 법: python3 all.py [동작 ...]     동작 이름을 주면 그것만 다시 만든다. 중간 결과는 /tmp/ggaebi-build (GGAEBI_WORK 로 바꿀 수 있음), 내놓을 곳은 --out=
# 원본 그림(ChatGPT 가 그린 초록 배경 19장, 손은 hands.png)은 저장소에 다 넣지 않았다. 프로젝트 파일 ggaebi-sprites/raw/ 에 있다(다른 곳에 있으면 --raw=폴더)
import sys,os,subprocess as sp
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,D); sys.dont_write_bytecode=True
import faces as FA, blink, build, hands as HD
opt=dict(x[2:].split('=',1) for x in sys.argv[1:] if x.startswith('--')); raw=opt.get('raw',D+'/raw' if os.path.exists(D+'/raw/walk-a.png') else '/mnt/project-files/ggaebi-sprites/raw'); out=opt.get('out',D+'/../../ggaebi'); W=build.WORK; g=D+'/guide'
IDLE={'idle':'side','front-idle':'front','back-idle':'back'}; names=[x for x in sys.argv[1:] if not x.startswith('--')] or list(IDLE)+['run']+list(build.MOTION)
def py(*a): return sp.Popen([sys.executable,'-B',D+'/'+a[0],*a[1:]])
def wait(p):
    if p.wait(): sys.exit(1)
if __name__=='__main__':
    os.makedirs(W,exist_ok=True); H=FA.load(g,raw,W+'/_faces'); base={'side':g+'/side.png','front':W+'/front-five.png','back':g+'/back.png'}; HD.standing(g,HD.load(g,raw)).save(base['front'])      # 앞모습으로 선 그림은 손만 다섯 손가락 손으로 바꾼 것
    for n in ('half','closed'):                  # 눈 깜박임에 쓸 온몸 그림
        blink.patch(Image.open(g+'/side.png').convert('RGBA'),Image.open(f'{raw}/eye-{n}.png')).save(f'{W}/side-{n}.png')
        if n in H['front']: FA.eyes_on(Image.open(base['front']),H['front']['base'],H['front'][n]).save(f'{W}/front-{n}.png')
    for k,v in IDLE.items():
        if k in names: wait(py('idle.py',base[v],f'{W}/{k}','32','--view='+v,*([f'--blink=20:{W}/{v}-half.png:{W}/{v}-closed.png'] if os.path.exists(f'{W}/{v}-half.png') else [])))
    if 'run' in names: wait(py('build_run.py',g+'/side.png',raw+'/run-a.png',raw+'/run-b.png',W+'/run'))
    m=[k for k in names if k in build.MOTION]
    if m: wait(py('build.py',g,raw,W,*m))
    wait(py('pack.py',out,*[f'{k}={W}/{k}' for k in names]))
