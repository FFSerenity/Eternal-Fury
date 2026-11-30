// Rendering helpers: toon materials with a torch-light radius, see-through walls, outlined characters made of simple shapes,
// additive glow sprites and a small particle system. Colours are used as display colours (no colour management).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

THREE.ColorManagement.enabled = false;

// uniforms shared by every lit material
export const SH = {
  uLight: { value: new THREE.Vector3() }, uLightR: { value: 8.5 }, uAmb: { value: new THREE.Color(0.30, 0.31, 0.44) },
  uCutC: { value: new THREE.Vector2(-9999, -9999) }, uCutR: { value: 120 }, uCutZ: { value: -1e9 },
};

// shared torch lights (nearest few to the summoner are uploaded each frame): xyz + radius
export const TORCH_N = 6;
SH.uTL = { value: Array.from({ length: TORCH_N }, () => new THREE.Vector4(0, 0, 0, 0)) };
SH.uTC = { value: new THREE.Color(1.0, 0.62, 0.3) };
SH.uLightC = { value: new THREE.Color(1.0, 0.85, 0.64) };

const TOON_V = `
#include <common>
#include <skinning_pars_vertex>
varying vec3 vN; varying vec3 vW; varying vec3 vC; varying float vVZ; varying vec2 vUv;
#ifdef PLUME
attribute vec3 aPlume; varying vec3 vPl; varying vec3 vB;
#endif
void main(){
  vec3 objectNormal = vec3(normal); vec3 transformed = vec3(position);
  #ifdef PLUME
  vPl = aPlume; vB = position; // (vB: where it is in the rest pose — the paladin's tabard cross is drawn there, so it moves with the cloth)
  #endif
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 p = vec4(transformed, 1.0); vec3 n = objectNormal;
  #ifdef USE_INSTANCING
  p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
  #endif
  vec4 w = modelMatrix * p; vW = w.xyz; vN = normalize(mat3(modelMatrix) * n); vUv = uv;
  #ifdef USE_COLOR
  vC = color;
  #else
  vC = vec3(1.0);
  #endif
  #ifdef USE_INSTANCING_COLOR
  vC *= instanceColor;
  #endif
  vec4 mv = viewMatrix * w; vVZ = mv.z; gl_Position = projectionMatrix * mv;
}`;
const TOON_F = `
#define TN ${TORCH_N}
uniform vec3 uTint; uniform float uFlash; uniform vec3 uEmis; uniform float uFade; uniform vec3 uRim; uniform vec4 uStat;
uniform vec3 uLight; uniform float uLightR; uniform vec3 uAmb; uniform vec3 uLightC;
uniform vec4 uTL[TN]; uniform vec3 uTC;
uniform float uCut; uniform vec2 uCutC; uniform float uCutR; uniform float uCutZ;
#ifdef HAS_MAP
uniform sampler2D uMap;
#endif
varying vec3 vN; varying vec3 vW; varying vec3 vC; varying float vVZ; varying vec2 vUv;
float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float band(vec3 N, vec3 L){ float k = dot(N, normalize(L)); return k > 0.3 ? 1.0 : (k > -0.15 ? 0.68 : 0.42); }
void main(){
  if (uCut > 0.5) { vec2 d = gl_FragCoord.xy - uCutC; float k = length(d) / uCutR;
    if (vVZ > uCutZ + 0.8 && k < 1.0 && (k < 0.8 || h21(gl_FragCoord.xy) > (k - 0.8) / 0.2)) discard; }
  if (uFade < 0.999 && h21(gl_FragCoord.xy) > uFade) discard;
  vec3 N = normalize(vN);
  float nk = dot(N, normalize(vec3(-0.45, 1.0, 0.3)));
  float tk = nk > 0.55 ? 1.0 : (nk > 0.1 ? 0.74 : 0.52);
  float dl = length(vW.xz - uLight.xz);
  float fall = 1.0 - smoothstep(uLightR * 0.15, uLightR, dl); fall *= fall;
  vec3 lit = uAmb * tk + uLightC * fall * band(N, uLight - vW) * 0.78;
  for (int i = 0; i < TN; i++) { vec4 t = uTL[i]; if (t.w <= 0.0) continue;
    float f = max(0.0, 1.0 - length(vW - t.xyz) / t.w); f *= f;
    lit += uTC * f * band(N, t.xyz - vW) * 0.75; }
  lit = min(lit, vec3(1.12));
  #ifdef LEAFTINT
  vec3 base = uTint * (vUv.y < 0.25 ? vC : vec3(1.0)); // per-instance colour paints only the foliage rows of the palette
  #else
  vec3 base = vC * uTint;
  #endif
  #ifdef HAS_MAP
  base *= texture2D(uMap, vUv).rgb;
  #endif
  vec3 col = base * lit + uEmis;
  // rim light blends the silhouette edge toward the rim colour (so blue on a red hood stays blue, not pink)
  float rim = 1.0 - max(dot(N, normalize(cameraPosition - vW)), 0.0), rs = max(uRim.r, max(uRim.g, uRim.b));
  if (rs > 0.0) col = mix(col, uRim / rs * 1.05, smoothstep(0.42, 0.9, rim) * rs * 0.85);
  col = mix(col, uStat.rgb * (dot(col, vec3(0.3, 0.59, 0.11)) * 1.3 + 0.12), uStat.a);
  col = mix(col, vec3(1.0, 0.96, 0.9), uFlash);
  gl_FragColor = vec4(col, 1.0);
}`;
// o.u: per-character uniforms shared by all of its materials (tint/flash/emissive/fade)
export function charUniforms(o = {}) { return { uTint: { value: new THREE.Color(o.tint ?? 0xffffff) }, uFlash: { value: 0 }, uEmis: { value: new THREE.Color(o.emis ?? 0x000000) }, uFade: { value: 1 }, uRim: { value: new THREE.Color(o.rim ?? 0x000000) }, uStat: { value: new THREE.Vector4(0, 0, 0, 0) } }; }
export function toonMat(o = {}) {
  const u = o.u || charUniforms(o);
  const m = new THREE.ShaderMaterial({
    vertexShader: TOON_V, fragmentShader: TOON_F, vertexColors: o.vc !== false && !o.map, side: o.ds ? THREE.DoubleSide : THREE.FrontSide,
    uniforms: { ...SH, ...u, uCut: { value: o.cut ? 1 : 0 }, uMap: { value: o.map || null } },
  });
  m.defines = {}; if (o.map) m.defines.HAS_MAP = ''; if (o.leaf) m.defines.LEAFTINT = '';
  return m;
}
// ---------- the realistic hero (魂契 mode): smooth PBR-ish shading under the same lights as the toon world ----------
// same uniforms as the toon material (tint / flash / fade / rim / status / see-through cut), plus a normal map and metal-rough map;
// the sky key and ambient are the toon's bands made smooth, the summoner's light and the torches give wrapped diffuse + a highlight,
// and the cyan soul fire painted in the eye sockets glows on its own
const REAL_F = `
#define TN ${TORCH_N}
uniform vec3 uTint; uniform float uFlash; uniform vec3 uEmis; uniform float uFade; uniform vec3 uRim; uniform vec4 uStat;
uniform vec3 uLight; uniform float uLightR; uniform vec3 uAmb; uniform vec3 uLightC;
uniform vec4 uTL[TN]; uniform vec3 uTC;
uniform float uCut; uniform vec2 uCutC; uniform float uCutR; uniform float uCutZ;
uniform sampler2D uMap; uniform sampler2D uNMap; uniform sampler2D uMR;
uniform float uHoly; // 圣骑士 (the mace and shield): its black armour and its weapons turned to gold
#ifdef EMIS
uniform sampler2D uEm; uniform vec4 uEmC; // the dark knight's LED lines (黑骑士): where the mask is lit, the line's own colour, uEmC.a its strength
#endif
uniform vec3 uLook; // x: albedo boost (the Sentinel's dark scan 1.3), y: eye glow (its blue sockets; 0 for Zhao Yun, whose blue is cloth), z: polished metal (Zhao Yun's silver)
varying vec3 vN; varying vec3 vW; varying vec3 vC; varying float vVZ; varying vec2 vUv;
float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
#ifdef PLUME
// the 魂契 skeleton's helmet crest: vPl = (membership, 0 base .. 1 outer rim, 0 front .. 1 back along the arc)
varying vec3 vPl; uniform vec4 uPl; uniform vec4 uPlFx; // uPl: dye colour, dye amount; uPlFx: time, glow, flame, (debug)
uniform vec4 uSoul; uniform vec3 uSoulC; // the soul light inside it (by 战魂): strength 0..1, time, the ground under it, (debug); its colour
varying vec3 vB; // the rest pose, in the model's own (quantized) space: feet at y −1, the top at 1, +z forward
float sdBox(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
float vn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
#endif
vec3 perturb(vec3 N, vec3 p, vec2 uv, vec3 tn){
  vec3 dp1 = dFdx(p), dp2 = dFdy(p); vec2 du1 = dFdx(uv), du2 = dFdy(uv);
  vec3 a = cross(dp2, N), b = cross(N, dp1), T = a * du1.x + b * du2.x, B = a * du1.y + b * du2.y;
  float im = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-12)); return normalize(mat3(T * im, B * im, N) * tn); }
void light(vec3 N, vec3 V, vec3 L, vec3 c, float f, float rough, inout vec3 dif, inout vec3 spe){
  L = normalize(L); float w = max(dot(N, L) * 0.6 + 0.4, 0.0); dif += c * f * w;
  vec3 H = normalize(L + V); spe += c * f * pow(max(dot(N, H), 0.0), mix(70.0, 8.0, rough)) * (1.0 - rough); }
void main(){
  if (uCut > 0.5) { vec2 d = gl_FragCoord.xy - uCutC; float k = length(d) / uCutR;
    if (vVZ > uCutZ + 0.8 && k < 1.0 && (k < 0.8 || h21(gl_FragCoord.xy) > (k - 0.8) / 0.2)) discard; }
  if (uFade < 0.999 && h21(gl_FragCoord.xy) > uFade) discard;
  vec3 base = texture2D(uMap, vUv).rgb * uTint * uLook.x; // the scan's albedo is dark next to KayKit's bright palette
  vec3 tn = texture2D(uNMap, vUv).xyz * 2.0 - 1.0; tn.xy *= 0.85;
  vec3 N = perturb(normalize(vN), vW, vUv, tn), V = normalize(cameraPosition - vW);
  vec4 mr = texture2D(uMR, vUv); float rough = clamp(mr.g, 0.18, 1.0), metal = mr.b;
  float nk = dot(N, normalize(vec3(-0.45, 1.0, 0.3)));
  vec3 dif = uAmb * (0.75 + 0.55 * smoothstep(-0.2, 0.7, nk)), spe = vec3(0.0);
  float dl = length(vW.xz - uLight.xz), fall = 1.0 - smoothstep(uLightR * 0.15, uLightR, dl); fall *= fall;
  light(N, V, uLight - vW, uLightC, fall * 0.85, rough, dif, spe);
  for (int i = 0; i < TN; i++) { vec4 t = uTL[i]; if (t.w <= 0.0) continue;
    float f = max(0.0, 1.0 - length(vW - t.xyz) / t.w); f *= f; light(N, V, t.xyz - vW, uTC, f * 0.8, rough, dif, spe); }
  dif = min(dif, vec3(1.15));
  vec3 F0 = mix(vec3(0.05), base, metal);
  vec3 col = base * (1.0 - metal * 0.55) * dif + spe * F0 * 3.0 + uEmis;
  float eye = smoothstep(0.18, 0.4, min(base.g, base.b) - base.r) * smoothstep(0.45, 0.7, base.b) * uLook.y; vec3 eyeC = base;
  #ifdef PLUME
  eyeC = mix(base, uSoulC * 0.85, uHoly); // (the paladin's eyes burn gold)
  #endif
  col += eyeC * eye * 1.8;
  #ifdef PLUME
  col += eyeC * eye * 3.0 * uSoul.x; // the eyes burn brighter with it
  #endif
  // 圣骑士 (after the reference board's "Holy Radiance"): the black plate turned polished silver and its raised filigree gold — the bone
  // stays bone (pale and warm), nor the crest, nor the eyes. Metal: a sky mirrored from above, the lights caught sharp, a warm edge.
  // Its weapons the same way: their dark steel silver, their bright parts gold
  float hCloth = 0.0, hPlate = 0.0; // (debug)
  if (uHoly > 0.001) { vec3 a0 = texture2D(uMap, vUv).rgb; float l0 = dot(a0, vec3(0.3, 0.59, 0.11));
    #ifdef PLUME
    float plate = (1.0 - smoothstep(0.02, 0.05, a0.r - a0.b)) * (1.0 - clamp(vPl.x, 0.0, 1.0)) * (1.0 - eye), t0 = 0.15, t1 = 0.24; // (the plate is the grey of the texture: bone and leather are warm)
    #else
    float plate = 1.0, t0 = 0.4, t1 = 0.6;
    #endif
    float trim = smoothstep(t0, t1, l0);
    vec3 silver = mix(vec3(0.22, 0.23, 0.26), vec3(0.74, 0.76, 0.81), smoothstep(0.02, 0.14, l0));
    vec3 gold = mix(vec3(0.9, 0.56, 0.14), vec3(1.0, 0.85, 0.45), smoothstep(t1, t1 + 0.25, l0)), g = mix(silver, gold, trim);
    // polished: the floor below, a dark horizon band, a bright sky above (the contrast is what reads as chrome)
    vec3 Rf = reflect(-V, N); float env = mix(mix(0.42, 0.12, smoothstep(-0.6, 0.05, Rf.y)), 1.25, smoothstep(0.12, 0.85, Rf.y)), fr3 = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    vec3 mtl = g * (0.3 + 0.5 * dif) * (0.35 + env) + spe * mix(vec3(0.9), g, trim) * 2.8 + vec3(1.0, 0.85, 0.55) * fr3 * 0.25;
    #ifdef PLUME
    // the cloth (grey, not metal: the hanging skirt and the wraps) turned to worn ivory linen, gold where its threads catch the light
    float cloth = plate * (1.0 - smoothstep(0.12, 0.26, metal));
    vec3 lin = mix(vec3(0.66, 0.62, 0.55), vec3(1.0, 0.97, 0.9), smoothstep(0.03, 0.18, l0)) * (0.58 + 0.62 * dif);
    mtl = mix(mtl, mix(lin, gold * (0.5 + 0.6 * dif), trim * 0.7), cloth);
    // a gold cross down the front of the tabard, with a thin dark edge (the reference board's 神圣光辉)
    vec2 q = vec2(vB.x, vB.y + 0.22); float d = min(sdBox(q, vec2(0.022, 0.165)), sdBox(q - vec2(0.0, 0.07), vec2(0.088, 0.021))), aa = fwidth(d) + 1e-4;
    float xin = 1.0 - smoothstep(-aa, aa, d), xed = 1.0 - smoothstep(-aa, aa, d - 0.01), front = smoothstep(-0.01, 0.03, vB.z) * cloth;
    mtl = mix(mtl, vec3(0.22, 0.13, 0.05) * (0.5 + 0.5 * dif), xed * front); mtl = mix(mtl, vec3(1.0, 0.8, 0.38) * (0.5 + 0.75 * dif) + spe * 0.8, xin * front);
    hCloth = cloth; hPlate = plate;
    #endif
    col = mix(col, mtl, plate * uHoly); }
  // polished metal (Zhao Yun's armour and spear): the metal of the map mirrors a floor below, a dark horizon band and a bright sky above,
  // the lights caught sharp, a pale edge; its own colour kept (silver, the gold trim)
  if (uLook.z > 0.001) { float mm = smoothstep(0.3, 0.7, metal) * uLook.z; vec3 Rf = reflect(-V, N);
    float env = mix(mix(0.6, 0.3, smoothstep(-0.6, 0.05, Rf.y)), 1.45, smoothstep(0.12, 0.85, Rf.y)), fr3 = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    vec3 pm = base * (0.45 + 0.5 * dif) * (0.55 + env) + spe * mix(vec3(1.0), base, 0.4) * 3.2 + vec3(0.85, 0.9, 1.0) * fr3 * 0.35;
    col = mix(col, pm, mm); }
  #ifdef PLUME
  if (vPl.x > 0.002) { float m = clamp(vPl.x, 0.0, 1.0), rim = vPl.y, t = uPlFx.x;
    // dyed: the texture's light and shade in the tier colour
    float lum = dot(texture2D(uMap, vUv).rgb, vec3(0.3, 0.59, 0.11));
    vec3 dyed = uPl.rgb * (0.25 + 2.2 * lum) * (0.55 + 0.45 * dif) + spe * 0.5;
    col = mix(col, dyed, m * uPl.a);
    // glow, brightest toward the rim, breathing slowly; flames run outward along the fin
    float breathe = 0.82 + 0.18 * sin(t * 2.2 + vPl.z * 3.0);
    float fl = vn2(vec2(vPl.z * 16.0, rim * 4.0 - t * 2.4)) * 0.65 + vn2(vec2(vPl.z * 37.0 + 5.0, rim * 9.0 - t * 4.1)) * 0.35;
    float flame = uPlFx.z * smoothstep(0.15, 1.0, rim + (fl - 0.5) * 0.9);
    vec3 hot = mix(uPl.rgb, vec3(1.0, 0.92, 0.7), smoothstep(0.55, 1.0, flame) * 0.75 * uPlFx.z * uPlFx.z); // white-hot tips only on the real fire
    col += m * (uPl.rgb * uPlFx.y * (0.2 + 0.8 * rim) * breathe + hot * flame * 1.4);
    if (uPlFx.w > 0.5) col = vec3(m, rim * m, vPl.z * m); }
  // the soul light: the same cyan as the eyes, shining out of the bone from inside — strongest in the ribcage and the skull, moving up
  // through it in bands at the higher tiers, the seams of the black armour catching it, a cyan edge, white-hot where it is densest at the top
  if (uSoul.x > 0.001) { float s = uSoul.x, t = uSoul.y, hy = (vW.y - uSoul.z) / 2.25, crest = clamp(vPl.x, 0.0, 1.0);
    float lum0 = dot(texture2D(uMap, vUv).rgb, vec3(0.3, 0.59, 0.11));
    float bone = smoothstep(0.17, 0.42, lum0) * (1.0 - crest);
    float body = 0.3 + 0.7 * max(exp(-pow((hy - 0.66) / 0.14, 2.0)), exp(-pow((hy - 0.88) / 0.07, 2.0)));
    float fl = vn2(vec2(vW.x * 2.3 + vW.z * 1.7, vW.y * 3.0 - t * 1.7)) * 0.6 + vn2(vec2(vW.z * 5.1 - vW.x * 3.3, vW.y * 7.0 - t * 3.3)) * 0.4;
    float flow = mix(1.0, 0.3 + 1.4 * fl, smoothstep(0.35, 0.55, s)), pulse = 0.86 + 0.14 * sin(t * 2.6);
    vec3 hot = mix(uSoulC, vec3(0.88, 1.0, 1.0), smoothstep(0.75, 1.0, s) * smoothstep(0.6, 1.0, fl * body));
    // the bone gives way to the light (tinted, not just added: pale bone plus cyan would only burn out to white), keeping its texture
    float a = bone * clamp(s * 1.45, 0.0, 1.0) * (0.45 + 0.55 * body);
    col = mix(col, hot * (0.45 + 1.15 * s) * (0.5 + 0.9 * lum0) * (0.55 + 0.6 * body * flow) * pulse, a);
    float seam = smoothstep(0.09, 0.17, lum0) * (1.0 - smoothstep(0.19, 0.3, lum0)) * (1.0 - crest);
    float hk = 1.0 - 0.55 * uHoly; // (the paladin is bright already: its light added more softly, or it burns out to white)
    col += uSoulC * seam * smoothstep(0.6, 1.0, s) * flow * body * 0.9 * hk;
    float fr2 = 1.0 - max(dot(N, V), 0.0);
    col += uSoulC * pow(fr2, 2.2) * smoothstep(0.2, 0.6, s) * (0.4 + 0.8 * s) * pulse * (1.0 - crest * 0.7) * hk;
    if (uSoul.w > 0.5 && uSoul.w < 1.5) col = vec3(bone, seam, body); }
  if (uSoul.w > 1.5) col = vec3(hCloth, hPlate * (1.0 - hCloth), 0.0); // (debug: the paladin's cloth red, its plate green)
  #endif
  #ifdef EMIS
  // lit like an LED strip under a diffuser: the line's own flat red, a hotter core along its middle, no light spilled round it (the
  // albedo under it is darkened at build time, tools/dk-glow.py, so the lit line stays red)
  { float e = texture2D(uEm, vUv).r; vec3 led = mix(uEmC.rgb, mix(uEmC.rgb, vec3(1.0, 0.62, 0.5), 0.55), smoothstep(0.82, 1.0, e)) * uEmC.a;
    col = mix(col, led, smoothstep(0.08, 0.55, e) * min(1.0, uEmC.a)); col += led * 0.25 * smoothstep(0.5, 1.0, e) * max(0.0, uEmC.a - 1.0); }
  #endif
  float fr = 1.0 - max(dot(N, V), 0.0);
  col += vec3(0.5, 0.62, 0.85) * pow(fr, 2.5) * 0.34;               // a cool edge so the silhouette reads on dark floors
  float rs = max(uRim.r, max(uRim.g, uRim.b));
  if (rs > 0.0) col = mix(col, uRim / rs * 1.05, smoothstep(0.42, 0.9, fr) * rs * 0.85);
  col = mix(col, uStat.rgb * (dot(col, vec3(0.3, 0.59, 0.11)) * 1.3 + 0.12), uStat.a);
  col = mix(col, vec3(1.0, 0.96, 0.9), uFlash);
  gl_FragColor = vec4(col, 1.0);
}`;
export function realMat(o = {}) {
  const u = o.u || charUniforms(o);
  const defines = {}; if (o.plume) defines.PLUME = ''; if (o.em) defines.EMIS = ''; // (o.em: an emissive mask — the dark knight's LED lines)
  return new THREE.ShaderMaterial({ vertexShader: TOON_V, fragmentShader: REAL_F, defines,
    uniforms: { ...SH, ...u, uLook: u.uLook || (u.uLook = { value: new THREE.Vector3(1.3, 1, 0) }), uCut: { value: o.cut ? 1 : 0 }, uMap: { value: o.map }, uNMap: { value: o.nmap }, uMR: { value: o.mr },
      ...(o.em ? { uEm: { value: o.em }, uEmC: u.uEmC || (u.uEmC = { value: new THREE.Vector4(1.0, 0.07, 0.04, 1.0) }) } : {}) } });
}
const OUT_V = `
#include <common>
#include <skinning_pars_vertex>
uniform float uW;
void main(){
  vec3 objectNormal = vec3(normal); vec3 transformed = vec3(position);
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 p = vec4(transformed + normalize(objectNormal) * uW, 1.0);
  #ifdef USE_INSTANCING
  p = instanceMatrix * p;
  #endif
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * p;
}`;
const OUT_F = `uniform vec3 uCol; uniform float uFade; float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){ if (uFade < 0.999 && h21(gl_FragCoord.xy) > uFade) discard; gl_FragColor = vec4(uCol, 1.0); }`;
export function outlineMat(col, w = 0.045, fade = null) {
  return new THREE.ShaderMaterial({ vertexShader: OUT_V, fragmentShader: OUT_F, side: THREE.BackSide,
    uniforms: { uW: { value: w }, uCol: { value: new THREE.Color(col) }, uFade: fade || { value: 1 } } });
}

