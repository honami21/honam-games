"""확인용 빠른 렌더: Workbench 로 여러 각도를 한 장에."""
import bpy,math,numpy as np,os
from mathutils import Vector
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def obj(name,V,F,smooth=True,col=(.8,.62,.5,1)):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V],[],[list(f) for f in F]); me.update()
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=bpy.data.objects.new(name,me); o.color=col; bpy.context.collection.objects.link(o); return o
def shots(path,views,res=(700,900),bg=(.55,.56,.6),cavity=True,light='STUDIO',studio=None,matcap=None,color='OBJECT',shadow=True,wire=False):
    """views: list of (camera position dir (az deg, el deg), center, ortho height)"""
    from PIL import Image
    s=bpy.context.scene; s.render.engine='BLENDER_WORKBENCH'; s.render.resolution_x,s.render.resolution_y=res; s.render.resolution_percentage=100
    sh=s.display.shading; sh.light='MATCAP' if matcap else light; sh.color_type=color
    if matcap: sh.studio_light=matcap
    elif studio: sh.studio_light=studio
    sh.show_cavity=cavity; sh.cavity_type='BOTH'; sh.curvature_ridge_factor=1.2; sh.curvature_valley_factor=1.2; sh.cavity_ridge_factor=.8; sh.cavity_valley_factor=1.2
    sh.show_shadows=shadow; sh.shadow_intensity=.35; sh.show_object_outline=False
    s.display.render_aa='8'; s.view_settings.view_transform='Standard'
    if s.world is None: s.world=bpy.data.worlds.new('w')
    s.world.color=bg
    cam=bpy.data.objects.get('_cam')
    if not cam:
        cam=bpy.data.objects.new('_cam',bpy.data.cameras.new('_cam')); s.collection.objects.link(cam)
    s.camera=cam; cam.data.type='ORTHO'; ims=[]
    for i,(az,el,c,h) in enumerate(views):
        a=math.radians(az); e=math.radians(el); d=Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))
        cam.location=Vector(c)+d*20; cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); cam.data.clip_end=100
        cam.data.ortho_scale=h*max(1,res[0]/res[1]) if res[0]>res[1] else h
        s.render.filepath=f'/tmp/work/_v{i}.png'; bpy.ops.render.render(write_still=True); ims.append(Image.open(s.render.filepath).convert('RGB'))
    W=Image.new('RGB',(sum(i.width for i in ims)+4*(len(ims)-1),ims[0].height)); x=0
    for i in ims: W.paste(i,(x,0)); x+=i.width+4
    W.save(path)
