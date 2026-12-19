# Ansikten för Törnskogens monster (mossklump, sporhatt, skymningsfladdermus, Äldste Törnrygg):
#   python tools/blender/ansikte_skog.py [mossglob shroom bat treant]
# Samma mått som ansikte.py: P(x, z) i huvudets enhetsmått, u = 0.5 + x/2.2, v = 0.5 + z/2.6 (x åt figurens vänster).
# monster_skog.py lägger bilden på huvudets framsida (mossklumpen: hela kroppens framsida). Bildens nedre vänstra hörn
# blir baksidans färg, så det hålls i grundfärgen.
# Uttrycken är monstrens: neutral, blunk, skrik, ont, dod. neutral sparas också som png för modellen.
import os, sys, math, random
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ansikte import P, quad, rgb, mix, mul, S, S0, SS, klipp, tecken
from ansikte_djur import oga, bryn, linje, ellips, W, UTTRYCK_M
from skog_data import SKOG

UT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ansikten')


def lager(img, rita, blur=0):
    lay = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    rita(ImageDraw.Draw(lay))
    if blur:
        lay = lay.filter(ImageFilter.GaussianBlur(SS * blur))
    img.alpha_composite(lay)


def horn(img, col):
    """Baksidans färg: modellens uv (0.02, 0.02) blir bildens nedre vänstra hörn (glTF vänder v), så det hålls i grundfärgen."""
    ImageDraw.Draw(img).rectangle([0, S * 0.94, S * 0.06, S], fill=col)


def flackar(dr, rnd, n, xs, zs, rs, cols, undvik=()):
    for i in range(n):
        x, z = rnd.uniform(*xs), rnd.uniform(*zs)
        if any(abs(x - a) < b and abs(z - c) < e for a, c, b, e in undvik):
            continue
        r = rnd.uniform(*rs)
        ellips(dr, x, z, r * rnd.uniform(0.8, 1.4), r, cols[i % len(cols)])


def halo(img, pts, col, r, blur=10):
    def rita(dl):
        for x, z in pts:
            ellips(dl, x, z, r * 1.25, r, col)
    lager(img, rita, blur)


def oppen_mun(img, upp, ner, inne, mc, tander=(), tunga=None, kant=0.02):
    """Öppen mun: övre kurvan upp [(x,z)...], nedre kurvan ner (från höger till vänster). tander: [(x, z_rot, z_spets, bredd)]."""
    form = [P(*p) for p in upp + ner[1:-1]]

    def rita(dl):
        dl.polygon(form, fill=inne)
        if tunga:
            ellips(dl, *tunga)
        for x, z0, z1, b in tander:
            dl.polygon([P(x - b, z0), P(x + b, z0), P(x, z1)], fill=(255, 250, 238, 255))
    klipp(img, form, rita)
    ImageDraw.Draw(img).line(form + [form[0]], fill=mc, width=W(kant), joint='curve')


def vagmun(dr, x0, x1, z, amp, col, w=0.026):
    pts = [(x0 + (x1 - x0) * i / 8, z + (amp if i % 2 else -amp)) for i in range(9)]
    linje(dr, pts, col, w)


