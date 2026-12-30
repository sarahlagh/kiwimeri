import {
  CONFLICTS_NOTEBOOK_ID,
  DEFAULT_NOTEBOOK_ID,
  ROOT_COLLECTION,
  tt
} from '@/constants';
import { getNativePersisters, space, store } from '@/core/db/store';
import { SpaceTables } from '@/core/db/store-constants';
import { notifsSvc } from '@/core/notifications/notifications.service';
import collectionService from '@/domain/collection/collection.service';
import notebooksService from '@/domain/collection/notebooks.service';
import { storageService } from '@/domain/space-merging/storage.service';
import GenericExportFileButton from '@/shared/buttons/GenericExportFileButton';
import GenericImportFileButton from '@/shared/buttons/GenericImportFileButton';
import {
  IonButton,
  IonButtons,
  IonCard,
  IonCardHeader,
  IonCardTitle
} from '@ionic/react';

const OperationsCard = () => {
  return (
    <IonCard>
      <IonCardHeader>
        <IonCardTitle>Operations</IonCardTitle>
      </IonCardHeader>

      <IonButtons style={{ overflowX: 'auto' }}>
        <IonButton
          fill="clear"
          onClick={() => {
            storageService.nukeStorage();
          }}
          color="danger"
        >
          nuke storage
        </IonButton>
        <IonButton
          fill="clear"
          onClick={() => {
            storageService.resetSpace();
          }}
          color="danger"
        >
          reset space
        </IonButton>
        <GenericExportFileButton
          fill="clear"
          color={'primary'}
          label={`Export space`}
          icon={null}
          getFileMime={'application/json'}
          getFileTitle={() => 'full-space-backup.json'}
          getFileContent={async () => {
            return JSON.stringify(space.getContent());
          }}
        />
        <GenericImportFileButton
          label={`Import space`}
          color={'danger'}
          icon={null}
          onContentRead={async (content: ArrayBuffer) => {
            const textContent = new TextDecoder().decode(content);
            space.setContent(JSON.parse(textContent));
            return { confirm: true };
          }}
        />
        <GenericExportFileButton
          fill="clear"
          color={'primary'}
          label={`Export store`}
          icon={null}
          getFileMime={'application/json'}
          getFileTitle={() => 'full-store-backup.json'}
          getFileContent={async () => {
            return JSON.stringify(store.getContent());
          }}
        />
        <GenericImportFileButton
          label={`Import store`}
          color={'danger'}
          icon={null}
          onContentRead={async (content: ArrayBuffer) => {
            const textContent = new TextDecoder().decode(content);
            store.setContent(JSON.parse(textContent));
            return { confirm: true };
          }}
        />
        <IonButton
          color={'danger'}
          onClick={async () => {
            console.debug('start loading native data');
            const {
              nativeStorePersister,
              nativeSpacePersister,
              nativeSpaceDocContentPersister,
              nativeSpaceArchivePersister
            } = getNativePersisters();
            await Promise.all([
              nativeStorePersister?.load(),
              nativeSpacePersister?.load(),
              nativeSpaceDocContentPersister?.load(),
              nativeSpaceArchivePersister?.load()
            ]).then(() => {
              console.debug('load native data done');
            });
          }}
        >
          LOAD NATIVE
        </IonButton>
        <IonButton onClick={() => notifsSvc.send('info', 'test notif')}>
          send notif
        </IonButton>
        <IonButton
          onClick={() => {
            if (!collectionService.itemExists(CONFLICTS_NOTEBOOK_ID)) {
              console.debug('creating conflicts notebook');
              const { item } = notebooksService.getNewNotebookObj(
                ROOT_COLLECTION,
                tt(`conflictsNotebookName`)
              );
              collectionService.saveItem(item, CONFLICTS_NOTEBOOK_ID);
            }
            collectionService.addDocument(CONFLICTS_NOTEBOOK_ID);
            const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
            const conflictId =
              collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
            space.setCell(
              SpaceTables.Collection,
              docId,
              'conflictId',
              conflictId
            );
          }}
        >
          create conflicts
        </IonButton>
      </IonButtons>
    </IonCard>
  );
};
export default OperationsCard;
