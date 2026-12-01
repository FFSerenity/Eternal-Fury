# 唤魂墓穴 · Design notes

Living notes for features that are agreed or still being discussed. Implemented features are described in README.md.

## Rule: the summoner only raises skeletons
The summoner can only raise skeleton-type summons. When other monster species are added later, their corpses rise as the
skeleton of the corresponding class and grade, never as the monster itself.

Plan:
- Every monster maps to a **skeleton class** by its combat role:
  heavy melee → 骷髅战士 · nimble melee → 骷髅小兵 · ranged → 骷髅弩手 · caster → 骷髅法师.
- Every monster has a **tier (品级)** by its strength: 一阶 · 二阶 · 三阶 · 四阶. Raising it gives a skeleton of that tier;
  the tier raises base stats. Example: goblin archer → 一阶骷髅弩手, ogre → 三阶骷髅战士.
- Elite affixes stay a separate layer (e.g. 三阶冰火骷髅战士).
- Why: the collection stays focused on skeletons, new monster types only add enemy variety (no new summon art),
  and deeper areas give stronger versions of the same skeletons. Tier is a second axis for fusion.

## Proposal (under discussion): cross-class fusion → advanced classes
KayKit Skeletons and Adventurers share one rig, so Adventurers helmets, hats, hoods and dual weapons can be attached to
skeleton bodies: new classes get a distinct look without new art.

| Recipe | New class | Role | Look |
|---|---|---|---|
| 战士 + 小兵 | 骷髅狂战士 | dual axes, fast heavy melee, built-in whirlwind | barbarian headgear + two axes (dual-wield anims exist) |
| 战士 + 法师 | 死亡骑士 | tank with an aura (party damage reduction or life steal) | knight helmet + two-handed sword |
| 战士 + 弩手 | 骷髅守卫 | big shield blocks incoming arrows / fireballs, taunts at range | square shield + crossbow |
| 小兵 + 弩手 | 骷髅刺客 | throwing knives + stealth lunge | rogue hood + two daggers |
| 小兵 + 法师 | 骷髅巫刃 | melee hits carry elements | sword + wand |
| 弩手 + 法师 | 秘法射手 | elemental volleys, area damage | mage hat + heavy crossbow |

Later: two advanced classes fuse into a top tier such as 巫妖 (lich).

Open questions:
1. Guaranteed or chance? (suggested: guaranteed, both parents ≥ Lv10, as a ritual milestone; affixes still follow the
   elite fusion rules)
2. Level / skill points / gear of the result? (suggested: average level, all skill points refunded into the new tree,
   gear back to the bag)
3. Recipes public or discovered? (suggested: a 图鉴 with ??? entries and a hint like「沉重与迅捷的结合……」)
4. Own weapon types per advanced class (dual axes, daggers, two-handed swords…)? More to collect, but a wider loot pool.

## Implemented: same-class fusion (for reference)
normal + normal → 12% elite · normal + elite → 45% inherit an affix · elite + normal → 15% strengthen an owned affix ·
elite + elite → each partner affix: add (2nd 35%, 3rd 20%, max 3) or strengthen if owned (40%, max Ⅲ).

## 机枪骷髅 / Gunner Skeleton (easter egg for now)
- Planned as a later cross-class fusion unit. For now: the coffin to the right of the camp's crypt hides the epic weapon
  噬魂机枪 / Soul Reaper Gatling (once per save; faint purple motes hint at it). Click the coffin → the summoner walks over,
  it bursts open and the gun drops.
- Only a Skeleton Minion can equip it; while equipped the minion becomes a Gunner Skeleton: ranged (6.5 m), holds its
  ground like the other ranged summons, sustained fire (~8 rounds/s, each ~21% of a stab; one damage number per 3 rounds;
  crit from the minion tree; affix effects on every 6th round). Lunge / chain don't apply while it holds the gun.
- Its own look (a new unit, not just a weapon swap): olive helmet with purple goggles, bandolier, ammo pack with a glowing
  drum, 12% taller; own portrait. The KayKit accessory parts (warrior helmet, rogue hood / cape) made it read as the
  existing warrior / archer, so these pieces are built in code (gun.js) in the same style and hung on the shared rig.
- New quality tier 史诗 / Epic (purple). Epic items can't be smelted.
- Own skill tree (shown instead of the minion's while it holds the gun; points stay where they were spent; no attack
  speed in it — the minion's Haste doesn't apply to the gun): Grenade (innate; lobbed at the spot that catches the most
  enemies, an elite counts double, a lone normal enemy isn't worth one), AP Rounds (each round stacks −1 armour and +0.6%
  damage taken from everyone, up to 8/rank, fades 3 s after the firing stops), Dig In (unlock: with 3+ enemies or an elite
  close, becomes a turret — sandbags, tripod, rune ring — immobile, unstoppable, faster fire, more damage and range, less
  damage taken), Cluster Grenade (unlock: bomblets). Base: life +40%, armour +8 over a minion of the same level.

## 魂契 / Soul Pact mode (first playable, Nov 2026)
A separate mode with its own save (start screen). The fun to find: one summon you raise by hand and that is the centre of every fight.
- Barrels / crates / urns / kegs / trunks (loot.js): click or tap one, the summoner walks to it — or the Sentinel's blows (its swings and
  every skill that lands near one: PH.strike, arcHit, the leap, the whirl, Sunder, the Paladin's leap and Judgement) or a bone spear
  (it stops on the box) break it, hitBoxes(x, z, r, face, half); it bursts — its instance shrunk away, its cell walkable again, the prop
  cut at load into 12 pieces (six wedges round its middle, upper and lower) that fly out, tumble, bounce and shrink away: 20% an item
  (white 55 / blue 32 / yellow 11 / purple 2%), 35% 魂能 1 + 0.4·level (an urn: 15% an item, 60% 魂能 2 + 0.5·level, clay-coloured
  dust; a trunk: 75% an item, better odds). The barrels, crates and urns are generated models (Qwen Image → Pixal3D / TRELLIS.2 in Comfy,
  slimmed to 2-5k triangles with tools/slim-gen3d.mjs PROP=1 and packed into assets/gen_props.glb with tools/pack-props.mjs; base-colour
  texture only), scaled at placement to a height (loot.js PROP_H) ±8%. The generator builds a model in its picture's view, so it comes
  out leaning 14-31° toward where the camera was and turned 30-45°: PROP=1 stands it level (its base — the downward faces at the bottom,
  by area — turned to face straight down; AXIS=1 for the round ones, barrels, urns and the relic stand: on the line through the middles
  of its footprint low and high), squares it up (the turn whose footprint fits the smallest rectangle, the longer side along x, the
  side that faced the camera toward +z; FRONT=1: the rack's hooks toward +z), then sets its base on y 0, centred. Square props stand
  along the walls (a quarter turn, ±4.6° off).
- No chests: display stands (Nov 2026) — one item on each, in plain sight, nothing to gamble on. In the crypt a stand takes the place of
  a border prop now and then (weight 0.85 of 12.2), facing into the room, and a bigger room (5×5+) has one in its middle 25% of the time:
  about 5 a floor (the chests were under 2); every stand is square to the walls (one in a room's middle faces +z). The item is rolled when the floor is made (white 12 / blue 42 / yellow 32 / purple 12 / red
  2%; 15% of stands better: blue 20 / yellow 46 / purple 26 / red 8%) and decides the stand: a weapon on a weapon rack (60%, only along the
  far walls, where its hooks face the camera), purple and red on the relic stand or the crypt altar, the rest on a stone plinth. It
  floats upright over the stand, turning slowly, its glow and its light column standing on the stand's top (a rack: it lies across the
  hooks, still); kept to 0.95 m on its longest side (1.05 on a rack). Click the stand, or walk up to it: picked up within 1.65 m, no drop
  sound. The ruin in the wilds has one in its middle, square to its walls, facing +z. Item level = the floor (the wilds: the deepest floor
  reached). Bosses (魂契): purple-or-red (red 45%), purple-or-yellow, yellow-to-red, blue-or-
  yellow, +1 (yellow / purple) for each round of the four already done (at most 3), and 40 + 8·(level+1) 魂能 into the vessel.
- From the 5th floor down monsters take a step up in life (data.js DEEP_HP: ×2.5 at floor 5, +4% of that per floor after; by the floor or
  wilds zone they were made for, else their level; champions and bosses on top of their own multipliers): by then the Sentinel has 25-30+
  Fury and real gear, and they died to one blow. At floor 5 with ~30 Fury and blue/yellow gear: a minion 1-2 blows, a warrior 5-10, a
  champion warrior 15-28 (greatsword and mace fewest, the sword most).
- Monsters move at 60% speed, and the slow kinds (warrior, archer, mage) are brought up to 90% of a minion (minion ~2.6 m/s, the rest ~2.4);
  the summoner (3.45 m/s) outruns everything; the skeleton walks slow and heavy (sword & shield 1.55 m/s, greatsword 1.75; never hurries,
  no run yet) and blinks back beside the summoner at 10 m (15 m while it has a target), half the usual distance.
- 召唤 (E): no cooldown, 10 mana, 1.5 s cast (rune circle), then the skeleton rises (Mixamo Zombie Stand Up at its own pace, ~3 s). The skill stays at
  level 1 (Nov 2026: no more levels; old saves get the 魂能 they spent back, pactMigrate).
- 战魂 (Fury): kills by the skeleton's own hand (elite 4, warrior 2, others 1); stack n needs 3 + ⌊0.6n⌋ kills up to 25 (245 in all: every Fury
  skill quickly), then 18 + ⌊1.2(n−25) + 0.045(n−25)²⌋ (25→50 ≈ 1 000, 50→75 ≈ 3 100, 75→100 ≈ 6 700; poured 魂能 pays the same, Nov 2026). Per stack: +6% damage
  and +4% attack speed up to 25, then +3% and +1.5% (pact.js furyBonus: at 40 Fury about a quarter less damage per second than the old
  straight line, at 50 over a third less — gear multiplies it again), +2% move speed (cap +30%), +2.5% life, +0.4% evasion (cap +12%).
  Death: all stacks gone, summon again.
