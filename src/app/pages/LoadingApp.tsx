import { MAIN_CONTENT_ID } from '@/constants';
import Loading from '@/shared/components/Loading';
import { IonApp, IonPage } from '@ionic/react';

const LoadingApp = () => {
  return (
    <IonApp>
      <IonPage id={MAIN_CONTENT_ID}>
        <Loading />
      </IonPage>
    </IonApp>
  );
};
export default LoadingApp;
