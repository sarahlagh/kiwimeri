/* eslint-disable @typescript-eslint/no-explicit-any */
import { Id } from 'tinybase';
import { AnyObject } from 'tinybase/with-schemas';
import { MetaField } from '../types';
import { NoSchemaStore } from './migrate';

enum _SpaceTables {
  Collection = 'collection',
  History = 'history',
  HistoryContent = 'history_content',
  ResumeState = 'collection_resume_state',
  Stats = 'stats',
  Annotations = 'document_annotation',
  UserPreference = 'user_preference',
  DerivedContent = 'derived_content',
  DerivedState = 'derived_item_state',
  RemoteConfig = 'remote',
  ReplicaState = 'replica_state',
  LocalChanges = 'local_change',
  ProjectedState = 'collection_projected_state',
  CollectionItemView = 'collection_item_view',
  AnnotationView = 'document_annotation_view',
  // previous tables
  DerivedPreview = 'derived_preview'
}

enum _SpaceDocContentTables {
  CollectionContent = 'collection_content',
  AnnotationContent = 'document_annotation_content'
}

const C = _SpaceTables.Collection;
const A = _SpaceTables.Annotations;
const H = _SpaceTables.History;
const HC = _SpaceTables.HistoryContent;
const S = _SpaceTables.Stats;
const UP = _SpaceTables.UserPreference;
const D = _SpaceTables.DerivedContent;
const CS = _SpaceTables.DerivedState;
const RC = _SpaceTables.RemoteConfig;
const RPS = _SpaceTables.ReplicaState;
const LC = _SpaceTables.LocalChanges;
const RS = _SpaceTables.ResumeState;
const CC = _SpaceDocContentTables.CollectionContent;
const AC = _SpaceDocContentTables.AnnotationContent;
const P = _SpaceTables.ProjectedState;
const CV = _SpaceTables.CollectionItemView;
const AV = _SpaceTables.AnnotationView;
// previous tables
const DerivedContent = _SpaceTables.DerivedContent;
const DerivedPreview = _SpaceTables.DerivedPreview;
const DerivedState = _SpaceTables.DerivedState;

export default function Migration(
  _store: NoSchemaStore,
  _space: NoSchemaStore,
  _spaceDocContent: NoSchemaStore,
  _spaceArchive: NoSchemaStore
) {
  // 0.4.2
  metaFieldsBecomeObjects(_space);
  displayOptsBecomeSettings(_space);
  tagsBecomeArray(_space);
  snapshotJsonBecomeObjectsAndUpdate(_space);
  contentStatsBecomeObjects(_space);
  someValuesGoToUserPrefs(_space);
  documentResumeStateToCollectionResumeState(_space);
  storeValuesGoToSpace(_store, _space);
  addDerivedContent(_store, _space);
  addDerivedState(_store, _space);
  localChangesGoToSpace(_store, _space);
  remotesGoToSpace(_store, _space);
  remoteStatesMergeIntoOne(_space);
  collectionFieldsRename(_space);
  dropHashFieldFromVersions(_space);
  previewBecomesPlainText(_space);
  notesItemIdBecomesParentId(_space);
  // 0.4.3
  addPreviewFieldFromPlainText(_space);
  historyContentGoesToOtherSpace(_space, _spaceArchive);
  derivedContentGoesToArchive(_space, _spaceArchive);
  // 0.4.4
  lastOpenedAtGoesToResumeState(_space);
  historyGoesToSpaceArchive(_space, _spaceArchive);
  derivedContentGoesToDocContent(_spaceArchive, _spaceDocContent);
  // 0.4.5
  contentFieldsGoToOtherSpace(_space, _spaceDocContent);
  derivedStateBecomesProjectedState(_space);
  splitDerivedPreviewInTwoViews(_space);
  lastOpenedAtGoesToView(_space);
  // 0.4.6
  stopMinimizingContent(_spaceDocContent);
  // 0.5.0
  backfillLastActivityAtAndEffectiveSettings(_space);
  fixUserPrefDefaultSort(_space);
}

