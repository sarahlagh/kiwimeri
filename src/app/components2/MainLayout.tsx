import { MAIN_CONTENT_ID } from '@/constants';
import { IonPage, IonSplitPane } from '@ionic/react';
import { useEffect, useState } from 'react';
import MainMenu from './MainMenu';

import { useQueryResults } from '@/core/db/queries-helper';
import { getNotificationColor } from '@/core/notifications/notifications';
import { notifsSvc } from '@/core/notifications/notifications.service';
import useDeviceSetting from '@/shared/hooks/useDeviceSetting';
import useLoadQuery from '@/shared/hooks/useLoadQuery';
import fetchNotificationsQuery from '@/shared/queries/fetchNotificationsQuery';
import AppRouterOutlet from '../AppRouterOutlet';
import { useToastContext } from '../context/ToastContext';
import './MainLayout.scss';

const MainLayout2 = () => {
  const [isMinified, setIsMinified] = useState(false);
  useLoadQuery(fetchNotificationsQuery, { all: true });

  // theme
  const theme = useDeviceSetting('theme');
  useEffect(() => {
    document.documentElement.classList.toggle(
      'ion-palette-dark',
      theme === 'dark'
    );
  }, [theme]);

  // notifications
  const { setPersistentToast } = useToastContext();
  const notifications = useQueryResults(fetchNotificationsQuery).filter(
    n => n.ackAt === undefined
  );
  useEffect(() => {
    if (notifications.length > 0) {
      setPersistentToast(
        notifications[0].message,
        getNotificationColor(notifications[0].level),
        () => notifsSvc.ack(notifications[0].id)
      );
    }
  }, [notifications, setPersistentToast]);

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
