// Split a generated model into its separate pieces (Nov 28: the scattered bones — Pixal3D made the whole picture, ribcage, long
// bones and chips, as one mesh of loose pieces). Pieces are found by place (the maps' seams split vertices), the small ones
// (under MIN of the biggest's triangle count) dropped, each written as its own GLB — the map shared — centred on x / z, its base on
// y = 0. node tools/split-parts.mjs in.glb outprefix [MIN=0.03]  → outprefix_0.glb (biggest first) …
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { prune, dequantize, compactPrimitive } from '@gltf-transform/functions';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [src, pre] = process.argv.slice(2), MIN = +(process.env.MIN || 0.03);
const probe = await io.read(src); await probe.transform(dequantize());
const prim0 = probe.getRoot().listMeshes()[0].listPrimitives()[0], A = prim0.getAttribute('POSITION'), I = prim0.getIndices().getArray();
const key = i => A.getElement(i, []).map(v => Math.round(v * 2000)).join(','), K = [], rep = new Map(); for (let i = 0; i < A.getCount(); i++) { const k = key(i); K.push(k); if (!rep.has(k)) rep.set(k, rep.size); }
const par = [...Array(rep.size).keys()], find = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
for (let t = 0; t < I.length; t += 3) { const a = find(rep.get(K[I[t]])); for (const j of [1, 2]) { const b = find(rep.get(K[I[t + j]])); if (a !== b) par[b] = a; } }
const groups = new Map(); for (let t = 0; t < I.length; t += 3) { const r = find(rep.get(K[I[t]])); (groups.get(r) || groups.set(r, []).get(r)).push(t); }
const G = [...groups.values()].sort((a, b) => b.length - a.length), keep = G.filter(g => g.length >= MIN * G[0].length);
console.log(G.length, 'pieces;', keep.length, 'kept:', keep.map(g => g.length).join(' '));
for (const [n, g] of keep.entries()) {
  const doc = await io.read(src); await doc.transform(dequantize());
  const node = doc.getRoot().listNodes().find(x => x.getMesh()), p = node.getMesh().listPrimitives()[0], P = p.getAttribute('POSITION'), Ii = p.getIndices();
  const tri = []; for (const t of g) tri.push(I[t], I[t + 1], I[t + 2]); Ii.setArray(new Uint32Array(tri));
  // (into world space, then centred and set down: the node's own transform folded in)
  const M = node.getWorldMatrix(), used = [...new Set(tri)]; const W = v => [M[0]*v[0]+M[4]*v[1]+M[8]*v[2]+M[12], M[1]*v[0]+M[5]*v[1]+M[9]*v[2]+M[13], M[2]*v[0]+M[6]*v[1]+M[10]*v[2]+M[14]];
  const arr = P.getArray().slice(); for (let i = 0; i < P.getCount(); i++) { const w = W([arr[i * 3], arr[i * 3 + 1], arr[i * 3 + 2]]); arr.set(w, i * 3); }
  const lo = [0, 1, 2].map(k => Math.min(...used.map(i => arr[i * 3 + k]))), hi = [0, 1, 2].map(k => Math.max(...used.map(i => arr[i * 3 + k])));
  const c = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]; for (let i = 0; i < P.getCount(); i++) for (let k = 0; k < 3; k++) arr[i * 3 + k] -= c[k];
  P.setArray(arr); node.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]); for (let x = node.getParentNode(); x; x = x.getParentNode()) x.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]);
  const N = p.getAttribute('NORMAL'); if (N) { const R3 = [M[0], M[1], M[2], M[4], M[5], M[6], M[8], M[9], M[10]], na = N.getArray().slice();
    for (let i = 0; i < N.getCount(); i++) { const v = [na[i * 3], na[i * 3 + 1], na[i * 3 + 2]], w = [0, 1, 2].map(k => R3[k] * v[0] + R3[3 + k] * v[1] + R3[6 + k] * v[2]), l = Math.hypot(...w) || 1; na.set(w.map(x => x / l), i * 3); } N.setArray(na); }
  compactPrimitive(p); await doc.transform(prune()); await io.write(`${pre}_${n}.glb`, doc);
  console.log(`${pre}_${n}.glb`, g.length, 'tris', 'size', [0, 1, 2].map(k => (hi[k] - lo[k]).toFixed(3)).join(' x '));
}
