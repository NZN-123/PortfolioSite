import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentLoadingTask, PDFPageProxy, RenderTask } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

export function usePdfPages(url: string) {
  const [pages, setPages] = useState<PDFPageProxy[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let disposed = false;
    let task: PDFDocumentLoadingTask | undefined;
    async function load() {
      const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      if (disposed) return;
      GlobalWorkerOptions.workerSrc = workerUrl;
      const assets = new URL(`${import.meta.env.BASE_URL}pdf-resources/`, location.origin).href;
      task = getDocument({
        url,
        cMapUrl: assets + 'cmaps/',
        standardFontDataUrl: assets + 'standard_fonts/',
        wasmUrl: assets + 'wasm/',
        iccUrl: assets + 'iccs/',
      });
      const doc = await task.promise;
      const pages = await Promise.all(Array.from({ length: doc.numPages }, (_, index) => doc.getPage(index + 1)));
      if (!disposed) setPages(pages);
    }
    void load().catch(() => { if (!disposed) setFailed(true); });
    return () => { disposed = true; void task?.destroy(); };
  }, [url]);

  return { pages, failed };
}

export function PdfPages({ pages, failed, title }: {
  pages: PDFPageProxy[];
  failed: boolean;
  title: string;
}) {
  if (failed) return <p className="reader-status" role="alert">작품을 불러오지 못했어요. 닫은 뒤 다시 열어 주세요.</p>;
  if (!pages.length) return <p className="reader-status" role="status">작품을 불러오는 중…</p>;
  return pages.map(page => <PdfPage key={page.pageNumber} page={page} title={title} />);
}

function PdfPage({ page, title }: { page: PDFPageProxy; title: string }) {
  const surface = useRef<HTMLDivElement>(null);
  const [nearby, setNearby] = useState(false);
  const [failed, setFailed] = useState(false);
  const [description, setDescription] = useState('');
  const size = page.getViewport({ scale: 1 });
  useEffect(() => {
    const node = surface.current!;
    const visibility = new IntersectionObserver(([entry]) => setNearby(entry.isIntersecting), {
      root: node.closest('.reader-scroll'), rootMargin: '100% 0px',
    });
    visibility.observe(node);
    return () => visibility.disconnect();
  }, []);

  useEffect(() => {
    if (!nearby) return;
    let disposed = false;
    void page.getTextContent().then(content => {
      if (!disposed) setDescription(content.items.map(item => 'str' in item ? item.str : '').join(' '));
    }).catch(() => {});
    const container = surface.current!;
    let task: RenderTask | undefined;
    let lastWidth = 0;
    function draw() {
      const width = container.clientWidth;
      if (!width || width === lastWidth) return;
      lastWidth = width;
      task?.cancel();
      const original = page.getViewport({ scale: 1 });
      const scale = Math.min(
        width * Math.min(window.devicePixelRatio, 2) / original.width,
        Math.sqrt(8_000_000 / (original.width * original.height)),
        8192 / Math.max(original.width, original.height),
      );
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const render = page.render({ canvas, viewport });
      task = render;
      void render.promise.then(() => {
        if (disposed || render !== task) return;
        container.replaceChildren(canvas);
        setFailed(false);
      }).catch(() => { if (!disposed && render === task) setFailed(true); });
    }
    const resize = new ResizeObserver(draw);
    resize.observe(container);
    draw();
    return () => {
      disposed = true;
      resize.disconnect();
      task?.cancel();
      container.replaceChildren();
    };
  }, [nearby, page]);

  return <section className="reader-page" style={{ aspectRatio: `${size.width} / ${size.height}` }}
    aria-label={`${title} ${page.pageNumber}페이지`}>
    <div className="reader-page-surface" ref={surface} aria-hidden="true" />
    {description && <p className="sr-only">{description}</p>}
    {failed && <p className="reader-status" role="alert">이 페이지를 표시할 수 없어요.</p>}
  </section>;
}
