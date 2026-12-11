import { useEffect, useRef } from 'react';
import type { Experience3DStyle, ExperienceSubject } from './experienceModels';
import type { acquireExperienceRenderer } from './createExperienceRenderer';

export function ExperienceModel({ subject, style }: { subject: ExperienceSubject; style: Experience3DStyle }) {
  return style === 'studio' ? <ExperienceAction subject={subject} /> : <ToyExperienceModel subject={subject} />;
}

const actions: Record<ExperienceSubject, { label: string; duration: number }> = {
  work: { label: '작업 화면 정렬 미리보기', duration: 640 },
  awards: { label: '수상 메달 펼치기', duration: 640 },
  certificates: { label: '자격증 서명 미리보기', duration: 810 },
  education: { label: '학력 책 펼치기', duration: 650 },
};

function ExperienceAction({ subject }: { subject: ExperienceSubject }) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const asset = `/assets/visual-studies/experience/studio-${subject}`;

  useEffect(() => {
    const button = buttonRef.current!;
    const canvas = canvasRef.current!;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let renderer: ReturnType<typeof acquireExperienceRenderer> | undefined;
    let disposed = false;
    let frame = 0;
    let lastTime = 0;
    let progress = 0;
    let target = 0;
    let hovered = false;
    let selected = false;

    function draw() {
      try {
        if (renderer?.draw(canvas, subject, 'studio', { progress })) {
          canvas.dataset.rendered = 'true';
          return true;
        }
      } catch {
        // Use the still frame for the current state when WebGL is unavailable.
      }
      delete canvas.dataset.rendered;
      return false;
    }

    function animate(time: number) {
      frame = 0;
      const elapsed = lastTime ? Math.min(time - lastTime, 45) : 16;
      const remaining = target - progress;
      const duration = target === 1 ? actions[subject].duration : 280;
      const distance = Math.min(Math.abs(remaining), elapsed / duration);
      progress = distance === Math.abs(remaining) ? target : progress + Math.sign(remaining) * distance;
      if (draw() && progress !== target) {
        lastTime = time;
        frame = requestAnimationFrame(animate);
      } else {
        lastTime = 0;
      }
    }

    function update() {
      target = hovered || selected ? 1 : 0;
      button.dataset.active = String(target === 1);
      if (!renderer) return;
      if (reducedMotion.matches) {
        cancelAnimationFrame(frame);
        frame = lastTime = 0;
        progress = target;
        draw();
      } else if (!frame && target !== progress) {
        frame = requestAnimationFrame(animate);
      }
    }

    function enter(event: PointerEvent) {
      if (event.pointerType !== 'touch') {
        hovered = true;
        update();
      }
    }

    function leave() {
      hovered = false;
      update();
    }

    function toggle(event: MouseEvent) {
      if (hovered && event.detail > 0) return;
      selected = !selected;
      button.setAttribute('aria-pressed', String(selected));
      update();
    }

    async function initialize() {
      try {
        const engine = await import('./createExperienceRenderer');
        if (disposed) return;
        renderer = engine.acquireExperienceRenderer();
        if (button.matches(':hover') && window.matchMedia('(hover: hover)').matches) hovered = true;
        draw();
        update();
      } catch {
        // Both poses are available as still frames.
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        void initialize();
      }
    }, { rootMargin: '100px' });
    observer.observe(button);
    button.addEventListener('pointerenter', enter);
    button.addEventListener('pointerleave', leave);
    button.addEventListener('click', toggle);
    reducedMotion.addEventListener('change', update);

    return () => {
      disposed = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
      button.removeEventListener('pointerenter', enter);
      button.removeEventListener('pointerleave', leave);
      button.removeEventListener('click', toggle);
      reducedMotion.removeEventListener('change', update);
      renderer?.release();
      delete canvas.dataset.rendered;
    };
  }, [subject]);

  return <button className="experience-model-art experience-model-action" data-subject={subject} ref={buttonRef}
    type="button" aria-label={actions[subject].label} aria-pressed="false">
    <img className="experience-model-poster" src={`${asset}.png`} alt="" width={480} height={480} loading="lazy" decoding="async" />
    <img className="experience-model-poster experience-model-poster-end" src={`${asset}-active.png`} alt=""
      width={480} height={480} loading="lazy" decoding="async" />
    <canvas className="experience-model-canvas" width={480} height={480} ref={canvasRef} aria-hidden="true" />
  </button>;
}

function ToyExperienceModel({ subject }: { subject: ExperienceSubject }) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const backdrop = backdropRef.current!;
    const canvas = canvasRef.current!;
    const canTilt = window.matchMedia('(any-hover: hover) and (prefers-reduced-motion: no-preference)');
    let renderer: ReturnType<typeof acquireExperienceRenderer> | undefined;
    let disposed = false;
    let frame = 0;
    let lastTime = 0;
    let pitch = 0;
    let yaw = 0;
    let targetPitch = 0;
    let targetYaw = 0;

    function render() {
      try {
        if (renderer?.draw(canvas, subject, 'toy', { pitch, yaw })) {
          canvas.dataset.rendered = 'true';
          return true;
        }
      } catch {
        // Keep the poster available if rendering fails.
      }
      delete canvas.dataset.rendered;
      return false;
    }

    function tilt(time: number) {
      frame = 0;
      const elapsed = lastTime ? Math.min(50, time - lastTime) : 16;
      const ease = 1 - Math.exp(-elapsed / 54);
      pitch += (targetPitch - pitch) * ease;
      yaw += (targetYaw - yaw) * ease;
      const settled = Math.abs(targetPitch - pitch) + Math.abs(targetYaw - yaw) < .002;
      if (settled) {
        pitch = targetPitch;
        yaw = targetYaw;
      }
      if (render() && !settled) {
        lastTime = time;
        frame = requestAnimationFrame(tilt);
      } else {
        lastTime = 0;
      }
    }

    function scheduleTilt() {
      if (renderer && !frame) frame = requestAnimationFrame(tilt);
    }

    function point(event: PointerEvent) {
      if (!canTilt.matches || event.pointerType === 'touch') return;
      const bounds = backdrop.getBoundingClientRect();
      targetYaw = ((event.clientX - bounds.left) / bounds.width - .5) * .53;
      targetPitch = -((event.clientY - bounds.top) / bounds.height - .5) * .39;
      scheduleTilt();
    }

    function reset() {
      targetPitch = targetYaw = 0;
      scheduleTilt();
    }

    async function initialize() {
      try {
        const engine = await import('./createExperienceRenderer');
        if (disposed || !canTilt.matches) return;
        renderer = engine.acquireExperienceRenderer();
        render();
      } catch {
        // The same model is already visible in the poster.
      }
    }

    if (!canTilt.matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        void initialize();
      }
    }, { rootMargin: '88px' });
    observer.observe(backdrop);
    backdrop.addEventListener('pointermove', point);
    backdrop.addEventListener('pointerleave', reset);
    canTilt.addEventListener('change', reset);

    return () => {
      disposed = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
      backdrop.removeEventListener('pointermove', point);
      backdrop.removeEventListener('pointerleave', reset);
      canTilt.removeEventListener('change', reset);
      renderer?.release();
      delete canvas.dataset.rendered;
    };
  }, [subject]);

  return <div className="experience-model-art" data-subject={subject} ref={backdropRef} aria-hidden="true">
    <img className="experience-model-poster" src={`/assets/visual-studies/experience/toy-${subject}.png`}
      alt="" width={480} height={480} loading="lazy" decoding="async" />
    <canvas className="experience-model-canvas" width={480} height={480} ref={canvasRef} />
  </div>;
}
