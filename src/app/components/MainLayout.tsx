import { MAIN_CONTENT_ID } from '@/constants';
import { IonPage, IonSplitPane } from '@ionic/react';
import { ReactNode, useEffect, useRef } from 'react';
import MainMenu, { MainMenuHandle } from './MainMenu';

import { useQueryResults } from '@/core/db/queries-helper';
import { getNotificationColor } from '@/core/notifications/notifications';
import { notifsSvc } from '@/core/notifications/notifications.service';
import fetchAnnotsConflictsQuery from '@/domain/space-merging/queries/fetchAnnotsConflictsQuery';
import fetchItemsConflictsQuery from '@/domain/space-merging/queries/fetchItemsConflictsQuery';
import fetchRemotesQuery from '@/domain/synchronization/queries/fetchRemotesQuery';
import useDeviceSetting from '@/shared/hooks/useDeviceSetting';
import useLoadQuery from '@/shared/hooks/useLoadQuery';
import fetchNotificationsQuery from '@/shared/queries/fetchNotificationsQuery';
import { Outlet } from 'react-router';
import LayoutContext from '../context/LayoutContext';
import { useToastContext } from '../context/ToastContext';
import InitialRoutingProvider from '../providers/InitialRoutingProvider';
import './MainLayout.scss';

type MainLayoutProps = {
  menuContent?: ReactNode;
} & {
  readonly children?: ReactNode; // for tests
};
const MainLayout = ({ menuContent, children }: MainLayoutProps) => {
  const isMinified = useDeviceSetting('minifyMenu');
  useLoadQuery(fetchNotificationsQuery, { all: true });
  useLoadQuery(fetchRemotesQuery, {});
  useLoadQuery(fetchItemsConflictsQuery, {});
  useLoadQuery(fetchAnnotsConflictsQuery, {});

  // menu ref
  const menuRef = useRef<MainMenuHandle | null>(null);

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
    <InitialRoutingProvider>
      <LayoutContext
        value={{
          openMenu() {
            menuRef.current?.open();
          },
          closeMenu() {
            menuRef.current?.close();
          }
        }}
      >
        <IonSplitPane
          id="main-split-pane"
          className={isMinified ? 'minified-menu' : ''}
          when={'md'}
          contentId={MAIN_CONTENT_ID}
        >
          {menuContent && <MainMenu ref={menuRef} menuContent={menuContent} />}
          <IonPage id={MAIN_CONTENT_ID}>
            <Outlet />
            {children}
          </IonPage>
        </IonSplitPane>
      </LayoutContext>
    </InitialRoutingProvider>
  );
};

export default MainLayout;
