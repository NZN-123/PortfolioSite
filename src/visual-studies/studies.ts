export const studiesPath = '/visual-studies/';
export const handStudiesPath = `${studiesPath}hands/`;
export const cloudMotionPath = `${handStudiesPath}cloud-motion/`;
export const cloudMotionAssets = '/assets/visual-studies/cloud-motion/';
export const minimalStudyPath = `${studiesPath}minimal/`;
export const aboutStudyPath = `${studiesPath}about/`;
export const profileStudyPath = `${aboutStudyPath}resume/`;
export const handAssetsPath = '/assets/visual-studies/hand-scenes/';
export const cityPhoto = '/assets/backgrounds/type-city.webp';
const gardenPhoto = '/assets/backgrounds/garden.webp';

export const introStudies = [
  {
    id: 'type-window',
    title: '활자 창',
    description: '도시를 품은 글자가 커지며 거리로 들어갑니다.',
    image: cityPhoto,
  },
  {
    id: 'light-band',
    title: '빛의 띠',
    description: '정원의 수평선에서 한 줄의 빛이 열립니다.',
    image: gardenPhoto,
  },
  {
    id: 'photo-sequence',
    title: '사진 배열',
    description: '세 장의 풍경 중 가운데 사진 안으로 들어갑니다.',
    image: gardenPhoto,
  },
] as const;

export const exhibitionStudies = [
  {
    id: 'wall',
    title: '전시 벽',
    description: '한 벽에 걸린 세 작품을 훑고 원하는 표지를 가까이 봅니다.',
  },
  {
    id: 'focus',
    title: '작품 한 점',
    description: '목록에서 작품 하나를 골라 큰 표지로 감상합니다.',
  },
  {
    id: 'index',
    title: '작품 색인',
    description: '제목, 표지, 소개를 한 줄씩 읽고 바로 PDF를 엽니다.',
  },
] as const;

export type HandBackdrop = {
  id: string;
  title: string;
  description: string;
  preview?: string;
  portrait?: string;
  handSurface?: 'skin';
  cloudReveal?: boolean;
};

export const latestHandBackdrops: readonly HandBackdrop[] = [
  {
    id: 'roof-city',
    title: '도시의 지붕',
    description: '도시 블록을 수직으로 내려다보고, 도로 위에서 두 손이 만나요.',
  },
  {
    id: 'cloud-pass',
    title: '구름 사이',
    description: '서로 마주 보는 구름 틈에서 두 손이 모습을 드러내요.',
    portrait: `${handAssetsPath}cloud-pass-portrait.webp`,
    handSurface: 'skin',
    cloudReveal: true,
  },
];

export const handBackdrops: readonly HandBackdrop[] = [
  {
    id: 'monolith',
    title: '빈 전시장',
    description: '깊은 콘크리트 공간에 빛 한 줄이 들어와요.',
    preview: `${handAssetsPath}monolith.webp`,
  },
  {
    id: 'museum',
    title: '작품이 걸린 전시장',
    description: '콘크리트 벽에 걸린 LIVERE, CURIT, Studio YU를 만나보세요.',
    preview: `${handAssetsPath}museum.webp`,
    portrait: `${handAssetsPath}museum-portrait.webp`,
  },
  { id: 'tide', title: '검은 해안', description: '검은 모래와 파도의 경계를 위에서 내려다봐요.' },
  { id: 'ink', title: '물속의 잉크', description: '남색 잉크가 물속에서 천천히 퍼진 순간이에요.' },
  { id: 'print', title: '붉은 판화', description: '주홍과 자주색 면이 사선으로 맞물려요.' },
] as const;

export const handStudyOpenings = [introStudies[0], introStudies[1]] as const;

export const cloudMotionStudies = [
  { id: 'still-photo', title: '사진 누끼', description: '사진 속 구름에 손이 가려졌다가, 손가락부터 모습을 드러내요.' },
  { id: 'ripple-photo', title: '일렁이는 사진 누끼', description: '구름은 제자리에 있고, 가장자리의 결이 천천히 일렁여요.' },
  { id: 'drift-photo', title: '살짝 움직이는 누끼', description: '손이 나올 때 앞쪽 구름이 바깥으로 조금 밀려요.' },
  { id: 'blender-volume', title: 'Blender 볼륨', description: 'Blender에서 렌더한 얇은 구름이 손 앞을 스쳐요.' },
] as const;

export type CloudOverlay = (typeof cloudMotionStudies)[number]['id'];
export type IntroStudy = (typeof introStudies)[number];
export type ExhibitionStudy = (typeof exhibitionStudies)[number];
