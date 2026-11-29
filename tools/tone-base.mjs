// Tone the ground a model stands on to the painted ground (Nov 28, the person: the Meshy trees' own roots-and-moss ground — its
// moss came out yellower and brighter than the camp's, its stones bluish): the base-colour map's texels used by the model's lowest
// part (by height: fully below LO of its height, fading out by HI) are found by drawing its triangles into the map's UV space;
// there, the moss-coloured texels are matched (mean and spread in YCbCr) to a target moss, the rest (soil, stones, the roots' foot)
// to a target earth — targets given as JSON {moss:{m,sd}, earth:{m,sd}} (tools/ground/ground_stats.py). Bark above is left alone.
// node tools/tone-base.mjs in.glb stats.json out.glb [LO=0.04] [HI=0.14] [K=1]
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { dequantize } from '@gltf-transform/functions'; import sharp from 'sharp'; import fs from 'fs';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [src, sj, dst, lo, hi, kk] = process.argv.slice(2), LO = +(lo || 0.04), HI = +(hi || 0.14), K = +(kk || 1), T = JSON.parse(fs.readFileSync(sj));
const doc = await io.read(src); await doc.transform(dequantize());
const tex = doc.getRoot().listMaterials().map(m => m.getBaseColorTexture()).find(Boolean);
const { data, info } = await sharp(Buffer.from(tex.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true }), Wt = info.width, Ht = info.height;
const tris = []; let y0 = 1e9, y1 = -1e9;
for (const n of doc.getRoot().listNodes().filter(x => x.getMesh())) { const M = n.getWorldMatrix(); for (const p of n.getMesh().listPrimitives()) { if (p.getMaterial()?.getBaseColorTexture() !== tex) continue;
  const A = p.getAttribute('POSITION'), U = p.getAttribute('TEXCOORD_0'), I = p.getIndices().getArray(), Y = [], UV = [];
  for (let i = 0; i < A.getCount(); i++) { const v = A.getElement(i, []), y = M[1]*v[0]+M[5]*v[1]+M[9]*v[2]+M[13]; Y.push(y); y0 = Math.min(y0, y); y1 = Math.max(y1, y); UV.push(U.getElement(i, [])); }
  for (let t = 0; t < I.length; t += 3) tris.push([0, 1, 2].map(j => [UV[I[t + j]][0] * Wt, UV[I[t + j]][1] * Ht, Y[I[t + j]]])); } }
const H = y1 - y0, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const W = new Float32Array(Wt * Ht); // the weight of each texel: how low the surface it paints is
for (const [a, b, c] of tris) { const w = [a, b, c].map(v => 1 - sm(LO, HI, (v[2] - y0) / H)); if (Math.max(...w) <= 0) continue;
  const xmin = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])) - 1), xmax = Math.min(Wt - 1, Math.ceil(Math.max(a[0], b[0], c[0])) + 1), ymin = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1])) - 1), ymax = Math.min(Ht - 1, Math.ceil(Math.max(a[1], b[1], c[1])) + 1);
  const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-9) continue;
  for (let y = ymin; y <= ymax; y++) for (let x = xmin; x <= xmax; x++) { const px = x + 0.5, py = y + 0.5, l1 = ((b[1] - c[1]) * (px - c[0]) + (c[0] - b[0]) * (py - c[1])) / d, l2 = ((c[1] - a[1]) * (px - c[0]) + (a[0] - c[0]) * (py - c[1])) / d, l3 = 1 - l1 - l2, e = -1.5 / Math.sqrt(Math.abs(d));
    if (l1 < e || l2 < e || l3 < e) continue; const v = l1 * w[0] + l2 * w[1] + l3 * w[2], k = y * Wt + x; if (v > W[k]) W[k] = v; } }
const ycc = (r, g, b) => [0.299 * r + 0.587 * g + 0.114 * b, -0.1687 * r - 0.3313 * g + 0.5 * b, 0.5 * r - 0.4187 * g - 0.0813 * b];
// moss: greenish-yellow (Cr low against Cb) — weight by how far the texel leans that way
const isMoss = v => sm(-2, 8, -v[2] - 0.15 * v[1]);
// the source's own stats in the low region, per class
const S = { moss: [[0, 0], [0, 0], [0, 0], 0], earth: [[0, 0], [0, 0], [0, 0], 0] };
for (let k = 0; k < Wt * Ht; k++) { if (W[k] < 0.5) continue; const i = k * 3, v = ycc(data[i], data[i + 1], data[i + 2]); if (v[0] < 4) continue; const m = isMoss(v);
  for (const [cl, w] of [['moss', m], ['earth', 1 - m]]) { for (let c = 0; c < 3; c++) { S[cl][c][0] += w * v[c]; S[cl][c][1] += w * v[c] * v[c]; } S[cl][3] += w; } }
const st = cl => { const n = S[cl][3]; return { m: [0, 1, 2].map(c => S[cl][c][0] / n), sd: [0, 1, 2].map(c => Math.sqrt(Math.max(1e-6, S[cl][c][1] / n - (S[cl][c][0] / n) ** 2))) }; };
const sa = { moss: st('moss'), earth: st('earth') }; console.log('source', JSON.stringify(sa), 'texels', S.moss[3].toFixed(0), S.earth[3].toFixed(0));
const out = Buffer.from(data);
for (let k = 0; k < Wt * Ht; k++) { const w0 = W[k] * K; if (w0 <= 0) continue; const i = k * 3, v = ycc(data[i], data[i + 1], data[i + 2]); if (v[0] < 4) continue; const m = isMoss(v), g = [0, 0, 0];
  for (const [cl, w] of [['moss', m], ['earth', 1 - m]]) for (let c = 0; c < 3; c++) g[c] += w * ((v[c] - sa[cl].m[c]) * T[cl].sd[c] / sa[cl].sd[c] + T[cl].m[c]);
  const u = [0, 1, 2].map(c => v[c] + w0 * (g[c] - v[c])), rgb = [u[0] + 1.402 * u[2], u[0] - 0.34414 * u[1] - 0.71414 * u[2], u[0] + 1.772 * u[1]];
  for (let c = 0; c < 3; c++) out[i + c] = Math.max(0, Math.min(255, Math.round(rgb[c]))); }
const img = await sharp(out, { raw: info }).webp({ quality: 90 }).toBuffer(); tex.setImage(img).setMimeType('image/webp');
await sharp(Buffer.from(Uint8Array.from(W, x => Math.round(x * 255))), { raw: { width: Wt, height: Ht, channels: 1 } }).png().toFile('/tmp/tone_base_weight.png');
await io.write(dst, doc); console.log(dst);
