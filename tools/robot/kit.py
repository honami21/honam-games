# 스파이를 찾아라: 블렌더 모형 도구. 좌표는 게임과 같음(x 오른쪽, y 위, z 앞). 단위 m
import bpy, bmesh, math, json, struct, os, sys, gzip
from mathutils import Vector, Matrix
V = Vector
# 재료: (색 sRGB, 페인트 칸, 금속, 거칠기, 빛남)
MAT = {
 'P': ((.93,.93,.93),1,.25,.42,0), 'PE': ((1.0,1.0,1.0),1,.3,.30,0), 'PD': ((.70,.70,.70),1,.25,.55,0),
 'D': ((.23,.25,.29),0,.55,.5,0), 'DE': ((.36,.39,.44),0,.7,.38,0), 'K': ((.10,.11,.13),0,.1,.8,0), 'V': ((.03,.04,.06),0,.6,.12,0),
 'S': ((.62,.66,.72),0,.85,.34,0), 'SE': ((.78,.82,.88),0,.85,.26,0),
 'Y': ((.93,.68,.16),0,.2,.5,0), 'YE': ((1.0,.80,.32),0,.25,.4,0), 'O': ((.88,.36,.15),0,.2,.46,0), 'OE': ((.98,.52,.28),0,.25,.36,0),
 'B': ((.22,.40,.66),0,.25,.48,0), 'BE': ((.38,.56,.80),0,.3,.38,0), 'BD': ((.15,.27,.46),0,.25,.55,0),
 'T': ((.18,.58,.55),0,.25,.48,0), 'TE': ((.34,.72,.68),0,.25,.38,0), 'I': ((.33,.37,.44),0,.5,.55,0), 'IE': ((.46,.51,.58),0,.6,.42,0),
 'W': ((.52,.57,.65),0,.15,.72,0), 'WE': ((.60,.65,.72),0,.2,.6,0), 'WD': ((.33,.37,.44),0,.2,.68,0), 'WDE': ((.42,.47,.54),0,.25,.55,0),
 'R': ((.80,.13,.10),0,.1,.4,0), 'RE': ((.92,.28,.22),0,.1,.35,0), 'C': ((.74,.56,.35),0,0,.85,0), 'CE': ((.82,.65,.44),0,0,.8,0), 'CT': ((.88,.78,.58),0,0,.45,0), 'L': ((.92,.93,.94),0,0,.6,0),
 'G': ((.2,.75,.5),0,.1,.5,0), 'SKY': ((.62,.83,1.0),0,0,.4,1.0), 'LC': ((.44,.89,1.0),0,0,.4,1.0), 'LG': ((.33,.94,.63),0,0,.4,1.0), 'LA': ((1.0,.75,.25),0,0,.4,1.0),
}
MAT['AE'] = ((1,1,1),1,0,.4,1.0); MAT['WO'] = ((.62,.45,.27),0,0,.85,0); MAT['WOE'] = ((.72,.55,.35),0,0,.8,0); MAT['WOD'] = ((.47,.33,.19),0,0,.9,0); MAT['PB'] = ((.20,.38,.62),0,0,.45,0); MAT['PBE'] = ((.30,.50,.74),0,0,.4,0); MAT['PG'] = ((.36,.42,.40),0,0,.5,0); MAT['PGE'] = ((.46,.52,.50),0,0,.45,0); MAT['WH'] = ((.80,.83,.87),0,.15,.4,0); MAT['WHE'] = ((.90,.92,.95),0,.2,.34,0); MAT['LR'] = ((1.0,.30,.22),0,0,.4,1.0)
LITE = 'lite' in sys.argv       # 휴대폰과 멀리 있는 로봇용 가벼운 모형
KEYS = list(MAT)
edge = lambda m: m + 'E' if m + 'E' in MAT else m

