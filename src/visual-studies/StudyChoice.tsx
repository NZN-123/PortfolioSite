import { useState } from 'react';

export function useStudyChoice<T extends string>(key: string, choices: readonly T[], initial: T, anchor: string) {
  const [selected, setSelected] = useState<T>(() => {
    const value = new URLSearchParams(window.location.search).get(key);
    return choices.find(choice => choice === value) ?? initial;
  });
  function select(value: T) {
    setSelected(value);
    const url = new URL(window.location.href);
    url.searchParams.set(key, value);
    url.hash = anchor;
    window.history.replaceState(window.history.state, '', url);
  }
  return [selected, select] as const;
}

export function StudyChoice<T extends string>({ label, name, options, selected, select }: {
  label: string;
  name: string;
  options: ReadonlyArray<readonly [T, string]>;
  selected: T;
  select: (value: T) => void;
}) {
  return <fieldset className="study-choice">
    <legend className="sr-only">{label}</legend>
    {options.map(([value, text]) => <label key={value}>
      <input name={name} type="radio" value={value} checked={value === selected} onChange={() => select(value)} />
      <span>{text}</span>
    </label>)}
  </fieldset>;
}
