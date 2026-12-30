import { APPICONS } from '@/constants';
import collectionService from '@/domain/collection/collection.service';
import { IonButton, IonIcon, useIonModal } from '@ionic/react';
import { Id } from 'tinybase/with-schemas';
import ChooseFolderModal from '../modals/ChooseFolderModal';

type MoveFolderButtonProps = {
  id: Id;
  onClose: (role?: string) => void;
};

const MoveFolderButton = ({ id, onClose }: MoveFolderButtonProps) => {
  const itemParentId = collectionService.getItemParent(id);

  const [present, dismiss] = useIonModal(ChooseFolderModal, {
    itemId: id,
    initialFolderId: itemParentId,
    onClose: (parentId?: string) => {
      if (parentId && parentId !== itemParentId) {
        collectionService.setItemParent(id, parentId);
      }
      dismiss(parentId, parentId === undefined ? 'cancel' : 'choose');
      onClose(parentId !== undefined ? 'confirm' : 'cancel');
    }
  });
  return (
    <IonButton
      expand="block"
      onClick={() => {
        present({ cssClass: 'fixed-width-modal' });
      }}
    >
      <IonIcon icon={APPICONS.moveAction}></IonIcon>
    </IonButton>
  );
};
export default MoveFolderButton;