// ---------- geometry building ----------
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
export function part(geo, col, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) {
  const g = geo.index ? geo : geo; E.set(rot[0], rot[1], rot[2]); Q.setFromEuler(E); M4.compose(V.set(...pos), Q, S.set(...scl)); g.applyMatrix4(M4);
  const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g;
}
export const merge = parts => mergeGeometries(parts.map(p => p.index ? p : p), false);
const sph = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
const cap = (r, l, s = 6, rs = 12) => new THREE.CapsuleGeometry(r, l, s, rs);
const cone = (r, h, s = 12) => new THREE.ConeGeometry(r, h, s);
const cyl = (r1, r2, h, s = 10) => new THREE.CylinderGeometry(r1, r2, h, s);

// ---------- glow sprites ----------
function radialTex(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [o, col] of stops) gr.addColorStop(o, col); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t;
}
export const TEX = {
  glow: radialTex([[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)']]),
  blob: radialTex([[0, 'rgba(0,0,0,0.55)'], [0.6, 'rgba(0,0,0,0.35)'], [1, 'rgba(0,0,0,0)']]),
};
export function glowSprite(col, size, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity }));
  s.scale.setScalar(size); return s;
}

// ---------- the light beam over rare loot: a thin column of light standing straight up from the item ----------
// A ribbon that turns about its own vertical axis to face the camera (so it is always a line rising from the item, never a picture
// stuck to the screen): a white-hot core a few centimetres wide in a narrow halo of the quality's colour, energy running up it, fading
// out high above. A soft pool of light on the floor at its foot. One shared clock (beamTime, set by updateLoot).
export const beamTime = { value: 0 };
const BEAM_G = new THREE.PlaneGeometry(1, 1, 1, 1).translate(0, 0.5, 0);
const BEAM_V = `uniform float uW, uH; varying vec2 vUv;
void main() { vUv = uv; vec3 c = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vec3 v = cameraPosition - c; v.y = 0.0; if (dot(v, v) < 1e-6) v = vec3(0.0, 0.0, 1.0);
  vec3 r = normalize(vec3(v.z, 0.0, -v.x)); gl_Position = projectionMatrix * viewMatrix * vec4(c + r * (uv.x - 0.5) * uW + vec3(0.0, uv.y * uH, 0.0), 1.0); }`;
