"""복셀 조각(parts.json: 쇼룸의 PARTS)을 블렌더로 다듬는다: 바깥 모서리를 둥글리고 구석 그늘을 구워 rpg3d/voxel/voxel.bin 으로 낸다.
python voxel.py parts.json"""
import bpy,sys,json,struct,numpy as np
P=json.load(open(sys.argv[1])); OUT=__file__.rsplit('/tools/',1)[0]+'/rpg3d/voxel/voxel.bin'
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.samples=40; S.cycles.device='CPU'; S.world=bpy.data.worlds.new('w'); S.render.bake.target='VERTEX_COLORS'
lin=lambda c: np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
mat=bpy.data.materials.new('m'); H=[];B=[]; tot=0
DIR=[(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)]
for i,p in enumerate(P):
    X={tuple(v[:3]):v[3] for v in p['v']}; vi={}; V=[];N=[];F=[];C=[]
    r=0 if p['u'] in(.1,.5) else .26       # 둥근 정도(칸). 풀과 땅은 그대로 둔다
    for (x,y,z),c in X.items():
        s=np.sin(x*127.1+y*311.7+z*74.7)*43758.5453; j=1+(s-np.floor(s)-.5)*.075; col=lin(np.array([c>>16&255,c>>8&255,c&255])/255)*j; o=np.array((x,y,z))
        for n in DIR:
            n=np.array(n)
            if tuple(o+n) in X: continue
            a=np.array((0,1,0) if n[0] else (0,0,1) if n[1] else (1,0,0)); b=np.cross(n,a); out=lambda d: r>0 and tuple(o+d) not in X and tuple(o+d+n) not in X       # 바깥 모서리인가
            ea,eb=[(out(-d),out(d)) for d in (a,b)]; cut=lambda e: [-.5]+([-.5+r] if e[0] else [])+([.5-r] if e[1] else [])+[.5]; A,E=cut(ea),cut(eb); I=[]
            for t in E:
                for u in A:
                    q=n*.5+a*u+b*t; k=n*(.5-r)+a*np.clip(u,-.5+r*ea[0],.5-r*ea[1])+b*np.clip(t,-.5+r*eb[0],.5-r*eb[1]); d=q-k if r else n*1.; d=d/np.linalg.norm(d); q=k+d*r if r else q; I.append(len(V)); V.append(o+.5+q); N.append(d)
            w=len(A)
            for t in range(len(E)-1):
                for u in range(w-1): g0=t*w+u; F.append([I[g0],I[g0+1],I[g0+w+1],I[g0+w]]); C.append(col)
    me=bpy.data.meshes.new('p'); me.from_pydata([v.tolist() for v in V],[],F); me.update(); me.materials.append(mat); a=me.color_attributes.new('Col','FLOAT_COLOR','CORNER'); a.data.foreach_set('color',np.repeat(np.c_[np.array(C),np.ones(len(C))],4,0).astype(np.float32).ravel()); me.polygons.foreach_set('use_smooth',[True]*len(F)); me.normals_split_custom_set_from_vertices([v.tolist() for v in N]); o=bpy.data.objects.new('p',me); S.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    ao=me.color_attributes.new('AO','FLOAT_COLOR','CORNER'); me.color_attributes.active_color=ao; S.world.light_settings.distance=9. if p['u']<.2 else 7.; bpy.ops.object.bake(type='AO')
    n=len(me.loops); g=lambda A: (lambda b:(A.data.foreach_get('color',b),b.reshape(-1,4)[:,:3])[1])(np.zeros(n*4,np.float32)); col=g(me.color_attributes['Col']); s=np.clip(g(me.color_attributes['AO'])[:,:1],0,1); s=.10+.90*s**1.05; warm=np.array([1.,.93,.90])**((1-s)*2.6); col=col*s*warm      # 그늘은 살짝 붉게
    li=np.zeros(n,int); me.loops.foreach_get('vertex_index',li); pos=np.zeros(len(me.vertices)*3); me.vertices.foreach_get('co',pos); pos=pos.reshape(-1,3)[li]*p['u']; nr=np.zeros(n*3,np.float32); me.corner_normals.foreach_get('vector',nr); nr=nr.reshape(-1,3); me.calc_loop_triangles(); T=np.zeros(len(me.loop_triangles)*3,int); me.loop_triangles.foreach_get('loops',T)
    sc=float(np.abs(pos).max()); K=np.c_[np.round(pos/sc*32767),np.round(nr*127),np.round(np.clip(col,0,1)**(1/2.2)*255)].astype(np.int32); K,inv=np.unique(K,axis=0,return_inverse=True); inv=inv.reshape(-1); T=inv[T]; H.append(dict(v=len(K),i=len(T),s=round(sc,6))); B+=[K[:,:3].astype('<i2').tobytes(),K[:,3:6].astype('i1').tobytes(),K[:,6:].astype('u1').tobytes(),T.astype('<u4').tobytes()]; tot+=len(T)//3; bpy.data.objects.remove(o)
j=json.dumps(H,separators=(',',':')).encode(); open(OUT,'wb').write(struct.pack('<I',len(j))+j+b''.join(B)); print('OK',len(P),'parts',tot,'tris',(len(j)+sum(map(len,B)))/1e6,'MB')
