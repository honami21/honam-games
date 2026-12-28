# -*- coding: utf-8 -*-
"""build_player.py 가 만든 player.blend 를 시안과 같은 무대에서 찍는다(앞, 비스듬히, 옆, 뒤).

  python run_in_blender.py --blend <player.blend> tools/disaster/render_sheet.py -- --out <폴더> [--only m|f] [--show body|clothes|hair|all] [--samples 40]

--show 로 몸만, 옷만, 머리카락만 따로 볼 수 있다(몸과 옷이 따로 떨어져 있는지 확인용).
"""
import bpy, math, json, os, sys
from mathutils import Vector

ARGV = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default=None):
    return ARGV[ARGV.index(name) + 1] if name in ARGV else default
OUT = os.path.abspath(arg('--out', '.')); ONLY = arg('--only'); SHOW = arg('--show', 'all'); SAMPLES = int(arg('--samples', '40'))
R = math.radians; sc = bpy.context.scene
os.makedirs(OUT, exist_ok=True)

def kind(name):
    piece = name.split('_', 2)[2]
    if piece.startswith('hair'): return 'hair'
    return 'body' if piece in ('skin', 'neck', 'hand', 'foot') else 'clothes'

def mat(name, hexc, rough=.9):
    m = bpy.data.materials.new(name); c = [((int(hexc[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (0, 2, 4)] + [1]
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = rough; return m
FLOOR, TXT = mat('floor', 'C9D8EA'), mat('text', '26324A')
try: FONT = bpy.data.fonts.load(r"C:\Windows\Fonts\malgunbd.ttf")
except Exception: FONT = None

# 원본 물체는 숨기고, 각도별로 복사해서 세운다
src = {t: [o for o in bpy.data.objects if o.name.startswith(t + '_') and o.type == 'MESH'] for t in ('m', 'f')}
for o in bpy.data.objects: o.hide_render = True
def place(tag, x, ang, show):
    e = bpy.data.objects.new('stand', None); sc.collection.objects.link(e); e.location = (x, 0, 0); e.rotation_euler = (0, 0, R(ang)); made = [e]
    for o in src[tag]:
        k = kind(o.name)
        if show != 'all' and k != show: continue
        c = o.copy(); sc.collection.objects.link(c); c.parent = e; c.hide_render = False; made.append(c)
    return made
def text(s, x, z, size, made):
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.size = size; c.align_x = 'CENTER'; c.materials.append(TXT)
    if FONT: c.font = FONT
    o = bpy.data.objects.new('t', c); o.location = (x, -.6, z); o.rotation_euler = (R(90), 0, 0); sc.collection.objects.link(o); made.append(o)

# 무대(시안 스크립트와 같은 조명, 같은 카메라)
import bmesh
bm = bmesh.new(); prof = [(-9, 0), (3, 0)] + [(3 + 1.5 * math.sin(a), 1.5 - 1.5 * math.cos(a)) for a in [math.pi / 2 * i / 12 for i in range(1, 13)]] + [(4.5, 9)]
vs = [[bm.verts.new((x, y, z)) for y, z in prof] for x in (-14, 14)]
for i in range(len(prof) - 1): bm.faces.new((vs[0][i], vs[1][i], vs[1][i + 1], vs[0][i + 1]))
me = bpy.data.meshes.new('stage'); bm.to_mesh(me); bm.free(); me.materials.append(FLOOR)
for p in me.polygons: p.use_smooth = True
sc.collection.objects.link(bpy.data.objects.new('stage', me))
w = bpy.data.worlds.new('w'); sc.world = w
bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.75, .85, 1, 1); bg.inputs[1].default_value = .55
def area(loc, e, size, col):
    l = bpy.data.lights.new('l', 'AREA'); l.energy, l.size, l.color = e, size, col; o = bpy.data.objects.new('l', l); o.location = loc
    o.rotation_euler = (Vector((0, 0, .9)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
area((-4, -5, 6), 420, 3, (1, .95, .87)); area((5, -4, 3), 130, 4, (.8, .9, 1))
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'PERSP'; cam.data.lens = 70; cam.location = (0, -13, 1.9); cam.rotation_euler = (Vector((0, 0, .98)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
r = sc.render; r.engine = 'CYCLES'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 4
r.resolution_x, r.resolution_y = 1500, 720; r.image_settings.file_format = 'PNG'; sc.view_settings.view_transform = 'Standard'

files = []
VIEWS = ((0, '앞'), (35, '비스듬히'), (90, '옆'), (180, '뒤'))
for tag, label in (('m', '남'), ('f', '여')):
    if ONLY and ONLY != tag: continue
    made = []
    for i, (a, n) in enumerate(VIEWS):
        x = (i - 1.5) * 1.45; made += place(tag, x, a, SHOW); text(n, x, 1.98, .15, made)
    fn = os.path.join(OUT, f'sheet_{tag}' + ('' if SHOW == 'all' else '_' + SHOW) + '.png'); r.filepath = fn
    bpy.ops.render.render(write_still=True); files.append(fn)
    for o in made: bpy.data.objects.remove(o)
print('@@JSON@@' + json.dumps({'ok': True, 'files': files}))
