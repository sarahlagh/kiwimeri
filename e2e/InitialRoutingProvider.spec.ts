import { expect, test } from '@playwright/test';

test('init route redirects to start route if no resume state', async ({
  page
}) => {
  await page.goto('/');

  await expect(page).toHaveURL(`/start?folder=0`);
});
