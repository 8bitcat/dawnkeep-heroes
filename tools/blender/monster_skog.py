# Bygger Törnskogens monster i samma animestil som Gröndalsängarnas (monster.py):
#   blender -b --python tools/blender/monster_skog.py -- mossglob|shroom|bat|treant [ut.glb]
# Ansiktena ritas först: python tools/blender/ansikte_skog.py   (färgerna i skog_data.py)
# Figuren tittar mot -Y (blir +Z i three.js), Z uppåt, fötterna (skelettets rot) på z = 0, figurens vänstra sida är +X.
# Hjälpfunktionerna är kopierade ur monster.py (dess modulkod bygger direkt, så den importeras inte).
# Skillnad mot monster.py: alla poser skrivs i VÄRLDENS axlar i vilopose, (rx, ry, rz) i grader, oberoende av benets rulle:
#   +X lutar benets topp framåt (-Y) och svänger ett nedåtpekande ben bakåt, +Y sänker ett ben som pekar åt +X (vänster),
#   +Z vrider vänster sida bakåt. 'ben.w' = förflyttning (världens mått), 'ben.scl' = skala längs världens axlar.
import sys, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy, bmesh
from mathutils import Vector, Matrix, Euler
from fabrik import *
from fabrik import _obj
from detalj import qrot
from skog_data import SKOG

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['mossglob']
NAMN = args[0]
UT = args[1] if len(args) > 1 else os.path.join(HERE, '..', 'stilprov', 'modeller', f'h_{NAMN}.glb')
reset()
random.seed(7)
rnd = random.Random(7)
d = SKOG[NAMN]

M = {}
M['hud'] = mat('hud', d['hud'], 0.6)
M['har'] = mat('har', d['har'], 0.45)
M['har2'] = mat('har_ljus', d['har2'], 0.45)
M['glod'] = mat('glod', d['glod'], 0.3, 0, d['glod'], 5)
M['glod2'] = mat('glod_mjuk', d['glod'], 0.3, 0, d['glod'], 1.4)
M['mun'] = mat('halor', '#2a0e14', 0.8)
M['tand'] = mat('ben', '#f2e8d2', 0.5)
for k, v in d.items():
    if isinstance(v, str) and v.startswith('#') and k not in M and k not in ('ogon', 'frans', 'bryn', 'glod'):
        M[k] = mat(k, v, 0.55)
M['ansikte'] = tex_mat('ansikte', os.path.join(HERE, 'ansikten', NAMN + '.png'))


def cl(x):
    return min(0.995, max(0.005, x))


def form(name, hc, hr, deform, m, seg=32, rings=22, front=lambda c: c.y < 0.25):
    """Sfär i huvudets enhetsmått, formad av deform(v) och med ansiktsbilden projicerad framifrån."""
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


def tofs(name, p0, p1, p2, w, m, bone, n=7, flat=0.45, side=None):
    pts = curve(V(p0), V(p1), V(p2), n)
    ws = [w * (0.7 + 0.3 * min(1, t * 4)) * (1 - t) ** 0.8 for t in (i / (n - 1) for i in range(n))]
    ws[-1] = 0
    return put(strand(name, pts, ws, m, flat=flat, side=side, nsec=5), bone)


def taggen(name, p0, p1, p2, w, m, bone, n=7, m2=None):
    """Böjd tagg/klo: rund, smalnar till en spets. m2 = spetsens färg (sista tredjedelen)."""
    pts = curve(V(p0), V(p1), V(p2), n)
    ws = [w * (1 - i / (n - 1)) ** 0.9 for i in range(n)]
    ws[-1] = 0
    if m2 is None:
        return put(strand(name, pts, ws, m, flat=1.0, nsec=6), bone)
    k = int(n * 0.62)
    a = strand(name, pts[:k + 1], ws[:k] + [ws[k] * 1.04], m, flat=1.0, nsec=6)
    b = strand(name + '_spets', pts[k:], ws[k:], m2, flat=1.0, nsec=6)
    put(a, bone)
    return put(b, bone)


def sten(name, r, loc, m, scale=(1, 1, 1)):
    """Kantig sten (låg upplösning, platta ytor)."""
    s = sphere(name, r, loc, m, seg=7, rings=5, smooth=False, scale=scale)
    for v in s.data.vertices:
        v.co *= 1 + rnd.uniform(-0.18, 0.12)
    return s


def vikta(ob, bones, n=2, p=3.0):
    """Binder nätet till skelettet med vikter efter avståndet till benen (de n närmaste, ~ 1/avstånd^p)."""
    apply_mods(ob)
    segs = [(b, ARM.data.bones[b].head_local.copy(), ARM.data.bones[b].tail_local.copy()) for b in bones]
    vg = {b: ob.vertex_groups.new(name=b) for b in bones}
    mw = ob.matrix_world.copy()
    for v in ob.data.vertices:
        w = mw @ v.co
        ds = []
        for b, h, t in segs:
            ht = t - h
            u = max(0.0, min(1.0, (w - h).dot(ht) / max(ht.length_squared, 1e-9)))
            ds.append(((w - (h + ht * u)).length + 1e-4, b))
        ds.sort()
        ws = [(1 / dd ** p, b) for dd, b in ds[:n]]
        s = sum(x for x, _ in ws)
        for x, b in ws:
            vg[b].add([v.index], x / s, 'REPLACE')
    ob.data.transform(mw)
    ob.matrix_world = Matrix.Identity(4)
    ob.parent = ARM
    ob.modifiers.new('arm', 'ARMATURE').object = ARM
    return ob


