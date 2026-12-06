import { DEFAULT_NOTEBOOK_ID } from '@/constants';
import { space } from '@/core/db/store';
import { MetaField, setMetaField } from '@/core/db/types';
import { CollectionItemSort } from '@/domain/collection/collection-settings';
import { settingsService } from '@/domain/collection/collection-settings.service';
import collectionService from '@/domain/collection/collection.service';
import notebooksService from '@/domain/collection/notebooks.service';
import { userPrefs } from '@/domain/user-preferences/user-preferences.service';
import useFolderEffectiveSort from '@/features/collection-browser/hooks/useFolderEffectiveSort';
import useNotebookLastBrowserMode from '@/features/collection-browser/hooks/useNotebookLastBrowserMode';
import useNotebookDefaultSettings from '@/shared/hooks/useNotebookDefaultSettings';
import useSpaceDefaultSettings from '@/shared/hooks/useSpaceDefaultSettings';
import {
  adv,
  fakeTimersDelay,
  getLocalItemField,
  oneDocument,
  oneFolder,
  wrappedRenderHook
} from '@@/_setup/test.utils';
import { describe, expect, it } from 'vitest';

describe('settings service', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('should override space settings per folder', () => {
    const currentNotebook = notebooksService.getCurrentNotebook();
    const folderId = collectionService.addFolder(currentNotebook);

    settingsService.setSpaceDefaultSort({
      by: 'lastActivityAt',
      descending: true
    });
    settingsService.setSpaceDefaultStatsEnabled(true);

    settingsService.setNotebookDefaultSort(currentNotebook, {
      by: 'order',
      descending: false
    });

    settingsService.setFolderSort(folderId, {
      by: 'title',
      descending: false
    });

    const defaultSort = settingsService.getNotebookDefaultSort();
    const folderOpts = settingsService.getItemEffectiveSettings(folderId);
    expect(defaultSort).toEqual({
      by: 'order',
      descending: false
    });

    expect(folderOpts).toEqual({
      sort: {
        by: 'title',
        descending: false
      },
      statsEnabled: true
    });
  });

  it('should override space settings sort per notebook', () => {
    const currentNotebook = notebooksService.getCurrentNotebook();
    settingsService.setSpaceDefaultSort({
      by: 'lastActivityAt',
      descending: true
    });

    settingsService.setNotebookDefaultSort(currentNotebook, {
      by: 'order',
      descending: false
    });

    const defaultSort = settingsService.getNotebookDefaultSort();
    expect(defaultSort).toEqual({
      by: 'order',
      descending: false
    });
  });

  it('should use space settings sort as fallback', () => {
    const currentNotebook = notebooksService.getCurrentNotebook();
    settingsService.setSpaceDefaultSort({
      by: 'lastActivityAt',
      descending: true
    });
    settingsService.setNotebookDefaultSort(currentNotebook, {
      by: 'order',
      descending: false
    });

    const defaultSort = settingsService.getNotebookDefaultSort('another');
    expect(defaultSort).toEqual({
      by: 'lastActivityAt',
      descending: true
    });
  });

  it('should override space settings statsEnabled per notebook', () => {
    settingsService.setSpaceDefaultStatsEnabled(true);
    settingsService.setNotebookSettings(DEFAULT_NOTEBOOK_ID, {
      statsEnabled: false
    });

    const defaultStatsEnabled =
      settingsService.getNotebookDefaultStatsEnabled();
    expect(defaultStatsEnabled).toEqual(false);
  });

  it('should use space settings statsEnabled as fallback 1', () => {
    settingsService.setSpaceDefaultStatsEnabled(true);
    settingsService.setNotebookDefaultSort(DEFAULT_NOTEBOOK_ID, {
      // no stats enabled here
      by: 'order',
      descending: false
    });

    const defaultStatsEnabled =
      settingsService.getNotebookDefaultStatsEnabled();
    expect(defaultStatsEnabled).toEqual(true);
  });

  it('should use space settings statsEnabled as fallback 2', () => {
    settingsService.setSpaceDefaultStatsEnabled(true);

    const defaultStatsEnabled =
      settingsService.getNotebookDefaultStatsEnabled();
    expect(defaultStatsEnabled).toEqual(true);
  });

  it('should merge value when updating notebook settings', () => {
    const now = Date.now();
    adv(() =>
      settingsService.setNotebookDefaultBrowserMode(DEFAULT_NOTEBOOK_ID, 0)
    );
    adv(() =>
      settingsService.setNotebookDefaultSort(DEFAULT_NOTEBOOK_ID, {
        by: 'createdAt',
        descending: false
      })
    );
    const settings = space.getCell(
      'collection',
      DEFAULT_NOTEBOOK_ID,
      'settings'
    );
    const settings_meta = space.getCell(
      'collection',
      DEFAULT_NOTEBOOK_ID,
      'settings_meta'
    ) as MetaField;
    expect(settings).toEqual({
      browserMode: 0,
      sort: {
        by: 'createdAt',
        descending: false
      }
    });
    expect(settings_meta._u).toBe(now + 3 * fakeTimersDelay);
  });

  it('should merge value when updating folder settings', () => {
    const fId = collectionService.addFolder(DEFAULT_NOTEBOOK_ID);
    space.setCell('collection', fId, 'settings', { test: true });

    const now = Date.now();
    adv(() =>
      settingsService.setFolderSort(fId, {
        by: 'createdAt',
        descending: false
      })
    );
    const settings = space.getCell('collection', fId, 'settings');
    const settings_meta = space.getCell(
      'collection',
      fId,
      'settings_meta'
    ) as MetaField;
    expect(settings).toEqual({
      test: true,
      sort: {
        by: 'createdAt',
        descending: false
      }
    });
    expect(settings_meta._u).toBe(now + fakeTimersDelay);
  });

  it('should merge value when updating document settings', () => {
    const dId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
    space.setCell('collection', dId, 'settings', { test: true });

    const now = Date.now();
    adv(() =>
      settingsService.setDocumentSort(dId, {
        by: 'createdAt',
        descending: false
      })
    );
    const settings = space.getCell('collection', dId, 'settings');
    const settings_meta = space.getCell(
      'collection',
      dId,
      'settings_meta'
    ) as MetaField;
    expect(settings).toEqual({
      test: true,
      documentSort: {
        by: 'createdAt',
        descending: false
      }
    });
    expect(settings_meta._u).toBe(now + fakeTimersDelay);
  });
});

