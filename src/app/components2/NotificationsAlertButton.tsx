import { APPICONS } from '@/constants';
import { useQueryResults } from '@/core/db/queries-helper';
import fetchNotificationsQuery from '@/shared/queries/fetchNotificationsQuery';
import { IonButton, IonIcon } from '@ionic/react';
import { useNavigate } from 'react-router';
import { NOTIFICATIONS_ROUTE } from '../routes';

const NotificationsAlertButton = () => {
  const navigate = useNavigate();
  const notifications = useQueryResults(fetchNotificationsQuery).filter(
    n => n.ackAt === undefined
  );
  if (notifications.length == 0) return null;
  return (
    <IonButton color="danger" onClick={() => navigate(NOTIFICATIONS_ROUTE)}>
      <IonIcon icon={APPICONS.notificationsPage} />
    </IonButton>
  );
};

export default NotificationsAlertButton;
