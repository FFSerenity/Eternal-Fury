// Dump a model's first primitive (positions, normals, uvs, indices) to <out>.json and its textures to <out>_base/_nrm/_mr.png — for tools/dk-glow.py.
// Usage: node tools/dk-dump.mjs <model.glb> <out prefix>
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder } from 'meshoptimizer'; import { dequantize } from '@gltf-transform/functions'; import fs from 'fs';
await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const [src, out] = process.argv.slice(2), d = await io.read(src); await d.transform(dequantize());
const P = d.getRoot().listMeshes()[0].listPrimitives()[0], pos = P.getAttribute('POSITION').getArray(), uv = P.getAttribute('TEXCOORD_0').getArray(), I = P.getIndices().getArray(), nrm = P.getAttribute('NORMAL').getArray();
fs.writeFileSync(out + '.json', JSON.stringify({ pos: Array.from(pos), uv: Array.from(uv), idx: Array.from(I), nrm: Array.from(nrm) }));
const m = P.getMaterial(); for (const [k, t] of [['base', m.getBaseColorTexture()], ['nrm', m.getNormalTexture()], ['mr', m.getMetallicRoughnessTexture()]]) if (t) fs.writeFileSync(out + '_' + k + '.png', Buffer.from(t.getImage()));
console.log('ok', pos.length / 3, I.length / 3);
