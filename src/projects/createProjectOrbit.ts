import {
  BoxGeometry, CanvasTexture, Color, Group, MathUtils, Mesh, MeshBasicMaterial,
  PerspectiveCamera, PlaneGeometry, Raycaster, Scene, SRGBColorSpace, Texture, Vector2, WebGLRenderer,
} from 'three';
import type { OrbitProjectLayout } from './projectStudies';

const coverWidth = 2.46;
const coverHeight = coverWidth * 9 / 16;

const curvedLayouts = {
  orbit: { spread: 2.78, depth: 1.45, rise: .36, diagonal: 0, lean: .58, roll: -.09, front: 1, distance: 6.06, eye: 1.07 },
  'orbit-arc': { spread: 3.38, depth: 1.5, rise: .53, diagonal: .08, lean: .71, roll: -.12, front: 1.16, distance: 6.25, eye: 1.21 },
  'orbit-stream': { spread: 2.67, depth: 1.72, rise: .19, diagonal: .84, lean: .51, roll: -.25, front: 1.15, distance: 6.38, eye: .35 },
} as const;

export function createProjectOrbit(
  canvas: HTMLCanvasElement,
  images: readonly HTMLImageElement[],
  layout: OrbitProjectLayout,
  onContextLost: () => void,
) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene();
  const camera = new PerspectiveCamera(33, 1, .1, 35);
  const ray = new Raycaster();
  const point = new Vector2();
  const coverGeometry = new PlaneGeometry(coverWidth, coverHeight);
  const boardGeometry = new BoxGeometry(coverWidth + .034, coverHeight + .034, .038);
  const boardMaterial = new MeshBasicMaterial({ color: layout === 'orbit' ? '#c7d1db' : '#edf2f4' });
  const rail = layout === 'orbit-focus';
  const curve = curvedLayouts[rail ? 'orbit' : layout];

  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 64;
  const context = shadowCanvas.getContext('2d')!;
  const falloff = context.createRadialGradient(32, 32, 4, 32, 32, 32);
  falloff.addColorStop(0, 'rgba(38,57,78,.34)');
  falloff.addColorStop(.55, 'rgba(38,57,78,.16)');
  falloff.addColorStop(1, 'rgba(38,57,78,0)');
  context.fillStyle = falloff;
  context.fillRect(0, 0, 64, 64);
  const shadowTexture = new CanvasTexture(shadowCanvas);
  shadowTexture.colorSpace = SRGBColorSpace;
  const shadowMaterial = new MeshBasicMaterial({
    map: shadowTexture, transparent: true, depthWrite: false, opacity: layout === 'orbit' ? 1 : .62,
  });
  const shadowGeometry = new PlaneGeometry(coverWidth * 1.45, 1.8);
  const white = new Color('white');
  const mist = new Color('#c6cfdb');

  const cards = images.map((image, index) => {
    const texture = new Texture(image);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    texture.needsUpdate = true;
    const material = new MeshBasicMaterial({ map: texture });
    const face = new Mesh(coverGeometry, material);
    face.position.z = .021;
    face.userData.index = index;
    const card = new Group();
    card.add(new Mesh(boardGeometry, boardMaterial), face);
    const shadow = new Mesh(shadowGeometry, shadowMaterial);
    shadow.rotation.x = -Math.PI / 2;
    scene.add(card, shadow);
    return { card, shadow, material, texture, face };
  });
  const faces = cards.map(card => card.face);
  let current = 0;
  let destination = 0;
  let frame = 0;
  let lastTime = 0;
  let distance: number = curve.distance;

  const draw = () => {
    const spread = camera.aspect < 1.56 ? .80 : 1;
    const spacing = 2.51 * spread;
    const studioX = current * spacing;
    if (rail) {
      camera.position.set(studioX - .58, .64, distance);
      camera.lookAt(studioX + (camera.aspect > 1.56 ? .44 : .18), -.05, 0);
    }
    for (const [index, { card, shadow, material }] of cards.entries()) {
      const offset = index - current;
      if (rail) {
        const lift = Math.exp(-2.4 * offset * offset);
        const x = index * spacing;
        const baseHeight = Math.sin(index * 1.7) * .28;
        const depth = -.18 + lift * 1.45;
        card.position.set(x, baseHeight + lift * .18, depth);
        card.rotation.set(-.13 * lift, .11 - lift * .19, -.025 + .035 * lift);
        card.scale.setScalar(.82 + .36 * lift);
        material.color.copy(white).lerp(mist, (1 - lift) * .47);
        shadow.position.set(x, -1.10, depth);
      } else {
        const angle = offset * Math.PI * 2 / cards.length;
        const lateral = Math.sin(angle);
        const facing = (1 + Math.cos(angle)) / 2;
        const x = lateral * curve.spread * (layout === 'orbit' ? 1 : spread);
        const z = Math.cos(angle) * curve.depth;
        const y = Math.sin(angle * 2) * .13 + (1 - facing) * curve.rise + lateral * curve.diagonal;
        card.position.set(x, y, z);
        card.rotation.set(-.035 - (.045 * (curve.front - 1) * facing), lateral * curve.lean, lateral * curve.roll);
        card.scale.setScalar(.82 + facing * (curve.front - .82));
        material.color.copy(white).lerp(mist, (1 - facing) * .48);
        shadow.position.set(x, -1.10, z);
      }
    }
    renderer.render(scene, camera);
  };

  const animate = (now: number) => {
    const delta = Math.min(40, lastTime ? now - lastTime : 16);
    lastTime = now;
    current = MathUtils.lerp(current, destination, 1 - Math.exp(-delta / 93));
    if (Math.abs(current - destination) < .001) {
      current = destination;
      frame = lastTime = 0;
    } else frame = requestAnimationFrame(animate);
    draw();
  };
  const onLost = (event: Event) => {
    event.preventDefault();
    onContextLost();
  };
  canvas.addEventListener('webglcontextlost', onLost);

  return {
    resize() {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      distance = Math.max(rail ? 6.24 : curve.distance, 8.55 / camera.aspect);
      camera.position.set(0, curve.eye, distance);
      camera.lookAt(0, -.20, 0);
      camera.updateProjectionMatrix();
      draw();
    },
    move(value: number, smooth: boolean) {
      const difference = (value - current) % cards.length;
      const offset = difference > cards.length / 2 ? difference - cards.length
        : difference < -cards.length / 2 ? difference + cards.length : difference;
      destination = rail ? MathUtils.clamp(value, 0, cards.length - 1) : current + offset;
      if (smooth) {
        if (!frame) frame = requestAnimationFrame(animate);
      } else {
        cancelAnimationFrame(frame);
        frame = lastTime = 0;
        current = destination;
        draw();
      }
    },
    pick(x: number, y: number) {
      const rect = canvas.getBoundingClientRect();
      point.set(2 * (x - rect.left) / rect.width - 1, 1 - 2 * (y - rect.top) / rect.height);
      ray.setFromCamera(point, camera);
      return ray.intersectObjects(faces, false)[0]?.object.userData.index as number | undefined;
    },
    dispose() {
      cancelAnimationFrame(frame);
      canvas.removeEventListener('webglcontextlost', onLost);
      cards.forEach(({ material, texture }) => { material.dispose(); texture.dispose(); });
      boardGeometry.dispose();
      coverGeometry.dispose();
      boardMaterial.dispose();
      shadowGeometry.dispose();
      shadowMaterial.dispose();
      shadowTexture.dispose();
      renderer.dispose();
    },
  };
}
