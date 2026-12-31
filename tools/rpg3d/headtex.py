"""머리 그림판(1024x1024 중 위쪽)과 UV"""
import numpy as np, head
from kit import *
from paint import *
S=1024; HB=816       # 머리가 쓰는 높이(픽셀)
GT=np.radians([0,20,40,60,80,110,145,180]); GU=np.array([0,.128,.25,.345,.405,.45,.48,.5])
GY=np.array([245,300,350,385,440,560,612,660,740,815]); GV=np.array([0,.045,.105,.185,.39,.74,.86,.91,.965,1.])
def uv(th,y): u=.5+np.sign(th)*np.interp(np.abs(th),GT,GU); v=1-np.interp(y,GY,GV)*HB/S; return np.stack([u,v],-1)
def headpart():
    h=head.build(); V=h['V']; N=h['N']; n0=h['M']*N; th=np.arctan2(V[:,0],V[:,2]-head.CD); th[:n0]=np.tile(h['t'],h['M']); 
    p=Part('head',V,[f[::-1] for f in h['F']],uv(th,V[:,1]),'skin'); p.head=h; return p
def paint(p,im=None):
    """p.V 는 머리 그림 좌표"""
    im=np.zeros((S,S,3),np.float32) if im is None else im; th=np.arctan2(p.V[:,0],p.V[:,2]-head.CD); A,cov=raster(p,S,[p.V,np.abs(th)[:,None]]); X,y,D,t=A[...,0],A[...,1],A[...,2],A[...,3]
    b=ref('head-bald'); f,_=ink(b,20,545); s,_=ink(b,555,1010); k,_=ink(b,1015,1510)
    F=sample(f,278+X*1.0-20,y); Sd=sample(s,D-555,y); K=sample(k,1261-X-1015,y); w1=1-ss(np.radians(62),np.radians(74),t); w3=ss(np.radians(138),np.radians(158),t); w2=1-w1-w3
    C=F*w1[...,None]+Sd*w2[...,None]+K*w3[...,None]; m=cov; C=pad(C,cov,12); H=slice(0,HB+2); im[H]=np.where(np.ones_like(cov)[H][...,None],C[H],im[H]); return im
if __name__=='__main__':
    import view,bpy,export
    p=headpart(); im=paint(p); save(im,'/tmp/work/head_tex.png'); view.reset(); q=p.copy(); q.V=head.H2W(p.V); o=export.mesh(q,export.material('skin',tex='/tmp/work/head_tex.png'))
    for s in (1,-1):
        c=head.H2W(head.EC*[s,1,1]); bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,radius=head.ER/head.HK*head.PX,location=c.tolist()); bpy.context.object.data.materials.append(export.material('eye',color=(.95,.9,.82))); bpy.ops.object.shade_smooth()
    c=head.H2W(np.array([0,480,900.])); hh=320/head.HK*head.PX; view.shots('/tmp/work/facet.png',[(0,0,c,hh),(-90,0,c,hh),(-35,0,c,hh)],res=(720,720),color='TEXTURE',cavity=False,shadow=False)
