import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent } from 'react';
import { projects } from './projects';
import { ProjectRowVariantContext } from './projectRowVariant';
import { useOpenProject } from './ProjectReader';
import { CoverImage, PdfLink, ProjectArrow } from './ProjectStudyMedia';
import type { createProjectOrbit } from './createProjectOrbit';
import type { OrbitProjectLayout, TrailProjectLayout } from './projectStudies';
import type { TrailMotion } from './trailFollowOptions';
import './project-motion-studies.css';
import './project-refinements.css';

const metaOf = ({ period, role }: (typeof projects)[number]) => [period, role].filter(Boolean).join(' · ');

const reduceMotion = '(prefers-reduced-motion: reduce)';

export function ProjectOrbit({ layout }: { layout: OrbitProjectLayout }) {
  const open = useOpenProject();
  const [active, setActive] = useState(0);
  const [live, setLive] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof createProjectOrbit>>(null);
  const selected = useRef(0);
  const drag = useRef<{ id: number; start: number; value: number } | null>(null);
  const project = projects[active];
  const rail = layout === 'orbit-focus';
  const refined = layout !== 'orbit';

  useEffect(() => {
    const surface = stage.current!;
    const output = canvas.current!;
    const gallery = surface.closest('.project-gallery')!;
    const embedded = gallery.closest('.portfolio-sequence') !== null;
    let canceled = false;
    let started = false;
    const resize = new ResizeObserver(() => scene.current?.resize());
    const load = async () => {
      if (started || (embedded && !gallery.hasAttribute('data-orbit-ready'))) return;
      started = true;
      try {
        const [{ createProjectOrbit }, images] = await Promise.all([
          import('./createProjectOrbit'),
          Promise.all(projects.map(async ({ thumbnail }) => {
            const image = new Image();
            image.src = thumbnail;
            await image.decode();
            return image;
          })),
        ]);
        if (canceled) return;
        const orbit = createProjectOrbit(output, images, layout, () => {
          scene.current?.dispose();
          scene.current = null;
          setLive(false);
        });
        scene.current = orbit;
        orbit.resize();
        orbit.move(selected.current, false);
        resize.observe(surface);
        setLive(true);
      } catch {
        // The linked cover and selection buttons also work without WebGL.
        scene.current?.dispose();
        scene.current = null;
        if (!canceled) setLive(false);
      }
    };
    const reveal = new MutationObserver(() => { void load(); });
    if (embedded) reveal.observe(gallery, { attributes: true, attributeFilter: ['data-orbit-ready'] });
    void load();
    return () => {
      canceled = true;
      reveal.disconnect();
      resize.disconnect();
      scene.current?.dispose();
      scene.current = null;
    };
  }, [layout]);

  const choose = (next: number) => {
    const index = rail ? Math.min(projects.length - 1, Math.max(0, next))
      : ((next % projects.length) + projects.length) % projects.length;
    selected.current = index;
    setActive(index);
    scene.current?.move(rail ? index : next, !window.matchMedia(reduceMotion).matches);
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>, canceled = false) => {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    drag.current = null;
    event.currentTarget.removeAttribute('data-dragging');
    if (canceled) {
      choose(selected.current);
    } else if (Math.abs(event.clientX - start.start) >= 7) {
      choose(Math.round(start.value));
    } else {
      const hit = scene.current?.pick(event.clientX, event.clientY);
      if (hit === active) open({ project, opener: event.currentTarget });
      else choose(hit ?? selected.current);
    }
  };

  return <div className="project-orbit">
    <div className="project-orbit-stage" ref={stage} data-live={live} tabIndex={-1}
      onPointerDown={event => {
        if (!scene.current || event.button !== 0) return;
        drag.current = { id: event.pointerId, start: event.clientX, value: selected.current };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event => {
        const start = drag.current;
        if (!start || start.id !== event.pointerId) return;
        const offset = event.clientX - start.start;
        if (Math.abs(offset) >= 7) event.currentTarget.dataset.dragging = '';
        const step = Math.max(94, Math.min(220, event.currentTarget.clientWidth * .43));
        start.value = selected.current - offset / step;
        if (!window.matchMedia(reduceMotion).matches) scene.current?.move(start.value, false);
      }}
      onPointerUp={endDrag}
      onPointerCancel={event => endDrag(event, true)}
      onLostPointerCapture={event => endDrag(event, true)}>
      <div className="project-orbit-fallback" hidden={live}>
        <PdfLink project={project} className="project-orbit-cover"><CoverImage project={project} /></PdfLink>
      </div>
      <canvas ref={canvas} aria-hidden="true" />
      {live && <span className="project-orbit-hint">{rail ? '드래그해서 작품 사이 이동' : '드래그해서 표지 돌리기'}</span>}
      {refined && <div className="project-orbit-arrows" role="group" aria-label="작품 이동"
        onPointerDown={event => event.stopPropagation()}>
        <button type="button" aria-label="이전 작품" disabled={rail && active === 0}
          onClick={() => choose(active - 1)}><ProjectArrow direction="previous" /></button>
        <button type="button" aria-label="다음 작품" disabled={rail && active === projects.length - 1}
          onClick={() => choose(active + 1)}><ProjectArrow direction="next" /></button>
      </div>}
    </div>
    <div className="project-orbit-details">
      <div><h3 lang="en">{project.title}</h3><p>{project.description}</p></div>
      <PdfLink project={project} />
    </div>
    <div className="project-orbit-choices" role="group" aria-label="앞으로 가져올 작품">
      {projects.map((item, index) => (
        <button type="button" key={item.pdf} lang="en" aria-pressed={active === index}
          onClick={() => choose(index)}>{item.title}</button>
      ))}
    </div>
  </div>;
}

export function ProjectSeam() {
  const [split, setSplit] = useState(50);
  const [pair, setPair] = useState([0, projects.length - 1]);
  const shiftFromPointer = (event: PointerEvent<HTMLSpanElement>) => {
    const frame = event.currentTarget.parentElement!.getBoundingClientRect();
    const position = Math.round((event.clientX - frame.left) * 100 / frame.width);
    setSplit(Math.min(76, Math.max(24, position)));
  };
  const change = (side: number, index: number) => {
    setPair(current => {
      const next = [...current];
      const other = 1 - side;
      if (current[other] === index) next[other] = current[side];
      next[side] = index;
      return next;
    });
  };

  return <div className="project-seam">
    <div className="project-seam-view" style={{ '--project-split': `${split}%` } as CSSProperties}>
      <PdfLink project={projects[pair[0]]} className="project-seam-left"><CoverImage project={projects[pair[0]]} /></PdfLink>
      <PdfLink project={projects[pair[1]]} className="project-seam-right"><CoverImage project={projects[pair[1]]} /></PdfLink>
      <span className="project-seam-grip" aria-hidden="true"
        onPointerDown={event => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          shiftFromPointer(event);
        }}
        onPointerMove={event => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) shiftFromPointer(event);
        }}>
        <ProjectArrow direction="previous" /><ProjectArrow direction="next" />
      </span>
    </div>
    <label className="project-seam-slider">
      <span>표지 경계 밀기</span>
      <input type="range" min="24" max="76" value={split}
        onChange={event => setSplit(event.currentTarget.valueAsNumber)} />
    </label>
    <div className="project-seam-captions">
      {pair.map((index, side) => {
        const project = projects[index];
        return <div key={side}>
          <label>
            <span>{side === 0 ? '왼쪽 작품' : '오른쪽 작품'}</span>
            <select value={index} onChange={event => change(side, Number(event.currentTarget.value))}>
              {projects.map((item, option) => <option key={item.pdf} value={option}>{item.title}</option>)}
            </select>
          </label>
          <p>{project.description}</p>
          <PdfLink project={project} />
        </div>;
      })}
    </div>
  </div>;
}

