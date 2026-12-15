import {
  COLLECTION_ROUTE,
  DEV_TOOLS_ROUTE,
  INIT_ROUTE,
  LayoutMode,
  NOTIFICATIONS_ROUTE,
  SETTINGS_ROUTE,
  START_ROUTE,
  SYNCHRONIZATION_ROUTE,
  VERSION_ROUTE,
  WRITING_SESSION_ROUTE
} from '@/app/routes';
import { Route, Routes } from 'react-router';
import MainLayout from './components2/MainLayout';
import CollectionPage from './components2/pages/CollectionPage';
import DevToolsPage from './components2/pages/DevToolsPage';
import DocumentVersionPage from './components2/pages/DocumentVersionPage';
import NotificationsPage from './components2/pages/NotificationsPage';
import SettingsPage from './components2/pages/SettingsPage';
import SynchronizationPage from './components2/pages/SynchronizationPage';
import WritingSessionPage from './components2/pages/WritingSessionPage';
import InitialRoutingProvider from './providers/InitialRoutingProvider';

// const CollectionPage = lazy(() => import('./components2/pages/CollectionPage'));
// const DocumentVersionPage = lazy(() => import('./components2/pages/DocumentVersionPage'));
// const SynchronizationPage = lazy(() => import('./components2/pages/SynchronizationPage'));
// const SettingsPage = lazy(() => import('./components2/pages/SettingsPage'));
// const NotificationsPage = lazy(() => import('./components2/pages/NotificationsPage'));
// const DevToolsPage = lazy(() => import('./components2/pages/DevToolsPage'));
// const WritingSessionPage = lazy(() => import('./components2/pages/WritingSessionPage'));

const IRPLayout = ({ mode }: { mode: LayoutMode }) => {
  return (
    <InitialRoutingProvider>
      <MainLayout mode={mode} />
    </InitialRoutingProvider>
  );
};

const AppRoutes = () => (
  <Routes>
    <Route path={START_ROUTE} element={<IRPLayout mode="notebooks" />}>
      <Route path={START_ROUTE} Component={CollectionPage} />
    </Route>
    <Route path={'/'} element={<IRPLayout mode="browser" />}>
      <Route path={INIT_ROUTE} Component={CollectionPage} />
      <Route path={COLLECTION_ROUTE} Component={CollectionPage} />
      <Route path={VERSION_ROUTE} Component={DocumentVersionPage} />
      <Route path={SYNCHRONIZATION_ROUTE} Component={SynchronizationPage} />
      <Route path={SETTINGS_ROUTE} Component={SettingsPage} />
      <Route path={NOTIFICATIONS_ROUTE} Component={NotificationsPage} />
      <Route path={DEV_TOOLS_ROUTE} Component={DevToolsPage} />
      <Route path={WRITING_SESSION_ROUTE} Component={WritingSessionPage} />
    </Route>
  </Routes>
);

export default AppRoutes;
