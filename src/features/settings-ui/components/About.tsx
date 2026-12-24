import useAppInfo from '@/app/hooks/useAppInfo';
import useShowDevTools from '@/app/hooks/useShowDevTools';
import { appConfig } from '@/config';
import { APPICONS } from '@/constants';
import { deviceSettings } from '@/domain/device-settings/device-settings.service';
import CatchClickLabel from '@/shared/components/CatchClickLabel';
import {
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonIcon,
  IonItem,
  IonLabel
} from '@ionic/react';
import { Trans } from '@lingui/react/macro';

const About = () => {
  const appInfo = useAppInfo();
  const showDevTools = useShowDevTools();
  return (
    <IonCard>
      <IonCardHeader>
        <IonCardTitle>
          <Trans>About</Trans>
        </IonCardTitle>
      </IonCardHeader>
      <IonCardContent>
        <IonItem lines="none">
          <IonIcon slot="start" src="icon.svg" style={{ fontSize: '36px' }} />
          <CatchClickLabel
            goalClicks={7}
            onFinalClick={() => {
              deviceSettings.set('showDevTools', true);
            }}
          >
            {appInfo?.short_name} @ {appConfig.KIWIMERI_VERSION}
          </CatchClickLabel>
          {showDevTools && (
            <IonLabel slot="end">
              <IonIcon icon={APPICONS.devToolsPage} />
            </IonLabel>
          )}
        </IonItem>
      </IonCardContent>
    </IonCard>
  );
};

export default About;
