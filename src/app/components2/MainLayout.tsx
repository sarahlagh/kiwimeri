import { MAIN_CONTENT_ID } from '@/constants';
import { IonSplitPane } from '@ionic/react';
import { useState } from 'react';
import AppRouterOutlet from '../AppRouterOutlet';
import MainMenu from './MainMenu';

import './MainLayout.scss';

const MainLayout2 = () => {
  const [isMinified, setIsMinified] = useState(false);

  return (
    <IonSplitPane
      className={isMinified ? 'minified-menu' : ''}
      when={'md'}
      contentId={MAIN_CONTENT_ID}
      onIonSplitPaneVisible={event => {
        console.debug('visible', event.detail.visible);
      }}
    >
      <MainMenu minifiedState={[isMinified, setIsMinified]} />
      <AppRouterOutlet />
    </IonSplitPane>
  );
};

export default MainLayout2;
