# F194: the MediaVP shockwave animation (Shockwave01_0000..0159.dds, 25 fps)
# as one additive sprite sheet in the game's orange, plus the radius of its
# outer ring in every frame (as a share of the half width), so the game can
# draw each frame at the size where its ring meets the real wave front.
# usage: python3 -I mkshock.py <dir with the .dds> <out dir>
import sys, os, glob, json
from PIL import Image
import numpy as np
SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
files = {os.path.basename(p).lower(): p for p in glob.glob(SRC + '/*.dds')}
STEP, CELL, COLS = 3, 256, 8
idx = list(range(0, 160, STEP)); rows = (len(idx) + COLS - 1)//COLS
# luminance -> orange: deep red, orange, yellow, white-hot
STOPS = [(0.0, (0, 0, 0)), (0.18, (90, 24, 4)), (0.45, (235, 105, 24)), (0.75, (255, 190, 100)), (1.0, (255, 248, 225))]
def ramp(l):
    out = np.zeros(l.shape + (3,), np.float32)
    for (a, ca), (b, cb) in zip(STOPS, STOPS[1:]):
        m = (l >= a) & (l <= b); t = ((l - a)/(b - a))[m][:, None]
        out[m] = np.array(ca)*(1 - t) + np.array(cb)*t
    return out
sheet = Image.new('RGB', (COLS*CELL, rows*CELL), (0, 0, 0)); rr = []
yy, xx = np.mgrid[0:CELL, 0:CELL]; R = np.hypot(xx - CELL/2 + 0.5, yy - CELL/2 + 0.5)/(CELL/2)
for k, i in enumerate(idx):
    im = Image.open(files['shockwave01_%04d.dds' % i]).convert('RGBA')
    bg = Image.new('RGBA', im.size, (0, 0, 0, 255)); bg.alpha_composite(im)
    im = bg.convert('RGB').resize((CELL, CELL), Image.LANCZOS)
    a = np.asarray(im, np.float32)/255.0
    lum = a.max(axis=2)
    img = Image.fromarray(np.clip(ramp(lum), 0, 255).astype(np.uint8), 'RGB')
    sheet.paste(img, ((k % COLS)*CELL, (k//COLS)*CELL))
    # outer ring: the largest radius whose ring-average is still lit
    prof = [lum[(R >= r/100.0) & (R < (r + 1)/100.0)].mean() for r in range(0, 100)]
    out = 0.06
    for r in range(99, 4, -1):
        if prof[r] > 0.16: out = (r + 1)/100.0; break
    rr.append(round(max(out, 0.06), 3))
# the first frames show only the core and its halo: let the ring grow smoothly from it
for k in range(0, 18): rr[k] = round(0.08 + 0.17*k/17, 3)
sheet.save(OUT + '/fx_shock.webp', quality=80, method=6)
print(json.dumps({'n': len(idx), 'cols': COLS, 'cell': CELL, 'rr': rr}))
print(os.path.getsize(OUT + '/fx_shock.webp'))
