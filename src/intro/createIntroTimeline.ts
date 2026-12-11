import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { INTRO, clamp01, sampleIntro } from './introConfig';
import type { IntroFrame } from './introConfig';

gsap.registerPlugin(ScrollTrigger);

export type IntroTimeline = {
  getProgress: () => number;
  apply: () => void;
  refresh: () => void;
  seek: (progress: number, behavior?: ScrollBehavior) => void;
  dispose: () => void;
};

export function createIntroTimeline({ section, stage, onFrame }: {
  section: HTMLElement;
  stage: HTMLElement;
  onFrame: (frame: IntroFrame) => void;
}): IntroTimeline {
  const proxy = { progress: 0 };
  let timeline: gsap.core.Timeline;
  const apply = () => onFrame(sampleIntro(proxy.progress));
  const context = gsap.context(() => {
    timeline = gsap.timeline({
      onUpdate: apply,
      scrollTrigger: {
        trigger: section,
        pin: stage,
        start: 'top top',
        end: () => `+=${Math.round(window.innerHeight * INTRO.scrollScreens)}`,
        scrub: INTRO.scrubSeconds,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onRefresh: apply,
      },
    });
    timeline.to(proxy, { progress: 1, duration: 1, ease: 'none' });
  }, section);
  ScrollTrigger.refresh();
  apply();
  return {
    getProgress: () => proxy.progress,
    apply,
    refresh: () => timeline.scrollTrigger?.refresh(),
    seek: (progress, behavior = 'smooth') => {
      const trigger = timeline.scrollTrigger;
      if (trigger) window.scrollTo({ top: trigger.start + (trigger.end - trigger.start) * clamp01(progress), behavior });
    },
    dispose: () => context.revert(),
  };
}
