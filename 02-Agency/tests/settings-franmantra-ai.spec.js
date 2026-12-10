// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Agency Settings: Franmantra AI
// File: settings-franmantra-ai.spec.js   |   Page: /setting?tab=franmantraAI
// Run:  npm.cmd run test:agency-settings-franmantra-ai -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as the Agency account and open Settings > Franmantra AI.
//      Check the per-business table (Business Name, Status, Features,
//      Payment Plan, Actions), status switches, and pagination.
//      Status switches are observed only — never toggled.
//   2. Type a junk search and clear it (current UAT: this search has
//      no filtering effect, so the test checks accept + clear only).
//   3. Open the View menu and check List/Card + column checkboxes.
//   4. Open a row menu: check View and Features Setting, open each
//      dialog, and Close without changes (never Submit features).
//   5. Open Export, check the field list (buttons stay disabled),
//      and Close without downloading.
//   6. Refresh and confirm the Franmantra AI table and session stay.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const aiUrl = new URL('/setting?tab=franmantraAI', baseUrl).href;
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

/** @param {import('@playwright/test').Page} page */
function aiTable(page) {
  return page.getByRole('main').getByRole('table');
}

/** @param {import('@playwright/test').Page} page */
function aiRows(page) {
  return aiTable(page).locator('tbody tr');
}

