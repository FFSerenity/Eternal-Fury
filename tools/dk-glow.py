# The dark knight's red LED lines (黑骑士: lines that glow like an LED strip, no halo): emissive masks in his textures' own UV space.
# Each texel's place on the model in its rest pose comes from rasterizing every triangle into UV space (uvraster below), so the lines are
# picked by where they are on him and what the albedo there is:
#  - the chest: the silver relief of the rune down the middle of the breastplate (bright texels inside a narrow band round the middle
#    line, widest at the top where its branches spread, down to the belt)
#  - the helmet: what shows through the visor's slits — the dark inside of the helmet behind the eye slits and the gaps either side of
#    the nose plate (dark texels, set back from the visor's face, facing forward; not the cheek plates' dark inlays, which face out sideways,
#    nor the neck below the chin and behind the cheek plates)
#  - the sword (Crimson Oathblade): the red inlay of the crossguard's cross and the fuller's line (red texels), not the grip's red wrap
# The albedo under a line is darkened toward a deep red so the light reads red, not pink on silver. Out: <out>_em.png (the mask, white on
# black) and <out>_base.png (the albedo with the lines darkened).
# Usage: python3 tools/dk-glow.py knight|sword <model.json> <base.png> <out prefix>   (model.json: positions, normals, uvs, indices — tools/dk-dump.mjs)
import json, sys, numpy as np
from PIL import Image, ImageFilter

def uvraster(d, R):
    P = np.array(d['pos'], np.float32).reshape(-1, 3); N = np.array(d['nrm'], np.float32).reshape(-1, 3)
    UV = np.array(d['uv'], np.float32).reshape(-1, 2); I = np.array(d['idx']).reshape(-1, 3); M = np.zeros((R, R, 7), np.float32)
    for t in I:
        uv = UV[t] * R - 0.5; x0, y0 = np.floor(uv.min(0)).astype(int); x1, y1 = np.ceil(uv.max(0)).astype(int)
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, R - 1), min(y1, R - 1)
        if x1 < x0 or y1 < y0: continue
        xs, ys = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); q = np.stack([xs, ys], -1).reshape(-1, 2).astype(np.float32)
        a, b, c = uv; v0, v1 = b - a, c - a; den = v0[0] * v1[1] - v1[0] * v0[1]
        if abs(den) < 1e-12: continue
        w = q - a; l1 = (w[:, 0] * v1[1] - v1[0] * w[:, 1]) / den; l2 = (v0[0] * w[:, 1] - w[:, 0] * v0[1]) / den; l0 = 1 - l1 - l2
        e = -0.6 / max(abs(den), 1) ** 0.5  # (a little slack: the seams filled)
        k = (l0 >= e) & (l1 >= e) & (l2 >= e)
        if not k.any(): continue
        L = np.stack([l0[k], l1[k], l2[k]], 1); qi = q[k].astype(int)
        M[qi[:, 1], qi[:, 0], :3] = L @ P[t]; M[qi[:, 1], qi[:, 0], 3:6] = L @ N[t]; M[qi[:, 1], qi[:, 0], 6] = 1
    return M

def ss(a, lo, hi): t = np.clip((a - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t)

kind, src, basef, out = sys.argv[1:5]
T = np.asarray(Image.open(basef).convert('RGB')).astype(np.float32); R = T.shape[0]
M = uvraster(json.load(open(src)), R)
x, y, z, nx, nz, cov = M[..., 0], M[..., 1], M[..., 2], M[..., 3], M[..., 5], M[..., 6] > 0
lum = T @ np.array([0.299, 0.587, 0.114], np.float32); mx, mn = T.max(-1), T.min(-1); sat = (mx - mn) / np.maximum(mx, 1)
red = (T[..., 0] > T[..., 1] * 1.6) & (T[..., 0] > T[..., 2] * 1.4) & (T[..., 0] > 70)
if kind == 'knight':
    # the rune: a band round the middle line, half width 4.5 cm over the branches at the top (y 1.22-1.34), 2 cm down the stem to the belt
    hw = np.where(y > 1.22, 0.045, 0.02)
    chest = cov & (np.abs(x) < hw) & (y > 1.10) & (y < 1.345) & (z > 0.05) & (nz > 0.3) & ~red
    m = chest * ss(lum, 100, 150)
    # the visor: the inside behind the slits (set back from the visor's face, facing forward, dark)
    visor = cov & (np.abs(x) < 0.07) & (y > 1.45) & (y < 1.56) & (z < 0.075) & (nz > 0.3) & (np.abs(nx) < 0.6) & ((y > 1.475) | (np.abs(x) < 0.025)) & (y > 1.455) & ((np.abs(x) < 0.04) | (y > 1.51))
    m = np.maximum(m, visor * (1 - ss(lum, 45, 70)))
else:
    # the sword: blade along x, the grip at +x past the crossguard (its red wrap stays unlit)
    m = (cov & red & (x < GRIP_X if (GRIP_X := float(sys.argv[5]) if len(sys.argv) > 5 else 0.7) else True)) * ss(sat, 0.35, 0.55)
m = m.astype(np.float32)
# a texel's worth of grow so mip levels keep the line, then a soft edge
mi = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
mi.save(out + '_em.png')
k = np.asarray(mi).astype(np.float32)[..., None] / 255
deep = np.array([70, 8, 6], np.float32)  # under the light: deep red, so the lit line is red and not pink on silver
Image.fromarray(np.clip(T * (1 - k) + deep * k, 0, 255).astype(np.uint8)).save(out + '_base.png')
print(kind, 'lit texels', int((m > 0.5).sum()))
