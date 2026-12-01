import { storageService } from '@/domain/space-merging/storage.service';
import { syncService } from '@/domain/synchronization/sync.service';
import GenericExportFileButton from '@/shared/buttons/GenericExportFileButton';
import GenericImportFileButton from '@/shared/buttons/GenericImportFileButton';
import { dateToStr } from '@/shared/misc/date-utils';
import {
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle
} from '@ionic/react';
import { Trans, useLingui } from '@lingui/react/macro';

const ImportExportStoreSettings = () => {
  const { t } = useLingui();

  const getExportFileName = () =>
    `${dateToStr('iso')}-${exportFileSuffix}.json`;

  const exportFileSuffix = 'app-settings';
  const onRestoreContent = async (content: string) => {
    storageService.restoreSpaceSettings(content);
    await syncService.reinit(true);
  };
  const getContentToExport = async () => {
    return storageService.exportSpaceSettings();
  };

  const onImportContentRead = async (content: string) => {
    await onRestoreContent(content);
    return { confirm: true };
  };

  return (
    <IonCard>
      <IonCardHeader>
        <IonCardTitle>
          <Trans>Import & export your app settings</Trans>
        </IonCardTitle>
        <IonCardSubtitle>
          <Trans>Manually backup or restore your app settings</Trans>
        </IonCardSubtitle>
      </IonCardHeader>
      <IonCardContent>
        <Trans>
          This is different than the import / export of the collection. Your
          collection consists of your files and folders, and can be configured
          to synchronize with a cloud provider. The app settings consist of
          anything configured in this page and the Settings page.
        </Trans>
      </IonCardContent>

      <IonButtons>
        <GenericExportFileButton
          fill="clear"
          color={'primary'}
          label={t`Export`}
          icon={null}
          getFileMime={'application/json'}
          getFileTitle={getExportFileName}
          getFileContent={getContentToExport}
        />
        <GenericImportFileButton
          fill="clear"
          color="danger"
          icon={null}
          label={t`Restore`}
          onContentReadAsString={onImportContentRead}
        />
      </IonButtons>
    </IonCard>
  );
};
export default ImportExportStoreSettings;
