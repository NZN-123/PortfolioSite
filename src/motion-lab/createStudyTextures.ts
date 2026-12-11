import * as THREE from 'three';
import type { StudyTextures } from './studyTypes';

const FONT = '"Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const INK = '#263c35', BLUE = '#0047ff';

function panel(draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200; canvas.height = 800;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Canvas2D is unavailable');
  c.fillStyle = '#fff'; c.fillRect(0, 0, 1200, 800);
  draw(c);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function text(c: CanvasRenderingContext2D, value: string, x: number, y: number, size: number, color = INK, weight = 500) {
  c.fillStyle = color; c.font = `${weight} ${size}px ${FONT}`; c.fillText(value, x, y);
}
function box(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, radius = 14) {
  c.beginPath(); c.roundRect(x, y, w, h, radius); c.fillStyle = color; c.fill();
}
function header(c: CanvasRenderingContext2D, title: string, index: string) {
  text(c, title, 64, 87, 31, INK, 650);
  text(c, index, 1010, 87, 24, '#65756e');
  c.fillStyle = '#e1e6e5'; c.fillRect(64, 119, 1072, 2);
}
function cover(c: CanvasRenderingContext2D, variant: number) {
  const colors = ['#e9edff', '#e3eee8', '#e8edf3'];
  const titles = ['탐색의 시작', '서로의 연결', '생각의 정리'];
  header(c, 'PROJECT ' + String.fromCharCode(65 + variant), '가상 화면');
  text(c, titles[variant], 64, 213, 62, INK, 700);
  text(c, '모션을 비교하기 위한 인터페이스 예시', 67, 263, 25, '#65756e');
  box(c, 64, 302, 720, 423, colors[variant], 24);
  box(c, 820, 302, 316, 196, '#f4f6f5', 22);
  box(c, 820, 528, 316, 197, '#f4f6f5', 22);
  if (variant === 0) {
    c.strokeStyle = '#a9b4dc'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(110, 622); c.bezierCurveTo(230, 333, 440, 720, 693, 405); c.stroke();
    for (const [x, y] of [[158, 544], [409, 548], [640, 462]]) {
      c.fillStyle = BLUE; c.beginPath(); c.arc(x, y, 18, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 6, 0, Math.PI * 2); c.fill();
    }
    box(c, 110, 338, 312, 62, '#fff', 31);
    text(c, '어디로 가볼까요?', 139, 378, 25);
  } else if (variant === 1) {
    const points = [[272, 424], [569, 421], [422, 617]];
    c.strokeStyle = '#a2b9ac'; c.lineWidth = 6;
    c.beginPath(); c.moveTo(points[0][0], points[0][1]);
    c.lineTo(points[1][0], points[1][1]); c.lineTo(points[2][0], points[2][1]); c.closePath(); c.stroke();
    points.forEach(([x, y], i) => {
      c.fillStyle = i === 1 ? BLUE : '#fff'; c.beginPath(); c.arc(x, y, 58, 0, Math.PI * 2); c.fill();
      text(c, ['나', '우리', '함께'][i], x - 22, y + 10, 25, i === 1 ? '#fff' : INK);
    });
  } else {
    [0, 1, 2].forEach(i => {
      box(c, 114 + i * 210, 354 + i * 28, 176, 273, i === 1 ? BLUE : '#fff', 16);
      text(c, ['관찰', '판단', '설계'][i], 141 + i * 210, 405 + i * 28, 28, i === 1 ? '#fff' : INK, 650);
      [0, 1, 2].forEach(n => box(c, 141 + i * 210, 440 + i * 28 + n * 36, 111 - n * 12, 10, i === 1 ? '#bccbff' : '#c4cfcb', 5));
    });
  }
  text(c, '한 장의 화면', 850, 356, 28, INK, 600);
  text(c, '입체 공간에 놓고', 850, 405, 25, '#65756e');
  text(c, '흐름을 살펴봅니다', 850, 444, 25, '#65756e');
  box(c, 849, 568, 154, 47, BLUE, 23);
  text(c, '화면 보기', 872, 601, 24, '#fff');
  text(c, '가상 콘텐츠', 850, 674, 23, '#65756e');
}

export function createStudyTextures(): StudyTextures {
  const projects: StudyTextures['projects'] = [panel(c => cover(c, 0)), panel(c => cover(c, 1)), panel(c => cover(c, 2))];
  const decision = panel(c => {
    header(c, '설계 결정', '두 번째 층');
    text(c, '무엇을 왜 바꿨는가', 64, 218, 61, INK, 700);
    text(c, '완성 화면 아래에 판단의 과정을 놓습니다.', 67, 269, 27, '#65756e');
    ['관찰에서 출발하기', '대안을 비교하기', '하나의 이유로 연결하기'].forEach((s, i) => {
      box(c, 64, 319 + i * 124, 1072, 98, i === 1 ? '#e9edff' : '#f4f6f5');
      c.fillStyle = BLUE; c.beginPath(); c.arc(109, 367 + i * 124, 8, 0, Math.PI * 2); c.fill();
      text(c, s, 143, 379 + i * 124, 31, INK, 600);
    });
    text(c, '가상 콘텐츠 · 실제 프로젝트 자료로 교체할 영역', 66, 755, 22, '#65756e');
  });
  const evidence = panel(c => {
    header(c, '판단의 근거', '세 번째 층');
    text(c, '화면 뒤에 남은 생각', 64, 218, 61, INK, 700);
    text(c, '실제 관찰과 자료가 들어갈 자리입니다.', 67, 269, 27, '#65756e');
    ['관찰', '비교', '확인'].forEach((s, i) => {
      box(c, 64 + i * 365, 327, 342, 345, ['#e3eee8', '#e9edff', '#e8edf3'][i], 20);
      text(c, s, 93 + i * 365, 386, 34, INK, 650);
      [0, 1, 2, 3].forEach(n => box(c, 93 + i * 365, 434 + n * 39, 262 - (n % 2) * 54, 12, '#aebeb7', 6));
    });
    text(c, '모션 검토용 예시이며 리서치 결과가 아닙니다.', 66, 751, 24, '#65756e');
  });
  return { result: projects[0], decision, evidence, projects };
}
