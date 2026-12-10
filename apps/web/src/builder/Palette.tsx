import { useDraggable } from '@dnd-kit/core';
import { FIELD_TYPE_META, FIELD_TYPES, type FieldType } from '@form-builder/schema';
import { FieldIcon } from '../components/FieldIcon';
import { cn } from '../lib/cn';
import type { PaletteDragData } from './dragData';

export function PaletteChip({ type, floating }: { type: FieldType; floating?: boolean }) {
  const meta = FIELD_TYPE_META[type];
  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-left',
        floating ? 'w-56 shadow-lg ring-2 ring-indigo-500' : 'shadow-sm',
      )}
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-indigo-50 text-indigo-600">
        <FieldIcon type={type} />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium text-slate-800">{meta.label}</span>
        <span className="block truncate text-xs text-slate-500">{meta.description}</span>
      </span>
    </div>
  );
}

function PaletteItem({ type, onAdd }: { type: FieldType; onAdd: (type: FieldType) => void }) {
  const data: PaletteDragData = { source: 'palette', fieldType: type };
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette-${type}`,
    data,
  });

  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={() => onAdd(type)}
      className={cn(
        'block w-full cursor-grab rounded-lg transition hover:-translate-y-px hover:[&>div]:border-indigo-300',
        isDragging && 'opacity-40',
      )}
      {...attributes}
      {...listeners}
    >
      <PaletteChip type={type} />
    </button>
  );
}

export function Palette({ onAdd }: { onAdd: (type: FieldType) => void }) {
  return (
    <aside className="w-64 shrink-0 overflow-y-auto border-r border-slate-200 bg-white p-4">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Fields</h2>
      <p className="mt-1 text-xs text-slate-400">Drag onto the form or click to append.</p>
      <div className="mt-4 space-y-2">
        {FIELD_TYPES.map((type) => (
          <PaletteItem key={type} type={type} onAdd={onAdd} />
        ))}
      </div>
    </aside>
  );
}