- 唤魂 → 魂能: minion 1, archer / mage 2, warrior 3, ×(1 + 0.25 per level above 1), elite ×3, boss ×12. The souls fly across the screen
  into the 魂瓶 (soul orb; soulvessel.js — bottom centre and smaller on a wide screen, above the skill buttons on the right on an upright
  phone, where the boss bar keeps to the left of it; the way-down button moves above it; a phone lying down puts the number on the
  cradle's foot and lets the orb sink into the strip an iPhone keeps for its home bar): a glass globe held up by a hooded skeleton in a
  gothic cradle — painted art (made by the owner with an image generator) cut by tools/cut-orb.py into the art with the sphere cut out (the
  figure's head and hands, the claws stay in front), its runes / eyes / gem as a mask, and the liquid's light on the figure as another mask
  that comes up as it fills; the glass and liquid (waves, swirls, bubbles, a ghost skull drifting in the empty part) are drawn under it.
  The liquid is full at 100; past that it burns brighter (a white core, a bigger halo) and the runes / eyes / gem change colour as each
  layer fills — 100 / 200 / 300 / 400 more: azure, gold, violet, crimson, the crest's colours (cyan before); pouring takes them back.
  Held (the globe, E, or the summon button —
  "灌注 / Pour" while the skeleton is out), it pours into the skeleton: souls stream from its top into its chest, it brightens (soul light
  +0.45 at full, after 1.6 s of pouring, wisps seeping out) and gains kill progress at 2.5 魂能 a kill (INFUSE in pact.js) — a stack
  fills in 0.7 s whatever its size. Harvesting every corpse gives about half as many stacks again as the kills themselves.
- Skeleton at level L: life (230 + 40(L−1)) × style, damage (16 + 4.5(L−1)) × style, armour 18 + 3(L−1) + style; taunts within 6 m; never staggered.
  Sword & Shield: life ×1.3, armour +14, evasion 32%, attack every ~1.4 s, narrow arc. Greatsword: damage ×1.5, evasion 16%, ~2 s, wide arc, knock-back.
  Mace & Shield (圣骑士 Paladin, SETS.PAL): life ×1.4, armour +18, damage ×1.05, evasion 24%, ~1.6 s, knock-back 2; fights on the sword &
  shield clips. Blunt (units.js damage, foes.js foeGuard): a knight's shield doesn't stop it (the blow goes through whole and the knight
  staggers 0.35 s, "破盾"), only half of the target's armour counts, +25% against armour 15+. Smite: every third swing a pillar of light
  comes down where the target stood — 60% damage to all within 1.7 m and a 0.5 s stun (holy.js).
  Its look (the reference board "Skeleton Paladin · Holy Radiance"): in the shader (gfx.js uHoly) the black plate turns polished silver — a
  floor / dark horizon / bright sky mirrored in it — and its raised filigree gold; the cloth (grey and not metal in the metalness map: the
  hanging front skirt) worn ivory linen with a gold cross drawn in the rest pose's own space (vB), so it moves with the cloth; bone and
  leather (warm in the texture) stay as they are; the mace and shield silver with gold where they are bright. The crest is white before its
  first tier, the eyes and soul light gold (uSoulC, softer than the cyan: it would burn the silver out to white), a halo floats level over the
  crest, a slow rune circle of light lies under its feet, motes drift up off it. Swing trail gold.
  Skills as the Paladin (skillView: own names and texts): Hammer Leap (instead of Charge; 3.5–9 m, 8 s): the overhead swing (SNS_Atk2) lets
  the mace go at its forward point — it flies end over end at 22 m/s (the hand empty), strikes ×1.2 and stuns 1.6 s, bounces up to hang
  over the target turning; then SNS_Leap (a jump in place, the weapon overhead at the top, a crouching smash on landing; the travel is
  moved by hand, the landing spot following the target until take-off): at the top the mace flies back into the raised hand, and where it
  lands a burst of light — ×1.5, thrown back, 0.8 s stun within 2.6 m. Holy Rebound (圣盾反弹) = the same shield block, but its counter has no swing: the shield's light flares round its body (a dome of light, a ring
  racing out, Judgement's energy burst for a sound), what stands close all round is thrown back, and a bolt of light flies straight; Blessed Hammers (instead of Whirlwind; 2+ within 3 m, 11 s): a prayer (SNS_Cast), then three spectral maces (the mace model
  in gold, a glowing shell) wheel round it for 6 s — 3.1 rad/s, each swinging in and out between ~0.9 and 2.8 m, tumbling end over end —
  each striking what it passes for 50% (once per hammer per enemy every 0.5 s) while it fights on; Judgement (instead of Sundering
  Strike): the roar becomes a burst of light, the mace fills with holy flame, and the blow brings a pillar of light down 1.3 m in front —
  ×3 and a 1.2 s stun within 3.5 m, then two more rings (to 5.2 / 6.8 m: 60% / 40%, short stuns), consecrated ground; non-elites under
  25% are put down; Aura of Light (instead of Life Steal, passive, 25 Fury; holy.js auraTick / auraHeal): a ring of gold 7 m round it on the
  ground; 10% of the damage it deals heals every one of its side inside (the summoner and itself, each the full amount), and each wears a
  shield of light (u.barrier, spent in damage() after the mech's shield; gold numbers when it soaks) — at most 20% of its own life, filling
  over 4 s once 2.5 s untouched, healing past full poured into it, fading out of the aura; shown as a faint dome (an upright egg on the
  Sentinel) that flares where it is struck. Gear life steal still heals only the Sentinel.
- Bearing: a dazed stand (Mixamo Idle, elbows eased out and forearms leaning slightly in), a brutal walk with sword & shield, the briefcase walk with the greatsword
  and with the mace (the Paladin's calm, upright walk; its mace held out nearly level, the head a little up, while it stands or walks) — no guard stance (that waits
  for a defence skill) and no run yet, straight from the walk into its swings;
  it stands upright like Mixamo's own mannequin (clips retargeted from Y Bot); the retarget left the Meshy rig with its feet tipped ~21° toe-up
  and its neck craned forward (the torso leaning back against it), so a fixed per-bone turn is baked into every clip at load (assets.js
  POSTURE: feet toe-down 21°, Spine +6°, Spine2 −11°, Neck −15°, Head −3°) and the stand is tipped 4° forward about the ankles (LEAN: the
  hips' turn and place, the feet turned back flat) — upright, hips over the feet, soles flat;
  the shield hangs point-down along the leg when the arm is lowered;
  the greatsword drags along the floor behind it (sparks), and no blade sinks into the ground. It cannot be shoved or knocked back by anyone.
- Its swings leave a trail and sound like blades: the air swells while the blade gathers speed and a swish peaks at its fastest moment in
  each clip (3 light and 4 heavy swishes, picked at random so they don't repeat), louder than the cut when a blow lands (one per swing).
  What a blow sounds like depends on what it hits: plate (squires, templars, headsmen, mechs, stone-skinned champions — `plated()` in
  units.js) rings under a sword and clangs under the mace; on anything else the sword's cut is Kenney's slice-and-ring mix
  (tools/mix-blades.py) and the mace a blunt thud. The greatsword has its own heavy hit on everything.
- Sounds made with Stable Audio 3 Medium (ComfyUI, local) and picked by ear on a sound-test page (old vs new, level-matched):
  swishes, hits, blocks (a blade caught: a sharp clang; a mace or a brute's blow: a dull one), the greatsword's fire (the blade catching,
  its burning swing, the fire blast), the leap's landing, Judgement's burst, Blessed Hammers (the cast rings out over the 6 s, and each
  time a hammer comes round it cuts the air), a champion's poison cloud and thunderclap, and the robber's smoke step (a shadow whoosh).
  Round 2 (some takes generated by the user): the charge and the leap rush past with a whoosh of torn air (its loudest moment on arrival;
  the greatsword's leap: just after it springs off, dying away over the flight);
  the sword's sunder opens with a skeleton's war cry and a burst of fire, the paladin's (Judgement) with its own roar alone; holy light
  sounds when the Aura of Light comes on at 25 Fury; the greatsword's blade gathers its fire (a charge, then a flame held as
  a loop while it burns: loops are .wav, since mp3 pads its ends with silence).
  The light swings are the three new swishes plus one of the old ones (artisticdude's), so they repeat less.
  Enemies' melee blows swish too, with the same swings: a small one's (cls imp) quiet and pitched a little up, a big one's (brute, boss)
  at full weight and pitched down; they fade out past ~16 m from the summoner. Bats bite without a swish; summons stay quiet.
- Monsters' sounds (round 3, loaded in every mode): a cry by kind — the living (a soldier's shout; templars, headsmen and berserkers
  bellow), the crypt's skeletons (4 hisses), bats, ghosts and wraiths, and each tech boss its own roar (the mech's the heaviest). The
  first of a pack to notice you cries out (one voice per kind every 2.5 s, so a whole pack is one cry); a bat shrieks as it dives back
  in (at most every 4 s); a berserker bellows as it whirls or goes berserk; a boss roars on its entrance and when it rages. Shots: bow
  (4), crossbow bolt (4), thrown axe (2), fireball (3), the exorcist's holy fire (2), ghosts' soul-fire (3), each cut to start near its
  first strong sound so it lands on the release. Cries and shots, like the enemies' swings, fade out past ~16 m from the summoner.
- The summoner's sounds (round 4, every mode): Raise — the spell's hum once as it is cast, then for each corpse (they go one after another,
  0.16 s apart) a short burst of its soul torn out, pitched apart each time so many corpses stay a quick flurry; the soul's whoosh as it
  leaves. 魂契's harvest shows the soul standing up out of the corpse again (pale, glowing, the crypt's Resurrect clip at ×2 — units.js
  soulRise), and only then do its souls fly into the vessel; a bat's (another rig) goes straight in. Each soul landing in the vessel is one of six
  little drops cut from one take, a run of them climbing a step at a time (like coins). Pouring into the Sentinel: a stream of souls held as
  a loop while it pours (pour.wav), the Sentinel drinking at once and then now and then (at most every 0.65 s; cut to start at its full swell). Party full in the crypt: the soul flies off
  (whoosh) and is drunk by the summoner.
- Loot: only epic (a crisp gem's ding) and legendary (a softer, warmer chime) make a sound, as they land; nothing below.
- Gear panel: picking up, putting down, equipping, taking off — one handling clink; into the forge — a clank and a breath of embers; the
  forge's roll — fire and tumbling metal over the ~2 s of the reel (its old ticks are gone), then the reveal as before.
  Every recorded sound falls back to its old synth while it loads. Still synth: whirlwind (kept by choice), ice, the summon circle, Mend.
  Swings: sword & shield Atk2 / Atk3, greatsword Atk2 / Atk3 / Atk4 (not the pommel strike, nor the high sweep that passes over small heads); each
  lands when the blade passes closest to a body 1.5 m in front.
- Skills, one per crest tier and one past it: they wake at 5 / 10 / 15 / 20 / 25 战魂 and are lost with them; used on its own (pactskills.js, effects pactfx.js).
  Charge (3.5–8 m, 8 s): sword & shield drops into its low guard stance and drives straight in behind the shield with a long rush of air,
  barging aside what is in the way, and ends by fanning the shield up overhead (a blend from the guard pose to SNS_Combo's shield-high frame) that knocks the target down and pops it off its feet (the blend eases out: the shield is up in a few frames, held a moment, then a quick return); the greatsword leaps in a
  long arc like the crypt's warriors and splits the ground where it lands.
  Block / Parry (passive; the shield takes blows from any side, the parry only from the front; +1% per Fury stack past 10, at most +20%):
  sword & shield blocks 30% (−80%, missiles stopped whole), the greatsword parries 25%
  (−60%); each earns a counter slipped in between its swings — the guard pose for a beat, then sword & shield cuts down and a crescent of
  qi flies ~10 m straight (at the shooter, if it stopped a missile) with a burning whoosh, the greatsword sweeps 180° (GS_Spin) and a half-moon
  of qi fans out ~4.5 m.
  Whirlwind (3+ within 2.5 m, 10 s): two cuts all around, each flinging eight crescents of qi outward that cut what they meet out to
  ~5.5 m at half damage.
  Life Steal (passive, 25 Fury): 10% of the damage it deals heals it, shown as one green number every half second.
  Sundering Strike (15 s): sword & shield roars — rings of force race out, a column of light, the nearest are thrown back — then its
  sword catches fire and the burning blow sends a wave of fire with scorched cracks down a 5.5 m cone; the greatsword fills its blade with
  fire from the hilt up and sweeps (GS_Combo), fire rolling out all round in three full rings, each farther than the last (5.5 / 7.6 /
  9.8 m; the 2nd and 3rd hit what stands beyond the one before for 60% / 40%). Non-elites left under 25% are cut down.
- Its helmet crest shows its 战魂 (Fury from its own kills, lost when it falls): as modelled below 5, then dyed in the gear colours —
  5 blue, 10 gold (glowing, sparks), 15 violet fire, 20 crimson fire (flames running out along the fin, a halo, embers); the swing trail
  takes the same colour. The summon skill doesn't level (its strength is 战魂 and gear); 魂能 is poured in as 战魂 instead.
- The summoner's Bone Spear does half damage here and the summoner levels at 60% speed: support, heal (Mend), harvest.
- Not yet: more weapon styles (axe and spear are modelled; a two-handed mace / axe, dual wield, mixed), skills you choose or aim,
  a second skeleton, using the extracted root motion (lunges / leaps that travel).

- Its soul light (魂光) also shows its 战魂, one step every 10 stacks up to 100: the cyan of its eyes shining out of it from inside.
  10+ the bones glow from within (tinted toward the light, not burnt white), lights in the ribcage / skull / pelvis show through the gaps,
  the eyes burn brighter; 30+ a cyan edge; 40+ wisps rise off it; 50+ the light moves up through it in bands; 60+ a glow on the ground and
  trails from the eyes; 70+ the seams of the black armour light up; 80+ soul fire licks off the shoulders and skull; 90+ an aura around
  it; 100: white-hot at the core, two streams of light spiralling round it, a ring of soul force pulsing out every 2.4 s (assets.js soulTick,
  the shader's uSoul). (Damage and attack speed per stack slow down past 25: see furyBonus.)
- Gear (魂契 only): drops and the forge give the Sentinel's own gear — a greatsword (two hands: the shield slot is locked while it is
  held; putting one in sends the shield back to the bag), a sword, a mace, and a shield; two slots as before. The weapon sets the style
  (greatsword → 大剑, mace → 圣骑士, sword or none → 剑盾); with no shield there is no blocking. Qualities: white, blue (1 extra line), yellow (2),
  purple (3), red 传说 (4): weapon damage %, shield life % and armour, extra lines from attack speed / crit / life steal / life (+ armour
  on the greatsword) or block / evasion / damage / move speed on the shield. Normal monsters drop 9% (red 0.5%), champions always
  (blue or better, red 4%). Rare and up glow in their colour in its hands (an aura, sparks; red smoulders) and on the ground (a beam,
  red's the tallest). A new pact starts with a plain sword and shield; an older save gets plain gear of the style it had.
  The equipment panel opens from the Pact panel, from the portrait on the Sentinel's HUD card (a close-up of its head: the crest in its
  战魂 colour and the skull face, remade when the crest or soul light changes) or from the bag (⚔ 装备卫士 / 🔥 熔炉 switch); in the bag
  the greatsword icon shows the broad face of the blade leaning one way, the sword turned and leaning the other way, smaller, and the spear (Zhao Yun's) as a close-up of its ornate head
  and blue tassel, point up and right, the shaft running out of the corner; crypt-mode items in an old bag can only be
  smelted. The equipment panel also shows its 战魂 in brief (stack, kills to the next, crest, soul light step, the bonus).
  On touch screens a tap highlights an item (it stays put) and a tap on an empty cell, a frame or the forge moves it; the info box has
  the one-tap move (穿上 / 卸下 / 放进熔炉 / 拿回背包) and 取消. The mouse still picks items up and puts them down.
- The Pact panel: the summoning skill as a tome (its level, the upgrade), the style card (what the style does, that the weapon decides
  it) with a big ⚔ 装备卫士 button, and the 战魂 skills as a row of badges on a track filled up to its Fury (each in its crest tier's
  colour, locked ones grey); the picked badge is described in one fixed box underneath.

## 长枪 · 赵云 / The spear: Zhao Yun (Nov 2026)
- A fourth style, set by a new hero weapon, the spear (data.js HERO_GEAR.spear: two-handed, its extra lines from the greatsword's pool,
  damage ×1.2; 骨枪 / 银龙枪 / 龙胆亮银枪 by item level). Holding it, the skeleton becomes 赵云: his own model (makeHeroMesh model 'zy'),
  no crest, no eye glow; heroName() says 赵云 / Zhao Yun, and the HUD portrait is his.
- His model (second version, Nov 26): the GPT picture (A-pose, the hems above the knee, the dragon pauldron from the design sheet) →
  Meshy 7.5 (Flagship, Ultra 2K geometry, Meshy 7 PBR texture at 2K, A-pose, image enhancement off: 45 credits) → Meshy's free remesh to
  24,832 triangles (the texture baked across) → Meshy's humanoid auto-rig (markers as placed, height 1.85 m) and preset motions →
  downloaded as one GLB, Mixamo skeleton, all motions (the button needs at most 20 added, the rig's own Running and Walking count) →
  tools/zy-fix-rig.mjs → build-hero.mjs (1.6 MB). The first version (Pixal3D / TRELLIS.2 in Comfy, Mixamo's mitten rig) is gone.
- The rig fix (zy-fix-rig.mjs): Meshy's rig leaves weight on helper bones that never move with the body — an arm chain on each side hung
  under the head, at the arm joints' places, carrying half the shoulder, sleeve and pauldron (they stayed behind as flat shards when the
  arms moved: Meshy's own viewer shows them too), and three bones under the forearm and hands with their heads on the floor carrying a
  trace of the boots (the boot tips stretched up to the hands in long spikes). Their weights go to the bones they stand for.
- His own motions (ZY_*; Meshy's presets retargeted to him): the drift of the hips over each clip taken out (the loops run in place, the
  attacks end where they began), every clip stood on his spot by where its feet stand (tools/bl_zy_feet.py → tools/zy-feet.json; his
  spear stance stood 0.4 m to his left), the archery clips turned 77° so the bow arm points where he faces. Of the 20 taken, in use:
  Combat_Stance (both hands on the shaft, the point forward: his stand), Spear_Walk (the walk, 1.53 m/s stride), Two_Handed_Parry (the
  spear raised across: the Parry's pose), Archery_Shot_2 (the archer's held aim: the bow volley). They stand in for the Sentinel's by name
  (assets.js ZY_ALIAS: Stand, Walk_GS) or are asked for by name (the skills). The rest (Thrust_Slash, Weapon_Combo 0–2, Reaping_Swing,
  Charged_Upward_Slash, Attack, Skill_01, the other archery clips, Running, the charge's sprint) are there to try: Meshy's weapon clips
  swing one-handed (the free hand wanders 0.2–1.4 m from the other), so the blows stay on the Sentinel's clips.
- Every other clip is the Sentinel's, moved onto his rig the first time it is asked for (assets.js zyClips, a proxy): every body bone's
  world turn away from the Sentinel's bind pose is given to the same bone of his from his own bind pose (both stand in an A-pose; the
  Sentinel's clips already carry its posture fixes, so he gets the poses as they look); the hips travel the same, scaled by hip height.
- His fists: Meshy's rig has real fingers (thumb, middle, pinky chains), curled as the Sentinel's (heroFists; finger chains are only those
  that start within reach of the wrist — the floor bones are left out). The spear in his right fist, the grip amid the curled fingers:
  two lines, fitted on how each set of clips holds it (from the right fist toward the left, in the right hand's frame) — his own (the
  spear stance: the left fist leads, the point goes on past it) and the Sentinel's two-handed clips (the left fist lower down the shaft,
  the point away from it); heroWeaponPose turns it to the one for what is playing (zyOwn), over 0.1 s. 2.6 m, the grip 40% of the way
  up. While he walks it is carried upright (CARRY); standing, both his hands are on it. The bow hangs across his back (Spine2) and comes
  into his left fist, upright in the archer's aim, only while he shoots.
- His weapons (Nov 26, second version): the GPT weapon sheet (spear, bow, quiver) → Meshy 7.5, one generation each (35 credits each:
  given the whole sheet it made only the bow) → Meshy's free remesh to ~4–5k triangles each → tools/bl_zy_weapons.py → build-hero.mjs
  (hero_zyweap.glb, 13k triangles, 0.9 MB). The spear was made from a "short spear" picture (the middle of the shaft cut out, so the
  long thin shaft could not bend or lean); the script stands it on its axis and moves everything below a cut in the shaft back down by
  the length cut out of the picture — a straight navy shaft. The bow's string was too thin for the remesh: a new one, a thin rod from
  nock to nock. The three share one material: their textures packed into one atlas (a quarter each). The quiver rides across the small of
  his back just above the seat (on the Hips, centred off the lower spine; nearly level, its mouth on his right tipped up ~24°, the
  feathers out past his right hip, its dragon facing back; snug against the back: 0.25 m behind the spine left a gap you could see from the side) — on his right hip, arrows up, the armoured skirt and the arm went through it. His spear wins over the weapon sheet's "spear" whichever file loads first (assets.js ZY_WEAP).
- How he holds the spear (assets.js zySpear, eased between over ~0.1 s): at ease (ZY_IDLE, his calm stand while no fight is near —
  units.js zyFighting: a roused foe within 12 m, or a blow struck or taken in the last 4 s) upright, its butt on the floor by his foot,
  his right fist round it; walking, held forehand at the balance point, the point forward and up (CARRY_UP, 0.62 rad), the butt a hand's
  breadth off the floor; on his own fighting clips, along the line from his right fist through his left (both hands always on the
  shaft), the right fist 18% of the way up from the butt (TWO_AT; the parry holds it by the middle); on the Sentinel's clips, the line
  fitted on them.
- His rise and calm stand (Nov 26): Meshy's "Axe Stance" preset — kneeling, he rises, sweeps the arm and stands with it raised at his
  side — stands in for the Sentinel's Rise (ZY_ALIAS.Rise, 6.1 s, at its own pace). The spear goes with his right hand as in Meshy's
  preview of the motion: lying flat on the floor beside him while he kneels, lifted high as he rises, swung upright and planted butt-down
  (zyAxe: its line in the hand measured at the clip's end, where it stands straight up; the fist's height there sets the grip, so the butt
  lands on the floor). From the plant (0.74 of the clip) it stands on its butt beside him, his right fist round it. (First version: it
  stood upright on the floor through the whole rise.) It is downloaded on its own (Meshy's "Current" animation: past the 20 the "All Added" download allows) and
  merged in by bone name (tools/zy-fix-rig.mjs extra.glb), keeps its travel (he steps forward as he rises) and is stood on his spot by
  its last frame. Its last 1.2 s, played there and back, is his calm stand (ZY_Stand_Ease, ZY_IDLE): while no fight is near he stands at
  ease with the spear grounded; near one, the spear guard (ZY_SP_Idle, below). (Fixed on the way: a rise's animation lock only
  began to run out after the rise, so every risen unit stood frozen in its last frame as long again.)
- In a fight (zyFighting) — Nov 26, second version: the Unreal pack's spear guard and spear walk (Thunder Cloud Studio's "Sword &
  Spear Animation", 23 spear clips on UE5's Manny; the person exported them from UE 5.4 as FBX). tools/bl_zy_ue.py moves them onto his
  rig in world space as bl_ybot.py does Y Bot's: his skeleton posed into Manny's reference pose (each bone aimed along Manny's; the
  hips by their frame — left-right across the thighs, up to the mid spine — since his hips bone stands well in front of and above his
  thighs; the thumbs matched), then his(b) = S(b)·S_R(b)⁻¹·O_R(b) per frame; his spine follows spine_02 / spine_04 / spine_05, and his
  thighs' midpoint follows Manny's, scaled by thigh-to-ankle height (0.925). Out come SP_Idle (the guard, 2 s) and SP_Walk (one 32-frame
  cycle of the pack's walk, which starts and stops: its frames 68–100 repeat exactly), merged in by zy-fix-rig.mjs (SP_* keep their
  travel). ZY_ALIAS.Stand is now ZY_SP_Idle; walking in a fight he plays ZY_SP_Walk whole (stride 1.31 m/s; the old split walk with
  the stance above and zyChest is no longer used). Out of one, still the calm spear walk; his calm stand plays at 0.45×.
- The Unreal clips hold the spear fixed in the right hand (a weapon bone, at the shaft's middle), so for them it is not laid through
  the fists: its line in the hand is taken where the pack's thrusts reach their full stretch (right arm out alone, spear straight ahead
  — the same line in the hand in all four thrust clips to a few degrees: ZY_UE_AXIS), the fist at the middle (UE_AT), the hands left as
  the clip has them. Along it the guard holds the point low by his right foot and the butt up across his left shoulder, the left hand
  free — as the pack's pictures show. (The first try, the line through both fists, held it across his belly: in the guard the left hand
  is off the shaft.) The rest of the pack — thrusts, triple thrust, spin, tornado kick, parry, dodges, jumps — is there to use for his
  blows and skills; the dashing ones travel 2–10 m (UE root motion), for the game to follow.
- His bow (zyBow, every frame while it is out): upright across the line he shoots along (string hand through bow hand), the string
  toward the drawing hand, the grip in his left fist, the left hand turned round it thumb-up. (Fitted once on one frame it stood askew.)
  The volley: the aim held (Archery_Shot_2), then Meshy's Archery Shot 3 once per arrow — it opens at full draw and lets go at 0.22 of
  its length; the last plays on to 0.75, before its arms fall. The Parry's answer is the bow too: after the parry, the bow drawn and one
  dragon-lit arrow loosed back down the line at the attacker, through everything in it (1.8×, pierces 6) — the whole answer in ~0.45 s
  (parry 0.12, aim 0.08, the release clip at 1.8×). His arrows leave from the bow (shoot's from: bow height, ~1.7 m) and drop to chest
  height (0.9) by the target's distance, tilted as they drop. The two shooting clips are turned 95° (not the bow arm's 77°) so the
  arrow's own line — string hand through bow hand — points where the arrows fly: it ran 18° to his left (tools/bl_zy_aim.py).
- His hands on the shaft (assets.js gripHand): Meshy's clips hold the fist the wrong way round for a spear — walking, the thumb toward
  the butt (as if to throw it). Each frame, after the clip is posed, the hand is turned about its wrist so the shaft runs in at the little
  finger and out past the thumb toward the point, the palm toward his body (one hand: at ease, walking) or in-and-up / cradling palm up
  (both hands, his own fighting clips; the shaft laid again through both fists after the turn); half of any twist about the forearm
  goes to the forearm. Walking needs ~115°. His fingers curl toward his real palms (ZY_PALM, measured on the mesh by
  tools/zy-palm.mjs: in, down and back in the A-pose) — they had curled forward, the Sentinel's way.
- His frame cost: he appeared with a stall of most of a second (a new shader, seven textures to decode and upload, the spear's lines
  fitted): now done while the game loads (prewarmHero: one of him built, compiled, his textures uploaded). His body simplified to 70%
  (17.4k triangles, as the Sentinel's; drawn twice with the outline) and his three weapons on one atlas.
- His look (shader uLook): his own albedo ×0.9 (Meshy's texture is lit already), no eye glow (the eye test would light his blue cloth),
  and polished metal: the map's metal mirrors a floor below, a dark band and a bright sky, the lights caught sharp, its own colour kept.
- The style (pact.js SETS.SPR): quick (move 2.4), life ×1.1, damage ×1.25, armour +8, a long reach (2.0) and a thin arc — and pierce:
  every blow also runs through what stands in a line 0.45 m either side of its facing, out to 1.6 m past its reach (PH.strike). Blows
  alternate a thrust (SNS_Lunge: the spear point drives forward) with the greatsword's swings.
- His bow (not a Fury skill: the spear's own way): at a target 6–13 m off, in sight, with nothing close, every 5 s — the spear set
  aside, the bow off his back, three arrows 0.28 s apart (0.55× damage each, a silver gleam, led onto a moving target), then back
  to the spear. He draws side-on, the bow arm out at the target (his own ZY_Archery_Shot_2).
- His blows and skills (Nov 26, third version): the Unreal pack's, each a move of its own (pactskills.js MOVES.SPR, spMove: spStart /
  spTick), carried by the clip's own root motion. tools/bl_zy_ue.py now leaves UE's root motion (the root bone, which comes into Blender
  as the armature object: its move and its turn) out of the poses and writes it to src/zyroot.js (per frame at 30 fps: forward, his left,
  his turn). Each frame the root's step since the last, in the root's own frame, is walked where he now faces, times k (a part's travel
  stretched or cut to where it should take him; a wall stops it), and its turn turns him — so turning him between a move's parts turns
  the rest of its path with him. Blows land at set clip times, from his body (the hips) where it is then: a ring (all round), an arc
  (radius, half-angle) or a line (a thrust: length, half-width), each foe once, its qi flying on past the point (qiWaves, qiFan, qiBolt).
  The times come from the clips (tools: the spear tip's reach, its angle about him, the root's travel and turn — the root jumps 3.5 m in
  0.15 s in each of the triple thrust's dashes, turns twice about itself in the spin).
- His swings (in place of the windup-and-strike: units.js startWindup asks PH.heroAtk), in turn: 1 Time Thrust (a twirl overhead — an
  arc, 2.8 m, ±100° — then a lunge two metres in, the point four and a half out: a line 3.6 m, 1.35×; no root motion, the lunge is in the
  pose), Attack 2 Times A (an overhead sweep, then a dash of 2.5 m and a thrust) and B (a dash and a thrust, then a great sweep left to
  right, 3 m, ±110°). The dashes are cut to stop short of the target. 1.45× speed; attack speed (Fury, gear) plays them faster by up to
  1.6× and the rest goes into the blows (the damage per second keeps all of it). The next starts as soon as one is done.
- 长坂冲阵 Changban Charge: Triple Thrust — three dashes, each ending in a thrust. The first runs through the target and 1.6 m on (3–9 m,
  as the old lunge), the second and third 72% and 56% of it (at least 2.5 m); before each of those he turns (over 0.3 s of the clip) to
  the line through the most of them from where he stands, preferring the target (back through it at worst). What a dash passes is run
  through (1.3×, the target more), thrown aside to its side and stunned 0.6 s.
- 枪花 Spear Flower: Horizontal Spin Attack — two turns about himself as he goes (the clip's root turns 720°): a ring of qi each (0.8×),
  then a dash and a thrust (1.2×), a step and a sweep (0.9×). Each part aimed anew: the spins at the crowd before him; the dash at the
  next crowd (crowd(): the foe with the most others within 2.5 m, away from the way already taken where it can) — its extra turn spread
  through the spin, where it does not show; the dash stretched to it; the last sweep at whatever crowd is left.
- 百鸟朝凤 Hundred Birds: Tornado Kick and Thrust — from as far as 9 m, at a crowd (2+ within 3 m of the target) or a hard foe: dragon
  light gathers on the spear as he whirls and kicks, a ring of cuts each half turn (six, 0.55× each), then a dash (cut to end 2.4 m short
  of the target) and the thrust: a line (1.6×) and the five bolts fanned ahead about 9 m (now 3×; non-elites under 25% cut down).
- 招架 Parry: the pose is the pack's Spear Parry (0.17 into it, the spear raised high); the answer is still the bow.
- Nov 27 (the person: "the spear does not keep up with the hand; the travel and the swing out of step; sped up, the rhythm is not
  theirs"): all of them at the pack's own pace now (speed 1; attack speed goes into the blows instead), the clip's time read off the
  action itself (the pose on screen: a chill or a skipped far-off frame slows both alike), and the spear, where it is fixed in the hand
  (the Unreal clips, the rise), follows the hand exactly — it had been eased toward its line at dt×12, trailing far behind a fast swing
  (eased now only for 0.15 s after the way of holding it changes); held fast, it may touch the floor (lifted only 0.3 m deep). The
  test arena has his moves on buttons (at the nearest foe, no cooldown, any Fury), slow motion (1×, ½×, ¼×, ⅒×: main.js scales the
  frame's time by globalThis.__ts) and a toggle that freezes the foes where they stand.
- Nov 27, after watching at half speed (the person: "most of them only thrust all the way out at the very end; added travel should go in
  around that thrust, so the point is out ahead of him as he goes; it need not be exact"): a part of a move stretched past the clip's
  own run (k > 1) keeps the clip's own steps as they are and puts the extra in from 0.25 s before its thrust (the part's first line blow)
  to just after (spGo/spPart); cut short (k < 1), its steps still shrink evenly. The pace of these is meant to be slower than the other
  weapons' — big, open moves.
- Nov 27, the spear as Unreal holds it (looked up in the pack's Overview_Spear map: SM_Spear, 273 cm, pivot at its middle, point on +Z,
  hung on the socket ik_hand_r at Y −27.5 cm, roll −90° — so ik_hand_r is the grip, 0.4 of the shaft from the butt). ik_hand_r is keyed
  on its own, not tied to hand_r: in the Horizontal Spin, frames 61–89, it sits in the LEFT hand (the spear trailed behind him, then
  stood on its point on the floor at 85–87) and goes back to the right at 91 — why no fixed in-hand line ever fit the spin.
  tools/bl_zy_ue.py now bakes, for every frame of every ZY_SP_* clip, the spear's grip point and the way its point goes into
  src/zyroot.js (ZY_SPEAR), kept in a frame of his right hand made of three points (wrist, middle and little-finger knuckles — the
  game makes the same frame from the same bones, whatever way each bone's axes lie). Near a hand it keeps Manny's offset from that hand
  (scaled); more than 0.2–0.45 m off both, Manny's place on his scale. zySpear reads the track at the clip's time (the grip point
  where the shaft's grip is); ZY_UE_AXIS stays only for a clip without one.
- Nov 27, pace: with the spear right the person found the moves right but slow — all his Unreal moves (attacks and skills) now play
  1.3× as fast (MOVES.SPR.pace; everything in a move goes by the clip's own time, so it stays in step). The test arena has a row to
  try 1× / 1.15× / 1.3× / 1.5× (globalThis.__zyPace). His normal attacks come round 30% sooner, so they deal ~30% more over time.
- Nov 27, his numbers (measured in the arena: normal attacks only, a brute at ×50 life, Fury 25): spear 116 a second against one
  (GS 29, mace 43, sword 28) and 279 into five — the spear's attack figure on the panel is below the greatsword's (set 1.25 × weapon
  1.2 vs 1.5 × 1.3) but each of his attacks is two blows at ~2.9× together, and since his clips keep their pace his attack speed goes
  into the blows (cd0/cd, ~1.6 at Fury 25). His skills and bow had none of that and fell far behind his attacks: now every move of
  his and his bow take the same factor (zyK). 长坂冲阵 harder besides (run-through 1.3 → 1.6, thrusts 1.0/1.0/1.2 → 1.2/1.2/1.5).
  The bow: 0.55 → 1.2 an arrow, and each goes on through up to 5 (they had killed nothing).
- 百鸟朝凤 cast from as far as 9 m whirled its kicks at nothing (they cut all round him 1.5–2.5 m out from where he starts; only the
  last thrust reached): now only with the target within 4.6 m (kick) and two or more within 3 m of the kicks' middle (1.8 m toward
  it) — or a champion / a hard one.
- His voice (the person's lines, made in ComfyUI, trimmed and levelled to the war cry): 「末将赵云，字子龙，常山真定人也。」/「吾乃常山
  赵子龙也！」 (zy_intro0/1, one at random) when he is summoned (the cast) or first comes up in a session (entering the game: 0.8 s into
  the rise), and whenever the skeleton takes up the spear (PH.gear / setStyle, against the style it was last armed as) — not as he rises
  again on each new floor; and 「休伤我主！」
  as To the Rescue begins (zy_rescue). S.voice waits (up to 2 s) for the sound to wake and the line to decode; asked for before the
  sound exists at all (entering the game: the camp and the Sentinel come up behind the start screen, before any click) it is kept and
  spoken 0.6 s after the start click wakes the sound (unlock).
- The equipment panel's doll of 赵云 stands in his calm stand (ZY_IDLE, the spear upright beside him): 'Stand' became his Unreal
  fighting guard — crouched, head down — which looked wrong face-on in the panel.
- The graveyard camp keeps a spear for him (so friends trying 赵云 need not find one first): an epic one on a relic stand at (21.5, 22.5),
  just up the path from where the summoner starts, at the deepest floor's item level (loot.js placeGift). There each time the game is
  loaded until it is picked up (G.gifts, not saved: not again that session). (First it was left out whenever a spear was owned anywhere —
  so the person, who had one, never saw it.)
- 奔袭救主's heal for the summoner (the person: "the summoner can't get his life back at all"): a fifth of the summoner's life at once
  as he stands before it (on arrival — not as the rescue starts: the blow that calls him has yet to land), then 40% of the damage he
  deals while it lasts (was 10%), at most 70% of the summoner's life in all (was 60%); his fan of light takes his attack-speed factor.
  The fan loosed, he goes straight back to fighting (he had stood still in front of the summoner till 2.3 s, only taking blows); his
  guard (every blow parried) and the summoner's held life and heal from his blows run on to the end of the rescue as he fights.
- 奔袭救主 To the Rescue (25 Fury; his Life Steal stays, 10% to himself): the moment the summoner falls under 40% life (damage() asks
  PH.rescue before a blow on him lands), his life is held for 3.2 s (blows take nothing; "锁血"), and Zhao Yun comes: within 6.5 m a
  sidelong dash (Spear Dodge Left or Right — whichever leaves him facing nearer the threat — its 4.5–5 m stretched to the distance), else
  at once in a flash of dragon light, to stand 1.3 m before the summoner facing the nearest foe, spear raised (Spear Parry). Meanwhile
  every blow on himself is turned aside. Then a great sweep (Attack 2 Times B's) and nine bolts of dragon light in a fan of 150° (1.6×,
  9.5 m). While it lasts, 10% of the damage he deals heals the summoner too (at most 60% of the summoner's life a rescue — his blows are
  big beside it). 40 s cooldown.

## 巨剑 · 黑骑士 / The Crimson Oathblade: the Dark Knight (Nov 30, 2026 — first cut, for discussion)
A fifth weapon style: the Crimson Oathblade (血誓巨剑, HERO_GEAR.oathblade, style DK, two-handed) makes the Sentinel the dark knight,
as the spear makes it Zhao Yun. An epic one waits on a relic stand in the camp (24, 20), across the path from the spear's.
- Model: Crimson Vanguard, Meshy 7.5 from the person's GPT sheet (three pictures: the knight with a sword as tall as he is, red runes
  lit on his breastplate, his visor and the blade), remeshed to 20.8k triangles, rigged and animated in Meshy by the person (Mixamo
  skeleton). His rig needs no weight moves (its helper bones — tabard, thigh plates, knee bones, scarf, plume — stay rigid with their
  parents); his gauntlets have a thumb and one finger chain. tools/dk-fix-rig.mjs: the Meshy motions he keeps renamed DK_*, the Unreal
  clips merged as DK_UE_*, the hips' drift out of the loops, the LED mask and the darkened albedo put in, simplified to 70% (14.8k);
  then tools/build-hero.mjs → assets/hero_dk.glb (1.6 MB). The sword: tools/dk-weapon.mjs → assets/hero_dkweap.glb ('oathblade',
  2k triangles, blade along +y, the grip's middle at the origin).
- Red LED lines, no glow round them (the person: "like an LED strip"): tools/dk-glow.py rasterizes every triangle into UV space to know
  each texel's place on him in the rest pose, and picks — the breastplate rune's silver relief (bright texels in a band down the middle,
  wider over its branches), what shows through the visor's slits (the dark inside of the helmet behind the eye slits and the gaps beside
  the nose plate: set back from the visor, facing forward — not the cheek plates' inlays nor the neck), and on the sword the red inlay of
  the crossguard's cross and the fuller's line (not the grip's red wrap). Under a line the albedo is darkened to deep red so the light
  reads red, not pink on silver. gfx.js REAL_F (EMIS): the line's flat red, a hotter core, uEmC.a its strength — breathing slowly,
  flaring with every blow, his skills' wind-ups (up to 2.6×) and Blood Oath's heals (assets.js dkLed).
- Motions: the Unreal pack's greatsword clips (Sword & Spear Animation, Sword/*: the person exported them as FBX), moved onto him by
  tools/bl_dk_ue.py (bl_zy_ue.py's copy: the knuckle is the middle finger's root, as his gauntlet has no little finger). The walk and
  run cut to one steady cycle (frames 31–67, 19–49: the clips start from and stop in the guard). Their root motion → src/dkroot.js.
  Four clips are left out: they throw or drop the sword (Attack 2 Times B, Spin Attack Horizontal, Flex, Dead). The sword: Unreal
  hangs SM_Sword on ik_hand_r, blade along the bone's +y and width along +x (checked: the swings move the tip edge-first); keyed ~8.5 cm
  off hand_r in every clip he uses, so it is mounted once in his right hand (DK_SWORD: the mean over every frame, in a frame of the hand
  made from the wrist, middle knuckle and thumb root — 15–28° of play in the attacks, unseen at game size). 2.2 m in his hand.
- Meshy's motions kept: Arise (his summon: up off the ground into a guard), the Charged Ground Slam (his sunder), Fall Dead (his death)
  and a few to try (Sword Judgment, Axe Spin Attack, Triple Combo, Reaping Swing, Heavy Hammer Swing, Jump and Slam, Charged Upward
  Slash, Kneel and Stand, Relax then Strike).
- Moves (pactskills.js MOVES.DK, run as Zhao Yun's Unreal moves: spStart / spTick on their own clip time and root motion, pace 1.2;
  dkTick adds his touches). Swings in turn: Vertical Slash (one overhead cleave, 1.35×), Attack 2 Times A (a lunge and two cuts),
  Attack 3 Times C (three cuts, the last a heavy one). 赤轮斩 Crimson Wheel (charge, 3.5–9 m): Spin Attack Vertical — a forward roll
  with the blade, its dash stretched to the target, cutting through what is in the way, then a cleave into the ground (a slam mark).
  血誓招架 Oath Parry (guard): the Defend pose, then the Vertical Slash's cleave and its red qi fanned. 猩红龙卷 Crimson Tornado (whirl):
  the Tornado Attack, ~4 m on, a cut all round at each of four turns. 断罪裂地 Ruinous Slam (sunder): the Charged Ground Slam — the
  blade raised and held while his lines and a blood-red fire on the blade gather, then into the ground: three rings of red light (3.6 m
  and on), 3.2×, a 1 s stun, the weak (non-elites under 25%) cut down. 嗜血之誓 Blood Oath (leech): Life Steal, his lines flaring.
- Stats (pact.js SETS.DK): slow (2.2), much life (1.25×) and plate (+12), the heaviest blows (1.6×), long reach (2.1), little evasion.
- The arena has a row of his moves (试炼场 → 卫士 · 召唤师 → 黑骑士).
- Nov 30, second pass (the person's notes):
  - His guard leaned too far forward: it is the Unreal idle's own lean (~30° hips to neck on Manny, ~23° on him; his head lower
    still) — a turn back up the spine and neck baked into DK_UE_Idle at load (assets.js DK_POSTURE: spine −14°, neck and head −6°).
  - His rest (待命: no fight near, standing still 1.2 s; units.js dkRest): the Unreal Flex clip, cut in three by tools/dk-fix-rig.mjs —
    DK_Rest_In (he swings the sword point-down into the ground beside him, a gesture, settles), DK_Rest (a still stretch, 5.1–7.2 s,
    there and back: he leans on it, arms crossed), DK_Rest_Out (he pulls it up onto his shoulder; played 1.5×) when a fight comes near
    or he must move. The sword follows Unreal's own track there (src/dkroot.js DK_TRACK: written by tools/bl_dk_ue.py for the clips
    that let go of it — off his hand while he holds it, where Manny's is once let go — eased from the hand over 0.3 s).
  - The same track brings back three clips left out before: Unreal's death (DK_UE_Dead: he drives the sword into the ground as he
    falls; it stands beside him) for his death, and Attack 2 Times B and Spin Attack Horizontal as two more swings in his turn.
  - Every Unreal clip moved 0.14 m to his left so the guard's feet stand on his spot (their middle measured on him); Flex's slow
    sideways travel taken out too (both off the sword's track as well).
  - The Ruinous Slam's sword came down flat and slanting (Meshy's clip was made for a hammer): turned in his hand for that clip
    (DK_GRIP_FIX, worked out at its blow: the blade in his fore-and-aft plane, its edge leading) — it now goes up straight overhead
    and comes down edge first.
  - Reach a size up: the swings' arcs 3.8–4.3 m (were 3.0–3.4), the Wheel's 4.4, the Tornado's turns 3.8, the Slam 4.5; SETS.DK range
    2.6. The Crimson Tornado now ends as he lands from its leap (1.82 s): a blow all round (4.2 m, a stun), the floor split, the screen
    shaken, two rings of red light.

## 野外的敌人 / The wilds' foes (Nov 2026)
The wilds hold no skeletons: the living (KayKit Adventurers — Knight, Barbarian, Rogue, Rogue Hooded, and the Mage *with* its hat;
the summoner is the bare-headed Mage) and flying vermin (Quaternius Ultimate Monsters — Goleling as the bat, Ghost, Ghost Skull).
A hat or helmet taken off makes another foe from the same model (bear-hat berserker / bald raider, helmeted templar / bare-headed squire).
Each is a skeleton kind underneath (FOES.cls: its AI, its blows, the skeleton its corpse rises as — the rule above) with its own numbers
and look (assets.js FOE_LOOK: which of the model's own weapons it carries) and one trick (foes.js):

| foe | kind | trick |
|---|---|---|
| 盗墓贼 Grave Robber | 小兵 | under 70% life: smoke bomb, gone 0.45 s, out behind its target; the next stab always crits |
| 掠夺者 Raider | 小兵 | 2.4–7 m away: a thrown axe (×1.5), every 5–7 s |
| 侍从 Squire | 小兵 | blows from the front ×0.65 (not while it swings) |
| 弩手 Crossbowman | 弩手 | every 7–9.5 s: aims 1.1 s down a marked lane, then a piercing bolt ×2.4 |
| 圣殿骑士 Templar | 战士 | blows from the front ×0.45, bolts and spells too (not while it swings) |
| 处刑者 Headsman | 战士 | ×1.6 against anyone under 40% life |
| 狂战士 Berserker | 战士 | target within 3.4 m, every 7–9 s: a roar (0.4 s) then 1.7 s of whirlwind (×0.45 every 0.38 s); under 40%: +30% speed, −30% cooldown |
| 驱魔师 Exorcist | 法师 | heals the most hurt of its own (under 65%) within 7.5 m every 4–5.5 s; never raises the dead |
| 蝙蝠 Bat | 小兵 | after each bite darts off 0.5–0.8 s; half the usual capture chance |
| 幽灵 Ghost / 怨灵 Wraith | 弩手 | slow homing soul-fire that chills (the wraith: three); no body, no corpse |

Not yet: tiers (品级) — every foe rises as a plain skeleton of its kind for now.

## 首领 / Bosses (both modes, Nov 2026)
The four 科技流 skeletons are the crypt's bosses: one waits by the way down on every 5th floor (5 炮手 → 10 机枪 → 15 机甲 → 20 机械师,
then round again two levels higher; level = floor + 2), and the grate glows red and stays shut until it falls. Each fights with the tech
unit's own kit (units.js bossThink; drones.js) at boss size and strength (boss.js: life ×5.5–16 by kind, damage ×1.15–1.35, armour +10,
never staggered), and every big blow is marked on the ground first (fx.js warnCircle / warnLine / warnCone):
- 炮手骷髅: shells and barrages from range, each shell's landing spot marked; backs away from anyone close.
- 机枪骷髅: sustained fire and grenades (marked); 扫射 — a marked fan, then the fire sweeps across it, each round hitting the first body
  in its line (walls stop it); digs in when enraged.
- 机甲骷髅: the drill up close; a marked rocket dash that runs its lane straight (no steering); a shield field to break; a marked EMP.
- 机械师骷髅: laser drones and a rod beam; an orbital strike that locks on for 0.6 s and lands at 1.5 s; a repair drone that heals it
  (~1.2%/s) and has a body of its own — the summons go for it first; shot down, a new one launches 12 s later.
At half life a boss is enraged (faster attacks and moves, skills back sooner, red glow, embers). A boss bar shows at the top while one
is near. It drops (besides 12× XP): 魂契 — two pieces of the Sentinel's gear (one purple or red 30%, one yellow or purple); the crypt —
its own epic tech weapon and a rare. In 魂契 it is worth 12 kills of Fury and 12× soul; in the crypt its bones can't be raised.
The test arena can spawn any of them.

## 试炼场 / Test Arena (a tool for tuning)
On the start screen (⚔ 试炼场) or `?arena`: the current save is loaded into one big empty hall, and nothing done there is saved (leaving
reloads the page). The panel on the right spawns monsters (kind or mixed, count, level, range from the Sentinel, life ×1–50, champions,
training dummies that neither move nor fight, auto refill to keep the count, loot drops on or off — off by default), sets the Sentinel's Fury, summon level, a whole gear set by style and quality, the
summoner's level, and can make the Sentinel unkillable or the summoner invulnerable with endless mana. The meter at the top reads the
damage the summons do (last 5 s and averaged over fight time, i.e. time with a blow landed in the last 2 s), the summoner's own damage,
kills with the average time from first hit to death, and damage taken per second.

## 场景美术 / Scene art: the hand-painted trial (Nov 2026)
The person chose the hand-painted direction (WoW / Hordes.io: low polygon, the look carried by painted textures) over flat toon colour.
The Sentinel and 赵云 are the anchors for how much detail anything may carry — nothing made after them is to be more complex than
赵云. It is tried on a small area first, the graveyard camp, behind `?paint=1` (without it the camp is the KayKit tiles as before);
the target is the person's concept picture ("Gothic Graveyard Beneath the Purple Beam"): mostly bare dark earth, cobble paths, moss at
the fence and the foot of the graves, scattered autumn leaves, a blue-violet mist beyond the fence, warm lantern pools against a cool night.
- One ground mesh over the clearing instead of floor tiles (terrain.js paintGround): four tiling hand-painted textures — dirt, moss,
  cobble, leaves (assets/ground, 1024² jpg; metres one repeat covers in GROUND) — blended by a splat map laid out in code
  (world.js campGround) with height blending: the brighter layer wins the edges, so the stones stand out of the moss, and a light
  leaf weight shows only a few leaves. Each texture is laid twice (the second turned and scaled) and mixed by slow noise, with a slow
  brightness / warmth wash over all, so the repeats don't read.
- The layout: dirt underneath; cobble along the path cells (ragged edges, a few stones missing); moss thick along the fence, in rings
  at the foot of the graves and the trees, a few stray patches and in the gaps beside the paths, never where the summoner starts or before
  the crypt door; leaves in broad drifts and under the trees (the leaf texture is earth with a few leaves, so even full weight is sparse).
- The paths, now: the person's tile set ("Graveyard Cobblestone Tile Set", a painted sheet of six square cobble blocks; kept in
  tools/ground/tileset_source.png): each path cell shows one whole block (stonepath.js tilePath; assets/ground/pathtiles.webp, the
  sheet's background made see-through), picked and turned per cell, never the same block as the cell before it. Each block keeps
  its own outer stones — they stop short of its edge (the person: "the stones mustn't run to the edge, so the joint between two
  blocks looks like the joints inside one") — so the blocks meet at a joint like any other, and the outer stones make the path's
  sides. The painted camp's paths are drawn two cells wide (the extra cell to +x along a run in z, to +z along one in x; drawn
  only — the walkable grid and the graves keep to the one-cell paths); one cell wide they were a thin dark line beside the concept's.
  Eight more blocks in the same style were painted by Qwen with the sheet as its reference (no leaves, no grass; smoother than the
  person's): those are used by default (`&tiles=own` the person's six, `&tiles=mix` both — mixed, the person's darker, mossier blocks
  stood out as patches). tools/ground/make_tiles.py builds the atlas (4×4 slots of 512).
- The blocks now stand as separate stones, the KayKit way (the person, looking at KayKit's stone paths: the stones stand apart, a
  square is one group, the gaps are the ground's — the flat pictures looked too clean): tools/ground/seg_tiles.py finds each block's
  stones (bluer and lighter than the mossy joints), grows each back over its bevel leaving a gap where two meet, and traces their
  outlines (assets/ground/pathtiles.json); stonepath.js tilePath3d raises every stone 3–5 cm, slightly tilted, its top the block's
  painting (so the picture's own bevels and cracks stay), its sides darker — and the ground under the path (dark earth, moss, a few
  leaves) shows in the gaps. `&path=flat` shows the flat pictures. ~1,700 stones over the camp's two-cell-wide paths, one mesh.
- Then worn (the person: too new — smooth, every edge sharp; worn, with gaps wide enough, no line of joints reads as straight, so the
  blocks' own edges can go irregular too): stonepath.js wornStone resamples each outline every ~4 cm, softens its corners, eats into
  it a little (slow noise along it, more at corners, a chip now and then, more again along the block's own edge), and raises it in
  rings — foot, a soft shoulder, the top's worn rim, an inner ring, the crown — each a little uneven; a stone grain (stone.jpg, 40%)
  over the smooth paintings. First tried twice as worn: they turned into river pebbles.
- Then, step by step as the person asked: at most 8 stones a block, none of the small ones (too broken up) — seg_tiles.py keeps the
  biggest ≤ 8 (above a medium size) and grows them over the room the dropped ones left (up to ~19 cm, a joint kept where two meet),
  each showing its own painting stretched out to its new outline (per outline point, how far in to read it); the joints about as
  wide as before; the stones along a block's edge eaten back unevenly (up to ~4 cm), so they need not line up with the next block's
  and a corner may be missing; and no darkening under the path (it read as a shadow) — the earth and moss show as they are.
  ~124k triangles for the camp's paths. (Still there as `&path=seg`.)
- Then cut by lines (the person: cut each block with irregular lines roughly parallel to its edges, unevenly spaced, 7–9 stones,
  its four sides cut the same way so no block's edge is neat, the joints as wide as before) — stonepath.js cutPath, the default now:
  each path cell a block of 2 or 3 courses (along x or z, picked per cell) at uneven heights, each cut into stones of uneven
  lengths, 7–9 in all; every joint slanted a little (its ends moved apart), the whole over a slow ±1 cm wobble that is the same at
  the same place in the world (so the two sides of a joint wobble alike); worn as before, half a joint taken off each side, the
  block's edge eaten back unevenly. Their tops: painted stone faces — the insides of the biggest painted stones of the tile set
  (tools/ground/stone_faces.py: assets/ground/stonefaces.webp, 24 in a 6×4 atlas, with their shapes), each stone given one of about
  its own shape, laid square to the world so their painted light agrees.
- Then the cutting changed (the person: every cut turns the other way from the one before, goes through one whole stone picked at
  random, so a cut never runs through another): each block is cut 6–8 times so (7–9 stones) — a stone at least 40 cm across in the
  cut's direction, cut at 35–65% of it, slanted a little; the rest as above (wobble, wear, faces, ragged edges). Thinner stones
  (down to ~9 cm) read as planks, so not under ~14 cm.
- Then (the person: the joints' wobble twice as wide; 7, 8 or 9 stones at random; from the 5th stone on, cut the stone whose long
  side is longest; and some rule against long strips): the wobble ±2.2 cm; each block draws 7/8/9; the first four cuts as above
  (alternating, a random whole stone, only across its long way), then each cut goes across the longest side of any stone, at
  42–58% of it. Against strips: MAX_ASPECT = 2.2 — while a stone is more than 2.2 times as long as it is wide the block keeps
  cutting, up to 9. So 7/8/9 come out about 22/30/48%; length÷width median 1.36, 95% under 2.04; the narrowest ~15 cm.
- Then (the person: up to 10 stones; and after cutting, every acute corner cut off into obtuse ones, the gaps left to the ground):
  7–10 stones (the anti-strip rule now cuts on up to 10 — about 19/21/21/39%). The cuts are all near square, so every corner under
  100° counts (knock in cutPath). First each was cut by an arc bowed out toward the old corner — on screen (the camera at 45°, the
  stones as diamonds) the tips still read as points; the person marked them: cut STRAIGHT, as weathering takes corners first, an
  aged look. So one straight cut back along each side, the two unequal (×0.75–1.25, so its angle varies) — two ~135° corners:
  first 3–7 cm, ≤22% of the side; then (the person, comparing) 5–10 cm, ≤30% of the side — more weathered; then 10 cm at
  every corner, both sides alike (≤30% of the side): 'the shape's basis'. Then fewer triangles (the person asked): the camp's
  path was ~109k of a camp frame's ~204k; the sides now a point every 8.5 cm (was 5.5) and no ring halfway up the dome (the top
  a low cone) — ~50k, and side by side hardly different. (A crack-like line on some stones is the painted face, not the mesh:
  a few of the 24 faces carry a painted crack or a sliver of a neighbour's edge — 5, 23, 21, 12; 0, 1, 6, 11, 16, 17. The
  person likes them — more would be better: the mesh is done, what's left is in the paintings.)
- The camp's paths one block wide again (the person; the painted trial had made them two — `&wide=1` still shows that): the
  cells the KayKit tiles were laid on, so the lanterns and graves sit by them as first placed. 46 blocks, ~27k triangles. (He also tried
  painting red over the corners to cut on 20 blocks — tools traced it, the marks taken out of the stones as straight cuts — but
  liked the bigger cut everywhere better.) The outline is then used as is (wornStone keep: the sides
  cut into points every ~5.5 cm, NOT smoothed — smoothing rounded the small stones into pebbles), worn as before. Two fixes that
  came with it: an inset taken along the normals folds where the outline bends tighter than the inset (dark streaks — now any
  ring side running backwards against the outline's has its ends pulled together), and height bumps by place (~7 cm across), not
  by point (close points made steep facets). ~119k triangles (was 128k); folded triangles ~0.5% (were 2.5%).
- `?paint=1&big=1`: the whole clearing's ground as ONE painting (terrain.js bigGround, assets/ground/camp_big.jpg, 2048² over 26 m —
  nothing in it repeats). Made from a top-down shot of the painted ground above, lit flat and without props (tools/ground/topdown.py),
  repainted by Qwen keeping its layout (workflow.img2img, sampling from sigma 0.93 — 0.85 kept too much of the tiling; prompt in
  tools/ground/camp_prompt.txt), brought to the shot's mean colour. 2048 over 26 m is about the screen's own density, so the dirt
  texture's brightness is laid over it at 35% (at its own 3 m scale) to keep it crisp up close. Its path is its own painted
  flagstones — the person liked those whole painted slabs: the modelled stone path (cutPath) is put away there for now, the ground
  to be painted first and things laid on it after (a path like that wants doing together with what's under it). `&stones=1`
  puts the modelled stones on it again, the painting turned to dark earth and moss under them. (Still two blocks wide, painted
  before the paths went back to one; tools/ground/camp_prompt2.txt + a tighter one-block guide shot (`&flat=1`) are ready to
  repaint it one wide.)
- The second painting (Nov 28): no textured guide any more — its tiled dirt's round clods came through as a grid of round marks.
  Instead Qwen Image 2.1 as an editor with several pictures (its text encoder takes up to 16): 1) a flat-colour position map
  (tools/ground/layoutmap.py: path grey, earth brown, moss green; no leaves — a flat orange reads as a carpet of them), the output
  takes its size (2048); 2–5) the person's references from GPT: a whole-camp painting (style and scale), a path of large irregular
  cut slabs with mossy joints, earth with roots and cracks, moss edges with leaves (gt_ref_*.png in ComfyUI's input). Prompt in
  tools/ground/camp_prompt3.txt; workflow.edit_refs. ~3 min a 2048 picture. The paths come out one block wide, big cracked slabs,
  exactly on the map. Graded to the first painting's mean and spread. `&bigimg=<name>` tries a painting from assets/ground.
  The person chose A (seed 111: fewest of the scattered shaded rocks — bigger loose rocks to be models later): now
  assets/ground/camp_big.jpg (the first painting kept as camp_big_v1.jpg, its whole slabs a reference). The regular round dots
  seen in the game were never in the paintings: they were the 35% dirt-texture detail laid over them (its clods tile every 3 m) —
  that detail is off now (`&det=0.35` brings it back). The edit had also moved things a little: its N–S path came out 0.77 m
  east of its cells, so the picture is shifted back by that (61 px; the east arm is still ~0.5 m south of its cells — inside
  the gate's gap, nothing stands by it).
- Placing things on it (Nov 28, the person): the lanterns beside the paths, not on them — no longer snapped to a cell's middle,
  each lamp hung out over the path's edge (two had stood on paths: the one by the crypt on the west arm, the one by the north
  gate on the painted path). The graves where the concept picture has them — 14, its camera worked out from where it put the
  lanterns, the shrine and the bench (the concept was painted over a zoomed-out screenshot: ~24 m back, pitch 0.91), its
  headstones then traced back to the ground: our own 2 m × 3 m plot grid with gaps. In the painted camp all headstones (no
  little wooden markers — clutter there) at 0.65 (was 0.5). Loose bones and small pumpkins kept a cell clear of the paths.
- The props, hand-painted too (Nov 28, overnight while the person slept; he chose: things first, then their joins with the
  ground — the join a part of the thing, but a flat see-through patch under it rather than modelled, so its edge can melt into
  the painting). Designs from GPT (his chat, in the style of his concept pictures): one object a picture on plain grey, front a
  little from above — 4 headstones (arched with a skull, gothic spired, old leaning, Celtic cross), the weeping angel, the
  sarcophagus, the candle shrine (the three he circled in concept 2), the lantern post, a fence bay, the dead tree. GPT also
  repainted the camp from the concept camera with them (its camera is ours, so places trace back exactly: the angel by the west
  graves at (12.2, 29.2), the sarcophagus east of the crossing at (28.2, 23.9)). Each design → Pixal3D in his ComfyUI (the
  template workflow, one per object, ~3 min) → tools/slim-gen3d.mjs PROP=1 at 8k triangles (4k folded some faces over: black
  patches; ERR 0.002) → tools/pack-props.mjs → assets/gen_scene.glb, loaded only with `&gen=1`, scaled to a height from its
  bounds (headstones 1.2–1.8 m: the KayKit world's scale is over life). tools/glbview.html turns a .glb round for review.
  slim-gen3d got: FLOOR=1 (the angel came with the picture's ground as a white sheet round its plinth), CLEAN=1 (stray floating
  bits, pieces joined by position since the maps' seams split vertices), MAXLEAN=deg (a base found further over than the
  generator's lean is another face: the shrine's steps; MAXLEAN=1 keeps the model as made). The lantern post stands on its
  post's axis (AXIS=0.12,0.2,0.3,0.4: bands holding only the post). Triangles: some can go to 4k (arched, Celtic, lantern,
  tree 5k, sarcophagus 3k), the gothic and old headstones fold over below 8k (black patches), the fence bay won't go under
  ~4.4k (its many bars). In the camp: 14 headstones, 44 fence bays, 5 trees, 4 lanterns, the angel, shrine, sarcophagus —
  a frame ~337k triangles against ~91k without them, the fence about half of it: to be brought down (a cleaner low-poly
  remesh, e.g. Meshy's, for the fence first) before this is more than a trial. The gates, the crypt and the clutter are still
  KayKit (the gate and crypt since generated too, below).
- The next morning (the person: 'super pretty'): some headstones stood askew — their bottoms must lie flat on the ground. slim-gen3d
  FLAT=2: after levelling, the plinth's walls (the near-upright faces in its lowest 15%) are made plumb — the up most square to all
  of them, by area; three passes (the gothic headstone 18.7° → 1°; measuring the underside instead had chased the bevels).
  tools/tilt.mjs reports a .glb's base tilt. And the patch under a headstone: its soil goes under the stone, its moss ring follows
  the stone — so that patch is laid turned with the stone and sized from its footprint (2.7× its width), not square to the screen
  as the others are. (Fixed with it: a comment had swallowed the graves' collision the night before.)
- The fence from Meshy (the person ran it: the web app's Smart Topology tab — its low-poly mode, a face count to aim at; GPT first
  took one pillar off the design so bays join pillar to rail end): 1714 triangles a bay, against 4.4k from Pixal3D. It came with
  one hole — the wall's underside open along its length, seen from behind and below; tools/fillholes.mjs closes a model's holes
  (edges used by one face only, found by place, chained into loops, fanned shut). Laid pillar first along each side, scaled so
  each bay's iron ends in the next one's pillar; a bay before a gap or corner turned round so its pillar stands at the gap. The
  camp frame: ~337k → ~270k triangles.
  Then (the person circled them): every bay stood 2.3° askew — slim-gen3d's squaring-up had turned a model that came square (now
  LEVEL=0 leaves it); and turned-round bays met rail end to rail end, two pillars stacked at the corners. Now laid clockwise round
  the camp, all one way: each corner has the one pillar of the run starting there, each run fitted with n bays of its length ÷ n,
  and a run ending at a gate gets a pillar on its own — gs_fence_pillar, cut out of the bay (tools/cutpart.mjs, faces by their
  middles along x, then fillholes; 578 triangles), its open side, where the wall had joined, turned toward the wall coming in.
- The gate and the crypt from Meshy (the person, leaving for a while: GPT designs for both, then Meshy — the same chat and Smart
  Topology, 15 credits each; tools/ground/ref/designs/gate.png, crypt.png): gs_gate 4274 triangles (13 small holes closed), gs_crypt
  5753 (as Meshy made it: fillholes fanned its 25 loops across the walls, smearing the map — left open; slim-gen3d LEVEL=0 only
  places it). `&gen=1` puts the gate at all three gaps (world.js genGate; wilds.js for the east and south): its pillars' middles
  0.34 out from its centre, scaled so they stand on the gap's edges 4 m apart (~5 m high), the gap's own pillar left out. The crypt
  has its door on a narrow end (model +x), so it is turned to face +z, 6.5× (6.2 m long, 3.9 wide, 4.8 high), filling the KayKit
  one's blocked cells; measured on the model by casting rays: a doorway 0.84 × 1.9 m with a pointed arch, its sill 0.56 m up three
  steps whose foot is at z 15.15. So the crypt now carries its own lift ([height, foot, run]: walking up the steps), the box
  pointing at it picks (ui.js), and the portal (vfx.js portalMesh's arch: the top 30% cut to a pointed arch) sits at the back of
  the doorway's recess, behind its frame; the stairs point is at the top of the steps (14.5, 14.25). Walked through: up the
  steps and down into the crypt. The generated props that stand tall get the cut-away round the summoner, as the KayKit ones do.
  Then (the person): the north gate 1.7 m west (centre 24.3, its fence gap with it), so the painted path coming up at x 23–24 runs
  through it inside its west pillar, not under it. The crypt's one hole seen from the camera — the gap beside the porch's gable,
  open to the dark inside — closed (fillholes ONLY=8 FLAT=1: listed with LIST=1, filled with vertices of its own, each fan
  triangle one colour from its border, so nothing smears); the other dark slits are gaps between separate pieces, not holes.
  Triangles of the generated props in the camp (counted from the batches): fence 72k (42 bays), Celtic crosses 32k (8 × 4k), dead
  trees 26k, lanterns 17k (4 × 4.2k), gothic/old headstones 8k each, gates 13k (3), shrine 11k, angel 7.6k, crypt 5.8k — so the
  gate and crypt are not where to cut; the fence, crosses, lanterns and trees are.
  Then (the person circled them): two big holes in the crypt's side the camera sees — open under the eaves above the windows and
  low by the front pillar. They are Meshy's own: its viewer shows that side (model -z) open and the other (+z) whole. So the model
  is mirrored across z (tools/mirror.mjs: positions and normals flipped, triangles wound back) — it is symmetric about its door —
  and the whole side faces the camera; the open one faces the fence, never seen.
- Path tiles, another try (`&path=tiles`, with `&gen=1`): GPT painted six square path tiles from above on one sheet
  (tools/ground/ref/designs/stone_tiles6.png). Meshy makes one object a generation (the weapon sheet gave only the bow), but its
  Relief mode (Low Relief, 20 credits) raises the whole picture at once, and its download carries the depth map it raised (16-bit,
  the sheet scaled ×1.64). tools/ground/relief_tiles.py cuts each tile's height field from it (the sheet→depth map fitted from the
  tiles' corners; joints at the ground, stone tops 6 cm up, the rim dropping under it) and its colour from the painting itself (the
  white round it filled from the nearest paint, darker); tools/relief-tiles.mjs simplifies each with meshoptimizer (8 mm: ~1k
  triangles a tile; 2 mm keeps ~6k) and writes it as a GLB. One to a path cell, a quarter turn at random, a hair off square.
  Then (the person: the relief's stone tops are dished): Meshy guesses height from brightness and the painting lights each stone's
  rim — 85% of the stones came out with middles ~15% of their height below their rims. So only the outlines and fine detail are
  taken from it now: stones are what stands above the joints and isn't olive (the painted grass is R≈G, B low — the tufts Meshy had
  raised as lumps lie flat with the joints), holes filled; each gets a quarter-round edge 1.6 cm wide up to its own top (its height in
  Meshy's map, 0.7–1.1 of 5 cm), a 4 mm crown, and Meshy's cracks and pits laid back on (a 2.5 px high-pass: down fully, up a
  quarter). The colour moved toward the camp's (gains measured in the game against the painted path: stones ×1.30/1.37/1.26, the
  green ×1.12/1.15/1.1). Under the tiles the painting's own path gives way to earth and moss (bigGround's under mask, wider for
  tiles), and `&tsink=cm` sinks them: at 1.5 cm the joints go under the ground, the earth shows between the stones and the tiles'
  square edges disappear — stones set in the ground (the person's ask: the tiles' grass level with the ground's).
  Then (the person: GPT painted the shadows deep, and a tile turned round shows them pointing another way): the light is taken
  out of the stones' paint (relief_tiles.py, DELIGHT): each stone's rim — lit one side, shadowed the other — takes the colour from
  10 px inside it (half the nearest, half a blur: the nearest alone drew streaks), the broad light across its face is evened (its
  brightness over a 14 px blur of it, within the stone, 0.7–1.45), and its edge is darkened all the way round instead (to 0.7 at the
  very edge), so it keeps its outline whichever way it is turned; the relief is lit in the game.
  The person: better than the hand-made slabs, and the way is understood — but the camp's path stays painted with the whole
  ground (this one kept, `&path=tiles`, for later), and the earth-with-pebbles texture laid under it (bigGround's under mask:
  the dirt and moss tiles) is not to be used again.
- The fence bay down to 700 triangles (slim-gen3d ERR=0.03 from the filled Meshy bay; 500 thinned the rails to broken lines):
  42 bays 72k → 29k, no change to be seen at the game's distance. The headstone kinds are drawn at random each load: gothic and
  old (8k each) came to 11 of the 14 in one count, 88k — they are the next to bring down.
  Tried: the gothic and old headstones from their 8k down to 3k and 2k fold faces over again (black patches; Pixal3D's
  tangled topology) — the person will remake them in Meshy. (Found on the way: slim-gen3d fed a model it had written itself —
  quantized — gave all-zero normals, the model black; it dequantizes first now.) The Celtic cross now stands once only, at a plot
  drawn at random, the rest the three headstones; the angel 0.7 m to the screen's right, (12.7, 28.7), off the tree's roots.
- The lantern post from Meshy (the person: High Detail with Add Low-Poly — 1,748 triangles as it came, textured; one 4-edge hole
  closed): its arm points the way the Pixal3D post's did (−x), so it drops into the same places — 4 posts 16.8k → 7k.
- Pixal3D can make low-poly after all: its template decimates (DecimateMesh, 700,000 by default) before it unwraps and bakes the
  texture. We had been decimating its finished 700k model afterwards, across its many small map islands — hence the folds and
  black patches below ~8k. With DecimateMesh at 3000 (workflow gt_3d_headstone_gothic_lo3k in his ComfyUI) the gothic headstone
  came out at 2,998 triangles, its map baked on its own unwrap: clean, a little softer than the 8k — now in the game (8k → 3k).
  Meshy's Smart Topology still makes the better hard-surface low-poly (flat faces, sharp edges: fence bars, the crypt, the gate);
  Pixal3D this way suits the soft and worn things (trees, statues, weathered stones).
  Then the person's Meshy gothic headstone came (Smart Topology, 1,584 triangles, closed, its base flat — level as it came): crisper
  than both Pixal3D ones, carved on both faces — it is the one in the game now (8k → 1.6k). A shade lighter than the others.
  And the old headstone from Meshy too (1,203 triangles, level as it came; two flat loops are the backs of its recessed panels,
  inside the stone, left open). The camp frame now ~162k triangles (was ~250k this morning): the heaviest left are the fence
  (29k), the dead trees (5.1k each), the arched headstones (4k each, drawn most), the shrine (10.6k) and the angel (7.6k).
  Then (the person: Meshy's maps too bright; the headstones lean left overall, one here and there may lean): tools/retone.mjs
  moves a model's map to another's tone — brightness and colour, mean and spread, in Y/Cb/Cr over the painted pixels — the Meshy
  headstones to their Pixal3D ones' (Y 88±35 → 64±21, a little less blue). The models stand plumb (their upper halves drift
  0.3–1.5°); the lean is the lens: at 40° looking down, uprights at the left of the screen lean left and at the right lean right
  (`&fov=deg` tries a narrower lens from further back, the framing kept). About 3 in 10 headstones now lean 2–4° any way, sunk
  so the raised edge of the foot stays in the ground (PropBatch items' 9th field: a lean about the world's x and z, after the turn).
- The rest from Meshy (the person, Nov 28 evening; what he found: Smart Topology's untextured model is 5 credits and texturing it
  10 more, so check the bare model for holes first; each item can be regenerated free 4 times, worth it when a model comes holed):
  the arched skull headstone 961 triangles (two loops are the backs of its recessed panel, left), the skull cross 1,262 (now the
  "Celtic cross" — once per camp), both toned to their Pixal3D ones' maps. And a new crypt: Smart Topology at 5k and 7k came out
  with floating layers and dents, so High Detail (25 credits, 1.4M faces) remeshed to 8k and textured — whole all round, a real
  room inside. Its door is on its own +z (no turn); measured by rays: a doorway 0.225 wide, sill 0.15, a pointed arch to 0.72,
  the frame at z 0.60, three steps to z 0.89 — 3.5× in the camp (6.6 × 3.9 × 4.9 m, doorway 0.78 × 2.0 m, steps 0.525 high from
  z 15.15). The crypt now carries its doorway (door: frame z, width, height, sill, arch share) and the portal fills it. Walked
  up and through. Camp frame ~151k triangles.
- Zhao Yun's bow and quiver remeshed again in Meshy by the person (with their textures): bow 4.1k → 1.25k, quiver 5.1k → 1.55k
  triangles; hero_zyweap.glb 13.4k → 6.9k, 0.98 → 0.75 MB. The bow came with no string stubs left (bl_zy_weapons.py found its
  string by them): with none, the string runs tip to tip where the recurved limbs reach furthest out.
- Hidden faces (the person: are there faces buried inside the shrine and the angel to dig out?): tools/hiddenview.html draws a
  model with each triangle its own flat colour from 1,500 directions (orthographic, 2048², the upper sphere to a little below the
  horizon) and lists every triangle that lands on a pixel; tools/hidden-faces.mjs drops the rest (run by a small playwright
  script, /tmp/hidden.py). The shrine had 15% never seen (small faces deep in its crevices, 10% of its area): 10,654 → 9,082, its
  turntable pixel for pixel the same. The angel, the dead tree, the sarcophagus and the fence bay had next to none (0.1–3%).
- Two more dead trees (GPT drew both on one sheet, cut apart: tools/ground/ref/designs/gt_obj_deadtree2_big.png, _3_small.png;
  the person made them in Meshy): gs_deadtree2, the big gnarled one (2,754 triangles), and gs_deadtree3, the small one with an eye
  in its trunk (2,904). Each stands on its own mossy ground with rocks and grass — the person: a joining piece that is part of the
  model, in 3D, beats a painted patch, so long as its colour fits the painted ground — so no patch is laid under them; their maps
  toned to the Pixal3D tree's (retone.mjs). The big one's underside is open (you'd see the backs of its ground from below, never
  from the game's camera); hidden faces checked from above the horizon only (hiddenview low=0 — from below the open one's inside
  would count as seen): none. The five places: big 3.8 and 3.3 m, small 2.7 and 2.5, the Pixal3D tree once at 3.2 (25.6k → 16.4k).
- Scattered bones from GPT's sheet of loose pieces (graveyard_prop_4) through Pixal3D in his ComfyUI (the person's idea: Meshy makes
  one object and would have glued them on a plate; Pixal3D rebuilds the whole picture, every piece separate) — DecimateMesh 4000
  before the bake (workflow gt_3d_bones). Its ground came tilted 43° (the picture's camera): tools/level-pieces.mjs fits the plane
  under the pieces' lowest points and turns it level; tools/split-parts.mjs cuts the loose pieces apart (by place), each set down
  and centred. Kept: the ribcage (2,076 → 1,200), two long bones (390, 380), two chips (~170); their map, darker and browner than
  the cream bones drawn, toned toward the picture's own bone pixels (retone.mjs now takes a picture as the reference, K=0.55).
  assets.js genBone picks one (ribcage 1.6×, the rest 1.8×) wherever the camp and the wilds scattered KayKit's bones.
- Meshy parts after texturing (the person: Meshy's viewer colours an untextured Smart Topology model's parts, but a textured one has no
  split button): Smart Topology builds its models from separate, unconnected pieces, and they stay separate in the textured GLB, so
  tools/split-parts.mjs (by place) cuts them apart with their map. Counted: arched headstone 3 (stone, skull, the horned ornament —
  the person's three), Celtic/skull cross 5, old 3, gothic 2, lantern post 22 (the flame its own piece), skull candles 17 (the skull
  with its two fused candles, a loose candle, each flame, leaves, rocks), the reliquary coffin 21 (its box, lid, cross, rings, straps
  each apart). High Detail remeshed (the new crypt) comes as one piece. So parts can be recombined into new props, the flames given
  their own glow, and the coffin's lid could open for the egg. (split-parts centres each piece; a KEEP option to leave them in place
  is the next step when recombining.)
- The small props from Meshy (the person: GPT's six designs; Smart Topology ~600–1,200 each): the reliquary coffin (944) in the KayKit
  coffin's place by the crypt (still the egg's), the bench (586), the banner pole with candles (1,087) for the skull post, the skull
  candles (1,222) left of the crypt's steps (by the lantern post it was hidden), and the candle headstone (1,152) once per camp at a
  plot drawn at random (as the cross). Each slimmed in place, then tools/split-flames.mjs: the pieces whose painted colour is flame
  (warm, bright: R > 190, R − B > 110 — the wax candles are R − B ≈ 75) to a _flame model in the same frame, drawn unlit
  (propMat flame: a MeshBasicMaterial), with a glow sprite at the flames' middle (world.js genLit). The bodies toned toward the
  toned Meshy headstone's map (K 0.5). One of the skull's four flames is fused to its candle and stays lit by the scene.
  Then (the person: the candles to the front, the crossbar turned 90° to point left): tools/turn-pieces.mjs lists a model's loose
  pieces and turns chosen ones about an upright axis — the flag, the crossbar and its three brackets turned −94° about the pole
  (−0.032, −0.001), and the whole banner placed at 2.29 rad, so the candles face the camera and the flag hangs to the screen's left
  and faces it. The first prop made by rearranging a Meshy model's own parts. The flames' glow smaller and fainter (0.7 + 0.6 ×
  their spread, 0.7): at the candle headstone it had washed the stone out white.
  And the two lantern posts west of the crossing (22.1, 21.5 and 22.1, 26.5): first turned a quarter (arms to the screen's right),
  then, the person's second thought, kept facing as they were but left for right (r π/2 → 0): the lamps to the screen's left, the
  flags on the right of the post, facing the camera.
  No pumpkins in the generated camp any more (the person, Nov 28): neither the three jack-o'-lanterns nor the small ones among
  the loose bones (?gen=0 keeps them).
- The painted camp on the main address (Nov 28, the person: hardly anyone is playing yet; the main address from now on): paint,
  big, gen and skirts are on by default (terrain.js onByDefault; GEN exported with PAINT), each turned off with =0 — ?paint=0 is
  the KayKit camp as it was, ?gen=0 its KayKit props, ?skirts=0, ?big=0 the splat-map ground. assets.js loads gen_scene unless
  paint or gen is 0. The opt-in trials stay opt-in (&path=tiles, &tsink, &stones, &flat, &bigimg, &det).
- The joins painted into the ground (Nov 28, the person: no separate patches under things — let Comfy paint the joins; and a
  higher resolution). What came out of trying:
  - tools/ground/footprints.py reads every placed thing out of the game, with its model's real foot: its triangles cut a little
    above its lowest point and laid flat (a lantern's post, not its arm; a gate's two pillars). layoutmap2.py / colourmap.py draw
    the layout with them: path, earth, moss, near-black footings, a ring of bright yellow-green round each foot (what grows
    there), tan roots round the Pixal3D tree (the person's Meshy trees stand on their own modelled roots: only moss under them).
  - Qwen as an editor (workflow.edit_refs) ignored the layout while GPT's whole-camp picture was among its references — that
    picture has our very paths, and it copied it (same seed, different maps: the same painting). Without it the layout is followed
    to the pixel. Loud colours (magenta, red) came back as paint; colours a ground could have, far apart, work.
  - The person's GPT close-ups of joins, seen from above (tools/ground/ref/joins: a headstone's stone base, a fence's foot with
    the iron painted out, tree roots with the tree painted out — only the join left to look at), each named in the prompt for
    its colour (camp_prompt13.txt): the footings then come out as worn stone bases, the moss and pebbles round them.
  - Graves were tried (dark beds, then low mounds from the person's reference): too much, or loaves of bread. Left out — the
    person's effect picture (Moonlit Graveyard) has none, only a few tufts and pebbles at each foot.
  - The camp painting the person likes stays: classgrade.py brings the new painting to its colours kind by kind (path, earth,
    moss, in Lab), hybrid.py takes from it only each foot and 0.1 m round it (feathered 0.08 m; the rings a little less
    saturated and darker), the old ground everywhere else. Text-only img2img (no references) and the editor run over a pasted
    collage both failed: the first went bright green and realistic, the second copied the collage as it was.
  - 4096: no upscale model, so tiles_refine.py doubles it (Lanczos), cuts 3×3 tiles of 1536 overlapping by 256, Qwen repaints
    each lightly from sigma 0.45 (camp_prompt_refine.txt, workflow.img2img_tiles — ~6 s a tile), sewn back with feathered seams
    (none to see), and its broad colour put back to the 2048's (detail from the refine, tone from the original). 3.4 MB.
  - assets/ground/camp_big.jpg is that (camp_big_A.jpg the one before). The skirts are off (`&skirts=1` brings them back), and
    the camp is laid out the same every visit when generated (world.js CAMP_SEED; ?gen=0 still draws it fresh): the painting
    has each thing's base where this layout puts it — the headstone types, their small offsets and turns, the trees' turns.
- Mending the painted footings (Nov 28, the person: the angel's plinth, a headstone, the banner and the skull candles stood on
  a lighter painted slab that showed round them — "cut those bits out, repaint what shows as moss, put them back"). Qwen had
  painted each footing as a pale stone slab a little larger than the thing. tools/ground/footpatch.py cuts a 512 px crop
  (3.25 m) of the 4096 painting round each thing (26), its foot grown 7 cm the hole; Qwen repaints only inside the hole
  (workflow.edit_inpaint: its latent masked, SetLatentNoiseMask) as moss, tufts and damp soil (camp_prompt_footpatch.txt),
  and the crops are laid back through the feathered hole. Shown the crop as an editor it put the slab back in ten of them
  (headstones mostly): those ten again from the prompt alone, not shown the picture (workflow.text_inpaint). Darkening the
  slabs instead (footshade.py) was tried first: a black hexagon showed under the banner.
  And the Pixal3D tree floated: it stands on the tips of its splayed roots — sunk 7% of its height.
- Standing things on the ground (Nov 28, the person: the Pixal3D tree leans, a bone floats — look for more like them). A check
  over every generated model (how much of its foot touches its lowest 1.5%, and whether its middle stands over that) found two
  more: the candle shrine stood tilted 12° (its back corners ~12 cm up; its bottom faces cut away as hidden, so nothing showed it),
  and every bone and the ribcage lay propped as they had in Pixal3D's heap. tools/level-roots.mjs levels a thing by its foot —
  in 24 directions round it the farthest-out low point, the plane through them (curled-up roots dropped) turned flat: the tree
  (25°; its roots' lowest quarter at the ground, sunk 2% more in the camp) and the shrine (by its plinth's edge, then centred).
  tools/rest_pose.py (trimesh's stable poses: how a loose piece comes to rest, the one nearest to how it lay) with
  dump-verts.mjs / apply-matrix.mjs lays each bone and the ribcage down on both ends (turned 15–32°).
  The person's Meshy trees' own ground (yellow moss, bluish stones) toned to the painting (tools/tone-base.mjs): the texels
  their lowest 4–14% paint, found by drawing their triangles into the map's UV space, matched in YCbCr to the painted ground
  round the four trees as the game shows it (tools/ground/ground_stats.py: its tone ×0.66, saturation ×0.78).
- Ground skirts (`&skirts=1`, terrain.js groundSkirts): a flat quad with a soft see-through edge under each prop, from one atlas,
  lit like the painted ground, a hair above it — placeholders cut from the painting itself (assets/ground/skirts_tmp.png) until
  each prop's own is painted from the effect picture.
- Before that (`&path=slab`): raised stones, not painted (`?paint=1&flat=1` shows the painted cobble of the first try). The person,
  pointing at the concept: its path is square blocks, each 4–6 flat angular slabs with slanting joints — so each 1 m path cell is
  such a block, laid by code (no two alike, nothing repeats): a straight cell is two courses across its run split by a slanting line,
  each cut by slanting joints into slabs 0.3–0.5 m across; a corner or crossing cell is 2×2 by two slanting lines. Each slab is its
  own little mesh: its quad less half the joint, edges chipped, a corner knocked off now and then, a flat top 4.5–7.5 cm up on steep
  sides with a narrow bevel, slightly tilted, tinted warmer or cooler, darker down the sides. At the path's sides they reach
  0.12–0.26 m past the cells, ragged, lower, now and then missing; a few small sunken ones stray. Lit with their own slope (a painter's
  light from the screen's upper left, the summoner's light and the lanterns from where they are). Under them the ground is darkened
  with moss in the joints (the splat map's alpha). ~500 slabs, ~60k triangles, one mesh. (First tried as Voronoi cobbles — round,
  cushiony, wrong for the concept.) Their surface (assets/ground/stone.jpg) is a stand-in made in numpy until a painted one is made.
- The lanterns light the painted ground a little more than the props (0.95 against 0.72), for the concept's warm pools.
- terrain.js groundFog: one see-through sheet 0.32 m up over the wilds around the camp — clear inside the fence, thickening over the
  first ~5 m past it, in slowly drifting patches (blue-violet).
- The textures come from the person's ComfyUI (Qwen Image 2.1 turbo; prompts in tools/ground/prompts.json: "stylized hand-painted game
  texture … classic fantasy MMORPG ground textures", top-down, even light, even density, medium brightness — asked dark, it painted
  near black; without the style words it painted photographs). Tileable: a transformer model can't be made seamless by circular padding,
  so a small node of ours (tools/ground/comfy_node_gt_seamless_roll.py, installed in ComfyUI's custom_nodes as gt_seamless_roll.py) rolls
  the latent round before every model call — three rolls a third apart each step, each pixel taken mostly from the roll it is farthest
  from a seam in (sharp 6: a plain average blurred the detail; one random roll a step left faint lines where the last steps' seams fell;
  inpainting a rolled image's seams instead left bands and broken stones). Each batch is decoded three times — as made, rolled by a half,
  by a quarter — and tools/ground/fixwrap.py takes each pixel from a decode far from its own edges (the VAE spoils ~30 px at the edges).
  grade.py brings each to the set's palette (dirt mean ≈ (98, 78, 62); the leaves graded on their bare soil, so it matches the dirt);
  make_set.py does the lot; workflow.py writes the ComfyUI workflow. About 75 s a batch of four on the person's PC. The set in use:
  dirt7 #1 (contrast eased to 0.8: full strength the clods read as polka dots), moss6 #1, cobble7 #2, leaves7 #2 (the generations are
  kept in the person's ComfyUI output, props/ground).
- Not yet: the wilds beyond the fence (still the flat vertex-coloured sheet: the change shows at the gates), the props (KayKit toon),
  the crypt floors.
