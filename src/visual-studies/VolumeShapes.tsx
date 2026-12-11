import { useId } from 'react';

type StrengthKind = 'explore' | 'structure' | 'coherence';

function Explore({ id }: { id: string }) {
  const route = 'M54 93H89C111 93 110 60 136 60H165C191 60 191 86 216 86H242';
  const alternate = 'M89 93C114 93 114 124 139 124H163C190 124 192 86 216 86';
  return <>
    <defs>
      <linearGradient id={id + '-sage'} x2=".8" y2="1">
        <stop stopColor="#c7d0b5" /><stop offset=".45" stopColor="#a1b18f" /><stop offset="1" stopColor="#819273" />
      </linearGradient>
    </defs>
    <g fill="none" strokeLinecap="round">
      <path d={alternate} transform="translate(0 2)" stroke="#dcdace" strokeWidth="4" />
      <path d={alternate} stroke="#c8cbbb" strokeWidth="3.5" />
      <path d={route} transform="translate(0 2)" stroke="#ccd0c2" strokeWidth="5" />
      <path d={route} stroke="#7b8b71" strokeWidth="3.5" />
    </g>
    {/* A search lens marks the entry, two candidate cards the fork, and a check the destination. */}
    <g transform="translate(49 89) rotate(-12)">
      <path d="m-12 12-12 14" stroke="#76876c" strokeWidth="8" strokeLinecap="round" />
      <ellipse cy="3" rx="19" ry="17" fill="#77856d" />
      <ellipse rx="19" ry="17" fill={`url(#${id}-sage)`} />
      <ellipse rx="12" ry="10.5" fill="#e9ebe0" stroke="#a3b09a" strokeWidth="1.3" />
      <path d="M-8-4q2-4 7-4" stroke="#fffdf2" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </g>
    {[false, true].map(chosen => <g key={String(chosen)} transform={chosen ? 'translate(151 60)' : 'translate(151 124)'}>
      <g transform="matrix(1 -.08 -.18 .93 0 0)">
        <rect x="-20" y="-12" width="40" height="31" rx="5" fill={chosen ? '#77876b' : '#c4c5b6'} />
        <rect x="-20" y="-16" width="40" height="31" rx="5" fill={chosen ? `url(#${id}-sage)` : '#e7e7db'} stroke={chosen ? '#98a98b' : '#cacdbf'} />
        <path d="M-11-5H5m-16 7h21" stroke={chosen ? '#f5f5e8' : '#bdc1b2'} strokeWidth="2.6" strokeLinecap="round" fill="none" />
      </g>
    </g>)}
    <g transform="translate(246 84)">
      <ellipse cy="4" rx="17" ry="15" fill="#64745b" /><ellipse rx="17" ry="15" fill="#839577" />
      <path d="m-7 0 4.5 5 9-10" stroke="#faf8eb" strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
    <circle className="study-traveller" r="5" fill="#56684f" stroke="#faf8ec" strokeWidth="2"
      style={{ offsetPath: `path('${route}')` }} />
  </>;
}

function Structure({ id }: { id: string }) {
  return <g transform="matrix(.99 .09 -.22 .91 66 22)">
    <defs>
      <linearGradient id={id + '-frame'} x2=".75" y2="1">
        <stop stopColor="#ece1d1" /><stop offset="1" stopColor="#d4bdab" />
      </linearGradient>
      <linearGradient id={id + '-tile'} x2=".8" y2="1">
        <stop stopColor="#d3b29a" /><stop offset="1" stopColor="#b79177" />
      </linearGradient>
    </defs>
    <rect y="7" width="192" height="124" rx="9" fill="#b29a85" />
    <rect width="192" height="124" rx="9" fill={`url(#${id}-frame)`} stroke="#cfbbaa" />
    <g fill="#9c816f">{[14, 21, 28].map(x => <circle key={x} cx={x} cy="11" r="1.8" />)}</g>
    <path d="M0 20h192" stroke="#c2ad9a" />
    <g fill="#bdab9970">
      <rect x="9" y="28" width="42" height="84" rx="4" />
      <rect x="58" y="28" width="125" height="48" rx="4" />
      <rect x="58" y="83" width="125" height="29" rx="4" />
    </g>
    <g className="study-ui-nav">
      <rect x="9" y="30" width="42" height="82" rx="4" fill="#b79c85" />
      <rect x="9" y="27" width="42" height="82" rx="4" fill="#e7d8c7" />
      <rect x="14" y="34" width="31" height="11" rx="3" fill="#c1a58f" />
      <path d="M18 52h15m-15 10h20m-20 10h12" fill="none" stroke="#b49a84" strokeWidth="3" strokeLinecap="round" />
    </g>
    <g className="study-ui-hero">
      <rect x="58" y="31" width="125" height="45" rx="5" fill="#a48670" />
      <rect x="58" y="27" width="125" height="45" rx="5" fill={`url(#${id}-tile)`} />
      <path d="M68 40h46m-46 7h31" stroke="#f4e7d7" strokeWidth="3" strokeLinecap="round" />
      <rect x="67" y="56" width="22" height="7" rx="3.5" fill="#8b6954" />
      <circle cx="158" cy="49" r="14" fill="#e1cab4" /><path d="M144 49h28a14 14 0 0 1-28 0" fill="#c5a68c" />
    </g>
    <g className="study-ui-row">
      {[58, 123].map(x => <g key={x}>
        <rect x={x} y="85" width="60" height="27" rx="4" fill="#b59b84" />
        <rect x={x} y="82" width="60" height="27" rx="4" fill="#eee2d2" />
        <rect x={x + 6} y="89" width="11" height="12" rx="2" fill="#c1a58f" />
        <path d={`M${x + 22} 92h24m-24 6h16`} stroke="#b19884" strokeWidth="2" strokeLinecap="round" />
      </g>)}
    </g>
  </g>;
}

