import type { FieldType } from './fields';

interface SummaryBase {
  fieldId: string;
  label: string;
  type: FieldType;
  /** Responses collected by versions that contained this field. */
  total: number;
  answered: number;
}

export interface ChoiceSummary extends SummaryBase {
  kind: 'choice';
  options: { value: string; count: number }[];
}

export interface RatingSummary extends SummaryBase {
  kind: 'rating';
  scale: number;
  average: number | null;
  distribution: { value: number; count: number }[];
}

export interface NumberSummary extends SummaryBase {
  kind: 'number';
  average: number | null;
  min: number | null;
  max: number | null;
}

export interface TextSummary extends SummaryBase {
  kind: 'text';
  samples: string[];
}

export interface DateSummary extends SummaryBase {
  kind: 'date';
  earliest: string | null;
  latest: string | null;
}

export type FieldSummary =
  | ChoiceSummary
  | RatingSummary
  | NumberSummary
  | TextSummary
  | DateSummary;
