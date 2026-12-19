import { lazy, Suspense } from 'react';
import FinalPortfolio from './portfolio/FinalPortfolio';

const DevRoutes = import.meta.env.DEV ? lazy(() => import('./dev/DevRoutes')) : null;

export function App() {
  if (import.meta.env.DEV && DevRoutes) {
    const path = window.location.pathname.replace(/\/$/, '');
    const legacyOpening = new URLSearchParams(window.location.search).has('opening');
    if (path || legacyOpening) {
      return <Suspense fallback={<div role="status" className="sr-only">장면을 불러오고 있어요</div>}>
        <DevRoutes path={path} />
      </Suspense>;
    }
  }
  return <FinalPortfolio />;
}
