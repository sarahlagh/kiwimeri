import { SID, SpaceTables } from '@/core/db/store-constants';
import { useSpaceCell } from '@/core/db/ui-hooks';
import { Id } from 'tinybase/with-schemas';

const table = SpaceTables.ProjectedState as const;

function useNotebookId(rowId: Id): string {
  return useSpaceCell<typeof table, 'fullPath'>(
    table,
    rowId,
    'fullPath',
    SID.space
  )![0] as string;
}

export default useNotebookId;
