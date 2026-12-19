# Ansikten för Skymningstornets monster (område 4): python tools/blender/ansikte_skymning.py [duskknight gloomwolf shade dusking]
# Samma mått som ansikte.py: P(x, z) i huvudets enhetsmått, u = 0.5 + x/2.2, v = 0.5 + z/2.6 (x åt figurens vänster).
# monster_skymning.py lägger bilden på huvudets framsida. Uttrycken: neutral, blunk, skrik, ont, dod (neutral också som png).
#   duskknight: hjälmens framsida med visir, glödande ögon i visirspringan och ett andningsgaller som blir en vrålande mun.
#   gloomwolf:  gråtandens ansikte i svart/violett med glödande lila ögon och runor.
#   shade:      tomrummet inne i kåpan: stora glödande ögon och en taggig glödande mun.
#   dusking:    ett animeansikte (askblek, violetta streck, guldglödande ögon) under en krona.
import os, sys, math
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ansikte import P, quad, rgb, mix, mul, S, S0, SS, klipp, tecken, ogon
from ansikte_djur import W, linje, bryn, ellips

UT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ansikten')
UTTRYCK_M = ['neutral', 'blunk', 'skrik', 'ont', 'dod']

# Färgerna (samma som i monster_skymning.py)
FARG = {
    'duskknight': dict(rustning='#4a4262', rustning2='#2a2438', trim='#9a8cc8', glod='#c07cff', frans='#0c0814', hud='#4a4262'),
    'gloomwolf': dict(hud='#565070', har='#2a2438', har2='#8e80b0', ogon='#d48cff', frans='#0c0812', bryn='#16101e', arr='#d8a8ff', nos='#120c18', glod='#c07cff'),
    'shade': dict(hud='#120c1c', glod='#c890ff', glod2='#ff7ae0', frans='#0a0612'),
    'dusking': dict(hud='#c8bcd6', har='#b8b0d0', ogon='#ffb21a', frans='#1a0c20', ogonform='skarp', kvinna=False, extra=[], glod='#b070ff', streck='#7a3ab8'),
}


def blur_lager(img, rita, radie):
    """Ritar rita(draw) i ett eget lager, gör det suddigt (radie i huvudets enhetsmått) och lägger det över bilden."""
    lay = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    rita(ImageDraw.Draw(lay))
    bb = lay.getbbox()
    if not bb:
        return
    r = radie * S / 2.2
    pad = int(r * 3) + 2
    x0, y0, x1, y1 = max(0, bb[0] - pad), max(0, bb[1] - pad), min(S, bb[2] + pad), min(S, bb[3] + pad)
    img.alpha_composite(lay.crop((x0, y0, x1, y1)).filter(ImageFilter.GaussianBlur(r)), dest=(x0, y0))


def glod_poly(img, pts, col, halo=0.05, karna=0.5, ljus=0.75):
    """Glödande form: suddig gloria, formen i glödfärgen och en nästan vit kärna."""
    blur_lager(img, lambda dl: dl.polygon([P(*p) for p in pts], fill=col[:3] + (210,)), halo)
    dr = ImageDraw.Draw(img)
    dr.polygon([P(*p) for p in pts], fill=col)
    cx = sum(p[0] for p in pts) / len(pts)
    cz = sum(p[1] for p in pts) / len(pts)
    dr.polygon([P(cx + (x - cx) * karna, cz + (z - cz) * karna) for x, z in pts], fill=mix(col, (255, 255, 255), ljus))


def glod_linje(img, pts, col, w, halo=0.035, ljus=0.6):
    blur_lager(img, lambda dl: dl.line([P(*p) for p in pts], fill=col[:3] + (220,), width=W(w * 2.2), joint='curve'), halo)
    dr = ImageDraw.Draw(img)
    linje(dr, pts, col, w)
    linje(dr, pts, mix(col, (255, 255, 255), ljus), w * 0.4)


def horn(img, col):
    """Bildens hörn i grundfärgen: baksidan av huvudet läser sin färg därifrån (UV 0.02, 0.02)."""
    dr = ImageDraw.Draw(img)
    k = int(S * 0.06)
    for x0, y0 in ((0, 0), (S - k, 0), (0, S - k), (S - k, S - k)):
        dr.rectangle([x0, y0, x0 + k, y0 + k], fill=col)


