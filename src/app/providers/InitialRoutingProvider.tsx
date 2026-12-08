import {
  GET_DOCUMENT_ROUTE,
  GET_FOLDER_ROUTE,
  INIT_ROUTE,
  isCollectionRoute
} from '@/app/routes';
import { ROOT_COLLECTION } from '@/constants';
import collectionService from '@/domain/collection/collection.service';
import notebooksService from '@/domain/collection/notebooks.service';
import { resumeService } from '@/domain/collection/resume-state.service';
import { useCurrentNotebook } from '@/features/collection-notebooks-ui';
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
  const notebook = useCurrentNotebook();
  const rememberLastRoute = useDeviceSetting('rememberLastRoute');

  const searchParams = new URLSearchParams(location.search);
  const route = location.pathname;
  const folder = searchParams.get('folder') || notebook;
  const document = searchParams.get('document') || undefined;
  const docVersion = searchParams.get('docVersion') || undefined;

  const routeContext = useMemo(
    () => ({
      route,
      folder,
      document,
      docVersion
    }),
    [route, folder, document, docVersion]
  );

  useEffect(() => {
    if (isCollectionRoute(route)) {
      resumeService.setLastFolder(folder);
      resumeService.setLastDocument(document);
    }
  }, [route, folder, document]);

  if (route === INIT_ROUTE) {
    let target = GET_FOLDER_ROUTE(notebook);
    if (rememberLastRoute) {
      const state = resumeService.getNotebookResumeState(notebook);
      const document = state?.lastDocument;
      const folder = state?.lastFolder || notebook;

      if (document && collectionService.itemExists(document)) {
        target = GET_DOCUMENT_ROUTE(folder, document);
      } else if (folder && collectionService.itemExists(folder)) {
        target = GET_FOLDER_ROUTE(folder);
      }
      console.debug('[IRP] restoring last route', target);
    }
    return <Navigate to={target} replace />;
  }
  if (isCollectionRoute(route)) {
    // if no folder, or if folder but doesn't exist
    if (!folder || !collectionService.itemExists(folder)) {
      if (collectionService.itemExists(notebook)) {
        return <Navigate to={GET_FOLDER_ROUTE(notebook)} replace />;
      }
      // current notebook doesn't exist, fallback to first
      const notebookId =
        notebooksService.getNotebooks()[0]?.id || ROOT_COLLECTION;
      return <Navigate to={GET_FOLDER_ROUTE(notebookId)} replace />;
    }
    // if document but doesn't exist
    if (document && !collectionService.itemExists(document)) {
      return <Navigate to={GET_FOLDER_ROUTE(folder)} replace />;
    }
  }
  return <RouteContext value={routeContext}>{children}</RouteContext>;
};

export default InitialRoutingProvider;
