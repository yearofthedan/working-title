import * as browser from 'vite-plus/test/browser';

export const narrowThePane = (width: number): void => {
  document.querySelector('main')!.style.width = `${width}px`;
};

export const theViewport = async (width: number, height: number): Promise<void> => {
  await browser.page.viewport(width, height);
};

// shortcut: a border stands in for the scrollbar, since headless Chromium draws none that takes room; use the real one once the tests run with scrollbars shown.
export const aScrollbarThatTakesRoom = (): void => {
  const style = document.createElement('style');
  style.textContent = '.graph { border-right: 15px solid transparent }';
  document.body.append(style);
};
