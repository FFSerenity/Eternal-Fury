# Path tiles from a Meshy relief (Nov 28): GPT painted six square stone path tiles from above (one sheet); Meshy's Relief made a relief
# of the sheet and its download carries the depth map it raised. Here each tile becomes a 1 m height-field grid: the depth map gives
# the heights (joints at the ground, stone tops H up, the tile's rim dropping below it), the painting the colour — the same picture,
# so every stone's paint sits on its own bump. The grids go to tools/relief-tiles.mjs to be simplified and written as GLBs.
# python3 tools/ground/relief_tiles.py sheet.png depth.png outdir [N=grid cells a side] [H=stone height m]
import sys, json, numpy as np
from PIL import Image
from scipy import ndimage
sheet, depth, out = sys.argv[1:4]; N = int(sys.argv[4]) if len(sys.argv) > 4 else 192; H = float(sys.argv[5]) if len(sys.argv) > 5 else 0.06
im = Image.open(sheet).convert('RGB'); A = np.asarray(im).astype(float); D = np.asarray(Image.open(depth)).astype(float) / 65535
def boxes(mask, minpx):
  lab, n = ndimage.label(ndimage.binary_opening(mask, iterations=3)); sl = ndimage.find_objects(lab)
  bb = [(s[1].start, s[0].start, s[1].stop, s[0].stop) for i, s in enumerate(sl) if (lab[s] == i + 1).sum() > minpx]
  bb.sort(key=lambda b: (round(b[1] / (mask.shape[0] / 3)), b[0])); return bb
bi, bd = boxes(A.min(axis=2) < 235, 20000), boxes(D > 0.02, 50000); assert len(bi) == len(bd) == 6, (bi, bd)
# the depth map is the sheet scaled and shifted a little: fitted from the tiles' corners (sheet px -> depth px)
P = np.array([[b[0], b[1]] for b in bi] + [[b[2], b[3]] for b in bi], float); Q = np.array([[b[0], b[1]] for b in bd] + [[b[2], b[3]] for b in bd], float)
sx, cx = np.polyfit(P[:, 0], Q[:, 0], 1); sy, cy = np.polyfit(P[:, 1], Q[:, 1], 1)
inside = D[D > 0.02]; dj, ds = np.percentile(inside, 12), np.percentile(inside, 92)  # (the joints' level, the stone tops')
meta = { 'sx': sx, 'cx': cx, 'sy': sy, 'cy': cy, 'joint': dj, 'top': ds, 'tiles': [] }
for t, (x0, y0, x1, y1) in enumerate(bi):
  m = 0.012 * (x1 - x0)  # a little past the painted edge, where the rim falls away
  gx = np.linspace(x0 - m, x1 + m, N + 1); gy = np.linspace(y0 - m, y1 + m, N + 1); X, Y = np.meshgrid(gx, gy)
  d = ndimage.map_coordinates(D, [Y * sy + cy, X * sx + cx], order=1, mode='constant')
  h = H * (d - dj) / (ds - dj); h = np.where(d < 0.02, -0.03, np.maximum(h, 0.004))  # (joints a hair above the ground; off the tile: under it)
  # 1 m square, centred: sheet x -> +x, sheet y (down the picture) -> +z (toward the camera's foot of the screen, as seen from above)
  px = (X - (x0 + x1) / 2) / (x1 - x0); pz = (Y - (y0 + y1) / 2) / (y1 - y0)
  u = (X - (x0 - m)) / (x1 - x0 + 2 * m); v = (Y - (y0 - m)) / (y1 - y0 + 2 * m)
  crop = np.asarray(im.crop((int(round(x0 - m)), int(round(y0 - m)), int(round(x1 + m)), int(round(y1 + m))))).astype(float)
  # (the sheet's white round the tile would paint the rim's falling sides: each white pixel takes its nearest painted one's colour, darker)
  off = ndimage.binary_dilation(crop.min(axis=2) > 225, iterations=2); _, (iy, ix) = ndimage.distance_transform_edt(off, return_indices=True)
  crop[off] = crop[iy[off], ix[off]] * 0.55
  Image.fromarray(crop.clip(0, 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS).save(f'{out}/tile{t + 1}.png')
  pos = np.stack([px, h, pz], -1).astype(np.float32).reshape(-1, 3); uv = np.stack([u, v], -1).astype(np.float32).reshape(-1, 2)
  pos.tofile(f'{out}/tile{t + 1}.pos'); uv.tofile(f'{out}/tile{t + 1}.uv'); meta['tiles'].append({ 'n': N, 'box': [x0, y0, x1, y1] })
json.dump(meta, open(f'{out}/meta.json', 'w'), indent=1); print(json.dumps({k: v for k, v in meta.items() if k != 'tiles'}))
