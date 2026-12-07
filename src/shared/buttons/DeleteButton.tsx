import { APPICONS } from '@/constants';
import AreYouSureAlert from '@/shared/modals/AreYouSureAlert';
import { IonButton, IonIcon } from '@ionic/react';
import { ReactNode, useState } from 'react';

type DeleteButtonProps = {
  slot?: string | undefined;
  onConfirm: () => void;
  onClose?: (role?: string) => void;
  message?: string;
  color?: string;
  fill?: 'clear' | 'outline' | 'solid' | 'default';
  disabled?: boolean;
} & React.HTMLAttributes<HTMLIonButtonElement> & {
    readonly children?: ReactNode;
  };

const DeleteButton = ({
  slot = '',
  onConfirm,
  onClose,
  color,
  fill,
  disabled = false,
  message,
  children
}: DeleteButtonProps) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <IonButton
        slot={slot}
        expand="block"
        disabled={disabled}
        color={color}
        fill={fill}
        onClick={() => setIsOpen(true)}
      >
        {children}
        <IonIcon icon={APPICONS.deleteAction}></IonIcon>
      </IonButton>

      <AreYouSureAlert
        isOpen={isOpen}
        message={message}
        onClose={confirmed => {
          if (confirmed) {
            onConfirm();
          }
          if (onClose) onClose(confirmed ? 'confirm' : 'cancel');
          setIsOpen(false);
        }}
      />
    </>
  );
};
export default DeleteButton;
