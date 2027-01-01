'use client';

import dynamic from 'next/dynamic';
import PageBootLoader from '@/components/ui/PageBootLoader';

const HrmsClientApp = dynamic(() => import('./HrmsClientApp'), {
  ssr: false,
  loading: () => <PageBootLoader />,
});

export default function HrmsClientLoader() {
  return <HrmsClientApp />;
}
