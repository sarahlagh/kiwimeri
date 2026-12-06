import { ROOT_COLLECTION } from '@/constants';
import { space, spaceDocContent } from '@/core/db/store';
import { SpaceDocContentTables, SpaceTables } from '@/core/db/store-constants';
import { setMetaField, TableOf } from '@/core/db/types';
import { getSortedRowIds } from '@/shared/misc/sort-filter/sort-utils';
import { Id, Ids } from 'tinybase/with-schemas';
import {
  userPreferenceDefinitions,
  UserPreferenceRow
} from '../user-preferences/user-preferences';
import {
  CollectionItemRow,
  CollectionItemType,
  CollectionItemTypeValues,
  isDocument
} from './collection';
import {
  CollectionItemSettings,
  CollectionItemSort,
  EffectiveSettings,
  SpaceSettings
} from './collection-settings';
import { settingsService } from './collection-settings.service';
import { ProjectedItemStateRow } from './derived-item-state';
import { DocAnnotationRow } from './document-annotations';

const C = SpaceTables.Collection;
const A = SpaceTables.Annotations;
const CC = SpaceDocContentTables.CollectionContent;
const CV = SpaceTables.CollectionItemView;
const ResumeState = SpaceTables.ResumeState;
const P = SpaceTables.ProjectedState;
const AV = SpaceTables.AnnotationView;
const AC = SpaceDocContentTables.AnnotationContent;
const UP = SpaceTables.UserPreference;

export type CollectionTable = TableOf<Partial<CollectionItemRow>>;
export type AnnotationTable = TableOf<Partial<DocAnnotationRow>>;
export type ProjectionTable = TableOf<Partial<ProjectedItemStateRow>>;
export type UserPrefTable = TableOf<Partial<UserPreferenceRow>>;

/** __ prefix indicates the method doesn't create a transaction and must be called inside one
 *   $ prefix indicates the method is an individual action on space
 */
export class ProjectionEngine {
  private spaceDefaultSettings: SpaceSettings;
  private index?: Map<string, Set<string>>;
  private annotIndex?: Map<string, Set<string>>;
  constructor(
    private _nextCollection = space.getTable(C) as CollectionTable,
    private _nextAnnotation = space.getTable(A) as AnnotationTable,
    private _nextUserPrefs = space.getTable(UP) as UserPrefTable,
    private _nextProjection = space.getTable(P) as ProjectionTable
  ) {
    this.spaceDefaultSettings = this.getProjectedSpaceDefaultSettings();
  }

  public getProjectedSpaceDefaultSettings(): EffectiveSettings {
    const by =
      this._nextUserPrefs['defaultSortBy']?.value?._v ||
      userPreferenceDefinitions['defaultSortBy'].default;
    const descending =
      this._nextUserPrefs['defaultSortDesc']?.value?._v ||
      userPreferenceDefinitions['defaultSortDesc'].default;

    const sort = { by, descending } as EffectiveSettings['sort'];

    const statsEnabled = (this._nextUserPrefs['statsEnabled']?.value?._v ||
      userPreferenceDefinitions['statsEnabled'].default) as boolean;

    return { sort, statsEnabled };
  }

  public $setCollectionCell(
    rowId: Id,
    key: keyof CollectionItemRow,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    value: any
  ) {
    if (value !== null) {
      this._nextCollection[rowId][key] = value;
      space.setCell(C, rowId, key, value);
    } else {
      delete this._nextCollection[rowId][key];
      space.delCell(C, rowId, key);
    }
  }

  public $setCollectionRow(rowId: Id, row: CollectionItemRow) {
    this._nextCollection[rowId] = row;
    space.setRow(C, rowId, row);
  }

  public $getCollectionRow(rowId: Id) {
    return this._nextCollection[rowId];
  }

  public $getProjectedRow(rowId: Id) {
    return this._nextProjection[rowId];
  }

  public $hasAncetryPath(rowId: Id) {
    return this._nextProjection[rowId]?.fullPath !== undefined;
  }

  public $setAncestryPathAndEffectiveSettings(rowId: Id) {
    const { fullPath, nearestNotebookId, effectiveSettings } =
      this.computeProjection(rowId, this._nextCollection);
    if (!this._nextProjection[rowId]) this._nextProjection[rowId] = {};
    this._nextProjection[rowId].fullPath = fullPath;
    this._nextProjection[rowId].nearestNotebookId = nearestNotebookId;
    this._nextProjection[rowId].effectiveSettings = effectiveSettings;

    space.setPartialRow(P, rowId, {
      fullPath,
      nearestNotebookId,
      effectiveSettings
    });

    return { fullPath, nearestNotebookId, effectiveSettings };
  }

