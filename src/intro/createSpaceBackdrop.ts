export type SpaceBackdropDiagnostics = {
  available: boolean;
  disposed: boolean;
  width: number;
  height: number;
  pixelRatio: number;
  backingWidth: number;
  backingHeight: number;
  starCount: number;
  renderCount: number;
};

export type SpaceBackdrop = {
  resize: (width: number, height: number) => void;
  dispose: () => void;
  getDiagnostics: () => SpaceBackdropDiagnostics;
};

type Star = { x: number; y: number; radius: number; brightness: number };

const MAX_STARS = 16000;
const PIXEL_BUDGET = 12_000_000;
const BRIGHTNESS_LEVELS = 12;

function seededRandom(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let n = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n;
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

// Coordinates are generated once in normalized space. A resize changes the
// viewport, never the seed or a star's identity, and there is no animation loop.
function makeStars(): Star[] {
  const random = seededRandom(0x53504143);
  return Array.from({ length: MAX_STARS }, () => {
    const x = random(), y = random();
    const distance = Math.hypot((x - 0.5) * 1.15, (y - 0.43) * 1.3);
    const centralDust = Math.max(0, 1 - distance * 1.45);
    const near = random() > 0.975;
    return {
      x,
      y,
      radius: near ? 0.65 + random() * 0.55 : 0.25 + random() ** 2 * 0.38,
      brightness: near
        ? 0.3 + random() * 0.28
        : 0.055 + random() ** 2 * 0.16 + centralDust * random() * 0.07,
    };
  });
}

export function createSpaceBackdrop(canvas: HTMLCanvasElement): SpaceBackdrop {
  let context: CanvasRenderingContext2D | null = null;
  try { context = canvas.getContext('2d'); } catch { /* The CSS surface remains available. */ }
  const stars = context ? makeStars() : [];
  let disposed = false, width = 0, height = 0, pixelRatio = 0;
  let starCount = 0, renderCount = 0;

  return {
    resize: (nextWidth, nextHeight) => {
      if (disposed || !Number.isFinite(nextWidth) || !Number.isFinite(nextHeight)) return;
      const w = Math.max(1, Math.round(nextWidth));
      const h = Math.max(1, Math.round(nextHeight));
      const deviceRatio = Math.max(1, window.devicePixelRatio || 1);
      const ratio = Math.min(2, deviceRatio, Math.sqrt(PIXEL_BUDGET / (w * h)));
      if (width === w && height === h && pixelRatio === ratio) return;
      width = w; height = h; pixelRatio = ratio;
      canvas.width = Math.max(1, Math.floor(w * ratio));
      canvas.height = Math.max(1, Math.floor(h * ratio));
      if (!context) return;

      // Match the actual backing dimensions rather than assuming integer DPR.
      context.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
      context.globalAlpha = 1;
      context.fillStyle = '#171717';
      context.fillRect(0, 0, w, h);

      const depth = context.createRadialGradient(w * 0.5, h * 0.43, 0, w * 0.5, h * 0.43, Math.hypot(w, h) * 0.57);
      depth.addColorStop(0, '#222222');
      depth.addColorStop(0.5, '#1b1b1b');
      depth.addColorStop(1, '#151515');
      context.fillStyle = depth;
      context.fillRect(0, 0, w, h);

      // The wide, low-contrast haze is mathematical; the foreground stars are
      // still individual subpixel paths rendered at the current display DPR.
      const haze = context.createRadialGradient(w * 0.62, h * 0.36, 0, w * 0.62, h * 0.36, Math.min(w, h) * 0.6);
      haze.addColorStop(0, 'rgba(200, 200, 200, 0.025)');
      haze.addColorStop(1, 'rgba(200, 200, 200, 0)');
      context.fillStyle = haze;
      context.fillRect(0, 0, w, h);

      starCount = Math.min(MAX_STARS, Math.max(650, Math.round(w * h / 255)));
      // Batch similar brightnesses to avoid thousands of fill state changes.
      for (let level = 0; level < BRIGHTNESS_LEVELS; level++) {
        context.beginPath();
        for (let i = 0; i < starCount; i++) {
          const star = stars[i];
          if (Math.min(BRIGHTNESS_LEVELS - 1, Math.floor(star.brightness * BRIGHTNESS_LEVELS / 0.6)) !== level) continue;
          const x = star.x * w, y = star.y * h;
          context.moveTo(x + star.radius, y);
          context.arc(x, y, star.radius, 0, Math.PI * 2);
        }
        context.fillStyle = `rgba(222, 222, 222, ${(level + 0.5) * 0.6 / BRIGHTNESS_LEVELS})`;
        context.fill();
      }
      renderCount++;
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      context = null;
      stars.length = 0;
      canvas.width = 1;
      canvas.height = 1;
    },
    getDiagnostics: () => ({
      available: context !== null,
      disposed,
      width,
      height,
      pixelRatio,
      backingWidth: canvas.width,
      backingHeight: canvas.height,
      starCount,
      renderCount,
    }),
  };
}
