import type { FieldType } from '@form-builder/schema';

const PATHS: Record<FieldType, string> = {
  short_text: 'M4 7h16M4 12h10',
  long_text: 'M4 6h16M4 10h16M4 14h16M4 18h9',
  number: 'M9 4 7 20M17 4l-2 16M4 9h16M3 15h16',
  email: 'M4 6h16v12H4zM4 7l8 6 8-6',
  select: 'M4 5h16v14H4zM9 11l3 3 3-3',
  checkbox: 'M5 5h14v14H5zM8.5 12l2.5 2.5 4.5-5',
  rating: 'M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z',
  date: 'M5 6h14v13H5zM5 10h14M9 4v4M15 4v4',
};

export function FieldIcon({ type, className }: { type: FieldType; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className ?? 'h-4 w-4'}
      aria-hidden="true"
    >
      <path d={PATHS[type]} />
    </svg>
  );
}
