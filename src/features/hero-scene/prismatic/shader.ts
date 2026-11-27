import { MERCURY_GLSL } from "../glsl/mercury";

/**
 * Prismatic Slats — coloured liquid refracted through fluted glass.
 *
 * A faithful clone of the React Bits Pro "Prismatic Slats" model, drawn on one
 * fullscreen quad over the GPU Navier–Stokes field:
 *
 *   dye        two-colour liquid (R = colour A, G = colour B) stirred by the
 *              pointer, sampled through the glass
 *   flutes     `uFlutes` cylindrical lenses at `uAngle`; each bends and
 *              compresses the dye behind it by `uRefraction`, its profile
 *              shaped by `uSoftness` (flat middle / sharp seam → gentle curve)
 *   sway       flutes slide along their length by `uWave` at `uWaveFrequency`,
 *              and drift sideways by `uDrift`
 *   optics     chromatic `uAberration` splits R/G/B at the seams, a specular
 *              `uHighlight` line sits across each flute at `uLightAngle`, and
 *              `uGrain` lays film grain weighted toward the darks
 *
 * The two liquid colours lean by stroke direction: up-and-to-the-right pours
 * colour B, down-and-to-the-left pours colour A (decided scene-side, stored in
 * the dye channels).
 */
export const PRISMATIC_FRAG = /* glsl */ `
precision highp float;

uniform float uTime;
uniform float uAspect;
uniform sampler2D uDensity;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uBackground;

uniform float uFlutes;
uniform float uAngle;
uniform float uRefraction;
uniform float uAberration;
uniform float uSoftness;
uniform float uWave;
uniform float uWaveFrequency;
uniform float uDrift;
uniform float uHighlight;
uniform float uHighlightSoftness;
uniform float uLightAngle;
uniform float uTexture;
uniform float uGrain;
uniform float uSpeed;

varying vec2 vUv;

${MERCURY_GLSL}

#define PI 3.14159265359
#define TAU 6.28318530718

void main() {
  float t = uTime * uSpeed;

  // Centred, aspect-correct space so the flutes stay isotropic on any window.
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);

  // Rotate into flute space: q.x runs across the flutes, q.y along them.
  float a = uAngle * 0.01745329; // degrees → radians
  float c = cos(a);
  float sn = sin(a);
  mat2 Rf = mat2(c, sn, -sn, c); // p → q
  mat2 Ri = mat2(c, -sn, sn, c); // q → p
  vec2 q = Rf * p;

  // Sway the flutes along their length, then slide them sideways (drift).
  float sway = uWave * sin(q.y * uWaveFrequency * TAU + t);
  float s = q.x * uFlutes + sway * uFlutes + uDrift * t;
  float frac = fract(s);
  float x = (frac - 0.5) * 2.0; // −1..1 across one flute

  // Lens profile. softness 0 keeps a flat middle with a sharp bend at the
  // seam; softness 1 is a gentle cylinder curve throughout.
  float plateau = sign(x) * pow(abs(x), 3.0);
  float curved = sin(x * 1.5707963);
  float bend = mix(plateau, curved, uSoftness);

  // Each flute compresses the slice of dye behind it into its OWN width. The
  // offset is bounded to within a single flute (refraction 4 → ±0.5 flute), so
  // a flute only samples its own neighbourhood: the slats stay separate and a
  // stir stays under the cursor instead of smearing colour across every flute.
  float dq = bend * (uRefraction * 0.125) / uFlutes;
  float ra = 1.0 + uAberration * 0.6;
  float ba = 1.0 - uAberration * 0.6;
  vec2 uvR = (Ri * (q + vec2(dq * ra, 0.0))) / vec2(uAspect, 1.0) + 0.5;
  vec2 uvG = (Ri * (q + vec2(dq, 0.0))) / vec2(uAspect, 1.0) + 0.5;
  vec2 uvB = (Ri * (q + vec2(dq * ba, 0.0))) / vec2(uAspect, 1.0) + 0.5;

  float dyeR = texture2D(uDensity, uvR).r;
  float dyeG = texture2D(uDensity, uvG).g;
  float dyeB = texture2D(uDensity, uvB).b;

  // Two-colour liquid over the ground.
  vec3 col = uBackground;
  col = mix(col, uColorA, clamp(dyeR, 0.0, 1.0));
  col = mix(col, uColorB, clamp(dyeG, 0.0, 1.0));
  col += (dyeR - dyeG) * 0.04 * (ra - ba); // faint seam fringe

  // A slow swirl in the surface behind the glass, so it never sits dead flat.
  float tex = mNoise(vUv * 3.0 + vec2(t * 0.05, -t * 0.04)) - 0.5;
  col += tex * uTexture * 0.05;

  // Dark groove between the flutes: this is what makes each slat read as a
  // separate reeded rib instead of one continuous sheet.
  float groove = smoothstep(0.0, 0.08, frac) * smoothstep(1.0, 0.92, frac);
  col *= mix(0.3, 1.0, groove);

  // Specular line across each flute, but only where there is liquid — an empty
  // flute stays dark, so the pointer lights up its own patch and nothing else.
  float hp = 0.5 + 0.5 * cos(uLightAngle * 0.01745329);
  float hd = abs(frac - hp);
  hd = min(hd, 1.0 - hd);
  float hlWidth = mix(0.015, 0.5, uHighlightSoftness);
  float hl = 1.0 - smoothstep(0.0, hlWidth, hd);
  hl = pow(hl, mix(5.0, 1.0, uHighlightSoftness));
  col += vec3(1.0, 0.98, 0.94) * hl * uHighlight * (dyeR + dyeG) * groove;

  // Film grain, weighted toward the darker areas so highlights stay clean.
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  float g = mHash(gl_FragCoord.xy + fract(t) * 91.0) - 0.5;
  col += g * uGrain * (1.0 - lum);

  gl_FragColor = vec4(max(col, 0.0), 1.0);
}
`;