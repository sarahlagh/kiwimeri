import { useQueryResults } from '@/core/db/queries-helper';
import { plt } from '@/core/infra/platform.service';
import { deviceSettings } from '@/domain/device-settings/device-settings.service';
import { PCloudConf } from '@/domain/synchronization/drivers/pcloud/pcloud.driver';
import fetchRemotesQuery from '@/domain/synchronization/queries/fetchRemotesQuery';
import remotesService from '@/domain/synchronization/remotes.service';
import { syncService } from '@/domain/synchronization/sync.service';
import { MainSyncButton } from '@/features/synchronization-ui';
import {
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonItem,
  IonLabel,
  IonList,
  IonReorder,
  IonReorderGroup,
  IonToggle,
  ItemReorderEventDetail
} from '@ionic/react';
import { Trans } from '@lingui/react/macro';
import { useCallback, useState } from 'react';
import './RemotesSettings.scss';
import PCloudSettings from './providers/PCloudSettings';

const onConfigured = async (ok: boolean) => {
  if (ok) {
    await syncService.reinit();
  }
};

function handleReorder(event: CustomEvent<ItemReorderEventDetail>) {
  remotesService.updateRemoteRank(event.detail.from, event.detail.to);
  event.detail.complete();
}

const RemotesSettings = () => {
  const [reorderEnabled, setReorderEnabled] = useState(false);
  const remotes = useQueryResults(fetchRemotesQuery);

  const addRemote = useCallback(() => {
    // TODO: later add the possibility to choose which type
    remotesService.addRemote('pcloud', remotes.length, 'pcloud', {
      serverLocation: 'eu'
    } as PCloudConf);
  }, [remotes]);

  if (!deviceSettings.isSyncEnabled()) return null;
  return (
    <IonCard className="primary">
      <IonCardHeader className="header-with-button-left">
        <IonCardTitle>
          <IonLabel>
            <Trans>Remote Configuration</Trans>
          </IonLabel>
          <MainSyncButton />
        </IonCardTitle>
        <IonCardSubtitle>
          <Trans>Configure where to synchronize your collection</Trans>
        </IonCardSubtitle>
      </IonCardHeader>
      <IonCardContent>
        {remotes.length === 0 && (
          <Trans>You have not configured any remote yet.</Trans>
        )}
        {remotes.length > 0 && (
          <IonList className="wrapper-list">
            <IonReorderGroup
              disabled={!reorderEnabled || plt.isAndroid()}
              onIonItemReorder={handleReorder}
            >
              {remotes.map(remote => {
                return (
                  <IonReorder key={remote.id}>
                    <IonItem>
                      {/* TODO: switch by type */}
                      <PCloudSettings
                        remote={remote}
                        isPrimary={remote.rank === 0}
                        isLast={remote.rank === remotes.length - 1}
                        reorderEnabled={reorderEnabled}
                        onConfigured={onConfigured}
                      />
                    </IonItem>
                  </IonReorder>
                );
              })}
            </IonReorderGroup>
          </IonList>
        )}
      </IonCardContent>
      <IonButtons>
        <IonButton fill="clear" color={'primary'} onClick={addRemote}>
          <Trans>Add config</Trans>
        </IonButton>
        {remotes.length > 1 && (
          <IonButton
            fill="clear"
            onClick={() => setReorderEnabled(!reorderEnabled)}
          >
            <IonToggle checked={reorderEnabled}>
              <Trans>Reorder</Trans>
            </IonToggle>
          </IonButton>
        )}
      </IonButtons>
    </IonCard>
  );
};
export default RemotesSettings;
