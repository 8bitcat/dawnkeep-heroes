# Borggårdens miljö i Dawnkeep Heroes 3D-prov, byggd i Blender med skript:
#   blender -b --python tools/blender/miljo_borg.py -- [namn ...]      (utan namn byggs alla delar)
# Varje del blir tools/stilprov/modeller/m_borg_<namn>.glb. Z uppåt i Blender (Y uppåt i three.js), framsidan mot -Y
# (blir +Z i three.js, som figurerna), grunden på z = 0, 1 enhet = 1 meter (hjältarna är 1,75 höga).
# Allt byggs direkt i en bmesh per del med en materialfärg per yta (inga texturer). Spelet gör om materialen till toon
# med kontur (styla() i motor.js), så här räcker färg, metalness och glöd. Kanter över ~34° blir skarpa, rundare
# former (kolonner, tunnor, kupoler) mjuka.
import sys, os, math, random
from contextlib import contextmanager
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy, bmesh
from mathutils import Vector as V, Matrix, Euler
from lib import reset, mat, R

UT = os.path.normpath(os.path.join(HERE, '..', 'stilprov', 'modeller'))
TAU = math.pi * 2

# ---------------- färgerna (namn: färg, ruffighet, metall, glöd, glödstyrka). Samma namn = samma färg i alla filer,
# eftersom borg.js slår ihop allt med samma material till ett nät.
PAL = {
    'fog': ('#8c7c6a', .95), 'sten1': ('#dccaa8', .85), 'sten2': ('#cbb796', .85), 'sten3': ('#b9a383', .85),
    'sockel': ('#a08f78', .9), 'sockel2': ('#8c7c68', .9),
    'vit1': ('#f3ebdd', .8), 'vit2': ('#e6dac6', .8), 'vit3': ('#d9cbb3', .8), 'vitfog': ('#b4a68e', .9),
    'puts': ('#f2e2c2', .9), 'tra': ('#9c6c42', .8), 'tra2': ('#835838', .8), 'tramork': ('#5e3e28', .8),
    'rod1': ('#cc4c3e', .7), 'rod2': ('#b43e34', .7), 'rod3': ('#dc6048', .7), 'rodnock': ('#8c302a', .7),
    'bla1': ('#5474cc', .7), 'bla2': ('#4462b6', .7), 'bla3': ('#6888de', .7), 'blanock': ('#34489c', .7),
    'jarn': ('#555060', .45, .8), 'guld': ('#f2ba42', .3, .9), 'brons': ('#c88a46', .4, .85),
    'mork': ('#2c2232', 1.0), 'glas': ('#3a4672', .25),
    'ljus': ('#ffcc78', .5, 0, '#ffb850', 1.5), 'lykt': ('#ffdc90', .5, 0, '#ffb040', 3.2),
    'eld': ('#ff8a2a', .5, 0, '#ff6a10', 2.0), 'glod': ('#ff9a40', .5, 0, '#ff6a18', 2.6),
    'ros_rod': ('#ff7a9a', .4, 0, '#ff4a7a', 1.8), 'ros_bla': ('#7aa8ff', .4, 0, '#4a7aff', 1.8),
    'ros_gul': ('#ffd870', .4, 0, '#ffc040', 2.0), 'sol': ('#ffe28a', .4, 0, '#ffd060', 1.5),
    'tyg_rod': ('#c63a3a', .9), 'tyg_bla': ('#3c5acc', .9), 'tyg_vit': ('#f5eddb', .9), 'tyg_gul': ('#f2c24a', .9),
    'tyg_gron': ('#4c9c5a', .9), 'halm': ('#eacb6c', .95), 'halm2': ('#cfa654', .95), 'sand': ('#dcc69a', 1.0),
    'jord': ('#7a5a3c', 1.0), 'lov1': ('#64aa44', .9), 'lov2': ('#468434', .9), 'blom_rod': ('#ec4c5c', .8),
    'blom_gul': ('#ffd84c', .8), 'blom_vit': ('#fff6f0', .8), 'blom_lila': ('#aa7aea', .8),
    'vatten': ('#4ca2ea', .2, 0, '#2a72c2', 0.45), 'rep': ('#caa672', .95), 'lader': ('#6c422a', .8),
    'sack': ('#dfcca2', .95), 'apple': ('#dc3c32', .5), 'brod': ('#c98c46', .8), 'kruka': ('#c4623c', .8),
    'kol': ('#3a3036', .9),
}


def M(namn):
    p = PAL[namn]
    return mat(namn, p[0], p[1], p[2] if len(p) > 2 else 0.0, p[3] if len(p) > 3 else None, p[4] if len(p) > 4 else 3.0)


# ---------------- 2D-hjälp (x, z)
def area2(pts):
    return sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts))) / 2


def krymp(pts, g):
    cx = sum(p[0] for p in pts) / len(pts)
    cz = sum(p[1] for p in pts) / len(pts)
    ut = []
    for x, z in pts:
        dx, dz = cx - x, cz - z
        L = math.hypot(dx, dz) or 1
        ut.append((x + dx / L * g, z + dz / L * g))
    return ut