const BEAM_F = `uniform vec3 uCol; uniform float uT, uI, uSeed, uCore; varying vec2 vUv;
void main() { float x = abs(vUv.x - 0.5) * 2.0, y = vUv.y;
  float core = exp(-x * x * uCore), halo = exp(-x * x * 7.0);
  float run = pow(0.5 + 0.5 * sin(y * 22.0 - uT * 3.2 + uSeed), 5.0) * 0.55 + pow(0.5 + 0.5 * sin(y * 9.0 - uT * 1.7 + uSeed * 2.3), 3.0) * 0.3; // energy running up
  float foot = smoothstep(0.0, 0.02, y) + exp(-y * 40.0) * 0.8 * exp(-x * x * 3.0), top = pow(1.0 - y, 1.7) * (0.35 + 0.65 * smoothstep(0.0, 0.12, 1.0 - y) );
  float a = (halo * (0.42 + run * 0.9) + core * 1.15) * foot * top * uI * (0.92 + 0.08 * sin(uT * 6.0 + uSeed));
  gl_FragColor = vec4(mix(uCol, vec3(1.0), clamp(core * 0.9, 0.0, 1.0)), a); }`;
export function lootBeam(col, q) {
  const k = q >= 4 ? 1 : q === 3 ? 0.8 : 0.62, g = new THREE.Group();
  const mat = new THREE.ShaderMaterial({ vertexShader: BEAM_V, fragmentShader: BEAM_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uCol: { value: new THREE.Color(col) }, uT: beamTime, uI: { value: 0 }, uSeed: { value: Math.random() * 20 }, uW: { value: 0.5 + 0.25 * k }, uH: { value: 4 + 5 * k }, uCore: { value: 160 } } });
  const beam = new THREE.Mesh(BEAM_G, mat); beam.frustumCulled = false; beam.renderOrder = 4; g.add(beam);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: TEX.glow, color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  pool.scale.setScalar(1.1 + 0.6 * k); pool.position.y = 0.03; g.add(pool);
  g.userData = { mat, pool, k, h: mat.uniforms.uH.value }; return g;
}

