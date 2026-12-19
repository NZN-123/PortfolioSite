import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { SkillMotion } from './SkillMotion';
import type { SkillMotionKind, SkillMotionVersion } from './SkillMotion';
import { SkillReviewChecklist, reviewCheckpoints } from './SkillReviewChecklist';
import './skill-laptop.css';

const story = {
  design: {
    label: '디자인',
    title: '시선이 머무는 곳부터 설계합니다.',
    description: '전시 포스터의 제목과 그래픽을 배치해, 가장 중요한 정보부터 읽히도록 조율합니다.',
  },
  code: {
    label: '개발',
    title: '브라우저에서 간격을 맞춥니다.',
    description: '같은 전시 화면을 코드로 옮깁니다. 간격을 고치며 미리보기에서 요소 사이의 균형을 확인합니다.',
  },
  review: {
    label: '소통',
    title: '피드백을 화면에 반영합니다.',
    description: '팀 코멘트를 확인하고 제목 위치를 수정합니다. 반영 여부를 남겨 팀이 다음 작업을 이어갈 수 있게 합니다.',
  },
};

const updatedCopy = {
  design: {
    title: '설계에는 이유가 있습니다.',
    description: '사용자가 해야 할 일과 제품이 해결하려는 문제에서 출발합니다. 정보의 우선순위와 일관성 같은 원칙을 기준으로 화면을 설계하고, 왜 그렇게 결정했는지 설명합니다.',
  },
  code: {
    title: '아이디어를 작동하는 프로토타입으로 만듭니다.',
    description: '프론트엔드와 백엔드를 공부하며 화면과 데이터의 흐름을 익혔습니다. 바이브 코딩으로 기능과 인터랙션을 구현하고, 프로토타입을 보며 개발자와 구현 방법과 제약을 논의합니다.',
  },
  review: {
    title: '팀이 같은 기준으로 결정할 수 있게 합니다.',
    description: '기획·디자인·개발에서 중요하게 보는 점을 함께 확인합니다. 의견이 갈릴 때는 목표와 근거를 다시 짚고, 결정한 내용과 다음에 할 일을 정리합니다.',
  },
};

export type SkillCopyVersion = 'updated' | 'original';
type Step = { kind: SkillMotionKind; tools: string[] };
type Props = { steps: Step[]; theme: 'light' | 'dark' };
type LaptopTransition = 'dock' | 'tabs' | 'windows';

const dockIcons = { design: 'figma', code: 'css3', review: 'slack' };

function LaptopFrame({ children }: { children: ReactNode }) {
  return <div className="skill-laptop-frame">
    <div className="skill-laptop-lid">
      <div className="skill-laptop-display">{children}</div>
    </div>
    <div className="skill-laptop-base" aria-hidden="true"><i /></div>
  </div>;
}

function StepCopy({ kind, tools, checklist = false, version = 'original' }: {
  kind: SkillMotionKind;
  tools?: string[];
  checklist?: boolean;
  version?: SkillCopyVersion;
}) {
  const { label } = story[kind];
  const { title, description } = (version === 'updated' ? updatedCopy : story)[kind];
  const originalChecklist = version === 'original' && checklist;
  return <div className="skill-laptop-copy">
    <span className="skill-laptop-label">{label}</span>
    <h4>{title}</h4>
    <p>{originalChecklist ? '수정한 항목을 하나씩 체크하며 팀과 진행 상황을 공유합니다. 스크롤하면 체크가 순서대로 진행됩니다.' : description}</p>
    {tools && <ul className="skill-laptop-tools" aria-label={`${label} 도구`} lang="en">
      {tools.map(tool => <li key={tool}>{tool}</li>)}
    </ul>}
  </div>;
}

