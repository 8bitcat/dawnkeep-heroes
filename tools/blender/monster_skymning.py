# Bygger Skymningstornets monster (område 4) i samma animestil som Gröndalsängarnas:
#   blender -b --python tools/blender/monster_skymning.py -- duskknight|gloomwolf|shade|dusking [ut.glb]
# Ansiktena ritas först: python tools/blender/ansikte_skymning.py
# Figuren tittar mot -Y (blir +Z i three.js), Z uppåt, fötterna på z = 0, figurens vänstra sida är +X.
# Benens lokala X-axel är alltid världens X (som i monster.py): +X lutar uppåtpekande ben framåt, svänger nedåtpekande ben
# bakåt (armar och lår: negativ X = framåt/uppåt, underarm: negativ X böjer armbågen, smalben: positiv X böjer knät).
# Y vrider kring benets egen axel (bålen: negativ Y = vänster axel fram, höger axel bak). Z för armarna ut/in.
# Hjälpfunktionerna är kopierade ur monster.py (den har sidoeffekter på modulnivå och importeras inte).
import sys, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy, bmesh
from mathutils import Vector, Matrix
from fabrik import *
from fabrik import _obj
from detalj import qrot

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['gloomwolf']
NAMN = args[0]
UT = args[1] if len(args) > 1 else os.path.join(HERE, '..', 'stilprov', 'modeller', f'h_{NAMN}.glb')
reset()
random.seed(7)

# Färgerna: 3–5 toner per material, mörkt lila skymningsljus med violett glöd
FARG = {
    'gloomwolf': dict(hud='#565070', har='#2a2438', har2='#8e80b0', glod='#c07cff', tagg='#241c30', tagg2='#5a4a78'),
    'duskknight': dict(rustning='#4a4262', rustning2='#2a2438', trim='#9a8cc8', klinga='#5c5480', under='#1c1824', lader='#2a1c24',
                       tyg='#4e2246', tyg2='#2a1026', glod='#c07cff'),
    'shade': dict(kapa='#3a2e52', kapa2='#1a1426', kapa3='#0e0a16', hud='#6a5a86', klo='#d8cce8', glod='#c890ff', glod2='#ff7ae0', trim='#8a7aa8'),
    'dusking': dict(rustning='#3a3450', rustning2='#201c2c', trim='#d0a650', klinga='#4a4468', under='#1a1622', lader='#2a1c24',
                    tyg='#4a1c52', tyg2='#7a2a5e', pals='#2c2436', pals2='#5a4c6a', hud='#c8bcd6', har='#c8c0e0', har2='#f0ecff',
                    krona='#1e1828', glod='#b070ff', ogonglod='#ffb020'),
}
d = FARG[NAMN]
M = {}


def mt(key, name, col, rough=0.6, metal=0.0, emit=None, strength=3.0):
    M[key] = mat(name, col, rough, metal, emit, strength)
    return M[key]


M['ansikte'] = tex_mat('ansikte', os.path.join(HERE, 'ansikten', NAMN + '.png'))


def cl(x):
    return min(0.995, max(0.005, x))


