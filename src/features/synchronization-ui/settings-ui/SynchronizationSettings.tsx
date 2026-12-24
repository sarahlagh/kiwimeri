import { IonContent } from '@ionic/react';
import LocalChangesCard from '../local-changes-ui/LocalChangesCard';

const SynchronizationSettings = () => {
  // const syncEnabled = deviceSettings.isSyncEnabled();
  return (
    <IonContent>
      <LocalChangesCard />
      {/* <RemotesSettings /> */}
      {/* {syncEnabled && <LocalChangesCard />} */}
      {/* <ImportExportStoreSettings />
      <ImportExportCollectionSettings />
      {!plt.isRelease() && <OperationsCard />} */}
    </IonContent>
  );
};
export default SynchronizationSettings;
