import { useRef, useState } from 'react';
import { IntroExperience } from '../intro/IntroExperience';
import { ProjectGallery } from '../projects/ProjectGallery';
import { projects } from '../projects/projects';
import { PdfLink as ProjectPdfLink } from '../projects/ProjectStudyMedia';
import {
  orbitRefinements, projectInteractionPath, projectInteractionStudies, projectLayoutStudies,
  projectRefinementPath, projectRefinementStudies, projectStudies, projectStudiesPath, trailRefinements,
} from '../projects/projectStudies';
import type { ProjectStudyLayout } from '../projects/projectStudies';
import { readTrailFollow, trailFollowComparisonPath, trailFollowQuery } from '../projects/trailFollowOptions';
import type { TrailFollowOptions } from '../projects/trailFollowOptions';
import { aboutStudyPath, cloudMotionAssets, cloudMotionPath, cloudMotionStudies, exhibitionStudies, handAssetsPath, handBackdrops, handStudiesPath, handStudyOpenings, introStudies, latestHandBackdrops, minimalStudyPath, profileStudyPath, studiesPath } from './studies';
import type { ExhibitionStudy, HandBackdrop } from './studies';
import { MinimalPortfolioStudy } from './MinimalPortfolioStudy';
import { TrailFollowComparison } from './TrailFollowComparison';
import FinalPortfolio, { PortfolioAboutStudy } from './PortfolioAboutStudy';
import './visual-studies.css';

type Project = (typeof projects)[number];
const typeWindowRefinementHref = `${handStudiesPath}cloud-pass?opening=type-window&cloud=ripple-photo&projects=trail-follow&background=cloud&motion=aperture&refine=type-window`;

