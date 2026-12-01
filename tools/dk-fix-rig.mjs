// The dark knight (黑骑士, Crimson Vanguard: Meshy 7.5 from a GPT sheet, remeshed to 20.8k triangles, rigged and animated in Meshy,
// exported with the Mixamo skeleton) — tools/zy-fix-rig.mjs's counterpart for him. His rig needs no weight moves: its helper bones (tabard
// front and back under the hips, thigh plates and knee bones under the thighs, scarf and plume under the head) all stay rigid with their
// parents, and none has its head on the floor. His gauntlets have a thumb and one finger chain (HandMiddle*) each.
// What it does:
//  - keeps the Meshy motions he uses (KEEP), named DK_<name>; the hips' travel over the clip taken out (loops join up in place, attacks
//    end where they began), the rise (Kneel_on_One_Knee_and_Stand) kept with its travel, stood on its last frame;
//  - merges the Unreal greatsword clips (tools/bl_dk_ue.py's output) by bone name, as DK_UE_<name>: their root motion is the game's
//    (src/dkroot.js), the poses keep none; the loops (UE_LOOP) have the little hip drift they carry taken out;
//  - his LED glow: an emissive texture (the mask from tools/dk-glow.py) on his material;
//  - the mesh simplified to 70% (20.8k -> ~14.6k triangles).
// Then: node tools/build-hero.mjs (textures, resampling, compression).
// Usage: [TRACK_IN=track.json ROOT_JS=src/dkroot.js] node tools/dk-fix-rig.mjs <in.glb> <out.glb> <ue clips.glb> [emissive.png] [albedo.png: the lines darkened under the glow]
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { simplify, weld } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import fs from 'node:fs';
const [src, dst, ueFile, emFile, baseFile] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src), root = doc.getRoot(), buf = root.listBuffers()[0];
// ---- the Meshy motions he keeps ----
const KEEP = new Set(['Sword_Judgment', 'Charged_Ground_Slam', 'Charged_Upward_Slash', 'Axe_Spin_Attack', 'Sword_Parry', 'Kneel_on_One_Knee_and_Stand',
  'Jump_and_Slam_Back_Down', 'Triple_Combo_Attack', 'Heavy_Hammer_Swing', 'Reaping_Swing', 'Fall_Dead_from_Abdominal_Injury', 'Relax_arms_then_strike_battle_pose', 'Arise']);
for (const a of root.listAnimations()) if (!KEEP.has(a.getName())) { for (const c of a.listChannels()) { const sm = c.getSampler(); c.dispose(); sm.dispose(); } a.dispose(); }
// ---- the Unreal clips, by bone name ----
const byName = new Map(root.listNodes().map(n => [n.getName(), n])), UE = new Set();
if (ueFile) { const ed = await io.read(ueFile);
  for (const ea of ed.getRoot().listAnimations()) { const a = doc.createAnimation('UE_' + ea.getName()); UE.add('UE_' + ea.getName());
    for (const ec of ea.listChannels()) { const node = byName.get(ec.getTargetNode().getName()); if (!node) continue; const es = ec.getSampler();
      const inp = doc.createAccessor().setType('SCALAR').setArray(es.getInput().getArray().slice()).setBuffer(buf);
      const out = doc.createAccessor().setType(es.getOutput().getType()).setArray(es.getOutput().getArray().slice()).setBuffer(buf);
      const sm = doc.createAnimationSampler().setInput(inp).setOutput(out).setInterpolation(es.getInterpolation());
      a.addSampler(sm).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(ec.getTargetPath()).setSampler(sm)); } } }