describe('settings hooks', () => {
  it('[useSpaceDefaultSettings] should return space defaults even when not set', () => {
    {
      const { result, unmount } = wrappedRenderHook(() =>
        useSpaceDefaultSettings()
      );
      expect(result.current).toEqual({
        sort: {
          by: 'createdAt',
          descending: false
        },
        statsEnabled: false
      });
      unmount();
    }
  });

  it('[useSpaceDefaultSettings] should return space defaults even when partially set', () => {
    settingsService.setSpaceDefaultStatsEnabled(true);
    {
      const { result, unmount } = wrappedRenderHook(() =>
        useSpaceDefaultSettings()
      );
      expect(result.current).toEqual({
        sort: {
          by: 'createdAt',
          descending: false
        },
        statsEnabled: true
      });
      unmount();
    }
  });

  it('[useSpaceDefaultSettings] should return space defaults when set', () => {
    settingsService.setSpaceDefaultStatsEnabled(true);
    settingsService.setSpaceDefaultSort({ by: 'order', descending: true });
    {
      const { result, unmount } = wrappedRenderHook(() =>
        useSpaceDefaultSettings()
      );
      expect(result.current).toEqual({
        sort: {
          by: 'order',
          descending: false
        },
        statsEnabled: true
      });
      unmount();
    }
  });

  it('[useNotebookDefaultSettings] should return space defaults when not set', () => {
    {
      const { result, unmount } = wrappedRenderHook(() =>
        useNotebookDefaultSettings()
      );
      expect(result.current).toEqual({
        sort: {
          by: 'createdAt',
          descending: false
        },
        statsEnabled: false
      });
      unmount();
    }
  });

  it('[useNotebookDefaultSettings] should return space defaults + own when partially set 1', () => {
    settingsService.setNotebookDefaultBrowserMode(DEFAULT_NOTEBOOK_ID, 0);
    {
      const { result, unmount } = wrappedRenderHook(() =>
        useNotebookDefaultSettings()
      );
      expect(result.current).toEqual({
        sort: {
          by: 'createdAt',
          descending: false
        },
        statsEnabled: false,
        browserMode: 0
      });
      unmount();
    }
  });

  it('[useNotebookDefaultSettings] should return space defaults + own when partially set 2', () => {
    settingsService.setNotebookDefaultBrowserMode(DEFAULT_NOTEBOOK_ID, 0);
    settingsService.setNotebookDefaultSort(DEFAULT_NOTEBOOK_ID, {
      by: 'title',
      descending: true
    });
    {
      const { result, unmount } = wrappedRenderHook(() =>
        useNotebookDefaultSettings()
      );
      expect(result.current).toEqual({
        sort: {
          by: 'title',
          descending: true
        },
        statsEnabled: false,
        browserMode: 0
      });
      unmount();
    }
  });

  it('[useNotebookDefaultSettings] should return space defaults + own when partially set 3', () => {
    settingsService.setNotebookSettings(DEFAULT_NOTEBOOK_ID, {
      statsEnabled: true
    });
    {
      const { result, unmount } = wrappedRenderHook(() =>
        useNotebookDefaultSettings()
      );
      expect(result.current).toEqual({
        sort: {
          by: 'createdAt',
          descending: false
        },
        statsEnabled: true
      });
      unmount();
    }
  });

  it('[useNotebookDefaultSettings] should return own when set', () => {
    settingsService.setNotebookSettings(DEFAULT_NOTEBOOK_ID, {
      statsEnabled: true,
      sort: {
        by: 'title',
        descending: true
      }
    });
    {
      const { result, unmount } = wrappedRenderHook(() =>
        useNotebookDefaultSettings()
      );
      expect(result.current).toEqual({
        sort: {
          by: 'title',
          descending: true
        },
        statsEnabled: true
      });
      unmount();
    }
  });

  it('[useNotebookLastBrowserMode] should return 0 when not set 1', () => {
    settingsService.setNotebookSettings(DEFAULT_NOTEBOOK_ID, {
      statsEnabled: true,
      sort: {
        by: 'title',
        descending: true
      }
    });
    {
      const { result, unmount } = wrappedRenderHook(() =>
        useNotebookLastBrowserMode()
      );
      expect(result.current).toEqual(0);
      unmount();
    }
  });

  it('[useNotebookLastBrowserMode] should return 0 when not set 2', () => {
    {
      const { result, unmount } = wrappedRenderHook(() =>
        useNotebookLastBrowserMode()
      );
      expect(result.current).toEqual(0);
      unmount();
    }
  });

  it('[useNotebookLastBrowserMode] should return value when set', () => {
    settingsService.setNotebookSettings(DEFAULT_NOTEBOOK_ID, {
      statsEnabled: true,
      sort: {
        by: 'title',
        descending: true
      }
    });
    settingsService.setNotebookDefaultBrowserMode(DEFAULT_NOTEBOOK_ID, 2);
    {
      const { result, unmount } = wrappedRenderHook(() =>
        useNotebookLastBrowserMode()
      );
      expect(result.current).toEqual(2);
      unmount();
    }
  });

  it('[useFolderEffectiveSort] should return notebook value when not set', () => {
    const fId = collectionService.addFolder(DEFAULT_NOTEBOOK_ID);
    {
      const { result, unmount } = wrappedRenderHook(() =>
        useFolderEffectiveSort(fId)
      );
      expect(result.current).toEqual({
        by: 'createdAt',
        descending: false
      });
      unmount();
    }
  });

  it('[useFolderEffectiveSort] should return own value when set', () => {
    const fId = collectionService.addFolder(DEFAULT_NOTEBOOK_ID);
    settingsService.setFolderSort(fId, {
      by: 'title',
      descending: true
    });
    {
      const { result, unmount } = wrappedRenderHook(() =>
        useFolderEffectiveSort(fId)
      );
      expect(result.current).toEqual({
        by: 'title',
        descending: true
      });
      unmount();
    }
  });
});

