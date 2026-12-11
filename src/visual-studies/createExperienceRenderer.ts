import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createExperienceModel, type Experience3DStyle, type ExperienceSubject } from './experienceModels';

const resolution = 480;

function createGrain() {
  const size = 128;
  const pixels = new Uint8Array(size * size);
  let seed = 381;
  for (let index = 0; index < pixels.length; index++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    pixels[index] = 104 + (seed >>> 26);
  }
  const texture = new THREE.DataTexture(pixels, size, size, THREE.RedFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.repeat.set(3, 3);
  texture.needsUpdate = true;
  return texture;
}

function createShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d')!;
  const fade = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, '#212746');
  fade.addColorStop(.42, 'rgb(33 39 70 / 62%)');
  fade.addColorStop(1, 'rgb(33 39 70 / 0%)');
  context.fillStyle = fade;
  context.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createRenderer() {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setSize(resolution, resolution, false);
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const studioCamera = new THREE.OrthographicCamera(-1.60, 1.60, 1.60, -1.60, .1, 30);
  studioCamera.position.z = 9;
  const toyCamera = studioCamera.clone();
  toyCamera.position.set(3.25, 3.5, 8.7);
  toyCamera.lookAt(0, -.08, 0);

  const room = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(room, .05);
  room.dispose();
  pmrem.dispose();
  scene.environment = environment.texture;
  scene.environmentRotation.y = -.38;

  const key = new THREE.DirectionalLight('#fff8ef', 2.3);
  const fill = new THREE.DirectionalLight('#dce8ff', .60);
  const rim = new THREE.DirectionalLight('#ffffff', 1.15);
  key.position.set(-3, 5, 3);
  fill.position.set(4, 1, 5);
  rim.position.set(2, 5, -4);
  scene.add(key, fill, rim, new THREE.HemisphereLight('#fffdf9', '#9696b9', .68));

  const grain = createGrain();
  const shadowTexture = createShadowTexture();
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.92), new THREE.MeshBasicMaterial({
    map: shadowTexture, transparent: true, depthWrite: false, opacity: .26,
  }));
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);

  const models = new Map<string, ReturnType<typeof createExperienceModel>>();

  function draw(canvas: HTMLCanvasElement, subject: ExperienceSubject, style: Experience3DStyle,
    { pitch = 0, yaw = 0, progress = 0 } = {}) {
    const context = canvas.getContext('2d');
    if (!context || renderer.getContext().isContextLost()) return false;
    const id = `${style}-${subject}`;
    let entry = models.get(id);
    if (!entry) {
      entry = createExperienceModel(subject, style, grain);
      models.set(id, entry);
    }
    const { model, bottom, pose } = entry;
    const studio = style === 'studio';
    pose?.(progress);
    if (!studio) model.rotation.set(pitch + .035, yaw - .09, -.055);
    shadow.visible = !studio;
    shadow.position.set(.08, bottom - .11, -.16);
    shadow.scale.set(subject === 'awards' ? .67 : 1, subject === 'education' ? 1.17 : 1, 1);
    scene.add(model);
    try {
      renderer.render(scene, studio ? studioCamera : toyCamera);
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(renderer.domElement, 0, 0, canvas.width, canvas.height);
    } finally {
      scene.remove(model);
    }
    return true;
  }

  function dispose() {
    for (const { model, materials } of models.values()) {
      model.traverse(node => { if (node instanceof THREE.Mesh) node.geometry.dispose(); });
      Object.values(materials).forEach(material => material.dispose());
    }
    grain.dispose();
    shadow.geometry.dispose();
    shadow.material.dispose();
    shadowTexture.dispose();
    environment.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }

  return { draw, dispose };
}

let shared: ReturnType<typeof createRenderer> | undefined;
let users = 0;

export function acquireExperienceRenderer() {
  const renderer = shared ??= createRenderer();
  users++;
  return {
    draw: renderer.draw,
    release() {
      if (--users === 0) {
        shared = undefined;
        renderer.dispose();
      }
    },
  };
}
