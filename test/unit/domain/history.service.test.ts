/* eslint-disable vitest/no-conditional-expect */
import { DEFAULT_NOTEBOOK_ID, ROOT_COLLECTION } from '@/constants';
import { spaceArchive } from '@/core/db/store';
import { CollectionItem } from '@/domain/collection/collection';
import collectionService from '@/domain/collection/collection.service';
import { minimizeContentForStorage } from '@/domain/collection/compress-file-content';
import { historyService } from '@/domain/history/history.service';
import { LocalChangeType } from '@/domain/synchronization/local-changes';
import localChangesService from '@/domain/synchronization/local-changes.service';
import { userPrefs } from '@/domain/user-preferences/user-preferences.service';
import {
  createConflict,
  fakeTimersDelay,
  GET_HISTORIZABLE_UPDATE_FIELDS,
  GET_NON_HISTORIZABLE_UPDATE_FIELDS,
  getNewContent,
  getNewParsedContent,
  getNewValue,
  setupTasksSheduleAndHistory,
  teardownTasksScheduleAndHistory
} from '@@/_setup/test.utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getLocalSpaceDataForDerivedStateMatrix } from './derived-state.matrix';

const idleTime = 50;

const newContent = (text: string) => JSON.parse(getNewContent(text));

describe('collection history service', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setupTasksSheduleAndHistory();
    userPrefs.set('historyIdleTime', idleTime);
  });
  afterEach(() => {
    teardownTasksScheduleAndHistory();
    vi.useRealTimers();
    userPrefs.set('historyIdleTime', null);
    userPrefs.set('maxHistoryPerDoc', null);
  });

  describe(`operations on a document`, () => {
    GET_HISTORIZABLE_UPDATE_FIELDS('document').forEach(
      ({ field, valueType }) => {
        it(`should add a document version on ${field} change`, () => {
          const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
          expect(historyService.getVersions(docId)).toHaveLength(1);
          vi.advanceTimersByTime(100);

          const docUpdatedTime = Date.now();
          const newValue = getNewValue(valueType);
          collectionService.setItemField(docId, field, newValue);
          const rowBefore = collectionService.getItem(docId);
          vi.advanceTimersByTime(150);
          const versions = historyService.getVersionIds(docId);
          expect(versions).toHaveLength(2);
          const version0 = historyService.getVersion(versions[0])!;

          expect(version0.createdAt).toBe(docUpdatedTime + idleTime);
          expect(version0.snapshotJson.updatedAt).toBe(docUpdatedTime);
          expect(version0.itemId).toBe(docId);
          const versionData = version0.snapshotJson;
          expect(versionData).toEqual({
            parentId: rowBefore.parentId,
            parentId_meta: rowBefore.parentId_meta,
            title: rowBefore.title,
            title_meta: rowBefore.title_meta,
            content_meta: rowBefore.content_meta,
            tags: rowBefore.tags,
            tags_meta: rowBefore.tags_meta,
            settings: rowBefore.settings,
            settings_meta: rowBefore.settings_meta,
            order: rowBefore.order,
            order_meta: rowBefore.order_meta,
            createdAt: rowBefore.createdAt,
            updatedAt: rowBefore.updatedAt
          });
          if (field !== 'content') {
            expect(versionData[field]).toBe(newValue);
            expect(spaceArchive.getRowCount('history_content')).toBe(1);
          } else {
            expect(version0.content).toBe(
              minimizeContentForStorage(JSON.parse(newValue as string))
            );
            expect(spaceArchive.getRowCount('history_content')).toBe(2);
          }
        });
      }
    );

    GET_NON_HISTORIZABLE_UPDATE_FIELDS('document').forEach(
      ({ field, valueType }) => {
        it(`should not add a document version on ${field} change`, () => {
          const fol1 = collectionService.addFolder(DEFAULT_NOTEBOOK_ID);
          const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
          expect(historyService.getVersions(docId)).toHaveLength(1);
          vi.advanceTimersByTime(100);

          const newValue = getNewValue(valueType, fol1);
          collectionService.setItemField(docId, field, newValue);
          vi.advanceTimersByTime(100);
          expect(historyService.getVersions(docId)).toHaveLength(1);
        });
      }
    );

    it(`should debounce changes`, () => {
      const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      expect(historyService.getVersions(docId)).toHaveLength(1);
      vi.advanceTimersByTime(100);

      collectionService.setItemLexicalContent(docId, newContent('new 1'));
      collectionService.setItemLexicalContent(docId, newContent('new 2'));
      collectionService.setItemLexicalContent(docId, newContent('new 3'));

      vi.advanceTimersByTime(100);
      const versions = historyService.getVersions(docId);
      expect(versions).toHaveLength(2);
    });

    it(`should debounce changes 2`, () => {
      const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      expect(historyService.getVersions(docId)).toHaveLength(1);
      vi.advanceTimersByTime(100);

      userPrefs.set('historyIdleTime', 30);
      collectionService.setItemLexicalContent(docId, newContent('new 1'));
      vi.advanceTimersByTime(10);

      collectionService.setItemLexicalContent(docId, newContent('new 2'));
      vi.advanceTimersByTime(10);

      collectionService.setItemLexicalContent(docId, newContent('new 3'));
      vi.advanceTimersByTime(10);
      // no new version triggered yet
      expect(historyService.getVersions(docId)).toHaveLength(1);

      vi.advanceTimersByTime(10);
      expect(historyService.getVersions(docId)).toHaveLength(1);
      vi.advanceTimersByTime(20);
      expect(historyService.getVersions(docId)).toHaveLength(2);
    });

    it(`should flush a new version on continuous writing after > maxInterval`, () => {
      userPrefs.set('historyIdleTime', 30);
      userPrefs.set('historyMaxInterval', 100);
      const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      expect(historyService.getVersions(docId)).toHaveLength(1);
      vi.advanceTimersByTime(10);

      for (let i = 0; i < 9; i++) {
        collectionService.setItemLexicalContent(docId, newContent(`new ${i}`));
        vi.advanceTimersByTime(10);
      }
      // no new version triggered yet
      expect(historyService.getVersions(docId)).toHaveLength(1);

      collectionService.setItemLexicalContent(docId, newContent('new 10'));
      vi.advanceTimersByTime(10); // we've reached max interval (100) at this point

      // version triggered due to max interval
      expect(historyService.getVersions(docId)).toHaveLength(2);

      // start of new session
      collectionService.setItemLexicalContent(docId, newContent('new 11'));
      expect(historyService.getVersions(docId)).toHaveLength(2);
    });

    it(`should not flush a new version on first time after > maxInterval`, () => {
      const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      expect(historyService.getVersions(docId)).toHaveLength(1);
      vi.advanceTimersByTime(100);
      userPrefs.set('historyIdleTime', 30);
      userPrefs.set('historyMaxInterval', 100);

      collectionService.setItemLexicalContent(docId, newContent('new 1'));
      expect(historyService.getVersions(docId)).toHaveLength(1); // new version not flushed but pending
      vi.advanceTimersByTime(50);
      expect(historyService.getVersions(docId)).toHaveLength(2); // flushed
    });

    it(`should restore to a previous version`, () => {
      const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      expect(historyService.getVersions(docId)).toHaveLength(1);
      vi.advanceTimersByTime(100);
      const itemBefore = collectionService.getItem(docId) as CollectionItem;

      const newValue = getNewValue('string') as string;
      collectionService.setItemTitle(docId, newValue);
      collectionService.setItemLexicalContent(docId, newContent('new 1'));
      const newContentValue = collectionService.getDocumentContent(docId);
      vi.advanceTimersByTime(100);
      let versions = historyService.getVersionIds(docId);
      let version0 = historyService.getVersion(versions[0])!;
      let version1 = historyService.getVersion(versions[1])!;
      expect(versions).toHaveLength(2);
      expect(version0.snapshotJson.title).toBe(newValue);
      expect(version1.snapshotJson.title).toBe(itemBefore.title);
      expect(version0.content).toBe(
        minimizeContentForStorage(JSON.parse(newContentValue))
      );
      localChangesService.clear();

      historyService.restoreDocumentVersion(docId, version1.id!);
      const restoredItem = collectionService.getItem(docId) as CollectionItem;
      expect(restoredItem).toEqual({ ...itemBefore, updatedAt: Date.now() });

      versions = historyService.getVersionIds(docId);
      version0 = historyService.getVersion(versions[0])!;
      version1 = historyService.getVersion(versions[1])!;
      expect(versions).toHaveLength(3);
      expect(version0.snapshotJson.title).toBe(itemBefore.title);
      expect(version1.snapshotJson.title).toBe(newValue);
      expect(historyService.getVersion(versions[2])!.snapshotJson.title).toBe(
        itemBefore.title
      );

      const lc = localChangesService.getLocalChanges();
      expect(lc).toHaveLength(2);
      expect(lc[0].change).toBe(LocalChangeType.update);
      expect(lc[0].itemId).toBe(docId);
      expect(lc[0].field).toBe('content');
      expect(lc[1].change).toBe(LocalChangeType.update);
      expect(lc[1].itemId).toBe(docId);
      expect(lc[1].field).toBe('title');
    });

    it(`should version unsaved changes when restoring to a previous version`, () => {
      const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      expect(historyService.getVersions(docId)).toHaveLength(1);
      vi.advanceTimersByTime(100);
      const itemBefore = collectionService.getItem(docId) as CollectionItem;

      // new change, creates version 1
      collectionService.setItemLexicalContent(docId, newContent('test 1'));
      const newValue1 = collectionService.getDocumentContent(docId);
      vi.advanceTimersByTime(100);
      let versions = historyService.getVersionIds(docId);
      expect(versions).toHaveLength(2);
      let version0 = historyService.getVersion(versions[0])!;
      let version1 = historyService.getVersion(versions[1])!;
      expect(version0.content).toBe(
        minimizeContentForStorage(JSON.parse(newValue1))
      );
      expect(version1.content).toBe(
        minimizeContentForStorage(JSON.parse(itemBefore.content!))
      );

      // new change, not yet in version
      collectionService.setItemLexicalContent(docId, newContent('test 2'));
      const newValue2 = collectionService.getDocumentContent(docId);
      versions = historyService.getVersionIds(docId);
      expect(versions).toHaveLength(2);
      vi.advanceTimersByTime(10);

      historyService.restoreDocumentVersion(docId, version1.id!);
      const restoredItem = collectionService.getItem(docId) as CollectionItem;
      expect(restoredItem.title).toEqual(itemBefore.title);

      versions = historyService.getVersionIds(docId);
      version0 = historyService.getVersion(versions[0])!;
      version1 = historyService.getVersion(versions[1])!;
      const version2 = historyService.getVersion(versions[2])!;
      expect(versions).toHaveLength(4);
      expect(version0.content).toBe(
        minimizeContentForStorage(JSON.parse(itemBefore.content!))
      );
      expect(version0.snapshotJson.title).toBe(itemBefore.title);
      expect(version0.snapshotJson.updatedAt).toBe(itemBefore.updatedAt + 210);
      expect(version1.content).toBe(
        minimizeContentForStorage(JSON.parse(newValue2))
      );
      expect(version1.snapshotJson.updatedAt).toBe(itemBefore.updatedAt + 200);
      expect(version2.content).toBe(
        minimizeContentForStorage(JSON.parse(newValue1))
      );
      expect(version2.snapshotJson.updatedAt).toBe(itemBefore.updatedAt + 100);
      expect(
        historyService.getVersion(versions[3])!.snapshotJson.updatedAt
      ).toBe(itemBefore.updatedAt);
    });

    it(`should do nothing for a document order change`, () => {
      const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      expect(historyService.getVersions(docId)).toHaveLength(1);
      vi.advanceTimersByTime(100);

      collectionService.setItemField(docId, 'order', 7);
      vi.advanceTimersByTime(100);
      const versions = historyService.getVersions(docId);
      expect(versions).toHaveLength(1);
    });

    it(`should create a delete version on a hard delete`, () => {
      const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      expect(historyService.getVersions(docId)).toHaveLength(1);
      vi.advanceTimersByTime(100);
      collectionService.setItemLexicalContent(docId, newContent('test 1'));
      vi.advanceTimersByTime(100);

      collectionService.deleteItem(docId);
      const versions = historyService.getVersionIds(docId);
      expect(versions).toHaveLength(3);
      expect(historyService.getVersion(versions[0])!.op).toBe('deleted');
    });

    it(`should not create new version if change debounced but hard delete in between`, () => {
      const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      vi.advanceTimersByTime(100);
      collectionService.setItemTitle(docId, 'new title');
      vi.advanceTimersByTime(10);

      collectionService.deleteItem(docId);
      vi.advanceTimersByTime(100);
      const versions = historyService.getVersionIds(docId);
      const version0 = historyService.getVersion(versions[0])!;
      expect(versions).toHaveLength(2);
      expect(version0.op).toBe('deleted');
      expect(version0.snapshotJson.title).toBe('new title');
    });

    it(`should create a new version after a conflict resolution by update`, () => {
      const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      expect(historyService.getVersions(docId)).toHaveLength(1);
      vi.advanceTimersByTime(100);

      // create conflict
      const conflictId = createConflict(docId);

      expect(collectionService.isItemConflict(conflictId)).toBe(true);
      expect(historyService.getVersions(conflictId)).toHaveLength(0);
      vi.advanceTimersByTime(100);

      collectionService.setItemLexicalContent(
        conflictId,
        newContent('conflict resolution')
      );
      const newContentValue = collectionService.getDocumentContent(conflictId);
      vi.advanceTimersByTime(100);

      expect(collectionService.isItemConflict(conflictId)).toBe(false);

      expect(historyService.getVersions(docId)).toHaveLength(1);
      expect(historyService.getVersions(conflictId)).toHaveLength(1);
      expect(historyService.getLatestVersion(conflictId)!.op).toBe('snapshot');
      expect(historyService.getLatestVersion(conflictId)!.content).toBe(
        minimizeContentForStorage(JSON.parse(newContentValue))
      );
    });

    it(`should create a new version after a conflict resolution by delete`, () => {
      const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      expect(historyService.getVersions(docId)).toHaveLength(1);
      vi.advanceTimersByTime(100);

      const conflictId = createConflict(docId);
      expect(collectionService.isItemConflict(conflictId)).toBe(true);
      expect(historyService.getVersions(conflictId)).toHaveLength(0);
      vi.advanceTimersByTime(100);

      collectionService.deleteItem(conflictId); // resolve conflict
      vi.advanceTimersByTime(100);

      expect(collectionService.isItemConflict(conflictId)).toBe(false);

      expect(historyService.getVersions(docId)).toHaveLength(1);
      expect(historyService.getVersions(conflictId)).toHaveLength(0);
    });
  });

  it(`getLatestVersion method`, () => {
    const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
    const docVersions = historyService.getVersions(docId);
    const latestVersion = historyService.getLatestVersion(docId);
    expect(docVersions[0].id).toBe(latestVersion!.id);
  });

  describe(`gc versions`, () => {
    it(`should gc versions and content`, () => {
      userPrefs.set('maxHistoryPerDoc', 2);
      const doc1 = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc1, 'content', getNewValue('lex'));
      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc1, 'title', getNewValue('string'));
      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc1, 'content', getNewValue('lex'));
      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc1, 'title', getNewValue('string'));
      vi.advanceTimersByTime(fakeTimersDelay);
      expect(historyService.getVersions(doc1)).toHaveLength(3);
      expect(spaceArchive.getRowCount('history_content')).toBe(3);

      historyService.gc();
      expect(historyService.getVersions(doc1)).toHaveLength(2);
      expect(spaceArchive.getRowCount('history_content')).toBe(2);

      // one more title version - one content is removed
      // TODO test not relevant anymore since title doesn't create a new version
      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc1, 'title', getNewValue('string'));
      vi.advanceTimersByTime(fakeTimersDelay);

      historyService.gc();
      expect(historyService.getVersions(doc1)).toHaveLength(2);
      expect(spaceArchive.getRowCount('history_content')).toBe(2);
    });

    it(`should not gc if setting is negative or zero`, () => {
      userPrefs.set('maxHistoryPerDoc', 0);
      const doc1 = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc1, 'content', getNewValue('lex'));
      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc1, 'title', getNewValue('string'));
      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc1, 'content', getNewValue('lex'));
      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc1, 'title', getNewValue('string'));
      vi.advanceTimersByTime(fakeTimersDelay);
      expect(historyService.getVersions(doc1)).toHaveLength(3);
      expect(spaceArchive.getRowCount('history_content')).toBe(3);

      historyService.gc();
      expect(historyService.getVersions(doc1)).toHaveLength(3);
      expect(spaceArchive.getRowCount('history_content')).toBe(3);
    });
  });

  describe(`compact versions`, () => {
    it(`should compact history`, () => {
      const now = Date.now();
      const dayM3 = now - 3 * 86400000;
      const dayM2 = now - 2 * 86400000;
      const dayM1 = now - 1 * 86400000;
      // version d-3
      vi.setSystemTime(dayM3);
      const doc1 = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      const doc2 = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc1, 'content', getNewValue('lex'));
      collectionService.setItemField(doc2, 'content', getNewValue('lex'));
      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc1, 'content', getNewValue('lex'));
      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc1, 'content', getNewValue('lex'));
      collectionService.setItemField(doc2, 'content', getNewValue('lex'));
      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc2, 'content', getNewValue('lex'));
      vi.advanceTimersByTime(fakeTimersDelay);
      // version d-2
      vi.setSystemTime(dayM2);
      collectionService.setItemField(doc2, 'content', getNewValue('lex'));
      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc2, 'content', getNewValue('lex'));
      vi.advanceTimersByTime(fakeTimersDelay);
      // version d-1
      vi.setSystemTime(dayM1);
      collectionService.setItemField(doc1, 'content', getNewValue('lex'));
      collectionService.setItemField(doc2, 'content', getNewValue('lex'));
      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc2, 'content', getNewValue('lex'));
      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc1, 'content', getNewValue('lex'));
      collectionService.setItemField(doc2, 'content', getNewValue('lex'));
      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc2, 'content', getNewValue('lex'));
      vi.advanceTimersByTime(fakeTimersDelay);
      // version d
      vi.setSystemTime(now);
      collectionService.setItemField(doc1, 'content', getNewValue('lex'));
      collectionService.setItemField(doc2, 'content', getNewValue('lex'));
      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc1, 'content', getNewValue('lex'));
      collectionService.setItemField(doc2, 'content', getNewValue('lex'));
      vi.advanceTimersByTime(fakeTimersDelay);

      expect(historyService.getVersions(doc1)).toHaveLength(8);
      expect(historyService.getVersions(doc2)).toHaveLength(12);
      expect(spaceArchive.getRowCount('history_content')).toBe(20);

      historyService.compact();
      const doc1Versions = historyService.getVersions(doc1);
      expect(doc1Versions).toHaveLength(4);
      const doc2Versions = historyService.getVersions(doc2);
      expect(doc2Versions).toHaveLength(5);
      expect(spaceArchive.getRowCount('history_content')).toBe(9);
    });

    it(`should not compact today's history`, () => {
      const doc1 = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc1, 'content', getNewValue('lex'));
      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc1, 'content', getNewValue('lex'));
      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc1, 'content', getNewValue('lex'));
      vi.advanceTimersByTime(fakeTimersDelay);

      expect(historyService.getVersions(doc1)).toHaveLength(4);
      expect(spaceArchive.getRowCount('history_content')).toBe(4);

      historyService.compact();
      expect(historyService.getVersions(doc1)).toHaveLength(4);
      expect(spaceArchive.getRowCount('history_content')).toBe(4);
    });

    it(`should not compact last active day`, () => {
      const doc1 = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc1, 'content', getNewValue('lex'));
      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc1, 'content', getNewValue('lex'));
      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc1, 'content', getNewValue('lex'));
      vi.advanceTimersByTime(fakeTimersDelay);

      expect(historyService.getVersions(doc1)).toHaveLength(4);
      expect(spaceArchive.getRowCount('history_content')).toBe(4);

      historyService.compact();
      expect(historyService.getVersions(doc1)).toHaveLength(4);
      expect(spaceArchive.getRowCount('history_content')).toBe(4);

      vi.setSystemTime(Date.now() + 3 * 86400000);
      historyService.compact(); // last active day unchanged
      expect(historyService.getVersions(doc1)).toHaveLength(4);
      expect(spaceArchive.getRowCount('history_content')).toBe(4);

      vi.advanceTimersByTime(fakeTimersDelay);
      collectionService.setItemField(doc1, 'content', getNewValue('lex'));
      vi.advanceTimersByTime(fakeTimersDelay);
      historyService.compact(); // today's the last active day
      expect(historyService.getVersions(doc1)).toHaveLength(2);
      expect(spaceArchive.getRowCount('history_content')).toBe(2);
    });
  });

  test('should handle all derived states after restore document', () => {
    const init = Date.now();
    const fol1 = collectionService.addFolder(DEFAULT_NOTEBOOK_ID);
    vi.advanceTimersByTime(fakeTimersDelay);
    const docId = collectionService.addDocument(fol1);
    vi.advanceTimersByTime(fakeTimersDelay);
    collectionService.setItemLexicalContent(
      docId,
      getNewParsedContent('test 1')
    );
    vi.advanceTimersByTime(fakeTimersDelay);
    collectionService.setItemLexicalContent(
      docId,
      getNewParsedContent('test 2')
    );
    const beforeTs = Date.now();
    vi.advanceTimersByTime(fakeTimersDelay);
    const versions = historyService.getVersions(docId);
    expect(versions).toHaveLength(3);

    // STATE BEFORE

    const effectiveSettings = {
      sort: {
        by: 'createdAt',
        descending: false
      },
      statsEnabled: false
    };
    let projectedStates = getLocalSpaceDataForDerivedStateMatrix();
    expect(projectedStates[DEFAULT_NOTEBOOK_ID].lastActivityAt).toBe(beforeTs);
    expect(projectedStates[fol1]).toEqual({
      createdAt: init,
      updatedAt: init,
      lastActivityAt: beforeTs,
      fullPath: ['0', fol1],
      nearestNotebookId: '0',
      effectiveSettings,
      inheritedFrom: ROOT_COLLECTION
    });
    expect(projectedStates[docId]).toEqual({
      createdAt: init + fakeTimersDelay,
      updatedAt: beforeTs,
      lastActivityAt: beforeTs,
      fullPath: ['0', fol1, docId],
      nearestNotebookId: '0',
      effectiveSettings,
      inheritedFrom: ROOT_COLLECTION,
      previewText: 'test 2'
    });

    // RESTORE
    const afterTs = Date.now();
    historyService.restoreDocumentVersion(docId, versions[1].id);

    // STATE AFTER
    projectedStates = getLocalSpaceDataForDerivedStateMatrix();
    expect(projectedStates[DEFAULT_NOTEBOOK_ID].lastActivityAt).toBe(afterTs);
    expect(projectedStates[fol1]).toEqual({
      createdAt: init,
      updatedAt: init,
      lastActivityAt: afterTs,
      fullPath: ['0', fol1],
      nearestNotebookId: '0',
      effectiveSettings,
      inheritedFrom: ROOT_COLLECTION
    });
    expect(projectedStates[docId]).toEqual({
      createdAt: init + fakeTimersDelay,
      updatedAt: afterTs,
      lastActivityAt: afterTs,
      fullPath: ['0', fol1, docId],
      nearestNotebookId: '0',
      effectiveSettings,
      inheritedFrom: ROOT_COLLECTION,
      previewText: 'test 1'
    });
  });
});
