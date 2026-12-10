import { DEFAULT_RATING_SCALE, type FieldType, type FormField } from '@form-builder/schema';

const DEFAULT_LABELS: Record<FieldType, string> = {
  short_text: 'Short answer',
  long_text: 'Long answer',
  number: 'Number',
  email: 'Email address',
  select: 'Choose an option',
  checkbox: 'I agree',
  rating: 'How would you rate it?',
  date: 'Date',
};

function newFieldId(type: FieldType): string {
  const prefix = type.split('_')[0] ?? 'field';
  return `${prefix}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createField(type: FieldType): FormField {
  const field: FormField = {
    id: newFieldId(type),
    type,
    label: DEFAULT_LABELS[type],
    required: false,
  };
  if (type === 'select') field.options = ['Option 1', 'Option 2', 'Option 3'];
  if (type === 'rating') field.scale = DEFAULT_RATING_SCALE;
  return field;
}

export function copyField(field: FormField): FormField {
  return {
    ...structuredClone(field),
    id: newFieldId(field.type),
    label: `${field.label} (copy)`,
  };
}
