import { useNavigate } from 'react-router';

import useShowDevTools from '@/app/hooks/useShowDevTools';
import {
  DEV_TOOLS_ROUTE,
  GET_ITEM_ROUTE,
  isCollectionRoute,
  NOTIFICATIONS_ROUTE,
  SETTINGS_ROUTE,
  SYNCHRONIZATION_ROUTE,
  WRITING_SESSION_ROUTE
} from '@/app/routes';
import { appConfig } from '@/config';
import { APPICONS } from '@/constants';
import { useQueryResults } from '@/core/db/queries-helper';
import { resumeService } from '@/domain/collection/resume-state.service';
import { deviceSettings } from '@/domain/device-settings/device-settings.service';
import { NotebookSwitcher } from '@/features/collection-notebooks-ui';
import CatchClickLabel from '@/shared/components/CatchClickLabel';
import useDeviceSetting from '@/shared/hooks/useDeviceSetting';
import fetchNotificationsQuery from '@/shared/queries/fetchNotificationsQuery';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonMenuToggle,
  IonToolbar
} from '@ionic/react';
import { useLingui } from '@lingui/react/macro';
import { useMemo } from 'react';
import { useCurrentRoute } from '../context/RouteContext';

interface AppPage {
  key: string;
  url: string;
  icon: string;
  title: string;
  isActive?: () => boolean;
}

const MainMenuList = () => {
  const { t } = useLingui();
  const navigate = useNavigate();
  const route = useCurrentRoute();
  const theme = useDeviceSetting('theme');
  const showDevTools = useShowDevTools();
  const notifications = useQueryResults(fetchNotificationsQuery).filter(
    n => n.ackAt === undefined
  );
  const isCollectionRouteActive = isCollectionRoute(route);

  function isActive(appPage: AppPage) {
    if (appPage.isActive) {
      return appPage.isActive();
    }
    const idx = appPage.url.indexOf('?');
    return route.startsWith(
      idx >= 0 ? appPage.url.substring(0, idx) : appPage.url
    );
  }

  const appPages: AppPage[] = useMemo(() => {
    const pages = [
      {
        key: 'collection',
        title: t`Collection`,
        url: GET_ITEM_ROUTE(
          `${resumeService.getNotebookResumeState()?.lastFolder}`,
          `${resumeService.getNotebookResumeState()?.lastDocument}`
        ),
        icon: APPICONS.collectionPage,
        isActive: () => isCollectionRouteActive
      },
      {
        key: 'write-session',
        title: t`Timed Writing`,
        url: WRITING_SESSION_ROUTE,
        icon: APPICONS.timedWriting
      },
      {
        key: 'settings',
        title: t`Settings`,
        url: SETTINGS_ROUTE,
        icon: APPICONS.settingsPage
      },
      {
        key: 'sync',
        title: t`Synchronization & Backup`,
        url: SYNCHRONIZATION_ROUTE,
        icon: APPICONS.synchronizationPage
      }
    ];
    if (notifications.length > 0) {
      pages.push({
        key: 'notifications',
        title: t`Notifications`,
        url: NOTIFICATIONS_ROUTE,
        icon: APPICONS.notificationsPage
      });
    }
    if (showDevTools) {
      pages.push({
        key: 'devtools',
        title: t`Dev Tools`,
        url: DEV_TOOLS_ROUTE,
        icon: APPICONS.devToolsPage
      });
    }
    return pages;
  }, [isCollectionRouteActive, notifications.length, showDevTools, t]);

  return (
    <>
      <IonContent>
        <IonList id="main-menu-list">
          <IonItem lines="none">
            <NotebookSwitcher />
          </IonItem>
          <IonMenuToggle autoHide={true}>
            {appPages.map(appPage => {
              return (
                <IonItem
                  key={appPage.key}
                  color={isActive(appPage) ? 'primary' : ''}
                  lines="none"
                  detail={false}
                  onClick={() => {
                    navigate(appPage.url);
                  }}
                  button
                >
                  <IonIcon
                    aria-hidden="true"
                    slot="start"
                    icon={appPage.icon}
                  />
                  <IonLabel>{appPage.title}</IonLabel>
                </IonItem>
              );
            })}
          </IonMenuToggle>
        </IonList>
      </IonContent>
      <IonFooter>
        <IonToolbar>
          <IonItem slot="start" lines="none">
            <CatchClickLabel
              goalClicks={7}
              onFinalClick={() => {
                deviceSettings.set('showDevTools', true);
              }}
            >
              {appConfig.KIWIMERI_VERSION}
            </CatchClickLabel>
          </IonItem>
          <IonButtons slot="end">
            <IonButton
              onClick={() => {
                deviceSettings.setTheme(theme === 'dark' ? 'light' : 'dark');
              }}
            >
              {theme === 'light' && (
                <IonIcon icon={APPICONS.themeLight}></IonIcon>
              )}
              {theme === 'dark' && (
                <IonIcon icon={APPICONS.themeDark}></IonIcon>
              )}
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonFooter>
    </>
  );
};

export default MainMenuList;
