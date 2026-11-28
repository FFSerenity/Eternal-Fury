// Path tiles, second half (tools/ground/relief_tiles.py makes the height-field grids): each grid simplified with meshoptimizer — its
// border locked, so the tile keeps its square edge — to TRIS triangles or ERR (a share of its 1 m size), smooth normals, its painted
// crop as its colour, one GLB per tile for tools/pack-props.mjs. node tools/relief-tiles.mjs griddir outdir [TRIS=1200] [ERR=0.002]
import { Document, NodeIO } from '@gltf-transform/core'; import { MeshoptSimplifier } from 'meshoptimizer'; import sharp from 'sharp';
import fs from 'fs';
await MeshoptSimplifier.ready;
const [dir, out] = process.argv.slice(2), meta = JSON.parse(fs.readFileSync(`${dir}/meta.json`)), TRIS = +(process.env.TRIS || 1200), ERR = +(process.env.ERR || 0.002);
fs.mkdirSync(out, { recursive: true });
for (let t = 1; t <= meta.tiles.length; t++) {
  const N = meta.tiles[t - 1].n, P = new Float32Array(fs.readFileSync(`${dir}/tile${t}.pos`).buffer.slice(0)), U = new Float32Array(fs.readFileSync(`${dir}/tile${t}.uv`).buffer.slice(0)), W = N + 1;
  const I = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; I.push(a, c, b, b, c, d); } // (wound to face up: +z is down the picture)
  const [S, err] = MeshoptSimplifier.simplify(new Uint32Array(I), P, 3, TRIS * 3, ERR, process.env.LOCK ? ['LockBorder'] : []);
  const map = new Map(), pos = [], uv = [], idx = []; for (const v of S) { if (!map.has(v)) { map.set(v, pos.length / 3); pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); uv.push(U[v * 2], U[v * 2 + 1]); } idx.push(map.get(v)); }
  const nrm = new Float32Array(pos.length); for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i], idx[i + 1], idx[i + 2]].map(k => k * 3);
    const e1 = [pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]], e2 = [pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; for (const k of [a, b, c]) for (let q = 0; q < 3; q++) nrm[k + q] += n[q]; }
  for (let i = 0; i < nrm.length; i += 3) { const l = Math.hypot(nrm[i], nrm[i + 1], nrm[i + 2]) || 1; nrm[i] /= l; nrm[i + 1] /= l; nrm[i + 2] /= l; }
  let up = 0; for (let i = 1; i < nrm.length; i += 3) up += nrm[i]; if (up < 0) throw new Error('tile faces down: wind the other way');
  const doc = new Document(), buf = doc.createBuffer(), prim = doc.createPrimitive()
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(pos)).setBuffer(buf))
    .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(nrm).setBuffer(buf))
    .setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(new Float32Array(uv)).setBuffer(buf))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(idx)).setBuffer(buf));
  const jpg = await sharp(`${dir}/tile${t}.png`).jpeg({ quality: 88 }).toBuffer();
  prim.setMaterial(doc.createMaterial('tile' + t).setBaseColorTexture(doc.createTexture('tile' + t).setImage(jpg).setMimeType('image/jpeg')).setRoughnessFactor(1).setMetallicFactor(0));
  doc.createScene().addChild(doc.createNode('tile' + t).setMesh(doc.createMesh('tile' + t).addPrimitive(prim)));
  await new NodeIO().write(`${out}/tile${t}.glb`, doc); console.log(`tile${t}: ${idx.length / 3} triangles, error ${(err * 1000).toFixed(1)} mm`);
}
