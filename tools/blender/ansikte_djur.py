# Ansikten för Gröndalsängarnas monster (daggklump, gråtand, Gamle Bete): python tools/blender/ansikte_djur.py [glob wolf boar]
# Samma mått som ansikte.py: P(x, z) i huvudets enhetsmått, u = 0.5 + x/2.2, v = 0.5 + z/2.6 (x åt figurens vänster).
# monster.py lägger bilden på huvudet (gråtand: skalle + nos, Gamle Bete: skalle + trynskiva, daggklump: hela kroppen).
# Uttrycken är monstrens (samma som törnlingen): neutral, blunk, skrik, ont, dod. neutral sparas också som png för modellen.
import os, sys, math
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ansikte import P, quad, rgb, mix, mul, S, S0, SS, klipp, tecken
from hjaltar_data import HJALTAR

UT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ansikten')
UTTRYCK_M = ['neutral', 'blunk', 'skrik', 'ont', 'dod']


def W(w):
    return max(1, int(w * S / 2.2))


def linje(dr, pts, col, w):
    dr.line([P(*p) for p in pts], fill=col, width=W(w), joint='curve')
    r = W(w) / 2  # runda ändar
    for p in (pts[0], pts[-1]):
        x, y = P(*p)
        dr.ellipse([x - r, y - r, x + r, y + r], fill=col)


