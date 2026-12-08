// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Template
// File: settings-template.spec.js   |   Page: /setting?tab=template
// Run:  npm.cmd run test:settings-template -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Open Settings > Template and check the list columns and toolbar.
//   2. Search for an unmatched template name and clear the search.
//   3. Open Add and check that Email and Sms are available.
//   4. Enter an SMS draft, cancel, and check the fields before and after refreshing.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { randomUUID } from 'node:crypto'; // Used to build unique search/name values

const baseUrl = process.env.FRANMANTRA_URL || 'https://uat.franmantra.com'; // Base site URL (override with FRANMANTRA_URL)
const templateUrl = new URL('/setting?tab=template', baseUrl).href; // Template settings page URL
const email = process.env.FRANMANTRA_EMAIL || ''; // Login email from .env
const password = process.env.FRANMANTRA_PASSWORD || ''; // Login password from .env

// Settings traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 }); // Disable recording; 15s per action

test.describe('SubAccount Template Settings', () => { // Group all Template checks
  test.setTimeout(90_000); // Allow up to 90 seconds per test
  test.skip(!email || !password, 'Set FRANMANTRA_EMAIL and FRANMANTRA_PASSWORD to run Template Settings tests.'); // Skip cleanly without credentials

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Template
    await page.goto(new URL('/login', baseUrl).href); // 1) Open the login page
    await page.locator('input[name="email"]').fill(email); // 2) Type the email
    await page.getByRole('button', { name: 'Proceed', exact: true }).click(); // 3) Advance to password step
    await page.locator('input[name="password"]').fill(password); // 4) Type the password
    await page.getByRole('button', { name: 'Sign in', exact: true }).click(); // 5) Sign in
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

  test('offers Email and Sms in the Add menu', async ({ page }) => { // Test: Add menu types
    await page.getByRole('main').getByText('Add', { exact: true }).click(); // Open the Add menu
    const menu = page.getByRole('menu', { name: 'Add', exact: true }); // The Add menu
    await expect(menu.getByRole('menuitem', { name: 'Email', exact: true })).toBeVisible(); // Email item visible
    await expect(menu.getByRole('menuitem', { name: 'Sms', exact: true })).toBeVisible(); // Sms item visible
    await page.keyboard.press('Escape'); // Close the menu
    await expect(menu).toBeHidden(); // Menu hidden
  });

  test('discards an SMS template draft when canceled', async ({ page }) => { // Test: SMS draft discard (known issue)
    const add = page.getByRole('main').getByText('Add', { exact: true }); // The Add control
    const sms = page.getByRole('menuitem', { name: 'Sms', exact: true }); // Sms menu item
    const dialog = page.getByRole('dialog', { name: 'Add Sms Template', exact: true }); // Add Sms Template dialog
    const name = dialog.getByPlaceholder('e.g., Welcome Onboarding Series - Day 1', { exact: true }); // Name field
    const content = dialog.getByPlaceholder('e.g., Hi', { exact: true }); // Content field
    const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true }); // Cancel button

    await add.click(); // Open the Add menu
    await sms.click(); // Choose Sms
    await name.fill(`PW SMS draft ${randomUUID()}`); // Type a draft name
    await content.fill('Hello from a Playwright draft.'); // Type draft content
    await cancel.click(); // Cancel without saving
    await expect(dialog).toBeHidden(); // Dialog closes

    await add.click(); // Reopen the Add menu
    await sms.click(); // Choose Sms again
    const reopenedDraft = { name: await name.inputValue(), content: await content.inputValue() }; // Capture the reopened draft
    await cancel.click(); // Close the dialog

    await page.reload(); // Refresh the page
    await expect(page).toHaveURL(templateUrl); // Still on the template URL
    await add.click({ timeout: 20_000 }); // Open the Add menu after reload
    await sms.click(); // Choose Sms
    await expect(name).toHaveValue(''); // Name is empty after refresh
    await expect(content).toHaveValue(''); // Content is empty after refresh
    await cancel.click(); // Close the dialog

    test.fail(true, 'UAT retains the canceled SMS draft when reopened before refresh.'); // Known UAT bug: draft survives Cancel until refresh
    expect(reopenedDraft, 'Cancel should clear the SMS draft immediately').toEqual({ name: '', content: '' }); // Documented expected behavior
  });
});
