import { arrayMove } from '@dnd-kit/sortable';
import type { FieldType, FormDefinition, FormField } from '@form-builder/schema';
import { useReducer } from 'react';
import { copyField, createField } from './fieldFactory';

export interface BuilderState extends FormDefinition {
  selectedId: string | null;
  dirty: boolean;
}

export type BuilderAction =
  | { type: 'load'; definition: FormDefinition }
  | { type: 'setMeta'; patch: Partial<Pick<FormDefinition, 'title' | 'description'>> }
  | { type: 'add'; fieldType: FieldType; index?: number }
  | { type: 'move'; activeId: string; overId: string }
  | { type: 'update'; id: string; patch: Partial<FormField> }
  | { type: 'remove'; id: string }
  | { type: 'duplicate'; id: string }
  | { type: 'select'; id: string | null }
  | { type: 'saved' };

const EMPTY: BuilderState = {
  title: '',
  description: '',
  fields: [],
  selectedId: null,
  dirty: false,
};

function insertAt<T>(items: readonly T[], index: number, item: T): T[] {
  const next = [...items];
  next.splice(Math.max(0, Math.min(index, items.length)), 0, item);
  return next;
}

function reducer(state: BuilderState, action: BuilderAction): BuilderState {
  switch (action.type) {
    case 'load': {
      // Keep the selection when the same form is reloaded after a save.
      const keep = action.definition.fields.some((field) => field.id === state.selectedId);
      return { ...action.definition, selectedId: keep ? state.selectedId : null, dirty: false };
    }
    case 'setMeta':
      return { ...state, ...action.patch, dirty: true };
    case 'add': {
      const field = createField(action.fieldType);
      const index = action.index ?? state.fields.length;
      return {
        ...state,
        fields: insertAt(state.fields, index, field),
        selectedId: field.id,
        dirty: true,
      };
    }
    case 'move': {
      const from = state.fields.findIndex((field) => field.id === action.activeId);
      const to = state.fields.findIndex((field) => field.id === action.overId);
      if (from < 0 || to < 0 || from === to) return state;
      return { ...state, fields: arrayMove(state.fields, from, to), dirty: true };
    }
    case 'update':
      return {
        ...state,
        fields: state.fields.map((field) =>
          field.id === action.id ? { ...field, ...action.patch } : field,
        ),
        dirty: true,
      };
    case 'remove': {
      const index = state.fields.findIndex((field) => field.id === action.id);
      // Fields that were shown only when the removed field matched lose their condition.
      const fields = state.fields
        .filter((field) => field.id !== action.id)
        .map((field) =>
          field.condition?.fieldId === action.id ? { ...field, condition: undefined } : field,
        );
      const neighbour = fields[Math.min(index, fields.length - 1)];
      return { ...state, fields, selectedId: neighbour?.id ?? null, dirty: true };
    }
    case 'duplicate': {
      const index = state.fields.findIndex((field) => field.id === action.id);
      const source = state.fields[index];
      if (!source) return state;
      const copy = copyField(source);
      return {
        ...state,
        fields: insertAt(state.fields, index + 1, copy),
        selectedId: copy.id,
        dirty: true,
      };
    }
    case 'select':
      return { ...state, selectedId: action.id };
    case 'saved':
      return { ...state, dirty: false };
  }
}

export function useBuilder() {
  return useReducer(reducer, EMPTY);
}
