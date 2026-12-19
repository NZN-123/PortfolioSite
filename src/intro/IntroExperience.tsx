import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { prepareImage } from './prepareImage';
import { observeMotionVisibility } from './motionVisibility';
import { createIntroTimeline } from './createIntroTimeline';
import type { IntroTimeline } from './createIntroTimeline';
import { INTRO, clamp01, sampleIntro, smooth } from './introConfig';
import type { IntroFrame, IntroPhase } from './introConfig';
import type { HandSceneController } from './sceneTypes';
import type { createFoldOpening } from './createFoldOpening';
import type { createTypeCityOpening } from './createTypeCityOpening';
import { createSpaceBackdrop } from './createSpaceBackdrop';
import { ProjectGallery } from '../projects/ProjectGallery';
import { TrailCloudBackdrop } from '../projects/TrailCloudBackdrop';
import { isOrbitLayout } from '../projects/projectStudies';
import type { ProjectStudyLayout } from '../projects/projectStudies';
import type { TrailFollowOptions } from '../projects/trailFollowOptions';
import { StudyOpening } from '../visual-studies/StudyOpening';
import { paintTypeWindowPlate } from '../visual-studies/paintTypeWindowPlate';
import { CloudForeground, prepareCloudForeground } from '../visual-studies/CloudForeground';
import { cityPhoto, handAssetsPath } from '../visual-studies/studies';
import type { CloudOverlay, HandBackdrop, IntroStudy } from '../visual-studies/studies';
import '../styles/intro.css';
import '../styles/type-city.css';
import './intro-controls.css';

type Status = 'loading' | 'ready' | 'static' | 'error';
declare global {
  interface Window {
    __portfolioIntro?: { snapshot: () => unknown; seek: (progress: number) => void };
  }
}

function isBodyAnchor(target: HTMLElement, reveal: HTMLElement | null, aboutHref?: string) {
  const about = aboutHref ? document.getElementById(aboutHref.slice(1)) : null;
  return reveal?.contains(target) || about?.contains(target)
    || /^(about|projects-title|profile-.+|contact)$/.test(target.id);
}

