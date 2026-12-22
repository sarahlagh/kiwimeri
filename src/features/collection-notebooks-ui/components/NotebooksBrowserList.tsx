import { useLayoutContext } from '@/app/context/LayoutContext';
import { GET_FOLDER_ROUTE } from '@/app/routes';
import { APPICONS, ROOT_COLLECTION } from '@/constants';
import { useQueryResults } from '@/core/db/queries-helper';
import notebooksService from '@/domain/collection/notebooks.service';
import { CollectionItemList } from '@/features/collection-browser';
import useLoadQuery from '@/shared/hooks/useLoadQuery';
import {
  IonButton,
  IonButtons,
  IonFooter,
  IonIcon,
  IonToolbar,
  useIonPopover
} from '@ionic/react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { getUniqueId } from 'tinybase';
import fetchNotebooksQuery, {
  NotebookResult
} from '../queries/fetchNotebooksQuery';
import NotebookActionsToolbar from './NotebookActionsToolbar';

const NotebooksBrowserList = () => {
  const navigate = useNavigate();
  useLoadQuery(fetchNotebooksQuery, {
    parentId: ROOT_COLLECTION
  });
  const { closeMenu } = useLayoutContext();
  const notebooks = useQueryResults(fetchNotebooksQuery, 'order', false);

  const [renamingItemId, setRenamingItemId] = useState<string | undefined>(
    undefined
  );
  const [selectedItem, setSelectedItem] = useState<NotebookResult | null>(null);

  const [presentActions, dismissActions] = useIonPopover(
    NotebookActionsToolbar,
    {
      id: selectedItem?.id || '',
      onClose: (role?: string, data?: unknown) => dismissActions(data, role)
    }
  );

  return (
    <>
      <CollectionItemList
        items={notebooks}
        reorderEnabled={true}
        actionsIcon={APPICONS.itemActions}
        selected={selectedItem?.id}
        onSelectedItem={item => {
          setSelectedItem(item as NotebookResult);
          setRenamingItemId(undefined);
          // get the last selected folder in it?
          navigate(GET_FOLDER_ROUTE(item.id));
          closeMenu();
        }}
        //   itemRenaming={itemRenaming}
        //   onRenamingDone={() => {
        //     setItemRenaming(undefined);
        //   }}
        //   actionVisible={item => item.id !== current}
        //   actionsIcon={APPICONS.deleteAction}
        onClickActions={(event, item) => {
          setSelectedItem(item as NotebookResult);
          setRenamingItemId(undefined);
          presentActions({
            event,
            alignment: 'end',
            onDidDismiss(e) {
              const { role, data } = e.detail;
              if (role === 'rename') {
                setRenamingItemId(e.detail.data);
              }
              //   if (role === 'delete') {
              //     navigate(data!);
              //   }
              //   if (role === 'group') {
              //     navigate(data!);
              //   }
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
