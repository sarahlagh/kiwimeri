import Loading from '@/shared/components/Loading';
import { useLingui } from '@lingui/react/macro';
import { lazy, Suspense } from 'react';
import PageTemplate from '../PageTemplate';

const WritingSession = lazy(() =>
  import('@/features/timed-writing').then(m => ({
    default: m.WritingSession
  }))
);

const WritingSessionPage = () => {
  const { t } = useLingui();
  return (
    <PageTemplate title={t`Timed Writing Session`}>
      <Suspense fallback={<Loading top="50%" />}>
        <WritingSession />
      </Suspense>
    </PageTemplate>
  );
};

export default WritingSessionPage;
