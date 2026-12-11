import { useCallback, useEffect, useRef, useState } from 'react';
import { createHandScene } from '../intro/createHandScene';
import type { HandSceneController } from '../intro/sceneTypes';
import { createRibbonScene, smoothRange } from './createRibbonScene';
import type { RibbonFinish } from './createRibbonScene';
import './sculpture-lab.css';

const DURATION = 12;
const FINISHES = [
  { id: 'ivory', name: '아이보리 무광' },
  { id: 'cobalt', name: '코발트 유광' },
  { id: 'metal', name: '새틴 금속' },
] as const;

function handTime(progress: number) {
  const contact = 100 / 24;
  if (progress < 0.23) return 2.25 + (contact - 2.25) * progress / 0.23;
  if (progress < 0.34) return contact + (5 - contact) * (progress - 0.23) / 0.11;
  return 5 + 4 * Math.min(1, (progress - 0.34) / 0.30);
}

type RibbonController = Awaited<ReturnType<typeof createRibbonScene>>;
type Scenes = { hands: HandSceneController; ribbon: RibbonController };

declare global {
  interface Window {
    __sculptureLab?: { snapshot: () => unknown; seek: (progress: number) => void };
  }
}

export default function SculptureLab() {
  const stage = useRef<HTMLDivElement>(null);
  const garden = useRef<HTMLImageElement>(null);
  const handsCanvas = useRef<HTMLCanvasElement>(null);
  const ribbonCanvas = useRef<HTMLCanvasElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const time = useRef<HTMLOutputElement>(null);
  const scenes = useRef<Scenes | null>(null);
  const progress = useRef(0);
  const direction = useRef(1);
  const playbackActive = useRef(false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [playing, updatePlaying] = useState(false);
  const [finish, setFinish] = useState<RibbonFinish>('cobalt');
  const [phase, setPhase] = useState('손의 접근');
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const setPlaying = useCallback((next: boolean) => {
    playbackActive.current = next;
    updatePlaying(next);
  }, []);

  const paint = useCallback((value: number) => {
    const p = Math.min(1, Math.max(0, value));
    progress.current = p;
    const gardenOpacity = 1 - smoothRange(p, 0.35, 0.57);
    const handOpacity = 1 - smoothRange(p, 0.51, 0.64);
    const dotOpacity = smoothRange(p, 0.234, 0.29) * (1 - smoothRange(p, 0.49, 0.62));
    if (garden.current) garden.current.style.opacity = String(gardenOpacity);
    if (handsCanvas.current) handsCanvas.current.style.opacity = String(handOpacity);
    if (ribbonCanvas.current) ribbonCanvas.current.style.opacity = p > 0.43 ? '1' : '0';
    if (dot.current) {
      dot.current.style.opacity = String(dotOpacity);
      const stretch = smoothRange(p, 0.33, 0.49);
      dot.current.style.transform = `translate(-50%, -50%) rotate(-28deg) scale(${1 + stretch * 3.4}, ${1 - stretch * 0.6})`;
    }
    if (scenes.current) {
      if (handOpacity > 0) {
        scenes.current.hands.setClipTime(handTime(p));
        scenes.current.hands.render();
      }
      scenes.current.ribbon.setProgress(p);
      if (p > 0.43) scenes.current.ribbon.render();
    }
    if (slider.current) {
      slider.current.value = String(p * 100);
      slider.current.setAttribute('aria-valuetext', `${(p * DURATION).toFixed(1)}초`);
    }
    if (time.current) time.current.value = `${(p * DURATION).toFixed(1)} / ${DURATION}초`;
    setPhase(p < 0.23 ? '손의 접근' : p < 0.34 ? '손끝의 접촉' : p < 0.51 ? '손의 후퇴' : p < 0.87 ? '리본의 등장' : '재질 비교');
  }, []);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = '리본 조형 — Portfolio';
    document.documentElement.classList.add('sculpture-page');
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const changed = () => {
      setReduced(media.matches);
      if (media.matches) { setPlaying(false); paint(0.94); }
    };
    media.addEventListener('change', changed);
    return () => {
      media.removeEventListener('change', changed);
      document.title = previousTitle;
      document.documentElement.classList.remove('sculpture-page');
    };
  }, [paint, setPlaying]);

  useEffect(() => {
    const abort = new AbortController();
    let alive = true;
    let observer: ResizeObserver | undefined;
    const fail = () => {
      if (!alive || abort.signal.aborted) return;
      abort.abort();
      setStatus('error');
      setPlaying(false);
      scenes.current = null;
    };
    const timeout = window.setTimeout(fail, 20000);
    const resize = () => {
      const element = stage.current;
      if (!element || !scenes.current) return;
      const { clientWidth, clientHeight } = element;
      scenes.current.hands.resize(clientWidth, clientHeight);
      scenes.current.ribbon.resize(clientWidth, clientHeight);
      paint(progress.current);
    };
    void Promise.allSettled([
      createHandScene({ canvas: handsCanvas.current!, signal: abort.signal, onError: fail }),
      createRibbonScene({ canvas: ribbonCanvas.current!, signal: abort.signal, onError: fail }),
    ]).then(([hands, ribbon]) => {
      clearTimeout(timeout);
      if (!alive || abort.signal.aborted || hands.status !== 'fulfilled' || ribbon.status !== 'fulfilled') {
        if (hands.status === 'fulfilled') hands.value.dispose();
        if (ribbon.status === 'fulfilled') ribbon.value.dispose();
        fail();
        return;
      }
      scenes.current = { hands: hands.value, ribbon: ribbon.value };
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      progress.current = reduce ? 0.94 : 0;
      observer = new ResizeObserver(resize);
      observer.observe(stage.current!);
      resize();
      setStatus('ready');
      setPlaying(!reduce);
    });
    return () => {
      alive = false;
      clearTimeout(timeout);
      observer?.disconnect();
      abort.abort();
      scenes.current = null;
    };
  }, [paint, setPlaying]);

  useEffect(() => {
    if (!playing || status !== 'ready' || reduced) return;
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      if (!playbackActive.current) return;
      if (!document.hidden) {
        const seconds = last ? Math.min((now - last) / 1000, 0.08) : 0;
        const next = Math.max(0, Math.min(1, progress.current + seconds / DURATION * direction.current));
        paint(next);
        if (next === 1 && direction.current > 0 || next === 0 && direction.current < 0) {
          setPlaying(false);
          return;
        }
      }
      last = now;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, status, reduced, paint, setPlaying]);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const debug = {
      snapshot: () => ({ status, playing, phase, finish, reduced, progress: progress.current, hands: scenes.current?.hands.getDiagnostics(), ribbon: scenes.current?.ribbon.getDiagnostics() }),
      seek: (value: number) => { setPlaying(false); paint(value); },
    };
    window.__sculptureLab = debug;
    return () => { if (window.__sculptureLab === debug) delete window.__sculptureLab; };
  }, [status, playing, phase, finish, reduced, paint, setPlaying]);

  const changeFinish = (next: RibbonFinish) => {
    setPlaying(false);
    setFinish(next);
    scenes.current?.ribbon.setFinish(next);
    paint(0.94);
  };
  const play = () => {
    if (playing) { setPlaying(false); return; }
    if (progress.current >= 1) paint(0);
    direction.current = 1;
    setPlaying(true);
  };
  const reverse = () => {
    if (progress.current <= 0) paint(1);
    direction.current = -1;
    setPlaying(true);
  };

  return <main className="sculpture-lab">
    <header className="sculpture-header">
      <a href="/motion-lab/">모션 비교</a>
      <h1>손끝에서 형태로</h1>
      <a href="/">인트로</a>
    </header>
    <section aria-label="손끝 접촉에서 리본 조형으로 이어지는 장면">
      <div ref={stage} className="sculpture-stage" data-status={status}>
        <img ref={garden} className="sculpture-garden" src="/assets/backgrounds/garden.webp" alt="" />
        <canvas ref={handsCanvas} className="sculpture-hands" aria-hidden="true" />
        <div ref={dot} className="sculpture-contact" aria-hidden="true" />
        <canvas ref={ribbonCanvas} className="sculpture-ribbon" aria-hidden="true" />
        {status === 'loading' && <p className="sculpture-message" role="status">장면을 불러오고 있어요</p>}
        {status === 'error' && <div className="sculpture-message" role="status"><p>3D 장면을 불러오지 못했어요.</p><button type="button" onClick={() => location.reload()}>다시 불러오기</button></div>}
      </div>
      <div className="sculpture-controls">
        <div className="sculpture-materials">
          <p className="sculpture-phase" aria-live="polite">{phase}</p>
          <fieldset disabled={status !== 'ready'}>
            <legend className="sr-only">리본 재질</legend>
            {FINISHES.map(item => <button key={item.id} type="button" className={`sculpture-finish ${item.id}`} aria-pressed={item.id === finish} onClick={() => changeFinish(item.id)}>
              <span aria-hidden="true" />{item.name}
            </button>)}
          </fieldset>
        </div>
        <div className="sculpture-timeline">
          <div className="sculpture-buttons">
            <button type="button" className="sculpture-play" disabled={status !== 'ready' || reduced} onClick={play}>{playing ? '일시정지' : '재생'}</button>
            <button type="button" disabled={status !== 'ready' || reduced} onClick={reverse}>역방향</button>
            <button type="button" disabled={status !== 'ready'} onClick={() => { setPlaying(false); paint(0); }}>처음으로</button>
          </div>
          <input ref={slider} type="range" aria-label="장면 진행도" min="0" max="100" step="0.1" defaultValue="0" disabled={status !== 'ready'} onChange={event => { setPlaying(false); paint(Number(event.target.value) / 100); }} />
          <output ref={time}>0.0 / 12초</output>
        </div>
        <p className="sculpture-help">{reduced ? '모션 줄이기가 켜져 있어요. 슬라이더로 정지 장면을 비교해보세요.' : '재질을 선택하거나 슬라이더로 접촉과 조형의 흐름을 살펴보세요.'}</p>
      </div>
    </section>
  </main>;
}
