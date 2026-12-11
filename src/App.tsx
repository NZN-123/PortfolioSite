import { lazy, Suspense } from 'react';
import { ProjectGallery } from './projects/ProjectGallery';
import { IntroExperience } from './intro/IntroExperience';

const MotionLab = lazy(() => import('./motion-lab/MotionLab'));
const SculptureLab = lazy(() => import('./sculpture-lab/SculptureLab'));
const OpeningStudies = lazy(() => import('./opening-studies/OpeningStudies'));
const VisualStudies = lazy(() => import('./visual-studies/VisualStudies'));
const FinalPortfolio = lazy(() => import('./visual-studies/PortfolioAboutStudy'));

export function App() {
  const path = window.location.pathname.replace(/\/$/, '');
  const legacyOpening = import.meta.env.DEV && new URLSearchParams(window.location.search).has('opening');
  if (!path && !legacyOpening) {
    return <Suspense fallback={<div role="status" className="sr-only">포트폴리오를 불러오고 있어요</div>}>
      <FinalPortfolio />
    </Suspense>;
  }
  if (path === '/projects') return <main><ProjectGallery /></main>;
  if (path === '/visual-studies' || path.startsWith('/visual-studies/')) {
    return <Suspense fallback={<div role="status" className="sr-only">시안을 불러오고 있어요</div>}>
      <VisualStudies path={path} />
    </Suspense>;
  }
  if (path === '/motion-lab' || path === '/sculpture-lab' || path === '/opening-studies') {
    return <Suspense fallback={<div role="status" style={{ minHeight: '100svh', display: 'grid', placeItems: 'center', background: '#f0f1f7', color: '#263c35' }}>장면을 불러오고 있어요</div>}>
      {path === '/opening-studies' ? <OpeningStudies /> : path === '/sculpture-lab' ? <SculptureLab /> : <MotionLab />}
    </Suspense>;
  }
  return <IntroExperience />;
}
