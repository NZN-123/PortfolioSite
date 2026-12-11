import type { ExperienceSubject } from './experienceModels';

type Context = CanvasRenderingContext2D;
const turn = Math.PI * 2;

// Each field is painted in a 1 × 1 space. The soft edge and grain are sampled
// once per size, independently of the animated linework.
function light(ctx: Context, x: number, y: number, rx: number, ry: number, color: string, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(rx, ry);
  const fill = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  fill.addColorStop(0, color);
  fill.addColorStop(.35, color.slice(0, 7) + alpha(color, .78));
  fill.addColorStop(.72, color.slice(0, 7) + alpha(color, .22));
  fill.addColorStop(1, color.slice(0, 7) + '00');
  ctx.fillStyle = fill;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function alpha(color: string, amount: number) {
  return Math.round(parseInt(color.slice(7) || 'ff', 16) * amount).toString(16).padStart(2, '0');
}

function ground(ctx: Context, ...colors: string[]) {
  const fill = ctx.createLinearGradient(0, 0, 0, 1);
  colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 1, 1);
}

// Each sheet leaves and returns to its resting position with zero velocity.
function unfold(phase: number, delay: number) {
  const t = Math.max(0, Math.min(1, (phase - delay) / .84));
  return Math.sin(Math.PI * t) ** 2;
}

