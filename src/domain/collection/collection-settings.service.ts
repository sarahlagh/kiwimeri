import { space } from '@/core/db/store';
import { SpaceTables } from '@/core/db/store-constants';
import { setMetaField } from '@/core/db/types';
import collectionService from '@/domain/collection/collection.service';
import notebooksService from '@/domain/collection/notebooks.service';
import { Id } from 'tinybase/with-schemas';
import { userPrefs } from '../user-preferences/user-preferences.service';
import { CollectionItemRow } from './collection';
import {
  CollectionItemSettings,
  CollectionItemSortType,
  DocumentSettings,
  EffectiveSettings,
  FolderSettings,
  NotebookSettings,
  SpaceSettings
} from './collection-settings';
import { ProjectionEngine } from './projection-engine';

const C = SpaceTables.Collection;
const P = SpaceTables.ProjectedState;

class CollectionSettingsService {
  public getSpaceDefaultSort(): Required<NotebookSettings>['sort'] {
    const by = userPrefs.get('defaultSortBy') as CollectionItemSortType;
    const descending = userPrefs.get('defaultSortDesc');
    return {
      by,
      descending
    };
  }

  public getSpaceDefaultSettings(): SpaceSettings {
    return new ProjectionEngine().getProjectedSpaceDefaultSettings();
  }

  public setSpaceDefaultSort(sort: Required<NotebookSettings>['sort']) {
    if (sort.by === 'order') sort.descending = false;
    space.transaction(() => {
      userPrefs.set('defaultSortBy', sort.by);
      userPrefs.set('defaultSortDesc', sort.descending);
    });
  }

  public setSpaceDefaultStatsEnabled(statsEnabled: boolean | null) {
    userPrefs.set('statsEnabled', statsEnabled);
  }

  public getNotebookDefaultSort(
    notebookId?: Id
  ): Required<NotebookSettings>['sort'] {
    if (!notebookId) {
      notebookId = notebooksService.getCurrentNotebook();
    }
    return (
      this.getItemEffectiveSettings(notebookId)?.sort ||
      this.getSpaceDefaultSort()
    );
  }

  public getNotebookDefaultStatsEnabled(
    notebookId?: Id
  ): Required<NotebookSettings>['statsEnabled'] {
    if (!notebookId) {
      notebookId = notebooksService.getCurrentNotebook();
    }
    return this.getItemEffectiveSettings(notebookId).statsEnabled;
  }

  private mergeCellValue<K extends keyof CollectionItemSettings>(
    rowId: string,
    key: K,
    valToMerge: CollectionItemSettings[K],
    callback?: (cellValue: CollectionItemSettings) => void
  ) {
    if (!callback) {
      callback = cellValue =>
        collectionService.setItemSettings(rowId, cellValue);
    }
    let cellValue: CollectionItemSettings | undefined = space.getCell(
      C,
      rowId,
      'settings'
    );
    if (!cellValue) {
      cellValue = {} as CollectionItemSettings;
    }
    cellValue[key] = valToMerge;
    callback(cellValue);
  }

  public setNotebookDefaultSort(notebook: Id, sort: NotebookSettings['sort']) {
    this.mergeCellValue(notebook, 'sort', sort, cv =>
      this.setNotebookSettings(notebook, cv)
    );
  }

  public setNotebookDefaultBrowserMode(
    notebook: Id,
    browserMode: NotebookSettings['browserMode']
  ) {
    this.mergeCellValue(notebook, 'browserMode', browserMode, cv =>
      this.setNotebookSettings(notebook, cv)
    );
  }

  public setNotebookSettings(rowId: Id, settings: NotebookSettings) {
    if (settings.sort?.by === 'order') settings.sort.descending = false;
    collectionService.setItemSettings(rowId, settings);
  }

  public setFolderSort(folderId: Id, sort: FolderSettings['sort']) {
    this.mergeCellValue(folderId, 'sort', sort, cv =>
      this.setFolderSettings(folderId, cv)
    );
  }

  public setFolderSettings(rowId: Id, settings: FolderSettings) {
    if (settings.sort?.by === 'order') settings.sort.descending = false;
    collectionService.setItemSettings(rowId, settings);
  }

  public setDocumentSort(
    rowId: Id,
    documentSort: DocumentSettings['documentSort']
  ) {
    if (documentSort?.by === 'order') documentSort.descending = false;
    this.mergeCellValue(rowId, 'documentSort', documentSort, cv =>
      collectionService.setItemSettings(rowId, cv)
    );
  }

  public setDocumentSettings(rowId: Id, settings: DocumentSettings) {
    if (settings.documentSort?.by === 'order')
      settings.documentSort.descending = false;
    collectionService.setItemSettings(rowId, settings);
  }

  public getItemEffectiveSettings(rowId: Id): EffectiveSettings {
    return (
      (space.getCell(P, rowId, 'effectiveSettings') as EffectiveSettings) ||
      this.getSpaceDefaultSettings()
    );
  }

  public getNotebookLocalSettings(rowId: Id): NotebookSettings | undefined {
    return space.getCell(C, rowId, 'settings') as NotebookSettings;
  }

  public getFolderLocalSettings(rowId: Id): FolderSettings | undefined {
    return space.getCell(C, rowId, 'settings') as FolderSettings;
  }

  public deleteFolderSettings(rowId: Id) {
    collectionService.setItemSettings(rowId, null);
  }

  public getDocumentLocalSettings(rowId: Id): DocumentSettings | undefined {
    return space.getCell(C, rowId, 'settings') as DocumentSettings;
  }

  private getSortedRowIds(parentId: Id) {
    const sort = this.getItemEffectiveSettings(parentId).sort;
    if (sort.by === 'lastActivityAt') {
      return space.getSortedRowIds(P, sort.by, sort.descending);
    }
    return space.getSortedRowIds(C, sort.by, sort.descending);
  }

  public recalcOrderOnChildren(parentId: Id) {
    const collection = space.getTable(C);
    const rowIds = this.getSortedRowIds(parentId);
    let order = 0;
    space.transaction(() => {
      // check, the descending stuff, get the impression it's reverse at times? it is
      rowIds.forEach(rowId => {
        if (collection[rowId].parentId === parentId) {
          // TODO doesn't preserve old sort though? unless... from listener i get old sort value so if was order, rowIds are sorted by order anyway
          // yeah but if order => created at => title => order then doesn't work
          collectionService.setItemField(rowId, 'order', order++);
        }
      });
    });
  }

  public _setItemInitialOrder(
    rowId: Id,
    row: CollectionItemRow,
    projectionEngine: ProjectionEngine
  ) {
    const parentSort = this.getItemEffectiveSettings(row.parentId).sort;
    if (parentSort.by === 'order') {
      const length = projectionEngine.$getDescendants(row.parentId)?.size || 0;
      projectionEngine.$setCollectionCell(rowId, 'order', length * 1000);
      projectionEngine.$setCollectionCell(
        rowId,
        'order_meta',
        setMetaField(row.updatedAt)
      );
    }
  }
}
export const settingsService = new CollectionSettingsService();
