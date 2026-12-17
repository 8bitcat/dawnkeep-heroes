# Rowan, riddaren: blender -b --python tools/blender/rowan.py -- <ut.glb>
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
from lib import _obj

UT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(os.path.dirname(__file__), '..', '..', 'tools', 'stilprov', 'modeller', 'rowan.glb')
reset()

SKIN = mat('hud', '#f0b48a', 0.55)
HUD2 = mat('hud_skugga', '#d8906a', 0.6)
HAR = mat('har', '#9a3a1c', 0.5)
TYG = mat('gambeson', '#3a3e4c', 0.85)
STAL = mat('stal', '#c4ccd8', 0.28, 0.85)
STAL2 = mat('stal_mork', '#7c8494', 0.35, 0.8)
GULD = mat('guld', '#e8b440', 0.3, 0.9)
ROD = mat('rod', '#c4302c', 0.7)
ROD2 = mat('rod_mork', '#7a1c1e', 0.75)
LADER = mat('lader', '#5a3420', 0.7)
VIT = mat('ogonvitt', '#f2ead8', 0.3)
IRIS = mat('iris', '#3a78c8', 0.3)
SVART = mat('pupill', '#1a1218', 0.3)
BLANK = mat('blank', '#ffffff', 0.2, 0, '#ffffff', 0.8)
STUBB = mat('stubb', '#c8987a', 0.8)
MUN = mat('mun', '#8a3430', 0.6)
ARR = mat('arr', '#e8a090', 0.6)
RUNA = mat('runa', '#9ae0ff', 0.3, 0, '#5ac8ff', 6)
SKOLD = mat('skold', '#2e5aa8', 0.5, 0.2)

J = {  # leder
    'pelvis': (0, 0, 0.98), 'spine': (0, 0.01, 1.18), 'chest': (0, 0, 1.40), 'neck': (0, 0.01, 1.58), 'headb': (0, 0, 1.66),
}
for s, x in (('l', 1), ('r', -1)):
    J.update({f'sh_{s}': (0.30 * x, 0, 1.50), f'el_{s}': (0.48 * x, 0.03, 1.24), f'wr_{s}': (0.57 * x, -0.03, 1.03),
              f'hip_{s}': (0.12 * x, 0, 0.95), f'kn_{s}': (0.15 * x, -0.03, 0.52), f'an_{s}': (0.16 * x, 0.01, 0.13), f'to_{s}': (0.16 * x, -0.13, 0.05)})
E = [('pelvis', 'spine'), ('spine', 'chest'), ('chest', 'neck'), ('neck', 'headb')]
for s in 'lr':
    E += [('chest', f'sh_{s}'), (f'sh_{s}', f'el_{s}'), (f'el_{s}', f'wr_{s}'), ('pelvis', f'hip_{s}'), (f'hip_{s}', f'kn_{s}'), (f'kn_{s}', f'an_{s}'), (f'an_{s}', f'to_{s}')]
RAD = {'pelvis': (0.19, 0.14), 'spine': (0.17, 0.12), 'chest': (0.22, 0.15), 'neck': (0.075, 0.075), 'headb': (0.07, 0.07)}
for s in 'lr':
    RAD.update({f'sh_{s}': (0.10, 0.10), f'el_{s}': (0.075, 0.075), f'wr_{s}': (0.058, 0.055), f'hip_{s}': (0.115, 0.11),
                f'kn_{s}': (0.085, 0.085), f'an_{s}': (0.065, 0.065), f'to_{s}': (0.05, 0.04)})
body = skin_body('kropp', J, E, RAD, 'pelvis', TYG)

B = [('hips', (0, 0, 0.98), (0, 0, 1.12), None), ('spine', (0, 0, 1.12), (0, 0, 1.32), 'hips'), ('chest', (0, 0, 1.32), (0, 0, 1.55), 'spine'),
     ('neck', (0, 0, 1.55), (0, 0, 1.66), 'chest'), ('head', (0, 0, 1.66), (0, 0, 2.05), 'neck')]
