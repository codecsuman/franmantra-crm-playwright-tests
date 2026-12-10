// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/settings-sources.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Sources
// File: settings-sources.spec.js   |   Page: /setting?tab=sources
// Run:  npm.cmd run test:settings-sources -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Open Settings > Sources and check the columns, toolbar, and pagination.
//   2. Search for an unmatched source and clear the search.
//   3. Open View and check the column controls.
//   4. Check that Add requires a name, then cancel and reopen to check the reset.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { randomUUID } from 'node:crypto'; // Used to build unique search/name values
import { switchOrganization, agencyEmail, agencyPassword } from '../test-support/switch-organization';

const baseUrl = process.env.FRANMANTRA_URL || 'https://uat.franmantra.com'; // Base site URL (override with FRANMANTRA_URL)
const sourcesUrl = new URL('/setting?tab=sources', baseUrl).href; // Sources settings page URL
const email = agencyEmail; // Login email from .env
const password = agencyPassword; // Login password from .env

// Settings traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 }); // Disable recording; 15s per action

test.describe('SubAccount Sources Settings', () => { // Group all Sources checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test
  test.skip(!agencyEmail || !agencyPassword, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run the Sub Account via Agency tests.'); // Skip cleanly without credentials

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Sources
    // Agency login + organization switch
    await switchOrganization(page, 'PAS Digital Technology', { continueAs: 'agency' });
    await page.getByRole('button', { name: 'Settings', exact: true }).click(); // 6) Open Settings
    await page.getByRole('link', { name: 'Sources', exact: true }).click(); // 7) Click the Sources link
    await expect(page).toHaveURL(sourcesUrl); // 8) Confirm the URL
    await expect(page.getByRole('heading', { name: 'Sources', exact: true })).toBeVisible({ timeout: 20_000 }); // 9) Sources heading visible
  });

  test('shows the sources list, toolbar, and pagination', async ({ page }) => { // Test: list + toolbar
    const main = page.getByRole('main'); // The main area
    for (const name of ['Name', 'Status', 'Created At', 'Updated At', 'Actions']) { // Expected columns
      await expect(main.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each column visible
    }
    await expect(main.getByRole('textbox', { name: 'Search sources', exact: true })).toBeEditable(); // Search editable
    await expect(main.getByRole('button', { name: 'Add', exact: true })).toBeEnabled(); // Add enabled
    await expect(main.getByRole('button', { name: 'View', exact: true })).toBeEnabled(); // View enabled
    await expect(main.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible(); // Rows-per-page visible
  });

  test('shows an empty state for an unmatched source search', async ({ page }) => { // Test: empty search
    const main = page.getByRole('main'); // The main area
    const search = main.getByRole('textbox', { name: 'Search sources', exact: true }); // Search box
    await search.fill(`pw-${randomUUID()}`); // Search for a unique value
    await expect(main.getByRole('heading', { name: 'No records found', exact: true })) // Expect the empty state...
      .toBeVisible({ timeout: 20_000 }); // ...within 20 seconds
    await expect(main.getByRole('button', { name: 'Go to next page', exact: true })).toBeDisabled(); // No next page
    await search.clear(); // Clear the search
    await expect(search).toHaveValue(''); // Search box is empty
  });

  test('opens the source column controls from View', async ({ page }) => { // Test: View column controls
    await page.getByRole('main').getByRole('button', { name: 'View', exact: true }).click(); // Open the View menu
    for (const name of ['Status', 'Created At', 'Updated At']) { // Columns with controls
      await expect(page.getByRole('checkbox', { name, exact: true })).toBeVisible(); // Column checkbox visible
      await expect(page.getByRole('button', { name: `Reorder ${name}`, exact: true })).toBeVisible(); // Reorder handle visible
    }
    await page.keyboard.press('Escape'); // Close the menu
    await expect(page.getByRole('checkbox', { name: 'Status', exact: true })).toBeHidden(); // Controls hidden
  });

  test('requires a source name and clears the draft when canceled', async ({ page }) => { // Test: required name + discard
    const add = page.getByRole('main').getByRole('button', { name: 'Add', exact: true }); // The Add button
    const dialog = page.getByRole('dialog', { name: 'Create Source', exact: true }); // Create Source dialog
    const name = dialog.getByRole('textbox', { name: 'Name', exact: true }); // Name field
    const submit = dialog.getByRole('button', { name: 'Add', exact: true }); // Dialog Add/submit button
    const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true }); // Cancel button

    await add.click(); // Open the dialog
    await expect(submit).toBeDisabled(); // Submit disabled while empty
    await name.fill(`PW Source ${randomUUID()}`); // Type a unique name
    await expect(submit).toBeEnabled(); // Submit enabled with a name
    await cancel.click(); // Cancel without saving
    await expect(dialog).toBeHidden(); // Dialog closes

    await add.click(); // Reopen the dialog
    await expect(name).toHaveValue(''); // Draft name was discarded
    await expect(submit).toBeDisabled(); // Submit disabled again
    await cancel.click(); // Close the dialog
  });
});
