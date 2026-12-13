import { useState } from 'react';
import { StudyChoice, useStudyChoice } from './StudyChoice';
import { ExperienceModel } from './ExperienceModel';
import { artOptions, type TileArt } from './PrintArt';
import { HistoryConcept, concepts } from './HistoryConcept';
import { ExperienceMotionTile } from './ExperienceMotionTile';
import { experienceCategories, resumeExperiences } from './portfolioResume';
import type { Experience3DStyle } from './experienceModels';
import type { ProfileExperience } from './portfolioResume';

const sampleExperiences: ProfileExperience[] = [
  { date: '2026.03', period: '2026.03 – 06', category: '관련 경험', title: '팀 프로젝트', detail: 'UI/UX 디자인 · 주요 화면의 연결을 검수하고 버튼과 입력 요소의 공통 규칙을 정리했습니다.' },
  { date: '2025.09', period: '2025.09 – 12', category: '관련 경험', title: '개인 프로젝트', detail: '서비스 설계 · 사용자가 겪는 불편을 정리하고 주요 화면과 인터랙션 프로토타입을 제작했습니다.' },
  { date: '2023.03', period: '2023.03 – 현재', category: '학력', title: '대학 · 디자인 전공' },
  { date: '2026.07', period: '2026.07', category: '수상', title: '공모전명 · 수상명 예시' },
  { date: '2025.03', period: '2025.03', category: '자격증', title: '자격증명 예시' },
];

const byMostRecent = (a: ProfileExperience, b: ProfileExperience) => (b.date ?? '').localeCompare(a.date ?? '');
const latestResume = [...resumeExperiences].sort(byMostRecent);
const latestSamples = [...sampleExperiences].sort(byMostRecent);
const appearances = [
  ['list', '기본 목록'],
  ['cards', '카드형'],
  ['timeline', '타임라인'],
  ['accordion', '접이식'],
  ['typography', '타이포'],
  ['icons', '3D 아이콘'],
  ['photos', '사진'],
  ['studio', '인터랙션 3D'],
  ['toy', '토이 3D'],
  ['motion', '컬러 모션'],
  ['motion-loop', '컬러 모션 · 반복'],
] as const;
const appearanceIds = appearances.map(([id]) => id);
const motionLayouts = [
  ['original', '기본 배치'],
  ['horizontal', '가로형'],
  ['rail', '세로 목차'],
  ['focus', '선택 확대'],
] as const;
const motionLayoutIds = motionLayouts.map(([id]) => id);
type ExperienceMediaStyle = 'icons' | 'photos' | Experience3DStyle;

const experienceSubjects = {
  '관련 경험': 'work',
  '수상': 'awards',
  '자격증': 'certificates',
  '학력': 'education',
} as const;

function groupByYear(entries: ProfileExperience[]) {
  const groups = new Map<string, ProfileExperience[]>();
  for (const entry of entries) {
    const year = entry.date?.slice(0, 4) ?? '날짜 미기재';
    const group = groups.get(year);
    if (group) group.push(entry);
    else groups.set(year, [entry]);
  }
  return [...groups].map(([title, items]) => ({ title, items }));
}

function ExperienceMedia({ category, style, interactive = false }: {
  category: ProfileExperience['category'];
  style: ExperienceMediaStyle;
  interactive?: boolean;
}) {
  const subject = experienceSubjects[category];
  if (interactive && (style === 'studio' || style === 'toy')) return <ExperienceModel subject={subject} style={style} />;
  const width = style === 'photos' ? 750 : style === 'icons' ? 420 : 480;
  return <img className="profile-experience-media" data-subject={subject}
    src={`/assets/visual-studies/experience/${style}-${subject}.${style === 'photos' ? 'jpg' : 'png'}`}
    alt="" width={width} height={style === 'photos' ? 500 : width} loading="lazy" decoding="async" />;
}

function ExperienceList({ entries, withCategories = false, media }: {
  entries: ProfileExperience[];
  withCategories?: boolean;
  media?: ExperienceMediaStyle;
}) {
  return <ol className="profile-experience-list">
    {entries.map(item => <li key={item.title} data-dated={Boolean(item.date)}>
      {media && <ExperienceMedia category={item.category} style={media} />}
      <span className="profile-date">{item.period ?? item.date}</span>
      {withCategories && <span className="profile-category">{item.category}</span>}
      <div><strong>{item.title}</strong>{item.detail && <p>{item.detail}</p>}</div>
    </li>)}
  </ol>;
}

function MotionHistory({ categories, loop, vertical, paper }: {
  paper: TileArt;
  loop: boolean;
  vertical: boolean;
  categories: { title: ProfileExperience['category']; items: ProfileExperience[] }[];
}) {
  const [current, setCurrent] = useState(0);

  return <>
    <div className="experience-motion-map" role="tablist" aria-label="경험 분류" aria-orientation={vertical ? 'vertical' : undefined}
      onKeyDown={event => {
        const buttons = event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]');
        const index = Array.from(buttons).indexOf(event.target as HTMLButtonElement);
        if (index < 0) return;
        const columns = Number(getComputedStyle(event.currentTarget).getPropertyValue('--motion-nav-columns'));
        if (columns === buttons.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) return;
        const keys: Record<string, number> = {
          ArrowRight: index + 1, ArrowLeft: index - 1, ArrowDown: index + columns, ArrowUp: index - columns,
          Home: 0, End: buttons.length - 1,
        };
        if (!(event.key in keys)) return;
        event.preventDefault();
        buttons[(keys[event.key] + buttons.length) % buttons.length].focus();
      }}>
      {categories.map(({ title }, index) => <ExperienceMotionTile key={title} paper={paper}
        subject={experienceSubjects[title]} title={title} loop={loop} selected={index === current}
        select={() => setCurrent(index)} />)}
    </div>
    <div className="experience-motion-pages">
      {categories.map(({ title, items }, index) => {
        const subject = experienceSubjects[title];
        return <section key={title} role="tabpanel" id={`history-panel-${subject}`}
          aria-labelledby={`history-tab-${subject}`} aria-hidden={index !== current}
          inert={index !== current} tabIndex={index === current ? 0 : -1}>
          <h4>{title}</h4>
          <ExperienceList entries={items} />
        </section>;
      })}
    </div>
  </>;
}

