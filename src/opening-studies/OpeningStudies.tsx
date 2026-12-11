import { useEffect, useRef, useState } from 'react';
import { Vector2 } from 'three';
import { INTRO } from '../intro/introConfig';
import { createHandScene } from '../intro/createHandScene';
import type { HandSceneController } from '../intro/sceneTypes';
import { clamp, createStudyScene, ideaNames } from './createStudyScene';
import type { Idea } from './createStudyScene';
import './studies.css';

const choices = Object.keys(ideaNames) as Idea[];
const prompts: Record<Idea, string> = {
  print: '손끝 사이를 꾹 눌러보세요',
  drop: '물방울을 톡 눌러보세요',
  fold: '좌우로 끌어 종이를 펼쳐보세요',
};
function readIdea(): Idea {
  const value = new URLSearchParams(location.search).get('idea');
  return choices.find((id) => id === value) ?? 'print';
}
const ease = (n: number) => {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
};

export default function OpeningStudies() {
  const [idea, setIdea] = useState<Idea>(readIdea);
  const [atEnd, setAtEnd] = useState(false);
  const root = useRef<HTMLElement>(null),
    stage = useRef<HTMLDivElement>(null);
  const art = useRef<HTMLCanvasElement>(null),
    handCanvas = useRef<HTMLCanvasElement>(null);
  const garden = useRef<HTMLImageElement>(null);
  const command = useRef<((end: boolean) => void) | null>(null);
  const reset = useRef<(() => void) | null>(null);
  const selected = useRef(idea);
  useEffect(() => {
    const previousTitle = document.title;
    document.title = '인트로 시안 · 디자인 포트폴리오';
    const pop = () => {
      const next = readIdea();
      selected.current = next;
      setIdea(next);
      reset.current?.();
    };
    window.addEventListener('popstate', pop);
    return () => {
      window.removeEventListener('popstate', pop);
      document.title = previousTitle;
    };
  }, []);
  useEffect(() => {
    const box = stage.current!,
      section = root.current!,
      canvas = art.current!,
      hands = handCanvas.current!,
      img = garden.current!;
    const signal = new AbortController();
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let alive = true,
      frame = 0,
      moving = false,
      scrollTarget = 0,
      from = 0,
      started = 0,
      dirty = true;
    let progress = 0,
      ended = false,
      lastHand = -1,
      down = false,
      dragging = false;
    let downX = 0,
      downY = 0,
      downProgress = 0,
      press = 0,
      pressureTarget = 0,
      hold = 0,
      prevTime = 0,
      clock = 0;
    let width = 1,
      height = 1,
      range = 1;
    const pointer = new Vector2(),
      aim = new Vector2();
    let scene: ReturnType<typeof createStudyScene> | undefined,
      rig: HandSceneController | undefined;
    function schedule() {
      if (alive && !frame && !document.hidden) frame = requestAnimationFrame(draw);
    }
    function cancelPress() {
      clearTimeout(hold);
      down = false;
      dragging = false;
      pressureTarget = 0;
    }
    const start = (end: boolean) => {
      cancelPress();
      from = window.scrollY;
      scrollTarget = end ? range : 0;
      started = performance.now();
      if (motion.matches) {
        scrollTo({ top: scrollTarget, behavior: 'instant' });
        moving = false;
      } else moving = true;
      schedule();
    };
    command.current = start;
    const resize = () => {
      width = box.clientWidth;
      height = box.clientHeight;
      range = Math.max(1, section.offsetHeight - height);
      scene?.resize(width, height);
      rig?.resize(width, height);
      lastHand = -1;
      dirty = true;
      schedule();
    };
    const resetStudy = () => {
      cancelPress();
      moving = false;
      press = 0;
      pointer.set(0, 0);
      aim.set(0, 0);
      clock = 0;
      dirty = true;
      scrollTo({ top: 0, behavior: 'instant' });
      schedule();
    };
    reset.current = resetStudy;
    function draw(now: number) {
      frame = 0;
      if (!alive || document.hidden) return;
      const dt = Math.min((now - (prevTime || now)) / 1000, 0.05);
      prevTime = now;
      if (moving) {
        const t = clamp((now - started) / 2050);
        scrollTo({ top: from + (scrollTarget - from) * ease(t), behavior: 'instant' });
        if (t === 1) moving = false;
      }
      const next = clamp(scrollY / range);
      const changed = dirty || next !== progress;
      dirty = false;
      progress = next;
      const intro = clamp(progress / 0.68);
      const slide = selected.current;
      const smooth = motion.matches ? 1 : 1 - Math.exp(-dt * 12);
      pointer.lerp(aim, smooth);
      press += (pressureTarget - press) * smooth;
      if (!motion.matches) clock += dt;
      if (intro < 1 || changed) scene?.render(slide, intro, clock, pointer, press);
      if (changed) {
        const artFade = 1 - ease((progress - 0.62) / 0.065);
        box.style.setProperty('--art', String(artFade));
        box.style.setProperty('--studio', String(1 - ease((intro - 0.74) / 0.24)));
        box.style.setProperty('--hint', String(1 - ease(progress / 0.2)));
        box.style.setProperty('--hands', String(ease((progress - 0.64) / 0.08)));
        box.style.setProperty('--poster', String(ease((progress - 0.74) / 0.26)));
        box.dataset.progress = progress.toFixed(3);
        const isEnd = progress > 0.992;
        if (ended !== isEnd) {
          ended = isEnd;
          setAtEnd(isEnd);
        }
      }
      const handTime = clamp((progress - 0.64) / 0.36) * INTRO.contactTime;
      if (rig && (changed || lastHand < 0) && handTime !== lastHand) {
        rig.setClipTime(handTime);
        rig.render();
        lastHand = handTime;
      }
      if (
        moving ||
        (scene &&
          intro < 1 &&
          !motion.matches &&
          (slide !== 'fold' ||
            pointer.distanceToSquared(aim) > 0.000002 ||
            Math.abs(press - pressureTarget) > 0.002))
      )
        schedule();
    }
    const place = (event: PointerEvent) => {
      const rect = box.getBoundingClientRect();
      aim.set(
        (2 * (event.clientX - rect.left)) / width - 1,
        1 - (2 * (event.clientY - rect.top)) / height,
      );
    };
    const pointerDown = (event: PointerEvent) => {
      if (
        event.button !== 0 ||
        (event.target as HTMLElement).closest('nav,button') ||
        progress > 0.65
      )
        return;
      moving = false;
      down = true;
      downX = event.clientX;
      downY = event.clientY;
      downProgress = progress;
      place(event);
      if (selected.current !== 'fold') pressureTarget = 1;
      if (selected.current === 'print') {
        hold = window.setTimeout(() => {
          if (down) start(true);
        }, 650);
      }
      dirty = true;
      schedule();
    };
    const pointerMove = (event: PointerEvent) => {
      place(event);
      if (down) {
        const dx = event.clientX - downX,
          dy = event.clientY - downY;
        if (
          selected.current === 'fold' &&
          (dragging || (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)))
        ) {
          dragging = true;
          if (!box.hasPointerCapture(event.pointerId)) box.setPointerCapture(event.pointerId);
          scrollTo({
            top: clamp(downProgress + (Math.abs(dx) / (width * 0.72)) * 0.68) * range,
            behavior: 'instant',
          });
        } else if (Math.abs(dy) > 12 || (selected.current !== 'fold' && Math.abs(dx) > 15))
          cancelPress();
      }
      dirty = true;
      schedule();
    };
    const pointerUp = (event: PointerEvent) => {
      if (!down) return;
      const advance =
        (selected.current === 'drop' &&
          Math.hypot(event.clientX - downX, event.clientY - downY) < 14) ||
        (selected.current === 'fold' && dragging && progress > 0.31);
      cancelPress();
      if (advance) start(true);
      else {
        dirty = true;
        schedule();
      }
    };
    const leave = () => {
      if (!dragging) {
        cancelPress();
        aim.set(0, 0);
        dirty = true;
        schedule();
      }
    };
    const interrupt = () => {
      moving = false;
      cancelPress();
    };
    const onPref = () => {
      dirty = true;
      schedule();
    };
    const visibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
        prevTime = 0;
        cancelPress();
      } else {
        dirty = true;
        schedule();
      }
    };
    const opts = { signal: signal.signal };
    box.addEventListener('pointerdown', pointerDown, opts);
    box.addEventListener('pointermove', pointerMove, opts);
    box.addEventListener('pointerup', pointerUp, opts);
    box.addEventListener('pointerleave', leave, opts);
    box.addEventListener('pointercancel', cancelPress, opts);
    window.addEventListener('wheel', interrupt, { ...opts, passive: true });
    window.addEventListener('keydown', interrupt, opts);
    window.addEventListener('scroll', schedule, { ...opts, passive: true });
    motion.addEventListener('change', onPref, opts);
    document.addEventListener('visibilitychange', visibility, opts);
    const observer = new ResizeObserver(resize);
    observer.observe(box);
    resize();
    const loseArt = (e: Event) => {
      e.preventDefault();
      box.dataset.art = 'fallback';
      scene?.dispose();
      scene = undefined;
    };
    canvas.addEventListener('webglcontextlost', loseArt, opts);
    const noHands = () => {
      if (alive) {
        box.dataset.rig = 'fallback';
        rig?.dispose();
        rig = undefined;
      }
    };
    async function load() {
      try {
        await img.decode();
        if (!alive) return;
        scene = createStudyScene(canvas, img);
        scene.resize(width, height);
        box.dataset.art = 'ready';
        dirty = true;
        schedule();
      } catch {
        if (alive) box.dataset.art = 'fallback';
      }
      if (!alive) return;
      try {
        const result = await createHandScene({
          canvas: hands,
          signal: signal.signal,
          onError: noHands,
        });
        if (!alive) {
          result.dispose();
          return;
        }
        rig = result;
        rig.resize(width, height);
        box.dataset.rig = 'ready';
        dirty = true;
        schedule();
      } catch {
        noHands();
      }
    }
    void load();
    resetStudy();
    return () => {
      alive = false;
      command.current = null;
      reset.current = null;
      signal.abort();
      observer.disconnect();
      cancelPress();
      cancelAnimationFrame(frame);
      scene?.dispose();
      rig?.dispose();
    };
  }, []);
  function choose(event: React.MouseEvent<HTMLAnchorElement>, next: Idea) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    if (next !== selected.current) {
      history.pushState(null, '', '?idea=' + next);
      selected.current = next;
      setIdea(next);
    }
    reset.current?.();
  }
  return (
    <main ref={root} className="opening-studies" aria-label="포트폴리오 인트로 시안 세 가지">
      <div ref={stage} className="study-screen" data-idea={idea}>
        <img ref={garden} className="study-garden" src={INTRO.background} alt="" />
        <div className="fold-studio" aria-hidden="true" />
        <picture>
          <source
            media="(max-aspect-ratio: 4/5)"
            srcSet={'/assets/opening-studies/' + idea + '-portrait.webp'}
          />
          <img
            className="study-fallback"
            src={'/assets/opening-studies/' + idea + '.webp'}
            alt=""
          />
        </picture>
        <canvas ref={art} className="study-art" aria-hidden="true" />
        <img className="study-poster" src={INTRO.poster} alt="" />
        <canvas ref={handCanvas} className="study-hands" aria-hidden="true" />
        <nav className="idea-picker" aria-label="인트로 시안 선택">
          {choices.map((value) => (
            <a
              key={value}
              href={'?idea=' + value}
              aria-current={value === idea ? 'page' : undefined}
              onClick={(event) => choose(event, value)}
            >
              {ideaNames[value]}
            </a>
          ))}
        </nav>
        <div className="study-controls">
          <p className="study-invitation">{prompts[idea]}</p>
          <button type="button" onClick={() => command.current?.(!atEnd)}>
            {atEnd ? '다시 보기' : '스크롤하여 시작'}{' '}
            <span aria-hidden="true">{atEnd ? '↺' : '↓'}</span>
          </button>
        </div>
      </div>
    </main>
  );
}
