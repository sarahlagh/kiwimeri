import { useQueryResults } from '@/core/db/queries-helper';
import { store } from '@/core/db/store';
import {
  CollectionItem,
  isParent,
  isRoot
} from '@/domain/collection/collection';
import collectionService from '@/domain/collection/collection.service';
import { resumeService } from '@/domain/collection/resume-state.service';
import {
  BrowsableItemResult,
  CollectionItemList,
  ListWithBrowserBreadcrumb,
  useFetchBrowsableItemsQuery,
  useFetchBrowsableItemsQueryParamsState
} from '@/features/collection-browser';
import { dateToStr } from '@/shared/misc/date-utils';
import CloseableModal from '@/shared/modals/CloseableModal';
import { IonButton, IonButtons, IonFooter, IonToolbar } from '@ionic/react';
import { msg } from '@lingui/core/macro';
import { Trans, useLingui } from '@lingui/react/macro';
import type { SerializedEditorState } from 'lexical';
import { useMemo, useState } from 'react';

export type SavePayload = {
  content: SerializedEditorState;
  newItem?: CollectionItem;
  existingItem?: BrowsableItemResult;
};

type SaveSessionModalProps = {
  onClose: (payload?: SavePayload) => void;
};

const SaveSessionModal = ({ onClose }: SaveSessionModalProps) => {
  const { t } = useLingui();

  const [selectedItem, setSelectedItem] = useState<BrowsableItemResult | null>(
    null
  );
  const content = store.getValue('tempDoc');

  const query = useFetchBrowsableItemsQuery(
    'SaveSessionModal',
    resumeService.getRootLastFolder()
  );
  const [parentId, setParentId] = useFetchBrowsableItemsQueryParamsState(query);
  const items = useQueryResults(query);

  const tempItem = useMemo(() => {
    const { item } = collectionService.getNewDocumentObj(parentId);
    item.title = t`timed session ` + dateToStr('iso');
    return { ...item, id: '__temp__' };
  }, [parentId, t]);

  const finalItems = selectedItem
    ? [...items]
    : [
        { ...tempItem, title: tempItem.title + t` (new)`, lastActivityAt: 0 },
        ...items
      ];

  return (
    <CloseableModal
      title={msg`Choose where to save your work`}
      dismiss={onClose}
    >
      <ListWithBrowserBreadcrumb
        folderId={parentId}
        showRoot={true}
        showGoBackBtns={false}
        onSelected={itemId => setParentId(itemId)}
      >
        <CollectionItemList
          items={finalItems}
          onSelectedItem={selected => {
            if (isParent(selected.type)) {
              setParentId(selected.id);
            } else if (selected.id === selectedItem?.id) {
              // unselect document -> the temp document will be created
              setSelectedItem(null);
            } else {
              setSelectedItem(selected);
            }
          }}
          selected={selectedItem?.id}
        />
      </ListWithBrowserBreadcrumb>

      <IonFooter>
        <IonToolbar>
          <IonButtons slot="end">
            <IonButton
              disabled={isRoot(parentId)}
              color={'primary'}
              onClick={() => {
                const payload: SavePayload = {
                  content: JSON.parse(content!)
                };
                if (!selectedItem) {
                  payload.newItem = { ...tempItem, parentId };
                } else {
                  payload.existingItem = selectedItem;
                  // merge existing content with new
                  payload.content =
                    collectionService.appendUnsavedLexicalContent(
                      selectedItem.id,
                      payload.content
                    );
                }
                onClose(payload);
              }}
            >
              {!selectedItem ? <Trans>Save</Trans> : <Trans>Merge</Trans>}
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonFooter>
    </CloseableModal>
  );
};

export default SaveSessionModal;
