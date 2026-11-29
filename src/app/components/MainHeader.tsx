import { APPICONS } from '@/constants';
import collectionService from '@/domain/collection/collection.service';
import { resumeService } from '@/domain/collection/resume-state.service';
import { deviceSettings } from '@/domain/device-settings/device-settings.service';
import { conflictsService } from '@/domain/space-merging/conflicts.service';
import fetchRemotesQuery from '@/domain/synchronization/queries/fetchRemotesQuery';
import { DeepSearchButton } from '@/features/search';
import {
  SyncRemoteButton,
  useSynchronizationStates
} from '@/features/synchronization-ui';
import {
  InputCustomEvent,
  IonButton,
  IonButtons,
  IonIcon,
  IonInput,
  IonMenuButton,
  IonTitle,
  IonToolbar
} from '@ionic/react';
import { IonicReactProps } from '@ionic/react/dist/types/components/IonicReactProps';
import { useLingui } from '@lingui/react/macro';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useToastContext } from '../context/ToastContext';

export type MainHeaderProps = {
  title: string;
  editable?: boolean;
  onEdited?: (textEdited: string) => void;
  onSync?: (resp: { success: boolean }) => void;
  showActions?: boolean;
  onActionsClick?: () => void;
} & IonicReactProps &
  Omit<React.HTMLAttributes<HTMLIonHeaderElement>, 'children'>;

const MainHeader = ({
  title,
  editable = false,
  onEdited,
  onSync,
  color,
  showActions,
  onActionsClick
}: MainHeaderProps) => {
  const { t } = useLingui();
  const navigate = useNavigate();
  const [isSyncing, setIsSyncing] = useState(false);
  const {
    isPrimaryConnected,
    hasChanges,
    hasRemoteChanges,
    hasConflicts,
    isSyncEnabled
  } = useSynchronizationStates();
  const enabled = !isSyncing && isSyncEnabled;
  const { setToast } = useToastContext();

  useEffect(() => {
    conflictsService.initConflictQueries();
    fetchRemotesQuery.initQuery();
    return () => {
      conflictsService.closeConflictQueries();
      fetchRemotesQuery.close();
    };
  }, []);

  function getColor() {
    if (!isPrimaryConnected) return undefined;
    if (isSyncing) return 'warning';
    if (hasChanges || hasConflicts) return 'danger';
    if (hasRemoteChanges) return 'tertiary';
    return undefined;
  }

  function onSyncEnd(resp: { success: boolean }) {
    if (resp?.success === false) {
      setToast(t`An error occurred during sync.`, 'danger');
    }
    setIsSyncing(false);
    if (onSync) onSync(resp);
    const currentFolder = resumeService.getCurrentFolder();
    if (!collectionService.itemExists(currentFolder)) {
      console.debug('current folder deleted', currentFolder);
      // soft refresh, InitialRoutingProvider will do the rest
      navigate(location);
    }
  }

  return (
    <IonToolbar color={color}>
      <IonButtons slot="start">
        <IonMenuButton />
      </IonButtons>
      {!editable && <IonTitle>{title}</IonTitle>}
      {editable && (
        <IonInput
          className="invisible"
          value={title}
          onIonChange={(e: InputCustomEvent) => {
            if (onEdited && typeof e.detail.value === 'string') {
              onEdited(e.detail.value || '');
            }
          }}
        ></IonInput>
      )}

      <IonButtons slot="end">
        <DeepSearchButton />
        {deviceSettings.isSyncEnabled() && (
          <SyncRemoteButton
            disabled={!enabled}
            direction="sync"
            color={getColor()}
            showConflictsWarning={hasConflicts}
            showRemoteChangesWarning={hasRemoteChanges}
            onSyncStart={() => setIsSyncing(true)}
            onSyncEnd={onSyncEnd}
          />
        )}
        {showActions && (
          <IonButton onClick={onActionsClick}>
            <IonIcon icon={APPICONS.itemActions}></IonIcon>
          </IonButton>
        )}
      </IonButtons>
    </IonToolbar>
  );
};

export default MainHeader;
