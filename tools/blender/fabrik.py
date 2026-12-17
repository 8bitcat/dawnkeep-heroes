# Hjältefabriken: animehuvud, hår i tofsar, kropp med skelett, tung gotisk rustning och vapen.
# Figuren tittar mot -Y, Z uppåt, figurens vänstra sida är +X. Benen heter som i rowan.py så rörelserna går att återanvända.
import bpy, bmesh, math, random, os
from mathutils import Vector, Matrix
from lib import *
from lib import _obj

V = Vector


def bez(p0, p1, p2, t):
    return p0 * (1 - t) ** 2 + p1 * (2 * (1 - t) * t) + p2 * (t * t)


def strand(name, pts, widths, m, side=None, flat=0.45, nsec=6, sub=0, smooth=True):
    """Rör längs punkterna med elliptiskt tvärsnitt; widths per punkt (0 = spets). side styr breddriktningen."""
    bm = bmesh.new()
    rings = []
    n = len(pts)
    pts = [V(p) for p in pts]
    for i, p in enumerate(pts):
        d = (pts[i + 1] - p) if i < n - 1 else (p - pts[i - 1])
        d.normalize()
        s = V(side) if side is not None else (V((0, 0, 1)) if abs(d.z) < 0.9 else V((1, 0, 0)))
        a = s - d * s.dot(d)
        if a.length < 1e-6:
            a = V((1, 0, 0)) - d * d.x
        a.normalize()
        b = d.cross(a).normalized()
        w = widths[i]
        if w <= 1e-6:
            rings.append([bm.verts.new(p)])
            continue
        rings.append([bm.verts.new(p + a * math.cos(2 * math.pi * k / nsec) * w + b * math.sin(2 * math.pi * k / nsec) * w * flat) for k in range(nsec)])
    for i in range(n - 1):
        A, B = rings[i], rings[i + 1]
        if len(A) > 1 and len(B) > 1:
            for k in range(nsec):
                bm.faces.new((A[k], A[(k + 1) % nsec], B[(k + 1) % nsec], B[k]))
        elif len(A) > 1:
            for k in range(nsec):
                bm.faces.new((A[k], A[(k + 1) % nsec], B[0]))
        elif len(B) > 1:
            for k in range(nsec):
                bm.faces.new((A[0], B[(k + 1) % nsec], B[k]))
    if len(rings[0]) > 1:
        bm.faces.new(rings[0][::-1])
    if len(rings[-1]) > 1:
        bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _obj(name, bm, m, sub=sub, smooth=smooth)


def tube(name, pts, r, m, nsec=8):
    return strand(name, pts, [r] * len(pts), m, flat=1.0, nsec=nsec)


def curve(p0, p1, p2, n=10):
    p0, p1, p2 = V(p0), V(p1), V(p2)
    return [bez(p0, p1, p2, i / (n - 1)) for i in range(n)]


