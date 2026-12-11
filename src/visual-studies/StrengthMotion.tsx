import { useEffect, useRef } from 'react';
import { VolumeShapes } from './VolumeShapes';
import './strength-motion.css';
import './strength-volume.css';

type StrengthMotionKind = 'explore' | 'structure' | 'coherence';

export function StrengthMotion({ kind, volume = false }: { kind: StrengthMotionKind; volume?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scene = ref.current!;
    let inView = false;
    const sync = () => scene.toggleAttribute('data-playing', inView && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= .15;
      sync();
    }, { threshold: .15 });
    observer.observe(scene);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  return <div ref={ref} className="profile-strength-motion" data-motion-kind={kind} data-volume={volume ? '' : undefined} aria-hidden="true">
    {volume ? <VolumeShapes kind={kind} /> : <>
    {kind === 'explore' && <>
      <span className="strength-route" />
      <span className="strength-route-start" />
      <span className="strength-route-end" />
      <span className="strength-route-cursor" />
    </>}
    {kind === 'structure' && <div className="strength-grid">
      <span /><span /><span /><span />
    </div>}
    {kind === 'coherence' && <div className="strength-stack">
      <span /><span /><span />
    </div>}
    </>}
  </div>;
}
