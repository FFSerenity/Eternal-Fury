// Cut one part out of a model: the faces whose middles lie between two fractions of its length along x (then close the cut with
// tools/fillholes.mjs). Nov 28: the fence pillar on its own, out of Meshy's fence bay. node tools/cutpart.mjs in.glb out.glb x0 x1
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { prune } from '@gltf-transform/functions';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [src, dst, f0, f1] = process.argv.slice(2), doc = await io.read(src);
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
  const A = p.getAttribute('POSITION'), I = p.getIndices(); let x0 = 1e9, x1 = -1e9;
  for (let i = 0; i < A.getCount(); i++) { const x = A.getElement(i, [])[0]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  const lo = x0 + (x1 - x0) * +f0, hi = x0 + (x1 - x0) * +f1, keep = [];
  for (let i = 0; i < I.getCount(); i += 3) { const t = [0, 1, 2].map(k => I.getScalar(i + k)), cx = t.reduce((s, v) => s + A.getElement(v, [])[0], 0) / 3; if (cx >= lo && cx <= hi) keep.push(...t); }
  I.setArray(new Uint32Array(keep)); console.log('kept', keep.length / 3, 'faces');
}
await doc.transform(prune()); await io.write(dst, doc);
