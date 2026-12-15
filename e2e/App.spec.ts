import { expect, test } from '@playwright/test';
import { getMenu } from './locators/MainMenu';
import { getLoadingAnim } from './locators/app';

test('app finishes loading', async ({ page }) => {
  await page.goto('/');

  await expect(getLoadingAnim(page)).toBeVisible();

  await expect(getMenu(page).getComponent()).not.toBeVisible();

  await expect(getLoadingAnim(page)).not.toBeVisible();
});
