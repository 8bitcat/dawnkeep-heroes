# Ansikten för Den sjunkna kryptans monster: python tools/blender/ansikte_krypta.py [skeleton wraith gloomglob warden]
# Samma mått som ansikte.py: P(x, z) i huvudets enhetsmått, u = 0.5 + x/2.2, v = 0.5 + z/2.6 (x åt figurens vänster).
# monster_krypta.py lägger bilden på huvudet (Bengångare och Benväktaren: skallen, Tomhetsanden: ansiktet inne i huvan,
# Dysterklumpen: hela kroppen som daggklumpen). Uttrycken: neutral, blunk, skrik, ont, dod. neutral sparas också som png.
import os, sys, math
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ansikte import P, quad, rgb, mix, mul, S, S0, SS, klipp, tecken
from ansikte_djur import linje, oga, bryn, ellips, W

UT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ansikten')
UTTRYCK_M = ['neutral', 'blunk', 'skrik', 'ont', 'dod']

# färgerna (samma som i monster_krypta.py)
F = {
    'skeleton': dict(hud='#ece2cc', mork='#a89a80', hal='#1c1626', glod='#6ad8ff', frans='#140e18', extra=[]),
    'wraith': dict(hud='#0d0f1e', mork='#1c2240', hal='#05060c', glod='#8ae6ff', frans='#05060c', extra=[]),
    'gloomglob': dict(hud='#3e2656', mork='#24143a', hal='#12081c', glod='#d88aff', ogon='#c060ff', frans='#0e0614', bryn='#140a20', extra=[]),
    'warden': dict(hud='#ddd0b6', mork='#9a8a70', hal='#160e20', glod='#c47aff', frans='#120a18', extra=[]),
}


def poly(dr, pts, col):
    dr.polygon([P(*p) for p in pts], fill=col)


def lager():
    return Image.new('RGBA', (S, S), (0, 0, 0, 0))


def gloria(img, x, z, rx, rz, col, a=150, blur=7):
    """Mjuk glöd (halo) runt en punkt (suddas bara i en ruta runt glöden)."""
    blur *= 3  # mjuk kant: glöden ska tona ut, inte se ut som en klisterlapp
    rx, rz = rx * 0.8, rz * 0.8
    pad = int(SS * blur * 3)
    xa, ya = P(x - rx, z + rz)
    xb, yb = P(x + rx, z - rz)
    bx, by = max(0, int(min(xa, xb)) - pad), max(0, int(min(ya, yb)) - pad)
    ex, ey = min(S, int(max(xa, xb)) + pad), min(S, int(max(ya, yb)) + pad)
    if ex <= bx or ey <= by:
        return
    lay = Image.new('RGBA', (ex - bx, ey - by), (0, 0, 0, 0))
    ImageDraw.Draw(lay).ellipse([min(xa, xb) - bx, min(ya, yb) - by, max(xa, xb) - bx, max(ya, yb) - by], fill=col[:3] + (a,))
    img.alpha_composite(lay.filter(ImageFilter.GaussianBlur(SS * blur)), dest=(bx, by))


def remsa(img, topp, botten, fran=0.55):
    """Vänstra kantremsan (u < 0.03): baksidans färg, en lodrät toning som fortsätter framsidans."""
    dr = ImageDraw.Draw(img)
    x1 = int(P(-1.04, 0)[0])
    for y in range(S):
        t = max(0.0, (y / S - fran) / (1 - fran))
        dr.line([(0, y), (x1, y)], fill=mix(topp, botten, t))


def mandel(cx, cz, w, h, slant=0.0, lut=0.0, n=20):
    """Mandelform (öga) i bildens mått för vänster öga (m=+1): inre hörn mot mitten."""
    inner, outer = (cx - w / 2, cz - slant), (cx + w / 2, cz + slant)
    up = quad(inner, (cx + 0.02 * w, cz + h * 1.1), outer, n)
    if lut:
        up = [(u, v - lut * (1 - j / n) ** 1.3) for j, (u, v) in enumerate(up)]
    lo = quad(outer, (cx, cz - h * 0.9), inner, n)
    return up + lo[1:-1]


def spegla(pts, m):
    return [(m * x, z) for x, z in pts]


