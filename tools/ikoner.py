# Spelets egna ikoner, ritade i kod och packade som ett färgtypsnitt (COLR v0) med tecken i det privata området U+E001–.
#   python -m pip install --target C:/tmp/py-ikon shapely   (en gång)
#   python tools/ikoner.py            -> tools/stilprov/spel/fonts/DawnIkon.woff2 och tools/out/ark/ikoner.png
# Varje ikon är en lista av delar (form, färg). Ljuset kommer uppifrån vänster: varje del får en skuggkant nere till höger
# och en ljuskant uppe till vänster av sin egen form, och hela ikonen en plommonbrun kontur. Ny ikon = en rad i IKON sist.
import sys, math, os
sys.path.insert(0, 'C:/tmp/py-ikon')
from shapely.geometry import Polygon, Point, LineString, box, MultiPolygon
from shapely.ops import unary_union
from shapely import affinity as af
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.colorLib.builder import buildCOLR, buildCPAL

ROT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
KONTUR = '#2b1733'
GULD, GULD2, STAL, TRA, ROD, BLA, GRON, LILA, ROSA, VIT, PERG = '#f6bd3c', '#d98a22', '#c9d6ea', '#a5673a', '#e4503f', '#4f8df0', '#56bf57', '#8f6cf0', '#f58ab0', '#fff6e4', '#f3dcae'

