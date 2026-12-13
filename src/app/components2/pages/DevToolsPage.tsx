import useShowDevTools from '@/app/hooks/useShowDevTools';
import { IonContent } from '@ionic/react';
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
      <IonContent>
        <Suspense>
          <DevTools />
        </Suspense>
      </IonContent>
    </PageTemplate>
  );
};

export default DevToolsPage;
