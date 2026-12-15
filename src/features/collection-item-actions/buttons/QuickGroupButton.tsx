import { useToastContext } from '@/app/context/ToastContext';
import { GET_DOCUMENT_ROUTE } from '@/app/routes';
import { APPICONS } from '@/constants';
import {
  CollectionItemType,
  CollectionItemTypeValues
} from '@/domain/collection/collection';
import collectionService from '@/domain/collection/collection.service';
import { resumeService } from '@/domain/collection/resume-state.service';
import { IonButton, IonIcon } from '@ionic/react';
import { useLingui } from '@lingui/react/macro';
import { Id } from 'tinybase/with-schemas';

type QuickGroupButtonProps = {
  id: Id;
  type: CollectionItemTypeValues;
  onClose?: (role?: string, data?: string) => void;
};

const QuickGroupButton = ({ id, type, onClose }: QuickGroupButtonProps) => {
  const { t } = useLingui();
  const { setToast } = useToastContext();
  if (type !== CollectionItemType.document) return <></>;
  return (
    <IonButton
      fill="clear"
      onClick={() => {
        console.log('will group document', id);
        // create folder and put current doc in it
        const folderId = resumeService.getRootLastFolder();
        const title = collectionService.getItemTitle(id);
        const { item } = collectionService.getNewFolderObj(folderId);
        item.title = title;
        const newParent = collectionService.saveItem(item);
        collectionService.setItemParent(id, newParent);
        if (onClose) onClose('group', GET_DOCUMENT_ROUTE(newParent, id));
        setToast(t`Document grouped`, 'success');
      }}
    >
      <IonIcon icon={APPICONS.groupAction}></IonIcon>
    </IonButton>
  );
};
export default QuickGroupButton;
