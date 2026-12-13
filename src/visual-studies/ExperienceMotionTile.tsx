import { useEffect, useRef } from 'react';
import type { ExperienceSubject } from './experienceModels';
import { createMotionArt } from './experience-motion-art';
import './experience-motion-studies.css';
import { PrintArt, type TileArt } from './PrintArt';
import { PaperArt } from './PaperArt';
import './print-art.css';

type MotionTileProps = {
  subject: ExperienceSubject;
  title: string;
  paper: TileArt;
  selected: boolean;
  loop: boolean;
  select: () => void;
};

export function ExperienceMotionTile({ subject, title, selected, select, loop, paper }: MotionTileProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const play = useRef(() => {});
  const setLoopActive = useRef<(active: boolean) => void>(() => {});
  const hoverTimer = useRef<number | undefined>(undefined);
  const cancelHover = () => window.clearTimeout(hoverTimer.current);

  useEffect(() => {
    if (paper) return;
    const canvas = canvasRef.current!;
    const context = canvas.getContext('2d');
    if (!context) return;
    const art = createMotionArt(context, subject, loop);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    let needsResize = true;
    let frame = 0;
    let previous = 0;
    let phase = 0;
    let duration = loop ? 2600 : 4200;
    let playing = false;
    let end = 1;

    function stop() {
      cancelAnimationFrame(frame);
      frame = previous = 0;
    }

    function pending() {
      return loop ? playing : phase < end;
    }

    function tick(now: number) {
      frame = 0;
      if (!previous) previous = now;
      const elapsed = now - previous;
      if (elapsed >= 1000 / 65) {
        const step = Math.min(elapsed, 80);
        if (loop) phase = (phase + step / duration) % 1;
        else phase = Math.min(end, phase + step / duration);
        previous = now;
        art.draw(phase % 1, playing);
      }
      if (pending()) frame = requestAnimationFrame(tick);
    }

    function sync() {
      if (!visible || document.hidden) return stop();
      if (needsResize) {
        art.resize();
        needsResize = false;
      }
      if (reduced.matches) {
        stop();
        phase = end;
      }
      art.draw(phase % 1, playing);
      if (!reduced.matches && !frame && pending()) frame = requestAnimationFrame(tick);
    }

    setLoopActive.current = active => {
      playing = active;
      if (!active) stop();
      sync();
    };

    play.current = () => {
      if (reduced.matches) return;
      duration = 2200;
      if (end - phase < .58) end++;
      sync();
    };

    const sizes = new ResizeObserver(() => {
      needsResize = true;
      sync();
    });
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    sizes.observe(canvas);
    intersection.observe(canvas);
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', sync);
    return () => {
      stop();
      cancelHover();
      sizes.disconnect();
      intersection.disconnect();
      document.removeEventListener('visibilitychange', sync);
      reduced.removeEventListener('change', sync);
    };
  }, [subject, loop, paper]);

  useEffect(() => {
    if (loop && !paper) setLoopActive.current(selected);
  }, [loop, selected, subject, paper]);

  function activate() {
    cancelHover();
    select();
    if (!loop) play.current();
  }

  return <button className="experience-motion-tile" data-paper={paper || undefined} data-subject={subject} type="button"
    id={`history-tab-${subject}`} role="tab" aria-controls={`history-panel-${subject}`}
    aria-selected={selected} tabIndex={selected ? 0 : -1}
    onFocus={activate} onClick={activate}
    onPointerEnter={event => {
      if (!loop && event.pointerType === 'mouse') hoverTimer.current = window.setTimeout(activate, 85);
    }}
    onPointerLeave={cancelHover} onPointerCancel={cancelHover}>
    {!paper ? <canvas aria-hidden="true" ref={canvasRef} />
      : paper === 'paper' ? <PaperArt subject={subject} /> : <PrintArt subject={subject} style={paper} />}
    <span>{title}</span>
  </button>;
}
