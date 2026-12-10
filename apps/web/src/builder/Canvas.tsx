import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import type { FormField } from '@form-builder/schema';
import { cn } from '../lib/cn';
import { CANVAS_ID } from './dragData';
import { FieldCard } from './FieldCard';
import type { BuilderAction } from './useBuilder';

interface CanvasProps {
  title: string;
  description: string;
  fields: FormField[];
  selectedId: string | null;
  issues: Map<string, string>;
  /** Field id the dragged palette item would be inserted before, or `CANVAS_ID` for the end. */
  dropTarget: string | null;
  dispatch: (action: BuilderAction) => void;
}

export function Canvas({
  title,
  description,
  fields,
  selectedId,
  issues,
  dropTarget,
  dispatch,
}: CanvasProps) {
  const { setNodeRef, isOver } = useDroppable({ id: CANVAS_ID });
  const labels = new Map(fields.map((field) => [field.id, field.label]));

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: clicking the empty canvas clears the selection
    // biome-ignore lint/a11y/useKeyWithClickEvents: keyboard users deselect with the settings panel
    <section
      className="min-w-0 flex-1 overflow-y-auto bg-slate-100/70 px-8 py-8"
      onClick={(event) => {
        if (event.target === event.currentTarget) dispatch({ type: 'select', id: null });
      }}
    >
      <div className="mx-auto max-w-2xl">
        <div className="rounded-xl border border-slate-200 border-t-4 border-t-indigo-500 bg-white px-6 py-5 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-900">{title || 'Untitled form'}</h2>
          {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
        </div>

        <div
          ref={setNodeRef}
          className={cn(
            'mt-4 space-y-3 rounded-xl pb-4',
            fields.length === 0 && 'border-2 border-dashed border-slate-300 p-10',
            isOver && fields.length === 0 && 'border-indigo-400 bg-indigo-50/50',
          )}
        >
          {fields.length === 0 && (
            <p className="text-center text-sm text-slate-500">
              Drag a field from the palette to start building.
            </p>
          )}
          <SortableContext
            items={fields.map((field) => field.id)}
            strategy={verticalListSortingStrategy}
          >
            {fields.map((field) => (
              <FieldCard
                key={field.id}
                field={field}
                sourceLabel={field.condition ? labels.get(field.condition.fieldId) : undefined}
                selected={field.id === selectedId}
                issue={issues.get(field.id)}
                showDropLine={dropTarget === field.id}
                onSelect={() => dispatch({ type: 'select', id: field.id })}
                onDuplicate={() => dispatch({ type: 'duplicate', id: field.id })}
                onRemove={() => dispatch({ type: 'remove', id: field.id })}
              />
            ))}
          </SortableContext>
          {dropTarget === CANVAS_ID && fields.length > 0 && (
            <div className="h-0.5 rounded bg-indigo-500" />
          )}
        </div>
      </div>
    </section>
  );
}
