// @ts-check
// ---------------------------------------------------------------------------
// SUB ACCOUNT VIA AGENCY — same checks as 01-SubAccount/tests/settings-mail-parser.spec.js
// Setup: Agency login > Account menu > Current Organization > PAS Digital
//        Technology > Continue as agency.
// Helper: 02-Agency/test-support/switch-organization.js
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Mail Parser
// File: settings-mail-parser.spec.js   |   Page: /setting?tab=parser
// Run:  npm.cmd run test:settings-mail-parser -- --headed
//
// What this test does (repeat these steps by hand in UAT):
//   1. Mail Parser table columns: Name, Identifier, Priority, Source, Status,
//      Created At, Actions; search, Create Parser, Export, Rows per page.
//   2. Search for a random string -> "No records found"; clearing resets.
//   3. Create Parser opens /parser/builder; Back to Mail Parser returns.
//   4. Submitting an empty builder shows "Parser name is required" and
//      "Identifier is required".
//   5. Custom source field vs "Choose from Sources" dropdown.
//   6. Sample email content edits save/cancel correctly.
//   7. Refresh keeps Mail Parser open.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test'; // Playwright runner + assertions (test, expect)
import { randomUUID } from 'node:crypto'; // Used to build a unique search string
import { switchOrganization, agencyEmail, agencyPassword } from '../test-support/switch-organization';

const parserUrl = 'https://uat.franmantra.com/setting?tab=parser'; // Mail Parser settings page URL
const builderUrl = 'https://uat.franmantra.com/parser/builder'; // Parser builder page URL
const email = agencyEmail; // Login email from .env
const password = agencyPassword; // Login password from .env

async function openBuilder(page) { // Helper: open the parser builder
  await page.getByRole('button', { name: 'Create Parser', exact: true }).click(); // Click Create Parser
  await expect(page).toHaveURL(builderUrl); // Confirm the builder URL
  await expect(page.getByRole('heading', { name: 'Create New Parser', exact: true })).toBeVisible({ timeout: 20_000 }); // Builder heading visible
}

// Settings traces and videos can contain credentials and workspace data.
test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 }); // Disable recording; 15s per action

