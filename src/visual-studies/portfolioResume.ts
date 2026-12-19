export const portfolioResume = {
  name: '정의진',
  role: '프로덕트 디자이너',
  email: 'uijinnnn609@naver.com',
  // 캐릭터나 인물 사진으로 바꿀 때는 이 두 값만 고친다. 사람이 나오면 alt도 채운다.
  photo: { src: '/assets/visual-studies/hand-scenes/cloud-pass.webp', alt: '' },
  lead: '새로운 기술은 직접 써보고 판단합니다.',
  detail: 'UX/UI 디자인을 바탕으로 프론트엔드·백엔드와 기획을 배우고 있습니다. 제품이 만들어지는 전 과정을 이해하며 사용자의 관점과 기술적 실행력을 함께 키우고 있습니다.',
  tools: {
    design: ['Figma', 'Photoshop', 'Illustrator', 'ComfyUI', 'ChatGPT'],
    code: ['HTML', 'CSS', 'VS Code', 'IntelliJ IDEA', 'Git', 'GitHub', 'Claude'],
    review: ['Notion', 'Slack'],
  },
};

export const experienceCategories = ['관련 경험', '수상', '자격증', '학력'] as const;

export type ProfileExperience = {
  category: (typeof experienceCategories)[number];
  title: string;
  date?: string;
  period?: string;
  detail?: string;
};

export const resumeExperiences: ProfileExperience[] = [
  { category: '관련 경험', title: '대학 캡스톤 메타버스 프로젝트', detail: 'PPT·영상 제작' },
  { category: '관련 경험', title: '기업 용역 제안서', detail: 'PPT 시안 디자인' },
  { category: '관련 경험', title: '기업 홈페이지', detail: '시안 디자인' },
  { category: '수상', title: '지역문화 기반 로컬 콘텐츠 아이디어톤', detail: '장려상' },
  { category: '수상', title: '대학 창업캠프', detail: '우수상' },
  { category: '수상', title: '대학 캡스톤 디자인', detail: '우수상' },
  { category: '자격증', title: '컴퓨터그래픽스기능사', date: '2020.07.17' },
  { category: '자격증', title: '웹디자인개발기능사', date: '2020.10.24' },
  { category: '자격증', title: '자동차 운전 면허증 2종 보통', date: '2025.08.19' },
  // date는 최근순 정렬에, detail은 화면 표시에 쓴다.
  { category: '학력', title: '대학교 디자인 전공 (학사)', date: '2027.02', detail: '2021.03 – 2027.02 졸업 예정' },
  { category: '학력', title: '지자체 UI/UX 부트캠프 최우수 수료', date: '2025.07' },
  { category: '학력', title: '디자인 전문학원 위탁교육', date: '2020.12' },
];
