import { FIELD_TYPE_META, type FormField } from '@form-builder/schema';
import { Button } from '../components/Button';
import { FieldIcon } from '../components/FieldIcon';
import { ConditionEditor } from './ConditionEditor';
import { inputClass, Section, Setting, Toggle } from './controls';
import { OptionsEditor } from './OptionsEditor';

interface FieldSettingsProps {
  field: FormField;
  fields: FormField[];
  onChange: (patch: Partial<FormField>) => void;
  onDuplicate: () => void;
  onRemove: () => void;
}

function optionalNumber(value: string): number | undefined {
  return value === '' ? undefined : Number(value);
}

export function FieldSettings({
  field,
  fields,
  onChange,
  onDuplicate,
  onRemove,
}: FieldSettingsProps) {
  const meta = FIELD_TYPE_META[field.type];

  return (
    <div>
      <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-3">
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-50 text-indigo-600">
          <FieldIcon type={field.type} />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-800">{meta.label}</p>
          <p className="font-mono text-[11px] text-slate-400">{field.id}</p>
        </div>
      </div>

      <Section title="Field">
        <Setting label={field.type === 'checkbox' ? 'Checkbox text' : 'Label'}>
          <input
            value={field.label}
            onChange={(event) => onChange({ label: event.target.value })}
            className={inputClass}
          />
        </Setting>
        <Setting label="Help text">
          <input
            value={field.helpText ?? ''}
            onChange={(event) => onChange({ helpText: event.target.value || undefined })}
            placeholder="Shown under the label"
            className={inputClass}
          />
        </Setting>
        {meta.hasPlaceholder && (
          <Setting label="Placeholder">
            <input
              value={field.placeholder ?? ''}
              onChange={(event) => onChange({ placeholder: event.target.value || undefined })}
              className={inputClass}
            />
          </Setting>
        )}
        <Toggle
          label={field.type === 'checkbox' ? 'Must be checked' : 'Required'}
          checked={field.required}
          onChange={(required) => onChange({ required })}
        />
      </Section>

      {field.type === 'select' && (
        <Section title="Options">
          <OptionsEditor
            options={field.options ?? []}
            onChange={(options) => onChange({ options })}
          />
        </Section>
      )}

      {field.type === 'number' && (
        <Section title="Limits">
          <div className="grid grid-cols-2 gap-3">
            <Setting label="Minimum">
              <input
                type="number"
                value={field.min ?? ''}
                onChange={(event) => onChange({ min: optionalNumber(event.target.value) })}
                className={inputClass}
              />
            </Setting>
            <Setting label="Maximum">
              <input
                type="number"
                value={field.max ?? ''}
                onChange={(event) => onChange({ max: optionalNumber(event.target.value) })}
                className={inputClass}
              />
            </Setting>
          </div>
        </Section>
      )}

      {field.type === 'rating' && (
        <Section title="Scale">
          <Setting label="Highest rating" hint="Up to 5 shows stars, larger scales show numbers.">
            <select
              value={field.scale ?? 5}
              onChange={(event) => onChange({ scale: Number(event.target.value) })}
              className={inputClass}
            >
              {[3, 4, 5, 7, 10].map((scale) => (
                <option key={scale} value={scale}>
                  1 to {scale}
                </option>
              ))}
            </select>
          </Setting>
        </Section>
      )}

      <Section title="Visibility">
        <ConditionEditor
          field={field}
          fields={fields}
          onChange={(condition) => onChange({ condition })}
        />
      </Section>

      <div className="flex gap-2 border-t border-slate-200 px-5 py-4">
        <Button onClick={onDuplicate}>Duplicate</Button>
        <Button variant="danger" onClick={onRemove}>
          Delete field
        </Button>
      </div>
    </div>
  );
}
