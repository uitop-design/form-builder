import { type Answers, DEFAULT_RATING_SCALE, type FieldSummary } from '@form-builder/schema';
import type { ResponseColumn } from './columns';

export interface SummaryInput {
  version: number;
  answers: Answers;
}

const TEXT_SAMPLES = 5;

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function average(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  return round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

/** Per-field statistics. `responses` are expected newest first, so text samples are recent. */
export function summarizeFields(
  columns: readonly ResponseColumn[],
  responses: readonly SummaryInput[],
): FieldSummary[] {
  return columns.map((column): FieldSummary => {
    const relevant = responses.filter((response) => column.versions.includes(response.version));
    const values = relevant
      .map((response) => response.answers[column.id])
      .filter((value) => value !== undefined);
    const base = {
      fieldId: column.id,
      label: column.label,
      type: column.type,
      total: relevant.length,
      answered: values.length,
    };

    switch (column.type) {
      case 'select': {
        const counts = new Map<string, number>((column.options ?? []).map((option) => [option, 0]));
        for (const value of values) counts.set(String(value), (counts.get(String(value)) ?? 0) + 1);
        return {
          ...base,
          kind: 'choice',
          options: [...counts].map(([value, count]) => ({ value, count })),
        };
      }
      case 'checkbox': {
        const yes = values.filter((value) => value === true).length;
        return {
          ...base,
          kind: 'choice',
          options: [
            { value: 'Yes', count: yes },
            { value: 'No', count: values.length - yes },
          ],
        };
      }
      case 'rating': {
        const scale = column.scale ?? DEFAULT_RATING_SCALE;
        const numbers = values.filter((value): value is number => typeof value === 'number');
        return {
          ...base,
          kind: 'rating',
          scale,
          average: average(numbers),
          distribution: Array.from({ length: scale }, (_, index) => ({
            value: index + 1,
            count: numbers.filter((value) => value === index + 1).length,
          })),
        };
      }
      case 'number': {
        const numbers = values.filter((value): value is number => typeof value === 'number');
        return {
          ...base,
          kind: 'number',
          average: average(numbers),
          min: numbers.length > 0 ? Math.min(...numbers) : null,
          max: numbers.length > 0 ? Math.max(...numbers) : null,
        };
      }
      case 'date': {
        const dates = values.map(String).sort();
        return {
          ...base,
          kind: 'date',
          earliest: dates[0] ?? null,
          latest: dates.at(-1) ?? null,
        };
      }
      default:
        return {
          ...base,
          kind: 'text',
          samples: [...new Set(values.map(String))].slice(0, TEXT_SAMPLES),
        };
    }
  });
}