function metaFieldsBecomeObjects(_space: NoSchemaStore) {
  _metaFieldsBecomeObjects(_space, C);
  _metaFieldsBecomeObjects(_space, A);
}

function _metaFieldsBecomeObjects(_space: NoSchemaStore, tableId: string) {
  _space.getRowIds(tableId).forEach(rowId => {
    const cellIds = _space.getCellIds(tableId, rowId);
    for (const cellId of cellIds) {
      if (cellId.endsWith('_meta')) {
        const metaField = _space.getCell(tableId, rowId, cellId);
        if (metaField && typeof metaField === 'string') {
          const oldMetaField = JSON.parse(metaField.toString()) as {
            u: number;
          };
          _space.setCell(tableId, rowId, cellId, {
            _u: oldMetaField.u
          } as MetaField);
        }
      }
    }
  });
}

function _transformOldDisplayOpts(type: string, display_opts_str: string) {
  const old_display_opts = JSON.parse(display_opts_str);
  if (type === 'n') {
    if (old_display_opts.documentSort !== undefined) {
      delete old_display_opts.documentSort;
    }
    if (old_display_opts.lastBrowserMode !== undefined) {
      old_display_opts.browserMode = old_display_opts.lastBrowserMode;
      delete old_display_opts.lastBrowserMode;
    }
  }
  if (type === 'f') {
    if (old_display_opts.documentSort !== undefined) {
      delete old_display_opts.documentSort;
    }
    if (old_display_opts.statsEnabled !== undefined) {
      delete old_display_opts.statsEnabled;
    }
  } else if (type === 'd') {
    if (old_display_opts.sort !== undefined) {
      delete old_display_opts.sort;
    }
    if (old_display_opts.statsEnabled !== undefined) {
      delete old_display_opts.statsEnabled;
    }
  }
  return old_display_opts;
}

function displayOptsBecomeSettings(_space: NoSchemaStore) {
  const tableId = C;
  const oldCellId = 'display_opts';
  _space.getRowIds(tableId).forEach(rowId => {
    const display_opts_str = _space.getCell(tableId, rowId, oldCellId);
    const type = _space.getCell(tableId, rowId, 'type');
    if (display_opts_str && typeof display_opts_str === 'string') {
      const transformed_display_opts = _transformOldDisplayOpts(
        type as string,
        display_opts_str
      );
      _space.setCell(tableId, rowId, 'settings', transformed_display_opts);
      const oldMeta = _space.getCell(tableId, rowId, 'display_opts_meta');
      if (oldMeta) _space.setCell(tableId, rowId, 'settings_meta', oldMeta);
    }
  });
}

function tagsBecomeArray(_space: NoSchemaStore) {
  _space.getRowIds(C).forEach(rowId => {
    const tags = _space.getCell(C, rowId, 'tags');
    if (tags !== undefined && typeof tags === 'string') {
      if (tags.length === 0) {
        _space.delCell(C, rowId, 'tags_meta');
      } else {
        _space.setCell(C, rowId, 'tags', tags.split(','));
      }
    }
  });
}

function historyMetaFieldsToObjects(snapshotJson: any) {
  Object.keys(snapshotJson).forEach(cellId => {
    if (cellId.endsWith('_meta')) {
      const metaField = snapshotJson[cellId];
      if (metaField && typeof metaField === 'string') {
        const oldMetaField = JSON.parse(metaField.toString()) as {
          u: number;
        };
        snapshotJson[cellId] = {
          _u: oldMetaField.u
        } as MetaField;
      }
    }
  });
}

function historyDisplayOptsToSettings(type: string, snapshotJson: any) {
  if (
    snapshotJson['display_opts'] !== undefined &&
    typeof snapshotJson['display_opts'] === 'string'
  ) {
    const transformed_display_opts = _transformOldDisplayOpts(
      type as string,
      snapshotJson['display_opts']
    );
    snapshotJson['settings'] = transformed_display_opts;
    delete snapshotJson['display_opts'];
  }
}

function historyTagsToArray(snapshotJson: any) {
  const tags = snapshotJson['tags'];
  if (tags !== undefined && typeof tags === 'string') {
    if (tags.length === 0) {
      delete snapshotJson['tags'];
      delete snapshotJson['tags_meta'];
    } else {
      snapshotJson['tags'] = tags.split(',');
    }
  }
}

