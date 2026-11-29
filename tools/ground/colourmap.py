# The repaint's layout as a plain colour code (Nov 28, the person: "white ground and strongly contrasting flat colours for what
# goes where" — the earlier maps' dark slate and light brown were too close to the earth and moss, and Qwen dropped them):
# white bare earth, green moss and grass, blue the stone path, red where a thing stands (its own foot, footprints.py), yellow the
# thick moss and weeds hugging each foot, magenta a grave's heaped soil, orange the roots round each tree's foot.
# python3 colourmap.py flatlayout.png footprints.json out.png  (flatlayout: layoutmap.py's grey / brown / green map)
import sys, json, numpy as np
from PIL import Image, ImageFilter
from layoutmap2 import masks
src, fpj, out = sys.argv[1:4]; PAL = sys.argv[4] if len(sys.argv) > 4 else 'loud'; GRV = sys.argv[5] if len(sys.argv) > 5 else 'bed'
m = np.asarray(Image.open(src).convert('RGB'), np.float32); S = m.shape[0]
C = {'earth': (255, 255, 255), 'moss': (0, 170, 0), 'path': (30, 90, 255), 'foot': (230, 0, 0), 'ring': (255, 215, 0), 'grave': (230, 0, 230), 'roots': (255, 120, 0)}
# ('loud' came back with its magenta and red kept as paint — Qwen copies a colour no ground has; 'earthy': each thing a colour it
# could be, still far apart: near-black footings, bright yellow-green fresh moss round them, dark red-brown grave soil, tan roots)
if PAL == 'earthy': C = {'earth': (112, 76, 50), 'moss': (66, 116, 48), 'path': (168, 168, 178), 'foot': (24, 24, 28), 'ring': (150, 178, 40), 'grave': (62, 34, 24), 'roots': (170, 118, 66)}
# the flat map's three colours by nearest: path (158,158,168), earth (96,66,46), moss (72,112,52)
ref = np.array([[158, 158, 168], [96, 66, 46], [72, 112, 52]], np.float32)
k = np.argmin(((m[..., None, :] - ref) ** 2).sum(-1), -1)
outa = np.zeros((S, S, 3), np.float32); outa[k == 0] = C['path']; outa[k == 1] = C['earth']; outa[k == 2] = C['moss']
RING = float(sys.argv[6]) if len(sys.argv) > 6 else 0.3
d = json.load(open(fpj)); foot, treef, mm, sm, mesh = masks(d, S, GRV != 'none', ring=RING, meshy=True)
K = S / 26; roots = treef.filter(ImageFilter.MaxFilter(int(0.35 * K) * 2 + 1))
def put(mask, col, thr=128):
  a = np.asarray(mask) >= thr; outa[a] = col
# ('mound', the person, Nov 28: the dark beds were too much — a low heap like the GPT reference: a rounded oblong a little lighter
# than the earth, not a dark rectangle)
if GRV == 'mound':
  C['grave'] = (150, 104, 66); a = np.asarray(sm.filter(ImageFilter.GaussianBlur(S / 26 * 0.18)), np.float32); sm = Image.fromarray(((a > 150) * 255).astype(np.uint8))
put(mm, C['ring']); put(roots, C['roots']); put(sm, C['grave']); put(foot, C['foot']); put(treef, C['foot']); put(mesh, C['ring'])
Image.fromarray(outa.astype(np.uint8)).save(out); print(out, S)
