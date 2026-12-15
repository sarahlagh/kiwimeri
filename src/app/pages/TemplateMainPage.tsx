import { MAIN_CONTENT_ID } from '@/constants';
import { IonHeader, IonPage } from '@ionic/react';
import { ReactNode } from 'react';

type TemplateMainPageProps = {
  readonly children?: ReactNode;
};

const TemplateMainPage = ({ children }: TemplateMainPageProps) => {
  return (
    <IonPage id={MAIN_CONTENT_ID}>
      <IonHeader></IonHeader>
      {children}
    </IonPage>
  );
};
export default TemplateMainPage;