function snapshotJsonBecomeObjectsAndUpdate(_space: NoSchemaStore) {
  _space.getRowIds(H).forEach(rowId => {
    const itemId = _space.getCell(H, rowId, 'itemId');
    if (itemId === undefined) return; // should delete instead
    const type = _space.getCell(C, itemId as string, 'type');
    if (type === undefined) return; // should delete instead
    const snapshotJson = _space.getCell(H, rowId, 'snapshotJson');
    if (snapshotJson && typeof snapshotJson === 'string') {
      const newJson = JSON.parse(snapshotJson);
      historyMetaFieldsToObjects(newJson);
      historyDisplayOptsToSettings(type as string, newJson);
      historyTagsToArray(newJson);
      delete newJson['deleted'];
      delete newJson['deleted_meta'];
      _space.setCell(H, rowId, 'snapshotJson', newJson);
    }
  });
}

function contentStatsBecomeObjects(_space: NoSchemaStore) {
  _space.getRowIds(S).forEach(rowId => {
    const cell = _space.getCell(S, rowId, 'contentStatsJson');
    if (cell && typeof cell === 'string') {
      _space.setCell(S, rowId, 'contentStatsJson', JSON.parse(cell));
    }
  });
}

function valueToUserPref(
  _space: NoSchemaStore,
  valueKey: string,
  updatedAt: number
) {
  if (_space.hasValue(valueKey)) {
    _space.setRow(UP, valueKey, {
      value: { _v: _space.getValue(valueKey) },
      updatedAt: updatedAt
    });
  }
}

function someValuesGoToUserPrefs(_space: NoSchemaStore) {
  let valuesLastUpdatedAt = Date.now();
  if (_space.hasValue('schemaVersion')) {
    _space.setValue('appVersion', _space.getValue('schemaVersion')!);
  }
  if (_space.hasValue('valuesLastUpdatedAt')) {
    valuesLastUpdatedAt = _space.getValue('valuesLastUpdatedAt') as number;
  }
  valueToUserPref(_space, 'defaultSortBy', valuesLastUpdatedAt);
  valueToUserPref(_space, 'defaultSortDesc', valuesLastUpdatedAt);
  valueToUserPref(_space, 'historyIdleTime', valuesLastUpdatedAt);
  valueToUserPref(_space, 'historyMaxInterval', valuesLastUpdatedAt);
  valueToUserPref(_space, 'maxHistoryPerDoc', valuesLastUpdatedAt);
  valueToUserPref(_space, 'statsEnabled', valuesLastUpdatedAt);
}

function renameTable(
  _space: NoSchemaStore,
  oldTable: string,
  newTable: string
) {
  if (!_space.hasTable(oldTable)) {
    return;
  }
  _space.getRowIds(oldTable).forEach(rowId => {
    const row = _space.getRow(oldTable, rowId);
    _space.setRow(newTable, rowId, row);
  });
}

function documentResumeStateToCollectionResumeState(_space: NoSchemaStore) {
  renameTable(_space, 'document_resume_state', 'collection_resume_state');
}

function _migrateValue(
  _store: NoSchemaStore,
  _space: NoSchemaStore,
  valueKey: string
) {
  const value = _store.getValue(valueKey);
  if (value !== undefined) _space.setValue(valueKey, value);
}

function storeValuesGoToSpace(_store: NoSchemaStore, _space: NoSchemaStore) {
  _migrateValue(_store, _space, 'globalZoom');
  _migrateValue(_store, _space, 'exportIncludeMetadata');
  _migrateValue(_store, _space, 'theme');
  _migrateValue(_store, _space, 'maxLogHistory');
  _migrateValue(_store, _space, 'internalProxy');
  _migrateValue(_store, _space, 'defaultTimedDuration');
  _migrateValue(_store, _space, 'defaultTimedMode');
  _migrateValue(_store, _space, 'rememberLastRoute');
  _migrateValue(_store, _space, 'resumeLastSelection');
}

