import type { CSSProperties, Ref } from 'react';
import type { IntroStudy } from './studies';
import './study-opening.css';

export function StudyOpening({ study, image, portrait, layerRef, refined }: {
  study: IntroStudy;
  image: string;
  portrait?: string;
  layerRef: Ref<HTMLDivElement>;
  refined?: boolean;
}) {
  const style = {
    '--opening-study-image': `url("${image}")`,
    '--opening-study-portrait': portrait ? `url("${portrait}")` : undefined,
  } as CSSProperties;
  return (
    <div className="opening-study-art" ref={layerRef} data-artwork={study.id}
      data-refined={refined ? '' : undefined} style={style} aria-hidden="true">
      {study.id === 'type-window' && <>
        <div className="opening-study-paper" />
        <div className="opening-study-letters"><span>PORT</span><span>FOLIO</span></div>
        {refined && <canvas className="opening-study-plate" />}
      </>}
      {study.id === 'light-band' && <>
        <div className="opening-study-dim" />
        <div className="opening-study-band" />
        <span className="opening-study-light-title" lang="en">Portfolio</span>
      </>}
      {study.id === 'photo-sequence' && <>
        <div className="opening-study-paper" />
        <div className="opening-study-crop crop-left" />
        <div className="opening-study-crop crop-right" />
        <div className="opening-study-crop crop-main" />
        <span className="opening-study-photo-title" lang="en">Portfolio</span>
      </>}
    </div>
  );
}
