import { useLayoutEffect, useRef, useState } from 'react';
import type { StudyProjectData } from './ProjectStudyMedia';
import { PdfPages, usePdfPages } from './PdfPages';
import { PdfPagePreviews } from './PdfPagePreviews';
import './project-reader.css';

export type ReaderProps = {
  project: StudyProjectData;
  opener: HTMLElement | null;
  dismiss: () => void;
};

export default function ProjectReaderDialog({ project, opener, dismiss }: ReaderProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const scrollArea = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const backdropPress = useRef<{ x: number; y: number } | null>(null);
  const [showPreviews, setShowPreviews] = useState(() => window.matchMedia('(min-width: 851px)').matches);
  const [zoomed, setZoomed] = useState(false);
  const zoomAnchor = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const { pages, failed } = usePdfPages(project.slug ?? project.pdf);
  const meta = [project.period, project.role].filter(Boolean).join(' · ');
  const summary = project.summary ?? project.description;

  useLayoutEffect(() => {
    const element = dialog.current!;
    const { scrollX, scrollY } = window;
    element.showModal();
    scrollArea.current?.focus({ preventScroll: true });
    return () => {
      element.close();
      if (!opener?.isConnected) return;
      opener.focus({ preventScroll: true });
      window.scrollTo({ left: scrollX, top: scrollY, behavior: 'instant' });
    };
  }, [opener]);

  useLayoutEffect(() => {
    const host = stage.current!;
    const sync = () => setExpanded(document.fullscreenElement === host);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  // Store the tapped document point in page-width units so it stays under the finger.
  function toggleZoom(clientX?: number, clientY?: number) {
    const scroller = scrollArea.current!;
    const bounds = scroller.getBoundingClientRect();
    const art = scroller.querySelector<HTMLElement>('.reader-art')!.getBoundingClientRect();
    const x = clientX ?? bounds.left + scroller.clientWidth / 2;
    const y = clientY ?? bounds.top + scroller.clientHeight / 2;
    zoomAnchor.current = { x, y, left: (x - art.left) / art.width, top: (y - art.top) / art.width };
    setZoomed(value => !value);
  }

  useLayoutEffect(() => {
    const scroller = scrollArea.current!;
    const art = scroller.querySelector<HTMLElement>('.reader-art')!;
    const anchor = zoomAnchor.current;
    if (anchor) {
      const bounds = art.getBoundingClientRect();
      scroller.scrollLeft += bounds.left + anchor.left * bounds.width - anchor.x;
      scroller.scrollTop += bounds.top + anchor.top * bounds.width - anchor.y;
      zoomAnchor.current = null;
    }

    // Preserve the reading position on rotation, fullscreen and rail changes.
    let width = art.clientWidth;
    let position = (scroller.scrollTop - art.offsetTop) / width;
    function remember() {
      if (width && width === art.clientWidth) position = (scroller.scrollTop - art.offsetTop) / width;
    }
    const resize = new ResizeObserver(() => {
      if (!art.clientWidth || width === art.clientWidth) return;
      width = art.clientWidth;
      scroller.scrollTop = position * width + art.offsetTop;
    });
    resize.observe(art);
    scroller.addEventListener('scroll', remember, { passive: true });
    return () => {
      resize.disconnect();
      scroller.removeEventListener('scroll', remember);
    };
  }, [zoomed]);

  async function toggleScreen() {
    const host = stage.current!;
    if (expanded) {
      if (document.fullscreenElement === host) await document.exitFullscreen();
      else setExpanded(false);
      return;
    }
    setShowPreviews(false);
    // Embedded browsers may only permit a window-filling layout.
    if (document.fullscreenEnabled && host.requestFullscreen) {
      try {
        await host.requestFullscreen();
        return;
      } catch { /* Use the same layout inside the window. */ }
    }
    setExpanded(true);
  }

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
    onCancel={event => { event.preventDefault(); if (expanded) void toggleScreen(); else dismiss(); }}>
    <div className="reader-stage" ref={stage} data-expanded={expanded} data-zoomed={zoomed}
      data-previews={showPreviews && pages.length > 1}>
      <header className="reader-toolbar">
        <strong className="reader-title">{project.title}</strong>
        <button type="button" className="reader-zoom" disabled={!pages.length} aria-pressed={zoomed}
          onClick={() => toggleZoom()}>{zoomed ? '화면 맞춤' : '크게 보기 (100%)'}</button>
        {pages.length > 1 &&
          <button type="button" className="reader-preview-toggle" aria-label="페이지 미리보기"
            aria-expanded={showPreviews} aria-controls="reader-page-previews" onClick={() => setShowPreviews(open => !open)}>
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <path d="M14 4v16m3-11h2m-2 3h2m-2 3h2" strokeLinecap="round" />
            </svg>
          </button>}
        <button type="button" className="reader-fullscreen" onClick={toggleScreen}
          aria-label={expanded ? '전체화면 종료' : '전체화면'} title={expanded ? '전체화면 종료' : '전체화면'}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={expanded ? 'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5' : 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5'} />
          </svg>
        </button>
        <button type="button" className="reader-close" aria-label="작품 닫기" onClick={dismiss}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/>
          </svg>
        </button>
      </header>
      <div className="reader-scroll" ref={scrollArea} tabIndex={0} role="region" aria-label={`${project.title} 작품 본문`}>
        <div className="reader-info">
          <h2>{project.title}</h2>
          {meta && <p className="reader-meta">{meta}</p>}
          {summary && <p>{summary}</p>}
        </div>
        <div className="reader-art" style={zoomed ? { width: pages[0]?.width } : undefined}
          onClick={event => {
            if (event.target instanceof HTMLImageElement) toggleZoom(event.clientX, event.clientY);
          }}>
          <PdfPages pages={pages} failed={failed} title={project.title} zoomed={zoomed} />
        </div>
      </div>
      {pages.length > 1 && <PdfPagePreviews pages={pages} scrollArea={scrollArea} open={showPreviews} />}
    </div>
  </dialog>;
}
