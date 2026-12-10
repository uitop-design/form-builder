import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { FIELD_TYPE_META, type FormField } from '@form-builder/schema';
import { FieldIcon } from '../components/FieldIcon';
import { FieldBlock } from '../form/FieldInput';
import { cn } from '../lib/cn';

interface FieldCardProps {
  field: FormField;
  sourceLabel?: string;
  selected: boolean;
  issue?: string;
  showDropLine: boolean;
  onSelect: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
}

function conditionText(field: FormField, sourceLabel?: string): string | null {
  if (!field.condition) return null;
  const value =
    field.condition.equals === 'true'
      ? 'checked'
      : field.condition.equals === 'false'
        ? 'unchecked'
        : `"${field.condition.equals}"`;
  return `Shown when "${sourceLabel ?? 'missing field'}" is ${value}`;
}

export function FieldCard({
  field,
  sourceLabel,
  selected,
  issue,
  showDropLine,
  onSelect,
  onDuplicate,
  onRemove,
}: FieldCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: field.id,
  });
  const condition = conditionText(field, sourceLabel);

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn('relative', isDragging && 'z-10 opacity-60')}
    >
      {showDropLine && (
        <div className="absolute -top-2 right-0 left-0 h-0.5 rounded bg-indigo-500" />
      )}
      {/* biome-ignore lint/a11y/useSemanticElements: the card contains buttons, so it cannot be one */}
      <div
        role="button"
        tabIndex={0}
        onClick={onSelect}
        onKeyDown={(event) => {
          if (event.key === 'Enter') onSelect();
        }}
        className={cn(
          'group rounded-xl border bg-white p-4 pl-10 shadow-sm transition',
          selected
            ? 'border-indigo-500 ring-2 ring-indigo-100'
            : 'border-slate-200 hover:border-slate-300',
        )}
      >
        <button
          type="button"
          aria-label="Drag to reorder"
          className="absolute top-4 left-3 cursor-grab touch-none rounded p-0.5 text-slate-300 hover:bg-slate-100 hover:text-slate-500"
          {...attributes}
          {...listeners}
        >
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
            <circle cx="7" cy="5" r="1.4" />
            <circle cx="13" cy="5" r="1.4" />
            <circle cx="7" cy="10" r="1.4" />
            <circle cx="13" cy="10" r="1.4" />
            <circle cx="7" cy="15" r="1.4" />
            <circle cx="13" cy="15" r="1.4" />
          </svg>
        </button>

        <div className="mb-3 flex items-center gap-2 text-xs text-slate-500">
          <FieldIcon type={field.type} className="h-3.5 w-3.5" />
          <span>{FIELD_TYPE_META[field.type].label}</span>
          {condition && (
            <span className="truncate rounded bg-violet-50 px-1.5 py-0.5 font-medium text-violet-700">
              {condition}
            </span>
          )}
          <span className="ml-auto flex gap-1 opacity-0 transition group-hover:opacity-100">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onDuplicate();
              }}
              className="rounded px-1.5 py-0.5 hover:bg-slate-100 hover:text-slate-800"
            >
              Duplicate
            </button>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onRemove();
              }}
              className="rounded px-1.5 py-0.5 text-rose-600 hover:bg-rose-50"
            >
              Delete
            </button>
          </span>
        </div>

        <div className="pointer-events-none">
          <FieldBlock field={field} value={undefined} preview />
        </div>

        {issue && <p className="mt-3 text-xs font-medium text-amber-700">{issue}</p>}
      </div>
    </div>
  );
}
