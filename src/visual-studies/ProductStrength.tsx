import { useEffect, useId, useState, type ReactNode } from 'react';
import './product-strength.css';

const scenes = {
  explore: {
    title: '탐색 흐름 설계',
    actions: ['무료 전시 찾기', '전시 선택하기', '다시 탐색하기'],
    descriptions: ['서울 전시 두 곳을 비교합니다.', '무료 조건에 맞는 전시 한 곳을 찾았습니다.', '빛의 단면을 관람 목록에 담았습니다.'],
  },
  structure: {
    title: 'UI 구조화',
    actions: ['화면 조립하기', '구성 펼쳐보기'],
    descriptions: ['탐색, 콘텐츠, 행동 영역이 펼쳐져 있습니다.', '세 영역이 하나의 전시 상세 화면으로 조립됐습니다.'],
  },
  coherence: {
    title: '시각적 일관성',
    actions: ['스타일 통일하기', '원래 스타일 보기'],
    descriptions: ['인쇄 티켓과 모바일 티켓의 색과 글꼴이 서로 다릅니다.', '두 티켓에 같은 청록색, 서체, 그래픽이 적용됐습니다.'],
  },
} as const;
type Kind = keyof typeof scenes;

function ExhibitionSearch({ step }: { step: number }) {
  return <div className="pd-find">
    <div className="pd-query"><i />서울 전시</div>
    <div className="pd-find-sheet">
      <div className="pd-find-heading"><b>{step === 2 ? '관람 목록' : '가까운 전시'}</b><span>{step === 0 ? '2곳' : '1곳'}</span></div>
      <div className="pd-result"><i className="pd-poster-light" /><div><b>빛의 단면</b><small>성수 · 무료</small></div><span className="pd-result-check">{step === 2 ? '✓' : '›'}</span></div>
      <div className="pd-second-slot"><div className="pd-result"><i className="pd-poster-paper" /><div><b>종이의 풍경</b><small>한남 · 유료</small></div></div></div>
      <div className="pd-found">{step === 2 ? '✓  목록에 담았어요' : '✓  무료 조건에 맞아요'}</div>
    </div>
  </div>;
}

function ScreenAnatomy() {
  return <div className="pd-build">
    <div className="pd-build-frame" />
    <div className="pd-part pd-nav"><span>‹</span><b>전시 상세</b><span>···</span><i>탐색</i></div>
    <div className="pd-part pd-content"><div className="pd-build-print" /><div><small>성수 · 무료</small><b>빛의 단면</b></div><i>콘텐츠</i></div>
    <div className="pd-part pd-action">관람 목록에 담기<i>행동</i></div>
  </div>;
}

function TicketDesign() {
  return <div className="pd-pair">
    <div className="pd-ticket">
      <div className="pd-ticket-caption">전시 입장권</div>
      <div className="pd-ticket-name">빛의<br />단면</div><div className="pd-fold" />
      <div className="pd-stub"><span>ADMIT ONE</span><i /></div>
    </div>
    <div className="pd-phone">
      <div className="pd-speaker" /><div className="pd-ticket-caption">모바일 티켓</div>
      <div className="pd-phone-art"><div className="pd-ticket-name">빛의<br />단면</div><div className="pd-fold" /></div>
      <div className="pd-phone-rule" /><div className="pd-phone-pass">입장하기</div>
    </div>
  </div>;
}

export function ProductStrength({ kind, children }: { kind: Kind; children: ReactNode }) {
  const { actions, descriptions, title } = scenes[kind];
  const [step, setStep] = useState(0);
  const [playback, setPlayback] = useState<'idle' | 'hover' | 'manual'>('idle');
  const statusId = useId();
  useEffect(() => {
    if (playback !== 'hover' || step === actions.length - 1) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let timer: number | undefined;
    const schedule = () => {
      window.clearTimeout(timer);
      if (!document.hidden && !reduce.matches) {
        timer = window.setTimeout(() => setStep(step + 1), step === 0 ? 180 : 1250);
      }
    };
    schedule();
    document.addEventListener('visibilitychange', schedule);
    reduce.addEventListener('change', schedule);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
      reduce.removeEventListener('change', schedule);
    };
  }, [actions.length, playback, step]);

  return <li className="portfolio-profile-strength" data-strength={kind}
    onPointerEnter={event => {
      if (event.pointerType !== 'mouse') return;
      setStep(0);
      setPlayback('hover');
    }}
    onPointerLeave={event => {
      if (event.pointerType !== 'mouse') return;
      setPlayback('idle');
      setStep(0);
    }}>
    <div className="pd-stage" data-demo={kind} data-step={step}>
      <div className="pd-drawing" aria-hidden="true">
        {kind === 'explore' && <ExhibitionSearch step={step} />}
        {kind === 'structure' && <ScreenAnatomy />}
        {kind === 'coherence' && <TicketDesign />}
      </div>
      <button type="button" className="pd-surface-control" aria-label={title + ' · ' + actions[step]} aria-describedby={statusId}
        onFocus={() => setPlayback('manual')} onPointerDown={() => setPlayback('manual')}
        onClick={() => { setPlayback('manual'); setStep(n => (n + 1) % actions.length); }} />
      <span id={statusId} className="sr-only" aria-live={playback === 'manual' ? 'polite' : 'off'}>{descriptions[step]}</span>
    </div>
    {children}
  </li>;
}
