import { IonHeader } from '@ionic/react';

import { GET_ITEM_ROUTE } from '@/app/routes';

import {
  useFolderHistoryStack,
  useSearchQuery
} from '@/app/context/RouteContext';
import { useHasLocalConflicts } from '@/features/synchronization-ui';
import ListTopLabel from '@/shared/components/ListTopLabel';
import { defineI18nMap } from '@/shared/misc/i18n-utils';
import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import useBrowserMode from '../hooks/useBrowserMode';
import {
  browserModes,
  BrowserQueryMode
} from '../hooks/useCollectionItemBrowserListResults';
import CollectionItemBreadcrumb from './CollectionItemBreadcrumb';
import { CollectionItemListProps } from './CollectionItemList';
import './ListWithBrowserBreadcrumb.scss';

const modeLabels = defineI18nMap<BrowserQueryMode>([
  ['lastActivityAt', msg`Last updated documents`],
  ['lastOpenedAt', msg`Last consulted documents`],
  ['conflicts', msg`Conflicts`]
]);

type ListWithBrowserBreadcrumbProps = {
  folderId: string;
  documentId?: string;
  showRoot?: boolean;
  onSelected?: CollectionItemListProps['onSelectedItem'];
  readonly children?: ReactNode;
};
const ListWithBrowserBreadcrumb = ({
  folderId,
  documentId,
  showRoot = false,
  children
}: ListWithBrowserBreadcrumbProps) => {
  const navigate = useNavigate();
  const { i18n } = useLingui();
  const hasConflicts = useHasLocalConflicts();
  const query = useSearchQuery();
  const modeIdx = useBrowserMode();

  const { canGoBack, goBack, canGoForward, goForward } =
    useFolderHistoryStack();

  const currentMode = hasConflicts ? 'conflicts' : browserModes[modeIdx];

  return (
    <>
      <IonHeader className="browser-breadcrumb">
        <>
          {currentMode === 'browser' ? (
            <CollectionItemBreadcrumb
              key={folderId}
              minBreadcrumb={0}
              showRoot={showRoot}
              folderId={folderId}
              onClick={item => {
                navigate(GET_ITEM_ROUTE(item, documentId, query));
              }}
              canGoBack={canGoBack}
              canGoForward={canGoForward}
              onGoBack={goBack}
              onGoForward={goForward}
            />
          ) : (
            <ListTopLabel>{modeLabels.get(i18n, currentMode)}</ListTopLabel>
          )}
        </>
      </IonHeader>
      {children}
    </>
  );
};

export default ListWithBrowserBreadcrumb;
