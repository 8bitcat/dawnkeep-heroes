# Ritar animeansikten som bilder (ögon, bryn, mun) för hjältarnas huvuden: python tools/blender/ansikte.py [namn ...]
# Bilden läggs på huvudets framsida i hjalte.py: u = 0.5 + x/2.2, v = 0.5 + z/2.6 (huvudets enhetsmått, x åt figurens vänster).
import os, sys, math
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(__file__))
from hjaltar_data import HJALTAR, ORDNING

UT = os.path.join(os.path.dirname(__file__), 'ansikten')
S0 = 1024
SS = 4
S = S0 * SS


def rgb(h, a=255):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def mix(c1, c2, t, a=255):
    return tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3)) + (a,)


def mul(c, f, a=255):
    return tuple(max(0, min(255, int(c[i] * f))) for i in range(3)) + (a,)


def P(x, z):
    return ((0.5 + x / 2.2) * S, (0.5 - z / 2.6) * S)


def quad(a, c, b, n=24):
    return [((1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1])
            for t in (i / n for i in range(n + 1))]


FORM = {  # inre hörn, yttre hörn, topp, botten (ögats lokala mått, ex utåt)
    'mjuk': dict(i=(-0.17, -0.03), o=(0.205, 0.04), top=0.20, bot=-0.15, irx=0.112, irz=0.15),
    'skarp': dict(i=(-0.17, -0.01), o=(0.215, 0.07), top=0.15, bot=-0.10, irx=0.105, irz=0.145),
    'smal': dict(i=(-0.17, 0.0), o=(0.22, 0.08), top=0.115, bot=-0.075, irx=0.105, irz=0.14),
}
BRYN = {'arg': (0.19, 0.34, 0.02), 'lugn': (0.27, 0.30, 0.03), 'hog': (0.31, 0.29, 0.05)}
EX, EZ = 0.40, -0.13  # ögonens mitt

# Uttrycken (Carl 18 dec: «mer mun och detaljer i ansiktet som visar arg, glad … precis som anime»).
# top/bot: ögats höjd, lut: övre lockets lutning ned mot mitten (arg), iris: irisens storlek, stang: stängda ögon,
# bryn: (inre z, yttre z, båge), bt: brynens tjocklek, mun: munform, tecken: animetecken (ilska, svett, rodnad, glans).
UTTRYCK = {
    'neutral': dict(),
    'blunk': dict(stang='blunk'),
    'arg': dict(top=0.7, bot=0.92, lut=0.07, iris=0.86, bryn=(0.10, 0.37, -0.03), bt=1.6, mun='arg', tecken=['ilska']),
    'skrik': dict(top=1.12, bot=1.12, iris=0.68, bryn=(0.12, 0.39, -0.01), bt=1.6, mun='skrik', tecken=['ilska', 'streck_skrik']),
    'glad': dict(stang='glad', bryn=(0.31, 0.31, 0.07), mun='glad', tecken=['rodnad']),
    'seger': dict(top=1.05, iris=1.0, stjarnor=True, bryn=(0.29, 0.32, 0.06), mun='glad', tecken=['rodnad', 'glans']),
    'ont': dict(stang='ont', bryn=(0.36, 0.22, 0.0), bt=1.3, mun='bita', tecken=['svett']),
    'fokus': dict(top=0.74, bot=0.95, lut=0.04, iris=0.95, glod=True, bryn=(0.14, 0.35, -0.02), bt=1.4, mun='bestamd_tand'),
}


