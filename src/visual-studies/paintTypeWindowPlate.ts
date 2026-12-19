import { INTRO } from '../intro/introConfig';

export function paintTypeWindowPlate(layer: HTMLElement, width: number, height: number) {
  try {
    if (drawPlate(layer, width, height)) {
      layer.dataset.plateReady = '';
      return;
    }
  } catch (error) {
    console.warn('[portfolio-intro]', { stage: 'type-plate', error });
  }
  layer.removeAttribute('data-plate-ready');
}

function drawPlate(layer: HTMLElement, width: number, height: number) {
  const canvas = layer.querySelector<HTMLCanvasElement>('.opening-study-plate');
  const letters = layer.querySelector<HTMLElement>('.opening-study-letters');
  const paper = layer.querySelector<HTMLElement>('.opening-study-paper');
  const context = canvas?.getContext('2d');
  if (!canvas || !letters || !paper || !context || !width || !height) return;

  const cap = window.matchMedia(INTRO.mobileQuery).matches ? 1.5 : 2;
  const ratio = Math.min(cap, Math.max(1.5, window.devicePixelRatio), Math.sqrt(5_000_000 / (width * height)));
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.scale(canvas.width / width, canvas.height / height);

  context.fillStyle = getComputedStyle(paper).backgroundColor;
  context.fillRect(0, 0, width, height);

  const type = getComputedStyle(letters);
  context.font = `${type.fontWeight} ${type.fontSize} ${type.fontFamily}`;
  if ('letterSpacing' in context) context.letterSpacing = type.letterSpacing;
  context.textAlign = 'center';
  context.globalCompositeOperation = 'destination-out';
  for (const line of letters.querySelectorAll('span')) {
    const text = line.textContent ?? '';
    const metrics = context.measureText(text);
    if (!Number.isFinite(metrics.fontBoundingBoxAscent) || !Number.isFinite(metrics.fontBoundingBoxDescent)) return false;
    const baseline = line.offsetTop + (line.offsetHeight + metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2;
    context.fillText(text, line.offsetLeft + line.offsetWidth / 2, baseline);
  }

  // In the cutouts, tint the stationary photo until the paper fades away.
  context.globalCompositeOperation = 'destination-over';
  context.fillStyle = 'rgb(16 28 38 / .28)';
  context.fillRect(0, 0, width, height);
  return true;
}