for s, x in (('l', 1), ('r', -1)):
    B += [(f'shoulder_{s}', (0.06 * x, 0, 1.5), J[f'sh_{s}'], 'chest'), (f'upperarm_{s}', J[f'sh_{s}'], J[f'el_{s}'], f'shoulder_{s}'),
          (f'forearm_{s}', J[f'el_{s}'], J[f'wr_{s}'], f'upperarm_{s}'), (f'hand_{s}', J[f'wr_{s}'], (0.61 * x, -0.06, 0.93), f'forearm_{s}'),
          (f'thigh_{s}', J[f'hip_{s}'], J[f'kn_{s}'], 'hips'), (f'shin_{s}', J[f'kn_{s}'], J[f'an_{s}'], f'thigh_{s}'), (f'foot_{s}', J[f'an_{s}'], J[f'to_{s}'], f'shin_{s}')]
arm = armature('Rowan', B)
bind(body, arm)

def put(ob, bone):
    attach(ob, arm, bone)
    return ob

# ---- huvudet: kantig käke, bestämd blick, ärr och rött pannband
put(sphere('skalle', 0.2, (0, 0.0, 1.84), SKIN, scale=(0.95, 1.0, 1.08)), 'head')
put(sphere('kake', 0.145, (0, -0.055, 1.72), SKIN, scale=(1.05, 0.95, 0.78)), 'head')
put(sphere('stubb', 0.14, (0, -0.05, 1.69), STUBB, scale=(1.08, 0.98, 0.62)), 'head')
put(cone('nasa', 0.03, 0.01, 0.08, (0, -0.205, 1.79), HUD2, rot=(100, 0, 0), seg=6), 'head')
for x in (1, -1):
    put(sphere('ora', 0.05, (0.19 * x, -0.0, 1.83), SKIN, scale=(0.45, 0.75, 1.0)), 'head')
    put(sphere('d_ogon', 0.043, (0.076 * x, -0.166, 1.856), VIT, scale=(1.2, 0.5, 0.82)), 'head')
    put(sphere('d_iris', 0.027, (0.07 * x, -0.186, 1.853), IRIS, scale=(1, 0.45, 1.15), seg=14, rings=8), 'head')
    put(sphere('d_pupill', 0.013, (0.07 * x, -0.197, 1.853), SVART, scale=(1, 0.45, 1.15), seg=8, rings=6), 'head')
    put(sphere('d_glans', 0.007, (0.062 * x, -0.202, 1.865), BLANK, seg=6, rings=4), 'head')
    put(bent('d_frans', (0.105, 0.016, 0.014), (0.077 * x, -0.186, 1.881), SVART, bend=2.2, rot=(0, -8 * x, 0)), 'head')
    put(box('d_bryn', (0.105, 0.03, 0.034), (0.078 * x, -0.182, 1.915), HAR, rot=(0, -22 * x, 0), bevel=0.01), 'head')
put(bent('d_mun', (0.085, 0.016, 0.014), (0.014, -0.203, 1.722), MUN, bend=2.4, rot=(0, 13, 0)), 'head')
put(box('d_arr', (0.012, 0.01, 0.075), (0.118, -0.168, 1.80), ARR, rot=(0, 25, 0), bevel=0.003), 'head')
put(sphere('harkalott', 0.218, (0, 0.025, 1.9), HAR, scale=(1.02, 1.04, 0.9)), 'head')
import random
random.seed(4)
for i in range(13):  # spretiga hårtestar bakåt och uppåt
    a = -1.3 + i * (2.6 / 12)
    x, y = math.sin(a) * 0.17, 0.05 + math.cos(a) * 0.06
    put(cone(f'test{i}', 0.065, 0.0, 0.3 + random.random() * 0.08, (x, y + 0.08, 1.98), HAR,
             rot=(-55 - random.random() * 20, math.degrees(a) * 0.5, 0), seg=6), 'head')