// ---- the hips' travel ----
// the Unreal guard stands his feet 0.14 m to his right of his spot (their middle, over the clip, measured on him): every Unreal clip moved
// over by that (they all start from the guard), the sword's track with them
const UE_AT = [0.14, 0];
const UE_LOOP = new Set(['UE_Idle', 'UE_Walk', 'UE_Run']), BYEND = new Set(['Kneel_on_One_Knee_and_Stand']);
const hips = root.listNodes().find(n => n.getName() === 'mixamorig:Hips');
for (const a of root.listAnimations()) {
  const name = a.getName(), ue = UE.has(name); a.setName('DK_' + name);
  const ch = a.listChannels().find(c => c.getTargetNode() === hips && c.getTargetPath() === 'translation'); if (!ch) continue;
  const t = ch.getSampler().getInput().getArray(), o = ch.getSampler().getOutput().getArray().slice(), n = t.length, T = t[n - 1] - t[0] || 1;
  const keep = BYEND.has(name) || (ue && !UE_LOOP.has(name)); // (the Unreal attacks: their travel is the root's, the hips keep their own sway)
  const dx = keep ? 0 : o[(n - 1) * 3] - o[0], dz = keep ? 0 : o[(n - 1) * 3 + 2] - o[2];
  for (let i = 0; i < n; i++) { const f = (t[i] - t[0]) / T; o[i * 3] -= dx * f; o[i * 3 + 2] -= dz * f; }
  if (ue && name !== 'UE_Walk' && name !== 'UE_Run') for (let i = 0; i < n; i++) { o[i * 3] += UE_AT[0]; o[i * 3 + 2] += UE_AT[1]; } // (stood on his spot; the walk and run cycles are already)
  if (BYEND.has(name)) { const ex = o[(n - 1) * 3], ez = o[(n - 1) * 3 + 2], bx = o[0], bz = o[2]; for (let i = 0; i < n; i++) { o[i * 3] -= ex - bx; o[i * 3 + 2] -= ez - bz; } } // (he ends on his spot)
  ch.getSampler().getOutput().setArray(o);
  console.log(('DK_' + name).padEnd(40), (t[n - 1]).toFixed(2) + 's', 'drift', dx.toFixed(2), dz.toFixed(2));
}
// ---- his rest (待命): the Unreal Flex clip — he drives the sword point-down into the ground beside him, leans on it with his arms
// crossed, and takes it up again — cut in three: DK_Rest_In (0-5.1 s: the sword planted, a gesture, settled), DK_Rest (5.1-7.2 s,
// played there and back: a still stretch, only his breath, so it loops without a seam), DK_Rest_Out (9.8 s to the end: the sword
// pulled up and back on his shoulder). The sword's own track for them is in src/dkroot.js (DK_TRACK, DK_REST_SPAN)
const sub = (srcA, name, t0, t1, pp) => { const out = doc.createAnimation(name);
  for (const c of srcA.listChannels()) { const sm0 = c.getSampler(), t = sm0.getInput().getArray(), v = sm0.getOutput().getArray(), k = sm0.getOutput().getElementSize();
    // (the exporter keeps only the keys where a channel changes: the value at each end is worked out between the keys either side)
    const at = x => { let i = 0; while (i < t.length - 1 && t[i + 1] <= x) i++; const j = Math.min(t.length - 1, i + 1), f = t[j] > t[i] ? Math.min(1, Math.max(0, (x - t[i]) / (t[j] - t[i]))) : 0;
      const a = Array.from(v.slice(i * k, i * k + k)), b = Array.from(v.slice(j * k, j * k + k)); if (k === 4 && a.reduce((s, x, n) => s + x * b[n], 0) < 0) for (let n = 0; n < 4; n++) b[n] = -b[n];
      const r = a.map((x, n) => x + (b[n] - x) * f); if (k === 4) { const l = Math.hypot(...r); for (let n = 0; n < 4; n++) r[n] /= l; } return r; };
    const pts = [[t0, at(t0)]]; for (let i = 0; i < t.length; i++) if (t[i] > t0 + 1e-4 && t[i] < t1 - 1e-4) pts.push([t[i], Array.from(v.slice(i * k, i * k + k))]); pts.push([t1, at(t1)]);
    const times = [], vals = []; for (const [x, val] of pts) { times.push(x - t0); vals.push(...val); }
    if (pp) for (let q = pts.length - 2; q >= 0; q--) { times.push(2 * (t1 - t0) - (pts[q][0] - t0)); vals.push(...pts[q][1]); }
    const inp = doc.createAccessor().setType('SCALAR').setArray(new Float32Array(times)).setBuffer(buf), o = doc.createAccessor().setType(sm0.getOutput().getType()).setArray(new Float32Array(vals)).setBuffer(buf);
    const sm = doc.createAnimationSampler().setInput(inp).setOutput(o).setInterpolation(sm0.getInterpolation());
    out.addSampler(sm).addChannel(doc.createAnimationChannel().setTargetNode(c.getTargetNode()).setTargetPath(c.getTargetPath()).setSampler(sm)); }
  console.log(name, 'made', out.listChannels().length, 'channels'); };
