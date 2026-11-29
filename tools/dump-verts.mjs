// A model's world-space vertices and triangles as JSON (for tools/rest_pose.py): node tools/dump-verts.mjs in.glb out.json
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder } from 'meshoptimizer';
import { dequantize } from '@gltf-transform/functions'; import fs from 'fs';
await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const [src, dst] = process.argv.slice(2), doc = await io.read(src); await doc.transform(dequantize()); const V = [], F = [];
for (const n of doc.getRoot().listNodes().filter(x => x.getMesh())) { const M = n.getWorldMatrix(); for (const p of n.getMesh().listPrimitives()) { const A = p.getAttribute('POSITION'), b = V.length;
  for (let i = 0; i < A.getCount(); i++) { const v = A.getElement(i, []); V.push([M[0]*v[0]+M[4]*v[1]+M[8]*v[2]+M[12], M[1]*v[0]+M[5]*v[1]+M[9]*v[2]+M[13], M[2]*v[0]+M[6]*v[1]+M[10]*v[2]+M[14]]); }
  const I = p.getIndices().getArray(); for (let t = 0; t < I.length; t += 3) F.push([b + I[t], b + I[t + 1], b + I[t + 2]]); } }
fs.writeFileSync(dst, JSON.stringify({ V, F }));