def glodoga(img, m, cx, cz, w, h, glod, slant=0.06, lut=0.05, pupill=True, kant=None, iris=1.0):
    """Glödande animeöga utan ögonvita: mandelform med ljus kärna, mörk spaltpupill och glansprickar."""
    g = rgb(glod)
    form = spegla(mandel(cx, cz, w, h, slant, lut), m)
    gloria(img, m * cx, cz, w * 0.8, h * 1.3, g, 170, 9)
    fp = [P(*p) for p in form]

    def rita(dl):
        dl.polygon(fp, fill=mul(g, 0.55))
        for i in range(10):  # ljusare mot mitten och nedåt
            t = i / 9
            ellips(dl, m * cx, cz - h * 0.15 * t, w * 0.5 * (1 - 0.6 * t) * iris, h * 0.95 * (1 - 0.55 * t) * iris, mix(g, (255, 255, 255), 0.15 + 0.6 * t))
        if pupill:
            pw, ph = w * 0.07 * iris, h * 0.62 * iris
            dl.polygon([P(m * cx, cz + ph), P(m * cx + pw, cz), P(m * cx, cz - ph), P(m * cx - pw, cz)], fill=mul(g, 0.12))
        ellips(dl, m * cx - w * 0.14, cz + h * 0.32, w * 0.09, h * 0.2, (255, 255, 255, 255))
        ellips(dl, m * cx + w * 0.12, cz - h * 0.3, w * 0.045, h * 0.1, (255, 255, 255, 230))
    klipp(img, fp, rita)
    if kant:
        ImageDraw.Draw(img).line(fp + [fp[0]], fill=rgb(kant), width=W(0.018), joint='curve')


def stangt(img, m, cx, cz, w, h, glod, typ, fr):
    """Blunk (glödande båge), ont (> <) och dod (X) i glödens eller konturens färg."""
    dr = ImageDraw.Draw(img)
    if typ == 'blunk':
        c = quad((m * (cx - w / 2), cz), (m * cx, cz - h * 0.55), (m * (cx + w / 2), cz + 0.03), 20)
        gloria(img, m * cx, cz - h * 0.2, w * 0.5, h * 0.35, rgb(glod), 120, 5)
        linje(ImageDraw.Draw(img), c, rgb(glod), 0.03)
    elif typ == 'ont':
        a, b, c = (m * (cx + w / 2), cz + h * 0.45), (m * (cx - w / 2 + 0.03), cz), (m * (cx + w / 2), cz - h * 0.45)
        linje(dr, [a, b, c], fr, 0.045)
    elif typ == 'dod':
        for a, b in (((-w * 0.36, h * 0.5), (w * 0.36, -h * 0.5)), ((w * 0.36, h * 0.5), (-w * 0.36, -h * 0.5))):
            linje(dr, [(m * (cx + a[0]), cz + a[1]), (m * (cx + b[0]), cz + b[1])], fr, 0.045)