# ---------------------------------------------------------------- mossklump
def mossglob(d, u):
    """Sur mossig klump: halvstängda bärnstensögon under tjocka mossbryn, mosslappar och lavprickar, underbett med två små huggtänder."""
    rnd = random.Random(3)
    hud, mork, ljus = rgb(d['hud']), rgb(d['har']), rgb(d['har2'])
    img = Image.new('RGBA', (S, S), hud)
    # mossa: mjuk mörk zon upptill, sedan tusentals små prickar (mosstrån) i tre toner som glesnar nedåt
    ogonzon = ((0.36, 0.12, 0.3, 0.25), (-0.36, 0.12, 0.3, 0.25), (0, -0.3, 0.3, 0.2))

    def zon(dl):
        dl.rectangle([0, 0, S, P(0, 0.62)[1]], fill=mul(hud, 0.78, 255))
        flackar(dl, rnd, 14, (-1.1, 1.1), (0.4, 0.75), (0.12, 0.22), [mul(hud, 0.8, 255)], ogonzon)
    lager(img, zon, 22)

    def strå(dl):
        for i in range(16000):
            x, z = rnd.uniform(-1.12, 1.12), rnd.uniform(-1.0, 1.3)
            tat = max(0.0, min(1.0, (z - 0.25) / 0.45))
            if rnd.random() > 0.08 + 0.92 * tat:
                continue
            if any(abs(x - a) < b and abs(z - c) < e for a, c, b, e in ogonzon):
                continue
            col = (mul(hud, 0.62, 220), mul(hud, 0.9, 220), mix(hud, ljus, 0.55, 220))[i % 3]
            r = rnd.uniform(0.005, 0.011)
            ellips(dl, x, z, r, r * 1.3, col)
    lager(img, strå, 0.35)
    # kinder
    def kinder(dl):
        for m in (1, -1):
            ellips(dl, m * 0.52, -0.13, 0.12, 0.06, rgb(d['kind'], 110))
    lager(img, kinder, 3)
    cx, cz, w, h = 0.36, 0.12, 0.36, 0.33
    bc = rgb(d['bryn'])
    for m in (1, -1):
        if u == 'neutral':
            oga(img, d, m, cx, cz, w, h, slant=0.03, lut=0.05, lock=(0.06, 0.13), iris=1.1, liner=1.2)
            bi, bo = (-0.17, 0.1), (0.2, 0.25)
        elif u == 'skrik':
            oga(img, d, m, cx, cz, w * 1.05, h * 1.12, iris=0.72, pupill='liten', liner=1.2)
            bi, bo = (-0.17, 0.16), (0.2, 0.36)
        else:
            oga(img, d, m, cx, cz, w, h, stang={'blunk': 'blunk', 'ont': 'ont', 'dod': 'dod'}[u], liner=1.2)
            bi, bo = ((-0.17, 0.24), (0.2, 0.16)) if u == 'ont' else ((-0.17, 0.12), (0.2, 0.24))
        # tjocka mossbryn med tofsar
        bryn(img, bc, m, cx, cz, bi, bo, 0.09, arch=0.02)
        dr = ImageDraw.Draw(img)
        for j in range(5):
            t = 0.1 + j * 0.2
            uu, vv = bi[0] + (bo[0] - bi[0]) * t, bi[1] + (bo[1] - bi[1]) * t
            linje(dr, [(m * (cx + uu), cz + vv + 0.07), (m * (cx + uu + 0.05), cz + vv + 0.13 + 0.02 * (j % 2))], mul(rgb(d['har']), 1.2), 0.02)
    dr = ImageDraw.Draw(img)
    mc = mul(mork, 0.45)
    if u in ('neutral', 'blunk'):  # surt underbett med två uppåtstående huggtänder
        linje(dr, quad((-0.15, -0.28), (0.0, -0.18), (0.15, -0.28), 14), mc, 0.032)
        for x in (-0.085, 0.085):
            dr.polygon([P(x - 0.03, -0.235), P(x + 0.03, -0.235), P(x + 0.006 * (1 if x > 0 else -1), -0.13)], fill=(255, 250, 236, 255))
            linje(dr, [(x - 0.03, -0.235), (x + 0.006 * (1 if x > 0 else -1), -0.13), (x + 0.03, -0.235)], mc, 0.008)
    elif u == 'skrik':
        oppen_mun(img, quad((-0.2, -0.17), (0.0, -0.12), (0.2, -0.17), 16), quad((0.2, -0.17), (0.0, -0.56), (-0.2, -0.17), 16),
                  rgb('#2a1a10'), mc, tander=[(-0.11, -0.14, -0.22, 0.035), (0.11, -0.14, -0.22, 0.035), (-0.09, -0.48, -0.38, 0.03), (0.09, -0.48, -0.38, 0.03)],
                  tunga=(0.0, -0.44, 0.11, 0.06, rgb('#c86a5a')))
        tecken(img, d, ['ilska'])
    elif u == 'ont':
        vagmun(dr, -0.15, 0.15, -0.24, 0.025, mc)
        tecken(img, d, ['svett'])
    else:
        vagmun(dr, -0.15, 0.15, -0.24, 0.02, mc)
        dr.polygon([P(*p) for p in quad((0.02, -0.25), (0.07, -0.42), (0.12, -0.24), 10)], fill=rgb('#c86a5a'))
    horn(img, hud)
    return img.resize((S0, S0), Image.LANCZOS)


