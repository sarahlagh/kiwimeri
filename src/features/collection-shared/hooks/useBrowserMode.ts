import { ROOT_COLLECTION } from '@/constants';
import { SID, SpaceTables } from '@/core/db/store-constants';
import { useSpaceCell } from '@/core/db/ui-hooks';

function useBrowserMode() {
  return (
    useSpaceCell<SpaceTables.ResumeState, 'browserMode'>(
      SpaceTables.ResumeState,
      ROOT_COLLECTION,
      'browserMode',
      SID.space
    ) || 0
  );
}

export default useBrowserMode;
