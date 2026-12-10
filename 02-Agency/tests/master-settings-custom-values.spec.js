// @ts-check
// ---------------------------------------------------------------------------
// MANUAL TEST GUIDE — Settings: Custom Values
// File: master-settings-custom-values.spec.js   |   Page: /setting?tab=customValues
// Run:  npm.cmd run test:agency-master-settings-custom-values -- --headed
// Setup: sign in as Agency, switch to master-account (same credentials).
//
// What this test does (repeat by hand in UAT):
//   1. Open Settings -> Custom Values; All Values columns and toolbar.
//   2. Search junk -> "No records found"; clear.
//   3. Switch All Values / All Folders tabs.
//   4. Add -> value type options and default folder; change the type.
//   5. Unsaved name/content is discarded on Cancel.
// ---------------------------------------------------------------------------
import { test, expect } from '@playwright/test';
import { signInWithPassword } from '../../test-support/authentication';
import { randomUUID } from 'node:crypto';

const customValuesUrl = 'https://uat.franmantra.com/setting?tab=customValues';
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


test.describe('Master account Custom Values Settings', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    test.skip(!email || !password, 'Set FRANMANTRA_AGENCY_EMAIL and FRANMANTRA_AGENCY_PASSWORD to verify master custom-values via Agency switch.');
    await signInWithPassword(page, email, password);
    await switchToMaster(page);
    await page.goto(customValuesUrl, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(customValuesUrl);
    await expect(page.getByRole('tab', { name: 'All Values', exact: true, selected: true }))
      .toBeVisible({ timeout: 20_000 });
  });

  test('shows the value list columns and controls', async ({ page }) => {
    const values = page.getByRole('tabpanel', { name: 'All Values', exact: true });
    for (const name of ['Name', 'Value', 'Folder Name', 'Access Key', 'Created At']) {
      await expect(values.getByRole('columnheader', { name, exact: true })).toBeVisible();
    }
    await expect(values.getByRole('textbox', { name: 'Search records...' })).toBeEditable();
    await expect(values.getByRole('button', { name: 'Add', exact: true })).toBeEnabled();
    await expect(values.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(values.getByRole('button', { name: 'View', exact: true })).toBeVisible();
  });

  test('shows an empty state for an unmatched value search', async ({ page }) => {
    const values = page.getByRole('tabpanel', { name: 'All Values', exact: true });
    const search = values.getByRole('textbox', { name: 'Search records...' });
    await search.fill(`pw-${randomUUID()}`);
    await expect(values.getByText('No records found', { exact: true })).toBeVisible({ timeout: 20_000 });
    await search.clear();
    await expect(search).toHaveValue('');
  });

  test('switches between the values and folders tabs', async ({ page }) => {
    const folders = page.getByRole('tabpanel', { name: 'All Folders', exact: true });
    await page.getByRole('tab', { name: 'All Folders', exact: true }).click();
    await expect(folders.getByRole('columnheader', { name: 'Folder Name', exact: true })).toBeVisible();
    await expect(folders.getByRole('button', { name: 'Add Folder', exact: true })).toBeEnabled();

    await page.getByRole('tab', { name: 'All Values', exact: true }).click();
    const values = page.getByRole('tabpanel', { name: 'All Values', exact: true });
    await expect(values.getByRole('columnheader', { name: 'Value', exact: true })).toBeVisible();
  });

  test('shows the default value configuration and available types', async ({ page }) => {
    await page.getByRole('tabpanel').getByRole('button', { name: 'Add', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Add Custom Value', exact: true });
    const type = dialog.getByRole('combobox', { name: 'Value Type', exact: true });
    await expect(type).toContainText('Text Input');
    await expect(dialog.getByRole('combobox', { name: 'Organization Folder', exact: true })).toContainText('Default');
    await expect(dialog.getByPlaceholder('e.g., Customer Support Email', { exact: true })).toBeEditable();
    await expect(dialog.getByPlaceholder('e.g., support@company.com', { exact: true })).toBeEditable();

    await type.click();
    const options = page.getByRole('listbox');
    await expect(options.getByRole('option', { name: 'Text Input', exact: true, selected: true })).toBeVisible();
    await expect(options.getByRole('option', { name: 'Multi Select', exact: true })).toBeVisible();
    await options.getByRole('option', { name: 'Single Select', exact: true }).click();
    await expect(type).toContainText('Single Select');
  });

  test('discards unsaved name and content when the form is canceled', async ({ page }) => {
    const add = page.getByRole('tabpanel').getByRole('button', { name: 'Add', exact: true });
    const dialog = page.getByRole('dialog', { name: 'Add Custom Value', exact: true });
    const name = dialog.getByPlaceholder('e.g., Customer Support Email', { exact: true });
    const content = dialog.getByPlaceholder('e.g., support@company.com', { exact: true });

    await add.click();
    await name.fill('Playwright Support Email');
    await content.fill('support@example.com');
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toBeHidden();

    await add.click();
    await expect(name).toHaveValue('');
    await expect(content).toHaveValue('');
  });
});
