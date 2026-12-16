import { GET_ITEM_ROUTE } from '@/app/routes';
import { appConfig } from '@/config';
import { plt } from '@/core/infra/platform.service';
import { resumeService } from '@/domain/collection/resume-state.service';
import { deviceSettings } from '@/domain/device-settings/device-settings.service';
import useIsWideEnough from '@/shared/hooks/useIsWideEnough';
import {
  getPlatforms,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonContent,
  IonToggle
} from '@ionic/react';
import { Trans } from '@lingui/react/macro';
import { useNavigate } from 'react-router';
import ConfigCard from './ConfigCard';
import LogsCard from './LogsCard';
import OperationsCard from './OperationsCard';
import QuickRestore from './QuickRestore';
import TasksCard from './TasksCard';

const DevTools = () => {
  const navigate = useNavigate();
  const isWideEnough = useIsWideEnough();

  return (
    <IonContent>
      <IonCard>
        <IonCardContent>
          <IonToggle
            disabled={!plt.isRelease()}
            checked={true}
            onIonChange={() => {
              deviceSettings.set('showDevTools', false);
              const resumeState = resumeService.getRootResumeState();
              navigate(
                GET_ITEM_ROUTE(resumeState.lastFolder, resumeState.lastDocument)
              );
            }}
          >
            <Trans>Dev Tools Enabled</Trans>
          </IonToggle>
        </IonCardContent>
      </IonCard>

      {!plt.isRelease() && (
        <>
          <IonCard>
            <IonCardHeader>
              <IonCardTitle>Debug</IonCardTitle>
            </IonCardHeader>
            <IonCardContent>
              <p>(capacitor) platform: {plt.getPlatform()}</p>
              <p>(ionic) platforms: {JSON.stringify(getPlatforms())}</p>
              <p>is dev: {plt.isDev() ? 'yes' : 'no'}</p>
              <p>is android: {plt.isAndroid() ? 'yes' : 'no'}</p>
              <p>is web: {plt.isWeb() ? 'yes' : 'no'}</p>
              <p>is electron: {plt.isElectron() ? 'yes' : 'no'}</p>
              <p>is wide: {isWideEnough ? 'yes' : 'no'}</p>
              <p>
                sync enabled: {deviceSettings.isSyncEnabled() ? 'yes' : 'no'}
              </p>
              <p>config: {JSON.stringify(appConfig)}</p>
            </IonCardContent>
          </IonCard>
        </>
      )}

      <ConfigCard />

      <QuickRestore />
      <TasksCard />

      {!plt.isDev() && <LogsCard />}

      {!plt.isRelease() && <OperationsCard />}
    </IonContent>
  );
};
export default DevTools;