/** @param {import('@playwright/test').Page} page */
async function stableRowCount(page) {
  await expect.poll(async () => {
    const first = await aiRows(page).count();
    await page.waitForTimeout(500);
    return (await aiRows(page).count()) === first;
  }, { timeout: 20_000 }).toBe(true);
  return aiRows(page).count();
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {number} index
 */
async function openRowMenu(page, index) {
  await aiRows(page).nth(index).getByRole('button', { name: 'Open menu', exact: true }).click();
  await expect(page.getByRole('menu', { name: 'Open menu', exact: true })).toBeVisible();
}

test.describe('Agency Franmantra AI Settings', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify Agency Franmantra AI.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await page.goto(aiUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(aiUrl);
    await expect(page.getByRole('heading', { name: 'Franmantra Ai', level: 4 })).toBeVisible({ timeout: 20_000 });
    await expect(aiTable(page)).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => aiRows(page).count(), { timeout: 20_000 }).toBeGreaterThan(0);
  });

  test('shows the per-business AI table, columns and status switches', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByRole('textbox', { name: 'Search records...' })).toBeEditable();
    await expect(main.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(main.getByRole('button', { name: 'View', exact: true })).toBeVisible();

    const table = aiTable(page);
    for (const name of ['Business Name', 'Status', 'Features', 'Payment Plan', 'Actions']) {
      await expect(table.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }

    const rowCount = await stableRowCount(page);
    expect(rowCount).toBeGreaterThan(0);
    await expect(aiRows(page).first().getByRole('cell').nth(1)).toContainText(/.+/);
    await expect(aiRows(page).first().getByRole('cell').nth(3)).toContainText('Conversation AI');
    await expect(aiRows(page).first().getByRole('cell').nth(3)).toContainText('Mail Parser AI');

    const switches = main.getByRole('switch');
    await expect(switches).toHaveCount(rowCount);
    await expect.poll(async () => {
      const states = [];
      for (let i = 0; i < (await switches.count()); i++) states.push(await switches.nth(i).isChecked());
      return states.some(Boolean) && states.some(state => !state);
    }).toBe(true);

    await expect(main.getByText(/0 of \d+ rows? selected\./i)).toBeVisible();
    await expect(main.getByText(/Page 1 of \d+/, { exact: true })).toBeVisible();
    await expect(main.getByRole('combobox', { name: 'Rows per page', exact: true })).toContainText('20');
  });

  // Note: in current UAT this search has no filtering effect (rows stay
  // unchanged after fill/Enter), like Agency Billing transactions.
  test('accepts and clears an unmatched search', async ({ page }) => {
    const main = page.getByRole('main');
    const initialCount = await stableRowCount(page);
    const search = main.getByRole('textbox', { name: 'Search records...' });
    const junk = `pw-${randomUUID()}`;
    await search.fill(junk);
    await expect(search).toHaveValue(junk);
    await search.clear();
    await expect(search).toHaveValue('');
    await expect.poll(async () => aiRows(page).count()).toBe(initialCount);
  });

  test('opens the View menu with layout and column options', async ({ page }) => {
    await page.getByRole('main').getByRole('button', { name: 'View', exact: true }).click();
    const menu = page.getByRole('menu', { name: 'View', exact: true });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true');
    await expect(menu.getByRole('menuitemradio', { name: 'Card', exact: true })).toHaveAttribute('aria-checked', 'false');
    for (const name of ['Name', 'Status', 'Features', 'Payment']) {
      await expect(menu.getByRole('checkbox', { name, exact: true })).toBeChecked();
    }
    await expect(menu.getByPlaceholder('Search fields...')).toBeEditable();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  });

  test('opens a row menu with View and Features Setting actions', async ({ page }) => {
    await openRowMenu(page, 0);
    const menu = page.getByRole('menu', { name: 'Open menu', exact: true });
    await expect(menu.getByRole('button', { name: 'View', exact: true })).toBeVisible();
    await expect(menu.getByRole('button', { name: 'Features Setting', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  });

  test('opens the Franmantra AI details dialog and closes it', async ({ page }) => {
    const businessName = (await aiRows(page).first().getByRole('cell').nth(1).innerText()).trim();
    await openRowMenu(page, 0);
    await page.getByRole('menu', { name: 'Open menu', exact: true }).getByRole('button', { name: 'View', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Franmantra AI Details', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Franmantra AI Details', exact: true })).toBeVisible();
    await expect(dialog.getByText('Franmantra AI configuration and settings', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Account Details', exact: true })).toBeVisible();
    await expect(dialog).toContainText(businessName);
    await expect(dialog.getByRole('button', { name: 'Edit', exact: true })).toBeDisabled();
    await dialog.getByRole('button', { name: 'Close', exact: true }).first().click();
    await expect(dialog).toBeHidden();
  });

  test('opens Features Setting and closes without submitting', async ({ page }) => {
    await openRowMenu(page, 0);
    await page.getByRole('menu', { name: 'Open menu', exact: true }).getByRole('button', { name: 'Features Setting', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Configurations', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Configurations', exact: true })).toBeVisible();
    for (const feature of ['Conversation AI', 'AI Voice Call', 'Content AI', 'Workflow AI', 'Mail Parser AI']) {
      await expect(dialog.getByText(feature, { exact: true })).toBeVisible();
    }
    await expect(dialog).toContainText('AI-powered chat conversations');
    await expect(dialog.getByRole('switch')).toHaveCount(5);
    await expect(dialog.getByRole('button', { name: 'Submit', exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('opens the export dialog and closes it without downloading', async ({ page }) => {
    await page.getByRole('main').getByRole('button', { name: 'Export', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Select Fields to Export', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/records total/)).toBeVisible();
    await expect(dialog.getByText(/select all fields/i)).toBeVisible();
    await expect(dialog.getByRole('radio', { name: /selected/i })).toBeDisabled();
    await expect(dialog.getByRole('radio', { name: /current page/i })).toBeChecked();
    await expect(dialog.getByRole('radio', { name: /all records/i })).toBeDisabled();
    for (const field of ['Business Name', 'Status', 'Features', 'Payment Plan', 'Sub Account ID', 'Enabled', 'Products']) {
      await expect(dialog).toContainText(field);
    }
    await expect(dialog.getByRole('button', { name: 'Export CSV', exact: true })).toBeDisabled();
    await expect(dialog.getByRole('button', { name: 'Export Excel', exact: true })).toBeDisabled();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('keeps the Franmantra AI table after refresh', async ({ page }) => {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(aiUrl);
    await expect(page.getByRole('heading', { name: 'Franmantra Ai', level: 4 })).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => aiRows(page).count(), { timeout: 20_000 }).toBeGreaterThan(0);
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
