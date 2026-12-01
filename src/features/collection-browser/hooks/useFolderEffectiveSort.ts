import { SpaceTables } from '@/core/db/store-constants';
import { useSpaceCell } from '@/core/db/ui-hooks';
import {
  EffectiveSettings,
  FolderSettings
} from '@/domain/collection/collection-settings';
import { settingsService } from '@/domain/collection/collection-settings.service';
import { Id } from 'tinybase/with-schemas';

export default function useFolderEffectiveSort(
  folderId: Id
): Required<FolderSettings>['sort'] {
  const cellValue = useSpaceCell<
    SpaceTables.ProjectedState,
    'effectiveSettings'
  >(
    SpaceTables.ProjectedState,
    folderId,
    'effectiveSettings'
  ) as EffectiveSettings;
  if (cellValue) {
    return cellValue.sort;
  }
  return settingsService.getSpaceDefaultSort(); // shouldn't happen
}
