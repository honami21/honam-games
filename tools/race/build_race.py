# 꽈당 서바이벌: 블렌더 모형 (몽실이, 장애물, 배경). 좌표는 게임과 같음(x 오른쪽, y 위, z 앞), 단위 m
# 만들기: python run_in_blender.py --empty tools/race/build_race.py -- [player] [wear] [course] [props] [sky]   (안 적으면 전부, 갈래마다 따로 돌려도 됨)
#   그다음 node tools/race/pack.js : tools/race/out/ 에 나온 것을 race/models/ 의 두 파일로 묶음
# 모형은 두 벌: 이름 그대로(가까이), 이름~(휴대폰과 멀리)
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'robot'))
import kit; from kit import *
import numpy as np
hx = lambda h: tuple(int(h[i:i+2],16)/255 for i in (1,3,5))
# 재료: 색, 칠(1이면 게임에서 색을 바꿈), 금속, 거칠기, 빛남
M_ = {'P':('#ffffff',1,.42), 'PE':('#ffffff',1,.36), 'PD':('#c9c9c9',1,.5), 'W':('#ffffff',0,.4), 'WE':('#ffffff',0,.34), 'WD':('#e4def2',0,.5),
 'R':('#ff4f86',0,.38), 'RE':('#ff78a3',0,.32), 'RD':('#d93470',0,.45), 'Y':('#ffc928',0,.36), 'YE':('#ffdb63',0,.3), 'YD':('#f0a516',0,.42),
 'B':('#4cc9f5',0,.38), 'BE':('#86dffc',0,.32), 'V':('#6a5bd0',0,.45), 'VE':('#8b7de8',0,.38), 'VD':('#4b3ea6',0,.5), 'K':('#2b2350',0,.35), 'G':('#5fd69a',0,.4), 'O':('#ff9a4a',0,.4),
 'EW':('#ffffff',0,.18), 'EB':('#1d1738',0,.10), 'EH':('#ffffff',0,.2,1.0), 'N':('#2b2350',0,.22), 'AU':('#ffbe26',0,.24,.10,.25), 'AUE':('#ffe184',0,.2,.12,.25), 'JR':('#ff3f74',0,.08), 'JB':('#43c6ff',0,.08), 'CB':('#3f74f5',0,.55), 'CBE':('#5d8dff',0,.5), 'CBD':('#2c55c4',0,.6), 'C':('#ffffff',0,.95), 'BK':('#b5793f',0,.8), 'BKD':('#8d5a2b',0,.85), 'S':('#cfd3e6',0,.3,0,.45), 'SE':('#e6e9f5',0,.26,0,.45), 'OE':('#ffb677',0,.34), 'GE':('#8df0bb',0,.34), 'GD':('#2fa56c',0,.5), 'PK':('#ff9ec7',0,.45), 'PKD':('#ff7eb0',0,.5), 'SN':('#ffffff',0,.93), 'SB':('#8a93ad',0,.7), 'TK':('#2b2350',0,.5), 'TKE':('#463b7c',0,.42), 'CH':('#ffffff',0,.8), 'CHD':('#e6e3f2',0,.85), 'HL':('#ffd54a',0,.3,.55), 'LY':('#fff0a0',0,.3,1.0), 'FUR':('#000000',1,0), 'FURI':('#000000',1,0,1.0), 'RM':('#d92458',0,.5), 'HGD':('#ff8a1a',0,.3,.22), 'BD':('#2a94c9',0,.5), 'CP':('#e8364a',0,.6), 'CPD':('#8f1b2e',0,.7), 'WG':('#e6fff6',0,.3,.35), 'WGE':('#9ff0dc',0,.3,.5), 'TO':('#ff9a3c',0,.85), 'HB':('#38cdf8',0,.3,.30),'HW':('#ffffff',0,.3,.22),'HG':('#ffbe0a',0,.26,.30),'HGE':('#fff0b0',0,.22,.5),'HGS':('#ffe04a',0,.22,.5),'LN':('#fff3b8',0,.2,1.0),'q0':('#ff5d5d',0,.36),'q1':('#4fc97e',0,.36),'q2':('#4f9dff',0,.36),'q3':('#ffc928',0,.36),'q4':('#ff7eb6',0,.36),'q5':('#a97bff',0,.36)}
