import { settingsService } from '@/domain/collection/collection-settings.service';
import collectionService from '@/domain/collection/collection.service';
import { resumeService } from '@/domain/collection/resume-state.service';
import { statsService } from '@/domain/stats/stats-service';
import useFolderEffectiveSettings from '@/shared/hooks/useFolderEffectiveSettings';
import {
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle
} from '@ionic/react';
import { Trans } from '@lingui/react/macro';
import GenericCollectionSettings from './GenericCollectionSettings';

const CurrentFolderSettings = () => {
  const folderId = resumeService.getRootLastFolder(); // TODO should use hook
  const _defaultSettings = useFolderEffectiveSettings(folderId);
  const folderTitle = collectionService.getItemTitle(folderId);

  return (
    <IonCard className="primary">
      <IonCardHeader>
        <IonCardTitle>
          <Trans>Current Folder Settings ({folderTitle})</Trans>
        </IonCardTitle>
        <IonCardSubtitle>
          <Trans>Display options for the currently selected folder.</Trans>
        </IonCardSubtitle>
      </IonCardHeader>

      <IonCardContent>
        <GenericCollectionSettings
          defaultSettings={_defaultSettings}
          onDefaultSettingsChange={newSettings => {
            if (newSettings.statsEnabled && !_defaultSettings.statsEnabled) {
              console.log(
                'stats setting enabled on folder, backfilling',
                folderId
              );
              statsService.backfillStats(folderId);
              console.log('stats backfilling done');
            }
            settingsService.setFolderSettings(folderId, newSettings);
          }}
        />
      </IonCardContent>
    </IonCard>
  );
};
export default CurrentFolderSettings;
