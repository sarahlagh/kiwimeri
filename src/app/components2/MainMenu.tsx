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
  IonList,
  IonMenu,
  IonToolbar
} from '@ionic/react';
import { Dispatch, SetStateAction } from 'react';

import useIsWideEnough from '@/shared/hooks/useIsWideEnough';
import './MainMenu.scss';

type MenuHeaderProps = {
  setIsMinified: (isMinified: boolean) => void;
};

const MenuHeaderMinified = ({ setIsMinified }: MenuHeaderProps) => {
  return (
    <IonButton onClick={() => setIsMinified(false)}>
      <IonIcon icon={APPICONS.expandRight} />
    </IonButton>
  );
};

const MenuHeaderExpanded = ({ setIsMinified }: MenuHeaderProps) => {
  const isWideEnough = useIsWideEnough();
  return (
    <IonHeader>
      <IonToolbar style={{ paddingLeft: '16px' }}>
        <IonIcon slot="start" src="icon.svg" style={{ fontSize: '26px' }} />
        main toolbar
        <IonButtons slot="end">
          {isWideEnough && (
            <IonButton onClick={() => setIsMinified(true)}>
              <IonIcon icon={APPICONS.collapseLeft} />
            </IonButton>
          )}
        </IonButtons>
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
    <IonMenu contentId={MAIN_CONTENT_ID} type="push">
      {isMinified && <MenuHeaderMinified setIsMinified={setIsMinified} />}
      {!isMinified && <MenuHeaderExpanded setIsMinified={setIsMinified} />}

      {!isMinified && (
        <>
          <IonContent>
            <IonList>
              <IonItem>item 1</IonItem>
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
    </IonMenu>
  );
};

export default MainMenu;
