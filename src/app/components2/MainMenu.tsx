import { APPICONS, MAIN_CONTENT_ID } from '@/constants';
import {
  IonButton,
  IonButtons,
  IonHeader,
  IonIcon,
  IonMenu,
  IonToolbar
} from '@ionic/react';
import {
  Dispatch,
  ReactNode,
  RefObject,
  SetStateAction,
  useImperativeHandle,
  useRef
} from 'react';

import TabButton from '@/shared/buttons/TabButton';
import useIsWideEnough from '@/shared/hooks/useIsWideEnough';
import { useLingui } from '@lingui/react/macro';
import { useLocation, useNavigate } from 'react-router';
import { useCurrentRoute } from '../context/RouteContext';
import './MainMenu.scss';
import { useMenuNavItems } from './useMenuNavItems';

type MenuHeaderProps = {
  setIsMinified: (isMinified: boolean) => void;
};

function getUrl(url: string | (() => string)) {
  return typeof url === 'string' ? url : url();
}

function isRoute(route: string, url: string) {
  return route === url.replace(/(.*)\?.*/, '$1');
}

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
      {navItems.map(appPage => {
        const url = getUrl(appPage.url);
        return (
          <TabButton
            label={i18n._(appPage.shortTitle)}
            icon={appPage.icon}
            className={`tab-button ${isRoute(route, url) ? 'active' : ''}`}
            disabled={isRoute(route, url)}
            key={appPage.key}
            style={{ margin: '12px 4px' }}
            onClick={() => {
              navigate(url);
            }}
          />
        );
      })}
    </IonToolbar>
  );
};

const MenuHeaderExpanded = ({
  setIsMinified,
  menuRef
}: MenuHeaderProps & {
  menuRef: RefObject<HTMLIonMenuElement | null>;
}) => {
  const { i18n } = useLingui();
  const isWideEnough = useIsWideEnough();
  const navItems = useMenuNavItems();
  const navigate = useNavigate();
  const route = useCurrentRoute();
  return (
    <IonHeader>
      <IonToolbar
        className="tab-toolbar"
        style={{ paddingLeft: '16px' }}
        role="menubar"
      >
        {navItems.map(appPage => {
          const url = getUrl(appPage.url);
          return (
            <TabButton
              label={i18n._(appPage.shortTitle)}
              icon={appPage.icon}
              className={`tab-button ${isRoute(route, url) ? 'active' : ''}`}
              disabled={isRoute(route, url)}
              key={appPage.key}
              style={{ margin: '0 4px' }}
              onClick={() => {
                navigate(url);
                menuRef.current?.close();
              }}
            />
          );
        })}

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
  open: () => Promise<void>;
  close: () => Promise<void>;
};

export type MainMenuProps = {
  minifiedState: [boolean, Dispatch<SetStateAction<boolean>>];
  menuContent: ReactNode;
  ref?: RefObject<MainMenuHandle | null>;
};

const MainMenu = ({ minifiedState, menuContent, ref }: MainMenuProps) => {
  const menuRef = useRef<HTMLIonMenuElement | null>(null);
  const [isMinified, setIsMinified] = minifiedState;

  useImperativeHandle(
    ref,
    () => ({
      async open() {
        if (menuRef.current) await menuRef.current.open();
      },
      async close() {
        if (menuRef.current) await menuRef.current.close();
      }
    }),
    [menuRef]
  );

  return (
    <IonMenu
      id="main-menu"
      className={isMinified ? 'minified-menu' : ''}
      contentId={MAIN_CONTENT_ID}
      type="overlay"
      ref={menuRef}
    >
      {isMinified && <MenuHeaderMinified setIsMinified={setIsMinified} />}
      {!isMinified && (
        <MenuHeaderExpanded menuRef={menuRef} setIsMinified={setIsMinified} />
      )}

      {!isMinified && menuContent}
    </IonMenu>
  );
};

export default MainMenu;
