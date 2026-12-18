# Bygger en animehjälte: blender -b --python tools/blender/hjalte.py -- <namn> [ut.glb]
# Ansiktet ritas först: python tools/blender/ansikte.py
import sys, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from fabrik import *
from detalj import Detaljhjalte, qrot
from hjaltar_data import HJALTAR
from rorelser import rorelser, monster_dod

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['rowan']
NAMN = args[0]
UT = args[1] if len(args) > 1 else os.path.join(HERE, '..', 'stilprov', 'modeller', f'h_{NAMN}.glb')
reset()
random.seed(hash(NAMN) % 1000)
d = HJALTAR[NAMN]
if NAMN == 'bodo':
    d['bar_kropp'] = True
d.setdefault('tabardmarke', {'rowan': 'sol', 'fenna': 'blad', 'bodo': 'laga', 'aurelia': 'sol', 'brann': 'blixt'}.get(NAMN, 'stjarna'))
d.setdefault('ryggmarke', {'rowan': 'sol', 'pell': 'ring', 'brann': 'blixt'}.get(NAMN, 'stjarna'))
H = Detaljhjalte(NAMN, d, HERE)
M = H.M


# ---------------- frisyrer
def taggigt(H, n=21, L=1.25, w=0.34, m=None):
    for i in range(n):
        a = R(-150 + 300 * i / (n - 1))
        e = R(18 + 40 * ((i * 5) % 4) / 3)
        dirv = V((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)))
        root = dirv * 0.9
        ll = L * (0.85 + 0.35 * ((i * 3) % 5) / 4)
        tip = root + dirv * ll + V((0, 0.35, 0.35))
        ctrl = root + dirv * ll * 0.5 + V((0, 0.05, 0.3))
        H.lock(f'tagg{i}', root, ctrl, tip, w, m)
    for i, (x, y) in enumerate(((0.0, 0.1), (0.35, -0.1), (-0.35, -0.05), (0.15, 0.45), (-0.2, 0.4))):
        root = V((x, y, 0.95))
        H.lock(f'krona{i}', root, root + V((x * 0.6, 0.2 + y, 0.55)), root + V((x * 1.4, 0.75 + y, 0.85)), w * 1.05, m)


def langt(H, m=None, langd=4.3, bredd=0.36, n=15):
    for i in range(n):
        u = (i / (n - 1) - 0.5) * 2
        root = V((u * 0.75, 0.62 - abs(u) * 0.25, 0.55 - abs(u) * 0.2))
        H.lock(f'bakhar{i}', root, V((u * 1.3, 1.45, -0.6)), V((u * 1.55, 1.3 + abs(u) * 0.2, -langd + abs(u) * 0.4)), bredd, m, flat=0.3, n=12)


def stripigt(H, n=22, m=None, L=1.1):
    for i in range(n):
        a = R(-140 + 280 * i / (n - 1))
        e = R(-5 + 35 * ((i * 7) % 5) / 4)
        dirv = V((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)))
        root = dirv * 0.92
        ll = L * (0.8 + 0.4 * ((i * 3) % 4) / 3)
        tip = root + dirv * ll * 0.42 + V((0, 0.18, -0.95))
        H.lock(f'strip{i}', root, root + dirv * ll * 0.38 + V((0, 0.05, 0.12)), tip, 0.4, m, flat=0.35)


def ahoge(H, m=None):
    H.lock('ahoge', (0.05, -0.05, 1.0), (0.1, -0.35, 1.65), (0.35, -0.6, 1.4), 0.16, m)


def hastsvans(H, hojd=0.75, langd=3.6, m=None):
    tie = V((0, 0.85, hojd))
    H.put(torus('svansband', 0.16 * H.hr, 0.05 * H.hr, tuple(H.U(tie)), M['trim'], rot=(-60, 0, 0), rseg=6), 'head')
    for i in range(6):
        u = (i / 5 - 0.5) * 2
        H.lock(f'svans{i}', tie + V((u * 0.12, 0, 0)), tie + V((u * 0.5, 1.4, 0.35)), V((u * 0.8, 2.1, hojd - langd)), 0.32, m, flat=0.45, n=12)


def bakat(H, m=None):
    for i in range(9):
        u = (i / 8 - 0.5) * 2
        H.lock(f'bakat{i}', (u * 0.6, -0.72, 0.62), (u * 0.82, -0.1, 1.28), (u * 0.95, 1.25, 0.55), 0.34, m, flat=0.35, n=11)
    for i in range(5):
        u = (i / 4 - 0.5) * 2
        H.lock(f'nacke{i}', (u * 0.55, 0.85, 0.2), (u * 0.75, 1.3, -0.1), (u * 0.95, 1.55, -0.6), 0.3, m)


