import { useState } from 'react';
import { handAssetsPath } from './studies';
import { StrengthMotion } from './StrengthMotion';
import { ProfileDetails } from './ProfileDetails';
import { ProductStrength } from './ProductStrength';
import { portfolioResume } from './portfolioResume';

const profileLayouts = [
  { id: 'line', title: '라인 리스트' },
  { id: 'graphic', title: '그래픽 카드' },
  { id: 'photo', title: '구름 화보' },
  { id: 'type', title: '큰 타이포' },
  { id: 'navy', title: '네이비 패널' },
  { id: 'hybrid', title: '구름 화보 + 그래픽 카드' },
] as const;

const strengths = [
  {
    id: 'explore',
    keyword: '탐색',
    title: '탐색 흐름 설계',
    description: '필요한 정보를 찾고 비교한 뒤 선택까지 이어지는 흐름을 설계합니다.',
  },
  {
    id: 'structure',
    keyword: '구조',
    title: 'UI 구조화',
    description: '화면마다 역할을 나누고 반복되는 버튼과 입력 요소에 규칙을 만듭니다.',
  },
  {
    id: 'coherence',
    keyword: '일관성',
    title: '시각적 일관성',
    // '여러 화면에서'가 줄 끝에서 갈라지지 않게 줄바꿈 없는 공백을 쓴다.
    description: '색과 서체, 이미지 기준을 정해 여러\u00a0화면에서 같은 인상을 잇습니다.',
  },
] as const;

type ProfileLayout = (typeof profileLayouts)[number]['id'];
type StrengthId = (typeof strengths)[number]['id'];
type StrengthStyle = 'line' | 'volume' | 'product';

const strengthStyles = [
  { id: 'line', title: '선형 모션' },
  { id: 'volume', title: '입체 도형' },
  { id: 'product', title: '제품 데모' },
] as const;

function StrengthIcon({ id }: { id: StrengthId }) {
  return <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {id === 'explore' && <>
      <circle cx="10" cy="35" r="3" />
      <path d="M13 35h8a6 6 0 0 0 0-12h-4a5 5 0 0 1 0-10h21m-7-7 7 7-7 7" />
      <path d="M29 35h9" strokeOpacity=".42" />
    </>}
    {id === 'structure' && <>
      <rect x="7" y="8" width="14" height="32" rx="2" />
      <rect x="26" y="8" width="15" height="13" rx="2" />
      <rect x="26" y="26" width="15" height="14" rx="2" />
      <path d="M11 13h6m-6 5h4" strokeOpacity=".5" />
    </>}
    {id === 'coherence' && <>
      <path d="m24 5 17 12-17 12L7 17 24 5Z" />
      <path d="m7 24 17 12 17-12m-34 7 17 12 17-12" />
      <path d="m17 17 7-5 7 5-7 5-7-5Z" strokeOpacity=".5" />
    </>}
  </svg>;
}

