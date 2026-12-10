import {
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { type FieldType, formDefinitionSchema } from '@form-builder/schema';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { Canvas } from '../builder/Canvas';
import { CANVAS_ID, isPaletteDrag } from '../builder/dragData';
import { FieldSettings } from '../builder/FieldSettings';
import { FormSettings } from '../builder/FormSettings';
import { Palette, PaletteChip } from '../builder/Palette';
import { useBuilder } from '../builder/useBuilder';
import { Button } from '../components/Button';
import { FormHeader } from '../components/FormHeader';
import { ErrorState, Loading } from '../components/States';
import { api, type FormDetail } from '../lib/api';
import { useAsync } from '../lib/useAsync';

type SaveState =
  | { kind: 'idle' }
  | { kind: 'busy'; label: string }
  | { kind: 'error'; message: string };

export function BuilderPage() {
  const { id = '' } = useParams();
  const { data: form, error, loading, reload, setData } = useAsync(() => api.getForm(id), [id]);
  const [state, dispatch] = useBuilder();
  const [paletteType, setPaletteType] = useState<FieldType | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [save, setSave] = useState<SaveState>({ kind: 'idle' });

  useEffect(() => {
    if (form) {
      dispatch({
        type: 'load',
        definition: { title: form.title, description: form.description, fields: form.fields },
      });
    }
  }, [form, dispatch]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const definition = useMemo(
    () => ({ title: state.title, description: state.description, fields: state.fields }),
    [state.title, state.description, state.fields],
  );
  const validation = useMemo(() => formDefinitionSchema.safeParse(definition), [definition]);
  const issues = useMemo(() => {
    const byField = new Map<string, string>();
    if (validation.success) return byField;
    for (const issue of validation.error.issues) {
      const [scope, index] = issue.path;
      const field =
        scope === 'fields' && typeof index === 'number' ? state.fields[index] : undefined;
      if (field && !byField.has(field.id)) byField.set(field.id, issue.message);
    }
    return byField;
  }, [validation, state.fields]);

  if (loading && !form) return <Loading />;
  if (error || !form)
    return <ErrorState error={error ?? new Error('Form not found')} onRetry={reload} />;

  const selected = state.fields.find((field) => field.id === state.selectedId);
  const firstIssue = validation.success ? undefined : validation.error.issues[0]?.message;

  function applySaved(next: FormDetail) {
    setData(next);
    dispatch({ type: 'saved' });
  }

  async function run(label: string, task: () => Promise<FormDetail>) {
    setSave({ kind: 'busy', label });
    try {
      applySaved(await task());
      setSave({ kind: 'idle' });
    } catch (reason) {
      setSave({
        kind: 'error',
        message: reason instanceof Error ? reason.message : 'Request failed',
      });
    }
  }

  const saveDraft = () => run('Saving...', () => api.saveDraft(id, definition));
  const publish = () =>
    run('Publishing...', async () => {
      if (state.dirty) await api.saveDraft(id, definition);
      return api.publish(id);
    });

  function handleDragStart(event: DragStartEvent) {
    const data = event.active.data.current;
    if (isPaletteDrag(data)) setPaletteType(data.fieldType);
  }

  function handleDragOver(event: DragOverEvent) {
    if (!isPaletteDrag(event.active.data.current)) return;
    setDropTarget(event.over ? String(event.over.id) : null);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    const data = active.data.current;
    setPaletteType(null);
    setDropTarget(null);
    if (!over) return;

    if (isPaletteDrag(data)) {
      const index = state.fields.findIndex((field) => field.id === over.id);
      dispatch({
        type: 'add',
        fieldType: data.fieldType,
        index: over.id === CANVAS_ID || index < 0 ? state.fields.length : index,
      });
    } else if (active.id !== over.id && over.id !== CANVAS_ID) {
      dispatch({ type: 'move', activeId: String(active.id), overId: String(over.id) });
    }
  }

  const canPublish =
    validation.success && state.fields.length > 0 && (state.dirty || form.hasUnpublishedChanges);
  const latestVersion = form.versions[0]?.version ?? null;

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col">
      <FormHeader
        formId={form.id}
        title={state.title || 'Untitled form'}
        latestVersion={latestVersion}
        hasUnpublishedChanges={state.dirty || form.hasUnpublishedChanges}
        actions={
          <>
            <span className="mr-2 text-xs text-slate-500">
              {save.kind === 'busy' ? (
                save.label
              ) : save.kind === 'error' ? (
                <span className="text-rose-600">{save.message}</span>
              ) : state.dirty ? (
                'Unsaved changes'
              ) : (
                'All changes saved'
              )}
            </span>
            {latestVersion !== null && (
              <a
                href={`/f/${form.slug}`}
                target="_blank"
                rel="noreferrer"
                className="px-2 text-sm font-medium text-slate-600 hover:text-slate-900"
              >
                Open form
              </a>
            )}
            <Button
              onClick={saveDraft}
              disabled={!state.dirty || !validation.success || save.kind === 'busy'}
              title={firstIssue}
            >
              Save draft
            </Button>
            <Button
              variant="primary"
              onClick={publish}
              disabled={!canPublish || save.kind === 'busy'}
              title={firstIssue}
            >
              Publish v{(latestVersion ?? 0) + 1}
            </Button>
          </>
        }
      />

      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={() => {
          setPaletteType(null);
          setDropTarget(null);
        }}
      >
        <div className="flex min-h-0 flex-1">
          <Palette onAdd={(fieldType) => dispatch({ type: 'add', fieldType })} />
          <Canvas
            title={state.title}
            description={state.description}
            fields={state.fields}
            selectedId={state.selectedId}
            issues={issues}
            dropTarget={dropTarget}
            dispatch={dispatch}
          />
          <aside className="w-88 shrink-0 overflow-y-auto border-l border-slate-200 bg-white">
            {selected ? (
              <FieldSettings
                key={selected.id}
                field={selected}
                fields={state.fields}
                onChange={(patch) => dispatch({ type: 'update', id: selected.id, patch })}
                onDuplicate={() => dispatch({ type: 'duplicate', id: selected.id })}
                onRemove={() => dispatch({ type: 'remove', id: selected.id })}
              />
            ) : (
              <FormSettings
                formId={form.id}
                slug={form.slug}
                title={state.title}
                description={state.description}
                versions={form.versions}
                onChange={(patch) => dispatch({ type: 'setMeta', patch })}
              />
            )}
          </aside>
        </div>
        <DragOverlay dropAnimation={null}>
          {paletteType && <PaletteChip type={paletteType} floating />}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
