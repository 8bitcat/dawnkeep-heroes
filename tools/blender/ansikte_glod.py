# Ansikten för Glödtopparnas monster (glödödla, basaltgolem, glödimp, glödwyvern): python tools/blender/ansikte_glod.py [salamander golem imp wyvern]
# Samma mått som ansikte.py/ansikte_djur.py: P(x, z) i huvudets enhetsmått, u = 0.5 + x/2.2, v = 0.5 + z/2.6 (x åt figurens vänster).
# monster_glod.py lägger bilden på huvudet framifrån. Uttrycken: neutral, blunk, skrik, ont, dod. neutral sparas också som png för modellen.
import os, sys, math
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ansikte import P, quad, rgb, mix, mul, S, S0, SS, klipp, tecken
from ansikte_djur import oga, bryn, linje, ellips, W
from glod_data import GLOD

UT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ansikten')
UTTRYCK_M = ['neutral', 'blunk', 'skrik', 'ont', 'dod']
STANG = {'blunk': 'blunk', 'ont': 'ont', 'dod': 'dod'}


def lager(img, rita, blur=0):
    lay = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    rita(ImageDraw.Draw(lay))
    if blur:
        lay = lay.filter(ImageFilter.GaussianBlur(SS * blur))
    img.alpha_composite(lay)


def spricka(dr, pts, col, w):
    """Sicksackig spricka (glödande lava i fjällen/stenen)."""
    linje(dr, pts, col, w)


def eldmun(img, form, d, tander_upp=(), tander_ned=(), tunga=None):
    """Öppen mun med eld inne: mörk kant, glöd som ljusnar mot mitten, vassa tänder."""
    def rita(dl):
        dl.polygon(form, fill=rgb(d['mun']))
        xs = [p[0] for p in form]
        ys = [p[1] for p in form]
        cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2 + (max(ys) - min(ys)) * 0.12
        rx, ry = (max(xs) - min(xs)) / 2, (max(ys) - min(ys)) / 2
        for k, f in ((0.85, mix(rgb(d['mun']), rgb(d['glod']), 0.6)), (0.62, rgb(d['glod'])), (0.36, rgb(d['glod2'])), (0.16, (255, 250, 220, 255))):
            dl.ellipse([cx - rx * k, cy - ry * k * 0.85, cx + rx * k, cy + ry * k * 0.85], fill=f)
        if tunga:
            x, z, a, b = tunga
            ellips(dl, x, z, a, b, rgb(d['tunga']))
        for t in tander_upp:
            dl.polygon([P(*p) for p in t], fill=rgb(d['ben']))
        for t in tander_ned:
            dl.polygon([P(*p) for p in t], fill=rgb(d['ben']))
    klipp(img, form, rita)


