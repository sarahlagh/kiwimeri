import { APPICONS } from '@/constants';
import { useQueryResults } from '@/core/db/queries-helper';
import fetchNotificationsQuery from '@/shared/queries/fetchNotificationsQuery';
import {
  IonButton,
  IonButtons,
  IonHeader,
  IonIcon,
  IonMenuButton,
  IonTitle,
  IonToolbar
} from '@ionic/react';
import { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { NOTIFICATIONS_ROUTE } from '../routes';

type PageTemplateProps = {
  title: string;
} & {
  readonly children?: ReactNode;
};

const PageTemplate = ({ title, children }: PageTemplateProps) => {
  const navigate = useNavigate();
  const notifications = useQueryResults(fetchNotificationsQuery).filter(
    n => n.ackAt === undefined
  );

  return (
    <>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonMenuButton />
          </IonButtons>
          <IonTitle>{title}</IonTitle>
          <IonButtons slot="end">
            {notifications.length > 0 && (
              <IonButton
                color="danger"
                onClick={() => navigate(NOTIFICATIONS_ROUTE)}
              >
                <IonIcon icon={APPICONS.notificationsPage} />
              </IonButton>
            )}
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      {children}
    </>
  );
};

export default PageTemplate;
