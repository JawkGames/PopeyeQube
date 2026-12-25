// The one material of the game: vertex colour + per-vertex roughness / metal / glow / ambient occlusion, outfit slots,
// a coloured rim light and height fog that matches the sky. One shader = no hitches when something new appears.
import * as T from "three";
export const uni = { // shared by every clay material
  uRim: { value: new T.Color("#bfe3ff") }, uRimPow: { value: 0.55 },
  uFogA: { value: new T.Color("#9fd0e8") }, uFogB: { value: new T.Color("#e8f3f6") }, uFogD: { value: new T.Vector3(26, 90, 0.9) }, // start, end, max
  uSea: { value: -5 }, uTime: { value: 0 }, uGlow: { value: 1 },
};
// body colour → skin colour (see skins.js), in hue / saturation / brightness
const SKIN = `vec3 toHsv(vec3 c){ vec4 p = mix(vec4(c.bg, -1., 2. / 3.), vec4(c.gb, 0., -1. / 3.), step(c.b, c.g)), q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r)); float d = q.x - min(q.w, q.y); return vec3(abs(q.z + (q.w - q.y) / (6. * d + 1e-6)), d / (q.x + 1e-6), q.x); }
vec3 toRgb(vec3 c){ return c.z * mix(vec3(1.), clamp(abs(fract(c.xxx + vec3(1., 2. / 3., 1. / 3.)) * 6. - 3.) - 1., 0., 1.), c.y); }
vec3 reskin(vec3 c){ vec3 h = toHsv(c); float d = abs(fract(h.x - uBody.x + .5) - .5), k = smoothstep(uBody.y, uBody.y * .7, d) * smoothstep(uBody.z * .7, uBody.z, h.y); return mix(c, toRgb(vec3(fract(uSkin.x + (h.x - uBody.x) * .6 + 1.), min(1., h.y * uSkin.y), min(1., h.z * uSkin.z))), k) * mix(vec3(1.), toRgb(vec3(uSkin.x, uSkin.w, 1.)), step(.001, uSkin.w) * smoothstep(.16, .08, h.y) * smoothstep(.5, .7, h.z)); }`;
const slots = () => ({ value: Array.from({ length: 6 }, () => new T.Color(1, 1, 1)) });
export function clay({ skin = false, wave = "", side = T.FrontSide, opacity = 1, tint = null, map = null, flash = false, env = 1, rim = 1 } = {}) {
  const m = new T.MeshStandardMaterial({ color: "#ffffff", vertexColors: false, side, transparent: opacity < 1, opacity, envMapIntensity: env });
  const own = (m.userData.uni = { uSlot: slots(), uFlash: { value: new T.Vector4(1, 1, 1, 0) }, uTint: { value: new T.Color(tint || "#ffffff") }, uRimK: { value: rim }, uFade: { value: 1 }, uBody: { value: new T.Vector4(0, 0, 0, 0) }, uSkin: { value: new T.Vector4(0, 1, 1, 0) } });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni, own);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nattribute vec4 paint; attribute vec4 mat; varying vec3 vPaint; varying vec4 vMat; varying vec3 vWorld; uniform vec3 uSlot[6]; uniform float uTime; uniform vec4 uBody; uniform vec4 uSkin;
${SKIN}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        int sl = int(paint.a * 255. + .5); vPaint = pow(uBody.w > .5 ? reskin(paint.rgb) : paint.rgb, vec3(2.2)) * (sl > 0 ? uSlot[sl] : vec3(1.)); vMat = mat; ${wave}
        #ifdef USE_INSTANCING_COLOR
          vPaint *= instanceColor;
        #endif`)
      .replace("#include <color_vertex>", "")
      .replace("#include <project_vertex>", `#include <project_vertex>
        { vec4 wp = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
        #endif
        vWorld = (modelMatrix * wp).xyz; }`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vPaint; varying vec4 vMat; varying vec3 vWorld; uniform vec3 uRim, uFogA, uFogB, uTint, uFogD; uniform vec4 uFlash; uniform float uRimPow, uSea, uRimK, uGlow, uFade;`)
      .replace("#include <color_fragment>", "diffuseColor.rgb *= vPaint * uTint;")
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = max(.06, vMat.x);")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vMat.y;")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += vPaint * uTint * vMat.z * 2.2 * uGlow;")
      .replace("#include <aomap_fragment>", `float ao = vMat.w; reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao * ao; reflectedLight.directDiffuse *= mix(.55, 1., ao);
        { float nv = saturate(dot(normal, normalize(vViewPosition))); float up = saturate(normal.y * .5 + .6); reflectedLight.indirectDiffuse += uRim * uRimK * uRimPow * pow(1. - nv, 3.2) * up * mix(.35, 1., ao); }`)
      .replace("#include <tonemapping_fragment>", `{ float d = length(vViewPosition), k = smoothstep(uFogD.x, uFogD.y, d) * uFogD.z; float low = exp(-max(0., vWorld.y - uSea) * .16); k = max(k, low * .5 * smoothstep(uFogD.x * .55, uFogD.y * .6, d));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(uFogA, uFogB, saturate(.5 + (vWorld.y - uSea) * .02)), k); gl_FragColor.rgb = mix(gl_FragColor.rgb, uFlash.rgb, uFlash.a); gl_FragColor.a *= uFade; }
        #include <tonemapping_fragment>`);
  };
  m.customProgramCacheKey = () => "clay" + skin + wave;
  return m;
}

