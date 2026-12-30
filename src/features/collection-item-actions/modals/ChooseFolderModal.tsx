import { APPICONS, ROOT_COLLECTION } from '@/constants';
import { useQueryResults } from '@/core/db/queries-helper';
import { CollectionItemType } from '@/domain/collection/collection';
import collectionService from '@/domain/collection/collection.service';
import {
  CollectionItemList,
  ListWithBrowserBreadcrumb,
  useFetchBrowsableItemsQuery,
  useFetchBrowsableItemsQueryParamsState
} from '@/features/collection-browser';
import CloseableModal from '@/shared/modals/CloseableModal';
import {
  IonButton,
  IonButtons,
  IonFooter,
  IonIcon,
  IonToolbar
} from '@ionic/react';
import { msg } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import React, { useState } from 'react';
import { Id } from 'tinybase/with-schemas';

const Toolbar = ({
  selected,
  folderId,
  onClick
}: {
  selected?: string | null;
  folderId: string;
  onClick: (role: 'rename' | 'choose', newFolderId: string) => void;
}) => {
  return (
    <IonToolbar>
      <IonButtons slot="end">
        <IonButton
          onClick={() => {
            collectionService.addFolder(folderId);
          }}
        >
          <IonIcon aria-hidden="true" icon={APPICONS.addGeneric} />
        </IonButton>
        <IonButton
          disabled={!selected || selected === folderId}
          onClick={() => {
            onClick('rename', selected!);
          }}
        >
          <IonIcon icon={APPICONS.renameAction}></IonIcon>
        </IonButton>
        <IonButton
          // can't promote folder as notebook
          disabled={!selected || folderId === ROOT_COLLECTION}
          onClick={() => {
            onClick('choose', selected!);
          }}
        >
          <Trans>Choose</Trans>
        </IonButton>
      </IonButtons>
    </IonToolbar>
  );
};

const restrictTypes = [CollectionItemType.folder, CollectionItemType.notebook];

type ChooseFolderModalProps = {
  itemId: string;
  initialFolderId: string;
  onClose: (parentId?: string, notebookId?: string) => void;
} & React.HTMLAttributes<HTMLIonModalElement>;

const ChooseFolderModal = ({
  itemId: id,
  initialFolderId,
  onClose
}: ChooseFolderModalProps) => {
  const [selectedId, setSelectedId] = useState<Id | null>(null);
  const [renamingItemId, setRenamingItemId] = useState<Id | undefined>(
    undefined
  );

  const query = useFetchBrowsableItemsQuery(
    'ChooseFolderModal',
    initialFolderId,
    restrictTypes
  );
  const [parentId, setParentId] = useFetchBrowsableItemsQueryParamsState(
    query,
    restrictTypes
  );
  const finalItems = useQueryResults(query);

  return (
    <CloseableModal title={msg`Choose a new folder`} dismiss={onClose}>
      <ListWithBrowserBreadcrumb
        folderId={parentId}
        showRoot={true}
        showGoBackBtns={false}
        onSelected={itemId => {
          setParentId(itemId);
          setSelectedId(itemId);
          setRenamingItemId(undefined);
        }}
      >
        <CollectionItemList
          items={finalItems}
          selected={selectedId || undefined}
          itemProps={item =>
            item.id === initialFolderId
              ? { style: { fontWeight: 'bold' } }
              : undefined
          }
          itemRenaming={renamingItemId}
          itemDisabled={item => item.id === id}
          onSelectedItem={item => {
            // 'go into' click
            setParentId(item.id);
            setSelectedId(item.id);
            setRenamingItemId(undefined);
          }}
          onClickActions={(e, item) => {
            // 'select' click
            setSelectedId(selectedId === item.id ? parentId : item.id);
            setRenamingItemId(undefined);
          }}
          onRenamingDone={() => {
            setRenamingItemId(undefined);
          }}
          actionsIcon={APPICONS.goIntoAction}
        />
        <IonFooter>
          <Toolbar
            selected={selectedId}
            folderId={parentId}
            onClick={(role, newFolderId) => {
              if (role === 'rename') {
                setRenamingItemId(renamingItemId ? undefined : newFolderId);
              }
              if (role === 'choose') {
                onClose(newFolderId, newFolderId);
              }
            }}
          />
        </IonFooter>
      </ListWithBrowserBreadcrumb>
    </CloseableModal>
  );
};
export default ChooseFolderModal;
