import { useLayoutContext } from '@/app/context/LayoutContext';
import {
  useCurrentDocument,
  useCurrentFolder
} from '@/app/context/RouteContext';
import { GET_DOCUMENT_ROUTE, GET_ITEM_ROUTE } from '@/app/routes';
import { isDocument, isRoot } from '@/domain/collection/collection';
import { browserModes } from '@/domain/collection/resume-state';
import { resumeService } from '@/domain/collection/resume-state.service';
import { NotebooksBrowserList } from '@/features/collection-notebooks-ui';
import { useBrowserMode } from '@/features/collection-shared';
import { useHasLocalConflicts } from '@/features/synchronization-ui';
import { useNavigate } from 'react-router';
import CollectionItemBrowserList from './CollectionItemBrowserList';
import ListWithBrowserBreadcrumb from './ListWithBrowserBreadcrumb';

const BROWSER_MODE_IDX = browserModes.indexOf('browser');

const MenuBrowserList = () => {
  const navigate = useNavigate();
  const parentId = useCurrentFolder() || resumeService.getRootLastFolder();
  const documentId =
    useCurrentDocument() || resumeService.getRootLastDocument() || undefined;
  const modeIdx = useBrowserMode();
  const hasConflicts = useHasLocalConflicts();

  const { closeMenu } = useLayoutContext();

  const showNotebooks =
    isRoot(parentId) && modeIdx === BROWSER_MODE_IDX && !hasConflicts;

  if (hasConflicts && !documentId) {
    return <></>;
  }
  return (
    <ListWithBrowserBreadcrumb
      folderId={parentId}
      documentId={documentId}
      showRoot={true}
      showTopLabel={true}
    >
      {!showNotebooks && (
        <CollectionItemBrowserList
          parentId={parentId}
          documentId={documentId}
          onSelected={item => {
            if (isDocument(item)) {
              navigate(GET_DOCUMENT_ROUTE(parentId, item.id));
              closeMenu();
            } else {
              navigate(GET_ITEM_ROUTE(item.id, documentId));
            }
          }}
        />
      )}
      {showNotebooks && (
        <NotebooksBrowserList
          showGoToParent={true}
          onSelected={itemId => {
            navigate(GET_ITEM_ROUTE(itemId, documentId));
          }}
        />
      )}
    </ListWithBrowserBreadcrumb>
  );
};

export default MenuBrowserList;
