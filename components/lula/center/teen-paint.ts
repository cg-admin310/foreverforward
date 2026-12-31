// The painted look: a few soft tones of light, and an ink line around the shape.

import * as THREE from "three";

let tones: THREE.DataTexture | null = null;
function steps() {
  if (!tones) {
    tones = new THREE.DataTexture(new Uint8Array([150, 190, 232, 255]), 4, 1, THREE.RedFormat);
    tones.minFilter = tones.magFilter = THREE.LinearFilter;
    tones.needsUpdate = true;
  }
  return tones;
}

/**
 * Changing clothes: a line of light climbs the body. The armor shows below it and
 * the clothes show above it. Heights are measured on the standing model.
 */
export interface Line {
  at: { value: number };
  /** 1 keeps what's below the line, -1 keeps what's above. */
  keep: { value: number };
}
function cutAt(s: { uniforms: Record<string, { value: unknown }>; vertexShader: string; fragmentShader: string }, line: Line) {
  s.uniforms.uAt = line.at;
  s.uniforms.uKeep = line.keep;
  s.vertexShader = s.vertexShader.replace("void main() {", "varying float vTall;\nvoid main() {\n vTall = position.y;");
  s.fragmentShader = s.fragmentShader
    .replace("void main() {", "varying float vTall;\nuniform float uAt;\nuniform float uKeep;\nvoid main() {\n if ((vTall - uAt) * uKeep > 0.0) discard;")
    .replace("#include <opaque_fragment>", "#include <opaque_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.45, 1.0, 0.9), 1.0 - smoothstep(0.0, 0.13, abs(vTall - uAt)));");
}

export function teenPaint(picture: THREE.Texture, line: Line) {
  picture.colorSpace = THREE.SRGBColorSpace;
  picture.flipY = false;
  picture.anisotropy = 4;
  picture.needsUpdate = true;
  const paint = new THREE.MeshToonMaterial({ map: picture, vertexColors: true, gradientMap: steps(), alphaTest: 0.3, side: THREE.DoubleSide, toneMapped: false });
  paint.onBeforeCompile = (s) => cutAt(s, line);
  return paint;
}

/** The same shape, a hair bigger and seen from inside. The fourth color number says how thick: 1 is full, 0.6 is none. */
export function inkPaint(line: Line) {
  const ink = new THREE.MeshBasicMaterial({ color: "#1a0f12", side: THREE.BackSide, vertexColors: true, toneMapped: false });
  ink.onBeforeCompile = (s) => {
    cutAt(s, line);
    s.vertexShader = s.vertexShader
      .replace("#include <begin_vertex>", "vec3 transformed = position + normalize(normal) * 0.0045 * clamp((color.a - 0.6) * 2.5, 0.0, 1.0);")
      .replace("#include <color_vertex>", "#include <color_vertex>\n vColor.rgb = vec3(1.0);");
    s.fragmentShader = s.fragmentShader.replace("#include <color_fragment>", "if (vColor.a < 0.68) discard;");
  };
  return ink;
}
