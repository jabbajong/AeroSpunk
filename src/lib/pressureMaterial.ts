import * as THREE from 'three'

const vertexShader = /* glsl */ `
varying vec3 vWorldNormal;
void main() {
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const fragmentShader = /* glsl */ `
varying vec3 vWorldNormal;
uniform vec3 uFlowDir;

// Simplified coolwarm-ish diverging colormap
vec3 pressureColor(float cp) {
  vec3 low = vec3(0.09, 0.35, 0.85);   // suction / low pressure -> blue
  vec3 mid = vec3(0.92, 0.92, 0.90);   // neutral -> off white
  vec3 high = vec3(0.92, 0.15, 0.12);  // stagnation / high pressure -> red
  float t = clamp(cp * 0.5 + 0.5, 0.0, 1.0);
  if (t < 0.5) return mix(low, mid, t * 2.0);
  return mix(mid, high, (t - 0.5) * 2.0);
}

void main() {
  float cp = dot(normalize(vWorldNormal), -normalize(uFlowDir));
  vec3 color = pressureColor(cp);
  gl_FragColor = vec4(color, 1.0);
}
`

export function createPressureMaterial(windDir: THREE.Vector3) {
  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uFlowDir: { value: windDir.clone() },
    },
    side: THREE.DoubleSide,
  })
}

export type PressureMaterial = ReturnType<typeof createPressureMaterial>
