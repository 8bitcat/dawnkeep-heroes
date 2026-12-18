# Bygger Gröndalsängarnas monster i samma animestil som törnlingen:
#   blender -b --python tools/blender/monster.py -- glob|wolf|boar [ut.glb]
# Ansiktena ritas först: python tools/blender/ansikte_djur.py
# Figuren tittar mot -Y (blir +Z i three.js), Z uppåt, fötterna på z = 0, figurens vänstra sida är +X.
# Benens lokala X-axel är alltid världens X: +X vrider "framåt/nedåt" (framåtpekande ben nickar ned, uppåtpekande lutar fram,
# nedåtpekande svänger bakåt, bakåtpekande lyfts). Tassarna står kvar på marken med en enkel IK (fot()).
import sys, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy, bmesh
from mathutils import Vector, Matrix
from fabrik import *
from fabrik import _obj
from detalj import qrot
from hjaltar_data import HJALTAR

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['wolf']
NAMN = args[0]
UT = args[1] if len(args) > 1 else os.path.join(HERE, '..', 'stilprov', 'modeller', f'h_{NAMN}.glb')
reset()
random.seed(5)
d = HJALTAR[NAMN]

M = {}
M['hud'] = mat('hud', d['hud'], 0.6)
M['har'] = mat('har', d['har'], 0.45)
M['har2'] = mat('har_ljus', d['har2'], 0.45)
M['klo'] = mat('klo', '#24161a', 0.4)
M['ben'] = mat('ben', '#efe4c8', 0.5)
M['mun'] = mat('halor', '#4a1220', 0.8)
M['tunga'] = mat('tunga', '#d05a6a', 0.5)
M['glod'] = mat('glod', d['glod'], 0.3, 0, d['glod'], 5)
M['glod2'] = mat('glod_mjuk', d['glod'], 0.3, 0, d['glod'], 1.4)
if 'arr' in d:
    M['arr'] = mat('arr', d['arr'], 0.6)
if 'rustning' in d:
    M['arm'] = mat('rustning', d['rustning'], 0.35, 0.8)
    M['arm2'] = mat('rustning_mork', d['rustning2'], 0.4, 0.8)
    M['trim'] = mat('trim', d['trim'], 0.3, 0.9)
    M['lader'] = mat('lader', d['lader'], 0.7)
    M['tyg'] = mat('tyg', d['tyg'], 0.8)
M['ansikte'] = tex_mat('ansikte', os.path.join(HERE, 'ansikten', NAMN + '.png'))


def cl(x):
    return min(0.995, max(0.005, x))


def form(name, hc, hr, deform, m, seg=36, rings=24, front=lambda c: c.y < 0.25):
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
    return _obj(name, bm, m, loc=tuple(hc), scale=(hr,) * 3)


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
    if 'hips.w' in p:
        p['hips.loc'] = tuple(ARM.data.bones['hips'].matrix_local.to_3x3().inverted() @ V(p.pop('hips.w')))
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
    """IK: tassarna står kvar där de stod i vila (plus mal[ben] i världen), utom benen i fri (de styrs med vinklar)."""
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


# ---------------- fyrfota kropp (gråtand och Gamle Bete)
def fyrfota(J, RAD, hb, jaw, extra_bones=()):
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
    return JJ


def tass(s, bone, p, r, ntar=4, hov=False):
    """Tass med tår och klor (eller klöv)."""
    x = 1 if s == 'l' else -1
    if hov:
        for i in (-1, 1):
            put(sphere(f'klov_{bone}{i}', r * 0.55, tuple(p + V((i * r * 0.42, -r * 0.35, -r * 0.35))), M['klo'], scale=(0.8, 1.25, 0.7), seg=12, rings=8), bone)
        put(torus(f'klovkant_{bone}', r * 0.75, r * 0.18, tuple(p + V((0, -0.1 * r, 0.25 * r))), M['har'], rseg=6), bone)
        return
    put(sphere(f'tass_{bone}', r, tuple(p + V((0, -0.35 * r, -0.2 * r))), M['hud'], scale=(1.0, 1.35, 0.6), seg=14, rings=8), bone)
    for i in range(ntar):
        u = (i - (ntar - 1) / 2) * 0.55 * r
        tp = p + V((u, -1.15 * r + abs(u) * 0.4, -0.3 * r))
        put(sphere(f'ta_{bone}{i}', r * 0.32, tuple(tp), M['hud'], seg=10, rings=6), bone)
        put(cone(f'klo_{bone}{i}', r * 0.12, 0, r * 0.4, tuple(tp + V((0, -0.32 * r, -0.08 * r))), M['klo'], rot=(100, 0, 0), seg=6), bone)