def galler(name, rows, m, solid=0.0):
    """Nät ur ett rutnät av punkter (rader × kolumner)."""
    bm = bmesh.new()
    vs = [[bm.verts.new(tuple(p)) for p in r] for r in rows]
    for i in range(len(vs) - 1):
        for j in range(len(vs[i]) - 1):
            bm.faces.new((vs[i][j], vs[i][j + 1], vs[i + 1][j + 1], vs[i + 1][j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _obj(name, bm, m, solid=solid)


# ---------------- poser och rörelser (världens axlar, se överst)
def satt(pose):
    for pb in ARM.pose.bones:
        Rl = ARM.data.bones[pb.name].matrix_local.to_3x3()
        Ri = Rl.inverted()
        r = pose.get(pb.name, (0, 0, 0))
        Q = Euler([R(a) for a in r], 'XYZ').to_matrix()
        pb.rotation_euler = (Ri @ Q @ Rl).to_euler('XYZ', pb.rotation_euler)
        pb.location = Ri @ V(pose.get(pb.name + '.w', (0, 0, 0)))
        Sm = Ri @ Matrix.Diagonal(V(pose.get(pb.name + '.scl', (1, 1, 1)))) @ Rl
        pb.scale = (Sm[0][0], Sm[1][1], Sm[2][2])
    bpy.context.view_layer.update()


def vrid_mot(pose, n, dirv):
    """Sätter benets X-vridning (världens X i vila) så att det pekar så nära dirv som går."""
    pb = ARM.pose.bones[n]
    r = pose.get(n, (0, 0, 0))
    pose[n] = (0, r[1], r[2])
    satt(pose)
    Ri = ARM.data.bones[n].matrix_local.to_3x3().inverted()
    ax = (pb.matrix.to_3x3() @ (Ri @ V((1, 0, 0)))).normalized()
    c = (pb.tail - pb.head)
    c = (c - ax * c.dot(ax)).normalized()
    dd = (dirv - ax * dirv.dot(ax)).normalized()
    th = math.atan2(ax.dot(c.cross(dd)), c.dot(dd))
    pose[n] = (math.degrees(th), r[1], r[2])
    satt(pose)


BEN = []  # (lår, smalben, fot)


def fot(pose, mal=None, fri=()):
    """IK: fötterna står kvar där de stod i vila (plus mal[lår] i världen), utom benen i fri."""
    pose = dict(pose)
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
    satt({})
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
    def k(**over):
        p = dict(ready)
        p.update({kk.replace('__', '.'): v for kk, v in over.items()})
        return p
    return k


def sp(p):
    """Speglar alla *_l till *_r (rotation (x, -y, -z), förflyttning (-x, y, z))."""
    q = dict(p)
    for k, v in p.items():
        b = k.split('.')[0]
        if b.endswith('_l'):
            k2 = b[:-2] + '_r' + k[len(b):]
            if k.endswith('.w'):
                q[k2] = (-v[0], v[1], v[2])
            elif k.endswith('.scl'):
                q[k2] = v
            else:
                q[k2] = (v[0], -v[1], -v[2])
    return q


def tvafota(J, RAD, edges, B, mat_, dec=1.0):
    """Kropp ur skin-modifieraren (bunden med automatiska vikter) + skelett B. Benen i BEN får IK. dec < 1 glesar ut nätet (trianglar)."""
    global ARM
    body = skin_body('kropp', {n: tuple(p) for n, p in J.items()}, edges, {n: (r if isinstance(r, tuple) else (r, r)) for n, r in RAD.items()},
                     list(J)[0], mat_)
    if dec < 1:
        dm = body.modifiers.new('dec', 'DECIMATE')
        dm.ratio = dec
        apply_mods(body)
        for p in body.data.polygons:
            p.use_smooth = True
    ARM = armatur(NAMN.capitalize(), B)
    bind(body, ARM)
    return body


def mirr(p):
    return (-p[0], p[1], p[2])


# =====================================================================================
if NAMN == 'mossglob':
    K = 1.55  # större än daggklumpen: vanliga monster ska vara 0.8–1.4 × törnlingens höjd
    hr = 0.47 * K
    hc = V((0, 0, 0.42 * K))
    bones = [('hips', (0, 0, 0.0), (0, 0, 0.2 * K), None), ('spine', (0, 0, 0.2 * K), (0, 0, 0.38 * K), 'hips'),
             ('chest', (0, 0, 0.38 * K), (0, 0, 0.55 * K), 'spine'), ('head', (0, 0, 0.55 * K), (0, 0, 0.92 * K), 'chest'),
             ('hand_l', (0.38 * K, -0.02 * K, 0.4 * K), (0.55 * K, -0.06 * K, 0.3 * K), 'chest'), ('hand_r', (-0.38 * K, -0.02 * K, 0.4 * K), (-0.55 * K, -0.06 * K, 0.3 * K), 'chest')]
    ARM = armatur('Mossglob', bones)

    def droppe(v):
        uz = v.z
        rr = 1 + 0.2 * max(0, -uz) ** 1.5 * (1 - max(0, -uz) ** 8)
        x, y = v.x * 0.5 * rr, v.y * 0.46 * rr
        z = 0.4 * (1 + uz)
        if z < 0.12:
            z = 0.12 * (z / 0.12) ** 1.8
        if uz > 0.55:  # platt, lite framåtlutad topp
            t = (uz - 0.55) / 0.45
            z += 0.06 * t ** 2
            y += 0.1 * t ** 2.5
        # knölig: mjuka bulor
        b = 1 + 0.035 * math.sin(v.x * 7 + v.z * 3) * math.sin(v.y * 6 + 1) * max(0, uz + 0.3)
        return V((x * b, y * b, z)) * K

    def yta(dv):
        return droppe(V(dv).normalized())
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=28, radius=1)
    uvl = bm.loops.layers.uv.new('UVMap')
    for v in bm.verts:
        v.co = droppe(v.co.copy())
    for f in bm.faces:
        fr = f.calc_center_median().y < -0.02 * K
        for l in f.loops:
            p = (l.vert.co - hc) / hr
            l[uvl].uv = (cl(0.5 + p.x / 2.2), cl(0.5 + p.z / 2.6)) if fr else (0.02, 0.02)
    kropp = _obj('kropp', bm, M['ansikte'])
    C = {'hips': 0.08 * K, 'spine': 0.3 * K, 'chest': 0.48 * K, 'head': 0.72 * K}
    vg = {n: kropp.vertex_groups.new(name=n) for n in C}
    for v in kropp.data.vertices:
        z = v.co.z
        w = {n: max(0.0, 1 - abs(z - c) / (0.27 * K)) for n, c in C.items()}
        if z < C['hips']:
            w['hips'] = 1
        if z > C['head']:
            w['head'] = 1
        s = sum(w.values())
        for n, x in w.items():
            if x > 0:
                vg[n].add([v.index], x / s, 'REPLACE')
    kropp.parent = ARM
    kropp.modifiers.new('arm', 'ARMATURE').object = ARM
    # små knubbiga armar med tre klor (kroppens färg genom ansiktsbildens hörn)
    for s, x in (('l', 1), ('r', -1)):
        bmA = bmesh.new()
        bmesh.ops.create_uvsphere(bmA, u_segments=16, v_segments=10, radius=1)
        uvA = bmA.loops.layers.uv.new('UVMap')
        for f in bmA.faces:
            for l in f.loops:
                l[uvA].uv = (0.02, 0.02)
        put(_obj(f'arm_{s}', bmA, M['ansikte'], loc=(0.5 * x * K, -0.06 * K, 0.33 * K), scale=(0.12 * K, 0.11 * K, 0.09 * K)), f'hand_{s}')
        for i in range(3):
            p0 = V((0.55 * x * K, (-0.12 - 0.04 * i) * K + 0.04 * K, (0.29 - 0.02 * i) * K))
            taggen(f'klo_{s}{i}', p0, p0 + V((0.03 * x, -0.05, -0.04)), p0 + V((0.02 * x, -0.08, -0.1)), 0.022, M['sten2'], f'hand_{s}', n=5)
        # mosslapp på armen
        put(sphere(f'armmossa_{s}', 0.07 * K, (0.5 * x * K, 0.0, 0.39 * K), M['har'], scale=(1.1, 1, 0.5), seg=10, rings=6), f'hand_{s}')
    # mossrot runt foten: mörk mossring med småblad
    put(torus('mossrand', 0.5 * K, 0.07 * K, (0, 0.01, 0.04), M['har'], scale=(1.05, 1.0, 0.45), rseg=8, seg=40), 'hips')
    for i in range(18):
        a = 2 * math.pi * i / 18 + 0.1
        r0 = 0.55 * K
        p0 = V((math.cos(a) * r0, math.sin(a) * r0 * 0.97, 0.02))
        o = V((math.cos(a), math.sin(a), 0))
        tofs(f'grasstra{i}', p0, p0 + o * 0.05 + V((0, 0, 0.1)), p0 + o * 0.12 + V((0, 0, 0.18 + 0.06 * (i % 3))), 0.03, M['blad'] if i % 2 else M['har2'], 'hips', n=5)
    # mosskuddar på ryggen och toppen (mörk mossa med ljusa toppar)
    kuddar = [((0.0, 0.3, 1.0), 0.2), ((0.45, 0.5, 0.6), 0.17), ((-0.5, 0.45, 0.55), 0.18), ((0.1, 0.9, 0.3), 0.2), ((-0.3, 0.85, 0.1), 0.15),
              ((0.55, 0.7, 0.0), 0.14), ((-0.65, 0.2, 0.75), 0.13), ((0.7, 0.0, 0.7), 0.12), ((0.0, 1.0, -0.2), 0.16), ((-0.15, -0.25, 1.0), 0.12)]
    for i, (dv, r) in enumerate(kuddar):
        p = yta(dv)
        n_ = V(dv).normalized()
        bone = 'head' if p.z > 0.65 * K else ('chest' if p.z > 0.42 * K else 'spine')
        put(sphere(f'mosskudde{i}', r * K * 0.55, tuple(p - n_ * 0.02), M['har'], scale=(1, 1, 0.45), rot=qrot(n_), seg=12, rings=7), bone)
        for j in range(3):  # ljusa mosstoppar
            a = j * 2.1 + i
            q = p + n_ * r * K * 0.2 + V((math.cos(a), math.sin(a), 0)) * r * K * 0.25
            put(sphere(f'mosstopp{i}{j}', r * K * 0.16, tuple(q), M['har2'], scale=(1, 1, 0.6), seg=8, rings=5), bone)
    # små mjuka mosstussar som bryter siluetten upptill och på sidorna (inte över ansiktet), några grässtrån
    for i in range(60):
        a = rnd.uniform(0, 2 * math.pi)
        e = rnd.uniform(0.1, 1.4)
        dv = V((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)))
        if dv.y < -0.3 and dv.z < 0.8:
            continue
        p = yta(dv)
        n_ = dv.normalized()
        L = rnd.uniform(0.07, 0.14) * K
        bone = 'head' if p.z > 0.65 * K else ('chest' if p.z > 0.42 * K else 'spine')
        if i % 6 == 0:
            tofs(f'grasstra_rygg{i}', p - n_ * 0.01, p + n_ * L * 0.4 + V((0, 0, L * 0.4)), p + n_ * L * 0.8 + V((0, 0, L * 0.9)), 0.022 * K, M['blad'], bone, n=5)
            continue
        r = rnd.uniform(0.035, 0.065) * K
        put(sphere(f'mosstuss{i}', r, tuple(p + n_ * r * 0.25), (M['har'], M['har2'], M['har'])[i % 3], scale=(1, 1, 0.62), rot=qrot(n_), seg=8, rings=5), bone)
    # stenar som vuxit fast i ryggen
    for i, (dv, r, sc) in enumerate((((0.55, 0.55, 0.45), 0.13, (1.2, 1.0, 0.8)), ((0.3, 0.75, 0.15), 0.09, (1, 1.2, 0.9)), ((-0.45, 0.7, 0.25), 0.11, (1.1, 0.9, 1.0)), ((0.68, 0.25, 0.3), 0.07, (1, 1, 1)))):
        p = yta(dv)
        st = sten(f'sten{i}', r * K, tuple(p), M['sten'], scale=sc)
        put(st, 'chest' if p.z > 0.42 * K else 'spine')
        put(sten(f'stentopp{i}', r * K * 0.55, tuple(p + V(dv).normalized() * r * K * 0.55 + V((0, 0, r * K * 0.25))), M['sten3'], scale=(1, 1, 0.6)), 'chest' if p.z > 0.42 * K else 'spine')
        put(sten(f'stenfot{i}', r * K * 0.7, tuple(p - V((0, 0, r * K * 0.35))), M['sten2'], scale=(1.2, 1.2, 0.6)), 'chest' if p.z > 0.42 * K else 'spine')
    # svampen på ryggen: fot, röd hatt med vita prickar, skivor under
    sv = yta((-0.35, 0.55, 0.75)) + V((0, 0, -0.02))
    svamp = [cone('svampfot', 0.045 * K, 0.035 * K, 0.22 * K, tuple(sv + V((0, 0, 0.1 * K))), M['svamp2'], seg=10, rot=(-8, -10, 0))]
    hatt_c = sv + V((-0.02 * K, 0.02 * K, 0.22 * K))
    h, _, _ = shell('svamphatt', 0.15 * K, M['svamp'], cut=-0.05, scale=(1, 1, 0.75), thick=0.01 * K, seg=20, rings=10)
    h.location = tuple(hatt_c)
    h.rotation_euler = (R(-8), R(-14), 0)
    svamp.append(h)
    svamp.append(cone('svampskivor', 0.145 * K, 0.03 * K, 0.025 * K, tuple(hatt_c + V((0, 0, -0.005 * K))), M['svamp2'], seg=20, rot=(-8, -14, 0)))
    for i in range(6):
        a = i * 1.05
        e = R(30 + (i % 2) * 25)
        q = hatt_c + V((math.cos(a) * math.cos(e) * 0.15 * K, math.sin(a) * math.cos(e) * 0.15 * K, math.sin(e) * 0.15 * K * 0.75))
        svamp.append(sphere(f'svampprick{i}', 0.022 * K, tuple(q), M['svamp2'], scale=(1, 1, 0.5), rot=qrot(q - hatt_c), seg=8, rings=5))
    put(group('svamp', svamp), 'head')
    # en liten svamp till och lysande lavprickar
    s2 = yta((0.55, 0.6, 0.05))
    put(cone('svampfot2', 0.02 * K, 0.016 * K, 0.08 * K, tuple(s2 + V((0, 0, 0.03 * K))), M['svamp2'], seg=8), 'spine')
    put(sphere('svamphatt2', 0.05 * K, tuple(s2 + V((0, 0, 0.08 * K))), M['svamp'], scale=(1, 1, 0.6), seg=10, rings=6), 'spine')
    for i, dv in enumerate(((0.2, 0.6, 0.8), (-0.6, 0.5, 0.35), (0.6, 0.6, 0.65), (-0.1, 0.95, 0.5), (0.45, 0.9, -0.1))):
        put(sphere(f'lav{i}', 0.018 * K, tuple(yta(dv) + V(dv).normalized() * 0.03 * K), M['glod2'], seg=8, rings=5), 'chest' if yta(dv).z > 0.42 * K else 'spine')
    # ormbunke/planta på toppen
    topp = yta((0.08, 0.1, 1)) + V((0, 0, -0.01))
    put(tube('stjalk', curve(topp, topp + V((0, 0, 0.08 * K)), topp + V((0.03 * K, -0.03 * K, 0.14 * K)), 6), 0.012 * K, M['blad']), 'head')
    for i, (a, L) in enumerate(((0.3, 1.0), (2.4, 0.85), (4.3, 0.9))):
        b = outline(f'ormbunke{i}', [(0, 0), (0.05, 0.03), (0.11, 0.035), (0.17, 0.02), (0.2, 0.0), (0.14, -0.015), (0.06, -0.012)], 0.01, (0, 0, 0), M['blad'], bevel=0.003)
        b.scale = (K * L, K, K * L)
        b.location = tuple(topp + V((0.0, 0.0, 0.1 * K)))
        b.rotation_euler = (0, R(-30), a)
        put(b, 'head')
    put(sphere('dagg', 0.03 * K, tuple(topp + V((0.05 * K, -0.04 * K, 0.16 * K))), M['glod2'], scale=(1, 1, 1.2), seg=12, rings=8), 'head')

    R0 = {}
    Kw = lambda x, y, z: (x * K, y * K, z * K)
    A = {}
    A['idle'] = {0: R0, 12: {'hips.scl': (1.05, 1.05, 0.95), 'head': (-3, 0, 0), 'hand_l': (0, -8, 0), 'hand_r': (0, 8, 0)},
                 24: {'hips.scl': (0.97, 0.97, 1.04), 'head': (3, 2, 0)}, 36: {'hips.scl': (1.04, 1.04, 0.96), 'head': (-2, -2, 0), 'hand_l': (0, -6, 0), 'hand_r': (0, 6, 0)}, 48: R0}
    A['attack'] = {0: R0,
                   9: {'hips.scl': (1.2, 1.2, 0.76), 'hips.w': Kw(0, 0.06, 0), 'spine': (-10, 0, 0), 'chest': (-10, 0, 0), 'hand_l': (0, -35, 0), 'hand_r': (0, 35, 0)},
                   16: {'hips.scl': (0.92, 0.92, 1.1), 'hips.w': Kw(0, -0.45, 0.06), 'spine': (26, 0, 0), 'chest': (24, 0, 0), 'head': (14, 0, 0), 'hand_l': (-60, 20, 0), 'hand_r': (-60, -20, 0)},
                   20: {'hips.scl': (1.2, 1.2, 0.8), 'hips.w': Kw(0, -0.48, 0.0), 'spine': (14, 0, 0), 'chest': (12, 0, 0), 'head': (6, 0, 0), 'hand_l': (-30, 30, 0), 'hand_r': (-30, -30, 0)},
                   26: {'hips.scl': (0.95, 0.95, 1.06), 'hips.w': Kw(0, -0.22, 0.0)},
                   31: {'hips.scl': (1.04, 1.04, 0.96)},
                   36: R0}
    A['hit'] = {0: R0, 3: {'hips.scl': (1.16, 1.16, 0.8), 'hips.w': Kw(0, 0.08, 0), 'spine': (-14, 0, 0), 'chest': (-14, 0, 0), 'head': (-10, 0, 0), 'hand_l': (0, -40, 0), 'hand_r': (0, 40, 0)},
                8: {'hips.scl': (0.93, 0.93, 1.08), 'spine': (5, 0, 0)}, 12: {'hips.scl': (1.03, 1.03, 0.97)}, 16: R0}
    A['dod'] = {0: R0, 6: {'hips.scl': (0.88, 0.88, 1.16), 'head': (-10, 0, 0), 'hand_l': (0, -50, 0), 'hand_r': (0, 50, 0)},
                14: {'hips.scl': (1.35, 1.35, 0.55), 'spine': (-6, 0, 0), 'chest': (-10, 0, 0), 'head': (-8, 0, 0), 'hand_l': (0, 30, 0), 'hand_r': (0, -30, 0)},
                22: {'hips.scl': (1.5, 1.5, 0.42), 'spine': (-8, 0, 0), 'chest': (-14, 0, 0), 'head': (-10, 0, 0), 'hand_l': (0, 40, 0), 'hand_r': (0, -40, 0)},
                36: {'hips.scl': (1.5, 1.5, 0.42), 'spine': (-8, 0, 0), 'chest': (-14, 0, 0), 'head': (-10, 0, 0), 'hand_l': (0, 40, 0), 'hand_r': (0, -40, 0)}}

# =====================================================================================
elif NAMN == 'shroom':
    J = dict(pelvis=(0, 0.02, 0.5), spine=(0, 0.0, 0.68), chest=(0, -0.01, 0.84), neck=(0, -0.02, 0.98),
             sh_l=(0.25, 0.0, 0.86), el_l=(0.39, -0.03, 0.72), wr_l=(0.47, -0.08, 0.58), pa_l=(0.5, -0.13, 0.5),
             hip_l=(0.14, 0.02, 0.46), kn_l=(0.17, -0.04, 0.27), an_l=(0.18, 0.01, 0.09), to_l=(0.18, -0.14, 0.04))
    for k in [k for k in J if k.endswith('_l')]:
        J[k[:-2] + '_r'] = mirr(J[k])
    RAD = dict(pelvis=(0.32, 0.3), spine=(0.29, 0.27), chest=(0.25, 0.24), neck=(0.21, 0.21))
    for s in 'lr':
        RAD.update({f'sh_{s}': 0.09, f'el_{s}': 0.072, f'wr_{s}': 0.062, f'pa_{s}': 0.056, f'hip_{s}': 0.15, f'kn_{s}': 0.115, f'an_{s}': 0.1, f'to_{s}': 0.075})
    E = [('pelvis', 'spine'), ('spine', 'chest'), ('chest', 'neck')]
    for s in 'lr':
        E += [('chest', f'sh_{s}'), (f'sh_{s}', f'el_{s}'), (f'el_{s}', f'wr_{s}'), (f'wr_{s}', f'pa_{s}'),
              ('pelvis', f'hip_{s}'), (f'hip_{s}', f'kn_{s}'), (f'kn_{s}', f'an_{s}'), (f'an_{s}', f'to_{s}')]
    hc = V((0, -0.04, 1.07))
    hr = 0.3
    U = lambda p: hc + V(p) * hr
    B = [('hips', J['pelvis'], J['spine'], None), ('spine', J['spine'], J['chest'], 'hips'), ('chest', J['chest'], J['neck'], 'spine'),
         ('head', J['neck'], (0, -0.03, 1.22), 'chest'), ('hatt', (0, -0.02, 1.2), (0, -0.01, 1.55), 'head')]
    for s in 'lr':
        B += [(f'upperarm_{s}', J[f'sh_{s}'], J[f'el_{s}'], 'chest'), (f'forearm_{s}', J[f'el_{s}'], J[f'wr_{s}'], f'upperarm_{s}'),
              (f'hand_{s}', J[f'wr_{s}'], J[f'pa_{s}'], f'forearm_{s}'),
              (f'thigh_{s}', J[f'hip_{s}'], J[f'kn_{s}'], 'hips'), (f'shin_{s}', J[f'kn_{s}'], J[f'an_{s}'], f'thigh_{s}'), (f'foot_{s}', J[f'an_{s}'], J[f'to_{s}'], f'shin_{s}')]
        BEN.append((f'thigh_{s}', f'shin_{s}', f'foot_{s}'))
    tvafota(J, RAD, E, B, M['hud'], dec=0.72)
    # huvudet: svampfotens övre knöl med ansiktsbilden
    put(form('huvud', hc, hr, lambda v: V((v.x * 0.98, v.y * (0.82 if v.y < 0 else 0.95), v.z * 0.95)), M['ansikte']), 'head')
    put(sphere('nacke', 0.24, (0, 0.0, 0.98), M['hud'], scale=(1, 0.95, 0.9), seg=16, rings=10), 'head')
    # hatten: kupol i tre toner med inrullad kant, skivor under, prickar och glödande fläckar
    HC = V((0, 0.02, 1.33))
    HR = V((0.7, 0.66, 0.46))

    def hyta(a, e, k=1.0):
        return HC + V((math.cos(a) * math.cos(e) * HR.x, math.sin(a) * math.cos(e) * HR.y, math.sin(e) * HR.z)) * k
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=18, radius=1)
    for v in bm.verts:
        x, y, z = v.co
        if z < 0:
            z = z * 0.12  # nästan platt undersida
        dent = 1 - 0.06 * math.exp(-((math.atan2(y, x) - 1.2) ** 2) * 4) * max(0, 1 - abs(z))  # en buckla i kanten
        bump = 1 + 0.03 * math.sin(math.atan2(y, x) * 7) * max(0.0, 0.4 - abs(z))
        v.co = HC + V((x * HR.x * dent * bump, y * HR.y * dent * bump, z * HR.z + 0.04 * max(0, 1 - x * x - y * y) * (z > 0)))
    hatt = _obj('hatt', bm, M['hatt'])
    hatt.data.materials.append(M['skivor'])
    hatt.data.materials.append(M['hatt3'])
    for p in hatt.data.polygons:
        c = p.center
        if c.z < HC.z - 0.005:
            p.material_index = 1
        elif c.z > HC.z + HR.z * 0.72:
            p.material_index = 2  # ljusare topp
    put(hatt, 'hatt')
    put(torus('hattkant', 0.68, 0.036, tuple(HC + V((0, 0, -0.012))), M['har'], scale=(1.0, 0.94, 1.0), rseg=5, seg=32), 'hatt')
    for i in range(30):  # skivor under hatten
        a = 2 * math.pi * i / 30
        r0, r1 = 0.16, 0.64
        put(box(f'skiva{i}', ((r1 - r0), 0.012, 0.05), (math.cos(a) * (r0 + r1) / 2, 0.02 + math.sin(a) * (r0 + r1) / 2 * 0.94, HC.z - 0.04), M['hud2'], rot=(0, 0, math.degrees(a)), bevel=0), 'hatt')
    put(cone('hattfaste', 0.2, 0.12, 0.08, (0, 0.0, HC.z - 0.06), M['hud2'], seg=16), 'hatt')
    for i, (a, e, r, gl) in enumerate(((0.4, 0.55, 0.11, 0), (2.0, 0.6, 0.12, 0), (3.4, 0.45, 0.09, 1), (4.6, 0.6, 0.13, 0), (5.6, 0.35, 0.08, 0), (1.2, 0.25, 0.07, 1),
                                       (2.7, 0.2, 0.08, 0), (0.0, 1.1, 0.1, 0), (3.9, 1.0, 0.08, 1), (5.2, 0.95, 0.07, 0), (1.5, 0.9, 0.09, 0), (4.2, 0.2, 0.06, 0))):
        p = hyta(a, e, 1.01)
        nrm = V(((p - HC).x / HR.x ** 2, (p - HC).y / HR.y ** 2, (p - HC).z / HR.z ** 2)).normalized()
        put(sphere(f'prick{i}', r, tuple(p), M['glod2'] if gl else M['har2'], scale=(1, 1, 0.28), rot=qrot(nrm), seg=12, rings=6), 'hatt')
    # sporer som svävar runt hatten
    for i in range(16):
        a = i * 2.39
        if math.sin(a) < -0.45:  # inte framför ansiktet
            continue
        rr = 0.5 + 0.25 * ((i * 7) % 3) / 2
        put(sphere(f'spor{i}', 0.011 + 0.006 * (i % 3), (math.cos(a) * rr, 0.02 + math.sin(a) * rr, HC.z - 0.12 - 0.1 * (i % 4)), M['glod'] if i % 2 else M['glod2'], seg=8, rings=5), 'hatt')
    # ring (krage) runt foten med trasiga flikar
    put(torus('ring', 0.245, 0.032, (0, 0.0, 0.92), M['hud2'], scale=(1.05, 1.0, 1.0), rseg=6), 'chest')
    for i in range(14):
        a = 2 * math.pi * i / 14
        o = V((math.cos(a), math.sin(a), 0))
        p0 = V((0, 0, 0.92)) + o * 0.245
        tofs(f'ringflik{i}', p0, p0 + o * 0.07 + V((0, 0, -0.03)), p0 + o * 0.1 + V((0, 0, -0.12 - 0.04 * (i % 3))), 0.05, M['hud2'] if i % 2 else M['hud'], 'chest', n=5, flat=0.3)
    # bälte av en ranka med en kjol av blad och en glödande sporkapsel
    put(torus('rankbalte', 0.31, 0.024, (0, 0.02, 0.6), M['mossa'], scale=(1.02, 0.95, 1), rseg=6, seg=28), 'hips')
    for i in range(14):
        a = 2 * math.pi * i / 14
        o = V((math.cos(a), math.sin(a) * 0.95, 0))
        bl = outline(f'kjolblad{i}', [(0, 0), (0.06, -0.06), (0.055, -0.17), (0, -0.24), (-0.055, -0.17), (-0.06, -0.06)], 0.012, (0, 0, 0), M['mossa'] if i % 2 else M['mossa2'], bevel=0.003)
        bl.location = tuple(V((0, 0.02, 0.61)) + o * 0.315)
        bl.rotation_euler = (R(18), 0, a - math.pi / 2)
        put(bl, 'hips')
    put(sphere('sporkapsel', 0.045, (0.2, -0.24, 0.56), M['glod2'], scale=(0.8, 0.8, 1), seg=10, rings=7), 'hips')
    put(cone('kapsellock', 0.03, 0.0, 0.04, (0.2, -0.24, 0.61), M['lader'], seg=8), 'hips')
    # mossig axelkappa och hyllsvampar på ryggen
    for s, x in (('l', 1), ('r', -1)):
        for i in range(4):
            p0 = V((0.14 * x + 0.04 * i * x, 0.05 - 0.05 * i, 0.95))
            tofs(f'axelmossa_{s}{i}', p0, p0 + V((0.08 * x, 0.0, 0.02)), p0 + V((0.14 * x, 0.02 - 0.02 * i, -0.1)), 0.05, M['mossa'] if i % 2 else M['mossa2'], 'chest', n=6)
    for i, (z, r, x) in enumerate(((0.66, 0.16, 0.05), (0.8, 0.13, -0.08), (0.5, 0.11, -0.12))):
        h_, _, _ = shell(f'hyllsvamp{i}', r, M['hatt3'] if i % 2 else M['hud2'], cut=0.0, scale=(1.0, 0.65, 0.35), thick=0.012, seg=16, rings=8)
        h_.location = (x, 0.27, z)
        put(h_, 'spine')
        put(torus(f'hyllkant{i}', r * 0.98, 0.012, (x, 0.27, z + 0.005), M['har'], scale=(1, 0.65, 1), rseg=5, seg=20), 'spine')
    # små svampar på axeln
    for i, (p, r) in enumerate((((0.25, 0.05, 0.97), 0.05), ((0.3, 0.09, 0.93), 0.035))):
        p = V(p)
        put(cone(f'axelsvampfot{i}', r * 0.3, r * 0.25, r * 1.1, tuple(p + V((0, 0, r * 0.5))), M['hud'], seg=8), 'chest')
        put(sphere(f'axelsvamp{i}', r, tuple(p + V((0, 0, r * 1.1))), M['hatt'], scale=(1, 1, 0.55), seg=10, rings=6), 'chest')
    # händer med tre fingrar, rotfötter
    for s, x in (('l', 1), ('r', -1)):
        pa = V(J[f'pa_{s}'])
        for i in range(3):
            o = V(((i - 1) * 0.03 * x, -0.04, -0.02))
            taggen(f'finger_{s}{i}', pa + o * 0.5, pa + o + V((0, -0.04, -0.05)), pa + o * 1.3 + V((0.0, -0.08, -0.1)), 0.032, M['hud'], f'hand_{s}', n=5, m2=M['hud2'])
        to = V(J[f'to_{s}'])
        for i in range(3):
            a = (i - 1) * 0.5
            o = V((math.sin(a) * x, -math.cos(a), 0))
            taggen(f'rot_{s}{i}', to - o * 0.04 + V((0, 0, 0.03)), to + o * 0.06 + V((0, 0, 0.0)), to + o * 0.16 + V((0, 0, -0.02)), 0.035, M['hud2'], f'foot_{s}', n=6)
        taggen(f'halrot_{s}', V(J[f'an_{s}']) + V((0, 0.05, -0.02)), V(J[f'an_{s}']) + V((0.02 * x, 0.13, -0.06)), V(J[f'an_{s}']) + V((0.04 * x, 0.2, -0.08)), 0.03, M['hud2'], f'foot_{s}', n=5)
        # svamp-"vårtor" på låret
        put(sphere(f'vorta_{s}', 0.035, tuple(V(J[f'hip_{s}']) + V((0.08 * x, -0.06, -0.06))), M['kind'], scale=(1, 1, 0.7), seg=8, rings=5), f'thigh_{s}')

    ready = sp({'upperarm_l': (-6, 12, 0), 'forearm_l': (-10, 0, 0), 'hand_l': (-5, 0, 0)})
    ready.update({'head': (4, 0, 0), 'hatt': (-4, 0, 0)})
    k = gor(ready)
    R0 = fot(ready)
    A = {}
    A['idle'] = {0: R0,
                 24: fot(k(**{'hips.w': (0, 0, -0.025), 'chest': (-3, 0, 0), 'head': (6, 3, 3), 'hatt': (-6, 0, -5)}, **sp({'upperarm_l': (0, 16, 0), 'forearm_l': (-16, 0, 0)}))),
                 48: R0}
    A['attack'] = {0: R0,
                   9: fot(k(**{'hips.w': (0, 0.1, -0.08), 'spine': (-12, 0, 0), 'chest': (-12, 0, 0), 'head': (-10, 0, 0), 'hatt': (-10, 0, 0)}, **sp({'upperarm_l': (35, 30, 0), 'forearm_l': (-20, 0, 0)}))),
                   16: fot(k(**{'hips.w': (0, -0.3, -0.05), 'spine': (14, 0, 0), 'chest': (12, 0, 0), 'head': (10, 0, 0), 'hatt': (2, 0, 0)}, **sp({'upperarm_l': (-60, 15, 0), 'forearm_l': (-20, 0, 0)}))),
                   20: fot(k(**{'hips.w': (0, -0.3, -0.07), 'spine': (15, 0, 0), 'chest': (12, 0, 0), 'head': (9, 0, 0), 'hatt': (5, 0, 0), 'hatt.scl': (1.08, 1.08, 0.9)}, **sp({'upperarm_l': (-55, 15, 0), 'forearm_l': (-15, 0, 0)}))),
                   27: fot(k(**{'hips.w': (0, -0.12, -0.02), 'spine': (8, 0, 0), 'chest': (6, 0, 0)})),
                   36: R0}
    A['attack2'] = {0: R0,
                    10: fot(k(**{'hips.w': (0, 0, -0.1), 'spine': (8, 0, 0), 'chest': (6, 0, 0), 'head': (6, 0, 0), 'hatt.scl': (1.08, 1.08, 0.82)}, **sp({'upperarm_l': (-20, -5, 0), 'forearm_l': (-40, 0, 0)}))),
                    18: fot(k(**{'hips.w': (0, 0, 0.04), 'spine': (-6, 0, 0), 'chest': (-8, 0, 0), 'head': (-12, 0, 0), 'hatt': (-6, 0, 0), 'hatt.scl': (1.22, 1.22, 1.12)}, **sp({'upperarm_l': (0, -55, 0), 'forearm_l': (0, -20, 0)}))),
                    26: fot(k(**{'hips.w': (0, 0, -0.02), 'hatt.scl': (0.96, 0.96, 1.04)}, **sp({'upperarm_l': (0, -20, 0)}))),
                    40: R0}
    A['hit'] = {0: R0, 3: fot(k(**{'hips.w': (0, 0.12, 0.0), 'spine': (-12, 0, 0), 'chest': (-10, 0, 0), 'head': (-12, 0, 8), 'hatt': (-10, 6, 0)}, **sp({'upperarm_l': (25, -30, 0)}))),
                8: fot(k(**{'hips.w': (0, 0.06, 0), 'spine': (-4, 0, 0), 'head': (-4, 0, 3), 'hatt': (4, -3, 0)})), 16: R0}
    slapp = sp({'upperarm_l': (-10, 40, 0), 'forearm_l': (-20, 0, 0)})
    A['dod'] = {0: R0, 5: fot(k(**{'hips.w': (0, 0.12, 0.0), 'spine': (-14, 0, 0), 'chest': (-10, 0, 0), 'head': (-14, 0, 0), 'hatt': (-10, 0, 0)}, **sp({'upperarm_l': (25, -35, 0)}))),
                14: fot(k(**{'hips.w': (0, 0.04, -0.2), 'spine': (10, 0, 6), 'chest': (10, 0, 0), 'head': (8, 0, 0), 'hatt': (6, 0, 0)}, **slapp)),
                24: k(**{'hips.w': (0, 0.0, -0.3), 'hips': (-8, 0, 0), 'spine': (25, 0, 8), 'chest': (22, 0, 0), 'head': (18, 0, 0), 'hatt': (12, 0, 0),
                         'thigh_l': (-80, 0, 0), 'shin_l': (-5, 0, 0), 'thigh_r': (-75, 0, 0), 'shin_r': (-5, 0, 0)}, **slapp),
                36: k(**{'hips.w': (0, 0.0, -0.32), 'hips': (-8, 0, 0), 'spine': (26, 0, 8), 'chest': (24, 0, 0), 'head': (20, 0, 0), 'hatt': (14, 0, 0),
                         'thigh_l': (-82, 0, 0), 'shin_l': (-5, 0, 0), 'thigh_r': (-77, 0, 0), 'shin_r': (-5, 0, 0)}, **slapp)}