def bage(w, hs, ha=None, typ='spets', n=8, z0=0.0):
    """Öppning med båge, moturs från nedre vänstra hörnet: rak, rund (halvcirkel) eller spets (gotisk)."""
    h = w / 2
    if typ == 'rak':
        return [(-h, z0), (h, z0), (h, z0 + hs), (-h, z0 + hs)]
    pts = [(-h, z0), (h, z0)]
    if typ == 'rund':
        ha = h if ha is None else ha
        for k in range(n + 1):
            a = math.pi * k / n
            pts.append((h * math.cos(a), z0 + hs + ha * math.sin(a)))
    else:
        ha = w * 0.75 if ha is None else ha
        m = max(2, n // 2)
        for k in range(m + 1):
            t = R(60) * k / m
            pts.append((-h + w * math.cos(t), z0 + hs + ha * math.sin(t) / math.sin(R(60))))
        for k in range(m - 1, -1, -1):
            t = R(60) * k / m
            pts.append((h - w * math.cos(t), z0 + hs + ha * math.sin(t) / math.sin(R(60))))
    return pts


def topp(pts, xx):
    """Bågens höjd vid xx (öppningen från bage())."""
    arc = pts[2:]
    for (xa, za), (xb, zb) in zip(arc, arc[1:]):
        if min(xa, xb) - 1e-9 <= xx <= max(xa, xb) + 1e-9:
            t = 0 if abs(xa - xb) < 1e-9 else (xx - xa) / (xb - xa)
            return za + (zb - za) * t
    return arc[0][1]


def halvbredd(pts, zz):
    """Öppningens halva bredd på höjden zz."""
    best = 0.0
    for (xa, za), (xb, zb) in zip(pts, pts[1:] + pts[:1]):
        if min(za, zb) - 1e-9 <= zz <= max(za, zb) + 1e-9 and abs(za - zb) > 1e-9:
            x = xa + (xb - xa) * (zz - za) / (zb - za)
            best = max(best, abs(x))
    return best


def vinkeldiff(a, b):
    return (a - b + math.pi) % TAU - math.pi


HEXF = {'b': (0, 3, 2, 1), 't': (4, 5, 6, 7), 'f': (0, 1, 5, 4), 'r': (1, 2, 6, 5), 'k': (2, 3, 7, 6), 'l': (3, 0, 4, 7)}


# ---------------- byggaren: en bmesh med material per yta och en stapel av förflyttningar
class B:
    def __init__(s, namn, fro=1, vinkel=34):
        s.namn, s.bm, s.mats, s.M, s.st, s.barn = namn, bmesh.new(), [], Matrix.Identity(4), [], []
        s.rnd, s.vinkel = random.Random(fro), vinkel

    def del_(s, namn):
        d = B(namn, vinkel=s.vinkel)
        d.M, d.rnd = s.M.copy(), s.rnd
        s.barn.append(d)
        return d

    def mi(s, namn):
        if namn not in s.mats:
            s.mats.append(namn)
        return s.mats.index(namn)

    @contextmanager
    def at(s, loc=(0, 0, 0), rz=0, rx=0, ry=0, sk=None):
        s.st.append(s.M)
        T = Matrix.Translation(V(loc)) @ Euler((R(rx), R(ry), R(rz)), 'XYZ').to_matrix().to_4x4()
        if sk is not None:
            T = T @ Matrix.Diagonal((sk[0], sk[1], sk[2], 1.0))
        s.M = s.M @ T
        try:
            yield s
        finally:
            s.M = s.st.pop()

    # --- grunder
    def vs(s, ps):
        return [s.bm.verts.new(s.M @ V(p)) for p in ps]

    def fv(s, vs, mn):
        try:
            f = s.bm.faces.new(vs)
        except ValueError:
            return None
        f.material_index = s.mi(mn)
        return f

    def poly(s, ps, mn):
        return s.fv(s.vs(ps), mn)

    def poly_xz(s, pts, y, mn):
        """Platt yta i planet y som tittar mot -Y."""
        if area2(pts) < 0:
            pts = pts[::-1]
        return s.poly([(x, y, z) for x, z in pts], mn)

    def hex(s, p, mn, skip=''):
        v = s.vs(p)
        for k, idx in HEXF.items():
            if k not in skip:
                s.fv([v[i] for i in idx], mn)

    def box(s, c, sz, mn, fas=0.0, skip=''):
        x, y, z = c
        a, b, h = sz[0] / 2, sz[1] / 2, sz[2] / 2
        f = min(fas, a * 0.8, b * 0.8)
        s.hex([(x - a, y - b, z - h), (x + a, y - b, z - h), (x + a, y + b, z - h), (x - a, y + b, z - h),
               (x - a + f, y - b + f, z + h), (x + a - f, y - b + f, z + h), (x + a - f, y + b - f, z + h), (x - a + f, y + b - f, z + h)], mn, skip)

    def box2(s, x0, y0, z0, x1, y1, z1, mn, fas=0.0, skip=''):
        s.box(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0, y1 - y0, z1 - z0), mn, fas, skip)

    def slab(s, x, z, w, h, d, mn, fas=0.0, y=0.0, skip='k'):
        """Sten/planka som sticker ut d mot -Y ur planet y, med avfasad framsida."""
        a, c = w / 2, h / 2
        f = min(fas, a * 0.7, c * 0.7)
        s.hex([(x - a + f, y - d, z - c + f), (x + a - f, y - d, z - c + f), (x + a, y, z - c), (x - a, y, z - c),
               (x - a + f, y - d, z + c - f), (x + a - f, y - d, z + c - f), (x + a, y, z + c), (x - a, y, z + c)], mn, skip)

    def band(s, lo, hi, mn):
        n = max(len(lo), len(hi))
        for i in range(n):
            j = (i + 1) % n
            if len(lo) > 1 and len(hi) > 1:
                s.fv([lo[i], lo[j], hi[j], hi[i]], mn)
            elif len(lo) > 1:
                s.fv([lo[i], lo[j], hi[0]], mn)
            elif len(hi) > 1:
                s.fv([lo[0], hi[j], hi[i]], mn)

    def ring(s, c, r, zz, n, a0=0.0, sk=(1, 1)):
        x, y, _ = c
        if r < 1e-6:
            return s.vs([(x, y, zz)])
        return s.vs([(x + r * math.sin(a0 + TAU * i / n) * sk[0], y - r * math.cos(a0 + TAU * i / n) * sk[1], zz) for i in range(n)])

    def cyl(s, c, r1, r2, h, mn, n=12, caps='bt', a0=0.0, sk=(1, 1)):
        lo = s.ring(c, r1, c[2], n, a0, sk)
        hi = s.ring(c, r2, c[2] + h, n, a0, sk)
        s.band(lo, hi, mn)
        if 'b' in caps and r1 > 1e-6:
            s.fv(s.ring(c, r1, c[2], n, a0, sk)[::-1], mn)
        if 't' in caps and r2 > 1e-6:
            s.fv(s.ring(c, r2, c[2] + h, n, a0, sk), mn)

    def svarv(s, c, prof, mn, n=12, caps='bt', a0=0.0, sk=(1, 1)):
        """Svarvad form: prof = [(radie, höjd), ...] nerifrån och upp."""
        rings = [s.ring(c, r, c[2] + z, n, a0, sk) for r, z in prof]
        for lo, hi in zip(rings, rings[1:]):
            s.band(lo, hi, mn)
        if 'b' in caps and prof[0][0] > 1e-6:
            s.fv(s.ring(c, prof[0][0], c[2] + prof[0][1], n, a0, sk)[::-1], mn)
        if 't' in caps and prof[-1][0] > 1e-6:
            s.fv(s.ring(c, prof[-1][0], c[2] + prof[-1][1], n, a0, sk), mn)

    def klot(s, c, r, mn, n=12, ringar=6, lat0=-90, lat1=90, sk=(1, 1, 1), caps=True):
        x, y, z = c
        rings = []
        for k in range(ringar + 1):
            la = R(lat0) + (R(lat1) - R(lat0)) * k / ringar
            cr, sz = math.cos(la), math.sin(la)
            if cr < 1e-4:
                rings.append(s.vs([(x, y, z + r * sz * sk[2])]))
            else:
                rings.append(s.vs([(x + r * cr * math.sin(TAU * i / n) * sk[0], y - r * cr * math.cos(TAU * i / n) * sk[1], z + r * sz * sk[2]) for i in range(n)]))
        for lo, hi in zip(rings, rings[1:]):
            s.band(lo, hi, mn)
        if caps and lat0 > -89.9:
            la = R(lat0)
            s.poly([(x + r * math.cos(la) * math.sin(TAU * i / n) * sk[0], y - r * math.cos(la) * math.cos(TAU * i / n) * sk[1], z + r * math.sin(la) * sk[2]) for i in range(n)][::-1], mn)
        if caps and lat1 < 89.9:
            la = R(lat1)
            s.poly([(x + r * math.cos(la) * math.sin(TAU * i / n) * sk[0], y - r * math.cos(la) * math.cos(TAU * i / n) * sk[1], z + r * math.sin(la) * sk[2]) for i in range(n)], mn)

    def torus(s, c, R1, r2, mn, n=16, m=6):
        """Ring runt Z-axeln (vänd den med at())."""
        x, y, z = c
        vv = []
        for i in range(n):
            a = TAU * i / n
            vv.append(s.vs([(x + (R1 + r2 * math.cos(TAU * j / m)) * math.cos(a), y + (R1 + r2 * math.cos(TAU * j / m)) * math.sin(a), z + r2 * math.sin(TAU * j / m)) for j in range(m)]))
        for i in range(n):
            for j in range(m):
                s.fv([vv[i][j], vv[(i + 1) % n][j], vv[(i + 1) % n][(j + 1) % m], vv[i][(j + 1) % m]], mn)

    def prisma(s, pts, y0, y1, mn, skip=''):
        """Polygon (x, z) utdragen från y0 (framsidan, mot -Y) till y1."""
        if area2(pts) < 0:
            pts = pts[::-1]
        F = s.vs([(x, y0, z) for x, z in pts])
        K = s.vs([(x, y1, z) for x, z in pts])
        if 'f' not in skip:
            s.fv(F, mn)
        if 'k' not in skip:
            s.fv(K[::-1], mn)
        n = len(pts)
        for i in range(n):
            j = (i + 1) % n
            s.fv([F[i], K[i], K[j], F[j]], mn)

    def ram(s, ytter, inre, y0, y1, mn):
        """Ram mellan två lika långa konturer (x, z), framsidan i y0."""
        if area2(ytter) < 0:
            ytter, inre = ytter[::-1], inre[::-1]
        O = s.vs([(x, y0, z) for x, z in ytter])
        I = s.vs([(x, y0, z) for x, z in inre])
        Ob = s.vs([(x, y1, z) for x, z in ytter])
        Ib = s.vs([(x, y1, z) for x, z in inre])
        n = len(ytter)
        for i in range(n):
            j = (i + 1) % n
            q = [ytter[i], ytter[j], inre[j], inre[i]]
            if abs(area2(q)) < 1e-6:
                continue
            s.fv([O[i], O[j], I[j], I[i]], mn)
            s.fv([O[i], Ob[i], Ob[j], O[j]], mn)
            s.fv([I[j], Ib[j], Ib[i], I[i]], mn)

    def balk(s, p, q, bw, d, y, mn):
        """Bjälke från p till q (x, z) i planet y, sticker ut d mot -Y."""
        dx, dz = q[0] - p[0], q[1] - p[1]
        L = math.hypot(dx, dz) or 1
        nx, nz = -dz / L * bw / 2, dx / L * bw / 2
        s.prisma([(p[0] - nx, p[1] - nz), (q[0] - nx, q[1] - nz), (q[0] + nx, q[1] + nz), (p[0] + nx, p[1] + nz)], y - d, y, mn, skip='k')

    # --- murar av sten
    def stenvagg(s, x0, x1, z0, z1, mats, bh=0.32, bw=(0.4, 0.75), d=0.05, fas=0.018, gap=0.024, hal=(), y=0.0, kant=None):
        z, k = z0, 0
        while z < z1 - 0.04:
            h = bh * s.rnd.uniform(0.88, 1.12)
            if z1 - (z + h) < bh * 0.5:
                h = z1 - z
            a, b = (x0, x1) if kant is None else kant(z, z + h)
            iv = [(a, b)]
            for hx0, hz0, hx1, hz1 in hal:
                if hz1 <= z + 0.01 or hz0 >= z + h - 0.01:
                    continue
                ny = []
                for p, q in iv:
                    if hx1 <= p or hx0 >= q:
                        ny.append((p, q))
                        continue
                    if hx0 > p:
                        ny.append((p, hx0))
                    if hx1 < q:
                        ny.append((hx1, q))
                iv = ny
            for p, q in iv:
                x, forst = p, True
                while q - x > 0.05:
                    w = s.rnd.uniform(*bw)
                    if forst and k % 2:
                        w *= 0.5
                    forst = False
                    if q - (x + w) < bw[0] * 0.5:
                        w = q - x
                    s.slab(x + w / 2, z + h / 2, w - gap, h - gap, d * s.rnd.uniform(0.8, 1.15), mats[s.rnd.randrange(len(mats))], fas, y)
                    x += w
            z += h
            k += 1

    def P(s, c, r, a, z):
        return (c[0] + r * math.sin(a), c[1] - r * math.cos(a), z)

    def ringblock(s, r1, r2, a0, a1, z0, z1, mn, fas=0.0, c=(0, 0), skip='k'):
        fa = fas / max(r2, 0.05)
        s.hex([s.P(c, r2, a0 + fa, z0 + fas), s.P(c, r2, a1 - fa, z0 + fas), s.P(c, r1, a1, z0), s.P(c, r1, a0, z0),
               s.P(c, r2, a0 + fa, z1 - fas), s.P(c, r2, a1 - fa, z1 - fas), s.P(c, r1, a1, z1), s.P(c, r1, a0, z1)], mn, skip)

    def ringstenar(s, r, z0, z1, n, mats, bh=0.45, d=0.05, fas=0.02, gap=0.024, hal=(), c=(0, 0)):
        z, k = z0, 0
        while z < z1 - 0.04:
            h = bh * s.rnd.uniform(0.9, 1.1)
            if z1 - (z + h) < bh * 0.5:
                h = z1 - z
            off = (0.5 if k % 2 else 0.0) + s.rnd.uniform(-0.12, 0.12)
            for j in range(n):
                a0, a1 = TAU * (j + off) / n, TAU * (j + 1 + off) / n
                am = (a0 + a1) / 2
                if any(abs(vinkeldiff(am, ha)) < hw + math.pi / n * 0.7 and hz0 < z + h and hz1 > z for ha, hw, hz0, hz1 in hal):
                    continue
                ga = gap / 2 / r
                s.ringblock(r, r + d * s.rnd.uniform(0.8, 1.15), a0 + ga, a1 - ga, z + gap / 2, z + h - gap / 2, mats[s.rnd.randrange(len(mats))], fas, c)
            z += h
            k += 1

    # --- tak
    def takrader(s, o, u, v, L, S, mats, tw=0.32, rh=0.26, t=0.035, gap=0.022):
        o, u, v = V(o), V(u), V(v)
        n = u.cross(v).normalized()
        rows = max(1, math.ceil(S / rh))
        rh = S / rows
        for i in range(rows):
            v0, v1 = i * rh, min(S + 0.02, i * rh + rh * 1.42)
            u0 = -(tw / 2 if i % 2 else 0) - s.rnd.uniform(0, 0.04)
            while u0 < L - 0.01:
                a, b = max(0.0, u0) + gap / 2, min(L, u0 + tw) - gap / 2
                if b - a > 0.05:
                    tl = t * s.rnd.uniform(0.85, 1.2)
                    Q = lambda uu, vv, nn: tuple(o + u * uu + v * vv + n * nn)
                    s.hex([Q(a, v0, 2 * tl), Q(b, v0, 2 * tl), Q(b, v0, tl), Q(a, v0, tl), Q(a, v1, tl), Q(b, v1, tl), Q(b, v1, 0), Q(a, v1, 0)],
                          mats[s.rnd.randrange(len(mats))], 'k' if i == rows - 1 else 'kt')
                u0 += tw

    def takskiva(s, o, u, v, L, S, mn, th=0.08):
        o, u, v = V(o), V(u), V(v)
        n = u.cross(v).normalized()
        A, Bq, C, D = o, o + u * L, o + u * L + v * S, o + v * S
        s.hex([tuple(A), tuple(Bq), tuple(Bq - n * th), tuple(A - n * th), tuple(D), tuple(C), tuple(C - n * th), tuple(D - n * th)], mn, '')

    def sadeltak(s, x0, x1, y0, y1, ze, zr, mats, ov=0.25, ovx=0.25, nock='rodnock', bra='tramork', tw=0.32, rh=0.26, t=0.035, kam=True):
        """Sadeltak med nocken längs X över y0..y1 (takfoten på höjd ze, nocken zr)."""
        ym, half = (y0 + y1) / 2, (y1 - y0) / 2
        up = V((0, half, zr - ze))
        S0 = up.length
        up.normalize()
        S = S0 + ov / (half / S0)
        L = x1 - x0 + 2 * ovx
        upb = V((0, -half, zr - ze)).normalized()
        of = V((x0 - ovx, ym, zr)) - up * S
        ob = V((x1 + ovx, ym, zr)) - upb * S
        for o, u, v in ((of, V((1, 0, 0)), up), (ob, V((-1, 0, 0)), upb)):
            s.takskiva(o, u, v, L, S + 0.04, bra)
            s.takrader(o, u, v, L, S, mats, tw, rh, t)
        if kam:
            with s.at(((x0 + x1) / 2, ym, zr + 2.2 * t), rx=45):
                s.box((0, 0, 0), (L + 0.04, 0.15, 0.15), nock)

    def sadeltak_y(s, x0, x1, y0, y1, ze, zr, mats, **k):
        """Sadeltak med nocken längs Y (gaveln mot framsidan)."""
        with s.at(rz=90):
            s.sadeltak(y0, y1, -x1, -x0, ze, zr, mats, **k)

    def pulpettak(s, x0, x1, ylag, yhog, zl, zh, mats, ovx=0.15, bra='tramork', tw=0.32, rh=0.26, t=0.035):
        """Pulpettak: takfoten vid ylag (höjd zl), högsta kanten vid yhog (höjd zh)."""
        o = V((x0 - ovx, ylag, zl))
        v = V((0, yhog - ylag, zh - zl))
        S = v.length
        v.normalize()
        u = V((1, 0, 0)) if yhog > ylag else V((-1, 0, 0))
        if yhog < ylag:
            o = V((x1 + ovx, ylag, zl))
        s.takskiva(o, u, v, x1 - x0 + 2 * ovx, S, bra)
        s.takrader(o, u, v, x1 - x0 + 2 * ovx, S, mats, tw, rh, t)

    def kontak(s, c, r, h, mats, rows=7, tw=0.36, t=0.04, under='tramork', topp=0.86):
        """Spetsigt tak (kon) med fjäll av takpannor i rader."""
        x, y, z = c
        s.cyl(c, r, 0, h, under, n=16, caps='b')
        for i in range(rows):
            v0, v1 = topp * i / rows, min(topp, topp * (i + 1.45) / rows)
            r0, r1 = r * (1 - v0), r * (1 - v1)
            z0, z1 = z + h * v0, z + h * v1
            n = max(5, round(TAU * r0 / tw))
            off = 0.5 if i % 2 else 0.0
            for j in range(n):
                a0, a1 = TAU * (j + off) / n, TAU * (j + 1 + off) / n
                g0, g1 = 0.012 / max(r0, 0.05), 0.012 / max(r1, 0.05)
                tl = t * s.rnd.uniform(0.85, 1.2)
                s.hex([s.P(c, r0 + 2 * tl, a0 + g0, z0), s.P(c, r0 + 2 * tl, a1 - g0, z0), s.P(c, r0 + tl, a1 - g0, z0), s.P(c, r0 + tl, a0 + g0, z0),
                       s.P(c, r1 + tl, a0 + g1, z1), s.P(c, r1 + tl, a1 - g1, z1), s.P(c, r1, a1 - g1, z1), s.P(c, r1, a0 + g1, z1)],
                      mats[s.rnd.randrange(len(mats))], 'kt')
        s.cyl((x, y, z + h * topp), r * (1 - topp) + t * 1.6, 0, h * (1 - topp) + 0.04, mats[0], n=8, caps='b')


# ---------------- sammansatta detaljer
def fonster(b, x, z, w, hs, ha=None, typ='spets', y=0.0, glas='ljus', karm='sten1', k=0.08, d=0.08, sprojs=True, bank=True, spm='tramork', n=8):
    """Fönster med karm, glas, spröjs och fönsterbänk på väggen y (tittar mot -Y). Returnerar hålet för stenarna."""
    inn = [(x + px, pz) for px, pz in bage(w, hs, ha, typ, n, z)]
    if typ == 'rak':
        ut = [(x + px, pz) for px, pz in bage(w + 2 * k, hs + 2 * k, None, typ, n, z - k)]
    else:
        ut = [(x + px, pz) for px, pz in bage(w + 2 * k, hs + k, None if ha is None else ha + k, typ, n, z - k)]
    b.ram(ut, inn, y - d, y + 0.01, karm)
    b.poly_xz(inn, y - 0.012, glas)
    top = max(p[1] for p in inn)
    if sprojs:
        b.box((x, y - 0.03, (z + top) / 2), (0.035, 0.025, top - z), spm)
        if typ != 'spets' or hs > w * 0.9:
            zz = z + hs * (0.62 if typ == 'rak' else 1.0)
            b.box((x, y - 0.03, zz), (w, 0.025, 0.035), spm)
    if bank:
        b.box((x, y - d / 2 - 0.03, z - k - 0.03), (w + 2 * k + 0.1, d + 0.06, 0.07), karm)
    return (x - w / 2 - k - 0.02, z - k - (0.07 if bank else 0.0), x + w / 2 + k + 0.02, top + k + 0.02)


def valv(b, x, w, hs, typ='rund', y=0.0, k=0.28, d=0.09, mats=('sten1', 'sten2'), n=9, ha=None, z0=0.0, jamb=True, jmats=None):
    """Bågstenar (valvstenar) runt en öppning och kvaderstenar längs sidorna. Returnerar hålet."""
    inn = [(x + px, pz) for px, pz in bage(w, hs, ha, typ, n, z0)][2:]
    ut = [(x + px, pz) for px, pz in bage(w + 2 * k, hs, None if ha is None else ha + k, typ, n, z0)][2:]
    mid = (len(inn) - 2) / 2
    for i in range(len(inn) - 1):
        poly = krymp([inn[i], ut[i], ut[i + 1], inn[i + 1]], 0.013)
        dd = d * (1.45 if (len(inn) - 1) % 2 and abs(i - mid) < 0.6 else 1.0)
        b.prisma(poly, y - dd, y, mats[i % len(mats)], skip='k')
    if jamb:
        jm = jmats or mats
        for sd in (-1, 1):
            zz, kk = z0, 0
            while zz < z0 + hs - 0.05:
                h = min(0.3, z0 + hs - zz)
                wj = k * (1.0 if kk % 2 else 1.45)
                xc = x + sd * (w / 2 + wj / 2)
                b.slab(xc, zz + h / 2, wj - 0.022, h - 0.022, d, jm[kk % len(jm)], 0.015, y)
                zz += h
                kk += 1
    top = max(p[1] for p in ut)
    return (x - w / 2 - k * 1.45, z0 - 0.01, x + w / 2 + k * 1.45, top + 0.02)


def dorr(b, x, z, w, hs, ha=None, typ='rund', y=0.0, plankor=('tra', 'tra2'), n=4, beslag=True, ring=True, n_arc=9):
    """Dörr av plankor med järnbeslag och ring, i öppningen från bage()."""
    inn = bage(w, hs, ha, typ, n_arc, 0.0)
    b.poly_xz([(x + px, z + pz) for px, pz in inn], y - 0.004, 'mork')
    for i in range(n):
        xa, xb = -w / 2 + w * i / n + 0.012, -w / 2 + w * (i + 1) / n - 0.012
        ta, tb = topp(inn, xa) - 0.01, topp(inn, xb) - 0.01
        b.hex([(x + xa, y - 0.035, z), (x + xb, y - 0.035, z), (x + xb, y, z), (x + xa, y, z),
               (x + xa, y - 0.035, z + ta), (x + xb, y - 0.035, z + tb), (x + xb, y, z + tb), (x + xa, y, z + ta)], plankor[i % len(plankor)], 'k')
    if beslag:
        for zz in (0.22, hs * 0.78):
            hb = halvbredd(inn, zz) - 0.03
            b.box((x, y - 0.045, z + zz), (2 * hb, 0.02, 0.06), 'jarn')
            for sx in (-1, 1):
                b.klot((x + sx * hb * 0.6, y - 0.055, z + zz), 0.018, 'jarn', n=6, ringar=3)
    if ring:
        with b.at((x + w * 0.22, y - 0.06, z + hs * 0.55), rx=90):
            b.torus((0, 0, 0), 0.06, 0.012, 'jarn', n=10, m=4)
        b.box((x + w * 0.22, y - 0.045, z + hs * 0.55 + 0.06), (0.06, 0.02, 0.06), 'jarn')


