import Link from 'next/link';
import { ROUTES } from '@/config/routes';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-3xl font-bold text-[var(--foreground)]">404</h1>
      <p className="text-sm text-[var(--muted-foreground)]">
        The page you are looking for could not be found.
      </p>
      <Link
        href={ROUTES.HOME}
        className="inline-flex h-[40px] items-center rounded-[10px] bg-[var(--primary)] px-5 text-sm font-semibold text-[var(--primary-foreground)] transition hover:bg-[var(--primary-dark)]"
      >
        Go home
      </Link>
    </div>
  );
}
