import { useId } from 'react';
import type { Ref } from 'react';
import { CloudRipple } from './CloudRipple';
import { cloudMotionAssets } from './studies';
import type { CloudOverlay } from './studies';
import './cloud-foreground.css';

const sides = ['upper', 'lower'] as const;
const portraitMedia = '(max-aspect-ratio: 4/5)';

export async function prepareCloudForeground(layer: HTMLElement, mode: CloudOverlay) {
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
  await Promise.all(images.map(image => image.decode()));
}

export function CloudForeground({ mode, image, portrait, layerRef, active }: {
  mode: CloudOverlay;
  image: string;
  portrait?: string;
  layerRef: Ref<HTMLDivElement>;
  active: boolean;
}) {
  const rippleId = useId();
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
          <CloudRipple id={rippleId} active={active} />
          <div className="cloud-ripple" style={{ filter: `url("#${rippleId}")` }}>{panels}</div>
        </>
      ) : panels}
    </div>
  );
}
