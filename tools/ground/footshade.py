# The painted bases under things showed round them (the person, Nov 28: the angel's plinth and a headstone stood on a lighter
# painted slab, the banner and the skull candles too): Qwen painted each footing as a pale stone slab a little larger than the
# thing. Each foot (colourmap.py's near-black) a little grown is darkened and greyed in the finished painting instead — what
# peeks out round a thing is then the damp, shaded ground at its foot, close to the dark stone of the things themselves.
# python3 footshade.py painting.jpg colourmap.png out.jpg [grow_m=0.05] [feather_m=0.06] [dark=0.45] [sat=0.6]
import sys, numpy as np
from PIL import Image, ImageFilter
src, cmap, out = sys.argv[1:4]; a = sys.argv[4:] + [None] * 4
GROW, FE, DARK, SAT = float(a[0] or 0.05), float(a[1] or 0.06), float(a[2] or 0.45), float(a[3] or 0.6)
I = Image.open(src).convert('RGB'); S = I.width; K = S / 26
M = np.asarray(Image.open(cmap).convert('RGB').resize((S, S), Image.NEAREST)).astype(int)
m = Image.fromarray(((np.abs(M - np.array([24, 24, 28])).sum(2) < 12) * 255).astype(np.uint8))
k = int(GROW * K) * 2 + 1
while k > 1: s = min(k, 31); m = m.filter(ImageFilter.MaxFilter(s)); k -= s - 1
w = np.asarray(m.filter(ImageFilter.GaussianBlur(FE * K)), np.float32)[..., None] / 255
A = np.asarray(I, np.float32); l = (A @ np.array([0.3, 0.59, 0.11], np.float32))[..., None]
T = (l + (A - l) * SAT) * DARK
Image.fromarray(np.clip(A * (1 - w) + T * w, 0, 255).astype(np.uint8)).save(out, quality=88); print(out)
