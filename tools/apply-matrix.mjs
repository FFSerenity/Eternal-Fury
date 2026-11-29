// Bake a 4×4 matrix (column-major, 16 comma-separated numbers) into a model: node tools/apply-matrix.mjs in.glb out.glb m0,...,m15
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { dequantize, transformMesh } from '@gltf-transform/functions';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [src, dst, ms] = process.argv.slice(2), Rm = ms.split(',').map(Number), doc = await io.read(src); await doc.transform(dequantize());
const mul = (A, B) => { const o = Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let q = 0; q < 4; q++) o[j * 4 + i] += A[q * 4 + i] * B[j * 4 + q]; return o; };
for (const nd of doc.getRoot().listNodes().filter(x => x.getMesh())) { transformMesh(nd.getMesh(), mul(Rm, nd.getWorldMatrix())); nd.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]); for (let x = nd.getParentNode(); x; x = x.getParentNode()) x.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]); }
await io.write(dst, doc); console.log(dst);
