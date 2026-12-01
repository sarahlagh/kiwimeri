import { DEFAULT_NOTEBOOK_ID } from '@/constants';
import { space, spaceArchive, spaceDocContent } from '@/core/db/store';
import {
  SpaceArchiveTables,
  SpaceDocContentTables,
  SpaceTables
} from '@/core/db/store-constants';
import { CollectionItemType } from '@/domain/collection/collection';
import collectionService from '@/domain/collection/collection.service';
import { annotsService } from '@/domain/collection/doc-annotations.service';
import { resumeService } from '@/domain/collection/resume-state.service';
import { historyService } from '@/domain/history/history.service';
import { storageService } from '@/domain/space-merging/storage.service';
import { SpacePortableData } from '@/domain/space-merging/types';
import { LocalChangeType } from '@/domain/synchronization/local-changes';
import localChangesService from '@/domain/synchronization/local-changes.service';
import { userPrefs } from '@/domain/user-preferences/user-preferences.service';
import {
  adv,
  getNewContent,
  getNewParsedContent,
  setupTasksSheduleAndHistory,
  teardownTasksScheduleAndHistory
} from '@@/_setup/test.utils';
import {
  derivedStatesScenarios,
  getLocalSpaceDataForDerivedStateMatrix
} from './derived-state.matrix';

function initData() {
  const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
  adv(() =>
    collectionService.setItemLexicalContent(
      docId,
      JSON.parse(getNewContent('doc'))
    )
  );
  const noteId = annotsService.addNote(docId);
  adv(() => annotsService.edit(noteId, JSON.parse(getNewContent('annot'))));
  resumeService.setLastSelectedNote(docId, noteId);
  return { docId, noteId };
}