# =====================================================================================
if NAMN == 'wolf':
    J = dict(pelvis=(0, 0.42, 0.92), spine=(0, 0.05, 0.96), chest=(0, -0.32, 1.0), neckb=(0, -0.55, 1.12), headb=(0, -0.70, 1.26),
             sh=(0.15, -0.38, 0.86), el=(0.17, -0.33, 0.52), wr=(0.16, -0.40, 0.17), pa=(0.16, -0.50, 0.06),
             hip=(0.14, 0.46, 0.84), kn=(0.16, 0.30, 0.52), ho=(0.16, 0.56, 0.24), rp=(0.16, 0.50, 0.06),
             t0=(0, 0.62, 0.98), t1=(0, 0.86, 1.03), t2=(0, 1.08, 1.0), t3=(0, 1.28, 0.88))
    RAD = dict(pelvis=(0.17, 0.18), spine=(0.15, 0.16), chest=(0.23, 0.26), neckb=(0.15, 0.16), headb=(0.11, 0.11), sh=0.12, el=0.075, wr=0.058, pa=0.058,
               hip=0.14, kn=0.09, ho=0.06, rp=0.058, t0=0.055, t1=0.085, t2=0.08, t3=0.035)
    hr = 0.235
    hc = V((0, -0.84, 1.38))
    U = lambda p: hc + V(p) * hr
    JJ = fyrfota(J, RAD, ((0, -0.70, 1.26), (0, -0.98, 1.26)), (U((0, -0.45, -0.52)), U((0, -1.5, -0.66))),
                 [('ora_l', U((0.55, 0.15, 0.7)), U((0.75, 0.25, 1.55)), 'head'), ('ora_r', U((-0.55, 0.15, 0.7)), U((-0.75, 0.25, 1.55)), 'head')])
    # huvud: skalle och nos med ansiktsbilden, käke på eget ben
    put(form('huvud', hc, hr, lambda v: V((v.x * 0.92, v.y * (0.82 if v.y < 0 else 1.0), v.z * 0.9)), M['ansikte']), 'head')
    put(form('nos', hc, hr, ell((0, -0.95, -0.36), (0.4, 0.74, 0.32)), M['ansikte'], front=lambda c: True), 'head')
    put(sphere('munhala', 0.3 * hr, tuple(U((0, -0.95, -0.6))), M['mun'], scale=(1.0, 2.0, 0.35)), 'head')
    kake = [sphere('kake', 0.32 * hr, tuple(U((0, -0.95, -0.68))), M['har2'], scale=(1.0, 1.9, 0.42))]
    kake.append(sphere('tunga', 0.16 * hr, tuple(U((0, -1.05, -0.6))), M['tunga'], scale=(1.0, 2.2, 0.32)))
    for x in (1, -1):
        kake.append(cone(f'undertand{x}', 0.05 * hr, 0, 0.2 * hr, tuple(U((0.2 * x, -1.38, -0.56))), M['ben'], seg=6))
    put(group('kake', kake), 'jaw')
    tander = [cone(f'huggtand{x}', 0.065 * hr, 0, 0.3 * hr, tuple(U((0.22 * x, -1.42, -0.66))), M['ben'], rot=(180, 0, 0), seg=6) for x in (1, -1)]
    put(group('tander', tander), 'head')
    for s, x in (('l', 1), ('r', -1)):
        b = U((0.62 * x, 0.15, 0.72))
        o = cone(f'ora_{s}', 0.3 * hr, 0, 1.0 * hr, tuple(b + V((0.1 * x, 0.02, 0.42)) * 1), M['hud'], seg=8, scale=(1, 0.42, 1))
        o.location = tuple(b + V((0.08 * x * hr, 0.02 * hr, 0.45 * hr)))
        o.rotation_euler = (R(-8), R(22 * x), 0)
        put(o, f'ora_{s}')
        oi = cone(f'orainne_{s}', 0.2 * hr, 0, 0.75 * hr, (0, 0, 0), M['har2'], seg=8, scale=(1, 0.3, 1))
        oi.location = tuple(b + V((0.08 * x * hr, -0.05 * hr, 0.38 * hr)))
        oi.rotation_euler = (R(-8), R(22 * x), 0)
        put(oi, f'ora_{s}')
        for i in range(3):  # kindtofsar
            tofs(f'kind_{s}{i}', U((0.72 * x, -0.25, -0.15 - i * 0.2)), U((1.05 * x, 0.0, -0.3 - i * 0.22)), U((1.35 * x, 0.35, -0.55 - i * 0.25)), 0.09 * hr, M['har2'], 'head')
    for i in range(3):  # pannlugg
        tofs(f'panntofs{i}', U(((i - 1) * 0.25, -0.3, 0.85)), U(((i - 1) * 0.35, 0.1, 1.15)), U(((i - 1) * 0.45, 0.7, 1.1)), 0.06, M['har'], 'head')
    # halskrage (man) runt halsen: mörk upptill, ljus på bröstet
    c = V((0, -0.58, 1.12))
    ax = V((0, -0.6, 0.8)).normalized()
    sx = V((1, 0, 0))
    sb = ax.cross(sx)
    for i in range(16):
        a = 2 * math.pi * i / 16
        out = sx * math.cos(a) + sb * math.sin(a)
        root = c + out * 0.13
        upp = out.z > -0.2
        tip = root + out * 0.16 + V((0, 0.2, -0.08 if upp else -0.16))
        tofs(f'man{i}', root, root + out * 0.1 + V((0, 0.06, 0)), tip, 0.075, M['har'] if upp else M['har2'], 'chest' if out.z < 0.5 else 'neck')
    for i in range(5):  # bröstpäls
        x = (i - 2) * 0.06
        tofs(f'brostpals{i}', (x, -0.5, 0.98), (x * 1.3, -0.58, 0.88), (x * 1.5, -0.5, 0.72), 0.06, M['har2'], 'chest')
    for i, (p, b) in enumerate((((0, -0.15, 1.17), 'spine'), ((0, 0.12, 1.12), 'spine'), ((0, 0.38, 1.08), 'hips'))):  # ryggkam
        p = V(p)
        tofs(f'ryggkam{i}', p + V((0, -0.06, 0)), p + V((0, 0.04, 0.08)), p + V((0, 0.2, 0.06)), 0.06, M['har'], b)
    for s, x in (('l', 1), ('r', -1)):
        el = JJ[f'el_{s}']
        tofs(f'armbagstofs_{s}', el + V((0.02 * x, 0.04, 0.02)), el + V((0.04 * x, 0.1, -0.02)), el + V((0.03 * x, 0.18, -0.1)), 0.045, M['har'], f'forearm_{s}')
        tofs(f'lartofs_{s}', JJ[f'hip_{s}'] + V((0.05 * x, 0.08, -0.1)), JJ[f'hip_{s}'] + V((0.07 * x, 0.18, -0.18)), JJ[f'hip_{s}'] + V((0.06 * x, 0.2, -0.32)), 0.055, M['har'], f'thigh_{s}')
        tass(s, f'hand_{s}', JJ[f'pa_{s}'], 0.075)
        tass(s, f'foot_{s}', JJ[f'rp_{s}'], 0.07)
    for i, b in enumerate(('tail1', 'tail2', 'tail3')):  # yvig svans
        p0, p1 = JJ[f't{i}'], JJ[f't{i + 1}']
        for j in range(4):
            a = j * math.pi / 2 + i
            o = V((math.cos(a), 0, math.sin(a)))
            tofs(f'svanstofs{i}{j}', p0 + o * 0.05, p0.lerp(p1, 0.6) + o * 0.1, p1 + o * 0.06 + (p1 - p0) * 0.3, 0.06, M['har2'] if i == 2 else M['har'], b)
    tofs('svansspets', JJ['t3'] - V((0, 0.05, 0)), JJ['t3'] + V((0, 0.08, 0.0)), JJ['t3'] + V((0, 0.22, -0.06)), 0.06, M['har2'], 'tail3')

    ready = {'neck': (10, 0, 0), 'head': (-6, 0, 0), 'tail1': (-12, 0, 0), 'tail2': (6, 0, 0), 'hips.w': (0, 0, -0.03), 'ora_l': (0, 0, 0), 'ora_r': (0, 0, 0)}
    k = gor(ready)
    R0 = fot(ready)
    A = {}
    A['idle'] = {0: R0, 24: fot(k(chest=(-2, 0, 0), neck=(13, 0, 0), head=(-9, 0, 0), tail1=(-12, 0, 8), tail2=(6, 0, 12), ora_l=(-6, 0, 0), hips__w=(0, 0, -0.045))), 48: R0}
    A['attack'] = {0: R0,
                   10: fot(k(hips__w=(0, 0.12, -0.15), chest=(4, 0, 0), neck=(26, 0, 0), head=(-22, 0, 0), tail1=(-22, 0, 0), ora_l=(-30, 0, 0), ora_r=(-30, 0, 0))),
                   14: fot(k(hips__w=(0, -0.22, 0.02), neck=(-4, 0, 0), head=(4, 0, 0), jaw=(38, 0, 0), tail1=(5, 0, 0)), {'upperarm_l': (0, -0.2, 0.12), 'upperarm_r': (0, -0.2, 0.12)}),
                   16: fot(k(hips__w=(0, -0.45, 0.05), neck=(-10, 0, 0), head=(8, 0, 0), jaw=(4, 0, 0), tail1=(10, 0, 0)), {'upperarm_l': (0, -0.38, 0.1), 'upperarm_r': (0, -0.38, 0.1)}),
                   21: fot(k(hips__w=(0, -0.42, 0.03), neck=(-6, 0, -10), head=(10, 0, -20), jaw=(2, 0, 0)), {'upperarm_l': (0, -0.4, 0), 'upperarm_r': (0, -0.4, 0)}),
                   27: fot(k(hips__w=(0, -0.15, 0)), {'upperarm_l': (0, -0.12, 0), 'upperarm_r': (0, -0.12, 0)}),
                   36: R0}
    A['hit'] = {0: R0, 3: fot(k(hips__w=(0, 0.14, 0.02), neck=(-14, 0, 0), head=(-16, 0, 8), jaw=(22, 0, 0), ora_l=(-35, 0, 0), ora_r=(-35, 0, 0), tail1=(-25, 0, 0))),
                8: fot(k(hips__w=(0, 0.07, 0), neck=(-4, 0, 0), head=(-10, 0, 4))), 16: R0}
    liggben = dict(upperarm_l=(-20, 0, 0), forearm_l=(25, 0, 0), upperarm_r=(-10, 0, 0), forearm_r=(15, 0, 0), thigh_l=(-25, 0, 0), shin_l=(-20, 0, 0), thigh_r=(-15, 0, 0), shin_r=(-10, 0, 0))
    A['dod'] = {0: R0, 5: fot(k(hips__w=(0, 0.1, 0.02), neck=(-18, 0, 0), head=(-12, 0, 0), jaw=(26, 0, 0), ora_l=(-30, 0, 0), ora_r=(-30, 0, 0))),
                14: fot(k(hips__w=(0, 0.06, -0.38), hips=(0, 18, 0), neck=(4, 0, 0), head=(4, 0, 0), jaw=(22, 0, 0), tail1=(-30, 0, 0))),
                22: varld(k(hips__w=(0, 0.06, -0.7), hips=(0, 82, 0), neck=(18, 0, 0), head=(14, 0, 0), jaw=(28, 0, 0), tail1=(-20, 0, 0), tail2=(-10, 0, 0), ora_l=(-20, 0, 0), ora_r=(-20, 0, 0), **liggben)),
                36: varld(k(hips__w=(0, 0.06, -0.72), hips=(0, 84, 0), neck=(20, 0, 0), head=(15, 0, 0), jaw=(28, 0, 0), tail1=(-20, 0, 0), tail2=(-10, 0, 0), ora_l=(-20, 0, 0), ora_r=(-20, 0, 0), **liggben))}

