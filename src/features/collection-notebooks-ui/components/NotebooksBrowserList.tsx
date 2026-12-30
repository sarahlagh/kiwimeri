import { useLayoutContext } from '@/app/context/LayoutContext';
import {
  useCurrentDocument,
  useCurrentFolder
} from '@/app/context/RouteContext';
import { GET_FOLDER_ROUTE, GET_ITEM_ROUTE } from '@/app/routes';
import { APPICONS, ROOT_COLLECTION } from '@/constants';
import { useQueryResults } from '@/core/db/queries-helper';
import { CollectionItemType } from '@/domain/collection/collection';
import notebooksService from '@/domain/collection/notebooks.service';
import { resumeService } from '@/domain/collection/resume-state.service';
import { CollectionItemList } from '@/features/collection-browser';
import type { NotebookActionsToolbarProps } from '@/features/collection-item-actions';
import {
  useBrowserMode,
  useItemParentId,
  useNotebookId
} from '@/features/collection-shared';
import { ExportItemsButton, ImportItemsButton } from '@/features/import-export';
import IconButton from '@/shared/buttons/IconButton';
import useLoadQuery from '@/shared/hooks/useLoadQuery';
import useSpaceDefaultSettings from '@/shared/hooks/useSpaceDefaultSettings';
import LazyComponent from '@/shared/modals/LazyComponent';
import {
  IonButtons,
  IonFooter,
  IonItem,
  IonToolbar,
  useIonPopover
} from '@ionic/react';
import { useLingui } from '@lingui/react/macro';
import { lazy, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { getUniqueId } from 'tinybase';
import { Id } from 'tinybase/with-schemas';
import fetchNotebooksQuery, {
  NotebookResult
} from '../queries/fetchNotebooksQuery';
import SortFilterInlineList from './SortFilterInlineList';

const NotebookActionsToolbar = lazy(() =>
  import('@/features/collection-item-actions').then(m => ({
    default: m.NotebookActionsToolbar
  }))
);

const NotebookActionsToolbarWrapped = (props: NotebookActionsToolbarProps) => (
  <LazyComponent>
    <NotebookActionsToolbar {...props} />
  </LazyComponent>
);

const FooterToolbar = ({
  parentId,
  searchText,
  setSearchText,
  showGoToParent
}: {
  parentId: string;
  showGoToParent: boolean;
  searchText?: string | null;
  setSearchText: (searchText: string) => void;
}) => {
  const { t } = useLingui();
  const navigate = useNavigate();
  const [openFilters, setOpenFilters] = useState(false);
  const documentId = useCurrentDocument();
  const documentParentId = useItemParentId(documentId);
  const modeIdx = useBrowserMode();

  // SortFilter belongs to browser and sets sort on parent
  // here we want to set sort not on ROOT_COLLECTION but space settings
  return (
    <SortFilterInlineList
      sortEnabled={openFilters}
      searchEnabled={openFilters}
      searchText={searchText || ''}
      onSearch={setSearchText}
    >
      <IonItem lines="none">
        <IonToolbar>
          <IonButtons slot="start">
            {showGoToParent && (
              <IconButton
                icon={APPICONS.goToCurrentFolder}
                aria-label={t`go to current folder`}
                disabled={parentId === documentParentId || !documentId}
                onClick={() => {
                  if (documentParentId) {
                    navigate(GET_ITEM_ROUTE(documentParentId, documentId));
                  }
                }}
              />
            )}
            <IconButton
              icon={APPICONS.sortFilter}
              aria-label={t`show search sort filters`}
              onClick={() => setOpenFilters(!openFilters)}
            />
            {showGoToParent && (
              <IconButton
                icon={APPICONS.circleOptions}
                aria-label={t`toggle browser mode`}
                onClick={() => {
                  setOpenFilters(false);
                  resumeService.setNextRootBrowserMode(modeIdx);
                }}
              />
            )}
          </IonButtons>

          <IonButtons slot="end">
            <ExportItemsButton
              id={ROOT_COLLECTION}
              type={CollectionItemType.notebook}
            />
            <ImportItemsButton parent={ROOT_COLLECTION} createNotebook={true} />
            <IconButton
              icon={APPICONS.addFolder}
              aria-label={t`create new notebook`}
              onClick={() => {
                const uuid = getUniqueId();
                notebooksService.addNotebook(`new notebook (${uuid})`);
              }}
            />
          </IonButtons>
        </IonToolbar>
      </IonItem>
    </SortFilterInlineList>
  );
};

type NotebooksBrowserListProps = {
  showGoToParent?: boolean;
  onSelected?: (itemId: Id) => void;
};

const NotebooksBrowserList = ({
  onSelected,
  showGoToParent = false
}: NotebooksBrowserListProps) => {
  useLoadQuery(fetchNotebooksQuery, {
    parentId: ROOT_COLLECTION
  });
  const navigate = useNavigate();
  const folderId = useCurrentFolder() || resumeService.getRootLastFolder();
  const notebookId = useNotebookId(folderId);

  const { closeMenu } = useLayoutContext();
  const sort = useSpaceDefaultSettings().sort;
  const notebooks = useQueryResults(
    fetchNotebooksQuery,
    sort.by,
    sort.descending
  );

  const [renamingItemId, setRenamingItemId] = useState<string | undefined>(
    undefined
  );
  const [activeItemId, setActiveItemId] = useState<Id>(notebookId);
  const [selectedItem, setSelectedItem] = useState<NotebookResult | null>();
  const [searchText, setSearchText] = useState<string | null>();

  useEffect(() => {
    const t = setTimeout(() => setActiveItemId(notebookId));
    return () => clearTimeout(t);
  }, [notebookId, setActiveItemId]);

  const [presentActions, dismissActions] = useIonPopover(
    NotebookActionsToolbarWrapped,
    {
      id: selectedItem?.id || '',
      canDelete: notebooks.length > 1,
      onClose: (role?: string, data?: unknown) => dismissActions(data, role)
    }
  );

  return (
    <>
      <CollectionItemList
        items={notebooks}
        reorderEnabled={sort.by === 'order'}
        dropInParentEnabled={false}
        actionsIcon={APPICONS.itemActions}
        searchText={searchText}
        selected={activeItemId}
        onSelectedItem={item => {
          setSelectedItem(item as NotebookResult);
          setActiveItemId(item.id);
          setRenamingItemId(undefined);
          if (onSelected) {
            onSelected(item.id);
          } else {
            // default behavior
            navigate(GET_FOLDER_ROUTE(item.id));
            closeMenu();
          }
        }}
        itemRenaming={renamingItemId}
        onRenamingDone={() => {
          setRenamingItemId(undefined);
        }}
        onClickActions={(event, item) => {
          setSelectedItem(item as NotebookResult);
          setRenamingItemId(undefined);
          presentActions({
            event,
            alignment: 'end',
            onDidDismiss(e) {
              const { role, data } = e.detail;
              if (role === 'rename') {
                setRenamingItemId(data);
              }
              setSelectedItem(null);
            }
          });
        }}
      />
      <IonFooter>
        <IonToolbar>
          <FooterToolbar
            parentId={folderId}
            showGoToParent={showGoToParent}
            setSearchText={setSearchText}
          />
        </IonToolbar>
      </IonFooter>
    </>
  );
};

export default NotebooksBrowserList;
