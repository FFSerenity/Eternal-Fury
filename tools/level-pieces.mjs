// Level a scatter of loose pieces lying on the ground (Nov 28, the bones: Pixal3D builds the picture's ground plane tilted toward its
// camera, so the pieces float at different heights): the plane through the pieces' lowest points (each piece's, weighted by its
// size) found by least squares and turned to the horizontal. node tools/level-pieces.mjs in.glb out.glb
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { dequantize, transformMesh } from '@gltf-transform/functions';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [src, dst] = process.argv.slice(2), doc = await io.read(src); await doc.transform(dequantize());
const node = doc.getRoot().listNodes().find(x => x.getMesh()), p = node.getMesh().listPrimitives()[0], A = p.getAttribute('POSITION'), I = p.getIndices().getArray(), M = node.getWorldMatrix();
const W = v => [M[0]*v[0]+M[4]*v[1]+M[8]*v[2]+M[12], M[1]*v[0]+M[5]*v[1]+M[9]*v[2]+M[13], M[2]*v[0]+M[6]*v[1]+M[10]*v[2]+M[14]];
const V = []; for (let i = 0; i < A.getCount(); i++) V.push(W(A.getElement(i, [])));
const key = v => v.map(x => Math.round(x * 2000)).join(','), rep = new Map(), R = V.map(v => { const k = key(v); if (!rep.has(k)) rep.set(k, rep.size); return rep.get(k); });
const par = [...Array(rep.size).keys()], find = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
for (let t = 0; t < I.length; t += 3) { const a = find(R[I[t]]); for (const j of [1, 2]) { const b = find(R[I[t + j]]); if (a !== b) par[b] = a; } }
const comp = new Map(); for (let i = 0; i < V.length; i++) { const r = find(R[i]); (comp.get(r) || comp.set(r, []).get(r)).push(V[i]); }
// each piece's lowest point (its lowest 5% of vertices, averaged) and its weight
const pts = []; for (const vs of comp.values()) { if (vs.length < 30) continue; const s = vs.slice().sort((a, b) => a[1] - b[1]).slice(0, Math.max(3, vs.length * 0.05 | 0)); pts.push([0, 1, 2].map(k => s.reduce((x, v) => x + v[k], 0) / s.length).concat(vs.length)); }
// y = a x + b z + c, weighted least squares
let S = Array(9).fill(0), T = [0, 0, 0]; for (const [x, y, z, w] of pts) { const r = [x, z, 1]; for (let i = 0; i < 3; i++) { T[i] += w * r[i] * y; for (let j = 0; j < 3; j++) S[i * 3 + j] += w * r[i] * r[j]; } }
const det = m => m[0]*(m[4]*m[8]-m[5]*m[7]) - m[1]*(m[3]*m[8]-m[5]*m[6]) + m[2]*(m[3]*m[7]-m[4]*m[6]), D = det(S), sol = [0, 1, 2].map(c => { const m = S.slice(); for (let r = 0; r < 3; r++) m[r * 3 + c] = T[r]; return det(m) / D; });
const [a, b] = sol, n = [-a, 1, -b].map(x => x / Math.hypot(a, 1, b)); // the plane's up
// the turn taking n to +y (Rodrigues), applied to the mesh in the node's own frame by folding the node in first
const ax = [-n[2], 0, n[0]], s = Math.hypot(...ax), c = n[1], k = s ? ax.map(x => x / s) : [1, 0, 0], ang = Math.atan2(s, c), C = Math.cos(ang), Sn = Math.sin(ang), t1 = 1 - C;
const Rm = [t1*k[0]*k[0]+C, t1*k[0]*k[1]+Sn*k[2], t1*k[0]*k[2]-Sn*k[1], 0, t1*k[0]*k[1]-Sn*k[2], t1*k[1]*k[1]+C, t1*k[1]*k[2]+Sn*k[0], 0, t1*k[0]*k[2]+Sn*k[1], t1*k[1]*k[2]-Sn*k[0], t1*k[2]*k[2]+C, 0, 0, 0, 0, 1];
const mul = (A, B) => { const o = Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let q = 0; q < 4; q++) o[j * 4 + i] += A[q * 4 + i] * B[j * 4 + q]; return o; };
transformMesh(node.getMesh(), mul(Rm, M)); node.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]); for (let x = node.getParentNode(); x; x = x.getParentNode()) x.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]);
await io.write(dst, doc); console.log(pts.length, 'pieces; ground tilted', (ang * 180 / Math.PI).toFixed(1) + '°, levelled');
