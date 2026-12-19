# Bygger Den sjunkna kryptans monster i samma animestil som Gröndalsängarnas (monster.py):
#   blender -b --python tools/blender/monster_krypta.py -- skeleton|wraith|gloomglob|warden [ut.glb]
# Ansiktena ritas först: python tools/blender/ansikte_krypta.py
# Figuren tittar mot -Y (blir +Z i three.js), Z uppåt, fötterna på z = 0, figurens vänstra sida är +X.
# Benens lokala X-axel följer världens X (som i monster.py): +X vrider "framåt/nedåt" för uppåtpekande ben och bakåt för nedåtpekande.
# Armar och vapen poseras med rikta(), som vrider ett ben så att det pekar åt en riktning i världen.
# Hjälpfunktionerna är kopierade ur monster.py (den filen har sidoeffekter och importeras inte).
import sys, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy, bmesh
from mathutils import Vector, Matrix, Quaternion, Euler
from fabrik import *
from fabrik import _obj
from detalj import qrot

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['gloomglob']
NAMN = args[0]
UT = args[1] if len(args) > 1 else os.path.join(HERE, '..', 'stilprov', 'modeller', f'h_{NAMN}.glb')
reset()
random.seed(7)

# ---------------- färger (kallt lila och blått ljus; samma som ansikte_krypta.py)
FARG = {
    'skeleton': dict(ben='#ece2cc', ben2='#b8aa8e', ben3='#8a7c66', glod='#6ad8ff', rost='#9a5a36', rost2='#5e3424', jarn='#4a4654', trim='#8e7a52',
                     tyg='#4e3a6a', tyg2='#2e2242', lader='#4a3024', tra='#5a4232', hal='#1c1626'),
    'wraith': dict(kapa='#2c3254', kapa2='#1a1e36', kapa3='#4a5488', kant='#7a88c0', hud='#c8d8f0', klo='#d8eeff', glod='#8ae6ff', kedja='#5a5e72',
                   is_='#b8f0ff', hal='#05060c'),
    'gloomglob': dict(hud='#3e2656', mork='#24143a', ljus='#7a4e9a', glod='#d88aff', glod2='#9af0ff', ben='#e6dcc8', vax='#d8ccb0', vax2='#a89a80',
                      klo='#160a20'),
    'warden': dict(ben='#ddd0b6', ben2='#aa9a7e', ben3='#7a6c58', glod='#c47aff', jarn='#3a3646', jarn2='#24222e', trim='#7a6a8a', tyg='#3a1e4a',
                   tyg2='#22102c', kedja='#5e5a6a', kropp='#1e1626', lader='#3a2620', hal='#160e20'),
}[NAMN]
M = {}


def mt(n, col, rough=0.6, metal=0.0, emit=None, strength=3.0):
    M[n] = mat(n, col, rough, metal, emit, strength)
    return M[n]


def cl(x):
    return min(0.995, max(0.005, x))


ANSIKTE = os.path.join(HERE, 'ansikten', NAMN + '.jpg')
M['ansikte'] = tex_mat('ansikte', ANSIKTE)


