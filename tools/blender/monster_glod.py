# Bygger Glödtopparnas monster i samma animestil som Gröndalsängarnas (monster.py):
#   blender -b --python tools/blender/monster_glod.py -- salamander|golem|imp|wyvern [ut.glb]
# Ansiktena ritas först: python tools/blender/ansikte_glod.py
# Figuren tittar mot -Y (blir +Z i three.js), Z uppåt, fötterna på z = 0, figurens vänstra sida är +X.
# Benens lokala X-axel är alltid världens X: +X vrider "framåt/nedåt" (framåtpekande ben nickar ned, uppåtpekande lutar fram,
# nedåtpekande svänger bakåt, bakåtpekande lyfts). Fötterna står kvar på marken med en enkel IK (fot()).
# Hjälpfunktionerna är kopierade ur monster.py (den har sidoeffekter på modulnivå och kan inte importeras).
import sys, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy, bmesh
from mathutils import Vector, Matrix
from fabrik import *
from fabrik import _obj
from detalj import qrot
from glod_data import GLOD

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['salamander']
NAMN = args[0]
UT = args[1] if len(args) > 1 else os.path.join(HERE, '..', 'stilprov', 'modeller', f'h_{NAMN}.glb')
reset()
random.seed(7)
d = GLOD[NAMN]

M = {}
M['hud'] = mat('hud', d['hud'], 0.6)
M['hud2'] = mat('hud_mork', d['hud2'], 0.6)
M['har'] = mat('har', d['har'], 0.5)
M['har2'] = mat('har_ljus', d['har2'], 0.55)
M['klo'] = mat('klo', d['klo'], 0.4)
M['ben'] = mat('ben', d['ben'], 0.5)
M['mun'] = mat('halor', d['mun'], 0.8)
M['tunga'] = mat('tunga', d['tunga'], 0.5)
M['glod'] = mat('glod', d['glod'], 0.3, 0, d['glod'], 5)
M['glod2'] = mat('glod_ljus', d['glod2'], 0.3, 0, d['glod2'], 4)
M['glodm'] = mat('glod_mjuk', d['glod'], 0.3, 0, d['glod'], 1.6)
if 'vinge' in d:  # svagt självlysande membran: glöden lyser igenom (och ingen vit kantglans på det tunna membranet)
    M['vinge'] = mat('vinge', d['vinge'], 0.7, 0, d['vinge'], 0.35)
if 'horn' in d:
    M['horn'] = mat('horn', d['horn'], 0.45)
if 'trim' in d:
    M['trim'] = mat('trim', d['trim'], 0.3, 0.9)
M['ansikte'] = tex_mat('ansikte', os.path.join(HERE, 'ansikten', NAMN + '.png'))


def cl(x):
    return min(0.995, max(0.005, x))


def form(name, hc, hr, deform, m, seg=30, rings=18, front=lambda c: c.y < 0.25, smooth=True):
    """Sfär i huvudets enhetsmått, formad av deform(v) och med ansiktsbilden projicerad framifrån (som huvud() i fabrik.py)."""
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
    return _obj(name, bm, m, loc=tuple(hc), scale=(hr,) * 3, smooth=smooth)


def ell(c, r):
    """deform-funktion: ellipsoid med mitt c och radier r (enhetsmått)."""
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


def tofs(name, p0, p1, p2, w, m, bone, n=7, flat=0.45):
    pts = curve(V(p0), V(p1), V(p2), n)
    ws = [w * (0.7 + 0.3 * min(1, t * 4)) * (1 - t) ** 0.8 for t in (i / (n - 1) for i in range(n))]
    ws[-1] = 0
    return put(strand(name, pts, ws, m, flat=flat), bone)


def horn(name, p0, p1, p2, w, m, bone, n=8, nsec=7):
    """Rundat horn/tagg längs en båge, avsmalnande till spets."""
    pts = curve(V(p0), V(p1), V(p2), n)
    ws = [w * (1 - i / (n - 1)) ** 0.9 for i in range(n)]
    ws[-1] = 0
    return put(strand(name, pts, ws, m, flat=1.0, nsec=nsec), bone)


def flamma(name, bas, upp, h, r, bone, tungor=5, sida=None):
    """Låga av böjda tungor: yttre orange tungor runt en lång gul kärna. upp = riktning, h = höjd, r = basradie."""
    upp = V(upp).normalized()
    a = (sida and V(sida)) or (V((1, 0, 0)) if abs(upp.x) < 0.8 else V((0, 1, 0)))
    a = (a - upp * a.dot(upp)).normalized()
    b = upp.cross(a)
    bas = V(bas)
    obs = []
    for i in range(tungor):
        ang = 2 * math.pi * i / tungor + 0.4
        o = a * math.cos(ang) + b * math.sin(ang)
        L = h * (0.55 + 0.3 * ((i * 7) % 5) / 4)
        p0 = bas + o * r * 0.5
        p1 = bas + o * r * 1.2 + upp * L * 0.45
        p2 = bas - o * r * 0.3 + upp * L + o * r * 0.4 * math.sin(i * 2.1)
        obs.append(strand(f'{name}_t{i}', curve(p0, p1, p2, 7), [r * 0.55 * (1 - t / 6) ** 0.7 + 0.004 for t in range(6)] + [0], M['glod'], flat=0.7, nsec=6))
    obs.append(strand(f'{name}_k', curve(bas, bas + upp * h * 0.5 + a * r * 0.15, bas + upp * h * 1.05, 7), [r * 0.62 * (1 - t / 6) ** 0.8 + 0.004 for t in range(6)] + [0], M['glod2'], flat=0.9, nsec=7))
    g = group(name, obs)
    return put(g, bone)


def tona(body, regler):
    """Ger kroppens ytor fler toner: regler = [(material, test(normal, mitt))], första träff vinner."""
    me = body.data
    for m, _ in regler:
        if m.name not in [x.name for x in me.materials]:
            me.materials.append(m)
    idx = {m.name: i for i, m in enumerate(me.materials)}
    for p in me.polygons:
        for m, test in regler:
            if test(p.normal, p.center):
                p.material_index = idx[m.name]
                break


def fena(name, pts, depth, loc, rot, m_ram, m_inre, bone, inre=0.6, lyft=0.0):
    """Platt fena/plåt (kontur i XZ) med en glödande inre form som sticker ut på båda sidor."""
    a = outline(name, pts, depth, (0, 0, 0), m_ram, bevel=0.004)
    b = outline(name + '_glod', [(x * inre, z * inre + lyft) for x, z in pts], depth * 1.35, (0, 0, 0), m_inre, bevel=0)
    g = group(name, [a, b])
    g.location = tuple(loc)
    g.rotation_euler = [R(x) for x in rot]
    return put(g, bone)


def glesa(ob, ratio):
    """Färre trianglar i hudkroppen (spegelsymmetriskt), mjuk skuggning behålls."""
    d = ob.modifiers.new('gles', 'DECIMATE')
    d.ratio = ratio
    d.use_symmetry = True
    d.symmetry_axis = 'X'
    apply_mods(ob)
    for p in ob.data.polygons:
        p.use_smooth = True


# ---------------- poser och rörelser
def satt(pose):
    for pb in ARM.pose.bones:
        pb.rotation_euler = [R(a) for a in pose.get(pb.name, (0, 0, 0))]
        pb.location = pose.get(pb.name + '.loc', (0, 0, 0))
        pb.scale = pose.get(pb.name + '.scl', (1, 1, 1))
    bpy.context.view_layer.update()


def varld(pose):
    """'hips.w' = förflyttning i världen (x, y, z) → 'hips.loc' i benets egna mått."""
    p = dict(pose)
    for k in [k for k in p if k.endswith('.w')]:
        b = k[:-2]
        p[b + '.loc'] = tuple(ARM.data.bones[b].matrix_local.to_3x3().inverted() @ V(p.pop(k)))
    return p


def vrid_mot(pose, n, dirv):
    """Sätter benets X-vridning så att det pekar så nära dirv som går (Y och Z behålls)."""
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


BEN = []  # (b1, b2, b3)


def fot(pose, mal=None, fri=()):
    """IK: fötterna står kvar där de stod i vila (plus mal[ben] i världen), utom benen i fri (de styrs med vinklar)."""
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
    def k(**over):
        p = dict(ready)
        p.update({kk.replace('__', '.'): v for kk, v in over.items()})
        return p
    return k


# ---------------- fyrfota kropp (glödödlan)
KROPP = None
SKALA = 1.0  # hela figuren skalas så här mycket vid exporten (armaturens skala)


def fyrfota(J, RAD, hb, jaw, extra_bones=()):
    global ARM, KROPP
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
    body = skin_body('kropp', {n: tuple(p) for n, p in JJ.items()}, E, R2, 'pelvis', M['hud'])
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
    KROPP = body
    return JJ


def tass(s, bone, p, r, ntar=4, m=None):
    """Tass med tår och klor."""
    m = m or M['hud']
    put(sphere(f'tass_{bone}', r, tuple(p + V((0, -0.35 * r, -0.2 * r))), m, scale=(1.0, 1.35, 0.6), seg=14, rings=8), bone)
    for i in range(ntar):
        u = (i - (ntar - 1) / 2) * 0.55 * r
        tp = p + V((u, -1.15 * r + abs(u) * 0.4, -0.3 * r))
        put(sphere(f'ta_{bone}{i}', r * 0.32, tuple(tp), m, seg=10, rings=6), bone)
        put(cone(f'klo_{bone}{i}', r * 0.12, 0, r * 0.45, tuple(tp + V((0, -0.34 * r, -0.08 * r))), M['klo'], rot=(100, 0, 0), seg=6), bone)



# ---------------- tvåbent kropp (golem, imp, wyvern)
def tvabent(J, RAD, hb, m, extra_bones=(), sub=2, ben3=True):
    """J: pelvis, spine, chest, neck, headb och per sida (x > 0 anges, speglas) sh, el, wr, ha, hip, kn, an, to.
    Bygger en skin-kropp med material m och ett skelett med benen som hjältarna (hips, spine, chest, neck, head, shoulder_*,
    upperarm_*, forearm_*, hand_*, thigh_*, shin_*, foot_*)."""
    global ARM, KROPP
    JJ = {}
    for n, p in J.items():
        if n in ('pelvis', 'spine', 'chest', 'neck', 'headb'):
            JJ[n] = V(p)
        else:
            for s, x in (('l', 1), ('r', -1)):
                JJ[f'{n}_{s}'] = V((p[0] * x, p[1], p[2]))
    E = [('pelvis', 'spine'), ('spine', 'chest'), ('chest', 'neck'), ('neck', 'headb')]
    for s in 'lr':
        E += [('chest', f'sh_{s}'), (f'sh_{s}', f'el_{s}'), (f'el_{s}', f'wr_{s}'), (f'wr_{s}', f'ha_{s}'),
              ('pelvis', f'hip_{s}'), (f'hip_{s}', f'kn_{s}'), (f'kn_{s}', f'an_{s}'), (f'an_{s}', f'to_{s}')]
    R2 = {}
    for n in JJ:
        r = RAD[n.split('_')[0]]
        R2[n] = r if isinstance(r, tuple) else (r, r)
    body = skin_body('kropp', {n: tuple(p) for n, p in JJ.items()}, E, R2, 'pelvis', m, sub=sub)
    B = [('hips', JJ['pelvis'], JJ['spine'], None), ('spine', JJ['spine'], JJ['chest'], 'hips'), ('chest', JJ['chest'], JJ['neck'], 'spine'),
         ('neck', JJ['neck'], JJ['headb'], 'chest'), ('head', hb[0], hb[1], 'neck')]
    for s, x in (('l', 1), ('r', -1)):
        B += [(f'shoulder_{s}', JJ['chest'] + V((0.05 * x, 0, (JJ[f'sh_{s}'].z - JJ['chest'].z) * 0.8)), JJ[f'sh_{s}'], 'chest'),
              (f'upperarm_{s}', JJ[f'sh_{s}'], JJ[f'el_{s}'], f'shoulder_{s}'), (f'forearm_{s}', JJ[f'el_{s}'], JJ[f'wr_{s}'], f'upperarm_{s}'),
              (f'hand_{s}', JJ[f'wr_{s}'], JJ[f'ha_{s}'], f'forearm_{s}'),
              (f'thigh_{s}', JJ[f'hip_{s}'], JJ[f'kn_{s}'], 'hips'), (f'shin_{s}', JJ[f'kn_{s}'], JJ[f'an_{s}'], f'thigh_{s}'),
              (f'foot_{s}', JJ[f'an_{s}'], JJ[f'to_{s}'], f'shin_{s}')]
        BEN.append((f'thigh_{s}', f'shin_{s}', f'foot_{s}'))
    B += list(extra_bones)
    ARM = armatur(NAMN.capitalize(), B)
    bind(body, ARM)
    KROPP = body
    return JJ


