// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — SuperAdmin Logs
// File: settings-logs.spec.js   |   Page: /setting?tab=logs
// Run:  npm.cmd run test:admin-logs -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as SuperAdmin and open Settings > Logs (Admin Dashboard).
//   2. Check the heading, description, Auto Refetch, Refetch, Filter, Choose an
//      Agency, View, and Search controls, the User/Action/Logged At/Type/
//      IP Address/Message columns, the total, and pagination.
//   3. Toggle Auto Refetch off again and use Refetch to reload the table.
//   4. Open Choose an Agency and confirm the list of agencies, then close it.
//   5. Open Filter the log and check the LOG/WARN/ERROR/FATAL level checkboxes,
//      then close it.
//   6. Open View and switch between List and Card layouts, then back to List.
//   7. Page to the next page and back to the first page.
//   8. Refresh and confirm the page and session stay.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const logsUrl = new URL('/setting?tab=logs', baseUrl).href;
const email = process.env.FRANMANTRA_SUPERADMIN_EMAIL || '';
const password = process.env.FRANMANTRA_SUPERADMIN_PASSWORD || '';

const tableColumns = ['User', 'Action', 'Logged At', 'Type', 'IP Address', 'Message'];

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

/** @param {import('@playwright/test').Page} page */
function settingsSidebar(page) {
  return page.locator('aside');
}

/** @param {import('@playwright/test').Page} page */
function dataRows(page) {
  return page.getByRole('table').locator('tbody tr');
}

/** @param {import('@playwright/test').Page} page */
function viewButton(page) {
  return page.getByRole('main').getByRole('button', { name: 'View', exact: true }).first();
}

/** @param {import('@playwright/test').Page} page */
function autoRefetch(page) {
  return page.getByRole('checkbox', { name: 'Auto Refetch', exact: true });
}

test.describe('SuperAdmin Logs', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set SuperAdmin UAT credentials to test the Logs settings page.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await page.goto(logsUrl);
    await expect(page).toHaveURL(logsUrl);
    await expect(page.getByText('Admin Dashboard', { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('table')).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => dataRows(page).count()).toBeGreaterThan(0);
    await expect
      .poll(async () => (await dataRows(page).first().locator('td').last().innerText()).trim().length, { timeout: 30_000 })
      .toBeGreaterThan(0);
  });

  test('shows the Admin Dashboard log table, columns and controls', async ({ page }) => {
    await expect(page.getByText('Monitor user authentication activities and security events', { exact: true })).toBeVisible();
    await expect(settingsSidebar(page).getByText('Logs', { exact: true })).toBeVisible();

    for (const name of tableColumns) {
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(autoRefetch(page)).toBeVisible();
    await expect(autoRefetch(page)).not.toBeChecked();
    await expect(page.getByRole('button', { name: 'Refetch', exact: true })).toBeEnabled();
    await expect(page.getByText('Filter', { exact: true })).toBeVisible();
    await expect(page.getByRole('combobox').first()).toContainText('Choose an Agency');
    await expect(page.getByRole('textbox', { name: 'Search records...', exact: true })).toBeEditable();
    await expect(viewButton(page)).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Rows per page', exact: true })).toContainText('20');

    const main = page.getByRole('main');
    await expect(main).toContainText(/Total\s*\d+/);
    await expect(main).toContainText(/Page 1 of \d+/);
    await expect.poll(async () => dataRows(page).count()).toBeGreaterThan(0);
    await expect(dataRows(page).first().locator('td').last()).toContainText(/.+/);
  });

  test('toggles Auto Refetch and reloads the log with Refetch', async ({ page }) => {
    const toggle = autoRefetch(page);
    await expect(toggle).not.toBeChecked();
    await toggle.click();
    await expect(toggle).toBeChecked();
    await toggle.click();
    await expect(toggle).not.toBeChecked();

    await page.getByRole('button', { name: 'Refetch', exact: true }).click();
    await expect(page.getByRole('table')).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => dataRows(page).count()).toBeGreaterThan(0);
  });

  test('opens the agency selector and closes it', async ({ page }) => {
    const agency = page.getByRole('combobox').first();
    await expect(agency).toContainText('Choose an Agency');
    await agency.click();

    const listbox = page.getByRole('listbox').first();
    await expect(listbox).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => listbox.getByRole('option').count(), { timeout: 30_000 }).toBeGreaterThan(0);
    await expect(listbox.getByRole('option').first()).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toHaveCount(0);
  });

  test('opens the Filter the log dialog with level filters', async ({ page }) => {
    const filterTrigger = page.locator('button[aria-haspopup="dialog"]').filter({ hasText: 'Filter' }).first();
    await filterTrigger.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Filter the log', exact: true })).toBeVisible();
    await expect(dialog.getByText('Set the dimensions for the layer.', { exact: true })).toBeVisible();

    for (const name of ['LOG', 'WARN', 'ERROR', 'FATAL']) {
      await expect(dialog.getByText(name, { exact: true })).toBeVisible();
    }
    await expect(dialog.locator('[role="checkbox"]')).toHaveCount(4);

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('switches the log list and card layouts from View', async ({ page }) => {
    const bodyText = await page.getByRole('table').locator('tbody').innerText();
    const rowEmail = (bodyText.match(/[\w.+-]+@[\w.-]+/) || [''])[0];
    expect(rowEmail).not.toBe('');

    await viewButton(page).click();
    const menu = page.getByRole('menu').first();
    await expect(menu.getByText('Change layout', { exact: true })).toBeVisible();
    await expect(menu.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true');
    await expect(menu.getByRole('menuitemradio', { name: 'Card', exact: true })).toHaveAttribute('aria-checked', 'false');
    for (const name of ['User Name', 'Action Type', 'Logged At', 'Level', 'Ip Address', 'Message']) {
      await expect(menu.getByRole('checkbox', { name, exact: true })).toBeChecked();
    }

    await menu.getByRole('menuitemradio', { name: 'Card', exact: true }).click();
    await expect(page.getByRole('table')).toHaveCount(0);
    await expect(page.getByText(rowEmail, { exact: false }).first()).toBeVisible({ timeout: 20_000 });

    await viewButton(page).click();
    await expect(page.getByRole('menuitemradio', { name: 'Card', exact: true })).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('menuitemradio', { name: 'List', exact: true }).click();
    await expect(page.getByRole('table')).toBeVisible({ timeout: 20_000 });
  });

  test('pages to the next page and back to the first page', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main).toContainText(/Page 1 of \d+/);

    await page.getByRole('button', { name: 'Go to next page', exact: true }).click();
    await expect(main).toContainText(/Page 2 of \d+/, { timeout: 20_000 });
    await expect.poll(async () => dataRows(page).count()).toBeGreaterThan(0);

    await page.getByRole('button', { name: 'Go to previous page', exact: true }).click();
    await expect(main).toContainText(/Page 1 of \d+/, { timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Go to first page', exact: true })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Go to previous page', exact: true })).toBeDisabled();
  });

  test('keeps the Logs page and session after refresh', async ({ page }) => {
    await page.reload();
    await expect(page).toHaveURL(logsUrl);
    await expect(page.getByText('Admin Dashboard', { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('table')).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => dataRows(page).count()).toBeGreaterThan(0);
    await expect(autoRefetch(page)).not.toBeChecked();
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
