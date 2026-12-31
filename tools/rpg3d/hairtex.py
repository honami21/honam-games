"""머리카락 그림판(1024): 앞·옆·뒤 원화를 그대로 깔고, 가닥마다 자기를 따 온 방향의 그림을 비춘다."""
import numpy as np
from scipy import ndimage as nd
from kit import *
from paint import *
S=1024; K=.92
VW={'f':(10,160,500,520,4,4),'s':(515,160,500,530,500,4),'b':(1030,160,495,545,4,500)}
def atlas(gain=1.0,gam=1.0):
    im=ref('head').copy(); L=im@np.array([.3,.59,.11],np.float32); m=(L<.40)&(im[...,0]-im[...,2]<.13); m=nd.binary_opening(m,iterations=1); m=nd.binary_erosion(m,iterations=2); lab,n=nd.label(m); sz=nd.sum(m,lab,range(1,n+1)); keep=np.isin(lab,1+np.where(sz>9000)[0]); d,i=nd.distance_transform_edt(~keep,return_indices=True); hair=im[i[0],i[1]]; soft=nd.gaussian_filter(hair,(3,3,0)); f=np.clip(d/10,0,1)[...,None]; hair=hair*(1-f)+soft*f
    out=np.full((S,S,3),hair[keep].mean(0),np.float32)
    for x0,y0,w,h,u,v in VW.values():
        W,H=int(w*K),int(h*K); X,Y=np.meshgrid(x0+(np.arange(-3,W+3)+.5)/K,y0+(np.arange(-3,H+3)+.5)/K); out[v-3:v+H+3,u-3:u+W+3]=sample(hair,X-.5,Y-.5)
    return np.clip(out*np.array([.84,.82,.92],np.float32),0,1)**gam*gain
def pix(view,V):
    return (278+V[:,0] if view=='f' else V[:,2] if view=='s' else 1261-V[:,0]),V[:,1]
def uv(view,V):
    x0,y0,w,h,u,v=VW[view]; x,y=pix(view,V); x=np.clip(x-x0,0,w); y=np.clip(y-y0,0,h); return np.stack([(u+x*K)/S,1-(v+y*K)/S],1)
def assign(p):
    """p.V 는 머리 그림 좌표일 때 부른다"""
    if p.view!='x': p.UV=uv(p.view,p.V)
    else:
        n=p.normals()*-1; V=[];F=[];U=[];A={k:[] for k in p.attr}; memo={}
        for f in p.F:
            m=n[f].mean(0); w='s' if abs(m[0])>max(abs(m[2]),.55*abs(m[1])) else ('b' if m[2]<=0 or p.V[f][:,2].mean()<790 else 'f'); g=[]
            for i in f:
                k=(w,i)
                if k not in memo:
                    memo[k]=len(V); V.append(p.V[i]); U.append(uv(w,p.V[i:i+1])[0])
                    for a in A: A[a].append(p.attr[a][i])
                g.append(memo[k])
            F.append(g)
        p.V,p.F,p.UV=np.array(V),F,np.array(U); p.attr={a:np.array(x) for a,x in A.items()}
    h=p.attr['h']; al=p.attr['along']; k=np.interp(h,[-.3,0,.55,1],[.42,.66,.96,1.10]); k*=.62+.38*ss(0,.16,al); k*=1-p.attr['dark']*.75; 
    if p.view=='x': k=np.full(len(p.V),.62)
    p.attr={'col':np.repeat(np.clip(k,0,1.2)[:,None],3,1)/1.2}; return p
if __name__=='__main__':
    import hair,head,headtex,view,export,bpy,sys
    from PIL import Image
    im=atlas(); save(im,'/tmp/work/hair_tex.png'); H=[assign(p) for p in hair.parts()]; J=join('hair',H); print('tris',len(J.tris()),'verts',len(J.V)); hair.world(J)
    if 'mesh' in sys.argv: sys.exit()
    view.reset(); q=headtex.headpart(); q.V=head.H2W(q.V); export.mesh(q,export.material('skin',tex='/tmp/work/head_tex.png'))
    # 확인용: 꼭짓점 색을 그림에 곱하는 대신 조각별 재질로는 못 보이므로 Workbench 에서는 그림만 보인다
    export.mesh(J,export.material('hair',tex='/tmp/work/hair_tex.png')); hm=export.material('horn',color=(.93,.83,.70)); sk=export.material('ear',color=(.87,.57,.40))
    for fn,mm in ((hair.horn,hm),(hair.ear,sk)): export.mesh(hair.world(fn()),mm); export.mesh(hair.world(fn(),True),mm)
    for s in (1,-1):
        c=head.H2W(head.EC*[s,1,1]); bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,radius=head.ER/head.HK*head.PX,location=c.tolist()); bpy.context.object.data.materials.append(export.material('eye',color=(.95,.9,.82))); bpy.ops.object.shade_smooth()
    c=head.H2W(np.array([0,430,780.])); hh=600/head.HK*head.PX; view.shots('/tmp/work/hair.png',[(0,0,c,hh),(-90,0,c,hh),(180,0,c,hh),(-35,5,c,hh),(-145,15,c,hh),(35,10,c,hh)],res=(640,640),color='TEXTURE',cavity=False,shadow=False)
    a=Image.open('/tmp/work/hair.png'); w,h=a.size; n=(w+4)//6; A=Image.new('RGB',(3*n,2*h)); A.paste(a.crop((0,0,3*n,h)),(0,0)); A.paste(a.crop((3*n,0,w,h)),(0,h)); A.save('/tmp/work/hair.png')
