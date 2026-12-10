import { formDefinitionSchema } from '@form-builder/schema';
import { z } from 'zod';

export const createFormSchema = z.object({
  title: z.string().trim().min(1, 'Give the form a title').max(160),
  description: z.string().trim().max(2000).default(''),
});

export type CreateFormInput = z.infer<typeof createFormSchema>;

export const saveDraftSchema = formDefinitionSchema;

export type SaveDraftInput = z.infer<typeof saveDraftSchema>;
