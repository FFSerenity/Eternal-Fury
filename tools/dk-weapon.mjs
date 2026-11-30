// The dark knight's greatsword (Crimson Oathblade: Meshy 7.5 from the GPT sheet, remeshed in Meshy to 2k triangles) as a hero weapon:
// one top-level node 'oathblade', its blade along +y (glTF) with the grip's middle at the origin (where the fist closes; Unreal's SM_Sword
// hangs from the hand by the same point), its width along +x and its flat facing ±z — as SM_Sword lies on its socket, so the pack's swings
// lead with the edge. Meshy made it lying along x, the point at -x, the grip (the red wrap) from x 0.67 to 0.86, the crossguard's width
// along y. Its LED lines (tools/dk-glow.py sword): the emissive mask and the albedo darkened under them. Textures to WebP: base colour and
// normal 1024, metal/rough 512, the mask 1024.
// Usage: node tools/dk-weapon.mjs <oathblade.glb> <emissive.png> <albedo.png> <out.glb>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, quantize, meshopt, textureCompress, flatten } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';
const [src, emFile, baseFile, dst] = process.argv.slice(2);
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(src), root = doc.getRoot();
await doc.transform(flatten());
const GRIP_X = 0.765; // the middle of the wrap
const mesh = root.listMeshes()[0], node = root.listNodes().find(n => n.getMesh() === mesh);
for (const p of mesh.listPrimitives()) {
  const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), a = [], n = [];
  for (let i = 0; i < P.getCount(); i++) { P.getElement(i, a); P.setElement(i, [a[1], -(a[0] - GRIP_X), a[2]]); } // (x, y, z) -> (y, -(x - grip), z): a turn about z
  if (N) for (let i = 0; i < N.getCount(); i++) { N.getElement(i, n); N.setElement(i, [n[1], -n[0], n[2]]); }
  const m = p.getMaterial();
  m.setEmissiveTexture(doc.createTexture('oathblade_em').setImage(fs.readFileSync(emFile)).setMimeType('image/png')).setEmissiveFactor([1, 1, 1]);
  m.getBaseColorTexture().setImage(fs.readFileSync(baseFile)).setMimeType('image/png');
}
node.setName('oathblade').setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]); mesh.setName('oathblade');
const sc = root.listScenes()[0]; for (const c of sc.listChildren()) if (c !== node) sc.removeChild(c); if (!sc.listChildren().includes(node)) sc.addChild(node);
await doc.transform(dedup(), prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 88 }), quantize({ quantizeNormal: 10, quantizeTexcoord: 12 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
for (const m of root.listMaterials()) { const r = m.getMetallicRoughnessTexture(); if (r) r.setImage(await sharp(r.getImage()).resize(512, 512).webp({ quality: 85 }).toBuffer()); }
await io.write(dst, doc);
console.log(dst, (fs.statSync(dst).size / 1024).toFixed(0), 'KB', root.listNodes().map(n => n.getName()));