# ---------------- hjältarna
ready = {}
if NAMN == 'rowan':
    H.huvud()
    H.harkalott()
    taggigt(H)
    H.lugg(8, langd=0.42, bredd=0.2)
    for x in (1, -1):
        H.sidlock(x, langd=0.55, bredd=0.28)
    H.brost('sol')
    H.axelskydd('l', 1.1, 'hog', emblem='sol', sigill=True)
    H.axelskydd('r', 1.02, 'lager', sigill=False)
    H.armar()
    H.ben()
    H.balte(tabard=True)
    H.ryggsack('kraft')
    H.mantel(m=M['tyg'])
    H.halsduk(m=M['tyg'])
    ready = {'hips.loc': (0, -0.03, -0.02), 'hips': (0, 6, 0), 'thigh_l': (22, 0, 10), 'shin_l': (-26, 0, 0), 'foot_l': (6, 0, 0),
             'thigh_r': (-12, 0, -10), 'shin_r': (-16, 0, 0), 'foot_r': (12, 0, 0), 'spine': (4, -4, 0), 'chest': (2, -6, 0), 'head': (-4, 8, 0),
             'upperarm_r': (28, 0, 8), 'forearm_r': (58, 0, 0), 'hand_r': (-10, 0, 0), 'upperarm_l': (34, 0, 6), 'forearm_l': (72, 0, 0)}
    pose(H.arm, ready)
    H.hall(H.vapen_svard(1.35, 0.11), 'hand_r', (-0.35, -0.45, 1))
    fa = (bone_pos(H.arm, 'forearm_l') + bone_pos(H.arm, 'forearm_l', 'tail')) / 2
    sk = H.skold('drake', 'sol', 0.8)
    sk.location = fa + V((0.1, -0.08, -0.02))
    sk.rotation_euler = (R(-6), 0, R(48))
    H.put(sk, 'forearm_l')

    def k(**over):
        dd = dict(ready)
        dd.update({kk.replace('__', '.'): v for kk, v in over.items()})
        return dd
    ROWAN_EXTRA = {
        'attack': {0: ready,
                   9: k(spine=(2, -18, 0), chest=(-4, -26, 0), upperarm_r=(160, 0, -30), forearm_r=(50, 0, 0), hand_r=(20, 0, 0), head=(-6, 18, 0), thigh_l=(10, 0, 8), shin_l=(-18, 0, 0)),
                   14: k(spine=(16, 18, 0), chest=(14, 28, 0), upperarm_r=(45, 0, 12), forearm_r=(15, 0, 0), hand_r=(-30, 0, 0), head=(-4, -12, 0), thigh_l=(40, 0, 8), shin_l=(-40, 0, 0), hips__loc=(0, -0.1, -0.12)),
                   20: k(spine=(18, 26, 0), chest=(16, 34, 0), upperarm_r=(15, 0, 28), forearm_r=(20, 0, 0), hand_r=(-35, 0, 0), head=(-4, -16, 0), thigh_l=(42, 0, 8), shin_l=(-42, 0, 0), hips__loc=(0, -0.11, -0.14)),
                   36: ready},
        'hit': {0: ready, 4: k(spine=(-14, 0, 0), chest=(-18, 0, 0), head=(-20, 0, 0), upperarm_r=(20, 0, -30), upperarm_l=(20, 0, 30), hips__loc=(0, -0.05, 0.1)), 16: ready},
    }

elif NAMN == 'mira':
    H.huvud()
    H.harkalott(front=0.6)
    langt(H, langd=4.4)
    H.lugg(7, langd=0.36, bredd=0.22, spridning=0.8)
    for x in (1, -1):
        H.sidlock(x, langd=2.3, bredd=0.3, fram=0.1)
    ahoge(H)
    H.put(torus('gloria', H.hr * 1.5, 0.01, tuple(H.hc + V((0, 0.22, 0.1))), M['glod2'], rot=(90, 0, 0), rseg=6, seg=48), 'head')
    H.put(torus('gloria2', H.hr * 1.75, 0.005, tuple(H.hc + V((0, 0.24, 0.1))), M['glod2'], rot=(90, 0, 0), rseg=5, seg=48), 'head')
    H.brost('stjarna', storlek=0.9, krage=0.9, kol=False)
    H.axelskydd('l', 0.95, 'lager', emblem='stjarna', sigill=True)
    H.axelskydd('r', 0.95, 'lager', emblem='stjarna')
    H.armar(0.9, oppen=('l',))
    H.ben(0.9)
    H.balte(tabard=False, skort=1.0, tassetter=False)
    H.put(box('stola', (0.11, 0.02, 0.8), tuple(H.J['pelvis'] + V((0, -0.2, -0.3))), M['tyg2'], rot=(-6, 0, 0), bevel=0.008), 'hips')
    H.mantel(m=M['tyg'], bredd=0.5, langd=1.3)
    ready = {'hips': (0, -4, 0), 'thigh_l': (8, 0, 4), 'shin_l': (-10, 0, 0), 'thigh_r': (-6, 0, -4), 'shin_r': (-6, 0, 0),
             'spine': (2, 4, 0), 'chest': (0, 4, 0), 'head': (-2, -6, 4), 'upperarm_r': (22, 0, 4), 'forearm_r': (78, 0, 0),
             'upperarm_l': (55, 0, 30), 'forearm_l': (55, 0, 0), 'hand_l': (-30, 0, 0)}
    pose(H.arm, ready)
    H.hall(H.vapen_klubba(), 'hand_r', (-0.05, -0.2, 1))
    hp = bone_pos(H.arm, 'hand_l', 'tail')
    H.put(sphere('helgljus', 0.045, tuple(hp + V((0, -0.08, 0.06))), M['glod'], seg=16), 'hand_l')