# ---------------------------------------------------------------- sporhatt
def shroom(d, u):
    """Lömsk svamp: sneda giftgröna ögon med kattpupill under hattens skugga, fräknar, lila vårtor och ett snett flin med en huggtand."""
    rnd = random.Random(5)
    hud, hud2 = rgb(d['hud']), rgb(d['hud2'])
    img = Image.new('RGBA', (S, S), hud)

    def skugga(dl):  # hattens skugga över pannan och skivornas strimmor
        dl.rectangle([0, 0, S, P(0, 0.62)[1]], fill=mul(hud, 0.62, 255))
        for i in range(-10, 11):
            x = i * 0.11
            dl.line([P(x, 1.3), P(x * 1.05, 0.66)], fill=mul(hud, 0.5, 200), width=W(0.02))
    lager(img, skugga, 5)

    def flack(dl):
        flackar(dl, rnd, 18, (-1.0, 1.0), (-0.9, 0.5), (0.04, 0.08), [rgb(d['kind'], 120), mul(hud2, 0.9, 120)], ((0.38, 0.08, 0.3, 0.2), (-0.38, 0.08, 0.3, 0.2), (0, -0.3, 0.3, 0.15)))
    lager(img, flack, 1.5)
    dr = ImageDraw.Draw(img)
    for m in (1, -1):  # fräknar
        for j in range(7):
            ellips(dr, m * (0.42 + rnd.uniform(-0.12, 0.12)), -0.2 + rnd.uniform(-0.07, 0.06), 0.014, 0.014, mul(hud2, 0.8))
    # giftgrönt sken runt ögonen
    cx, cz, w, h = 0.38, 0.1, 0.38, 0.27
    if u in ('neutral', 'skrik'):
        halo(img, [(cx, cz), (-cx, cz)], rgb(d['glod'], 90), 0.2, 12)
    bc = rgb(d['bryn'])
    for m in (1, -1):
        if u == 'neutral':
            oga(img, d, m, cx, cz, w, h, slant=0.08, lut=0.06, pupill='slit', iris=1.05, liner=1.3)
            bi, bo = (-0.19, 0.08), (0.2, 0.22)
        elif u == 'skrik':
            oga(img, d, m, cx, cz, w * 1.04, h * 1.3, slant=0.05, pupill='slit', iris=0.75, liner=1.3)
            bi, bo = (-0.19, 0.12), (0.2, 0.34)
        else:
            oga(img, d, m, cx, cz, w, h, stang={'blunk': 'blunk', 'ont': 'ont', 'dod': 'dod'}[u], liner=1.3)
            bi, bo = ((-0.19, 0.22), (0.2, 0.15)) if u == 'ont' else ((-0.19, 0.12), (0.2, 0.22))
        bryn(img, bc, m, cx, cz, bi, bo, 0.06)
    dr = ImageDraw.Draw(img)
    mc = mul(rgb(d['har']), 0.8)
    if u in ('neutral', 'blunk'):  # snett flin, en huggtand
        linje(dr, quad((-0.2, -0.3), (0.0, -0.36), (0.22, -0.22), 14), mc, 0.028)
        linje(dr, [(0.2, -0.2), (0.25, -0.25)], mc, 0.02)
        dr.polygon([P(0.07, -0.33), P(0.12, -0.32), P(0.098, -0.42)], fill=(255, 250, 238, 255))
    elif u == 'skrik':
        oppen_mun(img, quad((-0.22, -0.24), (0.0, -0.2), (0.22, -0.24), 16), quad((0.22, -0.24), (0.0, -0.66), (-0.22, -0.24), 16),
                  rgb('#3a1020'), mc, tander=[(-0.13, -0.21, -0.31, 0.035), (0.13, -0.21, -0.31, 0.035), (0.0, -0.21, -0.27, 0.03)],
                  tunga=(0.0, -0.54, 0.12, 0.06, rgb('#c85a7a')))
        def sporer(dl):  # sporer ur munnen
            for j in range(14):
                ellips(dl, rnd.uniform(-0.5, 0.5), rnd.uniform(-1.0, -0.6), 0.025, 0.025, rgb(d['glod'], 220))
        lager(img, sporer, 0.5)
        tecken(img, d, ['ilska'])
    elif u == 'ont':
        form = [P(*p) for p in [(-0.2, -0.3), (0.2, -0.3), (0.18, -0.42), (-0.18, -0.42)]]

        def rita(dl):
            dl.polygon(form, fill=(255, 250, 238, 255))
            dl.line([P(-0.2, -0.36), P(0.2, -0.36)], fill=mul(hud, 0.6), width=W(0.01))
            for j in range(1, 5):
                x = -0.2 + 0.4 * j / 5
                dl.line([P(x, -0.29), P(x, -0.43)], fill=mul(hud, 0.6), width=W(0.008))
        klipp(img, form, rita)
        ImageDraw.Draw(img).line(form + [form[0]], fill=mc, width=W(0.018))
        tecken(img, d, ['svett'])
    else:
        vagmun(dr, -0.16, 0.16, -0.32, 0.022, mc)
        dr.polygon([P(*p) for p in quad((0.0, -0.33), (0.06, -0.52), (0.12, -0.32), 10)], fill=rgb('#c85a7a'))
    horn(img, hud)
    return img.resize((S0, S0), Image.LANCZOS)