# ---------------------------------------------------------------- Skymningsriddaren: hjälmens framsida
def oga_hjalm(img, m, u, col):
    """Glödande, vinklat öga i visirspringan (m = +1 figurens vänstra öga)."""
    if u == 'blunk':
        glod_linje(img, [(m * 0.16, 0.07), (m * 0.38, 0.06), (m * 0.62, 0.14)], col, 0.028)
        return
    if u == 'ont':  # > <
        glod_linje(img, [(m * 0.6, 0.2), (m * 0.24, 0.1), (m * 0.6, 0.0)], col, 0.032)
        return
    if u == 'dod':  # X, släckt
        c = rgb('#6a6080')
        dr = ImageDraw.Draw(img)
        for a, b in (((0.26, 0.2), (0.56, -0.02)), ((0.56, 0.2), (0.26, -0.02))):
            linje(dr, [(m * a[0], a[1]), (m * b[0], b[1])], c, 0.036)
        return
    if u == 'skrik':
        pts = [(0.13, 0.1), (0.26, 0.24), (0.48, 0.3), (0.68, 0.28), (0.6, 0.06), (0.42, -0.04), (0.24, -0.02)]
    else:
        pts = [(0.15, 0.09), (0.3, 0.17), (0.5, 0.22), (0.66, 0.23), (0.56, 0.08), (0.4, 0.03), (0.24, 0.03)]
    glod_poly(img, [(m * x, z) for x, z in pts], col, halo=0.06, karna=0.45, ljus=0.8)


