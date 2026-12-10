import type { Answers, FieldSummary } from '@form-builder/schema';
import type { ResponseColumn } from './columns';

export interface VersionOption {
  version: number;
  publishedAt: Date;
}

export interface ResponseRow {
  id: string;
  version: number;
  submittedAt: Date;
  answers: Answers;
}

export interface ResponsePage {
  columns: ResponseColumn[];
  versions: VersionOption[];
  items: ResponseRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface FormSummary {
  responseCount: number;
  firstResponseAt: Date | null;
  lastResponseAt: Date | null;
  versions: VersionOption[];
  fields: FieldSummary[];
}
