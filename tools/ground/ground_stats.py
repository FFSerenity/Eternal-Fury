# The painted ground's colours round given places, for tools/tone-base.mjs (Nov 28): within a ring round each place (world x, z;
# the painting covers 7..33), the moss-coloured pixels and the rest (earth) — mean and spread in YCbCr each, as the game shows
# them (the ground's tone: brightness × T, saturation × S, terrain.js uTone). python3 ground_stats.py painting.jpg out.json x,z ...
import sys, json, numpy as np
from PIL import Image
src, out = sys.argv[1:3]; P = [tuple(map(float, a.split(','))) for a in sys.argv[3:]]; T, SAT = 0.66, 0.78
A = np.asarray(Image.open(src).convert('RGB'), np.float32); S = A.shape[0]; K = S / 26
yy, xx = np.mgrid[0:S, 0:S]; sel = np.zeros((S, S), bool)
for x, z in P: d = np.hypot(xx - (x - 7) * K, yy - (z - 7) * K); sel |= (d > 0.5 * K) & (d < 1.6 * K)
px = A[sel]; l = px @ np.array([0.3, 0.59, 0.11], np.float32); px = (l[:, None] + (px - l[:, None]) * SAT) * T
Y = 0.299 * px[:, 0] + 0.587 * px[:, 1] + 0.114 * px[:, 2]; Cb = -0.1687 * px[:, 0] - 0.3313 * px[:, 1] + 0.5 * px[:, 2]; Cr = 0.5 * px[:, 0] - 0.4187 * px[:, 1] - 0.0813 * px[:, 2]
v = np.stack([Y, Cb, Cr], 1); g = -Cr - 0.15 * Cb; moss = g > np.percentile(g, 70)  # (the greenest 30% of the ring: its moss)
r = {k: {'m': v[m].mean(0).tolist(), 'sd': v[m].std(0).tolist(), 'n': int(m.sum())} for k, m in (('moss', moss), ('earth', g < np.percentile(g, 50)))}
json.dump(r, open(out, 'w')); print(json.dumps(r))
