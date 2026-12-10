import { type AnswerValue, DEFAULT_RATING_SCALE, type FormField } from '@form-builder/schema';
import { cn } from '../lib/cn';

interface FieldInputProps {
  field: FormField;
  value: AnswerValue | undefined;
  onChange?: (value: AnswerValue | undefined) => void;
  invalid?: boolean;
  /** Static preview in the builder canvas. */
  preview?: boolean;
}

const INPUT =
  'w-full rounded-md border bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 disabled:bg-slate-50';

function inputClass(invalid?: boolean) {
  return cn(
    INPUT,
    invalid
      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
      : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-100',
  );
}

export function FieldInput({ field, value, onChange, invalid, preview }: FieldInputProps) {
  const set = (next: AnswerValue | undefined) => onChange?.(next);
  const text = typeof value === 'string' ? value : '';
  const common = {
    id: `field-${field.id}`,
    disabled: preview,
    'aria-invalid': invalid || undefined,
  };

  switch (field.type) {
    case 'short_text':
    case 'email':
      return (
        <input
          {...common}
          type={field.type === 'email' ? 'email' : 'text'}
          value={text}
          placeholder={field.placeholder}
          onChange={(event) => set(event.target.value)}
          className={inputClass(invalid)}
        />
      );
    case 'long_text':
      return (
        <textarea
          {...common}
          rows={preview ? 2 : 4}
          value={text}
          placeholder={field.placeholder}
          onChange={(event) => set(event.target.value)}
          className={cn(inputClass(invalid), 'resize-y')}
        />
      );
    case 'number':
      return (
        <input
          {...common}
          type="number"
          inputMode="decimal"
          min={field.min}
          max={field.max}
          value={typeof value === 'number' ? value : ''}
          placeholder={field.placeholder}
          onChange={(event) =>
            set(event.target.value === '' ? undefined : Number(event.target.value))
          }
          className={cn(inputClass(invalid), 'max-w-48')}
        />
      );
    case 'date':
      return (
        <input
          {...common}
          type="date"
          value={text}
          onChange={(event) => set(event.target.value || undefined)}
          className={cn(inputClass(invalid), 'max-w-48')}
        />
      );
    case 'select': {
      const options = field.options ?? [];
      if (options.length > 5) {
        return (
          <select
            {...common}
            value={text}
            onChange={(event) => set(event.target.value || undefined)}
            className={cn(inputClass(invalid), 'max-w-sm')}
          >
            <option value="">Select...</option>
            {options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        );
      }
      return (
        <div className="flex flex-wrap gap-2">
          {options.map((option) => {
            const active = value === option;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                disabled={preview}
                onClick={() => set(active ? undefined : option)}
                className={cn(
                  'rounded-md border px-3 py-1.5 text-sm transition-colors',
                  active
                    ? 'border-indigo-500 bg-indigo-50 font-medium text-indigo-700'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400',
                  preview && 'cursor-default hover:border-slate-300',
                )}
              >
                {option}
              </button>
            );
          })}
        </div>
      );
    }
    case 'checkbox':
      return (
        <label className="flex items-start gap-2.5 text-sm text-slate-800">
          <input
            {...common}
            type="checkbox"
            checked={value === true}
            onChange={(event) => set(event.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-indigo-600"
          />
          <span>
            {field.label}
            {field.required && <span className="ml-0.5 text-rose-500">*</span>}
          </span>
        </label>
      );
    case 'rating': {
      const scale = field.scale ?? DEFAULT_RATING_SCALE;
      const current = typeof value === 'number' ? value : 0;
      const stars = scale <= 5;
      return (
        <div className="flex gap-1">
          {Array.from({ length: scale }, (_, index) => {
            const score = index + 1;
            const filled = score <= current;
            return (
              <button
                key={score}
                type="button"
                aria-pressed={score === current}
                aria-label={`${score} of ${scale}`}
                disabled={preview}
                onClick={() => set(score === current ? undefined : score)}
                className={cn(
                  'flex h-9 items-center justify-center rounded-md text-sm transition-colors',
                  stars ? 'w-9' : 'w-9 border font-medium',
                  stars && (filled ? 'text-amber-400' : 'text-slate-300 hover:text-amber-300'),
                  !stars &&
                    (score === current
                      ? 'border-indigo-500 bg-indigo-600 text-white'
                      : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'),
                  preview && 'cursor-default',
                )}
              >
                {stars ? (
                  <svg
                    viewBox="0 0 24 24"
                    className="h-7 w-7"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" />
                  </svg>
                ) : (
                  score
                )}
              </button>
            );
          })}
        </div>
      );
    }
  }
}

interface FieldBlockProps extends FieldInputProps {
  error?: string;
}

/** Label, help text, input and error message for one field. */
export function FieldBlock({ field, error, ...props }: FieldBlockProps) {
  return (
    <div>
      {field.type !== 'checkbox' && (
        <label htmlFor={`field-${field.id}`} className="block text-sm font-medium text-slate-800">
          {field.label}
          {field.required && <span className="ml-0.5 text-rose-500">*</span>}
        </label>
      )}
      {field.helpText && <p className="mt-0.5 text-xs text-slate-500">{field.helpText}</p>}
      <div className={field.type === 'checkbox' ? '' : 'mt-2'}>
        <FieldInput field={field} invalid={Boolean(error)} {...props} />
      </div>
      {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}
