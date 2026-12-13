import { useEffect, useRef, useId } from 'react';
import './desk-motion.css';

// Both illustrations use a single clock per visible scene, without React renders per frame.
function useScene(duration: number, setup: (svg: SVGSVGElement) => (phase: number) => void) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = ref.current!;
    const draw = setup(svg);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    let frame = 0;
    let elapsed = 0;
    let last = 0;
    function tick(now: number) {
      if (last) elapsed += Math.min(64, now - last);
      last = now;
      draw((elapsed % duration) / duration);
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      last = 0;
      if (reduce.matches) draw(.98);
      else if (visible && !document.hidden) frame = requestAnimationFrame(tick);
    }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(svg);
    reduce.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      reduce.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      cancelAnimationFrame(frame);
    };
  }, [duration, setup]);
  return ref;
}

function ramp(t: number, from: number, to: number) {
  const x = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return x*x*(3-2*x);
}

function sign(svg: SVGSVGElement) {
  const path = svg.querySelector('path')!;
  return (t: number) => {
    const progress = ramp(t,.13,.62);
    path.style.strokeDashoffset = String(1-progress);
    path.style.opacity = String(1-ramp(t,.89,1));
  };
}

export function Signature() {
  const ref = useScene(3900, sign);
  return <svg ref={ref} className="hc-signature" viewBox="0 0 100 40">
    <path d="M3 29Q50-13 29 16T16 32Q53-1 42 21T51 22Q61 8 58 20T70 20Q75 24 95 17"
      pathLength="1" strokeDasharray="1" strokeDashoffset="1" stroke="currentColor" fill="none" strokeWidth="1.7" strokeLinecap="round"/>
  </svg>;
}

// Project a flexible sheet from the spine out. The free edge trails the spine
// and the page settles exactly over the fixed paper on either side.
function turn(svg: SVGSVGElement) {
  const [sheet, lines] = svg.querySelectorAll('path');
  const edge = svg.querySelector('stop')!;
  return (t: number) => {
    const p = ramp(t,.06,.79);
    const rise = Math.sin(p*Math.PI);
    svg.style.opacity = String(ramp(t,0,.08)*(1-ramp(t,.78,.96)));
    if (!rise || t >= .96) return;
    let x = 0, z = 0;
    const top: string[] = [], bottom: string[] = [];
    const rows = Array<string>(17).fill('');
    for (let j=0;j<=32;j++) {
      if (j) {
        const angle = Math.PI*p + (.5-(j-.5)/32)*1.16*rise;
        x += Math.cos(angle)*100/32;
        z += Math.sin(angle)*100/32;
      }
      const scale = 1/(1-z/550);
      const point = (v: number) => (x*scale).toFixed(2)+','+((v-65)*scale+65-z*.12).toFixed(2);
      top.push(point(0));
      bottom.push(point(130));
      if (j>=5 && j<=27) for(let r=0;r<rows.length;r++)
        rows[r] += (j===5?'M':'L')+point(21+r*4.87);
    }
    sheet.setAttribute('d','M'+top.join('L')+'L'+bottom.reverse().join('L')+'Z');
    lines.setAttribute('d',rows.join(''));
    edge.setAttribute('stop-color',`hsl(39 32% ${94-24*rise}%)`);
  };
}

export function TurningLeaf() {
  const ref = useScene(4050, turn);
  const id = useId();
  return <svg ref={ref} className="hc-turn" viewBox="-100 0 200 130" preserveAspectRatio="none">
    <defs><linearGradient id={id}>
      <stop stopColor="#e6ddcc"/><stop offset=".45" stopColor="#fffdf6"/><stop offset="1" stopColor="#ebe5d7"/>
    </linearGradient></defs>
    <path fill={`url(#${id})`} stroke="#d8d1c1" strokeWidth=".35"/>
    <path fill="none" stroke="#a6a294" strokeWidth=".62"/>
  </svg>;
}