put(cone('lugg', 0.06, 0.0, 0.26, (-0.08, -0.15, 1.97), HAR, rot=(60, 30, -40), seg=6), 'head')
put(cone('lugg2', 0.05, 0.0, 0.2, (0.02, -0.17, 1.99), HAR, rot=(70, -10, -25), seg=6), 'head')
put(torus('pannband', 0.205, 0.024, (0, 0.0, 1.93), ROD, rot=(-8, 0, 0), scale=(1.0, 1.05, 1.0), rseg=6), 'head')
for i, x in enumerate((0.03, -0.03)):
    put(box(f'bandsvans{i}', (0.05, 0.012, 0.26), (x, 0.24, 1.82), ROD, rot=(28 + i * 14, 0, 12 - i * 22), bevel=0.006), 'head')
# ---- rustningen
put(sphere('brostplat', 0.27, (0, -0.02, 1.38), STAL, scale=(1.0, 0.72, 0.9), seg=28), 'chest')
put(cone('solskiva', 0.075, 0.075, 0.02, (0, -0.214, 1.43), GULD, rot=(90, 0, 0), seg=20), 'chest')
for i in range(8):
    a = i * math.pi / 4
    put(cone(f'solstrale{i}', 0.022, 0, 0.07, (math.sin(a) * 0.1, -0.21, 1.43 + math.cos(a) * 0.1), GULD, rot=(90 - math.degrees(a) * 0 , 0, 0), seg=4,
             scale=(1, 1, 1)), 'chest')
for i, z in enumerate((1.17, 1.10)):
    put(cone(f'magplat{i}', 0.205 - i * 0.005, 0.195, 0.075, (0, -0.005, z), STAL2 if i else STAL, scale=(1, 0.74, 1), seg=24), 'spine')
put(cone('balte', 0.215, 0.215, 0.06, (0, 0, 1.02), LADER, scale=(1, 0.76, 1), seg=24), 'hips')
put(box('spanne', (0.09, 0.03, 0.07), (0, -0.165, 1.02), GULD, bevel=0.01), 'hips')
put(box('tabard_fram', (0.26, 0.03, 0.42), (0, -0.16, 0.8), ROD, rot=(-6, 0, 0), bevel=0.012), 'hips')
put(box('tabard_kant', (0.27, 0.035, 0.03), (0, -0.175, 0.6), GULD, rot=(-6, 0, 0), bevel=0.006), 'hips')
put(box('tabard_bak', (0.28, 0.03, 0.44), (0, 0.16, 0.79), ROD2, rot=(8, 0, 0), bevel=0.012), 'hips')
for s, x in (('l', 1), ('r', -1)):
    put(sphere(f'axel1_{s}', 0.175, (0.34 * x, 0, 1.54), STAL, scale=(1.1, 1.0, 0.72), rot=(0, -28 * x, 0), seg=24), f'upperarm_{s}')
    put(sphere(f'axel2_{s}', 0.15, (0.40 * x, 0, 1.45), STAL2, scale=(1.05, 0.95, 0.6), rot=(0, -40 * x, 0), seg=20), f'upperarm_{s}')
    put(torus(f'axelkant_{s}', 0.165, 0.018, (0.35 * x, 0, 1.5), GULD, rot=(0, -28 * x, 0), scale=(1.1, 1.0, 1.0), rseg=6), f'upperarm_{s}')
    put(cone(f'axeltagg_{s}', 0.04, 0, 0.14, (0.38 * x, 0.02, 1.66), GULD, rot=(0, -35 * x, 0), seg=8), f'upperarm_{s}')
    put(cone(f'handske_{s}', 0.068, 0.088, 0.2, (0.53 * x, 0.0, 1.12), STAL, rot=(-12, 22 * x, 0), seg=16), f'forearm_{s}')
    put(box(f'nave_{s}', (0.1, 0.11, 0.11), (0.585 * x, -0.04, 0.97), STAL2, bevel=0.03), f'hand_{s}')
    put(cone(f'larskydd_{s}', 0.11, 0.1, 0.24, (0.135 * x, -0.02, 0.76), STAL2, seg=16, scale=(1, 0.95, 1)), f'thigh_{s}')
    put(sphere(f'knaskal_{s}', 0.085, (0.15 * x, -0.09, 0.52), STAL, scale=(1, 0.8, 1), seg=16), f'shin_{s}')
    put(cone(f'benskydd_{s}', 0.078, 0.092, 0.3, (0.155 * x, -0.03, 0.3), STAL, rot=(4, 0, 0), seg=16), f'shin_{s}')
    put(box(f'stovel_{s}', (0.15, 0.27, 0.12), (0.16 * x, -0.07, 0.07), LADER, bevel=0.04), f'foot_{s}')
    put(box(f'stoveltop_{s}', (0.13, 0.12, 0.05), (0.16 * x, -0.18, 0.11), STAL2, bevel=0.02), f'foot_{s}')