const historyOptions = [...concepts, ...artOptions] as const;

export function ProfileHistory({ confirmed }: { confirmed: boolean }) {
  const [previewArt, setArt] = useStudyChoice('experienceArt', historyOptions.map(([key]) => key), 'combined', 'profile-experience');
  const art = confirmed && import.meta.env.PROD ? 'combined' : previewArt;
  const concept = confirmed && concepts.find(([key]) => key === art)?.[0];
  const tile = artOptions.find(([key]) => key === art)?.[0];
  const paper = confirmed && tile && tile !== 'original' ? tile : false;
  const [appearance, setAppearance] = useStudyChoice('experienceStyle', appearanceIds, 'list', 'profile-experience');
  const style = confirmed ? 'motion-loop' : appearance;
  const motion = style === 'motion' || style === 'motion-loop';
  const [selectedOrder, setOrder] = useStudyChoice('experience', ['grouped', 'recent'] as const,
    style === 'motion-loop' ? 'grouped' : 'recent', 'profile-experience');
  const [selectedMotionLayout, setMotionLayout] = useStudyChoice('experienceMotionLayout', motionLayoutIds,
    'original', 'profile-experience');
  const order = confirmed ? 'grouped' : selectedOrder;
  const motionLayout = confirmed ? 'rail' : selectedMotionLayout;
  function chooseAppearance(value: typeof appearance) {
    setAppearance(value);
    if (value === 'motion-loop') setOrder('grouped');
  }
  const entries = confirmed ? latestResume : latestSamples;
  const recent = order === 'recent';
  const hasMotionLayout = style === 'motion-loop' && !recent;
  const media = style === 'icons' || style === 'photos' || style === 'studio' || style === 'toy' ? style : undefined;
  const categories = experienceCategories.map(category => ({
    title: category,
    items: entries.filter(entry => entry.category === category),
  }));
  const groups = recent ? groupByYear(entries) : categories;
  const groupYears = style === 'timeline' || style === 'typography';

  return <section className="profile-detail" id="profile-experience" aria-labelledby="profile-experience-title">
    <header className="profile-detail-head">
      <div className="profile-detail-title">
        <h3 id="profile-experience-title">경험</h3>{!confirmed && <small>시안용 예시</small>}
      </div>
      {confirmed && import.meta.env.DEV && <div className="experience-compare">
        <StudyChoice name="experienceArt" label="경험 디자인" selected={art} select={setArt}
          options={historyOptions} />
      </div>}
      {!confirmed && <div className="profile-history-controls">
        {motion ? <label className="experience-motion-select" data-loop={style === 'motion-loop' || undefined}>
          <select aria-label="경험 디자인" name="experienceStyle" value={appearance}
            onChange={event => chooseAppearance(event.target.value as typeof appearance)}>
            {appearances.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
          </select>
        </label> : <div className="profile-history-appearance">
          <span aria-hidden="true">시안</span>
          <StudyChoice name="experienceStyle" label="경험 디자인" selected={appearance} select={chooseAppearance} options={appearances} />
        </div>}
        <StudyChoice name="experience" label="경험 보기 방식" selected={order} select={setOrder}
          options={[[ 'grouped', '분류별' ], [ 'recent', '최근순' ]]} />
        {hasMotionLayout && <label className="experience-motion-select experience-motion-layout-select">
          <select aria-label="경험 카드 배치" name="experienceMotionLayout" value={motionLayout}
            onChange={event => setMotionLayout(event.target.value as typeof motionLayout)}>
            {motionLayouts.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
          </select>
        </label>}
      </div>}
    </header>
    {concept ? <HistoryConcept kind={concept} categories={categories} /> : <div className="profile-history" data-layout={order} data-style={style}
      data-motion-layout={hasMotionLayout ? motionLayout : undefined}>
      {style === 'accordion' ? groups.map(({ title, items }, index) => <details className="profile-history-fold"
        key={title} open={index === 0}>
        <summary><strong>{title}</strong><span>{items.length}건</span></summary>
        <ExperienceList entries={items} withCategories={recent} />
      </details>) : motion && !recent ? <MotionHistory categories={categories} paper={paper}
          loop={style === 'motion-loop'} vertical={hasMotionLayout && motionLayout === 'rail'} />
        : media && !recent ? categories.map(({ title, items }) => (
        <article className="profile-history-feature" key={title}>
          <ExperienceMedia category={title} style={media} interactive />
          <div className="profile-history-feature-copy">
            <h4>{title}</h4>
            <ExperienceList entries={items} />
          </div>
        </article>
      )) : recent && !groupYears ? <ExperienceList entries={entries} withCategories media={media} />
        : groups.map(({ title, items }) => <div className="profile-history-group" key={title}>
          <h4>{title}</h4>
          <ExperienceList entries={items} withCategories={recent} />
        </div>)}
    </div>}
  </section>;
}