// ---------- blob shadows (one instanced draw) ----------
export class Shadows {
  constructor(scene, cap = 256) {
    const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
    this.mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: TEX.blob, transparent: true, depthWrite: false }), cap);
    this.mesh.renderOrder = 1; this.mesh.frustumCulled = false; scene.add(this.mesh); this.n = 0; this.m = new THREE.Matrix4(); this.cap = cap;
  }
  begin() { this.n = 0; }
  add(x, z, r) { if (this.n >= this.cap) return; this.m.makeScale(r * 2.4, 1, r * 1.9); this.m.setPosition(x, 0.02, z); this.mesh.setMatrixAt(this.n++, this.m); }
  end() { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = true; }
}

// ---------- particles (one draw call, additive) ----------
const PV = `attribute float aSize; attribute vec3 aCol; attribute float aA; varying vec3 vC; varying float vA; uniform float uScale;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * uScale / -mv.z; vC = aCol; vA = aA; }`;
const PF = `uniform sampler2D uTex; varying vec3 vC; varying float vA; void main(){ vec4 t = texture2D(uTex, gl_PointCoord); gl_FragColor = vec4(vC * t.a * vA, t.a * vA); }`;
export class Particles {
  constructor(scene, cap = 1500) {
    this.cap = cap; this.n = 0; this.P = [];
    const g = new THREE.BufferGeometry(); this.pos = new Float32Array(cap * 3); this.col = new Float32Array(cap * 3); this.size = new Float32Array(cap); this.a = new Float32Array(cap);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(this.col, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1)); g.setAttribute('aA', new THREE.BufferAttribute(this.a, 1));
    this.mat = new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTex: { value: TEX.glow }, uScale: { value: 400 } } });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; scene.add(this.pts); this.g = g;
  }
  emit(x, y, z, n, o = {}) {
    const c = new THREE.Color(o.col ?? 0xffffff);
    for (let i = 0; i < n && this.P.length < this.cap; i++) { const a = Math.random() * Math.PI * 2, sp = (o.spd ?? 2) * (0.4 + Math.random() * 0.8);
      this.P.push({ x: x + (Math.random() - 0.5) * (o.spread ?? 0.2), y: y + (Math.random() - 0.5) * (o.spread ?? 0.2) * 0.5, z: z + (Math.random() - 0.5) * (o.spread ?? 0.2),
        vx: Math.cos(a) * sp, vy: (o.up ?? 1.5) * (0.5 + Math.random()), vz: Math.sin(a) * sp, g: o.grav ?? 3, life: 0, max: (o.life ?? 0.6) * (0.6 + Math.random() * 0.8),
        s: (o.size ?? 0.25) * (0.6 + Math.random() * 0.8), r: c.r, gg: c.g, b: c.b }); }
  }
  update(dt) {
    let j = 0; const P = this.P;
    for (let i = 0; i < P.length; i++) { const p = P[i]; p.life += dt; if (p.life >= p.max) continue; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 0.97; p.vz *= 0.97; if (p.y < 0.03) { p.y = 0.03; p.vy *= -0.3; } P[j++] = p; }
    P.length = j;
    for (let i = 0; i < j; i++) { const p = P[i], k = p.life / p.max; this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y; this.pos[i * 3 + 2] = p.z;
      this.col[i * 3] = p.r; this.col[i * 3 + 1] = p.gg; this.col[i * 3 + 2] = p.b; this.size[i] = p.s; this.a[i] = 1 - k * k; }
    this.g.setDrawRange(0, j); for (const k of ['position', 'aCol', 'aSize', 'aA']) this.g.attributes[k].needsUpdate = true;
  }
}

