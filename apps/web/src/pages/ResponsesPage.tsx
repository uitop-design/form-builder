import { useCallback } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { buttonClass } from '../components/Button';
import { FormHeader } from '../components/FormHeader';
import { ErrorState, Loading } from '../components/States';
import { api, type ResponseFilters } from '../lib/api';
import { plural } from '../lib/format';
import { useAsync } from '../lib/useAsync';
import { readFilters, writeFilters } from '../responses/filters';
import { ResponseFilterBar } from '../responses/ResponseFilters';
import { ResponsesTable } from '../responses/ResponsesTable';

export function ResponsesPage() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  const page = Math.max(1, Number(params.get('page') ?? 1));
  const filterKey = params.toString();

  const form = useAsync(() => api.getForm(id), [id]);
  const result = useAsync(() => api.listResponses(id, filters, page), [id, filterKey]);

  const changeFilters = useCallback(
    (next: ResponseFilters) => setParams(writeFilters(next), { replace: true }),
    [setParams],
  );

  const data = result.data;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="flex flex-1 flex-col">
      {form.data && (
        <FormHeader
          formId={id}
          title={form.data.title}
          latestVersion={form.data.versions[0]?.version ?? null}
          hasUnpublishedChanges={form.data.hasUnpublishedChanges}
          actions={
            <a href={api.exportUrl(id, filters)} className={buttonClass('secondary')} download>
              Export CSV
            </a>
          }
        />
      )}

      <div className="space-y-4 px-6 py-5">
        {data && (
          <ResponseFilterBar
            filters={filters}
            columns={data.columns}
            versions={data.versions}
            onChange={changeFilters}
          />
        )}

        {result.error && <ErrorState error={result.error} onRetry={result.reload} />}
        {result.loading && !data && <Loading />}

        {data && (
          <>
            <div className="flex items-center justify-between text-sm text-slate-500">
              <span>
                {plural(data.total, 'response')}
                {result.loading && <span className="ml-2 text-slate-400">updating...</span>}
              </span>
              {pages > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setParams(writeFilters(filters, page - 1))}
                    className={buttonClass('secondary', 'px-2 py-1')}
                  >
                    Previous
                  </button>
                  <span className="tabular-nums">
                    {page} / {pages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= pages}
                    onClick={() => setParams(writeFilters(filters, page + 1))}
                    className={buttonClass('secondary', 'px-2 py-1')}
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
            <ResponsesTable columns={data.columns} rows={data.items} />
          </>
        )}
      </div>
    </div>
  );
}