  public $rebuildDescendants() {
    this.index = this.buildChildrenIndex(this._nextCollection);
  }

  public $getDescendants(rowId: Id) {
    if (!this.index) this.$rebuildDescendants();
    return this.index!.get(rowId);
  }

  public __deleteCollectionItem(rowId: Id) {
    this.__cleanupDeletedItem(rowId);
    space.delRow(C, rowId);
  }

  public __cleanupDeletedItem(rowId: Id) {
    delete this._nextCollection[rowId];
    delete this._nextProjection[rowId];
    space.delRow(P, rowId);
    space.delRow(ResumeState, rowId);
    space.delRow(CV, rowId);
    spaceDocContent.delRow(CC, rowId);
  }

  public __deleteAnnot(rowId: Id) {
    delete this._nextAnnotation[rowId];
    space.delRow(A, rowId);
    this.__cleanupDeletedAnnot(rowId);
  }

  public __cleanupDeletedAnnot(rowId: Id) {
    space.delRow(AV, rowId);
    spaceDocContent.delRow(AC, rowId);
  }

  public __backfillProjectedStates(rowIds?: Ids) {
    if (!rowIds) rowIds = Object.keys(this._nextCollection);
    // TODO can optimize by sorting by depth
    // computing top levels first, then taking parent's fullPath + rowId in descendants
    rowIds.forEach(rowId => {
      const oldSort = this._nextProjection[rowId]?.effectiveSettings?.sort;
      this.$setAncestryPathAndEffectiveSettings(rowId);
      this.__recalcSiblingsOrder(rowId, oldSort);
    });
  }

  public __updateAllActivityAtBulk() {
    this.$rebuildDescendants();
    this.annotIndex = this.buildChildrenIndex(this._nextAnnotation);
    const rowIds = Object.keys(this._nextCollection);
    rowIds.sort((id1, id2) => {
      const depth1 = this._nextProjection[id1].fullPath?.length || 0;
      const depth2 = this._nextProjection[id2].fullPath?.length || 0;
      return depth2 - depth1;
    });
    rowIds.forEach(rowId => {
      const row = this._nextCollection[rowId];
      let lastActivityAt: number;
      if (isDocument(row.type)) {
        this.__recalcDocumentLastActivityAt(rowId, this.annotIndex);
      } else {
        const descendants = this.index!.get(rowId) || [];
        lastActivityAt = Math.max(
          ...descendants
            .values()
            .map(
              cId =>
                this._nextProjection[cId].lastActivityAt ||
                this._nextCollection[cId].updatedAt ||
                0
            ),
          row.updatedAt || 0
        );
        this._nextProjection[rowId].lastActivityAt = lastActivityAt;
        space.setCell(P, rowId, 'lastActivityAt', lastActivityAt);
      }
    });
  }

  // TODO optimize
  public __propagateProjectionChangesToSelfAndChildren(id: string) {
    // if has children, update their breadcrumbs too
    Object.keys(this._nextProjection).forEach(rowId => {
      // if (rowId === id) return;
      const state = this._nextProjection[rowId];
      if (state.fullPath?.includes(id)) {
        // is a child
        this.$setAncestryPathAndEffectiveSettings(rowId);
      }
    });
  }

  public __updateAncestryLastActivityAt(updatedAt: number, parentId: string) {
    // fullPath includes item itself
    if (parentId === ROOT_COLLECTION) return;
    const fullPath = this._nextProjection[parentId].fullPath;
    if (!fullPath) throw new Error('undefined ancestry: ' + parentId);
    const reversed = fullPath.toReversed();
    for (let i = 0; i < reversed.length; i++) {
      const current = this._nextProjection[reversed[i]].lastActivityAt || 0;
      if (current >= updatedAt) return;
      this._nextProjection[reversed[i]].lastActivityAt = updatedAt;
      space.setCell(P, reversed[i], 'lastActivityAt', updatedAt);
    }
  }

