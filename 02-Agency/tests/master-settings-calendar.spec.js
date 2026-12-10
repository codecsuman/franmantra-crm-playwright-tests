// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE â€” Settings: Calendar
// File: master-settings-calendar.spec.js   |   Page: /setting?tab=calendar
// Run:  npm.cmd run test:agency-master-settings-calendar -- --headed
// Setup: sign in as Agency, switch to master-account (same credentials).
//
// What this test does (repeat these steps by hand in UAT):
//   1. Calendar settings table columns: Name, Duration, Color, Description,
//      Status, Created At, Actions; search + Rows per page.
//   2. Create Calendar opens a type chooser (Personal Booking, Round Robin,
//      Event Booking) and closes without saving.
//   3. Each booking type opens its scheduling fields; Members differ by type.
//   4. Personal Booking shows required-field errors when submitted empty.
//   5. Unsaved booking fields reset after Cancel + reopen.
//   6. Refresh keeps Calendar settings open.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { signInWithPassword } from '../../test-support/authentication';

const calendarUrl = 'https://uat.franmantra.com/setting?tab=calendar';
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

const baseUrl = process.env.FRANMANTRA_URL || 'https://uat.franmantra.com';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 10_000 });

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
  await page.waitForTimeout(2000); // Let the switch redirect to "/" finish first.
}


test.describe('FranMantra Calendar Settings', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify master calendar via Agency switch.');
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.goto(calendarUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(calendarUrl);
    await expect(page.getByRole('heading', { name: 'Calendar', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Create Calendar', exact: true })).toBeEnabled();
  });

  test('shows the calendar table and list controls', async ({ page }) => {
    await expect(page.getByPlaceholder('Search records...')).toBeEditable();
    for (const name of ['Name', 'Duration', 'Color', 'Description', 'Status', 'Created At', 'Actions']) {
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible();
  });

  test('opens the calendar type chooser and closes it', async ({ page }) => {
    await page.getByRole('button', { name: 'Create Calendar', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Create Calendar', exact: true });
    for (const name of ['Personal Booking', 'Round Robin', 'Event Booking']) {
      await expect(dialog.getByText(name, { exact: true })).toBeVisible();
    }
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  for (const type of ['Personal Booking', 'Round Robin', 'Event Booking']) {
    test(`opens ${type} with its scheduling fields`, async ({ page }) => {
      await page.getByRole('button', { name: 'Create Calendar', exact: true }).click();
      const dialog = page.getByRole('dialog', { name: 'Create Calendar', exact: true });
      await dialog.getByText(type, { exact: true }).click();
      await expect(dialog.getByPlaceholder('eg. call with john', { exact: true })).toBeEditable();
      await expect(dialog.getByPlaceholder('eg. call-john', { exact: true })).toBeEditable();
      await expect(dialog.getByRole('checkbox')).toHaveCount(7);
      await expect(dialog.getByRole('checkbox', { name: 'Monday', exact: true })).not.toBeChecked();
      if (type === 'Personal Booking') {
        await expect(dialog.getByRole('combobox', { name: 'Members *', exact: true })).toBeVisible();
      } else if (type === 'Round Robin') {
        await expect(dialog.getByRole('button', { name: 'Members *', exact: true })).toBeVisible();
      } else {
        await expect(dialog.getByText('Members *', { exact: true })).toHaveCount(0);
      }
      await dialog.getByRole('checkbox', { name: 'Monday', exact: true }).locator('..').click();
      await expect(dialog.getByRole('checkbox', { name: 'Monday', exact: true })).toBeChecked();
      await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
      await expect(dialog).toBeHidden();
    });
  }

  test('validates required personal booking fields', async ({ page }) => {
    await page.getByRole('button', { name: 'Create Calendar', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Create Calendar', exact: true });
    await dialog.getByText('Personal Booking', { exact: true }).click();
    await dialog.getByRole('button', { name: 'Create', exact: true }).click();
    for (const message of ['Calendar name is required', 'Member is required', 'Custom URL is required', 'At least one day is required']) {
      await expect(dialog.getByText(message, { exact: true })).toBeVisible();
    }
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  });

  test('discards unsaved booking fields when cancelled', async ({ page }) => {
    await page.getByRole('button', { name: 'Create Calendar', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Create Calendar', exact: true });
    await dialog.getByText('Event Booking', { exact: true }).click();
    await dialog.getByPlaceholder('eg. call with john', { exact: true }).fill('PW cancelled booking');
    await dialog.getByPlaceholder('eg. call-john', { exact: true }).fill('pw-cancelled-booking');
    await dialog.getByRole('checkbox', { name: 'Tuesday', exact: true }).locator('..').click();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await page.getByRole('button', { name: 'Create Calendar', exact: true }).click();
    await dialog.getByText('Event Booking', { exact: true }).click();
    await expect(dialog.getByPlaceholder('eg. call with john', { exact: true })).toHaveValue('');
    await expect(dialog.getByPlaceholder('eg. call-john', { exact: true })).toHaveValue('');
    await expect(dialog.getByRole('checkbox', { name: 'Tuesday', exact: true })).not.toBeChecked();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  });

  test('keeps calendar settings accessible after refresh', async ({ page }) => {
    await page.reload();
    await expect(page).toHaveURL(calendarUrl);
    await expect(page.getByRole('heading', { name: 'Calendar', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Create Calendar', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
