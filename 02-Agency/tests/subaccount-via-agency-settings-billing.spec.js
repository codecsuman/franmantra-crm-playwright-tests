// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/settings-billing.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Billing
// File: settings-billing.spec.js   |   Page: /setting?tab=billing
// Run:  npm.cmd run test:settings-billing -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Open Billing and check Payment Sources on the Overview tab.
//   2. Open New Card and close the dialog.
//   3. Open Transactions and check the table and list controls.
//   4. Search for an unmatched transaction and clear the search.
//   5. Choose Credit in the type filter, clear it, and return to Overview.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { randomUUID } from 'node:crypto'; // Used to build a unique search string
import { switchOrganization, agencyEmail, agencyPassword } from '../test-support/switch-organization';

const baseUrl = process.env.FRANMANTRA_URL || 'https://uat.franmantra.com'; // Base site URL (override with FRANMANTRA_URL)
const billingUrl = new URL('/setting?tab=billing', baseUrl).href; // Billing settings page URL
const email = agencyEmail; // Login email from .env
const password = agencyPassword; // Login password from .env

// Settings traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 }); // Disable recording; 15s per action

test.describe('SubAccount Billing Settings', () => { // Group all Billing checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test
  test.skip(!agencyEmail || !agencyPassword, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run the Sub Account via Agency tests.'); // Skip cleanly without credentials

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Billing
    // Agency login + organization switch
    await switchOrganization(page, 'PAS Digital Technology', { continueAs: 'agency' });
    await page.getByRole('button', { name: 'Settings', exact: true }).click(); // 6) Open Settings
    await page.getByRole('link', { name: 'Billing', exact: true }).click(); // 7) Click the Billing link
    await expect(page).toHaveURL(billingUrl); // 8) Confirm the URL
    await expect(page.getByRole('tab', { name: 'Overview', exact: true, selected: true })) // 9) Find the selected Overview tab...
      .toBeVisible({ timeout: 20_000 }); // ...and confirm it is visible
  });

  test('shows payment sources on the billing overview', async ({ page }) => { // Test: Overview payment sources
    const overview = page.getByRole('tabpanel', { name: 'Overview', exact: true }); // The Overview panel
    await expect(overview.getByRole('heading', { name: 'Payment Sources', exact: true })).toBeVisible(); // Payment Sources heading visible
    await expect(overview.getByRole('button', { name: '+ New Card', exact: true })).toBeEnabled(); // + New Card enabled
  });

  test('opens and dismisses the New Card dialog', async ({ page }) => { // Test: New Card dialog
    const newCard = page.getByRole('button', { name: '+ New Card', exact: true }); // The + New Card button
    await newCard.click(); // Open the dialog
    const dialog = page.getByRole('dialog'); // The dialog
    await expect(dialog).toBeVisible(); // Dialog is open
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close without adding a card
    await expect(dialog).toBeHidden(); // Dialog hidden
    await expect(newCard).toBeEnabled(); // Back on the overview
  });

  test('shows transaction columns and list controls', async ({ page }) => { // Test: Transactions columns + controls
    await page.getByRole('tab', { name: 'Transactions', exact: true }).click(); // Open Transactions
    const transactions = page.getByRole('tabpanel', { name: 'Transactions', exact: true }); // The Transactions panel
    for (const name of ['Product', 'Type', 'Category', 'Amount', 'Units', 'Description', 'Created At', 'Actions']) { // Expected columns
      await expect(transactions.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each column visible
    }
    await expect(transactions.getByRole('textbox', { name: 'Search records...' })).toBeEditable(); // Search editable
    await expect(transactions.getByRole('combobox').filter({ hasText: 'All Types' })).toBeVisible(); // Type filter visible
    await expect(transactions.getByRole('combobox').filter({ hasText: 'All Categories' })).toBeVisible(); // Category filter visible
    await expect(transactions.getByRole('button', { name: 'Export', exact: true })).toBeVisible(); // Export visible
    await expect(transactions.getByRole('button', { name: 'View', exact: true })).toBeVisible(); // View visible
  });

  test('shows an empty state for an unmatched transaction search', async ({ page }) => { // Test: empty search
    await page.getByRole('tab', { name: 'Transactions', exact: true }).click(); // Open Transactions
    const transactions = page.getByRole('tabpanel', { name: 'Transactions', exact: true }); // The Transactions panel
    const search = transactions.getByRole('textbox', { name: 'Search records...' }); // Search box
    await search.fill(`pw-${randomUUID()}`); // Search for a unique value
    await expect(transactions.getByText('No records found', { exact: true })).toBeVisible({ timeout: 20_000 }); // Empty state appears
    await search.clear(); // Clear the search
    await expect(search).toHaveValue(''); // Search box is empty
  });

  test('selects and clears a transaction type filter', async ({ page }) => { // Test: type filter
    await page.getByRole('tab', { name: 'Transactions', exact: true }).click(); // Open Transactions
    const transactions = page.getByRole('tabpanel', { name: 'Transactions', exact: true }); // The Transactions panel
    const type = transactions.getByRole('combobox').filter({ hasText: /^(All Types|Credit)$/ }); // The Type filter
    await type.click(); // Open the filter
    const options = page.getByRole('listbox'); // The dropdown list
    await options.getByRole('option', { name: 'Credit', exact: true }).click(); // Choose Credit
    await expect(type).toHaveText('Credit'); // Filter now shows Credit

    await type.click(); // Open the filter again
    await options.getByRole('option', { name: 'All Types', exact: true }).click(); // Reset to All Types
    await expect(type).toHaveText('All Types'); // Filter shows All Types
    await page.getByRole('tab', { name: 'Overview', exact: true }).click(); // Return to Overview
    await expect(page.getByRole('heading', { name: 'Payment Sources', exact: true })).toBeVisible(); // Payment Sources visible
  });
});
