import Loading from '@/shared/components/Loading';
import { useLingui } from '@lingui/react/macro';
import { lazy, Suspense } from 'react';
import PageTemplate from '../PageTemplate';

const SynchronizationSettings = lazy(() =>
  import('@/features/synchronization-ui').then(m => ({
    default: m.SynchronizationSettings
  }))
);

const SynchronizationPage = () => {
  const { t } = useLingui();
  return (
    <PageTemplate title={t`Synchronization & Backup`}>
      <Suspense fallback={<Loading top="50%" />}>
        <SynchronizationSettings />
      </Suspense>
    </PageTemplate>
  );
};

export default SynchronizationPage;