elif NAMN == 'pell':
    H.huvud()
    H.harkalott()
    stripigt(H, 22, L=1.15)
    H.lugg(6, langd=0.55, bredd=0.26)
    for x in (1, -1):
        H.sidlock(x, langd=0.9, bredd=0.3)
    H.brost('ring', storlek=0.92, krage=1.25, kol=False)
    H.axelskydd('l', 1.05, 'tagg', emblem=None)
    H.armar(0.92, oppen=('l',))
    H.ben(0.92)
    H.balte(tabard=False, skort=1.0, tassetter=False)
    H.ryggsack('kraft')
    # arkan huva: båge bakom huvudet med kristaller och kablar
    nk = H.J['neck'] + V((0, 0.16, 0.0))
    for x in (1, -1):
        H.put(tube(f'huvbage{x}', curve(nk + V((0.12 * x, 0.02, 0)), nk + V((0.32 * x, 0.1, 0.35)), nk + V((0.12 * x, 0.12, 0.62)), 12), 0.022, M['arm']), 'chest')
        H.put(crystal(f'huvkristall{x}', 0.035, tuple(nk + V((0.27 * x, 0.1, 0.3))), M['glod']), 'chest')
    H.put(crystal('huvtopp', 0.05, tuple(nk + V((0, 0.13, 0.7))), M['glod'], h=1.8), 'chest')
    H.put(torus('huvring', 0.13, 0.014, tuple(nk + V((0, 0.12, 0.6))), M['trim'], rot=(90, 0, 0), rseg=6), 'chest')
    H.mantel(m=M['tyg2'], bredd=0.5, langd=1.35)
    ready = {'hips': (0, 6, 0), 'thigh_l': (10, 0, 6), 'shin_l': (-12, 0, 0), 'thigh_r': (-4, 0, -6), 'shin_r': (-8, 0, 0),
             'spine': (2, -4, 0), 'chest': (0, -6, 0), 'head': (-4, 10, -4), 'upperarm_r': (18, 0, -14), 'forearm_r': (48, 0, 0),
             'upperarm_l': (40, 0, 25), 'forearm_l': (70, 0, 0), 'hand_l': (-40, 0, 0)}
    pose(H.arm, ready)
    st = H.vapen_stav(2.15)
    g = (bone_pos(H.arm, 'hand_r') + bone_pos(H.arm, 'hand_r', 'tail')) / 2
    H.hall(st, 'hand_r', (0, 0, 1), off=-0.7 - (0.03 - g.z))
    hp = bone_pos(H.arm, 'hand_l', 'tail')
    H.put(sphere('magiklot', 0.07, tuple(hp + V((0.02, -0.1, 0.08))), M['glod'], seg=16), 'hand_l')
    for i in range(3):
        a = i * 2.1
        H.put(crystal(f'svavsten{i}', 0.02, tuple(hp + V((math.cos(a) * 0.14, -0.1 + math.sin(a) * 0.05, 0.1 + math.sin(a) * 0.1))), M['glod']), 'hand_l')

elif NAMN == 'kit':
    H.huvud()
    H.harkalott()
    H.lugg(5, langd=0.45, bredd=0.26)
    H.lock('strimma', (0.25, -0.6, 0.8), (0.35, -1.18, 0.5), (0.42, -1.1, -0.2), 0.26, M['har2'])
    for i in range(7):
        a = R(-120 + 240 * i / 6)
        dv = V((math.sin(a), math.cos(a), 0.3)).normalized()
        H.lock(f'kort{i}', dv * 0.9, dv * 1.3 + V((0, 0.2, 0.1)), dv * 1.6 + V((0, 0.4, -0.2)), 0.3)
    # huva och mask
    hd, zr, rr = shell('huva', 1.0, M['tyg2'], cut=0.0, scale=(1.22, 1.22, 1.3), thick=0.04)
    hd.location = tuple(H.hc + V((0, 0.12 * H.hr, 0.02 * H.hr)))
    hd.scale = (H.hr,) * 3
    hd.rotation_euler = (R(-62), 0, 0)
    H.put(hd, 'head')
    H.brost('blad', storlek=0.88, krage=0.0, kol=True)
    H.axelskydd('r', 0.8, 'tagg')
    H.armar(0.85)
    H.ben(0.85)
    H.balte(tabard=False)
    H.halsduk(m=M['tyg'], langd=1.1)
    ready = {'hips.loc': (0, -0.02, -0.12), 'hips': (8, 10, 0), 'thigh_l': (55, 0, 16), 'shin_l': (-70, 0, 0), 'foot_l': (14, 0, 0),
             'thigh_r': (5, 0, -18), 'shin_r': (-55, 0, 0), 'foot_r': (30, 0, 0), 'spine': (14, -6, 0), 'chest': (10, -6, 0), 'head': (-20, 10, 0),
             'upperarm_r': (30, 0, -10), 'forearm_r': (40, 0, 0), 'hand_r': (0, 0, 0), 'upperarm_l': (60, 0, 15), 'forearm_l': (60, 0, 0)}
    pose(H.arm, ready)
    H.hall(H.vapen_dolk('dolk_r'), 'hand_r', (-0.2, -0.3, -1), fwd=(1, 0, 0))
    H.hall(H.vapen_dolk('dolk_l'), 'hand_l', (0.3, -0.8, 0.2), fwd=(0, 0, 1))

