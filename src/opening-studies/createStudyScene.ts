import {
  AmbientLight,
  BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import fragment from './opening.frag.glsl?raw';
import { createWaterDrop } from './createWaterDrop';

export type Idea = 'print' | 'drop' | 'fold';
export const ideaNames: Record<Idea, string> = {
  print: '손끝의 지형',
  drop: '한 방울의 정원',
  fold: '접힌 풍경',
};
export const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};

function makePaper(garden: Texture, satin: boolean) {
  const group = new Group();
  const ink = new MeshStandardMaterial({
    map: garden,
    color: 0xffffff,
    roughness: satin ? 0.43 : 0.91,
    side: DoubleSide,
  });
  const margin = new MeshStandardMaterial({
    color: satin ? 0x839695 : 0xfbefe0,
    roughness: 0.94,
    side: DoubleSide,
  });
  const sideMargin = satin ? 0.014 : 0.055;
  const topBottomMargin = satin ? 0.011 : 0.093;
  const panels: Group[] = [];
  const count = 6;
  // Every panel hinges around its left edge and samples a neighbouring strip of the same print.
  for (let i = 0; i < count; i++) {
    const sheet = new Group();
    const backing = new Mesh(new PlaneGeometry(1, 1), margin);
    backing.position.x = 0.5;
    const photo = new PlaneGeometry(1, 1);
    const uv = photo.getAttribute('uv');
    for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / count);
    const print = new Mesh(photo, ink);
    print.position.set(0.5, 0, 0.0007);
    sheet.add(backing, print);
    group.add(sheet);
    panels.push(sheet);
  }
  const position = (aspect: number, progress: number, tilt: Vector2, pull: number) => {
    const arrival = ease((progress - 0.18) / 0.82);
    const unfold = ease(progress / 0.78);
    const width =
      Math.min(1.86, aspect * (satin ? 1.14 : 1.32)) * (1 - arrival) +
      Math.max(aspect, 1672 / 941) * 1.025 * arrival;
    const height = width * ((1 - arrival) * (satin ? 0.39 : 0.35) + (arrival * 941) / 1672);
    const angle = (1 - unfold) * ((satin ? 0.68 : 0.88) - 0.43 * pull);
    let x = 0,
      z = 0;
    for (let i = 0; i < count; i++) {
      const sheet = panels[i],
        turn = (i % 2 === 0 ? 1 : -1) * angle;
      sheet.position.set(x, 0, z);
      sheet.rotation.y = turn;
      sheet.scale.set(width / count, height, 1);
      const print = sheet.children[1];
      print.scale.set(
        1 - (i === 0 || i === count - 1 ? sideMargin * (1 - arrival) : 0),
        1 - topBottomMargin * (1 - arrival),
        1,
      );
      print.position.x =
        i === 0
          ? 0.5 + (sideMargin / 2) * (1 - arrival)
          : i === count - 1
            ? 0.5 - (sideMargin / 2) * (1 - arrival)
            : 0.5;
      x += (width / count) * Math.cos(turn);
      z -= (width / count) * Math.sin(turn);
    }
    group.rotation.set(
      -((satin ? 0.18 : 0.28) - tilt.y * 0.09) * (1 - arrival),
      ((satin ? -0.2 : -0.26) + tilt.x * 0.18) * (1 - arrival),
      ((satin ? 0.077 : 0.15) + tilt.x * 0.025) * (1 - arrival),
    );
    const middle = new Vector3(x / 2, 0, (-Math.sin(angle) * width) / count / 2).applyEuler(
      group.rotation,
    );
    group.position.copy(middle).multiplyScalar(-1);
    group.position.y += 0.018 * (1 - arrival);
  };
  const dispose = () => {
    group.traverse((node) => {
      if (node instanceof Mesh) (node.geometry as BufferGeometry).dispose();
    });
    ink.dispose();
    margin.dispose();
  };
  return { group, position, dispose };
}

export function createStudyScene(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  finish: 'matte' | 'satin' = 'matte',
) {
  const gl = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });
  gl.outputColorSpace = SRGBColorSpace;
  gl.transmissionResolutionScale = 0.8;
  const texture = new Texture(img);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  texture.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy());
  const shaderScene = new Scene(),
    paperScene = new Scene(),
    camera = new OrthographicCamera(-1, 1, 0.5, -0.5, 0.01, 15);
  camera.position.z = 5;
  const uniforms = {
    uGarden: { value: texture },
    uMode: { value: 0 },
    uAspect: { value: 1 },
    uTime: { value: 0 },
    uProgress: { value: 0 },
    uPress: { value: 0 },
    uPointer: { value: new Vector2() },
    uDropCenter: { value: new Vector2() },
    uDropLanding: { value: new Vector2() },
    uDropPresence: { value: 0 },
  };
  const shader = new ShaderMaterial({
    uniforms,
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: fragment,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), shader);
  quad.frustumCulled = false;
  shaderScene.add(quad);
  const satin = finish === 'satin';
  const paper = makePaper(texture, satin);
  const sun = new DirectionalLight(new Color(satin ? '#d9eff8' : '#fff2dd'), satin ? 1.65 : 2.5);
  sun.position.set(satin ? -2 : -3, 4, 3);
  const ambient = new AmbientLight(0xffffff, satin ? 2.15 : 1.38);
  paperScene.add(paper.group, ambient, sun);
  let aspect = 1;
  let water: ReturnType<typeof createWaterDrop> | undefined;
  const tilt = new Vector2();
  const resize = (w: number, h: number) => {
    aspect = w / Math.max(1, h);
    uniforms.uAspect.value = aspect;
    camera.left = -aspect / 2;
    camera.right = aspect / 2;
    camera.updateProjectionMatrix();
    gl.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
    gl.setSize(Math.max(1, w), Math.max(1, h), false);
  };
  const renderFold = (progress: number, x: number, y: number, pull: number) => {
    if (satin) {
      // As the paper covers the screen, its print matches the unlit garden beneath it.
      const daylight = ease((progress - 0.7) / 0.3);
      sun.intensity = 1.65 * (1 - daylight);
      ambient.intensity = 2.15 + (Math.PI - 2.15) * daylight;
    }
    paper.position(aspect, progress, tilt.set(x, y), pull);
    gl.setClearColor(0, 0);
    gl.render(paperScene, camera);
  };
  const render = (idea: Idea, p: number, time: number, point: Vector2, press: number) => {
    if (idea === 'fold') {
      renderFold(p, point.x, point.y, press);
    } else {
      uniforms.uMode.value = idea === 'print' ? 0 : 1;
      uniforms.uProgress.value = p;
      uniforms.uTime.value = time;
      uniforms.uPointer.value.copy(point);
      uniforms.uPress.value = press;
      if (idea === 'drop') {
        water ??= createWaterDrop(gl, shaderScene);
        uniforms.uDropPresence.value = water.position(
          p,
          time,
          point,
          press,
          aspect,
          uniforms.uDropCenter.value,
          uniforms.uDropLanding.value,
        );
      } else if (water) {
        water.drop.visible = false;
      }
      gl.render(shaderScene, camera);
    }
  };
  const dispose = () => {
    paper.dispose();
    water?.dispose();
    texture.dispose();
    quad.geometry.dispose();
    shader.dispose();
    gl.dispose();
  };
  return { render, renderFold, resize, dispose };
}
