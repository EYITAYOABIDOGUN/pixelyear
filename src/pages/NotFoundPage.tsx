import { Link } from 'react-router-dom';
import { Logo } from '../components/ui/Logo';

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center py-20 text-center">
      <Logo size={48} />
      <h1 className="mt-5 text-2xl font-extrabold">This pixel doesn&apos;t exist</h1>
      <p className="mt-2 max-w-xs text-sm text-muted">The page you were looking for has wandered off the grid.</p>
      <Link
        to="/"
        className="mt-6 inline-flex min-h-12 items-center rounded-2xl bg-accent px-5 text-sm font-bold text-accent-ink shadow-soft"
      >
        Back to the year
      </Link>
    </div>
  );
}
