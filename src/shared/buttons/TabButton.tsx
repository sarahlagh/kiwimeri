import { IonButton, IonIcon, IonLabel } from '@ionic/react';

type TabButtonProps = {
  label?: string;
  icon?: string;
} & React.HTMLAttributes<HTMLIonButtonElement>;

const TabButton = (props: TabButtonProps) => {
  return (
    <IonButton fill="clear" {...props}>
      {props.icon && <IonIcon icon={props.icon} />}
      {props.label && <IonLabel>{props.label}</IonLabel>}
    </IonButton>
  );
};

export default TabButton;
