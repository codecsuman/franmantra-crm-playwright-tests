// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Master account Calendar (via Agency switch)
// File: master-calendar.spec.js   |   Page: /calendar
// Run:  npm.cmd run test:agency-master-calendar -- --headed
//
// Setup (every test): sign in as Agency, switch to the
// master-account organization (Account menu > Organization >
// master-account > Continue as agency), same credentials.
//
// What this test does (repeat these steps by hand in UAT):
//   1. Month view: Day/Week/Month tabs, month dropdown, This
//      Month, Add event, weekday grid; sidebar Users/Calendars/
//      Activity.
//   2. Switch views and the contextual Today/This Week/This
//      Month button.
//   3. Search team members (master users); clear restores.
//   4. Add event -> Add Event dialog fields; draft discarded on
//      Cancel; location default/custom toggle; status selector.
//      Add Event is never submitted.
//   5. Refresh keeps Calendar open.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const calendarUrl = new URL('/calendar', baseUrl).href;
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

const monthName = new Date().toLocaleString('en-US', { month: 'long' });

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 20_000 });

/** Switch from the Agency dashboard into the master-account workspace. */
async function switchToMaster(page) {
  await page.getByRole('button', { name: 'Account menu', exact: true }).click();
  await page.waitForTimeout(1500);
  await page.locator('[data-radix-popper-content-wrapper]').locator('button').first().click();
  const listbox = page.getByRole('listbox').last();
  await expect(listbox).toBeVisible({ timeout: 20_000 });
  await listbox.getByRole('option', { name: /master-account/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Switch to sub account', exact: true });
  await expect(dialog).toBeVisible({ timeout: 20_000 });
  await dialog.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('button', { name: /Switch organization/ })).toBeVisible({ timeout: 30_000 });
}

function monthCombo(page) {
  return page.getByRole('combobox').filter({ hasText: monthName });
}

function addEventDialog(page) {
  return page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: 'Add Event', exact: true }) });
}

