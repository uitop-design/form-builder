export const FIELD_TYPES = [
  'short_text',
  'long_text',
  'number',
  'email',
  'select',
  'checkbox',
  'rating',
  'date',
] as const;

export type FieldType = (typeof FIELD_TYPES)[number];

/** A single stored answer. Missing answers are simply absent from the record. */
export type AnswerValue = string | number | boolean;

export type Answers = Record<string, AnswerValue>;

export interface FieldTypeMeta {
  type: FieldType;
  label: string;
  description: string;
  /** Whether the field renders a text-like input that can show a placeholder. */
  hasPlaceholder: boolean;
  /** Whether other fields can use this field's value in a visibility condition. */
  canDriveConditions: boolean;
}

export const FIELD_TYPE_META: Record<FieldType, FieldTypeMeta> = {
  short_text: {
    type: 'short_text',
    label: 'Short text',
    description: 'Single line answer',
    hasPlaceholder: true,
    canDriveConditions: true,
  },
  long_text: {
    type: 'long_text',
    label: 'Long text',
    description: 'Paragraph answer',
    hasPlaceholder: true,
    canDriveConditions: false,
  },
  number: {
    type: 'number',
    label: 'Number',
    description: 'Numeric value with limits',
    hasPlaceholder: true,
    canDriveConditions: true,
  },
  email: {
    type: 'email',
    label: 'Email',
    description: 'Validated email address',
    hasPlaceholder: true,
    canDriveConditions: false,
  },
  select: {
    type: 'select',
    label: 'Select',
    description: 'One option from a list',
    hasPlaceholder: false,
    canDriveConditions: true,
  },
  checkbox: {
    type: 'checkbox',
    label: 'Checkbox',
    description: 'Yes / no toggle',
    hasPlaceholder: false,
    canDriveConditions: true,
  },
  rating: {
    type: 'rating',
    label: 'Rating',
    description: 'Stars from 1 to N',
    hasPlaceholder: false,
    canDriveConditions: true,
  },
  date: {
    type: 'date',
    label: 'Date',
    description: 'Calendar date',
    hasPlaceholder: false,
    canDriveConditions: false,
  },
};

export const DEFAULT_RATING_SCALE = 5;

export function isFieldType(value: string): value is FieldType {
  return (FIELD_TYPES as readonly string[]).includes(value);
}
