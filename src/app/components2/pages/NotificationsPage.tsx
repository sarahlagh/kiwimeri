import { IonContent } from '@ionic/react';
import { useLingui } from '@lingui/react/macro';
import { lazy, Suspense } from 'react';
import PageTemplate from '../PageTemplate';

const Notifications = lazy(() =>
  import('@/features/notifications-ui').then(m => ({
    default: m.Notifications
  }))
);

const NotificationsPage = () => {
  const { t } = useLingui();
  return (
    <PageTemplate title={t`Notifications`}>
      <IonContent>
        <Suspense>
          <Notifications />
        </Suspense>
      </IonContent>
    </PageTemplate>
  );
};

export default NotificationsPage;