def form(name, hc, hr, deform, m, seg=28, rings=18, front=lambda c: c.y < 0.25):
    """Sfär i huvudets enhetsmått, formad av deform(v) och med ansiktsbilden projicerad framifrån (som i monster.py)."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=1)
    uv = bm.loops.layers.uv.new('UVMap')
    for v in bm.verts:
        v.co = V(deform(v.co.copy()))
    for f in bm.faces:
        fr = front(f.calc_center_median())
        for l in f.loops:
            x, y, z = l.vert.co
            l[uv].uv = (cl(0.5 + x / 2.2), cl(0.5 + z / 2.6)) if fr else (0.02, 0.02)
    return _obj(name, bm, m, loc=tuple(hc), scale=(hr,) * 3)


def ell(c, r):
    return lambda v: V((c[0] + v.x * r[0], c[1] + v.y * r[1], c[2] + v.z * r[2]))


def armatur(name, bones):
    ad = bpy.data.armatures.new(name)
    ob = bpy.data.objects.new(name, ad)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for n, h, t, p in bones:
        eb = ad.edit_bones.new(n)
        eb.head, eb.tail = V(h), V(t)
        y = (V(t) - V(h)).normalized()
        x = V((1, 0, 0)) - y * y.x
        z = x.normalized().cross(y) if x.length > 0.2 else V((0, 0, 1))
        eb.align_roll(z)
        if p:
            eb.parent = ad.edit_bones[p]
    bpy.ops.object.mode_set(mode='OBJECT')
    for pb in ob.pose.bones:
        pb.rotation_mode = 'XYZ'
    return ob


ARM = None


def put(ob, bone):
    attach(ob, ARM, bone)
    return ob


def tofs(name, p0, p1, p2, w, m, bone, n=7, flat=0.45, nsec=6):
    pts = curve(V(p0), V(p1), V(p2), n)
    ws = [w * (0.7 + 0.3 * min(1, t * 4)) * (1 - t) ** 0.8 for t in (i / (n - 1) for i in range(n))]
    ws[-1] = 0
    return put(strand(name, pts, ws, m, flat=flat, nsec=nsec), bone)


def spets(name, p, dirv, r, L, m, bone, seg=6, scale=(1, 1, 1)):
    """Kon från p längs dirv (tagg, horn, spira)."""
    dv = V(dirv).normalized()
    return put(cone(name, r, 0, L, tuple(V(p) + dv * L * 0.5), m, rot=qrot(dv), seg=seg, scale=scale), bone)


def kristall(name, r, p, m, bone, h=1.6, rot=None):
    c = crystal(name, r, tuple(p), m, h)
    if rot:
        c.rotation_euler = [R(a) for a in rot]
    return put(c, bone)


def glodlinje(name, pts, r, bone, m=None):
    return put(tube(name, [V(p) for p in pts], r, m or M['glod'], nsec=5), bone)


def vikta(ob, bones, r):
    """Mjuka vikter mot benen efter avståndet till benens linjer (för mantel och kåpa)."""
    apply_mods(ob)
    ob.data.transform(ob.matrix_world)
    ob.matrix_world = Matrix.Identity(4)
    segs = {b: (ARM.data.bones[b].head_local.copy(), ARM.data.bones[b].tail_local.copy()) for b in bones}
    vg = {b: ob.vertex_groups.new(name=b) for b in bones}
    for v in ob.data.vertices:
        p = v.co
        ds = {}
        for b, (h, t) in segs.items():
            ab = t - h
            tt = max(0.0, min(1.0, (p - h).dot(ab) / max(ab.length_squared, 1e-9)))
            ds[b] = (p - (h + ab * tt)).length
        dmin = min(ds.values())
        w = {b: max(0.0, 1 - (dd - dmin) / r) ** 2 for b, dd in ds.items()}
        s = sum(w.values())
        for b, x in w.items():
            if x > 1e-4:
                vg[b].add([v.index], x / s, 'REPLACE')
    ob.parent = ARM
    ob.modifiers.new('arm', 'ARMATURE').object = ARM
    return ob


# ---------------- poser och rörelser (som i monster.py)
def satt(pose):
    for pb in ARM.pose.bones:
        pb.rotation_euler = [R(a) for a in pose.get(pb.name, (0, 0, 0))]
        pb.location = pose.get(pb.name + '.loc', (0, 0, 0))
        pb.scale = pose.get(pb.name + '.scl', (1, 1, 1))
    bpy.context.view_layer.update()


def varld(pose):
    """'hips.w' = förflyttning i världen (x, y, z) → 'hips.loc' i benets egna mått."""
    p = dict(pose)
    if 'hips.w' in p:
        p['hips.loc'] = tuple(ARM.data.bones['hips'].matrix_local.to_3x3().inverted() @ V(p.pop('hips.w')))
    return p


def vrid_mot(pose, n, dirv):
    pb = ARM.pose.bones[n]
    r = pose.get(n, (0, 0, 0))
    pose[n] = (0, r[1], r[2])
    satt(pose)
    ax = (pb.matrix.to_3x3() @ V((1, 0, 0))).normalized()
    c = (pb.tail - pb.head)
    c = (c - ax * c.dot(ax)).normalized()
    dd = (dirv - ax * dirv.dot(ax)).normalized()
    th = math.atan2(ax.dot(c.cross(dd)), c.dot(dd))
    pose[n] = (math.degrees(th), r[1], r[2])
    satt(pose)


BEN = []


def fot(pose, mal=None, fri=()):
    """IK: fötterna/tassarna står kvar där de stod i vila (plus mal[ben] i världen), utom benen i fri."""
    pose = varld(pose)
    mal = mal or {}
    satt(pose)
    for b1, b2, b3 in BEN:
        if b1 in fri:
            continue
        bones = ARM.data.bones
        root = ARM.pose.bones[b1].head.copy()
        L1, L2 = bones[b1].length, bones[b2].length
        T = bones[b2].tail_local + V(mal.get(b1, (0, 0, 0)))
        r0, j0 = bones[b1].head_local, bones[b2].head_local
        s = 1 if (T - r0).cross(j0 - r0).x >= 0 else -1
        D = T - root
        dist = min(max(D.length, abs(L1 - L2) + 1e-3), (L1 + L2) * 0.999)
        a = math.acos(max(-1, min(1, (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist))))
        d1 = Matrix.Rotation(s * a, 3, 'X') @ D.normalized()
        J = root + d1 * L1
        vrid_mot(pose, b1, d1)
        vrid_mot(pose, b2, (T - J).normalized())
        vrid_mot(pose, b3, (bones[b3].tail_local - bones[b3].head_local).normalized())
    return pose


def aktion(name, keys):
    ARM.animation_data_create()
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    ARM.animation_data.action = act
    for f in sorted(keys):
        satt(keys[f])
        for pb in ARM.pose.bones:
            pb.keyframe_insert('rotation_euler', frame=f)
            pb.keyframe_insert('location', frame=f)
            pb.keyframe_insert('scale', frame=f)
    tr = ARM.animation_data.nla_tracks.new()
    tr.name = name
    tr.strips.new(name, 0, act)
    ARM.animation_data.action = None
    return act


def gor(ready):
    def k(*ds, **over):
        p = dict(ready)
        for x in ds:
            p.update({kk.replace('__', '.'): v for kk, v in x.items()})
        p.update({kk.replace('__', '.'): v for kk, v in over.items()})
        return p
    return k


# ---------------- fyrfota kropp (dystertanden, som gråtanden i monster.py)
def fyrfota(J, RAD, hb, jaw, extra_bones=(), sub=2):
    global ARM
    E = [('pelvis', 'spine'), ('spine', 'chest'), ('chest', 'neckb'), ('neckb', 'headb'), ('pelvis', 't0'), ('t0', 't1'), ('t1', 't2'), ('t2', 't3')]
    JJ = dict(J)
    for s, x in (('l', 1), ('r', -1)):
        for k in ('sh', 'el', 'wr', 'pa', 'hip', 'kn', 'ho', 'rp'):
            p = J[k]
            JJ[f'{k}_{s}'] = (p[0] * x, p[1], p[2])
        E += [('chest', f'sh_{s}'), (f'sh_{s}', f'el_{s}'), (f'el_{s}', f'wr_{s}'), (f'wr_{s}', f'pa_{s}'),
              ('pelvis', f'hip_{s}'), (f'hip_{s}', f'kn_{s}'), (f'kn_{s}', f'ho_{s}'), (f'ho_{s}', f'rp_{s}')]
    JJ = {n: V(p) for n, p in JJ.items() if n not in ('sh', 'el', 'wr', 'pa', 'hip', 'kn', 'ho', 'rp')}
    R2 = {}
    for n in JJ:
        r = RAD[n.split('_')[0]]
        R2[n] = r if isinstance(r, tuple) else (r, r)
    body = skin_body('kropp', {n: tuple(p) for n, p in JJ.items()}, E, R2, 'pelvis', M['hud'], sub=sub)
    B = [('hips', JJ['pelvis'], JJ['spine'], None), ('spine', JJ['spine'], JJ['chest'], 'hips'), ('chest', JJ['chest'], JJ['neckb'], 'spine'),
         ('neck', JJ['neckb'], JJ['headb'], 'chest'), ('head', hb[0], hb[1], 'neck'), ('jaw', jaw[0], jaw[1], 'head'),
         ('tail1', JJ['t0'], JJ['t1'], 'hips'), ('tail2', JJ['t1'], JJ['t2'], 'tail1'), ('tail3', JJ['t2'], JJ['t3'], 'tail2')]
    for s in 'lr':
        B += [(f'upperarm_{s}', JJ[f'sh_{s}'], JJ[f'el_{s}'], 'chest'), (f'forearm_{s}', JJ[f'el_{s}'], JJ[f'wr_{s}'], f'upperarm_{s}'),
              (f'hand_{s}', JJ[f'wr_{s}'], JJ[f'pa_{s}'], f'forearm_{s}'),
              (f'thigh_{s}', JJ[f'hip_{s}'], JJ[f'kn_{s}'], 'hips'), (f'shin_{s}', JJ[f'kn_{s}'], JJ[f'ho_{s}'], f'thigh_{s}'),
              (f'foot_{s}', JJ[f'ho_{s}'], JJ[f'rp_{s}'], f'shin_{s}')]
        BEN.extend([(f'upperarm_{s}', f'forearm_{s}', f'hand_{s}'), (f'thigh_{s}', f'shin_{s}', f'foot_{s}')])
    B += list(extra_bones)
    ARM = armatur(NAMN.capitalize(), B)
    bind(body, ARM)
    return JJ


def tass(s, bone, p, r, ntar=4):
    put(sphere(f'tass_{bone}', r, tuple(p + V((0, -0.35 * r, -0.2 * r))), M['hud'], scale=(1.0, 1.35, 0.6), seg=12, rings=7), bone)
    for i in range(ntar):
        u = (i - (ntar - 1) / 2) * 0.55 * r
        tp = p + V((u, -1.15 * r + abs(u) * 0.4, -0.3 * r))
        put(sphere(f'ta_{bone}{i}', r * 0.32, tuple(tp), M['hud'], seg=8, rings=5), bone)
        put(cone(f'klo_{bone}{i}', r * 0.12, 0, r * 0.45, tuple(tp + V((0, -0.34 * r, -0.08 * r))), M['klo'], rot=(100, 0, 0), seg=5), bone)


def runa(name, c, x, h, bone, m=None):
    """Glödande runa på kroppens sida (planet x = c.x): ett lodrätt streck med två grenar."""
    c = V(c)
    pts = [(c + V((0, 0, h)), c + V((0, 0, -h))), (c + V((0, 0, h * 0.3)), c + V((0, -h * 0.6, h * 0.9))), (c + V((0, 0, -h * 0.2)), c + V((0, h * 0.6, -h * 0.75)))]
    obs = [tube(f'{name}{i}', [a, b], 0.014, m or M['glod'], nsec=4) for i, (a, b) in enumerate(pts)]
    return put(group(name, obs), bone)


# ---------------- tvåbent kropp (riddaren, kungen och skuggan)
def tvabent(J, RAD, hb, extra_bones=(), sub=1, kropp_m=None, ben=True):
    global ARM
    E = [('pelvis', 'spine'), ('spine', 'chest'), ('chest', 'neckb'), ('neckb', 'headb')]
    JJ = {}
    for n, p in J.items():
        if n in ('sh', 'el', 'wr', 'pa', 'hip', 'kn', 'an', 'to'):
            for s, x in (('l', 1), ('r', -1)):
                JJ[f'{n}_{s}'] = V((p[0] * x, p[1], p[2]))
        else:
            JJ[n] = V(p)
    for s in 'lr':
        E += [('chest', f'sh_{s}'), (f'sh_{s}', f'el_{s}'), (f'el_{s}', f'wr_{s}'), (f'wr_{s}', f'pa_{s}')]
        if ben:
            E += [('pelvis', f'hip_{s}'), (f'hip_{s}', f'kn_{s}'), (f'kn_{s}', f'an_{s}'), (f'an_{s}', f'to_{s}')]
    if not ben:
        JJ = {n: p for n, p in JJ.items() if n.split('_')[0] not in ('hip', 'kn', 'an', 'to')}
    R2 = {}
    for n in JJ:
        r = RAD[n.split('_')[0]]
        R2[n] = r if isinstance(r, tuple) else (r, r)
    body = skin_body('kropp', {n: tuple(p) for n, p in JJ.items()}, E, R2, 'pelvis', kropp_m or M['under'], sub=sub)
    B = [('hips', JJ['pelvis'], JJ['spine'], None), ('spine', JJ['spine'], JJ['chest'], 'hips'), ('chest', JJ['chest'], JJ['neckb'], 'spine'),
         ('neck', JJ['neckb'], JJ['headb'], 'chest'), ('head', hb[0], hb[1], 'neck')]
    for s, x in (('l', 1), ('r', -1)):
        sh = JJ[f'sh_{s}']
        B += [(f'shoulder_{s}', V((sh.x * 0.25, sh.y, sh.z - 0.02)), sh, 'chest'), (f'upperarm_{s}', sh, JJ[f'el_{s}'], f'shoulder_{s}'),
              (f'forearm_{s}', JJ[f'el_{s}'], JJ[f'wr_{s}'], f'upperarm_{s}'), (f'hand_{s}', JJ[f'wr_{s}'], JJ[f'pa_{s}'], f'forearm_{s}')]
        if ben:
            B += [(f'thigh_{s}', JJ[f'hip_{s}'], JJ[f'kn_{s}'], 'hips'), (f'shin_{s}', JJ[f'kn_{s}'], JJ[f'an_{s}'], f'thigh_{s}'),
                  (f'foot_{s}', JJ[f'an_{s}'], JJ[f'to_{s}'], f'shin_{s}')]
            BEN.append((f'thigh_{s}', f'shin_{s}', f'foot_{s}'))
    B += list(extra_bones)
    ARM = armatur(NAMN.capitalize(), B)
    bind(body, ARM)
    return JJ, body


def tygark(name, cols, rows, P, m, solid=0.012, tand=0.0):
    """Tygstycke P(u, t) (u, t i 0..1) med trasig nederkant (tand = hur långt spetsarna når)."""
    bm = bmesh.new()
    vs = []
    for r_ in range(rows + 1):
        t = r_ / rows
        row = []
        for c in range(cols + 1):
            u = c / cols
            tt = t
            if r_ == rows and tand:
                tt = t + tand * (1.0 if c % 2 == 0 else -0.6) * (0.6 + 0.4 * ((c * 7) % 3) / 2)
            row.append(bm.verts.new(P(u, tt)))
        vs.append(row)
    for r_ in range(rows):
        for c in range(cols):
            bm.faces.new((vs[r_][c], vs[r_][c + 1], vs[r_ + 1][c + 1], vs[r_ + 1][c]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _obj(name, bm, m, solid=solid)


def platta(name, pts, depth, p, m, rot=(0, 0, 0), bevel=0.006, scale=(1, 1, 1)):
    o = outline(name, pts, depth, (0, 0, 0), m, bevel=bevel)
    o.location = tuple(p)
    o.rotation_euler = [R(a) for a in rot]
    o.scale = scale
    return o


def hall(ob, bone, zdir, fwd=(1, 0, 0), off=0.0):
    """Lägger vapnet i handen i nuvarande pose: +Z längs zdir, vapnets platta sida mot fwd."""
    pb = ARM.pose.bones[bone]
    grip = ARM.matrix_world @ ((pb.head + pb.tail) / 2)
    z = V(zdir).normalized()
    f = V(fwd)
    y = (f - z * f.dot(z)).normalized()
    x = y.cross(z)
    Mx = Matrix((x, y, z)).transposed().to_4x4()
    Mx.translation = grip - z * off
    ob.matrix_world = Mx
    return put(ob, bone)


# =====================================================================================
if NAMN == 'gloomwolf':
    mt('hud', 'hud', d['hud'], 0.6)
    mt('har', 'har', d['har'], 0.45)
    mt('har2', 'har_ljus', d['har2'], 0.45)
    mt('klo', 'klo', '#1a1222', 0.4)
    mt('ben', 'ben', '#ece4f4', 0.5)
    mt('mun', 'halor', '#2a0a26', 0.8)
    mt('tunga', 'tunga', '#b0508a', 0.5)
    mt('glod', 'glod', d['glod'], 0.3, 0, d['glod'], 5)
    mt('glod2', 'glod_mjuk', d['glod'], 0.3, 0, d['glod'], 1.6)
    mt('tagg', 'tagg', d['tagg'], 0.45, 0.3)
    mt('tagg2', 'tagg_ljus', d['tagg2'], 0.4, 0.3)
    # samma kropp som gråtanden, lite längre och tyngre
    J = dict(pelvis=(0, 0.42, 0.94), spine=(0, 0.05, 0.98), chest=(0, -0.32, 1.02), neckb=(0, -0.56, 1.14), headb=(0, -0.71, 1.28),
             sh=(0.16, -0.38, 0.87), el=(0.18, -0.33, 0.53), wr=(0.17, -0.40, 0.17), pa=(0.17, -0.50, 0.06),
             hip=(0.15, 0.46, 0.86), kn=(0.17, 0.30, 0.53), ho=(0.17, 0.56, 0.24), rp=(0.17, 0.50, 0.06),
             t0=(0, 0.62, 1.0), t1=(0, 0.86, 1.06), t2=(0, 1.08, 1.03), t3=(0, 1.3, 0.9))
    RAD = dict(pelvis=(0.18, 0.19), spine=(0.16, 0.17), chest=(0.25, 0.28), neckb=(0.16, 0.17), headb=(0.11, 0.11), sh=0.13, el=0.08, wr=0.06, pa=0.06,
               hip=0.15, kn=0.095, ho=0.062, rp=0.06, t0=0.055, t1=0.085, t2=0.08, t3=0.035)
    hr = 0.24
    hc = V((0, -0.85, 1.4))
    U = lambda p: hc + V(p) * hr
    JJ = fyrfota(J, RAD, ((0, -0.71, 1.28), (0, -0.99, 1.28)), (U((0, -0.45, -0.52)), U((0, -1.5, -0.66))),
                 [('ora_l', U((0.55, 0.15, 0.7)), U((0.75, 0.25, 1.55)), 'head'), ('ora_r', U((-0.55, 0.15, 0.7)), U((-0.75, 0.25, 1.55)), 'head')], sub=2)
    put(form('huvud', hc, hr, lambda v: V((v.x * 0.92, v.y * (0.82 if v.y < 0 else 1.0), v.z * 0.9)), M['ansikte'], seg=28, rings=18), 'head')
    put(form('nos', hc, hr, ell((0, -0.95, -0.36), (0.4, 0.74, 0.32)), M['ansikte'], seg=24, rings=14, front=lambda c: True), 'head')
    put(sphere('munhala', 0.3 * hr, tuple(U((0, -0.95, -0.6))), M['mun'], scale=(1.0, 2.0, 0.35), seg=14, rings=8), 'head')
    kake = [sphere('kake', 0.32 * hr, tuple(U((0, -0.95, -0.68))), M['har2'], scale=(1.0, 1.9, 0.42), seg=14, rings=8)]
    kake.append(sphere('tunga', 0.16 * hr, tuple(U((0, -1.05, -0.6))), M['tunga'], scale=(1.0, 2.2, 0.32), seg=10, rings=6))
    for x in (1, -1):
        kake.append(cone(f'undertand{x}', 0.05 * hr, 0, 0.2 * hr, tuple(U((0.2 * x, -1.38, -0.56))), M['ben'], seg=6))
    put(group('kake', kake), 'jaw')
    tander = [cone(f'huggtand{x}', 0.07 * hr, 0, 0.34 * hr, tuple(U((0.22 * x, -1.42, -0.68))), M['ben'], rot=(180, 0, 0), seg=6) for x in (1, -1)]
    put(group('tander', tander), 'head')
    for s, x in (('l', 1), ('r', -1)):
        b = U((0.62 * x, 0.15, 0.72))
        o = cone(f'ora_{s}', 0.3 * hr, 0, 1.1 * hr, (0, 0, 0), M['har'], seg=8, scale=(1, 0.42, 1))
        o.location = tuple(b + V((0.08 * x * hr, 0.02 * hr, 0.5 * hr)))
        o.rotation_euler = (R(-8), R(22 * x), 0)
        put(o, f'ora_{s}')
        oi = cone(f'orainne_{s}', 0.2 * hr, 0, 0.8 * hr, (0, 0, 0), M['glod2'], seg=8, scale=(1, 0.3, 1))
        oi.location = tuple(b + V((0.08 * x * hr, -0.05 * hr, 0.42 * hr)))
        oi.rotation_euler = (R(-8), R(22 * x), 0)
        put(oi, f'ora_{s}')
        # glödande ring i örat
        put(torus(f'orring_{s}', 0.07 * hr, 0.02 * hr, tuple(b + V((0.18 * x * hr, 0.0, 0.25 * hr))), M['glod'], rot=(0, 90, 0), seg=12, rseg=4), f'ora_{s}')
        for i in range(3):  # kindtofsar, mörka med violetta spetsar
            tofs(f'kind_{s}{i}', U((0.72 * x, -0.25, -0.15 - i * 0.2)), U((1.05 * x, 0.0, -0.3 - i * 0.22)), U((1.38 * x, 0.38, -0.58 - i * 0.25)), 0.09 * hr, M['har'] if i % 2 else M['har2'], 'head')
    for i in range(3):  # pannlugg
        tofs(f'panntofs{i}', U(((i - 1) * 0.25, -0.3, 0.85)), U(((i - 1) * 0.35, 0.1, 1.15)), U(((i - 1) * 0.45, 0.7, 1.1)), 0.06, M['har'], 'head')
    # halskrage (man): svart upptill, violett på bröstet
    c = V((0, -0.59, 1.14))
    ax = V((0, -0.6, 0.8)).normalized()
    sx = V((1, 0, 0))
    sb = ax.cross(sx)
    for i in range(14):
        a = 2 * math.pi * i / 14
        out = sx * math.cos(a) + sb * math.sin(a)
        root = c + out * 0.14
        upp = out.z > -0.2
        tip = root + out * 0.17 + V((0, 0.22, -0.08 if upp else -0.17))
        tofs(f'man{i}', root, root + out * 0.1 + V((0, 0.06, 0)), tip, 0.08, M['har'] if upp else M['har2'], 'chest' if out.z < 0.5 else 'neck')
    for i in range(4):  # bröstpäls
        x = (i - 1.5) * 0.07
        tofs(f'brostpals{i}', (x, -0.52, 1.0), (x * 1.3, -0.6, 0.9), (x * 1.5, -0.52, 0.72), 0.06, M['har2'], 'chest')
    # taggar längs ryggen: från nacken till svansroten, störst över skuldrorna
    rygg = [((0, -0.52, 1.38), 'neck', 0.2), ((0, -0.36, 1.31), 'chest', 0.3), ((0, -0.18, 1.26), 'chest', 0.34), ((0, 0.0, 1.17), 'spine', 0.3),
            ((0, 0.17, 1.14), 'spine', 0.26), ((0, 0.33, 1.13), 'hips', 0.22), ((0, 0.5, 1.12), 'hips', 0.17), ((0, 0.64, 1.1), 'hips', 0.12)]
    for i, (p, b, L) in enumerate(rygg):
        p = V(p)
        dv = V((0, 0.55, 1.0))
        spets(f'ryggtagg{i}', p - dv.normalized() * 0.03, dv, 0.045 + L * 0.12, L, M['tagg'], b, seg=6, scale=(0.55, 1, 1))
        spets(f'ryggtaggegg{i}', p + V((0, -0.006, 0.0)), dv + V((0, -0.05, 0)), 0.02 + L * 0.04, L * 0.92, M['tagg2'], b, seg=4, scale=(0.4, 1, 1))
        if i in (1, 2, 3, 4):  # små sidotaggar över skuldrorna och ryggen
            for x in (1, -1):
                spets(f'sidtagg{i}{x}', p + V((0.09 * x, 0.02, -0.06)), V((0.6 * x, 0.5, 0.9)), 0.03, L * 0.5, M['tagg'], b, seg=5)
    for i in range(3):  # glödande stenar mellan taggarna
        kristall(f'ryggsten{i}', 0.025, V(rygg[i + 1][0]) + V((0, 0.08, -0.04)), M['glod'], rygg[i + 1][1], h=1.4)
    # glödande runor på bogarna och låren
    for s, x in (('l', 1), ('r', -1)):
        runa(f'bogruna_{s}', (0.262 * x, -0.33, 1.03), x, 0.12, 'chest')
        runa(f'larruna_{s}', (0.25 * x, 0.42, 0.86), x, 0.09, 'hips')
        el = JJ[f'el_{s}']
        tofs(f'armbagstofs_{s}', el + V((0.02 * x, 0.04, 0.02)), el + V((0.04 * x, 0.1, -0.02)), el + V((0.03 * x, 0.18, -0.1)), 0.045, M['har'], f'forearm_{s}')
        tofs(f'lartofs_{s}', JJ[f'hip_{s}'] + V((0.05 * x, 0.08, -0.1)), JJ[f'hip_{s}'] + V((0.07 * x, 0.18, -0.18)), JJ[f'hip_{s}'] + V((0.06 * x, 0.2, -0.32)), 0.055, M['har'], f'thigh_{s}')
        # sporrar av ben på frambenen
        spets(f'armsporre_{s}', el + V((0.0, 0.07, -0.02)), V((0.2 * x, 1, 0.3)), 0.025, 0.14, M['tagg2'], f'forearm_{s}', seg=5)
        tass(s, f'hand_{s}', JJ[f'pa_{s}'], 0.078)
        tass(s, f'foot_{s}', JJ[f'rp_{s}'], 0.072)
    for i, b in enumerate(('tail1', 'tail2', 'tail3')):  # yvig svans med violett spets
        p0, p1 = JJ[f't{i}'], JJ[f't{i + 1}']
        for j in range(3):
            a = j * 2 * math.pi / 3 + i
            o = V((math.cos(a), 0, math.sin(a)))
            tofs(f'svanstofs{i}{j}', p0 + o * 0.05, p0.lerp(p1, 0.6) + o * 0.1, p1 + o * 0.06 + (p1 - p0) * 0.3, 0.07, M['har2'] if i == 2 else M['har'], b)
        spets(f'svanstagg{i}', p0.lerp(p1, 0.5) + V((0, 0, 0.07)), V((0, 0.6, 1)), 0.03, 0.13 - i * 0.02, M['tagg'], b, seg=5)
    tofs('svansspets', JJ['t3'] - V((0, 0.05, 0)), JJ['t3'] + V((0, 0.08, 0.0)), JJ['t3'] + V((0, 0.24, -0.06)), 0.065, M['har2'], 'tail3')
    put(sphere('svansglod', 0.035, tuple(JJ['t3'] + V((0, 0.2, -0.05))), M['glod'], seg=8, rings=5), 'tail3')

    ready = {'neck': (10, 0, 0), 'head': (-6, 0, 0), 'tail1': (-12, 0, 0), 'tail2': (6, 0, 0), 'hips.w': (0, 0, -0.03)}
    k = gor(ready)
    R0 = fot(ready)
    A = {}
    A['idle'] = {0: R0, 24: fot(k(chest=(-2, 0, 0), neck=(13, 0, 0), head=(-9, 0, 0), jaw=(6, 0, 0), tail1=(-12, 0, 8), tail2=(6, 0, 12), ora_l=(-6, 0, 0), hips__w=(0, 0, -0.045))), 48: R0}
    A['attack'] = {0: R0,
                   10: fot(k(hips__w=(0, 0.12, -0.15), chest=(4, 0, 0), neck=(26, 0, 0), head=(-22, 0, 0), jaw=(10, 0, 0), tail1=(-22, 0, 0), ora_l=(-30, 0, 0), ora_r=(-30, 0, 0))),
                   14: fot(k(hips__w=(0, -0.22, 0.02), neck=(-4, 0, 0), head=(4, 0, 0), jaw=(40, 0, 0), tail1=(5, 0, 0)), {'upperarm_l': (0, -0.2, 0.12), 'upperarm_r': (0, -0.2, 0.12)}),
                   16: fot(k(hips__w=(0, -0.45, 0.05), neck=(-10, 0, 0), head=(8, 0, 0), jaw=(4, 0, 0), tail1=(10, 0, 0)), {'upperarm_l': (0, -0.38, 0.1), 'upperarm_r': (0, -0.38, 0.1)}),
                   21: fot(k(hips__w=(0, -0.42, 0.03), neck=(-6, 0, -10), head=(10, 0, -20), jaw=(2, 0, 0)), {'upperarm_l': (0, -0.4, 0), 'upperarm_r': (0, -0.4, 0)}),
                   27: fot(k(hips__w=(0, -0.15, 0)), {'upperarm_l': (0, -0.12, 0), 'upperarm_r': (0, -0.12, 0)}),
                   36: R0}
    # yl (howl): sätter sig bakåt, sträcker huvudet mot himlen och ylar
    yl = dict(hips__w=(0, 0.1, -0.2), hips=(-14, 0, 0), chest=(-10, 0, 0), neck=(-34, 0, 0), head=(-28, 0, 0), jaw=(36, 0, 0), tail1=(10, 0, 0), ora_l=(-25, 0, 0), ora_r=(-25, 0, 0))
    A['attack2'] = {0: R0, 8: fot(k(hips__w=(0, 0.04, -0.08), neck=(18, 0, 0), head=(-8, 0, 0))),
                    17: fot(k(**yl)), 30: fot(k(**dict(yl, jaw=(32, 0, 0), head=(-30, 0, 6)))), 40: R0}
    A['hit'] = {0: R0, 3: fot(k(hips__w=(0, 0.14, 0.02), neck=(-14, 0, 0), head=(-16, 0, 8), jaw=(22, 0, 0), ora_l=(-35, 0, 0), ora_r=(-35, 0, 0), tail1=(-25, 0, 0))),
                8: fot(k(hips__w=(0, 0.07, 0), neck=(-4, 0, 0), head=(-10, 0, 4))), 16: R0}
    liggben = dict(upperarm_l=(-20, 0, 0), forearm_l=(25, 0, 0), upperarm_r=(-10, 0, 0), forearm_r=(15, 0, 0), thigh_l=(-25, 0, 0), shin_l=(-20, 0, 0), thigh_r=(-15, 0, 0), shin_r=(-10, 0, 0))
    A['dod'] = {0: R0, 5: fot(k(hips__w=(0, 0.1, 0.02), neck=(-18, 0, 0), head=(-12, 0, 0), jaw=(26, 0, 0), ora_l=(-30, 0, 0), ora_r=(-30, 0, 0))),
                14: fot(k(hips__w=(0, 0.06, -0.38), hips=(0, 18, 0), neck=(4, 0, 0), head=(4, 0, 0), jaw=(22, 0, 0), tail1=(-30, 0, 0))),
                22: varld(k(hips__w=(0, 0.06, -0.72), hips=(0, 82, 0), neck=(18, 0, 0), head=(14, 0, 0), jaw=(28, 0, 0), tail1=(-20, 0, 0), tail2=(-10, 0, 0), ora_l=(-20, 0, 0), ora_r=(-20, 0, 0), **liggben)),
                36: varld(k(hips__w=(0, 0.06, -0.74), hips=(0, 84, 0), neck=(20, 0, 0), head=(15, 0, 0), jaw=(28, 0, 0), tail1=(-20, 0, 0), tail2=(-10, 0, 0), ora_l=(-20, 0, 0), ora_r=(-20, 0, 0), **liggben))}

# =====================================================================================
elif NAMN in ('duskknight', 'dusking'):
    KUNG = NAMN == 'dusking'
    SK = 1.72 if KUNG else 1.0  # kungen är samma rustade kropp i bosstorlek
    BR = 1.1 if KUNG else 1.0   # och lite bredare
    mt('arm', 'rustning', d['rustning'], 0.35, 0.8)
    mt('arm2', 'rustning_mork', d['rustning2'], 0.4, 0.8)
    mt('trim', 'trim', d['trim'], 0.3, 0.9)
    mt('klinga', 'klinga', d['klinga'], 0.25, 0.85)
    mt('under', 'underdrakt', d['under'], 0.75)
    mt('lader', 'lader', d['lader'], 0.7)
    mt('tyg', 'tyg', d['tyg'], 0.8)
    mt('tyg2', 'tyg_mork', d['tyg2'], 0.85)
    mt('glod', 'glod', d['glod'], 0.3, 0, d['glod'], 5)
    mt('glod2', 'glod_mjuk', d['glod'], 0.3, 0, d['glod'], 1.5)
    if KUNG:
        mt('hud', 'hud', d['hud'], 0.6)
        mt('har', 'har', d['har'], 0.45)
        mt('har2', 'har_ljus', d['har2'], 0.45)
        mt('pals', 'pals', d['pals'], 0.9)
        mt('pals2', 'pals_ljus', d['pals2'], 0.9)
        mt('krona', 'krona', d['krona'], 0.35, 0.6)
        mt('klot', 'skuggklot', '#2a1a40', 0.3, 0, '#8a4ae0', 2.2)

    def Q(x, y, z):
        return V((x * BR, y, z)) * SK
    J = dict(pelvis=Q(0, 0, 0.98), spine=Q(0, 0.01, 1.18), chest=Q(0, 0, 1.38), neckb=Q(0, 0.01, 1.57), headb=Q(0, 0, 1.64),
             sh=Q(0.27, 0, 1.5), el=Q(0.4, 0.03, 1.26), wr=Q(0.5, -0.01, 1.04), pa=Q(0.54, -0.03, 0.95),
             hip=Q(0.12, 0, 0.95), kn=Q(0.14, -0.04, 0.53), an=Q(0.15, 0.01, 0.11), to=Q(0.15, -0.15, 0.03))
    f = SK * BR
    RAD = dict(pelvis=(0.17 * f, 0.13 * f), spine=(0.14 * f, 0.11 * f), chest=(0.2 * f, 0.14 * f), neckb=0.06 * SK, headb=0.055 * SK,
               sh=0.085 * f, el=0.06 * f, wr=0.048 * f, pa=0.04 * f, hip=0.1 * f, kn=0.07 * f, an=0.05 * SK, to=(0.045 * SK, 0.035 * SK))
    hr = (0.152 if KUNG else 0.145) * SK
    hc = V((0, -0.01 * SK, 1.64 * SK + hr * 1.02))
    U = lambda p: hc + V(p) * hr
    mz = 0.14 * SK if KUNG else 0.42 * SK  # mantelns nederkant
    xb = [('mantel1', Q(0, 0.2, 1.48), Q(0, 0.3, 1.0), 'chest'), ('mantel2', Q(0, 0.3, 1.0), V((0, 0.42 * SK, mz + (0.5 * SK if KUNG else 0))), 'mantel1')]
    if KUNG:
        xb.append(('mantel3', xb[1][2], V((0, 0.55 * SK, mz)), 'mantel2'))
        KLOT = [Q(0.62, 0.3, 1.82), Q(-0.66, 0.34, 1.62), Q(0.7, 0.1, 0.98), Q(-0.62, 0.2, 0.8)]
        for i, p in enumerate(KLOT):
            xb.append((f'klot{i + 1}', p, p + V((0, 0, 0.12 * SK)), 'hips'))
    JJ, body = tvabent(J, RAD, (Q(0, 0, 1.64), V((0, 0, hc.z + hr))), xb, sub=1)
    C = JJ['chest']
    # ---- huvudet
    if KUNG:
        def ansiktsform(v):  # som hjältarnas huvud (fabrik.huvud), lite smalare haka
            x, y, z = v
            if z < 0:
                t = -z
                z = z * 1.15
                x = x * (1 - 0.45 * t ** 1.6)
                y = y * (1 - 0.22 * t ** 1.6) - 0.10 * t ** 2
            if y < 0:
                y *= 0.88
            return V((x * 0.93, y * 0.96, z))
        put(form('huvud', hc, hr, ansiktsform, M['ansikte'], seg=26, rings=18, front=lambda c: c.y < 0.2), 'head')
        for x in (1, -1):  # spetsiga öron
            o = cone(f'ora{x}', 0.22 * hr, 0.0, 1.0 * hr, tuple(U((1.0 * x, 0.15, 0.0))), M['hud'], seg=6, scale=(1, 0.35, 1))
            o.rotation_euler = (R(-20), R(70 * x), 0)
            put(o, 'head')
        # hårkalott och långt silverhår
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=18, v_segments=12, radius=1)
        bad = [v for v in bm.verts if v.co.z < -0.5 or (v.co.y < -0.3 and v.co.z < 0.5) or (v.co.y < 0.1 and v.co.z < -0.05)]
        bmesh.ops.delete(bm, geom=bad, context='VERTS')
        for v in bm.verts:
            v.co = V((v.co.x * 1.08, v.co.y * 1.1 + 0.04, v.co.z * 1.06 + 0.03))
        put(_obj('harkalott', bm, M['har'], loc=tuple(hc), scale=(hr,) * 3, solid=0.03), 'head')
        for i in range(5):  # lugg i spetsar över pannan
            u = (i / 4 - 0.5) * 1.5
            put(strand(f'lugg{i}', curve(U((u * 0.75, -0.55, 0.82)), U((u * 0.95, -1.1, 0.62)), U((u * 1.05, -1.04, 0.2 - 0.25 * (i % 2))), 7),
                       [0.3 * hr * (0.7 + 0.3 * min(1, t * 4)) * (1 - t) ** 0.8 for t in (j / 6 for j in range(7))][:-1] + [0], M['har'], flat=0.4), 'head')
        for i in range(7):  # långt hår ned över ryggen
            u = (i / 6 - 0.5) * 2
            p0 = U((u * 0.75, 0.6 - abs(u) * 0.25, 0.5 - abs(u) * 0.2))
            p1 = U((u * 1.3, 1.5, -0.8))
            p2 = U((u * 1.5, 1.6 + abs(u) * 0.3, -3.6 + abs(u) * 0.6))
            ws = [0.34 * hr * (0.7 + 0.3 * min(1, t * 4)) * (1 - t) ** 0.7 for t in (j / 8 for j in range(9))]
            ws[-1] = 0
            put(strand(f'har{i}', curve(p0, p1, p2, 9), ws, M['har2'] if i % 3 == 1 else M['har'], flat=0.35), 'head')
        for x in (1, -1):  # sidlockar framför öronen
            put(strand(f'sidlock{x}', curve(U((0.8 * x, -0.35, 0.45)), U((1.1 * x, -0.55, -0.4)), U((0.95 * x, -0.5, -1.7)), 8),
                       [0.28 * hr * (1 - j / 7) ** 0.7 for j in range(7)] + [0], M['har'], flat=0.4), 'head')
        # kronan: guldband med violetta stenar och svarta spiror
        kz = U((0, 0.05, 0.6))
        put(cone('kronband', 0.98 * hr, 1.04 * hr, 0.22 * hr, tuple(kz), M['trim'], rot=(-8, 0, 0), seg=20), 'head')
        put(torus('kronkant', 1.0 * hr, 0.035 * hr, tuple(kz - V((0, 0, 0.1 * hr))), M['trim'], rot=(-8, 0, 0), seg=20, rseg=4), 'head')
        for i in range(9):
            a = R(-150 + 300 * i / 8)
            ring = V((math.sin(a) * hr, -math.cos(a) * hr * 1.0 + 0.04 * hr, 0))
            p = kz + ring + V((0, 0, 0.05 * hr - ring.y * 0.14))
            L = hr * (1.7 if i == 4 else (1.2 if i in (3, 5) else (0.85 if i in (2, 6) else 0.6)))
            dv = (ring.normalized() * 0.32 + V((0, 0, 1))).normalized()
            spets(f'spira{i}', p, dv, 0.13 * hr, L, M['krona'], 'head', seg=5)
            if i in (2, 4, 6):
                kristall(f'kronsten{i}', 0.07 * hr, p + ring.normalized() * 0.04 * hr + V((0, 0, 0.02 * hr)), M['glod'], 'head', h=1.5)
    else:
        def hjalmform(v):
            x, y, z = v
            if z < 0:
                t = -z
                x *= 1 - 0.3 * t ** 1.5
                y *= 1 - 0.12 * t ** 1.5
            if y < 0:
                y *= 0.9
            return V((x * 0.92, y * 0.98, z * 1.06))
        put(form('huvud', hc, hr, hjalmform, M['ansikte'], seg=26, rings=18, front=lambda c: c.y < 0.15), 'head')
        # kam längs hjälmens topp (gotisk fena)
        kam = outline('hjalmkam', [(-0.55, 0.92), (-0.25, 1.22), (0.25, 1.42), (0.85, 1.38), (1.25, 1.05), (1.05, 0.95), (0.6, 1.08), (0.0, 1.06), (-0.4, 0.95)], 0.12, (0, 0, 0), M['arm2'], bevel=0.02)
        kam.scale = (hr,) * 3
        kam.rotation_euler = (0, 0, R(90))
        kam.location = tuple(hc)
        put(kam, 'head')
        kk = outline('hjalmkamkant', [(-0.5, 0.96), (-0.22, 1.26), (0.25, 1.46), (0.85, 1.42), (0.88, 1.36), (0.25, 1.38), (-0.25, 1.18)], 0.16, (0, 0, 0), M['trim'], bevel=0.01)
        kk.scale = (hr,) * 3
        kk.rotation_euler = (0, 0, R(90))
        kk.location = tuple(hc)
        put(kk, 'head')
        for x in (1, -1):
            # bakåtsvepta horn från tinningarna
            pts = curve(U((0.78 * x, 0.05, 0.42)), U((1.35 * x, 0.35, 0.75)), U((1.2 * x, 1.2, 1.35)), 9)
            put(strand(f'horn{x}', pts, [0.17 * hr * (1 - j / 8) ** 0.8 + 0.004 for j in range(8)] + [0], M['arm2'], flat=0.8, nsec=6), 'head')
            put(torus(f'hornring{x}', 0.15 * hr, 0.04 * hr, tuple(pts[1]), M['trim'], rot=qrot(pts[2] - pts[0]), seg=10, rseg=4), 'head')
            # kindskydd med glödande sten
            ks = outline(f'kindskydd{x}', [(0, 0.45), (0.5, 0.3), (0.55, -0.4), (0.2, -0.85), (-0.1, -0.5)], 0.09, (0, 0, 0), M['arm2'], bevel=0.02)
            ks.scale = (hr,) * 3
            ks.rotation_euler = (0, 0, R(-90 * x + 8 * x))
            ks.location = tuple(U((0.86 * x, 0.12, -0.05)))
            put(ks, 'head')
            kristall(f'kindsten{x}', 0.07 * hr, U((0.97 * x, 0.1, 0.05)), M['glod'], 'head', h=1.5, rot=(0, 90 * x, 0))
    # ---- bröst, mage och krage
    bp = C + Q(0, -0.025, -0.02)
    put(sphere('brostplat', 0.255 * f, tuple(bp), M['arm'], scale=(1.06, 0.76, 0.88), seg=20, rings=12), 'chest')
    put(box('brostkam', (0.035 * f, 0.05 * f, 0.3 * f), tuple(bp + Q(0, -0.17, 0.0)), M['arm2'], bevel=0.01 * SK), 'chest')
    for x in (1, -1):
        put(tube(f'brostlist{x}', curve(bp + Q(0.04 * x, -0.17, 0.15), bp + Q(0.2 * x, -0.15, 0.14), bp + Q(0.26 * x, -0.05, -0.02), 7), 0.012 * SK, M['trim'], nsec=5), 'chest')
        glodlinje(f'brostglod{x}', curve(bp + Q(0.03 * x, -0.2, -0.04), bp + Q(0.14 * x, -0.17, -0.1), bp + Q(0.24 * x, -0.08, -0.16), 6), 0.005 * SK, 'chest', M['glod2'])
    # skymningsmärket: nedåtvänd månskära runt en glödande sten
    skara = [(math.sin(R(a)) * 0.1, -math.cos(R(a)) * 0.1 + 0.02) for a in range(-110, 111, 22)] + [(math.sin(R(a)) * 0.065, -math.cos(R(a)) * 0.05 - 0.01) for a in range(110, -111, -22)]
    put(platta('brostmarke', [(x * SK, z * SK) for x, z in skara], 0.02 * SK, bp + Q(0, -0.195, 0.06), M['trim'], bevel=0), 'chest')
    kristall('broststen', 0.04 * SK, bp + Q(0, -0.205, 0.07), M['glod'], 'chest', h=1.5)
    for i in range(3):  # magens lameller
        z = JJ['spine'].z + (0.05 - i * 0.075) * SK
        put(cone(f'magplat{i}', (0.17 - i * 0.004) * f, (0.16 - i * 0.004) * f, 0.07 * SK, (0, -0.005 * SK, z), M['arm2'] if i % 2 else M['arm'], scale=(1.06, 0.76, 1), seg=16), 'spine')
        put(torus(f'magkant{i}', (0.168 - i * 0.004) * f, 0.006 * SK, (0, -0.005 * SK, z - 0.035 * SK), M['trim'], scale=(1.06, 0.76, 1), seg=14, rseg=4), 'spine')
    n = JJ['neckb']
    kr, _, _ = shell('krage', 0.14 * f, M['arm2'], cut=-0.6, scale=(1.05, 1.0, 0.75), thick=0.02 * SK, seg=16, rings=10)
    kr.location = tuple(n + Q(0, 0.02, -0.06))
    put(kr, 'chest')
    put(torus('kragekant', 0.125 * f, 0.016 * SK, tuple(n + Q(0, 0.02, 0.025)), M['trim'], seg=18, rseg=5), 'chest')
    for i, a in enumerate((-40, 0, 40)):  # taggar bak på kragen
        aa = R(a)
        spets(f'kragtagg{i}', n + Q(math.sin(aa) * 0.1, 0.1, 0.02), V((math.sin(aa) * 0.5, 0.6, 1)), 0.025 * SK, (0.14 if a == 0 else 0.11) * SK, M['arm2'], 'chest', seg=5)
    # ---- axelskydd i tre lager med taggar
    for s, x in (('l', 1), ('r', -1)):
        st = 1.0
        r = 0.19 * st * f / SK * SK
        obs = []
        sg, rg = (14, 7) if KUNG else (18, 10)
        dome, zr, rr = shell(f'axel_{s}', r, M['arm'], cut=-0.02, scale=(1.0, 1.1, 0.72), thick=0.025 * SK, seg=sg, rings=rg)
        obs.append(dome)
        obs.append(torus(f'axelkant_{s}', rr * 1.02, 0.014 * SK, (0, 0, zr), M['trim'], scale=(1.0, 1.1, 1.0), seg=sg + 4, rseg=4))
        for j, (mm, dz, sc) in enumerate(((M['arm2'], -0.075, 0.97), (M['arm'], -0.14, 0.93))):
            d2, z2, r2 = shell(f'axel{j + 2}_{s}', r * sc, mm, cut=-0.02, scale=(1.0, 1.1, 0.55), thick=0.02 * SK, seg=sg, rings=rg - 2)
            d2.location = (0, 0, dz * st * SK)
            obs.append(d2)
            obs.append(torus(f'axelkant{j + 2}_{s}', r2 * 1.02, 0.011 * SK, (0, 0, dz * st * SK + z2), M['trim'], scale=(1.0, 1.1, 1.0), seg=sg + 4, rseg=4))
        ntagg = 5 if KUNG else 3
        for i in range(ntagg):
            a = (i - (ntagg - 1) / 2) * (24 if KUNG else 30)
            L = (0.2 - abs(a) * 0.0018) * st * SK
            c_ = cone(f'axeltagg_{s}{i}', 0.03 * st * SK, 0, L, (math.sin(R(a)) * 0.02 * SK, math.sin(R(a)) * 0.12 * st * SK, r * 0.62 + L * 0.4), M['arm2'], seg=6)
            c_.rotation_euler = (R(a * 0.9), R(-15 * x), 0)
            obs.append(c_)
        obs.append(crystal(f'axelsten_{s}', 0.025 * SK, (0, -r * 0.95, -0.02 * SK), M['glod'], 1.5))
        g = group(f'axelskydd_{s}', obs, loc=tuple(JJ[f'sh_{s}'] + Q((0.06 if KUNG else 0.035) * x, 0, 0.0 if KUNG else 0.05)), rot=(0, (48 if KUNG else 40) * x, 0))
        put(g, f'shoulder_{s}')
    # ---- armar och händer
    for s, x in (('l', 1), ('r', -1)):
        sh, el, wr, pa = JJ[f'sh_{s}'], JJ[f'el_{s}'], JJ[f'wr_{s}'], JJ[f'pa_{s}']
        ua, fa = el - sh, wr - el
        put(cone(f'overarm_{s}', 0.07 * f, 0.064 * f, ua.length * 0.7, tuple(sh.lerp(el, 0.55)), M['arm2'], rot=qrot(ua), seg=12), f'upperarm_{s}')
        put(torus(f'overarmband_{s}', 0.069 * f, 0.007 * SK, tuple(sh.lerp(el, 0.72)), M['trim'], rot=qrot(ua), seg=14, rseg=4), f'upperarm_{s}')
        put(sphere(f'armbage_{s}', 0.066 * f, tuple(el + Q(0, 0.02, 0)), M['arm'], seg=10, rings=7, scale=(1, 1.1, 1)), f'forearm_{s}')
        spets(f'armbagstagg_{s}', el + Q(0.02 * x, 0.06, 0), V((0.3 * x, 1, -0.2)), 0.03 * SK, 0.13 * SK, M['arm2'], f'forearm_{s}', seg=5)
        put(cone(f'handske_{s}', 0.058 * f, 0.082 * f, fa.length * 0.72, tuple(el.lerp(wr, 0.55)), M['arm'], rot=qrot(fa), seg=14), f'forearm_{s}')
        put(cone(f'manschett_{s}', 0.07 * f, 0.095 * f, 0.05 * SK, tuple(el.lerp(wr, 0.95)), M['trim'], rot=qrot(fa), seg=14), f'forearm_{s}')
        fwd = V((0, -1, 0))
        dn = fa.normalized()
        out = (fwd - dn * fwd.dot(dn)).normalized()
        side = dn.cross(fwd).normalized()
        glodlinje(f'armglod_{s}', [el.lerp(wr, 0.25) + out * 0.066 * f, el.lerp(wr, 0.85) + out * 0.084 * f], 0.004 * SK, f'forearm_{s}', M['glod2'])
        hd = wr + dn * 0.06 * SK
        hob = [box(f'handflata_{s}', (0.085 * f, 0.06 * f, 0.075 * f), tuple(hd), M['arm2'], bevel=0.016 * SK)]
        hob[0].rotation_euler = [R(a) for a in qrot(dn)]
        for i in range(4):
            base = hd + dn * 0.04 * f + side * (i - 1.5) * 0.021 * f
            if s == 'r':  # krökta runt svärdets grepp
                pts = [base + out * 0.01 * f, base + dn * 0.035 * f + out * 0.005 * f, base + dn * 0.04 * f - out * 0.035 * f, base + dn * 0.015 * f - out * 0.05 * f]
            else:  # klolik, öppen
                pts = [base, base + dn * 0.05 * f + side * (i - 1.5) * 0.01 * f, base + dn * 0.085 * f - out * 0.025 * f + side * (i - 1.5) * 0.015 * f]
            hob.append(tube(f'finger_{s}{i}', pts, 0.011 * f, M['arm2'], nsec=5))
            dk = (pts[-1] - pts[-2]).normalized()
            hob.append(cone(f'fingerklo_{s}{i}', 0.009 * f, 0, 0.035 * f, tuple(pts[-1] + dk * 0.015 * f), M['trim'], rot=qrot(dk), seg=4))
        tb = hd + side * (-0.045 if s == 'l' else 0.045) * f
        hob.append(tube(f'tumme_{s}', [tb, tb + dn * 0.03 * f - out * 0.02 * f, tb + dn * 0.045 * f - out * 0.035 * f], 0.012 * f, M['arm2'], nsec=5))
        put(group(f'hand_{s}', hob), f'hand_{s}')
    # ---- bälte, höftplåtar och tabard / pansarkjol
    p = JJ['pelvis']
    put(cone('balte', 0.185 * f, 0.185 * f, 0.065 * SK, tuple(p), M['lader'], scale=(1, 0.78, 1), seg=16), 'hips')
    put(box('spanne', (0.1 * SK, 0.035 * SK, 0.08 * SK), tuple(p + Q(0, -0.15, 0)), M['trim'], bevel=0.012 * SK), 'hips')
    kristall('spannesten', 0.02 * SK, p + Q(0, -0.172, 0), M['glod'], 'hips')
    if KUNG:  # lång pansarkjol av plåtar runt höften
        for i in range(9):
            a = R(-160 + 320 * i / 8)
            pl = outline(f'kjolplat{i}', [(-0.075, 0), (0.075, 0), (0.07, -0.36), (0, -0.44), (-0.07, -0.36)], 0.02, (0, 0, 0), M['arm'] if i % 2 else M['arm2'], bevel=0)
            pl.scale = (SK * BR, SK, SK)
            pl.location = tuple(p + V((math.sin(a) * 0.185 * f, -math.cos(a) * 0.15 * f, -0.03 * SK)))
            pl.rotation_euler = (R(-12), 0, -a)
            ben_ = 'thigh_r' if math.sin(a) < -0.25 and math.cos(a) > 0.2 else ('thigh_l' if math.sin(a) > 0.25 and math.cos(a) > 0.2 else 'hips')
            kk = outline(f'kjolkant{i}', [(-0.078, 0.01), (0.078, 0.01), (0.073, -0.365), (0, -0.452), (-0.073, -0.365)], 0.012, (0, 0, 0), M['trim'], bevel=0)
            kk.scale = pl.scale
            kk.location = tuple(V(pl.location) + V((math.sin(a), -math.cos(a), 0)) * -0.004 * SK)
            kk.rotation_euler = pl.rotation_euler
            put(pl, ben_)
            put(kk, ben_)
    else:
        for x in (1, -1):  # gotiska höftplåtar
            for i in range(2):
                pl = outline(f'tasset{x}{i}', [(-0.09, 0), (0.09, 0), (0.08, -0.2), (0, -0.25), (-0.08, -0.2)], 0.02, (0, 0, 0), M['arm'] if i == 0 else M['arm2'], bevel=0.006)
                pl.location = tuple(p + V((0.16 * x, -0.06 + i * 0.12, -0.03 - i * 0.02)))
                pl.rotation_euler = (R(-8 + i * 14), R(-14 * x), R(-70 * x + i * 40 * x))
                put(pl, f'thigh_{"l" if x > 0 else "r"}')
        # trasig tabard fram och bak
        for nm, y0, ln, m_, sgn in (('tabard_fram', -0.15, 0.5, M['tyg'], -1), ('tabard_bak', 0.15, 0.55, M['tyg2'], 1)):
            tb = tygark(nm, 4, 3, lambda u, t, y0=y0, ln=ln, sgn=sgn: p + V(((u - 0.5) * (0.22 + 0.04 * t), y0 + sgn * 0.02 * t, -0.02 - t * ln)), m_, solid=0.012, tand=0.12)
            put(tb, 'hips')
    # ---- ben
    for s, x in (('l', 1), ('r', -1)):
        hp, kn, an = JJ[f'hip_{s}'], JJ[f'kn_{s}'], JJ[f'an_{s}']
        th, sh_ = kn - hp, an - kn
        put(cone(f'lar_{s}', 0.11 * f, 0.12 * f, th.length * 0.62, tuple(hp.lerp(kn, 0.58)), M['arm2'], rot=qrot(th), seg=12), f'thigh_{s}')
        put(torus(f'larband_{s}', 0.115 * f, 0.007 * SK, tuple(hp.lerp(kn, 0.75)), M['trim'], rot=qrot(th), seg=14, rseg=4), f'thigh_{s}')
        put(sphere(f'knaskal_{s}', 0.092 * f, tuple(kn + Q(0, -0.05, 0.01)), M['arm'], scale=(1, 0.8, 1.1), seg=10, rings=7), f'shin_{s}')
        spets(f'knatagg_{s}', kn + Q(0, -0.1, 0.03), V((0, -1, 0.5)), 0.035 * SK, 0.12 * SK, M['arm2'], f'shin_{s}', seg=5)
        kristall(f'knasten_{s}', 0.016 * SK, kn + Q(0, -0.125, -0.02), M['glod'], f'shin_{s}')
        put(cone(f'benskydd_{s}', 0.112 * f, 0.088 * f, sh_.length * 0.76, tuple(kn.lerp(an, 0.5) + Q(0, -0.01, 0)), M['arm'], rot=qrot(sh_), seg=14, scale=(1, 0.95, 1)), f'shin_{s}')
        a0, a1 = kn.lerp(an, 0.18) + Q(0, -0.1, 0), kn.lerp(an, 0.86) + Q(0, -0.08, 0)
        put(tube(f'benas_{s}', [a0, a0.lerp(a1, 0.5) + Q(0, -0.008, 0), a1], 0.009 * SK, M['arm2'], nsec=5), f'shin_{s}')
        glodlinje(f'benglod_{s}', [a0 + Q(0.025 * x, 0.012, 0), a1 + Q(0.022 * x, 0.01, 0)], 0.0035 * SK, f'shin_{s}', M['glod2'])
        put(torus(f'stovelkant_{s}', 0.086 * f, 0.011 * SK, tuple(an + Q(0, 0, 0.05)), M['trim'], seg=14, rseg=4), f'shin_{s}')
        put(box(f'stovel_{s}', (0.15 * f, 0.26 * SK, 0.11 * SK), tuple(an + Q(0, -0.06, -0.05)), M['arm2'], bevel=0.03 * SK), f'foot_{s}')
        put(box(f'taplat_{s}', (0.13 * f, 0.1 * SK, 0.07 * SK), tuple(an + Q(0, -0.17, -0.04)), M['arm'], bevel=0.025 * SK), f'foot_{s}')
        spets(f'taspets_{s}', an + Q(0, -0.22, -0.06), V((0, -1, 0.15)), 0.04 * SK, 0.1 * SK, M['arm2'], f'foot_{s}', seg=6, scale=(1.2, 1, 0.6))
    # ---- mantel (viktad mot mantelbenen så att den böljar)
    sx_ = (0.62 if KUNG else 0.5) * BR
    top = C.z + 0.14 * SK
    fall = (0.22 if KUNG else 0.14) * SK
    ln = top - mz

    def mp(u, t, dd=0.0):
        w = sx_ * SK + t * 0.3 * SK
        xx = (u - 0.5) * w
        uu = u - 0.5
        yy = 0.2 * SK + t * fall + math.sin(uu * 14 + t * 3) * 0.04 * SK * (0.3 + t) - uu * uu * 0.15 * SK * (1 - t) + dd
        return V((xx, yy, top - t * ln))
    ytter = tygark('mantel', 10, 10, mp, M['tyg'], solid=0.012 * SK, tand=0.07)
    inner = tygark('mantelfoder', 10, 10, lambda u, t: mp(u, t, -0.012 * SK), M['tyg2'], solid=0.006 * SK, tand=0.07)
    mben = ['chest', 'mantel1', 'mantel2'] + (['mantel3'] if KUNG else [])
    vikta(ytter, mben, 0.25 * SK)
    vikta(inner, mben, 0.25 * SK)
    for x in (1, -1):
        sp = JJ[f'sh_{"l" if x > 0 else "r"}'] + Q(-0.1 * x, 0.12, 0.05)
        put(cone(f'mantelspanne{x}', 0.04 * SK, 0.04 * SK, 0.018 * SK, tuple(sp), M['trim'], rot=(70, 0, 0), seg=12), 'chest')
        kristall(f'mantelsten{x}', 0.016 * SK, sp + Q(0, -0.01, 0.006), M['glod'], 'chest')
    if KUNG:  # pälskrage runt nacken och axlarna
        for i in range(12):
            a = R(-125 + 250 * i / 11)
            root = n + Q(math.sin(a) * 0.17, math.cos(a) * 0.11 + 0.05, -0.04)
            out = V((math.sin(a), math.cos(a) * 0.8 + 0.3, 0.25)).normalized()
            tofs(f'pals{i}', root, root + out * 0.1 * SK + Q(0, 0, 0.06), root + out * 0.22 * SK + Q(0, 0.06, -0.08), 0.075 * SK, M['pals'] if i % 3 else M['pals2'], 'chest', nsec=4)
    # ---- vapen
    if KUNG:
        L, b = 1.25, 0.1
    else:
        L, b = 1.15, 0.085
    blad = [(-b, 0), (b, 0), (b * 0.95, L * 0.6), (b * 1.45, L * 0.65), (b * 0.8, L * 0.73), (b * 0.7, L * 0.9), (0, L), (-b * 0.7, L * 0.9), (-b * 0.8, L * 0.73), (-b * 1.45, L * 0.65), (-b * 0.95, L * 0.6)]
    obs = [outline('klinga', [(x * SK, z * SK) for x, z in blad], 0.03 * SK, (0, 0, 0), M['klinga'], bevel=0.01 * SK)]
    obs.append(outline('klingegg', [(x * SK * 0.45, z * SK * 0.97) for x, z in blad[:6]] + [(0, L * SK * 0.95)] + [(x * SK * 0.45, z * SK * 0.97) for x, z in blad[7:]], 0.034 * SK, (0, 0, 0.012 * SK), M['arm2'], bevel=0))
    obs.append(box('klingruna', (0.018 * SK, 0.04 * SK, L * 0.55 * SK), (0, 0, L * 0.36 * SK), M['glod'], bevel=0.004 * SK))
    for i in range(3):  # glödande runtecken längs klingan
        obs.append(box(f'klingtecken{i}', (0.05 * SK, 0.042 * SK, 0.012 * SK), (0, 0, (0.2 + i * 0.16) * L * SK), M['glod'], bevel=0.003 * SK))
    obs.append(outline('parer', [(x * SK, z * SK) for x, z in [(-0.24, 0.02), (-0.3, 0.13), (-0.17, 0.06), (-0.07, 0.08), (0, 0.13), (0.07, 0.08), (0.17, 0.06), (0.3, 0.13), (0.24, 0.02), (0.1, -0.05), (0, -0.04), (-0.1, -0.05)]],
                       0.06 * SK, (0, 0, 0), M['trim'], bevel=0.012 * SK))
    obs.append(crystal('parersten', 0.035 * SK, (0, -0.035 * SK, 0.03 * SK), M['glod'], 1.5))
    obs.append(cone('grepp', 0.028 * SK, 0.026 * SK, 0.24 * SK, (0, 0, -0.14 * SK), M['lader'], seg=8))
    obs.append(crystal('knapp', 0.04 * SK, (0, 0, -0.3 * SK), M['glod'], 1.4))
    obs.append(torus('knappring', 0.035 * SK, 0.01 * SK, (0, 0, -0.27 * SK), M['trim'], seg=10, rseg=4))
    svard = group('svard', obs)

    # ---- vilan: vänster fot fram, svärdet framför sig, lätt vriden
    STA = {'thigh_l': Q(0.01, -0.14, 0), 'thigh_r': Q(-0.01, 0.12, 0)}
    if KUNG:
        ready = {'hips.w': tuple(Q(0, 0, -0.03)), 'hips': (0, -6, 0), 'spine': (2, -3, 0), 'chest': (-2, -4, 0), 'neck': (2, 0, 0), 'head': (4, 12, 0),
                 'upperarm_r': (-28, 0, 6), 'forearm_r': (-55, 0, 0), 'hand_r': (0, 0, 0),
                 'upperarm_l': (-30, 0, -22), 'forearm_l': (-70, 0, 0), 'hand_l': (-20, 0, 0)}
    else:
        ready = {'hips.w': tuple(Q(0, 0, -0.03)), 'hips': (0, -8, 0), 'spine': (4, -4, 0), 'chest': (2, -6, 0), 'neck': (0, 0, 0), 'head': (-2, 16, 0),
                 'upperarm_r': (-32, 0, 8), 'forearm_r': (-62, 0, 0), 'hand_r': (0, 0, 0),
                 'upperarm_l': (-8, 0, 20), 'forearm_l': (-32, 0, 0), 'hand_l': (-10, 0, 0)}
    k = gor(ready)
    R0 = fot(ready, STA)
    satt(R0)
    hall(svard, 'hand_r', (0, -0.75, 1), fwd=(1, 0, 0))
    if KUNG:  # skuggklot över vänster handflata och fyra svävande klot runt kungen
        hp_ = ARM.matrix_world @ ARM.pose.bones['hand_l'].tail
        put(sphere('handklot', 0.075 * SK, tuple(hp_ + Q(0, -0.06, 0.09)), M['klot'], seg=14, rings=8), 'hand_l')
        put(torus('handklotring', 0.1 * SK, 0.008 * SK, tuple(hp_ + Q(0, -0.06, 0.09)), M['glod'], rot=(70, 20, 0), seg=16, rseg=4), 'hand_l')
        satt({})
        for i, pk in enumerate(KLOT):
            r_ = 0.075 * SK
            put(sphere(f'klot{i}', r_, tuple(pk), M['klot'], seg=12, rings=7), f'klot{i + 1}')
            put(torus(f'klotring{i}', r_ * 1.45, 0.012 * SK, tuple(pk), M['glod'], rot=(60 + i * 25, i * 40, 0), seg=14, rseg=3), f'klot{i + 1}')
            for j in range(3):
                a = j * 2.1 + i
                kristall(f'klotskarva{i}{j}', 0.022 * SK, pk + V((math.cos(a), 0.3 * math.sin(a), math.sin(a))) * r_ * 1.5, M['glod'], f'klot{i + 1}', h=1.8)
    satt({})

    A = {}
    KB = {}  # klotens gungning (lokalt Y = uppåt)
    if KUNG:
        def klot(fas, amp=0.05):
            return {f'klot{i + 1}.loc': (0, amp * SK * math.sin(fas + i * 1.6), 0) for i in range(4)}
        KB = klot
    else:
        KB = lambda fas, amp=0: {}
    A['idle'] = {0: dict(R0, **KB(0)),
                 16: dict(fot(k(chest=(ready['chest'][0] - 2, ready['chest'][1], 0), head=(ready['head'][0] + 2, ready['head'][1], 3), hips__w=tuple(Q(0, 0, -0.045)),
                               mantel1=(4, 0, 0), mantel2=(5, 0, 0), forearm_r=(ready['forearm_r'][0] - 4, 0, 0)), STA), **KB(2.1)),
                 32: dict(fot(k(chest=(ready['chest'][0] + 1, ready['chest'][1], 0), head=(ready['head'][0] - 1, ready['head'][1], -2), hips__w=tuple(Q(0, 0, -0.035)),
                               mantel1=(-2, 0, 3), mantel2=(-4, 0, 4)), STA), **KB(4.2)),
                 48: dict(R0, **KB(6.283))}
    if not KUNG:
        # nedåthugg: svärdet högt bakom huvudet, genom målet vid bild 16 och ned förbi höften
        A['attack'] = {0: R0,
                       8: fot(k(hips__w=tuple(Q(0, 0.05, 0)), hips=(0, -14, 0), spine=(-6, -10, 0), chest=(-10, -14, 0), head=(-8, 22, 0),
                                upperarm_r=(-172, 0, 22), forearm_r=(-70, 0, 0), hand_r=(10, 0, 0), upperarm_l=(-55, 0, -25), forearm_l=(-40, 0, 0), mantel1=(4, 0, 0), mantel2=(4, 0, 0)), STA),
                       13: fot(k(hips__w=tuple(Q(0, -0.12, -0.06)), hips=(0, 0, 0), spine=(8, 4, 0), chest=(8, 6, 0), head=(-4, 2, 0),
                                 upperarm_r=(-125, 0, 6), forearm_r=(-25, 0, 0), hand_r=(0, 0, 0), upperarm_l=(-15, 0, -20), forearm_l=(-30, 0, 0), mantel1=(-4, 0, 0), mantel2=(0, 0, 0)),
                               {'thigh_l': Q(0.01, -0.32, 0), 'thigh_r': Q(-0.01, 0.12, 0)}),
                       16: fot(k(hips__w=tuple(Q(0, -0.2, -0.1)), hips=(0, 6, 0), spine=(14, 8, 0), chest=(14, 10, 0), head=(-12, -8, 0),
                                 upperarm_r=(-80, 0, 0), forearm_r=(-8, 0, 0), hand_r=(30, 0, 0), upperarm_l=(10, 0, -25), forearm_l=(-25, 0, 0), mantel1=(-10, 0, 0), mantel2=(-4, 0, 0)),
                               {'thigh_l': Q(0.01, -0.38, 0), 'thigh_r': Q(-0.01, 0.12, 0)}),
                       21: fot(k(hips__w=tuple(Q(0, -0.22, -0.12)), hips=(0, 10, 0), spine=(22, 12, 0), chest=(18, 14, 0), head=(-18, -12, 0),
                                 upperarm_r=(-38, 0, -8), forearm_r=(-5, 0, 0), hand_r=(35, 0, 0), upperarm_l=(15, 0, -25), forearm_l=(-25, 0, 0), mantel1=(-14, 0, 0), mantel2=(-6, 0, 0)),
                               {'thigh_l': Q(0.01, -0.38, 0), 'thigh_r': Q(-0.01, 0.12, 0)}),
                       27: fot(k(hips__w=tuple(Q(0, -0.1, -0.05)), upperarm_r=(-40, 0, 4), forearm_r=(-40, 0, 0)), {'thigh_l': Q(0.01, -0.24, 0), 'thigh_r': Q(-0.01, 0.12, 0)}),
                       36: R0}
        # skuggklinga: svärdet dras bakåt åt höger, ett brett vågrätt hugg genom målet vid bild 17 och runt till vänster
        A['attack2'] = {0: R0,
                        10: fot(k(hips__w=tuple(Q(0, 0.04, -0.06)), hips=(0, -22, 0), spine=(4, -24, 0), chest=(2, -26, 0), head=(-4, 40, 0),
                                  upperarm_r=(-80, 0, 75), forearm_r=(-40, 0, 0), hand_r=(30, 0, 0), upperarm_l=(-70, 0, -10), forearm_l=(-60, 0, 0)), STA),
                        15: fot(k(hips__w=tuple(Q(0, -0.14, -0.1)), hips=(0, 2, 0), spine=(10, 4, 0), chest=(8, 6, 0), head=(-6, -4, 0),
                                  upperarm_r=(-88, 0, 12), forearm_r=(-10, 0, 0), hand_r=(35, 0, 0), upperarm_l=(-20, 0, -30), forearm_l=(-30, 0, 0), mantel1=(-4, 0, -8)),
                                {'thigh_l': Q(0.01, -0.34, 0), 'thigh_r': Q(-0.01, 0.12, 0)}),
                        17: fot(k(hips__w=tuple(Q(0, -0.18, -0.12)), hips=(0, 10, 0), spine=(12, 14, 0), chest=(10, 16, 0), head=(-8, -18, 0),
                                  upperarm_r=(-88, 0, -15), forearm_r=(-5, 0, 0), hand_r=(35, 0, 0), upperarm_l=(-10, 0, -40), forearm_l=(-25, 0, 0), mantel1=(-6, 0, -12)),
                                {'thigh_l': Q(0.01, -0.36, 0), 'thigh_r': Q(-0.01, 0.12, 0)}),
                        23: fot(k(hips__w=tuple(Q(0, -0.18, -0.12)), hips=(0, 24, 0), spine=(12, 26, 0), chest=(10, 30, 0), head=(-8, -36, 0),
                                  upperarm_r=(-85, 0, -70), forearm_r=(-10, 0, 0), hand_r=(30, 0, 0), upperarm_l=(0, 0, -45), forearm_l=(-25, 0, 0), mantel1=(-8, 0, -16)),
                                {'thigh_l': Q(0.01, -0.36, 0), 'thigh_r': Q(-0.01, 0.12, 0)}),
                        29: fot(k(hips__w=tuple(Q(0, -0.08, -0.05)), hips=(0, 10, 0), chest=(4, 10, 0)), {'thigh_l': Q(0.01, -0.24, 0), 'thigh_r': Q(-0.01, 0.12, 0)}),
                        38: R0}
    else:
        # kungens hugg: tvåhandsgrepp högt över huvudet, ett tungt slag rakt ned genom målet vid bild 17
        A['attack'] = {0: dict(R0, **KB(0)),
                       9: dict(fot(k(hips__w=tuple(Q(0, 0.06, 0.02)), hips=(0, -10, 0), spine=(-8, -8, 0), chest=(-12, -10, 0), head=(-10, 16, 0),
                                     upperarm_r=(-168, 0, 18), forearm_r=(-75, 0, 0), hand_r=(15, 0, 0), upperarm_l=(-150, 0, -30), forearm_l=(-80, 0, 0), mantel1=(4, 0, 0), mantel2=(4, 0, 0)), STA), **KB(1.0)),
                       14: dict(fot(k(hips__w=tuple(Q(0, -0.1, -0.06)), hips=(0, 0, 0), spine=(8, 2, 0), chest=(8, 4, 0), head=(-4, 4, 0),
                                      upperarm_r=(-120, 0, 6), forearm_r=(-25, 0, 0), hand_r=(0, 0, 0), upperarm_l=(-60, 0, -10), forearm_l=(-30, 0, 0), mantel1=(-4, 0, 0), mantel2=(0, 0, 0)),
                                    {'thigh_l': Q(0.01, -0.3, 0), 'thigh_r': Q(-0.01, 0.12, 0)}), **KB(1.8)),
                       17: dict(fot(k(hips__w=tuple(Q(0, -0.18, -0.12)), hips=(0, 6, 0), spine=(16, 6, 0), chest=(16, 8, 0), head=(-14, -6, 0),
                                      upperarm_r=(-78, 0, 0), forearm_r=(-8, 0, 0), hand_r=(40, 0, 0), upperarm_l=(-10, 0, -25), forearm_l=(-30, 0, 0), mantel1=(-10, 0, 0), mantel2=(-4, 0, 0)),
                                    {'thigh_l': Q(0.01, -0.36, 0), 'thigh_r': Q(-0.01, 0.12, 0)}), **KB(2.4, 0.08)),
                       23: dict(fot(k(hips__w=tuple(Q(0, -0.2, -0.13)), hips=(0, 8, 0), spine=(22, 10, 0), chest=(18, 12, 0), head=(-18, -10, 0),
                                      upperarm_r=(-62, 0, -6), forearm_r=(-5, 0, 0), hand_r=(30, 0, 0), upperarm_l=(0, 0, -25), forearm_l=(-30, 0, 0), mantel1=(-14, 0, 0), mantel2=(-6, 0, 0)),
                                    {'thigh_l': Q(0.01, -0.36, 0), 'thigh_r': Q(-0.01, 0.12, 0)}), **KB(3.4)),
                       30: dict(fot(k(hips__w=tuple(Q(0, -0.08, -0.05)), upperarm_r=(-40, 0, 4), forearm_r=(-40, 0, 0)), {'thigh_l': Q(0.01, -0.22, 0), 'thigh_r': Q(-0.01, 0.12, 0)}), **KB(4.6)),
                       39: dict(R0, **KB(6.283))}
        # skymningsvåg: vänster hand samlar mörker över huvudet, båda händerna stöts fram mot målet vid bild 18
        upp = dict(hips__w=tuple(Q(0, 0.06, 0.04)), hips=(-4, -6, 0), spine=(-8, -4, 0), chest=(-12, -4, 0), head=(-18, 8, 0),
                   upperarm_l=(-165, 0, -20), forearm_l=(-20, 0, 0), hand_l=(-10, 0, 0), upperarm_r=(-20, 0, 30), forearm_r=(-40, 0, 0), mantel1=(-8, 0, 0), mantel2=(-10, 0, 0))
        stot = dict(hips__w=tuple(Q(0, -0.14, -0.08)), hips=(4, 8, 0), spine=(12, 6, 0), chest=(10, 8, 0), head=(-12, -6, 0),
                    upperarm_l=(-88, 0, 0), forearm_l=(-5, 0, 0), hand_l=(-60, 0, 0), upperarm_r=(-50, 0, 25), forearm_r=(-30, 0, 0), mantel1=(-6, 0, 0), mantel2=(-2, 0, 0))
        A['attack2'] = {0: dict(R0, **KB(0)), 10: dict(fot(k(**upp), STA), **KB(1.0, 0.12)), 14: dict(fot(k(**dict(upp, chest=(-14, -4, 0))), STA), **KB(1.6, 0.14)),
                        18: dict(fot(k(**stot), {'thigh_l': Q(0.01, -0.3, 0), 'thigh_r': Q(-0.01, 0.12, 0)}), **KB(2.2, 0.06)),
                        28: dict(fot(k(**dict(stot, chest=(12, 8, 0))), {'thigh_l': Q(0.01, -0.3, 0), 'thigh_r': Q(-0.01, 0.12, 0)}), **KB(3.2)),
                        40: dict(R0, **KB(6.283))}
    A['hit'] = {0: dict(R0, **KB(0)), 3: dict(fot(k(hips__w=tuple(Q(0, 0.1, 0.02)), spine=(-10, -6, 0), chest=(-16, -8, 0), head=(-20, 20, 6), upperarm_l=(-50, 0, -40), forearm_l=(-60, 0, 0),
                                                  upperarm_r=(-15, 0, 20), mantel1=(8, 0, 0), mantel2=(10, 0, 0)), STA), **KB(0.8, 0.1)),
                8: dict(fot(k(hips__w=tuple(Q(0, 0.05, 0)), chest=(-6, -6, 0), head=(-8, 16, 0)), STA), **KB(1.6)), 16: dict(R0, **KB(3.0))}
    # döden: vacklar bakåt, faller på knä och störtar framåt
    kna = {'thigh_l': Q(0.01, -0.2, 0), 'thigh_r': Q(-0.01, 0.2, 0)}
    ligg = dict(hips__w=tuple(Q(0, -0.12, -0.66 if KUNG else -0.7)), hips=(84, 0, 0), spine=(4, 0, 0), chest=(2, 0, 0), neck=(-20, 0, 0), head=(-24, 0, 20),
                upperarm_l=(-140, 0, -40), forearm_l=(-30, 0, 0), upperarm_r=(-130, 0, 55), forearm_r=(-60, 0, 0), hand_r=(0, 30, 90), thigh_l=(-6, 0, -6), shin_l=(18, 0, 0), thigh_r=(-2, 0, 6), shin_r=(28, 0, 0),
                foot_l=(-20, 0, 0), foot_r=(-20, 0, 0), mantel1=(-16, 0, 0), mantel2=(-8, 0, 0))
    if KUNG:
        ligg['mantel3'] = (0, 0, 0)
    A['dod'] = {0: dict(R0, **KB(0)),
                5: dict(fot(k(hips__w=tuple(Q(0, 0.1, 0)), spine=(-14, 0, 0), chest=(-20, 0, 0), head=(-24, 10, 0), upperarm_r=(-20, 0, 25), upperarm_l=(-20, 0, -35)), STA), **KB(1.0)),
                13: dict(fot(k(hips__w=tuple(Q(0, -0.02, -0.4)), hips=(10, 0, 0), spine=(18, 0, 0), chest=(14, 0, 0), head=(22, 0, 0), upperarm_r=(-30, 0, 20), forearm_r=(-40, 0, 0), hand_r=(20, 0, 0),
                               upperarm_l=(0, 0, -10), forearm_l=(-10, 0, 0), mantel1=(6, 0, 0)), kna), **{f'klot{i + 1}.loc': (0, -0.2 * SK, 0) for i in range(4)} if KUNG else {}),
                15: dict(fot(k(hips__w=tuple(Q(0, -0.035, -0.42)), hips=(20, 0, 0), spine=(16, 0, 0), chest=(12, 0, 0), head=(15, 0, 2), upperarm_r=(-45, 0, 25), forearm_r=(-40, 0, 0), hand_r=(15, 0, 10),
                               upperarm_l=(-20, 0, -18), forearm_l=(-15, 0, 0), mantel1=(4, 0, 0)), kna), **{f'klot{i + 1}.loc': (0, -0.3 * SK, 0) for i in range(4)} if KUNG else {}),
                17: dict(fot(k(hips__w=tuple(Q(0, -0.05, -0.44)), hips=(32, 0, 0), spine=(14, 0, 0), chest=(10, 0, 0), head=(8, 0, 5), upperarm_r=(-60, 0, 30), forearm_r=(-40, 0, 0), hand_r=(10, 5, 20),
                               upperarm_l=(-45, 0, -25), forearm_l=(-20, 0, 0), mantel1=(2, 0, 0)), {'thigh_l': Q(0.01, -0.12, 0), 'thigh_r': Q(-0.01, 0.26, 0)}),
                         **{f'klot{i + 1}.loc': (0, -0.4 * SK, 0) for i in range(4)} if KUNG else {}),
                19: dict(fot(k(hips__w=tuple(Q(0, -0.065, -0.41)), hips=(44, 0, 0), spine=(12, 0, 0), chest=(8, 0, 0), head=(0, 0, 8),
                               upperarm_l=(-70, 0, -32), forearm_l=(-25, 0, 0), upperarm_r=(-75, 0, 35), forearm_r=(-40, 0, 0), hand_r=(5, 10, 30),
                               mantel1=(-1, 0, 0)), {'thigh_l': Q(0.01, -0.02, 0), 'thigh_r': Q(-0.01, 0.28, 0)}),
                         **{f'klot{i + 1}.loc': (0, -0.5 * SK, 0) for i in range(4)} if KUNG else {}),
                22: dict(fot(k(hips__w=tuple(Q(0, -0.08, -0.45)), hips=(55, 0, 0), spine=(10, 0, 0), chest=(6, 0, 0), head=(-6, 0, 10),
                               upperarm_l=(-90, 0, -40), forearm_l=(-30, 0, 0), upperarm_r=(-90, 0, 40), forearm_r=(-40, 0, 0), hand_r=(0, 15, 45),
                               mantel1=(-4, 0, 0)), {'thigh_l': Q(0.01, 0.1, 0), 'thigh_r': Q(-0.01, 0.3, 0)}), **{f'klot{i + 1}.loc': (0, -0.6 * SK, 0) for i in range(4)} if KUNG else {}),
                25: dict(varld(k(**dict(ligg, hips__w=tuple(Q(0, -0.1, -0.5)), hips=(72, 0, 0), thigh_l=(-30, 0, -4), shin_l=(75, 0, 0), thigh_r=(-24, 0, 4), shin_r=(80, 0, 0),
                                        foot_l=(-10, 0, 0), foot_r=(-10, 0, 0)))), **{f'klot{i + 1}.loc': (0, -0.8 * SK, 0) for i in range(4)} if KUNG else {}),
                28: dict(varld(k(**ligg)), **{f'klot{i + 1}.loc': (0, -0.95 * SK, 0) for i in range(4)} if KUNG else {}),
                36: dict(varld(k(**dict(ligg, head=(-26, 0, 22)))), **{f'klot{i + 1}.scl': (0.01, 0.01, 0.01) for i in range(4)} if KUNG else {},
                         **{f'klot{i + 1}.loc': (0, -1.0 * SK, 0) for i in range(4)} if KUNG else {})}

# =====================================================================================
elif NAMN == 'shade':
    # Skymningsskuggan: svävar en dryg halvmeter över marken i en trasig kåpa, inga ben, långa bleka klor
    mt('kapa', 'kapa', d['kapa'], 0.85)
    mt('kapa2', 'kapa_mork', d['kapa2'], 0.85)
    mt('kapa3', 'kapa_svart', d['kapa3'], 0.9)
    mt('hud', 'hud', d['hud'], 0.6)
    mt('klo', 'klor', d['klo'], 0.3, 0.1)
    mt('trim', 'trim', d['trim'], 0.3, 0.8)
    mt('glod', 'glod', d['glod'], 0.3, 0, d['glod'], 5)
    mt('glod2', 'glod_mjuk', d['glod'], 0.3, 0, d['glod'], 1.6)
    mt('glod3', 'glod_rosa', d['glod2'], 0.3, 0, d['glod2'], 3)
    PZ = 0.85  # bäckenet svävar här
    J = dict(pelvis=(0, 0, PZ), spine=(0, 0.01, 1.05), chest=(0, 0, 1.25), neckb=(0, 0.01, 1.42), headb=(0, 0, 1.48),
             sh=(0.21, 0.01, 1.36), el=(0.38, 0.03, 1.12), wr=(0.5, -0.02, 0.9), pa=(0.54, -0.05, 0.8))
    RAD = dict(pelvis=(0.14, 0.1), spine=(0.12, 0.09), chest=(0.16, 0.11), neckb=0.05, headb=0.05, sh=0.06, el=0.045, wr=0.035, pa=0.03)
    hr = 0.15
    hc = V((0, -0.02, 1.48 + hr))
    U = lambda p: hc + V(p) * hr
    xb = [('kapa1', V((0, 0.02, PZ)), V((0, 0.06, 0.5)), 'hips'), ('kapa2', V((0, 0.06, 0.5)), V((0, 0.12, 0.12)), 'kapa1')]
    JJ, body = tvabent(J, RAD, (V((0, 0, 1.48)), V((0, 0, hc.z + hr))), xb, sub=1, kropp_m=M['kapa3'], ben=False)
    C = JJ['chest']

    # ---- ansiktet (mörkret med de glödande ögonen) och huvan
    def skuggform(v):
        x, y, z = v
        if z < 0:
            x *= 1 - 0.3 * (-z) ** 1.5
        return V((x * 0.9, y * 0.9, z * 1.08))
    put(form('huvud', hc, hr, skuggform, M['ansikte'], seg=24, rings=16, front=lambda c: c.y < 0.2), 'head')
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=26, v_segments=16, radius=1)
    bad = [v for v in bm.verts if (v.co.y < -0.42 and v.co.z > -0.85) or v.co.z < -0.8]
    bmesh.ops.delete(bm, geom=bad, context='VERTS')
    for v in bm.verts:
        x, y, z = v.co
        y = y * 1.32 + 0.12
        x = x * 1.3
        z = z * 1.32 + 0.12
        if z > 0.6:  # spetsig topp som faller bakåt
            t = z - 0.6
            y += t * 1.1
            z += t * 0.35
            x *= 1 - t * 0.5
        if z < -0.4:  # huvan vidgas ned mot axlarna
            x *= 1 + (-0.4 - z) * 0.5
        v.co = V((x, y, z))
    put(_obj('huva', bm, M['kapa'], loc=tuple(hc), scale=(hr,) * 3, solid=0.025), 'head')
    put(torus('huvkant', 1.02 * hr, 0.05 * hr, tuple(U((0, -0.43 * 1.32 + 0.12, 0.08))), M['kapa2'], rot=(90, 0, 0), scale=(1.18, 1.38, 1), seg=24, rseg=5), 'head')
    put(torus('huvglod', 0.96 * hr, 0.022 * hr, tuple(U((0, -0.4 * 1.32 + 0.12, 0.08))), M['glod2'], rot=(90, 0, 0), scale=(1.18, 1.38, 1), seg=24, rseg=4), 'head')
    kristall('pannsten', 0.07 * hr, U((0, -0.62, 1.12)), M['glod'], 'head', h=1.6)
    for x in (1, -1):  # trasiga flikar som hänger från huvans kant
        put(strand(f'huvflik{x}', curve(U((0.95 * x, -0.42, -0.55)), U((1.05 * x, -0.5, -1.3)), U((0.9 * x, -0.4, -2.0)), 6),
                   [0.22 * hr * (1 - j / 5) ** 0.7 for j in range(5)] + [0], M['kapa'], flat=0.3), 'head')

    # ---- kåpan: en klocka från axlarna till en trasig fåll, bakåtsvept som om den drev fram
    def kp(u, t, dr=0.0):
        a = u * 2 * math.pi
        top, bot = 1.38, 0.14
        z = top - t * (top - bot)
        r = 0.15 + 0.29 * math.sin(min(t, 1.15) * math.pi / 2) ** 0.8 + 0.06 * t * t
        r *= 1 + 0.07 * math.sin(a * 7 + t * 2) * t
        r += dr
        y = math.cos(a) * r * 0.82 + 0.03 + t * t * 0.2
        return V((math.sin(a) * r, y, z))
    ytter = tygark('kapa', 22, 11, kp, M['kapa'], solid=0.014, tand=0.1)
    inner = tygark('kapafoder', 22, 11, lambda u, t: kp(u, t, -0.018), M['kapa3'], solid=0.008, tand=0.1)
    vikta(ytter, ['spine', 'chest', 'hips', 'kapa1', 'kapa2'], 0.22)
    vikta(inner, ['spine', 'chest', 'hips', 'kapa1', 'kapa2'], 0.22)
    # glödande band ovanför fållen och två runstrimmor ned längs framsidan
    vikta(tygark('kapakant', 22, 1, lambda u, t: kp(u, 0.8 + 0.035 * t, 0.009), M['glod2'], solid=0.004), ['spine', 'chest', 'hips', 'kapa1', 'kapa2'], 0.22)
    for j, u0 in enumerate((0.455, 0.545)):
        vikta(tygark(f'kapastrimma{j}', 1, 6, lambda u, t, u0=u0: kp(u0 + (u - 0.5) * 0.012, 0.22 + 0.55 * t, 0.009), M['glod2'], solid=0.004), ['spine', 'chest', 'hips', 'kapa1', 'kapa2'], 0.22)
    # trasor som hänger under fållen och skuggsvansen av glöd där benen skulle ha varit
    for i in range(7):
        a = (i / 7) * 2 * math.pi + 0.3
        r0 = 0.47
        p0 = V((math.sin(a) * r0, math.cos(a) * r0 * 0.82 + 0.23, 0.2))
        out = V((math.sin(a), math.cos(a) * 0.8, 0)).normalized()
        tofs(f'trasa{i}', p0, p0 + out * 0.02 + V((0, 0.03, -0.1)), p0 + out * 0.03 + V((0, 0.07, -0.2 - 0.04 * (i % 3))), 0.07, M['kapa2'] if i % 2 else M['kapa'], 'kapa2', nsec=4)
    put(sphere('skuggkarna', 0.26, (0, 0.12, 0.36), M['glod2'], scale=(1, 0.85, 0.45), seg=14, rings=8), 'kapa2')
    for i in range(3):
        x = (i - 1) * 0.12
        tofs(f'svans{i}', (x, 0.12, 0.34), (x * 1.3, 0.2, 0.12), (x * 1.5, 0.42 + 0.08 * abs(i - 1), -0.0 + 0.05 * abs(i - 1)), 0.09, M['glod2'], 'kapa2', nsec=5)
    # ---- axelslag med runor och amulett
    def ap(u, t):
        a = u * 2 * math.pi
        z = 1.47 - t * 0.27
        r = 0.11 + t * 0.2
        r *= 1 + 0.05 * math.sin(a * 5)
        return V((math.sin(a) * r * 1.15, math.cos(a) * r * 0.85 + 0.03, z))
    put(tygark('axelslag', 18, 3, ap, M['kapa2'], solid=0.014, tand=0.07), 'chest')
    for x in (1, -1):
        runa(f'axelruna{x}', (0.2 * x, -0.12, 1.3), x, 0.05, 'chest', M['glod'])
        for j in range(2):  # benvita taggar på axlarna
            spets(f'axeltagg{x}{j}', V((0.2 * x + 0.04 * j * x, 0.02 + 0.06 * j, 1.38 - 0.03 * j)), V((0.6 * x, 0.4, 1)), 0.025, 0.12 - j * 0.03, M['klo'], 'chest', seg=5)
    am = C + V((0, -0.2, 0.06))
    put(tube('amulettkedja', curve(C + V((-0.12, -0.14, 0.18)), am + V((0, -0.02, -0.02)), C + V((0.12, -0.14, 0.18)), 7), 0.006, M['trim'], nsec=4), 'chest')
    put(torus('amulettring', 0.04, 0.008, tuple(am), M['trim'], rot=(80, 0, 0), seg=14, rseg=4), 'chest')
    kristall('amulett', 0.03, am + V((0, -0.01, 0)), M['glod3'], 'chest', h=1.6)
    for i in range(3):  # tre skärvor som kretsar bakom huvudet
        a = R(-50 + 50 * i)
        kristall(f'skarva{i}', 0.03, hc + V((math.sin(a) * 0.3, 0.2, math.cos(a) * 0.26 + 0.05)), M['glod'], 'chest', h=2.0, rot=(0, -50 + 50 * i, 0))
    # ---- ärmar och klor
    for s, x in (('l', 1), ('r', -1)):
        sh, el, wr, pa = JJ[f'sh_{s}'], JJ[f'el_{s}'], JJ[f'wr_{s}'], JJ[f'pa_{s}']
        ua, fa = el - sh, wr - el
        put(cone(f'overarm_{s}', 0.07, 0.065, ua.length * 1.05, tuple(sh.lerp(el, 0.5)), M['kapa'], rot=qrot(ua), seg=10), f'upperarm_{s}')
        put(cone(f'arm_{s}', 0.065, 0.13, fa.length * 0.95, tuple(el.lerp(wr, 0.5)), M['kapa'], rot=qrot(fa), seg=12), f'forearm_{s}')
        put(cone(f'armfoder_{s}', 0.05, 0.115, fa.length * 0.96, tuple(el.lerp(wr, 0.52)), M['kapa3'], rot=qrot(fa), seg=10), f'forearm_{s}')
        dn = fa.normalized()
        fwd = V((0, -1, 0))
        out = (fwd - dn * fwd.dot(dn)).normalized()
        side = dn.cross(fwd).normalized()
        for j in range(4):  # trasig ärmkant
            a = j * math.pi / 2 + 0.4
            rp = wr - dn * 0.02 + (out * math.cos(a) + side * math.sin(a)) * 0.12
            tofs(f'armtrasa_{s}{j}', rp, rp + dn * 0.05 + (out * math.cos(a) + side * math.sin(a)) * 0.02, rp + dn * 0.1 + V((0, 0.03, 0)), 0.04, M['kapa'], f'forearm_{s}', nsec=4)
        glodlinje(f'armglod_{s}', [el.lerp(wr, 0.2) + out * 0.07, el.lerp(wr, 0.8) + out * 0.115], 0.005, f'forearm_{s}', M['glod2'])
        hd = wr + dn * 0.05
        hob = [sphere(f'handflata_{s}', 0.04, tuple(hd), M['hud'], scale=(1, 0.8, 1.1), seg=10, rings=6)]
        for i in range(4):
            base = hd + dn * 0.03 + side * (i - 1.5) * 0.02
            spr = side * (i - 1.5) * 0.03
            pts = [base, base + dn * 0.07 + spr - out * 0.02, base + dn * 0.12 + spr * 1.5 - out * 0.06]
            hob.append(tube(f'finger_{s}{i}', pts, 0.009, M['hud'], nsec=5))
            p1 = pts[-1]
            klo = curve(p1, p1 + dn * 0.07 + spr * 0.5 - out * 0.05, p1 + dn * 0.1 + spr * 0.6 - out * 0.14, 5)
            hob.append(strand(f'klo_{s}{i}', klo, [0.011, 0.01, 0.008, 0.005, 0.0], M['klo'], flat=0.9, nsec=5))
        tb = hd + side * (-0.04 if s == 'l' else 0.04)
        hob.append(strand(f'tumklo_{s}', curve(tb, tb + dn * 0.05 - out * 0.04, tb + dn * 0.06 - out * 0.1, 5), [0.01, 0.009, 0.007, 0.004, 0.0], M['klo'], flat=0.9, nsec=5))
        put(group(f'hand_{s}', hob), f'hand_{s}')

    # ---- vilan: lutar sig fram, underarmarna sträcks mot målet med klorna utspärrade
    ready = {'hips': (6, 0, 0), 'spine': (4, 0, 0), 'chest': (4, 0, 0), 'neck': (-2, 0, 0), 'head': (-8, 0, 0),
             'upperarm_l': (-35, 0, -18), 'forearm_l': (-40, 0, 0), 'hand_l': (-10, 0, 0),
             'upperarm_r': (-30, 0, 22), 'forearm_r': (-48, 0, 0), 'hand_r': (-10, 0, 0),
             'kapa1': (10, 0, 0), 'kapa2': (8, 0, 0)}
    k = gor(ready)
    R0 = fot(ready)
    satt({})
    A = {}
    A['idle'] = {0: R0,
                 12: fot(k(hips__w=(0, 0, 0.035), chest=(2, 0, 2), head=(-6, 0, -3), kapa1=(13, 0, 3), kapa2=(12, 0, 4), forearm_l=(-46, 0, 0), forearm_r=(-42, 0, 0))),
                 24: fot(k(hips__w=(0, 0, 0.06), chest=(6, 0, 0), head=(-10, 0, 2), kapa1=(8, 0, 0), kapa2=(14, 0, 0), hand_l=(-20, 0, 0), hand_r=(-2, 0, 0))),
                 36: fot(k(hips__w=(0, 0, 0.025), chest=(4, 0, -2), head=(-8, 0, 3), kapa1=(6, 0, -3), kapa2=(4, 0, -4))),
                 48: R0}
    # klohugg: drar sig bakåt och uppåt, glider fram och river nedåt framför sig, genom målet vid bild 16
    A['attack'] = {0: R0,
                   8: fot(k(hips__w=(0, 0.1, 0.1), hips=(-4, -10, 0), spine=(-6, -12, 0), chest=(-8, -16, 0), head=(-14, 18, 0),
                            upperarm_r=(-150, 0, 40), forearm_r=(-50, 0, 0), hand_r=(20, 0, 0), upperarm_l=(-50, 0, -35), forearm_l=(-50, 0, 0),
                            kapa1=(-4, 0, 0), kapa2=(-6, 0, 0))),
                   13: fot(k(hips__w=(0, -0.18, 0.04), hips=(8, 0, 0), spine=(8, 6, 0), chest=(8, 8, 0), head=(-12, -4, 0),
                             upperarm_r=(-115, 0, 12), forearm_r=(-25, 0, 0), hand_r=(10, 0, 0), upperarm_l=(-40, 0, -30), forearm_l=(-40, 0, 0),
                             kapa1=(18, 0, 0), kapa2=(14, 0, 0))),
                   16: fot(k(hips__w=(0, -0.34, -0.03), hips=(14, 4, 0), spine=(12, 10, 0), chest=(12, 14, 0), head=(-20, -10, 0),
                             upperarm_r=(-52, 0, -6), forearm_r=(-10, 0, 0), hand_r=(0, 0, 0), upperarm_l=(-30, 0, -35), forearm_l=(-50, 0, 0),
                             kapa1=(16, 0, 0), kapa2=(12, 0, 0))),
                   21: fot(k(hips__w=(0, -0.36, -0.06), hips=(16, 8, 0), spine=(14, 14, 0), chest=(14, 18, 0), head=(-22, -14, 0),
                             upperarm_r=(-25, 0, -25), forearm_r=(-8, 0, 0), hand_r=(10, 0, 0), upperarm_l=(-30, 0, -35), forearm_l=(-50, 0, 0),
                             kapa1=(14, 0, 0), kapa2=(16, 0, 0))),
                   27: fot(k(hips__w=(0, -0.14, 0.0), kapa1=(4, 0, 0), kapa2=(2, 0, 0))),
                   36: R0}
    # mörkervåg: stiger upp med armarna isär, drar ihop mörkret vid bröstet och stöter fram båda händerna vid bild 18
    A['attack2'] = {0: R0,
                    10: fot(k(hips__w=(0, 0.06, 0.16), hips=(-8, 0, 0), spine=(-6, 0, 0), chest=(-8, 0, 0), head=(-16, 0, 0),
                              upperarm_l=(-130, 0, -45), forearm_l=(-30, 0, 0), hand_l=(10, 0, 0), upperarm_r=(-130, 0, 45), forearm_r=(-30, 0, 0), hand_r=(10, 0, 0),
                              kapa1=(-6, 0, 0), kapa2=(-10, 0, 0))),
                    14: fot(k(hips__w=(0, 0.08, 0.14), hips=(-10, 0, 0), spine=(-6, 0, 0), chest=(-10, 0, 0), head=(-12, 0, 0),
                              upperarm_l=(-80, 0, 15), forearm_l=(-100, 0, 0), hand_l=(-20, 0, 0), upperarm_r=(-80, 0, -15), forearm_r=(-100, 0, 0), hand_r=(-20, 0, 0),
                              kapa1=(-10, 0, 0), kapa2=(-12, 0, 0))),
                    18: fot(k(hips__w=(0, -0.24, 0.02), hips=(10, 0, 0), spine=(10, 0, 0), chest=(10, 0, 0), head=(-16, 0, 0),
                              upperarm_l=(-60, 0, -4), forearm_l=(-6, 0, 0), hand_l=(-55, 0, 0), upperarm_r=(-60, 0, 4), forearm_r=(-6, 0, 0), hand_r=(-55, 0, 0),
                              kapa1=(16, 0, 0), kapa2=(14, 0, 0))),
                    28: fot(k(hips__w=(0, -0.2, 0.0), hips=(10, 0, 0), spine=(8, 0, 0), chest=(8, 0, 0), head=(-14, 0, 0),
                              upperarm_l=(-55, 0, -10), forearm_l=(-10, 0, 0), hand_l=(-50, 0, 0), upperarm_r=(-55, 0, 10), forearm_r=(-10, 0, 0), hand_r=(-50, 0, 0),
                              kapa1=(18, 0, 0), kapa2=(18, 0, 0))),
                    40: R0}
    A['hit'] = {0: R0,
                3: fot(k(hips__w=(0, 0.16, 0.05), hips=(-14, 0, 0), spine=(-10, -6, 0), chest=(-14, -8, 0), head=(-18, 16, 6),
                         upperarm_l=(-20, 0, -50), forearm_l=(-20, 0, 0), upperarm_r=(-20, 0, 50), forearm_r=(-20, 0, 0), kapa1=(-16, 0, 0), kapa2=(-14, 0, 0))),
                8: fot(k(hips__w=(0, 0.06, 0.02), hips=(-2, 0, 0), chest=(-4, -4, 0), head=(-12, 10, 0), kapa1=(16, 0, 0), kapa2=(14, 0, 0))),
                16: R0}
    # döden: rycks uppåt, sjunker ihop och rinner ut till en hög av tyg på marken
    A['dod'] = {0: R0,
                6: fot(k(hips__w=(0, 0.08, 0.14), hips=(-16, 0, 0), spine=(-8, 0, 0), chest=(-10, 0, 0), head=(-30, 0, 0),
                         upperarm_l=(-150, 0, -50), forearm_l=(-20, 0, 0), upperarm_r=(-150, 0, 50), forearm_r=(-20, 0, 0), kapa1=(-8, 0, 0), kapa2=(-10, 0, 0))),
                14: fot(k(hips__w=(0, 0.02, -0.25), hips=(10, 0, 0), spine=(20, 0, 0), chest=(20, 0, 0), head=(30, 0, 0),
                          upperarm_l=(-10, 0, -20), forearm_l=(-10, 0, 0), upperarm_r=(-10, 0, 20), forearm_r=(-10, 0, 0), kapa1=(4, 0, 0), kapa2=(0, 0, 0))),
                22: fot(k(hips__w=(0, -0.04, -0.52), hips=(24, 0, 0), hips__scl=(1.12, 0.62, 1.12), spine=(26, 0, 0), chest=(20, 0, 0), head=(30, 0, 10),
                          upperarm_l=(-40, 0, -45), forearm_l=(-10, 0, 0), upperarm_r=(-40, 0, 45), forearm_r=(-10, 0, 0), kapa1=(0, 0, 0), kapa2=(0, 0, 0))),
                36: fot(k(hips__w=(0, -0.06, -0.66), hips=(28, 0, 0), hips__scl=(1.25, 0.36, 1.25), spine=(30, 0, 0), chest=(24, 0, 0), head=(36, 0, 14),
                          upperarm_l=(-70, 0, -60), forearm_l=(-5, 0, 0), upperarm_r=(-70, 0, 60), forearm_r=(-5, 0, 0), kapa1=(0, 0, 0), kapa2=(0, 0, 0)))}

# ---------------- spara
satt({})
for n, keys in A.items():
    full = {}
    for f, p in keys.items():
        q = {}
        for pb in ARM.pose.bones:
            q[pb.name] = p.get(pb.name, (0, 0, 0))
            q[pb.name + '.loc'] = p.get(pb.name + '.loc', (0, 0, 0))
            q[pb.name + '.scl'] = p.get(pb.name + '.scl', (1, 1, 1))
        full[f] = q
    # vinklarna från IK:n kan hoppa ett helt varv mellan nycklarna: lägg dem närmast föregående nyckel
    fs = sorted(full)
    for a_, b_ in zip(fs, fs[1:]):
        for bn in ARM.pose.bones.keys():
            r0, r1 = full[a_][bn], list(full[b_][bn])
            for i in range(3):
                while r1[i] - r0[i] > 180:
                    r1[i] -= 360
                while r1[i] - r0[i] < -180:
                    r1[i] += 360
            full[b_][bn] = tuple(r1)
    aktion(n, full)
    print('KLIPP', n, max(keys) / 30.0)
satt({})
tris = 0
for o in bpy.data.objects:
    if o.type == 'MESH':
        dg = bpy.context.evaluated_depsgraph_get()
        me = o.evaluated_get(dg).to_mesh()
        me.calc_loop_triangles()
        tris += len(me.loop_triangles)
print('TRIANGLAR', tris)
os.makedirs(os.path.dirname(os.path.abspath(UT)), exist_ok=True)
export(os.path.abspath(UT))
