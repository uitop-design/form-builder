import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

const TONES = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  amber: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  slate: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
} as const;

export function Badge({ tone, children }: { tone: keyof typeof TONES; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
        TONES[tone],
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({
  latestVersion,
  hasUnpublishedChanges,
}: {
  latestVersion: number | null;
  hasUnpublishedChanges: boolean;
}) {
  if (latestVersion === null) return <Badge tone="slate">Draft</Badge>;
  if (hasUnpublishedChanges)
    return <Badge tone="amber">v{latestVersion} · unpublished edits</Badge>;
  return <Badge tone="green">Live · v{latestVersion}</Badge>;
}
