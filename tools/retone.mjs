// Bring a model's colour to another's (Nov 28, the person: Meshy's headstones are too bright beside the rest — try the Comfy ones'
// colour): its base-colour map's brightness and colour matched to the reference model's map — mean and spread of brightness
// (Y) and of the two colour axes (Cb, Cr), over the painted pixels only (the atlas's black gaps left out and left black).
// The maps' layouts differ, so it is the tone that moves across, not the painting. node tools/retone.mjs in.glb ref.glb out.glb [K=1]
// ref may be the design picture instead (.png/.jpg): its pixels away from the flat background (taken from its corners) — the bones,
// Nov 28: Pixal3D's map came out darker and browner than the cream bones GPT drew.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [src, ref, dst] = process.argv.slice(2), K = +(process.env.K || 1);
const mapOf = async f => { const d = await io.read(f); const t = d.getRoot().listMaterials().map(m => m.getBaseColorTexture()).find(Boolean); return { d, t }; };
const ycc = (r, g, b) => [0.299 * r + 0.587 * g + 0.114 * b, -0.1687 * r - 0.3313 * g + 0.5 * b, 0.5 * r - 0.4187 * g - 0.0813 * b];
const stats = async t => { const { data, info } = await sharp(Buffer.from(t.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true }); const S = [[0, 0], [0, 0], [0, 0]]; let n = 0;
  for (let i = 0; i < data.length; i += 3) { const v = ycc(data[i], data[i + 1], data[i + 2]); if (v[0] < 4) continue; n++; for (let k = 0; k < 3; k++) { S[k][0] += v[k]; S[k][1] += v[k] * v[k]; } }
  return { data, info, m: S.map(s => s[0] / n), sd: S.map(s => Math.sqrt(Math.max(1e-6, s[1] / n - (s[0] / n) ** 2))) }; };
const imgStats = async f => { const { data, info } = await sharp(f).removeAlpha().raw().toBuffer({ resolveWithObject: true }), c = [0, 1, 2].map(k => data[k]), S = [[0, 0], [0, 0], [0, 0]]; let n = 0;
  for (let i = 0; i < data.length; i += 3) { if (Math.abs(data[i] - c[0]) + Math.abs(data[i + 1] - c[1]) + Math.abs(data[i + 2] - c[2]) < 40) continue; const v = ycc(data[i], data[i + 1], data[i + 2]); n++; for (let k = 0; k < 3; k++) { S[k][0] += v[k]; S[k][1] += v[k] * v[k]; } }
  return { m: S.map(s => s[0] / n), sd: S.map(s => Math.sqrt(Math.max(1e-6, s[1] / n - (s[0] / n) ** 2))) }; };
const A = await mapOf(src), sa = await stats(A.t), sb = /\.(png|jpe?g)$/i.test(ref) ? await imgStats(ref) : await stats((await mapOf(ref)).t), out = Buffer.from(sa.data);
for (let i = 0; i < out.length; i += 3) { const v = ycc(out[i], out[i + 1], out[i + 2]); if (v[0] < 4) continue;
  const w = [0, 1, 2].map(k => v[k] + K * ((v[k] - sa.m[k]) * sb.sd[k] / sa.sd[k] + sb.m[k] - v[k]));
  const rgb = [w[0] + 1.402 * w[2], w[0] - 0.34414 * w[1] - 0.71414 * w[2], w[0] + 1.772 * w[1]]; for (let k = 0; k < 3; k++) out[i + k] = Math.max(0, Math.min(255, Math.round(rgb[k]))); }
const img = await sharp(out, { raw: sa.info }).webp({ quality: 90 }).toBuffer(); A.t.setImage(img).setMimeType('image/webp');
await io.write(dst, A.d);
console.log(src.split('/').pop(), 'Y', sa.m[0].toFixed(1), '±', sa.sd[0].toFixed(1), '→', sb.m[0].toFixed(1), '±', sb.sd[0].toFixed(1), ' Cb', sa.m[1].toFixed(1), '→', sb.m[1].toFixed(1), ' Cr', sa.m[2].toFixed(1), '→', sb.m[2].toFixed(1));
