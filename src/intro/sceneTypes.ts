export type ScenePoint = {
  x: number;
  y: number;
  visible: boolean;
  world: [number, number, number];
};

export type HandSceneDiagnostics = {
  loaded: boolean;
  disposed: boolean;
  activeSceneCount: number;
  width: number;
  height: number;
  pixelRatio: number;
  clipTime: number;
  clipDuration: number;
  cameraCount: number;
  skinCount: number;
  triangleCount: number;
  contactDistance: number;
  contacts: { mine: ScenePoint; company: ScenePoint };
  middleJointQuaternions: {
    mine: [number, number, number, number];
    company: [number, number, number, number];
  };
};

export type HandSceneOptions = {
  canvas: HTMLCanvasElement;
  modelUrl?: string;
  surface?: 'skin';
  cloudReveal?: boolean;
  signal?: AbortSignal;
  onReady?: (diagnostics: HandSceneDiagnostics) => void;
  onError?: (error: Error, stage: string) => void;
};

export type HandSceneController = {
  getScreenContacts: () => HandSceneDiagnostics['contacts'];
  setClipTime: (seconds: number) => void;
  resize: (width: number, height: number) => void;
  render: () => void;
  dispose: () => void;
  getDiagnostics: () => HandSceneDiagnostics;
};
