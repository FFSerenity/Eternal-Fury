# The layout map for the repaint that paints the joins itself (Nov 28, the person: no separate patches under things — Comfy paints
# the ground they stand in). layoutmap.py's flat colours (path grey, earth brown, moss green) plus, from footprints.py, where every
# thing touches the ground (each model's own foot, not its bounds — a lantern's post, not its arm; a gate's pillars, not its arch):
# dark slate there, a ragged ring of moss round it, a broader mossy patch round each tree, and the loose soil of a grave in front
# of each gravestone (toward +z, the side the camera sees).
# python3 layoutmap2.py base.png footprints.json out.png [graves=1]
import sys, json, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
X0, Z0, SPAN = 7, 7, 26
SLATE, MOSS, SOIL = (44, 44, 50), (72, 112, 52), (150, 104, 64)
skip = lambda n: n.endswith('_flame') or n.startswith(('gs_bone', 'gs_ribcage', 'path_', 'bone_', 'skull', 'pumpkin', 'candle_'))
tree = lambda n: n.startswith(('gs_deadtree', 'tree_', 'Tree_', 'Bush'))
grave = lambda n: n.startswith(('gs_headstone', 'gs_celtic', 'gs_candlegrave'))
def hull(pts):
  pts = sorted(set(map(tuple, pts)))
  if len(pts) < 3: return pts
  cr = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); lo, up = [], []
  for q in pts:
    while len(lo) >= 2 and cr(lo[-2], lo[-1], q) <= 0: lo.pop()
    lo.append(q)
  for q in reversed(pts):
    while len(up) >= 2 and cr(up[-2], up[-1], q) <= 0: up.pop()
    up.append(q)
  return lo[:-1] + up[:-1]
def masks(d, S, graves=True, ring=0.2, meshy=False):
  """(foot, tree foot, ragged moss, ragged grave soil) as L images S×S over world 7..33"""
  K = S / SPAN; P = lambda x, z: ((x - X0) * K, (z - Z0) * K)
  def world(p, lx, lz):
    c, s = math.cos(p['r']), math.sin(p['r']); wx, wz = lx * p['sx'], lz * p['sz']; return p['x'] + wx * c + wz * s, p['z'] - wx * s + wz * c
  L = lambda: Image.new('L', (S, S))
  foot, treef, soil, mesh = L(), L(), L(), L(); df, dt, ds, dm = ImageDraw.Draw(foot), ImageDraw.Draw(treef), ImageDraw.Draw(soil), ImageDraw.Draw(mesh)
  for p in d['props']:
    n = p['n']
    if skip(n): continue
    x0, z0, x1, z1 = p['box']; polys = d['feet'].get(n) or [[[x0, z0], [x1, z0], [x1, z1], [x0, z1]]]
    # (the person's Meshy trees stand on their own modelled roots and moss: under them only moss, no painted roots — mesh)
    dr = (dm if n in ('gs_deadtree2', 'gs_deadtree3') else dt) if tree(n) else df
    if tree(n) or n in ('gs_gate', 'gs_fence', 'gs_crypt'):  # (several feet, or spreading roots: as they are)
      for q in polys: dr.polygon([P(*world(p, lx, lz)) for lx, lz in q], fill=255)
    else: dr.polygon([P(*world(p, lx, lz)) for lx, lz in hull([v for q in polys for v in q])], fill=255)  # (one foot: its outline
      # filled — the shrine and the angel have no bottoms, their hidden faces cut away, so their slices are rings, even open ones)
    if grave(n) and graves:  # the grave in front of its stone: 0.9 × 1.3 m, its head 0.15 m before the stone's front
      f = z1 + 0.15 / p['sz']; q = [P(*world(p, lx / p['sx'], f + lz / p['sz'])) for lx, lz in [(-0.45, 0), (0.45, 0), (0.45, 1.3), (-0.45, 1.3)]]
      ds.polygon(q, fill=255)
  def grow(m, r): k = int(r) * 2 + 1; return m.filter(ImageFilter.MaxFilter(min(k, 61))) if k > 1 else m
  def close(m, r): k = int(r) * 2 + 1; return m.filter(ImageFilter.MaxFilter(k)).filter(ImageFilter.MinFilter(k))
  foot = close(foot, 0.03 * K); treef = close(treef, 0.05 * K); mesh = close(mesh, 0.05 * K)
  # ragged edges, not ruled ones: each mask blurred, a low noise added (features ~0.4 m), cut at the middle again, softened a little
  rng = np.random.default_rng(5)
  def noise(cell):
    n = rng.random((S // cell + 2, S // cell + 2)).astype(np.float32)
    return np.asarray(Image.fromarray((n * 255).astype(np.uint8)).resize((S + 2 * cell, S + 2 * cell), Image.BICUBIC), np.float32)[cell:cell + S, cell:cell + S] / 255
  N = noise(int(0.4 * K)) * 0.65 + noise(int(0.15 * K)) * 0.35
  def ragged(m, blur, amp):
    a = np.asarray(m.filter(ImageFilter.GaussianBlur(blur)), np.float32) / 255; a = np.clip((a + (N - 0.5) * amp - 0.5) * 4 + 0.5, 0, 1)
    return Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5))
  moss = Image.fromarray(np.maximum.reduce([np.asarray(grow(foot, ring * K)), np.asarray(grow(grow(treef, 0.3 * K), 0.25 * K)), np.asarray(grow(mesh, 0.25 * K))]))
  if meshy: return foot, treef, ragged(moss, 0.12 * K, 0.9), ragged(soil, 0.1 * K, 0.7), mesh
  return foot, Image.fromarray(np.maximum(np.asarray(treef), np.asarray(mesh))), ragged(moss, 0.12 * K, 0.9), ragged(soil, 0.1 * K, 0.7)
if __name__ == '__main__':
  base, fpj, out = sys.argv[1:4]; GRAVES = len(sys.argv) < 5 or sys.argv[4] != '0'
  im = Image.open(base).convert('RGB'); S = im.width; d = json.load(open(fpj))
  foot, treef, moss, soil = masks(d, S, GRAVES)
  im = Image.composite(Image.new('RGB', im.size, MOSS), im, moss)
  im = Image.composite(Image.new('RGB', im.size, SOIL), im, soil)
  im = Image.composite(Image.new('RGB', im.size, SLATE), im, Image.fromarray(np.maximum(np.asarray(foot), np.asarray(treef))).filter(ImageFilter.GaussianBlur(1)))
  im.save(out); print(out, im.size)
