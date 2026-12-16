import { DEFAULT_NOTEBOOK_ID, ROOT_COLLECTION } from '@/constants';
import collectionService from '@/domain/collection/collection.service';
import tagsService from '@/domain/collection/tags.service';
import localChangesService from '@/domain/synchronization/local-changes.service';
import { createStore } from 'tinybase';
import { describe, expect, it } from 'vitest';

describe('tags service', () => {
  it('should do nothing if there are no tags', () => {
    tagsService.reBuildTags(ROOT_COLLECTION);
    expect(tagsService.getTags()).toStrictEqual([]);
  });

  it('should create an internal map of tags', () => {
    const idd1 = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
    tagsService.addItemTag(idd1, 'tag11');
    tagsService.addItemTag(idd1, 'tag12');
    tagsService.addItemTag(idd1, 'tag13');

    const idf1 = collectionService.addFolder(DEFAULT_NOTEBOOK_ID);
    tagsService.addItemTag(idf1, 'tag31');

    const idd2 = collectionService.addDocument(idf1);
    tagsService.addItemTag(idd2, 'tag21');
    tagsService.addItemTag(idd2, 'tag12');

    collectionService.addFolder(DEFAULT_NOTEBOOK_ID);

    tagsService.reBuildTags(DEFAULT_NOTEBOOK_ID);
    expect(tagsService.getTags()).toStrictEqual([
      'tag11',
      'tag12',
      'tag13',
      'tag31',
      'tag21'
    ]);

    expect(tagsService.getItemsPerTag('tag11')).toStrictEqual([idd1]);
    expect(tagsService.getItemsPerTag('tag12')).toStrictEqual([idd1, idd2]);
    expect(tagsService.getItemsPerTag('tag13')).toStrictEqual([idd1]);
    expect(tagsService.getItemsPerTag('tag21')).toStrictEqual([idd2]);
    expect(tagsService.getItemsPerTag('tag31')).toStrictEqual([idf1]);
  });

  it('should rename a tag globally', () => {
    const id1 = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
    tagsService.addItemTag(id1, 'tag1');
    tagsService.addItemTag(id1, 'tag2');
    const id2 = collectionService.addFolder(DEFAULT_NOTEBOOK_ID);
    tagsService.addItemTag(id2, 'tag2');
    tagsService.addItemTag(id2, 'tag3');
    localChangesService.clear();

    tagsService.reBuildTags(DEFAULT_NOTEBOOK_ID);
    tagsService.renameTag('tag2', 'tag4');
    tagsService.reBuildTags(DEFAULT_NOTEBOOK_ID);

    expect([...collectionService.getItemTags(id1)]).toStrictEqual([
      'tag1',
      'tag4'
    ]);
    expect([...collectionService.getItemTags(id2)]).toStrictEqual([
      'tag3',
      'tag4'
    ]);

    expect(tagsService.getItemsPerTag('tag1')).toStrictEqual([id1]);
    expect(tagsService.getItemsPerTag('tag2')).toStrictEqual([]);
    expect(tagsService.getItemsPerTag('tag3')).toStrictEqual([id2]);
    expect(tagsService.getItemsPerTag('tag4')).toStrictEqual([id1, id2]);

    expect(localChangesService.getLocalChanges()).toHaveLength(2);
  });

  it(`should do nothing on rename tag if tag doesn't exist`, () => {
    const id1 = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
    tagsService.addItemTag(id1, 'tag1');
    tagsService.addItemTag(id1, 'tag2');
    const id2 = collectionService.addFolder(DEFAULT_NOTEBOOK_ID);
    tagsService.addItemTag(id2, 'tag2');
    tagsService.addItemTag(id2, 'tag3');

    tagsService.reBuildTags(DEFAULT_NOTEBOOK_ID);
    tagsService.renameTag('tag60', 'tag40');
    tagsService.reBuildTags(DEFAULT_NOTEBOOK_ID);

    expect([...collectionService.getItemTags(id1)]).toStrictEqual([
      'tag1',
      'tag2'
    ]);
    expect([...collectionService.getItemTags(id2)]).toStrictEqual([
      'tag2',
      'tag3'
    ]);

    expect(tagsService.getItemsPerTag('tag1')).toStrictEqual([id1]);
    expect(tagsService.getItemsPerTag('tag2')).toStrictEqual([id1, id2]);
    expect(tagsService.getItemsPerTag('tag3')).toStrictEqual([id2]);
  });
});

describe('to be sure', () => {
  it('should tag', () => {
    const _store = createStore().setTablesSchema({
      collection: {
        itemId: { type: 'string' },
        tags: { type: 'array' }
      }
    });
    _store.setRow('collection', '0', {
      itemId: '0',
      tags: ['tag1']
    });
    const tags = _store.getCell('collection', '0', 'tags');
    expect(tags).toEqual(['tag1']);
  });
});
