import { type AnswerValue, isFieldVisible, validateAnswers } from '@form-builder/schema';
import { type FormEvent, useState } from 'react';
import { useParams } from 'react-router';
import { Button } from '../components/Button';
import { FieldBlock } from '../form/FieldInput';
import { ApiError, api } from '../lib/api';
import { useAsync } from '../lib/useAsync';

type Draft = Record<string, AnswerValue | undefined>;

export function PublicFormPage() {
  const { slug = '' } = useParams();
  const { data: form, error, loading } = useAsync(() => api.getPublished(slug), [slug]);
  const [answers, setAnswers] = useState<Draft>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string>();
  const [done, setDone] = useState(false);

  if (loading) {
    return <div className="p-16 text-center text-sm text-slate-500">Loading form...</div>;
  }
  if (error || !form) {
    return (
      <div className="mx-auto mt-24 max-w-md text-center">
        <h1 className="text-xl font-semibold">This form is not available</h1>
        <p className="mt-2 text-sm text-slate-500">
          It may have been unpublished or the link is wrong.
        </p>
      </div>
    );
  }

  const fields = form.fields;
  const shown = fields.filter((field) => isFieldVisible(field, fields, answers));

  function change(fieldId: string, value: AnswerValue | undefined) {
    const next = { ...answers, [fieldId]: value };
    setAnswers(next);
    // After the first submit attempt, re-validate as the respondent types.
    if (touched) {
      const result = validateAnswers(fields, next);
      setErrors(result.ok ? {} : result.errors);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    setSubmitError(undefined);

    const result = validateAnswers(fields, answers);
    if (!result.ok) {
      setErrors(result.errors);
      const first = fields.find((field) => result.errors[field.id]);
      if (first) document.getElementById(`field-${first.id}`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await api.submit(slug, result.answers);
      setDone(true);
    } catch (reason) {
      if (reason instanceof ApiError && reason.body.fields) {
        setErrors(reason.body.fields);
      } else {
        setSubmitError(reason instanceof Error ? reason.message : 'Could not send your answers');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="rounded-xl border border-slate-200 border-t-4 border-t-indigo-500 bg-white px-6 py-6 shadow-sm">
          <h1 className="text-2xl font-semibold text-slate-900">{form.title}</h1>
          {form.description && <p className="mt-2 text-sm text-slate-600">{form.description}</p>}
        </div>

        {done ? (
          <div className="mt-4 rounded-xl border border-slate-200 bg-white px-6 py-10 text-center shadow-sm">
            <h2 className="text-lg font-semibold">Thanks, your answers were sent</h2>
            <p className="mt-1 text-sm text-slate-500">You can close this page now.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3">
            {shown.map((field) => (
              <div
                key={field.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <FieldBlock
                  field={field}
                  value={answers[field.id]}
                  error={errors[field.id]}
                  onChange={(value) => change(field.id, value)}
                />
              </div>
            ))}
            {submitError && <p className="text-sm text-rose-600">{submitError}</p>}
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-slate-400">
                <span className="text-rose-500">*</span> required
              </span>
              <Button type="submit" variant="primary" disabled={submitting} className="px-5 py-2">
                {submitting ? 'Sending...' : 'Submit'}
              </Button>
            </div>
          </form>
        )}
        <p className="mt-8 text-center text-xs text-slate-400">Version {form.version}</p>
      </div>
    </div>
  );
}
