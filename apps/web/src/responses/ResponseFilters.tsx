import { DEFAULT_RATING_SCALE } from '@form-builder/schema';
import { useEffect, useState } from 'react';
import type { ResponseColumn, ResponseFilters, VersionOption } from '../lib/api';
import { formatDate } from '../lib/format';

interface ResponseFiltersProps {
  filters: ResponseFilters;
  columns: ResponseColumn[];
  versions: VersionOption[];
  onChange: (filters: ResponseFilters) => void;
  showFieldFilter?: boolean;
}

const control =
  'rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500';

function valueChoices(
  column: ResponseColumn | undefined,
): { value: string; label: string }[] | null {
  if (!column) return null;
  switch (column.type) {
    case 'select':
      return (column.options ?? []).map((option) => ({ value: option, label: option }));
    case 'checkbox':
      return [
        { value: 'true', label: 'Yes' },
        { value: 'false', label: 'No' },
      ];
    case 'rating':
      return Array.from({ length: column.scale ?? DEFAULT_RATING_SCALE }, (_, index) => ({
        value: String(index + 1),
        label: String(index + 1),
      }));
    default:
      return null;
  }
}

export function ResponseFilterBar({
  filters,
  columns,
  versions,
  onChange,
  showFieldFilter = true,
}: ResponseFiltersProps) {
  const [search, setSearch] = useState(filters.q ?? '');
  const filterable = columns.filter((column) => valueChoices(column) !== null);
  const fieldColumn = columns.find((column) => column.id === filters.field);
  const choices = valueChoices(fieldColumn);

  // Debounce the free-text search so typing does not fire a request per key.
  useEffect(() => {
    if ((filters.q ?? '') === search) return;
    const timer = window.setTimeout(() => onChange({ ...filters, q: search || undefined }), 350);
    return () => window.clearTimeout(timer);
  }, [search, filters, onChange]);

  const set = (patch: ResponseFilters) => onChange({ ...filters, ...patch });
  const active = Object.values(filters).some(Boolean);

  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="text-xs font-medium text-slate-600">
        Version
        <select
          value={filters.version ?? ''}
          onChange={(event) => set({ version: event.target.value || undefined })}
          className={`${control} mt-1 block`}
        >
          <option value="">All versions</option>
          {versions.map((version) => (
            <option key={version.version} value={version.version}>
              v{version.version} · {formatDate(version.publishedAt)}
            </option>
          ))}
        </select>
      </label>
      <label className="text-xs font-medium text-slate-600">
        From
        <input
          type="date"
          value={filters.from ?? ''}
          onChange={(event) => set({ from: event.target.value || undefined })}
          className={`${control} mt-1 block`}
        />
      </label>
      <label className="text-xs font-medium text-slate-600">
        To
        <input
          type="date"
          value={filters.to ?? ''}
          onChange={(event) => set({ to: event.target.value || undefined })}
          className={`${control} mt-1 block`}
        />
      </label>
      {showFieldFilter && (
        <>
          <label className="text-xs font-medium text-slate-600">
            Answer
            <select
              value={filters.field ?? ''}
              onChange={(event) => {
                const column = columns.find((item) => item.id === event.target.value);
                set({
                  field: column?.id,
                  value: column ? valueChoices(column)?.[0]?.value : undefined,
                });
              }}
              className={`${control} mt-1 block max-w-52`}
            >
              <option value="">Any field</option>
              {filterable.map((column) => (
                <option key={column.id} value={column.id}>
                  {column.label}
                </option>
              ))}
            </select>
          </label>
          {choices && (
            <label className="text-xs font-medium text-slate-600">
              equals
              <select
                value={filters.value ?? ''}
                onChange={(event) => set({ value: event.target.value })}
                className={`${control} mt-1 block max-w-44`}
              >
                {choices.map((choice) => (
                  <option key={choice.value} value={choice.value}>
                    {choice.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="min-w-48 flex-1 text-xs font-medium text-slate-600">
            Search answers
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Name, email, comment..."
              className={`${control} mt-1 block w-full`}
            />
          </label>
        </>
      )}
      {active && (
        <button
          type="button"
          onClick={() => {
            setSearch('');
            onChange({});
          }}
          className="pb-2 text-sm font-medium text-slate-500 hover:text-slate-800"
        >
          Reset
        </button>
      )}
    </div>
  );
}
