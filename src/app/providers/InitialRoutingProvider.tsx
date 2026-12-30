import {
  GET_DOCUMENT_ROUTE,
  GET_FOLDER_ROUTE,
  GET_ITEM_ROUTE,
  isDocumentRoute,
  isHomeRoute,
  isInitRoute
} from '@/app/routes';
import { ROOT_COLLECTION } from '@/constants';
import { isRoot } from '@/domain/collection/collection';
import { settingsService } from '@/domain/collection/collection-settings.service';
import collectionService from '@/domain/collection/collection.service';
import notebooksService from '@/domain/collection/notebooks.service';
import { resumeService } from '@/domain/collection/resume-state.service';
import useDeviceSetting from '@/shared/hooks/useDeviceSetting';
import { AnyActionArg, ReactNode, useEffect, useMemo, useReducer } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import RouteContext from '../context/RouteContext';

type InitialRoutingProviderProps = {
  readonly children?: ReactNode;
};

type UndoRedoStack = [string[], string[]];

// handles history stack but only for folderId
function folderUndoRedoStackReducer(
  prevState: UndoRedoStack,
  ...args: AnyActionArg
): UndoRedoStack {
  const [undoStack, redoStack] = prevState;
  if (args[0] == -1) {
    if (undoStack.length <= 1) return [...prevState];
    const poppedEl = undoStack[undoStack.length - 1];
    return [
      [...undoStack.toSpliced(undoStack.length - 1, 1)],
      [...redoStack, poppedEl]
    ];
  }
  if (args[0] == 1) {
    if (redoStack.length === 0) return [...prevState];
    const poppedEl = redoStack[redoStack.length - 1];
    return [
      [...undoStack, poppedEl],
      [...redoStack.toSpliced(redoStack.length - 1, 1)]
    ];
  }
  if (
    args[0] === undoStack[undoStack.length - 1] ||
    args[0] === ROOT_COLLECTION
  ) {
    return [...prevState];
  }
  return [[...undoStack, ...args], []];
}

function getFallbackNotebook() {
  const sort = settingsService.getSpaceDefaultSort();
  return notebooksService.getNotebooks(sort)[0]?.id || ROOT_COLLECTION;
}

// disables react-compiler here
// component relies on calling tinybase without hooks (resumeService.getNotebookResumeState(), itemExists...)
// seems like it messes up the navigation
const InitialRoutingProvider = ({ children }: InitialRoutingProviderProps) => {
  'use no memo';

  const navigate = useNavigate();
  const location = useLocation();
  const rememberLastRoute = useDeviceSetting('rememberLastRoute');

  const searchParams = new URLSearchParams(location.search);
  const route = location.pathname;
  const folderId = searchParams.get('folder') || undefined;
  const documentId = searchParams.get('document') || undefined;
  const docVersionId = searchParams.get('docVersion') || undefined;

  const [[undoStack, redoStack], dispatch] = useReducer(
    folderUndoRedoStackReducer,
    [[], []]
  );

  useEffect(() => {
    if (!folderId) return;
    dispatch(folderId);
  }, [folderId, dispatch]);

  const routeContext = useMemo(
    () => ({
      route,
      folder: folderId,
      document: documentId,
      docVersion: docVersionId,
      canGoBack: undoStack.length > 1,
      canGoForward: redoStack.length > 0,
      goBack: () => {
        const lastFolderId = undoStack[undoStack.length - 2];
        dispatch(-1);
        navigate(GET_ITEM_ROUTE(lastFolderId, documentId));
      },
      goForward: () => {
        const lastFolderId = redoStack[redoStack.length - 1];
        dispatch(1);
        navigate(GET_ITEM_ROUTE(lastFolderId, documentId));
      }
    }),
    [route, folderId, documentId, docVersionId, undoStack, redoStack, navigate]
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

  if (isInitRoute(route)) {
    let target;
    if (rememberLastRoute) {
      const document = state.lastDocument;
      const folder = state.lastFolder;

      if (collectionService.itemExists(document)) {
        target = GET_DOCUMENT_ROUTE(folder, document);
      } else if (collectionService.itemExists(folder) && !isRoot(folder)) {
        target = GET_FOLDER_ROUTE(folder);
      }
    }
    if (!target) {
      let lastStateNotebookId = notebooksService.getNotebookId(
        state.lastFolder
      );
      if (isRoot(lastStateNotebookId)) {
        lastStateNotebookId = getFallbackNotebook();
      }
      target = GET_FOLDER_ROUTE(lastStateNotebookId);
    }
    return <Navigate to={target} replace />;
  }

  if (isDocumentRoute(route)) {
    let newFolderId = folderId || ROOT_COLLECTION;
    if (!collectionService.itemExists(folderId)) {
      newFolderId = getFallbackNotebook();
    }
    if (!collectionService.itemExists(documentId)) {
      return <Navigate to={GET_FOLDER_ROUTE(newFolderId)} replace />;
    }
    if (newFolderId !== folderId) {
      return (
        <Navigate to={GET_DOCUMENT_ROUTE(newFolderId, documentId)} replace />
      );
    }
  }

  return <RouteContext value={routeContext}>{children}</RouteContext>;
};

export default InitialRoutingProvider;
