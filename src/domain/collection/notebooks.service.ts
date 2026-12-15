import { DEFAULT_NOTEBOOK_ID, ROOT_COLLECTION, tt } from '@/constants';
import { space } from '@/core/db/store';
import { SpaceTables } from '@/core/db/store-constants';
import { setMetaField } from '@/core/db/types';
import { CollectionItemType } from '@/domain/collection/collection';
import collectionService from '@/domain/collection/collection.service';
import { Notebook, NotebookSort } from '@/domain/collection/notebooks';
import { resumeService } from '@/domain/collection/resume-state.service';
import { getUniqueId, Id } from 'tinybase/with-schemas';
import { settingsService } from './collection-settings.service';
import fetchItemsQuery from './queries/fetchItemsQuery';

const C = SpaceTables.Collection;
const P = SpaceTables.ProjectedState;

class NotebooksService {
  public initNotebooks() {
    const firstNotebook = this.getOneNotebook();
    if (!firstNotebook) {
      console.log('[storage] no local notebooks detected, creating default');
      this.addDefaultNotebook();
      this.setCurrentNotebook(DEFAULT_NOTEBOOK_ID);
    }
    if (!resumeService.hasRootLastFolder()) {
      const notebookId = firstNotebook?.id || DEFAULT_NOTEBOOK_ID;
      resumeService.setRootLastFolder(notebookId);
    }
  }

  private getOneNotebook() {
    const notebooks = this.getNotebooks();
    return notebooks.length > 0 ? notebooks[0] : null;
  }

  private addDefaultNotebook() {
    const { item } = this.getNewNotebookObj(
      ROOT_COLLECTION,
      tt('defaultNotebookName')
    );
    const settings = settingsService.getSpaceDefaultSettings();
    const id = DEFAULT_NOTEBOOK_ID;
    space.transaction(() => {
      space.setRow(P, id, {
        fullPath: [id],
        nearestNotebookId: id,
        lastActivityAt: item.updatedAt,
        effectiveSettings: settings
      });
      space.setRow(C, id, item);
    });
  }

  public addNotebook(title: string, parent: string = ROOT_COLLECTION) {
    const { item, id } = this.getNewNotebookObj(parent, title);
    collectionService.saveItem(item, id);
    return id;
  }

  public getNewNotebookObj(_parentId: string, title?: string) {
    const now = Date.now();
    const id = getUniqueId();
    const parentId = _parentId ? _parentId : ROOT_COLLECTION;
    const item: Notebook = {
      title: title || '',
      title_meta: setMetaField(now, title || ''),
      parentId,
      parentId_meta: setMetaField(now, parentId),
      createdAt: now,
      updatedAt: now,
      type: CollectionItemType.notebook
    };
    return {
      item,
      id
    };
  }

  public deleteNotebook(parentId: string): void {
    collectionService.deleteItem(parentId);
  }

  public setCurrentNotebook(notebookId: string) {
    space.setValue('currentNotebook', notebookId);
  }

  public getCurrentNotebook() {
    return space.getValue('currentNotebook') || DEFAULT_NOTEBOOK_ID;
  }

  public setNotebookTitle(id: string, title: string) {
    collectionService.setItemTitle(id, title);
  }

  public getNotebooks(parentId?: string, sort?: NotebookSort) {
    if (!sort) {
      sort = { by: 'createdAt', descending: false };
    }
    return fetchItemsQuery.getResults(
      {
        parentId: parentId || ROOT_COLLECTION,
        restrictType: CollectionItemType.notebook
      },
      sort.by,
      sort.descending
    );
  }

  public getNearestNotebookId(itemId: Id) {
    return space.getCell(P, itemId, 'nearestNotebookId');
  }
}

const notebooksService = new NotebooksService();
export default notebooksService;