# ---------------------------------------------------------------- skymningsfladdermus
def bat(d, u):
    """Fladdermus: mörk päls med ljus mask, stora glödande röda ögon, bladformad näsa och två långa huggtänder."""
    rnd = random.Random(9)
    hud, mork, ljus = rgb(d['hud']), rgb(d['har']), rgb(d['har2'])
    img = Image.new('RGBA', (S, S), hud)

    def mask(dl):
        for m in (1, -1):
            ellips(dl, m * 0.4, 0.08, 0.36, 0.28, mix(hud, ljus, 0.45))
        ellips(dl, 0, -0.36, 0.34, 0.3, mix(hud, ljus, 0.55))
        dl.polygon([P(-0.12, 1.3), P(0.12, 1.3), P(0.05, 0.3), P(0, 0.18), P(-0.05, 0.3)], fill=mork)  # V-märke i pannan
        for m in (1, -1):
            dl.polygon([P(m * 0.75, 0.75), P(m * 1.1, 0.5), P(m * 1.1, 0.9), P(m * 0.9, 1.1)], fill=mork)
    lager(img, mask, 6)
    # pälsstrån: ut från ansiktets mitt
    dr = ImageDraw.Draw(img)
    for i in range(420):
        a = rnd.uniform(0, 2 * math.pi)
        r0 = rnd.uniform(0.62, 1.4)
        x, z = math.cos(a) * r0 * 1.0, math.sin(a) * r0 * 1.1
        if abs(x) > 1.12 or abs(z) > 1.32:
            continue
        L = rnd.uniform(0.05, 0.1)
        col = mul(mork, 1.0, 200) if i % 3 else mix(hud, ljus, 0.3, 200)
        linje(dr, [(x, z), (x + math.cos(a) * L, z + math.sin(a) * L)], col, 0.01)
    cx, cz, w, h = 0.4, 0.12, 0.44, 0.28
    if u in ('neutral', 'skrik'):
        halo(img, [(cx, cz), (-cx, cz)], rgb(d['glod'], 110), 0.24, 12)
    bc = rgb(d['bryn'])
    for m in (1, -1):
        if u == 'neutral':
            oga(img, d, m, cx, cz, w, h, slant=0.1, lut=0.07, pupill='slit', iris=1.1, liner=1.35, glod=True)
            bi, bo = (-0.22, 0.08), (0.24, 0.3)
        elif u == 'skrik':
            oga(img, d, m, cx, cz, w * 1.04, h * 1.35, slant=0.06, pupill='slit', iris=0.72, liner=1.35, glod=True)
            bi, bo = (-0.22, 0.06), (0.24, 0.38)
        else:
            oga(img, d, m, cx, cz, w, h, stang={'blunk': 'blunk', 'ont': 'ont', 'dod': 'dod'}[u], liner=1.3)
            bi, bo = ((-0.22, 0.24), (0.24, 0.16)) if u == 'ont' else ((-0.22, 0.14), (0.24, 0.26))
        bryn(img, bc, m, cx, cz, bi, bo, 0.08)
        dr = ImageDraw.Draw(img)
        for j in range(3):  # tofsar i brynens yttre ände
            linje(dr, [(m * (cx + bo[0] - 0.02 * j), cz + bo[1] + 0.02), (m * (cx + bo[0] + 0.1 - 0.03 * j), cz + bo[1] + 0.14 - 0.03 * j)], bc, 0.02)
    dr = ImageDraw.Draw(img)
    # bladnäsa
    nc = rgb(d['nos'])
    blad = [(0.0, 0.06), (0.06, -0.04), (0.11, -0.16), (0.12, -0.24), (0.06, -0.28), (0.0, -0.26), (-0.06, -0.28), (-0.12, -0.24), (-0.11, -0.16), (-0.06, -0.04)]
    dr.polygon([P(*p) for p in blad], fill=nc)
    dr.line([P(*p) for p in blad + blad[:1]], fill=mul(nc, 0.5), width=W(0.012))
    linje(dr, [(0.0, 0.0), (0.0, -0.16)], mul(nc, 0.7), 0.01)
    for m in (1, -1):
        ellips(dr, m * 0.05, -0.22, 0.025, 0.018, rgb('#2a1018'))
    ellips(dr, -0.04, -0.1, 0.02, 0.04, mix(nc, (255, 255, 255), 0.5))
    mc = mul(mork, 0.6)
    tand = (255, 250, 238, 255)
    if u in ('neutral', 'blunk'):  # stängd mun, huggtänderna över läppen
        linje(dr, quad((-0.26, -0.36), (-0.12, -0.46), (0.0, -0.4), 12), mc, 0.022)
        linje(dr, quad((0.0, -0.4), (0.12, -0.46), (0.26, -0.36), 12), mc, 0.022)
        for x in (-0.12, 0.12):
            dr.polygon([P(x - 0.035, -0.44), P(x + 0.035, -0.44), P(x * 0.9, -0.64)], fill=tand)
            dr.line([P(x - 0.035, -0.44), P(x * 0.9, -0.64), P(x + 0.035, -0.44)], fill=mc, width=W(0.008))
    elif u == 'skrik':
        oppen_mun(img, [(-0.3, -0.36), (-0.12, -0.34), (0.0, -0.37), (0.12, -0.34), (0.3, -0.36)], quad((0.3, -0.36), (0.0, -0.86), (-0.3, -0.36), 16),
                  rgb('#3a0a16'), mc, tander=[(-0.15, -0.34, -0.56, 0.04), (0.15, -0.34, -0.56, 0.04), (-0.06, -0.34, -0.42, 0.025), (0.06, -0.34, -0.42, 0.025),
                                              (-0.13, -0.78, -0.62, 0.03), (0.13, -0.78, -0.62, 0.03)], tunga=(0.0, -0.7, 0.13, 0.07, rgb('#d0607a')))
        tecken(img, d, ['ilska'])
    elif u == 'ont':
        form = [P(*p) for p in [(-0.22, -0.4), (0.22, -0.4), (0.2, -0.52), (-0.2, -0.52)]]

        def rita(dl):
            dl.polygon(form, fill=tand)
            dl.line([P(-0.22, -0.46), P(0.22, -0.46)], fill=mul(ljus, 0.6), width=W(0.01))
            for j in range(1, 6):
                x = -0.22 + 0.44 * j / 6
                dl.line([P(x, -0.39), P(x, -0.53)], fill=mul(ljus, 0.6), width=W(0.008))
        klipp(img, form, rita)
        ImageDraw.Draw(img).line(form + [form[0]], fill=mc, width=W(0.018))
        tecken(img, d, ['svett'])
    else:
        linje(dr, quad((-0.24, -0.42), (0.0, -0.38), (0.24, -0.42), 10), mc, 0.022)
        dr.polygon([P(*p) for p in quad((0.0, -0.41), (0.08, -0.7), (0.16, -0.41), 12)], fill=rgb('#d0607a'))
        for x in (-0.12,):
            dr.polygon([P(x - 0.03, -0.42), P(x + 0.03, -0.42), P(x, -0.56)], fill=tand)
    horn(img, hud)
    return img.resize((S0, S0), Image.LANCZOS)