# ---------------------------------------------------------------- glödödla
def salamander(d, u):
    """Vildsint ödla: breda gula reptilögon med kattpupill under tunga fjällbryn, mörk pannmask med lavasprickor,
    bred ödlemun längs nosen (nosen ligger i bilden mellan z -0.6 och 0.1), näsborrar som ryker."""
    hud, mork, ljus = rgb(d['hud']), rgb(d['hud2']), rgb(d['har2'])
    gl, gl2 = rgb(d['glod']), rgb(d['glod2'])
    img = Image.new('RGBA', (S, S), hud)

    def mask(dl):  # mörk panna, ljus underkäke
        dl.polygon([P(-1.2, 0.3), P(-0.62, 0.34), P(-0.25, 0.2), P(0.0, 0.1), P(0.25, 0.2), P(0.62, 0.34), P(1.2, 0.3), P(1.2, 1.4), P(-1.2, 1.4)], fill=mork)
        dl.polygon([P(-1.2, -0.5), P(-0.5, -0.46), P(0.0, -0.44), P(0.5, -0.46), P(1.2, -0.5), P(1.2, -1.4), P(-1.2, -1.4)], fill=ljus)
    lager(img, mask, blur=2)
    dr = ImageDraw.Draw(img)
    # lavasprickor över pannan och kinderna
    for pts in ([(0.0, 0.95), (0.05, 0.75), (-0.04, 0.6), (0.02, 0.42)], [(-0.3, 0.9), (-0.22, 0.72), (-0.3, 0.6)], [(0.32, 0.88), (0.26, 0.7), (0.34, 0.58)],
                [(0.78, 0.0), (0.92, -0.1), (0.88, -0.24)], [(-0.78, 0.0), (-0.92, -0.1), (-0.88, -0.24)]):
        linje(dr, pts, mul(gl, 0.75), 0.03)
        linje(dr, pts, gl2, 0.012)
    # fjällrader på pannan
    for j in range(3):
        for i in range(-3, 4):
            x, z = i * 0.16 + (j % 2) * 0.08, 0.62 + j * 0.13
            if abs(x) < 0.08:
                continue
            linje(dr, quad((x - 0.06, z), (x, z - 0.05), (x + 0.06, z), 6), mul(mork, 0.7), 0.012)
    cx, cz, w, h = 0.44, 0.17, 0.38, 0.2
    bc = rgb(d['bryn'])
    for m in (1, -1):
        if u == 'neutral':
            oga(img, d, m, cx, cz, w, h, slant=0.07, lut=0.07, pupill='slit', liner=1.3, glod=True)
            bryn(img, bc, m, cx, cz, (-0.22, 0.1), (0.24, 0.24), 0.08)
        elif u == 'skrik':
            oga(img, d, m, cx, cz, w * 1.05, h * 1.4, slant=0.05, pupill='slit', iris=0.72, liner=1.3, glod=True)
            bryn(img, bc, m, cx, cz, (-0.22, 0.07), (0.24, 0.33), 0.09)
        else:
            oga(img, d, m, cx, cz, w, h, stang=STANG[u], liner=1.25)
            bryn(img, bc, m, cx, cz, (-0.22, 0.17 if u != 'ont' else 0.26), (0.24, 0.24 if u != 'ont' else 0.16), 0.075)
    dr = ImageDraw.Draw(img)
    # näsborrar med glöd
    for m in (1, -1):
        ellips(dr, m * 0.14, -0.1, 0.05, 0.028, rgb('#1a0806'))
        ellips(dr, m * 0.14, -0.1, 0.025, 0.012, gl)
    mc = mul(mork, 0.6)
    if u in ('neutral', 'blunk'):  # brett ödleflin med glöd i mungiporna och huggtänder
        upp = quad((-0.56, -0.3), (0.0, -0.44), (0.56, -0.3), 20)
        form = [P(*p) for p in upp + quad((0.56, -0.3), (0.0, -0.36), (-0.56, -0.3), 20)[1:-1]]
        eldmun(img, [P(*p) for p in upp + [(0.5, -0.34), (0.0, -0.47), (-0.5, -0.34)]], d)
        dr = ImageDraw.Draw(img)
        linje(dr, upp, mc, 0.026)
        for x in (-0.36, -0.2, 0.2, 0.36):
            dr.polygon([P(x - 0.035, -0.36 - 0.06 * (1 - abs(x) / 0.6)), P(x + 0.035, -0.36 - 0.06 * (1 - abs(x) / 0.6)), P(x, -0.5 + abs(x) * 0.12)], fill=rgb(d['ben']))
    elif u == 'skrik':  # käften vidöppen med eld
        up = quad((-0.55, -0.28), (0.0, -0.36), (0.55, -0.28), 20)
        lo = quad((0.55, -0.28), (0.0, -0.95), (-0.55, -0.28), 20)
        form = [P(*p) for p in up + lo[1:-1]]
        tu = [[(x - 0.045, -0.31), (x + 0.045, -0.31), (x, -0.46)] for x in (-0.4, -0.24, -0.08, 0.08, 0.24, 0.4)]
        td = [[(x - 0.04, -0.7 + abs(x) * 0.6), (x + 0.04, -0.7 + abs(x) * 0.6), (x, -0.58 + abs(x) * 0.6)] for x in (-0.3, -0.15, 0.15, 0.3)]
        eldmun(img, form, d, tu, td, tunga=(0.0, -0.78, 0.18, 0.07))
        ImageDraw.Draw(img).line(form + [form[0]], fill=mc, width=W(0.024), joint='curve')
        dr = ImageDraw.Draw(img)
        for m in (1, -1):  # rynkor över nosen
            for j in range(3):
                linje(dr, [(m * (0.08 + j * 0.06), 0.02 - j * 0.02), (m * (0.12 + j * 0.06), -0.05 - j * 0.02)], mul(hud, 0.55), 0.014)
        tecken(img, d, ['ilska'])
    elif u == 'ont':  # sammanbitna tänder
        form = [P(*p) for p in [(-0.4, -0.3), (0.4, -0.3), (0.36, -0.46), (-0.36, -0.46)]]

        def rita(dl):
            dl.polygon(form, fill=rgb(d['ben']))
            dl.line([P(-0.4, -0.38), P(0.4, -0.38)], fill=mul(rgb(d['ben']), 0.6), width=W(0.01))
            for j in range(1, 8):
                x = -0.4 + 0.8 * j / 8
                dl.line([P(x, -0.29), P(x, -0.47)], fill=mul(rgb(d['ben']), 0.65), width=W(0.008))
        klipp(img, form, rita)
        ImageDraw.Draw(img).line(form + [form[0]], fill=mc, width=W(0.02))
        tecken(img, d, ['svett'])
    elif u == 'dod':  # slapp mun, tungan ute, rök ur näsan
        linje(dr, quad((-0.5, -0.36), (0.0, -0.3), (0.5, -0.36), 16), mc, 0.026)
        dr.polygon([P(*p) for p in quad((0.06, -0.35), (0.18, -0.72), (0.3, -0.34), 12)], fill=rgb(d['tunga']))
        linje(dr, [(0.18, -0.4), (0.18, -0.58)], mul(rgb(d['tunga']), 0.7), 0.01)
    return img.resize((S0, S0), Image.LANCZOS)


