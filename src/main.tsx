import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { ProjectReaderProvider } from './projects/ProjectReader';
import './styles/globals.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode><ProjectReaderProvider><App /></ProjectReaderProvider></StrictMode>,
);