function Coherence() {
  return <>
    <g transform="matrix(1 .02 -.10 .98 46 38)">
      <rect y="5" width="143" height="91" rx="7" fill="#a9b5af" />
      <rect width="143" height="91" rx="7" fill="#eeeee4" stroke="#c1c8bc" />
      <path d="M0 14h143" stroke="#cbd1c6" />
      {[9, 15, 21].map(x => <circle key={x} cx={x} cy="7" r="1.4" fill="#9caaa0" />)}
      <g className="study-desktop-ink">
        <text x="12" y="55" className="study-type-sample" fontSize="41">Aa</text>
        <rect x="13" y="69" width="33" height="9" rx="4.5" />
        <path d="M86 30h43v43H86z" fillOpacity=".16" /><path d="M86 73a43 43 0 0 1 43-43v43Z" />
      </g>
    </g>
    <g transform="matrix(1 -.06 -.055 1 193 48)">
      <rect y="4" width="56" height="91" rx="8" fill="#a4b2ac" />
      <rect width="56" height="91" rx="8" fill="#f1f0e8" stroke="#b8c2b9" />
      <rect x="21" y="5" width="14" height="2.5" rx="1.25" fill="#c4ccc3" />
      <g className="study-mobile-ink">
        <text x="7" y="35" className="study-type-sample" fontSize="24">Aa</text>
        <path d="M8 41h40v29H8Z" fillOpacity=".16" /><path d="M18 70a30 29 0 0 1 30-29v29Z" />
        <rect x="8" y="76" width="23" height="6" rx="3" />
      </g>
    </g>
    <g transform="translate(118 133) rotate(-4)">
      <rect y="2" width="58" height="15" rx="7.5" fill="#b8c0b6" />
      <rect width="58" height="15" rx="7.5" fill="#e6e8dd" stroke="#c9cec0" strokeWidth=".7" />
      {['#667f7c', '#97aaa1', '#c0cabc', '#e2e3d3'].map((fill, i) =>
        <circle key={fill} cx={10 + i * 12.5} cy="7.5" r="4.6" fill={fill} />)}
      <path d="m7.8 7.5 1.4 1.4 2.7-3" fill="none" stroke="#fbfaf0" strokeWidth=".9" />
    </g>
  </>;
}

export function VolumeShapes({ kind }: { kind: StrengthKind }) {
  const id = useId();
  return <svg className="strength-volume-art" viewBox="0 0 300 180" focusable="false" aria-hidden="true">
    <defs>
      <radialGradient id={id + '-shadow'}>
        <stop stopColor="#514d3d" stopOpacity=".17" /><stop offset=".55" stopColor="#514d3d" stopOpacity=".07" /><stop offset="1" stopColor="#514d3d" stopOpacity="0" />
      </radialGradient>
    </defs>
    <ellipse cx="153" cy="147" rx="100" ry="10" fill={`url(#${id}-shadow)`} />
    {kind === 'explore' && <Explore id={id} />}
    {kind === 'structure' && <Structure id={id} />}
    {kind === 'coherence' && <Coherence />}
  </svg>;
}
