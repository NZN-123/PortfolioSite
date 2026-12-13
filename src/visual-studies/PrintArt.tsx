import { useId } from 'react';
import type { ExperienceSubject } from './experienceModels';

export const artOptions = [
  ['studio', '스튜디오'], ['line', '도면'], ['press', '판화'], ['paper', '페이퍼'], ['original', '기존'],
] as const;
export type TileArt = false | Exclude<typeof artOptions[number][0], 'original'>;

export function PrintArt({subject, style, centered}: {centered?: boolean; subject: ExperienceSubject; style: Exclude<TileArt, false | 'paper'>}) {
  const id = useId();
  const line = style === 'line';
  const press = style === 'press';
  const color = line ? 'var(--sheet)' : press ? 'var(--ink)' : `url(#${id}-shade)`;
  const texture = `url(#${id}-hatch)`;
  const sheet = 'var(--sheet)';
  const accent = 'var(--accent)';
  const ink = 'var(--ink)';
  return <svg className="paper-art print-art" viewBox="0 0 200 170" preserveAspectRatio={centered ? "xMidYMid meet" : "xMaxYMid meet"} aria-hidden="true">
    <defs>
      <linearGradient id={id+'-shade'} x1="0" x2=".4" y1="0" y2="1">
        <stop stopColor="var(--light)" /><stop offset="1" stopColor={ink} />
      </linearGradient>
      <pattern id={id+'-hatch'} width={press ? 5 : 3} height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
        <path d="M0 0V5" stroke={press ? sheet : ink} strokeWidth={press ? 3 : 1} />
      </pattern>
    </defs>
    {line && <g stroke={ink} strokeWidth=".7" opacity=".5">
      <circle cx="100" cy="85" r="78" fill="none" strokeDasharray="3 3"/>
      <path d="M100 0v170M4 85h192M12 18h12m-6-6v12m158 128h12m-6-6v12"/>
    </g>}
    <g stroke={line ? ink : 'none'} strokeLinejoin="round" strokeWidth="1.7">
      {subject === 'work' && <g transform={line ? '' : 'rotate(-9 100 90)'}>
        <path fill={color} d="M19 136V50Q19 43 26 43H77L90 55H173Q180 55 180 63V136Z"/>
        <g className="paper-files">
          <rect x="49" y="34" width="111" height="83" rx="3" fill={accent} transform="rotate(12 105 75)"/>
          <rect x="36" y="29" width="114" height="94" rx="3" fill={sheet}/>
          <path d="M48 43h41m-41 7h25" stroke={ink} strokeWidth="3"/>
          <path d="M48 61h84m-84 6h60" stroke={ink} opacity=".45"/>
          <circle cx="128" cy="46" r="10" fill={accent}/>
          <path d="M106 26v24a5 5 0 0010 0V29a8 8 0 00-16 0v14" stroke={ink} fill="none" strokeWidth="2"/>
        </g>
        <path fill={color} d="M10 82Q9 76 16 76H98L110 68H185Q192 68 190 76L179 139Q178 145 171 145H30Q22 145 21 138Z"/>
        <path d="M16 77H99L111 69H185" stroke={line ? ink : sheet} opacity=".65" fill="none"/>
        <path fill={texture} opacity={press ? .9 : .34} d="M124 144L189 79 178 141 173 144Z"/>
        <rect x="31" y="91" width="54" height="24" rx="3" fill={sheet}/>
        <path d="M39 100h27m-27 6h16" stroke={ink} strokeWidth="2"/>
        <circle cx="75" cy="103" r="4" fill={accent}/>
      </g>}
      {subject === 'awards' && <g className="paper-medal">
        <path fill={color} d="M70 73L41 151 66 143 80 162 104 82ZM130 73L159 151 134 143 120 162 96 82Z"/>
        <path d="M80 77L55 143M120 77L145 143" stroke={line ? ink : sheet} strokeWidth="3"/>
        <g transform="translate(100 67)">
          {Array.from({length:24},(_,i)=><path key={i} d="M-8-43L-5-55 5-55 8-43Z" fill={accent} strokeWidth=".8" transform={`rotate(${15*i})`}/>)}
          <circle r="45" fill={sheet}/><circle r="39" fill={color}/>
          <circle r="34" stroke={line ? ink : sheet} strokeDasharray="1 3" fill="none"/>
          <path d="M0-28Q3-4 26 0Q3 4 0 28Q-3 4-26 0Q-3-4 0-28" fill={line ? accent : sheet}/>
          <circle r="5" fill={accent}/>
        </g>
      </g>}
      {subject === 'certificates' && <g transform={line ? '' : 'rotate(8 100 85)'}>
        <rect x="21" y="33" width="162" height="114" rx="4" fill={color}/>
        <rect x="17" y="25" width="162" height="114" rx="4" fill={sheet}/>
        <rect x="24" y="32" width="148" height="100" fill="none" stroke={ink} strokeWidth="1"/>
        <path d="M36 48h55m-55 9h39" stroke={ink} strokeWidth="4"/>
        <path d="M36 75h119M36 82h96M36 89h53" stroke={ink} opacity=".45"/>
        <path d="M36 121h65" stroke={ink} strokeWidth=".8"/>
        <path className="paper-pen" pathLength="1" d="M38 116Q62 83 53 108T67 107Q76 98 71 111T87 107Q86 115 98 109" stroke={ink} strokeLinecap="round" strokeWidth="2.2" fill="none"/>
        <circle cx="141" cy="109" r="17" fill={accent}/>
        <circle cx="141" cy="109" r="13" stroke={sheet} strokeDasharray="2 2" fill="none"/>
        <path d="M135 109l4 4 8-9" stroke={sheet} strokeWidth="2.5" fill="none"/>
        <rect x="134" y="44" width="25" height="16" fill={texture}/>
      </g>}
      {subject === 'education' && <g transform={line ? '' : 'rotate(-7 100 85)'}>
        <path d="M10 43Q52 30 100 49Q148 30 190 43V142Q143 131 100 150Q57 131 10 142Z" fill={color}/>
        {[1,-1].map(sign=><g key={sign} transform={sign===1?'':'translate(200 0) scale(-1 1)'}>
          <path d="M17 34Q66 25 100 44V141Q67 122 17 131Z" fill={sheet}/>
          <path d="M17 125Q66 116 100 138M17 119Q66 110 100 135" stroke={ink} opacity=".4" fill="none" strokeWidth="1"/>
          <path d="M30 52Q58 48 86 59M30 75Q58 71 86 82M30 84Q58 80 86 91M30 93Q58 89 74 96" stroke={ink} strokeWidth="2" opacity=".6" fill="none"/>
        </g>)}
        <path className="paper-leaf" d="M100 44Q125 16 164 13V107Q126 110 100 140Z" fill={line ? sheet : '#fffefa'} stroke={ink} strokeOpacity={line?1:.22}/>
        <path d="M36 32V69L44 61 52 69V32Z" fill={accent}/>
      </g>}
    </g>
  </svg>;
}