  public __recalcAncestryLastActivityAt(ids: string | string[]) {
    this.index = this.buildChildrenIndex(this._nextCollection);
    const allIds = Array.isArray(ids) ? ids : [ids];
    allIds.forEach(id => {
      if (id === ROOT_COLLECTION) return;
      const fullPath = this._nextProjection[id]?.fullPath?.toReversed();
      if (!fullPath) throw Error('undefined ancestry: ' + id);
      for (const parentId of fullPath) {
        const descendants = this.index!.get(parentId) || [];
        const lastActivityAt = Math.max(
          ...descendants
            .values()
            .map(
              cId =>
                this._nextProjection[cId].lastActivityAt ||
                this._nextCollection[cId].updatedAt ||
                0
            ),
          this._nextCollection[parentId].updatedAt || 0
        );
        this._nextProjection[parentId].lastActivityAt = lastActivityAt;
        space.setCell(P, parentId, 'lastActivityAt', lastActivityAt);
      }
    });
  }

  public __recalcDocumentLastActivityAt(
    rowId: string,
    annotIndex?: Map<string, Set<string>>
  ) {
    if (!annotIndex) annotIndex = this.buildChildrenIndex(this._nextAnnotation);
    const annots = annotIndex.get(rowId) || [];
    const row = this._nextCollection[rowId];
    this._nextProjection[rowId].lastActivityAt = Math.max(
      ...annots.values().map(aId => this._nextAnnotation![aId].updatedAt || 0),
      row.updatedAt || 0
    );
    space.setCell(
      P,
      rowId,
      'lastActivityAt',
      this._nextProjection[rowId].lastActivityAt
    );
  }

  public _setItemInitialOrder(rowId: string, row: CollectionItemRow) {
    const parentSort = settingsService.getItemEffectiveSettings(
      row.parentId
    ).sort;
    if (parentSort.by === 'order') {
      const length = this.$getDescendants(row.parentId)?.size || 0;
      this.$setCollectionCell(rowId, 'order', length * 1000);
      this.$setCollectionCell(rowId, 'order_meta', setMetaField(row.updatedAt));
    }
  }

  public __recalcSiblingsOrder(parentId: string, oldSort?: CollectionItemSort) {
    const parentSort =
      parentId === ROOT_COLLECTION
        ? this.spaceDefaultSettings.sort
        : this._nextProjection[parentId].effectiveSettings?.sort;
    if (parentSort?.by !== 'order') return;
    const siblings = this.$getDescendants(parentId);
    if (!siblings || siblings.size === 0) return;
    const now = Date.now();
    const sorts = [parentSort];
    if (oldSort) sorts.push(oldSort);
    getSortedRowIds(
      siblings,
      [this._nextCollection, this._nextProjection],
      ...sorts
    ).forEach((rowId, idx) => {
      const newOrder = (idx + 1) * 1000;
      if (this.$getCollectionRow(rowId).order !== newOrder) {
        this.$setCollectionCell(rowId, 'order', (idx + 1) * 1000);
        this.$setCollectionCell(rowId, 'order_meta', setMetaField(now));
      }
    });
  }

  private buildChildrenIndex(
    nextCollection: CollectionTable | AnnotationTable
  ) {
    const index = new Map<Id, Set<Id>>();
    Object.keys(nextCollection).forEach(rowId => {
      const parentId = nextCollection[rowId].parentId || '';
      if (!index.has(parentId)) index.set(parentId, new Set());
      index.get(parentId)?.add(rowId);
    });
    return index;
  }

  private computeProjection(rowId: string, nextCollection: CollectionTable) {
    let fullPath: string[] = [];
    let nearestNotebookId: string | undefined = undefined;
    let parentId = rowId;
    while (parentId !== ROOT_COLLECTION) {
      if (!nextCollection[parentId]) {
        break;
      }
      fullPath = [parentId, ...fullPath];
      const parentType = nextCollection[parentId]
        .type as CollectionItemTypeValues;
      if (parentType === CollectionItemType.notebook && !nearestNotebookId) {
        nearestNotebookId = parentId;
      }
      const parentParent =
        (nextCollection[parentId].parentId as string) || ROOT_COLLECTION;
      if (fullPath.includes(parentParent) && parentId !== ROOT_COLLECTION) {
        throw new Error('circular parent reference: ' + rowId);
      }
      parentId = parentParent;
    }
    if (!nearestNotebookId) {
      throw new Error("couln't find nearestNotebookId: " + rowId);
    }

    let effectiveSettings: CollectionItemSettings = this.spaceDefaultSettings;
    fullPath.forEach(parentId => {
      const localSettings = nextCollection[parentId].settings;
      if (localSettings) {
        effectiveSettings = { ...effectiveSettings, ...localSettings };
      }
    });

    return { fullPath, nearestNotebookId, effectiveSettings };
  }
}
