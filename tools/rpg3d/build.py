"""검사 '도깨비불 떠돌이' 를 통째로 만들어 GLB 로 내보낸다.  /tmp/bl/bin/python build.py [--draft]"""
import os
for k in('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS'): os.environ.setdefault(k,'1')      # 단계를 나란히 돌리므로 계산 줄기는 하나씩
import sys,time,numpy as np,bpy
from PIL import Image
import kit,view,export,body,arms,head,headtex,headgear,hair,hairtex,outfit,cape,sword,garment,tex,tex2
from kit import *; from body import PX,z; from garment import P3,mirror
from paint import save
OUT='/home/user/honam-games/rpg3d/models/swordsman.glb'; T='/tmp/work/'
t0=time.time(); say=lambda *a: print(f'[{time.time()-t0:5.1f}]',*a,flush=True)
def img(a,n,q=90):
    p=T+n
    a=(np.clip(a,0,1)*255+.5).astype(np.uint8); Image.fromarray(a).save(p); return p
def headw(p,V):
    """머리 그림 좌표 V 로 Head/Neck/Spine2 를 나눈다"""
    X,y,D=V.T; s=y-.35*(D-798); h=1-ss(592,694,s); c=ss(694,768,y); p.W={'Head':h*(1-c),'Neck':(1-h)*(1-c),'Spine2':c}; return p
def subset(p,m,name):
    """꼭짓점 m 만 남긴 조각. 갈아 끼우는 부위를 따로 떼어 낸다"""
    i=np.where(m)[0]; q=np.full(len(m),-1); q[i]=np.arange(len(i)); r=Part(name,p.V[i],[[q[v] for v in f] for f in p.F if min(q[v] for v in f)>=0],p.UV[i],p.mat,{k:w[i] for k,w in p.W.items()}); r.attr={k:x[i] for k,x in p.attr.items()}; r.N=p.normals()[i]; return r
def tail_bones(T_):
    J={}
    for i,p in enumerate(T_):
        V=p.V; al=p.attr['along']; c=np.array([V[np.abs(al-t)<1e-6].mean(0) for t in np.unique(al)]); q=np.linspace(0,1,len(c)); at=lambda t: np.array([np.interp(t,q,c[:,k]) for k in range(3)]); K=[0,.30,.64,1.]
        for j in range(3): J[f'Tail{i}{j}']=dict(head=at(K[j]),tail=at(K[j+1]),parent=(f'Tail{i}{j-1}' if j else 'Hips'))
        w=[1-ss(.22,.40,al),ss(.22,.40,al)*(1-ss(.56,.74,al)),ss(.56,.74,al)]; p.W={f'Tail{i}{j}':w[j] for j in range(3)}
    return J
def joints(tails=None):
    """몸, 망토, 허리띠 자락, 술의 뼈. 장비(gear.py)도 같은 뼈를 쓴다"""
    b=arms.hero(); J={n:dict(head=np.array(j['head']),tail=np.array(j['tail']),parent=j['parent']) for n,j in b.J.items()}; J.update(cape.bones()); J.update(tails or {})
    for s,n in ((1,'LeftTassel'),(-1,'RightTassel')): J[n]=dict(head=P3(s*15,75,222),tail=P3(s*22.5,76,252),parent='Spine2')
    return J
def s_head(): h=headtex.headpart(); im=headtex.paint(h); return im,h,headgear.build(im)
def s_hair(): return hairtex.atlas(),hair.world(join('hair',[hairtex.assign(q) for q in hair.parts()]))
def s_sword(): im,em,P,R=tex2.sword_atlas(); return im,em,P,R,tex2.rope_tile()[0]
STAGE=dict(head=(s_head,'head headtex headgear hair'),hair=(s_hair,'hair hairtex head'),outfit=(tex.outfit_atlas,'tex outfit garment'),arms=(tex2.arms_atlas,'tex tex2 arms herobody body outfit'),cape=(tex2.cape_atlas,'tex tex2 cape'),sword=(s_sword,'tex tex2 sword garment'))
def run(n):
    """단계마다 결과를 저장해 두고, 관련 파일이 바뀐 것만 다시 만든다"""
    import pickle,hashlib
    fn,deps=STAGE[n]; d=os.path.dirname(os.path.abspath(__file__)); k=hashlib.md5(b''.join(open(f'{d}/{m}.py','rb').read() for m in deps.split()+['kit','paint'])).hexdigest()[:12]; p=f'{T}cache_{n}_{k}.pkl'
    if os.path.exists(p): return n,pickle.load(open(p,'rb'))
    r=fn(); 
    for f in os.listdir(T):
        if f.startswith(f'cache_{n}_'): os.remove(T+f)
    pickle.dump(r,open(p,'wb')); return n,r
def stages():
    import multiprocessing as mp
    with mp.get_context('fork').Pool(4) as q: return dict(q.imap_unordered(run,['outfit','arms','head','cape','hair','sword']))
