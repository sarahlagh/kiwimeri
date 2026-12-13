import {
  COLLECTION_ROUTE,
  DEV_TOOLS_ROUTE,
  INIT_ROUTE,
  NOTIFICATIONS_ROUTE,
  SETTINGS_ROUTE,
  SYNCHRONIZATION_ROUTE,
  WRITING_SESSION_ROUTE
} from '@/app/routes';
import { Route, Routes } from 'react-router';
import CollectionPage from './components2/pages/CollectionPage';
import DevToolsPage from './components2/pages/DevToolsPage';
import NotificationsPage from './components2/pages/NotificationsPage';
import SettingsPage from './components2/pages/SettingsPage';
import SynchronizationPage from './components2/pages/SynchronizationPage';
import WritingSessionPage from './components2/pages/WritingSessionPage';

// const CollectionListPage = lazy(() => import('./pages/CollectionListPage'));
// const DocumentEditorPage = lazy(() => import('./pages/DocumentEditorPage'));
// const VersionedItemPage = lazy(() => import('./pages/VersionedItemPage'));
// const SynchronizationPage1 = lazy(() => import('./pages/SynchronizationPage'));
// const SettingsPage1 = lazy(() => import('./pages/SettingsPage'));
// const NotificationsPage1 = lazy(() => import('./pages/NotificationsPage'));
// const DevToolsPage1 = lazy(() => import('./pages/DevToolsPage'));
// const WritingSessionPage1 = lazy(() => import('./pages/WritingSessionPage'));

// const AppRouterOutlet1 = () => (
//   <Routes>
//     <Route path={INIT_ROUTE} Component={CollectionListPage} />
//     <Route path={FOLDER_ROUTE} Component={CollectionListPage} />
//     <Route path={DOCUMENT_ROUTE} Component={DocumentEditorPage} />
//     <Route path={VERSION_ROUTE} Component={VersionedItemPage} />
//     <Route path={SYNCHRONIZATION_ROUTE} Component={SynchronizationPage1} />
//     <Route path={SETTINGS_ROUTE} Component={SettingsPage1} />
//     <Route path={NOTIFICATIONS_ROUTE} Component={NotificationsPage1} />
//     <Route path={DEV_TOOLS_ROUTE} Component={DevToolsPage1} />
//     <Route path={WRITING_SESSION_ROUTE} Component={WritingSessionPage1} />
//   </Routes>
// );

const AppRouterOutlet = () => (
  <Routes>
    <Route path={INIT_ROUTE} Component={CollectionPage} />
    <Route path={COLLECTION_ROUTE} Component={CollectionPage} />
    <Route path={SYNCHRONIZATION_ROUTE} Component={SynchronizationPage} />
    <Route path={SETTINGS_ROUTE} Component={SettingsPage} />
    <Route path={NOTIFICATIONS_ROUTE} Component={NotificationsPage} />
    <Route path={DEV_TOOLS_ROUTE} Component={DevToolsPage} />
    <Route path={WRITING_SESSION_ROUTE} Component={WritingSessionPage} />
  </Routes>
);

export default AppRouterOutlet;
