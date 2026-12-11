# 정의진 포트폴리오

`/`에서 인트로를 시작해 소개, 강점, 스킬, 경험, 프로젝트를 순서대로 볼 수 있습니다. 최종 화면은 프로젝트의 기존 배치와 스킬의 새 모션·새 문구를 사용합니다.

로컬 개발 서버에서 `/visual-studies/`와 `/opening-studies/`를 열면 이전 시안을 볼 수 있습니다. `/?opening=space#intro`에는 이전 우주 인트로가 있습니다.

`/?opening=type#intro`에서는 건축 사진을 작은 문자로 그린 ‘타이포 도시’ 시안을 볼 수 있습니다. 포인터 주변의 문자만 흩어지고, 스크롤하면 같은 사진이 드러나 두 손과 프로젝트 목록으로 이어집니다.

`/#projects-title`에서 프로젝트 목록을 바로 열 수 있습니다. 각 카드는 페이지 미리보기가 있는 PDF 뷰어를 엽니다.

워크체크, 리베어, 홈이즈, 리핏, 포트폴리오 페이지 PDF는 `public/portfolios/`에 있습니다. 카드 순서·제목·소개·파일 경로는 `src/projects/projects.ts`에서 관리합니다.

로컬 `/motion-lab/`에서 ‘생각의 단면’과 ‘접혀 있던 포트폴리오’의 10초 Three.js 모션을 재생·역방향·슬라이더로 비교할 수 있습니다. 구현·검수 범위는 `research/threejs-directions-2026-11-10/MOTION-LAB.md`에 기록합니다.

`/sculpture-lab/`에서는 기존 손 GLB에서 새 리본 조형으로 이어지는 12초 장면과 세 가지 재질을 비교할 수 있습니다. 조형 제안과 도구 조사, 제작 기록은 `research/sculpture-direction-2026-11-11/README.md`에 있습니다.

## 실행

Node.js는 Vite 8이 지원하는 버전을 사용하세요. 이 프로젝트는 Node 26.0.0 / npm 11.12.1에서 확인했습니다.

```bash
npm ci
npm run dev -- --port 5173 --strictPort
```

브라우저에서 http://127.0.0.1:5173/ 을 엽니다. HTML 파일을 직접 더블 클릭하면 GLB와 모듈을 불러올 수 없으므로 로컬 서버를 사용합니다.

```bash
npm run build
npm run preview -- --port 4173 --strictPort
```

`dist/`가 정적 호스팅용 결과물입니다. 현재 자산 경로는 도메인 루트(`/`) 배포 기준입니다. 하위 경로에 배포하려면 Vite base와 자산 URL을 함께 조정해야 합니다.

## Vercel 배포

1. 프로젝트 소스와 `public/`을 개인 GitHub 저장소에 올립니다.
2. Vercel에서 **Add New → Project**를 열고 해당 저장소를 가져옵니다.
3. 프로젝트 루트에서 **Vite** 프리셋, `npm run build`, 출력 폴더 `dist`를 확인한 뒤 배포합니다. 이 값은 `vercel.json`에 들어 있습니다.

