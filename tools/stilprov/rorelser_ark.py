import sys, json
from PIL import Image, ImageDraw, ImageFont
L = json.load(open(sys.argv[1]))
ims = [Image.open(f).convert('RGB') for f in L['files']]
w, h = ims[0].size; n = L['n']; rows = len(L['anims'])
o = Image.new('RGB', (w * n, h * rows), '#1c1430'); d = ImageDraw.Draw(o)
f = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 16)
for i, im in enumerate(ims):
    x, y = (i % n) * w, (i // n) * h
    o.paste(im, (x, y))
    if i % n == 0: d.text((x + 6, y + 4), L['anims'][i // n], font=f, fill='#f6d050')
o.save(L['ut'], quality=85); print(L['ut'], o.size)
