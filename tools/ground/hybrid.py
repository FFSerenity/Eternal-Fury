# The joins only (Nov 28): the painting the person likes everywhere, and from a new painting made on the same layout (its colour
# graded to the old one's by classgrade.py) only what the things standing on it need — each foot, the moss crowding round it, the
# graves, the roots — a little grown and feathered, so the old ground runs right up to the new joins.
# python3 hybrid.py old.jpg new_graded.png colourmap.png out.png [grow_m=0.25] [feather_m=0.15]
import sys, numpy as np
from PIL import Image, ImageFilter
old, new, cmap, out = sys.argv[1:5]; import os; NOGRAVE = os.environ.get('NOGRAVE') == '1'; GROW = float(sys.argv[5]) if len(sys.argv) > 5 else 0.25; FE = float(sys.argv[6]) if len(sys.argv) > 6 else 0.15
O = Image.open(old).convert('RGB'); S = O.width; K = S / 26
N = Image.open(new).convert('RGB').resize((S, S), Image.LANCZOS)
M = np.asarray(Image.open(cmap).convert('RGB').resize((S, S), Image.NEAREST)).astype(int)
C = [(24, 24, 28), (150, 178, 40), (62, 34, 24), (170, 118, 66)]  # foot, ring, grave, roots (colourmap.py 'earthy')
m = np.zeros(M.shape[:2], bool)
for c in C:
  if NOGRAVE and c == C[2]: continue  # (the graves left out: the old ground there)
  m |= np.abs(M - np.array(c)).sum(2) < 12
mi = Image.fromarray((m * 255).astype(np.uint8))
k = int(GROW * K) * 2 + 1
while k > 1: s = min(k, 31); mi = mi.filter(ImageFilter.MaxFilter(s)); k -= s - 1
if NOGRAVE:  # (and the grown mask kept off them too)
  g = Image.fromarray(((np.abs(M - np.array(C[2])).sum(2) < 12) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(int(0.05 * K) * 2 + 1))
  mi = Image.fromarray(np.minimum(np.asarray(mi), 255 - np.asarray(g)))
mi = mi.filter(ImageFilter.GaussianBlur(FE * K))
H = Image.composite(N, O, mi)
# the moss crowding round each foot came out brighter and yellower than the camp's own (the person's Meshy trees stood in a
# bright ring): a little less saturated and darker there
r = (np.abs(M - np.array(C[1])).sum(2) < 12); rm = np.asarray(Image.fromarray((r * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(FE * K)), np.float32)[..., None] / 255
a = np.asarray(H, np.float32); l = (a @ np.array([0.3, 0.59, 0.11], np.float32))[..., None]; t = (l + (a - l) * 0.78) * 0.9
Image.fromarray(np.clip(a * (1 - rm) + t * rm, 0, 255).astype(np.uint8)).save(out); print(out)
