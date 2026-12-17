# Törnlingen: blender -b --python tools/blender/tornling.py -- <ut.glb>
import sys, os, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *

UT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(os.path.dirname(__file__), '..', '..', 'tools', 'stilprov', 'modeller', 'tornling.glb')
reset()
random.seed(11)
HUD = mat('hud', '#56783a', 0.7)
HUD2 = mat('hud_mork', '#34502a', 0.75)
MAGE = mat('mage', '#7e9850', 0.75)
TORN = mat('torn', '#5a2c3c', 0.6)
TORN2 = mat('tornspets', '#c8a080', 0.5)
OGA = mat('oga', '#ffe040', 0.3, 0, '#ffc810', 2.6)
SVART = mat('svart', '#1a1014', 0.4)
MUN = mat('gap', '#1e060c', 0.9)
TAND = mat('tand', '#f2e6c4', 0.4)
KLO = mat('klo', '#2a1c1e', 0.4)
TYG = mat('trasa', '#6a4a2a', 0.9)
REP = mat('rep', '#9a7a4a', 0.8)
TRA = mat('tra', '#6a4428', 0.85)
BARK = mat('bark', '#4c3220', 0.9)
STEN = mat('sten', '#8a8a94', 0.6)
BEN = mat('ben', '#e8dcc0', 0.5)

J = {'pelvis': (0, 0.02, 0.62), 'spine': (0, 0.04, 0.82), 'chest': (0, -0.02, 1.0), 'neck': (0, -0.1, 1.1), 'headb': (0, -0.16, 1.15)}
for s, x in (('l', 1), ('r', -1)):
    J.update({f'sh_{s}': (0.2 * x, -0.02, 1.05), f'el_{s}': (0.36 * x, -0.06, 0.78), f'wr_{s}': (0.42 * x, -0.12, 0.52),
              f'hip_{s}': (0.11 * x, 0.02, 0.6), f'kn_{s}': (0.17 * x, -0.12, 0.36), f'an_{s}': (0.15 * x, 0.04, 0.1), f'to_{s}': (0.16 * x, -0.14, 0.03)})
E = [('pelvis', 'spine'), ('spine', 'chest'), ('chest', 'neck'), ('neck', 'headb')]
for s in 'lr':
    E += [('chest', f'sh_{s}'), (f'sh_{s}', f'el_{s}'), (f'el_{s}', f'wr_{s}'), ('pelvis', f'hip_{s}'), (f'hip_{s}', f'kn_{s}'), (f'kn_{s}', f'an_{s}'), (f'an_{s}', f'to_{s}')]
RAD = {'pelvis': (0.15, 0.13), 'spine': (0.17, 0.15), 'chest': (0.22, 0.17), 'neck': (0.065, 0.065), 'headb': (0.06, 0.06)}
for s in 'lr':
    RAD.update({f'sh_{s}': (0.095, 0.095), f'el_{s}': (0.065, 0.065), f'wr_{s}': (0.068, 0.068), f'hip_{s}': (0.095, 0.095),
                f'kn_{s}': (0.072, 0.072), f'an_{s}': (0.045, 0.045), f'to_{s}': (0.045, 0.035)})
body = skin_body('kropp', J, E, RAD, 'pelvis', HUD)

B = [('hips', J['pelvis'], J['spine'], None), ('spine', J['spine'], J['chest'], 'hips'), ('chest', J['chest'], J['neck'], 'spine'),
     ('neck', J['neck'], J['headb'], 'chest'), ('head', J['headb'], (0, -0.3, 1.45), 'neck')]