def duskknight(d, u):
    met, met2, trim, gl, svart = rgb(d['rustning']), rgb(d['rustning2']), rgb(d['trim']), rgb(d['glod']), rgb(d['frans'])
    img = Image.new('RGBA', (S, S), met)
    # skuggning: mörkare mot sidorna och hakan, ljus rand till vänster om mittåsen (ljuset uppifrån vänster i bilden)
    def skugga(dl):
        for m in (1, -1):
            dl.polygon([P(m * 0.62, 1.4), P(m * 1.2, 1.4), P(m * 1.2, -1.4), P(m * 0.5, -1.4), P(m * 0.7, -0.4)], fill=mul(met, 0.62, 200))
        dl.polygon([P(-1.2, -0.95), P(1.2, -0.95), P(1.2, -1.4), P(-1.2, -1.4)], fill=mul(met, 0.6, 200))
    blur_lager(img, skugga, 0.12)
    blur_lager(img, lambda dl: dl.polygon([P(-0.36, 1.2), P(-0.1, 1.2), P(-0.08, 0.35), P(-0.3, 0.4)], fill=mix(met, (255, 255, 255), 0.35, 170)), 0.06)
    dr = ImageDraw.Draw(img)
    # pannplåt i den mörka tonen med kantlist, spetsig mot mitten (gotisk båge)
    pann = [(-0.86, 0.3), (-0.4, 0.42), (0, 0.62), (0.4, 0.42), (0.86, 0.3), (0.9, 0.62), (0.4, 0.78), (0, 1.0), (-0.4, 0.78), (-0.9, 0.62)]
    dr.polygon([P(*p) for p in pann], fill=met2)
    linje(dr, pann[:5], trim, 0.022)
    # mittås från pannan, avbruten av visiret, ned över gallret
    linje(dr, [(0, 1.3), (0, 0.6)], trim, 0.034)
    # visirspringa: gotisk V som pekar ned mot mitten
    oppen = 1.35 if u == 'skrik' else 1.0
    slit = [(-0.82, 0.27), (-0.4, 0.2), (-0.1, 0.12), (0, 0.06), (0.1, 0.12), (0.4, 0.2), (0.82, 0.27),
            (0.8, 0.27 - 0.17 * oppen), (0.4, 0.04 - 0.1 * oppen), (0.1, -0.06 - 0.06 * oppen), (0, -0.1 - 0.06 * oppen), (-0.1, -0.06 - 0.06 * oppen), (-0.4, 0.04 - 0.1 * oppen), (-0.8, 0.27 - 0.17 * oppen)]
    dr.polygon([P(*p) for p in slit], fill=svart)
    linje(dr, slit[:7], mul(trim, 0.8), 0.016)
    linje(dr, slit[7:] + [slit[0]], mix(met, (255, 255, 255), 0.25), 0.012)
    # dämpat glödsken inne i springan
    blur_lager(img, lambda dl: dl.polygon([P(x * 0.8, z) for x, z in slit], fill=gl[:3] + (70,)), 0.05)
    for m in (1, -1):
        oga_hjalm(img, m, u, gl)
    dr = ImageDraw.Draw(img)
    # nässkydd under springan
    dr.polygon([P(-0.06, -0.14 - (0.06 if u == 'skrik' else 0)), P(0.06, -0.14 - (0.06 if u == 'skrik' else 0)), P(0.04, -0.34), P(-0.04, -0.34)], fill=trim)
    # andningsgaller (munnen)
    gall = [(-0.36, -0.32), (0.36, -0.32), (0.3, -0.72), (0.12, -0.9), (-0.12, -0.9), (-0.3, -0.72)]
    dr.polygon([P(*p) for p in gall], fill=met2)
    if u == 'skrik':  # gallret slits upp: vrålande mun med glöd och tänder av gallerstänger
        mun = [(-0.3, -0.4), (-0.1, -0.36), (0.1, -0.36), (0.3, -0.4), (0.22, -0.7), (0.0, -0.84), (-0.22, -0.7)]

        def rita(dl):
            dl.polygon([P(*p) for p in mun], fill=svart)
            ellips(dl, 0.0, -0.66, 0.18, 0.1, mix(gl, (0, 0, 0), 0.35))
            for i in range(5):
                x = -0.2 + i * 0.1
                dl.polygon([P(x - 0.035, -0.36), P(x + 0.035, -0.36), P(x, -0.47 - 0.03 * (i % 2))], fill=mix(met, (255, 255, 255), 0.2))
                dl.polygon([P(x - 0.03, -0.82), P(x + 0.03, -0.82), P(x, -0.72)], fill=mix(met, (255, 255, 255), 0.2))
        klipp(img, [P(*p) for p in mun], rita)
        blur_lager(img, lambda dl: dl.polygon([P(x * 0.7, z * 0.95 - 0.02) for x, z in mun], fill=gl[:3] + (90,)), 0.06)
        dr = ImageDraw.Draw(img)
        linje(dr, mun + [mun[0]], trim, 0.018)
        tecken(img, d, ['ilska'])
    else:
        bred = 0.022 if u != 'ont' else 0.014
        for i in range(5):
            x = -0.2 + i * 0.1
            z1 = -0.8 + abs(x) * 0.45
            linje(dr, [(x, -0.42), (x, z1)], svart, bred)
            if u not in ('dod',):
                linje(dr, [(x + 0.012, -0.44), (x + 0.012, z1 + 0.02)], gl[:3] + (110,), 0.006)
        if u == 'ont':
            tecken(img, d, ['svett'])
    dr = ImageDraw.Draw(img)
    linje(dr, gall + [gall[0]], trim, 0.02)
    # graverade ränder och nitar på kinderna
    for m in (1, -1):
        linje(dr, quad((m * 0.5, -0.12), (m * 0.7, -0.3), (m * 0.6, -0.75), 14), trim, 0.016)
        linje(dr, quad((m * 0.64, -0.06), (m * 0.86, -0.3), (m * 0.78, -0.82), 14), mul(trim, 0.75), 0.012)
        for j in range(4):
            ellips(dr, m * (0.9 - j * 0.02), 0.12 - j * 0.24, 0.028, 0.028, trim)
    # glödande sten i pannan
    glod_poly(img, [(0, 0.86), (0.07, 0.72), (0, 0.6), (-0.07, 0.72)], gl, halo=0.05, karna=0.4)
    if u == 'dod':  # spricka över hjälmen
        dr = ImageDraw.Draw(img)
        linje(dr, [(0.2, 0.9), (0.28, 0.6), (0.18, 0.42), (0.3, 0.1), (0.22, -0.2), (0.34, -0.5)], svart, 0.02)
    horn(img, met)
    return img.resize((S0, S0), Image.LANCZOS)


