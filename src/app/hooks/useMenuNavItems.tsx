import { APPICONS } from '@/constants';
import { deviceSettings } from '@/domain/device-settings/device-settings.service';
import { MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { ReactNode } from 'react';
import {
  ViewDeepSearch,
  ViewDevTools,
  ViewProps,
  ViewSettings,
  ViewSync,
  ViewTimedWriting
} from '../components/MenuButtonViews';
import useShowDevTools from './useShowDevTools';

export interface AppPage {
  key: string;
  icon: string;
  title: MessageDescriptor;
  shortTitle: MessageDescriptor;
  view: (props: ViewProps) => ReactNode;
}

export function useMenuNavItems() {
  const showDevTools = useShowDevTools();
  const syncEnabled = deviceSettings.isSyncEnabled();

  const pages: AppPage[] = [
    {
      key: 'settings',
      title: msg`Settings`,
      shortTitle: msg`Settings`,
      view: props => <ViewSettings {...props} />,
      icon: APPICONS.settingsPage
    }
  ];
  if (syncEnabled) {
    pages.push({
      key: 'sync',
      title: msg`Synchronization`,
      shortTitle: msg`Sync`,
      view: props => <ViewSync {...props} />,
      icon: APPICONS.synchronizationPage
    });
  }
  pages.push({
    key: 'write-session',
    title: msg`Timed Writing`,
    shortTitle: msg`Timer`,
    view: props => <ViewTimedWriting {...props} />,
    icon: APPICONS.timedWriting
  });
  pages.push({
    key: 'search',
    title: msg`Search`,
    shortTitle: msg`Search`,
    view: props => <ViewDeepSearch {...props} />,
    icon: APPICONS.search
  });
  if (showDevTools) {
    pages.push({
      key: 'devtools',
      title: msg`Dev Tools`,
      shortTitle: msg`Dev Tools`,
      view: props => <ViewDevTools {...props} />,
      icon: APPICONS.devToolsPage
    });
  }
  return pages;
}