def lykta(b, x, y, z, s=1.0, glas='lykt'):
    b.box((x, y, z + 0.015 * s), (0.2 * s, 0.2 * s, 0.03 * s), 'jarn')
    for dx in (-1, 1):
        for dy in (-1, 1):
            b.box((x + dx * 0.085 * s, y + dy * 0.085 * s, z + 0.16 * s), (0.025 * s, 0.025 * s, 0.27 * s), 'jarn')
    b.box((x, y, z + 0.16 * s), (0.13 * s, 0.13 * s, 0.22 * s), glas)
    b.box((x, y, z + 0.305 * s), (0.22 * s, 0.22 * s, 0.03 * s), 'jarn')
    b.cyl((x, y, z + 0.32 * s), 0.17 * s, 0, 0.14 * s, 'jarn', n=4, a0=math.pi / 4, caps='b')
    b.klot((x, y, z + 0.48 * s), 0.03 * s, 'jarn', n=6, ringar=3)


def vagglykta(b, x, z, y=0.0, s=1.0):
    """Lykta på en arm ut från väggen y."""
    b.box((x, y - 0.04, z + 0.3 * s), (0.08 * s, 0.08, 0.18 * s), 'jarn')
    b.box((x, y - 0.2 * s, z + 0.36 * s), (0.04 * s, 0.34 * s, 0.04 * s), 'jarn')
    b.balk((x, z + 0.18 * s), (x, z + 0.36 * s), 0.02, 0.02, y - 0.05, 'jarn')
    lykta(b, x, y - 0.34 * s, z - 0.12 * s, 0.75 * s)


def sol(b, x, z, r, y=0.0, d=0.06, stralar=12, karna='sol'):
    """Gryningsborgens sol: guldskiva med strålar och en glödande kärna (på väggen y)."""
    with b.at((x, y, z), rx=90):
        b.cyl((0, 0, 0), r, r, d, 'guld', n=16)
        b.cyl((0, 0, d), r * 0.6, r * 0.6, 0.02, karna, n=12, caps='t')
    for i in range(stralar):
        a = TAU * i / stralar
        L = r * (1.75 if i % 2 == 0 else 1.45)
        bw = r * 0.2
        pts = [(-bw, r * 0.95), (bw, r * 0.95), (0, L)]
        rp = [(x + px * math.cos(a) + pz * math.sin(a), z - px * math.sin(a) + pz * math.cos(a)) for px, pz in pts]
        b.prisma(rp, y - d * 0.7, y, 'guld', skip='k')


def fana(b, x, z, w, L, y=0.0, tyg='tyg_rod', kant='guld', emblem=True, stang=True, d=0.03):
    """Hängande fana i planet y, överkanten på höjd z. Svalstjärt nedtill och solen i mitten."""
    pts = [(x - w / 2, z - L), (x, z - L + w * 0.35), (x + w / 2, z - L), (x + w / 2, z), (x - w / 2, z)]
    b.prisma(pts, y - d, y, tyg)
    for sx in (-1, 1):
        b.box((x + sx * (w / 2 - 0.03), y - d - 0.006, z - (L - 0.05) / 2), (0.05, 0.012, L - 0.05 - w * 0.05), kant)
    b.box((x, y - d - 0.006, z - 0.06), (w - 0.02, 0.012, 0.05), kant)
    if emblem:
        sol(b, x, z - L * 0.42, w * 0.17, y - d, 0.025, 8)
    if stang:
        with b.at((x - w / 2 - 0.08, y - d / 2, z + 0.03), ry=90):
            b.cyl((0, 0, 0), 0.025, 0.025, w + 0.16, 'tramork', n=6)
        for sx in (-1, 1):
            b.klot((x + sx * (w / 2 + 0.09), y - d / 2, z + 0.03), 0.04, 'guld', n=8, ringar=4)


def vimpel(b, x, y, z, L=0.7, tyg='tyg_rod'):
    """Stång med guldknopp och en vimpel som pekar åt +X."""
    b.cyl((x, y, z), 0.022, 0.018, 0.95, 'tramork', n=6)
    b.klot((x, y, z + 0.97), 0.05, 'guld', n=8, ringar=4)
    zt = z + 0.9
    b.prisma([(x, zt), (x, zt - 0.34), (x + L * 0.85, zt - 0.2), (x + L * 0.62, zt - 0.14), (x + L, zt - 0.05)], y - 0.01, y + 0.01, tyg)


def tunna(b, x, y, z=0.0, r=0.24, h=0.62, lock='tra2', topp_m=None, n=12):
    prof = [(r * 0.84, 0), (r * 0.95, h * 0.16), (r, h * 0.5), (r * 0.95, h * 0.84), (r * 0.84, h)]
    b.svarv((x, y, z), prof, 'tra', n=n, caps='b')
    b.cyl((x, y, z + h - 0.03), r * 0.8, r * 0.8, 0.001, topp_m or lock, n=n, caps='t')
    b.cyl((x, y, z + h - 0.035), r * 0.84, r * 0.8, 0.03, lock, n=n, caps='')
    for zz, rr in ((0.1, 0.9), (0.33, 0.985), (0.67, 0.985), (0.9, 0.9)):
        b.cyl((x, y, z + h * zz - 0.022), r * rr + 0.012, r * rr + 0.012, 0.044, 'jarn', n=n, caps='')


def lada(b, x, y, z=0.0, s=0.5, rz=0.0):
    with b.at((x, y, z), rz=rz):
        b.box((0, 0, s / 2), (s * 0.96, s * 0.96, s * 0.96), 'tra2')
        h = s / 2
        for a in (-1, 1):
            for c in (-1, 1):
                b.box((a * h, c * h, h), (0.05, 0.05, s), 'tramork')
                b.box((a * h, 0, h + c * h), (0.05, s, 0.05), 'tramork')
                b.box((0, a * h, h + c * h), (s, 0.05, 0.05), 'tramork')
        b.balk((-h + 0.04, 0.04), (h - 0.04, s - 0.04), 0.05, 0.02, -h, 'tra')
        with b.at(rz=90):
            b.balk((-h + 0.04, s - 0.04), (h - 0.04, 0.04), 0.05, 0.02, -h, 'tra')


def hobal(b, x, y, z=0.0, rz=0.0, s=1.0):
    with b.at((x, y, z), rz=rz, sk=(s, s, s)):
        b.box((0, 0, 0.17), (0.6, 0.38, 0.32), 'halm', fas=0.09)
        b.box((0, 0, 0.012), (0.5, 0.3, 0.025), 'halm2')
        for xx in (-0.16, 0.16):
            b.box((xx, 0, 0.17), (0.025, 0.392, 0.33), 'rep', fas=0.008)
        for i in range(7):
            xx = -0.27 + i * 0.09
            with b.at((xx, -0.2 + 0.4 * (i % 2), 0.31), rx=-30 + 60 * (i % 2), ry=(i - 3) * 12):
                b.cyl((0, 0, 0), 0.026, 0.0, 0.08, 'halm2' if i % 3 else 'halm', n=3)


def blomma(b, x, y, z, rnd, n=6, r=0.16):
    for i in range(n):
        a = TAU * i / n + rnd.uniform(-0.3, 0.3)
        rr = r * rnd.uniform(0.3, 1.0)
        b.klot((x + math.cos(a) * rr, y + math.sin(a) * rr, z + rnd.uniform(0.02, 0.06)), rnd.uniform(0.06, 0.09), rnd.choice(['lov1', 'lov2']), n=6, ringar=3, sk=(1.15, 1.15, 0.8))
    for i in range(n + 2):
        a = TAU * i / (n + 2) + rnd.uniform(-0.4, 0.4)
        rr = r * rnd.uniform(0.2, 0.95)
        b.klot((x + math.cos(a) * rr, y + math.sin(a) * rr, z + 0.08 + rnd.uniform(0, 0.05)), 0.042, rnd.choice(['blom_rod', 'blom_gul', 'blom_vit', 'blom_lila']), n=6, ringar=3, sk=(1, 1, 0.55))


def blomlada(b, x, y, z, w=0.7, rz=0.0):
    with b.at((x, y, z), rz=rz):
        b.box((0, 0, 0.09), (w, 0.2, 0.18), 'tra', fas=0.0)
        for sx in (-1, 1):
            b.box((sx * (w / 2 - 0.02), -0.105, 0.09), (0.04, 0.02, 0.18), 'tramork')
        b.box((0, -0.105, 0.16), (w, 0.02, 0.03), 'tramork')
        b.box((0, 0, 0.17), (w - 0.06, 0.15, 0.02), 'jord')
        k = max(2, round(w / 0.22))
        for i in range(k):
            blomma(b, -w / 2 + (i + 0.5) * w / k, 0, 0.17, b.rnd, n=4, r=0.09)


def svard(b, x, y, z, L=0.75, rz=0.0, ry=0.0, rx=0.0):
    with b.at((x, y, z), rz=rz, ry=ry, rx=rx):
        b.prisma([(-0.03, 0.12), (0.03, 0.12), (0.03, L - 0.08), (0, L), (-0.03, L - 0.08)], -0.008, 0.008, 'jarn')
        b.box((0, 0, 0.12), (0.18, 0.04, 0.03), 'guld')
        b.cyl((0, 0, 0.0), 0.016, 0.016, 0.11, 'lader', n=6)
        b.klot((0, 0, -0.01), 0.025, 'guld', n=6, ringar=3)


def spjut(b, x, y, z, L=1.5, rz=0.0, ry=0.0, rx=0.0):
    with b.at((x, y, z), rz=rz, ry=ry, rx=rx):
        b.cyl((0, 0, 0), 0.018, 0.016, L, 'tra2', n=6)
        b.prisma([(-0.035, L), (0.035, L), (0, L + 0.2)], -0.008, 0.008, 'jarn')
        b.box((0, 0, L - 0.01), (0.05, 0.03, 0.04), 'jarn')


def skold(b, x, y, z, r=0.22, tyg='tyg_bla', rz=0.0, rx=90.0):
    with b.at((x, y, z), rz=rz, rx=rx):
        b.cyl((0, 0, 0), r, r, 0.03, 'jarn', n=14)
        b.cyl((0, 0, 0.03), r * 0.86, r * 0.86, 0.012, tyg, n=14, caps='t')
        b.klot((0, 0, 0.045), r * 0.24, 'guld', n=8, ringar=3, lat0=0)


