// Mirror a model across one axis (AXIS=x|y|z, default z): positions and normals flipped on it, every triangle wound the other way
// round so its faces still look out. For a generated model whose one long side came out broken and the other whole — the Meshy
// crypt, Nov 28: its -z wall open under the eaves in Meshy's own viewer, its +z wall whole; the camera sees one side only, so the
// whole one is turned to it. node tools/mirror.mjs in.glb out.glb (float models: before slim-gen3d)
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [src, dst] = process.argv.slice(2), doc = await io.read(src), ax = 'xyz'.indexOf(process.env.AXIS || 'z');
for (const n of doc.getRoot().listNodes()) { const t = n.getTranslation(); if (t[ax]) { t[ax] = -t[ax]; n.setTranslation(t); } }
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
  for (const s of ['POSITION', 'NORMAL']) { const a = p.getAttribute(s); if (!a) continue; const v = a.getArray(); if (!(v instanceof Float32Array)) throw new Error(s + ' not float'); for (let i = ax; i < v.length; i += 3) v[i] = -v[i]; a.setArray(v); }
  const tg = p.getAttribute('TANGENT'); if (tg) { const v = tg.getArray(); for (let i = 0; i < v.length; i += 4) { v[i + ax] = -v[i + ax]; v[i + 3] = -v[i + 3]; } tg.setArray(v); }
  const I = p.getIndices(), v = I.getArray().slice(); for (let i = 0; i < v.length; i += 3) { const t = v[i + 1]; v[i + 1] = v[i + 2]; v[i + 2] = t; } I.setArray(v);
}
await io.write(dst, doc); console.log('mirrored on', 'xyz'[ax]);
