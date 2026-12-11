import { useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { CloudRipple } from '../visual-studies/CloudRipple';

export function TrailCloudBackdrop({ active }: { active: boolean }) {
  const rippleId = useId();
  const layerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(layerRef.current!);
    return () => observer.disconnect();
  }, []);

  return <div ref={layerRef} className="trail-cloud-backdrop" aria-hidden="true">
    <CloudRipple id={rippleId} active={active && inView} scale={36} />
    <div className="trail-cloud-photo" style={{ '--trail-cloud-ripple': `url("#${rippleId}")` } as CSSProperties} />
  </div>;
}
