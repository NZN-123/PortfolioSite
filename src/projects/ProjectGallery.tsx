import type { ReactNode, RefObject } from 'react';
import { projects } from './projects';
import { PdfLink } from './ProjectStudyMedia';
import type { ProjectStudyLayout } from './projectStudies';
import { ProjectStudyContent } from './ProjectStudyContent';
import { TrailCloudBackdrop } from './TrailCloudBackdrop';
import type { TrailFollowOptions } from './trailFollowOptions';
import './gallery.css';
import './trail-follow-variants.css';

export function ProjectGallery({ galleryRef, introHref = '/#intro', introLabel = '인트로 보기', layout, trailOptions, comparisonHref, headingLevel, cloudActive = true, aboutHref, aboutAbove = false, controls, content }: {
  galleryRef?: RefObject<HTMLElement | null>;
  introHref?: string;
  introLabel?: string;
  layout?: ProjectStudyLayout;
  trailOptions?: TrailFollowOptions;
  comparisonHref?: string;
  headingLevel?: 'h1' | 'h2';
  cloudActive?: boolean;
  aboutHref?: string;
  aboutAbove?: boolean;
  controls?: ReactNode;
  content?: ReactNode;
}) {
  const Heading = headingLevel ?? (galleryRef ? 'h2' : 'h1');
  return <section ref={galleryRef} className="project-gallery" aria-labelledby="projects-title" data-project-layout={layout}
    data-trail-background={trailOptions?.background} data-trail-motion={trailOptions?.motion}
    data-trail-transition={trailOptions?.backgroundTransition}>
    {trailOptions?.background === 'cloud' && <TrailCloudBackdrop active={cloudActive} />}
    <div className="gallery-inner">
      <div className="gallery-heading">
        <Heading id="projects-title" tabIndex={-1}>프로젝트</Heading>
        <div className="gallery-heading-links">
          {comparisonHref && <a className="gallery-intro-link" href={comparisonHref}>배경·인터랙션 비교</a>}
          <a className="gallery-intro-link" href={introHref}><span aria-hidden="true">↑</span> {introLabel}</a>
          {aboutHref && <a className="gallery-intro-link" href={aboutHref}>소개 보기 <span aria-hidden="true">{aboutAbove ? '↑' : '↓'}</span></a>}
        </div>
      </div>
      {controls}
      {content ?? (layout ? <ProjectStudyContent layout={layout} trailMotion={trailOptions?.motion} trailItems={trailOptions?.items}
        previewBesideRow={trailOptions?.previewBesideRow} /> : <ul className="gallery-grid">
        {projects.map(project => (
          <li key={project.pdf}>
            <PdfLink className="project-card" project={project}>
              <div className="project-cover"><img src={project.thumbnail} alt="" width="1200" height="675" /></div>
              <div className="card-heading">
                <h3 lang="en">{project.title}</h3>
                <span className="card-link">PDF 보기 <span aria-hidden="true">↗</span></span>
              </div>
              <p>{project.description}</p>
            </PdfLink>
          </li>
        ))}
      </ul>)}
    </div>
  </section>;
}
