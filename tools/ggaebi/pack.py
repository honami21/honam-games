# 낱장들을 게임용 한 장(시트)과 설명 파일로 묶는다. 모든 동작이 같은 칸(448x512)·같은 발 자리를 쓴다.
# 쓰는 법: python3 pack.py ../../ggaebi 이름=낱장폴더:초당장수[:once] ... [--draft=이름] [--blink=이름:자리:장수:몇바퀴마다]
# --blink: 낱장 맨 뒤의 몇 장은 눈 감은 그림이다. 정한 바퀴에만 그 자리에서 대신 나온다.
import sys,os,json,glob
from PIL import Image
CW,CH=448,512; COLS=8; PIVOT=(250,488)
def main():
    out=sys.argv[1]; os.makedirs(out,exist_ok=True); meta={'cell':[CW,CH],'pivot':list(PIVOT),'cols':COLS,'height':456,'motions':{}}
    j=os.path.join(out,'ggaebi.json')
    if os.path.exists(j): meta['motions']=json.load(open(j))['motions']
    for arg in [a for a in sys.argv[2:] if not a.startswith('--')]:
        name,rest=arg.split('=',1); r=rest.rsplit(':',2); loop=True
        if len(r)==3 and r[2] in('once','loop'): loop=r[2]=='loop'; d,fps=r[0],float(r[1])
        else: d,fps=rest.rsplit(':',1); fps=float(fps)
        fr=sorted(glob.glob(d+'/*.png')); n=len(fr); o=Image.new('RGBA',(CW*COLS,CH*((n+COLS-1)//COLS)),(0,0,0,0))
        for i,f in enumerate(fr): o.paste(Image.open(f),(i%COLS*CW,i//COLS*CH))
        o.save(f'{out}/ggaebi-{name}.webp',quality=92,method=4,alpha_quality=100); meta['motions'][name]={'file':f'ggaebi-{name}.webp','frames':n,'fps':fps,'loop':loop}
        if name=='run': meta['motions'][name]['stride']=round(182/.36*.70,1)      # 달리기 한 바퀴에 땅이 지나가는 거리(칸 크기 기준)
        for b in [a[8:].split(':') for a in sys.argv if a.startswith('--blink='+name+':')]: meta['motions'][name].update(frames=n-int(b[2]),blink=dict(at=int(b[1]),n=int(b[2]),every=int(b[3])))
        if '--draft='+name in sys.argv: meta['motions'][name]['draft']=True
        print(name,n,o.size,os.path.getsize(f'{out}/ggaebi-{name}.webp')//1024,'KB')
    json.dump(meta,open(j,'w'),ensure_ascii=False,indent=1)
if __name__=='__main__': main()