def sten(name, size, loc, m, rot=(0, 0, 0), seed=0, sub=1, brus=0.12, platt=0.0):
    """Kantig stenbit: tillplattad ikosfär med brus och platta ytor. platt > 0 plattar till toppen och botten."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    rnd = random.Random(hash(name) % 9973 + seed)
    for v in bm.verts:
        v.co *= 1 + rnd.uniform(-brus, brus)
        if platt:
            v.co.z = max(-1 + platt, min(1 - platt, v.co.z))
    return _obj(name, bm, m, loc, rot, size, smooth=False)


def pelare(name, r, h, bas, dirv, m, topp=None, seg=6, smal=0.92, twist=0):
    """Basaltpelare: sexkantigt prisma från bas längs dirv, med en ljusare avfasad topp."""
    dv = V(dirv).normalized()
    rot = qrot(dv)
    obs = [cone(name, r, r * smal, h, tuple(V(bas) + dv * h / 2), m, rot=rot, seg=seg, smooth=False)]
    obs.append(cone(name + '_topp', r * smal * 0.98, r * 0.55, h * 0.12, tuple(V(bas) + dv * h * 1.05), topp or m, rot=rot, seg=seg, smooth=False))
    for o in obs:
        o.rotation_euler.rotate_axis('Z', R(twist))
    return group(name, obs)


def langs(a, b):
    """Rotation (grader) som lägger lokal Z längs a→b."""
    return qrot(V(b) - V(a))


# =====================================================================================
if NAMN == 'salamander':
    SKALA = 1.3
    J = dict(pelvis=(0, 0.42, 0.5), spine=(0, 0.04, 0.54), chest=(0, -0.32, 0.56), neckb=(0, -0.58, 0.64), headb=(0, -0.72, 0.72),
             sh=(0.21, -0.36, 0.5), el=(0.44, -0.2, 0.38), wr=(0.48, -0.44, 0.11), pa=(0.5, -0.56, 0.04),
             hip=(0.19, 0.46, 0.48), kn=(0.46, 0.26, 0.4), ho=(0.5, 0.54, 0.11), rp=(0.52, 0.42, 0.04),
             t0=(0, 0.74, 0.48), t1=(0, 1.02, 0.36), t2=(0, 1.28, 0.3), t3=(0, 1.46, 0.4))
    RAD = dict(pelvis=(0.25, 0.21), spine=(0.28, 0.22), chest=(0.31, 0.24), neckb=(0.19, 0.17), headb=(0.14, 0.14), sh=0.13, el=0.1, wr=0.075, pa=0.066,
               hip=0.15, kn=0.11, ho=0.08, rp=0.066, t0=0.16, t1=0.11, t2=0.07, t3=0.035)
    hr = 0.25
    hc = V((0, -0.9, 0.78))
    U = lambda p: hc + V(p) * hr
    JJ = fyrfota(J, RAD, ((0, -0.72, 0.72), (0, -1.05, 0.72)), (U((0, -0.3, -0.5)), U((0, -1.6, -0.62))),
                 [('eld', U((0, -1.85, -0.4)), U((0, -2.9, -0.4)), 'head')])
    # tre toner på kroppen: mörkare rygg, ljus buk och strupe
    led = sorted([(p.y, p.z) for n_, p in JJ.items() if n_ in ('pelvis', 'spine', 'chest', 'neckb', 'headb', 't0', 't1', 't2', 't3')])

    def ryggz(y):  # ryggradens höjd vid y
        for (y0, z0), (y1, z1) in zip(led, led[1:]):
            if y0 <= y <= y1:
                return z0 + (z1 - z0) * (y - y0) / (y1 - y0)
        return led[0][1] if y < led[0][0] else led[-1][1]
    tona(KROPP, [(M['har2'], lambda n, c: c.z < ryggz(c.y) - 0.09 and abs(c.x) < 0.24 and c.z > 0.2), (M['hud2'], lambda n, c: c.z > ryggz(c.y) + 0.12 and abs(c.x) < 0.2)])
    # huvud: platt bred skalle och lång bred nos med ansiktsbilden, käke på eget ben
    put(form('huvud', hc, hr, lambda v: V((v.x * 1.0, v.y * (0.85 if v.y < 0 else 1.05), v.z * 0.74)), M['ansikte']), 'head')
    put(form('nos', hc, hr, ell((0, -0.82, -0.27), (0.6, 0.92, 0.38)), M['ansikte'], front=lambda c: True), 'head')
    put(sphere('munhala', 0.42 * hr, tuple(U((0, -1.0, -0.5))), M['mun'], scale=(1.15, 1.9, 0.26), seg=16, rings=10), 'head')
    put(sphere('munglod', 0.36 * hr, tuple(U((0, -1.08, -0.5))), M['glodm'], scale=(1.1, 1.8, 0.2), seg=16, rings=10), 'head')
    kake = [sphere('kake', 0.46 * hr, tuple(U((0, -0.88, -0.6))), M['har2'], scale=(1.12, 1.9, 0.3), seg=16, rings=10)]
    kake.append(sphere('kakkant', 0.47 * hr, tuple(U((0, -0.86, -0.58))), M['hud'], scale=(1.12, 1.7, 0.2), seg=16, rings=10))
    kake.append(sphere('tunga', 0.22 * hr, tuple(U((0, -1.05, -0.54))), M['tunga'], scale=(1.0, 2.2, 0.3), seg=16, rings=10))
    for i, x in enumerate((-0.36, -0.2, 0.2, 0.36)):
        kake.append(cone(f'undertand{i}', 0.05 * hr, 0, 0.22 * hr, tuple(U((x, -1.62 + abs(x) * 0.6, -0.5))), M['ben'], seg=6))
    put(group('kake', kake), 'jaw')
    for i, x in enumerate((-0.3, 0.3)):  # övre huggtänder som syns utanför munnen
        put(cone(f'huggtand{i}', 0.07 * hr, 0, 0.3 * hr, tuple(U((x, -1.62, -0.6))), M['ben'], rot=(180, 0, 0), seg=6), 'head')
    # flamman i munnen (syns när käften är öppen) och eldsflamman som växer ur käften i attack2 (firebreath)
    flamma('tungeld', U((0, -1.1, -0.56)), (0, -0.7, 1), 0.35 * hr, 0.12 * hr, 'jaw', tungor=3)
    flamma('eldstrale', U((0, -1.85, -0.4)), (0, -1, 0.08), 1.1, 0.16, 'eld', tungor=6, sida=(0, 0, 1))
    # bakåtsvepta horn, taggiga ögonbryn och kindfrans
    for s, x in (('l', 1), ('r', -1)):
        horn(f'horn_{s}', U((0.42 * x, 0.15, 0.48)), U((0.68 * x, 0.65, 0.78)), U((0.72 * x, 1.35, 0.72)), 0.17 * hr, M['har'], 'head')
        put(cone(f'hornglod_{s}', 0.07 * hr, 0, 0.32 * hr, tuple(U((0.72 * x, 1.26, 0.73))), M['glod'], rot=qrot(V((0.04 * x, 1, -0.1))), seg=6), 'head')
        horn(f'brynhorn_{s}', U((0.3 * x, -0.55, 0.45)), U((0.55 * x, -0.4, 0.62)), U((0.72 * x, -0.05, 0.62)), 0.1 * hr, M['hud2'], 'head')
        for i in range(3):  # kindfrans av mörka taggar
            tofs(f'kind_{s}{i}', U((0.85 * x, -0.15, -0.05 - i * 0.2)), U((1.12 * x, 0.15, -0.1 - i * 0.24)), U((1.38 * x, 0.55, -0.2 - i * 0.28)), 0.13 * hr, M['har'], 'head', flat=0.3)
    # ryggkam: mörka basaltfenor med glödande inre låga, från nacken till svansen, svepta bakåt
    kam = [(V((0, -0.62, 0.84)), 'neck', 0.75), (V((0, -0.42, 0.8)), 'chest', 1.0), (V((0, -0.18, 0.79)), 'chest', 1.15), (V((0, 0.06, 0.77)), 'spine', 1.1),
           (V((0, 0.3, 0.73)), 'hips', 1.0), (V((0, 0.54, 0.68)), 'hips', 0.85), (V((0, 0.78, 0.6)), 'tail1', 0.7), (V((0, 0.98, 0.5)), 'tail1', 0.56),
           (V((0, 1.18, 0.44)), 'tail2', 0.44), (V((0, 1.34, 0.43)), 'tail3', 0.34)]
    finpts = [(-0.12, 0), (0.13, 0), (0.12, 0.1), (0.17, 0.2), (0.1, 0.16), (0.12, 0.3), (0.0, 0.18), (-0.06, 0.1)]
    for i, (p, b, L) in enumerate(kam):
        fena(f'kam{i}', [(x * L, z * L) for x, z in finpts], 0.035, p - V((0, 0, 0.03)), (0, 0, 90), M['har'], M['glod'], b, inre=0.62, lyft=0.02 * L)
    # vassa sköldfjäll i två rader längs ryggen
    for s, x in (('l', 1), ('r', -1)):
        for j, (y, z, b) in enumerate(((-0.5, 0.76, 'chest'), (-0.26, 0.75, 'chest'), (-0.02, 0.74, 'spine'), (0.22, 0.71, 'spine'), (0.46, 0.66, 'hips'))):
            put(cone(f'skold_{s}{j}', 0.07, 0, 0.1, (0.16 * x, y, z), M['har'], rot=(-25, 30 * x, 0), seg=5), b)
    # glödande lavasprickor i fjällen längs flankerna, på låren och svansen
    rnd = random.Random(3)
    for s, x in (('l', 1), ('r', -1)):
        for j, (p0, b) in enumerate(((V((0.27, -0.44, 0.66)), 'chest'), (V((0.28, -0.2, 0.64)), 'chest'), (V((0.27, 0.06, 0.64)), 'spine'), (V((0.25, 0.3, 0.62)), 'hips'),
                                     (V((0.13, 0.9, 0.48)), 'tail1'), (V((0.33, 0.42, 0.52)), 'thigh_' + s), (V((0.34, -0.33, 0.52)), 'upperarm_' + s))):
            p0 = V((p0.x * x, p0.y, p0.z))
            pts = [p0]
            for q in range(3):
                pts.append(pts[-1] + V((0.012 * x, rnd.uniform(-0.07, 0.07), -0.06)))
            put(strand(f'spricka_{s}{j}', pts, [0.011, 0.015, 0.012, 0.0], M['glod'], flat=1.0, nsec=5), b)
            gren = pts[1]
            put(strand(f'gren_{s}{j}', [gren, gren + V((0.008 * x, rnd.choice((-1, 1)) * 0.06, -0.02))], [0.009, 0.0], M['glod'], flat=1.0, nsec=5), b)
    for s, x in (('l', 1), ('r', -1)):
        tass(s, f'hand_{s}', JJ[f'pa_{s}'], 0.08)
        tass(s, f'foot_{s}', JJ[f'rp_{s}'], 0.085)
        put(cone(f'armbage_{s}', 0.05, 0, 0.12, tuple(JJ[f'el_{s}'] + V((0.05 * x, 0.04, 0.02))), M['har'], rot=qrot(V((0.6 * x, 0.6, 0.4))), seg=6), f'forearm_{s}')
        put(cone(f'knatagg_{s}', 0.05, 0, 0.12, tuple(JJ[f'kn_{s}'] + V((0.05 * x, 0.04, 0.03))), M['har'], rot=qrot(V((0.6 * x, 0.6, 0.4))), seg=6), f'shin_{s}')
    # svansspetsen brinner
    flamma('svanseld', JJ['t3'] + V((0, 0.02, 0.0)), (0, 0.45, 1), 0.5, 0.08, 'tail3')

    ready = {'neck': (8, 0, 0), 'head': (-4, 0, 0), 'jaw': (6, 0, 0), 'tail1': (-4, 0, 0), 'tail2': (4, 0, 0), 'hips.w': (0, 0, -0.02), 'eld.scl': (0.01, 0.01, 0.01)}
    k = gor(ready)
    R0 = fot(ready)
    A = {}
    A['idle'] = {0: R0, 24: fot(k(chest=(-2, 0, 0), neck=(11, 0, 0), head=(-7, 0, 0), jaw=(12, 0, 0), tail1=(-4, 0, 10), tail2=(4, 0, 14), tail3=(0, 0, 10), hips__w=(0, 0, -0.035))), 48: R0}
    A['attack'] = {0: R0,
                   10: fot(k(hips__w=(0, 0.12, -0.1), chest=(4, 0, 0), neck=(20, 0, 0), head=(-24, 0, 0), jaw=(16, 0, 0), tail1=(-14, 0, 0))),
                   14: fot(k(hips__w=(0, -0.2, 0.0), neck=(-4, 0, 0), head=(-6, 0, 0), jaw=(40, 0, 0), tail1=(5, 0, -10)), {'upperarm_l': (0, -0.18, 0.06), 'upperarm_r': (0, -0.18, 0.06)}),
                   16: fot(k(hips__w=(0, -0.4, 0.02), neck=(-8, 0, 0), head=(2, 0, 0), jaw=(34, 0, 0), tail1=(10, 0, -14)), {'upperarm_l': (0, -0.34, 0.04), 'upperarm_r': (0, -0.34, 0.04)}),
                   18: fot(k(hips__w=(0, -0.42, 0.02), neck=(-8, 0, 0), head=(8, 0, 0), jaw=(0, 0, 0), tail1=(10, 0, -10)), {'upperarm_l': (0, -0.36, 0.0), 'upperarm_r': (0, -0.36, 0.0)}),
                   23: fot(k(hips__w=(0, -0.38, 0.02), neck=(-6, 0, -10), head=(10, 0, -16), jaw=(2, 0, 0), tail1=(6, 0, 10)), {'upperarm_l': (0, -0.36, 0), 'upperarm_r': (0, -0.36, 0)}),
                   28: fot(k(hips__w=(0, -0.14, 0)), {'upperarm_l': (0, -0.12, 0), 'upperarm_r': (0, -0.12, 0)}),
                   36: R0}
    A['attack2'] = {0: R0,
                    9: fot(k(hips__w=(0, 0.1, 0.04), chest=(-8, 0, 0), neck=(-22, 0, 0), head=(-18, 0, 0), jaw=(30, 0, 0), tail1=(-20, 0, 0))),
                    14: fot(k(hips__w=(0, -0.1, -0.04), chest=(2, 0, 0), neck=(8, 0, 0), head=(4, 0, 0), jaw=(42, 0, 0), eld__scl=(0.6, 0.5, 0.6))),
                    17: fot(k(hips__w=(0, -0.14, -0.06), chest=(3, 0, 0), neck=(10, 0, 0), head=(6, 0, 0), jaw=(44, 0, 0), eld__scl=(1.0, 1.0, 1.0))),
                    24: fot(k(hips__w=(0, -0.12, -0.05), chest=(3, 0, 0), neck=(9, 0, -6), head=(5, 0, -8), jaw=(40, 0, 0), eld__scl=(1.05, 1.15, 1.05))),
                    29: fot(k(hips__w=(0, -0.06, -0.03), neck=(8, 0, 0), jaw=(20, 0, 0), eld__scl=(0.2, 0.3, 0.2))),
                    36: R0}
    A['hit'] = {0: R0, 3: fot(k(hips__w=(0, 0.14, 0.02), neck=(-14, 0, 0), head=(-16, 0, 8), jaw=(24, 0, 0), tail1=(-20, 0, 12))),
                8: fot(k(hips__w=(0, 0.07, 0), neck=(-4, 0, 0), head=(-10, 0, 4))), 16: R0}
    # döden: sjunker ihop platt på buken med benen utspärrade, huvudet i marken och svansen slapp
    A['dod'] = {0: R0, 5: fot(k(hips__w=(0, 0.1, 0.04), neck=(-20, 0, 0), head=(-14, 0, 0), jaw=(28, 0, 0), tail1=(-20, 0, 0))),
                14: fot(k(hips__w=(0, 0.08, -0.2), hips=(0, 8, 0), neck=(10, 0, 0), head=(6, 0, 0), jaw=(20, 0, 0), tail1=(4, 0, 0), tail2=(4, 0, 6)),
                        {'upperarm_l': (0.1, 0, 0), 'upperarm_r': (-0.1, 0, 0), 'thigh_l': (0.1, 0, 0), 'thigh_r': (-0.1, 0, 0)}),
                22: fot(k(hips__w=(0, 0.08, -0.34), hips=(0, 12, 0), neck=(22, 0, 6), head=(14, 0, 10), jaw=(28, 0, 0), tail1=(10, 0, 0), tail2=(6, 0, 10), tail3=(0, 0, 14)),
                        {'upperarm_l': (0.2, 0, 0.02), 'upperarm_r': (-0.2, 0, 0.02), 'thigh_l': (0.2, 0, 0.02), 'thigh_r': (-0.2, 0, 0.02)}),
                36: fot(k(hips__w=(0, 0.08, -0.36), hips=(0, 12, 0), neck=(24, 0, 6), head=(15, 0, 10), jaw=(30, 0, 0), tail1=(10, 0, 0), tail2=(6, 0, 10), tail3=(0, 0, 14)),
                        {'upperarm_l': (0.22, 0, 0.02), 'upperarm_r': (-0.22, 0, 0.02), 'thigh_l': (0.22, 0, 0.02), 'thigh_r': (-0.22, 0, 0.02)})}

# =====================================================================================
elif NAMN == 'golem':
    SKALA = 0.94  # 1,35 × törnlingen
    J = dict(pelvis=(0, 0.05, 1.0), spine=(0, 0.02, 1.26), chest=(0, -0.02, 1.55), neck=(0, -0.14, 1.8), headb=(0, -0.2, 1.9),
             sh=(0.5, 0.0, 1.7), el=(0.68, 0.06, 1.28), wr=(0.72, -0.06, 0.88), ha=(0.72, -0.1, 0.68),
             hip=(0.26, 0.05, 0.96), kn=(0.32, -0.08, 0.55), an=(0.34, 0.04, 0.14), to=(0.34, -0.24, 0.05))
    RAD = dict(pelvis=(0.17, 0.14), spine=(0.18, 0.15), chest=(0.22, 0.18), neck=(0.11, 0.11), headb=(0.1, 0.1), sh=0.09, el=0.075, wr=0.065, ha=0.06,
               hip=0.1, kn=0.08, an=0.06, to=0.05)
    hr = 0.25
    hc = V((0, -0.3, 2.0))
    U = lambda p: hc + V(p) * hr
    # inuti är golemen smält lava: den glödande kroppen syns i fogarna mellan basaltblocken
    JJ = tvabent(J, RAD, ((0, -0.2, 1.9), (0, -0.28, 2.25)), M['glodm'])
    S = M['hud']
    # huvudet: kantigt block med masken, pannkam och små pelare som krona
    def kloss(v):
        return V(tuple(math.copysign(abs(c) ** 0.55, c) for c in v))
    put(form('huvud', hc, hr, lambda v: (lambda q: V((q.x * 1.0, q.y * 0.82, q.z * 0.92)))(kloss(v)), M['ansikte'], seg=28, rings=18, front=lambda c: c.y < -0.15, smooth=False), 'head')
    put(sten('pannkam', (0.2, 0.07, 0.05), tuple(U((0, -0.74, 0.82))), M['har'], rot=(14, 0, 0), brus=0.06), 'head')
    for i, (x, h, lut) in enumerate(((-0.55, 0.32, -20), (-0.2, 0.42, -8), (0.2, 0.42, 8), (0.55, 0.32, 20))):
        put(pelare(f'krona{i}', 0.06, h * hr * 1.6, U((x, 0.1, 0.75)), (math.sin(R(lut)), 0.35, 1), S, M['har']), 'head')
    put(sten('kake', (0.2, 0.16, 0.07), tuple(U((0, -0.2, -0.98))), M['hud2'], brus=0.08), 'head')
    # bålen: bröstblock, bröstplattor med lavasprickor, glödande kärna, mage och höftblock
    put(sten('brost', (0.5, 0.34, 0.36), (0, 0.04, 1.6), S, sub=1, brus=0.12, platt=0.15), 'chest')
    for x in (1, -1):
        put(sten(f'brostplatta{x}', (0.27, 0.16, 0.25), (0.22 * x, -0.24, 1.6), M['har'], rot=(0, 0, -8 * x), brus=0.08), 'chest')
        put(strand(f'brostspricka{x}', [V((0.08 * x, -0.39, 1.74)), V((0.16 * x, -0.4, 1.62)), V((0.12 * x, -0.41, 1.52)), V((0.22 * x, -0.38, 1.42))], [0.016, 0.02, 0.016, 0.0], M['glod'], flat=1.0, nsec=5), 'chest')
    put(sphere('karna', 0.1, (0, -0.36, 1.56), M['glod2'], seg=12, rings=8), 'chest')
    put(torus('karnring', 0.11, 0.025, (0, -0.37, 1.56), M['hud2'], rot=(90, 0, 0), rseg=5, seg=10), 'chest')
    put(sten('mage', (0.36, 0.26, 0.18), (0, -0.04, 1.27), M['hud2'], brus=0.1), 'spine')
    put(sten('mage2', (0.26, 0.12, 0.1), (0, -0.24, 1.3), S, brus=0.1), 'spine')
    put(sten('hoft', (0.42, 0.3, 0.2), (0, 0.06, 1.0), S, brus=0.1), 'hips')
    for x in (1, -1):
        put(sten(f'hoftplatta{x}', (0.18, 0.2, 0.16), (0.3 * x, -0.02, 0.92), M['har'], rot=(0, 20 * x, 0), brus=0.1), 'hips')
    # basaltpelare som växer ur ryggen och skuldrorna, glödande fogar mellan dem
    for i, (x, y, z, h, lut) in enumerate(((0.0, 0.26, 1.66, 0.36, (0, 1.3, 1)), (0.17, 0.25, 1.62, 0.27, (0.35, 1.4, 1)), (-0.17, 0.25, 1.62, 0.3, (-0.35, 1.4, 1)),
                                            (0.08, 0.32, 1.44, 0.22, (0.15, 1.9, 1)), (-0.09, 0.32, 1.44, 0.2, (-0.2, 1.9, 1)), (0.3, 0.2, 1.52, 0.17, (0.8, 1.3, 1)),
                                            (-0.3, 0.2, 1.52, 0.19, (-0.8, 1.3, 1)))):
        put(pelare(f'ryggpelare{i}', 0.1 + 0.015 * (i % 2), h, (x, y, z), lut, S if i % 3 else M['hud2'], M['har'], twist=i * 13), 'chest')
    for s, x in (('l', 1), ('r', -1)):
        sh, el, wr, ha = JJ[f'sh_{s}'], JJ[f'el_{s}'], JJ[f'wr_{s}'], JJ[f'ha_{s}']
        put(sten(f'axel_{s}', (0.3, 0.27, 0.2), tuple(sh + V((0.06 * x, 0.0, 0.08))), S, rot=(0, 18 * x, 0), sub=1, brus=0.16, platt=0.2), f'shoulder_{s}')
        for j, (dx, dy, h) in enumerate(((0.0, 0.05, 0.3), (0.1, -0.08, 0.2), (-0.08, 0.14, 0.24))):
            put(pelare(f'axelpelare_{s}{j}', 0.08, h, sh + V(((0.1 + dx) * x, dy, 0.22)), ((0.35 + dx) * x, 0.25, 1), M['hud2'] if j else S, M['har'], twist=j * 20), f'shoulder_{s}')
        put(sten(f'overarm_{s}', (0.15, 0.15, 0.24), tuple(sh.lerp(el, 0.55)), M['har'], rot=langs(sh, el), brus=0.1), f'upperarm_{s}')
        put(sten(f'underarm_{s}', (0.21, 0.21, 0.27), tuple(el.lerp(wr, 0.5)), S, rot=langs(el, wr), sub=1, brus=0.14, platt=0.2), f'forearm_{s}')
        for j in range(3):  # pelare längs underarmen
            a = j * 2.1 + 0.5
            o = V((math.cos(a) * 0.15, math.sin(a) * 0.15, 0))
            put(pelare(f'armpelare_{s}{j}', 0.05, 0.34, el + V((o.x * x, o.y, -0.06)), wr - el + V((o.x * 0.4 * x, o.y * 0.4, 0)), M['hud2'], M['har'], twist=j * 17), f'forearm_{s}')
        put(sten(f'nave_{s}', (0.2, 0.22, 0.2), tuple(ha + V((0, -0.02, 0.02))), M['har'], sub=1, brus=0.12, platt=0.15), f'hand_{s}')
        for j in range(4):
            put(sten(f'knoge_{s}{j}', (0.055, 0.06, 0.05), tuple(ha + V(((j - 1.5) * 0.085 * x, -0.17, -0.05))), M['hud2'], brus=0.1, seed=j), f'hand_{s}')
        hp, kn, an, to = JJ[f'hip_{s}'], JJ[f'kn_{s}'], JJ[f'an_{s}'], JJ[f'to_{s}']
        put(sten(f'lar_{s}', (0.19, 0.19, 0.24), tuple(hp.lerp(kn, 0.5)), M['har'], rot=langs(hp, kn), brus=0.1), f'thigh_{s}')
        put(sten(f'kna_{s}', (0.12, 0.1, 0.1), tuple(kn + V((0, -0.12, 0.02))), M['hud2'], brus=0.1), f'shin_{s}')
        put(sten(f'ben_{s}', (0.2, 0.21, 0.27), tuple(kn.lerp(an, 0.5)), S, rot=langs(kn, an), sub=1, brus=0.14, platt=0.2), f'shin_{s}')
        put(sten(f'fot_{s}', (0.2, 0.28, 0.11), tuple(an.lerp(to, 0.45) + V((0, 0, 0.0))), M['hud2'], platt=0.35, brus=0.08), f'foot_{s}')
        for j in range(3):
            put(sten(f'ta_{s}{j}', (0.06, 0.07, 0.06), tuple(to + V(((j - 1) * 0.09, -0.06, 0.0))), M['har'], brus=0.1, seed=j), f'foot_{s}')

    ready = {'hips.w': (0, 0, -0.04), 'spine': (6, 0, 0), 'chest': (8, 0, 0), 'neck': (-6, 0, 0), 'head': (-8, 0, 0),
             'upperarm_l': (-10, 0, 6), 'upperarm_r': (-10, 0, -6), 'forearm_l': (-18, 0, 0), 'forearm_r': (-18, 0, 0)}
    k = gor(ready)
    R0 = fot(ready)
    A = {}
    A['idle'] = {0: R0, 24: fot(k(hips__w=(0, 0, -0.07), spine=(7, 0, 0), chest=(5, 0, 0), head=(-12, 0, 4), shoulder_l=(0, 0, 4), shoulder_r=(0, 0, -4),
                                  upperarm_l=(-8, 0, 8), upperarm_r=(-8, 0, -8))), 48: R0}
    upp = dict(upperarm_l=(-165, 0, -8), upperarm_r=(-165, 0, 8), forearm_l=(-30, 0, 0), forearm_r=(-30, 0, 0), hand_l=(-20, 0, 0), hand_r=(-20, 0, 0))
    A['attack'] = {0: R0,
                   11: fot(k(hips__w=(0, 0.08, 0.0), spine=(-6, 0, 0), chest=(-14, 0, 0), head=(-14, 0, 0), **upp)),
                   14: fot(k(hips__w=(0, 0.0, -0.08), spine=(6, 0, 0), chest=(8, 0, 0), head=(-10, 0, 0), upperarm_l=(-125, 0, -8), upperarm_r=(-125, 0, 8), forearm_l=(-24, 0, 0), forearm_r=(-24, 0, 0))),
                   17: fot(k(hips__w=(0, -0.14, -0.36), spine=(20, 0, 0), chest=(26, 0, 0), head=(-34, 0, 0), upperarm_l=(-92, 0, -10), upperarm_r=(-92, 0, 10), forearm_l=(-6, 0, 0), forearm_r=(-6, 0, 0), hand_l=(-10, 0, 0), hand_r=(-10, 0, 0))),
                   23: fot(k(hips__w=(0, -0.14, -0.37), spine=(20, 0, 0), chest=(26, 0, 0), head=(-32, 0, 0), upperarm_l=(-90, 0, -10), upperarm_r=(-90, 0, 10), forearm_l=(-6, 0, 0), forearm_r=(-6, 0, 0), hand_l=(-10, 0, 0), hand_r=(-10, 0, 0))),
                   30: fot(k(hips__w=(0, -0.05, -0.14), spine=(12, 0, 0), chest=(14, 0, 0), head=(-14, 0, 0), upperarm_l=(-40, 0, 0), upperarm_r=(-40, 0, 0))),
                   38: R0}
    A['attack2'] = {0: R0,
                    10: fot(k(hips__w=(0, 0.06, -0.06), spine=(0, 0, 12), chest=(-4, 0, 16), upperarm_r=(10, 0, -20), forearm_r=(-90, 0, 0), upperarm_l=(-30, 0, 10))),
                    15: fot(k(hips__w=(0, -0.16, -0.08), spine=(8, 0, -10), chest=(12, 0, -16), upperarm_r=(-82, 0, 4), forearm_r=(-6, 0, 0), upperarm_l=(10, 0, 10))),
                    18: fot(k(hips__w=(0, -0.2, -0.08), spine=(9, 0, -12), chest=(14, 0, -18), upperarm_r=(-86, 0, 6), forearm_r=(-2, 0, 0), upperarm_l=(14, 0, 10))),
                    26: fot(k(hips__w=(0, -0.1, -0.06), spine=(6, 0, -4), chest=(8, 0, -6), upperarm_r=(-40, 0, 0), forearm_r=(-30, 0, 0))),
                    40: R0}
    A['hit'] = {0: R0, 3: fot(k(hips__w=(0, 0.1, -0.02), spine=(-4, 0, 0), chest=(-12, 0, 6), head=(-22, 0, 10), upperarm_l=(14, 0, 18), upperarm_r=(14, 0, -18))),
                8: fot(k(hips__w=(0, 0.05, -0.04), chest=(0, 0, 2), head=(-12, 0, 4))), 16: R0}
    fall = dict(upperarm_l=(-150, 0, -20), upperarm_r=(-150, 0, 20), forearm_l=(-10, 0, 0), forearm_r=(-10, 0, 0), thigh_l=(-10, 0, 0), thigh_r=(-14, 0, 0), shin_l=(20, 0, 0), shin_r=(25, 0, 0))
    A['dod'] = {0: R0, 6: fot(k(hips__w=(0, 0.1, -0.02), chest=(-14, 0, 0), head=(-24, 0, 0), upperarm_l=(10, 0, 20), upperarm_r=(10, 0, -20))),
                14: fot(k(hips__w=(0, -0.05, -0.42), spine=(16, 0, 0), chest=(20, 0, 0), head=(10, 0, 0), upperarm_l=(-20, 0, 8), upperarm_r=(-20, 0, -8))),
                22: varld(k(hips__w=(0, -0.55, -0.72), hips=(78, 0, 0), spine=(4, 0, 0), chest=(4, 0, 0), head=(-20, 0, 0), **fall)),
                38: varld(k(hips__w=(0, -0.58, -0.76), hips=(82, 0, 0), spine=(4, 0, 0), chest=(4, 0, 0), head=(-22, 0, 0), **fall))}

# =====================================================================================
elif NAMN == 'imp':
    J = dict(pelvis=(0, 0.02, 0.6), spine=(0, 0.0, 0.73), chest=(0, -0.02, 0.88), neck=(0, -0.04, 0.99), headb=(0, -0.05, 1.03),
             sh=(0.15, 0.0, 0.94), el=(0.27, 0.05, 0.77), wr=(0.33, -0.03, 0.59), ha=(0.35, -0.07, 0.49),
             hip=(0.09, 0.02, 0.58), kn=(0.14, -0.12, 0.38), an=(0.15, 0.08, 0.15), to=(0.15, -0.1, 0.03))
    RAD = dict(pelvis=(0.14, 0.12), spine=(0.13, 0.11), chest=(0.17, 0.13), neck=(0.06, 0.06), headb=(0.06, 0.06), sh=0.07, el=0.05, wr=0.045, ha=0.04,
               hip=0.085, kn=0.06, an=0.04, to=0.034)
    hr = 0.215
    hc = V((0, -0.08, 1.24))
    U = lambda p: hc + V(p) * hr
    vrot = V((0.07, 0.14, 0.96))
    JJ = tvabent(J, RAD, ((0, -0.05, 1.03), (0, -0.08, 1.4)), M['hud'],
                 [('wing_l', vrot, V((0.42, 0.32, 1.3)), 'chest'), ('wing_r', V((-vrot.x, vrot.y, vrot.z)), V((-0.42, 0.32, 1.3)), 'chest'),
                  ('tail1', V((0, 0.1, 0.58)), V((0, 0.32, 0.44)), 'hips'), ('tail2', V((0, 0.32, 0.44)), V((0, 0.55, 0.38)), 'tail1'),
                  ('tail3', V((0, 0.55, 0.38)), V((0, 0.72, 0.5)), 'tail2'), ('eldklot', V((-0.36, -0.12, 0.52)), V((-0.36, -0.12, 0.62)), None)])
    # huvudet: stort animehuvud med spetsig haka, långa spetsiga öron och böjda horn
    def skalle(v):
        x, y, z = v
        if z < 0:
            t = -z
            z = z * 1.06
            x = x * (1 - 0.26 * t ** 1.6)
            y = y * (1 - 0.16 * t ** 1.6) - 0.06 * t ** 2
        if y < 0:
            y *= 0.88
        return V((x * 0.96, y * 0.96, z))
    put(form('huvud', hc, hr, skalle, M['ansikte'], seg=36, rings=24, front=lambda c: c.y < 0.2), 'head')
    for s, x in (('l', 1), ('r', -1)):
        o = cone(f'ora_{s}', 0.26 * hr, 0.0, 1.2 * hr, tuple(U((1.15 * x, 0.12, 0.05))), M['hud'], seg=8, scale=(1, 0.38, 1))
        o.rotation_euler = (R(-20), R(70 * x), 0)
        put(o, 'head')
        o2 = cone(f'orainne_{s}', 0.17 * hr, 0.0, 0.85 * hr, tuple(U((1.1 * x, 0.06, 0.05))), M['hud2'], seg=8, scale=(1, 0.3, 1))
        o2.rotation_euler = (R(-20), R(70 * x), 0)
        put(o2, 'head')
        horn(f'horn_{s}', U((0.45 * x, -0.15, 0.75)), U((0.95 * x, 0.0, 1.3)), U((0.75 * x, 0.45, 1.85)), 0.27 * hr, M['horn'], 'head', n=10)
        for j in range(3):  # ringar på hornen
            p0 = curve(U((0.45 * x, -0.15, 0.75)), U((0.95 * x, 0.0, 1.3)), U((0.75 * x, 0.45, 1.85)), 10)
            q = p0[1 + j * 2]
            put(torus(f'hornring_{s}{j}', 0.27 * hr * (1 - (1 + j * 2) / 9) ** 0.9, 0.03 * hr, tuple(q), M['har'], rot=qrot(p0[2 + j * 2] - p0[j * 2]), rseg=5, seg=12), 'head')
    for i in range(5):  # tofs av mörkt hår mellan hornen
        u_ = (i - 2) * 0.18
        tofs(f'lugg{i}', U((u_, -0.4, 0.85)), U((u_ * 1.3, -0.55, 1.05)), U((u_ * 1.6, -0.15, 1.25 - abs(u_) * 0.3)), 0.11, M['har'], 'head', flat=0.35)
    # kroppen: ljus buk, mörka handleder med klor, getben med klövar
    for s, x in (('l', 1), ('r', -1)):
        sh, el, wr, ha = JJ[f'sh_{s}'], JJ[f'el_{s}'], JJ[f'wr_{s}'], JJ[f'ha_{s}']
        put(torus(f'armband_{s}', 0.042, 0.012, tuple(el.lerp(wr, 0.75)), M['trim'] if 'trim' in M else M['har'], rot=langs(el, wr), rseg=5, seg=12), f'forearm_{s}')
        put(sphere(f'hand_{s}', 0.045, tuple(ha + V((0, -0.01, 0))), M['hud'], seg=10, rings=7, scale=(0.9, 1.0, 1.2)), f'hand_{s}')
        for j in range(3):
            fp = ha + V(((j - 1) * 0.025 * x, -0.03, -0.04))
            put(cone(f'klo_{s}{j}', 0.012, 0, 0.07, tuple(fp + V((0, -0.01, -0.03))), M['klo'], rot=(160, 0, 0), seg=5), f'hand_{s}')
        put(cone(f'axeltagg_{s}', 0.03, 0, 0.09, tuple(sh + V((0.03 * x, 0.02, 0.05))), M['horn'], rot=qrot(V((0.6 * x, 0.2, 1))), seg=6), f'shoulder_{s}')
        hp, kn, an, to = JJ[f'hip_{s}'], JJ[f'kn_{s}'], JJ[f'an_{s}'], JJ[f'to_{s}']
        for j in range(3):  # mörk raggig päls på låren (getben)
            q = hp.lerp(kn, 0.3 + j * 0.25)
            tofs(f'lar_{s}{j}', q + V((0.05 * x, -0.02, 0)), q + V((0.08 * x, 0.04, -0.05)), q + V((0.07 * x, 0.1, -0.14)), 0.04, M['har'], f'thigh_{s}', flat=0.4)
        put(sphere(f'klov_{s}', 0.045, tuple(to + V((0, -0.01, 0.0))), M['klo'], scale=(0.9, 1.3, 0.6), seg=10, rings=6), f'foot_{s}')
        put(torus(f'klovkant_{s}', 0.038, 0.012, tuple(an.lerp(to, 0.7) + V((0, 0, 0.02))), M['har'], rot=langs(an, to), rseg=5, seg=12), f'foot_{s}')
    put(torus('balte', 0.12, 0.016, (0, 0.02, 0.62), M['har'], scale=(1.0, 0.85, 1), rseg=5, seg=20), 'hips')
    for i, x in enumerate((-0.07, 0.0, 0.07)):  # trasigt höftskynke
        put(outline(f'skynke{i}', [(-0.04, 0), (0.04, 0), (0.03, -0.13 - (i % 2) * 0.04), (0.0, -0.17 - (i % 2) * 0.04), (-0.03, -0.12)], 0.012, (x, -0.1, 0.6), M['har'], rot=(-8, 0, 0)), 'hips')
    # fladdermusvingar: stelt membran på vingbenet, mörka vingben, glödande klo i toppen
    for s, x in (('l', 1), ('r', -1)):
        R0_ = V((vrot.x * x, vrot.y, vrot.z))
        T = V((0.56 * x, 0.36, 1.42))
        F = [V((0.74 * x, 0.42, 1.08)), V((0.62 * x, 0.4, 0.82)), V((0.38 * x, 0.3, 0.74))]
        kant = [T]
        for a_, b_ in zip([T] + F[:-1], F):
            mid = a_.lerp(b_, 0.5)
            kant.append(mid.lerp(T.lerp(R0_, 0.55), 0.22))
            kant.append(b_)
        kant.append(R0_ + V((0.03 * x, 0.02, -0.12)))
        bm = bmesh.new()
        c = bm.verts.new(R0_)
        vs = [bm.verts.new(p) for p in kant]
        for a_, b_ in zip(vs, vs[1:]):
            bm.faces.new((c, a_, b_))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        put(_obj(f'vinge_{s}', bm, M['vinge'], solid=0.012), f'wing_{s}')
        vben = [strand(f'vingarm_{s}', curve(R0_, R0_.lerp(T, 0.5) + V((0, 0, 0.1)), T, 6), [0.022, 0.02, 0.018, 0.016, 0.014, 0.01], M['har'], flat=1.0, nsec=6)]
        for j, f in enumerate(F):
            vben.append(strand(f'vingfinger_{s}{j}', curve(T, T.lerp(f, 0.5) + V((0.02 * x, 0, 0)), f, 5), [0.012, 0.011, 0.009, 0.006, 0.0], M['har'], flat=1.0, nsec=5))
        vben.append(cone(f'vingklo_{s}', 0.018, 0, 0.07, tuple(T + V((0.02 * x, 0, 0.04))), M['horn'], rot=qrot(V((0.3 * x, 0, 1))), seg=5))
        put(group(f'vingben_{s}', vben), f'wing_{s}')
    # svansen med spadformad glödande spets
    tp = [V((0, 0.1, 0.58)), V((0, 0.32, 0.44)), V((0, 0.55, 0.38)), V((0, 0.72, 0.5))]
    for i in range(3):
        put(strand(f'svans{i}', [tp[i], tp[i].lerp(tp[i + 1], 0.5) + V((0, 0, -0.02 if i < 2 else 0.02)), tp[i + 1]], [0.045 - i * 0.01, 0.04 - i * 0.01, 0.035 - i * 0.01], M['hud'], flat=1.0, nsec=8), f'tail{i + 1}')
        put(sphere(f'svansled{i}', 0.036 - i * 0.01, tuple(tp[i + 1]), M['hud'], seg=8, rings=6), f'tail{i + 1}')
    sp = fena('svansspade', [(-0.07, 0), (0.07, 0), (0.03, 0.06), (0.0, 0.16), (-0.03, 0.06)], 0.02, tp[3] + V((0, 0.0, 0.0)), (0, 0, 0), M['har'], M['glod'], 'tail3', inre=0.55, lyft=0.03)
    sp.rotation_euler = (R(-30), 0, R(90))
    # eldklotet: glödande kärna i lager av lågor, flyttas med benet eldklot (följer högra handen)
    kb = V((-0.36, -0.12, 0.52))
    put(sphere('klotkarna', 0.07, tuple(kb), M['glod2'], seg=14, rings=10), 'eldklot')
    put(sphere('klotskal', 0.095, tuple(kb), M['glodm'], seg=14, rings=10), 'eldklot')
    flamma('klotlaga', kb + V((0, 0, 0.02)), (0, 0.1, 1), 0.2, 0.08, 'eldklot', tungor=5)

    ARMB = ARM.data.bones

    def klot(pose, w=None, scl=None):
        """Lägger eldklotet ovanför högra handflatan (eller på världsförskjutningen w från vila)."""
        p = dict(pose)
        satt(varld(p))
        if w is None:
            ht = ARM.pose.bones['hand_r'].tail.copy()
            w = ht + V((0.0, -0.02, 0.1)) - ARMB['eldklot'].head_local
        p['eldklot.loc'] = tuple(ARMB['eldklot'].matrix_local.to_3x3().inverted() @ V(w))
        if scl is not None:
            p['eldklot.scl'] = (scl,) * 3
        return p

    ready = {'hips.w': (0, 0, -0.03), 'spine': (4, 0, 0), 'chest': (6, 0, 0), 'neck': (-4, 0, 0), 'head': (-6, 0, 4),
             'upperarm_r': (-12, 0, -48), 'forearm_r': (-80, 0, 0), 'hand_r': (-20, 0, 0), 'upperarm_l': (-8, 0, 18), 'forearm_l': (-30, 0, 0),
             'wing_l': (0, 0, 0), 'wing_r': (0, 0, 0), 'tail1': (-10, 0, 0), 'tail2': (10, 0, 0), 'tail3': (20, 0, 0)}
    k = gor(ready)
    R0 = klot(fot(ready))
    A = {}
    A['idle'] = {0: R0,
                 12: klot(fot(k(hips__w=(0, 0, 0.02), chest=(4, 0, 0), wing_l=(-25, 0, 10), wing_r=(-25, 0, -10), tail2=(10, 0, 18), tail3=(20, 0, 20), head=(-8, 0, 2)))),
                 24: klot(fot(k(hips__w=(0, 0, -0.06), chest=(8, 0, 0), wing_l=(15, 0, -8), wing_r=(15, 0, 8), tail2=(10, 0, -10), head=(-4, 0, 6)))),
                 36: klot(fot(k(hips__w=(0, 0, 0.0), wing_l=(-20, 0, 6), wing_r=(-20, 0, -6), tail2=(10, 0, -18), tail3=(20, 0, -20)))),
                 48: R0}
    # attack: kastar eldklotet; träffen vid bild 16 av 36
    kast = dict(upperarm_r=(-160, 0, -10), forearm_r=(-40, 0, 0), hand_r=(-30, 0, 0))
    A['attack'] = {0: R0,
                   8: klot(fot(k(hips__w=(0, 0.06, -0.02), spine=(-8, 0, -8), chest=(-12, 0, -14), head=(-10, 0, 0), wing_l=(-40, 0, 20), wing_r=(-40, 0, -20), upperarm_l=(-50, 0, 30), **kast))),
                   12: klot(fot(k(hips__w=(0, -0.08, 0.0), spine=(10, 0, 8), chest=(16, 0, 10), head=(-14, 0, 0), wing_l=(20, 0, -10), wing_r=(20, 0, 10), upperarm_r=(-95, 0, 6), forearm_r=(-8, 0, 0), hand_r=(0, 0, 0), upperarm_l=(10, 0, 20)))),
                   14: klot(fot(k(hips__w=(0, -0.1, -0.02), spine=(12, 0, 8), chest=(18, 0, 10), head=(-16, 0, 0), wing_l=(-25, 0, 25), wing_r=(-25, 0, -25), upperarm_r=(-80, 0, 8), forearm_r=(-4, 0, 0), upperarm_l=(14, 0, 20))), w=(0.33, -0.85, 0.55), scl=1.25),
                   16: klot(fot(k(hips__w=(0, -0.1, -0.02), spine=(12, 0, 8), chest=(18, 0, 10), head=(-16, 0, 0), wing_l=(-25, 0, 25), wing_r=(-25, 0, -25), upperarm_r=(-80, 0, 8), forearm_r=(-4, 0, 0), upperarm_l=(14, 0, 20))), w=(0.36, -1.2, 0.48), scl=1.4),
                   17: klot(fot(k(hips__w=(0, -0.1, -0.02), spine=(12, 0, 8), chest=(18, 0, 10), head=(-16, 0, 0), wing_l=(-25, 0, 25), wing_r=(-25, 0, -25), upperarm_r=(-80, 0, 8), forearm_r=(-4, 0, 0), upperarm_l=(14, 0, 20))), w=(0.36, -1.25, 0.48), scl=0.01),
                   24: klot(fot(k(hips__w=(0, -0.04, -0.02), spine=(6, 0, 2), chest=(8, 0, 2), wing_l=(-10, 0, 0), wing_r=(-10, 0, 0))), scl=0.01),
                   32: klot(fot(ready), scl=0.8),
                   36: R0}
    # attack2: hoppar fram och river med vänsterklon (träff vid bild 16)
    A['attack2'] = {0: R0,
                    8: klot(fot(k(hips__w=(0, 0.06, -0.1), spine=(-6, 0, 0), chest=(-6, 0, -10), upperarm_l=(-150, 0, 30), forearm_l=(-30, 0, 0), wing_l=(-40, 0, 20), wing_r=(-40, 0, -20)))),
                    13: klot(varld(k(hips__w=(0, -0.3, 0.25), spine=(14, 0, 0), chest=(14, 0, 10), upperarm_l=(-140, 0, 20), forearm_l=(-20, 0, 0), wing_l=(30, 0, -10), wing_r=(30, 0, 10),
                                      thigh_l=(-40, 0, 0), shin_l=(60, 0, 0), thigh_r=(-20, 0, 0), shin_r=(50, 0, 0)))),
                    16: klot(fot(k(hips__w=(0, -0.42, -0.06), spine=(18, 0, 0), chest=(20, 0, -12), upperarm_l=(-60, 0, -10), forearm_l=(-10, 0, 0), wing_l=(10, 0, 0), wing_r=(10, 0, 0)), {'thigh_l': (0, -0.4, 0), 'thigh_r': (0, -0.36, 0)})),
                    22: klot(fot(k(hips__w=(0, -0.4, -0.04), spine=(10, 0, 0), chest=(10, 0, -8), upperarm_l=(-20, 0, 0)), {'thigh_l': (0, -0.4, 0), 'thigh_r': (0, -0.36, 0)})),
                    36: R0}
    A['hit'] = {0: R0, 3: klot(fot(k(hips__w=(0, 0.1, 0.0), spine=(-8, 0, 0), chest=(-14, 0, 8), head=(-20, 0, 10), wing_l=(-50, 0, 20), wing_r=(-50, 0, -20), upperarm_l=(20, 0, 30)))),
                8: klot(fot(k(hips__w=(0, 0.05, -0.02), chest=(-4, 0, 2), head=(-10, 0, 4)))), 16: R0}
    platt = dict(wing_l=(40, 0, -30), wing_r=(40, 0, 30), upperarm_l=(-100, 0, 40), upperarm_r=(-100, 0, -40), forearm_l=(-20, 0, 0), forearm_r=(-20, 0, 0),
                 thigh_l=(-70, 0, 10), thigh_r=(-50, 0, -10), shin_l=(60, 0, 0), shin_r=(40, 0, 0), tail1=(30, 0, 0), tail2=(10, 0, 0))
    A['dod'] = {0: R0, 5: klot(fot(k(hips__w=(0, 0.08, 0.02), chest=(-16, 0, 0), head=(-24, 0, 0), wing_l=(-50, 0, 20), wing_r=(-50, 0, -20))), scl=0.8),
                14: klot(fot(k(hips__w=(0, 0.12, -0.3), spine=(-10, 0, 0), chest=(-14, 0, 0), head=(-20, 0, 0), wing_l=(-20, 0, 0), wing_r=(-20, 0, 0))), scl=0.3),
                22: klot(varld(k(hips__w=(0, 0.3, -0.52), hips=(-80, 0, 0), head=(10, 0, 20), **platt)), scl=0.01),
                36: klot(varld(k(hips__w=(0, 0.32, -0.53), hips=(-82, 0, 0), head=(12, 0, 22), **platt)), scl=0.01)}

# =====================================================================================
elif NAMN == 'wyvern':
    SKALA = 0.92
    # leder (en sida anges med x > 0); lutande tvåbent drake med lång hals, vingarna sitter i armarna
    C = dict(pelvis=V((0, 0.35, 1.55)), spine=V((0, 0.05, 1.8)), chest=V((0, -0.25, 2.1)), neck=V((0, -0.42, 2.38)), hals=V((0, -0.6, 2.75)), headb=V((0, -0.68, 3.02)),
             t0=V((0, 0.62, 1.5)), t1=V((0, 0.95, 1.3)), t2=V((0, 1.25, 1.02)), t3=V((0, 1.5, 0.74)), t4=V((0, 1.7, 0.52)))
    SI = dict(sh=(0.3, -0.2, 2.25), el=(0.7, 0.05, 2.82), wr=(0.95, 0.35, 3.22), ha=(1.25, 1.22, 2.78),
              hip=(0.3, 0.38, 1.48), kn=(0.42, -0.06, 1.04), an=(0.44, 0.44, 0.5), to=(0.44, 0.06, 0.08))
    JJ = dict(C)
    for n, p_ in SI.items():
        for s_, x in (('l', 1), ('r', -1)):
            JJ[f'{n}_{s_}'] = V((p_[0] * x, p_[1], p_[2]))
    RAD = dict(pelvis=(0.34, 0.3), spine=(0.37, 0.32), chest=(0.4, 0.35), neck=(0.24, 0.22), hals=(0.18, 0.17), headb=(0.15, 0.15),
               t0=0.24, t1=0.17, t2=0.12, t3=0.08, t4=0.04, sh=0.14, el=0.08, wr=0.06, ha=0.022, hip=0.29, kn=0.19, an=0.115, to=0.09)
    E = [('pelvis', 'spine'), ('spine', 'chest'), ('chest', 'neck'), ('neck', 'hals'), ('hals', 'headb'), ('pelvis', 't0'), ('t0', 't1'), ('t1', 't2'), ('t2', 't3'), ('t3', 't4')]
    for s_ in 'lr':
        E += [('chest', f'sh_{s_}'), (f'sh_{s_}', f'el_{s_}'), (f'el_{s_}', f'wr_{s_}'), (f'wr_{s_}', f'ha_{s_}'),
              ('pelvis', f'hip_{s_}'), (f'hip_{s_}', f'kn_{s_}'), (f'kn_{s_}', f'an_{s_}'), (f'an_{s_}', f'to_{s_}')]
    R2 = {n: (lambda r: r if isinstance(r, tuple) else (r, r))(RAD[n.split('_')[0]]) for n in JJ}
    KROPP = skin_body('kropp', {n: tuple(p_) for n, p_ in JJ.items()}, E, R2, 'pelvis', M['hud'])
    glesa(KROPP, 0.5)
    hr = 0.36
    hc = V((0, -0.88, 3.18))
    U = lambda p: hc + V(p) * hr
    B = [('hips', C['pelvis'], C['spine'], None), ('spine', C['spine'], C['chest'], 'hips'), ('chest', C['chest'], C['neck'], 'spine'),
         ('neck', C['neck'], C['hals'], 'chest'), ('neck2', C['hals'], C['headb'], 'neck'), ('head', C['headb'], U((0, -0.9, 0.2)), 'neck2'),
         ('jaw', U((0, -0.2, -0.5)), U((0, -1.6, -0.68)), 'head'), ('eld', U((0, -1.9, -0.42)), U((0, -3.0, -0.42)), 'head'),
         ('tail1', C['t0'], C['t1'], 'hips'), ('tail2', C['t1'], C['t2'], 'tail1'), ('tail3', C['t2'], C['t3'], 'tail2'), ('tail4', C['t3'], C['t4'], 'tail3')]
    for s_, x in (('l', 1), ('r', -1)):
        B += [(f'shoulder_{s_}', C['chest'] + V((0.08 * x, 0.0, 0.08)), JJ[f'sh_{s_}'], 'chest'),
              (f'upperarm_{s_}', JJ[f'sh_{s_}'], JJ[f'el_{s_}'], f'shoulder_{s_}'), (f'forearm_{s_}', JJ[f'el_{s_}'], JJ[f'wr_{s_}'], f'upperarm_{s_}'),
              (f'hand_{s_}', JJ[f'wr_{s_}'], JJ[f'ha_{s_}'], f'forearm_{s_}'),
              (f'thigh_{s_}', JJ[f'hip_{s_}'], JJ[f'kn_{s_}'], 'hips'), (f'shin_{s_}', JJ[f'kn_{s_}'], JJ[f'an_{s_}'], f'thigh_{s_}'),
              (f'foot_{s_}', JJ[f'an_{s_}'], JJ[f'to_{s_}'], f'shin_{s_}')]
        BEN.append((f'thigh_{s_}', f'shin_{s_}', f'foot_{s_}'))
    ARM = armatur('Wyvern', B)
    bind(KROPP, ARM)
    led = sorted([(JJ[n].y, JJ[n].z) for n in ('pelvis', 'spine', 'chest', 'neck', 'hals', 'headb', 't0', 't1', 't2', 't3', 't4')])

    def ryggz(y):
        for (y0, z0), (y1, z1) in zip(led, led[1:]):
            if y0 <= y <= y1:
                return z0 + (z1 - z0) * (y - y0) / (y1 - y0)
        return led[0][1] if y < led[0][0] else led[-1][1]
    karna = C['chest'] + V((0, -0.38, -0.12))
    tona(KROPP, [                 (M['har2'], lambda n, c: abs(c.x) < 0.22 and c.z > 1.2 and ((n.y < -0.5 and c.y < 0.3) or (c.z < ryggz(c.y) - 0.14 and c.y > 0.5))),
                 (M['hud2'], lambda n, c: abs(c.x) < 0.24 and c.z > ryggz(c.y) + 0.16)])

    # ---- huvudet: skalle och lång nos med ansiktsbilden, käke med tänder, horn och kindtaggar
    put(form('huvud', hc, hr, lambda v: V((v.x * 0.95, v.y * (0.85 if v.y < 0 else 1.05), v.z * 0.8)), M['ansikte']), 'head')
    put(form('nos', hc, hr, ell((0, -0.9, -0.26), (0.62, 0.98, 0.4)), M['ansikte'], front=lambda c: True), 'head')
    put(sphere('munhala', 0.42 * hr, tuple(U((0, -1.0, -0.5))), M['mun'], scale=(1.2, 2.0, 0.26), seg=16, rings=10), 'head')
    put(sphere('munglod', 0.36 * hr, tuple(U((0, -1.05, -0.5))), M['glodm'], scale=(1.15, 1.9, 0.2), seg=16, rings=10), 'head')
    kake = [sphere('kake', 0.46 * hr, tuple(U((0, -0.9, -0.64))), M['har2'], scale=(1.15, 1.95, 0.32), seg=16, rings=10)]
    kake.append(sphere('kakkant', 0.47 * hr, tuple(U((0, -0.84, -0.6))), M['hud'], scale=(1.17, 1.8, 0.22), seg=16, rings=10))
    kake.append(sphere('tunga', 0.22 * hr, tuple(U((0, -1.05, -0.56))), M['tunga'], scale=(1.0, 2.3, 0.3), seg=16, rings=10))
    for i, x in enumerate((-0.4, -0.24, -0.1, 0.1, 0.24, 0.4)):
        kake.append(cone(f'undertand{i}', 0.05 * hr, 0, 0.2 * hr, tuple(U((x, -1.7 + abs(x) * 0.8, -0.52))), M['ben'], seg=6))
    for i in range(3):  # skäggtaggar under hakan
        kake.append(cone(f'skagg{i}', 0.07 * hr, 0, 0.4 * hr, tuple(U(((i - 1) * 0.3, -0.7 + abs(i - 1) * 0.2, -0.92))), M['har'], rot=(200, 0, (i - 1) * 15), seg=6))
    put(group('kake', kake), 'jaw')
    for x in (-0.3, 0.3):
        put(cone(f'huggtand{x}', 0.07 * hr, 0, 0.34 * hr, tuple(U((x, -1.72, -0.6))), M['ben'], rot=(180, 0, 0), seg=6), 'head')
    flamma('tungeld', U((0, -1.15, -0.6)), (0, -0.7, 1), 0.4 * hr, 0.12 * hr, 'jaw', tungor=3)
    flamma('eldstrale', U((0, -1.9, -0.42)), (0, -1, 0.06), 1.5, 0.24, 'eld', tungor=7, sida=(0, 0, 1))
    for s_, x in (('l', 1), ('r', -1)):
        horn(f'horn_{s_}', U((0.4 * x, 0.1, 0.55)), U((0.75 * x, 0.75, 0.95)), U((0.7 * x, 1.6, 1.05)), 0.24 * hr, M['horn'], 'head', n=10)
        horn(f'horn2_{s_}', U((0.7 * x, 0.25, 0.2)), U((1.05 * x, 0.75, 0.25)), U((1.15 * x, 1.3, 0.05)), 0.15 * hr, M['horn'], 'head')
        horn(f'brynhorn_{s_}', U((0.3 * x, -0.55, 0.45)), U((0.55 * x, -0.4, 0.65)), U((0.75 * x, 0.0, 0.66)), 0.11 * hr, M['har'], 'head')
        for j in range(3):  # ringar på stora hornen
            pc = curve(U((0.4 * x, 0.1, 0.55)), U((0.75 * x, 0.75, 0.95)), U((0.7 * x, 1.6, 1.05)), 10)
            q = pc[1 + j * 2]
            put(torus(f'hornring_{s_}{j}', 0.24 * hr * (1 - (1 + j * 2) / 9) ** 0.9 + 0.005, 0.022 * hr, tuple(q), M['trim'], rot=qrot(pc[2 + j * 2] - pc[j * 2]), rseg=5, seg=12), 'head')
        for i in range(3):  # kindfrans av mörka taggar
            tofs(f'kind_{s_}{i}', U((0.85 * x, -0.1, -0.05 - i * 0.22)), U((1.15 * x, 0.2, -0.1 - i * 0.26)), U((1.45 * x, 0.6, -0.22 - i * 0.3)), 0.13 * hr, M['har'], 'head', flat=0.3)
    # ---- ryggtaggar från nacken till svansspetsen (mörka med glödande spets), glödande bröst och bukplattor
    rygg = [(U((0, 0.6, 0.62)), 'head', 0.16), (C['neck'].lerp(C['hals'], 0.2) + V((0, 0.18, 0.12)), 'neck', 0.2), (C['neck'].lerp(C['hals'], 0.75) + V((0, 0.16, 0.1)), 'neck', 0.2),
            (C['hals'].lerp(C['headb'], 0.5) + V((0, 0.15, 0.06)), 'neck2', 0.16), (C['chest'] + V((0, 0.3, 0.3)), 'chest', 0.28), (C['spine'] + V((0, 0.3, 0.32)), 'spine', 0.3),
            (C['spine'].lerp(C['pelvis'], 0.6) + V((0, 0.26, 0.3)), 'hips', 0.26), (C['t0'] + V((0, 0.05, 0.22)), 'tail1', 0.22), (C['t1'] + V((0, 0.0, 0.16)), 'tail2', 0.18),
            (C['t2'] + V((0, 0.0, 0.12)), 'tail3', 0.14), (C['t3'] + V((0, 0.0, 0.08)), 'tail4', 0.1)]
    for i, (p_, b, L) in enumerate(rygg):
        dirv = V((0, 0.55, 1)).normalized()
        put(cone(f'ryggtagg{i}', L * 0.32, 0, L, tuple(p_ + dirv * L * 0.35), M['har'], rot=qrot(dirv), seg=6), b)
        put(cone(f'ryggglod{i}', L * 0.12, 0, L * 0.3, tuple(p_ + dirv * L * 0.78), M['glod'], rot=qrot(dirv), seg=5), b)
    from mathutils.bvhtree import BVHTree
    yta = BVHTree.FromObject(KROPP, bpy.context.evaluated_depsgraph_get())

    def pa_ytan(x, z, ut=0.012):
        hit = yta.ray_cast(V((x, -3.0, z)), V((0, 1, 0)))
        return hit[0] + hit[1] * ut if hit[0] else V((x, karna.y, z))
    for i in range(4):  # glödande revben över bröstet, följer huden
        z0 = karna.z + 0.27 - i * 0.16
        w_ = 0.2 - abs(i - 1.2) * 0.03
        pts = [pa_ytan(t * w_, z0 - abs(t) * 0.07) for t in (-1, -0.6, -0.2, 0.2, 0.6, 1)]
        put(strand(f'brostrevben{i}', pts, [0.0, 0.026, 0.032, 0.032, 0.026, 0.0], M['glod2'] if i in (1, 2) else M['glod'], flat=0.5, nsec=5), 'chest' if i < 2 else 'spine')
    put(strand('brostsom', [pa_ytan(0, karna.z + 0.36), pa_ytan(0, karna.z + 0.1), pa_ytan(0, karna.z - 0.15), pa_ytan(0, karna.z - 0.36)], [0.0, 0.03, 0.03, 0.0], M['glod2'], flat=0.5, nsec=5), 'chest')
    for s_, x in (('l', 1), ('r', -1)):  # glödande sprickor längs flankerna
        for j, (p0, b) in enumerate(((V((0.38, -0.12, 2.05)), 'chest'), (V((0.38, 0.12, 1.8)), 'spine'), (V((0.36, 0.4, 1.6)), 'hips'))):
            p0 = V((p0.x * x, p0.y, p0.z))
            pts = [p0, p0 + V((0.01 * x, 0.06, -0.1)), p0 + V((0.015 * x, 0.0, -0.2)), p0 + V((0.01 * x, 0.08, -0.3))]
            put(strand(f'spricka_{s_}{j}', pts, [0.016, 0.02, 0.016, 0.0], M['glod'], flat=1.0, nsec=5), b)
    # svansspetsen: glödande spjutblad
    sp = fena('svansblad', [(-0.16, 0), (0.16, 0), (0.1, 0.2), (0.0, 0.42), (-0.1, 0.2)], 0.04, C['t4'] + V((0, 0.02, 0)), (0, 0, 0), M['har'], M['glod'], 'tail4', inre=0.55, lyft=0.05)
    sp.rotation_euler = (R(-112), 0, R(90))
    # ---- benen: tunga lår, klor framåt och en sporre bakåt
    for s_, x in (('l', 1), ('r', -1)):
        an, to = JJ[f'an_{s_}'], JJ[f'to_{s_}']
        for j in range(3):
            u_ = (j - 1) * 0.11
            tp_ = to + V((u_ * x, -0.12 + abs(u_) * 0.5, -0.02))
            put(sphere(f'ta_{s_}{j}', 0.065, tuple(tp_), M['hud'], scale=(0.9, 1.4, 0.7), seg=10, rings=6), f'foot_{s_}')
            put(cone(f'klo_{s_}{j}', 0.035, 0, 0.14, tuple(tp_ + V((0, -0.1, -0.02))), M['klo'], rot=(100, 0, 0), seg=6), f'foot_{s_}')
        put(cone(f'sporre_{s_}', 0.04, 0, 0.16, tuple(an + V((0, 0.08, -0.02))), M['klo'], rot=qrot(V((0, 1, -0.6))), seg=6), f'foot_{s_}')
        put(cone(f'knatagg_{s_}', 0.06, 0, 0.18, tuple(JJ[f'kn_{s_}'] + V((0.05 * x, -0.1, 0.06))), M['har'], rot=qrot(V((0.2 * x, -1, 0.7))), seg=6), f'shin_{s_}')
    # ---- vingarna: membran som följer arm-, underarms- och handbenen, vingfingrar och en klo vid handleden
    for s_, x in (('l', 1), ('r', -1)):
        Sh, El, Wr = JJ[f'sh_{s_}'], JJ[f'el_{s_}'], JJ[f'wr_{s_}']
        F = [JJ[f'ha_{s_}'], V((1.0 * x, 1.2, 2.1)), V((0.62 * x, 0.95, 1.68))]
        Bt, Bc = V((0.24 * x, 0.62, 1.62)), V((0.3 * x, -0.04, 2.12))
        kant = [Sh, Sh.lerp(El, 0.5) + V((0, 0, 0.04)), El, El.lerp(Wr, 0.5) + V((0, 0, 0.03)), Wr]
        bak = [F[0]]
        for a_, b_ in zip(F, F[1:] + [Bt]):
            mid = a_.lerp(b_, 0.5)
            bak.append(mid.lerp(Wr, 0.2))
            bak.append(b_)
        kant += bak + [Bt.lerp(Bc, 0.5) + V((0.04 * x, 0, 0)), Bc]
        bm = bmesh.new()
        vs = [bm.verts.new(p_) for p_ in kant]
        f_ = bm.faces.new(vs)
        bmesh.ops.triangulate(bm, faces=[f_], quad_method='BEAUTY', ngon_method='EAR_CLIP')
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        memb = _obj(f'vinge_{s_}', bm, M['vinge'], solid=0.02)
        segs = [(f'upperarm_{s_}', Sh, El), (f'forearm_{s_}', El, Wr), (f'hand_{s_}', Wr, F[0]), (f'hand_{s_}', Wr, F[1]), (f'hand_{s_}', Wr, F[2]),
                ('chest', Bc, C['chest']), ('hips', Bt, C['pelvis']), ('spine', Bc.lerp(Bt, 0.5), C['spine'])]
        vg = {}
        for v in memb.data.vertices:
            w = {}
            for b, a_, b_ in segs:
                ab = b_ - a_
                t = max(0, min(1, (v.co - a_).dot(ab) / ab.length_squared))
                dd = (v.co - (a_ + ab * t)).length
                w[b] = max(w.get(b, 0), 1 / (dd + 0.03) ** 4)
            top = sorted(w.items(), key=lambda kv: -kv[1])[:2]
            sm = sum(x_ for _, x_ in top)
            for b, x_ in top:
                if b not in vg:
                    vg[b] = memb.vertex_groups.new(name=b)
                vg[b].add([v.index], x_ / sm, 'REPLACE')
        memb.parent = ARM
        memb.modifiers.new('arm', 'ARMATURE').object = ARM
        fing = []
        for j, f in enumerate(F):
            fing.append(strand(f'vingfinger_{s_}{j}', curve(Wr, Wr.lerp(f, 0.5) + V((0.04 * x, 0, 0.06)), f, 6), [0.05, 0.045, 0.04, 0.032, 0.022, 0.0], M['hud2'], flat=1.0, nsec=6))
        fing.append(cone(f'vingklo_{s_}', 0.05, 0, 0.2, tuple(Wr + V((0.03 * x, -0.06, 0.1))), M['horn'], rot=qrot(V((0.2 * x, -0.5, 1))), seg=6))
        put(group(f'vingfingrar_{s_}', fing), f'hand_{s_}')
        put(cone(f'armbagstagg_{s_}', 0.06, 0, 0.22, tuple(El + V((0.02 * x, 0.06, 0.06))), M['har'], rot=qrot(V((0.3 * x, 0.6, 1))), seg=6), f'forearm_{s_}')
        for j in range(3):  # glödande ådror i membranet
            a_ = Wr.lerp(F[j], 0.25)
            b_ = (Bc.lerp(Bt, 0.3 + j * 0.3)).lerp(F[j], 0.35)
            put(strand(f'ader_{s_}{j}', curve(a_, a_.lerp(b_, 0.5) + V((0.03 * x, 0, -0.05)), b_, 5), [0.012, 0.014, 0.012, 0.01, 0.0], M['glodm'], flat=1.0, nsec=4), f'hand_{s_}' if j == 0 else f'forearm_{s_}')

    ready = {'hips.w': (0, 0, -0.04), 'neck': (-6, 0, 0), 'neck2': (-4, 0, 0), 'head': (6, 0, 0), 'jaw': (6, 0, 0), 'eld.scl': (0.01, 0.01, 0.01),
             'tail1': (-6, 0, 10), 'tail2': (4, 0, 12), 'tail3': (6, 0, 12), 'tail4': (6, 0, 10)}
    k = gor(ready)
    R0 = fot(ready)
    A = {}
    A['idle'] = {0: R0,
                 24: fot(k(hips__w=(0, 0, -0.07), chest=(-3, 0, 0), neck=(-9, 0, 0), neck2=(-6, 0, 3), head=(8, 0, -4), jaw=(14, 0, 0),
                           upperarm_l=(-4, 0, 0), upperarm_r=(-4, 0, 0), forearm_l=(6, 0, 0), forearm_r=(6, 0, 0), tail2=(4, 0, 18), tail3=(6, 0, 18), tail4=(6, 0, 14))),
                 48: R0}
    spread = dict(upperarm_l=(-15, -10, -25), upperarm_r=(-15, 10, 25), forearm_l=(0, 0, -25), forearm_r=(0, 0, 25), hand_l=(0, 0, -10), hand_r=(0, 0, 10))
    # attack: reser sig med vingarna utbredda och hugger framåt; träffen vid bild 18 av 40
    A['attack'] = {0: R0,
                   10: fot(k(hips__w=(0, 0.14, 0.04), spine=(-10, 0, 0), chest=(-12, 0, 0), neck=(-20, 0, 0), neck2=(-10, 0, 0), head=(-10, 0, 0), jaw=(20, 0, 0), tail1=(-16, 0, 0), **spread)),
                   15: fot(k(hips__w=(0, -0.12, -0.06), spine=(6, 0, 0), chest=(10, 0, 0), neck=(16, 0, 0), neck2=(8, 0, 0), head=(-16, 0, 0), jaw=(40, 0, 0), tail1=(4, 0, 0),
                             upperarm_l=(-30, 0, -10), upperarm_r=(-30, 0, 10)), {'thigh_l': (0, -0.15, 0.06)}),
                   18: fot(k(hips__w=(0, -0.36, -0.12), spine=(10, 0, 0), chest=(14, 0, 0), neck=(24, 0, 0), neck2=(10, 0, 0), head=(-26, 0, 0), jaw=(32, 0, 0), tail1=(10, 0, 0),
                             upperarm_l=(-40, 0, -6), upperarm_r=(-40, 0, 6)), {'thigh_l': (0, -0.3, 0), 'thigh_r': (0, -0.1, 0)}),
                   20: fot(k(hips__w=(0, -0.38, -0.12), spine=(10, 0, 0), chest=(14, 0, 0), neck=(24, 0, 0), neck2=(12, 0, 0), head=(-18, 0, 0), jaw=(0, 0, 0), tail1=(10, 0, 0),
                             upperarm_l=(-38, 0, -6), upperarm_r=(-38, 0, 6)), {'thigh_l': (0, -0.3, 0), 'thigh_r': (0, -0.1, 0)}),
                   27: fot(k(hips__w=(0, -0.22, -0.08), spine=(6, 0, 0), chest=(8, 0, 0), neck=(16, 0, -10), neck2=(10, 0, -10), head=(0, 0, -10), jaw=(6, 0, 0)), {'thigh_l': (0, -0.3, 0), 'thigh_r': (0, -0.1, 0)}),
                   33: fot(k(hips__w=(0, -0.08, -0.04)), {'thigh_l': (0, -0.12, 0), 'thigh_r': (0, -0.04, 0)}),
                   40: R0}
    # attack2: eldsflamman (firebreath) ur käften
    A['attack2'] = {0: R0,
                    10: fot(k(hips__w=(0, 0.1, 0.02), spine=(-8, 0, 0), chest=(-10, 0, 0), neck=(-24, 0, 0), neck2=(-16, 0, 0), head=(-6, 0, 0), jaw=(30, 0, 0), **spread)),
                    15: fot(k(hips__w=(0, -0.08, -0.06), spine=(4, 0, 0), chest=(6, 0, 0), neck=(14, 0, 0), neck2=(12, 0, 0), head=(4, 0, 0), jaw=(44, 0, 0), eld__scl=(0.5, 0.4, 0.5), **spread)),
                    18: fot(k(hips__w=(0, -0.12, -0.08), spine=(6, 0, 0), chest=(8, 0, 0), neck=(18, 0, 0), neck2=(14, 0, 0), head=(6, 0, 0), jaw=(46, 0, 0), eld__scl=(1.0, 1.0, 1.0), **spread)),
                    27: fot(k(hips__w=(0, -0.1, -0.08), spine=(6, 0, 0), chest=(8, 0, 0), neck=(16, 0, -8), neck2=(14, 0, -8), head=(6, 0, -6), jaw=(44, 0, 0), eld__scl=(1.05, 1.15, 1.05), **spread)),
                    32: fot(k(hips__w=(0, -0.04, -0.05), neck=(6, 0, 0), jaw=(20, 0, 0), eld__scl=(0.1, 0.2, 0.1))),
                    40: R0}
    A['hit'] = {0: R0, 3: fot(k(hips__w=(0, 0.14, 0.02), spine=(-6, 0, 0), chest=(-10, 0, 0), neck=(-22, 0, 8), neck2=(-12, 0, 8), head=(-14, 0, 10), jaw=(26, 0, 0),
                              upperarm_l=(-14, 0, -20), upperarm_r=(-14, 0, 20), tail1=(-14, 0, 0))),
                8: fot(k(hips__w=(0, 0.07, -0.02), neck=(-10, 0, 2), head=(-4, 0, 4))), 16: R0}
    # dod: vacklar, sjunker på knä och faller framåt på buken med vingarna utbredda på marken
    liggv = dict(spine=(4, 0, 0), chest=(4, 0, 0), jaw=(18, 0, 0), tail1=(-14, 0, 8), tail2=(-6, 0, 10), tail3=(-2, 0, 10), tail4=(0, 0, 8),
                 upperarm_l=(-10, -10, -40), upperarm_r=(-10, 10, 40), forearm_l=(10, 0, -30), forearm_r=(10, 0, 30), hand_l=(0, 0, -10), hand_r=(0, 0, 10),
                 thigh_l=(-80, 0, 12), shin_l=(100, 0, 0), thigh_r=(-70, 0, -12), shin_r=(95, 0, 0), foot_l=(20, 0, 0), foot_r=(20, 0, 0))
    A['dod'] = {0: R0, 6: fot(k(hips__w=(0, 0.12, 0.02), spine=(-8, 0, 0), chest=(-12, 0, 0), neck=(-26, 0, 0), neck2=(-16, 0, 0), head=(-10, 0, 0), jaw=(34, 0, 0), **spread)),
                16: fot(k(hips__w=(0, 0.05, -0.55), spine=(8, 0, 0), chest=(10, 0, 0), neck=(18, 0, 0), neck2=(16, 0, 0), head=(10, 0, 0), jaw=(26, 0, 0), upperarm_l=(10, 0, 10), upperarm_r=(10, 0, -10))),
                26: varld(k(hips__w=(0, -0.2, -1.12), hips=(40, 0, 0), neck=(6, 0, -12), neck2=(2, 0, -12), head=(-28, 0, -14), **liggv)),
                40: varld(k(hips__w=(0, -0.22, -1.15), hips=(41, 0, 0), neck=(8, 0, -14), neck2=(3, 0, -14), head=(-26, 0, -16), **liggv))}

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
    aktion(n, full)
    print('KLIPP', n, max(keys) / 30.0)
satt({})
dg = bpy.context.evaluated_depsgraph_get()
tri = []
for o in bpy.context.scene.objects:
    if o.type == 'MESH':
        me = o.evaluated_get(dg).to_mesh()
        me.calc_loop_triangles()
        tri.append((len(me.loop_triangles), o.name))
        o.evaluated_get(dg).to_mesh_clear()
print('TRIANGLAR', sum(t for t, _ in tri), sorted(tri, reverse=True)[:14])
ARM.scale = (SKALA,) * 3
bpy.context.view_layer.update()
os.makedirs(os.path.dirname(os.path.abspath(UT)), exist_ok=True)
export(os.path.abspath(UT))
