import { MAIN_CONTENT_ID } from '@/constants';
import { IonPage, IonSplitPane } from '@ionic/react';
import { useEffect, useState } from 'react';
import MainMenu from './MainMenu';

import useDeviceSetting from '@/shared/hooks/useDeviceSetting';
import useLoadQuery from '@/shared/hooks/useLoadQuery';
import fetchNotificationsQuery from '@/shared/queries/fetchNotificationsQuery';
import AppRouterOutlet from '../AppRouterOutlet';
import './MainLayout.scss';

const MainLayout2 = () => {
  const [isMinified, setIsMinified] = useState(false);
  useLoadQuery(fetchNotificationsQuery, { all: true });

  const theme = useDeviceSetting('theme');
  useEffect(() => {
    document.documentElement.classList.toggle(
      'ion-palette-dark',
      theme === 'dark'
    );
  }, [theme]);

  return (
    <IonSplitPane
      id="main-split-pane"
      className={isMinified ? 'minified-menu' : ''}
      when={'md'}
      contentId={MAIN_CONTENT_ID}
      onIonSplitPaneVisible={event => {
        console.debug('visible', event.detail.visible);
      }}
    >
      <MainMenu minifiedState={[isMinified, setIsMinified]} />
      <IonPage id={MAIN_CONTENT_ID}>
        <AppRouterOutlet />
      </IonPage>
    </IonSplitPane>
  );
};

export default MainLayout2;