# ---------------------------------------------------------------- skallar (Bengångaren och Benväktaren)
def skalle(d, u, boss=False):
    """Animeskalle: stora mörka ögonhålor med glödande ögon, tunga brynvalkar, näshåla och en övre tandrad.
    Underkäken är en egen 3D-bit i modellen (öppnas i attacken)."""
    ben, mork, hal, glod = rgb(d['hud']), rgb(d['mork']), rgb(d['hal']), d['glod']
    img = Image.new('RGBA', (S, S), ben)
    # skuggor: kinder, tinningar, under ögonhålorna
    lay = lager()
    dl = ImageDraw.Draw(lay)
    for m in (1, -1):
        ellips(dl, m * 0.86, -0.3, 0.26, 0.5, mork[:3] + (90,))
        ellips(dl, m * 0.42, -0.42, 0.2, 0.1, mork[:3] + (80,))
    ellips(dl, 0, -1.15, 0.9, 0.3, mork[:3] + (120,))
    img.alpha_composite(lay.filter(ImageFilter.GaussianBlur(SS * 16)))
    dr = ImageDraw.Draw(img)
    cx, cz = 0.4, 0.04
    w, h = (0.4, 0.3) if not boss else (0.42, 0.26)
    sk = 1.12 if u == 'skrik' else 1.0
    for m in (1, -1):
        # ögonhålan: rundad, lite sned (yttre hörnet högre)
        hola = spegla([(cx + math.cos(a) * w * 0.62 * sk, cz + math.sin(a) * h * 0.78 * sk + (0.05 if math.cos(a) > 0 else -0.02) * math.cos(a))
                       for a in (i * 2 * math.pi / 40 for i in range(40))], m)
        lay = lager()
        poly(ImageDraw.Draw(lay), hola, mul(mork, 0.7))
        img.alpha_composite(lay.filter(ImageFilter.GaussianBlur(SS * 3)))
        dr = ImageDraw.Draw(img)
        poly(dr, [(x * 0.94 + m * cx * 0.06, z * 0.94 + cz * 0.06) for x, z in hola], hal)
        if u in ('neutral', 'skrik'):
            glodoga(img, m, cx + 0.01, cz - 0.02, w * (0.72 if u == 'neutral' else 0.8), h * (0.42 if u == 'neutral' else 0.62), glod,
                    slant=0.05, lut=0.05 if u == 'neutral' else 0.0, iris=1.0 if u == 'neutral' else 0.85)
        else:
            stangt(img, m, cx + 0.01, cz - 0.02, w * 0.6, h * 0.6, glod, u, rgb(glod) if u != 'dod' else mul(ben, 0.85))
        dr = ImageDraw.Draw(img)
        # brynvalk: tjock benkant över hålan, sned ned mot mitten (arg)
        if u == 'skrik':
            bi, bo = (0.1, cz + h * 0.62), (0.7, cz + h * 1.25)
        elif u in ('ont', 'dod'):
            bi, bo = (0.1, cz + h * 1.05), (0.7, cz + h * 0.75)
        else:
            bi, bo = (0.1, cz + h * 0.72), (0.72, cz + h * 1.05)
        tj = 0.1 if boss else 0.075
        valk = [bi, ((bi[0] + bo[0]) / 2, (bi[1] + bo[1]) / 2 + 0.03), bo, (bo[0] + 0.02, bo[1] + tj * 0.6), ((bi[0] + bo[0]) / 2, (bi[1] + bo[1]) / 2 + tj + 0.03), (bi[0] - 0.02, bi[1] + tj)]
        lay = lager()
        poly(ImageDraw.Draw(lay), spegla(valk, m), mul(mork, 0.62)[:3] + (235,))
        img.alpha_composite(lay.filter(ImageFilter.GaussianBlur(SS * 1.5)))
        dr = ImageDraw.Draw(img)
        linje(dr, spegla([bi, ((bi[0] + bo[0]) / 2, (bi[1] + bo[1]) / 2 + 0.03), bo], m), mul(ben, 1.08), 0.016)
    dr = ImageDraw.Draw(img)
    # näshåla: upp-och-ned-hjärta
    nh = [(0, -0.2), (0.07, -0.23), (0.1, -0.31), (0.05, -0.4), (0, -0.37), (-0.05, -0.4), (-0.1, -0.31), (-0.07, -0.23)]
    poly(dr, nh, hal)
    # kindben (ljus kant under ögonen)
    for m in (1, -1):
        linje(dr, spegla(quad((0.2, -0.26), (0.45, -0.36), (0.72, -0.22), 10), m), mul(ben, 1.1), 0.02)
    # övre tandraden: överläpp-ben, tänder med mörka mellanrum
    z0 = -0.52
    poly(dr, quad((-0.42, z0 + 0.05), (0, z0 + 0.1), (0.42, z0 + 0.05), 16) + [(0.38, z0 - 0.02), (-0.38, z0 - 0.02)], mul(mork, 0.85))
    n = 8
    for i in range(n):
        x0 = -0.36 + 0.72 * i / n
        x1 = x0 + 0.72 / n
        stor = boss and i in (1, n - 2)
        lang = 0.16 if stor else 0.1
        tand = [(x0 + 0.008, z0), (x1 - 0.008, z0), (x1 - 0.012, z0 - lang * 0.75), ((x0 + x1) / 2, z0 - lang), (x0 + 0.012, z0 - lang * 0.75)]
        poly(dr, tand, mix(ben, (255, 255, 255), 0.35))
        dr.line([P(*p) for p in tand + [tand[0]]], fill=hal, width=W(0.009))
    # spricka i pannan (och en till vid dod)
    spr = [(0.18, 0.95), (0.22, 0.78), (0.16, 0.66), (0.24, 0.52)]
    linje(dr, spr, hal, 0.014)
    linje(dr, [(0.22, 0.78), (0.32, 0.72)], hal, 0.01)
    if u == 'dod':
        linje(dr, [(-0.5, 0.9), (-0.42, 0.7), (-0.5, 0.55), (-0.44, 0.42)], hal, 0.014)
    if boss:  # glödande runa i pannan (Benväktarens märke)
        g = rgb(glod)
        rn = [[(0, 0.86), (0, 0.6)], [(-0.1, 0.78), (0, 0.7), (0.1, 0.78)], [(-0.08, 0.62), (0.08, 0.62)]]
        gloria(img, 0, 0.72, 0.13, 0.15, g, 110, 3)
        dr = ImageDraw.Draw(img)
        for s in rn:
            linje(dr, s, mix(g, (255, 255, 255), 0.4), 0.022)
    if u == 'skrik':
        tecken(img, d, ['ilska'])
    elif u == 'ont':
        tecken(img, d, ['svett'])
    remsa(img, ben, mix(ben, mork, 0.6))
    return img.resize((S0, S0), Image.LANCZOS)


