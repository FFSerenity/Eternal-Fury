# Mending the painted footings where they show round things (Nov 28, the person: "cut those bits out, repaint what shows as moss,
# put them back — no need to repaint the whole"). Each thing's foot (colourmap.py's near-black, grown a little) is the mask; a
# 512 px crop of the 4096 painting round it (3.25 m), doubled, is repainted inside the mask only by Qwen as an editor
# (workflow.edit_inpaint: the crop shown to it, its latent masked), then halved and laid back through the feathered mask.
#   python3 footpatch.py prep painting4096.png colourmap.png footprints.json outdir
#   python3 footpatch.py paste painting4096.png outdir resultsdir out.png
import sys, os, json, glob, math, numpy as np
from PIL import Image, ImageFilter
KEEP = ('gs_headstone', 'gs_celtic', 'gs_candlegrave', 'gs_angel', 'gs_sarcophagus', 'gs_shrine', 'gs_bench', 'gs_coffin', 'gs_banner',
        'gs_skullcandle', 'gs_lantern', 'stand_')
C = 512; S = 4096; K = S / 26
def footmask(cmap, grow=0.07, fe=0.05):
  M = np.asarray(Image.open(cmap).convert('RGB').resize((S, S), Image.NEAREST)).astype(int)
  m = Image.fromarray(((np.abs(M - np.array([24, 24, 28])).sum(2) < 12) * 255).astype(np.uint8))
  k = int(grow * K) * 2 + 1
  while k > 1: s = min(k, 31); m = m.filter(ImageFilter.MaxFilter(s)); k -= s - 1
  return m.filter(ImageFilter.GaussianBlur(fe * K))
if sys.argv[1] == 'prep':
  src, cmap, fpj, od = sys.argv[2:6]; os.makedirs(od, exist_ok=True)
  I = Image.open(src).convert('RGB'); m = footmask(cmap); d = json.load(open(fpj)); crops = []
  for p in d['props']:
    if not p['n'].startswith(KEEP) or p['n'].endswith('_flame'): continue
    cx, cy = (p['x'] - 7) * K, (p['z'] - 7) * K; x0 = int(min(max(cx - C / 2, 0), S - C)); y0 = int(min(max(cy - C / 2, 0), S - C))
    if any(abs(x0 - a) < C * 0.3 and abs(y0 - b) < C * 0.3 for a, b, _ in crops): continue  # (one crop already covers it)
    crops.append((x0, y0, p['n']))
  for i, (x0, y0, n) in enumerate(crops):
    rgb = I.crop((x0, y0, x0 + C, y0 + C)).resize((C * 2, C * 2), Image.LANCZOS); mk = m.crop((x0, y0, x0 + C, y0 + C)).resize((C * 2, C * 2), Image.BILINEAR)
    a = Image.fromarray(255 - (np.asarray(mk) > 40).astype(np.uint8) * 255)  # (LoadImage's mask is 1 − alpha: the hole transparent)
    rgba = rgb.copy(); rgba.putalpha(a); rgba.save(f'{od}/gt_fp_{i:02d}.png')
  json.dump(crops, open(f'{od}/crops.json', 'w')); print(len(crops), 'crops')
else:
  src, od, rd, out = sys.argv[2:6]; I = np.asarray(Image.open(src).convert('RGB'), np.float32).copy(); crops = json.load(open(f'{od}/crops.json'))
  cmap = sys.argv[6]; m = np.asarray(footmask(cmap), np.float32) / 255
  for i, (x0, y0, n) in enumerate(crops):
    f = sorted(glob.glob(f'{rd}/fp_{i:02d}_*.png'))
    if not f: print('missing', i); continue
    t = np.asarray(Image.open(f[0]).convert('RGB').resize((C, C), Image.LANCZOS), np.float32)
    w = m[y0:y0 + C, x0:x0 + C, None]; I[y0:y0 + C, x0:x0 + C] = I[y0:y0 + C, x0:x0 + C] * (1 - w) + t * w
  Image.fromarray(np.clip(I, 0, 255).astype(np.uint8)).save(out); print(out)
