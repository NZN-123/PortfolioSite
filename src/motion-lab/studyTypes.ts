import type * as THREE from 'three';

export type StudyMode = 'layers' | 'fold';
export type StudyTextures = {
  result: THREE.Texture;
  decision: THREE.Texture;
  evidence: THREE.Texture;
  projects: [THREE.Texture, THREE.Texture, THREE.Texture];
};
export type MotionStudy = {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  update: (progress: number) => void;
  resize: (aspect: number) => void;
  dispose: () => void;
  getDiagnostics: () => Record<string, unknown>;
};
