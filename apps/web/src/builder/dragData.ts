import type { FieldType } from '@form-builder/schema';

export const CANVAS_ID = 'canvas';

export interface PaletteDragData {
  source: 'palette';
  fieldType: FieldType;
}

export function isPaletteDrag(data: unknown): data is PaletteDragData {
  return typeof data === 'object' && data !== null && 'source' in data && data.source === 'palette';
}