kit.MAT.clear(); kit.MAT.update({k:(hx(v[0]),v[1],v[4] if len(v)>4 else 0,v[2],v[3] if len(v)>3 else 0) for k,v in M_.items()}); kit.KEYS[:] = list(kit.MAT)
bpy.ops.wm.read_factory_settings(use_empty=True); setup(48,.6)
OUT = os.path.join(HERE,'out'); os.makedirs(OUT,exist_ok=True); ARG = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []; want = lambda n: not ARG or n in ARG
pi = math.pi
def star(p, c, R, h, m='Y', ax='Z', k=.5, b=.25):                 # 통통한 별 (h 만큼 솟음)
    bm = bmesh.new(); pts = [(math.sin(i*pi/5)*(R if i%2==0 else R*k), math.cos(i*pi/5)*(R if i%2==0 else R*k)) for i in range(10)]
    lo = [bm.verts.new((x,y,0)) for x,y in pts]; mid = [bm.verts.new((x*.98,y*.98,h*.55)) for x,y in pts]; hi = [bm.verts.new((x*(1-b),y*(1-b),h)) for x,y in pts]; ct = bm.verts.new((0,0,h*1.12)); [bm.verts.remove(v) for v in mid] if kit.LITE else 0
    for a,q in (((lo,hi),) if kit.LITE else ((lo,mid),(mid,hi))):
        for i in range(10): bm.faces.new((a[i],q[i],q[(i+1)%10],a[(i+1)%10]))
    for i in range(10): bm.faces.new((hi[i],ct,hi[(i+1)%10]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if sum(f.normal.z for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    R_ = {'Z':Matrix.Identity(4),'-Z':Matrix.Rotation(pi,4,'Y'),'Y':Matrix.Rotation(-pi/2,4,'X'),'X':Matrix.Rotation(pi/2,4,'Y'),'-X':Matrix.Rotation(-pi/2,4,'Y')}[ax]
    return p._put(bm, m, Matrix.Translation(c) @ R_)
pill = lambda r, h, m, e, n=5, sq=1: [(0,-h/2,m)] + [(r-e+e*math.sin(a*pi/2/n), -h/2+e*sq*(1-math.cos(a*pi/2/n)), m) for a in range(n+1)] + [(r-e+e*math.cos(a*pi/2/n), h/2-e*sq*(1-math.sin(a*pi/2/n)), m) for a in range(n+1)] + [(0,h/2,m)]


idx = lambda m: kit.KEYS.index(m)
def clear():
    for q in list(bpy.context.scene.objects): bpy.data.objects.remove(q)
def section(name, fn, ang=40):                                    # 같은 것을 두 번: 그대로, 가볍게(~)
    for lite in (False,True):
        kit.LITE = lite; O = []
        def put(p, a=ang): p.name += '~' if lite else ''; O.append(p.obj((len(O)*40,0,0),ang=a)); return O[-1]      # 그늘을 구울 때 서로 가리지 않게 떨어뜨림
        fn(put); kit.LITE = False; bake(O); export(O, os.path.join(OUT, name+('-l' if lite else '')+'.bin')); clear()
T = lambda x,y,z: Matrix.Translation((x,y,z)); RX = lambda a: Matrix.Rotation(a,4,'X'); RY = lambda a: Matrix.Rotation(a,4,'Y'); RZ = lambda a: Matrix.Rotation(a,4,'Z'); SC = lambda x,y=None,z=None: Matrix.Diagonal((x,x if y is None else y,x if z is None else z,1)); I4 = Matrix.Identity(4)
def ell3(p, M, r, m, n=18):                                       # 아무렇게나 기울인 타원체
    n = max(8,n//2) if kit.LITE else n; bm = bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=n,v_segments=max(5,n//2+1),radius=1); return p._put(bm, m, M @ Matrix.Diagonal((*r,1)))
def rounded(poly, r, n=4):                                        # 모서리를 둥글린 다각형
    n = max(1,n//2) if kit.LITE else n; out = []; k = len(poly)
    for i in range(k):
        P = V((*poly[i],0)); a = V((*poly[i-1],0))-P; b = V((*poly[(i+1)%k],0))-P; q = min(r,a.length*.49,b.length*.49); a = P+a.normalized()*q; b = P+b.normalized()*q
        for j in range(n+1): t = j/n; w = a*(1-t)**2+P*2*t*(1-t)+b*t*t; out.append((w.x,w.y))
    return out
starP = lambda R, k=.5, r=.12, n=2: rounded([(math.sin(i*pi/5)*(R if i%2==0 else R*k), math.cos(i*pi/5)*(R if i%2==0 else R*k)) for i in range(10)][::-1], R*r, n)
def heartP(R, n=30): n = n//2 if kit.LITE else n; return [(R*(16*math.sin(t)**3)/16.5, R*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t)+2.2)/16.5) for t in [-2*pi*i/n for i in range(n)]]
circP = lambda R, n=32: [(R*math.cos(2*pi*i/(n//2 if kit.LITE else n)), R*math.sin(2*pi*i/(n//2 if kit.LITE else n))) for i in range(n//2 if kit.LITE else n)]
SOFT = ((1,0),(1,.42),(.965,.74),(.89,.93),(.76,1.0))
def grow(pts, d):                                                 # 테두리를 바깥으로 d 만큼 고르게 넓힘
    n = len(pts); o = []; sg = 1 if sum(pts[i-1][0]*pts[i][1]-pts[i][0]*pts[i-1][1] for i in range(n)) > 0 else -1
    for i in range(n):
        (x0,y0),(x,y),(x1,y1) = pts[i-1],pts[i],pts[(i+1)%n]; a = math.hypot(x-x0,y-y0) or 1; b = math.hypot(x1-x,y1-y) or 1
        nx = (y-y0)/a+(y1-y)/b; ny = -(x-x0)/a-(x1-x)/b; k = sg*d*2/max(nx*nx+ny*ny,.8); o.append((x+nx*k,y+ny*k))
    return o
def puff(p, M, pts, h, m, prof=SOFT, both=False, dome=.06, side=None):   # 도톰한 그림: 테두리(XY)를 +Z 로 h 만큼 부풀림
    if kit.LITE and len(prof) > 3: prof = (prof[0],prof[2],prof[-1])
    bm = bmesh.new(); n = len(pts); cx = sum(q[0] for q in pts)/n; cy = sum(q[1] for q in pts)/n; mi = lambda f, k=m: idx(k(f.calc_center_median()) if callable(k) else k)
    for sg in ((1,-1) if both else (1,)):
        R = [[bm.verts.new((cx+(x-cx)*s, cy+(y-cy)*s, z*h*sg)) for x,y in pts] for s,z in prof]; c = bm.verts.new((cx,cy,h*(1+dome)*sg))
        for a,b in zip(R,R[1:]):
            for i in range(n): f = bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i])); f.material_index = mi(f,side or m)
        for i in range(n): f = bm.faces.new((R[-1][i],R[-1][(i+1)%n],c)); f.material_index = mi(f)
        if side:
            for f in bm.faces:
                if f.calc_center_median().z*sg > h*.72: f.material_index = mi(f)
    if both: bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if not both and sum(f.normal.z*f.calc_area() for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
    return p._put(bm, None, M)
def surf(p, fn, nu, nv, m, wrap=True, M=None, thick=0, flip=False):   # 곡면 fn(u,v)
    if kit.LITE: nu = max(8 if wrap else 3,round(nu*.5)); nv = max(1,round(nv*.5))
    bm = bmesh.new(); cu = nu if wrap else nu+1; g = [[bm.verts.new(fn(i/nu,j/nv)) for i in range(cu)] for j in range(nv+1)]
    for j in range(nv):
        for i in range(nu): f = bm.faces.new((g[j][i],g[j][(i+1)%cu],g[j+1][(i+1)%cu],g[j+1][i])); f.material_index = idx(m((i+.5)/nu,(j+.5)/nv) if callable(m) else m)
    bmesh.ops.dissolve_degenerate(bm,dist=1e-6,edges=bm.edges); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if flip: bmesh.ops.reverse_faces(bm,faces=bm.faces)
    if thick: bmesh.ops.solidify(bm,geom=bm.faces[:],thickness=thick); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    return p._put(bm, None, M)
def sweep(p, pts, rad, m, n=16, sm=5, M=None, sc=(1,1), lob=None):           # 굵기가 바뀌는 관: 자리와 굵기를 매끈하게 이음. m(t)
    if kit.LITE: n = max(6,n//2); sm = max(2,sm//2)
    P = [V((*q,r)) for q,r in zip(pts,rad)]; Q = []
    cr = lambda a,b,c,d,t: .5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)
    P = [Vector(q) for q in P]
    for i in range(len(P)-1):
        for j in range(sm): Q.append(cr(P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)],j/sm))
    Q.append(P[-1]); C_ = [V(q[:3]) for q in Q]; bm = bmesh.new(); R = []; up = None
    for i,q in enumerate(Q):
        t = (C_[min(i+1,len(Q)-1)]-C_[max(i-1,0)]).normalized(); up = (V((0,0,1)) if abs(t.z) < .9 else V((1,0,0))) if up is None else up; x = t.cross(up).normalized(); up = x.cross(t).normalized(); r = max(q[3],1e-4); k_ = lambda j: r*(1+lob(j/n,i/(len(Q)-1)) if lob else 1); R.append([bm.verts.new(C_[i]+x*math.cos(2*pi*j/n)*k_(j)*sc[0]+up*math.sin(2*pi*j/n)*k_(j)*sc[1]) for j in range(n)])
    for i in range(len(R)-1):
        for j in range(n): f = bm.faces.new((R[i][j],R[i+1][j],R[i+1][(j+1)%n],R[i][(j+1)%n])); f.material_index = idx(m((i+.5)/(len(R)-1)) if callable(m) else m)
    for r,rv in ((R[0],0),(R[-1],1)): f = bm.faces.new(r[::-1] if rv else r); f.material_index = idx(m(rv) if callable(m) else m)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return p._put(bm, None, M)
fib = lambda n: [V((math.cos(i*2.39996)*math.sqrt(1-(1-2*(i+.5)/n)**2), 1-2*(i+.5)/n, math.sin(i*2.39996)*math.sqrt(1-(1-2*(i+.5)/n)**2))) for i in range(n)]
def pom(p, c, r, m, n=22):                                        # 복슬 방울
    p.ball(c,r*(.98 if kit.LITE else .84),m,14)
    if not kit.LITE:
        for d in fib(n): p.ball(V(c)+d*r*.74,r*.36,m,8)
# ---------------------------------------------------------------- 매끈한 덩어리 (둥근 것들을 부드럽게 이어 붙임)
def smin(a, b, k): h = np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h - k*h*(1-h)
def ell(P, c, r): q = (P-np.array(c)); r = np.array(r); k0 = np.linalg.norm(q/r,axis=1); k1 = np.linalg.norm(q/(r*r),axis=1); return k0*(k0-1)/np.maximum(k1,1e-6)
def cap(P, a, b, r0, r1): a = np.array(a); b = np.array(b); t = np.clip(((P-a)@(b-a))/((b-a)@(b-a)),0,1); return np.linalg.norm(P-(a+t[:,None]*(b-a)),axis=1)-(r0+(r1-r0)*t)
def grad(f, P, e=.002): g = np.stack([f(P+d)-f(P-d) for d in np.eye(3)*e],1); return g/np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-9)
def skin(f, seeds, vox, tris, name):
    bm = bmesh.new()
    for c, r in seeds: bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1, matrix=Matrix.Translation(c) @ Matrix.Diagonal((*r,1)))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    def app(kind, **k):
        m = o.modifiers.new('m',kind); [setattr(m,a,b) for a,b in k.items()]; dg = bpy.context.evaluated_depsgraph_get(); n = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = n
    def snap(it):
        n = len(o.data.vertices); P = np.empty(n*3); o.data.vertices.foreach_get('co',P); P = P.reshape(-1,3)
        for _ in range(it): P -= grad(f,P)*np.clip(f(P),-.06,.06)[:,None]*.8
        o.data.vertices.foreach_set('co',P.ravel()); o.data.update(); return P
    app('REMESH', mode='VOXEL', voxel_size=vox, use_smooth_shade=True); snap(8); app('SMOOTH', factor=.5, iterations=3); snap(6)
    app('DECIMATE', ratio=min(1,tris/(len(o.data.polygons)*2)), use_collapse_triangulate=True); P = snap(6)
    me = o.data; me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); a = me.color_attributes.new('ao','BYTE_COLOR','CORNER'); me.color_attributes.active_color = a; return o, P

def raw_export(name, items):                                      # (이름, 물체, 점마다 색 4칸, 점마다 재질 4칸, 법선)
    head = {}; blob = b''
    for nm, o, C, Mt, N in items:
        me = o.data; me.calc_loop_triangles(); n = len(me.vertices); P = np.empty(n*3,'f4'); me.vertices.foreach_get('co',P); idx = np.empty(len(me.loop_triangles)*3,'u4'); me.loop_triangles.foreach_get('vertices',idx)
        L = np.empty(len(me.loops),'i4'); me.loops.foreach_get('vertex_index',L); A = np.empty(len(me.loops)*4,'f4'); me.color_attributes['ao'].data.foreach_get('color',A); s = np.bincount(L,A[::4],n)/np.maximum(np.bincount(L,minlength=n),1); s = np.where(s<=.0031308,s*12.92,1.055*np.power(np.maximum(s,1e-9),1/2.4)-.055); C = C.copy(); C[:,3] = s
        buf = np.zeros(n,[('p','3f4'),('n','4i1'),('c','4u1'),('m','4u1')]); buf['p'] = P.reshape(-1,3); buf['n'][:,:3] = np.round(N*127); buf['c'] = np.clip(C*255,0,255).round(); buf['m'] = np.clip(Mt*255,0,255).round()
        head[nm] = {'v':n,'n':len(idx),'o':len(blob)}; blob += buf.tobytes()+idx.tobytes(); print('  ',nm,len(idx)//3)
    h = json.dumps(head).encode(); h += b' '*(-(len(h)+4)%4); r = struct.pack('<I',len(h))+h+blob; open(os.path.join(OUT,name+'.bin'),'wb').write(r); open(os.path.join(OUT,name+'.gz'),'wb').write(gzip.compress(r,9,mtime=0)); print('EXPORT',name,len(r)//1024,'KB')

# ================================================================= 몸 모양 식 (몽실이와 옷이 같이 씀)
B0 = lambda P: smin(ell(P,(0,.64,0),(.525,.50,.485)), ell(P,(0,.88,.0),(.455,.42,.43)), .16)
MZ = lambda P: ell(P,(0,.755,.40),(.165,.115,.125))
def EAR(P): Q = np.abs(P*[1,0,0])+P*[0,1,1]; return -smin(-ell(Q,(.30,1.245,-.005),(.155,.16,.095)), ell(Q,(.305,1.255,.115),(.095,.10,.075)), .035)
ab = lambda P: np.abs(P*[1,0,0])+P*[0,1,1]
ARM = lambda P: cap(ab(P),(.44,.80,.0),(.605,.565,.035),.118,.128)
LEG = lambda P: smin(cap(ab(P),(.20,.34,0),(.205,.13,.0),.135,.13), ell(ab(P),(.21,.115,.065),(.158,.115,.215)), .07)
TL = lambda P: ell(P,(0,.40,-.50),(.115,.11,.11))
def F(P):
    d = smin(B0(P),MZ(P),.045); d = smin(d,EAR(P),.05); d = smin(d,ARM(P),.055); d = smin(d,LEG(P),.05); d = smin(d,TL(P),.03)
    return np.maximum(d, -(P[:,1]-.004))
def hit(o, d):                                                    # 바깥 o 에서 d 쪽으로 가다 몸에 닿는 자리와 법선
    o = V(o); d = V(d).normalized(); t = 0
    for _ in range(70): t += float(F(np.array([[*(o+d*t)]]))[0])*.8
    q = o+d*t; return q, V(grad(F,np.array([[*q]]))[0])
front = lambda x, y: (lambda r: (r[0].z, r[1]))(hit((x,y,.7),(0,0,-1)))
back = lambda x, y: (lambda r: (r[0].z, r[1]))(hit((x,y,-.75),(0,0,1)))

# ================================================================= 몽실이
if want('player'):
    seeds = [((0,.64,0),(.52,.49,.48)),((0,.88,0),(.45,.41,.42)),((0,.755,.4),(.16,.11,.12)),((0,.4,-.5),(.11,.105,.105))]
    for s in (-1,1): seeds += [((s*.30,1.245,-.005),(.15,.155,.09)),((s*.47,.76,.01),(.12,.12,.12)),((s*.53,.67,.02),(.12,.12,.12)),((s*.6,.57,.035),(.125,.125,.125)),((s*.205,.24,0),(.13,.14,.13)),((s*.21,.115,.065),(.155,.11,.21))]
    st = lambda a,b,x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); items = []
    for nm, vox, tr in (('body',.017,7600),('body~',.03,2000)):
        o, P = skin(F, seeds, vox, tr, nm); rest = smin(smin(B0(P),MZ(P),.045),EAR(P),.05)
        wa = st(.06,-.06,ARM(P)-rest); wl = st(.05,-.05,LEG(P)-rest); foot = st(.17,.13,P[:,1])*st(.02,-.0,LEG(P)-rest-.02)
        for q in bpy.context.scene.objects: q.hide_render = q is not o; q.select_set(q is o)
        bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
        ear = st(.02,-.02,EAR(P)-smin(B0(P),ARM(P),.01)); items.append((nm,o,np.stack([wa,wl,foot,ear],1),np.stack([wa*0+1,wa*0,ear,wa*0],1),grad(F,P)))
    raw_export('player', items); clear()

# ================================================================= 얼굴, 모자, 장식 (몸에 맞춰 자리를 잡음)
def onface(x, y, off=0, lean=(.75,.35)):                          # 얼굴 앞면에 붙는 자리 (+Z 가 바깥)
    z, N = front(x,y); N = V((N.x*lean[0],N.y*lean[1],N.z)).normalized(); return T(*(V((x,y,z))+N*off)) @ V((0,0,1)).rotation_difference(N).to_matrix().to_4x4()
def dsc(p, x, y, rx, ry, h, m, off=0, n=24): return ell3(p, onface(x,y,off), (rx,ry,h), m, n)
def blob(p, f, seeds, vox, tris, m):                              # 부드럽게 이은 덩어리를 부품에 넣음
    o, _ = skin(f, seeds, vox*(1.7 if kit.LITE else 1), round(tris*(.3 if kit.LITE else 1)), 'blob'); me = o.data; me.color_attributes.remove(me.color_attributes[0]); bm = bmesh.new(); bm.from_mesh(me)
    for q in bm.faces: q.material_index = idx(m(q.calc_center_median()) if callable(m) else m)
    bpy.data.objects.remove(o); return p._put(bm, None)
def bow3(p, M, k, m='R', dk='RM', kn='RE', tails=True, tris=1500): # 리본: 고리 둘, 매듭, 꼬리 둘
    Mi = np.array(M.inverted()); loc = lambda P: (P@Mi[:3,:3].T+Mi[:3,3])/k
    def lp(Q): Q = ab(Q); c, s = math.cos(.2), math.sin(.2); X = Q[:,0]-.165; Y = Q[:,1]-.02; R = np.stack([X*c+Y*s, -X*s+Y*c, Q[:,2]],1); return ell(R,(0,0,0),(.165,.112,.078)), ell(R,(.075,0,.06),(.085,.055,.05))
    def f(P): Q = loc(P); a, b = lp(Q); d = -smin(-a, b, .022); return smin(d, ell(Q,(0,0,.012),(.052,.07,.062)), .012)*k
    def mt(c): Q = loc(np.array([[*c]])); a, b = lp(Q); return kn if ell(Q,(0,0,.012),(.052,.07,.062))[0] < .008 else dk if b[0] < .009 else m
    sd = [(M@(V((s*x,.02,0))*k),(r*k,r*k*.8,r*k*.55)) for s in (-1,1) for x,r in ((.10,.10),(.19,.12))]+[(M@(V((0,0,.012))*k),(.05*k,.066*k,.058*k))]
    blob(p, f, sd, .0085*k/.6 if k < .8 else .0125, tris, mt)
    if tails:
        for s in (-1,1): surf(p, lambda u,v: ((s*(.02+.13*v)+(u-.5)*(.055+.05*v))*k, (-.04-.20*v-(.03*(1-abs(2*u-1)) if v > .99 else 0)*-1)*k, (.02+.035*math.sin(v*3)+.01)*k), 4, 6, m, False, M, .012*k)
def spiral(p, M, r0, h, mats, tw, nu=24, nv=14, ex=1):             # 나선 줄무늬 고깔
    k = len(mats); surf(p, lambda u,v: ((r0*(1-v)**ex+.004)*math.sin(2*pi*(u+tw*v)), h*v, (r0*(1-v)**ex+.004)*math.cos(2*pi*(u+tw*v))), nu, nv, lambda u,v: mats[int(u*k*2)%k], True, M)
def eye(f, s, white=True, pup=(.078,.100), hl=True):
    if white: dsc(f, s*.165,.925,.118,.142,.05,'EW',.0,28)
    if pup:
        dsc(f, s*.152,.918,*pup,.045,'EB',.017,26)
        if hl: dsc(f, s*.152+.026,.953,.027,.031,.02,'EH',.055,14); dsc(f, s*.152-.024,.884,.013,.015,.012,'EH',.056,10)
nose = lambda f: dsc(f, 0,.800,.052,.036,.034,'N',.006,20)
def onskin(pts, off): return [(x,y,front(x,y)[0]+off) for x,y in pts]
def lid(p, s, cut, tilt=0):                                       # 눈꺼풀: 눈보다 조금 큰 껍질을 잘라 위만 남김 (몸 색)
    M = onface(s*.165,.925,.0); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=14 if kit.LITE else 28,v_segments=8 if kit.LITE else 16,radius=1); bmesh.ops.transform(bm,matrix=SC(.127,.151,.074),verts=bm.verts); no = V((math.sin(-s*tilt),math.cos(tilt),0))
    bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=V((0,cut,0)),plane_no=no,clear_inner=True); p._put(bm,'FUR',M)
    tx = V((no.y,-no.x,0)); L = []
    for t in np.linspace(-1,1,9): q = V((0,cut,0))+tx*t*.126; z = 1-(q.x/.127)**2-(q.y/.151)**2; L.append(tuple(M@V((q.x,q.y,.074*math.sqrt(max(z,.02))+.002))))
    return L

def face(put):
    G_ = {k:Part('f_'+k) for k in ('plain','wink','sleepy','lash','angry','glass','spark','sun','star','heart')}
    for k in ('plain','lash','angry','glass','sleepy'):
        for s in (-1,1): eye(G_[k], s, True, (.078,.092) if k == 'sleepy' else (.078,.100))
    # 윙크: 한쪽은 웃는 눈
    f = G_['wink']; eye(f,-1); f.tube(onskin([(.165+.092*t, .895+.060*(1-t*t)) for t in np.linspace(-1,1,9)],.012),.0165,'N',8,2)
    for x,y,a in ((.262,.893,-.5),(.255,.925,.05)): f.tube(onskin([(x,y),(x+.045*math.cos(a),y+.045*math.sin(a))],.010),.010,'N',6,1)
    # 졸린 눈, 화난 눈: 몸 색 눈꺼풀은 따로(f_...F)
    for k, cut, tilt in (('sleepy',-.012,0),('angry',.052,.42)):
        q = Part('f_'+k+'F')
        for s in (-1,1): G_[k].tube(lid(q,s,cut,tilt),.0115 if k == 'sleepy' else .009,'N',6,2)
        put(q)
    f = G_['angry']
    for s in (-1,1): sweep(f, onskin([(s*.050,1.020),(s*.115,1.052),(s*.190,1.092),(s*.262,1.118)],.030), [.018,.030,.029,.010], 'N', 10, 4)
    # 속눈썹
    f = G_['lash']
    for s in (-1,1):
        for a in (28,56,84):
            a = math.radians(a); c, d = math.cos(a), math.sin(a); L = [(s*(.165+.114*c*k_),.925+.138*d*k_+up) for k_,up in ((.98,0),(1.17,.006),(1.34,.026))]; sweep(f, onskin(L,.016), [.012,.010,.003], 'N', 6, 3)
        dsc(f, s*.165,1.02,.075,.022,.03,'PK',.012,14)
    # 동그란 안경
    f = G_['glass']
    for s in (-1,1):
        M = onface(s*.168,.922,.062,(.45,.2)); bm = bmesh.new(); f._torus((0,0,0),.158,.0165,'R',30,8,'Z') if False else None
        surf(f, lambda u,v: ((.158+.0165*math.cos(2*pi*v))*math.cos(2*pi*u),(.158+.0165*math.cos(2*pi*v))*math.sin(2*pi*u),.0165*math.sin(2*pi*v)), 32, 8, 'TKE', True, M)
        e = M@V((s*.158,.03,0)); f.tube([tuple(e),(s*.415,.965,.235),(s*.462,.985,.06),(s*.452,.975,-.05)],.0125,'TKE',7,4)
    f.tube([tuple(onface(-.168,.922,.062,(.45,.2))@V((.155,.02,0))),(0,.958,front(0,.95)[0]+.055),tuple(onface(.168,.922,.062,(.45,.2))@V((-.155,.02,0)))],.0125,'TKE',7,4)
    # 반짝 눈
    f = G_['spark']
    for s in (-1,1):
        eye(f,s,True,(.094,.120),False); dsc(f, s*.150,.866,.056,.040,.02,'VE',.046,18); puff(f, onface(s*.150+.030,.962,.058), starP(.046,.45,.1,1), .012,'EH'); dsc(f, s*.150-.034,.915,.016,.018,.012,'EH',.060,10); dsc(f, s*.150+.030,.880,.011,.012,.010,'EH',.062,8)
    # 선글라스
    f = G_['sun']
    for s in (-1,1):
        M = onface(s*.172,.928,.058,(.5,.2)); LN = rounded([(s*x,y) for x,y in ((-.142,.088),(.146,.104),(.150,.010),(.086,-.098),(-.066,-.098),(-.130,-.020))][::s], .05, 4); puff(f, M@T(0,0,-.012), LN, .030,'TK',((1,0),(1.10,.3),(1.10,.75),(1.04,1.0),(.98,1.0)),dome=0); puff(f, M@T(0,0,.010), LN, .014,'N',((.97,0),(.95,.7),(.86,1.0)),dome=.3)
        e = M@V((s*.150,.075,0)); f.tube([tuple(e),(s*.420,.985,.235),(s*.466,1.0,.06),(s*.455,.99,-.05)],.017,'TK',7,4); puff(f, M@T(s*.125,.078,.016), starP(.024,.5,.1,1), .010,'Y')
        surf(f, lambda u,v: (s*(-.085+.055*u+.035*v),.055-.075*v,.0262), 1, 1, 'EH', False, M) if False else None
    f.box((0,.985,front(0,.985)[0]+.060),(.10,.030,.030),'TK',.012,2)
    # 별 눈, 하트 눈
    for s in (-1,1):
        f = G_['star']; M = onface(s*.168,.925,.004); puff(f,M,starP(.182,.52,.16),.030,'O'); puff(f,M@T(0,0,.018),starP(.150,.52,.16),.045,'Y'); ell3(f,M@T(.030,.050,.062),(.020,.024,.010),'EH',10)
        f = G_['heart']; M = onface(s*.168,.915,.004); puff(f,M,heartP(.168),.028,'EW'); puff(f,M@T(0,.002,.016),heartP(.140),.052,'R'); ell3(f,M@T(-.058,.052,.062)@RZ(.6),(.026,.017,.010),'EH',10)
    for f in G_.values(): nose(f); put(f)
    mo = Part('mouth'); L = [(t*.058, .728-.024*math.sin(abs(t)*pi)+(.012 if abs(t) < .05 else 0)) for t in np.linspace(-1,1,13)]; mo.tube(onskin(L,.002),.0075,'N',6,2); put(mo)

def hat(put):                                                      # ---- 모자
    c = Part('h_crown'); c.lathe([(.225,1.235,'AU'),(.255,1.235,'AUE'),(.264,1.25,'AU'),(.264,1.275,'AUE'),(.250,1.29,'AU'),(.262,1.37,'AU'),(.240,1.37,'AU'),(.222,1.29,'AU'),(.222,1.235,'AU')],'AU',40)
    for i in range(6):
        a = i*pi/3; u = V((math.sin(a),0,math.cos(a))); w = V((math.cos(a),0,-math.sin(a))); bm = bmesh.new()
        A = [[bm.verts.new(u*(.262+dr+y*.10)+w*x+V((0,1.36+y,0))-u*(.262-math.sqrt(max(.262**2-x*x,0)))) for x,y in ((-.125,0),(-.06,.035),(-.02,.12),(0,.155),(.02,.12),(.06,.035),(.125,0))] for dr in (0,-.026)]
        for q,rv in ((A[0],1),(A[1],0)): bm.faces.new(q[::-1] if rv else q)
        for k in range(6): bm.faces.new((A[0][k],A[0][k+1],A[1][k+1],A[1][k]))
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces); c._put(bm,'AU'); c.ball(u*.268+V((0,1.535,0)),.032,'AUE',16)
        c.ball(u*.262+V((0,1.33,0)),.027,'JR' if i%2==0 else 'JB',14,(1,1.2,1))
    put(c,35)
    def dome(h, m, R=1, panels=None):
        prof = [(0,1.475),(.09,1.468),(.18,1.44),(.26,1.385),(.315,1.31),(.338,1.235),(.342,1.17),(.33,1.155),(.31,1.17)]
        if panels: surf(h, lambda u,v: (lambda q: (q[0]*R*math.sin(2*pi*u),q[1],q[0]*R*math.cos(2*pi*u)))(prof[round(v*8)] if kit.LITE is False else prof[min(8,round(v*8))]), 36, 8, lambda u,v: panels[int(u*len(panels))], True)
        else: h.lathe([(r*R,y,m) for r,y in prof][::-1],m,40)
    h = Part('h_cap'); dome(h,'CB')
    prof = [(0,1.475),(.09,1.468),(.18,1.44),(.26,1.385),(.315,1.31),(.338,1.235),(.342,1.17)]
    for i in range(6): a = i*pi/3+pi/6; h.tube([(math.sin(a)*(r+.003),y+.002,math.cos(a)*(r+.003)) for r,y in prof[1:7]],.0055,'CBE',5,3)
    h.ball((0,1.478,0),.032,'CBE',14,(1,.6,1)); h._torus((0,1.172,0),.339,.010,'CBD',40,6,'Y')
    bm = bmesh.new(); g = []
    for i in range(17):
        a = math.radians(-62+124*i/16); row = []
        for k,(dr,dy) in enumerate(((0,.012),(.10,.010),(.18,-.004),(.225,-.024),(.23,-.034),(.18,-.022),(.10,-.008),(0,-.006))): e = math.cos(a*1.05)**.6; r = .325+dr*e; row.append(bm.verts.new((math.sin(a)*r,1.185+dy*1.2-abs(math.sin(a))*.035,math.cos(a)*r)))
        g.append(row)
    for i in range(16):
        for k in range(7): bm.faces.new((g[i][k],g[i+1][k],g[i+1][k+1],g[i][k+1]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); h._put(bm,'CBD'); star(h,(0,1.315,.302),.062,.022,'W','Z'); put(h)
    # 고깔모자
    h = Part('h_cone'); M = T(0,1.225,.0)@RZ(-.10)@RX(-.04); spiral(h,M,.222,.50,['PKD','Y','B','W'],.55,24,16)
    for i in range(8 if kit.LITE else 15): a = 2*pi*i/(8 if kit.LITE else 15); h.ball(M@V((math.sin(a)*.222,.012,math.cos(a)*.222)),.050 if kit.LITE else .040,'CH',9)
    pom(h, M@V((0,.505,0)), .078, 'YE'); put(h)
    # 리본 머리띠
    h = Part('h_ribbon'); bow3(h, T(0,1.345,.085)@RX(-.12), 1.0); h.tube([(math.sin(a)*.452,.90+math.cos(a)*.425,.03) for a in np.linspace(-1.1,1.1,13)],.017,'RD',7,2); put(h)
    # 꽃 머리핀
    h = Part('h_flower'); q, N = hit((.62,1.42,.62),(-.36,-.27,-.42)); M = T(*(q+N*.035))@V((0,0,1)).rotation_difference(N).to_matrix().to_4x4()
    for i in range(5): a = 2*pi*i/5+.3; ell3(h, M@RZ(a)@T(0,.088,.012)@RX(.32), (.066,.080,.028), 'PK' if i%2 < 2 else 'W', 14); ell3(h, M@RZ(a)@T(0,.058,.040)@RX(.32), (.020,.044,.010), 'PKD', 8)
    ell3(h, M@T(0,0,.045), (.048,.048,.032), 'Y', 14)
    if not kit.LITE:
        for d in fib(9)[:5]: h.ball(M@V((d.x*.030,d.z*.030,.076)),.009,'O',6)
    for a in (2.3,3.6): ell3(h, M@RZ(a)@T(0,.150,-.012)@RX(.15), (.040,.085,.014), 'G', 12)
    put(h)
    # 고양이 귀 (몸 털과 같은 재질: FUR, 안쪽 FURI)
    h = Part('h_catF')
    for s in (-1,1):
        M = T(s*.262,1.175,-.005)@RZ(-s*.26)@RY(s*.18); tri = rounded([(-.172,-.09),(.172,-.09),(0,.335)],.075,4)
        puff(h, M, tri, .098, lambda c: 'FURI' if c.z > .062 and abs(c.x) < .085 and c.y > -.05 else 'FUR', ((1,0),(.985,.35),(.90,.68),(.74,.88),(.68,.80),(.40,.62)), True, 0)
    put(h,60)
    # 요리사 모자
    h = Part('h_chef'); M = T(0,1.205,0)@RZ(.09)@RX(-.05); h.lathe([(.225,0),(.246,.01),(.250,.03),(.246,.19),(.236,.205),(.215,.20)],'CH',32); h.flush(); h.xf(M)
    P_ = [(.222,.17),(.262,.215),(.330,.275),(.362,.350),(.345,.420),(.275,.468),(.150,.492),(.0,.498)]; ri = lambda v: P_[min(7,round(v*7))]
    surf(h, lambda u,v: (lambda q,w: (q[0]*(1+w*math.cos(2*pi*u*9))*math.sin(2*pi*u),q[1]+(.02*math.cos(2*pi*u*9) if 0<v<.9 else 0),q[0]*(1+w*math.cos(2*pi*u*9))*math.cos(2*pi*u)))(ri(v),.055 if 0<v<1 else 0), 54, 7, lambda u,v: 'CH', True, M); put(h,60)
    # 신사 모자
    h = Part('h_top'); M = T(.015,1.238,.03)@RZ(-.13)@RX(-.04)@SC(.76); q = Part('t'); q.lathe([(.18,.0),(.33,-.004),(.385,.014),(.402,.040),(.392,.050),(.372,.034),(.32,.024),(.245,.026),(.232,.05),(.226,.19),(.238,.33),(.258,.385),(.252,.405),(.225,.412),(0,.414)],'TK',40)
    q.lathe([(.236,.048),(.246,.052),(.243,.118),(.232,.122)],'R',40); q.box((0,.086,.243),(.090,.075,.018),'AU',.010,2); q.box((0,.086,.250),(.050,.036,.016),'R',.006,1); q.xf(M); q.flush(); me = bpy.data.meshes.new('t'); q.bm.to_mesh(me); h.q.from_mesh(me)
    sweep(h, [M@V(c_) for c_ in ((.225,.08,.05),(.275,.18,.02),(.300,.30,-.03),(.275,.40,-.09))], [.007,.024,.027,.003], 'WE', 8, 4, None, (.35,1)); put(h,40)
    # 토끼 귀 머리띠 (한쪽은 접힘)
    h = Part('h_bunny'); h.tube([(math.sin(a)*.452,.90+math.cos(a)*.425,.0) for a in np.linspace(-1.1,1.1,13)],.020,'PK',7,2)
    for pts, rr in (([(-.13,1.20,0),(-.15,1.36,-.01),(-.175,1.55,-.02),(-.193,1.69,-.03),(-.20,1.765,-.035)],[.066,.092,.100,.082,.030]),([(.13,1.20,0),(.15,1.36,0),(.185,1.53,.0),(.265,1.635,.03),(.355,1.625,.075),(.405,1.565,.105)],[.066,.092,.096,.088,.066,.008])):
        sweep(h, pts, rr, 'CH', 16, 5, None, (1,.52)); sweep(h, [(x,y,z+.031) for x,y,z in pts], [r*.52 for r in rr], 'PK', 12, 5, None, (1,.58))
    put(h,60)
    # 바람개비 모자 (날개는 따로 돎)
    h = Part('h_prop'); dome(h,'R',.965,['R','Y','B','G','O','V']); h._torus((0,1.172,0),.328,.018,'W',36,7,'Y'); h.ball((0,1.478,0),.045,'Y',14,(1,.55,1)); h.cyl((0,1.52,0),.013,.10,'SE',8); put(h)
    h = Part('h_propB'); 
    for s in (0,1): puff(h, RY(pi*s)@T(.150,0,0)@RX(.42)@RX(-pi/2), rounded([(-.135,-.022),(.10,-.062),(.145,0),(.10,.062),(-.135,.022)],.05,3), .010, 'R' if s else 'B', ((1,0),(1,.5),(.92,1)), True)
    h.ball((0,.012,0),.034,'Y',14,(1,.8,1)); put(h)
    # 유니콘 뿔
    h = Part('h_horn'); M = T(0,1.205,.165)@RX(.34); tw = 2.6
    surf(h, lambda u,v: (lambda r: (r*math.sin(2*pi*u),.47*v,r*math.cos(2*pi*u)))((.086*(1-v)+.004)*(1+.16*abs(math.sin(pi*(u*2-tw*v*2+.0))))), 24, 40, 'AUE', True, M)
    for i in range(7 if kit.LITE else 11): a = 2*pi*i/(7 if kit.LITE else 11); h.ball(M@V((math.sin(a)*.088,.028,math.cos(a)*.088)),.040,'PK' if i%3==0 else 'CH' if i%3==1 else 'BE',9)
    put(h,60)
    # 천사 고리
    h = Part('h_halo'); h._torus((0,1.64,-.02),.262,.034,'HL',40,10,'Y'); put(h)
    # 티아라
    h = Part('h_tiara'); M = T(0,1.115,.035)@RX(-.32); R_ = .372; at = lambda a,y,dr=0: M@V((math.sin(a)*(R_+dr),y,math.cos(a)*(R_+dr)*.93))
    h.tube([at(a,.045) for a in np.linspace(-1.25,1.25,15)],.0135,'AU',7,2)
    for a,hh in ((0,.185),(-.36,.125),(.36,.125),(-.70,.085),(.70,.085)):
        w = .17 if a == 0 else .15; h.tube([at(a-w,.05),at(a-w*.62,.05+hh*.38),at(a,.05+hh),at(a+w*.62,.05+hh*.38),at(a+w,.05)],.0095,'AUE',6,3); h.ball(at(a,.055+hh),.021 if a else .028,'AUE',12)
        h.ball(at(a,.05+hh*.42,.004),.026 if a else .040,'JR' if a == 0 else 'JB' if abs(a) > .5 else 'EW',12,(1,1.25,.8))
    put(h)

def deco(put):                                                     # ---- 장식
    h = Part('d_dots')
    for x,y,r in ((-.150,.585,.050),(.135,.605,.042),(-.015,.500,.052),(.200,.455,.046),(-.215,.425,.040),(.065,.350,.044),(-.095,.330,.036)): dsc(h,x,y,r,r,.020,'PKD',.0,18)
    put(h)
    for nm, pts, m, rim in (('d_star',starP(.165,.52,.16),'Y','O'),('d_heart',heartP(.150),'R','RD')): h = Part(nm); M = onface(0,.462,.0); puff(h,M@SC(1.13,1.13,1),pts,.022,rim); puff(h,M@T(0,0,.010),pts,.048,m); ell3(h,M@T(-.052,.052,.056)@RZ(.6),(.024,.015,.008),'EH',10); put(h)
    h = Part('d_bow'); bow3(h, onface(0,.605,.040,(1,.2)), .78, 'R','RD','Y', False, 1100); put(h)
    h = Part('d_tube'); surf(h, lambda u,v: ((.548+.138*math.cos(2*pi*v))*math.sin(2*pi*u), .405+.125*math.sin(2*pi*v), (.548+.138*math.cos(2*pi*v))*math.cos(2*pi*u)*.97), 48, 14, lambda u,v: 'R' if int(u*8+.5)%2 else 'W', True); surf(h, lambda u,v: ((.688+.006*math.cos(2*pi*v))*math.sin(2*pi*u), .405+.012*math.sin(2*pi*v), (.688+.006*math.cos(2*pi*v))*math.cos(2*pi*u)*.97), 48, 4, 'YD', True)
    h.cyl((.38,.522,.37),.022,.05,'Y',10); put(h,60)
    # 망토 (목 뒤 (0,1.0,-.36) 을 축으로 흔들림)
    h = Part('d_cape'); O_ = V((0,1.0,-.36)); fo = lambda u: math.cos((u-.5)*2*pi*2.5)
    def cp(u,v): a = (u-.5)*2*1.32*(1-.10*v); r = .455+.27*v**1.25+.030*fo(u)*v; return (math.sin(a)*r, 1.02-.05*abs(2*u-1)-.86*v-.02*fo(u)*v, -math.cos(a)*r*.98-.02)
    q = Part('t'); surf(q, cp, 26, 12, 'CP', False, None, .016); q.sel = None; q.flush()
    for f in q.bm.faces:
        c_ = f.calc_center_median(); f.normal_update()
        if f.normal.dot(V((c_.x,0,c_.z))) < 0 and abs(f.normal.y) < .8: f.material_index = idx('CPD')
    me = bpy.data.meshes.new('t'); q.bm.to_mesh(me); h.q.from_mesh(me); h.tube([cp(u,0) for u in np.linspace(0,1,13)],.034,'Y',9,2); h.tube([cp(u,1) for u in np.linspace(0,1,21)],.014,'Y',6,2)
    b = V(cp(.5,.42)); puff(h, T(b.x,b.y,b.z-.012)@RX(-.27)@RY(pi), starP(.150,.5,.14), .026, 'Y')
    for s in (0,1): h.ball(cp(s,0),.046,'YE',12)
    h.xf(T(*(-O_))); put(h,50)
    # 요정 날개 (오른쪽 하나, 왼쪽은 뒤집어 씀. 축은 등)
    h = Part('d_wing'); hm = Part('d_wingM')
    for pts in ([(0,0),(.10,.16),(.26,.40),(.46,.56),(.62,.56),(.68,.42),(.60,.22),(.38,.06),(.14,-.02)],[(0,-.02),(.18,-.06),(.36,-.10),(.50,-.20),(.50,-.34),(.38,-.42),(.22,-.34),(.08,-.16)]):
        rp = rounded(pts,.12,3); W_ = lambda x,y: (x,y,-.10*x-.18*x*x); h.tube([W_(*q_) for q_ in rp]+[W_(*rp[0])],.0145,'WGE',6,1); tip = max(pts,key=lambda q_: abs(q_[0])+abs(q_[1]))
        for k in (.55,.85): h.tube([W_(0,0),W_(tip[0]*k*.55,tip[1]*k*(.75 if k<.6 else .5)),W_(tip[0]*k,tip[1]*k*(1.05 if k<.6 else .78))],.008,'WGE',5,3)
        bm = bmesh.new(); vs = [bm.verts.new(W_(*q_)) for q_ in rp]; c0 = bm.verts.new(W_(sum(q_[0] for q_ in rp)/len(rp),sum(q_[1] for q_ in rp)/len(rp)))
        for i in range(len(vs)): bm.faces.new((vs[i],vs[(i+1)%len(vs)],c0))
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces); hm._put(bm,'WG')
        for x,y,r in ((tip[0]*.80,tip[1]*.80,.030),(tip[0]*.55,tip[1]*.62,.022)): h.ball(W_(x,y),r,'WG',8,(1,1,.35))
    put(h); put(hm)
    # 꼬리 (꼬리 잡기 판, 축 (0,.5,-.45))
    h = Part('tail'); ST = ['TO','CH','TO','CH','TO','CH']; sweep(h, [(0,-.02,.03),(.01,.0,-.15),(.07,.07,-.35),(.21,.26,-.52),(.35,.52,-.57),(.42,.77,-.52),(.40,.97,-.44)],[.055,.115,.172,.205,.200,.145,.006], lambda t: ST[min(5,int(t*6))], 28, 7, None, (1,1), lambda u,t: .085*math.cos(2*pi*(u*7+t*1.1))+.035*math.sin(t*40+u*12)); put(h,70)
