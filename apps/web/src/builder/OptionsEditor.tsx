import { useState } from 'react';
import { inputClass } from './controls';

interface OptionsEditorProps {
  options: string[];
  onChange: (options: string[]) => void;
}

export function OptionsEditor({ options, onChange }: OptionsEditorProps) {
  const [draft, setDraft] = useState('');

  function update(index: number, value: string) {
    onChange(options.map((option, i) => (i === index ? value : option)));
  }

  function move(index: number, offset: number) {
    const target = index + offset;
    if (target < 0 || target >= options.length) return;
    const next = [...options];
    const [item] = next.splice(index, 1);
    if (item !== undefined) next.splice(target, 0, item);
    onChange(next);
  }

  function add() {
    const value = draft.trim();
    if (!value || options.includes(value)) return;
    onChange([...options, value]);
    setDraft('');
  }

  return (
    <div className="space-y-1.5">
      {options.map((option, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: options are edited in place, the index is the identity
        <div key={index} className="flex items-center gap-1">
          <input
            value={option}
            onChange={(event) => update(index, event.target.value)}
            className={inputClass}
            aria-label={`Option ${index + 1}`}
          />
          <button
            type="button"
            onClick={() => move(index, -1)}
            disabled={index === 0}
            className="rounded px-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
            aria-label="Move up"
          >
            ↑
          </button>
          <button
            type="button"
            onClick={() => onChange(options.filter((_, i) => i !== index))}
            className="rounded px-1 text-slate-400 hover:text-rose-600"
            aria-label="Remove option"
          >
            ×
          </button>
        </div>
      ))}
      <div className="flex gap-1 pt-1">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              add();
            }
          }}
          placeholder="Add option"
          className={inputClass}
        />
        <button
          type="button"
          onClick={add}
          className="rounded-md px-2 text-sm font-medium text-indigo-600 hover:bg-indigo-50"
        >
          Add
        </button>
      </div>
    </div>
  );
}
