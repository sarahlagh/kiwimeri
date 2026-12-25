import TinybaseProvider from '@/app/providers/TinybaseProvider';
import { ToastProvider } from '@/app/providers/ToastProvider';
import { IonApp } from '@ionic/react';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { ReactNode } from 'react';
import { BrowserRouter } from 'react-router';
import { RenderResult } from 'vitest-browser-react';
import { page } from 'vitest/browser';

export const TestingProvider = ({
  children
}: {
  readonly children?: ReactNode;
}) => (
  <I18nProvider i18n={i18n}>
    <TinybaseProvider>
      <ToastProvider>
        <BrowserRouter>
          <IonApp>{children}</IonApp>
        </BrowserRouter>
      </ToastProvider>
    </TinybaseProvider>
  </I18nProvider>
);

export async function nextFrame() {
  await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
}

export async function slideOpenByTestId(screen: RenderResult, testId: string) {
  const slidingItem = screen.locator
    .getByTestId(testId)
    .element() as HTMLIonItemSlidingElement;

  const timeout = Date.now() + 3000;
  let attempts = 0;

  while (Date.now() < timeout) {
    attempts++;
    await slidingItem.open('end');
    await nextFrame();

    const amount = await slidingItem.getOpenAmount();

    if (amount > 0) {
      return slidingItem;
    }
  }

  throw new Error(`Failed to open ${testId} after ${attempts} attempts`);
}

export async function setWideViewport() {
  return page.viewport(1112, 711);
}

export async function setMobileViewport() {
  return page.viewport(420, 711);
}
