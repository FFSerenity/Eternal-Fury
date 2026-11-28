// Drop the triangles no one can see (tools/hiddenview.html finds them, rendering the model from many directions with a colour per
// triangle — run through tools/hidden.py). node tools/hidden-faces.mjs in.glb seen.json out.glb   (one mesh, one primitive)
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { prune } from '@gltf-transform/functions'; import fs from 'fs';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [src, js, dst] = process.argv.slice(2), doc = await io.read(src), { seen, tris } = JSON.parse(fs.readFileSync(js)), keep = new Set(seen);
const prims = doc.getRoot().listMeshes().flatMap(m => m.listPrimitives()); if (prims.length !== 1) throw new Error('one primitive only');
const I = prims[0].getIndices(), a = I.getArray(), out = []; if (a.length / 3 !== tris) throw new Error('triangle count differs');
for (let t = 0; t < tris; t++) if (keep.has(t)) out.push(a[t * 3], a[t * 3 + 1], a[t * 3 + 2]);
I.setArray(new (a.constructor)(out)); await doc.transform(prune()); await io.write(dst, doc);
console.log(src.split('/').pop(), tris, '→', out.length / 3, 'triangles (' + (100 - 100 * out.length / 3 / tris).toFixed(1) + '% hidden)');
