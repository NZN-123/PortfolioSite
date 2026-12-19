import { useEffect, useRef, useState } from 'react';
import { INTRO } from '../intro/introConfig';
import { observeMotionVisibility } from '../intro/motionVisibility';

export function useCloudFilter() {
  const [media] = useState(() => window.matchMedia(INTRO.mobileQuery + ', (prefers-reduced-motion: reduce)'));
  const [enabled, setEnabled] = useState(() => !media.matches);
  useEffect(() => {
    const sync = () => setEnabled(!media.matches);
    media.addEventListener('change', sync);
    sync();
    return () => media.removeEventListener('change', sync);
  }, [media]);
  return enabled;
}

export function CloudRipple({ id, active, scale = 29 }: { id: string; active: boolean; scale?: number }) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current!;
    svg.pauseAnimations();
    if (!active) return;
    return observeMotionVisibility(svg.parentElement!, playing => {
      if (playing) svg.unpauseAnimations();
      else svg.pauseAnimations();
    });
  }, [active]);

  return (
    <svg className="cloud-ripple-defs" ref={svgRef} width="0" height="0" aria-hidden="true">
      <defs>
        <filter id={id} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.008 0.013" seed="11" result="flow" />
          <feOffset in="flow" result="movingFlow">
            <animate attributeName="dx" values="-29;29;-29" begin="-1.8s" dur="9s" repeatCount="indefinite"
              calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" />
            <animate attributeName="dy" values="23;-25;23" begin="-0.9s" dur="11s" repeatCount="indefinite"
              calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" />
          </feOffset>
          <feDisplacementMap in="SourceGraphic" in2="movingFlow" scale={scale}
            xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  );
}
