import { IonLabel } from '@ionic/react';
import { ReactNode } from 'react';

type ListTopLabelProps = { readonly children?: ReactNode };

const ListTopLabel = ({ children }: ListTopLabelProps) => {
  return (
    <IonLabel style={{ lineHeight: '36px', marginLeft: '18px' }}>
      <i>{children}</i>
    </IonLabel>
  );
};

export default ListTopLabel;
