# Naturen, kartan och slagfälten i Dawnkeep Heroes 3D-prov: träd, stenar, byggnader och ruiner för de fem områdena.
#   blender -b --python tools/blender/miljo_natur.py -- [namn ...]      (inga namn = alla)
# En glb per sak: tools/stilprov/modeller/m_n_<namn>.glb. Z upp, grunden på z = 0, 1 enhet = 1 m (hjältarna ~1,75 m).
# Framsidan mot -Y (blir +Z i three.js, mot kameran). Inga texturer: färg, metalness och glöd (emissive) per material.
# Materialens namn används i natur.js för att färga om samma modell per område (t.ex. 'sten', 'mossa', 'bark').
import sys, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy, bmesh
from mathutils import Vector, Matrix, Euler, noise
from lib import reset, mat, _obj, sphere, cone, torus, outline, join, R
from fabrik import strand

V = Vector
UT = os.path.abspath(os.path.join(HERE, '..', 'stilprov', 'modeller'))
TAU = math.pi * 2
SAKER = {}


def sak(f):
    SAKER[f.__name__] = f
    return f


# ---------------------------------------------------------------- byggstenar
def mk(name, bm, mats, loc=(0, 0, 0), smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    for m in mats:
        me.materials.append(m)
    for p in me.polygons:
        p.use_smooth = smooth
    return ob


def ihop(name, obs):
    """Slår ihop delarna till ett objekt med nätet i världens läge (origo i världens origo)."""
    obs = [o for o in obs if o is not None]
    ob = join(name, obs)
    ob.data.transform(ob.matrix_world)
    ob.matrix_world = Matrix.Identity(4)
    return ob


def blk(name, size, loc, m, rot=(0, 0, 0), bev=0.03, seg=1, jit=0.0, rnd=None):
    """Låda med avfasade kanter (seg=1 ger en enkel fas, billigt och tydligt i toon). jit skevar hörnen lite."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        j = V((0, 0, 0)) if not jit else V((rnd.uniform(-jit, jit), rnd.uniform(-jit, jit), rnd.uniform(-jit, jit)))
        v.co = V((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2])) + j
    ob = _obj(name, bm, m, loc, rot, smooth=False)
    if bev:
        b = ob.modifiers.new('fas', 'BEVEL')
        b.width = bev
        b.segments = seg
        b.limit_method = 'ANGLE'
    return ob


def cyl(name, r1, r2, h, loc, m, rot=(0, 0, 0), seg=12, smooth=True, scale=(1, 1, 1)):
    """Kon/cylinder med botten i loc (inte mitten som lib.cone)."""
    ob = cone(name, r1, r2, h, (0, 0, 0), m, seg=seg, scale=scale)
    ob.data.transform(Matrix.Translation((0, 0, h / 2)))
    ob.location = loc
    ob.rotation_euler = [R(a) for a in rot]
    for p in ob.data.polygons:
        p.use_smooth = smooth
    return ob


def klump(name, r, loc, m, sc=(1, 1, 1), amp=0.2, frq=1.7, sub=3, seed=0, smooth=True, platt=None):
    """Knölig boll (lövklump, buske, moln av löv)."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    o = V((seed * 3.7 + 0.3, seed * 1.9 + 0.7, seed * 5.3 + 0.1))
    for v in bm.verts:
        n = v.co.normalized()
        d = 1 + amp * noise.noise(n * frq + o) + amp * 0.45 * noise.noise(n * frq * 2.6 + o * 2)
        p = n * d
        if platt is not None and p.z < platt:
            p.z = platt + (p.z - platt) * 0.25
        v.co = V((p.x * sc[0] * r, p.y * sc[1] * r, p.z * sc[2] * r))
    return mk(name, bm, [m], loc, smooth)


def huggen(name, r, loc, mats, sc=(1, 1, 1), seed=0, sub=3, snitt=8, amp=0.12, topp=0.62, botten=-0.35, dmin=0.7, dmax=0.92, upp=(-0.25, 1.1)):
    """Huggen sten: knölig boll avskuren med plana snitt (tydliga facetter). mats[1] (mossa/gräs) på ytor som vetter uppåt."""
    rnd = random.Random(seed)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    o = V((seed * 2.3 + 0.2, seed * 4.1 + 0.5, seed * 1.7 + 0.9))
    pl = []
    for i in range(snitt):
        a = rnd.uniform(0, TAU)
        e = rnd.uniform(*upp)
        pl.append((V((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))), rnd.uniform(dmin, dmax)))
    for v in bm.verts:
        n = v.co.normalized()
        p = n * (1 + amp * noise.noise(n * 2.2 + o))
        for pn, d in pl:
            s = p.dot(pn)
            if s > d:
                p = p - pn * (s - d)
        if p.z < botten:
            p.z = botten
        v.co = V((p.x * sc[0] * r, p.y * sc[1] * r, (p.z - botten) * sc[2] * r))
    bm.normal_update()
    if len(mats) > 1:
        for f in bm.faces:
            f.material_index = 1 if f.normal.z > topp else 0
    return mk(name, bm, mats, loc, smooth=False)


def mjuka_normaler(ob, centra, a=0.6, sk=(1, 1, 1)):
    """Normaler som pekar ut från kronans mitt (blandat med ytans egna): kronan tonas som en helhet, som i anime."""
    me = ob.data
    ns = []
    for v in me.vertices:
        c = min(centra, key=lambda c: (v.co - c).length)
        d = v.co - c
        d = V((d.x / sk[0], d.y / sk[1], d.z / sk[2]))
        if d.length < 1e-6:
            d = V((0, 0, 1))
        ns.append((d.normalized() * a + v.normal * (1 - a)).normalized())
    me.normals_split_custom_set_from_vertices(ns)


def gren(name, rnd, p0, d, L, r0, r1, m, n=7, bend=0.3, nsec=7, upp=0.0, flat=1.0):
    """Böjd gren från p0 åt d. Returnerar (objekt, punkter, slutriktning)."""
    d = V(d).normalized()
    side = V((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-0.4, 0.4)))
    pts, p, dd = [], V(p0), V(d)
    for i in range(n):
        pts.append(p.copy())
        dd = (dd + side * (bend / n) + V((0, 0, upp / n))).normalized()
        p = p + dd * (L / (n - 1))
    ws = [r0 + (r1 - r0) * (i / (n - 1)) ** 0.8 for i in range(n)]
    return strand(name, pts, ws, m, flat=flat, nsec=nsec), pts, dd


def grenverk(rnd, p, d, L, r, djup, m, obs, toppar, barn=(2, 3), sprid=0.55, upp=0.25, bend=0.5, nsec=7, slut=0.3):
    ob, pts, dd = gren(f'gren{len(obs)}', rnd, p, d, L, r, r * (0.62 if djup > 0 else slut), m, n=6 if djup > 0 else 5, bend=bend, nsec=max(5, nsec - (2 - min(djup, 2))), upp=upp)
    obs.append(ob)
    end = pts[-1]
    if djup == 0:
        toppar.append((end, dd))
        return
    k = rnd.randint(*barn)
    ax = dd.orthogonal().normalized()
    for i in range(k):
        a = TAU * i / k + rnd.uniform(-0.6, 0.6)
        side = Matrix.Rotation(a, 3, dd) @ ax
        nd = (dd * (1 - sprid) + side * sprid).normalized()
        st = pts[-1 - (i % 2)] if len(pts) > 2 else end
        grenverk(rnd, st, nd, L * rnd.uniform(0.55, 0.78), r * 0.62, djup - 1, m, obs, toppar, barn, sprid, upp, bend, nsec, slut)


def stam(name, rnd, H, r, m, lut=0.12, slinga=0.08, n=9, nsec=11, flare=1.6, topp=0.6):
    pts = []
    lx, ly = rnd.uniform(-lut, lut), rnd.uniform(-lut, lut)
    ph = rnd.uniform(0, 6)
    for i in range(n):
        t = i / (n - 1)
        pts.append(V((lx * H * t + slinga * math.sin(t * 5 + ph), ly * H * t + slinga * math.cos(t * 4 + ph), -0.15 + H * t)))
    ws = [r * (flare - (flare - 1) * min(1, t * 4)) * (1 - (1 - topp) * t) for t in (i / (n - 1) for i in range(n))]
    return strand(name, pts, ws, m, flat=1.0, nsec=nsec), pts


def rotter(rnd, r, m, n=6, L=0.8, h=0.45, obs=None, nsec=6, tjock=0.5):
    obs = obs if obs is not None else []
    a0 = rnd.uniform(0, TAU)
    for i in range(n):
        a = a0 + TAU * i / n + rnd.uniform(-0.25, 0.25)
        d = V((math.cos(a), math.sin(a), 0))
        l = L * rnd.uniform(0.7, 1.2)
        q = d.cross(V((0, 0, 1))) * rnd.uniform(-0.15, 0.15)
        pts = [d * r * 0.45 + V((0, 0, h)), d * (r + l * 0.3) + q + V((0, 0, h * 0.4)), d * (r + l * 0.65) + q * 2 + V((0, 0, 0.06)), d * (r + l) + q * 2.5 + V((0, 0, -0.1))]
        obs.append(strand(f'rot{len(obs)}', pts, [r * tjock, r * tjock * 0.7, r * tjock * 0.4, 0.015], m, flat=0.75, nsec=nsec, side=(0, 0, 1)))
    return obs


def krona(name, rnd, toppar, C, mats, rr=(0.55, 0.8), fyll=4, R0=1.1, sk=(1, 1, 0.85), seed=0, a=0.86, sub=3, amp=0.24, maxk=6):
    """Lövkronan av klumpar: mörka längst ned, ljusa uppe. mats = [ljus, mellan, mörk]."""
    kl, centra = [], []
    Cz = C.z
    if len(toppar) > maxk:  # jämnt urval, så att kronan håller sig inom trianglarna
        toppar = [toppar[int(i * len(toppar) / maxk)] for i in range(maxk)]
    def valj(z):
        return mats[2] if z < Cz - R0 * 0.35 else (mats[0] if z > Cz + R0 * 0.35 else mats[1])
    for i, (p, d) in enumerate(toppar):
        r = rnd.uniform(*rr)
        c = p + d * r * 0.35
        kl.append(klump(f'{name}{i}', r, c, valj(c.z), sc=(1, 1, 0.82), amp=amp, seed=seed + i * 1.3, sub=sub))
    kl.append(klump(f'{name}_mitt', R0, C, mats[1], sc=sk, amp=amp, seed=seed + 50, sub=sub))
    for i in range(fyll):
        a_ = TAU * i / fyll + rnd.uniform(-0.4, 0.4)
        c = C + V((math.cos(a_) * R0 * 0.75, math.sin(a_) * R0 * 0.75, rnd.uniform(-0.45, 0.35) * R0))
        r = rnd.uniform(*rr) * 1.05
        kl.append(klump(f'{name}_f{i}', r, c, valj(c.z), sc=(1, 1, 0.8), amp=amp, seed=seed + 70 + i, sub=sub))
    for i in range(3):  # små ljusa toppar
        a_ = rnd.uniform(0, TAU)
        c = C + V((math.cos(a_) * R0 * 0.45, math.sin(a_) * R0 * 0.45, R0 * sk[2] * 0.75))
        kl.append(klump(f'{name}_t{i}', R0 * 0.42, c, mats[0], sc=(1, 1, 0.8), amp=amp, seed=seed + 90 + i, sub=2))
    ob = ihop(name, kl)
    mjuka_normaler(ob, [C], a=a, sk=(sk[0] * 1.0, sk[1] * 1.0, sk[2] * 1.0))
    return ob


def hangmossa(name, rnd, pts, m, L=(0.6, 1.4), w=0.07):
    obs = []
    for i, p in enumerate(pts):
        l = rnd.uniform(*L)
        sx = rnd.uniform(-0.12, 0.12)
        q = [V(p) + V((sx * t * t, sx * 0.5 * t, -l * t)) for t in (k / 5 for k in range(6))]
        obs.append(strand(f'{name}{i}', q, [w, w * 1.1, w * 0.95, w * 0.8, w * 0.55, 0], m, flat=0.25, nsec=5, side=(1, 0.3, 0)))
    return obs


