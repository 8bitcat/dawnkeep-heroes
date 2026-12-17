# Hjälpbibliotek för att bygga Dawnkeeps figurer i Blender med skript (blender -b --python <fil>).
# Figuren tittar mot -Y (blir +Z i three.js), Z uppåt, karaktärens högra sida är -X.
import bpy, bmesh, math
from mathutils import Vector, Matrix, Euler

R = math.radians


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = 30


def lin(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


def mat(name, col, rough=0.6, metal=0.0, emit=None, strength=3.0):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*lin(col), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*lin(emit), 1)
        b.inputs['Emission Strength'].default_value = strength
    return m


def _obj(name, bm, m=None, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), sub=0, smooth=True, bevel=0, solid=0):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = [R(a) for a in rot]
    ob.scale = scale
    if m:
        me.materials.append(m)
    for p in me.polygons:
        p.use_smooth = smooth
    if solid:
        s = ob.modifiers.new('solid', 'SOLIDIFY'); s.thickness = solid; s.offset = 0
    if bevel:
        b = ob.modifiers.new('bev', 'BEVEL'); b.width = bevel; b.segments = 2; b.limit_method = 'ANGLE'
    if sub:
        s = ob.modifiers.new('sub', 'SUBSURF'); s.levels = sub; s.render_levels = sub
    return ob


def sphere(name, r, loc, m, scale=(1, 1, 1), rot=(0, 0, 0), seg=24, rings=14, **k):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=r)
    return _obj(name, bm, m, loc, rot, scale, **k)


def box(name, size, loc, m, rot=(0, 0, 0), bevel=0.01, sub=0, **k):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    return _obj(name, bm, m, loc, rot, bevel=bevel, sub=sub, smooth=sub > 0, **k)


