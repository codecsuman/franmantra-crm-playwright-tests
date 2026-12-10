// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/accounts.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Accounts
// File: accounts.spec.js   |   Page: /accounts
// Run:  npm.cmd run test:accounts -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Open /accounts and check columns (Business Name, Email, Created By,
//      Created At, Status, Actions) and toolbar (Search, Add, Export, Rows).
//   2. Search an existing business name; search junk -> "No records found".
//   3. Add -> Create Account: business name required, email optional/invalid.
//   4. Fill a draft then Cancel -> reopening is empty.
//   5. Row menu View -> account details; Edit -> business name locked, unsaved
//      email edits are discarded on Cancel.
//   6. Pagination Next/First; refresh keeps you signed in on /accounts.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { randomUUID } from 'node:crypto'; // randomUUID builds unique fake values
import accountsData from '../../01-SubAccount/TestData/accounts.data.js'; // Shared fake account strings for forms/searches
import { switchOrganization, agencyEmail, agencyPassword } from '../test-support/switch-organization';

const baseUrl = process.env.FRANMANTRA_URL || ''; // Base site URL from .env (empty if not set)
const loginUrl = `${baseUrl}/login`; // Login page URL
const accountsUrl = `${baseUrl}/accounts`; // Accounts page URL
const email = agencyEmail; // Login email from .env
const password = agencyPassword; // Login password from .env

test.use({ trace: 'off', video: 'off', screenshot: 'off' }); // Disable recording of sensitive data