# ---------------------------------------------------------------- Dystertand (gråtanden i svart/violett)
def oga_djur(img, d, m, cx, cz, w, h, slant=0.0, lut=0.0, iris=1.0, liner=1.0, stang=None, topp='#ff4ad0'):
    """Animeöga med glödande iris (som ansikte_djur.oga med glod=True, men med egen färg upptill i irisen)."""
    fr = rgb(d['frans'])

    def g(u_, v):
        return P(m * (cx + u_), cz + v)
    inner, outer = (-w / 2, -slant), (w / 2, slant)
    up = quad(inner, (0.02 * w, h * 1.1), outer, 28)
    lo = quad(outer, (0.0, -h * 0.9), inner, 28)
    n = len(up) - 1
    if lut:
        up = [(a, b - lut * (1 - j / n) ** 1.3) for j, (a, b) in enumerate(up)]
    dr = ImageDraw.Draw(img)
    if stang:
        if stang == 'blunk':
            linje(dr, [(m * (cx + a), cz + b) for a, b in quad(inner, (0.0, -h * 0.55), outer, 20)], fr, 0.035 * liner)
        elif stang == 'ont':
            a, b, c = (w / 2, h * 0.42), (-w / 2 + 0.02, 0.0), (w / 2, -h * 0.42)
            linje(dr, [(m * (cx + x), cz + z) for x, z in (a, b, c)], fr, 0.042 * liner)
        elif stang == 'dod':
            for a, b in (((-w * 0.38, h * 0.48), (w * 0.38, -h * 0.48)), ((w * 0.38, h * 0.48), (-w * 0.38, -h * 0.48))):
                linje(dr, [(m * (cx + a[0]), cz + a[1]), (m * (cx + b[0]), cz + b[1])], fr, 0.045 * liner)
        return
    shape = [g(*p) for p in up + lo[1:-1]]
    ic = rgb(d['ogon'])
    # glödsken runt ögat
    blur_lager(img, lambda dl: dl.polygon(shape, fill=ic[:3] + (150,)), 0.05)
    mask = Image.new('L', (S, S), 0)
    ImageDraw.Draw(mask).polygon(shape, fill=255)
    lay = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    dl = ImageDraw.Draw(lay)
    dl.polygon(shape, fill=(250, 240, 255, 255))
    rx, rz = w * 0.26 * iris, h * 0.62 * iris
    x0, y0 = g(0.01 - rx, -0.01 * h + rz)
    x1, y1 = g(0.01 + rx, -0.01 * h - rz)
    x0, x1 = min(x0, x1), max(x0, x1)
    dl.ellipse([x0, y0, x1, y1], fill=mul(ic, 0.3))
    ix0, iy0, ix1, iy1 = x0 + (x1 - x0) * 0.07, y0 + (y1 - y0) * 0.06, x1 - (x1 - x0) * 0.07, y1 - (y1 - y0) * 0.06
    gm = Image.new('L', (S, S), 0)
    ImageDraw.Draw(gm).ellipse([ix0, iy0, ix1, iy1], fill=255)
    gr = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    dg = ImageDraw.Draw(gr)
    tc = mix(rgb(topp), ic, 0.3)
    for y in range(int(iy0), int(iy1) + 1):
        t = min(1.0, max(0.0, (y - iy0) / max(1, iy1 - iy0)))
        dg.line([(ix0, y), (ix1, y)], fill=mix(tc, mix(ic, (255, 255, 255), 0.6), t ** 1.2))
    lay.paste(gr, (0, 0), gm)
    pcx, pcy = (ix0 + ix1) / 2, (iy0 + iy1) / 2
    pw, ph = (ix1 - ix0), (iy1 - iy0)
    dl.polygon([(pcx, pcy - ph * 0.46), (pcx + pw * 0.11, pcy), (pcx, pcy + ph * 0.46), (pcx - pw * 0.11, pcy)], fill=mul(ic, 0.1))
    sh = [g(a, b - h * 0.28) for a, b in up[::-1]] + [g(*p) for p in up]
    sl = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(sl).polygon(sh, fill=mul(fr, 1.0, 110))
    lay = Image.alpha_composite(lay, sl)
    dl = ImageDraw.Draw(lay)
    for fx, fy, fs in ((-0.3, -0.3, 0.3), (0.28, 0.3, 0.13)):
        hx, hy, hr = pcx + pw * fx, pcy + ph * fy, pw * fs
        dl.ellipse([hx - hr, hy - hr * 1.1, hx + hr, hy + hr * 1.1], fill=(255, 255, 255, 255))
    out = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    out.paste(lay, (0, 0), mask)
    img.alpha_composite(out)
    dr = ImageDraw.Draw(img)
    top, bot = [], []
    for j, (a, b) in enumerate(up):
        t = j / n
        th = (0.016 + 0.03 * t ** 1.2) * liner
        top.append(g(a, b + th))
        bot.append(g(a, b - 0.006))
    wing = (w / 2 + 0.05 * liner, slant + 0.035 * liner)
    dr.polygon(top + [g(*wing)] + bot[::-1], fill=fr)
    half = lo[: len(lo) * 2 // 3]
    for j in range(len(half) - 1):
        t = j / len(half)
        dr.line([g(*half[j]), g(*half[j + 1])], fill=fr, width=W((0.016 * (1 - t) + 0.004) * liner))


def gloomwolf(d, u):
    """Gråtandens ansikte i svart/violett: mörk mask med violett nos, pannruna och glödande runstreck i stället för ärret."""
    hud, ljus, mork, gl = rgb(d['hud']), rgb(d['har2']), rgb(d['har']), rgb(d['arr'])
    img = Image.new('RGBA', (S, S), hud)

    def mask(dl):
        dl.polygon([P(-0.95, -0.12), P(-0.62, -0.08), P(-0.3, -0.12), P(0.0, -0.06), P(0.3, -0.12), P(0.62, -0.08), P(0.95, -0.12), P(1.1, -0.5), P(0.9, -1.3), P(-0.9, -1.3), P(-1.1, -0.5)], fill=ljus)
        dl.polygon([P(*p) for p in [(-0.4, 1.3), (0.4, 1.3), (0.17, 0.4), (0.07, 0.1), (0.0, -0.06), (-0.07, 0.1), (-0.17, 0.4)]], fill=mork)
        for m in (1, -1):
            ellips(dl, m * 0.46, 0.4, 0.09, 0.05, ljus)
            # mörka ringar under ögonen
            ellips(dl, m * 0.44, -0.02, 0.22, 0.07, mul(hud, 0.6))
    blur_lager(img, mask, SS * 3 * 2.2 / S)
    # pannruna: glödande romb med streck
    glod_linje(img, [(0, 0.78), (0.1, 0.6), (0, 0.44), (-0.1, 0.6), (0, 0.78)], gl, 0.02)
    glod_linje(img, [(0, 0.92), (0, 0.84)], gl, 0.018)
    cx, cz, w, h = 0.42, 0.08, 0.42, 0.2
    bc = rgb(d['bryn'])
    for m in (1, -1):
        if u == 'neutral':
            oga_djur(img, d, m, cx, cz, w, h, slant=0.07, lut=0.07, liner=1.25)
            bryn(img, bc, m, cx, cz, (-0.2, 0.1), (0.24, 0.28), 0.08)
        elif u == 'skrik':
            oga_djur(img, d, m, cx, cz, w * 1.04, h * 1.35, slant=0.05, iris=0.75, liner=1.25)
            bryn(img, bc, m, cx, cz, (-0.2, 0.08), (0.24, 0.34), 0.085)
        else:
            oga_djur(img, d, m, cx, cz, w, h, stang={'blunk': 'blunk', 'ont': 'ont', 'dod': 'dod'}[u], liner=1.2)
            bryn(img, bc, m, cx, cz, (-0.2, 0.16 if u != 'ont' else 0.24), (0.24, 0.26 if u != 'ont' else 0.18), 0.07)
        # tre glödande runstreck på kinden
        for j in range(3):
            z = -0.14 - j * 0.09
            glod_linje(img, [(m * (0.56 + j * 0.03), z), (m * (0.82 + j * 0.02), z + 0.05)], gl if u != 'dod' else mul(gl, 0.5), 0.016, halo=0.025)
    dr = ImageDraw.Draw(img)
    nc = rgb(d['nos'])
    nos = quad((-0.15, -0.25), (0.0, -0.2), (0.15, -0.25), 10) + quad((0.15, -0.25), (0.06, -0.42), (0.0, -0.42), 6) + quad((0.0, -0.42), (-0.06, -0.42), (-0.15, -0.25), 6)
    dr.polygon([P(*p) for p in nos], fill=nc)
    ellips(dr, -0.05, -0.27, 0.04, 0.022, (200, 180, 235, 255))
    mc = mul(ljus, 0.3)
    inne, tunga, tand = rgb('#2a0a2a'), rgb('#b0508a'), rgb('#f6f0ff')
    if u in ('neutral', 'blunk'):
        linje(dr, [(0.0, -0.42), (0.0, -0.5)], mc, 0.022)
        linje(dr, quad((0.0, -0.5), (-0.12, -0.6), (-0.26, -0.5), 10), mc, 0.022)
        linje(dr, quad((0.0, -0.5), (0.12, -0.6), (0.26, -0.5), 10), mc, 0.022)
        for x in (-0.2, 0.2):
            dr.polygon([P(x - 0.035, -0.54), P(x + 0.035, -0.54), P(x, -0.68)], fill=tand)
    elif u == 'skrik':
        up = [(-0.3, -0.46), (-0.12, -0.44), (0.0, -0.47), (0.12, -0.44), (0.3, -0.46)]
        lo = quad((0.3, -0.46), (0.0, -0.88), (-0.3, -0.46), 16)
        form = [P(*p) for p in up + lo[1:-1]]

        def rita(dl):
            dl.polygon(form, fill=inne)
            ellips(dl, 0.0, -0.62, 0.16, 0.08, rgb(d['glod'])[:3] + (120,))
            ellips(dl, 0.0, -0.76, 0.14, 0.07, tunga)
            for x in (-0.19, 0.19):
                dl.polygon([P(x - 0.045, -0.44), P(x + 0.045, -0.44), P(x, -0.62)], fill=tand)
                dl.polygon([P(x - 0.035, -0.84), P(x + 0.035, -0.84), P(x * 0.9, -0.7)], fill=tand)
        klipp(img, form, rita)
        ImageDraw.Draw(img).line(form + [form[0]], fill=mc, width=W(0.02), joint='curve')
        dr = ImageDraw.Draw(img)
        for m in (1, -1):
            for j in range(3):
                linje(dr, [(m * (0.06 + j * 0.05), -0.05 - j * 0.03), (m * (0.1 + j * 0.05), -0.12 - j * 0.03)], mul(hud, 0.55), 0.014)
        tecken(img, d, ['ilska'])
    elif u == 'ont':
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
    elif u == 'dod':
        linje(dr, [(0.0, -0.42), (0.0, -0.5)], mc, 0.022)
        linje(dr, quad((-0.24, -0.53), (0.0, -0.5), (0.24, -0.53), 10), mc, 0.022)
        dr.polygon([P(*p) for p in quad((0.02, -0.52), (0.12, -0.85), (0.22, -0.51), 12)], fill=tunga)
    horn(img, hud)
    return img.resize((S0, S0), Image.LANCZOS)


# ---------------------------------------------------------------- Skymningsskuggan: tomrummet i kåpan
def shade(d, u):
    bg, gl, gl2 = rgb(d['hud']), rgb(d['glod']), rgb(d['glod2'])
    img = Image.new('RGBA', (S, S), bg)
    # svag violett dimma i mitten av tomrummet
    blur_lager(img, lambda dl: ellips(dl, 0, -0.05, 0.6, 0.55, mul(gl, 0.35, 90)), 0.25)
    for m in (1, -1):
        if u == 'neutral':
            pts = [(0.1, 0.02), (0.22, 0.16), (0.42, 0.22), (0.56, 0.2), (0.5, 0.04), (0.34, -0.04), (0.18, -0.04)]
        elif u == 'skrik':
            pts = [(0.08, 0.04), (0.2, 0.24), (0.42, 0.32), (0.6, 0.28), (0.56, 0.0), (0.38, -0.12), (0.18, -0.08)]
        else:
            pts = None
        if pts:
            glod_poly(img, [(m * x, z) for x, z in pts], gl, halo=0.09, karna=0.5, ljus=0.85)
            # glödande tår av ljus nedför "kinden"
            glod_linje(img, [(m * 0.32, -0.06), (m * 0.3, -0.2), (m * 0.34, -0.34)], mul(gl, 0.8), 0.012, halo=0.03, ljus=0.3)
        elif u == 'blunk':
            glod_linje(img, [(m * 0.12, 0.02), (m * 0.32, 0.0), (m * 0.54, 0.1)], gl, 0.03, halo=0.05)
        elif u == 'ont':
            glod_linje(img, [(m * 0.54, 0.18), (m * 0.18, 0.06), (m * 0.54, -0.06)], gl, 0.034, halo=0.05)
        else:  # dod: små släckta kors
            c = mul(gl, 0.45)
            dr = ImageDraw.Draw(img)
            for a, b in (((0.22, 0.16), (0.46, -0.06)), ((0.46, 0.16), (0.22, -0.06))):
                linje(dr, [(m * a[0], a[1]), (m * b[0], b[1])], c, 0.03)
    # munnen: taggigt glödande flin
    if u == 'skrik':
        up = [(-0.42, -0.3), (-0.28, -0.22), (-0.14, -0.27), (0.0, -0.2), (0.14, -0.27), (0.28, -0.22), (0.42, -0.3)]
        lo = [(0.42, -0.3), (0.32, -0.6), (0.16, -0.8), (0.0, -0.86), (-0.16, -0.8), (-0.32, -0.6)]
    elif u == 'ont':
        up = [(-0.3, -0.34), (-0.1, -0.31), (0.1, -0.31), (0.3, -0.34)]
        lo = [(0.3, -0.34), (0.1, -0.44), (-0.1, -0.44)]
    elif u == 'dod':
        up = [(-0.26, -0.4), (-0.13, -0.36), (0.0, -0.4), (0.13, -0.36), (0.26, -0.4)]
        lo = [(0.26, -0.4), (0.0, -0.46)]
    else:
        up = [(-0.44, -0.26), (-0.22, -0.32), (0.0, -0.3), (0.22, -0.32), (0.44, -0.26)]
        lo = [(0.44, -0.26), (0.28, -0.42), (0.1, -0.5), (-0.1, -0.5), (-0.28, -0.42)]
    form = up + lo[1:]
    c = gl if u != 'dod' else mul(gl, 0.45)
    blur_lager(img, lambda dl: dl.polygon([P(*p) for p in form], fill=c[:3] + (150,)), 0.06)
    dr = ImageDraw.Draw(img)
    dr.polygon([P(*p) for p in form], fill=rgb('#050208'))
    if u != 'dod':  # vassa tänder av ljus längs kanterna
        for i in range(len(up) - 1):
            a, b = up[i], up[i + 1]
            mx_, mz_ = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
            dr.polygon([P(*a), P(*b), P(mx_, mz_ - 0.09)], fill=mix(c, (255, 255, 255), 0.55))
        for i in range(len(lo) - 1):
            a, b = lo[i], lo[i + 1]
            mx_, mz_ = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
            dr.polygon([P(*a), P(*b), P(mx_ * 0.92, mz_ + 0.08)], fill=mix(c, (255, 255, 255), 0.4))
        if u == 'skrik':
            blur_lager(img, lambda dl: ellips(dl, 0, -0.62, 0.16, 0.12, gl2[:3] + (200,)), 0.05)
    linje(ImageDraw.Draw(img), form + [form[0]], c, 0.014)
    if u == 'skrik':
        tecken(img, {'hud': '#120c1c', 'extra': []}, ['ilska'])
    horn(img, bg)
    return img.resize((S0, S0), Image.LANCZOS)


# ---------------------------------------------------------------- Skymningskungen: animeansikte
KUNG_U = {
    'neutral': dict(top=0.74, bot=0.92, lut=0.07, iris=0.9, glod=True, bryn=(0.1, 0.36, -0.03), bt=1.7),
    'blunk': dict(stang='blunk', bryn=(0.12, 0.34, -0.02), bt=1.7),
    'skrik': dict(top=1.12, bot=1.1, iris=0.66, glod=True, bryn=(0.08, 0.4, -0.02), bt=1.8, mun='skrik', tecken=['ilska', 'streck_skrik']),
    'ont': dict(stang='ont', bryn=(0.36, 0.22, 0.0), bt=1.4, mun='bita', tecken=['svett']),
    'dod': dict(bryn=(0.3, 0.24, 0.0), bt=1.3),
}


def dusking(d, u):
    U = KUNG_U[u]
    hud, gl = rgb(d['hud']), rgb(d['glod'])
    img = Image.new('RGBA', (S, S), hud)

    def skugga(dl):
        sc = mul(hud, 0.8, 110)
        for m in (1, -1):
            dl.polygon([P(m * 0.78, 0.6), P(m * 1.3, 0.6), P(m * 1.3, -1.4), P(m * 0.5, -1.4), P(m * 0.62, -0.7)], fill=sc)
        dl.polygon([P(-1.3, 0.55), P(1.3, 0.55), P(1.3, 1.4), P(-1.3, 1.4)], fill=mul(hud, 0.62, 140))  # skugga under kronan och luggen
        for m in (1, -1):  # violetta ögonskuggor
            ellips(dl, m * 0.42, -0.08, 0.28, 0.16, mix(hud, rgb('#5a2a8a'), 0.55, 150))
    blur_lager(img, skugga, 0.1)
    # violetta streck från ögonen ned över kinderna (skymningsmärket)
    st = rgb(d['streck'])
    for m in (1, -1):
        glod_linje(img, [(m * 0.36, -0.36), (m * 0.38, -0.5), (m * 0.33, -0.66)], st, 0.022, halo=0.02, ljus=0.25)
    if u == 'dod':
        dr = ImageDraw.Draw(img)
        fr = rgb(d['frans'])
        for m in (1, -1):
            for a, b in (((0.27, 0.02), (0.53, -0.26)), ((0.53, 0.02), (0.27, -0.26))):
                linje(dr, [(m * a[0], a[1]), (m * b[0], b[1])], fr, 0.045)
        from ansikte import bryn as hbryn
        for m in (1, -1):
            hbryn(img, d, lambda ex, ez, m=m: P(0.4 * m + ex * m * 1.15, -0.13 + ez * 1.15), U)
    else:
        for side in (1, -1):
            ogon(img, d, side, U)
    dr = ImageDraw.Draw(img)
    dr.line([P(0.04, -0.40), P(0.005, -0.49)], fill=mul(hud, 0.7), width=W(0.016))
    mc = mul(hud, 0.38)

    def Pm(x, z):
        return P(x * 2.0 + 0.007, -0.80 + (z + 0.80) * 1.5)
    if U.get('mun'):
        from ansikte import stor_mun
        stor_mun(img, d, U['mun'])
    elif u == 'dod':
        pts = [(-0.08 + 0.16 * i / 8, -0.8 + (0.012 if i % 2 else -0.012)) for i in range(9)]
        dr.line([Pm(*p) for p in pts], fill=mc, width=W(0.026), joint='curve')
    else:  # kallt snett flin med en huggtand
        dr.line([Pm(*p) for p in quad((-0.09, -0.80), (0.01, -0.815), (0.1, -0.76), 12)], fill=mc, width=W(0.026))
        dr.polygon([Pm(0.045, -0.796), Pm(0.075, -0.79), Pm(0.058, -0.835)], fill=(255, 252, 248, 255))
    # violett ädelsten i pannan
    glod_poly(img, [(0, 0.5), (0.06, 0.4), (0, 0.3), (-0.06, 0.4)], gl, halo=0.04, karna=0.4)
    tecken(img, d, U.get('tecken', []))
    horn(img, hud)
    return img.resize((S0, S0), Image.LANCZOS)


RITA = {'duskknight': duskknight, 'gloomwolf': gloomwolf, 'shade': shade, 'dusking': dusking}

if __name__ == '__main__':
    os.makedirs(os.path.join(UT, 'jpg'), exist_ok=True)
    for n in (sys.argv[1:] or list(RITA)):
        d = FARG[n]
        for u in UTTRYCK_M:
            im = RITA[n](d, u)
            if u == 'neutral':
                im.save(os.path.join(UT, n + '.png'))
            im.convert('RGB').save(os.path.join(UT, 'jpg', f'{n}-{u}.jpg'), quality=88)
        print('ANSIKTE', n, len(UTTRYCK_M))