# ---------------------------------------------------------------- Tomhetsanden
def wraith(d, u):
    """Mörkt ansikte inne i huvan: sneda glödande isögon och en vass, glödande mun."""
    bas, glod = rgb(d['hud']), rgb(d['glod'])
    img = Image.new('RGBA', (S, S), bas)
    lay = lager()
    dl = ImageDraw.Draw(lay)
    ellips(dl, 0, -0.1, 0.75, 0.85, rgb(d['mork']))
    img.alpha_composite(lay.filter(ImageFilter.GaussianBlur(SS * 22)))
    cx, cz, w, h = 0.38, 0.06, 0.4, 0.17
    for m in (1, -1):
        if u == 'neutral':
            glodoga(img, m, cx, cz, w, h, d['glod'], slant=0.1, lut=0.07)
        elif u == 'skrik':
            glodoga(img, m, cx, cz + 0.02, w * 1.05, h * 1.6, d['glod'], slant=0.06, iris=0.8)
        else:
            stangt(img, m, cx, cz, w, h * 1.3, d['glod'], u, glod if u != 'dod' else mul(glod, 0.6))
    dr = ImageDraw.Draw(img)
    # munnen: tandad springa med glödande kant
    inne = rgb(d['hal'])
    if u in ('neutral', 'blunk'):
        up = [(-0.3, -0.42), (-0.15, -0.46), (0.0, -0.44), (0.15, -0.46), (0.3, -0.42)]
        lo = [(0.3, -0.42), (0.18, -0.52), (0.0, -0.56), (-0.18, -0.52), (-0.3, -0.42)]
    elif u == 'skrik':
        up = quad((-0.3, -0.36), (0.0, -0.3), (0.3, -0.36), 14)
        lo = quad((0.3, -0.36), (0.0, -1.02), (-0.3, -0.36), 18)
    elif u == 'ont':
        up = [(-0.26, -0.44)] + [(-0.26 + 0.52 * i / 8, -0.44 + (0.03 if i % 2 else -0.03)) for i in range(1, 8)] + [(0.26, -0.44)]
        lo = [(0.26, -0.44), (0.0, -0.5), (-0.26, -0.44)]
    else:
        up = [(-0.22, -0.46), (0.22, -0.46)]
        lo = [(0.22, -0.46), (0.0, -0.62), (-0.22, -0.46)]
    form = [P(*p) for p in up + lo[1:-1]]
    gloria(img, 0, -0.5 if u != 'skrik' else -0.66, 0.36, 0.2 if u != 'skrik' else 0.4, glod, 110, 6)

    def rita(dl):
        dl.polygon(form, fill=inne)
        tand = mix(glod, (255, 255, 255), 0.5)
        if u in ('neutral', 'blunk', 'skrik'):
            zt = -0.43 if u != 'skrik' else -0.33
            for x in (-0.2, -0.07, 0.07, 0.2):
                L = 0.09 if abs(x) > 0.1 else 0.06
                dl.polygon([P(x - 0.035, zt + 0.03), P(x + 0.035, zt + 0.03), P(x, zt - L)], fill=tand)
            if u == 'skrik':
                for x in (-0.14, 0.14):
                    dl.polygon([P(x - 0.03, -0.98), P(x + 0.03, -0.98), P(x, -0.86)], fill=tand)
    klipp(img, form, rita)
    ImageDraw.Draw(img).line(form + [form[0]], fill=glod, width=W(0.018), joint='curve')
    # isstrimmor på kinderna (som tårar av frost)
    dr = ImageDraw.Draw(img)
    for m in (1, -1):
        for j in range(2):
            x = m * (0.36 + j * 0.1)
            linje(dr, [(x, -0.08 - j * 0.02), (x + m * 0.02, -0.24 - j * 0.04), (x - m * 0.01, -0.36 - j * 0.05)], mul(glod, 0.55), 0.012)
    if u == 'skrik':
        tecken(img, d, ['ilska'])
    return img.resize((S0, S0), Image.LANCZOS)


