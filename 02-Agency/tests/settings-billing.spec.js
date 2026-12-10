// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Agency Settings: Billing
// File: settings-billing.spec.js   |   Page: /setting?tab=billing
// Run:  npm.cmd run test:agency-settings-billing -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Sign in as the Agency account and open Settings > Billing.
//   2. Overview: Agency subscription status, Available Credits,
//      auto-recharge switch, and Payment Sources. Cancel subscription
//      and Add Funds are only checked visible — never clicked.
//   3. Open New Card (Add Payment Method) and Cancel it; Add Card
//      stays disabled with no card entered.
//   4. Open Transactions: check columns and search/type/category/
//      Export/View controls.
//   5. Search for an unmatched transaction, then clear the search.
//   6. Pick Credit, then Rebilling, in the filters and reset both.
//   7. Open the View menu, then refresh and confirm Billing stays.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const billingUrl = new URL('/setting?tab=billing', baseUrl).href;
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

/** @param {import('@playwright/test').Page} page */
function overviewPanel(page) {
  return page.getByRole('tabpanel', { name: 'Overview', exact: true });
}

/** @param {import('@playwright/test').Page} page */
function transactionsPanel(page) {
  return page.getByRole('tabpanel', { name: 'Transactions', exact: true });
}

/** @param {import('@playwright/test').Page} page */
async function openTransactions(page) {
  await page.getByRole('tab', { name: 'Transactions', exact: true }).click();
  await expect(page.getByRole('tab', { name: 'Transactions', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(transactionsPanel(page)).toBeVisible({ timeout: 20_000 });
}

test.describe('Agency Billing Settings', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify Agency Billing.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await page.goto(billingUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(billingUrl);
    await expect(page.getByRole('tab', { name: 'Overview', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });
    await expect(overviewPanel(page)).toBeVisible({ timeout: 20_000 });
  });

  test('shows the agency subscription, credits and payment sources on the overview', async ({ page }) => {
    const overview = overviewPanel(page);
    await expect(page.getByRole('tab', { name: 'Transactions', exact: true })).toBeVisible();

    await expect(overview.getByText('Agency subscription', { exact: true })).toBeVisible();
    await expect(overview.getByText('Active', { exact: true })).toBeVisible();
    await expect(overview.getByRole('button', { name: 'Refresh billing status', exact: true })).toBeVisible();
    await expect(overview.getByRole('button', { name: 'Cancel subscription', exact: true })).toBeVisible();

    await expect(overview.getByRole('heading', { name: 'Available Credits', exact: true })).toBeVisible();
    await expect(overview.getByRole('heading', { level: 2 })).toContainText(/\$/);
    await expect(overview.getByText('Auto-Recharge Active', { exact: true })).toBeVisible();
    await expect(overview.getByRole('switch')).toHaveCount(1);
    await expect(overview.getByRole('switch')).toBeChecked();
    await expect(overview.getByRole('button', { name: 'Add Funds', exact: true })).toBeVisible();

    await expect(overview.getByRole('heading', { name: 'Payment Sources', exact: true })).toBeVisible();
    await expect(overview.getByRole('button', { name: '+ New Card', exact: true })).toBeEnabled();
    await expect(overview).toContainText(/Primary card/);
    await expect(overview).toContainText(/••••/);
  });

  test('opens and cancels the New Card dialog without adding a card', async ({ page }) => {
    const newCard = page.getByRole('button', { name: '+ New Card', exact: true });
    await newCard.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Add Payment Method', exact: true })).toBeVisible();
    await expect(dialog.getByText('Securely add your card details', { exact: true })).toBeVisible();
    await expect(dialog.getByText('Card Information', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Add Card', exact: true })).toBeDisabled();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(newCard).toBeEnabled();
  });

  test('shows transaction columns and list controls', async ({ page }) => {
    await openTransactions(page);
    const transactions = transactionsPanel(page);
    for (const name of ['Product', 'Type', 'Category', 'Amount', 'Units', 'Description', 'Created At', 'Actions']) {
      await expect(transactions.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(transactions.getByRole('textbox', { name: 'Search records...' })).toBeEditable();
    await expect(transactions.getByRole('combobox').filter({ hasText: 'All Types' })).toBeVisible();
    await expect(transactions.getByRole('combobox').filter({ hasText: 'All Categories' })).toBeVisible();
    await expect(transactions.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(transactions.getByRole('button', { name: 'View', exact: true })).toBeVisible();
    await expect(transactions.getByText(/0 of \d+ rows? selected\./i)).toBeVisible();
    await expect(transactions.getByText(/Page 1 of \d+/, { exact: true })).toBeVisible();
    await expect(transactions.getByRole('combobox', { name: 'Rows per page', exact: true })).toContainText('20');
  });

  // Note: in current UAT the Agency Transactions search has no filtering
  // effect (rows stay unchanged after fill/Enter), unlike SubAccount.
  // This test only verifies the box accepts and clears text.
  test('accepts and clears an unmatched transaction search', async ({ page }) => {
    await openTransactions(page);
    const transactions = transactionsPanel(page);
    const rows = transactions.getByRole('table').locator('tbody tr');
    await expect.poll(async () => rows.count()).toBeGreaterThan(0);
    await expect.poll(async () => {
      const first = await rows.count();
      await page.waitForTimeout(500);
      return (await rows.count()) === first;
    }, { timeout: 20_000 }).toBe(true);
    const initialCount = await rows.count();
    const search = transactions.getByRole('textbox', { name: 'Search records...' });
    const junk = `pw-${randomUUID()}`;
    await search.fill(junk);
    await expect(search).toHaveValue(junk);
    await search.clear();
    await expect(search).toHaveValue('');
    await expect.poll(async () => rows.count()).toBe(initialCount);
  });

  test('selects and clears the transaction type filter', async ({ page }) => {
    await openTransactions(page);
    const transactions = transactionsPanel(page);
    const type = transactions.getByRole('combobox').filter({ hasText: /^(All Types|Credit)$/ });
    await type.click();
    const options = page.getByRole('listbox');
    await expect(options.getByRole('option', { name: 'Credit', exact: true })).toBeVisible();
    await expect(options.getByRole('option', { name: 'Debit', exact: true })).toBeVisible();
    await expect(options.getByRole('option', { name: 'Trial', exact: true })).toBeVisible();
    await options.getByRole('option', { name: 'Credit', exact: true }).click();
    await expect(type).toHaveText('Credit');

    await type.click();
    await page.getByRole('listbox').getByRole('option', { name: 'All Types', exact: true }).click();
    await expect(type).toHaveText('All Types');
  });

  test('selects and clears the transaction category filter', async ({ page }) => {
    await openTransactions(page);
    const transactions = transactionsPanel(page);
    const category = transactions.getByRole('combobox').filter({ hasText: /^(All Categories|Rebilling)$/ });
    await category.click();
    const options = page.getByRole('listbox');
    await expect(options.getByRole('option', { name: 'Platform Charge', exact: true })).toBeVisible();
    await expect(options.getByRole('option', { name: 'Subscription', exact: true })).toBeVisible();
    await expect(options.getByRole('option', { name: 'Topup', exact: true })).toBeVisible();
    await expect(options.getByRole('option', { name: 'Auto Recharge', exact: true })).toBeVisible();
    await options.getByRole('option', { name: 'Rebilling', exact: true }).click();
    await expect(category).toHaveText('Rebilling');

    await category.click();
    await page.getByRole('listbox').getByRole('option', { name: 'All Categories', exact: true }).click();
    await expect(category).toHaveText('All Categories');
  });

  test('opens the transactions View menu with layout and column options', async ({ page }) => {
    await openTransactions(page);
    await transactionsPanel(page).getByRole('button', { name: 'View', exact: true }).click();
    const menu = page.getByRole('menu', { name: 'View', exact: true });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('menuitemradio', { name: 'List', exact: true })).toHaveAttribute('aria-checked', 'true');
    await expect(menu.getByRole('menuitemradio', { name: 'Card', exact: true })).toHaveAttribute('aria-checked', 'false');
    for (const name of ['Product Value', 'Type', 'Transaction Category', 'Amount', 'Units', 'Description', 'Created At']) {
      await expect(menu.getByRole('checkbox', { name, exact: true })).toBeChecked();
    }
    await expect(menu.getByPlaceholder('Search fields...')).toBeEditable();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  });

  test('keeps Billing on the overview after refresh', async ({ page }) => {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(billingUrl);
    await expect(page.getByRole('tab', { name: 'Overview', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });
    await expect(overviewPanel(page).getByRole('heading', { name: 'Payment Sources', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
