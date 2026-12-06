import { DEFAULT_NOTEBOOK_ID, ROOT_COLLECTION } from '@/constants';
import { space, spaceDocContent } from '@/core/db/store';
import { SpaceTables } from '@/core/db/store-constants';
import { setMetaField } from '@/core/db/types';
import { EffectiveSettings } from '@/domain/collection/collection-settings';
import collectionService from '@/domain/collection/collection.service';
import { annotsService } from '@/domain/collection/doc-annotations.service';
import notebooksService from '@/domain/collection/notebooks.service';
import { ProjectionEngine } from '@/domain/collection/projection-engine';
import { historyService } from '@/domain/history/history.service';
import { storageService } from '@/domain/space-merging/storage.service';
import localChangesService from '@/domain/synchronization/local-changes.service';
import { CollectionSynchronizer } from '@/domain/synchronization/synchronizers/collection-synchronizer';
import { UserPreferenceKey } from '@/domain/user-preferences/user-preferences';
import { userPrefs } from '@/domain/user-preferences/user-preferences.service';
import { InMemDriver } from '@@/_setup/inmem.driver';
import {
  oneDocument,
  oneFolder,
  setupTasksSheduleAndHistory,
  teardownTasksScheduleAndHistory
} from '@@/_setup/test.utils';
import { describe, expect, it } from 'vitest';
import {
  baseData,
  derivedStatesScenarios,
  getLocalSpaceDataForDerivedStateMatrix,
  initData
} from './derived-state.matrix';

const shortContentPreview = 'This is a short content';
const shortContent = JSON.parse(
  `{"root":{"children":[{"children":[{"detail":0,"format":0,"mode":"normal","style":"","text":"${shortContentPreview}","type":"text","version":1}],"direction":"ltr","format":"","indent":0,"type":"paragraph","version":1,"textFormat":0,"textStyle":""}],"direction":"ltr","format":"","indent":0,"type":"root","version":1}}`
);

const shortContentPreviewUpdated = 'Updated content';
const shortContentUpdated = JSON.parse(
  `{"root":{"children":[{"children":[{"detail":0,"format":0,"mode":"normal","style":"","text":"${shortContentPreviewUpdated}","type":"text","version":1}],"direction":"ltr","format":"","indent":0,"type":"paragraph","version":1,"textFormat":0,"textStyle":""}],"direction":"ltr","format":"","indent":0,"type":"root","version":1}}`
);

const createTestData = () => {
  // F1 > FF1 > FFF1 > D1 > P1
  // F2 > FF2
  const F1 = oneFolder('F1');
  F1.id = 'F1';
  const FF1 = oneFolder('FF1', F1.id);
  FF1.id = 'FF1';
  const FFF1 = oneFolder('FFF1', FF1.id);
  FFF1.id = 'FFF1';
  const D1 = oneDocument('D1', FFF1.id);
  D1.id = 'D1';
  D1.content = JSON.stringify(shortContent);
  D1.tags = ['tag1'];
  const F2 = oneFolder('F2');
  F2.id = 'F2';
  const FF2 = oneFolder('FF2', F2.id);
  FF2.id = 'FF2';
  collectionService.saveItems([F1, FF1, FFF1, D1, F2, FF2]);
};

const testExpectedPaths = (paths: string[][]) => {
  paths.forEach(path => {
    const breadcrumb: string[] = [];
    for (let i = 0; i < path.length; i++) {
      breadcrumb.push(path[i]);
      expect(collectionService.getBreadcrumb(path[i])).toEqual(breadcrumb);
    }
  });
};

