import '@/core/infra/polyfills/log-polyfill';
// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom

import notebooksService from '@/domain/collection/notebooks.service';
import { messages as enMessages } from '@/locales/en/messages';
import { i18n } from '@lingui/core';

// allow the log level to be applied to tests
import { postInitMigrationService } from '@/core/db/post-init-migrations/post-init-migration.service';
import { startDbListeners, stopDbListeners } from '@/core/db/store-listeners';
import { networkService } from '@/core/infra/network.service';
import { schedule } from '@/core/tasks/scheduler.service';
import { historyService } from '@/domain/history/history.service';
import localChangesService from '@/domain/synchronization/local-changes.service';
import { syncService } from '@/domain/synchronization/sync.service';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, beforeEach, expect } from 'vitest';
import { nukeStorage } from './test.utils';

// Mock matchmedia
window.matchMedia =
  window.matchMedia ||
  function () {
    return {
      matches: false,
      addListener: function () {},
      removeListener: function () {}
    };
  };

i18n.load('en', enMessages);
i18n.activate('en');

beforeAll(async () => {
  syncService.initStatusListeners();
  networkService['networkStatus'].connected = true;
  await networkService.init();
  postInitMigrationService['enabled'] = false;
  historyService['enabled'] = false;
});
afterAll(() => {
  //
});
beforeEach(() => {
  console.log('[vitest][beforeEach] global hook start');
  startDbListeners();
  localChangesService.clear();
  notebooksService.initNotebooks();
  // eslint-disable-next-line vitest/no-standalone-expect
  expect(notebooksService.getCurrentNotebook()).toBe('0');
  console.log('[vitest][beforeEach] global hook stop');
});
afterEach(() => {
  console.log('[vitest][afterEach] global hook start');
  stopDbListeners();
  schedule.stop();
  nukeStorage();
  syncService.stop();
  postInitMigrationService['enabled'] = false;
  historyService['enabled'] = false;
  cleanup();
  console.log('[vitest][afterEach] global hook stop');
});
