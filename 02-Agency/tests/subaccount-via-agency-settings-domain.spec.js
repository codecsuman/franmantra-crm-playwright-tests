// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/settings-domain.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Domain
// File: settings-domain.spec.js   |   Page: /setting?tab=domain
// Run:  npm.cmd run test:settings-domain -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Domain table columns: Root Domain, Hosts, Domain Type, Target Website,
//      Provisioning, Verified At, Actions; search + Rows per page.
//   2. Search for a random invalid domain -> "No records found".
//   3. Connect a Domain: Website Domain needs a target website; Brand Domain
//      does not. Continue enables/disables accordingly.
//   4. Brand Domain wizard advances to Enter Host and Back returns to type
//      selection.
//   5. Closing an unsaved host restarts the wizard at domain selection.
//   6. Refresh keeps Domain settings open.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { randomUUID } from 'node:crypto'; // Used to build a unique invalid domain
import { switchOrganization, agencyEmail, agencyPassword } from '../test-support/switch-organization';

const domainUrl = 'https://uat.franmantra.com/setting?tab=domain'; // Domain settings page URL
const email = agencyEmail; // Login email from .env
const password = agencyPassword; // Login password from .env

// Settings traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 }); // Disable recording; 15s per action

test.describe('SubAccount Domain Settings', () => { // Group all Domain settings checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Domain settings
    test.skip(!agencyEmail || !agencyPassword, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run the Sub Account via Agency tests.');
    // Agency login + organization switch
    await switchOrganization(page, 'PAS Digital Technology', { continueAs: 'agency' });
    await page.getByRole('button', { name: 'Settings', exact: true }).click(); // 6) Open Settings
    await page.locator('a[href="/setting?tab=domain"]').click(); // 7) Click the Domain settings link
    await expect(page).toHaveURL(domainUrl); // 8) Confirm the URL
    await expect(page.getByRole('heading', { name: 'Domains', exact: true })).toBeVisible({ timeout: 20_000 }); // 9) Domains heading visible
  });

  test('shows domain columns and list controls', async ({ page }) => { // Test: table columns + controls
    for (const name of ['Root Domain', 'Hosts', 'Domain Type', 'Target Website', 'Provisioning', 'Verified At', 'Actions']) { // Expected columns
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each column visible
    }
    await expect(page.getByPlaceholder('Search records...')).toBeEditable(); // Search box editable
    await expect(page.getByRole('button', { name: 'Connect a Domain', exact: true })).toBeEnabled(); // Connect a Domain enabled
    await expect(page.getByRole('button', { name: 'Export', exact: true })).toBeVisible(); // Export visible
    await expect(page.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible(); // Rows-per-page visible
  });

  test('searches for an unmatched domain', async ({ page }) => { // Test: empty search result
    await page.getByPlaceholder('Search records...').fill(`pw-${randomUUID()}.invalid`); // Search for a unique invalid domain
    await expect(page.getByRole('heading', { name: 'No records found', exact: true })).toBeVisible({ timeout: 20_000 }); // Empty state appears
    await expect(page.getByRole('button', { name: 'Go to next page', exact: true })).toBeDisabled(); // No next page
    await page.getByPlaceholder('Search records...').clear(); // Clear the search
    await expect(page.getByPlaceholder('Search records...')).toHaveValue(''); // Search box is empty
  });

  test('requires a target website for a website domain', async ({ page }) => { // Test: website-domain requirement
    await page.getByRole('button', { name: 'Connect a Domain', exact: true }).click(); // Open the wizard
    const dialog = page.getByRole('dialog'); // The wizard dialog
    await expect(dialog.getByRole('heading', { name: 'Custom Domain', exact: true })).toBeVisible(); // Custom Domain heading visible
    await dialog.getByRole('button', { name: /^Website Domain Serve/ }).click(); // Choose Website Domain
    await expect(dialog.getByRole('combobox')).toBeVisible(); // Target website dropdown appears
    await expect(dialog.getByRole('button', { name: 'Continue', exact: true })).toBeDisabled(); // Continue disabled until target chosen
    await dialog.getByRole('button', { name: 'Brand Domain Use this host as the main CRM and app domain for this business.', exact: true }).click(); // Switch to Brand Domain
    await expect(dialog.getByRole('combobox')).toHaveCount(0); // Target website dropdown gone
    await expect(dialog.getByRole('button', { name: 'Continue', exact: true })).toBeEnabled(); // Continue now enabled
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close without saving
    await expect(dialog).toBeHidden(); // Dialog hidden
  });

  test('opens the brand host step and returns to domain type selection', async ({ page }) => { // Test: host step + Back
    await page.getByRole('button', { name: 'Connect a Domain', exact: true }).click(); // Open the wizard
    const dialog = page.getByRole('dialog'); // The wizard dialog
    await dialog.getByRole('button', { name: /^Brand Domain Use/ }).click(); // Choose Brand Domain
    await dialog.getByRole('button', { name: 'Continue', exact: true }).click(); // Continue to host step
    await expect(dialog.getByRole('heading', { name: 'Enter Host', exact: true })).toBeVisible(); // Enter Host heading visible
    await expect(dialog.getByPlaceholder('example.com', { exact: true })).toBeEditable(); // Host field editable
    await expect(dialog.getByRole('button', { name: 'Request Domain', exact: true })).toBeVisible(); // Request Domain button visible
    await dialog.getByRole('button', { name: 'Back', exact: true }).click(); // Go back
    await expect(dialog.getByRole('heading', { name: 'Choose Domain Type', exact: true })).toBeVisible(); // Back on type chooser
    await expect(dialog.getByRole('button', { name: 'Continue', exact: true })).toBeEnabled(); // Continue enabled again
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close
  });

  test('closes an unsaved host and starts the wizard at domain selection', async ({ page }) => { // Test: unsaved host reset
    await page.getByRole('button', { name: 'Connect a Domain', exact: true }).click(); // Open the wizard
    const dialog = page.getByRole('dialog'); // The wizard dialog
    await dialog.getByRole('button', { name: /^Brand Domain Use/ }).click(); // Choose Brand Domain
    await dialog.getByRole('button', { name: 'Continue', exact: true }).click(); // Continue to host step
    await dialog.getByPlaceholder('example.com', { exact: true }).fill('playwright.example.com'); // Type a draft host
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close without saving
    await expect(dialog).toBeHidden(); // Dialog hidden
    await page.getByRole('button', { name: 'Connect a Domain', exact: true }).click(); // Reopen the wizard
    await expect(dialog.getByRole('heading', { name: 'Choose Domain Type', exact: true })).toBeVisible(); // Restarts at type chooser
    await dialog.getByRole('button', { name: /^Brand Domain Use/ }).click(); // Choose Brand Domain
    await dialog.getByRole('button', { name: 'Continue', exact: true }).click(); // Continue to host step
    await expect(dialog.getByPlaceholder('example.com', { exact: true })).toHaveValue(''); // Draft host was discarded
    await dialog.getByRole('button', { name: 'Close', exact: true }).click(); // Close
  });

  test('keeps domain settings accessible after refresh', async ({ page }) => { // Test: refresh persistence
    await page.reload(); // Refresh the page
    await expect(page).toHaveURL(domainUrl); // Still on the domain URL
    await expect(page.getByRole('heading', { name: 'Domains', exact: true })).toBeVisible({ timeout: 20_000 }); // Heading visible
    await expect(page.getByRole('button', { name: 'Connect a Domain', exact: true })).toBeEnabled(); // Connect a Domain enabled
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email); // Still signed in
  });
});