PDF 원본 다섯 개를 함께 배포하므로 GitHub 연동으로 올리는 경로를 사용합니다. [Vercel GitHub 연동 안내](https://vercel.com/docs/git/vercel-for-github) · [Vercel CLI 업로드 한도](https://vercel.com/docs/limits#static-file-uploads)

## 구성

| 파일 | 역할 |
| --- | --- |
| `src/intro/IntroExperience.tsx` | DOM 합성, 로딩·오류·접근성 상태 |
| `src/intro/introConfig.ts` | 구간별 진행률, 접촉·후퇴 타이밍 |
| `src/intro/createIntroTimeline.ts` | 네이티브 스크롤과 GSAP ScrollTrigger |
| `src/intro/createSpaceBackdrop.ts` | 화면 해상도에 맞춰 직접 그리는 정적 우주 배경 |
| `src/intro/createHandScene.ts` | Three.js, GLB 관절·카메라, 렌더링·정리 |
| `src/styles/intro.css` | Figma 질감·빛·원형 공개·화면 배치 |
| `public/assets/` | 실제 배포되는 모델·배경·Figma SVG·대체 화면 |

React + TypeScript + Vite, Three.js, GSAP, 일반 CSS를 사용합니다. `package-lock.json`에 의존성을 고정했습니다. 실행에 API 키나 유료 생성 서비스는 필요하지 않습니다.

## 조작과 접근성

- 스크롤을 내리면 진행하고 올리면 되돌아갑니다. 시작 안내를 눌러도 진행합니다.
- 키보드 Tab으로 ‘모션 건너뛰기’에 접근할 수 있습니다. 손이 벌어질 때 ‘다시 보기’를 누르거나 목록에서 ‘인트로 보기’를 누르면 처음으로 돌아갑니다.
- OS의 모션 줄이기를 켜면 실제 장면을 캡처한 정지 화면으로 표시합니다.
- 3D 로딩 실패나 WebGL context loss가 발생하면 pin을 해제하고 대체 화면·다시 불러오기를 표시합니다.
- 개발 모드에서만 `window.__portfolioIntro.snapshot()` / `.seek(0~1)` 진단 도구가 제공됩니다. 배포 빌드에는 없습니다.

## 에셋과 출처 기록

- 손: 승인된 `hands-with-camera.glb`. MakeHuman 공식 CC0 core 해부학 데이터를 수정하고 별도의 사선 동작·관절·카메라를 제작했습니다. 사용 데이터와 라이선스 사본은 `provenance/hands/`에 기록했습니다.
- 정원: 이 프로젝트에서 생성한 승인 이미지. 실제 프롬프트와 메타데이터를 자산 옆에 보관했습니다.
- 접힌 풍경: 정원 이미지를 같은 종이의 여섯 면에 나눠 배치합니다. 각 면은 스크롤과 가로 드래그에 따라 펼쳐집니다. 초기 로딩과 종이 렌더러 오류에는 현재 메인 인트로에서 캡처한 세로·가로 WebP를 표시합니다.
- 이전 우주 배경: Canvas2D로 별과 미세한 먼지를 직접 그립니다. 크기와 화면 픽셀 비율이 바뀔 때 다시 그립니다.
- 원과 광륜: 사용자 Figma의 네이티브 SVG를 유지했습니다. 교체 전 질감 PNG는 `provenance/figma/`에 참고용으로 보존하며 브라우저에서 로드하지 않습니다.
- 대체 포스터: 실제 구현 화면의 접촉 구간을 캡처했습니다.
- ZERO: 연출 참고입니다. 해당 사이트의 모델·텍스처·애니메이션 트랙을 배포 자산으로 복사하지 않았습니다.

`ASSET-PROVENANCE.json`에 현재 배포 파일의 크기·SHA-256·출처를 기록했습니다. 의존성의 원래 라이선스는 각 npm 패키지에 유지됩니다. 이 저장소 전체에 별도 오픈소스 라이선스를 지정하지 않았습니다.

## 확인 범위

2026-11-04 기준 TypeScript·배포 빌드, Chromium 데스크톱/모바일 뷰포트, 정방향·역방향, 키보드, 모션 줄이기, 오류 복구를 확인했습니다. 자세한 결과는 `QA.md`와 `qa/`에 있습니다. 실제 iPhone/Android 및 Safari 성능 검수는 아직 하지 않았습니다.

디자인 기준은 `DESIGN.md`와 `.impeccable/design.json`, 승인 범위는 `PRODUCT.md`에 보관했습니다. Figma design-to-code와 Impeccable 워크플로우로 구현·독립 시각 검수를 진행했고, Sites의 로컬 미리보기 절차를 적용했습니다.