for s, x in (('l', 1), ('r', -1)):
    B += [(f'shoulder_{s}', (0.05 * x, -0.02, 1.04), J[f'sh_{s}'], 'chest'), (f'upperarm_{s}', J[f'sh_{s}'], J[f'el_{s}'], f'shoulder_{s}'),
          (f'forearm_{s}', J[f'el_{s}'], J[f'wr_{s}'], f'upperarm_{s}'), (f'hand_{s}', J[f'wr_{s}'], (0.44 * x, -0.17, 0.42), f'forearm_{s}'),
          (f'thigh_{s}', J[f'hip_{s}'], J[f'kn_{s}'], 'hips'), (f'shin_{s}', J[f'kn_{s}'], J[f'an_{s}'], f'thigh_{s}'), (f'foot_{s}', J[f'an_{s}'], J[f'to_{s}'], f'shin_{s}')]
arm = armature('Tornling', B)
bind(body, arm)

def put(ob, bone):
    attach(ob, arm, bone)
    return ob

def toward(ob, d):
    """Vrider objektets +Z mot riktningen d."""
    ob.rotation_euler = Vector(d).normalized().to_track_quat('Z', 'Y').to_euler()
    return ob

# ---- huvudet: brett flin, glödande ögon, långa öron, törnkrona
put(sphere('skalle', 0.2, (0, -0.24, 1.27), HUD, scale=(1.05, 1.0, 0.9)), 'head')
put(sphere('kake', 0.17, (0, -0.31, 1.165), HUD, scale=(1.18, 0.88, 0.55)), 'head')
put(sphere('d_gap', 0.13, (0, -0.445, 1.175), MUN, scale=(1.05, 0.22, 0.36)), 'head')
for i in range(8):  # övre tänder
    u = -0.105 + i * 0.03
    put(cone(f'd_tand_o{i}', 0.014, 0.0, 0.04 + (0.03 if i in (1, 6) else random.random() * 0.012), (u, -0.465 + abs(u) * 0.35, 1.205), TAND, rot=(180, 0, 0), seg=5), 'head')
for i in range(7):  # nedre tänder
    u = -0.09 + i * 0.03
    put(cone(f'd_tand_n{i}', 0.013, 0.0, 0.035 + (0.035 if i in (0, 6) else random.random() * 0.01), (u, -0.46 + abs(u) * 0.35, 1.142), TAND, seg=5), 'head')
put(toward(cone('nasa', 0.05, 0.008, 0.2, (0, -0.47, 1.27), HUD2, seg=8), (0, -0.8, -0.55)), 'head')
for x in (1, -1):
    put(sphere('d_oga', 0.046, (0.088 * x, -0.4, 1.325), OGA, scale=(1.25, 0.5, 0.7)), 'head')
    put(box('d_slits', (0.012, 0.02, 0.055), (0.088 * x, -0.422, 1.325), SVART, bevel=0.004), 'head')
    put(box('panna', (0.12, 0.06, 0.04), (0.085 * x, -0.4, 1.37), HUD2, rot=(0, 24 * x, 0), bevel=0.015), 'head')
    o = put(toward(cone(f'ora_{x}', 0.09, 0.0, 0.5, (0.17 * x, -0.2, 1.3), HUD, seg=8, scale=(1, 0.38, 1)), (x, 0.2, 0.3)), 'head')
    o2 = put(toward(cone(f'd_orainne_{x}', 0.06, 0.0, 0.36, (0.18 * x, -0.21, 1.3), HUD2, seg=8, scale=(1, 0.3, 1)), (x, 0.2, 0.3)), 'head')
for i in range(7):  # törnkrona
    a = -1.2 + i * 0.4
    put(toward(cone(f'krona{i}', 0.035, 0.0, 0.16 + random.random() * 0.08, (math.sin(a) * 0.14, -0.2 + math.cos(a) * 0.02 + 0.06, 1.42), TORN, seg=5),
               (math.sin(a) * 0.6, 0.6, 1)), 'head')
for i, p in enumerate([(0.11, -0.36, 1.4), (-0.06, -0.42, 1.36), (0.03, -0.5, 1.24), (-0.14, -0.3, 1.38)]):
    put(sphere(f'vårta{i}', 0.016, p, HUD2, seg=8, rings=6), 'head')