elif NAMN == 'fenna':
    H.huvud()
    H.harkalott()
    stripigt(H, 20, L=0.95)
    H.lugg(6, langd=0.42, bredd=0.24)
    for x in (1, -1):
        H.sidlock(x, langd=1.1, bredd=0.28)
    # fläta på vänster sida
    p = [H.U((0.85, -0.2, -0.3)), H.U((0.95, -0.35, -1.4)), H.U((0.85, -0.5, -2.6))]
    pts = curve(*p, n=14)
    for i in range(len(pts) - 1):
        H.put(sphere(f'flata{i}', 0.16 * H.hr, tuple(pts[i]), M['har'], scale=(1, 0.8, 1.3), seg=10, rings=8), 'head')
    H.put(torus('flatband', 0.12 * H.hr, 0.04 * H.hr, tuple(pts[-2]), M['trim'], rseg=5), 'head')
    H.lock('fjader', (-0.6, 0.4, 0.75), (-1.1, 0.9, 1.3), (-1.0, 1.6, 1.9), 0.2, M['glod'], flat=0.15)
    # huva som ligger nere på ryggen
    hv, _, _ = shell('huva', 0.2, M['tyg'], cut=-0.2, scale=(1.1, 0.9, 0.6), thick=0.02)
    hv.location = tuple(H.J['neck'] + V((0, 0.14, -0.04)))
    hv.rotation_euler = (R(110), 0, 0)
    H.put(hv, 'chest')
    H.brost('blad', storlek=0.88, krage=0.0, kol=False)
    H.axelskydd('l', 1.0, 'lager', emblem='blad')
    H.armar(0.88)
    H.ben(0.88)
    H.balte(tabard=True)
    H.mantel(m=M['tyg'], bredd=0.48, langd=1.1)
    koger = [cone('koger', 0.07, 0.08, 0.55, (0, 0, 0), M['lader'], seg=12)]
    for i in range(5):
        koger.append(cone(f'pil{i}', 0.008, 0.008, 0.25, ((i - 2) * 0.025, (i % 2) * 0.02, 0.38), M['tyg2'], seg=5))
        koger.append(outline(f'pilfjader{i}', [(-0.02, 0), (0.02, 0), (0, 0.08)], 0.004, ((i - 2) * 0.025, (i % 2) * 0.02, 0.48), M['glod'], bevel=0))
    kg = group('koger', koger, loc=tuple(H.J['chest'] + V((-0.1, 0.22, 0.0))), rot=(10, 25, 0))
    H.put(kg, 'chest')
    ready = {'hips': (0, -8, 0), 'thigh_l': (16, 0, 10), 'shin_l': (-20, 0, 0), 'thigh_r': (-8, 0, -8), 'shin_r': (-10, 0, 0),
             'spine': (2, 6, 0), 'chest': (0, 6, 0), 'head': (-4, -10, 0), 'upperarm_r': (10, 0, -6), 'forearm_r': (30, 0, 0),
             'upperarm_l': (45, 0, 18), 'forearm_l': (25, 0, 0)}
    pose(H.arm, ready)
    H.hall(H.vapen_bage(), 'hand_l', (0.05, -0.1, 1), fwd=(1, 0, 0), shift=(0, 0, 0))

elif NAMN == 'bodo':
    H.huvud()
    H.harkalott(front=0.62, scale=(1.015, 1.02, 1.0), m=M['har'])
    knut = H.U((0, 0.35, 1.08))
    H.put(sphere('harknut', 0.3 * H.hr, tuple(knut), M['har'], scale=(1, 1, 0.9)), 'head')
    H.put(torus('knutband', 0.24 * H.hr, 0.06 * H.hr, tuple(knut + V((0, 0, -0.02))), M['trim'], rseg=6), 'head')
    H.lock('knutsvans', (0, 0.5, 1.15), (0, 1.3, 1.5), (0.1, 2.0, 0.6), 0.25)
    # öppen tunika med axelskydd på ena sidan
    H.put(cone('gi', 0.19 * H.ws, 0.165 * H.ws, 0.34, tuple(H.J['chest'] + V((0, 0.0, -0.08))), M['tyg'], scale=(1.0, 0.75, 1), seg=24), 'chest')
    for x in (1, -1):
        c0 = H.J['neck'] + V((0.07 * x, -0.05, -0.02))
        H.put(strand(f'gikrage{x}', curve(c0, c0 + V((0.02 * x, -0.12, -0.12)), H.J['spine'] + V((-0.06 * x, -0.15, 0.0)), 8), [0.04] * 8, M['tyg2'], side=(1, 0, 0), flat=0.3), 'chest')
    H.put(sphere('brostmuskel', 0.12, tuple(H.J['chest'] + V((0, -0.11, 0.04))), M['hud'], scale=(1.5, 0.5, 0.7)), 'chest')
    pr = [H.J['neck'] + V((math.sin(R(a)) * 0.15, -math.cos(R(a)) * 0.14 + 0.02, -0.08 - 0.12 * math.cos(R(a)) ** 2)) for a in range(-80, 81, 16)]
    for i, p in enumerate(pr):
        H.put(sphere(f'parla{i}', 0.03 if i != 5 else 0.045, tuple(p), M['lader'] if i != 5 else M['glod'], seg=10, rings=6), 'chest')
    H.axelskydd('l', 0.85, 'tagg', emblem='laga', sigill=True)
    H.armar(1.0, bara=True, stor_hand=True)
    H.ben(1.0)
    H.balte(tabard=True, tassetter=False)
    H.put(torus('skarp', 0.19 * H.ws, 0.03, tuple(H.J['pelvis'] + V((0, 0, 0.06))), M['tyg'], scale=(1, 0.8, 1), rseg=8), 'hips')
    ready = {'hips.loc': (0, 0, -0.1), 'hips': (0, 20, 0), 'thigh_l': (34, 0, 18), 'shin_l': (-38, 0, 0), 'foot_l': (6, 0, 0),
             'thigh_r': (-14, 0, -22), 'shin_r': (-30, 0, 0), 'foot_r': (20, 0, 0), 'spine': (8, -10, 0), 'chest': (6, -10, 0), 'head': (-12, 4, 0),
             'upperarm_l': (70, 0, -5), 'forearm_l': (95, 0, 0), 'hand_l': (0, 0, 0), 'upperarm_r': (40, 0, 5), 'forearm_r': (110, 0, 0)}
    pose(H.arm, ready)
    for s in 'lr':
        hp = bone_pos(H.arm, f'hand_{s}', 'tail')
        for i in range(3):
            a = i * 2.09
            H.put(crystal(f'chi_{s}{i}', 0.018, tuple(hp + V((math.cos(a) * 0.1, -0.05, math.sin(a) * 0.1))), M['glod']), f'hand_{s}')

