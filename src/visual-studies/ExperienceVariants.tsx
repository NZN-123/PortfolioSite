import { createContext } from 'react';
import { experienceCategories, resumeExperiences } from './portfolioResume';
import type { ProfileExperience } from './portfolioResume';
import './experience-variants.css';

export type ExperienceVariant = 'ledger';
export const ExperienceVariantContext = createContext<ExperienceVariant>('ledger');

const entries = [...resumeExperiences].sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
const groups = experienceCategories.map(category => ({
  category,
  items: entries.filter(entry => entry.category === category),
}));
const unitOf = (category: ProfileExperience['category']) => category === '자격증' ? '종' : '건';
const metaOf = (item: ProfileExperience) => item.detail ?? item.date;

/* 확정 경험 섹션: E2 원장 펼침 */
export function ExperienceLedger() {
  return <div className="xp" data-experience="ledger">
    <div className="xp-ledger">
      {groups.map(({ category, items }) => <section key={category}>
        <h4>{category} <span>{items.length}{unitOf(category)}</span></h4>
        <ul className="xp-rows">
          {items.map(item => <li key={item.title}>
            <strong>{item.title}</strong><span className="xp-meta">{metaOf(item)}</span>
          </li>)}
        </ul>
      </section>)}
    </div>
  </div>;
}

export function ExperienceVariants() {
  return <ExperienceLedger />;
}
