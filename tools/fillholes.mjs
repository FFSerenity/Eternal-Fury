// Close the holes in a generated model (Nov 28: Meshy's low-poly fence came with a slit along its wall, between the upper and lower
// courses, open on both faces). Edges used by one face only are found by place (seams split vertices), chained into loops, and each
// loop filled with a fan wound against its border, taking its corners' own map coordinates. node tools/fillholes.mjs in.glb out.glb
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [src, dst] = process.argv.slice(2), doc = await io.read(src);
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
  const A = p.getAttribute('POSITION'), I = p.getIndices(), key = i => A.getElement(i, []).map(v => Math.round(v * 5000)).join(','), rep = new Map(), K = [];
  for (let i = 0; i < A.getCount(); i++) { const k = key(i); K.push(k); if (!rep.has(k)) rep.set(k, i); }
  const cnt = new Map(), dir = new Map();
  for (let i = 0; i < I.getCount(); i += 3) for (let j = 0; j < 3; j++) { const a = K[I.getScalar(i + j)], b = K[I.getScalar(i + (j + 1) % 3)], e = a < b ? a + '|' + b : b + '|' + a; cnt.set(e, (cnt.get(e) || 0) + 1); dir.set(e, [a, b]); }
  const next = new Map(); for (const [e, c] of cnt) if (c === 1) { const [a, b] = dir.get(e); next.set(b, a); } // (the border run the other way)
  const tri = [...I.getArray()], seen = new Set(); let loops = 0;
  for (const s of next.keys()) { if (seen.has(s)) continue; const L = []; let v = s; while (v !== undefined && !seen.has(v)) { seen.add(v); L.push(v); v = next.get(v); }
    if (v !== s || L.length < 3) continue; loops++; for (let i = 1; i + 1 < L.length; i++) tri.push(rep.get(L[0]), rep.get(L[i]), rep.get(L[i + 1])); }
  I.setArray(new Uint32Array(tri)); console.log(`${loops} hole(s) closed, ${(tri.length - I.getCount()) / 3 || ''} border edges ${[...cnt.values()].filter(c => c === 1).length}`);
}
await io.write(dst, doc);
