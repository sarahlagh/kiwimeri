import { GET_FOLDER_ROUTE } from '@/app/routes';
import collectionService from '@/domain/collection/collection.service';
import { resumeService } from '@/domain/collection/resume-state.service';
import { ExportItemsButton } from '@/features/import-export';
import { IonButtons, IonToolbar } from '@ionic/react';
import DeleteItemButton from '../buttons/DeleteItemButton';
import MoveFolderButton from '../buttons/MoveFolderButton';
import QuickGroupButton from '../buttons/QuickGroupButton';
import QuickUngroupButton from '../buttons/QuickUngroupButton';
import RenameItemButton from '../buttons/RenameItemButton';

export type ActionsFromBrowserToolbarProps = {
  id: string;
  onClose: (role?: string, data?: unknown) => void;
};

const ActionsFromBrowserToolbar = ({
  id,
  onClose
}: ActionsFromBrowserToolbarProps) => {
  const type = collectionService.getItemType(id);
  const folderId = resumeService.getRootLastFolder();
  const fallbackRoute = GET_FOLDER_ROUTE(folderId);

  return (
    <IonToolbar color="medium" style={{ height: 56 + 'px' }}>
      <IonButtons slot="end">
        <RenameItemButton id={id} onClose={onClose} />
        <MoveFolderButton id={id} onClose={onClose} />
        <ExportItemsButton id={id} type={type} onClose={onClose} />
        <QuickGroupButton id={id} type={type} onClose={onClose} />
        <QuickUngroupButton id={id} type={type} onClose={onClose} />
        <DeleteItemButton
          id={id}
          fallbackRoute={fallbackRoute}
          onClose={onClose}
        />
      </IonButtons>
    </IonToolbar>
  );
};
export default ActionsFromBrowserToolbar;
