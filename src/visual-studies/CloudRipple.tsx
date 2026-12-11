import { useEffect, useRef } from 'react';

export function CloudRipple({ id, active, scale = 29 }: { id: string; active: boolean; scale?: number }) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current!;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPlayback = () => {
      if (active && !document.hidden && !motion.matches) svg.unpauseAnimations();
      else svg.pauseAnimations();
    };
    syncPlayback();
    document.addEventListener('visibilitychange', syncPlayback);
    motion.addEventListener('change', syncPlayback);
    return () => {
      document.removeEventListener('visibilitychange', syncPlayback);
      motion.removeEventListener('change', syncPlayback);
    };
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
