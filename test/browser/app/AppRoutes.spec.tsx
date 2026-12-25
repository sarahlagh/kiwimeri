import AppRoutes from '@/app/AppRoutes';
import MainLayout from '@/app/components/MainLayout';
import { describe, expect, test } from 'vitest';
import { render } from 'vitest-browser-react';
import {
  setMobileViewport,
  setWideViewport,
  TestingProvider
} from '../test.utils';
import { getMenu, getMenuButton } from './MainLayout.locators';

const Provider = () => (
  <TestingProvider>
    <AppRoutes />
  </TestingProvider>
);

describe('AppRoutes', () => {
  test('render without menu if no menuContent defined', async () => {
    await setWideViewport();
    const screen = await render(<MainLayout />, {
      wrapper: Provider
    });
    expect(screen.baseElement).toBeDefined();
    await expect.element(getMenu(screen)).not.toBeInTheDocument();
    await expect.element(getMenuButton(screen)).not.toBeInTheDocument();
  });

  test('render split pane with menu in wide mode', async () => {
    await setWideViewport();
    const screen = await render(<MainLayout menuContent={<></>} />, {
      wrapper: Provider
    });
    expect(screen.baseElement).toBeDefined();
    await expect.element(getMenu(screen)).toBeVisible();
    await expect.element(getMenuButton(screen)).not.toBeInTheDocument();
  });

  test('render split pane with menu button in compact mode', async () => {
    await setMobileViewport();
    const screen = await render(<MainLayout menuContent={<></>} />, {
      wrapper: Provider
    });
    expect(screen.baseElement).toBeDefined();
    await expect.element(getMenu(screen)).not.toBeInTheDocument();
    await expect.element(getMenuButton(screen)).toBeVisible();
  });
});