# =====================================================================================
elif NAMN == 'bat':
    J = dict(pelvis=(0, 0.04, 1.0), chest=(0, 0.02, 1.18), neck=(0, -0.01, 1.36),
             hip_l=(0.1, 0.07, 1.0), kn_l=(0.13, 0.12, 0.86), an_l=(0.14, 0.13, 0.72), to_l=(0.14, 0.08, 0.64))
    for k in [k for k in J if k.endswith('_l')]:
        J[k[:-2] + '_r'] = mirr(J[k])
    RAD = dict(pelvis=(0.22, 0.22), chest=(0.31, 0.3), neck=(0.21, 0.2))
    for s in 'lr':
        RAD.update({f'hip_{s}': 0.06, f'kn_{s}': 0.045, f'an_{s}': 0.035, f'to_{s}': 0.03})
    E = [('pelvis', 'chest'), ('chest', 'neck')]
    for s in 'lr':
        E += [('pelvis', f'hip_{s}'), (f'hip_{s}', f'kn_{s}'), (f'kn_{s}', f'an_{s}'), (f'an_{s}', f'to_{s}')]
    W = {}
    for s, x in (('l', 1), ('r', -1)):
        W[s] = dict(sh=V((0.2 * x, 0.05, 1.33)), el=V((0.52 * x, 0.2, 1.47)), wr=V((0.84 * x, 0.36, 1.52)),
                    f1=V((1.2 * x, 0.36, 1.86)), f2=V((1.3 * x, 0.66, 1.38)), f3=V((1.0 * x, 0.8, 0.98)), tu=V((0.88 * x, 0.26, 1.64)))
    B = [('root', (0, 0, 0), (0, 0, 0.25), None), ('hips', J['pelvis'], J['chest'], 'root'), ('chest', J['chest'], J['neck'], 'hips'),
         ('head', J['neck'], (0, -0.03, 1.8), 'chest')]
    hc = V((0, -0.09, 1.56))
    hr = 0.28
    U = lambda p: hc + V(p) * hr
    for s, x in (('l', 1), ('r', -1)):
        w = W[s]
        B += [(f'ora_{s}', tuple(U((0.55 * x, 0.1, 0.7))), tuple(U((1.0 * x, 0.25, 1.9))), 'head'),
              (f'shoulder_{s}', (0.06 * x, 0.02, 1.3), tuple(w['sh']), 'chest'), (f'upperarm_{s}', tuple(w['sh']), tuple(w['el']), f'shoulder_{s}'),
              (f'forearm_{s}', tuple(w['el']), tuple(w['wr']), f'upperarm_{s}'), (f'hand_{s}', tuple(w['wr']), tuple(w['tu']), f'forearm_{s}'),
              (f'f1_{s}', tuple(w['wr']), tuple(w['f1']), f'forearm_{s}'), (f'f2_{s}', tuple(w['wr']), tuple(w['f2']), f'forearm_{s}'),
              (f'f3_{s}', tuple(w['wr']), tuple(w['f3']), f'forearm_{s}'),
              (f'thigh_{s}', J[f'hip_{s}'], J[f'kn_{s}'], 'hips'), (f'shin_{s}', J[f'kn_{s}'], J[f'an_{s}'], f'thigh_{s}'), (f'foot_{s}', J[f'an_{s}'], J[f'to_{s}'], f'shin_{s}')]
    tvafota(J, RAD, E, B, M['hud'])
    # huvud med ansiktsbilden, stora öron, huggtänder
    put(form('huvud', hc, hr, lambda v: V((v.x * 1.0, v.y * (0.84 if v.y < 0 else 0.95), v.z * 0.94)), M['ansikte']), 'head')
    for x in (1, -1):
        put(cone(f'huggtand{x}', 0.04 * hr, 0, 0.32 * hr, tuple(U((0.12 * x, -0.86, -0.56))), M['tand'], rot=(188, 0, 0), seg=6), 'head')
    for s, x in (('l', 1), ('r', -1)):
        b = U((0.55 * x, 0.1, 0.7))
        tip = U((1.05 * x, 0.3, 2.0))
        dvec = (tip - b)
        o = cone(f'ora_{s}', 0.42 * hr, 0, dvec.length, tuple(b + dvec * 0.5), M['hud'], seg=10, scale=(1, 0.38, 1), rot=qrot(dvec))
        put(o, f'ora_{s}')
        oi = cone(f'orainne_{s}', 0.3 * hr, 0, dvec.length * 0.85, tuple(b + dvec * 0.45 + V((0, -0.035, 0))), M['orainne'], seg=10, scale=(1, 0.3, 1), rot=qrot(dvec))
        put(oi, f'ora_{s}')
        for i in range(3):  # pälstofsar vid örats rot och spets
            tofs(f'oratofs_{s}{i}', b + V((0.0, 0.04, -0.02 * i)), b + V((0.06 * x, 0.06, 0.02)), b + V((0.14 * x, 0.1, -0.05 - 0.04 * i)), 0.035, M['har2'], f'ora_{s}', n=5)
        tofs(f'oraspets_{s}', tip - dvec * 0.08, tip + V((0.02 * x, 0.02, 0.04)), tip + V((0.05 * x, 0.05, 0.08)), 0.025, M['har'], f'ora_{s}', n=5)
    # pälskrage (ljus) och mörk ryggpäls
    c = V((0, 0.0, 1.35))
    for i in range(18):
        a = 2 * math.pi * i / 18
        out = V((math.cos(a), math.sin(a) * 0.9, 0))
        fram = out.y < -0.5
        root = c + out * 0.22
        tofs(f'krage{i}', root, root + out * 0.07, root + out * 0.13 + V((0, 0.03, -0.1 if fram else -0.05)), 0.055, M['har2'] if (fram and i % 3 == 0) else M['har'], 'chest', n=6)
    for i in range(5):  # bröstpäls
        x = (i - 2) * 0.06
        tofs(f'brostpals{i}', (x, -0.27, 1.22), (x * 1.2, -0.31, 1.13), (x * 1.3, -0.28, 1.04), 0.035, M['hud'] if i % 2 else M['har'], 'chest', n=6)
    for i in range(5):  # ryggpäls
        p = V((0, 0.24, 1.3 - i * 0.07))
        tofs(f'ryggpals{i}', p, p + V((0, 0.07, -0.02)), p + V((0, 0.12, -0.1)), 0.06, M['har'], 'chest' if i < 3 else 'hips', n=6)
    # vingarna: armben, fingerben och hinnan (vägd mot benen så att den böjs med vingslaget)
    for s, x in (('l', 1), ('r', -1)):
        w = W[s]
        put(strand(f'overarm_{s}', curve(w['sh'], w['sh'].lerp(w['el'], 0.5) + V((0, 0, 0.02)), w['el'], 6), [0.055, 0.06, 0.05, 0.045, 0.04, 0.038], M['vinge2'], flat=1.0), f'upperarm_{s}')
        put(strand(f'underarm_{s}', curve(w['el'], w['el'].lerp(w['wr'], 0.5) + V((0, 0, 0.02)), w['wr'], 6), [0.04, 0.036, 0.032, 0.03, 0.03, 0.032], M['vinge2'], flat=1.0), f'forearm_{s}')
        put(sphere(f'armbage_{s}', 0.045, tuple(w['el']), M['vinge2'], seg=10, rings=6), f'forearm_{s}')
        put(sphere(f'handled_{s}', 0.04, tuple(w['wr']), M['vinge2'], seg=10, rings=6), f'hand_{s}')
        taggen(f'tumklo_{s}', w['wr'] + V((0.01 * x, -0.02, 0.03)), w['tu'] + V((0.0, -0.04, 0.02)), w['tu'] + V((-0.03 * x, -0.1, -0.04)), 0.028, M['vinge2'], f'hand_{s}', n=6, m2=M['klo'])
        taggen(f'armbagstagg_{s}', w['el'] + V((0, 0.02, 0.02)), w['el'] + V((0.02 * x, 0.06, 0.08)), w['el'] + V((0.0, 0.1, 0.16)), 0.025, M['vinge2'], f'forearm_{s}', n=5, m2=M['klo'])
        for f in ('f1', 'f2', 'f3'):
            t = w[f]
            put(strand(f'fingerben_{f}_{s}', curve(w['wr'], w['wr'].lerp(t, 0.5), t, 7), [0.028, 0.024, 0.02, 0.017, 0.014, 0.01, 0.0], M['vinge2'], flat=1.0), f'{f}_{s}')
        # hinnan
        nS, nJ = 8, 5
        sags = 0.16

        def armlinje(t):
            return w['sh'].lerp(w['el'], t * 2) if t < 0.5 else w['el'].lerp(w['wr'], (t - 0.5) * 2)
        flank = V((0.15 * x, 0.08, 1.1))
        ank = V(J[f'an_{s}']) + V((0.02 * x, 0.0, 0.0))
        rows = []
        for j in range(nJ + 1):
            tj = j / nJ
            row = []
            for i in range(nS + 1):
                t = i / nS
                top = armlinje(t)
                # nedre kant: flanken -> fotleden -> f3-spetsen, med en båge inåt
                bot = (flank.lerp(ank, t * 3) if t < 1 / 3 else ank.lerp(w['f3'], (t - 1 / 3) * 1.5))
                bot = bot + (top - bot) * sags * math.sin(math.pi * t) * (1 if t > 1 / 3 else 0.3)
                if i == nS:
                    bot = w['f3']
                row.append(top.lerp(bot, tj))
            rows.append(row)
        hinnor = [galler(f'hinna_inre_{s}', rows, M['vinge'], solid=0.012)]
        for a_, b_ in (('f1', 'f2'), ('f2', 'f3')):
            rows = []
            for j in range(nJ + 1):
                tj = j / nJ
                row = []
                for i in range(nS + 1):
                    t = i / nS
                    p = w['wr'].lerp(w[a_], t).lerp(w['wr'].lerp(w[b_], t), tj)
                    p = w['wr'] + (p - w['wr']) * (1 - 0.26 * math.sin(math.pi * tj) * t ** 2)
                    row.append(p)
                rows.append(row)
            hinnor.append(galler(f'hinna_{a_}_{s}', rows, M['vinge'], solid=0.012))
        # framkant mellan överarm och f1
        rows = []
        for j in range(3):
            row = []
            for i in range(nS + 1):
                t = i / nS
                top = w['sh'].lerp(w['f1'], t) + V((0, -0.02, 0.06 * math.sin(math.pi * t)))
                low = armlinje(t * 0.999) if t < 1 else w['f1']
                if t >= 0.999:
                    low = w['f1']
                row.append(low.lerp(top, j / 2 * 0.35))
            rows.append(row)
        hinnor.append(galler(f'hinna_fram_{s}', rows, M['vinge'], solid=0.012))
        # ådror i hinnan (ljusare), vägda som hinnan så att de följer med
        for a_, b_ in (('f1', 'f2'), ('f2', 'f3')):
            for tj in (0.35, 0.7):
                pts = [w['wr'].lerp(w[a_], t).lerp(w['wr'].lerp(w[b_], t), tj) for t in (0.1, 0.4, 0.7, 0.92)]
                pts = [w['wr'] + (p - w['wr']) * (1 - 0.26 * math.sin(math.pi * tj) * t ** 2) + V((0, -0.008, 0)) for p, t in zip(pts, (0.1, 0.4, 0.7, 0.92))]
                hinnor.append(tube(f'ader_{a_}{tj}_{s}', pts, 0.007, M['vinge3'], nsec=4))
        for t0 in (0.3, 0.6):
            top, bot = armlinje(t0), flank.lerp(ank, 0.5).lerp(w['f3'], t0)
            hinnor.append(tube(f'ader_inre{t0}_{s}', [top.lerp(bot, u) + V((0, -0.008, 0)) for u in (0.1, 0.4, 0.7, 0.9)], 0.007, M['vinge3'], nsec=4))
        for hn in hinnor:
            vikta(hn, ['hips', 'chest', f'shoulder_{s}', f'upperarm_{s}', f'forearm_{s}', f'f1_{s}', f'f2_{s}', f'f3_{s}', f'thigh_{s}', f'shin_{s}'], n=2, p=3)
        # klor på fötterna
        to = V(J[f'to_{s}'])
        for i in range(3):
            o = V(((i - 1) * 0.025, -0.02, 0))
            taggen(f'fotklo_{s}{i}', to + o + V((0, 0.0, 0.01)), to + o + V((0, -0.05, -0.03)), to + o + V((0, -0.02, -0.08)), 0.016, M['klo'], f'foot_{s}', n=5)
        put(sphere(f'fot_{s}', 0.04, tuple(to + V((0, 0.02, 0.02))), M['hud'], scale=(1, 1.2, 0.8), seg=10, rings=6), f'foot_{s}')
    # en liten svans med hinna mellan benen
    put(strand('svans', curve((0, 0.15, 0.98), (0, 0.24, 0.9), (0, 0.26, 0.78), 6), [0.03, 0.025, 0.02, 0.015, 0.01, 0.0], M['vinge2'], flat=1.0), 'hips')

    def vinge(up, fore=0.0, fing=0.0, svep=0.0, lyft=0.0):
        """Vingläge: up = överarmens lyft (neg = upp), svep = framåt (neg) / bakåt (pos)."""
        return sp({'upperarm_l': (lyft, up, svep), 'forearm_l': (0, fore, 0), 'f1_l': (0, fing, 0), 'f2_l': (0, fing * 0.8, 0), 'f3_l': (0, fing * 0.6, 0)})
    ready = {**vinge(-10)}
    k = gor(ready)
    R0 = k()
    upp = lambda **o: k(**{'hips.w': (0, 0, -0.04)}, **vinge(-45, -12, -8, 8), **o)
    ned = lambda **o: k(**{'hips.w': (0, 0, 0.06)}, **vinge(35, 14, 12, -6), **o)
    mitt = lambda **o: k(**{'hips.w': (0, 0, 0.01)}, **vinge(-5, 0, 2), **o)
    A = {}
    A['idle'] = {0: upp(), 6: mitt(), 12: ned(), 18: mitt(head=(4, 0, 0)), 24: upp(head=(4, 0, 0)), 30: mitt(), 36: ned(), 42: mitt(), 48: upp()}
    # angrepp: lyfter bakåt-uppåt, dyker framåt och biter (träffen vid bild 16 av 36)
    A['attack'] = {0: upp(),
                   6: k(**{'hips.w': (0, 0.12, 0.12), 'hips': (-15, 0, 0), 'head': (-10, 0, 0)}, **vinge(-60, -15, -10, 20)),
                   10: k(**{'hips.w': (0, 0.08, 0.16), 'hips': (-10, 0, 0), 'head': (-8, 0, 0)}, **vinge(-65, -20, -10, 25),
                         **sp({'thigh_l': (-30, 0, 0)})),
                   16: k(**{'hips.w': (0, -0.55, -0.22), 'hips': (32, 0, 0), 'head': (12, 0, 0)}, **vinge(45, 18, 14, -18), **sp({'thigh_l': (-60, 0, 0), 'shin_l': (-30, 0, 0)})),
                   20: k(**{'hips.w': (0, -0.56, -0.2), 'hips': (30, 0, 0), 'head': (16, 0, 0)}, **vinge(30, 10, 8, -10), **sp({'thigh_l': (-55, 0, 0), 'shin_l': (-25, 0, 0)})),
                   27: k(**{'hips.w': (0, -0.25, 0.0), 'hips': (10, 0, 0)}, **vinge(-30, -8, -6, 6)),
                   36: upp()}
    # dränering: vingarna spänns ut, lutar sig fram och suger (toppen vid bild 18 av 40)
    A['attack2'] = {0: upp(),
                    10: k(**{'hips.w': (0, 0.05, 0.12), 'hips': (-12, 0, 0), 'head': (-14, 0, 0)}, **vinge(-20, 0, 0, -10)),
                    18: k(**{'hips.w': (0, -0.28, 0.02), 'hips': (18, 0, 0), 'head': (8, 0, 0), 'hips.scl': (1.06, 1.06, 1.06)}, **vinge(-8, 6, 4, -30)),
                    24: k(**{'hips.w': (0, -0.28, 0.0), 'hips': (16, 0, 0), 'head': (10, 0, 0), 'hips.scl': (0.97, 0.97, 0.97)}, **vinge(-6, 6, 4, -28)),
                    32: mitt(),
                    40: upp()}
    A['hit'] = {0: mitt(), 3: k(**{'hips.w': (0, 0.16, 0.06), 'hips': (-22, 0, 0), 'head': (-16, 0, 10)}, **vinge(-60, -25, -15, 15)),
                9: k(**{'hips.w': (0, 0.06, 0.0), 'hips': (-6, 0, 0)}, **vinge(10, 5, 5)), 16: mitt()}
    ligg = dict(sp({'thigh_l': (-70, 0, 20), 'shin_l': (-60, 0, 0)}))
    A['dod'] = {0: mitt(),
                4: k(**{'hips.w': (0, 0.14, 0.06), 'hips': (-24, 0, 0), 'head': (-18, 0, 0)}, **vinge(-65, -25, -15, 15)),
                12: k(**{'hips.w': (0, 0.16, -0.45), 'hips': (-50, 0, 0), 'head': (-10, 0, 0)}, **vinge(-50, -10, -5, 10), **ligg),
                22: k(**{'hips.w': (0, 0.18, -0.74), 'hips': (-84, 0, 0), 'head': (-14, 0, 8)}, **vinge(4, 6, 4, -6, 0), **ligg),
                28: k(**{'hips.w': (0, 0.18, -0.71), 'hips': (-80, 0, 0), 'head': (-12, 0, 8)}, **vinge(8, 8, 6, -8, 0), **ligg),
                36: k(**{'hips.w': (0, 0.18, -0.73), 'hips': (-84, 0, 0), 'head': (-14, 0, 10)}, **vinge(6, 8, 6, -8, 0), **ligg)}

