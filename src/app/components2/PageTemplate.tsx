import {
  IonButtons,
  IonHeader,
  IonMenuButton,
  IonTitle,
  IonToolbar
} from '@ionic/react';
import { ReactNode } from 'react';

type PageTemplateProps = {
  title: string;
} & {
  readonly children?: ReactNode;
};

const PageTemplate = ({ title, children }: PageTemplateProps) => {
  return (
    <>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonMenuButton />
          </IonButtons>
          <IonTitle>{title}</IonTitle>
        </IonToolbar>
      </IonHeader>

      {children}
    </>
  );
};

export default PageTemplate;
