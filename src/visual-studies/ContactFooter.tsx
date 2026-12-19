import { useEffect, useRef, useState } from 'react';

export function ContactFooter({ email }: { email: string }) {
  const [result, setResult] = useState<'copied' | 'failed' | null>(null);
  const address = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (!result) return;
    const timer = window.setTimeout(() => setResult(null), 2400);
    return () => window.clearTimeout(timer);
  }, [result]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setResult('copied');
    } catch {
      // 클립보드 권한이 없으면 주소를 선택해 두어 바로 복사할 수 있게 한다.
      window.getSelection()?.selectAllChildren(address.current!);
      setResult('failed');
    }
  }

  return <footer className="portfolio-contact" id="contact" aria-labelledby="contact-title" tabIndex={-1}>
    <div className="portfolio-contact-inner">
      <h2 id="contact-title">연락</h2>
      <a ref={address} className="portfolio-contact-email" href={`mailto:${email}`}>{email}</a>
      <div className="portfolio-contact-actions">
        <button type="button" onClick={copy}>{result === 'copied' ? '복사했어요' : '이메일 복사'}</button>
        <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'instant' })}>맨 위로</button>
      </div>
      <span className="sr-only" role="status">{result === 'copied' ? '이메일 주소를 복사했어요.'
        : result === 'failed' ? '복사하지 못해 주소를 선택해 두었어요.' : ''}</span>
    </div>
  </footer>;
}