function addDerivedContent(_store: NoSchemaStore, _space: NoSchemaStore) {
  _space.getRowIds(C).forEach(rowId => {
    const existing = _space.getCell(D, `c-${rowId}`, 'plainText');
    if (existing) return;
    const preview = _store.getCell('search', rowId, 'contentPreview');
    _space.setRow(D, `c-${rowId}`, {
      plainText: preview
    });
  });
  _space.getRowIds(A).forEach(rowId => {
    const existing = _space.getCell(D, `a-${rowId}`, 'plainText');
    if (existing) return;
    const content = _space.getCell(A, rowId, 'content') as string;
    const plainText = _space.getCell(A, rowId, 'plainText') as string;
    if (content) {
      _space.setRow(D, `a-${rowId}`, {
        plainText
      });
    }
  });
}

function addDerivedState(_store: NoSchemaStore, _space: NoSchemaStore) {
  _space.getRowIds(C).forEach(rowId => {
    const breadcrumb = _store.getCell('search', rowId, 'breadcrumb') as string;
    if (!breadcrumb || _space.hasRow(CS, rowId)) return;
    const path = breadcrumb.split(','); // assumes no nested notebooks yet
    _space.setPartialRow(CS, rowId, {
      fullPath: path,
      shortPath: path
    });
  });
}

function _migrateTableToSpace(
  _store: NoSchemaStore,
  _space: NoSchemaStore,
  oldTable: string,
  newTable: string,
  transform?: (row: any, rowId: string) => any
) {
  if (!_store.hasTable(oldTable)) {
    return;
  }
  _store.getRowIds(oldTable).forEach(rowId => {
    let row = _store.getRow(oldTable, rowId);
    if (transform) row = transform(row, rowId);
    _space.setRow(newTable, rowId, row);
  });
}

function localChangesGoToSpace(_store: NoSchemaStore, _space: NoSchemaStore) {
  _migrateTableToSpace(_store, _space, 'localChanges', 'local_change');
}

function remotesGoToSpace(_store: NoSchemaStore, _space: NoSchemaStore) {
  // first remoteState
  _migrateTableToSpace(_store, _space, 'remoteState', RPS, row => {
    const info = row.info;
    if (typeof info === 'string') {
      row.info = JSON.parse(info);
    }
    return row;
  });

  // then remotes
  _migrateTableToSpace(_store, _space, 'remotes', RC, (row, rowId) => {
    const config = row.config;
    if (typeof config === 'string') {
      row.config = JSON.parse(config);
    }
    const type = row.type;
    row.driver = type;
    if (row.state !== rowId) {
      // migrate states (if didn't have the same id has their remote, correct that)
      const stateRow = _space.getRow(RPS, row.state);
      _space.setRow(RPS, `${rowId}-collection`, stateRow);
      _space.delRow(RPS, row.state);
      row.state = rowId;
    }
    return row;
  });
}

function remoteStatesMergeIntoOne(_space: NoSchemaStore) {
  const rowIds = _space.getRowIds(RPS);
  const nonStatsToMigrate = rowIds.filter(rowId =>
    rowId.endsWith('-collection')
  );
  const statsToMigrate = rowIds.filter(rowId => rowId.endsWith('-stats'));

  // first migrate collection states
  nonStatsToMigrate.forEach(rowId => {
    const targetId = rowId.replace('-collection', '');
    const connected = _space.getCell(RPS, rowId, 'connected') as boolean;
    const lastRemoteChange = _space.getCell(
      RPS,
      rowId,
      'lastRemoteChange'
    ) as number;
    const lastPulled = _space.getCell(RPS, rowId, 'lastPulled') as number;
    const info = _space.getCell(RPS, rowId, 'info') as any;
    const aInfo = !Array.isArray(info) ? [info] : info;

    _space.setPartialRow(RPS, targetId, {
      connected,
      collectionInfo: {
        lastRemoteChange,
        lastPulled,
        driverInfo: aInfo
      }
    });

    _space.delRow(RPS, rowId);
  });

  // then merge stats
  statsToMigrate.forEach(rowId => {
    const targetId = rowId.replace('-stats', '');

    const lastRemoteChange = _space.getCell(
      RPS,
      rowId,
      'lastRemoteChange'
    ) as number;
    const lastPulled = _space.getCell(RPS, rowId, 'lastPulled') as number;
    const info = _space.getCell(RPS, rowId, 'info') as any;
    const arrayInfo = !Array.isArray(info) ? [info] : info;

    _space.setCell(RPS, targetId, 'statsInfo', {
      lastRemoteChange,
      lastPulled,
      driverInfo: arrayInfo
    });

    _space.delRow(RPS, rowId);
  });
}

