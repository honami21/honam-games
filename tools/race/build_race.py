# 꽈당 서바이벌: 블렌더 모형 (몽실이, 장애물, 배경). 좌표는 게임과 같음(x 오른쪽, y 위, z 앞), 단위 m
# 만들기: python run_in_blender.py --empty tools/race/build_race.py -- [player] [course] [sky]   (안 적으면 전부)
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'robot'))
import kit; from kit import *
import numpy as np
hx = lambda h: tuple(int(h[i:i+2],16)/255 for i in (1,3,5))
# 재료: 색, 칠(1이면 게임에서 색을 바꿈), 금속, 거칠기, 빛남
M_ = {'P':('#ffffff',1,.42), 'PE':('#ffffff',1,.36), 'PD':('#c9c9c9',1,.5), 'W':('#ffffff',0,.4), 'WE':('#ffffff',0,.34), 'WD':('#e4def2',0,.5),
 'R':('#ff4f86',0,.38), 'RE':('#ff78a3',0,.32), 'RD':('#d93470',0,.45), 'Y':('#ffc928',0,.36), 'YE':('#ffdb63',0,.3), 'YD':('#f0a516',0,.42),
 'B':('#4cc9f5',0,.38), 'BE':('#86dffc',0,.32), 'V':('#6a5bd0',0,.45), 'VE':('#8b7de8',0,.38), 'VD':('#4b3ea6',0,.5), 'K':('#2b2350',0,.35), 'G':('#5fd69a',0,.4), 'O':('#ff9a4a',0,.4),
 'EW':('#ffffff',0,.18), 'EB':('#1d1738',0,.10), 'EH':('#ffffff',0,.2,1.0), 'N':('#2b2350',0,.22), 'AU':('#ffc12e',0,.22,0,.55), 'AUE':('#ffe08a',0,.18,0,.55), 'JR':('#ff3f74',0,.08), 'JB':('#43c6ff',0,.08), 'CB':('#3f74f5',0,.55), 'CBE':('#5d8dff',0,.5), 'CBD':('#2c55c4',0,.6), 'C':('#ffffff',0,.95), 'BK':('#b5793f',0,.8), 'BKD':('#8d5a2b',0,.85), 'S':('#cfd3e6',0,.3,0,.6)}
