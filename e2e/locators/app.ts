import { Page } from '@playwright/test';

export function getLoadingAnim(page: Page) {
  return page.getByRole('progressbar');
}
