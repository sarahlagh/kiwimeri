import { Page } from 'playwright/test';
import { E2EFixtureActions } from '../../src/e2e-actions';

export async function setE2EFixture(page: Page, actions: E2EFixtureActions[]) {
  await page.addInitScript(actions => {
    (window as any).__E2E_FIXTURE__ = {
      actions: actions
    };
  }, actions);
}