# ---- kroppen
put(sphere('mage', 0.14, (0, -0.1, 0.8), MAGE, scale=(1.0, 0.72, 1.05)), 'spine')
put(torus('repbalte', 0.16, 0.018, (0, 0.0, 0.66), REP, scale=(1, 0.88, 1), rseg=6), 'hips')
put(box('trasa_fram', (0.2, 0.03, 0.24), (0, -0.14, 0.52), TYG, rot=(-8, 0, 3), bevel=0.01), 'hips')
put(box('trasa_bak', (0.22, 0.03, 0.26), (0, 0.15, 0.52), TYG, rot=(10, 0, -4), bevel=0.01), 'hips')
put(torus('halsband', 0.13, 0.01, (0, -0.06, 1.05), REP, rot=(25, 0, 0), rseg=5), 'chest')
for i in range(5):
    a = -0.6 + i * 0.3
    put(cone(f'bentand{i}', 0.016, 0, 0.07, (math.sin(a) * 0.13, -0.06 - math.cos(a) * 0.12, 0.98 - abs(a) * 0.05), BEN, rot=(180, 0, 0), seg=5), 'chest')
for i in range(8):  # törnen på ryggen
    t = i / 7
    put(toward(cone(f'ryggtorn{i}', 0.05 - t * 0.015, 0.0, 0.3 - t * 0.12, ((-1) ** i * 0.06, 0.12 + t * 0.02, 1.05 - t * 0.4), TORN, seg=6),
               ((-1) ** i * 0.5, 1, 0.9 - t * 0.5)), 'chest' if i < 4 else 'spine')
for x in (1, -1):  # axeltörn som syns framifrån
    for i in range(3):
        put(toward(cone(f'axeltorn{x}{i}', 0.04 - i * 0.008, 0.0, 0.26 - i * 0.05, (0.2 * x + i * 0.035 * x, 0.03, 1.12 - i * 0.03), TORN, seg=6), (x * (0.5 + i * 0.3), 0.3, 1)), f'upperarm_{"l" if x > 0 else "r"}')
put(sphere('axelbark', 0.11, (-0.22, 0.0, 1.1), BARK, scale=(1.2, 1.1, 0.6), rot=(0, 25, 0)), 'upperarm_r')
for i in range(3):
    put(toward(cone(f'barktagg{i}', 0.025, 0, 0.12, (-0.2 - i * 0.05, 0.0, 1.15), STEN, seg=5), (-0.4, 0, 1)), 'upperarm_r')
for s, x in (('l', 1), ('r', -1)):
    for i in range(3):  # törnrankor runt underarmen
        z = 0.72 - i * 0.08
        r = put(torus(f'ranka_{s}{i}', 0.055, 0.012, (0.385 * x, -0.085, z), TORN, rot=(70 + i * 12, 20 * x, 0), rseg=5), f'forearm_{s}')
        put(toward(cone(f'rankatorn_{s}{i}', 0.012, 0, 0.06, (0.43 * x, -0.1, z), TORN2, seg=4), (x, -0.3, 0.2)), f'forearm_{s}')
    put(sphere(f'hand_{s}', 0.09, (0.435 * x, -0.15, 0.47), HUD, scale=(1, 1.1, 0.9)), f'hand_{s}')
    for k in range(3):
        put(toward(cone(f'klo_{s}{k}', 0.024, 0, 0.12, (0.435 * x + (k - 1) * 0.035, -0.22, 0.44), KLO, seg=5), (0, -1, -0.6)), f'hand_{s}')
    put(sphere(f'fot_{s}', 0.07, (0.16 * x, -0.07, 0.05), HUD, scale=(1, 1.6, 0.6)), f'foot_{s}')
    for k in range(3):
        put(toward(cone(f'fotklo_{s}{k}', 0.018, 0, 0.07, (0.16 * x + (k - 1) * 0.04, -0.18, 0.04), KLO, seg=5), (0, -1, -0.2)), f'foot_{s}')
