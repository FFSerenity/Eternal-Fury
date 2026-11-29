// Turn some of a model's loose pieces about an upright axis (Nov 28, the person: the banner's crossbar and flag turned 90° to point the
// other way — Meshy's pieces stay separate, so a model's parts can be rearranged into a new prop). Works in the model's own frame
// (the node's transform folded into the vertices; normals turned too). node tools/turn-pieces.mjs in.glb out.glb
// LIST=1: each piece (index, triangles, centre, size, lowest / highest y). SEL=i,j,…: the pieces; AXIS=x,z: the axis; ANG=deg
// (counter-clockwise seen from above: +x toward −z… i.e. the angle of atan2(z, x) grows)
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { dequantize } from '@gltf-transform/functions';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [src, dst] = process.argv.slice(2), E = process.env, doc = await io.read(src); await doc.transform(dequantize());
const node = doc.getRoot().listNodes().find(n => n.getMesh()), p = node.getMesh().listPrimitives()[0], A = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), I = p.getIndices().getArray(), M = node.getWorldMatrix();
const pos = A.getArray().slice(), nrm = N ? N.getArray().slice() : null;
for (let i = 0; i < A.getCount(); i++) { const v = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]; for (let k = 0; k < 3; k++) pos[i * 3 + k] = M[k] * v[0] + M[4 + k] * v[1] + M[8 + k] * v[2] + M[12 + k];
  if (nrm) { const n = [nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]], w = [0, 1, 2].map(k => M[k] * n[0] + M[4 + k] * n[1] + M[8 + k] * n[2]), l = Math.hypot(...w) || 1; for (let k = 0; k < 3; k++) nrm[i * 3 + k] = w[k] / l; } }
node.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]); for (let x = node.getParentNode(); x; x = x.getParentNode()) x.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]);
const key = i => [0, 1, 2].map(k => Math.round(pos[i * 3 + k] * 4000)).join(','), K = [], rep = new Map(); for (let i = 0; i < A.getCount(); i++) { const k = key(i); K.push(k); if (!rep.has(k)) rep.set(k, rep.size); }
const par = [...Array(rep.size).keys()], find = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
for (let t = 0; t < I.length; t += 3) { const a = find(rep.get(K[I[t]])); for (const j of [1, 2]) { const b = find(rep.get(K[I[t + j]])); if (a !== b) par[b] = a; } }
const G = new Map(); for (let i = 0; i < A.getCount(); i++) { const r = find(rep.get(K[i])); (G.get(r) || G.set(r, { v: [], t: 0 }).get(r)).v.push(i); }
for (let t = 0; t < I.length; t += 3) G.get(find(rep.get(K[I[t]]))).t++;
const P = [...G.values()].sort((a, b) => b.t - a.t);
if (E.LIST) P.forEach((g, i) => { const lo = [0, 1, 2].map(k => Math.min(...g.v.map(v => pos[v * 3 + k]))), hi = [0, 1, 2].map(k => Math.max(...g.v.map(v => pos[v * 3 + k])));
  console.log(i, g.t, 'tris  c', [0, 1, 2].map(k => ((lo[k] + hi[k]) / 2).toFixed(3)).join(','), ' size', [0, 1, 2].map(k => (hi[k] - lo[k]).toFixed(3)).join(','), ' y', lo[1].toFixed(3), '–', hi[1].toFixed(3)); });
if (E.SEL) { const [ax, az] = E.AXIS.split(',').map(Number), d = +E.ANG * Math.PI / 180, c = Math.cos(d), s = Math.sin(d);
  for (const i of E.SEL.split(',').map(Number)) for (const v of P[i].v) { const x = pos[v * 3] - ax, z = pos[v * 3 + 2] - az; pos[v * 3] = ax + x * c - z * s; pos[v * 3 + 2] = az + x * s + z * c;
    if (nrm) { const nx = nrm[v * 3], nz = nrm[v * 3 + 2]; nrm[v * 3] = nx * c - nz * s; nrm[v * 3 + 2] = nx * s + nz * c; } } }
A.setArray(pos); if (nrm) N.setArray(nrm); const T = p.getAttribute('TANGENT'); if (T) p.setAttribute('TANGENT', null);
if (dst && dst !== '-') { await io.write(dst, doc); console.log('wrote', dst); }