def stjarnskikt(name, R_, h, droop, n, m, z, rnd, rot=0.0):
    """Ett granskikt: stjärnformad kjol med hängande spetsar."""
    bm = bmesh.new()
    top = bm.verts.new((0, 0, z + h))
    mid, ut = [], []
    for i in range(n * 2):
        a = rot + i * math.pi / n + rnd.uniform(-0.06, 0.06)
        spets = i % 2 == 0
        rr = R_ * (rnd.uniform(0.92, 1.08) if spets else 0.66)
        dz = -droop * (rnd.uniform(0.85, 1.15) if spets else 0.45)
        mid.append(bm.verts.new((math.cos(a) * rr * 0.55, math.sin(a) * rr * 0.55, z + h * 0.42 + dz * 0.15)))
        ut.append(bm.verts.new((math.cos(a) * rr, math.sin(a) * rr, z + dz)))
    under = bm.verts.new((0, 0, z + h * 0.12))
    N = n * 2
    for i in range(N):
        j = (i + 1) % N
        bm.faces.new((top, mid[i], mid[j]))
        bm.faces.new((mid[i], ut[i], ut[j], mid[j]))
        bm.faces.new((under, ut[j], ut[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return mk(name, bm, [m], smooth=True)


def bage(c, r, a0, a1, n):
    return [V((c[0] + math.cos(a) * r, c[1], c[2] + math.sin(a) * r)) for a in (a0 + (a1 - a0) * i / (n - 1) for i in range(n))]


def spetsbage_pts(w, h, n=8):
    """Gotisk spetsbåge (x, z) från vänster fot via spetsen till höger fot; bredd w, höjd över anfang h."""
    rr = w * 0.85
    cx = rr - w / 2  # vänstra bågens centrum ligger till höger om mitten
    top = math.acos(-cx / rr)  # vinkeln där bågen når x = 0 (spetsen)
    L = []
    for i in range(n + 1):
        a = math.pi - (math.pi - top) * i / n
        L.append((cx + math.cos(a) * rr, math.sin(a) * rr))
    sk = h / L[-1][1]
    L = [(x, z * sk) for x, z in L]
    return L + [(-x, z) for x, z in reversed(L[:-1])]


def valvstenar(name, w, h, z0, tjock, djup, m, rnd, borta=None, y=0.0, bev=0.03):
    """Bågen byggd av kilstenar längs en spetsbåge. borta = index som saknas (rasat)."""
    p = spetsbage_pts(w, h, n=7)
    obs = []
    for i in range(len(p) - 1):
        if borta and i in borta:
            continue
        a, b = V((p[i][0], 0, p[i][1])), V((p[i + 1][0], 0, p[i + 1][1]))
        c = (a + b) / 2
        d = b - a
        ang = math.degrees(math.atan2(d.z, d.x))
        nrm = V((-d.z, 0, d.x)).normalized()
        cc = c + nrm * tjock * 0.5
        obs.append(blk(f'{name}{i}', (d.length * 1.02, djup, tjock), (cc.x, y, cc.z + z0), m, rot=(0, -ang, 0), bev=bev, jit=0.01, rnd=rnd))
    return obs


# ---------------------------------------------------------------- export
def exportera(namn, objs):
    objs = [o for o in objs if o is not None]
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    path = os.path.join(UT, f'm_n_{namn}.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                              export_texcoords=False, export_animations=False, export_materials='EXPORT')
    tri = 0
    for o in objs:
        if o.type == 'MESH':
            o.data.calc_loop_triangles()
            tri += len(o.data.loop_triangles)
    print(f'EXPORT m_n_{namn} tri={tri} kb={os.path.getsize(path) // 1024}')


# ---------------------------------------------------------------- material
def lov_mats(ton='gron'):
    T = {'gron': ('#8fd05a', '#5faa42', '#3c7e36'), 'host': ('#f0c050', '#d88a34', '#a85a2a'), 'skog': ('#6aa04a', '#447e3a', '#2a5a30'),
         'bjork': ('#b8dc66', '#86c04c', '#5a9a3e')}[ton]
    return [mat('lov_ljus', T[0], 0.8), mat('lov', T[1], 0.85), mat('lov_mork', T[2], 0.9)]


# ================================================================ ÄNGEN
@sak
def lov1():
    rnd = random.Random(11)
    Mb = mat('bark', '#86593a', 0.9)
    obs = []
    st, pts = stam('stam', rnd, 2.3, 0.27, Mb, lut=0.05)
    obs.append(st)
    rotter(rnd, 0.27, Mb, n=6, L=0.75, obs=obs)
    toppar = []
    for i in range(5):
        a = TAU * i / 5 + rnd.uniform(-0.3, 0.3)
        p = pts[rnd.randint(5, 7)]
        grenverk(rnd, p, V((math.cos(a), math.sin(a), rnd.uniform(0.7, 1.1))), rnd.uniform(0.9, 1.2), 0.13, 1, Mb, obs, toppar)
    toppar.append((pts[-1], V((0, 0, 1))))
    tr = ihop('stam', obs)
    kr = krona('krona', rnd, toppar, pts[-1] + V((0, 0, 0.55)), lov_mats(), rr=(0.65, 0.9), fyll=4, R0=1.4, seed=1)
    return [tr, kr]


@sak
def lov2():  # högväxt och smal
    rnd = random.Random(22)
    Mb = mat('bark', '#7a5638', 0.9)
    obs = []
    st, pts = stam('stam', rnd, 3.2, 0.22, Mb, lut=0.06, slinga=0.1)
    obs.append(st)
    rotter(rnd, 0.22, Mb, n=5, L=0.6, obs=obs)
    toppar = []
    for i in range(6):
        a = TAU * i / 6 * 1.3 + rnd.uniform(-0.3, 0.3)
        p = pts[rnd.randint(4, 7)]
        grenverk(rnd, p, V((math.cos(a), math.sin(a), rnd.uniform(1.0, 1.6))), rnd.uniform(0.8, 1.1), 0.1, 1, Mb, obs, toppar, sprid=0.4)
    toppar.append((pts[-1], V((0, 0, 1))))
    tr = ihop('stam', obs)
    kr = krona('krona', rnd, toppar, pts[-1] + V((0, 0, 0.5)), lov_mats(), rr=(0.5, 0.72), fyll=4, R0=1.05, sk=(0.85, 0.85, 1.25), seed=2)
    return [tr, kr]


@sak
def lov3():  # bred gammal ek med tjock stam
    rnd = random.Random(33)
    Mb = mat('bark', '#6e4c34', 0.9)
    obs = []
    st, pts = stam('stam', rnd, 1.9, 0.4, Mb, lut=0.04, slinga=0.12, flare=1.7, topp=0.55)
    obs.append(st)
    rotter(rnd, 0.4, Mb, n=7, L=0.95, h=0.6, obs=obs)
    toppar = []
    for i in range(6):
        a = TAU * i / 6 + rnd.uniform(-0.25, 0.25)
        p = pts[rnd.randint(5, 8)]
        grenverk(rnd, p, V((math.cos(a), math.sin(a), rnd.uniform(0.35, 0.7))), rnd.uniform(1.3, 1.7), 0.17, 1, Mb, obs, toppar, sprid=0.5, upp=0.5)
    toppar.append((pts[-1], V((0, 0, 1))))
    tr = ihop('stam', obs)
    kr = krona('krona', rnd, toppar, pts[-1] + V((0, 0, 0.75)), lov_mats(), rr=(0.8, 1.05), fyll=4, R0=1.65, sk=(1.25, 1.25, 0.72), seed=3)
    return [tr, kr]


@sak
def bjork():
    rnd = random.Random(44)
    Mv = mat('bjorkbark', '#eee8dc', 0.7)
    Ms = mat('bjorkflack', '#2e2a2c', 0.8)
    obs = []
    st, pts = stam('stam', rnd, 3.4, 0.14, Mv, lut=0.07, slinga=0.12, flare=1.4, topp=0.5)
    obs.append(st)
    fl = []
    for i in range(26):  # svarta fläckar på stammen
        t = rnd.uniform(0.02, 0.85)
        k = t * (len(pts) - 1)
        p = pts[int(k)].lerp(pts[min(int(k) + 1, len(pts) - 1)], k - int(k))
        a = rnd.uniform(0, TAU)
        rr = 0.14 * (1.4 - 0.4 * min(1, t * 4)) * (1 - 0.5 * t)
        b = blk(f'flack{i}', (rnd.uniform(0.06, 0.14), 0.03, rnd.uniform(0.025, 0.05)), (p.x + math.cos(a) * rr, p.y + math.sin(a) * rr, p.z), Ms, rot=(0, 0, math.degrees(a) + 90), bev=0)
        fl.append(b)
    toppar = []
    for i in range(7):
        a = TAU * i / 7 * 1.4 + rnd.uniform(-0.3, 0.3)
        p = pts[rnd.randint(4, 7)]
        grenverk(rnd, p, V((math.cos(a), math.sin(a), rnd.uniform(0.6, 1.3))), rnd.uniform(0.6, 0.9), 0.05, 1, Mv, obs, toppar, sprid=0.5, upp=-0.4, nsec=5)
    toppar.append((pts[-1], V((0, 0, 1))))
    tr = ihop('stam', obs + fl)
    kr = krona('krona', rnd, toppar, pts[-1] + V((0, 0, 0.2)), lov_mats('bjork'), rr=(0.42, 0.6), fyll=4, R0=0.88, sk=(0.8, 0.8, 1.45), seed=4, amp=0.3)
    return [tr, kr]


def gran_bygg(seed, H, R_, skikt, Mmats, Mb):
    rnd = random.Random(seed)
    obs = []
    st, pts = stam('stam', rnd, H * 0.5, R_ * 0.12, Mb, lut=0.0, slinga=0.02, nsec=8, flare=1.5)
    obs.append(st)
    rotter(rnd, R_ * 0.12, Mb, n=5, L=0.45, h=0.25, obs=obs, nsec=5)
    tr = ihop('stam', obs)
    sk = []
    z0 = H * 0.16
    for i in range(skikt):
        t = i / (skikt - 1)
        z = z0 + (H - z0 - 0.4) * t ** 0.9
        rr = R_ * (1 - t * 0.88) * rnd.uniform(0.92, 1.05)
        sk.append(stjarnskikt(f'skikt{i}', rr, 0.55 + rr * 0.5, 0.28 + rr * 0.32, 7 + (skikt - i) // 2, Mmats[i % 2], z, rnd, rot=rnd.uniform(0, 1)))
    sk.append(cyl('topp', 0.09, 0.0, 0.9, (0, 0, H - 0.5), Mmats[0], seg=6))
    kr = ihop('barr', sk)
    mjuka_normaler(kr, [V((0, 0, z0 + i * 0.5 - 1.3)) for i in range(int(H * 2) + 3)], a=0.85)
    return [tr, kr]


def barr_mats(ton='gran'):
    T = {'gran': ('#3f8a4a', '#2e6a3e'), 'snö': ('#5a9a6a', '#3e7a50')}[ton]
    return [mat('barr_ljus', T[0], 0.85), mat('barr', T[1], 0.9)]


@sak
def gran1():
    return gran_bygg(51, 5.2, 1.7, 8, barr_mats(), mat('bark', '#5a3e2c', 0.9))


@sak
def gran2():
    return gran_bygg(52, 6.6, 1.9, 10, barr_mats(), mat('bark', '#5a3e2c', 0.9))


@sak
def gran3():  # liten och yvig
    return gran_bygg(53, 3.4, 1.4, 6, barr_mats(), mat('bark', '#5a3e2c', 0.9))


def buske_bygg(seed, n, R0, blom=None):
    rnd = random.Random(seed)
    M = lov_mats()
    kl = []
    C = V((0, 0, R0 * 0.55))
    for i in range(n):
        a = TAU * i / n + rnd.uniform(-0.3, 0.3)
        d = rnd.uniform(0.35, 0.65) * R0
        c = V((math.cos(a) * d, math.sin(a) * d, R0 * rnd.uniform(0.35, 0.65)))
        kl.append(klump(f'b{i}', R0 * rnd.uniform(0.5, 0.65), c, M[2] if c.z < R0 * 0.45 else M[1], sc=(1, 1, 0.85), amp=0.28, seed=seed + i, platt=-0.55))
    kl.append(klump('btopp', R0 * 0.6, C + V((0, 0, R0 * 0.3)), M[0], sc=(1, 1, 0.8), amp=0.28, seed=seed + 30))
    ob = ihop('buske', kl)
    mjuka_normaler(ob, [C - V((0, 0, R0 * 0.3))], a=0.85)
    res = [ob]
    if blom:
        Mbl = mat('bar', blom, 0.5)
        bl = []
        for i in range(16):
            a = rnd.uniform(0, TAU)
            e = rnd.uniform(0.1, 1.2)
            p = C + V((math.cos(a) * math.cos(e) * R0 * 0.95, math.sin(a) * math.cos(e) * R0 * 0.95, math.sin(e) * R0 * 0.75 + R0 * 0.1))
            bl.append(sphere(f'bar{i}', R0 * 0.07, tuple(p), Mbl, seg=8, rings=5))
        res.append(ihop('bar', bl))
    return res


@sak
def buske1():
    return buske_bygg(61, 6, 0.75)


@sak
def buske2():  # med röda bär
    return buske_bygg(62, 5, 0.6, blom='#e0404a')


def sten_bygg(namn_seed, r, sc, snitt, mossa='#6a9a44', sub=3, n=1, sprid=0.0):
    rnd = random.Random(namn_seed)
    Ms = mat('sten', '#a8a298', 0.9)
    Mm = mat('mossa', mossa, 0.95)
    obs = []
    for i in range(n):
        rr = r * (1 if i == 0 else rnd.uniform(0.35, 0.55))
        a = rnd.uniform(0, TAU)
        d = 0 if i == 0 else r * sprid * rnd.uniform(0.9, 1.3)
        o = huggen(f'sten{i}', rr, (math.cos(a) * d, math.sin(a) * d, -0.04 * rr), [Ms, Mm], sc=sc, seed=namn_seed + i, sub=sub, snitt=snitt)
        o.rotation_euler = (0, 0, rnd.uniform(0, TAU))
        obs.append(o)
    return [ihop('sten', obs)]


@sak
def sten1():
    return sten_bygg(71, 0.32, (1.2, 1, 0.75), 7, n=3, sprid=1.3)


@sak
def sten2():
    return sten_bygg(72, 0.75, (1.3, 1, 0.8), 9, n=3, sprid=1.1)


@sak
def sten3():
    return sten_bygg(73, 1.5, (1.25, 1.0, 0.95), 11, sub=4, n=3, sprid=0.95)


def klippa_bygg(seed, delar, gras='#6aa04a'):
    """Bergsklack: staplade huggna block med gräs/mossa på toppytorna."""
    rnd = random.Random(seed)
    Ms = mat('klippa', '#9a9488', 0.9)
    Mm = mat('mossa', gras, 0.95)
    obs = []
    for i, (x, y, z, r, sc) in enumerate(delar):
        o = huggen(f'k{i}', r, (x, y, z), [Ms, Mm], sc=sc, seed=seed + i * 7, sub=4, snitt=12, amp=0.08, topp=0.7, dmin=0.62, dmax=0.86, upp=(-0.15, 0.6))
        o.rotation_euler = (0, 0, rnd.uniform(-0.4, 0.4))
        obs.append(o)
    return [ihop('klippa', obs)]


@sak
def klippa1():
    return klippa_bygg(81, [(0, 0, -0.3, 2.6, (1.3, 0.9, 1.35)), (2.6, 0.4, -0.3, 1.9, (1.1, 0.9, 1.0)), (-2.3, 0.6, -0.3, 1.7, (1.0, 0.9, 1.15)),
                            (0.6, -0.4, 3.0, 1.5, (1.0, 0.85, 0.8)), (-0.9, -1.4, -0.2, 0.9, (1.1, 1, 0.7)), (1.8, -1.3, -0.2, 0.7, (1, 1, 0.8))])


@sak
def klippa2():  # högre och smalare, med en klack som lutar ut
    return klippa_bygg(82, [(0, 0.3, -0.3, 2.2, (1.5, 0.9, 1.25)), (2.4, 0.5, -0.3, 1.7, (1.1, 0.9, 1.6)), (-2.3, 0.4, -0.3, 1.6, (1.2, 1, 0.95)),
                            (-0.6, 0.6, 2.2, 1.5, (1.6, 0.8, 0.55)), (1.6, -1.1, -0.2, 0.9, (1.2, 1, 0.7)), (-1.3, -1.2, -0.2, 0.7, (1, 1, 0.8))])


def tuva(rnd, obs, M, n=9, h=0.35, r=0.12, c=(0, 0)):
    for i in range(n):
        a = rnd.uniform(0, TAU)
        d = rnd.uniform(0, r)
        p = V((c[0] + math.cos(a) * d, c[1] + math.sin(a) * d, 0))
        l = h * rnd.uniform(0.6, 1.2)
        tip = p + V((math.cos(a) * l * 0.35, math.sin(a) * l * 0.35, l))
        mid = p.lerp(tip, 0.5) + V((0, 0, l * 0.1))
        obs.append(strand(f'strå{len(obs)}', [p, mid, tip], [0.025, 0.018, 0], M, flat=0.3, nsec=4, side=(-math.sin(a), math.cos(a), 0)))


def blomma(rnd, obs, p, Mk, Mm, Ms, r=0.07, n=5):
    stj = [V((p.x, p.y, 0)), V((p.x + rnd.uniform(-0.03, 0.03), p.y, p.z * 0.5)), p]
    obs.append(strand(f'stjalk{len(obs)}', stj, [0.012, 0.011, 0.01], Ms, flat=1, nsec=4))
    for k in range(n):
        a = TAU * k / n
        obs.append(sphere(f'kronblad{len(obs)}', r * 0.55, (p.x + math.cos(a) * r * 0.6, p.y + math.sin(a) * r * 0.6, p.z), Mk, scale=(1, 0.75, 0.3), rot=(0, 0, math.degrees(a)), seg=6, rings=3))
    obs.append(sphere(f'mitt{len(obs)}', r * 0.35, (p.x, p.y, p.z + r * 0.12), Mm, seg=6, rings=4))


@sak
def blommor():
    rnd = random.Random(91)
    Mg = mat('gras', '#6aae44', 0.9)
    Mk = [mat('blomma_a', '#fff4e8', 0.6), mat('blomma_b', '#ffd84a', 0.6), mat('blomma_c', '#ff8ab4', 0.6), mat('blomma_d', '#a890ff', 0.6)]
    Mm = mat('blomma_mitt', '#ffb830', 0.5)
    obs = []
    for i in range(4):
        tuva(rnd, obs, Mg, n=5, h=0.3, r=0.25, c=(rnd.uniform(-0.3, 0.3), rnd.uniform(-0.3, 0.3)))
    for i in range(9):
        a = rnd.uniform(0, TAU)
        d = rnd.uniform(0, 0.45)
        blomma(rnd, obs, V((math.cos(a) * d, math.sin(a) * d, rnd.uniform(0.22, 0.42))), Mk[i % 4], Mm, Mg, r=rnd.uniform(0.06, 0.09))
    return [ihop('blommor', obs)]


@sak
def vass():
    rnd = random.Random(92)
    Mg = mat('vass', '#7a9a48', 0.9)
    Mg2 = mat('vass_ljus', '#a8b860', 0.9)
    Mk = mat('kolv', '#6a3e26', 0.8)
    obs = []
    for i in range(22):
        a = rnd.uniform(0, TAU)
        d = rnd.uniform(0, 0.4)
        p = V((math.cos(a) * d, math.sin(a) * d, 0))
        l = rnd.uniform(0.7, 1.3)
        b = rnd.uniform(-0.25, 0.25)
        tip = p + V((b * l, rnd.uniform(-0.1, 0.1) * l, l))
        obs.append(strand(f'blad{i}', [p, p.lerp(tip, 0.5) + V((b * 0.1, 0, 0.05)), tip], [0.035, 0.028, 0], Mg if i % 3 else Mg2, flat=0.25, nsec=4, side=(math.cos(a + 1.5), math.sin(a + 1.5), 0)))
    for i in range(6):
        a = rnd.uniform(0, TAU)
        d = rnd.uniform(0, 0.3)
        p = V((math.cos(a) * d, math.sin(a) * d, 0))
        l = rnd.uniform(1.1, 1.5)
        obs.append(strand(f'kolvstjalk{i}', [p, p + V((0.04, 0, l * 0.6)), p + V((0.06, 0, l + 0.25))], [0.014, 0.012, 0.008], Mg, flat=1, nsec=4))
        obs.append(cyl(f'kolv{i}', 0.045, 0.045, 0.24, (p.x + 0.055, p.y, l - 0.02), Mk, seg=8))
        obs.append(sphere(f'kolvtopp{i}', 0.045, (p.x + 0.055, p.y, l + 0.22), Mk, seg=8, rings=5))
    return [ihop('vass', obs)]


@sak
def kvarn():
    rnd = random.Random(101)
    Ms = mat('kvarnsten', '#e2d8c4', 0.9)
    Ms2 = mat('sten_mork', '#a89a86', 0.9)
    Mt = mat('tra', '#8a5a36', 0.8)
    Mt2 = mat('tra_mork', '#5e3c26', 0.85)
    Mtak = mat('tak', '#b4483a', 0.7)
    Mduk = mat('duk', '#f4ead2', 0.9)
    Mf = mat('fonster', '#2c2540', 0.4)
    Mj = mat('jarn', '#4a4650', 0.45, 0.7)
    Mg = mat('guld', '#f0c050', 0.3, 0.9)
    H = 5.6
    r0, r1 = 2.0, 1.45
    rz = lambda z: r0 - (r0 - r1) * z / H
    obs = [cyl('torn', r0, r1, H, (0, 0, -0.1), Ms, seg=24)]
    for i, z in enumerate((1.4, 2.8, 4.2)):
        obs.append(torus(f'skift{i}', rz(z) + 0.02, 0.045, (0, 0, z), Ms2, seg=24, rseg=4))
    for i in range(16):
        a = TAU * i / 16
        obs.append(blk(f'sockel{i}', (0.78, 0.42, 0.5), (math.cos(a) * 2.06, math.sin(a) * 2.06, 0.18), Ms2, rot=(0, 0, math.degrees(a) + 90), bev=0.05, jit=0.03, rnd=rnd))
    # dörren (fram = -Y)
    obs.append(blk('dorr', (0.9, 0.3, 1.5), (0, -1.9, 0.75), Mt2, bev=0.02))
    obs.append(cyl('dorrbage', 0.45, 0.45, 0.3, (0, -1.75, 1.5), Mt2, rot=(90, 0, 0), seg=14))
    for k in range(2):
        obs.append(blk(f'beslag{k}', (0.95, 0.34, 0.06), (0, -1.92, 0.45 + k * 0.7), Mj, bev=0))
    for i, p in enumerate(bage((0, -2.0, 1.5), 0.6, 0, math.pi, 7)):
        a = math.degrees(math.atan2(p.z - 1.5, p.x))
        obs.append(blk(f'dorrsten{i}', (0.22, 0.3, 0.26), (p.x, -2.0, p.z), Ms2, rot=(0, -a + 90, 0), bev=0.03))
    obs.append(blk('trappa1', (1.5, 0.6, 0.16), (0, -2.35, 0.08), Ms2, bev=0.04))
    obs.append(blk('trappa2', (1.2, 0.35, 0.16), (0, -2.15, 0.22), Ms2, bev=0.04))
    # fönster
    for i, (a, z) in enumerate(((-120, 2.3), (-60, 3.5), (-95, 4.5), (60, 2.6), (150, 3.6))):
        ar = math.radians(a)
        rr = rz(z)
        p = V((math.cos(ar) * rr, math.sin(ar) * rr, z))
        obs.append(blk(f'fonster{i}', (0.42, 0.2, 0.6), tuple(p), Mf, rot=(0, 0, a + 90), bev=0))
        obs.append(blk(f'fonsterram{i}', (0.56, 0.16, 0.74), tuple(p - V((math.cos(ar), math.sin(ar), 0)) * 0.03), Mt, rot=(0, 0, a + 90), bev=0.02))
        obs.append(blk(f'fonsterbank{i}', (0.66, 0.3, 0.08), tuple(p + V((math.cos(ar) * 0.06, math.sin(ar) * 0.06, -0.38))), Ms2, rot=(0, 0, a + 90), bev=0.02))
    # galleriet
    zg = H - 0.45
    obs.append(cyl('galleri', 2.25, 2.25, 0.12, (0, 0, zg), Mt, seg=28))
    for i in range(20):
        a = TAU * i / 20
        obs.append(blk(f'stolpe{i}', (0.07, 0.07, 0.62), (math.cos(a) * 2.15, math.sin(a) * 2.15, zg + 0.42), Mt2, bev=0))
    obs.append(torus('racke', 2.15, 0.05, (0, 0, zg + 0.74), Mt, seg=28, rseg=5))
    obs.append(torus('racke2', 2.15, 0.03, (0, 0, zg + 0.42), Mt, seg=28, rseg=4))
    for i in range(10):
        a = TAU * i / 10
        p = V((math.cos(a) * 1.85, math.sin(a) * 1.85, zg - 0.3))
        obs.append(blk(f'konsol{i}', (0.5, 0.08, 0.08), tuple(p), Mt2, rot=(0, -40, math.degrees(a)), bev=0))
    # huven: takspån i rader
    zk = H - 0.1
    for k in range(6):
        rb = 1.75 - k * 0.27
        obs.append(cyl(f'tak{k}', rb, max(rb - 0.36, 0.05), 0.42, (0, 0, zk + k * 0.33), Mtak if k % 2 == 0 else mat('tak_mork', '#943a30', 0.7), seg=24))
    obs.append(sphere('knopp', 0.16, (0, 0, zk + 2.2), Mg, seg=12, rings=8))
    obs.append(cyl('spira', 0.04, 0.0, 0.5, (0, 0, zk + 2.3), Mg, seg=6))
    obs.append(cyl('axelhus', 0.42, 0.36, 0.9, (0, -0.9, zk + 0.85), Mt2, rot=(90, 0, 0), seg=12))
    # styrstången bak och vagnshjulet
    obs.append(strand('styrstang', [V((0, 1.2, zk + 0.5)), V((0, 2.6, 2.6)), V((0, 3.9, 0.35))], [0.1, 0.09, 0.08], Mt2, flat=1, nsec=6))
    obs.append(torus('hjul', 0.38, 0.05, (0.12, 3.95, 0.4), Mt, rot=(0, 90, 0), seg=16, rseg=5))
    for k in range(4):
        obs.append(blk(f'eker{k}', (0.05, 0.74, 0.04), (0.12, 3.95, 0.4), Mt2, rot=(45 * k, 0, 0), bev=0))
    # säckar och tunna vid dörren
    for i, (x, y) in enumerate(((1.05, -2.25), (1.35, -2.0), (1.2, -2.5))):
        obs.append(klump(f'sack{i}', 0.28, (x, y, 0.26), mat('sack', '#e0cfa0', 0.95), sc=(1, 0.9, 1.15), amp=0.1, sub=2, seed=i))
    obs.append(cyl('tunna', 0.3, 0.3, 0.75, (-1.15, -2.2, 0), Mt, seg=14))
    for k in range(2):
        obs.append(torus(f'tunnband{k}', 0.31, 0.025, (-1.15, -2.2, 0.15 + k * 0.45), Mj, seg=14, rseg=4))
    body = ihop('kvarn', obs)
    # vingarna: navet i origo, vingarna i XZ-planet, roterar runt Y (= three.js lokala Z)
    nv = [cyl('navhjul', 0.3, 0.24, 0.5, (0, 0.25, 0), Mt2, rot=(90, 0, 0), seg=14), sphere('navknopp', 0.2, (0, -0.28, 0), Mj, seg=12, rings=8)]
    for k in range(4):
        s = [blk('spar', (0.16, 0.16, 4.5), (0, 0, 2.2), Mt, bev=0.02)]
        for j in range(11):
            z = 0.8 + j * 0.37
            s.append(blk(f'spjale{j}', (1.25, 0.06, 0.06), (0.55, 0.06, z), Mt2, bev=0))
        s.append(blk('list1', (0.06, 0.07, 3.9), (1.15, 0.06, 2.6), Mt2, bev=0))
        s.append(blk('duk', (0.92, 0.025, 3.6), (0.62, 0.11, 2.65), Mduk if k % 2 == 0 else mat('duk_rand', '#e8c8a8', 0.9), bev=0))
        sv = ihop(f'vinge{k}', s)
        sv.rotation_euler = (0, R(45 + 90 * k), 0)
        nv.append(sv)
    nav = ihop('nav', nv)
    nav.location = (0, -1.55, zk + 0.85)
    return [body, nav]


@sak
def stuga():
    rnd = random.Random(111)
    Mr = mat('falu', '#b23a2e', 0.85)
    Mr2 = mat('falu_mork', '#8a2a24', 0.85)
    Mv = mat('vit', '#f4efe4', 0.7)
    Mf = mat('fonster', '#3a4a70', 0.3)
    Md = mat('dorr', '#4a6a8a', 0.7)
    Mtak = mat('tegel', '#6a3a34', 0.85)
    Mtak2 = mat('tegel_mork', '#542c28', 0.85)
    Ms = mat('sten', '#a8a298', 0.9)
    Mt = mat('tra', '#8a5a36', 0.8)
    W_, D, Hh = 5.0, 3.4, 2.5
    obs = [blk('grund', (W_ + 0.3, D + 0.3, 0.35), (0, 0, 0.12), Ms, bev=0.05), blk('vagg', (W_, D, Hh), (0, 0, 0.3 + Hh / 2), Mr, bev=0)]
    # lockpanel
    for side in (-1, 1):
        for i in range(17):
            x = -W_ / 2 + 0.15 + i * (W_ - 0.3) / 16
            obs.append(blk(f'lock{side}{i}', (0.06, 0.05, Hh), (x, side * (D / 2 + 0.02), 0.3 + Hh / 2), Mr2, bev=0))
        for i in range(11):
            y = -D / 2 + 0.15 + i * (D - 0.3) / 10
            obs.append(blk(f'lockg{side}{i}', (0.05, 0.06, Hh), (side * (W_ / 2 + 0.02), y, 0.3 + Hh / 2), Mr2, bev=0))
    for sx in (-1, 1):
        for sy in (-1, 1):
            obs.append(blk(f'horn{sx}{sy}', (0.18, 0.18, Hh + 0.05), (sx * W_ / 2, sy * D / 2, 0.3 + Hh / 2), Mv, bev=0.02))
    # fönster
    def fonster(x, y, rotz, n):
        o = []
        o.append(blk(f'ram{n}', (0.95, 0.12, 1.05), (x, y, 1.65), Mv, rot=(0, 0, rotz), bev=0.015))
        o.append(blk(f'glas{n}', (0.75, 0.13, 0.85), (x, y, 1.65), Mf, rot=(0, 0, rotz), bev=0))
        o.append(blk(f'spr1{n}', (0.06, 0.15, 0.85), (x, y, 1.65), Mv, rot=(0, 0, rotz), bev=0))
        o.append(blk(f'spr2{n}', (0.75, 0.15, 0.06), (x, y, 1.65), Mv, rot=(0, 0, rotz), bev=0))
        o.append(blk(f'bank{n}', (1.1, 0.22, 0.07), (x, y, 1.1), Mv, rot=(0, 0, rotz), bev=0.01))
        return o
    for i, x in enumerate((-1.45, 1.45)):
        obs += fonster(x, -D / 2 - 0.04, 0, f'f{i}')
        obs += fonster(x, D / 2 + 0.04, 0, f'b{i}')
        # blomlåda med blommor
        obs.append(blk(f'blomlada{i}', (0.9, 0.22, 0.2), (x, -D / 2 - 0.2, 0.98), Mt, bev=0.02))
        for k in range(5):
            obs.append(sphere(f'blom{i}{k}', 0.08, (x - 0.32 + k * 0.16, -D / 2 - 0.2, 1.13), mat('blomma_c', '#ff6a8a', 0.6) if k % 2 else mat('blomma_b', '#ffd84a', 0.6), seg=8, rings=5))
    obs += fonster(W_ / 2 + 0.04, 0, 90, 'g')
    obs += fonster(-W_ / 2 - 0.04, 0, 90, 'g2')
    # dörren med farstukvist
    obs.append(blk('dorrkarm', (1.1, 0.14, 2.05), (0, -D / 2 - 0.04, 0.3 + 1.0), Mv, bev=0.015))
    obs.append(blk('dorrblad', (0.85, 0.16, 1.9), (0, -D / 2 - 0.05, 0.3 + 0.95), Md, bev=0.01))
    for k in range(3):
        obs.append(blk(f'dorrlist{k}', (0.7, 0.18, 0.05), (0, -D / 2 - 0.05, 0.6 + k * 0.6), mat('dorr_ljus', '#6a8aaa', 0.7), bev=0))
    obs.append(sphere('handtag', 0.04, (0.3, -D / 2 - 0.16, 1.25), mat('guld', '#e8b850', 0.3, 0.9), seg=8, rings=5))
    obs.append(blk('trapp1', (1.6, 0.7, 0.18), (0, -D / 2 - 0.45, 0.09), Ms, bev=0.03))
    obs.append(blk('trapp2', (1.3, 0.4, 0.18), (0, -D / 2 - 0.3, 0.27), Ms, bev=0.03))
    for sx in (-1, 1):
        obs.append(blk(f'kvistpelare{sx}', (0.1, 0.1, 2.0), (sx * 0.7, -D / 2 - 0.75, 1.3), Mv, bev=0))
    kvist = outline('kvistgavel', [(-0.95, 0), (0.95, 0), (0, 0.6)], 0.9, (0, -D / 2 - 0.4, 2.3), Mr, rot=(0, 0, 0), bevel=0)
    obs.append(kvist)
    for sx in (-1, 1):
        obs.append(blk(f'kvisttak{sx}', (1.15, 1.1, 0.08), (sx * 0.5, -D / 2 - 0.45, 2.62), Mtak, rot=(0, sx * 32, 0), bev=0.01))
    # taket
    rise, over = 1.55, 0.35
    hd = D / 2 + over
    L = math.hypot(hd, rise)
    ang = math.degrees(math.atan2(rise, hd))
    zt = 0.3 + Hh
    for s in (-1, 1):
        for k in range(8):
            t = (k + 0.5) / 8
            yy = s * (hd - t * hd)
            zz = zt - 0.12 + rise * t
            obs.append(blk(f'takrad{s}{k}', (W_ + 0.8, L / 8 + 0.06, 0.1), (0, yy, zz + 0.04), Mtak if k % 2 else Mtak2, rot=(-s * ang, 0, 0), bev=0.02))
    obs.append(cyl('nock', 0.1, 0.1, W_ + 0.85, (-(W_ + 0.85) / 2, 0, zt + rise - 0.03), Mtak2, rot=(0, 90, 0), seg=8))
    for sx in (-1, 1):
        g = outline(f'gavel{sx}', [(-D / 2, 0), (D / 2, 0), (0, rise - 0.05)], 0.1, (sx * (W_ / 2 - 0.02), 0, zt), Mr, rot=(0, 0, 90), bevel=0)
        obs.append(g)
        for s in (-1, 1):  # vindskivor
            obs.append(blk(f'vindskiva{sx}{s}', (0.06, L + 0.1, 0.16), (sx * (W_ / 2 + 0.42), s * hd / 2, zt + rise / 2 - 0.05), Mv, rot=(-s * ang, 0, 0), bev=0))
    # skorsten
    obs.append(blk('skorsten', (0.5, 0.5, 1.6), (1.2, 0.45, zt + 1.25), mat('skorsten', '#d8cfc2', 0.9), bev=0.02))
    obs.append(blk('skorstenlock', (0.62, 0.62, 0.1), (1.2, 0.45, zt + 2.08), Ms, bev=0.01))
    # vedtrave och tunna
    Mv2 = mat('ved', '#c89a68', 0.8)
    for r_ in range(3):
        for i in range(5 - r_):
            obs.append(cyl(f'ved{r_}{i}', 0.12, 0.12, 0.8, (W_ / 2 + 0.25, -1.0 + i * 0.26 + r_ * 0.13, 0.13 + r_ * 0.22), Mv2 if (i + r_) % 2 else Mt, rot=(90, 0, 0), seg=8))
    obs.append(cyl('tunna', 0.3, 0.3, 0.75, (-W_ / 2 - 0.4, -1.2, 0), Mt, seg=14))
    for k in range(2):
        obs.append(torus(f'tunnband{k}', 0.31, 0.025, (-W_ / 2 - 0.4, -1.2, 0.15 + k * 0.45), mat('jarn', '#4a4650', 0.45, 0.7), seg=14, rseg=4))
    obs.append(blk('bank', (1.2, 0.35, 0.08), (-1.5, -D / 2 - 0.45, 0.45), Mt, bev=0.01))
    for sx in (-1, 1):
        obs.append(blk(f'bankben{sx}', (0.08, 0.3, 0.42), (-1.5 + sx * 0.5, -D / 2 - 0.45, 0.21), Mt, bev=0))
    return [ihop('stuga', obs)]


@sak
def gard():
    """Gärdesgård, 3 m lång längs X: stolpar i par och sneda slanor."""
    rnd = random.Random(121)
    Mt = mat('grastra', '#9a8266', 0.9)
    Mt2 = mat('grastra_mork', '#6e5a46', 0.9)
    obs = []
    for i in range(4):
        x = -1.5 + i
        for s in (-1, 1):
            obs.append(cyl(f'stor{i}{s}', 0.045, 0.035, 1.25, (x + rnd.uniform(-0.02, 0.02), s * 0.07, -0.05), Mt2, rot=(s * -4, 0, 0), seg=6))
        for k in range(2):
            obs.append(torus(f'vidja{i}{k}', 0.1, 0.02, (x, 0, 0.55 + k * 0.45), Mt2, scale=(0.6, 1, 1), seg=8, rseg=4))
    for k in range(7):
        x0 = -1.75 + k * 0.5
        obs.append(strand(f'slana{k}', [V((x0, 0, 0.08)), V((x0 + 0.55, 0.01 * k % 2, 0.55)), V((x0 + 1.1, 0, 1.0))], [0.04, 0.038, 0.032], Mt, flat=1, nsec=6))
    return [ihop('gard', obs)]


@sak
def bro():
    """Stenbro med en båge, 4,6 m lång längs X, 1,7 m bred."""
    rnd = random.Random(131)
    Ms = mat('brosten', '#b0a89a', 0.9)
    Ms2 = mat('brosten_mork', '#8e877c', 0.9)
    Mm = mat('mossa', '#6a9a44', 0.95)
    obs = []
    Lh, Bw, Hm = 2.3, 1.7, 1.0
    # brobanans profil: låg båge
    def z_bana(x):
        return Hm * (1 - (x / Lh) ** 2) + 0.12
    # sidmurar (fyllda former) med bågöppning
    for s in (-1, 1):
        prof = [(-Lh, 0.0)] + [(x, z_bana(x)) for x in [(-Lh + 2 * Lh * i / 10) for i in range(11)]] + [(Lh, 0.0), (1.1, 0.0)] + \
               [(math.cos(a) * 1.1, math.sin(a) * 0.75) for a in [math.pi * i / 10 for i in range(1, 10)]] + [(-1.1, 0.0)]
        obs.append(outline(f'sidmur{s}', prof, 0.3, (0, s * (Bw / 2 - 0.15), 0), Ms, bevel=0.02))
    # bågens kilstenar
    for s in (-1, 1):
        for i in range(11):
            a = math.pi * (i + 0.5) / 11
            p = V((math.cos(a) * 1.18, s * (Bw / 2 - 0.08), math.sin(a) * 0.82))
            obs.append(blk(f'kil{s}{i}', (0.24, 0.2, 0.3), tuple(p), Ms2, rot=(0, -math.degrees(a) + 90, 0), bev=0.03))
    # valvets undersida
    bm = bmesh.new()
    vs = []
    for i in range(11):
        a = math.pi * i / 10
        vs.append([bm.verts.new((math.cos(a) * 1.1, y, math.sin(a) * 0.75)) for y in (-Bw / 2 + 0.2, Bw / 2 - 0.2)])
    for i in range(10):
        bm.faces.new((vs[i][0], vs[i + 1][0], vs[i + 1][1], vs[i][1]))
    obs.append(mk('valv', bm, [Ms2], smooth=False))
    # brobana och räcken
    for i in range(10):
        x = -Lh + (i + 0.5) * 2 * Lh / 10
        dz = (z_bana(x + 0.2) - z_bana(x - 0.2)) / 0.4
        obs.append(blk(f'bana{i}', (2 * Lh / 10 + 0.04, Bw - 0.3, 0.1), (x, 0, z_bana(x) - 0.03), Ms2, rot=(0, -math.degrees(math.atan(dz)), 0), bev=0.02))
        for s in (-1, 1):
            obs.append(blk(f'racke{s}{i}', (2 * Lh / 10 + 0.02, 0.28, 0.32), (x, s * (Bw / 2 - 0.15), z_bana(x) + 0.15), Ms if i % 2 else Ms2, rot=(0, -math.degrees(math.atan(dz)), 0), bev=0.03, jit=0.01, rnd=rnd))
            obs.append(blk(f'rackelock{s}{i}', (2 * Lh / 10 + 0.05, 0.34, 0.08), (x, s * (Bw / 2 - 0.15), z_bana(x) + 0.35), Ms2, rot=(0, -math.degrees(math.atan(dz)), 0), bev=0.02))
    for s in (-1, 1):
        for sx in (-1, 1):
            obs.append(blk(f'pollare{s}{sx}', (0.36, 0.36, 0.7), (sx * (Lh - 0.05), s * (Bw / 2 - 0.15), 0.35), Ms2, bev=0.04))
            obs.append(cyl(f'pollartopp{s}{sx}', 0.17, 0.05, 0.22, (sx * (Lh - 0.05), s * (Bw / 2 - 0.15), 0.7), Ms, seg=8))
    for i in range(5):  # mossa på räcket
        x = rnd.uniform(-Lh * 0.8, Lh * 0.8)
        s = rnd.choice((-1, 1))
        obs.append(klump(f'mossa{i}', 0.16, (x, s * (Bw / 2 - 0.15), z_bana(x) + 0.36), Mm, sc=(1.6, 1, 0.4), amp=0.3, seed=i))
    return [ihop('bro', obs)]


@sak
def brunn():
    rnd = random.Random(141)
    Ms = mat('sten', '#b0a89a', 0.9)
    Ms2 = mat('sten_mork', '#8e877c', 0.9)
    Mt = mat('tra', '#8a5a36', 0.8)
    Mt2 = mat('tra_mork', '#5e3c26', 0.85)
    Mtak = mat('tak', '#b4483a', 0.7)
    Mw = mat('vatten', '#3a7ac0', 0.2, 0, '#2a60a0', 0.6)
    obs = [cyl('inre', 0.62, 0.62, 0.85, (0, 0, 0), Ms2, seg=16)]
    for k in range(3):
        n = 13
        for i in range(n):
            a = TAU * (i + 0.5 * (k % 2)) / n
            obs.append(blk(f'sten{k}{i}', (0.36, 0.26, 0.27), (math.cos(a) * 0.72, math.sin(a) * 0.72, 0.14 + k * 0.28), Ms if (i + k) % 3 else Ms2, rot=(0, 0, math.degrees(a) + 90), bev=0.04, jit=0.015, rnd=rnd))
    obs.append(torus('krans', 0.72, 0.1, (0, 0, 0.9), Ms, seg=20, rseg=6))
    obs.append(cyl('vattenyta', 0.6, 0.6, 0.02, (0, 0, 0.55), Mw, seg=16))
    for sx in (-1, 1):
        obs.append(blk(f'stolpe{sx}', (0.12, 0.12, 1.9), (sx * 0.78, 0, 0.95), Mt2, bev=0.015))
    obs.append(cyl('vals', 0.09, 0.09, 1.5, (-0.75, 0, 1.55), Mt, rot=(0, 90, 0), seg=10))
    obs.append(cyl('rep_rulle', 0.13, 0.13, 0.5, (-0.25, 0, 1.55), mat('rep', '#c8a878', 0.9), rot=(0, 90, 0), seg=10))
    obs.append(strand('vev', [V((0.85, 0, 1.55)), V((1.0, 0, 1.55)), V((1.0, 0, 1.3)), V((1.12, 0, 1.3))], [0.025, 0.025, 0.025, 0.025], mat('jarn', '#4a4650', 0.45, 0.7), flat=1, nsec=5))
    obs.append(cyl('rep', 0.015, 0.015, 0.6, (0, 0, 0.95), mat('rep', '#c8a878', 0.9), seg=5))
    obs.append(cyl('hink', 0.14, 0.17, 0.26, (0, 0, 0.75), Mt, seg=10))
    obs.append(torus('hinkband', 0.16, 0.015, (0, 0, 0.92), mat('jarn', '#4a4650', 0.45, 0.7), seg=10, rseg=4))
    for s in (-1, 1):
        obs.append(blk(f'tak{s}', (2.0, 0.95, 0.07), (0, s * 0.4, 2.13), Mtak, rot=(-s * 35, 0, 0), bev=0.01))
        for k in range(3):
            obs.append(blk(f'takrad{s}{k}', (2.04, 0.05, 0.05), (0, s * (0.12 + k * 0.27), 2.32 - k * 0.19), mat('tak_mork', '#943a30', 0.7), bev=0))
    obs.append(cyl('nock', 0.06, 0.06, 2.1, (-1.05, 0, 2.43), Mt2, rot=(0, 90, 0), seg=6))
    return [ihop('brunn', obs)]


# ================================================================ TÖRNSKOGEN
@sak
def jattetrad():
    rnd = random.Random(151)
    Mb = mat('bark', '#5e4434', 0.9)
    Mb2 = mat('bark_ljus', '#7a5a44', 0.9)
    Mm = mat('mossa', '#7a9a52', 0.95)
    obs = []
    st, pts = stam('stam', rnd, 5.5, 0.95, Mb, lut=0.04, slinga=0.3, flare=1.7, topp=0.55, nsec=14, n=10)
    obs.append(st)
    # vridna åsar längs stammen
    for i in range(5):
        a0 = TAU * i / 5
        q = []
        for k in range(8):
            t = k / 7
            p = pts[int(t * (len(pts) - 1))]
            rr = 0.95 * (1.7 - 0.7 * min(1, t * 4)) * (1 - 0.45 * t)
            a = a0 + t * 1.6
            q.append(p + V((math.cos(a) * rr * 0.92, math.sin(a) * rr * 0.92, 0)))
        obs.append(strand(f'as{i}', q, [0.2, 0.18, 0.15, 0.13, 0.12, 0.1, 0.08, 0.04], Mb2, flat=0.6, nsec=6))
    rotter(rnd, 0.95, Mb, n=8, L=2.2, h=1.1, obs=obs, nsec=8, tjock=0.55)
    toppar = []
    for i in range(6):
        a = TAU * i / 6 + rnd.uniform(-0.25, 0.25)
        p = pts[rnd.randint(6, 9)]
        grenverk(rnd, p, V((math.cos(a), math.sin(a), rnd.uniform(0.35, 0.8))), rnd.uniform(2.6, 3.4), 0.36, 2, Mb, obs, toppar, barn=(2, 2), sprid=0.5, upp=0.4, nsec=8)
    toppar.append((pts[-1], V((0, 0, 1))))
    tr = ihop('stam', obs)
    C = pts[-1] + V((0, 0, 1.2))
    kr = krona('krona', rnd, toppar, C, lov_mats('skog'), rr=(1.4, 1.85), fyll=7, R0=3.0, sk=(1.35, 1.35, 0.62), seed=5, maxk=9)
    # hängande mossa från grenarna
    hp = [p - V((0, 0, 0.3)) for p, d in toppar[::2]] + [pts[7] + V((0.8, 0.2, 0)), pts[6] + V((-0.7, -0.5, 0))]
    mo = ihop('mossa', hangmossa('hang', rnd, hp, Mm, L=(1.2, 2.4), w=0.12))
    for i in range(4):  # mosskuddar i rotvecken
        a = rnd.uniform(0, TAU)
        mo2 = klump(f'kudde{i}', 0.45, (math.cos(a) * 1.4, math.sin(a) * 1.4, 0.1), Mm, sc=(1.4, 1, 0.45), amp=0.3, seed=i)
        mo = ihop('mossa', [mo, mo2])
    return [tr, kr, mo]


@sak
def svampar():
    rnd = random.Random(161)
    Mf = mat('fot', '#f0e6d2', 0.7)
    Mh = mat('hatt', '#d8443a', 0.6)
    Mp = mat('prick', '#fff8ec', 0.6)
    Mu = mat('skivor', '#e8d0b0', 0.8)
    obs = []
    for i, (x, y, h, r) in enumerate(((0, 0, 0.55, 0.3), (0.38, 0.2, 0.32, 0.2), (-0.3, 0.28, 0.4, 0.22), (0.15, -0.32, 0.22, 0.14), (-0.42, -0.15, 0.18, 0.11))):
        b = rnd.uniform(-0.08, 0.08)
        obs.append(strand(f'fot{i}', [V((x, y, 0)), V((x + b * 0.5, y, h * 0.5)), V((x + b, y, h))], [r * 0.3, r * 0.24, r * 0.22], Mf, flat=1, nsec=8))
        sh = sphere(f'hatt{i}', r, (x + b, y, h), Mh, scale=(1, 1, 0.62), seg=16, rings=8)
        obs.append(sh)
        obs.append(cyl(f'skiva{i}', r * 0.95, r * 0.3, 0.03, (x + b, y, h - 0.03), Mu, seg=14))
        for k in range(6):
            a = rnd.uniform(0, TAU)
            e = rnd.uniform(0.3, 1.2)
            p = V((x + b + math.cos(a) * math.cos(e) * r * 0.98, y + math.sin(a) * math.cos(e) * r * 0.98, h + math.sin(e) * r * 0.6))
            obs.append(sphere(f'prick{i}{k}', r * 0.13, tuple(p), Mp, scale=(1, 1, 0.5), seg=8, rings=4))
    # hatten är en hel sfär: platta till undersidan
    return [ihop('svampar', obs)]


@sak
def stock():
    rnd = random.Random(171)
    Mb = mat('bark', '#6a4a36', 0.9)
    Mi = mat('trakarna', '#d8b888', 0.8)
    Mi2 = mat('arsringar', '#b08a5a', 0.8)
    Mm = mat('mossa', '#6a9a44', 0.95)
    obs = []
    L, r = 3.6, 0.42
    bm = bmesh.new()
    n, rows = 16, 12
    vs = []
    for j in range(rows + 1):
        x = -L / 2 + L * j / rows
        ring = []
        for i in range(n):
            a = TAU * i / n
            rr = r * (1 + 0.07 * math.sin(a * 6 + j * 0.4) + 0.04 * noise.noise(V((x, a, 0)) * 2)) * (1 - 0.08 * (j / rows))
            ring.append(bm.verts.new((x, math.cos(a) * rr, r + math.sin(a) * rr)))
        vs.append(ring)
    for j in range(rows):
        for i in range(n):
            bm.faces.new((vs[j][i], vs[j][(i + 1) % n], vs[j + 1][(i + 1) % n], vs[j + 1][i]))
    obs.append(mk('stock', bm, [Mb], smooth=True))
    for s, rr in ((-1, r * 1.02), (1, r * 0.94)):
        x = s * L / 2
        obs.append(cyl(f'ande{s}', rr * 0.93, rr * 0.93, 0.04, (x - 0.02 * s, 0, r), Mi, rot=(0, 90 * s, 0), seg=16))
        for k in range(2):
            obs.append(torus(f'ring{s}{k}', rr * (0.35 + k * 0.28), 0.015, (x + 0.02 * s, 0, r), Mi2, rot=(0, 90, 0), seg=16, rseg=4))
    # avbrutna grenar
    for i, (x, a, l) in enumerate(((-0.6, 60, 0.6), (0.7, -50, 0.45), (1.2, 100, 0.35))):
        ar = math.radians(a)
        p = V((x, math.cos(ar) * r * 0.9, r + math.sin(ar) * r * 0.9))
        d = V((0.3, math.cos(ar), math.sin(ar))).normalized()
        obs.append(strand(f'stump{i}', [p - d * 0.1, p + d * l * 0.5, p + d * l], [0.11, 0.08, 0.05], Mb, flat=1, nsec=6))
        obs.append(cyl(f'stumpande{i}', 0.05, 0.05, 0.02, tuple(p + d * l), Mi, rot=(0, 0, 0), seg=8))
    for i in range(5):
        x = -L / 2 + 0.4 + i * 0.7 + rnd.uniform(-0.2, 0.2)
        obs.append(klump(f'mossa{i}', 0.3, (x, rnd.uniform(-0.15, 0.15), r * 1.85), Mm, sc=(1.4, 1.1, 0.42), amp=0.32, seed=i))
    # små svampar på sidan
    Mh = mat('svamp', '#e8a040', 0.6)
    for i in range(4):
        x = 0.2 + i * 0.22
        obs.append(sphere(f'tickа{i}', 0.12 - i * 0.015, (x, -r * 0.98, r * (0.9 + i * 0.12)), Mh, scale=(1, 0.8, 0.3), seg=10, rings=5))
    return [ihop('stock', obs)]


@sak
def tornsnar():
    rnd = random.Random(181)
    Mv = mat('torngren', '#7a4a50', 0.8)
    Mt = mat('torn', '#d8c8b0', 0.6)
    Ml = mat('tornlov', '#3a5a34', 0.85)
    obs = []
    for i in range(11):
        a0 = rnd.uniform(0, TAU)
        p0 = V((math.cos(a0) * rnd.uniform(0, 0.4), math.sin(a0) * rnd.uniform(0, 0.4), -0.05))
        a1 = a0 + rnd.uniform(1.5, 3.5)
        p2 = V((math.cos(a1) * rnd.uniform(0.6, 1.1), math.sin(a1) * rnd.uniform(0.6, 1.1), rnd.uniform(-0.05, 0.4)))
        p1 = (p0 + p2) / 2 + V((0, 0, rnd.uniform(0.6, 1.2)))
        pts = [p0.lerp(p1, t) * (1 - t) + p1.lerp(p2, t) * t for t in (k / 9 for k in range(10))]
        obs.append(strand(f'ranka{i}', pts, [0.05 - 0.003 * k for k in range(10)], Mv, flat=1, nsec=5))
        for k in range(1, 9, 1):
            p = pts[k]
            d = (pts[k + 1] - pts[k - 1]).normalized()
            o = d.orthogonal().normalized()
            o = Matrix.Rotation(rnd.uniform(0, TAU), 3, d) @ o
            obs.append(cyl(f'tagg{i}{k}', 0.025, 0.0, 0.13, tuple(p), Mt, rot=tuple(math.degrees(x) for x in o.to_track_quat('Z', 'Y').to_euler()), seg=4, smooth=False))
        if i % 2 == 0:
            for k in (3, 6):
                obs.append(sphere(f'blad{i}{k}', 0.1, tuple(pts[k] + V((0, 0, 0.05))), Ml, scale=(1, 0.5, 0.25), rot=(0, 0, rnd.uniform(0, 180)), seg=8, rings=4))
    return [ihop('tornsnar', obs)]


@sak
def rotbage():
    """Rötter som slingrar upp ur marken och ned igen."""
    rnd = random.Random(191)
    Mb = mat('bark', '#5e4434', 0.9)
    Mm = mat('mossa', '#6a9a44', 0.95)
    obs = []
    for i in range(6):
        a = rnd.uniform(-0.5, 0.5)
        x0 = -1.4 + i * 0.5 + rnd.uniform(-0.15, 0.15)
        L = rnd.uniform(0.9, 1.6)
        h = rnd.uniform(0.3, 0.7)
        d = V((math.cos(a), math.sin(a), 0))
        p0 = V((x0, rnd.uniform(-0.4, 0.4), -0.15))
        pts = [p0 + d * L * t + V((0, 0, h * math.sin(math.pi * t) + 0.05 * math.sin(t * 9))) for t in (k / 8 for k in range(9))]
        obs.append(strand(f'rot{i}', pts, [0.13, 0.13, 0.12, 0.11, 0.1, 0.09, 0.08, 0.08, 0.07], Mb, flat=0.8, nsec=7, side=(0, 0, 1)))
        if i % 2:
            obs.append(klump(f'mossa{i}', 0.14, tuple(pts[4] + V((0, 0, 0.1))), Mm, sc=(1.5, 1, 0.5), amp=0.3, seed=i))
    return [ihop('rotbage', obs)]


@sak
def mossa():
    """Gren med hängande mossa (att lägga på valv, murar och grenar)."""
    rnd = random.Random(201)
    Mb = mat('bark', '#5e4434', 0.9)
    Mm = mat('hangmossa', '#8aa860', 0.95)
    obs = [strand('gren', [V((-1.1, 0, 0)), V((0, 0.05, 0.12)), V((1.1, 0, 0.02))], [0.08, 0.07, 0.04], Mb, flat=1, nsec=6)]
    pts = [V((-0.9 + i * 0.2, 0, 0.05 * math.sin(i))) for i in range(10)]
    obs += hangmossa('m', rnd, pts, Mm, L=(0.5, 1.3), w=0.09)
    return [ihop('mossa', obs)]


# ================================================================ KRYPTAN
def krypt_mats():
    return mat('kryptsten', '#a49cb4', 0.9), mat('kryptsten_mork', '#7e7690', 0.9), mat('mossa', '#5e7a52', 0.95)


@sak
def valv():
    """Rasat gotiskt valv på två pelare, 3,4 m brett."""
    rnd = random.Random(211)
    Ms, Ms2, Mm = krypt_mats()
    obs = []
    w, zp = 2.6, 2.6
    for s in (-1, 1):
        x = s * (w / 2 + 0.25)
        obs.append(blk(f'bas{s}', (0.85, 0.85, 0.4), (x, 0, 0.2), Ms2, bev=0.05))
        for k in range(6):
            obs.append(blk(f'pelare{s}{k}', (0.6, 0.6, 0.42), (x + rnd.uniform(-0.02, 0.02), 0, 0.4 + 0.21 + k * 0.4), Ms if k % 2 else Ms2, bev=0.04, jit=0.015, rnd=rnd))
        obs.append(blk(f'kapitäl{s}', (0.8, 0.8, 0.22), (x, 0, zp + 0.1), Ms2, bev=0.04))
        for dx in (-1, 1):
            obs.append(cyl(f'kolonett{s}{dx}', 0.08, 0.08, zp - 0.4, (x + dx * 0.33, -0.33, 0.4), Ms, seg=8))
    br = {6, 7, 8, 9, 10}  # rasade stenar på höger sida
    obs += valvstenar('kil', w + 0.5, 1.9, zp + 0.2, 0.42, 0.62, Ms, rnd, borta=br)
    obs += valvstenar('kil2', w + 1.25, 2.3, zp + 0.2, 0.25, 0.5, Ms2, rnd, borta={7, 8, 9, 10, 11, 12, 13}, y=-0.08)
    # nedfallna stenar
    for i in range(6):
        obs.append(blk(f'ras{i}', (rnd.uniform(0.3, 0.5), rnd.uniform(0.4, 0.6), rnd.uniform(0.3, 0.42)), (rnd.uniform(0.6, 2.4), rnd.uniform(-1.0, 0.8), 0.16), Ms if i % 2 else Ms2,
                       rot=(rnd.uniform(-20, 20), rnd.uniform(-20, 20), rnd.uniform(0, 90)), bev=0.04, jit=0.03, rnd=rnd))
    for i in range(4):
        obs.append(klump(f'mossa{i}', 0.22, (-(w / 2 + 0.25) + rnd.uniform(-0.2, 0.2), rnd.uniform(-0.3, 0.3), 0.4 + i * 0.75), Mm, sc=(1.2, 1, 0.6), amp=0.3, seed=i))
    obs += hangmossa('hang', rnd, [V((-(w / 2) + 0.3 + i * 0.25, 0, zp + 1.4 + 0.25 * math.sin(i))) for i in range(4)], Mm, L=(0.5, 1.1), w=0.08)
    return [ihop('valv', obs)]


def kolonn_bygg(name, h, rnd, Ms, Ms2, bruten=False):
    obs = [blk('fot1', (1.0, 1.0, 0.25), (0, 0, 0.125), Ms2, bev=0.04), blk('fot2', (0.82, 0.82, 0.2), (0, 0, 0.35), Ms, bev=0.04)]
    obs.append(torus('fotring', 0.36, 0.06, (0, 0, 0.5), Ms, seg=20, rseg=5))
    # räfflat skaft
    bm = bmesh.new()
    n, rows = 24, 6
    vs = []
    for j in range(rows + 1):
        t = j / rows
        ring = []
        for i in range(n):
            a = TAU * i / n
            rr = (0.33 if i % 2 == 0 else 0.3) * (1 - 0.06 * t)
            z = 0.5 + h * t
            if bruten and j == rows:
                z += rnd.uniform(-0.25, 0.2) + 0.15 * math.sin(a * 2)
            ring.append(bm.verts.new((math.cos(a) * rr, math.sin(a) * rr, z)))
        vs.append(ring)
    for j in range(rows):
        for i in range(n):
            bm.faces.new((vs[j][i], vs[j][(i + 1) % n], vs[j + 1][(i + 1) % n], vs[j + 1][i]))
    bm.faces.new(vs[-1])
    obs.append(mk(name, bm, [Ms], smooth=False))
    if not bruten:
        obs.append(torus('halsring', 0.33, 0.05, (0, 0, 0.5 + h), Ms2, seg=20, rseg=5))
        obs.append(cyl('kapitäl', 0.32, 0.55, 0.4, (0, 0, 0.5 + h), Ms, seg=8))
        obs.append(blk('abakus', (1.0, 1.0, 0.2), (0, 0, 0.5 + h + 0.5), Ms2, bev=0.04))
    return obs


@sak
def kolonn():
    rnd = random.Random(221)
    Ms, Ms2, Mm = krypt_mats()
    obs = kolonn_bygg('skaft', 3.4, rnd, Ms, Ms2)
    obs.append(klump('mossa', 0.3, (0.3, -0.2, 0.55), Mm, sc=(1.2, 1, 0.5), amp=0.3, seed=2))
    return [ihop('kolonn', obs)]


@sak
def kolonn_bruten():
    rnd = random.Random(222)
    Ms, Ms2, Mm = krypt_mats()
    obs = kolonn_bygg('skaft', 1.5, rnd, Ms, Ms2, bruten=True)
    for i, (x, y, a) in enumerate(((1.0, 0.5, 20), (1.7, -0.2, 70))):  # nedfallna trummor
        obs.append(cyl(f'trumma{i}', 0.32, 0.32, 0.8, (x, y + 0.4, 0.32), Ms, rot=(90, 0, a), seg=12, smooth=False))
    obs.append(blk('kapitäl_ned', (0.9, 0.9, 0.3), (-1.0, 0.6, 0.13), Ms2, rot=(8, 4, 30), bev=0.04))
    for i in range(3):
        obs.append(klump(f'mossa{i}', 0.25, (rnd.uniform(-0.4, 0.4), rnd.uniform(-0.4, 0.4), 0.55 + i * 0.3), Mm, sc=(1.2, 1, 0.5), amp=0.3, seed=i))
    return [ihop('kolonn', obs)]


@sak
def grav1():
    rnd = random.Random(231)
    Ms, Ms2, Mm = krypt_mats()
    prof = [(-0.4, 0), (0.4, 0)] + [(math.cos(a) * 0.4, 0.95 + math.sin(a) * 0.4) for a in [math.pi * i / 10 for i in range(11)]]
    obs = [outline('sten', prof, 0.18, (0, 0, 0.15), Ms, bevel=0.03)]
    obs.append(blk('kors1', (0.08, 0.05, 0.6), (0, -0.1, 0.95), Ms2, bev=0.01))
    obs.append(blk('kors2', (0.36, 0.05, 0.08), (0, -0.1, 1.1), Ms2, bev=0.01))
    obs.append(blk('sockel', (1.0, 0.5, 0.2), (0, 0, 0.08), Ms2, bev=0.03))
    obs.append(klump('mossa', 0.18, (-0.25, -0.05, 1.3), Mm, sc=(1.4, 1, 0.5), amp=0.3, seed=1))
    ob = ihop('grav', obs)
    ob.rotation_euler = (R(-6), R(5), 0)
    return [ihop('grav', [ob])]


@sak
def grav2():
    rnd = random.Random(232)
    Ms, Ms2, Mm = krypt_mats()
    obs = [blk('stav', (0.22, 0.18, 1.6), (0, 0, 0.95), Ms, bev=0.02), blk('arm', (0.95, 0.18, 0.22), (0, 0, 1.3), Ms, bev=0.02)]
    obs.append(torus('ring', 0.3, 0.05, (0, 0, 1.3), Ms2, rot=(90, 0, 0), seg=20, rseg=5))
    obs.append(blk('sockel1', (0.8, 0.6, 0.25), (0, 0, 0.12), Ms2, bev=0.03))
    obs.append(blk('sockel2', (0.55, 0.42, 0.2), (0, 0, 0.32), Ms, bev=0.03))
    obs.append(klump('mossa', 0.15, (0.1, -0.05, 0.42), Mm, sc=(1.6, 1.2, 0.5), amp=0.3, seed=3))
    ob = ihop('grav', obs)
    ob.rotation_euler = (R(4), R(-7), 0)
    return [ihop('grav', [ob])]


@sak
def grav3():  # obelisk och en liten sten bredvid
    rnd = random.Random(233)
    Ms, Ms2, Mm = krypt_mats()
    obs = [blk('fot', (0.7, 0.7, 0.3), (0, 0, 0.15), Ms2, bev=0.03), cyl('obelisk', 0.24, 0.14, 1.7, (0, 0, 0.3), Ms, seg=4, smooth=False, rot=(0, 0, 45)),
           cyl('obelisktopp', 0.142, 0.0, 0.28, (0, 0, 2.0), Ms2, seg=4, smooth=False, rot=(0, 0, 45))]
    o = blk('liten', (0.45, 0.14, 0.55), (0.7, 0.2, 0.25), Ms, rot=(10, -14, 20), bev=0.04)
    obs.append(o)
    obs.append(klump('mossa', 0.2, (0.1, -0.1, 0.32), Mm, sc=(1.6, 1.2, 0.4), amp=0.3, seed=4))
    return [ihop('grav', obs)]


@sak
def kryptingang():
    """Kryptans ingång: gravkor med trappa, spetsbågsportal, glödande dörrspringa och pinakler."""
    rnd = random.Random(241)
    Ms, Ms2, Mm = krypt_mats()
    Mtak = mat('krypttak', '#4a4260', 0.8)
    Md = mat('mork', '#140e1e', 0.9)
    Mg = mat('kryptglod', '#b070ff', 0.4, 0, '#b070ff', 3.0)
    Mj = mat('jarn', '#3a3644', 0.45, 0.7)
    obs = []
    W_, D, H = 3.6, 3.0, 3.0
    obs.append(blk('platå', (W_ + 1.0, D + 1.2, 0.3), (0, 0.2, 0.15), Ms2, bev=0.05))
    for k in range(3):
        obs.append(blk(f'trappa{k}', (2.0 - k * 0.1, 0.4, 0.15), (0, -D / 2 - 0.55 + k * 0.25, 0.075 + k * 0.15), Ms, bev=0.03))
    obs.append(blk('kropp', (W_, D, H), (0, 0.3, 0.3 + H / 2), Ms, bev=0.04))
    for i in range(int(H / 0.5)):  # stenskift
        obs.append(blk(f'skift{i}', (W_ + 0.06, D + 0.06, 0.05), (0, 0.3, 0.55 + i * 0.5), Ms2, bev=0))
    # portalen
    prof = spetsbage_pts(1.3, 1.0, n=7)
    dorr = [(-0.65, 0)] + [(x, z + 1.3) for x, z in prof] + [(0.65, 0)]
    obs.append(outline('dorroppning', dorr, 0.1, (0, -D / 2 + 0.27, 0.3), Md, bevel=0))
    for s in (-1, 1):
        obs.append(blk(f'dorrhalva{s}', (0.6, 0.08, 1.9), (s * 0.36, -D / 2 + 0.2, 0.3 + 0.95), mat('dorrtra', '#3a2a30', 0.8), rot=(0, 0, s * 25), bev=0.01))
    obs.append(blk('springa', (0.18, 0.05, 1.6), (0.0, -D / 2 + 0.24, 1.1), Mg, bev=0))
    obs += valvstenar('portal', 1.55, 1.15, 1.6, 0.26, 0.4, Ms2, rnd, y=-D / 2 + 0.1)
    for s in (-1, 1):
        obs.append(blk(f'portalpelare{s}', (0.26, 0.4, 1.3), (s * 0.9, -D / 2 + 0.1, 0.95), Ms2, bev=0.03))
    # rosfönster
    obs.append(torus('ros', 0.38, 0.07, (0, -D / 2 + 0.27, 3.0), Ms2, rot=(90, 0, 0), seg=20, rseg=5))
    obs.append(cyl('rosglas', 0.33, 0.33, 0.05, (0, -D / 2 + 0.26, 3.0), Mg, rot=(90, 0, 0), seg=16))
    for k in range(4):
        obs.append(blk(f'rosspröjs{k}', (0.66, 0.06, 0.05), (0, -D / 2 + 0.22, 3.0), Ms2, rot=(0, 45 * k, 0), bev=0))
    # sadeltak och gavel
    rise = 1.6
    obs.append(outline('gavel', [(-W_ / 2, 0), (W_ / 2, 0), (0, rise)], 0.25, (0, -D / 2 + 0.42, 0.3 + H), Ms, bevel=0.03))
    L = math.hypot(W_ / 2 + 0.3, rise)
    ang = math.degrees(math.atan2(rise, W_ / 2 + 0.3))
    for s in (-1, 1):
        for k in range(5):
            t = (k + 0.5) / 5
            obs.append(blk(f'tak{s}{k}', (L / 5 + 0.04, D + 0.5, 0.12), (s * (W_ / 2 + 0.3) * (1 - t), 0.3, 0.3 + H + rise * t - 0.05), Mtak if k % 2 else Ms2, rot=(0, s * ang, 0), bev=0.02))
    # pinakler i hörnen och på gaveln
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * (W_ / 2 + 0.05), 0.3 + sy * (D / 2 + 0.05)
            obs.append(blk(f'strav{sx}{sy}', (0.45, 0.45, H + 0.3), (x, y, 0.3 + (H + 0.3) / 2), Ms2, bev=0.04))
            obs.append(cyl(f'pinakel{sx}{sy}', 0.2, 0.0, 1.1, (x, y, 0.6 + H), Ms, seg=4, smooth=False, rot=(0, 0, 45)))
            obs.append(sphere(f'krabba{sx}{sy}', 0.07, (x, y, 1.75 + H), Ms, seg=6, rings=4))
    obs.append(cyl('gavelspira', 0.16, 0.0, 1.0, (0, -D / 2 + 0.42, 0.3 + H + rise - 0.1), Ms2, seg=4, smooth=False, rot=(0, 0, 45)))
    # lyktor vid dörren
    for s in (-1, 1):
        obs.append(blk(f'lykta{s}', (0.18, 0.18, 0.28), (s * 1.3, -D / 2 - 0.05, 2.0), Mj, bev=0.01))
        obs.append(sphere(f'lyktsken{s}', 0.08, (s * 1.3, -D / 2 - 0.15, 2.0), mat('lyktglod', '#ffb860', 0.4, 0, '#ffb860', 4), seg=8, rings=5))
    for i in range(6):
        obs.append(klump(f'mossa{i}', 0.25, (rnd.uniform(-W_ / 2, W_ / 2), -D / 2 + 0.25 + rnd.uniform(-0.1, 0.1), rnd.choice((0.35, 3.25))), Mm, sc=(1.4, 1, 0.5), amp=0.3, seed=i))
    return [ihop('krypt', obs)]


def dodtrad_bygg(seed, H, r, Mb, djup=3, n=5):
    rnd = random.Random(seed)
    obs = []
    st, pts = stam('stam', rnd, H, r, Mb, lut=0.12, slinga=0.18, flare=1.6, topp=0.4, nsec=9)
    obs.append(st)
    rotter(rnd, r, Mb, n=5, L=0.8, obs=obs)
    toppar = []
    for i in range(n):
        a = TAU * i / n + rnd.uniform(-0.4, 0.4)
        p = pts[rnd.randint(4, 8)]
        grenverk(rnd, p, V((math.cos(a), math.sin(a), rnd.uniform(0.3, 1.0))), rnd.uniform(1.0, 1.5) * H / 3, r * 0.42, djup - 1, Mb, obs, toppar, barn=(2, 3), sprid=0.6, upp=0.5, bend=1.1, nsec=6, slut=0.08)
    grenverk(rnd, pts[-1], V((0.1, 0, 1)), H * 0.3, r * 0.4, djup - 2, Mb, obs, toppar, barn=(2, 2), sprid=0.6, bend=1.0, nsec=6, slut=0.08)
    return obs, toppar


@sak
def dodtrad1():
    Mb = mat('dodbark', '#6e6270', 0.9)
    obs, top = dodtrad_bygg(251, 3.2, 0.22, Mb)
    return [ihop('dodtrad', obs)]


@sak
def dodtrad2():  # krokigt och lutande, med hängande mossa
    Mb = mat('dodbark', '#6e6270', 0.9)
    obs, top = dodtrad_bygg(252, 4.0, 0.28, Mb, n=4)
    rnd = random.Random(253)
    obs += hangmossa('mossa', rnd, [p for p, d in top[::3]], mat('hangmossa', '#7a8a60', 0.95), L=(0.4, 0.9), w=0.06)
    return [ihop('dodtrad', obs)]


@sak
def kandelaber():
    rnd = random.Random(261)
    Mj = mat('jarn', '#3a3644', 0.45, 0.75)
    Mv = mat('ljus', '#f4ead0', 0.7)
    Mvax = mat('vax', '#e8dcc0', 0.7)
    Ml = mat('laga', '#ffb040', 0.3, 0, '#ff9a30', 5.0)
    obs = []
    for k in range(3):  # trefot
        a = TAU * k / 3
        obs.append(strand(f'fot{k}', [V((math.cos(a) * 0.45, math.sin(a) * 0.45, 0.02)), V((math.cos(a) * 0.25, math.sin(a) * 0.25, 0.2)), V((0, 0, 0.35))], [0.035, 0.03, 0.03], Mj, flat=1, nsec=5))
        obs.append(sphere(f'klo{k}', 0.05, (math.cos(a) * 0.45, math.sin(a) * 0.45, 0.04), Mj, seg=8, rings=5))
    obs.append(cyl('stang', 0.035, 0.03, 1.4, (0, 0, 0.3), Mj, seg=8))
    for z in (0.6, 1.1):
        obs.append(sphere(f'knut{z}', 0.06, (0, 0, z), Mj, seg=8, rings=5))
    cups = [V((0, 0, 1.75))]
    for s in (-1, 1):
        obs.append(strand(f'arm{s}', [V((0, 0, 1.4)), V((s * 0.35, 0, 1.38)), V((s * 0.42, 0, 1.55))], [0.025, 0.025, 0.025], Mj, flat=1, nsec=5))
        cups.append(V((s * 0.42, 0, 1.58)))
    for i, c in enumerate(cups):
        obs.append(cyl(f'skal{i}', 0.03, 0.1, 0.07, tuple(c - V((0, 0, 0.04))), Mj, seg=10))
        h = 0.28 if i == 0 else 0.2
        obs.append(cyl(f'ljus{i}', 0.04, 0.04, h, tuple(c), Mv, seg=8))
        obs.append(sphere(f'droppe{i}', 0.025, tuple(c + V((0.035, 0, h * 0.7))), Mvax, scale=(1, 1, 1.6), seg=6, rings=4))
        obs.append(sphere(f'laga{i}', 0.045, tuple(c + V((0, 0, h + 0.06))), Ml, scale=(1, 1, 1.9), seg=8, rings=6))
    return [ihop('kandelaber', obs)]


# ================================================================ GLÖDTOPPARNA
@sak
def basalt():
    rnd = random.Random(271)
    Mb = mat('basalt', '#5a5464', 0.8)
    Mb2 = mat('basalt_topp', '#857d92', 0.8)
    Mg = mat('glodspricka', '#ff7a20', 0.4, 0, '#ff6a10', 4)
    obs = []
    pos = [(0, 0, 3.2), (0.62, 0.15, 2.4), (-0.6, 0.2, 2.8), (0.3, 0.68, 2.0), (-0.3, -0.62, 1.4), (0.5, -0.55, 1.8), (-0.9, -0.3, 1.0), (1.2, 0.5, 1.2), (-0.1, 1.2, 1.5), (1.0, -1.0, 0.7), (-1.2, 0.6, 1.9)]
    for i, (x, y, h) in enumerate(pos):
        h *= rnd.uniform(0.9, 1.1)
        r = 0.33
        o = cyl(f'pelare{i}', r, r * 0.97, h, (x, y, -0.1), Mb, seg=6, smooth=False, rot=(rnd.uniform(-3, 3), rnd.uniform(-3, 3), rnd.uniform(0, 60)))
        obs.append(o)
        top = cyl(f'topp{i}', r * 0.97, r * 0.8, 0.12, (x, y, h - 0.1), Mb2, seg=6, smooth=False, rot=(rnd.uniform(-8, 8), rnd.uniform(-8, 8), rnd.uniform(0, 60)))
        obs.append(top)
        for k in range(int(h / 0.9)):  # tvärsprickor
            obs.append(cyl(f'skarv{i}{k}', r * 1.01, r * 1.01, 0.035, (x, y, 0.6 + k * 0.85 + rnd.uniform(-0.1, 0.1)), mat('basalt_skarv', '#2e2a36', 0.8), seg=6, smooth=False, rot=(0, 0, 0)))
    obs.append(blk('glod', (0.08, 0.6, 0.06), (0.3, 0, 0.05), Mg, bev=0))
    return [ihop('basalt', obs)]


@sak
def lavasten():
    """Huggen sten som spruckit längs två sneda sprickor: bitarna isär och en glödande kärna i springorna."""
    rnd = random.Random(281)
    Ms = mat('lavasten', '#4e3e40', 0.85)
    Mt = mat('lavasten_topp', '#6e5a58', 0.85)
    Mg = mat('glodkarna', '#ffa030', 0.4, 0, '#ff7a20', 5)
    obs = [klump('karna', 0.8, (0, 0, 0.6), Mg, sc=(1.15, 0.95, 0.72), amp=0.08, seed=3)]
    snitt = []
    for i in range(8):
        a = rnd.uniform(0, TAU)
        e = rnd.uniform(-0.2, 1.0)
        snitt.append((V((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))), rnd.uniform(0.74, 0.9)))
    sprick = [(V((1, 0.35, 0.55)).normalized(), 0.14), (V((-0.35, 1, -0.45)).normalized(), -0.2)]
    o = V((1.3, 0.7, 2.1))
    for i in range(4):
        sg = [(1 if (i >> k) & 1 else -1) for k in range(2)]
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1)
        for v in bm.verts:
            n = v.co.normalized()
            p = n * (1 + 0.12 * noise.noise(n * 2.2 + o))
            for pn, d in snitt:
                q = p.dot(pn)
                if q > d:
                    p = p - pn * (q - d)
            for k, (pl, off) in enumerate(sprick):
                d = (p.dot(pl) - off) * sg[k]
                if d < 0.035:
                    p = p - pl * sg[k] * (d - 0.035)
            if p.z < -0.6:
                p.z = -0.6
            v.co = V((p.x * 1.2, p.y, p.z * 0.8))
        bm.normal_update()
        for f in bm.faces:
            f.material_index = 1 if f.normal.z > 0.62 else 0
        ob = mk(f'bit{i}', bm, [Ms, Mt], smooth=False)
        dv = (sprick[0][0] * sg[0] + sprick[1][0] * sg[1]) * 0.05
        ob.location = (dv.x, dv.y, 0.46 + max(dv.z, 0))
        obs.append(ob)
    for i in range(3):  # lösa småstenar runt om
        a = rnd.uniform(0, TAU)
        obs.append(huggen(f'sma{i}', rnd.uniform(0.2, 0.32), (math.cos(a) * 1.55, math.sin(a) * 1.35, -0.03), [Ms, Mt], seed=10 + i, sub=2, snitt=5))
    return [ihop('lavasten', obs)]


@sak
def ormbunke():
    """Ormbunke: nio blad som bågnar ut från mitten, med flikiga småblad."""
    rnd = random.Random(361)
    Mo = mat('ormbunke', '#5a9a44', 0.85)
    Mo2 = mat('ormbunke_ljus', '#7cb84e', 0.85)
    obs = []
    n = 9
    for i in range(n):
        a = TAU * i / n + rnd.uniform(-0.2, 0.2)
        L = rnd.uniform(0.7, 1.0)
        d = V((math.cos(a), math.sin(a), 0))
        m = 15
        pts, ws = [], []
        for k in range(m):
            t = k / (m - 1)
            pts.append(d * (0.05 + L * 0.85 * t) + V((0, 0, L * (1.25 * t - 1.05 * t * t) + 0.03)))
            ws.append(0.0 if k == m - 1 else 0.13 * L * math.sin(math.pi * (0.15 + 0.85 * t)) ** 0.7 * (1.0 if k % 2 == 0 else 0.5))
        obs.append(strand(f'blad{i}', pts, ws, Mo if i % 3 else Mo2, flat=0.1, nsec=4, side=tuple(d.cross(V((0, 0, 1))))))
    return [ihop('ormbunke', obs)]


@sak
def obsidian():
    rnd = random.Random(291)
    Mo = mat('obsidian', '#2a2030', 0.15, 0.3)
    Mo2 = mat('obsidian_ljus', '#5a4070', 0.15, 0.3)
    obs = []
    for i in range(8):
        a = rnd.uniform(0, TAU)
        d = rnd.uniform(0, 0.5) if i else 0
        h = rnd.uniform(0.7, 1.6) if i else 2.0
        r = rnd.uniform(0.12, 0.22) if i else 0.3
        tilt = (rnd.uniform(-25, 25), rnd.uniform(-25, 25), 0) if i else (4, -6, 0)
        obs.append(cyl(f'skarva{i}', r, r * 0.6, h * 0.65, (math.cos(a) * d, math.sin(a) * d, -0.05), Mo if i % 3 else Mo2, seg=5, smooth=False, rot=tilt))
        top = V((0, 0, h * 0.65 - 0.02))
        top.rotate(Euler(tuple(R(x) for x in tilt)))
        obs.append(cyl(f'spets{i}', r * 0.6, 0.0, h * 0.45, (math.cos(a) * d + top.x, math.sin(a) * d + top.y, top.z - 0.05), Mo2 if i % 3 else Mo, seg=5, smooth=False, rot=tilt))
    return [ihop('obsidian', obs)]


@sak
def vulkan():
    """Vulkanen i bakgrunden: konkav kon med åsar, krater med lava och lavaströmmar."""
    rnd = random.Random(301)
    Mv = mat('vulkan', '#6a4a44', 0.9)
    Mv2 = mat('vulkan_mork', '#4a3434', 0.9)
    Ml = mat('lava', '#ff8a30', 0.4, 0, '#ff6a10', 4)
    Rb, rc, Ht = 15.0, 2.2, 9.5
    def hojd(r):
        return Ht * (1 - ((r - rc) / (Rb - rc))) ** 1.7 if r > rc else Ht
    bm = bmesh.new()
    n, rows = 56, 16
    vs = []
    for j in range(rows + 1):
        t = j / rows
        r = rc + (Rb - rc) * t ** 1.3
        ring = []
        for i in range(n):
            a = TAU * i / n
            ridge = abs(noise.noise(V((math.cos(a) * 3, math.sin(a) * 3, 0.5)))) * 0.9 + 0.15 * noise.noise(V((a * 4, t * 6, 1)))
            rr = r * (1 + 0.06 * ridge)
            z = hojd(r) + ridge * 0.8 * math.sin(math.pi * t) - 0.2 * t
            ring.append(bm.verts.new((math.cos(a) * rr, math.sin(a) * rr, max(z, -0.2))))
        vs.append(ring)
    for j in range(rows):
        for i in range(n):
            f = bm.faces.new((vs[j][i], vs[j][(i + 1) % n], vs[j + 1][(i + 1) % n], vs[j + 1][i]))
    # kraterns insida
    inner = []
    for i in range(n):
        a = TAU * i / n
        inner.append(bm.verts.new((math.cos(a) * rc * 0.7, math.sin(a) * rc * 0.7, Ht - 0.9)))
    for i in range(n):
        bm.faces.new((vs[0][(i + 1) % n], vs[0][i], inner[i], inner[(i + 1) % n]))
    bmesh.ops.reverse_faces(bm, faces=list(bm.faces))  # ringarna byggdes medurs sett utifrån
    bm.normal_update()
    for f in bm.faces:
        c = f.calc_center_median()
        f.material_index = 1 if (f.normal.z < 0.45 and c.z > 1.0) else 0
    obs = [mk('kon', bm, [Mv, Mv2], smooth=False)]
    obs.append(cyl('lavasjo', rc * 0.72, rc * 0.72, 0.1, (0, 0, Ht - 0.95), Ml, seg=24))
    for k, a0 in enumerate((-1.75, -1.2, -2.3, 0.6)):
        pts = []
        for i in range(12):
            t = i / 11
            r = rc + (Rb * 0.78 - rc) * t
            a = a0 + 0.12 * math.sin(t * 7 + k)
            pts.append(V((math.cos(a) * r, math.sin(a) * r, hojd(r) + 0.05 + 0.6 * math.sin(math.pi * t) * 0.3)))
        obs.append(strand(f'lavastrom{k}', pts, [0.4 + 0.35 * (i / 11) for i in range(12)], Ml, flat=0.15, nsec=6, side=(0, 0, 1)))
    for i in range(10):  # stenblock vid foten
        a = rnd.uniform(0, TAU)
        obs.append(huggen(f'block{i}', rnd.uniform(0.8, 1.6), (math.cos(a) * Rb * 0.85, math.sin(a) * Rb * 0.85, -0.2), [Mv, Mv2], sc=(1.2, 1, 0.8), seed=i, sub=1, snitt=6))
    return [ihop('vulkan', obs)]


# ================================================================ SKYMNINGSTORNET
def dusk_mats():
    return mat('skymningsten', '#5a5070', 0.85), mat('skymningsten_ljus', '#7e7296', 0.85), mat('skymningtak', '#2e2448', 0.7), mat('tornglod', '#d080ff', 0.4, 0, '#c060ff', 4)


@sak
def morktorn():
    rnd = random.Random(311)
    Ms, Ms2, Mt, Mg = dusk_mats()
    obs = [huggen('klippa', 5.5, (0, 0, -0.5), [mat('klippa', '#3e3850', 0.9)], sc=(1.2, 1.1, 0.55), seed=7, sub=3, snitt=10, dmin=0.75)]
    # nedre tornet
    obs.append(cyl('nedre', 3.2, 2.7, 13, (0, 0, 2.0), Ms, seg=8, smooth=False, rot=(0, 0, 22.5)))
    for i in range(8):  # strävpelare
        a = TAU * i / 8
        p = outline(f'strav{i}', [(0, 0), (1.6, 0), (0.5, 9), (0, 11)], 0.6, (0, 0, 0), Ms2, bevel=0.05)
        p.location = (math.cos(a) * 2.9, math.sin(a) * 2.9, 2.0)
        p.rotation_euler = (0, 0, a)
        obs.append(p)
    for k in range(3):  # fönsterrader
        for i in range(8):
            a = TAU * (i + 0.5) / 8
            z = 5 + k * 3.2
            rr = 3.2 - 0.5 * (z - 2) / 13 - 0.02
            prof = [(-0.3, 0), (0.3, 0), (0.3, 0.9), (0.0, 1.6), (-0.3, 0.9)]
            f = outline(f'fonster{k}{i}', prof, 0.2, (0, 0, 0), Mg if (i + k) % 3 else mat('fonster_mork', '#1a1428', 0.6), bevel=0)
            f.location = (math.cos(a) * rr * 0.93, math.sin(a) * rr * 0.93, z)
            f.rotation_euler = (0, 0, a + math.pi / 2)
            obs.append(f)
    # balkong med tinnar
    obs.append(cyl('balkong', 3.4, 3.4, 0.5, (0, 0, 14.8), Ms2, seg=16, smooth=False))
    for i in range(16):
        a = TAU * i / 16
        obs.append(blk(f'tinne{i}', (0.5, 0.35, 0.55), (math.cos(a) * 3.2, math.sin(a) * 3.2, 15.55), Ms, rot=(0, 0, math.degrees(a) + 90), bev=0.04))
        if i % 2 == 0:
            obs.append(blk(f'konsol{i}', (0.35, 0.3, 0.6), (math.cos(a) * 3.0, math.sin(a) * 3.0, 14.5), Ms2, rot=(0, 0, math.degrees(a)), bev=0.03))
    # mitten och pinakler
    obs.append(cyl('mitten', 2.2, 1.9, 9, (0, 0, 15.2), Ms, seg=8, smooth=False, rot=(0, 0, 22.5)))
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        f = outline(f'hogfonster{i}', [(-0.35, 0), (0.35, 0), (0.35, 2.0), (0, 3.0), (-0.35, 2.0)], 0.2, (0, 0, 0), Mg, bevel=0)
        f.location = (math.cos(a) * 1.95, math.sin(a) * 1.95, 18.0)
        f.rotation_euler = (0, 0, a + math.pi / 2)
        obs.append(f)
        b = TAU * i / 8
        obs.append(blk(f'pinakelfot{i}', (0.5, 0.5, 1.2), (math.cos(b) * 2.6, math.sin(b) * 2.6, 15.9), Ms2, bev=0.03))
        obs.append(cyl(f'pinakel{i}', 0.3, 0.0, 2.4, (math.cos(b) * 2.6, math.sin(b) * 2.6, 16.5), Mt, seg=4, smooth=False, rot=(0, 0, 45)))
    # kronan med taggar
    obs.append(cyl('krona', 2.6, 2.4, 0.6, (0, 0, 24.0), Ms2, seg=16, smooth=False))
    for i in range(12):
        a = TAU * i / 12
        d = V((math.cos(a) * 0.8, math.sin(a) * 0.8, 1.0)).normalized()
        obs.append(cyl(f'tagg{i}', 0.28, 0.0, 2.4 if i % 2 else 1.6, (math.cos(a) * 2.3, math.sin(a) * 2.3, 24.4), Mt, seg=4, smooth=False,
                       rot=tuple(math.degrees(x) for x in d.to_track_quat('Z', 'Y').to_euler())))
    obs.append(cyl('spira', 1.9, 0.0, 8.0, (0, 0, 24.5), Mt, seg=8, smooth=False, rot=(0, 0, 22.5)))
    obs.append(cyl('spirring', 1.0, 1.0, 0.25, (0, 0, 28.0), Ms2, seg=8, smooth=False, rot=(0, 0, 22.5)))
    # svävande kristall
    obs.append(cyl('kristall_ned', 0.0, 0.8, 1.4, (0, 0, 33.4), Mg, seg=6, smooth=False))
    obs.append(cyl('kristall_upp', 0.8, 0.0, 1.8, (0, 0, 34.8), Mg, seg=6, smooth=False))
    # sidotorn
    for s, (x, y, h) in enumerate(((3.6, 1.2, 15), (-3.4, 1.6, 11))):
        obs.append(cyl(f'sidotorn{s}', 1.25, 1.05, h, (x, y, 0.5), Ms, seg=8, smooth=False, rot=(0, 0, 22.5)))
        obs.append(cyl(f'sidotak{s}', 1.5, 0.0, 4.5, (x, y, 0.5 + h), Mt, seg=8, smooth=False, rot=(0, 0, 22.5)))
        for k in range(3):
            a = -math.pi / 2 + (k - 1) * 0.6
            f = outline(f'sidofonster{s}{k}', [(-0.2, 0), (0.2, 0), (0.2, 0.7), (0, 1.1), (-0.2, 0.7)], 0.15, (0, 0, 0), Mg, bevel=0)
            f.location = (x + math.cos(a) * 1.15, y + math.sin(a) * 1.15, 0.5 + h * 0.7)
            f.rotation_euler = (0, 0, a + math.pi / 2)
            obs.append(f)
    return [ihop('morktorn', obs)]


@sak
def ruin():
    """Gotisk ruinvägg med två spetsbågsfönster, masverk och rasad topp, 5 m bred."""
    rnd = random.Random(321)
    Ms, Ms2, Mt, Mg = dusk_mats()
    Mm = mat('mossa', '#5e7a52', 0.95)
    obs = []
    th = 0.6
    obs.append(blk('sockel', (5.4, th + 0.3, 0.5), (0, 0, 0.25), Ms2, bev=0.05))
    obs.append(blk('brostning', (5.0, th, 1.0), (0, 0, 1.0), Ms, bev=0.04))
    for i, x in enumerate((-2.25, 0.0, 2.25)):  # pelare mellan fönstren
        h = (3.8, 4.6, 2.9)[i]
        for k in range(int(h / 0.45)):
            obs.append(blk(f'pelare{i}{k}', (0.62, th + 0.02, 0.44), (x + rnd.uniform(-0.02, 0.02), 0, 1.5 + 0.22 + k * 0.45), Ms if (k + i) % 2 else Ms2, bev=0.035, jit=0.015, rnd=rnd))
    for j, x in enumerate((-1.125, 1.125)):
        borta = {5, 6, 7, 8, 9, 10, 11, 12, 13} if j == 1 else None
        for o in valvstenar(f'bage{j}', 1.6, 1.2, 3.3, 0.3, th, Ms2, rnd, borta=borta):
            o.location.x += x
            obs.append(o)
        # masverk: mittpost och ring
        obs.append(blk(f'post{j}', (0.1, 0.2, 1.8 if j == 0 else 1.2), (x, 0, 1.5 + (0.9 if j == 0 else 0.6)), Ms2, bev=0))
        if j == 0:
            obs.append(torus(f'masring{j}', 0.32, 0.05, (x, 0, 3.9), Ms2, rot=(90, 0, 0), seg=16, rseg=4))
            obs.append(cyl(f'masglas{j}', 0.27, 0.27, 0.04, (x, 0.0, 3.9), Mg, rot=(90, 0, 0), seg=12))
    # strävpelare
    for s in (-1, 1):
        for k in range(3):
            obs.append(blk(f'strav{s}{k}', (0.7, 1.2 - k * 0.3, 1.3), (s * 2.75, 0.3 - k * 0.15, 0.65 + k * 1.3), Ms2, bev=0.04))
        obs.append(cyl(f'stravtopp{s}', 0.3, 0.0, 0.9, (s * 2.75, 0.0, 3.9), Mt, seg=4, smooth=False, rot=(0, 0, 45)))
    for i in range(7):  # nedfallna block
        obs.append(blk(f'ras{i}', (rnd.uniform(0.3, 0.55), rnd.uniform(0.3, 0.5), rnd.uniform(0.25, 0.4)), (rnd.uniform(-1.5, 2.6), rnd.uniform(-1.2, -0.5), 0.14), Ms if i % 2 else Ms2,
                       rot=(rnd.uniform(-15, 15), rnd.uniform(-15, 15), rnd.uniform(0, 90)), bev=0.04, jit=0.03, rnd=rnd))
    for i in range(5):
        obs.append(klump(f'mossa{i}', 0.25, (rnd.uniform(-2.4, 2.4), -th / 2 + 0.05, rnd.uniform(0.5, 1.5)), Mm, sc=(1.4, 0.6, 0.8), amp=0.3, seed=i))
    obs += hangmossa('hang', rnd, [V((-2.25 + rnd.uniform(-0.2, 0.2), -0.2, 4.9)), V((0.1, -0.25, 5.4)), V((-0.2, -0.25, 5.3))], Mm, L=(0.6, 1.4), w=0.07)
    return [ihop('ruin', obs)]


@sak
def kristall():
    rnd = random.Random(331)
    Mk = mat('kristall', '#c27aff', 0.2, 0.1, '#a050ff', 1.6)
    Mk2 = mat('kristall_ljus', '#ecc8ff', 0.2, 0.1, '#c890ff', 2.2)
    Ms = mat('klippa', '#3e3850', 0.9)
    obs = [huggen('fot', 0.7, (0, 0, -0.1), [Ms], sc=(1.3, 1.1, 0.5), seed=3, sub=2, snitt=7)]
    for i in range(8):
        a = rnd.uniform(0, TAU)
        d = 0 if i == 0 else rnd.uniform(0.2, 0.55)
        h = 1.8 if i == 0 else rnd.uniform(0.6, 1.3)
        r = 0.24 if i == 0 else rnd.uniform(0.1, 0.18)
        tilt = V((math.cos(a) * d * 1.2, math.sin(a) * d * 1.2, 1)).normalized()
        q = tilt.to_track_quat('Z', 'Y')
        rot = tuple(math.degrees(x) for x in q.to_euler())
        base = V((math.cos(a) * d, math.sin(a) * d, 0.1))
        M_ = Mk2 if i % 3 == 0 else Mk
        obs.append(cyl(f'prisma{i}', r, r, h * 0.7, tuple(base), M_, seg=6, smooth=False, rot=rot))
        obs.append(cyl(f'spets{i}', r, 0.0, h * 0.35, tuple(base + tilt * h * 0.7), M_, seg=6, smooth=False, rot=rot))
    return [ihop('kristall', obs)]


@sak
def staty():
    """Bevingad, huvklädd väktare med svärd på en sockel."""
    rnd = random.Random(341)
    Ms = mat('statysten', '#9a92a8', 0.85)
    Ms2 = mat('statysten_mork', '#6e6680', 0.85)
    Mm = mat('mossa', '#5e7a52', 0.95)
    obs = [blk('sockel1', (1.5, 1.5, 0.35), (0, 0, 0.17), Ms2, bev=0.05), blk('sockel2', (1.15, 1.15, 0.9), (0, 0, 0.8), Ms, bev=0.05), blk('sockel3', (1.35, 1.35, 0.18), (0, 0, 1.33), Ms2, bev=0.04)]
    z0 = 1.42
    # dräkten med veck
    bm = bmesh.new()
    n, rows = 16, 8
    vs = []
    for j in range(rows + 1):
        t = j / rows
        ring = []
        for i in range(n):
            a = TAU * i / n
            rr = (0.5 - 0.22 * t + 0.08 * t * t) * (1 + 0.08 * math.cos(a * 6) * (1 - t))
            ring.append(bm.verts.new((math.cos(a) * rr, math.sin(a) * rr * 0.8, z0 + t * 1.55)))
        vs.append(ring)
    for j in range(rows):
        for i in range(n):
            bm.faces.new((vs[j][i], vs[j][(i + 1) % n], vs[j + 1][(i + 1) % n], vs[j + 1][i]))
    bm.faces.new(vs[-1])
    bm.faces.new(vs[0][::-1])
    obs.append(mk('drakt', bm, [Ms], smooth=True))
    obs.append(sphere('axlar', 0.36, (0, 0, z0 + 1.5), Ms, scale=(1.25, 0.8, 0.55), seg=14, rings=8))
    obs.append(sphere('huva', 0.23, (0, 0.02, z0 + 1.85), Ms, scale=(1, 1.05, 1.15), seg=14, rings=10))
    obs.append(sphere('ansikte', 0.14, (0, -0.14, z0 + 1.82), mat('skugga', '#2a2234', 0.9), scale=(1, 0.5, 1.2), seg=10, rings=6))
    obs.append(cyl('huvspets', 0.15, 0.0, 0.35, (0, 0.12, z0 + 1.95), Ms, rot=(-40, 0, 0), seg=8))
    for s in (-1, 1):  # armar mot svärdet
        obs.append(strand(f'arm{s}', [V((s * 0.4, 0, z0 + 1.5)), V((s * 0.32, -0.25, z0 + 1.15)), V((s * 0.06, -0.38, z0 + 1.08))], [0.1, 0.09, 0.08], Ms, flat=1, nsec=7))
    obs.append(sphere('hander', 0.1, (0, -0.4, z0 + 1.08), Ms, scale=(1.3, 1, 1), seg=10, rings=6))
    obs.append(blk('klinga', (0.14, 0.04, 1.2), (0, -0.42, z0 + 0.4), Ms2, bev=0.01))
    obs.append(blk('parer', (0.5, 0.08, 0.08), (0, -0.42, z0 + 1.0), Ms2, bev=0.01))
    obs.append(sphere('knapp', 0.06, (0, -0.42, z0 + 1.22), Ms2, seg=8, rings=5))
    for s in (-1, 1):  # vingar av fjädrar
        for k in range(7):
            L = 0.7 + k * 0.17
            f = outline(f'fjader{s}{k}', [(-0.09, 0), (0.09, 0), (0.06, L * 0.8), (0, L), (-0.06, L * 0.8)], 0.06, (0, 0, 0), Ms if k % 2 else Ms2, bevel=0.01)
            f.location = (s * (0.25 + k * 0.03), 0.3, z0 + 1.35)
            f.rotation_euler = (R(20), R(-s * (25 + k * 10)), 0)
            obs.append(f)
    for i in range(3):
        obs.append(klump(f'mossa{i}', 0.2, (rnd.uniform(-0.5, 0.5), -0.6, 1.42), Mm, sc=(1.4, 1, 0.4), amp=0.3, seed=i))
    return [ihop('staty', obs)]


# ================================================================ NODERNA
def nod_bygg(boss):
    rnd = random.Random(351 + boss)
    Ms = mat('nodsten', '#d8ccb0', 0.85)
    Ms2 = mat('nodsten_mork', '#a89c84', 0.85)
    Mg = mat('guld', '#f0c050', 0.3, 0.9)
    Mb = mat('banner', '#c83a34' if boss else '#3a5ac8', 0.8)
    Mt = mat('tra', '#6a4a32', 0.8)
    rt = 0.62 if boss else 0.46
    obs = []
    n = 14 if boss else 12
    for i in range(n):  # nedre ring av huggna block
        a = TAU * (i + 0.5) / n
        obs.append(blk(f'block{i}', (TAU * (rt + 0.12) / n * 0.96, 0.26, 0.14), (math.cos(a) * (rt + 0.08), math.sin(a) * (rt + 0.08), 0.07), Ms2, rot=(0, 0, math.degrees(a) + 90), bev=0.025, jit=0.01, rnd=rnd))
    obs.append(cyl('platta', rt, rt + 0.03, 0.13, (0, 0, 0.09), Ms, seg=32))
    obs.append(torus('kant', rt - 0.02, 0.025, (0, 0, 0.215), Ms2, seg=32, rseg=4))
    obs.append(cyl('inlagg', rt * 0.55, rt * 0.55, 0.012, (0, 0, 0.218), Ms2, seg=24))
    for k in range(8):  # kompassros
        a = TAU * k / 8
        L = rt * (0.5 if k % 2 == 0 else 0.32)
        p = outline(f'ros{k}', [(-0.03, 0), (0.03, 0), (0, L)], 0.012, (0, 0, 0.225), Mg, bevel=0)
        p.rotation_euler = (R(90), 0, a)
        obs.append(p)
    # banderoll bakom till vänster
    px, py = -rt * 0.72, rt * 0.62
    obs.append(cyl('stang', 0.025, 0.02, 1.25 if boss else 1.05, (px, py, 0.15), Mt, seg=6))
    obs.append(sphere('stangknopp', 0.045, (px, py, (1.42 if boss else 1.22)), Mg, seg=8, rings=5))
    top = 1.36 if boss else 1.16
    obs.append(cyl('tvärslå', 0.015, 0.015, 0.4, (px - 0.02, py, top - 0.04), Mt, rot=(0, 90, 0), seg=5))
    fl = [(0, 0), (0.4, 0), (0.4, -0.5), (0.2, -0.38), (0, -0.5)]
    f = outline('flagga', fl, 0.02, (px, py - 0.01, top - 0.04), Mb, bevel=0)
    obs.append(f)
    obs.append(outline('flaggkant', [(0, 0), (0.4, 0), (0.4, -0.06), (0, -0.06)], 0.026, (px, py - 0.01, top - 0.04), Mg, bevel=0))
    if boss:
        obs.append(outline('dodskalle', [(0.12, -0.14), (0.28, -0.14), (0.3, -0.22), (0.24, -0.3), (0.16, -0.3), (0.1, -0.22)], 0.03, (px, py - 0.015, top - 0.04), mat('ben', '#f0e6d2', 0.6), bevel=0))
        for i in range(8):  # taggar runt bossplattan
            a = TAU * (i + 0.5) / 8
            obs.append(cyl(f'tagg{i}', 0.06, 0.0, 0.32, (math.cos(a) * (rt + 0.16), math.sin(a) * (rt + 0.16), 0.1), mat('jarn', '#3a3644', 0.45, 0.75), seg=5, smooth=False,
                           rot=tuple(math.degrees(x) for x in V((math.cos(a) * 0.5, math.sin(a) * 0.5, 1)).to_track_quat('Z', 'Y').to_euler())))
        for s in (-1, 1):  # eldfat
            x, y = s * (rt + 0.1), -rt * 0.35
            obs.append(cyl(f'fatfot{s}', 0.05, 0.04, 0.35, (x, y, 0.0), mat('jarn', '#3a3644', 0.45, 0.75), seg=6))
            obs.append(cyl(f'fat{s}', 0.06, 0.13, 0.1, (x, y, 0.35), mat('jarn', '#3a3644', 0.45, 0.75), seg=10))
            obs.append(sphere(f'eld{s}', 0.09, (x, y, 0.5), mat('laga', '#ffb040', 0.3, 0, '#ff8a30', 5), scale=(1, 1, 1.6), seg=8, rings=6))
    else:
        for k in range(2):  # två små stenar och en tuva
            a = rnd.uniform(2.5, 4.5)
            obs.append(huggen(f'sten{k}', 0.08, (math.cos(a) * (rt + 0.25), math.sin(a) * (rt + 0.25), 0), [Ms2], seed=k, sub=1, snitt=5))
    return [ihop('nod', obs)]


@sak
def nod():
    return nod_bygg(0)


@sak
def nod_boss():
    return nod_bygg(1)


# ---------------------------------------------------------------- körning
if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    namn = args or list(SAKER)
    os.makedirs(UT, exist_ok=True)
    fel = []
    for n in namn:
        reset()
        try:
            exportera(n, SAKER[n]())
        except Exception as e:
            import traceback
            traceback.print_exc()
            fel.append(n)
    print('KLART', len(namn) - len(fel), 'av', len(namn), ('FEL: ' + ', '.join(fel)) if fel else '')
