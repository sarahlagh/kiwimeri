import { APPICONS, MAIN_CONTENT_ID } from '@/constants';
import {
  IonButton,
  IonButtons,
  IonHeader,
  IonIcon,
  IonMenu,
  IonToolbar,
  useIonModal,
  UseIonModalResult
} from '@ionic/react';
import {
  Dispatch,
  Fragment,
  ReactNode,
  RefObject,
  SetStateAction,
  useImperativeHandle,
  useRef,
  useState
} from 'react';

import TabButton from '@/shared/buttons/TabButton';
import useIsWideEnough from '@/shared/hooks/useIsWideEnough';
import { useLingui } from '@lingui/react/macro';
import './MainMenu.scss';
import { useMenuNavItems } from './useMenuNavItems';

type MenuHeaderProps = {
  setIsMinified: (isMinified: boolean) => void;
};

export type ModalBag = {
  present: UseIonModalResult[0];
  dismiss: UseIonModalResult[1];
  setModalNode: (node: ReactNode) => void;
};

const MenuHeaderMinified = ({
  setIsMinified,
  modal
}: MenuHeaderProps & {
  modal: ModalBag;
}) => {
  const { i18n } = useLingui();
  const navItems = useMenuNavItems(modal);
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
        return (
          <TabButton
            label={i18n._(appPage.shortTitle)}
            icon={appPage.icon}
            key={appPage.key}
            style={{ margin: '12px 4px' }}
            onClick={() => {
              appPage.select();
              modal.present({
                cssClass: 'fullscreen-modal'
              });
            }}
          />
        );
      })}
    </IonToolbar>
  );
};

const MenuHeaderExpanded = ({
  setIsMinified,
  menuRef,
  modal
}: MenuHeaderProps & {
  menuRef: RefObject<HTMLIonMenuElement | null>;
  modal: ModalBag;
}) => {
  const { i18n } = useLingui();
  const isWideEnough = useIsWideEnough();
  const navItems = useMenuNavItems(modal);
  return (
    <IonHeader>
      <IonToolbar
        className="tab-toolbar"
        style={{ paddingLeft: '16px' }}
        role="menubar"
      >
        {navItems.map(appPage => {
          return (
            <TabButton
              label={i18n._(appPage.shortTitle)}
              icon={appPage.icon}
              key={appPage.key}
              style={{ margin: '0 4px' }}
              onClick={() => {
                appPage.select();
                modal.present({
                  cssClass: 'fullscreen-modal'
                });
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

  const [modalNode, setModalNode] = useState<ReactNode | undefined>();
  const [present, dismiss] = useIonModal(Fragment, { children: modalNode });
  const modalBag = {
    present,
    dismiss,
    setModalNode
  };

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
      {isMinified && (
        <MenuHeaderMinified setIsMinified={setIsMinified} modal={modalBag} />
      )}
      {!isMinified && (
        <MenuHeaderExpanded
          menuRef={menuRef}
          setIsMinified={setIsMinified}
          modal={modalBag}
        />
      )}

      {!isMinified && menuContent}
    </IonMenu>
  );
};

export default MainMenu;
