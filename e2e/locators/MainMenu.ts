import { Page } from '@playwright/test';

class MainMenu {
  constructor(private page: Page) {}

  public getComponent() {
    return this.page.getByRole('navigation', { name: 'menu ' });
  }

  public getToolbar() {
    return this.getComponent().getByRole('menubar');
  }
}

export function getMenu(page: Page) {
  return new MainMenu(page);
}
