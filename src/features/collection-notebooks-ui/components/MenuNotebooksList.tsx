import { useHasLocalConflicts } from '@/features/synchronization-ui';
import ListTopLabel from '@/shared/components/ListTopLabel';
import { Trans } from '@lingui/react/macro';
import NotebooksBrowserList from './NotebooksBrowserList';

const MenuNotebooksList = () => {
  const hasConflicts = useHasLocalConflicts();

  return (
    <>
      {!hasConflicts && (
        <>
          <ListTopLabel>{<Trans>Notebooks</Trans>}</ListTopLabel>
          <NotebooksBrowserList showGoToParent={false} />
        </>
      )}
    </>
  );
};

export default MenuNotebooksList;
