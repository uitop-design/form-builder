import { z } from 'zod';
import { FIELD_TYPES } from './fields';

export const FIELD_ID_PATTERN = /^[a-z][a-z0-9_-]{0,39}$/i;

export const fieldConditionSchema = z.object({
  fieldId: z.string().min(1),
  equals: z.string().max(200),
});

export const formFieldSchema = z.object({
  id: z.string().regex(FIELD_ID_PATTERN, 'Field ids use letters, digits, dashes and underscores'),
  type: z.enum(FIELD_TYPES),
  label: z.string().trim().min(1, 'Every field needs a label').max(200),
  required: z.boolean(),
  helpText: z.string().max(500).optional(),
  placeholder: z.string().max(120).optional(),
  options: z.array(z.string().trim().min(1, 'Options cannot be empty').max(120)).max(50).optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  scale: z.number().int().min(3).max(10).optional(),
  condition: fieldConditionSchema.optional(),
});

export type FieldCondition = z.infer<typeof fieldConditionSchema>;
export type FormField = z.infer<typeof formFieldSchema>;

export const formFieldsSchema = z
  .array(formFieldSchema)
  .max(100)
  .superRefine((fields, ctx) => {
    const earlier = new Map<string, FormField>();

    fields.forEach((field, index) => {
      if (earlier.has(field.id)) {
        ctx.addIssue({ code: 'custom', path: [index, 'id'], message: 'Field ids must be unique' });
      }

      if (field.type === 'select') {
        const options = field.options ?? [];
        if (options.length < 2) {
          ctx.addIssue({
            code: 'custom',
            path: [index, 'options'],
            message: `"${field.label}" needs at least two options`,
          });
        }
        if (new Set(options).size !== options.length) {
          ctx.addIssue({
            code: 'custom',
            path: [index, 'options'],
            message: `"${field.label}" has duplicate options`,
          });
        }
      }

      if (
        field.type === 'number' &&
        field.min !== undefined &&
        field.max !== undefined &&
        field.min > field.max
      ) {
        ctx.addIssue({
          code: 'custom',
          path: [index, 'min'],
          message: `"${field.label}" has a minimum above its maximum`,
        });
      }

      if (field.condition && !earlier.has(field.condition.fieldId)) {
        ctx.addIssue({
          code: 'custom',
          path: [index, 'condition'],
          message: `"${field.label}" depends on a field that is missing or placed below it`,
        });
      }

      earlier.set(field.id, field);
    });
  });

export const formDefinitionSchema = z.object({
  title: z.string().trim().min(1, 'Give the form a title').max(160),
  description: z.string().trim().max(2000),
  fields: formFieldsSchema,
});

export type FormDefinition = z.infer<typeof formDefinitionSchema>;
