// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/settings-link-manager.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Link Manager
// File: settings-link-manager.spec.js   |   Page: /setting?tab=linkmanager
// Run:  npm.cmd run test:settings-link-manager -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Check the link table and toolbar.
//   2. Search for an unmatched link and clear the search.
//   3. Open Shorten Link, check required fields, and close to discard the draft.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { randomUUID } from 'node:crypto'; // Used to build unique search/URL values
import { openSettingsPage } from '../test-support/switch-organization'; // Shared login + settings navigation helper

// Settings traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 }); // Disable recording; 15s per action

test.describe('SubAccount Link Manager Settings', () => { // Group all Link Manager checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Link Manager
    await openSettingsPage(page, 'linkmanager', 'Link Manager'); // Log in and open the tab via the helper
    await expect(page.getByRole('main').getByRole('heading', { name: 'Link Manager', exact: true })) // Expect the Link Manager heading...
      .toBeVisible({ timeout: 20_000 }); // ...within 20 seconds
  });

  test('shows link reference, URLs, clicks, and list controls', async ({ page }) => { // Test: table + toolbar
    const main = page.getByRole('main'); // The main area
    for (const name of ['Link Reference', 'Short Link', 'Original URL', 'Clicks', 'Created At', 'Actions']) { // Expected columns
      await expect(main.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each column visible
    }
    await expect(main.getByRole('textbox', { name: 'Search records...', exact: true })).toBeEditable(); // Search editable
    await expect(main.getByRole('button', { name: 'Add', exact: true })).toBeEnabled(); // Add enabled
    await expect(main.getByRole('button', { name: 'Export', exact: true })).toBeVisible(); // Export visible
    await expect(main.getByRole('button', { name: 'View', exact: true })).toBeVisible(); // View visible
  });

  test('shows an empty state for an unmatched link search', async ({ page }) => { // Test: empty search
    const main = page.getByRole('main'); // The main area
    const search = main.getByRole('textbox', { name: 'Search records...', exact: true }); // Search box
    await search.fill(`pw-${randomUUID()}`); // Search for a unique value
    await expect(main.getByRole('heading', { name: 'No Links found', exact: true })) // Expect the empty state...
      .toBeVisible({ timeout: 20_000 }); // ...within 20 seconds
    await expect(main.getByRole('button', { name: 'Go to next page', exact: true })).toBeDisabled(); // No next page
    await search.clear(); // Clear the search
    await expect(search).toHaveValue(''); // Search box is empty
  });

  test('requires a URL and reference, then clears both when the draft closes', async ({ page }) => { // Test: required fields + discard
    const add = page.getByRole('main').getByRole('button', { name: 'Add', exact: true }); // The Add button
    const dialog = page.getByRole('dialog').filter({ // The Shorten Link dialog...
      has: page.getByRole('heading', { name: 'Shorten Link', exact: true }), // ...identified by its heading
    });
    const url = dialog.getByPlaceholder('Paste your long link here...', { exact: true }); // URL field
    const reference = dialog.getByPlaceholder('e.g. Marketing Q1', { exact: true }); // Reference field
    const generate = dialog.getByRole('button', { name: 'Generate Short Link', exact: true }); // Generate button
    const close = dialog.getByRole('button', { name: 'Close', exact: true }); // Close button

    await add.click(); // Open the dialog
    await expect(generate).toBeDisabled(); // Generate disabled with empty fields
    const draftUrl = `https://example.com/${randomUUID()}`; // Build a unique fake URL
    await url.fill(draftUrl); // Fill only the URL
    await expect(generate).toBeDisabled(); // Still disabled without a reference
    await reference.fill('PW Link Draft'); // Fill the reference
    await expect(generate).toBeEnabled(); // Both fields present -> enabled
    await url.clear(); // Clear the URL
    await expect(generate).toBeDisabled(); // Disabled again
    await url.fill(draftUrl); // Refill the URL
    await close.click(); // Close without saving
    await expect(dialog).toBeHidden(); // Dialog hidden

    await add.click(); // Reopen the dialog
    await expect(url).toHaveValue(''); // Draft URL discarded
    await expect(reference).toHaveValue(''); // Draft reference discarded
    await expect(generate).toBeDisabled(); // Generate disabled again
    await close.click(); // Close the dialog
  });
});
