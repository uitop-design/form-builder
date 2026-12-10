import { useCallback } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { FormHeader } from '../components/FormHeader';
import { ErrorState, Loading } from '../components/States';
import { api, type ResponseFilters } from '../lib/api';
import { formatDateTime } from '../lib/format';
import { useAsync } from '../lib/useAsync';
import { readFilters, writeFilters } from '../responses/filters';
import { ResponseFilterBar } from '../responses/ResponseFilters';
import { FieldSummaryCard } from '../summary/FieldSummaryCard';

export function SummaryPage() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  const filterKey = params.toString();

  const form = useAsync(() => api.getForm(id), [id]);
  const summary = useAsync(() => api.summary(id, filters), [id, filterKey]);
  const changeFilters = useCallback(
    (next: ResponseFilters) => setParams(writeFilters(next), { replace: true }),
    [setParams],
  );

  const data = summary.data;

  return (
    <div className="flex flex-1 flex-col">
      {form.data && (
        <FormHeader
          formId={id}
          title={form.data.title}
          latestVersion={form.data.versions[0]?.version ?? null}
          hasUnpublishedChanges={form.data.hasUnpublishedChanges}
        />
      )}
      <div className="space-y-5 px-6 py-5">
        {data && (
          <div className="flex flex-wrap items-end justify-between gap-4">
            <ResponseFilterBar
              filters={filters}
              columns={[]}
              versions={data.versions}
              onChange={changeFilters}
              showFieldFilter={false}
            />
            <div className="flex gap-8 text-right">
              <div>
                <p className="text-xs text-slate-500">Responses</p>
                <p className="text-2xl font-semibold tabular-nums">{data.responseCount}</p>
              </div>
              {data.lastResponseAt && (
                <div>
                  <p className="text-xs text-slate-500">Latest</p>
                  <p className="pt-1.5 text-sm font-medium">
                    {formatDateTime(data.lastResponseAt)}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
        {summary.error && <ErrorState error={summary.error} onRetry={summary.reload} />}
        {summary.loading && !data && <Loading />}
        {data && (
          <div className="grid gap-4 lg:grid-cols-2">
            {data.fields.map((field) => (
              <FieldSummaryCard key={field.fieldId} summary={field} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
