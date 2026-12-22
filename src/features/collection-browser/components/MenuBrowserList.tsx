import { useLayoutContext } from '@/app/context/LayoutContext';
import {
  useCurrentDocument,
  useCurrentFolder
} from '@/app/context/RouteContext';
import { GET_DOCUMENT_ROUTE, GET_ITEM_ROUTE } from '@/app/routes';
import { isDocument } from '@/domain/collection/collection';
import { resumeService } from '@/domain/collection/resume-state.service';
import { useNavigate } from 'react-router';
import CollectionItemBrowserList from './CollectionItemBrowserList';

const MenuBrowserList = () => {
  const navigate = useNavigate();
  const parentId = useCurrentFolder() || resumeService.getRootLastFolder();
  const documentId =
    useCurrentDocument() || resumeService.getRootLastDocument() || undefined;

  const { closeMenu } = useLayoutContext();

  return (
    <CollectionItemBrowserList
      parentId={parentId}
      documentId={documentId}
      showRoot={true}
      onSelected={item => {
        if (isDocument(item)) {
          navigate(GET_DOCUMENT_ROUTE(parentId, item.id));
          closeMenu();
        } else {
          navigate(GET_ITEM_ROUTE(item.id, documentId));
        }
      }}
    />
  );
};

export default MenuBrowserList;