function _renameField(
  _space: NoSchemaStore,
  tableId: Id,
  rowId: Id,
  oldField: string,
  newField: string
) {
  if (_space.hasCell(tableId, rowId, oldField)) {
    const value = _space.getCell(C, rowId, oldField)!;
    _space.setCell(C, rowId, newField, value);
  }
}

function _renameHistoryField(
  snapshotJson: any,
  oldField: string,
  newField: string
) {
  if (snapshotJson[oldField]) {
    snapshotJson[newField] = snapshotJson[oldField];
    delete snapshotJson[oldField];
  }
}

function collectionFieldsRename(_space: NoSchemaStore) {
  _space.transaction(() => {
    // collection table
    _space.getRowIds(C).forEach(rowId => {
      _renameField(_space, C, rowId, 'parent', 'parentId');
      _renameField(_space, C, rowId, 'parent_meta', 'parentId_meta');
      _renameField(_space, C, rowId, 'conflict', 'conflictId');
      _renameField(_space, C, rowId, 'created', 'createdAt');
      _renameField(_space, C, rowId, 'updated', 'updatedAt');
      // sort values in notebook / folder settings
      const settings = _space.getCell(C, rowId, 'settings') as any;
      if (settings?.sort) {
        if (settings.sort.by === 'created') {
          settings.sort.by = 'createdAt';
        } else if (settings.sort.by === 'updated') {
          settings.sort.by = 'updatedAt';
        }
        _space.setCell(C, rowId, 'settings', settings);
      }
    });
    // history table
    _space.getRowIds(H).forEach(rowId => {
      const snapshotJson = _space.getCell(H, rowId, 'snapshotJson') as any;
      if (snapshotJson) {
        _renameHistoryField(snapshotJson, 'parent', 'parentId');
        _renameHistoryField(snapshotJson, 'parent_meta', 'parentId_meta');
        _renameHistoryField(snapshotJson, 'conflict', 'conflictId');
        _renameHistoryField(snapshotJson, 'created', 'createdAt');
        _renameHistoryField(snapshotJson, 'updated', 'updatedAt');
        _space.setCell(H, rowId, 'snapshotJson', snapshotJson);
      }
    });
    // local changes
    _space.getRowIds(LC).forEach(rowId => {
      if (_space.getCell(LC, rowId, 'parent') === 'created') {
        _space.setCell(LC, rowId, 'parentId', 'createdAt');
      }
    });
  });
}

function dropHashFieldFromVersions(_space: NoSchemaStore) {
  // hash column dropped, but becomes the new rowId
  _space.transaction(() => {
    // first update contentId in history
    _space.getRowIds(H).forEach(rowId => {
      const contentId = _space.getCell(H, rowId, 'contentId') as string;
      const hash = _space.getCell(HC, contentId, 'hash') as number;
      if (hash !== undefined) {
        _space.setCell(H, rowId, 'contentId', `${hash}`);
      }
    });
    // then update the content row id
    _space.getRowIds(HC).forEach(rowId => {
      const row = _space.getRow(HC, rowId);
      if (row.hash !== undefined) {
        const newId = `${row.hash as number}`;
        _space.setRow(HC, newId, row);
        _space.delRow(HC, rowId);
      }
    });
  });
}

function previewBecomesPlainText(_space: NoSchemaStore) {
  _space.getRowIds(HC).forEach(rowId => {
    if (_space.hasCell(HC, rowId, 'preview')) {
      const plainText = _space.getCell(HC, rowId, 'preview') as string;
      _space.setCell(HC, rowId, 'plainText', plainText);
    }
  });
}

