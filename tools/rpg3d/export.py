"""Part 들을 뼈대와 함께 GLB 로 내보낸다."""
import bpy,numpy as np,os,math
from mathutils import Vector,Matrix
def srgb2lin(c): c=np.asarray(c,float); return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def armature(J,name='rig'):
    """J: {뼈: dict(head,tail,parent[,up])}. up 은 뼈의 Z 축이 볼 방향"""
    a=bpy.data.armatures.new(name); o=bpy.data.objects.new(name,a); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
    for n,j in J.items():
        b=a.edit_bones.new(n); b.head=Vector(j['head']); t=Vector(j['tail']); 
        if (t-b.head).length<.004: t=b.head+Vector((0,0,.02))
        b.tail=t; b.align_roll(Vector(j.get('up',(0,-1,0))))
    for n,j in J.items():
        if j['parent']: a.edit_bones[n].parent=a.edit_bones[j['parent']]
    bpy.ops.object.mode_set(mode='OBJECT'); return o
def material(name,tex=None,color=(1,1,1),rough=.8,metal=0,emit=None,emit_k=1,normal=None,rm=None,double=False,alpha=None,vcol=False):
    m=bpy.data.materials.new(name); nt=m.node_tree; b=nt.nodes.get('Principled BSDF')
    if b is None:
        m.use_nodes=True; nt=m.node_tree; b=nt.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=(*srgb2lin(color),1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    def img(p,nc=False):
        n=nt.nodes.new('ShaderNodeTexImage'); n.image=bpy.data.images.load(p,check_existing=True)
        if nc: n.image.colorspace_settings.name='Non-Color'
        return n
    if tex:
        t=img(tex)
        if vcol:
            v=nt.nodes.new('ShaderNodeVertexColor'); v.layer_name='Color'; x=nt.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs['Factor'].default_value=1
            nt.links.new(t.outputs['Color'],x.inputs[6]); nt.links.new(v.outputs['Color'],x.inputs[7]); nt.links.new(x.outputs[2],b.inputs['Base Color'])
        else: nt.links.new(t.outputs['Color'],b.inputs['Base Color'])
        if alpha: nt.links.new(t.outputs['Alpha'],b.inputs['Alpha'])
    elif vcol:
        v=nt.nodes.new('ShaderNodeVertexColor'); v.layer_name='Color'; nt.links.new(v.outputs['Color'],b.inputs['Base Color'])
    if emit:
        t=img(emit); nt.links.new(t.outputs['Color'],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=emit_k
    if normal:
        t=img(normal,True); n=nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs['Color'],n.inputs['Color']); nt.links.new(n.outputs['Normal'],b.inputs['Normal'])
    if rm:
        t=img(rm,True); s=nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(t.outputs['Color'],s.inputs['Color']); nt.links.new(s.outputs['Green'],b.inputs['Roughness']); nt.links.new(s.outputs['Blue'],b.inputs['Metallic'])
    m.use_backface_culling=not double; return m
def mesh(p,mat,arm=None,maxw=4):
    me=bpy.data.meshes.new(p.name); me.from_pydata(p.V.tolist(),[],p.F); me.update()
    uv=me.uv_layers.new(name='UVMap'); li=np.zeros(len(me.loops),int); me.loops.foreach_get('vertex_index',li); uv.uv.foreach_set('vector',p.UV[li].astype(np.float32).ravel())
    if 'col' in p.attr:
        c=me.color_attributes.new('Color','FLOAT_COLOR','POINT'); x=np.c_[srgb2lin(np.clip(p.attr['col'],0,1)),np.ones(len(p.V))]; c.data.foreach_set('color',x.astype(np.float32).ravel())
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.normals_split_custom_set_from_vertices((p.N if getattr(p,'N',None) is not None else p.normals()).astype(np.float32).tolist())
    o=bpy.data.objects.new(p.name,me); bpy.context.collection.objects.link(o); me.materials.append(mat)
    if arm:
        names=list(p.W); W=np.stack([p.W[n] for n in names],1); k=min(maxw,W.shape[1]); idx=np.argsort(-W,1)[:,:k]; w=np.take_along_axis(W,idx,1); w/=np.maximum(w.sum(1,keepdims=True),1e-9)
        for i,n in enumerate(names):
            g=o.vertex_groups.new(name=n); r,c=np.where((idx==i)&(w>.004))
            for a,b in zip(r.tolist(),c.tolist()): g.add([a],float(w[a,b]),'REPLACE')
        o.parent=arm; md=o.modifiers.new('arm','ARMATURE'); md.object=arm
    return o
def glb(path,objs,anim=False,img='JPEG',q=88):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',use_selection=True,export_yup=True,export_apply=False,export_animations=anim,export_skins=True,export_influence_nb=4,export_all_influences=False,
        export_image_format=img,export_image_quality=q,export_tangents=False,export_extras=False,export_vertex_color='MATERIAL',export_morph=False,export_def_bones=False,export_rest_position_armature=True)
    return os.path.getsize(path)
