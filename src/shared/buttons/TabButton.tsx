import { IonIcon, IonLabel } from '@ionic/react';
import './TabButton.scss';

type TabButtonProps = {
  label: string;
  icon: string;
  disabled?: boolean;
} & React.HTMLAttributes<HTMLButtonElement>;

const TabButton = (props: TabButtonProps) => {
  return (
    <button
      {...props}
      disabled={props.disabled}
      className={`tab-button ${props.className}`}
    >
      <IonIcon icon={props.icon} />
      <IonLabel>{props.label}</IonLabel>
    </button>
  );
};

export default TabButton;