for w_ in (face,hat,deco):
    if want('wear') or 'wear.'+w_.__name__ in ARG: section('wear_'+w_.__name__, w_)
# ================================================================= 장애물
def course(put):
    q = Part('cube'); kl, kit.LITE = kit.LITE, False; q.box((0,0,0),(2,2,2),'P',.5,1 if kl else 3,wear=False); kit.LITE = kl; put(q,80)        # 늘여 쓰는 둥근 상자 (모서리 .5)
    q = Part('tube'); q.lathe([(0,-.5)]+[(1-.30*(1-math.sin(a*pi/2/6))**1.6 if a else .55, -.5+.16*a/6) for a in range(7)]+[(1,0)]+[(1-.30*(1-math.sin(a*pi/2/6))**1.6 if a else .55, .5-.16*a/6) for a in range(6,-1,-1)]+[(0,.5)],'P',20,'X'); put(q,60)   # 바람 넣은 막대 한 칸 (반지름 1, 길이 1)
    q = Part('knob'); q.ball((0,0,0),1,'P',22); q._torus((0,0,0),1.0,.05,'PD',28,6,'X'); put(q)
    # 회전 막대 기둥: 밑(0.32), 가운데(1), 위
    q = Part('hubA'); q.lathe([(0,0),(.80,0),(.86,.03),(.86,.13),(.80,.17),(.74,.19),(.70,.24),(.70,.32),(0,.32)],'V',32)
    for i in range(8): a = i*pi/4; q.ball((math.sin(a)*.79,.165,math.cos(a)*.79),.045,'YE',12,(1,.7,1))
    put(q); q = Part('hubB'); q.lathe([(.70,0),(.70,1)],'V',32); 
    for i in range(8): a = i*pi/4+pi/8; q.box((math.sin(a)*.70,.5,math.cos(a)*.70),(.17,1.0,.05),'VE',.02,2,(0,a,0))
    put(q); q = Part('hubC'); q.lathe([(.70,-.06),(.78,-.05),(.80,0),(.78,.05),(.70,.07,'Y'),(.66,.20,'Y'),(.52,.31,'Y'),(.30,.375,'Y'),(0,.39,'Y')],'W',36); star(q,(0,.375,0),.30,.07,'R','Y'); put(q)
    # 문 (폭 2.88, 높이 3.3)
    q = Part('door'); q.box((0,1.65,0),(2.84,3.26,.36),'R',.13,4,wear=False); 
    for s in (-1,1):
        q.box((0,2.36,s*.175),(2.14,1.24,.10),'RE',.05,3,wear=False); q.box((0,.82,s*.175),(2.14,1.22,.10),'RE',.05,3,wear=False); star(q,(0,2.36,s*.22),.44,.09,'W','Z' if s>0 else '-Z')
        q._torus((.98,1.56,s*.20),.13,.035,'YD',20,8,'Z'); q.ball((.98,1.56,s*.27),.135,'Y',20)
        for x in (-1.24,1.24):
            for y in (.22,3.08): q.ball((x,y,s*.18),.055,'YE',12,(1,1,.6))
    put(q)
    # 출발 문 한 칸 (2m)
    for nm, a, b in (('gateA','R','W'),('gateB','W','R')):
        q = Part(nm); q.box((0,.62,0),(1.96,.86,.34),a,.15,4,wear=False); q.box((0,.13,0),(1.9,.2,.26),'V',.05,2)
        for s in (-1,1): star(q,(0,.62,s*.165),.26,.07,b if a=='R' else 'R','Z' if s>0 else '-Z')
        put(q)
    q = Part('arch')                                                # 도착 문: 바람 넣은 아치 (폭 16.8, 안쪽 높이 5.6)
    pts = [(-8.4,0,0),(-8.4,1.2,0),(-8.4,2.4,0),(-8.4,3.6,0),(-8.4,4.8,0),(-8.05,5.95,0),(-7.1,6.75,0),(-5.8,7.05,0)]+[(x,7.1,0) for x in (-4.2,-2.6,-.9,.9,2.6,4.2)]+[(5.8,7.05,0),(7.1,6.75,0),(8.05,5.95,0),(8.4,4.8,0),(8.4,3.6,0),(8.4,2.4,0),(8.4,1.2,0),(8.4,0,0)]
    for i in range(len(pts)-1):
        a, b = V(pts[i]), V(pts[i+1]); d = b-a; r = V((1,0,0)).rotation_difference(d).to_matrix().to_4x4(); L = d.length; bm = bmesh.new(); 
        t = Part('t'); t.lathe([(.36,-.5*L*1.03),(.50,-.40*L),(.555,-.22*L),(.57,0),(.555,.22*L),(.50,.40*L),(.36,.5*L*1.03)],'R' if i%2==0 else 'W',22,'X'); t.xf(Matrix.Translation((a+b)/2) @ r); me = bpy.data.meshes.new('t'); t.bm.to_mesh(me); q.q.from_mesh(me); bm.free()
    for s in (-1,1): q.lathe([(0,0),(.85,0),(.92,.06),(.92,.30),(.80,.42),(0,.42)],'V',28,'Y',(s*8.4,0,0)); star(q,(s*7.72,6.42,.52),.62,.2,'Y'); star(q,(s*7.72,6.42,-.52),.62,.2,'Y','-Z')
    for i in range(14):
        for k in range(2): 
            for s in (-1,1): q.box((-4.55+i*.7,5.55+k*.62,s*.09),(.7,.62,.04),'K' if (i+k)%2 else 'W',0,1)
    q.box((0,5.86,0),(9.96,1.40,.15),'Y',.06,3); 
    for x in (-3.6,0,3.6): q.cyl((x,6.6,0),.06,.4,'V',10)
    put(q,45)
    # 흔들 망치: 틀(높이 6.4)과 망치(길이 5.2, 반지름 1.15)
    q = Part('hamF'); 
    for s in (-1,1): 
        q.lathe([(0,0),(.46,0),(.50,.05),(.50,.16),(.40,.24),(.25,.30),(.235,.5),(.235,6.2),(.30,6.25),(.33,6.4),(.30,6.6),(.16,6.68),(0,6.69)],'V',22,'Y',(0,0,s*1.25))
        for y in (1.4,2.8,4.2): q.lathe([(.235,-.16),(.268,-.13),(.275,0),(.268,.13),(.235,.16)],'W',22,'Y',(0,y,s*1.25))
        q.ball((0,6.4,s*1.53),.16,'Y',16)
    q.lathe([(0,-1.25),(.24,-1.25),(.24,-.98),(.24,-.6),(.24,.6),(.24,.98),(.24,1.25),(0,1.25)],'VE',20,'Z',(0,6.4,0)); put(q)
    q = Part('ham'); q.lathe([(0,-.3),(.36,-.3),(.40,-.24),(.40,.24),(.36,.3),(0,.3)],'Y',24,'Z'); q.lathe([(0,-4.4)]+[(.13,y) for y in (-4.4,-4.02,-3.99,-3.45,-3.42,-3.23,-3.2,-2.7,-2.67,-2.48,-2.45,-1.95,-1.92,-1.73,-1.7,-1.2,-1.17,-.98,-.72,-.5,-.2)]+[(0,-.2)],'W',16)
    for i in range(5): q.lathe([(.13,-.22),(.158,-.18),(.158,.18),(.13,.22)],'R',16,'Y',(0,-.95-i*.75,0))
    c = (0,-5.2,0); q.lathe([(0,-1.22,'YE'),(.52,-1.22,'Y'),(.86,-1.17,'Y'),(1.0,-1.05,'Y'),(1.04,-.92,'Y'),(1.0,-.78,'YD'),(.90,-.72,'R'),(.95,-.5,'R'),(.97,0,'R'),(.95,.5,'R'),(.90,.72,'YD'),(1.0,.78,'Y'),(1.04,.92,'Y'),(1.0,1.05,'Y'),(.86,1.17,'Y'),(.52,1.22,'YE'),(0,1.22)],'R',36,'X',c)
    for x in (-.36,.36): q._torus((x,-5.2,0),.955,.045,'RE',36,8,'X')
    star(q,(1.20,-5.2,0),.50,.10,'W','X'); star(q,(-1.20,-5.2,0),.50,.10,'W','-X'); q.lathe([(.13,-4.35),(.24,-4.3),(.26,-4.2),(.24,-4.1),(.13,-4.05)],'YD',18); put(q)
    # 튕기는 기둥 (반지름 1)
    q = Part('bump'); q.lathe([(0,0),(1.08,0),(1.12,.05),(1.12,.12),(1.05,.17),(.93,.20,'B'),(.90,.32,'B'),(.93,.42,'W'),(1.05,.47,'W'),(1.10,.60,'W'),(1.05,.73,'W'),(.93,.78,'B'),(.90,.88,'B'),(.94,.98,'R'),(1.03,1.03,'R'),(1.05,1.12,'R'),(.97,1.30,'R'),(.76,1.47,'R'),(.45,1.58,'R'),(0,1.63,'R')],'V',40); star(q,(0,1.60,0),.40,.07,'Y','Y',.5,.3)
    for i in range(8): a = i*pi/4; q.ball((math.sin(a)*.84,1.42,math.cos(a)*.84),.085,'W',12,(1,.6,1))
    put(q)
    # 구르는 공 (반지름 1): 여섯 쪽 비치볼
    q = Part('ball'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=24 if kit.LITE else 36,v_segments=12 if kit.LITE else 22,radius=1); bmesh.ops.transform(bm,matrix=Matrix.Rotation(pi/2,4,'Y'),verts=bm.verts)
    for f in bm.faces:
        c = f.calc_center_median(); a = math.atan2(c.y,c.z)%(2*pi); f.material_index = kit.KEYS.index('W' if abs(c.x)>.93 or int(a/(pi/3))%2 else 'P')
    q._put(bm,None); 
    for i in range(6): a = i*pi/3; q.tube([(math.cos(t)*1.0,math.sin(t)*1.0*math.sin(a),math.sin(t)*1.0*math.cos(a)) for t in np.linspace(.36,pi-.36,9)],.018,'PD',6,3)
    for s in (-1,1): star(q,(s*.965,0,0),.24,.06,'Y','X' if s>0 else '-X')
    put(q)
    # 기우는 발판의 축 끝 마개, 코스 옆면 장식(2m), 받침 기둥 한 칸
    q = Part('capE'); q.lathe([(0,-.14),(.34,-.14),(.40,-.08),(.40,.08),(.34,.14),(0,.17)],'Y',22); put(q)
    q = Part('skirt')                                              # 받침 옆 장식
    if kit.LITE: q.box((0,0,0),(1.94,.86,.22),'V',.08,1,wear=False); puff(q,T(0,0,.105),circP(.31,20),.01,'Y',((1,0),),dome=0); star(q,(0,0,.10),.23,.06,'YE')
    else:
        q.box((0,0,0),(1.94,.86,.22),'V',.09,2,wear=False); q._torus((0,0,.10),.27,.045,'Y',18,5,'Z'); star(q,(0,0,.09),.22,.07,'YE')
        for x in (-1,1): q.ball((x*.72,0,.11),.075,'W',8,(1,1,.6))
    put(q)
    q = Part('pillar'); q.lathe([(.62,0),(.80,.06),(.88,.3),(.90,.8),(.90,1.2),(.88,1.7),(.80,1.94),(.62,2)],'P',16); put(q)
    q = Part('edge'); q.lathe([(.55,-.5),(.86,-.47),(1,-.36),(1,.36),(.86,.47),(.55,.5)],'P',12,'X'); put(q,60)     # 바닥 옆 바람관 한 칸
    # 풍선, 열기구
    q = Part('balloon'); q.lathe([(0,-1.12),(.05,-1.10),(.13,-1.13),(.15,-1.10),(.06,-1.02),(.16,-.95),(.42,-.80),(.70,-.52),(.90,-.18),(.98,.16),(.95,.45),(.80,.74),(.55,.95),(.28,1.05),(0,1.08)],'P',28); q.tube([(0,-1.1,0),(.06,-1.6,.02),(-.05,-2.2,-.02),(.05,-2.8,.02),(0,-3.4,0)],.014,'W',5,3); put(q)
    q = Part('hotair'); n = 24 if kit.LITE else 48; prof = [(.55,-4.1),(.75,-3.9),(1.6,-3.0),(2.6,-1.8),(3.4,-.4),(3.7,1.0),(3.5,2.3),(2.8,3.4),(1.7,4.1),(.6,4.4),(0,4.42)]; bm = bmesh.new(); R = []
    for r,y in prof: R.append([bm.verts.new((r*math.sin(2*pi*i/n)*(1+.045*abs(math.sin(4*2*pi*i/n))),y,r*math.cos(2*pi*i/n)*(1+.045*abs(math.sin(4*2*pi*i/n))))) for i in range(n)])
    for j in range(len(R)-1):
        for i in range(n): f = bm.faces.new((R[j][i],R[j][(i+1)%n],R[j+1][(i+1)%n],R[j+1][i])); f.material_index = kit.KEYS.index('YE' if j==4 else 'P' if (i//(n//8))%2 else 'W')
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.001); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); q._put(bm,None)
    q.box((0,-6.2,0),(1.5,1.1,1.5),'BK',.18,3,wear=False); q._torus((0,-5.62,0),.92,.11,'BKD',24,8,'Y'); q.lathe([(.55,-4.12),(.62,-4.1),(.62,-3.95)],'YD',24)
    for i in range(4): a = i*pi/2+pi/4; q.tube([(math.sin(a)*.95,-5.6,math.cos(a)*.95),(math.sin(a)*.6,-4.05,math.cos(a)*.6)],.035,'BKD',6,2)
    put(q,50)
