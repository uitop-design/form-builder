import type { ResponseColumn, ResponseRow } from '../lib/api';
import { formatAnswer, formatDateTime } from '../lib/format';

interface ResponsesTableProps {
  columns: ResponseColumn[];
  rows: ResponseRow[];
}

function Cell({ column, row }: { column: ResponseColumn; row: ResponseRow }) {
  const value = row.answers[column.id];
  if (value === undefined) {
    return (
      <span className="text-slate-300">{column.versions.includes(row.version) ? '-' : 'n/a'}</span>
    );
  }
  if (column.type === 'rating' && typeof value === 'number') {
    return (
      <span className="font-medium tabular-nums">
        {value}
        <span className="text-slate-400">/{column.scale ?? 5}</span>
      </span>
    );
  }
  if (column.type === 'checkbox') {
    return value === true ? (
      <span className="text-emerald-600">Yes</span>
    ) : (
      <span className="text-slate-400">No</span>
    );
  }
  return <span title={formatAnswer(value)}>{formatAnswer(value)}</span>;
}

export function ResponsesTable({ columns, rows }: ResponsesTableProps) {
  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
        No responses match these filters.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
      <table className="min-w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
          <tr>
            <th className="sticky left-0 bg-slate-50 px-4 py-2.5 whitespace-nowrap">Submitted</th>
            <th className="px-3 py-2.5">Ver.</th>
            {columns.map((column) => (
              <th key={column.id} className="max-w-56 min-w-32 px-3 py-2.5">
                <span className="line-clamp-2">{column.label}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => (
            <tr key={row.id} className="hover:bg-slate-50/70">
              <td className="sticky left-0 bg-white px-4 py-2.5 whitespace-nowrap text-slate-600">
                {formatDateTime(row.submittedAt)}
              </td>
              <td className="px-3 py-2.5 text-slate-500">v{row.version}</td>
              {columns.map((column) => (
                <td key={column.id} className="max-w-56 truncate px-3 py-2.5 text-slate-800">
                  <Cell column={column} row={row} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