function Arrow({ back = false }: { back?: boolean }) {
  return <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
    <path d={back ? 'M13 8H3m4-4L3 8l4 4' : 'M4 12 12 4M5 4h7v7'}
      stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

function BackLink({ href = studiesPath, label = '시안 비교' }: { href?: string; label?: string } = {}) {
  return <a className="studies-back" href={href}><Arrow back />{label}</a>;
}

function PdfLink({ project }: { project: Project }) {
  return (
    <ProjectPdfLink className="study-pdf-link" project={project}>
      PDF 보기 <Arrow />
    </ProjectPdfLink>
  );
}

function Cover({ project, className = '' }: { project: Project; className?: string }) {
  return <img className={`exhibition-cover ${className}`} src={project.thumbnail} width="1200" height="675" alt="" />;
}

function ProjectCaption({ project }: { project: Project }) {
  return <div className="exhibition-caption">
    <h2 lang="en">{project.title}</h2>
    <p>{project.description}</p>
    <PdfLink project={project} />
  </div>;
}

function WallStudy() {
  const [selected, setSelected] = useState(projects[0]);
  const details = useRef<HTMLDialogElement>(null);
  return <>
    <div className="wall-surface" aria-hidden="true"><div /></div>
    <div className="wall-content">
      <h1 lang="en">Selected work</h1>
      <div className="wall-works">
        {projects.map(project => (
          <article key={project.pdf} className="wall-work">
            <button className="wall-frame" type="button" aria-label={`${project.title} 표지 확대`}
              onClick={() => { setSelected(project); details.current?.showModal(); }}>
              <Cover project={project} />
            </button>
            <ProjectCaption project={project} />
          </article>
        ))}
      </div>
    </div>
    <dialog className="wall-detail" ref={details} aria-label={`${selected.title} 표지`}>
      <form method="dialog"><button type="submit" autoFocus>닫기</button></form>
      <Cover project={selected} />
      <ProjectCaption project={selected} />
    </dialog>
  </>;
}

function FocusStudy() {
  const [selected, setSelected] = useState(0);
  const featured = projects[selected];
  return (
    <div className="focus-content">
      <div className="focus-nav">
        <h1 lang="en">Selected<br />{' '}work</h1>
        <div className="focus-selector" role="group" aria-label="표지를 볼 프로젝트">
          {projects.map((project, index) => (
            <button type="button" key={project.pdf} aria-pressed={index === selected}
              onClick={() => setSelected(index)}>
              <span lang="en">{project.title}</span><Arrow />
            </button>
          ))}
        </div>
      </div>
      <article className="focus-feature" key={featured.pdf}>
        <Cover project={featured} />
        <ProjectCaption project={featured} />
      </article>
    </div>
  );
}

function IndexStudy() {
  return (
    <div className="index-content">
      <h1 lang="en">Work index</h1>
      <div className="index-works">
        {projects.map(project => (
          <article className="index-work" key={project.pdf}>
            <h2 lang="en">{project.title}</h2>
            <Cover project={project} />
            <div className="index-description"><p>{project.description}</p><PdfLink project={project} /></div>
          </article>
        ))}
      </div>
    </div>
  );
}

function ExhibitionPreview({ study }: { study: ExhibitionStudy }) {
  return <main className={`exhibition-preview exhibition-${study.id}`}>
    <BackLink />
    {study.id === 'wall' ? <WallStudy /> : study.id === 'focus' ? <FocusStudy /> : <IndexStudy />}
  </main>;
}

function Comparison() {
  return (
    <main className="studies-comparison">
      <header className="studies-header">
        <h1>포트폴리오 시안</h1>
        <a href="/#intro">현재 포트폴리오 <Arrow /></a>
      </header>
      <div className="study-round-links">
        <a className="study-next-round" href={typeWindowRefinementHref}>활자 창 발전 시안 <Arrow /></a>
        <a className="study-next-round" href={aboutStudyPath}>소개 배치 시안 <Arrow /></a>
        <a className="study-next-round" href={profileStudyPath}>확정 조합 보기 <Arrow /></a>
        <a className="study-next-round" href={`${profileStudyPath}?compare=1`}>소개·경험 시안 <Arrow /></a>
        <a className="study-next-round" href={minimalStudyPath}>미니멀 포트폴리오 <Arrow /></a>
        <a className="study-next-round" href={handStudiesPath}>새 손 장면 배경 비교 <Arrow /></a>
        <a className="study-next-round" href={projectStudiesPath}>프로젝트 페이지 새 시안 <Arrow /></a>
      </div>
      {([
        { id: 'intro', title: '인트로', items: introStudies },
        { id: 'exhibition', title: '작품 전시', items: exhibitionStudies },
      ] as const).map(group => (
        <section className="studies-group" aria-labelledby={`study-group-${group.id}`} key={group.id}>
          <h2 id={`study-group-${group.id}`}>{group.title}</h2>
          <ul>
            {group.items.map(item => (
              <li key={item.id}>
                <a className="study-option" href={`${studiesPath}${group.id}/${item.id}`}>
                  <img src={`/assets/visual-studies/${item.id}.webp`} width="864" height="540" alt="" />
                  <h3>{item.title}<Arrow /></h3>
                  <p>{item.description}</p>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}

function BackdropGroup({ title, items, selectedOpening }: {
  title: string;
  items: readonly HandBackdrop[];
  selectedOpening: string;
}) {
  return (
    <section className="studies-group hand-studies-group" aria-label={title}>
      <h2>{title}</h2>
      <ul>
        {items.map(option => (
          <li key={option.id}>
            <a className="study-option" href={`${handStudiesPath}${option.id}${selectedOpening}`}>
              <img src={option.preview ?? `${handAssetsPath}${option.id}-contact.webp`} width="1200" height="750" alt="" />
              <h3>{option.title}<Arrow /></h3>
              <p>{option.description}</p>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CloudMotionComparison({ openingQuery }: { openingQuery: string }) {
  const preview = `${handStudiesPath}cloud-pass${openingQuery}`;
  return (
    <main className="studies-comparison">
      <header className="studies-header">
        <h1>구름 연출 비교</h1>
        <a href={`${handStudiesPath}${openingQuery}`}><Arrow back />배경 비교</a>
      </header>
      <div className="study-round-links">
        <a className="study-next-round" href={preview}>기존 구름 효과 보기 <Arrow /></a>
        <a className="study-next-round" href={projectStudiesPath}>프로젝트 페이지 시안 <Arrow /></a>
      </div>
      <section className="studies-group cloud-motion-group" aria-label="구름 시안">
        <ul>
          {cloudMotionStudies.map(option => (
            <li key={option.id}>
              <a className="study-option" href={`${preview}&cloud=${option.id}`}>
                <img src={`${cloudMotionAssets}${option.id}-preview.webp`} width="864" height="540" alt="" />
                <h3>{option.title}<Arrow /></h3>
                <p>{option.description}</p>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function projectIntroHref(id: ProjectStudyLayout, trailOptions?: TrailFollowOptions) {
  const base = `${handStudiesPath}cloud-pass?opening=type-window&cloud=ripple-photo&projects=${id}`;
  return trailOptions ? `${base}&${trailFollowQuery(trailOptions)}` : base;
}

function projectComparisonPath(layout: ProjectStudyLayout) {
  if (projectRefinementStudies.some(study => study.id === layout)) return projectRefinementPath;
  return projectInteractionStudies.some(study => study.id === layout) ? projectInteractionPath : projectStudiesPath;
}

function ProjectLayoutStudies({ id }: { id?: string }) {
  const option = projectStudies.find(study => study.id === id);
  if (option) return <main>
    <BackLink href={projectComparisonPath(option.id)} label="프로젝트 시안" />
    <ProjectGallery layout={option.id} introHref={projectIntroHref(option.id)} introLabel="인트로부터 보기"
      comparisonHref={option.id === 'trail-follow' ? trailFollowComparisonPath : undefined} />
  </main>;

  const interactions = id === 'interaction';
  const refinements = id === 'refinements';
  const groups = refinements ? [
    { title: '스치는 표지', choices: trailRefinements },
    { title: '떠 있는 표지', choices: orbitRefinements },
  ] : [{ title: '프로젝트 화면 비교', choices: interactions ? projectInteractionStudies : projectLayoutStudies }];
  return <main className="studies-comparison">
    <header className="studies-header">
      <h1>{refinements ? '프로젝트 발전 시안' : interactions ? '프로젝트 인터랙션 시안' : '프로젝트 페이지 시안'}</h1>
      <a href={studiesPath}><Arrow back />전체 시안</a>
    </header>
    <div className="study-round-links">
      <a className="study-next-round" href={interactions ? projectStudiesPath : projectInteractionPath}>
        {interactions ? '배치 시안 보기' : '인터랙션 시안 보기'} <Arrow />
      </a>
      {interactions && <a className="study-next-round" href={projectRefinementPath}>스치는 표지·떠 있는 표지 발전 시안 <Arrow /></a>}
    </div>
    {groups.map(({ title, choices }) => <section className="studies-group" key={title} aria-label={title}>
      {refinements && <h2>{title}</h2>}
      <ul>
        {choices.map(study => <li key={study.id} className="project-study-option">
          <a className="study-option" href={`${projectStudiesPath}${study.id}`}>
            <img src={`/assets/visual-studies/project-layouts/${study.id}.webp`} width="864" height="540" alt="" />
            <h3>{study.title}<Arrow /></h3>
            <p>{study.description}</p>
          </a>
          <a className="study-next-round" href={projectIntroHref(study.id)}
            aria-label={`${study.title} 시안을 인트로부터 보기`}>인트로부터 보기 <Arrow /></a>
          {study.id === 'trail-follow' && <a className="study-next-round" href={trailFollowComparisonPath}>배경·인터랙션 비교 <Arrow /></a>}
        </li>)}
      </ul>
    </section>)}
  </main>;
}

function HandBackdropStudies({ id }: { id?: string }) {
  const params = new URLSearchParams(window.location.search);
  const requestedOpening = params.get('opening');
  const opening = handStudyOpenings.find(option => option.id === requestedOpening) ?? handStudyOpenings[0];
  const backdrop = latestHandBackdrops.find(option => option.id === id) ?? handBackdrops.find(option => option.id === id);
  const selectedOpening = `?opening=${opening.id}`;
  const cloudOverlay = id === 'cloud-pass' ? cloudMotionStudies.find(option => option.id === params.get('cloud'))?.id : undefined;
  const refinedTypeWindow = opening.id === 'type-window' && cloudOverlay === 'ripple-photo' && params.get('refine') === 'type-window';
  const projectLayout = cloudOverlay === 'ripple-photo' ? projectStudies.find(option => option.id === params.get('projects'))?.id : undefined;
  const trailOptions = projectLayout === 'trail-follow' && (params.has('background') || params.has('motion')) ? readTrailFollow(params) : undefined;
  const projectBack = trailOptions ? `${trailFollowComparisonPath}?${trailFollowQuery(trailOptions)}` : projectLayout ? projectComparisonPath(projectLayout) : undefined;
  if (id === 'cloud-motion') return <CloudMotionComparison openingQuery={selectedOpening} />;
  if (backdrop) {
    return <div className="study-intro-preview" data-refined-opening={refinedTypeWindow ? '' : undefined}>
      <BackLink href={refinedTypeWindow ? studiesPath : projectBack ?? `${cloudOverlay ? cloudMotionPath : handStudiesPath}${selectedOpening}`}
        label={refinedTypeWindow ? '전체 시안' : projectLayout ? '프로젝트 시안' : cloudOverlay ? '구름 비교' : '배경 비교'} />
      <IntroExperience study={opening} handBackdrop={backdrop} cloudOverlay={cloudOverlay} projectLayout={projectLayout}
        trailOptions={trailOptions} refinedTypeWindow={refinedTypeWindow} />
    </div>;
  }

  return (
    <main className="studies-comparison">
      <header className="studies-header">
        <h1>손 장면 배경</h1>
        <a href={studiesPath}><Arrow back />전체 시안</a>
      </header>
      <nav className="hand-opening-options" aria-label="첫 화면 선택">
        <span>첫 화면</span>
        {handStudyOpenings.map(option => (
          <a key={option.id} href={`${handStudiesPath}?opening=${option.id}`}
            aria-current={option.id === opening.id ? 'page' : undefined}>{option.title}</a>
        ))}
      </nav>
      <a className="study-next-round" href={`${cloudMotionPath}${selectedOpening}`}>구름 연출 시안 비교 <Arrow /></a>
      <BackdropGroup title="도시와 구름" items={latestHandBackdrops} selectedOpening={selectedOpening} />
      <BackdropGroup title="이전 배경" items={handBackdrops} selectedOpening={selectedOpening} />
    </main>
  );
}

export default function VisualStudies({ path }: { path: string }) {
  const [, , group, id] = path.split('/');
  if (path === trailFollowComparisonPath) return <TrailFollowComparison introHref={options => projectIntroHref('trail-follow', options)} />;
  if (group === 'about' && (!id || id === 'resume')) {
    const params = new URLSearchParams(window.location.search);
    if (id === 'resume' && params.get('compare') !== '1') return <FinalPortfolio />;
    const profileFirst = id === 'resume' && params.get('order') === 'about';
    const cloudAbove = profileFirst && params.get('cloudPosition') === 'about';
    return <div className="study-intro-preview study-about-preview" data-refined-opening="" data-profile-first={profileFirst ? '' : undefined}>
      <BackLink label="전체 시안" />
      <PortfolioAboutStudy detailed={id === 'resume'} profileFirst={profileFirst} cloudAbove={cloudAbove} />
    </div>;
  }
  if (group === 'minimal') return <MinimalPortfolioStudy />;
  if (group === 'hands') return <HandBackdropStudies id={id} />;
  if (group === 'projects') return <ProjectLayoutStudies id={id} />;
  const intro = group === 'intro' && introStudies.find(study => study.id === id);
  if (intro) return <div className="study-intro-preview"><BackLink /><IntroExperience study={intro} /></div>;
  const exhibition = group === 'exhibition' && exhibitionStudies.find(study => study.id === id);
  return exhibition ? <ExhibitionPreview study={exhibition} /> : <Comparison />;
}