elif NAMN == 'aurelia':
    H.huvud()
    H.harkalott(front=0.6)
    hastsvans(H, hojd=0.85, langd=4.2)
    H.lugg(7, langd=0.38, bredd=0.23, spridning=0.8)
    for x in (1, -1):
        H.sidlock(x, langd=1.6, bredd=0.3)
    # vingdiadem
    H.put(torus('diadem', H.hr * 1.02, 0.012, tuple(H.hc + V((0, 0.0, 0.42 * H.hr))), M['trim'], rot=(-12, 0, 0), rseg=6), 'head')
    for x in (1, -1):
        for i in range(3):
            w = outline(f'diademvinge{x}{i}', [(-0.015, 0), (0.015, 0), (0, 0.12 - i * 0.025)], 0.012, (0, 0, 0), M['trim'], bevel=0.003)
            w.location = tuple(H.hc + V((0.95 * H.hr * x, -0.25 * H.hr, 0.35 * H.hr)))
            w.rotation_euler = (R(-20), R(-(55 + i * 22) * x), 0)
            H.put(w, 'head')
    H.put(crystal('diademsten', 0.018, tuple(H.hc + V((0, -0.97 * H.hr, 0.5 * H.hr))), M['glod']), 'head')
    H.brost('sol', storlek=0.92, krage=0.9)
    H.axelskydd('l', 1.0, 'hog', emblem='sol')
    H.axelskydd('r', 0.95, 'lager')
    H.armar(0.9)
    H.ben(0.92)
    H.balte(tabard=True)
    H.ryggsack('vingar')
    ready = {'hips': (0, 6, 0), 'thigh_l': (14, 0, 8), 'shin_l': (-14, 0, 0), 'thigh_r': (-8, 0, -6), 'shin_r': (-10, 0, 0),
             'spine': (0, -4, 0), 'chest': (-2, -4, 0), 'head': (-6, 8, 0), 'upperarm_r': (16, 0, -10), 'forearm_r': (52, 0, 0),
             'upperarm_l': (10, 0, 12), 'forearm_l': (20, 0, 0)}
    pose(H.arm, ready)
    g = (bone_pos(H.arm, 'hand_r') + bone_pos(H.arm, 'hand_r', 'tail')) / 2
    H.hall(H.vapen_lans(2.45), 'hand_r', (-0.04, 0.0, 1), off=-0.7 - (0.03 - g.z))

elif NAMN == 'brann':
    H.huvud(chin=1.05)
    H.harkalott(front=0.62)
    bakat(H)
    for x in (1, -1):
        H.lock(f'polisong{x}', (0.85 * x, -0.2, 0.2), (0.98 * x, -0.3, -0.2), (0.9 * x, -0.35, -0.55), 0.22)
    H.brost('blixt', storlek=1.08, krage=1.7)
    H.axelskydd('l', 1.2, 'hog', emblem='blixt', sigill=True)
    H.axelskydd('r', 1.15, 'tagg', sigill=True)
    H.armar(1.12)
    H.ben(1.1)
    H.balte(tabard=True)
    H.ryggsack('kraft')
    H.mantel(m=M['tyg'], bredd=0.65, langd=1.25)
    ready = {'hips.loc': (0, 0, -0.03), 'hips': (0, -4, 0), 'thigh_l': (12, 0, 12), 'shin_l': (-14, 0, 0), 'thigh_r': (-6, 0, -12), 'shin_r': (-8, 0, 0),
             'spine': (2, 2, 0), 'chest': (0, 2, 0), 'head': (-4, -6, 0), 'upperarm_r': (35, 0, 18), 'forearm_r': (125, 0, 0), 'hand_r': (10, 0, 0),
             'upperarm_l': (30, 0, 4), 'forearm_l': (70, 0, 0)}
    pose(H.arm, ready)
    H.hall(H.vapen_hammare(), 'hand_r', (0.15, 0.75, 1), fwd=(1, 0, 0))
    fa = (bone_pos(H.arm, 'forearm_l') + bone_pos(H.arm, 'forearm_l', 'tail')) / 2
    sk = H.skold('torn', 'blixt', 0.85)
    sk.location = fa + V((0.12, -0.1, 0.0))
    sk.rotation_euler = (R(-4), 0, R(45))
    H.put(sk, 'forearm_l')


def fyll(ready):
    """Alla ben får ett värde i vilan, så att varje rörelse nollställer det som förra rörelsen ändrade."""
    r = dict(ready)
    for pb in H.arm.pose.bones:
        r.setdefault(pb.name, (0, 0, 0))
    r.setdefault('hips.loc', (0, 0, 0))
    return r


extra = None
if NAMN != 'tornling':
    ready = fyll(ready)
    extra = rorelser(NAMN, ready)
    if NAMN == 'rowan':
        extra['attack'] = {f: dict(ready, **v) for f, v in ROWAN_EXTRA['attack'].items()}
