import { useState } from 'react';
import { ProjectGallery } from '../projects/ProjectGallery';
import { readTrailFollow, trailBackgrounds, trailFollowPath, trailFollowQuery, trailMotions } from '../projects/trailFollowOptions';
import type { TrailFollowOptions } from '../projects/trailFollowOptions';
import './trail-follow-comparison.css';

export function TrailFollowComparison({ introHref }: { introHref: (options: TrailFollowOptions) => string }) {
  const [options, setOptions] = useState(() => readTrailFollow(new URLSearchParams(window.location.search), {
    background: 'cloud', motion: 'aperture',
  }));

  function select(next: TrailFollowOptions) {
    setOptions(next);
    window.history.replaceState(null, '', `?${trailFollowQuery(next)}`);
  }

  return <main className="trail-comparison">
    <header className="trail-compare-controls">
      <div className="trail-compare-inner">
        <div className="trail-compare-heading">
          <h1>표지 시안 비교</h1>
          <a href={trailFollowPath}>기존 시안 보기</a>
        </div>
        <div className="trail-compare-settings">
          <fieldset className="trail-compare-group" aria-describedby="trail-background-description">
            <legend>배경</legend>
            <div className="trail-compare-options">
              {trailBackgrounds.map(option => <label key={option.id}>
                <input type="radio" name="trail-background" value={option.id} checked={options.background === option.id}
                  onChange={() => select({ ...options, background: option.id })} />
                <span>{option.title}</span>
              </label>)}
            </div>
            <p id="trail-background-description" aria-live="polite">{trailBackgrounds.find(option => option.id === options.background)?.description}</p>
          </fieldset>
          <fieldset className="trail-compare-group" aria-describedby="trail-motion-description">
            <legend>움직임</legend>
            <div className="trail-compare-options">
              {trailMotions.map(option => <label key={option.id}>
                <input type="radio" name="trail-motion" value={option.id} checked={options.motion === option.id}
                  onChange={() => select({ ...options, motion: option.id })} />
                <span>{option.title}</span>
              </label>)}
            </div>
            <p id="trail-motion-description" aria-live="polite">{trailMotions.find(option => option.id === options.motion)?.description}</p>
          </fieldset>
        </div>
      </div>
    </header>
    <ProjectGallery layout="trail-follow" headingLevel="h2" trailOptions={options}
      introHref={introHref(options)} introLabel="인트로부터 보기" />
  </main>;
}
