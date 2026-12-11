import type { ReactNode } from 'react';
import type { projects } from './projects';
import { useOpenProject } from './ProjectReader';

export type StudyProjectData = (typeof projects)[number];

export function ProjectArrow({ direction = 'out' }: { direction?: 'out' | 'previous' | 'next' }) {
  const paths = { out: 'M4 12 12 4M5 4h7v7', previous: 'M13 8H3m4-4L3 8l4 4', next: 'M3 8h10m-4-4 4 4-4 4' };
  return <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true">
    <path d={paths[direction]} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

export function PdfLink({ project, className, children }: {
  project: StudyProjectData;
  className?: string;
  children?: ReactNode;
}) {
  const open = useOpenProject();
  return <a className={className ?? 'project-interaction-pdf'} href={project.pdf} aria-haspopup="dialog"
    aria-label={`${project.title} 포트폴리오 PDF 보기`} onClick={event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      open({ project, opener: event.currentTarget });
    }}>
    {children ?? <>PDF 보기 <ProjectArrow /></>}
  </a>;
}

export function CoverImage({ project, className }: { project: StudyProjectData; className?: string }) {
  return <img className={className ?? 'project-study-cover'} src={project.thumbnail} alt="" width="1200" height="675" />;
}
