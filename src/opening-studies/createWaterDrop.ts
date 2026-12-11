import {
  DataTexture,
  DirectionalLight,
  FloatType,
  LinearFilter,
  MathUtils,
  Mesh,
  MeshPhysicalMaterial,
  NearestFilter,
  PMREMGenerator,
  RGBAFormat,
  SphereGeometry,
} from 'three';
import type { Scene, Vector2, WebGLRenderer } from 'three';

function createOutdoorReflections(renderer: WebGLRenderer) {
  const width = 256;
  const height = 128;
  const data = new Float32Array(width * height * 4);
  for (let row = 0; row < height; row++) {
    const elevation = ((row + 0.5) / height - 0.5) * Math.PI;
    const vertical = Math.sin(elevation);
    const sky = MathUtils.smoothstep(vertical, -0.1, 0.18);
    for (let column = 0; column < width; column++) {
      const azimuth = ((column + 0.5) / width - 0.5) * 2 * Math.PI;
      const horizontal = Math.cos(elevation) * Math.cos(azimuth);
      const depth = Math.cos(elevation) * Math.sin(azimuth);
      const towardsLight = Math.max(0, -0.59 * horizontal + 0.66 * vertical + 0.46 * depth);
      const cloud = 4.5 * Math.pow(towardsLight, 34);
      const skyLight = sky * (0.59 + 0.51 * (1 - Math.max(0, vertical)));
      const ground = (1 - sky) * (0.06 + 0.02 * (horizontal + 1));
      const i = (row * width + column) * 4;
      data[i] = skyLight * 0.69 + cloud * 0.86 + ground * 0.57;
      data[i + 1] = skyLight * 0.84 + cloud * 0.94 + ground * 0.73;
      data[i + 2] = skyLight + cloud + ground * 0.74;
      data[i + 3] = 1;
    }
  }
  const sky = new DataTexture(data, width, height, RGBAFormat, FloatType);
  const filter = renderer.extensions.has('OES_texture_float_linear') ? LinearFilter : NearestFilter;
  sky.minFilter = filter;
  sky.magFilter = filter;
  sky.needsUpdate = true;
  const pmrem = new PMREMGenerator(renderer);
  const reflections = pmrem.fromEquirectangular(sky);
  pmrem.dispose();
  sky.dispose();
  return reflections;
}

export function createWaterDrop(renderer: WebGLRenderer, scene: Scene) {
  const geometry = new SphereGeometry(1, 64, 48);
  const vertices = geometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const height = Math.max(0, vertices.getY(i));
    const shoulder = 1 - 0.18 * height * height;
    vertices.setX(i, vertices.getX(i) * shoulder + 0.1 * height * height);
    vertices.setZ(i, vertices.getZ(i) * shoulder);
  }
  geometry.computeVertexNormals();

  const material = new MeshPhysicalMaterial({
    color: 0xfaffff,
    roughness: 0.026,
    transmission: 1,
    ior: 1.333,
    thickness: 1.32,
    attenuationColor: 0xc9efeb,
    attenuationDistance: 3,
    envMapIntensity: 1.06,
  });
  const drop = new Mesh(geometry, material);
  drop.name = 'Water droplet';
  const reflections = createOutdoorReflections(renderer);
  material.envMap = reflections.texture;

  const sun = new DirectionalLight(0xd9f0fa, 1.65);
  sun.position.set(-2.7, 3.9, 4);
  scene.add(drop, sun);

  const position = (
    progress: number,
    time: number,
    pointer: Vector2,
    press: number,
    aspect: number,
    center: Vector2,
    landing: Vector2,
  ) => {
    const framing = Math.min(1, aspect / 0.73);
    landing.set(-0.075 * framing, -0.3);
    const fall = MathUtils.smoothstep(progress, 0.015, 0.435);
    const spread = MathUtils.smoothstep(progress, 0.435, 0.55);
    const merge = MathUtils.smoothstep(progress, 0.49, 0.586);
    const radius = 0.215 * framing * (1 - 0.035 * press * (1 - fall));
    const ySize = radius * (1.06 - 0.92 * spread) * (1 - merge);
    const suspended = -0.013 + Math.sin(time * 1.25) * 0.006;
    const bounce = Math.sin(time * 2.4) * 0.018 * (1 - fall);
    center.set(
      landing.x + pointer.x * 0.027 * framing * (1 - fall),
      MathUtils.lerp(suspended, landing.y + ySize, fall),
    );
    drop.visible = progress < 0.586;
    drop.position.set(center.x, center.y, 0);
    drop.scale.set(radius * (1.01 + bounce + 0.35 * spread) * (1 - merge), ySize, radius);
    drop.rotation.y = pointer.x * 0.18 * (1 - fall);
    return 1 - merge;
  };
  const dispose = () => {
    scene.remove(drop, sun);
    geometry.dispose();
    material.dispose();
    reflections.dispose();
    sun.dispose();
  };
  return { drop, position, dispose };
}
