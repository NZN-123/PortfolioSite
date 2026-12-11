import { useEffect, useId, useRef, useState } from 'react';
import './skill-motion.css';
import './skill-motion-aligned.css';

const cursor = <span className="skill-scene-cursor"><i /></span>;

function DesignScene({ motionVersion }: { motionVersion: SkillMotionVersion }) {
  const updated = motionVersion === 'updated';
  return <div className="skill-workspace skill-design">
    <header className="skill-workbar"><span>포스터 편집</span><span className="skill-workbar-detail">아트보드</span></header>
    <div className="skill-design-body">
      <aside className="skill-layers">
        {updated ? <>
          <b>디자인 기준</b>
          <span className="skill-design-goal">전시 정보를 빠르게 찾기</span>
          <span className="skill-design-priority"><i />정보 우선순위</span>
          <span className="skill-design-alignment"><i />정렬과 간격</span>
        </> : <>
          <b>레이어</b>
          <span className="skill-layer-selected"><strong>T</strong>제목</span>
          <span><i />그래픽</span>
          <span><i />배경</span>
        </>}
      </aside>
      <div className="skill-artboard">
        <div className="skill-poster">
          <div className="skill-poster-art" />
          <span className="skill-poster-type">빛의<br />정원</span>
          <span className="skill-poster-guide" />
          {updated && <>
            <span className="skill-poster-info">전시 일정</span>
            <span className="skill-poster-align-line" />
            {cursor}
          </>}
        </div>
        {!updated && cursor}
      </div>
    </div>
  </div>;
}

const exhibitSlots = [
  { time: '11:00', open: true },
  { time: '14:00', open: false },
  { time: '16:00', open: true },
];

function AlignedCodeScene() {
  return <div className="skill-workspace skill-editor">
    <header className="skill-workbar"><span>schedule.js</span><span className="skill-workbar-detail">JavaScript</span></header>
    <div className="skill-editor-body">
      <div className="skill-editor-files">
        <ol className="skill-editor-lines">
          <li><code><span className="skill-code-selector">const</span> slots = data.slots;</code></li>
          <li><code><span className="skill-code-selector">const</span> available = slots</code></li>
          <li className="skill-editor-insertion"><code>  .<span className="skill-code-property">filter</span>(s =&gt; s.open);</code></li>
        </ol>
        <div className="skill-editor-prompt"><b>AI 편집</b><span>예약 가능한 회차만 보여줘</span></div>
      </div>
      <div className="skill-editor-preview">
        <span className="skill-editor-preview-label">미리보기</span>
        <div className="skill-slot-preview">
          <div className="skill-slot-title"><i className="skill-laptop-preview-art" /><strong>빛의 정원</strong></div>
          <div className="skill-slot-filter">예약 가능 회차만<i />{cursor}</div>
          <ul className="skill-slot-list">
            {exhibitSlots.map(slot => <li key={slot.time} data-open={slot.open}>
              <b>{slot.time}</b><span>{slot.open ? '예약 가능' : '마감'}</span>
            </li>)}
          </ul>
        </div>
      </div>
    </div>
  </div>;
}

function CodeScene({ laptop, motionVersion }: { laptop: boolean; motionVersion: SkillMotionVersion }) {
  if (motionVersion === 'updated') return <AlignedCodeScene />;
  return <div className="skill-workspace skill-editor">
    <header className="skill-workbar"><span>layout.css</span><span className="skill-workbar-detail">CSS</span></header>
    <div className="skill-editor-body">
      <ol className="skill-editor-lines">
        <li><code><span className="skill-code-selector">.cards</span> {'{'}</code></li>
        <li><code>  <span className="skill-code-property">display</span>: grid;</code></li>
        <li className="skill-code-active">
          <code className="skill-code-old">  <span className="skill-code-property">gap</span>: <span className="skill-code-value">24px</span>;</code>
          <code className="skill-code-new">  <span className="skill-code-property">gap</span>: <span className="skill-code-value">16px</span>;</code>
        </li>
        <li><code>{'}'}</code></li>
      </ol>
      <div className="skill-editor-preview">
        <span>{laptop ? '빛의 정원' : '미리보기'}</span>
        {laptop && <div className="skill-laptop-preview-art" />}
        <div className="skill-result-grid"><i /><i /><i /><i /></div>
      </div>
    </div>
  </div>;
}