def bent(name, size, loc, m, bend=2.0, rot=(0, 0, 0), seg=8):
    """Avlång låda böjd i en båge (z += bend*x²): leende, ögonfransar."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.x - e.verts[1].co.x) > 0.5], cuts=seg)
    for v in bm.verts:
        x = v.co.x * size[0]
        v.co = Vector((x, v.co.y * size[1], v.co.z * size[2] + bend * x * x))
    return _obj(name, bm, m, loc, rot, sub=1)


def cone(name, r1, r2, depth, loc, m, rot=(0, 0, 0), seg=16, scale=(1, 1, 1), **k):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r1, radius2=r2, depth=depth)
    return _obj(name, bm, m, loc, rot, scale, **k)


def torus(name, R1, r2, loc, m, rot=(0, 0, 0), scale=(1, 1, 1), seg=32, rseg=8):
    bm = bmesh.new()
    verts = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        ring = []
        for j in range(rseg):
            b = 2 * math.pi * j / rseg
            ring.append(bm.verts.new(((R1 + r2 * math.cos(b)) * math.cos(a), (R1 + r2 * math.cos(b)) * math.sin(a), r2 * math.sin(b))))
        verts.append(ring)
    for i in range(seg):
        for j in range(rseg):
            bm.faces.new((verts[i][j], verts[(i + 1) % seg][j], verts[(i + 1) % seg][(j + 1) % rseg], verts[i][(j + 1) % rseg]))
    return _obj(name, bm, m, loc, rot, scale)


def outline(name, pts, depth, loc, m, rot=(0, 0, 0), bevel=0.01, scale=(1, 1, 1)):
    """Platt form ur en kontur (x,z) i XZ-planet, tjocklek depth längs Y."""
    bm = bmesh.new()
    vs = [bm.verts.new((x, 0, z)) for x, z in pts]
    f = bm.faces.new(vs)
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in [e for e in r['geom'] if isinstance(e, bmesh.types.BMVert)]:
        v.co.y += depth
    for v in bm.verts:
        v.co.y -= depth / 2
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _obj(name, bm, m, loc, rot, scale, bevel=bevel, smooth=False)


def apply_mods(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    ob.modifiers.clear()
    ob.data = me


def skin_body(name, joints, edges, radii, root, m, sub=2):
    names = list(joints)
    me = bpy.data.meshes.new(name)
    me.from_pydata([joints[n] for n in names], [(names.index(a), names.index(b)) for a, b in edges], [])
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob.modifiers.new('skin', 'SKIN')
    if not me.skin_vertices:
        me.skin_vertices.new()
    sv = me.skin_vertices[0].data
    for i, n in enumerate(names):
        sv[i].radius = radii[n]
        sv[i].use_root = n == root
    s = ob.modifiers.new('sub', 'SUBSURF'); s.levels = sub; s.render_levels = sub
    me.materials.append(m)
    apply_mods(ob)
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob


def armature(name, bones):
    """bones: [(namn, huvud, svans, förälder)]; rullen sätts så att lokal Z pekar framåt (-Y)."""
    ad = bpy.data.armatures.new(name)
    ob = bpy.data.objects.new(name, ad)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for n, h, t, p in bones:
        eb = ad.edit_bones.new(n)
        eb.head, eb.tail = h, t
        d = (Vector(t) - Vector(h)).normalized()
        eb.align_roll(Vector((0, 0, 1)) if abs(d.y) > 0.8 else Vector((0, -1, 0)))
        if p:
            eb.parent = ad.edit_bones[p]
    bpy.ops.object.mode_set(mode='OBJECT')
    for pb in ob.pose.bones:
        pb.rotation_mode = 'XYZ'
    return ob


def bind(body, arm):
    bpy.ops.object.select_all(action='DESELECT')
    body.select_set(True); arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')


def attach(ob, arm, bone):
    bpy.context.view_layer.update()
    mw = ob.matrix_world.copy()
    ob.parent = arm
    ob.parent_type = 'BONE'
    ob.parent_bone = bone
    bpy.context.view_layer.update()
    ob.matrix_world = mw


def pose(arm, d):
    """Sätter en pose utan nycklar (d som i action). Tom dict = vilopose."""
    for pb in arm.pose.bones:
        pb.rotation_euler = (0, 0, 0); pb.location = (0, 0, 0)
    for b, v in d.items():
        pb = arm.pose.bones[b.split('.')[0]]
        if b.endswith('.loc'):
            pb.location = v
        else:
            pb.rotation_euler = [R(a) for a in v]
    bpy.context.view_layer.update()


def bone_pos(arm, b, end='head'):
    pb = arm.pose.bones[b]
    return arm.matrix_world @ (pb.head if end == 'head' else pb.tail)


def bone_mat(arm, b):
    return arm.matrix_world @ arm.pose.bones[b].matrix


def join(name, obs):
    """Slår ihop flera delar (med modifierare tillämpade) till en."""
    for o in obs:
        apply_mods(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.join()
    obs[0].name = name
    return obs[0]


def action(arm, name, keys, base=None):
    """keys: {bild: {ben: (rx,ry,rz) i grader | ben+'.loc': (x,y,z)}}. Ben som inte nämns i en nyckel behåller förra värdet."""
    arm.animation_data_create()
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    arm.animation_data.action = act
    bones = set()
    for k in keys.values():
        bones |= {b.split('.')[0] for b in k}
    if base:
        bones |= {b.split('.')[0] for b in base}
    cur = {}
    for b in bones:
        cur[b] = [(0, 0, 0), (0, 0, 0)]
    if base:
        for b, v in base.items():
            cur[b.split('.')[0]][1 if b.endswith('.loc') else 0] = v
    for f in sorted(keys):
        for b, v in keys[f].items():
            cur[b.split('.')[0]][1 if b.endswith('.loc') else 0] = v
        for b in bones:
            pb = arm.pose.bones[b]
            pb.rotation_euler = [R(a) for a in cur[b][0]]
            pb.location = cur[b][1]
            pb.keyframe_insert('rotation_euler', frame=f)
            pb.keyframe_insert('location', frame=f)
    tr = arm.animation_data.nla_tracks.new(); tr.name = name
    tr.strips.new(name, int(min(keys)), act)
    arm.animation_data.action = None
    return act


def export(path):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_apply=True, export_animations=True,
                              export_animation_mode='ACTIONS', export_yup=True, export_materials='EXPORT')
    print('EXPORT', path)
