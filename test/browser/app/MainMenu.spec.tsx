import MainLayout from '@/app/components/MainLayout';
import '@/app/components/MainLayout.scss';
import PageTemplate from '@/app/pages/_PageTemplate';
import collectionService from '@/domain/collection/collection.service';
import { deviceSettings } from '@/domain/device-settings/device-settings.service';
import { MenuBrowserList } from '@/features/collection-browser';
import { NotebooksBrowserList } from '@/features/collection-notebooks-ui';
import { ReactNode } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { render, RenderResult } from 'vitest-browser-react';
import * as browserLocators from '../features/collection-browser/CollectionItemBrowserList.locators';
import {
  nextFrame,
  setMobileViewport,
  setWideViewport,
  TestingProvider
} from '../test.utils';
import {
  getDevToolsMenuBtn,
  getFullscreenModal,
  getMenu,
  getMenuButton,
  getMenuButtons,
  getMinifyMenuBtn,
  getModalCloseBtn,
  getModalSlideLeftBtn,
  getModalSlideRightBtn,
  getModalTitle,
  getSearchMenuBtn,
  getSettingsMenuBtn,
  getSyncMenuBtn,
  getTimedWritingMenuBtn,
  getUnminifyMenuBtn
} from './MainLayout.locators';

import { useLayoutContext } from '@/app/context/LayoutContext';
import { DOCUMENTS_ROUTE, HOME_ROUTE } from '@/app/routes';
import { appConfig } from '@/config';
import { DEFAULT_NOTEBOOK_ID, tt } from '@/constants';
import notebooksService from '@/domain/collection/notebooks.service';
import * as reactRouter from 'react-router';
import { Locator } from 'vitest/browser';
import {
  getDiscardBtn,
  getStartWritingBtn
} from '../features/timed-writing/WritingSession.locators';

vi.mock('react-router', { spy: true });

const navigateToList: string[] = [];

const mockNavigateFunction: reactRouter.NavigateFunction = (
  to: reactRouter.To | number,
  options?: reactRouter.NavigateOptions
) => {
  if (typeof to === 'string') {
    navigateToList.push(to);
  }
};

vi.mocked(reactRouter.useNavigate).mockImplementation(
  () => mockNavigateFunction
);

/// test suite

function renderMenu(menuContent: ReactNode) {
  return render(
    <MainLayout menuContent={menuContent}>
      <PageTemplate title="test">test</PageTemplate>
    </MainLayout>,
    {
      wrapper: TestingProvider
    }
  );
}

const ContentMenu = () => {
  return <div data-testid="test">test</div>;
};

async function renderAndOpenMenu(menuContent: ReactNode = <></>) {
  const screen = await renderMenu(menuContent);
  const menu = getMenu(screen);
  await expect.element(menu).not.toBeInTheDocument();
  const toggleMenuBtn = getMenuButton(screen);
  await expect.element(toggleMenuBtn).toBeVisible();
  await toggleMenuBtn.click();
  return screen;
}

