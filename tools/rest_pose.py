# How a loose piece would come to rest on the ground (Nov 28, the person: a bone floating — it stood propped on one end, as it lay
# in Pixal3D's heap): its stable poses (trimesh: the faces of its convex hull it can rest on, with their likelihood), the one
# nearest to how it is now taken (smallest turn, among the likely ones), its centre put back over the origin, its bottom at y = 0.
# Prints the 4×4 matrix (column-major) for tools/apply-matrix.mjs. python3 rest_pose.py verts.json
import sys, json, numpy as np, trimesh
d = json.load(open(sys.argv[1])); m = trimesh.Trimesh(np.array(d['V']), np.array(d['F']), process=True)
T, P = trimesh.poses.compute_stable_poses(m, n_samples=4, threshold=0.0)
best = None
for t, p in zip(T, P):
  R = t[:3, :3]; up = R.T @ np.array([0, 0, 1.0])  # trimesh rests on z-up; the piece's own direction that ends up pointing up
  # trimesh's poses are z-up: map so that what it puts up is our +y
  ang = np.degrees(np.arccos(np.clip(up @ np.array([0, 1.0, 0]), -1, 1)))
  if p < 0.04: continue
  if best is None or ang < best[0]: best = (ang, up, p)
ang, up, p = best
# turn taking `up` to +y (Rodrigues), keeping the heading as is
y = np.array([0, 1.0, 0]); ax = np.cross(up, y); s = np.linalg.norm(ax); c = up @ y
if s < 1e-9: R = np.eye(3)
else:
  k = ax / s; K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]]); a = np.arctan2(s, c); R = np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
V = np.array(d['V']) @ R.T; ctr = (V.max(0) + V.min(0)) / 2; t = np.array([-ctr[0], -V[:, 1].min(), -ctr[2]])
M = np.eye(4); M[:3, :3] = R; M[:3, 3] = t
print(','.join('%.6f' % v for v in M.T.reshape(-1)))
print('turn %.1f°, likelihood %.2f, height %.3f → %.3f' % (ang, p, np.ptp(np.array(d['V'])[:, 1]), np.ptp(V[:, 1])), file=sys.stderr)
