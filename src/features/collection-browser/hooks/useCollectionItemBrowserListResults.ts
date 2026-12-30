import { ROOT_COLLECTION } from '@/constants';
import { useQueryResults } from '@/core/db/queries-helper';
import { CollectionItemType } from '@/domain/collection/collection';
import { settingsService } from '@/domain/collection/collection-settings.service';
import { browserModes } from '@/domain/collection/resume-state';
import { conflictsService } from '@/domain/space-merging/conflicts.service';
import fetchAnnotsConflictsQuery from '@/domain/space-merging/queries/fetchAnnotsConflictsQuery';
import fetchItemsConflictsQuery from '@/domain/space-merging/queries/fetchItemsConflictsQuery';
import { useNotebookId } from '@/features/collection-shared';
import { useEffect } from 'react';
import { BrowsableItemResult, BrowsableItemSort } from '../browsable-item';
import fetchBrowsableItemsQuery from '../queries/fetchBrowsableItemsQuery';

export type BrowserQueryMode = (typeof browserModes)[number] | 'conflicts';

export default function useCollectionItemBrowserListResults(
  mode: BrowserQueryMode,
  parentId: string,
  userSort?: BrowsableItemSort,
  limit?: number
): BrowsableItemResult[] {
  const itemsConflicts = useQueryResults(fetchItemsConflictsQuery);
  const annotsConflicts = useQueryResults(fetchAnnotsConflictsQuery);
  const notebookId = useNotebookId(parentId);
  useEffect(() => {
    let opts;
    if (mode === 'browser') {
      opts = {
        parentId,
        recursive: false
      };
    } else {
      const inputs = conflictsService.conflictsToQueryInputs(
        itemsConflicts,
        annotsConflicts
      );
      opts = {
        parentId: mode !== 'conflicts' ? notebookId : ROOT_COLLECTION,
        recursive: true,
        restrictType: CollectionItemType.document,
        itemsConflicts:
          mode === 'conflicts' ? inputs.itemsConflicts : undefined,
        annotsConflicts:
          mode === 'conflicts' ? inputs.annotsConflicts : undefined,
        withLastOpenedAt: mode === 'lastOpenedAt'
      };
    }
    fetchBrowsableItemsQuery.loadParams(opts);
  }, [mode, parentId, itemsConflicts, annotsConflicts, notebookId]);

  let sort: BrowsableItemSort;
  //   let limit;
  if (mode === 'browser' || mode === 'conflicts') {
    if (userSort) {
      sort = userSort;
    } else {
      sort = settingsService.getEffectiveDefaultSort(parentId);
    }
  } else {
    sort = { by: mode, descending: true };
    limit = 20;
  }

  return useQueryResults(
    fetchBrowsableItemsQuery,
    sort.by,
    sort.descending,
    0,
    limit
  );
}