# ---------------------------------------------------------------- Dysterklumpen
RUNOR = [  # små glyfer (i runans egna mått, ±0.06)
    [[(0, 0.06), (0, -0.06)], [(0, 0.06), (0.05, 0.0)], [(0, 0.0), (0.05, -0.06)]],
    [[(-0.04, 0.06), (0.04, -0.06)], [(0.04, 0.06), (-0.04, -0.06)], [(-0.04, 0.0), (0.04, 0.0)]],
    [[(0, 0.06), (-0.05, -0.02), (0.05, -0.02), (0, 0.06)], [(0, -0.02), (0, -0.07)]],
    [[(-0.04, -0.06), (-0.04, 0.06), (0.04, 0.0), (-0.04, 0.0)]],
    [[(0, -0.06), (0, 0.06)], [(-0.05, 0.03), (0, 0.06), (0.05, 0.03)], [(-0.05, -0.01), (0, 0.02), (0.05, -0.01)]],
]


def runa(img, typ, x, z, s, col):
    dr = ImageDraw.Draw(img)
    for st in RUNOR[typ % len(RUNOR)]:
        linje(dr, [(x + a * s, z + b * s) for a, b in st], col, 0.016 * s)


def gloomglob(d, u):
    """Dyster klump: halvslutna onda lila ögon, ett snett flin med huggtänder, glödande runor och en dödskalle som skymtar inuti."""
    hud, mork, glod = rgb(d['hud']), rgb(d['mork']), rgb(d['glod'])
    img = Image.new('RGBA', (S, S), hud)
    lay = lager()
    dl = ImageDraw.Draw(lay)
    ellips(dl, 0, -1.0, 1.3, 0.75, mork)  # mörkare nedtill
    for m in (1, -1):
        ellips(dl, m * 1.0, 0.0, 0.3, 0.9, mork[:3] + (160,))
    img.alpha_composite(lay.filter(ImageFilter.GaussianBlur(SS * 18)))
    # dödskallen som skymtar inuti (nedanför munnen)
    sk = (0, -0.66)
    lay = lager()
    dl = ImageDraw.Draw(lay)
    skc = mix(hud, rgb('#b89ad0'), 0.45)
    ellips(dl, sk[0], sk[1] + 0.03, 0.2, 0.17, skc)
    dl.polygon([P(-0.12, sk[1] - 0.08), P(0.12, sk[1] - 0.08), P(0.09, sk[1] - 0.2), P(-0.09, sk[1] - 0.2)], fill=skc)
    for m in (1, -1):
        ellips(dl, m * 0.075, sk[1] + 0.02, 0.055, 0.05, mul(hud, 0.6))
    dl.polygon([P(0, sk[1] - 0.04), P(0.025, sk[1] - 0.09), P(-0.025, sk[1] - 0.09)], fill=mul(hud, 0.6))
    for i in range(4):
        x = -0.07 + i * 0.047
        dl.line([P(x, sk[1] - 0.12), P(x, sk[1] - 0.19)], fill=mul(hud, 0.65), width=W(0.008))
    img.alpha_composite(lay.filter(ImageFilter.GaussianBlur(SS * 2.5)))
    gloria(img, sk[0], sk[1], 0.3, 0.26, glod, 60, 10)
    # glödande runor runt ansiktet
    gl = mix(glod, (255, 255, 255), 0.35)
    pos = [(-0.82, 0.38), (-0.9, 0.0), (-0.78, -0.42), (0.84, 0.34), (0.9, -0.06), (0.76, -0.46), (-0.42, 0.68), (0.4, 0.7), (-0.5, -0.82), (0.52, -0.84)]
    for i, (x, z) in enumerate(pos):
        gloria(img, x, z, 0.07, 0.07, glod, 55, 5)
        runa(img, i, x, z, 1.1, gl)
    cx, cz, w, h = 0.36, 0.12, 0.38, 0.34
    dd = dict(d, ogon=d['ogon'])
    bc = rgb(d['bryn'])
    for m in (1, -1):
        if u == 'neutral':
            oga(img, dd, m, cx, cz, w, h, slant=0.04, lock=(0.0, 0.13), iris=1.05, liner=1.2, pupill='slit')
            bryn(img, bc, m, cx, cz, (-0.17, 0.08), (0.2, 0.27), 0.07)
        elif u == 'skrik':
            oga(img, dd, m, cx, cz, w * 1.05, h * 1.08, iris=0.7, pupill='slit', liner=1.2)
            bryn(img, bc, m, cx, cz, (-0.17, 0.14), (0.2, 0.38), 0.075)
        else:
            stangt(img, m, cx, cz, w, h * 0.7, d['glod'], u, rgb(d['frans']) if u != 'blunk' else glod)
            bryn(img, bc, m, cx, cz, (-0.17, 0.24 if u == 'ont' else 0.14), (0.2, 0.17 if u == 'ont' else 0.26), 0.06)
    dr = ImageDraw.Draw(img)
    inne, tunga, tand = rgb('#12061c'), rgb('#9a3a8a'), rgb('#f4ecff')
    if u in ('neutral', 'blunk'):  # snett, brett flin med huggtänder
        up = quad((-0.26, -0.2), (0.0, -0.28), (0.3, -0.14), 16)
        lo = quad((0.3, -0.14), (0.04, -0.44), (-0.26, -0.2), 16)
    elif u == 'skrik':
        up = quad((-0.26, -0.18), (0.0, -0.14), (0.26, -0.18), 16)
        lo = quad((0.26, -0.18), (0.0, -0.58), (-0.26, -0.18), 18)
    elif u == 'ont':
        up = [(-0.22, -0.24), (0.22, -0.24)]
        lo = [(0.22, -0.24), (0.2, -0.33), (-0.2, -0.33), (-0.22, -0.24)]
    else:
        up = quad((-0.2, -0.26), (0.0, -0.2), (0.2, -0.26), 10)
        lo = quad((0.2, -0.26), (0.0, -0.34), (-0.2, -0.26), 10)
    form = [P(*p) for p in up + lo[1:-1]]

    def rita(dl):
        dl.polygon(form, fill=inne)
        if u in ('neutral', 'blunk', 'skrik'):
            ellips(dl, 0.03, -0.44 if u == 'skrik' else -0.36, 0.14, 0.07, tunga)
            for x, L in ((-0.16, 0.12), (-0.04, 0.07), (0.08, 0.07), (0.2, 0.12)):
                zt = (-0.2 - 0.06 * (1 - ((x + 0.26) / 0.56 * 2 - 1) ** 2) + 0.06 * (x + 0.26) / 0.56) if u != 'skrik' else -0.15
                dl.polygon([P(x - 0.035, zt + 0.04), P(x + 0.035, zt + 0.04), P(x, zt - L)], fill=tand)
            if u == 'skrik':
                for x in (-0.12, 0.12):
                    dl.polygon([P(x - 0.03, -0.58), P(x + 0.03, -0.58), P(x, -0.47)], fill=tand)
        elif u == 'ont':
            dl.polygon(form, fill=tand)
            for j in range(1, 6):
                x = -0.22 + 0.44 * j / 6
                dl.line([P(x, -0.23), P(x, -0.34)], fill=mul(tand, 0.6), width=W(0.008))
    klipp(img, form, rita)
    ImageDraw.Draw(img).line(form + [form[0]], fill=mul(hud, 0.4), width=W(0.02), joint='curve')
    if u == 'skrik':
        tecken(img, d, ['ilska'])
    elif u == 'ont':
        tecken(img, d, ['svett'])
    # blank glans uppe till vänster (bildens vänstra = figurens högra)
    gl2 = lager()
    dg = ImageDraw.Draw(gl2)
    dg.polygon([P(*p) for p in quad((-0.62, 0.55), (-0.45, 0.78), (-0.15, 0.82), 12) + quad((-0.15, 0.82), (-0.42, 0.7), (-0.55, 0.5), 12)], fill=(230, 210, 255, 120))
    img.alpha_composite(gl2)
    return img.resize((S0, S0), Image.LANCZOS)


RITA = {'skeleton': lambda d, u: skalle(d, u), 'warden': lambda d, u: skalle(d, u, boss=True), 'wraith': wraith, 'gloomglob': gloomglob}

if __name__ == '__main__':
    os.makedirs(os.path.join(UT, 'jpg'), exist_ok=True)
    for n in (sys.argv[1:] or list(RITA)):
        d = F[n]
        for u in UTTRYCK_M:
            im = RITA[n](d, u)
            if u == 'neutral':
                im.convert('RGB').save(os.path.join(UT, n + '.jpg'), quality=90)
            im.convert('RGB').save(os.path.join(UT, 'jpg', f'{n}-{u}.jpg'), quality=88)
        print('ANSIKTE', n, len(UTTRYCK_M))