function notesItemIdBecomesParentId(_space: NoSchemaStore) {
  _space.getRowIds(A).forEach(rowId => {
    if (_space.hasCell(A, rowId, 'itemId')) {
      const itemId = _space.getCell(A, rowId, 'itemId') as string;
      _space.setCell(A, rowId, 'parentId', itemId);
    }
  });
}

function addPreviewFieldFromPlainText(_space: NoSchemaStore) {
  _space.getRowIds(DerivedContent).forEach(rowId => {
    if (!_space.hasCell(DerivedContent, rowId, 'plainText')) return;
    const plainText = _space.getCell(
      DerivedContent,
      rowId,
      'plainText'
    ) as string;
    _space.setCell(
      DerivedPreview,
      rowId,
      'previewText',
      plainText.substring(0, 200)
    );
  });
}

function _migrateTable(
  _oldStore: NoSchemaStore,
  _newStore: NoSchemaStore,
  oldTable: string,
  newTable: string,
  transform?: (row: any, rowId: string) => any
) {
  if (!_oldStore.hasTable(oldTable)) {
    return;
  }
  _oldStore.getRowIds(oldTable).forEach(rowId => {
    let row = _oldStore.getRow(oldTable, rowId);
    if (transform) row = transform(row, rowId);
    _newStore.setRow(newTable, rowId, row);
  });
}

function historyContentGoesToOtherSpace(
  _space: NoSchemaStore,
  _spaceArchive: NoSchemaStore
) {
  _migrateTable(_space, _spaceArchive, HC, HC);
}

function derivedContentGoesToArchive(
  _space: NoSchemaStore,
  _spaceArchive: NoSchemaStore
) {
  _migrateTable(_space, _spaceArchive, DerivedContent, DerivedContent);
}

function lastOpenedAtGoesToResumeState(_space: NoSchemaStore) {
  _space.getRowIds(S).forEach(rowId => {
    if (_space.hasCell(S, rowId, 'lastOpenedAt')) {
      const lastOpenedAt = _space.getCell(S, rowId, 'lastOpenedAt') as number;
      const itemId = _space.getCell(S, rowId, 'itemId') as string;
      _space.setCell(RS, itemId, 'lastOpenedAt', lastOpenedAt);
      _space.delRow(S, rowId);
    }
  });
}

function historyGoesToSpaceArchive(
  _space: NoSchemaStore,
  _spaceArchive: NoSchemaStore
) {
  _migrateTable(_space, _spaceArchive, H, H);
}

function derivedContentGoesToDocContent(
  _spaceArchive: NoSchemaStore,
  _spaceDocContent: NoSchemaStore
) {
  _spaceArchive.getRowIds(DerivedContent).forEach(rowId => {
    const [on] = rowId.split('-');
    const itemId = rowId.substring(2) as string;
    const plainText = _spaceArchive.getCell(
      DerivedContent,
      rowId,
      'plainText'
    ) as string;
    if (on === 'c') {
      _spaceDocContent.setCell(CC, itemId, 'plainText', plainText);
    } else if (on === 'a') {
      _spaceDocContent.setCell(AC, itemId, 'plainText', plainText);
    }
  });
}

function _contentGoesToOtherSpace(
  _space: NoSchemaStore,
  _spaceDocContent: NoSchemaStore,
  oldTableId: string,
  newTableId: string
) {
  _space.getRowIds(oldTableId).forEach(rowId => {
    const content = _space.getCell(oldTableId, rowId, 'content');
    if (content) {
      _spaceDocContent.setCell(newTableId, rowId, 'content', content);
    }
    const contentMeta = _space.getCell(oldTableId, rowId, 'content_meta');
    if (contentMeta) {
      _spaceDocContent.setCell(newTableId, rowId, 'content_meta', contentMeta);
    }
  });
}

function contentFieldsGoToOtherSpace(
  _space: NoSchemaStore,
  _spaceDocContent: NoSchemaStore
) {
  _contentGoesToOtherSpace(_space, _spaceDocContent, C, CC);
  _contentGoesToOtherSpace(_space, _spaceDocContent, A, AC);
}