function ReviewScene() {
  return <div className="skill-workspace skill-review">
    <header className="skill-workbar"><span>화면 리뷰</span><span className="skill-workbar-detail">팀 피드백</span></header>
    <div className="skill-review-body">
      <div className="skill-review-screen">
        <span className="skill-review-art" />
        <b>빛의 정원</b>
        <span className="skill-review-subtitle">전시 안내</span>
        <span className="skill-review-spot" />
      </div>
      <div className="skill-review-thread">
        <div className="skill-review-comment"><i /><span>제목을 위로<br />옮겨볼까요?</span></div>
        <span className="skill-review-resolved"><i />반영 완료</span>
      </div>
      {cursor}
    </div>
  </div>;
}

const scenes = { design: DesignScene, code: CodeScene, review: ReviewScene };
const cycleAnimation = { design: 'skill-poster-edit', code: 'skill-write-first', review: 'skill-review-title' };

export type SkillMotionKind = keyof typeof scenes;
export type SkillMotionVersion = 'updated' | 'original';

export function SkillToolsOverlay({ id, tools, visible }: { id: string; tools: string[]; visible: boolean }) {
  return <div className="skill-motion-tools" id={id} aria-hidden={!visible} lang="en">
    {tools.map(tool => <span key={tool}>{tool}</span>)}
  </div>;
}

export function SkillMotion({ kind, label, tools, laptop = false, paused = false, scrollDriven = false,
  motionVersion = 'original', onCycle }: {
  kind: SkillMotionKind;
  label: string;
  tools: string[];
  laptop?: boolean;
  paused?: boolean;
  scrollDriven?: boolean;
  motionVersion?: SkillMotionVersion;
  onCycle?: () => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [opened, setOpened] = useState(false);
  const overlayId = useId();
  const Scene = scenes[kind];
  const revealed = hovered || opened;

  useEffect(() => {
    const element = stage.current;
    if (!element || scrollDriven) return;
    let onScreen = false;
    const sync = () => setVisible(onScreen && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    }, { threshold: .28 });
    observer.observe(element);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, [scrollDriven]);

  return <div className="skill-motion-stage" ref={stage} data-scene={kind} data-motion-version={motionVersion}
    data-playing={!scrollDriven && visible && !revealed && !paused} data-revealed={revealed}
    onWheel={scrollDriven ? () => { setHovered(false); setOpened(false); } : undefined}
    onAnimationIteration={onCycle && (event => { if (event.animationName === cycleAnimation[kind]) onCycle(); })}
    onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(true); }}
    onPointerMove={scrollDriven ? event => { if (event.pointerType === 'mouse') setHovered(true); } : undefined}
    onPointerLeave={event => { if (event.pointerType === 'mouse') setHovered(false); }}>
    <div className="skill-motion-drawing" aria-hidden="true"><Scene laptop={laptop} motionVersion={motionVersion} /></div>
    <SkillToolsOverlay id={overlayId} tools={tools} visible={revealed} />
    <button className="skill-motion-control" type="button" aria-label={`${label} 도구 보기`}
      aria-expanded={revealed} aria-controls={overlayId} aria-describedby={revealed ? overlayId : undefined}
      onClick={event => { if (!hovered || event.detail === 0) setOpened(!opened); }}
      onBlur={() => setOpened(false)}
      onKeyDown={event => {
        if (event.key !== 'Escape' || !revealed) return;
        event.stopPropagation();
        setHovered(false);
        setOpened(false);
      }} />
  </div>;
}
