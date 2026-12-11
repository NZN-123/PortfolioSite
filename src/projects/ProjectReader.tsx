import { createContext, useContext, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { StudyProjectData } from './ProjectStudyMedia';
import { PdfPages, usePdfPages } from './PdfPages';
import { PdfPagePreviews } from './PdfPagePreviews';
import './project-reader.css';

type Reading = { project: StudyProjectData; opener: HTMLElement };
const ReaderContext = createContext<((reading: Reading) => void) | null>(null);

export function useOpenProject() {
  const open = useContext(ReaderContext);
  if (!open) throw new Error('ProjectReaderProvider is required');
  return open;
}

export function ProjectReaderProvider({ children }: { children: ReactNode }) {
  const [reading, setReading] = useState<Reading | null>(null);
  return <ReaderContext.Provider value={setReading}>
    {children}
    {reading && createPortal(<Reader key={reading.project.pdf} {...reading} dismiss={() => setReading(null)} />, document.body)}
  </ReaderContext.Provider>;
}

function Reader({ project, opener, dismiss }: Reading & { dismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const scrollArea = useRef<HTMLDivElement>(null);
  const backdropPress = useRef<{ x: number; y: number } | null>(null);
  const [showPreviews, setShowPreviews] = useState(false);
  const { pages, failed } = usePdfPages(project.pdf);
  useLayoutEffect(() => {
    const element = dialog.current!;
    const { scrollX, scrollY } = window;
    element.showModal();
    scrollArea.current?.focus({ preventScroll: true });
    return () => {
      element.close();
      if (opener.isConnected) opener.focus({ preventScroll: true });
      window.scrollTo({ left: scrollX, top: scrollY, behavior: 'instant' });
    };
  }, [opener]);

  function isBackdrop(target: EventTarget) {
    return target === dialog.current || target === scrollArea.current;
  }

  return <dialog ref={dialog} className="project-reader" aria-label={`${project.title} 포트폴리오`}
    onPointerDown={event => {
      backdropPress.current = event.isPrimary && event.button === 0 && isBackdrop(event.target)
        ? { x: event.clientX, y: event.clientY }
        : null;
    }}
    onPointerCancel={() => { backdropPress.current = null; }}
    onClick={event => {
      const start = backdropPress.current;
      backdropPress.current = null;
      if (start && isBackdrop(event.target) && Math.hypot(event.clientX - start.x, event.clientY - start.y) < 8) dismiss();
    }}
    onCancel={event => { event.preventDefault(); dismiss(); }}>
    <div className="reader-scroll" ref={scrollArea} tabIndex={0} role="region" aria-label={`${project.title} 작품 본문`}>
      <div className="reader-art"><PdfPages pages={pages} failed={failed} title={project.title} /></div>
    </div>
    {pages.length > 1 && <>
      <button type="button" className="reader-preview-toggle" aria-label="페이지 미리보기"
        aria-expanded={showPreviews} aria-controls="reader-page-previews" onClick={() => setShowPreviews(open => !open)}>
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M14 4v16m3-11h2m-2 3h2m-2 3h2" strokeLinecap="round" />
        </svg>
      </button>
      <PdfPagePreviews pages={pages} scrollArea={scrollArea} open={showPreviews} />
    </>}
    <button type="button" className="reader-close" aria-label="작품 닫기" onClick={dismiss}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
        <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/>
      </svg>
    </button>
  </dialog>;
}
