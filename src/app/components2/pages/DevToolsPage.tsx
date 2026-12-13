import useShowDevTools from '@/app/hooks/useShowDevTools';
import Loading from '@/shared/components/Loading';
import { useLingui } from '@lingui/react/macro';
import { lazy, Suspense } from 'react';
import PageTemplate from '../PageTemplate';
import NotFoundPage from './NotFoundPage';

const DevTools = lazy(() =>
  import('@/features/dev-tools').then(m => ({
    default: m.DevTools
  }))
);

const DevToolsPage = () => {
  const { t } = useLingui();
  const showDevTools = useShowDevTools();
  if (!showDevTools) {
    return <NotFoundPage />;
  }
  return (
    <PageTemplate title={t`Dev Tools`}>
      <Suspense fallback={<Loading top="50%" />}>
        <DevTools />
      </Suspense>
    </PageTemplate>
  );
};

export default DevToolsPage;