# ---------------- delarna
def port():
    """Porthuset bakom gården: huvudbyggnad med port och fällgaller, två runda torn, blått tak och takryttare."""
    b = B('m_borg_port', 11)
    W, D, H = 5.2, 3.0, 6.0
    x0, x1, yf, yb = -W / 2, W / 2, -D / 2, D / 2
    SM, SO = ['sten1', 'sten2', 'sten3'], ['sockel', 'sockel2']
    b.box2(x0, yf, 0, x1, yb, H, 'fog', skip='b')
    # porten
    gw, gs = 1.7, 1.5
    g_in = bage(gw, gs, typ='rund', n=9)
    b.poly_xz(g_in, yf - 0.004, 'mork')
    hal_port = valv(b, 0, gw, gs, 'rund', yf, k=0.3, d=0.1, mats=['sten1', 'sten2'], n=9, jmats=['sten1', 'sten3'])
    for i in range(7):
        xx = -0.72 + i * 0.24
        zt = topp(g_in, xx) - 0.02
        b.box2(xx - 0.022, yf - 0.05, 0.85, xx + 0.022, yf - 0.012, zt, 'jarn')
        b.cyl((xx, yf - 0.031, 0.7), 0.0, 0.03, 0.15, 'jarn', n=4, caps='t')
    for zz in (1.05, 1.45, 1.85, 2.15):
        hb = halvbredd(g_in, zz) - 0.01
        b.box((0, yf - 0.06, zz), (2 * hb, 0.03, 0.05), 'jarn')
    b.box2(-1.0, yf - 0.55, 0, 1.0, yf, 0.035, 'sten3')
    # fönster högt upp och sockel/listverk
    hal = [hal_port]
    for xx in (-1.5, 0, 1.5):
        hal.append(fonster(b, xx, 4.95, 0.34, 0.26, 0.28, 'spets', yf, glas='ljus' if xx == 0 else 'glas'))
    b.stenvagg(x0, x1, 0, 0.5, SO, bh=0.5, bw=(0.6, 1.0), d=0.09, hal=[hal_port], y=yf)
    b.stenvagg(x0, x1, 0.5, H - 0.3, SM, bh=0.36, bw=(0.55, 0.95), hal=hal, y=yf)
    for a, c in ((x0 - 0.04, hal_port[0]), (hal_port[2], x1 + 0.04)):
        b.box2(a, yf - 0.12, 0.5, c, yf, 0.6, 'sten1')
    b.box2(x0 - 0.04, yf - 0.12, 4.55, x1 + 0.04, yf, 4.68, 'sten1')
    sol(b, 0, 3.45, 0.42, yf - 0.06, 0.07)
    b.ram([(math.cos(TAU * i / 20) * 0.95, 3.45 + math.sin(TAU * i / 20) * 0.95) for i in range(20)],
          [(math.cos(TAU * i / 20) * 0.82, 3.45 + math.sin(TAU * i / 20) * 0.82) for i in range(20)], yf - 0.08, yf, 'sten1')
    for sx in (-1, 1):
        fana(b, sx * 1.5, 4.4, 0.6, 2.0, yf - 0.06, 'tyg_rod')
        vagglykta(b, sx * 1.42, 1.55, yf - 0.05, 1.0)
    # krenelering: konsoler, bröstvärn och tinnar runt tre sidor
    for i in range(14):
        xx = x0 + 0.2 + i * (W - 0.4) / 13
        b.hex([(xx - 0.09, yf - 0.06, H - 0.3), (xx + 0.09, yf - 0.06, H - 0.3), (xx + 0.09, yf, H - 0.3), (xx - 0.09, yf, H - 0.3),
               (xx - 0.09, yf - 0.26, H), (xx + 0.09, yf - 0.26, H), (xx + 0.09, yf, H), (xx - 0.09, yf, H)], 'sten2', 'k')
    b.box2(x0 - 0.26, yf - 0.26, H, x1 + 0.26, yb + 0.26, H + 0.4, 'sten2', skip='')
    b.box2(x0 - 0.26, yf - 0.27, H + 0.02, x1 + 0.26, yf - 0.2, H + 0.12, 'sten1')
    nm = 9
    for i in range(nm):
        xx = x0 - 0.1 + i * (W + 0.2) / (nm - 1)
        b.box((xx, yf - 0.14, H + 0.62), (0.36, 0.26, 0.44), 'sten1', fas=0.04)
    for sx in (-1, 1):
        for j in range(5):
            yy = yf + 0.1 + j * (D - 0.2) / 4
            b.box((sx * (W / 2 + 0.13), yy, H + 0.62), (0.26, 0.36, 0.44), 'sten1', fas=0.04)
    # sidor och baksida
    for loc, rz, (a, c) in (((x1, 0, 0), 90, (yf, yb)), ((x0, 0, 0), -90, (-yb, -yf)), ((0, yb, 0), 180, (x0, x1))):
        with b.at(loc, rz=rz):
            hl = []
            if rz == 180:
                for xx in (-1.3, 1.3):
                    hl.append(fonster(b, xx, 3.6, 0.32, 0.4, 0.26, 'spets', 0, glas='glas'))
            b.stenvagg(a, c, 0, 0.5, SO, bh=0.5, bw=(0.9, 1.4), d=0.08)
            b.stenvagg(a, c, 0.5, H, SM, bh=0.55, bw=(0.8, 1.3), hal=hl)
    # taket bakom bröstvärnet
    ze, zr = H + 0.15, H + 1.75
    b.sadeltak(-2.35, 2.35, yf + 0.3, yb - 0.3, ze, zr, ['bla1', 'bla2', 'bla3'], ov=0.05, ovx=0.0, nock='blanock', tw=0.46, rh=0.34)
    for sx, rz in ((-1, -90), (1, 90)):
        with b.at((sx * 2.35, 0, 0), rz=rz):
            b.prisma([(-(D / 2 - 0.3), ze), (D / 2 - 0.3, ze), (0, zr)], -0.05, 0.1, 'sten2')
    for sx in (-1, 1):  # takkupor
        xc, yd = sx * 1.35, yf + 0.75
        b.box2(xc - 0.32, yd, ze, xc + 0.32, yd + 0.9, ze + 0.95, 'puts', skip='b')
        fonster(b, xc, ze + 0.38, 0.3, 0.32, None, 'rund', yd, glas='ljus', karm='tra2', k=0.05, d=0.05, bank=False, n=6)
        b.sadeltak_y(xc - 0.32, xc + 0.32, yd, yd + 0.9, ze + 0.95, ze + 1.35, ['bla1', 'bla2'], ov=0.08, ovx=0.08, nock='blanock', tw=0.22, rh=0.2)
        with b.at((xc, yd, 0)):
            b.prisma([(-0.32, ze + 0.95), (0.32, ze + 0.95), (0, ze + 1.35)], -0.01, 0.4, 'puts')
    # takryttaren
    b.box2(-0.32, -0.32, zr - 0.35, 0.32, 0.32, zr + 0.5, 'sten1', skip='b')
    b.box2(-0.36, -0.36, zr + 0.5, 0.36, 0.36, zr + 0.58, 'sten2', skip='b')
    for rz in (0, 90, 180, 270):
        with b.at(rz=rz):
            b.poly_xz([(px, pz) for px, pz in bage(0.24, 0.22, None, 'rund', 6, zr + 0.06)], -0.325, 'mork')
    b.kontak((0, 0, zr + 0.58), 0.42, 1.0, ['bla1', 'bla2', 'bla3'], rows=4, tw=0.3)
    b.klot((0, 0, zr + 1.62), 0.08, 'guld', n=8, ringar=4)
    b.cyl((0, 0, zr + 1.68), 0.03, 0.0, 0.3, 'guld', n=6)
    # tornen
    for sx in (-1, 1):
        c = (sx * 3.0, yf + 0.35)
        r, ht = 1.15, 6.6
        with b.at((c[0], c[1], 0)):
            b.cyl((0, 0, 0), r, r, ht, 'fog', n=16, caps='')
            hl = [(0.0, 0.17, 4.6, 5.6), (R(-70) * sx, 0.06, 2.1, 2.8), (R(70) * sx, 0.06, 2.1, 2.8)]
            b.ringstenar(r, 0, 0.55, 8, SO, bh=0.55, d=0.08)
            b.ringstenar(r, 0.55, ht, 8, SM, bh=0.68, hal=hl)
            b.cyl((0, 0, 0.55), r + 0.08, r + 0.08, 0.1, 'sten1', n=16)
            b.cyl((0, 0, 4.2), r + 0.06, r + 0.06, 0.1, 'sten1', n=16)
            with b.at(rz=0):
                fonster(b, 0, 4.7, 0.36, 0.42, 0.3, 'spets', -r, glas='ljus')
            for a in (-70 * sx, 70 * sx):
                with b.at(rz=a):
                    fonster(b, 0, 2.15, 0.08, 0.55, None, 'rak', -r, glas='mork', k=0.07, sprojs=False, bank=False)
            for i in range(14):
                a = TAU * i / 14
                g = 0.09
                b.hex([b.P((0, 0), r + 0.05, a - g, ht), b.P((0, 0), r + 0.05, a + g, ht), b.P((0, 0), r - 0.05, a + g, ht), b.P((0, 0), r - 0.05, a - g, ht),
                       b.P((0, 0), r + 0.25, a - g, ht + 0.3), b.P((0, 0), r + 0.25, a + g, ht + 0.3), b.P((0, 0), r - 0.05, a + g, ht + 0.3), b.P((0, 0), r - 0.05, a - g, ht + 0.3)], 'sten2', 'k')
            b.cyl((0, 0, ht + 0.3), r + 0.26, r + 0.26, 0.4, 'sten2', n=18)
            b.cyl((0, 0, ht + 0.32), r + 0.27, r + 0.27, 0.08, 'sten1', n=18, caps='')
            for i in range(8):
                a = TAU * (i + 0.5) / 8
                b.ringblock(r - 0.05, r + 0.26, a - 0.2, a + 0.2, ht + 0.7, ht + 1.12, 'sten1', 0.03)
            b.kontak((0, 0, ht + 0.6), r + 0.1, 2.25, ['rod1', 'rod2', 'rod3'], rows=6, tw=0.42)
            zt = ht + 0.6 + 2.25
            b.klot((0, 0, zt + 0.06), 0.1, 'guld', n=8, ringar=4)
            vimpel(b, 0, 0, zt + 0.1, 0.8, 'tyg_bla' if sx < 0 else 'tyg_rod')
    return b


def mur(variant=''):
    """Ringmurens raka del, 2 m lång (x -1..1), med sockel, stenblock på båda sidor, gesims, bröstvärn och två tinnar.
    _b: stöttepelare med fackla och murgröna. _c: hängande fana."""
    b = B('m_borg_mur' + variant, {'': 7, '_b': 8, '_c': 9}[variant])
    T, H = 0.9, 2.6
    x0, x1, yf, yb = -1.0, 1.0, -T / 2, T / 2
    SM = ['sten1', 'sten2', 'sten3']
    b.box2(x0, yf, 0, x1, yb, H, 'fog', skip='blr')
    b.stenvagg(x0, x1, 0, 0.45, ['sockel', 'sockel2'], bh=0.45, bw=(0.55, 0.95), d=0.08, y=yf)
    b.stenvagg(x0, x1, 0.45, H - 0.14, SM, bh=0.31, bw=(0.38, 0.72), y=yf)
    b.box2(x0, yf - 0.11, H - 0.14, x1, yf + 0.2, H, 'sten1', skip='lr')
    for i in range(4):
        xx = x0 + 0.25 + i * 0.5
        b.hex([(xx - 0.07, yf - 0.03, H - 0.34), (xx + 0.07, yf - 0.03, H - 0.34), (xx + 0.07, yf, H - 0.34), (xx - 0.07, yf, H - 0.34),
               (xx - 0.07, yf - 0.1, H - 0.14), (xx + 0.07, yf - 0.1, H - 0.14), (xx + 0.07, yf, H - 0.14), (xx - 0.07, yf, H - 0.14)], 'sten2', 'k')
    b.box2(x0, yf + 0.2, H - 0.04, x1, yb - 0.3, H + 0.02, 'sten3', skip='blr')
    b.box2(x0, yb - 0.3, H - 0.1, x1, yb, H + 0.42, 'sten2', skip='blr')
    for xx in (-0.5, 0.5):
        b.box((xx, yb - 0.15, H + 0.68), (0.62, 0.3, 0.52), 'sten1', fas=0.04)
        b.slab(xx, H + 0.62, 0.07, 0.26, 0.01, 'mork', 0, yb - 0.3)
    with b.at((0, yb, 0), rz=180):
        b.stenvagg(x0, x1, 0, 0.45, ['sockel', 'sockel2'], bh=0.45, bw=(0.6, 1.0), d=0.08)
        b.stenvagg(x0, x1, 0.45, H + 0.42, SM, bh=0.36, bw=(0.5, 0.9))
    if variant == '_b':
        b.hex([(-0.24, yf - 0.42, 0), (0.24, yf - 0.42, 0), (0.24, yf, 0), (-0.24, yf, 0),
               (-0.24, yf - 0.42, 1.05), (0.24, yf - 0.42, 1.05), (0.24, yf, 1.35), (-0.24, yf, 1.35)], 'sten2', 'k')
        b.hex([(-0.2, yf - 0.26, 1.0), (0.2, yf - 0.26, 1.0), (0.2, yf, 1.0), (-0.2, yf, 1.0),
               (-0.2, yf - 0.26, 2.0), (0.2, yf - 0.26, 2.0), (0.2, yf, 2.3), (-0.2, yf, 2.3)], 'sten1', 'kb')
        b.cyl((0, yf - 0.34, 1.5), 0.02, 0.02, 0.22, 'jarn', n=5)
        b.box((0, yf - 0.28, 1.55), (0.04, 0.14, 0.04), 'jarn')
        b.cyl((0, yf - 0.34, 1.68), 0.05, 0.08, 0.1, 'jarn', n=8)
        b.klot((0, yf - 0.34, 1.86), 0.075, 'eld', n=7, ringar=4, sk=(1, 1, 1.6))
        rnd = b.rnd
        for i in range(16):
            xx, zz = rnd.uniform(-0.95, -0.35), rnd.uniform(0.3, 2.3) * (1 - 0.0)
            zz = min(zz, 2.35 - abs(xx + 0.65) * 1.2)
            b.klot((xx, yf - 0.06, zz), rnd.uniform(0.12, 0.2), rnd.choice(['lov1', 'lov2']), n=6, ringar=3, sk=(1, 0.38, 0.9))
        for i in range(3):
            xa = -0.8 + i * 0.18
            b.balk((xa, 0.2), (xa + 0.1, 1.6), 0.025, 0.04, yf, 'lov2')
    if variant == '_c':
        fana(b, 0.0, H - 0.2, 0.72, 1.6, yf - 0.11, 'tyg_bla', stang=True)
        for sx in (-1, 1):
            b.box((sx * 0.5, yf - 0.16, H - 0.1), (0.05, 0.1, 0.05), 'jarn')
    return b


def torn(tak='rod'):
    """Hörntorn: rund stenkropp, konsoler, krenelering och spetsigt tak med pannor, guldknopp och vimpel."""
    b = B('m_borg_torn' + ('' if tak == 'rod' else '_bla'), 21 if tak == 'rod' else 22)
    r, ht = 1.15, 4.3
    TM = ['rod1', 'rod2', 'rod3'] if tak == 'rod' else ['bla1', 'bla2', 'bla3']
    b.cyl((0, 0, 0), r, r, ht, 'fog', n=16, caps='')
    hl = [(0.0, 0.17, 2.55, 3.55), (R(-80), 0.06, 1.0, 1.7), (R(80), 0.06, 1.0, 1.7), (math.pi, 0.06, 1.6, 2.3)]
    b.cyl((0, 0, 0), r + 0.1, r + 0.04, 0.5, 'sockel', n=16, caps='t')
    b.ringstenar(r, 0.5, ht, 10, ['sten1', 'sten2', 'sten3'], bh=0.42, hal=hl)
    b.cyl((0, 0, 0.5), r + 0.11, r + 0.11, 0.08, 'sten1', n=16, caps='t')
    fonster(b, 0, 2.65, 0.34, 0.4, 0.28, 'spets', -r, glas='ljus')
    for a in (-80, 80, 180):
        with b.at(rz=a):
            fonster(b, 0, 1.05 if abs(a) < 100 else 1.65, 0.08, 0.5, None, 'rak', -r, glas='mork', k=0.07, sprojs=False, bank=False)
    for i in range(12):
        a = TAU * i / 12
        g = 0.1
        b.hex([b.P((0, 0), r + 0.05, a - g, ht), b.P((0, 0), r + 0.05, a + g, ht), b.P((0, 0), r - 0.05, a + g, ht), b.P((0, 0), r - 0.05, a - g, ht),
               b.P((0, 0), r + 0.24, a - g, ht + 0.28), b.P((0, 0), r + 0.24, a + g, ht + 0.28), b.P((0, 0), r - 0.05, a + g, ht + 0.28), b.P((0, 0), r - 0.05, a - g, ht + 0.28)], 'sten2', 'k')
    b.cyl((0, 0, ht + 0.28), r + 0.25, r + 0.25, 0.38, 'sten2', n=18)
    b.cyl((0, 0, ht + 0.3), r + 0.26, r + 0.26, 0.08, 'sten1', n=18, caps='')
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        b.ringblock(r - 0.05, r + 0.25, a - 0.21, a + 0.21, ht + 0.66, ht + 1.06, 'sten1', 0.03)
    b.kontak((0, 0, ht + 0.55), r + 0.08, 2.2, TM, rows=6, tw=0.42)
    zt = ht + 0.55 + 2.2
    b.klot((0, 0, zt + 0.06), 0.1, 'guld', n=8, ringar=4)
    vimpel(b, 0, 0, zt + 0.1, 0.75, 'tyg_bla' if tak == 'rod' else 'tyg_rod')
    return b


