import { GET_FOLDER_ROUTE } from '@/app/routes';
import { CollectionItemType } from '@/domain/collection/collection';
import collectionService from '@/domain/collection/collection.service';
import { resumeService } from '@/domain/collection/resume-state.service';
import { ExportItemsButton } from '@/features/import-export';
import DeleteButton from '@/shared/buttons/DeleteButton';
import { IonButtons, IonToolbar } from '@ionic/react';
import RenameItemButton from '../buttons/RenameItemButton';

export type NotebookActionsToolbarProps = {
  id: string;
  canDelete: boolean;
  onClose: (role?: string, data?: unknown) => void;
};

const NotebookActionsToolbar = ({
  id,
  canDelete,
  onClose
}: NotebookActionsToolbarProps) => {
  const folderId = resumeService.getRootLastFolder();
  const fallbackRoute = GET_FOLDER_ROUTE(folderId);

  return (
    <IonToolbar color="medium" style={{ height: 56 + 'px' }}>
      <IonButtons slot="end">
        <RenameItemButton id={id} onClose={onClose} />
        <ExportItemsButton
          id={id}
          type={CollectionItemType.notebook}
          onClose={onClose}
        />
        <DeleteButton
          disabled={!canDelete}
          onClose={onClose}
          onConfirm={() => {
            collectionService.deleteItem(id);
            onClose('delete', fallbackRoute);
          }}
        />
      </IonButtons>
    </IonToolbar>
  );
};
export default NotebookActionsToolbar;
