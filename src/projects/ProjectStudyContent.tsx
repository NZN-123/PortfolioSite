import { useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { projects } from './projects';
import { isOrbitLayout, isTrailLayout } from './projectStudies';
import type { ProjectStudyLayout } from './projectStudies';
import type { TrailMotion } from './trailFollowOptions';
import { CoverImage, PdfLink, ProjectArrow } from './ProjectStudyMedia';
import { ProjectOrbit, ProjectSeam, ProjectTrail } from './ProjectMotionContent';
import './project-studies.css';
import './project-interactions.css';

type Project = (typeof projects)[number];

function StudyProject({ project }: { project: Project }) {
  return <PdfLink className="project-study-card" project={project}>
    <img className="project-study-cover" src={project.thumbnail} alt="" width="1200" height="675" />
    <div className="project-study-caption">
      <h3 lang="en">{project.title}</h3>
      <span className="project-study-pdf">PDF <ProjectArrow /></span>
      <p>{project.description}</p>
    </div>
  </PdfLink>;
}

function CoverStrip() {
  const track = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);

  const turn = (index: number) => {
    const row = track.current;
    const cover = row?.children.item(index) as HTMLElement | null;
    if (!row || !cover) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    row.scrollTo({ left: cover.offsetLeft, behavior: reduced ? 'instant' : 'smooth' });
  };

  return <>
    <div className="project-strip-controls">
      <button type="button" aria-label="이전 작품" aria-controls="project-cover-strip"
        disabled={active === 0} onClick={() => turn(active - 1)}><ProjectArrow direction="previous" /></button>
      <output aria-label="현재 작품 위치">{active + 1} / {projects.length}</output>
      <button type="button" aria-label="다음 작품" aria-controls="project-cover-strip"
        disabled={active === projects.length - 1} onClick={() => turn(active + 1)}><ProjectArrow direction="next" /></button>
    </div>
    <ul id="project-cover-strip" className="project-cover-strip" ref={track} aria-label="프로젝트 표지"
      onScroll={event => {
        const row = event.currentTarget;
        const step = (row.children.item(1) as HTMLElement | null)?.offsetLeft;
        if (step) setActive(Math.max(0, Math.min(projects.length - 1, Math.round(row.scrollLeft / step))));
      }}>
      {projects.map((project, index) => <li key={project.pdf} data-active={active === index}>
        <StudyProject project={project} />
      </li>)}
    </ul>
    <div className="project-strip-index" role="group" aria-label="표지로 이동">
      {projects.map((project, index) => (
        <button type="button" key={project.pdf} aria-current={active === index ? 'true' : undefined}
          onClick={() => turn(index)}>{project.title}</button>
      ))}
    </div>
  </>;
}

function ProjectLens() {
  const [active, setActive] = useState(0);
  const project = projects[active];
  return <div className="project-lens">
    <div className="project-lens-image"
      onPointerMove={event => {
        if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const target = event.currentTarget;
        const bounds = target.getBoundingClientRect();
        target.style.setProperty('--lens-x', `${(event.clientX - bounds.left) * 100 / bounds.width}%`);
        target.style.setProperty('--lens-y', `${(event.clientY - bounds.top) * 100 / bounds.height}%`);
      }}
      onPointerLeave={event => {
        event.currentTarget.style.removeProperty('--lens-x');
        event.currentTarget.style.removeProperty('--lens-y');
      }}>
      <PdfLink project={project} className="project-lens-cover">
        <CoverImage project={project} className="project-lens-muted" />
        <CoverImage project={project} className="project-lens-sharp" />
      </PdfLink>
    </div>
    <div className="project-lens-copy">
      <h3 lang="en">{project.title}</h3>
      <p>{project.description}</p>
      <PdfLink project={project} />
      <ul className="project-lens-select" aria-label="미리 볼 프로젝트">
        {projects.map((item, index) => <li key={item.pdf}>
          <button type="button" aria-pressed={index === active} onClick={() => setActive(index)}>
            <CoverImage project={item} /><span lang="en">{item.title}</span>
          </button>
        </li>)}
      </ul>
    </div>
  </div>;
}

