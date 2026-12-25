import { IonIcon, IonLabel } from '@ionic/react';
import './TabButton.scss';

type TabButtonProps = {
  label?: string;
  icon: string;
  disabled?: boolean;
} & React.HTMLAttributes<HTMLButtonElement>;

const TabButton = (props: TabButtonProps) => {
  const hasLabel = props.label !== undefined;
  return (
    <button
      aria-label={props.label}
      {...props}
      disabled={props.disabled}
      className={`tab-button ${props.className} ${hasLabel ? 'has-label' : ''}`}
    >
      <IonIcon icon={props.icon} />
      {hasLabel && <IonLabel>{props.label}</IonLabel>}
    </button>
  );
};

export default TabButton;