test.describe('FranMantra Accounts', () => { // Group all Accounts checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Accounts
    test.skip(!agencyEmail || !agencyPassword, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run the Sub Account via Agency tests.');
    // Agency login + organization switch
    await switchOrganization(page, 'PAS Digital Technology', { continueAs: 'agency' });
    await page.getByRole('navigation').getByRole('link', { name: 'Accounts', exact: true }).click(); // 6) Open Accounts from the nav
    await expect(page).toHaveURL(accountsUrl); // 7) Confirm the URL
    await expect(page.getByRole('table')).toBeVisible({ timeout: 20_000 }); // 8) The accounts table is visible
    await expect(page.getByRole('button', { name: 'Open menu', exact: true }).first()).toBeVisible({ timeout: 20_000 }); // 9) The first row menu loads
  });

  test('shows the account list, columns and toolbar', async ({ page }) => { // Test: list + toolbar
    await expect(page.getByRole('tab', { name: 'Accounts', exact: true })).toHaveAttribute('aria-selected', 'true'); // Accounts tab is selected
    for (const name of ['Business Name', 'Email', 'Created By', 'Created At', 'Status', 'Actions']) { // Expected columns
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each column header is visible
    }
    await expect(page.getByPlaceholder('Search records...')).toBeEditable(); // Search box is editable
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeEnabled(); // Add button is enabled
    await expect(page.getByRole('button', { name: 'Export', exact: true })).toBeVisible(); // Export button is visible
    await expect(page.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible(); // Rows-per-page selector is visible
  });

  test('finds an existing account by business name', async ({ page }) => { // Test: search finds a known row
    const firstRow = page.getByRole('row').filter({ has: page.getByRole('button', { name: 'Open menu', exact: true }) }).first(); // The first data row (has a row menu)
    const businessName = (await firstRow.getByRole('cell').nth(1).innerText()).trim(); // Read the business name from column 2
    await page.getByPlaceholder('Search records...').fill(businessName); // Search for that exact business name
    await expect(page.getByRole('cell', { name: businessName, exact: true }).first()).toBeVisible(); // The matching row is shown
    // Wait for the debounced search to finish filtering all displayed rows.
    await expect.poll(async () => { // Keep checking until...
      const names = await page.getByRole('table').locator('tbody tr td:nth-child(2)').allTextContents(); // ...read all names in column 2
      return names.length > 0 && names.every(name => name.toLowerCase().includes(businessName.toLowerCase())); // ...every row contains the search text
    }).toBe(true); // Pass once the condition is true
  });

  test('shows no matches for an unknown account and restores the list when cleared', async ({ page }) => { // Test: no-match + clear
    const search = page.getByPlaceholder('Search records...'); // Search box
    await search.fill(`${accountsData.noMatchPrefix}${randomUUID()}`); // Type a unique value that cannot exist
    await expect(page.getByRole('main').getByText('No records found', { exact: true })).toBeVisible({ timeout: 10_000 }); // Empty state appears
    await expect(page.getByRole('button', { name: 'Open menu', exact: true })).toHaveCount(0); // No data rows remain
    await search.clear(); // Clear the search
    await expect(page.getByRole('button', { name: 'Open menu', exact: true }).first()).toBeVisible({ timeout: 10_000 }); // Rows come back
  });

  test('requires a business name and allows an optional email', async ({ page }) => { // Test: create form validation
    await page.getByRole('button', { name: 'Add', exact: true }).click(); // Open the create form
    const dialog = page.getByRole('dialog', { name: 'Create Account', exact: true }); // The Create Account dialog
    await expect(dialog.getByRole('button', { name: 'Add Account', exact: true })).toBeDisabled(); // Submit disabled with empty name
    await dialog.getByPlaceholder('eg. franmantra').fill(accountsData.formValidationName); // Type a business name
    await expect(dialog.getByPlaceholder('eg. info@franmantra.com')).toHaveValue(''); // Email stays optional/empty
    await expect(dialog.getByRole('button', { name: 'Add Account', exact: true })).toBeEnabled(); // Submit is enabled with a name
    await dialog.getByPlaceholder('eg. franmantra').clear(); // Clear the business name
    await expect(dialog.getByRole('button', { name: 'Add Account', exact: true })).toBeDisabled(); // Submit disabled again
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Cancel the form
    await expect(dialog).toBeHidden(); // Dialog is closed
  });

  test('rejects an invalid email in the create form', async ({ page }) => { // Test: invalid email handling
    await page.getByRole('button', { name: 'Add', exact: true }).click(); // Open the create form
    const dialog = page.getByRole('dialog', { name: 'Create Account', exact: true }); // The dialog
    await dialog.getByPlaceholder('eg. franmantra').fill(accountsData.emailValidationName); // Type a business name
    await dialog.getByPlaceholder('eg. info@franmantra.com').fill(accountsData.invalidEmail); // Type an invalid email
    await dialog.getByPlaceholder('eg. franmantra').click(); // Move focus so validation runs
    await expect(dialog.getByText('Invalid email format', { exact: true })).toBeVisible(); // Error message appears
    await expect(dialog.getByRole('button', { name: 'Add Account', exact: true })).toBeDisabled(); // Submit is blocked
    await dialog.getByPlaceholder('eg. info@franmantra.com').fill(accountsData.validEmail); // Replace with a valid email
    await dialog.getByPlaceholder('eg. franmantra').click(); // Move focus again
    await expect(dialog.getByText('Invalid email format', { exact: true })).toBeHidden(); // Error clears
    await expect(dialog.getByRole('button', { name: 'Add Account', exact: true })).toBeEnabled(); // Submit is enabled
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Cancel the form
  });

  test('discards a completed create form when cancelled', async ({ page }) => { // Test: draft discard on cancel
    const businessName = `${accountsData.cancelledNamePrefix} ${randomUUID()}`; // Unique draft business name
    await page.getByRole('button', { name: 'Add', exact: true }).click(); // Open the create form
    const dialog = page.getByRole('dialog', { name: 'Create Account', exact: true }); // The dialog
    await dialog.getByPlaceholder('eg. franmantra').fill(businessName); // Type the draft name
    await dialog.getByPlaceholder('eg. info@franmantra.com').fill(accountsData.validEmail); // Type a valid email
    await expect(dialog.getByRole('button', { name: 'Add Account', exact: true })).toBeEnabled(); // Submit would be allowed
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Cancel instead of saving
    await expect(dialog).toBeHidden(); // Dialog closes
    await page.getByPlaceholder('Search records...').fill(businessName); // Search for the draft name
    await expect(page.getByRole('main').getByText('No records found', { exact: true })).toBeVisible({ timeout: 10_000 }); // It was never saved
    await page.getByRole('button', { name: 'Add', exact: true }).click(); // Reopen the form
    await expect(dialog.getByPlaceholder('eg. franmantra')).toHaveValue(''); // Name field is empty
    await expect(dialog.getByPlaceholder('eg. info@franmantra.com')).toHaveValue(''); // Email field is empty
  });

  test('opens the selected account details', async ({ page }) => { // Test: View details
    const row = page.getByRole('row').filter({ has: page.getByRole('button', { name: 'Open menu', exact: true }) }).first(); // First data row
    const businessName = (await row.getByRole('cell').nth(1).innerText()).trim(); // Read its business name
    await row.getByRole('button', { name: 'Open menu', exact: true }).click(); // Open the row menu
    await page.getByRole('menuitem', { name: 'View', exact: true }).click(); // Click View
    const dialog = page.getByRole('dialog', { name: 'Account', exact: true }); // The account details dialog
    await expect(dialog.getByRole('heading', { name: businessName, exact: true })).toBeVisible(); // Heading shows the business name
    await expect(dialog.getByRole('heading', { name: 'Account Information', exact: true })).toBeVisible(); // Account Information section
    await expect(dialog.getByRole('heading', { name: 'Contact Information', exact: true })).toBeVisible(); // Contact Information section
    await expect(dialog.getByRole('button', { name: 'Account Workspace', exact: true })).toBeVisible(); // Account Workspace button
    await dialog.getByRole('button', { name: 'Close', exact: true }).first().click(); // Close the dialog
    await expect(dialog).toBeHidden(); // Dialog is gone
  });

  test('locks the business name and discards unsaved email edits', async ({ page }) => { // Test: Edit rules + discard
    await page.getByRole('button', { name: 'Open menu', exact: true }).first().click(); // Open the first row menu
    await page.getByRole('menuitem', { name: 'Edit', exact: true }).click(); // Click Edit
    const dialog = page.getByRole('dialog', { name: 'Update Account', exact: true }); // Update Account dialog
    const emailInput = dialog.getByPlaceholder('eg. info@franmantra.com'); // The email field
    const originalEmail = await emailInput.inputValue(); // Remember the current email
    await expect(dialog.getByPlaceholder('eg. franmantra')).toBeDisabled(); // Business name is locked
    await expect(dialog.getByText('Business Name cannot be edited', { exact: true })).toBeVisible(); // Explanation is shown
    await expect(dialog.getByRole('button', { name: 'Update Account', exact: true })).toBeDisabled(); // Update disabled until changed
    await emailInput.fill(`${accountsData.editedEmailPrefix}${randomUUID()}${accountsData.editedEmailDomain}`); // Type a new email
    await expect(dialog.getByRole('button', { name: 'Update Account', exact: true })).toBeEnabled(); // Update is now enabled
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Cancel without saving
    await expect(dialog).toBeHidden(); // Dialog closes
    await page.getByRole('button', { name: 'Open menu', exact: true }).first().click(); // Reopen the row menu
    await page.getByRole('menuitem', { name: 'Edit', exact: true }).click(); // Click Edit again
    await expect(emailInput).toHaveValue(originalEmail); // Old email is still there (edit was discarded)
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Close the dialog
  });

  test('moves to the next page and returns to the first page', async ({ page }) => { // Test: pagination
    const next = page.getByRole('button', { name: 'Go to next page', exact: true }); // Next page button
    test.skip(await next.isDisabled(), 'Pagination requires more than one page of accounts.'); // Skip if there is only one page
    await expect(page.getByRole('button', { name: 'Go to previous page', exact: true })).toBeDisabled(); // Previous disabled on page 1
    await next.click(); // Go to page 2
    await expect(page.getByRole('main')).toContainText(/Page 2 of \d+/); // Page 2 is shown
    await page.getByRole('button', { name: 'Go to first page', exact: true }).click(); // Jump back to page 1
    await expect(page.getByRole('main')).toContainText(/Page 1 of \d+/); // Page 1 is shown
    await expect(page.getByRole('button', { name: 'Go to previous page', exact: true })).toBeDisabled(); // Previous disabled again
  });

  test('keeps Accounts accessible after refresh', async ({ page }) => { // Test: refresh persistence
    await page.reload(); // Refresh the page
    await expect(page).toHaveURL(accountsUrl); // Still on /accounts
    await expect(page.getByRole('button', { name: 'Open menu', exact: true }).first()).toBeVisible({ timeout: 20_000 }); // Rows load again
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email); // Still signed in as your email
    await expect(page.getByRole('tab', { name: 'Accounts', exact: true })).toHaveAttribute('aria-selected', 'true'); // Accounts tab still selected
  });
});
