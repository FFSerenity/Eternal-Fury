# The repaint's starting picture (Nov 28): the camp painting the person likes, with what the things standing on it need pasted in
# roughly from the ground textures — moss (moss.jpg) in a ragged ring round every foot and broader round each tree, loose dark soil
# (dirt.jpg, darker) on each grave, dark stone (stone.jpg, dim) under each footing, dark earth at each tree's roots — each graded to
# the painting's own colours. Qwen then repaints it lightly (workflow.img2img_refs) so the pasted bits become one painting.
# python3 collage.py painting.jpg footprints.json out.png [graves=1]
import sys, json, numpy as np
from PIL import Image, ImageFilter
from layoutmap2 import masks
src, fpj, out = sys.argv[1:4]; GR = len(sys.argv) < 5 or sys.argv[4] != '0'
im = Image.open(src).convert('RGB'); S = im.width; K = S / 26; A = np.asarray(im, np.float32)
def tiled(name, metres):
  t = Image.open(f'../../assets/ground/{name}.jpg').convert('RGB'); n = max(8, int(metres * K)); t = np.asarray(t.resize((n, n), Image.LANCZOS), np.float32)
  r = -(-S // n); return np.tile(t, (r, r, 1))[:S, :S]
def grade(t, sel):  # t's colours to the painting's mean and spread where sel
  m, s = A[sel].mean(0), A[sel].std(0); tm, ts = t.reshape(-1, 3).mean(0), t.reshape(-1, 3).std(0); return np.clip((t - tm) / (ts + 1e-3) * s + m, 0, 255)
g = (A[..., 1] > A[..., 0] * 1.05) & (A[..., 1] > A[..., 2] * 1.25)  # the painting's moss and grass
e = (A[..., 0] > A[..., 1] * 1.12) & (A[..., 0] > 60)                  # its bare earth
moss = grade(tiled('moss', 2.8), g)
soilc = np.clip(A * np.array([0.66, 0.54, 0.5]), 0, 255)                # the graves' soil: the painting's own earth darker and redder
# (not dirt.jpg: its round clods are the 'regular round dots' the person disliked)
stone = np.clip(tiled('stone', 2.0) * 0.42, 0, 255)
roots = np.clip(A * np.array([0.42, 0.36, 0.33]), 0, 255)
d = json.load(open(fpj)); foot, treef, mm, sm = masks(d, S, GR, ring=0.32)
f = lambda m: (np.asarray(m, np.float32) / 255)[..., None]
B = A.copy()
B = B * (1 - f(mm)) + moss * f(mm)
B = B * (1 - f(sm)) + soilc * f(sm)
B = B * (1 - f(foot.filter(ImageFilter.GaussianBlur(1)))) + stone * f(foot.filter(ImageFilter.GaussianBlur(1)))
B = B * (1 - f(treef.filter(ImageFilter.GaussianBlur(1.5)))) + roots * f(treef.filter(ImageFilter.GaussianBlur(1.5)))
Image.fromarray(B.astype(np.uint8)).save(out); print(out, S)
