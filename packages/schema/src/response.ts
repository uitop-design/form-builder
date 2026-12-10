import { z } from 'zod';
import type { FormField } from './definition';
import { type Answers, type AnswerValue, DEFAULT_RATING_SCALE } from './fields';
import { isFieldVisible } from './visibility';

const REQUIRED_MESSAGE = 'This field is required';

function valueSchema(field: FormField): z.ZodType<AnswerValue> {
  switch (field.type) {
    case 'short_text':
      return z.string().trim().min(1, REQUIRED_MESSAGE).max(200, 'Keep it under 200 characters');
    case 'long_text':
      return z.string().trim().min(1, REQUIRED_MESSAGE).max(5000, 'Keep it under 5000 characters');
    case 'email':
      return z.email('Enter a valid email address');
    case 'number': {
      let schema = z.number({ error: 'Enter a number' });
      if (field.min !== undefined) schema = schema.min(field.min, `Must be at least ${field.min}`);
      if (field.max !== undefined) schema = schema.max(field.max, `Must be at most ${field.max}`);
      return schema;
    }
    case 'select': {
      const options = field.options ?? [];
      return z.string().refine((value) => options.includes(value), 'Choose one of the options');
    }
    case 'checkbox':
      return z.boolean();
    case 'rating': {
      const scale = field.scale ?? DEFAULT_RATING_SCALE;
      return z.number().int().min(1, 'Pick a rating').max(scale, `Ratings go up to ${scale}`);
    }
    case 'date':
      return z.iso.date('Enter a valid date');
  }
}

function isEmpty(value: unknown): boolean {
  return (
    value === undefined || value === null || (typeof value === 'string' && value.trim() === '')
  );
}

/**
 * Drops empty values and answers to fields that are hidden by their conditions, so a
 * value typed into a field that later got hidden never blocks a submission.
 */
function normalizeAnswers(fields: readonly FormField[], input: unknown): unknown {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return input;

  const raw: Record<string, AnswerValue> = {};
  for (const [key, value] of Object.entries(input)) {
    if (isEmpty(value)) continue;
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      raw[key] = value;
    }
  }

  const result: Record<string, unknown> = {};
  for (const field of fields) {
    if (field.id in raw && isFieldVisible(field, fields, raw)) result[field.id] = raw[field.id];
  }
  return result;
}

/** Builds a Zod schema that validates answers for one version of a form. */
export function buildResponseSchema(fields: readonly FormField[]): z.ZodType<Answers> {
  const shape: Record<string, z.ZodOptional<z.ZodType<AnswerValue>>> = {};
  for (const field of fields) shape[field.id] = valueSchema(field).optional();

  const answers = z
    .object(shape)
    .strip()
    .superRefine((values, ctx) => {
      for (const field of fields) {
        if (!field.required || !isFieldVisible(field, fields, values)) continue;
        const value = values[field.id];
        if (value === undefined) {
          ctx.addIssue({ code: 'custom', path: [field.id], message: REQUIRED_MESSAGE });
        } else if (field.type === 'checkbox' && value !== true) {
          ctx.addIssue({ code: 'custom', path: [field.id], message: 'Please tick this box' });
        }
      }
    })
    .transform((values) => {
      const clean: Answers = {};
      for (const [key, value] of Object.entries(values)) {
        if (value !== undefined) clean[key] = value;
      }
      return clean;
    });

  return z.preprocess((input) => normalizeAnswers(fields, input), answers);
}

export type AnswerValidation =
  | { ok: true; answers: Answers }
  | { ok: false; errors: Record<string, string> };

/** Validates answers and returns the first error message per field id. */
export function validateAnswers(fields: readonly FormField[], input: unknown): AnswerValidation {
  const result = buildResponseSchema(fields).safeParse(input);
  if (result.success) return { ok: true, answers: result.data };

  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.length > 0 ? String(issue.path[0]) : '_form';
    errors[key] ??= issue.message;
  }
  return { ok: false, errors };
}
