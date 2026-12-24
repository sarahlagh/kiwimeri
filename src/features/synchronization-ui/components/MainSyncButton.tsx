import { useToastContext } from '@/app/context/ToastContext';
import collectionService from '@/domain/collection/collection.service';
import { resumeService } from '@/domain/collection/resume-state.service';
import { deviceSettings } from '@/domain/device-settings/device-settings.service';
import {
  SyncRemoteButton,
  useSynchronizationStates
} from '@/features/synchronization-ui';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { useNavigate } from 'react-router';

const MainSyncButton = ({
  onSyncEnd: _onSyncEnd
}: {
  onSyncEnd?: (resp: { success: boolean }) => void;
}) => {
  const { t } = useLingui();
  const [isSyncing, setIsSyncing] = useState(false);
  const { setToast } = useToastContext();
  const navigate = useNavigate();

  const {
    isPrimaryConnected,
    hasChanges,
    hasRemoteChanges,
    hasConflicts,
    isSyncEnabled
  } = useSynchronizationStates();
  const enabled = !isSyncing && isSyncEnabled;

  if (!deviceSettings.isSyncEnabled()) return null;

  function getColor() {
    if (!isPrimaryConnected) return 'medium';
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
    if (_onSyncEnd) _onSyncEnd(resp);
    const currentFolderId = resumeService.getRootLastFolder();
    if (!collectionService.itemExists(currentFolderId)) {
      console.debug('current folder deleted', currentFolderId);
      // soft refresh, InitialRoutingProvider will do the rest
      navigate(location);
    }
  }

  console.debug({
    isPrimaryConnected,
    hasChanges,
    hasRemoteChanges,
    hasConflicts,
    isSyncEnabled,
    isSyncing,
    enabled
  });
  return (
    <SyncRemoteButton
      disabled={!enabled}
      direction="sync"
      color={getColor()}
      showConflictsWarning={hasConflicts}
      showRemoteChangesWarning={hasRemoteChanges}
      onSyncStart={() => setIsSyncing(true)}
      onSyncEnd={onSyncEnd}
    />
  );
};

export default MainSyncButton;