describe('MainMenu', () => {
  beforeEach(() => {
    navigateToList.length = 0;
    appConfig.IS_RELEASE = false;
    deviceSettings.set('showDevTools', true);
  });

  describe('in large screens', () => {
    beforeEach(() => {
      setWideViewport();
    });

    test('render main menu', async () => {
      const screen = await renderMenu(<></>);
      await expect.element(getMenu(screen)).toBeVisible();
    });

    test('when non minified the menu content is shown', async () => {
      const screen = await renderMenu(<ContentMenu />);
      const menu = getMenu(screen);
      await expect.element(menu).toBeVisible();
      await expect.element(screen.getByTestId('test')).toBeInTheDocument();
    });

    test('can minify the menu', async () => {
      const screen = await renderMenu(<></>);
      await expect.element(getMenu(screen)).toBeVisible();
      await expect.element(getMinifyMenuBtn(screen)).toBeVisible();
      await expect.element(getUnminifyMenuBtn(screen)).not.toBeInTheDocument();
    });

    test('when minified can unminify', async () => {
      const screen = await renderMenu(<></>);
      const menu = getMenu(screen);
      await expect.element(menu).toBeVisible();
      await expect.element(menu).not.toHaveClass('minified-menu');
      const minifyBtn = getMinifyMenuBtn(screen);
      await minifyBtn.click();

      await expect.element(minifyBtn).not.toBeInTheDocument();
      await expect.element(getUnminifyMenuBtn(screen)).toBeVisible();
      await expect.element(menu).toHaveClass('minified-menu');
    });

    test('when minified the menu content is not shown', async () => {
      const screen = await renderMenu(<ContentMenu />);
      const menu = getMenu(screen);
      await expect.element(menu).toBeVisible();
      await expect.element(screen.getByTestId('test')).toBeInTheDocument();
      await getMinifyMenuBtn(screen).click();

      await expect.element(screen.getByTestId('test')).not.toBeInTheDocument();
    });

    test('remember choice to minify the menu', async () => {
      deviceSettings.set('minifyMenu', true);
      const screen = await renderMenu(<></>);
      const menu = getMenu(screen);
      await expect.element(menu).toHaveClass('minified-menu');

      await expect.element(getMinifyMenuBtn(screen)).not.toBeInTheDocument();
      await expect.element(getUnminifyMenuBtn(screen)).toBeVisible();
      await expect.element(menu).toHaveClass('minified-menu');
    });
  });

  describe('in small screens', () => {
    beforeEach(() => {
      setMobileViewport();
    });

    test('render main menu on button click', async () => {
      const screen = await renderAndOpenMenu();
      await expect.element(getMenu(screen)).toBeVisible();
    });

    test('in compact mode cannot minify the menu', async () => {
      const screen = await renderAndOpenMenu();
      await expect.element(getMenu(screen)).toBeVisible();
      await expect.element(getMinifyMenuBtn(screen)).not.toBeInTheDocument();
      await expect.element(getUnminifyMenuBtn(screen)).not.toBeInTheDocument();
    });
  });

  describe('menu content', () => {
    beforeEach(() => {
      setWideViewport();
    });

    const AnyContentMenu = () => {
      const { closeMenu } = useLayoutContext();
      return (
        <button data-testid="test" onClick={closeMenu}>
          test: {closeMenu !== null ? 'ok' : 'ko'}
        </button>
      );
    };

    test('any menu content has access to the layout context', async () => {
      const screen = await renderMenu(<AnyContentMenu />);
      await expect.element(getMenu(screen)).toBeVisible();
      await expect.element(screen.getByTestId('test')).toBeVisible();
      await expect
        .element(screen.getByTestId('test'))
        .toHaveTextContent('test: ok');
    });

    test('any menu content can close the menu', async () => {
      setMobileViewport();
      const screen = await renderAndOpenMenu(<AnyContentMenu />);
      await expect.element(getMenu(screen)).toBeVisible();
      const closeMenuBtn = screen.getByTestId('test');
      await expect.element(closeMenuBtn).toBeVisible();
      await closeMenuBtn.click();

      await expect.element(screen.getByTestId('test')).not.toBeVisible();
      await expect.element(getMenuButton(screen)).toBeVisible();
      // await expect.element(getMenu(screen)).not.toBeVisible(); // ionic doesn't hide the menu in a detectable way?
    });

    test('in large screens closing the menu does nothing', async () => {
      const screen = await renderMenu(<AnyContentMenu />);
      await expect.element(getMenu(screen)).toBeVisible();
      const closeMenuBtn = screen.getByTestId('test');
      await expect.element(closeMenuBtn).toBeVisible();
      await closeMenuBtn.click();

      await expect.element(screen.getByTestId('test')).toBeVisible();
      await expect.element(getMenu(screen)).toBeVisible();
      await expect.element(getMenuButton(screen)).not.toBeInTheDocument();
    });

    async function clickAndCloseMenu(
      itemRow: HTMLIonItemElement,
      menu: HTMLIonMenuElement
    ) {
      const timeout = Date.now() + 3000;
      let attempts = 0;

      while (Date.now() < timeout) {
        attempts++;
        await itemRow.click();
        await nextFrame();

        const isOpen = await menu.isOpen();
        if (!isOpen) {
          return attempts;
        }
      }

      throw new Error(`Failed to click after ${attempts} attempts`);
    }

    test('a click on MenuBrowserList inside menu content closes the menu', async () => {
      setMobileViewport();
      const docId = collectionService.addDocument('0');
      collectionService.addFolder('0');
      const screen = await renderAndOpenMenu(<MenuBrowserList />);

      const menu = getMenu(screen);
      await expect.element(menu).toBeVisible();

      await expect
        .element(browserLocators.getMainList(screen))
        .toBeInTheDocument();

      const listitems = browserLocators.getListItems(screen);
      await expect.element(listitems).toHaveLength(2);
      await expect
        .element(screen.getByText(tt('newFolderTitle')))
        .toBeInTheDocument();
      await expect
        .element(screen.getByText(tt('newDocTitle')))
        .toBeInTheDocument();

      const docRow = browserLocators.getListItemWithText(
        screen,
        tt('newDocTitle')
      );
      await expect.element(docRow).toBeInTheDocument();
      const attempts = await clickAndCloseMenu(
        docRow.element() as HTMLIonItemElement,
        menu.element() as HTMLIonMenuElement
      );

      expect(navigateToList).toHaveLength(attempts);
      expect(navigateToList[0]).toBe(
        `${DOCUMENTS_ROUTE}?folder=${DEFAULT_NOTEBOOK_ID}&document=${docId}`
      );

      await expect.element(getMenuButton(screen)).toBeVisible();
      //   await expect.element(getMenu(screen)).not.toBeVisible();
    });

    test('click on NotebooksBrowserList inside menu content closes the menu', async () => {
      setMobileViewport();
      const notId = notebooksService.addNotebook('n1');
      const screen = await renderAndOpenMenu(<NotebooksBrowserList />);
      const menu = getMenu(screen);
      await expect.element(menu).toBeVisible();

      await expect
        .element(browserLocators.getMainList(screen))
        .toBeInTheDocument();

      await expect.element(screen.getByText('n1')).toBeInTheDocument();
      await expect
        .element(screen.getByText(tt('defaultNotebookName')))
        .toBeInTheDocument();

      const n1Row = browserLocators.getListItemWithText(screen, 'n1');
      await expect.element(n1Row).toBeInTheDocument();
      const attempts = await clickAndCloseMenu(
        n1Row.element() as HTMLIonItemElement,
        menu.element() as HTMLIonMenuElement
      );

      expect(navigateToList).toHaveLength(attempts);
      expect(navigateToList[0]).toBe(`${HOME_ROUTE}?folder=${notId}`);

      await expect.element(getMenuButton(screen)).toBeVisible();
      //   await expect.element(getMenu(screen)).not.toBeVisible();
    });
  });

  describe('menu items', () => {
    beforeEach(() => {
      setWideViewport();
    });

    test('menu buttons when showDevTools=enabled', async () => {
      deviceSettings.set('showDevTools', true);
      const screen = await renderMenu(<ContentMenu />);
      await expect.element(getMenu(screen)).toBeVisible();
      const all = getMenuButtons(screen).all();
      await expect(all).toHaveLength(6); // 5 + 1 (minify btn)
      await expect.element(getSettingsMenuBtn(screen)).toBeVisible();
      await expect.element(getSyncMenuBtn(screen)).toBeVisible();
      await expect.element(getTimedWritingMenuBtn(screen)).toBeVisible();
      await expect.element(getSearchMenuBtn(screen)).toBeVisible();
      await expect.element(getDevToolsMenuBtn(screen)).toBeVisible();
    });

    test('menu buttons when showDevTools=disabled', async () => {
      appConfig.IS_RELEASE = true;
      deviceSettings.set('showDevTools', false);
      const screen = await renderMenu(<ContentMenu />);
      await expect.element(getMenu(screen)).toBeVisible();
      const t = getMenuButtons(screen).all();
      await expect(t).toHaveLength(5); // 4 + 1 (minify btn)
      await expect.element(getSettingsMenuBtn(screen)).toBeVisible();
      await expect.element(getSyncMenuBtn(screen)).toBeVisible();
      await expect.element(getTimedWritingMenuBtn(screen)).toBeVisible();
      await expect.element(getSearchMenuBtn(screen)).toBeVisible();
      await expect.element(getDevToolsMenuBtn(screen)).not.toBeInTheDocument();
    });

    type MenuButtonTest = {
      title: string;
      locator: (screen: RenderResult) => Locator;
    };
    const menuButtonTests: MenuButtonTest[] = [
      {
        title: 'Settings',
        locator: screen => getSettingsMenuBtn(screen)
      },
      { title: 'Synchronization', locator: screen => getSyncMenuBtn(screen) },
      {
        title: 'Timed Writing',
        locator: screen => getTimedWritingMenuBtn(screen)
      },
      { title: 'Search', locator: screen => getSearchMenuBtn(screen) },
      { title: 'Dev Tools', locator: screen => getDevToolsMenuBtn(screen) }
    ];

    menuButtonTests.forEach(({ title, locator }, index) => {
      test(`click on menu item ${title} opens the corresponding modal`, async () => {
        const screen = await renderMenu(<ContentMenu />);
        const loc = locator(screen);
        await expect.element(loc).toBeVisible();
        await loc.click();

        const modal = getFullscreenModal(screen);
        await expect.element(modal).toBeVisible();
        const ionModalRootEl =
          document.getElementsByClassName('fullscreen-modal');
        expect(ionModalRootEl.length).toBe(1);
        await expect.element(getModalTitle(screen, title)).toBeVisible();
      });

      test(`click on menu item ${title} closes the menu`, async () => {
        setMobileViewport();
        const screen = await renderAndOpenMenu(<ContentMenu />);
        const loc = locator(screen);
        await expect.element(loc).toBeVisible();
        await loc.click();

        await expect.element(getFullscreenModal(screen)).toBeVisible();
        const closeBtn = getModalCloseBtn(screen);
        await expect.element(closeBtn).toBeVisible();
        await closeBtn.click();

        await expect.element(closeBtn).not.toBeInTheDocument();
        // menu closed
        await expect.element(getMenuButton(screen)).toBeVisible();
      });

      test(`in modal click can click on left unless first item (${index})`, async () => {
        const screen = await renderMenu(<ContentMenu />);
        const loc = locator(screen);
        await expect.element(loc).toBeVisible();
        await loc.click();

        const modal = getFullscreenModal(screen);
        await expect.element(modal).toBeVisible();
        const slideLeftBtn = getModalSlideLeftBtn(screen);
        await expect.element(slideLeftBtn).toBeInTheDocument();

        if (index === 0) {
          // eslint-disable-next-line vitest/no-conditional-expect
          await expect.element(slideLeftBtn).toBeDisabled();
        } else {
          // eslint-disable-next-line vitest/no-conditional-expect
          await expect.element(slideLeftBtn).not.toBeDisabled();
        }
      });

      test(`in modal click can click on right unless last item (${index})`, async () => {
        const screen = await renderMenu(<ContentMenu />);
        const loc = locator(screen);
        await expect.element(loc).toBeVisible();
        await loc.click();

        const modal = getFullscreenModal(screen);
        await expect.element(modal).toBeVisible();
        const slideRightBtn = getModalSlideRightBtn(screen);
        await expect.element(slideRightBtn).toBeInTheDocument();

        if (index === menuButtonTests.length - 1) {
          // eslint-disable-next-line vitest/no-conditional-expect
          await expect.element(slideRightBtn).toBeDisabled();
        } else {
          // eslint-disable-next-line vitest/no-conditional-expect
          await expect.element(slideRightBtn).not.toBeDisabled();
        }
      });
    });

    test(`if showDevTools=false last item is updated`, async () => {
      appConfig.IS_RELEASE = true;
      deviceSettings.set('showDevTools', false);
      const screen = await renderMenu(<ContentMenu />);
      const loc = menuButtonTests[menuButtonTests.length - 2].locator(screen); // second to last
      await expect.element(loc).toBeVisible();
      await loc.click();

      const modal = getFullscreenModal(screen);
      await expect.element(modal).toBeVisible();
      const slideRightBtn = getModalSlideRightBtn(screen);
      await expect.element(slideRightBtn).toBeInTheDocument();

      await expect.element(slideRightBtn).toBeDisabled();
    });

    test('in modal click on slide left changes the modal content', async () => {
      const screen = await renderMenu(<ContentMenu />);
      const loc = menuButtonTests[2].locator(screen);
      await expect.element(loc).toBeVisible();
      await loc.click();

      const modal = getFullscreenModal(screen);
      await expect.element(modal).toBeVisible();
      await expect
        .element(getModalTitle(screen, menuButtonTests[2].title))
        .toBeVisible();
      const slideLeftBtn = getModalSlideLeftBtn(screen);
      await expect.element(slideLeftBtn).not.toBeDisabled();

      await slideLeftBtn.click(); // idx=1
      await expect
        .element(getModalTitle(screen, menuButtonTests[1].title))
        .toBeVisible();

      await slideLeftBtn.click(); // idx=0
      await expect
        .element(getModalTitle(screen, menuButtonTests[0].title))
        .toBeVisible();

      await expect.element(slideLeftBtn).toBeDisabled();
    });

    test('in modal click on slide right changes the modal content', async () => {
      const screen = await renderMenu(<ContentMenu />);
      const loc = menuButtonTests[2].locator(screen);
      await expect.element(loc).toBeVisible();
      await loc.click();

      const modal = getFullscreenModal(screen);
      await expect.element(modal).toBeVisible();
      await expect
        .element(getModalTitle(screen, menuButtonTests[2].title))
        .toBeVisible();
      const slideRightBtn = getModalSlideRightBtn(screen);
      await expect.element(slideRightBtn).not.toBeDisabled();

      await slideRightBtn.click(); // idx=3
      await expect
        .element(getModalTitle(screen, menuButtonTests[3].title))
        .toBeVisible();

      await slideRightBtn.click(); // idx=4
      await expect
        .element(getModalTitle(screen, menuButtonTests[4].title))
        .toBeVisible();

      await expect.element(slideRightBtn).toBeDisabled();
    });

    test('in timed writing modal close menu is enabled at firt and disabled when session starts', async () => {
      const screen = await renderMenu(<ContentMenu />);
      const loc = getTimedWritingMenuBtn(screen);
      await expect.element(loc).toBeVisible();
      await loc.click();

      const slideLeftBtn = getModalSlideLeftBtn(screen);
      const slideRightBtn = getModalSlideRightBtn(screen);
      const closeBtn = getModalCloseBtn(screen);

      for (const btn of [slideLeftBtn, slideRightBtn, closeBtn]) {
        await expect.element(btn).not.toBeDisabled();
      }

      // start session
      const startBtn = getStartWritingBtn(screen);
      await expect.element(startBtn).toBeVisible();
      await startBtn.click();

      for (const btn of [slideLeftBtn, slideRightBtn, closeBtn]) {
        await expect.element(btn).toBeDisabled();
      }

      // discards
      const discardBtn = getDiscardBtn(screen);
      await expect.element(discardBtn).toBeVisible();
      await discardBtn.click();

      // btns are enabled again
      for (const btn of [slideLeftBtn, slideRightBtn, closeBtn]) {
        await expect.element(btn).not.toBeDisabled();
      }
    });
  });
});
