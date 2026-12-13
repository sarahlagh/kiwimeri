import { APPICONS } from '@/constants';
import { useQueryResults } from '@/core/db/queries-helper';
import { DeepSearchButton } from '@/features/search';
import { MainSyncButton } from '@/features/synchronization-ui';
import useIsWideEnough from '@/shared/hooks/useIsWideEnough';
import fetchNotificationsQuery from '@/shared/queries/fetchNotificationsQuery';
import {
  InputCustomEvent,
  IonButton,
  IonButtons,
  IonHeader,
  IonIcon,
  IonInput,
  IonMenuButton,
  IonTitle,
  IonToolbar
} from '@ionic/react';
import { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { NOTIFICATIONS_ROUTE } from '../routes';

type PageTemplateProps = {
  title: string;
  titleEditable?: boolean;
  onTitleEdited?: (textEdited: string) => void;
  onSyncEnd?: (resp: { success: boolean }) => void;
  headerEnd?: ReactNode;
} & {
  readonly children?: ReactNode;
};

const PageTemplate = ({
  title,
  titleEditable,
  onTitleEdited,
  onSyncEnd,
  headerEnd,
  children
}: PageTemplateProps) => {
  const isWideEnough = useIsWideEnough();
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

          {!titleEditable && <IonTitle>{title}</IonTitle>}
          {titleEditable && (
            <IonInput
              className="invisible"
              style={{ marginLeft: isWideEnough ? '20px' : '0' }}
              value={title}
              onIonChange={(e: InputCustomEvent) => {
                if (onTitleEdited && typeof e.detail.value === 'string') {
                  onTitleEdited(e.detail.value || '');
                }
              }}
            />
          )}

          <IonButtons slot="end">
            <DeepSearchButton />
            <MainSyncButton onSyncEnd={onSyncEnd} />
            {headerEnd}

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
