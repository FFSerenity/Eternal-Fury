// Level a tree that stands on splayed roots (Nov 28, the person: the Pixal3D tree leans — Pixal3D builds the picture's ground
// tilted toward its camera, and the tree has no bottom face to stand it by): the roots' tips — in each of 24 directions round the
// trunk, the farthest-out low point — taken as where it meets the ground; the plane through them (least squares, the highest
// tips dropped as roots lifted off the ground) turned to the horizontal, the lowest tips then at y = 0.
// node tools/level-roots.mjs in.glb out.glb [lowFrac=0.3]
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { dequantize, transformMesh } from '@gltf-transform/functions';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [src, dst, lf] = process.argv.slice(2), LOW = +(lf || 0.3), doc = await io.read(src); await doc.transform(dequantize());
const nodes = doc.getRoot().listNodes().filter(x => x.getMesh()), V = [];
for (const n of nodes) { const M = n.getWorldMatrix(); for (const p of n.getMesh().listPrimitives()) { const A = p.getAttribute('POSITION'); for (let i = 0; i < A.getCount(); i++) { const v = A.getElement(i, []);
  V.push([M[0]*v[0]+M[4]*v[1]+M[8]*v[2]+M[12], M[1]*v[0]+M[5]*v[1]+M[9]*v[2]+M[13], M[2]*v[0]+M[6]*v[1]+M[10]*v[2]+M[14]]); } } }
const fitTips = V => { const ys = V.map(v => v[1]), y0 = Math.min(...ys), H = Math.max(...ys) - y0, low = V.filter(v => v[1] < y0 + LOW * H);
  const base = low.filter(v => v[1] < y0 + 0.5 * LOW * H), cx = base.reduce((s, v) => s + v[0], 0) / base.length, cz = base.reduce((s, v) => s + v[2], 0) / base.length;
  const SEC = 24, tips = Array(SEC).fill(null);
  for (const v of low) { const dx = v[0] - cx, dz = v[2] - cz, r = Math.hypot(dx, dz), k = Math.floor(((Math.atan2(dz, dx) + Math.PI) / (2 * Math.PI)) * SEC) % SEC;
    if (!tips[k] || r > tips[k].r) tips[k] = { r, v }; }
  return tips.filter(Boolean).map(t => t.v); };
const plane = P => { let S = Array(9).fill(0), T = [0, 0, 0]; for (const [x, y, z] of P) { const r = [x, z, 1]; for (let i = 0; i < 3; i++) { T[i] += r[i] * y; for (let j = 0; j < 3; j++) S[i * 3 + j] += r[i] * r[j]; } }
  const det = m => m[0]*(m[4]*m[8]-m[5]*m[7]) - m[1]*(m[3]*m[8]-m[5]*m[6]) + m[2]*(m[3]*m[7]-m[4]*m[6]), D = det(S); return [0, 1, 2].map(c => { const m = S.slice(); for (let r = 0; r < 3; r++) m[r * 3 + c] = T[r]; return det(m) / D; }); };
let tips = fitTips(V), [a, b, c] = plane(tips);
// drop the tips well above the plane (roots that curl up) and fit again
const res = tips.map(([x, y, z]) => y - (a * x + b * z + c)), sd = Math.sqrt(res.reduce((s, r) => s + r * r, 0) / res.length);
const kept = tips.filter((t, i) => res[i] < 0.8 * sd); [a, b, c] = plane(kept.length >= 6 ? kept : tips);
const n = [-a, 1, -b].map(x => x / Math.hypot(a, 1, b));
const ax = [-n[2], 0, n[0]], s = Math.hypot(...ax), k = s ? ax.map(x => x / s) : [1, 0, 0], ang = Math.atan2(s, n[1]), C = Math.cos(ang), Sn = Math.sin(ang), t1 = 1 - C;
const Rm = [t1*k[0]*k[0]+C, t1*k[0]*k[1]+Sn*k[2], t1*k[0]*k[2]-Sn*k[1], 0, t1*k[0]*k[1]-Sn*k[2], t1*k[1]*k[1]+C, t1*k[1]*k[2]+Sn*k[0], 0, t1*k[0]*k[2]+Sn*k[1], t1*k[1]*k[2]-Sn*k[0], t1*k[2]*k[2]+C, 0, 0, 0, 0, 1];
const rot = v => [Rm[0]*v[0]+Rm[4]*v[1]+Rm[8]*v[2], Rm[1]*v[0]+Rm[5]*v[1]+Rm[9]*v[2], Rm[2]*v[0]+Rm[6]*v[1]+Rm[10]*v[2]];
// after the turn: the kept tips' lowest quarter at y = 0, the trunk's foot back over the origin
const kt = (kept.length >= 6 ? kept : tips).map(rot).map(v => v[1]).sort((p, q) => p - q), ty = -kt[Math.floor(kt.length / 4)];
const RV = V.map(rot), bot = RV.filter(v => v[1] + ty < 0.1 * (Math.max(...RV.map(q => q[1])) + ty)), tx = -bot.reduce((s2, v) => s2 + v[0], 0) / bot.length, tz = -bot.reduce((s2, v) => s2 + v[2], 0) / bot.length;
const mul = (A, B) => { const o = Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let q = 0; q < 4; q++) o[j * 4 + i] += A[q * 4 + i] * B[j * 4 + q]; return o; };
const Tm = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, tx, ty, tz, 1];
for (const nd of nodes) { transformMesh(nd.getMesh(), mul(Tm, mul(Rm, nd.getWorldMatrix()))); nd.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]); for (let x = nd.getParentNode(); x; x = x.getParentNode()) x.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]); }
await io.write(dst, doc); console.log(tips.length, 'tips,', kept.length, 'kept; tilt', (ang * 180 / Math.PI).toFixed(1) + '°, levelled');