# ---------------------------------------------------------------- basaltgolem
def glodoga(img, d, m, cx, cz, w, h, slant=0.0, lut=0.0, iris=1.0):
    """Glödande ögon utan ögonvita: formen fylld med lava som ljusnar uppåt, liten mörk pupill, glans."""
    gl, gl2 = rgb(d['glod']), rgb(d['glod2'])
    inner, outer = (-w / 2, -slant), (w / 2, slant)
    up = quad(inner, (0.02 * w, h * 1.1), outer, 24)
    lo = quad(outer, (0.0, -h * 0.9), inner, 24)
    n = len(up) - 1
    if lut:
        up = [(u, v - lut * (1 - j / n) ** 1.3) for j, (u, v) in enumerate(up)]
    g = lambda u, v: P(m * (cx + u), cz + v)
    shape = [g(*p) for p in up + lo[1:-1]]
    # sken runt ögat
    lager(img, lambda dl: dl.polygon([g(u * 1.25, v * 1.5) for u, v in up + lo[1:-1]], fill=mul(gl, 1.0, 150)), blur=6)

    def rita(dl):
        y0 = min(p[1] for p in shape)
        y1 = max(p[1] for p in shape)
        for y in range(int(y0), int(y1) + 1):
            t = min(1.0, max(0.0, (y - y0) / max(1, y1 - y0)))
            dl.line([(0, y), (S, y)], fill=mix(mix(gl2, (255, 255, 230), 0.3), gl, t ** 0.9))
        px, py = g(0.02, -0.01 * h)
        pw, ph = w * 0.08 * iris * S / 2.2, h * 0.75 * iris * S / 2.6
        dl.ellipse([px - pw, py - ph, px + pw, py + ph], fill=mul(rgb(d['mun']), 1.0))
        hx, hy = g(-0.1 * w * m, 0.25 * h)
        r = w * 0.07 * S / 2.2
        dl.ellipse([hx - r, hy - r, hx + r, hy + r], fill=(255, 255, 240, 255))
    klipp(img, shape, rita)
    ImageDraw.Draw(img).line(shape + [shape[0]], fill=mul(rgb(d['frans']), 1.0), width=W(0.03), joint='curve')


