// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/settings-pipeline.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Pipeline
// File: settings-pipeline.spec.js   |   Page: /setting?tab=pipeline
// Run:  npm.cmd run test:settings-pipeline -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Open Settings > Pipeline and check the table and toolbar.
//   2. Search for an unmatched name and clear the search.
//   3. Open the template library from Add and close it.
//   4. Start a pipeline from scratch, cancel, and reopen to check the reset.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { randomUUID } from 'node:crypto'; // Used to build unique search/name values
import { switchOrganization, agencyEmail, agencyPassword } from '../test-support/switch-organization';

const baseUrl = process.env.FRANMANTRA_URL || 'https://uat.franmantra.com'; // Base site URL (override with FRANMANTRA_URL)
const pipelinePath = '/setting?tab=pipeline'; // Path for the Pipeline settings tab
const pipelineUrl = new URL(pipelinePath, baseUrl).href; // Full Pipeline settings URL
const email = agencyEmail; // Login email from .env
const password = agencyPassword; // Login password from .env

// Settings traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 }); // Disable recording; 15s per action

test.describe('SubAccount Pipeline Settings', () => { // Group all Pipeline settings checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test
  test.skip(!agencyEmail || !agencyPassword, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run the Sub Account via Agency tests.'); // Skip cleanly without credentials

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Pipeline settings
    // Agency login + organization switch
    await switchOrganization(page, 'PAS Digital Technology', { continueAs: 'agency' });
    await page.getByRole('button', { name: 'Settings', exact: true }).click(); // 6) Open Settings
    await page.getByRole('link', { name: 'Pipeline', exact: true }).and(page.locator(`a[href="${pipelinePath}"]`)).click(); // 7) Click the Pipeline link matching the href
    await expect(page).toHaveURL(pipelineUrl); // 8) Confirm the URL
    await expect(page.getByRole('main').getByRole('heading', { name: 'Pipeline', exact: true })) // 9) Expect the Pipeline heading...
      .toBeVisible({ timeout: 20_000 }); // ...within 20 seconds
  });

  test('shows the pipeline settings list and toolbar', async ({ page }) => { // Test: list + toolbar
    const main = page.getByRole('main'); // The main area
    for (const name of ['Name', 'Description', 'Published', 'Created At', 'Updated At', 'Actions']) { // Expected columns
      await expect(main.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each column visible
    }
    await expect(main.getByPlaceholder('Search records...', { exact: true })).toBeEditable(); // Search editable
    await expect(main.getByRole('button', { name: 'Add', exact: true })).toBeEnabled(); // Add enabled
    await expect(main.getByRole('button', { name: 'Export', exact: true })).toBeVisible(); // Export visible
    await expect(main.getByRole('button', { name: 'View', exact: true })).toBeVisible(); // View visible
  });

  test('shows an empty state for an unmatched pipeline search', async ({ page }) => { // Test: empty search
    const main = page.getByRole('main'); // The main area
    const search = main.getByPlaceholder('Search records...', { exact: true }); // Search box
    await search.fill(`pw-${randomUUID()}`); // Search for a unique value
    await expect(main.getByText('No records found', { exact: true })).toBeVisible({ timeout: 20_000 }); // Empty state appears
    await search.clear(); // Clear the search
    await expect(search).toHaveValue(''); // Search box is empty
  });

  test('opens and closes the template library from Pipeline Settings', async ({ page }) => { // Test: template library
    await page.getByRole('main').getByRole('button', { name: 'Add', exact: true }).click(); // Open the Add menu
    const menu = page.getByRole('menu', { name: 'Add', exact: true }); // The Add menu
    await expect(menu.getByRole('menuitem', { name: 'From Scratch', exact: true })).toBeVisible(); // From Scratch item visible
    await menu.getByRole('menuitem', { name: 'Using Template', exact: true }).click(); // Choose Using Template
    const dialog = page.getByRole('dialog', { name: 'Pipeline Templates', exact: true }); // The template library dialog
    await expect(dialog.getByRole('textbox', { name: 'Search by name, keyword, or tag', exact: true })).toBeEditable(); // Template search editable
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close the library
    await expect(dialog).toBeHidden(); // Dialog hidden
  });

  test('discards a pipeline draft when canceled', async ({ page }) => { // Test: discard from-scratch draft
    const add = page.getByRole('main').getByRole('button', { name: 'Add', exact: true }); // The Add button
    const fromScratch = page.getByRole('menuitem', { name: 'From Scratch', exact: true }); // From Scratch item
    const dialog = page.getByRole('dialog', { name: 'Create Pipeline', exact: true }); // Create Pipeline dialog
    const name = dialog.getByPlaceholder('eg. Standard Sales Process', { exact: true }); // Name field
    const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true }); // Cancel button

    await add.click(); // Open the Add menu
    await fromScratch.click(); // Start from scratch
    await name.fill(`PW draft ${randomUUID()}`); // Type a draft name
    await cancel.click(); // Cancel without saving
    await expect(dialog).toBeHidden(); // Dialog closes

    await add.click(); // Reopen the Add menu
    await fromScratch.click(); // Start from scratch again
    await expect(name).toHaveValue(''); // Draft name was discarded
    await cancel.click(); // Close the dialog
  });
});
