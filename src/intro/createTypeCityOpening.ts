import { clamp01 } from './introConfig';

type Glyph = { x: number; y: number; character: string; ink: number; color: string; drift: number };

const characters = '.·:;=+x*#%@';
const materialColors = [
  ['#906648', '#825939', '#594032'],
  ['#7b776e', '#65635d', '#41464b'],
  ['#5a819b', '#476981', '#2a4157'],
];
const smooth = (value: number) => {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
};

export function createTypeCityOpening(
  canvas: HTMLCanvasElement,
  stage: HTMLElement,
  source: HTMLImageElement,
) {
  const context = canvas.getContext('2d');
  const sampler = document.createElement('canvas');
  const sampled = sampler.getContext('2d', { willReadFrequently: true });
  if (!context || !sampled) return;

  const listener = new AbortController();
  const options = { signal: listener.signal, passive: true };
  let glyphs: Glyph[] = [];
  let width = 1,
    height = 1,
    fontSize = 10;
  let progress = 0,
    frame = 0,
    lastDraw = 0;
  let x = 0,
    y = 0,
    goalX = 0,
    goalY = 0,
    force = 0,
    goalForce = 0;

  function draw(now: number) {
    frame = 0;
    const delta = Math.min(0.04, (now - (lastDraw || now - 16)) / 1000);
    lastDraw = now;
    const easing = 1 - Math.exp(-delta * 15);
    x += (goalX - x) * easing;
    y += (goalY - y) * easing;
    force += (goalForce - force) * easing;
    if (progress >= 1) return;

    const radius = Math.max(92, Math.min(202, width * 0.145));
    const opening = smooth((progress - 0.1) / 0.9);
    context!.clearRect(0, 0, width, height);
    context!.font = `500 ${fontSize}px "IBM Plex Mono", ui-monospace, SFMono-Regular, Consolas, monospace`;
    context!.textAlign = 'center';
    context!.textBaseline = 'middle';
    let currentColor = '';
    for (const glyph of glyphs) {
      const dx = glyph.x - x;
      const dy = glyph.y - y;
      const away = glyph.x / width - 0.5;
      const pull = opening * (68 + 40 * glyph.drift);
      let pointX = glyph.x + away * pull;
      let pointY = glyph.y + glyph.drift * pull * 0.4;
      const distance = force > 0.002 ? Math.hypot(dx, dy) : radius;
      const repel = force * (1 - smooth(distance / radius));
      if (distance < radius) {
        const angle = Math.atan2(dy || glyph.drift, dx || 0.001) + glyph.drift * 0.38;
        const movement = repel * radius * (0.43 + 0.24 * glyph.drift);
        pointX += Math.cos(angle) * movement;
        pointY += Math.sin(angle) * movement - 12 * repel;
      }
      if (glyph.color !== currentColor) {
        currentColor = glyph.color;
        context!.fillStyle = currentColor;
      }
      context!.globalAlpha = glyph.ink * (1 - repel * 0.11);
      context!.fillText(glyph.character, pointX, pointY);
    }
    context!.globalAlpha = 1;
    if (
      Math.abs(goalForce - force) > 0.003 ||
      (goalForce > 0 && Math.abs(goalX - x) + Math.abs(goalY - y) > 0.28)
    )
      schedule();
  }

  function schedule() {
    if (!frame && progress < 1) frame = requestAnimationFrame(draw);
  }

  const resize = (w: number, h: number) => {
    width = Math.max(1, w);
    height = Math.max(1, h);
    const ratio = Math.min(
      window.devicePixelRatio || 1,
      2,
      Math.sqrt(7_000_000 / (width * height)),
    );
    canvas.width = Math.max(1, Math.floor(width * ratio));
    canvas.height = Math.max(1, Math.floor(height * ratio));
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    const cellWidth = Math.max(6.2, width / 184);
    const columns = Math.max(1, Math.round(width / cellWidth));
    const rows = Math.max(1, Math.round(height / ((width / columns) * 1.52)));
    fontSize = (height / rows) * 0.92;
    sampler.width = columns;
    sampler.height = rows;

    // Match the photograph's CSS cover crop, down to its offset on portrait screens.
    const fit = Math.max(width / source.naturalWidth, height / source.naturalHeight);
    const overX = source.naturalWidth * fit - width;
    const overY = source.naturalHeight * fit - height;
    const position = Number.parseFloat(getComputedStyle(source).objectPosition) / 100;
    sampled.drawImage(
      source,
      ((-overX * position) / width) * columns,
      (-overY / 2 / height) * rows,
      ((source.naturalWidth * fit) / width) * columns,
      ((source.naturalHeight * fit) / height) * rows,
    );
    const pixels = sampled.getImageData(0, 0, columns, rows).data;
    glyphs = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        const offset = (row * columns + col) * 4;
        const red = pixels[offset];
        const blue = pixels[offset + 2];
        const light = (red * 0.2126 + pixels[offset + 1] * 0.7152 + blue * 0.0722) / 255;
        const shade = clamp01((0.697 - light) / 0.62);
        if (shade < 0.03) continue;
        const nx = (col + 0.5) / columns;
        const ny = (row + 0.5) / rows;
        const pocketX = (nx - 0.5) / 0.36;
        const pocketY = (ny - 0.49) / 0.11;
        const pocket = Math.exp(-pocketX * pocketX - pocketY * pocketY);
        const drift = (((row * 269 + col * 131 + row * col * 3) % 113) / 112) * 2 - 1;
        // Keep the airy character density and pick the hue from the underlying facade.
        const material = red - blue > 9 ? 0 : blue - red > 9 ? 2 : 1;
        const tone = shade > 0.61 ? 2 : shade > 0.27 ? 1 : 0;
        glyphs.push({
          x: nx * width,
          y: ny * height,
          character: characters[Math.floor(shade * (characters.length - 1))],
          ink: (0.19 + 0.72 * shade) * (1 - 0.65 * pocket),
          color: materialColors[material][tone],
          drift,
        });
      }
    }
    schedule();
  };
  const follow = (event: PointerEvent) => {
    if (progress > 0.7) return;
    const bounds = stage.getBoundingClientRect();
    goalX = event.clientX - bounds.left;
    goalY = event.clientY - bounds.top;
    if (!goalForce && force < 0.02) {
      x = goalX;
      y = goalY;
    }
    goalForce = 1;
    schedule();
  };
  const release = () => {
    goalForce = 0;
    schedule();
  };
  stage.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'touch') follow(event);
    },
    options,
  );
  stage.addEventListener(
    'pointerdown',
    (event) => {
      if (event.pointerType === 'touch') follow(event);
    },
    options,
  );
  window.addEventListener(
    'pointerup',
    (event) => {
      if (event.pointerType === 'touch') release();
    },
    options,
  );
  stage.addEventListener('pointerleave', release, options);
  stage.addEventListener('pointercancel', release, options);

  return {
    resize,
    paint(value: number) {
      progress = value;
      if (progress >= 0.7) goalForce = 0;
      schedule();
    },
    dispose() {
      listener.abort();
      cancelAnimationFrame(frame);
      glyphs = [];
    },
  };
}
