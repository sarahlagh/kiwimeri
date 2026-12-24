import { plt } from '@/core/infra/platform.service';
import { IonContent } from '@ionic/react';
import { OperationsCard } from '../dev-tools';
import {
  ImportExportCollectionSettings,
  ImportExportStoreSettings
} from '../import-export';
import About from './components/About';
import CurrentDeviceSettings from './components/CurrentDeviceSettings';
import CurrentFolderSettings from './components/CurrentFolderSettings';
import CurrentSpaceSettings from './components/CurrentSpaceSettings';
import ProfileSwitcherSettings from './components/ProfileSwitcherSettings';
import RemotesSettings from './components/RemotesSettings';

const Settings = () => {
  return (
    <IonContent>
      <RemotesSettings />
      <CurrentDeviceSettings />
      <CurrentSpaceSettings />
      <CurrentFolderSettings />
      <ProfileSwitcherSettings />
      <ImportExportStoreSettings />
      <ImportExportCollectionSettings />
      <About />
      {!plt.isRelease() && <OperationsCard />}
    </IonContent>
  );
};
export default Settings;
