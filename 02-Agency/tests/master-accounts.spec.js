// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Master account Accounts (via Agency switch)
// File: master-accounts.spec.js   |   Page: /accounts
// Run:  npm.cmd run test:agency-master-accounts -- --headed
//
// Setup (every test): sign in as Agency, switch to the
// master-account organization (Account menu > Organization >
// master-account > Continue as agency), same credentials.
//
// What this test does (repeat these steps by hand in UAT):
//   1. Check columns (Business Name, Email, Created By, Created
//      At, Status, Actions) and toolbar (Search, Add, Export, Rows).
//   2. Search an existing business name; junk -> "No records found".
//   3. Add -> Create Account: business name required, email
//      optional/invalid checks; fill a draft then Cancel and
//      confirm reopening is empty (never Add Account).
//   4. Row menu View -> account details; Edit -> business name
//      locked, unsaved email edits discarded on Cancel.
//   5. Pagination Next/First; refresh keeps you signed in.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { baseUrl, signInWithPassword } from '../../test-support/authentication';

const accountsUrl = new URL('/accounts', baseUrl).href;
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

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
  await page.waitForTimeout(2000); // Let the switch redirect to "/" finish first.
}

/** First data row (has a row menu). */
function firstDataRow(page) {
  return page.getByRole('row').filter({ has: page.getByRole('button', { name: 'Open menu', exact: true }) }).first();
}

