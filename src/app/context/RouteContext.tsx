import { noop } from '@/shared/utils';
import { createContext, use } from 'react';
import { useSearchParams } from 'react-router';
import { DOCUMENTS_ROUTE } from '../routes';

type RouteContextSpec = {
  route: string; // without search params
  folder?: string;
  document?: string;
  docVersion?: string;
  canGoBack: boolean;
  goBack: () => void;
  canGoForward: boolean;
  goForward: () => void;
};

export const RouteContext = createContext<RouteContextSpec | undefined>({
  route: DOCUMENTS_ROUTE,
  canGoBack: false,
  goBack: noop,
  canGoForward: false,
  goForward: noop
});

export function useRouteContext(): RouteContextSpec {
  const routeContext = use(RouteContext);
  if (!routeContext) throw new Error('missing RouteContext provider');
  return routeContext;
}

export const useCurrentRoute = () => useRouteContext().route;
export const useCurrentFolder = () => useRouteContext().folder;
export const useCurrentDocument = () => useRouteContext().document;
export const useCurrentVersion = () => useRouteContext().docVersion;

export const useFolderHistoryStack = () => {
  const ctx = useRouteContext();
  return {
    canGoBack: ctx.canGoBack,
    goBack: ctx.goBack,
    canGoForward: ctx.canGoForward,
    goForward: ctx.goForward
  };
};

export const useSearchQuery = () => {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('query');
  return query ? decodeURI(query) : undefined;
};

export default RouteContext;
