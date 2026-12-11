import * as THREE from 'three';
import { createLayerStudy } from './createLayerStudy';
import { createFoldStudy } from './createFoldStudy';
import { createStudyTextures } from './createStudyTextures';
import type { StudyMode } from './studyTypes';

export function createStudyPlayer(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setClearColor('#f0f1f7');
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  let textures;
  try { textures = createStudyTextures(); }
  catch (error) { renderer.dispose(); throw error; }
  const uniqueTextures = new Set([textures.result, textures.decision, textures.evidence, ...textures.projects]);
  uniqueTextures.forEach(texture => { texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); });
  const studies = { layers: createLayerStudy(textures), fold: createFoldStudy(textures) };
  let mode: StudyMode = 'layers', progress = 0, disposed = false;
  let width = 0, height = 0, renderCount = 0;
  const render = () => {
    if (disposed || width === 0 || height === 0) return;
    studies[mode].update(progress);
    renderer.render(studies[mode].scene, studies[mode].camera);
    renderCount++;
  };
  return {
    setMode(next: StudyMode) { mode = next; render(); },
    setProgress(next: number) { progress = Math.max(0, Math.min(1, next)); render(); },
    resize(w: number, h: number) {
      if (disposed || w < 1 || h < 1) return;
      width = w; height = h;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(w, h, false);
      Object.values(studies).forEach(study => study.resize(w / h));
      render();
    },
    getDiagnostics: () => ({ mode, progress, disposed, width, height, renderCount, memory: { ...renderer.info.memory }, study: studies[mode].getDiagnostics() }),
    dispose() {
      if (disposed) return;
      disposed = true;
      Object.values(studies).forEach(study => study.dispose());
      uniqueTextures.forEach(texture => texture.dispose());
      renderer.dispose();
    },
  };
}
