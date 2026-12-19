import { useId } from 'react';
import type { Ref } from 'react';
import { prepareImage } from '../intro/prepareImage';
import { CloudRipple, useCloudFilter } from './CloudRipple';
import { cloudMotionAssets } from './studies';
import type { CloudOverlay } from './studies';
import './cloud-foreground.css';

const sides = ['upper', 'lower'] as const;
const portraitMedia = '(max-aspect-ratio: 4/5)';

async function loadCloudImages(layer: HTMLElement, mode: CloudOverlay, signal: AbortSignal) {
  const images = Array.from(layer.querySelectorAll('img'));
  if (mode !== 'blender-volume') {
    const suffix = window.matchMedia(portraitMedia).matches ? '-portrait' : '';
    const filenames = mode === 'ripple-photo' ? ['ripple-matte'] : sides.map(side => `photo-${side}`);
    for (const filename of filenames) {
      const mask = new Image();
      mask.src = `${cloudMotionAssets}${filename}${suffix}.webp`;
      images.push(mask);
    }
  }
  await Promise.all(images.map(image => prepareImage(image, signal)));
}

export function prepareCloudForeground(layer: HTMLElement, mode: CloudOverlay, signal: AbortSignal) {
  const media = window.matchMedia(portraitMedia);
  let pending: AbortController | undefined;
  const prepare = () => {
    pending?.abort();
    const request = new AbortController();
    pending = request;
    layer.removeAttribute('data-ready');
    void loadCloudImages(layer, mode, request.signal).then(() => {
      if (!request.signal.aborted) layer.dataset.ready = '';
    }).catch(() => {
      // The foreground is optional. Keep the hand canvas visible without it.
      request.abort();
    });
  };
  media.addEventListener('change', prepare);
  signal.addEventListener('abort', () => {
    media.removeEventListener('change', prepare);
    pending?.abort();
    layer.removeAttribute('data-ready');
  }, { once: true });
  prepare();
}

export function CloudForeground({ mode, image, portrait, layerRef, active }: {
  mode: CloudOverlay;
  image: string;
  portrait?: string;
  layerRef: Ref<HTMLDivElement>;
  active: boolean;
}) {
  const rippleId = useId();
  const filtered = useCloudFilter();
  const parts = mode === 'ripple-photo' ? ['matte'] as const : sides;
  const panels = parts.map(side => mode === 'blender-volume' ? (
    <img key={side} className={`cloud-volume cloud-${side}`}
      src={`${cloudMotionAssets}blender-volume.webp`} alt="" />
  ) : (
    <picture key={side} className={`cloud-photo cloud-${side}`}>
      {portrait && <source media={portraitMedia} srcSet={portrait} />}
      <img src={image} alt="" />
    </picture>
  ));
  return (
    <div className="cloud-foreground" data-cloud-mode={mode} ref={layerRef} aria-hidden="true">
      {mode === 'ripple-photo' ? (
        <>
          {filtered && <CloudRipple id={rippleId} active={active} />}
          <div className="cloud-ripple" style={filtered ? { filter: `url("#${rippleId}")` } : undefined}>{panels}</div>
        </>
      ) : panels}
    </div>
  );
}
