# Path tiles from a Meshy relief (Nov 28): GPT painted six square stone path tiles from above (one sheet); Meshy's Relief made a relief
# of the sheet and its download carries the depth map it raised. Here each tile becomes a 1 m height-field grid, its colour the painting
# itself, so every stone's paint sits on its own bump. The grids go to tools/relief-tiles.mjs to be simplified and written as GLBs.
# Meshy guesses height from brightness, and the painting lights each stone's rim: its stones came out dished, the rims high, the
# middles ~15% of their height lower (85% of them). So only the stones' outlines and fine detail are taken from it: each stone (above
# the joints, not green) gets a shape of our own — a rounded edge BEV wide up to its top (its own height in Meshy's map, kept within
# 0.7–1.1 H), a crown CROWN higher in its middle — and Meshy's fine detail (cracks and pits: what a 2.5 px blur takes out; downward
# fully, upward a quarter) is laid back on. The joints and the grass — the painted tufts Meshy raised as lumps — lie flat at the ground.
# The colour moved toward the camp's painted ground (gains measured in the game against its painted path: GAIN for the stones, GGAIN
# for the moss and grass). python3 tools/ground/relief_tiles.py sheet.png depth.png outdir [N] [H]
import sys, os, json, numpy as np
from PIL import Image
from scipy import ndimage
sheet, depth, out = sys.argv[1:4]; N = int(sys.argv[4]) if len(sys.argv) > 4 else 192; H = float(sys.argv[5]) if len(sys.argv) > 5 else 0.05
E = os.environ; BEV = float(E.get('BEV', 0.016)); CROWN = float(E.get('CROWN', 0.004))
GAIN = np.array([float(v) for v in E.get('GAIN', '1.30,1.37,1.26').split(',')]); GGAIN = np.array([float(v) for v in E.get('GGAIN', '1.12,1.15,1.1').split(',')])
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
# the painting brought onto the depth map's pixels: green (moss, grass) by its colour
Yd, Xd = np.mgrid[0:D.shape[0], 0:D.shape[1]]; Ys, Xs = (Yd - cy) / sy, (Xd - cx) / sx
Ad = np.stack([ndimage.map_coordinates(A[..., c], [Ys, Xs], order=1, mode='nearest') for c in range(3)], -1)
green = (Ad[..., 2] < Ad[..., 1] * 0.7) & (Ad[..., 1] > Ad[..., 0] * 0.85) & (Ad.max(-1) - Ad.min(-1) > 20)  # (olive: the painted grass is R≈G, B low)
green = ndimage.binary_opening(green, iterations=1)
stone = (D > dj + float(E.get('CUT', 0.45)) * (ds - dj)) & ~ndimage.binary_dilation(green, iterations=2)
stone = ndimage.binary_fill_holes(ndimage.binary_opening(stone, iterations=2)); lab, n = ndimage.label(stone)  # (moss specks inside a stone stay stone)
pxm = (bd[0][2] - bd[0][0]) / 1.0  # depth px to a metre (a tile is a metre)
dist = ndimage.distance_transform_edt(stone)
area = ndimage.sum(stone, lab, range(1, n + 1)); q = ndimage.labeled_comprehension(D, lab, range(1, n + 1), lambda v: np.percentile(v, 70), float, 0)
dmax = ndimage.maximum(dist, lab, range(1, n + 1))
top = np.clip(H * (q - dj) / (ds - dj), 0.7 * H, 1.1 * H); top[area < 60] *= 0.6  # (little pebbles sit lower)
T = np.zeros_like(D); M = np.ones_like(D); T[stone] = top[lab[stone] - 1]; M[stone] = np.maximum(dmax[lab[stone] - 1], 1)
k = np.clip(dist / (BEV * pxm), 0, 1); edge = np.sqrt(1 - (1 - k) ** 2)  # a quarter-round edge
crown = CROWN * np.clip(dist / M, 0, 1) ** 0.8
hp = (D - ndimage.gaussian_filter(D, 2.5)) * H / (ds - dj); hp = np.minimum(hp, 0) + 0.25 * np.maximum(hp, 0)
h = np.where(stone, T * edge + crown + hp * np.clip(dist / 3, 0, 1), 0.0)
h = np.maximum(ndimage.gaussian_filter(h, 0.7), 0) + 0.002  # (joints a hair above the ground)
h[D < 0.02] = -0.01  # (off the tile: a little under the ground)
meta = { 'sx': sx, 'cx': cx, 'sy': sy, 'cy': cy, 'joint': dj, 'top': ds, 'stones': int(n), 'tiles': [] }
for t, (x0, y0, x1, y1) in enumerate(bi):
  m = 0.012 * (x1 - x0)  # a little past the painted edge
  gx = np.linspace(x0 - m, x1 + m, N + 1); gy = np.linspace(y0 - m, y1 + m, N + 1); X, Y = np.meshgrid(gx, gy)
  hh = ndimage.map_coordinates(h, [Y * sy + cy, X * sx + cx], order=1, mode='constant', cval=-0.01)
  # 1 m square, centred: sheet x -> +x, sheet y (down the picture) -> +z
  px = (X - (x0 + x1) / 2) / (x1 - x0); pz = (Y - (y0 + y1) / 2) / (y1 - y0)
  u = (X - (x0 - m)) / (x1 - x0 + 2 * m); v = (Y - (y0 - m)) / (y1 - y0 + 2 * m)
  c0, r0, c1, r1 = int(round(x0 - m)), int(round(y0 - m)), int(round(x1 + m)), int(round(y1 + m))
  crop = A[r0:r1, c0:c1].copy()
  # (the sheet's white round the tile would paint the rim: each white pixel takes its nearest painted one's colour, darker)
  off = ndimage.binary_dilation(crop.min(axis=2) > 225, iterations=2); _, (iy, ix) = ndimage.distance_transform_edt(off, return_indices=True)
  crop[off] = crop[iy[off], ix[off]] * 0.55
  YY, XX = np.mgrid[r0:r1, c0:c1]; sb = ndimage.map_coordinates(stone.astype(float), [YY * sy + cy, XX * sx + cx], order=1) > 0.5
  # the light painted in taken out of the stones (the person: GPT's shadows are deep, and a tile turned round shows them pointing
  # another way): each stone's rim — lit on one side, shadowed on the other — takes the colour from just inside it, and the broad
  # light across its face is evened out (its brightness divided by a blur of it, within the stone); the relief's own shape is lit
  # in the game instead. RIM: the rim's width, SOFT: the blur (sheet px). (DELIGHT=0: as painted.)
  if E.get('DELIGHT', '1') != '0':
    RIM, SOFT = float(E.get('RIM', 10)), float(E.get('SOFT', 14)); dist_s = ndimage.distance_transform_edt(sb); core = dist_s >= RIM
    _, (iy, ix) = ndimage.distance_transform_edt(~core, return_indices=True); rim = sb & ~core; ext = crop[iy, ix]
    wc = ndimage.gaussian_filter(core.astype(float), RIM * 0.6)[..., None]; blur = np.stack([ndimage.gaussian_filter(crop[..., c] * core, RIM * 0.6) for c in range(3)], -1) / np.maximum(wc, 1e-3)
    crop[rim] = (0.5 * ext + 0.5 * blur)[rim]  # (the nearest inside colour alone drew streaks out to the edge: half of it blurred)
    L = crop @ np.array([0.3, 0.59, 0.11]); w = ndimage.gaussian_filter(sb.astype(float), SOFT); Lb = ndimage.gaussian_filter(L * sb, SOFT) / np.maximum(w, 1e-3)
    lab_s, ns = ndimage.label(sb); mL = np.array(ndimage.mean(L, lab_s, range(1, ns + 1))); Lm = np.where(sb, mL[np.maximum(lab_s, 1) - 1], 1)
    crop[sb] *= np.clip(Lm / np.maximum(Lb, 1), 0.7, 1.45)[sb][:, None]
    # and an edge darkened all the way round instead (no side lit: it reads the same turned any way), so the stones keep their outline
    AO = float(E.get('AO', 0.7)); k = np.clip(dist_s / (RIM * 1.3), 0, 1); crop[sb] *= (AO + (1 - AO) * k * k * (3 - 2 * k))[sb][:, None]
  # the colour toward the camp's: the stones by GAIN, the rest (moss, grass, joints) by GGAIN
  st = ndimage.gaussian_filter(sb.astype(float), 1.5)[..., None]; crop = crop * (st * GAIN + (1 - st) * GGAIN)
  Image.fromarray(crop.clip(0, 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS).save(f'{out}/tile{t + 1}.png')
  pos = np.stack([px, hh, pz], -1).astype(np.float32).reshape(-1, 3); uv = np.stack([u, v], -1).astype(np.float32).reshape(-1, 2)
  pos.tofile(f'{out}/tile{t + 1}.pos'); uv.tofile(f'{out}/tile{t + 1}.uv'); meta['tiles'].append({ 'n': N, 'box': [x0, y0, x1, y1] })
json.dump(meta, open(f'{out}/meta.json', 'w'), indent=1); print(json.dumps({k: v for k, v in meta.items() if k != 'tiles'}))
# a check picture: the stones found (white), the green left flat (green), the heights
Image.fromarray(np.dstack([stone * 255, np.maximum(stone * 255, green * 200), stone * 255]).astype(np.uint8)).resize((1256, 840)).save(f'{out}/_stones.png')
Image.fromarray((np.clip(h / (1.2 * H), 0, 1) * 255).astype(np.uint8)).resize((1256, 840)).save(f'{out}/_height.png')
