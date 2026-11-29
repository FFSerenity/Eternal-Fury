# Higher resolution without an upscale model (Nov 28, the person: the whole ground at a higher resolution): the 2048 painting
# doubled (Lanczos), cut into 3×3 overlapping tiles of 1536 (overlap 256), each repainted lightly by Qwen (workflow.img2img_tiles,
# sampling from a low sigma, so it adds brushwork and small things but keeps every shape), then sewn back with feathered seams.
#   python3 tiles_refine.py split painting.png outdir [prefix]     → outdir/<prefix>_r<j>c<i>.png (9 tiles)
#   python3 tiles_refine.py stitch outdir prefix out.png [suffix]  ← the repainted tiles <prefix>_r<j>c<i><suffix>.png
import sys, os, glob
import numpy as np
from PIL import Image
T, O, N = 1536, 256, 3; FULL = T * N - O * (N - 1)  # 4096
def origins(): return [k * (T - O) for k in range(N)]
if sys.argv[1] == 'split':
  src, od = sys.argv[2], sys.argv[3]; pre = sys.argv[4] if len(sys.argv) > 4 else 'tile'; os.makedirs(od, exist_ok=True)
  im = Image.open(src).convert('RGB').resize((FULL, FULL), Image.LANCZOS)
  for j, y in enumerate(origins()):
    for i, x in enumerate(origins()): im.crop((x, y, x + T, y + T)).save(f'{od}/{pre}_r{j}c{i}.png')
  print('split', FULL)
else:
  od, pre, out = sys.argv[2:5]; suf = sys.argv[5] if len(sys.argv) > 5 else ''
  acc = np.zeros((FULL, FULL, 3), np.float64); wsum = np.zeros((FULL, FULL, 1), np.float64)
  ramp = np.ones(T); r = np.linspace(0, 1, O + 2)[1:-1]; r = r * r * (3 - 2 * r); ramp[:O] = r; ramp[-O:] = r[::-1]
  for j, y in enumerate(origins()):
    for i, x in enumerate(origins()):
      f = glob.glob(f'{od}/{pre}_r{j}c{i}{suf}*.png'); assert f, (j, i)
      t = np.asarray(Image.open(sorted(f)[0]).convert('RGB').resize((T, T), Image.LANCZOS), np.float64)
      wy = ramp.copy(); wx = ramp.copy()
      if j == 0: wy[:O] = 1
      if j == N - 1: wy[-O:] = 1
      if i == 0: wx[:O] = 1
      if i == N - 1: wx[-O:] = 1
      w = (wy[:, None] * wx[None, :])[..., None]; acc[y:y + T, x:x + T] += t * w; wsum[y:y + T, x:x + T] += w
  Image.fromarray(np.clip(acc / wsum, 0, 255).astype(np.uint8)).save(out); print(out, FULL)
