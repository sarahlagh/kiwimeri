import { APPICONS, DEFAULT_NOTEBOOK_ID, MAIN_CONTENT_ID } from '@/constants';
import {
  IonButton,
  IonButtons,
  IonHeader,
  IonIcon,
  IonMenu,
  IonToolbar
} from '@ionic/react';
import { Dispatch, SetStateAction } from 'react';

import { CollectionItemBrowserList } from '@/features/collection-browser';
import TabButton from '@/shared/buttons/TabButton';
import useIsWideEnough from '@/shared/hooks/useIsWideEnough';
import { useLingui } from '@lingui/react/macro';
import { useLocation, useNavigate } from 'react-router';
import './MainMenu.scss';
import { useMenuNavItems } from './useMenuNavItems';

type MenuHeaderProps = {
  setIsMinified: (isMinified: boolean) => void;
};

const MenuHeaderMinified = ({ setIsMinified }: MenuHeaderProps) => {
  const { i18n } = useLingui();
  const navigate = useNavigate();
  const navItems = useMenuNavItems();
  const location = useLocation();
  const route = location.pathname; // TODO use useCurrentRoute
  return (
    <IonToolbar>
      <IonButton
        color={'medium'}
        onClick={() => setIsMinified(false)}
        fill={'clear'}
      >
        <IonIcon icon={APPICONS.expandRight} />
      </IonButton>
      {navItems.map(appPage => (
        <TabButton
          label={i18n._(appPage.shortTitle)}
          icon={appPage.icon}
          className={`tab-button ${route === appPage.url ? 'active' : ''}`}
          disabled={route === appPage.url}
          key={appPage.key}
          style={{ margin: '12px 4px' }}
          onClick={() => {
            navigate(appPage.url);
          }}
        />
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
  return (
    <IonHeader>
      <IonToolbar className="tab-toolbar" style={{ paddingLeft: '16px' }}>
        {navItems.map(appPage => (
          <TabButton
            label={i18n._(appPage.shortTitle)}
            icon={appPage.icon}
            className={`tab-button ${route === appPage.url ? 'active' : ''}`}
            disabled={route === appPage.url}
            key={appPage.key}
            style={{ margin: '0 4px' }}
            onClick={() => {
              navigate(appPage.url);
            }}
          />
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
        <CollectionItemBrowserList parentId={DEFAULT_NOTEBOOK_ID} />
      )}
    </IonMenu>
  );
};

export default MainMenu;