def skattkammare():
    """Skattkammaren: vit kvadersten på en sockel, kolonner med fronton, guldkupol med lanternin, kistor och guld."""
    b = B('m_borg_treasury', 31)
    x0, x1, yf, yb, z0, H = -1.3, 1.3, -0.95, 1.15, 0.3, 2.45
    VM = ['vit1', 'vit2', 'vit3']
    b.box2(-1.55, -1.85, 0, 1.55, 1.38, z0, 'sockel', fas=0.04)
    for i, (yy, zz) in enumerate(((-2.12, 0.2), (-2.38, 0.1))):
        b.box2(-0.8 - 0.06 * i, yy, 0, 0.8 + 0.06 * i, yy + 0.3, zz, ['sten2', 'sten3'][i], fas=0.025)
    b.box2(x0, yf, z0, x1, yb, H, 'vitfog', skip='b')
    dw, dhs = 0.8, 0.95
    hal_d = valv(b, 0, dw, dhs, 'rund', yf, k=0.22, d=0.08, mats=['vit1', 'vit2'], n=9, z0=z0)
    dorr(b, 0, z0, dw, dhs, None, 'rund', yf, plankor=('tramork', 'tra2'), n=4)
    b.box((0, yf - 0.07, z0 + 0.62), (0.16, 0.02, 0.2), 'guld')
    b.stenvagg(x0, x1, z0, H - 0.1, VM, bh=0.3, bw=(0.5, 0.85), hal=[hal_d], y=yf, d=0.045)
    for loc, rz, (a, c) in (((x1, 0, 0), 90, (yf, yb)), ((x0, 0, 0), -90, (-yb, -yf)), ((0, yb, 0), 180, (x0, x1))):
        with b.at(loc, rz=rz):
            hl = []
            if rz != 180:
                xm = (a + c) / 2
                hl.append(fonster(b, xm, 1.15, 0.36, 0.5, None, 'rund', 0, glas='glas', karm='vit1', sprojs=False, n=6))
                for i in range(3):
                    b.box((xm - 0.11 + i * 0.11, -0.04, 1.47), (0.025, 0.025, 0.62), 'jarn')
            b.stenvagg(a, c, z0, H - 0.1, VM, bh=0.3, bw=(0.5, 0.85), hal=hl, d=0.045)
    for cx in (x0, x1):  # hörnkedjor
        for cy in (yf, yb):
            sx, sy = (1 if cx > 0 else -1), (1 if cy > 0 else -1)
            zz, k = z0, 0
            while zz < H - 0.12:
                h = min(0.3, H - 0.1 - zz)
                lx, ly = (0.42, 0.24) if k % 2 == 0 else (0.24, 0.42)
                b.box2(min(cx - sx * lx, cx + sx * 0.07), min(cy - sy * ly, cy + sy * 0.07), zz + 0.012,
                       max(cx - sx * lx, cx + sx * 0.07), max(cy - sy * ly, cy + sy * 0.07), zz + h - 0.012, 'vit1')
                zz += h
                k += 1
    # pelargången
    for xx in (-1.12, -0.6, 0.6, 1.12):
        yy = yf - 0.62
        b.box((xx, yy, z0 + 0.06), (0.3, 0.3, 0.12), 'vit2')
        b.svarv((xx, yy, z0 + 0.12), [(0.12, 0), (0.12, 0.04), (0.1, 0.08), (0.095, 1.55), (0.11, 1.6), (0.14, 1.66)], 'vit1', n=12, caps='t')
        b.box((xx, yy, z0 + 1.83), (0.32, 0.32, 0.1), 'vit2')
    zb = z0 + 1.88
    b.box2(-1.42, yf - 0.82, zb, 1.42, yf + 0.02, zb + 0.26, 'vit2')
    b.box2(-1.47, yf - 0.87, zb + 0.26, 1.47, yf + 0.02, zb + 0.34, 'vit1')
    for i in range(12):
        xx = -1.35 + i * 2.7 / 11
        b.box((xx, yf - 0.85, zb + 0.2), (0.06, 0.04, 0.06), 'vit3')
    zp = zb + 0.34
    b.prisma([(-1.4, zp), (1.4, zp), (0, zp + 0.62)], yf - 0.8, yf + 0.1, 'vit2')
    for sx in (-1, 1):
        b.balk((sx * 1.5, zp - 0.02), (0, zp + 0.7), 0.1, 0.1, yf - 0.8, 'vit1')
    with b.at((0, yf - 0.82, zp + 0.24), rx=90):
        b.cyl((0, 0, 0), 0.2, 0.2, 0.05, 'guld', n=16)
        b.cyl((0, 0, 0.05), 0.13, 0.13, 0.02, 'brons', n=12, caps='t')
    b.box2(-1.32, yf - 0.8, zb + 0.34, 1.32, yf, zb + 0.36, 'vit3')
    # taket: list, tambur, kupol med ribbor, lanternin
    b.box2(x0 - 0.1, yf - 0.1, H - 0.1, x1 + 0.1, yb + 0.1, H + 0.02, 'vit1')
    b.box2(x0 - 0.02, yf - 0.02, H + 0.02, x1 + 0.02, yb + 0.02, H + 0.12, 'vit2')
    cz = (yf + yb) / 2 + 0.05
    b.cyl((0, cz, H + 0.12), 0.84, 0.84, 0.42, 'vit2', n=20, caps='')
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        with b.at((0, cz, 0), rz=math.degrees(a)):
            b.ram([(math.cos(TAU * j / 8) * 0.1, H + 0.33 + math.sin(TAU * j / 8) * 0.1) for j in range(8)],
                  [(math.cos(TAU * j / 8) * 0.065, H + 0.33 + math.sin(TAU * j / 8) * 0.065) for j in range(8)], -0.88, -0.83, 'guld')
            b.poly_xz([(math.cos(TAU * j / 8) * 0.065, H + 0.33 + math.sin(TAU * j / 8) * 0.065) for j in range(8)], -0.845, 'ljus')
    b.cyl((0, cz, H + 0.54), 0.92, 0.92, 0.08, 'vit1', n=20)
    zk = H + 0.62
    b.klot((0, cz, zk), 0.86, 'guld', n=20, ringar=7, lat0=0, lat1=90, caps=False)
    for i in range(10):
        a0 = TAU * i / 10
        for k in range(6):
            l0, l1 = R(90 * k / 6.6), R(90 * (k + 1) / 6.6)
            g = 0.03
            Pd =lambda rr, a, la: (rr * math.cos(la) * math.sin(a), cz - rr * math.cos(la) * math.cos(a), zk + rr * math.sin(la))
            b.hex([Pd(0.905, a0 - g, l0), Pd(0.905, a0 + g, l0), Pd(0.85, a0 + g, l0), Pd(0.85, a0 - g, l0),
                   Pd(0.905, a0 - g, l1), Pd(0.905, a0 + g, l1), Pd(0.85, a0 + g, l1), Pd(0.85, a0 - g, l1)], 'brons', 'k')
    zl = zk + 0.84
    b.cyl((0, cz, zl), 0.26, 0.26, 0.05, 'vit1', n=12)
    for i in range(6):
        a = TAU * i / 6
        b.cyl((0.19 * math.sin(a), cz - 0.19 * math.cos(a), zl + 0.05), 0.028, 0.028, 0.3, 'vit1', n=6, caps='')
    b.cyl((0, cz, zl + 0.05), 0.13, 0.13, 0.28, 'sol', n=8, caps='')
    b.cyl((0, cz, zl + 0.35), 0.27, 0.27, 0.05, 'vit1', n=12)
    b.klot((0, cz, zl + 0.4), 0.22, 'guld', n=12, ringar=4, lat0=0, caps=False)
    b.svarv((0, cz, zl + 0.6), [(0.05, 0), (0.07, 0.07), (0.02, 0.14), (0.0, 0.42)], 'guld', n=8, caps='b')
    # kistor, säckar och guld framför
    with b.at((1.2, -2.05, 0), rz=-25):
        b.box((0, 0, 0.17), (0.6, 0.38, 0.34), 'tramork')
        for xx in (-0.22, 0.22):
            b.box((xx, 0, 0.17), (0.06, 0.4, 0.36), 'guld')
        b.box((0, -0.2, 0.26), (0.1, 0.02, 0.12), 'guld')
        with b.at((0, 0.19, 0.34), rx=-65):
            with b.at(rz=90):
                b.prisma([(-0.19, 0), (0.19, 0), (0.15, 0.1), (0.0, 0.13), (-0.15, 0.1)], -0.3, 0.3, 'tramork')
        b.klot((0, 0, 0.3), 0.27, 'guld', n=10, ringar=4, lat0=0, sk=(1, 0.62, 0.45), caps=True)
    rnd = b.rnd
    for i in range(16):
        a = rnd.uniform(0, TAU)
        rr = rnd.uniform(0.0, 0.32)
        with b.at((0.6 + math.cos(a) * rr, -2.2 + math.sin(a) * rr * 0.6, 0.012 + 0.016 * (i % 3)), rx=rnd.uniform(-10, 10)):
            b.cyl((0, 0, 0), 0.05, 0.05, 0.014, 'guld', n=8)
    b.klot((0.55, -2.18, 0.0), 0.16, 'guld', n=10, ringar=3, lat0=0, sk=(1.2, 0.9, 0.6))
    for xx, yy in ((-1.15, -2.0), (-1.4, -1.75)):
        b.klot((xx, yy, 0.16), 0.17, 'sack', n=10, ringar=5, sk=(1, 1, 1.1))
        b.cyl((xx, yy, 0.33), 0.05, 0.03, 0.06, 'rep', n=6)
        b.cyl((xx, yy, 0.38), 0.07, 0.08, 0.05, 'sack', n=6)
    with b.at((-0.95, -2.2, 0), rz=15):
        b.box((0, 0, 0.13), (0.42, 0.3, 0.26), 'tra2')
        b.box((0, 0, 0.27), (0.44, 0.32, 0.04), 'tramork')
        b.box((0, 0, 0.14), (0.44, 0.32, 0.04), 'guld')
    for sx in (-1, 1):
        lykta(b, sx * 0.92, -2.0, 0.3, 0.9)
        b.cyl((sx * 0.92, -2.0, 0.0), 0.05, 0.04, 0.3, 'jarn', n=6)
    return b