function derivedStateBecomesProjectedState(_space: NoSchemaStore) {
  renameTable(_space, DerivedState, P);
}

function splitDerivedPreviewInTwoViews(_space: NoSchemaStore) {
  if (!_space.hasTable(DerivedPreview)) {
    return;
  }
  _space.getRowIds(DerivedPreview).forEach(rowId => {
    const row = _space.getRow(DerivedPreview, rowId);
    const [on] = rowId.split('-');
    const itemId = rowId.substring(2);
    if (on === 'c') {
      _space.setRow(CV, itemId, row);
    } else if (on === 'a') {
      _space.setRow(AV, itemId, row);
    }
  });
  // rank goes to view too
  _space.getRowIds(P).forEach(rowId => {
    const row = _space.getRow(P, rowId);
    const updatedAtRank = row.updatedAtRank;
    const lastOpenedAtRank = row.lastOpenedAtRank;
    if (updatedAtRank !== undefined) {
      _space.setCell(CV, rowId, 'updatedAtRank', updatedAtRank);
    }
    if (lastOpenedAtRank !== undefined) {
      _space.setCell(CV, rowId, 'lastOpenedAtRank', lastOpenedAtRank);
    }
  });
}

function lastOpenedAtGoesToView(_space: NoSchemaStore) {
  _space.getRowIds(RS).forEach(rowId => {
    const lastOpenedAt = _space.getCell(RS, rowId, 'lastOpenedAt');
    if (lastOpenedAt !== undefined) {
      _space.setCell(CV, rowId, 'lastOpenedAt', lastOpenedAt);
    }
  });
}

const INITIAL_CONTENT_START = '{"root":{';

const unminimizeKeys = (
  obj: any,
  keys: Map<string, string>,
  keywords: Map<string, string>,
  excludeKeys: string[] = []
) => {
  const m = {} as any;
  if (obj === undefined || obj === null) return obj;
  if (typeof obj === 'string') return obj;
  if (typeof obj === 'number') return obj;
  if (typeof obj === 'boolean') return obj;
  Object.keys(obj).forEach(k => {
    const newKey = keys.has(k) ? keys.get(k)! : k;
    if (typeof obj[k] === 'string') {
      if (!excludeKeys.some(ek => ek === newKey)) {
        m[newKey] = keywords.has(obj[k]) ? keywords.get(obj[k]) : obj[k];
      } else {
        m[newKey] = obj[k];
      }
    } else if (typeof obj[k] === 'number') {
      m[newKey] = obj[k];
    } else if (typeof obj[k] === 'boolean') {
      m[newKey] = obj[k];
    } else if (Array.isArray(obj[k])) {
      m[newKey] = obj[k].map(o =>
        unminimizeKeys(o, keys, keywords, excludeKeys)
      );
    } else {
      m[newKey] = unminimizeKeys(obj[k], keys, keywords, excludeKeys);
    }
  });
  return m;
};

const keys = [
  ['children', 'c'],
  ['detail', 'd'],
  ['direction', 'di'],
  ['format', 'f'],
  ['indent', 'i'],
  ['listType', 'l'],
  ['mode', 'm'],
  ['root', 'r'],
  ['start', 'st'],
  ['style', 's'],
  ['tag', 'ta'],
  ['text', 't'],
  ['textFormat', 'tf'],
  ['textStyle', 'ts'],
  ['type', 'ty'],
  ['value', 'va'],
  ['version', 'v']
];
const keysMap = new Map();
const keysMapReverse = new Map();
keys.forEach(([v1, v2]) => {
  keysMap.set(v1, v2);
  keysMapReverse.set(v2, v1);
});

const keywords = [
  ['bullet', 'b'],
  ['center', 'c'],
  ['heading', 'h'],
  ['horizontalrule', 'hr'],
  ['justify', 'j'],
  ['left', 'le'],
  ['linebreak', 'l'],
  ['list', 'ls'],
  ['listitem', 'li'],
  ['ltr', 'lt'],
  ['normal', 'n'],
  ['number', 'nu'],
  ['paragraph', 'p'],
  ['quote', 'q'],
  ['right', 'ri'],
  ['root', 'r'],
  ['text', 't']
];
const keywordsMap = new Map();
const keywordsMapReverse = new Map();
keywords.forEach(([v1, v2]) => {
  keywordsMap.set(v1, v2);
  keywordsMapReverse.set(v2, v1);
});

