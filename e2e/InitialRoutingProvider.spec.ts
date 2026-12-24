import { expect, test } from '@playwright/test';
import { setE2EFixture } from './helpers/setE2EFixture';

const HOME_ROUTE = '/collection';
const DOCUMENTS_ROUTE = '/documents';

test('init route redirects to home route if no resume state', async ({
  page
}) => {
  await page.goto('/');

  await expect(page).toHaveURL(`${HOME_ROUTE}?folder=0`);
});

test('init route redirects to non default notebook if lastFolder is set to it', async ({
  page
}) => {
  await setE2EFixture(page, [
    { code: 'add-notebook', data: { parentId: 'root', id: '1' } },
    { code: 'set-root-last-folder', data: { id: '1' } }
  ]);

  await page.goto('/');

  await expect(page).toHaveURL(`${HOME_ROUTE}?folder=1`);
});

test('init route redirects to non default notebook even if lastFolder missing', async ({
  page
}) => {
  await setE2EFixture(page, [
    { code: 'add-notebook', data: { parentId: 'root', id: '1' } }
  ]);

  await page.goto('/');

  await expect(page).toHaveURL(`${HOME_ROUTE}?folder=1`);
});

test(`init route redirects to ${HOME_ROUTE} last route if rememberLastRoute=true (default)`, async ({
  page
}) => {
  await setE2EFixture(page, [
    { code: 'add-notebook', data: { parentId: 'root', id: '1' } },
    { code: 'add-folder', data: { parentId: '1', id: 'f1' } },
    { code: 'set-root-last-folder', data: { id: 'f1' } }
  ]);

  await page.goto('/');

  await expect(page).toHaveURL(`${HOME_ROUTE}?folder=f1`);
});

test(`init route redirects to ${DOCUMENTS_ROUTE} last route if rememberLastRoute=true (default) and document is set`, async ({
  page
}) => {
  await setE2EFixture(page, [
    { code: 'add-notebook', data: { parentId: 'root', id: '1' } },
    { code: 'add-folder', data: { parentId: '1', id: 'f1' } },
    { code: 'add-document', data: { parentId: 'f1', id: 'doc1' } },
    { code: 'set-root-last-folder', data: { id: 'f1' } },
    { code: 'set-root-last-document', data: { id: 'doc1' } }
  ]);

  await page.goto('/');

  await expect(page).toHaveURL(`${DOCUMENTS_ROUTE}?folder=f1&document=doc1`);
});

test('init route redirects to nearest notebook if rememberLastRoute=false (non-default) and no last data found', async ({
  page
}) => {
  await setE2EFixture(page, [
    { code: 'add-notebook', data: { parentId: 'root', id: '1' } },
    { code: 'add-folder', data: { parentId: '1', id: 'f1' } },
    {
      code: 'set-device-setting',
      data: { key: 'rememberLastRoute', value: false }
    }
  ]);

  await page.goto('/');

  await expect(page).toHaveURL(`${HOME_ROUTE}?folder=1`);
});

test('init route redirects to nearest notebook if rememberLastRoute=false (non-default), ignoring last data', async ({
  page
}) => {
  await setE2EFixture(page, [
    { code: 'add-notebook', data: { parentId: 'root', id: '1' } },
    { code: 'add-folder', data: { parentId: '1', id: 'f1' } },
    { code: 'add-document', data: { parentId: 'f1', id: 'doc1' } },
    { code: 'set-root-last-folder', data: { id: 'f1' } },
    { code: 'set-root-last-document', data: { id: 'doc1' } },
    {
      code: 'set-device-setting',
      data: { key: 'rememberLastRoute', value: false }
    }
  ]);

  await page.goto('/');

  await expect(page).toHaveURL(`${HOME_ROUTE}?folder=1`);
});

// TODO regular navigation in collection updates lastFolder and lastDocument
test.skip(`regular navigation in ${HOME_ROUTE} updates lastFolder`, async ({
  page
}) => {
  await setE2EFixture(page, [
    { code: 'add-folder', data: { parentId: '0', id: 'f1' } },
    { code: 'add-document', data: { parentId: 'f1', id: 'doc1' } }
  ]);

  await page.goto('/');

  await expect(page).toHaveURL(`${HOME_ROUTE}?folder=0`);

  // expect folder to be in browser

  // click on folder

  // expect document to be in browser
  // expect url to be ${HOME_ROUTE}?folder=f1

  // go back to /
});

// TODO regular navigation to non-collection page leave lastFolder and lastDocument intact
// TODO direct navigation with query params
