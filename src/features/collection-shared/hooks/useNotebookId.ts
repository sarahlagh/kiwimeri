import { ROOT_COLLECTION } from '@/constants';
import { SID, SpaceTables } from '@/core/db/store-constants';
import { useSpaceCell } from '@/core/db/ui-hooks';
import { isRoot } from '@/domain/collection/collection';
import { Id } from 'tinybase/with-schemas';

const table = SpaceTables.ProjectedState as const;

function useNotebookId(rowId: Id): string {
  const fullPath = useSpaceCell<typeof table, 'fullPath'>(
    table,
    rowId,
    'fullPath',
    SID.space
  );
  if (!fullPath) return ROOT_COLLECTION;
  if (isRoot(rowId)) return rowId;
  return fullPath[0] as string;
}

export default useNotebookId;
