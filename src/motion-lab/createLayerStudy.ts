import * as THREE from 'three';
import type { MotionStudy, StudyTextures } from './studyTypes';

let activeStudyCount = 0;

const CARD_WIDTH = 4.8;
const CARD_HEIGHT = 3.2;
const CARD_DEPTH = 0.045;
const FACE_Z = CARD_DEPTH / 2 + 0.021;
const CARD_NAMES = ['result', 'decision', 'evidence'] as const;
const clamp = (value: number) => THREE.MathUtils.clamp(value, 0, 1);
const ease = (value: number) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};
const segment = (value: number, start: number, end: number) =>
  ease((value - start) / (end - start));

function roundedCardGeometry(): THREE.ExtrudeGeometry {
  const x = -CARD_WIDTH / 2;
  const y = -CARD_HEIGHT / 2;
  const radius = 0.13;
  const shape = new THREE.Shape();
  shape.moveTo(x + radius, y);
  shape.lineTo(x + CARD_WIDTH - radius, y);
  shape.quadraticCurveTo(x + CARD_WIDTH, y, x + CARD_WIDTH, y + radius);
  shape.lineTo(x + CARD_WIDTH, y + CARD_HEIGHT - radius);
  shape.quadraticCurveTo(
    x + CARD_WIDTH,
    y + CARD_HEIGHT,
    x + CARD_WIDTH - radius,
    y + CARD_HEIGHT,
  );
  shape.lineTo(x + radius, y + CARD_HEIGHT);
  shape.quadraticCurveTo(x, y + CARD_HEIGHT, x, y + CARD_HEIGHT - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: CARD_DEPTH,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geometry.translate(0, 0, -CARD_DEPTH / 2);
  return geometry;
}

/** A reversible, scroll-driven study. The caller owns rendering and all textures. */
export function createLayerStudy(textures: StudyTextures): MotionStudy {
  activeStudyCount += 1;
  let disposed = false;
  let progress = 0;
  let aspect = 1.5;
  let spread = 0;
  let currentBounds = new THREE.Box3();

  const scene = new THREE.Scene();
  scene.name = 'layer-study';
  scene.background = new THREE.Color('#f0f1f7');
  const camera = new THREE.PerspectiveCamera(35, aspect, 0.1, 160);
  camera.name = 'layer-study-camera';

  const hemisphere = new THREE.HemisphereLight('#ffffff', '#b7becd', 2.25);
  const key = new THREE.DirectionalLight('#ffffff', 2.8);
  key.position.set(-5, 7, 9);
  const edge = new THREE.DirectionalLight('#c5d4ff', 1.25);
  edge.position.set(6, -1, 3);
  scene.add(hemisphere, key, edge);

  const sculpture = new THREE.Group();
  sculpture.name = 'thinking-layers';
  scene.add(sculpture);
  const bodyGeometry = roundedCardGeometry();
  // A front-facing plane preserves the landscape texture UVs and keeps type crisp.
  const faceGeometry = new THREE.PlaneGeometry(4.62, 3.08);
  const bodyMaterial = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.43,
    metalness: 0,
    clearcoat: 0.16,
    clearcoatRoughness: 0.55,
  });
  const faceMaterials = CARD_NAMES.map(
    (name) =>
      new THREE.MeshBasicMaterial({
        map: textures[name],
        color: '#ffffff',
        side: THREE.FrontSide,
        toneMapped: false,
      }),
  );
  const cards = CARD_NAMES.map((name, index) => {
    const group = new THREE.Group();
    group.name = `layer-${name}`;
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.name = `${name}-physical-card`;
    body.castShadow = true;
    body.receiveShadow = true;
    const face = new THREE.Mesh(faceGeometry, faceMaterials[index]);
    face.name = `${name}-readable-front`;
    face.position.z = FACE_Z;
    group.add(body, face);
    sculpture.add(group);
    return group;
  });

  const dotGeometry = new THREE.SphereGeometry(0.105, 32, 24);
  const dotMaterial = new THREE.MeshPhysicalMaterial({
    color: '#0047ff',
    roughness: 0.22,
    metalness: 0.05,
    clearcoat: 1,
    emissive: '#0047ff',
    emissiveIntensity: 0.08,
  });
  const dot = new THREE.Mesh(dotGeometry, dotMaterial);
  dot.name = 'blue-contact-point';
  dot.position.z = 0.6;
  scene.add(dot);

  const corner = new THREE.Vector3();
  const center = new THREE.Vector3();
  const minimumSize = new THREE.Vector3(5.75, 4.1, 0.5);
  const framingBounds = new THREE.Box3();
  const cardBounds = new THREE.Box3();
  const projectedCorners = [
    new THREE.Vector3(-CARD_WIDTH / 2, -CARD_HEIGHT / 2, FACE_Z),
    new THREE.Vector3(CARD_WIDTH / 2, -CARD_HEIGHT / 2, FACE_Z),
    new THREE.Vector3(CARD_WIDTH / 2, CARD_HEIGHT / 2, FACE_Z),
    new THREE.Vector3(-CARD_WIDTH / 2, CARD_HEIGHT / 2, FACE_Z),
  ];

  function fitCamera(): void {
    scene.updateMatrixWorld(true);
    currentBounds.makeEmpty();
    cards.forEach((card) => {
      if (card.visible) currentBounds.union(cardBounds.setFromObject(card));
    });
    if (currentBounds.isEmpty()) {
      currentBounds.setFromCenterAndSize(new THREE.Vector3(), minimumSize);
    }
    currentBounds.getCenter(center);
    // Keeping a minimum field around the first blue point avoids a full-screen dot.
    framingBounds.setFromCenterAndSize(center, minimumSize);
    framingBounds.union(currentBounds);
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    let distance = 0;
    for (let i = 0; i < 8; i += 1) {
      corner.set(
        i & 1 ? framingBounds.max.x : framingBounds.min.x,
        i & 2 ? framingBounds.max.y : framingBounds.min.y,
        i & 4 ? framingBounds.max.z : framingBounds.min.z,
      );
      distance = Math.max(
        distance,
        (Math.abs(corner.x - center.x) * 1.13) / (tanHalfFov * aspect) + corner.z,
        (Math.abs(corner.y - center.y) * 1.13) / tanHalfFov + corner.z,
      );
    }
    camera.position.set(center.x, center.y, Math.max(6, distance));
    camera.lookAt(center.x, center.y, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }

  function update(nextProgress: number): void {
    if (disposed) return;
    progress = Number.isFinite(nextProgress) ? clamp(nextProgress) : 0;
    spread = segment(progress, 0.32, 0.75);
    const wideLayout = ease((aspect - 0.55) / 0.95);
    const layerRun = THREE.MathUtils.lerp(1.7, 2.8, wideLayout);
    const layerRise = THREE.MathUtils.lerp(2.65, 2.15, wideLayout);
    sculpture.rotation.set(
      THREE.MathUtils.lerp(0.025, 0.08, spread),
      THREE.MathUtils.lerp(-0.1, -0.29, spread),
      THREE.MathUtils.lerp(0.015, -0.045, spread),
    );
    cards.forEach((card, index) => {
      const appear = segment(progress, 0.15 + index * 0.025, 0.27 + index * 0.025);
      const rank = 1 - index;
      card.visible = appear > 0;
      card.scale.setScalar(Math.max(0.001, appear));
      card.position.set(
        // The nearer layer opens to the right, leaving each lower layer's left title exposed.
        THREE.MathUtils.lerp(-rank * 0.1, rank * layerRun, spread),
        THREE.MathUtils.lerp(rank * 0.075, rank * layerRise, spread),
        THREE.MathUtils.lerp(rank * 0.22, rank * 1.1, spread),
      );
    });
    const dotExit = segment(progress, 0.19, 0.28);
    const dotBreath = 1 + Math.sin(clamp(progress / 0.15) * Math.PI) * 0.14;
    dot.scale.setScalar((1 - dotExit) * dotBreath);
    dot.visible = dotExit < 1;
    fitCamera();
  }

  function resize(nextAspect: number): void {
    if (disposed) return;
    aspect = Number.isFinite(nextAspect) && nextAspect > 0 ? nextAspect : 1;
    camera.aspect = aspect;
    update(progress);
  }

  function getDiagnostics(): Record<string, unknown> {
    const faces = cards.map((card, index) => {
      const points = projectedCorners.map((point) =>
        point.clone().applyMatrix4(card.matrixWorld).project(camera),
      );
      const bounds = {
        left: Math.min(...points.map((point) => point.x)),
        right: Math.max(...points.map((point) => point.x)),
        bottom: Math.min(...points.map((point) => point.y)),
        top: Math.max(...points.map((point) => point.y)),
      };
      return {
        name: CARD_NAMES[index],
        visible: card.visible && !disposed,
        worldPosition: card.getWorldPosition(new THREE.Vector3()).toArray(),
        scale: card.scale.x,
        screenBounds: bounds,
        fullyInFrame:
          bounds.left >= -1 && bounds.right <= 1 && bounds.bottom >= -1 && bounds.top <= 1,
      };
    });
    return {
      study: 'layers',
      disposed,
      activeStudyCount,
      progress,
      stage: progress < 0.15 ? 'contact' : progress < 0.32 ? 'stack' : progress < 0.75 ? 'separate' : 'hold',
      spread,
      opaquePhysicalCards: true,
      visibleCardCount: faces.filter((face) => face.visible).length,
      dotVisible: dot.visible && !disposed,
      planeDepthGap: THREE.MathUtils.lerp(0.22, 1.1, spread),
      planeRowGap: Math.abs(cards[0].position.y - cards[1].position.y),
      planeHorizontalGap: Math.abs(cards[0].position.x - cards[1].position.x),
      frame: {
        aspect,
        cameraPosition: camera.position.toArray(),
        bounds: { min: currentBounds.min.toArray(), max: currentBounds.max.toArray() },
        allVisibleFacesInFrame: faces.every((face) => !face.visible || face.fullyInFrame),
      },
      faces,
    };
  }

  function dispose(): void {
    if (disposed) return;
    disposed = true;
    activeStudyCount -= 1;
    bodyGeometry.dispose();
    faceGeometry.dispose();
    dotGeometry.dispose();
    bodyMaterial.dispose();
    faceMaterials.forEach((material) => material.dispose());
    dotMaterial.dispose();
    scene.clear();
  }

  update(0);
  return { scene, camera, update, resize, dispose, getDiagnostics };
}
