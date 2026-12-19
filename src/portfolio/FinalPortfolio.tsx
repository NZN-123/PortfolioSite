import { IntroExperience } from '../intro/IntroExperience';
import { ProjectRowVariantContext } from '../projects/projectRowVariant';
import { ContactFooter } from '../visual-studies/ContactFooter';
import { ExperienceLedger } from '../visual-studies/ExperienceVariants';
import { ProductStrength } from '../visual-studies/ProductStrength';
import { SkillLaptopScroll } from '../visual-studies/SkillLaptop';
import { portfolioResume } from '../visual-studies/portfolioResume';
import { handStudyOpenings, latestHandBackdrops } from '../visual-studies/studies';
import '../visual-studies/portfolio-about-study.css';
import '../visual-studies/profile-details.css';
import '../visual-studies/portfolio-additions.css';
import '../styles/cloud-theme.css';
import '../styles/typography-variants.css';
import '../styles/section-detail.css';

const cloudBackdrop = latestHandBackdrops.find(backdrop => backdrop.id === 'cloud-pass');

const strengths = [
  {
    id: 'explore',
    title: '탐색 흐름 설계',
    description: '필요한 정보를 찾고 비교한 뒤 선택까지 이어지는 흐름을 설계합니다.',
  },
  {
    id: 'structure',
    title: 'UI 구조화',
    description: '화면마다 역할을 나누고 반복되는 버튼과 입력 요소에 규칙을 만듭니다.',
  },
  {
    id: 'coherence',
    title: '시각적 일관성',
    description: '색과 서체, 이미지 기준을 정해 여러\u00a0화면에서 같은 인상을 잇습니다.',
  },
] as const;

const laptopSteps = [
  { kind: 'design' as const, tools: portfolioResume.tools.design },
  { kind: 'code' as const, tools: portfolioResume.tools.code },
  { kind: 'review' as const, tools: portfolioResume.tools.review },
];

export default function FinalPortfolio() {
  const profile = <section className="portfolio-about-study portfolio-profile" id="about" aria-labelledby="about-title" tabIndex={-1}>
    <div className="portfolio-profile-width">
      <div className="portfolio-profile-layout" data-profile-layout="hybrid">
        <header className="portfolio-about-inner portfolio-profile-header">
          <div className="portfolio-profile-identity">
            <h2 id="about-title" tabIndex={-1}><span className="sr-only">소개</span></h2>
            <p className="portfolio-profile-name">
              <strong>{portfolioResume.name}</strong>
              <span>{portfolioResume.role}</span>
            </p>
          </div>
          <div className="portfolio-profile-introduction">
            <p className="portfolio-about-lead">{portfolioResume.lead}</p>
            <p className="portfolio-about-detail">
              {portfolioResume.detail.split('. ').map((sentence, index, all) =>
                <span key={sentence}>{index < all.length - 1 ? `${sentence}. ` : sentence}</span>)}
            </p>
            <a className="portfolio-profile-work-link" href="#projects-title">작품 바로 보기 <span aria-hidden="true">↓</span></a>
          </div>
          <img className="portfolio-profile-photo" src={portfolioResume.photo.src} alt={portfolioResume.photo.alt}
            width="1672" height="941" loading="lazy" decoding="async" />
        </header>

        <div className="portfolio-profile-columns">
          <section id="profile-strengths" className="portfolio-strengths" data-strength-style="product" aria-labelledby="profile-strengths-title">
            <div className="portfolio-strengths-heading">
              <h3 id="profile-strengths-title">강점</h3>
            </div>
            <ul className="portfolio-profile-list portfolio-strengths-list">
              {strengths.map(({ id, title, description }) => <ProductStrength key={id} kind={id}>
                <div className="portfolio-profile-strength-copy">
                  <h4>{title}</h4>
                  <p>{description}</p>
                </div>
              </ProductStrength>)}
            </ul>
          </section>

          <section className="profile-detail" id="profile-skills" aria-labelledby="profile-skills-title">
            <header className="profile-detail-head">
              <h3 id="profile-skills-title">스킬</h3>
            </header>
            <SkillLaptopScroll steps={laptopSteps} theme="light" transition="windows" reviewMode="checklist"
              copyVersion="updated" motionVersion="updated" />
          </section>

          <section className="profile-detail" id="profile-experience" aria-labelledby="profile-experience-title">
            <header className="profile-detail-head">
              <h3 id="profile-experience-title">경험</h3>
            </header>
            <ExperienceLedger />
          </section>
        </div>
      </div>
    </div>
  </section>;

  return <ProjectRowVariantContext value="p2">
    <div className="study-intro-preview study-about-preview" data-refined-opening="" data-profile-first=""
      data-cloud-theme="" data-typo="product" data-intro="i1" data-proj="p2">
      <IntroExperience pageGround="white" study={handStudyOpenings[0]} handBackdrop={cloudBackdrop}
        cloudOverlay="ripple-photo" projectLayout="trail-follow"
        trailOptions={{ background: 'sky', motion: 'aperture', previewBesideRow: true }}
        refinedTypeWindow identity={`${portfolioResume.name} · ${portfolioResume.role}`}
        aboutHref="#about" revealContent={profile} revealCloud>
        <ContactFooter email={portfolioResume.email} />
      </IntroExperience>
    </div>
  </ProjectRowVariantContext>;
}
