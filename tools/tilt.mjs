// base tilt of a slimmed prop: area-weighted normal of the downward faces near its bottom, and how much higher one side of the bottom sits
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
for (const f of process.argv.slice(2)) { const d = await io.read(f); const T = [];
  for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION'), I = p.getIndices(); for (let i = 0; i < I.getCount(); i += 3) T.push([0, 1, 2].map(k => a.getElement(I.getScalar(i + k), []))); }
  const ys = T.flat().map(v => v[1]), y0 = Math.min(...ys), H = Math.max(...ys) - y0; let acc = [0, 0, 0], area = 0;
  for (const t of T) { const u = t[1].map((v, k) => v - t[0][k]), w = t[2].map((v, k) => v - t[0][k]), c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], A = Math.hypot(...c);
    if (A && (t[0][1] + t[1][1] + t[2][1]) / 3 < y0 + 0.08 * H && c[1] / A < -0.5) { acc = acc.map((v, k) => v - c[k]); area += A; } }
  const n = acc.map(v => v / Math.hypot(...acc)), tilt = Math.acos(n[1]) * 180 / Math.PI;
  console.log(f.split('/').pop(), 'base normal', n.map(v => v.toFixed(3)).join(','), 'tilt', tilt.toFixed(1) + '°', 'H', H.toFixed(3)); }