def ogon(img, d, side, U=None):
    U = U or {}
    f = dict(FORM[d['ogonform']])
    f['top'] *= U.get('top', 1.0); f['bot'] *= U.get('bot', 1.0)
    f['irx'] *= U.get('iris', 1.0); f['irz'] *= U.get('iris', 1.0)
    k = d['kvinna']
    m = side  # +1 figurens vänstra öga (bildens högra sida), -1 högra

    def g(ex, ez):
        return P(EX * m + ex * m * 1.15, EZ + ez * 1.15)
    zi, zo = f['i'][1], f['o'][1]
    upper = quad(f['i'], (0.0, 2 * f['top'] - 0.5 * (zi + zo)), f['o'])
    lower = quad(f['o'], (0.02, 2 * f['bot'] - 0.5 * (zi + zo)), f['i'])
    if U.get('lut'):  # arg: övre locket sänks mot näsan
        n0 = len(upper) - 1
        upper = [(p[0], p[1] - U['lut'] * (1 - j / n0) ** 1.3) for j, p in enumerate(upper)]
    fr = rgb(d['frans'])
    W = lambda w: max(1, int(w * S / 2.2))
    if U.get('stang'):
        dr = ImageDraw.Draw(img)
        st = U['stang']
        if st == 'glad':  # ^ ^ : uppåtböjd båge
            c = quad((f['i'][0] - 0.01, f['i'][1] - 0.03), (0.02, f['top'] * 1.5), (f['o'][0] + 0.01, f['o'][1] - 0.02), 24)
        elif st == 'blunk':  # stängt, lite nedåtböjt
            c = quad(f['i'], (0.02, f['bot'] * 0.55), f['o'], 24)
        else:  # ont: > <  (spetsen mot näsan)
            yt, yb = (f['o'][0], f['top'] * 0.75), (f['o'][0] - 0.02, f['bot'] * 0.9)
            mid = (f['i'][0] + 0.02, -0.02)
            for a_, b_ in ((yt, mid), (mid, yb)):
                dr.line([g(*a_), g(*b_)], fill=fr, width=W(0.036))
            c = None
        if c:
            n = len(c)
            for j in range(n - 1):
                t = j / (n - 1)
                dr.line([g(*c[j]), g(*c[j + 1])], fill=fr, width=W(0.022 + 0.022 * math.sin(t * math.pi) + (0.006 if k else 0)))
            if k and st == 'glad':
                p = c[-1]
                dr.polygon([g(p[0] - 0.01, p[1]), g(p[0] + 0.06, p[1] + 0.05), g(p[0] + 0.01, p[1] + 0.03)], fill=fr)
        bryn(img, d, g, U)
        return
    shape = [g(*p) for p in upper + lower[1:-1]]
    # ögonvitan
    mask = Image.new('L', (S, S), 0)
    ImageDraw.Draw(mask).polygon(shape, fill=255)
    lay = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    dl = ImageDraw.Draw(lay)
    dl.polygon(shape, fill=(252, 248, 244, 255))
    # iris med övertoning: mörk upptill, ljus nedtill
    ic = rgb(d['ogon'])
    if U.get('glod'):
        ic = mix(ic, (255, 255, 255), 0.3)
    cx, cz = 0.015, -0.005
    rx, rz = f['irx'], f['irz']
    x0, y0 = g(cx - rx * m, cz + rz)
    x1, y1 = g(cx + rx * m, cz - rz)
    x0, x1 = min(x0, x1), max(x0, x1)
    dl.ellipse([x0, y0, x1, y1], fill=mul(ic, 0.32))
    ix0, iy0 = g(cx - rx * 0.86 * m, cz + rz * 0.88)
    ix1, iy1 = g(cx + rx * 0.86 * m, cz - rz * 0.88)
    ix0, ix1 = min(ix0, ix1), max(ix0, ix1)
    gm = Image.new('L', (S, S), 0)
    ImageDraw.Draw(gm).ellipse([ix0, iy0, ix1, iy1], fill=255)
    gr = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    dg = ImageDraw.Draw(gr)
    for y in range(int(iy0), int(iy1) + 1):
        t = min(1.0, max(0.0, (y - iy0) / max(1, iy1 - iy0)))
        c = mix(mul(ic, 0.5), mix(ic, (255, 255, 255), 0.45), t ** 1.4)
        dg.line([(ix0, y), (ix1, y)], fill=c)
    lay.paste(gr, (0, 0), gm)
    # ljusare båge nedtill i irisen
    dl.chord([ix0 + (ix1 - ix0) * 0.12, iy0 + (iy1 - iy0) * 0.45, ix1 - (ix1 - ix0) * 0.12, iy1 - (iy1 - iy0) * 0.04], 20, 160,
             fill=mix(ic, (255, 255, 255), 0.6, 170))
    # pupill
    px0, py0 = g(cx - rx * 0.42 * m, cz + rz * 0.48)
    px1, py1 = g(cx + rx * 0.42 * m, cz - rz * 0.40)
    px0, px1 = min(px0, px1), max(px0, px1)
    # strimmor i irisen, från pupillen och utåt
    pcx, pcy = (px0 + px1) / 2, (py0 + py1) / 2
    for j in range(22):
        a = j * 2 * math.pi / 22 + 0.1
        r0x, r0y = (px1 - px0) * 0.55, (py1 - py0) * 0.55
        r1x, r1y = (ix1 - ix0) * 0.47, (iy1 - iy0) * 0.47
        col = mix(ic, (255, 255, 255), 0.5, 110) if j % 2 else mul(ic, 0.4, 120)
        dl.line([(pcx + math.cos(a) * r0x, pcy + math.sin(a) * r0y), (pcx + math.cos(a) * r1x, pcy + math.sin(a) * r1y)], fill=col, width=max(1, int(S * 0.0016)))
    # ljus ring runt pupillen, sedan pupillen
    gx, gy = (px1 - px0) * 0.28, (py1 - py0) * 0.28
    dl.ellipse([px0 - gx, py0 - gy, px1 + gx, py1 + gy], outline=mix(ic, (255, 255, 255), 0.55, 150), width=max(1, int(S * 0.003)))
    dl.ellipse([px0, py0, px1, py1], fill=mul(ic, 0.14))
    # ögonlockets skugga upptill
    sh = [g(p[0], p[1] - 0.055) for p in upper[::-1]] + [g(*p) for p in upper]
    sl = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(sl).polygon(sh, fill=mul(rgb(d['frans']), 1.0, 120))
    lay = Image.alpha_composite(lay, sl)
    dl = ImageDraw.Draw(lay)
    # glansprickar
    if U.get('stjarnor'):  # glittrande stjärnögon
        for (hx, hz, r) in ((-0.03, 0.04, 0.075), (0.055, -0.065, 0.035)):
            pts = []
            for j in range(8):
                rr_ = r if j % 2 == 0 else r * 0.3
                a_ = j * math.pi / 4
                pts.append(g(cx + hx + math.sin(a_) * rr_, cz + hz + math.cos(a_) * rr_))
            dl.polygon(pts, fill=(255, 255, 255, 255))
    else:
        for (hx, hz, hr, hz2) in ((-0.045, 0.055, 0.036, 0.046), (0.05, -0.07, 0.017, 0.017), (0.035, 0.07, 0.01, 0.01)):
            a0, b0 = g(cx + (hx - hr) * 1, cz + hz + hz2)
            a1, b1 = g(cx + (hx + hr) * 1, cz + hz - hz2)
            dl.ellipse([min(a0, a1), b0, max(a0, a1), b1], fill=(255, 255, 255, 255))
    out = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    out.paste(lay, (0, 0), mask)
    img.alpha_composite(out)
    dr = ImageDraw.Draw(img)
    fr = rgb(d['frans'])
    # övre fransrad: tjockare utåt, med vinge
    n = len(upper)
    top = []
    bottom = []
    for j, p in enumerate(upper):
        t = j / (n - 1)
        th = 0.014 + 0.032 * t ** 1.3 + (0.008 if k else 0)
        top.append(g(p[0], p[1] + th))
        bottom.append(g(p[0], p[1] - 0.006))
    wing = (f['o'][0] + (0.06 if k else 0.035), f['o'][1] + (0.045 if k else 0.018))
    dr.polygon(top + [g(*wing)] + bottom[::-1], fill=fr)
    if k:  # fransar
        for (t, dx, dz) in ((0.78, 0.035, 0.07), (0.9, 0.055, 0.06)):
            p = upper[int(t * (n - 1))]
            dr.polygon([g(p[0] - 0.015, p[1] + 0.02), g(p[0] + dx, p[1] + dz), g(p[0] + 0.015, p[1] + 0.025)], fill=fr)
        # veck ovanför ögat
        crease = [g(p[0] * 0.9 + 0.01, p[1] + 0.07) for p in upper[4:-2]]
        dr.line(crease, fill=mul(rgb(d['hud']), 0.72), width=int(0.008 * S / 2.2))
    # nedre linje, bara yttre delen
    lw = []
    for j, p in enumerate(lower[: len(lower) // 2]):
        t = j / (len(lower) // 2)
        lw.append((g(*p), 0.011 * (1 - t)))
    for (a, wa), (b, wb) in zip(lw, lw[1:]):
        dr.line([a, b], fill=mul(fr, 1.3), width=max(1, int(wa * S / 2.2)))
    bryn(img, d, g, U)


def bryn(img, d, g, U):
    dr = ImageDraw.Draw(img)
    zi_b, zo_b, arch = U.get('bryn') or BRYN[d['bryn']]
    bt = U.get('bt', 1.0)
    bi, bo = (-0.14 - (0.03 if zi_b < 0.16 else 0), zi_b), (0.23, zo_b)
    mid = ((bi[0] + bo[0]) / 2, (bi[1] + bo[1]) / 2 + arch)
    c = quad(bi, mid, bo, 18)
    up_ = [g(p[0], p[1] + 0.03 * bt * (1 - j / 18) + 0.006 * bt) for j, p in enumerate(c)]
    dn_ = [g(p[0], p[1] - 0.004 * bt) for p in c]
    dr.polygon(up_ + dn_[::-1], fill=mul(rgb(d['har']), 0.55) if d['har'] not in ('#eeeaf6', '#e4e4ee') else mul(rgb(d['har']), 0.7))
    if zi_b < 0.16:  # arg: ett veck mellan brynen
        dr.line([g(-0.2, zi_b - 0.02), g(-0.24, zi_b + 0.08)], fill=mul(rgb(d['hud']), 0.72), width=max(1, int(0.012 * S / 2.2)))


def klipp(img, form, rita):
    """Ritar rita(draw) i ett eget lager och klipper det till polygonen form (bildkoordinater)."""
    mask = Image.new('L', (S, S), 0)
    ImageDraw.Draw(mask).polygon(form, fill=255)
    lay = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    rita(ImageDraw.Draw(lay))
    ut = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    ut.paste(lay, (0, 0), mask)
    img.alpha_composite(ut)


def stor_mun(img, d, typ):
    """Animemunnar: öppna med mörk mun, tunga och tandrader, eller sammanbitna tänder."""
    hud = rgb(d['hud'])
    dr = ImageDraw.Draw(img)
    W = lambda w: max(1, int(w * S / 2.2))
    linje = mul(hud, 0.38)
    inne, tunga, tand = rgb('#5a1622'), rgb('#e0707c'), rgb('#fffaf2')
    cx = 0.015
    SX, SZ = 1.45, 1.4

    def PP(x, z):  # större munnar, skalade kring munnens mitt
        return P(cx + (x - cx) * SX, -0.80 + (z + 0.80) * SZ)
    if typ in ('skrik', 'glad', 'arg'):
        if typ == 'skrik':  # stor, nästan rund
            up = quad((cx - 0.17, -0.71), (cx, -0.66), (cx + 0.17, -0.71), 20)
            lo = quad((cx + 0.17, -0.71), (cx, -1.07), (cx - 0.17, -0.71), 20)
        elif typ == 'glad':  # D-form: rak överkant, rund underkant, mungiporna uppåt
            up = quad((cx - 0.19, -0.70), (cx, -0.76), (cx + 0.19, -0.70), 20)
            lo = quad((cx + 0.19, -0.70), (cx, -1.02), (cx - 0.19, -0.70), 20)
        else:  # arg: bred och kantig, mungiporna nedåt
            up = [(cx - 0.19, -0.77), (cx - 0.1, -0.71), (cx + 0.1, -0.71), (cx + 0.19, -0.77)]
            lo = [(cx + 0.19, -0.77), (cx + 0.12, -0.95), (cx - 0.12, -0.95), (cx - 0.19, -0.77)]
        form = [PP(*p) for p in up + lo[1:-1]]

        def rita(dl):
            dl.polygon(form, fill=inne)
            # tungan längst ner
            a0, b0 = PP(cx - 0.13, -0.86 if typ != 'arg' else -0.88)
            a1, b1 = PP(cx + 0.13, -1.12)
            dl.ellipse([a0, b0, a1, b1], fill=tunga)
            dl.line([PP(cx, -0.9), PP(cx, -0.98)], fill=mul(tunga, 0.8), width=W(0.008))
            # övre tandrad
            dl.polygon([PP(cx - 0.3, -0.6), PP(cx + 0.3, -0.6), PP(cx + 0.3, -0.745 if typ != 'arg' else -0.765), PP(cx - 0.3, -0.745 if typ != 'arg' else -0.765)], fill=tand)
            if typ == 'arg':  # nedre tandrad och små huggtänder
                dl.polygon([PP(cx - 0.3, -0.92), PP(cx + 0.3, -0.92), PP(cx + 0.3, -1.0), PP(cx - 0.3, -1.0)], fill=tand)
                for x in (-0.09, 0.09):
                    dl.polygon([PP(cx + x - 0.025, -0.76), PP(cx + x + 0.025, -0.76), PP(cx + x, -0.81)], fill=tand)
        klipp(img, form, rita)
        dr = ImageDraw.Draw(img)
        dr.line(form + [form[0]], fill=linje, width=W(0.022), joint='curve')
    elif typ in ('bita', 'bestamd_tand'):
        b = 0.17 if typ == 'bita' else 0.11
        h = 0.065 if typ == 'bita' else 0.042
        z0 = -0.81
        lyft = 0.0 if typ == 'bita' else 0.03  # bestämd: ena mungipan upp
        up = quad((cx - b, z0 + h - 0.01), (cx, z0 + h + 0.012), (cx + b, z0 + h + lyft), 12)
        lo = quad((cx + b, z0 - h + lyft), (cx, z0 - h - 0.02), (cx - b, z0 - h + 0.01), 12)
        form = [PP(*p) for p in up + lo]

        def rita(dl):
            dl.polygon(form, fill=tand)
            dl.line([PP(cx - b, z0), PP(cx + b, z0 + lyft * 0.5)], fill=mul(tand, 0.62), width=W(0.009))
            n = 7 if typ == 'bita' else 5
            for j in range(1, n):
                x = cx - b + 2 * b * j / n
                dl.line([PP(x, z0 + h + 0.02), PP(x, z0 - h - 0.02)], fill=mul(tand, 0.7), width=W(0.006))
        klipp(img, form, rita)
        dr = ImageDraw.Draw(img)
        dr.line(form + [form[0]], fill=linje, width=W(0.02), joint='curve')
        if typ == 'bita':  # spända mungipor
            for m in (1, -1):
                dr.line([PP(cx + m * b, z0), PP(cx + m * (b + 0.04), z0 - 0.03)], fill=linje, width=W(0.012))


def tecken(img, d, lista):
    """Animetecken: ilskeådra, svettdroppe, rodnad, glans och fartstreck."""
    dr = ImageDraw.Draw(img)
    W = lambda w: max(1, int(w * S / 2.2))
    if 'ilska' in lista:  # 💢 på tinningen
        cx, cz, r = 0.7, 0.22, 0.1
        for kv in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
            x0, z0 = cx + kv[0] * r * 0.25, cz + kv[1] * r * 0.25
            pts = quad((x0, z0 + kv[1] * r * 0.75), (x0 + kv[0] * r * 0.05, z0 + kv[1] * r * 0.05), (x0 + kv[0] * r * 0.75, z0), 10)
            dr.line([P(*p) for p in pts], fill=rgb('#d81e2e'), width=W(0.028), joint='curve')
    if 'svett' in lista:  # droppe vid tinningen
        cx, cz = -0.74, 0.12
        pts = [P(cx, cz + 0.13)] + [P(cx + math.sin(a) * 0.055, cz - 0.02 + math.cos(a) * 0.065) for a in (i * math.pi / 10 + math.pi * 0.5 for i in range(11))]
        dr.polygon(pts, fill=rgb('#a8dcff'))
        dr.line(pts + [pts[0]], fill=rgb('#4a8ac8'), width=W(0.01))
        a0, b0 = P(cx - 0.02, cz + 0.0)
        a1, b1 = P(cx + 0.005, cz - 0.045)
        dr.ellipse([a0, b0, a1, b1], fill=(255, 255, 255, 255))
    if 'rodnad' in lista and 'rodnad' not in d['extra']:
        lay = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        dl = ImageDraw.Draw(lay)
        for m in (1, -1):
            x0, y0 = P(m * 0.42 - 0.13, -0.38)
            x1, y1 = P(m * 0.42 + 0.13, -0.48)
            dl.ellipse([min(x0, x1), y0, max(x0, x1), y1], fill=(255, 110, 120, 80))
            for j in range(3):
                dl.line([P(m * 0.42 - 0.06 + j * 0.05, -0.405), P(m * 0.42 - 0.085 + j * 0.05, -0.455)], fill=(230, 90, 100, 160), width=W(0.008))
        img.alpha_composite(lay)
    if 'streck_skrik' in lista:  # skuggstreck under ögonen när hjälten vrålar
        for m in (1, -1):
            for j in range(3):
                x = m * (0.3 + j * 0.07)
                dr.line([P(x, -0.31), P(x + m * 0.02, -0.37)], fill=mul(rgb(d['hud']), 0.62), width=W(0.01))


def monster(d, u='neutral'):
    """Animemonster: vinklade glödande ögon med kattpupill, tunga brynvalkar, brett flin med vassa tänder."""
    hud = rgb(d['hud'])
    img = Image.new('RGBA', (S, S), hud)
    dr = ImageDraw.Draw(img)
    W = lambda w: max(1, int(w * S / 2.2))
    svart = rgb('#140a0c')
    mork = mul(hud, 0.55)
    # mörkare fält runt ögonen och streck på kinderna
    for m in (1, -1):
        for j in range(3):
            z = -0.36 - j * 0.09
            dr.polygon([P(m * (0.58 - j * 0.03), z), P(m * (0.9 - j * 0.02), z + 0.05), P(m * (0.88 - j * 0.02), z + 0.01)], fill=rgb('#7a2a5a'))
        # ögat: rak, sned överkant, rundad underkant
        eye = [P(m * 0.16, -0.12), P(m * 0.62, 0.06), P(m * 0.6, -0.08)] + [P(m * (0.6 - 0.44 * t), -0.08 - 0.12 * math.sin(t * math.pi) - 0.04 * t) for t in (i / 10 for i in range(1, 11))]
        if u in ('ont', 'blunk', 'dod'):
            if u == 'dod':  # X-ögon
                for a_, b_ in (((0.22, 0.06), (0.56, -0.24)), ((0.56, 0.06), (0.22, -0.24))):
                    dr.line([P(m * a_[0], a_[1]), P(m * b_[0], b_[1])], fill=svart, width=W(0.045))
            elif u == 'ont':  # > <
                dr.line([P(m * 0.6, 0.06), P(m * 0.2, -0.08)], fill=svart, width=W(0.045))
                dr.line([P(m * 0.2, -0.08), P(m * 0.6, -0.2)], fill=svart, width=W(0.045))
            else:
                dr.line([P(m * 0.16, -0.12), P(m * 0.4, -0.16), P(m * 0.62, 0.0)], fill=svart, width=W(0.04), joint='curve')
            dr.polygon([P(m * 0.08, -0.02 + (0.06 if u == 'ont' else 0)), P(m * 0.7, 0.2), P(m * 0.72, 0.3), P(m * 0.1, 0.08 + (0.06 if u == 'ont' else 0))], fill=mork)
            continue
        dr.polygon(eye, fill=rgb('#2a0a10'))
        mask = Image.new('L', (S, S), 0)
        ImageDraw.Draw(mask).polygon(eye, fill=255)
        lay = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        dl = ImageDraw.Draw(lay)
        ic = rgb(d['ogon'])
        cx, cz = m * 0.4, -0.1
        x0, y0 = P(cx - 0.1, cz + 0.13)
        x1, y1 = P(cx + 0.1, cz - 0.13)
        for y in range(int(y0), int(y1) + 1):
            t = min(1, max(0, (y - y0) / (y1 - y0)))
            dl.line([(x0, y), (x1, y)], fill=mix(rgb('#ff6a10'), mix(ic, (255, 255, 255), 0.5), t))
        im2 = Image.new('L', (S, S), 0)
        ImageDraw.Draw(im2).ellipse([x0, y0, x1, y1], fill=255)
        iris = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        iris.paste(lay, (0, 0), im2)
        di = ImageDraw.Draw(iris)
        pw = 0.01 if u == 'skrik' else 0.022
        di.polygon([P(cx, cz + 0.12), P(cx + pw, cz), P(cx, cz - 0.12), P(cx - pw, cz)], fill=svart)  # kattpupill
        a0, b0 = P(cx - 0.05, cz + 0.07)
        a1, b1 = P(cx - 0.02, cz + 0.035)
        di.ellipse([min(a0, a1), b0, max(a0, a1), b1], fill=(255, 255, 255, 255))
        out = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        out.paste(iris, (0, 0), mask)
        img.alpha_composite(out)
        dr = ImageDraw.Draw(img)
        dr.line(eye + [eye[0]], fill=svart, width=W(0.024), joint='curve')
        # brynvalk, sned nedåt mot mitten
        dr.polygon([P(m * 0.08, -0.02), P(m * 0.7, 0.2), P(m * 0.72, 0.3), P(m * 0.1, 0.08)], fill=mork)
    # flinet
    lz = {'skrik': -1.75, 'ont': -0.8, 'dod': -0.92}.get(u, -1.08)
    uz = {'skrik': -0.56, 'ont': -0.62}.get(u, -0.66)
    up = quad((-0.62, -0.46), (0.0, uz), (0.66, -0.4), 30)
    lo = quad((0.66, -0.4), (0.05, lz), (-0.62, -0.46), 30)
    dr.polygon(up + lo[1:], fill=rgb('#2a0810'))
    # tungan
    if u == 'skrik':
        dr.polygon([P(*p) for p in quad((-0.26, -1.0), (0.05, -0.86), (0.34, -0.98), 12) + quad((0.34, -0.98), (0.05, -1.14), (-0.26, -1.0), 12)[1:]], fill=rgb('#a8304a'))
    elif u != 'ont':
        dr.polygon([P(*p) for p in quad((-0.2, -0.86), (0.05, -0.7), (0.3, -0.84), 12) + quad((0.3, -0.84), (0.05, -0.98), (-0.2, -0.86), 12)[1:]], fill=rgb('#a8304a'))
    tand = rgb('#f6eed6')
    for i in range(11):  # övre tänder
        t0, t1 = i / 11, (i + 1) / 11
        a = up[int(t0 * 30)]
        b = up[int(t1 * 30)]
        mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        L = 0.09 + (0.07 if i in (2, 8) else 0.0)
        dr.polygon([P(*a), P(*b), P(mid[0], mid[1] - L)], fill=tand)
    lo2 = quad((-0.5, -0.62), (0.03, lz + 0.08), (0.56, -0.56), 30)
    for i in range(9):  # nedre tänder
        a = lo2[int(i / 9 * 30)]
        b = lo2[int((i + 1) / 9 * 30)]
        mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        L = 0.08 + (0.06 if i in (1, 7) else 0.0)
        dr.polygon([P(*a), P(*b), P(mid[0], mid[1] + L)], fill=tand)
    dr.line([P(*p) for p in up + lo[1:]] + [P(*up[0])], fill=svart, width=W(0.02), joint='curve')
    if u == 'dod':  # tungan hänger ut
        dr.polygon([P(*p) for p in quad((0.08, -0.82), (0.22, -1.3), (0.36, -0.8), 14)], fill=rgb('#c04060'))
        dr.line([P(0.22, -0.86), P(0.22, -1.1)], fill=rgb('#802038'), width=W(0.012))
    if u == 'skrik':  # ådror i pannan
        for m in (1, -1):
            dr.line([P(m * 0.3, 0.5), P(m * 0.36, 0.38), P(m * 0.3, 0.28)], fill=rgb('#2a5a30'), width=W(0.02), joint='curve')
    # panntecken
    dr.polygon([P(0, 0.62), P(0.08, 0.42), P(0, 0.3), P(-0.08, 0.42)], fill=rgb('#7a2a5a'))
    return img.resize((S0, S0), Image.LANCZOS)


def ansikte(namn, u='neutral'):
    d = HJALTAR[namn]
    if d.get('art'):  # Gröndalsängarnas monster ritas i ansikte_djur.py
        from ansikte_djur import djur
        return djur(d, u)
    U = UTTRYCK[u] if not d.get('monster') else {}
    if d.get('monster'):
        return monster(d, u)
    hud = rgb(d['hud'])
    img = Image.new('RGBA', (S, S), hud)
    # mjuk skugga mot sidorna och under luggen, glans på näsryggen och kinderna
    sk = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    ds = ImageDraw.Draw(sk)
    sc = mul(hud, 0.84, 80)
    for m in (1, -1):
        ds.polygon([P(m * 0.78, 0.6), P(m * 1.3, 0.6), P(m * 1.3, -1.4), P(m * 0.5, -1.4), P(m * 0.62, -0.7)], fill=sc)
    ds.polygon([P(-1.3, 0.62), P(1.3, 0.62), P(1.3, 1.4), P(-1.3, 1.4)], fill=mul(hud, 0.78, 90))
    img.alpha_composite(sk.filter(ImageFilter.GaussianBlur(SS * 40)))
    gl = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    dg = ImageDraw.Draw(gl)
    for (x, z, rx, rz) in ((0.0, -0.36, 0.018, 0.035),):
        a, b = P(x - rx, z + rz)
        c, e = P(x + rx, z - rz)
        dg.ellipse([a, b, c, e], fill=(255, 250, 240, 110))
    img.alpha_composite(gl.filter(ImageFilter.GaussianBlur(SS * 2)))
    dr = ImageDraw.Draw(img)
    for side in (1, -1):
        ogon(img, d, side, U)
    dr = ImageDraw.Draw(img)
    W = lambda w: max(1, int(w * S / 2.2))
    # näsa: en kort skuggstreck och en liten glans
    dr.line([P(0.04, -0.40), P(0.005, -0.49)], fill=mul(hud, 0.74), width=W(0.016))
    # mun
    mm = d['mun']
    mc = mul(hud, 0.42)

    def Pm(x, z):  # vanliga munnar 1,5 gånger bredare än förut
        return P(x * 2.0 + 0.007, -0.80 + (z + 0.80) * 1.5)

    def Wm(w):
        return W(w * 1.7)
    if U.get('mun') and mm != 'dold':
        stor_mun(img, d, U['mun'])
        mm = None
    if mm == 'dold' and U.get('mun') in ('skrik', 'arg', 'glad'):  # masken: munnen syns som en grop i tyget
        mm = 'dold_oppen'
    if mm == 'lugn':
        dr.line([Pm(*p) for p in quad((-0.08, -0.79), (0.0, -0.81), (0.08, -0.79), 10)], fill=mc, width=Wm(0.014))
    elif mm == 'bestamd':
        dr.line([Pm(*p) for p in quad((-0.09, -0.78), (0.0, -0.77), (0.09, -0.785), 10)], fill=mc, width=Wm(0.016))
        dr.line([Pm(-0.03, -0.84), Pm(0.03, -0.84)], fill=mul(hud, 0.8), width=Wm(0.01))
    elif mm == 'flin':
        dr.line([Pm(*p) for p in quad((-0.08, -0.80), (0.02, -0.82), (0.10, -0.765), 10)], fill=mc, width=Wm(0.015))
    elif mm == 'dold':  # tygmask över nedre halvan av ansiktet
        mask = [P(-1.2, -0.36), P(-0.5, -0.33), P(0.0, -0.27), P(0.5, -0.33), P(1.2, -0.36), P(1.2, -1.4), P(-1.2, -1.4)]
        dr.polygon(mask, fill=rgb('#24242e'))
        dr.line([P(-1.2, -0.36), P(-0.5, -0.33), P(0.0, -0.27), P(0.5, -0.33), P(1.2, -0.36)], fill=rgb('#4a4c5e'), width=W(0.02))
        for x0 in (-0.3, 0.25):
            dr.line([P(x0, -0.5), P(x0 + 0.08, -0.8)], fill=rgb('#3a3c4a'), width=W(0.012))
    elif mm == 'dold_oppen':
        mask = [P(-1.2, -0.36), P(-0.5, -0.33), P(0.0, -0.27), P(0.5, -0.33), P(1.2, -0.36), P(1.2, -1.4), P(-1.2, -1.4)]
        dr.polygon(mask, fill=rgb('#24242e'))
        dr.line([P(-1.2, -0.36), P(-0.5, -0.33), P(0.0, -0.27), P(0.5, -0.33), P(1.2, -0.36)], fill=rgb('#4a4c5e'), width=W(0.02))
        hh = -1.0 if U['mun'] == 'skrik' else -0.93
        grop = quad((-0.11, -0.72), (0.0, -0.69), (0.11, -0.72), 10) + quad((0.11, -0.72), (0.0, hh), (-0.11, -0.72), 10)[1:]
        dr.polygon([P(*p) for p in grop], fill=rgb('#14141c'))
        dr.line([P(-0.3, -0.62), P(-0.14, -0.74)], fill=rgb('#3a3c4a'), width=W(0.012))
        dr.line([P(0.3, -0.62), P(0.14, -0.74)], fill=rgb('#3a3c4a'), width=W(0.012))
    elif mm == 'smil':
        pts = quad((-0.08, -0.775), (0.0, -0.785), (0.08, -0.775), 10) + quad((0.08, -0.775), (0.0, -0.87), (-0.08, -0.775), 10)[1:]
        dr.polygon([Pm(*p) for p in pts], fill=mul(rgb('#b04050'), 1.0))
        dr.polygon([Pm(*p) for p in quad((-0.04, -0.825), (0.0, -0.80), (0.04, -0.825), 8) + quad((0.04, -0.825), (0.0, -0.855), (-0.04, -0.825), 8)[1:]],
                   fill=rgb('#e07880'))
    lay = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    dl = ImageDraw.Draw(lay)
    ex = d['extra']
    if 'rodnad' in ex:
        for s in (1, -1):
            x0, y0 = P(s * 0.42 - 0.13, -0.38)
            x1, y1 = P(s * 0.42 + 0.13, -0.48)
            dl.ellipse([min(x0, x1), y0, max(x0, x1), y1], fill=(255, 110, 120, 70))
            for j in range(3):
                a = P(s * 0.42 - 0.06 + j * 0.05, -0.405)
                b = P(s * 0.42 - 0.085 + j * 0.05, -0.455)
                dl.line([a, b], fill=(230, 90, 100, 150), width=W(0.008))
    img.alpha_composite(lay.filter(ImageFilter.GaussianBlur(SS * 2)) if False else lay)
    dr = ImageDraw.Draw(img)
    if 'arr' in ex:  # ärr över figurens vänstra kind
        dr.line([P(0.55, -0.30), P(0.40, -0.52)], fill=rgb('#e48a7c'), width=W(0.018))
        for t in (0.3, 0.65):
            x = 0.55 - 0.15 * t
            z = -0.30 - 0.22 * t
            dr.line([P(x - 0.03, z - 0.01), P(x + 0.03, z + 0.01)], fill=rgb('#e48a7c'), width=W(0.01))
    if 'arr_nasa' in ex:
        dr.line([P(-0.32, -0.36), P(0.30, -0.44)], fill=rgb('#c87060'), width=W(0.02))
    if 'punkt' in ex:
        x0, y0 = P(-0.045, 0.52)
        x1, y1 = P(0.045, 0.43)
        dr.ellipse([x0, y0, x1, y1], fill=rgb('#d0342a'))
    if 'solmarke' in ex:
        dr.polygon([P(0, 0.56), P(0.05, 0.47), P(0, 0.38), P(-0.05, 0.47)], fill=rgb('#e8a820'))
    if 'streck' in ex:  # röda krigsstreck under ögonen
        for s in (1, -1):
            dr.polygon([P(s * 0.30, -0.33), P(s * 0.52, -0.30), P(s * 0.50, -0.35), P(s * 0.31, -0.37)], fill=rgb('#c82838'))
    tecken(img, d, U.get('tecken', []))
    return img.resize((S0, S0), Image.LANCZOS)


if __name__ == '__main__':
    os.makedirs(UT, exist_ok=True)
    JPG = os.path.join(UT, 'jpg')
    os.makedirs(JPG, exist_ok=True)
    MONSTER_U = ['neutral', 'blunk', 'skrik', 'ont', 'dod']
    for n in (sys.argv[1:] or ORDNING + ['tornling']):
        lista = MONSTER_U if HJALTAR[n].get('monster') else list(UTTRYCK)
        for u in lista:  # alla uttryck som jpg för arenan, det vanliga också som png för modellen
            im = ansikte(n, u)
            if u == 'neutral':
                im.save(os.path.join(UT, n + '.png'))
            im.convert('RGB').save(os.path.join(JPG, f'{n}-{u}.jpg'), quality=88)
        print('ANSIKTE', n, len(lista))