function ArrowDown() {
  return <svg width="16" height="22" viewBox="0 0 16 22" fill="none" aria-hidden="true"><path d="M8 1v19m-6-6 6 6 6-6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export function IntroExperience({ study, handBackdrop, cloudOverlay, projectLayout, trailOptions, projectControls, projectContent, pageGround, refinedTypeWindow, identity = 'UI/UX 디자인', aboutHref, revealContent, revealCloud = false, hideDefaultGallery = false, children }: {
  study?: IntroStudy;
  handBackdrop?: HandBackdrop;
  cloudOverlay?: CloudOverlay;
  projectLayout?: ProjectStudyLayout;
  trailOptions?: TrailFollowOptions;
  projectControls?: ReactNode;
  projectContent?: ReactNode;
  pageGround?: 'white' | 'ivory';
  refinedTypeWindow?: boolean;
  identity?: string;
  aboutHref?: string;
  revealContent?: ReactNode;
  revealCloud?: boolean;
  hideDefaultGallery?: boolean;
  children?: ReactNode;
} = {}) {
  const requested = new URLSearchParams(window.location.search).get('opening');
  const variant = study ? 'study' : requested === 'type' || requested === 'space' ? requested : 'fold';
  const background = handBackdrop
    ? `${handAssetsPath}${handBackdrop.id}.webp`
    : study?.image ?? (variant === 'type' ? cityPhoto : INTRO.background);
  const cityBackdrop = background === cityPhoto;
  const sectionRef = useRef<HTMLElement>(null);
  const sequenceRef = useRef<HTMLDivElement>(null);
  const projectRef = useRef<HTMLElement>(null);
  const revealRef = useRef<HTMLDivElement>(null);
  const profileFirst = Boolean(revealContent) || hideDefaultGallery;
  const staticRequested = useRef(false);
  const stopLoading = useRef<(() => void) | null>(null);
  const pendingTarget = useRef<HTMLElement | null>(null);
  const focusAfterSeek = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cloudForegroundRef = useRef<HTMLDivElement>(null);
  const spaceRef = useRef<HTMLCanvasElement>(null);
  const spaceControllerRef = useRef<ReturnType<typeof createSpaceBackdrop> | null>(null);
  const backgroundRef = useRef<HTMLImageElement>(null);
  const foldRef = useRef<HTMLDivElement>(null);
  const foldCanvasRef = useRef<HTMLCanvasElement>(null);
  const typeRef = useRef<HTMLDivElement>(null);
  const typeCanvasRef = useRef<HTMLCanvasElement>(null);
  const studyRef = useRef<HTMLDivElement>(null);
  const openingRef = useRef<HTMLDivElement>(null);
  const smallGlowRef = useRef<HTMLImageElement>(null);
  const largeGlowRef = useRef<HTMLImageElement>(null);
  const smallOrbRef = useRef<HTMLImageElement>(null);
  const largeOrbRef = useRef<HTMLImageElement>(null);
  const startRef = useRef<HTMLButtonElement>(null);
  const replayRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<IntroTimeline | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [cloudVisible, setCloudVisible] = useState(false);
  const [phase, setPhase] = useState<IntroPhase>('opening');
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    const layer = studyRef.current;
    const stage = stageRef.current;
    if (stage && layer?.hasAttribute('data-plate-ready')) {
      paintTypeWindowPlate(layer, stage.clientWidth, stage.clientHeight);
    }
  }, [pageGround]);

  useEffect(() => {
    // The folder and ribbon use CSS keyframes, including on pseudo-elements.
    const history = sectionRef.current?.querySelector<HTMLElement>('.hc-single');
    if (!history) return;
    const disconnect = observeMotionVisibility(history, playing => {
      history.style.setProperty('--desk-playback', playing ? 'running' : 'paused');
    });
    return () => {
      disconnect();
      history.style.removeProperty('--desk-playback');
    };
  }, [revealContent]);

  function skipLoading(target: HTMLElement) {
    focusAfterSeek.current = false;
    pendingTarget.current = target;
    staticRequested.current = true;
    stopLoading.current?.();
  }

  function skipToContent() {
    const target = document.getElementById(profileFirst ? 'about' : 'projects-title')
      ?? revealRef.current ?? projectRef.current;
    if (!target) return;
    if (status === 'loading') return skipLoading(target);
    if (target.id) history.replaceState(history.state, '', `#${target.id}`);
    target.scrollIntoView({ behavior: 'instant' });
    if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }

  useEffect(() => {
    let previousY = window.scrollY;
    const cancelFocus = () => { focusAfterSeek.current = false; };
    const onScroll = () => {
      if (window.scrollY < previousY) cancelFocus();
      previousY = window.scrollY;
    };
    const onWheel = (event: WheelEvent) => { if (event.deltaY < 0) cancelFocus(); };
    const onAnchorClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href*="#"]') : null;
      if (!link || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      cancelFocus();
      if (link.hash && link.hash !== '#intro' && link.href === location.href && !event.defaultPrevented) {
        const target = document.getElementById(link.hash.slice(1));
        if (target && isBodyAnchor(target, revealRef.current ?? projectRef.current, aboutHref)) {
          event.preventDefault();
          scrollToAnchor();
        }
      }
    };
    function scrollToAnchor() {
      cancelFocus();
      const target = pendingTarget.current ?? document.getElementById(location.hash.slice(1));
      if (!target || target.id === 'intro') return;
      const reveal = profileFirst ? revealRef.current : projectRef.current;
      if (!pendingTarget.current && !isBodyAnchor(target, reveal, aboutHref)) return;
      if (status === 'loading') {
        skipLoading(target);
        return;
      }
      const requested = Boolean(pendingTarget.current);
      pendingTarget.current = null;
      if (reveal?.contains(target) && timelineRef.current) {
        const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
        const offset = target.getBoundingClientRect().top - reveal.getBoundingClientRect().top - margin;
        timelineRef.current.seek(1, 'instant', Math.max(0, offset));
      } else {
        target.scrollIntoView({ behavior: 'instant' });
      }
      if (requested) {
        if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }
    }
    if (status !== 'loading') scrollToAnchor();
    window.addEventListener('hashchange', scrollToAnchor);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });
    document.addEventListener('click', onAnchorClick);
    return () => {
      window.removeEventListener('hashchange', scrollToAnchor);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', onWheel);
      document.removeEventListener('click', onAnchorClick);
    };
  }, [aboutHref, profileFirst, status]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const changed = () => setReduced(media.matches);
    media.addEventListener('change', changed);
    return () => media.removeEventListener('change', changed);
  }, []);

  useEffect(() => {
    if (!spaceRef.current) return;
    const stage = stageRef.current!;
    const backdrop = createSpaceBackdrop(spaceRef.current);
    spaceControllerRef.current = backdrop;
    const resize = () => backdrop.resize(stage.clientWidth, stage.clientHeight);
    let resizeFrame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(resize);
    });
    let resolution: MediaQueryList;
    const watchResolution = () => {
      resolution = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      resolution.addEventListener('change', changedResolution);
    };
    const changedResolution = () => {
      resolution.removeEventListener('change', changedResolution);
      resize();
      watchResolution();
    };
    observer.observe(stage);
    resize();
    watchResolution();
    return () => {
      cancelAnimationFrame(resizeFrame);
      observer.disconnect();
      resolution.removeEventListener('change', changedResolution);
      backdrop.dispose();
      if (spaceControllerRef.current === backdrop) spaceControllerRef.current = null;
    };
  }, [variant]);

  useEffect(() => {
    const section = sectionRef.current!, stage = stageRef.current!, canvas = canvasRef.current!;
    const world = worldRef.current!, opening = openingRef.current;
    const foldLayer = foldRef.current;
    const typeLayer = typeRef.current;
    const studyLayer = studyRef.current;
    const foreground = cloudForegroundRef.current;
    const ripplePhoto = cloudOverlay === 'ripple-photo';
    const orbitProject = !profileFirst && isOrbitLayout(projectLayout);
    const smoothHandoff = ripplePhoto && study?.id === 'type-window';
    const abort = new AbortController();
    let alive = true, controller: HandSceneController | undefined;
    let fold: ReturnType<typeof createFoldOpening> | undefined;
    let typeCity: ReturnType<typeof createTypeCityOpening>;
    let timeline: IntroTimeline | undefined;
    const initialTarget = document.getElementById(location.hash.slice(1));
    if (initialTarget && isBodyAnchor(initialTarget, revealRef.current ?? projectRef.current, aboutHref)) {
      staticRequested.current = true;
    }
    const useStatic = reduced || staticRequested.current;
    let current = sampleIntro(useStatic ? 0.62 : 0);
    let lastHandTime: number | undefined;
    let lastStudyProgress: number | undefined;
    let lastCloudVisible: boolean | undefined;
    let currentPhase = current.phase;
    setPhase(currentPhase);
    let width = stage.clientWidth, height = stage.clientHeight;
    let currentStatus: Status = useStatic ? 'static' : 'loading';
    let paintedStatus: Status | undefined;

    const reveal = (profileFirst ? revealRef.current : projectRef.current)!;
    const paintReveal = (frame: IntroFrame) => {
      const staticLayout = currentStatus === 'static' || currentStatus === 'error';
      let x = width / 2, y = height / 2, radius = 0;
      let ready = staticLayout;
      if (!staticLayout && frame.contactSeed > 0 && controller) {
        const { mine, company } = controller.getScreenContacts();
        x = (mine.x + company.x) / 2;
        y = (mine.y + company.y) / 2;
        // The projected fingertip markers are opposite ends of one diameter.
        const gripRadius = Math.max(frame.contactSeed, Math.hypot(company.x - mine.x, company.y - mine.y) / 2);
        const cornerRadius = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + 1;
        radius = gripRadius + Math.max(0, cornerRadius - gripRadius) * frame.finishReveal;
        ready = radius >= cornerRadius || frame.finishReveal === 1;
      }
      reveal.inert = !ready;
      if (orbitProject) reveal.toggleAttribute('data-orbit-ready', ready);
      stage.inert = ready && !staticLayout;
      reveal.style.visibility = ready || radius > 0 ? 'visible' : 'hidden';
      reveal.style.clipPath = ready ? 'none' : `circle(${radius}px at ${x}px ${y}px)`;
      // Let the ivory opening read as a circle before detailed artwork comes into view.
      const aperture = Math.min(width, height);
      const ink = ready ? 1 : ripplePhoto
        ? smooth(clamp01((radius / aperture - 0.12) / 0.30))
        : clamp01((radius - 8) / Math.min(140, width * 0.2));
      reveal.style.setProperty('--gallery-content-opacity', String(ink));
      if (focusAfterSeek.current && ready) {
        const target = reveal.querySelector<HTMLElement>(profileFirst ? '#about-title' : '#projects-title')
          ?? reveal.querySelector<HTMLElement>('#about, #projects-title') ?? reveal;
        if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
        target.focus({ preventScroll: true });
        focusAfterSeek.current = false;
      }
    };

    const paintSpace = (frame: IntroFrame) => {
      if (!opening) return;
      const base = width < 600 ? 64 : 100;
      const radius = base / 2 + (Math.hypot(width, height) / 2 + 3 - base / 2) * frame.opening;
      // Keep an opaque light surface under the dissolving garden, so the
      // outer grain does not bleed through the view inside the portal.
      opening.style.opacity = String(1 - Math.max(0, (frame.opening - 0.94) / 0.06));
      const diameter = radius * 2;
      const mix = Math.max(0, Math.min(1, (diameter - base) / (682 - base)));
      if (smallGlowRef.current) {
        smallGlowRef.current.style.transform = `translate(-50%, -50%) scale(${diameter / 100})`;
        smallGlowRef.current.style.opacity = String(1 - mix);
      }
      if (largeGlowRef.current) {
        largeGlowRef.current.style.transform = `translate(-50%, -50%) scale(${diameter / 682})`;
        largeGlowRef.current.style.opacity = String(mix);
      }
      if (smallOrbRef.current) smallOrbRef.current.style.transform = `translate(-50%, -50%) scale(${diameter / 100})`;
      if (largeOrbRef.current) {
        largeOrbRef.current.style.transform = `translate(-50%, -50%) scale(${diameter / 682})`;
        largeOrbRef.current.style.opacity = String(mix);
      }
      world.style.clipPath = `circle(${radius}px at 50% 50%)`;
      world.style.opacity = String(frame.backgroundOpacity);
    };

    const paintEncounter = (frame: IntroFrame) => {
      const track = frame.progress >= INTRO.openingEnd ? '#bdcbd2'
        : variant === 'type' || variant === 'study' ? '#f1eee7' : variant === 'space' ? '#171717' : '#172426';
      document.documentElement.style.setProperty('--scroll-track', track);
      const progress = clamp01(frame.progress / INTRO.openingEnd);
      if (studyLayer) {
        if (progress !== lastStudyProgress) {
          lastStudyProgress = progress;
          studyLayer.style.visibility = progress === 1 ? 'hidden' : 'visible';
          if (refinedTypeWindow) {
            const zoom = smooth(clamp01(progress / 0.94));
            const paper = 1 - smooth(clamp01((progress - 0.2) / 0.68));
            studyLayer.style.setProperty('--study-scale', String(1 + zoom * 3.4));
            studyLayer.style.setProperty('--study-paper', String(paper));
            if (!studyLayer.hasAttribute('data-plate-ready')) studyLayer.style.setProperty('--study-ink', String(paper * .28));
            stage.style.setProperty('--study-identity', String(1 - smooth(clamp01(progress / .29))));
          } else {
            studyLayer.style.setProperty('--study-p', String(progress));
            const paperFade = clamp01((progress - 0.2) / 0.8);
            const titleFade = clamp01((progress - 0.12) / 0.66);
            if (smoothHandoff) {
              const zoom = smooth(clamp01((progress - 0.02) / 0.89));
              studyLayer.style.setProperty('--study-zoom', String(zoom));
            }
            studyLayer.style.setProperty('--study-paper', String(1 - (smoothHandoff ? smooth(paperFade) : paperFade)));
            studyLayer.style.setProperty('--study-title', String(1 - (smoothHandoff ? smooth(titleFade) : titleFade)));
            if (handBackdrop && study?.id === 'light-band') world.style.setProperty('--study-p', String(progress));
          }
        }
      } else if (typeLayer) {
        typeLayer.style.visibility = progress === 1 ? 'hidden' : 'visible';
        typeLayer.style.setProperty('--type-paper', String(1 - clamp01((progress - 0.23) / 0.55)));
        typeLayer.style.setProperty('--type-ink', String(1 - clamp01((progress - 0.36) / 0.64)));
        typeLayer.style.setProperty('--type-title', String(1 - clamp01((progress - 0.12) / 0.52)));
        typeLayer.style.setProperty('--type-y', `${-48 * progress}px`);
        typeCity?.paint(progress);
      } else if (foldLayer) {
        const dissolve = clamp01((progress - 0.80) / 0.20);
        foldLayer.style.opacity = String(1 - dissolve * dissolve * (3 - 2 * dissolve));
        foldLayer.style.visibility = progress === 1 ? 'hidden' : 'visible';
        stage.style.setProperty('--opening-cue', String(frame.startCueOpacity));
        fold?.paint(progress);
      } else {
        paintSpace(frame);
      }
      canvas.style.opacity = String(frame.handOpacity);
      if (foreground) {
        const cloudOpacity = ripplePhoto && frame.phase === 'approach'
          ? smooth(clamp01((frame.progress - INTRO.openingEnd) / (INTRO.startCueTarget - INTRO.openingEnd)))
          : frame.handOpacity;
        foreground.style.setProperty('--cloud-visibility', String(cloudOpacity));
        const visible = cloudOpacity > 0;
        if (visible !== lastCloudVisible) {
          lastCloudVisible = visible;
          setCloudVisible(visible);
        }
        if (cloudOverlay === 'drift-photo' || cloudOverlay === 'blender-volume') {
          foreground.style.setProperty('--cloud-drift', String(smooth(clamp01((frame.progress - 0.409) / 0.151))));
        }
      }
      if (startRef.current) {
        startRef.current.style.opacity = String(frame.startCueOpacity);
        startRef.current.style.visibility = frame.startCueOpacity > 0.02 && currentStatus === 'ready' ? 'visible' : 'hidden';
      }
      if (currentPhase !== frame.phase) { currentPhase = frame.phase; setPhase(frame.phase); }
      if (controller && frame.clipTime !== lastHandTime) {
        controller.setClipTime(frame.clipTime);
        // The aperture still tracks the projected tips after the hands fade out.
        if (frame.handOpacity > 0) controller.render();
        lastHandTime = frame.clipTime;
      }
    };

    const paint = (frame: IntroFrame, force = false) => {
      if (frame.progress < current.progress) focusAfterSeek.current = false;
      const refresh = force || paintedStatus !== currentStatus;
      if (refresh || frame.progress !== current.progress) paintEncounter(frame);
      if (refresh || frame.contactSeed > 0 || current.contactSeed > 0 || focusAfterSeek.current) paintReveal(frame);
      if (replayRef.current) {
        const opacity = frame.replayOpacity;
        replayRef.current.style.opacity = String(opacity);
        replayRef.current.style.visibility = opacity > 0.02 ? 'visible' : 'hidden';
      }
      current = frame;
      paintedStatus = currentStatus;
    };

    let resizeFrame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => {
        const nextWidth = stage.clientWidth, nextHeight = stage.clientHeight;
        if (nextWidth !== width || nextHeight !== height) {
          width = nextWidth; height = nextHeight;
          if (studyLayer?.hasAttribute('data-plate-ready')) paintTypeWindowPlate(studyLayer, width, height);
          controller?.resize(width, height);
          fold?.resize(width, height);
          typeCity?.resize(width, height);
          lastHandTime = undefined;
          paint(current, true);
        }
        if (profileFirst) timeline?.refresh();
      });
    });
    observer.observe(stage);
    if (profileFirst) observer.observe(reveal);

    const stop = (next: 'static' | 'error') => {
      if (!alive || abort.signal.aborted) return;
      currentStatus = next;
      abort.abort();
      window.clearTimeout(timeout);
      timeline?.dispose();
      if (timelineRef.current === timeline) timelineRef.current = null;
      timeline = undefined;
      controller?.dispose();
      controller = undefined;
      fold?.dispose();
      fold = undefined;
      typeCity?.dispose();
      typeCity = undefined;
      setStatus(next);
      paint(sampleIntro(0.62));
    };
    let loadingStage = 'initialize';
    const warn = (stage: string, error: unknown) => {
      console.warn('[portfolio-intro]', { stage, currentSrc: backgroundRef.current?.currentSrc, error });
    };
    const fail = (reason: string, error: unknown) => {
      if (!alive || abort.signal.aborted) return;
      warn(reason, error);
      stop('error');
    };
    stopLoading.current = () => stop('static');

    const initialize = async () => {
      try {
        paint(current);
        if (useStatic) {
          currentStatus = 'static'; setStatus('static');
          paint(sampleIntro(0.62));
          return;
        }
        setStatus('loading');
        const image = backgroundRef.current!;
        const backgroundReady = prepareImage(image, abort.signal).then(() => true, error => {
          if (!abort.signal.aborted) warn('background', error);
          return false;
        });
        if (foreground && cloudOverlay) prepareCloudForeground(foreground, cloudOverlay, abort.signal);
        const titleReady = smoothHandoff ? document.fonts?.load('850 1em "Study Geist"').catch(() => []) : undefined;
        const typeCanvas = typeCanvasRef.current;
        if (typeCanvas) {
          void Promise.all([backgroundReady, import('./createTypeCityOpening')]).then(([ready, module]) => {
            if (!ready || !alive || abort.signal.aborted) return;
            typeCity = module.createTypeCityOpening(typeCanvas, stage, image);
            typeCity?.resize(width, height);
            typeCity?.paint(clamp01(current.progress / INTRO.openingEnd));
          }).catch(() => { typeCity?.dispose(); typeCity = undefined; });
        }
        const foldCanvas = foldCanvasRef.current;
        if (foldLayer && foldCanvas) {
          // Keep the folded preview visible while WebGL prepares its first frame.
          void Promise.all([backgroundReady, import('./createFoldOpening')]).then(([ready, module]) => {
            if (!ready || !alive || abort.signal.aborted) return;
            fold = module.createFoldOpening({
              stage, layer: foldLayer, canvas: foldCanvas, image,
              seek: (progress, behavior) => timeline?.seek(progress, behavior),
            });
            fold.resize(width, height);
            fold.paint(clamp01(current.progress / INTRO.openingEnd));
          }).catch(() => { foldLayer.removeAttribute('data-live'); });
        }
        loadingStage = 'hand-import';
        const { createHandScene } = await import('./createHandScene');
        if (!alive || abort.signal.aborted) return;
        loadingStage = 'hand-load';
        controller = await createHandScene({
          canvas, surface: handBackdrop?.handSurface, cloudReveal: handBackdrop?.cloudReveal && !cloudOverlay,
          signal: abort.signal, onError: (error, reason) => fail(reason, error),
        });
        if (!alive || abort.signal.aborted) { controller?.dispose(); return; }
        // A stalled background can finish later over the existing CSS ground.
        loadingStage = 'opening-assets';
        let graceTimer: number | undefined;
        const grace = new Promise<void>(resolve => { graceTimer = window.setTimeout(resolve, 1500); });
        await Promise.all([Promise.race([backgroundReady, grace]), titleReady]);
        window.clearTimeout(graceTimer);
        if (!alive || abort.signal.aborted) { controller?.dispose(); return; }
        loadingStage = 'first-render';
        if (refinedTypeWindow && studyLayer) paintTypeWindowPlate(studyLayer, width, height);
        controller.resize(width, height);
        // Upload the first hand frame before the scroll controls become interactive.
        controller.render();
        lastHandTime = 0;
        if (abort.signal.aborted) return;
        loadingStage = 'timeline';
        currentStatus = 'ready'; setStatus('ready');
        // Pinning adds scroll distance above a project reached while the GLB was loading.
        const focused = document.activeElement;
        const row = focused instanceof HTMLElement && focused.closest('.project-gallery') ? focused : null;
        const bounds = row?.getBoundingClientRect();
        timeline = createIntroTimeline({ section, stage: sequenceRef.current!, onFrame: paint });
        timelineRef.current = timeline;
        if (row && bounds && bounds.bottom > 0 && bounds.top < window.innerHeight) {
          row.scrollIntoView({ block: 'center', behavior: 'instant' });
        }
        timeline.apply();
      } catch (error) {
        fail(loadingStage, error);
      }
    };

    const timeout = window.setTimeout(() => {
      if (currentStatus !== 'loading') return;
      fail(loadingStage, new Error('Intro timed out after 20s'));
    }, 20000);
    void initialize().finally(() => window.clearTimeout(timeout));

    const debug = {
      snapshot: () => ({ status: currentStatus, reduced, frame: current, scrollY: window.scrollY, scrollHeight: document.documentElement.scrollHeight, scene: controller?.getDiagnostics() ?? null, space: spaceControllerRef.current?.getDiagnostics() ?? null }),
      seek: (p: number) => timeline?.seek(p, 'instant'),
    };
    if (import.meta.env.DEV) window.__portfolioIntro = debug;

    return () => {
      stopLoading.current = null;
      alive = false; window.clearTimeout(timeout); abort.abort(); observer.disconnect(); cancelAnimationFrame(resizeFrame);
      timeline?.dispose(); controller?.dispose(); fold?.dispose(); typeCity?.dispose();
      if (timelineRef.current === timeline) timelineRef.current = null;
      if (window.__portfolioIntro === debug) delete window.__portfolioIntro;
      foreground?.removeAttribute('data-ready');
      studyLayer?.removeAttribute('data-plate-ready');
      document.documentElement.style.removeProperty('--scroll-track');
    };
  }, [reduced, variant, study, handBackdrop, cloudOverlay, projectLayout, refinedTypeWindow, profileFirst, aboutHref]);

  const gallery = hideDefaultGallery ? null : <ProjectGallery galleryRef={profileFirst ? undefined : projectRef} headingLevel="h2"
    layout={projectLayout} trailOptions={trailOptions} aboutHref={aboutHref} aboutAbove={profileFirst}
    controls={projectControls} content={projectContent}
    cloudActive={status === 'ready' && (profileFirst || phase === 'retreat' || phase === 'complete')}
    introHref={study ? '#intro' : variant === 'fold' ? undefined : `/?opening=${variant}#intro`} />;

  return <main id="intro" data-page-ground={pageGround}>
    <h1 className="sr-only">포트폴리오 인트로</h1>
    <p id="intro-instructions" className="sr-only">{variant === 'fold' && '첫 화면을 좌우로 끌거나 스크롤하면 종이가 펼쳐집니다. '}{variant === 'type' && '첫 화면의 글자는 포인터 주변에서 흩어집니다. '}스크롤하면 두 손끝이 맞닿고 벌어지는 사이로 {profileFirst ? '소개가 열리고 그 아래에 프로젝트 목록이 이어집니다.' : '프로젝트 목록이 열립니다.'} 카드를 선택하면 작품이 열립니다. 세로로 읽고 닫으면 목록으로 돌아옵니다. 위로 스크롤하면 되돌릴 수 있습니다.</p>
    <section ref={sectionRef} className="intro-section" aria-describedby="intro-instructions">
      <div ref={sequenceRef} className="portfolio-sequence" data-status={status}>
        <div ref={stageRef} className="intro-stage" data-opening={variant} data-preview-opening={study?.id}
          data-hand-backdrop={handBackdrop?.id} data-cloud-mode={cloudOverlay}
          data-status={status} data-phase={phase} data-reduced={reduced}>
          {refinedTypeWindow && <p className="opening-study-identity">{identity}</p>}
          {study ? <StudyOpening study={study} image={background} portrait={handBackdrop?.portrait} layerRef={studyRef} refined={refinedTypeWindow} /> : variant === 'space' ? <>
            <div className="opening-atmosphere" aria-hidden="true"><canvas ref={spaceRef} className="space-backdrop" /></div>
            <div ref={openingRef} className="opening-orb" aria-hidden="true">
            <img ref={smallGlowRef} className="orb-layer orb-glow-small" src="/assets/figma/opening-glow.svg" width="300" height="300" alt="" />
            <img ref={largeGlowRef} className="orb-layer orb-glow-large" src="/assets/figma/expanded-glow.svg" width="882" height="882" alt="" />
            <img ref={smallOrbRef} className="orb-layer" src="/assets/figma/opening-orb.svg" width="100" height="100" alt="" />
            <img ref={largeOrbRef} className="orb-layer" src="/assets/figma/expanded-orb.svg" width="682" height="682" alt="" />
            </div>
          </> : variant === 'type' ? <div ref={typeRef} className="type-city" aria-hidden="true">
            <canvas ref={typeCanvasRef} className="type-city-art" />
            <span className="type-city-heading" lang="en">PORTFOLIO</span>
          </div> : <div ref={foldRef} className="intro-fold" aria-hidden="true">
            <div className="fold-studio" />
            <picture>
              <source media="(max-aspect-ratio: 4/5)" srcSet="/assets/fallback/fold-preview-portrait.webp" />
              <img className="intro-fold-preview" src="/assets/fallback/fold-preview.webp" alt="" />
            </picture>
            <canvas ref={foldCanvasRef} className="intro-fold-canvas" />
          </div>}
          <div ref={worldRef} className="intro-world" aria-hidden="true">
            <picture>
              {handBackdrop?.portrait && <source media="(max-aspect-ratio: 4/5)" srcSet={handBackdrop.portrait} />}
              <img ref={backgroundRef} className="garden-background" src={background} alt="" fetchPriority="high" />
            </picture>
            {(status === 'static' || status === 'error') && (handBackdrop ? <picture>
              <source media="(max-aspect-ratio: 4/5)" srcSet={`${handAssetsPath}${handBackdrop.id}-contact-portrait.webp`} />
              <img className="intro-poster" src={`${handAssetsPath}${handBackdrop.id}-contact.webp`} alt="" />
            </picture> : cityBackdrop ? <picture>
              <source media="(max-aspect-ratio: 4/5)" srcSet="/assets/fallback/type-city-contact-portrait.webp" />
              <img className="intro-poster" src="/assets/fallback/type-city-contact.webp" alt="" />
            </picture> : <img className="intro-poster" src={INTRO.poster} alt="" />)}
          </div>
          {status === 'loading' && <button type="button" className="intro-loading-skip" onClick={skipToContent}>{profileFirst ? '소개 바로 보기' : '프로젝트 바로 보기'} ↓</button>}
          {status === 'ready' && <button type="button" className="skip-motion" onClick={() => { focusAfterSeek.current = true; timelineRef.current?.seek(1, 'instant'); }}>모션 건너뛰기</button>}
          {variant === 'fold' && status === 'ready' && <p className="fold-cue" aria-hidden="true">좌우로 끌어 펼치기</p>}
          <button ref={startRef} type="button" className="start-cue" onClick={() => timelineRef.current?.seek(INTRO.startCueTarget)} tabIndex={status === 'ready' && phase === 'opening' ? 0 : -1}>
            <span>스크롤하여 시작</span><ArrowDown />
          </button>
          <div ref={replayRef} className="encounter-actions">
            <button type="button" onClick={() => { focusAfterSeek.current = true; timelineRef.current?.seek(1); }}>{profileFirst ? '소개 보기 ↓' : '프로젝트 보기 ↓'}</button>
            <button type="button" className="replay-control" onClick={() => { focusAfterSeek.current = false; timelineRef.current?.seek(0); }}>다시 보기</button>
          </div>
          {status === 'loading' && <p className="scene-status" role="status">장면을 준비하고 있어요</p>}
          {status === 'error' && <div className="error-status" role="status">
            <p>3D 화면을 불러오지 못했어요.</p>
            <div className="intro-error-actions">
              <button type="button" onClick={() => window.location.reload()}>다시 불러오기</button>
              <button type="button" onClick={skipToContent}>{profileFirst ? '소개 바로 보기' : '프로젝트 바로 보기'} ↓</button>
            </div>
          </div>}
          <p className="sr-only" role="status">{status === 'static' ? `정지 화면으로 표시합니다. 아래에 ${profileFirst ? '소개와 프로젝트 목록이' : '프로젝트 목록이'} 이어집니다.` : phase === 'contact' ? '두 손끝이 맞닿았습니다.' : phase === 'complete' ? `${profileFirst ? '소개가' : '프로젝트 목록이'} 열렸습니다.` : ''}</p>
        </div>
        {profileFirst ? <div className="intro-profile-reveal" data-profile-cloud={revealCloud ? '' : undefined} ref={revealRef} inert>
          {revealCloud && <TrailCloudBackdrop active={status === 'ready' && phase === 'complete'} />}
          <div className="intro-profile-reveal-content">{revealContent ?? (hideDefaultGallery ? children : null)}</div>
        </div> : gallery}
        <canvas ref={canvasRef} className="hand-canvas" aria-hidden="true" />
        {cloudOverlay && <CloudForeground mode={cloudOverlay} image={background} portrait={handBackdrop?.portrait}
          layerRef={cloudForegroundRef} active={status === 'ready' && cloudVisible} />}
      </div>
    </section>
    {profileFirst && gallery}
    {(!hideDefaultGallery || revealContent != null) && children}
  </main>;
}