# ---------------------------------------------------------------- Äldste Törnrygg
def gloda(img, d, m, cx, cz, w, h, slant=0.0, lut=0.0, iris=1.0, stang=None, slackt=False):
    """Glödande ögon utan ögonvita i en djup barkhåla. stang: blunk/ont/dod."""
    g = lambda u_, v_: P(m * (cx + u_), cz + v_)
    fr = rgb(d['frans'])
    gl = rgb(d['glod'])
    dr = ImageDraw.Draw(img)
    if stang == 'blunk':
        linje(dr, [(m * (cx + a), cz + b) for a, b in quad((-w / 2, -slant), (0, -h * 0.25), (w / 2, slant), 12)], mix(gl, (255, 255, 255), 0.3), 0.03)
        return
    if stang in ('ont', 'dod'):
        col = mul(gl, 0.55) if stang == 'ont' else rgb(d['bark3'])
        if stang == 'ont':
            for a, b, c in (((w / 2, h * 0.4), (-w / 2 + 0.03, 0.0), (w / 2, -h * 0.4)),):
                linje(dr, [(m * (cx + a[0]), cz + a[1]), (m * (cx + b[0]), cz + b[1]), (m * (cx + c[0]), cz + c[1])], col, 0.045)
        else:
            for a, b in (((-w * 0.35, h * 0.45), (w * 0.35, -h * 0.45)), ((w * 0.35, h * 0.45), (-w * 0.35, -h * 0.45))):
                linje(dr, [(m * (cx + a[0]), cz + a[1]), (m * (cx + b[0]), cz + b[1])], col, 0.05)
        return
    up = quad((-w / 2, -slant), (0.0, h * 1.1), (w / 2, slant), 24)
    lo = quad((w / 2, slant), (0.0, -h * 0.9), (-w / 2, -slant), 24)
    n = len(up) - 1
    if lut:
        up = [(a, b - lut * (1 - j / n) ** 1.3) for j, (a, b) in enumerate(up)]
    form = [g(*p) for p in up + lo[1:-1]]
    halo(img, [(m * cx, cz)], rgb(d['glod'], 150), w * 0.55, 10)

    def rita(dl):
        y0 = min(p[1] for p in form)
        y1 = max(p[1] for p in form)
        for y in range(int(y0), int(y1) + 1):
            t = min(1.0, max(0.0, (y - y0) / max(1, y1 - y0)))
            dl.line([(0, y), (S, y)], fill=mix(mix(gl, (255, 255, 255), 0.55), mul(gl, 0.75), t ** 0.8))
        pcx, pcy = g(0.0, -0.01 * h)
        ph = (y1 - y0) * 0.45 * iris
        pw = S * w * 0.05 * iris
        dl.polygon([(pcx, pcy - ph), (pcx + pw, pcy), (pcx, pcy + ph), (pcx - pw, pcy)], fill=mul(fr, 1.0))
        hx, hy = g(-0.25 * w, 0.25 * h)
        rr = S * 0.012
        dl.ellipse([hx - rr, hy - rr, hx + rr, hy + rr], fill=(255, 255, 255, 255))
    klipp(img, form, rita)
    dr = ImageDraw.Draw(img)
    dr.line(form + [form[0]], fill=fr, width=W(0.02), joint='curve')


