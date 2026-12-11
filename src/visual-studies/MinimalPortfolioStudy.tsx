import { projects } from '../projects/projects';
import { PdfLink } from '../projects/ProjectStudyMedia';
import { handStudiesPath, studiesPath } from './studies';
import './minimal-study.css';

function PdfArrow() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M4 12 12 4M5 4h7v7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function MinimalPortfolioStudy() {
  const featured = projects.find(project => project.pdf === '/portfolios/livere.pdf') ?? projects[0];
  const otherWorks = projects.filter(project => project !== featured);
  const livereScreen = featured.pdf === '/portfolios/livere.pdf';

  return (
    <main className="minimal-study">
      <header className="minimal-study-header">
        <a className="minimal-study-brand" href={studiesPath}>시안 비교</a>
        <nav aria-label="미니멀 포트폴리오">
          <a href="#works">작품 목록</a>
          <a href={handStudiesPath}>손 장면 시안 <PdfArrow /></a>
        </nav>
      </header>

      <section className="minimal-study-hero" aria-labelledby="minimal-study-title">
        <div className="minimal-study-intro">
          <h1 id="minimal-study-title" lang="en">Product<br />Design.</h1>
          <p>여행지와 맛집을 발견하고, 브랜드의 제품을 고르는 경험을 설계합니다.</p>
        </div>
        <article id="featured" className="minimal-study-featured" aria-labelledby="minimal-featured-title">
          <PdfLink className="minimal-featured-link" project={featured}>
            <figure className="minimal-study-art">
              <img src={livereScreen ? '/assets/projects/livere/discovery-desktop.jpg' : featured.thumbnail}
                width={livereScreen ? 1300 : 1200} height={livereScreen ? 626 : 675}
                alt={livereScreen ? 'LIVERE 여행 서비스의 발견 화면' : ''} fetchPriority="high" />
            </figure>
            <div className="minimal-featured-caption">
              <div>
                <h2 id="minimal-featured-title" lang="en">{featured.title}</h2>
                <p>{featured.description}</p>
              </div>
              <span className="minimal-study-pdf">PDF 보기 <PdfArrow /></span>
            </div>
          </PdfLink>
        </article>
      </section>

      <section id="works" className="minimal-study-works" aria-labelledby="minimal-works-title">
        <h2 id="minimal-works-title">작품 목록</h2>
        <ul>
          {otherWorks.map(project => (
            <li key={project.pdf}>
              <PdfLink className="minimal-project-link" project={project}>
                <img src={project.thumbnail} alt="" width="1200" height="675" loading="lazy" />
                <div>
                  <h3 lang="en">{project.title}</h3>
                  <p>{project.description}</p>
                </div>
                <span className="minimal-project-action">PDF 보기 <PdfArrow /></span>
              </PdfLink>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
