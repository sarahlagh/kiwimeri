import { MAIN_CONTENT_ID } from '@/constants';
import {
  IonButtons,
  IonHeader,
  IonMenuButton,
  IonPage,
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
    <IonPage id={MAIN_CONTENT_ID}>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonMenuButton />
          </IonButtons>
          <IonTitle>{title}</IonTitle>
        </IonToolbar>
      </IonHeader>

      {children}
    </IonPage>
  );
};

export default PageTemplate;
