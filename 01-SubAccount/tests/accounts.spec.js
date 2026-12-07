// @ts-check
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import accountsData from '../TestData/accounts.data.js';

const baseUrl = process.env.FRANMANTRA_URL || '';
const loginUrl = `${baseUrl}/login`;
const accountsUrl = `${baseUrl}/accounts`;
const email = process.env.FRANMANTRA_EMAIL || '';
const password = process.env.FRANMANTRA_PASSWORD || '';

test.use({ trace: 'off', video: 'off', screenshot: 'off' });

test.describe('FranMantra Accounts', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    if (!email || !password) {
      throw new Error('Set FRANMANTRA_EMAIL and FRANMANTRA_PASSWORD in .env or the environment.');
    }
    await page.goto(loginUrl);
    await page.getByPlaceholder('eg. yourname@yourdomain.com').fill(email);
    await page.getByRole('button', { name: 'Proceed', exact: true }).click();
    await page.locator('input[name="password"]').fill(password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.getByRole('navigation').getByRole('link', { name: 'Accounts', exact: true }).click();
    await expect(page).toHaveURL(accountsUrl);
    await expect(page.getByRole('table')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Open menu', exact: true }).first()).toBeVisible({ timeout: 20_000 });
  });

  test('shows the account list, columns and toolbar', async ({ page }) => {
    await expect(page.getByRole('tab', { name: 'Accounts', exact: true })).toHaveAttribute('aria-selected', 'true');
    for (const name of ['Business Name', 'Email', 'Created By', 'Created At', 'Status', 'Actions']) {
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByPlaceholder('Search records...')).toBeEditable();
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible();
  });

  test('finds an existing account by business name', async ({ page }) => {
    const firstRow = page.getByRole('row').filter({ has: page.getByRole('button', { name: 'Open menu', exact: true }) }).first();
    const businessName = (await firstRow.getByRole('cell').nth(1).innerText()).trim();
    await page.getByPlaceholder('Search records...').fill(businessName);
    await expect(page.getByRole('cell', { name: businessName, exact: true }).first()).toBeVisible();
    // Wait for the debounced search to finish filtering all displayed rows.
    await expect.poll(async () => {
      const names = await page.getByRole('table').locator('tbody tr td:nth-child(2)').allTextContents();
      return names.length > 0 && names.every(name => name.toLowerCase().includes(businessName.toLowerCase()));
    }).toBe(true);
  });

  test('shows no matches for an unknown account and restores the list when cleared', async ({ page }) => {
    const search = page.getByPlaceholder('Search records...');
    await search.fill(`${accountsData.noMatchPrefix}${randomUUID()}`);
    await expect(page.getByRole('main').getByText('No records found', { exact: true })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole('button', { name: 'Open menu', exact: true })).toHaveCount(0);
    await search.clear();
    await expect(page.getByRole('button', { name: 'Open menu', exact: true }).first()).toBeVisible({ timeout: 10_000 });
  });

  test('requires a business name and allows an optional email', async ({ page }) => {
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Create Account', exact: true });
    await expect(dialog.getByRole('button', { name: 'Add Account', exact: true })).toBeDisabled();
    await dialog.getByPlaceholder('eg. franmantra').fill(accountsData.formValidationName);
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
    await dialog.getByPlaceholder('eg. franmantra').fill(accountsData.emailValidationName);
    await dialog.getByPlaceholder('eg. info@franmantra.com').fill(accountsData.invalidEmail);
    await dialog.getByPlaceholder('eg. franmantra').click();
    await expect(dialog.getByText('Invalid email format', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Add Account', exact: true })).toBeDisabled();
    await dialog.getByPlaceholder('eg. info@franmantra.com').fill(accountsData.validEmail);
    await dialog.getByPlaceholder('eg. franmantra').click();
    await expect(dialog.getByText('Invalid email format', { exact: true })).toBeHidden();
    await expect(dialog.getByRole('button', { name: 'Add Account', exact: true })).toBeEnabled();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  });

  test('discards a completed create form when cancelled', async ({ page }) => {
    const businessName = `${accountsData.cancelledNamePrefix} ${randomUUID()}`;
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Create Account', exact: true });
    await dialog.getByPlaceholder('eg. franmantra').fill(businessName);
    await dialog.getByPlaceholder('eg. info@franmantra.com').fill(accountsData.validEmail);
    await expect(dialog.getByRole('button', { name: 'Add Account', exact: true })).toBeEnabled();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();
    await page.getByPlaceholder('Search records...').fill(businessName);
    await expect(page.getByRole('main').getByText('No records found', { exact: true })).toBeVisible({ timeout: 10_000 });
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(dialog.getByPlaceholder('eg. franmantra')).toHaveValue('');
    await expect(dialog.getByPlaceholder('eg. info@franmantra.com')).toHaveValue('');
  });

  test('opens the selected account details', async ({ page }) => {
    const row = page.getByRole('row').filter({ has: page.getByRole('button', { name: 'Open menu', exact: true }) }).first();
    const businessName = (await row.getByRole('cell').nth(1).innerText()).trim();
    await row.getByRole('button', { name: 'Open menu', exact: true }).click();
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
    await emailInput.fill(`${accountsData.editedEmailPrefix}${randomUUID()}${accountsData.editedEmailDomain}`);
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
    await page.reload();
    await expect(page).toHaveURL(accountsUrl);
    await expect(page.getByRole('button', { name: 'Open menu', exact: true }).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email);
    await expect(page.getByRole('tab', { name: 'Accounts', exact: true })).toHaveAttribute('aria-selected', 'true');
  });
});