describe('order on settings manual sort', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function createData() {
    const n1 = adv(() => notebooksService.addNotebook('n1'));
    const fol1 = adv(() => collectionService.addFolder(n1));
    const fol2 = adv(() => collectionService.addFolder(n1));
    const doc1 = adv(() => collectionService.addDocument(fol1));
    const doc2 = adv(() => collectionService.addDocument(fol1));
    const doc3 = adv(() => collectionService.addDocument(fol1));
    adv(() => collectionService.setItemTitle(doc1, 'zxy (doc1)'));
    adv(() => collectionService.setItemTitle(doc3, 'new (doc3)'));
    adv(() => collectionService.setItemTitle(doc2, 'abc (doc2)'));
    return { n1, fol1, fol2, doc1, doc2, doc3 };
  }

  it('should leave order undefined when creating a new item with manual order not set on parent', () => {
    const { n1, fol1, doc1 } = createData();

    expect(getLocalItemField(n1, 'order')).toBeUndefined();
    expect(getLocalItemField(fol1, 'order')).toBeUndefined();
    expect(getLocalItemField(doc1, 'order')).toBeUndefined();
  });

  it('should define order when creating a new item with manual order set on parent', () => {
    const n1 = notebooksService.addNotebook('n1');
    const fol1 = collectionService.addFolder(n1);
    settingsService.setFolderSort(fol1, { by: 'order', descending: false });

    const doc1 = adv(() => collectionService.addDocument(fol1));
    const doc2 = adv(() => collectionService.addDocument(fol1));
    const doc3 = adv(() => collectionService.addDocument(fol1));

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(2000);
    expect(getLocalItemField(doc3, 'order')).toBe(3000);
  });

  it('should define order when creating a new item with manual order set higher in hierarchy', () => {
    const n1 = notebooksService.addNotebook('n1');
    settingsService.setNotebookDefaultSort(n1, {
      by: 'order',
      descending: false
    });
    const fol1 = adv(() => collectionService.addFolder(n1));
    const fol2 = adv(() => collectionService.addFolder(n1));
    const doc1 = adv(() => collectionService.addDocument(fol1));
    const doc2 = adv(() => collectionService.addDocument(fol1));

    expect(getLocalItemField(fol1, 'order')).toBe(1000);
    expect(getLocalItemField(fol2, 'order')).toBe(2000);

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(2000);
  });

  it('should define order when creating a new item with manual order set on space defaults', () => {
    const n1 = notebooksService.addNotebook('n1');
    const fol1 = collectionService.addFolder(n1);
    userPrefs.set('defaultSortBy', 'order');

    const doc1 = adv(() => collectionService.addDocument(fol1));
    const doc2 = adv(() => collectionService.addDocument(fol1));
    const doc3 = adv(() => collectionService.addDocument(fol1));

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(2000);
    expect(getLocalItemField(doc3, 'order')).toBe(3000);
  });

  it('should redefine orders when deleting an item with manual order set on parent', () => {
    const n1 = notebooksService.addNotebook('n1');
    const fol1 = collectionService.addFolder(n1);
    settingsService.setFolderSort(fol1, { by: 'order', descending: false });

    const doc1 = adv(() => collectionService.addDocument(fol1));
    const doc2 = adv(() => collectionService.addDocument(fol1));
    const doc3 = adv(() => collectionService.addDocument(fol1));

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(2000);
    expect(getLocalItemField(doc3, 'order')).toBe(3000);

    adv(() => collectionService.deleteItem(doc2));

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc3, 'order')).toBe(2000);
  });

  it('should redefine orders when deleting an item with manual order set higher in hierarchy', () => {
    const n1 = notebooksService.addNotebook('n1');
    settingsService.setNotebookDefaultSort(n1, {
      by: 'order',
      descending: false
    });
    const fol1 = adv(() => collectionService.addFolder(n1));
    const doc1 = adv(() => collectionService.addDocument(fol1));
    const doc2 = adv(() => collectionService.addDocument(fol1));
    const doc3 = adv(() => collectionService.addDocument(fol1));

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(2000);
    expect(getLocalItemField(doc3, 'order')).toBe(3000);

    adv(() => collectionService.deleteItem(doc2));

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc3, 'order')).toBe(2000);
  });

  it('should redefine orders when deleting an item with manual order set on space defaults', () => {
    const n1 = notebooksService.addNotebook('n1');
    const fol1 = collectionService.addFolder(n1);
    userPrefs.set('defaultSortBy', 'order');

    const doc1 = adv(() => collectionService.addDocument(fol1));
    const doc2 = adv(() => collectionService.addDocument(fol1));
    const doc3 = adv(() => collectionService.addDocument(fol1));

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(2000);
    expect(getLocalItemField(doc3, 'order')).toBe(3000);

    adv(() => collectionService.deleteItem(doc2));

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc3, 'order')).toBe(2000);
  });

  it('should leave existing calculated orders untouched when switching back to non manual sort on parent', () => {
    const n1 = notebooksService.addNotebook('n1');
    const fol1 = collectionService.addFolder(n1);
    settingsService.setFolderSort(fol1, { by: 'order', descending: false });

    const doc1 = adv(() => collectionService.addDocument(fol1));
    const doc2 = adv(() => collectionService.addDocument(fol1));
    const doc3 = adv(() => collectionService.addDocument(fol1));

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(2000);
    expect(getLocalItemField(doc3, 'order')).toBe(3000);

    settingsService.setFolderSort(fol1, { by: 'createdAt', descending: false });

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(2000);
    expect(getLocalItemField(doc3, 'order')).toBe(3000);
  });

  it('should leave existing modified orders untouched when switching back to non manual sort on parent', () => {
    const n1 = notebooksService.addNotebook('n1');
    const fol1 = collectionService.addFolder(n1);
    settingsService.setFolderSort(fol1, { by: 'order', descending: false });

    const doc1 = adv(() => collectionService.addDocument(fol1));
    const doc2 = adv(() => collectionService.addDocument(fol1));
    const doc3 = adv(() => collectionService.addDocument(fol1));

    collectionService.reorderItems(
      [{ id: doc1 }, { id: doc2 }, { id: doc3 }],
      1,
      2
    );

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(3000);
    expect(getLocalItemField(doc3, 'order')).toBe(2000);

    settingsService.setFolderSort(fol1, { by: 'createdAt', descending: false });

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(3000);
    expect(getLocalItemField(doc3, 'order')).toBe(2000);
  });

  it('should leave existing orders untouched when switching back to non manual sort higher in hierarchy', () => {
    const n1 = notebooksService.addNotebook('n1');
    settingsService.setNotebookDefaultSort(n1, {
      by: 'order',
      descending: false
    });
    const fol1 = adv(() => collectionService.addFolder(n1));
    const doc1 = adv(() => collectionService.addDocument(fol1));
    const doc2 = adv(() => collectionService.addDocument(fol1));
    const doc3 = adv(() => collectionService.addDocument(fol1));

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(2000);
    expect(getLocalItemField(doc3, 'order')).toBe(3000);

    settingsService.setNotebookDefaultSort(n1, {
      by: 'createdAt',
      descending: false
    });

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(2000);
    expect(getLocalItemField(doc3, 'order')).toBe(3000);
  });

  it('should leave existing orders untouched when switching back to non manual sort higher on space defaults', () => {
    const n1 = notebooksService.addNotebook('n1');
    userPrefs.set('defaultSortBy', 'order');
    const fol1 = adv(() => collectionService.addFolder(n1));
    const doc1 = adv(() => collectionService.addDocument(fol1));
    const doc2 = adv(() => collectionService.addDocument(fol1));
    const doc3 = adv(() => collectionService.addDocument(fol1));

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(2000);
    expect(getLocalItemField(doc3, 'order')).toBe(3000);

    userPrefs.set('defaultSortBy', 'createdAt');

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(2000);
    expect(getLocalItemField(doc3, 'order')).toBe(3000);
  });

  it('should leave orders untouched when deleting an item with manual order not set on parent', () => {
    const n1 = notebooksService.addNotebook('n1');
    const fol1 = collectionService.addFolder(n1);
    settingsService.setFolderSort(fol1, { by: 'order', descending: false });

    const doc1 = adv(() => collectionService.addDocument(fol1));
    const doc2 = adv(() => collectionService.addDocument(fol1));
    const doc3 = adv(() => collectionService.addDocument(fol1));

    settingsService.setFolderSort(fol1, {
      by: 'createdAt',
      descending: false
    });

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(2000);
    expect(getLocalItemField(doc3, 'order')).toBe(3000);

    adv(() => collectionService.deleteItem(doc2));

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc3, 'order')).toBe(3000);
  });

  describe('previous sorts when manual order is set for the first time', () => {
    const previousSorts: (CollectionItemSort & { expected: number[] })[] = [
      { by: 'createdAt', descending: false, expected: [1000, 2000, 3000] },
      { by: 'createdAt', descending: true, expected: [3000, 2000, 1000] },
      { by: 'lastActivityAt', descending: false, expected: [1000, 3000, 2000] },
      { by: 'lastActivityAt', descending: true, expected: [3000, 1000, 2000] },
      { by: 'title', descending: false, expected: [3000, 1000, 2000] },
      { by: 'title', descending: true, expected: [1000, 3000, 2000] }
    ];
    previousSorts.forEach(({ by, descending, expected }) => {
      it(`should compute all orders respecting previous sort ${by},${descending} when manual order is set for the first time on parent`, () => {
        const { fol1, doc1, doc2, doc3 } = createData();

        adv(() => settingsService.setFolderSort(fol1, { by, descending }));

        expect(getLocalItemField(doc1, 'order')).toBeUndefined();
        expect(getLocalItemField(doc2, 'order')).toBeUndefined();
        expect(getLocalItemField(doc3, 'order')).toBeUndefined();

        settingsService.setFolderSort(fol1, { by: 'order', descending: false });

        expect([
          getLocalItemField(doc1, 'order'),
          getLocalItemField(doc2, 'order'),
          getLocalItemField(doc3, 'order')
        ]).toEqual(expected);
      });

      // test: set manual sort on parent, assert that manual order is set in sub sub folder
      it(`should compute all orders respecting previous sort ${by},${descending} when manual order is set for the first time higher in hierarchy`, () => {
        const { n1, doc1, doc2, doc3 } = createData();

        adv(() =>
          settingsService.setNotebookDefaultSort(n1, { by, descending })
        );

        settingsService.setNotebookDefaultSort(n1, {
          by: 'order',
          descending: false
        });

        expect([
          getLocalItemField(doc1, 'order'),
          getLocalItemField(doc2, 'order'),
          getLocalItemField(doc3, 'order')
        ]).toEqual(expected);
      });
    });
  });

  it('should preserve all orders when manual order is switched back on parent', () => {
    const { fol1, doc1, doc2, doc3 } = createData();

    adv(() =>
      settingsService.setFolderSort(fol1, {
        by: 'order',
        descending: false
      })
    );

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(2000);
    expect(getLocalItemField(doc3, 'order')).toBe(3000);

    collectionService.reorderItems(
      [{ id: doc1 }, { id: doc2 }, { id: doc3 }],
      1,
      2
    );

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(3000);
    expect(getLocalItemField(doc3, 'order')).toBe(2000);

    adv(() =>
      settingsService.setFolderSort(fol1, {
        by: 'createdAt',
        descending: true
      })
    );

    adv(() =>
      settingsService.setFolderSort(fol1, {
        by: 'title',
        descending: false
      })
    );

    adv(() =>
      settingsService.setFolderSort(fol1, {
        by: 'lastActivityAt',
        descending: true
      })
    );

    adv(() =>
      settingsService.setFolderSort(fol1, {
        by: 'order',
        descending: false
      })
    );

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(3000);
    expect(getLocalItemField(doc3, 'order')).toBe(2000);
  });

  it('should preserve all orders when manual order is switched back on space defaults', () => {
    const { fol1, doc1, doc2, doc3 } = createData();

    adv(() => userPrefs.set('defaultSortBy', 'order'));

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(2000);
    expect(getLocalItemField(doc3, 'order')).toBe(3000);

    collectionService.reorderItems(
      [{ id: doc1 }, { id: doc2 }, { id: doc3 }],
      1,
      2
    );

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(3000);
    expect(getLocalItemField(doc3, 'order')).toBe(2000);

    adv(() => userPrefs.set('defaultSortBy', 'createdAt'));
    adv(() => userPrefs.set('defaultSortBy', 'title'));
    adv(() =>
      userPrefs.setArray([
        { key: 'defaultSortBy', value: 'lastActivityAt' },
        { key: 'defaultSortDesc', value: true }
      ])
    );

    adv(() =>
      userPrefs.setArray([
        { key: 'defaultSortBy', value: 'order' },
        { key: 'defaultSortDesc', value: false }
      ])
    );

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(3000);
    expect(getLocalItemField(doc3, 'order')).toBe(2000);
  });

  it('should preserve old orders and compute new when manual order is switched back on parent after new item creation', () => {
    const { fol1, doc1, doc2, doc3 } = createData();

    adv(() =>
      settingsService.setFolderSort(fol1, {
        by: 'order',
        descending: false
      })
    );

    collectionService.reorderItems(
      [{ id: doc1 }, { id: doc2 }, { id: doc3 }],
      1,
      2
    );

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(3000);
    expect(getLocalItemField(doc3, 'order')).toBe(2000);

    adv(() =>
      settingsService.setFolderSort(fol1, {
        by: 'createdAt',
        descending: true
      })
    );

    adv(() =>
      settingsService.setFolderSort(fol1, {
        by: 'title',
        descending: true
      })
    );

    const doc4 = adv(() => collectionService.addDocument(fol1));

    adv(() =>
      settingsService.setFolderSort(fol1, {
        by: 'lastActivityAt',
        descending: true
      })
    );

    adv(() =>
      settingsService.setFolderSort(fol1, {
        by: 'order',
        descending: false
      })
    );

    expect([
      getLocalItemField(doc1, 'order'),
      getLocalItemField(doc2, 'order'),
      getLocalItemField(doc3, 'order'),
      getLocalItemField(doc4, 'order') // new items at bottom
    ]).toEqual([1000 + 1000, 3000 + 1000, 2000 + 1000, 1000]);
  });

  it('should preserve old orders and compute new when manual order is switched back on space defaults after new item creation', () => {
    const { fol1, doc1, doc2, doc3 } = createData();

    adv(() => userPrefs.set('defaultSortBy', 'order'));

    collectionService.reorderItems(
      [{ id: doc1 }, { id: doc2 }, { id: doc3 }],
      1,
      2
    );

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(3000);
    expect(getLocalItemField(doc3, 'order')).toBe(2000);

    adv(() =>
      userPrefs.setArray([
        { key: 'defaultSortBy', value: 'createdAt' },
        { key: 'defaultSortDesc', value: true }
      ])
    );

    adv(() =>
      userPrefs.setArray([
        { key: 'defaultSortBy', value: 'title' },
        { key: 'defaultSortDesc', value: true }
      ])
    );

    const doc4 = adv(() => collectionService.addDocument(fol1));

    adv(() =>
      userPrefs.setArray([
        { key: 'defaultSortBy', value: 'lastActivityAt' },
        { key: 'defaultSortDesc', value: true }
      ])
    );

    adv(() =>
      userPrefs.setArray([
        { key: 'defaultSortBy', value: 'order' },
        { key: 'defaultSortDesc', value: false }
      ])
    );

    expect([
      getLocalItemField(doc1, 'order'),
      getLocalItemField(doc2, 'order'),
      getLocalItemField(doc3, 'order'),
      getLocalItemField(doc4, 'order') // new items at bottom
    ]).toEqual([1000 + 1000, 3000 + 1000, 2000 + 1000, 1000]);
  });

  it('should preserve old orders and fill-in when manual order is switched back on parent after item deletion', () => {
    const { fol1, doc1, doc2, doc3 } = createData();

    adv(() =>
      settingsService.setFolderSort(fol1, {
        by: 'order',
        descending: false
      })
    );

    collectionService.reorderItems(
      [{ id: doc1 }, { id: doc2 }, { id: doc3 }],
      1,
      2
    );

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(3000);
    expect(getLocalItemField(doc3, 'order')).toBe(2000);

    adv(() =>
      settingsService.setFolderSort(fol1, {
        by: 'createdAt',
        descending: true
      })
    );

    adv(() =>
      settingsService.setFolderSort(fol1, {
        by: 'title',
        descending: false
      })
    );

    adv(() => collectionService.deleteItem(doc1));

    adv(() =>
      settingsService.setFolderSort(fol1, {
        by: 'lastActivityAt',
        descending: true
      })
    );

    adv(() =>
      settingsService.setFolderSort(fol1, {
        by: 'order',
        descending: false
      })
    );

    expect(getLocalItemField(doc2, 'order')).toBe(2000);
    expect(getLocalItemField(doc3, 'order')).toBe(1000);
  });

  it('should preserve old orders and fill-in when manual order is switched back on space defaults after item deletion', () => {
    const { fol1, doc1, doc2, doc3 } = createData();

    adv(() =>
      userPrefs.setArray([
        { key: 'defaultSortBy', value: 'order' },
        { key: 'defaultSortDesc', value: false }
      ])
    );

    collectionService.reorderItems(
      [{ id: doc1 }, { id: doc2 }, { id: doc3 }],
      1,
      2
    );

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(3000);
    expect(getLocalItemField(doc3, 'order')).toBe(2000);

    adv(() =>
      userPrefs.setArray([
        { key: 'defaultSortBy', value: 'createdAt' },
        { key: 'defaultSortDesc', value: true }
      ])
    );

    adv(() =>
      userPrefs.setArray([
        { key: 'defaultSortBy', value: 'title' },
        { key: 'defaultSortDesc', value: false }
      ])
    );

    adv(() => collectionService.deleteItem(doc1));

    adv(() =>
      userPrefs.setArray([
        { key: 'defaultSortBy', value: 'lastActivityAt' },
        { key: 'defaultSortDesc', value: true }
      ])
    );

    adv(() =>
      userPrefs.setArray([
        { key: 'defaultSortBy', value: 'order' },
        { key: 'defaultSortDesc', value: false }
      ])
    );

    expect(getLocalItemField(doc2, 'order')).toBe(2000);
    expect(getLocalItemField(doc3, 'order')).toBe(1000);
  });

  it('should recalc orders in parent if has manual sort on and one item is moved out of it', () => {
    const { fol1, fol2, doc1, doc2, doc3 } = createData();

    adv(() =>
      settingsService.setFolderSort(fol1, {
        by: 'order',
        descending: false
      })
    );

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(2000);
    expect(getLocalItemField(doc3, 'order')).toBe(3000);

    adv(() => collectionService.setItemParent(doc2, fol2));

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(2000); // moved out, unchanged
    expect(getLocalItemField(doc3, 'order')).toBe(2000); // new second item
  });

  it('should calc order if item has no order and is moved to a parent with manual sort on', () => {
    const { fol2, doc1, doc2, doc3 } = createData();

    adv(() =>
      settingsService.setFolderSort(fol2, {
        by: 'order',
        descending: false
      })
    );

    expect(getLocalItemField(doc1, 'order')).toBeUndefined();
    expect(getLocalItemField(doc2, 'order')).toBeUndefined();
    expect(getLocalItemField(doc3, 'order')).toBeUndefined();

    adv(() => collectionService.setItemParent(doc2, fol2));

    expect(getLocalItemField(doc1, 'order')).toBeUndefined();
    expect(getLocalItemField(doc2, 'order')).toBe(1000);
    expect(getLocalItemField(doc3, 'order')).toBeUndefined();
  });

  it('should calc order if folder was ungrouped, item has no order and is moved up to a parent with manual sort on', () => {
    const { n1, fol1, doc1, doc2, doc3 } = createData();

    adv(() =>
      settingsService.setFolderSort(fol1, {
        by: 'title',
        descending: true
      })
    );

    // overriden while fol1 exists
    adv(() =>
      settingsService.setFolderSort(n1, {
        by: 'order',
        descending: false
      })
    );

    expect(getLocalItemField(doc1, 'order')).toBeUndefined();
    expect(getLocalItemField(doc2, 'order')).toBeUndefined();
    expect(getLocalItemField(doc3, 'order')).toBeUndefined();

    adv(() => collectionService.deleteItem(fol1, { moveItemsUp: true }));

    expect(getLocalItemField(doc1, 'order')).toBe(1000);
    expect(getLocalItemField(doc2, 'order')).toBe(2000);
    expect(getLocalItemField(doc3, 'order')).toBe(3000);
  });

  it('saveItems: no orders in meta files, parent folder has manual sort: should define orders', () => {
    const n1 = adv(() => notebooksService.addNotebook('n1'));
    const fol1 = adv(() => collectionService.addFolder(n1));

    settingsService.setFolderSort(fol1, { by: 'order', descending: false });

    const newItems = [
      oneDocument('d1', fol1),
      oneDocument('d2', fol1),
      oneFolder('f3', fol1)
    ];

    collectionService.saveItems(newItems);

    expect(newItems.map(i => getLocalItemField(i.id, 'order'))).toEqual([
      1000, 2000, 3000
    ]);
  });

  it('saveItems: partial orders in meta files, parent folder has manual sort: should define orders', () => {
    const n1 = adv(() => notebooksService.addNotebook('n1'));
    const fol1 = adv(() => collectionService.addFolder(n1));

    settingsService.setFolderSort(fol1, { by: 'order', descending: false });

    const newItems = [
      oneDocument('d1', fol1),
      oneDocument('d2', fol1),
      oneFolder('f3', fol1)
    ];
    newItems[1].order = 2;
    newItems[1].order_meta = setMetaField(0);
    newItems[2].order = 3;
    newItems[2].order_meta = setMetaField(0);

    collectionService.saveItems(newItems);

    // ?
    expect(newItems.map(i => getLocalItemField(i.id, 'order'))).toEqual([
      1000, 2000, 3000
    ]);
  });

  it('saveItems: partial orders in meta files, no manual sort on parent: save orders as they are', () => {
    const n1 = adv(() => notebooksService.addNotebook('n1'));
    const fol1 = adv(() => collectionService.addFolder(n1));

    const newItems = [
      oneDocument('d1', fol1),
      oneDocument('d2', fol1),
      oneFolder('f3', fol1)
    ];
    newItems[1].order = 2;
    newItems[1].order_meta = setMetaField(0);
    newItems[2].order = 3;
    newItems[2].order_meta = setMetaField(0);

    collectionService.saveItems(newItems);

    expect(newItems.map(i => getLocalItemField(i.id, 'order'))).toEqual([
      undefined,
      2,
      3
    ]);
  });

  it('saveItems: partial orders in meta files, one of the folders has manual sort: should define orders', () => {
    const n1 = adv(() => notebooksService.addNotebook('n1'));

    const fol1 = oneFolder('fol1', n1);
    fol1.settings = { sort: { by: 'order', descending: false } };
    fol1.settings_meta = setMetaField(0);
    const newItems = [
      fol1,
      oneDocument('d1', fol1.id),
      oneDocument('d2', fol1.id),
      oneFolder('f3', fol1.id)
    ];
    newItems[2].order = 2;
    newItems[2].order_meta = setMetaField(0);
    newItems[3].order = 3;
    newItems[3].order_meta = setMetaField(0);

    collectionService.saveItems(newItems);

    // ?
    expect(newItems.map(i => getLocalItemField(i.id, 'order'))).toEqual([
      undefined,
      1000,
      2000,
      3000
    ]);
  });
  // TODO the same but for annots
});
