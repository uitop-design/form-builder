import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { StatusBadge } from '../components/Badge';
import { Button } from '../components/Button';
import { ErrorState, Loading } from '../components/States';
import { api } from '../lib/api';
import { formatDateTime, plural } from '../lib/format';
import { useAsync } from '../lib/useAsync';

export function FormsPage() {
  const navigate = useNavigate();
  const { data: forms, error, loading, reload } = useAsync(() => api.listForms(), []);
  const [title, setTitle] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string>();

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    setCreating(true);
    setCreateError(undefined);
    try {
      const form = await api.createForm(title.trim());
      navigate(`/forms/${form.id}/edit`);
    } catch (reason) {
      setCreateError(reason instanceof Error ? reason.message : 'Could not create the form');
      setCreating(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Forms</h1>
          <p className="mt-1 text-sm text-slate-500">
            Build a form, publish a version and share the link.
          </p>
        </div>
        <form onSubmit={handleCreate} className="flex gap-2">
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="New form title"
            className="w-64 rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
          <Button type="submit" variant="primary" disabled={creating || !title.trim()}>
            Create form
          </Button>
        </form>
      </div>
      {createError && <p className="mt-2 text-right text-sm text-rose-600">{createError}</p>}

      {loading && !forms && <Loading />}
      {error && <ErrorState error={error} onRetry={reload} />}

      {forms && forms.length === 0 && (
        <div className="mt-10 rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
          No forms yet. Give your first form a title above.
        </div>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {forms?.map((form) => (
          <div
            key={form.id}
            className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <Link
                to={`/forms/${form.id}/edit`}
                className="font-semibold text-slate-900 hover:text-indigo-700"
              >
                {form.title}
              </Link>
              <StatusBadge
                latestVersion={form.latestVersion}
                hasUnpublishedChanges={form.hasUnpublishedChanges}
              />
            </div>
            <p className="mt-1 line-clamp-2 text-sm text-slate-500">
              {form.description || 'No description'}
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Responses</dt>
                <dd className="font-semibold">{form.responseCount}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Fields</dt>
                <dd className="font-semibold">{form.fieldCount}</dd>
              </div>
            </dl>
            <p className="mt-3 text-xs text-slate-400">
              {form.lastResponseAt
                ? `Last response ${formatDateTime(form.lastResponseAt)}`
                : `Edited ${formatDateTime(form.updatedAt)}`}
            </p>
            <div className="mt-4 flex gap-2 border-t border-slate-100 pt-4 text-sm">
              <Link
                to={`/forms/${form.id}/edit`}
                className="font-medium text-indigo-600 hover:underline"
              >
                Edit
              </Link>
              <Link
                to={`/forms/${form.id}/responses`}
                className="font-medium text-slate-600 hover:underline"
              >
                {plural(form.responseCount, 'response')}
              </Link>
              {form.latestVersion !== null && (
                <a
                  href={`/f/${form.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="ml-auto font-medium text-slate-600 hover:underline"
                >
                  Open form
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
