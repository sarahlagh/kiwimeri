import { useLayoutContext } from '@/app/context/LayoutContext';
import { useCurrentFolder } from '@/app/context/RouteContext';
import { GET_FOLDER_ROUTE } from '@/app/routes';
import { APPICONS, ROOT_COLLECTION } from '@/constants';
import { useQueryResults } from '@/core/db/queries-helper';
import notebooksService from '@/domain/collection/notebooks.service';
import { resumeService } from '@/domain/collection/resume-state.service';
import { CollectionItemList } from '@/features/collection-browser';
import type { NotebookActionsToolbarProps } from '@/features/collection-item-actions';
import useLoadQuery from '@/shared/hooks/useLoadQuery';
import LazyComponent from '@/shared/modals/LazyComponent';
import {
  IonButton,
  IonButtons,
  IonFooter,
  IonIcon,
  IonToolbar,
  useIonPopover
} from '@ionic/react';
import { lazy, useState } from 'react';
import { useNavigate } from 'react-router';
import { getUniqueId } from 'tinybase';
import { Id } from 'tinybase/with-schemas';
import useNearestNotebookId from '../hooks/useNearestNotebookId';
import fetchNotebooksQuery, {
  NotebookResult
} from '../queries/fetchNotebooksQuery';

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

const NotebooksBrowserList = () => {
  useLoadQuery(fetchNotebooksQuery, {
    parentId: ROOT_COLLECTION
  });
  const navigate = useNavigate();
  const folderId = useCurrentFolder() || resumeService.getRootLastFolder();
  const nearestNotebookId = useNearestNotebookId(folderId);

  const { closeMenu } = useLayoutContext();
  const notebooks = useQueryResults(fetchNotebooksQuery, 'order', false);

  const [renamingItemId, setRenamingItemId] = useState<string | undefined>(
    undefined
  );
  const [activeItemId, setActiveItemId] = useState<Id>(nearestNotebookId);
  const [selectedItem, setSelectedItem] = useState<NotebookResult | null>();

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
        reorderEnabled={true}
        actionsIcon={APPICONS.itemActions}
        selected={activeItemId}
        onSelectedItem={item => {
          setSelectedItem(item as NotebookResult);
          setActiveItemId(item.id);
          setRenamingItemId(undefined);
          // get the last selected folder in it?
          navigate(GET_FOLDER_ROUTE(item.id));
          closeMenu();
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
          <IonButtons slot="end">
            {/* <ImportItemsButton parent={current} createNotebook={true} /> */}
            <IonButton
              onClick={() => {
                const uuid = getUniqueId();
                notebooksService.addNotebook(`new notebook (${uuid})`);
              }}
            >
              <IonIcon icon={APPICONS.addGeneric}></IonIcon>
            </IonButton>
            {/* <IonButton
              onClick={() => {
                setItemRenaming(selected);
              }}
            >
              <IonIcon icon={APPICONS.renameAction}></IonIcon>
            </IonButton> */}
          </IonButtons>
        </IonToolbar>
      </IonFooter>
    </>
  );
};

export default NotebooksBrowserList;
