import { DEFAULT_NOTEBOOK_ID } from '@/constants';
import collectionService from '@/domain/collection/collection.service';
import { annotsService } from '@/domain/collection/doc-annotations.service';
import { resumeService } from '@/domain/collection/resume-state.service';
import { NotesBrowser } from '@/features/collection-notes-ui';
import fetchNotesQuery from '@/features/collection-notes-ui/queries/fetchNotesQuery';
import { getNewContent } from '@@/_setup/test.utils';
import { describe, expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import {
  getAddBtn,
  getContentEditor,
  getCreateANoteNote,
  getCreatedAtNoteInfo,
  getDeleteNoteBtn,
  getNotePreview,
  getSelectANoteNote,
  getSortFilterBtn,
  getSortSwitchDirectionBtn,
  getSwitchNoteInfoBtn,
  getToggleActionsBtn,
  getUpdatedAtNoteInfo
} from './NotesBrowser.locators';

import { space } from '@/core/db/store';
import { SpaceTables } from '@/core/db/store-constants';
import { deviceSettings } from '@/domain/device-settings/device-settings.service';
import NoteActions from '@/features/collection-notes-ui/components/NotesActions';
import '@/features/collection-notes-ui/components/NotesBrowser.scss';
import BottomSheet from '@/shared/containers/BottomSheet';
import { TestingProvider } from '../../TestingProvider';

describe('NotesBrowser', () => {
  test('renders an empty notes browser', async () => {
    const screen = await render(<NotesBrowser id="0" />, {
      wrapper: TestingProvider
    });
    await expect.element(getSelectANoteNote(screen)).toBeInTheDocument();
    await expect.element(getCreateANoteNote(screen)).toBeInTheDocument();
    await expect.element(getAddBtn(screen)).toBeInTheDocument();
    await expect.element(getSortFilterBtn(screen)).toBeInTheDocument();
  });

  test('creates a note from an empty browser', async () => {
    const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);

    const screen = await render(<NotesBrowser id={docId} />, {
      wrapper: TestingProvider
    });
    await expect.element(getAddBtn(screen)).toBeInTheDocument();
    await expect.element(getNotePreview(screen, '')).not.toBeInTheDocument();
    await expect.element(getContentEditor(screen)).not.toBeInTheDocument();

    await getAddBtn(screen).click();

    expect(fetchNotesQuery.getResults({ parentId: docId })).toHaveLength(1);

    await expect.element(getNotePreview(screen, '')).toBeInTheDocument();
    await expect.element(getContentEditor(screen)).toBeInTheDocument();
    await expect.element(getAddBtn(screen)).toBeInTheDocument();

    expect(
      resumeService.getDocumentResumeState(docId)?.lastSelectedNoteId
    ).toBeDefined();
  });

  test('renders a non-empty notes browser', async () => {
    const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
    const note1 = annotsService.addNote(docId);
    annotsService.edit(note1, JSON.parse(getNewContent('test 1')));
    const note2 = annotsService.addNote(docId);
    annotsService.edit(note2, JSON.parse(getNewContent('test 2')));

    const screen = await render(<NotesBrowser id={docId} />, {
      wrapper: TestingProvider
    });
    await expect.element(getSelectANoteNote(screen)).toBeInTheDocument();
    await expect.element(getCreateANoteNote(screen)).not.toBeInTheDocument();
    await expect.element(getAddBtn(screen)).toBeInTheDocument();
    await expect.element(getSortFilterBtn(screen)).toBeInTheDocument();

    await expect.element(getNotePreview(screen, 'test 1')).toBeInTheDocument();
    await expect.element(getNotePreview(screen, 'test 2')).toBeInTheDocument();

    await expect.element(getContentEditor(screen)).not.toBeInTheDocument();
  });

  test('opens the last selected note on render', async () => {
    const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
    const note1 = annotsService.addNote(docId);
    annotsService.edit(note1, JSON.parse(getNewContent('test 1')));
    const note2 = annotsService.addNote(docId);
    annotsService.edit(note2, JSON.parse(getNewContent('test 2')));
    resumeService.setLastSelectedNote(docId, note1);

    const screen = await render(<NotesBrowser id={docId} />, {
      wrapper: TestingProvider
    });
    await expect.element(getSelectANoteNote(screen)).not.toBeInTheDocument();
    await expect.element(getCreateANoteNote(screen)).not.toBeInTheDocument();
    await expect.element(getAddBtn(screen)).toBeInTheDocument();
    await expect.element(getSortFilterBtn(screen)).toBeInTheDocument();

    await expect.element(getNotePreview(screen, 'test 1')).toBeInTheDocument();
    await expect.element(getNotePreview(screen, 'test 2')).toBeInTheDocument();

    await expect
      .element(getNotePreview(screen, 'test 1'))
      .toHaveAttribute('disabled');
    await expect
      .element(getNotePreview(screen, 'test 2'))
      .not.toHaveAttribute('disabled');

    await expect.element(getContentEditor(screen)).toBeInTheDocument();
    await expect.element(getContentEditor(screen)).toHaveTextContent('test 1');
  });

  test('select another existing note', async () => {
    const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
    const note1 = annotsService.addNote(docId);
    annotsService.edit(note1, JSON.parse(getNewContent('test 1')));
    const note2 = annotsService.addNote(docId);
    annotsService.edit(note2, JSON.parse(getNewContent('test 2')));
    resumeService.setLastSelectedNote(docId, note1);

    const screen = await render(<NotesBrowser id={docId} />, {
      wrapper: TestingProvider
    });

    await expect.element(getNotePreview(screen, 'test 1')).toBeInTheDocument();
    await expect.element(getNotePreview(screen, 'test 2')).toBeInTheDocument();
    await expect
      .element(getNotePreview(screen, 'test 1'))
      .toHaveAttribute('disabled');
    await expect
      .element(getNotePreview(screen, 'test 2'))
      .not.toHaveAttribute('disabled');
    await expect.element(getContentEditor(screen)).toBeInTheDocument();
    await expect.element(getContentEditor(screen)).toHaveTextContent('test 1');

    await (getNotePreview(screen, 'test 2').element() as HTMLElement).click();

    await expect
      .element(getNotePreview(screen, 'test 1'))
      .not.toHaveAttribute('disabled');
    await expect
      .element(getNotePreview(screen, 'test 2'))
      .toHaveAttribute('disabled');
    await expect.element(getContentEditor(screen)).toHaveTextContent('test 2');
  });

  test('toggle note info', async () => {
    vi.useFakeTimers();
    const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
    const note1 = annotsService.addNote(docId);
    vi.advanceTimersByTime(100);
    annotsService.edit(note1, JSON.parse(getNewContent('test 1')));
    resumeService.setLastSelectedNote(docId, note1);
    vi.useRealTimers();
    const noteInfo = annotsService.getAnnotInfo(note1);

    const screen = await render(
      <BottomSheet>
        <NotesBrowser id={docId} />
      </BottomSheet>,
      {
        wrapper: TestingProvider
      }
    );
    await expect.element(getSelectANoteNote(screen)).not.toBeInTheDocument();
    await expect.element(getCreateANoteNote(screen)).not.toBeInTheDocument();
    await expect.element(getContentEditor(screen)).toHaveTextContent('test 1');

    await expect.element(getToggleActionsBtn(screen)).toBeInTheDocument();
    await expect.element(getSwitchNoteInfoBtn(screen)).not.toBeInTheDocument();
    await expect
      .element(getCreatedAtNoteInfo(screen, noteInfo.createdAt))
      .not.toBeInTheDocument();

    await getToggleActionsBtn(screen).click();

    await expect.element(getSwitchNoteInfoBtn(screen)).toBeInTheDocument();
    await expect
      .element(getCreatedAtNoteInfo(screen, noteInfo.createdAt))
      .toBeInTheDocument();
    await expect
      .element(getUpdatedAtNoteInfo(screen, noteInfo.updatedAt))
      .not.toBeInTheDocument();

    await getSwitchNoteInfoBtn(screen).click();
    await expect
      .element(getCreatedAtNoteInfo(screen, noteInfo.createdAt))
      .not.toBeInTheDocument();
    await expect
      .element(getUpdatedAtNoteInfo(screen, noteInfo.updatedAt))
      .toBeInTheDocument();
  });

  test('delete the selected note', async () => {
    const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
    const note1 = annotsService.addNote(docId);
    annotsService.edit(note1, JSON.parse(getNewContent('test 1')));
    const note2 = annotsService.addNote(docId);
    annotsService.edit(note2, JSON.parse(getNewContent('test 2')));
    resumeService.setLastSelectedNote(docId, note1);

    const screen = await render(
      <BottomSheet>
        <NotesBrowser id={docId} />
      </BottomSheet>,
      {
        wrapper: TestingProvider
      }
    );
    await expect.element(getSelectANoteNote(screen)).not.toBeInTheDocument();
    await expect.element(getCreateANoteNote(screen)).not.toBeInTheDocument();
    await expect.element(getAddBtn(screen)).toBeInTheDocument();
    await expect.element(getSortFilterBtn(screen)).toBeInTheDocument();
    await expect.element(getContentEditor(screen)).toBeInTheDocument();
    await expect.element(getContentEditor(screen)).toHaveTextContent('test 1');

    await expect.element(getToggleActionsBtn(screen)).toBeInTheDocument();
    await expect.element(getDeleteNoteBtn(screen)).not.toBeInTheDocument();

    await getToggleActionsBtn(screen).click();
    await expect.element(getDeleteNoteBtn(screen)).toBeInTheDocument();

    await getDeleteNoteBtn(screen).click();

    await expect
      .element(screen.locator.getByText('Are you sure?'))
      .toBeInTheDocument();
    const confirmButton = screen.locator.getByRole('button', {
      name: 'Confirm'
    });
    await expect.element(confirmButton).toBeInTheDocument();

    await confirmButton.click();

    // note deleted
    await expect.element(getSelectANoteNote(screen)).toBeInTheDocument();
    await expect
      .element(getNotePreview(screen, 'test 1'))
      .not.toBeInTheDocument();
    await expect.element(getNotePreview(screen, 'test 2')).toBeInTheDocument();

    expect(annotsService.getContent(note1)).toBe('');
    expect(annotsService.getPreview(note1)).toBe('');
  });

  test('change notes sort order', async () => {
    const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
    const note1 = annotsService.addNote(docId);
    space.setCell(SpaceTables.Annotations, note1, 'order', 0);
    annotsService.edit(note1, JSON.parse(getNewContent('test 1')));
    const note2 = annotsService.addNote(docId);
    space.setCell(SpaceTables.Annotations, note2, 'order', 3);
    annotsService.edit(note2, JSON.parse(getNewContent('test 2')));
    const note3 = annotsService.addNote(docId);
    space.setCell(SpaceTables.Annotations, note3, 'order', 1);
    annotsService.edit(note3, JSON.parse(getNewContent('test 3')));

    const screen = await render(<NotesBrowser id={docId} />, {
      wrapper: TestingProvider
    });

    // test sort order
    const itemsBefore = document.querySelectorAll('ion-item');
    expect(itemsBefore[0]).toHaveTextContent('test 1');
    expect(itemsBefore[1]).toHaveTextContent('test 2');
    expect(itemsBefore[2]).toHaveTextContent('test 3');

    await expect.element(getSortFilterBtn(screen)).toBeInTheDocument();
    await getSortFilterBtn(screen).click();

    await expect.element(getSortSwitchDirectionBtn(screen)).toBeInTheDocument();

    // open the select
    const selectedSort = document.querySelector(
      'ion-select'
    ) as HTMLIonSelectElement;
    await expect.element(selectedSort).toBeInTheDocument();
    expect((selectedSort.lastChild as any).value).toBe('createdAt');
    await selectedSort.click();

    const confirmButton = screen.locator.getByRole('button', {
      name: 'OK'
    });
    await expect.element(confirmButton).toBeInTheDocument();

    const radioCreationDate = screen.locator.getByRole('radio', {
      name: 'Creation Date'
    });
    const radioManual = screen.locator.getByRole('radio', { name: 'Manual' });
    await expect.element(radioCreationDate).toBeInTheDocument();
    await expect.element(radioManual).toBeInTheDocument();

    await expect
      .element(radioCreationDate)
      .toHaveAttribute('aria-checked', 'true');
    await expect.element(radioManual).toHaveAttribute('aria-checked', 'false');

    // change sort
    await radioManual.click();
    await confirmButton.click();

    // still need to dismiss the popover
    await expect.element(selectedSort).toBeInTheDocument();
    expect((selectedSort.lastChild as any).value).toBe('order');

    const popover = document.querySelector(
      'ion-popover'
    ) as HTMLIonPopoverElement;
    await popover.dismiss();
    await expect.element(selectedSort).not.toBeInTheDocument();

    // check sort order changed
    const itemsAfter = document.querySelectorAll('ion-item');
    expect(itemsAfter[0]).toHaveTextContent('test 1');
    expect(itemsAfter[1]).toHaveTextContent('test 3');
    expect(itemsAfter[2]).toHaveTextContent('test 2');
  });

  test.todo('drag is disabled when sort is not manual', async () => {});
  test.todo('drag enabled when sort is manual', async () => {});

  describe('fast write debug button visibility in actions', () => {
    test('fast write debug button is visible if fast write enabled and in watch mode', async () => {
      deviceSettings.set('enableFastWrite', true);
      deviceSettings.set('fastWriteMode', 'watch');
      const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      const noteId = annotsService.addNote(docId);
      const screen = await render(
        <NoteActions docId={docId} noteId={noteId} />,
        {
          wrapper: TestingProvider
        }
      );
      await getToggleActionsBtn(screen).click();
      await expect
        .element(screen.getByRole('button', { name: 'Fast Write Debug Btn' }))
        .toBeVisible();
    });

    test('fast write debug button is not visible if fast write enabled and in run mode', async () => {
      deviceSettings.set('enableFastWrite', true);
      deviceSettings.set('fastWriteMode', 'run');
      const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      const noteId = annotsService.addNote(docId);
      const screen = await render(
        <NoteActions docId={docId} noteId={noteId} />,
        {
          wrapper: TestingProvider
        }
      );
      await getToggleActionsBtn(screen).click();
      await expect
        .element(screen.getByRole('button', { name: 'Fast Write Debug Btn' }))
        .not.toBeInTheDocument();
    });

    test('fast write debug button is not visible if fast write not enabled', async () => {
      deviceSettings.set('enableFastWrite', false);
      deviceSettings.set('fastWriteMode', 'watch');
      const docId = collectionService.addDocument(DEFAULT_NOTEBOOK_ID);
      const noteId = annotsService.addNote(docId);
      const screen = await render(
        <NoteActions docId={docId} noteId={noteId} />,
        {
          wrapper: TestingProvider
        }
      );
      await getToggleActionsBtn(screen).click();
      await expect
        .element(screen.getByRole('button', { name: 'Fast Write Debug Btn' }))
        .not.toBeInTheDocument();
    });
  });
});
