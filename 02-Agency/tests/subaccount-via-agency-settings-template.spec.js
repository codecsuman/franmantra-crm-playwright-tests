// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/settings-template.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Template
// File: settings-template.spec.js   |   Page: /setting?tab=template
// Run:  npm.cmd run test:settings-template -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Open Settings > Template and check the list columns and toolbar.
//   2. Search for an unmatched template name and clear the search.
//   3. Open Add and check that Email is offered (no Sms).
//   4. Open Add > Email and check the Text/Html editor submenu, then dismiss it.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { randomUUID } from 'node:crypto'; // Used to build unique search/name values
import { switchOrganization, agencyEmail, agencyPassword } from '../test-support/switch-organization';

const baseUrl = process.env.FRANMANTRA_URL || 'https://uat.franmantra.com'; // Base site URL (override with FRANMANTRA_URL)
const templateUrl = new URL('/setting?tab=template', baseUrl).href; // Template settings page URL
const email = agencyEmail; // Login email from .env
const password = agencyPassword; // Login password from .env

// Settings traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 }); // Disable recording; 15s per action

test.describe('SubAccount Template Settings', () => { // Group all Template checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test
  test.skip(!agencyEmail || !agencyPassword, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run the Sub Account via Agency tests.'); // Skip cleanly without credentials

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Template
    // Agency login + organization switch
    await switchOrganization(page, 'PAS Digital Technology', { continueAs: 'agency' });
    await page.getByRole('button', { name: 'Settings', exact: true }).click(); // 6) Open Settings
    await page.getByRole('link', { name: 'Template', exact: true }).click(); // 7) Click the Template link
    await expect(page).toHaveURL(templateUrl); // 8) Confirm the URL
    await expect(page.getByRole('main').getByRole('heading', { name: 'Template', exact: true })) // 9) Expect the Template heading...
      .toBeVisible({ timeout: 20_000 }); // ...within 20 seconds
  });

  test('shows the template list and toolbar', async ({ page }) => { // Test: list + toolbar
    const main = page.getByRole('main'); // The main area
    for (const name of ['Name', 'Type', 'Status', 'Created At', 'Updated At', 'Actions']) { // Expected columns
      await expect(main.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each column visible
    }
    await expect(main.getByPlaceholder('Search records...', { exact: true })).toBeEditable(); // Search editable
    await expect(main.getByText('Add', { exact: true })).toBeVisible(); // Add visible
    await expect(main.getByRole('button', { name: 'Export', exact: true })).toBeVisible(); // Export visible
    await expect(main.getByRole('button', { name: 'View', exact: true })).toBeVisible(); // View visible
  });

  test('shows an empty state for an unmatched template search', async ({ page }) => { // Test: empty search
    const main = page.getByRole('main'); // The main area
    const search = main.getByPlaceholder('Search records...', { exact: true }); // Search box
    await search.fill(`pw-${randomUUID()}`); // Search for a unique value
    await expect(main.getByText('No records found', { exact: true })).toBeVisible({ timeout: 20_000 }); // Empty state appears
    await search.clear(); // Clear the search
    await expect(search).toHaveValue(''); // Search box is empty
  });

  // The Template Add menu offers only Email (no Sms).
  test('offers Email (only) in the Add menu', async ({ page }) => { // Test: Add menu types
    await page.getByRole('main').getByText('Add', { exact: true }).click(); // Open the Add menu
    const menu = page.getByRole('menu', { name: 'Add', exact: true }); // The Add menu
    await expect(menu.getByRole('menuitem', { name: 'Email', exact: true })).toBeVisible(); // Email item visible
    await expect(menu.getByRole('menuitem', { name: 'Sms', exact: true })).toHaveCount(0); // Sms is no longer offered
    await page.keyboard.press('Escape'); // Close the menu
    await expect(menu).toBeHidden(); // Menu hidden
  });

  test('opens the Email editors submenu from the Add menu', async ({ page }) => { // Test: Email editor submenu
    const menu = page.getByRole('menu', { name: 'Add', exact: true }); // The Add menu
    await page.getByRole('main').getByText('Add', { exact: true }).click(); // Open the Add menu
    await page.getByRole('menuitem', { name: 'Email', exact: true }).click(); // Choose Email
    const submenu = page.getByRole('menu', { name: 'Email', exact: true }); // The Email submenu
    await expect(submenu).toBeVisible(); // Submenu visible
    await expect(submenu.getByRole('menuitem', { name: 'Text editor', exact: true })).toBeVisible(); // Text editor visible
    await expect(submenu.getByRole('menuitem', { name: 'Html editor', exact: true })).toBeVisible(); // Html editor visible
    await page.keyboard.press('Escape'); // Close the submenu
    await expect(submenu).toBeHidden(); // Submenu hidden
    await page.keyboard.press('Escape'); // Close the Add menu
    await expect(menu).toBeHidden(); // Menu hidden
  });
});
