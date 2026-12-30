import {
  DOCUMENTS_ROUTE,
  HOME_ROUTE,
  INIT_ROUTE,
  VERSION_ROUTE
} from '@/app/routes';
import { MenuBrowserList } from '@/features/collection-browser';
import { NotebooksBrowserList } from '@/features/collection-notebooks-ui';
import { lazy } from 'react';
import { Route, Routes } from 'react-router';
import MainLayout from './components/MainLayout';

const CollectionPage = lazy(() => import('./pages/CollectionPage'));
const DocumentVersionPage = lazy(() => import('./pages/DocumentVersionPage'));

const AppRoutes = () => (
  <Routes>
    <Route
      path={'/'}
      element={
        <MainLayout menuContent={<NotebooksBrowserList showHeader={true} />} />
      }
    >
      <Route path={INIT_ROUTE} Component={CollectionPage} />
      <Route path={HOME_ROUTE} Component={CollectionPage} />
    </Route>
    <Route
      path={DOCUMENTS_ROUTE}
      element={<MainLayout menuContent={<MenuBrowserList />} />}
    >
      <Route path={DOCUMENTS_ROUTE} Component={CollectionPage} />
      <Route path={VERSION_ROUTE} Component={DocumentVersionPage} />
    </Route>
  </Routes>
);

export default AppRoutes;
