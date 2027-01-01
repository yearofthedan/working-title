import { expect } from './writer';
import {
  newVersionTitle,
  privateBuildOn,
  test,
  waitForTheFirstVersionToControl,
  waitForWaiting,
} from './private-build';

const summary = "A widow hunts the man who sank her husband's ship";

test('a new version waits while the tab is open', async ({ writer, page, build }) => {
  await writer.opensANewProject();
  await writer.types(summary, { piece: 'The story', facet: 'One-sentence summary' });
  await waitForTheFirstVersionToControl(page);
  await page.evaluate(() => {
    Object.assign(window, { controllerChanges: 0 });
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      Object.assign(window, {
        controllerChanges: Number(Reflect.get(window, 'controllerChanges')) + 1,
      });
    });
  });

  await build.publishNewVersion();
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    await registration?.update();
  });
  await waitForWaiting(page);

  expect(await page.evaluate(() => Reflect.get(window, 'controllerChanges'))).toBe(0);
  expect(await page.title()).toBe('working-title');
  await writer.sees.readsOnTheCard('The story', 'One-sentence summary', summary);
});

test('a tab that was already controlled moves to the new version from the notification', async ({
  writer,
  page,
  build,
}) => {
  await writer.opensANewProject();
  await writer.reloads();
  const version = privateBuildOn(page, build);

  await version.installsANewVersion();
  await version.driver.click('button', 'Reload');

  await version.opensOnTheNewVersion();
});

test('reloading from the notification leaves another open tab on the version it loaded', async ({
  writer,
  page,
  context,
  build,
}) => {
  await writer.opensANewProject();
  await waitForTheFirstVersionToControl(page);
  await writer.reloads();
  await writer.goesBackToYourProjects();
  await expect(writer.theHeading).toHaveText('Your projects');
  const other = await context.newPage();
  await other.goto('/');
  await expect
    .poll(() => other.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);
  await other.evaluate(() => {
    Object.assign(window, { controllerChanges: 0, stillHere: true });
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      Object.assign(window, {
        controllerChanges: Number(Reflect.get(window, 'controllerChanges')) + 1,
      });
    });
  });
  const version = privateBuildOn(page, build);
  const otherVersion = privateBuildOn(other, build);
  await version.installsANewVersion();
  await otherVersion.showsTheNotification();

  await version.driver.click('button', 'Reload');
  await version.opensOnTheNewVersion();

  await expect
    .poll(() => other.evaluate(() => Reflect.get(window, 'controllerChanges')))
    .toBeGreaterThan(0);
  expect(await other.evaluate(() => Reflect.get(window, 'stillHere'))).toBe(true);
  expect(await other.title()).not.toBe(newVersionTitle);

  await otherVersion.driver.click('button', 'Reload');
  await otherVersion.opensOnTheNewVersion();
});
