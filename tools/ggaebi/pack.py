# 낱장들을 게임용 한 장(시트)과 설명 파일로 묶는다. 모든 동작이 같은 칸(448x512)·같은 발 자리를 쓴다. 절반 크기(-s)도 함께 만든다.
# 쓰는 법: python3 pack.py ../../ggaebi 이름=낱장폴더 ...     폴더 안 info.json: {view, fps, n, loop(되풀이를 시작하는 칸, 없으면 한 번만), stride, blink, hand, ...}
import sys,os,json,glob
from multiprocessing import Pool
from PIL import Image
CW,CH=448,512; COLS=8; PIVOT=(250,488)
ORDER=['idle','walk','run','jump','swing','hurt','down','front-idle','front-walk','front-run','hello','think','wait','win','lose','back-idle','back-walk','back-run']
def one(a):
    out,name,d=a; fr=sorted(glob.glob(d+'/*.png')); info=json.load(open(d+'/info.json')); assert len(fr)==info['n']+info.get('blink',{}).get('n',0),(name,len(fr),info['n'])
    o=Image.new('RGBA',(CW*COLS,CH*((len(fr)+COLS-1)//COLS)),(0,0,0,0))
    for i,f in enumerate(fr): o.paste(Image.open(f),(i%COLS*CW,i//COLS*CH))
    o.save(f'{out}/ggaebi-{name}.webp',quality=90,method=4,alpha_quality=100); o.resize((o.width//2,o.height//2),Image.LANCZOS).save(f'{out}/ggaebi-{name}-s.webp',quality=90,method=4,alpha_quality=100)
    return name,dict(file=f'ggaebi-{name}.webp',**info),len(fr),os.path.getsize(f'{out}/ggaebi-{name}.webp')//1024,os.path.getsize(f'{out}/ggaebi-{name}-s.webp')//1024
if __name__=='__main__':
    out=sys.argv[1]; os.makedirs(out,exist_ok=True); j=f'{out}/ggaebi.json'; M=json.load(open(j))['motions'] if os.path.exists(j) else {}
    with Pool(min(4,os.cpu_count() or 1)) as p:
        for name,info,n,a,b in p.map(one,[(out,*x.split('=',1)) for x in sys.argv[2:]]): M[name]=info; print(f'{name}: {n}칸 {a}KB, 작은 것 {b}KB')
    M={k:M[k] for k in ORDER+[k for k in M if k not in ORDER] if k in M and 'n' in M[k]}
    s=json.dumps(dict(cell=[CW,CH],pivot=list(PIVOT),cols=COLS,height=456),ensure_ascii=False)[:-1]+',"motions":{\n'+',\n'.join(f'{json.dumps(k)}:{json.dumps(v,ensure_ascii=False,separators=(",",":"))}' for k,v in M.items())+'\n}}\n'; open(j,'w').write(s); json.loads(s)
