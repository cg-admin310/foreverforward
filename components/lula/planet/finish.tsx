"use client";

// The last pass over the picture: glow around bright things, tone mapping, and
// one color grade. It also decides how much each device can handle.

import { useEffect, useMemo, useState } from "react";
import { PerformanceMonitor } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, ToneMapping } from "@react-three/postprocessing";
import { BlendFunction, Effect, ToneMappingMode } from "postprocessing";

/** 2 is everything. 1 is phones, tablets and laptops without a graphics card: no finishing pass. 0 has no shadows either. */
export type Tier = 0 | 1 | 2;
let known: Tier | null = null;
function guess(): Tier {
  if (known !== null) return known;
  const gl = document.createElement("canvas").getContext("webgl2");
  const info = gl?.getExtension("WEBGL_debug_renderer_info");
  const chip = gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  const floats = !!gl?.getExtension("EXT_color_buffer_float");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  const memory = (navigator as { deviceMemory?: number }).deviceMemory ?? 8;
  return (known = !floats || /swiftshader|llvmpipe|basic render/i.test(chip) ? 0 : matchMedia("(pointer: coarse)").matches || Math.min(screen.width, innerWidth) < 820 || memory <= 4 || /intel/i.test(chip) ? 1 : 2);
}
/** Starts with a good guess, and steps down if this device can't keep up. */
export function useTier(): [Tier, () => void] {
  const [tier, set] = useState<Tier>(guess);
  return [tier, () => set((t) => (known = Math.max(0, t - 1) as Tier))];
}
export const DPR: Record<Tier, [number, number]> = { 0: [1, 1.25], 1: [1, 1.5], 2: [1, 1.5] };

/** Watches the speed, once everything has loaded. */
export function Watch({ slow }: { slow: () => void }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setOn(true), 3500);
    return () => clearTimeout(t);
  }, []);
  return on ? <PerformanceMonitor ms={300} iterations={10} bounds={() => [32, 200]} onDecline={slow} /> : null;
}

class Grade extends Effect {
  constructor() {
    super(
      "Grade",
      /* glsl */ `
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  // Cool shadows, warm highlights, a little more color.
  c = mix(vec3(l), c, 1.03);
  c *= mix(vec3(0.93, 0.98, 1.1), vec3(1.035, 1.0, 0.955), smoothstep(0.02, 0.6, l));
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.14);
  float e = length(uv - 0.5);
  c *= 1.0 - 0.34 * smoothstep(0.42, 0.82, e);
  // A grain too fine to see, so dark skies don't show bands.
  c += (fract(sin(dot(uv, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 400.0;
  outputColor = vec4(max(c, 0.0), inputColor.a);
}`,
      { blendFunction: BlendFunction.NORMAL }
    );
  }
}
export function Finish({ tier }: { tier: Tier }) {
  const grade = useMemo(() => new Grade(), []);
  const invalidate = useThree((s) => s.invalidate);
  // A still picture is only drawn when asked, so ask again once this is ready.
  useEffect(() => invalidate(), [invalidate, tier]);
  if (tier < 2) return null;
  return (
    <EffectComposer multisampling={4}>
      <Bloom mipmapBlur levels={6} luminanceThreshold={0.95} luminanceSmoothing={0.3} intensity={0.75} radius={0.72} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <primitive object={grade} />
    </EffectComposer>
  );
}
