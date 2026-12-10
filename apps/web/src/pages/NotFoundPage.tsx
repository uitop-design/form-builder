import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <div className="mx-auto mt-24 max-w-md text-center">
      <p className="text-sm font-semibold text-indigo-600">404</p>
      <h1 className="mt-2 text-2xl font-semibold">Page not found</h1>
      <Link
        to="/"
        className="mt-6 inline-block text-sm font-medium text-indigo-600 hover:underline"
      >
        Back to forms
      </Link>
    </div>
  );
}
