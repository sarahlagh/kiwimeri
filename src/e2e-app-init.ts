import collectionService from './domain/collection/collection.service';
import notebooksService from './domain/collection/notebooks.service';
import { resumeService } from './domain/collection/resume-state.service';
import { deviceSettings } from './domain/device-settings/device-settings.service';
import { E2EFixtureActions } from './e2e-actions';

/* load e2e data from playwright */
if (import.meta.env.DEV) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fixture = (window as any).__E2E_FIXTURE__;
  if (fixture?.actions) {
    console.debug('__E2E_FIXTURE__', fixture);
    const actions: E2EFixtureActions[] = fixture.actions;
    for (const action of actions) {
      switch (action.code) {
        case 'add-notebook':
          {
            const { item } = notebooksService.getNewNotebookObj(
              action.data.parentId
            );
            collectionService.saveItem(item, action.data.id);
          }
          break;
        case 'add-folder':
          {
            const { item } = collectionService.getNewFolderObj(
              action.data.parentId
            );
            collectionService.saveItem(item, action.data.id);
          }
          break;
        case 'add-document':
          {
            const { item } = collectionService.getNewDocumentObj(
              action.data.parentId
            );
            collectionService.saveItem(item, action.data.id);
          }
          break;
        case 'set-root-last-folder':
          {
            resumeService.setRootLastFolder(action.data.id);
          }
          break;
        case 'set-root-last-document':
          {
            resumeService.setRootLastDocument(action.data.id);
          }
          break;
        case 'set-device-setting':
          {
            deviceSettings.set(action.data.key, action.data.value);
          }
          break;
      }
    }
  }
}