if want('course'): section('course', course)

# ================================================================= 새 장애물과 소품
def props(put):
    # 선풍기 (바람은 +X 쪽, 날개 둘레 3.2, 가운데가 원점). 날개는 따로 돎
    q = Part('fanS'); ring = [(3.00,-.46),(3.18,-.52),(3.38,-.46),(3.44,-.28),(3.44,.28),(3.38,.46),(3.18,.52),(3.00,.46),(2.96,.2),(2.96,-.2)]
    surf(q, lambda u,v: (lambda r,x: (x,r*math.sin(2*pi*u),r*math.cos(2*pi*u)))(*ring[round(v*10)%10]), 64, 10, lambda u,v: 'R' if int(u*16)%2 else 'W', True)
    for x, nb, rr in ((.50,16,(1.05,1.75,2.45)),(-.50,8,(1.6,2.4))):
        for r in rr: q._torus((x,0,0),r,.030,'SE',40,5,'X')
        if kit.LITE: nb //= 2
        for i in range(nb): a = 2*pi*i/nb; q.tube([(x,math.sin(a)*.42,math.cos(a)*.42),(x+(.05 if x>0 else -.05),math.sin(a)*1.7,math.cos(a)*1.7),(x,math.sin(a)*3.06,math.cos(a)*3.06)],.030,'SE',5,2)
    q.lathe([(0,.44),(.40,.44),(.46,.48),(.46,.56),(.36,.64),(0,.67)],'R',28,'X'); star(q,(.64,0,0),.30,.07,'Y','X')
    q.lathe([(0,-1.36),(.40,-1.33),(.66,-1.20),(.76,-.95),(.78,-.50),(.70,-.42),(0,-.42)],'B',28,'X'); q._torus((-.95,0,0),.775,.05,'BE',28,6,'X')
    for s in (-1,1):
        q.lathe([(0,-.20),(.36,-.20),(.42,-.12),(.42,.12),(.36,.20),(0,.24)],'Y',22,'Z',(0,0,s*3.62)); sweep(q,[(0,0,s*3.66),(0,-1.7,s*3.58),(0,-3.1,s*2.7),(0,-3.95,s*1.25),(0,-4.15,0)],[.21,.23,.25,.27,.29],'V',12,4)
    q.lathe([(0,-3.75),(.42,-3.78),(.50,-3.95),(.55,-4.45),(.95,-4.62),(1.45,-4.78),(1.55,-4.95),(1.55,-5.20),(1.42,-5.30),(0,-5.30)],'V',30); q._torus((0,-4.80,0),1.44,.06,'Y',30,6,'Y'); put(q)
    q = Part('fanB')
    for i in range(4): puff(q, RX(i*pi/2)@T(0,1.62,0)@RY(pi/2)@RY(.46), rounded([(-.30,-1.30),(.30,-1.30),(.74,.62),(.52,1.22),(-.52,1.22),(-.74,.62)],.42,4), .055, 'Y' if i%2 else 'BE', ((1,0),(.985,.6),(.93,1.0)), True, .4)
    q.lathe([(0,-.34),(.40,-.34),(.46,-.26),(.46,.22),(.38,.32),(0,.36)],'RD',26,'X'); put(q)
    q = Part('streak'); ell3(q,I4,(1,.045,.045),'W',8); put(q)
    # 큰 눈덩이 (반지름 1)
    from mathutils import noise
    q = Part('snowb'); bm = bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=3 if kit.LITE else 5,radius=1)
    for v in bm.verts: d = v.co.normalized(); v.co = d*(.985+noise.noise(d*1.9)*.085+noise.noise(d*4.6+V((3,1,7)))*.045+(0 if kit.LITE else noise.noise(d*13)*.012))
    q._put(bm,'SN')
    for i,d in enumerate(fib(11)):
        if i in (0,5,10): continue
        a = V((d.x,d.y*.8,d.z)).normalized(); ell3(q, T(*(a*.965))@V((0,0,1)).rotation_difference(a).to_matrix().to_4x4()@RZ(i), (.085+.03*(i%3),.065+.02*(i%2),.045), 'SB', 9)
    for a,b in ((V((.55,.62,.56)),V((.30,.35,-.1))),(V((-.7,-.35,.62)),V((-.05,-.45,.2)))):
        a = a.normalized(); q.tube([a*.9,a*1.12+b*.10,a*1.24+b*.32],.026,'BK',6,2); q.tube([a*1.13+b*.12,a*1.28+b*.02],.017,'BK',5,1)
    put(q,70)
    # 육각 방석 (반지름 1, 높이 1. 게임에서 납작하게 씀)
    q = Part('hex'); hexP = [(math.sin(i*pi/3),math.cos(i*pi/3)) for i in range(6)][::-1]; RI = [(.80,-.5,'PD'),(.93,-.40,'P'),(.985,-.08,'P'),(.985,.22,'P'),(.955,.40,'P'),(.895,.495,'P'),(.80,.5,'PD'),(.765,.44,'PD'),(.725,.49,'P')] if not kit.LITE else [(.84,-.5,'P'),(.985,.1,'P'),(.93,.44,'P'),(.86,.5,'P')]
    pts = rounded(hexP,.17,1 if kit.LITE else 2); bm = bmesh.new(); R = [[bm.verts.new((x*r,y,z*r)) for x,z in pts] for r,y,_ in RI]; c0 = bm.verts.new((0,.5,0))
    for (a,b,mk) in zip(R,R[1:],[r[2] for r in RI]):
        for i in range(len(pts)): bm.faces.new((a[i],a[(i+1)%len(pts)],b[(i+1)%len(pts)],b[i])).material_index = idx(mk)
    for i in range(len(pts)): bm.faces.new((R[-1][i],R[-1][(i+1)%len(pts)],c0)).material_index = idx('P')
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if sum(f.normal.y*f.calc_area() for f in bm.faces if f.calc_center_median().y > .4) < 0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
    q._put(bm,None); put(q,60)
    # 그림 타일 (4.6m, 두께 1)과 그림 여섯 (동그라미·세모·네모·별·하트·마름모)
    UP = RX(-pi/2); sq = lambda h, r: rounded([(-h,-h),(h,-h),(h,h),(-h,h)],r,6)
    q = Part('pad'); puff(q,T(0,-1,0)@UP,sq(2.29,.45),1.0,'P',((.93,0),(.985,.05),(1,.16),(1,.80),(.99,.92),(.965,.985),(.945,1.0)),dome=0); puff(q,T(0,-.02,0)@UP,sq(1.97,.42),.03,'WE',((1,0),(.995,.7),(.985,1.0)),dome=0); put(q)
    q = Part('padB'); q.lathe([(1.2,-3.0),(1.35,-2.9),(1.35,-2.6),(.95,-2.35),(.7,-1.6),(.7,-1.25),(1.0,-1.05),(1.0,-1.0),(0,-1.0)],'V',24); put(q)
    s_ = 1.34; SY = [circP(s_*.82,36), rounded([(0,s_*.92),(-s_*.96,-s_*.72),(s_*.96,-s_*.72)],s_*.30,6), rounded([(-s_*.76,-s_*.76),(s_*.76,-s_*.76),(s_*.76,s_*.76),(-s_*.76,s_*.76)],s_*.26,6), starP(s_*.98,.50,.15,3), heartP(s_*.92,40), rounded([(0,s_),(-s_*.76,0),(0,-s_),(s_*.76,0)],s_*.24,6)]
    for i,pp in enumerate(SY): q = Part('sym%d'%i); puff(q,T(0,.008,0)@UP,grow(pp,.10),.022,'TK',((1,0),(.99,.8),(.98,1.0)),dome=0); puff(q,T(0,.020,0)@UP,pp,.050,'q%d'%i,((1,0),(.985,.55),(.95,.86),(.88,1.0)),dome=.12); put(q)
    # 고리 (반지름 1.25, 축 Z)
    for nm, A, B in (('hoop','HB','HW'),('hoopG','HG','HGD')):
        q = Part(nm); surf(q, lambda u,v: ((1.25+.145*math.cos(2*pi*v))*math.cos(2*pi*u),(1.25+.145*math.cos(2*pi*v))*math.sin(2*pi*u),.145*math.sin(2*pi*v)), 48, 10, lambda u,v: A if int(u*12)%2 else B, True)
        if nm == 'hoopG':
            for i in range(6): a = i*pi/3+pi/6; puff(q, T(math.cos(a)*1.25,math.sin(a)*1.25,0)@RZ(a-pi/2), starP(.27,.5,.14,1), .20, 'HGS', both=True)
        put(q,60)
    # 빛을 비추는 날개 등 (렌즈가 아래)
    q = Part('lamp'); q.lathe([(0,1.05),(.18,1.02),(.42,.90),(.62,.66),(.74,.34),(.80,.0),(.98,-.10),(1.04,-.20),(1.02,-.32),(.90,-.36),(.84,-.30)],'V',34); q._torus((0,.34,0),.76,.055,'Y',34,7,'Y'); q._torus((0,-.21,0),1.02,.075,'YE',34,8,'Y'); q.lathe([(0,-.36),(.42,-.34),(.76,-.27),(.88,-.22)],'LN',30); star(q,(0,.60,.62),.20,.07,'YE'); q.ball((0,1.10,0),.13,'R',14)
    for s in (-1,1):
        for k,(l,w) in enumerate(((1.10,.26),(.86,.22),(.60,.18))): ell3(q, T(s*.74,.42-.20*k,-.05)@RZ(s*(.62-.24*k))@T(s*l*.55,0,0), (l*.60,w*.62,.085), 'WE', 14)
    put(q)
    # 깃발: 받침과 깃대, 천은 따로(게임에서 물결)
    q = Part('flagP'); q.lathe([(0,0),(1.62,0),(1.72,.04),(1.72,.13),(1.62,.18),(1.36,.19,'Y'),(1.32,.22,'Y'),(1.32,.33,'YE'),(1.22,.38,'YE'),(.62,.39,'Y'),(.52,.44,'R'),(.46,.62,'R'),(.26,.72,'R'),(.16,.78,'R'),(0,.80)],'W',44)
    for i in range(10): a = i*pi/5; q.ball((math.sin(a)*1.54,.185,math.cos(a)*1.54),.065,'LY' if i%2 else 'RE',10,(1,.7,1))
    q.lathe([(.105,.75)]+[(.105,.75+i*.62) for i in range(1,8)]+[(0,5.12)],'W',16)
    for i in range(1,7,2): q.lathe([(.108,.75+i*.62),(.118,.78+i*.62),(.118,1.34+i*.62),(.108,1.37+i*.62)],'R',16)
    puff(q, T(0,5.52,0), starP(.44,.5,.14), .15, 'Y', both=True); q.ball((0,5.14,0),.15,'YE',16); put(q)
    q = Part('flagC'); surf(q, lambda u,v: (.10+2.35*u, -1.45+1.45*v, 0), 26, 10, lambda u,v: 'Y' if v < .1 or v > .9 or u > .955 else 'R', False, None, .035)
    for s in (1,-1): puff(q, T(1.20,-.725,s*.017)@(I4 if s>0 else RY(pi)), starP(.46,.5,.14,1), .035, 'W', ((1,0),(.97,.7),(.88,1.0)), dome=0)
    put(q)
    # 컨베이어 끝 굴림통 (축 Z, 반지름 1, 길이 1)
    q = Part('roller'); surf(q, lambda u,v: ((1.0 if int(u*48)%3 else .955)*math.sin(2*pi*u),(1.0 if int(u*48)%3 else .955)*math.cos(2*pi*u),v-.5), 48, 1, lambda u,v: 'V' if int(u*8)%2 else 'VE', True); put(q,30)
    q = Part('rollerE'); q.lathe([(0,-.5),(.80,-.5),(1.02,-.38),(1.08,-.1),(1.08,.1),(1.02,.38),(.80,.5),(.42,.5),(.36,.62),(0,.66)],'Y',26,'Z'); put(q)
    # 가운데 기둥(통 판과 섬), 눈밭 테두리
    q = Part('mast'); q.lathe([(0,-.5),(1,-.5),(1,.40),(1.6,.42,'Y'),(1.7,.46,'Y'),(1.2,.5,'Y'),(0,.5)],'V',14); put(q)
    q = Part('icerim'); nn = lambda u,k: noise.noise(V((math.cos(2*pi*u)*k,math.sin(2*pi*u)*k,3)))
    surf(q, lambda u,v: (lambda r,h: ((11.98+r*math.cos(2*pi*v))*math.sin(2*pi*u),-.36+h*math.sin(2*pi*v),(11.98+r*math.cos(2*pi*v))*math.cos(2*pi*u)))(.34+.20*nn(u,9)+.08*nn(u,24),.36+.10*nn(u,14)+.05*nn(u,31)), 160, 9, 'SN', True); put(q,70)
    # 시상대: 세 층 둥근 무대 (꼭대기 높이 1.0)와 풍선 아치
    q = Part('stage'); q.lathe([(0,0),(4.10,0),(4.28,.06),(4.28,.40),(4.12,.50),(3.72,.50,'RE'),(3.66,.46,'RE'),(3.60,.50,'W'),(3.36,.50,'W'),(3.36,.92,'YE'),(3.22,1.0,'YE'),(2.86,1.0,'Y'),(2.80,.965,'Y'),(2.74,1.0,'WE'),(0,1.0)],'R',64)
    for i in range(24): a = 2*pi*i/24; q.ball((math.sin(a)*4.27,.23,math.cos(a)*4.27),.105,'LY' if i%2 else 'WE',10)
    for i in range(12): a = 2*pi*(i+.5)/12; puff(q, RY(a)@T(0,.725,3.35), starP(.17,.5,.14,1), .05, 'R' if i%2 else 'W')
    puff(q, T(0,.985,0)@UP, starP(1.9,.5,.12), .02, 'Y', ((1,0),(.99,.7),(.98,1)), dome=0); put(q,45)
    q = Part('barch'); cols = ['R','Y','B','W','V','O','PK']; n_ = 44; import random; rr = random.Random(4)
    for i in range(n_):
        t = i/(n_-1); a = pi*t; x = -math.cos(a)*6.2; y = math.sin(a)**.8*6.6+.2
        for k in range(1 if kit.LITE else 2): r = (.62 if k == 0 else .40)*rr.uniform(.86,1.12); g = rr.random()*6.28; d = 0 if k == 0 else .52; ell3(q, T(x+math.cos(g)*d,y+math.sin(g)*d*.6,math.sin(g)*d*.9+(.18 if i%2 else -.18)), (r,r*1.08,r), cols[(i+k*3)%7]+('E' if cols[(i+k*3)%7]+'E' in kit.KEYS else ''), 16)
    put(q,60)
    # 납작한 그림 조각들: 별 단추(반지름 1), 알갱이 모양
    q = Part('badge'); q.lathe([(0,-.05),(1.0,-.05),(1.06,0),(1.06,.06),(.98,.11),(0,.11)],'P',30,'Z'); star(q,(0,0,.10),.72,.13,'W'); put(q)
    q = Part('starP'); star(q,(0,0,0),1.0,.20,'P'); put(q)
    q = Part('pStar'); puff(q, I4, [(math.sin(i*pi/5)*(1.25 if i%2==0 else .62),math.cos(i*pi/5)*(1.25 if i%2==0 else .62)) for i in range(10)][::-1], .30, 'P', ((1,0),), True, .6); put(q,20)
    q = Part('pHeart'); l_, kit.LITE = kit.LITE, True; puff(q, I4, heartP(1.15,28), .42, 'P', ((1,0),(.72,.8)), True, .2); kit.LITE = l_; put(q,70)
    q = Part('pBall'); bm = bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=1 if kit.LITE else 2,radius=.95); q._put(bm,'P'); put(q,180)
    q = Part('pConf'); q.box((0,0,0),(1.5,.9,.10),'P',0,1,wear=False); put(q)
