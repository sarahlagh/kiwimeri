import { IonAlert } from '@ionic/react';
import { useLingui } from '@lingui/react/macro';
import { useRef } from 'react';

type AreYouSureDialogProps = {
  trigger?: string;
  isOpen?: boolean;
  onClose: (confirmed: boolean) => void;
  header?: string;
  message?: string;
} & React.HTMLAttributes<HTMLIonAlertElement>;

const AreYouSureAlert = ({
  trigger,
  isOpen,
  onClose,
  header,
  message
}: AreYouSureDialogProps) => {
  const { t } = useLingui();
  const modalRef = useRef<HTMLIonModalElement>(null);

  return (
    <IonAlert
      isOpen={isOpen}
      trigger={trigger}
      header={header || t`Are you sure?`}
      message={message}
      buttons={[
        {
          text: t`Cancel`,
          role: 'cancel',
          handler: () => {
            modalRef.current?.dismiss();
            onClose(false);
          }
        },
        {
          text: t`Confirm`,
          role: 'confirm',
          handler: () => {
            modalRef.current?.dismiss(null, 'confirm');
            onClose(true);
          }
        }
      ]}
      onDidDismiss={() => {
        onClose(false);
      }}
    />
  );
};
export default AreYouSureAlert;