def smedja():
    """Smedjan: stenbotten, korsvirke, rött tak, stor skorsten med ässja (glöder), städ, tunna, slipsten och ved."""
    b = B('m_borg_forge', 41)
    x0, x1, yf, yb = -1.45, 0.95, -0.55, 1.1
    zs, ze = 1.4, 2.45
    SO = ['sockel', 'sockel2', 'sten3']
    b.box2(x0, yf, 0, x1, yb, zs, 'fog', skip='b')
    b.box2(x0 - 0.07, yf - 0.07, zs, x1 + 0.07, yb + 0.07, ze, 'puts', skip='')
    b.box2(x0 - 0.1, yf - 0.1, zs - 0.06, x1 + 0.1, yb + 0.1, zs + 0.02, 'tramork')
    dx, dh = -0.5, 1.22
    hal_d = (dx - 0.42, 0, dx + 0.42, dh + 0.12)
    b.poly_xz([(dx - 0.33, 0), (dx + 0.33, 0), (dx + 0.33, dh), (dx - 0.33, dh)], yf - 0.004, 'glod')
    with b.at((dx - 0.33, yf, 0), rz=-70):
        b.hex([(0, -0.03, 0), (0.3, -0.03, 0), (0.3, 0.0, 0), (0, 0.0, 0), (0, -0.03, dh - 0.02), (0.3, -0.03, dh - 0.02), (0.3, 0.0, dh - 0.02), (0, 0.0, dh - 0.02)], 'tra2', 'k')
        b.box((0.15, -0.04, 0.3), (0.26, 0.02, 0.05), 'jarn')
        b.box((0.15, -0.04, dh - 0.3), (0.26, 0.02, 0.05), 'jarn')
    with b.at((dx + 0.33, yf, 0), rz=180 + 70):
        b.hex([(0, -0.03, 0), (0.3, -0.03, 0), (0.3, 0.0, 0), (0, 0.0, 0), (0, -0.03, dh - 0.02), (0.3, -0.03, dh - 0.02), (0.3, 0.0, dh - 0.02), (0, 0.0, dh - 0.02)], 'tra', '')
    b.balk((dx - 0.42, dh + 0.06), (dx + 0.42, dh + 0.06), 0.12, 0.08, yf, 'tramork')
    for sx in (-1, 1):
        b.balk((dx + sx * 0.38, 0), (dx + sx * 0.38, dh), 0.08, 0.07, yf, 'tramork')
    # litet skärmtak över dörren på konsoler
    b.pulpettak(dx - 0.45, dx + 0.45, yf - 0.55, yf - 0.07, zs + 0.08, zs + 0.3, ['rod1', 'rod2', 'rod3'], ovx=0.03, tw=0.12, rh=0.1, t=0.022)
    for sx in (-1, 1):
        with b.at((dx + sx * 0.4, yf, 0), rz=90):
            b.balk((-0.02, zs - 0.3), (-0.45, zs + 0.1), 0.06, 0.035, 0.03, 'tra')
    b.stenvagg(x0, x1, 0, zs - 0.06, SO, bh=0.26, bw=(0.28, 0.55), d=0.06, hal=[hal_d], y=yf)
    for loc, rz, (a, c) in (((x1, 0, 0), 90, (yf, yb)), ((x0, 0, 0), -90, (-yb, -yf)), ((0, yb, 0), 180, (x0, x1))):
        with b.at(loc, rz=rz):
            b.stenvagg(a, c, 0, zs - 0.06, SO, bh=0.27, bw=(0.3, 0.6), d=0.06)
    # korsvirke på övervåningen (fram, sidor, bak)
    def korsvirke(a, c, yv, fonst):
        bw, d = 0.1, 0.045
        b.balk((a, zs + 0.05), (c, zs + 0.05), bw, d, yv, 'tramork')
        b.balk((a, ze - 0.05), (c, ze - 0.05), bw, d, yv, 'tramork')
        n = max(2, round((c - a) / 0.62))
        xs = [a + 0.05 + (c - a - 0.1) * i / n for i in range(n + 1)]
        for xx in xs:
            b.balk((xx, zs), (xx, ze), bw, d, yv, 'tramork')
        for i in range(n):
            xa, xb = xs[i], xs[i + 1]
            xm = (xa + xb) / 2
            if any(fx0 < xb and fx1 > xa for fx0, fx1 in fonst):
                continue
            if i % 2 == 0:
                b.balk((xa, zs + 0.08), (xb, ze - 0.08), 0.08, d * 0.8, yv, 'tramork')
                b.balk((xb, zs + 0.08), (xa, ze - 0.08), 0.08, d * 0.6, yv, 'tramork')
            else:
                b.balk((xa, zs + 0.5), (xm, zs + 0.08), 0.08, d * 0.8, yv, 'tramork')
                b.balk((xb, zs + 0.5), (xm, zs + 0.08), 0.08, d * 0.8, yv, 'tramork')
    yv = yf - 0.07
    fw = []
    for xx in (-0.95, 0.35):
        fonster(b, xx, zs + 0.3, 0.34, 0.42, None, 'rak', yv, glas='ljus', karm='tramork', k=0.05, d=0.05)
        for sx in (-1, 1):
            with b.at((xx + sx * 0.25, yv, zs + 0.51), rz=-sx * 60):
                b.box((sx * 0.1, -0.02, 0), (0.2, 0.03, 0.5), 'tyg_gron')
                b.box((sx * 0.1, -0.04, 0.12), (0.2, 0.012, 0.035), 'tramork')
                b.box((sx * 0.1, -0.04, -0.12), (0.2, 0.012, 0.035), 'tramork')
        blomlada(b, xx, yv - 0.12, zs + 0.13, 0.48)
        fw.append((xx - 0.3, xx + 0.3))
    korsvirke(x0 - 0.07, x1 + 0.07, yv, fw)
    with b.at((x1 + 0.07, 0, 0), rz=90):
        korsvirke(yf - 0.07, yb + 0.07, 0, [])
    with b.at((x0 - 0.07, 0, 0), rz=-90):
        korsvirke(-yb - 0.07, -yf + 0.07, 0, [(-0.4, 0.4)])
        fonster(b, 0.0, zs + 0.32, 0.32, 0.4, None, 'rak', 0, glas='glas', karm='tramork', k=0.05, d=0.05)
    with b.at((0, yb + 0.07, 0), rz=180):
        korsvirke(-x1 - 0.07, -x0 + 0.07, 0, [])
    # tak med gavel mot framsidan
    zr = ze + 1.2
    b.sadeltak_y(x0 - 0.07, x1 + 0.07, yf - 0.07, yb + 0.07, ze, zr, ['rod1', 'rod2', 'rod3'], ov=0.25, ovx=0.22, nock='rodnock')
    xm = (x0 + x1) / 2
    hw = (x1 - x0) / 2 + 0.07
    for yy, rz in ((yf - 0.07, 0), (yb + 0.07, 180)):
        with b.at((xm, yy, 0), rz=rz):
            b.prisma([(-hw, ze), (hw, ze), (0, zr)], 0.0, 0.05, 'puts')
            b.balk((-hw, ze + 0.05), (hw, ze + 0.05), 0.1, 0.05, 0, 'tramork')
            b.balk((0, ze), (0, zr - 0.05), 0.1, 0.05, 0, 'tramork')
            for sx in (-1, 1):
                b.balk((sx * hw * 0.92, ze + 0.08), (0, zr - 0.25), 0.08, 0.04, 0, 'tramork')
            if rz == 0:
                fonster(b, 0, ze + 0.35, 0.22, 0.25, None, 'rund', 0, glas='ljus', karm='tramork', k=0.04, d=0.05, bank=False, n=6, sprojs=False)
            for sx in (-1, 1):
                b.balk((sx * (hw + 0.3), ze - 0.2), (0, zr + 0.06), 0.14, 0.06, -0.26, 'tra')
            b.cyl((0, -0.3, zr + 0.05), 0.05, 0.0, 0.25, 'tra', n=4, caps='b')
    # skorsten och ässja
    cx0, cx1, cy0, cy1 = x1, x1 + 0.7, -0.95, 0.25
    b.box2(cx0, cy0, 0, cx1, cy1, 3.95, 'fog', skip='b')
    mw, mhs = 0.5, 0.3
    hal_m = valv(b, (cx0 + cx1) / 2, mw, mhs, 'rund', cy0, k=0.14, d=0.07, mats=['sten2', 'sten3'], n=7, z0=0.72)
    b.poly_xz([((cx0 + cx1) / 2 + px, pz) for px, pz in bage(mw, mhs, None, 'rund', 7, 0.72)], cy0 - 0.004, 'mork')
    zc = zr + 0.55
    b.stenvagg(cx0, cx1, 0, zc, SO, bh=0.3, bw=(0.25, 0.42), d=0.06, hal=[hal_m], y=cy0)
    for loc, rz, (a, c) in (((cx1, 0, 0), 90, (cy0, cy1)), ((cx0, 0, 0), -90, (-cy1, -cy0)), ((0, cy1, 0), 180, (-cx1, -cx0))):
        with b.at(loc, rz=rz):
            b.stenvagg(a, c, 0, zc, SO, bh=0.3, bw=(0.25, 0.45), d=0.06)
    b.box2(cx0 - 0.08, cy0 - 0.08, zc, cx1 + 0.08, cy1 + 0.08, zc + 0.15, 'sten1')
    b.box2(cx0 + 0.05, cy0 + 0.05, zc + 0.15, cx1 - 0.05, cy1 - 0.05, zc + 0.35, 'sten2', skip='t')
    b.poly([(cx0 + 0.12, cy0 + 0.12, zc + 0.28), (cx1 - 0.12, cy0 + 0.12, zc + 0.28), (cx1 - 0.12, cy1 - 0.12, zc + 0.28), (cx0 + 0.12, cy1 - 0.12, zc + 0.28)], 'glod')
    for sx in (-1, 1):
        b.box2(cx0 + (0.05 if sx < 0 else 0.55), cy0 + 0.05, zc + 0.35, cx0 + (0.15 if sx < 0 else 0.65), cy1 - 0.05, zc + 0.47, 'sten2')
    # härden framför ässjan
    hx = (cx0 + cx1) / 2
    b.box2(cx0 - 0.02, cy0 - 0.5, 0, cx1 + 0.02, cy0, 0.66, 'sockel2')
    b.box2(cx0 - 0.06, cy0 - 0.54, 0.66, cx1 + 0.06, cy0 + 0.02, 0.74, 'sten2')
    b.box2(cx0 + 0.06, cy0 - 0.46, 0.74, cx1 - 0.06, cy0 - 0.02, 0.78, 'kol')
    e = b.del_('essja')
    rnd = b.rnd
    for i in range(7):
        fx, fy = hx + rnd.uniform(-0.18, 0.18), cy0 - 0.26 + rnd.uniform(-0.12, 0.14)
        h = rnd.uniform(0.16, 0.3)
        e.klot((fx, fy, 0.77 + h * 0.45), rnd.uniform(0.06, 0.09), 'eld', n=11, ringar=5, sk=(1, 1, h / 0.13))
    e.box2(cx0 + 0.1, cy0 - 0.42, 0.775, cx1 - 0.1, cy0 - 0.06, 0.8, 'eld')
    e.poly_xz([(hx + px, pz) for px, pz in bage(mw - 0.08, mhs - 0.04, None, 'rund', 7, 0.76)], cy0 - 0.01, 'eld')
    # bälgen
    with b.at((cx0 - 0.28, cy0 - 0.3, 0.55), rz=90):
        b.prisma([(-0.32, 0.0), (0.3, -0.03), (0.3, 0.06), (-0.32, 0.05)], -0.14, 0.14, 'tra')
        b.prisma([(-0.3, 0.06), (0.28, 0.07), (0.05, 0.2), (-0.3, 0.22)], -0.12, 0.12, 'lader')
        b.prisma([(-0.32, 0.21), (0.3, 0.12), (0.3, 0.16), (-0.32, 0.26)], -0.14, 0.14, 'tra')
        b.cyl((0.42, 0, 0.06), 0.03, 0.02, 0.0, 'jarn', n=6)
    with b.at((cx0 - 0.28, cy0 - 0.3, 0.0)):
        for sx in (-1, 1):
            b.box((0, sx * 0.2, 0.28), (0.06, 0.06, 0.56), 'tramork')
    # städ på stubbe, hammare, tunna, verktyg på väggen
    ax, ay = 0.3, yf - 0.55
    b.svarv((ax, ay, 0), [(0.2, 0), (0.19, 0.04), (0.18, 0.42), (0.17, 0.45)], 'tra2', n=10)
    b.cyl((ax, ay, 0.449), 0.15, 0.15, 0.003, 'tra', n=10, caps='t')
    with b.at((ax, ay, 0.45)):
        b.box((0, 0, 0.04), (0.2, 0.14, 0.08), 'jarn')
        b.box((0, 0, 0.1), (0.12, 0.09, 0.06), 'jarn')
        b.box((0, 0, 0.17), (0.32, 0.13, 0.08), 'jarn')
        with b.at((0.16, 0, 0.17), ry=90):
            b.cyl((0, 0, 0), 0.055, 0.0, 0.2, 'jarn', n=8, caps='b')
        b.box((-0.18, 0, 0.18), (0.06, 0.1, 0.06), 'jarn')
        with b.at((0.02, -0.02, 0.23), rz=30):
            b.box((0, 0, 0.02), (0.26, 0.025, 0.025), 'tra')
            b.box((0.13, 0, 0.03), (0.05, 0.07, 0.05), 'jarn')
    tunna(b, x0 + 0.38, yf - 0.6, 0.0, 0.22, 0.58, topp_m='vatten')
    b.box2(0.2, yf - 0.075, 0.85, 0.72, yf - 0.035, 1.12, 'tra2')
    for i, (xx, L) in enumerate(((0.28, 0.34), (0.4, 0.28), (0.52, 0.36), (0.64, 0.3))):
        b.box((xx, yf - 0.09, 1.07 - L / 2), (0.025, 0.02, L), 'jarn')
        b.box((xx, yf - 0.09, 1.07 - L), (0.07, 0.03, 0.04), 'jarn')
    # skylt på arm
    with b.at((x0 - 0.1, yf - 0.1, 0)):
        b.box((-0.25, -0.0, 1.95), (0.55, 0.05, 0.05), 'jarn')
        for sx in (-0.42, -0.12):
            b.box((sx, 0, 1.86), (0.012, 0.012, 0.16), 'jarn')
        b.box((-0.27, 0, 1.6), (0.42, 0.05, 0.36), 'tra')
        b.box((-0.27, 0, 1.6), (0.46, 0.035, 0.4), 'tramork')
        b.prisma([(-0.42, 1.55), (-0.12, 1.55), (-0.15, 1.62), (-0.08, 1.67), (-0.38, 1.67), (-0.42, 1.62)], -0.055, -0.02, 'guld')
    # ved vid gaveln, slipsten
    for k, (yy, zz) in enumerate([(y, z) for z in range(3) for y in range(5 - z)]):
        yv0 = -0.3 + yy * 0.2 + zz * 0.1
        with b.at((x0 - 0.22, yv0 + 0.1, 0.09 + zz * 0.17), ry=90):
            b.cyl((0, 0, -0.32), 0.085, 0.085, 0.64, 'tra2' if (k % 3) else 'tra', n=6)
            b.cyl((0, 0, 0.321), 0.06, 0.06, 0.001, 'halm2', n=6, caps='t')
    with b.at((-0.3, yf - 1.35, 0), rz=10):
        for sx in (-1, 1):
            b.box((sx * 0.15, 0, 0.25), (0.05, 0.36, 0.05), 'tra')
            b.box((sx * 0.15, 0, 0.25), (0.05, 0.05, 0.5), 'tra2')
        with b.at((0, 0, 0.48), ry=90):
            b.cyl((0, 0, -0.07), 0.26, 0.26, 0.14, 'sten3', n=14)
            b.cyl((0, 0, -0.2), 0.025, 0.025, 0.4, 'jarn', n=6)
        b.box((0.23, 0.08, 0.48), (0.03, 0.03, 0.18), 'jarn')
    return b