def oga(img, d, m, cx, cz, w, h, slant=0.0, lut=0.0, lock=None, iris=1.0, pupill='rund', liner=1.0, stang=None, glod=False):
    """Animeöga. m = +1 figurens vänstra öga (bildens högra sida). u utåt mot tinningen, v uppåt.
    slant: yttre hörnet högre (vasst), lut: övre locket sänks mot näsan (arg), lock: (v_inre, v_yttre) rak linje som skär av ögat (sur/halvstängd)."""
    fr = rgb(d['frans'])

    def g(u, v):
        return P(m * (cx + u), cz + v)
    inner, outer = (-w / 2, -slant), (w / 2, slant)
    up = quad(inner, (0.02 * w, h * 1.1), outer, 28)
    lo = quad(outer, (0.0, -h * 0.9), inner, 28)
    n = len(up) - 1
    if lut:
        up = [(u, v - lut * (1 - j / n) ** 1.3) for j, (u, v) in enumerate(up)]
    if lock:
        up = [(u, min(v, lock[0] + (lock[1] - lock[0]) * (u + w / 2) / w)) for u, v in up]
    dr = ImageDraw.Draw(img)
    if stang:
        if stang == 'blunk':
            c = quad(inner, (0.0, -h * 0.55), outer, 20)
            linje(dr, [(m * (cx + u), cz + v) for u, v in c], fr, 0.035 * liner)
        elif stang == 'ont':  # > < med spetsen mot näsan
            a, b, c = (w / 2, h * 0.42), (-w / 2 + 0.02, 0.0), (w / 2, -h * 0.42)
            linje(dr, [(m * (cx + u), cz + v) for u, v in (a, b, c)], fr, 0.042 * liner)
        elif stang == 'dod':  # X
            for a, b in (((-w * 0.38, h * 0.48), (w * 0.38, -h * 0.48)), ((w * 0.38, h * 0.48), (-w * 0.38, -h * 0.48))):
                linje(dr, [(m * (cx + a[0]), cz + a[1]), (m * (cx + b[0]), cz + b[1])], fr, 0.045 * liner)
        return
    shape = [g(*p) for p in up + lo[1:-1]]
    mask = Image.new('L', (S, S), 0)
    ImageDraw.Draw(mask).polygon(shape, fill=255)
    lay = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    dl = ImageDraw.Draw(lay)
    dl.polygon(shape, fill=(252, 248, 244, 255))
    ic = rgb(d['ogon'])
    rx, rz = w * 0.26 * iris, h * 0.62 * iris
    icx, icz = 0.01, -0.01 * h
    x0, y0 = g(icx - rx, icz + rz)
    x1, y1 = g(icx + rx, icz - rz)
    x0, x1 = min(x0, x1), max(x0, x1)
    dl.ellipse([x0, y0, x1, y1], fill=mul(ic, 0.3))
    ix0, iy0, ix1, iy1 = x0 + (x1 - x0) * 0.07, y0 + (y1 - y0) * 0.06, x1 - (x1 - x0) * 0.07, y1 - (y1 - y0) * 0.06
    gm = Image.new('L', (S, S), 0)
    ImageDraw.Draw(gm).ellipse([ix0, iy0, ix1, iy1], fill=255)
    gr = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    dg = ImageDraw.Draw(gr)
    topp = mix(rgb('#ff5a10'), ic, 0.35) if glod else mul(ic, 0.45)
    for y in range(int(iy0), int(iy1) + 1):
        t = min(1.0, max(0.0, (y - iy0) / max(1, iy1 - iy0)))
        dg.line([(ix0, y), (ix1, y)], fill=mix(topp, mix(ic, (255, 255, 255), 0.5), t ** 1.3))
    lay.paste(gr, (0, 0), gm)
    pcx, pcy = (ix0 + ix1) / 2, (iy0 + iy1) / 2
    pw, ph = (ix1 - ix0), (iy1 - iy0)
    if pupill == 'slit':
        dl.polygon([(pcx, pcy - ph * 0.46), (pcx + pw * 0.11, pcy), (pcx, pcy + ph * 0.46), (pcx - pw * 0.11, pcy)], fill=mul(ic, 0.1))
    else:
        s = 0.3 if pupill == 'liten' else 0.42
        dl.ellipse([pcx - pw * s / 2, pcy - ph * s / 2, pcx + pw * s / 2, pcy + ph * s / 2], fill=mul(ic, 0.12))
        dl.ellipse([pcx - pw * (s / 2 + 0.07), pcy - ph * (s / 2 + 0.07), pcx + pw * (s / 2 + 0.07), pcy + ph * (s / 2 + 0.07)],
                   outline=mix(ic, (255, 255, 255), 0.5, 150), width=max(1, int(S * 0.0025)))
    # skugga från ögonlocket
    sh = [g(u, v - h * 0.28) for u, v in up[::-1]] + [g(*p) for p in up]
    sl = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(sl).polygon(sh, fill=mul(fr, 1.0, 110))
    lay = Image.alpha_composite(lay, sl)
    dl = ImageDraw.Draw(lay)
    # glansprickar (ljuset uppifrån vänster i bilden)
    for fx, fy, fs in ((-0.3, -0.3, 0.3), (0.28, 0.3, 0.13)):
        hx, hy, hr = pcx + pw * fx, pcy + ph * fy, pw * fs
        dl.ellipse([hx - hr, hy - hr * 1.1, hx + hr, hy + hr * 1.1], fill=(255, 255, 255, 255))
    out = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    out.paste(lay, (0, 0), mask)
    img.alpha_composite(out)
    dr = ImageDraw.Draw(img)
    # övre ögonlinje: tjockare utåt, med vinge
    top, bot = [], []
    for j, (u, v) in enumerate(up):
        t = j / n
        th = (0.016 + 0.03 * t ** 1.2) * liner
        top.append(g(u, v + th))
        bot.append(g(u, v - 0.006))
    wing = (w / 2 + 0.05 * liner, slant + 0.035 * liner)
    dr.polygon(top + [g(*wing)] + bot[::-1], fill=fr)
    # nedre linje
    half = lo[: len(lo) * 2 // 3]
    for j in range(len(half) - 1):
        t = j / len(half)
        dr.line([g(*half[j]), g(*half[j + 1])], fill=fr, width=W((0.016 * (1 - t) + 0.004) * liner))


def bryn(img, col, m, cx, cz, inner, outer, t, arch=0.0):
    """Tjockt bryn från inner (u, v) till outer (u, v), tjocklek t, avsmalnar utåt."""
    dr = ImageDraw.Draw(img)
    mid = ((inner[0] + outer[0]) / 2, (inner[1] + outer[1]) / 2 + arch)
    c = quad(inner, mid, outer, 16)
    up = [P(m * (cx + u), cz + v + t * (1 - 0.6 * j / 16)) for j, (u, v) in enumerate(c)]
    dn = [P(m * (cx + u), cz + v) for u, v in c]
    dr.polygon(up + dn[::-1], fill=col)


def ellips(dr, x, z, rx, rz, col):
    a, b = P(x - rx, z + rz)
    c, e = P(x + rx, z - rz)
    dr.ellipse([min(a, c), b, max(a, c), e], fill=col)


# ---------------------------------------------------------------- daggklump
def glob(d, u):
    """Sur men söt daggklump: stora runda ögon med halvstängda, sneda lock, korta arga bryn, trutmun och rosiga kinder."""
    hud = rgb(d['hud'])
    img = Image.new('RGBA', (S, S), hud)
    dr = ImageDraw.Draw(img)
    fr = rgb(d['frans'])
    cx, cz, w, h = 0.36, 0.12, 0.36, 0.36
    # rosiga kinder
    lay = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    dl = ImageDraw.Draw(lay)
    for m in (1, -1):
        ellips(dl, m * 0.5, -0.12, 0.12, 0.06, rgb(d['kind'], 120))
        for j in range(3):
            linje(dl, [(m * (0.44 + j * 0.05), -0.09), (m * (0.42 + j * 0.05), -0.15)], rgb('#ff7090', 170), 0.01)
    img.alpha_composite(lay)
    bc = rgb(d['bryn'])
    for m in (1, -1):
        if u == 'neutral':
            oga(img, d, m, cx, cz, w, h, lock=(0.02, 0.15), iris=1.12, liner=1.1)
            bryn(img, bc, m, cx, cz, (-0.15, 0.13), (0.17, 0.27), 0.065)
        elif u == 'skrik':
            oga(img, d, m, cx, cz, w * 1.05, h * 1.1, iris=0.72, pupill='liten', liner=1.1)
            bryn(img, bc, m, cx, cz, (-0.17, 0.2), (0.17, 0.36), 0.07)
        else:
            oga(img, d, m, cx, cz, w, h, stang={'blunk': 'blunk', 'ont': 'ont', 'dod': 'dod'}[u], liner=1.15)
            if u == 'ont':
                bryn(img, bc, m, cx, cz, (-0.15, 0.24), (0.17, 0.16), 0.06)
            elif u == 'blunk':
                bryn(img, bc, m, cx, cz, (-0.15, 0.13), (0.17, 0.25), 0.06)
            else:
                bryn(img, bc, m, cx, cz, (-0.15, 0.25), (0.17, 0.2), 0.05)
    dr = ImageDraw.Draw(img)
    mc = mul(hud, 0.3)
    inne, tunga = rgb('#1e4a66'), rgb('#ff7a8e')
    if u in ('neutral', 'blunk'):  # trutande sur mun: liten båge nedåt och en huggtand
        linje(dr, quad((-0.11, -0.25), (0.0, -0.15), (0.11, -0.25), 14), mc, 0.03)
        dr.polygon([P(0.04, -0.2), P(0.075, -0.205), P(0.06, -0.255)], fill=(255, 255, 255, 255))
    elif u == 'skrik':  # stor öppen mun
        up = quad((-0.17, -0.18), (0.0, -0.13), (0.17, -0.18), 16)
        lo = quad((0.17, -0.18), (0.0, -0.5), (-0.17, -0.18), 16)
        form = [P(*p) for p in up + lo[1:-1]]

        def rita(dl):
            dl.polygon(form, fill=inne)
            ellips(dl, 0.0, -0.4, 0.11, 0.07, tunga)
            for x in (-0.09, 0.09):
                dl.polygon([P(x - 0.03, -0.15), P(x + 0.03, -0.15), P(x, -0.22)], fill=(255, 255, 255, 255))
        klipp(img, form, rita)
        ImageDraw.Draw(img).line(form + [form[0]], fill=mc, width=W(0.022), joint='curve')
        tecken(img, d, ['ilska'])
    elif u == 'ont':  # vågig mun och svettdroppe
        pts = [(-0.14 + 0.28 * i / 8, -0.22 + (0.025 if i % 2 else -0.025)) for i in range(9)]
        linje(dr, pts, mc, 0.026)
        tecken(img, d, ['svett'])
    elif u == 'dod':
        pts = [(-0.14 + 0.28 * i / 8, -0.22 + (0.02 if i % 2 else -0.02)) for i in range(9)]
        linje(dr, pts, mc, 0.026)
        dr.polygon([P(*p) for p in quad((0.02, -0.23), (0.07, -0.4), (0.12, -0.22), 10)], fill=tunga)
    # glans på pannan (gör klumpen blank)
    gl = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    dg = ImageDraw.Draw(gl)
    dg.polygon([P(*p) for p in quad((-0.62, 0.55), (-0.45, 0.78), (-0.15, 0.82), 12) + quad((-0.15, 0.82), (-0.42, 0.7), (-0.55, 0.5), 12)], fill=(255, 255, 255, 170))
    ellips(dg, -0.66, 0.38, 0.035, 0.05, (255, 255, 255, 170))
    img.alpha_composite(gl)
    return img.resize((S0, S0), Image.LANCZOS)


# ---------------------------------------------------------------- gråtand
def wolf(d, u):
    """Vildsint ulv: snedställda gula ögon med kattpupill, ljus mask över nosen, mörk pannstrimma, ärr över vänster öga.
    Nosen sitter i bilden vid (0, -0.32) och munnen vid z -0.5 (de hamnar på nosens framsida)."""
    hud, ljus, mork = rgb(d['hud']), rgb(d['har2']), rgb(d['har'])
    img = Image.new('RGBA', (S, S), hud)
    dr = ImageDraw.Draw(img)
    # ljus mask: kinder och nos
    lay = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    dl = ImageDraw.Draw(lay)
    mask = [P(-0.95, -0.12), P(-0.62, -0.08), P(-0.3, -0.12), P(0.0, -0.06), P(0.3, -0.12), P(0.62, -0.08), P(0.95, -0.12), P(1.1, -0.5), P(0.9, -1.3), P(-0.9, -1.3), P(-1.1, -0.5)]
    dl.polygon(mask, fill=ljus)
    dl.polygon([P(*p) for p in [(-0.36, 1.3), (0.36, 1.3), (0.15, 0.4), (0.06, 0.1), (0.0, -0.06), (-0.06, 0.1), (-0.15, 0.4)]], fill=mork)  # pannstrimma
    for m in (1, -1):  # ljusa fläckar ovanför ögonen
        ellips(dl, m * 0.46, 0.4, 0.09, 0.05, ljus)
    img.alpha_composite(lay.filter(ImageFilter.GaussianBlur(SS * 3)))
    cx, cz, w, h = 0.42, 0.08, 0.42, 0.2
    bc = rgb(d['bryn'])
    for m in (1, -1):
        if u == 'neutral':
            oga(img, d, m, cx, cz, w, h, slant=0.06, lut=0.06, pupill='slit', liner=1.25, glod=True)
            bryn(img, bc, m, cx, cz, (-0.2, 0.1), (0.24, 0.27), 0.075)
        elif u == 'skrik':
            oga(img, d, m, cx, cz, w * 1.04, h * 1.35, slant=0.05, pupill='slit', iris=0.75, liner=1.25, glod=True)
            bryn(img, bc, m, cx, cz, (-0.2, 0.08), (0.24, 0.34), 0.085)
        else:
            oga(img, d, m, cx, cz, w, h, stang={'blunk': 'blunk', 'ont': 'ont', 'dod': 'dod'}[u], liner=1.2)
            bryn(img, bc, m, cx, cz, (-0.2, 0.16 if u != 'ont' else 0.24), (0.24, 0.26 if u != 'ont' else 0.18), 0.07)
    dr = ImageDraw.Draw(img)
    # ärr över figurens vänstra öga, avbrutet över själva ögat
    ac = rgb(d['arr'])
    for a, b in (((0.3, 0.46), (0.36, 0.24)), ((0.47, -0.06), (0.55, -0.28))):
        linje(dr, [a, b], ac, 0.024)
        mx_, mz_ = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        linje(dr, [(mx_ - 0.035, mz_ - 0.01), (mx_ + 0.035, mz_ + 0.01)], ac, 0.012)
    # nos
    nc = rgb(d['nos'])
    nos = quad((-0.15, -0.25), (0.0, -0.2), (0.15, -0.25), 10) + quad((0.15, -0.25), (0.06, -0.42), (0.0, -0.42), 6) + quad((0.0, -0.42), (-0.06, -0.42), (-0.15, -0.25), 6)
    dr.polygon([P(*p) for p in nos], fill=nc)
    ellips(dr, -0.05, -0.27, 0.04, 0.022, (220, 220, 235, 255))
    mc = mul(ljus, 0.3)
    inne, tunga, tand = rgb('#5a1622'), rgb('#e0707c'), rgb('#fffaf2')
    if u in ('neutral', 'blunk'):  # ω-mun med blottade huggtänder
        linje(dr, [(0.0, -0.42), (0.0, -0.5)], mc, 0.022)
        linje(dr, quad((0.0, -0.5), (-0.12, -0.6), (-0.26, -0.5), 10), mc, 0.022)
        linje(dr, quad((0.0, -0.5), (0.12, -0.6), (0.26, -0.5), 10), mc, 0.022)
        for x in (-0.2, 0.2):
            dr.polygon([P(x - 0.035, -0.54), P(x + 0.035, -0.54), P(x, -0.66)], fill=tand)
    elif u == 'skrik':  # morrande öppen mun med rynkor över nosen
        up = [(-0.3, -0.46), (-0.12, -0.44), (0.0, -0.47), (0.12, -0.44), (0.3, -0.46)]
        lo = quad((0.3, -0.46), (0.0, -0.86), (-0.3, -0.46), 16)
        form = [P(*p) for p in up + lo[1:-1]]

        def rita(dl):
            dl.polygon(form, fill=inne)
            ellips(dl, 0.0, -0.74, 0.14, 0.07, tunga)
            for x in (-0.19, 0.19):
                dl.polygon([P(x - 0.045, -0.44), P(x + 0.045, -0.44), P(x, -0.6)], fill=tand)
                dl.polygon([P(x - 0.035, -0.82), P(x + 0.035, -0.82), P(x * 0.9, -0.7)], fill=tand)
        klipp(img, form, rita)
        ImageDraw.Draw(img).line(form + [form[0]], fill=mc, width=W(0.02), joint='curve')
        for m in (1, -1):
            for j in range(3):
                linje(dr, [(m * (0.06 + j * 0.05), -0.05 - j * 0.03), (m * (0.1 + j * 0.05), -0.12 - j * 0.03)], mul(hud, 0.6), 0.014)
        tecken(img, d, ['ilska'])
    elif u == 'ont':  # sammanbitna tänder
        form = [P(*p) for p in [(-0.22, -0.48), (0.22, -0.48), (0.2, -0.6), (-0.2, -0.6)]]

        def rita(dl):
            dl.polygon(form, fill=tand)
            dl.line([P(-0.22, -0.54), P(0.22, -0.54)], fill=mul(tand, 0.6), width=W(0.01))
            for j in range(1, 6):
                x = -0.22 + 0.44 * j / 6
                dl.line([P(x, -0.47), P(x, -0.61)], fill=mul(tand, 0.65), width=W(0.008))
        klipp(img, form, rita)
        ImageDraw.Draw(img).line(form + [form[0]], fill=mc, width=W(0.018))
        tecken(img, d, ['svett'])
    elif u == 'dod':  # tungan hänger ut
        linje(dr, [(0.0, -0.42), (0.0, -0.5)], mc, 0.022)
        linje(dr, quad((-0.24, -0.53), (0.0, -0.5), (0.24, -0.53), 10), mc, 0.022)
        dr.polygon([P(*p) for p in quad((0.02, -0.52), (0.12, -0.85), (0.22, -0.51), 12)], fill=tunga)
        linje(dr, [(0.12, -0.56), (0.12, -0.72)], mul(tunga, 0.7), 0.01)
    return img.resize((S0, S0), Image.LANCZOS)


# ---------------------------------------------------------------- Gamle Bete
def boar(d, u):
    """Gammal galt: små elaka glödande ögon under tunga gråsprängda bryn, krigsmålning, X-ärr över höger öga.
    Trynskivan (egen bit i modellen) sitter i bilden vid (0, -0.36) med två näsborrar."""
    hud, mork, gra = rgb(d['hud']), rgb(d['har']), rgb(d['har2'])
    img = Image.new('RGBA', (S, S), hud)
    dr = ImageDraw.Draw(img)
    rod, vit = rgb(d['farg']), rgb(d['farg2'])
    # mörkare panna och ögonhålor
    lay = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    dl = ImageDraw.Draw(lay)
    dl.polygon([P(-1.2, 0.36), P(-0.5, 0.42), P(0.0, 0.3), P(0.5, 0.42), P(1.2, 0.36), P(1.2, 1.4), P(-1.2, 1.4)], fill=mul(hud, 0.78))
    for m in (1, -1):
        ellips(dl, m * 0.47, 0.22, 0.24, 0.15, mul(hud, 0.62))
    img.alpha_composite(lay.filter(ImageFilter.GaussianBlur(SS * 6)))
    dr = ImageDraw.Draw(img)
    # krigsmålning: tre klor över pannan och två streck på varje kind
    for i, x in enumerate((-0.2, 0.0, 0.2)):
        dr.polygon([P(x - 0.05 + 0.06, 0.9), P(x + 0.05 + 0.06, 0.9), P(x + 0.025, 0.48), P(x - 0.015, 0.5)], fill=rod)
    for m in (1, -1):
        for j, col in enumerate((rod, vit)):
            z = 0.02 - j * 0.11
            dr.polygon([P(m * 0.42, z), P(m * 0.92, z + 0.06), P(m * 0.9, z - 0.02), P(m * 0.44, z - 0.065)], fill=col)
    cx, cz, w, h = 0.47, 0.24, 0.3, 0.13
    for m in (1, -1):
        if u == 'neutral':
            oga(img, d, m, cx, cz, w, h, slant=0.05, lut=0.06, pupill='slit', liner=1.4, glod=True)
        elif u == 'skrik':
            oga(img, d, m, cx, cz, w * 1.05, h * 1.45, slant=0.04, pupill='slit', iris=0.7, liner=1.4, glod=True)
        else:
            oga(img, d, m, cx, cz, w, h, stang={'blunk': 'blunk', 'ont': 'ont', 'dod': 'dod'}[u], liner=1.4)
        # tunga gråsprängda bryn
        if u == 'skrik':
            bi, bo = (-0.2, 0.12), (0.24, 0.36)
        elif u in ('ont', 'dod'):
            bi, bo = (-0.2, 0.24), (0.24, 0.17)
        else:
            bi, bo = (-0.2, 0.07), (0.24, 0.24)
        bryn(img, mork, m, cx, cz, bi, bo, 0.11, arch=0.02)
        dr = ImageDraw.Draw(img)
        for j in range(4):  # gråa strån i brynet
            t = 0.15 + j * 0.22
            uu, vv = bi[0] + (bo[0] - bi[0]) * t, bi[1] + (bo[1] - bi[1]) * t
            linje(dr, [(m * (cx + uu), cz + vv + 0.03), (m * (cx + uu + 0.07), cz + vv + 0.1)], gra, 0.016)
    dr = ImageDraw.Draw(img)
    # X-ärr över figurens högra öga
    ac = rgb(d['arr'])
    for a, b in (((-0.25, 0.55), (-0.72, -0.12)), ((-0.72, 0.5), (-0.28, -0.06))):
        linje(dr, [a, b], ac, 0.032)
    # trynskivan: rosa med mörk kant och två näsborrar
    ellips(dr, 0.0, -0.36, 0.42, 0.33, mul(rgb(d['tryne']), 0.7))
    ellips(dr, 0.0, -0.36, 0.36, 0.28, rgb(d['tryne']))
    ellips(dr, -0.08, -0.25, 0.12, 0.05, mix(rgb(d['tryne']), (255, 255, 255), 0.4))
    nb = 0.085 if u == 'skrik' else 0.065
    for m in (1, -1):
        ellips(dr, m * 0.13, -0.38, nb, nb * 1.4, rgb('#2a1410'))
    if u == 'skrik':
        tecken(img, d, ['ilska'])
    elif u == 'ont':
        tecken(img, d, ['svett'])
    return img.resize((S0, S0), Image.LANCZOS)


RITA = {'glob': glob, 'wolf': wolf, 'boar': boar}


def djur(d, u='neutral'):
    return RITA[d['art']](d, u)


if __name__ == '__main__':
    os.makedirs(os.path.join(UT, 'jpg'), exist_ok=True)
    for n in (sys.argv[1:] or ['glob', 'wolf', 'boar']):
        d = HJALTAR[n]
        for u in UTTRYCK_M:
            im = djur(d, u)
            if u == 'neutral':
                im.save(os.path.join(UT, n + '.png'))
            im.convert('RGB').save(os.path.join(UT, 'jpg', f'{n}-{u}.jpg'), quality=88)
        print('ANSIKTE', n, len(UTTRYCK_M))
