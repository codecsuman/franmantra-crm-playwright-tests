// @ts-check
import { test, expect } from '@playwright/test';

const calendarUrl = 'https://uat.franmantra.com/setting?tab=calendar';
const email = process.env.FRANMANTRA_EMAIL || '';
const password = process.env.FRANMANTRA_PASSWORD || '';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 10_000 });

test.describe('FranMantra Calendar Settings', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    if (!email || !password) {
      throw new Error('Set FRANMANTRA_EMAIL and FRANMANTRA_PASSWORD in .env or the environment.');
    }
    await page.goto('https://uat.franmantra.com/login');
    await page.locator('input[name="email"]').fill(email);
    await page.getByRole('button', { name: 'Proceed', exact: true }).click();
    await page.locator('input[name="password"]').fill(password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.locator('a[href="/setting?tab=calendar"]').click();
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
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email);
  });
});
