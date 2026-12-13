import { plt } from '@/core/infra/platform.service';
import { deviceSettings } from '@/domain/device-settings/device-settings.service';
import { OperationsCard } from '@/features/dev-tools';

import {
  ImportExportCollectionSettings,
  ImportExportStoreSettings
} from '@/features/import-export';
import { IonContent } from '@ionic/react';
import LocalChangesCard from '../local-changes-ui/LocalChangesCard';
import RemotesSettings from './components/RemotesSettings';

const SynchronizationSettings = () => {
  const syncEnabled = deviceSettings.isSyncEnabled();
  return (
    <IonContent>
      <RemotesSettings />
      {syncEnabled && <LocalChangesCard />}
      <ImportExportStoreSettings />
      <ImportExportCollectionSettings />
      {!plt.isRelease() && <OperationsCard />}
    </IonContent>
  );
};
export default SynchronizationSettings;
