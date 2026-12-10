import type { FieldType, FormField } from '@form-builder/schema';

export interface VersionFields {
  id: string;
  version: number;
  publishedAt: Date;
  fields: FormField[];
}

export interface ResponseColumn {
  id: string;
  label: string;
  type: FieldType;
  options?: string[];
  scale?: number;
  /** Version numbers that contained this field. */
  versions: number[];
}

/**
 * Merges the fields of every published version into one column list: fields of the newest
 * version first, in their current order, followed by fields that were removed later on.
 */
export function collectColumns(versions: readonly VersionFields[]): ResponseColumn[] {
  const newestFirst = [...versions].sort((a, b) => b.version - a.version);
  const columns = new Map<string, ResponseColumn>();

  for (const version of newestFirst) {
    for (const field of version.fields) {
      const existing = columns.get(field.id);
      if (existing) {
        existing.versions.push(version.version);
        continue;
      }
      columns.set(field.id, {
        id: field.id,
        label: field.label,
        type: field.type,
        options: field.options,
        scale: field.scale,
        versions: [version.version],
      });
    }
  }

  return [...columns.values()];
}
