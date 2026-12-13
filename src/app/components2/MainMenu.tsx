import { appConfig } from '@/config';
import { APPICONS, MAIN_CONTENT_ID } from '@/constants';
import { deviceSettings } from '@/domain/device-settings/device-settings.service';
import CatchClickLabel from '@/shared/components/CatchClickLabel';
import useDeviceSetting from '@/shared/hooks/useDeviceSetting';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonMenu,
  IonToolbar
} from '@ionic/react';
import { Dispatch, SetStateAction } from 'react';

import useIsWideEnough from '@/shared/hooks/useIsWideEnough';
import { useLingui } from '@lingui/react/macro';
import { useLocation, useNavigate } from 'react-router';
import './MainMenu.scss';
import { useMenuNavItems } from './useMenuNavItems';

type MenuHeaderProps = {
  setIsMinified: (isMinified: boolean) => void;
};

const AppIcon = () => (
  <IonIcon slot="start" src="icon.svg" style={{ fontSize: '26px' }} />
);

const MenuHeaderMinified = ({ setIsMinified }: MenuHeaderProps) => {
  const navigate = useNavigate();
  const navItems = useMenuNavItems();
  return (
    <IonToolbar>
      <IonButton onClick={() => setIsMinified(false)} fill={'clear'}>
        <IonIcon icon={APPICONS.expandRight} />
      </IonButton>
      {navItems.map(appPage => (
        <IonButton
          key={appPage.key}
          onClick={() => {
            navigate(appPage.url);
          }}
        >
          <IonIcon icon={appPage.icon} />
        </IonButton>
      ))}
    </IonToolbar>
  );
};

const MenuHeaderExpanded = ({ setIsMinified }: MenuHeaderProps) => {
  const { i18n } = useLingui();
  const isWideEnough = useIsWideEnough();
  const navItems = useMenuNavItems();
  const navigate = useNavigate();
  const location = useLocation();
  const route = location.pathname; // TODO use useCurrentRoute
  // TODO extract generic button
  // hover on web
  return (
    <IonHeader>
      <IonToolbar className="tab-toolbar" style={{ paddingLeft: '16px' }}>
        {navItems.map(appPage => (
          <button
            className={`tab-button ${route === appPage.url ? 'active' : ''}`}
            disabled={route === appPage.url}
            key={appPage.key}
            onClick={() => {
              navigate(appPage.url);
            }}
          >
            <IonIcon icon={appPage.icon} />
            <IonLabel>{i18n._(appPage.shortTitle)}</IonLabel>
          </button>
        ))}

        {isWideEnough && (
          <IonButtons slot="end">
            <IonButton onClick={() => setIsMinified(true)}>
              <IonIcon icon={APPICONS.collapseLeft} />
            </IonButton>
          </IonButtons>
        )}
      </IonToolbar>
    </IonHeader>
  );
};

export type MainMenuHandle = {
  toggleExpand: () => void;
  isMinified: () => boolean;
};

export type MainMenuProps = {
  minifiedState: [boolean, Dispatch<SetStateAction<boolean>>];
};

const MainMenu = ({ minifiedState: minified }: MainMenuProps) => {
  const theme = useDeviceSetting('theme');
  const [isMinified, setIsMinified] = minified;

  return (
    <IonMenu
      id="main-menu"
      className={isMinified ? 'minified-menu' : ''}
      contentId={MAIN_CONTENT_ID}
      type="push"
    >
      {isMinified && <MenuHeaderMinified setIsMinified={setIsMinified} />}
      {!isMinified && <MenuHeaderExpanded setIsMinified={setIsMinified} />}

      {!isMinified && (
        <>
          <IonContent>
            <IonList>
              <IonItem>TODO</IonItem>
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
                    deviceSettings.setTheme(
                      theme === 'dark' ? 'light' : 'dark'
                    );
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
      )}
      {isMinified && (
        <IonFooter>
          <IonToolbar style={{ paddingLeft: '10px' }}>
            <AppIcon />
          </IonToolbar>
        </IonFooter>
      )}
    </IonMenu>
  );
};

export default MainMenu;
