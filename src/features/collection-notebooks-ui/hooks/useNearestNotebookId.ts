import { SID, SpaceTables } from '@/core/db/store-constants';
import { useSpaceCell } from '@/core/db/ui-hooks';
import { Id } from 'tinybase/with-schemas';

const table = SpaceTables.ProjectedState as const;

function useNearestNotebookId(rowId: Id) {
  return useSpaceCell<typeof table, 'nearestNotebookId'>(
    table,
    rowId,
    'nearestNotebookId',
    SID.space
  )!;
}

export default useNearestNotebookId;
