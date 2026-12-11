import { Color, MathUtils, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial } from 'three';
import type { WebGLRenderer } from 'three';

const vertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uDrift;
  uniform float uOpacity;
  uniform float uSeed;
  uniform vec3 uShade;
  uniform vec3 uLight;
  varying vec2 vUv;

  float hash(vec2 point) {
    vec3 p = fract(vec3(point.xyx) * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise(vec2 point) {
    vec2 cell = floor(point);
    vec2 sub = fract(point);
    vec2 t = sub * sub * (3.0 - 2.0 * sub);
    return mix(
      mix(hash(cell), hash(cell + vec2(1.0, 0.0)), t.x),
      mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), t.x),
      t.y
    );
  }

  float billows(vec2 point) {
    mat2 twist = mat2(1.65, -1.21, 1.21, 1.65);
    float shape = 0.54 * noise(point);
    point = twist * point;
    shape += 0.26 * noise(point);
    point = twist * point;
    shape += 0.13 * noise(point);
    return shape + 0.07 * noise(twist * point);
  }

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    vec2 domain = p * vec2(2.8, 2.2) + vec2(uSeed, uSeed * 0.81);
    domain += vec2(uDrift * 0.83, -uDrift * 0.53);
    domain.y += 0.46 * noise(domain * 0.75);
    float fog = billows(domain);
    float envelope = 1.0 - smoothstep(0.21, 0.99, length(p));
    float density = smoothstep(0.21, 0.71, fog) * envelope;
    float facingLight = fog - billows(domain + vec2(-0.21, 0.26));
    float light = clamp(0.44 + facingLight * 1.85 + fog * 0.28, 0.16, 0.93);
    gl_FragColor = vec4(mix(uShade, uLight, light), density * uOpacity);
    #include <colorspace_fragment>
  }
`;

export function createCloudReveal() {
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 2);
  camera.position.z = 1;
  const geometry = new PlaneGeometry(2, 2);
  const clouds = [
    { direction: 1, seed: 3.9, shade: '#74859c', light: '#e4d8dc' },
    { direction: -1, seed: 12.8, shade: '#687f9b', light: '#d8dce4' },
  ].map(({ direction, seed, shade, light }) => {
    const uniforms = {
      uDrift: { value: 0 },
      uOpacity: { value: 0 },
      uSeed: { value: seed },
      uShade: { value: new Color(shade) },
      uLight: { value: new Color(light) },
    };
    const material = new ShaderMaterial({
      uniforms, vertexShader, fragmentShader,
      transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    });
    const cloud = new Mesh(geometry, material);
    scene.add(cloud);
    return { cloud, material, uniforms, direction };
  });

  return {
    render(renderer: WebGLRenderer, aspect: number, seconds: number) {
      // The fingers first emerge around the middle of the approach clip.
      const veil = MathUtils.smoothstep(seconds, 0.55, 1.62);
      const cleared = MathUtils.smoothstep(seconds, 1.68, 4.02);
      if (veil === 0 || cleared === 1) return;
      const portrait = aspect < 0.8;
      for (const { cloud, uniforms, direction } of clouds) {
        cloud.position.set(
          direction * ((portrait ? 0.55 : 0.50) + 0.29 * cleared),
          direction * ((portrait ? 0.36 : 0.54) + 0.19 * cleared),
          0,
        );
        cloud.scale.set(portrait ? 0.69 : 0.46, portrait ? 0.36 : 0.50, 1);
        cloud.rotation.z = direction > 0 ? -0.28 : 2.84;
        uniforms.uDrift.value = cleared;
        uniforms.uOpacity.value = (direction > 0 ? 0.56 : 0.51) * veil * (1 - cleared);
      }
      const autoClear = renderer.autoClear;
      renderer.autoClear = false;
      try {
        renderer.render(scene, camera);
      } finally {
        renderer.autoClear = autoClear;
      }
    },
    dispose() {
      geometry.dispose();
      clouds.forEach(({ material }) => material.dispose());
      scene.clear();
    },
  };
}