test.describe('SubAccount Mail Parser Settings', () => { // Group all Mail Parser checks
  test.setTimeout(180_000); // Allow up to 180 seconds per test

  test.beforeEach(async ({ page }) => { // Runs before every test: log in and open Mail Parser
    test.skip(!agencyEmail || !agencyPassword, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to run the Sub Account via Agency tests.');
    // Agency login + organization switch
    await switchOrganization(page, 'PAS Digital Technology', { continueAs: 'agency' });
    await page.getByRole('button', { name: 'Settings', exact: true }).click(); // 6) Open Settings
    await page.locator('a[href="/setting?tab=parser"]').click(); // 7) Click the Mail Parser link
    await expect(page).toHaveURL(parserUrl); // 8) Confirm the URL
    await expect(page.getByRole('heading', { name: 'Mail Parser', exact: true })).toBeVisible({ timeout: 20_000 }); // 9) Mail Parser heading visible
  });

  test('shows parser columns and list controls', async ({ page }) => { // Test: columns + controls
    for (const name of ['Name', 'Identifier', 'Priority', 'Source', 'Status', 'Created At', 'Actions']) { // Expected columns
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible(); // Each column visible
    }
    await expect(page.getByPlaceholder('Search records...')).toBeEditable(); // Search box editable
    await expect(page.getByRole('button', { name: 'Create Parser', exact: true })).toBeEnabled(); // Create Parser enabled
    await expect(page.getByRole('button', { name: 'Export', exact: true })).toBeVisible(); // Export visible
    await expect(page.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible(); // Rows-per-page visible
  });

  test('shows an empty result for an unmatched parser', async ({ page }) => { // Test: empty search result
    await page.getByPlaceholder('Search records...').fill(`pw-no-match-${randomUUID()}`); // Search for a unique string
    await expect(page.getByRole('heading', { name: 'No records found', exact: true })).toBeVisible({ timeout: 20_000 }); // Empty state appears
    await expect(page.getByRole('button', { name: 'Go to next page', exact: true })).toBeDisabled(); // No next page
    await page.getByPlaceholder('Search records...').clear(); // Clear the search
    await expect(page.getByPlaceholder('Search records...')).toHaveValue(''); // Search box is empty
  });

  test('opens the builder and returns to the parser list', async ({ page }) => { // Test: builder + back
    await openBuilder(page); // Open the builder
    await expect(page.getByPlaceholder('eg. Franmantra Leads', { exact: true })).toBeEditable(); // Name field editable
    await expect(page.getByPlaceholder('eg. franmantra-leads-124', { exact: true })).toBeEditable(); // Identifier field editable
    await expect(page.getByRole('spinbutton', { name: 'Priority *', exact: true })).toBeEditable(); // Priority field editable
    await expect(page.getByRole('switch', { name: 'Published', exact: true })).toBeVisible(); // Published switch visible
    await expect(page.getByRole('switch', { name: 'Parser Notifications', exact: true })).toBeVisible(); // Notifications switch visible
    await expect(page.getByRole('heading', { name: 'Parsed Fields', exact: true })).toBeVisible(); // Parsed Fields heading visible
    await page.getByRole('button', { name: 'Back to Mail Parser', exact: true }).click(); // Go back to the list
    await expect(page).toHaveURL(parserUrl); // Back on the parser URL
    await expect(page.getByRole('heading', { name: 'Mail Parser', exact: true })).toBeVisible(); // Mail Parser heading visible
  });

  test('requires a parser name and identifier', async ({ page }) => { // Test: required errors
    await openBuilder(page); // Open the builder
    await page.getByRole('button', { name: 'Create Parser', exact: true }).click(); // Submit empty builder
    await expect(page.getByText('Parser name is required', { exact: true })).toBeVisible(); // Name error visible
    await expect(page.getByText('Identifier is required', { exact: true })).toBeVisible(); // Identifier error visible
    await expect(page).toHaveURL(builderUrl); // Still on the builder
  });

  test('switches between a custom source and source selection', async ({ page }) => { // Test: custom vs dropdown source
    await openBuilder(page); // Open the builder
    await page.getByRole('button', { name: 'Enter a custom source', exact: true }).click(); // Choose custom source
    await page.getByPlaceholder('eg. form', { exact: true }).fill('Playwright form'); // Type a custom source
    await expect(page.getByRole('combobox', { name: 'Source', exact: true })).toHaveCount(0); // No source dropdown
    await page.getByRole('button', { name: 'Choose from Sources', exact: true }).click(); // Switch to source selection
    await expect(page.getByRole('combobox', { name: 'Source', exact: true })).toBeVisible(); // Source dropdown appears
    await expect(page.getByPlaceholder('eg. form', { exact: true })).toBeHidden(); // Custom source field hidden
  });

  test('edits sample email content within the unsaved builder', async ({ page }) => { // Test: edit sample content
    await openBuilder(page); // Open the builder
    await page.getByRole('button', { name: 'Edit', exact: true }).click(); // Enter sample-email edit mode
    const content = 'Name: Playwright Lead\nEmail: playwright@example.com'; // Sample content with a newline
    await page.getByPlaceholder('Paste your email content here...', { exact: true }).fill(content); // Fill the editor
    await page.getByRole('button', { name: 'Save Content', exact: true }).click(); // Save the content
    await expect(page.getByPlaceholder('Paste your email content here...', { exact: true })).toBeHidden(); // Editor closes
    await page.getByRole('button', { name: 'Edit', exact: true }).click(); // Reopen the editor
    await expect(page.getByPlaceholder('Paste your email content here...', { exact: true })).toHaveValue(content); // Saved content persisted
  });

  test('cancels edits to the sample email content', async ({ page }) => { // Test: cancel content edit
    await openBuilder(page); // Open the builder
    await page.getByRole('button', { name: 'Edit', exact: true }).click(); // Enter sample-email edit mode
    const content = page.getByPlaceholder('Paste your email content here...', { exact: true }); // The editor
    const original = await content.inputValue(); // Remember the content
    await content.fill('Unsaved Playwright email'); // Change it
    await page.getByRole('button', { name: 'Cancel', exact: true }).click(); // Cancel the edit
    await page.getByRole('button', { name: 'Edit', exact: true }).click(); // Reopen the editor
    await expect(content).toHaveValue(original); // Original content restored
  });

  test('keeps Mail Parser accessible after refresh', async ({ page }) => { // Test: refresh persistence
    await page.reload(); // Refresh the page
    await expect(page).toHaveURL(parserUrl); // Still on the parser URL
    await expect(page.getByRole('heading', { name: 'Mail Parser', exact: true })).toBeVisible({ timeout: 20_000 }); // Heading visible
    await expect(page.getByRole('button', { name: 'Create Parser', exact: true })).toBeEnabled(); // Create Parser enabled
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toContainText(email); // Still signed in
  });
});
