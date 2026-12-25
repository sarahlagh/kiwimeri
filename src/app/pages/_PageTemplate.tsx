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
import { useLingui } from '@lingui/react/macro';
import { ReactNode } from 'react';
import NotificationsAlertButton from '../components/NotificationsAlertButton';

type PageTemplateProps = {
  title: string;
  titleEditable?: boolean;
  onTitleEdited?: (textEdited: string) => void;
  onSyncEnd?: (resp: { success: boolean }) => void;
  headerEnd?: ReactNode;
  headerColor?: React.HTMLAttributes<HTMLIonToolbarElement>['color'];
} & {
  readonly children?: ReactNode;
};

const PageTemplate = ({
  title,
  titleEditable,
  onTitleEdited,
  onSyncEnd,
  headerEnd,
  headerColor,
  children
}: PageTemplateProps) => {
  const isWideEnough = useIsWideEnough();
  const { t } = useLingui();

  return (
    <>
      <IonHeader>
        <IonToolbar color={headerColor}>
          <IonButtons slot="start">
            <IonMenuButton aria-label={t`menu`} />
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
