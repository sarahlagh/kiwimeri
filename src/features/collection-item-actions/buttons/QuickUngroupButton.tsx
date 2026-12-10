import { APPICONS } from '@/constants';
import {
  CollectionItemType,
  CollectionItemTypeValues
} from '@/domain/collection/collection';
import collectionService from '@/domain/collection/collection.service';
import AreYouSureAlert from '@/shared/modals/AreYouSureAlert';
import { IonButton, IonIcon } from '@ionic/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { Id } from 'tinybase/with-schemas';

type QuickUngroupButtonProps = {
  id: Id;
  type: CollectionItemTypeValues;
  onClose?: (role?: string, data?: string) => void;
};

const QuickUngroupButton = ({ id, type, onClose }: QuickUngroupButtonProps) => {
  const { t } = useLingui();
  const [isOpen, setIsOpen] = useState(false);
  if (type !== CollectionItemType.folder) return <></>;
  return (
    <>
      <IonButton fill="clear" onClick={() => setIsOpen(true)}>
        <IonIcon icon={APPICONS.ungroupAction}></IonIcon>
      </IonButton>
      <AreYouSureAlert
        isOpen={isOpen}
        message={t`This will delete this folder and move all its items to the current one.`}
        onClose={confirmed => {
          if (confirmed) {
            console.log('will ungroup folder', id);
            collectionService.deleteItem(id, { moveItemsUp: true });
          }
          setIsOpen(false);
          if (onClose) onClose(confirmed ? 'ungroup' : 'cancel');
        }}
      />
    </>
  );
};
export default QuickUngroupButton;
