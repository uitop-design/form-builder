import {
  DEFAULT_RATING_SCALE,
  FIELD_TYPE_META,
  type FieldCondition,
  type FormField,
} from '@form-builder/schema';
import { inputClass, Setting, Toggle } from './controls';

interface ConditionEditorProps {
  field: FormField;
  fields: FormField[];
  onChange: (condition: FieldCondition | undefined) => void;
}

function valueChoices(source: FormField): { value: string; label: string }[] | null {
  switch (source.type) {
    case 'select':
      return (source.options ?? []).map((option) => ({ value: option, label: option }));
    case 'checkbox':
      return [
        { value: 'true', label: 'Checked' },
        { value: 'false', label: 'Unchecked' },
      ];
    case 'rating':
      return Array.from({ length: source.scale ?? DEFAULT_RATING_SCALE }, (_, index) => ({
        value: String(index + 1),
        label: String(index + 1),
      }));
    default:
      return null;
  }
}

function defaultValue(source: FormField): string {
  return valueChoices(source)?.[0]?.value ?? '';
}

export function ConditionEditor({ field, fields, onChange }: ConditionEditorProps) {
  const index = fields.findIndex((item) => item.id === field.id);
  const candidates = fields
    .slice(0, Math.max(0, index))
    .filter((item) => FIELD_TYPE_META[item.type].canDriveConditions);
  const condition = field.condition;
  const source = condition ? fields.find((item) => item.id === condition.fieldId) : undefined;

  if (candidates.length === 0 && !condition) {
    return (
      <p className="text-xs text-slate-500">
        Add a select, checkbox, rating, number or short text field above this one to show it
        conditionally.
      </p>
    );
  }

  const first = candidates[0];

  return (
    <div className="space-y-3">
      <Toggle
        label="Show only when another field matches"
        checked={Boolean(condition)}
        onChange={(enabled) =>
          onChange(
            enabled && first ? { fieldId: first.id, equals: defaultValue(first) } : undefined,
          )
        }
      />
      {condition && (
        <div className="space-y-3 rounded-lg bg-violet-50/60 p-3 ring-1 ring-violet-100">
          <Setting label="When field">
            <select
              value={condition.fieldId}
              onChange={(event) => {
                const next = candidates.find((item) => item.id === event.target.value);
                if (next) onChange({ fieldId: next.id, equals: defaultValue(next) });
              }}
              className={inputClass}
            >
              {!source && <option value={condition.fieldId}>Missing field</option>}
              {candidates.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </Setting>
          <Setting label="Equals">
            {source && valueChoices(source) ? (
              <select
                value={condition.equals}
                onChange={(event) => onChange({ ...condition, equals: event.target.value })}
                className={inputClass}
              >
                {valueChoices(source)?.map((choice) => (
                  <option key={choice.value} value={choice.value}>
                    {choice.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                value={condition.equals}
                onChange={(event) => onChange({ ...condition, equals: event.target.value })}
                placeholder="Exact answer"
                className={inputClass}
              />
            )}
          </Setting>
        </div>
      )}
    </div>
  );
}