export function SkillLaptopScroll({ steps, theme, transition, reviewMode, copyVersion = 'original', motionVersion = 'original' }: Props & {
  copyVersion?: SkillCopyVersion;
  motionVersion?: SkillMotionVersion;
  transition: LaptopTransition;
  reviewMode: 'comments' | 'checklist';
}) {
  const [active, setActive] = useState(0);
  const [reviewChecks, setReviewChecks] = useState(0);
  const storyRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const geometry = useRef({ start: 0, travel: 1 });

  useLayoutEffect(() => {
    const panel = panelRef.current;
    const container = storyRef.current;
    if (!panel || !container) return;
    const introPin = container.closest<HTMLElement>('.portfolio-sequence');
    const profile = container.closest('.portfolio-profile');
    const reviewIndex = steps.findIndex(step => step.kind === 'review');
    let frame: number | null = null;
    let current: number | undefined;
    let checked: number | undefined;
    let lastChapter: number | undefined;
    let lastFocus: number | undefined;
    let needsMeasure = true;
    let introTransform = introPin?.style.transform;
    let introStatus = introPin?.dataset.status;

    const measure = () => {
      const narrow = window.innerWidth <= 760;
      const desiredTop = narrow ? 64 : Math.max(26, Math.min(window.innerHeight * .13, 128));
      const height = panel.getBoundingClientRect().height;
      const pinTop = Math.min(desiredTop, Math.max(4, window.innerHeight - height - 16));
      const bounds = container.getBoundingClientRect();
      geometry.current = {
        start: window.scrollY + bounds.top - pinTop,
        travel: Math.max(1, bounds.height - height),
      };
      // ScrollTrigger translates the intro after pinning. Sticky insets are resolved before that transform.
      const introOffset = introTransform && introTransform !== 'none' ? new DOMMatrixReadOnly(introTransform).m42 : 0;
      panel.style.setProperty('--laptop-sticky-top', `${pinTop - introOffset}px`);
    };

    const update = () => {
      frame = null;
      if (needsMeasure) {
        needsMeasure = false;
        measure();
      }
      const { start, travel } = geometry.current;
      const distance = Math.min(Math.max(0, window.scrollY - start), travel);
      const chapter = distance / travel * steps.length;
      if (chapter === lastChapter) return;
      lastChapter = chapter;
      const index = Math.min(Math.floor(chapter), steps.length - 1);
      const boundary = Math.round(chapter);
      // Overlap the scenes around their end and opening holds.
      const blend = Math.min(1, Math.max(0, (chapter - boundary + .16) / .32));
      const eased = blend * blend * (3 - 2 * blend);
      const focus = Math.min(steps.length - 1, Math.max(0, boundary - 1 + eased));
      panel.style.setProperty('--laptop-chapter', String(chapter));
      if (focus !== lastFocus) {
        panel.style.setProperty('--laptop-focus', String(focus));
        lastFocus = focus;
      }
      if (reviewMode === 'checklist' && reviewIndex >= 0) {
        const reviewPhase = chapter - reviewIndex;
        const nextChecks = reviewCheckpoints.reduce((count, threshold) => count + Number(reviewPhase >= threshold), 0);
        if (nextChecks !== checked) {
          checked = nextChecks;
          setReviewChecks(checked);
        }
      }
      if (current !== index) {
        current = index;
        setActive(index);
      }
    };
    function schedule() {
      if (frame === null) frame = requestAnimationFrame(update);
    }
    const remeasure = () => {
      needsMeasure = true;
      schedule();
    };
    const resize = new ResizeObserver(remeasure);
    resize.observe(container);
    resize.observe(panel);
    if (profile) resize.observe(profile);
    const pinObserver = new MutationObserver(() => {
      const transform = introPin?.style.transform;
      const status = introPin?.dataset.status;
      if (transform === introTransform && status === introStatus) return;
      introTransform = transform;
      introStatus = status;
      remeasure();
    });
    if (introPin) pinObserver.observe(introPin, { attributes: true, attributeFilter: ['style', 'data-status'] });
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', remeasure);
    update();
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      resize.disconnect();
      pinObserver.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', remeasure);
    };
  }, [steps, reviewMode]);

  function scrollToStep(index: number) {
    const { start, travel } = geometry.current;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: start + travel * (index + .15) / steps.length, behavior: reduce ? 'instant' : 'smooth' });
  }

  return <div className="skill-laptop-story" ref={storyRef} data-mode="scroll" data-theme={theme}
    data-step={steps[active].kind} data-transition={transition} data-copy-version={copyVersion}
    style={{ '--laptop-chapter-count': steps.length } as CSSProperties}>
    <div className="skill-laptop-scroll-panel" ref={panelRef}>
      <div className="skill-laptop-stage">
        <LaptopFrame>
          <div className="skill-laptop-deck">
            {steps.map(({ kind, tools }, index) => <div key={kind} className="skill-laptop-layer"
              style={{ '--laptop-index': index } as CSSProperties} inert={index !== active}>
              {kind === 'review' && reviewMode === 'checklist'
                ? <SkillReviewChecklist key={motionVersion} tools={tools} demoChecks={reviewChecks} motionVersion={motionVersion} />
                : <SkillMotion kind={kind} label={story[kind].label} tools={tools} laptop scrollDriven motionVersion={motionVersion} />}
            </div>)}
          </div>
          {transition !== 'windows' && <div className="skill-laptop-switcher" role="group" aria-label="맥북 작업 단계">
            {steps.map(({ kind }, index) => <button key={kind} type="button" onClick={() => scrollToStep(index)}
              style={{ '--laptop-index': index } as CSSProperties} aria-current={index === active ? 'step' : undefined}
              title={transition === 'dock' ? story[kind].label : undefined}>
              {transition === 'dock'
                ? <img src={'/assets/tool-icons/' + dockIcons[kind] + '.svg'} alt={story[kind].label} width="24" height="24" />
                : story[kind].label}
            </button>)}
          </div>}
        </LaptopFrame>
      </div>
      <div className="skill-laptop-scroll-copy" style={{ '--laptop-active': active } as CSSProperties}>
        <div className="skill-laptop-copy-viewport">
          <ol className="skill-laptop-track">
            {steps.map(({ kind, tools }, index) => <li key={kind} aria-current={index === active ? 'step' : undefined}
              style={{ '--laptop-index': index } as CSSProperties}>
              <StepCopy kind={kind} version={copyVersion} tools={copyVersion === 'updated' ? tools : undefined} checklist={kind === 'review' && reviewMode === 'checklist'} />
            </li>)}
          </ol>
        </div>
      </div>
    </div>
  </div>;
}

export function SkillLaptopAuto({ steps, theme }: Props) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const step = steps[active];
  const advance = () => setActive(current => (current + 1) % steps.length);

  return <div className="skill-laptop-story" data-mode="auto" data-theme={theme} data-step={step.kind}>
    <div className="skill-laptop-stage">
      <LaptopFrame>
        <SkillMotion key={step.kind} kind={step.kind} label={story[step.kind].label} tools={step.tools}
          laptop paused={paused} onCycle={paused ? undefined : advance} />
      </LaptopFrame>
    </div>
    <div className="skill-laptop-auto-copy">
      <StepCopy kind={step.kind} />
      <div className="skill-laptop-actions">
        <div className="skill-laptop-step-buttons" role="group" aria-label="작업 단계">
          {steps.map(({ kind }, index) => <button key={kind} type="button"
            aria-pressed={index === active} onClick={() => setActive(index)}>{story[kind].label}</button>)}
        </div>
        <button className="skill-laptop-play" type="button" onClick={() => setPaused(value => !value)}>
          {paused ? '재생' : '일시정지'}
        </button>
      </div>
    </div>
  </div>;
}
