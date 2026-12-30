import { DEFAULT_NOTEBOOK_ID, ROOT_COLLECTION } from '@/constants';
import { space } from '@/core/db/store';
import { SpaceTables } from '@/core/db/store-constants';
import { Id } from 'tinybase/with-schemas';
import {
  browserModes,
  DocumentResumeState,
  RootResumeState,
  SerializedSelection
} from './resume-state';

const RS = SpaceTables.ResumeState;

class ResumeStateService {
  public setLastSelection(
    docId: Id,
    lastSelection: SerializedSelection | null
  ) {
    if (!lastSelection) {
      space.delCell(RS, docId, 'lastSelection');
    } else {
      space.setCell(RS, docId, 'lastSelection', lastSelection);
    }
  }

  public setLastSelectedNote(docId: Id, noteId: Id | null) {
    if (!noteId) {
      space.delCell(RS, docId, 'lastSelectedNoteId');
    } else {
      space.setCell(RS, docId, 'lastSelectedNoteId', noteId);
    }
  }

  public setRootLastDocument(docId: Id | null | undefined) {
    if (!docId) {
      space.delCell(RS, ROOT_COLLECTION, 'lastDocument');
    } else {
      space.setCell(RS, ROOT_COLLECTION, 'lastDocument', docId);
    }
  }

  public setRootLastFolder(folder: Id) {
    space.setCell(RS, ROOT_COLLECTION, 'lastFolder', folder);
  }

  public setRootBrowserMode(browserMode: number) {
    space.setCell(RS, ROOT_COLLECTION, 'browserMode', browserMode);
  }

  public setNextRootBrowserMode(modeIdx: number) {
    let idx = modeIdx + 1;
    if (idx === browserModes.length) idx = 0;
    space.setCell(RS, ROOT_COLLECTION, 'browserMode', idx);
  }

  public getDocumentResumeState(docId: Id): DocumentResumeState | null {
    if (!space.hasRow(RS, docId)) {
      return null;
    }
    return space.getRow(RS, docId) as DocumentResumeState;
  }

  public hasRootLastFolder() {
    return space.hasCell(RS, ROOT_COLLECTION, 'lastFolder');
  }

  public getRootResumeState(): RootResumeState {
    // notebooks checked on app init, trust it
    return space.getRow(RS, ROOT_COLLECTION) as RootResumeState;
  }

  public getRootLastFolder() {
    // checked on app init, trust it
    return (
      space.getCell(RS, ROOT_COLLECTION, 'lastFolder') || DEFAULT_NOTEBOOK_ID
    );
  }

  public getRootLastDocument() {
    if (!space.hasRow(RS, ROOT_COLLECTION)) {
      return null;
    }
    return space.getCell(RS, ROOT_COLLECTION, 'lastDocument');
  }
}

export const resumeService = new ResumeStateService();