if NAMN == 'tornling':
    KLO = mat('klo', '#24161a', 0.4)
    MAGE = mat('mage', '#8ac060', 0.7)
    H.huvud(chin=0.92)
    taggigt(H, n=11, L=1.55, w=0.3)
    H.lugg(5, langd=0.25, bredd=0.2)
    H.put(sphere('mage', 0.15, tuple(H.J['spine'] + V((0, -0.08, 0.0))), MAGE, scale=(1.0, 0.7, 1.15)), 'spine')
    # glödande ådror över bröstet
    c = H.J['chest']
    for x in (1, -1):
        H.put(tube(f'ader{x}', curve(c + V((0.04 * x, -0.17, 0.1)), c + V((0.15 * x, -0.19, 0.0)), c + V((0.2 * x, -0.12, -0.17)), 9), 0.007, M['glod2']), 'chest')
        H.put(tube(f'ader2{x}', curve(c + V((0.15 * x, -0.19, 0.0)), c + V((0.08 * x, -0.2, -0.1)), H.J['spine'] + V((0.05 * x, -0.17, 0)), 8), 0.005, M['glod2']), 'chest')
    # benhalsband
    for i in range(7):
        a = R(-60 + i * 20)
        p = H.J['neck'] + V((math.sin(a) * 0.13, -math.cos(a) * 0.12, -0.07 - 0.04 * math.cos(a)))
        H.put(cone(f'bentand{i}', 0.018, 0, 0.08, tuple(p), mat('ben', '#efe4c8', 0.5), rot=(180, 0, 0), seg=5), 'chest')
    H.put(torus('halsrep', 0.13, 0.01, tuple(H.J['neck'] + V((0, -0.02, -0.06))), M['tyg'], rot=(20, 0, 0), rseg=5), 'chest')
    sh = H.J['sh_r']
    for i, (dx, dz, ln, rx) in enumerate(((0.0, 0.08, 0.32, -25), (-0.08, 0.02, 0.26, -45), (0.07, 0.04, 0.24, 5), (-0.03, 0.12, 0.2, -10))):
        fl = cone(f'barkflisa{i}', 0.07, 0.0, ln, tuple(sh + V((dx - 0.03, 0.03, dz))), M['arm'], seg=5, scale=(1, 0.45, 1))
        fl.rotation_euler = (R(rx * 0.3), R(-35 - i * 12), R(i * 20))
        H.put(fl, 'shoulder_r')
        H.put(cone(f'barktorn{i}', 0.02, 0, 0.1, tuple(sh + V((dx - 0.08, 0.03, dz + 0.08))), M['har2'], seg=4, rot=(0, -60, 0)), 'shoulder_r')
    for s, x in (('l', 1), ('r', -1)):  # törnrankor på underarmen, klor
        el, wr = H.J[f'el_{s}'], H.J[f'wr_{s}']
        for i in range(3):
            p = el.lerp(wr, 0.3 + i * 0.22)
            H.put(torus(f'ranka_{s}{i}', 0.058, 0.012, tuple(p), M['har'], rot=(60 + i * 20, 25 * x, 0), rseg=5), f'forearm_{s}')
            H.put(cone(f'rankatorn_{s}{i}', 0.014, 0, 0.07, tuple(p + V((0.05 * x, 0, 0.01))), M['har2'], rot=(0, 70 * x, 0), seg=4), f'forearm_{s}')
        fa = (wr - el).normalized()
        hd = wr + fa * 0.06
        fwd = V((0, -1, 0))
        side = fa.cross(fwd).normalized()
        out = (fwd - fa * fwd.dot(fa)).normalized()
        hob = [sphere(f'handflata_{s}', 0.062, tuple(hd), M['hud'], scale=(1.15, 0.85, 1.0))]
        for k in range(4):  # fyra knotiga fingrar med klor
            base = hd + fa * 0.04 + side * (k - 1.5) * 0.03
            if s == 'r':  # krökta runt svärdet
                pts = [base, base + fa * 0.05 + out * 0.01, base + fa * 0.06 - out * 0.045, base + fa * 0.03 - out * 0.075]
            else:  # utsträckta, lite krökta
                pts = [base, base + fa * 0.06 + side * (k - 1.5) * 0.012, base + fa * 0.11 - out * 0.03 + side * (k - 1.5) * 0.02]
            hob.append(tube(f'monfinger_{s}{k}', pts, 0.016, M['hud'], nsec=6))
            hob.append(sphere(f'monknoge_{s}{k}', 0.017, tuple(pts[1]), M['hud'], seg=8, rings=6))
            dk = (pts[-1] - pts[-2]).normalized()
            hob.append(cone(f'klo_{s}{k}', 0.013, 0, 0.07, tuple(pts[-1] + dk * 0.03), KLO, rot=qrot(dk), seg=6))
        tb = hd + side * (-0.05 if s == 'l' else 0.05)
        tp = [tb, tb + fa * 0.03 - out * 0.03, tb + fa * 0.04 - out * 0.06]
        hob.append(tube(f'montumme_{s}', tp, 0.017, M['hud'], nsec=6))
        hob.append(cone(f'tumklo_{s}', 0.013, 0, 0.06, tuple(tp[-1] + (tp[-1] - tp[-2]).normalized() * 0.025), KLO, rot=qrot(tp[-1] - tp[-2]), seg=6))
        H.put(group(f'monhand_{s}', hob), f'hand_{s}')
        # ådror längs armen
        H.put(tube(f'armader_{s}', curve(sh_ := H.J[f'sh_{s}'] + V((0.03 * x, -0.07, -0.05)), sh_.lerp(el, 0.5) + V((0.05 * x, -0.06, 0)), el + V((0.03 * x, -0.06, 0)), 8), 0.005, M['glod2']), f'upperarm_{s}')
        H.put(tube(f'armader2_{s}', curve(el + V((0.02 * x, -0.06, 0)), el.lerp(wr, 0.5) + V((0.0, -0.065, 0)), wr + V((-0.01 * x, -0.05, 0)), 8), 0.0045, M['glod2']), f'forearm_{s}')
        an = H.J[f'an_{s}']
        H.put(sphere(f'fot_{s}', 0.07, tuple(an + V((0, -0.07, -0.06))), M['hud'], scale=(1.0, 1.7, 0.6)), f'foot_{s}')
        for k in range(3):
            cl = cone(f'fotklo_{s}{k}', 0.018, 0, 0.08, tuple(an + V(((k - 1) * 0.04, -0.18, -0.07))), KLO, rot=(95, 0, 0), seg=5)
            H.put(cl, f'foot_{s}')
        kn = H.J[f'kn_{s}']
        H.put(cone(f'knatorn_{s}', 0.03, 0, 0.14, tuple(kn + V((0, -0.06, 0.02))), M['har'], rot=(-70, 0, 0), seg=6), f'shin_{s}')
    H.balte(tabard=True, tassetter=False)
    # svans med törn
    p0 = H.J['pelvis'] + V((0, 0.12, -0.05))
    sv = curve(p0, p0 + V((0, 0.55, -0.35)), p0 + V((0.25, 0.85, 0.3)), 14)
    H.put(strand('svans', sv, [0.07 * (1 - i / 13) ** 0.7 + 0.004 for i in range(13)] + [0], M['hud'], flat=1.0, nsec=8), 'hips')
    for i in range(2, 13, 2):
        d0 = (sv[i + 1] - sv[i]).normalized()
        up = V((0, 0, 1)) - d0 * d0.z
        t = cone(f'svanstorn{i}', 0.022, 0, 0.12 - i * 0.005, tuple(sv[i] + up.normalized() * 0.04), M['har'], seg=5)
        t.rotation_euler = (up.normalized() * 1.0 + d0 * 0.6).to_track_quat('Z', 'Y').to_euler()
        H.put(t, 'hips')
    # ---- detaljer på kroppen
    VORT = mat('vorta', '#2c6a38', 0.7)
    MAGE2 = mat('mage_fjall', '#5e9a48', 0.7)
    BEN = mat('ben2', '#efe4c8', 0.5)
    MORK = mat('halor', '#1a0e10', 0.8)
    # taggrygg längs nacke och rygg
    rygg = [(H.J['neck'], 'chest', 0.1, 0.1), (H.J['chest'] + V((0, 0, 0.06)), 'chest', 0.16, 0.13), (H.J['chest'] - V((0, 0, 0.06)), 'chest', 0.17, 0.14),
            (H.J['spine'] + V((0, 0, 0.04)), 'spine', 0.15, 0.12), (H.J['spine'] - V((0, 0, 0.05)), 'spine', 0.14, 0.1), (H.J['pelvis'] + V((0, 0, 0.04)), 'hips', 0.12, 0.08)]
    for i, (p, b, dy, ln) in enumerate(rygg):
        dd = V((0, 1, 0.55)).normalized()
        H.put(cone(f'ryggtorn{i}', 0.03, 0, ln, tuple(p + V((0, dy, 0)) + dd * ln * 0.45), M['har'], rot=qrot(dd), seg=5), b)
        H.put(cone(f'ryggtornspets{i}', 0.012, 0, ln * 0.35, tuple(p + V((0, dy, 0)) + dd * ln * 0.95), M['har2'], rot=qrot(dd), seg=5), b)
    # fjäll över magen
    mc = H.J['spine'] + V((0, -0.08, 0.0))
    for i, h in enumerate((-0.11, -0.055, 0.0, 0.055, 0.11)):
        rx = 0.15 * math.sqrt(max(1 - (h / 0.1725) ** 2, 0)) * 1.01
        H.put(torus(f'magfjall{i}', rx, 0.0055, tuple(mc + V((0, 0, h))), MAGE2, scale=(1.0, 0.7, 1.0), rseg=4, seg=28), 'spine')
    # barkplåtar med små törn på vänster överarm, låren och bröstets sida
    plats = [('upperarm_l', H.J['sh_l'].lerp(H.J['el_l'], 0.45) + V((0.06, -0.01, 0)), V((1, -0.2, 0.1))),
             ('thigh_l', H.J['hip_l'].lerp(H.J['kn_l'], 0.4) + V((0.075, -0.03, 0)), V((1, -0.4, 0))),
             ('thigh_r', H.J['hip_r'].lerp(H.J['kn_r'], 0.5) + V((-0.075, -0.03, 0)), V((-1, -0.4, 0))),
             ('chest', H.J['chest'] + V((0.15, -0.09, -0.04)), V((0.7, -0.7, 0)))]
    for i, (b, p, n) in enumerate(plats):
        n = n.normalized()
        pl = sphere(f'barkplat{i}', 0.06, tuple(p), M['arm'], scale=(1.0, 1.0, 0.32), seg=10, rings=6)
        pl.rotation_euler = n.to_track_quat('Z', 'Y').to_euler()
        H.put(pl, b)
        for j in range(2):
            q = p + n * 0.015 + V((0, 0, (j - 0.5) * 0.05))
            H.put(cone(f'barkplattorn{i}{j}', 0.014, 0, 0.06, tuple(q + n * 0.03), M['har2'], rot=qrot(n), seg=4), b)
    # vårtor och fläckar
    random.seed(7)
    vb = [('chest', H.J['chest'], 0.16), ('upperarm_l', H.J['sh_l'].lerp(H.J['el_l'], 0.6), 0.06), ('upperarm_r', H.J['sh_r'].lerp(H.J['el_r'], 0.6), 0.06),
          ('thigh_l', H.J['hip_l'].lerp(H.J['kn_l'], 0.6), 0.075), ('thigh_r', H.J['hip_r'].lerp(H.J['kn_r'], 0.6), 0.075)]
    for b, c0, r0 in vb:
        for j in range(4):
            u = random.uniform(-2.2, 2.2)
            vz = random.uniform(-0.6, 0.6)
            p = c0 + V((math.sin(u) * r0, -math.cos(u) * r0 * 0.85, vz * r0))
            H.put(sphere(f'vorta_{b}{j}', random.uniform(0.008, 0.014), tuple(p), VORT, seg=8, rings=5), b)
    # litet kranium på vänster axel, fastsurrat med rep
    sk = H.J['sh_l'] + V((0.05, -0.02, 0.1))
    H.put(sphere('kranium', 0.055, tuple(sk), BEN, scale=(0.9, 1.0, 0.95), seg=14, rings=10), 'shoulder_l')
    H.put(box('kraniumkake', (0.06, 0.04, 0.03), tuple(sk + V((0, -0.03, -0.05))), BEN, bevel=0.008), 'shoulder_l')
    for x in (1, -1):
        H.put(sphere(f'kraniumoga{x}', 0.014, tuple(sk + V((0.02 * x, -0.048, 0.0))), MORK, seg=8, rings=6), 'shoulder_l')
    H.put(sphere('kraniumnasa', 0.008, tuple(sk + V((0, -0.054, -0.022))), MORK, seg=6, rings=4), 'shoulder_l')
    for k in range(4):
        H.put(box(f'kraniumtand{k}', (0.008, 0.006, 0.01), tuple(sk + V(((k - 1.5) * 0.012, -0.05, -0.04))), BEN, bevel=0.001), 'shoulder_l')
    H.put(torus('kraniumrep', 0.085, 0.008, tuple(H.J['sh_l'] + V((0.03, 0, 0.02))), M['tyg'], rot=(0, 60, 0), rseg=5), 'shoulder_l')
    # svampar som växer på barken på höger axel
    for i, (dx, dz, r) in enumerate(((-0.1, 0.12, 0.035), (-0.05, 0.16, 0.026), (-0.13, 0.06, 0.022))):
        p = H.J['sh_r'] + V((dx, 0.04, dz))
        H.put(cone(f'svampfot{i}', r * 0.35, r * 0.3, r * 1.2, tuple(p), BEN, seg=6), 'shoulder_r')
        H.put(sphere(f'svamphatt{i}', r, tuple(p + V((0, 0, r * 0.7))), M['har2'], scale=(1, 1, 0.55), seg=12, rings=6), 'shoulder_r')
        for j in range(3):
            a = j * 2.1 + i
            H.put(sphere(f'svampprick{i}{j}', r * 0.18, tuple(p + V((math.cos(a) * r * 0.55, math.sin(a) * r * 0.55, r * 0.95))), BEN, seg=6, rings=4), 'shoulder_r')
    ready = {'hips.loc': (0, -0.02, -0.08), 'hips': (0, 8, 0), 'thigh_l': (40, 0, 14), 'shin_l': (-60, 0, 0), 'foot_l': (20, 0, 0),
             'thigh_r': (10, 0, -14), 'shin_r': (-50, 0, 0), 'foot_r': (35, 0, 0), 'spine': (22, 6, 0), 'chest': (16, 8, 0), 'neck': (-22, 0, 0),
             'head': (-18, -8, 6), 'upperarm_r': (60, 0, -10), 'forearm_r': (50, 0, 0), 'upperarm_l': (40, 0, 10), 'forearm_l': (40, 0, 0), 'hand_l': (20, 0, 0)}
    pose(H.arm, ready)
    bl = [outline('tornblad', [(-0.05, 0), (0.05, 0), (0.1, 0.4), (0.14, 0.75), (0.07, 1.02), (0.02, 0.8), (-0.03, 0.45)], 0.035, (0, 0, 0), M['rustning'] if 'rustning' in M else M['arm'], bevel=0.01)]
    bl.append(outline('tornegg', [(0.06, 0.05), (0.08, 0.05), (0.12, 0.42), (0.15, 0.76), (0.09, 0.98), (0.1, 0.75), (0.08, 0.42)], 0.04, (0, 0, 0), M['glod2'], bevel=0.004))
    for i in range(4):
        z = 0.2 + i * 0.2
        t = cone(f'bladtorn{i}', 0.025, 0, 0.12, (-0.03 + 0.02 * i * 0.3, 0, z), M['har'], seg=5)
        t.rotation_euler = (0, R(-70), 0)
        bl.append(t)
    bl.append(cone('bladgrepp', 0.03, 0.028, 0.26, (0, 0, -0.14), M['lader'], seg=8))
    for i in range(3):
        bl.append(torus(f'greppranka{i}', 0.034, 0.008, (0, 0, -0.22 + i * 0.08), M['har'], rot=(20, 0, 0), rseg=4))
    H.hall(group('tornsvard', bl), 'hand_r', (-0.2, -0.5, 1))

    def k(**over):
        dd = dict(ready)
        dd.update({kk.replace('__', '.'): v for kk, v in over.items()})
        return dd
    extra = {
        # törnhugg (granskning 18 dec): högt bakom huvudet med överkroppen vriden bort, genom målet vid bild 13 och ner förbi höften
        'attack': {0: ready,
                   9: k(upperarm_r=(170, 0, -15), forearm_r=(70, 0, 0), chest=(-10, -14, 0), spine=(4, -10, 0), head=(-34, 12, 0), hips__loc=(0, 0.02, 0.03), upperarm_l=(70, 0, 30)),
                   13: k(upperarm_r=(55, 0, 10), forearm_r=(8, 0, 0), chest=(30, 18, 0), spine=(24, 14, 0), head=(-14, 0, 0), hips__loc=(0, -0.09, -0.12),
                         thigh_l=(50, 0, 14), shin_l=(-60, 0, 0), upperarm_l=(20, 0, 40)),
                   17: k(upperarm_r=(8, 0, 25), forearm_r=(5, 0, 0), chest=(44, 30, 0), spine=(36, 22, 0), head=(-4, -8, 0), hips__loc=(0, -0.14, -0.18),
                         thigh_l=(64, 0, 14), shin_l=(-76, 0, 0), upperarm_l=(10, 0, 40)),
                   22: k(upperarm_r=(5, 0, 26), forearm_r=(5, 0, 0), chest=(44, 30, 0), spine=(36, 22, 0), head=(-4, -8, 0), hips__loc=(0, -0.14, -0.18),
                         thigh_l=(64, 0, 14), shin_l=(-76, 0, 0), upperarm_l=(10, 0, 40)),
                   36: ready},
        'hit': {0: ready, 4: k(chest=(-16, 0, 0), spine=(2, 0, 0), head=(-38, 12, 0), hips__loc=(0, 0.02, 0.02), upperarm_l=(80, 0, 50), upperarm_r=(30, 0, -30)), 16: ready},
    }

if NAMN == 'tornling':
    ready_f = fyll(ready)
    extra = {n: {f: dict(ready_f, **v) for f, v in keys.items()} for n, keys in extra.items()}
    extra['dod'] = monster_dod(ready_f)
    ready = ready_f
H.spara(ready, UT, extra)
