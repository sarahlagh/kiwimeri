import { SpaceTables } from '@/core/db/store-constants';
import { useSpaceCell } from '@/core/db/ui-hooks';
import { EffectiveSettings } from '@/domain/collection/collection-settings';
import { settingsService } from '@/domain/collection/collection-settings.service';
import notebooksService from '@/domain/collection/notebooks.service';
import { Id } from 'tinybase/with-schemas';

export default function useNotebookDefaultSettings(
  notebookId?: Id
): EffectiveSettings {
  if (!notebookId) {
    notebookId = notebooksService.getCurrentNotebook();
  }
  const cellValue = useSpaceCell<
    SpaceTables.ProjectedState,
    'effectiveSettings'
  >(
    SpaceTables.ProjectedState,
    notebookId,
    'effectiveSettings'
  ) as EffectiveSettings;
  if (cellValue) {
    return cellValue;
  }
  return settingsService.getSpaceDefaultSettings(); // shouldn't happen
}
