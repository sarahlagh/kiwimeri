import { ROOT_COLLECTION } from '@/constants';
import { space } from '@/core/db/store';
import { SpaceTables } from '@/core/db/store-constants';
import { MetaField } from '@/core/db/types';
import { settingsService } from '../collection/collection-settings.service';
import collectionService from '../collection/collection.service';
import { statsService } from './stats-service';

export function statsOnPlainTextCallback(
  rowId: string,
  plainText: string,
  content_meta: MetaField
) {
  const parentId = space.getCell(SpaceTables.Collection, rowId, 'parentId')!;
  const breadcrumb = collectionService.getBreadcrumb(parentId);
  if (parentId === ROOT_COLLECTION) return; // mostly for tests, no document is supposed to be under root
  if (!breadcrumb || breadcrumb.length === 0)
    throw new Error('undefined ancestry: ' + parentId);
  const notebook = breadcrumb[0];

  if (settingsService.getEffectiveDefaultStatsEnabled(notebook) && plainText) {
    // stats
    statsService.updateStatsAtDate(
      rowId,
      statsService.buildStatsFromContentMeta(plainText, content_meta)
    );
  }
}