class Part:
    def __init__(s, name): s.name = name; s.bm = bmesh.new(); s.q = bmesh.new(); s.nq = 0
    def _put(s, bm, m, mat=None):
        if mat is not None: bmesh.ops.transform(bm, matrix=mat, verts=bm.verts)
        if m:
            for f in bm.faces: f.material_index = KEYS.index(m)
        me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); s.q.from_mesh(me); bpy.data.meshes.remove(me); s.nq += 1
        if s.nq > 80: s.flush()
        return s
    def flush(s):                                        # 조금씩 모았다가 합침 (한 번에 붙이면 점점 느려짐)
        me = bpy.data.meshes.new('t'); s.q.to_mesh(me); s.q.free(); s.q = bmesh.new(); s.bm.from_mesh(me); bpy.data.meshes.remove(me); s.nq = 0; return s
    def box(s, c, d, m='D', r=.01, seg=2, rot=None, wear=True):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=d, verts=bm.verts)
        for f in bm.faces: f.material_index = KEYS.index(m)
        r = min(r, min(d) * .49)
        if LITE: seg = 1; r = 0 if r < .013 else r
        if r > 0:
            q = bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=seg, profile=.5, affect='EDGES')
            if wear:
                for f in q['faces']: f.material_index = KEYS.index(edge(m))
        M = Matrix.Translation(c)
        if rot: M = M @ Matrix.Rotation(rot[2],4,'Z') @ Matrix.Rotation(rot[1],4,'Y') @ Matrix.Rotation(rot[0],4,'X')
        return s._put(bm, None, M)
    def loft(s, secs, m='P', k=5, M=None, wear=()):
        # secs: (y, 너비, 깊이, 모서리, [cx, cz])
        if LITE: k = max(1, k-3)
        bm = bmesh.new(); rings = []
        for q in secs:
            y, w, d, r = q[:4]; cx, cz = (q[4], q[5]) if len(q) > 5 else (0, 0); r = min(r, w/2-.0005, d/2-.0005); ring = []
            for sx, sz, a0 in ((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
                for i in range(k+1):
                    a = math.radians(a0 + 90*i/k); ring.append(bm.verts.new((cx+sx*(w/2-r)+math.cos(a)*r, y, cz+sz*(d/2-r)+math.sin(a)*r)))
            rings.append(ring)
        n = len(rings[0])
        for j in range(len(rings)-1):
            for i in range(n):
                f = bm.faces.new((rings[j][i], rings[j+1][i], rings[j+1][(i+1)%n], rings[j][(i+1)%n])); f.material_index = KEYS.index(edge(m) if j in wear else m)
        for ring, rev in ((rings[0],0),(rings[-1],1)):
            f = bm.faces.new(ring if not rev else ring[::-1]); f.material_index = KEYS.index(m)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return s._put(bm, None, M)
    def lathe(s, prof, m='D', n=20, axis='Y', at=(0,0,0), a0=0, a1=360):
        # prof: (반지름, 높이[, 재료])  축 둘레로 돌림
        if LITE: n = max(6, round(n*.5))
        bm = bmesh.new(); full = abs(a1-a0) >= 360; cnt = n if full else n+1; R = []
        for p in prof:
            R.append([bm.verts.new((p[0]*math.sin(math.radians(a0+(a1-a0)*i/n)), p[1], p[0]*math.cos(math.radians(a0+(a1-a0)*i/n)))) for i in range(cnt)] if p[0] > 1e-5 else [bm.verts.new((0,p[1],0))]*cnt)
        for j in range(len(prof)-1):
            for i in range(n):
                a, b = i, (i+1) % cnt; vs = []
                for v in (R[j][a], R[j][b], R[j+1][b], R[j+1][a]):
                    if v not in vs: vs.append(v)
                if len(vs) < 3: continue
                f = bm.faces.new(vs); f.material_index = KEYS.index(prof[j][2] if len(prof[j]) > 2 else m)
        if full:
            for r, rev in ((R[0],1),(R[-1],0)):
                if len(set(r)) > 2: bm.faces.new(r[::-1] if rev else r).material_index = KEYS.index(m)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        M = {'Y': Matrix.Identity(4), 'X': Matrix.Rotation(-math.pi/2,4,'Z'), 'Z': Matrix.Rotation(math.pi/2,4,'X')}[axis]
        return s._put(bm, None, Matrix.Translation(at) @ M)
    def cyl(s, c, r, h, m='D', n=16, axis='Y', b=.006, r1=None):
        r1 = r if r1 is None else r1
        if LITE and b < .013: return s.lathe([(0,-h/2),(r,-h/2),(r1,h/2),(0,h/2)], m, n, axis, c)
        e = edge(m); b = min(b, h*.4, r*.6, r1*.6)
        return s.lathe([(0,-h/2,m),(r-b,-h/2,e),(r,-h/2+b,m),(r1,h/2-b,e),(r1-b,h/2,m),(0,h/2,m)], m, n, axis, c)
    def ball(s, c, r, m='D', n=16, sc=(1,1,1)):
        n = max(8, n//2) if LITE else n; bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=max(6,n//2+1), radius=r); return s._put(bm, m, Matrix.Translation(c) @ Matrix.Diagonal((*sc,1)))
    def ring(s, c, R, r, m='S', n=24, k=6, axis='Y'):
        return s.lathe([(R+r*math.cos(2*math.pi*i/k), r*math.sin(2*math.pi*i/k)) for i in range(k)]+[(R+r, 0)], m, n, axis, c) if False else s._torus(c,R,r,m,n,k,axis)
    def _torus(s, c, R, r, m, n, k, axis):
        if LITE: n = max(8, round(n*.5)); k = 3
        bm = bmesh.new(); g = [[bm.verts.new(((R+r*math.cos(2*math.pi*j/k))*math.sin(2*math.pi*i/n), r*math.sin(2*math.pi*j/k), (R+r*math.cos(2*math.pi*j/k))*math.cos(2*math.pi*i/n))) for j in range(k)] for i in range(n)]
        for i in range(n):
            for j in range(k): bm.faces.new((g[i][j], g[(i+1)%n][j], g[(i+1)%n][(j+1)%k], g[i][(j+1)%k]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        M = {'Y': Matrix.Identity(4), 'X': Matrix.Rotation(-math.pi/2,4,'Z'), 'Z': Matrix.Rotation(math.pi/2,4,'X')}[axis]
        return s._put(bm, m, Matrix.Translation(c) @ M)
    def tube(s, pts, r, m='K', k=6, sm=4):
        if LITE: k, sm = 4, 2
        P = [V(p) for p in pts]; Q = []
        for i in range(len(P)-1):                       # 매끈한 곡선으로
            a, b, c, d = P[max(i-1,0)], P[i], P[i+1], P[min(i+2,len(P)-1)]
            for t in [j/sm for j in range(sm)]: Q.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
        Q.append(P[-1]); bm = bmesh.new(); R = []; up = None
        for i, q in enumerate(Q):
            t = (Q[min(i+1,len(Q)-1)]-Q[max(i-1,0)]).normalized(); up = (V((0,1,0)) if abs(t.y) < .9 else V((1,0,0))) if up is None else up
            x = t.cross(up).normalized(); up = x.cross(t).normalized(); R.append([bm.verts.new(q+(x*math.cos(2*math.pi*j/k)+up*math.sin(2*math.pi*j/k))*r) for j in range(k)])
        for i in range(len(R)-1):
            for j in range(k): bm.faces.new((R[i][j],R[i+1][j],R[i+1][(j+1)%k],R[i][(j+1)%k]))
        bm.faces.new(R[0]); bm.faces.new(R[-1][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return s._put(bm, m)
    def bolt(s, c, ax='Z', r=.018, m='S', h=.012):
        if LITE: return s
        bm = bmesh.new(); a = [bm.verts.new((r*math.cos(i*math.pi/3), -.004, r*math.sin(i*math.pi/3))) for i in range(6)]; b = [bm.verts.new((r*.86*math.cos(i*math.pi/3), h, r*.86*math.sin(i*math.pi/3))) for i in range(6)]
        for i in range(6): bm.faces.new((a[i], b[i], b[(i+1)%6], a[(i+1)%6]))
        bm.faces.new(b[::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if sum(f.normal.y for f in bm.faces if len(f.verts) == 6) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        M = {'Y': Matrix.Identity(4), '-Y': Matrix.Rotation(math.pi,4,'X'), 'X': Matrix.Rotation(-math.pi/2,4,'Z'), '-X': Matrix.Rotation(math.pi/2,4,'Z'), 'Z': Matrix.Rotation(math.pi/2,4,'X'), '-Z': Matrix.Rotation(-math.pi/2,4,'X')}[ax]
        return s._put(bm, m, Matrix.Translation(c) @ M)
    def corr(s, x0, x1, y0, y1, z, m='W', p=.30, d=.05, M=None, ys=2):
        # 골판: x 로 늘어서고 +z 를 봄
        if LITE: p *= 1.7; ys = 1
        n = max(1, round((x1-x0)/p)); p = (x1-x0)/n; X = []
        for i in range(n): a = x0+i*p; X += [(a,0),(a+p*.22,0),(a+p*.34,d),(a+p*.88,d)]
        X.append((x1,0)); bm = bmesh.new(); R = [[bm.verts.new((x, y0+(y1-y0)*j/ys, z+q)) for x, q in X] for j in range(ys+1)]
        for j in range(ys):
            for i in range(len(X)-1): f = bm.faces.new((R[j][i],R[j][i+1],R[j+1][i+1],R[j+1][i])); f.material_index = KEYS.index(m if X[i][1] or X[i+1][1] else m+'D' if m+'D' in MAT else m)
        return s._put(bm, None, M)
    def xf(s, M): s.flush(); bmesh.ops.transform(s.bm, matrix=M, verts=s.bm.verts); return s
    def mirror(s, name):
        s.flush(); p = Part(name); p.bm = s.bm.copy(); bmesh.ops.scale(p.bm, vec=(-1,1,1), verts=p.bm.verts); bmesh.ops.reverse_faces(p.bm, faces=p.bm.faces); return p
    def obj(s, at=(0,0,0), cut=0, ang=35):
        s.flush()
        if cut:                                          # 넓은 면은 잘라 그늘을 담을 점을 늘림
            for _ in range(6):
                es = [e for e in s.bm.edges if e.calc_length() > cut]
                if not es: break
                bmesh.ops.subdivide_edges(s.bm, edges=es, cuts=1, use_grid_fill=True)
            bmesh.ops.triangulate(s.bm, faces=[f for f in s.bm.faces if len(f.verts) > 4])
        me = bpy.data.meshes.new(s.name); s.bm.to_mesh(me)
        for k in KEYS: me.materials.append(bpy.data.materials.get(k) or bpy.data.materials.new(k))
        me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(ang))
        o = bpy.data.objects.new(s.name, me); bpy.context.scene.collection.objects.link(o); o.location = at
        a = me.color_attributes.new('ao', 'BYTE_COLOR', 'CORNER'); me.color_attributes.active_color = a
        m = o.modifiers.new('wn','WEIGHTED_NORMAL'); m.keep_sharp = True
        return o

def setup(samples=64, dist=.4):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_denoising = False
    s.world = s.world or bpy.data.worlds.new('w'); s.world.light_settings.distance = dist
    try:
        p = bpy.context.preferences.addons['cycles'].preferences
        for t in ('OPTIX','CUDA','HIP','ONEAPI'):
            try: p.compute_device_type = t; p.get_devices()
            except Exception: continue
            if any(d.type == t for d in p.devices):
                for d in p.devices: d.use = d.type == t
                s.cycles.device = 'GPU'; print('GPU', t); break
    except Exception as e: print('CPU', e)
def bake(objs, hide=()):
    for o in bpy.context.scene.objects: o.hide_render = o in hide; o.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')

def export(objs, path):
    dg = bpy.context.evaluated_depsgraph_get(); head = {}; blob = b''; rep = {}
    for o in objs:
        e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); cn = me.corner_normals; ao = me.color_attributes['ao'].data
        acc = {}; keyof = {}
        for p in me.polygons:
            for li in p.loop_indices:
                n = cn[li].vector; k = (me.loops[li].vertex_index, round(n.x*40), round(n.y*40), round(n.z*40), p.material_index); keyof[li] = k
                # sRGB 로 구운 값을 다시 밝기로
                c = ao[li].color[0]; a = acc.setdefault(k, [0,0,n.copy()]); a[0] += c; a[1] += 1
        ids = {}; vb = bytearray(); idx = []
        for t in me.loop_triangles:
            for li in t.loops:
                k = keyof[li]
                if k not in ids:
                    ids[k] = len(ids); a = acc[k]; co = me.vertices[k[0]].co; n = a[2]; c, pa, mt, ro, em = MAT[KEYS[k[4]]]; f = lambda v: max(0, min(255, round(v*255)))
                    vb += struct.pack('<3f4b4B4B', *[round(q*4096)/4096 for q in co], *[max(-127,min(127,round(v*127))) for v in n], 0, f(c[0]), f(c[1]), f(c[2]), f(a[0]/a[1]), f(pa), f(mt), f(ro), f(em))
                idx.append(ids[k])
        ib = struct.pack('<%dI' % len(idx), *idx); head[o.name] = {'v': len(ids), 'n': len(idx), 'o': len(blob)}; blob += bytes(vb) + ib; rep[o.name] = len(idx)//3; e.to_mesh_clear()
    h = json.dumps(head).encode(); h += b' ' * (-(len(h)+4) % 4); raw = struct.pack('<I', len(h)) + h + blob; path = path.replace('.bin', '-lite.bin') if LITE else path; open(path, 'wb').write(raw); open(path.replace('.bin','.gz'), 'wb').write(gzip.compress(raw, 9, mtime=0)); print('EXPORT', os.path.basename(path), len(raw)//1024, 'KB gz', os.path.getsize(path.replace('.bin','.gz'))//1024, rep, 'total', sum(rep.values()))
