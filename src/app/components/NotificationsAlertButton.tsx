import { APPICONS } from '@/constants';
import { useQueryResults } from '@/core/db/queries-helper';
import type { NotificationsProps } from '@/features/notifications-ui';
import LazyComponent from '@/shared/modals/LazyComponent';
import fetchNotificationsQuery from '@/shared/queries/fetchNotificationsQuery';
import { IonButton, IonIcon, useIonModal } from '@ionic/react';
import { lazy } from 'react';

const Notifications = lazy(() =>
  import('@/features/notifications-ui').then(m => ({
    default: m.Notifications
  }))
);

function NotificationsModal(props: NotificationsProps) {
  return (
    <LazyComponent>
      <Notifications {...props} />
    </LazyComponent>
  );
}

const NotificationsAlertButton = () => {
  const notifications = useQueryResults(fetchNotificationsQuery).filter(
    n => n.ackAt === undefined
  );
  const [present, dismiss] = useIonModal(NotificationsModal, {
    dismiss: (data?: string, role?: string) => dismiss(data, role)
  });
  if (notifications.length == 0) return null;
  return (
    <IonButton
      color="danger"
      onClick={() => {
        present({
          cssClass: 'fixed-width-modal'
        });
      }}
    >
      <IonIcon icon={APPICONS.notificationsPage} />
    </IonButton>
  );
};

export default NotificationsAlertButton;
