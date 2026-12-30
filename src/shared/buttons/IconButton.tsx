import type { JSX } from '@ionic/core/components';
import { IonButton, IonIcon } from '@ionic/react';

type IconButtonProps = {
  icon: string;
} & React.HTMLAttributes<HTMLButtonElement> &
  React.HTMLAttributes<HTMLIonButtonElement> &
  JSX.IonButton;

const IconButton = (props: IconButtonProps) => {
  return (
    <IonButton fill="clear" color={'dark'} {...props}>
      <IonIcon icon={props.icon} />
    </IonButton>
  );
};

export default IconButton;
