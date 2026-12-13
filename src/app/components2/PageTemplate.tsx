import { DeepSearchButton } from '@/features/search';
import { MainSyncButton } from '@/features/synchronization-ui';
import useIsWideEnough from '@/shared/hooks/useIsWideEnough';
import {
  InputCustomEvent,
  IonButtons,
  IonHeader,
  IonInput,
  IonMenuButton,
  IonTitle,
  IonToolbar
} from '@ionic/react';
import { ReactNode } from 'react';
import NotificationsAlertButton from './NotificationsAlertButton';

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
            <NotificationsAlertButton />
            {headerEnd}
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      {children}
    </>
  );
};

export default PageTemplate;
