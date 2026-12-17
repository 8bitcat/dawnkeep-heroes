# Ark över animehjältarna: python tools/stilprov/hjaltar_ark.py [vy] → shots/hjaltar/ark-<vy>.jpg
import sys
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, 'tools/blender')
from hjaltar_data import HJALTAR, ORDNING
vy = sys.argv[1] if len(sys.argv) > 1 else 'fram'
ims = [Image.open(f'shots/hjaltar/{n}-{vy}.png').convert('RGB') for n in ORDNING]
w, h = ims[0].size
w2, h2 = w // 2, h // 2
o = Image.new('RGB', (w2 * 4, h2 * 2), '#1c1430')
d = ImageDraw.Draw(o)
f = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 22)
f2 = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 16)
for i, (n, im) in enumerate(zip(ORDNING, ims)):
    x, y = (i % 4) * w2, (i // 4) * h2
    o.paste(im.resize((w2, h2), Image.LANCZOS), (x, y))
    d.text((x + 10, y + 8), n.capitalize(), font=f, fill='#f6d050')
    d.text((x + 10, y + 34), HJALTAR[n]['klass'], font=f2, fill='#fff8ec')
o.save(f'shots/hjaltar/ark-{vy}.jpg', quality=90)
print(o.size)