def golem(d, u):
    """Basaltgolem: ansiktet är en ljusare stenmask inhuggen i basalten, med glödande ögon utan ögonvita,
    inristade lavalinjer och en glödande sicksackmun som en spricka i stenen."""
    hud, mork, ljus = rgb(d['hud']), rgb(d['hud2']), rgb(d['har'])
    gl, gl2 = rgb(d['glod']), rgb(d['glod2'])
    img = Image.new('RGBA', (S, S), hud)
    dr = ImageDraw.Draw(img)
    # basaltfasetter: mörkare sexkantsfält i bakgrunden
    for i in range(-4, 5):
        for j in range(-5, 6):
            x, z = i * 0.34 + (j % 2) * 0.17, j * 0.26
            pts = [P(x + 0.16 * math.cos(a), z + 0.14 * math.sin(a)) for a in (k * math.pi / 3 + math.pi / 6 for k in range(6))]
            dr.polygon(pts, outline=mul(hud, 0.72), width=W(0.012))
    # masken: ljusare stenplatta över pannan och ögonen, med en spets ned över näsan
    mask = [(-0.95, 0.62), (-0.5, 0.78), (0.0, 0.72), (0.5, 0.78), (0.95, 0.62), (0.92, 0.05), (0.62, -0.16), (0.22, -0.12), (0.0, -0.36), (-0.22, -0.12), (-0.62, -0.16), (-0.92, 0.05)]
    dr.polygon([P(*p) for p in mask], fill=ljus)
    dr.line([P(*p) for p in mask + [mask[0]]], fill=mul(ljus, 0.45), width=W(0.03), joint='curve')
    dr.polygon([P(*p) for p in [(-0.9, 0.58), (-0.5, 0.72), (0.0, 0.66), (0.5, 0.72), (0.9, 0.58), (0.9, 0.5), (0.0, 0.58), (-0.9, 0.5)]], fill=mix(ljus, (255, 255, 255), 0.12))
    # inristade lavalinjer: pannlinje och vinklar på kinderna
    linje(dr, [(0.0, 0.7), (0.0, 0.42)], gl, 0.03)
    for m in (1, -1):
        linje(dr, [(m * 0.12, 0.62), (m * 0.06, 0.46)], gl, 0.02)
        linje(dr, [(m * 0.66, -0.3), (m * 0.8, -0.5), (m * 0.66, -0.68)], gl, 0.03)
        linje(dr, [(m * 0.66, -0.3), (m * 0.8, -0.5), (m * 0.66, -0.68)], gl2, 0.012)
    # sprickor i stenen
    for pts in ([(-0.82, 0.92), (-0.7, 0.8), (-0.74, 0.68)], [(0.58, -0.9), (0.5, -0.78), (0.56, -0.66), (0.48, -0.58)], [(0.95, 0.3), (0.8, 0.24)]):
        linje(dr, pts, mul(hud, 0.55), 0.016)
    cx, cz, w, h = 0.42, 0.22, 0.4, 0.22
    fr = rgb(d['frans'])
    for m in (1, -1):
        # djup ögonhåla i masken
        ellips(dr, m * cx, cz - 0.01, w * 0.72, h * 1.05, mul(ljus, 0.55))
        if u == 'neutral':
            glodoga(img, d, m, cx, cz, w, h, slant=0.07, lut=0.08)
            bryn(img, mul(ljus, 0.4), m, cx, cz, (-0.22, 0.1), (0.24, 0.24), 0.1)
        elif u == 'skrik':
            glodoga(img, d, m, cx, cz, w * 1.05, h * 1.45, slant=0.04, iris=0.7)
            bryn(img, mul(ljus, 0.4), m, cx, cz, (-0.22, 0.08), (0.24, 0.34), 0.1)
        else:
            dd = dict(d, frans=d['glod'] if u != 'dod' else '#a0401a')
            from ansikte_djur import oga as _oga
            _oga(img, dd, m, cx, cz, w, h, stang=STANG[u], liner=1.5)
            bryn(img, mul(ljus, 0.4), m, cx, cz, (-0.22, 0.16 if u != 'ont' else 0.26), (0.24, 0.24 if u != 'ont' else 0.16), 0.09)
    dr = ImageDraw.Draw(img)
    # munnen: glödande spricka med stenkanter
    if u in ('neutral', 'blunk', 'dod'):
        pts = [(-0.4, -0.5), (-0.28, -0.44), (-0.18, -0.53), (-0.06, -0.45), (0.06, -0.54), (0.18, -0.45), (0.28, -0.53), (0.4, -0.47)]
        f1, f2 = (gl, gl2) if u != 'dod' else (mul(gl, 0.55), mul(gl, 0.8))
        linje(dr, pts, mul(mork, 0.8), 0.07)
        linje(dr, pts, f1, 0.04)
        linje(dr, pts, f2, 0.016)
    elif u == 'skrik':  # käften rämnar: bred öppning full av lava
        up = [(-0.42, -0.4), (-0.28, -0.36), (-0.14, -0.42), (0.0, -0.37), (0.14, -0.42), (0.28, -0.36), (0.42, -0.4)]
        lo = [(0.42, -0.4), (0.3, -0.7), (0.12, -0.82), (-0.12, -0.82), (-0.3, -0.7), (-0.42, -0.4)]
        form = [P(*p) for p in up + lo[1:-1]]
        tu = [[(x - 0.05, -0.37), (x + 0.05, -0.37), (x, -0.5)] for x in (-0.3, -0.1, 0.1, 0.3)]
        td = [[(x - 0.05, -0.8), (x + 0.05, -0.8), (x, -0.68)] for x in (-0.2, 0.0, 0.2)]
        eldmun(img, form, dict(d, ben=d['har']), tu, td)
        ImageDraw.Draw(img).line(form + [form[0]], fill=mul(mork, 0.7), width=W(0.03), joint='curve')
    elif u == 'ont':
        form = [P(*p) for p in [(-0.36, -0.42), (0.36, -0.42), (0.32, -0.56), (-0.32, -0.56)]]

        def rita(dl):
            dl.polygon(form, fill=gl)
            dl.line([P(-0.36, -0.49), P(0.36, -0.49)], fill=gl2, width=W(0.02))
            for j in range(1, 6):
                x = -0.36 + 0.72 * j / 6
                dl.line([P(x, -0.41), P(x, -0.57)], fill=mul(mork, 0.8), width=W(0.03))
        klipp(img, form, rita)
        ImageDraw.Draw(img).line(form + [form[0]], fill=mul(mork, 0.7), width=W(0.026))
    return img.resize((S0, S0), Image.LANCZOS)