function work(ctx: Context, phase: number, aspect: number, bottomLabel: boolean) {
  const reveal = unfold(phase, .06);
  ground(ctx, '#b1a3ff', '#efa4e3', '#c5d9ff');
  light(ctx, .32 + .18 * reveal, .32, .56, .62, '#ff699f');
  light(ctx, .76 - .12 * reveal, .28, .45, .63, '#ff9b65');
  light(ctx, .57, .89, .55, .48, '#ffe5cf');

  // Two proofs fan out behind the finished slide. Draw in height units so
  // the corner radii and rotation stay consistent on narrow screens.
  ctx.save();
  ctx.translate(.5, bottomLabel ? .38 : .5);
  ctx.scale(1 / aspect, 1);
  if (bottomLabel) ctx.scale(.78, .78);
  const width = aspect * .48;
  for (const side of [-1, 1, 0]) {
    const amount = unfold(phase, side === -1 ? 0 : .12);
    const offset = side * aspect * (.103 + .085 * amount);
    ctx.save();
    ctx.translate(offset, side ? .045 - .04 * amount : -.018 * reveal);
    ctx.rotate(side * (.17 + .15 * amount));
    const paper = side
      ? ctx.createLinearGradient(side * width * .5, 0, -side * width * .5, 0)
      : ctx.createLinearGradient(-width * .5, -.28, width * .45, .28);
    paper.addColorStop(0, side ? '#fff1fe94' : '#fff6f4c7');
    paper.addColorStop(.52, side ? '#ffe6f929' : '#ffe9f37a');
    paper.addColorStop(1, side ? '#ebddff00' : '#fffbeaa6');
    ctx.fillStyle = paper;
    if (side) {
      // Let the rear edges dissolve before they cross the central label.
      const edge = ctx.createLinearGradient(side * width * .5, 0, -side * width * .5, 0);
      edge.addColorStop(0, '#ffffffcf');
      edge.addColorStop(.52, '#ffffff92');
      edge.addColorStop(1, '#ffffff0a');
      ctx.strokeStyle = edge;
    } else ctx.strokeStyle = '#ffffffe3';
    ctx.beginPath();
    ctx.roundRect(-width / 2, -.275, width, .55, .046);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function awards(ctx: Context, phase: number, aspect: number, bottomLabel: boolean) {
  const t = .5 - .5 * Math.cos(phase * turn);
  ground(ctx, '#ffc572', '#ffe6bb', '#ffd198');
  light(ctx, .23 + .54 * t, .24, .72, .56, '#ff8b39');
  light(ctx, .75 - .42 * t, .82, .68, .55, '#ffb925');
  light(ctx, .5, .5, .54, .40, '#ffedb6');
  ctx.save();
  if (bottomLabel) {
    ctx.translate(.12, 0);
    ctx.scale(.76, .76);
  }
  // A rosette is traced by the same oval rotated about the award's centre.
  ctx.save();
  ctx.translate(.5, .5);
  ctx.scale(1 / aspect, 1);
  ctx.rotate(t * .31);
  ctx.strokeStyle = '#fffff37d';
  for (let i = 0; i < 18; i++) {
    ctx.rotate(turn / 18);
    ctx.beginPath();
    ctx.ellipse(0, -.25, .11 - t * .042, .151 + t * .027, 0, 0, turn);
    ctx.stroke();
  }
  ctx.restore();
  light(ctx, .5, .505, .30, .25, '#ffedb9');
  const a = (phase - .25) * turn;
  const x = .5 + Math.cos(a) * .398 / aspect;
  const y = .5 + Math.sin(a) * .398;
  light(ctx, x, y, .145, .145, '#fffad18a');
  light(ctx, x, y, .095, .012, '#ffffff');
  light(ctx, x, y, .011, .12, '#ffffff');
  ctx.restore();
}

function certificates(ctx: Context, phase: number, _aspect: number, bottomLabel: boolean, playing: boolean) {
  const t = Math.sin(phase * turn);
  ground(ctx, '#47c1d7', '#a4f6e2', '#60c8da');
  light(ctx, .17 + t * .13, .68, .67, .49, '#57debd');
  light(ctx, .87 - t * .14, .15, .48, .72, '#47aee9');
  light(ctx, .52, .52, .5, .38, '#c1ffe9');
  const engraving = ctx.createLinearGradient(0, 0, 1, 0);
  engraving.addColorStop(0, '#f5ffff');
  engraving.addColorStop(.39, '#f5ffff00');
  engraving.addColorStop(.61, '#f5ffff00');
  engraving.addColorStop(1, '#f5ffff');
  // Two offset families of security engraving, leaving a clear band for type.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const f = i / 13;
      const y = .5 + side * (.315 + f * .255);
      const sweep = .19 * Math.sin(f * 4 + t + side);
      ctx.beginPath();
      ctx.moveTo(-.06, y + sweep);
      ctx.bezierCurveTo(.26, y - sweep * 1.6, .62, y + sweep * 1.7, 1.06, y - sweep);
      ctx.strokeStyle = bottomLabel && side === 1 ? engraving : '#f5ffff';
      ctx.globalAlpha = .46 - .33 * f;
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(.5, bottomLabel ? .40 : .293);
  ctx.scale(.86, .77);
  ctx.beginPath();
  ctx.moveTo(-.233, .043);
  ctx.bezierCurveTo(-.178, .038, -.021, -.161, -.081, -.112);
  ctx.bezierCurveTo(-.154, -.055, -.185, .122, -.127, .076);
  ctx.bezierCurveTo(-.074, .036, -.032, -.049, -.055, .013);
  ctx.bezierCurveTo(-.083, .086, .017, -.054, .005, -.005);
  ctx.bezierCurveTo(-.016, .086, .058, -.056, .057, -.004);
  ctx.bezierCurveTo(.057, .048, .143, -.02, .229, .004);
  ctx.lineWidth *= 1.95;
  // Fade the old ink before drawing a fresh stroke from left to right.
  ctx.strokeStyle = '#ffffff';
  if (!bottomLabel || playing) {
    if (phase < .15) ctx.globalAlpha = 1 - phase / .15;
    else ctx.setLineDash([.93 * Math.min(1, (phase - .15) / .65), 2]);
  }
  ctx.stroke();
  ctx.restore();
}

function education(ctx: Context, phase: number) {
  const open = unfold(phase, .08);
  ground(ctx, '#8481ff', '#93bfff', '#a892fe');
  light(ctx, .48, .17 - .045 * open, .61, .60, '#6378f9');
  light(ctx, .5, .56, .56, .55, '#cff4ff');
  light(ctx, .49, 1.06, .54, .55, '#9375ed');
  // Layered pages meet at the spine. Their hinges remain fixed as they open.
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(.5, 0);
    ctx.scale(side, 1);
    for (let i = 0; i < 9; i++) {
      const k = i / 8;
      const y = .80 + k * .15;
      // The upper leaves lead the lower ones. The bend starts near the
      // binding, then travels to the free edge instead of rocking the book.
      const delay = .11 * k;
      const bend = unfold(phase, delay) * (1 - .79 * k);
      const tip = unfold(phase, delay + .05) * (1 - .79 * k);
      const lift = .19 + k * .51 - .105 * tip;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(.10 - .024 * bend, y - .22, .24 - .023 * bend,
        .12 + k * .51 - .135 * bend, .60, lift);
      ctx.lineTo(.60, 1.2);
      ctx.lineTo(0, 1.2);
      ctx.closePath();
      const paper = ctx.createLinearGradient(0, lift, 0, y);
      paper.addColorStop(0, '#e9ffff61');
      paper.addColorStop(.33, '#ceefff25');
      paper.addColorStop(1, '#7459ef03');
      ctx.fillStyle = paper;
      ctx.fill();
      const edge = ctx.createLinearGradient(0, 0, .55, 0);
      edge.addColorStop(0, '#f1ffff00');
      edge.addColorStop(.3, '#f1ffff53');
      edge.addColorStop(1, '#f1ffff8a');
      ctx.strokeStyle = edge;
      ctx.stroke();
    }
    ctx.restore();
  }
  light(ctx, .5, .52, .34, .31, '#cbe8ff');
  light(ctx, .5, .84, .07, .23, '#d6f7ffbf');
}

const painters = { work, awards, certificates, education };

function makeSurface(width: number, height: number, radius: number) {
  const layer = document.createElement('canvas');
  layer.width = width;
  layer.height = height;
  const ctx = layer.getContext('2d')!;
  const pixels = ctx.createImageData(width, height);
  let seed = 137;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = Math.max(0, radius - Math.min(x, width - 1 - x));
      const dy = Math.max(0, radius - Math.min(y, height - 1 - y));
      const edge = Math.max(0, radius - Math.cbrt(dx ** 3 + dy ** 3)) / height;
      const rim = .54 * Math.exp(-edge * 39) + .20 * Math.exp(-edge * 12);
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const grain = seed / 4294967296 - .5;
      const offset = 4 * (y * width + x);
      const white = rim + grain * .05;
      pixels.data[offset] = pixels.data[offset + 1] = pixels.data[offset + 2] = white > 0 ? 255 : 0;
      pixels.data[offset + 3] = Math.abs(white) * 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return layer;
}

export function createMotionArt(ctx: Context, subject: ExperienceSubject, bottomLabel = false) {
  const { canvas } = ctx;
  let surface: HTMLCanvasElement;
  let shape: Path2D;
  let pixelRatio = 1;
  function resize() {
    pixelRatio = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.width = Math.round(canvas.clientWidth * pixelRatio);
    const h = canvas.height = Math.round(canvas.clientHeight * pixelRatio);
    if (!w || !h) return;
    const radius = Math.min(w, h) * .38;
    surface = makeSurface(w, h, radius);
    shape = new Path2D();
    const b = radius * .245;
    shape.moveTo(radius, 0);
    shape.lineTo(w - radius, 0);
    shape.bezierCurveTo(w - b, 0, w, b, w, radius);
    shape.lineTo(w, h - radius);
    shape.bezierCurveTo(w, h - b, w - b, h, w - radius, h);
    shape.lineTo(radius, h);
    shape.bezierCurveTo(b, h, 0, h - b, 0, h - radius);
    shape.lineTo(0, radius);
    shape.bezierCurveTo(0, b, b, 0, radius, 0);
    shape.closePath();
  }

  function draw(phase: number, playing = false) {
    const { width, height } = canvas;
    if (!surface || !width || !height) return;
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.clip(shape);
    ctx.scale(width, height);
    ctx.lineWidth = pixelRatio * .84 / Math.sqrt(width * height);
    ctx.lineCap = 'round';
    painters[subject](ctx, phase, width / height, bottomLabel, playing);
    ctx.resetTransform();
    ctx.drawImage(surface, 0, 0);
    ctx.restore();
  }
  return { resize, draw };
}
