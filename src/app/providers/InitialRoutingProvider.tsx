import {
  GET_DOCUMENT_ROUTE,
  GET_FOLDER_ROUTE,
  INIT_ROUTE,
  isDocumentRoute,
  isHomeRoute
} from '@/app/routes';
import { ROOT_COLLECTION } from '@/constants';
import collectionService from '@/domain/collection/collection.service';
import notebooksService from '@/domain/collection/notebooks.service';
import { resumeService } from '@/domain/collection/resume-state.service';
import useDeviceSetting from '@/shared/hooks/useDeviceSetting';
import { ReactNode, useEffect, useMemo } from 'react';
import { Navigate, useLocation } from 'react-router';
import RouteContext from '../context/RouteContext';

type InitialRoutingProviderProps = {
  readonly children?: ReactNode;
};

// disables react-compiler here
// component relies on calling tinybase without hooks (resumeService.getNotebookResumeState(), itemExists...)
// seems like it messes up the navigation
const InitialRoutingProvider = ({ children }: InitialRoutingProviderProps) => {
  'use no memo';

  const location = useLocation();
  const rememberLastRoute = useDeviceSetting('rememberLastRoute');

  const searchParams = new URLSearchParams(location.search);
  const route = location.pathname;
  const folderId = searchParams.get('folder') || undefined;
  const documentId = searchParams.get('document') || undefined;
  const docVersionId = searchParams.get('docVersion') || undefined;

  const routeContext = useMemo(
    () => ({
      route,
      folder: folderId,
      document: documentId,
      docVersion: docVersionId
    }),
    [route, folderId, documentId, docVersionId]
  );

  useEffect(() => {
    if (!folderId) return;
    if (isDocumentRoute(route)) {
      resumeService.setRootLastFolder(folderId);
      resumeService.setRootLastDocument(documentId);
    } else if (isHomeRoute(route)) {
      resumeService.setRootLastFolder(folderId);
      resumeService.setRootLastDocument(null);
    }
  }, [route, folderId, documentId]);

  const state = resumeService.getRootResumeState();
  const nearestNotebookId = notebooksService.getNearestNotebookId(
    state.lastFolder
  );

  if (route === INIT_ROUTE) {
    let target = GET_FOLDER_ROUTE(nearestNotebookId);
    if (rememberLastRoute) {
      const document = state.lastDocument;
      const folder = state.lastFolder;

      if (document && collectionService.itemExists(document)) {
        target = GET_DOCUMENT_ROUTE(folder, document);
      } else if (folder && collectionService.itemExists(folder)) {
        target = GET_FOLDER_ROUTE(folder);
      }
    }
    return <Navigate to={target} replace />;
  }
  if (isDocumentRoute(route)) {
    // if no folder, or if folder but doesn't exist
    if (!folderId || !collectionService.itemExists(folderId)) {
      if (collectionService.itemExists(nearestNotebookId)) {
        return <Navigate to={GET_FOLDER_ROUTE(nearestNotebookId)} replace />;
      }
      // current notebook doesn't exist, fallback to first
      const newNotebookId =
        notebooksService.getNotebooks()[0]?.id || ROOT_COLLECTION;
      return <Navigate to={GET_FOLDER_ROUTE(newNotebookId)} replace />;
    }
    // if document but doesn't exist
    if (documentId && !collectionService.itemExists(documentId)) {
      return <Navigate to={GET_FOLDER_ROUTE(folderId)} replace />;
    }
  }
  return <RouteContext value={routeContext}>{children}</RouteContext>;
};

export default InitialRoutingProvider;
