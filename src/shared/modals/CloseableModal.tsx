import { APPICONS } from '@/constants';
import {
  IonButton,
  IonButtons,
  IonHeader,
  IonIcon,
  IonTitle,
  IonToolbar
} from '@ionic/react';
import { MessageDescriptor } from '@lingui/core';
import { useLingui } from '@lingui/react/macro';
import { ReactNode } from 'react';
import { NoOP } from '../utils';

type CloseableModalProps = {
  title: MessageDescriptor;
  dismiss: NoOP;
  readonly children?: ReactNode;
};

const CloseableModal = ({ title, dismiss, children }: CloseableModalProps) => {
  const { i18n } = useLingui();
  return (
    <>
      <IonHeader>
        <IonToolbar>
          <IonTitle>{i18n._(title)}</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={() => dismiss()}>
              <IonIcon icon={APPICONS.closeAction} />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      {children}
    </>
  );
};

export default CloseableModal;