test.describe('Master account Accounts (via Agency switch)', () => {
  test.setTimeout(240_000);
  test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify master Accounts via Agency switch.');

  test.beforeEach(async ({ page }) => {
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.goto(accountsUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(accountsUrl);
    await expect(page.getByRole('tab', { name: 'Accounts', exact: true })).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });
    await expect(page.getByRole('table')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Open menu', exact: true }).first()).toBeVisible({ timeout: 20_000 });
  });

  test('shows the account list, columns and toolbar', async ({ page }) => {
    for (const name of ['Business Name', 'Email', 'Created By', 'Created At', 'Status', 'Actions']) {
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByPlaceholder('Search records...')).toBeEditable();
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible();
  });

  test('finds an existing account by business name', async ({ page }) => {
    const businessName = (await firstDataRow(page).getByRole('cell').nth(1).innerText()).trim();
    await page.getByPlaceholder('Search records...').fill(businessName);
    await expect(page.getByRole('cell', { name: businessName, exact: true }).first()).toBeVisible();
    await expect.poll(async () => {
      const names = await page.getByRole('table').locator('tbody tr td:nth-child(2)').allTextContents();
      return names.length > 0 && names.every(name => name.toLowerCase().includes(businessName.toLowerCase()));
    }).toBe(true);
  });

  test('shows no matches for an unknown account and restores the list when cleared', async ({ page }) => {
    const search = page.getByPlaceholder('Search records...');
    await search.fill(`pw-no-match-${randomUUID()}`);
    await expect(page.getByRole('main').getByText('No records found', { exact: true })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole('button', { name: 'Open menu', exact: true })).toHaveCount(0);
    await search.clear();
    await expect(page.getByRole('button', { name: 'Open menu', exact: true }).first()).toBeVisible({ timeout: 10_000 });
  });

  test('requires a business name and allows an optional email', async ({ page }) => {
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Create Account', exact: true });
    await expect(dialog.getByRole('button', { name: 'Add Account', exact: true })).toBeDisabled();
    await dialog.getByPlaceholder('eg. franmantra').fill('PW form validation');
    await expect(dialog.getByPlaceholder('eg. info@franmantra.com')).toHaveValue('');
    await expect(dialog.getByRole('button', { name: 'Add Account', exact: true })).toBeEnabled();
    await dialog.getByPlaceholder('eg. franmantra').clear();
    await expect(dialog.getByRole('button', { name: 'Add Account', exact: true })).toBeDisabled();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test('rejects an invalid email in the create form', async ({ page }) => {
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Create Account', exact: true });
    await dialog.getByPlaceholder('eg. franmantra').fill('PW email validation');
    await dialog.getByPlaceholder('eg. info@franmantra.com').fill('invalid-email');
    await dialog.getByPlaceholder('eg. franmantra').click();
    await expect(dialog.getByText('Invalid email format', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Add Account', exact: true })).toBeDisabled();
    await dialog.getByPlaceholder('eg. info@franmantra.com').fill('playwright@example.com');
    await dialog.getByPlaceholder('eg. franmantra').click();
    await expect(dialog.getByText('Invalid email format', { exact: true })).toBeHidden();
    await expect(dialog.getByRole('button', { name: 'Add Account', exact: true })).toBeEnabled();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  });

  test('discards a completed create form when cancelled', async ({ page }) => {
    const businessName = `PW cancelled ${randomUUID()}`;
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Create Account', exact: true });
    await dialog.getByPlaceholder('eg. franmantra').fill(businessName);
    await dialog.getByPlaceholder('eg. info@franmantra.com').fill('playwright@example.com');
    await expect(dialog.getByRole('button', { name: 'Add Account', exact: true })).toBeEnabled();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();
    await page.getByPlaceholder('Search records...').fill(businessName);
    await expect(page.getByRole('main').getByText('No records found', { exact: true })).toBeVisible({ timeout: 10_000 });
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(dialog.getByPlaceholder('eg. franmantra')).toHaveValue('');
    await expect(dialog.getByPlaceholder('eg. info@franmantra.com')).toHaveValue('');
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  });

  test('opens the selected account details', async ({ page }) => {
    const businessName = (await firstDataRow(page).getByRole('cell').nth(1).innerText()).trim();
    await firstDataRow(page).getByRole('button', { name: 'Open menu', exact: true }).click();
    await page.getByRole('menuitem', { name: 'View', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Account', exact: true });
    await expect(dialog.getByRole('heading', { name: businessName, exact: true })).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Account Information', exact: true })).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Contact Information', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Account Workspace', exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Close', exact: true }).first().click();
    await expect(dialog).toBeHidden();
  });

  test('locks the business name and discards unsaved email edits', async ({ page }) => {
    await page.getByRole('button', { name: 'Open menu', exact: true }).first().click();
    await page.getByRole('menuitem', { name: 'Edit', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Update Account', exact: true });
    const emailInput = dialog.getByPlaceholder('eg. info@franmantra.com');
    const originalEmail = await emailInput.inputValue();
    await expect(dialog.getByPlaceholder('eg. franmantra')).toBeDisabled();
    await expect(dialog.getByText('Business Name cannot be edited', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Update Account', exact: true })).toBeDisabled();
    await emailInput.fill(`pw-${randomUUID()}@example.com`);
    await expect(dialog.getByRole('button', { name: 'Update Account', exact: true })).toBeEnabled();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();
    await page.getByRole('button', { name: 'Open menu', exact: true }).first().click();
    await page.getByRole('menuitem', { name: 'Edit', exact: true }).click();
    await expect(emailInput).toHaveValue(originalEmail);
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  });

  test('moves to the next page and returns to the first page', async ({ page }) => {
    const next = page.getByRole('button', { name: 'Go to next page', exact: true });
    test.skip(await next.isDisabled(), 'Pagination requires more than one page of accounts.');
    await expect(page.getByRole('button', { name: 'Go to previous page', exact: true })).toBeDisabled();
    await next.click();
    await expect(page.getByRole('main')).toContainText(/Page 2 of \d+/);
    await page.getByRole('button', { name: 'Go to first page', exact: true }).click();
    await expect(page.getByRole('main')).toContainText(/Page 1 of \d+/);
    await expect(page.getByRole('button', { name: 'Go to previous page', exact: true })).toBeDisabled();
  });

  test('keeps Accounts accessible after refresh', async ({ page }) => {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(accountsUrl);
    await expect(page.getByRole('button', { name: 'Open menu', exact: true }).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Accounts', exact: true })).toHaveAttribute('aria-selected', 'true');
  });
});