describe('derived state', () => {
  describe(`derived state - full path, short path`, () => {
    it(`should handle notebook on start if collection is empty`, () => {
      // has at least one notebook

      // test path
      expect(space.getRowIds(SpaceTables.ProjectedState)).toHaveLength(1);
      expect(space.getRowIds(SpaceTables.ProjectedState)[0]).toBe(
        DEFAULT_NOTEBOOK_ID
      );
      expect(
        space.getCell(
          SpaceTables.ProjectedState,
          DEFAULT_NOTEBOOK_ID,
          'nearestNotebookId'
        )
      ).toEqual(DEFAULT_NOTEBOOK_ID);
    });

    // eslint-disable-next-line vitest/expect-expect
    it(`should create correct item states on saveItems`, () => {
      createTestData();

      testExpectedPaths([
        ['0', 'F1', 'FF1', 'FFF1', 'D1'],
        ['0', 'F2', 'FF2']
      ]);
    });

    // eslint-disable-next-line vitest/expect-expect
    it(`should update path on individual parent change`, () => {
      // F1 > FF1 > FFF1 > D1
      // F2 > FF2
      createTestData();

      collectionService.setItemParent('FFF1', 'FF2');
      // F1 > FF1
      // F2 > FF2 > FFF1 > D1

      testExpectedPaths([
        ['0', 'F1', 'FF1'],
        ['0', 'F2', 'FF2', 'FFF1', 'D1']
      ]);
    });

    // eslint-disable-next-line vitest/expect-expect
    it(`should update path on setContent (pull)`, () => {
      createTestData();
      const space_content = space.getContent();
      // add items locally
      collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      collectionService.addFolder(DEFAULT_NOTEBOOK_ID);
      notebooksService.addNotebook('N1');

      // pull - newest items are removed
      space.transaction(() => {
        space.setContent(space_content);
        new ProjectionEngine(
          space_content[0]['collection'] as any
        ).__backfillProjectedStates();
      });

      testExpectedPaths([
        ['0', 'F1', 'FF1', 'FFF1', 'D1'],
        ['0', 'F2', 'FF2']
      ]);
    });

    it(`should return breadcrumb with only one parent notebook`, () => {
      const idn1 = notebooksService.addNotebook('test');
      const idn2 = notebooksService.addNotebook('nested', idn1);
      const idd1 = collectionService.addDocument(idn2);
      const idf1 = collectionService.addFolder(DEFAULT_NOTEBOOK_ID);
      const idd2 = collectionService.addDocument(idf1);

      expect(collectionService.getBreadcrumb(ROOT_COLLECTION)).toEqual([]);
      expect(collectionService.getBreadcrumb(DEFAULT_NOTEBOOK_ID)).toEqual([
        DEFAULT_NOTEBOOK_ID
      ]);
      expect(collectionService.getBreadcrumb(idn1)).toEqual([idn1]);
      expect(collectionService.getBreadcrumb(idn2)).toEqual([idn2]);
      expect(collectionService.getBreadcrumb(idd1)).toEqual([idn2, idd1]);
      expect(collectionService.getBreadcrumb(idf1)).toEqual([
        DEFAULT_NOTEBOOK_ID,
        idf1
      ]);
      expect(collectionService.getBreadcrumb(idd2)).toEqual([
        DEFAULT_NOTEBOOK_ID,
        idf1,
        idd2
      ]);
    });

    it(`should return breadcrumb with all parent notebooks`, () => {
      const idn1 = notebooksService.addNotebook('test');
      const idn2 = notebooksService.addNotebook('nested', idn1);
      const idd1 = collectionService.addDocument(idn2);
      const idf1 = collectionService.addFolder(DEFAULT_NOTEBOOK_ID);
      const idd2 = collectionService.addDocument(idf1);

      expect(collectionService.getBreadcrumb(ROOT_COLLECTION, true)).toEqual(
        []
      );
      expect(
        collectionService.getBreadcrumb(DEFAULT_NOTEBOOK_ID, true)
      ).toEqual([DEFAULT_NOTEBOOK_ID]);
      expect(collectionService.getBreadcrumb(idn1, true)).toEqual([idn1]);
      expect(collectionService.getBreadcrumb(idn2, true)).toEqual([idn1, idn2]);
      expect(collectionService.getBreadcrumb(idd1, true)).toEqual([
        idn1,
        idn2,
        idd1
      ]);
      expect(collectionService.getBreadcrumb(idf1, true)).toEqual([
        DEFAULT_NOTEBOOK_ID,
        idf1
      ]);
      expect(collectionService.getBreadcrumb(idd2, true)).toEqual([
        DEFAULT_NOTEBOOK_ID,
        idf1,
        idd2
      ]);
    });

    it(`should delete state on item deletion`, () => {
      // F1 > FF1 > FFF1 > D1
      // F2 > FF2
      createTestData();

      collectionService.deleteItem('FF1');

      expect(space.hasRow(SpaceTables.ProjectedState, 'F1')).toBe(true);
      expect(space.hasRow(SpaceTables.ProjectedState, 'FF1')).toBe(false);
      expect(space.hasRow(SpaceTables.ProjectedState, 'FFF1')).toBe(false);
      expect(space.hasRow(SpaceTables.ProjectedState, 'D1')).toBe(false);
      expect(space.hasRow(SpaceTables.ProjectedState, 'F2')).toBe(true);
      expect(space.hasRow(SpaceTables.ProjectedState, 'FF2')).toBe(true);
    });
  });

  describe(`derived content update`, () => {
    it(`should update plainText on saveItems (import)`, () => {
      createTestData();

      expect(
        spaceDocContent.getCell('collection_content', 'D1', 'plainText')
      ).toBe(shortContentPreview);
    });

    it(`should update plainText on individual content change`, () => {
      createTestData();

      collectionService.setItemLexicalContent('D1', shortContentUpdated);

      expect(
        spaceDocContent.getCell('collection_content', 'D1', 'plainText')
      ).toBe(shortContentPreviewUpdated);
    });

    it(`should delete plainText on item deletion`, () => {
      // F1 > FF1 > FFF1 > D1
      // F2 > FF2
      createTestData();

      expect(spaceDocContent.hasRow('collection_content', 'D1')).toBe(true);

      collectionService.deleteItem('FF1');

      expect(space.hasRow(SpaceTables.CollectionItemView, 'D1')).toBe(false);
    });
  });

  describe('should handle all derived states after operation', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    describe('should handle all derived states after saveItems', () => {
      derivedStatesScenarios
        .filter(s => s.appliesToSaveItems !== false)
        .forEach(scenario => {
          test(`${scenario.description} (saveItems)`, async () => {
            const init = Date.now();
            storageService.nukeStorage();
            if (scenario.applyLocalData) scenario.applyLocalData();
            localChangesService.clear();
            vi.setSystemTime(init);
            const before = Date.now();

            const { items, notes, prefs } = scenario.bulkOperation();

            collectionService.saveItems(items);
            annotsService.saveNotes(notes);
            prefs?.forEach(pref =>
              userPrefs.set(pref.id as UserPreferenceKey, pref.value._v)
            );
            vi.advanceTimersByTime(100);

            const expectedData = scenario.expected(before);
            const actualData = getLocalSpaceDataForDerivedStateMatrix();
            expect(actualData).toEqual(expectedData);
          });
        });
    });

    describe('should handle all derived states after single operations', () => {
      derivedStatesScenarios
        .filter(s => s.singleOperation)
        .forEach(scenario => {
          test(`${scenario.description} (single)`, async () => {
            const init = Date.now();
            storageService.nukeStorage();
            if (scenario.applyLocalData) scenario.applyLocalData();
            localChangesService.clear();

            scenario.singleOperation!();

            const expectedData = scenario.expected(init);
            const actualData = getLocalSpaceDataForDerivedStateMatrix();
            expect(actualData).toEqual(expectedData);
          });
        });
    });

    describe('should handle all derived states after restore json', () => {
      beforeEach(() => {
        vi.useFakeTimers();
        userPrefs.set('historyIdleTime', 0);
        userPrefs.set('statsEnabled', true);
        setupTasksSheduleAndHistory();
      });
      afterEach(() => {
        vi.useRealTimers();
        teardownTasksScheduleAndHistory();
        userPrefs.set('historyIdleTime', null);
        userPrefs.set('statsEnabled', false);
      });

      derivedStatesScenarios
        .filter(s => s.appliesToRestoreJson !== false)
        .forEach(scenario => {
          test(`${scenario.description}`, async () => {
            // must get exported json format
            const init = Date.now();
            const { items, notes, prefs } = scenario.bulkOperation();
            collectionService.saveItems(items);
            annotsService.saveNotes(notes);
            if (prefs) {
              userPrefs.save(prefs);
            }
            const exportedContent = storageService.exportJson(true);
            const exportedSettings = storageService.exportSpaceSettings();
            storageService.nukeStorage();
            vi.setSystemTime(init);

            if (scenario.applyLocalData) scenario.applyLocalData();
            localChangesService.clear();
            vi.setSystemTime(init);
            const before = Date.now();

            storageService.restoreJson(exportedContent);
            vi.advanceTimersByTime(100);
            if (prefs) {
              storageService.restoreSpaceSettings(exportedSettings);
              vi.advanceTimersByTime(100);
            }

            const expectedData = scenario.expected(before);
            const actualData = getLocalSpaceDataForDerivedStateMatrix();
            expect(actualData).toEqual(expectedData);
          });
        });

      it.todo('should define order after json merge', () => {}); // what if orders missing from json? and parent already had manual sort?
    });

    // TODO how does that interact with local changes?
    // should i test with and without local changes?
    describe('should handle all derived states after sync', () => {
      const driver = new InMemDriver();
      const synchronizer = new CollectionSynchronizer(
        {
          id: '9999',
          name: 'test'
        },
        driver
      );

      beforeEach(async () => {
        vi.useFakeTimers();
        synchronizer.destroy();
        synchronizer.configure({ names: ['collection.json'] });
        await synchronizer.connect();
        historyService['enabled'] = true;
      });
      afterEach(() => {
        vi.useRealTimers();
        historyService['enabled'] = false;
      });

      derivedStatesScenarios.forEach(scenario => {
        test(`${scenario.description} (on remote)`, async () => {
          const init = Date.now();
          storageService.nukeStorage();
          if (scenario.applyLocalData) scenario.applyLocalData();
          localChangesService.clear();
          vi.setSystemTime(init);
          const before = Date.now();

          const { items, notes, prefs, updatedAt } = scenario.bulkOperation();

          await driver.setCollectionContentWithAnnotsAndPrefs(
            items,
            notes,
            prefs || [],
            updatedAt
          );
          await synchronizer.sync();
          vi.advanceTimersByTime(100);

          const expectedData = scenario.expected(before);
          const actualData = getLocalSpaceDataForDerivedStateMatrix();
          expect(actualData).toEqual(expectedData);
        });
      });

      it('should define order on new local items after pull, and parent manual sort switched on from remote', async () => {
        storageService.nukeStorage();
        const before = Date.now();
        const { items, notes } = initData();
        // remove doc2
        const idx = items.findIndex(i => i.id === 'doc2');
        const [doc2] = items.splice(idx, 1);
        // then save
        collectionService.saveItems(items);
        annotsService.saveNotes(notes);
        await synchronizer.sync();
        vi.advanceTimersByTime(100);

        // new on local
        collectionService.saveItem(doc2, 'doc2');
        vi.advanceTimersByTime(100);

        const lastUpdate = Date.now();
        {
          // switch manual sort on remote
          const idx = items.findIndex(i => i.id === 'fol2');
          const fol2 = items[idx];
          fol2.settings = { sort: { by: 'order', descending: false } };
          fol2.updatedAt = lastUpdate;
          fol2.settings_meta = setMetaField(lastUpdate);

          await driver.setCollectionContentWithAnnots(items, notes, lastUpdate);
        }

        vi.advanceTimersByTime(100);
        await synchronizer.sync();
        const lastSync = Date.now();

        const effectiveSettings: EffectiveSettings = {
          sort: { by: 'order', descending: false },
          statsEnabled: false
        };
        const base = baseData(before) as any;
        base['0'].lastActivityAt = lastUpdate;
        base['N2'].lastActivityAt = lastUpdate;
        base['fol2'].updatedAt = lastUpdate;
        base['fol2'].lastActivityAt = lastUpdate;
        base['fol2'].effectiveSettings = { ...effectiveSettings };
        base['doc1'].effectiveSettings = { ...effectiveSettings };
        base['doc2'].effectiveSettings = { ...effectiveSettings };
        base['doc3'].effectiveSettings = { ...effectiveSettings };
        base['doc1'].order = 1000;
        base['doc1'].order_meta = setMetaField(lastSync);
        base['doc2'].order = 2000;
        base['doc2'].order_meta = setMetaField(lastSync);
        base['doc3'].order = 3000;
        base['doc3'].order_meta = setMetaField(lastSync);
        const actualData = getLocalSpaceDataForDerivedStateMatrix();
        expect(actualData).toEqual(base);
      });

      it('should redefine order after pull if deleted local items and parent manual sort switched on from remote', async () => {
        storageService.nukeStorage();
        const before = Date.now();
        const { items, notes } = initData();
        // then save
        collectionService.saveItems(items);
        annotsService.saveNotes(notes);
        await synchronizer.sync();
        vi.advanceTimersByTime(100);

        // remove doc2 locally
        collectionService.deleteItem('doc2');
        vi.advanceTimersByTime(100);

        const lastUpdate = Date.now();
        {
          // switch manual sort on remote
          const idx = items.findIndex(i => i.id === 'fol2');
          const fol2 = items[idx];
          fol2.settings = { sort: { by: 'order', descending: false } };
          fol2.updatedAt = lastUpdate;
          fol2.settings_meta = setMetaField(lastUpdate);

          await driver.setCollectionContentWithAnnots(items, notes, lastUpdate);
        }

        vi.advanceTimersByTime(100);
        await synchronizer.sync();
        const lastSync = Date.now();

        const effectiveSettings: EffectiveSettings = {
          sort: { by: 'order', descending: false },
          statsEnabled: false
        };
        const base = baseData(before) as any;
        base['0'].lastActivityAt = lastUpdate;
        base['N2'].lastActivityAt = lastUpdate;
        base['fol2'].updatedAt = lastUpdate;
        base['fol2'].lastActivityAt = lastUpdate;
        base['fol2'].effectiveSettings = { ...effectiveSettings };
        delete base['doc2'];
        base['doc1'].effectiveSettings = { ...effectiveSettings };
        base['doc3'].effectiveSettings = { ...effectiveSettings };
        base['doc1'].order = 1000;
        base['doc1'].order_meta = setMetaField(lastSync);
        base['doc3'].order = 2000;
        base['doc3'].order_meta = setMetaField(lastSync);
        const actualData = getLocalSpaceDataForDerivedStateMatrix();
        expect(actualData).toEqual(base);
      });

      test('order changed both on local and remote: last write win policy', async () => {
        const effectiveSettings: EffectiveSettings = {
          sort: { by: 'order', descending: false },
          statsEnabled: false
        };
        storageService.nukeStorage();
        const before = Date.now();
        const { items, notes } = initData();
        {
          const idx = items.findIndex(i => i.id === 'fol2');
          const fol2 = items[idx];
          fol2.settings = { sort: { by: 'order', descending: false } };
          fol2.settings_meta = setMetaField(fol2.createdAt);
        }
        collectionService.saveItems(items);
        annotsService.saveNotes(notes);
        await synchronizer.sync();
        vi.advanceTimersByTime(100);

        // reorder on local
        collectionService.reorderItems(
          [{ id: 'doc1' }, { id: 'doc2' }, { id: 'doc3' }],
          1,
          2
        );
        vi.advanceTimersByTime(100);

        const remoteUpdate = Date.now();
        // reorder on remote
        {
          const idx = items.findIndex(i => i.id === 'doc1');
          const doc1 = items[idx];
          doc1.order = 2000;
          doc1.order_meta = setMetaField(remoteUpdate);
        }
        {
          const idx = items.findIndex(i => i.id === 'doc2');
          const doc2 = items[idx];
          doc2.order = 1000;
          doc2.order_meta = setMetaField(remoteUpdate);
        }
        await driver.setCollectionContentWithAnnots(items, notes, remoteUpdate);

        vi.advanceTimersByTime(100);
        await synchronizer.sync();
        const lastSync = Date.now();

        const base = baseData(before) as any;
        base['fol2'].effectiveSettings = { ...effectiveSettings };
        base['doc1'].effectiveSettings = { ...effectiveSettings };
        base['doc2'].effectiveSettings = { ...effectiveSettings };
        base['doc3'].effectiveSettings = { ...effectiveSettings };
        base['doc1'].order = 2000;
        base['doc1'].order_meta = setMetaField(remoteUpdate);
        base['doc2'].order = 1000;
        base['doc2'].order_meta = setMetaField(remoteUpdate);
        base['doc3'].order = 3000;
        base['doc3'].order_meta = setMetaField(lastSync);
        const actualData = getLocalSpaceDataForDerivedStateMatrix();
        expect(actualData).toEqual(base);
      });
    });
  });
});
