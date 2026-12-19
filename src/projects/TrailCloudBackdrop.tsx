import { useId } from 'react';
import { CloudRipple, useCloudFilter } from '../visual-studies/CloudRipple';

export function TrailCloudBackdrop({ active }: { active: boolean }) {
  const rippleId = useId();
  const filtered = useCloudFilter();
  return <div className="trail-cloud-backdrop" aria-hidden="true">
    {filtered && <CloudRipple id={rippleId} active={active} scale={36} />}
    <div className="trail-cloud-photo" style={filtered ? { filter: `url("#${rippleId}")` } : undefined} />
  </div>;
}
