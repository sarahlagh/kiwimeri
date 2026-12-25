import { APPMSG, ROOT_COLLECTION } from '@/constants';
import {
  CollectionItemTypeValues,
  isDocument,
  isFolder,
  isParent
} from '@/domain/collection/collection';
import collectionService from '@/domain/collection/collection.service';
import { deviceSettings } from '@/domain/device-settings/device-settings.service';
import GenericExportFileButton from '@/shared/buttons/GenericExportFileButton';
import { useIonAlert } from '@ionic/react';
import { IonicReactProps } from '@ionic/react/dist/types/components/IonicReactProps';
import { useLingui } from '@lingui/react/macro';
import { useCallback } from 'react';
import { ZipExportOptions } from '../model/model-export';

type ExportItemsButtonProps = {
  id: string;
  type: CollectionItemTypeValues;
  onClose?: (role?: string) => void;
  label?: string;
  icon?: string | null;
} & IonicReactProps &
  React.HTMLAttributes<HTMLIonButtonElement> &
  React.HTMLAttributes<HTMLIonIconElement>;

const exportServiceModule = import('../services/export.service');

const ExportItemsButton = ({
  id,
  type,
  label,
  icon,
  color,
  onClose
}: ExportItemsButtonProps) => {
  const { t, i18n } = useLingui();
  const [alert] = useIonAlert();
  const getFileMime = isDocument(type) ? 'text/markdown' : 'application/zip';

  const getFileTitle = useCallback(() => {
    if (id === ROOT_COLLECTION) {
      return `${i18n._(APPMSG.defaultExportSpaceFilename)}.zip`;
    }
    const fileTitle = collectionService.getItemTitle(id);
    if (isFolder(type)) {
      return `${fileTitle}.zip`;
    }
    if (isParent(type)) {
      return `${fileTitle}.zip`;
    }
    return `${fileTitle}.md`;
  }, [i18n, id, type]);

  const getFileContent: () => Promise<
    string | Uint8Array<ArrayBufferLike>
  > = async () => {
    const opts: ZipExportOptions = {
      includeMetadata: deviceSettings.get('exportIncludeMetadata')
    };
    const exportService = (await exportServiceModule).default;
    if (isDocument(type)) {
      return exportService.getSingleDocumentContent(id);
    }
    if (id === ROOT_COLLECTION) {
      return exportService.toZip(exportService.getSpaceContent(opts));
    }
    return exportService.toZip(exportService.getFolderContent(id, opts));
  };

  const confirm: () => Promise<boolean> = () => {
    const opts: ZipExportOptions = {
      includeMetadata: deviceSettings.get('exportIncludeMetadata')
    };
    return new Promise<boolean>(resolve => {
      if (id === ROOT_COLLECTION || isParent(type)) {
        alert({
          header: t`Export Options`,
          inputs: [
            {
              label: t`Include metadata in zip`,
              type: 'checkbox',
              checked: opts.includeMetadata,
              handler: opt => {
                if (opt.checked !== undefined) {
                  deviceSettings.set('exportIncludeMetadata', opt.checked);
                }
              }
            }
          ],
          buttons: [
            {
              text: t`Cancel`,
              role: 'cancel',
              handler: () => {
                resolve(false);
              }
            },
            {
              text: t`Confirm`,
              role: 'destructive',
              handler: async () => {
                resolve(true);
              }
            }
          ]
        });
      } else {
        resolve(true);
      }
    });
  };

  return (
    <GenericExportFileButton
      label={label}
      icon={icon}
      color={color}
      confirm={confirm}
      getFileTitle={getFileTitle}
      getFileContent={getFileContent}
      getFileMime={getFileMime}
      onDone={onClose}
    />
  );
};
export default ExportItemsButton;
