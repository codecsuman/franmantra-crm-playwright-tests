// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/settings-custom-fields.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Custom Fields
// File: settings-custom-fields.spec.js   |   Page: /setting?tab=customFields
// Run:  npm.cmd run test:settings-custom-fields -- --headed
//
// What this test does (repeat by hand in UAT):
//   1. Open Settings -> Custom Fields; All Fields columns and toolbar.
//   2. Search junk -> "No records found"; clear.
//   3. Switch All Fields / All Folders tabs.
//   4. Add -> component selection -> field details; Back returns.
//   5. Unsaved field wizard draft is discarded on Close.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { randomUUID } from 'node:crypto'; // randomUUID builds unique fake values for searches
import { switchOrganization, agencyEmail, agencyPassword } from '../test-support/switch-organization';

const customFieldsUrl = 'https://uat.franmantra.com/setting?tab=customFields'; // The UAT page this spec tests
const email = agencyEmail; // Login email read from .env (empty string if not set)
const password = agencyPassword; // Login password read from .env (empty string if not set)

// Turn off trace/video/screenshot so credentials are never saved; 15s action timeout.
test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

test.describe('SubAccount Custom Fields Settings', () => { // Group all Custom Fields checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test on slow UAT

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open the page
    test.skip(!agencyEmail || !agencyPassword, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run the Sub Account via Agency tests.');
    // Agency login + organization switch
    await switchOrganization(page, 'PAS Digital Technology', { continueAs: 'agency' });
    await page.getByRole('button', { name: 'Settings', exact: true }).click(); // 6) Open Settings
    await page.getByRole('link', { name: 'Custom Fields', exact: true }).click(); // 7) Open Custom Fields
    await expect(page).toHaveURL(customFieldsUrl); // 8) Confirm we are on the custom fields tab
    await expect(page.getByRole('tab').filter({ hasText: 'All Fields' })) // 9) Find the All Fields tab...
      .toHaveAttribute('aria-selected', 'true', { timeout: 20_000 }); // ...and confirm it is selected
  });

  test('shows the field list and its controls', async ({ page }) => { // Test: list columns + toolbar
    const panel = page.getByRole('tabpanel'); // The active tab panel that holds the table
    for (const name of ['Field Name', 'Type', 'Group Name', 'Access Key', 'Created At']) { // Expected column names
      await expect(panel.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each column header must be visible
    }
    await expect(panel.getByRole('textbox', { name: 'Search records...' })).toBeEditable(); // Search box is editable
    await expect(panel.getByRole('button', { name: 'Add', exact: true })).toBeEnabled(); // Add button is enabled
    await expect(panel.getByRole('button', { name: 'Export', exact: true })).toBeVisible(); // Export button is visible
    await expect(panel.getByRole('button', { name: 'View', exact: true })).toBeVisible(); // View button is visible
  });

  test('shows an empty state for an unmatched field search', async ({ page }) => { // Test: no-match search
    const panel = page.getByRole('tabpanel'); // Active panel
    const search = panel.getByRole('textbox', { name: 'Search records...' }); // Search box
    await search.fill(`pw-${randomUUID()}`); // Type a unique value that cannot match any record
    await expect(panel.getByText('No records found', { exact: true })).toBeVisible({ timeout: 20_000 }); // Empty state appears
    await search.clear(); // Clear the search box
    await expect(search).toHaveValue(''); // Search box is empty again
  });

  test('switches between the field and folder lists', async ({ page }) => { // Test: tab switching
    const fields = page.getByRole('tab').filter({ hasText: 'All Fields' }); // The All Fields tab
    const folders = page.getByRole('tab').filter({ hasText: 'All Folders' }); // The All Folders tab
    const panel = page.getByRole('tabpanel'); // The active panel

    await folders.click(); // Switch to the All Folders tab
    await expect(folders).toHaveAttribute('aria-selected', 'true'); // Folders tab is now selected
    for (const name of ['Folder Name', 'Type', 'Fields Count']) { // Expected folder columns
      await expect(panel.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each folder column visible
    }
    await expect(panel.getByRole('button', { name: 'Add Folder', exact: true })).toBeEnabled(); // Add Folder is enabled

    await fields.click(); // Switch back to All Fields
    await expect(fields).toHaveAttribute('aria-selected', 'true'); // Fields tab is selected
    await expect(panel.getByRole('columnheader', { name: 'Field Name', exact: true })).toBeVisible(); // Field Name column visible
  });

  test('opens the field wizard and returns to component selection', async ({ page }) => { // Test: wizard steps
    await page.getByRole('tabpanel').getByRole('button', { name: 'Add', exact: true }).click(); // Click Add to open the wizard
    const dialog = page.getByRole('dialog', { name: 'Add Custom Field' }); // The Add Custom Field dialog
    await expect(dialog.getByRole('heading', { name: 'Component Options', exact: true })).toBeVisible(); // Step 1 shows component options
    await expect(dialog.getByRole('button', { name: 'Back', exact: true })).toBeDisabled(); // Back is disabled on step 1
    await dialog.getByRole('button', { name: 'Next', exact: true }).click(); // Go to step 2

    await expect(dialog.getByRole('heading', { name: 'Field Selected', exact: true })).toBeVisible(); // Step 2 heading
    await expect(dialog.getByPlaceholder('eg. Favorite Product Feature', { exact: true })).toBeEditable(); // Field name box editable
    await expect(dialog.getByRole('combobox', { name: 'Type', exact: true })).toContainText('Contact'); // Type defaults to Contact
    await expect(dialog.getByRole('combobox', { name: 'Group', exact: true })).toContainText('Default'); // Group defaults to Default
    await dialog.getByRole('button', { name: 'Back', exact: true }).click(); // Go back to step 1
    await expect(dialog.getByRole('heading', { name: 'Component Options', exact: true })).toBeVisible(); // Step 1 heading again
  });

  test('discards an unsaved field when the wizard closes', async ({ page }) => { // Test: draft discard on close
    const add = page.getByRole('tabpanel').getByRole('button', { name: 'Add', exact: true }); // Add button
    const dialog = page.getByRole('dialog', { name: 'Add Custom Field' }); // Dialog
    const next = dialog.getByRole('button', { name: 'Next', exact: true }); // Next button
    const fieldName = dialog.getByPlaceholder('eg. Favorite Product Feature', { exact: true }); // Field name box

    await add.click(); // Open the wizard
    await next.click(); // Move to step 2
    await fieldName.fill(`Playwright field ${randomUUID()}`); // Type a unique draft name
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close without saving
    await expect(dialog).toBeHidden(); // Dialog is gone

    await add.click(); // Reopen the wizard
    await expect(dialog.getByRole('heading', { name: 'Component Options', exact: true })).toBeVisible(); // Starts again at step 1
    await next.click(); // Move to step 2
    await expect(fieldName).toHaveValue(''); // Draft name was discarded
  });
});