def main(draft=False):
    os.makedirs(os.path.dirname(OUT),exist_ok=True); G={}
    R=stages(); im,h,gear=R['head']; hatlas,H=R['hair']; oim,O=R['outfit']; aim,aem,A=R['arms']; cim,C=R['cape']; sim,sem,S,SR,rt=R['sword']; say('stages')
    headw(h,h.V); h.V=head.H2W(h.V); h.attr={'col':np.ones((len(h.V),3))}
    for g in gear: g.attr={k:v for k,v in g.attr.items() if k=='col'}; rigid(g,{'Head':1})
    G['skin']=join('head',[h]+gear,'skin'); rigid(H,{'Head':1}); G['hair']=H; tails=[p for p in O if p.name.startswith('tail_')]; TB=tail_bones(tails); FT=('shin','boot','sole'); G['outfit']=join('outfit',[p for p in O if p.name not in FT],'outfit'); G['boots']=join('boots',[p for p in O if p.name in FT],'outfit'); A=join('arms',A,'arm'); k=A.attr['kind']; G['arms']=subset(A,k<.5,'arms'); G['hands']=subset(A,k>.5,'hands'); G['cape']=join('cape',C,'cape')
    rl=garment.ropes(); c=cape.all_()[2:]; G['rope_leg']=join('rope_leg',[rl,mirror(rl)],'rope'); G['rope_neck']=join('rope_neck',[q for q in c if q.name in('rope','tassel')],'rope'); br=join('brooch',[q for q in c if q.name in('brooch','rim')],'brooch'); br.attr={}; G['brooch']=br; SW=join('sword',S,'sword')
    # ---- 그림 저장
    P=dict(skin=img(im,'t_skin.png'),hair=img(hatlas,'t_hair.png'),outfit=img(oim,'t_outfit.png'),arm=img(aim,'t_arm.png'),arm_e=img(aem,'t_arm_e.png'),cape=img(cim,'t_cape.png'),sword=img(sim,'t_sword.png'),sword_e=img(sem,'t_sword_e.png'),rope=img(rt,'t_rope.png'))
    # ---- 뼈대
    J=joints(TB); view.reset(); arm=export.armature(J,'swordsman')
    M=dict(skin=export.material('skin',tex=P['skin'],rough=.74,vcol=True),hair=export.material('hair',tex=P['hair'],rough=.58,vcol=True),outfit=export.material('outfit',tex=P['outfit'],rough=.86,double=True,vcol=True),arms=export.material('arms',tex=P['arm'],rough=.74,emit=P['arm_e'],emit_k=1.,vcol=True),cape=export.material('cape',tex=P['cape'],rough=.92,double=True,alpha=True,vcol=True),rope=export.material('rope',tex=P['rope'],rough=.85,vcol=True),brooch=export.material('brooch',color=(.84,.80,.78),rough=.36,vcol=True),sword=export.material('sword',tex=P['sword'],rough=.7,double=True,alpha=True,emit=P['sword_e'],emit_k=1.,vcol=True))
    M.update(boots=M['outfit'],hands=M['arms'],rope_leg=M['rope'],rope_neck=M['rope']); objs={}; tri=0
    for k,p in G.items():
        col=p.attr.get('col'); p.attr={'col':np.ones((len(p.V),3)) if col is None else col}; miss=[n for n in p.W if n not in J]; assert not miss,miss; p.name=k; objs[k]=export.mesh(p,M[k],arm); n=len(p.tris()); tri+=n; say(k,'verts',len(p.V),'tris',n)
    R=np.array([[0,0,1.],[0,1,0],[-1,0,0]]).T; off=np.array([1.6,0,1.2]); SW.attr={'col':np.ones((len(SW.V),3))}; SR.attr={'col':np.ones((len(SR.V),3))}
    ks=[]
    for p,m,n in ((SW,'sword','sword'),(SR,'rope','sword_rope')): p.name=n; o=export.mesh(p,M[m]); o.location=off.tolist(); ks.append(o); n_=len(p.tris()); tri+=n_; say(n,'tris',n_)
    say('total tris',tri); ao(list(objs.values())+ks,16 if draft else 96)
    for o in ks: o.location=(0,0,0)
    # 구멍 있는 재질은 MASK 로
    export.glb(OUT,[arm]+list(objs.values())+ks,img='WEBP',q=90); n=patch(OUT); say('glb',round(n/1e6,2),'MB'); return objs,arm
def patch(path):
    """구멍 있는 재질을 MASK 로 바꾸고 쓰지 않는 것을 지운다"""
    import struct,json
    b=open(path,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); rest=b[20+n:]
    for m in j['materials']:
        if m['name'] in('cape','sword'): m['alphaMode']='MASK'; m['alphaCutoff']=.5
        else: m.pop('alphaMode',None)
    t=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode(); t+=b' '*(-len(t)%4); o=b'glTF'+struct.pack('<II',2,12+8+len(t)+len(rest))+struct.pack('<I',len(t))+b'JSON'+t+rest; open(path,'wb').write(o); return len(o)
def rigid(p,W): p.W={k:np.full(len(p.V),float(v)) for k,v in W.items()}; return p
def ao(objs,samples=64):
    """Cycles 로 꼭짓점마다 구석 그늘을 구워 색에 곱한다"""
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=samples; s.cycles.device='CPU'
    if s.world is None: s.world=bpy.data.worlds.new('w')
    s.world.light_settings.distance=.16
    for o in objs:
        me=o.data; a=me.color_attributes.get('AO') or me.color_attributes.new('AO','FLOAT_COLOR','POINT'); me.color_attributes.active_color=a; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
        bpy.ops.object.bake(type='AO',target='VERTEX_COLORS'); n=len(me.vertices); x=np.zeros(n*4,np.float32); me.color_attributes['AO'].data.foreach_get('color',x); v=x.reshape(-1,4)[:,0]; v=np.clip(v,0,1); k={'cape':.55,'hair':.72,'skin':.45,'arms':.6}.get(o.name,.8); f=1-k*(1-np.clip(v*1.12,0,1))
        c=me.color_attributes['Color']; y=np.zeros(n*4,np.float32); c.data.foreach_get('color',y); y=y.reshape(-1,4); y[:,:3]*=f[:,None]; c.data.foreach_set('color',y.ravel()); me.color_attributes.remove(me.color_attributes['AO']); me.color_attributes.active_color=me.color_attributes['Color']; me.color_attributes.render_color_index=0; say('ao',o.name,round(float(v.mean()),2))
if __name__=='__main__': main('--draft' in sys.argv)
