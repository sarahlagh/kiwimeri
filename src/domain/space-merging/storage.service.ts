import { space, spaceArchive, spaceDocContent, store } from '@/core/db/store';
import { SpaceTables } from '@/core/db/store-constants';
import { startDbListeners, stopDbListeners } from '@/core/db/store-listeners';
import { schedule } from '@/core/tasks/scheduler.service';
import { TaskNames } from '@/core/tasks/tasks-registry';
import notebooksService from '@/domain/collection/notebooks.service';
import localChangesService from '@/domain/synchronization/local-changes.service';
import tagsService from '../collection/tags.service';
import { deviceSettings } from '../device-settings/device-settings.service';
import { storageMergeService } from './storage-merge.service';
import { AfterMergeChange, SpacePortableData } from './types';

const SETTINGS_SCHEMA_VERSION = 1;

class StorageService {
  public getSpaceRepresentation(schemaVersion?: number): SpacePortableData {
    return storageMergeService.getSpaceRepresentation(schemaVersion);
  }

  public nukeStorage() {
    stopDbListeners();
    store.setContent([{}, {}]);
    space.setContent([{}, {}]);
    spaceDocContent.setContent([{}, {}]);
    spaceArchive.setContent([{}, {}]);
    startDbListeners();
  }

  public resetSpace() {
    space.setContent([{}, {}]);
    spaceDocContent.setContent([{}, {}]);
    spaceArchive.setContent([{}, {}]);
    notebooksService.initNotebooks();
    localChangesService.clear();
    tagsService.clear();
  }

  public exportJson(withHistory: boolean) {
    schedule.flushByName(TaskNames.FAST_WRITE);
    return storageMergeService.exportJson(withHistory);
  }

  /// from restore button
  public restoreJson(content: string) {
    schedule.flushByName(TaskNames.FAST_WRITE);
    return storageMergeService.restoreJson(content);
  }

  /// from synchronizer
  public restoreContent(
    content: SpacePortableData,
    changes: AfterMergeChange[]
  ) {
    return storageMergeService.restoreContent(content, changes);
  }

  public afterMergeChanges(
    newLocalContent: SpacePortableData,
    localContent: SpacePortableData
  ) {
    return storageMergeService.afterMergeChanges(newLocalContent, localContent);
  }

  public exportSpaceSettings() {
    const remotes = space.getTable(SpaceTables.Remote);
    const user_preference = space.getTable(SpaceTables.UserPreference);
    const values = deviceSettings.getAll();
    const valuesToExport = {
      ...values,
      schemaVersion: SETTINGS_SCHEMA_VERSION
    };
    return JSON.stringify([
      {
        remotes,
        user_preference
      },
      valuesToExport
    ]);
  }

  public restoreSpaceSettings(content: string) {
    const [tables, values] = JSON.parse(content);
    delete values['schemaVersion'];
    space.transaction(() => {
      space.setTable(SpaceTables.Remote, tables.remotes);
      space.setTable(SpaceTables.UserPreference, tables.user_preference);
      space.setPartialValues(values);
    });
  }
}

export const storageService = new StorageService();