# =====================================================================================
elif NAMN == 'boar':
    DZ = -0.38  # låg, tung kropp på korta ben
    J = dict(pelvis=(0, 0.9, 1.55 + DZ), spine=(0, 0.15, 1.72 + DZ), chest=(0, -0.55, 1.82 + DZ), neckb=(0, -1.05, 1.62 + DZ), headb=(0, -1.3, 1.45 + DZ),
             sh=(0.44, -0.72, 1.4 + DZ), el=(0.48, -0.66, 0.62), wr=(0.46, -0.76, 0.28), pa=(0.46, -0.86, 0.13),
             hip=(0.42, 0.95, 1.35 + DZ), kn=(0.46, 0.74, 0.64), ho=(0.46, 1.0, 0.32), rp=(0.46, 0.95, 0.13),
             t0=(0, 1.42, 1.62 + DZ), t1=(0, 1.62, 1.55 + DZ), t2=(0, 1.74, 1.38 + DZ), t3=(0, 1.78, 1.2 + DZ))
    RAD = dict(pelvis=(0.62, 0.64), spine=(0.7, 0.72), chest=(0.8, 0.86), neckb=(0.6, 0.64), headb=(0.44, 0.46), sh=0.32, el=0.2, wr=0.15, pa=0.14,
               hip=0.36, kn=0.22, ho=0.14, rp=0.14, t0=0.08, t1=0.06, t2=0.05, t3=0.03)
    hr = 0.5
    hc = V((0, -1.62, 1.5 + DZ))
    U = lambda p: hc + V(p) * hr
    JJ = fyrfota(J, RAD, ((0, -1.3, 1.45 + DZ), (0, -1.75, 1.45 + DZ)), (U((0, -0.4, -0.55)), U((0, -1.5, -0.75))),
                 [('ora_l', U((0.6, 0.2, 0.6)), U((1.1, 0.3, 0.75)), 'head'), ('ora_r', U((-0.6, 0.2, 0.6)), U((-1.1, 0.3, 0.75)), 'head')])
    put(form('huvud', hc, hr, lambda v: V((v.x * 0.95, v.y * (0.9 if v.y < 0 else 1.1), v.z * 0.88)), M['ansikte']), 'head')
    put(sphere('tryne', hr, tuple(U((0, -1.05, -0.3))), M['hud'], scale=(0.42, 0.6, 0.34)), 'head')
    put(form('trynskiva', hc, hr, ell((0, -1.6, -0.36), (0.36, 0.07, 0.29)), M['ansikte'], front=lambda c: True), 'head')
    put(sphere('munhala', 0.3 * hr, tuple(U((0, -1.0, -0.62))), M['mun'], scale=(1.1, 1.8, 0.35)), 'head')
    kake = [sphere('kake', 0.34 * hr, tuple(U((0, -0.95, -0.72))), M['hud'], scale=(1.0, 1.7, 0.42))]
    for x in (1, -1):
        kake.append(cone(f'underbete{x}', 0.05 * hr, 0, 0.3 * hr, tuple(U((0.3 * x, -1.35, -0.55))), M['ben'], rot=(-15, 10 * x, 0), seg=6))
    for i in range(3):  # skägg
        kake.append(strand(f'skagg{i}', curve(U(((i - 1) * 0.15, -0.9, -0.85)), U(((i - 1) * 0.2, -0.85, -1.05)), U(((i - 1) * 0.25, -0.7, -1.3)), 7),
                           [0.07 * hr * (1 - t / 6) for t in range(6)] + [0], M['har2'], flat=0.5))
    put(group('kake', kake), 'jaw')
    # stora betar ur trynets sidor, den högra avbruten
    betar = []
    for x in (1, -1):
        L = 1.0 if x > 0 else 0.72
        p0, p1, p2 = U((0.33 * x, -1.3, -0.45)), U((0.85 * x, -1.65, -0.35)), U((0.85 * x, -1.6, 0.45))
        pts = curve(p0, p1, p2, 12)[: int(12 * L)]
        ws = [0.075 * hr * 1.6 * (1 - i / len(pts)) ** 0.7 + 0.01 for i in range(len(pts))]
        if L >= 1:
            ws[-1] = 0
        betar.append(strand(f'bete{x}', pts, ws, M['ben'], flat=1.0, nsec=8))
        betar.append(torus(f'beteband{x}', 0.085 * hr * 1.3, 0.02 * hr, tuple(curve(p0, p1, p2, 12)[3]), M['trim'], rot=qrot(p1 - p0), rseg=5))
    put(group('betar', betar), 'head')
    for s, x in (('l', 1), ('r', -1)):  # hängande öron
        o = sphere(f'ora_{s}', 0.42 * hr, tuple(U((0.95 * x, 0.25, 0.62))), M['hud'], scale=(1.2, 0.35, 0.75))
        o.rotation_euler = (R(20), R(-35 * x), R(-15 * x))
        put(o, f'ora_{s}')
        oi = sphere(f'orainne_{s}', 0.3 * hr, tuple(U((0.98 * x, 0.12, 0.6))), M['tunga'], scale=(1.1, 0.2, 0.6))
        oi.rotation_euler = (R(20), R(-35 * x), R(-15 * x))
        put(oi, f'ora_{s}')
        for i in range(3):  # gråa kindtofsar
            tofs(f'kind_{s}{i}', U((0.78 * x, -0.3, -0.05 - i * 0.22)), U((1.05 * x, -0.05, -0.15 - i * 0.25)), U((1.35 * x, 0.3, -0.4 - i * 0.28)), 0.1 * hr, M['har2'], 'head')
    # pannplåt med spets
    pl, _, _ = shell('pannplat', 0.6 * hr, M['arm'], cut=0.1, scale=(1.0, 0.7, 0.8), thick=0.03)
    pl.location = tuple(U((0, -0.42, 0.28)))
    pl.rotation_euler = (R(-62), 0, 0)
    put(pl, 'head')
    put(cone('pannspets', 0.1 * hr, 0, 0.55 * hr, tuple(U((0, -0.62, 0.92))), M['trim'], rot=(-30, 0, 0), seg=8), 'head')
    # ryggmanen: stora borst från pannan över nacken och puckeln
    man = [(U((0, 0.2, 0.9)), 'head', 0.35), (V((0, -1.2, 2.05 + DZ)), 'neck', 0.5), (V((0, -0.95, 2.2 + DZ)), 'neck', 0.6), (V((0, -0.7, 2.45 + DZ)), 'chest', 0.7),
           (V((0, -0.42, 2.55 + DZ)), 'chest', 0.75), (V((0, -0.12, 2.42 + DZ)), 'spine', 0.65), (V((0, 0.2, 2.3 + DZ)), 'spine', 0.55), (V((0, 0.5, 2.15 + DZ)), 'hips', 0.45), (V((0, 0.8, 2.08 + DZ)), 'hips', 0.35)]
    for i, (p, b, L) in enumerate(man):
        for j, x in enumerate((-0.09, 0.09, 0.0)):
            q = p + V((x, 0.03 * j, -0.05))
            tip = q + V((x * 1.8, 0.45 * L, 0.8 * L + 0.05 * j))
            tofs(f'borst{i}{j}', q, q + V((x, 0.1 * L, 0.45 * L)), tip, 0.09 if j < 2 else 0.11, M['har2'] if (i + j) % 3 == 0 else M['har'], b)
    # rustning: sadelplåt över skuldrorna med nitar, remmar och ett tygstycke
    rp_, _, _ = shell('sadel', 0.92, M['arm'], cut=0.35, scale=(1.0, 0.75, 0.85), thick=0.05)
    rp_.location = (0, -0.5, 1.6 + DZ)
    put(rp_, 'chest')
    put(torus('sadelkant', 0.85 * math.sqrt(1 - 0.35 ** 2), 0.035, (0, -0.5, 1.6 + DZ + 0.35 * 0.85 * 0.85), M['trim'], scale=(1.0, 0.75, 1), rseg=6, seg=40), 'chest')
    for i in range(12):
        a = 2 * math.pi * i / 12
        r_ = 0.85 * math.sqrt(1 - 0.35 ** 2) * 1.02
        put(sphere(f'sadelnit{i}', 0.03, (math.cos(a) * r_, -0.5 + math.sin(a) * r_ * 0.75, 1.6 + DZ + 0.35 * 0.85 * 0.85 + 0.03), M['trim'], seg=8, rings=5), 'chest')
    put(torus('rem', 0.78, 0.035, (0, -0.42, 1.78 + DZ), M['lader'], rot=(90, 0, 90), scale=(1, 1, 1.12), rseg=6), 'chest')
    put(torus('rem2', 0.66, 0.035, (0, 0.2, 1.72 + DZ), M['lader'], rot=(90, 0, 90), scale=(1, 1, 1.1), rseg=6), 'spine')
    put(box('tygstycke', (0.55, 0.04, 0.6), (0.62, -0.42, 1.55 + DZ), M['tyg'], rot=(0, 72, 90), bevel=0.01), 'chest')
    put(box('tygstycke2', (0.55, 0.04, 0.6), (-0.62, -0.42, 1.55 + DZ), M['tyg'], rot=(0, -72, 90), bevel=0.01), 'chest')
    # ärr på vänster flank
    for i in range(3):
        p0 = V((0.6, 0.05 + i * 0.12, 2.0 + DZ - i * 0.04))
        put(tube(f'flankarr{i}', curve(p0, p0 + V((0.08, 0.05, -0.22)), p0 + V((0.06, 0.1, -0.45)), 6), 0.018, M['arr']), 'spine')
    for s, x in (('l', 1), ('r', -1)):
        tass(s, f'hand_{s}', JJ[f'pa_{s}'], 0.15, hov=True)
        tass(s, f'foot_{s}', JJ[f'rp_{s}'], 0.15, hov=True)
    tofs('svanstofs', JJ['t3'], JJ['t3'] + V((0, 0.04, -0.12)), JJ['t3'] + V((0, 0.0, -0.3)), 0.06, M['har'], 'tail3')

    ready = {'neck': (6, 0, 0), 'head': (10, 0, 0), 'hips.w': (0, 0, -0.03)}
    k = gor(ready)
    R0 = fot(ready)
    A = {}
    A['idle'] = {0: R0, 16: fot(k(chest=(-2, 0, 0), head=(4, 0, 0), jaw=(8, 0, 0), tail2=(0, 0, 20), hips__w=(0, 0, -0.07))),
                 30: fot(k(chest=(-1, 0, 0), head=(8, 0, 0), tail2=(0, 0, -15), hips__w=(0, 0, -0.05))), 48: R0}
    A['attack'] = {0: R0,
                   10: fot(k(hips__w=(0, 0.18, -0.14), neck=(14, 0, 0), head=(26, 0, 12), ora_l=(0, 0, 20), ora_r=(0, 0, -20))),
                   14: fot(k(hips__w=(0, -0.18, -0.04), neck=(4, 0, 0), head=(8, 0, 4)), {'upperarm_l': (0, -0.15, 0), 'upperarm_r': (0, -0.15, 0)}),
                   17: fot(k(hips__w=(0, -0.45, 0.05), neck=(-10, 0, 0), head=(-26, 0, -14), jaw=(18, 0, 0)), {'upperarm_l': (0, -0.35, 0), 'upperarm_r': (0, -0.35, 0)}),
                   23: fot(k(hips__w=(0, -0.42, 0.04), neck=(-14, 0, 0), head=(-30, 0, -18), jaw=(22, 0, 0)), {'upperarm_l': (0, -0.38, 0), 'upperarm_r': (0, -0.38, 0)}),
                   30: fot(k(hips__w=(0, -0.15, 0)), {'upperarm_l': (0, -0.12, 0), 'upperarm_r': (0, -0.12, 0)}),
                   39: R0}
    A['hit'] = {0: R0, 3: fot(k(hips__w=(0, 0.12, 0.02), neck=(-10, 0, 0), head=(-14, 0, 8), jaw=(18, 0, 0), tail2=(0, 0, 25))),
                8: fot(k(hips__w=(0, 0.06, 0), neck=(-3, 0, 0), head=(4, 0, 3))), 16: R0}
    liggben = dict(upperarm_l=(-20, 0, 0), forearm_l=(30, 0, 0), upperarm_r=(-10, 0, 0), forearm_r=(15, 0, 0), thigh_l=(-25, 0, 0), shin_l=(-20, 0, 0), thigh_r=(-15, 0, 0), shin_r=(-10, 0, 0))
    A['dod'] = {0: R0, 6: fot(k(hips__w=(0, 0.1, 0.02), neck=(-16, 0, 0), head=(-14, 0, 0), jaw=(24, 0, 0))),
                16: fot(k(hips__w=(0, 0.0, -0.45), spine=(6, 0, 0), neck=(8, 0, 0), head=(16, 0, 0), jaw=(18, 0, 0))),
                26: varld(k(hips__w=(0, 0.0, -0.62), hips=(0, 80, 0), neck=(12, 0, 0), head=(18, 0, 0), jaw=(26, 0, 0), **liggben)),
                40: varld(k(hips__w=(0, 0.0, -0.64), hips=(0, 82, 0), neck=(13, 0, 0), head=(19, 0, 0), jaw=(26, 0, 0), **liggben))}
    A['charge'] = {0: R0,
                   6: fot(k(hips__w=(0, 0.12, -0.06), neck=(14, 0, 0), head=(24, 0, 0)), {'upperarm_r': (0, -0.15, 0.22)}),
                   10: fot(k(hips__w=(0, 0.14, -0.08), neck=(16, 0, 0), head=(26, 0, 0)), {'upperarm_r': (0, 0.2, 0.08)}),
                   14: fot(k(hips__w=(0, 0.16, -0.1), neck=(18, 0, 0), head=(28, 0, 0))),
                   19: fot(k(hips__w=(0, -0.8, 0.02), neck=(14, 0, 0), head=(32, 0, 0)), {'upperarm_l': (0, -0.75, 0.1), 'upperarm_r': (0, -0.7, 0.05), 'thigh_l': (0, -0.4, 0.15), 'thigh_r': (0, -0.45, 0.1)}),
                   23: fot(k(hips__w=(0, -0.85, 0.0), neck=(6, 0, 0), head=(-10, 0, -10), jaw=(15, 0, 0)), {'upperarm_l': (0, -0.85, 0), 'upperarm_r': (0, -0.85, 0), 'thigh_l': (0, -0.6, 0), 'thigh_r': (0, -0.6, 0)}),
                   34: R0}
    lyft = dict(upperarm_l=(-55, 0, 0), forearm_l=(80, 0, 0), hand_l=(30, 0, 0), upperarm_r=(-50, 0, 0), forearm_r=(75, 0, 0), hand_r=(30, 0, 0))
    A['stomp'] = {0: R0,
                  12: fot(k(hips=(-24, 0, 0), neck=(-6, 0, 0), head=(-10, 0, 0), jaw=(20, 0, 0), **lyft), fri=('upperarm_l', 'upperarm_r')),
                  16: fot(k(hips=(-26, 0, 0), neck=(-8, 0, 0), head=(-12, 0, 0), jaw=(22, 0, 0), **lyft), fri=('upperarm_l', 'upperarm_r')),
                  19: fot(k(hips=(4, 0, 0), hips__w=(0, -0.1, -0.12), neck=(10, 0, 0), head=(18, 0, 0))),
                  25: fot(k(hips=(3, 0, 0), hips__w=(0, -0.1, -0.1), neck=(9, 0, 0), head=(16, 0, 0))),
                  36: R0}

