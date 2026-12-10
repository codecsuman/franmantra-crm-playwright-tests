// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Agency Settings: LMS
// File: settings-lms.spec.js   |   Page: /setting?tab=lms
// Run:  npm.cmd run test:agency-settings-lms -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as the Agency account and open Settings > LMS.
//      Check the LMS heading, Open LMS link, and the per-subaccount
//      table (Sub-account, Email, Status, LMS) with Total/pagination.
//      LMS access switches are observed only — never toggled.
//   2. Type a junk search and clear it (current UAT: this search has
//      no filtering effect, so the test checks accept + clear only).
//   3. Open the View menu and check List/Card + column checkboxes.
//   4. Refresh and confirm the LMS table and session stay.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const lmsUrl = new URL('/setting?tab=lms', baseUrl).href;
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

/** @param {import('@playwright/test').Page} page */
function lmsTable(page) {
  return page.getByRole('main').getByRole('table');
}

/** @param {import('@playwright/test').Page} page */
function lmsRows(page) {
  return lmsTable(page).locator('tbody tr');
}

/** @param {import('@playwright/test').Page} page */
async function stableRowCount(page) {
  await expect.poll(async () => {
    const first = await lmsRows(page).count();
    await page.waitForTimeout(500);
    return (await lmsRows(page).count()) === first;
  }, { timeout: 20_000 }).toBe(true);
  return lmsRows(page).count();
}

test.describe('Agency LMS Settings', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify Agency LMS.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await page.goto(lmsUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(lmsUrl);
    await expect(page.getByRole('heading', { name: 'LMS', level: 1 })).toBeVisible({ timeout: 20_000 });
    await expect(lmsTable(page)).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => lmsRows(page).count(), { timeout: 20_000 }).toBeGreaterThan(0);
  });

  test('shows the LMS heading, Open LMS link and sub-account table', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(page.getByRole('link', { name: 'Open LMS', exact: true })).toHaveAttribute('href', '/lms');
    await expect(main.getByRole('textbox', { name: 'Search records...' })).toBeEditable();
    await expect(main.getByRole('button', { name: 'View', exact: true })).toBeVisible();
    await expect(main).toContainText(/Total\s*\d+/);

    const table = lmsTable(page);
    for (const name of ['Sub-account', 'Email', 'Status', 'LMS']) {
      await expect(table.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }

    const rowCount = await stableRowCount(page);
    expect(rowCount).toBeGreaterThan(0);
    const firstRow = lmsRows(page).first();
    await expect(firstRow.getByRole('cell').nth(0)).toContainText(/.+/);
    await expect(firstRow.getByRole('cell').nth(1)).toContainText(/@/);
    await expect(firstRow.getByRole('cell').nth(2)).toContainText('Active');

    await expect(main.getByText(/0 of \d+ rows? selected\./i)).toBeVisible();
    await expect(main.getByText(/Page 1 of \d+/, { exact: true })).toBeVisible();
    await expect(main.getByRole('combobox', { name: 'Rows per page', exact: true })).toContainText('20');
  });

  test('shows one named LMS access switch per sub-account without toggling any', async ({ page }) => {
    const main = page.getByRole('main');
    const rowCount = await stableRowCount(page);
    const switches = main.getByRole('switch');
    await expect(switches).toHaveCount(rowCount);
    for (let i = 0; i < rowCount; i++) {
      const label = await switches.nth(i).getAttribute('aria-label');
      expect(label).toMatch(/^Toggle LMS access for .+/);
    }
    await expect.poll(async () => {
      const states = [];
      for (let i = 0; i < (await switches.count()); i++) states.push(await switches.nth(i).isChecked());
      return states.some(Boolean) && states.some(state => !state);
    }).toBe(true);
  });

  // Note: in current UAT this search has no filtering effect (rows stay
  // unchanged after fill/Enter), like Agency Billing/Franmantra AI.
  test('accepts and clears an unmatched search', async ({ page }) => {
    const main = page.getByRole('main');
    const initialCount = await stableRowCount(page);
    const search = main.getByRole('textbox', { name: 'Search records...' });
    const junk = `pw-${randomUUID()}`;
    await search.fill(junk);
    await expect(search).toHaveValue(junk);
    await search.clear();
    await expect(search).toHaveValue('');
    await expect.poll(async () => lmsRows(page).count()).toBe(initialCount);
  });

  test('opens the View menu with layout and column options', async ({ page }) => {
    await page.getByRole('main').getByRole('button', { name: 'View', exact: true }).click();
    const menu = page.getByRole('menu', { name: 'View', exact: true });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true');
    await expect(menu.getByRole('menuitemradio', { name: 'Card', exact: true })).toHaveAttribute('aria-checked', 'false');
    for (const name of ['Business Name', 'Business Email', 'Status', 'Lms Enabled']) {
      await expect(menu.getByRole('checkbox', { name, exact: true })).toBeChecked();
    }
    await expect(menu.getByPlaceholder('Search fields...')).toBeEditable();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  });

  test('keeps the LMS table after refresh', async ({ page }) => {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(lmsUrl);
    await expect(page.getByRole('heading', { name: 'LMS', level: 1 })).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => lmsRows(page).count(), { timeout: 20_000 }).toBeGreaterThan(0);
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
