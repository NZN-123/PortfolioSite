import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent, RefObject } from 'react';
import type { ReaderPage } from './PdfPages';

export function PdfPagePreviews({ pages, scrollArea, open }: {
  pages: ReaderPage[];
  scrollArea: RefObject<HTMLDivElement | null>;
  open: boolean;
}) {
  const rail = useRef<HTMLElement>(null);
  const pageElements = useRef<HTMLElement[]>([]);
  const destination = useRef<number | null>(null);
  const drag = useRef<{ id: number; start: number; moved: boolean } | null>(null);
  const ignoreClick = useRef(false);
  const [active, setActive] = useState(0);
  const sizes = pages;
  const stripRatio = sizes.reduce((height, size) => height + size.height / size.width, 0);

  useEffect(() => {
    if (!open) return;
    const content = scrollArea.current;
    if (!content) return;
    destination.current = null;
    const elements = Array.from(content.querySelectorAll<HTMLElement>('.reader-page'));
    pageElements.current = elements;
    let frame = 0;

    function sync() {
      frame = 0;
      if (!content) return;
      const { scrollTop, scrollHeight, clientHeight } = content;
      if (destination.current !== null && Math.abs(scrollTop - destination.current) <= 1) return;
      destination.current = null;
      if (scrollTop > 0 && scrollTop + clientHeight >= scrollHeight - 1) {
        setActive(elements.length - 1);
        return;
      }
      const start = content.getBoundingClientRect().top + parseFloat(getComputedStyle(content).paddingTop) + 2;
      const index = elements.findIndex(page => page.getBoundingClientRect().top > start);
      setActive(index < 0 ? elements.length - 1 : Math.max(0, index - 1));
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(sync);
    }
    sync();
    const resize = new ResizeObserver(() => {
      destination.current = null;
      schedule();
    });
    resize.observe(content);
    if (elements[0]) resize.observe(elements[0]);
    content.addEventListener('scroll', schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      drag.current = null;
      resize.disconnect();
      content.removeEventListener('scroll', schedule);
    };
  }, [open, pages, scrollArea]);

  useEffect(() => {
    if (!open) return;
    const strip = rail.current;
    const button = strip?.children.item(active);
    if (!strip || !button || !strip.clientHeight || drag.current?.moved) return;
    const bounds = strip.getBoundingClientRect();
    const target = button.getBoundingClientRect();
    if (target.top < bounds.top) strip.scrollTop += target.top - bounds.top;
    if (target.bottom > bounds.bottom) strip.scrollTop += target.bottom - bounds.bottom;
  }, [active, open]);

  function goToPage(index: number, portion = 0) {
    const content = scrollArea.current;
    const page = pageElements.current[index];
    if (!content || !page) return;
    const bounds = page.getBoundingClientRect();
    const anchor = content.getBoundingClientRect().top + parseFloat(getComputedStyle(content).paddingTop);
    content.scrollTo({ top: content.scrollTop + bounds.top - anchor + bounds.height * portion, behavior: 'instant' });
    destination.current = content.scrollTop;
    setActive(index);
  }

  function movePointer(event: PointerEvent<HTMLElement>) {
    const gesture = drag.current;
    if (!gesture || gesture.id !== event.pointerId) return;
    const strip = event.currentTarget;
    if (!gesture.moved) {
      if (Math.abs(event.clientY - gesture.start) < 4) return;
      gesture.moved = true;
      ignoreClick.current = true;
      strip.setPointerCapture(event.pointerId);
    }

    const bounds = strip.getBoundingClientRect();
    const y = Math.max(bounds.top, Math.min(bounds.bottom - 1, event.clientY));
    if (y < bounds.top + 12) strip.scrollTop -= 10;
    if (y > bounds.bottom - 12) strip.scrollTop += 10;
    const thumbnails = Array.from(strip.children, button => button.getBoundingClientRect());
    const next = thumbnails.findIndex(thumbnail => y <= thumbnail.bottom + 1);
    const index = next < 0 ? thumbnails.length - 1 : next;
    const thumbnail = thumbnails[index];
    const portion = Math.max(0, Math.min(1, (y - thumbnail.top) / thumbnail.height));
    goToPage(index, portion);
  }

  return <nav id="reader-page-previews" ref={rail} className="reader-page-previews" aria-label="PDF 페이지 미리보기"
    data-open={open}
    style={{ '--reader-preview-ratio': stripRatio, '--reader-preview-gaps': `${(pages.length - 1) * 2}px` } as CSSProperties}
    onPointerDown={event => {
      if (event.button !== 0 || !event.isPrimary || !(event.target as Element).closest('button')) return;
      ignoreClick.current = false;
      drag.current = { id: event.pointerId, start: event.clientY, moved: false };
    }}
    onPointerMove={movePointer}
    onPointerUp={() => { drag.current = null; }}
    onPointerCancel={() => { drag.current = null; }}
    onLostPointerCapture={event => {
      // On touch, moving capture from the button to the strip keeps the drag active.
      if (event.target === event.currentTarget) drag.current = null;
    }}
    onPointerLeave={() => { if (!drag.current?.moved) drag.current = null; }}>
    {sizes.map((size, index) => <button type="button" key={pages[index].pageNumber} className="reader-thumbnail"
      aria-label={`${index + 1}페이지로 이동`} aria-current={active === index ? 'page' : undefined}
      style={{ aspectRatio: `${size.width} / ${size.height}` }}
      onClick={event => {
        if (event.detail > 0 && ignoreClick.current) return;
        goToPage(index);
      }}>
      <img src={size.base + '-216.webp'} alt="" draggable={false} loading="lazy"
        onLoad={event => { event.currentTarget.dataset.ready = 'true'; }} />
      <span aria-hidden="true">{index + 1}</span>
    </button>)}
  </nav>;
}
