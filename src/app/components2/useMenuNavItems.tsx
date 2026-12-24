import { APPICONS } from '@/constants';
import { MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import useShowDevTools from '../hooks/useShowDevTools';
import { ModalBag } from './MainMenu';
import {
  ViewDevTools,
  ViewSettings,
  ViewSync,
  ViewTimedWriting
} from './pages/modals';

export interface AppPage {
  key: string;
  icon: string;
  shortTitle: MessageDescriptor;
  select: () => void;
}

export function useMenuNavItems(modal: ModalBag) {
  const { dismiss, setModalNode } = modal;
  const showDevTools = useShowDevTools();
  const pages: AppPage[] = [
    {
      key: 'settings',
      shortTitle: msg`Settings`,
      select() {
        setModalNode(<ViewSettings onDismiss={dismiss} />);
      },
      icon: APPICONS.settingsPage
    },
    {
      key: 'sync',
      shortTitle: msg`Sync`,
      select() {
        setModalNode(<ViewSync onDismiss={dismiss} />);
      },
      icon: APPICONS.synchronizationPage
    },
    {
      key: 'write-session',
      shortTitle: msg`Timer`,
      select() {
        setModalNode(<ViewTimedWriting onDismiss={dismiss} />);
      },
      icon: APPICONS.timedWriting
    }
  ];
  if (showDevTools) {
    pages.push({
      key: 'devtools',
      shortTitle: msg`Dev Tools`,
      select() {
        setModalNode(<ViewDevTools onDismiss={dismiss} />);
      },
      icon: APPICONS.devToolsPage
    });
  }
  return pages;
}
