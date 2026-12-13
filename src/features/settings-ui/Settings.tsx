import About from './components/About';
import CurrentDeviceSettings from './components/CurrentDeviceSettings';
import CurrentNotebookSettings from './components/CurrentNotebookSettings';
import CurrentSpaceSettings from './components/CurrentSpaceSettings';
import ProfileSwitcherSettings from './components/ProfileSwitcherSettings';

const Settings = () => {
  return (
    <>
      <CurrentDeviceSettings />
      <CurrentSpaceSettings />
      <CurrentNotebookSettings />
      <ProfileSwitcherSettings />
      <About />
    </>
  );
};
export default Settings;