export function ProjectTrail({ layout, coverMotion, items = projects, previewBesideRow }: {
  layout: TrailProjectLayout;
  coverMotion?: TrailMotion;
  items?: typeof projects;
  previewBesideRow?: boolean;
}) {
  const rowVariant = useContext(ProjectRowVariantContext);
  const [state, setState] = useState<{ active: number; previous: number | null }>({ active: 0, previous: null });
  const preview = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const selected = items[state.active];
  const film = layout === 'trail-film';
  const before = items[(state.active - 1 + items.length) % items.length];
  const after = items[(state.active + 1) % items.length];
  const move = state.previous === null || state.active >= state.previous ? 1 : -1;
  const selection = state.active / Math.max(1, items.length - 1);

  useLayoutEffect(() => {
    const panel = preview.current;
    const rows = Array.from(list.current?.children ?? []);
    const activeRow = rows[state.active];
    if (!previewBesideRow || !panel || !activeRow) return;

    const center = (row: Element) => {
      const bounds = row.getBoundingClientRect();
      return bounds.top + bounds.height / 2;
    };
    const positionPreview = () => {
      const start = center(rows[0]);
      const distance = center(rows[rows.length - 1]) - start;
      const position = distance > 0 ? (center(activeRow) - start) / distance : 0;
      panel.style.setProperty('--trail-row-position', `${position * 100}%`);
    };

    positionPreview();
    const resize = new ResizeObserver(positionPreview);
    rows.forEach(row => resize.observe(row));
    return () => resize.disconnect();
  }, [previewBesideRow, state.active]);

  useLayoutEffect(() => {
    if (coverMotion !== 'expand' || state.previous === null || window.matchMedia(reduceMotion).matches) return;
    const image = preview.current?.querySelector<HTMLImageElement>('.project-trail-current');
    const thumbnail = list.current?.children[state.active]?.querySelector('button img');
    if (!image || !thumbnail) return;
    const target = image.getBoundingClientRect();
    const source = thumbnail.getBoundingClientRect();
    if (!target.width || !source.width) return;
    const visible = target.bottom > 0 && target.top < innerHeight && source.bottom > 0 && source.top < innerHeight;
    const animation = image.animate(visible ? [
      { transform: `translate(${source.left - target.left}px, ${source.top - target.top}px) scale(${source.width / target.width}, ${source.height / target.height})` },
      { transform: 'none' },
    ] : [{ opacity: .18 }, { opacity: 1 }], {
      duration: visible ? 560 : 240,
      easing: 'cubic-bezier(.2, .75, .22, 1)',
    });
    return () => animation.cancel();
  }, [coverMotion, state.active, state.previous]);

  const show = (index: number) => setState(current => index === current.active ? current : {
    active: index,
    previous: current.active,
  });

  return <div className="project-trail" data-long-list={items.length >= 5 || undefined}
    data-preview-beside-row={previewBesideRow || undefined} style={{
    '--trail-seat': `${selection * 114}px`,
    '--trail-aperture-y': `${24 + selection * 52}%`,
    '--trail-direction': move,
  } as CSSProperties}>
    <div className="project-trail-preview" ref={preview}>
      <div className="project-trail-frame">
        {film && <CoverImage project={before} className="project-film-edge project-film-before" />}
        <PdfLink project={selected} className="project-trail-visual">
          {state.previous !== null && <CoverImage key={`trace-${state.active}`}
            project={items[state.previous]} className="project-trail-ghost" />}
          <CoverImage key={selected.pdf} project={selected} className="project-trail-current" />
        </PdfLink>
        {film && <CoverImage project={after} className="project-film-edge project-film-after" />}
      </div>
      <div className="project-trail-label">
        {rowVariant
          ? <div><p lang="en">{selected.title}</p><span className="project-trail-label-meta">{metaOf(selected)}</span></div>
          : <p lang="en">{selected.title}</p>}
        <PdfLink project={selected} />
      </div>
    </div>
    <ul ref={list} className="project-trail-list" aria-label="프로젝트 목록"
      onPointerMove={previewBesideRow ? undefined : event => {
        if (event.pointerType !== 'mouse' || window.matchMedia(reduceMotion).matches) return;
        const row = event.currentTarget.getBoundingClientRect();
        const delta = (event.clientY - row.top) / row.height - .5;
        preview.current?.style.setProperty('--trail-shift', `${delta * 40}px`);
      }}
      onPointerLeave={previewBesideRow ? undefined : () => preview.current?.style.removeProperty('--trail-shift')}>
      {items.map((project, index) => (
        <li key={project.pdf} data-active={state.active === index}
          onFocus={() => show(index)} onPointerEnter={event => { if (event.pointerType === 'mouse') show(index); }}>
          <PdfLink project={project} className="project-trail-row">
            <div>
              <h3 lang="en">{project.title}</h3><p>{rowVariant ? project.summary : project.description}</p>
              {metaOf(project) && <p className="project-trail-meta">{metaOf(project)}</p>}
            </div>
            {rowVariant ? <i className="project-trail-cue" aria-hidden="true"><ProjectArrow direction="next" /></i> : <span>프로젝트 보기</span>}
          </PdfLink>
          <button type="button" aria-label={`${project.title} 표지 미리보기`}
            aria-pressed={state.active === index} onClick={() => show(index)}>
            <CoverImage project={project} />
          </button>
        </li>
      ))}
    </ul>
  </div>;
}
