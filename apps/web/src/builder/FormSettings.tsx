import { Link } from 'react-router';
import type { VersionInfo } from '../lib/api';
import { formatDateTime, plural } from '../lib/format';
import { inputClass, Section, Setting } from './controls';

interface FormSettingsProps {
  formId: string;
  slug: string;
  title: string;
  description: string;
  versions: VersionInfo[];
  onChange: (patch: { title?: string; description?: string }) => void;
}

export function FormSettings({
  formId,
  slug,
  title,
  description,
  versions,
  onChange,
}: FormSettingsProps) {
  const publicUrl = `${window.location.origin}/f/${slug}`;

  return (
    <div>
      <Section title="Form">
        <Setting label="Title">
          <input
            value={title}
            onChange={(event) => onChange({ title: event.target.value })}
            className={inputClass}
          />
        </Setting>
        <Setting label="Description">
          <textarea
            value={description}
            rows={3}
            onChange={(event) => onChange({ description: event.target.value })}
            className={inputClass}
          />
        </Setting>
      </Section>

      <Section title="Public link">
        {versions.length > 0 ? (
          <a
            href={publicUrl}
            target="_blank"
            rel="noreferrer"
            className="block truncate text-sm text-indigo-600 hover:underline"
          >
            {publicUrl}
          </a>
        ) : (
          <p className="text-xs text-slate-500">Publish the form to get a shareable link.</p>
        )}
      </Section>

      <Section title="Versions">
        {versions.length === 0 && <p className="text-xs text-slate-500">Nothing published yet.</p>}
        <ol className="space-y-2">
          {versions.map((version, index) => (
            <li key={version.id} className="flex items-center justify-between text-sm">
              <span>
                <span className="font-medium">v{version.version}</span>
                {index === 0 && <span className="ml-1.5 text-xs text-emerald-600">live</span>}
                <span className="block text-xs text-slate-500">
                  {formatDateTime(version.publishedAt)} · {plural(version.fieldCount, 'field')}
                </span>
              </span>
              <Link
                to={`/forms/${formId}/responses?version=${version.version}`}
                className="text-xs font-medium text-slate-600 hover:text-indigo-600"
              >
                {plural(version.responseCount, 'response')}
              </Link>
            </li>
          ))}
        </ol>
      </Section>
    </div>
  );
}