def treant(d, u):
    """Uråldrigt barkansikte: ådring och kvistknutor, mossa på pannan, djupa ögonhålor med gröngult glödande ögon under ett tungt
    barkbryn, knotig näsrygg, glödande sprickor på kinderna och en övre käke av träflisor. Underkäken är en egen bit i modellen."""
    rnd = random.Random(11)
    hud, mork, ljus = rgb(d['hud']), rgb(d['har']), rgb(d['har2'])
    img = Image.new('RGBA', (S, S), hud)
    dr = ImageDraw.Draw(img)
    # ådring: vågiga lodräta linjer
    for i in range(70):
        x0 = rnd.uniform(-1.15, 1.15)
        ph, amp = rnd.uniform(0, 6), rnd.uniform(0.01, 0.04)
        z0, z1 = rnd.uniform(-1.3, 0.4), rnd.uniform(0.2, 1.3)
        if z1 < z0 + 0.3:
            z1 = z0 + 0.5
        pts = [(x0 + amp * math.sin(ph + z * 7) + 0.03 * math.sin(z * 2 + x0 * 3), z) for z in [z0 + (z1 - z0) * k / 16 for k in range(17)]]
        linje(dr, pts, mul(mork, 1.0, 230) if i % 4 else mul(ljus, 1.0, 200), rnd.uniform(0.008, 0.02))
    # knutor
    for x, z in ((-0.8, 0.75), (0.75, -0.6), (0.85, 0.85)):
        for k in range(4):
            r = 0.1 - k * 0.022
            a, b = P(x - r, z + r * 0.8)
            c, e = P(x + r, z - r * 0.8)
            dr.ellipse([a, b, c, e], outline=mork if k % 2 == 0 else ljus, width=W(0.012))
    # mossa på pannan och längs kanterna
    def mossa(dl):
        flackar(dl, rnd, 40, (-1.15, 1.15), (0.85, 1.3), (0.06, 0.13), [rgb(d['mossa'], 220)], ((0, 0.3, 0.5, 0.3),))
        flackar(dl, rnd, 6, (-0.9, 0.9), (0.7, 0.9), (0.04, 0.08), [rgb(d['mossa'], 200)], ((0, 0.3, 0.5, 0.3),))
    lager(img, mossa, 4)

    def mossa2(dl):
        flackar(dl, rnd, 30, (-1.15, 1.15), (0.88, 1.3), (0.012, 0.025), [rgb(d['mossa2'], 200)])
    lager(img, mossa2, 0.4)
    cx, cz, w, h = 0.4, 0.08, 0.32, 0.16
    # ögonhålor och mörka kinder under brynet
    def halor(dl):
        for m in (1, -1):
            ellips(dl, m * cx, cz - 0.02, 0.27, 0.19, mul(rgb(d['frans']), 1.4, 235))
            ellips(dl, m * (cx + 0.05), cz - 0.25, 0.2, 0.08, mul(mork, 0.7, 120))
    lager(img, halor, 4)
    # glödande sprickor på kinderna
    gl = rgb(d['glod'])

    def sprickor(dl):
        for m in (1, -1):
            pts = [(m * 0.62, -0.12), (m * 0.7, -0.24), (m * 0.66, -0.34), (m * 0.76, -0.48), (m * 0.72, -0.6)]
            dl.line([P(*p) for p in pts], fill=gl, width=W(0.018), joint='curve')
            dl.line([P(*pts[2]), P(m * 0.85, -0.38)], fill=gl, width=W(0.012))
    if u != 'dod':
        lager(img, lambda dl: sprickor(dl), 3)
        sprickor(ImageDraw.Draw(img))
    # ögonen
    for m in (1, -1):
        if u == 'neutral':
            gloda(img, d, m, cx, cz, w, h, slant=0.05, lut=0.05)
        elif u == 'skrik':
            gloda(img, d, m, cx, cz, w * 1.05, h * 1.5, slant=0.03, iris=0.7)
        else:
            gloda(img, d, m, cx, cz, w, h, stang=u)
    # tungt barkbryn (sänks mot näsan när den är arg)
    for m in (1, -1):
        if u == 'skrik':
            bi, bo = (-0.24, 0.17), (0.26, 0.36)
        elif u in ('ont', 'dod'):
            bi, bo = (-0.24, 0.28), (0.26, 0.2)
        else:
            bi, bo = (-0.24, 0.1), (0.26, 0.28)
        bryn(img, mork, m, cx, cz, bi, bo, 0.14, arch=0.03)
        bryn(img, ljus, m, cx, cz, (bi[0], bi[1] + 0.1), (bo[0], bo[1] + 0.09), 0.03, arch=0.03)
        dr = ImageDraw.Draw(img)
        for j in range(4):  # mossa i brynet
            t = 0.15 + j * 0.23
            uu, vv = bi[0] + (bo[0] - bi[0]) * t, bi[1] + (bo[1] - bi[1]) * t
            linje(dr, [(m * (cx + uu), cz + vv + 0.13), (m * (cx + uu + 0.04), cz + vv + 0.2)], rgb(d['mossa2']), 0.022)
    dr = ImageDraw.Draw(img)
    # knotig näsrygg
    nas = [(-0.07, 0.3), (0.07, 0.3), (0.1, 0.0), (0.13, -0.2), (0.08, -0.28), (-0.08, -0.28), (-0.13, -0.2), (-0.1, 0.0)]
    dr.polygon([P(*p) for p in nas], fill=mix(hud, ljus, 0.4))
    dr.polygon([P(*p) for p in [(0.02, 0.28), (0.07, 0.3), (0.1, 0.0), (0.13, -0.2), (0.08, -0.28), (0.04, -0.2), (0.05, 0.0)]], fill=mul(hud, 0.75))
    for m in (1, -1):
        ellips(dr, m * 0.06, -0.24, 0.035, 0.02, rgb(d['frans']))
    # överkäke: mörk springa med träflisor som tänder
    mc = rgb(d['frans'])
    tand = rgb(d['torn2'])
    if u == 'skrik':
        oppen_mun(img, [(-0.42, -0.44), (-0.2, -0.4), (0.0, -0.43), (0.2, -0.4), (0.42, -0.44)], quad((0.42, -0.44), (0.0, -1.0), (-0.42, -0.44), 16),
                  rgb('#1a0e08'), mc, tander=[(x, -0.41, -0.56 - 0.04 * (i % 2), 0.035) for i, x in enumerate((-0.32, -0.19, -0.06, 0.07, 0.2, 0.33))], kant=0.03)
        def inre(dl):
            ellips(dl, 0, -0.8, 0.22, 0.12, rgb(d['glod'], 160))
        lager(img, inre, 4)
        tecken(img, dict(d, hud=d['hud']), ['ilska'])
    else:
        sp = [(-0.44, -0.45), (-0.25, -0.5), (0.0, -0.47), (0.25, -0.5), (0.44, -0.45)]
        if u == 'ont':
            sp = [(-0.44, -0.47), (-0.22, -0.44), (0.0, -0.49), (0.22, -0.44), (0.44, -0.47)]
        linje(dr, sp, mc, 0.05)
        for i, x in enumerate((-0.33, -0.2, -0.07, 0.07, 0.2, 0.33)):
            z0 = -0.47 - 0.02 * (abs(x) > 0.25)
            L = 0.11 if i % 2 else 0.08
            dr.polygon([P(x - 0.035, z0), P(x + 0.035, z0), P(x + 0.008, z0 - L)], fill=tand)
        if u == 'ont':
            tecken(img, d, ['svett'])
    horn(img, hud)
    return img.resize((S0, S0), Image.LANCZOS)


RITA = {'mossglob': mossglob, 'shroom': shroom, 'bat': bat, 'treant': treant}

if __name__ == '__main__':
    os.makedirs(os.path.join(UT, 'jpg'), exist_ok=True)
    for n in (sys.argv[1:] or list(RITA)):
        d = SKOG[n]
        for u in UTTRYCK_M:
            im = RITA[n](d, u)
            if u == 'neutral':
                im.save(os.path.join(UT, n + '.png'))
            im.convert('RGB').save(os.path.join(UT, 'jpg', f'{n}-{u}.jpg'), quality=88)
        print('ANSIKTE', n, len(UTTRYCK_M))
