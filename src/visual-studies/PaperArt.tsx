import type { ExperienceSubject } from './experienceModels';
import './paper-art.css';

export function PaperArt({ subject }: { subject: ExperienceSubject }) {
  return <svg aria-hidden="true" viewBox="0 0 200 170" fill="none" className="paper-art" preserveAspectRatio="xMaxYMid meet">
    {subject === 'work' && <g transform="rotate(-7 100 88)">
      <path fill="#a15e41" d="M25 58q0-9 9-9h39l11 11h82q9 0 9 9v71H25Z" />
      <g className="paper-files">
        <rect x="54" y="35" width="104" height="99" rx="6" fill="#f8d9bb" transform="rotate(13 106 85)" />
        <rect x="46" y="32" width="104" height="99" rx="6" fill="#fffdf6" />
        <path stroke="#38515a" strokeWidth="5" d="M58 48h32"/>
        <path stroke="#b8bfbb" strokeWidth="3" d="M58 60h78M58 68h54"/>
        <circle cx="132" cy="48" r="7" fill="#eab38a"/>
      </g>
      <path d="M16 83q-1-8 7-8h154q8 0 7 8l-8 57q-1 8-9 8H33q-8 0-9-8Z" fill="#df9571" />
      <path d="M22 76h156" stroke="#ffceaa" strokeWidth="2"/>
      <rect x="36" y="93" width="43" height="17" rx="3" fill="#fff4df"/>
      <path stroke="#a15e41" strokeWidth="2" d="M42 99h30m-30 5h20"/>
    </g>}
    {subject === 'awards' && <g className="paper-medal">
      <path fill="#2e5665" d="M78 81l-30 70 24-10 10 17 22-66Z"/>
      <path fill="#477685" d="M122 81l30 70-24-10-10 17-22-66Z"/>
      <circle cx="100" cy="69" r="53" fill="#bb803a"/>
      <circle cx="100" cy="66" r="52" fill="#edb85e"/>
      <circle cx="100" cy="66" r="43" fill="#ffdf94" stroke="#fff0bf" strokeWidth="3"/>
      <path d="M100 35l9 20 22 3-16 16 4 22-19-11-19 11 4-22-16-16 22-3Z" fill="#cb8a36"/>
    </g>}
    {subject === 'certificates' && <g transform="rotate(7 100 85)">
      <rect x="21" y="36" width="158" height="108" rx="7" fill="#97b1a1"/>
      <rect x="21" y="32" width="158" height="108" rx="7" fill="#fffdf5"/>
      <rect x="29" y="40" width="142" height="92" rx="3" stroke="#a7bcae"/>
      <path stroke="#305b52" strokeWidth="6" d="M45 59h55"/>
      <path stroke="#c2ccc4" strokeWidth="3" d="M45 76h110M45 85h80"/>
      <path className="paper-pen" pathLength="1" d="M45 114c27-33 28-19 14 0s26-19 18-6 14-4 14 1 9 1 15 0" stroke="#305b52" strokeWidth="2.5" strokeLinecap="round"/>
      <circle cx="143" cy="110" r="15" fill="#ca7851"/>
      <path d="M136 110l5 5 9-10" stroke="#fff4dc" strokeWidth="3"/>
    </g>}
    {subject === 'education' && <g transform="rotate(-6 100 88)">
      <path d="M11 47q48-12 89 4 41-16 89-4v94q-51-10-89 5-38-15-89-5Z" fill="#375575"/>
      <path d="M17 39q44-13 83 5 39-18 83-5v94q-44-11-83 5-39-16-83-5Z" fill="#fffdf7"/>
      <path d="M100 44q39-18 83-5v94q-44-11-83 5Z" fill="#eee9df"/>
      <path d="M32 58l46 2m-46 11 53 3m-53 10 50 3m-50 10 36 2m48-37 47-4m-47 17 49-4m-49 17 38-3" stroke="#a8b5bf" strokeWidth="4"/>
      <path d="M150 35v38l7-6 7 6V35" fill="#cb7355"/>
      <path className="paper-leaf" d="M100 44q27-21 72-23v95q-39 0-72 22Z" fill="#fffef9" stroke="#e5ded3"/>
    </g>}
  </svg>;
}
