// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/settings-custom-values.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Custom Values
// File: settings-custom-values.spec.js   |   Page: /setting?tab=customValues
// Run:  npm.cmd run test:settings-custom-values -- --headed
//
// What this test does (repeat by hand in UAT):
//   1. Open Settings -> Custom Values; All Values columns and toolbar.
//   2. Search junk -> "No records found"; clear.
//   3. Switch All Values / All Folders tabs.
//   4. Add -> value type options and default folder; change the type.
//   5. Unsaved name/content is discarded on Cancel.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { randomUUID } from 'node:crypto'; // randomUUID builds unique fake values for searches
import { switchOrganization, agencyEmail, agencyPassword } from '../test-support/switch-organization';

const customValuesUrl = 'https://uat.franmantra.com/setting?tab=customValues'; // The UAT page this spec tests
const email = agencyEmail; // Login email read from .env (empty string if not set)
const password = agencyPassword; // Login password read from .env (empty string if not set)

// Turn off trace/video/screenshot so credentials are never saved; 15s action timeout.
test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

test.describe('SubAccount Custom Values Settings', () => { // Group all Custom Values checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test on slow UAT

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open the page
    test.skip(!agencyEmail || !agencyPassword, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run the Sub Account via Agency tests.');
    // Agency login + organization switch
    await switchOrganization(page, 'PAS Digital Technology', { continueAs: 'agency' });
    await page.getByRole('button', { name: 'Settings', exact: true }).click(); // 6) Open Settings
    await page.getByRole('link', { name: 'Custom Values', exact: true }).click(); // 7) Open Custom Values
    await expect(page).toHaveURL(customValuesUrl); // 8) Confirm we are on the custom values tab
    await expect(page.getByRole('tab', { name: 'All Values', exact: true, selected: true })) // 9) Find the selected All Values tab...
      .toBeVisible({ timeout: 20_000 }); // ...and confirm it is visible
  });

  test('shows the value list columns and controls', async ({ page }) => { // Test: list columns + toolbar
    const values = page.getByRole('tabpanel', { name: 'All Values', exact: true }); // The All Values panel
    for (const name of ['Name', 'Value', 'Folder Name', 'Access Key', 'Created At']) { // Expected column names
      await expect(values.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each column header must be visible
    }
    await expect(values.getByRole('textbox', { name: 'Search records...' })).toBeEditable(); // Search box is editable
    await expect(values.getByRole('button', { name: 'Add', exact: true })).toBeEnabled(); // Add button is enabled
    await expect(values.getByRole('button', { name: 'Export', exact: true })).toBeVisible(); // Export button is visible
    await expect(values.getByRole('button', { name: 'View', exact: true })).toBeVisible(); // View button is visible
  });

  test('shows an empty state for an unmatched value search', async ({ page }) => { // Test: no-match search
    const values = page.getByRole('tabpanel', { name: 'All Values', exact: true }); // All Values panel
    const search = values.getByRole('textbox', { name: 'Search records...' }); // Search box
    await search.fill(`pw-${randomUUID()}`); // Type a unique value that cannot match any record
    await expect(values.getByText('No records found', { exact: true })).toBeVisible({ timeout: 20_000 }); // Empty state appears
    await search.clear(); // Clear the search box
    await expect(search).toHaveValue(''); // Search box is empty again
  });

  test('switches between the values and folders tabs', async ({ page }) => { // Test: tab switching
    const folders = page.getByRole('tabpanel', { name: 'All Folders', exact: true }); // The All Folders panel
    await page.getByRole('tab', { name: 'All Folders', exact: true }).click(); // Switch to the All Folders tab
    await expect(folders.getByRole('columnheader', { name: 'Folder Name', exact: true })).toBeVisible(); // Folder Name column visible
    await expect(folders.getByRole('button', { name: 'Add Folder', exact: true })).toBeEnabled(); // Add Folder is enabled

    await page.getByRole('tab', { name: 'All Values', exact: true }).click(); // Switch back to All Values
    const values = page.getByRole('tabpanel', { name: 'All Values', exact: true }); // All Values panel again
    await expect(values.getByRole('columnheader', { name: 'Value', exact: true })).toBeVisible(); // Value column visible
  });

  test('shows the default value configuration and available types', async ({ page }) => { // Test: Add dialog + type options
    await page.getByRole('tabpanel').getByRole('button', { name: 'Add', exact: true }).click(); // Click Add to open the dialog
    const dialog = page.getByRole('dialog', { name: 'Add Custom Value', exact: true }); // The Add Custom Value dialog
    const type = dialog.getByRole('combobox', { name: 'Value Type', exact: true }); // Value Type dropdown
    await expect(type).toContainText('Text Input'); // Default type is Text Input
    await expect(dialog.getByRole('combobox', { name: 'Organization Folder', exact: true })).toContainText('Default'); // Default folder is Default
    await expect(dialog.getByPlaceholder('e.g., Customer Support Email', { exact: true })).toBeEditable(); // Name box editable
    await expect(dialog.getByPlaceholder('e.g., support@company.com', { exact: true })).toBeEditable(); // Content box editable

    await type.click(); // Open the Value Type dropdown
    const options = page.getByRole('listbox'); // The dropdown list
    await expect(options.getByRole('option', { name: 'Text Input', exact: true, selected: true })).toBeVisible(); // Text Input is selected
    await expect(options.getByRole('option', { name: 'Multi Select', exact: true })).toBeVisible(); // Multi Select is available
    await options.getByRole('option', { name: 'Single Select', exact: true }).click(); // Choose Single Select
    await expect(type).toContainText('Single Select'); // Dropdown now shows Single Select
  });

  test('discards unsaved name and content when the form is canceled', async ({ page }) => { // Test: draft discard on cancel
    const add = page.getByRole('tabpanel').getByRole('button', { name: 'Add', exact: true }); // Add button
    const dialog = page.getByRole('dialog', { name: 'Add Custom Value', exact: true }); // Dialog
    const name = dialog.getByPlaceholder('e.g., Customer Support Email', { exact: true }); // Name box
    const content = dialog.getByPlaceholder('e.g., support@company.com', { exact: true }); // Content box

    await add.click(); // Open the dialog
    await name.fill('Playwright Support Email'); // Type a draft name
    await content.fill('support@example.com'); // Type draft content
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); // Cancel without saving
    await expect(dialog).toBeHidden(); // Dialog is gone

    await add.click(); // Reopen the dialog
    await expect(name).toHaveValue(''); // Draft name was discarded
    await expect(content).toHaveValue(''); // Draft content was discarded
  });
});
