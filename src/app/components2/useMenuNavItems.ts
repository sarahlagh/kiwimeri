import { APPICONS } from '@/constants';
import notebooksService from '@/domain/collection/notebooks.service';
import { resumeService } from '@/domain/collection/resume-state.service';
import { MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import useShowDevTools from '../hooks/useShowDevTools';
import {
  DEV_TOOLS_ROUTE,
  GET_ITEM_ROUTE,
  SETTINGS_ROUTE,
  SYNCHRONIZATION_ROUTE,
  WRITING_SESSION_ROUTE
} from '../routes';

interface AppPage {
  key: string;
  url: string | (() => string);
  icon: string;
  title: MessageDescriptor;
  shortTitle: MessageDescriptor;
}

const pages: AppPage[] = [
  {
    key: 'collection',
    title: msg`Collection`,
    shortTitle: msg`Home`,
    url: () => {
      const notebookId = notebooksService.getCurrentNotebook();
      const resumeState = resumeService.getNotebookResumeState();
      return GET_ITEM_ROUTE(
        resumeState?.lastFolder || notebookId,
        resumeState?.lastDocument
      );
    },
    icon: APPICONS.collectionPage
  },
  {
    key: 'write-session',
    title: msg`Timed Writing`,
    shortTitle: msg`Timer`,
    url: WRITING_SESSION_ROUTE,
    icon: APPICONS.timedWriting
  },
  {
    key: 'sync',
    title: msg`Synchronization & Backup`,
    shortTitle: msg`Sync`,
    url: SYNCHRONIZATION_ROUTE,
    icon: APPICONS.synchronizationPage
  },
  {
    key: 'settings',
    title: msg`Settings`,
    shortTitle: msg`Settings`,
    url: SETTINGS_ROUTE,
    icon: APPICONS.settingsPage
  }
];

export function useMenuNavItems() {
  const showDevTools = useShowDevTools();
  const finalPages: AppPage[] = [...pages];
  if (showDevTools) {
    finalPages.push({
      key: 'devtools',
      title: msg`Dev Tools`,
      shortTitle: msg`Dev Tools`,
      url: DEV_TOOLS_ROUTE,
      icon: APPICONS.devToolsPage
    });
  }
  return finalPages;
}