# ---------------------------------------------------------------- glödimp
def imp(d, u):
    """Elak liten djävul: stora sneda gula ögon med kattpupill, korta vassa bryn, mörka streck på kinderna,
    ett brett flin med två rader vassa tänder och huggtänder (munnen ligger lågt, z -0.55, som hjältarnas)."""
    hud, mork, ljus = rgb(d['hud']), rgb(d['hud2']), rgb(d['har2'])
    img = Image.new('RGBA', (S, S), hud)

    def skugga(dl):  # mörkare panna med en spets ned mot näsan, ljusare kinder och haka
        dl.polygon([P(-1.2, 0.5), P(-0.4, 0.62), P(0.0, 0.3), P(0.4, 0.62), P(1.2, 0.5), P(1.2, 1.4), P(-1.2, 1.4)], fill=mul(hud, 0.78))
        for m in (1, -1):
            ellips(dl, m * 0.52, -0.36, 0.2, 0.12, mix(hud, ljus, 0.18))
    lager(img, skugga, blur=5)
    dr = ImageDraw.Draw(img)
    for m in (1, -1):  # mörka streck på kinderna och en glödande runa i pannan
        for j in range(2):
            dr.polygon([P(m * (0.66 + j * 0.1), -0.16 - j * 0.04), P(m * (0.9 + j * 0.08), -0.2 - j * 0.05), P(m * (0.66 + j * 0.1), -0.24 - j * 0.04)], fill=mul(hud, 0.45))
    rr = [(0.0, 0.7), (0.07, 0.56), (0.0, 0.46), (-0.07, 0.56)]
    dr.polygon([P(*p) for p in rr], fill=rgb(d['glod']))
    dr.polygon([P(x * 0.5, 0.58 + (z - 0.58) * 0.5) for x, z in rr], fill=rgb(d['glod2']))
    cx, cz, w, h = 0.4, 0.06, 0.44, 0.3
    bc = rgb(d['bryn'])
    for m in (1, -1):
        if u == 'neutral':
            oga(img, d, m, cx, cz, w, h, slant=0.09, lut=0.08, pupill='slit', liner=1.2, glod=True)
            bryn(img, bc, m, cx, cz, (-0.2, 0.1), (0.22, 0.3), 0.07)
        elif u == 'skrik':
            oga(img, d, m, cx, cz, w * 1.04, h * 1.15, slant=0.06, pupill='slit', iris=0.72, liner=1.2, glod=True)
            bryn(img, bc, m, cx, cz, (-0.2, 0.07), (0.22, 0.38), 0.08)
        else:
            oga(img, d, m, cx, cz, w, h, stang=STANG[u], liner=1.2)
            bryn(img, bc, m, cx, cz, (-0.2, 0.18 if u != 'ont' else 0.3), (0.22, 0.28 if u != 'ont' else 0.2), 0.065)
    dr = ImageDraw.Draw(img)
    for m in (1, -1):  # liten näsa: två näsborrar
        ellips(dr, m * 0.05, -0.3, 0.022, 0.014, mul(hud, 0.45))
    mc = mul(hud, 0.35)
    tand = rgb(d['ben'])
    if u in ('neutral', 'blunk'):  # brett elakt flin: smal halvmåne med vassa tänder
        up = quad((-0.36, -0.4), (0.0, -0.5), (0.38, -0.36), 20)
        lo = quad((0.38, -0.36), (0.02, -0.7), (-0.36, -0.4), 20)
        form = [P(*p) for p in up + lo[1:-1]]
        tu = [[(x - 0.035, -0.44 - (0.38 - abs(x)) * 0.12), (x + 0.035, -0.44 - (0.38 - abs(x)) * 0.12), (x, -0.52 - (0.38 - abs(x)) * 0.12)] for x in (-0.26, -0.15, -0.04, 0.07, 0.18, 0.28)]
        td = [[(x - 0.03, -0.62 + abs(x) * 0.5), (x + 0.03, -0.62 + abs(x) * 0.5), (x, -0.56 + abs(x) * 0.5)] for x in (-0.2, -0.08, 0.04, 0.16)]
        eldmun(img, form, d, tu, td, tunga=(0.02, -0.64, 0.1, 0.04))
        ImageDraw.Draw(img).line(form + [form[0]], fill=mc, width=W(0.022), joint='curve')
        dr = ImageDraw.Draw(img)
        for x in (-0.22, 0.24):  # huggtänder som sticker ut över läppen
            dr.polygon([P(x - 0.04, -0.47), P(x + 0.04, -0.47), P(x, -0.62)], fill=tand)
    elif u == 'skrik':  # vidöppen skrattande käft
        up = quad((-0.34, -0.38), (0.0, -0.46), (0.34, -0.38), 20)
        lo = quad((0.34, -0.38), (0.0, -1.0), (-0.34, -0.38), 20)
        form = [P(*p) for p in up + lo[1:-1]]
        tu = [[(x - 0.04, -0.42), (x + 0.04, -0.42), (x, -0.54)] for x in (-0.24, -0.12, 0.0, 0.12, 0.24)]
        td = [[(x - 0.035, -0.86 + abs(x) * 0.7), (x + 0.035, -0.86 + abs(x) * 0.7), (x, -0.76 + abs(x) * 0.7)] for x in (-0.18, -0.06, 0.06, 0.18)]
        eldmun(img, form, d, tu, td, tunga=(0.0, -0.84, 0.13, 0.06))
        ImageDraw.Draw(img).line(form + [form[0]], fill=mc, width=W(0.022), joint='curve')
        tecken(img, d, ['ilska'])
    elif u == 'ont':
        form = [P(*p) for p in [(-0.26, -0.46), (0.26, -0.46), (0.22, -0.6), (-0.22, -0.6)]]

        def rita(dl):
            dl.polygon(form, fill=tand)
            dl.line([P(-0.26, -0.53), P(0.26, -0.53)], fill=mul(tand, 0.6), width=W(0.01))
            for j in range(1, 6):
                x = -0.26 + 0.52 * j / 6
                dl.line([P(x, -0.45), P(x, -0.61)], fill=mul(tand, 0.65), width=W(0.008))
        klipp(img, form, rita)
        ImageDraw.Draw(img).line(form + [form[0]], fill=mc, width=W(0.02))
        tecken(img, d, ['svett'])
    elif u == 'dod':
        linje(dr, quad((-0.28, -0.5), (0.0, -0.44), (0.28, -0.5), 14), mc, 0.022)
        dr.polygon([P(*p) for p in quad((0.02, -0.49), (0.12, -0.8), (0.22, -0.48), 12)], fill=rgb(d['tunga']))
        linje(dr, [(0.12, -0.52), (0.12, -0.66)], mul(rgb(d['tunga']), 0.7), 0.01)
    return img.resize((S0, S0), Image.LANCZOS)


