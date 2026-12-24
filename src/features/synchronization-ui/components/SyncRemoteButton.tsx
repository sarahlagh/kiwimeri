import { APPICONS } from '@/constants';
import {
  SyncDirection,
  syncService
} from '@/domain/synchronization/sync.service';
import { useNetworkStatus } from '@/shared/hooks/useNetworkStatus';
import AreYouSureAlert from '@/shared/modals/AreYouSureAlert';
import { IonButton, IonIcon } from '@ionic/react';
import { useState } from 'react';
import { Id } from 'tinybase/with-schemas';

type SyncRemoteButtonProps = {
  direction: SyncDirection;
  remote?: Id;
  disabled?: boolean;
  askConfirm?: boolean;
  color?: string;
  fill?: 'clear' | 'outline' | 'solid' | 'default';
  onSyncStart?: () => void;
  onSyncEnd?: (resp: {
    success: boolean;
    didPull?: boolean;
    didPush?: boolean;
  }) => void;
  showConflictsWarning?: boolean;
  showRemoteChangesWarning?: boolean;
} & React.HTMLAttributes<HTMLIonToolbarElement>;

const SyncRemoteButton = ({
  remote,
  direction,
  disabled = false,
  color,
  askConfirm = false,
  fill = 'clear',
  showConflictsWarning = false,
  showRemoteChangesWarning = false,
  onSyncStart,
  onSyncEnd,
  slot
}: SyncRemoteButtonProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const networkStatus = useNetworkStatus();
  const onConfirm = async () => {
    if (onSyncStart) onSyncStart();
    const resp = await syncService.sync(direction, remote);
    if (onSyncEnd) onSyncEnd(resp);
  };

  const getIcon = () => {
    if (direction === 'sync') {
      if (showRemoteChangesWarning) return APPICONS.cloudSyncRemote;
      return APPICONS.cloudSync;
    }
    if (direction === 'force-pull') return APPICONS.cloudDownload;
    return APPICONS.cloudUpload;
  };

  if (!networkStatus.connected) {
    return (
      <IonButton slot={slot} disabled={true}>
        <IonIcon icon={APPICONS.cloudOffline}></IonIcon>
      </IonButton>
    );
  }

  return (
    <>
      <IonButton
        disabled={disabled}
        color={color}
        fill={fill}
        onClick={() => {
          if (askConfirm) {
            setIsOpen(true);
          } else {
            onConfirm(); // bypass alert
          }
        }}
      >
        <IonIcon icon={getIcon()}></IonIcon>
        {showConflictsWarning && (
          <IonIcon color={'warning'} icon={APPICONS.conflictsAlert}></IonIcon>
        )}
      </IonButton>

      {askConfirm && (
        <AreYouSureAlert
          isOpen={isOpen}
          onClose={confirmed => {
            if (confirmed) {
              onConfirm();
            }
            setIsOpen(false);
          }}
        />
      )}
    </>
  );
};
export default SyncRemoteButton;
