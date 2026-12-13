import { IonContent } from '@ionic/react';
import { lazy, Suspense } from 'react';
import PageTemplate from '../PageTemplate';

const DevTools = lazy(() =>
  import('@/features/dev-tools').then(m => ({
    default: m.DevTools
  }))
);

const DevToolsPage = () => {
  // const showDevTools = useShowDevTools();
  // if (!showDevTools) {
  //   return <NotFoundPage />;
  // }
  return (
    <PageTemplate title="test dev tools page">
      <IonContent>
        <Suspense>
          <DevTools />
        </Suspense>
      </IonContent>
    </PageTemplate>
  );
};

export default DevToolsPage;
