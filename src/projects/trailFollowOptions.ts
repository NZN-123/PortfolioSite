import type { StudyProjectData } from './ProjectStudyMedia';

export const trailFollowPath = '/visual-studies/projects/trail-follow';
export const trailFollowComparisonPath = `${trailFollowPath}/compare`;

export const trailBackgrounds = [
  { id: 'sky', title: '하늘빛', description: '아이보리에서 옅은 하늘빛으로 이어지는 기존 배경.' },
  { id: 'paper', title: '따뜻한 종이', description: '따뜻한 백색과 옅은 모래색이 작품 표지의 색을 살려줘요.' },
  { id: 'cloud', title: '구름 여운', description: '손 장면의 구름이 큰 표지 뒤에서 은은하게 일렁여요.' },
  { id: 'dusk', title: '푸른 저녁', description: '짙은 청회색 위에서 밝은 글자와 표지에 시선이 모여요.' },
] as const;

export const trailMotions = [
  { id: 'follow', title: '목록 따라오기', description: '기존처럼 큰 표지가 선택한 행을 따라 위아래로 움직여요.' },
  { id: 'wipe', title: '옆으로 열기', description: '목록을 내려가면 왼쪽에서, 올라가면 오른쪽에서 새 표지가 열려요.' },
  { id: 'aperture', title: '원으로 열기', description: '손끝의 원을 닮은 작은 원이 커지면서 다음 표지를 드러내요.' },
  { id: 'expand', title: '썸네일 펼치기', description: '목록의 작은 표지가 큰 표지 자리로 가면서 펼쳐져요.' },
] as const;

export type TrailBackground = (typeof trailBackgrounds)[number]['id'];
export type TrailMotion = (typeof trailMotions)[number]['id'];
export type TrailBackgroundTransition = 'ivory' | 'fade';
export type TrailFollowOptions = {
  background: TrailBackground;
  motion: TrailMotion;
  backgroundTransition?: TrailBackgroundTransition;
  items?: StudyProjectData[];
  previewBesideRow?: boolean;
};

export const defaultTrailFollow: TrailFollowOptions = { background: 'sky', motion: 'follow' };

export function readTrailFollow(params: URLSearchParams, fallback = defaultTrailFollow): TrailFollowOptions {
  const background = trailBackgrounds.find(option => option.id === params.get('background'));
  const motion = trailMotions.find(option => option.id === params.get('motion'));
  return { background: background?.id ?? fallback.background, motion: motion?.id ?? fallback.motion };
}

export function trailFollowQuery(options: TrailFollowOptions) {
  return `background=${options.background}&motion=${options.motion}`;
}
