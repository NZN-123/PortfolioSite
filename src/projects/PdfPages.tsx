import { useEffect, useRef, useState } from 'react';

export type ReaderPage = {
  pageNumber: number;
  width: number;
  height: number;
  text: string;
  base: string;
};

export function usePdfPages(url: string) {
  const [pages, setPages] = useState<ReaderPage[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const folder = url.replace(/\/([^/]+)\.pdf$/, '/pages/$1/');
    async function load() {
      const response = await fetch(folder + 'index.json', { signal: controller.signal });
      if (!response.ok) throw new Error('Missing page index');
      const index: Omit<ReaderPage, 'base'>[] = await response.json();
      if (!index.length) throw new Error('Empty page index');
      setPages(index.map(page => ({ ...page, base: folder + page.pageNumber })));
    }
    void load().catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [url]);
  return { pages, failed };
}

export function PdfPages({ pages, failed, title }: {
  pages: ReaderPage[];
  failed: boolean;
  title: string;
}) {
  if (failed) return <p className="reader-status" role="alert">작품을 불러오지 못했어요. 닫은 뒤 다시 열어 주세요.</p>;
  if (!pages.length) return <p className="reader-status" role="status">작품을 불러오는 중…</p>;
  return pages.map(page => <PdfPage key={page.pageNumber} page={page} title={title} />);
}

function PdfPage({ page, title }: { page: ReaderPage; title: string }) {
  const surface = useRef<HTMLElement>(null);
  const [nearby, setNearby] = useState(page.pageNumber === 1);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const node = surface.current!;
    const visibility = new IntersectionObserver(([entry]) => setNearby(entry.isIntersecting), {
      root: node.closest('.reader-scroll'), rootMargin: '50% 0px',
    });
    visibility.observe(node);
    return () => visibility.disconnect();
  }, []);

  return <section ref={surface} className="reader-page" style={{ aspectRatio: `${page.width} / ${page.height}` }}
    aria-label={`${title} ${page.pageNumber}페이지`}>
    {nearby && !failed && <picture>
      <source media="(max-width: 640px)" srcSet={page.base + '-1080.webp'} />
      <img src={page.base + '-2400.webp'} alt="" decoding="async" onError={() => setFailed(true)} />
    </picture>}
    {page.text && <p className="sr-only">{page.text}</p>}
    {failed && <button className="reader-status" onClick={() => setFailed(false)}>페이지 다시 불러오기</button>}
  </section>;
}