const flex = root.listAnimations().find(a => a.getName() === 'DK_UE_Flex'); let FLEX_SHIFT = null;
// he steps aside from his spot to lean on the sword (~1 m): the hips' slow travel over the clip (a moving average over 0.8 s, from where
// they start) taken out, so he leans on it where he stands (the ring under him); the same shift taken off the sword's track (TRACK_IN,
// rewritten into ROOT_JS's DK_TRACK) — his quick sways kept
if (flex) { const ch = flex.listChannels().find(c => c.getTargetNode() === hips && c.getTargetPath() === 'translation');
  if (ch) { const t = ch.getSampler().getInput().getArray(), o = ch.getSampler().getOutput().getArray().slice(), n = t.length, W = 0.4;
    const avg = (x, k) => { let s = 0, c = 0; for (let i = 0; i < n; i++) if (Math.abs(t[i] - x) <= W) { s += o[i * 3 + k]; c++; } return s / Math.max(1, c); };
    const x0 = avg(t[0], 0), z0 = avg(t[0], 2), shift = x => [avg(x, 0) - x0, avg(x, 2) - z0];
    for (let i = 0; i < n; i++) { const [dx, dz] = shift(t[i]); o[i * 3] -= dx; o[i * 3 + 2] -= dz; } ch.getSampler().getOutput().setArray(o);
    FLEX_SHIFT = shift; console.log('Flex: hips travel out, at most', Math.max(...Array.from({ length: n }, (_, i) => Math.hypot(...shift(t[i])))).toFixed(2), 'm'); } }
// the sword's tracks (TRACK_IN: tools/bl_dk_ue.py's, as it wrote them into ROOT_JS's DK_TRACK) moved with the clips: every Unreal clip
// by UE_AT, Flex by its hips' slow travel too; each line of DK_TRACK rewritten
if (process.env.TRACK_IN && process.env.ROOT_JS) { const TT = JSON.parse(fs.readFileSync(process.env.TRACK_IN, 'utf8')); let js = fs.readFileSync(process.env.ROOT_JS, 'utf8');
  for (const [k, T] of Object.entries(TT)) { for (let f = 0; f < T.length / 7; f++) { const [dx, dz] = k === 'Flex' && FLEX_SHIFT ? FLEX_SHIFT(f / 30) : [0, 0]; T[f * 7] += UE_AT[0] - dx; T[f * 7 + 2] += UE_AT[1] - dz; }
    const i0 = js.indexOf(`  DK_UE_${k}:`, js.indexOf('export const DK_TRACK')); if (i0 < 0) { console.warn('no track line for', k); continue; } const i1 = js.indexOf('\n', i0) + 1;
    js = js.slice(0, i0) + `  DK_UE_${k}: [${T.map(v => v.toFixed(4)).join(', ')}],\n` + js.slice(i1); }
  fs.writeFileSync(process.env.ROOT_JS, js); console.log('DK_TRACK moved:', Object.keys(TT).join(' ')); }
if (flex) { sub(flex, 'DK_Rest_In', 0, 5.1); sub(flex, 'DK_Rest', 5.1, 7.2, true); sub(flex, 'DK_Rest_Out', 9.8, 11.96);
  for (const c of flex.listChannels()) { const sm = c.getSampler(); c.dispose(); sm.dispose(); } flex.dispose(); }
// ---- the glow ----
if (emFile) { const m = root.listMaterials()[0], tex = doc.createTexture('emissive').setImage(fs.readFileSync(emFile)).setMimeType('image/png');
  m.setEmissiveTexture(tex).setEmissiveFactor([1, 1, 1]);
  if (baseFile) m.getBaseColorTexture().setImage(fs.readFileSync(baseFile)).setMimeType('image/png'); }
await MeshoptSimplifier.ready;
await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0.7, error: 0.002, lockBorder: false }));
await io.write(dst, doc);
console.log(dst, root.listAnimations().length, 'clips');