# ---------------------------------------------------------------- glödwyvern (boss)
def wyvern(d, u):
    """Drakboss: smala glödande bärnstensögon under tunga hornplåtar, mörk fjällmask med glödande sprickor,
    lång nos (z -0.6 till 0.1) med rykande näsborrar och en mun full av huggtänder med eld innanför."""
    hud, mork, ljus = rgb(d['hud']), rgb(d['hud2']), rgb(d['har2'])
    gl, gl2 = rgb(d['glod']), rgb(d['glod2'])
    img = Image.new('RGBA', (S, S), hud)

    def mask(dl):
        dl.polygon([P(-1.2, 0.28), P(-0.6, 0.36), P(-0.22, 0.16), P(0.0, -0.04), P(0.22, 0.16), P(0.6, 0.36), P(1.2, 0.28), P(1.2, 1.4), P(-1.2, 1.4)], fill=mork)
        dl.polygon([P(-1.2, -0.56), P(-0.5, -0.5), P(0.0, -0.48), P(0.5, -0.5), P(1.2, -0.56), P(1.2, -1.4), P(-1.2, -1.4)], fill=mul(ljus, 0.85))
    lager(img, mask, blur=2)
    dr = ImageDraw.Draw(img)
    # fjällrader och glödande sprickor över pannan
    for j in range(4):
        for i in range(-4, 5):
            x, z = i * 0.15 + (j % 2) * 0.075, 0.5 + j * 0.12
            linje(dr, quad((x - 0.06, z), (x, z - 0.05), (x + 0.06, z), 6), mul(mork, 0.6), 0.012)
    for pts in ([(0.0, 1.0), (0.04, 0.82), (-0.03, 0.66), (0.02, 0.5), (0.0, 0.36)], [(-0.34, 0.95), (-0.28, 0.78), (-0.36, 0.64)], [(0.36, 0.95), (0.3, 0.78), (0.38, 0.64)],
                [(0.82, 0.05), (0.96, -0.08), (0.9, -0.26)], [(-0.82, 0.05), (-0.96, -0.08), (-0.9, -0.26)]):
        linje(dr, pts, mul(gl, 0.8), 0.032)
        linje(dr, pts, gl2, 0.012)
    cx, cz, w, h = 0.46, 0.18, 0.42, 0.19
    bc = rgb(d['bryn'])
    for m in (1, -1):
        ellips(dr, m * cx, cz, w * 0.62, h * 1.3, mul(mork, 0.75))  # djup ögonhåla
        if u == 'neutral':
            oga(img, d, m, cx, cz, w, h, slant=0.08, lut=0.08, pupill='slit', liner=1.45, glod=True)
            bryn(img, bc, m, cx, cz, (-0.24, 0.08), (0.27, 0.24), 0.1)
        elif u == 'skrik':
            oga(img, d, m, cx, cz, w * 1.05, h * 1.45, slant=0.05, pupill='slit', iris=0.7, liner=1.45, glod=True)
            bryn(img, bc, m, cx, cz, (-0.24, 0.05), (0.27, 0.34), 0.11)
        else:
            oga(img, dict(d, frans=d['glod'] if u != 'dod' else d['frans']), m, cx, cz, w, h, stang=STANG[u], liner=1.4)
            bryn(img, bc, m, cx, cz, (-0.24, 0.16 if u != 'ont' else 0.26), (0.27, 0.26 if u != 'ont' else 0.16), 0.09)
    dr = ImageDraw.Draw(img)
    for m in (1, -1):  # näsborrar med glöd
        ellips(dr, m * 0.15, -0.12, 0.06, 0.03, rgb('#140606'))
        ellips(dr, m * 0.15, -0.12, 0.03, 0.013, gl)
        linje(dr, [(m * 0.08, -0.02), (m * 0.2, 0.02), (m * 0.3, -0.04)], mul(mork, 0.7), 0.014)
    mc = mul(mork, 0.6)
    tand = rgb(d['ben'])
    if u in ('neutral', 'blunk', 'ont'):  # bred drakmun: glöd mellan tänderna
        upp = quad((-0.6, -0.32), (0.0, -0.46), (0.6, -0.32), 20)
        form = [P(*p) for p in upp + [(0.54, -0.37), (0.0, -0.5), (-0.54, -0.37)]]
        eldmun(img, form, d)
        dr = ImageDraw.Draw(img)
        linje(dr, upp, mc, 0.03)
        for x in (-0.44, -0.3, -0.16, 0.16, 0.3, 0.44):
            yy = -0.36 - 0.07 * (1 - abs(x) / 0.6)
            dr.polygon([P(x - 0.035, yy), P(x + 0.035, yy), P(x, yy - 0.09)], fill=tand)
        for x in (-0.23, 0.23):
            dr.polygon([P(x - 0.045, -0.41), P(x + 0.045, -0.41), P(x, -0.58)], fill=tand)
        if u == 'ont':
            tecken(img, d, ['svett'])
    elif u == 'skrik':  # vrålar med eld i gapet
        up = quad((-0.6, -0.28), (0.0, -0.38), (0.6, -0.28), 20)
        lo = quad((0.6, -0.28), (0.0, -1.05), (-0.6, -0.28), 20)
        form = [P(*p) for p in up + lo[1:-1]]
        tu = [[(x - 0.045, -0.31), (x + 0.045, -0.31), (x, -0.46)] for x in (-0.44, -0.3, -0.16, 0.0, 0.16, 0.3, 0.44)]
        td = [[(x - 0.04, -0.74 + abs(x) * 0.6), (x + 0.04, -0.74 + abs(x) * 0.6), (x, -0.6 + abs(x) * 0.6)] for x in (-0.34, -0.18, 0.18, 0.34)]
        eldmun(img, form, d, tu, td, tunga=(0.0, -0.86, 0.2, 0.07))
        ImageDraw.Draw(img).line(form + [form[0]], fill=mc, width=W(0.026), joint='curve')
        dr = ImageDraw.Draw(img)
        for m in (1, -1):
            for j in range(3):
                linje(dr, [(m * (0.06 + j * 0.06), 0.04 - j * 0.02), (m * (0.1 + j * 0.06), -0.04 - j * 0.02)], mul(hud, 0.5), 0.014)
        tecken(img, d, ['ilska'])
    elif u == 'dod':
        linje(dr, quad((-0.56, -0.36), (0.0, -0.3), (0.56, -0.36), 16), mc, 0.028)
        dr.polygon([P(*p) for p in quad((0.08, -0.35), (0.22, -0.78), (0.36, -0.34), 12)], fill=rgb(d['tunga']))
    return img.resize((S0, S0), Image.LANCZOS)


RITA = {'salamander': salamander, 'golem': golem, 'imp': imp, 'wyvern': wyvern}


def djur(d, u='neutral'):
    return RITA[d['art']](d, u)


if __name__ == '__main__':
    os.makedirs(os.path.join(UT, 'jpg'), exist_ok=True)
    for n in (sys.argv[1:] or list(RITA)):
        d = GLOD[n]
        for u in UTTRYCK_M:
            im = djur(d, u)
            # bakhuvudet får uv (0.02, 0.02) = bildens nedre vänstra hörn: måla det i bakhuvudets färg
            ImageDraw.Draw(im).rectangle([0, int(S0 * 0.93), int(S0 * 0.07), S0], fill=rgb(d.get('bak', d['hud'])))
            if u == 'neutral':
                im.save(os.path.join(UT, n + '.png'))
            im.convert('RGB').save(os.path.join(UT, 'jpg', f'{n}-{u}.jpg'), quality=88)
        print('ANSIKTE', n, len(UTTRYCK_M))
