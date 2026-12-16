import { APPICONS, DEFAULT_NOTEBOOK_ID, ROOT_COLLECTION } from '@/constants';
import { useQueryResults } from '@/core/db/queries-helper';
import notebooksService from '@/domain/collection/notebooks.service';
import { CollectionItemList } from '@/features/collection-browser';
import { ImportItemsButton } from '@/features/import-export';
import useLoadQuery from '@/shared/hooks/useLoadQuery';
import {
  IonButton,
  IonButtons,
  IonFooter,
  IonHeader,
  IonIcon,
  IonTitle,
  IonToolbar
} from '@ionic/react';
import { Trans } from '@lingui/react/macro';
import React, { useState } from 'react';
import { getUniqueId } from 'tinybase/with-schemas';
import fetchNotebooksQuery from '../queries/fetchNotebooksQuery';

type ManageNotebooksModalProps = {
  onClose: (selected?: string) => void;
} & React.HTMLAttributes<HTMLIonModalElement>;

/** @deprecated to remove */
const ManageNotebooksModal = ({ onClose }: ManageNotebooksModalProps) => {
  useLoadQuery(fetchNotebooksQuery, {
    parentId: ROOT_COLLECTION
  });
  const notebooks = useQueryResults(fetchNotebooksQuery, 'order', false);

  // const current = notebooksService.getCurrentNotebook();
  const current = DEFAULT_NOTEBOOK_ID; // MODAL DEPRECATED
  const [selected, setSelected] = useState<string>(current);
  const [itemRenaming, setItemRenaming] = useState<string | undefined>(
    undefined
  );

  return (
    <>
      <IonHeader>
        <IonToolbar>
          <IonTitle>
            <Trans>Notebook Selection</Trans>
          </IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={() => onClose()}>
              <IonIcon icon={APPICONS.closeAction} />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <CollectionItemList
        items={notebooks}
        reorderEnabled={true}
        selected={selected}
        onSelectedItem={item => {
          setSelected(item.id);
          setItemRenaming(undefined);
        }}
        itemRenaming={itemRenaming}
        onRenamingDone={() => {
          setItemRenaming(undefined);
        }}
        actionVisible={item => item.id !== current}
        actionsIcon={APPICONS.deleteAction}
        onClickActions={(e, item, confirm) => {
          setItemRenaming(undefined);
          confirm(item.id, choice => {
            if (choice) {
              notebooksService.deleteNotebook(item.id);
            }
          });
        }}
      ></CollectionItemList>
      <IonFooter>
        <IonToolbar>
          <IonButtons slot="end">
            <ImportItemsButton parent={current} createNotebook={true} />
            <IonButton
              onClick={() => {
                const uuid = getUniqueId();
                notebooksService.addNotebook(`new notebook (${uuid})`);
              }}
            >
              <IonIcon icon={APPICONS.addGeneric}></IonIcon>
            </IonButton>
            <IonButton
              onClick={() => {
                setItemRenaming(selected);
              }}
            >
              <IonIcon icon={APPICONS.renameAction}></IonIcon>
            </IonButton>
            <IonButton
              onClick={() => {
                if (selected !== current) {
                  onClose(selected);
                } else {
                  onClose();
                }
              }}
            >
              <Trans>Confirm</Trans>
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonFooter>
    </>
  );
};
export default ManageNotebooksModal;
