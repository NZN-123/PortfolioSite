import { useEffect, useId, useState } from 'react';
import type { CSSProperties, PointerEvent } from 'react';
import { SkillToolsOverlay } from './SkillMotion';
import type { SkillMotionVersion } from './SkillMotion';
import './skill-review-checklist.css';

const reviewTasks = ['제목 위치 조정', '카드 간격 확인', '수정 사항 정리'];
const teamTasks = ['목표 확인', '기준 합의', '다음 작업 정리'];
const teamDecisions = ['전시 정보를 빠르게 찾기', '제목 먼저, 간격은 일정하게', '모바일에서 확인 후 공유'];
export const reviewCheckpoints = [.34, .54, .74];

export function SkillReviewChecklist({ tools, demoChecks, motionVersion }: {
  tools: string[];
  demoChecks: number;
  motionVersion: SkillMotionVersion;
}) {
  const [selection, setSelection] = useState<boolean[] | null>(null);
  const [toolsHovered, setToolsHovered] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const toolsId = useId();
  const showTools = toolsHovered || toolsOpen;
  const updated = motionVersion === 'updated';
  const tasks = updated ? teamTasks : reviewTasks;
  const checked = selection ?? tasks.map((_, index) => index < demoChecks);
  const count = checked.filter(Boolean).length;

  useEffect(() => {
    if (selection === null && !showTools) return;
    const resumeDemo = () => {
      setSelection(null);
      setToolsHovered(false);
      setToolsOpen(false);
    };
    window.addEventListener('scroll', resumeDemo, { passive: true, once: true });
    return () => window.removeEventListener('scroll', resumeDemo);
  }, [selection, showTools]);

  function showOnMouse(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse') setToolsHovered(true);
  }

  return <div className="skill-motion-stage skill-checklist-stage" data-scene="review" data-motion-version={motionVersion}
    data-interacted={selection !== null}
    data-revealed={showTools} onPointerEnter={showOnMouse} onPointerMove={showOnMouse}
    onPointerLeave={() => setToolsHovered(false)}
    onKeyDown={event => {
      if (event.key !== 'Escape' || !showTools) return;
      event.stopPropagation();
      setToolsHovered(false);
      setToolsOpen(false);
    }}>
    <div className="skill-motion-drawing">
      <div className="skill-workspace skill-review">
        <header className="skill-workbar">
          <span>{updated ? '팀 리뷰' : '화면 리뷰'}</span>
          <button className="skill-checklist-tools" type="button" aria-label="소통 도구 보기"
            aria-controls={toolsId} aria-expanded={showTools} aria-describedby={showTools ? toolsId : undefined}
            onClick={() => setToolsOpen(open => !open)} onBlur={() => setToolsOpen(false)}>도구</button>
        </header>
        <div className="skill-checklist-body">
          {updated ? <div className="skill-review-decisions">
            <div className="skill-review-decisions-title"><span className="skill-laptop-preview-art" /><strong>빛의 정원</strong></div>
            <ul className="skill-review-decision-list" aria-label="팀 결정 사항">
              {teamDecisions.map((decision, index) => <li key={decision} data-recorded={checked[index]} aria-hidden={!checked[index]}>
                <span style={{ '--note-at': reviewCheckpoints[index] } as CSSProperties}>{decision}</span>
              </li>)}
            </ul>
          </div> : <div className="skill-checklist-preview" data-title-adjusted={checked[0]} data-spacing-adjusted={checked[1]} aria-hidden="true">
            <span className="skill-review-art" />
            <strong>빛의 정원</strong>
            <div className="skill-checklist-preview-cards"><i /><i /><i /></div>
          </div>}
          <div className="skill-checklist-sheet">
            <div className="skill-checklist-heading">
              <strong>{updated ? '합의 체크리스트' : '팀 피드백'}</strong>
              <output aria-live={selection ? 'polite' : 'off'} aria-label="완료한 항목"
                data-complete={count === tasks.length}>{count}/{tasks.length}</output>
            </div>
            <ul className="skill-checklist-items" aria-label={updated ? '합의 체크리스트' : '피드백 체크리스트'}>
              {tasks.map((task, index) => <li key={task}>
                <label className="skill-checklist-item">
                  <input type="checkbox" checked={checked[index]} onChange={event => {
                    const value = event.currentTarget.checked;
                    setSelection(previous => (previous ?? checked).map((item, position) => position === index ? value : item));
                  }} />
                  <span className="skill-checklist-tick" aria-hidden="true" />
                  <span>{task}</span>
                </label>
              </li>)}
              <li className="skill-checklist-demo" aria-hidden="true">
                <span className="skill-scene-cursor"><i /></span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
    <SkillToolsOverlay id={toolsId} tools={tools} visible={showTools} />
  </div>;
}