def kapell():
    """Kapellet: vit sten, strävpelare, blått skiffertak, rosettfönster som glöder, spetsbågsportal och klocktorn."""
    b = B('m_borg_chapel', 51)
    x0, x1, yf, yb = -1.0, 1.0, -1.35, 1.55
    ze, zr = 2.7, 4.45
    VM = ['vit1', 'vit2', 'vit3']
    TM = ['bla1', 'bla2', 'bla3']
    b.box2(x0, yf, 0, x1, yb, ze, 'vit3', skip='b')
    for yy, rz in ((yf, 0), (yb, 180)):
        with b.at((0, yy, 0), rz=rz):
            b.prisma([(x0, ze - 0.01), (x1, ze - 0.01), (0, zr - 0.02)], 0.0, 0.3, 'vit3')
    for i, (yy, zz) in enumerate(((-1.62, 0.2), (-1.88, 0.1))):
        b.box2(-0.62 - 0.06 * i, yy, 0, 0.62 + 0.06 * i, yy + 0.3, zz, ['sten2', 'sten3'][i], fas=0.025)
    # framsidan: portal, wimperg, rosettfönster
    z0d, dw, dhs, dha = 0.2, 0.72, 0.8, 0.45
    hal_d = valv(b, 0, dw, dhs, 'spets', yf, k=0.2, d=0.1, mats=['vit1', 'vit2'], n=8, ha=dha, z0=z0d, jmats=['vit1', 'vit3'])
    dorr(b, 0, z0d, dw, dhs, dha, 'spets', yf, plankor=('tramork', 'tra2'), n=4, n_arc=8)
    b.box2(-0.62, yf - 0.32, 0, 0.62, yf, z0d, 'sten2')
    ztop = z0d + dhs + dha + 0.2
    for sx in (-1, 1):
        b.balk((sx * 0.62, ztop - 0.25), (0, ztop + 0.38), 0.1, 0.14, yf, 'vit1')
        b.box((sx * 0.6, yf - 0.08, ztop - 0.2), (0.12, 0.16, 0.12), 'vit2')
    rc, rr = 2.78, 0.47
    ring_o = [(math.cos(TAU * i / 24) * (rr + 0.12), rc + math.sin(TAU * i / 24) * (rr + 0.12)) for i in range(24)]
    ring_i = [(math.cos(TAU * i / 24) * rr, rc + math.sin(TAU * i / 24) * rr) for i in range(24)]
    b.ram(ring_o, ring_i, yf - 0.12, yf + 0.01, 'vit1')
    cols = ['ros_rod', 'ros_bla', 'ros_gul', 'ros_bla']
    for i in range(8):
        a0, a1 = TAU * i / 8, TAU * (i + 1) / 8
        pts = [(math.cos(a0) * 0.2, rc + math.sin(a0) * 0.2)] + [(math.cos(a0 + (a1 - a0) * t / 3) * rr, rc + math.sin(a0 + (a1 - a0) * t / 3) * rr) for t in range(4)] + [(math.cos(a1) * 0.2, rc + math.sin(a1) * 0.2)]
        b.poly_xz(pts, yf - 0.01, cols[i % 4])
        with b.at((0, yf - 0.05, rc), ry=-math.degrees(a0)):
            b.box((0.33, 0, 0), (0.29, 0.05, 0.04), 'vit1')
    b.ram([(math.cos(TAU * i / 12) * 0.22, rc + math.sin(TAU * i / 12) * 0.22) for i in range(12)],
          [(math.cos(TAU * i / 12) * 0.15, rc + math.sin(TAU * i / 12) * 0.15) for i in range(12)], yf - 0.08, yf, 'vit1')
    b.poly_xz([(math.cos(TAU * i / 12) * 0.15, rc + math.sin(TAU * i / 12) * 0.15) for i in range(12)], yf - 0.02, 'ros_gul')
    hal_r = (-rr - 0.15, rc - rr - 0.15, rr + 0.15, rc + rr + 0.15)
    gavel = lambda z0_, z1_: (x0, x1) if z1_ <= ze + 0.02 else (-(zr - z1_) / (zr - ze) * (x1 - 0.02), (zr - z1_) / (zr - ze) * (x1 - 0.02))
    b.stenvagg(x0, x1, 0, 0.4, ['sockel', 'sockel2'], bh=0.4, bw=(0.4, 0.7), d=0.07, hal=[hal_d], y=yf)
    b.stenvagg(x0, x1, 0.4, zr - 0.25, ['vit1', 'vit2'], bh=0.26, bw=(0.28, 0.52), d=0.05, hal=[hal_d, hal_r, (-0.7, 0, 0.7, ztop + 0.45)], y=yf, kant=gavel)
    with b.at((0, yb, 0), rz=180):
        b.stenvagg(x0, x1, 0, 0.4, ['sockel', 'sockel2'], bh=0.4, bw=(0.4, 0.7), d=0.07)
        hl = [fonster(b, 0, 2.6, 0.3, 0.3, None, 'rund', 0, glas='ros_bla', karm='vit1', n=6, bank=False)]
        b.stenvagg(x0, x1, 0.4, zr - 0.25, VM, bh=0.3, bw=(0.35, 0.65), d=0.045, kant=gavel, hal=hl)
    # sidorna: lansettfönster mellan strävpelare
    for sx, rz in ((1, 90), (-1, -90)):
        with b.at((sx * x1, 0, 0), rz=rz):
            ys = [-0.78, 0.33, 1.2]
            hl = []
            for i, yy in enumerate(ys):
                lx = yy if sx > 0 else -yy
                hl.append(fonster(b, lx, 0.85, 0.3, 0.75, 0.32, 'spets', 0, glas=['ljus', 'ros_bla', 'ljus'][i], karm='vit1', k=0.07))
            lo, hi = (yf, yb) if sx > 0 else (-yb, -yf)
            b.stenvagg(lo, hi, 0, 0.4, ['sockel', 'sockel2'], bh=0.4, bw=(0.4, 0.75), d=0.07)
            b.stenvagg(lo, hi, 0.4, ze - 0.12, VM, bh=0.28, bw=(0.35, 0.65), d=0.045, hal=hl)
            b.box2(lo - 0.02, -0.12, ze - 0.12, hi + 0.02, 0.0, ze + 0.02, 'vit1')
            for yy in (-0.2, 0.85):
                lx = yy if sx > 0 else -yy
                b.hex([(lx - 0.12, -0.42, 0), (lx + 0.12, -0.42, 0), (lx + 0.12, 0, 0), (lx - 0.12, 0, 0),
                       (lx - 0.12, -0.42, 1.0), (lx + 0.12, -0.42, 1.0), (lx + 0.12, 0, 1.25), (lx - 0.12, 0, 1.25)], 'vit2', 'k')
                b.hex([(lx - 0.1, -0.26, 1.0), (lx + 0.1, -0.26, 1.0), (lx + 0.1, 0, 1.0), (lx - 0.1, 0, 1.0),
                       (lx - 0.1, -0.26, 2.05), (lx + 0.1, -0.26, 2.05), (lx + 0.1, 0, 2.4), (lx - 0.1, 0, 2.4)], 'vit1', 'kb')
    # hörnpelare med fialer
    for cx in (x0, x1):
        for cy in (yf, yb):
            sx, sy = (1 if cx > 0 else -1), (1 if cy > 0 else -1)
            px, py = cx + sx * 0.02, cy + sy * 0.02
            b.box2(px - 0.17, py - 0.17, 0, px + 0.17, py + 0.17, 1.2, 'vit2', fas=0.04)
            b.box2(px - 0.14, py - 0.14, 1.2, px + 0.14, py + 0.14, 2.75, 'vit1')
            b.box2(px - 0.17, py - 0.17, 2.75, px + 0.17, py + 0.17, 2.83, 'vit2')
            b.cyl((px, py, 2.83), 0.18, 0.0, 0.62, 'vit1', n=4, a0=math.pi / 4, caps='b')
            b.klot((px, py, 3.47), 0.05, 'guld', n=8, ringar=4)
    # taket
    b.sadeltak_y(x0, x1, yf, yb, ze, zr, TM, ov=0.22, ovx=0.12, nock='blanock', tw=0.3, rh=0.24)
    for i in range(8):
        yy = yf + 0.2 + i * (yb - yf - 0.4) / 7
        b.cyl((0, yy, zr + 0.12), 0.035, 0.0, 0.16, 'guld', n=4, caps='b')
    # klocktornet på nocken
    by = -0.7
    b.box2(-0.33, by - 0.33, zr - 0.5, 0.33, by + 0.33, zr + 0.3, 'vit1', skip='b')
    b.box2(-0.37, by - 0.37, zr + 0.3, 0.37, by + 0.37, zr + 0.38, 'vit2')
    for cx in (-1, 1):
        for cy in (-1, 1):
            b.box((cx * 0.28, by + cy * 0.28, zr + 0.73), (0.1, 0.1, 0.7), 'vit1')
    for rz in (0, 90, 180, 270):  # spetsbågar mellan hörnstolparna
        with b.at((0, by, 0), rz=rz):
            b.ram([(0.33, zr + 0.7), (0.33, zr + 1.08), (-0.33, zr + 1.08), (-0.33, zr + 0.7)],
                  [(0.24, zr + 0.7), (0.0, zr + 0.98), (0.0, zr + 0.98), (-0.24, zr + 0.7)], -0.33, -0.23, 'vit1')
    b.svarv((0, by, zr + 0.62), [(0.17, 0), (0.15, 0.03), (0.1, 0.12), (0.09, 0.2), (0.05, 0.24), (0.0, 0.25)], 'guld', n=10, caps='b')
    b.klot((0, by, zr + 0.61), 0.035, 'brons', n=6, ringar=3)
    b.box((0, by, zr + 0.95), (0.03, 0.03, 0.12), 'jarn')
    b.box2(-0.37, by - 0.37, zr + 1.08, 0.37, by + 0.37, zr + 1.16, 'vit2')
    b.box2(-0.33, by - 0.33, zr + 1.16, 0.33, by + 0.33, zr + 1.2, 'vit1')
    b.kontak((0, by, zr + 1.18), 0.42, 1.25, TM, rows=5, tw=0.28)
    zt = zr + 2.43
    b.klot((0, by, zt + 0.04), 0.07, 'guld', n=8, ringar=4)
    b.cyl((0, by, zt + 0.08), 0.02, 0.02, 0.18, 'guld', n=6)
    with b.at((0, by, zt + 0.42), rx=90):
        b.torus((0, 0, 0), 0.17, 0.035, 'guld', n=16, m=5)
        b.cyl((0, 0, -0.03), 0.1, 0.1, 0.06, 'sol', n=10)
    for i in range(8):
        a = TAU * i / 8
        with b.at((0, by, zt + 0.42), ry=-math.degrees(a)):
            b.prisma([(0.2, -0.025), (0.2, 0.025), (0.3, 0.0)], -0.015, 0.015, 'guld')
    # blommor och lyktor vid trappan
    blomlada(b, -0.82, -1.75, 0.0, 0.42)
    blomlada(b, 0.82, -1.75, 0.0, 0.42)
    return b


