# Ark med alla uttryck: python tools/blender/ansikten_ark.py [namn ...] → shots/ansikten/uttryck.jpg
import os, sys
from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(__file__); J = os.path.join(H, 'ansikten', 'jpg')
UT = os.path.join(H, '..', '..', 'shots', 'ansikten'); os.makedirs(UT, exist_ok=True)
NAMN = {'neutral': 'Vanlig', 'blunk': 'Blinkar', 'arg': 'Arg', 'skrik': 'Skriker', 'glad': 'Glad', 'seger': 'Seger', 'ont': 'Ont', 'fokus': 'Fokus', 'dod': 'Död'}
U = ['neutral', 'blunk', 'arg', 'skrik', 'glad', 'seger', 'ont', 'fokus', 'dod']
figs = sys.argv[1:] or ['rowan', 'mira', 'pell', 'kit', 'fenna', 'bodo', 'aurelia', 'brann', 'tornling']
cw, ch = 230, 190
try: f = ImageFont.truetype('arial.ttf', 18)
except Exception: f = None
ark = Image.new('RGB', (110 + cw * len(U), 30 + ch * len(figs)), '#1c1430'); d = ImageDraw.Draw(ark)
for i, u in enumerate(U): d.text((110 + i * cw + 8, 6), NAMN[u], fill='#fff8ec', font=f)
for r, n in enumerate(figs):
    d.text((8, 30 + r * ch + ch // 2 - 10), n.capitalize(), fill='#fff8ec', font=f)
    for i, u in enumerate(U):
        p = os.path.join(J, f'{n}-{u}.jpg')
        if not os.path.exists(p): continue
        im = Image.open(p); w = im.width
        im = im.crop((int(0.1 * w), int(0.33 * w), int(0.9 * w), int(0.99 * w))).resize((cw - 6, ch - 6))
        ark.paste(im, (110 + i * cw + 3, 30 + r * ch + 3))
ut = os.path.join(UT, 'uttryck.jpg'); ark.save(ut, quality=88); print(ut, ark.size)