# mantel: böljande tyg från axlarna
import bmesh as _bm
bm = _bm.new()
cols, rows = 10, 14
vs = []
for r in range(rows + 1):
    t = r / rows
    row = []
    for c in range(cols + 1):
        u = c / cols - 0.5
        w = 0.5 + t * 0.2
        x = u * w
        y = 0.17 + t * 0.12 + math.sin(u * 14 + t * 3) * 0.045 * (0.3 + t)
        z = 1.56 - t * 1.22
        row.append(bm.verts.new((x, y, z)))
    vs.append(row)
for r in range(rows):
    for c in range(cols):
        bm.faces.new((vs[r][c], vs[r][c + 1], vs[r + 1][c + 1], vs[r + 1][c]))
cape = put(_obj('mantel', bm, ROD2, solid=0.018, sub=1), 'chest')
# ---- rörelser (grader i benens lokala axlar: rx framåt, rz utåt åt vänster sida, ry vrid)
READY = {
    'hips.loc': (0, -0.04, 0), 'hips': (0, 8, 0),
    'thigh_l': (22, 0, 8), 'shin_l': (-30, 0, 0), 'foot_l': (8, 0, 0),
    'thigh_r': (-10, 0, -8), 'shin_r': (-20, 0, 0), 'foot_r': (10, 0, 0),
    'spine': (6, -4, 0), 'chest': (4, -6, 0), 'neck': (0, 0, 0), 'head': (-8, 6, 0),
    'shoulder_r': (0, 0, 0), 'upperarm_r': (35, 0, -12), 'forearm_r': (75, 0, 0), 'hand_r': (-15, 0, 0),
    'shoulder_l': (0, 0, 0), 'upperarm_l': (38, 0, 18), 'forearm_l': (62, 0, 0), 'hand_l': (0, 0, 0),
}
# ---- svärdet: överdimensionerat med glödande runor
sw = []
sw.append(outline('klinga', [(-0.07, 0), (0.07, 0), (0.07, 1.08), (0, 1.3), (-0.07, 1.08)], 0.03, (0, 0, 0), STAL, bevel=0.012))
sw.append(box('runa_f', (0.016, 0.034, 0.8), (0, 0, 0.5), RUNA, bevel=0.004))
sw.append(box('parer', (0.46, 0.07, 0.07), (0, 0, -0.03), GULD, bevel=0.02))
for x in (1, -1):
    sw.append(sphere('parerkula', 0.05, (0.24 * x, 0, -0.01), GULD))
