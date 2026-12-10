import type {
  Answers,
  FieldSummary,
  FieldType,
  FormDefinition,
  FormField,
} from '@form-builder/schema';

export interface FormListItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  fieldCount: number;
  responseCount: number;
  latestVersion: number | null;
  publishedAt: string | null;
  hasUnpublishedChanges: boolean;
  lastResponseAt: string | null;
  updatedAt: string;
}

export interface VersionInfo {
  id: string;
  version: number;
  publishedAt: string;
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
  updatedAt: string;
}

export interface PublishedForm {
  slug: string;
  version: number;
  title: string;
  description: string;
  fields: FormField[];
}

export interface ResponseColumn {
  id: string;
  label: string;
  type: FieldType;
  options?: string[];
  scale?: number;
  versions: number[];
}

export interface VersionOption {
  version: number;
  publishedAt: string;
}

export interface ResponseRow {
  id: string;
  version: number;
  submittedAt: string;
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
  firstResponseAt: string | null;
  lastResponseAt: string | null;
  versions: VersionOption[];
  fields: FieldSummary[];
}

export interface ResponseFilters {
  version?: string;
  from?: string;
  to?: string;
  q?: string;
  field?: string;
  value?: string;
}

interface ErrorBody {
  error?: string;
  message?: string;
  fields?: Record<string, string>;
  issues?: { path: string; message: string }[];
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: ErrorBody,
  ) {
    super(body.message ?? body.issues?.[0]?.message ?? body.error ?? `Request failed (${status})`);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as ErrorBody;
    throw new ApiError(response.status, body);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function toQuery(params: object): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

export const api = {
  listForms: () => request<FormListItem[]>('/forms'),
  getForm: (id: string) => request<FormDetail>(`/forms/${id}`),
  createForm: (title: string) =>
    request<FormDetail>('/forms', { method: 'POST', body: JSON.stringify({ title }) }),
  saveDraft: (id: string, definition: FormDefinition) =>
    request<FormDetail>(`/forms/${id}`, { method: 'PUT', body: JSON.stringify(definition) }),
  publish: (id: string) => request<FormDetail>(`/forms/${id}/publish`, { method: 'POST' }),
  deleteForm: (id: string) => request<void>(`/forms/${id}`, { method: 'DELETE' }),
  listResponses: (id: string, filters: ResponseFilters, page: number) =>
    request<ResponsePage>(`/forms/${id}/responses${toQuery({ ...filters, page })}`),
  summary: (id: string, filters: ResponseFilters) =>
    request<FormSummary>(`/forms/${id}/summary${toQuery(filters)}`),
  exportUrl: (id: string, filters: ResponseFilters) =>
    `/api/forms/${id}/responses/export.csv${toQuery(filters)}`,
  getPublished: (slug: string) => request<PublishedForm>(`/public/forms/${slug}`),
  submit: (slug: string, answers: Answers) =>
    request<{ id: string }>(`/public/forms/${slug}/responses`, {
      method: 'POST',
      body: JSON.stringify(answers),
    }),
};