def shell(name, r, m, cut=-0.25, scale=(1, 1, 1), thick=0.016, seg=28, rings=16):
    """Halvskal av en sfär (allt under cut*r tas bort), med tjocklek. Returnerar (objekt, kantens höjd, kantens radie)."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=r)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < cut * r - 1e-6], context='VERTS')
    zmin = min(v.co.z for v in bm.verts)
    rr = math.sqrt(max(r * r - zmin * zmin, 0))
    for v in bm.verts:
        v.co = V((v.co.x * scale[0], v.co.y * scale[1], v.co.z * scale[2]))
    return _obj(name, bm, m, solid=thick), zmin * scale[2], rr


def group(name, obs, loc=None, rot=None, scale=None):
    """Slår ihop delar. Utan loc/rot behåller delarna sina platser i världen."""
    ob = join(name, obs)
    # Baka in platsen i nätet så att objektets origo är världens origo: delar byggda runt origo (vapen)
    # får sitt handtag i origo, och delar byggda på sina platser i världen stannar där.
    ob.data.transform(ob.matrix_world)
    ob.matrix_world = Matrix.Identity(4)
    if loc is None and rot is None:
        return ob
    ob.location = loc if loc is not None else (0, 0, 0)
    ob.rotation_euler = [R(a) for a in (rot or (0, 0, 0))]
    if scale:
        ob.scale = scale
    return ob


def tex_mat(name, path, rough=0.6):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    im = nt.nodes.new('ShaderNodeTexImage')
    im.image = bpy.data.images.load(path)
    nt.links.new(im.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    return m


def crystal(name, r, loc, m, h=1.6):
    s = sphere(name, r, loc, m, seg=4, rings=2, smooth=False)
    s.scale = (1, 1, h)
    return s


class Hjalte:
    def __init__(self, namn, d, here):
        self.namn, self.d = namn, d
        self.here = here
        hs, ws = d['hojd'], d['bredd']
        self.hs, self.ws = hs, ws
        k = d['kvinna']
        M = self.M = {}
        M['hud'] = mat('hud', d['hud'], 0.6)
        M['har'] = mat('har', d['har'], 0.45)
        M['har2'] = mat('har_ljus', d['har2'], 0.45)
        M['arm'] = mat('rustning', d['rustning'], 0.3, 0.8)
        M['arm2'] = mat('rustning_mork', d['rustning2'], 0.35, 0.8)
        M['trim'] = mat('trim', d['trim'], 0.3, 0.9)
        M['tyg'] = mat('tyg', d['tyg'], 0.8)
        M['tyg2'] = mat('tyg_mork', d['tyg2'], 0.85)
        M['under'] = mat('underdrakt', d['under'], 0.75)
        M['glod'] = mat('glod', d['glod'], 0.3, 0, d['glod'], d.get('glodstyrka', 5))
        M['glod2'] = mat('glod_mjuk', d['glod'], 0.3, 0, d['glod'], d.get('glodstyrka', 5) * 0.28)
        M['lader'] = mat('lader', '#5a3420', 0.7)
        M['sigill'] = mat('sigill', '#b8242a', 0.5)
        M['perg'] = mat('pergament', '#efe2c0', 0.8)
        M['svart'] = mat('svart', '#1a1218', 0.5)
        M['ansikte'] = tex_mat('ansikte', os.path.join(here, 'ansikten', namn + '.png'))
        # leder
        sw = (0.235 if k else 0.27) * ws
        J = {'pelvis': (0, 0, 1.0 * hs), 'spine': (0, 0.01, 1.2 * hs), 'chest': (0, 0, 1.41 * hs), 'neck': (0, 0.01, 1.6 * hs), 'headb': (0, 0, 1.67 * hs)}
        for s, x in (('l', 1), ('r', -1)):
            al = d.get('armlangd', 1.0)
            J.update({f'sh_{s}': (sw * x, 0, 1.53 * hs), f'el_{s}': ((sw + 0.17 * al) * x, 0.02, (1.53 - 0.24 * al) * hs), f'wr_{s}': ((sw + 0.31 * al) * x, -0.02, (1.53 - 0.45 * al) * hs),
                      f'hip_{s}': ((0.125 if k else 0.12) * ws * x, 0, 0.97 * hs), f'kn_{s}': (0.14 * ws * x, -0.03, 0.53 * hs),
                      f'an_{s}': (0.15 * ws * x, 0.01, 0.11 * hs), f'to_{s}': (0.15 * ws * x, -0.14, 0.04)})
        self.J = {n: V(p) for n, p in J.items()}
        E = [('pelvis', 'spine'), ('spine', 'chest'), ('chest', 'neck'), ('neck', 'headb')]
        for s in 'lr':
            E += [('chest', f'sh_{s}'), (f'sh_{s}', f'el_{s}'), (f'el_{s}', f'wr_{s}'), ('pelvis', f'hip_{s}'), (f'hip_{s}', f'kn_{s}'), (f'kn_{s}', f'an_{s}'), (f'an_{s}', f'to_{s}')]
        f = ws
        RAD = {'pelvis': (0.17 * f, 0.13 * f), 'spine': (0.14 * f, 0.11 * f), 'chest': (0.2 * f, 0.14 * f), 'neck': (0.058, 0.058), 'headb': (0.055, 0.055)}
        for s in 'lr':
            RAD.update({f'sh_{s}': (0.085 * f, 0.085 * f), f'el_{s}': (0.06 * f, 0.06 * f), f'wr_{s}': (0.045, 0.045), f'hip_{s}': (0.1 * f, 0.1 * f),
                        f'kn_{s}': (0.07 * f, 0.07 * f), f'an_{s}': (0.05, 0.05), f'to_{s}': (0.045, 0.035)})
        self.body = skin_body('kropp', {n: tuple(p) for n, p in self.J.items()}, E, RAD, 'pelvis', M['hud'] if d.get('bar_kropp') else M['under'])
        B = [('hips', J['pelvis'], J['spine'], None), ('spine', J['spine'], J['chest'], 'hips'), ('chest', J['chest'], (0, 0, 1.55 * hs), 'spine'),
             ('neck', (0, 0, 1.55 * hs), J['headb'], 'chest'), ('head', J['headb'], (0, 0, 2.05 * hs), 'neck')]
        for s, x in (('l', 1), ('r', -1)):
            wr = V(J[f'wr_{s}'])
            el = V(J[f'el_{s}'])
            B += [(f'shoulder_{s}', (0.06 * x, 0, 1.5 * hs), J[f'sh_{s}'], 'chest'), (f'upperarm_{s}', J[f'sh_{s}'], J[f'el_{s}'], f'shoulder_{s}'),
                  (f'forearm_{s}', J[f'el_{s}'], J[f'wr_{s}'], f'upperarm_{s}'), (f'hand_{s}', J[f'wr_{s}'], tuple(wr + (wr - el).normalized() * 0.11), f'forearm_{s}'),
                  (f'thigh_{s}', J[f'hip_{s}'], J[f'kn_{s}'], 'hips'), (f'shin_{s}', J[f'kn_{s}'], J[f'an_{s}'], f'thigh_{s}'), (f'foot_{s}', J[f'an_{s}'], J[f'to_{s}'], f'shin_{s}')]
        self.arm = armature(namn.capitalize(), B)
        bind(self.body, self.arm)
        # huvudet
        self.hr = 0.132 * (1 + (hs - 1) * 0.3)
        self.hc = V((0, -0.01, 1.67 * hs + self.hr * 1.08))

    def put(self, ob, bone):
        attach(ob, self.arm, bone)
        return ob

    def mid(self, a, b, t=0.5):
        return self.J[a].lerp(self.J[b], t)

    # ---------------- huvud
    def huvud(self, chin=1.0):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=28, radius=1)
        uv = bm.loops.layers.uv.new('UVMap')
        for v in bm.verts:
            x, y, z = v.co
            if z < 0:
                t = -z
                z = z * 1.18 * chin
                x = x * (1 - 0.42 * t ** 1.6)
                y = y * (1 - 0.22 * t ** 1.6) - 0.10 * t ** 2
            if y < 0:
                y *= 0.88
            v.co = V((x * 0.93, y * 0.96, z))
        for f in bm.faces:
            c = f.calc_center_median()
            front = c.y < 0.2
            for l in f.loops:
                x, y, z = l.vert.co
                l[uv].uv = (0.5 + x / 2.2, 0.5 + z / 2.6) if front else (0.02, 0.02)
        h = _obj('huvud', bm, self.M['ansikte'], loc=tuple(self.hc), scale=(self.hr,) * 3)
        self.put(h, 'head')
        r = self.hr
        for x in (1, -1):
            if self.d.get('monster'):  # långa spetsiga öron
                o = cone(f'ora{x}', 0.28 * r, 0.0, 1.5 * r, tuple(self.hc + V((1.25 * r * x, 0.15 * r, 0.05 * r))), self.M['hud'], seg=8, scale=(1, 0.35, 1))
                o.rotation_euler = V((0.25, 0.0, 0.0)).to_track_quat('Z', 'Y').to_euler() if False else (R(-15), R(72 * x), 0)
                self.put(o, 'head')
                o2 = cone(f'orainne{x}', 0.18 * r, 0.0, 1.1 * r, tuple(self.hc + V((1.2 * r * x, 0.1 * r, 0.05 * r))), self.M['har'], seg=8, scale=(1, 0.3, 1))
                o2.rotation_euler = (R(-15), R(72 * x), 0)
                self.put(o2, 'head')
                continue
            self.put(sphere('ora', 0.3 * r, tuple(self.hc + V((0.93 * r * x, 0.08 * r, -0.12 * r))), self.M['hud'], scale=(0.45, 0.7, 1.0)), 'head')
        return h

    def U(self, p):
        """Huvudets enhetsmått → världen."""
        return self.hc + V(p) * self.hr

    def lock(self, name, root, ctrl, tip, w, m=None, flat=0.4, n=9, twist=None):
        r0, c0, t0 = self.U(root), self.U(ctrl), self.U(tip)
        pts = curve(r0, c0, t0, n)
        nrm = (r0 - self.hc).normalized()
        d0 = (c0 - r0).normalized()
        side = twist if twist is not None else d0.cross(nrm)
        ws = [w * self.hr * (0.65 + 0.35 * min(1, t * 5)) * (1 - t) ** 0.8 for t in (i / (n - 1) for i in range(n))]
        ws[-1] = 0
        return self.put(strand(name, pts, ws, m or self.M['har'], side=side, flat=flat), 'head')

    def harkalott(self, front=0.55, nape=-0.45, scale=(1.07, 1.1, 1.06), m=None):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=20, radius=1)
        bad = [v for v in bm.verts if v.co.z < nape or (v.co.y < -0.3 and v.co.z < front) or (v.co.y < 0.1 and v.co.z < -0.05)]
        bmesh.ops.delete(bm, geom=bad, context='VERTS')
        for v in bm.verts:
            v.co = V((v.co.x * scale[0], v.co.y * scale[1] + 0.04, v.co.z * scale[2] + 0.03))
        return self.put(_obj('harkalott', bm, m or self.M['har'], loc=tuple(self.hc), scale=(self.hr,) * 3, solid=0.03), 'head')

    def lugg(self, n=6, langd=0.75, bredd=0.3, spridning=0.75, m=None, over=0.0):
        """Luggtofsar som faller över pannan i spetsar."""
        for i in range(n):
            u = (i / (n - 1) - 0.5) * 2 * spridning
            root = (u * 0.75, -0.55, 0.82)
            ctrl = (u * 0.95, -1.1, 0.62)
            mitt = 0.3 if abs(u) < 0.25 * spridning else 0.0
            tip = (u * 1.05 + 0.08 * math.copysign(1, u if u else 1), -1.02, 0.62 - (langd + mitt) * (0.8 + 0.3 * ((i * 7) % 3) / 2) + over)
            self.lock(f'lugg{i}', root, ctrl, tip, bredd, m)

    def sidlock(self, x, langd=1.4, bredd=0.3, m=None, fram=0.0):
        self.lock(f'sidlock{x}', (0.8 * x, -0.35, 0.45), (1.12 * x, -0.55 - fram, -0.3), (0.95 * x, -0.55 - fram, -0.4 - langd), bredd, m)

    # ---------------- rustning
    def axelskydd(self, s, storlek=1.0, stil='kupol', emblem=None, sigill=False):
        x = 1 if s == 'l' else -1
        M = self.M
        r = 0.19 * storlek * self.ws
        obs = []
        dome, zr, rr = shell(f'axel_{s}', r, M['arm'], cut=-0.02, scale=(1.0, 1.1, 0.72), thick=0.025, seg=32)
        obs.append(dome)
        obs.append(cone(f'axelkant_{s}', rr * 1.05, rr * 1.0, 0.045 * storlek, (0, 0, zr - 0.012), M['trim'], scale=(1.0, 1.1, 1.0), seg=32))
        if stil in ('lager', 'tagg', 'hog'):
            d2, z2, r2 = shell(f'axel2_{s}', r * 0.97, M['arm2'], cut=-0.02, scale=(1.0, 1.1, 0.6), thick=0.02, seg=32)
            d2.location = (0.0, 0, -0.07 * storlek)
            obs.append(d2)
            obs.append(cone(f'axelkant2_{s}', r2 * 1.04, r2 * 1.0, 0.03 * storlek, (0.0, 0, -0.07 * storlek + z2 - 0.01), M['trim'], scale=(1.0, 1.1, 1.0), seg=32))
        if stil == 'tagg':
            for i, a in enumerate((-30, 0, 30)):
                c = cone(f'axeltagg_{s}{i}', 0.03 * storlek, 0, 0.16 * storlek, (math.sin(R(a)) * 0.02, math.sin(R(a)) * 0.1, r * 0.72), M['trim'], seg=8)
                c.rotation_euler = (R(a * 0.8), R(-20 * x), 0)
                obs.append(c)
        if stil == 'hog':  # högt skydd som skärmar halsen, gotisk spets
            p = outline(f'axelvakt_{s}', [(-0.13, 0), (0.13, 0), (0.13, 0.16), (0, 0.24), (-0.13, 0.16)], 0.025, (0, 0, 0), M['arm'], bevel=0.008)
            p.location = (-0.13 * x * storlek, 0, r * 0.3)
            p.scale = (0.75, 1, 0.75)
            p.rotation_euler = (0, R(-62 * x), R(90))
            obs.append(p)
            k = outline(f'axelvaktkant_{s}', [(-0.14, -0.01), (0.14, -0.01), (0.14, 0.17), (0, 0.26), (-0.14, 0.17)], 0.018, (0, 0, 0), M['trim'], bevel=0.005)
            k.location = (-0.13 * x * storlek - 0.002 * x, 0, r * 0.3)
            k.rotation_euler = (0, R(-62 * x), R(90))
            k.scale = (0.75, 1, 0.75)
            obs.append(k)
        if emblem:
            em = self.emblem(emblem, f'axelemblem_{s}', size=0.62 * storlek)
            for o in em:  # på kupolens topp, vänd uppåt-utåt
                o.location = V((o.location.x, o.location.z, o.location.y * -1 + r * 0.775))
                o.rotation_euler = (o.rotation_euler[0] + R(90), o.rotation_euler[1], o.rotation_euler[2])
            obs += em
        else:  # nitar runt kanten
            for i in range(7):
                a = math.pi * (0.15 + 0.7 * i / 6)
                obs.append(sphere(f'nit_{s}{i}', 0.012, (math.cos(a) * 0.0 + x * r * 1.02 * math.sin(a) * 1.06, -math.cos(a) * r * 1.0, zr + 0.03), M['trim'], seg=8, rings=5))
        ob = group(f'axelskydd_{s}', obs, loc=tuple(self.J[f'sh_{s}'] + V((0.03 * x * storlek, 0, 0.05))), rot=(0, 42 * x, 0))
        self.put(ob, f'shoulder_{s}')
        if sigill:
            self.sigill(self.J[f'sh_{s}'] + V((0.12 * x, -0.16 * storlek, -0.06)), f'shoulder_{s}', f'axelsigill_{s}')
        return ob

    def sigill(self, p, bone, name):
        M = self.M
        obs = [cone(name + '_vax', 0.04, 0.04, 0.018, (0, 0, 0), M['sigill'], rot=(90, 0, 0), seg=14)]
        obs.append(cone(name + '_tryck', 0.022, 0.022, 0.006, (0, -0.012, 0), M['trim'], rot=(90, 0, 0), seg=10))
        for i, (dx, l) in enumerate(((-0.018, 0.16), (0.02, 0.12))):
            obs.append(box(name + f'_remsa{i}', (0.028, 0.004, l), (dx, 0.004, -l / 2 - 0.02), M['perg'], rot=(0, 0, 0), bevel=0.001))
        ob = group(name, obs, loc=tuple(p), rot=(8, 0, 0))
        self.put(ob, bone)

    def emblem(self, typ, name, size=1.0, plane='y', x=1, off=0.0):
        """Platta märken: sol, stjarna, laga, blad, blixt, ring. Byggs i XZ-planet, plane='x' vänder dem utåt åt sidan."""
        M = self.M
        s = size
        obs = []
        if typ == 'sol':
            obs.append(cone(name + '_skiva', 0.07 * s, 0.07 * s, 0.02, (0, 0, 0), M['trim'], rot=(90, 0, 0), seg=24))
            obs.append(cone(name + '_kärna', 0.035 * s, 0.035 * s, 0.022, (0, -0.006, 0), M['glod'], rot=(90, 0, 0), seg=16))
            for i in range(12):
                a = i * math.pi / 6
                L = (0.075 if i % 2 == 0 else 0.045) * s
                p = outline(name + f'_strale{i}', [(-0.016 * s, 0), (0.016 * s, 0), (0, L)], 0.016, (0, 0, 0), M['trim'], bevel=0.002)
                p.location = (math.sin(a) * 0.072 * s, 0.002, math.cos(a) * 0.072 * s)
                p.rotation_euler = (0, a, 0)
                obs.append(p)
        elif typ == 'stjarna':
            pts = []
            for i in range(16):
                a = i * math.pi / 8
                rr = (0.13 if i % 4 == 0 else (0.05 if i % 2 == 0 else 0.035)) * s
                pts.append((math.sin(a) * rr, math.cos(a) * rr))
            obs.append(outline(name + '_stjarna', pts, 0.02, (0, 0, 0), M['trim'], bevel=0.004))
            obs.append(crystal(name + '_sten', 0.025 * s, (0, -0.014, 0), M['glod'], h=1.4))
        elif typ == 'laga':
            pts = [(0, 0.14), (0.03, 0.08), (0.075, 0.05), (0.06, -0.02), (0.07, -0.08), (0, -0.12), (-0.07, -0.08), (-0.06, -0.02), (-0.075, 0.05), (-0.03, 0.08)]
            obs.append(outline(name + '_laga', [(a * s, b * s) for a, b in pts], 0.02, (0, 0, 0), M['trim'], bevel=0.004))
            obs.append(outline(name + '_inre', [(a * s * 0.55, (b - 0.03) * s * 0.6) for a, b in pts], 0.024, (0, -0.002, 0), M['glod'], bevel=0.002))
        elif typ == 'blad':
            pts = [(0, 0.15), (0.06, 0.06), (0.06, -0.04), (0, -0.13), (-0.06, -0.04), (-0.06, 0.06)]
            obs.append(outline(name + '_blad', [(a * s, b * s) for a, b in pts], 0.02, (0, 0, 0), M['trim'], bevel=0.004))
            obs.append(box(name + '_nerv', (0.008 * s, 0.026, 0.22 * s), (0, -0.002, 0.0), M['glod'], bevel=0.002))
        elif typ == 'blixt':
            pts = [(0.03, 0.15), (-0.05, 0.0), (0.0, 0.0), (-0.03, -0.15), (0.06, 0.03), (0.01, 0.03), (0.05, 0.15)]
            obs.append(outline(name + '_ram', [(a * s * 1.25, b * s * 1.15) for a, b in pts], 0.02, (0, 0.003, 0), M['trim'], bevel=0.004))
            obs.append(outline(name + '_blixt', [(a * s, b * s) for a, b in pts], 0.024, (0, -0.002, 0), M['glod'], bevel=0.002))
        elif typ == 'ring':
            obs.append(torus(name + '_ring', 0.07 * s, 0.014 * s, (0, 0, 0), M['trim'], rot=(90, 0, 0), rseg=6))
            obs.append(crystal(name + '_sten', 0.03 * s, (0, -0.01, 0), M['glod'], h=1.5))
        if plane == 'x':
            for o in obs:
                o.location = V((o.location.y * -x + off * x, -o.location.x * x, o.location.z))
                o.rotation_euler = (o.rotation_euler[0], o.rotation_euler[1], o.rotation_euler[2] + R(90 * x))
        return obs

    def brost(self, emblem='sol', storlek=1.0, krage=1.0, kol=True):
        M = self.M
        f = self.ws * storlek
        k = self.d['kvinna']
        c = self.J['chest'] + V((0, -0.025, -0.02 * self.hs))
        obs = [sphere('brostplat', 0.255 * f, (0, 0, 0), M['arm'], scale=(1.06, 0.74, 0.86), seg=32, rings=18)]
        if kol:  # gotisk mittkam
            obs.append(box('kam', (0.035, 0.05, 0.3 * f), (0, -0.165 * f, -0.02), M['arm2'], bevel=0.012))
        for x in (1, -1):  # bröstlister
            obs.append(tube(f'brostlist{x}', curve((0.04 * x, -0.17 * f, 0.15 * f), (0.2 * x * f, -0.14 * f, 0.13 * f), (0.25 * x * f, -0.05, -0.02), 8), 0.012, M['trim']))
        if k:
            pass
        ob = group('brost', obs, loc=tuple(c))
        self.put(ob, 'chest')
        if emblem:
            em = self.emblem(emblem, 'brostemblem', size=1.15 * storlek)
            e = group('brostemblem', em, loc=tuple(c + V((0, -0.19 * f - 0.012, 0.02))))
            self.put(e, 'chest')
        # mage i lameller
        for i in range(3):
            z = self.J['spine'].z + 0.05 - i * 0.075
            self.put(cone(f'magplat{i}', 0.17 * f - i * 0.004, 0.16 * f - i * 0.004, 0.07, (0, -0.005, z), M['arm2'] if i % 2 else M['arm'], scale=(1.06, 0.76, 1), seg=24), 'spine')
            self.put(torus(f'magkant{i}', 0.168 * f - i * 0.004, 0.006, (0, -0.005, z - 0.035), M['trim'], scale=(1.06, 0.76, 1), rseg=5), 'spine')
        # halskrage
        if krage:
            n = self.J['neck']
            kr, zr, rr = shell('krage', 0.14 * krage * self.ws, M['arm'], cut=-0.6, scale=(1.05, 1.0, 0.7), thick=0.02)
            bm_c = kr
            bm_c.location = tuple(n + V((0, 0.02, -0.06)))
            self.put(bm_c, 'chest')
            self.put(torus('kragekant', 0.12 * krage * self.ws, 0.016, tuple(n + V((0, 0.02, 0.02))), M['trim'], scale=(1.05, 1.0, 1.0), rseg=6), 'chest')

    def balte(self, tabard=True, skort=0, tassetter=True):
        M = self.M
        f = self.ws
        p = self.J['pelvis']
        self.put(cone('balte', 0.185 * f, 0.185 * f, 0.065, tuple(p + V((0, 0, 0.0))), M['lader'], scale=(1, 0.78, 1), seg=24), 'hips')
        self.put(box('spanne', (0.1, 0.035, 0.08), tuple(p + V((0, -0.15 * f, 0))), M['trim'], bevel=0.012), 'hips')
        self.put(crystal('spannesten', 0.018, tuple(p + V((0, -0.172 * f, 0))), M['glod']), 'hips')
        for x in (1, -1):
            self.put(box(f'ficka{x}', (0.07, 0.06, 0.08), tuple(p + V((0.15 * x * f, -0.1 * f, -0.04))), M['lader'], rot=(0, 0, 30 * x), bevel=0.012), 'hips')
        if tabard:
            self.put(box('tabard_fram', (0.2 * f, 0.025, 0.5), tuple(p + V((0, -0.155 * f, -0.27))), M['tyg'], rot=(-5, 0, 0), bevel=0.01), 'hips')
            self.put(box('tabard_kant', (0.21 * f, 0.03, 0.035), tuple(p + V((0, -0.18 * f, -0.52))), M['trim'], rot=(-5, 0, 0), bevel=0.006), 'hips')
            self.put(box('tabard_bak', (0.24 * f, 0.025, 0.55), tuple(p + V((0, 0.15 * f, -0.28))), M['tyg2'], rot=(7, 0, 0), bevel=0.01), 'hips')
        if skort:  # lång kjol/rock (präst, magiker)
            bm = bmesh.new()
            n, rows = 28, 8
            vs = []
            for r_ in range(rows + 1):
                t = r_ / rows
                ring = []
                for c in range(n):
                    a = 2 * math.pi * c / n
                    rad = (0.17 + t * 0.2 * skort) * f
                    wave = 1 + 0.06 * math.sin(a * 5 + t * 2) * t
                    xx = math.sin(a) * rad * wave
                    yy = -math.cos(a) * rad * wave * 0.85
                    open_ = max(0.0, -math.cos(a) - 0.9) * t * 0.0
                    ring.append(bm.verts.new((xx, yy, -t * 0.82 * skort)))
                vs.append(ring)
            for r_ in range(rows):
                for c in range(n):
                    bm.faces.new((vs[r_][c], vs[r_][(c + 1) % n], vs[r_ + 1][(c + 1) % n], vs[r_ + 1][c]))
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            kj = _obj('kjol', bm, M['tyg'], loc=tuple(p + V((0, 0.01, -0.02))), solid=0.012)
            self.put(kj, 'hips')
            self.put(torus('kjolkant', (0.17 + 0.2 * skort) * f, 0.014, tuple(p + V((0, 0.01, -0.02 - 0.82 * skort))), M['trim'], scale=(1.0, 0.85, 1), rseg=6, seg=40), 'hips')
        if tassetter:  # gotiska höftplåtar
            for x in (1, -1):
                for i in range(2):
                    pl = outline(f'tasset{x}{i}', [(-0.09, 0), (0.09, 0), (0.08, -0.2), (0, -0.25), (-0.08, -0.2)], 0.02, (0, 0, 0), M['arm'] if i == 0 else M['arm2'], bevel=0.008)
                    pl.location = tuple(p + V((0.16 * x * f, -0.06 + i * 0.12, -0.03 - i * 0.02)))
                    pl.rotation_euler = (R(-8 + i * 14), R(-14 * x), R(-70 * x + i * 40 * x))
                    self.put(pl, f'thigh_{"l" if x > 0 else "r"}')

    def armar(self, storlek=1.0, bara=False, stor_hand=False):
        M = self.M
        for s, x in (('l', 1), ('r', -1)):
            sh, el, wr = self.J[f'sh_{s}'], self.J[f'el_{s}'], self.J[f'wr_{s}']
            ua = (el - sh)
            if not bara:
                self.put(cone(f'overarm_{s}', 0.07 * storlek, 0.062 * storlek, ua.length * 0.6, tuple(sh.lerp(el, 0.55)), M['arm2'],
                              rot=tuple(math.degrees(a) for a in ua.to_track_quat('Z', 'Y').to_euler()), seg=14), f'upperarm_{s}')
            self.put(sphere(f'armbage_{s}', 0.065 * storlek, tuple(el + V((0, 0.02, 0))), M['arm'], seg=14, rings=10, scale=(1, 1.1, 1)), f'forearm_{s}')
            fa = (wr - el)
            q = tuple(math.degrees(a) for a in fa.to_track_quat('Z', 'Y').to_euler())
            g = 1.35 if stor_hand else 1.0
            self.put(cone(f'handske_{s}', 0.06 * storlek * g, 0.085 * storlek * g, fa.length * 0.75, tuple(el.lerp(wr, 0.55)), M['arm'], rot=q, seg=16), f'forearm_{s}')
            self.put(torus(f'handskekant_{s}', 0.084 * storlek * g, 0.012, tuple(el.lerp(wr, 0.92)), M['trim'], rot=q, rseg=6), f'forearm_{s}')
            hd = wr + fa.normalized() * 0.06
            hb = box(f'nave_{s}', (0.1 * g, 0.11 * g, 0.12 * g), tuple(hd), M['arm2'], bevel=0.03 * g)
            hb.rotation_euler = [R(a) for a in q]
            self.put(hb, f'hand_{s}')
            if stor_hand:
                for i in range(4):
                    kn = box(f'knoge_{s}{i}', (0.03, 0.05, 0.035), tuple(hd + V(((i - 1.5) * 0.032, -0.07, -0.04))), M['trim'], bevel=0.01)
                    self.put(kn, f'hand_{s}')

    def ben(self, storlek=1.0, stovel=True):
        M = self.M
        for s, x in (('l', 1), ('r', -1)):
            hp, kn, an = self.J[f'hip_{s}'], self.J[f'kn_{s}'], self.J[f'an_{s}']
            th = kn - hp
            q = tuple(math.degrees(a) for a in th.to_track_quat('Z', 'Y').to_euler())
            self.put(cone(f'lar_{s}', 0.095 * storlek, 0.105 * storlek, th.length * 0.62, tuple(hp.lerp(kn, 0.58)), M['arm2'], rot=q, seg=16), f'thigh_{s}')
            ks = sphere(f'knaskal_{s}', 0.08 * storlek, tuple(kn + V((0, -0.05, 0.01))), M['arm'], scale=(1, 0.8, 1.1), seg=16, rings=10)
            self.put(ks, f'shin_{s}')
            self.put(cone(f'knaspets_{s}', 0.04, 0, 0.1, tuple(kn + V((0, -0.11, 0.07))), M['trim'], rot=(0, 0, 0), seg=6, scale=(1, 0.5, 1)), f'shin_{s}')
            sh_ = an - kn
            q2 = tuple(math.degrees(a) for a in sh_.to_track_quat('Z', 'Y').to_euler())
            self.put(cone(f'benskydd_{s}', 0.098 * storlek, 0.078 * storlek, sh_.length * 0.75, tuple(kn.lerp(an, 0.5) + V((0, -0.01, 0))), M['arm'], rot=q2, seg=16, scale=(1, 0.95, 1)), f'shin_{s}')
            if stovel:
                self.put(box(f'stovel_{s}', (0.15 * storlek, 0.29, 0.13), tuple(an + V((0, -0.07, -0.05))), M['arm2'], bevel=0.04), f'foot_{s}')
                self.put(box(f'tahatta_{s}', (0.13 * storlek, 0.1, 0.07), tuple(an + V((0, -0.19, -0.04))), M['arm'], bevel=0.03), f'foot_{s}')
                self.put(torus(f'stovelkant_{s}', 0.085 * storlek, 0.012, tuple(an + V((0, 0.0, 0.04))), M['trim'], rseg=6), f'shin_{s}')

    def ryggsack(self, typ='kraft'):
        M = self.M
        c = self.J['chest'] + V((0, 0.2 * self.ws, 0.0))
        if typ == 'kraft':
            obs = [box('pack', (0.34 * self.ws, 0.16, 0.36), (0, 0, 0), M['arm2'], bevel=0.04)]
            obs.append(box('packlock', (0.28 * self.ws, 0.04, 0.26), (0, 0.08, 0.02), M['arm'], bevel=0.02))
            for x in (1, -1):
                obs.append(cone(f'avgas{x}', 0.055, 0.045, 0.3, (0.12 * x * self.ws, 0.05, 0.24), M['arm'], rot=(-18, 0, 0), seg=16))
                obs.append(torus(f'avgaskant{x}', 0.055, 0.01, (0.12 * x * self.ws, 0.1, 0.39), M['trim'], rot=(-18, 0, 0), rseg=6))
                obs.append(cone(f'avgasglod{x}', 0.04, 0.04, 0.02, (0.12 * x * self.ws, 0.1, 0.395), M['glod'], rot=(-18, 0, 0), seg=12))
                for i in range(3):
                    obs.append(box(f'galler{x}{i}', (0.06, 0.02, 0.012), (0.1 * x * self.ws, 0.1, -0.06 - i * 0.035), M['glod'], bevel=0.003))
            ob = group('ryggsack', obs, loc=tuple(c + V((0, 0.03, 0.02))))
            self.put(ob, 'chest')
        elif typ == 'vingar':
            obs = [box('vingpack', (0.28, 0.14, 0.3), (0, 0, 0), M['arm'], bevel=0.04)]
            obs.append(sphere('vingkarna', 0.07, (0, 0.07, 0.02), M['glod'], scale=(1, 0.5, 1)))
            for x in (1, -1):
                for i in range(6):
                    a = R(15 + i * 13)
                    L = 0.55 + i * 0.08 - (i - 3) ** 2 * 0.02
                    pts = [(-0.04, 0), (0.04, 0), (0.035, L * 0.8), (0, L), (-0.03, L * 0.75)]
                    fj = outline(f'fjader{x}{i}', pts, 0.018, (0, 0, 0), M['glod2'] if i % 2 else M['trim'], bevel=0.004)
                    fj.location = (0.1 * x, 0.08 + i * 0.01, 0.05)
                    fj.rotation_euler = (R(-12), 0, 0)
                    fj.rotation_euler = (R(-15), R(-(90 - math.degrees(a)) * x), R(0))
                    obs.append(fj)
            ob = group('vingar', obs, loc=tuple(c + V((0, 0.02, 0.04))))
            self.put(ob, 'chest')

    def mantel(self, bredd=0.55, langd=1.25, m=None, fall=0.12):
        bm = bmesh.new()
        cols, rows = 12, 14
        vs = []
        top = self.J['chest'].z + 0.14 * self.hs
        for r_ in range(rows + 1):
            t = r_ / rows
            row = []
            for c in range(cols + 1):
                u = c / cols - 0.5
                w = bredd * self.ws + t * 0.25
                xx = u * w
                yy = 0.2 * self.ws + t * fall + math.sin(u * 14 + t * 3) * 0.04 * (0.3 + t) + (u * u) * 0.25 * (1 - t) * -0.6
                zz = top - t * langd * self.hs
                row.append(bm.verts.new((xx, yy, zz)))
            vs.append(row)
        for r_ in range(rows):
            for c in range(cols):
                bm.faces.new((vs[r_][c], vs[r_][c + 1], vs[r_ + 1][c + 1], vs[r_ + 1][c]))
        return self.put(_obj('mantel', bm, m or self.M['tyg2'], solid=0.016, sub=1), 'chest')

    def halsduk(self, m=None, langd=0.9):
        n = self.J['neck']
        m = m or self.M['tyg']
        self.put(torus('halsduk', 0.085 * self.ws, 0.028, tuple(n + V((0, 0.0, -0.02))), m, scale=(1.05, 1.0, 0.8), rseg=8), 'chest')
        for i, (dx, ln) in enumerate(((0.04, langd), (-0.05, langd * 0.78))):
            pts = [n + V((dx, 0.1, -0.03)), n + V((dx * 2, 0.28, -0.1)), n + V((dx * 3 + 0.05, 0.42 + i * 0.05, -0.1 - ln * 0.5))]
            p = curve(*pts, n=10)
            self.put(strand(f'halsduksvans{i}', p, [0.07] * 9 + [0.05], m, side=(1, 0, 0), flat=0.18), 'chest')

    # ---------------- vapen (+Z längs vapnet, greppet i origo)
    def vapen_svard(self, langd=1.25, bredd=0.1):
        M = self.M
        b = bredd
        obs = [outline('klinga', [(-b, 0), (b, 0), (b * 1.05, langd * 0.55), (b * 0.6, langd * 0.62), (b * 0.9, langd * 0.86), (0, langd), (-b * 0.9, langd * 0.86), (-b * 0.75, langd * 0.5)], 0.03, (0, 0, 0), M['arm'], bevel=0.012)]
        obs.append(box('runa', (0.018, 0.036, langd * 0.68), (0, 0, langd * 0.42), M['glod'], bevel=0.004))
        obs.append(outline('parer', [(-0.26, -0.02), (-0.08, 0.05), (0, 0.09), (0.08, 0.05), (0.26, -0.02), (0.18, -0.07), (0, -0.04), (-0.18, -0.07)], 0.07, (0, 0, 0), M['trim'], bevel=0.015))
        obs.append(crystal('parersten', 0.035, (0, -0.045, 0.01), M['glod']))
        obs.append(cone('grepp', 0.03, 0.028, 0.26, (0, 0, -0.17), M['lader'], seg=10))
        obs.append(sphere('knapp', 0.05, (0, 0, -0.33), M['trim']))
        return group('svard', obs)

    def vapen_klubba(self):
        M = self.M
        obs = [cone('skaft', 0.026, 0.022, 0.78, (0, 0, 0.18), M['lader'], seg=10)]
        obs.append(sphere('klubbhuvud', 0.075, (0, 0, 0.62), M['trim'], seg=16))
        for i in range(6):
            a = i * math.pi / 3
            f_ = outline(f'fläns{i}', [(0, -0.09), (0.11, -0.05), (0.12, 0.05), (0, 0.1)], 0.018, (0, 0, 0), M['arm'], bevel=0.005)
            f_.location = (0, 0, 0.62)
            f_.rotation_euler = (0, 0, a)
            obs.append(f_)
        obs.append(sphere('klubbsol', 0.05, (0, 0, 0.75), M['glod'], seg=12))
        obs.append(sphere('klubbknapp', 0.04, (0, 0, -0.22), M['trim']))
        return group('klubba', obs)

    def vapen_stav(self, langd=1.9, under=0.7):
        M = self.M
        obs = [cone('stav', 0.024, 0.03, langd, (0, 0, langd * 0.5 - under), M['lader'], seg=10)]
        top = langd - under
        for i in range(3):
            obs.append(torus(f'stavring{i}', 0.034, 0.01, (0, 0, -0.3 + i * 0.5), M['trim'], rseg=6))
        obs.append(torus('stavkrona', 0.13, 0.016, (0, 0, top + 0.1), M['trim'], rot=(90, 0, 0), rseg=6))
        for x in (1, -1):
            obs.append(tube(f'stavarm{x}', curve((0.02 * x, 0, top - 0.02), (0.14 * x, 0, top + 0.02), (0.12 * x, 0, top + 0.18), 8), 0.012, M['trim']))
        obs.append(crystal('stavkristall', 0.07, (0, 0, top + 0.12), M['glod'], h=1.8))
        return group('stav', obs)

    def vapen_dolk(self, name):
        M = self.M
        obs = [outline(name + '_blad', [(-0.035, 0), (0.035, 0), (0.04, 0.22), (0, 0.36), (-0.02, 0.26)], 0.018, (0, 0, 0), M['arm'], bevel=0.006)]
        obs.append(box(name + '_egg', (0.008, 0.022, 0.24), (-0.012, 0, 0.14), M['glod'], bevel=0.002))
        obs.append(outline(name + '_parer', [(-0.08, 0.02), (0.08, 0.02), (0.06, -0.02), (-0.06, -0.02)], 0.04, (0, 0, 0), M['trim'], bevel=0.008))
        obs.append(cone(name + '_grepp', 0.022, 0.02, 0.13, (0, 0, -0.08), M['lader'], seg=8))
        return group(name, obs)

    def vapen_bage(self):
        M = self.M
        p = curve((0, 0, -0.75), (0.32, 0, 0.0), (0, 0, 0.75), 16)
        obs = [strand('bage', p, [0.012 + 0.022 * (1 - abs(i / 15 - 0.5) * 2) ** 0.5 for i in range(16)], M['trim'], side=(0, 1, 0), flat=0.6)]
        for z in (-0.75, 0.75):
            obs.append(outline(f'bagespets{z}', [(-0.03, 0), (0.03, 0), (0, 0.12)], 0.02, (0, 0, z), M['trim'], rot=(0 if z > 0 else 180, 0, 0), bevel=0.004))
        obs.append(tube('strang', [(0, 0, -0.74), (0, 0, 0.74)], 0.004, M['glod2'], nsec=5))
        obs.append(cone('bagegrepp', 0.035, 0.035, 0.16, (0.24, 0, 0), M['lader'], seg=10))
        obs.append(crystal('bagesten', 0.03, (0.27, -0.02, 0.0), M['glod']))
        return group('bage', obs)

    def vapen_lans(self, langd=2.3):
        M = self.M
        obs = [cone('lansskaft', 0.026, 0.026, langd, (0, 0, langd * 0.5 - 0.7), M['trim'], seg=10)]
        top = langd - 0.7
        obs.append(outline('lansblad', [(-0.07, 0), (0.07, 0), (0.05, 0.3), (0, 0.55), (-0.05, 0.3)], 0.03, (0, 0, top), M['arm'], bevel=0.008))
        obs.append(outline('lansegg', [(-0.03, 0.02), (0.03, 0.02), (0.02, 0.3), (0, 0.45), (-0.02, 0.3)], 0.036, (0, 0, top), M['glod2'], bevel=0.004))
        obs.append(outline('lansvakt', [(-0.18, 0.0), (0, 0.06), (0.18, 0.0), (0.1, -0.08), (0, -0.04), (-0.1, -0.08)], 0.05, (0, 0, top), M['arm'], bevel=0.012))
        obs.append(cone('lanskon', 0.09, 0.03, 0.4, (0, 0, 0.35), M['arm'], seg=16))
        obs.append(torus('lansring', 0.09, 0.014, (0, 0, 0.15), M['trim'], rseg=6))
        return group('lans', obs)

    def vapen_hammare(self):
        M = self.M
        obs = [cone('hammarskaft', 0.03, 0.03, 1.15, (0, 0, 0.15), M['lader'], seg=10)]
        obs.append(box('hammarhuvud', (0.42, 0.22, 0.24), (0, 0, 0.78), M['arm'], bevel=0.04))
        for x in (1, -1):
            obs.append(box(f'hammarande{x}', (0.06, 0.26, 0.28), (0.21 * x, 0, 0.78), M['trim'], bevel=0.02))
        obs.append(outline('hammarblixt', [(0.03, 0.09), (-0.04, 0.0), (0.0, 0.0), (-0.03, -0.09), (0.05, 0.02), (0.01, 0.02), (0.04, 0.09)], 0.24, (0, 0, 0.78), M['glod'], bevel=0.003))
        obs.append(cone('hammarspets', 0.04, 0, 0.18, (0, 0, 0.98), M['trim'], seg=6))
        obs.append(sphere('hammarknapp', 0.05, (0, 0, -0.43), M['trim']))
        return group('hammare', obs)

    def skold(self, typ='drake', emblem='sol', storlek=1.0):
        M = self.M
        s = storlek
        if typ == 'drake':
            P = [(0, 0.36), (0.22, 0.3), (0.25, 0.05), (0.13, -0.26), (0, -0.4), (-0.13, -0.26), (-0.25, 0.05), (-0.22, 0.3)]
        else:  # torn
            P = [(-0.28, 0.42), (0, 0.48), (0.28, 0.42), (0.28, -0.25), (0, -0.5), (-0.28, -0.25)]
        P = [(x * s, z * s) for x, z in P]
        obs = [outline('skoldkant', [(x * 1.08, z * 1.06) for x, z in P], 0.035, (0, 0.02, 0), M['trim'], bevel=0.01)]
        obs.append(outline('skoldyta', P, 0.055, (0, 0, 0), M['arm'], bevel=0.015))
        obs.append(outline('skoldfalt', [(x * 0.7, z * 0.72) for x, z in P], 0.06, (0, -0.004, 0.0), M['tyg'], bevel=0.01))
        obs += self.emblem(emblem, 'skoldemblem', size=1.3 * s)
        for o in obs[-6:]:
            pass
        for o in obs[3:]:
            o.location = (o.location[0], o.location[1] - 0.04, o.location[2] + 0.02)
        return group('skold', obs)

    def hall(self, ob, bone, zdir, fwd=(0, -1, 0), off=0.0, shift=(0, 0, 0)):
        """Lägger vapnet i handen i nuvarande pose: +Z längs zdir."""
        grip = (bone_pos(self.arm, bone) + bone_pos(self.arm, bone, 'tail')) / 2
        z = V(zdir).normalized()
        f = V(fwd)
        y = (f - z * f.dot(z)).normalized()
        x = y.cross(z)
        Mx = Matrix((x, y, z)).transposed().to_4x4()
        Mx.translation = grip - z * off + V(shift)
        ob.matrix_world = Mx
        self.put(ob, bone)
        return ob

    def spara(self, ready, ut, extra_actions=None):
        pose(self.arm, {})

        def k(**over):
            d = dict(ready)
            d.update({kk.replace('__', '.'): v for kk, v in over.items()})
            return d
        ch = ready.get('chest', (0, 0, 0))
        hd = ready.get('head', (0, 0, 0))
        action(self.arm, 'idle', {0: ready, 24: k(chest=(ch[0] - 3, ch[1], ch[2]), head=(hd[0] + 2, hd[1], hd[2]), hips__loc=tuple(V(ready.get('hips.loc', (0, 0, 0))) + V((0, 0, -0.012)))), 48: ready})
        for n, keys in (extra_actions or {}).items():
            action(self.arm, n, keys)
        os.makedirs(os.path.dirname(os.path.abspath(ut)), exist_ok=True)
        export(os.path.abspath(ut))
