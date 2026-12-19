import { useState } from 'react';
import { IntroExperience } from '../intro/IntroExperience';
import { projects } from '../projects/projects';
import { ProjectRowVariantContext } from '../projects/projectRowVariant';
import type { TrailBackgroundTransition } from '../projects/trailFollowOptions';
import { StudyChoice, useStudyChoice } from './StudyChoice';
import { PortfolioProjectStudies } from './PortfolioProjectStudies';
import { PortfolioProfile } from './PortfolioProfile';
import { portfolioResume } from './portfolioResume';
import { handStudyOpenings, latestHandBackdrops } from './studies';
import { ContactFooter } from './ContactFooter';
import { ExperienceVariantContext } from './ExperienceVariants';
import './portfolio-about-study.css';
import './portfolio-additions.css';
import '../styles/cloud-theme.css';
import '../styles/typography-variants.css';
import '../styles/section-detail.css';

const pageGrounds = [{ id: 'white', title: '흰색' }, { id: 'ivory', title: '아이보리' }] as const;
type PageGround = (typeof pageGrounds)[number]['id'];

const projectLayouts = [
  ['current', '기존 배치'],
  ['grid', '표지 그리드'],
  ['featured', '대표작 강조'],
  ['spread', '교차 배치'],
  ['index', '간결한 목차'],
] as const;
const projectLayoutIds = projectLayouts.map(([id]) => id);

const projectBackgrounds = [
  { id: 'ivory', title: '아이보리 통일' },
  { id: 'fade', title: '하늘빛 연결' },
] as const;

export function PortfolioAboutStudy({ detailed = false, profileFirst = false, cloudAbove = false, confirmed = false }: {
  detailed?: boolean;
  profileFirst?: boolean;
  cloudAbove?: boolean;
  confirmed?: boolean;
}) {
  const [selectedProjectLayout, setProjectLayout] = useStudyChoice('portfolioProjects', projectLayoutIds, 'current', 'projects-title');
  const projectLayout = confirmed ? 'current' : selectedProjectLayout;
  const [projectBackground, setProjectBackground] = useState<TrailBackgroundTransition>(() =>
    new URLSearchParams(window.location.search).get('projectGround') === 'ivory' ? 'ivory' : 'fade');

  const [selectedGround, setGround] = useState<PageGround | undefined>(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get('pageGround');
    if (requested === 'white' || requested === 'ivory') return requested;
    if (detailed && (params.get('strengthStyle') === 'product' || !params.has('projectGround'))) return 'white';
  });
  const [preview, setPreview] = useState<PageGround>();
  const ground = confirmed ? 'white' : selectedGround;
  function chooseGround(next: PageGround) {
    setGround(next);
    setPreview(undefined);
    const url = new URL(window.location.href);
    url.searchParams.set('pageGround', next);
    window.history.replaceState(window.history.state, '', url);
  }

  function selectProjectBackground(next: TrailBackgroundTransition) {
    setProjectBackground(next);
    const params = new URLSearchParams(window.location.search);
    params.set('projectGround', next);
    window.history.replaceState(null, '', `?${params}${window.location.hash}`);
  }

  const profile = detailed ? <PortfolioProfile profileFirst={profileFirst} cloudAbove={cloudAbove} confirmed={confirmed} /> : <section className="portfolio-about-study" id="about" aria-labelledby="about-title" tabIndex={-1}>
    <div className="portfolio-about-inner">
      <h2 id="about-title">소개</h2>
      <div className="portfolio-about-copy">
        <p className="portfolio-about-lead">낯선 서비스에서도 다음에 무엇을 할지 보이는 화면을 설계합니다.</p>
        <p className="portfolio-about-detail">여행지에서 보낼 하루를 먼저 그려보는 경험과 브랜드의 시각 언어를 제품 탐색 화면까지 잇는 흐름을 작업했습니다.</p>
        <dl className="portfolio-about-contact">
          <dt>이메일</dt>
          <dd>name@example.com</dd>
        </dl>
      </div>
    </div>
  </section>;
  return <>
    {detailed && !confirmed && <div className="page-ground-picker" role="group" aria-label="전체 배경" onPointerLeave={() => setPreview(undefined)}>
      <span aria-hidden="true">전체 배경</span>
      {pageGrounds.map(({ id, title }) => <label key={id}
        onPointerEnter={event => { if (event.pointerType === 'mouse') setPreview(id); }}>
        <input className="sr-only" type="radio" name="page-ground" value={id} checked={ground === id}
          onChange={() => chooseGround(id)} />
        <span>{title}</span>
      </label>)}
    </div>}
    <IntroExperience pageGround={confirmed ? ground : preview ?? ground} study={handStudyOpenings[0]} handBackdrop={latestHandBackdrops.find(backdrop => backdrop.id === 'cloud-pass')}
      cloudOverlay="ripple-photo" projectLayout="trail-follow"
      trailOptions={{
        background: cloudAbove ? 'sky' : 'cloud', motion: 'aperture',
        previewBesideRow: detailed && projectLayout === 'current',
        backgroundTransition: cloudAbove && !ground ? projectBackground : undefined,
      }}
      projectContent={detailed && projectLayout !== 'current' ?
        <PortfolioProjectStudies layout={projectLayout} items={projects} /> : undefined}
      projectControls={<>
        {detailed && !confirmed && <div className="portfolio-project-controls">
          <div className="portfolio-project-picker">
            <span aria-hidden="true">배치</span>
            <StudyChoice name="portfolioProjects" label="프로젝트 배치" selected={projectLayout} select={setProjectLayout}
              options={projectLayouts} />
            <select aria-label="프로젝트 배치" value={projectLayout}
              onChange={event => {
                const layout = projectLayoutIds.find(id => id === event.target.value);
                if (layout) setProjectLayout(layout);
              }}>
              {projectLayouts.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
        </div>}
        {cloudAbove && !ground && <div className="portfolio-project-background" role="group" aria-labelledby="project-background-label">
        <span className="portfolio-profile-option-label" id="project-background-label">작품 바탕</span>
        <div className="portfolio-profile-choices">
          {projectBackgrounds.map(option => <label key={option.id}>
            <input type="radio" name="portfolio-project-background" value={option.id} checked={projectBackground === option.id}
              onChange={() => selectProjectBackground(option.id)} />
            <span>{option.title}</span>
          </label>)}
        </div>
      </div>}</>}
      refinedTypeWindow identity={confirmed ? `${portfolioResume.name} · ${portfolioResume.role}` : '이름 · UI/UX 디자인'}
      aboutHref="#about" revealContent={profileFirst ? profile : undefined} revealCloud={cloudAbove}>
      {!profileFirst && profile}
      {confirmed && <ContactFooter email={portfolioResume.email} />}
    </IntroExperience>
  </>;
}

export default function FinalPortfolio() {
  return <ExperienceVariantContext value="ledger">
    <ProjectRowVariantContext value="p2">
      <div className="study-intro-preview study-about-preview" data-refined-opening="" data-profile-first=""
        data-cloud-theme="" data-typo="product" data-intro="i1" data-proj="p2">
        <PortfolioAboutStudy detailed profileFirst cloudAbove confirmed />
      </div>
    </ProjectRowVariantContext>
  </ExperienceVariantContext>;
}
