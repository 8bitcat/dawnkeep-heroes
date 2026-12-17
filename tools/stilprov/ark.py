# Sätter ihop granska.mjs-bilderna till ett ark: python tools/stilprov/ark.py rowan toon
import sys
from PIL import Image, ImageDraw, ImageFont
m, stil = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'toon'
N = ['fram', 'bak', 'sida', 'ansikte', 'hugg1', 'hugg2', 'hugg3', 'traff']
ims = [Image.open(f'shots/modell/{m}-{stil}-{n}.png').convert('RGB') for n in N]
w, h = ims[0].size; w2, h2 = w // 2, h // 2
o = Image.new('RGB', (w2 * 4, h2 * 2), '#1c1430'); d = ImageDraw.Draw(o)
f = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 20)
for i, (n, im) in enumerate(zip(N, ims)):
    x, y = (i % 4) * w2, (i // 4) * h2
    o.paste(im.resize((w2, h2), Image.LANCZOS), (x, y)); d.text((x + 8, y + 6), n, font=f, fill='#f6d050')
o.save(f'shots/modell/{m}-{stil}-ark.jpg', quality=88); print(o.size)
