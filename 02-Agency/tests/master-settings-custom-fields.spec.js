// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Custom Fields
// File: master-settings-custom-fields.spec.js   |   Page: /setting?tab=customFields
// Run:  npm.cmd run test:agency-master-settings-custom-fields -- --headed
// Setup: sign in as Agency, switch to master-account (same credentials).
//
// What this test does (repeat by hand in UAT):
//   1. Open Settings -> Custom Fields; All Fields columns and toolbar.
//   2. Search junk -> "No records found"; clear.
//   3. Switch All Fields / All Folders tabs.
//   4. Add -> component selection -> field details; Back returns.
//   5. Unsaved field wizard draft is discarded on Close.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { signInWithPassword } from '../../test-support/authentication';
import { randomUUID } from 'node:crypto';

const customFieldsUrl = 'https://uat.franmantra.com/setting?tab=customFields';
const email = process.env.FRANMANTRA_AGENCY_EMAIL || '';
const password = process.env.FRANMANTRA_AGENCY_PASSWORD || '';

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


test.describe('Master account Custom Fields Settings', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify master custom-fields via Agency switch.');
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.goto(customFieldsUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(customFieldsUrl);
    await expect(page.getByRole('tab').filter({ hasText: 'All Fields' }))
      .toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });
  });

  test('shows the field list and its controls', async ({ page }) => {
    const panel = page.getByRole('tabpanel');
    for (const name of ['Field Name', 'Type', 'Group Name', 'Access Key', 'Created At']) {
      await expect(panel.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(panel.getByRole('textbox', { name: 'Search records...' })).toBeEditable();
    await expect(panel.getByRole('button', { name: 'Add', exact: true })).toBeEnabled();
    await expect(panel.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'View', exact: true })).toBeVisible();
  });

  test('shows an empty state for an unmatched field search', async ({ page }) => {
    const panel = page.getByRole('tabpanel');
    const search = panel.getByRole('textbox', { name: 'Search records...' });
    await search.fill(`pw-${randomUUID()}`);
    await expect(panel.getByText('No records found', { exact: true })).toBeVisible({ timeout: 20_000 });
    await search.clear();
    await expect(search).toHaveValue('');
  });

  test('switches between the field and folder lists', async ({ page }) => {
    const fields = page.getByRole('tab').filter({ hasText: 'All Fields' });
    const folders = page.getByRole('tab').filter({ hasText: 'All Folders' });
    const panel = page.getByRole('tabpanel');

    await folders.click();
    await expect(folders).toHaveAttribute('aria-selected', 'true');
    for (const name of ['Folder Name', 'Type', 'Fields Count']) {
      await expect(panel.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(panel.getByRole('button', { name: 'Add Folder', exact: true })).toBeEnabled();

    await fields.click();
    await expect(fields).toHaveAttribute('aria-selected', 'true');
    await expect(panel.getByRole('columnheader', { name: 'Field Name', exact: true })).toBeVisible();
  });

  test('opens the field wizard and returns to component selection', async ({ page }) => {
    await page.getByRole('tabpanel').getByRole('button', { name: 'Add', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Add Custom Field' });
    await expect(dialog.getByRole('heading', { name: 'Component Options', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Back', exact: true })).toBeDisabled();
    await dialog.getByRole('button', { name: 'Next', exact: true }).click();

    await expect(dialog.getByRole('heading', { name: 'Field Selected', exact: true })).toBeVisible();
    await expect(dialog.getByPlaceholder('eg. Favorite Product Feature', { exact: true })).toBeEditable();
    await expect(dialog.getByRole('combobox', { name: 'Type', exact: true })).toContainText('Contact');
    await expect(dialog.getByRole('combobox', { name: 'Group', exact: true })).toContainText('Default');
    await dialog.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(dialog.getByRole('heading', { name: 'Component Options', exact: true })).toBeVisible();
  });

  test('discards an unsaved field when the wizard closes', async ({ page }) => {
    const add = page.getByRole('tabpanel').getByRole('button', { name: 'Add', exact: true });
    const dialog = page.getByRole('dialog', { name: 'Add Custom Field' });
    const next = dialog.getByRole('button', { name: 'Next', exact: true });
    const fieldName = dialog.getByPlaceholder('eg. Favorite Product Feature', { exact: true });

    await add.click();
    await next.click();
    await fieldName.fill(`Playwright field ${randomUUID()}`);
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toBeHidden();

    await add.click();
    await expect(dialog.getByRole('heading', { name: 'Component Options', exact: true })).toBeVisible();
    await next.click();
    await expect(fieldName).toHaveValue('');
  });
});
