import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router';
import { cn } from '../lib/cn';
import { StatusBadge } from './Badge';

interface FormHeaderProps {
  formId: string;
  title: string;
  latestVersion: number | null;
  hasUnpublishedChanges: boolean;
  actions?: ReactNode;
}

const TABS = [
  { to: 'edit', label: 'Build' },
  { to: 'responses', label: 'Responses' },
  { to: 'summary', label: 'Summary' },
];

export function FormHeader({
  formId,
  title,
  latestVersion,
  hasUnpublishedChanges,
  actions,
}: FormHeaderProps) {
  return (
    <div className="border-b border-slate-200 bg-white px-6">
      <div className="flex items-center justify-between gap-4 pt-4">
        <div className="min-w-0">
          <div className="text-xs text-slate-500">
            <Link to="/" className="hover:text-slate-700">
              Forms
            </Link>
            <span className="mx-1.5">/</span>
          </div>
          <div className="mt-0.5 flex items-center gap-3">
            <h1 className="truncate text-lg font-semibold text-slate-900">{title}</h1>
            <StatusBadge
              latestVersion={latestVersion}
              hasUnpublishedChanges={hasUnpublishedChanges}
            />
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      </div>
      <nav className="mt-3 flex gap-6 text-sm">
        {TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={`/forms/${formId}/${tab.to}`}
            className={({ isActive }) =>
              cn(
                '-mb-px border-b-2 pb-2.5 font-medium',
                isActive
                  ? 'border-indigo-600 text-indigo-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800',
              )
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
