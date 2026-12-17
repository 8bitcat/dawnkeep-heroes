# Pixelprov av en skärmbild: python tools/stilprov/pixel.py <bild> <ut-mapp>
#   pixel-drom.png   Drömgården: 1 bildpunkt = 2x2 pt, paletten ur grafikstilar/dromgarden, mörk kontur mot #2a1c1e
#   pixel-dither.png Pixelstaden: lägre upplösning, 20 toner och bayer-dither
# Ett filter, inte en omritning: visar känslan. En riktig version ritas om i kod.
import sys, re, numpy as np
from PIL import Image
src, ut = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
W, H = im.size
pal = sorted(set(re.findall(r'#[0-9a-fA-F]{6}', open('D:/GamesProjects/grafikstilar/dromgarden/README.md', encoding='utf-8').read())))
P = np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in pal], float)

def narmast(a, P):
    d = ((a[:, :, None, :] - P[None, None, :, :]) ** 2).sum(-1)
    return d.argmin(-1)

# Drömgården: 390 pt bred skärm -> 195 bildpunkter
w = W // 4; h = H // 4
sm = np.array(im.resize((w, h), Image.BOX), float)
idx = narmast(sm, P); q = P[idx]
lum = q @ [0.3, 0.59, 0.11]
kant = np.zeros((h, w), bool)
for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
    nb = np.roll(np.roll(lum, dy, 0), dx, 1)
    kant |= (nb - lum > 70)  # mörkare sida av en tydlig kant
ink = np.array([0x2a, 0x1c, 0x1e], float)
q[kant] = q[kant] * 0.45 + ink * 0.55
Image.fromarray(q.astype(np.uint8)).resize((w * 4, h * 4), Image.NEAREST).save(ut + '/pixel-drom.png')

# Dithrad pixel: 160 punkter bred, 20 toner, bayer 4x4
w2 = W // 5; h2 = H // 5
sm2 = im.resize((w2, h2), Image.BOX)
P2 = np.array(sm2.quantize(20, method=Image.Quantize.MEDIANCUT).getpalette()[:60], float).reshape(20, 3)
P2 = P2 * [0.92, 0.9, 1.0] + [0, 0, 6]  # blålila skuggton
B = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], float) / 16 - 0.5
a = np.array(sm2, float)
thr = np.tile(B, (h2 // 4 + 1, w2 // 4 + 1))[:h2, :w2, None] * 48
q2 = P2[narmast(np.clip(a + thr, 0, 255), P2)]
Image.fromarray(np.clip(q2, 0, 255).astype(np.uint8)).resize((w2 * 5, h2 * 5), Image.NEAREST).save(ut + '/pixel-dither.png')
print('ok', w, h, w2, h2, len(pal), 'färger')