if want('props'): section('props', props)

# ================================================================= 구름 세 가지 (너비 10 안팎)
if want('sky'):
    import random; items = []
    for i, B in enumerate(([(0,.6,0,2.2),(-2.3,.0,.2,1.6),(2.2,.1,-.1,1.8),(-3.9,-.4,0,1.0),(3.9,-.4,.2,1.1),(.9,1.5,-.2,1.5),(-1.1,1.1,.5,1.4)],[(0,.2,0,1.8),(1.9,.7,0,1.9),(-1.9,-.1,.2,1.4),(3.7,-.1,0,1.3),(-3.2,-.5,0,.9)],[(0,.9,0,2.5),(-2.6,.3,.3,1.9),(2.7,.2,0,1.7),(-4.5,-.3,0,1.2),(4.4,-.4,0,1.0),(-1.3,2.1,-.3,1.5),(1.4,1.7,.3,1.3)])):
        rr = random.Random(i+3); S = list(B)
        for x,y,z,r in B:
            for _ in range(5): a = rr.random()*6.28; e = rr.uniform(-.1,1.1); k = r*rr.uniform(.36,.52); S.append((x+math.cos(a)*math.cos(e)*r*.82,y+math.sin(e)*r*.82,z+math.sin(a)*math.cos(e)*r*.82,k))
        def F(P, S=S):
            d = np.full(len(P),9.)
            for x,y,z,r in S: d = smin(d, np.linalg.norm(P-np.array((x,y,z)),axis=1)-r, .34)
            return -smin(-d, P[:,1]+1.0, .5)
        for sf, vx, tr in (('',.16,2600),('~',.3,700)):
            o, P = skin(F,[((x,y,z),(r,r,r)) for x,y,z,r in S],vx,tr,'cloud%d%s'%(i,sf))
            for q in bpy.context.scene.objects: q.hide_render = q is not o; q.select_set(q is o)
            bpy.context.view_layer.objects.active = o; bpy.context.scene.world.light_settings.distance = 2.5; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
            one = np.ones(len(P)); items.append(('cloud%d%s'%(i,sf),o,np.stack([one]*4,1),np.stack([one*0,one*0,one*.95,one*0],1),grad(F,P,.02)))
    raw_export('sky', items)
