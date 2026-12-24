import useAppInfo from '@/app/hooks/useAppInfo';
import { MAIN_CONTENT_ID } from '@/constants';
import { useQueryResults } from '@/core/db/queries-helper';
import { getNotificationColor } from '@/core/notifications/notifications';
import { notifsSvc } from '@/core/notifications/notifications.service';
import fetchRemotesQuery from '@/domain/synchronization/queries/fetchRemotesQuery';
import useDeviceSetting from '@/shared/hooks/useDeviceSetting';
import useLoadQuery from '@/shared/hooks/useLoadQuery';
import {
  IonHeader,
  IonIcon,
  IonMenu,
  IonTitle,
  IonToolbar
} from '@ionic/react';
import { useEffect } from 'react';
import fetchNotificationsQuery from '../shared/queries/fetchNotificationsQuery';
import AppRouterOutlet from './AppRouterOutlet';
import MainMenuList from './components/MainMenuList';
import { useToastContext } from './context/ToastContext';

const MainLayout = () => {
  const appName = useAppInfo();
  const theme = useDeviceSetting('theme');
  const { setPersistentToast } = useToastContext();
  useLoadQuery(fetchRemotesQuery, {});
  useLoadQuery(fetchNotificationsQuery, { all: true });
  const notifications = useQueryResults(fetchNotificationsQuery).filter(
    n => n.ackAt === undefined
  );

  useEffect(() => {
    document.documentElement.classList.toggle(
      'ion-palette-dark',
      theme === 'dark'
    );
  }, [theme]);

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
    <>
      <IonMenu menuId="main-menu" contentId={MAIN_CONTENT_ID}>
        <IonHeader>
          <IonToolbar style={{ paddingLeft: '16px' }}>
            <IonIcon
              slot="start"
              src="icon.svg"
              style={{ fontSize: '26px' }}
            ></IonIcon>
            <IonTitle>{appName?.short_name}</IonTitle>
          </IonToolbar>
        </IonHeader>
        <MainMenuList />
      </IonMenu>
      <AppRouterOutlet />
    </>
  );
};

export default MainLayout;