def hx(c): return tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))
def mix(a, b, t): a, b = hx(a), hx(b); return '#%02x%02x%02x' % tuple(round(x + (y - x) * t) for x, y in zip(a, b))
def p(*k): return Polygon(k)
def c(x, y, r, ry=None): s = Point(x, y).buffer(1, 14); return af.translate(af.scale(s, r, ry or r), 0, 0)
def rr(x0, y0, x1, y1, r=5): return box(x0 + r, y0 + r, x1 - r, y1 - r).buffer(r, 6)
def ln(pts, w, cap=1): return LineString(pts).buffer(w / 2, 6, cap_style=cap)
def vrid(s, g, o=(50, 50)): return af.rotate(s, g, origin=o)
def u(*s): return unary_union(s)
def stj(x, y, R, r, n, a0=-90): return p(*[(x + (R if i % 2 == 0 else r) * math.cos(math.radians(a0 + i * 180 / n)), y + (R if i % 2 == 0 else r) * math.sin(math.radians(a0 + i * 180 / n))) for i in range(n * 2)])
def rund(s, r): return s.buffer(-r, 6).buffer(2 * r, 6).buffer(-r, 6)
def spegel(s): return af.scale(s, -1, 1, origin=(50, 50))
def bez(p0, p1, p2, p3, n=12): return [tuple((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * cc + t ** 3 * d for a, b, cc, d in zip(p0, p1, p2, p3)) for t in [i / n for i in range(n + 1)]]

def svard(g, x=50):  # svärd med spetsen uppåt, vridet
    kl = p((50, 2), (58, 12), (57, 64), (43, 64), (42, 12)); d = [(kl, STAL), (p((50, 6), (56, 13), (55.5, 63), (50, 63)), '#94a6c6'), (rr(29, 62, 71, 72, 4), GULD), (rr(45, 71, 55, 90, 3), TRA), (c(50, 93, 6.5), GULD)]
    return [(vrid(s, g), f) for s, f in d]
SKOLD = Polygon(bez((50, 6), (62, 15), (76, 17), (88, 17)) + bez((88, 17), (90, 56), (76, 82), (50, 95)) + bez((50, 95), (24, 82), (10, 56), (12, 17)) + bez((12, 17), (24, 17), (38, 15), (50, 6)))
HJARTA = u(Polygon(bez((50, 90), (20, 66), (4, 50), (8, 30)) + bez((8, 30), (12, 8), (42, 6), (50, 28)) + bez((50, 28), (58, 6), (88, 8), (92, 30)) + bez((92, 30), (96, 50), (80, 66), (50, 90))))
PRAT = u(rr(8, 12, 92, 72, 22), p((26, 62), (22, 94), (54, 68)))
def fjader():
    s = Polygon(bez((22, 88), (8, 52), (36, 12), (86, 6)) + bez((86, 6), (92, 48), (66, 84), (22, 88)))
    s = s.difference(p((90, 50), (58, 52), (84, 58))).difference(p((70, 76), (46, 70), (62, 84)))
    return [(s, ROSA), (Polygon(bez((24, 86), (40, 60), (60, 34), (86, 6)) + bez((86, 6), (92, 48), (66, 84), (24, 86))).intersection(s), '#ffb6cc'), (ln([(12, 97), (28, 74), (52, 44), (74, 20)], 5), VIT)]
def skalle():
    s = u(c(50, 42, 38, 36), rr(30, 60, 70, 88, 7)); return [(s, '#fbeedb'), (c(35, 47, 10.5, 12), KONTUR), (c(65, 47, 10.5, 12), KONTUR), (p((50, 57), (56, 69), (44, 69)), KONTUR), (ln([(43, 77), (43, 90)], 3.4, 2), KONTUR), (ln([(57, 77), (57, 90)], 3.4, 2), KONTUR)]
def kugg():
    k = u(c(50, 50, 32), *[vrid(rr(41, 5, 59, 30, 3), a) for a in range(0, 360, 45)]); return [(k.difference(c(50, 50, 13)), GULD), (c(50, 50, 21).difference(c(50, 50, 13)), GULD2)]
def sno():
    a = [vrid(u(ln([(50, 50), (50, 8)], 9), ln([(35, 14), (50, 28), (65, 14)], 8)), g) for g in range(0, 360, 60)]; return [(u(*a), '#bfe8ff'), (c(50, 50, 10), VIT)]
def krona():
    k = Polygon([(10, 30), (31, 52), (50, 14), (69, 52), (90, 30), (83, 80), (17, 80)]); return [(k, GULD), (rr(14, 74, 86, 90, 4), GULD2), (c(10, 28, 7), ROD), (c(90, 28, 7), ROD), (c(50, 13, 8), BLA), (c(50, 66, 7.5), ROD)]
def manniska(x, y, s, f, h): return [(af.translate(af.scale(Polygon(bez((-30, 44), (-30, 10), (30, 10), (30, 44))), s, s, origin=(0, 0)), x, y), f), (c(x, y - 4 * s, 18 * s, 19 * s), '#ffd9b4'), (af.translate(af.scale(Polygon(bez((-20, -4), (-22, -34), (22, -34), (20, -4)) + [(8, -12), (-6, -10)]), s, s, origin=(0, 0)), x, y), h)]

IKON = [
 ('mynt', [(c(50, 50, 43), GULD), (c(50, 50, 33), GULD2), (c(50, 50, 30), '#ffd968'), (stj(50, 50, 24, 10, 8), GULD2)]),
 ('fjader', fjader()),
 ('gnista', [(stj(45, 55, 42, 13, 4), LILA), (stj(45, 55, 24, 9, 4), '#cdbcff'), (stj(80, 22, 18, 6, 4), GULD)]),
 ('sol', [(stj(50, 50, 48, 27, 8), GULD), (c(50, 50, 25), '#fff0a8')]),
 ('svard', svard(-45) + svard(45)),
 ('skold', [(SKOLD, GULD), (af.scale(SKOLD, .78, .78, origin=(50, 47)), BLA), (stj(50, 46, 23, 9, 4), VIT)]),
 ('flaska', [(u(c(50, 64, 31), rr(39, 18, 61, 50, 3)), '#dff4ff'), (u(c(50, 65, 24)).intersection(box(0, 56, 100, 100)), GRON), (c(43, 68, 4.5), '#d6ffb8'), (c(58, 76, 3.5), '#d6ffb8'), (rr(35, 14, 65, 24, 4), GULD), (rr(41, 3, 59, 15, 3), TRA)]),
 ('borg', [(box(30, 44, 70, 92), '#efdcbc'), (u(box(10, 42, 34, 92)), '#efdcbc'), (u(box(66, 42, 90, 92)), '#efdcbc'), (p((22, 10), (40, 44), (4, 44)), ROD), (p((78, 10), (96, 44), (60, 44)), ROD), (p((50, 18), (68, 46), (32, 46)), BLA), (u(c(50, 74, 10), box(40, 74, 60, 92)), '#7a4a2c'), (rr(18, 56, 26, 68, 3), GULD), (rr(74, 56, 82, 68, 3), GULD)]),
 ('karta', [(p((6, 20), (35, 10), (65, 20), (94, 10), (94, 80), (65, 90), (35, 80), (6, 90)), PERG), (p((35, 10), (65, 20), (65, 90), (35, 80)), '#dcb983'), (u(*[c(x, y, 4) for x, y in [(18, 72), (28, 62), (40, 60), (51, 66)]]), ROD), (ln([(66, 36), (84, 56)], 8), ROD), (ln([(84, 36), (66, 56)], 8), ROD)]),
 ('hjalm', [(Polygon(bez((50, 26), (28, -10), (84, -8), (96, 34)) + bez((96, 34), (84, 22), (66, 20), (50, 26))), ROD), (Polygon(bez((14, 56), (10, 8), (90, 8), (86, 56)) + [(80, 92), (56, 96), (50, 88), (44, 96), (20, 92)]), STAL), (Polygon([(24, 48), (76, 48), (74, 60), (56, 62), (55, 88), (45, 88), (44, 62), (26, 60)]), KONTUR), (rr(45, 12, 55, 48, 4), GULD)]),
 ('adelsten', [(p((24, 14), (76, 14), (96, 40), (50, 92), (4, 40)), '#46b8f0'), (p((32, 40), (68, 40), (50, 92)), '#86dcff'), (p((24, 14), (32, 40), (4, 40)), '#a8ecff'), (p((50, 14), (68, 40), (32, 40)), '#d4f8ff'), (p((76, 14), (96, 40), (68, 40)), '#2f8cd8')]),
 ('vanner', manniska(69, 46, .92, BLA, '#6a3e28') + manniska(36, 52, 1.08, ROD, '#e8a83a')),
 ('kugg', kugg()),
 ('gava', [(rr(12, 44, 88, 92, 5), ROD), (rr(6, 28, 94, 48, 5), '#f26a52'), (box(41, 28, 59, 92), GULD), (u(vrid(c(33, 18, 17, 10), 22, (33, 18)), vrid(c(67, 18, 17, 10), -22, (67, 18))).difference(u(vrid(c(33, 18, 8, 4), 22, (33, 18)), vrid(c(67, 18, 8, 4), -22, (67, 18)))), GULD), (c(50, 24, 8), GULD2)]),
 ('rulle', [(box(22, 12, 80, 86), PERG), (ln([(34, 32), (68, 32)], 5), '#a87848'), (ln([(34, 46), (68, 46)], 5), '#a87848'), (ln([(34, 60), (56, 60)], 5), '#a87848'), (rr(14, 6, 88, 22, 8), '#e2bf86'), (rr(14, 78, 88, 94, 8), '#e2bf86'), (c(68, 72, 9), ROD)]),
 ('mal', [(c(48, 54, 42), VIT), (c(48, 54, 33).difference(c(48, 54, 22)), ROD), (c(48, 54, 12), ROD), (ln([(48, 54), (82, 20)], 6), TRA), (p((74, 16), (90, 4), (90, 12), (98, 12), (84, 27)), GULD)]),
 ('flagga', [(rr(16, 6, 26, 96, 4), TRA), (Polygon([(26, 12)] + bez((26, 12), (48, 2), (62, 26), (92, 14)) + [(80, 36), (92, 58)] + bez((92, 58), (62, 68), (48, 46), (26, 58))), ROD), (c(21, 8, 7), GULD)]),
 ('las', [(u(c(50, 36, 25), box(25, 36, 75, 52)).difference(u(c(50, 36, 14), box(36, 36, 64, 52))), STAL), (rr(15, 44, 85, 92, 9), GULD), (u(c(50, 63, 7.5), p((46, 64), (54, 64), (57, 81), (43, 81))), KONTUR)]),
 ('skalle', skalle()),
 ('stjarna', [(rund(stj(50, 53, 48, 23, 5), 2.5), GULD), (rund(stj(50, 53, 27, 13, 5), 1), '#ffe58c')]),
 ('tomstjarna', [(rund(stj(50, 53, 48, 23, 5), 2.5), '#54457a'), (rund(stj(50, 53, 31, 15, 5), 1), '#3c2f5c')]),
 ('bock', [(ln([(14, 54), (40, 80), (88, 22)], 19), GRON)]),
 ('kryss', [(u(ln([(20, 20), (80, 80)], 18), ln([(80, 20), (20, 80)], 18)), '#ffdcae')]),
 ('miss', [(u(ln([(22, 22), (78, 78)], 18), ln([(78, 22), (22, 78)], 18)), ROD)]),
 ('sno', sno()),
 ('krona', krona()),
 ('kista', [(Polygon([(8, 48)] + bez((8, 48), (8, 8), (92, 8), (92, 48))), TRA), (rr(8, 46, 92, 90, 4), '#8d5230'), (box(8, 44, 92, 54), GULD), (u(box(20, 24, 30, 90), box(70, 24, 80, 90)), GULD), (rr(40, 40, 60, 66, 5), GULD2), (c(50, 53, 5), KONTUR)]),
 ('sack', [(Polygon(bez((38, 30), (0, 56), (4, 94), (50, 94)) + bez((50, 94), (96, 94), (100, 56), (62, 30))), '#c98a4c'), (p((38, 28), (30, 8), (44, 14), (50, 6), (57, 14), (70, 8), (62, 28)), '#c98a4c'), (rr(33, 25, 67, 35, 5), ROD), (c(50, 65, 17), GULD), (c(50, 65, 9), GULD2)]),
 ('klocka', [(c(50, 86, 11), GULD2), (Polygon([(10, 80)] + bez((22, 66), (22, 16), (36, 14), (50, 14)) + bez((50, 14), (64, 14), (78, 16), (78, 66)) + [(90, 80)]), GULD), (rr(8, 72, 92, 84, 6), '#ffd968'), (c(50, 12, 8), GULD2)]),
 ('glob', [(c(50, 50, 43), '#4aa8f0'), (Polygon([(18, 30), (40, 16), (52, 26), (44, 40), (52, 52), (40, 74), (28, 60), (16, 52)]), GRON), (Polygon([(66, 26), (86, 40), (88, 58), (74, 74), (62, 60), (70, 46)]), GRON)]),
 ('ljud', [(p((8, 36), (26, 36), (50, 12), (50, 88), (26, 64), (8, 64)), GULD), (u(ln([(62, 34), (69, 50), (62, 66)], 8), ln([(76, 20), (87, 50), (76, 80)], 8)), '#8fd0ff')]),
 ('not', [(u(vrid(c(27, 80, 16, 12), -18, (27, 80)), vrid(c(75, 70, 16, 12), -18, (75, 70)), box(35, 22, 43, 80), box(83, 12, 91, 70), p((35, 18), (91, 6), (91, 28), (35, 40))), '#b79bff')]),
 ('spela', [(c(50, 50, 44), GRON), (rund(p((38, 26), (76, 50), (38, 74)), 3), VIT)]),
 ('aterstall', [(ln([(50 + 32 * math.cos(math.radians(a)), 52 + 32 * math.sin(math.radians(a))) for a in range(-60, 211, 10)], 13), '#6fd0f0'), (p((4, 40), (40, 40), (16, 8)), '#6fd0f0')]),
 ('hjarta', [(HJARTA, ROD), (vrid(c(28, 32, 9, 6), -35, (28, 32)), '#ffc0b0')]),
 ('blixt', [(p((60, 2), (16, 56), (44, 56), (34, 98), (86, 38), (56, 38), (74, 2)), '#ffd640')]),
 ('eld', [(Polygon(bez((50, 4), (54, 28), (88, 40), (84, 68)) + bez((84, 68), (80, 102), (20, 102), (16, 68)) + bez((16, 68), (14, 52), (26, 46), (28, 32)) + bez((28, 32), (40, 40), (52, 24), (50, 4))), '#f2662e'), (Polygon(bez((52, 40), (54, 56), (72, 62), (68, 78)) + bez((68, 78), (64, 96), (34, 96), (32, 76)) + bez((32, 76), (36, 62), (50, 58), (52, 40))), '#ffd640')]),
 ('lampa', [(u(c(50, 38, 32), box(36, 58, 64, 72)), '#ffe066'), (rr(34, 70, 66, 80, 4), STAL), (rr(38, 82, 62, 92, 5), '#94a6c6'), (ln([(40, 40), (50, 50), (60, 40)], 5), GULD2), (ln([(50, 50), (50, 68)], 5), GULD2)]),
 ('prat', [(PRAT, VIT), (u(c(29, 42, 7), c(50, 42, 7), c(71, 42, 7)), LILA)]),
 ('antenn', [(p((46, 50), (54, 50), (68, 94), (32, 94)), STAL), (c(50, 42, 10), ROD), (u(ln([(28, 22), (20, 42), (28, 62)], 8), ln([(72, 22), (80, 42), (72, 62)], 8)), '#8fd0ff')]),
 ('hammare', [(vrid(rr(44, 30, 56, 98, 4), 35), TRA), (vrid(rr(18, 8, 82, 40, 5), 35), STAL), (vrid(box(40, 8, 60, 40), 35), GULD)]),
 ('runa', [(stj(50, 50, 46, 16, 4), '#8fe0ff'), (c(50, 50, 12), VIT)]),
 ('yrsel', [(stj(50, 50, 44, 20, 6), '#ffd640'), (c(50, 50, 11), ROD)]),
 ('gift', [(Polygon(bez((50, 4), (60, 30), (84, 44), (84, 66)) + bez((84, 66), (82, 104), (18, 104), (16, 66)) + bez((16, 66), (16, 44), (40, 30), (50, 4))), '#8fd43c'), (c(39, 64, 7), KONTUR), (c(61, 64, 7), KONTUR), (ln([(40, 80), (60, 80)], 5), KONTUR)]),
 ('pil', [(ln([(34, 18), (68, 50), (34, 82)], 19), GULD)]),
 ('klar', [(c(50, 50, 44), GRON), (ln([(28, 52), (44, 68), (73, 34)], 12), VIT)]),
 ('borgvakt', [(SKOLD, STAL), (af.scale(SKOLD, .78, .78, origin=(50, 47)), '#b07a3c'), (c(50, 48, 12), GULD)]),
 ('utrop', [(u(p((38, 6), (62, 6), (57, 62), (43, 62)), c(50, 82, 11)), '#ffd640')]),
]

def delar(ik):
    ut = []; hel = unary_union([s for s, _ in ik]).buffer(6.5, 6); ut.append((hel, KONTUR))
    for s, f in ik:
        s = s.buffer(0)
        if f != KONTUR and s.area > 420: ut.append((s.buffer(2.0, 4).intersection(hel), mix(f, KONTUR, .62)))
        ut.append((s, f))
        if f == KONTUR or s.area < 160: continue
        d = min(7.0, 2.2 + math.sqrt(s.area) * .085); sk = s.difference(af.translate(s, -d, -d)); lj = s.buffer(-1.6).difference(af.translate(s, d * .55, d * .55))
        ut.append((sk, mix(f, '#6a2a70', .30))); ut.append((lj, mix(f, '#fffdf0', .52)))
    return [(g, f) for g, f in ut if not g.is_empty and g.area > .5]

def rings(g):
    for q in (g.geoms if hasattr(g, 'geoms') else [g]):
        if q.geom_type != 'Polygon' or q.area < .4: continue
        q = q.simplify(.16); yield list(q.exterior.coords)[:-1], True
        for h in q.interiors: yield list(h.coords)[:-1], False
def area(r): return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1])) / 2
EM, SK = 1000, 9.4
def glyf(g):
    pen = TTGlyphPen(None)
    for r, yttre in rings(g):
        r = [(round(30 + x * SK), round(790 - y * SK)) for x, y in r]; r = [q for i, q in enumerate(r) if q != r[i - 1]]
        if len(r) < 3: continue
        if (area(r) < 0) != yttre: r = r[::-1]
        pen.moveTo(r[0]); [pen.lineTo(q) for q in r[1:]]; pen.closePath()
    return pen.glyph()

