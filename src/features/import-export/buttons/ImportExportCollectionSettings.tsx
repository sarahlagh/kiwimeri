import { ROOT_COLLECTION } from '@/constants';
import { plt } from '@/core/infra/platform.service';
import { CollectionItemType } from '@/domain/collection/collection';
import { storageService } from '@/domain/space-merging/storage.service';
import {
  ExportItemsButton,
  RestoreCollectionButton
} from '@/features/import-export';
import GenericExportFileButton from '@/shared/buttons/GenericExportFileButton';
import { dateToStr } from '@/shared/misc/date-utils';
import {
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonItem,
  IonList
} from '@ionic/react';
import { Trans, useLingui } from '@lingui/react/macro';

const ImportExportCollectionSettings = () => {
  const { t } = useLingui();

  const exportFileSuffix = `${plt.getPlatform()}-backup`;
  const getExportFileName = (full = false) =>
    `${dateToStr('iso')}-${exportFileSuffix}${full ? '-full' : ''}.json`;

  const getContentToExport = async () => {
    return storageService.exportJson(false);
  };

  const getContentWithHistoryToExport = async () => {
    return storageService.exportJson(true);
  };

  return (
    <IonCard>
      <IonCardHeader>
        <IonCardTitle>
          <Trans>Import & export your collection</Trans>
        </IonCardTitle>
        <IonCardSubtitle>
          <Trans>
            Manually backup or restore your collection in the format of your
            choice
          </Trans>
        </IonCardSubtitle>
      </IonCardHeader>

      <IonCardContent>
        <IonList>
          <IonItem>
            <Trans>Kiwimeri format (with history & stats)</Trans>
            <IonButtons slot="end">
              <GenericExportFileButton
                fill="clear"
                color={'primary'}
                label={t`Export`}
                icon={null}
                getFileMime={'application/json'}
                getFileTitle={() => getExportFileName(true)}
                getFileContent={getContentWithHistoryToExport}
              />
            </IonButtons>
          </IonItem>
          <IonItem>
            <Trans>Kiwimeri format (content only)</Trans>
            <IonButtons slot="end">
              <GenericExportFileButton
                fill="clear"
                color={'primary'}
                label={t`Export`}
                icon={null}
                getFileMime={'application/json'}
                getFileTitle={getExportFileName}
                getFileContent={getContentToExport}
              />
            </IonButtons>
          </IonItem>
          <IonItem>
            <Trans>Markdown (Kiwimeri flavor)</Trans>
            <IonButtons slot={'end'}>
              <ExportItemsButton
                id={ROOT_COLLECTION}
                type={CollectionItemType.folder}
                label={t`Export`}
                icon={null}
                color={'primary'}
              />
            </IonButtons>
          </IonItem>
        </IonList>
      </IonCardContent>
      <IonButtons>
        <RestoreCollectionButton />
      </IonButtons>
    </IonCard>
  );
};
export default ImportExportCollectionSettings;