// ---------- energy flowing over rare and epic weapons: a slightly inflated, additive copy of the weapon with bands of light
// running from the grip to the tip (one small extra draw per such weapon; the time is shared) ----------
export const AURA_T = { value: 0 };
const AURA_V = `uniform float uInf; varying vec3 vN; varying vec3 vW; varying vec3 vL;
void main(){ vL = position; vec4 w = modelMatrix * vec4(position + normal * uInf, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const AURA_F = `uniform vec3 uCol; uniform float uT; uniform float uLen; uniform float uFade; uniform float uI; uniform vec3 uAx; varying vec3 vN; varying vec3 vW; varying vec3 vL;
void main(){
  float ly = dot(vL, uAx), y = ly / uLen, s = y * 6.2832;
  float f1 = sin(s * 1.6 - uT * 5.5 + sin(vL.x * 9.0 + vL.z * 7.0 + uT * 2.3) * 1.4);
  float f2 = sin(s * 2.7 + vL.z * 11.0 - uT * 8.0 + 1.7);
  float band = smoothstep(0.3, 0.95, f1 * 0.6 + f2 * 0.45), wisp = smoothstep(0.75, 1.0, sin(s * 4.3 - uT * 11.0 + vL.x * 13.0));
  vec3 V = normalize(cameraPosition - vW); float fr = 1.0 - abs(dot(normalize(vN), V)); fr *= fr;
  float a = (0.07 + 0.93 * band + 0.5 * wisp) * (0.5 + 0.9 * fr) * smoothstep(-0.1, 0.3, y) * uFade * uI;
  gl_FragColor = vec4(uCol * a + vec3(1.0) * a * a * 0.12, 1.0); // the brightest crests run toward white
}`;
export function auraMat(col, len, fade, inf = 0.035, i = 1, ax = new THREE.Vector3(0, 1, 0)) {
  return new THREE.ShaderMaterial({ vertexShader: AURA_V, fragmentShader: AURA_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uCol: { value: new THREE.Color(col) }, uT: AURA_T, uLen: { value: Math.max(0.3, len) }, uFade: fade || { value: 1 }, uInf: { value: inf }, uI: { value: i }, uAx: { value: ax } } });
}
export function ring(r1, r2, col, opacity = 0.8) {
  const g = new THREE.RingGeometry(r1, r2, 40); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.renderOrder = 2; return m;
}
