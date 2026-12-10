import type { ResponseFilters } from '../lib/api';

const KEYS = ['version', 'from', 'to', 'q', 'field', 'value'] as const;

export function readFilters(params: URLSearchParams): ResponseFilters {
  const filters: ResponseFilters = {};
  for (const key of KEYS) {
    const value = params.get(key);
    if (value) filters[key] = value;
  }
  return filters;
}

export function writeFilters(filters: ResponseFilters, page = 1): URLSearchParams {
  const params = new URLSearchParams();
  for (const key of KEYS) {
    const value = filters[key];
    if (value) params.set(key, value);
  }
  if (page > 1) params.set('page', String(page));
  return params;
}
