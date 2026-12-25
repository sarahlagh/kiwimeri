import MainLayout from '@/app/components/MainLayout';
import PageTemplate from '@/app/pages/_PageTemplate';
import { notifsSvc } from '@/core/notifications/notifications.service';
import { deviceSettings } from '@/domain/device-settings/device-settings.service';
import fetchNotificationsQuery from '@/shared/queries/fetchNotificationsQuery';
import { describe, expect, test } from 'vitest';
import { render } from 'vitest-browser-react';
import {
  setMobileViewport,
  setWideViewport,
  TestingProvider
} from '../test.utils';
import { getMenu, getMenuButton } from './MainLayout.locators';

const TestPage = () => (
  <PageTemplate title={'Test'}>
    <div data-testid="test">test</div>
  </PageTemplate>
);

describe('MainLayout', () => {
  test('render main layout', async () => {
    const screen = await render(<MainLayout />, {
      wrapper: TestingProvider
    });
    expect(screen.baseElement).toBeDefined();
  });

  test('render respecting dark theme', async () => {
    deviceSettings.setTheme('dark');
    const screen = await render(<MainLayout />, {
      wrapper: TestingProvider
    });
    expect(screen.baseElement).toBeDefined();
    expect(document.documentElement.classList).toContain('ion-palette-dark');
  });

  test('render respecting light theme', async () => {
    deviceSettings.setTheme('light');
    const screen = await render(<MainLayout />, {
      wrapper: TestingProvider
    });
    expect(screen.baseElement).toBeDefined();
    expect(document.documentElement.classList).not.toContain(
      'ion-palette-dark'
    );
  });

  test('renders with notifications', async () => {
    notifsSvc.send('info', 'test notification');
    const screen = await render(<MainLayout />, {
      wrapper: TestingProvider
    });

    expect(screen.baseElement).toBeDefined();
    // check that a toast is visible
    await expect
      .element(
        screen.locator.getByRole('status').getByText(`test notification`)
      )
      .toBeVisible();
  });

  test('renders without acknowledged notifications', async () => {
    const notifId = notifsSvc.send('info', 'test notification')!;
    notifsSvc.ack(notifId);
    expect(fetchNotificationsQuery.getResults({ all: true })).toHaveLength(1);

    const screen = await render(<MainLayout />, {
      wrapper: TestingProvider
    });

    expect(screen.baseElement).toBeDefined();
    await expect
      .element(
        screen.locator.getByRole('status').getByText(`test notification`)
      )
      .not.toBeInTheDocument();
  });

  describe('PageTemplate', () => {
    test('render without menu if no menuContent defined', async () => {
      await setWideViewport();
      const screen = await render(
        <MainLayout>
          <TestPage />
        </MainLayout>,
        {
          wrapper: TestingProvider
        }
      );
      expect(screen.baseElement).toBeDefined();
      await expect.element(screen.getByTestId('test')).toBeInTheDocument();
      await expect.element(getMenu(screen)).not.toBeInTheDocument();
      await expect.element(getMenuButton(screen)).not.toBeInTheDocument();
    });

    test('render split pane with menu in wide mode', async () => {
      await setWideViewport();
      const screen = await render(
        <MainLayout menuContent={<></>}>
          <TestPage />
        </MainLayout>,
        {
          wrapper: TestingProvider
        }
      );
      expect(screen.baseElement).toBeDefined();
      await expect.element(screen.getByTestId('test')).toBeInTheDocument();
      await expect.element(getMenu(screen)).toBeVisible();
      await expect.element(getMenuButton(screen)).not.toBeInTheDocument();
    });

    test('render split pane with menu button in compact mode', async () => {
      await setMobileViewport();
      const screen = await render(
        <MainLayout menuContent={<></>}>
          <TestPage />
        </MainLayout>,
        {
          wrapper: TestingProvider
        }
      );
      expect(screen.baseElement).toBeDefined();
      await expect.element(screen.getByTestId('test')).toBeInTheDocument();
      await expect.element(getMenu(screen)).not.toBeInTheDocument();
      await expect.element(getMenuButton(screen)).toBeVisible();
    });
  });
});