describe('storage service', () => {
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
  describe('import / restore raw collection json', () => {
    it('should throw if no schemaVersion and display_opts present', () => {
      expect(() =>
        storageService.restoreJson(JSON.stringify('invalid'))
      ).toThrow();
      expect(() => storageService.restoreJson(JSON.stringify({}))).toThrow();
      expect(() => storageService.restoreJson(JSON.stringify([]))).toThrow();
      expect(() =>
        storageService.restoreJson(JSON.stringify([{ wrongTable: {} }]))
      ).toThrow();
      expect(() =>
        storageService.restoreJson(
          JSON.stringify([
            {
              collection: {
                0: { display_opts: {} }
              }
            }
          ])
        )
      ).toThrow();
      expect(() =>
        storageService.restoreJson(
          JSON.stringify([
            {
              collection: {
                0: { settings: {} }
              }
            }
          ])
        )
      ).toThrow();
    });

    it('should import then restore without history and stats', () => {
      // create init data (1 doc 1 annot)
      const { docId, noteId } = initData();
      expect(space.getRowCount(SpaceTables.Stats)).toBe(1);

      // test export
      const exportedContent = storageService.exportJson(false);
      const exportedTables = JSON.parse(exportedContent)[0];
      expect(exportedTables[SpaceTables.Collection]).toBeDefined();
      expect(
        exportedTables[SpaceDocContentTables.CollectionContent]
      ).toBeDefined();
      expect(
        exportedTables[SpaceDocContentTables.CollectionContent][docId].plainText
      ).toBeUndefined(); // plainText is excluded
      expect(
        exportedTables[SpaceDocContentTables.CollectionContent][docId].content
      ).toBeDefined();
      expect(
        exportedTables[SpaceDocContentTables.CollectionContent][docId]
          .content_meta
      ).toBeDefined();
      expect(exportedTables[SpaceTables.Annotations]).toBeDefined();
      expect(
        exportedTables[SpaceDocContentTables.AnnotationContent]
      ).toBeDefined();
      expect(
        exportedTables[SpaceDocContentTables.AnnotationContent][noteId]
          .plainText
      ).toBeUndefined(); // plainText is excluded
      expect(
        exportedTables[SpaceDocContentTables.AnnotationContent][noteId].content
      ).toBeDefined();
      expect(
        exportedTables[SpaceDocContentTables.AnnotationContent][noteId]
          .content_meta
      ).toBeDefined();
      expect(exportedTables[SpaceArchiveTables.History]).toBeUndefined();
      expect(exportedTables[SpaceArchiveTables.HistoryContent]).toBeUndefined();
      expect(exportedTables[SpaceTables.Stats]).toBeUndefined();
      expect(spaceArchive.getRowCount(SpaceArchiveTables.HistoryContent)).toBe(
        2
      );

      // del data to test restore
      storageService.resetSpace();
      userPrefs.set('historyIdleTime', 0);
      userPrefs.set('statsEnabled', true);
      localChangesService.clear();

      storageService.restoreJson(exportedContent);

      expect(space.getRowCount(SpaceTables.Collection)).toBe(2);
      expect(space.getRowCount(SpaceTables.Annotations)).toBe(1);
      expect(space.getRowCount(SpaceTables.ProjectedState)).toBe(2);
      expect(space.getRowCount(SpaceTables.CollectionItemView)).toBe(1);
      expect(space.getRowCount(SpaceTables.AnnotationView)).toBe(1);
      expect(space.getRowCount(SpaceTables.LocalChanges)).toBe(2);
      expect(space.getRowCount(SpaceTables.ResumeState)).toBe(0);
      expect(
        spaceDocContent.getRowCount(SpaceDocContentTables.CollectionContent)
      ).toBe(1);
      expect(collectionService.getDocumentPlainText(docId)).toBe('doc');
      expect(
        spaceDocContent.getRowCount(SpaceDocContentTables.AnnotationContent)
      ).toBe(1);
      expect(annotsService.getPreview(noteId)).toBe('annot');
      expect(spaceArchive.getRowCount(SpaceArchiveTables.History)).toBe(1);
      expect(spaceArchive.getRowCount(SpaceArchiveTables.HistoryContent)).toBe(
        1
      );
      expect(space.getRowCount(SpaceTables.Stats)).toBe(1);

      const localChanges = localChangesService.getLocalChanges();
      expect(localChanges).toHaveLength(2);
      expect(localChanges[0].change).toBe(LocalChangeType.add);
      expect(localChanges[0].itemId).toBe(noteId);
      expect(localChanges[1].change).toBe(LocalChangeType.add);
      expect(localChanges[1].itemId).toBe(docId);
    });

    it('should import then restore with history and stats', () => {
      // create init data (1 doc 1 annot)
      const { docId, noteId } = initData();

      // test export
      const exportedContent = storageService.exportJson(true);
      const exportedTables = JSON.parse(exportedContent)[0];
      expect(exportedTables[SpaceTables.Collection]).toBeDefined();
      expect(exportedTables[SpaceTables.Annotations]).toBeDefined();
      expect(exportedTables[SpaceArchiveTables.History]).toBeDefined();
      expect(exportedTables[SpaceArchiveTables.HistoryContent]).toBeDefined();
      expect(exportedTables[SpaceTables.Stats]).toBeDefined();
      expect(spaceArchive.getRowCount(SpaceArchiveTables.History)).toBe(2);
      expect(spaceArchive.getRowCount(SpaceArchiveTables.HistoryContent)).toBe(
        2
      );

      // del data to test restore
      storageService.resetSpace();
      userPrefs.set('historyIdleTime', 0);
      userPrefs.set('statsEnabled', true);
      localChangesService.clear();

      storageService.restoreJson(exportedContent);

      expect(space.getRowCount(SpaceTables.Collection)).toBe(2);
      expect(space.getRowCount(SpaceTables.Annotations)).toBe(1);
      expect(space.getRowCount(SpaceTables.ProjectedState)).toBe(2);
      expect(space.getRowCount(SpaceTables.CollectionItemView)).toBe(1);
      expect(space.getRowCount(SpaceTables.AnnotationView)).toBe(1);
      expect(space.getRowCount(SpaceTables.LocalChanges)).toBe(2);
      expect(space.getRowCount(SpaceTables.ResumeState)).toBe(0);
      expect(
        spaceDocContent.getRowCount(SpaceDocContentTables.CollectionContent)
      ).toBe(1);
      expect(
        spaceDocContent.getRowCount(SpaceDocContentTables.AnnotationContent)
      ).toBe(1);
      expect(spaceArchive.getRowCount(SpaceArchiveTables.History)).toBe(3); // +1
      expect(spaceArchive.getRowCount(SpaceArchiveTables.HistoryContent)).toBe(
        2
      );
      expect(space.getRowCount(SpaceTables.Stats)).toBe(1); // unchanged

      const localChanges = localChangesService.getLocalChanges();
      expect(localChanges).toHaveLength(2);
      expect(localChanges[0].change).toBe(LocalChangeType.add);
      expect(localChanges[0].itemId).toBe(noteId);
      expect(localChanges[1].change).toBe(LocalChangeType.add);
      expect(localChanges[1].itemId).toBe(docId);
    });

    it('should handle updated rows without history and stats', () => {
      // create init data (1 doc 1 annot)
      const { docId } = initData();
      const exportedContent = storageService.exportJson(false);
      localChangesService.clear();

      // update collection, leave annot untouched
      collectionService.setItemTitle(docId, 'new title');
      expect(spaceArchive.getRowCount(SpaceArchiveTables.History)).toBe(2);
      expect(localChangesService.getLocalChanges()).toHaveLength(1);

      storageService.restoreJson(exportedContent); // reverts change

      expect(space.getRowCount(SpaceTables.Collection)).toBe(2);
      expect(space.getRowCount(SpaceTables.Annotations)).toBe(1);
      expect(space.getRowCount(SpaceTables.ProjectedState)).toBe(2);
      expect(space.getRowCount(SpaceTables.CollectionItemView)).toBe(1);
      expect(space.getRowCount(SpaceTables.AnnotationView)).toBe(1);
      expect(space.getRowCount(SpaceTables.LocalChanges)).toBe(0);
      expect(space.getRowCount(SpaceTables.ResumeState)).toBe(0);
      expect(
        spaceDocContent.getRowCount(SpaceDocContentTables.CollectionContent)
      ).toBe(1);
      expect(
        spaceDocContent.getRowCount(SpaceDocContentTables.AnnotationContent)
      ).toBe(1);
      expect(spaceArchive.getRowCount(SpaceArchiveTables.History)).toBe(2); // unchanged
      expect(spaceArchive.getRowCount(SpaceArchiveTables.HistoryContent)).toBe(
        2
      );
      expect(space.getRowCount(SpaceTables.Stats)).toBe(1);

      expect(localChangesService.getLocalChanges()).toHaveLength(0);
    });

    it('should handle deleted rows without history and stats', () => {
      // create init data (1 doc 1 annot)
      initData();
      localChangesService.clear();
      const exportedContent = storageService.exportJson(false);

      // update collection, leave annot untouched
      const docId2 = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      expect(spaceArchive.getRowCount(SpaceArchiveTables.History)).toBe(3);
      expect(localChangesService.getLocalChanges()).toHaveLength(1);

      storageService.restoreJson(exportedContent);

      expect(space.getRowCount(SpaceTables.Collection)).toBe(2);
      expect(space.getRowCount(SpaceTables.Annotations)).toBe(1);
      expect(space.getRowCount(SpaceTables.ProjectedState)).toBe(2);
      expect(space.getRowCount(SpaceTables.CollectionItemView)).toBe(1);
      expect(space.getRowCount(SpaceTables.AnnotationView)).toBe(1);
      expect(space.getRowCount(SpaceTables.LocalChanges)).toBe(0);
      expect(space.getRowCount(SpaceTables.ResumeState)).toBe(0);
      expect(
        spaceDocContent.getRowCount(SpaceDocContentTables.CollectionContent)
      ).toBe(1);
      expect(
        spaceDocContent.getRowCount(SpaceDocContentTables.AnnotationContent)
      ).toBe(1);
      expect(spaceArchive.getRowCount(SpaceArchiveTables.History)).toBe(4); // + 1 deleted
      expect(historyService.getLatestVersion(docId2)?.op).toBe('deleted');
      expect(spaceArchive.getRowCount(SpaceArchiveTables.HistoryContent)).toBe(
        3
      );
      expect(space.getRowCount(SpaceTables.Stats)).toBe(1);
      expect(localChangesService.getLocalChanges()).toHaveLength(0);
    });

    it('should handle updated rows with history and stats', () => {
      // create init data (1 doc 1 annot)
      const { docId } = initData();
      localChangesService.clear();
      const exportedContent = storageService.exportJson(true);

      // update collection, leave annot untouched
      collectionService.setItemTitle(docId, 'new title');
      expect(spaceArchive.getRowCount(SpaceArchiveTables.History)).toBe(2);
      expect(localChangesService.getLocalChanges()).toHaveLength(1);

      storageService.restoreJson(exportedContent);

      expect(space.getRowCount(SpaceTables.Collection)).toBe(2);
      expect(space.getRowCount(SpaceTables.Annotations)).toBe(1);
      expect(space.getRowCount(SpaceTables.ProjectedState)).toBe(2);
      expect(space.getRowCount(SpaceTables.CollectionItemView)).toBe(1);
      expect(space.getRowCount(SpaceTables.AnnotationView)).toBe(1);
      expect(space.getRowCount(SpaceTables.LocalChanges)).toBe(0);
      expect(space.getRowCount(SpaceTables.ResumeState)).toBe(0);
      expect(
        spaceDocContent.getRowCount(SpaceDocContentTables.CollectionContent)
      ).toBe(1);
      expect(
        spaceDocContent.getRowCount(SpaceDocContentTables.AnnotationContent)
      ).toBe(1);
      expect(spaceArchive.getRowCount(SpaceArchiveTables.History)).toBe(2); // unchanged
      expect(spaceArchive.getRowCount(SpaceArchiveTables.HistoryContent)).toBe(
        2
      );
      expect(space.getRowCount(SpaceTables.Stats)).toBe(1);
      expect(localChangesService.getLocalChanges()).toHaveLength(0);
    });

    it('should handle deleted rows with history and stats', () => {
      // create init data (1 doc 1 annot)
      initData();
      localChangesService.clear();
      expect(spaceArchive.getRowCount(SpaceArchiveTables.History)).toBe(2);
      const exportedContent = storageService.exportJson(true);

      // update collection, leave annot untouched
      const docId2 = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      expect(spaceArchive.getRowCount(SpaceArchiveTables.History)).toBe(3);
      expect(space.getRowCount(SpaceTables.ProjectedState)).toBe(3);
      expect(space.getRowCount(SpaceTables.CollectionItemView)).toBe(2);
      resumeService.setLastSelectedNote(docId2, 'id');
      expect(space.getRowCount(SpaceTables.ResumeState)).toBe(3);
      expect(localChangesService.getLocalChanges()).toHaveLength(1);

      storageService.restoreJson(exportedContent);

      expect(space.getRowCount(SpaceTables.Collection)).toBe(2);
      expect(space.getRowCount(SpaceTables.Annotations)).toBe(1);
      expect(space.getRowCount(SpaceTables.ProjectedState)).toBe(2);
      expect(space.getRowCount(SpaceTables.CollectionItemView)).toBe(1);
      expect(space.getRowCount(SpaceTables.AnnotationView)).toBe(1);
      expect(space.getRowCount(SpaceTables.LocalChanges)).toBe(0);
      expect(space.getRowCount(SpaceTables.ResumeState)).toBe(0);
      expect(
        spaceDocContent.getRowCount(SpaceDocContentTables.CollectionContent)
      ).toBe(1);
      expect(
        spaceDocContent.getRowCount(SpaceDocContentTables.AnnotationContent)
      ).toBe(1);
      expect(spaceArchive.getRowCount(SpaceArchiveTables.History)).toBe(2);
      expect(historyService.getLatestVersion(docId2)).toBeUndefined();
      expect(spaceArchive.getRowCount(SpaceArchiveTables.HistoryContent)).toBe(
        2
      );
      expect(space.getRowCount(SpaceTables.Stats)).toBe(1);
      expect(localChangesService.getLocalChanges()).toHaveLength(0);
    });
  });

  describe('import / restore raw collection json with remaining local changes', () => {
    it('should create local changes for added items', () => {
      // create init data (1 doc 1 annot)
      const { docId } = initData();
      const exportedContent = storageService.exportJson(true); // content is 'doc'
      collectionService.deleteItem(docId);
      localChangesService.clear();

      // restore
      storageService.restoreJson(exportedContent);

      const changes = localChangesService.getLocalChanges();
      expect(changes).toHaveLength(1);
      expect(changes[0].change).toBe(LocalChangeType.add);
      expect(changes[0].itemId).toBe(docId);
    });

    it('should create local changes for added annots', () => {
      // create init data (1 doc 1 annot)
      const { noteId } = initData();
      const exportedContent = storageService.exportJson(true); // content is 'doc'
      annotsService.delete(noteId);
      localChangesService.clear();

      // restore
      storageService.restoreJson(exportedContent);

      const changes = localChangesService.getLocalChanges();
      expect(changes).toHaveLength(1);
      expect(changes[0].change).toBe(LocalChangeType.add);
      expect(changes[0].itemId).toBe(noteId);
    });

    it('should create local changes for deleted items', () => {
      // create init data (1 doc 1 annot)
      initData();
      const exportedContent = storageService.exportJson(true); // content is 'doc'
      const docId2 = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      localChangesService.clear();

      // restore
      storageService.restoreJson(exportedContent);

      const changes = localChangesService.getLocalChanges();
      expect(changes).toHaveLength(1);
      expect(changes[0].change).toBe(LocalChangeType.delete);
      expect(changes[0].itemId).toBe(docId2);
    });

    it('should create local changes for deleted annots', () => {
      // create init data (1 doc 1 annot)
      const { docId } = initData();
      const exportedContent = storageService.exportJson(true); // content is 'doc'
      const noteId2 = annotsService.addNote(docId);
      localChangesService.clear();

      // restore
      storageService.restoreJson(exportedContent);

      const changes = localChangesService.getLocalChanges();
      expect(changes).toHaveLength(1);
      expect(changes[0].change).toBe(LocalChangeType.delete);
      expect(changes[0].itemId).toBe(noteId2);
    });

    it('should create local changes for updated fields on items', () => {
      // create init data (1 doc 1 annot)
      const { docId } = initData();
      const exportedContent = storageService.exportJson(true); // content is 'doc'
      collectionService.setItemLexicalContent(
        docId,
        getNewParsedContent('test 1')
      );
      localChangesService.clear();

      // restore
      storageService.restoreJson(exportedContent);

      const changes = localChangesService.getLocalChanges();
      expect(changes).toHaveLength(1);
      expect(changes[0].change).toBe(LocalChangeType.update);
      expect(changes[0].field).toBe('content');
      expect(changes[0].itemId).toBe(docId);
    });

    it('should create local changes for updated fields on annots', () => {
      // create init data (1 doc 1 annot)
      const { noteId } = initData();
      const exportedContent = storageService.exportJson(true); // content is 'doc'
      annotsService.edit(noteId, getNewParsedContent('test 1'));
      localChangesService.clear();

      // restore
      storageService.restoreJson(exportedContent);

      const changes = localChangesService.getLocalChanges();
      expect(changes).toHaveLength(1);
      expect(changes[0].change).toBe(LocalChangeType.update);
      expect(changes[0].field).toBe('content');
      expect(changes[0].itemId).toBe(noteId);
    });

    it('should not reset local changes for added items', () => {
      // create init data (1 doc 1 annot)
      initData();
      localChangesService.clear();
      const folId = collectionService.addFolder(DEFAULT_NOTEBOOK_ID);
      const exportedContent = storageService.exportJson(true);

      storageService.restoreJson(exportedContent);

      const changes = localChangesService.getLocalChanges();
      expect(changes).toHaveLength(1);
      expect(changes[0].change).toBe(LocalChangeType.add);
      expect(changes[0].itemId).toBe(folId);
    });

    it('should not reset local changes for added annots', () => {
      // create init data (1 doc 1 annot)
      const { docId } = initData();
      localChangesService.clear();
      const noteId2 = annotsService.addNote(docId);
      const exportedContent = storageService.exportJson(true);

      storageService.restoreJson(exportedContent);

      const changes = localChangesService.getLocalChanges();
      expect(changes).toHaveLength(1);
      expect(changes[0].change).toBe(LocalChangeType.add);
      expect(changes[0].itemId).toBe(noteId2);
    });

    it('should not reset local changes for deleted items', () => {
      // create init data (1 doc 1 annot)
      const { docId } = initData();
      localChangesService.clear();
      collectionService.deleteItem(docId);
      const exportedContent = storageService.exportJson(true);

      storageService.restoreJson(exportedContent);

      const changes = localChangesService.getLocalChanges();
      expect(changes).toHaveLength(1);
      expect(changes[0].change).toBe(LocalChangeType.delete);
      expect(changes[0].itemId).toBe(docId);
    });

    it('should not reset local changes for deleted annots', () => {
      // create init data (1 doc 1 annot)
      const { noteId } = initData();
      localChangesService.clear();
      annotsService.delete(noteId);
      const exportedContent = storageService.exportJson(true);

      storageService.restoreJson(exportedContent);

      const changes = localChangesService.getLocalChanges();
      expect(changes).toHaveLength(1);
      expect(changes[0].change).toBe(LocalChangeType.delete);
      expect(changes[0].itemId).toBe(noteId);
    });

    it('should not reset local changes for updated fields on items', () => {
      // create init data (1 doc 1 annot)
      const { docId } = initData();
      localChangesService.clear();
      collectionService.setItemLexicalContent(
        docId,
        getNewParsedContent('test 1')
      );
      const exportedContent = storageService.exportJson(true); // content is 'doc'

      // restore
      storageService.restoreJson(exportedContent);

      const changes = localChangesService.getLocalChanges();
      expect(changes).toHaveLength(1);
      expect(changes[0].change).toBe(LocalChangeType.update);
      expect(changes[0].field).toBe('content');
      expect(changes[0].itemId).toBe(docId);
    });

    it('should create local changes for updated fields on annots both on local and json', () => {
      // create init data (1 doc 1 annot)
      const { noteId } = initData();
      localChangesService.clear();
      annotsService.edit(noteId, getNewParsedContent('test 1'));
      const exportedContent = storageService.exportJson(true); // content is 'doc'

      // restore
      storageService.restoreJson(exportedContent);

      const changes = localChangesService.getLocalChanges();
      expect(changes).toHaveLength(1);
      expect(changes[0].change).toBe(LocalChangeType.update);
      expect(changes[0].field).toBe('content');
      expect(changes[0].itemId).toBe(noteId);
    });

    it('should not cancel local changes for updated fields on items', () => {
      // create init data (1 doc 1 annot)
      const { docId } = initData();
      localChangesService.clear();
      collectionService.setItemLexicalContent(
        docId,
        getNewParsedContent('test 1')
      );
      const exportedContent = storageService.exportJson(true); // content is 'doc'

      // restore
      const newJson = JSON.parse(exportedContent);
      newJson[0].collection[docId].content = getNewContent('test 2');
      storageService.restoreJson(JSON.stringify(newJson));

      const changes = localChangesService.getLocalChanges();
      expect(changes).toHaveLength(1);
      expect(changes[0].change).toBe(LocalChangeType.update);
      expect(changes[0].field).toBe('content');
      expect(changes[0].itemId).toBe(docId);

      localChangesService.reset(changes[0].id);
      expect(collectionService.getDocumentPlainText(docId)).toBe('doc');
    });
  });

  describe('diff table', () => {
    it('should return nothing for unchanged empty spaces', () => {
      const emptySpace: SpacePortableData = {
        items: {},
        annots: {},
        userPrefs: {},
        lastChange: 0,
        schemaVersion: 0
      };

      expect(
        storageService.afterMergeChanges(
          emptySpace,
          structuredClone(emptySpace)
        )
      ).toHaveLength(0);
    });

    it('should return nothing for unchanged spaces', () => {
      const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      collectionService.addFolder(DEFAULT_NOTEBOOK_ID);
      annotsService.addNote(docId);

      const data = storageService.getSpaceRepresentation();

      expect(
        storageService.afterMergeChanges(data, structuredClone(data))
      ).toHaveLength(0);
    });

    it('should handle added rows', () => {
      storageService.resetSpace();
      const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      collectionService.addFolder(DEFAULT_NOTEBOOK_ID);
      annotsService.addNote(docId);
      const dataAfter = storageService.getSpaceRepresentation();

      storageService.resetSpace();

      const dataBefore = storageService.getSpaceRepresentation();
      const changes = storageService.afterMergeChanges(dataAfter, dataBefore);
      expect(changes).toHaveLength(3);
      expect(changes.every(ch => ch.change === LocalChangeType.add)).toBe(true);
      expect(changes.every(ch => ch.id !== DEFAULT_NOTEBOOK_ID)).toBe(true);
    });

    it('should handle conflict rows', () => {
      storageService.resetSpace();
      const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      space.setCell(SpaceTables.Collection, docId, 'conflictId', 'other-id');
      collectionService.addFolder(DEFAULT_NOTEBOOK_ID);
      annotsService.addNote(docId);
      const dataAfter = storageService.getSpaceRepresentation();

      storageService.resetSpace();

      const dataBefore = storageService.getSpaceRepresentation();
      const changes = storageService.afterMergeChanges(dataAfter, dataBefore);
      expect(changes).toHaveLength(2);
      expect(changes.every(ch => ch.change === LocalChangeType.add)).toBe(true);
      expect(changes.every(ch => ch.id !== DEFAULT_NOTEBOOK_ID)).toBe(true);
      expect(changes.every(ch => ch.type !== CollectionItemType.document)).toBe(
        true
      );
    });

    it('should handle deleted rows', () => {
      storageService.resetSpace();
      const dataAfter = storageService.getSpaceRepresentation();

      const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      collectionService.addFolder(DEFAULT_NOTEBOOK_ID);
      annotsService.addNote(docId);
      const dataBefore = storageService.getSpaceRepresentation();

      const changes = storageService.afterMergeChanges(dataAfter, dataBefore);
      expect(changes).toHaveLength(3);
      expect(changes.every(ch => ch.change === LocalChangeType.delete)).toBe(
        true
      );
      expect(changes.every(ch => ch.id !== DEFAULT_NOTEBOOK_ID)).toBe(true);
    });

    it('should handle updated items', () => {
      storageService.resetSpace();
      const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      collectionService.addFolder(DEFAULT_NOTEBOOK_ID);
      annotsService.addNote(docId);
      const dataBefore = storageService.getSpaceRepresentation();
      localChangesService.clear();
      collectionService.setItemLexicalContent(
        docId,
        getNewParsedContent('test')
      );

      const changes = storageService.afterMergeChanges(
        storageService.getSpaceRepresentation(),
        dataBefore
      );

      expect(changes).toHaveLength(1);
      expect(changes[0]).toEqual({
        id: docId,
        type: CollectionItemType.document,
        change: LocalChangeType.update,
        on: SpaceTables.Collection,
        field: 'content',
        updatedAt: Date.now()
      });
    });

    it('should handle updated annots', () => {
      storageService.resetSpace();
      const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      collectionService.addFolder(DEFAULT_NOTEBOOK_ID);
      const noteId = annotsService.addNote(docId);
      const dataBefore = storageService.getSpaceRepresentation();
      localChangesService.clear();
      annotsService.edit(noteId, getNewParsedContent('test'));

      const changes = storageService.afterMergeChanges(
        storageService.getSpaceRepresentation(),
        dataBefore
      );

      expect(changes).toHaveLength(1);
      expect(changes[0]).toEqual({
        id: noteId,
        type: 'note',
        change: LocalChangeType.update,
        on: SpaceTables.Annotations,
        field: 'content',
        updatedAt: Date.now()
      });
    });

    it('should handle updated user prefs', () => {
      storageService.resetSpace();
      userPrefs.set('maxHistoryPerDoc', 100);
      const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      collectionService.addFolder(DEFAULT_NOTEBOOK_ID);
      annotsService.addNote(docId);
      const dataBefore = storageService.getSpaceRepresentation();
      localChangesService.clear();
      userPrefs.set('maxHistoryPerDoc', 50);

      const changes = storageService.afterMergeChanges(
        storageService.getSpaceRepresentation(),
        dataBefore
      );

      expect(changes).toHaveLength(1);
      expect(changes[0]).toEqual({
        id: 'maxHistoryPerDoc',
        type: undefined,
        change: LocalChangeType.update,
        on: SpaceTables.UserPreference,
        field: 'value',
        updatedAt: Date.now()
      });
    });
  });

  describe('should handle all derived states after restore json', () => {
    derivedStatesScenarios.forEach(scenario => {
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
  });
});
