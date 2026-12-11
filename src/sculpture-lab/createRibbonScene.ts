import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type RibbonFinish = 'ivory' | 'cobalt' | 'metal';

export function smoothRange(progress: number, start: number, end: number) {
  const value = THREE.MathUtils.clamp((progress - start) / (end - start), 0, 1);
  return value * value * (3 - 2 * value);
}

export async function createRibbonScene(options: {
  canvas: HTMLCanvasElement;
  signal: AbortSignal;
  onError: () => void;
}) {
  const { canvas, signal, onError } = options;
  const scene = new THREE.Scene();
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.07;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  const camera = new THREE.PerspectiveCamera(34, 1, 0.01, 10);
  const sculpture = new THREE.Group();
  scene.add(sculpture);
  const modelGeometries = new Set<THREE.BufferGeometry>();
  const modelMaterials = new Set<THREE.Material>();
  const finishes: { material: THREE.MeshPhysicalMaterial; inner: boolean }[] = [];
  let environmentTarget: THREE.WebGLRenderTarget | undefined;
  let model: THREE.Object3D | undefined;
  let disposed = false;
  let renderCount = 0;
  let finish: RibbonFinish = 'cobalt';
  let progress = 0;
  const size = new THREE.Vector3();

  const key = new THREE.DirectionalLight('#fff4e8', 2.1);
  key.position.set(-0.52, 1.65, 0.85);
  key.castShadow = true;
  key.shadow.mapSize.set(512, 512);
  key.shadow.camera.left = -0.55;
  key.shadow.camera.right = 0.55;
  key.shadow.camera.top = 0.55;
  key.shadow.camera.bottom = -0.55;
  key.shadow.camera.near = 0.05;
  key.shadow.camera.far = 3;
  key.shadow.bias = -0.00012;
  key.shadow.normalBias = 0.002;
  key.shadow.radius = 5;
  key.shadow.blurSamples = 8;
  const fill = new THREE.DirectionalLight('#ccd9ff', 0.75);
  fill.position.set(0.65, 0.16, 0.5);
  const rim = new THREE.DirectionalLight('#ffffff', 1.25);
  rim.position.set(0.2, 0.55, -0.65);
  scene.add(key, fill, rim);

  const floorGeometry = new THREE.PlaneGeometry(4, 4);
  const floorMaterial = new THREE.ShadowMaterial({ opacity: 0, depthWrite: false });
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const contextLost = (event: Event) => {
    event.preventDefault();
    dispose();
    onError();
  };
  function dispose() {
    if (disposed) return;
    disposed = true;
    canvas.removeEventListener('webglcontextlost', contextLost);
    signal.removeEventListener('abort', dispose);
    modelGeometries.forEach(geometry => geometry.dispose());
    modelMaterials.forEach(material => material.dispose());
    finishes.forEach(({ material }) => material.dispose());
    environmentTarget?.dispose();
    key.shadow.dispose();
    floorGeometry.dispose();
    floorMaterial.dispose();
    scene.clear();
    renderer.dispose();
  }

  function setFinish(next: RibbonFinish) {
    finish = next;
    for (const { material, inner } of finishes) {
      if (next === 'ivory') {
        material.color.set(inner ? '#1449ce' : '#f0e9dc');
        material.roughness = inner ? 0.21 : 0.46;
        material.metalness = 0.03;
        material.clearcoat = inner ? 0.8 : 0.15;
      } else if (next === 'cobalt') {
        material.color.set(inner ? '#e9e5db' : '#1241c2');
        material.roughness = inner ? 0.39 : 0.26;
        material.metalness = 0.07;
        material.clearcoat = inner ? 0.25 : 0.83;
      } else {
        material.color.set(inner ? '#173d8c' : '#b5c5db');
        material.roughness = inner ? 0.28 : 0.33;
        material.metalness = inner ? 0.58 : 0.86;
        material.clearcoat = 0.16;
      }
    }
  }

  canvas.addEventListener('webglcontextlost', contextLost);
  signal.addEventListener('abort', dispose, { once: true });
  try {
    if (signal.aborted) throw new DOMException('Study aborted', 'AbortError');
    const url = new URL('/assets/sculptures/contact-ribbon.glb', location.href);
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`Ribbon model request failed (${response.status})`);
    const data = await response.arrayBuffer();
    const gltf = await new GLTFLoader().parseAsync(data, new URL('.', url).href);
    model = gltf.scene;
    model.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      modelGeometries.add(object.geometry);
      const originals = Array.isArray(object.material) ? object.material : [object.material];
      const materials = originals.map(original => {
        modelMaterials.add(original);
        const color = original instanceof THREE.MeshStandardMaterial ? original.color : new THREE.Color('#f0e9dc');
        const inner = /cobalt|blue|inner/i.test(original.name) || color.b > color.r * 1.4;
        const material = new THREE.MeshPhysicalMaterial({ clearcoatRoughness: 0.26, envMapIntensity: 1.05 });
        finishes.push({ material, inner });
        return material;
      });
      object.material = Array.isArray(object.material) ? materials : materials[0];
      object.castShadow = true;
      object.receiveShadow = true;
    });
    if (signal.aborted || disposed) {
      modelGeometries.forEach(geometry => geometry.dispose());
      modelMaterials.forEach(material => material.dispose());
      finishes.forEach(({ material }) => material.dispose());
      throw new DOMException('Study aborted', 'AbortError');
    }
    if (finishes.length === 0) throw new Error('Ribbon mesh missing');
    const bounds = new THREE.Box3().setFromObject(model);
    const center = bounds.getCenter(new THREE.Vector3());
    bounds.getSize(size);
    model.position.sub(center);
    sculpture.add(model);
    floor.position.y = -size.y / 2 - 0.029;
    const room = new RoomEnvironment();
    const generator = new THREE.PMREMGenerator(renderer);
    try { environmentTarget = generator.fromScene(room, 0.045); }
    finally { room.dispose(); generator.dispose(); }
    scene.environment = environmentTarget.texture;
    setFinish('cobalt');
  } catch (error) {
    dispose();
    throw error;
  }

  return {
    resize(width: number, height: number) {
      if (disposed || width < 1 || height < 1) return;
      camera.aspect = width / height;
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const distance = Math.max(size.y / (1.32 * tan), size.x / (1.51 * tan * camera.aspect)) + size.z * 0.62;
      camera.position.set(0, size.y * 0.14, distance);
      camera.lookAt(0, -size.y * 0.025, 0);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height, false);
    },
    setProgress(next: number) {
      progress = next;
      const reveal = smoothRange(progress, 0.43, 0.87);
      sculpture.visible = reveal > 0;
      sculpture.scale.setScalar(Math.max(0.006, reveal));
      sculpture.rotation.set(-0.22 + reveal * 0.34, -0.67 + reveal * 0.94, -0.26 + reveal * 0.24);
      floorMaterial.opacity = smoothRange(progress, 0.54, 0.88) * 0.21;
    },
    setFinish,
    render() { if (!disposed) { renderer.render(scene, camera); renderCount++; } },
    dispose,
    getDiagnostics: () => ({ finish, progress, disposed, size: size.toArray(), renderCount, geometryCount: modelGeometries.size, finishCount: finishes.length, aspect: camera.aspect, cameraPosition: camera.position.toArray() }),
  };
}