function ProjectDeck() {
  const [active, setActive] = useState(0);
  const choices = useRef<HTMLDivElement>(null);
  const project = projects[active];
  const half = Math.floor(projects.length / 2);

  return <div className="project-deck">
    <ul className="project-deck-cards" aria-label="겹쳐 놓은 프로젝트 표지">
      {projects.map((item, index) => {
        const offset = (index - active + half + projects.length) % projects.length - half;
        return <li key={item.pdf} data-active={index === active}
          style={{ '--deck-offset': offset, '--deck-level': Math.abs(offset) } as CSSProperties}>
          {index === active ? (
            <PdfLink project={item} className="project-deck-cover"><CoverImage project={item} /></PdfLink>
          ) : (
            <button type="button" className="project-deck-cover" aria-label={`${item.title} 표지 꺼내기`}
              onClick={event => {
                setActive(index);
                if (event.detail === 0) choices.current?.querySelectorAll('button').item(index).focus();
              }}><CoverImage project={item} /></button>
          )}
        </li>;
      })}
    </ul>
    <div className="project-deck-details">
      <div>
        <h3 lang="en">{project.title}</h3>
        <p>{project.description}</p>
      </div>
      <PdfLink project={project} />
    </div>
    <div className="project-deck-select" ref={choices} role="group" aria-label="표지 선택">
      {projects.map((item, index) => (
        <button type="button" key={item.pdf} lang="en" aria-pressed={index === active}
          onClick={() => setActive(index)}>{item.title}</button>
      ))}
    </div>
  </div>;
}

function ProjectFolds() {
  const [open, setOpen] = useState<number | null>(0);
  return <ul className="project-folds" aria-label="프로젝트 목차">
    {projects.map((project, index) => {
      const expanded = open === index;
      const panel = `project-fold-${index}`;
      return <li key={project.pdf} data-expanded={expanded}>
        <h3>
          <button type="button" aria-expanded={expanded} aria-controls={panel}
            onClick={() => setOpen(expanded ? null : index)}>
            <CoverImage project={project} />
            <span lang="en">{project.title}</span>
            <span className="project-fold-mark" aria-hidden="true" />
          </button>
        </h3>
        <div className="project-fold-body" id={panel} inert={!expanded}>
          <div className="project-fold-overflow">
            <div className="project-fold-inside">
              <PdfLink project={project} className="project-fold-cover"><CoverImage project={project} /></PdfLink>
              <div>
                <p>{project.description}</p>
                <PdfLink project={project} />
              </div>
            </div>
          </div>
        </div>
      </li>;
    })}
  </ul>;
}

export function ProjectStudyContent({ layout, trailMotion, trailItems, previewBesideRow }: {
  layout: ProjectStudyLayout;
  trailMotion?: TrailMotion;
  trailItems?: Project[];
  previewBesideRow?: boolean;
}) {
  if (isOrbitLayout(layout)) return <ProjectOrbit layout={layout} />;
  if (layout === 'seam') return <ProjectSeam />;
  if (isTrailLayout(layout)) return <ProjectTrail key={trailItems?.length} layout={layout} coverMotion={trailMotion} items={trailItems}
    previewBesideRow={previewBesideRow} />;
  if (layout === 'lens') return <ProjectLens />;
  if (layout === 'deck') return <ProjectDeck />;
  if (layout === 'fold') return <ProjectFolds />;
  if (layout === 'strip') return <CoverStrip />;
  if (layout === 'lead') return <>
    <div className="project-study-lead"><StudyProject project={projects[0]} /></div>
    {projects.length > 1 && <ul className="project-study-related" aria-label="다른 프로젝트">
      {projects.slice(1).map(project => <li key={project.pdf}><StudyProject project={project} /></li>)}
    </ul>}
  </>;
  return <ul className="project-study-spread" aria-label="전체 프로젝트">
    {projects.map(project => <li key={project.pdf}><StudyProject project={project} /></li>)}
  </ul>;
}