kit.MAT.clear(); kit.MAT.update({k:(hx(v[0]),v[1],v[4] if len(v)>4 else 0,v[2],v[3] if len(v)>3 else 0) for k,v in M_.items()}); kit.KEYS[:] = list(kit.MAT)
bpy.ops.wm.read_factory_settings(use_empty=True); setup(48,.6)
OUT = os.path.join(HERE,'..','..','race','models'); ARG = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []; want = lambda n: not ARG or n in ARG
pi = math.pi
def star(p, c, R, h, m='Y', ax='Z', k=.5, b=.25):                 # 통통한 별 (h 만큼 솟음)
    bm = bmesh.new(); pts = [(math.sin(i*pi/5)*(R if i%2==0 else R*k), math.cos(i*pi/5)*(R if i%2==0 else R*k)) for i in range(10)]
    lo = [bm.verts.new((x,y,0)) for x,y in pts]; mid = [bm.verts.new((x*.98,y*.98,h*.55)) for x,y in pts]; hi = [bm.verts.new((x*(1-b),y*(1-b),h)) for x,y in pts]; ct = bm.verts.new((0,0,h*1.12))
    for a,q in ((lo,mid),(mid,hi)):
        for i in range(10): bm.faces.new((a[i],q[i],q[(i+1)%10],a[(i+1)%10]))
    for i in range(10): bm.faces.new((hi[i],ct,hi[(i+1)%10]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if sum(f.normal.z for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    R_ = {'Z':Matrix.Identity(4),'-Z':Matrix.Rotation(pi,4,'Y'),'Y':Matrix.Rotation(-pi/2,4,'X'),'X':Matrix.Rotation(pi/2,4,'Y'),'-X':Matrix.Rotation(-pi/2,4,'Y')}[ax]
    return p._put(bm, m, Matrix.Translation(c) @ R_)
pill = lambda r, h, m, e, n=5, sq=1: [(0,-h/2,m)] + [(r-e+e*math.sin(a*pi/2/n), -h/2+e*sq*(1-math.cos(a*pi/2/n)), m) for a in range(n+1)] + [(r-e+e*math.cos(a*pi/2/n), h/2-e*sq*(1-math.sin(a*pi/2/n)), m) for a in range(n+1)] + [(0,h/2,m)]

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

# ================================================================= 몽실이
if want('player'):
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
    seeds = [((0,.64,0),(.52,.49,.48)),((0,.88,0),(.45,.41,.42)),((0,.755,.4),(.16,.11,.12)),((0,.4,-.5),(.11,.105,.105))]
    for s in (-1,1): seeds += [((s*.30,1.245,-.005),(.15,.155,.09)),((s*.47,.76,.01),(.12,.12,.12)),((s*.53,.67,.02),(.12,.12,.12)),((s*.6,.57,.035),(.125,.125,.125)),((s*.205,.24,0),(.13,.14,.13)),((s*.21,.115,.065),(.155,.11,.21))]
    st = lambda a,b,x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); items = []
    for nm, vox, tr in (('body',.017,7600),('body~',.03,2000)):
        o, P = skin(F, seeds, vox, tr, nm); rest = smin(smin(B0(P),MZ(P),.045),EAR(P),.05)
        wa = st(.06,-.06,ARM(P)-rest); wl = st(.05,-.05,LEG(P)-rest); foot = st(.17,.13,P[:,1])*st(.02,-.0,LEG(P)-rest-.02)
        for q in bpy.context.scene.objects: q.hide_render = q is not o; q.select_set(q is o)
        bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
        ear = st(.02,-.02,EAR(P)-smin(B0(P),ARM(P),.01)); items.append((nm,o,np.stack([wa,wl,foot,ear],1),np.stack([wa*0+1,wa*0,ear,wa*0],1),grad(F,P)))
    raw_export('player', items); print('몸 앞면', [round(float(z),3) for z in ()])
    for q in list(bpy.context.scene.objects): bpy.data.objects.remove(q)
    # 얼굴과 모자 (몸에 맞춰 자리를 잡음)
    def front(x, y):                                              # 그 자리의 몸 앞면 z 와 법선
        z = .7
        for _ in range(60): z -= float(F(np.array([[x,y,z]]))[0])*.8
        return z, V(grad(F,np.array([[x,y,z]]))[0])
    def disc(p, x, y, rx, ry, h, m, off=0, n=24):                 # 몸에 붙는 볼록한 단추 모양
        z, N = front(x,y); N = V((N.x*.75,N.y*.35,N.z)).normalized(); q = V((0,0,1)).rotation_difference(N).to_matrix().to_4x4(); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=n,v_segments=n//2,radius=1)
        return p._put(bm, m, Matrix.Translation(V((x,y,z))+N*off) @ q @ Matrix.Diagonal((rx,ry,h,1)))
    O = []; put = lambda p, ang=40: O.append(p.obj((len(O)*40,0,0),ang=ang)) or O[-1]      # 그늘을 구울 때 서로 가리지 않게 떨어뜨림
    f = Part('face')
    for s in (-1,1):
        disc(f, s*.165,.925,.118,.142,.05,'EW',.0,28); disc(f, s*.152,.918,.078,.100,.045,'EB',.017,26); disc(f, s*.152+.026,.953,.027,.031,.02,'EH',.055,14); disc(f, s*.152-.024,.884,.013,.015,.012,'EH',.056,10)
    disc(f, 0,.800,.052,.036,.034,'N',.006,20); put(f)
    mo = Part('mouth'); z,_ = front(0,.72); L = []
    for t in np.linspace(-1,1,13): x = t*.058; y = .728-.024*math.sin(abs(t)*pi)+(.012 if abs(t)<.05 else 0); L.append((x,y,front(x,y)[0]+.002))
    mo.tube(L,.0075,'N',6,2); put(mo)
    c = Part('crown'); c.lathe([(.225,1.235,'AU'),(.255,1.235,'AUE'),(.264,1.25,'AU'),(.264,1.275,'AUE'),(.250,1.29,'AU'),(.262,1.37,'AU'),(.240,1.37,'AU'),(.222,1.29,'AU'),(.222,1.235,'AU')],'AU',40)
    for i in range(6):
        a = i*pi/3; u = V((math.sin(a),0,math.cos(a))); w = V((math.cos(a),0,-math.sin(a))); bm = bmesh.new()
        A = [[bm.verts.new(u*(.262-.0*0+dr+y*.10)+w*x*(1-abs(dr)*0)+V((0,1.36+y,0))-u*(.262-math.sqrt(max(.262**2-x*x,0)))) for x,y in ((-.125,0),(-.06,.035),(-.02,.12),(0,.155),(.02,.12),(.06,.035),(.125,0))] for dr in (0,-.026)]
        for q,rv in ((A[0],1),(A[1],0)): bm.faces.new(q[::-1] if rv else q)
        for k in range(6): bm.faces.new((A[0][k],A[0][k+1],A[1][k+1],A[1][k]))
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces); c._put(bm,'AU'); c.ball(u*.268+V((0,1.535,0)),.032,'AUE',16)
        c.ball(u*.262+V((0,1.33,0)),.027,'JR' if i%2==0 else 'JB',14,(1,1.2,1))
    put(c,35)
    h = Part('cap'); prof = [(0,1.475),(.09,1.468),(.18,1.44),(.26,1.385),(.315,1.31),(.338,1.235),(.342,1.17),(.33,1.155),(.31,1.17)]; h.lathe([(r,y,'CB') for r,y in prof][::-1],'CB',40)
    for i in range(6): a = i*pi/3+pi/6; h.tube([(math.sin(a)*(r+.003),y+.002,math.cos(a)*(r+.003)) for r,y in prof[1:7]],.0055,'CBE',5,3)
    h.ball((0,1.478,0),.032,'CBE',14,(1,.6,1)); h.ring((0,1.172,0),.340,.010,'CBD','Y') if False else h._torus((0,1.172,0),.339,.010,'CBD',40,6,'Y')
    bm = bmesh.new(); g = []
    for i in range(17):
        a = math.radians(-62+124*i/16); row = []
        for k,(dr,dy) in enumerate(((0,.012),(.10,.010),(.18,-.004),(.225,-.024),(.23,-.034),(.18,-.022),(.10,-.008),(0,-.006))): e = math.cos(a*1.05)**.6; r = .325+dr*e; row.append(bm.verts.new((math.sin(a)*r,1.185+dy*1.2-abs(math.sin(a))*.035,math.cos(a)*r)))
        g.append(row)
    for i in range(16):
        for k in range(7): bm.faces.new((g[i][k],g[i+1][k],g[i+1][k+1],g[i][k+1]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); h._put(bm,'CBD'); star(h,(0,1.315,.302),.062,.022,'W','Z')
    put(h,40); bake(O); export(O, os.path.join(OUT,'wear.bin'))
    for q in list(bpy.context.scene.objects): bpy.data.objects.remove(q)

# ================================================================= 장애물
if want('course'):
    O = []; put = lambda p, ang=40: O.append(p.obj((len(O)*40,0,0),ang=ang)) or O[-1]      # 그늘을 구울 때 서로 가리지 않게 떨어뜨림
    q = Part('cube'); q.box((0,0,0),(2,2,2),'P',.5,5,wear=False); put(q)                           # 늘여 쓰는 둥근 상자 (모서리 .5)
    q = Part('cubeS'); q.box((0,0,0),(2,2,2),'P',.5,2,wear=False); put(q)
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
    q = Part('ball'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=36,v_segments=22,radius=1); bmesh.ops.transform(bm,matrix=Matrix.Rotation(pi/2,4,'Y'),verts=bm.verts)
    for f in bm.faces:
        c = f.calc_center_median(); a = math.atan2(c.y,c.z)%(2*pi); f.material_index = kit.KEYS.index('W' if abs(c.x)>.93 or int(a/(pi/3))%2 else 'P')
    q._put(bm,None); 
    for i in range(6): a = i*pi/3; q.tube([(math.cos(t)*1.0,math.sin(t)*1.0*math.sin(a),math.sin(t)*1.0*math.cos(a)) for t in np.linspace(.36,pi-.36,9)],.018,'PD',6,3)
    for s in (-1,1): star(q,(s*.965,0,0),.24,.06,'Y','X' if s>0 else '-X')
    put(q)
    # 기우는 발판의 축 끝 마개, 코스 옆면 장식(2m), 받침 기둥 한 칸
    q = Part('capE'); q.lathe([(0,-.14),(.34,-.14),(.40,-.08),(.40,.08),(.34,.14),(0,.17)],'Y',22); put(q)
    q = Part('skirt'); q.box((0,0,0),(1.94,.86,.22),'V',.09,3,wear=False); q._torus((0,0,.10),.27,.045,'Y',24,8,'Z'); star(q,(0,0,.09),.22,.07,'YE')
    for s in (-1,1): q.ball((s*.72,0,.11),.075,'W',12,(1,1,.6))
    put(q)
    q = Part('pillar'); q.lathe([(.62,0),(.80,.06),(.88,.3),(.90,.8),(.90,1.2),(.88,1.7),(.80,1.94),(.62,2)],'P',24); put(q)
    # 풍선, 열기구
    q = Part('balloon'); q.lathe([(0,-1.12),(.05,-1.10),(.13,-1.13),(.15,-1.10),(.06,-1.02),(.16,-.95),(.42,-.80),(.70,-.52),(.90,-.18),(.98,.16),(.95,.45),(.80,.74),(.55,.95),(.28,1.05),(0,1.08)],'P',28); q.tube([(0,-1.1,0),(.06,-1.6,.02),(-.05,-2.2,-.02),(.05,-2.8,.02),(0,-3.4,0)],.014,'W',5,3); put(q)
    q = Part('hotair'); n = 48; prof = [(.55,-4.1),(.75,-3.9),(1.6,-3.0),(2.6,-1.8),(3.4,-.4),(3.7,1.0),(3.5,2.3),(2.8,3.4),(1.7,4.1),(.6,4.4),(0,4.42)]; bm = bmesh.new(); R = []
    for r,y in prof: R.append([bm.verts.new((r*math.sin(2*pi*i/n)*(1+.045*abs(math.sin(4*2*pi*i/n))),y,r*math.cos(2*pi*i/n)*(1+.045*abs(math.sin(4*2*pi*i/n))))) for i in range(n)])
    for j in range(len(R)-1):
        for i in range(n): f = bm.faces.new((R[j][i],R[j][(i+1)%n],R[j+1][(i+1)%n],R[j+1][i])); f.material_index = kit.KEYS.index('YE' if j==4 else 'P' if (i//6)%2 else 'W')
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.001); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); q._put(bm,None)
    q.box((0,-6.2,0),(1.5,1.1,1.5),'BK',.18,3,wear=False); q._torus((0,-5.62,0),.92,.11,'BKD',24,8,'Y'); q.lathe([(.55,-4.12),(.62,-4.1),(.62,-3.95)],'YD',24)
    for i in range(4): a = i*pi/2+pi/4; q.tube([(math.sin(a)*.95,-5.6,math.cos(a)*.95),(math.sin(a)*.6,-4.05,math.cos(a)*.6)],.035,'BKD',6,2)
    put(q,50)
    bake(O); export(O, os.path.join(OUT,'course.bin'))
    for q in list(bpy.context.scene.objects): bpy.data.objects.remove(q)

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
        o, P = skin(F,[((x,y,z),(r,r,r)) for x,y,z,r in S],.16,3000,'cloud%d'%i)
        for q in bpy.context.scene.objects: q.hide_render = q is not o; q.select_set(q is o)
        bpy.context.view_layer.objects.active = o; bpy.context.scene.world.light_settings.distance = 2.5; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
        one = np.ones(len(P)); items.append(('cloud%d'%i,o,np.stack([one]*4,1),np.stack([one*0,one*0,one*.95,one*0],1),grad(F,P,.02)))
    raw_export('sky', items)
