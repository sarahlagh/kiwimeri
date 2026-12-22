import { IonButton, IonIcon, IonSpinner } from '@ionic/react';
import { useState } from 'react';

type IconButtonProps = { icon: string } & React.HTMLAttributes<HTMLButtonElement> &
  React.HTMLAttributes<HTMLIonButtonElement>;

const IconLoadingButton = (props: IconButtonProps) => {
  const [loading, setLoading] = useState(false);
  return (
    <IonButton
      fill="clear"
      color={'dark'}
      {...props}
      onClick={async (e) => {
        if (!props.onClick) return;
        setLoading(true);
        await props.onClick(e);
        setLoading(false);
      }}
    >
      {loading && <IonSpinner name="circular" />}
      {!loading && <IonIcon icon={props.icon} />}
    </IonButton>
  );
};

export default IconLoadingButton;
