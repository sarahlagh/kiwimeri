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
  CSSProperties,
  Fragment,
  ReactNode,
  RefObject,
  useImperativeHandle,
  useRef,
  useState
} from 'react';

import { deviceSettings } from '@/domain/device-settings/device-settings.service';
import TabButton from '@/shared/buttons/TabButton';
import useDeviceSetting from '@/shared/hooks/useDeviceSetting';
import useIsWideEnough from '@/shared/hooks/useIsWideEnough';
import { useLingui } from '@lingui/react/macro';
import { AppPage, useMenuNavItems } from '../hooks/useMenuNavItems';
import './MainMenu.scss';

type MenuHeaderProps = {
  setIsMinified: (isMinified: boolean) => void;
  menuRef: RefObject<HTMLIonMenuElement | null>;
  modal: ModalBag;
  navItems: AppPage[];
};

type ModalBag = {
  present: UseIonModalResult[0];
  dismiss: UseIonModalResult[1];
  setModalNode: (node: ReactNode) => void;
};

const MenuButtonsList = ({
  navItems,
  style,
  modal,
  menuRef
}: { navItems: AppPage[]; style: CSSProperties | undefined } & Pick<
  MenuHeaderProps,
  'modal' | 'menuRef'
>) => {
  const { i18n } = useLingui();
  function selectView(appPage: AppPage, index: number) {
    modal.setModalNode(
      appPage.view({
        title: appPage.title,
        dismiss: modal.dismiss,
        canMoveLeft: index > 0,
        onMoveLeft: () => selectView(navItems[index - 1], index - 1),
        canMoveRight: index < navItems.length - 1,
        onMoveRight: () => selectView(navItems[index + 1], index + 1)
      })
    );
  }
  return (
    <>
      {navItems.map((appPage, index) => (
        <TabButton
          label={i18n._(appPage.shortTitle)}
          icon={appPage.icon}
          key={appPage.key}
          style={style}
          onClick={() => {
            selectView(appPage, index);
            modal.present({
              htmlAttributes: { role: 'dialog' },
              cssClass: 'fullscreen-modal'
            });
            menuRef.current?.close();
          }}
        />
      ))}
    </>
  );
};

const MenuHeaderMinified = ({
  navItems,
  setIsMinified,
  modal,
  menuRef
}: MenuHeaderProps) => {
  const { t } = useLingui();
  return (
    <IonToolbar>
      <IonButton
        color={'medium'}
        onClick={() => setIsMinified(false)}
        fill={'clear'}
        aria-label={t`expand menu`}
      >
        <IonIcon icon={APPICONS.expandRight} />
      </IonButton>
      <MenuButtonsList
        navItems={navItems}
        style={{ margin: '12px 4px' }}
        modal={modal}
        menuRef={menuRef}
      />
    </IonToolbar>
  );
};

const MenuHeaderExpanded = ({
  navItems,
  setIsMinified,
  menuRef,
  modal
}: MenuHeaderProps) => {
  const { t } = useLingui();
  const isWideEnough = useIsWideEnough();
  return (
    <IonHeader>
      <IonToolbar
        className="tab-toolbar"
        style={{ paddingLeft: '16px' }}
        role="menubar"
      >
        <MenuButtonsList
          navItems={navItems}
          style={{ margin: '0 4px' }}
          modal={modal}
          menuRef={menuRef}
        />

        {isWideEnough && (
          <IonButtons slot="end">
            <IonButton
              aria-label={t`minify menu`}
              onClick={() => setIsMinified(true)}
            >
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

type MainMenuProps = {
  menuContent: ReactNode;
  ref?: RefObject<MainMenuHandle | null>;
};

const MainMenu = ({ menuContent, ref }: MainMenuProps) => {
  const menuRef = useRef<HTMLIonMenuElement | null>(null);
  const isMinified = useDeviceSetting('minifyMenu');
  const navItems = useMenuNavItems();

  const [isOpen, setIsOpen] = useState(false);
  const [modalNode, setModalNode] = useState<ReactNode | undefined>();
  const [present, dismiss] = useIonModal(Fragment, { children: modalNode });

  const modal: ModalBag = {
    present,
    dismiss,
    setModalNode
  };

  const props: MenuHeaderProps = {
    setIsMinified: (minifyMenu: boolean) =>
      deviceSettings.set('minifyMenu', minifyMenu),
    menuRef,
    modal,
    navItems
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
      swipeGesture={!isOpen}
      ref={menuRef}
      onIonDidOpen={() => setIsOpen(true)}
      onIonDidClose={() => setIsOpen(false)}
    >
      {isMinified && <MenuHeaderMinified {...props} />}
      {!isMinified && <MenuHeaderExpanded {...props} />}

      {!isMinified && menuContent}
    </IonMenu>
  );
};

export default MainMenu;
