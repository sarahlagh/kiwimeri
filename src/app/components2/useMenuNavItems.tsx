import { APPICONS } from '@/constants';
import { MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { ReactNode } from 'react';
import useShowDevTools from '../hooks/useShowDevTools';
import {
  ViewDevTools,
  ViewProps,
  ViewSettings,
  ViewSync,
  ViewTimedWriting
} from './MenuButtons';

export interface AppPage {
  key: string;
  icon: string;
  title: MessageDescriptor;
  shortTitle: MessageDescriptor;
  view: (props: ViewProps) => ReactNode;
}

export function useMenuNavItems() {
  const showDevTools = useShowDevTools();
  const pages: AppPage[] = [
    {
      key: 'settings',
      title: msg`Settings`,
      shortTitle: msg`Settings`,
      view: props => <ViewSettings {...props} />,
      icon: APPICONS.settingsPage
    },
    {
      key: 'sync',
      title: msg`Synchronization`,
      shortTitle: msg`Sync`,
      view: props => <ViewSync {...props} />,
      icon: APPICONS.synchronizationPage
    },
    {
      key: 'write-session',
      title: msg`Timed Writing`,
      shortTitle: msg`Timer`,
      view: props => <ViewTimedWriting {...props} />,
      icon: APPICONS.timedWriting
    }
  ];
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
