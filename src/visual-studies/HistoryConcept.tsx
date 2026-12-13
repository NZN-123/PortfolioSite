import { useState } from 'react';
import type { ProfileExperience } from './portfolioResume';
import { PrintArt } from './PrintArt';
import './history-concepts.css';
import { TurningLeaf, Signature } from './DeskMotion';

export const concepts = [
  ['combined', '실물 + 목차'], ['objects', '실물'], ['editorial', '타이포'], ['single', '단일 그래픽'], ['archive', '아카이브'],
] as const;
type Group = { title: ProfileExperience['category']; items: ProfileExperience[] };
const subjects = { '관련 경험': 'work', '수상': 'awards', '자격증': 'certificates', '학력': 'education' } as const;
const number = (n: number) => String(n).padStart(2, '0');

function Records({group}: {group: Group}) {
  return <ul className="hc-records">{group.items.map(item =>
    <li key={item.title}><strong>{item.title}</strong><span>{item.detail ?? item.date}</span></li>
  )}</ul>;
}

function DeskObject({group, detailed = false}: {group: Group; detailed?: boolean}) {
  const subject = subjects[group.title];
  return <div className="hc-desk" data-item={subject} aria-hidden="true">
    {subject === 'work' ? <div className="hc-folder">
      {detailed && <div className="hc-backsheet" />}
      <div className="hc-sheet"><b>Project</b><i />{detailed && <div className="hc-clip" />}</div>
      <div className="hc-pocket"><b>Portfolio</b><small>01 — 03</small></div>
      {!detailed && <div className="hc-clip" />}
    </div> : subject === 'education' ? <div className="hc-book">
      <div /><div />{detailed ? <TurningLeaf /> : <div />}<i />
    </div> : <div className="hc-diploma">
      <small>{subject === 'awards' ? 'Recognition' : 'Qualification'}</small>
      <b>{subject === 'awards' ? 'Awards' : 'Certificate'}</b>
      <i />
      {subject === 'awards' ? <div className="hc-ribbon"><b>✦</b></div> :
        detailed ? <Signature /> : <svg viewBox="0 0 100 40"><path className="paper-pen" pathLength="1" d="M3 29Q50-13 29 16T16 32Q53-1 42 21T51 22Q61 8 58 20T70 20Q75 24 95 17" stroke="currentColor" fill="none" strokeWidth="1.7"/></svg>}
    </div>}
  </div>;
}

function Archive({group}: {group: Group}) {
  const [index, select] = useState(0);
  const items = group.items;
  const next = () => select((index + 1) % items.length);
  return <div className="hc-archive-body">
    <div className="hc-stack" data-item={subjects[group.title]}>
      <button type="button" onClick={next} aria-label="다음 기록 보기">
        {items.map((item, i) => {
          const depth = (i - index + items.length) % items.length;
          return <span className="hc-print" data-depth={depth} key={item.title} aria-hidden="true">
            <small>{group.title}　/　{number(i + 1)}</small>
            <strong>{item.title}</strong>
            <i/><em>{item.detail ?? item.date}</em>
          </span>;
        })}
      </button>
      <div className="hc-pager">
        <button type="button" aria-label="이전 기록" onClick={() => select((index + items.length - 1) % items.length)}>←</button>
        <span aria-live="polite">{number(index + 1)} / {number(items.length)}</span>
        <button type="button" aria-label="다음 기록" onClick={next}>→</button>
      </div>
    </div>
    <div className="hc-file-index">
      <h4>{group.title}</h4>
      {items.map((item, i) => <button type="button" key={item.title} aria-pressed={i === index} onClick={() => select(i)}>
        <small>{number(i + 1)}</small><strong>{item.title}</strong><span>{item.detail ?? item.date}</span>
      </button>)}
    </div>
  </div>;
}

export function HistoryConcept({kind, categories}: {kind: typeof concepts[number][0]; categories: Group[]}) {
  const [current, choose] = useState(0);
  const [open, setOpen] = useState(true);
  const selected = categories[current];
  if (kind === 'editorial') return <div className="hc hc-editorial">
    {categories.map((group, i) => {
      const expanded = current === i && open;
      return <section key={group.title}>
        <h4><button type="button" aria-expanded={expanded} aria-controls={'hc-fold-'+i}
          onClick={() => {choose(i); setOpen(!expanded);}}>
          {group.title}<sup>{number(group.items.length)}</sup><i aria-hidden="true"/>
        </button></h4>
        <div id={'hc-fold-'+i} inert={!expanded} className="hc-fold"><div><Records group={group}/></div></div>
      </section>;
    })}
  </div>;
  const sideNav = kind === 'single' || kind === 'combined';
  return <div className={'hc hc-' + (sideNav ? 'single' : kind)}>
    <div className="hc-nav" role="group" aria-label="경험 분류">
      {categories.map(({title,items},i) => <button type="button" key={title} aria-pressed={current===i}
        onClick={() => choose(i)}>{title}{sideNav && <sup>{number(items.length)}</sup>}</button>)}
    </div>
    {kind === 'archive' ? <Archive key={selected.title} group={selected}/> :
      <div key={selected.title} className="hc-feature">
        {kind === 'objects' ? <DeskObject group={selected}/> :
          kind === 'combined' ? <div className="hc-wide"><DeskObject group={selected} detailed/></div> :
          <div className="hc-poster" data-item={subjects[selected.title]} aria-hidden="true">
            <PrintArt centered style="press" subject={subjects[selected.title]}/>
          </div>}
        <div>{kind === 'objects' && <h4>{selected.title}</h4>}<Records group={selected}/></div>
      </div>}
  </div>;
}
