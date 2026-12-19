import {
  AgXToneMapping,
  AnimationMixer,
  DirectionalLight,
  Group,
  HemisphereLight,
  LoopOnce,
  Material,
  Mesh,
  Object3D,
  PerspectiveCamera,
  Scene,
  Skeleton,
  SkinnedMesh,
  SRGBColorSpace,
  Texture,
  Vector3,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { INTRO } from './introConfig';
import { applyHandSkin } from './applyHandSkin';
import { createCloudReveal } from './createCloudReveal';
import type {
  HandSceneController,
  HandSceneDiagnostics,
  HandSceneOptions,
  ScenePoint,
} from './sceneTypes';

let activeSceneCount = 0;

const DEFAULT_MODEL_URL = '/assets/hands/hands-with-camera.glb';
const MIN_PORTRAIT_FRAMING_ASPECT = 0.9;
const MAX_PIXEL_RATIO = 1.5;

function abortError(): DOMException {
  return new DOMException('The hand scene was disposed while loading.', 'AbortError');
}

function disposeModel(root: Object3D): void {
  const geometries = new Set<Mesh['geometry']>();
  const materials = new Set<Material>();
  const textures = new Set<Texture>();
  const skeletons = new Set<Skeleton>();

  root.traverse((object) => {
    if (object instanceof Mesh) {
      geometries.add(object.geometry);
      const objectMaterials = Array.isArray(object.material)
        ? object.material
        : [object.material];
      objectMaterials.forEach((material) => {
        materials.add(material);
        Object.values(material).forEach((value: unknown) => {
          if (value instanceof Texture) textures.add(value);
        });
      });
    }
    if (object instanceof SkinnedMesh) skeletons.add(object.skeleton);
  });

  skeletons.forEach((skeleton) => skeleton.dispose());
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
  textures.forEach((texture) => {
    texture.dispose();
    const source: unknown = texture.source.data;
    if (typeof ImageBitmap !== 'undefined' && source instanceof ImageBitmap) {
      source.close();
    }
  });
}

function findMiddleJoint(root: Object3D): Object3D {
  let result: Object3D | undefined;
  root.traverse((object) => {
    if (object.type === 'Bone' && object.name.includes('finger3-2')) result = object;
  });
  if (!result) throw new Error('The hand model is missing its finger articulation.');
  return result;
}

/**
 * Loads one coordinated hand/camera clip. The caller owns the render schedule;
 * this controller never advances time on its own and never starts a RAF loop.
 */
export async function createHandScene(
  options: HandSceneOptions,
): Promise<HandSceneController> {
  const { canvas, signal } = options;
  const request = new AbortController();
  const scene = new Scene();
  let renderer: WebGLRenderer | undefined;
  let cloudReveal: ReturnType<typeof createCloudReveal> | undefined;
  let model: Object3D | undefined;
  let mixer: AnimationMixer | undefined;
  let disposed = false;
  let loaded = false;
  let counted = false;
  let clipTime = 0;
  let width = 1;
  let height = 1;
  let stage = 'webgl-create';
  let creationMessage = '';
  let shaderError: Error | undefined;
  const onCreationError = (event: Event) => {
    creationMessage = (event as WebGLContextEvent).statusMessage || 'webglcontextcreationerror';
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    request.abort();
    signal?.removeEventListener('abort', onAbort);
    canvas.removeEventListener('webglcontextcreationerror', onCreationError);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    if (mixer && model) {
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
    }
    if (model) disposeModel(model);
    scene.clear();
    cloudReveal?.dispose();
    renderer?.renderLists.dispose();
    renderer?.dispose();
    // Do not forceContextLoss: React StrictMode may immediately reuse this canvas.
    if (counted) activeSceneCount -= 1;
    counted = false;
  };
  const onAbort = () => {
    dispose();
  };
  const onContextLost = (event: Event) => {
    event.preventDefault();
    if (disposed) return;
    dispose();
    options.onError?.(new Error((event as WebGLContextEvent).statusMessage || 'webglcontextlost'), 'webgl-lost');
  };

  signal?.addEventListener('abort', onAbort, { once: true });

  try {
    if (signal?.aborted) throw abortError();
    canvas.addEventListener('webglcontextcreationerror', onCreationError);
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    canvas.removeEventListener('webglcontextcreationerror', onCreationError);
    renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
      const logs = [gl.getProgramInfoLog(program), gl.getShaderInfoLog(vertex), gl.getShaderInfoLog(fragment)];
      shaderError = new Error(logs.filter(Boolean).join('\n') || 'Hand shader link failed');
    };
    activeSceneCount += 1;
    counted = true;
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = AgXToneMapping;
    renderer.toneMappingExposure = 0.95;
    canvas.addEventListener('webglcontextlost', onContextLost);

    stage = 'glb-fetch';
    const modelUrl = new URL(options.modelUrl ?? DEFAULT_MODEL_URL, window.location.href);
    const response = await fetch(modelUrl, { signal: request.signal }).catch((cause: unknown) => {
      if (request.signal.aborted) throw abortError();
      throw new Error(`Fetch failed: ${modelUrl}`, { cause });
    });
    if (!response.ok) throw new Error(`The hand asset could not be loaded (${response.status}): ${modelUrl}`);
    const data = await response.arrayBuffer();
    if (request.signal.aborted) throw abortError();

    stage = 'glb-parse';
    const loader = new GLTFLoader();
    const gltf = await loader.parseAsync(data, new URL('.', modelUrl).href);
    if (disposed || request.signal.aborted) {
      disposeModel(gltf.scene);
      throw abortError();
    }
    stage = 'hand-setup';
    model = gltf.scene;

    const sourceCamera = gltf.cameras.find(
      (camera): camera is PerspectiveCamera => camera instanceof PerspectiveCamera,
    );
    const mine = model.getObjectByName('Hand_A_v2');
    const company = model.getObjectByName('Hand_B_v2');
    const mineContact = model.getObjectByName('Hand_A_v2_IndexContact');
    const companyContact = model.getObjectByName('Hand_B_v2_IndexContact');
    const clip = gltf.animations[0];
    if (!sourceCamera || !mine || !company || !mineContact || !companyContact || !clip) {
      throw new Error('The hand asset is missing its coordinated scene data.');
    }

    const mineJoint = findMiddleJoint(mine);
    const companyJoint = findMiddleJoint(company);
    const staging = new Group();
    staging.name = 'Figma hand staging';
    // The exported model reaches upper-left/lower-right. Rotate only the hands:
    // A becomes the lower-left "my hand", and B the upper-right "company hand".
    // The shared contact point lies on Y, so it stays fixed under this rotation.
    staging.add(mine, company);
    staging.rotation.y = Math.PI / 2;
    model.add(staging);
    if (options.surface === 'skin') applyHandSkin(staging);
    if (options.cloudReveal) cloudReveal = createCloudReveal();
    scene.add(model);

    const sky = new HemisphereLight(0xe4eff5, 0x607473, 0.85);
    const key = new DirectionalLight(0xffeedf, 2.8);
    key.position.set(-1.5, 3, -2);
    const fill = new DirectionalLight(0xc8e0f2, 0.8);
    fill.position.set(2, 2, 1);
    const rim = new DirectionalLight(0xf0fff8, 1.3);
    rim.position.set(-1, 1.2, 3);
    scene.add(sky, key, fill, rim);

    let skinCount = 0;
    let triangleCount = 0;
    model.traverse((object) => {
      if (object instanceof SkinnedMesh) skinCount += 1;
      if (object instanceof Mesh) {
        triangleCount += object.geometry.index
          ? object.geometry.index.count / 3
          : object.geometry.getAttribute('position').count / 3;
        // The authored clip can move the hand far outside its rest-pose bounds.
        // With just two low-poly skins, explicit visibility beats stale culling.
        object.frustumCulled = false;
      }
    });

    mixer = new AnimationMixer(model);
    const action = mixer.clipAction(clip);
    action.setLoop(LoopOnce, 1);
    action.clampWhenFinished = true;
    action.play();
    action.paused = true;

    const setClipTime = (seconds: number) => {
      if (disposed) return;
      clipTime = Math.max(0, Math.min(clip.duration, Number.isFinite(seconds) ? seconds : 0));
      // Paused + an explicit action time is reversible even after the last key.
      // setTime() would reset the action time before evaluating a paused action.
      action.enabled = true;
      action.time = clipTime;
      mixer!.update(0);
      scene.updateMatrixWorld(true);
    };
    const resize = (nextWidth: number, nextHeight: number) => {
      if (disposed) return;
      width = Math.max(1, Math.round(nextWidth));
      height = Math.max(1, Math.round(nextHeight));
      const aspect = width / height;
      sourceCamera.aspect = aspect;
      // Preserve enough horizontal room for both palms in portrait layouts.
      sourceCamera.zoom = Math.min(1, aspect / MIN_PORTRAIT_FRAMING_ASPECT);
      sourceCamera.updateProjectionMatrix();
      const cap = window.matchMedia(INTRO.mobileQuery).matches ? 1.25 : MAX_PIXEL_RATIO;
      renderer!.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
      renderer!.setSize(width, height, false);
    };
    const render = () => {
      if (disposed) return;
      scene.updateMatrixWorld(true);
      renderer!.render(scene, sourceCamera);
      cloudReveal?.render(renderer!, width / height, clipTime);
      // Let Three finish the render pass before releasing its resources.
      if (shaderError) throw shaderError;
    };
    const worldA = new Vector3();
    const worldB = new Vector3();
    const projected = new Vector3();
    const projectPoint = (world: Vector3): ScenePoint => {
      projected.copy(world).project(sourceCamera);
      return {
        x: (projected.x * 0.5 + 0.5) * width,
        y: (-projected.y * 0.5 + 0.5) * height,
        visible:
          Math.abs(projected.x) <= 1 &&
          Math.abs(projected.y) <= 1 &&
          projected.z >= -1 &&
          projected.z <= 1,
        world: [world.x, world.y, world.z],
      };
    };
    const getScreenContacts = () => {
      sourceCamera.updateMatrixWorld(true);
      mineContact.getWorldPosition(worldA);
      companyContact.getWorldPosition(worldB);
      return { mine: projectPoint(worldA), company: projectPoint(worldB) };
    };
    const getDiagnostics = (): HandSceneDiagnostics => {
      const contacts = getScreenContacts();
      return {
        loaded,
        disposed,
        activeSceneCount,
        width,
        height,
        pixelRatio: renderer!.getPixelRatio(),
        clipTime,
        clipDuration: clip.duration,
        cameraCount: gltf.cameras.length,
        skinCount,
        triangleCount,
        contactDistance: worldA.distanceTo(worldB),
        contacts,
        middleJointQuaternions: {
          mine: [mineJoint.quaternion.x, mineJoint.quaternion.y, mineJoint.quaternion.z, mineJoint.quaternion.w],
          company: [companyJoint.quaternion.x, companyJoint.quaternion.y, companyJoint.quaternion.z, companyJoint.quaternion.w],
        },
      };
    };

    loaded = true;
    setClipTime(0);
    resize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
    const controller: HandSceneController = { setClipTime, resize, render, dispose, getScreenContacts, getDiagnostics };
    options.onReady?.(getDiagnostics());
    return controller;
  } catch (cause: unknown) {
    dispose();
    const error = cause instanceof Error ? cause : new Error(String(cause));
    if (error.name !== 'AbortError') {
      options.onError?.(creationMessage ? new Error(creationMessage, { cause: error }) : error, stage);
    }
    throw error;
  }
}