# =====================================================================================
elif NAMN == 'glob':
    hr = 0.47
    hc = V((0, 0, 0.42))
    bones = [('hips', (0, 0, 0.0), (0, 0, 0.2), None), ('spine', (0, 0, 0.2), (0, 0, 0.38), 'hips'), ('chest', (0, 0, 0.38), (0, 0, 0.55), 'spine'),
             ('head', (0, 0, 0.55), (0, 0, 0.92), 'chest'),
             ('hand_l', (0.38, -0.02, 0.4), (0.55, -0.06, 0.3), 'chest'), ('hand_r', (-0.38, -0.02, 0.4), (-0.55, -0.06, 0.3), 'chest')]
    ARM = armatur('Glob', bones)

    def droppe(v):
        uz = v.z
        rr = 1 + 0.2 * max(0, -uz) ** 1.5 * (1 - max(0, -uz) ** 8)
        x, y = v.x * 0.48 * rr, v.y * 0.44 * rr
        z = 0.41 * (1 + uz)
        if z < 0.12:
            z = 0.12 * (z / 0.12) ** 1.8
        if uz > 0.6:
            t = (uz - 0.6) / 0.4
            z += 0.1 * t ** 2
            y += 0.07 * t ** 2.5
        return V((x, y, z))
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=28, radius=1)
    uvl = bm.loops.layers.uv.new('UVMap')
    for v in bm.verts:
        v.co = droppe(v.co.copy())
    for f in bm.faces:
        fr = f.calc_center_median().y < -0.02
        for l in f.loops:
            p = (l.vert.co - hc) / hr
            l[uvl].uv = (cl(0.5 + p.x / 2.2), cl(0.5 + p.z / 2.6)) if fr else (0.02, 0.02)
    kropp = _obj('kropp', bm, M['ansikte'])
    C = {'hips': 0.08, 'spine': 0.3, 'chest': 0.48, 'head': 0.72}
    vg = {n: kropp.vertex_groups.new(name=n) for n in C}
    for v in kropp.data.vertices:
        z = v.co.z
        w = {n: max(0.0, 1 - abs(z - c) / 0.27) for n, c in C.items()}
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
    # små armar (samma material och färg som kroppen)
    for s, x in (('l', 1), ('r', -1)):
        bmA = bmesh.new()
        bmesh.ops.create_uvsphere(bmA, u_segments=16, v_segments=10, radius=1)
        uvA = bmA.loops.layers.uv.new('UVMap')
        for f in bmA.faces:
            for l in f.loops:
                l[uvA].uv = (0.02, 0.02)
        a = _obj(f'arm_{s}', bmA, M['ansikte'], loc=(0.48 * x, -0.05, 0.33), scale=(0.11, 0.1, 0.085))
        put(a, f'hand_{s}')
    # pöl runt foten, glansbubblor och ett grässtrå med en daggdroppe på toppen
    put(torus('pol', 0.47, 0.06, (0, 0, 0.035), M['har'], scale=(1.05, 0.98, 0.5), rseg=8, seg=40), 'hips')
    for i, (x, y, z, r) in enumerate(((0.3, -0.25, 0.62, 0.035), (0.36, -0.2, 0.52, 0.02), (-0.4, -0.05, 0.25, 0.03), (0.15, 0.35, 0.5, 0.04), (-0.25, 0.3, 0.7, 0.03))):
        put(sphere(f'bubbla{i}', r, (x, y, z), M['har2'], seg=10, rings=6), 'chest' if z > 0.5 else 'spine')
    BLAD = mat('blad', '#6ac04a', 0.6)
    topp = V((0, 0.06, 0.92))
    put(tube('stjalk', curve(topp, topp + V((0, 0, 0.06)), topp + V((0.02, -0.02, 0.1)), 6), 0.01, BLAD), 'head')
    for x in (1, -1):
        b = outline(f'blad{x}', [(0, 0), (0.04, 0.03), (0.08, 0.02), (0.1, 0.0), (0.06, -0.015), (0.02, -0.01)], 0.008, (0, 0, 0), BLAD, bevel=0.003)
        b.location = tuple(topp + V((0.01 * x, -0.02, 0.09)))
        b.rotation_euler = (0, R(-25 if x > 0 else 205), R(-20 * x))
        put(b, 'head')
    put(sphere('dagg', 0.03, tuple(topp + V((0.06, -0.03, 0.12))), M['glod2'], scale=(1, 1, 1.2), seg=12, rings=8), 'head')

    ready = {}
    k = gor(ready)
    R0 = {}
    A = {}
    A['idle'] = {0: R0, 12: k(hips__scl=(1.05, 0.94, 1.05), head=(-3, 0, 0)), 24: k(hips__scl=(0.97, 1.04, 0.97), head=(3, 0, 2)), 36: k(hips__scl=(1.04, 0.95, 1.04), head=(-2, 0, -2)), 48: R0}
    A['attack'] = {0: R0,
                   9: k(hips__scl=(1.22, 0.72, 1.22), spine=(-10, 0, 0), chest=(-10, 0, 0), hand_l=(0, 0, -30), hand_r=(0, 0, 30)),
                   15: varld(k(hips__scl=(0.84, 1.24, 0.84), hips__w=(0, -0.35, 0.12), spine=(20, 0, 0), chest=(16, 0, 0), head=(8, 0, 0), hand_l=(-60, 0, 20), hand_r=(-60, 0, -20))),
                   19: varld(k(hips__scl=(1.25, 0.75, 1.25), hips__w=(0, -0.42, 0.0), spine=(8, 0, 0), chest=(6, 0, 0))),
                   25: varld(k(hips__scl=(0.95, 1.06, 0.95), hips__w=(0, -0.2, 0.0))),
                   30: k(hips__scl=(1.04, 0.96, 1.04)),
                   36: R0}
    A['hit'] = {0: R0, 3: varld(k(hips__scl=(1.18, 0.78, 1.18), hips__w=(0, 0.08, 0), spine=(-14, 0, 0), chest=(-14, 0, 0), head=(-10, 0, 0), hand_l=(0, 0, 40), hand_r=(0, 0, -40))),
                8: k(hips__scl=(0.92, 1.1, 0.92), spine=(5, 0, 0)), 12: k(hips__scl=(1.04, 0.96, 1.04)), 16: R0}
    A['dod'] = {0: R0, 6: k(hips__scl=(0.85, 1.2, 0.85), head=(-10, 0, 0), hand_l=(0, 0, 50), hand_r=(0, 0, -50)),
                14: k(hips__scl=(1.55, 0.35, 1.55), spine=(4, 0, 0), hand_l=(0, 0, -30), hand_r=(0, 0, 30)),
                20: k(hips__scl=(1.75, 0.2, 1.75), hand_l=(0, 0, -40), hand_r=(0, 0, 40)),
                36: k(hips__scl=(1.75, 0.2, 1.75), hand_l=(0, 0, -40), hand_r=(0, 0, 40))}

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
os.makedirs(os.path.dirname(os.path.abspath(UT)), exist_ok=True)
export(os.path.abspath(UT))