def form(name, hc, hr, deform, m, seg=36, rings=24, front=lambda c: c.y < 0.25, bak=True):
    """Sfär i huvudets enhetsmått, formad av deform(v) och med ansiktsbilden projicerad framifrån (som i monster.py).
    Baksidan får bildens vänstra kantremsa (u ≈ 0) med samma höjd, så toningen fortsätter runt huvudet."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=1)
    uv = bm.loops.layers.uv.new('UVMap')
    for v in bm.verts:
        v.co = V(deform(v.co.copy()))
    for f in bm.faces:
        fr = front(f.calc_center_median())
        for l in f.loops:
            x, y, z = l.vert.co
            l[uv].uv = (cl(0.5 + x / 2.2), cl(0.5 + z / 2.6)) if fr else ((0.005, cl(0.5 + z / 2.6)) if bak else (0.02, 0.02))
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
DELAR = {}  # ben -> delar som slås ihop till ett objekt per ben på slutet (färre noder i spelet)


def put(ob, bone):
    DELAR.setdefault(bone, []).append(ob)
    return ob


def fast(ob, bone):
    """Fäster direkt i nuvarande pose (vapen som läggs i handen i vilaposen)."""
    attach(ob, ARM, bone)
    return ob


def tofs(name, p0, p1, p2, w, m, bone, n=7, flat=0.45, nsec=6):
    pts = curve(V(p0), V(p1), V(p2), n)
    ws = [w * (0.7 + 0.3 * min(1, t * 4)) * (1 - t) ** 0.8 for t in (i / (n - 1) for i in range(n))]
    ws[-1] = 0
    return put(strand(name, pts, ws, m, flat=flat, nsec=nsec), bone)


def toward(ob, d):
    ob.rotation_euler = V(d).normalized().to_track_quat('Z', 'Y').to_euler()
    return ob


def vikta(ob, bones, k=4.0, n=2):
    """Mjuk hud: varje hörn får vikter från de n närmaste benen (avstånd till benets linje)."""
    segs = {b: (ARM.data.bones[b].head_local.copy(), ARM.data.bones[b].tail_local.copy()) for b in bones}
    vg = {b: ob.vertex_groups.new(name=b) for b in bones}
    mw = ob.matrix_world.copy()
    for v in ob.data.vertices:
        p = mw @ v.co
        ds = []
        for b, (a, c) in segs.items():
            ab = c - a
            t = max(0.0, min(1.0, (p - a).dot(ab) / max(ab.length_squared, 1e-9)))
            ds.append(((a + ab * t - p).length, b))
        ds.sort()
        top = ds[:n]
        ws = [1 / max(d, 1e-3) ** k for d, _ in top]
        s = sum(ws)
        for (d, b), w in zip(top, ws):
            vg[b].add([v.index], w / s, 'REPLACE')
    ob.parent = ARM
    ob.modifiers.new('arm', 'ARMATURE').object = ARM
    return ob


def samla():
    """Slår ihop delarna per ben och fäster dem (i vilaposen)."""
    satt({})
    for bone, obs in DELAR.items():
        ob = join(f'del_{bone}', obs) if len(obs) > 1 else obs[0]
        if len(obs) == 1:
            apply_mods(ob)
        attach(ob, ARM, bone)
    DELAR.clear()


# ---------------- poser och rörelser
def satt(pose):
    for pb in ARM.pose.bones:
        pb.rotation_euler = [R(a) for a in pose.get(pb.name, (0, 0, 0))]
        pb.location = pose.get(pb.name + '.loc', (0, 0, 0))
        pb.scale = pose.get(pb.name + '.scl', (1, 1, 1))
    bpy.context.view_layer.update()


def varld(pose):
    """'<ben>.w' = förflyttning i världen (x, y, z) → '<ben>.loc' i benets egna mått (med föräldrarnas pose)."""
    p = dict(pose)
    w = {k[:-2]: p.pop(k) for k in list(p) if k.endswith('.w')}
    if not w:
        return p
    for pb in ARM.pose.bones:  # föräldrar före barn
        if pb.name not in w:
            continue
        satt(p)
        rest = pb.bone.matrix_local
        if pb.parent:
            A = pb.parent.matrix @ (pb.parent.bone.matrix_local.inverted() @ rest)
        else:
            A = rest
        p[pb.name + '.loc'] = tuple(A.to_3x3().inverted() @ V(w[pb.name]))
    return p


def rikta(pose, n, dirv, vrid=0.0):
    """Vrider benet n (från vilan) så att det pekar mot dirv i världen; vrid = extra vridning runt benet i grader."""
    pose[n] = (0, 0, 0)
    satt(pose)
    pb = ARM.pose.bones[n]
    M0 = pb.matrix.to_3x3().normalized()
    dl = (M0.inverted() @ V(dirv)).normalized()
    q = V((0, 1, 0)).rotation_difference(dl)
    if vrid:
        q = q @ Quaternion((0, 1, 0), R(vrid))
    e = q.to_euler('XYZ', Euler([R(a) for a in SENAST.get(n, (0, 0, 0))]))  # nära förra nyckeln: inga hopp i interpoleringen
    pose[n] = tuple(math.degrees(a) for a in e)
    SENAST[n] = pose[n]
    satt(pose)
    return pose


SENAST = {}  # senaste vinklarna per ben (nollställs för varje rörelse)
VAPEN = {}  # ben -> (vapnets riktning, vapnets platta normal) i benets egna mått, från vilaposen


def minns_vapen(bone, ob):
    """Sparar hur vapnet sitter i handen (anropas i vilaposen direkt efter hall())."""
    pb = ARM.pose.bones[bone]
    Mb = pb.matrix.to_3x3().normalized().inverted()
    mw = ob.matrix_world.to_3x3().normalized()
    VAPEN[bone] = ((Mb @ mw.col[2]).normalized(), (Mb @ mw.col[1]).normalized())


def grepp(pose, n, D, N=(1, 0, 0)):
    """Vrider handen n så att vapnet pekar mot D med platta sidan mot N (i världen)."""
    s, nn = VAPEN[n]
    pose[n] = (0, 0, 0)
    satt(pose)
    M0 = ARM.pose.bones[n].matrix.to_3x3().normalized()
    D = V(D).normalized()
    N = (V(N) - D * V(N).dot(D)).normalized()
    nn = (nn - s * nn.dot(s)).normalized()
    Mt = Matrix((D, N, D.cross(N))).transposed()
    Ml = Matrix((s, nn, s.cross(nn))).transposed()
    q = (M0.inverted() @ Mt @ Ml.inverted()).to_quaternion()
    e = q.to_euler('XYZ', Euler([R(a) for a in SENAST.get(n, (0, 0, 0))]))
    pose[n] = tuple(math.degrees(a) for a in e)
    SENAST[n] = pose[n]
    satt(pose)
    return pose


def yz(phi, x=0.0):
    """Riktning i figurens sidoplan: phi = 0 rakt fram, 90 rakt upp, -90 rakt ned, 180 rakt bak; x = åt sidan (figurens vänster +)."""
    return V((x, -math.cos(R(phi)), math.sin(R(phi))))


ARMORDNING = ['shoulder_l', 'upperarm_l', 'forearm_l', 'hand_l', 'shoulder_r', 'upperarm_r', 'forearm_r', 'hand_r']


def G(D, N=(1, 0, 0)):
    """Värde i riktn: vrid handen så att vapnet pekar mot D (se grepp)."""
    return ('g', V(D), V(N))


def ps(base, riktn=None, mal=None, fri=()):
    """En pose: base (vinklar, '<ben>.w' i världen), riktn = {ben: riktning} för armarna, mal = fötternas förflyttning."""
    p = varld(base)
    satt(p)
    for n in ARMORDNING + [b for b in (riktn or {}) if b not in ARMORDNING]:
        if riktn and n in riktn:
            r_ = riktn[n]
            if isinstance(r_, tuple) and r_ and r_[0] == 'g':
                grepp(p, n, r_[1], r_[2])
            else:
                rikta(p, n, r_)
    return fot(p, mal, fri) if BEN else p


def tvabent(J, hb, jaw, extra=()):
    """Skelett för tvåbenta: J har vänstra sidans leder (x > 0); högra speglas."""
    global ARM
    B = [('hips', J['pelvis'], J['spine'], None), ('spine', J['spine'], J['chest'], 'hips'), ('chest', J['chest'], J['neck'], 'spine'),
         ('neck', J['neck'], J['headb'], 'chest'), ('head', J['headb'], hb, 'neck'), ('jaw', jaw[0], jaw[1], 'head')]
    for s, x in (('l', 1), ('r', -1)):
        m = lambda p: V((p[0] * x, p[1], p[2]))
        B += [(f'shoulder_{s}', m(J['skuldra']), m(J['sh']), 'chest'), (f'upperarm_{s}', m(J['sh']), m(J['el']), f'shoulder_{s}'),
              (f'forearm_{s}', m(J['el']), m(J['wr']), f'upperarm_{s}'), (f'hand_{s}', m(J['wr']), m(J['pa']), f'forearm_{s}'),
              (f'thigh_{s}', m(J['hip']), m(J['kn']), 'hips'), (f'shin_{s}', m(J['kn']), m(J['an']), f'thigh_{s}'), (f'foot_{s}', m(J['an']), m(J['to']), f'shin_{s}')]
        BEN.append((f'thigh_{s}', f'shin_{s}', f'foot_{s}'))
    B += list(extra)
    ARM = armatur(NAMN.capitalize(), B)
    return {k: V(v) for k, v in J.items()}


def spegel(p, x):
    return V((p[0] * x, p[1], p[2]))


def rattad(ob, zdir, fwd, pos):
    """Sätter objektets +Z längs zdir och -Y mot fwd, origo i pos (i världen)."""
    z = V(zdir).normalized()
    y = -(V(fwd) - z * V(fwd).dot(z)).normalized()
    x = y.cross(z)
    Mx = Matrix((x, y, z)).transposed().to_4x4()
    Mx.translation = V(pos)
    ob.matrix_world = Mx
    return ob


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


BEN = []  # (b1, b2, b3) benkedjor som står kvar på marken


def fot(pose, mal=None, fri=()):
    """IK: fötterna står kvar där de stod i vila (plus mal[ben] i världen), utom benen i fri."""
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


def hall(ob, bone, zdir, fwd=(0, -1, 0), off=0.0):
    """Lägger vapnet i handen i nuvarande pose: +Z längs zdir, greppet (origo) mitt på handbenet."""
    pb = ARM.pose.bones[bone]
    grip = (pb.head + pb.tail) / 2
    z = V(zdir).normalized()
    f = V(fwd)
    y = (f - z * f.dot(z)).normalized()
    x = y.cross(z)
    Mx = Matrix((x, y, z)).transposed().to_4x4()
    Mx.translation = grip - z * off
    ob.matrix_world = Mx
    return fast(ob, bone)


def ytpunkt(deform, d, ut=0.0):
    """Punkt på en deformerad enhetssfär i riktningen d (för detaljer som ska sitta på ytan)."""
    d = V(d).normalized()
    p = V(deform(d.copy()))
    return p + (p - V(deform(V((0, 0, 0))))).normalized() * ut


# =====================================================================================
if NAMN == 'gloomglob':
    # Dysterklumpen: daggklumpens kropp, 1,55 gånger större, mörkt lila med glödande runor, en dödskalle som skymtar inuti,
    # ett smält gravljus på huvudet, ben som sticker ut och en pöl av dy med runring.
    s = 1.55
    F = FARG
    mt('hud', F['hud'], 0.35)
    mt('har', F['mork'], 0.3)
    mt('har_ljus', F['ljus'], 0.3)
    mt('glod', F['glod'], 0.3, 0, F['glod'], 5)
    mt('glod_mjuk', F['glod'], 0.3, 0, F['glod'], 1.6)
    mt('flamma', F['glod2'], 0.3, 0, F['glod2'], 6)
    mt('ben', F['ben'], 0.5)
    mt('vax', F['vax'], 0.7)
    mt('vax_mork', F['vax2'], 0.7)
    mt('klo', F['klo'], 0.4)
    hr = 0.47 * s
    hc = V((0, 0, 0.42 * s))
    bones = [('hips', (0, 0, 0.0), (0, 0, 0.2 * s), None), ('spine', (0, 0, 0.2 * s), (0, 0, 0.38 * s), 'hips'), ('chest', (0, 0, 0.38 * s), (0, 0, 0.55 * s), 'spine'),
             ('head', (0, 0, 0.55 * s), (0, 0, 0.92 * s), 'chest'),
             ('hand_l', (0.38 * s, -0.02 * s, 0.4 * s), (0.55 * s, -0.06 * s, 0.3 * s), 'chest'), ('hand_r', (-0.38 * s, -0.02 * s, 0.4 * s), (-0.55 * s, -0.06 * s, 0.3 * s), 'chest'),
             ('pol', (0, 0, 0), (0, -0.2, 0), None), ('irrbloss', (0, 0.1, 0.9 * s), (0, 0.1, 1.0 * s), 'chest')]
    ARM = armatur('Gloomglob', bones)

    def droppe(v, s=s):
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
        # lite knölig, lite trött och nedsjunken åt sidorna
        z *= 1 - 0.06 * max(0, abs(v.x) - 0.3)
        return V((x * s, y * s, z * s))
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=36, v_segments=26, radius=1)
    uvl = bm.loops.layers.uv.new('UVMap')
    for v in bm.verts:
        v.co = droppe(v.co.copy())
    for f in bm.faces:
        fr = f.calc_center_median().y < -0.02
        for l in f.loops:
            p = (l.vert.co - hc) / hr
            l[uvl].uv = (cl(0.5 + p.x / 2.2), cl(0.5 + p.z / 2.6)) if fr else (0.005, cl(0.5 + p.z / 2.6))
    kropp = _obj('kropp', bm, M['ansikte'])
    C = {'hips': 0.08 * s, 'spine': 0.3 * s, 'chest': 0.48 * s, 'head': 0.72 * s}
    vg = {n: kropp.vertex_groups.new(name=n) for n in C}
    for v in kropp.data.vertices:
        z = v.co.z
        w = {n: max(0.0, 1 - abs(z - c) / (0.27 * s)) for n, c in C.items()}
        if z < C['hips']:
            w['hips'] = 1
        if z > C['head']:
            w['head'] = 1
        sm = sum(w.values())
        for n, x in w.items():
            if x > 0:
                vg[n].add([v.index], x / sm, 'REPLACE')
    kropp.parent = ARM
    kropp.modifiers.new('arm', 'ARMATURE').object = ARM
    S_ = lambda d, ut=0.0, bone=None: ytpunkt(droppe, d, ut)
    # små armar med tre klor
    for side, x in (('l', 1), ('r', -1)):
        bmA = bmesh.new()
        bmesh.ops.create_uvsphere(bmA, u_segments=14, v_segments=9, radius=1)
        uvA = bmA.loops.layers.uv.new('UVMap')
        for f in bmA.faces:
            for l in f.loops:
                l[uvA].uv = (0.005, 0.42)
        put(_obj(f'arm_{side}', bmA, M['ansikte'], loc=(0.48 * x * s, -0.06 * s, 0.33 * s), scale=(0.12 * s, 0.1 * s, 0.085 * s)), f'hand_{side}')
        for i in range(3):
            c = cone(f'klo_{side}{i}', 0.022 * s, 0, 0.09 * s, (0.56 * x * s, (-0.1 - 0.04 * (i - 1)) * s, (0.3 - 0.015 * abs(i - 1)) * s), M['klo'], seg=6)
            toward(c, (x * 0.6, -0.3 + 0.35 * (i - 1), -0.7))
            put(c, f'hand_{side}')
    # pölen av dy med en glödande runring och bubblor
    put(torus('pol', 0.5 * s, 0.07 * s, (0, 0, 0.03), M['har'], scale=(1.08, 1.0, 0.45), rseg=8, seg=36), 'pol')
    put(cone('polyta', 0.62 * s, 0.62 * s, 0.012, (0, 0, 0.012), M['har'], scale=(1.08, 1.0, 1), seg=36), 'pol')
    put(torus('runring', 0.56 * s, 0.008 * s, (0, 0, 0.02), M['glod_mjuk'], scale=(1.08, 1.0, 1), rseg=4, seg=48), 'pol')
    for i in range(8):  # runtecken på ringen: små korsande streck
        a = i * 2 * math.pi / 8 + 0.2
        c = V((math.cos(a) * 0.56 * s * 1.08, math.sin(a) * 0.56 * s, 0.022))
        t = V((-math.sin(a), math.cos(a), 0))
        put(tube(f'runstreck{i}', [c - t * 0.04 * s, c + t * 0.04 * s], 0.006 * s, M['glod_mjuk'], nsec=4), 'pol')
        put(tube(f'runstreck2_{i}', [c + V((math.cos(a), math.sin(a), 0)) * 0.035 * s, c - V((math.cos(a), math.sin(a), 0)) * 0.035 * s], 0.006 * s, M['glod_mjuk'], nsec=4), 'pol')
    for i, (x, y, r) in enumerate(((0.55, -0.35, 0.04), (-0.62, -0.2, 0.03), (0.3, 0.6, 0.035), (-0.45, 0.5, 0.025))):
        put(sphere(f'polbubbla{i}', r * s, (x * s, y * s, 0.03), M['har_ljus'], scale=(1, 1, 0.6), seg=10, rings=6), 'pol')
    # rinnande droppar längs kroppens nedre del, och slemtrådar ner i pölen
    for i, (ax, ay, az) in enumerate(((0.85, -0.45, -0.15), (-0.8, -0.5, -0.3), (0.7, 0.5, -0.05), (-0.75, 0.45, -0.2))):
        p = S_(V((ax, ay, az)), -0.004)
        nn = V((ax, ay, 0)).normalized() * 0.012
        put(strand(f'droppe{i}', [p + V((0, 0, 0.04 * s)), p + nn + V((0, 0, -0.03 * s)), p + nn * 1.6 + V((0, 0, -0.08 * s)), p + nn * 1.4 + V((0, 0, -0.11 * s))],
                   [0.016 * s, 0.022 * s, 0.02 * s, 0], M['har_ljus'], flat=0.9, nsec=6), 'hips' if az < -0.1 else 'spine')
    for i, ang in enumerate((40, 140, 220, 310)):
        a = R(ang)
        p0 = V((math.cos(a) * 0.62 * s * 0.48, math.sin(a) * 0.55 * s * 0.44, 0.1 * s))
        put(strand(f'slemtrad{i}', curve(p0, p0 * 1.25 + V((0, 0, -0.03 * s)), p0 * 1.5 + V((0, 0, -0.09 * s)), 6), [0.035 * s, 0.03 * s, 0.025 * s, 0.02 * s, 0.018 * s, 0.03 * s], M['har'], flat=0.7), 'hips')
    # glödande runor på sidorna och baksidan (framsidans runor sitter i ansiktsbilden)
    for i, (az, el, bone) in enumerate(((120, 0.15, 'spine'), (160, 0.45, 'chest'), (200, 0.05, 'spine'), (240, 0.4, 'chest'), (180, -0.3, 'hips'), (90, 0.55, 'head'), (270, 0.6, 'head'))):
        a = R(az)
        d = V((math.sin(a) * math.cos(el), -math.cos(a) * math.cos(el), math.sin(el)))
        p = S_(d, 0.004)
        n_ = (p - V((0, 0, 0.42 * s))).normalized()
        t1 = n_.cross(V((0, 0, 1))).normalized()
        t2 = n_.cross(t1).normalized()
        g = 0.06 * s
        streck = [[t2 * g, -t2 * g], [t2 * g, t1 * g * 0.8], [V((0, 0, 0)), t1 * g * 0.8 - t2 * g]] if i % 2 else [[t1 * -g * 0.7 + t2 * g, t1 * g * 0.7 - t2 * g], [t1 * g * 0.7 + t2 * g, -t1 * g * 0.7 - t2 * g], [-t1 * g * 0.7, t1 * g * 0.7]]
        for j, (a_, b_) in enumerate(streck):
            put(tube(f'runa{i}_{j}', [p + a_, p + (a_ + b_) / 2 + n_ * 0.006, p + b_], 0.009 * s, M['glod'], nsec=4), bone)
    # ett lårben som sticker ut ur högra sidan och ett revben ur ryggen (resterna av en äventyrare)
    pb0 = S_(V((-0.9, 0.05, -0.15)), -0.05 * s)
    pb1 = pb0 + V((-0.26, 0.06, 0.2)) * s
    put(tube('lårben', [pb0, pb1], 0.03 * s, M['ben'], nsec=8), 'spine')
    for e in (pb1,):
        for k in (-1, 1):
            put(sphere(f'benknopp{k}', 0.035 * s, tuple(e + V((0.0, k * 0.025 * s, 0.01 * s))), M['ben'], seg=10, rings=6), 'spine')
    r0 = S_(V((0.25, 0.9, 0.35)), -0.03 * s)
    put(strand('revben', curve(r0, r0 + V((0.1, 0.12, 0.18)) * s, r0 + V((0.25, 0.08, 0.32)) * s, 7), [0.02 * s] * 6 + [0.006 * s], M['ben'], flat=0.6), 'chest')
    r1 = S_(V((-0.15, 0.95, 0.15)), -0.03 * s)
    put(strand('revben2', curve(r1, r1 + V((-0.06, 0.12, 0.12)) * s, r1 + V((-0.2, 0.1, 0.26)) * s, 7), [0.018 * s] * 6 + [0.006 * s], M['ben'], flat=0.6), 'chest')
    # ett smält gravljus på huvudet med lila låga (som daggklumpens grässtrå)
    topp = V((0.06 * s, 0.05 * s, 0.9 * s))
    vx = []
    vx.append(cone('ljus', 0.075 * s, 0.065 * s, 0.2 * s, tuple(topp + V((0, 0, 0.09 * s))), M['vax'], seg=12))
    vx.append(cone('ljusfot', 0.11 * s, 0.085 * s, 0.035 * s, tuple(topp + V((0, 0, 0.0))), M['vax_mork'], seg=12))
    for i, (a, L) in enumerate(((0.3, 0.09), (1.9, 0.13), (3.4, 0.06), (4.6, 0.11))):
        p = topp + V((math.cos(a) * 0.07 * s, math.sin(a) * 0.065 * s, 0.19 * s))
        vx.append(strand(f'vaxdropp{i}', [p, p + V((math.cos(a) * 0.012, math.sin(a) * 0.012, -L * s * 0.5)), p + V((math.cos(a) * 0.014, math.sin(a) * 0.014, -L * s))],
                         [0.022 * s, 0.02 * s, 0.0], M['vax'], flat=0.7, nsec=6))
    vx.append(cone('veke', 0.006 * s, 0.004 * s, 0.04 * s, tuple(topp + V((0, 0, 0.21 * s))), M['klo'], seg=5))
    ljus = group('gravljus', vx)
    ljus.rotation_euler = (R(-8), R(10), 0)
    put(ljus, 'head')
    fl = sphere('laga', 0.04 * s, tuple(topp + V((0.012 * s, -0.004 * s, 0.27 * s))), M['flamma'], scale=(0.9, 0.9, 1.7), seg=12, rings=8)
    put(fl, 'head')
    put(sphere('laga_kärna', 0.022 * s, tuple(topp + V((0.012 * s, -0.012 * s, 0.25 * s))), M['glod'], scale=(1, 1, 1.4), seg=10, rings=6), 'head')
    # irrbloss som svävar bakom
    for i, (x, y, z, r) in enumerate(((0.58, 0.2, -0.12, 0.04), (-0.55, 0.3, -0.02, 0.032), (0.25, 0.5, 0.08, 0.028))):
        put(sphere(f'irrbloss{i}', r * s, (x * s, 0.1 + y * s, 0.9 * s + z * s), M['flamma'] if i != 1 else M['glod'], seg=10, rings=6), 'irrbloss')
    samla()

    R0 = {}
    k = gor(R0)
    A = {}
    A['idle'] = {0: R0, 12: k(hips__scl=(1.05, 0.95, 1.04), head=(-3, 0, 0), irrbloss__loc=(0, 0.05, 0), irrbloss=(0, 8, 0)),
                 24: k(hips__scl=(0.97, 1.03, 0.97), head=(3, 0, 2), irrbloss__loc=(0, -0.04, 0), irrbloss=(0, -6, 0)),
                 36: k(hips__scl=(1.04, 0.96, 1.03), head=(-2, 0, -2), irrbloss__loc=(0, 0.03, 0), irrbloss=(0, 4, 0)), 48: R0}
    # attack: tryck ihop, kasta sig framåt (träffen bild 16 av 36 = 44 %), plaska ut mot målet, glid tillbaka
    A['attack'] = {0: R0,
                   9: k(hips__scl=(1.22, 0.72, 1.22), spine=(-12, 0, 0), chest=(-10, 0, 0), head=(-6, 0, 0), hand_l=(0, 0, -30), hand_r=(0, 0, 30)),
                   14: varld(k(hips__scl=(0.86, 1.22, 0.86), hips__w=(0, -0.42 * s, 0.14 * s), spine=(20, 0, 0), chest=(16, 0, 0), head=(8, 0, 0), hand_l=(-60, 0, 20), hand_r=(-60, 0, -20))),
                   16: varld(k(hips__scl=(1.12, 0.86, 1.12), hips__w=(0, -0.5 * s, 0.04 * s), spine=(18, 0, 0), chest=(14, 0, 0), head=(4, 0, 0), hand_l=(-70, 0, 10), hand_r=(-70, 0, -10))),
                   20: varld(k(hips__scl=(1.28, 0.72, 1.28), hips__w=(0, -0.5 * s, 0.0), spine=(8, 0, 0), chest=(6, 0, 0))),
                   26: varld(k(hips__scl=(0.95, 1.06, 0.95), hips__w=(0, -0.22 * s, 0.0))),
                   31: k(hips__scl=(1.04, 0.96, 1.04)),
                   36: R0}
    A['hit'] = {0: R0, 3: varld(k(hips__scl=(1.18, 0.78, 1.18), hips__w=(0, 0.1 * s, 0), spine=(-14, 0, 0), chest=(-14, 0, 0), head=(-12, 0, 0), hand_l=(0, 0, 40), hand_r=(0, 0, -40))),
                8: k(hips__scl=(0.92, 1.1, 0.92), spine=(5, 0, 0)), 12: k(hips__scl=(1.04, 0.96, 1.04)), 15: R0}
    A['dod'] = {0: R0, 6: k(hips__scl=(0.85, 1.2, 0.85), head=(-12, 0, 0), hand_l=(0, 0, 50), hand_r=(0, 0, -50)),
                14: k(hips__scl=(1.5, 0.38, 1.5), spine=(4, 0, 0), hand_l=(0, 0, -30), hand_r=(0, 0, 30), irrbloss__loc=(0, -0.3, 0), irrbloss__scl=(0.5, 0.5, 0.5)),
                22: k(hips__scl=(1.7, 0.22, 1.7), hand_l=(0, 0, -40), hand_r=(0, 0, 40), irrbloss__loc=(0, -0.6, 0), irrbloss__scl=(0.05, 0.05, 0.05), pol__scl=(1.25, 1.25, 1)),
                36: k(hips__scl=(1.72, 0.2, 1.72), hand_l=(0, 0, -40), hand_r=(0, 0, 40), irrbloss__loc=(0, -0.6, 0), irrbloss__scl=(0.02, 0.02, 0.02), pol__scl=(1.3, 1.3, 1))}
    # attack2 (förmågan Sug): sträcker sig upp, lutar sig bakåt och suger in med armarna ut (pulserar)
    sug = lambda sc, lut: k(hips__scl=sc, spine=(-lut, 0, 0), chest=(-lut, 0, 0), head=(-lut * 0.6, 0, 0), hand_l=(-30, 0, -50), hand_r=(-30, 0, 50))
    A['attack2'] = {0: R0, 8: k(hips__scl=(1.15, 0.8, 1.15), spine=(8, 0, 0), chest=(8, 0, 0)), 14: sug((0.88, 1.18, 0.88), 12), 18: sug((0.94, 1.1, 0.94), 10),
                    22: sug((0.86, 1.2, 0.86), 13), 26: sug((0.95, 1.08, 0.95), 9), 30: sug((0.88, 1.16, 0.88), 12), 36: k(hips__scl=(1.1, 0.88, 1.1)), 42: R0}

elif NAMN == 'skeleton':
    # Bengångaren: tvåbent skelettkrigare med stor animeskalle, rostig hjälm med ett avbrutet horn, rostigt axelskydd,
    # trasig lila mantel och höftskynke, en blå själslåga i bröstkorgen, rostigt hackigt svärd och en sprucken rundsköld.
    F = FARG
    mt('ben', F['ben'], 0.55)
    mt('ben_mork', F['ben2'], 0.6)
    mt('ben_skugga', F['ben3'], 0.65)
    mt('glod', F['glod'], 0.3, 0, F['glod'], 5)
    mt('glod_mjuk', F['glod'], 0.3, 0, F['glod'], 1.5)
    mt('rost', F['rost'], 0.7, 0.55)
    mt('rost_mork', F['rost2'], 0.75, 0.55)
    mt('jarn', F['jarn'], 0.45, 0.75)
    mt('trim', F['trim'], 0.4, 0.75)
    mt('tyg', F['tyg'], 0.85)
    mt('tyg_mork', F['tyg2'], 0.9)
    mt('lader', F['lader'], 0.7)
    mt('tra', F['tra'], 0.85)
    mt('halor', F['hal'], 0.9)
    hr = 0.195
    hc = V((0, -0.03, 1.8))
    U = lambda p: hc + V(p) * hr
    J = tvabent(dict(pelvis=(0, 0.01, 1.0), spine=(0, 0.03, 1.2), chest=(0, 0.0, 1.4), neck=(0, 0.01, 1.57), headb=(0, 0.0, 1.63),
                     skuldra=(0.05, 0.01, 1.5), sh=(0.21, 0.02, 1.5), el=(0.33, 0.06, 1.23), wr=(0.39, 0.0, 0.99), pa=(0.41, -0.04, 0.89),
                     hip=(0.11, 0.01, 0.96), kn=(0.13, -0.04, 0.54), an=(0.14, 0.03, 0.11), to=(0.14, -0.13, 0.03)),
                (0, -0.03, 2.0), (U((0, -0.2, -0.5)), U((0, -0.95, -0.85))), [('sjal', (0, -0.03, 1.3), (0, -0.03, 1.42), 'chest')])
    B_, Bm, Bs = M['ben'], M['ben_mork'], M['ben_skugga']

    def skelettben(name, a, b, r, bone, k0=0.0, k1=0.0, m=None, nsec=7):
        a, b = V(a), V(b)
        put(tube(name, [a, a.lerp(b, 0.5) + (b - a).cross(V((1, 0, 0))).normalized() * r * 0.15, b], r, m or B_, nsec=nsec), bone)
        for kk, p in ((k0, a), (k1, b)):
            if kk:
                put(sphere(name + f'_knopp{kk}', kk, tuple(p), m or B_, seg=10, rings=7), bone)

    # ---- skallen med ansiktsbilden, munhåla och underkäke
    def skalleform(v):
        x, y, z = v
        if z < 0:
            t = -z
            x *= 1 - 0.32 * t ** 1.6
            y = y * (1 - 0.12 * t ** 1.6)
            z *= 1.04
        if y < 0:
            y *= 0.9
        else:
            y *= 1.06
        return V((x * 0.98, y, z * 0.94))
    put(form('skalle', hc, hr, skalleform, M['ansikte'], seg=30, rings=20, front=lambda c: c.y < 0.2), 'head')
    put(sphere('munhala', hr, tuple(U((0, -0.48, -0.7))), M['halor'], scale=(0.4, 0.2, 0.15), seg=12, rings=7), 'head')
    kake = []
    kpts = [U(p) for p in ((0.62, -0.26, -0.32), (0.64, -0.55, -0.64), (0.42, -0.82, -0.79), (0, -0.93, -0.83), (-0.42, -0.82, -0.79), (-0.64, -0.55, -0.64), (-0.62, -0.26, -0.32))]
    kake.append(strand('underkake', kpts, [0.1 * hr, 0.13 * hr, 0.14 * hr, 0.15 * hr, 0.14 * hr, 0.13 * hr, 0.1 * hr], B_, side=(0, 0, 1), flat=0.5, nsec=8))
    for i in range(6):
        x = -0.3 + i * 0.12
        tp = U((x, -0.9 + 0.35 * x * x, -0.67))
        kake.append(cone(f'undertand{i}', 0.05 * hr, 0.012 * hr, 0.13 * hr, tuple(tp), M['ben'], seg=6))
    put(group('kake', kake), 'jaw')
    # ---- rostig hjälm: kalott över pannan, kantband, kam, nitar, ett helt horn och ett avbrutet
    hj, zr, rr = shell('hjalm', 1.09 * hr, M['rost'], cut=0.36, scale=(1.0, 1.04, 0.95), thick=0.018, seg=24, rings=12)
    hj.location = tuple(hc + V((0, 0.01, 0.0)))
    put(hj, 'head')
    put(torus('hjalmkant', rr * 1.0, 0.016, tuple(hc + V((0, 0.01, zr + 0.004))), M['rost_mork'], scale=(1.0, 1.04, 1), rseg=5, seg=28), 'head')
    put(strand('hjalmkam', curve(U((0, -1.0, 0.55)), U((0, -0.4, 1.35)), U((0, 0.9, 0.75)), 8), [0.035] * 7 + [0.02], M['rost_mork'], side=(1, 0, 0), flat=0.35, nsec=6), 'head')
    for i in range(10):
        a = math.pi * (0.1 + 0.8 * i / 9)
        put(sphere(f'hjalmnit{i}', 0.011, tuple(hc + V((math.cos(a) * rr * 1.01, -math.sin(a) * rr * 1.05, zr + 0.02))), M['trim'], seg=6, rings=4), 'head')
    for x, hel in ((1, True), (-1, False)):
        b0 = U((0.8 * x, 0.05, 0.62))
        pts = curve(b0, b0 + V((0.16 * x, -0.02, 0.06)), b0 + V((0.2 * x, -0.1, 0.3)), 9 if hel else 4)
        ws = [0.045 * (1 - i / 9) ** 0.8 for i in range(len(pts))]
        if hel:
            ws[-1] = 0
        put(strand(f'horn{x}', pts, ws, M['ben_mork'], flat=1.0, nsec=7), 'head')
        if not hel:  # avbruten yta
            put(sphere('hornbrott', 0.028, tuple(pts[-1]), M['ben_skugga'], scale=(1, 1, 0.45), seg=8, rings=4), 'head')
        put(torus(f'hornring{x}', 0.046, 0.009, tuple(b0 + V((0.02 * x, 0, 0.01))), M['trim'], rot=(0, 90 * x - 20 * x, 0), rseg=4, seg=12), 'head')
    # ---- nacke, ryggrad (mjuk hud), bröstkorg med revben, nyckelben och själslåga
    for i in range(3):
        t = (i + 0.5) / 3
        p = J['neck'].lerp(J['headb'], t) + V((0, 0.01, 0))
        put(cone(f'halskota{i}', 0.03, 0.028, 0.022, tuple(p), Bm, seg=8), 'neck')
    kotor = []
    for i in range(7):
        z = 0.99 + i * 0.065
        kotor.append(cone(f'kota{i}', 0.036, 0.032, 0.034, (0, 0.04, z), Bm if i % 2 else B_, seg=8))
        kotor.append(box(f'taggutskott{i}', (0.016, 0.05, 0.022), (0, 0.075, z), B_, rot=(-25, 0, 0), bevel=0))
    rygg = join('ryggrad', kotor)
    vikta(rygg, ['hips', 'spine', 'chest'])
    bredd = [0.15, 0.175, 0.19, 0.185, 0.17]
    for i in range(5):
        z = 1.54 - i * 0.062
        w = bredd[i]
        flyt = i >= 3
        for x in (1, -1):
            th = [R(15 + (130 if flyt else 150) * j / 8) for j in range(9)]
            pts = [V((x * w * math.sin(a), 0.1 * math.cos(a) - 0.02, z - 0.07 * (a - R(15)) / R(150))) for a in th]
            put(tube(f'revben{i}{x}', pts, 0.0135, B_, nsec=6), 'chest')
    put(box('brostben', (0.045, 0.025, 0.2), (0, -0.115, 1.43), B_, rot=(-8, 0, 0), bevel=0.006), 'chest')
    for x in (1, -1):
        skelettben(f'nyckelben{x}', (0.04 * x, -0.1, 1.53), (0.19 * x, -0.01, 1.52), 0.014, 'chest')
        sk = sphere(f'skulderblad{x}', 0.09, (0.11 * x, 0.09, 1.44), Bm, scale=(0.75, 0.22, 1.0), seg=10, rings=6)
        sk.rotation_euler = (R(-10), 0, R(-15 * x))
        put(sk, 'chest')
    put(sphere('sjal', 0.055, (0, -0.03, 1.38), M['glod'], scale=(1, 0.9, 1.5), seg=12, rings=8), 'sjal')
    put(sphere('sjal_yttre', 0.085, (0, -0.03, 1.4), M['glod_mjuk'], scale=(1, 0.85, 1.35), seg=12, rings=8), 'sjal')
    put(cone('sjal_spets', 0.04, 0, 0.12, (0, -0.03, 1.5), M['glod'], seg=8), 'sjal')
    # ---- bäcken, bälte, höftplåtar och trasigt höftskynke
    for x in (1, -1):
        il = sphere(f'hoftben{x}', 0.085, (0.085 * x, 0.02, 1.0), Bm, scale=(1.0, 0.45, 0.8), seg=12, rings=7)
        il.rotation_euler = (0, R(25 * x), R(-20 * x))
        put(il, 'hips')
    put(box('korsben', (0.07, 0.05, 0.09), (0, 0.05, 0.96), B_, bevel=0.01), 'hips')
    put(torus('balte', 0.15, 0.022, (0, 0.01, 1.04), M['lader'], scale=(1.0, 0.82, 1), rseg=5, seg=24), 'hips')
    put(box('spanne', (0.07, 0.025, 0.06), (0, -0.125, 1.04), M['rost'], bevel=0.008), 'hips')
    put(box('spannetagg', (0.012, 0.03, 0.04), (0, -0.14, 1.04), M['jarn'], bevel=0), 'hips')
    trasig = [(-0.09, 0), (0.09, 0), (0.1, -0.22), (0.07, -0.3), (0.04, -0.24), (0.01, -0.33), (-0.03, -0.25), (-0.06, -0.31), (-0.1, -0.2)]
    sk1 = outline('skynke_fram', trasig, 0.012, (0, -0.13, 1.02), M['tyg'], rot=(-6, 0, 0), bevel=0)
    put(sk1, 'hips')
    sk2 = outline('skynke_bak', [(x * 1.25, z * 1.3) for x, z in trasig], 0.012, (0, 0.12, 1.02), M['tyg_mork'], rot=(8, 0, 0), bevel=0)
    put(sk2, 'hips')
    for x in (1, -1):
        s_ = 'l' if x > 0 else 'r'
        pl = outline(f'hoftplat{x}', [(-0.075, 0), (0.075, 0), (0.07, -0.17), (0, -0.21), (-0.07, -0.17)], 0.014, (0, 0, 0), M['rost'], bevel=0.004)
        pl.location = (0.15 * x, -0.05, 1.0)
        pl.rotation_euler = (R(-10), R(-14 * x), R(-62 * x))
        put(pl, f'thigh_{s_}')
        put(sphere(f'hoftplatnit{x}', 0.012, (0.16 * x, -0.07, 0.99), M['trim'], seg=6, rings=4), f'thigh_{s_}')
    # ---- armar och händer
    for s_, x in (('l', 1), ('r', -1)):
        sh, el, wr, pa = spegel(J['sh'], x), spegel(J['el'], x), spegel(J['wr'], x), spegel(J['pa'], x)
        skelettben(f'overarm_{s_}', sh, el, 0.028, f'upperarm_{s_}', 0.042, 0.0)
        put(sphere(f'armbage_{s_}', 0.034, tuple(el), B_, seg=10, rings=7), f'forearm_{s_}')
        fa = (wr - el).normalized()
        sid = fa.cross(V((0, -1, 0))).normalized()
        for j, rr_ in ((-1, 0.019), (1, 0.015)):
            put(tube(f'underarm_{s_}{j}', [el + sid * 0.012 * j, wr + sid * 0.014 * j], rr_, B_, nsec=6), f'forearm_{s_}')
        put(sphere(f'handled_{s_}', 0.026, tuple(wr), Bm, seg=8, rings=6), f'hand_{s_}')
        d = (pa - wr).normalized()
        inn = V((-x, 0, 0))
        fram = d.cross(inn).normalized() * x
        palm = sphere(f'handflata_{s_}', 0.04, tuple(wr + d * 0.04), Bm, scale=(0.6, 1.0, 1.15), seg=10, rings=6)
        palm.rotation_euler = qrot(d) and [R(a) for a in qrot(d)]
        put(palm, f'hand_{s_}')
        for i in range(4):
            b0 = wr + d * 0.07 + fram * (i - 1.5) * 0.018
            pts = [b0, b0 + d * 0.035, b0 + d * 0.05 + inn * 0.025, b0 + d * 0.03 + inn * 0.045]
            put(tube(f'finger_{s_}{i}', pts, 0.009, B_, nsec=5), f'hand_{s_}')
        tb = wr + d * 0.035 + fram * 0.035
        put(tube(f'tumme_{s_}', [tb, tb + d * 0.02 + fram * 0.015, tb + d * 0.04 + inn * 0.02], 0.01, B_, nsec=5), f'hand_{s_}')
    # rostigt axelskydd på vänster axel (sköldarmen), två lameller, kant, nitar och en spets
    sh = J['sh']
    ax = []
    d1, z1, r1 = shell('axel', 0.125, M['rost'], cut=-0.05, scale=(1.0, 1.12, 0.78), thick=0.016, seg=22, rings=10)
    ax.append(d1)
    ax.append(torus('axelkant', r1 * 1.0, 0.012, (0, 0, z1), M['rost_mork'], scale=(1.0, 1.12, 1), rseg=5, seg=24))
    d2, z2, r2 = shell('axel2', 0.118, M['rost_mork'], cut=-0.05, scale=(1.0, 1.12, 0.6), thick=0.014, seg=22, rings=8)
    d2.location = (0, 0, -0.065)
    ax.append(d2)
    ax.append(cone('axelspets', 0.026, 0, 0.11, (0, 0, 0.1), M['jarn'], seg=7))
    for i in range(7):
        a = math.pi * (0.15 + 0.7 * i / 6)
        ax.append(sphere(f'axelnit{i}', 0.01, (r1 * 1.0 * math.sin(a) * 0.0 + math.cos(a) * r1 * 0.0 + r1 * math.sin(a) * 1.0, -math.cos(a) * r1 * 1.1, z1 + 0.018), M['trim'], seg=6, rings=4))
    put(group('axelskydd', ax, loc=tuple(sh + V((0.035, 0, 0.05))), rot=(0, 40, 0)), 'upperarm_l')
    # rostigt armskydd på höger underarm
    el, wr = spegel(J['el'], -1), spegel(J['wr'], -1)
    put(cone('armskydd', 0.032, 0.042, 0.17, tuple(el.lerp(wr, 0.55)), M['rost'], rot=qrot(wr - el), seg=10), 'forearm_r')
    for t in (0.25, 0.85):
        put(torus(f'armskyddband{t}', 0.036 + 0.008 * t, 0.006, tuple(el.lerp(wr, t)), M['jarn'], rot=qrot(wr - el), rseg=4, seg=12), 'forearm_r')
    # sned läderrem över bröstet med spänne
    rem = [V((0.17, -0.06, 1.53)), V((0.02, -0.2, 1.33)), V((-0.14, -0.1, 1.08))]
    put(strand('brostrem', curve(*rem, 9), [0.022] * 9, M['lader'], side=(0.5, 0.0, 0.85), flat=0.25, nsec=6), 'chest')
    put(box('remspanne', (0.04, 0.012, 0.035), tuple(curve(*rem, 9)[4] + V((0, -0.008, 0))), M['rost'], rot=(0, 30, 0), bevel=0), 'chest')
    # trasig mantel på ryggen
    bm = bmesh.new()
    cols, rows = 7, 6
    vs = []
    for r_ in range(rows + 1):
        t = r_ / rows
        row = []
        for c in range(cols + 1):
            u = c / cols - 0.5
            L = 1.0 - (0.28 if c % 2 else 0.0) - (0.12 if c in (2, 5) else 0)
            tt = t * L
            row.append(bm.verts.new((u * (0.34 + 0.12 * tt), 0.1 + 0.08 * tt + 0.03 * math.sin(u * 9 + tt * 4), 1.54 - 0.62 * tt)))
        vs.append(row)
    for r_ in range(rows):
        for c in range(cols):
            bm.faces.new((vs[r_][c], vs[r_][c + 1], vs[r_ + 1][c + 1], vs[r_ + 1][c]))
    put(_obj('mantel', bm, M['tyg'], solid=0.01), 'chest')
    # ---- ben och fötter
    for s_, x in (('l', 1), ('r', -1)):
        hp, kn, an, to = spegel(J['hip'], x), spegel(J['kn'], x), spegel(J['an'], x), spegel(J['to'], x)
        skelettben(f'larben_{s_}', hp, kn, 0.035, f'thigh_{s_}', 0.048, 0.0, nsec=8)
        put(sphere(f'knaled_{s_}', 0.04, tuple(kn), B_, seg=10, rings=7, scale=(1.1, 1, 1)), f'shin_{s_}')
        put(sphere(f'knaskal_{s_}', 0.022, tuple(kn + V((0, -0.035, 0.01))), Bm, seg=8, rings=5), f'shin_{s_}')
        put(tube(f'skenben_{s_}', [kn, an], 0.027, B_, nsec=7), f'shin_{s_}')
        put(tube(f'vadben_{s_}', [kn + V((0.02 * x, 0.015, -0.03)), an + V((0.018 * x, 0.012, 0.02))], 0.011, Bm, nsec=5), f'shin_{s_}')
        put(sphere(f'fotled_{s_}', 0.032, tuple(an), B_, seg=8, rings=6), f'foot_{s_}')
        put(sphere(f'hal_{s_}', 0.035, tuple(an + V((0, 0.03, -0.06))), B_, scale=(0.9, 1.2, 0.8), seg=8, rings=6), f'foot_{s_}')
        put(sphere(f'mellanfot_{s_}', 0.045, tuple(an + V((0, -0.06, -0.06))), Bm, scale=(1.0, 1.3, 0.5), seg=10, rings=6), f'foot_{s_}')
        for i in range(4):
            b0 = an + V(((i - 1.5) * 0.022, -0.1, -0.07))
            put(tube(f'ta_{s_}{i}', [b0, b0 + V(((i - 1.5) * 0.006, -0.05, -0.012)), b0 + V(((i - 1.5) * 0.008, -0.08, -0.03))], 0.009, B_, nsec=5), f'foot_{s_}')
    # rostig knäskål på vänster knä
    kp, _, _ = shell('knaskydd', 0.05, M['rost'], cut=-0.1, scale=(1, 1, 0.8), thick=0.01, seg=14, rings=6)
    kp.location = tuple(J['kn'] + V((0, -0.03, 0.01)))
    kp.rotation_euler = (R(-80), 0, 0)
    put(kp, 'shin_l')
    samla()

    # ---- vapnen: rostigt hackigt svärd och en sprucken rundsköld, lagda i händerna i vilaposen
    def svard():
        L, b = 0.86, 0.042
        kl = [(-b, 0), (b, 0), (b, 0.22), (b * 0.55, 0.25), (b * 0.95, 0.29), (b * 0.95, 0.52), (b * 0.6, 0.55), (b * 0.9, 0.6), (b * 0.8, L * 0.86), (0, L),
              (-b * 0.85, L * 0.84), (-b, 0.45), (-b * 0.7, 0.42), (-b, 0.38)]
        obs = [outline('klinga', kl, 0.016, (0, 0, 0), M['jarn'], bevel=0.004)]
        obs.append(box('ranna', (0.016, 0.019, L * 0.62), (0, 0, L * 0.38), M['rost_mork'], bevel=0))
        for i, (x, z, r) in enumerate(((0.02, 0.15, 0.02), (-0.015, 0.33, 0.016), (0.012, 0.6, 0.018))):
            obs.append(sphere(f'rostflack{i}', r, (x, 0, z), M['rost'], scale=(1, 0.55, 1.4), seg=8, rings=5))
        obs.append(outline('parer', [(-0.13, 0.0), (-0.05, 0.03), (0.05, 0.03), (0.13, 0.0), (0.15, 0.04), (0.11, -0.03), (-0.11, -0.03), (-0.15, 0.04)], 0.04, (0, 0, 0), M['rost'], bevel=0.006))
        obs.append(cone('grepp', 0.02, 0.018, 0.17, (0, 0, -0.1), M['lader'], seg=8))
        obs.append(sphere('knapp', 0.032, (0, 0, -0.2), M['rost_mork'], seg=10, rings=6))
        return group('svard', obs)

    def skold():
        r = 0.27
        obs = [cone('skoldplankor', r, r, 0.035, (0, 0, 0), M['tra'], rot=(90, 0, 0), seg=20)]
        obs.append(torus('skoldkant', r, 0.02, (0, 0, 0), M['jarn'], rot=(90, 0, 0), rseg=5, seg=24))
        bu, _, _ = shell('skoldbuckla', 0.075, M['rost'], cut=0.0, thick=0.01, seg=14, rings=6)
        bu.rotation_euler = (R(90), 0, 0)
        bu.location = (0, -0.017, 0)
        obs.append(bu)
        for i, z in enumerate((-0.15, 0.15)):
            obs.append(box(f'skoldband{i}', (2 * math.sqrt(r * r - z * z) - 0.02, 0.012, 0.035), (0, -0.02, z), M['rost_mork'], bevel=0))
        for i in range(8):
            a = i * math.pi / 4 + 0.2
            obs.append(sphere(f'skoldnit{i}', 0.012, (math.cos(a) * r * 0.86, -0.022, math.sin(a) * r * 0.86), M['trim'], seg=6, rings=4))
        obs.append(box('spricka', (0.012, 0.04, 0.2), (0.12, -0.002, -0.04), M['halor'], rot=(0, 22, 0), bevel=0))
        for i in range(3):  # klösmärken i ljus färg
            obs.append(box(f'klos{i}', (0.008, 0.04, 0.14), (-0.13 + i * 0.03, -0.004, 0.04 - i * 0.02), M['ben_mork'], rot=(0, -20, 0), bevel=0))
        return group('skold', obs)

    ready = {'hips.w': (0, 0.02, -0.05), 'spine': (6, 0, 0), 'chest': (4, 0, 0), 'neck': (-4, 0, 0), 'head': (-8, 0, 0)}
    k = gor(ready)
    VAKT = {'upperarm_l': (0.3, -0.45, -0.85), 'forearm_l': (-0.2, -0.95, 0.12), 'hand_l': (-0.2, -0.95, 0.0),
            'upperarm_r': (-0.25, -0.2, -0.95), 'forearm_r': yz(-12, -0.15), 'hand_r': yz(-20, -0.1)}
    STEG = {'thigh_l': (0, -0.12, 0), 'thigh_r': (0, 0.12, 0)}
    SENAST.clear()
    R0 = ps(ready, VAKT, STEG)
    satt(R0)
    sv = svard()
    hall(sv, 'hand_r', yz(62, -0.18), fwd=(1, 0, 0))
    minns_vapen('hand_r', sv)
    sk = skold()
    pb = ARM.pose.bones['forearm_l']
    rattad(sk, (0, 0.1, 1), (0.45, -0.9, 0.0), pb.head.lerp(pb.tail, 0.55) + V((0.075, -0.02, 0.0)))
    fast(sk, 'forearm_l')
    satt({})

    A = {}
    SENAST.clear()
    A['idle'] = {0: R0,
                 12: ps(k(chest=(6, 0, 0), head=(-10, 0, 5), jaw=(10, 0, 0), hips__w=(0, 0.02, -0.07), sjal__scl=(1.15, 1.15, 1.15)), dict(VAKT, forearm_r=yz(-6, -0.15)), STEG),
                 24: ps(k(chest=(4, 0, 0), head=(-6, 0, -3), jaw=(2, 0, 0), sjal__scl=(0.92, 0.92, 0.92)), VAKT, STEG),
                 36: ps(k(chest=(5, 0, 0), head=(-9, 0, 2), jaw=(8, 0, 0), hips__w=(0, 0.02, -0.065), sjal__scl=(1.12, 1.12, 1.12)), dict(VAKT, forearm_r=yz(-8, -0.15)), STEG),
                 48: R0}
    # attack: svärdet upp bakom huvudet, kliv fram och hugg ner framåt (träffen bild 16 av 36 = 44 %), följ igenom, tillbaka
    SENAST.clear()
    SKOLD = {'upperarm_l': (0.45, -0.3, -0.85), 'forearm_l': (0.25, -0.95, 0.15), 'hand_l': (0.25, -0.95, 0.0)}
    A['attack'] = {0: R0,
                   8: ps(k(hips__w=(0, 0.07, -0.04), spine=(-6, -10, 0), chest=(-10, -16, 0), head=(-2, 14, 0), jaw=(14, 0, 0)),
                         dict(SKOLD, upperarm_r=(-0.25, 0.25, 0.95), forearm_r=yz(150, -0.1), hand_r=G(yz(205, -0.05))), dict(STEG, thigh_l=(0, -0.08, 0.0))),
                   11: ps(k(hips__w=(0, 0.02, -0.06), spine=(-4, -12, 0), chest=(-8, -18, 0), head=(-4, 16, 0), jaw=(18, 0, 0)),
                          dict(SKOLD, upperarm_r=(-0.25, 0.3, 0.93), forearm_r=yz(158, -0.1), hand_r=G(yz(215, -0.05))), dict(STEG, thigh_l=(0, -0.2, 0.08))),
                   14: ps(k(hips__w=(0, -0.2, -0.09), spine=(14, 8, 0), chest=(14, 12, 0), head=(-14, -8, 0), jaw=(30, 0, 0)),
                          dict(SKOLD, upperarm_r=yz(60, -0.15), forearm_r=yz(55, -0.1), hand_r=G(yz(80, -0.05))), dict(STEG, thigh_l=(0, -0.34, 0.03))),
                   16: ps(k(hips__w=(0, -0.28, -0.12), spine=(20, 12, 0), chest=(18, 16, 0), head=(-18, -10, 0), jaw=(32, 0, 0)),
                          dict(SKOLD, upperarm_r=yz(5, -0.12), forearm_r=yz(-15, -0.05), hand_r=G(yz(-12, 0.02))), dict(STEG, thigh_l=(0, -0.38, 0))),
                   20: ps(k(hips__w=(0, -0.3, -0.14), spine=(24, 16, 0), chest=(20, 20, 0), head=(-20, -12, 0), jaw=(26, 0, 0)),
                          dict(SKOLD, upperarm_r=yz(-40, -0.2), forearm_r=yz(-55, -0.1), hand_r=G(yz(-50, 0.02))), dict(STEG, thigh_l=(0, -0.38, 0))),
                   26: ps(k(hips__w=(0, -0.24, -0.11), spine=(18, 10, 0), chest=(14, 12, 0), head=(-14, -6, 0), jaw=(12, 0, 0)),
                          dict(SKOLD, upperarm_r=yz(-60, -0.2), forearm_r=yz(-50, -0.12), hand_r=G(yz(-30, -0.05))), dict(STEG, thigh_l=(0, -0.38, 0))),
                   31: ps(k(hips__w=(0, -0.06, -0.06)), dict(VAKT, forearm_r=yz(-25, -0.15), hand_r=G(yz(30, -0.12))), dict(STEG, thigh_l=(0, -0.2, 0.05))),
                   36: R0}
    SENAST.clear()
    A['hit'] = {0: R0,
                3: ps(k(hips__w=(0, 0.1, -0.03), spine=(-10, 0, 0), chest=(-14, 0, 8), head=(-20, 0, -14), jaw=(30, 0, 0), sjal__scl=(1.3, 1.3, 1.3)),
                      dict(VAKT, upperarm_r=(-0.5, 0.0, -0.85), forearm_r=yz(-40, -0.4), upperarm_l=(0.5, -0.2, -0.8)), {'thigh_l': (0, -0.1, 0), 'thigh_r': (0, 0.16, 0)}),
                8: ps(k(hips__w=(0, 0.06, -0.04), spine=(-2, 0, 0), chest=(-4, 0, 3), head=(-12, 0, -6), jaw=(12, 0, 0)), VAKT, {'thigh_l': (0, -0.11, 0), 'thigh_r': (0, 0.14, 0)}),
                15: R0}
    # död: rycker till, knäna viker sig, faller ihop till en hög ben med skallen bredvid
    SENAST.clear()
    hog = dict(thigh_l=(-102, 0, 20), shin_l=(34, 0, 0), foot_l=(-20, 0, 0), thigh_r=(-95, 0, -28), shin_r=(40, 0, 0), foot_r=(-20, 0, 0))
    HOGARMAR = {'upperarm_l': (0.7, -0.35, -0.6), 'forearm_l': (0.8, -0.5, -0.3), 'hand_l': (0.8, -0.5, -0.4),
                'upperarm_r': (-0.75, -0.3, -0.6), 'forearm_r': (-0.6, -0.75, -0.25), 'hand_r': (-0.5, -0.8, -0.3)}
    A['dod'] = {0: R0,
                5: ps(k(hips__w=(0, 0.1, -0.03), spine=(-12, 0, 0), chest=(-16, 0, 6), head=(-24, 0, -10), jaw=(34, 0, 0), sjal__scl=(1.4, 1.4, 1.4)),
                      dict(VAKT, upperarm_r=(-0.5, 0.0, -0.85), upperarm_l=(0.5, -0.2, -0.8)), {'thigh_l': (0, -0.1, 0), 'thigh_r': (0, 0.16, 0)}),
                12: ps(k(hips__w=(0, 0.04, -0.42), spine=(24, 0, 0), chest=(20, 0, 4), head=(18, 0, 8), jaw=(20, 0, 0), sjal__scl=(0.6, 0.6, 0.6)),
                       {'upperarm_l': (0.4, -0.2, -0.9), 'forearm_l': (0.3, -0.5, -0.8), 'upperarm_r': (-0.4, -0.1, -0.9), 'forearm_r': (-0.3, -0.5, -0.8)}, STEG),
                20: ps(k(hips__w=(0, 0.06, -0.82), hips=(10, 0, 0), spine=(30, 0, 0), chest=(26, 0, 0), head=(40, 0, 20), jaw=(28, 0, 0), sjal__scl=(0.1, 0.1, 0.1), **hog),
                       HOGARMAR, fri=('thigh_l', 'thigh_r')),
                26: ps(k(hips__w=(0, 0.06, -0.85), hips=(12, 0, 0), spine=(34, 0, 0), chest=(28, 0, 0), head=(40, 0, 30), head__w=(0.16, -0.12, -0.12), jaw=(34, 0, 0),
                         sjal__scl=(0.01, 0.01, 0.01), **hog), HOGARMAR, fri=('thigh_l', 'thigh_r')),
                36: ps(k(hips__w=(0, 0.06, -0.85), hips=(12, 0, 0), spine=(34, 0, 0), chest=(28, 0, 0), head=(40, 0, 34), head__w=(0.18, -0.14, -0.14), jaw=(34, 0, 0),
                         sjal__scl=(0.01, 0.01, 0.01), **hog), HOGARMAR, fri=('thigh_l', 'thigh_r'))}

elif NAMN == 'wraith':
    # Tomhetsanden: svävande spöke i trasig kåpa och huva, inga ben (kåpan slutar i flikar), långa klor, kall blå glöd,
    # avslitna bojor med kedjor, isbildning på axeln och glödande slingor under kåpan.
    F = FARG
    mt('kapa', F['kapa'], 0.85)
    mt('kapa_mork', F['kapa2'], 0.9)
    mt('kapa_ljus', F['kapa3'], 0.85)
    mt('kapa_inne', F['hal'], 0.95, 0, F['glod'], 0.12)  # svag kall glöd inne i huvan och under kåpan
    mt('hud', F['hud'], 0.5)
    mt('klo', F['klo'], 0.3, 0, F['glod'], 0.6)
    mt('glod', F['glod'], 0.3, 0, F['glod'], 5)
    mt('glod_mjuk', F['glod'], 0.3, 0, F['glod'], 2.4)
    mt('is_glod', F['is_'], 0.15, 0, F['glod'], 3.0)
    mt('kedja', F['kedja'], 0.4, 0.8)
    mt('is', F['is_'], 0.2, 0, F['is_'], 1.1)
    hr = 0.18
    hc = V((0, -0.07, 1.88))
    U = lambda p: hc + V(p) * hr
    Jw = dict(skuldra=(0.06, 0.0, 1.58), sh=(0.23, 0.02, 1.58), el=(0.4, 0.05, 1.32), wr=(0.5, -0.02, 1.08), pa=(0.54, -0.09, 0.96))
    B = [('hips', (0, 0, 1.0), (0, 0, 1.2), None), ('spine', (0, 0, 1.2), (0, 0, 1.42), 'hips'), ('chest', (0, 0, 1.42), (0, 0, 1.62), 'spine'),
         ('neck', (0, -0.02, 1.62), (0, -0.05, 1.73), 'chest'), ('head', (0, -0.05, 1.73), (0, -0.07, 2.08), 'neck'),
         ('kapa1', (0, 0.0, 1.0), (0, 0.03, 0.66), 'hips'), ('kapa2', (0, 0.03, 0.66), (0, 0.07, 0.38), 'kapa1'), ('kapa3', (0, 0.07, 0.38), (0, 0.12, 0.14), 'kapa2')]
    for s_, x in (('l', 1), ('r', -1)):
        B += [(f'shoulder_{s_}', spegel(Jw['skuldra'], x), spegel(Jw['sh'], x), 'chest'), (f'upperarm_{s_}', spegel(Jw['sh'], x), spegel(Jw['el'], x), f'shoulder_{s_}'),
              (f'forearm_{s_}', spegel(Jw['el'], x), spegel(Jw['wr'], x), f'upperarm_{s_}'), (f'hand_{s_}', spegel(Jw['wr'], x), spegel(Jw['pa'], x), f'forearm_{s_}')]
    B.append(('isbult', (-0.56, -0.12, 0.93), (-0.58, -0.22, 0.9), 'hand_r'))
    ARM = armatur('Wraith', B)

    def trasig_ror(name, a, b, r0, r1, m, seg=12, flik=0.05, rows=3, solid=0.008):
        """Öppet rör (ärm) från a till b som vidgas från r0 till r1 och slutar i flikar."""
        a, b = V(a), V(b)
        L = (b - a).length
        q = (b - a).normalized().to_track_quat('Z', 'Y')
        bm = bmesh.new()
        rings = []
        for i in range(rows + 1):
            t = i / rows
            r = r0 + (r1 - r0) * t ** 1.5
            rings.append([bm.verts.new(q @ V((math.cos(2 * math.pi * c / seg) * r, math.sin(2 * math.pi * c / seg) * r,
                                               t * L + (flik if c % 2 == 0 else -flik * 0.25) * t ** 3)) + a) for c in range(seg)])
        for i in range(rows):
            for c in range(seg):
                bm.faces.new((rings[i][c], rings[i][(c + 1) % seg], rings[i + 1][(c + 1) % seg], rings[i + 1][c]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return _obj(name, bm, m, solid=solid)

    # ---- kåpan: vidgar sig nedåt och slutar i flikar av olika längd, släpar lite bakåt; mjuk hud på kåpans ben
    cols, rows = 20, 10
    bm = bmesh.new()
    vs = []
    for r_ in range(rows + 1):
        t = r_ / rows
        row = []
        for c in range(cols):
            a = 2 * math.pi * c / cols
            lang = c % 2 == 0
            zb = (0.1 if lang else 0.42) + 0.06 * math.sin(c * 1.7)
            z = 1.62 + (zb - 1.62) * t
            rad = 0.16 + 0.07 * min(1, t * 4) + 0.2 * t ** 1.6 + (0.03 * t ** 2 if lang else -0.02 * t ** 2)
            row.append(bm.verts.new((math.sin(a) * rad, -math.cos(a) * rad * 0.86 + 0.14 * t ** 2 + 0.03 * math.sin(a * 3 + t * 5) * t, z)))
        vs.append(row)
    for r_ in range(rows):
        for c in range(cols):
            bm.faces.new((vs[r_][c], vs[r_][(c + 1) % cols], vs[r_ + 1][(c + 1) % cols], vs[r_ + 1][c]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    kapa = _obj('kapa', bm, M['kapa'], solid=0.014)
    kapa.data.materials.append(M['kapa_inne'])
    kapa.modifiers['solid'].material_offset = 1
    apply_mods(kapa)
    vikta(kapa, ['hips', 'spine', 'chest', 'kapa1', 'kapa2', 'kapa3'], k=3)
    # glödande fållkant (följer flikarna) och mörkt tomrum inuti
    fall = [V((math.sin(2 * math.pi * c / cols) * (0.16 + 0.07 + 0.2 + (0.03 if c % 2 == 0 else -0.02)),
               -math.cos(2 * math.pi * c / cols) * (0.16 + 0.07 + 0.2 + (0.03 if c % 2 == 0 else -0.02)) * 0.86 + 0.14 + 0.03 * math.sin(2 * math.pi * c / cols * 3 + 5),
               (0.1 if c % 2 == 0 else 0.42) + 0.06 * math.sin(c * 1.7))) for c in range(cols + 1)]
    fk = tube('fallkant', fall, 0.012, M['glod_mjuk'], nsec=4)
    vikta(fk, ['kapa2', 'kapa3'], k=3)
    put(sphere('tomrum', 0.3, (0, 0.08, 0.62), M['kapa_inne'], scale=(1.0, 0.9, 1.4), seg=12, rings=8), 'kapa2')
    # spökslingor som hänger ut under kåpan
    for i, (x, y) in enumerate(((0.1, -0.05), (-0.12, 0.05), (0.02, 0.16))):
        p0 = V((x, y + 0.1, 0.45))
        put(strand(f'slinga{i}', curve(p0, p0 + V((x * 1.5, 0.08, -0.22)), p0 + V((x * 0.5 - 0.06 * (i - 1), 0.22, -0.4)), 8),
                   [0.05, 0.05, 0.045, 0.04, 0.03, 0.022, 0.012, 0], M['glod_mjuk'], flat=0.8, nsec=6), 'kapa3')
    # ---- axelmantel (kortare, ljusare lager med flikar) och släpande remsor
    cols2, rows2 = 16, 4
    bm = bmesh.new()
    vs = []
    for r_ in range(rows2 + 1):
        t = r_ / rows2
        row = []
        for c in range(cols2):
            a = 2 * math.pi * c / cols2
            zb = 1.2 if c % 2 == 0 else 1.38
            rad = 0.12 + 0.24 * t ** 0.8
            row.append(bm.verts.new((math.sin(a) * rad * 1.08, -math.cos(a) * rad * 0.9 + 0.03 * t, 1.7 + (zb - 1.7) * t)))
        vs.append(row)
    for r_ in range(rows2):
        for c in range(cols2):
            bm.faces.new((vs[r_][c], vs[r_][(c + 1) % cols2], vs[r_ + 1][(c + 1) % cols2], vs[r_ + 1][c]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mant = _obj('axelmantel', bm, M['kapa'], solid=0.012)
    mant.data.materials.append(M['kapa_mork'])
    mant.modifiers['solid'].material_offset = 1
    put(mant, 'chest')
    for i, (x, L) in enumerate(((0.14, 0.7), (-0.1, 0.85), (0.02, 0.6), (-0.2, 0.5))):
        p0 = V((x, 0.2, 1.5))
        tofs(f'remsa{i}', p0, p0 + V((x * 0.3, 0.12, -L * 0.4)), p0 + V((x * 0.6, 0.18 + 0.04 * i, -L)), 0.05, M['kapa_mork'] if i % 2 else M['kapa'], 'chest', n=7, flat=0.2)
    # ---- huvudet: mörkt ansikte inne i en spetsig huva med mörkt foder
    put(form('ansikte_klot', hc, hr, lambda v: V((v.x * 0.98, v.y * 0.7 - 0.42, v.z * 1.0)), M['ansikte'], seg=26, rings=16, front=lambda c: c.y < -0.3, bak=False), 'head')
    def huvform(x, y, z):
        if z > 0.2:  # spetsig huva som faller bakåt
            y += 0.55 * (z - 0.2) ** 2
            z += 0.35 * (z - 0.2) ** 2
        if z < -0.3:  # huvan går över i mantelns krage
            x *= 1 + 0.4 * (-z - 0.3)
        return V((x * 1.32, y * 1.3 - 0.05, z * 1.32 + 0.05))
    oppning = lambda x, z: (x / 0.7) ** 2 + ((z + 0.04) / 0.7) ** 2  # < 1 = öppningen framtill (elliptisk)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=26, v_segments=16, radius=1)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y < -0.2 and oppning(v.co.x, v.co.z) < 1], context='VERTS')
    for v in bm.verts:
        v.co = huvform(*v.co)
    huva = _obj('huva', bm, M['kapa'], loc=tuple(hc), scale=(hr,) * 3, solid=0.15)
    huva.data.materials.append(M['kapa_inne'])
    huva.modifiers['solid'].material_offset = 1
    put(huva, 'head')
    # huvans fållade kant runt öppningen och frostkristaller
    kant = []
    for i in range(17):
        a = 2 * math.pi * i / 16
        x, z = 0.74 * math.sin(a), -0.04 + 0.74 * math.cos(a)
        kant.append(hc + huvform(x, -math.sqrt(max(0.0, 1 - x * x - z * z)), z) * hr)
    put(tube('huvkant', kant, 0.011, M['kapa_ljus'], nsec=5), 'head')
    for i, (p, sc) in enumerate(((U((0.85, 0.3, 1.0)), 1.0), (U((0.6, 0.6, 1.25)), 0.7), (U((1.05, 0.1, 0.6)), 0.6))):
        c = crystal(f'huvis{i}', 0.03 * sc, tuple(p), M['is'], h=2.4)
        toward(c, (0.6, 0.3, 1))
        put(c, 'head')
    for i, (p, d, sc) in enumerate((((0.26, 0.04, 1.62), (0.5, 0, 1), 1.0), ((0.3, 0.08, 1.58), (0.9, 0.2, 0.6), 0.8), ((0.22, 0.12, 1.64), (0.2, 0.4, 1), 0.7), ((0.33, -0.03, 1.55), (1, -0.3, 0.3), 0.6),
                                    ((-0.27, 0.06, 1.6), (-0.6, 0.1, 1), 0.75), ((-0.31, 0.0, 1.55), (-1, -0.2, 0.4), 0.55))):
        c = crystal(f'axelis{i}', 0.04 * sc, p, M['is'], h=2.6)
        toward(c, d)
        put(c, 'chest')
    # kedjebälte runt midjan (snett) med en avsliten ände som hänger
    for j in range(22):
        a = 2 * math.pi * j / 22
        p = V((math.sin(a) * 0.255, -math.cos(a) * 0.225 + 0.01, 1.2 - 0.05 * math.sin(a)))
        t_ = V((math.cos(a) * 0.255, math.sin(a) * 0.225, -0.05 * math.cos(a))).normalized()
        lk = torus(f'balte{j}', 0.022, 0.006, (0, 0, 0), M['kedja'], scale=(1.0, 0.6, 1), rseg=4, seg=8)
        rattad(lk, p.normalized() if j % 2 else V((0, 0, 1)), t_, p)
        put(lk, 'spine')
    k0 = V((0.21, -0.12, 1.2))
    for j in range(6):
        put(torus(f'hang{j}', 0.02, 0.0055, tuple(k0 + V((0.012 * j, -0.006 * j, -0.034 * j))), M['kedja'], rot=(0, 90 if j % 2 else 0, 15 * j), rseg=4, seg=8), 'spine')
    put(torus('hangboja', 0.04, 0.01, tuple(k0 + V((0.08, -0.04, -0.23))), M['kedja'], rot=(70, 0, 20), rseg=5, seg=12), 'spine')
    # ---- armar: vida trasiga ärmar, bleka beniga händer med långa isklor, bojor med avslitna kedjor
    for s_, x in (('l', 1), ('r', -1)):
        sh, el, wr, pa = (spegel(Jw[k_], x) for k_ in ('sh', 'el', 'wr', 'pa'))
        put(trasig_ror(f'overarm_{s_}', sh + (sh - el).normalized() * 0.04, el, 0.07, 0.075, M['kapa'], seg=10, flik=0.0, rows=1), f'upperarm_{s_}')
        put(trasig_ror(f'arm_{s_}', el - (wr - el).normalized() * 0.03, wr + (wr - el).normalized() * 0.02, 0.075, 0.14, M['kapa'], seg=12, flik=0.07, rows=3), f'forearm_{s_}')
        put(tube(f'handled_{s_}', [wr - (wr - el).normalized() * 0.06, wr + (pa - wr).normalized() * 0.03], 0.028, M['hud'], nsec=7), f'hand_{s_}')
        put(torus(f'boja_{s_}', 0.04, 0.011, tuple(wr - (wr - el).normalized() * 0.02), M['kedja'], rot=qrot(wr - el), rseg=5, seg=12), f'hand_{s_}')
        d = (pa - wr).normalized()
        inn = V((-x, 0, 0))
        fram = d.cross(inn).normalized() * x
        palm = sphere(f'hand_{s_}', 0.045, tuple(wr + d * 0.05), M['hud'], scale=(0.55, 1.0, 1.15), seg=10, rings=6)
        palm.rotation_euler = [R(a) for a in qrot(d)]
        put(palm, f'hand_{s_}')
        for i in range(4):
            b0 = wr + d * 0.08 + fram * (i - 1.5) * 0.022
            spr = fram * (i - 1.5) * 0.02
            p1, p2 = b0 + d * 0.05 + spr, b0 + d * 0.09 + spr * 1.6 + inn * 0.025
            put(tube(f'finger_{s_}{i}', [b0, p1, p2], 0.009, M['hud'], nsec=5), f'hand_{s_}')
            c = cone(f'klo_{s_}{i}', 0.009, 0, 0.12 + 0.02 * (i in (1, 2)), (0, 0, 0), M['klo'], seg=5)
            dd = (p2 - p1).normalized() + inn * 0.4
            toward(c, dd)
            c.location = tuple(p2 + dd.normalized() * 0.06)
            put(c, f'hand_{s_}')
        tb = wr + d * 0.04 + fram * 0.04
        put(tube(f'tumme_{s_}', [tb, tb + d * 0.03 + fram * 0.025, tb + d * 0.06 + fram * 0.02 + inn * 0.02], 0.009, M['hud'], nsec=5), f'hand_{s_}')
        # avsliten kedja från bojan
        k0 = wr - (wr - el).normalized() * 0.02 + V((0, 0.0, -0.045))
        for j in range(4 if x > 0 else 2):
            put(torus(f'lank_{s_}{j}', 0.018, 0.005, tuple(k0 + V((0.01 * x * j, 0.012 * j, -0.03 * j))), M['kedja'], rot=(0, 90 if j % 2 else 0, 20 * j), rseg=4, seg=8), f'hand_{s_}')
    # svävande isskärvor runt axlarna och isbulten som växer i högra handen (syns bara i attack2)
    for i, (p, d, sc) in enumerate((((0.46, 0.06, 1.78), (0.3, 0.2, 1), 1.0), ((-0.48, 0.12, 1.52), (-0.4, 0.3, 1), 0.8), ((0.4, 0.26, 1.34), (0.5, 0.5, 0.6), 0.65))):
        c = crystal(f'skarva{i}', 0.035 * sc, p, M['is_glod'], h=2.8)
        toward(c, d)
        put(c, 'chest')
    ib = crystal('isbult', 0.05, (-0.57, -0.17, 0.915), M['is_glod'], h=3.2)
    toward(ib, (-0.2, -1, -0.3))
    put(ib, 'isbult')
    put(sphere('isbult_glod', 0.07, (-0.57, -0.17, 0.915), M['glod_mjuk'], seg=8, rings=5), 'isbult')
    samla()

    ready = {'hips.w': (0, 0, 0.12), 'spine': (8, 0, 0), 'chest': (6, 0, 0), 'neck': (2, 0, 0), 'head': (-14, 0, 0), 'kapa1': (14, 0, 0), 'kapa2': (10, 0, 0), 'kapa3': (8, 0, 0), 'isbult.scl': (0.01, 0.01, 0.01)}
    k = gor(ready)
    KLOR = {'upperarm_l': (0.5, -0.4, -0.75), 'forearm_l': (0.25, -0.85, 0.35), 'hand_l': (0.15, -0.9, 0.3),
            'upperarm_r': (-0.5, -0.35, -0.78), 'forearm_r': (-0.3, -0.9, 0.2), 'hand_r': (-0.2, -0.95, 0.1)}
    SENAST.clear()
    R0 = ps(ready, KLOR)
    A = {}
    SENAST.clear()
    A['idle'] = {0: R0,
                 12: ps(k(hips__w=(0, 0, 0.18), head=(-12, 0, 4), kapa1=(18, 0, 4), kapa2=(14, 0, -6), kapa3=(12, 0, 8)),
                        dict(KLOR, forearm_l=(0.25, -0.85, 0.45), forearm_r=(-0.3, -0.9, 0.12))),
                 24: ps(k(hips__w=(0, 0, 0.14), head=(-16, 0, -2), kapa1=(12, 0, -4), kapa2=(8, 0, 6), kapa3=(4, 0, -8)), KLOR),
                 36: ps(k(hips__w=(0, 0, 0.08), head=(-14, 0, -4), kapa1=(16, 0, 3), kapa2=(12, 0, -4), kapa3=(12, 0, 6)),
                        dict(KLOR, forearm_l=(0.25, -0.85, 0.28), forearm_r=(-0.3, -0.9, 0.3))),
                 48: R0}
    # attack: reser sig och drar armarna bakåt, sveper fram och river med båda klorna (träffen bild 16 av 36 = 44 %), glider tillbaka
    SENAST.clear()
    A['attack'] = {0: R0,
                   8: ps(k(hips__w=(0, 0.14, 0.3), spine=(-10, 0, 0), chest=(-12, 0, 0), head=(-6, 0, 0), kapa1=(-6, 0, 0), kapa2=(-4, 0, 0), kapa3=(-4, 0, 0)),
                         {'upperarm_l': (0.6, 0.3, 0.75), 'forearm_l': (0.3, 0.5, 0.8), 'hand_l': (0.2, 0.3, 0.95),
                          'upperarm_r': (-0.6, 0.3, 0.75), 'forearm_r': (-0.3, 0.5, 0.8), 'hand_r': (-0.2, 0.3, 0.95)}),
                   12: ps(k(hips__w=(0, -0.25, 0.2), spine=(10, 0, 0), chest=(10, 0, 0), head=(-14, 0, 0), kapa1=(30, 0, 0), kapa2=(20, 0, 0), kapa3=(16, 0, 0)),
                          {'upperarm_l': (0.5, -0.3, 0.8), 'forearm_l': (0.3, -0.6, 0.7), 'hand_l': (0.2, -0.8, 0.5),
                           'upperarm_r': (-0.5, -0.3, 0.8), 'forearm_r': (-0.3, -0.6, 0.7), 'hand_r': (-0.2, -0.8, 0.5)}),
                   16: ps(k(hips__w=(0, -0.55, 0.06), spine=(22, 0, 0), chest=(18, 0, 0), head=(-20, 0, 0), kapa1=(42, 0, 0), kapa2=(26, 0, 0), kapa3=(20, 0, 0)),
                          {'upperarm_l': (0.25, -0.95, -0.15), 'forearm_l': (-0.2, -0.75, -0.6), 'hand_l': (-0.3, -0.6, -0.75),
                           'upperarm_r': (-0.25, -0.95, -0.05), 'forearm_r': (0.2, -0.8, -0.5), 'hand_r': (0.3, -0.65, -0.7)}),
                   20: ps(k(hips__w=(0, -0.58, 0.02), spine=(26, 0, 0), chest=(20, 0, 0), head=(-20, 0, 0), kapa1=(34, 0, 0), kapa2=(30, 0, 0), kapa3=(26, 0, 0)),
                          {'upperarm_l': (0.0, -0.7, -0.7), 'forearm_l': (-0.5, -0.3, -0.8), 'hand_l': (-0.6, -0.2, -0.75),
                           'upperarm_r': (0.0, -0.7, -0.7), 'forearm_r': (0.5, -0.35, -0.8), 'hand_r': (0.6, -0.2, -0.75)}),
                   27: ps(k(hips__w=(0, -0.25, 0.1), spine=(12, 0, 0), chest=(8, 0, 0), kapa1=(6, 0, 0), kapa2=(4, 0, 0), kapa3=(2, 0, 0)), KLOR),
                   36: R0}
    SENAST.clear()
    A['hit'] = {0: R0,
                3: ps(k(hips__w=(0, 0.22, 0.16), spine=(-14, 0, 0), chest=(-16, 0, 6), head=(-30, 0, 12), kapa1=(-16, 0, 0), kapa2=(-12, 0, 0), kapa3=(-10, 0, 0)),
                      {'upperarm_l': (0.8, -0.1, -0.5), 'forearm_l': (0.7, 0.2, 0.4), 'upperarm_r': (-0.8, -0.1, -0.5), 'forearm_r': (-0.7, 0.2, 0.4)}),
                8: ps(k(hips__w=(0, 0.1, 0.14), spine=(-4, 0, 0), chest=(-4, 0, 3), head=(-20, 0, 6), kapa1=(0, 0, 0)), KLOR),
                15: R0}
    # död: skriker mot taket, vrider sig och sjunker ihop till en hög av tyg på marken
    SENAST.clear()
    LIMP = {'upperarm_l': (0.85, -0.2, -0.45), 'forearm_l': (0.8, -0.3, -0.5), 'hand_l': (0.7, -0.3, -0.6),
            'upperarm_r': (-0.85, -0.15, -0.45), 'forearm_r': (-0.8, -0.35, -0.45), 'hand_r': (-0.7, -0.4, -0.55)}
    DODA = {'upperarm_l': (0.7, -0.6, -0.2), 'forearm_l': (0.3, -0.95, -0.05), 'hand_l': (0.2, -0.95, -0.1),
            'upperarm_r': (-0.6, -0.75, -0.2), 'forearm_r': (-0.1, -0.99, -0.05), 'hand_r': (0.1, -0.95, -0.1)}
    A['dod'] = {0: R0,
                6: ps(k(hips__w=(0, 0.1, 0.25), spine=(-16, 0, 0), chest=(-18, 0, 0), head=(-36, 0, 0), kapa1=(-10, 0, 0)),
                      {'upperarm_l': (0.8, 0.0, 0.5), 'forearm_l': (0.6, 0.0, 0.8), 'upperarm_r': (-0.8, 0.0, 0.5), 'forearm_r': (-0.6, 0.0, 0.8)}),
                16: ps(k(hips__w=(0, -0.1, -0.35), hips=(40, 0, 6), spine=(10, 0, 0), chest=(10, 0, 0), head=(-10, 0, 10), kapa1=(-20, 0, 0), kapa2=(-10, 0, 0)), LIMP),
                26: ps(k(hips__w=(0, -0.2, -0.82), hips=(84, 0, 8), spine=(-12, 0, 0), chest=(-26, 0, 0), head=(-6, 0, 16), kapa1=(-4, 0, 0), kapa2=(6, 0, 0), kapa3=(4, 0, 0)), DODA),
                36: ps(k(hips__w=(0, -0.2, -0.86), hips=(86, 0, 8), spine=(-14, 0, 0), chest=(-28, 0, 0), head=(-4, 0, 18), kapa1=(-6, 0, 0), kapa2=(8, 0, 0), kapa3=(6, 0, 0)), DODA)}
    # attack2 (förmågan Isbult): samlar kyla mellan händerna och stöter höger hand framåt (bild 18 av 40)
    SENAST.clear()
    SAMLA = {'upperarm_l': (0.6, -0.5, -0.4), 'forearm_l': (-0.3, -0.8, 0.3), 'hand_l': (-0.4, -0.6, 0.5),
             'upperarm_r': (-0.6, 0.1, -0.6), 'forearm_r': (0.2, -0.6, 0.5), 'hand_r': (0.4, -0.5, 0.6)}
    KAST = {'upperarm_l': (0.7, 0.1, -0.6), 'forearm_l': (0.6, 0.2, -0.3), 'hand_l': (0.5, 0.2, -0.4),
            'upperarm_r': (-0.15, -0.98, 0.05), 'forearm_r': (-0.05, -1.0, 0.1), 'hand_r': (0, -0.7, 0.75)}
    def bult(p, scl, w=None):
        p = dict(p)
        p['isbult.scl'] = (scl,) * 3
        if w:
            p['isbult.w'] = w
            p = varld(p)
        return p
    A['attack2'] = {0: R0,
                    10: bult(ps(k(hips__w=(0, 0.1, 0.24), spine=(-6, -14, 0), chest=(-8, -20, 0), head=(-10, 14, 0), kapa1=(4, 0, 0)), SAMLA), 0.4),
                    15: bult(ps(k(hips__w=(0, 0.06, 0.26), spine=(-8, -16, 0), chest=(-10, -22, 0), head=(-12, 16, 0), kapa1=(2, 0, 0)), SAMLA), 1.0),
                    18: bult(ps(k(hips__w=(0, -0.2, 0.14), spine=(16, 16, 0), chest=(14, 22, 0), head=(-20, -14, 0), kapa1=(30, 0, 0), kapa2=(20, 0, 0)), KAST), 1.3),
                    23: bult(ps(k(hips__w=(0, -0.19, 0.14), spine=(15, 15, 0), chest=(13, 21, 0), head=(-19, -13, 0), kapa1=(26, 0, 0), kapa2=(18, 0, 0)), KAST), 1.3, (0, -1.6, 0.1)),
                    24: bult(ps(k(hips__w=(0, -0.19, 0.14), spine=(15, 15, 0), chest=(13, 21, 0), head=(-19, -13, 0), kapa1=(26, 0, 0), kapa2=(18, 0, 0)), KAST), 0.01, (0, -1.6, 0.1)),
                    28: ps(k(hips__w=(0, -0.18, 0.14), spine=(15, 15, 0), chest=(13, 20, 0), head=(-19, -13, 0), kapa1=(24, 0, 0), kapa2=(16, 0, 0)), KAST),
                    40: R0}

elif NAMN == 'warden':
    # Benväktaren (boss): jättelik riddare av ben kring en mörk kärna, revbensbröst med lila själseld, stor skalle med
    # en krona av revben, dödskalleaxlar, kedjor, trasig mantel och en stor benklyva (lårben till skaft, käkformat blad).
    F = FARG
    mt('ben', F['ben'], 0.55)
    mt('ben_mork', F['ben2'], 0.6)
    mt('ben_skugga', F['ben3'], 0.65)
    mt('glod', F['glod'], 0.3, 0, F['glod'], 5)
    mt('glod_mjuk', F['glod'], 0.3, 0, F['glod'], 1.8)
    mt('jarn', F['jarn'], 0.45, 0.75)
    mt('jarn_mork', F['jarn2'], 0.5, 0.7)
    mt('trim', F['trim'], 0.4, 0.75)
    mt('tyg', F['tyg'], 0.85)
    mt('tyg_mork', F['tyg2'], 0.9)
    mt('kedja', F['kedja'], 0.4, 0.8)
    mt('kropp', F['kropp'], 0.8)
    mt('lader', F['lader'], 0.7)
    mt('halor', F['hal'], 0.9)
    B_, Bm, Bs = M['ben'], M['ben_mork'], M['ben_skugga']
    hr = 0.3
    hc = V((0, -0.14, 3.12))
    U = lambda p: hc + V(p) * hr
    J = tvabent(dict(pelvis=(0, 0.03, 1.62), spine=(0, 0.05, 1.95), chest=(0, 0.0, 2.32), neck=(0, -0.02, 2.78), headb=(0, -0.06, 2.9),
                     skuldra=(0.14, 0.0, 2.62), sh=(0.6, 0.04, 2.6), el=(0.86, 0.12, 2.02), wr=(0.98, 0.0, 1.5), pa=(1.02, -0.1, 1.3),
                     hip=(0.27, 0.03, 1.56), kn=(0.33, -0.1, 0.86), an=(0.35, 0.06, 0.18), to=(0.35, -0.26, 0.05)),
                (0, -0.1, 3.5), (U((0, -0.2, -0.5)), U((0, -0.95, -0.85))), [('sjal', (0, -0.2, 2.2), (0, -0.2, 2.36), 'chest')])

    # ---- mörk kärna (mjuk hud) som håller ihop benrustningen
    jn = dict(hips=(0, 0.03, 1.62), spine=(0, 0.05, 1.95), chest=(0, 0.02, 2.32), neck=(0, -0.03, 2.86))
    rd = dict(hips=0.29, spine=0.27, chest=0.35, neck=0.13)
    ed = [('hips', 'spine'), ('spine', 'chest'), ('chest', 'neck')]
    for s_, x in (('l', 1), ('r', -1)):
        for k_, j_, r_ in (('sh', 'sh', 0.18), ('el', 'el', 0.13), ('wr', 'wr', 0.1), ('hp', 'hip', 0.2), ('kn', 'kn', 0.14), ('an', 'an', 0.095)):
            jn[f'{k_}_{s_}'] = tuple(spegel(J[j_], x) * 1.0)
            rd[f'{k_}_{s_}'] = r_
        jn[f'sh_{s_}'] = (0.5 * x, 0.04, 2.6)
        ed += [('chest', f'sh_{s_}'), (f'sh_{s_}', f'el_{s_}'), (f'el_{s_}', f'wr_{s_}'), ('hips', f'hp_{s_}'), (f'hp_{s_}', f'kn_{s_}'), (f'kn_{s_}', f'an_{s_}')]
    karna = skin_body('karna', jn, ed, {k_: (v, v) for k_, v in rd.items()}, 'hips', M['kropp'], sub=1)
    vikta(karna, [b.name for b in ARM.data.bones if b.name not in ('jaw', 'head', 'sjal')], k=4)

    # ---- skallen med ansiktet, munhåla, käke med huggtänder och en krona av revben
    def skalleform(v):
        x, y, z = v
        if z < 0:
            t = -z
            x *= 1 - 0.3 * t ** 1.6
            y = y * (1 - 0.1 * t ** 1.6)
            z *= 1.04
        y *= 0.9 if y < 0 else 1.08
        return V((x * 1.0, y, z * 0.94))
    put(form('skalle', hc, hr, skalleform, M['ansikte'], seg=26, rings=18, front=lambda c: c.y < 0.2), 'head')
    put(sphere('munhala', hr, tuple(U((0, -0.48, -0.7))), M['halor'], scale=(0.42, 0.2, 0.15), seg=12, rings=7), 'head')
    kake = []
    kpts = [U(p) for p in ((0.64, -0.26, -0.32), (0.66, -0.55, -0.66), (0.44, -0.82, -0.82), (0, -0.94, -0.88), (-0.44, -0.82, -0.82), (-0.66, -0.55, -0.66), (-0.64, -0.26, -0.32))]
    kake.append(strand('underkake', kpts, [0.11 * hr, 0.14 * hr, 0.15 * hr, 0.16 * hr, 0.15 * hr, 0.14 * hr, 0.11 * hr], B_, side=(0, 0, 1), flat=0.5, nsec=8))
    for i, x in enumerate((-0.36, -0.2, -0.07, 0.07, 0.2, 0.36)):
        L = 0.24 if abs(x) > 0.3 else 0.13
        kake.append(cone(f'undertand{i}', 0.055 * hr, 0.008 * hr, L * hr, tuple(U((x, -0.9 + 0.35 * x * x, -0.7 + L * 0.4))), M['ben'], seg=6))
    put(group('kake', kake), 'jaw')
    # kronan: ett band av ben runt skallen och revben som böjer sig upp och ut, med en glödande sten framtill
    zb = 0.5
    put(torus('kronband', 0.9 * hr, 0.05 * hr, tuple(U((0, 0.05, zb))), Bm, scale=(1.0, 1.06, 1), rseg=5, seg=24), 'head')
    for i in range(9):
        a = R(-150 + 300 * i / 8)
        ut = V((math.sin(a), -math.cos(a) * 1.06, 0))
        p0 = U((0, 0.05, zb)) + ut * 0.9 * hr
        fram = math.cos(a)
        Lh = (0.55 + 0.35 * max(0, fram) ** 2) * hr * (1.15 if i in (3, 5) else 1.0)
        pts = curve(p0, p0 + ut * 0.22 * hr + V((0, 0, Lh * 0.55)), p0 - ut * 0.05 * hr + V((0, 0.06 * hr, Lh)), 7)
        ws = [0.07 * hr * (1 - j / 6) ** 0.7 for j in range(7)]
        ws[-1] = 0
        put(strand(f'kronrevben{i}', pts, ws, B_ if i % 2 == 0 else Bm, flat=0.7, nsec=5), 'head')
    sten = crystal('kronsten', 0.07 * hr * 1.6, tuple(U((0, -0.98, zb + 0.08))), M['glod'], h=1.8)
    put(sten, 'head')
    # ---- hals, ryggtaggar, revbensbröst och själselden
    for i in range(3):
        p = J['neck'].lerp(J['headb'], (i + 0.5) / 3) + V((0, 0.03, 0))
        put(cone(f'halskota{i}', 0.07, 0.065, 0.05, tuple(p), Bm, seg=8), 'neck')
    for i in range(6):
        z = 1.72 + i * 0.16
        bone = 'hips' if z < 1.95 else ('spine' if z < 2.32 else 'chest')
        c = cone(f'ryggtagg{i}', 0.05, 0, 0.16 + 0.04 * (i % 2), (0, 0, 0), Bm if i % 2 else B_, seg=6)
        toward(c, (0, 1, 0.5))
        c.location = (0, 0.3 + 0.02 * math.sin(i), z)
        put(c, bone)
    for i in range(6):
        z = 2.6 - i * 0.09
        w = (0.3, 0.34, 0.36, 0.36, 0.34, 0.3)[i]
        for x in (1, -1):
            th = [R(18 + 145 * j / 8) for j in range(9)]
            pts = [V((x * w * math.sin(a), 0.3 * math.cos(a) - 0.02, z - 0.1 * (a - R(18)) / R(145))) for a in th]
            put(tube(f'revben{i}{x}', pts, 0.03, B_ if i % 2 == 0 else Bm, nsec=5), 'chest')
    put(box('brostben', (0.09, 0.05, 0.44), (0, -0.33, 2.36), B_, rot=(-10, 0, 0), bevel=0.012), 'chest')
    for x in (1, -1):
        put(tube(f'nyckelben{x}', [V((0.05 * x, -0.27, 2.66)), V((0.3 * x, -0.2, 2.68)), V((0.5 * x, -0.05, 2.66))], 0.035, B_, nsec=7), 'chest')
    put(sphere('sjal', 0.1, (0, -0.22, 2.28), M['glod'], scale=(1, 0.8, 1.3), seg=12, rings=8), 'sjal')
    put(sphere('sjal_yttre', 0.16, (0, -0.2, 2.3), M['glod_mjuk'], scale=(1, 0.75, 1.25), seg=12, rings=8), 'sjal')
    for i, (x, h) in enumerate(((0, 0.24), (0.06, 0.15), (-0.06, 0.17))):
        put(cone(f'sjal_flamma{i}', 0.05, 0, h, (x, -0.22, 2.43 + h * 0.3), M['glod'], seg=7), 'sjal')
    # ---- bäcken, bälte med dödskallespänne, kedja som hänger, tabard fram och bak
    for x in (1, -1):
        il = sphere(f'hoftben{x}', 0.17, (0.19 * x, 0.03, 1.72), Bm, scale=(1.0, 0.5, 0.75), seg=12, rings=7)
        il.rotation_euler = (0, R(25 * x), R(-20 * x))
        put(il, 'hips')
    put(torus('balte', 0.3, 0.04, (0, 0.03, 1.66), M['lader'], scale=(1.0, 0.85, 1), rseg=5, seg=24), 'hips')

    def dodskalle(name, r, glo=True):
        """Liten dödskalle vid origo, tittar mot -Y (axelskydd, knän, spänne)."""
        obs = [sphere(name, r, (0, 0, 0), B_, scale=(0.95, 1.0, 0.92), seg=12, rings=8)]
        obs.append(sphere(name + '_kake', r * 0.6, (0, -r * 0.45, -r * 0.55), Bm, scale=(0.95, 0.8, 0.6), seg=10, rings=6))
        for x in (1, -1):
            obs.append(sphere(f'{name}_hala{x}', r * 0.3, (0.36 * r * x, -0.8 * r, 0.05 * r), M['halor'], scale=(1, 0.6, 0.9), seg=8, rings=5))
            if glo:
                obs.append(sphere(f'{name}_glod{x}', r * 0.11, (0.36 * r * x, -0.97 * r, 0.04 * r), M['glod'], seg=6, rings=4))
        obs.append(cone(name + '_nasa', r * 0.12, 0, r * 0.2, (0, -0.92 * r, -0.28 * r), M['halor'], rot=(180, 0, 0), seg=3))
        for i in range(5):
            obs.append(box(f'{name}_tand{i}', (r * 0.1, r * 0.08, r * 0.16), ((i - 2) * r * 0.14, -0.86 * r + 0.012 * abs(i - 2) * r, -0.52 * r), B_, bevel=0))
        return group(name, obs)
    bs = dodskalle('spanne', 0.11)
    rattad(bs, (0, 0, 1), (0, -1, 0), (0, -0.27, 1.65))
    put(bs, 'hips')
    k0 = V((0.24, -0.2, 1.62))
    for j in range(7):
        put(torus(f'hang{j}', 0.035, 0.009, tuple(k0 + V((0.018 * j, -0.01 * j, -0.06 * j))), M['kedja'], rot=(0, 90 if j % 2 else 0, 12 * j), rseg=3, seg=6), 'hips')
    put(box('hanglas', (0.09, 0.05, 0.1), tuple(k0 + V((0.13, -0.08, -0.47))), M['jarn'], rot=(0, 15, 0), bevel=0.01), 'hips')
    trasig = [(-0.17, 0), (0.17, 0), (0.18, -0.4), (0.13, -0.55), (0.08, -0.45), (0.03, -0.62), (-0.03, -0.48), (-0.09, -0.58), (-0.14, -0.44), (-0.18, -0.38)]
    put(outline('tabard_fram', trasig, 0.02, (0, -0.27, 1.62), M['tyg'], rot=(-6, 0, 0), bevel=0), 'hips')
    put(outline('tabard_kant', [(x * 1.12, z * 0.18 + 0.01) for x, z in trasig[:2]] + [(0.19, -0.08), (-0.19, -0.08)], 0.026, (0, -0.27, 1.63), M['trim'], rot=(-6, 0, 0), bevel=0), 'hips')
    put(outline('tabard_bak', [(x * 1.4, z * 1.2) for x, z in trasig], 0.02, (0, 0.3, 1.62), M['tyg_mork'], rot=(8, 0, 0), bevel=0), 'hips')
    # ---- axlar: lager av benplåtar under en stor dödskalle med horn, på båda sidor
    for s_, x in (('l', 1), ('r', -1)):
        sh = spegel(J['sh'], x)
        ax = []
        for j, (rr, zz, m_) in enumerate(((0.27, 0.0, Bm), (0.25, -0.1, Bs), (0.23, -0.19, Bm))):
            d_, z_, r_ = shell(f'axelplat{s_}{j}', rr, m_, cut=0.0, scale=(1.0, 1.15, 0.55), thick=0.02, seg=14, rings=6)
            d_.location = (0, 0, zz)
            ax.append(d_)
        sk = dodskalle(f'axelskalle{s_}', 0.15)
        rattad(sk, (0, 0, 1), (0.6 * x, -0.8, 0.1), (0.05 * x, -0.05, 0.14))
        ax.append(sk)
        for j, (dx, dz, L) in enumerate(((0.6, 0.9, 0.32), (0.95, 0.3, 0.22))):
            c = cone(f'axelhorn{s_}{j}', 0.05, 0, L, (0, 0, 0), B_, seg=7)
            toward(c, (dx * x, 0.25, dz))
            c.location = (0.12 * x + dx * x * L * 0.45, 0.05, 0.12 + dz * L * 0.45)
            ax.append(c)
        put(group(f'axelskydd{s_}', ax, loc=tuple(sh + V((0.06 * x, 0.0, 0.1))), rot=(0, 28 * x, 0), scale=(1.3, 1.3, 1.3)), f'upperarm_{s_}')
    # ---- armar: överarmsben, underarmsskenor med taggar och järnband, stora beniga händer med klor
    for s_, x in (('l', 1), ('r', -1)):
        sh, el, wr, pa = spegel(J['sh'], x), spegel(J['el'], x), spegel(J['wr'], x), spegel(J['pa'], x)
        ut = V((x, 0, 0))
        put(tube(f'overarmben_{s_}', [sh.lerp(el, 0.2) + ut * 0.1, sh.lerp(el, 0.55) + ut * 0.12, el + ut * 0.07], 0.05, B_, nsec=7), f'upperarm_{s_}')
        put(sphere(f'armbage_{s_}', 0.1, tuple(el + V((0, 0.03, 0))), Bm, seg=10, rings=7), f'forearm_{s_}')
        put(cone(f'armbagstagg_{s_}', 0.05, 0, 0.18, tuple(el + V((0.02 * x, 0.12, 0.0))), B_, rot=(-80, 0, 0), seg=6), f'forearm_{s_}')
        put(cone(f'skena_{s_}', 0.12, 0.14, 0.42, tuple(el.lerp(wr, 0.52)), B_, rot=qrot(wr - el), seg=10), f'forearm_{s_}')
        for t in (0.22, 0.8):
            put(torus(f'skenband_{s_}{t}', 0.13 + 0.015 * t, 0.014, tuple(el.lerp(wr, t)), M['jarn'], rot=qrot(wr - el), rseg=4, seg=14), f'forearm_{s_}')
        for j in range(3):
            p = el.lerp(wr, 0.35 + 0.18 * j) + ut * 0.13
            c = cone(f'skentagg_{s_}{j}', 0.035, 0, 0.13, (0, 0, 0), Bm, seg=5)
            toward(c, ut + V((0, 0.4, 0.3)))
            c.location = tuple(p + (ut + V((0, 0.4, 0.3))).normalized() * 0.05)
            put(c, f'forearm_{s_}')
        d = (pa - wr).normalized()
        inn = V((-x, 0, 0))
        fram = d.cross(inn).normalized() * x
        palm = sphere(f'handflata_{s_}', 0.1, tuple(wr + d * 0.09), Bm, scale=(0.6, 1.0, 1.1), seg=10, rings=7)
        palm.rotation_euler = [R(a) for a in qrot(d)]
        put(palm, f'hand_{s_}')
        for i in range(4):
            b0 = wr + d * 0.16 + fram * (i - 1.5) * 0.045
            pts = [b0, b0 + d * 0.08, b0 + d * 0.13 + inn * 0.05, b0 + d * 0.1 + inn * 0.1]
            put(tube(f'finger_{s_}{i}', pts, 0.022, B_, nsec=5), f'hand_{s_}')
            c = cone(f'klo_{s_}{i}', 0.02, 0, 0.07, tuple(pts[-1] + (pts[-1] - pts[-2]).normalized() * 0.03), Bs, rot=qrot(pts[-1] - pts[-2]), seg=5)
            put(c, f'hand_{s_}')
        tb = wr + d * 0.07 + fram * 0.09
        put(tube(f'tumme_{s_}', [tb, tb + d * 0.05 + fram * 0.04, tb + d * 0.1 + inn * 0.04], 0.024, B_, nsec=5), f'hand_{s_}')
    # kedja lindad runt högra handleden och en kedja snett över bröstet
    wr = spegel(J['wr'], -1)
    el = spegel(J['el'], -1)
    for j in range(8):
        a = 2 * math.pi * j / 8
        q_ = (wr - el).normalized()
        e1 = q_.cross(V((0, 0, 1))).normalized()
        e2 = q_.cross(e1)
        p = el.lerp(wr, 0.9) + (e1 * math.cos(a) + e2 * math.sin(a)) * 0.15 - q_ * 0.012 * j
        lk = torus(f'handkedja{j}', 0.035, 0.009, (0, 0, 0), M['kedja'], rseg=3, seg=6)
        rattad(lk, q_ if j % 2 else (e1 * math.cos(a) + e2 * math.sin(a)), (e1 * -math.sin(a) + e2 * math.cos(a)), p)
        put(lk, 'forearm_r')
    kd = curve(V((0.46, -0.16, 2.72)), V((0.05, -0.5, 2.1)), V((-0.36, -0.26, 1.72)), 16)
    for j in range(15):
        p = kd[j].lerp(kd[j + 1], 0.5)
        t_ = (kd[j + 1] - kd[j]).normalized()
        lk = torus(f'brostkedja{j}', 0.04, 0.01, (0, 0, 0), M['kedja'], scale=(1.0, 1.5, 1), rseg=3, seg=6)
        rattad(lk, V((0, -1, 0.2)) if j % 2 else t_.cross(V((0, -1, 0.2))), t_, p)
        put(lk, 'chest')
    # ---- ben: lårplåtar, knän med dödskallar, benskenor och klumpiga benskor med klor
    for s_, x in (('l', 1), ('r', -1)):
        hp, kn, an, to = spegel(J['hip'], x), spegel(J['kn'], x), spegel(J['an'], x), spegel(J['to'], x)
        put(tube(f'larben_{s_}', [hp.lerp(kn, 0.1) + V((0.1 * x, -0.1, 0)), hp.lerp(kn, 0.5) + V((0.12 * x, -0.13, 0)), kn + V((0.07 * x, -0.07, 0.1))], 0.06, B_, nsec=7), f'thigh_{s_}')
        for j, (z0, m_) in enumerate(((0.0, Bm), (-0.14, B_))):
            pl = outline(f'larplat{s_}{j}', [(-0.15, 0), (0.15, 0), (0.14, -0.2), (0, -0.25), (-0.14, -0.2)], 0.025, (0, 0, 0), m_, bevel=0.006)
            pl.location = tuple(hp + V((0.07 * x, -0.17, -0.02 + z0)))
            pl.rotation_euler = (R(-12), R(-20 * x), R(-25 * x))
            put(pl, f'thigh_{s_}')
        ks = dodskalle(f'knaskalle{s_}', 0.1, glo=False)
        rattad(ks, (0, 0.2, 1), (0.15 * x, -1, 0), kn + V((0, -0.12, 0.02)))
        put(ks, f'shin_{s_}')
        put(cone(f'benskena_{s_}', 0.11, 0.13, 0.52, tuple(kn.lerp(an, 0.5) + V((0, -0.02, 0))), Bm, rot=qrot(kn - an), seg=10), f'shin_{s_}')
        put(torus(f'skenring_{s_}', 0.125, 0.014, tuple(kn.lerp(an, 0.72)), M['jarn'], rot=qrot(kn - an), rseg=4, seg=14), f'shin_{s_}')
        put(sphere(f'fotled_{s_}', 0.1, tuple(an), Bm, seg=10, rings=6), f'foot_{s_}')
        put(sphere(f'sko_{s_}', 0.13, tuple(an + V((0, -0.12, -0.08))), B_, scale=(0.9, 1.6, 0.55), seg=12, rings=7), f'foot_{s_}')
        for i in range(3):
            b0 = an + V(((i - 1) * 0.07, -0.3, -0.12))
            put(cone(f'fotklo_{s_}{i}', 0.035, 0, 0.11, tuple(b0 + V((0, -0.03, 0))), Bs, rot=(-100, 0, 0), seg=5), f'foot_{s_}')
    # ---- trasig mantel på ryggen (mjuk hud)
    bm = bmesh.new()
    cols, rows = 10, 7
    vs = []
    for r_ in range(rows + 1):
        t = r_ / rows
        row = []
        for c in range(cols + 1):
            u = c / cols - 0.5
            L = 1.0 - (0.22 if c % 2 else 0.0) - (0.12 if c in (3, 8) else 0)
            tt = t * L
            row.append(bm.verts.new((u * (0.9 + 0.5 * tt), 0.36 + 0.22 * tt + 0.04 * math.sin(u * 9 + tt * 4) + 0.12 * (u * 2) ** 2 * (1 - tt * 0.5), 2.7 - 2.1 * tt)))
        vs.append(row)
    for r_ in range(rows):
        for c in range(cols):
            bm.faces.new((vs[r_][c], vs[r_][c + 1], vs[r_ + 1][c + 1], vs[r_ + 1][c]))
    mant = _obj('mantel', bm, M['tyg'], solid=0.02)
    mant.data.materials.append(M['tyg_mork'])
    mant.modifiers['solid'].material_offset = 1
    apply_mods(mant)
    vikta(mant, ['chest', 'spine', 'hips'], k=3)
    samla()

    # ---- benklyvan: ett lårben som skaft och ett stort käkformat blad med hack och lila runor
    def klyva():
        obs = [tube('skaft', [V((0, 0, -0.36)), V((0.015, 0, 0.4)), V((0, 0, 1.25))], 0.05, B_, nsec=8)]
        obs.append(sphere('ledhuvud', 0.09, (0.03, 0, -0.42), B_, scale=(1.1, 1, 0.9), seg=10, rings=7))
        obs.append(sphere('ledknopp', 0.07, (-0.04, 0, -0.36), Bm, seg=8, rings=6))
        for i in range(4):
            obs.append(torus(f'lindning{i}', 0.055, 0.014, (0, 0, -0.14 + i * 0.09), M['lader'], rseg=3, seg=8))
        kl = [(0.02, 1.32), (0.2, 1.38), (0.42, 1.5), (0.6, 1.47), (0.7, 1.36), (0.64, 1.28), (0.72, 1.18), (0.7, 1.02), (0.63, 0.96), (0.68, 0.86),
              (0.6, 0.74), (0.46, 0.72), (0.3, 0.84), (0.14, 0.9), (0.02, 0.92)]
        obs.append(outline('blad', kl, 0.06, (0, 0, 0), B_, bevel=0.008))
        inre = [(0.1 + (x - 0.1) * 0.62, 1.12 + (z - 1.12) * 0.62) for x, z in kl]
        obs.append(outline('blad_inre', inre, 0.075, (0, 0, 0), Bs, bevel=0.006))
        for i, z in enumerate((0.98, 1.1, 1.22)):  # tänder längs bladets rygg (som i en käke)
            obs.append(cone(f'bladtand{i}', 0.03, 0, 0.1, (-0.05, 0, z + 0.02), B_, rot=(0, -90, 0), seg=5))
        obs.append(cone('bakspets', 0.06, 0, 0.32, (-0.18, 0, 1.12), Bm, rot=(0, -100, 0), seg=6))
        obs.append(sphere('toppknopp', 0.08, (0, 0, 1.3), Bm, seg=10, rings=6))
        for side in (1, -1):
            for i, (x, z, w, h, a) in enumerate(((0.3, 1.18, 0.025, 0.14, 15), (0.42, 1.08, 0.025, 0.12, -20), (0.36, 0.96, 0.12, 0.022, 10), (0.5, 1.24, 0.1, 0.02, -25))):
                obs.append(box(f'runa{side}{i}', (w, 0.012, h), (x, side * 0.04, z), M['glod'], rot=(0, a, 0), bevel=0))
        for j in range(4):
            obs.append(torus(f'bladkedja{j}', 0.03, 0.008, (0.14, 0.0, 0.84 - 0.05 * j), M['kedja'], rot=(90 if j % 2 else 0, 0, 0), rseg=3, seg=6))
        return group('klyva', obs)

    ready = {'hips.w': (0, 0.03, -0.1), 'spine': (8, 0, 0), 'chest': (6, 0, 0), 'neck': (-6, 0, 0), 'head': (-10, 0, 0)}
    k = gor(ready)
    VAKT = {'upperarm_l': (0.4, -0.2, -0.9), 'forearm_l': (0.15, -0.75, -0.6), 'hand_l': (0.1, -0.75, -0.65),
            'upperarm_r': (-0.3, -0.15, -0.94), 'forearm_r': yz(-12, -0.2), 'hand_r': yz(-18, -0.1)}
    STEG = {'thigh_l': (0, -0.2, 0), 'thigh_r': (0, 0.2, 0)}
    SENAST.clear()
    satt(ps(ready, VAKT, STEG))
    kv = klyva()
    hall(kv, 'hand_r', yz(66, -0.15), fwd=(1, 0, 0))
    minns_vapen('hand_r', kv)
    satt({})
    # i vila bärs klyvan på högra axeln, bladet bakom axeln med eggen framåt (skymmer inte ansiktet)
    VAKT = dict(VAKT, upperarm_r=(-0.4, 0.05, -0.92), forearm_r=(-0.1, -0.55, 0.83), hand_r=G(yz(112, -0.22)))
    SENAST.clear()
    R0 = ps(ready, VAKT, STEG)

    A = {}
    SENAST.clear()
    A['idle'] = {0: R0,
                 12: ps(k(chest=(8, 0, 0), head=(-12, 0, 4), jaw=(8, 0, 0), hips__w=(0, 0.03, -0.13), sjal__scl=(1.15, 1.15, 1.15)),
                        dict(VAKT, forearm_r=yz(-6, -0.2), forearm_l=(0.15, -0.8, -0.5)), STEG),
                 24: ps(k(chest=(6, 0, 0), head=(-8, 0, -3), jaw=(2, 0, 0), sjal__scl=(0.9, 0.9, 0.9)), VAKT, STEG),
                 36: ps(k(chest=(7, 0, 0), head=(-11, 0, 2), jaw=(6, 0, 0), hips__w=(0, 0.03, -0.12), sjal__scl=(1.12, 1.12, 1.12)), dict(VAKT, forearm_r=yz(-8, -0.2)), STEG),
                 48: R0}
    # attack: klyvan upp över huvudet, kliv fram och hugg ner framåt (träffen bild 16 av 36 = 44 %), följ igenom, tillbaka
    SENAST.clear()
    VANSTER = {'upperarm_l': (0.6, -0.3, -0.7), 'forearm_l': (0.4, -0.85, -0.2), 'hand_l': (0.3, -0.85, -0.3)}
    A['attack'] = {0: R0,
                   8: ps(k(hips__w=(0, 0.1, -0.08), spine=(-8, -10, 0), chest=(-12, -16, 0), head=(-4, 14, 0), jaw=(16, 0, 0)),
                         dict(VANSTER, upperarm_r=(-0.25, 0.25, 0.95), forearm_r=yz(150, -0.1), hand_r=G(yz(200, -0.05))), dict(STEG, thigh_l=(0, -0.12, 0.0))),
                   11: ps(k(hips__w=(0, 0.06, -0.1), spine=(-6, -12, 0), chest=(-10, -18, 0), head=(-6, 16, 0), jaw=(20, 0, 0)),
                          dict(VANSTER, upperarm_r=(-0.25, 0.3, 0.93), forearm_r=yz(158, -0.1), hand_r=G(yz(212, -0.05))), dict(STEG, thigh_l=(0, -0.3, 0.12))),
                   14: ps(k(hips__w=(0, -0.3, -0.16), spine=(14, 8, 0), chest=(14, 12, 0), head=(-16, -8, 0), jaw=(30, 0, 0)),
                          dict(VANSTER, upperarm_r=yz(62, -0.15), forearm_r=yz(55, -0.1), hand_r=G(yz(80, -0.05))), dict(STEG, thigh_l=(0, -0.5, 0.05))),
                   16: ps(k(hips__w=(0, -0.42, -0.22), spine=(20, 12, 0), chest=(18, 16, 0), head=(-20, -10, 0), jaw=(34, 0, 0)),
                          dict(VANSTER, upperarm_r=yz(8, -0.12), forearm_r=yz(-12, -0.05), hand_r=G(yz(-10, 0.02))), dict(STEG, thigh_l=(0, -0.58, 0))),
                   20: ps(k(hips__w=(0, -0.44, -0.25), spine=(24, 16, 0), chest=(20, 20, 0), head=(-22, -12, 0), jaw=(28, 0, 0)),
                          dict(VANSTER, upperarm_r=yz(-35, -0.2), forearm_r=yz(-50, -0.1), hand_r=G(yz(-48, 0.02))), dict(STEG, thigh_l=(0, -0.58, 0))),
                   26: ps(k(hips__w=(0, -0.36, -0.2), spine=(18, 10, 0), chest=(14, 12, 0), head=(-16, -6, 0), jaw=(12, 0, 0)),
                          dict(VANSTER, upperarm_r=yz(-55, -0.2), forearm_r=yz(-45, -0.12), hand_r=G(yz(-28, -0.05))), dict(STEG, thigh_l=(0, -0.58, 0))),
                   31: ps(k(hips__w=(0, -0.1, -0.12)), dict(VAKT, forearm_r=yz(-22, -0.2), hand_r=G(yz(40, -0.12))), dict(STEG, thigh_l=(0, -0.3, 0.06))),
                   36: R0}
    SENAST.clear()
    A['hit'] = {0: R0,
                3: ps(k(hips__w=(0, 0.14, -0.08), spine=(-10, 0, 0), chest=(-14, 0, 8), head=(-22, 0, -14), jaw=(30, 0, 0), sjal__scl=(1.4, 1.4, 1.4)),
                      dict(VAKT, upperarm_l=(0.6, -0.1, -0.75), forearm_l=(0.5, -0.4, 0.3), forearm_r=yz(-30, -0.4)), {'thigh_l': (0, -0.16, 0), 'thigh_r': (0, 0.26, 0)}),
                8: ps(k(hips__w=(0, 0.08, -0.1), spine=(-2, 0, 0), chest=(-4, 0, 3), head=(-14, 0, -6), jaw=(12, 0, 0)), VAKT, {'thigh_l': (0, -0.18, 0), 'thigh_r': (0, 0.24, 0)}),
                15: R0}
    # död: rycker till, faller på knä, sjunker ihop framåt med klyvan i marken och själselden slocknar
    SENAST.clear()
    KNA = {'thigh_l': (0, -0.25, 0.0), 'thigh_r': (0, 0.62, 0.0)}
    A['dod'] = {0: R0,
                5: ps(k(hips__w=(0, 0.14, -0.06), spine=(-12, 0, 0), chest=(-16, 0, 6), head=(-26, 0, -10), jaw=(36, 0, 0), sjal__scl=(1.5, 1.5, 1.5)),
                      dict(VAKT, upperarm_l=(0.6, -0.1, -0.75), forearm_l=(0.5, -0.3, 0.4), upperarm_r=(-0.6, 0.0, -0.8), forearm_r=yz(-40, -0.4)), {'thigh_l': (0, -0.16, 0), 'thigh_r': (0, 0.26, 0)}),
                14: ps(k(hips__w=(0, 0.12, -0.7), spine=(10, 0, 0), chest=(10, 0, 4), head=(10, 0, 6), jaw=(24, 0, 0), sjal__scl=(0.7, 0.7, 0.7)),
                       {'upperarm_l': (0.5, -0.3, -0.8), 'forearm_l': (0.3, -0.5, -0.8), 'hand_l': (0.2, -0.5, -0.85),
                        'upperarm_r': (-0.5, -0.3, -0.8), 'forearm_r': yz(-60, -0.3), 'hand_r': G(yz(-35, -0.3))}, KNA),
                24: ps(k(hips__w=(0, 0.1, -0.82), spine=(30, 0, 0), chest=(26, 0, 6), head=(34, 0, 12), jaw=(30, 0, 0), sjal__scl=(0.15, 0.15, 0.15)),
                       {'upperarm_l': (0.45, -0.4, -0.8), 'forearm_l': (0.25, -0.3, -0.92), 'hand_l': (0.2, -0.4, -0.9),
                        'upperarm_r': (-0.45, -0.45, -0.77), 'forearm_r': yz(-78, -0.2), 'hand_r': G((-0.3, -0.94, -0.18), (0, 0, 1))}, KNA),
                36: ps(k(hips__w=(0, 0.1, -0.85), spine=(34, 0, 0), chest=(30, 0, 8), head=(40, 0, 16), jaw=(34, 0, 0), sjal__scl=(0.01, 0.01, 0.01)),
                       {'upperarm_l': (0.45, -0.4, -0.8), 'forearm_l': (0.25, -0.3, -0.92), 'hand_l': (0.2, -0.4, -0.9),
                        'upperarm_r': (-0.45, -0.48, -0.75), 'forearm_r': yz(-80, -0.2), 'hand_r': G((-0.3, -0.95, -0.12), (0, 0, 1))}, KNA)}
    # attack2 (förmågan Benklyv): vrider sig och drar klyvan bakåt till höger, sveper den vågrätt framåt (bild 18 av 40)
    SENAST.clear()
    UPP = V((0, 0, 1))
    A['attack2'] = {0: R0,
                    10: ps(k(hips__w=(0, 0.08, -0.14), spine=(-4, -22, 0), chest=(-6, -26, 0), head=(-8, 30, 0), jaw=(18, 0, 0)),
                           dict(VANSTER, upperarm_r=(-0.8, 0.45, -0.2), forearm_r=(-0.7, 0.7, 0.1), hand_r=G((-0.6, 0.8, 0.05), UPP)), dict(STEG, thigh_l=(0, -0.1, 0))),
                    15: ps(k(hips__w=(0, 0.02, -0.16), spine=(-2, -26, 0), chest=(-4, -30, 0), head=(-8, 34, 0), jaw=(22, 0, 0)),
                           dict(VANSTER, upperarm_r=(-0.85, 0.4, -0.25), forearm_r=(-0.75, 0.65, 0.05), hand_r=G((-0.75, 0.65, 0.05), UPP)), dict(STEG, thigh_l=(0, -0.25, 0.08))),
                    18: ps(k(hips__w=(0, -0.35, -0.22), spine=(14, 16, 0), chest=(12, 20, 0), head=(-16, -18, 0), jaw=(34, 0, 0)),
                           dict(VANSTER, upperarm_r=(-0.35, -0.9, -0.2), forearm_r=(-0.1, -1.0, 0.0), hand_r=G((0.05, -1.0, 0.0), UPP)), dict(STEG, thigh_l=(0, -0.55, 0))),
                    22: ps(k(hips__w=(0, -0.4, -0.24), spine=(16, 30, 0), chest=(14, 34, 0), head=(-18, -24, 0), jaw=(28, 0, 0)),
                           dict(VANSTER, upperarm_r=(0.1, -0.95, -0.25), forearm_r=(0.6, -0.8, -0.05), hand_r=G((0.8, -0.6, -0.05), UPP)), dict(STEG, thigh_l=(0, -0.55, 0))),
                    30: ps(k(hips__w=(0, -0.36, -0.22), spine=(14, 28, 0), chest=(12, 30, 0), head=(-14, -20, 0), jaw=(14, 0, 0)),
                           dict(VANSTER, upperarm_r=(0.05, -0.95, -0.3), forearm_r=(0.55, -0.8, -0.2), hand_r=G((0.75, -0.6, -0.2), UPP)), dict(STEG, thigh_l=(0, -0.55, 0))),
                    40: R0}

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
