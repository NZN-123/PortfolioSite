import { createContext, lazy, Suspense, useContext, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { StudyProjectData } from './ProjectStudyMedia';
import { projects as defaultProjects } from './projects';
import { projectSlug } from './PdfPages';

const ProjectReaderDialog = lazy(() => import('./ProjectReaderDialog'));

type Reading = { project: StudyProjectData; opener: HTMLElement | null };
const ReaderContext = createContext<((reading: Reading) => void) | null>(null);

export function useOpenProject() {
  const open = useContext(ReaderContext);
  if (!open) throw new Error('ProjectReaderProvider is required');
  return open;
}

export function ProjectReaderProvider({ children, projects = defaultProjects }: {
  children: ReactNode;
  projects?: readonly StudyProjectData[];
}) {
  const [reading, setReading] = useState<Reading | null>(null);
  useLayoutEffect(() => {
    const sync = () => {
      const slug = new URLSearchParams(location.search).get('project');
      const match = (item: StudyProjectData) => projectSlug(item.slug ?? item.pdf) === slug;
      const project = slug && (projects.find(match) ?? defaultProjects.find(match));
      setReading(current => {
        if (!project) return null;
        if (current && (current.project === project || (current.opener && match(current.project)))) return current;
        return { project, opener: null };
      });
    };
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, [projects]);

  const previousReading = useRef<Reading | null>(null);
  useLayoutEffect(() => {
    const previous = previousReading.current;
    previousReading.current = reading;
    if (reading || !previous || previous.opener?.isConnected) return;

    const slug = projectSlug(previous.project.slug ?? previous.project.pdf);
    const title = document.getElementById('projects-title');
    const links = title?.closest('section')?.querySelectorAll<HTMLAnchorElement>('a[aria-haspopup="dialog"]');
    const matches = Array.from(links ?? []).filter(link => new URL(link.href).searchParams.get('project') === slug);
    const target = matches.find(link => link.classList.contains('project-trail-row')) ?? matches[0] ?? title;
    target?.scrollIntoView({ block: 'center', behavior: 'instant' });
    target?.focus({ preventScroll: true });
  }, [reading]);

  function open(next: Reading) {
    const slug = projectSlug(next.project.slug ?? next.project.pdf);
    const url = new URL(location.href);
    if (slug && url.searchParams.get('project') !== slug) {
      url.searchParams.set('project', slug);
      history.pushState(history.state, '', url);
    }
    setReading(next);
  }
  function dismiss() {
    const url = new URL(location.href);
    url.searchParams.delete('project');
    history.replaceState(history.state, '', url);
    setReading(null);
  }
  return <ReaderContext.Provider value={open}>
    {children}
    {reading && createPortal(
      <Suspense fallback={null}>
        <ProjectReaderDialog key={reading.project.slug ?? reading.project.pdf} {...reading} dismiss={dismiss} />
      </Suspense>,
      document.body,
    )}
  </ReaderContext.Provider>;
}
