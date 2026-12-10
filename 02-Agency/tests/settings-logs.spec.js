// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Agency Settings: Logs
// File: settings-logs.spec.js   |   Page: /setting?tab=logs
// Run:  npm.cmd run test:agency-settings-logs -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as the Agency account and open Settings > Logs.
//      Check the Agency Dashboard heading, description, Auto
//      Refetch, Refetch, search, and View controls, the User /
//      Action / Logged At / Type / IP Address / Message columns,
//      the total, and pagination. (Agency Logs has no Filter
//      dialog or agency selector — those are SuperAdmin-only.)
//   2. Toggle Auto Refetch on and off again, then use Refetch to
//      reload the table.
//   3. Type a junk search and clear it (current UAT: this search
//      has no filtering effect, so the test checks accept + clear).
//   4. Open View and check List/Card and the column checkboxes.
//   5. Page to the next page and back to the first page.
//   6. Refresh and confirm the page and session stay.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const logsUrl = new URL('/setting?tab=logs', baseUrl).href;
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

const tableColumns = ['User', 'Action', 'Logged At', 'Type', 'IP Address', 'Message'];

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

/** @param {import('@playwright/test').Page} page */
function dataRows(page) {
  return page.getByRole('table').locator('tbody tr');
}

/** @param {import('@playwright/test').Page} page */
function autoRefetch(page) {
  return page.getByRole('checkbox', { name: 'Auto Refetch', exact: true });
}

/** @param {import('@playwright/test').Page} page */
async function stableRowCount(page) {
  await expect.poll(async () => {
    const first = await dataRows(page).count();
    await page.waitForTimeout(500);
    return (await dataRows(page).count()) === first;
  }, { timeout: 20_000 }).toBe(true);
  return dataRows(page).count();
}

test.describe('Agency Logs', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify Agency Logs.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await page.goto(logsUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(logsUrl);
    await expect(page.getByRole('heading', { name: 'Agency Dashboard', level: 2 })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('table')).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => dataRows(page).count(), { timeout: 30_000 }).toBeGreaterThan(0);
    await expect
      .poll(async () => (await dataRows(page).first().locator('td').last().innerText()).trim().length, { timeout: 30_000 })
      .toBeGreaterThan(0);
  });

  test('shows the Agency Dashboard log table, columns and controls', async ({ page }) => {
    await expect(page.getByText('Monitor user authentication activities and security events', { exact: true })).toBeVisible();

    for (const name of tableColumns) {
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(autoRefetch(page)).toBeVisible();
    await expect(autoRefetch(page)).not.toBeChecked();
    await expect(page.getByRole('button', { name: 'Refetch', exact: true })).toBeEnabled();
    await expect(page.getByRole('textbox', { name: 'Search records...', exact: true })).toBeEditable();
    await expect(page.getByRole('main').getByRole('button', { name: 'View', exact: true })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Rows per page', exact: true })).toContainText('20');
    await expect(page.getByRole('main').getByRole('combobox')).toHaveCount(1);

    const main = page.getByRole('main');
    await expect(main).toContainText(/Total\s*\d+/);
    await expect(main).toContainText(/Page 1 of \d+/);
    await expect.poll(async () => dataRows(page).count()).toBeGreaterThan(0);
    await expect(dataRows(page).first().locator('td').last()).toContainText(/.+/);
    await expect(page.getByRole('button', { name: 'Go to next page', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Go to first page', exact: true })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Go to previous page', exact: true })).toBeDisabled();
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

  // Note: in current UAT this search has no filtering effect (rows stay
  // unchanged after fill), like Agency Billing/Franmantra AI/LMS.
  test('accepts and clears an unmatched search', async ({ page }) => {
    const initialCount = await stableRowCount(page);
    const search = page.getByRole('textbox', { name: 'Search records...', exact: true });
    const junk = `pw-${randomUUID()}`;
    await search.fill(junk);
    await expect(search).toHaveValue(junk);
    await search.clear();
    await expect(search).toHaveValue('');
    await expect.poll(async () => dataRows(page).count()).toBe(initialCount);
  });

  test('opens the View menu with layout and column options', async ({ page }) => {
    await page.getByRole('main').getByRole('button', { name: 'View', exact: true }).click();
    const menu = page.getByRole('menu', { name: 'View', exact: true });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true');
    await expect(menu.getByRole('menuitemradio', { name: 'Card', exact: true })).toHaveAttribute('aria-checked', 'false');
    for (const name of ['User Name', 'Action Type', 'Logged At', 'Level', 'Ip Address', 'Message']) {
      await expect(menu.getByRole('checkbox', { name, exact: true })).toBeChecked();
    }
    await expect(menu.getByPlaceholder('Search fields...')).toBeEditable();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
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
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(logsUrl);
    await expect(page.getByRole('heading', { name: 'Agency Dashboard', level: 2 })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('table')).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => dataRows(page).count()).toBeGreaterThan(0);
    await expect(autoRefetch(page)).not.toBeChecked();
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