const unminimizeContentFromStorage = (json: string) => {
  return JSON.stringify(
    unminimizeKeys(JSON.parse(json), keysMapReverse, keywordsMapReverse, [
      'text'
    ])
  );
};

function _stopMinimizingContent(
  _spaceDocContent: NoSchemaStore,
  tableId: string
) {
  _spaceDocContent.getRowIds(tableId).forEach(rowId => {
    const content = _spaceDocContent.getCell(
      tableId,
      rowId,
      'content'
    ) as string;
    if (content.startsWith(INITIAL_CONTENT_START)) return;
    const full = unminimizeContentFromStorage(content);
    _spaceDocContent.setCell(tableId, rowId, 'content', full);
  });
}
function stopMinimizingContent(_spaceDocContent: NoSchemaStore) {
  _stopMinimizingContent(_spaceDocContent, CC);
  _stopMinimizingContent(_spaceDocContent, AC);
}

function _getProjectedSpaceDefaultSettings(_space: NoSchemaStore) {
  const nextUserPrefs = _space.getTable(UP) as any;
  const by = nextUserPrefs['defaultSortBy']?.value?._v || 'createdAt';
  const descending = nextUserPrefs['defaultSortDesc']?.value?._v || false;
  const sort = { by, descending };
  const statsEnabled = nextUserPrefs['statsEnabled']?.value?._v || false;
  return { sort, statsEnabled };
}

function backfillLastActivityAtAndEffectiveSettings(_space: NoSchemaStore) {
  const collection = _space.getTable(C);
  const projected = _space.getTable(P);
  const defaultSettings = _getProjectedSpaceDefaultSettings(_space);

  _space.getRowIds(P).forEach(rowId => {
    if (!collection[rowId]) {
      _space.delRow(P, rowId);
      return;
    }
    // backfill lastActivityAt
    if (
      collection[rowId].updatedAt &&
      projected[rowId].lastActivityAt === undefined
    ) {
      _space.setCell(P, rowId, 'lastActivityAt', collection[rowId].updatedAt);
    }

    // update sort values
    if (collection[rowId].settings) {
      const settings = collection[rowId].settings as {
        sort?: { by: string; descending: boolean };
      };
      if (settings.sort?.by === 'updatedAt') {
        settings.sort!.by = 'lastActivityAt';
        _space.setCell(C, rowId, 'settings', settings);
      }
    }

    // set nearestNotebookId
    if (
      projected[rowId].shortPath &&
      projected[rowId].nearestNotebookId === undefined
    ) {
      _space.setCell(
        P,
        rowId,
        'nearestNotebookId',
        (projected[rowId].shortPath as string[])[0]
      );
    }

    if (projected[rowId].effectiveSettings === undefined) {
      let effectiveSettings: AnyObject = defaultSettings;
      (projected[rowId].fullPath as string[])?.forEach((parentId: string) => {
        const localSettings = collection[parentId].settings;
        if (localSettings) {
          effectiveSettings = {
            ...effectiveSettings,
            ...(localSettings as AnyObject)
          };
        }
      });
      _space.setCell(P, rowId, 'effectiveSettings', effectiveSettings);
    }
  });
}

function fixUserPrefDefaultSort(_space: NoSchemaStore) {
  // update defaultSortBy - KO since 001-refacto-migration!
  const defaultSortBy = _space.getCell(UP, 'defaultSortBy', 'value') as {
    _v: string;
  };
  if (defaultSortBy?._v === 'updated' || defaultSortBy?._v === 'updatedAt') {
    _space.setCell(UP, 'defaultSortBy', 'value', { _v: 'lastActivityAt' });
  }
  if (defaultSortBy?._v === 'created') {
    _space.setCell(UP, 'defaultSortBy', 'value', { _v: 'createdAt' });
  }
}