# =====================================================================================
elif NAMN == 'treant':
    J = dict(pelvis=(0, 0.06, 1.42), spine=(0, 0.04, 1.86), chest=(0, 0.04, 2.3), neck=(0, -0.1, 2.62), headb=(0, -0.2, 2.8),
             sh_l=(0.58, 0.04, 2.5), el_l=(0.82, 0.0, 1.96), wr_l=(0.92, -0.16, 1.42), pa_l=(0.96, -0.24, 1.1),
             hip_l=(0.3, 0.06, 1.36), kn_l=(0.4, -0.06, 0.8), an_l=(0.44, 0.06, 0.26), to_l=(0.46, -0.24, 0.1))
    for k_ in [k_ for k_ in J if k_.endswith('_l')]:
        J[k_[:-2] + '_r'] = mirr(J[k_])
    RAD = dict(pelvis=(0.42, 0.4), spine=(0.42, 0.42), chest=(0.56, 0.5), neck=(0.34, 0.34), headb=(0.28, 0.28))
    for s in 'lr':
        RAD.update({f'sh_{s}': 0.27, f'el_{s}': 0.19, f'wr_{s}': 0.16, f'pa_{s}': 0.13, f'hip_{s}': 0.28, f'kn_{s}': 0.22, f'an_{s}': 0.2, f'to_{s}': 0.15})
    E = [('pelvis', 'spine'), ('spine', 'chest'), ('chest', 'neck'), ('neck', 'headb')]
    for s in 'lr':
        E += [('chest', f'sh_{s}'), (f'sh_{s}', f'el_{s}'), (f'el_{s}', f'wr_{s}'), (f'wr_{s}', f'pa_{s}'),
              ('pelvis', f'hip_{s}'), (f'hip_{s}', f'kn_{s}'), (f'kn_{s}', f'an_{s}'), (f'an_{s}', f'to_{s}')]
    hc = V((0, -0.38, 2.9))
    hr = 0.44
    U = lambda p: hc + V(p) * hr
    B = [('hips', J['pelvis'], J['spine'], None), ('spine', J['spine'], J['chest'], 'hips'), ('chest', J['chest'], J['neck'], 'spine'),
         ('neck', J['neck'], J['headb'], 'chest'), ('head', J['headb'], (0, -0.3, 3.3), 'neck'), ('jaw', tuple(U((0, -0.1, -0.55))), tuple(U((0, -1.1, -0.85))), 'head')]
    for s in 'lr':
        B += [(f'shoulder_{s}', (0.2 * (1 if s == 'l' else -1), 0.04, 2.45), J[f'sh_{s}'], 'chest'), (f'upperarm_{s}', J[f'sh_{s}'], J[f'el_{s}'], f'shoulder_{s}'),
              (f'forearm_{s}', J[f'el_{s}'], J[f'wr_{s}'], f'upperarm_{s}'), (f'hand_{s}', J[f'wr_{s}'], J[f'pa_{s}'], f'forearm_{s}'),
              (f'thigh_{s}', J[f'hip_{s}'], J[f'kn_{s}'], 'hips'), (f'shin_{s}', J[f'kn_{s}'], J[f'an_{s}'], f'thigh_{s}'), (f'foot_{s}', J[f'an_{s}'], J[f'to_{s}'], f'shin_{s}')]
        BEN.append((f'thigh_{s}', f'shin_{s}', f'foot_{s}'))
    kropp = tvafota(J, RAD, E, B, M['hud'], dec=0.6)
    # barkens ådring: kroppens nät knådas lite (fåror längs kroppen)
    for v in kropp.data.vertices:
        a = math.atan2(v.co.y, v.co.x)
        v.co += v.normal * 0.018 * math.sin(a * 9 + v.co.z * 1.5)
    # huvudet: barkansikte, underkäke med träflisor och mossskägg
    put(form('huvud', hc, hr, lambda v: V((v.x * (0.92 + 0.06 * v.z), v.y * (0.8 if v.y < 0 else 1.0), v.z * (1.12 if v.z > 0 else 1.15))), M['ansikte']), 'head')
    kake = [sphere('kake', 0.5 * hr, tuple(U((0, -0.48, -0.94))), M['hud'], scale=(1.2, 1.0, 0.42), seg=16, rings=10)]
    for i, x in enumerate((-0.36, -0.2, 0.0, 0.2, 0.36)):
        kake.append(cone(f'undertand{i}', 0.06 * hr, 0, (0.24 if i % 2 == 0 else 0.17) * hr, tuple(U((x, -0.95 + abs(x) * 0.35, -0.72))), M['torn2'], seg=6, rot=(-10, 0, 0)))
    put(group('kake', kake), 'jaw')
    for i in range(7):  # mossskägg som hänger från käken
        x = (i - 3) * 0.13
        tofs(f'skagg{i}', U((x, -0.72 + abs(x) * 0.4, -1.05)), U((x * 1.1, -0.78, -1.3)), U((x * 1.2, -0.62, -1.55 - 0.12 * (i % 2))), 0.08 * hr, M['mossa'] if i % 3 else M['har'], 'jaw', n=6)
    # grenhorn med kvistar, blad och bär
    for s, x in (('l', 1), ('r', -1)):
        p0, p1, p2 = U((0.55 * x, 0.15, 0.75)), U((1.25 * x, 0.35, 1.3)), U((1.65 * x, 0.6, 2.05))
        pts = curve(p0, p1, p2, 9)
        put(strand(f'gren_{s}', pts, [0.16 * hr * (1 - i / 9) ** 0.7 + 0.015 for i in range(9)], M['har'], flat=1.0, nsec=8), 'head')
        put(sphere(f'grenrot_{s}', 0.2 * hr, tuple(p0), M['har'], seg=10, rings=6), 'head')
        for j, (t, dx, dz, L) in enumerate(((0.4, 0.5, 0.6, 0.7), (0.65, -0.3, 0.7, 0.6), (0.82, 0.5, 0.3, 0.5))):
            q = pts[int(t * 8)]
            q2 = q + V((dx * x * hr * L, 0.15 * hr, dz * hr * L))
            q3 = q2 + V((dx * x * hr * 0.4 * L, 0.1 * hr, dz * hr * 0.6 * L + 0.1 * hr))
            put(strand(f'kvist_{s}{j}', curve(q, q2, q3, 6), [0.06 * hr * (1 - i / 6) + 0.008 for i in range(6)], M['har'], flat=1.0, nsec=6), 'head')
            for b_ in range(2):  # blad
                bl = outline(f'blad_{s}{j}{b_}', [(0, 0), (0.05, 0.03), (0.1, 0.025), (0.14, 0.0), (0.09, -0.02), (0.04, -0.018)], 0.012, (0, 0, 0), M['blad'], bevel=0)
                bl.scale = (1.4, 1.4, 1.4)
                bl.location = tuple(q3)
                bl.rotation_euler = (R(20 + 40 * b_), R(-20 - 60 * b_), R(30 * x + 90 * b_))
                put(bl, 'head')
            put(sphere(f'bar_{s}{j}', 0.035, tuple(q2 + V((0, -0.02, -0.04))), M['bar'], seg=8, rings=5), 'head')
        for b_ in range(3):
            bl = outline(f'toppblad_{s}{b_}', [(0, 0), (0.05, 0.03), (0.1, 0.025), (0.14, 0.0), (0.09, -0.02), (0.04, -0.018)], 0.012, (0, 0, 0), M['blad'], bevel=0)
            bl.scale = (1.6, 1.6, 1.6)
            bl.location = tuple(p2)
            bl.rotation_euler = (R(10 + 30 * b_), R(-40 - 50 * b_), R(60 * x + 100 * b_))
            put(bl, 'head')
        # mossa och svampar på huvudet
    for i, (p, r) in enumerate((((0.0, 0.35, 1.0), 0.42), ((0.45, 0.45, 0.82), 0.3), ((-0.45, 0.5, 0.8), 0.3), ((0.0, 0.8, 0.55), 0.35))):
        put(sphere(f'huvudmossa{i}', r * hr, tuple(U(p)), M['mossa'], scale=(1.2, 1.1, 0.5), seg=10, rings=6), 'head')
        for j in range(3):
            put(sphere(f'huvudmossa2{i}{j}', r * hr * 0.3, tuple(U(p) + V(((j - 1) * r * hr * 0.6, -r * hr * 0.2, r * hr * 0.25))), M['mossa2'], scale=(1, 1, 0.6), seg=8, rings=5), 'head')
    for i in range(4):  # mossa hänger ned över pannan
        x = (i - 1.5) * 0.3
        tofs(f'pannmossa{i}', U((x, -0.55, 0.78)), U((x * 1.1, -0.85, 0.7)), U((x * 1.1, -0.92, 0.48 - 0.06 * (i % 2))), 0.09 * hr, M['mossa'] if i % 2 else M['mossa2'], 'head', n=6)
    # barkrustning på bröstet: överlappande kuddformade plattor i tre toner längs kroppens framsida, glödande sprickor och hjärtat
    def fram(x, z):
        t = max(0.0, min(1.0, (z - 1.86) / 0.44))
        rx, ry = 0.42 + 0.14 * t, 0.42 + 0.08 * t
        return 0.04 - ry * math.sqrt(max(0.05, 1 - (x / rx) ** 2))
    plattor = [(0.0, 2.52, 0.2, 0.15), (0.31, 2.48, 0.17, 0.15), (-0.31, 2.48, 0.17, 0.15), (0.16, 2.3, 0.15, 0.13), (-0.16, 2.3, 0.15, 0.13),
               (0.42, 2.26, 0.13, 0.15), (-0.42, 2.26, 0.13, 0.15), (0.3, 2.06, 0.15, 0.13), (-0.3, 2.06, 0.15, 0.13),
               (0.15, 1.84, 0.16, 0.12), (-0.15, 1.84, 0.16, 0.12)]
    for i, (x, z, w, h) in enumerate(plattor):
        y = fram(x, z)
        rz = math.degrees(math.asin(max(-0.9, min(0.9, x / 0.5))))
        b_ = 'chest' if z > 2.1 else 'spine'
        put(sphere(f'barkplatta{i}', 1.0, (x, y - 0.01, z), M['har2'] if i % 4 else M['bark3'], scale=(w * 1.25, 0.07, h * 1.2), rot=(-8, 0, rz), seg=9, rings=5), b_)
        put(sphere(f'barkkant{i}', 1.0, (x * 1.02, y + 0.012, z - 0.012), M['har'], scale=(w * 1.37, 0.06, h * 1.34), rot=(-8, 0, rz), seg=9, rings=4), b_)
    put(sphere('hjarta', 0.1, (0, -0.42, 2.03), M['glod'], scale=(0.9, 0.7, 1.2), seg=12, rings=8), 'spine')
    for i, (a, b) in enumerate((((0, 2.03), (0.08, 2.24)), ((0, 2.03), (-0.1, 2.22)), ((0, 2.03), (0.12, 1.86)), ((0, 2.03), (-0.1, 1.84)), ((0.08, 2.24), (0.24, 2.4)), ((0.12, 1.86), (0.3, 1.74)))):
        put(tube(f'glodspricka{i}', [V((a[0], -0.47, a[1])), V(((a[0] + b[0]) / 2 + 0.03, -0.5, (a[1] + b[1]) / 2)), V((b[0], -0.48, b[1]))], 0.015, M['glod2'], nsec=4), 'spine' if min(a[1], b[1]) < 2.0 else 'chest')
    # axelskydd av bark med törnen, mossa och svampar
    for s, x in (('l', 1), ('r', -1)):
        sh = V(J[f'sh_{s}'])
        ax_, _, _ = shell(f'axelbark_{s}', 0.36, M['hud'], cut=-0.1, scale=(1.1, 1.0, 0.75), thick=0.05, seg=16, rings=8)
        ax_.location = tuple(sh + V((0.05 * x, 0.0, 0.08)))
        ax_.rotation_euler = (0, R(28 * x), 0)
        put(ax_, f'shoulder_{s}')
        ax2, _, _ = shell(f'axelbark2_{s}', 0.3, M['har'], cut=-0.1, scale=(1.1, 1.0, 0.7), thick=0.04, seg=14, rings=7)
        ax2.location = tuple(sh + V((0.14 * x, 0.0, -0.06)))
        ax2.rotation_euler = (0, R(45 * x), 0)
        put(ax2, f'shoulder_{s}')
        for i, (dx, dy, dz, L) in enumerate(((0.0, 0.05, 0.36, 0.42), (0.2, -0.1, 0.26, 0.32), (0.18, 0.18, 0.24, 0.3))):
            p0 = sh + V((dx * x, dy, dz))
            taggen(f'axeltorn_{s}{i}', p0, p0 + V((0.1 * x, 0.02, L * 0.6)), p0 + V((0.3 * x * L, 0.1, L)), 0.07, M['torn'], f'shoulder_{s}', n=7, m2=M['torn2'])
        for i in range(5):  # hängande mossa från axeln
            p0 = sh + V(((0.15 + 0.06 * i) * x, -0.2 + 0.1 * i, 0.0))
            tofs(f'axelmossa_{s}{i}', p0, p0 + V((0.12 * x, 0.0, -0.1)), p0 + V((0.16 * x, 0.02, -0.4 - 0.1 * (i % 2))), 0.06, M['mossa'] if i % 2 else M['mossa2'], f'shoulder_{s}', n=6)
        # bark på underarmen och smalbenet med små törnen
        el, wr = V(J[f'el_{s}']), V(J[f'wr_{s}'])
        dv = wr - el
        put(cone(f'armbark_{s}', 0.225, 0.19, dv.length * 0.7, tuple(el.lerp(wr, 0.5)), M['har'], rot=qrot(dv), seg=9), f'forearm_{s}')
        put(torus(f'armbarkkant_{s}', 0.2, 0.025, tuple(el.lerp(wr, 0.85)), M['har2'], rot=qrot(dv), rseg=5, seg=18), f'forearm_{s}')
        for i in range(3):
            p0 = el.lerp(wr, 0.25 + 0.25 * i) + V((0.18 * x, 0.12, 0.0))
            taggen(f'armtorn_{s}{i}', p0, p0 + V((0.06 * x, 0.08, 0.06)), p0 + V((0.1 * x, 0.2, 0.12)), 0.04, M['torn'], f'forearm_{s}', n=5, m2=M['torn2'])
        kn, an = V(J[f'kn_{s}']), V(J[f'an_{s}'])
        dv = an - kn
        put(cone(f'benbark_{s}', 0.255, 0.235, dv.length * 0.7, tuple(kn.lerp(an, 0.48)), M['har'], rot=qrot(dv), seg=9), f'shin_{s}')
        put(sphere(f'knaknut_{s}', 0.16, tuple(kn + V((0, -0.13, 0.02))), M['har2'], scale=(1, 0.8, 1), seg=10, rings=6), f'shin_{s}')
        taggen(f'knatorn_{s}', kn + V((0, -0.22, 0.04)), kn + V((0, -0.32, 0.1)), kn + V((0.0, -0.34, 0.28)), 0.05, M['torn'], f'shin_{s}', n=5, m2=M['torn2'])
        # grenhänder: fyra kvistfingrar och en tumme
        pa = V(J[f'pa_{s}'])
        for i in range(4):
            a = (i - 1.5) * 0.35
            o = V((math.sin(a) * x * 0.8, -math.cos(a) * 0.4, -0.75)).normalized()
            taggen(f'kvistfinger_{s}{i}', pa + o * 0.06, pa + o * 0.22 + V((0, -0.08, 0)), pa + o * 0.36 + V((0, -0.2, 0.06)), 0.055, M['har'], f'hand_{s}', n=6, m2=M['torn'])
        taggen(f'tumme_{s}', pa + V((-0.08 * x, -0.06, 0.06)), pa + V((-0.16 * x, -0.16, 0.0)), pa + V((-0.16 * x, -0.26, -0.1)), 0.05, M['har'], f'hand_{s}', n=6, m2=M['torn'])
        # rotfötter: tår som rötter längs marken
        to = V(J[f'to_{s}'])
        for i in range(5):
            a = (i - 2) * 0.42
            o = V((math.sin(a) * x, -math.cos(a), 0))
            taggen(f'rottå_{s}{i}', to - o * 0.05 + V((0, 0, 0.06)), to + o * 0.2 + V((0, 0, 0.0)), to + o * (0.42 + 0.06 * (i % 2)) + V((0, 0, -0.06)), 0.075, M['har'], f'foot_{s}', n=5)
        taggen(f'halrot_{s}', an + V((0, 0.12, -0.12)), an + V((0.08 * x, 0.32, -0.2)), an + V((0.14 * x, 0.5, -0.24)), 0.07, M['har'], f'foot_{s}', n=6)
        put(sphere(f'fotmossa_{s}', 0.16, tuple(an + V((0, 0.0, -0.02))), M['mossa'], scale=(1.3, 1.3, 0.5), seg=10, rings=6), f'foot_{s}')
    # svampkluster på vänster axel
    for i, (dx, dy, dz, r) in enumerate(((0.0, 0.2, 0.25, 0.09), (0.1, 0.28, 0.18, 0.07), (-0.08, 0.3, 0.2, 0.055))):
        p = V(J['sh_l']) + V((dx, dy, dz))
        put(cone(f'svampfot{i}', r * 0.3, r * 0.25, r * 1.4, tuple(p + V((0, 0, r * 0.6))), M['torn2'], seg=8), 'shoulder_l')
        put(sphere(f'svamphatt{i}', r, tuple(p + V((0, 0, r * 1.35))), M['svamp'], scale=(1, 1, 0.55), seg=12, rings=6), 'shoulder_l')
    # törnryggen: stora böjda törnen längs ryggraden
    rygg = [((0, 0.3, 2.78), 'chest', 0.5), ((0, 0.45, 2.55), 'chest', 0.62), ((0, 0.52, 2.3), 'chest', 0.66), ((0, 0.5, 2.05), 'spine', 0.6),
            ((0, 0.45, 1.82), 'spine', 0.5), ((0, 0.42, 1.6), 'hips', 0.4)]
    for i, (p, b, L) in enumerate(rygg):
        p = V(p)
        for j, x in enumerate((0.0, 0.17, -0.17) if 0 < i < 5 else (0.0,)):
            q = p + V((x, -abs(x) * 0.25, -abs(x) * 0.5))
            LL = L * (1.0 if j == 0 else 0.55)
            taggen(f'ryggtorn{i}{j}', q, q + V((x * 0.6, 0.25 * LL, 0.5 * LL)), q + V((x * 1.3, 0.75 * LL, 0.75 * LL)), 0.11 * (1.0 if j == 0 else 0.7), M['torn'], b, n=6, m2=M['torn2'])
    # ryggmossa
    for i in range(6):
        p = V(((i - 2.5) * 0.15, 0.48, 2.45 - 0.08 * (i % 2)))
        tofs(f'ryggmossa{i}', p, p + V((0, 0.12, -0.1)), p + V((0.02 * (i - 2.5), 0.16, -0.5)), 0.07, M['mossa'] if i % 2 else M['mossa2'], 'chest', n=6)

    ready = sp({'upperarm_l': (-4, 6, 0), 'forearm_l': (-12, 0, 0), 'hand_l': (-8, 0, 0)})
    ready.update({'neck': (6, 0, 0), 'head': (-4, 0, 0)})
    k = gor(ready)
    R0 = fot(ready)
    A = {}
    A['idle'] = {0: R0,
                 24: fot(k(**{'hips.w': (0, 0, -0.04), 'chest': (-3, 0, 2), 'neck': (8, 0, 0), 'head': (-2, 0, -3), 'jaw': (6, 0, 0)}, **sp({'upperarm_l': (2, 9, 0), 'forearm_l': (-18, 0, 0)}))),
                 48: R0}
    # krossslag med båda armarna (träffen vid bild 16 av 36)
    A['attack'] = {0: R0,
                   10: fot(k(**{'hips.w': (0, 0.14, -0.06), 'spine': (-10, 0, 0), 'chest': (-12, 0, 0), 'neck': (-4, 0, 0), 'head': (-8, 0, 0), 'jaw': (18, 0, 0)},
                             **sp({'shoulder_l': (0, -10, 0), 'upperarm_l': (-150, -15, 0), 'forearm_l': (-30, 0, 0), 'hand_l': (-10, 0, 0)}))),
                   16: fot(k(**{'hips.w': (0, -0.32, -0.18), 'spine': (18, 0, 0), 'chest': (20, 0, 0), 'neck': (10, 0, 0), 'head': (4, 0, 0), 'jaw': (24, 0, 0)},
                             **sp({'shoulder_l': (0, 5, 0), 'upperarm_l': (-62, 4, 0), 'forearm_l': (-12, 0, 0), 'hand_l': (10, 0, 0)}))),
                   21: fot(k(**{'hips.w': (0, -0.32, -0.2), 'spine': (20, 0, 0), 'chest': (20, 0, 0), 'neck': (8, 0, 0), 'head': (4, 0, 0), 'jaw': (14, 0, 0)},
                             **sp({'shoulder_l': (0, 5, 0), 'upperarm_l': (-55, 6, 0), 'forearm_l': (-8, 0, 0), 'hand_l': (14, 0, 0)}))),
                   28: fot(k(**{'hips.w': (0, -0.1, -0.05), 'spine': (6, 0, 0), 'chest': (6, 0, 0)}, **sp({'upperarm_l': (-20, 6, 0), 'forearm_l': (-14, 0, 0)}))),
                   36: R0}
    # rankor: stampar med höger fot och slungar armarna framåt (rötter/rankor ur marken; toppen vid bild 18 av 40)
    A['attack2'] = {0: R0,
                    10: fot(k(**{'hips.w': (0, 0.06, 0.06), 'spine': (-8, 0, 4), 'chest': (-10, 0, 0), 'head': (-10, 0, 0), 'jaw': (26, 0, 0), 'thigh_r': (-55, 0, 0), 'shin_r': (40, 0, 0)},
                              **sp({'upperarm_l': (-10, -70, 0), 'forearm_l': (-30, -10, 0)})), fri=('thigh_r',)),
                    18: fot(k(**{'hips.w': (0, -0.12, -0.14), 'spine': (12, 0, 0), 'chest': (14, 0, 0), 'head': (6, 0, 0), 'jaw': (30, 0, 0)},
                              **sp({'upperarm_l': (-80, -20, 0), 'forearm_l': (-10, 0, 0), 'hand_l': (20, 0, 0)}))),
                    26: fot(k(**{'hips.w': (0, -0.1, -0.12), 'spine': (10, 0, 0), 'chest': (12, 0, 0), 'jaw': (18, 0, 0)}, **sp({'upperarm_l': (-70, -15, 0), 'forearm_l': (-10, 0, 0)}))),
                    40: R0}
    A['hit'] = {0: R0, 3: fot(k(**{'hips.w': (0, 0.12, 0.0), 'spine': (-8, 0, 0), 'chest': (-10, 0, 0), 'neck': (-4, 0, 0), 'head': (-12, 0, 8), 'jaw': (20, 0, 0)}, **sp({'upperarm_l': (20, -15, 0)}))),
                8: fot(k(**{'hips.w': (0, 0.05, 0), 'chest': (-3, 0, 0), 'head': (-4, 0, 3)})), 16: R0}
    slapp = sp({'upperarm_l': (-30, 10, 0), 'forearm_l': (-20, 0, 0), 'hand_l': (0, 0, 0)})
    # faller på knä (knäna i marken) och sjunker ihop framåt med armarna hängande mot marken
    kna = {'thigh_l': (-26, 0, 0), 'shin_l': (102, 0, 0), 'foot_l': (70, 0, 0), 'thigh_r': (-22, 0, 0), 'shin_r': (98, 0, 0), 'foot_r': (70, 0, 0)}
    A['dod'] = {0: R0,
                6: fot(k(**{'hips.w': (0, 0.14, 0.0), 'spine': (-10, 0, 0), 'chest': (-12, 0, 0), 'head': (-16, 0, 0), 'jaw': (30, 0, 0)}, **sp({'upperarm_l': (20, -30, 0)}))),
                16: fot(k(**{'hips.w': (0, 0.0, -0.5), 'spine': (12, 0, 0), 'chest': (14, 0, 0), 'neck': (12, 0, 0), 'head': (8, 0, 0), 'jaw': (26, 0, 0)}, **slapp)),
                26: k(**{'hips.w': (0, 0.05, -0.62), 'hips': (14, 0, 0), 'spine': (22, 0, 0), 'chest': (20, 0, 0), 'neck': (14, 0, 0), 'head': (16, 0, 0), 'jaw': (24, 0, 0)},
                      **kna, **sp({'upperarm_l': (-20, 18, 0), 'forearm_l': (-8, 0, 0)})),
                40: k(**{'hips.w': (0, 0.05, -0.64), 'hips': (16, 0, 0), 'spine': (26, 0, 0), 'chest': (24, 0, 0), 'neck': (18, 0, 0), 'head': (22, 0, 4), 'jaw': (22, 0, 0)},
                      **kna, **sp({'upperarm_l': (-12, 20, 0), 'forearm_l': (-4, 0, 0), 'hand_l': (10, 0, 0)}))}

# ---------------- spara
satt({})
for n, keys in A.items():
    aktion(n, keys)
    print('KLIPP', n, max(keys) / 30.0)
satt({})
tri = {}
dg = bpy.context.evaluated_depsgraph_get()
for o in bpy.context.scene.objects:
    if o.type == 'MESH':
        me = o.evaluated_get(dg).to_mesh()
        me.calc_loop_triangles()
        tri[o.name] = len(me.loop_triangles)
        o.evaluated_get(dg).to_mesh_clear()
print('TRIANGLAR', sum(tri.values()), sorted(tri.items(), key=lambda t: -t[1])[:8])
os.makedirs(os.path.dirname(os.path.abspath(UT)), exist_ok=True)
# som lib.export, men ansiktsbilden bakas in som jpg (glb:n håller sig under 1 MB; spelet byter ändå bild per rörelse)
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.export_scene.gltf(filepath=os.path.abspath(UT), export_format='GLB', export_apply=True, export_animations=True, export_image_format='JPEG',
                          export_animation_mode='ACTIONS', export_yup=True, export_materials='EXPORT')
print('EXPORT', os.path.abspath(UT))
