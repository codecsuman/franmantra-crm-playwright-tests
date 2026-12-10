// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE â€” Settings: Mail Parser
// File: master-settings-mail-parser.spec.js   |   Page: /setting?tab=parser
// Run:  npm.cmd run test:agency-master-settings-mail-parser -- --headed
// Setup: sign in as Agency, switch to master-account (same credentials).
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
import { test, expect } from '@playwright/test';
import { signInWithPassword } from '../../test-support/authentication';
import { randomUUID } from 'node:crypto';

const parserUrl = 'https://uat.franmantra.com/setting?tab=parser';
const builderUrl = 'https://uat.franmantra.com/parser/builder';
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

async function openBuilder(page) {
  await page.getByRole('button', { name: 'Create Parser', exact: true }).click();
  await expect(page).toHaveURL(builderUrl);
  await expect(page.getByRole('heading', { name: 'Create New Parser', exact: true })).toBeVisible({ timeout: 20_000 });
}

const baseUrl = process.env.FRANMANTRA_URL || 'https://uat.franmantra.com';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15_000 });

/** Switch from the Agency dashboard into the master-account workspace. */
async function switchToMaster(page) {
  await page.getByRole('button', { name: 'Account menu', exact: true }).click();
  await page.waitForTimeout(1500);
  await page.locator('[data-radix-popper-content-wrapper]').locator('button').first().click();
  const listbox = page.getByRole('listbox').last();
  await expect(listbox).toBeVisible({ timeout: 20_000 });
  await listbox.getByRole('option', { name: /master-account/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Switch to sub account', exact: true });
  await expect(dialog).toBeVisible({ timeout: 20_000 });
  await dialog.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('button', { name: /Switch organization/ })).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(2000); // Let the switch redirect to "/" finish first.
}


test.describe('Master account Mail Parser Settings', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify master mail-parser via Agency switch.');
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.goto(parserUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(parserUrl);
    await expect(page.getByRole('heading', { name: 'Mail Parser', exact: true })).toBeVisible({ timeout: 20_000 });
  });

  test('shows parser columns and list controls', async ({ page }) => {
    for (const name of ['Name', 'Identifier', 'Priority', 'Source', 'Status', 'Created At', 'Actions']) {
      await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByPlaceholder('Search records...')).toBeEditable();
    await expect(page.getByRole('button', { name: 'Create Parser', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Rows per page', exact: true })).toBeVisible();
  });

  test('shows an empty result for an unmatched parser', async ({ page }) => {
    await page.getByPlaceholder('Search records...').fill(`pw-no-match-${randomUUID()}`);
    await expect(page.getByRole('heading', { name: 'No records found', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Go to next page', exact: true })).toBeDisabled();
    await page.getByPlaceholder('Search records...').clear();
    await expect(page.getByPlaceholder('Search records...')).toHaveValue('');
  });

  test('opens the builder and returns to the parser list', async ({ page }) => {
    await openBuilder(page);
    await expect(page.getByPlaceholder('eg. Franmantra Leads', { exact: true })).toBeEditable();
    await expect(page.getByPlaceholder('eg. franmantra-leads-124', { exact: true })).toBeEditable();
    await expect(page.getByRole('spinbutton', { name: 'Priority *', exact: true })).toBeEditable();
    await expect(page.getByRole('switch', { name: 'Published', exact: true })).toBeVisible();
    await expect(page.getByRole('switch', { name: 'Parser Notifications', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Parsed Fields', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Back to Mail Parser', exact: true }).click();
    await expect(page).toHaveURL(parserUrl);
    await expect(page.getByRole('heading', { name: 'Mail Parser', exact: true })).toBeVisible();
  });

  test('requires a parser name and identifier', async ({ page }) => {
    await openBuilder(page);
    await page.getByRole('button', { name: 'Create Parser', exact: true }).click();
    await expect(page.getByText('Parser name is required', { exact: true })).toBeVisible();
    await expect(page.getByText('Identifier is required', { exact: true })).toBeVisible();
    await expect(page).toHaveURL(builderUrl);
  });

  test('switches between a custom source and source selection', async ({ page }) => {
    await openBuilder(page);
    await page.getByRole('button', { name: 'Enter a custom source', exact: true }).click();
    await page.getByPlaceholder('eg. form', { exact: true }).fill('Playwright form');
    await expect(page.getByRole('combobox', { name: 'Source', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Choose from Sources', exact: true }).click();
    await expect(page.getByRole('combobox', { name: 'Source', exact: true })).toBeVisible();
    await expect(page.getByPlaceholder('eg. form', { exact: true })).toBeHidden();
  });

  test('edits sample email content within the unsaved builder', async ({ page }) => {
    await openBuilder(page);
    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    const content = 'Name: Playwright Lead\nEmail: playwright@example.com';
    await page.getByPlaceholder('Paste your email content here...', { exact: true }).fill(content);
    await page.getByRole('button', { name: 'Save Content', exact: true }).click();
    await expect(page.getByPlaceholder('Paste your email content here...', { exact: true })).toBeHidden();
    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    await expect(page.getByPlaceholder('Paste your email content here...', { exact: true })).toHaveValue(content);
  });

  test('cancels edits to the sample email content', async ({ page }) => {
    await openBuilder(page);
    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    const content = page.getByPlaceholder('Paste your email content here...', { exact: true });
    const original = await content.inputValue();
    await content.fill('Unsaved Playwright email');
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    await expect(content).toHaveValue(original);
  });

  test('keeps Mail Parser accessible after refresh', async ({ page }) => {
    await page.reload();
    await expect(page).toHaveURL(parserUrl);
    await expect(page.getByRole('heading', { name: 'Mail Parser', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Create Parser', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Account menu', exact: true })).toBeVisible();
  });
});