# ---- klubban: knotig, lindad med törn, med stenspikar
cl = [cone('klubba', 0.035, 0.11, 0.75, (0, 0, 0.3), TRA, seg=10, sub=1)]
for i in range(2):
    cl.append(torus(f'klubbranka{i}', 0.075 + i * 0.015, 0.012, (0, 0, 0.3 + i * 0.16), TORN, rot=(15 - i * 30, 10, 0), rseg=5))
for i in range(7):
    a = i * 2 * math.pi / 7
    z = 0.52 + (i % 3) * 0.07
    cl.append(toward(cone(f'spik{i}', 0.028, 0, 0.14, (math.cos(a) * 0.1, math.sin(a) * 0.1, z), STEN, seg=5), (math.cos(a), math.sin(a), 0.3)))
club = join('klubba', cl)

READY = {
    'hips.loc': (0, -0.03, 0), 'thigh_l': (28, 0, 10), 'shin_l': (-42, 0, 0), 'foot_l': (14, 0, 0),
    'thigh_r': (12, 0, -12), 'shin_r': (-34, 0, 0), 'foot_r': (20, 0, 0),
    'spine': (10, 6, 0), 'chest': (8, 8, 0), 'neck': (-14, 0, 0), 'head': (-14, -8, 6),
    'upperarm_r': (115, 0, -28), 'forearm_r': (75, 0, 0), 'hand_r': (0, 0, 0),
    'upperarm_l': (35, 0, 22), 'forearm_l': (35, 0, 0), 'hand_l': (20, 0, 0),
}
pose(arm, READY)
grip = (bone_pos(arm, 'hand_r') + bone_pos(arm, 'hand_r', 'tail')) / 2
z = Vector((-0.15, 0.55, 1)).normalized(); fwd = Vector((0, -1, 0)); y = (fwd - z * fwd.dot(z)).normalized(); x = y.cross(z)
M = Matrix((x, y, z)).transposed().to_4x4(); M.translation = grip - z * 0.06
club.matrix_world = M
put(club, 'hand_r')
pose(arm, {})

def k(**over):
    d = dict(READY); d.update({kk.replace('__', '.'): v for kk, v in over.items()}); return d
action(arm, 'idle', {0: READY, 12: k(chest=(12, 10, 0), head=(-18, -4, 10), hips__loc=(0, -0.05, 0), upperarm_l=(40, 0, 26)),
                     24: k(chest=(6, 6, 0), head=(-12, -12, 2)), 36: READY})
action(arm, 'attack', {
    0: READY,
    9: k(upperarm_r=(175, 0, -18), forearm_r=(95, 0, 0), chest=(-14, 4, 0), spine=(-6, 4, 0), head=(-28, 0, 0), hips__loc=(0, 0.02, 0.05),
         upperarm_l=(60, 0, 40), forearm_l=(50, 0, 0)),
    14: k(upperarm_r=(45, 0, -6), forearm_r=(10, 0, 0), chest=(36, -6, 0), spine=(22, -4, 0), head=(-4, 0, 0), hips__loc=(0, -0.1, -0.12),
          thigh_l=(50, 0, 10), shin_l=(-50, 0, 0), upperarm_l=(10, 0, 40)),
    21: k(upperarm_r=(35, 0, -4), forearm_r=(8, 0, 0), chest=(38, -6, 0), spine=(24, -4, 0), head=(-2, 0, 0), hips__loc=(0, -0.11, -0.13),
          thigh_l=(50, 0, 10), shin_l=(-50, 0, 0), upperarm_l=(10, 0, 40)),
    36: READY})
action(arm, 'hit', {0: READY, 4: k(chest=(-18, 0, 0), spine=(-10, 0, 0), head=(-30, 10, 0), hips__loc=(0, -0.02, 0.1), upperarm_l=(70, 0, 50)), 16: READY})
os.makedirs(os.path.dirname(os.path.abspath(UT)), exist_ok=True)
export(os.path.abspath(UT))
