export const portfolioResume = {
  name: '정의진',
  role: '프로덕트 디자이너',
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
  { category: '관련 경험', title: 'OO대 캡스톤 메타버스', detail: 'PPT·영상 제작' },
  { category: '관련 경험', title: '모 기업 용역제안서', detail: 'PPT 시안 디자인' },
  { category: '관련 경험', title: '모 기업 홈페이지', detail: '시안 디자인' },
  { category: '수상', title: '지역문화 기반 로컬 컨텐츠 아이디어톤', detail: '장려상' },
  { category: '수상', title: 'OO대 창업캠프', detail: '우수상' },
  { category: '수상', title: 'OO대 캡스톤', detail: '우수상' },
  { category: '자격증', title: '컴퓨터그래픽스기능사', date: '2020.07.17' },
  { category: '자격증', title: '웹디자인개발기능사', date: '2020.10.24' },
  { category: '자격증', title: '자동차 운전 면허증 2종 보통', date: '2025.08.19' },
  { category: '학력', title: '이젠아카데미 전문학원 위탁교육', date: '2020.12' },
  { category: '학력', title: '흥덕고등학교 졸업', date: '2021.02' },
  { category: '학력', title: 'OO대 입학', date: '2022.03' },
  { category: '학력', title: '서초구 UI/UX 부트캠프 최우수 수료', date: '2025.07' },
  { category: '학력', title: 'OO대 학사과정 졸업 예정', date: '2027.02' },
];
