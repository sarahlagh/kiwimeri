import { IonHeader } from '@ionic/react';

import { GET_ITEM_ROUTE } from '@/app/routes';

import {
  useFolderHistoryStack,
  useSearchQuery
} from '@/app/context/RouteContext';
import { browserModes } from '@/domain/collection/resume-state';
import { useBrowserMode } from '@/features/collection-shared';
import { useHasLocalConflicts } from '@/features/synchronization-ui';
import ListTopLabel from '@/shared/components/ListTopLabel';
import { defineI18nMap } from '@/shared/misc/i18n-utils';
import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { Id } from 'tinybase/with-schemas';
import { BrowserQueryMode } from '../hooks/useCollectionItemBrowserListResults';
import CollectionItemBreadcrumb from './CollectionItemBreadcrumb';
import './ListWithBrowserBreadcrumb.scss';

const modeLabels = defineI18nMap<BrowserQueryMode>([
  ['lastActivityAt', msg`Last updated documents`],
  ['lastOpenedAt', msg`Last consulted documents`]
]);

export type ListWithBrowserBreadcrumbProps = {
  folderId: string;
  documentId?: string;
  showRoot?: boolean;
  showGoBackBtns?: boolean;
  showTopLabel?: boolean;
  onSelected?: (itemId: Id) => void;
  readonly children?: ReactNode;
};
const ListWithBrowserBreadcrumb = ({
  folderId,
  documentId,
  showRoot = false,
  showGoBackBtns = true,
  showTopLabel = true,
  onSelected,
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
          {currentMode === 'browser' && (
            <CollectionItemBreadcrumb
              key={folderId}
              minBreadcrumb={0}
              showRoot={showRoot}
              folderId={folderId}
              onClick={itemId => {
                if (onSelected) {
                  onSelected(itemId);
                } else {
                  navigate(GET_ITEM_ROUTE(itemId, documentId, query));
                }
              }}
              canGoBack={canGoBack}
              canGoForward={canGoForward}
              onGoBack={showGoBackBtns ? goBack : undefined}
              onGoForward={showGoBackBtns ? goForward : undefined}
            />
          )}
          {currentMode !== 'browser' && showTopLabel && (
            <ListTopLabel>{modeLabels.get(i18n, currentMode)}</ListTopLabel>
          )}
        </>
      </IonHeader>
      {children}
    </>
  );
};

export default ListWithBrowserBreadcrumb;
