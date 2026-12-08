import { INIT_ROUTE } from '@/app/routes';
import { APPICONS } from '@/constants';
import { plt } from '@/core/infra/platform.service';
import { profileService } from '@/domain/profiles/profile.service';
import {
  IonAlert,
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonSelect,
  IonSelectOption
} from '@ionic/react';
import { Trans, useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import useProfiles from '../hooks/useProfiles';

const ProfileSwitcherSettings = () => {
  const { t } = useLingui();
  const navigate = useNavigate();
  const profile = plt.getCurrentProfile();
  const [selectedProfile, setSelectedProfile] = useState(profile);
  const [isOpenCreateProfile, setIsOpenCreateProfile] = useState(false);
  const availableProfiles = useProfiles();
  const deletableProfiles = availableProfiles.filter(
    name => name !== 'default' && name !== selectedProfile
  );

  return (
    <IonCard className="primary">
      <IonCardHeader>
        <IonCardTitle>
          <Trans>Profile Settings</Trans>
        </IonCardTitle>
        <IonCardSubtitle>
          <Trans>Manage your app profiles here.</Trans>
          {plt.hasNativeSupport() && (
            <Trans>
              &nbsp;Note that profiles have backups that may be kept kept up to
              one day after the profile is deleted.
            </Trans>
          )}
        </IonCardSubtitle>
      </IonCardHeader>

      <IonCardContent>
        <IonList>
          <IonItem lines="none">
            <IonSelect
              label={t`Current profile`}
              value={selectedProfile}
              onIonChange={e => {
                const newValue = e.detail.value as string;
                plt.setCurrentProfile(newValue);
                setSelectedProfile(newValue);
                navigate(INIT_ROUTE);
                location.reload();
              }}
            >
              {availableProfiles.map(name => (
                <IonSelectOption key={name} value={name}>
                  {name}
                </IonSelectOption>
              ))}
            </IonSelect>
          </IonItem>
          <IonItem lines="none">
            <IonLabel>
              <Trans>Create a new profile</Trans>
            </IonLabel>
            <IonButton
              slot="end"
              fill="clear"
              onClick={() => setIsOpenCreateProfile(true)}
            >
              <IonIcon icon={APPICONS.addGeneric} />
            </IonButton>
          </IonItem>
          {deletableProfiles.length > 0 && (
            <IonItem lines="none">
              <IonSelect
                label={t`Delete profile`}
                onIonChange={e => {
                  const newValue = e.detail.value as string;
                  profileService.deleteProfile(newValue);
                }}
              >
                {deletableProfiles.map(name => (
                  <IonSelectOption key={name} value={name}>
                    {name}
                  </IonSelectOption>
                ))}
              </IonSelect>
            </IonItem>
          )}
        </IonList>
        <IonAlert
          isOpen={isOpenCreateProfile}
          header={t`Name your new profile`}
          inputs={[
            {
              type: 'text',
              placeholder: t`profile name`,
              name: 'profileName',
              attributes: {
                maxlength: 30
              }
            }
          ]}
          buttons={[
            {
              text: t`cancel`,
              role: 'cancel'
            },
            {
              text: t`ok`,
              handler: value => {
                const profileName = value?.profileName;
                if (availableProfiles.includes(profileName)) return; // ignore if already exists
                profileService.createProfile(profileName);
              }
            }
          ]}
          onDidDismiss={() => setIsOpenCreateProfile(false)}
        />
      </IonCardContent>
    </IonCard>
  );
};

export default ProfileSwitcherSettings;
