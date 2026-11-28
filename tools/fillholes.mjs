// Close the holes in a generated model (Nov 28: Meshy's low-poly fence came with a slit along its wall, between the upper and lower
// courses, open on both faces). Edges used by one face only are found by place (seams split vertices), chained into loops, and each
// loop filled with a fan wound against its border, taking its corners' own map coordinates. node tools/fillholes.mjs in.glb out.glb
// LIST=1: list the loops (centre, extent, area, which way they face) and change nothing. ONLY=i,j,..: fill only those loops.
// TWO=i,..: those loops filled both ways round (a gap looked through from its far side). FLAT=1: the fill gets vertices of its own — the face's own normal, and each fan triangle one colour, its border corner's map
// coordinate (a fan across a loop spanning map islands smeared the map; the crypt, Nov 28). (Float models: before slim-gen3d.)
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [src, dst] = process.argv.slice(2), doc = await io.read(src), E = process.env, ONLY = E.ONLY ? new Set(E.ONLY.split(',').map(Number)) : null, TWO = new Set((E.TWO || '').split(',').filter(Boolean).map(Number));
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
  const A = p.getAttribute('POSITION'), I = p.getIndices(), key = i => A.getElement(i, []).map(v => Math.round(v * 5000)).join(','), rep = new Map(), K = [];
  for (let i = 0; i < A.getCount(); i++) { const k = key(i); K.push(k); if (!rep.has(k)) rep.set(k, i); }
  const cnt = new Map(), dir = new Map(), own = new Map(); // own: a border corner's own vertex (its map coordinate on this side of a seam)
  for (let i = 0; i < I.getCount(); i += 3) for (let j = 0; j < 3; j++) { const ia = I.getScalar(i + j), ib = I.getScalar(i + (j + 1) % 3), a = K[ia], b = K[ib], e = a < b ? a + '|' + b : b + '|' + a; cnt.set(e, (cnt.get(e) || 0) + 1); dir.set(e, [a, b]); own.set(e, [ia, ib]); }
  const next = new Map(), ownOf = new Map(); for (const [e, c] of cnt) if (c === 1) { const [a, b] = dir.get(e); next.set(b, a); ownOf.set(b, own.get(e)[1]); } // (the border run the other way)
  const tri = [...I.getArray()], seen = new Set(), add = { P: [], N: [], U: [] }, U = p.getAttribute('TEXCOORD_0'), NA = p.getAttribute('NORMAL'); let loops = 0, li = -1;
  for (const s of next.keys()) { if (seen.has(s)) continue; const L = []; let v = s; while (v !== undefined && !seen.has(v)) { seen.add(v); L.push(v); v = next.get(v); }
    if (v !== s || L.length < 3) continue; li++;
    const P = L.map(k => A.getElement(rep.get(k), [])); let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]); }
    if (E.LIST) { const c = [0, 1, 2].map(a => P.reduce((t, q) => t + q[a], 0) / P.length), ext = [0, 1, 2].map(a => Math.max(...P.map(q => q[a])) - Math.min(...P.map(q => q[a]))), nl = Math.hypot(nx, ny, nz) || 1;
      console.log(li, 'n' + L.length, 'c', c.map(x => x.toFixed(3)).join(','), 'ext', ext.map(x => x.toFixed(3)).join(','), 'area', (nl / 2).toFixed(4), 'faces', [nx / nl, ny / nl, nz / nl].map(x => x.toFixed(2)).join(',')); continue; }
    if (ONLY && !ONLY.has(li)) continue; loops++;
    for (let i = 1; i + 1 < L.length; i++) {
      if (!E.FLAT) { tri.push(rep.get(L[0]), rep.get(L[i]), rep.get(L[i + 1])); continue; }
      const q = [P[0], P[i], P[i + 1]], u = [q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]], w = [q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]];
      let n = [u[2] * w[1] - u[1] * w[2], u[0] * w[2] - u[2] * w[0], u[1] * w[0] - u[0] * w[1]]; const nl = Math.hypot(...n) || 1; n = n.map(x => x / nl);
      // (the fan is wound against the border: so its face looks the way the border's faces do — the cross product taken that way round)
      const uv = U.getElement(ownOf.get(L[i]) ?? rep.get(L[i]), []), base = A.getCount() + add.P.length / 3;
      for (const x of q) { add.P.push(...x); add.N.push(...n); add.U.push(...uv); } tri.push(base, base + 1, base + 2);
      if (TWO.has(li)) { for (const x of q) { add.P.push(...x); add.N.push(...n.map(v => -v)); add.U.push(...uv); } tri.push(base + 3, base + 5, base + 4); } } }
  if (E.LIST) continue;
  if (add.P.length) { const grow = (acc, extra) => { const a = acc.getArray(), b = new Float32Array(a.length + extra.length); b.set(a); b.set(extra, a.length); acc.setArray(b); };
    grow(A, add.P); if (NA) grow(NA, add.N); grow(U, add.U); for (const s of p.listSemantics()) if (!['POSITION', 'NORMAL', 'TEXCOORD_0'].includes(s)) throw new Error('fill FLAT: unhandled ' + s); }
  const was = I.getCount(); I.setArray(new Uint32Array(tri)); console.log(`${loops} hole(s) closed, ${(tri.length - was) / 3} triangles added; border edges ${[...cnt.values()].filter(c => c === 1).length}`);
}
if (!E.LIST) await io.write(dst, doc);
