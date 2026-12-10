import type { FormField } from '@form-builder/schema';

export interface FormListItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  fieldCount: number;
  responseCount: number;
  latestVersion: number | null;
  publishedAt: Date | null;
  hasUnpublishedChanges: boolean;
  lastResponseAt: Date | null;
  updatedAt: Date;
}

export interface VersionInfo {
  id: string;
  version: number;
  publishedAt: Date;
  fieldCount: number;
  responseCount: number;
}

export interface FormDetail {
  id: string;
  slug: string;
  title: string;
  description: string;
  fields: FormField[];
  versions: VersionInfo[];
  hasUnpublishedChanges: boolean;
  updatedAt: Date;
}

export interface PublishedForm {
  formId: string;
  versionId: string;
  slug: string;
  version: number;
  title: string;
  description: string;
  fields: FormField[];
}
