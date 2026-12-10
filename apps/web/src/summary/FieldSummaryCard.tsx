import type { FieldSummary } from '@form-builder/schema';
import { FieldIcon } from '../components/FieldIcon';
import { formatDate, percent } from '../lib/format';

function Bar({ label, count, total }: { label: string; count: number; total: number }) {
  const share = percent(count, total);
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span className="text-slate-700">{label}</span>
        <span className="tabular-nums text-slate-500">
          {count} <span className="text-slate-400">· {share}%</span>
        </span>
      </div>
      <div className="mt-1 h-2 rounded-full bg-slate-100">
        <div className="h-2 rounded-full bg-indigo-500" style={{ width: `${share}%` }} />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-2xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function Body({ summary }: { summary: FieldSummary }) {
  switch (summary.kind) {
    case 'choice':
      return (
        <div className="space-y-2.5">
          {summary.options.map((option) => (
            <Bar
              key={option.value}
              label={option.value}
              count={option.count}
              total={summary.answered}
            />
          ))}
        </div>
      );
    case 'rating': {
      const peak = Math.max(1, ...summary.distribution.map((item) => item.count));
      return (
        <div className="flex items-end gap-6">
          <Stat
            label="Average"
            value={
              summary.average === null ? '-' : `${summary.average.toFixed(1)} / ${summary.scale}`
            }
          />
          <div className="flex h-20 flex-1 items-end gap-1">
            {summary.distribution.map((item) => (
              <div key={item.value} className="flex flex-1 flex-col items-center gap-1">
                <div
                  className="w-full rounded-t bg-amber-400"
                  style={{ height: `${Math.max(2, (item.count / peak) * 56)}px` }}
                  title={`${item.value}: ${item.count}`}
                />
                <span className="text-[10px] text-slate-500">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }
    case 'number':
      return (
        <div className="grid grid-cols-3 gap-4">
          <Stat label="Average" value={summary.average?.toLocaleString('en-US') ?? '-'} />
          <Stat label="Min" value={summary.min?.toLocaleString('en-US') ?? '-'} />
          <Stat label="Max" value={summary.max?.toLocaleString('en-US') ?? '-'} />
        </div>
      );
    case 'date':
      return (
        <div className="grid grid-cols-2 gap-4">
          <Stat label="Earliest" value={summary.earliest ? formatDate(summary.earliest) : '-'} />
          <Stat label="Latest" value={summary.latest ? formatDate(summary.latest) : '-'} />
        </div>
      );
    case 'text':
      return summary.samples.length === 0 ? (
        <p className="text-sm text-slate-400">No answers yet.</p>
      ) : (
        <ul className="space-y-1.5">
          {summary.samples.map((sample) => (
            <li
              key={sample}
              className="truncate rounded-md bg-slate-50 px-3 py-1.5 text-sm text-slate-700"
            >
              {sample}
            </li>
          ))}
        </ul>
      );
  }
}

export function FieldSummaryCard({ summary }: { summary: FieldSummary }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          <span className="mt-0.5 text-slate-400">
            <FieldIcon type={summary.type} />
          </span>
          <h3 className="text-sm font-semibold text-slate-800">{summary.label}</h3>
        </div>
        <span className="shrink-0 text-xs text-slate-500 tabular-nums">
          {summary.answered} of {summary.total} answered
        </span>
      </div>
      <div className="mt-4">
        <Body summary={summary} />
      </div>
    </div>
  );
}
