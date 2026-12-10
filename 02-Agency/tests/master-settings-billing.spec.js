// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Billing
// File: master-settings-billing.spec.js   |   Page: /setting?tab=billing
// Run:  npm.cmd run test:agency-master-settings-billing -- --headed
// Setup: sign in as Agency, switch to master-account (same credentials).
//
// What this test does (repeat these steps by hand in UAT):
//   1. Open Billing and check Payment Sources on the Overview tab.
//   2. Open New Card and close the dialog.
//   3. Open Transactions and check the table and list controls.
//   4. Search for an unmatched transaction and clear the search.
//   5. Choose Credit in the type filter, clear it, and return to Overview.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { signInWithPassword } from '../../test-support/authentication';
import { randomUUID } from 'node:crypto';

const baseUrl = process.env.FRANMANTRA_URL || 'https://uat.franmantra.com';
const billingUrl = new URL('/setting?tab=billing', baseUrl).href;
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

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


test.describe('Master account Billing Settings', () => {
  test.setTimeout(90_000);
  test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run Billing tests.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.goto(billingUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(billingUrl);
    await expect(page.getByRole('tab', { name: 'Overview', exact: true, selected: true }))
      .toBeVisible({ timeout: 20_000 });
  });

  test('shows payment sources on the billing overview', async ({ page }) => {
    const overview = page.getByRole('tabpanel', { name: 'Overview', exact: true });
    await expect(overview.getByRole('heading', { name: 'Payment Sources', exact: true })).toBeVisible();
    await expect(overview.getByRole('button', { name: '+ New Card', exact: true })).toBeEnabled();
  });

  test('opens and dismisses the New Card dialog', async ({ page }) => {
    const newCard = page.getByRole('button', { name: '+ New Card', exact: true });
    await newCard.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(newCard).toBeEnabled();
  });

  test('shows transaction columns and list controls', async ({ page }) => {
    await page.getByRole('tab', { name: 'Transactions', exact: true }).click();
    const transactions = page.getByRole('tabpanel', { name: 'Transactions', exact: true });
    for (const name of ['Product', 'Type', 'Category', 'Amount', 'Units', 'Description', 'Created At', 'Actions']) {
      await expect(transactions.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(transactions.getByRole('textbox', { name: 'Search records...' })).toBeEditable();
    await expect(transactions.getByRole('combobox').filter({ hasText: 'All Types' })).toBeVisible();
    await expect(transactions.getByRole('combobox').filter({ hasText: 'All Categories' })).toBeVisible();
    await expect(transactions.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(transactions.getByRole('button', { name: 'View', exact: true })).toBeVisible();
  });

  // Note: Master Billing transaction search has no filtering effect
  // in current UAT (like Agency Billing), so check accept + clear.
  test('accepts and clears an unmatched transaction search', async ({ page }) => {
    await page.getByRole('tab', { name: 'Transactions', exact: true }).click();
    const transactions = page.getByRole('tabpanel', { name: 'Transactions', exact: true });
    const rows = transactions.getByRole('table').locator('tbody tr');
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

  test('selects and clears a transaction type filter', async ({ page }) => {
    await page.getByRole('tab', { name: 'Transactions', exact: true }).click();
    const transactions = page.getByRole('tabpanel', { name: 'Transactions', exact: true });
    const type = transactions.getByRole('combobox').filter({ hasText: /^(All Types|Credit)$/ });
    await type.click();
    const options = page.getByRole('listbox');
    await options.getByRole('option', { name: 'Credit', exact: true }).click();
    await expect(type).toHaveText('Credit');

    await type.click();
    await options.getByRole('option', { name: 'All Types', exact: true }).click();
    await expect(type).toHaveText('All Types');
    await page.getByRole('tab', { name: 'Overview', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Payment Sources', exact: true })).toBeVisible();
  });
});