if __name__ == '__main__':
    namn, gl, lager, pal, cmap = ['.notdef'], {'.notdef': TTGlyphPen(None).glyph()}, {}, [], {}
    for i, (n, ik) in enumerate(IKON):
        ds = delar(ik); namn.append(n); gl[n] = glyf(ds[0][0]); cmap[0xE001 + i] = n; L = []
        for k, (g, f) in enumerate(ds):
            if f not in pal: pal.append(f)
            m = f'{n}.{k}'; namn.append(m); gl[m] = glyf(g); L.append((m, pal.index(f)))
        lager[n] = L
    fb = FontBuilder(EM, isTTF=True); fb.setupGlyphOrder(namn); fb.setupCharacterMap(cmap); fb.setupGlyf(gl)
    fb.setupHorizontalMetrics({n: (1000, fb.font['glyf'][n].xMin if fb.font['glyf'][n].numberOfContours else 0) for n in namn})
    fb.setupHorizontalHeader(ascent=800, descent=-200); fb.setupOS2(sTypoAscender=800, sTypoDescender=-200, usWinAscent=900, usWinDescent=260); fb.setupNameTable({'familyName': 'DawnIkon', 'styleName': 'Regular'}); fb.setupPost()
    fb.font['COLR'] = buildCOLR(lager, version=0); fb.font['CPAL'] = buildCPAL([[tuple(v / 255 for v in hx(f)) + (1.0,) for f in pal]])
    ut = os.path.join(ROT, 'tools/stilprov/spel/fonts/DawnIkon.woff2')
    try: fb.font.flavor = 'woff2'; fb.font.save(ut)
    except ImportError: ut = ut[:-1]; fb.font.flavor = 'woff'; fb.font.save(ut)
    print(ut, os.path.getsize(ut), 'byte', len(IKON), 'ikoner'); print(' '.join(f'{n}={0xE001 + i:x}' for i, (n, _) in enumerate(IKON)))
    from PIL import Image, ImageDraw
    B, S = 10, 4; A = Image.new('RGB', (B * 120 * S, -(-len(IKON) // B) * 130 * S), '#2a1f3d'); d = ImageDraw.Draw(A)
    for i, (n, ik) in enumerate(IKON):
        ox, oy = (i % B) * 120 + 10, (i // B) * 130 + 10
        for g, f in delar(ik):
            for r, y in rings(g): d.polygon([((ox + a) * S, (oy + b) * S) for a, b in r], fill=f if y else None) if y else None
            # hål målas inte här; typsnittet har dem rätt
        d.text(((ox + 20) * S, (oy + 106) * S), n, fill='#fff', font_size=10 * S)
    A.resize((A.width // S, A.height // S), Image.LANCZOS).save(os.path.join(ROT, 'tools/out/ark/ikoner.png'))
