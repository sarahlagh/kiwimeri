import { DEFAULT_NOTEBOOK_ID } from '@/constants';
import { space } from '@/core/db/store';
import { SpaceTables } from '@/core/db/store-constants';
import { setMetaField } from '@/core/db/types';
import {
  CollectionItemSort,
  NotesSort
} from '@/domain/collection/collection-settings';
import { settingsService } from '@/domain/collection/collection-settings.service';
import collectionService from '@/domain/collection/collection.service';
import { annotsService } from '@/domain/collection/doc-annotations.service';
import { DocAnnotationRow } from '@/domain/collection/document-annotations';
import notebooksService from '@/domain/collection/notebooks.service';
import { userPrefs } from '@/domain/user-preferences/user-preferences.service';
import {
  adv,
  getLocalItemField,
  getNewContent,
  oneDocument,
  oneFolder
} from '@@/_setup/test.utils';
import { Id } from 'tinybase/with-schemas';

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
});

describe('order on document manual sort', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function createData() {
    const doc1 = adv(() => collectionService.addDocument(DEFAULT_NOTEBOOK_ID));
    const annot1 = adv(() => annotsService.addNote(doc1));
    const annot2 = adv(() => annotsService.addNote(doc1));
    const annot3 = adv(() => annotsService.addNote(doc1));
    adv(() => annotsService.edit(annot2, getNewContent('5')));
    adv(() => annotsService.edit(annot1, getNewContent('4')));
    adv(() => annotsService.edit(annot3, getNewContent('6')));
    return {
      doc1,
      annot1,
      annot2,
      annot3
    };
  }

  function getLocalAnnotField(rowId: Id, field: keyof DocAnnotationRow) {
    return space.getCell(SpaceTables.Annotations, rowId, field);
  }

  it('should leave order undefined when creating a new annot with manual order not set on document', () => {
    const { annot1, annot2, annot3 } = createData();

    expect(getLocalAnnotField(annot1, 'order')).toBeUndefined();
    expect(getLocalAnnotField(annot2, 'order')).toBeUndefined();
    expect(getLocalAnnotField(annot3, 'order')).toBeUndefined();
  });

  it('should define order when creating a new annot with manual order set on document', () => {
    const doc1 = adv(() => collectionService.addDocument(DEFAULT_NOTEBOOK_ID));
    settingsService.setDocumentSort(doc1, { by: 'order', descending: false });
    const annot1 = adv(() => annotsService.addNote(doc1));
    const annot2 = adv(() => annotsService.addNote(doc1));
    const annot3 = adv(() => annotsService.addNote(doc1));

    expect(getLocalAnnotField(annot1, 'order')).toBe(1000);
    expect(getLocalAnnotField(annot2, 'order')).toBe(2000);
    expect(getLocalAnnotField(annot3, 'order')).toBe(3000);
  });

  it('should redefine orders when deleting an annot with manual order set on document', () => {
    const doc1 = adv(() => collectionService.addDocument(DEFAULT_NOTEBOOK_ID));
    settingsService.setDocumentSort(doc1, { by: 'order', descending: false });
    const annot1 = adv(() => annotsService.addNote(doc1));
    const annot2 = adv(() => annotsService.addNote(doc1));
    const annot3 = adv(() => annotsService.addNote(doc1));

    expect(getLocalAnnotField(annot1, 'order')).toBe(1000);
    expect(getLocalAnnotField(annot2, 'order')).toBe(2000);
    expect(getLocalAnnotField(annot3, 'order')).toBe(3000);

    adv(() => annotsService.delete(annot2));

    expect(getLocalAnnotField(annot1, 'order')).toBe(1000);
    expect(getLocalAnnotField(annot3, 'order')).toBe(2000);
  });

  it('should leave existing calculated orders untouched when switching back to non manual sort on document', () => {
    const doc1 = adv(() => collectionService.addDocument(DEFAULT_NOTEBOOK_ID));
    settingsService.setDocumentSort(doc1, { by: 'order', descending: false });
    const annot1 = adv(() => annotsService.addNote(doc1));
    const annot2 = adv(() => annotsService.addNote(doc1));
    const annot3 = adv(() => annotsService.addNote(doc1));

    expect(getLocalAnnotField(annot1, 'order')).toBe(1000);
    expect(getLocalAnnotField(annot2, 'order')).toBe(2000);
    expect(getLocalAnnotField(annot3, 'order')).toBe(3000);

    settingsService.setDocumentSort(doc1, {
      by: 'createdAt',
      descending: false
    });

    expect(getLocalAnnotField(annot1, 'order')).toBe(1000);
    expect(getLocalAnnotField(annot2, 'order')).toBe(2000);
    expect(getLocalAnnotField(annot3, 'order')).toBe(3000);
  });

  it('should leave existing modified orders untouched when switching back to non manual sort on document', () => {
    const doc1 = adv(() => collectionService.addDocument(DEFAULT_NOTEBOOK_ID));
    settingsService.setDocumentSort(doc1, { by: 'order', descending: false });
    const annot1 = adv(() => annotsService.addNote(doc1));
    const annot2 = adv(() => annotsService.addNote(doc1));
    const annot3 = adv(() => annotsService.addNote(doc1));

    expect(getLocalAnnotField(annot1, 'order')).toBe(1000);
    expect(getLocalAnnotField(annot2, 'order')).toBe(2000);
    expect(getLocalAnnotField(annot3, 'order')).toBe(3000);

    annotsService.reorder(
      [{ id: annot1 }, { id: annot2 }, { id: annot3 }],
      1,
      2
    );

    expect(getLocalAnnotField(annot1, 'order')).toBe(1000);
    expect(getLocalAnnotField(annot2, 'order')).toBe(3000);
    expect(getLocalAnnotField(annot3, 'order')).toBe(2000);

    settingsService.setDocumentSort(doc1, {
      by: 'createdAt',
      descending: false
    });

    expect(getLocalAnnotField(annot1, 'order')).toBe(1000);
    expect(getLocalAnnotField(annot2, 'order')).toBe(3000);
    expect(getLocalAnnotField(annot3, 'order')).toBe(2000);
  });

  it('should leave orders untouched when deleting an annot with manual order not set on document', () => {
    const doc1 = adv(() => collectionService.addDocument(DEFAULT_NOTEBOOK_ID));
    settingsService.setDocumentSort(doc1, { by: 'order', descending: false });
    const annot1 = adv(() => annotsService.addNote(doc1));
    const annot2 = adv(() => annotsService.addNote(doc1));
    const annot3 = adv(() => annotsService.addNote(doc1));

    expect(getLocalAnnotField(annot1, 'order')).toBe(1000);
    expect(getLocalAnnotField(annot2, 'order')).toBe(2000);
    expect(getLocalAnnotField(annot3, 'order')).toBe(3000);

    settingsService.setDocumentSort(doc1, {
      by: 'createdAt',
      descending: false
    });
    adv(() => annotsService.delete(annot2));

    expect(getLocalAnnotField(annot1, 'order')).toBe(1000);
    expect(getLocalAnnotField(annot3, 'order')).toBe(3000);
  });

  describe('previous sorts when manual order is set for the first time', () => {
    const previousSorts: (NotesSort & { expected: number[] })[] = [
      { by: 'createdAt', descending: false, expected: [1000, 2000, 3000] },
      { by: 'createdAt', descending: true, expected: [3000, 2000, 1000] }
    ];
    previousSorts.forEach(({ by, descending, expected }) => {
      it(`should compute all orders respecting previous sort ${by},${descending} when manual order is set for the first time on document`, () => {
        const { doc1, annot1, annot2, annot3 } = createData();

        adv(() => settingsService.setDocumentSort(doc1, { by, descending }));

        expect(getLocalAnnotField(annot1, 'order')).toBeUndefined();
        expect(getLocalAnnotField(annot2, 'order')).toBeUndefined();
        expect(getLocalAnnotField(annot3, 'order')).toBeUndefined();

        settingsService.setDocumentSort(doc1, {
          by: 'order',
          descending: false
        });

        expect([
          getLocalAnnotField(annot1, 'order'),
          getLocalAnnotField(annot2, 'order'),
          getLocalAnnotField(annot3, 'order')
        ]).toEqual(expected);
      });
    });
  });

  it('should preserve all orders when manual order is switched back on document', () => {
    const { doc1, annot1, annot2, annot3 } = createData();

    adv(() =>
      settingsService.setDocumentSort(doc1, {
        by: 'order',
        descending: false
      })
    );

    expect(getLocalAnnotField(annot1, 'order')).toBe(1000);
    expect(getLocalAnnotField(annot2, 'order')).toBe(2000);
    expect(getLocalAnnotField(annot3, 'order')).toBe(3000);

    annotsService.reorder(
      [{ id: annot1 }, { id: annot2 }, { id: annot3 }],
      1,
      2
    );

    expect(getLocalAnnotField(annot1, 'order')).toBe(1000);
    expect(getLocalAnnotField(annot2, 'order')).toBe(3000);
    expect(getLocalAnnotField(annot3, 'order')).toBe(2000);

    adv(() =>
      settingsService.setDocumentSort(doc1, {
        by: 'createdAt',
        descending: true
      })
    );

    adv(() =>
      settingsService.setDocumentSort(doc1, {
        by: 'order',
        descending: false
      })
    );

    expect(getLocalAnnotField(annot1, 'order')).toBe(1000);
    expect(getLocalAnnotField(annot2, 'order')).toBe(3000);
    expect(getLocalAnnotField(annot3, 'order')).toBe(2000);
  });

  it('should preserve old orders and compute new when manual order is switched back on document after new annot creation', () => {
    const { doc1, annot1, annot2, annot3 } = createData();

    adv(() =>
      settingsService.setDocumentSort(doc1, {
        by: 'order',
        descending: false
      })
    );

    annotsService.reorder(
      [{ id: annot1 }, { id: annot2 }, { id: annot3 }],
      1,
      2
    );

    expect(getLocalAnnotField(annot1, 'order')).toBe(1000);
    expect(getLocalAnnotField(annot2, 'order')).toBe(3000);
    expect(getLocalAnnotField(annot3, 'order')).toBe(2000);

    adv(() =>
      settingsService.setDocumentSort(doc1, {
        by: 'createdAt',
        descending: true
      })
    );

    const annot4 = adv(() => annotsService.addNote(doc1));

    adv(() =>
      settingsService.setDocumentSort(doc1, {
        by: 'order',
        descending: false
      })
    );

    expect([
      getLocalAnnotField(annot1, 'order'),
      getLocalAnnotField(annot2, 'order'),
      getLocalAnnotField(annot3, 'order'),
      getLocalAnnotField(annot4, 'order') // new items at bottom
    ]).toEqual([1000 + 1000, 3000 + 1000, 2000 + 1000, 1000]);
  });

  it('should preserve old orders and fill-in when manual order is switched back on parent after item deletion', () => {
    const { doc1, annot1, annot2, annot3 } = createData();

    adv(() =>
      settingsService.setDocumentSort(doc1, {
        by: 'order',
        descending: false
      })
    );

    annotsService.reorder(
      [{ id: annot1 }, { id: annot2 }, { id: annot3 }],
      1,
      2
    );

    expect(getLocalAnnotField(annot1, 'order')).toBe(1000);
    expect(getLocalAnnotField(annot2, 'order')).toBe(3000);
    expect(getLocalAnnotField(annot3, 'order')).toBe(2000);

    adv(() =>
      settingsService.setDocumentSort(doc1, {
        by: 'createdAt',
        descending: true
      })
    );

    adv(() => annotsService.delete(annot1));

    adv(() =>
      settingsService.setDocumentSort(doc1, {
        by: 'order',
        descending: false
      })
    );

    expect(getLocalAnnotField(annot2, 'order')).toBe(2000);
    expect(getLocalAnnotField(annot3, 'order')).toBe(1000);
  });
});
