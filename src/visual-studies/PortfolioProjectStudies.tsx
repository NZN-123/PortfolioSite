import { CoverImage, PdfLink, ProjectArrow } from '../projects/ProjectStudyMedia';
import type { StudyProjectData } from '../projects/ProjectStudyMedia';
import './portfolio-project-studies.css';

export function PortfolioProjectStudies({ layout, items }: {
  layout: 'grid' | 'featured' | 'spread' | 'index';
  items: StudyProjectData[];
}) {
  return <ul className="portfolio-projects" data-gallery-layout={layout} aria-label="프로젝트 목록">
    {items.map(project => (
      <li key={project.pdf}>
        <PdfLink project={project} className="portfolio-project-entry">
          <div className="portfolio-project-cover"><CoverImage project={project} /></div>
          <div className="portfolio-project-caption">
            <h3>{project.title}</h3>
            <p>{project.description}</p>
            <span className="portfolio-project-open">PDF 보기 <ProjectArrow /></span>
          </div>
        </PdfLink>
      </li>
    ))}
  </ul>;
}
