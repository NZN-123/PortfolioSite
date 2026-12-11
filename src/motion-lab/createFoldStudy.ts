import {
  Box3,
  BoxGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  ShadowMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import type { BufferGeometry, Material } from 'three';
import type { MotionStudy, StudyTextures } from './studyTypes';

const PANEL_WIDTH = 3.8;
const PANEL_HEIGHT = PANEL_WIDTH / 1.5;
const PAPER_THICKNESS = 0.026;
const PAPER_CENTER_Y = 0.24;
const GROUND_Y = -1.7;
const INITIAL_FOLDS = [Math.PI - 0.055, -Math.PI + 0.085] as const;
const FINAL_FOLDS = [0.35, -0.35] as const;

function interval(value: number, start: number, end: number): number {
  return MathUtils.clamp((value - start) / (end - start), 0, 1);
}

function soften(value: number): number {
  return value * value * value * (value * (value * 6 - 15) + 10);
}

/**
 * One sheet, two actual hinges. Every pose comes only from progress, so a
 * backwards scrub follows exactly the same paper/camera path as a forward one.
 * The host owns rendering, controls, and the three supplied project textures.
 */
export function createFoldStudy(textures: StudyTextures): MotionStudy {
  const scene = new Scene();
  scene.background = new Color('#f0f1f7');
  const camera = new PerspectiveCamera(38, 1, 0.05, 150);
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  let disposed = false;
  let progress = 0;
  let aspect = 1;
  let cameraDistance = 1;

  const ownGeometry = <T extends BufferGeometry>(geometry: T): T => {
    geometries.add(geometry);
    return geometry;
  };
  const ownMaterial = <T extends Material>(material: T): T => {
    materials.add(material);
    return material;
  };

  scene.add(new HemisphereLight('#ffffff', '#bdc7df', 2.2));
  const key = new DirectionalLight('#ffffff', 2.6);
  key.position.set(-4.5, 7, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -9;
  key.shadow.camera.right = 9;
  key.shadow.camera.top = 7;
  key.shadow.camera.bottom = -7;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 26;
  key.shadow.bias = -0.00015;
  key.shadow.normalBias = 0.025;
  key.shadow.radius = 4;
  scene.add(key, key.target);
  const fill = new DirectionalLight('#c4d1ff', 0.7);
  fill.position.set(5, 2, -4);
  scene.add(fill);

  const ground = new Mesh(
    ownGeometry(new PlaneGeometry(200, 200)),
    ownMaterial(new ShadowMaterial({
      color: '#263c35',
      opacity: 0.14,
      depthWrite: false,
      toneMapped: false,
    })),
  );
  ground.name = 'Fold study / transparent shadow receiver';
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = GROUND_Y;
  ground.receiveShadow = true;
  scene.add(ground);

  // A small analytic contact shadow also works when the host disables shadow
  // maps on a constrained device. It needs no image or shared texture mutation.
  const contactShadowMaterial = ownMaterial(new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: { shadowOpacity: { value: 0.12 } },
    vertexShader: `
      varying vec2 shadowUv;
      void main() {
        shadowUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float shadowOpacity;
      varying vec2 shadowUv;
      void main() {
        float radius = length((shadowUv - 0.5) * 2.0);
        float falloff = exp(-3.8 * radius * radius);
        float edge = 1.0 - smoothstep(0.65, 1.0, radius);
        gl_FragColor = vec4(0.23, 0.28, 0.40, shadowOpacity * falloff * edge);
        #include <colorspace_fragment>
      }
    `,
  }));
  const contactShadow = new Mesh(
    ownGeometry(new PlaneGeometry(1, 1)),
    contactShadowMaterial,
  );
  contactShadow.name = 'Fold study / soft contact shadow';
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, GROUND_Y + 0.004, 0.05);
  scene.add(contactShadow);

  const paper = new Group();
  paper.name = 'Fold study / connected accordion';
  scene.add(paper);
  const firstPanel = new Group();
  firstPanel.name = 'Panel 1 / fixed sheet';
  paper.add(firstPanel);
  const secondPanel = new Group();
  secondPanel.name = 'Panel 2 / hinge at panel 1 right edge';
  secondPanel.position.x = PANEL_WIDTH;
  firstPanel.add(secondPanel);
  const thirdPanel = new Group();
  thirdPanel.name = 'Panel 3 / hinge at panel 2 right edge';
  thirdPanel.position.x = PANEL_WIDTH;
  secondPanel.add(thirdPanel);
  const panels = [firstPanel, secondPanel, thirdPanel] as const;

  const paperGeometry = ownGeometry(new BoxGeometry(
    PANEL_WIDTH,
    PANEL_HEIGHT,
    PAPER_THICKNESS,
  ));
  const edgeMaterial = ownMaterial(new MeshStandardMaterial({
    color: '#dce3f3',
    roughness: 0.95,
  }));
  const backMaterial = ownMaterial(new MeshStandardMaterial({
    color: '#fafbff',
    roughness: 0.94,
  }));
  panels.forEach((panel, index) => {
    const frontMaterial = ownMaterial(new MeshBasicMaterial({
      map: textures.projects[index],
      // Printed UI keeps its source colors; the white reverse, thickness and
      // crease still use the scene lighting to communicate the paper's depth.
      toneMapped: false,
    }));
    // BoxGeometry groups: right, left, top, bottom, front, back.
    const sheet = new Mesh(paperGeometry, [
      edgeMaterial, edgeMaterial, edgeMaterial, edgeMaterial,
      frontMaterial, backMaterial,
    ]);
    sheet.name = `Project ${index + 1} / printed paper with white reverse`;
    sheet.position.x = PANEL_WIDTH / 2;
    sheet.castShadow = true;
    sheet.receiveShadow = true;
    panel.add(sheet);
  });

  const creaseGeometry = ownGeometry(new CylinderGeometry(
    PAPER_THICKNESS * 0.58,
    PAPER_THICKNESS * 0.58,
    PANEL_HEIGHT,
    10,
  ));
  const creaseMaterial = ownMaterial(new MeshStandardMaterial({
    color: '#d1dbf2',
    roughness: 0.9,
  }));
  [secondPanel, thirdPanel].forEach((hinge, index) => {
    const crease = new Mesh(creaseGeometry, creaseMaterial);
    crease.name = `Fold ${index + 1} / shared continuous edge`;
    crease.castShadow = true;
    hinge.add(crease);
  });

  const dotMaterial = ownMaterial(new MeshStandardMaterial({
    color: '#0047ff',
    roughness: 0.32,
    metalness: 0.04,
    transparent: true,
  }));
  const dot = new Mesh(ownGeometry(new SphereGeometry(0.105, 32, 24)), dotMaterial);
  dot.name = 'Fold study / opening blue contact point';
  dot.position.set(0, PAPER_CENTER_Y, 0.06);
  dot.castShadow = true;
  scene.add(dot);

  const bounds = new Box3();
  const boundsCenter = new Vector3();
  const boundsSize = new Vector3();
  const focus = new Vector3(0, PAPER_CENTER_Y, 0);
  const cameraDirection = new Vector3(0, 0.16, 1).normalize();
  const cameraUp = new Vector3(0, cameraDirection.z, -cameraDirection.y);
  const corner = new Vector3();

  function fitCamera(): void {
    // Fit all eight depth-aware corners, rather than only a width at z=0.
    // A minimum envelope keeps the blue point and first page at a calm scale.
    const halfWidth = Math.max(boundsSize.x / 2, 2.35);
    const halfHeight = Math.max(boundsSize.y / 2, 1.62);
    const halfDepth = Math.max(boundsSize.z / 2, 0.14);
    const tanHalfFov = Math.tan(MathUtils.degToRad(camera.fov / 2));
    cameraDistance = 0;
    for (const x of [-halfWidth, halfWidth]) {
      for (const y of [-halfHeight, halfHeight]) {
        for (const z of [-halfDepth, halfDepth]) {
          corner.set(x, y, z);
          const viewY = corner.dot(cameraUp);
          const towardCamera = corner.dot(cameraDirection);
          cameraDistance = Math.max(
            cameraDistance,
            towardCamera + Math.abs(x) / (tanHalfFov * aspect * 0.84),
            towardCamera + Math.abs(viewY) / (tanHalfFov * 0.79),
          );
        }
      }
    }
    camera.position.copy(cameraDirection).multiplyScalar(cameraDistance).add(focus);
    camera.lookAt(focus);
    camera.updateMatrixWorld(true);
  }

  function update(nextProgress: number): void {
    if (disposed) return;
    progress = Number.isFinite(nextProgress) ? MathUtils.clamp(nextProgress, 0, 1) : 0;
    const reveal = soften(interval(progress, 0.15, 0.30));
    const firstOpen = soften(interval(progress, 0.30, 0.66));
    const secondOpen = soften(interval(progress, 0.43, 0.80));
    const settle = soften(interval(progress, 0.30, 0.80));

    secondPanel.rotation.y = MathUtils.lerp(INITIAL_FOLDS[0], FINAL_FOLDS[0], firstOpen);
    thirdPanel.rotation.y = MathUtils.lerp(INITIAL_FOLDS[1], FINAL_FOLDS[1], secondOpen);
    paper.visible = progress > 0.15;
    paper.scale.setScalar(MathUtils.lerp(0.004, 1, reveal));
    paper.rotation.set(
      MathUtils.lerp(-0.11, -0.045, settle),
      MathUtils.lerp(-0.07, -0.17, settle),
      MathUtils.lerp(0.035, -0.012, settle),
    );

    // Recenter the whole connected object. No panel receives an independent
    // translation: its shared hinge remains attached through every pose.
    paper.position.set(0, 0, 0);
    paper.updateMatrixWorld(true);
    bounds.setFromObject(paper);
    bounds.getCenter(boundsCenter);
    paper.position.set(-boundsCenter.x, PAPER_CENTER_Y - boundsCenter.y, -boundsCenter.z);
    paper.updateMatrixWorld(true);
    bounds.setFromObject(paper);
    bounds.getSize(boundsSize);

    dot.visible = progress < 0.285;
    dotMaterial.opacity = 1 - soften(interval(progress, 0.19, 0.285));
    dot.scale.setScalar(1 + 0.18 * soften(interval(progress, 0.06, 0.20)));
    contactShadow.scale.set(
      MathUtils.lerp(0.65, Math.max(3.8, boundsSize.x * 1.08), reveal),
      MathUtils.lerp(0.6, Math.max(1.65, boundsSize.z + 1.25), reveal),
      1,
    );
    contactShadowMaterial.uniforms.shadowOpacity.value = MathUtils.lerp(0.10, 0.15, reveal);
    fitCamera();
  }

  function resize(nextAspect: number): void {
    if (disposed) return;
    aspect = Number.isFinite(nextAspect) && nextAspect > 0 ? nextAspect : 1;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    fitCamera();
  }

  function getDiagnostics(): Record<string, unknown> {
    paper.updateMatrixWorld(true);
    let edgeGap = 0;
    for (let index = 0; index < 2; index += 1) {
      for (const y of [-PANEL_HEIGHT / 2, PANEL_HEIGHT / 2]) {
        const parentEdge = panels[index].localToWorld(new Vector3(PANEL_WIDTH, y, 0));
        const childEdge = panels[index + 1].localToWorld(new Vector3(0, y, 0));
        edgeGap = Math.max(edgeGap, parentEdge.distanceTo(childEdge));
      }
    }
    const facets = panels.map((panel) => {
      const center = panel.localToWorld(new Vector3(PANEL_WIDTH / 2, 0, PAPER_THICKNESS / 2));
      const normal = new Vector3(0, 0, 1).transformDirection(panel.matrixWorld);
      const toCamera = camera.position.clone().sub(center).normalize();
      const projected = [0, PANEL_WIDTH].flatMap((x) => (
        [-PANEL_HEIGHT / 2, PANEL_HEIGHT / 2].map((y) => (
          panel.localToWorld(new Vector3(x, y, PAPER_THICKNESS / 2)).project(camera)
        ))
      ));
      return {
        frontFacing: Number(normal.dot(toCamera).toFixed(4)),
        inFrustum: projected.every((point) => (
          Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1 && point.z >= -1 && point.z <= 1
        )),
        projectedCorners: projected.map((point) => [point.x, point.y].map((v) => Number(v.toFixed(4)))),
      };
    });
    return {
      study: 'fold',
      disposed,
      progress,
      phase: progress < 0.15 ? 'blue-point' : progress < 0.30 ? 'first-sheet' : progress < 0.80 ? 'unfold' : 'hold',
      foldAnglesDegrees: [secondPanel.rotation.y, thirdPanel.rotation.y].map(MathUtils.radToDeg),
      edgeGap,
      continuousEdges: edgeGap < 0.000001,
      hierarchicalHinges: secondPanel.parent === firstPanel && thirdPanel.parent === secondPanel,
      cameraDistance,
      aspect,
      bounds: { width: boundsSize.x, height: boundsSize.y, depth: boundsSize.z },
      facets,
    };
  }

  function dispose(): void {
    if (disposed) return;
    disposed = true;
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
    key.shadow.map?.dispose();
    key.shadow.mapPass?.dispose();
    scene.clear();
    // The caller reuses StudyTextures across studies and owns their lifetime.
  }

  update(0);
  return { scene, camera, update, resize, dispose, getDiagnostics };
}
