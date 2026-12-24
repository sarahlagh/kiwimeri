import {
  CollectionItemType,
  CollectionItemTypeValues
} from '@/domain/collection/collection';
import collectionService from '@/domain/collection/collection.service';

/** initial route when app loads */
export const INIT_ROUTE = '/';

/** no-document-selected route */
export const HOME_ROUTE = '/collection';

export const DOCUMENTS_ROUTE = '/documents';
export const SETTINGS_ROUTE = '/settings';
export const SYNCHRONIZATION_ROUTE = '/synchronization';
export const WRITING_SESSION_ROUTE = '/write';
export const DEV_TOOLS_ROUTE = '/devtools';

export const VERSION_ROUTE = DOCUMENTS_ROUTE + '/version';
export const NOTIFICATIONS_ROUTE = '/notifications';

// TODO use URLSearchParams: `${START_ROUTE}?${new URLSearchParams({ parent }).toString()}

export const GET_FOLDER_ROUTE = (parent: string, query?: string | null) =>
  `${HOME_ROUTE}?folder=${parent}${query ? '&query=' + encodeURI(query) : ''}`;

export const GET_DOCUMENT_ROUTE = (
  parent: string,
  id: string,
  query?: string | null
) =>
  `${DOCUMENTS_ROUTE}?folder=${parent}&document=${id}${query ? '&query=' + encodeURI(query) : ''}`;

export const GET_ITEM_ROUTE = (
  parent: string,
  docId?: string,
  query?: string | null
) =>
  docId
    ? GET_DOCUMENT_ROUTE(parent, docId, query)
    : GET_FOLDER_ROUTE(parent, query);

export const isDocumentRoute = (pathname: string) => {
  return pathname === DOCUMENTS_ROUTE;
};

export const isHomeRoute = (pathname: string) => {
  return pathname === HOME_ROUTE;
};

export const GET_UNKNOWN_ITEM_ROUTE = (
  itemId: string,
  type: CollectionItemTypeValues,
  query?: string | null
) => {
  let route, parent;
  switch (type) {
    case CollectionItemType.folder:
    case CollectionItemType.notebook:
    default:
      route = GET_FOLDER_ROUTE(itemId, query);
      break;
    case CollectionItemType.document:
      parent = collectionService.getItemParent(itemId);
      route = GET_DOCUMENT_ROUTE(parent, itemId, query);
      break;
  }
  return route;
};

export const GET_VERSIONED_ROUTE = (
  docVersion: string,
  docId: string,
  folder: string,
  query?: string | null
) =>
  `${VERSION_ROUTE}?docVersion=${docVersion}&folder=${folder}&document=${docId}${query ? '&query=' + encodeURI(query) : ''}`;