sw.append(cone('grepp', 0.032, 0.03, 0.24, (0, 0, -0.18), LADER, seg=10))
sw.append(sphere('knapp', 0.05, (0, 0, -0.32), GULD))
sw.append(sphere('sten', 0.03, (0, -0.035, -0.32), RUNA, seg=10, rings=8))
sword = join('svard', sw)
pose(arm, READY)
hm = bone_mat(arm, 'hand_r'); grip = (bone_pos(arm, 'hand_r') + bone_pos(arm, 'hand_r', 'tail')) / 2
z = Vector((-0.28, -0.3, 1)).normalized(); fwd = Vector((0.35, -1, 0)); y = (fwd - z * fwd.dot(z)).normalized(); x = y.cross(z)
M = Matrix((x, y, z)).transposed().to_4x4(); M.translation = grip
sword.matrix_world = M
put(sword, 'hand_r')
# ---- skölden: drakskölds-form med guldkant och sol
sk = []
P = [(0, 0.34), (0.22, 0.28), (0.24, 0.05), (0.12, -0.24), (0, -0.36), (-0.12, -0.24), (-0.24, 0.05), (-0.22, 0.28)]
sk.append(outline('skold_kant', [(x * 1.08, z * 1.08) for x, z in P], 0.03, (0, 0.02, 0), GULD, bevel=0.01))
sk.append(outline('skold_yta', P, 0.05, (0, 0, 0), SKOLD, bevel=0.015))
sk.append(cone('skold_sol', 0.08, 0.08, 0.02, (0, -0.03, 0.04), GULD, rot=(90, 0, 0), seg=20))
for i in range(8):
    a = i * math.pi / 4
    sk.append(cone(f'skold_strale{i}', 0.022, 0, 0.07, (math.sin(a) * 0.11, -0.03, 0.04 + math.cos(a) * 0.11), GULD, rot=(90, 0, 0), seg=4))
shield = join('skold', sk)
fa = (bone_pos(arm, 'forearm_l') + bone_pos(arm, 'forearm_l', 'tail')) / 2
shield.location = fa + Vector((0.07, -0.1, 0.02)); shield.rotation_euler = (R(-8), 0, R(28))
put(shield, 'forearm_l')
pose(arm, {})

def k(**over):
    d = dict(READY)
    d.update({kk.replace('__', '.'): v for kk, v in over.items()})
    return d
action(arm, 'idle', {0: READY, 20: k(spine=(8, -4, 0), chest=(6, -6, 0), head=(-10, 6, 0), hips__loc=(0, -0.05, 0)), 40: READY})
action(arm, 'attack', {
    0: READY,
    9: k(spine=(2, -18, 0), chest=(-4, -26, 0), upperarm_r=(160, 0, -30), forearm_r=(50, 0, 0), hand_r=(20, 0, 0), head=(-6, 18, 0),
         thigh_l=(10, 0, 8), shin_l=(-18, 0, 0)),
    14: k(spine=(16, 18, 0), chest=(14, 28, 0), upperarm_r=(45, 0, 12), forearm_r=(15, 0, 0), hand_r=(-30, 0, 0), head=(-4, -12, 0),
          thigh_l=(40, 0, 8), shin_l=(-40, 0, 0), hips__loc=(0, -0.1, -0.12)),
    20: k(spine=(18, 26, 0), chest=(16, 34, 0), upperarm_r=(15, 0, 28), forearm_r=(20, 0, 0), hand_r=(-35, 0, 0), head=(-4, -16, 0),
          thigh_l=(42, 0, 8), shin_l=(-42, 0, 0), hips__loc=(0, -0.11, -0.14)),
    36: READY})
action(arm, 'hit', {
    0: READY,
    4: k(spine=(-14, 0, 0), chest=(-18, 0, 0), head=(-20, 0, 0), upperarm_r=(20, 0, -30), upperarm_l=(20, 0, 30), hips__loc=(0, -0.05, 0.1)),
    16: READY})
os.makedirs(os.path.dirname(os.path.abspath(UT)), exist_ok=True)
export(os.path.abspath(UT))
