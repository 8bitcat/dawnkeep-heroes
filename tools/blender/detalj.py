# Detaljlagret: samma hjältar som fabrik.Hjalte men med fingrar, plåtar i lager, nitar, filigran, glödlinjer,
# kablar, kedjor, mantel med foder och kantband och ledade stövlar. hjalte.py använder Detaljhjalte.
import math
from fabrik import *
from fabrik import _obj


def ell(c, R3, u, v, k=1.0):
    """Punkt på en ellipsoid (c, radier R3): u vrider runt (0 = rakt fram, -Y), v uppåt."""
    return V(c) + V((R3[0] * math.sin(u) * math.cos(v), -R3[1] * math.cos(u) * math.cos(v), R3[2] * math.sin(v))) * k


def qrot(d):
    return tuple(math.degrees(a) for a in V(d).to_track_quat('Z', 'Y').to_euler())


class Detaljhjalte(Hjalte):
    def __init__(self, *a, **k):
        super().__init__(*a, **k)
        self.M['metall'] = mat('metall_mork', '#3a3c46', 0.4, 0.8)

    # ---------- små delar
    def nitar(self, name, pts, bone, r=0.009, m=None):
        obs = [sphere(f'{name}{i}', r, tuple(p), m or self.M['trim'], seg=8, rings=5) for i, p in enumerate(pts)]
        self.put(group(name, obs), bone)

    def linje(self, name, pts, bone, r=0.006, m=None):
        self.put(tube(name, pts, r, m or self.M['trim'], nsec=6), bone)

    def band(self, name, c, r, bone, rot, m=None, t=0.009, scale=(1, 1, 1)):
        self.put(torus(name, r, t, tuple(c), m or self.M['trim'], rot=rot, scale=scale, rseg=6), bone)

    def kedja(self, name, p0, p1, bone, n=7, sag=0.06):
        p0, p1 = V(p0), V(p1)
        obs = []
        for i in range(n):
            t = i / (n - 1)
            p = p0.lerp(p1, t) + V((0, 0, -sag * 4 * t * (1 - t)))
            obs.append(torus(f'{name}{i}', 0.012, 0.004, tuple(p), self.M['trim'], rot=(0, 90 if i % 2 else 0, 0), rseg=4, seg=10))
        self.put(group(name, obs), bone)

    # ---------- axelskydd: ringar, nitar, filigran och en lamell till
    def axelskydd(self, s, storlek=1.0, stil='kupol', emblem=None, sigill=False):
        ob = super().axelskydd(s, storlek, stil, emblem, sigill)
        x = 1 if s == 'l' else -1
        M = self.M
        r = 0.19 * storlek * self.ws
        R3 = (r * 1.0, r * 1.1, r * 0.72)
        obs = []
        # upphöjd plåt i andra färgen över kupolens topp, med kantlist: ger axeln två toner i stället för en vit boll
        ck = 0.5
        cap, zc, rc = shell(f'axelplat_{s}', r * 1.035, M['arm2'], cut=ck, scale=(1.0, 1.1, 0.72), thick=0.012, seg=32)
        obs.append(cap)
        obs.append(torus(f'axelplatkant_{s}', rc * 1.0, 0.009 * storlek, (0, 0, zc), M['trim'], scale=(1.0, 1.1, 1.0), rseg=6, seg=40))
        # graverad ring och glödlinje på det vita bandet
        obs.append(torus(f'axelring_{s}', r * 0.985, 0.006 * storlek, (0, 0, r * 0.72 * 0.2), M['trim'], scale=(1.0, 1.1, 1.0), rseg=5, seg=40))
        obs.append(torus(f'axelglod_{s}', r * 1.0, 0.004 * storlek, (0, 0, r * 0.72 * 0.06), M['glod2'], scale=(1.0, 1.1, 1.0), rseg=4, seg=40))
        # filigran: meridianer över det vita bandet, från plåten mot kanten
        for i in range(10):
            u = i * math.pi / 5 + math.pi / 10
            pts = [ell((0, 0, 0), R3, u, math.radians(v), 1.015) for v in range(28, 2, -5)]
            obs.append(tube(f'axelfil_{s}{i}', pts, 0.007 * storlek, M['trim'], nsec=5))
        # nitar runt kanten
        for i in range(16):
            a = i * 2 * math.pi / 16
            obs.append(sphere(f'axelnit_{s}{i}', 0.009 * storlek, (math.cos(a) * r * 1.0, math.sin(a) * r * 1.1, 0.012), M['trim'], seg=8, rings=5))
        # en extra lamell längst ned
        d3, z3, r3 = shell(f'axel3_{s}', r * 0.93, M['arm'], cut=-0.02, scale=(1.0, 1.1, 0.5), thick=0.018, seg=32)
        d3.location = (0, 0, -0.13 * storlek)
        obs.append(d3)
        obs.append(cone(f'axelkant3_{s}', r3 * 1.04, r3, 0.024 * storlek, (0, 0, -0.13 * storlek + z3 - 0.008), M['trim'], scale=(1.0, 1.1, 1.0), seg=32))
        if not emblem:  # mittknopp
            obs.append(sphere(f'axelknopp_{s}', 0.035 * storlek, (0, 0, r * 0.76), M['trim'], scale=(1, 1, 0.6), seg=16))
            obs.append(crystal(f'axelsten_{s}', 0.016 * storlek, (0, 0, r * 0.76 + 0.02), M['glod']))
        g = group(f'axeldetalj_{s}', obs, loc=tuple(self.J[f'sh_{s}'] + V((0.03 * x * storlek, 0, 0.05))), rot=(0, 42 * x, 0))
        self.put(g, f'shoulder_{s}')
        # kedja med sigill under axeln
        sh = self.J[f'sh_{s}']
        self.kedja(f'axelkedja_{s}', sh + V((0.16 * x * storlek, -0.12, -0.08)), sh + V((0.2 * x * storlek, 0.1, -0.1)), f'shoulder_{s}')
        return ob

    # ---------- bröst: räfflor, nitrader, glödspringor, fler lameller, skyddsplåt över magen
    def brost(self, emblem='sol', storlek=1.0, krage=1.0, kol=True):
        super().brost(emblem, storlek, krage, kol)
        M = self.M
        f = self.ws * storlek
        c = self.J['chest'] + V((0, -0.025, -0.02 * self.hs))
        R3 = (0.255 * f * 1.06, 0.255 * f * 0.74, 0.255 * f * 0.86)
        obs = []
        # räfflor som strålar ut från märket
        for i, u0 in enumerate((-0.9, -0.5, 0.5, 0.9)):
            pts = [ell((0, 0, 0), R3, u0 * (0.55 + 0.45 * t), math.radians(30 - 62 * t), 1.005) for t in (j / 7 for j in range(8))]
            obs.append(tube(f'raffla{i}', pts, 0.007 * f, M['arm'], nsec=5))
        # glödlinje under bröstlisterna
        for x in (1, -1):
            pts = [ell((0, 0, 0), R3, x * (0.18 + 0.9 * t), math.radians(34 - 30 * t), 1.012) for t in (j / 8 for j in range(9))]
            obs.append(tube(f'brostglod{x}', pts, 0.0035 * f, M['glod2'], nsec=4))
        # nitrad längs underkanten
        for i in range(13):
            u = -1.15 + i * (2.3 / 12)
            obs.append(sphere(f'brostnit{i}', 0.009 * f, tuple(ell((0, 0, 0), R3, u, math.radians(-38), 1.01)), M['trim'], seg=8, rings=5))
        # glödspringor på sidorna
        for x in (1, -1):
            for j in range(3):
                p = ell((0, 0, 0), R3, x * 1.05, math.radians(-8 - j * 9), 1.0)
                b = box(f'springa{x}{j}', (0.05 * f, 0.012, 0.012), tuple(p), M['glod'], bevel=0.003)
                b.rotation_euler = (0, 0, R(-60 * x))
                obs.append(b)
        self.put(group('brostdetalj', obs, loc=tuple(c)), 'chest')
        # magen: fler lameller med nitar och en skyddsplåt i mitten
        for i in range(5):
            z = self.J['spine'].z + 0.06 - i * 0.045
            rr = 0.172 * f - i * 0.003
            self.put(cone(f'maglam{i}', rr, rr - 0.006, 0.042, (0, -0.006, z), M['arm2'] if i % 2 else M['arm'], scale=(1.06, 0.77, 1), seg=28), 'spine')
            self.band(f'maglamkant{i}', (0, -0.006, z - 0.021), rr, 'spine', (0, 0, 0), t=0.004, scale=(1.06, 0.77, 1))
            self.nitar(f'magnit{i}', [V((math.sin(u) * rr * 1.06, -math.cos(u) * rr * 0.77 - 0.008, z)) for u in (-0.9, -0.45, 0.45, 0.9)], 'spine', r=0.007)
        pl = outline('magplatta', [(-0.06, 0.1), (0.06, 0.1), (0.07, -0.08), (0, -0.16), (-0.07, -0.08)], 0.02, (0, 0, 0), M['arm'], bevel=0.008)
        pl.location = tuple(self.J['spine'] + V((0, -0.138 * f, -0.02)))
        self.put(pl, 'spine')
        kp = outline('magplattakant', [(-0.068, 0.105), (0.068, 0.105), (0.078, -0.085), (0, -0.17), (-0.078, -0.085)], 0.014, (0, 0, 0), M['trim'], bevel=0.004)
        kp.location = tuple(self.J['spine'] + V((0, -0.132 * f, -0.02)))
        self.put(kp, 'spine')
        self.put(crystal('magsten', 0.016, tuple(self.J['spine'] + V((0, -0.155 * f, 0.0))), M['glod']), 'spine')
        # krage i flera ringar
        if krage:
            n = self.J['neck']
            for i in range(2):
                self.band(f'kragering{i}', n + V((0, 0.02, -0.02 - i * 0.03)), (0.125 + i * 0.012) * krage * self.ws, 'chest', (0, 0, 0), t=0.006, scale=(1.05, 1.0, 1.0))

    # ---------- armar: lameller, armbågsvinge, ås och band, knutna händer med fingrar
    def armar(self, storlek=1.0, bara=False, stor_hand=False, oppen=()):
        M = self.M
        for s, x in (('l', 1), ('r', -1)):
            sh, el, wr = self.J[f'sh_{s}'], self.J[f'el_{s}'], self.J[f'wr_{s}']
            ua, fa = el - sh, wr - el
            qu, qf = qrot(ua), qrot(fa)
            if not bara:
                for i in range(3):  # överarmens lameller
                    p = sh.lerp(el, 0.32 + i * 0.2)
                    rr = (0.072 - i * 0.004) * storlek
                    self.put(cone(f'overlam_{s}{i}', rr, rr - 0.008, ua.length * 0.22, tuple(p), M['arm2'] if i % 2 else M['arm'], rot=qu, seg=18), f'upperarm_{s}')
                    self.band(f'overlamkant_{s}{i}', p - ua.normalized() * ua.length * 0.11, rr - 0.007, f'upperarm_{s}', qu, t=0.004)
            # armbåge med vinge
            self.put(sphere(f'armbage_{s}', 0.066 * storlek, tuple(el + V((0, 0.02, 0))), M['arm'], seg=16, rings=10, scale=(1, 1.1, 1)), f'forearm_{s}')
            w = outline(f'armbagsvinge_{s}', [(0, 0.06), (0.07, 0.02), (0.06, -0.06), (0, -0.04)], 0.016, (0, 0, 0), M['arm'], bevel=0.005)
            w.location = tuple(el + V((0.05 * x, 0.03, 0)))
            w.rotation_euler = (0, 0, R(90 + 20 * x))
            self.put(w, f'forearm_{s}')
            self.put(sphere(f'armbagsnit_{s}', 0.014, tuple(el + V((0.065 * x, 0.0, 0))), M['trim'], seg=10, rings=6), f'forearm_{s}')
            g = 1.35 if stor_hand else 1.0
            # underarmsskydd med ås, band och glödlinje
            self.put(cone(f'handske_{s}', 0.058 * storlek * g, 0.08 * storlek * g, fa.length * 0.72, tuple(el.lerp(wr, 0.55)), M['arm'], rot=qf, seg=20), f'forearm_{s}')
            fwd = V((0, -1, 0))
            side = fa.normalized().cross(fwd).normalized()
            out = fwd - fa.normalized() * fwd.dot(fa.normalized())
            out.normalize()
            a0, a1 = el.lerp(wr, 0.25) + out * 0.064 * storlek * g, el.lerp(wr, 0.88) + out * 0.084 * storlek * g
            self.linje(f'armas_{s}', [a0, a0.lerp(a1, 0.5) + out * 0.006, a1], f'forearm_{s}', r=0.008, m=M['arm2'])
            self.linje(f'armglod_{s}', [a0 + side * 0.02, a1 + side * 0.026], f'forearm_{s}', r=0.0035, m=M['glod2'])
            for t in (0.3, 0.92):
                self.band(f'handskeband_{s}{t}', el.lerp(wr, t), (0.06 + 0.024 * t) * storlek * g, f'forearm_{s}', qf, t=0.008)
            self.put(cone(f'manschett_{s}', 0.07 * g, 0.09 * g, 0.05, tuple(el.lerp(wr, 0.97)), M['trim'], rot=qf, seg=20), f'forearm_{s}')
            # handen
            hd = wr + fa.normalized() * 0.065
            self.hand(s, hd, fa.normalized(), out, side, g, s in oppen)
            if stor_hand:
                for i in range(4):
                    kn = box(f'knoge_{s}{i}', (0.032, 0.05, 0.036), tuple(hd + side * (i - 1.5) * 0.034 + out * 0.055 + fa.normalized() * 0.02), M['trim'], bevel=0.01)
                    kn.rotation_euler = [R(a) for a in qf]
                    self.put(kn, f'hand_{s}')

    def hand(self, s, hd, d, out, side, g=1.0, oppen=False):
        M = self.M
        q = qrot(d)
        obs = []
        palm = box(f'handflata_{s}', (0.085 * g, 0.06 * g, 0.075 * g), tuple(hd), M['arm2'], bevel=0.018 * g)
        palm.rotation_euler = [R(a) for a in q]
        obs.append(palm)
        top = box(f'handrygg_{s}', (0.08 * g, 0.02, 0.06 * g), tuple(hd + out * 0.034 * g), M['arm'], bevel=0.008)
        top.rotation_euler = [R(a) for a in q]
        obs.append(top)
        for i in range(4):
            base = hd + d * 0.04 * g + side * (i - 1.5) * 0.021 * g
            if oppen:
                pts = [base, base + d * 0.045 * g, base + d * 0.08 * g - out * 0.01]
            else:  # krökta runt greppet
                pts = [base + out * 0.01, base + d * 0.035 * g + out * 0.005, base + d * 0.04 * g - out * 0.035 * g, base + d * 0.015 * g - out * 0.05 * g]
            obs.append(tube(f'finger_{s}{i}', pts, 0.0105 * g, M['arm2'], nsec=6))
            obs.append(sphere(f'knogplat_{s}{i}', 0.012 * g, tuple(base + out * 0.016 + d * 0.006), M['arm'], seg=8, rings=5))
        tb = hd - side * 0.05 * g * (1 if s == 'l' else -1) * 0 + side * (-0.045 if s == 'l' else 0.045) * g
        obs.append(tube(f'tumme_{s}', [tb, tb + d * 0.03 * g - out * 0.02, tb + d * 0.045 * g - out * 0.035], 0.012 * g, M['arm2'], nsec=6))
        self.put(group(f'hand_{s}', obs), f'hand_{s}')

    # ---------- ben: lameller på låret, knä med vinge, ås på smalbenet, ledad stövel
    def ben(self, storlek=1.0, stovel=True):
        M = self.M
        for s, x in (('l', 1), ('r', -1)):
            hp, kn, an = self.J[f'hip_{s}'], self.J[f'kn_{s}'], self.J[f'an_{s}']
            th, sh_ = kn - hp, an - kn
            q, q2 = qrot(th), qrot(sh_)
            for i in range(2):
                p = hp.lerp(kn, 0.48 + i * 0.26)
                rr = (0.1 - i * 0.006) * storlek
                self.put(cone(f'larlam_{s}{i}', rr, rr + 0.008, th.length * 0.3, tuple(p), M['arm2'] if i else M['arm'], rot=q, seg=20), f'thigh_{s}')
                self.band(f'larband_{s}{i}', p - th.normalized() * th.length * 0.15, rr + 0.004, f'thigh_{s}', q, t=0.005)
            # knä
            self.put(sphere(f'knaskal_{s}', 0.08 * storlek, tuple(kn + V((0, -0.05, 0.01))), M['arm'], scale=(1, 0.8, 1.1), seg=18, rings=12), f'shin_{s}')
            w = outline(f'knavinge_{s}', [(0, 0.07), (0.08, 0.03), (0.07, -0.07), (0, -0.04)], 0.016, (0, 0, 0), M['arm2'], bevel=0.005)
            w.location = tuple(kn + V((0.055 * x, -0.02, 0.0)))
            w.rotation_euler = (0, 0, R(90 + 15 * x))
            self.put(w, f'shin_{s}')
            self.put(cone(f'knaskiva_{s}', 0.032, 0.032, 0.014, tuple(kn + V((0, -0.115, 0.012))), M['trim'], rot=(90, 0, 0), seg=16), f'shin_{s}')
            self.put(crystal(f'knasten_{s}', 0.012, tuple(kn + V((0, -0.124, 0.012))), M['glod']), f'shin_{s}')
            self.put(cone(f'knaspets_{s}', 0.03, 0, 0.08, tuple(kn + V((0, -0.1, 0.09))), M['trim'], seg=6, scale=(1, 0.5, 1)), f'shin_{s}')
            # smalben med ås, band, nitar och glödlinje
            self.put(cone(f'benskydd_{s}', 0.098 * storlek, 0.078 * storlek, sh_.length * 0.78, tuple(kn.lerp(an, 0.5) + V((0, -0.01, 0))), M['arm'], rot=q2, seg=20, scale=(1, 0.95, 1)), f'shin_{s}')
            a0, a1 = kn.lerp(an, 0.18) + V((0, -0.1 * storlek, 0)), kn.lerp(an, 0.86) + V((0, -0.082 * storlek, 0))
            self.linje(f'benas_{s}', [a0, a0.lerp(a1, 0.5) + V((0, -0.008, 0)), a1], f'shin_{s}', r=0.009, m=M['arm2'])
            self.linje(f'benglod_{s}', [a0 + V((0.025 * x, 0.012, 0)), a1 + V((0.022 * x, 0.01, 0))], f'shin_{s}', r=0.0035, m=M['glod2'])
            for t in (0.22, 0.85):
                self.band(f'benband_{s}{t}', kn.lerp(an, t) + V((0, -0.01, 0)), (0.096 - 0.02 * t) * storlek, f'shin_{s}', q2, t=0.006)
            self.nitar(f'bennit_{s}', [kn.lerp(an, t) + V((0.075 * x * storlek, -0.05, 0)) for t in (0.35, 0.5, 0.65)], f'shin_{s}')
            if stovel:
                for i in range(3):  # tåplåtar som överlappar
                    b = box(f'taplat_{s}{i}', ((0.15 - i * 0.008) * storlek, 0.085, 0.07 - i * 0.012), tuple(an + V((0, -0.08 - i * 0.065, -0.035 - i * 0.012))), M['arm'] if i % 2 == 0 else M['arm2'], bevel=0.022)
                    b.rotation_euler = (R(8 + i * 6), 0, 0)
                    self.put(b, f'foot_{s}')
                    self.put(box(f'tapkant_{s}{i}', ((0.152 - i * 0.008) * storlek, 0.012, 0.012), tuple(an + V((0, -0.12 - i * 0.065, -0.005 - i * 0.02))), M['trim'], bevel=0.004), f'foot_{s}')
                self.put(box(f'sula_{s}', (0.16 * storlek, 0.3, 0.035), tuple(an + V((0, -0.08, -0.09))), M['metall'], bevel=0.012), f'foot_{s}')
                self.put(box(f'hal_{s}', (0.12 * storlek, 0.08, 0.1), tuple(an + V((0, 0.05, -0.06))), M['arm2'], bevel=0.02), f'foot_{s}')
                self.band(f'stovelkant_{s}', an + V((0, 0.0, 0.05)), 0.086 * storlek, f'shin_{s}', (0, 0, 0), t=0.011)
                self.band(f'stovelkant2_{s}', an + V((0, 0.0, 0.0)), 0.078 * storlek, f'shin_{s}', (0, 0, 0), t=0.007)
                self.put(box(f'spanne_{s}', (0.02, 0.04, 0.03), tuple(an + V((0.075 * x * storlek, -0.02, 0.0))), M['trim'], bevel=0.005), f'foot_{s}')

    # ---------- bälte: kedja, väskor med lock, skriftrulle, tabard med kanter och märke
    def balte(self, tabard=True, skort=0, tassetter=True):
        super().balte(tabard, skort, tassetter)
        M = self.M
        f = self.ws
        p = self.J['pelvis']
        self.band('baltekant1', p + V((0, 0, 0.03)), 0.186 * f, 'hips', (0, 0, 0), t=0.006, scale=(1, 0.78, 1))
        self.band('baltekant2', p + V((0, 0, -0.03)), 0.186 * f, 'hips', (0, 0, 0), t=0.006, scale=(1, 0.78, 1))
        self.nitar('baltenit', [V((math.sin(u) * 0.188 * f, -math.cos(u) * 0.188 * f * 0.78, p.z)) for u in (-1.4, -1.0, -0.6, 0.6, 1.0, 1.4)], 'hips', r=0.008)
        for x in (1, -1):
            self.put(box(f'fickalock{x}', (0.074, 0.065, 0.03), tuple(p + V((0.15 * x * f, -0.105 * f, -0.005))), M['lader'], rot=(10, 0, 30 * x), bevel=0.008), 'hips')
            self.put(box(f'fickspanne{x}', (0.016, 0.01, 0.022), tuple(p + V((0.15 * x * f - 0.02 * x, -0.14 * f, -0.02))), M['trim'], rot=(0, 0, 30 * x), bevel=0.003), 'hips')
        self.kedja('baltekedja', p + V((0.06, -0.15 * f, -0.03)), p + V((0.18, -0.08 * f, -0.06)), 'hips', n=8, sag=0.08)
        rulle = cone('skriftrulle', 0.022, 0.022, 0.16, tuple(p + V((-0.18 * f, -0.02, -0.08))), M['perg'], rot=(0, 10, 0), seg=12)
        self.put(rulle, 'hips')
        for dz in (-0.07, 0.07):
            self.put(cone(f'rullekapsyl{dz}', 0.026, 0.026, 0.02, tuple(p + V((-0.18 * f + dz * 0.17, -0.02, -0.08 + dz))), M['trim'], rot=(0, 10, 0), seg=12), 'hips')
        if tabard:
            for x in (1, -1):
                b = box(f'tabardsida{x}', (0.014, 0.03, 0.48), tuple(p + V((0.1 * f * x, -0.17 * f, -0.27))), M['trim'], rot=(-5, 0, 0), bevel=0.003)
                self.put(b, 'hips')
            if not self.d.get('monster'):
                em = self.emblem(self.d.get('tabardmarke', 'sol'), 'tabardmarke', size=0.8)
                self.put(group('tabardmarke', em, loc=tuple(p + V((0, -0.185 * f, -0.2))), rot=(-5, 0, 0)), 'hips')
            for i in range(5):  # tandad nederkant
                xx = (i - 2) * 0.04 * f
                t = outline(f'tabardtand{i}', [(-0.02 * f, 0), (0.02 * f, 0), (0, -0.05)], 0.02, (0, 0, 0), M['tyg'], bevel=0.002)
                t.location = tuple(p + V((xx, -0.185 * f, -0.535)))
                t.rotation_euler = (R(-5), 0, 0)
                self.put(t, 'hips')

    # ---------- ryggaggregat: kablar till bröstet, rör, fenor och nitar
    def ryggsack(self, typ='kraft'):
        super().ryggsack(typ)
        if typ != 'kraft':
            return
        M = self.M
        c = self.J['chest'] + V((0, 0.23 * self.ws, 0.02))
        obs = []
        for x in (1, -1):
            for j in range(3):
                obs.append(box(f'fena{x}{j}', (0.012, 0.08, 0.2 - j * 0.04), (0.175 * x * self.ws, 0.0, 0.05 - j * 0.02), M['arm'], bevel=0.004))
            for k in range(4):
                obs.append(sphere(f'packnit{x}{k}', 0.008, (0.15 * x * self.ws, 0.085, -0.14 + k * 0.09), M['trim'], seg=8, rings=5))
            obs.append(cone(f'ror{x}', 0.014, 0.014, 0.3, (0.07 * x * self.ws, 0.1, 0.0), M['metall'], seg=10))
        obs += self.emblem(self.d.get('ryggmarke', 'stjarna'), 'ryggmarke', size=0.6)
        for o in obs:
            if o.name.startswith('ryggmarke'):
                o.location = V((o.location.x, -o.location.y + 0.105, o.location.z + 0.02))
                o.rotation_euler = (o.rotation_euler[0], o.rotation_euler[1], o.rotation_euler[2] + math.pi)
        self.put(group('ryggdetalj', obs, loc=tuple(c)), 'chest')
        for x in (1, -1):  # kablar från aggregatet till bröstets sidor
            p0 = c + V((0.13 * x * self.ws, -0.05, -0.12))
            p2 = self.J['chest'] + V((0.2 * x * self.ws, -0.08, -0.12))
            self.put(tube(f'kabel{x}', curve(p0, (p0 + p2) / 2 + V((0.1 * x, 0.02, -0.08)), p2, 10), 0.012, M['metall'], nsec=8), 'chest')
            for t in (0.25, 0.5, 0.75):
                pp = bez(p0, (p0 + p2) / 2 + V((0.1 * x, 0.02, -0.08)), p2, t)
                self.put(sphere(f'kabelring{x}{t}', 0.016, tuple(pp), M['trim'], seg=8, rings=6, scale=(1, 1, 0.6)), 'chest')

    # ---------- mantel med foder, kantband och spännen
    def mantel(self, bredd=0.55, langd=1.25, m=None, fall=0.12):
        cols, rows = 14, 18
        top = self.J['chest'].z + 0.14 * self.hs

        def P(u, t, d=0.0):
            w = bredd * self.ws + t * 0.25
            xx = u * w
            yy = 0.2 * self.ws + t * fall + math.sin(u * 14 + t * 3) * 0.04 * (0.3 + t) + (u * u) * 0.25 * (1 - t) * -0.6 + d
            return V((xx, yy, top - t * langd * self.hs))

        def sheet(name, mat_, d, solid):
            bm = bmesh.new()
            vs = [[bm.verts.new(P(c / cols - 0.5, r_ / rows, d)) for c in range(cols + 1)] for r_ in range(rows + 1)]
            for r_ in range(rows):
                for c in range(cols):
                    bm.faces.new((vs[r_][c], vs[r_][c + 1], vs[r_ + 1][c + 1], vs[r_ + 1][c]))
            return self.put(_obj(name, bm, mat_, solid=solid, sub=1), 'chest')
        ob = sheet('mantel', m or self.M['tyg2'], 0.0, 0.012)
        sheet('mantelfoder', self.M['tyg'] if (m or self.M['tyg2']) is not self.M['tyg'] else self.M['tyg2'], -0.012, 0.006)
        M = self.M
        edge = [P(-0.5, t / 12, 0.004) for t in range(13)]
        self.put(tube('mantelkantv', edge, 0.008, M['trim'], nsec=6), 'chest')
        self.put(tube('mantelkanth', [P(0.5, t / 12, 0.004) for t in range(13)], 0.008, M['trim'], nsec=6), 'chest')
        self.put(tube('mantelkantn', [P(u / 14 - 0.5, 1.0, 0.004) for u in range(15)], 0.009, M['trim'], nsec=6), 'chest')
        for x in (1, -1):
            sp = self.J[f'sh_{"l" if x > 0 else "r"}'] + V((-0.08 * x, 0.12, 0.04))
            self.put(cone(f'mantelspanne{x}', 0.035, 0.035, 0.016, tuple(sp), M['trim'], rot=(70, 0, 0), seg=16), 'chest')
            self.put(crystal(f'mantelsten{x}', 0.014, tuple(sp + V((0, -0.01, 0.006))), M['glod']), 'chest')
        return ob
