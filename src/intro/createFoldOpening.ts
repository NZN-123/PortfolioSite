import { createStudyScene } from '../opening-studies/createStudyScene';
import { INTRO, clamp01 } from './introConfig';

export function createFoldOpening({
  stage,
  layer,
  canvas,
  image,
  seek,
}: {
  stage: HTMLElement;
  layer: HTMLElement;
  canvas: HTMLCanvasElement;
  image: HTMLImageElement;
  seek: (progress: number, behavior: ScrollBehavior) => void;
}) {
  let scene: ReturnType<typeof createStudyScene> | undefined = createStudyScene(canvas, image, 'satin');
  const events = new AbortController();
  const options = { signal: events.signal };
  let frame = 0;
  let progress = 0;
  let width = 1,
    height = 1,
    x = 0,
    y = 0;
  let gesture: { id: number; x: number; y: number; start: number; captured: boolean } | undefined;

  const draw = () => {
    frame = 0;
    if (progress < 1 && scene) {
      scene.renderFold(progress, x, y, gesture?.captured ? 0.28 : 0);
      if (!layer.hasAttribute('data-live')) layer.dataset.live = '';
    }
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(draw);
  };
  const paint = (value: number) => {
    progress = value;
    if (progress < 1) schedule();
  };
  const resize = (w: number, h: number) => {
    width = Math.max(1, w);
    height = Math.max(1, h);
    scene?.resize(width, height);
    schedule();
  };
  const canDrag = () => stage.dataset.status === 'ready' && progress < 0.93;
  const resetPointer = () => {
    gesture = undefined;
    x = y = 0;
    delete stage.dataset.dragging;
    schedule();
  };
  stage.addEventListener(
    'pointerdown',
    (event) => {
      if (
        !event.isPrimary ||
        event.button !== 0 ||
        !canDrag() ||
        (event.target as Element).closest('button')
      )
        return;
      gesture = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        start: progress,
        captured: false,
      };
    },
    options,
  );
  stage.addEventListener(
    'pointermove',
    (event) => {
      if (!event.isPrimary || (!gesture && !canDrag())) return;
      const rect = stage.getBoundingClientRect();
      x = 2 * clamp01((event.clientX - rect.left) / width) - 1;
      y = 1 - 2 * clamp01((event.clientY - rect.top) / height);
      if (gesture?.id === event.pointerId) {
        const dx = Math.abs(event.clientX - gesture.x);
        const dy = Math.abs(event.clientY - gesture.y);
        if (!gesture.captured && dy > 10 && dy > dx) return resetPointer();
        if (!gesture.captured && dx > 10 && dx > dy) {
          gesture.captured = true;
          stage.setPointerCapture(event.pointerId);
          stage.dataset.dragging = '';
        }
        if (gesture.captured) {
          seek(clamp01(gesture.start + dx / (width * 0.54)) * INTRO.openingEnd, 'instant');
        }
      }
      schedule();
    },
    options,
  );
  stage.addEventListener(
    'pointerup',
    (event) => {
      if (gesture?.id !== event.pointerId) return;
      if (gesture.captured) {
        const opened = gesture.start + Math.abs(event.clientX - gesture.x) / (width * 0.54);
        // Let a decisive pull finish the spread, even if the scrub is still catching up.
        if (opened > 0.42) seek(INTRO.startCueTarget, 'smooth');
      }
      resetPointer();
    },
    options,
  );
  stage.addEventListener('pointercancel', resetPointer, options);
  stage.addEventListener('lostpointercapture', resetPointer, options);
  stage.addEventListener(
    'pointerleave',
    () => {
      if (!gesture?.captured) resetPointer();
    },
    options,
  );
  canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault();
      delete layer.dataset.live;
      events.abort();
      delete stage.dataset.dragging;
      scene?.dispose();
      scene = undefined;
    },
    options,
  );

  const dispose = () => {
    events.abort();
    cancelAnimationFrame(frame);
    delete layer.dataset.live;
    delete stage.dataset.dragging;
    scene?.dispose();
  };
  return { resize, paint, dispose };
}
