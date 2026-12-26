import { ROOT_COLLECTION } from '@/constants';
import { SpaceTables } from '@/core/db/store-constants';
import { useSpaceCell } from '@/core/db/ui-hooks';
import { Id } from 'tinybase/with-schemas';

const C = SpaceTables.Collection;

export default function useItemParentId(rowId?: Id) {
  return (
    useSpaceCell<typeof C, 'parentId'>(C, rowId || '', 'parentId') ||
    ROOT_COLLECTION
  );
}
