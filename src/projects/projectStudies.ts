export const projectStudiesPath = '/visual-studies/projects/';
export const projectInteractionPath = `${projectStudiesPath}interaction/`;
export const projectRefinementPath = `${projectStudiesPath}refinements/`;

export const projectLayoutStudies = [
  { id: 'lead', title: '대표작으로 시작', description: '대표작 표지를 크게 펼치고, 나머지 작품은 아래에서 바로 골라요.' },
  { id: 'spread', title: '두 칼럼으로 보기', description: '큰 표지와 짧은 설명을 나란히 읽으며 여러 작품을 한눈에 훑어요.' },
  { id: 'strip', title: '표지 넘기기', description: '다음 표지가 살짝 보이는 가로 목록에서 작품을 한 장씩 넘겨요.' },
] as const;

export const projectInteractionStudies = [
  { id: 'lens', title: '원을 따라 보기', description: '손끝 사이의 원처럼, 움직이는 원 안에서 표지의 색과 디테일을 선명하게 봐요.' },
  { id: 'deck', title: '표지 꺼내기', description: '겹쳐 있는 표지를 누르면 앞으로 나오고, 아래에 해당 작품 설명이 바뀌어요.' },
  { id: 'fold', title: '목차 펼치기', description: '제목을 누르면 같은 자리에서 표지와 설명이 펼쳐져요.' },
  { id: 'orbit', title: '떠 있는 표지', description: '공중에 뜬 표지를 좌우로 돌리고, 보고 싶은 작품을 앞으로 데려와요.' },
  { id: 'seam', title: '맞닿는 두 표지', description: '두 작품 사이의 경계를 밀어서 같은 화면에서 표지를 비교해요.' },
  { id: 'trail', title: '스치는 표지', description: '목록을 훑으면 표지가 옆에 나타나고, 바뀌는 순간 이전 표지가 잠깐 겹쳐요.' },
] as const;

export const trailRefinements = [
  { id: 'trail-veil', title: '겹쳐지는 잔상', description: '이전 표지가 구름처럼 옅어지는 사이 새 표지가 겹쳐 들어와요.' },
  { id: 'trail-follow', title: '목록을 따라오는 표지', description: '선택한 제목의 높이에 맞춰 옆 표지가 위아래로 따라와요.' },
  { id: 'trail-film', title: '이어지는 필름', description: '현재 표지 위아래에 다른 작품의 가장자리가 보여요. 제목을 고르면 다음 장면이 이어져요.' },
] as const;

export const orbitRefinements = [
  { id: 'orbit-arc', title: '구름 능선을 도는 표지', description: '넓은 구름 능선 위에서 표지가 큰 호를 그리며 앞으로 나와요.' },
  { id: 'orbit-stream', title: '바람길을 타는 표지', description: '좌우로 당기면 표지가 사선으로 가로지르며 깊이와 높이가 함께 바뀌어요.' },
  { id: 'orbit-focus', title: '가까이 떠오르는 표지', description: '카메라가 작품 사이를 옆으로 움직이고, 선택한 표지가 한 겹 앞으로 떠올라요.' },
] as const;

export const projectRefinementStudies = [...trailRefinements, ...orbitRefinements] as const;
export const projectStudies = [...projectLayoutStudies, ...projectInteractionStudies, ...projectRefinementStudies] as const;

export type ProjectStudyLayout = (typeof projectStudies)[number]['id'];
export type OrbitProjectLayout = 'orbit' | (typeof orbitRefinements)[number]['id'];
export type TrailProjectLayout = 'trail' | (typeof trailRefinements)[number]['id'];

export function isOrbitLayout(layout: ProjectStudyLayout | undefined): layout is OrbitProjectLayout {
  return layout === 'orbit' || orbitRefinements.some(study => study.id === layout);
}

export function isTrailLayout(layout: ProjectStudyLayout): layout is TrailProjectLayout {
  return layout === 'trail' || trailRefinements.some(study => study.id === layout);
}
