// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/settings-update.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Update
// File: settings-update.spec.js   |   Page: /setting?tab=updateApplication
// Run:  npm.cmd run test:settings-update -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Check the Changelog and release filters.
//   2. Filter to major releases, then switch back to All.
//   3. Search for an unmatched release and clear the search.
//   4. Collapse the open release and reopen it to check the details.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { randomUUID } from 'node:crypto'; // Used to build a unique search string
import { openSettingsPage } from '../test-support/switch-organization'; // Shared login + settings navigation helper

const releaseName = /^v\d+\.\S+/i; // Matches a release button label like "v1.2 ..."

// Settings traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 }); // Disable recording; 15s per action

test.describe('SubAccount Update Settings', () => { // Group all Update/Changelog checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Update
    await openSettingsPage(page, 'updateApplication', 'Update'); // Log in and open the tab via the helper
    await expect(page.getByRole('main').getByRole('heading', { name: 'Changelog', exact: true })) // Expect the Changelog heading...
      .toBeVisible({ timeout: 20_000 }); // ...within 20 seconds
  });

  test('shows the release filters, search, and published entries', async ({ page }) => { // Test: filters + entries
    const main = page.getByRole('main'); // The main area
    for (const name of ['All', 'Major', 'Minor', 'Patch', 'Bug Fixes']) { // Release category filters
      await expect(main.getByRole('button', { name, exact: true })).toBeVisible(); // Each filter visible
    }
    await expect(main.getByRole('textbox', { name: 'Search updates...', exact: true })).toBeEditable(); // Search editable
    await expect(main.getByRole('button', { name: releaseName }).first()).toBeVisible(); // At least one release visible
  });

  test('filters major releases and restores other categories when cleared', async ({ page }) => { // Test: Major filter
    const main = page.getByRole('main'); // The main area
    const majorRelease = main.getByRole('button', { name: /^v\d+\.\S+ major\b/i }); // Buttons for major releases
    const patchRelease = main.getByRole('button', { name: /^v\d+\.\S+ patch\b/i }); // Buttons for patch releases
    await expect(patchRelease.first()).toBeVisible(); // A patch release is visible before filtering

    await main.getByRole('button', { name: 'Major', exact: true }).click(); // Filter to Major
    await expect(majorRelease.first()).toBeVisible(); // Major release visible
    await expect(patchRelease).toHaveCount(0); // Patch releases hidden

    await main.getByRole('button', { name: 'All', exact: true }).click(); // Switch back to All
    await expect(patchRelease.first()).toBeVisible(); // Patch release visible again
  });

  test('shows an empty state for an unmatched update search', async ({ page }) => { // Test: empty search
    const main = page.getByRole('main'); // The main area
    const search = main.getByRole('textbox', { name: 'Search updates...', exact: true }); // Search box
    await search.fill(`pw-${randomUUID()}`); // Search for a unique value
    await expect(main.getByRole('heading', { name: 'No Changelog Entries', exact: true })).toBeVisible(); // Empty state heading visible
    await expect(main.getByRole('button', { name: releaseName })).toHaveCount(0); // No release buttons remain
    await search.clear(); // Clear the search
    await expect(main.getByRole('button', { name: releaseName }).first()).toBeVisible(); // Releases return
  });

  test('collapses and reopens the latest release details', async ({ page }) => { // Test: collapse/reopen release
    const main = page.getByRole('main'); // The main area
    const latest = main.getByRole('button', { name: releaseName }).first(); // The latest release button
    const details = main.getByRole('region', { name: releaseName }); // The release details region
    await expect(latest).toHaveAttribute('aria-expanded', 'true'); // Latest release starts expanded
    await expect(details).toBeVisible(); // Details visible

    await latest.click(); // Collapse it
    await expect(latest).toHaveAttribute('aria-expanded', 'false'); // It reports collapsed
    await expect(details).toBeHidden(); // Details hidden

    await latest.click(); // Reopen it
    await expect(latest).toHaveAttribute('aria-expanded', 'true'); // It reports expanded
    await expect(details).toBeVisible(); // Details visible again
  });
});
