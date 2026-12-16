import { IonContent } from '@ionic/react';
import About from './components/About';
import CurrentDeviceSettings from './components/CurrentDeviceSettings';
import CurrentFolderSettings from './components/CurrentFolderSettings';
import CurrentSpaceSettings from './components/CurrentSpaceSettings';
import ProfileSwitcherSettings from './components/ProfileSwitcherSettings';

const Settings = () => {
  return (
    <IonContent>
      <CurrentDeviceSettings />
      <CurrentSpaceSettings />
      <CurrentFolderSettings />
      <ProfileSwitcherSettings />
      <About />
    </IonContent>
  );
};
export default Settings;
