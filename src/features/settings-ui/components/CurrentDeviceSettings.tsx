import { DeviceSetting } from '@/domain/device-settings/device-settings';
import { deviceSettings } from '@/domain/device-settings/device-settings.service';
import useDeviceSetting from '@/shared/hooks/useDeviceSetting';
import {
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle
} from '@ionic/react';
import { Trans, useLingui } from '@lingui/react/macro';
import { EditConfigList } from './EditConfigList';

const CurrentDeviceSettings = () => {
  const defaultRememberLastRoute = useDeviceSetting('rememberLastRoute');
  const defaultResumeLastSelection = useDeviceSetting('resumeLastSelection');
  const theme = useDeviceSetting('theme');
  const { t } = useLingui();

  return (
    <IonCard className="primary">
      <IonCardHeader>
        <IonCardTitle>
          <Trans>Device Settings</Trans>
        </IonCardTitle>
        <IonCardSubtitle>
          <Trans>
            Options for the currently selected device. These options will not be
            synchronized.
          </Trans>
        </IonCardSubtitle>
      </IonCardHeader>

      <IonCardContent>
        <EditConfigList
          rows={[
            {
              key: 'rememberLastRoute',
              label: t`Remember last route`,
              description: t`When enabled, when you open the app you will be redirected to the last document you were working on instead of the root of the current space.`,
              type: 'boolean'
            },
            {
              key: 'resumeLastSelection',
              label: t`Scroll to the last position in document`,
              type: 'boolean'
            },
            {
              key: 'darkThemeOn',
              label: t`Apply dark theme`,
              type: 'boolean'
            }
          ]}
          initialState={{
            rememberLastRoute: defaultRememberLastRoute,
            resumeLastSelection: defaultResumeLastSelection,
            darkThemeOn: theme === 'dark'
          }}
          onChange={(key, val) => {
            if (key === 'darkThemeOn') {
              deviceSettings.setTheme(val ? 'dark' : 'light');
            } else {
              deviceSettings.set(key as DeviceSetting, val);
            }
          }}
        />
      </IonCardContent>
    </IonCard>
  );
};
export default CurrentDeviceSettings;