def ovning():
    """Övningsgården: sandplan med staket och grind, två träningsdockor, vapenställ, måltavla med pilar och höbalar."""
    b = B('m_borg_yard', 61)
    rnd = b.rnd
    W2, D2 = 1.65, 1.3
    b.poly([(math.cos(TAU * i / 16) * W2 * 1.0 * (0.96 + 0.06 * rnd.random()), math.sin(TAU * i / 16) * D2 * (0.96 + 0.06 * rnd.random()), 0.014) for i in range(16)], 'sand')
    # staketet
    post = []
    for i in range(7):
        post.append((-W2 + i * 2 * W2 / 6, -D2))
        post.append((-W2 + i * 2 * W2 / 6, D2))
    for j in range(1, 4):
        post.append((-W2, -D2 + j * 2 * D2 / 4))
        post.append((W2, -D2 + j * 2 * D2 / 4))
    for x, y in post:
        if abs(x) < 0.3 and y < 0:
            continue
        h = 0.78 + rnd.uniform(-0.04, 0.04)
        b.cyl((x, y, 0), 0.055, 0.05, h, 'tra2', n=6, caps='')
        b.cyl((x, y, h), 0.06, 0.0, 0.09, 'tra', n=6, caps='b')
    def rail(p, q):
        for zz in (0.33, 0.62):
            z1, z2 = zz + rnd.uniform(-0.03, 0.03), zz + rnd.uniform(-0.03, 0.03)
            dx, dy = q[0] - p[0], q[1] - p[1]
            L = math.hypot(dx, dy)
            with b.at(((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (z1 + z2) / 2), rz=math.degrees(math.atan2(dy, dx)), ry=-math.degrees(math.atan2(z2 - z1, L))):
                b.box((0, 0, 0), (L + 0.1, 0.045, 0.07), 'tra')
    xs = [-W2 + i * 2 * W2 / 6 for i in range(7)]
    ys = [-D2 + j * 2 * D2 / 4 for j in range(5)]
    for a, c in zip(xs, xs[1:]):
        rail((a, D2), (c, D2))
        if not (abs(a) < 0.3 or abs(c) < 0.3):
            rail((a, -D2), (c, -D2))
    for a, c in zip(ys, ys[1:]):
        rail((-W2, a), (-W2, c))
        rail((W2, a), (W2, c))
    # grinden: två höga stolpar med bjälke och sköld
    for sx in (-1, 1):
        b.cyl((sx * 0.55, -D2, 0), 0.07, 0.065, 1.55, 'tra2', n=8)
        b.klot((sx * 0.55, -D2, 1.58), 0.075, 'tra', n=8, ringar=4)
    b.box((0, -D2, 1.42), (1.35, 0.1, 0.12), 'tra')
    b.box((0, -D2, 1.53), (1.2, 0.08, 0.06), 'tramork')
    skold(b, 0, -D2 - 0.07, 1.42, 0.2, 'tyg_rod')
    # träningsdockor
    for i, (dx, dy, rz) in enumerate(((-0.6, 0.05, 15), (0.55, 0.3, -20))):
        with b.at((dx, dy, 0), rz=rz):
            for a in (0, 90):
                with b.at(rz=a):
                    b.box((0, 0, 0.04), (0.6, 0.08, 0.08), 'tra2')
            b.cyl((0, 0, 0), 0.05, 0.045, 1.05, 'tra2', n=6)
            b.svarv((0, 0, 0.5), [(0.15, 0), (0.2, 0.08), (0.21, 0.35), (0.18, 0.55), (0.12, 0.62)], 'halm', n=10)
            for zz in (0.62, 0.86):
                b.cyl((0, 0, zz), 0.215, 0.215, 0.04, 'rep', n=10, caps='')
            with b.at((0, 0, 1.0), ry=90):
                b.cyl((0, 0, -0.42), 0.055, 0.055, 0.84, 'halm', n=8)
                for zz in (-0.36, 0.32):
                    b.cyl((0, 0, zz), 0.062, 0.062, 0.04, 'rep', n=8, caps='')
            b.cyl((0, 0, 1.12), 0.06, 0.05, 0.08, 'rep', n=6)
            b.klot((0, 0, 1.33), 0.15, 'sack', n=10, ringar=6, sk=(1, 1, 1.1))
            if i == 0:
                b.klot((0, 0, 1.38), 0.165, 'jarn', n=10, ringar=3, lat0=0, sk=(1, 1, 0.9))
                b.cyl((0, 0, 1.37), 0.19, 0.19, 0.025, 'jarn', n=10)
                b.box((0, -0.17, 1.38), (0.04, 0.03, 0.14), 'jarn')
            else:
                skold(b, -0.44, -0.08, 0.92, 0.17, 'tyg_bla', rz=0)
                for s_ in (-1, 1):
                    with b.at((0, -0.2, 0.83), ry=45 * s_):
                        b.box((0, 0, 0), (0.24, 0.015, 0.04), 'tyg_rod')
    # måltavlan
    with b.at((1.0, 0.78, 0), rz=-15):
        for lx, ly, rx_ in ((-0.28, 0.05, 0), (0.28, 0.05, 0)):
            b.balk((lx, 0), (lx * 0.6, 1.25), 0.06, 0.06, 0.06, 'tra2')
        b.balk((0, 0), (0, 1.0), 0.06, 0.06, 0.4, 'tra2')
        with b.at((0, -0.02, 0.85), rx=90):
            b.cyl((0, 0, 0), 0.44, 0.44, 0.2, 'halm', n=16)
            for k, (rr, m) in enumerate(((0.4, 'tyg_vit'), (0.31, 'tyg_rod'), (0.21, 'tyg_vit'), (0.11, 'tyg_gul'))):
                b.cyl((0, 0, 0.2 + 0.004 * (k + 1)), rr, rr, 0.001, m, n=16, caps='t')
        for ax, az, a1, a2 in ((0.06, 0.92, 8, 6), (-0.15, 0.78, -10, 12), (0.22, 0.7, 5, -15)):
            with b.at((ax, -0.2, az), rx=90 + a1, rz=a2):
                b.cyl((0, 0, 0), 0.012, 0.012, 0.42, 'tra', n=4)
                for f in (0, 90):
                    with b.at((0, 0, 0.36), rz=f):
                        b.prisma([(-0.04, 0), (0.04, 0), (0.0, 0.08)], -0.003, 0.003, 'tyg_rod')
    # vapenställ
    with b.at((-1.05, 0.88, 0), rz=10):
        for sx in (-1, 1):
            b.box((sx * 0.42, 0, 0.55), (0.07, 0.07, 1.1), 'tra2')
        b.box((0, 0, 1.05), (0.95, 0.07, 0.07), 'tra')
        b.box((0, -0.12, 0.18), (0.95, 0.2, 0.05), 'tra')
        for i in range(3):
            spjut(b, -0.25 + i * 0.22, -0.14, 0.2, 1.25, rx=-8)
        svard(b, 0.3, -0.1, 0.22, 0.75, rx=-10)
        skold(b, -0.3, -0.3, 0.3, 0.2, 'tyg_rod', rx=75)
    # höbalar och en tunna med träsvärd
    hobal(b, 1.1, -0.85, 0.0, 10)
    hobal(b, 1.18, -0.82, 0.34, -5, 0.95)
    tunna(b, -1.2, -0.85, 0, 0.2, 0.52)
    for i in range(3):
        with b.at((-1.2 + (i - 1) * 0.08, -0.85, 0.35), ry=(i - 1) * 12):
            b.box((0, 0, 0.3), (0.05, 0.015, 0.6), 'tra')
            b.box((0, 0, 0.05), (0.16, 0.03, 0.03), 'tra2')
    vimpel(b, 1.55, 1.2, 0.85, 0.6, 'tyg_bla')
    return b


def brunn():
    """Brunnen: stenring i skift, krönsten, vatten, två stolpar med vev, rep och hink, litet tegeltak."""
    b = B('m_borg_brunn', 71)
    r = 0.78
    b.cyl((0, 0, 0), r, r, 0.72, 'fog', n=16, caps='')
    b.cyl((0, 0, 0.72), 0.62, 0.62, -0.5, 'sockel2', n=16, caps='')
    b.ringstenar(r, 0, 0.72, 12, ['sten1', 'sten2', 'sten3'], bh=0.24, d=0.05)
    for i in range(12):
        a0, a1 = TAU * i / 12, TAU * (i + 1) / 12
        b.ringblock(0.6, 0.9, a0 + 0.02, a1 - 0.02, 0.72, 0.86, 'sten1', 0.02, skip='')
    b.poly([(0.6 * math.sin(TAU * i / 16), -0.6 * math.cos(TAU * i / 16), 0.42) for i in range(16)], 'vatten')
    for sx in (-1, 1):
        b.box((sx * 0.76, 0, 1.4), (0.12, 0.12, 1.12), 'tra2')
        b.box((sx * 0.76, 0, 0.92), (0.16, 0.16, 0.1), 'tra')
        b.balk((sx * 0.76, 1.7), (sx * 0.45, 1.93), 0.06, 0.05, 0.03, 'tra')
    b.box((0, 0, 1.96), (1.7, 0.12, 0.1), 'tra')
    with b.at((0, 0, 1.52), ry=90):
        b.cyl((0, 0, -0.72), 0.06, 0.06, 1.44, 'tra', n=8)
        b.cyl((0, 0, -0.18), 0.1, 0.1, 0.36, 'rep', n=10)
    b.box((0.9, 0, 1.4), (0.04, 0.04, 0.28), 'jarn')
    with b.at((0.98, 0, 1.28), ry=90):
        b.cyl((0, 0, -0.08), 0.025, 0.025, 0.16, 'tra2', n=6)
    b.cyl((0.05, -0.08, 0.86), 0.013, 0.013, 0.58, 'rep', n=4)
    b.svarv((0.05, -0.08, 0.66), [(0.12, 0), (0.15, 0.2)], 'tra', n=10, caps='b')
    for zz in (0.03, 0.16):
        b.cyl((0.05, -0.08, 0.66 + zz), 0.125 + zz * 0.15, 0.13 + zz * 0.15, 0.025, 'jarn', n=10, caps='')
    with b.at((0.05, -0.08, 0.86), rx=90):
        b.torus((0, 0, 0), 0.13, 0.008, 'jarn', n=8, m=3)
    # taket med gaveln framåt, så att porten bakom syns genom det öppna gavelfältet
    for sx in (-1, 1):
        b.box((sx * 0.76, 0, 2.02), (0.1, 1.3, 0.08), 'tra')
    b.sadeltak_y(-0.78, 0.78, -0.62, 0.62, 2.02, 2.62, ['rod1', 'rod2', 'rod3'], ov=0.16, ovx=0.12, tw=0.16, rh=0.13, t=0.025)
    for sy in (-1, 1):
        with b.at((0, sy * 0.76, 0)):
            b.balk((-0.98, 1.9), (0, 2.68), 0.08, 0.05, 0.0, 'tramork')
            b.balk((0.98, 1.9), (0, 2.68), 0.08, 0.05, 0.0, 'tramork')
            b.balk((-0.45, 2.3), (0.45, 2.3), 0.06, 0.04, 0.0, 'tra')
            b.balk((0, 2.02), (0, 2.6), 0.06, 0.04, 0.0, 'tra')
    blomma(b, -0.85, -0.55, 0.0, b.rnd, 6, 0.18)
    blomma(b, 0.8, 0.6, 0.0, b.rnd, 5, 0.16)
    return b


# ---------------- smådelar
def p_tunna():
    b = B('m_borg_tunna', 81)
    tunna(b, 0, 0, 0)
    return b


def p_lada():
    b = B('m_borg_lada', 82)
    lada(b, 0, 0, 0, 0.5)
    return b


def p_hobal():
    b = B('m_borg_hobal', 83)
    hobal(b, 0, 0, 0)
    return b


def p_vagn():
    b = B('m_borg_vagn', 84)
    zb = 0.42
    b.box((0, 0, zb + 0.03), (0.85, 1.4, 0.06), 'tra')
    for sx in (-1, 1):
        b.box((sx * 0.42, 0, zb + 0.2), (0.04, 1.4, 0.3), 'tra2')
        for yy in (-0.6, 0, 0.6):
            b.box((sx * 0.45, yy, zb + 0.17), (0.04, 0.06, 0.36), 'tramork')
        b.box((sx * 0.45, 0, zb + 0.32), (0.05, 1.42, 0.05), 'tramork')
    for yy in (-0.69, 0.69):
        b.box((0, yy, zb + 0.18), (0.85, 0.04, 0.26), 'tra2')
    for sx in (-1, 1):
        with b.at((sx * 0.5, 0.15, 0.36), rz=90 * sx):
            n = 14
            yt = [(math.cos(TAU * i / n) * 0.36, math.sin(TAU * i / n) * 0.36) for i in range(n)]
            it = [(math.cos(TAU * i / n) * 0.3, math.sin(TAU * i / n) * 0.3) for i in range(n)]
            b.ram(yt, it, -0.04, 0.04, 'tra2')
            b.ram([(x * 1.06, z * 1.06) for x, z in yt], yt, -0.03, 0.03, 'jarn')
            for i in range(6):
                a = TAU * i / 6
                b.balk((0, 0), (math.cos(a) * 0.31, math.sin(a) * 0.31), 0.04, 0.04, 0.02, 'tra')
            with b.at(rx=90):
                b.cyl((0, 0, -0.07), 0.065, 0.065, 0.14, 'tramork', n=8)
    b.box((0, 0.15, 0.36), (1.1, 0.06, 0.06), 'tramork')
    for sx in (-1, 1):
        with b.at((sx * 0.3, -1.05, 0.45), rx=-8):
            b.box((0, 0, 0), (0.05, 1.0, 0.05), 'tra')
    b.box((0, -0.85, 0.42), (0.65, 0.05, 0.05), 'tra2')
    tunna(b, -0.18, 0.35, zb + 0.06, 0.19, 0.48)
    lada(b, 0.18, -0.25, zb + 0.06, 0.36, 12)
    for xx, yy in ((0.2, 0.3), (-0.15, -0.35)):
        b.klot((xx, yy, zb + 0.2), 0.16, 'sack', n=10, ringar=5, sk=(1, 1.2, 0.85))
    return b


def p_stand():
    b = B('m_borg_stand', 85)
    rnd = b.rnd
    W, D = 1.6, 0.8
    for sx in (-1, 1):
        for sy in (-1, 1):
            h = 1.85 if sy > 0 else 1.6
            b.box((sx * W / 2, sy * D / 2, h / 2), (0.08, 0.08, h), 'tra2')
    b.box((0, -0.1, 0.72), (W - 0.04, 0.55, 0.06), 'tra')
    b.box((0, -0.36, 0.38), (W - 0.04, 0.04, 0.62), 'tra2')
    for i in range(6):
        b.box((-W / 2 + 0.15 + i * (W - 0.3) / 5, -0.385, 0.38), (0.05, 0.02, 0.62), 'tramork')
    b.box((0, 0.35, 1.0), (W - 0.04, 0.3, 0.04), 'tra')
    # markisen i ränder
    nst = 8
    zf, zb = 1.6, 1.85
    for i in range(nst):
        xa, xb = -W / 2 - 0.08 + i * (W + 0.16) / nst, -W / 2 - 0.08 + (i + 1) * (W + 0.16) / nst
        m = 'tyg_rod' if i % 2 == 0 else 'tyg_vit'
        b.hex([(xa, -D / 2 - 0.25, zf - 0.03), (xb, -D / 2 - 0.25, zf - 0.03), (xb, D / 2 + 0.1, zb - 0.03), (xa, D / 2 + 0.1, zb - 0.03),
               (xa, -D / 2 - 0.25, zf), (xb, -D / 2 - 0.25, zf), (xb, D / 2 + 0.1, zb), (xa, D / 2 + 0.1, zb)], m, '')
        b.prisma([(xa, zf - 0.02), (xb, zf - 0.02), ((xa + xb) / 2, zf - 0.2)], -D / 2 - 0.26, -D / 2 - 0.24, m)
    # varor: äpplen, bröd, krukor, tyg
    for i in range(14):
        b.klot((-0.6 + (i % 7) * 0.075 + rnd.uniform(-0.01, 0.01), -0.25 + (i // 7) * 0.08, 0.79 + 0.02 * (i % 2)), 0.04, 'apple', n=6, ringar=4)
    b.box((-0.45, -0.2, 0.77), (0.42, 0.25, 0.03), 'tra2')
    for i in range(4):
        b.klot((0.05 + i * 0.12, -0.18, 0.8), 0.06, 'brod', n=8, ringar=4, sk=(1.4, 0.8, 0.7))
    for i, (xx, h) in enumerate(((0.55, 0.2), (0.68, 0.15))):
        b.svarv((xx, -0.15, 0.75), [(0.05, 0), (0.08, h * 0.5), (0.04, h * 0.85), (0.05, h)], 'kruka', n=8)
    for i in range(3):
        b.box((-0.5 + i * 0.35, 0.36, 1.06), (0.28, 0.24, 0.08), ['tyg_bla', 'tyg_gul', 'tyg_gron'][i])
    lada(b, 0.55, 0.65, 0, 0.36, 20)
    with b.at((0, -D / 2 - 0.255, zf - 0.32)):
        b.box((0, 0, 0), (0.6, 0.03, 0.2), 'tra')
        b.klot((0, -0.02, 0), 0.06, 'apple', n=6, ringar=4)
    return b


def p_lykta():
    b = B('m_borg_lykta', 86)
    b.svarv((0, 0, 0), [(0.16, 0), (0.16, 0.05), (0.11, 0.1), (0.05, 0.16), (0.04, 1.9), (0.06, 1.95), (0.06, 2.0)], 'jarn', n=8)
    for sx in (-1, 1):
        b.box((sx * 0.22, 0, 1.97), (0.44, 0.04, 0.04), 'jarn')
        b.balk((sx * 0.04, 1.75), (sx * 0.38, 1.97), 0.025, 0.02, 0.01, 'jarn')
        b.box((sx * 0.4, 0, 1.92), (0.015, 0.015, 0.1), 'jarn')
        lykta(b, sx * 0.4, 0, 1.5, 0.95)
    b.klot((0, 0, 2.05), 0.05, 'guld', n=8, ringar=4)
    return b


def p_fana(farg='rod'):
    b = B('m_borg_fana' + ('' if farg == 'rod' else '_bla'), 87)
    b.svarv((0, 0, 0), [(0.14, 0), (0.12, 0.08), (0.04, 0.12), (0.035, 2.9), (0.0, 2.92)], 'tramork', n=8)
    b.svarv((0, 0, 2.9), [(0.04, 0), (0.07, 0.05), (0.06, 0.12), (0.0, 0.32)], 'guld', n=8, caps='b')
    with b.at((-0.4, 0, 2.62), ry=90):
        b.cyl((0, 0, 0), 0.025, 0.025, 0.8, 'tramork', n=6)
    fana(b, 0, 2.62, 0.68, 1.55, 0.02, 'tyg_rod' if farg == 'rod' else 'tyg_bla', stang=False)
    for sx in (-1, 1):
        b.klot((sx * 0.42, 0, 2.62), 0.04, 'guld', n=6, ringar=3)
    return b


def p_blomlada():
    b = B('m_borg_blomlada', 88)
    with b.at():
        b.box((0, 0, 0.17), (0.9, 0.36, 0.34), 'sten2', fas=0.02)
        b.box((0, 0, 0.36), (0.96, 0.42, 0.05), 'sten1')
        b.box((0, 0, 0.385), (0.84, 0.3, 0.01), 'jord')
    for i in range(3):
        blomma(b, -0.3 + i * 0.3, 0, 0.39, b.rnd, 6, 0.14)
    return b


def p_gang():
    """Stenlagd gång, 1,4 bred och 2 lång, av oregelbundna hällar."""
    b = B('m_borg_gang', 89)
    rnd = b.rnd
    y = -1.0
    while y < 1.0 - 0.05:
        h = rnd.uniform(0.32, 0.48)
        if 1.0 - (y + h) < 0.2:
            h = 1.0 - y
        x = -0.7
        while x < 0.7 - 0.05:
            w = rnd.uniform(0.3, 0.55)
            if 0.7 - (x + w) < 0.18:
                w = 0.7 - x
            with b.at((x + w / 2 + rnd.uniform(-0.01, 0.01), y + h / 2, 0), rz=rnd.uniform(-4, 4)):
                b.box((0, 0, 0.025), (w - 0.05, h - 0.05, 0.05 + rnd.uniform(0, 0.02)), rnd.choice(['sten1', 'sten2', 'sten3']), fas=0.02)
            x += w
        y += h
    return b


def p_kant():
    b = B('m_borg_kant', 90)
    b.box((0, 0, 0.06), (0.62, 0.26, 0.14), 'sten2', fas=0.03)
    return b


DELAR = {
    'port': port, 'mur': lambda: mur(''), 'mur_b': lambda: mur('_b'), 'mur_c': lambda: mur('_c'),
    'torn': lambda: torn('rod'), 'torn_bla': lambda: torn('bla'),
    'treasury': skattkammare, 'forge': smedja, 'chapel': kapell, 'yard': ovning, 'brunn': brunn,
    'tunna': p_tunna, 'lada': p_lada, 'hobal': p_hobal, 'vagn': p_vagn, 'stand': p_stand, 'lykta': p_lykta,
    'fana': lambda: p_fana('rod'), 'fana_bla': lambda: p_fana('bla'), 'blomlada': p_blomlada, 'gang': p_gang, 'kant': p_kant,
}


def ut_objekt(b):
    me = bpy.data.meshes.new(b.namn)
    b.bm.to_mesh(me)
    b.bm.free()
    for nm in b.mats:
        me.materials.append(M(nm))
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.set_sharp_from_angle(angle=R(b.vinkel))
    ob = bpy.data.objects.new(b.namn, me)
    bpy.context.collection.objects.link(ob)
    return ob, sum(len(p.vertices) - 2 for p in me.polygons)


def exportera(b):
    reset()
    tris = 0
    for d in [b] + b.barn:
        _, t = ut_objekt(d)
        tris += t
    fil = os.path.join(UT, b.namn + '.glb')
    bpy.ops.export_scene.gltf(filepath=fil, export_format='GLB', use_selection=False, export_apply=True, export_animations=False,
                              export_yup=True, export_materials='EXPORT', export_cameras=False, export_lights=False, export_texcoords=False)
    print(f'DEL {b.namn} TRIS {tris} KB {os.path.getsize(fil) // 1024}')


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    for namn in (args or list(DELAR)):
        exportera(DELAR[namn]())
