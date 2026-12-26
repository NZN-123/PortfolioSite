export type Project = {
  slug?: string;
  title: string;
  description: string;
  /** 목록 한 줄에 들어가는 짧은 설명. description에 있는 내용만 줄여 쓴다. */
  summary: string;
  period?: string;
  role?: string;
  thumbnail: string;
  pdf: string;
};

// 작품을 더할 때는 이 배열에만 넣으면 목록·미리보기·뷰어에 함께 반영된다.
export const projects: Project[] = [
  {
    slug: 'workcheck',
    title: 'WORKCHECK',
    description: '아르바이트생과 사업주를 위한 출퇴근 기록 및 급여 계산 서비스.',
    summary: '아르바이트생과 사업주의 출퇴근 기록·급여 계산 서비스',
    period: '2025.12 – 2026.01 (2주)',
    role: '3인 팀 · 기획·디자인 33%',
    thumbnail: '/portfolios/pages/workcheck/1-1080.webp',
    pdf: '/portfolios/workcheck.pdf',
  },
  {
    slug: 'livere',
    title: 'LIVERE',
    description: '여행지를 고르기 전에 그곳에서 보낼 하루를 먼저 둘러보는 여행 서비스.',
    summary: '여행지에서 보낼 하루를 먼저 둘러보는 여행 서비스',
    period: '2026.09 – 11',
    role: '개인 · UX/UI · 웹/앱',
    thumbnail: '/portfolios/pages/livere/1-1080.webp',
    pdf: '/portfolios/livere.pdf',
  },
  {
    slug: 'home-ez',
    title: 'HOME EZ',
    description: '집 안의 환경과 기기를 한 화면에서 관리하는 AI 기반 스마트홈 서비스.',
    summary: '집 안 환경과 기기를 한 화면에서 관리하는 AI 스마트홈',
    period: '2025.03 – 05',
    role: '4인 팀 · UX 25% · UI 100%',
    thumbnail: '/portfolios/pages/home-ez/1-1080.webp',
    pdf: '/portfolios/home-ez.pdf',
  },
  {
    slug: 'leafit',
    title: 'LEAFIT',
    description: '몸 상태와 식단 목표에 맞춰 재료를 고르고 주문하는 맞춤형 샐러드 서비스.',
    summary: '몸 상태와 식단 목표에 맞춘 샐러드 주문 서비스',
    period: '2025.09',
    role: '개인 · UX/UI 100%',
    thumbnail: '/portfolios/pages/leafit/1-1080.webp',
    pdf: '/portfolios/leafit.pdf',
  },
];
