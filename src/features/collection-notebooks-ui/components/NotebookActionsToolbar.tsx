import { GET_FOLDER_ROUTE } from '@/app/routes';
import collectionService from '@/domain/collection/collection.service';
import { resumeService } from '@/domain/collection/resume-state.service';
import DeleteButton from '@/shared/buttons/DeleteButton';
import { IonButtons, IonToolbar } from '@ionic/react';

export type NotebookActionsToolbarProps = {
  id: string;
  onClose: (role?: string, data?: unknown) => void;
};

const NotebookActionsToolbar = ({
  id,
  onClose
}: NotebookActionsToolbarProps) => {
  const folderId = resumeService.getRootLastFolder();
  const fallbackRoute = GET_FOLDER_ROUTE(folderId);

  return (
    <IonToolbar color="medium" style={{ height: 56 + 'px' }}>
      <IonButtons slot="end">
        {/* <RenameItemButton id={id} onClose={onClose} />
        <MoveFolderButton id={id} onClose={onClose} /> */}
        <DeleteButton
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
