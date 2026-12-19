export const INTRO = {
  mobileQuery: '(max-width: 768px)',
  mobileScrollScreens: 2.2,
  mobileScrubSeconds: 0.18,
  scrollScreens: 4,
  openingEnd: 0.24,
  startCueTarget: 0.26,
  scrubSeconds: 0.45,
  contactTime: 100 / 24,
  holdEndTime: 5,
  clipDuration: 9,
  background: '/assets/backgrounds/garden.webp',
  poster: '/assets/fallback/intro-poster.webp',
} as const;

export type IntroPhase = 'opening' | 'approach' | 'contact' | 'retreat' | 'complete';
export type IntroFrame = {
  progress: number;
  opening: number;
  backgroundOpacity: number;
  handOpacity: number;
  clipTime: number;
  contactSeed: number;
  finishReveal: number;
  startCueOpacity: number;
  replayOpacity: number;
  phase: IntroPhase;
};

export const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const range = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
export const smooth = (n: number) => n * n * (3 - 2 * n);

export function sampleIntro(progress: number): IntroFrame {
  const p = clamp01(progress);
  let clipTime = 0;
  if (p < INTRO.openingEnd) clipTime = 0;
  else if (p < 0.58) clipTime = range(p, INTRO.openingEnd, 0.58) * INTRO.contactTime;
  else if (p < 0.67) clipTime = INTRO.contactTime + range(p, 0.58, 0.67) * (INTRO.holdEndTime - INTRO.contactTime);
  else {
    const retreat = range(p, 0.67, 1);
    clipTime = INTRO.holdEndTime + retreat * (0.5 + 0.5 * retreat * retreat) * (INTRO.clipDuration - INTRO.holdEndTime);
  }
  return {
    progress: p,
    opening: p < 0.12 ? smooth(range(p, 0, 0.12)) * 0.35 : 0.35 + smooth(range(p, 0.12, INTRO.openingEnd)) * 0.65,
    backgroundOpacity: smooth(range(p, 0.06, 0.20)),
    handOpacity: smooth(range(p, INTRO.openingEnd, 0.30)) * (1 - smooth(range(p, 0.90, 0.96))),
    clipTime,
    contactSeed: p < 0.58 ? 0 : 1 + 3 * smooth(range(p, 0.58, 0.62)),
    finishReveal: smooth(range(p, 0.96, 1)),
    startCueOpacity: 1 - smooth(range(p, 0, 0.055)),
    replayOpacity: smooth(range(p, 0.70, 0.75)) * (1 - smooth(range(p, 0.79, 0.84))),
    phase: p < INTRO.openingEnd ? 'opening' : p < 0.58 ? 'approach' : p < 0.67 ? 'contact' : p < 1 ? 'retreat' : 'complete',
  };
}