test.describe('Master account Calendar (via Agency switch)', () => {
  test.setTimeout(240_000);
  test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify master Calendar via Agency switch.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.waitForTimeout(2000); // Let the switch redirect to "/" finish first.
    await page.goto(calendarUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(calendarUrl);
    await expect(page.getByRole('tab', { name: 'Month view', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 });
    await expect(page.getByRole('button', { name: 'Add event', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('grid')).toBeVisible({ timeout: 20_000 });
  });

  test('shows the month view toolbar, grid and sidebar tabs', async ({ page }) => {
    for (const name of ['Day view', 'Week view', 'Month view']) {
      await expect(page.getByRole('tab', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('tab', { name: 'Month view', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(monthCombo(page)).toBeVisible();
    await expect(page.getByRole('button', { name: 'This Month', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Add event', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Calendar options', exact: true })).toBeVisible();
    await expect(page.getByRole('grid')).toBeVisible();
    for (const name of ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']) {
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    for (const name of ['Users', 'Calendars', 'Activity']) {
      await expect(page.getByRole('tab', { name, exact: true })).toBeVisible();
    }
  });

  test('switches between day, week and month views', async ({ page }) => {
    const day = page.getByRole('tab', { name: 'Day view', exact: true });
    const week = page.getByRole('tab', { name: 'Week view', exact: true });
    const month = page.getByRole('tab', { name: 'Month view', exact: true });

    await day.click();
    await expect(day).toHaveAttribute('aria-selected', 'true');
    await expect(month).toHaveAttribute('aria-selected', 'false');

    await week.click();
    await expect(week).toHaveAttribute('aria-selected', 'true');
    await expect(day).toHaveAttribute('aria-selected', 'false');

    await month.click();
    await expect(month).toHaveAttribute('aria-selected', 'true');
    await expect(week).toHaveAttribute('aria-selected', 'false');
    await expect(page.getByRole('grid')).toBeVisible();
  });

  test('returns to the current period with the contextual button', async ({ page }) => {
    const day = page.getByRole('tab', { name: 'Day view', exact: true });
    const week = page.getByRole('tab', { name: 'Week view', exact: true });
    const month = page.getByRole('tab', { name: 'Month view', exact: true });

    await day.click();
    await expect(day).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('button', { name: 'Today', exact: true })).toBeEnabled();
    await page.getByRole('button', { name: 'Today', exact: true }).click();
    await expect(page.getByRole('grid')).toBeVisible();

    await week.click();
    await expect(week).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('button', { name: 'This Week', exact: true })).toBeEnabled();
    await page.getByRole('button', { name: 'This Week', exact: true }).click();
    await expect(page.getByRole('grid')).toBeVisible();

    await month.click();
    await expect(month).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('button', { name: 'This Month', exact: true }).click();
    await expect(monthCombo(page)).toContainText(monthName);
    await expect(page.getByRole('spinbutton', { name: 'Calendar year', exact: true })).toHaveValue(String(new Date().getFullYear()));
    await expect(page.getByRole('grid')).toBeVisible();
  });

  test('switches the sidebar between users, calendars and activity', async ({ page }) => {
    const users = page.getByRole('tab', { name: 'Users', exact: true });
    const calendars = page.getByRole('tab', { name: 'Calendars', exact: true });
    const activity = page.getByRole('tab', { name: 'Activity', exact: true });

    await users.click();
    await expect(users).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('Team members', { exact: true })).toBeVisible();

    await calendars.click();
    await expect(calendars).toHaveAttribute('aria-selected', 'true');
    await expect(users).toHaveAttribute('aria-selected', 'false');

    await activity.click();
    await expect(activity).toHaveAttribute('aria-selected', 'true');
    await expect(calendars).toHaveAttribute('aria-selected', 'false');

    await users.click();
    await expect(users).toHaveAttribute('aria-selected', 'true');
  });

  test('searches the team member list', async ({ page }) => {
    await page.getByRole('tab', { name: 'Users', exact: true }).click();
    const search = page.getByPlaceholder('Search people');
    await expect(search).toBeEditable();
    await search.fill('ayan');
    await expect(page.getByText(/ayan ashraf/i).first()).toBeVisible();
    await search.clear();
    await expect(page.getByText('Team members', { exact: true })).toBeVisible();
  });

  test('opens the Add Event dialog with its fields', async ({ page }) => {
    await page.getByRole('button', { name: 'Add event', exact: true }).click();
    const dialog = addEventDialog(page);
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Add Event', exact: true })).toBeVisible();
    await expect(dialog.getByPlaceholder('e.g., Meeting')).toBeEditable();
    await expect(dialog.getByPlaceholder('e.g., Team meeting to discuss Q4 strategy.')).toBeEditable();
    await expect(dialog.getByRole('combobox', { name: 'Calendar *', exact: true })).toContainText('Select a Calendar');
    await expect(dialog.getByRole('combobox', { name: 'Contact', exact: true })).toContainText('Select a contact');
    await expect(dialog.getByRole('combobox', { name: 'Status', exact: true })).toContainText('Unconfirmed');
    await expect(dialog.getByRole('combobox', { name: 'Timezone *', exact: true })).toContainText(/UTC[+-]\d{2}:\d{2}/);
    await expect(dialog.getByRole('radio', { name: 'Use calendar default', exact: true })).toBeVisible();
    await expect(dialog.getByRole('radio', { name: 'Set a custom location', exact: true })).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Meeting location', exact: true })).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Contact preview', exact: true })).toBeVisible();
    await expect(dialog.getByText('No contact selected', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Add Event', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Cancel', exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('discards an unsaved Add Event draft on cancel', async ({ page }) => {
    await page.getByRole('button', { name: 'Add event', exact: true }).click();
    const dialog = addEventDialog(page);
    const title = dialog.getByPlaceholder('e.g., Meeting');
    const description = dialog.getByPlaceholder('e.g., Team meeting to discuss Q4 strategy.');
    await title.fill('PW calendar draft only');
    await description.fill('Created by Playwright, discarded without saving.');
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole('button', { name: 'Add event', exact: true }).click();
    await expect(title).toHaveValue('');
    await expect(description).toHaveValue('');
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('toggles the meeting location between default and custom', async ({ page }) => {
    await page.getByRole('button', { name: 'Add event', exact: true }).click();
    const dialog = addEventDialog(page);
    const defaultLocation = dialog.getByRole('radio', { name: 'Use calendar default', exact: true });
    const customLocation = dialog.getByRole('radio', { name: 'Set a custom location', exact: true });

    await customLocation.click();
    await expect(customLocation).toBeChecked();
    await expect(defaultLocation).not.toBeChecked();
    await defaultLocation.click();
    await expect(defaultLocation).toBeChecked();
    await expect(customLocation).not.toBeChecked();

    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('opens the event status selector', async ({ page }) => {
    await page.getByRole('button', { name: 'Add event', exact: true }).click();
    const dialog = addEventDialog(page);
    const status = dialog.getByRole('combobox', { name: 'Status', exact: true });
    await status.click();
    await expect(page.getByRole('option', { name: 'Confirmed', exact: true })).toBeVisible();
    await expect(page.getByRole('option', { name: 'Unconfirmed', exact: true })).toBeVisible();
    await page.getByRole('option', { name: 'Unconfirmed', exact: true }).click();
    await expect(status).toContainText('Unconfirmed');
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('keeps Calendar accessible after refresh', async ({ page }) => {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(calendarUrl);
    await expect(page.getByRole('tab', { name: 'Month view', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Add event', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
