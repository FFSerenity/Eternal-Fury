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
// Usage: node tools/dk-fix-rig.mjs <in.glb> <out.glb> <ue clips.glb> [emissive.png] [albedo.png: the lines darkened under the glow]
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
const UE_LOOP = new Set(['UE_Idle', 'UE_Walk', 'UE_Run']), BYEND = new Set(['Kneel_on_One_Knee_and_Stand']);
const hips = root.listNodes().find(n => n.getName() === 'mixamorig:Hips');
for (const a of root.listAnimations()) {
  const name = a.getName(), ue = UE.has(name); a.setName('DK_' + name);
  const ch = a.listChannels().find(c => c.getTargetNode() === hips && c.getTargetPath() === 'translation'); if (!ch) continue;
  const t = ch.getSampler().getInput().getArray(), o = ch.getSampler().getOutput().getArray().slice(), n = t.length, T = t[n - 1] - t[0] || 1;
  const keep = BYEND.has(name) || (ue && !UE_LOOP.has(name)); // (the Unreal attacks: their travel is the root's, the hips keep their own sway)
  const dx = keep ? 0 : o[(n - 1) * 3] - o[0], dz = keep ? 0 : o[(n - 1) * 3 + 2] - o[2];
  for (let i = 0; i < n; i++) { const f = (t[i] - t[0]) / T; o[i * 3] -= dx * f; o[i * 3 + 2] -= dz * f; }
  if (BYEND.has(name)) { const ex = o[(n - 1) * 3], ez = o[(n - 1) * 3 + 2], bx = o[0], bz = o[2]; for (let i = 0; i < n; i++) { o[i * 3] -= ex - bx; o[i * 3 + 2] -= ez - bz; } } // (he ends on his spot)
  ch.getSampler().getOutput().setArray(o);
  console.log(('DK_' + name).padEnd(40), (t[n - 1]).toFixed(2) + 's', 'drift', dx.toFixed(2), dz.toFixed(2));
}
// ---- the glow ----
if (emFile) { const m = root.listMaterials()[0], tex = doc.createTexture('emissive').setImage(fs.readFileSync(emFile)).setMimeType('image/png');
  m.setEmissiveTexture(tex).setEmissiveFactor([1, 1, 1]);
  if (baseFile) m.getBaseColorTexture().setImage(fs.readFileSync(baseFile)).setMimeType('image/png'); }
await MeshoptSimplifier.ready;
await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0.7, error: 0.002, lockBorder: false }));
await io.write(dst, doc);
console.log(dst, root.listAnimations().length, 'clips');
