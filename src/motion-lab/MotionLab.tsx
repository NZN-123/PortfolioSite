import { useCallback, useEffect, useRef, useState } from 'react';
import { createStudyPlayer } from './createStudyPlayer';
import type { StudyMode } from './studyTypes';
import './motion-lab.css';

const DURATION = 10;
const studies = {
  layers: { title: '생각의 단면', description: '한 프로젝트의 화면을 펼쳐 판단의 과정을 보는 움직임.', stages: ['접점', '겹쳐진 화면', '판단을 펼치기', '세 층의 관계'] },
  fold: { title: '접혀 있던 포트폴리오', description: '한 장의 종이가 펼쳐지며 여러 프로젝트를 잇는 움직임.', stages: ['접점', '첫 번째 면', '이어지는 접힘', '펼쳐진 아카이브'] },
} as const;

declare global {
  interface Window {
    __motionLab?: { snapshot: () => unknown; seek: (progress: number) => void; select: (mode: StudyMode) => void };
  }
}

export default function MotionLab() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const sliderRef = useRef<HTMLInputElement>(null);
  const timeRef = useRef<HTMLOutputElement>(null);
  const playerRef = useRef<ReturnType<typeof createStudyPlayer> | null>(null);
  const progressRef = useRef(0);
  const directionRef = useRef(1);
  const [mode, setMode] = useState<StudyMode>('layers');
  const [phase, setPhase] = useState(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);

  const paint = useCallback((progress: number) => {
    const p = Math.max(0, Math.min(1, progress));
    progressRef.current = p;
    playerRef.current?.setProgress(p);
    if (sliderRef.current) { sliderRef.current.value = String(p * 100); sliderRef.current.setAttribute('aria-valuetext', `${(p * DURATION).toFixed(1)}초`); }
    if (timeRef.current) timeRef.current.value = `${(p * DURATION).toFixed(1)} / ${DURATION}초`;
    setPhase(p < 0.15 ? 0 : p < 0.32 ? 1 : p < 0.78 ? 2 : 3);
  }, []);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = '모션 러프 — Portfolio';
    document.documentElement.classList.add('motion-lab-page');
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const changed = () => { setReduced(media.matches); if (media.matches) { setPlaying(false); paint(0.82); } };
    media.addEventListener('change', changed);
    return () => { media.removeEventListener('change', changed); document.documentElement.classList.remove('motion-lab-page'); document.title = previousTitle; };
  }, [paint]);

  useEffect(() => {
    const canvas = canvasRef.current!, stage = stageRef.current!;
    let player: ReturnType<typeof createStudyPlayer> | undefined;
    const fail = (event: Event) => {
      event.preventDefault(); setPlaying(false); setReady(false); setError(true);
      player?.dispose(); if (playerRef.current === player) playerRef.current = null;
    };
    canvas.addEventListener('webglcontextlost', fail);
    let observer: ResizeObserver | undefined;
    const resize = () => player?.resize(stage.clientWidth, stage.clientHeight);
    try {
      player = createStudyPlayer(canvas); playerRef.current = player;
      observer = new ResizeObserver(resize); observer.observe(stage);
      window.addEventListener('resize', resize);
      resize(); paint(matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.82 : 0);
      setReady(true);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setPlaying(true);
    } catch { setError(true); }
    return () => {
      observer?.disconnect(); window.removeEventListener('resize', resize);
      canvas.removeEventListener('webglcontextlost', fail); player?.dispose();
      if (playerRef.current === player) playerRef.current = null;
    };
  }, [paint]);

  useEffect(() => {
    if (!playing || !ready || reduced) return;
    let frame = 0, last = 0;
    const tick = (time: number) => {
      if (!document.hidden) {
        const elapsed = last ? Math.min((time - last) / 1000, 0.08) : 0;
        const p = Math.max(0, Math.min(1, progressRef.current + elapsed / DURATION * directionRef.current));
        paint(p);
        if (p === 0 && directionRef.current < 0 || p === 1 && directionRef.current > 0) { setPlaying(false); return; }
      }
      last = time; frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, ready, reduced, paint]);

  const select = useCallback((next: StudyMode) => {
    setMode(next); playerRef.current?.setMode(next); directionRef.current = 1; paint(matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.82 : 0);
    setPlaying(!matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, [paint]);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const debug = { snapshot: () => ({ ready, error, playing, reduced, phase, mode, progress: progressRef.current, player: playerRef.current?.getDiagnostics() }), seek: (p: number) => { setPlaying(false); paint(p); }, select };
    window.__motionLab = debug;
    return () => { if (window.__motionLab === debug) delete window.__motionLab; };
  }, [ready, error, playing, reduced, phase, mode, paint, select]);

  const play = () => {
    if (playing) { setPlaying(false); return; }
    if (progressRef.current >= 1) paint(0);
    directionRef.current = 1; setPlaying(true);
  };
  const reverse = () => {
    if (progressRef.current <= 0) paint(1);
    directionRef.current = -1; setPlaying(true);
  };

  return <main className="motion-lab">
    <header className="lab-header"><h1>모션 러프</h1><a href="/">기존 인트로 보기</a></header>
    <nav className="study-switch" aria-label="모션 비교">
      <button type="button" aria-pressed={mode === 'layers'} onClick={() => select('layers')}><span>A</span>생각의 단면</button>
      <button type="button" aria-pressed={mode === 'fold'} onClick={() => select('fold')}><span>B</span>접혀 있던 포트폴리오</button>
    </nav>
    <div className="study-heading"><h2>{studies[mode].title}</h2><p>{studies[mode].description}</p></div>
    <div ref={stageRef} className="study-stage" data-ready={ready} data-mode={mode}>
      <canvas ref={canvasRef} aria-hidden="true" />
      {!ready && !error && <p className="lab-loading" role="status">움직임을 준비하고 있어요</p>}
      {error && <div className="lab-error" role="status"><p>3D 화면을 불러오지 못했어요.</p><button type="button" onClick={() => location.reload()}>다시 불러오기</button></div>}
      <p className="study-caption" aria-live="polite">{studies[mode].stages[phase]}</p>
    </div>
    <section className="playback" aria-label="재생 제어">
      <div className="transport"><button type="button" className="play-button" disabled={!ready || reduced} onClick={play}>{playing ? '일시정지' : '재생'}</button><button type="button" disabled={!ready || reduced} onClick={reverse}>역방향</button><button type="button" disabled={!ready} onClick={() => { setPlaying(false); paint(0); }}>처음으로</button></div>
      <label className="scrubber"><span className="sr-only">모션 진행도</span><input ref={sliderRef} type="range" min="0" max="100" step="0.1" defaultValue="0" disabled={!ready} onChange={e => { setPlaying(false); paint(Number(e.target.value) / 100); }} /></label>
      <output ref={timeRef} className="play-time">0.0 / 10초</output>
    </section>
    <footer className="lab-note"><p>슬라이더를 움직이면 원하는 순간을 앞뒤로 볼 수 있어요.</p><p>{reduced ? '모션 줄이기가 켜져 있어요. 슬라이더로 정지 장면을 비교해보세요.' : '10초 모션 · 가상 콘텐츠로 만든 움직임 비교용 러프'}</p></footer>
  </main>;
}
