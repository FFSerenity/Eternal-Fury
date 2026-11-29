# Bring a new painting to the colours of the one the person likes (Nov 28): both follow the same layout, so each kind of ground —
# path, earth, moss — is matched on its own (mean and spread in Lab) to the same kind in the reference, the kinds' masks softened
# so the corrections blend where they meet; what the reference hasn't got (footings, graves, roots, the moss rings) takes the
# correction of its nearest kind (stone → path, grave and roots → earth, ring → moss).
# python3 classgrade.py new.png reference.jpg colourmap.png out.png [strength=1]
import sys, numpy as np, cv2
from PIL import Image, ImageFilter
new, ref, cmap, out = sys.argv[1:5]; K = float(sys.argv[5]) if len(sys.argv) > 5 else 1.0
A = np.asarray(Image.open(new).convert('RGB')); S = A.shape[0]
R = np.asarray(Image.open(ref).convert('RGB').resize((S, S), Image.LANCZOS))
M = np.asarray(Image.open(cmap).convert('RGB').resize((S, S), Image.NEAREST)).astype(int)
lab = lambda a: cv2.cvtColor(a, cv2.COLOR_RGB2LAB).astype(np.float32)
La, Lr = lab(A), lab(R)
# the earthy colour code (colourmap.py): earth, moss, path, foot, ring, grave, roots
C = {'earth': (112, 76, 50), 'moss': (66, 116, 48), 'path': (168, 168, 178), 'foot': (24, 24, 28), 'ring': (150, 178, 40), 'grave': (62, 34, 24), 'roots': (170, 118, 66)}
cls = {k: (np.abs(M - np.array(v)).sum(2) < 12) for k, v in C.items()}
take = {'earth': 'earth', 'moss': 'moss', 'path': 'path', 'foot': 'path', 'ring': 'moss', 'grave': 'earth', 'roots': 'earth'}
fix = {}
for k in ('earth', 'moss', 'path'):
  m = cls[k]; a, r = La[m], Lr[m]; fix[k] = (a.mean(0), a.std(0) + 1e-3, r.mean(0), r.std(0))
acc = np.zeros_like(La); wsum = np.zeros(La.shape[:2] + (1,), np.float32)
for k, src in take.items():
  w = np.asarray(Image.fromarray((cls[k] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(S / 256)), np.float32)[..., None] / 255
  am, asd, rm, rsd = fix[src]; acc += ((La - am) / asd * rsd + rm) * w; wsum += w
G = acc / np.maximum(wsum, 1e-4); G = np.where(wsum > 1e-3, G, La); G = La + (G - La) * K
o = cv2.cvtColor(np.clip(G, 0, 255).astype(np.uint8), cv2.COLOR_LAB2RGB); Image.fromarray(o).save(out); print(out)
