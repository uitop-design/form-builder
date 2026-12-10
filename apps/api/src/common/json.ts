import {
  type Answers,
  type AnswerValue,
  type FormField,
  formFieldSchema,
} from '@form-builder/schema';
import type { Prisma } from '@prisma/client';
import { z } from 'zod';

const storedFieldsSchema = z.array(formFieldSchema);
const storedAnswersSchema = z.record(z.string(), z.union([z.string(), z.number(), z.boolean()]));

export function parseFields(value: Prisma.JsonValue): FormField[] {
  return storedFieldsSchema.parse(value);
}

export function parseAnswers(value: Prisma.JsonValue): Answers {
  const parsed = storedAnswersSchema.safeParse(value);
  return parsed.success ? parsed.data : {};
}

export function toJson(value: FormField[] | Record<string, AnswerValue>): Prisma.InputJsonValue {
  return value as unknown as Prisma.InputJsonValue;
}

/** JSON.stringify with sorted keys, so jsonb key reordering does not look like a change. */
export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value)
      .filter(([, item]) => item !== undefined)
      .sort(([a], [b]) => a.localeCompare(b));
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}
