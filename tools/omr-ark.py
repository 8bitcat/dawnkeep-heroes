# Kontaktkarta: python tools/omr-ark.py <ut.jpg> <bredd per bild> <namn-del> ...  (bilderna ur tools/out/omritning)
import sys, glob, os
from PIL import Image
ut, w, delar = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
fs = [f for d in delar for f in sorted(glob.glob(f'tools/out/omritning/{d}.png'))]
ims = [Image.open(f).convert('RGB') for f in fs]; ims = [i.resize((w, round(i.height * w / i.width)), Image.LANCZOS) for i in ims]
kol = min(len(ims), max(1, 2000 // w)); rader = [ims[i:i + kol] for i in range(0, len(ims), kol)]
H = sum(max(i.height for i in r) for r in rader); A = Image.new('RGB', (kol * w, H)); y = 0
for r in rader:
    for x, i in enumerate(r): A.paste(i, (x * w, y))
    y += max(i.height for i in r)
A.save(ut, quality=88); print(ut, [os.path.basename(f)[:-4] for f in fs])
