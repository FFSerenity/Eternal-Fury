// A prop's flames apart from the rest (Nov 28: Meshy's Smart Topology keeps each flame a loose piece, even textured): the pieces
// (connected by place) whose painted colour is flame — warm, bright, saturated, sampled from the map at their vertices — go to
// out_flame.glb, the rest to out.glb, both in the model's own frame (the node's transform left as it is) so they lie together
// when placed alike; the flames are drawn unlit in the game, with a glow. Run on a slimmed model (slim-gen3d PROP=1).
// node tools/split-flames.mjs in.glb out.glb   (LIST=1: each piece's colour; FLAME=i,j,…: those pieces, not the colour test)
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { prune, dequantize, compactPrimitive } from '@gltf-transform/functions'; import sharp from 'sharp';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [src, out] = process.argv.slice(2), E = process.env;
const pieces = async () => { const doc = await io.read(src); await doc.transform(dequantize()); const p = doc.getRoot().listMeshes()[0].listPrimitives()[0];
  const A = p.getAttribute('POSITION'), U = p.getAttribute('TEXCOORD_0'), I = p.getIndices().getArray();
  const key = i => A.getElement(i, []).map(v => Math.round(v * 4000)).join(','), K = [], rep = new Map(); for (let i = 0; i < A.getCount(); i++) { const k = key(i); K.push(k); if (!rep.has(k)) rep.set(k, rep.size); }
  const par = [...Array(rep.size).keys()], find = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
  for (let t = 0; t < I.length; t += 3) { const a = find(rep.get(K[I[t]])); for (const j of [1, 2]) { const b = find(rep.get(K[I[t + j]])); if (a !== b) par[b] = a; } }
  const G = new Map(); for (let t = 0; t < I.length; t += 3) { const r = find(rep.get(K[I[t]])); (G.get(r) || G.set(r, []).get(r)).push(t); }
  return { doc, p, A, U, I, G: [...G.values()].sort((a, b) => b.length - a.length) }; };
const { doc, p, U, I, G } = await pieces(), tex = doc.getRoot().listMaterials()[0].getBaseColorTexture();
const { data, info } = await sharp(Buffer.from(tex.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const colour = g => { const c = [0, 0, 0]; let n = 0; for (const t of g) for (let k = 0; k < 3; k++) { const uv = U.getElement(I[t + k], []), x = Math.min(info.width - 1, Math.max(0, Math.floor(uv[0] * info.width))), y = Math.min(info.height - 1, Math.max(0, Math.floor(uv[1] * info.height))), o = (y * info.width + x) * 3; c[0] += data[o]; c[1] += data[o + 1]; c[2] += data[o + 2]; n++; } return c.map(v => v / n); };
const isFlame = c => c[0] > 190 && c[1] > 110 && c[0] - c[2] > 110 && (c[0] + c[1] + c[2]) / 3 > 140;
const flames = new Set(E.FLAME ? E.FLAME.split(',').map(Number) : G.map((g, i) => isFlame(colour(g)) ? i : -1).filter(i => i >= 0));
if (E.LIST) G.forEach((g, i) => console.log(i, g.length, "tris", colour(g).map(v => v | 0).join(','), flames.has(i) ? 'FLAME' : ''));
const write = async (keep, dst) => { const d = await io.read(src); await d.transform(dequantize()); const q = d.getRoot().listMeshes()[0].listPrimitives()[0], tri = [];
  G.forEach((g, i) => { if (keep(i)) for (const t of g) tri.push(I[t], I[t + 1], I[t + 2]); }); q.getIndices().setArray(new Uint32Array(tri)); compactPrimitive(q); await d.transform(prune()); await io.write(dst, d); return tri.length / 3; };
const nb = await write(i => !flames.has(i), out), nf = flames.size ? await write(i => flames.has(i), out.replace(/\.glb$/, '_flame.glb')) : 0;
console.log(src.split('/').pop(), '→', nb, 'triangles +', flames.size, 'flames (' + nf + ' triangles)');
