import { IonButton, IonIcon } from '@ionic/react';

type IconButtonProps = { icon: string; disabled?: boolean } & React.HTMLAttributes<HTMLButtonElement> &
  React.HTMLAttributes<HTMLIonButtonElement>;

const IconButton = (props: IconButtonProps) => {
  return (
    <IonButton fill="clear" color={'dark'} {...props}>
      <IonIcon icon={props.icon} />
    </IonButton>
  );
};

export default IconButton;
