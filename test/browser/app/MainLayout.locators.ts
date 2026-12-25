import { RenderResult } from 'vitest-browser-react';

export function getMenu(screen: RenderResult) {
  return screen.locator.getByRole('navigation', { name: 'menu' });
}

export function getMenuButton(screen: RenderResult) {
  return screen.locator.getByRole('button', { name: 'menu' });
}

// not in the getMenuButtonsToolbar, different locator for the minified toolbar
export function getUnminifyMenuBtn(screen: RenderResult) {
  return screen.locator.getByRole('button', { name: 'expand menu' });
}

function getMenuButtonsToolbar(screen: RenderResult) {
  return getMenu(screen).getByRole('menubar');
}

export function getMenuButtons(screen: RenderResult) {
  return getMenuButtonsToolbar(screen).getByRole('button');
}

export function getMinifyMenuBtn(screen: RenderResult) {
  return getMenuButtonsToolbar(screen).getByRole('button', {
    name: 'minify menu'
  });
}

export function getSettingsMenuBtn(screen: RenderResult) {
  return getMenuButtonsToolbar(screen).getByRole('button', {
    name: 'Settings'
  });
}

export function getSyncMenuBtn(screen: RenderResult) {
  return getMenuButtonsToolbar(screen).getByRole('button', {
    name: 'Sync'
  });
}

export function getTimedWritingMenuBtn(screen: RenderResult) {
  return getMenuButtonsToolbar(screen).getByRole('button', {
    name: 'Timer'
  });
}

export function getSearchMenuBtn(screen: RenderResult) {
  return getMenuButtonsToolbar(screen).getByRole('button', {
    name: 'Search'
  });
}

export function getDevToolsMenuBtn(screen: RenderResult) {
  return getMenuButtonsToolbar(screen).getByRole('button', {
    name: 'Dev Tools'
  });
}

export function getFullscreenModal(screen: RenderResult) {
  return screen.locator.getByRole('dialog');
}

export function getModalHeader(screen: RenderResult) {
  return screen.locator.getByRole('banner').last();
}

export function getModalTitle(screen: RenderResult, text: string) {
  return getModalHeader(screen).getByText(text);
}

export function getModalCloseBtn(screen: RenderResult) {
  return getModalHeader(screen).getByRole('button', { name: 'close' });
}

export function getModalSlideLeftBtn(screen: RenderResult) {
  return getModalHeader(screen).getByRole('button', { name: 'slide left' });
}

export function getModalSlideRightBtn(screen: RenderResult) {
  return getModalHeader(screen).getByRole('button', { name: 'slide right' });
}
