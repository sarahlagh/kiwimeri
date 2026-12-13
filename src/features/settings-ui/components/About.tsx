import useAppInfo from '@/app/hooks/useAppInfo';
import useShowDevTools from '@/app/hooks/useShowDevTools';
import { DEV_TOOLS_ROUTE } from '@/app/routes';
import { appConfig } from '@/config';
import { APPICONS } from '@/constants';
import { deviceSettings } from '@/domain/device-settings/device-settings.service';
import CatchClickLabel from '@/shared/components/CatchClickLabel';
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonIcon,
  IonItem
} from '@ionic/react';
import { Trans, useLingui } from '@lingui/react/macro';
import { useNavigate } from 'react-router';

const About = () => {
  const { t } = useLingui();
  const appInfo = useAppInfo();
  const showDevTools = useShowDevTools();
  const navigate = useNavigate();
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
            <IonButton
              slot="end"
              fill="clear"
              aria-label={t`go to Dev Tools`}
              color={'medium'}
              onClick={() => navigate(DEV_TOOLS_ROUTE)}
            >
              <IonIcon icon={APPICONS.devToolsPage} />
            </IonButton>
          )}
        </IonItem>
      </IonCardContent>
    </IonCard>
  );
};

export default About;
