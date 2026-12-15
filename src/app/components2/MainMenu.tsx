import { APPICONS, MAIN_CONTENT_ID } from '@/constants';
import {
  IonButton,
  IonButtons,
  IonHeader,
  IonIcon,
  IonMenu,
  IonToolbar
} from '@ionic/react';
import { Dispatch, SetStateAction } from 'react';

import { resumeService } from '@/domain/collection/resume-state.service';
import { CollectionItemBrowserList } from '@/features/collection-browser';
import {
  NotebooksBrowserList,
  useCurrentNotebook
} from '@/features/collection-notebooks-ui';
import TabButton from '@/shared/buttons/TabButton';
import useIsWideEnough from '@/shared/hooks/useIsWideEnough';
import { useLingui } from '@lingui/react/macro';
import { useLocation, useNavigate } from 'react-router';
import { useCurrentFolder, useCurrentRoute } from '../context/RouteContext';
import { LayoutMode } from '../routes';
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

const MenuHeaderExpanded = ({ setIsMinified }: MenuHeaderProps) => {
  const { i18n } = useLingui();
  const isWideEnough = useIsWideEnough();
  const navItems = useMenuNavItems();
  const navigate = useNavigate();
  const route = useCurrentRoute();
  return (
    <IonHeader>
      <IonToolbar className="tab-toolbar" style={{ paddingLeft: '16px' }}>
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
  toggleExpand: () => void;
  isMinified: () => boolean;
};

export type MainMenuProps = {
  minifiedState: [boolean, Dispatch<SetStateAction<boolean>>];
  mode?: LayoutMode;
};

const MainMenu = ({ minifiedState, mode = 'browser' }: MainMenuProps) => {
  const [isMinified, setIsMinified] = minifiedState;
  const notebookId = useCurrentNotebook();
  const parentId =
    useCurrentFolder() ||
    resumeService.getNotebookResumeState(notebookId)?.lastFolder ||
    notebookId;

  return (
    <IonMenu
      id="main-menu"
      className={isMinified ? 'minified-menu' : ''}
      contentId={MAIN_CONTENT_ID}
      type="push"
    >
      {isMinified && <MenuHeaderMinified setIsMinified={setIsMinified} />}
      {!isMinified && <MenuHeaderExpanded setIsMinified={setIsMinified} />}

      {!isMinified && mode === 'browser' && (
        <CollectionItemBrowserList parentId={parentId} showRoot={true} />
      )}
      {!isMinified && mode === 'notebooks' && <NotebooksBrowserList />}
    </IonMenu>
  );
};

export default MainMenu;
