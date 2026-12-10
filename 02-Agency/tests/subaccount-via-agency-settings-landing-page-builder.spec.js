// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/settings-landing-page-builder.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Landing Page Builder
// File: settings-landing-page-builder.spec.js   |   Page: /setting?tab=landingPageBuilder
// Run:  npm.cmd run test:settings-landing-page-builder -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Check the Landing Page Builder table and Form Builder navigation.
//   2. Search for an unmatched landing page and clear the search.
//   3. Open Form Submissions and check the summary and form search.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { randomUUID } from 'node:crypto'; // Used to build a unique search string
import { openSettingsPage } from '../test-support/switch-organization'; // Shared login + settings navigation helper

// Settings traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 }); // Disable recording; 15s per action

test.describe('SubAccount Landing Page Builder Settings', () => { // Group all Landing Page Builder checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Landing Page Builder
    await openSettingsPage(page, 'landingPageBuilder', 'Landing Page Builder'); // Log in and open the tab via the helper
    await expect(page.getByRole('tab', { name: 'Landing Page Builder', exact: true, selected: true })) // Find the selected tab...
      .toBeVisible({ timeout: 20_000 }); // ...and confirm it is visible
  });

  test('shows the landing page and form builder lists', async ({ page }) => { // Test: both builder lists
    const main = page.getByRole('main'); // The main area
    for (const name of ['Landing Page Builder', 'Form Builder']) { // Builder tabs
      await main.getByRole('tab', { name, exact: true }).click(); // Open this tab
      const panel = main.getByRole('tabpanel', { name, exact: true }); // Its panel
      for (const column of ['Name', 'Description', 'Created At', 'Updated At', 'Actions']) { // Expected columns
        await expect(panel.getByRole('columnheader', { name: column, exact: true })).toBeVisible(); // Each column visible
      }
      await expect(panel.getByRole('textbox', { name: 'Search records...', exact: true })).toBeEditable(); // Search editable
      await expect(panel.getByRole('button', { name: 'Add', exact: true })).toBeEnabled(); // Add enabled
      await expect(panel.getByRole('button', { name: 'Export', exact: true })).toBeVisible(); // Export visible
      await expect(panel.getByRole('button', { name: 'View', exact: true })).toBeVisible(); // View visible
    }
  });

  test('shows an empty state for an unmatched landing page search', async ({ page }) => { // Test: empty search
    const panel = page.getByRole('tabpanel', { name: 'Landing Page Builder', exact: true }); // The Landing Page Builder panel
    const search = panel.getByRole('textbox', { name: 'Search records...', exact: true }); // Search box
    await search.fill(`pw-${randomUUID()}`); // Search for a unique value
    await expect(panel.getByRole('heading', { name: 'No records found', exact: true })) // Expect the empty state...
      .toBeVisible({ timeout: 20_000 }); // ...within 20 seconds
    await expect(panel.getByRole('button', { name: 'Go to next page', exact: true })).toBeDisabled(); // No next page
    await search.clear(); // Clear the search
    await expect(search).toHaveValue(''); // Search box is empty
  });

  test('opens the form submissions dashboard and returns to Landing Page Builder', async ({ page }) => { // Test: Form Submissions
    await page.getByRole('tab', { name: 'Form Submissions', exact: true }).click(); // Open Form Submissions
    const submissions = page.getByRole('tabpanel', { name: 'Form Submissions', exact: true }); // Its panel
    await expect(submissions.getByRole('heading', { name: 'Form Management Dashboard', exact: true })).toBeVisible(); // Dashboard heading visible
    for (const metric of ['Total Forms', 'Total Submissions', 'Avg Submissions/Form']) { // Summary metrics
      await expect(submissions.getByText(metric, { exact: true })).toBeVisible(); // Each metric visible
    }
    await expect(submissions.getByRole('heading', { name: 'Your Forms', exact: true })).toBeVisible(); // Your Forms heading visible
    await expect(submissions.getByPlaceholder('eg. enter the form name', { exact: true })).toBeEditable(); // Form search editable

    await page.getByRole('tab', { name: 'Landing Page Builder', exact: true }).click(); // Return to Landing Page Builder
    await expect(page.getByRole('tabpanel', { name: 'Landing Page Builder', exact: true }).getByRole('table')) // The builder table...
      .toBeVisible(); // ...is visible again
  });
});
