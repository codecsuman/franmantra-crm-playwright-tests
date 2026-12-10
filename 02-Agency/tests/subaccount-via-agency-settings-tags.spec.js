// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/settings-tags.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Tags
// File: settings-tags.spec.js   |   Page: /setting?tab=tags
// Run:  npm.cmd run test:settings-tags -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Check the Tags table, list controls, and pagination.
//   2. Search for an unmatched tag and clear the search.
//   3. Enter a tag name and description, cancel, and confirm the draft resets.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { randomUUID } from 'node:crypto'; // Used to build unique search/name values
import { openSettingsPage } from '../test-support/switch-organization'; // Shared login + settings navigation helper

// Settings traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 }); // Disable recording; 15s per action

test.describe('SubAccount Tags Settings', () => { // Group all Tags checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Tags
    await openSettingsPage(page, 'tags', 'Tags'); // Log in and open the tab via the helper
    await expect(page.getByRole('main').getByRole('heading', { name: 'Tags', exact: true })) // Expect the Tags heading...
      .toBeVisible({ timeout: 20_000 }); // ...within 20 seconds
  });

  test('shows the tag columns, toolbar, and pagination', async ({ page }) => { // Test: list + toolbar
    const main = page.getByRole('main'); // The main area
    for (const name of ['Name', 'Color', 'Description', 'Created At', 'Updated At', 'Actions']) { // Expected columns
      await expect(main.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each column visible
    }
    await expect(main.getByRole('textbox', { name: 'Search records...', exact: true })).toBeEditable(); // Search editable
    await expect(main.getByRole('button', { name: 'Add', exact: true })).toBeEnabled(); // Add enabled
    await expect(main.getByRole('button', { name: 'Export', exact: true })).toBeVisible(); // Export visible
    await expect(main.getByRole('button', { name: 'View', exact: true })).toBeVisible(); // View visible
    await expect(main.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible(); // Rows-per-page visible
  });

  test('shows an empty state for an unmatched tag search', async ({ page }) => { // Test: empty search
    const main = page.getByRole('main'); // The main area
    const search = main.getByRole('textbox', { name: 'Search records...', exact: true }); // Search box
    await search.fill(`pw-${randomUUID()}`); // Search for a unique value
    await expect(main.getByRole('heading', { name: 'No records found', exact: true })) // Expect the empty state...
      .toBeVisible({ timeout: 20_000 }); // ...within 20 seconds
    await expect(main.getByRole('button', { name: 'Go to next page', exact: true })).toBeDisabled(); // No next page
    await search.clear(); // Clear the search
    await expect(search).toHaveValue(''); // Search box is empty
  });

  test('clears the unsaved tag name and description when canceled', async ({ page }) => { // Test: discard tag draft
    const add = page.getByRole('main').getByRole('button', { name: 'Add', exact: true }); // The Add button
    const dialog = page.getByRole('dialog', { name: 'Create Tag', exact: true }); // Create Tag dialog
    const name = dialog.getByPlaceholder('eg. webinar-attendee', { exact: true }); // Name field
    const description = dialog.getByPlaceholder('eg. Signed up for the April product demo webinar', { exact: true }); // Description field
    const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true }); // Cancel button

    await add.click(); // Open the dialog
    await expect(dialog.getByText('Color', { exact: true })).toBeVisible(); // Color label visible
    await name.fill(`pw-tag-${randomUUID()}`); // Type a draft name
    await description.fill('Unsaved tag for Playwright.'); // Type a draft description
    await cancel.click(); // Cancel without saving
    await expect(dialog).toBeHidden(); // Dialog closes

    await add.click(); // Reopen the dialog
    await expect(name).toHaveValue(''); // Draft name was discarded
    await expect(description).toHaveValue(''); // Draft description was discarded
    await cancel.click(); // Close the dialog
  });
});
