import { useLayoutContext } from '@/app/context/LayoutContext';
import {
  useCurrentDocument,
  useCurrentFolder
} from '@/app/context/RouteContext';
import { GET_DOCUMENT_ROUTE, GET_ITEM_ROUTE } from '@/app/routes';
import { isDocument, isRoot } from '@/domain/collection/collection';
import { resumeService } from '@/domain/collection/resume-state.service';
import { NotebooksBrowserList } from '@/features/collection-notebooks-ui';
import { useNavigate } from 'react-router';
import CollectionItemBrowserList from './CollectionItemBrowserList';
import ListWithBrowserBreadcrumb from './ListWithBrowserBreadcrumb';

const MenuBrowserList = () => {
  const navigate = useNavigate();
  const parentId = useCurrentFolder() || resumeService.getRootLastFolder();
  const documentId =
    useCurrentDocument() || resumeService.getRootLastDocument() || undefined;

  const { closeMenu } = useLayoutContext();

  // TODO breadcrumb reset when root :/

  return (
    <ListWithBrowserBreadcrumb
      parentId={parentId}
      documentId={documentId}
      showRoot={true}
    >
      {!isRoot(parentId) && (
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
      {isRoot(parentId) && (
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
