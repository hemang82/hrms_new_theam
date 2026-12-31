'use client';

import dynamic from 'next/dynamic';

const HrmsClientApp = dynamic(() => import('./HrmsClientApp'), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-sm font-medium text-[var(--muted-foreground)]">
        Loading...
      </div>
    </div>
  ),
});

export default function HrmsClientLoader() {
  return <HrmsClientApp />;
}