export function PortfolioProfile({ profileFirst, cloudAbove, confirmed }: { profileFirst: boolean; cloudAbove: boolean; confirmed: boolean }) {
  const [selectedLayout, setLayout] = useState<ProfileLayout>(() => {
    const requested = new URLSearchParams(window.location.search).get('profile');
    return profileLayouts.find(option => option.id === requested)?.id ?? (profileFirst ? 'hybrid' : 'line');
  });
  const [selectedStrengthStyle, setStrengthStyle] = useState<StrengthStyle>(() => {
    const requested = new URLSearchParams(window.location.search).get('strengthStyle');
    return strengthStyles.find(option => option.id === requested)?.id ?? 'line';
  });
  const layout = confirmed ? 'hybrid' : selectedLayout;
  const strengthStyle = confirmed ? 'product' : selectedStrengthStyle;
  const motionCards = layout === 'graphic' || layout === 'hybrid';

  function writeChoice(key: string, value: string) {
    const params = new URLSearchParams(window.location.search);
    params.set(key, value);
    const anchor = key === 'strengthStyle' ? 'profile-strengths' : 'about';
    window.history.replaceState(null, '', `?${params}#${anchor}`);
  }

  function select(next: ProfileLayout) {
    setLayout(next);
    writeChoice('profile', next);
  }

  function flowHref(order: 'about' | 'projects', cloud: boolean) {
    const params = new URLSearchParams(window.location.search);
    params.set('profile', layout);
    params.set('order', order);
    if (cloud) params.set('cloudPosition', 'about');
    else params.delete('cloudPosition');
    return `?${params}#about`;
  }

  return <section className="portfolio-about-study portfolio-profile" id="about" aria-labelledby="about-title" tabIndex={-1}>
    <div className="portfolio-profile-width">
      {!confirmed && <div className="portfolio-profile-settings">
        <fieldset className="portfolio-profile-options">
          <legend>소개 시안</legend>
          <div className="portfolio-profile-choices">
            {profileLayouts.map(option => <label key={option.id}>
              <input type="radio" name="portfolio-profile-layout" value={option.id} checked={layout === option.id}
                onChange={() => select(option.id)} />
              <span>{option.title}</span>
            </label>)}
          </div>
        </fieldset>
        <div className="portfolio-profile-flow-settings">
          <nav aria-labelledby="profile-order-label">
            <span className="portfolio-profile-option-label" id="profile-order-label">표시 순서</span>
            <div className="portfolio-profile-choices">
              <a href={flowHref('about', cloudAbove)} aria-current={profileFirst ? 'page' : undefined}>소개 먼저</a>
              <a href={flowHref('projects', false)} aria-current={profileFirst ? undefined : 'page'}>작품 먼저</a>
            </div>
          </nav>
          {profileFirst && <nav aria-labelledby="profile-cloud-label">
            <span className="portfolio-profile-option-label" id="profile-cloud-label">구름 위치</span>
            <div className="portfolio-profile-choices">
              <a href={flowHref('about', true)} aria-current={cloudAbove ? 'page' : undefined}>소개 상단</a>
              <a href={flowHref('about', false)} aria-current={cloudAbove ? undefined : 'page'}>작품 배경</a>
            </div>
          </nav>}
        </div>
      </div>}

      <div className="portfolio-profile-layout" data-profile-layout={layout}>
        <header className="portfolio-about-inner portfolio-profile-header">
          <div className="portfolio-profile-identity">
            {/* 확정 화면에서는 ABOUT 라벨만 보이고 '소개'는 스크린 리더에 남긴다. */}
            <h2 id="about-title" tabIndex={-1}>{confirmed ? <span className="sr-only">소개</span> : '소개'}</h2>
            <p className="portfolio-profile-name">
              <strong>{confirmed ? portfolioResume.name : '이름'}</strong>
              <span>{confirmed ? portfolioResume.role : 'UI/UX 디자인'}</span>
            </p>
            {!confirmed && <dl className="portfolio-about-contact portfolio-profile-contact">
              <dt>이메일</dt><dd>name@example.com</dd>
            </dl>}
          </div>
          <div className="portfolio-profile-introduction">
            <p className="portfolio-about-lead">{confirmed
              ? portfolioResume.lead
              : '복잡한 정보를 정리해 다음 행동이 보이는 화면을 설계합니다.'}</p>
            <p className="portfolio-about-detail">{confirmed
              ? portfolioResume.detail.split('. ').map((sentence, index, all) =>
                <span key={sentence}>{index < all.length - 1 ? `${sentence}. ` : sentence}</span>)
              : '사람들이 어디에서 멈추고 무엇을 확인하는지 살핀 뒤, 필요한 정보와 다음에 할 일을 가까이 배치합니다.'}</p>
            {profileFirst && <a className="portfolio-profile-work-link" href="#projects-title">작품 바로 보기 <span aria-hidden="true">↓</span></a>}
          </div>
          {(layout === 'photo' || layout === 'hybrid') && <img className="portfolio-profile-photo" src={confirmed ? portfolioResume.photo.src : `${handAssetsPath}cloud-pass.webp`}
            alt={confirmed ? portfolioResume.photo.alt : ''} width="1672" height="941" loading="lazy" />}
        </header>

        <div className="portfolio-profile-columns">
          <section id="profile-strengths" className="portfolio-strengths" data-strength-style={motionCards ? strengthStyle : undefined} aria-labelledby="profile-strengths-title">
            <div className="portfolio-strengths-heading">
              <h3 id="profile-strengths-title">강점</h3>
              {motionCards && !confirmed && <div className="portfolio-profile-choices" role="group" aria-label="강점 그래픽">
                {strengthStyles.map(option => <label key={option.id}>
                  <input type="radio" name="strength-style" value={option.id} checked={strengthStyle === option.id}
                    onChange={() => { setStrengthStyle(option.id); writeChoice('strengthStyle', option.id); }} />
                  <span>{option.title}</span>
                </label>)}
              </div>}
            </div>
            <ul className="portfolio-profile-list portfolio-strengths-list">
              {strengths.map(({ id, title, keyword, description }) => {
                const copy = <div className="portfolio-profile-strength-copy">
                  <h4>{layout === 'type' ? keyword : title}</h4>
                  <p>{description}</p>
                </div>;
                if (motionCards && strengthStyle === 'product') {
                  return <ProductStrength key={id} kind={id}>{copy}</ProductStrength>;
                }
                return <li key={id} className="portfolio-profile-strength" data-strength={id}>
                  <div className="portfolio-profile-mark" aria-hidden="true">
                    {motionCards ? <StrengthMotion kind={id} volume={strengthStyle === 'volume'} /> : <StrengthIcon id={id} />}
                  </div>
                  {copy}
                </li>;
              })}
            </ul>
          </section>
          <ProfileDetails confirmed={confirmed} />
        </div>
      </div>
    </div>
  </section>;
}
